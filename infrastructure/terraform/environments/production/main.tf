# Composition of one environment. Dependency order (acyclic):
#   network → secrets → alb → cloudfront → cognito → rds → ecs-service
# Every environment root has the same main.tf; they differ only in backend key and terraform.tfvars.

locals {
  name           = "${var.project}-${var.environment}"
  secret_prefix  = "${var.project}/${var.environment}"
  container_port = 8080

  local_callback_urls = var.local_dev_url == null ? [] : ["${var.local_dev_url}/auth/callback"]
  local_logout_urls   = var.local_dev_url == null ? [] : ["${var.local_dev_url}/"]
}

module "network" {
  source = "../../modules/network"

  name     = local.name
  cidr     = var.vpc_cidr
  az_count = 2
}

module "ecr" {
  source = "../../modules/ecr"

  name         = var.ecr_repository_name
  force_delete = var.ecr_force_delete
}

module "secrets" {
  source = "../../modules/secrets"

  name_prefix             = local.secret_prefix
  recovery_window_in_days = var.secret_recovery_window_in_days
}

module "alb" {
  source = "../../modules/alb"

  name                       = local.name
  vpc_id                     = module.network.vpc_id
  subnet_ids                 = module.network.public_subnet_ids
  app_security_group_id      = module.network.app_security_group_id
  container_port             = local.container_port
  health_check_path          = "/api/health"
  origin_verify_header_name  = module.secrets.origin_verify_header_name
  origin_verify_header_value = module.secrets.origin_verify_header_value
  certificate_arn            = var.certificate_arn
  deletion_protection        = var.alb_deletion_protection
}

module "cloudfront" {
  source = "../../modules/cloudfront"

  name                       = local.name
  origin_domain_name         = module.alb.https_enabled ? var.domain_name : module.alb.dns_name
  origin_https               = module.alb.https_enabled
  origin_verify_header_name  = module.secrets.origin_verify_header_name
  origin_verify_header_value = module.secrets.origin_verify_header_value
}

module "cognito" {
  source = "../../modules/cognito"

  name                          = local.name
  callback_urls                 = concat(["${module.cloudfront.url}/auth/callback"], local.local_callback_urls)
  logout_urls                   = concat(["${module.cloudfront.url}/"], local.local_logout_urls)
  allow_user_password_auth      = var.allow_user_password_auth
  access_token_validity_minutes = var.access_token_validity_minutes
  deletion_protection           = var.cognito_deletion_protection

  seed_users                     = var.seed_users
  secret_name_prefix             = local.secret_prefix
  secret_recovery_window_in_days = var.secret_recovery_window_in_days
  aws_profile                    = var.aws_profile
}

module "rds" {
  source = "../../modules/rds-postgres"

  identifier              = local.name
  engine_version          = var.db_engine_version
  instance_class          = var.db_instance_class
  allocated_storage       = var.db_allocated_storage
  db_name                 = "equipment_platform"
  db_subnet_group_name    = module.network.database_subnet_group_name
  security_group_id       = module.network.db_security_group_id
  backup_retention_period = var.db_backup_retention_period
  deletion_protection     = var.db_deletion_protection
  skip_final_snapshot     = var.db_skip_final_snapshot
  apply_immediately       = var.environment != "production"
}

module "ecs" {
  source = "../../modules/ecs-service"

  name               = local.name
  app_image          = var.app_image
  cpu                = var.task_cpu
  memory             = var.task_memory
  desired_count      = 1
  container_port     = local.container_port
  subnet_ids         = module.network.public_subnet_ids
  security_group_id  = module.network.app_security_group_id
  target_group_arn   = module.alb.target_group_arn
  ecr_repository_arn = module.ecr.repository_arn
  log_group_name     = "/ecs/${local.name}"
  log_retention_days = var.log_retention_days

  # Plain values only. No TZ: the server runs in UTC (D10).
  environment = {
    PORT                 = tostring(local.container_port)
    NODE_ENV             = "production"
    APP_ENV              = var.environment
    AWS_REGION           = var.aws_region
    PUBLIC_BASE_URL      = module.cloudfront.url
    COGNITO_USER_POOL_ID = module.cognito.user_pool_id
    COGNITO_CLIENT_ID    = module.cognito.client_id
    COGNITO_ISSUER       = module.cognito.issuer
    COGNITO_DOMAIN       = module.cognito.domain_url
    DB_HOST              = module.rds.address
    DB_PORT              = tostring(module.rds.port)
    DB_NAME              = module.rds.db_name
    DB_ADMIN_SECRET_ARN  = module.rds.master_user_secret_arn
    DB_APP_SECRET_ARN    = module.secrets.app_db_secret_arn
  }

  # Injected from Secrets Manager by the execution role.
  secrets = {
    DB_ADMIN_USERNAME = "${module.rds.master_user_secret_arn}:username::"
    DB_ADMIN_PASSWORD = "${module.rds.master_user_secret_arn}:password::"
    DB_APP_USERNAME   = "${module.secrets.app_db_secret_arn}:username::"
    DB_APP_PASSWORD   = "${module.secrets.app_db_secret_arn}:password::"
  }
  secret_arns = [
    module.rds.master_user_secret_arn,
    module.secrets.app_db_secret_arn,
  ]
}

# Cost guard: account-wide monthly budget with e-mail alerts.
resource "aws_budgets_budget" "monthly" {
  count = var.budget_alert_email == null ? 0 : 1

  name         = "${local.name}-monthly"
  budget_type  = "COST"
  limit_amount = var.budget_limit_amount
  limit_unit   = var.budget_currency
  time_unit    = "MONTHLY"

  notification {
    comparison_operator        = "GREATER_THAN"
    threshold                  = 80
    threshold_type             = "PERCENTAGE"
    notification_type          = "ACTUAL"
    subscriber_email_addresses = [var.budget_alert_email]
  }

  notification {
    comparison_operator        = "GREATER_THAN"
    threshold                  = 100
    threshold_type             = "PERCENTAGE"
    notification_type          = "FORECASTED"
    subscriber_email_addresses = [var.budget_alert_email]
  }
}
