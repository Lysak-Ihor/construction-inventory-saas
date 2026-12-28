#!/usr/bin/env bash
# Phase 2 of the two-phase apply: build the image, push it to ECR, and apply
# the environment with app_image set (which creates or updates the ECS service).
#
#   scripts/deploy.sh [environment] [tag]
#   AUTO_APPROVE=1 scripts/deploy.sh staging
#
# The chosen image is written to app-image.auto.tfvars (gitignored), so a later
# plain `terraform apply` keeps the service instead of removing it.
set -euo pipefail

ENVIRONMENT="${1:-staging}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TF_DIR="$ROOT/infrastructure/terraform/environments/$ENVIRONMENT"
export AWS_PROFILE="${AWS_PROFILE:-construction-inventory-saas}"

[[ -d "$TF_DIR" ]] || { echo "Unknown environment: $ENVIRONMENT" >&2; exit 1; }

tf_output() { terraform -chdir="$TF_DIR" output -raw "$1"; }

REGION="$(tf_output aws_region)"
REPOSITORY="$(tf_output ecr_repository_url)"
REGISTRY="${REPOSITORY%%/*}"
TAG="${2:-$(git -C "$ROOT" rev-parse --short HEAD)-$(date -u +%Y%m%d%H%M%S)}"
IMAGE="$REPOSITORY:$TAG"

echo "==> Logging in to $REGISTRY"
aws ecr get-login-password --region "$REGION" | docker login --username AWS --password-stdin "$REGISTRY"

echo "==> Building and pushing $IMAGE (linux/arm64)"
docker buildx build --platform linux/arm64 --provenance=false -t "$IMAGE" --push "$ROOT"

echo "==> Applying $ENVIRONMENT with app_image=$IMAGE"
printf 'app_image = "%s"\n' "$IMAGE" > "$TF_DIR/app-image.auto.tfvars"
terraform -chdir="$TF_DIR" apply -input=false ${AUTO_APPROVE:+-auto-approve}
