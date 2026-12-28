output "user_pool_id" {
  description = "User pool ID."
  value       = aws_cognito_user_pool.this.id
}

output "user_pool_arn" {
  description = "User pool ARN."
  value       = aws_cognito_user_pool.this.arn
}

output "client_id" {
  description = "Public web client ID."
  value       = aws_cognito_user_pool_client.web.id
}

output "issuer" {
  description = "Token issuer; the JWKS is at <issuer>/.well-known/jwks.json."
  value       = "https://${aws_cognito_user_pool.this.endpoint}"
}

output "domain_url" {
  description = "Managed login base URL."
  value       = "https://${aws_cognito_user_pool_domain.this.domain}.auth.${data.aws_region.current.region}.amazoncognito.com"
}

output "managed_login_url" {
  description = "Managed login page for the web client, redirecting to the first callback URL."
  value       = "https://${aws_cognito_user_pool_domain.this.domain}.auth.${data.aws_region.current.region}.amazoncognito.com/login?client_id=${aws_cognito_user_pool_client.web.id}&response_type=code&scope=openid&redirect_uri=${urlencode(var.callback_urls[0])}"
}

output "seed_user_secret_arns" {
  description = "Secrets Manager ARNs of the seed user passwords, by email."
  value       = { for email, secret in module.seed_secret : email => secret.secret_arn }
}
