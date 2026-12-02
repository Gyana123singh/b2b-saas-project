import {
  CustomFieldType,
  IApprovalRequest,
  ICustomField,
  INotificationItem,
  IndustryType,
  SubscriptionPlanTier,
  UserRole,
  WorkflowActionType,
  WorkflowTriggerType,
} from '@/types/domain';

export interface ILeadItem {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  status: 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'PROPOSAL' | 'NEGOTIATION' | 'WON' | 'LOST';
  source: 'Website' | 'Referral' | 'Partner' | 'Outbound' | 'Social';
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  value: number;
  owner: string;
  notes: string[];
  createdAt: string;
}

export interface IDealItem {
  id: string;
  title: string;
  company: string;
  amount: number;
  stage: 'DISCOVERY' | 'QUALIFIED' | 'PROPOSAL' | 'NEGOTIATION' | 'WON' | 'LOST';
  probability: number;
  closeDate: string;
  owner: string;
}

export interface IContactItem {
  id: string;
  name: string;
  company: string;
  title: string;
  email: string;
  phone: string;
  stage: 'LEAD' | 'CUSTOMER' | 'CHAMPION' | 'PARTNER';
  notes: string[];
}

export interface ICompanyItem {
  id: string;
  name: string;
  domain: string;
  industry: string;
  tier: 'ENTERPRISE' | 'MID_MARKET' | 'GROWTH';
  employees: string;
  arrValue: number;
  location: string;
}

export interface IActivityItem {
  id: string;
  type: 'CALL' | 'MEETING' | 'EMAIL' | 'NOTE' | 'STATUS_CHANGE';
  subject: string;
  entity: string;
  actor: string;
  timestamp: string;
  bucket: 'TODAY' | 'YESTERDAY' | 'THIS_WEEK';
  summary: string;
}

export interface IEmployeeItem {
  id: string;
  employeeCode?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  role: UserRole;
  previewRoleId?: string;
  staffCategory?: string;
  department: string;
  title: string;
  branchName: string;
  subjectsCsv?: string;
  hostelBuilding?: string;
  basicPay?: number;
  passwordDigest?: string;
  mustChangePassword?: boolean;
  welcomeMailSent?: boolean;
  lastMailSentAt?: string;
  createdBy?: string;
  status: 'ACTIVE' | 'INVITED' | 'ON_LEAVE' | 'LOCKED' | 'SUSPENDED';
  attendanceRate: number;
}

export interface IStaffMailItem {
  id: string;
  employeeId: string;
  recipientEmail: string;
  recipientName: string;
  subject: string;
  bodyText: string;
  sentBy: string;
  sentAt: string;
}

export interface ICalendarEventItem {
  id: string;
  title: string;
  type: 'MEETING' | 'CALL' | 'VISIT' | 'DEADLINE' | 'SYNC';
  date: string;
  time: string;
  location: string;
  notes?: string;
}

export interface IWorkflowItem {
  id: string;
  name: string;
  trigger: WorkflowTriggerType;
  condition: string;
  action: WorkflowActionType;
  enabled: boolean;
  executions: number;
  lastRun: string;
}

export interface IBillingInvoiceItem {
  id: string;
  invoiceNo: string;
  client: string;
  amount: number;
  taxPct: number;
  dueDate: string;
  status: 'PAID' | 'PENDING' | 'OVERDUE';
}

export interface IDocumentItem {
  id: string;
  title: string;
  category: 'Contract' | 'Proposal' | 'Compliance' | 'Policy' | 'Academic';
  entity: string;
  size: string;
  status: 'EXECUTED' | 'AWAITING_SIGNATURE' | 'DRAFT';
  updatedAt: string;
  localUri?: string;
}

export const INITIAL_NOTIFICATIONS: INotificationItem[] = [
  {
    id: 'n-1',
    title: 'Term Reviews & Alerts Ready',
    body: 'Parent messages and notifications await review.',
    category: 'OPERATIONS',
    timestamp: '4m ago',
    isRead: false,
    targetRoute: '/(tenant)/notifications',
    industry: 'ALL',
  },
  {
    id: 'n-2',
    title: 'Term 2 Report Card Snapshot Ready',
    body: 'Grade 10 Section A marks verified (38/38 complete). Ready to publish.',
    category: 'OPERATIONS',
    timestamp: '22m ago',
    isRead: false,
    targetRoute: '/(tenant)/education/report-card-builder',
    industry: IndustryType.EDUCATION,
  },
  {
    id: 'n-3',
    title: 'Low Stock Threshold Triggered',
    body: '3 SKUs dropped below minimum safety stock at Metro Store #01.',
    category: 'ALERT',
    timestamp: '1h ago',
    isRead: false,
    targetRoute: '/(tenant)/retail/low-stock',
    industry: IndustryType.RETAIL_WHOLESALE,
  },
  {
    id: 'n-4',
    title: 'Enterprise Invoice Settled',
    body: 'Payment of $14,200 received via Stripe ACH.',
    category: 'FINANCE',
    timestamp: '3h ago',
    isRead: true,
    targetRoute: '/(tenant)/billing',
    industry: 'ALL',
  },
  {
    id: 'n-5',
    title: 'Simulated Cluster Notice',
    body: 'Local demo environment active — changes persist to on-device storage.',
    category: 'SYSTEM',
    timestamp: 'Today',
    isRead: true,
    industry: 'ALL',
  },
];

export const INITIAL_APPROVALS: IApprovalRequest[] = [
  {
    id: 'APR-101',
    type: 'LEAVE',
    title: 'Medical Absence Request — Aria Montgomery (10-A)',
    requester: 'Eleanor Montgomery (Parent)',
    department: 'Grade 10-A',
    priority: 'HIGH',
    status: 'PENDING',
    createdAt: 'Today, 08:15 AM',
    details: '2-day dental procedure recovery. Clinic slip attached.',
    amountOrMetric: '2 Days',
  },
  {
    id: 'APR-102',
    type: 'FEE_CONCESSION',
    title: 'Merit Scholarship Tuition Waiver (25%)',
    requester: 'Victor Stone (Bursar)',
    department: 'Finance & Bursar',
    priority: 'MEDIUM',
    status: 'PENDING',
    createdAt: 'Yesterday',
    details: 'Regional STEM Olympiad 1st Place scholarship award.',
    amountOrMetric: '$1,250',
  },
  {
    id: 'APR-103',
    type: 'MARKS_VERIFICATION',
    title: 'Term 2 Physics Practical Grade Lock',
    requester: 'Dr. Marcus Sterling',
    department: 'Applied Sciences',
    priority: 'CRITICAL',
    status: 'PENDING',
    createdAt: 'Yesterday',
    details: 'Final moderation complete for 38 Grade 10-A learners.',
    amountOrMetric: '38 Students',
  },
  {
    id: 'APR-104',
    type: 'PURCHASE',
    title: 'Restock Purchase Order #PO-8841',
    requester: 'Omar Farooq (Warehouse)',
    department: 'Supply Chain',
    priority: 'HIGH',
    status: 'PENDING',
    createdAt: '2d ago',
    details: 'Replenish Arabica Beans & Thermal POS Paper Rolls.',
    amountOrMetric: '$4,820',
  },
];

export const INITIAL_LEADS: ILeadItem[] = [
  {
    id: 'ld-1',
    name: 'Jonathan Mercer',
    company: 'Mercer Logistics Group',
    email: 'j.mercer@mercerlog.com',
    phone: '+1 555-234-8910',
    status: 'QUALIFIED',
    source: 'Referral',
    priority: 'HIGH',
    value: 145000,
    owner: 'Alex Chen',
    notes: ['Interested in multi-campus enterprise deployment.'],
    createdAt: '2026-11-22',
  },
  {
    id: 'ld-2',
    name: 'Dr. Priya Nair',
    company: 'MedPlus Diagnostics',
    email: 'priya@medplus.org',
    phone: '+1 555-842-1190',
    status: 'PROPOSAL',
    source: 'Website',
    priority: 'HIGH',
    value: 84000,
    owner: 'Elena Rostova',
    notes: ['Requested HIPAA audit checklist and prescription workflow demo.'],
    createdAt: '2026-11-24',
  },
  {
    id: 'ld-3',
    name: 'Carlos Mendez',
    company: 'Bistro Vista Chain',
    email: 'cmendez@bistrovista.com',
    phone: '+1 555-771-3342',
    status: 'NEW',
    source: 'Outbound',
    priority: 'MEDIUM',
    value: 36000,
    owner: 'Marco Rossi',
    notes: ['Needs 12 KDS screens across 4 locations.'],
    createdAt: '2026-11-25',
  },
  {
    id: 'ld-4',
    name: 'Sophia Lindqvist',
    company: 'Nordic Edu Trust',
    email: 'sophia@nordicedu.org',
    phone: '+1 555-990-4411',
    status: 'NEGOTIATION',
    source: 'Partner',
    priority: 'HIGH',
    value: 210000,
    owner: 'Dr. Alistair Vance',
    notes: ['Finalizing 6-campus report card template migration.'],
    createdAt: '2026-11-20',
  },
];

export const INITIAL_DEALS: IDealItem[] = [
  { id: 'dl-1', title: 'Industrial Logistics Hub 4 Lease', company: 'Mercer Logistics Group', amount: 420000, stage: 'NEGOTIATION', probability: 75, closeDate: '2026-12-15', owner: 'Alex Chen' },
  { id: 'dl-2', title: 'Multi-Clinic EHR Rollout', company: 'MedPlus Diagnostics', amount: 185000, stage: 'PROPOSAL', probability: 55, closeDate: '2026-12-22', owner: 'Dr. Harrison Wells' },
  { id: 'dl-3', title: '6-Campus Academic OS License', company: 'Nordic Edu Trust', amount: 210000, stage: 'QUALIFIED', probability: 45, closeDate: '2027-01-10', owner: 'Clara Oswald' },
  { id: 'dl-4', title: 'Omnichannel POS Upgrade (8 Stores)', company: 'Metro Mart Retail', amount: 96000, stage: 'WON', probability: 100, closeDate: '2026-11-18', owner: 'Sophia Patel' },
];

export const INITIAL_CONTACTS: IContactItem[] = [
  { id: 'cnt-1', name: 'Jonathan Mercer', company: 'Mercer Logistics Group', title: 'VP Operations', email: 'j.mercer@mercerlog.com', phone: '+1 555-234-8910', stage: 'CHAMPION', notes: ['Prefers morning calls before 10 AM.'] },
  { id: 'cnt-2', name: 'Dr. Priya Nair', company: 'MedPlus Diagnostics', title: 'Medical Director', email: 'priya@medplus.org', phone: '+1 555-842-1190', stage: 'LEAD', notes: ['Evaluating Clinical EHR portal.'] },
  { id: 'cnt-3', name: 'Olivia Grant', company: 'Acme Global', title: 'Head of Brand', email: 'olivia@acmeclient.com', phone: '+1 555-642-7891', stage: 'CUSTOMER', notes: ['Quarterly retainer renewal due Jan 1.'] },
  { id: 'cnt-4', name: 'Robert Vance', company: 'Vance Refrigeration', title: 'Managing Director', email: 'buyer@clientmail.com', phone: '+1 555-332-9910', stage: 'PARTNER', notes: ['Commercial lease tenant in Eco-Park Suites.'] },
];

export const INITIAL_COMPANIES: ICompanyItem[] = [
  { id: 'cmp-1', name: 'Mercer Logistics Group', domain: 'mercerlog.com', industry: 'Supply Chain', tier: 'ENTERPRISE', employees: '500+', arrValue: 145000, location: 'Chicago, IL' },
  { id: 'cmp-2', name: 'Nordic Edu Trust', domain: 'nordicedu.org', industry: 'Education', tier: 'ENTERPRISE', employees: '1,200+', arrValue: 210000, location: 'Boston, MA' },
  { id: 'cmp-3', name: 'MedPlus Diagnostics', domain: 'medplus.org', industry: 'Healthcare', tier: 'MID_MARKET', employees: '180', arrValue: 84000, location: 'Austin, TX' },
  { id: 'cmp-4', name: 'Acme Global', domain: 'acmeclient.com', industry: 'Consumer Tech', tier: 'GROWTH', employees: '95', arrValue: 48000, location: 'London, UK' },
];

export const INITIAL_ACTIVITIES: IActivityItem[] = [
  { id: 'act-1', type: 'CALL', subject: 'Enterprise Discovery Call', entity: 'Mercer Logistics Group', actor: 'Alex Chen', timestamp: 'Today, 10:30 AM', bucket: 'TODAY', summary: 'Confirmed warehouse integration requirements & pricing tier.' },
  { id: 'act-2', type: 'MEETING', subject: 'On-Site Campus Walkthrough', entity: 'Nordic Edu Trust', actor: 'Dr. Alistair Vance', timestamp: 'Today, 09:00 AM', bucket: 'TODAY', summary: 'Reviewed CBSE & IB report card template specifications.' },
  { id: 'act-3', type: 'EMAIL', subject: 'HIPAA Architecture Packet Sent', entity: 'MedPlus Diagnostics', actor: 'Nadia Khoury', timestamp: 'Yesterday, 04:15 PM', bucket: 'YESTERDAY', summary: 'Dispatched compliance overview and EHR demo credentials.' },
  { id: 'act-4', type: 'STATUS_CHANGE', subject: 'Deal Won — Metro Mart POS', entity: 'Metro Mart Retail', actor: 'Sophia Patel', timestamp: 'Nov 18', bucket: 'THIS_WEEK', summary: 'Contract countersigned for 8 retail checkout terminals.' },
];

export const INITIAL_EMPLOYEES: IEmployeeItem[] = [
  { id: 'emp-1', firstName: 'Marcus', lastName: 'Sterling', email: 'm.sterling@beaconacademy.edu', role: UserRole.EMPLOYEE, department: 'Applied Sciences', title: 'Senior Physics Lead', branchName: 'Main Campus', status: 'ACTIVE', attendanceRate: 98.4 },
  { id: 'emp-2', firstName: 'Clara', lastName: 'Oswald', email: 'principal@beaconacademy.edu', role: UserRole.TENANT_ADMIN, department: 'Administration', title: 'Principal', branchName: 'Main Campus', status: 'ACTIVE', attendanceRate: 99.1 },
  { id: 'emp-3', firstName: 'Arthur', lastName: 'Davies', email: 'dean@beaconacademy.edu', role: UserRole.MANAGER, department: 'Curriculum', title: 'Academic Coordinator', branchName: 'West STEM Wing', status: 'ACTIVE', attendanceRate: 96.8 },
  { id: 'emp-4', firstName: 'Victor', lastName: 'Stone', email: 'bursar@beaconacademy.edu', role: UserRole.EMPLOYEE, department: 'Finance', title: 'School Accountant', branchName: 'Main Campus', status: 'INVITED', attendanceRate: 95.0 },
];

export const INITIAL_CALENDAR_EVENTS: ICalendarEventItem[] = [
  { id: 'ev-1', title: 'STEM Department Curriculum Review', type: 'MEETING', date: '2026-11-26', time: '11:00 AM', location: 'Conference Room A', notes: 'Finalize Grade 10 Lab rubrics.' },
  { id: 'ev-2', title: 'Mercer Logistics Commercial Tour', type: 'VISIT', date: '2026-11-27', time: '02:30 PM', location: 'Logistics Hub 4', notes: 'Bring floor schematics.' },
  { id: 'ev-3', title: 'Grade 10 Physics Mid-Term Exam', type: 'DEADLINE', date: '2026-11-28', time: '09:00 AM', location: 'Main Exam Hall A' },
  { id: 'ev-4', title: 'Parent-Teacher Conference (PTM)', type: 'SYNC', date: '2026-12-02', time: '01:30 PM', location: 'Room 302 / Zoom' },
];

export const INITIAL_WORKFLOWS: IWorkflowItem[] = [
  { id: 'wf-1', name: 'Auto-Assign High-Value Leads', trigger: WorkflowTriggerType.RECORD_CREATED, condition: 'Lead Value >= $50,000', action: WorkflowActionType.ASSIGN_EMPLOYEE, enabled: true, executions: 142, lastRun: '12m ago' },
  { id: 'wf-2', name: 'Send Receipt on Fee Payment', trigger: WorkflowTriggerType.PAYMENT_RECEIVED, condition: 'Invoice Status == PAID', action: WorkflowActionType.SEND_WHATSAPP, enabled: true, executions: 894, lastRun: '4m ago' },
  { id: 'wf-3', name: 'Low Stock Manager Escalation', trigger: WorkflowTriggerType.STATUS_CHANGED, condition: 'Qty <= Threshold', action: WorkflowActionType.SEND_NOTIFICATION, enabled: true, executions: 37, lastRun: '1h ago' },
];

export const INITIAL_CUSTOM_FIELDS: ICustomField[] = [
  { id: 'cf-1', module: 'education', entityName: 'Student', name: 'Scholarship Tier', fieldKey: 'scholarship_tier', fieldType: CustomFieldType.DROPDOWN, required: false, options: ['None', 'Merit 25%', 'Full Honors'], defaultValue: 'None', isVisible: true, isFilterable: true },
  { id: 'cf-2', module: 'crm', entityName: 'Lead', name: 'Estimated Budget', fieldKey: 'est_budget', fieldType: CustomFieldType.CURRENCY, required: true, min: 1000, isVisible: true, isFilterable: true },
  { id: 'cf-3', module: 'healthcare', entityName: 'Patient', name: 'Insurance Renewal Date', fieldKey: 'insurance_renewal', fieldType: CustomFieldType.DATE, required: false, isVisible: true, isFilterable: false },
  { id: 'cf-4', module: 'real_estate', entityName: 'Property', name: 'Virtual Tour URL', fieldKey: 'virtual_tour_url', fieldType: CustomFieldType.URL, required: false, isVisible: true, isFilterable: false },
];

export const INITIAL_BILLING_INVOICES: IBillingInvoiceItem[] = [
  { id: 'bi-1', invoiceNo: 'INV-2026-881', client: 'Nordic Edu Trust', amount: 12400, taxPct: 8, dueDate: '2026-12-05', status: 'PENDING' },
  { id: 'bi-2', invoiceNo: 'INV-2026-874', client: 'Metro Mart Retail', amount: 8600, taxPct: 8, dueDate: '2026-11-18', status: 'PAID' },
  { id: 'bi-3', invoiceNo: 'INV-2026-852', client: 'MedPlus Diagnostics', amount: 5200, taxPct: 8, dueDate: '2026-11-10', status: 'OVERDUE' },
];

export const INITIAL_DOCUMENTS: IDocumentItem[] = [
  { id: 'doc-1', title: 'Master SaaS Enterprise Agreement 2026.pdf', category: 'Contract', entity: 'Nordic Edu Trust', size: '2.4 MB', status: 'EXECUTED', updatedAt: 'Nov 20' },
  { id: 'doc-2', title: 'HIPAA & FERPA Safeguard Policy.pdf', category: 'Compliance', entity: 'Platform Governance', size: '1.8 MB', status: 'EXECUTED', updatedAt: 'Nov 15' },
  { id: 'doc-3', title: 'Industrial Hub 4 Commercial Lease.pdf', category: 'Contract', entity: 'Mercer Logistics', size: '3.1 MB', status: 'AWAITING_SIGNATURE', updatedAt: 'Nov 24' },
  { id: 'doc-4', title: 'Term 2 Examination Moderation Protocol.docx', category: 'Academic', entity: 'Beacon Academy', size: '640 KB', status: 'DRAFT', updatedAt: 'Today' },
];

// =========================================================================
// SUPER ADMIN MOCK DATASETS (19 MODULES)
// =========================================================================
export const SUPER_ADMIN_ANALYTICS = [
  { industry: IndustryType.REAL_ESTATE, label: 'Real Estate', tenants: 112, mrr: 84200, growthPct: 18.4 },
  { industry: IndustryType.RETAIL_WHOLESALE, label: 'Retail & Wholesale', tenants: 88, mrr: 62400, growthPct: 22.1 },
  { industry: IndustryType.EDUCATION, label: 'School Management (K-12)', tenants: 42, mrr: 48500, growthPct: 31.6 },
  { industry: IndustryType.RESIDENTIAL_COLLEGE, label: 'Residential College ERP', tenants: 24, mrr: 36400, growthPct: 38.2 },
  { industry: IndustryType.HEALTHCARE, label: 'Healthcare & Clinics', tenants: 46, mrr: 28900, growthPct: 14.2 },
  { industry: IndustryType.RESTAURANT_HOTEL, label: 'Restaurant & Hotel', tenants: 34, mrr: 15200, growthPct: 19.8 },
  { industry: IndustryType.SERVICE_AGENCY, label: 'Service Agency', tenants: 20, mrr: 9300, growthPct: 26.5 },
];

export const INITIAL_SA_MODULES = [
  { id: 'mod-1', name: 'Student Information System (SIS)', code: 'EDU_SIS', industry: IndustryType.EDUCATION, version: '2.4.1', tier: SubscriptionPlanTier.STARTER, tenantsActive: 42, status: 'PUBLISHED', description: 'Enrollments, guardians, cohorts & academic transcripts.' },
  { id: 'mod-2', name: 'Dynamic Report Card Engine', code: 'EDU_REPORT_CARDS', industry: IndustryType.EDUCATION, version: '2.5.0', tier: SubscriptionPlanTier.GROWTH, tenantsActive: 38, status: 'PUBLISHED', description: 'WYSIWYG marksheets, QR seals, CBSE/IB/OBE templates.' },
  { id: 'mod-3', name: 'Clinical EHR & Prescriptions', code: 'MED_EHR', industry: IndustryType.HEALTHCARE, version: '2.1.0', tier: SubscriptionPlanTier.GROWTH, tenantsActive: 46, status: 'PUBLISHED', description: 'Patient encounters, vitals, allergies & e-RX.' },
  { id: 'mod-4', name: 'OmniPOS & Barcode Register', code: 'RW_POS', industry: IndustryType.RETAIL_WHOLESALE, version: '3.0.2', tier: SubscriptionPlanTier.STARTER, tenantsActive: 88, status: 'PUBLISHED', description: 'High-speed checkout, discounts, tax & receipts.' },
  { id: 'mod-5', name: 'Kitchen Display System (KDS)', code: 'RH_KDS', industry: IndustryType.RESTAURANT_HOTEL, version: '1.9.4', tier: SubscriptionPlanTier.GROWTH, tenantsActive: 34, status: 'PUBLISHED', description: 'Live prep timers, modifiers & bump workflow.' },
  { id: 'mod-6', name: 'Broker Commission Ledger', code: 'RE_COMMISSIONS', industry: IndustryType.REAL_ESTATE, version: '2.2.0', tier: SubscriptionPlanTier.GROWTH, tenantsActive: 112, status: 'PUBLISHED', description: 'Split calculators, agent payouts & escrow tracking.' },
  { id: 'mod-7', name: 'Retainer & Timesheet Burn', code: 'SA_RETAINERS', industry: IndustryType.SERVICE_AGENCY, version: '1.8.0', tier: SubscriptionPlanTier.STARTER, tenantsActive: 20, status: 'PUBLISHED', description: 'Monthly retainer tracking, timers & invoicing.' },
];

export const INITIAL_SA_FEATURES = [
  { id: 'ft-1', name: 'AI Teaching Assistant Co-Pilot', code: 'FEAT_AI_TEACHER', industry: IndustryType.EDUCATION, parentModule: 'EDU_SIS', tier: SubscriptionPlanTier.ENTERPRISE, enabled: true },
  { id: 'ft-2', name: 'Live School Bus GPS Telemetry', code: 'FEAT_BUS_GPS', industry: IndustryType.EDUCATION, parentModule: 'EDU_TRANSPORT', tier: SubscriptionPlanTier.GROWTH, enabled: true },
  { id: 'ft-3', name: 'HIPAA Audit Trail Export', code: 'FEAT_HIPAA_AUDIT', industry: IndustryType.HEALTHCARE, parentModule: 'MED_EHR', tier: SubscriptionPlanTier.ENTERPRISE, enabled: true },
  { id: 'ft-4', name: 'Multi-Warehouse Stock Transfer', code: 'FEAT_WH_TRANSFER', industry: IndustryType.RETAIL_WHOLESALE, parentModule: 'RW_POS', tier: SubscriptionPlanTier.GROWTH, enabled: true },
  { id: 'ft-5', name: 'KDS Prep Delay Escalation', code: 'FEAT_KDS_ALERTS', industry: IndustryType.RESTAURANT_HOTEL, parentModule: 'RH_KDS', tier: SubscriptionPlanTier.STARTER, enabled: true },
  { id: 'ft-6', name: 'Virtual 3D Tour Embeds', code: 'FEAT_3D_TOURS', industry: IndustryType.REAL_ESTATE, parentModule: 'RE_LISTINGS', tier: SubscriptionPlanTier.GROWTH, enabled: false },
];

export const INITIAL_FEATURE_REQUESTS = [
  { id: 'FR-401', title: 'Biometric RFID Bus Boarding Alerts', tenantName: 'Beacon Academy & Institute', industry: IndustryType.EDUCATION, requester: 'Dr. Alistair Vance', stage: 'APPROVED' as const, quoteUsd: 12000, sprintDays: 14, description: 'Instant parent push alert when student boards or exits bus.' },
  { id: 'FR-402', title: 'HL7 FHIR Lab Results Bridge', tenantName: 'CareWell Polyclinic Group', industry: IndustryType.HEALTHCARE, requester: 'Dr. Nadia Khoury', stage: 'IN_DEVELOPMENT' as const, quoteUsd: 18500, sprintDays: 21, description: 'Automated pathology result import into patient records.' },
  { id: 'FR-403', title: 'Escrow Split Wire Automation', tenantName: 'Apex Real Estate Partners', industry: IndustryType.REAL_ESTATE, requester: 'Victoria Chase', stage: 'UNDER_REVIEW' as const, quoteUsd: 9500, sprintDays: 10, description: 'Auto-split broker commission on closing milestone.' },
  { id: 'FR-404', title: 'Offline POS Queue Sync', tenantName: 'Nexus Retail & Wholesale Corp', industry: IndustryType.RETAIL_WHOLESALE, requester: 'Sophia Patel', stage: 'SUBMITTED' as const, quoteUsd: 14000, sprintDays: 16, description: 'Continue cashier checkout when store Wi-Fi drops.' },
];

export const INITIAL_SETTLEMENTS = [
  { id: 'SET-901', vendor: 'EduSupply Global Ltd', period: 'Nov 1 – Nov 15', poCount: 18, bank: 'Chase •• 4821', amount: 42500, status: 'PENDING_RELEASE' as const },
  { id: 'SET-902', vendor: 'MedTech Pharma Wholesale', period: 'Nov 1 – Nov 15', poCount: 11, bank: 'Citibank •• 9912', amount: 28800, status: 'PENDING_RELEASE' as const },
  { id: 'SET-903', vendor: 'RoastCraft Coffee Co.', period: 'Nov 1 – Nov 15', poCount: 9, bank: 'BofA •• 3310', amount: 20000, status: 'HOLD_FOR_AUDIT' as const },
  { id: 'SET-904', vendor: 'Apex Print & Paperworks', period: 'Oct 16 – Oct 31', poCount: 14, bank: 'Wells •• 1104', amount: 16400, status: 'TRANSFERRED' as const },
];

export const INITIAL_VENDORS = [
  { id: 'VND-001', code: 'VND-001', businessName: 'EduSupply Global Ltd', category: 'School Lab & Stationery', gmv: 640000, kycStatus: 'VERIFIED' as const, active: true },
  { id: 'VND-002', code: 'VND-002', businessName: 'MedTech Pharma Wholesale', category: 'Clinical Supplies', gmv: 520000, kycStatus: 'PENDING_REVIEW' as const, active: true },
  { id: 'VND-003', code: 'VND-003', businessName: 'RoastCraft Coffee Co.', category: 'F&B Hospitality', gmv: 310000, kycStatus: 'VERIFIED' as const, active: true },
  { id: 'VND-004', code: 'VND-004', businessName: 'Metro Packaging Corp', category: 'Retail Packaging', gmv: 160000, kycStatus: 'PENDING_REVIEW' as const, active: false },
];

export const INITIAL_AUDIT_LOGS = [
  { id: 'AUD-9912', action: 'TENANT_STATUS_UPDATED', actor: 'Alex Mercer (Super Admin)', ip: '10.42.8.14', target: 'Meridian Logistics Holdings', severity: 'CRITICAL' as const, timestamp: 'Today, 14:22', details: 'Suspended workspace due to overdue invoice #INV-2026-441.' },
  { id: 'AUD-9911', action: 'REPORT_CARD_TEMPLATE_PUBLISHED', actor: 'Clara Oswald (Principal)', ip: '172.16.4.88', target: 'Beacon Academy & Institute', severity: 'INFO' as const, timestamp: 'Today, 11:05', details: 'Published Secondary Marksheet v2.1 to Grade 10-A.' },
  { id: 'AUD-9910', action: 'RBAC_PERMISSION_MODIFIED', actor: 'Alex Mercer (Super Admin)', ip: '10.42.8.14', target: 'EDU_ACCOUNTANT Role', severity: 'WARNING' as const, timestamp: 'Yesterday, 17:40', details: 'Restricted student health record export permission.' },
  { id: 'AUD-9909', action: 'CUSTOM_FIELD_ADDED', actor: 'Victoria Chase (Owner)', ip: '192.168.12.5', target: 'Apex Real Estate Partners', severity: 'INFO' as const, timestamp: 'Nov 24, 09:12', details: 'Registered URL custom field virtual_tour_url on Property.' },
];

export const INITIAL_VERSION_HISTORY = [
  { id: 'ver-1', industry: IndustryType.EDUCATION, version: 'v2.5.0', date: '2026-11-24', author: 'Platform Release Bot', isCurrent: true, summary: 'Added Report Card Builder custom assets, QR hash & NEP HPC schema.', diff: '+ theme.institutionSealUrl: string\n+ theme.backgroundOpacity: number\n+ gradingScale.gradePoint: number' },
  { id: 'ver-2', industry: IndustryType.EDUCATION, version: 'v2.4.0', date: '2026-10-12', author: 'Alex Mercer', isCurrent: false, summary: 'Added Teacher Portal 22-module suite & Class Teacher pastoral workspace.', diff: '+ roles.EDU_CLASS_TEACHER\n+ teacher.aiAssistant.promptTypes' },
  { id: 'ver-3', industry: IndustryType.REAL_ESTATE, version: 'v2.2.0', date: '2026-11-10', author: 'Alex Mercer', isCurrent: true, summary: 'Added Broker split tier ledger & Rental Lease renewal alerts.', diff: '+ commission.splitTierPct: number\n+ lease.renewalAlertDays: number' },
  { id: 'ver-4', industry: IndustryType.RETAIL_WHOLESALE, version: 'v3.0.2', date: '2026-11-18', author: 'Platform Release Bot', isCurrent: true, summary: 'Added Barcode label preview & Multi-warehouse stock transfer.', diff: '+ inventory.transferLog[]\n+ pos.paymentModes: [CASH, CARD, UPI]' },
];
