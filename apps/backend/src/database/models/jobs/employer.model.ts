import { Document, Schema, model } from 'mongoose';
import { EmployerVerificationStatus, JobSubscriptionTier } from '@businessos/shared';

export interface IEmployerProfileDocument extends Document {
  tenantId: Schema.Types.ObjectId;
  slug: string;
  companyName: string;
  tradeName?: string;
  organizationType: string;
  industrySector?: string;
  tagline?: string;
  about?: string;
  logoUrl?: string;
  contactPerson: string;
  businessEmail: string;
  businessPhone: string;
  website?: string;
  address: string;
  state: string;
  district: string;
  city: string;
  locality?: string;
  pincode?: string;
  employeeCountRange?: string;
  foundedYear?: number;
  verificationStatus: EmployerVerificationStatus;
  verifiedAt?: Date;
  subscriptionTier: JobSubscriptionTier;
  activeListingsLimit: number;
  featuredCreditsRemaining: number;
  planExpiresAt?: Date;
  isSuspended: boolean;
  suspensionReason?: string;
  createdBy: Schema.Types.ObjectId;
  updatedBy?: Schema.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const EmployerProfileSchema = new Schema<IEmployerProfileDocument>(
  {
    tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, unique: true, index: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    companyName: { type: String, required: true, trim: true, index: true },
    tradeName: { type: String, trim: true },
    organizationType: { type: String, default: 'Private Business', trim: true },
    industrySector: { type: String, trim: true },
    tagline: { type: String, trim: true },
    about: { type: String, trim: true },
    logoUrl: { type: String },
    contactPerson: { type: String, required: true, trim: true },
    businessEmail: { type: String, required: true, lowercase: true, trim: true },
    businessPhone: { type: String, required: true, trim: true },
    website: { type: String, trim: true },
    address: { type: String, required: true, trim: true },
    state: { type: String, default: 'Odisha', index: true },
    district: { type: String, default: 'Ganjam', index: true },
    city: { type: String, default: 'Berhampur', index: true },
    locality: { type: String, trim: true },
    pincode: { type: String, trim: true },
    employeeCountRange: { type: String },
    foundedYear: { type: Number },
    verificationStatus: {
      type: String,
      enum: Object.values(EmployerVerificationStatus),
      default: EmployerVerificationStatus.UNVERIFIED,
      index: true,
    },
    verifiedAt: { type: Date },
    subscriptionTier: {
      type: String,
      enum: Object.values(JobSubscriptionTier),
      default: JobSubscriptionTier.FREE,
      index: true,
    },
    activeListingsLimit: { type: Number, default: 1 },
    featuredCreditsRemaining: { type: Number, default: 0 },
    planExpiresAt: { type: Date },
    isSuspended: { type: Boolean, default: false, index: true },
    suspensionReason: { type: String },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const EmployerProfileModel = model<IEmployerProfileDocument>(
  'EmployerProfile',
  EmployerProfileSchema
);

export interface IEmployerVerificationDocument extends Document {
  employerId: Schema.Types.ObjectId;
  tenantId: Schema.Types.ObjectId;
  submittedBy: Schema.Types.ObjectId;
  legalName: string;
  registrationNumber?: string;
  gstOrPanNumber?: string;
  documentReferences: { label: string; fileName: string; mimeType: string }[];
  notes?: string;
  status: EmployerVerificationStatus;
  reviewedBy?: Schema.Types.ObjectId;
  reviewNotes?: string;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const EmployerVerificationSchema = new Schema<IEmployerVerificationDocument>(
  {
    employerId: { type: Schema.Types.ObjectId, ref: 'EmployerProfile', required: true, index: true },
    tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
    submittedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    legalName: { type: String, required: true, trim: true },
    registrationNumber: { type: String, trim: true },
    gstOrPanNumber: { type: String, trim: true },
    documentReferences: [
      {
        label: { type: String, required: true },
        fileName: { type: String, required: true },
        mimeType: { type: String, required: true },
      },
    ],
    notes: { type: String },
    status: {
      type: String,
      enum: Object.values(EmployerVerificationStatus),
      default: EmployerVerificationStatus.PENDING_REVIEW,
      index: true,
    },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewNotes: { type: String },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

export const EmployerVerificationModel = model<IEmployerVerificationDocument>(
  'EmployerVerification',
  EmployerVerificationSchema
);

export interface IRecruiterAssignmentDocument extends Document {
  tenantId: Schema.Types.ObjectId;
  employerId: Schema.Types.ObjectId;
  userId: Schema.Types.ObjectId;
  assignedJobIds: Schema.Types.ObjectId[];
  canCreateJobs: boolean;
  canManageApplications: boolean;
  canScheduleInterviews: boolean;
  isActive: boolean;
  assignedBy: Schema.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const RecruiterAssignmentSchema = new Schema<IRecruiterAssignmentDocument>(
  {
    tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
    employerId: { type: Schema.Types.ObjectId, ref: 'EmployerProfile', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    assignedJobIds: [{ type: Schema.Types.ObjectId, ref: 'JobListing' }],
    canCreateJobs: { type: Boolean, default: true },
    canManageApplications: { type: Boolean, default: true },
    canScheduleInterviews: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true, index: true },
    assignedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

RecruiterAssignmentSchema.index({ employerId: 1, userId: 1 }, { unique: true });

export const RecruiterAssignmentModel = model<IRecruiterAssignmentDocument>(
  'RecruiterAssignment',
  RecruiterAssignmentSchema
);

export interface IJobSubscriptionOrderDocument extends Document {
  employerId: Schema.Types.ObjectId;
  tenantId: Schema.Types.ObjectId;
  orderType: 'PLAN_UPGRADE' | 'FEATURED_BOOST' | 'URGENT_BOOST';
  tier?: JobSubscriptionTier;
  jobId?: Schema.Types.ObjectId;
  amountInr: number;
  currency: string;
  status: 'PENDING' | 'PAID' | 'CANCELLED' | 'REFUNDED';
  paymentReference?: string;
  paidAt?: Date;
  createdBy: Schema.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const JobSubscriptionOrderSchema = new Schema<IJobSubscriptionOrderDocument>(
  {
    employerId: { type: Schema.Types.ObjectId, ref: 'EmployerProfile', required: true, index: true },
    tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
    orderType: {
      type: String,
      enum: ['PLAN_UPGRADE', 'FEATURED_BOOST', 'URGENT_BOOST'],
      required: true,
    },
    tier: { type: String, enum: Object.values(JobSubscriptionTier) },
    jobId: { type: Schema.Types.ObjectId, ref: 'JobListing' },
    amountInr: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR' },
    status: {
      type: String,
      enum: ['PENDING', 'PAID', 'CANCELLED', 'REFUNDED'],
      default: 'PAID',
      index: true,
    },
    paymentReference: { type: String },
    paidAt: { type: Date },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

export const JobSubscriptionOrderModel = model<IJobSubscriptionOrderDocument>(
  'JobSubscriptionOrder',
  JobSubscriptionOrderSchema
);
