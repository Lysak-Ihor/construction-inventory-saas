variable "name" {
  description = "Name of the ECS cluster and service."
  type        = string
}

variable "app_image" {
  description = "Image URI with tag. Empty creates the cluster, log group and IAM policy but no service (phase 1)."
  type        = string
  default     = ""
}

variable "cpu" {
  description = "Task CPU units (512 = 0.5 vCPU)."
  type        = number
  default     = 512
}

variable "memory" {
  description = "Task memory in MiB."
  type        = number
  default     = 1024
}

variable "cpu_architecture" {
  description = "ARM64 (Graviton, cheaper) or X86_64. Must match the image platform."
  type        = string
  default     = "ARM64"
}

variable "desired_count" {
  description = "Number of tasks."
  type        = number
  default     = 1
}

variable "container_port" {
  description = "Port the container listens on."
  type        = number
  default     = 8080
}

variable "subnet_ids" {
  description = "Subnets for the tasks."
  type        = list(string)
}

variable "security_group_id" {
  description = "Security group of the tasks."
  type        = string
}

variable "target_group_arn" {
  description = "ALB target group the service registers with."
  type        = string
}

variable "ecr_repository_arn" {
  description = "The only repository the execution role may pull from."
  type        = string
}

variable "log_group_name" {
  description = "CloudWatch log group of the container."
  type        = string
}

variable "log_retention_days" {
  description = "Log retention in days."
  type        = number
  default     = 14
}

variable "environment" {
  description = "Plain environment variables. Never put secret values here."
  type        = map(string)
  default     = {}
}

variable "secrets" {
  description = "Environment variables resolved from Secrets Manager: name => valueFrom (secret ARN, optionally with :json-key::)."
  type        = map(string)
  default     = {}
}

variable "secret_arns" {
  description = "Secrets the execution role may read."
  type        = list(string)
}

variable "wait_for_steady_state" {
  description = "Make terraform apply wait until the service is stable."
  type        = bool
  default     = true
}

variable "tags" {
  description = "Extra tags."
  type        = map(string)
  default     = {}
}
