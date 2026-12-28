variable "name" {
  description = "Name prefix for the VPC and its security groups."
  type        = string
}

variable "cidr" {
  description = "VPC CIDR block (a /16 is expected; subnets are /24)."
  type        = string
}

variable "az_count" {
  description = "Number of availability zones. RDS subnet groups need at least two."
  type        = number
  default     = 2

  validation {
    condition     = var.az_count >= 2
    error_message = "RDS needs subnets in at least two availability zones."
  }
}

variable "tags" {
  description = "Extra tags for every resource in the module."
  type        = map(string)
  default     = {}
}
