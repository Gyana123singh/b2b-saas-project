import React from 'react';
import { IndustryType, UserRole } from '@businessos/shared';
import {
  LayoutDashboard,
  GraduationCap,
  Users,
  BookOpen,
  Layers,
  CalendarCheck,
  CreditCard,
  FileText,
  Award,
  Clock,
  MessageSquare,
  BarChart3,
  Building2,
  PhoneCall,
  Home,
  UserCheck,
  DollarSign,
  Compass,
  FileCheck,
  ShoppingBag,
  Barcode,
  Truck,
  RotateCcw,
  Receipt,
  Warehouse,
  AlertTriangle,
  Stethoscope,
  Activity,
  HeartPulse,
  Pill,
  Calendar,
  UtensilsCrossed,
  BedDouble,
  ClipboardList,
  CookingPot,
  Briefcase,
  FolderKanban,
  CheckSquare,
  Sparkles,
  Sliders,
  Settings,
  HelpCircle,
  FileSpreadsheet,
} from 'lucide-react';

export interface INavItem {
  label: string;
  href: string;
  icon: any;
  badge?: string;
  roles?: UserRole[];
}

export interface INavGroup {
  group: string;
  items: INavItem[];
}

export interface IIndustryDefinition {
  id: IndustryType;
  name: string;
  badge: string;
  tagline: string;
  description: string;
  icon: any;
  accentColor: string;
  softColor: string;
  demoTenant: {
    id: string;
    name: string;
    slug: string;
    ownerTitle: string;
    branchName: string;
    plan: string;
  };
  navigation: INavGroup[];
}

export const INDUSTRY_REGISTRY: Record<IndustryType, IIndustryDefinition> = {
  // =========================================================================
  // 1. EDUCATION & COACHING WORKSPACE
  // =========================================================================
  [IndustryType.EDUCATION]: {
    id: IndustryType.EDUCATION,
    name: 'School Management',
    badge: 'School OS',
    tagline: 'K-12 Classes, Attendance, Transport, LMS, Fees & Report Cards',
    description: 'Students, Teachers, Batches, Timetables, Report Card Builder & Fee Ledgers',
    icon: GraduationCap,
    accentColor: '#4F46E5',
    softColor: '#EEF2FF',
    demoTenant: {
      id: 'tenant-edu',
      name: 'Beacon Academy & Institute',
      slug: 'beacon-academy',
      ownerTitle: 'Principal & School Director',
      branchName: 'Main School Campus',
      plan: 'Enterprise School Plan',
    },
    navigation: [
      {
        group: 'OVERVIEW',
        items: [
          { label: 'Academic Dashboard', href: '/dashboard', icon: LayoutDashboard },
          { label: 'Multi-Campus Directory', href: '/campuses', icon: Building2, badge: '3 Campuses' },
        ],
      },
      {
        group: 'ROLE WORKSPACES',
        items: [
          { label: 'Complete Teacher Portal', href: '/teacher-portal', icon: GraduationCap, badge: 'FACULTY' },
          { label: 'Teacher Workspace', href: '/teacher-workspace', icon: BookOpen },
          { label: 'Class Teacher Portal', href: '/class-teacher-workspace', icon: Users, badge: 'Grade 10-A' },
          { label: 'Parent Portal (Multi-Child)', href: '/parent-portal', icon: Home },
          { label: 'Student Learning Portal', href: '/student-portal', icon: BookOpen },
          { label: 'Accountant & Finance Hub', href: '/finance-portal', icon: CreditCard },
        ],
      },
      {
        group: 'ACADEMICS & LMS',
        items: [
          { label: 'Students SIS Directory', href: '/students', icon: Users, badge: '1,480' },
          { label: 'Teachers & Faculty HR', href: '/teachers', icon: GraduationCap },
          { label: 'All Staff & Credentials HR', href: '/employees', icon: Briefcase, badge: 'AUTH' },
          { label: 'Courses & Curriculum', href: '/courses', icon: BookOpen },
          { label: 'Batches, Classes & Sections', href: '/batches', icon: Layers, badge: '42' },
          { label: 'Timetable & Periods', href: '/timetable', icon: Clock },
          { label: 'Learning Management (LMS)', href: '/lms', icon: ClipboardList, badge: 'LMS' },
        ],
      },
      {
        group: 'ADMISSIONS & EXAMINATIONS',
        items: [
          { label: 'Admissions CRM & Pipeline', href: '/admissions', icon: UserCheck, badge: 'NEW' },
          { label: 'Attendance Tracking & Devices', href: '/attendance', icon: CalendarCheck, badge: 'PRO' },
          { label: 'My HR & Payslips (Self)', href: '/my-hr', icon: UserCheck },
          { label: 'Examinations & Question Bank', href: '/examinations', icon: Award },
          { label: 'Results & Report Cards', href: '/results', icon: FileSpreadsheet },
          { label: 'Report Card Builder', href: '/report-card-builder', icon: Sliders, badge: 'BUILDER' },
        ],
      },
      {
        group: 'OPERATIONS & FACILITIES',
        items: [
          { label: 'Library Management', href: '/library', icon: BookOpen },
          { label: 'Transport & Live Bus Tracking', href: '/transport', icon: Truck, badge: 'GPS Live' },
          { label: 'Front Office & Visitors', href: '/front-office', icon: ClipboardList },
          { label: 'Student Health & Medical', href: '/student-health', icon: HeartPulse },
        ],
      },
      {
        group: 'FINANCE & ADMINISTRATION',
        items: [
          { label: 'Bursar & Finance Command', href: '/finance-portal', icon: BarChart3, badge: 'HUB' },
          { label: 'Student Ledgers & Collect', href: '/finance/accounts', icon: Users },
          { label: 'Fee Structures & Invoices', href: '/fees', icon: CreditCard, badge: 'Due' },
          { label: 'Receivables & Defaulters', href: '/finance/receivables', icon: Receipt },
          { label: 'PagarBook Staff Payroll', href: '/payroll', icon: DollarSign, badge: 'PRO' },
          { label: 'HR Lifecycle & Analytics', href: '/hrms-lifecycle', icon: BarChart3 },
          { label: 'Expenses, Vendors & Payroll', href: '/finance/payables', icon: CreditCard },
          { label: 'Accounting, Recon & Shifts', href: '/finance/transactions', icon: FileSpreadsheet },
          { label: 'Parent & Staff Circulars', href: '/parent-communication', icon: MessageSquare },
          { label: 'Institutional Analytics', href: '/reports', icon: BarChart3 },
          { label: 'Customization Studio', href: '/customization', icon: Sliders },
          { label: 'School Settings', href: '/settings', icon: Settings },
          { label: 'Interactive Demonstration Scenarios', href: '/scenarios', icon: Sparkles, badge: 'DEMO' },
        ],
      },
    ],
  },

  // =========================================================================
  // 2. RESIDENTIAL COLLEGE ERP & CAMPUS MANAGEMENT WORKSPACE
  // =========================================================================
  [IndustryType.RESIDENTIAL_COLLEGE]: {
    id: IndustryType.RESIDENTIAL_COLLEGE,
    name: 'Residential College ERP',
    badge: 'Campus OS',
    tagline: 'Hostels, Warden Roll Call, QR Gate Passes, Mess & 500+ College Scholars',
    description: 'Hostel Allocation, Outing Approvals, QR Gate Watchman, Mess Menu & INR Fees',
    icon: Building2,
    accentColor: '#0F766E',
    softColor: '#F0FDFA',
    demoTenant: {
      id: 'tenant-rc',
      name: 'Nalanda Residential College & Campus',
      slug: 'nalanda-campus',
      ownerTitle: 'College Trustee & Chief Warden',
      branchName: 'Main Residential Campus (Pune)',
      plan: 'Enterprise Residential Campus',
    },
    navigation: [
      {
        group: 'CAMPUS OVERVIEW',
        items: [
          { label: 'Campus Dashboard', href: '/dashboard', icon: LayoutDashboard },
          { label: 'Warden Command Center', href: '/warden-portal', icon: Building2, badge: 'WARDEN' },
          { label: 'Gate Security Console', href: '/gate-security', icon: UserCheck, badge: 'GATE' },
        ],
      },
      {
        group: 'HOSTEL & RESIDENTIAL',
        items: [
          { label: 'Hostel Buildings & Beds', href: '/hostel', icon: BedDouble, badge: '4 Blocks' },
          { label: 'Hostel Roll Call', href: '/hostel-attendance', icon: CalendarCheck },
          { label: 'Outing & QR Gate Passes', href: '/leave-approvals', icon: FileCheck, badge: 'QR PASS' },
          { label: 'Mess & Dining Menu', href: '/mess-management', icon: UtensilsCrossed },
          { label: 'Hostel Complaints & SOS', href: '/hostel-complaints', icon: AlertTriangle },
        ],
      },
      {
        group: 'COLLEGE ROLE PORTALS',
        items: [
          { label: 'Hosteller Student Portal', href: '/student-portal', icon: BookOpen },
          { label: 'Parent Outing & Safety Portal', href: '/parent-portal', icon: Home },
          { label: 'Faculty Teaching Portal', href: '/teacher-portal', icon: GraduationCap },
          { label: 'College Bursar & INR Fees', href: '/finance-portal', icon: CreditCard },
        ],
      },
      {
        group: 'COLLEGE ADMISSIONS SUITE',
        items: [
          { label: 'Admissions Dashboard & Stats', href: '/college-admissions', icon: UserCheck, badge: 'NEW' },
          { label: '8-Step Application Form', href: '/college-admissions?tab=apply', icon: ClipboardList },
          { label: 'Applications Listing', href: '/college-admissions?tab=applications', icon: GraduationCap },
          { label: 'Document Verification', href: '/college-admissions?tab=verification', icon: FileCheck },
          { label: 'Admission Fees & Confirm', href: '/college-admissions?tab=payments', icon: CreditCard },
        ],
      },
      {
        group: 'FINANCE, BURSAR & ACCOUNTING',
        items: [
          { label: 'Finance Command Center', href: '/finance-portal', icon: BarChart3, badge: 'INR' },
          { label: 'Student Ledgers, Collect & Refunds', href: '/finance/accounts', icon: Users },
          { label: 'Fee Plans, Heads & Batch Invoices', href: '/fees', icon: CreditCard },
          { label: 'Receivables, Ageing & Dunning', href: '/finance/receivables', icon: Receipt },
          { label: 'PagarBook Staff Payroll', href: '/payroll', icon: DollarSign, badge: 'INR' },
          { label: 'HR Lifecycle & Analytics', href: '/hrms-lifecycle', icon: BarChart3 },
          { label: 'Expenses, Procurement & Payroll', href: '/finance/payables', icon: CreditCard },
          { label: 'GL, Bank Recon, Shifts & Reports', href: '/finance/transactions', icon: FileSpreadsheet },
        ],
      },
      {
        group: 'COLLEGE ACADEMICS & ADMIN',
        items: [
          { label: 'Dynamic Timetable & Reminders', href: '/timetable', icon: CalendarCheck, badge: 'NEW' },
          { label: 'College Students SIS', href: '/students', icon: Users, badge: '500' },
          { label: 'Faculty Provisioning & HR', href: '/teachers', icon: GraduationCap },
          { label: 'All Staff, Auth & Payroll HR', href: '/employees', icon: Briefcase, badge: 'ADMIN' },
          { label: 'Staff & Class Attendance', href: '/attendance', icon: CalendarCheck, badge: 'PRO' },
          { label: 'My HR & Payslips (Self)', href: '/my-hr', icon: UserCheck },
          { label: 'Examinations & Results', href: '/examinations', icon: Award },
        ],
      },
      {
        group: 'CONFIGURATION',
        items: [
          { label: 'Customization Studio', href: '/customization', icon: Sliders },
          { label: 'Campus Settings', href: '/settings', icon: Settings },
        ],
      },
    ],
  },

  // =========================================================================
  // 3. REAL ESTATE & LAND WORKSPACE
  // =========================================================================
  [IndustryType.REAL_ESTATE]: {
    id: IndustryType.REAL_ESTATE,
    name: 'Real Estate',
    badge: 'PropTech OS',
    tagline: 'Properties, Site Visits, Pipelines, Brokers & Land Management',
    description: 'Properties, Site Visits, Pipelines, Buyers, Sellers & Broker Commissions',
    icon: Building2,
    accentColor: '#059669',
    softColor: '#ECFDF5',
    demoTenant: {
      id: 'tenant-re',
      name: 'Apex Real Estate Partners',
      slug: 'apex-real-estate',
      ownerTitle: 'Managing Partner & Founder',
      branchName: 'Corporate Headquarters',
      plan: 'Growth Commercial Tier',
    },
    navigation: [
      {
        group: 'OVERVIEW',
        items: [
          { label: 'Property Dashboard', href: '/dashboard', icon: LayoutDashboard },
        ],
      },
      {
        group: 'PROPERTY MANAGEMENT',
        items: [
          { label: 'Properties', href: '/properties', icon: Home, badge: '312' },
          { label: 'Property Listings', href: '/listings', icon: Building2 },
          { label: 'Property Documents', href: '/documents', icon: FileCheck },
          { label: 'Site Visits', href: '/site-visits', icon: Compass, badge: '8 Today' },
        ],
      },
      {
        group: 'CRM & SALES',
        items: [
          { label: 'Leads & Inquiries', href: '/leads', icon: Users, badge: '14' },
          { label: 'Buyers & Sellers', href: '/contacts', icon: UserCheck },
          { label: 'Deals Pipeline', href: '/deals', icon: DollarSign, badge: '$1.77M' },
          { label: 'Brokers & Agents', href: '/brokers', icon: Users },
          { label: 'Commissions', href: '/commissions', icon: Award },
        ],
      },
      {
        group: 'MANAGEMENT',
        items: [
          { label: 'Agreements & Leases', href: '/rental-management', icon: FileText },
          { label: 'Sales Reports', href: '/reports', icon: BarChart3 },
        ],
      },
      {
        group: 'CONFIGURATION',
        items: [
          { label: 'Customization Studio', href: '/customization', icon: Sliders },
          { label: 'Business Settings', href: '/settings', icon: Settings },
        ],
      },
    ],
  },

  // =========================================================================
  // 3. RETAIL & WHOLESALE WORKSPACE
  // =========================================================================
  [IndustryType.RETAIL_WHOLESALE]: {
    id: IndustryType.RETAIL_WHOLESALE,
    name: 'Retail & Wholesale',
    badge: 'OmniPOS OS',
    tagline: 'POS Terminal, Barcodes, Inventory, Purchases & Sales Orders',
    description: 'POS, Barcodes, Inventory, Warehouses, Suppliers & Wholesale Orders',
    icon: ShoppingBag,
    accentColor: '#2563EB',
    softColor: '#EFF6FF',
    demoTenant: {
      id: 'tenant-ret',
      name: 'Nexus Retail & Wholesale Corp',
      slug: 'nexus-retail',
      ownerTitle: 'Chief Operating Officer',
      branchName: 'Metro Logistics Center',
      plan: 'Enterprise Multi-Store',
    },
    navigation: [
      {
        group: 'OVERVIEW',
        items: [
          { label: 'Retail Dashboard', href: '/dashboard', icon: LayoutDashboard },
        ],
      },
      {
        group: 'POINT OF SALE & SALES',
        items: [
          { label: 'POS Terminal', href: '/pos', icon: CreditCard, badge: 'Active' },
          { label: 'Sales Orders', href: '/orders', icon: Receipt },
          { label: 'Customers', href: '/contacts', icon: Users },
          { label: 'Returns & Refunds', href: '/returns', icon: RotateCcw },
        ],
      },
      {
        group: 'PRODUCT & INVENTORY',
        items: [
          { label: 'Products Catalog', href: '/products', icon: ShoppingBag, badge: '2,420' },
          { label: 'Barcode Manager', href: '/barcodes', icon: Barcode },
          { label: 'Stock & Warehouses', href: '/inventory', icon: Warehouse },
          { label: 'Low Stock Alerts', href: '/low-stock', icon: AlertTriangle, badge: '3 Low' },
        ],
      },
      {
        group: 'PURCHASES & SUPPLIERS',
        items: [
          { label: 'Purchase Orders', href: '/purchase-orders', icon: Truck },
          { label: 'Suppliers Directory', href: '/suppliers', icon: Building2 },
          { label: 'Financial Reports', href: '/reports', icon: BarChart3 },
        ],
      },
      {
        group: 'CONFIGURATION',
        items: [
          { label: 'Customization Studio', href: '/customization', icon: Sliders },
          { label: 'Store Settings', href: '/settings', icon: Settings },
        ],
      },
    ],
  },

  // =========================================================================
  // 4. HEALTHCARE & CLINICS WORKSPACE
  // =========================================================================
  [IndustryType.HEALTHCARE]: {
    id: IndustryType.HEALTHCARE,
    name: 'Healthcare & Clinics',
    badge: 'Clinical EHR',
    tagline: 'Patients, Appointments, Doctors, Prescriptions & Medical Billing',
    description: 'Patients, Appointments, RX Prescriptions, Medical Records & HIPAA Compliance',
    icon: Stethoscope,
    accentColor: '#0284C7',
    softColor: '#F0F9FF',
    demoTenant: {
      id: 'tenant-health',
      name: 'CareWell Polyclinic Group',
      slug: 'carewell-clinics',
      ownerTitle: 'Chief Medical Director',
      branchName: 'Central Specialty Hospital',
      plan: 'Clinical Growth Plan',
    },
    navigation: [
      {
        group: 'OVERVIEW',
        items: [
          { label: 'Clinical Dashboard', href: '/dashboard', icon: LayoutDashboard },
        ],
      },
      {
        group: 'PATIENT CARE',
        items: [
          { label: 'Patients Directory', href: '/patients', icon: Users, badge: '3,840' },
          { label: 'Appointments', href: '/appointments', icon: Calendar, badge: '24 Today' },
          { label: 'Prescriptions (RX)', href: '/prescriptions', icon: Pill },
          { label: 'Medical History Records', href: '/medical-records', icon: HeartPulse },
        ],
      },
      {
        group: 'CLINIC OPERATIONS',
        items: [
          { label: 'Doctor Availability', href: '/doctors', icon: Stethoscope },
          { label: 'Consultations Log', href: '/consultations', icon: Activity },
          { label: 'Medical Billing & Invoices', href: '/medical-billing', icon: CreditCard },
          { label: 'Clinical Reports', href: '/reports', icon: BarChart3 },
        ],
      },
      {
        group: 'CONFIGURATION',
        items: [
          { label: 'Customization Studio', href: '/customization', icon: Sliders },
          { label: 'Clinic Settings', href: '/settings', icon: Settings },
        ],
      },
    ],
  },

  // =========================================================================
  // 5. RESTAURANT & HOTEL WORKSPACE
  // =========================================================================
  [IndustryType.RESTAURANT_HOTEL]: {
    id: IndustryType.RESTAURANT_HOTEL,
    name: 'Restaurant & Hotel',
    badge: 'Hospitality OS',
    tagline: 'Table Management, Kitchen KDS, Rooms, Bookings & Guests',
    description: 'Tables, Kitchen POS, Rooms, Guest Bookings, Menus & Shift Management',
    icon: UtensilsCrossed,
    accentColor: '#D97706',
    softColor: '#FEF3C7',
    demoTenant: {
      id: 'tenant-rest',
      name: 'Grand View Hotel & Bistro',
      slug: 'grand-view-hotel',
      ownerTitle: 'General Manager',
      branchName: 'Resort & Fine Dining',
      plan: 'Hospitality Pro Tier',
    },
    navigation: [
      {
        group: 'OVERVIEW',
        items: [
          { label: 'Hospitality Dashboard', href: '/dashboard', icon: LayoutDashboard },
        ],
      },
      {
        group: 'RESTAURANT OPERATIONS',
        items: [
          { label: 'Floor Tables', href: '/tables', icon: UtensilsCrossed, badge: '18 Active' },
          { label: 'Table Reservations', href: '/reservations', icon: Calendar },
          { label: 'Menu Catalog', href: '/menu', icon: BookOpen },
          { label: 'Live Orders', href: '/orders', icon: ClipboardList, badge: '6 Pending' },
          { label: 'Kitchen Display (KDS)', href: '/kds', icon: CookingPot, badge: 'LIVE' },
        ],
      },
      {
        group: 'HOTEL OPERATIONS',
        items: [
          { label: 'Rooms & Suites', href: '/rooms', icon: BedDouble, badge: '88% Occ' },
          { label: 'Guest Bookings', href: '/bookings', icon: CalendarCheck },
          { label: 'Billing & POS', href: '/billing', icon: CreditCard },
          { label: 'Operations Reports', href: '/reports', icon: BarChart3 },
        ],
      },
      {
        group: 'CONFIGURATION',
        items: [
          { label: 'Customization Studio', href: '/customization', icon: Sliders },
          { label: 'Property Settings', href: '/settings', icon: Settings },
        ],
      },
    ],
  },

  // =========================================================================
  // 6. DIGITAL & SERVICE AGENCY WORKSPACE
  // =========================================================================
  [IndustryType.SERVICE_AGENCY]: {
    id: IndustryType.SERVICE_AGENCY,
    name: 'Digital & Service Agency',
    badge: 'Agency OS',
    tagline: 'Client Retainers, Milestones, Projects, Timesheets & Invoices',
    description: 'Projects, Retainers, Invoicing, Milestones, Timesheets & Client Portals',
    icon: Briefcase,
    accentColor: '#7C3AED',
    softColor: '#F5F3FF',
    demoTenant: {
      id: 'tenant-agcy',
      name: 'Hyperion Digital Agency',
      slug: 'hyperion-agency',
      ownerTitle: 'Managing Partner',
      branchName: 'Creative HQ',
      plan: 'Scale Agency Tier',
    },
    navigation: [
      {
        group: 'OVERVIEW',
        items: [
          { label: 'Agency Dashboard', href: '/dashboard', icon: LayoutDashboard },
        ],
      },
      {
        group: 'CLIENT & SALES',
        items: [
          { label: 'Clients Directory', href: '/clients', icon: Users, badge: '48' },
          { label: 'New Business Leads', href: '/leads', icon: Sparkles },
          { label: 'Retainer Contracts', href: '/retainers', icon: CreditCard, badge: '$84k MRR' },
        ],
      },
      {
        group: 'PROJECT OPERATIONS',
        items: [
          { label: 'Projects & Sprints', href: '/projects', icon: FolderKanban, badge: '12 Active' },
          { label: 'Task Execution', href: '/tasks', icon: CheckSquare },
          { label: 'Timesheets & Hours', href: '/timesheets', icon: Clock },
          { label: 'Invoices & Billing', href: '/billing', icon: DollarSign },
        ],
      },
      {
        group: 'CONFIGURATION',
        items: [
          { label: 'Customization Studio', href: '/customization', icon: Sliders },
          { label: 'Agency Settings', href: '/settings', icon: Settings },
        ],
      },
    ],
  },

  // Fallback Custom
  [IndustryType.CUSTOM]: {
    id: IndustryType.CUSTOM,
    name: 'Custom Industry Workspace',
    badge: 'Modular OS',
    tagline: 'Custom Tailored Enterprise Suite',
    description: 'Configurable modular business workspace',
    icon: Sliders,
    accentColor: '#4F46E5',
    softColor: '#EEF2FF',
    demoTenant: {
      id: 'tenant-custom',
      name: 'Modular Business Systems',
      slug: 'modular-business',
      ownerTitle: 'Founder',
      branchName: 'Main Operations',
      plan: 'Custom Plan',
    },
    navigation: [
      {
        group: 'OVERVIEW',
        items: [{ label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard }],
      },
    ],
  },
};

export interface IIndustryPreviewRole {
  id: string;
  label: string;
  subtitle: string;
  baseRole: UserRole;
  badge?: string;
  badgeColor?: string;
  href?: string;
  allRoutes?: boolean;
  allowedRoutes?: string[];
  category?: 'ADMIN' | 'STAFF' | 'PORTAL';
}

export const INDUSTRY_ROLES: Record<IndustryType, IIndustryPreviewRole[]> = {
  // =========================================================================
  // 1. EDUCATION & COACHING ROLES (STRICT ROLE-BASED FEATURE ISOLATION)
  // =========================================================================
  [IndustryType.EDUCATION]: [
    {
      id: 'EDU_OWNER',
      label: 'Institution Owner / Trustee',
      subtitle: 'Executive Governance, Multi-Campus & Financial P&L',
      baseRole: UserRole.TENANT_OWNER,
      badge: 'OWNER',
      badgeColor: 'bg-purple-500/20 text-purple-700',
      href: '/dashboard',
      allRoutes: true,
      category: 'ADMIN',
    },
    {
      id: 'EDU_ADMIN',
      label: 'School Administrator (Principal)',
      subtitle: 'Complete Institutional Administration & SIS Operations',
      baseRole: UserRole.TENANT_ADMIN,
      badge: 'ADMIN',
      badgeColor: 'bg-emerald-500/20 text-emerald-700',
      href: '/dashboard',
      allRoutes: true,
      category: 'ADMIN',
    },
    {
      id: 'EDU_ACAD_COORD',
      label: 'Academic Coordinator (Dean/HOD)',
      subtitle: 'Curriculum Syllabi, Timetable Matrix & Faculty Oversight',
      baseRole: UserRole.MANAGER,
      badge: 'ACADEMIC',
      badgeColor: 'bg-cyan-500/20 text-cyan-700',
      href: '/courses',
      allRoutes: false,
      allowedRoutes: [
        '/dashboard',
        '/courses',
        '/batches',
        '/timetable',
        '/examinations',
        '/results',
        '/students',
        '/teachers',
        '/lms',
        '/attendance',
        '/library',
        '/parent-communication',
        '/reports',
        '/report-card-builder',
        '/teacher-portal',
        '/teacher-workspace',
        '/scenarios',
      ],
      category: 'STAFF',
    },
    {
      id: 'EDU_TEACHER',
      label: 'Subject Teacher',
      subtitle: 'Classroom Cockpit, Attendance, LMS, Exams & Grading',
      baseRole: UserRole.EMPLOYEE,
      badge: 'TEACHER',
      badgeColor: 'bg-indigo-500/20 text-primary',
      href: '/teacher-portal',
      allRoutes: false,
      allowedRoutes: [
        '/teacher-portal',
        '/teacher-workspace',
        '/report-card-builder',
        '/batches',
        '/students',
        '/timetable',
        '/attendance',
        '/my-hr',
        '/lms',
        '/examinations',
        '/results',
        '/library',
        '/parent-communication',
      ],
      category: 'STAFF',
    },
    {
      id: 'EDU_CLASS_TEACHER',
      label: 'Class Teacher (Pastoral Lead)',
      subtitle: 'Section 10-A Care, Leave Approvals & Health Alerts',
      baseRole: UserRole.EMPLOYEE,
      badge: 'PASTORAL',
      badgeColor: 'bg-indigo-500/20 text-indigo-700',
      href: '/class-teacher-workspace',
      allRoutes: false,
      allowedRoutes: [
        '/class-teacher-workspace',
        '/teacher-portal',
        '/teacher-workspace',
        '/report-card-builder',
        '/attendance',
        '/my-hr',
        '/students',
        '/batches',
        '/timetable',
        '/lms',
        '/examinations',
        '/results',
        '/parent-communication',
        '/student-health',
      ],
      category: 'STAFF',
    },
    {
      id: 'EDU_ACCOUNTANT',
      label: 'School Accountant (Bursar)',
      subtitle: 'Fee Structures, Collection Ledgers & Dues Defaulters',
      baseRole: UserRole.EMPLOYEE,
      badge: 'FINANCE',
      badgeColor: 'bg-blue-500/20 text-blue-700',
      href: '/finance-portal',
      allRoutes: false,
      allowedRoutes: [
        '/finance-portal',
        '/fees',
        '/finance/accounts',
        '/finance/receivables',
        '/finance/payables',
        '/finance/transactions',
        '/payroll',
        '/hrms-lifecycle',
        '/attendance',
        '/employees',
        '/students',
        '/reports',
        '/parent-communication',
      ],
      category: 'STAFF',
    },
    {
      id: 'EDU_PARENT',
      label: 'Parent / Guardian',
      subtitle: 'Multi-Child Attendance, Fee Dues & Live Bus GPS',
      baseRole: UserRole.CUSTOMER,
      badge: 'PARENT',
      badgeColor: 'bg-amber-500/20 text-amber-800',
      href: '/parent-portal',
      allRoutes: false,
      allowedRoutes: [
        '/parent-portal',
        '/results',
        '/parent-communication',
        '/timetable',
        '/transport',
      ],
      category: 'PORTAL',
    },
    {
      id: 'EDU_STUDENT',
      label: 'Student Learner',
      subtitle: 'Class Timetable, CBT Exams & Digital Portfolio',
      baseRole: UserRole.CUSTOMER,
      badge: 'STUDENT',
      badgeColor: 'bg-purple-500/20 text-purple-800',
      href: '/student-portal',
      allRoutes: false,
      allowedRoutes: [
        '/student-portal',
        '/courses',
        '/timetable',
        '/lms',
        '/results',
        '/library',
      ],
      category: 'PORTAL',
    },
  ],

  // =========================================================================
  // RESIDENTIAL COLLEGE ERP ROLES (10 ROLES WITH STRICT ISOLATION)
  // =========================================================================
  [IndustryType.RESIDENTIAL_COLLEGE]: [
    {
      id: 'RC_OWNER',
      label: 'College Trustee / Owner',
      subtitle: 'Campus Governance, Hostels, Gate & P&L',
      baseRole: UserRole.TENANT_OWNER,
      badge: 'OWNER',
      badgeColor: 'bg-purple-500/20 text-purple-700',
      href: '/dashboard',
      allRoutes: true,
      category: 'ADMIN',
    },
    {
      id: 'RC_ADMIN',
      label: 'College Principal / Registrar',
      subtitle: 'Full Campus, Hostel, Gate & Academic ERP',
      baseRole: UserRole.TENANT_ADMIN,
      badge: 'ADMIN',
      badgeColor: 'bg-emerald-500/20 text-emerald-700',
      href: '/dashboard',
      allRoutes: true,
      category: 'ADMIN',
    },
    {
      id: 'RC_ACAD_COORD',
      label: 'College Dean / Coordinator',
      subtitle: 'Science, Commerce & Arts Streams, Timetable & Exams',
      baseRole: UserRole.MANAGER,
      badge: 'DEAN',
      badgeColor: 'bg-cyan-500/20 text-cyan-700',
      href: '/courses',
      allRoutes: false,
      allowedRoutes: ['/dashboard', '/courses', '/batches', '/timetable', '/examinations', '/results', '/students', '/teachers', '/attendance', '/college-admissions'],
      category: 'STAFF',
    },
    {
      id: 'RC_TEACHER',
      label: 'College Lecturer',
      subtitle: 'Lectures, Attendance, Assignments & Marks',
      baseRole: UserRole.EMPLOYEE,
      badge: 'FACULTY',
      badgeColor: 'bg-indigo-500/20 text-primary',
      href: '/teacher-portal',
      allRoutes: false,
      allowedRoutes: ['/teacher-portal', '/batches', '/students', '/timetable', '/attendance', '/my-hr', '/examinations', '/results'],
      category: 'STAFF',
    },
    {
      id: 'RC_CLASS_TEACHER',
      label: 'Mentor / Batch Class Teacher',
      subtitle: 'Stream Mentorship & Health Alerts',
      baseRole: UserRole.EMPLOYEE,
      badge: 'MENTOR',
      badgeColor: 'bg-indigo-500/20 text-indigo-700',
      href: '/class-teacher-workspace',
      allRoutes: false,
      allowedRoutes: ['/class-teacher-workspace', '/teacher-portal', '/attendance', '/my-hr', '/students', '/student-health'],
      category: 'STAFF',
    },
    {
      id: 'RC_ACCOUNTANT',
      label: 'College Bursar / Accountant',
      subtitle: 'Tuition, Hostel, Mess Fees & INR Receipts',
      baseRole: UserRole.EMPLOYEE,
      badge: 'FINANCE',
      badgeColor: 'bg-blue-500/20 text-blue-700',
      href: '/finance-portal',
      allRoutes: false,
      allowedRoutes: [
        '/finance-portal',
        '/fees',
        '/finance/accounts',
        '/finance/receivables',
        '/finance/payables',
        '/finance/transactions',
        '/payroll',
        '/hrms-lifecycle',
        '/attendance',
        '/employees',
        '/students',
        '/reports',
        '/college-admissions',
      ],
      category: 'STAFF',
    },
    {
      id: 'RC_PARENT',
      label: 'Hosteller Parent / Guardian',
      subtitle: 'Outing Approvals, Live Campus Status & INR Fees',
      baseRole: UserRole.CUSTOMER,
      badge: 'PARENT',
      badgeColor: 'bg-amber-500/20 text-amber-800',
      href: '/parent-portal',
      allRoutes: false,
      allowedRoutes: ['/parent-portal', '/results', '/timetable', '/mess-management'],
      category: 'PORTAL',
    },
    {
      id: 'RC_STUDENT',
      label: 'Residential College Student',
      subtitle: 'Hostel Room, QR Gate Pass, Mess & Results',
      baseRole: UserRole.CUSTOMER,
      badge: 'HOSTELLER',
      badgeColor: 'bg-purple-500/20 text-purple-800',
      href: '/student-portal',
      allRoutes: false,
      allowedRoutes: ['/student-portal', '/courses', '/timetable', '/results', '/mess-management'],
      category: 'PORTAL',
    },
    {
      id: 'RC_WARDEN',
      label: 'Hostel Warden',
      subtitle: 'Hostel Occupancy, Roll Call, Outing Approvals & Mess',
      baseRole: UserRole.MANAGER,
      badge: 'WARDEN',
      badgeColor: 'bg-teal-500/20 text-teal-800',
      href: '/warden-portal',
      allRoutes: false,
      allowedRoutes: ['/warden-portal', '/hostel', '/hostel-attendance', '/attendance', '/my-hr', '/leave-approvals', '/mess-management', '/hostel-complaints', '/students', '/college-admissions', '/finance/payables'],
      category: 'STAFF',
    },
    {
      id: 'RC_WATCHMAN',
      label: 'Gate Watchman / Security',
      subtitle: 'QR Gate Pass Verification, Student Exit/Return & Visitors',
      baseRole: UserRole.EMPLOYEE,
      badge: 'SECURITY',
      badgeColor: 'bg-slate-800/15 text-slate-900',
      href: '/gate-security',
      allRoutes: false,
      allowedRoutes: ['/gate-security'],
      category: 'STAFF',
    },
  ],
  [IndustryType.HEALTHCARE]: [
    {
      id: 'MED_OWNER',
      label: 'Clinic / Hospital Owner',
      subtitle: 'Practice Governance & Multi-Clinic Revenue',
      baseRole: UserRole.TENANT_OWNER,
      badge: 'OWNER',
      badgeColor: 'bg-purple-500/20 text-purple-700',
      href: '/dashboard',
      allRoutes: true,
      category: 'ADMIN',
    },
    {
      id: 'MED_ADMIN',
      label: 'Hospital Administrator',
      subtitle: 'Clinical Compliance, Billing & Facility Operations',
      baseRole: UserRole.TENANT_ADMIN,
      badge: 'ADMIN',
      badgeColor: 'bg-emerald-500/20 text-emerald-600',
      href: '/dashboard',
      allRoutes: true,
      category: 'ADMIN',
    },
    {
      id: 'MED_CMO',
      label: 'Chief Medical Officer (CMO)',
      subtitle: 'Specialties, Clinical Protocols & Department Heads',
      baseRole: UserRole.MANAGER,
      badge: 'CMO',
      badgeColor: 'bg-cyan-500/20 text-cyan-700',
      href: '/doctors',
      allRoutes: false,
      allowedRoutes: ['/dashboard', '/doctors', '/consultations', '/patients', '/appointments', '/medical-records', '/reports'],
      category: 'STAFF',
    },
    {
      id: 'MED_DOCTOR',
      label: 'Consulting Physician / Doctor',
      subtitle: 'Patient Consultations, EHR & E-Prescriptions',
      baseRole: UserRole.EMPLOYEE,
      badge: 'DOCTOR',
      badgeColor: 'bg-rose-500/20 text-rose-700',
      href: '/consultations',
      allRoutes: false,
      allowedRoutes: ['/consultations', '/patients', '/appointments', '/medical-records', '/prescriptions'],
      category: 'STAFF',
    },
    {
      id: 'MED_PATIENT',
      label: 'Patient (Health Portal)',
      subtitle: 'Medical Records, Lab Tests & Appointments',
      baseRole: UserRole.CUSTOMER,
      badge: 'PORTAL',
      badgeColor: 'bg-blue-500/20 text-blue-700',
      href: '/portal',
      allRoutes: false,
      allowedRoutes: ['/portal', '/appointments'],
      category: 'PORTAL',
    },
  ],
  [IndustryType.REAL_ESTATE]: [
    {
      id: 'RE_OWNER',
      label: 'Brokerage Founder / Owner',
      subtitle: 'Portfolio Assets & Executive Commission P&L',
      baseRole: UserRole.TENANT_OWNER,
      badge: 'OWNER',
      badgeColor: 'bg-purple-500/20 text-purple-700',
      href: '/dashboard',
      allRoutes: true,
      category: 'ADMIN',
    },
    {
      id: 'RE_ADMIN',
      label: 'Real Estate Administrator',
      subtitle: 'Agent Licensing, Escrow Compliance & Closings',
      baseRole: UserRole.TENANT_ADMIN,
      badge: 'ADMIN',
      badgeColor: 'bg-emerald-500/20 text-emerald-600',
      href: '/dashboard',
      allRoutes: true,
      category: 'ADMIN',
    },
    {
      id: 'RE_MANAGER',
      label: 'Managing Broker / Sales Director',
      subtitle: 'Regional Pipelines & Agent Quotas',
      baseRole: UserRole.MANAGER,
      badge: 'MANAGER',
      badgeColor: 'bg-cyan-500/20 text-cyan-700',
      href: '/commissions',
      allRoutes: false,
      allowedRoutes: ['/dashboard', '/deals', '/leads', '/properties', '/listings', '/commissions', '/rental-management', '/reports'],
      category: 'STAFF',
    },
    {
      id: 'RE_AGENT',
      label: 'Licensed Real Estate Agent',
      subtitle: 'Listings, Client Site Visits & Deals',
      baseRole: UserRole.EMPLOYEE,
      badge: 'AGENT',
      badgeColor: 'bg-amber-500/20 text-amber-700',
      href: '/site-visits',
      allRoutes: false,
      allowedRoutes: ['/site-visits', '/leads', '/properties', '/listings', '/deals', '/documents'],
      category: 'STAFF',
    },
    {
      id: 'RE_CLIENT',
      label: 'Property Buyer / Tenant',
      subtitle: 'Saved Properties, Lease Invoices & Offers',
      baseRole: UserRole.CUSTOMER,
      badge: 'PORTAL',
      badgeColor: 'bg-blue-500/20 text-blue-700',
      href: '/portal',
      allRoutes: false,
      allowedRoutes: ['/portal', '/properties', '/documents'],
      category: 'PORTAL',
    },
  ],
  [IndustryType.RETAIL_WHOLESALE]: [
    {
      id: 'RW_OWNER',
      label: 'Retail Enterprise Owner',
      subtitle: 'Multi-Store Chains & Wholesale Channels',
      baseRole: UserRole.TENANT_OWNER,
      badge: 'OWNER',
      badgeColor: 'bg-purple-500/20 text-purple-700',
      href: '/dashboard',
      allRoutes: true,
      category: 'ADMIN',
    },
    {
      id: 'RW_ADMIN',
      label: 'Store Administrator',
      subtitle: 'Store Policies, Cash Drawers & Multi-Branch Admin',
      baseRole: UserRole.TENANT_ADMIN,
      badge: 'ADMIN',
      badgeColor: 'bg-emerald-500/20 text-emerald-600',
      href: '/dashboard',
      allRoutes: true,
      category: 'ADMIN',
    },
    {
      id: 'RW_MANAGER',
      label: 'Inventory & Warehouse Manager',
      subtitle: 'Purchase Orders, SKUs & Low Stock Alerts',
      baseRole: UserRole.MANAGER,
      badge: 'MANAGER',
      badgeColor: 'bg-cyan-500/20 text-cyan-700',
      href: '/low-stock',
      allRoutes: false,
      allowedRoutes: ['/dashboard', '/low-stock', '/pos', '/inventory', '/suppliers', '/purchase-orders', '/barcodes', '/reports'],
      category: 'STAFF',
    },
    {
      id: 'RW_CASHIER',
      label: 'Cashier / POS Associate',
      subtitle: 'Barcode Scanning, Checkout & Receipts',
      baseRole: UserRole.EMPLOYEE,
      badge: 'POS',
      badgeColor: 'bg-blue-500/20 text-blue-700',
      href: '/pos',
      allRoutes: false,
      allowedRoutes: ['/pos', '/barcodes'],
      category: 'STAFF',
    },
    {
      id: 'RW_CUSTOMER',
      label: 'Wholesale Buyer / Loyalty Customer',
      subtitle: 'Orders, Invoices & Dispatch Tracking',
      baseRole: UserRole.CUSTOMER,
      badge: 'PORTAL',
      badgeColor: 'bg-amber-500/20 text-amber-700',
      href: '/portal',
      allRoutes: false,
      allowedRoutes: ['/portal'],
      category: 'PORTAL',
    },
  ],
  [IndustryType.RESTAURANT_HOTEL]: [
    {
      id: 'RH_OWNER',
      label: 'Hospitality Group Owner',
      subtitle: 'F&B Brands, Hotel Suites & P&L',
      baseRole: UserRole.TENANT_OWNER,
      badge: 'OWNER',
      badgeColor: 'bg-purple-500/20 text-purple-700',
      href: '/dashboard',
      allRoutes: true,
      category: 'ADMIN',
    },
    {
      id: 'RH_ADMIN',
      label: 'Hotel & Restaurant Administrator',
      subtitle: 'Property Management & Compliance Admin',
      baseRole: UserRole.TENANT_ADMIN,
      badge: 'ADMIN',
      badgeColor: 'bg-emerald-500/20 text-emerald-600',
      href: '/dashboard',
      allRoutes: true,
      category: 'ADMIN',
    },
    {
      id: 'RH_MANAGER',
      label: 'Restaurant Floor Manager',
      subtitle: 'Table Layouts, Shift Allocations & Reservations',
      baseRole: UserRole.MANAGER,
      badge: 'MANAGER',
      badgeColor: 'bg-cyan-500/20 text-cyan-700',
      href: '/tables',
      allRoutes: false,
      allowedRoutes: ['/dashboard', '/tables', '/reservations', '/menu', '/pos', '/inventory', '/reports'],
      category: 'STAFF',
    },
    {
      id: 'RH_CHEF',
      label: 'Kitchen Head Chef (KDS)',
      subtitle: 'Live Order Tickets, Kitchen Prep & Modifiers',
      baseRole: UserRole.EMPLOYEE,
      badge: 'KITCHEN',
      badgeColor: 'bg-orange-500/20 text-orange-700',
      href: '/kds',
      allRoutes: false,
      allowedRoutes: ['/kds', '/menu'],
      category: 'STAFF',
    },
    {
      id: 'RH_GUEST',
      label: 'Guest / Dining Member',
      subtitle: 'Room Bookings & Table Reservations',
      baseRole: UserRole.CUSTOMER,
      badge: 'PORTAL',
      badgeColor: 'bg-purple-500/20 text-purple-700',
      href: '/portal',
      allRoutes: false,
      allowedRoutes: ['/portal', '/reservations'],
      category: 'PORTAL',
    },
  ],
  [IndustryType.SERVICE_AGENCY]: [
    {
      id: 'SA_OWNER',
      label: 'Agency Managing Partner',
      subtitle: 'Client Portfolios, Equity & Retainer P&L',
      baseRole: UserRole.TENANT_OWNER,
      badge: 'OWNER',
      badgeColor: 'bg-purple-500/20 text-purple-700',
      href: '/dashboard',
      allRoutes: true,
      category: 'ADMIN',
    },
    {
      id: 'SA_ADMIN',
      label: 'Agency Operations Administrator',
      subtitle: 'Team Workspaces, Invoicing & Contracts Admin',
      baseRole: UserRole.TENANT_ADMIN,
      badge: 'ADMIN',
      badgeColor: 'bg-emerald-500/20 text-emerald-600',
      href: '/dashboard',
      allRoutes: true,
      category: 'ADMIN',
    },
    {
      id: 'SA_MANAGER',
      label: 'Project Delivery Manager',
      subtitle: 'Milestones, Retainer Scopes & Timesheets',
      baseRole: UserRole.MANAGER,
      badge: 'MANAGER',
      badgeColor: 'bg-cyan-500/20 text-cyan-700',
      href: '/retainers',
      allRoutes: false,
      allowedRoutes: ['/dashboard', '/retainers', '/projects', '/tasks', '/clients', '/invoices', '/reports'],
      category: 'STAFF',
    },
    {
      id: 'SA_CREATIVE',
      label: 'Senior Designer / Engineer',
      subtitle: 'Billable Client Tasks & Milestone Delivery',
      baseRole: UserRole.EMPLOYEE,
      badge: 'STAFF',
      badgeColor: 'bg-indigo-500/20 text-primary',
      href: '/timesheets',
      allRoutes: false,
      allowedRoutes: ['/timesheets', '/tasks', '/projects'],
      category: 'STAFF',
    },
    {
      id: 'SA_CLIENT',
      label: 'Client Stakeholder',
      subtitle: 'Deliverables Review, Sign-offs & Invoices',
      baseRole: UserRole.CUSTOMER,
      badge: 'PORTAL',
      badgeColor: 'bg-blue-500/20 text-blue-700',
      href: '/portal',
      allRoutes: false,
      allowedRoutes: ['/portal', '/invoices'],
      category: 'PORTAL',
    },
  ],
  [IndustryType.CUSTOM]: [],
};
