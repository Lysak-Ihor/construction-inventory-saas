#!/usr/bin/env bash
# End-to-end checks of a deployed environment (task-01 acceptance criteria).
#
#   scripts/verify-staging.sh [environment]
#
# Needs: terraform (initialised environment), aws CLI, curl, jq, openssl.
# Tokens are minted with USER_PASSWORD_AUTH for the seed users, so the web
# client must have allow_user_password_auth = true (staging only).
# Prints no secret values: tokens and passwords stay in shell variables.
#
# The expired-token check waits until the access token expires (5 minutes in
# staging, see access_token_validity_minutes). SKIP_EXPIRED=1 skips it.
set -uo pipefail

ENVIRONMENT="${1:-staging}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TF_DIR="$ROOT/infrastructure/terraform/environments/$ENVIRONMENT"
export AWS_PROFILE="${AWS_PROFILE:-construction-inventory-saas}"

PASS=0
FAIL=0
pass() { PASS=$((PASS + 1)); printf '  \033[32mPASS\033[0m %s\n' "$1"; }
fail() { FAIL=$((FAIL + 1)); printf '  \033[31mFAIL\033[0m %s\n' "$1"; }
check() { # check <description> <expected> <actual>
  if [[ "$3" == "$2" ]]; then pass "$1 ($3)"; else fail "$1 (expected $2, got $3)"; fi
}
check_in() { # check_in <description> <actual> <allowed...>
  local description="$1" actual="$2"; shift 2
  for allowed in "$@"; do [[ "$actual" == "$allowed" ]] && { pass "$description ($actual)"; return; }; done
  fail "$description (got $actual, expected one of: $*)"
}
http_code() { curl -s -o /dev/null -w '%{http_code}' --max-time 15 "$@"; }

OUTPUTS="$(terraform -chdir="$TF_DIR" output -json)" || { echo "terraform output failed" >&2; exit 1; }
out() { jq -r --arg k "$1" '.[$k].value // empty' <<<"$OUTPUTS"; }

REGION="$(out aws_region)"
APP_URL="$(out app_url)"
ALB_DNS="$(out alb_dns_name)"
POOL_ID="$(out cognito_user_pool_id)"
CLIENT_ID="$(out cognito_client_id)"
LOGIN_URL="$(out cognito_managed_login_url)"
DB_ID="$(out db_instance_identifier)"
CLUSTER="$(out ecs_cluster_name)"
SERVICE="$(out ecs_service_name)"
ADMIN_SECRET_ARN="$(jq -r '.cognito_seed_user_secret_arns.value["demo-admin@example.test"] // empty' <<<"$OUTPUTS")"

echo "Environment: $ENVIRONMENT  App: $APP_URL  Region: $REGION"

echo "== Edge and HTTPS (NFR-06)"
check "HTTP on CloudFront redirects to HTTPS" 301 "$(http_code "http://${APP_URL#https://}/")"
check "SPA served over HTTPS" 200 "$(http_code "$APP_URL/")"
check_in "Direct request to the ALB is refused" "$(http_code "http://$ALB_DNS/api/health")" 403 000

echo "== Database connectivity"
HEALTH="$(curl -s --max-time 15 "$APP_URL/api/health")"
check "GET /api/health returns db ok" '{"status":"ok","db":"ok"}' "$(jq -c '{status, db}' <<<"$HEALTH" 2>/dev/null || echo "$HEALTH")"

echo "== Cognito (AT-01, AT-02, AT-04)"
check "Managed login page loads over HTTPS" 200 "$(http_code -L "$LOGIN_URL")"
POOL="$(aws cognito-idp describe-user-pool --region "$REGION" --user-pool-id "$POOL_ID" --output json)"
check "Self sign-up enabled" false "$(jq -r '.UserPool.AdminCreateUserConfig.AllowAdminCreateUserOnly' <<<"$POOL")"
check "MFA off (AT-10)" OFF "$(jq -r '.UserPool.MfaConfiguration' <<<"$POOL")"
check "No Cognito groups" 0 "$(aws cognito-idp list-groups --region "$REGION" --user-pool-id "$POOL_ID" --query 'length(Groups)' --output text)"

if [[ -z "$ADMIN_SECRET_ARN" ]]; then
  fail "Seed user demo-admin@example.test secret not found in outputs"
else
  CREDS="$(aws secretsmanager get-secret-value --region "$REGION" --secret-id "$ADMIN_SECRET_ARN" --query SecretString --output text)"
  AUTH="$(aws cognito-idp initiate-auth --region "$REGION" --client-id "$CLIENT_ID" --auth-flow USER_PASSWORD_AUTH \
    --auth-parameters "USERNAME=$(jq -r .username <<<"$CREDS"),PASSWORD=$(jq -r .password <<<"$CREDS")" --output json 2>/dev/null)"
  unset CREDS
  ACCESS_TOKEN="$(jq -r '.AuthenticationResult.AccessToken // empty' <<<"$AUTH")"
  ID_TOKEN="$(jq -r '.AuthenticationResult.IdToken // empty' <<<"$AUTH")"
  unset AUTH

  if [[ -z "$ACCESS_TOKEN" ]]; then
    fail "Could not mint tokens for demo-admin@example.test"
  else
    pass "Minted tokens for demo-admin@example.test"
    check "/api/me without a token" 401 "$(http_code "$APP_URL/api/me")"
    check "/api/me with an id token (wrong token_use)" 401 "$(http_code -H "Authorization: Bearer $ID_TOKEN" "$APP_URL/api/me")"
    # Flip one character of the signature.
    SIG="${ACCESS_TOKEN##*.}"
    FIRST="${SIG:0:1}"; [[ "$FIRST" == "A" ]] && REPLACEMENT="B" || REPLACEMENT="A"
    TAMPERED="${ACCESS_TOKEN%.*}.${REPLACEMENT}${SIG:1}"
    check "/api/me with a tampered token" 401 "$(http_code -H "Authorization: Bearer $TAMPERED" "$APP_URL/api/me")"
    check "/api/me with a malformed token" 401 "$(http_code -H "Authorization: Bearer abc.def.ghi" "$APP_URL/api/me")"
    ME="$(curl -s --max-time 15 -H "Authorization: Bearer $ACCESS_TOKEN" "$APP_URL/api/me")"
    check "/api/me with an access token returns the user" demo-admin@example.test "$(jq -r '.email // "none"' <<<"$ME")"
    EXPIRED_TOKEN="$ACCESS_TOKEN"
    unset ACCESS_TOKEN ID_TOKEN TAMPERED
  fi
fi

echo "== Database and task (NFR-06, NFR-08, AT-07)"
DB="$(aws rds describe-db-instances --region "$REGION" --db-instance-identifier "$DB_ID" --output json)"
check "RDS not publicly accessible" false "$(jq -r '.DBInstances[0].PubliclyAccessible' <<<"$DB")"
check "RDS single-AZ" false "$(jq -r '.DBInstances[0].MultiAZ' <<<"$DB")"
check "RDS storage encrypted" true "$(jq -r '.DBInstances[0].StorageEncrypted' <<<"$DB")"

if [[ -n "$SERVICE" ]]; then
  SVC="$(aws ecs describe-services --region "$REGION" --cluster "$CLUSTER" --services "$SERVICE" --output json)"
  check "One ECS task running" 1 "$(jq -r '.services[0].runningCount' <<<"$SVC")"
  TASKDEF="$(aws ecs describe-task-definition --region "$REGION" --task-definition "$(jq -r '.services[0].taskDefinition' <<<"$SVC")" --output json)"
  CONTAINER="$(jq '.taskDefinition.containerDefinitions[0]' <<<"$TASKDEF")"
  check "No password in plain task environment" 0 "$(jq '[.environment[] | select(.name | test("PASSWORD|SECRET_VALUE"; "i"))] | length' <<<"$CONTAINER")"
  check "DB passwords injected via secrets block" 2 "$(jq '[.secrets[] | select(.name | test("PASSWORD"))] | length' <<<"$CONTAINER")"
  check "Task receives the app_user secret ARN" "$(out db_app_secret_arn)" "$(jq -r '.environment[] | select(.name == "DB_APP_SECRET_ARN") | .value' <<<"$CONTAINER")"
else
  fail "ECS service not created yet (run scripts/deploy.sh)"
fi

echo "== Secrets stay out of Terraform outputs (NFR-06)"
check "No sensitive outputs" 0 "$(jq '[.[] | select(.sensitive)] | length' <<<"$OUTPUTS")"
check "No token-like values in outputs" 0 "$(jq '[.. | strings | select(startswith("eyJ"))] | length' <<<"$OUTPUTS")"

echo "== State bucket (NFR-06)"
STATE_BUCKET="$(sed -n 's/^ *bucket *= *"\(.*\)"/\1/p' "$TF_DIR/backend.hcl" 2>/dev/null)"
if [[ -n "$STATE_BUCKET" ]]; then
  check "State bucket encrypted" true "$(aws s3api get-bucket-encryption --bucket "$STATE_BUCKET" --output json | jq '.ServerSideEncryptionConfiguration.Rules | length > 0')"
  check "State bucket blocks public access" true "$(aws s3api get-public-access-block --bucket "$STATE_BUCKET" --output json | jq '.PublicAccessBlockConfiguration | [.[]] | all')"
else
  fail "backend.hcl not found; cannot check the state bucket"
fi

if [[ -n "${EXPIRED_TOKEN:-}" && "${SKIP_EXPIRED:-0}" != "1" ]]; then
  echo "== Expired access token (AT-02)"
  PAYLOAD="$(cut -d. -f2 <<<"$EXPIRED_TOKEN" | tr '_-' '/+')"
  while (( ${#PAYLOAD} % 4 )); do PAYLOAD="$PAYLOAD="; done
  EXP="$(base64 -d <<<"$PAYLOAD" 2>/dev/null | jq -r .exp)"
  WAIT=$(( EXP - $(date +%s) + 5 ))
  if (( WAIT > 0 )); then echo "  waiting ${WAIT}s for the access token to expire…"; sleep "$WAIT"; fi
  check "/api/me with an expired token" 401 "$(http_code -H "Authorization: Bearer $EXPIRED_TOKEN" "$APP_URL/api/me")"
  unset EXPIRED_TOKEN
fi

echo
echo "Result: $PASS passed, $FAIL failed"
[[ "$FAIL" -eq 0 ]]
