locals {
  major_version = split(".", var.engine_version)[0]
}

module "db" {
  source  = "terraform-aws-modules/rds/aws"
  version = "7.2.2"

  identifier = var.identifier

  engine                   = "postgres"
  engine_version           = var.engine_version
  engine_lifecycle_support = "open-source-rds-extended-support-disabled"
  family                   = "postgres${local.major_version}"
  major_engine_version     = local.major_version
  instance_class           = var.instance_class

  allocated_storage     = var.allocated_storage
  max_allocated_storage = 0
  storage_type          = "gp3"
  storage_encrypted     = true

  db_name  = var.db_name
  username = var.master_username
  port     = 5432

  # RDS creates and owns the master password in Secrets Manager; it never enters Terraform state.
  manage_master_user_password = true

  multi_az               = false
  publicly_accessible    = false
  create_db_subnet_group = false
  db_subnet_group_name   = var.db_subnet_group_name
  vpc_security_group_ids = [var.security_group_id]

  create_db_option_group    = false
  create_db_parameter_group = true
  parameters = [
    { name = "rds.force_ssl", value = "1" },
    # D10: the database runs in UTC.
    { name = "timezone", value = "UTC" },
  ]

  backup_retention_period          = var.backup_retention_period
  skip_final_snapshot              = var.skip_final_snapshot
  final_snapshot_identifier_prefix = "${var.identifier}-final"
  copy_tags_to_snapshot            = true
  deletion_protection              = var.deletion_protection
  apply_immediately                = var.apply_immediately
  auto_minor_version_upgrade       = true

  performance_insights_enabled = false
  monitoring_interval          = 0
  create_monitoring_role       = false

  tags = var.tags
}
