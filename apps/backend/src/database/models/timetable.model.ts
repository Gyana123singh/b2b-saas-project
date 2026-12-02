import { Schema, model, Document } from 'mongoose';
import { tenantIsolationPlugin } from '../plugins/tenant-isolation.plugin';
import type {
  IReminderDeliveryLog,
  IReminderGlobalSettings,
  IReminderTemplate,
  ISubstituteAssignment,
  ITeacherReminderOverride,
  ITeacherSubjectMapping,
  ITimetable,
  ITimetableGeneralSettings,
  ITimetableVersion,
  ITimetableVisibilitySettings,
} from '@businessos/shared';

export interface ITimetableDocument extends Omit<ITimetable, 'id' | 'tenantId'>, Document {
  tenantId: Schema.Types.ObjectId;
}

const TimetableSchema = new Schema<ITimetableDocument>(
  {
    name: { type: String, required: true },
    academicYear: { type: String, required: true, index: true },
    admissionSession: { type: String, default: '2026-27' },
    stream: { type: String, required: true, index: true },
    classId: { type: String, required: true, index: true },
    className: { type: String, required: true },
    sectionId: { type: String, required: true, index: true },
    semester: { type: String },
    timetableType: { type: String, default: 'REGULAR' },
    workingDaysPreset: { type: String, default: 'MON_SAT' },
    effectiveStartDate: { type: String, required: true },
    effectiveEndDate: { type: String, required: true },
    defaultPeriodDurationMin: { type: Number, default: 45 },
    defaultRoomId: { type: String },
    status: {
      type: String,
      enum: ['DRAFT', 'UNDER_REVIEW', 'APPROVED', 'PUBLISHED', 'ARCHIVED'],
      default: 'DRAFT',
      index: true,
    },
    version: { type: Number, default: 1 },
    versionLock: { type: Number, default: 1 },
    rows: { type: Schema.Types.Mixed, default: [] },
    columns: { type: Schema.Types.Mixed, default: [] },
    cells: { type: Schema.Types.Mixed, default: {} },
    createdBy: { type: String, required: true },
    updatedBy: { type: String, required: true },
    reviewedBy: { type: String },
    approvedBy: { type: String },
    publishedBy: { type: String },
    publishedAt: { type: String },
    scheduledPublishAt: { type: String },
  },
  { timestamps: true }
);

TimetableSchema.plugin(tenantIsolationPlugin);
TimetableSchema.index({ tenantId: 1, academicYear: 1, status: 1 });
TimetableSchema.index({ tenantId: 1, classId: 1, sectionId: 1, status: 1 });

export const TimetableModel = model<ITimetableDocument>('Timetable', TimetableSchema);

// ==========================================
// TIMETABLE VERSION SNAPSHOTS
// ==========================================

export interface ITimetableVersionDocument extends Omit<ITimetableVersion, 'id'>, Document {
  tenantId: Schema.Types.ObjectId;
}

const TimetableVersionSchema = new Schema<ITimetableVersionDocument>(
  {
    timetableId: { type: String, required: true, index: true },
    version: { type: Number, required: true },
    statusAtSnapshot: { type: String, required: true },
    publishedBy: { type: String, required: true },
    publishedAt: { type: String, required: true },
    changeSummary: { type: String, default: '' },
    rows: { type: Schema.Types.Mixed, default: [] },
    columns: { type: Schema.Types.Mixed, default: [] },
    cells: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

TimetableVersionSchema.plugin(tenantIsolationPlugin);
TimetableVersionSchema.index({ tenantId: 1, timetableId: 1, version: -1 });

export const TimetableVersionModel = model<ITimetableVersionDocument>('TimetableVersion', TimetableVersionSchema);

// ==========================================
// TEACHER-SUBJECT ELIGIBILITY MAPPINGS
// ==========================================

export interface ITeacherSubjectMappingDocument extends Omit<ITeacherSubjectMapping, 'id'>, Document {
  tenantId: Schema.Types.ObjectId;
}

const TeacherSubjectMappingSchema = new Schema<ITeacherSubjectMappingDocument>(
  {
    teacherId: { type: String, required: true, index: true },
    subjectId: { type: String, required: true, index: true },
    academicYear: { type: String, required: true },
    stream: { type: String, required: true },
    classId: { type: String, required: true },
    section: { type: String },
    isPractical: { type: Boolean, default: false },
    roomId: { type: String },
    maxWeeklyPeriods: { type: Number, default: 24 },
    preferredPeriods: { type: [String], default: [] },
    availableDays: { type: [String], default: [] },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

TeacherSubjectMappingSchema.plugin(tenantIsolationPlugin);
TeacherSubjectMappingSchema.index({ tenantId: 1, teacherId: 1, subjectId: 1, stream: 1, classId: 1 });

export const TeacherSubjectMappingModel = model<ITeacherSubjectMappingDocument>(
  'TeacherSubjectMapping',
  TeacherSubjectMappingSchema
);

// ==========================================
// SUBSTITUTE ASSIGNMENTS
// ==========================================

export interface ISubstituteAssignmentDocument extends Omit<ISubstituteAssignment, 'id'>, Document {
  tenantId: Schema.Types.ObjectId;
}

const SubstituteAssignmentSchema = new Schema<ISubstituteAssignmentDocument>(
  {
    timetableId: { type: String, required: true, index: true },
    date: { type: String, required: true, index: true },
    dayKey: { type: String, required: true },
    rowId: { type: String, required: true },
    columnId: { type: String, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    classId: { type: String, required: true },
    className: { type: String, required: true },
    sectionId: { type: String, required: true },
    subjectId: { type: String, required: true },
    subjectName: { type: String, required: true },
    roomId: { type: String },
    roomName: { type: String },
    originalTeacherId: { type: String, required: true, index: true },
    originalTeacherName: { type: String, required: true },
    substituteTeacherId: { type: String, required: true, index: true },
    substituteTeacherName: { type: String, required: true },
    reason: { type: String, required: true },
    status: {
      type: String,
      enum: ['PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'CANCELLED'],
      default: 'APPROVED',
      index: true,
    },
    assignedBy: { type: String, required: true },
  },
  { timestamps: true }
);

SubstituteAssignmentSchema.plugin(tenantIsolationPlugin);
SubstituteAssignmentSchema.index({ tenantId: 1, date: 1, substituteTeacherId: 1 });

export const SubstituteAssignmentModel = model<ISubstituteAssignmentDocument>(
  'SubstituteAssignment',
  SubstituteAssignmentSchema
);

// ==========================================
// TIMETABLE SETTINGS (GENERAL, VISIBILITY & REMINDERS)
// ==========================================

export interface ITimetableSettingsDocument extends Document {
  tenantId: Schema.Types.ObjectId;
  general: ITimetableGeneralSettings;
  visibility: ITimetableVisibilitySettings;
  reminderGlobal: IReminderGlobalSettings;
  teacherOverrides: Record<string, ITeacherReminderOverride>;
  templates: IReminderTemplate[];
  updatedBy?: string;
}

const TimetableSettingsSchema = new Schema<ITimetableSettingsDocument>(
  {
    general: { type: Schema.Types.Mixed, required: true },
    visibility: { type: Schema.Types.Mixed, required: true },
    reminderGlobal: { type: Schema.Types.Mixed, required: true },
    teacherOverrides: { type: Schema.Types.Mixed, default: {} },
    templates: { type: Schema.Types.Mixed, default: [] },
    updatedBy: { type: String },
  },
  { timestamps: true }
);

TimetableSettingsSchema.plugin(tenantIsolationPlugin);

export const TimetableSettingsModel = model<ITimetableSettingsDocument>(
  'TimetableSettings',
  TimetableSettingsSchema
);

// ==========================================
// REMINDER DELIVERY & SCHEDULED QUEUE JOBS
// ==========================================

export interface ITimetableReminderJobDocument extends Omit<IReminderDeliveryLog, 'id' | 'tenantId'>, Document {
  tenantId: Schema.Types.ObjectId;
}

const TimetableReminderJobSchema = new Schema<ITimetableReminderJobDocument>(
  {
    idempotencyKey: { type: String, required: true, unique: true, index: true },
    timetableId: { type: String, required: true, index: true },
    timetableVersion: { type: Number, required: true },
    teacherId: { type: String, required: true, index: true },
    teacherName: { type: String, required: true },
    subjectName: { type: String, required: true },
    className: { type: String, required: true },
    sectionId: { type: String, required: true },
    roomName: { type: String },
    periodTime: { type: String, required: true },
    reminderType: { type: String, required: true },
    templateKey: { type: String, required: true },
    channel: { type: String, required: true },
    scheduledForIso: { type: String, required: true, index: true },
    processedAtIso: { type: String },
    status: {
      type: String,
      enum: ['SCHEDULED', 'QUEUED', 'PROCESSING', 'ACCEPTED_BY_PROVIDER', 'DELIVERED', 'FAILED', 'CANCELLED', 'EXPIRED'],
      default: 'SCHEDULED',
      index: true,
    },
    renderedMessage: { type: String, required: true },
    providerResponse: { type: String },
    failureReason: { type: String },
    retryCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

TimetableReminderJobSchema.plugin(tenantIsolationPlugin);
TimetableReminderJobSchema.index({ status: 1, scheduledForIso: 1 });
TimetableReminderJobSchema.index({ tenantId: 1, timetableId: 1, status: 1 });

export const TimetableReminderJobModel = model<ITimetableReminderJobDocument>(
  'TimetableReminderJob',
  TimetableReminderJobSchema
);
