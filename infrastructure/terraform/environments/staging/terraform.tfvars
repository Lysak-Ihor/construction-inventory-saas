environment = "staging"
aws_region  = "eu-central-1"

vpc_cidr = "10.20.0.0/16"

ecr_repository_name = "equipment-platform-app"
ecr_force_delete    = true

db_backup_retention_period = 1
db_deletion_protection     = false
db_skip_final_snapshot     = true

allow_user_password_auth    = true
cognito_deletion_protection = false
# Short-lived tokens let scripts/verify-staging.sh check that expired tokens are rejected.
access_token_validity_minutes = 5
seed_users = [
  "demo-admin@example.test",
  "demo-foreman@example.test",
]

# Lets apply → destroy → apply reuse the same secret names.
secret_recovery_window_in_days = 0

budget_limit_amount = "50"
budget_currency     = "USD"
# Placeholder: replace locally with a real address (do not commit it).
budget_alert_email = "budget-alerts@example.test"
