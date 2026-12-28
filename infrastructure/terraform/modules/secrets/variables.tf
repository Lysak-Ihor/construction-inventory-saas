variable "name_prefix" {
  description = "Prefix of the secret names, e.g. equipment-platform/staging."
  type        = string
}

variable "recovery_window_in_days" {
  description = "Days a deleted secret can be restored. 0 deletes immediately (lets an environment be recreated with the same names)."
  type        = number
  default     = 30
}

variable "app_db_username" {
  description = "Name of the PostgreSQL role the API connects as."
  type        = string
  default     = "app_user"
}

variable "app_db_password_version" {
  description = "Increment to rotate the app_user password stored in Secrets Manager."
  type        = number
  default     = 1
}

variable "origin_verify_header_name" {
  description = "Name of the header CloudFront adds to origin requests."
  type        = string
  default     = "X-Origin-Verify"
}

variable "origin_verify_version" {
  description = "Increment to rotate the origin verification header value."
  type        = number
  default     = 1
}

variable "tags" {
  description = "Extra tags for the secrets."
  type        = map(string)
  default     = {}
}
