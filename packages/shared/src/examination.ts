  import { z } from 'zod';

// ==========================================
// EXAMINATION TYPES & ENUMS
// ==========================================

export type ExaminationCategory =
  | 'CLASS_TEST'
  | 'MONTHLY_TEST'
  | 'UNIT_TEST'
  | 'HALF_YEARLY'
  | 'ANNUAL'
  | 'PRACTICAL'
  | 'INTERNAL_ASSESSMENT'
  | 'PRE_BOARD'
  | 'MODEL_EXAM'
  | 'CUSTOM';

export type ExaminationStatus =
  | 'DRAFT'
  | 'SCHEDULED'
  | 'ONGOING'
  | 'EVALUATION'
  | 'VERIFIED'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'ARCHIVED';

export type ExamRoomType =
  | 'REGULAR_CLASSROOM'
  | 'EXAM_HALL'
  | 'LABORATORY'
  | 'SPECIAL_ROOM'
  | 'ACCESSIBLE_ROOM'
  | 'RESERVED';

export type SeatingStrategy =
  | 'ROLL_SEQUENTIAL'
  | 'CLASS_WISE'
  | 'SECTION_WISE'
  | 'MIXED_CLASS'
  | 'STREAM_WISE'
  | 'RANDOM'
  | 'CUSTOM_MANUAL';

export type ExamAttendanceStatus =
  | 'PRESENT'
  | 'ABSENT'
  | 'LATE'
  | 'MEDICAL_LEAVE'
  | 'APPROVED_ABSENCE'
  | 'MALPRACTICE';

export type MarksCellStatus =
  | 'PENDING'
  | 'ENTERED'
  | 'ABSENT'
  | 'EXEMPTED'
  | 'WITHHELD'
  | 'MALPRACTICE'
  | 'NOT_APPLICABLE';

export type MarksApprovalStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'CORRECTION_REQUESTED'
  | 'APPROVED'
  | 'REJECTED'
  | 'LOCKED';

export type CalculationMethod =
  | 'SIMPLE_SUM'
  | 'WEIGHTED_SUM'
  | 'PERCENTAGE_CONVERSION'
  | 'COMPONENT_WISE'
  | 'BEST_OF_N'
  | 'AVERAGE'
  | 'CUSTOM';

export type AssessmentComponentKey =
  | 'WRITTEN'
  | 'THEORY'
  | 'PRACTICAL'
  | 'INTERNAL'
  | 'ASSIGNMENT'
  | 'PROJECT'
  | 'VIVA'
  | 'ATTENDANCE';

// ==========================================
// CONFIGURABLE EXAMINATION MODELS
// ==========================================

export interface IAssessmentComponentConfig {
  key: AssessmentComponentKey | string;
  label: string;
  maxMarks: number;
  passingMarks: number;
  weightagePct: number;
  optional?: boolean;
}

export interface IGradeRange {
  id: string;
  gradeName: string;
  minPercentage: number;
  maxPercentage: number;
  gradePoint: number;
  description: string;
  isPass: boolean;
  remarks: string;
}

export interface IGradingScheme {
  id: string;
  name: string;
  applicableCategories: ExaminationCategory[];
  applicableStreams: string[];
  applicableClasses: string[];
  academicYear: string;
  ranges: IGradeRange[];
  active: boolean;
}

export interface ICalculationPolicy {
  id: string;
  name: string;
  method: CalculationMethod;
  bestOfCount?: number;
  includeOptionalSubjects: boolean;
  excludeExemptedFromTotal: boolean;
  treatAbsentAsZero: boolean;
  requireSeparateTheoryPracticalPass: boolean;
  requireInternalSeparatePass: boolean;
  requireAllSubjectsPass: boolean;
  minSubjectsToPass: number;
  overallPassingPct: number;
  graceMarksMax: number;
  allowDecimalMarks: boolean;
  roundingMode: 'NEAREST_HALF' | 'ROUND_UP' | 'ROUND_DOWN' | 'EXACT_2DP';
}

export interface IExaminationTypeConfig {
  id: string;
  name: string;
  shortCode: string;
  description: string;
  category: ExaminationCategory;
  applicableClasses: string[];
  applicableStreams: string[];
  applicableSubjects: string[];
  defaultMaxMarks: number;
  defaultPassingMarks: number;
  defaultGradingSchemeId: string;
  defaultComponents: IAssessmentComponentConfig[];
  defaultCalculationMethod: CalculationMethod;
  active: boolean;
}

export interface IExamSubjectConfig {
  id: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  classId: string;
  sectionId: string;
  stream: string;
  isOptional?: boolean;
  maxMarks: number;
  passingMarks: number;
  components: IAssessmentComponentConfig[];
  examDate: string;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  durationMin: number;
  teacherId?: string;
  teacherName?: string;
  roomId?: string;
  roomName?: string;
}

export interface IExamination {
  id: string;
  tenantId: string;
  name: string;
  code: string;
  examTypeId: string;
  examTypeName: string;
  category: ExaminationCategory;
  academicYear: string;
  termOrSemester: string;
  session: string;
  startDate: string;
  endDate: string;
  resultPublishDate: string;
  applicableStreams: string[];
  applicableClassIds: string[];
  applicableSections: string[];
  eligibleStudentIds: string[];
  subjects: IExamSubjectConfig[];
  gradingSchemeId: string;
  calculationPolicyId: string;
  status: ExaminationStatus;
  timetableStatus: 'DRAFT' | 'APPROVED' | 'PUBLISHED';
  resultStatus: 'PENDING' | 'CALCULATED' | 'APPROVED' | 'PUBLISHED';
  description?: string;
  instructions?: string;
  createdBy: string;
  approvedBy?: string;
  publishedBy?: string;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IExaminationRoom {
  id: string;
  name: string;
  roomNumber: string;
  building: string;
  floor: number;
  roomType: ExamRoomType;
  rows: number;
  columns: number;
  benchesCount: number;
  seatsPerBench: number;
  totalCapacity: number;
  availableSeats: number;
  status: 'ACTIVE' | 'MAINTENANCE' | 'INACTIVE';
  specialInstructions?: string;
}

export interface ISeatingAllocation {
  id: string;
  examId: string;
  examDate: string;
  session: string; // 'MORNING' | 'AFTERNOON' | string
  subjectId?: string;
  roomId: string;
  roomNumber: string;
  roomName: string;
  rowNum: number;
  colNum: number;
  benchNumber: number;
  seatNumber: number;
  seatLabel: string; // e.g. R1-C2-S1
  studentId: string;
  studentName: string;
  rollNo: string;
  admissionNo: string;
  classId: string;
  className: string;
  sectionId: string;
  stream: string;
  confirmedManual?: boolean;
}

export interface IInvigilatorAssignment {
  id: string;
  examId: string;
  examDate: string;
  session: string;
  subjectId: string;
  subjectName: string;
  roomId: string;
  roomNumber: string;
  mainInvigilatorId: string;
  mainInvigilatorName: string;
  assistantInvigilatorId?: string;
  assistantInvigilatorName?: string;
  reportingTime: string;
  dutyStartTime: string;
  dutyEndTime: string;
  status: 'ASSIGNED' | 'CONFIRMED' | 'SUBSTITUTED' | 'CANCELLED';
  specialInstructions?: string;
}

export interface IExamAttendanceRecord {
  id: string;
  examId: string;
  examDate: string;
  roomId: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  className: string;
  sectionId: string;
  seatLabel: string;
  status: ExamAttendanceStatus;
  remarks?: string;
  markedBy: string;
  markedAt: string;
}

export interface IMarksEntry {
  id: string;
  examId: string;
  subjectConfigId: string;
  subjectId: string;
  subjectName: string;
  classId: string;
  sectionId: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  componentMarks: Record<string, number>; // component key -> numeric mark
  obtainedTotal: number;
  maxTotal: number;
  status: MarksCellStatus;
  approvalStatus: MarksApprovalStatus;
  enteredByTeacherId: string;
  enteredByName: string;
  versionLock: number;
  rejectionReason?: string;
  updatedAt: string;
}

export interface IMarksCorrectionLog {
  id: string;
  examId: string;
  studentId: string;
  studentName: string;
  subjectId: string;
  subjectName: string;
  previousValue: Record<string, number>;
  newValue: Record<string, number>;
  previousTotal: number;
  newTotal: number;
  changedBy: string;
  reason: string;
  timestamp: string;
}

export interface ISubjectCalculatedResult {
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  isOptional?: boolean;
  status: MarksCellStatus;
  componentMarks: Record<string, number>;
  componentConfigs: IAssessmentComponentConfig[];
  obtainedMarks: number;
  maxMarks: number;
  percentage: number;
  passingMarks: number;
  isPass: boolean;
  grade: string;
  gradePoint: number;
}

export interface IStudentExaminationResult {
  id: string;
  examId: string;
  examName: string;
  academicYear: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  admissionNo: string;
  classId: string;
  className: string;
  sectionId: string;
  stream: string;
  subjectResults: ISubjectCalculatedResult[];
  totalObtained: number;
  totalMax: number;
  overallPercentage: number;
  overallGrade: string;
  overallGradePoint: number;
  subjectsPassed: number;
  subjectsFailed: number;
  absentCount: number;
  exemptedCount: number;
  graceApplied: number;
  overallResult: 'PASS' | 'FAIL' | 'COMPARTMENT' | 'ABSENT' | 'WITHHELD';
  rank?: number;
  teacherRemarks: string;
  principalRemarks: string;
  appliedPolicySnapshot: ICalculationPolicy;
  appliedGradingSnapshot: IGradingScheme;
  approvalStatus: 'PROVISIONAL' | 'VERIFIED' | 'APPROVED' | 'PUBLISHED' | 'LOCKED';
  publishedAt?: string;
}

export interface IDynamicReportCardTemplate {
  id: string;
  name: string;
  collegeName: string;
  collegeAddress: string;
  logoText: string;
  accentColor: string;
  showDob: boolean;
  showRank: boolean;
  showAttendanceSummary: boolean;
  showComponentBreakdown: boolean;
  customFields: { key: string; label: string; defaultValue: string }[];
  signatureTitles: string[];
  applicableStreams: string[];
  active: boolean;
}

export interface IGeneratedStudentReportCard {
  id: string;
  examId: string;
  examName: string;
  academicYear: string;
  studentId: string;
  templateId: string;
  templateSnapshot: IDynamicReportCardTemplate;
  resultSnapshot: IStudentExaminationResult;
  qrHash: string;
  generatedAt: string;
  published: boolean;
}

export interface IExaminationSettings {
  academicYear: string;
  defaultDurationMin: number;
  timeFormat: '12H' | '24H';
  timezone: string;
  allowDecimalMarks: boolean;
  seatLabelFormat: string;
  allowMixedClassSeating: boolean;
  maxInvigilationDutiesPerDay: number;
  allowSubjectTeacherInvigilateOwnSubject: boolean;
  requireMarksApprovalBeforeResult: boolean;
  requirePrincipalApprovalToPublish: boolean;
  showRankOnReportCard: boolean;
  defaultReportCardTemplateId: string;
  subjectTeacherPermissions: Record<string, { subjectIds: string[]; classIds: string[] }>;
}

export const CreateExaminationSchema = z.object({
  name: z.string().trim().min(3, 'Examination name is required'),
  code: z.string().trim().min(2, 'Examination code is required'),
  examTypeId: z.string().min(1),
  academicYear: z.string().min(4),
  termOrSemester: z.string().min(1),
  session: z.string().min(1),
  startDate: z.string().min(8),
  endDate: z.string().min(8),
  resultPublishDate: z.string().min(8),
  applicableStreams: z.array(z.string()).min(1),
  applicableClassIds: z.array(z.string()).min(1),
  applicableSections: z.array(z.string()).min(1),
});
