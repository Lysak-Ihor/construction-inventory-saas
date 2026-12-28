variable "name" {
  description = "User pool name; also the start of the managed login domain prefix."
  type        = string
}

variable "callback_urls" {
  description = "Allowed OAuth redirect URLs (HTTPS, or http://localhost)."
  type        = list(string)
}

variable "logout_urls" {
  description = "Allowed sign-out redirect URLs."
  type        = list(string)
}

variable "oauth_scopes" {
  description = "Scopes the web client may request. aws.cognito.signin.user.admin lets the API read the user's email with GetUser."
  type        = list(string)
  default     = ["openid", "email", "profile", "aws.cognito.signin.user.admin"]
}

variable "allow_user_password_auth" {
  description = "Enable ALLOW_USER_PASSWORD_AUTH so scripts can mint tokens. Keep false in production."
  type        = bool
  default     = false
}

variable "access_token_validity_minutes" {
  description = "Lifetime of access and id tokens (5 to 1440 minutes). The web app renews them silently."
  type        = number
  default     = 60

  validation {
    condition     = var.access_token_validity_minutes >= 5 && var.access_token_validity_minutes <= 1440
    error_message = "Cognito accepts 5 to 1440 minutes."
  }
}

variable "password_minimum_length" {
  description = "Minimum password length."
  type        = number
  default     = 10

  validation {
    condition     = var.password_minimum_length >= 10
    error_message = "Passwords must be at least 10 characters."
  }
}

variable "deletion_protection" {
  description = "Block deletion of the user pool."
  type        = bool
  default     = true
}

variable "seed_users" {
  description = "Emails of demo users to create, each with a generated password stored in Secrets Manager. Use test domains only (NFR-07)."
  type        = set(string)
  default     = []
}

variable "secret_name_prefix" {
  description = "Prefix of the seed user secret names, e.g. equipment-platform/staging."
  type        = string
}

variable "secret_recovery_window_in_days" {
  description = "Recovery window of the seed user secrets."
  type        = number
  default     = 30
}

variable "aws_profile" {
  description = "AWS CLI profile used by the seed-user provisioner. Null uses the default credential chain."
  type        = string
  default     = null
}

variable "tags" {
  description = "Extra tags."
  type        = map(string)
  default     = {}
}
