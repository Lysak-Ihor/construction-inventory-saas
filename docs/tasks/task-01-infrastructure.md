# task-01 — Cloud foundation (Terraform) and Cognito identity

Status: in progress (code complete; staging not yet applied) · Owner: claude · Created: 2026-12-21

## Summary

Write the Terraform estate for the Equipment Platform MVP on AWS in an EU region. It covers a VPC, CloudFront in front of an ALB, one ECS Fargate service, ECR, RDS PostgreSQL, a Cognito user pool with managed login, Secrets Manager and CloudWatch logs. Add a minimal Fastify "smoke" API in one Docker image so the stack can be checked end to end: HTTPS through CloudFront, a token issued by Cognito and verified by the API, and a connection to the database using credentials from Secrets Manager.

This task delivers the hosting and identity foundation only. The database is provisioned without tables. Schema, RLS policies and creating the database roles are task-02. Product features (assets, requests, ledger, invoices) and the real React app come in later tasks.

## References

- `docs/project-overview.md`: Technology Stack, High-Level Architecture, Key Design Decisions D10 and D11.
- `docs/srs.md` §2.4 (operating environment), §2.5 (design constraints), §5.2 (identity provider), §3.9 AT-01, AT-02, AT-04, AT-06, AT-07, AT-10.
- NFRs: NFR-01 (capacity), NFR-06 (security), NFR-07 (privacy, demo data only), NFR-08 (one small EU server, no uptime guarantee), NFR-11 (identity behind one adapter).

## Decisions (to confirm with the stakeholder before starting)

These are proposed. Confirm each one and record it in Notes before writing code.

1. **Hosting: AWS, provisioned with Terraform.** The project overview lists Railway as the leading option and leaves hosting to the deployment stage. This task chooses AWS instead: Cognito already runs there, so one provider and one IaC estate cover everything. When this is confirmed, update the Hosting row in `docs/project-overview.md` and `docs/srs.md` §2.4.
2. **Region: `eu-central-1` (Frankfurt)** for every resource, Cognito included (AT-01). CloudFront is global by nature.
3. **Account and profile:** to be provided by the stakeholder (`<AWS_ACCOUNT_ID>`, AWS CLI profile `<PROFILE>`). Do not guess them.
4. **Compute: one ECS Fargate service, `desired_count = 1`.** Fargate is the "one small server" of NFR-08. The service runs 0.5 vCPU and 1 GB of memory, which leaves room for PDF rendering with @react-pdf/renderer inside the API. It runs a single task on purpose: scheduled work (reservation state changes, monthly payments, NFR-04) will run inside the API process, so no EventBridge or worker service is needed. Autoscaling is off.
5. **Database: RDS for PostgreSQL, single-AZ, `db.t4g.micro`, 20 GB gp3, encrypted.** Use the latest major version RDS supports (17 or newer). Aurora is not used because it costs more than a demo for 5 companies needs (NFR-01). Later migrations will need the `btree_gist` extension (exclusion constraint on reservations) and `pgcrypto`/`uuid` support; check that the chosen version supports them.
6. **HTTPS without a domain:** a CloudFront distribution with the default `*.cloudfront.net` certificate fronts the ALB. This meets NFR-06 "HTTPS only" and gives Cognito a valid HTTPS callback URL, because Cognito rejects HTTP callbacks other than localhost. HTTPS directly on the ALB stays opt-in through `domain_name` and `certificate_arn` variables, for when a real domain exists.
7. **No NAT gateway (cost).** The ALB and ECS tasks sit in public subnets. Tasks get a public IP so they can pull from ECR and fetch Cognito's JWKS, and their security group accepts traffic only from the ALB. RDS sits in private subnets and accepts traffic only from the ECS security group. The ALB accepts traffic only from CloudFront, through the managed prefix list `com.amazonaws.global.cloudfront.origin-facing` plus a secret origin header that CloudFront adds and the ALB listener rule checks.
8. **Roles do not live in Cognito.** Unlike a groups-based design, Cognito only proves who the user is. Companies, memberships and the four roles (Admin, PM, Equipment Manager, Foreman) live in the platform database (AT-03, D11). Create no Cognito groups.
9. **Lifecycle of the automated run: apply → verify → destroy.** The configuration stays in the repo so it can be applied again by hand. The stakeholder may ask to keep staging running; if so, record that in Notes.

## Shared contract

### Image and runtime

- One multi-stage Docker image built from the repo-root `Dockerfile`. For now it builds only the smoke API (`apps/api`); later tasks add the React build, copied into the API's `dist/public`. ECR repository: `equipment-platform-app`.
- The container listens on `PORT=8080`. The ALB health check calls `GET /api/health`.
- One CloudWatch log group per environment, `/ecs/equipment-platform-<env>`, retained for 14 days.

### Backend environment variables (ECS task definition)

| Variable | Source |
| --- | --- |
| `PORT=8080`, `NODE_ENV`, `AWS_REGION` | plain values |
| `COGNITO_USER_POOL_ID`, `COGNITO_CLIENT_ID` | Terraform outputs |
| `COGNITO_ISSUER` = `https://cognito-idp.<region>.amazonaws.com/<userPoolId>` | Terraform output; JWKS is `${COGNITO_ISSUER}/.well-known/jwks.json` |
| `COGNITO_DOMAIN` (managed login base URL) | Terraform output |
| `PUBLIC_BASE_URL` (CloudFront URL) | Terraform output |
| `DB_HOST`, `DB_PORT`, `DB_NAME` | Terraform outputs |
| `DB_ADMIN_SECRET_ARN` | RDS-managed master user secret; used only by migrations (task-02) |
| `DB_APP_SECRET_ARN` | Secret for the `app_user` role, which cannot bypass RLS (AT-07); the role itself is created by task-02's first migration |

Inject secrets through the task definition's `secrets` block (ECS execution role), never as plain environment values.

### Smoke API routes (`apps/api`, Fastify + TypeScript)

Keep this minimal: it exists to prove the infrastructure works, and task-02 and later tasks grow it into the real API.

- `GET /api/health`: public. Returns `{ status: "ok", db: "ok" | "error" }` after running `SELECT 1` with the admin credentials. Until task-02 creates `app_user`, the smoke check uses the admin secret; once task-02 is done, the check switches to `app_user`.
- `GET /api/me`: requires a token. Verifies the Cognito **access** token: signature via JWKS, `iss`, `token_use = "access"` and `client_id`. Access tokens carry no `aud`. Returns `{ sub, email }`. Verification lives behind an identity adapter module (`src/identity/`), so the identity provider can be replaced by touching only that module (D11, NFR-11).
- Any other non-`/api` path returns a placeholder HTML page with a "Sign in" link to the Cognito managed login. This stands in for the SPA until the frontend task.

### Cognito (module `cognito`)

- User pool in `eu-central-1`, on the Essentials tier, with email as the username. Self sign-up is enabled, because anyone can sign up (AT-04). Email addresses are verified automatically, the pool sends email with Cognito's default sender (enough for a demo), and the password policy is at least 10 characters with mixed character classes.
- MFA is `OFF` (AT-10; MFA comes before go-live). Advanced security features are off.
- A public app client (no secret) using the authorization code flow with PKCE and the scopes `openid email profile`. Callback and logout URLs are the CloudFront URL plus `http://localhost:5173` for local development.
- A managed login domain (Cognito prefix domain) with managed login version 2 and default branding (`aws_cognito_managed_login_branding`). Sign-up, sign-in and forgot password run on the hosted pages (§5.2).
- In staging only, `ALLOW_USER_PASSWORD_AUTH` is enabled so tests can mint tokens without a browser. A variable controls it, and it defaults to `false` in production.
- Seed two demo users with test emails, as NFR-07 requires: `demo-admin@example.test` and `demo-foreman@example.test`. Their passwords are generated as ephemeral values and stored in Secrets Manager. They are Cognito identities only: their company memberships are seeded by task-02.

### Terraform layout

```
infrastructure/terraform/
  bootstrap/                       # local state → S3 state bucket
  modules/
    network/  ecr/  cognito/  secrets/  rds-postgres/  alb/  cloudfront/  ecs-service/
  environments/
    staging/                       # applied in this task
    production/                    # authored, validate- and plan-clean, not applied
```

- **bootstrap/**: local-state root that creates the S3 state bucket `equipment-platform-tfstate-<account_id>`. The bucket is versioned, encrypted with SSE-S3 or KMS, blocks public access, and uses native S3 locking (`use_lockfile = true`, no DynamoDB table).
- **modules/**: reusable modules. Wrap `terraform-aws-modules/*` where one exists (vpc, alb, ecs, rds, ecr, security-group). `cognito`, `cloudfront` and `secrets` are first-party modules. Look up the latest versions on the Terraform Registry (context7 if available) at implementation time and pin them exactly.
- **environments/**: each environment composes the modules and has its own backend key and `terraform.tfvars`. Production differs only in variables: deletion protection on, final snapshot on, `ALLOW_USER_PASSWORD_AUTH` off, longer backup retention.
- **Versions:** Terraform `>= 1.11` (needed for ephemeral values and write-only arguments) and the latest AWS provider `6.x`, pinned in `versions.tf` and committed with `.terraform.lock.hcl`.
- **Tags:** `Project = equipment-platform`, `Environment = <env>`, `ManagedBy = terraform`, applied through the provider's `default_tags`.
- **Two-phase apply** (avoids the image ⇄ infrastructure chicken-and-egg):
  - Phase 1 applies all infrastructure. The ECS service is created only when `app_image` is not empty, so phase 1 runs without it.
  - Build the image, then push it to ECR.
  - Phase 2 runs `terraform apply -var app_image=<uri>:<tag>`, which creates the service with `desired_count = 1`.
- **Secrets never in state:**
  - The RDS master password uses `manage_master_user_password = true`, so RDS creates and owns the secret.
  - The `app_user` and seed-user passwords use `ephemeral "random_password"` and write-only arguments (`secret_string_wo` with `secret_string_wo_version`), so they never reach state or plan output.
  - Outputs that point to secrets return ARNs only, never values.
- **IAM, least privilege:**
  - The execution role can pull from this ECR repository, write to this log group, and call `secretsmanager:GetSecretValue` on the two database secrets.
  - The task role has no permissions yet.
- **Cost guard:** an AWS Budgets monthly budget, by default €50, that emails an alert address set in `terraform.tfvars`. Do not commit a real address; use a placeholder.

## Scope

**In scope:**

- The state bootstrap.
- The eight reusable modules.
- The staging and production environments.
- The Cognito pool, app client, managed login and seed users.
- The RDS PostgreSQL instance with its credentials in Secrets Manager.
- The ECS service, ALB and CloudFront HTTPS front.
- ECR and CloudWatch logs.
- The budget alert.
- The smoke API and the multi-stage `Dockerfile`.
- An automated apply → verify → destroy run.
- `docs/infrastructure.md`: how to apply, how to verify, how to tear down, and the cost estimate.

**Out of scope:**

- The database schema, migrations, RLS policies and creating `app_user` (task-02).
- Companies, memberships, roles and every product endpoint.
- The real React/TanStack Router app.
- Sending invitation emails (open question: SES and its sandbox).
- A custom domain and an ACM certificate.
- A CI/CD pipeline.
- Applying production.
- MFA, WAF and multi-AZ (before go-live).

## Acceptance criteria

- **IaC-1:** Every resource is defined in Terraform and version-controlled. `terraform fmt -check`, `terraform validate` and `tflint` pass for every root. Staging is applied. Production plans cleanly against the same modules.
- **IaC-2:** All resources are in `eu-central-1`, except CloudFront and its global dependencies.
- **AT-01:** The Cognito managed login page loads over HTTPS. A new user can sign up with email and password, confirm their email and sign in. Forgot password works.
- **AT-02:** `GET /api/me` returns 200 with a valid Cognito access token. It returns 401 when the token is missing, expired, has been tampered with, or is an id token (wrong `token_use`). Token verification happens only inside the identity adapter module.
- **AT-04:** Self sign-up is enabled on the pool, and no Cognito groups exist.
- **AT-07 (prep):** A separate `app_user` secret exists for the role that cannot bypass RLS, and the ECS task receives its ARN.
- **NFR-06:**
  - The app is reachable only over HTTPS through CloudFront: HTTP redirects to HTTPS, and a request sent straight to the ALB is refused.
  - RDS is not publicly accessible.
  - No secret appears in the repository, in `terraform show` or `terraform output`, or in plain task definition environment variables.
  - The state bucket is encrypted and blocks public access.
- **NFR-08:** One ECS task, one single-AZ database instance, in an EU region.
- **DB connectivity:** `GET /api/health` through the CloudFront URL returns `{ status: "ok", db: "ok" }`.
- **Teardown:** `terraform destroy` on staging leaves no resources behind (only the state bucket remains), checked with the Resource Groups Tagging API filtered on `Project = equipment-platform`.

## Implementation notes

- **Token verification:** verify the access token with `aws-jwt-verify`, which handles JWKS caching and the Cognito claim checks, or with `@fastify/jwt` plus `get-jwks`. Pick one and wrap it in the identity adapter. Use the latest versions, checked on npm at implementation time.
- **CloudFront caching:**
  - Default behavior: `CachingDisabled` plus the `AllViewerExceptHostHeader` origin request policy. This forwards `Authorization` and the company header later tasks will add.
  - A second behavior for `/assets/*` uses `CachingOptimized`, ready for the SPA build.
  - Set the origin protocol to HTTP-only to the ALB, unless the ALB has a certificate.
- **ALB:**
  - A listener rule forwards only requests that carry the secret origin header. The default action returns 403.
  - Store the header value in Secrets Manager.
  - Pass it to CloudFront as a write-only or ephemeral value where the provider supports it; otherwise document that it is in state.
- **Cognito domain prefix:** `equipment-platform-<env>-<random suffix>`, because prefixes must be unique across AWS.
- **Avoiding a dependency cycle:** the Cognito callback URLs depend on the CloudFront domain, and CloudFront does not depend on Cognito, so the order stays acyclic: network → alb → cloudfront → cognito → ecs.
- **Time zones:** the server and database run in UTC (D10). Do not set `TZ` on the task.
- **Verification script:** add `scripts/verify-staging.sh`. It mints tokens with `aws cognito-idp initiate-auth` (USER_PASSWORD_AUTH) for the seed users, then checks:
  - `/api/health`: expects 200, with `db: "ok"`.
  - `/api/me` without a token: expects 401.
  - `/api/me` with an id token: expects 401.
  - `/api/me` with an access token: expects 200.
  - The managed login URL: expects 200.
  - The ALB DNS name called directly: expects 403 or a timeout.
  - `http://` on the CloudFront URL: expects 301.
- **Cost estimate (staging, per month, roughly):**

  | Resource | Estimate |
  | --- | --- |
  | ALB | ~€18 |
  | Fargate, 0.5 vCPU / 1 GB | ~€18 |
  | RDS `db.t4g.micro` | ~€14 |
  | Public IPv4 addresses | ~€4–7 |
  | CloudFront, Cognito, ECR, logs at demo volume | about €0 |

  Put the final figures in `docs/infrastructure.md`.

## Open questions

- Is AWS (replacing Railway) acceptable to the client as the MVP host?
- Which AWS account and profile should be used, and which address receives budget alerts?
- How will invitation emails be sent? Options: SES (needs production access, or sending only to verified test addresses in the sandbox) or Cognito's own email. This affects AT-05 and is deferred to the users and invitations task.
- Should staging stay running after verification for demos, or be destroyed?

## Definition of done

- Every acceptance criterion passes, and the evidence from `scripts/verify-staging.sh` is captured in Notes.
- `docs/infrastructure.md` covers prerequisites, bootstrap, the two-phase apply, verification, teardown and costs.
- The Hosting row in `docs/project-overview.md` and `docs/srs.md` §2.4 is updated to the confirmed decision.
- Staging has been destroyed, or kept running at the stakeholder's request with the teardown commands documented, and no resources are left orphaned.

## Notes

- 2026-12-21: Task created from `docs/project-overview.md` and `docs/srs.md`. The decisions above are awaiting stakeholder confirmation.
- 2026-12-21: Stakeholder confirmed decision 1 (AWS + Terraform, state in S3) and the AWS CLI profile `construction-inventory-saas` (decision 3). The Hosting rows in `docs/project-overview.md` and `docs/srs.md` §2.4 are updated. Decisions 2 and 4–9 are implemented as proposed. Still open: the account ID (the profile is not yet configured on the development machine), the budget alert address (placeholder `budget-alerts@example.test`), and whether staging stays running after verification.
- 2026-12-21: Stakeholder extended the scope: a real Vite + React app (TanStack Router, `react-oidc-context`) replaces the placeholder page. It has a public route `/`, an auth route `/login` with `/auth/callback`, and a private route `/dashboard` that calls `/api/me`. It ships in the same image, served by the API with an SPA fallback. The placeholder page is kept as the fallback when the image has no web build. The stakeholder also asked to use `terraform-aws-modules` wherever one exists, so `cloudfront` and `secrets` (and the seed-user secrets) wrap `terraform-aws-modules/cloudfront` and `terraform-aws-modules/secrets-manager`. `cognito` stays first-party because no such module exists.
- 2026-12-21: Implementation choices and deviations:
  - Versions: Terraform ≥ 1.11, AWS provider 6.75.0, random 3.9.1; modules vpc 6.9.0, security-group 6.0.0, ecr 3.2.1, rds 7.2.2, alb 10.5.1, ecs 7.9.0, cloudfront 6.8.0, secrets-manager 2.2.0. Node 24, pnpm 12, Fastify 5, `aws-jwt-verify` 5, React 19, Vite 8, TypeScript 7, TanStack Router 1.
  - PostgreSQL 18 (latest major). `btree_gist` and `pgcrypto` are available on it. Check that it is orderable for `db.t4g.micro` before applying (see `docs/infrastructure.md`).
  - Fargate runs on ARM64 (Graviton, cheaper). The image is built for `linux/arm64`.
  - The web client also allows the `aws.cognito.signin.user.admin` scope, because access tokens carry no email and the identity adapter reads it with Cognito `GetUser` to return `{ sub, email }` from `/api/me`.
  - `aws_cognito_user` has no write-only password argument. Terraform creates the seed users without a password, and a `local-exec` provisioner sets an ephemeral password with the AWS CLI and stores it in Secrets Manager, so the password never reaches state.
  - The origin-verify header value is in Terraform state, because CloudFront `custom_header` and the ALB rule condition have no write-only form. The state bucket is private, encrypted and TLS-only.
  - The web app reads its Cognito settings from a new public `GET /api/config`, so one image serves every environment.
  - The staging access tokens live 5 minutes, so `scripts/verify-staging.sh` can check that an expired token gets 401.
  - The budget is in USD, because AWS Budgets uses the account's billing currency.
  - The ECR repository is `equipment-platform-app` in staging and `equipment-platform-app-production` in production, so both can share one account.
  - The revised cost estimate is about $67–70 a month, because the task's rough estimate left out the three public IPv4 addresses and five secrets. A month-long staging therefore exceeds the default $50 budget. See `docs/infrastructure.md`.
- 2026-12-21: Verified locally:
  - `terraform fmt -check`, `terraform validate` and `tflint` (with the AWS ruleset) pass for bootstrap, staging and production.
  - The API and web app type-check, lint and build.
  - The Docker image builds for arm64 and runs with a read-only root filesystem. Routes checked: `/api/health` 200, `/api/me` without a token 401, `/api/config` 200, SPA routes return `index.html`, hashed assets get immutable caching.
  - Not done yet: phase 1/2 apply, `scripts/verify-staging.sh`, production `plan` and the destroy. They need working credentials for the `construction-inventory-saas` profile.
- 2026-12-26: The region was briefly switched to `us-east-1` and then reverted. Decision 2 stands: everything regional, Cognito included, runs in `eu-central-1`, in line with AT-01 and NFR-08. Every `aws_profile` variable now defaults to `construction-inventory-saas`, and the tfvars no longer set it. The account previously used is restricted by AWS; the stakeholder is setting up IAM Identity Center on a working account, and applying waits for that.
