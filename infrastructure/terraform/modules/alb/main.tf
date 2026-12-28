data "aws_ec2_managed_prefix_list" "cloudfront" {
  name = "com.amazonaws.global.cloudfront.origin-facing"
}

locals {
  https_enabled = var.certificate_arn != null

  forbidden = {
    content_type = "text/plain"
    message_body = "Forbidden"
    status_code  = "403"
  }

  # Only requests that carry CloudFront's secret header reach the app; everything else gets the 403 default.
  origin_rules = {
    verified-origin = {
      priority = 10
      actions  = [{ forward = { target_group_key = "app" } }]
      conditions = [{
        http_header = {
          http_header_name = var.origin_verify_header_name
          values           = [var.origin_verify_header_value]
        }
      }]
    }
  }

  listeners = merge(
    {
      http = {
        port           = 80
        protocol       = "HTTP"
        fixed_response = local.forbidden
        rules          = local.https_enabled ? {} : local.origin_rules
      }
    },
    local.https_enabled ? {
      https = {
        port            = 443
        protocol        = "HTTPS"
        certificate_arn = var.certificate_arn
        ssl_policy      = "ELBSecurityPolicy-TLS13-1-2-2021-06"
        fixed_response  = local.forbidden
        rules           = local.origin_rules
      }
    } : {}
  )

  origin_port = local.https_enabled ? 443 : 80
}

module "alb" {
  source  = "terraform-aws-modules/alb/aws"
  version = "10.5.1"

  name               = var.name
  load_balancer_type = "application"
  vpc_id             = var.vpc_id
  subnets            = var.subnet_ids

  enable_deletion_protection = var.deletion_protection
  drop_invalid_header_fields = true

  security_group_name = "${var.name}-alb"
  security_group_ingress_rules = {
    cloudfront = {
      from_port      = local.origin_port
      to_port        = local.origin_port
      ip_protocol    = "tcp"
      prefix_list_id = data.aws_ec2_managed_prefix_list.cloudfront.id
      description    = "CloudFront origin-facing addresses only"
    }
  }
  security_group_egress_rules = {
    app = {
      from_port                    = var.container_port
      to_port                      = var.container_port
      ip_protocol                  = "tcp"
      referenced_security_group_id = var.app_security_group_id
      description                  = "To the application tasks"
    }
  }

  listeners = local.listeners

  target_groups = {
    app = {
      name_prefix          = "app-"
      protocol             = "HTTP"
      port                 = var.container_port
      target_type          = "ip"
      deregistration_delay = 10

      health_check = {
        enabled             = true
        path                = var.health_check_path
        matcher             = "200"
        port                = "traffic-port"
        protocol            = "HTTP"
        interval            = 15
        timeout             = 5
        healthy_threshold   = 2
        unhealthy_threshold = 3
      }

      # ECS registers the task IPs itself.
      create_attachment = false
    }
  }

  tags = var.tags
}

resource "aws_vpc_security_group_ingress_rule" "app_from_alb" {
  security_group_id            = var.app_security_group_id
  referenced_security_group_id = module.alb.security_group_id
  from_port                    = var.container_port
  to_port                      = var.container_port
  ip_protocol                  = "tcp"
  description                  = "From the ALB"
  tags                         = var.tags
}
