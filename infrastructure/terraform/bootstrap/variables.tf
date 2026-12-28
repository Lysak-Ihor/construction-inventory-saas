variable "aws_region" {
  description = "Region of the state bucket."
  type        = string
  default     = "eu-central-1"
}

variable "aws_profile" {
  description = "AWS CLI profile. Set to null to use the default credential chain instead (for example in CI)."
  type        = string
  default     = "construction-inventory-saas"
}

variable "project" {
  description = "Project slug used in names and tags."
  type        = string
  default     = "equipment-platform"
}

variable "environments" {
  description = "Environments that get a generated backend.hcl next to their root module."
  type        = set(string)
  default     = ["staging", "production"]
}

variable "noncurrent_version_retention_days" {
  description = "Days to keep old versions of state files."
  type        = number
  default     = 90
}
