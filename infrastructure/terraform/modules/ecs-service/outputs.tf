output "cluster_name" {
  description = "ECS cluster name."
  value       = module.cluster.name
}

output "cluster_arn" {
  description = "ECS cluster ARN."
  value       = module.cluster.arn
}

output "service_name" {
  description = "ECS service name, or null before phase 2."
  value       = local.create_service ? module.service.name : null
}

output "task_definition_arn" {
  description = "Task definition ARN, or null before phase 2."
  value       = local.create_service ? module.service.task_definition_arn : null
}

output "log_group_name" {
  description = "CloudWatch log group of the container."
  value       = aws_cloudwatch_log_group.app.name
}
