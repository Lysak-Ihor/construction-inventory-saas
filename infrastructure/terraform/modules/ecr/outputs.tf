output "repository_name" {
  description = "Repository name."
  value       = module.ecr.repository_name
}

output "repository_arn" {
  description = "Repository ARN (scopes the ECS execution role's pull permission)."
  value       = module.ecr.repository_arn
}

output "repository_url" {
  description = "Repository URL for docker push."
  value       = module.ecr.repository_url
}
