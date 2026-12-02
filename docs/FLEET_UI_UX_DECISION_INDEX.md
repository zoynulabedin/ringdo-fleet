# Fleet Dashboard UI/UX Decision Index

Founder accepted FLEET-01-01–10 and 24-topic roadmap, 2026-12-02 (Asia/Dhaka). Product planning only. Reuse existing Fleet & Logistics workspace and canonical Ringdo authority; no new business category or duplicate business decisions. Public repository: this record contains product-level scope only, no private operational data, credentials, internal security details or private financial records.

## FLEET-01 — Accepted architecture

| Reference | Accepted direction |
|---|---|
| FLEET-01-01 | Unified Fleet & Logistics business operating workspace: vehicles, people, bookings, assignments, tracking, maintenance, finance, payroll, profitability. |
| FLEET-01-02 | Support independently eligible passenger transport, delivery, cargo, logistics and house shifting; mixed fleet only within authorized category capabilities. |
| FLEET-01-03 | Adaptive individual owner, owner-driver and company experiences, no new minimum vehicle count or mandatory staffing tier. |
| FLEET-01-04 | Desktop-first responsive management workspace; mobile operational companion and accessible browser experience. |
| FLEET-01-05 | Category- and capability-aware navigation; no unrelated module exposure. |
| FLEET-01-06 | Reuse canonical identity, verified ownership/right-to-use, scoped memberships and delegated Owner/Manager/Dispatcher/Accountant/Driver/Crew authority. |
| FLEET-01-07 | Shared Backend and Mobile integration; one authoritative assignment, capacity, eligibility and financial state. |
| FLEET-01-08 | Fleet management owned by ringdo-fleet; driver own operations, team assigned tasks, non-fleet business, privileged Admin and public portal remain distinct; exact handoff and overlap boundaries pending audit. |
| FLEET-01-09 | AI First advisory assignment, maintenance and profitability insights; human escalation and urgent safety access, no AI override of eligibility or authorization. |
| FLEET-01-10 | No Duplicate Discussion and No Feature Compromise; preserve all historical accepted requirements and independent verification gates. |

## Historical reconciliation

Reuse RDO-20261105-22 (eight Cargo Fleet & Logistics modules), CG-R03-E01–E11 (ownership, delegation, assignment, shared capacity, maintenance, finance and membership lifecycle), RS-R04-O01–O15 (lawful owner/driver contracts, cost, profitability and scoped tracking), RS-R04-R01–R18 (fraud and GPS integrity), Delivery Partners Topic02 and existing shared account/membership/session policies. These references are not newly counted requirements. Preserve all stricter category-specific rules, actual beneficiary and single commission authority, lawful private payroll, no unauthorized tracking, atomic compatible assignment, manual/AI-assisted human-approved assignment and deterministic automation default OFF under applicable existing policy. Preserve all legal, labour, insurance, PSP, financial, privacy, security, API, performance and QA gates, including Fleet activation pending labour/payout review. No market launch, tariff, numeric policy, role schema or new subscription approved. Existing Mobile/Backend inventories and open work packages unchanged; no duplicate counts or new visual-only acceptance. Prototype is illustrative only.

## Accepted discussion roadmap

| Topic | Scope | Status |
|---|---|---|
| FLEET-01 | Global Fleet Architecture & UX | Accepted |
| FLEET-02 | Dashboard Design System & Navigation | Accepted |
| FLEET-03 | Fleet Registration, KYB & Onboarding | Accepted |
| FLEET-04 | Vehicle Management | Next |
| FLEET-05 | Driver & Rider Management | Pending |
| FLEET-06 | Live Fleet Map & GPS Tracking | Pending |
| FLEET-07 | Booking & Dispatch Management | Pending |
| FLEET-08 | Scheduling & Shift Management | Pending |
| FLEET-09 | Ride Sharing Fleet Operations | Pending |
| FLEET-10 | Delivery Fleet Operations | Pending |
| FLEET-11 | Cargo & Logistics Operations | Pending |
| FLEET-12 | House Shifting & Moving Crew | Pending |
| FLEET-13 | Maintenance & Asset Management | Pending |
| FLEET-14 | Fuel & Operating Expense Management | Pending |
| FLEET-15 | Revenue, Commission & Settlement | Pending |
| FLEET-16 | Driver Salary, Payroll & Incentives | Pending |
| FLEET-17 | Accounting & Profitability | Pending |
| FLEET-18 | Insurance, Compliance & Safety | Pending |
| FLEET-19 | Team, Roles & Permissions | Pending |
| FLEET-20 | AI Fleet Intelligence | Pending |
| FLEET-21 | Reports & Analytics | Pending |
| FLEET-22 | Notifications, Support & Disputes | Pending |
| FLEET-23 | Security, API & Realtime Integration | Pending |
| FLEET-24 | Final Fleet Dashboard Reconciliation | Pending |

Roadmap is planning, not 24 independent new business decisions. Reconcile equivalent topics before proposing unresolved Fleet-specific adaptation. Source baseline: inspected main app/routes.ts and app/routes/home.tsx still starter routes; no production Fleet implementation established. Exact repository ownership boundaries, deployment topology, browser session, API integration, design and operational verification remain open. Website WEB-06 discussion remains paused, not cancelled. Markdown only; no code, database, configuration, dependencies, manual tests/builds or deployment changes.

## FLEET-02 — Accepted Dashboard Design System & Navigation (2026-12-02)

| Reference | Accepted Fleet adaptation |
|---|---|
| FLEET-02-01 | Reuse canonical Ringdo semantic design tokens and accessible shared components; light primary #006B55, dark primary #52CFA6. |
| FLEET-02-02 | Light, Dark and System appearance; protected operational status semantics remain independent of themes. |
| FLEET-02-03 | Grouped role-aware sidebar and compact navigation; presentation is not authorization. |
| FLEET-02-04 | Dynamic category-specific navigation from effective authorized capabilities. |
| FLEET-02-05 | Authorized Company and workspace switcher, revalidate context and isolate scoped state. |
| FLEET-02-06 | Desktop expanded/collapsed sidebar, tablet drawer/compact layout, mobile task-focused adaptive interface. |
| FLEET-02-07 | Accessible operational status text and icons, separate eligibility, connectivity, assignment and maintenance dimensions; no color-only state. |
| FLEET-02-08 | Vehicle-specific imagery and lightweight markers; no static icon as evidence of live position. |
| FLEET-02-09 | Reuse country localization, typography, approved assets and RTL; preserve currency and market independence. |
| FLEET-02-10 | Shared UI foundation without duplicate identity, financial or business authority. |

Reconcile FLEET-01, shared Mobile design/localization and Web design principles without duplicate counting. Role matrix, group ordering and sample prototype are qualified presentation directions, not new permission grants, actual GPS or verified finance. Ordinary public Website dual-language restriction does not silently change other workspace language policies. Exact shared package topology, permission projection, browser theme integration, responsive behavior, asset licensing, contrast, keyboard and RTL QA remain open. Preserve all prior category/financial/legal/labour/insurance/PSP/privacy/security/API/QA gates, 36 OPEN master work packages, AI First, No Duplicate Discussion and No Feature Compromise. No new independent Mobile/Backend decision, gap or WP or visual-only acceptance. Fleet discussion 2/24 accepted. Next FLEET-03 onboarding, prior acceptance first. Markdown only; no code, DB, configuration, dependencies, manual tests or deployment.

## FLEET-03 — Accepted Fleet Registration, KYB & Onboarding (2026-12-02)

| Reference | Accepted Fleet adaptation |
|---|---|
| FLEET-03-01 | Canonical verified personal account onboarding; phone verification alone is not legal identity verification. |
| FLEET-03-02 | Adaptive individual Owner, Owner-Driver and Company registration; lawful operating model and representative authority independently established. |
| FLEET-03-03 | Country-specific business information forms from approved requirements; no universal incorporation or document requirement. |
| FLEET-03-04 | Applicable dynamic KYB evidence checklist, purpose limitation and approved evidence reuse; no unnecessary collection. |
| FLEET-03-05 | Independent requested category capabilities; application intent never activates a category or vehicle. |
| FLEET-03-06 | Resumable onboarding and truthful authoritative application status, including pending and restricted access. |
| FLEET-03-07 | AI-assisted evidence processing, independent accountable human final verification; no autonomous approval or rejection. |
| FLEET-03-08 | Separate registration, KYB, labour, payout, market/category and actual driver/vehicle operational readiness gates. |
| FLEET-03-09 | Correction, resubmission, independent appeal and accessible support under existing policies. |
| FLEET-03-10 | Reconcile existing Backend contracts and independently verify complete onboarding, evidence, authorization and activation lifecycle before release. |

Reuses RDO-20261105-11, CG-R03-E01–E11, prior canonical identity and onboarding requirements, FLEET-01 and FLEET-02. No duplicate independent decisions, gap IDs, work packages or visual-only acceptances. All historical requirements, 36 OPEN master work packages and pending legal, labour, insurance, PSP, security, API and QA gates preserved. The reviewed registration and membership foundation does not establish operational activation or complete KYB. A historical MOB-IR-03-G companion path was not resolved; full reconciliation remains pending. Illustrative document lists, progress states and UI controls are not actual legal checklists, evidence uploads, account approvals or live activation. No new numeric, financial, document or permission policy. Public repository record intentionally limited to product-level scope. Fleet discussion 3/24 accepted; next FLEET-04 Vehicle Management. No application code, database, configuration, dependencies, tests or deployment changes.
