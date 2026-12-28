# Infrastructure

How the Equipment Platform MVP is hosted on AWS, and how to create, verify, deploy and tear down an environment. Written for developers working on this repository.

Everything is defined in Terraform under [`infrastructure/terraform/`](../infrastructure/terraform/). Region: `eu-central-1` (Frankfurt) for every regional resource. CloudFront is global.

## Architecture

```
Browser ──HTTPS──▶ CloudFront (*.cloudfront.net cert)
                     │  adds X-Origin-Verify: <secret>
                     ▼  HTTP, CloudFront origin-facing IPs only
                   ALB (public subnets) ── no header → 403
                     │
                     ▼  port 8080, ALB security group only
                   ECS Fargate task (1 × 0.5 vCPU / 1 GB, ARM64, public IP, no NAT)
                     │  Fastify API: /api/*  +  React SPA (static, SPA fallback)
                     ├──▶ RDS PostgreSQL 18 (db.t4g.micro, single-AZ, isolated subnets, TLS)
                     ├──▶ Secrets Manager (DB credentials, injected at task start)
                     └──▶ Cognito (JWKS, GetUser)

Browser ──▶ Cognito managed login (v2): sign-up, sign-in, forgot password
```

| Concern | How |
| --- | --- |
| HTTPS without a domain | CloudFront default certificate. HTTP viewers get a 301 to HTTPS. Set `domain_name` + `certificate_arn` to add HTTPS on the ALB once a domain exists. |
| ALB is not reachable directly | Its security group admits only the `com.amazonaws.global.cloudfront.origin-facing` prefix list, and its listener forwards only requests with the secret `X-Origin-Verify` header; everything else gets 403. |
| No NAT gateway | Tasks run in public subnets with a public IP (to reach ECR, Cognito and Secrets Manager); their security group admits only the ALB. |
| Database is private | Isolated subnets with no internet route; security group admits only the app tasks on 5432; `publicly_accessible = false`; `rds.force_ssl = 1`; `timezone = UTC`. |
| Identity | Cognito user pool (Essentials tier), email as username, self sign-up, MFA off. Public app client with authorization code + PKCE. No Cognito groups: roles live in the platform database. |
| Token verification | Only in [`apps/api/src/identity/`](../apps/api/src/identity/), with `aws-jwt-verify`: signature (JWKS), `iss`, `exp`, `token_use = access`, `client_id`. |
| Logs | `/ecs/equipment-platform-<env>`, 14 days. |
| Cost guard | AWS Budgets monthly budget with e-mail alerts at 80 % actual and 100 % forecast. |

### Terraform layout

```
infrastructure/terraform/
  .tflint.hcl
  bootstrap/              local state → S3 state bucket, writes environments/*/backend.hcl
  modules/
    network/              VPC (terraform-aws-modules/vpc) + app and db security groups (…/security-group)
    ecr/                  terraform-aws-modules/ecr; immutable tags, keeps 10 images
    secrets/              terraform-aws-modules/secrets-manager; app_user DB secret (write-only), origin-verify header
    rds-postgres/         terraform-aws-modules/rds; RDS-managed master password
    alb/                  terraform-aws-modules/alb; 403 default, header-gated forward rule
    cloudfront/           terraform-aws-modules/cloudfront; CachingDisabled default, CachingOptimized for /assets/*
    cognito/              first-party (no terraform-aws-modules equivalent); pool, client, managed login v2, seed users
    ecs-service/          terraform-aws-modules/ecs cluster + service; least-privilege execution role
  environments/
    staging/              applied
    production/           same main.tf/variables.tf; differs only in backend key and terraform.tfvars
```

Module and provider versions are pinned exactly (Terraform `>= 1.11`, AWS provider `6.75.0`, random `3.9.1`; vpc `6.9.0`, security-group `6.0.0`, ecr `3.2.1`, rds `7.2.2`, alb `10.5.1`, ecs `7.9.0`, cloudfront `6.8.0`, secrets-manager `2.2.0`). Lock files are committed for macOS and Linux (arm64 and amd64).

**Adding an environment:** copy `environments/staging` to `environments/<name>`, change the `key` in `backend.tf` and the values in `terraform.tfvars` (at least `environment`, `vpc_cidr` and `ecr_repository_name`), add the name to `environments` in `bootstrap/variables.tf` and re-apply the bootstrap to generate its `backend.hcl`.

## Prerequisites

- An AWS account and an AWS CLI profile named `construction-inventory-saas` (the default of every `aws_profile` variable; set it to `null` to use the default credential chain instead) with administrator access (for example via IAM Identity Center: `aws configure sso --profile construction-inventory-saas`).
- Terraform `>= 1.11`, AWS CLI v2, Docker with `buildx`, Node.js 24 and pnpm 12, `jq`, `curl`, and [`tflint`](https://github.com/terraform-linters/tflint/releases).

```bash
export AWS_PROFILE=construction-inventory-saas
aws sts get-caller-identity          # confirm the account
```

Check that the database version is offered for the instance class (the default is PostgreSQL 18):

```bash
aws rds describe-orderable-db-instance-options --region eu-central-1 --engine postgres \
  --db-instance-class db.t4g.micro --query 'OrderableDBInstanceOptions[].EngineVersion' --output text
```

If 18 is not listed, set `db_engine_version` to the newest listed major. `btree_gist` and `pgcrypto` are available on every supported RDS PostgreSQL version; `gen_random_uuid()` is built in.

## 1. Bootstrap the state bucket (once per account)

```bash
cd infrastructure/terraform/bootstrap
terraform init
terraform apply
```

This creates `equipment-platform-tfstate-<account_id>` (versioned, SSE-S3, public access blocked, TLS-only policy, `prevent_destroy`) and writes `environments/staging/backend.hcl` and `environments/production/backend.hcl`. Those files are gitignored because they name the account. Locking uses S3 native lock files (`use_lockfile = true`); there is no DynamoDB table.

## 2. Phase 1: infrastructure without the service

```bash
cd infrastructure/terraform/environments/staging
# Optional: set a real budget address locally (do not commit it)
#   budget_alert_email = "you@your-domain"   in terraform.tfvars
terraform init -backend-config=backend.hcl
terraform apply
```

`app_image` is empty, so everything except the ECS service is created: VPC, security groups, ALB, CloudFront, Cognito (and seed users), RDS, secrets, ECR, the ECS cluster, log group and IAM policy. RDS and CloudFront take roughly 10–15 minutes.

The seed users (`demo-admin@example.test`, `demo-foreman@example.test`) get a generated password through a `local-exec` provisioner that calls the AWS CLI, so the CLI must be installed where you run `terraform apply`. Their passwords are in Secrets Manager under `equipment-platform/staging/cognito/seed-users/<email>`.

## 3. Phase 2: build, push and deploy the image

```bash
scripts/deploy.sh staging            # asks for confirmation before applying
AUTO_APPROVE=1 scripts/deploy.sh staging
```

The script logs in to ECR, builds the root [`Dockerfile`](../Dockerfile) for `linux/arm64`, pushes `<repo>:<git-sha>-<timestamp>`, writes `app_image` to `app-image.auto.tfvars` (gitignored) and runs `terraform apply`. That creates the service with one task and waits until it is stable. Later deploys use the same command. Because the image is kept in `app-image.auto.tfvars`, a plain `terraform apply` keeps the service; `terraform apply -var app_image=<uri>:<tag>` also works.

The image contains the API and the React build. The API serves `/api/*`, the static files, and `index.html` for any other path. The web app reads its Cognito settings from `GET /api/config` at start-up, so one image works in every environment.

## 4. Verify

```bash
scripts/verify-staging.sh staging              # about 6 minutes (waits for a token to expire)
SKIP_EXPIRED=1 scripts/verify-staging.sh staging
```

It mints tokens for `demo-admin@example.test` with `USER_PASSWORD_AUTH` (enabled in staging only) and checks:

- HTTP on the CloudFront URL → 301; the SPA → 200 over HTTPS; the ALB called directly → 403 or timeout.
- `GET /api/health` → `{ "status": "ok", "db": "ok" }`.
- The managed login page → 200; self sign-up enabled; MFA off; no Cognito groups.
- `GET /api/me`: no token → 401, id token → 401, tampered token → 401, malformed token → 401, access token → 200 with the user's email, expired token → 401.
- RDS not publicly accessible, single-AZ, encrypted; one ECS task running; no password in the plain task environment; database passwords injected through the `secrets` block; the task receives the `app_user` secret ARN.
- No sensitive or token-like values in `terraform output`; the state bucket is encrypted and blocks public access.

Manual check of AT-01 in a browser: open the app URL, choose **Sign in**, then **Sign up** on the managed login page with an address you can read, confirm it with the e-mailed code, and you land on `/dashboard`, which calls `/api/me`. Try **Forgot password** as well. Cognito's default sender is limited to a small number of e-mails per day.

## 5. Tear down

```bash
cd infrastructure/terraform/environments/staging
terraform destroy
rm -f app-image.auto.tfvars
../../../../scripts/check-teardown.sh staging
```

Staging sets deletion protection off, skips the final snapshot, force-deletes the ECR repository and deletes secrets without a recovery window, so `destroy` removes everything and the environment can be recreated with the same names. `check-teardown.sh` lists anything still tagged `Project=equipment-platform, Environment=staging` in `eu-central-1` and `us-east-1` (CloudFront); only the state bucket should remain. The Tagging API is eventually consistent, so run it again if a resource deleted a minute ago is still listed.

Production keeps deletion protection on (RDS, ALB, Cognito), takes a final snapshot, keeps ECR images and uses a 30-day secret recovery window. It is authored and must plan cleanly but is not applied in task-01.

## Local development

```bash
pnpm install
cp apps/api/.env.example apps/api/.env     # fill in Cognito values from `terraform output`
pnpm dev:api                               # http://localhost:8080
pnpm dev:web                               # http://localhost:5173 (proxies /api to :8080)
```

`http://localhost:5173/auth/callback` is a registered callback URL in staging, so sign-in works against the staging user pool. For `/api/health` to report `db: "ok"` locally, point the `DB_*` variables at a local PostgreSQL (`DB_SSL=disable`).

## Secrets and state

| Secret | Where it lives | In Terraform state? |
| --- | --- | --- |
| RDS master password | Created and owned by RDS (`manage_master_user_password`) | No (only the ARN) |
| `app_user` password | Ephemeral `random_password` → `secret_string_wo` | No |
| Seed user passwords | Ephemeral `random_password` → AWS CLI in a provisioner | No |
| Origin-verify header value | `random_password` → Secrets Manager; also CloudFront `custom_header` and the ALB rule | **Yes.** Neither CloudFront nor the ALB rule has a write-only argument. The state bucket is private, encrypted and TLS-only. Rotate by bumping `origin_verify_version` in the `secrets` module. |

The ECS execution role may pull only from this ECR repository, write only to this log group and read only the two database secrets. The task role has no permissions. Outputs reference secrets by ARN only.

RDS rotates the master password every 7 days by default. The running task keeps the password it started with, so `/api/health` reports `db: "error"` after a rotation until the next deploy. task-02 moves the health check to `app_user`, which is not rotated automatically.

## Costs

Staging, `eu-central-1`, on-demand list prices in USD, running a full month at demo traffic:

| Resource | Basis | Per month |
| --- | --- | --- |
| Application Load Balancer | $0.027/h + minimal LCU | ~$20 |
| Fargate, 0.5 vCPU / 1 GB, ARM64 | ~$0.0227/h | ~$17 |
| RDS `db.t4g.micro`, single-AZ | ~$0.019/h | ~$14 |
| RDS storage, 20 GB gp3 | ~$0.137/GB | ~$3 |
| Public IPv4 addresses | 3 × $0.005/h (2 for the ALB, 1 for the task) | ~$11 |
| Secrets Manager | 5 secrets × $0.40 | ~$2 |
| CloudFront, Cognito (Essentials, < 10,000 MAU), ECR, CloudWatch Logs | free tier / demo volume | ~$0–1 |
| **Total** | | **~$67–70** (≈ €62–65) |

That is about $0.10 per hour, so an apply → verify → destroy run costs well under $1. A staging environment left running for a whole month exceeds the default $50 budget, which is intended to trigger the alert. Raise `budget_limit_amount` if staging is kept running for demos. Prices change; check the [AWS Pricing Calculator](https://calculator.aws/) before relying on these numbers.

## Troubleshooting

- **`InvalidParameterCombination` for the DB engine version**: the version is not offered for `db.t4g.micro` in the region; see Prerequisites.
- **Managed login domain already taken**: the prefix has a random suffix; `terraform apply -replace=module.cognito.random_string.domain_suffix` picks a new one.
- **Service never becomes stable**: check `/ecs/equipment-platform-staging` in CloudWatch Logs. The circuit breaker rolls back a failed deployment.
- **Budget creation fails on currency**: `budget_currency` must match the account's billing currency.
