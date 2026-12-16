# Construction tech startup — RFP

## Product description

A SaaS platform for construction contractors that lets them reserve, rate, allocate, and invoice internal equipment, turning equipment from a cost center into a profit center by tracking investment against revenue at the individual asset level.

## Modules

### Asset Catalog

- Asset CRUD (units, kits, groups)
- Type / category / class / make / model hierarchy
- Unified identifiers (RFID, QR, telematics)
- Full metadata audit history

### Asset Investment & Profitability Tracking

- Initial cost and acquisition type (purchase / lease)
- Monthly payments and payoff date
- Parts, maintenance, and labor cost entry
- Spend / Earn / Net Position calculation
- Per-asset financial summary

### Reservations & Availability

- Workflow: request → pending → approved → reserved → on site → returned
- Calendar-based availability with conflict detection
- Configurable buffer periods
- Escalating alerts for blocked assets

### Rate Engine

- Rate types: hourly / daily / weekly / monthly / 28-day
- Rate assignment at unit / group / job / customer level
- Rate versioning with effective dates

### Customers & Job Binding

- Customer profiles (internal and external)
- Reservation binding to job / location / phase / cost code
- Customer-level billing rules

### Invoicing

- Internal and external invoices
- Export to CSV / PDF / ERP format
- End-to-end audit trail: reservation → rate → invoice

### Roles & Permissions

- Roles and role templates (PM, Foreman, Equipment Manager)
- Access scoping by asset group, job, warehouse
- Approval workflows tied to permissions

### Authentication & Security

- JWT-based authentication with refresh tokens
- External provider support (Auth0, Cognito)
- Multi-factor authentication (TOTP)
- Password reset, account lockout
- API key management and rate limiting
- Tenant data isolation (row-level security)

### GDPR & Data Privacy

- Data deletion workflow (GDPR Article 17)
- Legal hold support
- Configurable data retention policies
- CCPA compliance support

### Asset Status Management

- 7 physical statuses (available, on site, needs maintenance, etc.)
- Status transition checkpoints with confirmation
- Status change history

### Warehouse & Organization Hierarchy

- Region → district → warehouse → department → group
- Asset ownership assignment by warehouse
- Asset transfer workflow between warehouses

### Request Management & Approval Workflow

- Simplified workflow: requested → pending → approved / declined / canceled
- Decline reason capture
- Email notifications on status change
- Manager request queue

### Asset Delivery Workflow

- Per-asset delivery status with inspections
- Photo and signature confirmation at check-in / check-out
- Manual location capture at drop-off
- Damage reporting

### Purchase Orders

- Internal (job/department chargebacks) and external (vendor) POs
- Multi-job cost allocation
- Threshold-based approvals

### Communications & Integrations

- In-app threaded messaging, push notifications
- Webhooks with HMAC signatures
- Generic telematics ingestion endpoint
- Generic ERP invoice export

### Tagging, Analytics & Saved Views

- Flexible tagging across entities (assets, jobs, customers, etc.)
- Top 5 requested / utilized assets
- Spend vs. Earn dashboard
- Saved, shareable filtered views

### Mobile Catalog & UX

- Multi-asset reservation cart
- Asset favorites
- Saved filters

### AI/ML Foundation (Infrastructure Only)

- Vector embeddings on assets and customer profiles (for future semantic search / similarity matching)
- Infrastructure created but not activated in MVP; activation deferred to a later phase
