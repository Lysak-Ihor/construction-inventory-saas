data "aws_region" "current" {}

# Cognito prefix domains are unique across all AWS accounts.
resource "random_string" "domain_suffix" {
  length  = 6
  special = false
  upper   = false
}

################################################################################
# User pool: identity only. Companies, memberships and roles live in the
# platform database (AT-03, D11), so no Cognito groups are created.
################################################################################

resource "aws_cognito_user_pool" "this" {
  name           = var.name
  user_pool_tier = "ESSENTIALS"

  username_attributes      = ["email"]
  auto_verified_attributes = ["email"]

  username_configuration {
    case_sensitive = false
  }

  # AT-04: anyone can sign up.
  admin_create_user_config {
    allow_admin_create_user_only = false
  }

  # AT-10: MFA comes before go-live.
  mfa_configuration = "OFF"

  password_policy {
    minimum_length                   = var.password_minimum_length
    require_lowercase                = true
    require_uppercase                = true
    require_numbers                  = true
    require_symbols                  = true
    temporary_password_validity_days = 7
  }

  account_recovery_setting {
    recovery_mechanism {
      name     = "verified_email"
      priority = 1
    }
  }

  # Cognito's default sender is enough for a demo (low daily quota).
  email_configuration {
    email_sending_account = "COGNITO_DEFAULT"
  }

  verification_message_template {
    default_email_option = "CONFIRM_WITH_CODE"
  }

  schema {
    name                = "email"
    attribute_data_type = "String"
    required            = true
    mutable             = true

    string_attribute_constraints {
      min_length = 0
      max_length = 2048
    }
  }

  deletion_protection = var.deletion_protection ? "ACTIVE" : "INACTIVE"

  tags = var.tags
}

resource "aws_cognito_user_pool_domain" "this" {
  domain                = "${var.name}-${random_string.domain_suffix.result}"
  user_pool_id          = aws_cognito_user_pool.this.id
  managed_login_version = 2
}

# Public SPA client: authorization code flow with PKCE, no client secret.
resource "aws_cognito_user_pool_client" "web" {
  name         = "${var.name}-web"
  user_pool_id = aws_cognito_user_pool.this.id

  generate_secret                      = false
  allowed_oauth_flows_user_pool_client = true
  allowed_oauth_flows                  = ["code"]
  allowed_oauth_scopes                 = var.oauth_scopes
  supported_identity_providers         = ["COGNITO"]
  callback_urls                        = var.callback_urls
  logout_urls                          = var.logout_urls

  explicit_auth_flows = concat(
    ["ALLOW_REFRESH_TOKEN_AUTH", "ALLOW_USER_SRP_AUTH"],
    # Lets scripts mint tokens without a browser. Staging only.
    var.allow_user_password_auth ? ["ALLOW_USER_PASSWORD_AUTH"] : [],
  )

  prevent_user_existence_errors = "ENABLED"
  enable_token_revocation       = true

  access_token_validity  = var.access_token_validity_minutes
  id_token_validity      = var.access_token_validity_minutes
  refresh_token_validity = 30

  token_validity_units {
    access_token  = "minutes"
    id_token      = "minutes"
    refresh_token = "days"
  }
}

# Managed login v2 needs a branding style per client; Cognito's defaults are used.
resource "aws_cognito_managed_login_branding" "web" {
  client_id                   = aws_cognito_user_pool_client.web.id
  user_pool_id                = aws_cognito_user_pool_domain.this.user_pool_id
  use_cognito_provided_values = true
}

################################################################################
# Seed users (NFR-07: test emails only). Cognito identities only; their company
# memberships are seeded by task-02.
#
# aws_cognito_user has no write-only password argument, so the password is not
# passed to it (it would be stored in state). Instead an ephemeral password is
# set with the AWS CLI from a provisioner, which may reference ephemeral values,
# and written to Secrets Manager in the same step.
################################################################################

resource "aws_cognito_user" "seed" {
  for_each = var.seed_users

  user_pool_id   = aws_cognito_user_pool.this.id
  username       = each.key
  message_action = "SUPPRESS"
  attributes = {
    email          = each.key
    email_verified = "true"
  }
}

# The secret value is written by the provisioner below, not by Terraform.
module "seed_secret" {
  source  = "terraform-aws-modules/secrets-manager/aws"
  version = "2.2.0"

  for_each = var.seed_users

  name                    = "${var.secret_name_prefix}/cognito/seed-users/${each.key}"
  description             = "Password of the Cognito demo user ${each.key}"
  recovery_window_in_days = var.secret_recovery_window_in_days
  create_secret_version   = false

  tags = var.tags
}

ephemeral "random_password" "seed" {
  for_each = var.seed_users

  length           = 24
  min_upper        = 2
  min_lower        = 2
  min_numeric      = 2
  min_special      = 2
  override_special = "-_.!"
}

resource "terraform_data" "seed_password" {
  for_each = var.seed_users

  triggers_replace = [
    aws_cognito_user.seed[each.key].sub,
    module.seed_secret[each.key].secret_arn,
  ]

  provisioner "local-exec" {
    interpreter = ["/bin/bash", "-c"]
    command     = <<-EOT
      set -euo pipefail
      aws cognito-idp admin-set-user-password --region "$REGION" \
        --user-pool-id "$POOL_ID" --username "$USERNAME" --password "$PASSWORD" --permanent
      aws secretsmanager put-secret-value --region "$REGION" --secret-id "$SECRET_ID" \
        --secret-string "{\"username\":\"$USERNAME\",\"password\":\"$PASSWORD\"}" > /dev/null
    EOT

    environment = merge(
      {
        REGION    = data.aws_region.current.region
        POOL_ID   = aws_cognito_user_pool.this.id
        USERNAME  = each.key
        SECRET_ID = module.seed_secret[each.key].secret_arn
        PASSWORD  = ephemeral.random_password.seed[each.key].result
      },
      var.aws_profile != null ? { AWS_PROFILE = var.aws_profile } : {},
    )
  }
}
