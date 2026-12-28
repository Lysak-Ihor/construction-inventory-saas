variable "name" {
  description = "Used as the distribution comment."
  type        = string
}

variable "origin_domain_name" {
  description = "Origin hostname: the ALB DNS name, or the domain on its certificate when origin_https is true."
  type        = string
}

variable "origin_https" {
  description = "Connect to the origin over HTTPS (only when the ALB has a certificate)."
  type        = bool
  default     = false
}

variable "origin_verify_header_name" {
  description = "Header added to every origin request."
  type        = string
}

variable "origin_verify_header_value" {
  description = "Secret value of the origin verification header."
  type        = string
  sensitive   = true
}

variable "price_class" {
  description = "CloudFront price class. PriceClass_100 serves from North America and Europe edges."
  type        = string
  default     = "PriceClass_100"
}

variable "tags" {
  description = "Extra tags."
  type        = map(string)
  default     = {}
}
