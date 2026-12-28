data "aws_region" "current" {}

locals {
  # Two-phase apply: the service exists only once an image has been pushed.
  create_service = var.app_image != ""
  container_name = "app"
}

resource "aws_cloudwatch_log_group" "app" {
  name              = var.log_group_name
  retention_in_days = var.log_retention_days
  tags              = var.tags
}

module "cluster" {
  source  = "terraform-aws-modules/ecs/aws//modules/cluster"
  version = "7.9.0"

  name = var.name

  # No ECS Exec log group and no Container Insights (cost).
  configuration               = {}
  create_cloudwatch_log_group = false
  setting = [{
    name  = "containerInsights"
    value = "disabled"
  }]

  cluster_capacity_providers = ["FARGATE"]
  default_capacity_provider_strategy = {
    FARGATE = { weight = 100 }
  }

  tags = var.tags
}

# Least-privilege execution role policy, used instead of the module's default (which allows "*").
data "aws_iam_policy_document" "task_exec" {
  statement {
    sid       = "EcrAuth"
    actions   = ["ecr:GetAuthorizationToken"]
    resources = ["*"]
  }

  statement {
    sid = "EcrPull"
    actions = [
      "ecr:BatchCheckLayerAvailability",
      "ecr:BatchGetImage",
      "ecr:GetDownloadUrlForLayer",
    ]
    resources = [var.ecr_repository_arn]
  }

  statement {
    sid       = "Logs"
    actions   = ["logs:CreateLogStream", "logs:PutLogEvents"]
    resources = ["${aws_cloudwatch_log_group.app.arn}:*"]
  }

  statement {
    sid       = "Secrets"
    actions   = ["secretsmanager:GetSecretValue"]
    resources = var.secret_arns
  }
}

resource "aws_iam_policy" "task_exec" {
  name_prefix = "${var.name}-task-exec-"
  description = "ECS task execution: pull ${var.ecr_repository_arn}, write ${var.log_group_name}, read the database secrets"
  policy      = data.aws_iam_policy_document.task_exec.json
  tags        = var.tags
}

module "service" {
  source  = "terraform-aws-modules/ecs/aws//modules/service"
  version = "7.9.0"

  create = local.create_service

  name        = var.name
  cluster_arn = module.cluster.arn

  cpu    = var.cpu
  memory = var.memory
  runtime_platform = {
    cpu_architecture        = var.cpu_architecture
    operating_system_family = "LINUX"
  }

  # NFR-08: one task. Scheduled work runs in-process, so this stays at 1.
  desired_count                      = var.desired_count
  enable_autoscaling                 = false
  deployment_minimum_healthy_percent = 100
  deployment_maximum_percent         = 200
  deployment_circuit_breaker = {
    enable   = true
    rollback = true
  }
  health_check_grace_period_seconds = 60
  wait_for_steady_state             = var.wait_for_steady_state
  enable_execute_command            = false

  # Public subnets with a public IP instead of a NAT gateway; the security group only admits the ALB.
  subnet_ids            = var.subnet_ids
  assign_public_ip      = true
  create_security_group = false
  security_group_ids    = [var.security_group_id]

  load_balancer = {
    app = {
      target_group_arn = var.target_group_arn
      container_name   = local.container_name
      container_port   = var.container_port
    }
  }

  create_task_exec_iam_role   = true
  create_task_exec_policy     = false
  task_exec_iam_role_policies = { app = aws_iam_policy.task_exec.arn }

  # The task role has no permissions yet.
  create_tasks_iam_role = true

  container_definitions = {
    (local.container_name) = {
      image                  = var.app_image
      essential              = true
      readonlyRootFilesystem = true

      portMappings = [{
        name          = "http"
        containerPort = var.container_port
        hostPort      = var.container_port
        protocol      = "tcp"
      }]

      environment = [for name, value in var.environment : { name = name, value = value }]
      # Values are resolved by the execution role at start-up and never appear in the task definition.
      secrets = [for name, value_from in var.secrets : { name = name, valueFrom = value_from }]

      enable_cloudwatch_logging   = true
      create_cloudwatch_log_group = false
      logConfiguration = {
        logDriver = "awslogs"
        options = {
          awslogs-group         = aws_cloudwatch_log_group.app.name
          awslogs-region        = data.aws_region.current.region
          awslogs-stream-prefix = local.container_name
        }
      }
    }
  }

  tags = var.tags
}
