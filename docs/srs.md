# Equipment Platform MVP — Software Requirements Specification

Dec 11, 2026 (updated Dec 21, 2026) · @Ihor

## 1. Introduction

### 1.1 Purpose

This SRS defines what the Equipment Platform MVP must do so the team can design, build and test it. The MVP is a working demo of one loop: register an asset and its costs, book it to a job, invoice the booking, and show the asset's Spend, Earn and Net. It is used to start a conversation with a prospective client, runs on demo data only, and has no success metrics or demo date.

Readers are the delivery team (developers, QA, design) and the client, a construction tech startup.

### 1.2 Product scope

The platform is a multi-tenant SaaS web app for construction contractors that own or lease equipment. Its aim is to turn equipment from a cost center into a profit center by tracking investment against revenue for each asset. The client's RFP lists 20 modules; the MVP delivers nine of them, with Asset Investment & Profitability at the center.

| ID | Module | MVP capability |
| --- | --- | --- |
| AC | Asset Catalog | Single physical units typed from a company list; add, edit, archive |
| AIP | Asset Investment & Profitability | Append-only per-asset ledger; purchase, financed and lease costs; manual expenses; Spend, Earn, Net |
| RE | Rate Engine | Hourly, daily, weekly, 28-day rates; greedy split with caps; price fixed at reservation |
| CJ | Customers & Jobs | Internal or external customers, each with jobs |
| RA | Requests & Approval | One asset per request; approved, declined, canceled or failed |
| RV | Reservations & Availability | Reserved → on site → returned; whole hours; no double booking; cancel before start; no edits |
| AS | Asset Status | Available and on site from reservation dates; needs maintenance by hand |
| INV | Invoicing | One read-only invoice per reservation at its end; EUR, no tax; PDF and CSV |
| AT | Authentication & Tenancy | AWS Cognito email and password, four roles, company data isolation |

Everything else in the RFP is out of scope (section 7).

### 1.3 Definitions

| Term | Meaning |
| --- | --- |
| Company | A contractor using the platform; the unit of tenant isolation |
| Asset | One physical machine owned, financed or leased by a company |
| Asset type | A company-maintained category, such as Excavator |
| Customer | Who a booking is for: internal (the company's own job, a chargeback) or external (a third-party rental). Customers are records only and do not log in |
| Job | A named job under a customer |
| Request | A user's ask to book one asset for a customer, job and period |
| Reservation | The booking created when a request is approved |
| Ledger entry | One expense (Spend) or income (Earn) line against an asset |
| Correcting entry | A new manual ledger entry, usually with a comment, that offsets a wrong one; the ledger is never edited |
| PM | Project Manager |
| RLS | PostgreSQL row-level security |

### 1.4 Source documents

- Equipment Platform — Project Overview, 10 Dec 2026 (updated 21 Dec 2026).
- Construction tech startup RFP, and the client's answers and follow-up decisions of 10 Dec 2026, as summarized in the overview.

Design decisions D1–D13 from the overview are binding; Appendix C maps each to the requirements that carry it.

### 1.5 Conventions

Requirements have an ID `<MODULE>-<NN>` and a priority: **Must** (needed for the demo) or **Should** (planned, can slip by agreement). Where this SRS and the overview differ, this SRS takes precedence.

## 2. Overall description

### 2.1 Product context

The MVP is a new, standalone, responsive web app on one small server in an EU region, with AWS Cognito as its only external service. It holds no real personal or business data. After the demo, the client decides whether to go live; going live needs MFA, privacy features, and defined scale and uptime targets.

### 2.2 Core loop

1. **Register the asset.** An Admin or Equipment Manager adds one physical machine with a type, at least one rate and its acquisition (purchase, financed or lease). The acquisition creates its first expense entries.
2. **Request it.** Any user requests one specific asset for a customer and job, for a period in whole hours. If the asset is already booked or needs maintenance, the user sees why and the request is not submitted.
3. **Approve it.** An Admin, PM or Equipment Manager approves or declines. Approval creates a reservation and fixes its price.
4. **Use it.** The reservation moves from reserved to on site at its start time, and to returned at its end time. The asset's status follows.
5. **Invoice it.** At the end time the system issues one read-only invoice, marked internal or external, and posts the income to the asset's ledger.
6. **Track profitability.** Spend and Earn give each asset's Net on its page.

### 2.3 User roles and permissions

Roles are held per company: a user can belong to several companies, with a different role in each, and works in one company at a time. Everyone sees the whole company's data, except Foremen, who see only the asset catalog, a read-only list of customers and jobs, and their own requests and reservations.

| Action | Admin | PM | Equipment Manager | Foreman |
| --- | --- | --- | --- | --- |
| Create a request | ✓ | ✓ | ✓ | ✓ |
| Approve or decline a request (own included) | ✓ | ✓ | ✓ | — |
| Cancel a reservation before it starts | ✓ | ✓ | ✓ | — |
| Set or clear needs maintenance | ✓ | ✓ | ✓ | — |
| Manage assets, asset types, rates, acquisition details and expenses | ✓ | — | ✓ | — |
| Manage customers and jobs | ✓ | ✓ | ✓ | — |
| See Spend / Earn / Net, invoices and prices | ✓ | ✓ | ✓ | — |
| Manage users | ✓ | — | — | — |

Approvals have no value thresholds. Any signed-in user can create a company and becomes its first Admin; Admins then invite users by email.

### 2.4 Operating environment and technology

| Layer | MVP choice |
| --- | --- |
| Client | React single-page app with TanStack Router; responsive for desktop and phone browsers |
| Backend | Fastify (Node.js, TypeScript) API with schema-based request validation and generated OpenAPI docs |
| Database | PostgreSQL, with RLS on the company ID of every company-owned table |
| Identity | AWS Cognito user pool in an EU region, behind one identity adapter |
| Authorization | Companies, users and roles in the platform's own database |
| Documents | PDF invoices generated in the API with @react-pdf/renderer; CSV export |
| Hosting | AWS `eu-central-1`, provisioned with Terraform: one ECS Fargate task (the "one small server") behind an ALB and CloudFront for HTTPS, RDS PostgreSQL single-AZ; no uptime guarantee |

### 2.5 Design constraints

- The API sets the user's company for each request and connects with a database role that cannot bypass RLS.
- Users are identified by the platform's own IDs. Cognito sits behind one adapter, so the identity provider could later be changed by touching only login code (D11).
- All times are stored in UTC; durations are the UTC difference; times display in the company's time zone (D10).
- Money is in EUR only, stored as integer cents. No tax is calculated.
- Ledger entries and invoices are never edited or deleted (D1, D2).

### 2.6 Assumptions

- Up to 5 companies, about 20 users and a few hundred assets each.
- Demo accounts use test names and emails.
- A reservation is billed for its full period even if the asset is returned early or breaks; extensions are new requests.
- Earn for a long reservation appears only when it ends.
- Each company works in one time zone and in EUR.
- Invoices are not tax documents; tax and payment collection happen outside the platform.

## 3. Functional requirements

### 3.1 Asset Catalog (AC)

Each asset is one physical machine, typed from the company's list, and is archived rather than deleted once it has history.

| ID | Requirement | Priority |
| --- | --- | --- |
| AC-01 | Admin and Equipment Manager shall maintain the company's asset type list: add, rename, deactivate. A type used by any asset cannot be deleted. | Must |
| AC-02 | Admin and Equipment Manager shall add an asset with: name, asset type, asset number (unique in the company), make, model, year, serial number (optional), acquisition type (purchase, financed, lease) with its details (AIP-02 to AIP-04), at least one rate (RE-01) and notes. | Must |
| AC-03 | An asset record shall represent exactly one physical unit; there is no quantity field. | Must |
| AC-04 | Admin and Equipment Manager shall edit asset details. Edits shall not change prices on existing reservations or invoices. | Must |
| AC-05 | An asset with no requests, reservations, invoices or ledger entries may be deleted. | Must |
| AC-06 | An asset with any such history shall be archived, not deleted (D12). Archived assets cannot be requested and are hidden from default lists, but stay linked to their invoices and ledger entries and visible in them. | Must |
| AC-07 | An asset with a reservation in reserved or on site state cannot be archived. | Must |
| AC-08 | The catalog shall list assets with search by name and number, and filters by type and status. All roles, Foreman included, can browse it. | Must |
| AC-09 | The asset page shall show details, rates, current status, upcoming reservations and, for Admin, PM and Equipment Manager, the financial breakdown (AIP-10). Foremen shall not see rates or prices. | Must |

### 3.2 Asset Investment & Profitability (AIP)

Every asset has an append-only ledger; Spend is the sum of expenses, Earn the sum of income, and Net = Earn − Spend (D1).

| ID | Requirement | Priority |
| --- | --- | --- |
| AIP-01 | The system shall keep one ledger per asset. Each entry has: date, kind (expense or income), category, amount in EUR, an optional comment, source (acquisition, scheduled payment, manual, invoice) and the user or process that created it. | Must |
| AIP-02 | Purchase: the purchase price shall be recorded as one expense on the acquisition date. No depreciation is calculated (D3). | Must |
| AIP-03 | Financed: the system shall record the down payment and the amount already paid as expenses, then post the monthly payment as an expense each month until the last payment date. | Must |
| AIP-04 | Lease: the system shall record the amount already paid as an expense, then post the monthly payment as an expense each month until the lease end date. | Must |
| AIP-05 | Scheduled monthly payments shall be posted on their due dates, not created in advance. A daily job posts them; missed days are caught up. | Must |
| AIP-06 | At lease end the system shall prompt Admin and Equipment Manager to archive the asset or buy it out. A buy-out records the buy-out price as an expense and changes the acquisition type to purchase. | Must |
| AIP-07 | Admin and Equipment Manager shall add manual entries: expenses in the categories parts, maintenance, labor and other, and income tagged internal or external. | Must |
| AIP-08 | Income from bookings shall be posted by invoice issue (INV-06), tagged internal or external (D4). Other income, such as a correcting entry, is added by hand (AIP-07). | Must |
| AIP-09 | Ledger entries shall never be edited or deleted. To fix a mistake, Admin or Equipment Manager adds a new manual entry that offsets it, usually with a comment such as "fixing wrong entry". Entries are not linked to each other. Manual entries may have a negative amount for this. | Must |
| AIP-10 | The asset page shall show Spend, Earn (split internal and external) and Net, a breakdown by category, and the ledger entries newest first. Visible to Admin, PM and Equipment Manager. | Must |
| AIP-11 | There is no cross-asset Spend vs Earn dashboard in the MVP. | — |

### 3.3 Rate Engine (RE)

Each asset has up to four rates, and a booking's price is a greedy split from 28-day blocks down to hours, capped at each level, fixed when the reservation is created.

| ID | Requirement | Priority |
| --- | --- | --- |
| RE-01 | Admin and Equipment Manager shall set any of hourly, daily (24 h), weekly (168 h) and 28-day (672 h) rates on an asset, in EUR. At least one is required. | Must |
| RE-02 | The system shall split the booked hours into the largest defined unit first, then each smaller defined unit. A remainder below the smallest defined unit is rounded up to one of it. | Must |
| RE-03 | At each level the cost of the remainder shall be capped at the price of one more of the current unit, so a booking never costs more than rounding it up. Appendix A gives the algorithm and examples. | Must |
| RE-04 | The largest-unit step shall be built as a replaceable component, so a monthly rate can later be added as an alternative to 28-day (D8). | Must |
| RE-05 | The request form shall show a price preview with its breakdown (unit, quantity, rate, line total) to users who can see prices. | Must |
| RE-06 | The price and breakdown shall be fixed when the reservation is created, using the rates at that moment, and never recalculated (D7). | Must |
| RE-07 | Rate changes apply only to reservations created afterwards. Rate history is not kept in the MVP. | Must |
| RE-08 | Durations shall be computed as the UTC difference between start and end, so daylight saving changes never affect a price (D10). | Must |

### 3.4 Customers & Jobs (CJ)

Customers are records flagged internal or external, each with its own job names.

| ID | Requirement | Priority |
| --- | --- | --- |
| CJ-01 | Admin, PM and Equipment Manager shall add and edit customers with a name, the internal or external flag and optional contact details. | Must |
| CJ-02 | They shall add and edit jobs under a customer; a job name is unique within its customer. | Must |
| CJ-03 | An active customer or job can be used for any number of requests and reservations, including the same asset many times. Admin, PM and Equipment Manager can deactivate a customer or job by hand; only then is it left out of new requests. A customer or job that has been used cannot be deleted, only deactivated. | Must |
| CJ-04 | The internal or external flag cannot change once the customer has a reservation. | Must |
| CJ-05 | Foremen shall see a read-only list of active customers and their jobs, as well as picking them in the request form. | Must |
| CJ-06 | Customers do not log in to the platform. | Must |

### 3.5 Requests & Approval (RA)

A request is for one specific asset, customer, job and whole-hour period, and ends as approved, declined, canceled or failed (D5, D6).

| ID | Requirement | Priority |
| --- | --- | --- |
| RA-01 | Any user shall create a request with one asset, one active customer, one active job of that customer, a start and an end. | Must |
| RA-02 | Start and end shall fall on whole hours, the period shall be at least 1 hour, and the start shall not be in the past. | Must |
| RA-03 | Archived assets shall not appear in the request form's asset picker, and the API shall reject a request for one. On submit the system shall check the chosen asset: if it needs maintenance or overlaps a reservation in reserved or on site state, the user sees the reason and the request is not submitted. | Must |
| RA-04 | A submitted request shall be pending. Pending requests for the same asset may overlap each other. | Must |
| RA-05 | Admin, PM and Equipment Manager shall see a queue of pending requests, soonest start first, with the price preview. | Must |
| RA-06 | Any Admin, PM or Equipment Manager shall approve or decline any pending request, their own included, with no value thresholds. A decline takes an optional reason. | Must |
| RA-07 | Approval shall re-check availability and create the reservation in one database transaction. If the asset is no longer available, the request becomes failed with the reason, and no reservation is created. | Must |
| RA-08 | The requester, or an Admin, PM or Equipment Manager, shall cancel a pending request; it becomes canceled. | Must |
| RA-09 | A pending request whose start time passes without a decision shall become failed. | Should |
| RA-10 | Request statuses are pending, approved, declined, canceled and failed. Only pending can change. | Must |
| RA-11 | Foremen see only their own requests; other roles see all requests. | Must |
| RA-12 | Requests for several assets at once are not supported. | — |

### 3.6 Reservations & Availability (RV)

Approval creates a reservation that moves reserved → on site → returned on its start and end times; it can be canceled before it starts and is never changed (D7).

| ID | Requirement | Priority |
| --- | --- | --- |
| RV-01 | Approval shall create one reservation copying asset, customer, job, start, end and the fixed price and breakdown. | Must |
| RV-02 | Reservation states are reserved, on site, returned and canceled. | Must |
| RV-03 | The system shall move a reservation to on site at its start time and to returned at its end time, within 1 minute and with no user action. | Must |
| RV-04 | Two reservations in reserved or on site state shall never overlap for the same asset. The database shall enforce this (an exclusion constraint on asset and time range), so it holds under concurrent approvals. | Must |
| RV-05 | Periods are half-open: a reservation ending at 10:00 does not conflict with one starting at 10:00. | Must |
| RV-06 | Admin, PM and Equipment Manager shall cancel a reservation while it is reserved. Canceled reservations produce no invoice or income. | Must |
| RV-07 | Reservations cannot be edited. Extensions and other changes are new requests. | Must |
| RV-08 | A reservation is billed for its full period even if the asset comes back early or breaks; there is no early-return action. | Must |
| RV-09 | An availability calendar shall show, per asset by day and week, reservations, pending requests and needs maintenance periods. Foremen see their own bookings in full and others' only as busy. | Must |
| RV-10 | Foremen see only their own reservations; other roles see all. | Must |

### 3.7 Asset Status (AS)

Available and on site come from reservation times, while needs maintenance is set by hand and blocks booking (D9).

| ID | Requirement | Priority |
| --- | --- | --- |
| AS-01 | An asset's status shall be available, on site or needs maintenance. Archived is a separate flag. | Must |
| AS-02 | On site shall be derived: an asset is on site while one of its reservations is on site, and available otherwise. Users cannot set it. | Must |
| AS-03 | Admin, PM and Equipment Manager shall set and clear needs maintenance, with an optional note. | Must |
| AS-04 | While needs maintenance is set, requests and approvals for the asset shall fail (RA-03, RA-07). | Must |
| AS-05 | Setting needs maintenance shall not cancel existing reservations. The system shall list the asset's reserved reservations so the user can cancel them. | Must |
| AS-06 | If needs maintenance is set while the asset is on site, the reservation still runs to its end time and is billed in full (RV-08). | Must |
| AS-07 | No other statuses exist in the MVP. | — |

### 3.8 Invoicing (INV)

Each reservation gets one read-only invoice when it ends, and its total is posted to the asset as income.

| ID | Requirement | Priority |
| --- | --- | --- |
| INV-01 | When a reservation becomes returned, the system shall issue exactly one invoice for it, in the same transaction as the state change. A unique key on the reservation prevents duplicates on retry. | Must |
| INV-02 | Each invoice shall be marked internal or external from its customer. | Must |
| INV-03 | An invoice shall show: company name, invoice number, issue date, customer, job, asset (name, number, type), reservation start and end in the company's time zone, rate breakdown (unit, quantity, rate, line total) and total in EUR. | Must |
| INV-04 | Invoice numbers shall be sequential per company with no gaps. Format `INV-YYYY-NNNN`. | Must |
| INV-05 | Invoices shall be read-only: no role can edit or delete one, through the UI, the API or the application's database role (D2). | Must |
| INV-06 | On issue, the system shall post one income entry to the asset's ledger equal to the invoice total, tagged internal or external and linked to the invoice (D4). | Must |
| INV-07 | Invoices carry no tax. External invoices shall show the note "Not a tax document" in the PDF and the CSV. | Must |
| INV-08 | Admin, PM and Equipment Manager shall view invoices, download one as PDF, and export a filtered list as CSV. Foremen cannot see invoices. | Must |
| INV-09 | The invoice list shall filter by customer, internal or external, job, asset and date range. | Must |
| INV-10 | Invoice data (customer, job and asset names) shall be stored on the invoice when issued, so later edits do not change it. | Must |

### 3.9 Authentication & Tenancy (AT)

Users sign in with email and password through AWS Cognito, act in one of four roles, and see only their own company's data.

| ID | Requirement | Priority |
| --- | --- | --- |
| AT-01 | Users shall sign in with email and password through an AWS Cognito user pool in an EU region. | Must |
| AT-02 | The API shall verify the Cognito token (JWT) on every request and map it to the platform's own user ID through the identity adapter (D11). | Must |
| AT-03 | Companies, users and roles shall live in the platform's database. A user can be a member of several companies, with one role per company: Admin, PM, Equipment Manager or Foreman. | Must |
| AT-04 | Anyone can sign up through Cognito. A signed-in user shall be able to create a company (name and time zone) at any time and becomes its Admin. A new user with no company and no pending invitation is taken to the create-company screen. | Must |
| AT-05 | Admins shall invite people by email with a role, change a member's role, and remove a member from the company. An invitation to an existing user adds the company to their list; a new person signs up first, then joins. A removed member loses access to that company only. A company always keeps at least one active Admin. | Must |
| AT-06 | Every company-owned table shall carry the company ID and an RLS policy limiting reads and writes to the current company. | Must |
| AT-07 | The API shall set the current company for each request from the company the user has selected, after checking the verified user has an active membership in it, and connect with a database role that cannot bypass RLS. | Must |
| AT-08 | The API shall check the user's role on every action, as in section 2.3. Foreman data limits (own requests and reservations, no prices) shall be enforced in the API, not only hidden in the UI. | Must |
| AT-09 | Each company shall have a name, a time zone and EUR as its currency, set by its creator. Admins can edit name and time zone. | Must |
| AT-10 | MFA and role templates are not in the MVP. | — |
| AT-11 | A company switcher at the top of the sidebar shall show the current company and list every company the user belongs to, with an option to create a new one. Switching reloads the app in the chosen company and role; the last company used opens at the next sign-in. | Must |

## 4. Data requirements

Every company-owned table carries `company_id` under RLS. Times are `timestamptz` in UTC and money is integer cents in EUR.

| Entity | Key fields | Integrity rules |
| --- | --- | --- |
| Company | id, name, time\_zone, currency (EUR) | Created by any signed-in user, who becomes its Admin |
| User | id, email, name, idp\_subject, last\_company\_id | Platform ID is the key; idp\_subject links to Cognito through the adapter |
| Membership | company\_id, user\_id, role, active; Invitation: company\_id, email, role, status | One membership per user per company; each company keeps at least one active Admin |
| AssetType | id, name, active | Name unique per company |
| Asset | id, type\_id, number, name, make, model, year, serial, acquisition\_type, notes, maintenance\_flag, archived\_at | Number unique per company; archive, never delete once used |
| AssetRates | asset\_id, hourly, daily, weekly, block\_28d (nullable) | At least one set |
| Acquisition | asset\_id, type, purchase price and date, or down payment, amount already paid, monthly payment, first and last payment dates, or lease end date | Drives AIP-02 to AIP-05 |
| LedgerEntry | id, asset\_id, date, kind, category, amount\_cents, comment, source, invoice\_id, created\_by | Insert only; Earn entries tagged internal or external |
| Customer | id, name, kind (internal or external), contact, active | Kind fixed once used |
| Job | id, customer\_id, name, active | Name unique per customer |
| Request | id, asset\_id, customer\_id, job\_id, requested\_by, start\_at, end\_at, status, reason, decided\_by, decided\_at | Only pending changes |
| Reservation | id, request\_id, asset\_id, customer\_id, job\_id, start\_at, end\_at, state, price\_cents, breakdown | Exclusion constraint on asset and range for reserved and on site; never edited |
| Invoice | id, reservation\_id, number, issued\_at, kind, stored customer, job and asset names, lines, total\_cents, tax\_note | Unique on reservation; insert only |

- The data model leaves room to add kits, groups and a class / make / model hierarchy later as separate entities and lookup tables, without migrating assets (D13).
- Asset audit history is not kept in the MVP.

## 5. External interfaces

### 5.1 User interface

- Responsive React app usable in desktop and phone browsers; no native apps.
- Company switcher at the top of the sidebar (AT-11). Navigation: Assets, Availability, Requests, Reservations, Customers & Jobs, Invoices, Users. Items a role cannot use are hidden.
- Asset page: details, rates, status, upcoming reservations and the Spend / Earn / Net breakdown with ledger entries.
- Request form with an availability check and, for roles that see prices, a live price preview.
- Approval queue with approve and decline.
- Errors in plain language, such as "EX-12 is already booked 3–5 Mar".

### 5.2 Identity provider

Cognito managed login (its hosted sign-in pages) handles sign-up and sign-in. Invitations are sent by the platform; a new person signs up through Cognito, then joins the company. All Cognito calls go through one identity adapter.

### 5.3 Application API

The Fastify API validates every request against its schema and publishes generated OpenAPI docs. It is used only by the platform's own web app; there are no API keys, webhooks or third-party integrations in the MVP.

### 5.4 Documents

- PDF invoices are rendered in the API with @react-pdf/renderer.
- CSV export is UTF-8 with a header row, ISO 8601 dates, and amounts in EUR with two decimals. One row per invoice line, with invoice-level columns repeated.

## 6. Non-functional requirements

The MVP is a demo with no uptime or scale targets; these requirements protect the integrity of what is shown, and the targets are set before go-live.

| ID | Area | Requirement | Priority |
| --- | --- | --- | --- |
| NFR-01 | Capacity | Support 5 companies, about 20 users and a few hundred assets each. | Must |
| NFR-02 | Tenant isolation | Automated tests shall attempt cross-company reads and writes on every endpoint and expect them to fail. | Must |
| NFR-03 | Data integrity | Double bookings, duplicate invoices, and edits to invoices or ledger entries shall be blocked by database constraints and grants, not only by application code. | Must |
| NFR-04 | Reliability | Reservation state changes, invoice issue and scheduled payments shall be safe to retry and shall catch up after downtime. | Must |
| NFR-05 | Pricing correctness | The pricing function shall be unit-tested against Appendix A and edge cases: missing units, exact unit boundaries, 1-hour bookings, daylight saving changes. | Must |
| NFR-06 | Security | HTTPS only; passwords handled only by Cognito; secrets kept out of the code. | Must |
| NFR-07 | Privacy | Demo data only, with test names and emails; no real personal data. | Must |
| NFR-08 | Hosting | One small server in an EU region; no uptime guarantee. | Must |
| NFR-09 | Usability | Core flows (request, approve, check availability) work on a phone browser. | Should |
| NFR-10 | Performance | Pages and API calls feel instant at demo size. Under 1 second for 95% of calls. | Should |
| NFR-11 | Maintainability | Identity, pricing's largest-unit step and PDF generation are each behind one module boundary, so they can be swapped later. | Must |

## 7. Out of scope

Everything in the RFP beyond the nine modules is outside the MVP, grouped by the client into three tiers.

| Tier | Items |
| --- | --- |
| Next phase (strengthens the demo) | Spend vs Earn dashboard across all assets; warehouse and organization hierarchy; mobile catalog features (cart, favorites); rate versioning and customer billing rules; more asset statuses; requests for several assets; changing reservations |
| After the MVP, before go-live | MFA; GDPR erasure workflow, retention rules per record type, legal hold, CCPA; scale and uptime targets; telematics and ERP vendor selection |
| Excluded from the MVP | Delivery workflow (photos, signatures, damage reports); purchase orders; webhooks, telematics, ERP and messaging integrations; tagging and saved views; AI/ML foundation; API keys; native mobile apps and offline sync; customer portal; rental contracts, deposits and damage liability; credit checks, tax and payment collection; billing cycles, combined invoices, credit notes and accounts receivable; multiple currencies |

Also deferred inside MVP modules: kits and groups, the class / make / model hierarchy, RFID and QR identifiers, asset audit history, a monthly rate, job- and customer-level rates, depreciation, resale value, shared costs, buffers between bookings, scoping by asset group, job or warehouse, approval thresholds and role templates.

## 8. Appendices

### Appendix A. Pricing algorithm and examples

Units sorted from smallest to largest, each defined unit i with length L (hours) and rate R. For a booking of d whole hours:

```latex
P_i(d) = \min\left( R_i \left\lceil \frac{d}{L_i} \right\rceil,\; R_i \left\lfloor \frac{d}{L_i} \right\rfloor + P_{i-1}(d \bmod L_i) \right), \qquad P_{\text{smallest}}(d) = R_{\text{smallest}} \left\lceil \frac{d}{L_{\text{smallest}}} \right\rceil, \qquad P(0) = 0
```

The price is P at the largest defined unit. Lengths: hour 1, day 24, week 168, 28-day block 672. The breakdown records the branch chosen at each level.

Example rates: hourly €50, daily €300, weekly €1,500, 28-day €4,800.

| Booking | Working | Price |
| --- | --- | --- |
| 5 hours | 5 × €50 = €250, under one day | €250 |
| 8 hours | 8 × €50 = €400, capped at one day | €300 |
| 6 days | 6 × €300 = €1,800, capped at one week | €1,500 |
| 10 days 3 hours | 1 week €1,500 + 3 days €900 + 3 hours €150 = €2,550, under 2 weeks (€3,000) | €2,550 |
| 26 days | 3 weeks €4,500 + 5 days €1,500 = €6,000, capped at one 28-day block | €4,800 |
| 30 hours, daily rate only | remainder rounds up: 2 days × €300 | €600 |

### Appendix B. Request and reservation lifecycle

Only a reservation that reaches its end time produces an invoice.

Main path:

1. **Request pending** → **Reserved**, when an Admin, PM or Equipment Manager approves the request.
2. **Reserved** → **On site**, automatically at the start time.
3. **On site** → **Returned**, automatically at the end time.
4. **Returned** → **Invoice issued**, automatically, at the same moment.
5. **Invoice issued** → **Ledger income**: the invoice total is posted as income to the asset's ledger.

Side exits:

- **Request pending** → **Not approved**, when the request is declined, canceled or failed. No reservation is created.
- **Reserved** → **Canceled**, by an Admin, PM or Equipment Manager before the start time only. No invoice or income follows.

Once a reservation is on site, it can't be canceled or changed; it runs to its end time and is billed in full.

### Appendix C. Design decision traceability

| Decision | Summary | Requirements |
| --- | --- | --- |
| D1 | Append-only ledger; Net = Earn − Spend | AIP-01, AIP-10 |
| D2 | No edits to ledger or invoices; corrections are new entries with a comment | AIP-09, INV-05, NFR-03 |
| D3 | No depreciation; purchase is one expense | AIP-02 |
| D4 | Income at reservation end, tagged internal or external | AIP-07, AIP-08, INV-06 |
| D5 | Request and reservation are separate | RA-07, RA-10, RV-01 |
| D6 | One specific asset per request | RA-01, RA-12 |
| D7 | Price fixed at reservation; no changes | RE-06, RV-07 |
| D8 | Greedy pricing; swappable largest unit | RE-02, RE-03, RE-04 |
| D9 | On site derived from reservation times | AS-02 |
| D10 | UTC storage; durations from UTC difference | RE-08, section 2.5 |
| D11 | Platform user IDs; identity behind an adapter | AT-02, AT-03 |
| D12 | Archive, not delete, once history exists | AC-05, AC-06 |
| D13 | Kits, groups, class / model can be added later | Section 4 |