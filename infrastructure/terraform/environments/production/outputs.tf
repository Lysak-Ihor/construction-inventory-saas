# No secret values here: secrets are referenced by ARN only.

output "aws_region" {
  description = "Region of the regional resources."
  value       = var.aws_region
}

output "app_url" {
  description = "Public HTTPS URL (CloudFront)."
  value       = module.cloudfront.url
}

output "cloudfront_distribution_id" {
  description = "CloudFront distribution ID."
  value       = module.cloudfront.distribution_id
}

output "alb_dns_name" {
  description = "ALB DNS name. Direct requests are refused (403); use app_url."
  value       = module.alb.dns_name
}

output "ecr_repository_url" {
  description = "Push the application image here."
  value       = module.ecr.repository_url
}

output "ecs_cluster_name" {
  description = "ECS cluster name."
  value       = module.ecs.cluster_name
}

output "ecs_service_name" {
  description = "ECS service name (null until phase 2)."
  value       = module.ecs.service_name
}

output "log_group_name" {
  description = "CloudWatch log group of the application."
  value       = module.ecs.log_group_name
}

output "cognito_user_pool_id" {
  description = "Cognito user pool ID."
  value       = module.cognito.user_pool_id
}

output "cognito_client_id" {
  description = "Cognito web client ID."
  value       = module.cognito.client_id
}

output "cognito_issuer" {
  description = "Token issuer (JWKS at <issuer>/.well-known/jwks.json)."
  value       = module.cognito.issuer
}

output "cognito_domain" {
  description = "Managed login base URL."
  value       = module.cognito.domain_url
}

output "cognito_managed_login_url" {
  description = "Managed login page for the web client."
  value       = module.cognito.managed_login_url
}

output "cognito_seed_user_secret_arns" {
  description = "Secrets holding the demo users' passwords, by email."
  value       = module.cognito.seed_user_secret_arns
}

output "db_host" {
  description = "Database hostname (private)."
  value       = module.rds.address
}

output "db_port" {
  description = "Database port."
  value       = module.rds.port
}

output "db_name" {
  description = "Database name."
  value       = module.rds.db_name
}

output "db_instance_identifier" {
  description = "RDS instance identifier."
  value       = module.rds.identifier
}

output "db_admin_secret_arn" {
  description = "RDS-managed master user secret (migrations only)."
  value       = module.rds.master_user_secret_arn
}

output "db_app_secret_arn" {
  description = "app_user secret (role that cannot bypass RLS)."
  value       = module.secrets.app_db_secret_arn
}
