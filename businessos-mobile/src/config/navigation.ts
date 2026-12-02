import { IndustryRoleId, IndustryType, ITenantEntitlements } from '@/types/domain';
import { ModuleDirectoryItem, ROLE_DEFINITIONS, isRouteAllowedForRole } from './roles';
import { isMobileRouteAllowedByPlan } from '@/utils/branding';

export const TENANT_MODULE_DIRECTORY: Record<IndustryType, ModuleDirectoryItem[]> = {
  [IndustryType.EDUCATION]: [
    { id: 'edu-dash', title: 'Academic Dashboard', subtitle: 'Campus KPIs & enrollment metrics', route: '/(tenant)/dashboard', group: 'OVERVIEW', iconName: 'LayoutDashboard' },
    { id: 'edu-campuses', title: 'Multi-Campus Directory', subtitle: '3 active campuses & switchers', route: '/(tenant)/education/campuses', group: 'OVERVIEW', iconName: 'Building2', badge: '3' },
    { id: 'edu-teacher-portal', title: 'Teacher Portal', subtitle: 'Classroom, seating, AI & grading', route: '/(portals)/teacher', group: 'ROLE PORTALS', iconName: 'GraduationCap', badge: 'FACULTY' },
    { id: 'edu-parent-portal', title: 'Parent Portal', subtitle: 'Multi-child attendance, fees & GPS', route: '/(portals)/parent', group: 'ROLE PORTALS', iconName: 'Home' },
    { id: 'edu-student-portal', title: 'Student Portal', subtitle: 'Classes, homework, CBT exams', route: '/(portals)/student', group: 'ROLE PORTALS', iconName: 'BookOpen' },
    { id: 'edu-finance-portal', title: 'Accountant & Bursar', subtitle: 'Fee collection & receipts', route: '/(tenant)/education/finance-portal', group: 'ROLE PORTALS', iconName: 'CreditCard' },
    { id: 'edu-students', title: 'Students SIS', subtitle: 'Student profiles, attendance & GPA', route: '/(tenant)/education/students', group: 'ACADEMICS & LMS', iconName: 'Users' },
    { id: 'edu-teachers', title: 'Teachers & Staff', subtitle: 'Faculty roster & ratings', route: '/(tenant)/education/teachers', group: 'ACADEMICS & LMS', iconName: 'GraduationCap' },
    { id: 'edu-courses', title: 'Courses & Curriculum', subtitle: 'Subjects, credits & syllabus', route: '/(tenant)/education/courses', group: 'ACADEMICS & LMS', iconName: 'BookOpen' },
    { id: 'edu-batches', title: 'Batches & Sections', subtitle: 'Cohorts, mentors & capacity', route: '/(tenant)/education/batches', group: 'ACADEMICS & LMS', iconName: 'Layers' },
    { id: 'edu-timetable', title: 'Class Timetable', subtitle: 'Daily & weekly period slots', route: '/(tenant)/education/timetable', group: 'ACADEMICS & LMS', iconName: 'Clock' },
    { id: 'edu-lms', title: 'LMS Resources', subtitle: 'Course units & digital attachments', route: '/(tenant)/education/lms', group: 'ACADEMICS & LMS', iconName: 'ClipboardList' },
    { id: 'edu-admissions', title: 'Admissions Pipeline', subtitle: 'Applications, scores & enrollment', route: '/(tenant)/education/admissions', group: 'ADMISSIONS & EXAMS', iconName: 'UserCheck' },
    { id: 'edu-attendance', title: 'Attendance Marker', subtitle: 'Fast P/A/L/E period attendance', route: '/(tenant)/education/attendance', group: 'ADMISSIONS & EXAMS', iconName: 'CalendarCheck' },
    { id: 'edu-exams', title: 'Examinations', subtitle: 'Schedules & question banks', route: '/(tenant)/education/examinations', group: 'ADMISSIONS & EXAMS', iconName: 'Award' },
    { id: 'edu-seating', title: 'Seating Planner', subtitle: 'Rooms, tables, seats & labels', route: '/(tenant)/education/seating-planner', group: 'ADMISSIONS & EXAMS', iconName: 'LayoutGrid' },
    { id: 'edu-results', title: 'Results & Transcripts', subtitle: 'Published marks & GPA ledger', route: '/(tenant)/education/results', group: 'ADMISSIONS & EXAMS', iconName: 'FileSpreadsheet' },
    { id: 'edu-rc-builder', title: 'Report Card Builder', subtitle: 'WYSIWYG editor, themes & PDF preview', route: '/(tenant)/education/report-card-builder', group: 'ADMISSIONS & EXAMS', iconName: 'Sliders', badge: 'BUILDER' },
    { id: 'edu-library', title: 'Library Management', subtitle: 'Book catalog, issues & returns', route: '/(tenant)/education/library', group: 'OPERATIONS & FACILITIES', iconName: 'BookOpen' },
    { id: 'edu-transport', title: 'Transport & Bus GPS', subtitle: 'Routes, drivers & live telemetry', route: '/(tenant)/education/transport', group: 'OPERATIONS & FACILITIES', iconName: 'Truck', badge: 'LIVE' },
    { id: 'edu-hostel', title: 'Hostel & Dorms', subtitle: 'Buildings, beds & dining schedule', route: '/(tenant)/education/hostel', group: 'OPERATIONS & FACILITIES', iconName: 'BedDouble' },
    { id: 'edu-front-office', title: 'Front Office & Visitors', subtitle: 'Gate passes & visitor check-in/out', route: '/(tenant)/education/front-office', group: 'OPERATIONS & FACILITIES', iconName: 'ClipboardList' },
    { id: 'edu-health', title: 'Student Health (HIPAA)', subtitle: 'Allergies, medications & infirmary', route: '/(tenant)/education/student-health', group: 'OPERATIONS & FACILITIES', iconName: 'HeartPulse' },
    { id: 'edu-fees', title: 'Fee Structures', subtitle: 'Term invoices & balances', route: '/(tenant)/education/fees', group: 'FINANCE & ADMIN', iconName: 'CreditCard' },
    { id: 'edu-comms', title: 'Parent Circulars', subtitle: 'Broadcast notices to guardians', route: '/(tenant)/education/parent-communication', group: 'FINANCE & ADMIN', iconName: 'MessageSquare' },
  ],

  [IndustryType.RESIDENTIAL_COLLEGE]: [
    { id: 'rc-dash', title: 'Campus Overview', subtitle: '4 hostels, 500 students & gate status', route: '/(tenant)/dashboard', group: 'CAMPUS OVERVIEW', iconName: 'LayoutDashboard' },
    { id: 'rc-warden-dash', title: 'Warden Command Center', subtitle: 'Hostel occupancy, roll call & mess', route: '/(tenant)/campus/hostel-dashboard', group: 'RESIDENTIAL CAMPUS', iconName: 'Building2', badge: 'WARDEN' },
    { id: 'rc-hostel-buildings', title: 'Hostel Buildings & Rooms', subtitle: 'Blocks, floors & bed inventory', route: '/(tenant)/campus/hostel-buildings', group: 'RESIDENTIAL CAMPUS', iconName: 'BedDouble' },
    { id: 'rc-room-alloc', title: 'Room Allocation', subtitle: 'Assign beds to residential students', route: '/(tenant)/campus/room-allocation', group: 'RESIDENTIAL CAMPUS', iconName: 'Users' },
    { id: 'rc-hostel-att', title: 'Hostel Roll Call', subtitle: 'Morning, evening & night curfew', route: '/(tenant)/campus/hostel-attendance', group: 'RESIDENTIAL CAMPUS', iconName: 'CalendarCheck' },
    { id: 'rc-leave-req', title: 'Outing & Leave Approvals', subtitle: 'Parent & warden approval chain', route: '/(tenant)/campus/leave-requests', group: 'RESIDENTIAL CAMPUS', iconName: 'FileCheck', badge: 'WORKFLOW' },
    { id: 'rc-gate-passes', title: 'QR Gate Passes', subtitle: 'Active & expired student passes', route: '/(tenant)/campus/gate-passes', group: 'RESIDENTIAL CAMPUS', iconName: 'QrCode' },
    { id: 'rc-mess', title: 'Mess & Dining Menu', subtitle: 'Weekly Indian meal plan & counts', route: '/(tenant)/campus/mess-management', group: 'RESIDENTIAL CAMPUS', iconName: 'UtensilsCrossed' },
    { id: 'rc-complaints', title: 'Hostel Complaints', subtitle: 'Maintenance, electrical & safety', route: '/(tenant)/campus/hostel-complaints', group: 'RESIDENTIAL CAMPUS', iconName: 'AlertTriangle' },
    { id: 'rc-emergency', title: 'Campus Emergency Alerts', subtitle: 'Overdue returns & SOS desk', route: '/(tenant)/campus/emergency', group: 'RESIDENTIAL CAMPUS', iconName: 'ShieldAlert', badge: 'SOS' },
    { id: 'rc-gate-dash', title: 'Gate Security Console', subtitle: 'Watchman exit/return & QR scan', route: '/(tenant)/gate/gate-dashboard', group: 'GATE SECURITY', iconName: 'ShieldAlert', badge: 'GATE' },
    { id: 'rc-gate-scan', title: 'QR Pass Scanner', subtitle: 'Verify student outing passes', route: '/(tenant)/gate/qr-scanner', group: 'GATE SECURITY', iconName: 'QrCode' },
    { id: 'rc-gate-exit', title: 'Student Exit Desk', subtitle: 'Confirm active QR pass exits', route: '/(tenant)/gate/student-exit', group: 'GATE SECURITY', iconName: 'LogOut' },
    { id: 'rc-gate-return', title: 'Student Return Desk', subtitle: 'Confirm campus return entries', route: '/(tenant)/gate/student-return', group: 'GATE SECURITY', iconName: 'LogIn' },
    { id: 'rc-gate-visitors', title: 'Gate Visitor Registry', subtitle: 'Aadhaar/ID check-in & exit log', route: '/(tenant)/gate/visitors', group: 'GATE SECURITY', iconName: 'UserCheck' },
    { id: 'rc-gate-activity', title: 'Gate Movement Log', subtitle: 'Live student exit & return feed', route: '/(tenant)/gate/gate-activity', group: 'GATE SECURITY', iconName: 'Activity' },
    { id: 'rc-gate-alerts', title: 'Security Alerts', subtitle: 'Overdue returns & overstays', route: '/(tenant)/gate/security-alerts', group: 'GATE SECURITY', iconName: 'AlertTriangle' },
    { id: 'rc-students', title: 'College Students SIS', subtitle: '500 Science/Commerce/Arts students', route: '/(tenant)/education/students', group: 'COLLEGE ACADEMICS & PORTALS', iconName: 'Users', badge: '500' },
    { id: 'rc-teachers', title: 'Faculty Provisioning & HR', subtitle: 'Onboard professors with email, password & mail', route: '/(tenant)/education/teachers', group: 'COLLEGE ACADEMICS & PORTALS', iconName: 'GraduationCap', badge: 'ADMIN' },
    { id: 'rc-timetable', title: 'Timetable & Teacher Reminders', subtitle: 'Dynamic grid, visibility & alerts', route: '/(tenant)/education/timetable', group: 'COLLEGE ACADEMICS & PORTALS', iconName: 'CalendarCheck', badge: 'NEW' },
    { id: 'rc-exams', title: 'Examination Management', subtitle: 'Timetables, marks & report cards', route: '/(tenant)/education/examinations', group: 'COLLEGE ACADEMICS & PORTALS', iconName: 'Award' },
    { id: 'rc-seating', title: 'Seating Planner & Desk Slips', subtitle: 'Physical rooms, tables, seats & slips', route: '/(tenant)/education/seating-planner', group: 'COLLEGE ACADEMICS & PORTALS', iconName: 'LayoutGrid', badge: 'NEW' },
    { id: 'rc-results', title: 'Published Results & Cards', subtitle: 'Class sheets & student transcripts', route: '/(tenant)/education/results', group: 'COLLEGE ACADEMICS & PORTALS', iconName: 'FileSpreadsheet' },
    { id: 'rc-admissions', title: 'College Admissions', subtitle: 'Multi-step college intake', route: '/(tenant)/education/admissions', group: 'COLLEGE ACADEMICS & PORTALS', iconName: 'UserCheck' },
    { id: 'rc-teacher-portal', title: 'Faculty Teaching Portal', subtitle: 'My Timetable, attendance & reminders', route: '/(portals)/teacher', group: 'COLLEGE ACADEMICS & PORTALS', iconName: 'GraduationCap' },
    { id: 'rc-parent-portal', title: 'Parent Safety Portal', subtitle: 'Outing approvals & INR fees', route: '/(portals)/parent', group: 'COLLEGE ACADEMICS & PORTALS', iconName: 'Home' },
    { id: 'rc-student-portal', title: 'Hosteller Student Portal', subtitle: 'QR pass, hostel & mess menu', route: '/(portals)/student', group: 'COLLEGE ACADEMICS & PORTALS', iconName: 'BookOpen' },
    { id: 'rc-fees', title: 'College Fees & Bursar', subtitle: 'Tuition, hostel & mess INR ledger', route: '/(tenant)/education/finance-portal', group: 'COLLEGE ACADEMICS & PORTALS', iconName: 'CreditCard' },
  ],

  [IndustryType.HEALTHCARE]: [
    { id: 'med-dash', title: 'Clinical Overview', subtitle: 'Patient volume & triage status', route: '/(tenant)/healthcare', group: 'CLINICAL CARE', iconName: 'Stethoscope' },
    { id: 'med-patients', title: 'Patients EHR', subtitle: 'MRN registry & registration', route: '/(tenant)/healthcare/patients', group: 'CLINICAL CARE', iconName: 'Users' },
    { id: 'med-appts', title: 'Appointments', subtitle: 'Queue, check-in & booking', route: '/(tenant)/healthcare/appointments', group: 'CLINICAL CARE', iconName: 'Calendar' },
    { id: 'med-consult', title: 'Consultations', subtitle: 'Encounters, diagnosis & lab orders', route: '/(tenant)/healthcare/consultations', group: 'CLINICAL CARE', iconName: 'Activity' },
    { id: 'med-rx', title: 'Digital Prescriptions', subtitle: 'Write & manage RX orders', route: '/(tenant)/healthcare/prescriptions', group: 'CLINICAL CARE', iconName: 'Pill' },
    { id: 'med-records', title: 'Medical Records', subtitle: 'Vitals, allergies & history', route: '/(tenant)/healthcare/medical-records', group: 'CLINICAL CARE', iconName: 'HeartPulse' },
    { id: 'med-doctors', title: 'Doctors & Availability', subtitle: 'Specialists & shift slots', route: '/(tenant)/healthcare/doctors', group: 'CLINIC OPS', iconName: 'Stethoscope' },
    { id: 'med-billing', title: 'Medical Billing', subtitle: 'Claims, co-pays & invoices', route: '/(tenant)/healthcare/medical-billing', group: 'CLINIC OPS', iconName: 'CreditCard' },
    { id: 'med-portal', title: 'Patient Portal', subtitle: 'Self-service visits & records', route: '/(portals)/patient', group: 'PORTALS', iconName: 'UserCheck' },
  ],

  [IndustryType.REAL_ESTATE]: [
    { id: 're-dash', title: 'Brokerage Hub', subtitle: 'Portfolio metrics & active deals', route: '/(tenant)/real-estate', group: 'PORTFOLIO', iconName: 'Building2' },
    { id: 're-props', title: 'Properties Portfolio', subtitle: 'Commercial, residential & specs', route: '/(tenant)/real-estate/properties', group: 'PORTFOLIO', iconName: 'Home' },
    { id: 're-listings', title: 'Active Listings', subtitle: 'MLS publish & pricing status', route: '/(tenant)/real-estate/listings', group: 'PORTFOLIO', iconName: 'Building2' },
    { id: 're-visits', title: 'Site Visits', subtitle: 'Field tours & inspection notes', route: '/(tenant)/real-estate/site-visits', group: 'SALES & FIELD', iconName: 'Compass' },
    { id: 're-brokers', title: 'Brokers & Agents', subtitle: 'Licenses, volume & quotas', route: '/(tenant)/real-estate/brokers', group: 'SALES & FIELD', iconName: 'Users' },
    { id: 're-commissions', title: 'Commissions Ledger', subtitle: 'Split tiers & payout calculator', route: '/(tenant)/real-estate/commissions', group: 'SALES & FIELD', iconName: 'Award' },
    { id: 're-rentals', title: 'Rental & Leases', subtitle: 'Tenants, rent roll & renewals', route: '/(tenant)/real-estate/rental-management', group: 'MANAGEMENT', iconName: 'FileText' },
    { id: 're-portal', title: 'Buyer & Tenant Portal', subtitle: 'Saved assets & lease documents', route: '/(portals)/client', group: 'PORTALS', iconName: 'UserCheck' },
  ],

  [IndustryType.RETAIL_WHOLESALE]: [
    { id: 'rw-dash', title: 'Retail Overview', subtitle: 'Store sales & low-stock alerts', route: '/(tenant)/retail', group: 'STOREFRONT', iconName: 'ShoppingBag' },
    { id: 'rw-pos', title: 'Mobile POS Terminal', subtitle: 'Checkout, discounts, tax & receipt', route: '/(tenant)/retail/pos', group: 'STOREFRONT', iconName: 'CreditCard', badge: 'POS' },
    { id: 'rw-orders', title: 'Sales Orders', subtitle: 'Order fulfillment & invoices', route: '/(tenant)/retail/orders', group: 'STOREFRONT', iconName: 'Receipt' },
    { id: 'rw-returns', title: 'Returns & Refunds', subtitle: 'RMA intake & refund processing', route: '/(tenant)/retail/returns', group: 'STOREFRONT', iconName: 'RotateCcw' },
    { id: 'rw-products', title: 'Products Catalog', subtitle: 'SKUs, categories & pricing', route: '/(tenant)/retail/products', group: 'INVENTORY', iconName: 'ShoppingBag' },
    { id: 'rw-barcodes', title: 'Barcode Manager', subtitle: 'Scan lookup & label generator', route: '/(tenant)/retail/barcodes', group: 'INVENTORY', iconName: 'Barcode' },
    { id: 'rw-inventory', title: 'Warehouse Stock', subtitle: 'Multi-store stock & transfers', route: '/(tenant)/retail/inventory', group: 'INVENTORY', iconName: 'Warehouse' },
    { id: 'rw-low', title: 'Low Stock Alerts', subtitle: 'Reorder thresholds & 1-tap PO', route: '/(tenant)/retail/low-stock', group: 'INVENTORY', iconName: 'AlertTriangle', badge: 'ALERT' },
    { id: 'rw-po', title: 'Purchase Orders', subtitle: 'Supplier orders & receiving', route: '/(tenant)/retail/purchase-orders', group: 'SUPPLY CHAIN', iconName: 'Truck' },
    { id: 'rw-suppliers', title: 'Suppliers Directory', subtitle: 'Vendors, terms & lead times', route: '/(tenant)/retail/suppliers', group: 'SUPPLY CHAIN', iconName: 'Building2' },
    { id: 'rw-portal', title: 'Customer Portal', subtitle: 'Loyalty points & order tracking', route: '/(portals)/customer', group: 'PORTALS', iconName: 'UserCheck' },
  ],

  [IndustryType.RESTAURANT_HOTEL]: [
    { id: 'rh-dash', title: 'Hospitality Overview', subtitle: 'Floor occupancy & kitchen queue', route: '/(tenant)/restaurant', group: 'OVERVIEW', iconName: 'UtensilsCrossed' },
    { id: 'rh-tables', title: 'Floor Tables', subtitle: 'Table grid, seating & bills', route: '/(tenant)/restaurant/tables', group: 'RESTAURANT', iconName: 'UtensilsCrossed' },
    { id: 'rh-res', title: 'Reservations', subtitle: 'Bookings & waitlist management', route: '/(tenant)/restaurant/reservations', group: 'RESTAURANT', iconName: 'Calendar' },
    { id: 'rh-menu', title: 'Menu Catalog', subtitle: 'Dishes, modifiers & 86 toggles', route: '/(tenant)/restaurant/menu', group: 'RESTAURANT', iconName: 'BookOpen' },
    { id: 'rh-orders', title: 'Live Orders', subtitle: 'Dine-in & takeaway tickets', route: '/(tenant)/restaurant/orders', group: 'RESTAURANT', iconName: 'ClipboardList' },
    { id: 'rh-kds', title: 'Kitchen Display (KDS)', subtitle: 'Timers, prep & bump controls', route: '/(tenant)/restaurant/kds', group: 'RESTAURANT', iconName: 'Flame', badge: 'LIVE' },
    { id: 'rh-rooms', title: 'Rooms & Suites', subtitle: 'Housekeeping & occupancy status', route: '/(tenant)/restaurant/rooms', group: 'HOTEL', iconName: 'BedDouble' },
    { id: 'rh-bookings', title: 'Guest Bookings', subtitle: 'Check-in/out & room folios', route: '/(tenant)/restaurant/bookings', group: 'HOTEL', iconName: 'CalendarCheck' },
    { id: 'rh-portal', title: 'Guest Portal', subtitle: 'Room stays & dining reservations', route: '/(portals)/guest', group: 'PORTALS', iconName: 'UserCheck' },
  ],

  [IndustryType.SERVICE_AGENCY]: [
    { id: 'sa-dash', title: 'Agency Overview', subtitle: 'Retainer MRR & sprint velocity', route: '/(tenant)/agency', group: 'OVERVIEW', iconName: 'Briefcase' },
    { id: 'sa-clients', title: 'Clients Directory', subtitle: 'Accounts, leads & health score', route: '/(tenant)/agency/clients', group: 'CLIENTS', iconName: 'Users' },
    { id: 'sa-retainers', title: 'Retainer Contracts', subtitle: 'Monthly burn & renewal tracking', route: '/(tenant)/agency/retainers', group: 'CLIENTS', iconName: 'CreditCard' },
    { id: 'sa-projects', title: 'Projects & Sprints', subtitle: 'Milestones, progress & budgets', route: '/(tenant)/agency/projects', group: 'DELIVERY', iconName: 'FolderKanban' },
    { id: 'sa-tasks', title: 'Task Execution', subtitle: 'Board, filters & completion', route: '/(tenant)/agency/tasks', group: 'DELIVERY', iconName: 'CheckSquare' },
    { id: 'sa-timesheets', title: 'Timesheets & Timer', subtitle: 'Live timer & billable hours', route: '/(tenant)/agency/timesheets', group: 'DELIVERY', iconName: 'Clock' },
    { id: 'sa-portal', title: 'Client Portal', subtitle: 'Deliverables & sign-offs', route: '/(portals)/client', group: 'PORTALS', iconName: 'UserCheck' },
  ],
};

export const SHARED_BUSINESS_MODULES: ModuleDirectoryItem[] = [
  { id: 'crm-leads', title: 'CRM & Leads', subtitle: 'Pipeline, lead capture & conversion', route: '/(tenant)/crm', group: 'SHARED CRM', iconName: 'Sparkles' },
  { id: 'crm-deals', title: 'Deals Pipeline', subtitle: 'Stages, weighted forecast & close', route: '/(tenant)/crm/deals', group: 'SHARED CRM', iconName: 'DollarSign' },
  { id: 'crm-contacts', title: 'Contacts', subtitle: 'Stakeholders & interaction notes', route: '/(tenant)/crm/contacts', group: 'SHARED CRM', iconName: 'UserCheck' },
  { id: 'crm-companies', title: 'Companies', subtitle: 'B2B accounts & hierarchies', route: '/(tenant)/crm/companies', group: 'SHARED CRM', iconName: 'Building2' },
  { id: 'crm-activities', title: 'Activities Log', subtitle: 'Calls, emails, visits & notes', route: '/(tenant)/crm/activities', group: 'SHARED CRM', iconName: 'Activity' },
  { id: 'shared-employees', title: 'All Staff & Credentials HR', subtitle: 'Provision staff/faculty, passwords & mail', route: '/(tenant)/employees', group: 'OPERATIONS', iconName: 'Users', badge: 'ADMIN' },
  { id: 'shared-calendar', title: 'Calendar & Events', subtitle: 'Month, week & agenda schedule', route: '/(tenant)/calendar', group: 'OPERATIONS', iconName: 'Calendar' },
  { id: 'shared-workflows', title: 'Automation Workflows', subtitle: 'Triggers, conditions & actions', route: '/(tenant)/workflows', group: 'PLATFORM & ADMIN', iconName: 'GitBranch' },
  { id: 'shared-custom', title: 'Customization Studio', subtitle: 'All 14 custom field types', route: '/(tenant)/customization', group: 'PLATFORM & ADMIN', iconName: 'Sliders' },
  { id: 'shared-reports', title: 'Reports & Analytics', subtitle: 'KPIs, SVG charts & export preview', route: '/(tenant)/reports', group: 'PLATFORM & ADMIN', iconName: 'BarChart3' },
  { id: 'shared-billing', title: 'Billing & Invoices', subtitle: 'Subscription plans & payments', route: '/(tenant)/billing', group: 'PLATFORM & ADMIN', iconName: 'CreditCard' },
  { id: 'shared-docs', title: 'Documents Vault', subtitle: 'Contracts & local file picker', route: '/(tenant)/documents', group: 'PLATFORM & ADMIN', iconName: 'FileText' },
  { id: 'shared-branding', title: 'White-Label Studio', subtitle: 'App name, logo, domain & theme', route: '/(tenant)/branding', group: 'PLATFORM & ADMIN', iconName: 'Sliders', badge: 'BRAND' },
  { id: 'shared-settings', title: 'Workspace Settings', subtitle: 'Branches, theme & demo reset', route: '/(tenant)/settings', group: 'PLATFORM & ADMIN', iconName: 'Settings' },
];

export const SUPER_ADMIN_MODULES: ModuleDirectoryItem[] = [
  { id: 'sa-dash', title: 'Control Center', subtitle: '8 KPIs, MRR chart & infra health', route: '/(super-admin)/dashboard', group: 'PLATFORM OVERVIEW', iconName: 'LayoutDashboard' },
  { id: 'sa-analytics', title: 'Platform Analytics', subtitle: 'ARR, NRR, ARPU & sector cohorts', route: '/(super-admin)/analytics', group: 'PLATFORM OVERVIEW', iconName: 'BarChart3' },
  { id: 'sa-monitoring', title: 'System Health & Infra', subtitle: 'Live Mongo, Redis, RabbitMQ stream', route: '/(super-admin)/monitoring', group: 'PLATFORM OVERVIEW', iconName: 'Activity', badge: 'LIVE' },
  { id: 'sa-industries', title: 'Industry Control Hub', subtitle: 'Configure all 6 verticals & schemas', route: '/(super-admin)/industries', group: 'INDUSTRY CONTROL', iconName: 'Layers', badge: '6 Core' },
  { id: 'sa-edu', title: 'Education Hub', subtitle: 'Institutions, curricula & archetypes', route: '/(super-admin)/education', group: 'INDUSTRY CONTROL', iconName: 'GraduationCap' },
  { id: 'sa-modules', title: 'Module Registry', subtitle: 'Versioned platform modules', route: '/(super-admin)/modules', group: 'INDUSTRY CONTROL', iconName: 'Layers' },
  { id: 'sa-features', title: 'Feature Registry', subtitle: 'Feature flags & tier entitlements', route: '/(super-admin)/features', group: 'INDUSTRY CONTROL', iconName: 'Sliders' },
  { id: 'sa-nav', title: 'Navigation Builder', subtitle: 'Reorder menus, roles & export JSON', route: '/(super-admin)/navigation-builder', group: 'INDUSTRY CONTROL', iconName: 'Compass' },
  { id: 'sa-db', title: 'Dashboard Builder', subtitle: 'KPI & chart widget layout editor', route: '/(super-admin)/dashboard-builder', group: 'INDUSTRY CONTROL', iconName: 'LayoutGrid' },
  { id: 'sa-vc', title: 'Version Control', subtitle: 'Schema releases, diffs & rollback', route: '/(super-admin)/version-control', group: 'INDUSTRY CONTROL', iconName: 'GitBranch' },
  { id: 'sa-tenants', title: 'Tenants Directory', subtitle: 'Suspend, migrate & inspect tenants', route: '/(super-admin)/tenants', group: 'BUSINESS MGMT', iconName: 'Building2' },
  { id: 'sa-fr', title: 'Feature Requests', subtitle: 'Intake pipeline & approvals', route: '/(super-admin)/feature-requests', group: 'BUSINESS MGMT', iconName: 'Sparkles' },
  { id: 'sa-preview', title: 'Workspace Preview', subtitle: 'Impersonate industry & role', route: '/(super-admin)/workspace-preview', group: 'BUSINESS MGMT', iconName: 'Eye' },
  { id: 'sa-subs', title: 'Subscriptions & Plans', subtitle: 'Starter, Growth & Enterprise tiers', route: '/(super-admin)/subscriptions', group: 'BILLING & ACCESS', iconName: 'CreditCard' },
  { id: 'sa-settle', title: 'Escrow Settlements', subtitle: 'Vendor batch payouts & holds', route: '/(super-admin)/settlements', group: 'BILLING & ACCESS', iconName: 'DollarSign' },
  { id: 'sa-vendors', title: 'B2B Vendors & KYC', subtitle: 'Approve, verify & suspend vendors', route: '/(super-admin)/vendors', group: 'BILLING & ACCESS', iconName: 'Store' },
  { id: 'sa-perms', title: 'Permissions Matrix', subtitle: 'Role x Module x Action toggles', route: '/(super-admin)/permissions', group: 'BILLING & ACCESS', iconName: 'KeyRound' },
  { id: 'sa-audit', title: 'Audit Logs', subtitle: 'Security & config event trail', route: '/(super-admin)/audit-logs', group: 'BILLING & ACCESS', iconName: 'FileText' },
  { id: 'sa-settings', title: 'System Settings', subtitle: 'MFA, timeout & Redis cache purge', route: '/(super-admin)/settings', group: 'BILLING & ACCESS', iconName: 'Settings' },
];

export function getAuthorizedModules(
  industry: IndustryType,
  roleId: IndustryRoleId,
  entitlements?: ITenantEntitlements | null,
): ModuleDirectoryItem[] {
  const role = ROLE_DEFINITIONS[roleId];
  if (!role) return [];
  if (roleId === 'SUPER_ADMIN') return SUPER_ADMIN_MODULES;

  const combined = [...TENANT_MODULE_DIRECTORY[industry], ...SHARED_BUSINESS_MODULES].filter(
    (item) => isMobileRouteAllowedByPlan(item.route, entitlements),
  );
  if (role.allRoutes) return combined;
  return combined.filter((item) => isRouteAllowedForRole(item.route, roleId));
}
