################################################################################
# General
################################################################################

variable "project" {
  description = "Project slug used in names and tags."
  type        = string
  default     = "equipment-platform"
}

variable "environment" {
  description = "Environment name (staging, production, ...)."
  type        = string
}

variable "aws_region" {
  description = "Region of every regional resource (IaC-2)."
  type        = string
  default     = "eu-central-1"
}

variable "aws_profile" {
  description = "AWS CLI profile. Set to null to use the default credential chain instead (for example in CI)."
  type        = string
  default     = "construction-inventory-saas"
}

################################################################################
# Network and edge
################################################################################

variable "vpc_cidr" {
  description = "VPC CIDR block."
  type        = string
}

variable "domain_name" {
  description = "Custom domain on the ALB certificate. Only used together with certificate_arn."
  type        = string
  default     = null
}

variable "certificate_arn" {
  description = "ACM certificate (in aws_region) for HTTPS on the ALB. Null keeps CloudFront → ALB on HTTP inside the origin-header lock."
  type        = string
  default     = null

  validation {
    condition     = (var.certificate_arn == null) == (var.domain_name == null)
    error_message = "Set domain_name and certificate_arn together."
  }
}

variable "alb_deletion_protection" {
  description = "Block deletion of the ALB."
  type        = bool
  default     = false
}

################################################################################
# Application
################################################################################

variable "app_image" {
  description = "Image URI with tag. Empty in phase 1; set by scripts/deploy.sh (app-image.auto.tfvars) in phase 2."
  type        = string
  default     = ""
}

variable "ecr_repository_name" {
  description = "ECR repository for the application image."
  type        = string
}

variable "ecr_force_delete" {
  description = "Allow destroy to delete the repository with its images."
  type        = bool
  default     = false
}

variable "task_cpu" {
  description = "Task CPU units."
  type        = number
  default     = 512
}

variable "task_memory" {
  description = "Task memory in MiB."
  type        = number
  default     = 1024
}

variable "log_retention_days" {
  description = "Retention of the application log group."
  type        = number
  default     = 14
}

################################################################################
# Database
################################################################################

variable "db_engine_version" {
  description = "PostgreSQL version (major alone picks the latest minor)."
  type        = string
  default     = "18"
}

variable "db_instance_class" {
  description = "RDS instance class."
  type        = string
  default     = "db.t4g.micro"
}

variable "db_allocated_storage" {
  description = "RDS storage in GB."
  type        = number
  default     = 20
}

variable "db_backup_retention_period" {
  description = "Days of automated backups."
  type        = number
}

variable "db_deletion_protection" {
  description = "Block deletion of the database."
  type        = bool
}

variable "db_skip_final_snapshot" {
  description = "Skip the final snapshot on destroy."
  type        = bool
}

################################################################################
# Identity and secrets
################################################################################

variable "allow_user_password_auth" {
  description = "Enable ALLOW_USER_PASSWORD_AUTH on the web client (token minting in tests). Staging only."
  type        = bool
  default     = false
}

variable "access_token_validity_minutes" {
  description = "Lifetime of Cognito access and id tokens in minutes."
  type        = number
  default     = 60
}

variable "cognito_deletion_protection" {
  description = "Block deletion of the user pool."
  type        = bool
}

variable "local_dev_url" {
  description = "Local Vite dev server origin, allowed as an OAuth callback. Null disables it."
  type        = string
  default     = "http://localhost:5173"
}

variable "seed_users" {
  description = "Demo users created in Cognito (test emails only, NFR-07)."
  type        = set(string)
  default     = []
}

variable "secret_recovery_window_in_days" {
  description = "Recovery window of the secrets this environment creates. 0 lets staging be destroyed and recreated with the same names."
  type        = number
}

################################################################################
# Cost guard
################################################################################

variable "budget_limit_amount" {
  description = "Monthly budget limit."
  type        = string
  default     = "50"
}

variable "budget_currency" {
  description = "Budget currency. Must match the account's billing currency (USD unless changed in the Billing console)."
  type        = string
  default     = "USD"
}

variable "budget_alert_email" {
  description = "Address that receives budget alerts. Null skips the budget."
  type        = string
  default     = null
}
