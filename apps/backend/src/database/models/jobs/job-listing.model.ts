import { Document, Schema, model } from 'mongoose';
import {
  InterviewType,
  JobEmploymentType,
  JobListingStatus,
  SalaryType,
  SalaryVisibility,
  WorkMode,
} from '@businessos/shared';

export interface IJobListingDocument extends Document {
  employerId: Schema.Types.ObjectId;
  tenantId: Schema.Types.ObjectId;
  title: string;
  slug: string;
  categoryId: Schema.Types.ObjectId;
  subcategoryId?: Schema.Types.ObjectId;
  companyName: string;
  companySlug: string;
  employerVerified: boolean;
  description: string;
  responsibilities: string[];
  requiredSkills: string[];
  benefits: string[];
  employmentType: JobEmploymentType;
  workMode: WorkMode;
  experienceMinYears: number;
  experienceMaxYears: number;
  minimumEducation: string;
  requiredQualifications: string[];
  vacanciesCount: number;
  salaryType: SalaryType;
  salaryMin?: number;
  salaryMax?: number;
  salaryNegotiable: boolean;
  salaryVisibility: SalaryVisibility;
  location: {
    country: string;
    state: string;
    district: string;
    city: string;
    locality?: string;
    address: string;
    pincode?: string;
    latitude?: number;
    longitude?: number;
    remoteEligible: boolean;
  };
  applicationDeadline?: Date;
  interviewType: InterviewType;
  walkInDetails?: string;
  contactPerson?: string;
  contactPhone?: string;
  applicationMethod: 'IN_PLATFORM' | 'WALK_IN' | 'DIRECT_CALL';
  screeningQuestions: { id: string; question: string; required: boolean; type: 'TEXT' | 'YES_NO' | 'NUMBER' }[];
  preferredJoiningDate?: string;
  status: JobListingStatus;
  moderationNotes?: string;
  approvedBy?: Schema.Types.ObjectId;
  approvedAt?: Date;
  publishedAt?: Date;
  expiresAt?: Date;
  isFeatured: boolean;
  featuredUntil?: Date;
  isUrgent: boolean;
  viewsCount: number;
  applicationsCount: number;
  isDeleted: boolean;
  deletedAt?: Date;
  createdBy: Schema.Types.ObjectId;
  updatedBy?: Schema.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const JobListingSchema = new Schema<IJobListingDocument>(
  {
    employerId: { type: Schema.Types.ObjectId, ref: 'EmployerProfile', required: true, index: true },
    tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    categoryId: { type: Schema.Types.ObjectId, ref: 'JobCategory', required: true, index: true },
    subcategoryId: { type: Schema.Types.ObjectId, ref: 'JobCategory', index: true },
    companyName: { type: String, required: true, trim: true },
    companySlug: { type: String, required: true, trim: true },
    employerVerified: { type: Boolean, default: false, index: true },
    description: { type: String, required: true },
    responsibilities: [{ type: String }],
    requiredSkills: [{ type: String, trim: true, index: true }],
    benefits: [{ type: String }],
    employmentType: {
      type: String,
      enum: Object.values(JobEmploymentType),
      required: true,
      index: true,
    },
    workMode: { type: String, enum: Object.values(WorkMode), default: WorkMode.ON_SITE, index: true },
    experienceMinYears: { type: Number, default: 0, min: 0 },
    experienceMaxYears: { type: Number, default: 5, min: 0 },
    minimumEducation: { type: String, default: 'Any / 10th+' },
    requiredQualifications: [{ type: String }],
    vacanciesCount: { type: Number, default: 1, min: 1 },
    salaryType: { type: String, enum: Object.values(SalaryType), default: SalaryType.MONTHLY },
    salaryMin: { type: Number, min: 0 },
    salaryMax: { type: Number, min: 0 },
    salaryNegotiable: { type: Boolean, default: false },
    salaryVisibility: {
      type: String,
      enum: Object.values(SalaryVisibility),
      default: SalaryVisibility.EXACT_RANGE,
    },
    location: {
      country: { type: String, default: 'India' },
      state: { type: String, default: 'Odisha', required: true },
      district: { type: String, default: 'Ganjam', required: true },
      city: { type: String, default: 'Berhampur', required: true },
      locality: { type: String },
      address: { type: String, required: true },
      pincode: { type: String },
      latitude: { type: Number },
      longitude: { type: Number },
      remoteEligible: { type: Boolean, default: false },
    },
    applicationDeadline: { type: Date },
    interviewType: { type: String, enum: Object.values(InterviewType), default: InterviewType.IN_PERSON },
    walkInDetails: { type: String },
    contactPerson: { type: String },
    contactPhone: { type: String },
    applicationMethod: {
      type: String,
      enum: ['IN_PLATFORM', 'WALK_IN', 'DIRECT_CALL'],
      default: 'IN_PLATFORM',
    },
    screeningQuestions: [
      {
        id: { type: String, required: true },
        question: { type: String, required: true },
        required: { type: Boolean, default: false },
        type: { type: String, enum: ['TEXT', 'YES_NO', 'NUMBER'], default: 'TEXT' },
      },
    ],
    preferredJoiningDate: { type: String },
    status: {
      type: String,
      enum: Object.values(JobListingStatus),
      default: JobListingStatus.DRAFT,
      index: true,
    },
    moderationNotes: { type: String },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    approvedAt: { type: Date },
    publishedAt: { type: Date, index: true },
    expiresAt: { type: Date, index: true },
    isFeatured: { type: Boolean, default: false, index: true },
    featuredUntil: { type: Date },
    isUrgent: { type: Boolean, default: false, index: true },
    viewsCount: { type: Number, default: 0 },
    applicationsCount: { type: Number, default: 0 },
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

// Critical marketplace search & listing indexes (Section 15)
JobListingSchema.index({ status: 1, publishedAt: -1 });
JobListingSchema.index({ categoryId: 1, status: 1 });
JobListingSchema.index({ 'location.city': 1, status: 1 });
JobListingSchema.index({ 'location.district': 1, status: 1 });
JobListingSchema.index({ employmentType: 1, status: 1 });
JobListingSchema.index({ employerId: 1, status: 1 });
JobListingSchema.index({ salaryMin: 1, salaryMax: 1, status: 1 });
JobListingSchema.index({
  title: 'text',
  companyName: 'text',
  requiredSkills: 'text',
  'location.city': 'text',
  'location.locality': 'text',
  description: 'text',
});

export const JobListingModel = model<IJobListingDocument>('JobListing', JobListingSchema);
