import { z } from 'zod';

// ==========================================
// TIMETABLE ENUMS & LITERALS
// ==========================================

export type TimetableStatus =
  | 'DRAFT'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'ARCHIVED';

export type TimetableType =
  | 'REGULAR'
  | 'EXAMINATION'
  | 'PRACTICAL_LAB'
  | 'SPECIAL'
  | 'REVISION'
  | 'WEEKEND'
  | 'CUSTOM';

export type TimetableRowType =
  | 'TEACHING_PERIOD'
  | 'BREAK'
  | 'LUNCH'
  | 'ASSEMBLY'
  | 'LIBRARY'
  | 'SPORTS'
  | 'PRACTICAL'
  | 'EXAMINATION'
  | 'FREE_PERIOD'
  | 'CUSTOM_ACTIVITY';

export type WorkingDaysPreset =
  | 'MON_FRI'
  | 'MON_SAT'
  | 'MON_SUN'
  | 'CUSTOM';

export type TimetableVisibilityMode =
  | 'OWN_ONLY'
  | 'COMPLETE_COLLEGE'
  | 'OWN_PLUS_AUTHORIZED_CLASSES';

export type TimeDisplayFormat = '12H' | '24H' | 'CUSTOM';

export type ReminderChannel =
  | 'IN_APP'
  | 'MOBILE_PUSH'
  | 'EMAIL'
  | 'SMS'
  | 'WHATSAPP';

export type ReminderDeliveryStatus =
  | 'SCHEDULED'
  | 'QUEUED'
  | 'PROCESSING'
  | 'ACCEPTED_BY_PROVIDER'
  | 'DELIVERED'
  | 'FAILED'
  | 'CANCELLED'
  | 'EXPIRED';

export type ReminderClassCategory =
  | 'REGULAR'
  | 'PRACTICAL'
  | 'LABORATORY'
  | 'EXAMINATION'
  | 'SUBSTITUTE'
  | 'SPECIAL';

export type SubstituteStatus =
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED';

// ==========================================
// CORE TIMETABLE INTERFACES
// ==========================================

export interface IAcademicSubjectRef {
  id: string;
  code: string;
  name: string;
  department: string;
  streams: string[];
  eligibleClasses: string[];
  isPractical?: boolean;
  defaultRoomId?: string;
}

export interface IAcademicTeacherRef {
  id: string;
  userId?: string;
  name: string;
  department: string;
  specialization: string;
  email: string;
  phone: string;
  maxWeeklyPeriods: number;
  unavailableSlots?: { dayKey: string; startTime: string; endTime: string; reason?: string }[];
  onLeaveDates?: string[];
  workingHours?: { start: string; end: string };
  active: boolean;
}

export interface IAcademicClassRef {
  id: string;
  name: string;
  stream: string;
  sections: string[];
  academicYear: string;
  defaultRoomId?: string;
}

export interface IAcademicRoomRef {
  id: string;
  code: string;
  name: string;
  building: string;
  type: 'CLASSROOM' | 'LABORATORY' | 'AUDITORIUM' | 'SEMINAR_HALL' | 'STUDY_HALL';
  capacity: number;
}

export interface ITeacherSubjectMapping {
  id: string;
  teacherId: string;
  subjectId: string;
  academicYear: string;
  stream: string;
  classId: string;
  section?: string;
  isPractical: boolean;
  roomId?: string;
  maxWeeklyPeriods: number;
  preferredPeriods?: string[];
  availableDays?: string[];
  active: boolean;
}

export interface ITimetableRowConfig {
  id: string;
  label: string;
  periodNumber?: number;
  rowType: TimetableRowType;
  startTime: string; // HH:mm 24h canonical
  endTime: string;   // HH:mm 24h canonical
  customHourLabel?: string;
  heightPx?: number;
  requireTeacherForBreak?: boolean;
}

export interface ITimetableColumnConfig {
  id: string; // e.g., MON, TUE, WED...
  dayKey: string;
  label: string;
  columnType: 'WORKING_DAY' | 'WEEKEND' | 'SPECIAL_SESSION' | 'CUSTOM';
  widthPx?: number;
}

export interface ITimetableCellAssignment {
  rowId: string;
  columnId: string;
  periodId: string;
  day: string;
  startTime: string;
  endTime: string;
  periodType: TimetableRowType;
  subjectId?: string;
  subjectName?: string;
  teacherId?: string;
  teacherName?: string;
  coTeacherIds?: string[];
  classId: string;
  sectionId: string;
  streamId: string;
  roomId?: string;
  roomName?: string;
  customLabel?: string;
  notes?: string;
  assignmentStatus: 'ASSIGNED' | 'UNASSIGNED' | 'CONFLICT_OVERRIDDEN' | 'CANCELLED' | 'SUBSTITUTED';
  overrideReason?: string;
  changedSinceLastVersion?: boolean;
}

export interface ITimetable {
  id: string;
  tenantId: string;
  name: string;
  academicYear: string;
  admissionSession: string;
  stream: string;
  classId: string;
  className: string;
  sectionId: string;
  semester?: string;
  timetableType: TimetableType;
  workingDaysPreset: WorkingDaysPreset;
  effectiveStartDate: string;
  effectiveEndDate: string;
  defaultPeriodDurationMin: number;
  defaultRoomId?: string;
  status: TimetableStatus;
  version: number;
  versionLock: number; // Optimistic Concurrency Control
  rows: ITimetableRowConfig[];
  columns: ITimetableColumnConfig[];
  cells: Record<string, ITimetableCellAssignment>; // key: `${rowId}::${columnId}`
  createdBy: string;
  updatedBy: string;
  reviewedBy?: string;
  approvedBy?: string;
  publishedBy?: string;
  publishedAt?: string;
  scheduledPublishAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ITimetableVersion {
  id: string;
  timetableId: string;
  version: number;
  statusAtSnapshot: TimetableStatus;
  publishedBy: string;
  publishedAt: string;
  changeSummary: string;
  rows: ITimetableRowConfig[];
  columns: ITimetableColumnConfig[];
  cells: Record<string, ITimetableCellAssignment>;
}

export interface ISubstituteAssignment {
  id: string;
  timetableId: string;
  date: string; // YYYY-MM-DD
  dayKey: string;
  rowId: string;
  columnId: string;
  startTime: string;
  endTime: string;
  classId: string;
  className: string;
  sectionId: string;
  subjectId: string;
  subjectName: string;
  roomId?: string;
  roomName?: string;
  originalTeacherId: string;
  originalTeacherName: string;
  substituteTeacherId: string;
  substituteTeacherName: string;
  reason: string;
  status: SubstituteStatus;
  assignedBy: string;
  createdAt: string;
}

export interface ITimetableConflict {
  id: string;
  severity: 'ERROR' | 'WARNING';
  kind:
    | 'TEACHER_CONFLICT'
    | 'ROOM_CONFLICT'
    | 'CLASS_SECTION_CONFLICT'
    | 'TEACHER_ON_LEAVE'
    | 'TEACHER_UNAVAILABLE'
    | 'OUTSIDE_WORKING_HOURS'
    | 'MAX_WEEKLY_PERIODS_EXCEEDED'
    | 'INVALID_TIME_RANGE'
    | 'OVERLAPPING_PERIODS'
    | 'MISSING_SUBJECT'
    | 'MISSING_TEACHER'
    | 'TEACHER_SUBJECT_MISMATCH';
  timetableId: string;
  cellKey?: string;
  rowId: string;
  columnId?: string;
  day?: string;
  startTime: string;
  endTime: string;
  message: string;
  conflictingWithTimetableName?: string;
  teacherId?: string;
  roomId?: string;
  suggestedTeacherIds?: string[];
  suggestedRoomIds?: string[];
  overridden?: boolean;
  overrideReason?: string;
}

// ==========================================
// VISIBILITY & GENERAL SETTINGS
// ==========================================

export interface ITimetableVisibilitySettings {
  mode: TimetableVisibilityMode;
  authorizedClassesByTeacher: Record<string, string[]>; // teacherId -> classIds
  allowTeachersViewMobile: boolean;
  allowTeachersDownload: boolean;
  allowTeachersPrint: boolean;
  allowTeachersViewPreviousVersions: boolean;
  allowTeachersViewChanges: boolean;
  allowTeachersViewSubstitutes: boolean;
  allowTeachersViewRoomsAndLabs: boolean;
  allowTeachersCustomizeReminders: boolean;
}

export interface ITimetableGeneralSettings {
  defaultView: 'DAILY' | 'WEEKLY' | 'LIST' | 'CALENDAR';
  institutionTimezone: string;
  timeFormat: TimeDisplayFormat;
  customHourFormat?: string;
  firstDayOfWeek: string;
  defaultWorkingDays: string[];
  defaultAcademicYear: string;
  defaultPeriodDurationMin: number;
  minPeriodDurationMin: number;
  maxPeriodDurationMin: number;
  allowOverlappingPeriods: boolean;
  requireTeacherSubjectMapping: boolean;
  allowMultipleTeachersPerPeriod: boolean;
  allowCoTeaching: boolean;
  defaultMaxWeeklyPeriodsPerTeacher: number;
  requireApprovalForTeacherReassignment: boolean;
  requirePrincipalApprovalToPublish: boolean;
  allowScheduledPublication: boolean;
  notifyTeachersOnPublish: boolean;
  notifyStudentsOnPublish: boolean;
  requireReasonForEmergencyChanges: boolean;
}

// ==========================================
// REMINDER & NOTIFICATION SYSTEM TYPES
// ==========================================

export interface IReminderCategorySchedule {
  category: ReminderClassCategory;
  enabled: boolean;
  intervalsBeforeMin: number[];
  notifyAtStart: boolean;
  notifyAtEnd: boolean;
}

export interface IReminderTemplate {
  id: string;
  key:
    | 'REMINDER_30M'
    | 'REMINDER_15M'
    | 'REMINDER_5M'
    | 'REMINDER_CUSTOM'
    | 'CLASS_STARTED'
    | 'CLASS_ENDED'
    | 'BREAK_ENDING'
    | 'ROOM_CHANGED'
    | 'TIMETABLE_CHANGED'
    | 'SUBSTITUTE_ASSIGNED'
    | 'DAILY_SUMMARY'
    | 'WEEKLY_SUMMARY';
  name: string;
  subject: string;
  body: string;
  enabled: boolean;
  channels: ReminderChannel[];
}

export interface ITeacherReminderOverride {
  teacherId: string;
  enabled: boolean;
  intervalsBeforeMin: number[];
  channels: ReminderChannel[];
  dailyScheduleEnabled: boolean;
  weeklyScheduleEnabled: boolean;
  quietHoursStart?: string; // HH:mm
  quietHoursEnd?: string;   // HH:mm
  weekendNotifications: boolean;
  holidayNotifications: boolean;
  managedByAdmin: boolean;
}

export interface IReminderGlobalSettings {
  remindersEnabled: boolean;
  allNotificationsEnabled: boolean;
  allowMultipleReminders: boolean;
  intervalsBeforeMin: number[]; // e.g. [30, 15, 5]
  customIntervalsMin: number[];
  notifyClassStart: boolean;
  notifyClassEnd: boolean;
  notifyNextClass: boolean;
  notifyDailyTimetable: boolean;
  dailySummaryTime: string; // "07:00"
  notifyEndOfDaySummary: boolean;
  endOfDaySummaryTime: string; // "18:00"
  notifyWeeklyTimetable: boolean;
  notifyTimetableChanges: boolean;
  notifySubstitutes: boolean;
  notifyRoomChanges: boolean;
  notifyEmergencyChanges: boolean;
  notifyBreakTransitions: boolean;
  categorySchedules: IReminderCategorySchedule[];
  enabledChannels: Record<ReminderChannel, boolean>;
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  weeklyHolidays: string[];
  publicHolidays: string[]; // YYYY-MM-DD
  suppressRoutineOnHolidays: boolean;
  maxRetryCount: number;
  retryDelaySec: number;
}

export interface IReminderDeliveryLog {
  id: string;
  idempotencyKey: string;
  tenantId: string;
  timetableId: string;
  timetableVersion: number;
  teacherId: string;
  teacherName: string;
  subjectName: string;
  className: string;
  sectionId: string;
  roomName?: string;
  periodTime: string;
  reminderType: string;
  templateKey: IReminderTemplate['key'];
  channel: ReminderChannel;
  scheduledForIso: string;
  processedAtIso?: string;
  status: ReminderDeliveryStatus;
  renderedMessage: string;
  providerResponse?: string;
  failureReason?: string;
  retryCount: number;
}

export interface ITimetableAuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  actorRole: string;
  module: 'TIMETABLE' | 'MAPPING' | 'SUBSTITUTE' | 'VISIBILITY' | 'REMINDERS' | 'PUBLICATION';
  action: string;
  targetId: string;
  details: string;
}

export interface IDerivedTeacherPeriod {
  timetableId: string;
  timetableName: string;
  timetableType: TimetableType;
  version: number;
  rowId: string;
  columnId: string;
  day: string;
  startTime: string;
  endTime: string;
  periodNumber?: number;
  periodLabel: string;
  periodType: TimetableRowType;
  subjectId?: string;
  subjectName: string;
  classId: string;
  className: string;
  sectionId: string;
  stream: string;
  teacherId?: string;
  teacherName: string;
  roomId?: string;
  roomName: string;
  isSubstitute?: boolean;
  originalTeacherName?: string;
  changedSinceLastVersion?: boolean;
}

// ==========================================
// ZOD VALIDATION SCHEMAS
// ==========================================

export const ALLOWED_REMINDER_VARIABLES = [
  'teacher_name',
  'subject_name',
  'class_name',
  'section',
  'stream',
  'period_number',
  'start_time',
  'end_time',
  'room',
  'old_room',
  'new_room',
  'laboratory',
  'building',
  'day',
  'date',
  'college_name',
  'time_remaining',
  'next_subject',
  'next_start_time',
  'change_details',
] as const;

export const CreateTimetableConfigSchema = z.object({
  name: z.string().trim().min(3, 'Timetable name must be at least 3 characters').max(120),
  academicYear: z.string().trim().min(4),
  admissionSession: z.string().trim().min(2),
  stream: z.string().trim().min(2),
  classId: z.string().trim().min(1),
  className: z.string().trim().min(1),
  sectionId: z.string().trim().min(1),
  semester: z.string().optional(),
  timetableType: z.enum(['REGULAR', 'EXAMINATION', 'PRACTICAL_LAB', 'SPECIAL', 'REVISION', 'WEEKEND', 'CUSTOM']),
  workingDaysPreset: z.enum(['MON_FRI', 'MON_SAT', 'MON_SUN', 'CUSTOM']),
  customDays: z.array(z.string()).optional(),
  effectiveStartDate: z.string().min(8),
  effectiveEndDate: z.string().min(8),
  defaultPeriodDurationMin: z.number().int().min(15).max(240),
  defaultRoomId: z.string().optional(),
});

export const TimetableVisibilitySchema = z.object({
  mode: z.enum(['OWN_ONLY', 'COMPLETE_COLLEGE', 'OWN_PLUS_AUTHORIZED_CLASSES']),
  authorizedClassesByTeacher: z.record(z.array(z.string())).default({}),
  allowTeachersViewMobile: z.boolean(),
  allowTeachersDownload: z.boolean(),
  allowTeachersPrint: z.boolean(),
  allowTeachersViewPreviousVersions: z.boolean(),
  allowTeachersViewChanges: z.boolean(),
  allowTeachersViewSubstitutes: z.boolean(),
  allowTeachersViewRoomsAndLabs: z.boolean(),
  allowTeachersCustomizeReminders: z.boolean(),
});
