variable "name" {
  description = "Load balancer name (at most 32 characters)."
  type        = string

  validation {
    condition     = length(var.name) <= 32
    error_message = "ALB names are limited to 32 characters."
  }
}

variable "vpc_id" {
  description = "VPC ID."
  type        = string
}

variable "subnet_ids" {
  description = "Public subnets for the load balancer."
  type        = list(string)
}

variable "app_security_group_id" {
  description = "Security group of the application tasks; receives an ingress rule from the ALB."
  type        = string
}

variable "container_port" {
  description = "Port the application listens on."
  type        = number
  default     = 8080
}

variable "health_check_path" {
  description = "Target group health check path."
  type        = string
  default     = "/api/health"
}

variable "origin_verify_header_name" {
  description = "Header CloudFront adds to origin requests."
  type        = string
}

variable "origin_verify_header_value" {
  description = "Expected value of the origin verification header."
  type        = string
  sensitive   = true
}

variable "certificate_arn" {
  description = "ACM certificate for an HTTPS listener (needs a real domain). Null keeps HTTP-only between CloudFront and the ALB."
  type        = string
  default     = null
}

variable "deletion_protection" {
  description = "Block deletion of the load balancer."
  type        = bool
  default     = false
}

variable "tags" {
  description = "Extra tags."
  type        = map(string)
  default     = {}
}
