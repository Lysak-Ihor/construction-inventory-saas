terraform {
  required_version = ">= 1.11"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "6.75.0"
    }
    local = {
      source  = "hashicorp/local"
      version = "2.9.1"
    }
  }

  # Local state on purpose: this root creates the bucket that holds every other state.
}

provider "aws" {
  region  = var.aws_region
  profile = var.aws_profile

  default_tags {
    tags = {
      Project   = var.project
      ManagedBy = "terraform"
      Component = "tfstate"
    }
  }
}
