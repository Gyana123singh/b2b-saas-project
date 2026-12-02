import { z } from 'zod';
import {
  CustomFieldType,
  IndustryType,
  SubscriptionPlanTier,
  UserRole,
  WorkflowActionType,
  WorkflowTriggerType,
} from '@/types/domain';

const phoneRegex = /^[+]?[\d\s()-]{7,20}$/;

const nonNegativeNumStr = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .refine((v) => !Number.isNaN(Number(v)) && Number(v) >= 0, `${label} must be 0 or greater`);

const positiveNumStr = (label: string, max?: number) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .refine((v) => !Number.isNaN(Number(v)) && Number(v) > 0, `${label} must be greater than 0`)
    .refine((v) => (max === undefined ? true : Number(v) <= max), `${label} cannot exceed ${max}`);

export const LoginSchema = z.object({
  email: z.string().trim().email('Enter a valid work email').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const RegisterSchema = z
  .object({
    firstName: z.string().trim().min(2, 'First name must be at least 2 characters').max(50),
    lastName: z.string().trim().min(2, 'Last name must be at least 2 characters').max(50),
    email: z.string().trim().email('Enter a valid email address').toLowerCase(),
    phone: z.string().trim().regex(phoneRegex, 'Enter a valid phone number'),
    businessName: z.string().trim().min(2, 'Business name is required').max(100),
    industry: z.nativeEnum(IndustryType),
    password: z
      .string()
      .min(8, 'Minimum 8 characters')
      .regex(/[A-Z]/, 'Include at least 1 uppercase letter')
      .regex(/[0-9]/, 'Include at least 1 number'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const ForgotPasswordSchema = z.object({
  email: z.string().trim().email('Enter a registered email address').toLowerCase(),
});

export const OtpResetSchema = z
  .object({
    otp: z.string().trim().length(6, 'Enter the 6-digit verification code').regex(/^\d{6}$/, 'OTP must be 6 digits'),
    newPassword: z
      .string()
      .min(8, 'Minimum 8 characters')
      .regex(/[A-Z]/, 'Include at least 1 uppercase letter')
      .regex(/[0-9]/, 'Include at least 1 number'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const LeadSchema = z.object({
  name: z.string().trim().min(2, 'Lead name is required').max(80),
  company: z.string().trim().min(2, 'Organization / client is required').max(80),
  email: z.string().trim().email('Enter a valid email'),
  phone: z.string().trim().regex(phoneRegex, 'Enter a valid phone number'),
  value: nonNegativeNumStr('Deal value'),
  source: z.enum(['Website', 'Referral', 'Partner', 'Outbound', 'Social']),
  priority: z.enum(['HIGH', 'MEDIUM', 'LOW']),
});

export const DealSchema = z.object({
  title: z.string().trim().min(3, 'Deal title is required').max(100),
  company: z.string().trim().min(2, 'Account name is required'),
  amount: positiveNumStr('Deal amount'),
  stage: z.enum(['DISCOVERY', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST']),
  closeDate: z.string().trim().min(4, 'Target close date is required'),
});

export const ContactSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required'),
  company: z.string().trim().min(2, 'Company is required'),
  title: z.string().trim().min(2, 'Job title is required'),
  email: z.string().trim().email('Enter a valid email'),
  phone: z.string().trim().regex(phoneRegex, 'Enter a valid phone number'),
  stage: z.enum(['LEAD', 'CUSTOMER', 'CHAMPION', 'PARTNER']),
});

export const EmployeeInviteSchema = z.object({
  firstName: z.string().trim().min(2, 'First name is required'),
  lastName: z.string().trim().min(2, 'Last name is required'),
  email: z.string().trim().email('Valid email required'),
  role: z.nativeEnum(UserRole).refine((r) => r !== UserRole.SUPER_ADMIN, {
    message: 'Cannot invite platform super admin',
  }),
  department: z.string().trim().min(2, 'Department is required'),
  title: z.string().trim().min(2, 'Designation is required'),
});

export const StaffProvisionSchema = EmployeeInviteSchema.extend({
  phone: z.string().trim().regex(phoneRegex, 'Valid phone required'),
  previewRoleId: z.string().trim().default('RC_TEACHER'),
  staffCategory: z.string().trim().default('TEACHING_FACULTY'),
  subjectsCsv: z.string().optional(),
  hostelBuilding: z.string().optional(),
  basicPay: z.string().optional(),
  password: z
    .string()
    .min(8, 'Password must be >= 8 characters')
    .regex(/[A-Z]/, 'Include uppercase letter')
    .regex(/[a-z]/, 'Include lowercase letter')
    .regex(/[0-9]/, 'Include numeric digit'),
  sendWelcomeMail: z.boolean().default(true),
  mustChangePassword: z.boolean().default(true),
});

export const BranchSchema = z.object({
  name: z.string().trim().min(2, 'Branch name is required'),
  code: z
    .string()
    .trim()
    .min(2, 'Code must be 2–12 chars')
    .max(12)
    .regex(/^[A-Za-z0-9-]+$/, 'Alphanumeric and dashes only'),
  city: z.string().trim().min(2, 'City is required'),
  address: z.string().trim().min(4, 'Address is required'),
  phone: z.string().trim().regex(phoneRegex, 'Valid phone number required'),
});

export const CustomFieldSchema = z
  .object({
    module: z.string().trim().min(2, 'Target module is required'),
    entityName: z.string().trim().min(2, 'Entity name is required'),
    name: z.string().trim().min(2, 'Display label is required').max(60),
    fieldKey: z
      .string()
      .trim()
      .min(2)
      .max(40)
      .regex(/^[a-zA-Z0-9_]+$/, 'Alphanumeric and underscores only'),
    fieldType: z.nativeEnum(CustomFieldType),
    required: z.boolean(),
    optionsCsv: z.string().optional(),
    min: z.string().optional(),
    max: z.string().optional(),
    defaultValue: z.string().optional(),
  })
  .refine(
    (d) => {
      if (
        d.fieldType === CustomFieldType.DROPDOWN ||
        d.fieldType === CustomFieldType.MULTISELECT ||
        d.fieldType === CustomFieldType.RADIO
      ) {
        return Boolean(d.optionsCsv && d.optionsCsv.split(',').filter((x) => x.trim()).length >= 2);
      }
      return true;
    },
    {
      message: 'Provide at least 2 comma-separated options for choice fields',
      path: ['optionsCsv'],
    }
  );

export const StudentAdmissionSchema = z.object({
  name: z.string().trim().min(2, 'Student full name is required'),
  email: z.string().trim().email('Valid email required'),
  batch: z.string().trim().min(2, 'Batch / class is required'),
  course: z.string().trim().min(2, 'Program is required'),
  guardianName: z.string().trim().min(2, 'Guardian name is required'),
  guardianPhone: z.string().trim().regex(phoneRegex, 'Valid guardian phone required'),
});

export const FeePaymentSchema = z.object({
  amount: positiveNumStr('Payment amount'),
  mode: z.enum(['UPI', 'CARD', 'CASH', 'NET_BANKING', 'CHEQUE']),
  reference: z.string().trim().min(3, 'Reference / receipt number required'),
});

export const HomeworkAssignmentSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120),
  classLabel: z.string().trim().min(2, 'Class is required'),
  maxMarks: positiveNumStr('Max marks', 500),
  dueDate: z.string().trim().min(4, 'Due date is required'),
  instructions: z.string().trim().min(8, 'Provide clear assignment instructions'),
});

export const PatientSchema = z.object({
  name: z.string().trim().min(2, 'Patient name is required'),
  dob: z.string().trim().min(4, 'Date of birth is required'),
  bloodGroup: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']),
  phone: z.string().trim().regex(phoneRegex, 'Valid phone required'),
  primaryDoctor: z.string().trim().min(2, 'Attending physician required'),
  diagnosis: z.string().trim().min(2, 'Initial clinical note required'),
});

export const PrescriptionSchema = z.object({
  patientId: z.string().min(1, 'Select a patient'),
  medication: z.string().trim().min(2, 'Medication name & strength required'),
  dosage: z.string().trim().min(2, 'Dosage required (e.g. 500mg)'),
  frequency: z.string().trim().min(2, 'Frequency required (e.g. Twice daily)'),
  duration: z.string().trim().min(2, 'Duration required (e.g. 7 days)'),
  notes: z.string().optional(),
});

export const AppointmentSchema = z.object({
  patientName: z.string().trim().min(2, 'Patient name required'),
  doctorName: z.string().trim().min(2, 'Physician required'),
  suite: z.string().trim().min(2, 'Clinic suite required'),
  date: z.string().trim().min(4, 'Date required'),
  time: z.string().trim().min(3, 'Time required'),
  reason: z.string().trim().min(3, 'Visit reason required'),
});

export const PropertySchema = z.object({
  title: z.string().trim().min(4, 'Property title is required'),
  category: z.enum(['Commercial', 'Residential', 'Industrial', 'Land']),
  location: z.string().trim().min(3, 'Location is required'),
  price: positiveNumStr('Price'),
  areaSqFt: positiveNumStr('Area (sq ft)'),
  units: positiveNumStr('Units'),
  listingType: z.enum(['SALE', 'LEASE']),
});

export const SiteVisitSchema = z.object({
  propertyId: z.string().min(1, 'Select a property'),
  clientName: z.string().trim().min(2, 'Client name is required'),
  brokerName: z.string().trim().min(2, 'Assigned broker is required'),
  dateTime: z.string().trim().min(4, 'Date & time required'),
  notes: z.string().optional(),
});

export const ProductSchema = z.object({
  sku: z.string().trim().min(3, 'SKU is required').max(30),
  name: z.string().trim().min(2, 'Product name is required'),
  category: z.enum(['Beverages', 'Electronics', 'Apparel', 'Medical', 'Supplies']),
  price: positiveNumStr('Price'),
  stock: nonNegativeNumStr('Stock quantity'),
  lowStockThreshold: positiveNumStr('Low stock threshold'),
  warehouse: z.string().trim().min(2, 'Warehouse is required'),
});

export const ReservationSchema = z.object({
  guestName: z.string().trim().min(2, 'Guest name is required'),
  phone: z.string().trim().regex(phoneRegex, 'Valid phone required'),
  partySize: positiveNumStr('Party size', 30),
  tableId: z.string().min(1, 'Select a table'),
  timeSlot: z.string().trim().min(3, 'Reservation time required'),
  notes: z.string().optional(),
});

export const ClientSchema = z.object({
  name: z.string().trim().min(2, 'Client name is required'),
  industry: z.string().trim().min(2, 'Client sector is required'),
  monthlyRetainer: nonNegativeNumStr('Monthly retainer'),
  accountLead: z.string().trim().min(2, 'Account lead is required'),
  email: z.string().trim().email('Valid email required'),
});

export const ProjectTaskSchema = z.object({
  title: z.string().trim().min(3, 'Task title is required'),
  project: z.string().trim().min(2, 'Project is required'),
  priority: z.enum(['URGENT', 'HIGH', 'MEDIUM', 'LOW']),
  assignee: z.string().trim().min(2, 'Assignee required'),
  dueDate: z.string().trim().min(3, 'Due date required'),
});

export const TimesheetSchema = z.object({
  clientProject: z.string().trim().min(2, 'Client & project required'),
  hours: positiveNumStr('Hours', 24),
  ratePerHour: nonNegativeNumStr('Hourly rate'),
  description: z.string().trim().min(4, 'Work summary required'),
  billable: z.boolean(),
});

export const CalendarEventSchema = z.object({
  title: z.string().trim().min(2, 'Event title required'),
  type: z.enum(['MEETING', 'CALL', 'VISIT', 'DEADLINE', 'SYNC']),
  date: z.string().trim().min(4, 'Date required'),
  time: z.string().trim().min(3, 'Time required'),
  location: z.string().trim().min(2, 'Location / channel required'),
  notes: z.string().optional(),
});

export const WorkflowRuleSchema = z.object({
  name: z.string().trim().min(3, 'Workflow name is required'),
  trigger: z.nativeEnum(WorkflowTriggerType),
  condition: z.string().trim().min(3, 'Condition is required'),
  action: z.nativeEnum(WorkflowActionType),
});

export const SuperAdminModuleSchema = z.object({
  name: z.string().trim().min(2, 'Module name required'),
  code: z
    .string()
    .trim()
    .min(2)
    .max(30)
    .regex(/^[A-Z0-9_]+$/, 'Use UPPER_SNAKE_CASE'),
  industry: z.nativeEnum(IndustryType),
  tier: z.enum([
    SubscriptionPlanTier.STARTER,
    SubscriptionPlanTier.GROWTH,
    SubscriptionPlanTier.ENTERPRISE,
  ]),
  description: z.string().trim().min(6, 'Description required'),
});

export const WhiteLabelBrandingSchema = z.object({
  enabled: z.boolean(),
  appName: z.string().trim().min(2, 'App display name must be 2–28 chars').max(28, 'Max 28 characters'),
  tagline: z.string().trim().min(2, 'Tagline is required').max(80),
  customDomain: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^$|^(?!-)[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+$/, 'Use valid hostname (e.g. portal.company.com)'),
  primaryColor: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/, 'Use 6-digit hex color like #4F46E5'),
  secondaryColor: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/, 'Use 6-digit hex color like #0F172A'),
  welcomeHeadline: z.string().trim().min(3, 'Welcome headline required').max(120),
  welcomeDescription: z.string().trim().min(6, 'Business copy required').max(300),
  supportEmail: z.string().trim().email('Valid support email required').toLowerCase(),
  footerText: z.string().trim().min(2, 'Footer text required').max(140),
  customerLabel: z.string().trim().min(2, 'Required').max(24),
  staffLabel: z.string().trim().min(2, 'Required').max(24),
  workspaceLabel: z.string().trim().min(2, 'Required').max(24),
  hidePlatformBadge: z.boolean(),
});
