output "distribution_id" {
  description = "Distribution ID."
  value       = module.cloudfront.cloudfront_distribution_id
}

output "distribution_arn" {
  description = "Distribution ARN."
  value       = module.cloudfront.cloudfront_distribution_arn
}

output "domain_name" {
  description = "The *.cloudfront.net hostname."
  value       = module.cloudfront.cloudfront_distribution_domain_name
}

output "url" {
  description = "Public HTTPS base URL of the app."
  value       = "https://${module.cloudfront.cloudfront_distribution_domain_name}"
}
