import { Document, Schema, model } from 'mongoose';
import {
  ApplicationStatus,
  InterviewStatus,
  InterviewType,
  JobReportStatus,
  JOBS_DISPLAY_TIMEZONE,
} from '@businessos/shared';

export interface IApplicationStatusEvent {
  status: ApplicationStatus;
  changedBy: Schema.Types.ObjectId;
  changedAt: Date;
  note?: string;
}

export interface IJobApplicationDocument extends Document {
  jobId: Schema.Types.ObjectId;
  employerId: Schema.Types.ObjectId;
  tenantId: Schema.Types.ObjectId;
  candidateId: Schema.Types.ObjectId;
  candidateProfileId: Schema.Types.ObjectId;
  resumeId?: Schema.Types.ObjectId;
  coverNote?: string;
  screeningAnswers: { questionId: string; answer: string }[];
  status: ApplicationStatus;
  statusHistory: IApplicationStatusEvent[];
  employerPrivateNote?: string;
  candidateVisibleNote?: string;
  appliedAt: Date;
  viewedAt?: Date;
  shortlistedAt?: Date;
  withdrawnAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const JobApplicationSchema = new Schema<IJobApplicationDocument>(
  {
    jobId: { type: Schema.Types.ObjectId, ref: 'JobListing', required: true, index: true },
    employerId: { type: Schema.Types.ObjectId, ref: 'EmployerProfile', required: true, index: true },
    tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
    candidateId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    candidateProfileId: { type: Schema.Types.ObjectId, ref: 'JobSeekerProfile', required: true },
    resumeId: { type: Schema.Types.ObjectId, ref: 'CandidateResume' },
    coverNote: { type: String },
    screeningAnswers: [{ questionId: String, answer: String }],
    status: {
      type: String,
      enum: Object.values(ApplicationStatus),
      default: ApplicationStatus.APPLIED,
      index: true,
    },
    statusHistory: [
      {
        status: { type: String, enum: Object.values(ApplicationStatus), required: true },
        changedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        changedAt: { type: Date, default: Date.now },
        note: String,
      },
    ],
    // Private employer notes must never be leaked in candidate projections
    employerPrivateNote: { type: String, select: false },
    candidateVisibleNote: { type: String },
    appliedAt: { type: Date, default: Date.now },
    viewedAt: { type: Date },
    shortlistedAt: { type: Date },
    withdrawnAt: { type: Date },
  },
  { timestamps: true }
);

JobApplicationSchema.index({ candidateId: 1, jobId: 1 }, { unique: true });
JobApplicationSchema.index({ jobId: 1, status: 1 });
JobApplicationSchema.index({ employerId: 1, createdAt: -1 });
JobApplicationSchema.index({ candidateId: 1, createdAt: -1 });

export const JobApplicationModel = model<IJobApplicationDocument>(
  'JobApplication',
  JobApplicationSchema
);

export interface IInterviewDocument extends Document {
  applicationId: Schema.Types.ObjectId;
  jobId: Schema.Types.ObjectId;
  employerId: Schema.Types.ObjectId;
  tenantId: Schema.Types.ObjectId;
  candidateId: Schema.Types.ObjectId;
  interviewType: InterviewType;
  interviewDate: string;
  startTime: string;
  endTime: string;
  timezone: string;
  meetingUrl?: string;
  interviewLocation?: string;
  instructions?: string;
  interviewerName: string;
  status: InterviewStatus;
  cancellationReason?: string;
  createdBy: Schema.Types.ObjectId;
  updatedBy?: Schema.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const InterviewSchema = new Schema<IInterviewDocument>(
  {
    applicationId: { type: Schema.Types.ObjectId, ref: 'JobApplication', required: true, index: true },
    jobId: { type: Schema.Types.ObjectId, ref: 'JobListing', required: true, index: true },
    employerId: { type: Schema.Types.ObjectId, ref: 'EmployerProfile', required: true, index: true },
    tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
    candidateId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    interviewType: { type: String, enum: Object.values(InterviewType), required: true },
    interviewDate: { type: String, required: true, index: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    timezone: { type: String, default: JOBS_DISPLAY_TIMEZONE },
    meetingUrl: { type: String },
    interviewLocation: { type: String },
    instructions: { type: String },
    interviewerName: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: Object.values(InterviewStatus),
      default: InterviewStatus.SCHEDULED,
      index: true,
    },
    cancellationReason: { type: String },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

InterviewSchema.index({ applicationId: 1, interviewDate: 1, startTime: 1, status: 1 });

export const InterviewModel = model<IInterviewDocument>('JobInterview', InterviewSchema);

export interface IJobReportDocument extends Document {
  reporterId: Schema.Types.ObjectId;
  targetType: 'JOB_LISTING' | 'EMPLOYER' | 'CANDIDATE';
  targetId: string;
  reasonCode: string;
  description: string;
  evidenceUrls: string[];
  status: JobReportStatus;
  reviewedBy?: Schema.Types.ObjectId;
  resolutionNotes?: string;
  appealNotes?: string;
  resolvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const JobReportSchema = new Schema<IJobReportDocument>(
  {
    reporterId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    targetType: { type: String, enum: ['JOB_LISTING', 'EMPLOYER', 'CANDIDATE'], required: true, index: true },
    targetId: { type: String, required: true, index: true },
    reasonCode: { type: String, required: true },
    description: { type: String, required: true },
    evidenceUrls: [{ type: String }],
    status: { type: String, enum: Object.values(JobReportStatus), default: JobReportStatus.OPEN, index: true },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    resolutionNotes: { type: String },
    appealNotes: { type: String },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

export const JobReportModel = model<IJobReportDocument>('JobReport', JobReportSchema);

export interface IJobNotificationDocument extends Document {
  userId: Schema.Types.ObjectId;
  tenantId?: Schema.Types.ObjectId;
  eventType: string;
  title: string;
  message: string;
  actionUrl?: string;
  metadata?: Record<string, any>;
  isRead: boolean;
  readAt?: Date;
  createdAt: Date;
}

const JobNotificationSchema = new Schema<IJobNotificationDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', index: true },
    eventType: { type: String, required: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    actionUrl: { type: String },
    metadata: { type: Schema.Types.Mixed },
    isRead: { type: Boolean, default: false, index: true },
    readAt: { type: Date },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

JobNotificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

export const JobNotificationModel = model<IJobNotificationDocument>(
  'JobNotification',
  JobNotificationSchema
);
