output "app_db_secret_arn" {
  description = "ARN of the app_user credentials secret (JSON: username, password)."
  value       = module.app_db.secret_arn
}

output "app_db_username" {
  description = "Name of the PostgreSQL role the API connects as."
  value       = var.app_db_username
}

output "origin_verify_secret_arn" {
  description = "ARN of the origin verification header secret."
  value       = module.origin_verify.secret_arn
}

output "origin_verify_header_name" {
  description = "Header CloudFront adds to origin requests."
  value       = var.origin_verify_header_name
}

# Consumed by the cloudfront and alb modules only; never re-exported from an environment root.
output "origin_verify_header_value" {
  description = "Value of the origin verification header."
  value       = random_password.origin_verify.result
  sensitive   = true
}
