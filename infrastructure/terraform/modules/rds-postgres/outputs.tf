output "address" {
  description = "Hostname of the instance."
  value       = module.db.db_instance_address
}

output "port" {
  description = "Port of the instance."
  value       = module.db.db_instance_port
}

output "db_name" {
  description = "Name of the initial database."
  value       = module.db.db_instance_name
}

output "identifier" {
  description = "RDS instance identifier."
  value       = module.db.db_instance_identifier
}

output "master_user_secret_arn" {
  description = "ARN of the RDS-managed master user secret (JSON: username, password)."
  value       = module.db.db_instance_master_user_secret_arn
}
