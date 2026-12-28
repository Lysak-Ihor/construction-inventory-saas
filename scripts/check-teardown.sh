#!/usr/bin/env bash
# Lists resources still tagged Project=equipment-platform after `terraform destroy`.
# Only the Terraform state bucket (Component=tfstate) is expected to remain.
#
#   scripts/check-teardown.sh [environment]
#
# CloudFront is global and is listed through us-east-1. The Tagging API is
# eventually consistent: a resource deleted minutes ago can still show up.
set -euo pipefail

ENVIRONMENT="${1:-staging}"
export AWS_PROFILE="${AWS_PROFILE:-construction-inventory-saas}"

leftovers=0
for region in eu-central-1 us-east-1; do
  arns="$(aws resourcegroupstaggingapi get-resources --region "$region" \
    --tag-filters "Key=Project,Values=equipment-platform" "Key=Environment,Values=$ENVIRONMENT" \
    --query 'ResourceTagMappingList[].ResourceARN' --output text)"
  for arn in $arns; do
    echo "LEFT OVER ($region): $arn"
    leftovers=$((leftovers + 1))
  done
done

state_buckets="$(aws resourcegroupstaggingapi get-resources --region eu-central-1 \
  --tag-filters "Key=Project,Values=equipment-platform" "Key=Component,Values=tfstate" \
  --query 'ResourceTagMappingList[].ResourceARN' --output text)"
echo "State bucket (expected to remain): ${state_buckets:-none}"

if [[ "$leftovers" -eq 0 ]]; then
  echo "OK: no $ENVIRONMENT resources left."
else
  echo "FAIL: $leftovers $ENVIRONMENT resource(s) left."
  exit 1
fi
