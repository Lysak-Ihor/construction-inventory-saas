data "aws_availability_zones" "available" {
  state = "available"

  filter {
    name   = "opt-in-status"
    values = ["opt-in-not-required"]
  }
}

locals {
  azs = slice(data.aws_availability_zones.available.names, 0, var.az_count)
}

# Public subnets hold the ALB and the ECS tasks (public IP, no NAT gateway, to keep cost down).
# Database subnets have no route to the internet.
module "vpc" {
  source  = "terraform-aws-modules/vpc/aws"
  version = "6.9.0"

  name = var.name
  cidr = var.cidr
  azs  = local.azs

  public_subnets   = [for i, _ in local.azs : cidrsubnet(var.cidr, 8, i)]
  database_subnets = [for i, _ in local.azs : cidrsubnet(var.cidr, 8, i + 10)]

  create_database_subnet_group       = true
  create_database_subnet_route_table = true

  enable_nat_gateway      = false
  enable_dns_hostnames    = true
  enable_dns_support      = true
  map_public_ip_on_launch = false

  tags = var.tags
}

# Security group of the application tasks. The ALB module adds the only ingress rule.
module "app_security_group" {
  source  = "terraform-aws-modules/security-group/aws"
  version = "6.0.0"

  name        = "${var.name}-app"
  description = "ECS tasks: ingress from the ALB only; egress to ECR, Cognito, Secrets Manager and RDS"
  vpc_id      = module.vpc.vpc_id

  egress_rules = {
    all = {
      ip_protocol = "-1"
      cidr_ipv4   = "0.0.0.0/0"
      description = "Outbound to AWS APIs and the database"
    }
  }

  tags = var.tags
}

module "db_security_group" {
  source  = "terraform-aws-modules/security-group/aws"
  version = "6.0.0"

  name        = "${var.name}-db"
  description = "RDS PostgreSQL: ingress from the application tasks only"
  vpc_id      = module.vpc.vpc_id

  ingress_rules = {
    postgres_from_app = {
      from_port                    = 5432
      to_port                      = 5432
      ip_protocol                  = "tcp"
      referenced_security_group_id = module.app_security_group.id
      description                  = "PostgreSQL from the application tasks"
    }
  }

  tags = var.tags
}
