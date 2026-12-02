import { Schema, model, Document } from 'mongoose';
import { tenantIsolationPlugin } from '../plugins/tenant-isolation.plugin';
import type {
  ICalculationPolicy,
  IExamAttendanceRecord,
  IExamination,
  IExaminationRoom,
  IExaminationSettings,
  IExaminationTypeConfig,
  IGradingScheme,
  IInvigilatorAssignment,
  IMarksCorrectionLog,
  IMarksEntry,
  ISeatingAllocation,
  IStudentExaminationResult,
} from '@businessos/shared';

// ==========================================
// 1. CONFIGURABLE EXAMINATION TYPES
// ==========================================

export interface IExaminationTypeDocument extends Omit<IExaminationTypeConfig, 'id'>, Document {
  tenantId: Schema.Types.ObjectId;
}

const ExaminationTypeSchema = new Schema<IExaminationTypeDocument>(
  {
    name: { type: String, required: true },
    shortCode: { type: String, required: true },
    description: { type: String, default: '' },
    category: { type: String, required: true, index: true },
    applicableClasses: { type: [String], default: [] },
    applicableStreams: { type: [String], default: [] },
    applicableSubjects: { type: [String], default: [] },
    defaultMaxMarks: { type: Number, default: 100 },
    defaultPassingMarks: { type: Number, default: 33 },
    defaultGradingSchemeId: { type: String, required: true },
    defaultComponents: { type: Schema.Types.Mixed, default: [] },
    defaultCalculationMethod: { type: String, default: 'COMPONENT_WISE' },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);
ExaminationTypeSchema.plugin(tenantIsolationPlugin);
ExaminationTypeSchema.index({ tenantId: 1, shortCode: 1 }, { unique: true });
export const ExaminationTypeModel = model<IExaminationTypeDocument>('ExaminationType', ExaminationTypeSchema);

// ==========================================
// 2. EXAMINATIONS & SUBJECT TIMETABLES
// ==========================================

export interface IExaminationDocument extends Omit<IExamination, 'id' | 'tenantId'>, Document {
  tenantId: Schema.Types.ObjectId;
  versionLock: number;
}

const ExaminationSchema = new Schema<IExaminationDocument>(
  {
    name: { type: String, required: true },
    code: { type: String, required: true },
    examTypeId: { type: String, required: true, index: true },
    examTypeName: { type: String, required: true },
    category: { type: String, required: true, index: true },
    academicYear: { type: String, required: true, index: true },
    termOrSemester: { type: String, required: true },
    session: { type: String, required: true },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    resultPublishDate: { type: String, required: true },
    applicableStreams: { type: [String], default: [] },
    applicableClassIds: { type: [String], default: [] },
    applicableSections: { type: [String], default: [] },
    eligibleStudentIds: { type: [String], default: [] },
    subjects: { type: Schema.Types.Mixed, default: [] },
    gradingSchemeId: { type: String, required: true },
    calculationPolicyId: { type: String, required: true },
    status: {
      type: String,
      enum: ['DRAFT', 'SCHEDULED', 'ONGOING', 'EVALUATION', 'VERIFIED', 'APPROVED', 'PUBLISHED', 'ARCHIVED'],
      default: 'DRAFT',
      index: true,
    },
    timetableStatus: {
      type: String,
      enum: ['DRAFT', 'APPROVED', 'PUBLISHED'],
      default: 'DRAFT',
    },
    resultStatus: {
      type: String,
      enum: ['PENDING', 'CALCULATED', 'APPROVED', 'PUBLISHED'],
      default: 'PENDING',
    },
    description: { type: String },
    instructions: { type: String },
    createdBy: { type: String, required: true },
    approvedBy: { type: String },
    publishedBy: { type: String },
    publishedAt: { type: String },
    versionLock: { type: Number, default: 1 },
  },
  { timestamps: true }
);
ExaminationSchema.plugin(tenantIsolationPlugin);
ExaminationSchema.index({ tenantId: 1, code: 1 }, { unique: true });
ExaminationSchema.index({ tenantId: 1, academicYear: 1, status: 1 });
export const ExaminationModel = model<IExaminationDocument>('Examination', ExaminationSchema);

// ==========================================
// 3. EXAMINATION ROOMS & HALL LAYOUTS
// ==========================================

export interface IExaminationRoomDocument extends Omit<IExaminationRoom, 'id'>, Document {
  tenantId: Schema.Types.ObjectId;
}

const ExaminationRoomSchema = new Schema<IExaminationRoomDocument>(
  {
    name: { type: String, required: true },
    roomNumber: { type: String, required: true },
    building: { type: String, required: true },
    floor: { type: Number, default: 1 },
    roomType: {
      type: String,
      enum: ['REGULAR_CLASSROOM', 'EXAM_HALL', 'LABORATORY', 'SPECIAL_ROOM', 'ACCESSIBLE_ROOM', 'RESERVED'],
      default: 'EXAM_HALL',
    },
    rows: { type: Number, required: true, min: 1 },
    columns: { type: Number, required: true, min: 1 },
    benchesCount: { type: Number, required: true, min: 1 },
    seatsPerBench: { type: Number, required: true, min: 1, max: 3 },
    totalCapacity: { type: Number, required: true, min: 1 },
    availableSeats: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['ACTIVE', 'MAINTENANCE', 'INACTIVE'], default: 'ACTIVE' },
    specialInstructions: { type: String },
  },
  { timestamps: true }
);
ExaminationRoomSchema.plugin(tenantIsolationPlugin);
ExaminationRoomSchema.index({ tenantId: 1, roomNumber: 1 }, { unique: true });
export const ExaminationRoomModel = model<IExaminationRoomDocument>('ExaminationRoom', ExaminationRoomSchema);

// ==========================================
// 4. SEATING ALLOCATIONS (DOUBLE-ALLOCATION GUARDED)
// ==========================================

export interface ISeatingAllocationDocument extends Omit<ISeatingAllocation, 'id'>, Document {
  tenantId: Schema.Types.ObjectId;
}

const SeatingAllocationSchema = new Schema<ISeatingAllocationDocument>(
  {
    examId: { type: String, required: true, index: true },
    examDate: { type: String, required: true },
    session: { type: String, required: true },
    subjectId: { type: String },
    roomId: { type: String, required: true, index: true },
    roomNumber: { type: String, required: true },
    roomName: { type: String, required: true },
    rowNum: { type: Number, required: true },
    colNum: { type: Number, required: true },
    benchNumber: { type: Number, required: true },
    seatNumber: { type: Number, required: true },
    seatLabel: { type: String, required: true },
    studentId: { type: String, required: true, index: true },
    studentName: { type: String, required: true },
    rollNo: { type: String, required: true },
    admissionNo: { type: String, required: true },
    classId: { type: String, required: true },
    className: { type: String, required: true },
    sectionId: { type: String, required: true },
    stream: { type: String, required: true },
    confirmedManual: { type: Boolean, default: false },
  },
  { timestamps: true }
);
SeatingAllocationSchema.plugin(tenantIsolationPlugin);
SeatingAllocationSchema.index(
  { tenantId: 1, examId: 1, examDate: 1, session: 1, studentId: 1 },
  { unique: true }
);
SeatingAllocationSchema.index(
  { tenantId: 1, examId: 1, examDate: 1, session: 1, roomId: 1, benchNumber: 1, seatNumber: 1 },
  { unique: true }
);
export const SeatingAllocationModel = model<ISeatingAllocationDocument>('SeatingAllocation', SeatingAllocationSchema);

// ==========================================
// 5. INVIGILATOR ASSIGNMENTS & ROOM ATTENDANCE
// ==========================================

export interface IInvigilatorAssignmentDocument extends Omit<IInvigilatorAssignment, 'id'>, Document {
  tenantId: Schema.Types.ObjectId;
}

const InvigilatorAssignmentSchema = new Schema<IInvigilatorAssignmentDocument>(
  {
    examId: { type: String, required: true, index: true },
    examDate: { type: String, required: true },
    session: { type: String, required: true },
    subjectId: { type: String, required: true },
    subjectName: { type: String, required: true },
    roomId: { type: String, required: true },
    roomNumber: { type: String, required: true },
    mainInvigilatorId: { type: String, required: true, index: true },
    mainInvigilatorName: { type: String, required: true },
    assistantInvigilatorId: { type: String },
    assistantInvigilatorName: { type: String },
    reportingTime: { type: String, required: true },
    dutyStartTime: { type: String, required: true },
    dutyEndTime: { type: String, required: true },
    status: {
      type: String,
      enum: ['ASSIGNED', 'CONFIRMED', 'SUBSTITUTED', 'CANCELLED'],
      default: 'ASSIGNED',
    },
    specialInstructions: { type: String },
  },
  { timestamps: true }
);
InvigilatorAssignmentSchema.plugin(tenantIsolationPlugin);
InvigilatorAssignmentSchema.index({ tenantId: 1, examId: 1, examDate: 1, roomId: 1 });
export const InvigilatorAssignmentModel = model<IInvigilatorAssignmentDocument>(
  'InvigilatorAssignment',
  InvigilatorAssignmentSchema
);

export interface IExaminationAttendanceDocument extends Omit<IExamAttendanceRecord, 'id'>, Document {
  tenantId: Schema.Types.ObjectId;
}

const ExaminationAttendanceSchema = new Schema<IExaminationAttendanceDocument>(
  {
    examId: { type: String, required: true, index: true },
    examDate: { type: String, required: true },
    roomId: { type: String, required: true, index: true },
    studentId: { type: String, required: true, index: true },
    studentName: { type: String, required: true },
    rollNo: { type: String, required: true },
    className: { type: String, required: true },
    sectionId: { type: String, required: true },
    seatLabel: { type: String, required: true },
    status: {
      type: String,
      enum: ['PRESENT', 'ABSENT', 'LATE', 'MEDICAL_LEAVE', 'APPROVED_ABSENCE', 'MALPRACTICE'],
      default: 'PRESENT',
    },
    remarks: { type: String },
    markedBy: { type: String, required: true },
    markedAt: { type: String, required: true },
  },
  { timestamps: true }
);
ExaminationAttendanceSchema.plugin(tenantIsolationPlugin);
ExaminationAttendanceSchema.index(
  { tenantId: 1, examId: 1, examDate: 1, studentId: 1 },
  { unique: true }
);
export const ExaminationAttendanceModel = model<IExaminationAttendanceDocument>(
  'ExaminationAttendance',
  ExaminationAttendanceSchema
);

// ==========================================
// 6. MARKS ENTRIES & IMMUTABLE CORRECTION LOGS
// ==========================================

export interface IMarksEntryDocument extends Omit<IMarksEntry, 'id'>, Document {
  tenantId: Schema.Types.ObjectId;
}

const MarksEntrySchema = new Schema<IMarksEntryDocument>(
  {
    examId: { type: String, required: true, index: true },
    subjectConfigId: { type: String, required: true },
    subjectId: { type: String, required: true, index: true },
    subjectName: { type: String, required: true },
    classId: { type: String, required: true, index: true },
    sectionId: { type: String, required: true },
    studentId: { type: String, required: true, index: true },
    studentName: { type: String, required: true },
    rollNo: { type: String, required: true },
    componentMarks: { type: Schema.Types.Mixed, default: {} },
    obtainedTotal: { type: Number, default: 0 },
    maxTotal: { type: Number, default: 100 },
    status: {
      type: String,
      enum: ['PENDING', 'ENTERED', 'ABSENT', 'EXEMPTED', 'WITHHELD', 'MALPRACTICE', 'NOT_APPLICABLE'],
      default: 'PENDING',
    },
    approvalStatus: {
      type: String,
      enum: ['DRAFT', 'SUBMITTED', 'CORRECTION_REQUESTED', 'APPROVED', 'REJECTED', 'LOCKED'],
      default: 'DRAFT',
    },
    enteredByTeacherId: { type: String, required: true },
    enteredByName: { type: String, required: true },
    versionLock: { type: Number, default: 1 },
    rejectionReason: { type: String },
    updatedAt: { type: String, required: true },
  },
  { timestamps: true }
);
MarksEntrySchema.plugin(tenantIsolationPlugin);
MarksEntrySchema.index({ tenantId: 1, examId: 1, subjectId: 1, studentId: 1 }, { unique: true });
export const MarksEntryModel = model<IMarksEntryDocument>('ExaminationMarksEntry', MarksEntrySchema);

export interface IMarksCorrectionLogDocument extends Omit<IMarksCorrectionLog, 'id'>, Document {
  tenantId: Schema.Types.ObjectId;
}

const MarksCorrectionLogSchema = new Schema<IMarksCorrectionLogDocument>(
  {
    examId: { type: String, required: true, index: true },
    studentId: { type: String, required: true, index: true },
    studentName: { type: String, required: true },
    subjectId: { type: String, required: true },
    subjectName: { type: String, required: true },
    previousValue: { type: Schema.Types.Mixed, default: {} },
    newValue: { type: Schema.Types.Mixed, default: {} },
    previousTotal: { type: Number, required: true },
    newTotal: { type: Number, required: true },
    changedBy: { type: String, required: true },
    reason: { type: String, required: true },
    timestamp: { type: String, required: true },
  },
  { timestamps: true }
);
MarksCorrectionLogSchema.plugin(tenantIsolationPlugin);
MarksCorrectionLogSchema.index({ tenantId: 1, examId: 1, timestamp: -1 });
export const MarksCorrectionLogModel = model<IMarksCorrectionLogDocument>(
  'ExaminationMarksCorrectionLog',
  MarksCorrectionLogSchema
);

// ==========================================
// 7. CALCULATED RESULTS (IMMUTABLE SNAPSHOT PRESERVED)
// ==========================================

export interface IExaminationResultDocument extends Omit<IStudentExaminationResult, 'id'>, Document {
  tenantId: Schema.Types.ObjectId;
}

const ExaminationResultSchema = new Schema<IExaminationResultDocument>(
  {
    examId: { type: String, required: true, index: true },
    examName: { type: String, required: true },
    academicYear: { type: String, required: true, index: true },
    studentId: { type: String, required: true, index: true },
    studentName: { type: String, required: true },
    rollNo: { type: String, required: true },
    admissionNo: { type: String, required: true },
    classId: { type: String, required: true, index: true },
    className: { type: String, required: true },
    sectionId: { type: String, required: true },
    stream: { type: String, required: true },
    subjectResults: { type: Schema.Types.Mixed, default: [] },
    totalObtained: { type: Number, required: true },
    totalMax: { type: Number, required: true },
    overallPercentage: { type: Number, required: true },
    overallGrade: { type: String, required: true },
    overallGradePoint: { type: Number, required: true },
    subjectsPassed: { type: Number, required: true },
    subjectsFailed: { type: Number, required: true },
    absentCount: { type: Number, required: true },
    exemptedCount: { type: Number, required: true },
    graceApplied: { type: Number, default: 0 },
    overallResult: {
      type: String,
      enum: ['PASS', 'FAIL', 'COMPARTMENT', 'ABSENT', 'WITHHELD'],
      required: true,
    },
    rank: { type: Number },
    teacherRemarks: { type: String, default: '' },
    principalRemarks: { type: String, default: '' },
    appliedPolicySnapshot: { type: Schema.Types.Mixed, required: true },
    appliedGradingSnapshot: { type: Schema.Types.Mixed, required: true },
    approvalStatus: {
      type: String,
      enum: ['PROVISIONAL', 'VERIFIED', 'APPROVED', 'PUBLISHED', 'LOCKED'],
      default: 'PROVISIONAL',
      index: true,
    },
    publishedAt: { type: String },
  },
  { timestamps: true }
);
ExaminationResultSchema.plugin(tenantIsolationPlugin);
ExaminationResultSchema.index({ tenantId: 1, examId: 1, studentId: 1 }, { unique: true });
export const ExaminationResultModel = model<IExaminationResultDocument>('ExaminationResult', ExaminationResultSchema);

// ==========================================
// 8. GRADING SCHEMES, POLICIES & TENANT SETTINGS
// ==========================================

export interface IGradingSchemeDocument extends Omit<IGradingScheme, 'id'>, Document {
  tenantId: Schema.Types.ObjectId;
}

const GradingSchemeSchema = new Schema<IGradingSchemeDocument>(
  {
    name: { type: String, required: true },
    applicableCategories: { type: [String], default: [] },
    applicableStreams: { type: [String], default: [] },
    applicableClasses: { type: [String], default: [] },
    academicYear: { type: String, default: '2026-27' },
    ranges: { type: Schema.Types.Mixed, default: [] },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);
GradingSchemeSchema.plugin(tenantIsolationPlugin);
export const GradingSchemeModel = model<IGradingSchemeDocument>('ExaminationGradingScheme', GradingSchemeSchema);

export interface ICalculationPolicyDocument extends Omit<ICalculationPolicy, 'id'>, Document {
  tenantId: Schema.Types.ObjectId;
}

const CalculationPolicySchema = new Schema<ICalculationPolicyDocument>(
  {
    name: { type: String, required: true },
    method: { type: String, default: 'COMPONENT_WISE' },
    bestOfCount: { type: Number },
    includeOptionalSubjects: { type: Boolean, default: false },
    excludeExemptedFromTotal: { type: Boolean, default: true },
    treatAbsentAsZero: { type: Boolean, default: true },
    requireSeparateTheoryPracticalPass: { type: Boolean, default: true },
    requireInternalSeparatePass: { type: Boolean, default: false },
    requireAllSubjectsPass: { type: Boolean, default: true },
    minSubjectsToPass: { type: Number, default: 5 },
    overallPassingPct: { type: Number, default: 33 },
    graceMarksMax: { type: Number, default: 3 },
    allowDecimalMarks: { type: Boolean, default: true },
    roundingMode: { type: String, default: 'NEAREST_HALF' },
  },
  { timestamps: true }
);
CalculationPolicySchema.plugin(tenantIsolationPlugin);
export const CalculationPolicyModel = model<ICalculationPolicyDocument>(
  'ExaminationCalculationPolicy',
  CalculationPolicySchema
);

export interface IExaminationSettingsDocument extends IExaminationSettings, Document {
  tenantId: Schema.Types.ObjectId;
}

const ExaminationSettingsSchema = new Schema<IExaminationSettingsDocument>(
  {
    academicYear: { type: String, default: '2026-27' },
    defaultDurationMin: { type: Number, default: 180 },
    timeFormat: { type: String, enum: ['12H', '24H'], default: '24H' },
    timezone: { type: String, default: 'Asia/Kolkata' },
    allowDecimalMarks: { type: Boolean, default: true },
    seatLabelFormat: { type: String, default: 'R{row}-C{col}-S{seat}' },
    allowMixedClassSeating: { type: Boolean, default: true },
    maxInvigilationDutiesPerDay: { type: Number, default: 2 },
    allowSubjectTeacherInvigilateOwnSubject: { type: Boolean, default: false },
    requireMarksApprovalBeforeResult: { type: Boolean, default: true },
    requirePrincipalApprovalToPublish: { type: Boolean, default: true },
    showRankOnReportCard: { type: Boolean, default: true },
    defaultReportCardTemplateId: { type: String, default: 'rc-tpl-college-std' },
    subjectTeacherPermissions: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);
ExaminationSettingsSchema.plugin(tenantIsolationPlugin);
ExaminationSettingsSchema.index({ tenantId: 1 }, { unique: true });
export const ExaminationSettingsModel = model<IExaminationSettingsDocument>(
  'ExaminationSettings',
  ExaminationSettingsSchema
);
