import { Document, Schema, model } from 'mongoose';
import { UserRole } from '@businessos/shared';
import { tenantIsolationPlugin } from '../plugins/tenant-isolation.plugin';

export interface IStaffProfileDocument extends Document {
  tenantId: Schema.Types.ObjectId;
  userId: Schema.Types.ObjectId;
  membershipId: Schema.Types.ObjectId;
  employeeCode: string;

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

  mustChangePassword: boolean;
  accountStatus: 'ACTIVE' | 'SUSPENDED' | 'ON_LEAVE' | 'LOCKED' | 'EXITED';
  lastPasswordResetAt?: string;
  welcomeMailSent: boolean;
  lastMailSentAt?: string;

  staffCategory: string;
  baseRole: UserRole;
  previewRoleId: string;
  designation: string;
  department: string;
  branchId: string;
  branchName: string;
  reportingManager?: string;
  allowedModules: string[];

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

  hostelRoleCategory?: string;
  hostelBuildingId?: string;
  hostelBuildingName?: string;
  dutyShift: 'MORNING' | 'EVENING' | 'NIGHT' | 'GENERAL';
  weeklyOff: string;
  isEscalationContact: boolean;
  hostelStaffRefId?: string;

  employmentType: 'FULL_TIME' | 'PART_TIME' | 'VISITING' | 'CONTRACT' | 'PROBATION';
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

  createdBy: string;
  createdByRole: string;
}

const StaffProfileSchema = new Schema<IStaffProfileDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    membershipId: { type: Schema.Types.ObjectId, ref: 'TenantMembership', required: true },
    employeeCode: { type: String, required: true, uppercase: true, trim: true },

    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    fullName: { type: String, required: true, trim: true },
    workEmail: { type: String, required: true, lowercase: true, trim: true },
    personalEmail: { type: String, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    alternatePhone: { type: String },
    emergencyContactName: { type: String },
    emergencyContactPhone: { type: String },
    dateOfBirth: { type: String },
    gender: { type: String, enum: ['MALE', 'FEMALE', 'OTHER'] },
    bloodGroup: { type: String },
    address: { type: String },

    mustChangePassword: { type: Boolean, default: true },
    accountStatus: {
      type: String,
      enum: ['ACTIVE', 'SUSPENDED', 'ON_LEAVE', 'LOCKED', 'EXITED'],
      default: 'ACTIVE',
      index: true,
    },
    lastPasswordResetAt: { type: String },
    welcomeMailSent: { type: Boolean, default: false },
    lastMailSentAt: { type: String },

    staffCategory: { type: String, required: true, index: true },
    baseRole: { type: String, enum: Object.values(UserRole), required: true },
    previewRoleId: { type: String, required: true },
    designation: { type: String, required: true },
    department: { type: String, required: true, index: true },
    branchId: { type: String, default: 'HQ-01' },
    branchName: { type: String, default: 'Main Campus' },
    reportingManager: { type: String },
    allowedModules: { type: [String], default: [] },

    qualification: { type: String },
    specialization: { type: String },
    experienceYears: { type: Number },
    subjectsTaught: { type: [String], default: [] },
    assignedStreams: { type: [String], default: [] },
    assignedBatches: { type: [String], default: [] },
    isClassTeacher: { type: Boolean, default: false },
    classTeacherFor: { type: String },
    maxWeeklyPeriods: { type: Number, default: 24 },
    workingHoursStart: { type: String, default: '08:30' },
    workingHoursEnd: { type: String, default: '16:30' },
    canInvigilateExams: { type: Boolean, default: true },
    canVerifyMarks: { type: Boolean, default: false },
    teacherRefId: { type: String },

    hostelRoleCategory: { type: String },
    hostelBuildingId: { type: String },
    hostelBuildingName: { type: String },
    dutyShift: { type: String, enum: ['MORNING', 'EVENING', 'NIGHT', 'GENERAL'], default: 'GENERAL' },
    weeklyOff: { type: String, default: 'Sunday' },
    isEscalationContact: { type: Boolean, default: false },
    hostelStaffRefId: { type: String },

    employmentType: {
      type: String,
      enum: ['FULL_TIME', 'PART_TIME', 'VISITING', 'CONTRACT', 'PROBATION'],
      default: 'FULL_TIME',
    },
    dateOfJoining: { type: String, required: true },
    panNumber: { type: String },
    aadhaarLast4: { type: String },
    epfUan: { type: String },
    bankName: { type: String },
    bankAccountMasked: { type: String },
    ifscCode: { type: String },
    basicPay: { type: Number, default: 0 },
    hra: { type: Number, default: 0 },
    da: { type: Number, default: 0 },
    teachingAllowance: { type: Number, default: 0 },
    hostelDutyAllowance: { type: Number, default: 0 },
    nightDutyAllowance: { type: Number, default: 0 },
    transportAllowance: { type: Number, default: 0 },
    otherEarnings: { type: Number, default: 0 },
    epfEmployeePct: { type: Number, default: 12 },
    esiEmployeePct: { type: Number, default: 0 },
    professionalTax: { type: Number, default: 200 },
    tdsMonthly: { type: Number, default: 0 },

    createdBy: { type: String, required: true },
    createdByRole: { type: String, required: true },
  },
  { timestamps: true }
);

StaffProfileSchema.plugin(tenantIsolationPlugin);
StaffProfileSchema.index({ tenantId: 1, workEmail: 1 }, { unique: true });
StaffProfileSchema.index({ tenantId: 1, employeeCode: 1 }, { unique: true });
export const StaffProfileModel = model<IStaffProfileDocument>('StaffProfile', StaffProfileSchema);

const StaffMailDispatchSchema = new Schema(
  {
    staffId: { type: String, required: true, index: true },
    employeeCode: { type: String, required: true },
    recipientEmail: { type: String, required: true },
    recipientName: { type: String, required: true },
    mailType: {
      type: String,
      enum: ['ONBOARDING_CREDENTIALS', 'PASSWORD_RESET', 'ACCOUNT_STATUS', 'ROLE_UPDATED'],
      required: true,
    },
    subject: { type: String, required: true },
    bodyText: { type: String, required: true },
    workspaceUrl: { type: String, required: true },
    sentBy: { type: String, required: true },
    sentAt: { type: String, required: true },
    status: { type: String, enum: ['QUEUED', 'DISPATCHED'], default: 'DISPATCHED' },
    includesTempPassword: { type: Boolean, default: false },
  },
  { timestamps: true }
);
StaffMailDispatchSchema.plugin(tenantIsolationPlugin);
export const StaffMailDispatchModel = model('StaffMailDispatch', StaffMailDispatchSchema);

const StaffAuditLogSchema = new Schema(
  {
    timestamp: { type: String, required: true, index: true },
    actor: { type: String, required: true },
    actorRole: { type: String, required: true },
    action: { type: String, required: true },
    targetStaffId: { type: String, required: true, index: true },
    details: { type: String, required: true },
  },
  { timestamps: true }
);
StaffAuditLogSchema.plugin(tenantIsolationPlugin);
export const StaffAuditLogModel = model('StaffAuditLog', StaffAuditLogSchema);
