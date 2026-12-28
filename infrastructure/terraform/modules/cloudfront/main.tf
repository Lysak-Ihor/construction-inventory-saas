locals {
  origin_id = "app"
}

module "cloudfront" {
  source  = "terraform-aws-modules/cloudfront/aws"
  version = "6.8.0"

  comment         = var.name
  enabled         = true
  is_ipv6_enabled = true
  http_version    = "http2and3"
  price_class     = var.price_class

  origin = {
    (local.origin_id) = {
      domain_name = var.origin_domain_name

      custom_origin_config = {
        http_port                = 80
        https_port               = 443
        origin_protocol_policy   = var.origin_https ? "https-only" : "http-only"
        origin_ssl_protocols     = ["TLSv1.2"]
        origin_read_timeout      = 30
        origin_keepalive_timeout = 5
      }

      # Stored in Terraform state: CloudFront has no write-only argument for it.
      custom_header = {
        (var.origin_verify_header_name) = var.origin_verify_header_value
      }
    }
  }

  # API and SPA: no caching; forwards Authorization and every other viewer header except Host.
  default_cache_behavior = {
    target_origin_id           = local.origin_id
    viewer_protocol_policy     = "redirect-to-https"
    allowed_methods            = ["DELETE", "GET", "HEAD", "OPTIONS", "PATCH", "POST", "PUT"]
    cached_methods             = ["GET", "HEAD"]
    compress                   = true
    cache_policy_name          = "Managed-CachingDisabled"
    origin_request_policy_name = "Managed-AllViewerExceptHostHeader"
  }

  # Content-hashed SPA build output.
  ordered_cache_behavior = [
    {
      path_pattern           = "/assets/*"
      target_origin_id       = local.origin_id
      viewer_protocol_policy = "redirect-to-https"
      allowed_methods        = ["GET", "HEAD", "OPTIONS"]
      cached_methods         = ["GET", "HEAD"]
      compress               = true
      cache_policy_name      = "Managed-CachingOptimized"
    }
  ]

  # Default *.cloudfront.net certificate: HTTPS without a custom domain.
  # CloudFront requires the TLSv1 policy value with the default certificate.
  viewer_certificate = {
    cloudfront_default_certificate = true
    minimum_protocol_version       = "TLSv1"
  }

  tags = var.tags
}
