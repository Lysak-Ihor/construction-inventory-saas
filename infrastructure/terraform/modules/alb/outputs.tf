output "dns_name" {
  description = "DNS name of the load balancer (CloudFront's origin)."
  value       = module.alb.dns_name
}

output "arn" {
  description = "Load balancer ARN."
  value       = module.alb.arn
}

output "security_group_id" {
  description = "Security group of the load balancer."
  value       = module.alb.security_group_id
}

output "target_group_arn" {
  description = "Target group the ECS service registers with."
  value       = module.alb.target_groups["app"].arn
}

output "https_enabled" {
  description = "Whether the ALB has an HTTPS listener (CloudFront then connects over HTTPS)."
  value       = local.https_enabled
}
