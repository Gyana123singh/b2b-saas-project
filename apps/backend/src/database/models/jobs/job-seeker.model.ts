import { Document, Schema, model } from 'mongoose';
import { JobEmploymentType } from '@businessos/shared';

export interface IJobSeekerEducation {
  _id?: Schema.Types.ObjectId;
  institution: string;
  degree: string;
  fieldOfStudy?: string;
  startYear?: number;
  endYear?: number;
  isCurrent: boolean;
  gradeOrPercentage?: string;
}

export interface IJobSeekerExperience {
  _id?: Schema.Types.ObjectId;
  companyName: string;
  roleTitle: string;
  location?: string;
  startDate: string;
  endDate?: string;
  isCurrent: boolean;
  summary?: string;
}

export interface IJobSeekerProfileDocument extends Document {
  userId: Schema.Types.ObjectId;
  headline?: string;
  objective?: string;
  phone?: string;
  whatsappNumber?: string;
  currentLocation: {
    country: string;
    state: string;
    district: string;
    city: string;
    locality?: string;
    pincode?: string;
  };
  preferredLocations: string[];
  preferredEmploymentTypes: JobEmploymentType[];
  skills: string[];
  certifications: { name: string; issuer?: string; year?: string }[];
  projects: { title: string; summary?: string; url?: string }[];
  languages: string[];
  portfolioLinks: string[];
  expectedSalaryMin?: number;
  expectedSalaryMax?: number;
  totalExperienceYears: number;
  highestEducation?: string;
  education: IJobSeekerEducation[];
  experience: IJobSeekerExperience[];
  profileVisibility: 'EMPLOYERS_ON_APPLY' | 'VERIFIED_EMPLOYERS' | 'HIDDEN';
  notificationPreferences: {
    inApp: boolean;
    email: boolean;
    sms: boolean;
    whatsapp: boolean;
    push: boolean;
  };
  profileCompletionPct: number;
  isDeleted: boolean;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const JobSeekerProfileSchema = new Schema<IJobSeekerProfileDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    headline: { type: String, trim: true },
    objective: { type: String, trim: true },
    phone: { type: String, trim: true },
    whatsappNumber: { type: String, trim: true },
    currentLocation: {
      country: { type: String, default: 'India' },
      state: { type: String, default: 'Odisha' },
      district: { type: String, default: 'Ganjam' },
      city: { type: String, default: 'Berhampur' },
      locality: { type: String },
      pincode: { type: String },
    },
    preferredLocations: [{ type: String, trim: true }],
    preferredEmploymentTypes: [{ type: String, enum: Object.values(JobEmploymentType) }],
    skills: [{ type: String, trim: true, index: true }],
    certifications: [{ name: String, issuer: String, year: String }],
    projects: [{ title: String, summary: String, url: String }],
    languages: { type: [String], default: ['English', 'Odia'] },
    portfolioLinks: [{ type: String, trim: true }],
    expectedSalaryMin: { type: Number, min: 0 },
    expectedSalaryMax: { type: Number, min: 0 },
    totalExperienceYears: { type: Number, default: 0, min: 0 },
    highestEducation: { type: String, trim: true },
    education: [
      {
        institution: { type: String, required: true },
        degree: { type: String, required: true },
        fieldOfStudy: String,
        startYear: Number,
        endYear: Number,
        isCurrent: { type: Boolean, default: false },
        gradeOrPercentage: String,
      },
    ],
    experience: [
      {
        companyName: { type: String, required: true },
        roleTitle: { type: String, required: true },
        location: String,
        startDate: { type: String, required: true },
        endDate: String,
        isCurrent: { type: Boolean, default: false },
        summary: String,
      },
    ],
    profileVisibility: {
      type: String,
      enum: ['EMPLOYERS_ON_APPLY', 'VERIFIED_EMPLOYERS', 'HIDDEN'],
      default: 'EMPLOYERS_ON_APPLY',
    },
    notificationPreferences: {
      inApp: { type: Boolean, default: true },
      email: { type: Boolean, default: true },
      sms: { type: Boolean, default: false },
      whatsapp: { type: Boolean, default: false },
      push: { type: Boolean, default: true },
    },
    profileCompletionPct: { type: Number, default: 15, min: 0, max: 100 },
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date },
  },
  { timestamps: true }
);

export const JobSeekerProfileModel = model<IJobSeekerProfileDocument>(
  'JobSeekerProfile',
  JobSeekerProfileSchema
);

export interface ICandidateResumeDocument extends Document {
  userId: Schema.Types.ObjectId;
  profileId: Schema.Types.ObjectId;
  label: string;
  originalFileName: string;
  storedFileName: string;
  mimeType: string;
  sizeBytes: number;
  storageKey: string;
  isDefault: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CandidateResumeSchema = new Schema<ICandidateResumeDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    profileId: { type: Schema.Types.ObjectId, ref: 'JobSeekerProfile', required: true, index: true },
    label: { type: String, default: 'Primary Resume', trim: true },
    originalFileName: { type: String, required: true },
    storedFileName: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true, max: 5 * 1024 * 1024 },
    storageKey: { type: String, required: true },
    isDefault: { type: Boolean, default: true },
    isDeleted: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

export const CandidateResumeModel = model<ICandidateResumeDocument>(
  'CandidateResume',
  CandidateResumeSchema
);

export interface ISavedJobDocument extends Document {
  candidateId: Schema.Types.ObjectId;
  jobId: Schema.Types.ObjectId;
  createdAt: Date;
}

const SavedJobSchema = new Schema<ISavedJobDocument>(
  {
    candidateId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    jobId: { type: Schema.Types.ObjectId, ref: 'JobListing', required: true, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

SavedJobSchema.index({ candidateId: 1, jobId: 1 }, { unique: true });

export const SavedJobModel = model<ISavedJobDocument>('SavedJob', SavedJobSchema);
