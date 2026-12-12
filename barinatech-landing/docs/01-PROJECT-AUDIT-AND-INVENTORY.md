# BarinaTech — Project Audit & Complete Application Inventory

**Prepared for:** BarinaTech (`barinatech.online`)  
**Headquarters:** Niladri Vihar, Sector-5, Lane-3, Chandrashekharpur, Bhubaneswar, Odisha, India  
**Contact:** `+91 63703 62109`  
**Audited Codebase:** `e:\saas-project` (`businessos-platform` monorepo)

---

## 1. Executive Summary

The audited workspace (`businessos-platform`) is an enterprise-grade, multi-tenant, multi-industry SaaS & ERP suite (**BusinessOS**) built as a unified monorepo spanning:

| Layer | Location | Technology Stack | Verified Scale |
|---|---|---|---|
| **Backend API & Real-Time Engine** | `apps/backend` | Node.js, Express 4, TypeScript 5.7, Mongoose 8 (MongoDB), Redis (`ioredis`), RabbitMQ (`amqplib`), Socket.IO 4.8, Zod, Helmet, Pino | **11 domain modules**, **24 Mongoose models**, custom-domain dynamic CORS, Transactional Outbox daemon |
| **Web Application** | `apps/frontend` | Next.js 15.1 (`App Router`), React 19, Tailwind CSS 3.4, Zustand 5, React Hook Form, Zod, Lucide React, Socket.IO Client | **124 Next.js `page.tsx` routes** across `(public)`, `(tenant)`, and `(super-admin)` |
| **Native Mobile App** | `businessos-mobile` | React Native 0.88, Expo SDK 58, Expo Router 58, Reanimated 4.7, FlashList 2.3, Zustand 5, RHF + Zod | **178 source files** under `src/`, **105+ verified role/directory routes**, zero HTML/web imports |
| **Shared Contract Package** | `packages/shared` | TypeScript, Zod | **14 shared modules** (`enums`, `types`, `schemas`, `entitlements`, `pagarbook`, `timetable*`, `examination*`, `seating*`, `finance*`, `staff`) |

---

## 2. Core Architectural Invariants Audited

1. **Cryptographic Tenant Data Isolation**:
   - Tenant context (`tenantId`, `branchId`) is derived exclusively from authenticated JWT identity and verified tenant memberships (`tenant-membership.model.ts`) — never trusted from unverified client query parameters.
   - Automatic Mongoose query scoping isolates every tenant collection.
2. **Dynamic White-Label & Custom Domain Engine**:
   - `apps/backend/src/app.ts` dynamically verifies incoming origins against `TenantModel` (`customDomain` + `branding.domainVerified: true`).
   - `packages/shared/src/entitlements.ts` resolves plan entitlements, custom brand visibility scopes (`CustomBrandFieldScope`), custom domain flags, and quota limits (`maxUsers`, `maxCustomersOrStudents`, `maxBranches`, `maxCustomBrandFields`, `maxStorageMb`).
3. **Event-Driven Transactional Outbox + RabbitMQ + Redis**:
   - Critical domain events (invoices, invitations, notifications, audit entries) persist atomically to `outbox-event.model.ts` and drain asynchronously to RabbitMQ queues, paired with Redis tenant-namespaced caching and Socket.IO tenant rooms for live UI updates.
4. **No-Code Schema & Workflow Customizer**:
   - **14 `CustomFieldType`s**: `TEXT`, `NUMBER`, `EMAIL`, `PHONE`, `DATE`, `DATETIME`, `DROPDOWN`, `MULTISELECT`, `CHECKBOX`, `RADIO`, `CURRENCY`, `FILE_UPLOAD`, `URL`, `TEXTAREA`.
   - **8 `WorkflowTriggerType`s** & **8 `WorkflowActionType`s**: Record lifecycle, status transitions, payment events, deadlines, approvals, webhooks -> notifications, employee assignment, task creation, email, WhatsApp, and external integrations.

---

## 3. Complete Industry Verticals & Module Inventory

### 3.1 Seven Pre-Built Industry Verticals (+ Custom Industry Builder)

| # | Industry Key (`IndustryType`) | Brand Accent | Core Modules & Capabilities Verified in `industry-config.ts` |
|---|---|---|---|
| 1 | `EDUCATION` (**School Management / School OS**) | `#4F46E5` | Multi-Campus Directory, Students SIS, Teachers & Faculty HR, Courses, Batches, Timetable & Substitutes, LMS, Admissions CRM, Attendance & Devices, Examinations & Question Bank, Report Card Builder, Library, Live GPS Transport, Front Office, Student Health, Bursar & Fee Ledgers, PagarBook Payroll |
| 2 | `RESIDENTIAL_COLLEGE` (**Residential College ERP**) | `#0F766E` | 500+ Scholar Lifecycle, Hostel Blocks & Bed Allocation, Warden Command Portal, Roll Call & Night Attendance, QR Gate Passes & Security Log, Mess & Dining Management, Leave Approvals, Inspections & Maintenance, Welfare & Incident Management, College Admissions Wizard |
| 3 | `HEALTHCARE` (**Healthcare & Clinics**) | `#0284C7` | Patient Registry & Vitals/Allergies, Doctor Schedules, Appointment Check-in Queue, Consultations, Digital Prescriptions, Medical Records, Medical Billing & Co-pay |
| 4 | `REAL_ESTATE` (**Real Estate**) | `#059669` | Property Portfolio & Specs, Listings, Site Visits, Broker Directory, Closing Commission Split Calculator, Rental Management & Renewals, Deal Pipelines |
| 5 | `RETAIL_WHOLESALE` (**Retail & Wholesale**) | `#2563EB` | Touch-Ready POS Terminal, Barcode Management & Scan Lookup, Multi-Warehouse Inventory & Transfers, Purchase Orders, Suppliers, Returns, Low-Stock Reorder Automation |
| 6 | `RESTAURANT_HOTEL` (**Restaurant & Hotel**) | `#D97706` | Floor & Table Management, Menu & 86 Availability, Live Kitchen Display System (KDS) with 1s elapsed timers, Reservations, Front Office, Room Inventory & Folio Bookings |
| 7 | `SERVICE_AGENCY` (**Digital & Service Agency**) | `#7C3AED` | Client Directory & Portal, Retainer Burn Tracking, Projects & Sprints, Task Kanban, Live Billable Stopwatch Timesheets, Manager Approvals & Invoicing |
| 8 | `CUSTOM` (**Custom Industry Blueprints**) | `#4F46E5` | Super-Admin-authored dynamic industry definitions (`CreateIndustryWizardModal`, `industry-blueprint.model.ts`) |

---

## 4. Flagship Enterprise Engines (Deep Capabilities)

### 4.1 PagarBook-Style HRMS, Biometric Attendance & Payroll Studio
- **Files**: `apps/backend/src/modules/hrms/`, `apps/frontend/src/components/pagarbook/`, `packages/shared/src/pagarbook.ts`
- **Capabilities**: Staff attendance studio, shift & overtime rules, device punch logs, student attendance routes, ESS (`/api/v1/ess` & `/my-hr`), leave approvals, HR lifecycle analytics, automated payroll run & payslip generation.

### 4.2 Examination, Seating Planner & WYSIWYG Report Card Builder
- **Files**: `apps/backend/src/modules/examination/`, `seating-planner/`, `report-cards/`, `apps/frontend/src/components/examination/`
- **Capabilities**: Exam schedule setup, question banks, marksheet entry (theory/practical/internal), room layout designer for automated exam seating allocation, seating slips, and a WYSIWYG Report Card Builder (A4/Letter/Legal, Portrait/Landscape, Sans/Serif/Mono fonts, 9 color presets, 5 border styles, crest & signature uploads, QR verification badge).

### 4.3 Intelligent Timetable & Substitute Engine
- **Files**: `apps/backend/src/modules/timetable/`, `apps/frontend/src/components/timetable/`
- **Capabilities**: Excel-style interactive timetable editor, teacher-subject-batch mappings, automated substitute assignment, teacher personal schedule view, and reminder service.

### 4.4 Bursar Finance & Institutional Accounting Suite
- **Files**: `apps/backend/src/modules/finance/`, `apps/frontend/src/components/finance/`
- **Capabilities**: Student & customer fee accounts, fee collection modal, receivables & defaulter tracking, payables & vendor expenses, shift reconciliation, and transaction ledger.

### 4.5 Residential College Warden Command Center
- **Files**: `apps/frontend/src/components/warden/`, `apps/frontend/src/app/(tenant)/warden-portal/`
- **Capabilities**: Dynamic dropdown config, inspections & maintenance tickets, movement & night roll call, QR gate security passes, hostel roster & asset tracking, welfare incidents & emergency escalation.

### 4.6 Super Admin Control Plane & White-Label Studio
- **Files**: `apps/backend/src/modules/super-admin/`, `apps/frontend/src/app/(super-admin)/` (20+ pages)
- **Capabilities**: Live ARR/MRR analytics, infrastructure telemetry (MongoDB, Redis, RabbitMQ, Gateway), Industry Control Hub, Module Registry, Feature Flags, Navigation & Dashboard Builders, Version Control diffs, Tenant Suspension & Impersonation, Subscription Plans, Escrow Settlements, Vendor KYC, RBAC Permission Matrix, Audit Logs, and White-Label Custom Domain Studio.

---

## 5. Role-Based Portals & Subscription Tiers

- **Dedicated Portals**: Teacher Portal, Class Teacher Workspace, Student Learning Portal, Parent Portal (Multi-Child + Live Bus GPS), Warden Portal, Finance/Bursar Portal, Patient Portal, Client Portal, Customer Portal, Guest Hospitality Portal.
- **Role Architecture**: 6 core `UserRole` levels (`SUPER_ADMIN`, `TENANT_OWNER`, `TENANT_ADMIN`, `MANAGER`, `EMPLOYEE`, `CUSTOMER`) expanded across **33 industry-specific roles** + `SUPER_ADMIN` (**34 total operational roles**).
- **Default Plans (`packages/shared/src/entitlements.ts`)**:
  - **Starter Plan (`$49/mo` | `$490/yr`)**: 15 users, 250 records, 1 branch, core operations.
  - **Growth Plan (`$149/mo` | `$1,490/yr`)**: 100 users, 2,500 records, 5 branches, custom domain, hostel/mess & industry suites, advanced analytics.
  - **Enterprise White-Label (`$399/mo` | `$3,990/yr`)**: Unlimited users & records, 500 branches, full white-label badge removal, login customization, API & webhook access.

---

## 6. Positioning Recommendation for BarinaTech

To present this platform on **`barinatech.online`**, the landing site should position **BarinaTech** as an enterprise software engineering studio headquartered in **Bhubaneswar, Odisha**, with **BusinessOS** as its flagship multi-industry SaaS & ERP cloud platform—giving institutional leaders, clinic founders, real-estate developers, retailers, hospitality groups, and agencies a single, high-trust entry point to explore modules, preview industry suites, review architecture, and book a live walkthrough or deployment.
