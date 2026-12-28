################################################################################
# app_user: the database role the API uses, which cannot bypass RLS (AT-07).
# The role itself is created by task-02's first migration from this secret.
# The password is ephemeral and written through a write-only argument, so it
# never reaches the state file or plan output.
################################################################################

ephemeral "random_password" "app_db" {
  length           = 32
  min_upper        = 2
  min_lower        = 2
  min_numeric      = 2
  special          = true
  override_special = "-_.~"
}

module "app_db" {
  source  = "terraform-aws-modules/secrets-manager/aws"
  version = "2.2.0"

  name                    = "${var.name_prefix}/db/app-user"
  description             = "Credentials of the ${var.app_db_username} PostgreSQL role (cannot bypass RLS)"
  recovery_window_in_days = var.recovery_window_in_days

  secret_string_wo = jsonencode({
    username = var.app_db_username
    password = ephemeral.random_password.app_db.result
  })
  # Bump to generate and store a new password.
  secret_string_wo_version = var.app_db_password_version

  tags = var.tags
}

################################################################################
# Origin verification header: CloudFront adds it, the ALB forwards only requests
# that carry it. CloudFront's custom_header and the ALB rule condition are not
# write-only arguments, so this value IS stored in Terraform state (encrypted S3
# bucket, private). Secrets Manager keeps the reference copy.
################################################################################

resource "random_password" "origin_verify" {
  length  = 48
  special = false

  keepers = {
    version = var.origin_verify_version
  }
}

module "origin_verify" {
  source  = "terraform-aws-modules/secrets-manager/aws"
  version = "2.2.0"

  name                    = "${var.name_prefix}/edge/origin-verify"
  description             = "Value of the ${var.origin_verify_header_name} header CloudFront sends to the ALB"
  recovery_window_in_days = var.recovery_window_in_days

  secret_string_wo         = random_password.origin_verify.result
  secret_string_wo_version = var.origin_verify_version

  tags = var.tags
}
