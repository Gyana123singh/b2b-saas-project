import { IndustryRoleId, IndustryType, IRoleDefinition, UserRole } from '@/types/domain';

export interface MobileTabConfig {
  key: 'home' | 'workspace' | 'operations' | 'notifications' | 'more';
  label: string;
  route: string;
  iconName: string;
}

export interface ModuleDirectoryItem {
  id: string;
  title: string;
  subtitle: string;
  route: string;
  group: string;
  iconName: string;
  badge?: string;
}

export const ROLE_DEFINITIONS: Record<IndustryRoleId, IRoleDefinition> = {
  SUPER_ADMIN: {
    id: 'SUPER_ADMIN',
    industry: 'PLATFORM',
    label: 'Platform Super Admin',
    shortLabel: 'Super Admin',
    subtitle: 'Root Platform Governance, Registries & Tenant Control',
    baseRole: UserRole.SUPER_ADMIN,
    category: 'SUPER_ADMIN',
    badge: 'ROOT',
    homeRoute: '/(super-admin)/dashboard',
    allRoutes: true,
    allowedRoutes: ['/(super-admin)'],
  },

  // =========================================================================
  // 1. SCHOOL MANAGEMENT (K-12 EDUCATION) (8 ROLES)
  // =========================================================================
  EDU_OWNER: {
    id: 'EDU_OWNER',
    industry: IndustryType.EDUCATION,
    label: 'Institution Owner / Trustee',
    shortLabel: 'Owner',
    subtitle: 'Executive Governance, Multi-Campus & P&L',
    baseRole: UserRole.TENANT_OWNER,
    category: 'ADMIN',
    badge: 'OWNER',
    homeRoute: '/(tenant)/dashboard',
    allRoutes: true,
    allowedRoutes: [],
  },
  EDU_ADMIN: {
    id: 'EDU_ADMIN',
    industry: IndustryType.EDUCATION,
    label: 'School Administrator (Principal)',
    shortLabel: 'Principal',
    subtitle: 'Complete Institutional Administration & SIS',
    baseRole: UserRole.TENANT_ADMIN,
    category: 'ADMIN',
    badge: 'ADMIN',
    homeRoute: '/(tenant)/dashboard',
    allRoutes: true,
    allowedRoutes: [],
  },
  EDU_ACAD_COORD: {
    id: 'EDU_ACAD_COORD',
    industry: IndustryType.EDUCATION,
    label: 'Academic Coordinator (Dean/HOD)',
    shortLabel: 'Coordinator',
    subtitle: 'Curriculum, Timetable Matrix & Faculty Oversight',
    baseRole: UserRole.MANAGER,
    category: 'STAFF',
    badge: 'ACADEMIC',
    homeRoute: '/(tenant)/dashboard',
    allowedRoutes: [
      '/(tenant)/dashboard',
      '/(tenant)/education/courses',
      '/(tenant)/education/batches',
      '/(tenant)/education/timetable',
      '/(tenant)/education/examinations',
      '/(tenant)/education/seating-planner',
      '/(tenant)/education/results',
      '/(tenant)/education/report-card-builder',
      '/(tenant)/education/students',
      '/(tenant)/education/teachers',
      '/(tenant)/education/lms',
      '/(tenant)/education/attendance',
      '/(tenant)/education/library',
      '/(tenant)/education/parent-communication',
      '/(tenant)/reports',
      '/(tenant)/notifications',
      '/(tenant)/more',
      '/(portals)/teacher',
    ],
  },
  EDU_TEACHER: {
    id: 'EDU_TEACHER',
    industry: IndustryType.EDUCATION,
    label: 'Subject Teacher',
    shortLabel: 'Teacher',
    subtitle: 'Classroom Cockpit, Attendance, LMS & Grading',
    baseRole: UserRole.EMPLOYEE,
    category: 'STAFF',
    badge: 'TEACHER',
    homeRoute: '/(portals)/teacher',
    allowedRoutes: [
      '/(portals)/teacher',
      '/(tenant)/education/attendance',
      '/(tenant)/education/students',
      '/(tenant)/education/batches',
      '/(tenant)/education/timetable',
      '/(tenant)/education/lms',
      '/(tenant)/education/examinations',
      '/(tenant)/education/results',
      '/(tenant)/education/report-card-builder',
      '/(tenant)/education/library',
      '/(tenant)/education/parent-communication',
      '/(tenant)/notifications',
      '/(tenant)/more',
    ],
  },
  EDU_CLASS_TEACHER: {
    id: 'EDU_CLASS_TEACHER',
    industry: IndustryType.EDUCATION,
    label: 'Class Teacher (Pastoral Lead)',
    shortLabel: 'Class Teacher',
    subtitle: 'Section 10-A Care, Leave Approvals & Health Alerts',
    baseRole: UserRole.EMPLOYEE,
    category: 'STAFF',
    badge: 'PASTORAL',
    homeRoute: '/(portals)/teacher',
    allowedRoutes: [
      '/(portals)/teacher',
      '/(tenant)/education/attendance',
      '/(tenant)/education/students',
      '/(tenant)/education/batches',
      '/(tenant)/education/timetable',
      '/(tenant)/education/lms',
      '/(tenant)/education/examinations',
      '/(tenant)/education/results',
      '/(tenant)/education/report-card-builder',
      '/(tenant)/education/parent-communication',
      '/(tenant)/education/student-health',
      '/(tenant)/notifications',
      '/(tenant)/more',
    ],
  },
  EDU_ACCOUNTANT: {
    id: 'EDU_ACCOUNTANT',
    industry: IndustryType.EDUCATION,
    label: 'School Accountant (Bursar)',
    shortLabel: 'Bursar',
    subtitle: 'Fee Structures, Collection Ledgers & Dues',
    baseRole: UserRole.EMPLOYEE,
    category: 'STAFF',
    badge: 'FINANCE',
    homeRoute: '/(tenant)/education/finance-portal',
    allowedRoutes: [
      '/(tenant)/education/finance-portal',
      '/(tenant)/education/fees',
      '/(tenant)/education/students',
      '/(tenant)/education/parent-communication',
      '/(tenant)/reports',
      '/(tenant)/billing',
      '/(tenant)/notifications',
      '/(tenant)/more',
    ],
  },
  EDU_PARENT: {
    id: 'EDU_PARENT',
    industry: IndustryType.EDUCATION,
    label: 'Parent / Guardian',
    shortLabel: 'Parent',
    subtitle: 'Multi-Child Attendance, Fees & Live Bus GPS',
    baseRole: UserRole.CUSTOMER,
    category: 'PORTAL',
    badge: 'PARENT',
    homeRoute: '/(portals)/parent',
    allowedRoutes: [
      '/(portals)/parent',
      '/(tenant)/education/results',
      '/(tenant)/education/timetable',
      '/(tenant)/education/transport',
      '/(tenant)/education/parent-communication',
      '/(tenant)/notifications',
      '/(tenant)/more',
    ],
  },
  EDU_STUDENT: {
    id: 'EDU_STUDENT',
    industry: IndustryType.EDUCATION,
    label: 'Student Learner',
    shortLabel: 'Student',
    subtitle: 'Class Timetable, CBT Exams & Digital Portfolio',
    baseRole: UserRole.CUSTOMER,
    category: 'PORTAL',
    badge: 'STUDENT',
    homeRoute: '/(portals)/student',
    allowedRoutes: [
      '/(portals)/student',
      '/(tenant)/education/courses',
      '/(tenant)/education/timetable',
      '/(tenant)/education/lms',
      '/(tenant)/education/results',
      '/(tenant)/education/library',
      '/(tenant)/notifications',
      '/(tenant)/more',
    ],
  },

  // =========================================================================
  // 2. RESIDENTIAL COLLEGE ERP & CAMPUS MANAGEMENT (10 ROLES)
  // =========================================================================
  RC_OWNER: {
    id: 'RC_OWNER',
    industry: IndustryType.RESIDENTIAL_COLLEGE,
    label: 'College Trustee / Owner',
    shortLabel: 'College Owner',
    subtitle: 'Campus Governance, Hostels, Gate & P&L',
    baseRole: UserRole.TENANT_OWNER,
    category: 'ADMIN',
    badge: 'OWNER',
    homeRoute: '/(tenant)/dashboard',
    allRoutes: true,
    allowedRoutes: [],
  },
  RC_ADMIN: {
    id: 'RC_ADMIN',
    industry: IndustryType.RESIDENTIAL_COLLEGE,
    label: 'College Principal / Registrar',
    shortLabel: 'Registrar',
    subtitle: 'Full Campus, Hostel, Gate & Academic ERP',
    baseRole: UserRole.TENANT_ADMIN,
    category: 'ADMIN',
    badge: 'ADMIN',
    homeRoute: '/(tenant)/dashboard',
    allRoutes: true,
    allowedRoutes: [],
  },
  RC_ACAD_COORD: {
    id: 'RC_ACAD_COORD',
    industry: IndustryType.RESIDENTIAL_COLLEGE,
    label: 'College Dean / Coordinator',
    shortLabel: 'Dean',
    subtitle: 'Science, Commerce & Arts Streams, Timetable & Exams',
    baseRole: UserRole.MANAGER,
    category: 'STAFF',
    badge: 'DEAN',
    homeRoute: '/(tenant)/dashboard',
    allowedRoutes: [
      '/(tenant)/dashboard',
      '/(tenant)/education/courses',
      '/(tenant)/education/batches',
      '/(tenant)/education/timetable',
      '/(tenant)/education/examinations',
      '/(tenant)/education/seating-planner',
      '/(tenant)/education/results',
      '/(tenant)/education/report-card-builder',
      '/(tenant)/education/students',
      '/(tenant)/education/teachers',
      '/(tenant)/education/attendance',
      '/(tenant)/notifications',
      '/(tenant)/more',
    ],
  },
  RC_TEACHER: {
    id: 'RC_TEACHER',
    industry: IndustryType.RESIDENTIAL_COLLEGE,
    label: 'College Lecturer',
    shortLabel: 'Lecturer',
    subtitle: 'Lectures, Attendance, Assignments & Marks',
    baseRole: UserRole.EMPLOYEE,
    category: 'STAFF',
    badge: 'FACULTY',
    homeRoute: '/(portals)/teacher',
    allowedRoutes: [
      '/(portals)/teacher',
      '/(tenant)/education/attendance',
      '/(tenant)/education/students',
      '/(tenant)/education/batches',
      '/(tenant)/education/timetable',
      '/(tenant)/education/examinations',
      '/(tenant)/education/seating-planner',
      '/(tenant)/education/results',
      '/(tenant)/notifications',
      '/(tenant)/more',
    ],
  },
  RC_CLASS_TEACHER: {
    id: 'RC_CLASS_TEACHER',
    industry: IndustryType.RESIDENTIAL_COLLEGE,
    label: 'Mentor / Batch Class Teacher',
    shortLabel: 'Mentor',
    subtitle: 'Stream Mentorship, Leave & Health Monitoring',
    baseRole: UserRole.EMPLOYEE,
    category: 'STAFF',
    badge: 'MENTOR',
    homeRoute: '/(portals)/teacher',
    allowedRoutes: [
      '/(portals)/teacher',
      '/(tenant)/education/attendance',
      '/(tenant)/education/students',
      '/(tenant)/education/timetable',
      '/(tenant)/education/student-health',
      '/(tenant)/education/parent-communication',
      '/(tenant)/notifications',
      '/(tenant)/more',
    ],
  },
  RC_ACCOUNTANT: {
    id: 'RC_ACCOUNTANT',
    industry: IndustryType.RESIDENTIAL_COLLEGE,
    label: 'College Bursar / Accountant',
    shortLabel: 'Bursar',
    subtitle: 'Tuition, Hostel, Mess Fees & INR Receipts',
    baseRole: UserRole.EMPLOYEE,
    category: 'STAFF',
    badge: 'FINANCE',
    homeRoute: '/(tenant)/education/finance-portal',
    allowedRoutes: [
      '/(tenant)/education/finance-portal',
      '/(tenant)/education/fees',
      '/(tenant)/education/students',
      '/(tenant)/reports',
      '/(tenant)/notifications',
      '/(tenant)/more',
    ],
  },
  RC_PARENT: {
    id: 'RC_PARENT',
    industry: IndustryType.RESIDENTIAL_COLLEGE,
    label: 'Hosteller Parent / Guardian',
    shortLabel: 'Parent',
    subtitle: 'Outing Approvals, Live Campus Status & INR Fees',
    baseRole: UserRole.CUSTOMER,
    category: 'PORTAL',
    badge: 'PARENT',
    homeRoute: '/(portals)/parent',
    allowedRoutes: [
      '/(portals)/parent',
      '/(tenant)/education/results',
      '/(tenant)/education/timetable',
      '/(tenant)/campus/mess-management',
      '/(tenant)/notifications',
      '/(tenant)/more',
    ],
  },
  RC_STUDENT: {
    id: 'RC_STUDENT',
    industry: IndustryType.RESIDENTIAL_COLLEGE,
    label: 'Residential College Student',
    shortLabel: 'Student',
    subtitle: 'Hostel Room, QR Gate Pass, Mess & Results',
    baseRole: UserRole.CUSTOMER,
    category: 'PORTAL',
    badge: 'HOSTELLER',
    homeRoute: '/(portals)/student',
    allowedRoutes: [
      '/(portals)/student',
      '/(tenant)/education/courses',
      '/(tenant)/education/timetable',
      '/(tenant)/education/results',
      '/(tenant)/campus/mess-management',
      '/(tenant)/notifications',
      '/(tenant)/more',
    ],
  },
  RC_WARDEN: {
    id: 'RC_WARDEN',
    industry: IndustryType.RESIDENTIAL_COLLEGE,
    label: 'Hostel Warden',
    shortLabel: 'Warden',
    subtitle: 'Hostel Operations, Roll Call, Outing Approvals & Mess',
    baseRole: UserRole.MANAGER,
    category: 'STAFF',
    badge: 'WARDEN',
    homeRoute: '/(tenant)/campus/hostel-dashboard',
    allowedRoutes: [
      '/(tenant)/campus/hostel-dashboard',
      '/(tenant)/campus/hostel-buildings',
      '/(tenant)/campus/room-allocation',
      '/(tenant)/campus/hostel-attendance',
      '/(tenant)/campus/leave-requests',
      '/(tenant)/campus/gate-passes',
      '/(tenant)/campus/mess-management',
      '/(tenant)/campus/hostel-complaints',
      '/(tenant)/campus/emergency',
      '/(tenant)/education/students',
      '/(tenant)/notifications',
      '/(tenant)/more',
    ],
  },
  RC_WATCHMAN: {
    id: 'RC_WATCHMAN',
    industry: IndustryType.RESIDENTIAL_COLLEGE,
    label: 'Gate Watchman / Security',
    shortLabel: 'Security',
    subtitle: 'QR Gate Pass Verification, Student Exit/Return & Visitors',
    baseRole: UserRole.EMPLOYEE,
    category: 'STAFF',
    badge: 'SECURITY',
    homeRoute: '/(tenant)/gate/gate-dashboard',
    allowedRoutes: [
      '/(tenant)/gate/gate-dashboard',
      '/(tenant)/gate/qr-scanner',
      '/(tenant)/gate/gate-verify',
      '/(tenant)/gate/student-exit',
      '/(tenant)/gate/student-return',
      '/(tenant)/gate/visitors',
      '/(tenant)/gate/gate-activity',
      '/(tenant)/gate/security-alerts',
      '/(tenant)/notifications',
      '/(tenant)/more',
    ],
  },

  // =========================================================================
  // 2. HEALTHCARE & CLINICS (5 ROLES)
  // =========================================================================
  MED_OWNER: {
    id: 'MED_OWNER',
    industry: IndustryType.HEALTHCARE,
    label: 'Clinic / Hospital Owner',
    shortLabel: 'Owner',
    subtitle: 'Practice Governance & Multi-Clinic Revenue',
    baseRole: UserRole.TENANT_OWNER,
    category: 'ADMIN',
    badge: 'OWNER',
    homeRoute: '/(tenant)/dashboard',
    allRoutes: true,
    allowedRoutes: [],
  },
  MED_ADMIN: {
    id: 'MED_ADMIN',
    industry: IndustryType.HEALTHCARE,
    label: 'Hospital Administrator',
    shortLabel: 'Admin',
    subtitle: 'Clinical Compliance, Billing & Facility Ops',
    baseRole: UserRole.TENANT_ADMIN,
    category: 'ADMIN',
    badge: 'ADMIN',
    homeRoute: '/(tenant)/dashboard',
    allRoutes: true,
    allowedRoutes: [],
  },
  MED_CMO: {
    id: 'MED_CMO',
    industry: IndustryType.HEALTHCARE,
    label: 'Chief Medical Officer (CMO)',
    shortLabel: 'CMO',
    subtitle: 'Specialties, Clinical Protocols & Department Heads',
    baseRole: UserRole.MANAGER,
    category: 'STAFF',
    badge: 'CMO',
    homeRoute: '/(tenant)/healthcare',
    allowedRoutes: [
      '/(tenant)/dashboard',
      '/(tenant)/healthcare',
      '/(tenant)/healthcare/doctors',
      '/(tenant)/healthcare/consultations',
      '/(tenant)/healthcare/patients',
      '/(tenant)/healthcare/appointments',
      '/(tenant)/healthcare/medical-records',
      '/(tenant)/reports',
      '/(tenant)/notifications',
      '/(tenant)/more',
    ],
  },
  MED_DOCTOR: {
    id: 'MED_DOCTOR',
    industry: IndustryType.HEALTHCARE,
    label: 'Consulting Physician / Doctor',
    shortLabel: 'Doctor',
    subtitle: 'Patient Consultations, EHR & E-Prescriptions',
    baseRole: UserRole.EMPLOYEE,
    category: 'STAFF',
    badge: 'DOCTOR',
    homeRoute: '/(tenant)/healthcare/appointments',
    allowedRoutes: [
      '/(tenant)/healthcare',
      '/(tenant)/healthcare/appointments',
      '/(tenant)/healthcare/consultations',
      '/(tenant)/healthcare/patients',
      '/(tenant)/healthcare/medical-records',
      '/(tenant)/healthcare/prescriptions',
      '/(tenant)/notifications',
      '/(tenant)/more',
    ],
  },
  MED_PATIENT: {
    id: 'MED_PATIENT',
    industry: IndustryType.HEALTHCARE,
    label: 'Patient (Health Portal)',
    shortLabel: 'Patient',
    subtitle: 'Medical Records, Prescriptions & Appointments',
    baseRole: UserRole.CUSTOMER,
    category: 'PORTAL',
    badge: 'PORTAL',
    homeRoute: '/(portals)/patient',
    allowedRoutes: [
      '/(portals)/patient',
      '/(tenant)/healthcare/appointments',
      '/(tenant)/healthcare/doctors',
      '/(tenant)/healthcare/prescriptions',
      '/(tenant)/healthcare/medical-records',
      '/(tenant)/healthcare/medical-billing',
      '/(tenant)/notifications',
      '/(tenant)/more',
    ],
  },

  // =========================================================================
  // 3. REAL ESTATE (5 ROLES)
  // =========================================================================
  RE_OWNER: {
    id: 'RE_OWNER',
    industry: IndustryType.REAL_ESTATE,
    label: 'Brokerage Founder / Owner',
    shortLabel: 'Owner',
    subtitle: 'Portfolio Assets & Commission P&L',
    baseRole: UserRole.TENANT_OWNER,
    category: 'ADMIN',
    badge: 'OWNER',
    homeRoute: '/(tenant)/dashboard',
    allRoutes: true,
    allowedRoutes: [],
  },
  RE_ADMIN: {
    id: 'RE_ADMIN',
    industry: IndustryType.REAL_ESTATE,
    label: 'Real Estate Administrator',
    shortLabel: 'Admin',
    subtitle: 'Agent Licensing, Escrow Compliance & Closings',
    baseRole: UserRole.TENANT_ADMIN,
    category: 'ADMIN',
    badge: 'ADMIN',
    homeRoute: '/(tenant)/dashboard',
    allRoutes: true,
    allowedRoutes: [],
  },
  RE_MANAGER: {
    id: 'RE_MANAGER',
    industry: IndustryType.REAL_ESTATE,
    label: 'Managing Broker / Sales Director',
    shortLabel: 'Broker Mgr',
    subtitle: 'Regional Pipelines & Agent Quotas',
    baseRole: UserRole.MANAGER,
    category: 'STAFF',
    badge: 'MANAGER',
    homeRoute: '/(tenant)/real-estate/commissions',
    allowedRoutes: [
      '/(tenant)/dashboard',
      '/(tenant)/real-estate',
      '/(tenant)/real-estate/properties',
      '/(tenant)/real-estate/listings',
      '/(tenant)/real-estate/brokers',
      '/(tenant)/real-estate/commissions',
      '/(tenant)/real-estate/rental-management',
      '/(tenant)/real-estate/site-visits',
      '/(tenant)/crm',
      '/(tenant)/crm/deals',
      '/(tenant)/reports',
      '/(tenant)/notifications',
      '/(tenant)/more',
    ],
  },
  RE_AGENT: {
    id: 'RE_AGENT',
    industry: IndustryType.REAL_ESTATE,
    label: 'Licensed Real Estate Agent',
    shortLabel: 'Agent',
    subtitle: 'Listings, Client Site Visits & Deals',
    baseRole: UserRole.EMPLOYEE,
    category: 'STAFF',
    badge: 'AGENT',
    homeRoute: '/(tenant)/real-estate/properties',
    allowedRoutes: [
      '/(tenant)/real-estate',
      '/(tenant)/real-estate/properties',
      '/(tenant)/real-estate/listings',
      '/(tenant)/real-estate/site-visits',
      '/(tenant)/crm',
      '/(tenant)/crm/deals',
      '/(tenant)/crm/contacts',
      '/(tenant)/documents',
      '/(tenant)/notifications',
      '/(tenant)/more',
    ],
  },
  RE_CLIENT: {
    id: 'RE_CLIENT',
    industry: IndustryType.REAL_ESTATE,
    label: 'Property Buyer / Tenant',
    shortLabel: 'Buyer',
    subtitle: 'Saved Properties, Lease Invoices & Offers',
    baseRole: UserRole.CUSTOMER,
    category: 'PORTAL',
    badge: 'PORTAL',
    homeRoute: '/(portals)/client',
    allowedRoutes: [
      '/(portals)/client',
      '/(tenant)/real-estate/properties',
      '/(tenant)/real-estate/site-visits',
      '/(tenant)/documents',
      '/(tenant)/notifications',
      '/(tenant)/more',
    ],
  },

  // =========================================================================
  // 4. RETAIL & WHOLESALE (5 ROLES)
  // =========================================================================
  RW_OWNER: {
    id: 'RW_OWNER',
    industry: IndustryType.RETAIL_WHOLESALE,
    label: 'Retail Enterprise Owner',
    shortLabel: 'Owner',
    subtitle: 'Multi-Store Chains & Wholesale Channels',
    baseRole: UserRole.TENANT_OWNER,
    category: 'ADMIN',
    badge: 'OWNER',
    homeRoute: '/(tenant)/dashboard',
    allRoutes: true,
    allowedRoutes: [],
  },
  RW_ADMIN: {
    id: 'RW_ADMIN',
    industry: IndustryType.RETAIL_WHOLESALE,
    label: 'Store Administrator',
    shortLabel: 'Admin',
    subtitle: 'Store Policies, Cash Drawers & Multi-Branch',
    baseRole: UserRole.TENANT_ADMIN,
    category: 'ADMIN',
    badge: 'ADMIN',
    homeRoute: '/(tenant)/dashboard',
    allRoutes: true,
    allowedRoutes: [],
  },
  RW_MANAGER: {
    id: 'RW_MANAGER',
    industry: IndustryType.RETAIL_WHOLESALE,
    label: 'Inventory & Warehouse Manager',
    shortLabel: 'Warehouse',
    subtitle: 'Purchase Orders, SKUs & Low Stock Alerts',
    baseRole: UserRole.MANAGER,
    category: 'STAFF',
    badge: 'MANAGER',
    homeRoute: '/(tenant)/retail/low-stock',
    allowedRoutes: [
      '/(tenant)/dashboard',
      '/(tenant)/retail',
      '/(tenant)/retail/pos',
      '/(tenant)/retail/products',
      '/(tenant)/retail/inventory',
      '/(tenant)/retail/low-stock',
      '/(tenant)/retail/orders',
      '/(tenant)/retail/purchase-orders',
      '/(tenant)/retail/suppliers',
      '/(tenant)/retail/barcodes',
      '/(tenant)/retail/returns',
      '/(tenant)/reports',
      '/(tenant)/notifications',
      '/(tenant)/more',
    ],
  },
  RW_CASHIER: {
    id: 'RW_CASHIER',
    industry: IndustryType.RETAIL_WHOLESALE,
    label: 'Cashier / POS Associate',
    shortLabel: 'Cashier',
    subtitle: 'Barcode Scanning, Checkout & Receipts',
    baseRole: UserRole.EMPLOYEE,
    category: 'STAFF',
    badge: 'POS',
    homeRoute: '/(tenant)/retail/pos',
    allowedRoutes: [
      '/(tenant)/retail/pos',
      '/(tenant)/retail/orders',
      '/(tenant)/retail/barcodes',
      '/(tenant)/retail/returns',
      '/(tenant)/crm/contacts',
      '/(tenant)/notifications',
      '/(tenant)/more',
    ],
  },
  RW_CUSTOMER: {
    id: 'RW_CUSTOMER',
    industry: IndustryType.RETAIL_WHOLESALE,
    label: 'Wholesale Buyer / Loyalty Customer',
    shortLabel: 'Customer',
    subtitle: 'Orders, Invoices & Dispatch Tracking',
    baseRole: UserRole.CUSTOMER,
    category: 'PORTAL',
    badge: 'PORTAL',
    homeRoute: '/(portals)/customer',
    allowedRoutes: [
      '/(portals)/customer',
      '/(tenant)/retail/orders',
      '/(tenant)/billing',
      '/(tenant)/notifications',
      '/(tenant)/more',
    ],
  },

  // =========================================================================
  // 5. RESTAURANT & HOTEL (5 ROLES)
  // =========================================================================
  RH_OWNER: {
    id: 'RH_OWNER',
    industry: IndustryType.RESTAURANT_HOTEL,
    label: 'Hospitality Group Owner',
    shortLabel: 'Owner',
    subtitle: 'F&B Brands, Hotel Suites & P&L',
    baseRole: UserRole.TENANT_OWNER,
    category: 'ADMIN',
    badge: 'OWNER',
    homeRoute: '/(tenant)/dashboard',
    allRoutes: true,
    allowedRoutes: [],
  },
  RH_ADMIN: {
    id: 'RH_ADMIN',
    industry: IndustryType.RESTAURANT_HOTEL,
    label: 'Hotel & Restaurant Administrator',
    shortLabel: 'Admin',
    subtitle: 'Property Management & Compliance Admin',
    baseRole: UserRole.TENANT_ADMIN,
    category: 'ADMIN',
    badge: 'ADMIN',
    homeRoute: '/(tenant)/dashboard',
    allRoutes: true,
    allowedRoutes: [],
  },
  RH_MANAGER: {
    id: 'RH_MANAGER',
    industry: IndustryType.RESTAURANT_HOTEL,
    label: 'Restaurant Floor Manager',
    shortLabel: 'Floor Mgr',
    subtitle: 'Table Layouts, Shifts & Reservations',
    baseRole: UserRole.MANAGER,
    category: 'STAFF',
    badge: 'MANAGER',
    homeRoute: '/(tenant)/restaurant/tables',
    allowedRoutes: [
      '/(tenant)/dashboard',
      '/(tenant)/restaurant',
      '/(tenant)/restaurant/tables',
      '/(tenant)/restaurant/reservations',
      '/(tenant)/restaurant/menu',
      '/(tenant)/restaurant/orders',
      '/(tenant)/restaurant/kds',
      '/(tenant)/restaurant/rooms',
      '/(tenant)/restaurant/bookings',
      '/(tenant)/reports',
      '/(tenant)/notifications',
      '/(tenant)/more',
    ],
  },
  RH_CHEF: {
    id: 'RH_CHEF',
    industry: IndustryType.RESTAURANT_HOTEL,
    label: 'Kitchen Head Chef (KDS)',
    shortLabel: 'Head Chef',
    subtitle: 'Live Order Tickets, Prep Timers & Modifiers',
    baseRole: UserRole.EMPLOYEE,
    category: 'STAFF',
    badge: 'KITCHEN',
    homeRoute: '/(tenant)/restaurant/kds',
    allowedRoutes: [
      '/(tenant)/restaurant/kds',
      '/(tenant)/restaurant/orders',
      '/(tenant)/restaurant/menu',
      '/(tenant)/notifications',
      '/(tenant)/more',
    ],
  },
  RH_GUEST: {
    id: 'RH_GUEST',
    industry: IndustryType.RESTAURANT_HOTEL,
    label: 'Guest / Dining Member',
    shortLabel: 'Guest',
    subtitle: 'Room Bookings & Table Reservations',
    baseRole: UserRole.CUSTOMER,
    category: 'PORTAL',
    badge: 'PORTAL',
    homeRoute: '/(portals)/guest',
    allowedRoutes: [
      '/(portals)/guest',
      '/(tenant)/restaurant/reservations',
      '/(tenant)/restaurant/bookings',
      '/(tenant)/restaurant/menu',
      '/(tenant)/notifications',
      '/(tenant)/more',
    ],
  },

  // =========================================================================
  // 6. DIGITAL & SERVICE AGENCY (5 ROLES)
  // =========================================================================
  SA_OWNER: {
    id: 'SA_OWNER',
    industry: IndustryType.SERVICE_AGENCY,
    label: 'Agency Managing Partner',
    shortLabel: 'Partner',
    subtitle: 'Client Portfolios, Equity & Retainer P&L',
    baseRole: UserRole.TENANT_OWNER,
    category: 'ADMIN',
    badge: 'OWNER',
    homeRoute: '/(tenant)/dashboard',
    allRoutes: true,
    allowedRoutes: [],
  },
  SA_ADMIN: {
    id: 'SA_ADMIN',
    industry: IndustryType.SERVICE_AGENCY,
    label: 'Agency Operations Administrator',
    shortLabel: 'Ops Admin',
    subtitle: 'Team Workspaces, Invoicing & Contracts',
    baseRole: UserRole.TENANT_ADMIN,
    category: 'ADMIN',
    badge: 'ADMIN',
    homeRoute: '/(tenant)/dashboard',
    allRoutes: true,
    allowedRoutes: [],
  },
  SA_MANAGER: {
    id: 'SA_MANAGER',
    industry: IndustryType.SERVICE_AGENCY,
    label: 'Project Delivery Manager',
    shortLabel: 'Delivery Mgr',
    subtitle: 'Milestones, Retainer Scopes & Timesheets',
    baseRole: UserRole.MANAGER,
    category: 'STAFF',
    badge: 'MANAGER',
    homeRoute: '/(tenant)/agency/retainers',
    allowedRoutes: [
      '/(tenant)/dashboard',
      '/(tenant)/agency',
      '/(tenant)/agency/clients',
      '/(tenant)/agency/retainers',
      '/(tenant)/agency/projects',
      '/(tenant)/agency/tasks',
      '/(tenant)/agency/timesheets',
      '/(tenant)/billing',
      '/(tenant)/reports',
      '/(tenant)/notifications',
      '/(tenant)/more',
    ],
  },
  SA_CREATIVE: {
    id: 'SA_CREATIVE',
    industry: IndustryType.SERVICE_AGENCY,
    label: 'Senior Designer / Engineer',
    shortLabel: 'Creative',
    subtitle: 'Billable Client Tasks & Milestone Delivery',
    baseRole: UserRole.EMPLOYEE,
    category: 'STAFF',
    badge: 'STAFF',
    homeRoute: '/(tenant)/agency/tasks',
    allowedRoutes: [
      '/(tenant)/agency/tasks',
      '/(tenant)/agency/projects',
      '/(tenant)/agency/timesheets',
      '/(tenant)/calendar',
      '/(tenant)/notifications',
      '/(tenant)/more',
    ],
  },
  SA_CLIENT: {
    id: 'SA_CLIENT',
    industry: IndustryType.SERVICE_AGENCY,
    label: 'Client Stakeholder',
    shortLabel: 'Client',
    subtitle: 'Deliverables Review, Sign-offs & Invoices',
    baseRole: UserRole.CUSTOMER,
    category: 'PORTAL',
    badge: 'PORTAL',
    homeRoute: '/(portals)/client',
    allowedRoutes: [
      '/(portals)/client',
      '/(tenant)/agency/projects',
      '/(tenant)/billing',
      '/(tenant)/documents',
      '/(tenant)/notifications',
      '/(tenant)/more',
    ],
  },
};

export function getRolesForIndustry(industry: IndustryType): IRoleDefinition[] {
  return Object.values(ROLE_DEFINITIONS).filter((r) => r.industry === industry);
}

export function getBottomTabsForRole(
  roleId: IndustryRoleId,
  industry: IndustryType
): MobileTabConfig[] {
  const notif: MobileTabConfig = {
    key: 'notifications',
    label: 'Alerts',
    route: '/(tenant)/notifications',
    iconName: 'Bell',
  };
  const more: MobileTabConfig = {
    key: 'more',
    label: 'More',
    route: '/(tenant)/more',
    iconName: 'LayoutGrid',
  };

  if (roleId === 'SUPER_ADMIN') {
    return [
      { key: 'home', label: 'Overview', route: '/(super-admin)/dashboard', iconName: 'ShieldAlert' },
      { key: 'workspace', label: 'Tenants', route: '/(super-admin)/tenants', iconName: 'Building2' },
      { key: 'operations', label: 'Industries', route: '/(super-admin)/industries', iconName: 'Layers' },
      { key: 'notifications', label: 'Builders', route: '/(super-admin)/navigation-builder', iconName: 'Sliders' },
      { key: 'more', label: 'More', route: '/(super-admin)/more', iconName: 'LayoutGrid' },
    ];
  }

  switch (roleId) {
    case 'EDU_TEACHER':
    case 'EDU_CLASS_TEACHER':
    case 'RC_TEACHER':
    case 'RC_CLASS_TEACHER':
      return [
        { key: 'home', label: 'Home', route: '/(portals)/teacher', iconName: 'Home' },
        { key: 'workspace', label: 'Classes', route: '/(tenant)/education/batches', iconName: 'Users' },
        { key: 'operations', label: 'Attendance', route: '/(tenant)/education/attendance', iconName: 'CalendarCheck' },
        notif,
        more,
      ];
    case 'EDU_STUDENT':
    case 'RC_STUDENT':
      return [
        { key: 'home', label: 'Home', route: '/(portals)/student', iconName: 'Home' },
        { key: 'workspace', label: 'Courses', route: '/(tenant)/education/courses', iconName: 'BookOpen' },
        { key: 'operations', label: 'Results', route: '/(tenant)/education/results', iconName: 'Award' },
        notif,
        more,
      ];
    case 'EDU_PARENT':
    case 'RC_PARENT':
      return [
        { key: 'home', label: 'Home', route: '/(portals)/parent', iconName: 'Home' },
        { key: 'workspace', label: 'Schedule', route: '/(tenant)/education/timetable', iconName: 'Clock' },
        { key: 'operations', label: 'Bus GPS', route: '/(tenant)/education/transport', iconName: 'Truck' },
        notif,
        more,
      ];
    case 'EDU_ACCOUNTANT':
    case 'RC_ACCOUNTANT':
      return [
        { key: 'home', label: 'Finance', route: '/(tenant)/education/finance-portal', iconName: 'CreditCard' },
        { key: 'workspace', label: 'Fee Ledger', route: '/(tenant)/education/fees', iconName: 'FileText' },
        { key: 'operations', label: 'Students', route: '/(tenant)/education/students', iconName: 'Users' },
        notif,
        more,
      ];
    case 'RC_WARDEN':
      return [
        { key: 'home', label: 'Hostel', route: '/(tenant)/campus/hostel-dashboard', iconName: 'Building2' },
        { key: 'workspace', label: 'Roll Call', route: '/(tenant)/campus/hostel-attendance', iconName: 'CalendarCheck' },
        { key: 'operations', label: 'Gate Pass', route: '/(tenant)/campus/leave-requests', iconName: 'ShieldCheck' },
        notif,
        more,
      ];
    case 'RC_WATCHMAN':
      return [
        { key: 'home', label: 'Gate', route: '/(tenant)/gate/gate-dashboard', iconName: 'ShieldAlert' },
        { key: 'workspace', label: 'Scan QR', route: '/(tenant)/gate/qr-scanner', iconName: 'QrCode' },
        { key: 'operations', label: 'Visitors', route: '/(tenant)/gate/visitors', iconName: 'UserCheck' },
        notif,
        more,
      ];
    case 'MED_DOCTOR':
    case 'MED_CMO':
      return [
        { key: 'home', label: 'Home', route: '/(tenant)/healthcare', iconName: 'Home' },
        { key: 'workspace', label: 'Schedule', route: '/(tenant)/healthcare/appointments', iconName: 'Calendar' },
        { key: 'operations', label: 'Patients', route: '/(tenant)/healthcare/patients', iconName: 'Users' },
        notif,
        more,
      ];
    case 'MED_PATIENT':
      return [
        { key: 'home', label: 'Home', route: '/(portals)/patient', iconName: 'Home' },
        { key: 'workspace', label: 'Visits', route: '/(tenant)/healthcare/appointments', iconName: 'Calendar' },
        { key: 'operations', label: 'Rx', route: '/(tenant)/healthcare/prescriptions', iconName: 'Pill' },
        notif,
        more,
      ];
    case 'RE_AGENT':
    case 'RE_MANAGER':
      return [
        { key: 'home', label: 'Home', route: '/(tenant)/real-estate', iconName: 'Home' },
        { key: 'workspace', label: 'Properties', route: '/(tenant)/real-estate/properties', iconName: 'Building2' },
        { key: 'operations', label: 'Visits', route: '/(tenant)/real-estate/site-visits', iconName: 'Compass' },
        notif,
        more,
      ];
    case 'RE_CLIENT':
      return [
        { key: 'home', label: 'Portal', route: '/(portals)/client', iconName: 'Home' },
        { key: 'workspace', label: 'Properties', route: '/(tenant)/real-estate/properties', iconName: 'Building2' },
        { key: 'operations', label: 'Visits', route: '/(tenant)/real-estate/site-visits', iconName: 'Compass' },
        notif,
        more,
      ];
    case 'RW_CASHIER':
      return [
        { key: 'home', label: 'POS', route: '/(tenant)/retail/pos', iconName: 'CreditCard' },
        { key: 'workspace', label: 'Orders', route: '/(tenant)/retail/orders', iconName: 'Receipt' },
        { key: 'operations', label: 'Barcodes', route: '/(tenant)/retail/barcodes', iconName: 'Barcode' },
        notif,
        more,
      ];
    case 'RW_MANAGER':
      return [
        { key: 'home', label: 'Home', route: '/(tenant)/retail', iconName: 'Home' },
        { key: 'workspace', label: 'Stock', route: '/(tenant)/retail/inventory', iconName: 'Warehouse' },
        { key: 'operations', label: 'POS', route: '/(tenant)/retail/pos', iconName: 'CreditCard' },
        notif,
        more,
      ];
    case 'RW_CUSTOMER':
      return [
        { key: 'home', label: 'Portal', route: '/(portals)/customer', iconName: 'Home' },
        { key: 'workspace', label: 'Orders', route: '/(tenant)/retail/orders', iconName: 'Receipt' },
        { key: 'operations', label: 'Invoices', route: '/(tenant)/billing', iconName: 'FileText' },
        notif,
        more,
      ];
    case 'RH_CHEF':
      return [
        { key: 'home', label: 'Kitchen', route: '/(tenant)/restaurant/kds', iconName: 'Flame' },
        { key: 'workspace', label: 'Orders', route: '/(tenant)/restaurant/orders', iconName: 'ClipboardList' },
        { key: 'operations', label: 'Menu', route: '/(tenant)/restaurant/menu', iconName: 'BookOpen' },
        notif,
        more,
      ];
    case 'RH_MANAGER':
      return [
        { key: 'home', label: 'Home', route: '/(tenant)/restaurant', iconName: 'Home' },
        { key: 'workspace', label: 'Tables', route: '/(tenant)/restaurant/tables', iconName: 'UtensilsCrossed' },
        { key: 'operations', label: 'KDS', route: '/(tenant)/restaurant/kds', iconName: 'Flame' },
        notif,
        more,
      ];
    case 'RH_GUEST':
      return [
        { key: 'home', label: 'Guest', route: '/(portals)/guest', iconName: 'Home' },
        { key: 'workspace', label: 'Menu', route: '/(tenant)/restaurant/menu', iconName: 'BookOpen' },
        { key: 'operations', label: 'Bookings', route: '/(tenant)/restaurant/bookings', iconName: 'BedDouble' },
        notif,
        more,
      ];
    case 'SA_CREATIVE':
      return [
        { key: 'home', label: 'Tasks', route: '/(tenant)/agency/tasks', iconName: 'CheckSquare' },
        { key: 'workspace', label: 'Projects', route: '/(tenant)/agency/projects', iconName: 'FolderKanban' },
        { key: 'operations', label: 'Timesheet', route: '/(tenant)/agency/timesheets', iconName: 'Clock' },
        notif,
        more,
      ];
    case 'SA_CLIENT':
      return [
        { key: 'home', label: 'Portal', route: '/(portals)/client', iconName: 'Home' },
        { key: 'workspace', label: 'Projects', route: '/(tenant)/agency/projects', iconName: 'FolderKanban' },
        { key: 'operations', label: 'Invoices', route: '/(tenant)/billing', iconName: 'CreditCard' },
        notif,
        more,
      ];
    default: {
      // Industry Owners, Admins, Coordinators, Managers
      const industryWorkspaceMap: Record<IndustryType, { label: string; route: string; icon: string; opsLabel: string; opsRoute: string; opsIcon: string }> = {
        [IndustryType.EDUCATION]: {
          label: 'Academics',
          route: '/(tenant)/education',
          icon: 'GraduationCap',
          opsLabel: 'Report Cards',
          opsRoute: '/(tenant)/education/report-card-builder',
          opsIcon: 'FileSpreadsheet',
        },
        [IndustryType.RESIDENTIAL_COLLEGE]: {
          label: 'Warden',
          route: '/(tenant)/campus/hostel-dashboard',
          icon: 'Building2',
          opsLabel: 'Gate Security',
          opsRoute: '/(tenant)/gate/gate-dashboard',
          opsIcon: 'QrCode',
        },
        [IndustryType.HEALTHCARE]: {
          label: 'Clinic',
          route: '/(tenant)/healthcare',
          icon: 'Stethoscope',
          opsLabel: 'Appointments',
          opsRoute: '/(tenant)/healthcare/appointments',
          opsIcon: 'Calendar',
        },
        [IndustryType.REAL_ESTATE]: {
          label: 'Properties',
          route: '/(tenant)/real-estate/properties',
          icon: 'Building2',
          opsLabel: 'Pipeline',
          opsRoute: '/(tenant)/crm/deals',
          opsIcon: 'DollarSign',
        },
        [IndustryType.RETAIL_WHOLESALE]: {
          label: 'POS',
          route: '/(tenant)/retail/pos',
          icon: 'CreditCard',
          opsLabel: 'Inventory',
          opsRoute: '/(tenant)/retail/inventory',
          opsIcon: 'Warehouse',
        },
        [IndustryType.RESTAURANT_HOTEL]: {
          label: 'Floor',
          route: '/(tenant)/restaurant/tables',
          icon: 'UtensilsCrossed',
          opsLabel: 'KDS Live',
          opsRoute: '/(tenant)/restaurant/kds',
          opsIcon: 'Flame',
        },
        [IndustryType.SERVICE_AGENCY]: {
          label: 'Projects',
          route: '/(tenant)/agency/projects',
          icon: 'FolderKanban',
          opsLabel: 'Retainers',
          opsRoute: '/(tenant)/agency/retainers',
          opsIcon: 'Briefcase',
        },
      };

      const cfg = industryWorkspaceMap[industry];
      return [
        { key: 'home', label: 'Home', route: '/(tenant)/dashboard', iconName: 'Home' },
        { key: 'workspace', label: cfg.label, route: cfg.route, iconName: cfg.icon },
        { key: 'operations', label: cfg.opsLabel, route: cfg.opsRoute, iconName: cfg.opsIcon },
        notif,
        more,
      ];
    }
  }
}

export function isRouteAllowedForRole(pathname: string, roleId: IndustryRoleId): boolean {
  if (pathname === '/jobs' || pathname.startsWith('/(jobs)')) {
    return true;
  }
  const role = ROLE_DEFINITIONS[roleId];
  if (!role) return false;
  if (role.allRoutes) return true;
  if (roleId === 'SUPER_ADMIN') {
    return pathname.startsWith('/super-admin') || pathname.startsWith('/(super-admin)');
  }
  const normalized = pathname.replace(/\/\((tenant|portals|super-admin)\)/g, '');
  return role.allowedRoutes.some((allowed) => {
    const cleanAllowed = allowed.replace(/\/\((tenant|portals|super-admin)\)/g, '');
    return normalized === cleanAllowed || normalized.startsWith(`${cleanAllowed}/`);
  });
}
