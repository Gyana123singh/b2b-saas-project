import { Schema, model, Document } from 'mongoose';
import { tenantIsolationPlugin } from '../plugins/tenant-isolation.plugin';
import type {
  IPhysicalExaminationRoom,
  ISeatingAuditLog,
  ISeatingPlan,
  ISeatingPlannerSettings,
  ISeatingPrintHistoryEntry,
  ISeatingSlipPrintTemplate,
  IStudentPhysicalSeatAllocation,
} from '@businessos/shared';

export interface IPhysicalExamRoomDocument extends Omit<IPhysicalExaminationRoom, 'id' | 'tenantId'>, Document {
  tenantId: Schema.Types.ObjectId;
}

const PhysicalExamRoomSchema = new Schema<IPhysicalExamRoomDocument>(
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
    description: { type: String },
    length: { type: Number, default: 40 },
    width: { type: Number, default: 30 },
    measurementUnit: { type: String, enum: ['FEET', 'METERS'], default: 'FEET' },
    canvasWidth: { type: Number, default: 1000 },
    canvasHeight: { type: Number, default: 650 },
    status: {
      type: String,
      enum: ['ACTIVE', 'INACTIVE', 'UNDER_MAINTENANCE', 'TEMPORARILY_UNAVAILABLE'],
      default: 'ACTIVE',
      index: true,
    },
    availableForExams: { type: Boolean, default: true },
    specialInstructions: { type: String },
    layoutVersion: { type: Number, default: 1 },
    tables: { type: Schema.Types.Mixed, default: [] },
    elements: { type: Schema.Types.Mixed, default: [] },
    updatedAt: { type: String, default: () => new Date().toISOString() },
  },
  { timestamps: true }
);
PhysicalExamRoomSchema.plugin(tenantIsolationPlugin);
PhysicalExamRoomSchema.index({ tenantId: 1, roomNumber: 1 }, { unique: true });
export const PhysicalExamRoomModel = model<IPhysicalExamRoomDocument>('PhysicalExamRoom', PhysicalExamRoomSchema);

export interface ISeatingPlanDocument extends Omit<ISeatingPlan, 'id' | 'tenantId'>, Document {
  tenantId: Schema.Types.ObjectId;
}

const SeatingPlanSchema = new Schema<ISeatingPlanDocument>(
  {
    title: { type: String, required: true },
    academicYear: { type: String, required: true, index: true },
    examId: { type: String, required: true, index: true },
    examName: { type: String, required: true },
    examDate: { type: String, required: true },
    session: { type: String, required: true },
    subjectOrGroup: { type: String, default: 'ALL' },
    applicableStreams: { type: [String], default: [] },
    applicableClassIds: { type: [String], default: [] },
    applicableSections: { type: [String], default: [] },
    eligibleStudentIds: { type: [String], default: [] },
    selectedRoomIds: { type: [String], default: [] },
    strategy: { type: String, default: 'ROLL_SEQUENTIAL' },
    separationRules: { type: Schema.Types.Mixed, default: {} },
    status: {
      type: String,
      enum: ['DRAFT', 'PREVIEW', 'APPROVED', 'PUBLISHED', 'ARCHIVED'],
      default: 'DRAFT',
      index: true,
    },
    roomLayoutSnapshots: { type: Schema.Types.Mixed, default: {} },
    unallocatedStudentIds: { type: [String], default: [] },
    createdBy: { type: String, required: true },
    approvedBy: { type: String },
    publishedBy: { type: String },
    publishedAt: { type: String },
  },
  { timestamps: true }
);
SeatingPlanSchema.plugin(tenantIsolationPlugin);
export const SeatingPlanModel = model<ISeatingPlanDocument>('ExamSeatingPlan', SeatingPlanSchema);

export interface IStudentPhysicalAllocationDocument extends Omit<IStudentPhysicalSeatAllocation, 'id'>, Document {
  tenantId: Schema.Types.ObjectId;
}

const StudentPhysicalAllocationSchema = new Schema<IStudentPhysicalAllocationDocument>(
  {
    seatingPlanId: { type: String, required: true, index: true },
    examId: { type: String, required: true, index: true },
    examName: { type: String, required: true },
    examDate: { type: String, required: true },
    session: { type: String, required: true },
    subjectOrGroup: { type: String, default: '' },
    studentId: { type: String, required: true, index: true },
    studentName: { type: String, required: true },
    admissionNo: { type: String, required: true },
    rollNo: { type: String, required: true },
    classId: { type: String, required: true },
    className: { type: String, required: true },
    sectionId: { type: String, required: true },
    stream: { type: String, required: true },
    roomId: { type: String, required: true, index: true },
    roomNumber: { type: String, required: true },
    roomName: { type: String, required: true },
    building: { type: String, required: true },
    tableId: { type: String, required: true },
    tableDisplayNumber: { type: String, required: true },
    seatId: { type: String, required: true },
    seatNumber: { type: Number, required: true },
    seatLabel: { type: String, required: true },
    allocationStatus: {
      type: String,
      enum: ['ALLOCATED', 'CONFIRMED_MANUAL', 'RESERVED_ALLOCATED'],
      default: 'ALLOCATED',
    },
    physicalSortKey: { type: String, required: true },
    assignedAt: { type: String, required: true },
  },
  { timestamps: true }
);
StudentPhysicalAllocationSchema.plugin(tenantIsolationPlugin);
// DB-level guarantees: 1 student <= 1 seat per plan AND 1 seat <= 1 student per plan
StudentPhysicalAllocationSchema.index({ tenantId: 1, seatingPlanId: 1, studentId: 1 }, { unique: true });
StudentPhysicalAllocationSchema.index(
  { tenantId: 1, seatingPlanId: 1, roomId: 1, tableId: 1, seatId: 1 },
  { unique: true }
);
export const StudentPhysicalAllocationModel = model<IStudentPhysicalAllocationDocument>(
  'StudentPhysicalSeatAllocation',
  StudentPhysicalAllocationSchema
);

export interface ISeatingPrintTemplateDocument extends Omit<ISeatingSlipPrintTemplate, 'id'>, Document {
  tenantId: Schema.Types.ObjectId;
}

const SeatingPrintTemplateSchema = new Schema<ISeatingPrintTemplateDocument>(
  {
    name: { type: String, required: true },
    paperSize: { type: String, default: 'CUSTOM_LABEL' },
    labelWidthMm: { type: Number, default: 90 },
    labelHeightMm: { type: Number, default: 60 },
    pageOrientation: { type: String, enum: ['PORTRAIT', 'LANDSCAPE'], default: 'PORTRAIT' },
    labelsPerRow: { type: Number, default: 2 },
    labelsPerColumn: { type: Number, default: 4 },
    horizontalGapMm: { type: Number, default: 4 },
    verticalGapMm: { type: Number, default: 4 },
    marginTopMm: { type: Number, default: 10 },
    marginLeftMm: { type: Number, default: 10 },
    showLogo: { type: Boolean, default: true },
    showQrCode: { type: Boolean, default: true },
    showStudentPhoto: { type: Boolean, default: false },
    showCollegeAddress: { type: Boolean, default: true },
    showInstructions: { type: Boolean, default: true },
    showBorder: { type: Boolean, default: true },
    showCutLines: { type: Boolean, default: true },
    fontFamily: { type: String, default: 'Inter' },
    fontSizePt: { type: Number, default: 10 },
    rollNumberFontSizePt: { type: Number, default: 15 },
    headerText: { type: String, default: 'EXAMINATION DESK SEATING SLIP' },
    footerText: { type: String, default: 'Occupy seat 15 minutes before reporting time.' },
    collegeName: { type: String, default: 'Nalanda Residential College' },
    collegeAddress: { type: String, default: 'Knowledge City Campus, Bengaluru' },
    printOrder: { type: String, default: 'ROOM_PHYSICAL_ORDER' },
  },
  { timestamps: true }
);
SeatingPrintTemplateSchema.plugin(tenantIsolationPlugin);
export const SeatingPrintTemplateModel = model<ISeatingPrintTemplateDocument>(
  'SeatingSlipPrintTemplate',
  SeatingPrintTemplateSchema
);

export interface ISeatingPrintHistoryDocument extends Omit<ISeatingPrintHistoryEntry, 'id'>, Document {
  tenantId: Schema.Types.ObjectId;
}

const SeatingPrintHistorySchema = new Schema<ISeatingPrintHistoryDocument>(
  {
    seatingPlanId: { type: String, required: true, index: true },
    templateId: { type: String, required: true },
    printOrder: { type: String, required: true },
    scope: { type: String, required: true },
    slipsCount: { type: Number, required: true },
    isReprint: { type: Boolean, default: false },
    printedBy: { type: String, required: true },
    printedAt: { type: String, required: true },
  },
  { timestamps: true }
);
SeatingPrintHistorySchema.plugin(tenantIsolationPlugin);
export const SeatingPrintHistoryModel = model<ISeatingPrintHistoryDocument>(
  'SeatingPrintHistory',
  SeatingPrintHistorySchema
);

export interface ISeatingAuditLogDocument extends Omit<ISeatingAuditLog, 'id'>, Document {
  tenantId: Schema.Types.ObjectId;
}

const SeatingAuditLogSchema = new Schema<ISeatingAuditLogDocument>(
  {
    seatingPlanId: { type: String, index: true },
    roomId: { type: String, index: true },
    action: { type: String, required: true },
    actor: { type: String, required: true },
    timestamp: { type: String, required: true },
    previousState: { type: String },
    newState: { type: String },
    reason: { type: String },
  },
  { timestamps: true }
);
SeatingAuditLogSchema.plugin(tenantIsolationPlugin);
export const SeatingAuditLogModel = model<ISeatingAuditLogDocument>('SeatingAuditLog', SeatingAuditLogSchema);

export interface ISeatingSettingsDocument extends ISeatingPlannerSettings, Document {
  tenantId: Schema.Types.ObjectId;
}

const SeatingSettingsSchema = new Schema<ISeatingSettingsDocument>(
  {
    defaultRoomPrefix: { type: String, default: 'Room' },
    defaultMeasurementUnit: { type: String, enum: ['FEET', 'METERS'], default: 'FEET' },
    defaultRoomLength: { type: Number, default: 40 },
    defaultRoomWidth: { type: Number, default: 30 },
    preventDeleteRoomInConfirmedPlan: { type: Boolean, default: true },
    defaultTableShape: { type: String, default: 'RECTANGLE' },
    defaultTableWidth: { type: Number, default: 110 },
    defaultTableHeight: { type: Number, default: 66 },
    defaultSeatsPerTable: { type: Number, default: 2 },
    defaultSeatNumberFormat: { type: String, default: 'S{00}' },
    snapToGridPx: { type: Number, default: 10 },
    defaultStrategy: { type: String, default: 'ROLL_SEQUENTIAL' },
    allowMixedClassDefault: { type: Boolean, default: false },
    avoidAdjacentSameSectionDefault: { type: Boolean, default: true },
    allowStudentsViewFullSeatingList: { type: Boolean, default: false },
    requireApprovalBeforePublish: { type: Boolean, default: true },
    defaultTemplateId: { type: String, default: 'tpl-compact-90x60' },
    defaultPrintOrder: { type: String, default: 'ROOM_PHYSICAL_ORDER' },
    permissions: {
      type: Schema.Types.Mixed,
      default: {
        roomCreators: ['ADMIN', 'COORDINATOR'],
        layoutEditors: ['ADMIN', 'COORDINATOR'],
        seatingGenerators: ['ADMIN', 'COORDINATOR'],
        manualEditors: ['ADMIN', 'COORDINATOR'],
        planApprovers: ['ADMIN', 'PRINCIPAL'],
        planPublishers: ['ADMIN', 'PRINCIPAL'],
        slipPrinters: ['ADMIN', 'COORDINATOR', 'STAFF'],
      },
    },
  },
  { timestamps: true }
);
SeatingSettingsSchema.plugin(tenantIsolationPlugin);
SeatingSettingsSchema.index({ tenantId: 1 }, { unique: true });
export const SeatingSettingsModel = model<ISeatingSettingsDocument>('SeatingPlannerSettings', SeatingSettingsSchema);
