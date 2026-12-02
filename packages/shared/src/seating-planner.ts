import { z } from 'zod';

// ==========================================
// PHYSICAL EXAMINATION SEATING CONTRACTS
// Examination -> SeatingPlan -> Room -> Table -> Seat -> Student
// ==========================================

export type PhysicalRoomStatus = 'ACTIVE' | 'INACTIVE' | 'UNDER_MAINTENANCE' | 'TEMPORARILY_UNAVAILABLE';
export type TableShape = 'RECTANGLE' | 'SQUARE' | 'CIRCULAR' | 'CUSTOM';
export type SeatStatus = 'AVAILABLE' | 'OCCUPIED' | 'RESERVED' | 'DISABLED';
export type RoomElementKind =
  | 'ENTRANCE'
  | 'EXIT'
  | 'TEACHER_DESK'
  | 'INVIGILATOR_DESK'
  | 'BLACKBOARD'
  | 'WINDOW'
  | 'DOOR'
  | 'PILLAR'
  | 'RESTRICTED_AREA'
  | 'WALKING_AISLE';

export type PhysicalSeatingStrategy =
  | 'ROLL_SEQUENTIAL'
  | 'CLASS_WISE'
  | 'SECTION_WISE'
  | 'STREAM_WISE'
  | 'MIXED_CLASS'
  | 'RANDOM'
  | 'CUSTOM_MANUAL';

export type SeatingPlanStatus = 'DRAFT' | 'PREVIEW' | 'APPROVED' | 'PUBLISHED' | 'ARCHIVED';

export type PrintOrderMode =
  | 'ROOM_PHYSICAL_ORDER'
  | 'TABLE_WISE'
  | 'ROW_WISE'
  | 'SEAT_WISE'
  | 'ROLL_NUMBER_WISE'
  | 'ENTIRE_EXAMINATION';

export type PaperSizePreset = 'CUSTOM_LABEL' | 'A4_SHEET' | 'A5_SHEET' | 'SINGLE_SLIP';

export interface IExaminationSeat {
  id: string;
  tableId: string;
  seatNumber: number; // 1, 2, 3...
  seatLabel: string;  // e.g. S01, S02, S03 or T02-S01
  positionInTable: { dx: number; dy: number }; // percentage offset inside table visual
  orientation: number; // degrees
  status: SeatStatus;
  disabledReason?: string;
  reservedNote?: string;
}

export interface IExaminationTable {
  id: string;
  roomId: string;
  displayNumber: string; // T01, T02, T03...
  name: string;
  tableType: 'SINGLE_DESK' | 'DUAL_BENCH' | 'TRIPLE_BENCH' | 'ROUND_TABLE' | 'LAB_STATION' | 'CUSTOM';
  width: number;  // px on 1000x650 base room canvas
  height: number; // px
  shape: TableShape;
  orientation: 'HORIZONTAL' | 'VERTICAL' | 'ANGLED';
  seatCount: number; // Independent per table (e.g. 1, 2, 3, 4...)
  seatNumberingFormat: string; // e.g. 'S{00}' or '{table}-S{00}'
  seatArrangement: 'LINEAR_TOP' | 'LINEAR_BOTTOM' | 'ALTERNATING' | 'CIRCULAR' | 'CUSTOM';
  positionX: number; // px in canvas
  positionY: number; // px in canvas
  rotationAngle: number; // degrees
  active: boolean;
  seats: IExaminationSeat[];
}

export interface IRoomLayoutElement {
  id: string;
  kind: RoomElementKind;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotationAngle: number;
}

export interface IPhysicalExaminationRoom {
  id: string;
  tenantId: string;
  name: string;
  roomNumber: string;
  building: string;
  floor: number;
  roomType: 'REGULAR_CLASSROOM' | 'EXAM_HALL' | 'LABORATORY' | 'SPECIAL_ROOM' | 'ACCESSIBLE_ROOM' | 'RESERVED';
  description?: string;
  length: number;
  width: number;
  measurementUnit: 'FEET' | 'METERS';
  canvasWidth: number;
  canvasHeight: number;
  status: PhysicalRoomStatus;
  availableForExams: boolean;
  specialInstructions?: string;
  layoutVersion: number;
  tables: IExaminationTable[];
  elements: IRoomLayoutElement[];
  updatedAt: string;
}

export interface IPhysicalRoomCapacitySummary {
  roomId: string;
  roomNumber: string;
  roomName: string;
  totalTables: number;
  activeTables: number;
  totalSeats: number;
  activeSeats: number;
  occupiedSeats: number;
  availableSeats: number;
  reservedSeats: number;
  disabledSeats: number;
}

export interface ISeparationRulesConfig {
  separateClasses: boolean;
  separateSections: boolean;
  separateStreams: boolean;
  mixDifferentClasses: boolean;
  avoidSameSectionAdjacentOnTable: boolean;
  separateStudentPairs: [string, string][]; // Pairs that must not be in same room
  respectReservedSeats: boolean;
}

export interface IRoomLayoutSnapshot {
  roomId: string;
  roomNumber: string;
  roomName: string;
  building: string;
  floor: number;
  layoutVersion: number;
  canvasWidth: number;
  canvasHeight: number;
  tables: IExaminationTable[];
  elements: IRoomLayoutElement[];
}

export interface IStudentPhysicalSeatAllocation {
  id: string;
  seatingPlanId: string;
  examId: string;
  examName: string;
  examDate: string;
  session: string;
  subjectOrGroup: string;
  studentId: string;
  studentName: string;
  admissionNo: string;
  rollNo: string;
  classId: string;
  className: string;
  sectionId: string;
  stream: string;
  roomId: string;
  roomNumber: string;
  roomName: string;
  building: string;
  tableId: string;
  tableDisplayNumber: string; // e.g. T01
  seatId: string;
  seatNumber: number;
  seatLabel: string; // e.g. S01
  allocationStatus: 'ALLOCATED' | 'CONFIRMED_MANUAL' | 'RESERVED_ALLOCATED';
  physicalSortKey: string; // Deterministic physical room->table->seat key
  assignedAt: string;
}

export interface ISeatingPlan {
  id: string;
  tenantId: string;
  title: string;
  academicYear: string;
  examId: string;
  examName: string;
  examDate: string;
  session: string;
  subjectOrGroup: string;
  applicableStreams: string[];
  applicableClassIds: string[];
  applicableSections: string[];
  eligibleStudentIds: string[];
  selectedRoomIds: string[];
  strategy: PhysicalSeatingStrategy;
  separationRules: ISeparationRulesConfig;
  status: SeatingPlanStatus;
  roomLayoutSnapshots: Record<string, IRoomLayoutSnapshot>; // Frozen layout & table/seat snapshot at confirm/publish!
  unallocatedStudentIds: string[];
  createdBy: string;
  approvedBy?: string;
  publishedBy?: string;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ISeatingSlipPrintTemplate {
  id: string;
  name: string;
  paperSize: PaperSizePreset;
  labelWidthMm: number;  // e.g. 90
  labelHeightMm: number; // e.g. 60
  pageOrientation: 'PORTRAIT' | 'LANDSCAPE';
  labelsPerRow: number;
  labelsPerColumn: number;
  horizontalGapMm: number;
  verticalGapMm: number;
  marginTopMm: number;
  marginLeftMm: number;
  showLogo: boolean;
  showQrCode: boolean;
  showStudentPhoto: boolean;
  showCollegeAddress: boolean;
  showInstructions: boolean;
  showBorder: boolean;
  showCutLines: boolean;
  fontFamily: string;
  fontSizePt: number;
  rollNumberFontSizePt: number;
  headerText: string;
  footerText: string;
  collegeName: string;
  collegeAddress: string;
  printOrder: PrintOrderMode;
}

export interface ISeatingPrintHistoryEntry {
  id: string;
  seatingPlanId: string;
  templateId: string;
  printOrder: PrintOrderMode;
  scope: string; // e.g. 'Room 103 (12 Slips)' or 'Reprint Single: SCI-24-001'
  slipsCount: number;
  isReprint: boolean;
  printedBy: string;
  printedAt: string;
}

export interface ISeatingAuditLog {
  id: string;
  seatingPlanId?: string;
  roomId?: string;
  action:
    | 'ROOM_CREATED'
    | 'ROOM_UPDATED'
    | 'ROOM_DUPLICATED'
    | 'ROOM_DELETED'
    | 'TABLE_MODIFIED'
    | 'SEAT_STATUS_CHANGED'
    | 'LAYOUT_SAVED'
    | 'SEATING_GENERATED'
    | 'STUDENT_MOVED'
    | 'SEATS_SWAPPED'
    | 'ALLOCATION_REMOVED'
    | 'MANUAL_OVERRIDE'
    | 'PLAN_APPROVED'
    | 'PLAN_PUBLISHED'
    | 'SLIP_PRINTED'
    | 'SLIP_REPRINTED';
  actor: string;
  timestamp: string;
  previousState?: string;
  newState?: string;
  reason?: string;
}

export interface ISeatingPlannerSettings {
  // Room Settings
  defaultRoomPrefix: string;
  defaultMeasurementUnit: 'FEET' | 'METERS';
  defaultRoomLength: number;
  defaultRoomWidth: number;
  preventDeleteRoomInConfirmedPlan: boolean;
  // Table Settings
  defaultTableShape: TableShape;
  defaultTableWidth: number;
  defaultTableHeight: number;
  defaultSeatsPerTable: number;
  defaultSeatNumberFormat: string;
  snapToGridPx: number;
  // Allocation Settings
  defaultStrategy: PhysicalSeatingStrategy;
  allowMixedClassDefault: boolean;
  avoidAdjacentSameSectionDefault: boolean;
  allowStudentsViewFullSeatingList: boolean;
  requireApprovalBeforePublish: boolean;
  // Slip Settings
  defaultTemplateId: string;
  defaultPrintOrder: PrintOrderMode;
  // Role Permissions
  permissions: {
    roomCreators: string[];
    layoutEditors: string[];
    seatingGenerators: string[];
    manualEditors: string[];
    planApprovers: string[];
    planPublishers: string[];
    slipPrinters: string[];
  };
}

export const CreatePhysicalRoomSchema = z.object({
  name: z.string().trim().min(2),
  roomNumber: z.string().trim().min(1),
  building: z.string().trim().min(1),
  floor: z.number().int().min(-2).max(30),
  length: z.number().positive(),
  width: z.number().positive(),
  measurementUnit: z.enum(['FEET', 'METERS']),
});
