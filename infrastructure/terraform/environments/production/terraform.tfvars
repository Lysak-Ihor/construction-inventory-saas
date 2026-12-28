# Authored and plan-clean; not applied in task-01.
environment = "production"
aws_region  = "eu-central-1"

vpc_cidr = "10.30.0.0/16"

ecr_repository_name     = "equipment-platform-app-production"
ecr_force_delete        = false
alb_deletion_protection = true

db_backup_retention_period = 7
db_deletion_protection     = true
db_skip_final_snapshot     = false

allow_user_password_auth    = false
cognito_deletion_protection = true
local_dev_url               = null
seed_users                  = []

secret_recovery_window_in_days = 30

budget_limit_amount = "50"
budget_currency     = "USD"
# Placeholder: replace locally with a real address (do not commit it).
budget_alert_email = "budget-alerts@example.test"
