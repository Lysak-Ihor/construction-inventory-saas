output "vpc_id" {
  description = "VPC ID."
  value       = module.vpc.vpc_id
}

output "public_subnet_ids" {
  description = "Public subnets (ALB and ECS tasks)."
  value       = module.vpc.public_subnets
}

output "database_subnet_group_name" {
  description = "DB subnet group spanning the isolated database subnets."
  value       = module.vpc.database_subnet_group_name
}

output "app_security_group_id" {
  description = "Security group of the application tasks."
  value       = module.app_security_group.id
}

output "db_security_group_id" {
  description = "Security group of the database."
  value       = module.db_security_group.id
}
