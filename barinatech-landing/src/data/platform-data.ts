export const COMPANY_INFO = {
  name: 'BarinaTech',
  productName: 'BusinessOS',
  brandSubtitle: 'SOFTWARE • SAAS • DIGITAL SOLUTIONS',
  tagline: 'Custom Web & Mobile Applications + One Unified SaaS Platform.',
  domain: 'barinatech.online',
  websiteUrl: 'https://barinatech.online',
  email: 'contact.barinatech@gmail.com',
  supportEmail: 'contact.barinatech@gmail.com',
  phoneDisplay: '+91 63703 62109',
  phoneHref: 'tel:+916370362109',
  whatsappHref: 'https://wa.me/916370362109',
  logoPath: '/images/barinatech-logo.png',
  address: {
    line1: 'Niladri Vihar, Sector-5, Lane-3',
    line2: 'Chandrashekharpur',
    city: 'Bhubaneswar',
    state: 'Odisha',
    country: 'India',
    full: 'Niladri Vihar, Sector-5, Lane-3, Chandrashekharpur, Bhubaneswar, Odisha',
  },
} as const;

export const TECH_STACK_MARQUEE = [
  'Next.js 15 App Router',
  'React 19',
  'React Native + Expo SDK 58',
  'TypeScript 5.7',
  'Node.js + Express',
  'MongoDB Tenant Isolation',
  'Redis Distributed Cache',
  'RabbitMQ Transactional Outbox',
  'Socket.IO Real-Time',
  'Tailwind CSS',
  'Zod Shared Contracts',
  'White-Label Custom Domains',
];

export interface CoreServicePillar {
  id: 'web-apps' | 'mobile-apps' | 'unified-saas';
  badge: string;
  title: string;
  subtitle: string;
  description: string;
  gradient: string;
  deliverables: string[];
  techStack: string[];
  highlightMetric: { label: string; value: string };
}

export const CORE_SERVICES: CoreServicePillar[] = [
  {
    id: 'web-apps',
    badge: 'Website & Web Applications',
    title: 'Enterprise Web Applications & High-Converting Websites',
    subtitle: 'Full-Stack Next.js 15, React 19 & Node.js Cloud Engineering',
    description:
      'From crisp corporate websites and admissions portals to 124-route multi-tenant web ERPs, BarinaTech builds fast, SEO-ready, role-secured web applications backed by MongoDB, Redis, and real-time Socket.IO.',
    gradient: 'from-[#0088FF] to-[#2255EE]',
    deliverables: [
      'Custom SaaS Dashboards & Admin Control Planes',
      'White-Label Multi-Domain Portals (CNAME/TXT Verified)',
      'WYSIWYG Report Card & Document Builders',
      'Online Admissions, Payments & Fee Reconciliation Portals',
      'Corporate Websites, Landing Experiences & SEO Architecture',
    ],
    techStack: ['Next.js 15', 'React 19', 'TypeScript', 'Tailwind CSS', 'Express + MongoDB'],
    highlightMetric: { label: 'Audited Web Routes', value: '124+ Pages' },
  },
  {
    id: 'mobile-apps',
    badge: 'Mobile Applications',
    title: 'Native-Grade iOS & Android Mobile Apps',
    subtitle: 'React Native + Expo SDK 58 Cross-Platform Engineering',
    description:
      'Built for principals, wardens, doctors, POS cashiers, teachers, parents, and field teams—delivering 60fps Reanimated interfaces, FlashList performance, live GPS tracking, QR scanning, and instant push alerts.',
    gradient: 'from-[#2255EE] to-[#6D28D9]',
    deliverables: [
      '7 Role-Dedicated Mobile Portals (Teacher, Parent, Student, Patient, Guest)',
      'Live School Bus GPS Telemetry & Parent ETA Alerts',
      'QR Gate Pass Scanning & Hostel Night Roll Call',
      'Mobile POS Checkout, Barcode Lookup & Kitchen KDS',
      'Biometric Staff Self-Service, Payslips & Leave Approvals',
    ],
    techStack: ['React Native 0.88', 'Expo SDK 58', 'Expo Router', 'Reanimated 4', 'FlashList'],
    highlightMetric: { label: 'Mobile Source Modules', value: '178 Files • 105 Routes' },
  },
  {
    id: 'unified-saas',
    badge: 'One Unified SaaS Platform',
    title: 'BusinessOS — One Unified SaaS Platform for Every Vertical',
    subtitle: 'Web + Mobile + Super Admin + White-Label Cloud',
    description:
      'Instead of stitching disconnected tools together, launch your organization—or your own white-labeled SaaS brand—on BusinessOS: one unified platform uniting 7+1 industries, 34 RBAC roles, and no-code workflow automation.',
    gradient: 'from-[#0088FF] via-[#2255EE] to-[#6D28D9]',
    deliverables: [
      '7 Pre-Built Industries + Custom Industry Blueprint Builder',
      'PagarBook HRMS, Biometric Attendance & Payroll Studio',
      'Cryptographic Multi-Tenant Isolation & RBAC Matrix',
      '14 No-Code Custom Field Types & 8 Automated Workflow Triggers',
      'Super Admin Cockpit with Feature Flags, Quotas & Settlements',
    ],
    techStack: ['Multi-Tenant SaaS', 'RabbitMQ Outbox', 'Redis Cache', 'Socket.IO', 'Zod Contracts'],
    highlightMetric: { label: 'Platform Scale', value: '7 Verticals • 34 Roles' },
  },
];

export interface DeliveryStep {
  step: string;
  title: string;
  duration: string;
  description: string;
}

export const PROCESS_STEPS: DeliveryStep[] = [
  {
    step: '01',
    title: 'Discovery & Architecture Blueprint',
    duration: 'Week 1',
    description:
      'We audit your operational workflows, RBAC roles, branches, and custom-domain requirements to map out exact web, mobile, and SaaS modules.',
  },
  {
    step: '02',
    title: 'UI/UX Prototyping & Shared Contracts',
    duration: 'Week 2',
    description:
      'Interactive Figma/UI flows paired with strict TypeScript + Zod shared schemas so web and mobile stay synchronized from day one.',
  },
  {
    step: '03',
    title: 'Agile Engineering & Real-Time Integration',
    duration: 'Weeks 3–5',
    description:
      'Full-stack sprints connecting Next.js 15, Expo SDK 58 mobile apps, MongoDB tenant isolation, Redis caching, and Socket.IO live events.',
  },
  {
    step: '04',
    title: 'QA Verification, Launch & Ongoing SLA',
    duration: 'Launch & Beyond',
    description:
      'Automated verification scripts, custom-domain SSL provisioning on barinatech.online or your brand domain, staff training, and continuous support.',
  },
];

export const ABOUT_VALUES = [
  {
    title: 'Engineering Rigor First',
    description:
      'Every module is backed by strict TypeScript contracts, Zod schema validation, and cryptographic tenant isolation—never fragile shortcuts.',
  },
  {
    title: 'Unified Web + Mobile DNA',
    description:
      'We build web applications and native-grade Expo mobile apps from shared business logic so teams work seamlessly across desktop and pocket.',
  },
  {
    title: 'Built in Bhubaneswar for Global Scale',
    description:
      'Headquartered in Chandrashekharpur, Bhubaneswar, Odisha, our engineering studio partners with schools, colleges, clinics, and enterprises across India and beyond.',
  },
];

export interface BlogPost {
  slug: string;
  category: 'SaaS Architecture' | 'Web & Mobile' | 'EdTech & Campus' | 'Design & UX';
  title: string;
  excerpt: string;
  readTime: string;
  publishedAt: string;
  author: string;
  authorRole: string;
  highlights: string[];
  sections: { heading: string; body: string }[];
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'software-website-mobile-app-development-bhubaneswar-odisha',
    category: 'Web & Mobile',
    title: 'Website, Mobile App & School/College ERP Development in Bhubaneswar, Odisha — The BarinaTech Guide',
    excerpt:
      'How schools, residential colleges, clinics, retailers, and growing businesses across Bhubaneswar and Odisha launch custom web portals, iOS/Android apps, and BusinessOS Unified SaaS.',
    readTime: '5 min read',
    publishedAt: 'December 2026',
    author: 'BarinaTech Solutions Desk',
    authorRole: 'Chandrashekharpur, Bhubaneswar, Odisha',
    highlights: [
      'Local engineering support in Niladri Vihar, Chandrashekharpur, Bhubaneswar',
      'Custom Next.js websites + Expo SDK 58 Android & iOS mobile apps',
      'Turnkey School ERP, Residential Hostel QR Gate Pass & PagarBook Payroll',
    ],
    sections: [
      {
        heading: 'One Software Partner in Bhubaneswar for Web, Mobile & SaaS',
        body: 'Businesses and institutions in Odisha often struggle when hiring one freelancer for a website, another agency for an Android app, and buying separate software for attendance, payroll, or fee billing. BarinaTech delivers all three from a single engineering team in Chandrashekharpur, Bhubaneswar.',
      },
      {
        heading: 'Built for Schools, Residential Colleges, Healthcare, Real Estate & Retail',
        body: 'With BusinessOS, organizations in Bhubaneswar, Cuttack, Puri, Rourkela, and across India can deploy immediately with live bus GPS, QR hostel gate passes, WYSIWYG report card builders, POS billing, clinic OPD queues, and custom-domain white-labeling.',
      },
    ],
  },
  {
    slug: 'cryptographic-tenant-isolation-businessos',
    category: 'SaaS Architecture',
    title: 'How BarinaTech Enforces Zero-Leak Multi-Tenant Isolation in MongoDB & Express',
    excerpt:
      'Why trusting client-sent tenant IDs is a fatal SaaS flaw—and how our JWT membership resolver + Mongoose query plugin secures 7 industry verticals on one codebase.',
    readTime: '6 min read',
    publishedAt: 'December 2026',
    author: 'BarinaTech Engineering',
    authorRole: 'Core Platform Architecture • Bhubaneswar',
    highlights: [
      'Cryptographic JWT tenantId & branchId resolution',
      'Automatic Mongoose query scoping across 24 models',
      'Dynamic CORS validation for verified custom domains',
    ],
    sections: [
      {
        heading: 'Never Trust Client-Supplied Tenant Headers Alone',
        body: 'In multi-tenant SaaS systems, allowing an API route to read a tenantId straight from query params or request bodies without cryptographic verification risks cross-tenant exposure. In BusinessOS, every protected route resolves active memberships directly from signed JWT tokens and verified TenantMembership records.',
      },
      {
        heading: 'Transactional Outbox + RabbitMQ Reliability',
        body: 'When a tenant generates fee invoices, staff invitations, or gate-pass notifications, BusinessOS writes the event atomically to MongoDB outbox collections before draining to RabbitMQ topic exchanges—eliminating dual-write inconsistencies.',
      },
    ],
  },
  {
    slug: 'nextjs-15-and-expo-sdk-58-shared-contracts',
    category: 'Web & Mobile',
    title: 'Shipping 124 Web Pages & 178 Mobile Source Files from One Shared TypeScript Core',
    excerpt:
      'Inside BarinaTech’s monorepo strategy uniting Next.js 15 App Router, React Native Expo SDK 58, and packages/shared Zod entitlements.',
    readTime: '5 min read',
    publishedAt: 'December 2026',
    author: 'BarinaTech Mobile & Web Studio',
    authorRole: 'Full-Stack Systems Team',
    highlights: [
      '14 shared packages/shared modules consumed by Web, Mobile & Backend',
      '105 verified Expo Router screens with zero web/HTML imports',
      'Shared RBAC & subscription entitlement resolvers',
    ],
    sections: [
      {
        heading: 'Why Shared Contracts Eliminate Drift',
        body: 'Most agencies build a web portal first and rewrite validation, role rules, and pricing quotas months later for mobile. At BarinaTech, packages/shared holds all enums, Zod schemas, timetable/exam engines, PagarBook types, and entitlement guards in one versioned contract.',
      },
      {
        heading: '60fps Mobile Workflows for Real Field Operations',
        body: 'From FlashList student directories and live bus GPS telemetry to POS barcode checkout and Kitchen Display timers, Expo SDK 58 + Reanimated delivers smooth native interactions while staying synchronized with web dashboards.',
      },
    ],
  },
  {
    slug: 'residential-college-qr-gate-pass-and-warden-command',
    category: 'EdTech & Campus',
    title: 'Replacing 6 Campus Tools with Residential Warden Command, QR Gate Passes & Report Card Studio',
    excerpt:
      'How schools and residential colleges unify hostel night roll calls, mess management, PagarBook payroll, and WYSIWYG QR report cards inside BusinessOS.',
    readTime: '7 min read',
    publishedAt: 'November 2026',
    author: 'BarinaTech Product Team',
    authorRole: 'Institutional ERP Practice • Odisha',
    highlights: [
      'QR-verified student out-pass & gate security check-in',
      'Room seating planner & WYSIWYG Report Card Builder',
      'Multi-child Parent Portal with live bus GPS',
    ],
    sections: [
      {
        heading: 'Built for Real Residential Campus Operations',
        body: 'Residential colleges require far more than basic attendance. Chief wardens need room-by-room night roll calls, maintenance incident tracking, mess dining schedules, and instant parent alerts whenever a scholar exits through campus security.',
      },
      {
        heading: 'Assessment & Bursar Finance Under One Roof',
        body: 'By pairing our visual Exam Room Seating Planner and WYSIWYG Report Card Builder with Bursar fee ledgers and PagarBook staff payroll, institutions eliminate spreadsheet reconciliation completely.',
      },
    ],
  },
  {
    slug: 'liquid-glass-bento-ui-for-enterprise-saas',
    category: 'Design & UX',
    title: 'Designing High-Trust Enterprise SaaS: Bento Grids, Kinetic Motion & Smooth Navigation',
    excerpt:
      'How BarinaTech designs software interfaces that turn complex 34-role ERPs into intuitive, fast, and delightful daily workspaces.',
    readTime: '4 min read',
    publishedAt: 'November 2026',
    author: 'BarinaTech Design Studio',
    authorRole: 'UI/UX Engineering',
    highlights: [
      'Asymmetric Bento grids for rapid executive scanning',
      'Lenis smooth scrolling + accessible reduced-motion physics',
      'White-label branding studios with WCAG contrast checks',
    ],
    sections: [
      {
        heading: 'Clarity Over Visual Clutter',
        body: 'Enterprise software often fails because screens bury critical actions under dense tables. Using modular Bento layouts, interactive live console previews, and role-filtered navigation, users only see the exact workflows their role requires.',
      },
    ],
  },
];

export interface AuditedStat {
  label: string;
  value: number;
  suffix: string;
  detail: string;
}

export const AUDITED_STATS: AuditedStat[] = [
  {
    label: 'Web Application Routes',
    value: 124,
    suffix: '+',
    detail: 'Next.js 15 App Router pages across tenant, public & super-admin suites',
  },
  {
    label: 'Native Mobile Files',
    value: 178,
    suffix: '',
    detail: 'React Native + Expo SDK 58 screens & components for iOS & Android',
  },
  {
    label: 'Industry RBAC Roles',
    value: 34,
    suffix: '',
    detail: '33 granular vertical roles plus isolated Super Admin Control Plane',
  },
  {
    label: 'No-Code Field Types',
    value: 14,
    suffix: '',
    detail: 'Dynamic schema customizer & 8-trigger workflow automation engine',
  },
];

export interface IndustryVertical {
  id: string;
  code: string;
  name: string;
  badge: string;
  accentColor: string;
  tagline: string;
  description: string;
  sampleTenant: string;
  samplePlan: string;
  modules: string[];
  roles: string[];
  liveMetrics: { label: string; value: string; delta: string }[];
}

export const INDUSTRY_VERTICALS: IndustryVertical[] = [
  {
    id: 'EDUCATION',
    code: 'EDU',
    name: 'School Management',
    badge: 'School OS',
    accentColor: '#2255EE',
    tagline: 'K-12 Classes, Attendance, Transport GPS, LMS, Fees & Report Cards',
    description:
      'Complete institutional suite spanning Admissions CRM, Student SIS, Teacher & Class-Teacher Workspaces, Biometric Attendance, Question Bank & Examinations, WYSIWYG Report Card Builder, Library, and Bursar Ledgers.',
    sampleTenant: 'Beacon Academy & Institute',
    samplePlan: 'Enterprise School Plan',
    modules: [
      'Students SIS & Multi-Campus Directory',
      'WYSIWYG Report Card & Seating Planner',
      'Timetable & Automated Substitute Engine',
      'Bursar Fee Ledgers & PagarBook Payroll',
      'Live GPS Bus Tracking & Parent Portal',
      'Learning Management System (LMS)',
    ],
    roles: ['Principal / Owner', 'Class Teacher', 'Subject Teacher', 'Accountant', 'Parent', 'Student'],
    liveMetrics: [
      { label: 'Active Scholars', value: '1,480', delta: '+98.4% attendance' },
      { label: 'Fee Collection', value: '₹42.8L', delta: '94.2% on-time' },
      { label: 'Exam Scripts Graded', value: '4,120', delta: 'QR Report Cards ready' },
    ],
  },
  {
    id: 'RESIDENTIAL_COLLEGE',
    code: 'RC',
    name: 'Residential College ERP',
    badge: 'Campus & Hostel OS',
    accentColor: '#0F766E',
    tagline: 'Hostels, Warden Roll Call, QR Gate Passes, Mess & 500+ College Scholars',
    description:
      'Purpose-built for residential campuses and coaching academies: manages multi-block hostel bed allocations, night roll calls, QR-verified gate passes, mess dining menus, welfare incidents, and college admissions wizards.',
    sampleTenant: 'Nalanda Residential College & Campus',
    samplePlan: 'Institutional Residential Suite',
    modules: [
      'Warden Command Center & Night Roll Call',
      'QR Gate Pass & Campus Security Log',
      'Hostel Bed Allocation & Maintenance',
      'Mess & Dining Inventory Scheduling',
      'College Admissions Selection Wizard',
      'Welfare Incidents & Emergency Escalation',
    ],
    roles: ['Campus Director', 'Chief Warden', 'Gate Security', 'Mess Manager', 'Scholar', 'Parent'],
    liveMetrics: [
      { label: 'Hostel Occupancy', value: '512 / 540', delta: '94.8% capacity' },
      { label: 'Active Gate Passes', value: '38', delta: 'QR verified live' },
      { label: 'Roll Call Verified', value: '100%', delta: 'Synced at 21:00' },
    ],
  },
  {
    id: 'HEALTHCARE',
    code: 'MED',
    name: 'Healthcare & Clinics',
    badge: 'Clinic OS',
    accentColor: '#0088FF',
    tagline: 'Patients, Appointments, Doctors, Prescriptions & Medical Billing',
    description:
      'Streamlines multi-specialty polyclinics with patient vitals & allergy profiles, live doctor check-in queues, structured clinical consultations, digital prescriptions, medical records, and co-pay billing.',
    sampleTenant: 'CareWell Polyclinic Group',
    samplePlan: 'Growth Healthcare Plan',
    modules: [
      'Patient Registry, Vitals & Allergies',
      'Doctor Schedules & Queue Check-In',
      'Clinical Consultation Workspaces',
      'Digital Rx & Refill Requests',
      'Encrypted Medical Records Vault',
      'Medical Billing & Patient Portal',
    ],
    roles: ['Medical Director', 'Doctor', 'Nurse / Reception', 'Billing Officer', 'Patient'],
    liveMetrics: [
      { label: 'OPD Queue Today', value: '126', delta: 'Avg wait 11m' },
      { label: 'Digital Prescriptions', value: '94', delta: 'Zero paper lag' },
      { label: 'Lab & Billing Sync', value: '100%', delta: 'Compliant audit' },
    ],
  },
  {
    id: 'REAL_ESTATE',
    code: 'RE',
    name: 'Real Estate & Brokerage',
    badge: 'Realty OS',
    accentColor: '#059669',
    tagline: 'Properties, Site Visits, Pipelines, Brokers & Commission Splits',
    description:
      'End-to-end property portfolio management with lead-to-deal pipelines, scheduled site visits, broker network management, automated closing split calculators, and 12-month rental lease renewals.',
    sampleTenant: 'Apex Real Estate Partners',
    samplePlan: 'Growth Realty Plan',
    modules: [
      'Property Portfolio & Unit Specs',
      'Buyer/Seller CRM & Deal Kanban',
      'Site Visit Scheduling & Follow-ups',
      'Interactive Commission Split Ledger',
      'Rental Management & 1-Tap Renewals',
      'Client Tour & Lease Portal',
    ],
    roles: ['Managing Broker', 'Sales Agent', 'Property Manager', 'Finance Lead', 'Client'],
    liveMetrics: [
      { label: 'Active Inventory', value: '184 Units', delta: '24 site visits today' },
      { label: 'Pipeline Forecast', value: '₹14.6Cr', delta: '+18% QoQ' },
      { label: 'Lease Renewals', value: '96%', delta: 'Auto-invoiced' },
    ],
  },
  {
    id: 'RETAIL_WHOLESALE',
    code: 'RW',
    name: 'Retail & Wholesale',
    badge: 'Commerce OS',
    accentColor: '#2563EB',
    tagline: 'POS Terminal, Barcodes, Multi-Warehouse Inventory & Reorders',
    description:
      'High-speed touch POS terminal with barcode lookup, multi-warehouse stock transfers, supplier purchase orders, returns handling, low-stock reorder automation, and customer loyalty portal.',
    sampleTenant: 'Nexus Retail & Wholesale Corp',
    samplePlan: 'Growth Commerce Plan',
    modules: [
      'Touch POS Terminal & Thermal Receipts',
      'Barcode Generator & Scan Lookup',
      'Multi-Warehouse Stock Transfers',
      'Low-Stock Alerts & 1-Tap Reorder PO',
      'Supplier Ledger & Returns Workflow',
      'Customer Order & Loyalty Portal',
    ],
    roles: ['Store Owner', 'Cashier / POS', 'Warehouse Lead', 'Procurement', 'Customer'],
    liveMetrics: [
      { label: 'POS Throughput', value: '412 Bills', delta: 'Cash / Card / UPI' },
      { label: 'SKU Catalog', value: '3,840', delta: '5 warehouses synced' },
      { label: 'Low-Stock POs', value: '7 Auto', delta: 'Dispatched' },
    ],
  },
  {
    id: 'RESTAURANT_HOTEL',
    code: 'RH',
    name: 'Restaurant & Hotel',
    badge: 'Hospitality OS',
    accentColor: '#D97706',
    tagline: 'Table Zones, Live Kitchen KDS, Rooms, Bookings & Digital Guest Key',
    description:
      'Unifies dining floors and hotel rooms with zone-filtered tables, 86 menu toggles, live Kitchen Display System (1-second elapsed timers & bump controls), room reservations, folio settlement, and NFC guest portal.',
    sampleTenant: 'Grand View Hotel & Bistro',
    samplePlan: 'Growth Hospitality Plan',
    modules: [
      'Floor Zones & Table Status Matrix',
      'Live Kitchen Display System (KDS)',
      'Dynamic Menu & 86 Availability',
      'Reservations & Front Office Desk',
      'Room Inventory & Folio Settlement',
      'Guest Digital Key & Room Service',
    ],
    roles: ['General Manager', 'Head Chef (KDS)', 'Server / Steward', 'Front Desk', 'Guest'],
    liveMetrics: [
      { label: 'KDS Avg Ticket', value: '09m 42s', delta: 'Zero delayed orders' },
      { label: 'Table Turnover', value: '88%', delta: '32 covers active' },
      { label: 'Suite Occupancy', value: '44 / 48', delta: 'Digital keys issued' },
    ],
  },
  {
    id: 'SERVICE_AGENCY',
    code: 'SA',
    name: 'Digital & Service Agency',
    badge: 'Agency OS',
    accentColor: '#6D28D9',
    tagline: 'Client Retainers, Milestones, Projects, Stopwatches & Invoices',
    description:
      'Keeps creative, software, and consulting teams profitable with retainer burn meters, project sprint boards, task dependencies, live billable stopwatch timesheets, manager approvals, and client sign-off portals.',
    sampleTenant: 'Hyperion Digital Agency',
    samplePlan: 'Growth Agency Plan',
    modules: [
      'Client Accounts & Retainer Burn Bars',
      'Project Delivery & Task Kanban',
      'Live Billable Stopwatch Timesheets',
      'Manager Timesheet Approval Inbox',
      'Automated Milestone Invoicing',
      'Client Sprint Sign-Off Portal',
    ],
    roles: ['Agency Partner', 'Project Manager', 'Consultant / Dev', 'Billing Admin', 'Client'],
    liveMetrics: [
      { label: 'Billable Utilization', value: '86.4%', delta: '+6.2% this sprint' },
      { label: 'Active Retainers', value: '19 Clients', delta: 'Real-time burn' },
      { label: 'Pending Sign-Offs', value: '4', delta: 'Client portal live' },
    ],
  },
];

export interface FlagshipEngine {
  id: string;
  eyebrow: string;
  title: string;
  summary: string;
  highlights: string[];
  span: 'wide' | 'normal';
  accent: string;
}

export const FLAGSHIP_ENGINES: FlagshipEngine[] = [
  {
    id: 'pagarbook',
    eyebrow: 'HRMS & Payroll Engine',
    title: 'PagarBook-Grade Staff Attendance, ESS & Payroll Studio',
    summary:
      'Unifies biometric device logs, shift & overtime rules, employee self-service (/my-hr), leave approvals, and automated monthly payroll runs with downloadable payslips.',
    highlights: ['Biometric & shift sync', 'Automated payslip PDFs', 'Employee self-service portal'],
    span: 'wide',
    accent: '#2255EE',
  },
  {
    id: 'examinations',
    eyebrow: 'Academic Assessment Suite',
    title: 'Examinations, Room Seating Planner & WYSIWYG Report Card Builder',
    summary:
      'Design exam room seating layouts with automated anti-cheating roll allocation, print seating slips, capture theory/practical marks, and publish QR-verified report cards.',
    highlights: ['A4/Letter/Legal templates', '9 color presets & crest upload', 'Visual bench seating designer'],
    span: 'normal',
    accent: '#0088FF',
  },
  {
    id: 'timetable',
    eyebrow: 'Scheduling Intelligence',
    title: 'Excel-Grade Timetable Matrix & Automated Substitute Engine',
    summary:
      'Construct conflict-free multi-batch timetables, assign instant substitute teachers when staff are on leave, and trigger automated period reminders.',
    highlights: ['Drag/grid period editor', '1-click substitute matching', 'Teacher personal schedule'],
    span: 'normal',
    accent: '#6D28D9',
  },
  {
    id: 'finance',
    eyebrow: 'Bursar & Accounting',
    title: 'Institutional Finance Command, Fee Ledgers & Shift Reconciliation',
    summary:
      'Track student/client receivables, defaulter alerts, vendor payables, multi-mode fee collection, and daily cashier shift reconciliation in real time.',
    highlights: ['Instant receipt generation', 'Defaulter aging queues', 'Payables & expense ledger'],
    span: 'normal',
    accent: '#059669',
  },
  {
    id: 'warden',
    eyebrow: 'Campus Security & Hostels',
    title: 'Residential Warden Command, Night Roll Call & QR Gate Passes',
    summary:
      'Digital warden ops covering hostel bed allocation, inspection tickets, welfare incident logs, mess schedules, and QR-verified student out-pass gates.',
    highlights: ['QR gate security verification', 'Hostel asset & complaint tracker', 'Emergency welfare escalation'],
    span: 'normal',
    accent: '#0F766E',
  },
  {
    id: 'whitelabel',
    eyebrow: 'Super Admin & White-Label',
    title: 'Custom Domain Studio, No-Code Schema Builder & SaaS Control Plane',
    summary:
      'Launch tenants on their own custom domains with dynamic CORS verification, 14 custom field types, 8 workflow triggers, live ARR/MRR telemetry, and feature flags.',
    highlights: ['Verified CNAME/TXT custom domains', '14 custom field types', '19+ Super Admin cockpit tools'],
    span: 'wide',
    accent: '#6D28D9',
  },
];

export interface RolePortal {
  id: string;
  name: string;
  route: string;
  roles: string[];
  headline: string;
  capabilities: string[];
}

export const ROLE_PORTALS: RolePortal[] = [
  {
    id: 'teacher',
    name: 'Teacher & Class Teacher',
    route: '/teacher-portal',
    roles: ['EDU_TEACHER', 'EDU_CLASS_TEACHER'],
    headline: 'Classroom seating maps, fast P/A/L/E roll call, homework publishing & AI co-pilot.',
    capabilities: [
      'Student 360° academic & health cards',
      'Lesson plans & assignment grading',
      'Duty roster, timetable & leave requests',
    ],
  },
  {
    id: 'parent',
    name: 'Multi-Child Parent Portal',
    route: '/parent-portal',
    roles: ['EDU_PARENT'],
    headline: 'Switch between siblings in one tap, track live school bus GPS & pay fee invoices.',
    capabilities: [
      'Live bus route GPS & arrival ETA',
      'Instant fee receipts & due reminders',
      'Absence notice submission & circulars',
    ],
  },
  {
    id: 'student',
    name: 'Student Learning Portal',
    route: '/student-portal',
    roles: ['EDU_STUDENT'],
    headline: 'Personal class schedule, assignment uploads, timed CBT exams & verified results.',
    capabilities: [
      'Document & homework submission vault',
      'Timed Computer-Based Test (CBT) engine',
      'QR-verified digital report card access',
    ],
  },
  {
    id: 'warden',
    name: 'Warden & Gate Security',
    route: '/warden-portal',
    roles: ['RC_WARDEN', 'RC_SECURITY'],
    headline: 'Complete residential command for hostel attendance, inspections & QR gate passes.',
    capabilities: [
      'Room-by-room night roll call',
      'QR pass scan at campus exit/entry gates',
      'Maintenance & student welfare logs',
    ],
  },
  {
    id: 'patient',
    name: 'Patient Health Portal',
    route: '/portal',
    roles: ['MED_PATIENT'],
    headline: 'Access MRN records, vitals history, active prescriptions & online co-pay settlement.',
    capabilities: [
      'Visit history & doctor consultation notes',
      '1-tap prescription refill requests',
      'Transparent itemized medical billing',
    ],
  },
  {
    id: 'client',
    name: 'Client & Hospitality Portals',
    route: '/portal',
    roles: ['RE_CLIENT', 'SA_CLIENT', 'RW_CUSTOMER', 'RH_GUEST'],
    headline: 'Adaptive external portals for agency sign-offs, property tours, retail orders & hotel keys.',
    capabilities: [
      'Agency sprint approvals & retainer invoices',
      'Real estate site-visit schedules & leases',
      'Hotel NFC digital key & room service folio',
    ],
  },
];

export const ARCHITECTURE_PILLARS = [
  {
    title: 'Cryptographic Tenant Isolation',
    tag: 'Zero Cross-Tenant Leaks',
    description:
      'Every request resolves tenantId from verified JWT memberships—never trusting client parameters—enforced automatically by our Mongoose tenant query plugin.',
    stack: ['JWT + RBAC Guards', 'Mongoose Query Plugin', 'Branch-Scoped Context'],
  },
  {
    title: 'Transactional Outbox & RabbitMQ',
    tag: 'Guaranteed Delivery',
    description:
      'Invoices, invitations, and notifications commit atomically to MongoDB outbox collections and drain via RabbitMQ topic exchanges with zero dual-write inconsistency.',
    stack: ['MongoDB Outbox', 'RabbitMQ amqplib', 'Background Workers'],
  },
  {
    title: 'Redis Cache & Socket.IO Live Rooms',
    tag: 'Sub-Second Sync',
    description:
      'Tenant-namespaced Redis caching accelerates heavy dashboards while authenticated Socket.IO tenant rooms stream KDS tickets, roll calls, and approvals live.',
    stack: ['ioredis Namespacing', 'Socket.IO 4.8', 'Distributed Locks'],
  },
  {
    title: 'Cross-Platform Web + Expo Mobile',
    tag: 'Single Shared Contract',
    description:
      'Shared Zod schemas and TypeScript entitlements power both the 124-route Next.js 15 web suite and the 178-file React Native Expo SDK 58 mobile apps.',
    stack: ['Next.js 15 + React 19', 'Expo SDK 58', 'packages/shared Zod'],
  },
];

export interface PricingTier {
  id: string;
  code: string;
  name: string;
  tagline: string;
  priceMonthly: number;
  priceAnnual: number;
  popular?: boolean;
  quotas: string[];
  features: string[];
}

export const PRICING_TIERS: PricingTier[] = [
  {
    id: 'plan-starter',
    code: 'STARTER',
    name: 'Starter Plan',
    tagline: 'Core operations, attendance, student/customer records & essential billing.',
    priceMonthly: 49,
    priceAnnual: 490,
    quotas: ['Up to 15 Staff Users', '250 Active Records', '1 Branch / Campus', '2 GB Vault Storage'],
    features: [
      'Core industry workspace & CRM',
      'Attendance & PagarBook Payroll basics',
      '3 Custom Brand Fields',
      'Standard Web & Mobile access',
    ],
  },
  {
    id: 'plan-growth',
    code: 'GROWTH',
    name: 'Growth Plan',
    tagline: 'Custom domain support, hostel/mess & operational suites, multi-campus scaling.',
    priceMonthly: 149,
    priceAnnual: 1490,
    popular: true,
    quotas: ['Up to 100 Staff Users', '2,500 Active Records', '5 Branches / Campuses', '20 GB Vault Storage'],
    features: [
      'Custom Domain (CNAME/TXT verified)',
      'Full Hostel, Warden, KDS & POS suites',
      '10 Custom Brand Fields & Advanced Analytics',
      'Dedicated Teacher, Parent, Student & Client Portals',
    ],
  },
  {
    id: 'plan-enterprise',
    code: 'ENTERPRISE',
    name: 'Enterprise White-Label',
    tagline: 'Unrestricted modules, full white-label badge removal, custom domains & API.',
    priceMonthly: 399,
    priceAnnual: 3990,
    quotas: ['Unlimited Staff Users', 'Unlimited Records', 'Up to 500 Branches', '200 GB Vault Storage'],
    features: [
      'All 124+ modules unlocked (`*`)',
      '100% White-Label + Login Studio Customization',
      'Full API, Webhooks & Outbox Event Streams',
      'Priority Onboarding from BarinaTech Bhubaneswar Team',
    ],
  },
];
