# BusinessOS Mobile — Feature & Role Coverage Checklist

**Platform:** React Native + Expo SDK 58 (`~58.1.0`) + Expo Router (`~58.0.33`)  
**Language:** Strict TypeScript (`~6.0.3`)  
**Total Source Files:** 150 (`118` files under `src/app/`)  
**Web / HTML Imports:** 0 (Pure React Native + Expo UI)  
**Configured Role/Directory Routes Checked:** 105 routes verified present with zero missing routes.

---

## 1. Authentication & Workspace Context (`src/app/(auth)/`)

| Screen | File | Implemented Capabilities |
|---|---|---|
| Welcome | `welcome.tsx` | Branded hero, 6-industry highlights, demo login & quick launch |
| Login | `login.tsx` | RHF + `LoginSchema` Zod validation, password toggle, searchable 34-role demo account selector |
| Registration | `register.tsx` | RHF + `RegisterSchema`, business provisioning & searchable 6-industry picker |
| Forgot Password | `forgot-password.tsx` | RHF + `ForgotPasswordSchema` simulated reset request |
| OTP Verification | `otp-verification.tsx` | RHF + `OtpResetSchema` 6-digit OTP verification & password reset |
| Context Switcher | `context-switcher.tsx` | Full-screen modal switching Industry, Tenant, Branch & Role without re-login |

---

## 2. Super Admin Control Plane (`src/app/(super-admin)/` — 19 Modules + Directory)

- `dashboard.tsx`: 8 live KPI cards, Platform ARR/MRR hero, MRR `AreaSparkChart`, Industry `BarVelocityChart`, audit feed & quick links
- `analytics.tsx`: Horizon switcher (`90D` / `6 Months` / `Annual`), ARR/NRR/ARPU/Churn cards, Revenue Mix `DonutBreakdownChart`, Cohort Leaderboard
- `monitoring.tsx`: Live infrastructure telemetry stream (`setInterval` with Pause/Resume & cleanup) across MongoDB, Redis, RabbitMQ & Gateway pods
- `industries.tsx`: Industry Control Hub for all 6 verticals with module/nav/widget counts & 1-tap Preview App
- `education.tsx`: Vertical archetypes (K-12, Coaching, University) toggles & instant Education/Teacher/Parent impersonation
- `modules.tsx`: Versioned SaaS module registry, industry filter, plus RHF+Zod `SuperAdminModuleSchema` publish modal
- `features.tsx`: Runtime feature flag registry with instant toggles & audit logging + new flag creation
- `navigation-builder.tsx`: Per-industry menu editor with up/down reordering, switches, RHF add route & compiled JSON viewer
- `dashboard-builder.tsx`: Mobile grid slot & widget type editor (`metric`, `chart`, `table`, `1/2` / `full`)
- `version-control.tsx`: Release changelog, monospace diffs & simulated rollback confirmation dialog
- `tenants.tsx`: Searchable tenant registry, status suspension toggle, industry migration & workspace impersonation
- `feature-requests.tsx`: Custom engineering queue (`All` / `Submitted` / `Under Review` / `Approved` / `In Development`)
- `workspace-preview.tsx`: Live impersonation launcher across all 33 industry roles
- `subscriptions.tsx`: Monthly/Annual SaaS tiers (`Starter`, `Growth`, `Enterprise`) & quota distribution
- `settlements.tsx`: Escrow payout batches, audit hold indicators & single/batch simulated release
- `vendors.tsx`: B2B supplier KYC approval & suspension controls
- `permissions.tsx`: RBAC Role x Action governance switch matrix audited live
- `audit-logs.tsx`: Filterable security event trail (`ALL`, `INFO`, `WARNING`, `CRITICAL`)
- `settings.tsx`: Global branding, MFA toggle, session timeout, appearance selector & simulated Redis cache purge
- `more.tsx`: Categorized directory of all 19 Super Admin tools + role/industry/theme switchers

---

## 3. Core Tenant Shell & Shared Modules (`src/app/(tenant)/`)

- `dashboard.tsx`: Adaptive multi-industry dashboard switching live KPIs, SVG sparkline, authorized modules & approvals queue
- `notifications.tsx`: Unread/Approvals/Alerts filter, `Mark All Read` & 1-tap deep linking
- `more.tsx`: Role-filtered module directory, inline Tenant/Branch/Industry/Role/Theme switchers & Sign Out
- `crm/index.tsx`: Leads list & Kanban stage board, notes log, lead-to-deal conversion & `LeadSchema` RHF creation
- `crm/deals.tsx`: Pipeline value & weighted forecast KPIs, win-probability bars & `advanceDealStage` (`DealSchema`)
- `crm/contacts.tsx`: Contact directory, stage chips & relationship notes (`ContactSchema`)
- `crm/companies.tsx`: B2B account tiers, ARR & headcount (`CompanySchema`)
- `crm/activities.tsx`: Time-bucketed call/email/meeting timeline & logger
- `employees.tsx`: Staff directory & RHF invite workflow (`EmployeeInviteSchema`)
- `calendar.tsx`: Agenda/Week/Month switcher + native `DatePickerField` (`CalendarEventSchema`)
- `approvals.tsx`: Pending/Approved/Rejected inbox with comments & 1-tap decision controls
- `workflows.tsx`: Event Trigger -> Condition -> Action rules with enable switches (`WorkflowRuleSchema`)
- `customization.tsx`: All **14 `CustomFieldType` types** (`TEXT`, `NUMBER`, `EMAIL`, `PHONE`, `DATE`, `DATETIME`, `DROPDOWN`, `MULTISELECT`, `CHECKBOX`, `RADIO`, `CURRENCY`, `FILE_UPLOAD`, `URL`, `TEXTAREA`) validated by `CustomFieldSchema`
- `reports.tsx`: `AreaSparkChart`, `BarVelocityChart`, `DonutBreakdownChart` & simulated PDF export
- `billing.tsx`: Quota meters & invoice statements with simulated payment recording
- `documents.tsx`: Contracts/Compliance/Academic vault with `FileUploadField` (`expo-document-picker`)
- `settings.tsx`: Organization profile, White-Label Studio shortcut, Multi-Branch CRUD (`BranchSchema`), Light/Dark/System mode, Reduced Motion toggle & demo reset
- `branding.tsx`: **White-Label Branding & Custom Domain Studio** (`WhiteLabelBrandingSchema` validation, custom domain & DNS `CNAME`/`TXT` verification simulator, client app name/tagline/support email, `ImagePickerField` logo & favicon, live primary/secondary/accent swatches with WCAG luminance check, custom industry noun overrides & live portal card preview, reflected across Header, Welcome, Login & Theme)

---

## 4. Six Industry Verticals & Priority Mobile Workflows

### Education & Coaching (21 Screens — `#4F46E5`)
- `index.tsx`, `report-card-builder.tsx` (**PRIORITY**: Templates library, clone, class assignments, live theory/practical/internal marksheet editor, A4/Letter/Legal, Portrait/Landscape, Sans/Serif/Mono fonts, 9 color presets, 5 border styles, `ImagePickerField` crest & signatures, section toggles, grading scale, batch generation, archive & full-screen WYSIWYG card preview with QR badge), `students.tsx` (FlashList + 360° profile + `StudentAdmissionSchema`), `admissions.tsx`, `teachers.tsx`, `campuses.tsx`, `batches.tsx`, `courses.tsx`, `timetable.tsx`, `attendance.tsx` (P/A/L/E fast roll call), `examinations.tsx`, `results.tsx`, `fees.tsx` (`FeePaymentSchema`), `finance-portal.tsx`, `library.tsx`, `lms.tsx` (`FileUploadField`), `hostel.tsx`, `transport.tsx` (live Bus GPS telemetry `setInterval`), `front-office.tsx`, `parent-communication.tsx`, `student-health.tsx`.

### Healthcare & Clinics (8 Screens — `#0284C7`)
- `index.tsx`, `patients.tsx` (`PatientSchema`, vitals & allergies), `doctors.tsx`, `appointments.tsx` (`AppointmentSchema` & check-in queue), `consultations.tsx`, `prescriptions.tsx` (`PrescriptionSchema`), `medical-records.tsx`, `medical-billing.tsx`.

### Real Estate (7 Screens — `#059669`)
- `index.tsx`, `properties.tsx` (`PropertySchema`, portfolio specs & status cycle), `listings.tsx`, `brokers.tsx`, `site-visits.tsx` (`SiteVisitSchema`), `commissions.tsx` (interactive Closing Split Calculator + ledger), `rental-management.tsx` (1-tap 12-month renewal).

### Retail & Wholesale (10 Screens — `#2563EB`)
- `index.tsx`, `pos.tsx` (**PRIORITY**: 2-column FlashList SKU grid, barcode lookup/scan simulator, category chips, cart drawer with +/- qty steppers, order discount %, 8% tax calculation, customer entry, Cash/Card/UPI checkout & thermal receipt preview), `products.tsx` (`ProductSchema` + `ImagePickerField`), `inventory.tsx` (warehouse transfer), `orders.tsx`, `purchase-orders.tsx`, `suppliers.tsx`, `returns.tsx`, `barcodes.tsx`, `low-stock.tsx` (1-tap Reorder PO).

### Restaurant & Hotel (8 Screens — `#D97706`)
- `index.tsx`, `tables.tsx` (Zone filters & tap-to-cycle floor cards), `reservations.tsx` (`ReservationSchema`), `menu.tsx` (86 availability toggles), `orders.tsx`, `kds.tsx` (**PRIORITY**: Live 1s elapsed `setInterval` timers, Preparing/Ready/Bump controls, allergy/prep notes), `rooms.tsx`, `bookings.tsx` (folio settlement).

### Digital & Service Agency (6 Screens — `#7C3AED`)
- `index.tsx`, `clients.tsx` (`ClientSchema`), `retainers.tsx` (hours burn progress bars), `projects.tsx`, `tasks.tsx` (`ProjectTaskSchema`), `timesheets.tsx` (live billable stopwatch timer + `TimesheetSchema` + manager approval).

---

## 5. Dedicated External & Role Portals (7 Portals) + All 34 Roles

- `/(portals)/teacher`: `EDU_TEACHER`, `EDU_CLASS_TEACHER` (Seating map, Student 360°, Homework publisher, AI Co-Pilot simulator, Duties & Leave)
- `/(portals)/student`: `EDU_STUDENT` (Schedule, `FileUploadField` homework submission, Timed CBT exam simulator & results)
- `/(portals)/parent`: `EDU_PARENT` (Multi-child switcher, Bus GPS ETA, Fee payment, Absence notice & circulars)
- `/(portals)/patient`: `MED_PATIENT` (MRN, Vitals, Visits, Prescription refills & Co-pay settlement)
- `/(portals)/client`: `RE_CLIENT`, `SA_CLIENT` (Adaptive Real Estate Tours/Leases vs Agency Sprints/Sign-offs/Invoices)
- `/(portals)/customer`: `RW_CUSTOMER` (Loyalty points, order fulfillment & 1-tap catalog reorder)
- `/(portals)/guest`: `RH_GUEST` (NFC Suite Digital Key simulator, Folio summary & 1-tap Room Service ordering)

All **33 industry roles** (`EDU_*`, `MED_*`, `RE_*`, `RW_*`, `RH_*`, `SA_*`) plus `SUPER_ADMIN` are defined in `src/config/roles.ts`, seeded in `src/mocks/tenants.ts` (`DEMO_ACCOUNTS`), enforced via `RouteGuard.tsx` & `BottomNavigation.tsx`, and switchable instantaneously in-app.
