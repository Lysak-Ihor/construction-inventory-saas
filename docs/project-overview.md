# Equipment Platform — Project Overview

Dec 10, 2026 (updated Dec 21, 2026) · @Ihor

## Project Overview

The project builds a multi-tenant SaaS platform that lets construction contractors reserve, price and invoice their equipment, and see whether each asset earns more than it costs. The first release is a demo-ready MVP for up to 5 companies, built around one loop: register an asset and its costs, book it to a job, invoice the booking, and track the asset's Spend, Earn and Net position.

| Item | Value |
| --- | --- |
| Product type | Multi-tenant SaaS, responsive web app |
| Customers | Construction contractors that own or lease equipment |
| Current phase | MVP scope agreed; moving into solution design |
| MVP purpose | Working demo to start a conversation with a prospective client; demo data only |
| Source documents | Construction tech startup RFP; client answers and follow-up decisions of 10 Dec 2026 |

## Purpose & Context

The platform aims to turn contractors' equipment from a cost center into a profit center by tracking investment against revenue for each asset. The client's RFP listed 20 modules for the full product. The MVP narrows these to the features needed to demonstrate that value.

- **Client:** a construction tech startup.
- **Full product vision (RFP):** asset catalog, reservations, rate engine, invoicing, delivery workflows, purchase orders, integrations (ERP, telematics), analytics, mobile, enterprise security, privacy compliance and an AI/ML foundation.
- **MVP goal:** a working demo of the core loop, used to start a conversation with a prospective client. It uses demo data only and has no success metrics or demo date.
- **After the MVP:** the client decides whether to take the product live. Go-live requires MFA, privacy features and defined scale and uptime targets. Identity runs on AWS Cognito from the start.

## Problem Statement

Contractors treat equipment as a cost center because they cannot see what each asset costs and earns. The RFP does not state the problem directly; the three gaps below are inferred from its product description and modules, and should be confirmed with the client.

- **No per-asset financial view.** Acquisition, lease, finance and maintenance costs are not tied to the revenue each machine earns.
- **No consistent pricing and invoicing of equipment use,** for the contractor's own jobs (internal chargeback) or for third parties.
- **Booking conflicts.** Without a shared reservation calendar, the same machine can be promised to two jobs at once.

## Solution Summary

The MVP gives each asset a ledger of costs and income, fed by bookings and invoices, so Net = Earn − Spend can be shown per asset. The core loop:

1. **Register the asset.** An Admin or Equipment Manager adds a single physical machine with a type, its rates (at least one of hourly, daily, weekly, 28-day) and how it was acquired (purchase, financed or lease). The acquisition creates its first expense entries.
2. **Request it.** Any user requests one specific asset for a customer and job, for a period in whole hours. If the asset is already booked or needs maintenance, the user sees why and the request is not submitted.
3. **Approve it.** An Admin, PM or Equipment Manager approves or declines. Approval creates a reservation and fixes its price.
4. **Use it.** The reservation moves from reserved to on site at its start time and to returned at its end time. The asset's status follows the same dates.
5. **Invoice it.** When the reservation ends, the system issues one read-only invoice, marked internal or external, and posts the income to the asset's ledger.
6. **Track profitability.** Spend (purchase, down payment, monthly finance or lease payments, lease buy-out, parts, maintenance, labor, other) and Earn (internal and external income, from invoices or added by hand) give each asset's Net position.

Pricing splits a booking into 28-day blocks, weeks, days and hours, largest first. At each level, the cost of the remainder is capped at the price of one more of the current unit, so a booking never costs more than rounding it up.

## Users & Roles

The MVP has four roles. Roles are held per company: a user can belong to several companies, with a different role in each, and works in one company at a time. Everyone sees their whole company's data except Foremen, who see only the catalog, a read-only list of customers and jobs, their own requests and reservations, and an availability calendar where other bookings and pending requests show only as busy. External customers are records only and do not log in.

| Action | Admin | PM | Equipment Manager | Foreman |
| --- | --- | --- | --- | --- |
| Create a request | ✓ | ✓ | ✓ | ✓ |
| Approve or decline a request (own included) | ✓ | ✓ | ✓ | – |
| Cancel a reservation before it starts | ✓ | ✓ | ✓ | – |
| Set or clear "needs maintenance" | ✓ | ✓ | ✓ | – |
| Manage assets, asset types, rates, acquisition details and expenses | ✓ | – | ✓ | – |
| Manage customers and jobs | ✓ | ✓ | ✓ | – |
| See Spend / Earn / Net, invoices and prices | ✓ | ✓ | ✓ | – |
| Manage users | ✓ | – | – | – |

Any signed-in user can create a company and becomes its first Admin. Admins then invite users by email. A company switcher at the top of the sidebar lists every company the user belongs to. Approvals have no value thresholds; any Admin, PM or Equipment Manager can approve any request.

## Project Scope: MVP Modules

The MVP has nine modules, with Asset Investment & Profitability at the center.

| Module | MVP capability |
| --- | --- |
| Asset Catalog | Single physical units with a type from a company-maintained list; add, edit, archive. Assets with history are archived, not deleted |
| Asset Investment & Profitability | Per-asset ledger of expenses and income. Purchase (one expense), financed (down payment, amount already paid, then monthly payments until the last one) and lease (amount already paid, then monthly payments until the end date). Manual expenses by category (parts, maintenance, labor, other) and manual income tagged internal or external. Spend, Earn and Net on the asset page. At lease end, the asset is archived or bought out; a buy-out records its price as an expense and makes the asset a purchase |
| Rate Engine | Per-asset hourly, daily, weekly and 28-day rates; at least one required. Greedy split with caps; price fixed when the reservation is created |
| Customers & Jobs | Customer records flagged internal or external, each with job names |
| Requests & Approval | One asset per request, for a customer and job. A request for an asset that is booked or needs maintenance is not submitted. Outcomes: approved, declined, canceled, or failed if the asset is no longer available at approval or the start time passes without a decision |
| Reservations & Availability | Created on approval; reserved → on site → returned by start and end time; whole hours, minimum 1 hour; double-booking check; cancel before start; no edits |
| Asset Status | Available and on site (from reservation dates); needs maintenance (set by hand; blocks booking) |
| Invoicing | One invoice per reservation, issued at its end; read-only; customer, job, asset, dates, rate breakdown, total; internal or external; single currency (EUR), no tax; "not a tax document" note on external invoices; PDF and CSV export |
| Authentication & Tenancy | Email and password sign-up and login through AWS Cognito, self-service company creation, company switcher, four roles per company, data isolation between companies |

## Out of Scope

Everything else in the RFP is outside the MVP. The client has grouped it into three tiers.

| Tier | Items |
| --- | --- |
| Next phase (strengthens the demo) | Spend vs Earn dashboard across all assets (the MVP covers this with a per-asset breakdown on each asset page); warehouse and organization hierarchy; mobile catalog features (cart, favorites); rate versioning and customer billing rules; more asset statuses; requests for several assets; changing reservations |
| After the MVP (before go-live) | MFA; GDPR erasure workflow, retention rules per record type, legal hold, CCPA; scale and uptime targets; telematics and ERP vendor selection |
| Excluded from the MVP | Asset delivery workflow (photos, signatures, damage reports); purchase orders; communications and integrations (webhooks, telematics, ERP, messaging); tagging and saved views; AI/ML foundation; API keys; native mobile apps and offline sync; customer portal; rental contracts, deposits and damage liability; credit checks, tax and payment collection; billing cycles, combined invoices, credit notes and accounts receivable; multiple currencies |

Also deferred within MVP modules: kits and groups, the class/make/model hierarchy, RFID and QR identifiers, asset audit history, a monthly rate, job- and customer-level rates, depreciation, resale value, shared costs, buffers, scoping by asset group, job or warehouse, approval thresholds and role templates.

## Technology Stack

The MVP stack is React with TanStack Router, a Fastify API and PostgreSQL. React was chosen because the team knows it. Fastify is as light as Express, which suits a small MVP backend, and adds request validation, TypeScript support and generated API docs as the product grows; NestJS was judged too heavy for the MVP. PostgreSQL was chosen for its built-in row-level security, and PDF generation runs inside the API to keep deployment simple. Hosting is on AWS, chosen over Railway because Cognito already runs there, so one provider and one Terraform estate cover everything.

| Layer | MVP | Production (after go-live decision) | Status |
| --- | --- | --- | --- |
| Client | React single-page app with TanStack Router; responsive for desktop and phone browsers | Native mobile apps are a later option | Decided |
| Backend | Fastify (Node.js) API with schema-based request validation and generated OpenAPI docs | Same | Decided |
| Database | PostgreSQL | Same | Decided |
| Tenant isolation | Row-level security policies on the company ID of every company-owned table. The API sets the user's company for each request and connects with a database role that cannot bypass the policies | Same | Decided |
| Identity | AWS Cognito user pool, EU region | Same | Decided |
| Authorization | Companies, users and roles in the platform's own database | Same | Decided |
| Hosting | AWS `eu-central-1`, provisioned with Terraform: one ECS Fargate task behind an ALB and CloudFront (HTTPS), RDS PostgreSQL single-AZ; no uptime guarantee (see `docs/infrastructure.md`) | Scale and uptime targets to be set before go-live | Decided |
| Documents | PDF invoices generated in the API with @react-pdf/renderer (no separate rendering service); CSV export | ERP export (excluded from MVP) | Decided |

## High-Level Architecture

The MVP is one web application on a single server in an EU region, with AWS Cognito as the only external service.

Components:

- **Company users** reach the app from a desktop or phone browser. Each user belongs to one or more companies, with a role in each.
- **Single server, EU region**, running three parts:
    - **React web app:** one interface for all roles, with the company switcher at the top of the sidebar.
    - **Fastify API:** requests, reservations and pricing; the ledger and invoices, with PDF and CSV export; the identity adapter, memberships and roles.
    - **PostgreSQL:** row-level security per company; an append-only ledger and read-only invoices.
- **AWS Cognito (EU region):** handles sign-up and sign-in and issues tokens. It is the only service outside the server.

How they connect:

1. The user opens the React web app in the browser.
2. The web app sends the user to Cognito to sign up or sign in, and receives a token.
3. The web app calls the Fastify API with that token and the selected company.
4. The API verifies the token with Cognito, checks the user's membership and role in the selected company, then reads and writes PostgreSQL as that company.

Telematics, ERP and webhooks are excluded from the MVP, so nothing else connects to the server.

## Key Design Decisions

These decisions shape the data model and are costly to reverse.

| # | Decision | Rationale |
| --- | --- | --- |
| D1 | Each asset has an append-only ledger; Spend = sum of expenses, Earn = sum of income, Net = Earn − Spend | Profitability per asset is the core of the product; one ledger keeps the numbers traceable |
| D2 | Ledger entries and invoices are never edited; a mistake is fixed by a new manual entry that offsets it, usually with a comment; entries are not linked to each other | Keeps the financial history trustworthy without building credit notes in the MVP |
| D3 | No depreciation; a purchase is one expense on its acquisition date | There is no reliable source of truth for depreciation |
| D4 | Income is posted when a reservation ends; internal and external income are tagged separately | Internal chargebacks count toward Earn, which is what makes equipment a profit center |
| D5 | Request and Reservation are separate entities; approval creates the reservation | Requests can end without a booking (declined, canceled, failed) |
| D6 | Each request is for one specific asset; "allocate" means a reservation tied to a job | Keeps availability checks simple; class-level booking can come later |
| D7 | Price is fixed when the reservation is created and reservations cannot be changed | Billing follows the agreed booking; changes are a new request |
| D8 | Greedy pricing with caps; the largest-unit step is built to be swappable | Allows a monthly rate to be added later as an alternative to 28-day |
| D9 | Asset status "on site" is derived from reservation times, not set by hand | No tracking hardware in the MVP; can later follow RFID, QR or telematics |
| D10 | All times stored in UTC; durations from the UTC difference; display in the company's time zone | Daylight saving changes never affect a price |
| D11 | Users are identified by the platform's own IDs, with the identity provider behind one adapter | The identity provider could later be changed by touching only login code |
| D12 | Assets are archived, not deleted, once they have history | Invoices and ledger entries must keep their asset |
| D13 | Kits, groups and class/model are left out but can be added later as separate entities and lookup tables | Avoids a data migration when they arrive |

## Assumptions & Open Questions

### Assumptions

- The MVP is a demo: up to 5 companies, about 20 users and a few hundred assets each.
- The MVP holds no real personal or business data; demo accounts use test names and emails.
- A full reservation period is billed even if the asset is returned early or breaks; extensions are new requests.
- Earn for a long reservation appears only when it ends.
- Each company works in one time zone and one currency (EUR).
- Invoices are not tax documents; tax and payment collection happen outside the platform.

### Decisions on earlier open questions

- **Spend vs Earn reporting:** covered by the per-asset financial breakdown on each asset page. No cross-asset dashboard in the MVP.
- **Success criteria and demo date:** none set. The MVP is a conversation starter with the client, not a release with measurable targets.
- **Hosting provider:** AWS in `eu-central-1`, decided 21 Dec 2026 (task-01).
- **Telematics, ERP, retention and GDPR process:** parked until there is a conversation with an actual client.
