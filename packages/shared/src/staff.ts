import { z } from 'zod';
import { UserRole } from './enums';
import { fromMinorUnits, toMinorUnits } from './finance';

// ============================================================================
// BusinessOS — Institutional Staff & Faculty Provisioning, Credentials & HR
// Supports Owner/Admin creation with full HR/Academic/Hostel/Payroll profiles,
// login credentials (email + password), welcome mail dispatch & RBAC enforcement.
// ============================================================================

export type StaffCategoryGroup =
  | 'TEACHING_FACULTY'
  | 'ACADEMIC_ADMIN'
  | 'HOSTEL_WARDEN'
  | 'SECURITY_GATE'
  | 'FINANCE_ACCOUNTS'
  | 'MEDICAL_COUNSELLOR'
  | 'SUPPORT_OPS'
  | 'GENERAL_STAFF';

export type StaffAccountStatus = 'ACTIVE' | 'SUSPENDED' | 'ON_LEAVE' | 'LOCKED' | 'EXITED';
export type EmploymentType = 'FULL_TIME' | 'PART_TIME' | 'VISITING' | 'CONTRACT' | 'PROBATION';
export type DutyShift = 'MORNING' | 'EVENING' | 'NIGHT' | 'GENERAL';

export type HostelRoleCategory =
  | 'CHIEF_WARDEN'
  | 'HOSTEL_WARDEN'
  | 'ASSISTANT_WARDEN'
  | 'HOSTEL_SUPERVISOR'
  | 'SECURITY_GUARD'
  | 'CLEANING_STAFF'
  | 'MAINTENANCE_TECHNICIAN'
  | 'MEDICAL_FIRST_AID';

export interface IStaffMailDispatch {
  id: string;
  tenantId: string;
  staffId: string;
  employeeCode: string;
  recipientEmail: string;
  recipientName: string;
  mailType: 'ONBOARDING_CREDENTIALS' | 'PASSWORD_RESET' | 'ACCOUNT_STATUS' | 'ROLE_UPDATED';
  subject: string;
  bodyText: string;
  workspaceUrl: string;
  sentBy: string;
  sentAt: string;
  status: 'QUEUED' | 'DISPATCHED';
  includesTempPassword: boolean;
}

export interface IStaffAuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  actorRole: string;
  action: 'CREATED' | 'UPDATED' | 'PASSWORD_RESET' | 'STATUS_CHANGED' | 'MAIL_SENT' | 'LOGIN_VERIFIED';
  targetStaffId: string;
  details: string;
}

export interface IStaffFacultyProfile {
  id: string;
  tenantId: string;
  userId: string;
  employeeCode: string;

  // Identity & Contact
  firstName: string;
  lastName: string;
  fullName: string;
  workEmail: string;
  personalEmail?: string;
  phone: string;
  alternatePhone?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  dateOfBirth?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER';
  bloodGroup?: string;
  address?: string;

  // Authentication & Mail Provisioning
  passwordHash: string;
  mustChangePassword: boolean;
  accountStatus: StaffAccountStatus;
  lastPasswordResetAt?: string;
  lastLoginAt?: string;
  welcomeMailSent: boolean;
  lastMailSentAt?: string;

  // RBAC & Portal Routing
  staffCategory: StaffCategoryGroup;
  baseRole: UserRole;
  previewRoleId: string;
  designation: string;
  department: string;
  branchId: string;
  branchName: string;
  reportingManager?: string;
  allowedModules: string[];

  // Teaching & Academic Details
  qualification?: string;
  specialization?: string;
  experienceYears?: number;
  subjectsTaught: string[];
  assignedStreams: string[];
  assignedBatches: string[];
  isClassTeacher: boolean;
  classTeacherFor?: string;
  maxWeeklyPeriods: number;
  workingHoursStart: string;
  workingHoursEnd: string;
  canInvigilateExams: boolean;
  canVerifyMarks: boolean;
  teacherRefId?: string;

  // Campus & Hostel Assignment
  hostelRoleCategory?: HostelRoleCategory;
  hostelBuildingId?: string;
  hostelBuildingName?: string;
  dutyShift: DutyShift;
  weeklyOff: string;
  isEscalationContact: boolean;
  hostelStaffRefId?: string;

  // HR, Statutory & Payroll Profile
  employmentType: EmploymentType;
  dateOfJoining: string;
  panNumber?: string;
  aadhaarLast4?: string;
  epfUan?: string;
  bankName?: string;
  bankAccountMasked?: string;
  ifscCode?: string;
  basicPay: number;
  hra: number;
  da: number;
  teachingAllowance: number;
  hostelDutyAllowance: number;
  nightDutyAllowance: number;
  transportAllowance: number;
  otherEarnings: number;
  epfEmployeePct: number;
  esiEmployeePct: number;
  professionalTax: number;
  tdsMonthly: number;
  salaryStructureId?: string;

  // Governance & Audit
  createdBy: string;
  createdByRole: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// ZOD VALIDATION SCHEMAS (Admin / Owner Provisioning & Password Policy)
// ============================================================================

export const StaffPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(100)
  .regex(/[A-Z]/, 'Include at least 1 uppercase letter')
  .regex(/[a-z]/, 'Include at least 1 lowercase letter')
  .regex(/[0-9]/, 'Include at least 1 numeric digit');

export const CreateStaffFacultySchema = z.object({
  employeeCode: z
    .string()
    .trim()
    .min(2, 'Employee code must be at least 2 characters (or leave blank to auto-generate)')
    .max(32)
    .optional(),
  firstName: z.string().trim().min(2, 'First name required').max(60),
  lastName: z.string().trim().min(1, 'Last name required').max(60),
  workEmail: z.string().trim().email('Valid work email required').toLowerCase(),
  personalEmail: z.string().trim().email().toLowerCase().optional().or(z.literal('')),
  phone: z.string().trim().min(7, 'Valid phone number required').max(24),
  alternatePhone: z.string().trim().max(24).optional(),
  emergencyContactName: z.string().trim().max(80).optional(),
  emergencyContactPhone: z.string().trim().max(24).optional(),
  dateOfBirth: z.string().trim().optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
  bloodGroup: z.string().trim().max(10).optional(),
  address: z.string().trim().max(300).optional(),

  password: StaffPasswordSchema,
  mustChangePassword: z.boolean().default(true),
  sendWelcomeMail: z.boolean().default(true),
  accountStatus: z.enum(['ACTIVE', 'SUSPENDED', 'ON_LEAVE', 'LOCKED', 'EXITED']).default('ACTIVE'),

  staffCategory: z.enum([
    'TEACHING_FACULTY',
    'ACADEMIC_ADMIN',
    'HOSTEL_WARDEN',
    'SECURITY_GATE',
    'FINANCE_ACCOUNTS',
    'MEDICAL_COUNSELLOR',
    'SUPPORT_OPS',
    'GENERAL_STAFF',
  ]),
  baseRole: z
    .nativeEnum(UserRole)
    .refine((r) => r !== UserRole.SUPER_ADMIN && r !== UserRole.CUSTOMER, {
      message: 'Staff role must be TENANT_OWNER, TENANT_ADMIN, MANAGER, or EMPLOYEE',
    }),
  previewRoleId: z.string().trim().min(2, 'Assigned Portal & Access role is required').default('STAFF'),
  designation: z.string().trim().min(2, 'Designation required').max(80),
  department: z.string().trim().min(2, 'Department required').max(80),
  branchId: z.string().trim().default('HQ-01'),
  branchName: z.string().trim().default('Main Campus'),
  reportingManager: z.string().trim().optional(),
  allowedModules: z.array(z.string()).default([]),

  // Academic fields
  qualification: z.string().trim().optional(),
  specialization: z.string().trim().optional(),
  experienceYears: z.number().min(0).max(60).optional(),
  subjectsTaught: z.array(z.string()).default([]),
  assignedStreams: z.array(z.string()).default([]),
  assignedBatches: z.array(z.string()).default([]),
  isClassTeacher: z.boolean().default(false),
  classTeacherFor: z.string().trim().optional(),
  maxWeeklyPeriods: z.number().int().min(0).max(50).default(24),
  workingHoursStart: z.string().default('08:30'),
  workingHoursEnd: z.string().default('16:30'),
  canInvigilateExams: z.boolean().default(true),
  canVerifyMarks: z.boolean().default(false),

  // Campus / Hostel
  hostelRoleCategory: z
    .enum([
      'CHIEF_WARDEN',
      'HOSTEL_WARDEN',
      'ASSISTANT_WARDEN',
      'HOSTEL_SUPERVISOR',
      'SECURITY_GUARD',
      'CLEANING_STAFF',
      'MAINTENANCE_TECHNICIAN',
      'MEDICAL_FIRST_AID',
    ])
    .optional(),
  hostelBuildingId: z.string().optional(),
  hostelBuildingName: z.string().optional(),
  dutyShift: z.enum(['MORNING', 'EVENING', 'NIGHT', 'GENERAL']).default('GENERAL'),
  weeklyOff: z.string().default('Sunday'),
  isEscalationContact: z.boolean().default(false),

  // HR & Payroll
  employmentType: z.enum(['FULL_TIME', 'PART_TIME', 'VISITING', 'CONTRACT', 'PROBATION']).default('FULL_TIME'),
  dateOfJoining: z.string().trim().min(4),
  panNumber: z.string().trim().max(20).optional(),
  aadhaarLast4: z.string().trim().max(4).optional(),
  epfUan: z.string().trim().max(20).optional(),
  bankName: z.string().trim().max(80).optional(),
  bankAccountMasked: z.string().trim().max(30).optional(),
  ifscCode: z.string().trim().max(20).optional(),
  basicPay: z.number().min(0).default(0),
  hra: z.number().min(0).default(0),
  da: z.number().min(0).default(0),
  teachingAllowance: z.number().min(0).default(0),
  hostelDutyAllowance: z.number().min(0).default(0),
  nightDutyAllowance: z.number().min(0).default(0),
  transportAllowance: z.number().min(0).default(0),
  otherEarnings: z.number().min(0).default(0),
  epfEmployeePct: z.number().min(0).max(24).default(12),
  esiEmployeePct: z.number().min(0).max(10).default(0),
  professionalTax: z.number().min(0).default(200),
  tdsMonthly: z.number().min(0).default(0),
});

export const UpdateStaffFacultySchema = CreateStaffFacultySchema.omit({ password: true }).partial();

export const ResetStaffPasswordSchema = z.object({
  newPassword: StaffPasswordSchema,
  mustChangePassword: z.boolean().default(true),
  sendMail: z.boolean().default(true),
  reason: z.string().trim().max(200).optional(),
});

// ============================================================================
// DETERMINISTIC HELPERS (RBAC Guard, Password Policy, Salary, Onboarding Mail)
// ============================================================================

/** Only Tenant Owners and Tenant Admins may create staff/faculty or reset credentials. */
export function canManageStaffProvisioning(
  baseRole: UserRole | string | undefined | null,
  previewRoleId?: string | null
): boolean {
  if (previewRoleId) {
    if (previewRoleId === 'SUPER_ADMIN') return true;
    if (previewRoleId.endsWith('_OWNER') || previewRoleId.endsWith('_ADMIN')) return true;
    return false;
  }
  return (
    baseRole === UserRole.SUPER_ADMIN ||
    baseRole === UserRole.TENANT_OWNER ||
    baseRole === UserRole.TENANT_ADMIN
  );
}

export function evaluatePasswordStrength(pwd: string): {
  valid: boolean;
  score: number;
  label: 'WEAK' | 'MEDIUM' | 'STRONG';
  checks: { len8: boolean; upper: boolean; lower: boolean; digit: boolean; symbol: boolean };
} {
  const len8 = pwd.length >= 8;
  const upper = /[A-Z]/.test(pwd);
  const lower = /[a-z]/.test(pwd);
  const digit = /[0-9]/.test(pwd);
  const symbol = /[^A-Za-z0-9]/.test(pwd);
  const score = [len8, upper, lower, digit, symbol].filter(Boolean).length;
  return {
    valid: len8 && upper && lower && digit,
    score,
    label: score >= 5 ? 'STRONG' : score >= 4 ? 'MEDIUM' : 'WEAK',
    checks: { len8, upper, lower, digit, symbol },
  };
}

export function generateStrongStaffPassword(seedHint = 'Staff'): string {
  const clean = seedHint.replace(/[^A-Za-z]/g, '').slice(0, 4);
  const prefix = (clean ? clean[0].toUpperCase() + clean.slice(1).toLowerCase() : 'Camp');
  const num = String(1000 + Math.floor(Math.random() * 8999));
  const specials = ['@', '#', '!', '$'];
  const sym = specials[Math.floor(Math.random() * specials.length)];
  return `${prefix}${sym}${num}Erp`;
}

/** Deterministic salted FNV-1a password digest for simulated client-side credential checks. */
export function hashDemoCredentialPassword(email: string, password: string): string {
  const payload = `BOS-CRED-V1|${email.trim().toLowerCase()}|${password}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + (i << 1);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `bos$${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export function verifyDemoCredentialPassword(email: string, password: string, expectedHash: string): boolean {
  return hashDemoCredentialPassword(email, password) === expectedHash;
}

export function deriveNetSalaryEstimate(p: {
  basicPay: number;
  hra: number;
  da: number;
  teachingAllowance: number;
  hostelDutyAllowance: number;
  nightDutyAllowance: number;
  transportAllowance: number;
  otherEarnings: number;
  epfEmployeePct: number;
  esiEmployeePct: number;
  professionalTax: number;
  tdsMonthly: number;
}): { grossEarnings: number; totalDeductions: number; netPay: number } {
  const grossMinor =
    toMinorUnits(p.basicPay) +
    toMinorUnits(p.hra) +
    toMinorUnits(p.da) +
    toMinorUnits(p.teachingAllowance) +
    toMinorUnits(p.hostelDutyAllowance) +
    toMinorUnits(p.nightDutyAllowance) +
    toMinorUnits(p.transportAllowance) +
    toMinorUnits(p.otherEarnings);
  const epfMinor = Math.round((toMinorUnits(p.basicPay) * p.epfEmployeePct) / 100);
  const esiMinor = Math.round((grossMinor * p.esiEmployeePct) / 100);
  const dedMinor = epfMinor + esiMinor + toMinorUnits(p.professionalTax) + toMinorUnits(p.tdsMonthly);
  const netMinor = Math.max(0, grossMinor - dedMinor);
  return {
    grossEarnings: fromMinorUnits(grossMinor),
    totalDeductions: fromMinorUnits(dedMinor),
    netPay: fromMinorUnits(netMinor),
  };
}

export function buildOnboardingCredentialEmail(params: {
  institutionName: string;
  workspaceDomain: string;
  fullName: string;
  employeeCode: string;
  workEmail: string;
  password: string;
  roleLabel: string;
  designation: string;
  department: string;
  portalPath: string;
  createdBy: string;
  mustChangePassword: boolean;
  isReset?: boolean;
}): { subject: string; bodyText: string } {
  const loginUrl = `https://${params.workspaceDomain.replace(/^https?:\/\//, '')}/login`;
  const subject = params.isReset
    ? `[${params.institutionName}] Password Reset — Staff/Faculty Portal Access (${params.employeeCode})`
    : `[${params.institutionName}] Welcome Aboard — Your ERP Account Credentials (${params.employeeCode})`;

  const lines = [
    `Dear ${params.fullName},`,
    '',
    params.isReset
      ? `Your ${params.institutionName} ERP login password has been reset by ${params.createdBy}.`
      : `Your official staff/faculty portal account at ${params.institutionName} has been provisioned by ${params.createdBy}.`,
    '',
    'ACCOUNT & WORKSPACE CREDENTIALS',
    '------------------------------------------------------------',
    `Employee Code   : ${params.employeeCode}`,
    `Designation     : ${params.designation} (${params.department})`,
    `Assigned Role   : ${params.roleLabel} (Portal: ${params.portalPath})`,
    `Portal Login URL: ${loginUrl}`,
    `Login Email     : ${params.workEmail}`,
    `Password        : ${params.password}`,
    `Security Policy : ${params.mustChangePassword ? 'Change password required on first sign-in' : 'Ready for direct sign-in'}`,
    '------------------------------------------------------------',
    '',
    'For security, please do not share these credentials. Contact the Principal / HR Admin desk if you notice any discrepancy.',
    '',
    'Regards,',
    `${params.institutionName} Administration`,
  ];

  return {
    subject,
    bodyText: lines.join('\n'),
  };
}
