import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  cellKey,
  generateReminderJobsForDate,
  type IAcademicClassRef,
  type IAcademicRoomRef,
  type IAcademicSubjectRef,
  type IAcademicTeacherRef,
  type IReminderDeliveryLog,
  type IReminderGlobalSettings,
  type IReminderTemplate,
  type ISubstituteAssignment,
  type ITeacherReminderOverride,
  type ITeacherSubjectMapping,
  type ITimetable,
  type ITimetableCellAssignment,
  type ITimetableGeneralSettings,
  type ITimetableRowConfig,
  type ITimetableVersion,
  type ITimetableVisibilitySettings,
  type TimetableRowType,
  type TimetableType,
  validateTimetableGridConflicts,
  type WorkingDaysPreset,
} from '@/utils/timetable-engine';

const CLASSES: IAcademicClassRef[] = [
  { id: 'cls-xi-sci', name: 'Class XI Science', stream: 'SCIENCE', sections: ['A', 'B'], academicYear: '2026-27', defaultRoomId: 'rm-101' },
  { id: 'cls-xii-sci', name: 'Class XII Science', stream: 'SCIENCE', sections: ['A', 'B'], academicYear: '2026-27', defaultRoomId: 'rm-302' },
  { id: 'cls-xi-com', name: 'Class XI Commerce', stream: 'COMMERCE', sections: ['A'], academicYear: '2026-27', defaultRoomId: 'rm-204' },
  { id: 'cls-xi-art', name: 'Class XI Arts', stream: 'ARTS', sections: ['A'], academicYear: '2026-27', defaultRoomId: 'rm-102' },
];

const ROOMS: IAcademicRoomRef[] = [
  { id: 'rm-101', code: 'H-101', name: 'Lecture Hall 101', building: 'Academic Block A', type: 'CLASSROOM', capacity: 60 },
  { id: 'rm-102', code: 'A-102', name: 'Arts Pavilion 102', building: 'Humanities Wing', type: 'CLASSROOM', capacity: 45 },
  { id: 'rm-204', code: 'C-204', name: 'Room 204', building: 'Academic Block B', type: 'CLASSROOM', capacity: 55 },
  { id: 'rm-302', code: 'S-302', name: 'Room 302', building: 'Science Block', type: 'CLASSROOM', capacity: 50 },
  { id: 'lab-phy', code: 'LAB-PHY', name: 'Physics Lab I', building: 'Science Labs', type: 'LABORATORY', capacity: 32 },
  { id: 'lab-cs', code: 'LAB-CS', name: 'Maker & AI Lab', building: 'Tech Wing', type: 'LABORATORY', capacity: 40 },
];

const SUBJECTS: IAcademicSubjectRef[] = [
  { id: 'sub-phy', code: 'PHY', name: 'Physics', department: 'Sciences', streams: ['SCIENCE'], eligibleClasses: ['cls-xi-sci', 'cls-xii-sci'], isPractical: true, defaultRoomId: 'lab-phy' },
  { id: 'sub-chem', code: 'CHM', name: 'Chemistry', department: 'Sciences', streams: ['SCIENCE'], eligibleClasses: ['cls-xi-sci', 'cls-xii-sci'], isPractical: true, defaultRoomId: 'rm-302' },
  { id: 'sub-math', code: 'MTH', name: 'Mathematics', department: 'Mathematics', streams: ['SCIENCE', 'COMMERCE'], eligibleClasses: ['cls-xi-sci', 'cls-xii-sci', 'cls-xi-com'], defaultRoomId: 'rm-204' },
  { id: 'sub-cs', code: 'CS', name: 'Computer Science', department: 'CS & AI', streams: ['SCIENCE', 'COMMERCE'], eligibleClasses: ['cls-xi-sci', 'cls-xii-sci', 'cls-xi-com'], isPractical: true, defaultRoomId: 'lab-cs' },
  { id: 'sub-eng', code: 'ENG', name: 'English', department: 'Humanities', streams: ['SCIENCE', 'COMMERCE', 'ARTS'], eligibleClasses: ['cls-xi-sci', 'cls-xii-sci', 'cls-xi-com', 'cls-xi-art'], defaultRoomId: 'rm-101' },
  { id: 'sub-acc', code: 'ACC', name: 'Accountancy', department: 'Commerce', streams: ['COMMERCE'], eligibleClasses: ['cls-xi-com'], defaultRoomId: 'rm-204' },
  { id: 'sub-eco', code: 'ECO', name: 'Economics', department: 'Commerce', streams: ['COMMERCE', 'ARTS'], eligibleClasses: ['cls-xi-com', 'cls-xi-art'], defaultRoomId: 'rm-204' },
];

const TEACHERS: IAcademicTeacherRef[] = [
  { id: 'tch-1', userId: 'tch-1', name: 'Dr. Marcus Sterling', department: 'Physics', specialization: 'Quantum & Mechanics', email: 'm.sterling@nalanda.edu', phone: '+91 9811100001', maxWeeklyPeriods: 24, workingHours: { start: '08:00', end: '16:30' }, active: true },
  { id: 'tch-2', userId: 'tch-2', name: 'Dr. Harrison Wells', department: 'Chemistry', specialization: 'Organic Chemistry', email: 'h.wells@nalanda.edu', phone: '+91 9811100002', maxWeeklyPeriods: 22, workingHours: { start: '08:30', end: '16:00' }, active: true },
  { id: 'tch-3', userId: 'tch-3', name: 'Elena Rostova', department: 'Commerce', specialization: 'Accountancy & Finance', email: 'e.rostova@nalanda.edu', phone: '+91 9811100003', maxWeeklyPeriods: 24, workingHours: { start: '08:30', end: '16:30' }, active: true },
  { id: 'tch-4', userId: 'tch-4', name: 'Julian Henderson', department: 'English', specialization: 'Literature & Debate', email: 'j.henderson@nalanda.edu', phone: '+91 9811100004', maxWeeklyPeriods: 22, workingHours: { start: '08:30', end: '16:00' }, active: true },
  { id: 'tch-5', userId: 'tch-5', name: 'Prof. Hannah Alvarez', department: 'Mathematics', specialization: 'Calculus', email: 'h.alvarez@nalanda.edu', phone: '+91 9811100005', maxWeeklyPeriods: 24, workingHours: { start: '08:00', end: '16:00' }, active: true },
  { id: 'tch-6', userId: 'tch-6', name: 'Ms. Mei Chen', department: 'Computer Science', specialization: 'AI & Python', email: 'm.chen@nalanda.edu', phone: '+91 9811100006', maxWeeklyPeriods: 24, workingHours: { start: '08:30', end: '16:30' }, active: true },
];

const INITIAL_MAPPINGS: ITeacherSubjectMapping[] = [
  { id: 'mmap-1', teacherId: 'tch-1', subjectId: 'sub-phy', academicYear: '2026-27', stream: 'SCIENCE', classId: 'cls-xi-sci', isPractical: true, roomId: 'lab-phy', maxWeeklyPeriods: 16, active: true },
  { id: 'mmap-2', teacherId: 'tch-1', subjectId: 'sub-phy', academicYear: '2026-27', stream: 'SCIENCE', classId: 'cls-xii-sci', isPractical: true, roomId: 'lab-phy', maxWeeklyPeriods: 16, active: true },
  { id: 'mmap-3', teacherId: 'tch-2', subjectId: 'sub-chem', academicYear: '2026-27', stream: 'SCIENCE', classId: 'ALL', isPractical: true, roomId: 'rm-302', maxWeeklyPeriods: 14, active: true },
  { id: 'mmap-4', teacherId: 'tch-5', subjectId: 'sub-math', academicYear: '2026-27', stream: 'ALL', classId: 'ALL', isPractical: false, roomId: 'rm-204', maxWeeklyPeriods: 22, active: true },
  { id: 'mmap-5', teacherId: 'tch-6', subjectId: 'sub-cs', academicYear: '2026-27', stream: 'ALL', classId: 'ALL', isPractical: true, roomId: 'lab-cs', maxWeeklyPeriods: 18, active: true },
  { id: 'mmap-6', teacherId: 'tch-4', subjectId: 'sub-eng', academicYear: '2026-27', stream: 'ALL', classId: 'ALL', isPractical: false, roomId: 'rm-101', maxWeeklyPeriods: 18, active: true },
  { id: 'mmap-7', teacherId: 'tch-3', subjectId: 'sub-acc', academicYear: '2026-27', stream: 'COMMERCE', classId: 'ALL', isPractical: false, roomId: 'rm-204', maxWeeklyPeriods: 16, active: true },
  { id: 'mmap-8', teacherId: 'tch-3', subjectId: 'sub-eco', academicYear: '2026-27', stream: 'ALL', classId: 'ALL', isPractical: false, roomId: 'rm-204', maxWeeklyPeriods: 16, active: true },
];

const INITIAL_ROWS: ITimetableRowConfig[] = [
  { id: 'r-p1', label: 'Period 1', periodNumber: 1, rowType: 'TEACHING_PERIOD', startTime: '09:00', endTime: '09:45' },
  { id: 'r-p2', label: 'Period 2', periodNumber: 2, rowType: 'TEACHING_PERIOD', startTime: '09:45', endTime: '10:30' },
  { id: 'r-brk', label: 'Short Break', rowType: 'BREAK', startTime: '10:30', endTime: '10:45' },
  { id: 'r-p3', label: 'Period 3', periodNumber: 3, rowType: 'TEACHING_PERIOD', startTime: '10:45', endTime: '11:30' },
  { id: 'r-p4', label: 'Period 4 (Lab)', periodNumber: 4, rowType: 'PRACTICAL', startTime: '11:30', endTime: '12:30' },
];

const INITIAL_COLS: ITimetable['columns'] = [
  { id: 'MON', dayKey: 'MON', label: 'Monday', columnType: 'WORKING_DAY', widthPx: 180 },
  { id: 'TUE', dayKey: 'TUE', label: 'Tuesday', columnType: 'WORKING_DAY', widthPx: 180 },
  { id: 'WED', dayKey: 'WED', label: 'Wednesday', columnType: 'WORKING_DAY', widthPx: 180 },
  { id: 'THU', dayKey: 'THU', label: 'Thursday', columnType: 'WORKING_DAY', widthPx: 180 },
  { id: 'FRI', dayKey: 'FRI', label: 'Friday', columnType: 'WORKING_DAY', widthPx: 180 },
  { id: 'SAT', dayKey: 'SAT', label: 'Saturday', columnType: 'WEEKEND', widthPx: 170 },
];

const INITIAL_TIMETABLE: ITimetable = {
  id: 'tt-xi-sci-a',
  tenantId: 'tenant-rc',
  name: 'Class XI Science — Section A (Regular 2026-27)',
  academicYear: '2026-27',
  admissionSession: '2026-27',
  stream: 'SCIENCE',
  classId: 'cls-xi-sci',
  className: 'Class XI Science',
  sectionId: 'A',
  semester: 'Term 1',
  timetableType: 'REGULAR',
  workingDaysPreset: 'MON_SAT',
  effectiveStartDate: '2026-07-01',
  effectiveEndDate: '2027-04-30',
  defaultPeriodDurationMin: 45,
  defaultRoomId: 'rm-101',
  status: 'PUBLISHED',
  version: 2,
  versionLock: 3,
  rows: INITIAL_ROWS,
  columns: INITIAL_COLS,
  cells: {
    [cellKey('r-p1', 'MON')]: { rowId: 'r-p1', columnId: 'MON', periodId: 'r-p1', day: 'MON', startTime: '09:00', endTime: '09:45', periodType: 'TEACHING_PERIOD', subjectId: 'sub-phy', subjectName: 'Physics', teacherId: 'tch-1', teacherName: 'Dr. Marcus Sterling', classId: 'cls-xi-sci', sectionId: 'A', streamId: 'SCIENCE', roomId: 'rm-101', roomName: 'Lecture Hall 101', assignmentStatus: 'ASSIGNED' },
    [cellKey('r-p2', 'MON')]: { rowId: 'r-p2', columnId: 'MON', periodId: 'r-p2', day: 'MON', startTime: '09:45', endTime: '10:30', periodType: 'TEACHING_PERIOD', subjectId: 'sub-math', subjectName: 'Mathematics', teacherId: 'tch-5', teacherName: 'Prof. Hannah Alvarez', classId: 'cls-xi-sci', sectionId: 'A', streamId: 'SCIENCE', roomId: 'rm-101', roomName: 'Lecture Hall 101', assignmentStatus: 'ASSIGNED' },
    [cellKey('r-p3', 'MON')]: { rowId: 'r-p3', columnId: 'MON', periodId: 'r-p3', day: 'MON', startTime: '10:45', endTime: '11:30', periodType: 'TEACHING_PERIOD', subjectId: 'sub-chem', subjectName: 'Chemistry', teacherId: 'tch-2', teacherName: 'Dr. Harrison Wells', classId: 'cls-xi-sci', sectionId: 'A', streamId: 'SCIENCE', roomId: 'rm-302', roomName: 'Room 302', assignmentStatus: 'ASSIGNED' },
    [cellKey('r-p4', 'MON')]: { rowId: 'r-p4', columnId: 'MON', periodId: 'r-p4', day: 'MON', startTime: '11:30', endTime: '12:30', periodType: 'PRACTICAL', subjectId: 'sub-phy', subjectName: 'Physics', teacherId: 'tch-1', teacherName: 'Dr. Marcus Sterling', classId: 'cls-xi-sci', sectionId: 'A', streamId: 'SCIENCE', roomId: 'lab-phy', roomName: 'Physics Lab I', assignmentStatus: 'ASSIGNED' },
    [cellKey('r-p1', 'TUE')]: { rowId: 'r-p1', columnId: 'TUE', periodId: 'r-p1', day: 'TUE', startTime: '09:00', endTime: '09:45', periodType: 'TEACHING_PERIOD', subjectId: 'sub-cs', subjectName: 'Computer Science', teacherId: 'tch-6', teacherName: 'Ms. Mei Chen', classId: 'cls-xi-sci', sectionId: 'A', streamId: 'SCIENCE', roomId: 'lab-cs', roomName: 'Maker & AI Lab', assignmentStatus: 'ASSIGNED' },
    [cellKey('r-p2', 'TUE')]: { rowId: 'r-p2', columnId: 'TUE', periodId: 'r-p2', day: 'TUE', startTime: '09:45', endTime: '10:30', periodType: 'TEACHING_PERIOD', subjectId: 'sub-phy', subjectName: 'Physics', teacherId: 'tch-1', teacherName: 'Dr. Marcus Sterling', classId: 'cls-xi-sci', sectionId: 'A', streamId: 'SCIENCE', roomId: 'rm-101', roomName: 'Lecture Hall 101', assignmentStatus: 'ASSIGNED' },
    [cellKey('r-p1', 'WED')]: { rowId: 'r-p1', columnId: 'WED', periodId: 'r-p1', day: 'WED', startTime: '09:00', endTime: '09:45', periodType: 'TEACHING_PERIOD', subjectId: 'sub-eng', subjectName: 'English', teacherId: 'tch-4', teacherName: 'Julian Henderson', classId: 'cls-xi-sci', sectionId: 'A', streamId: 'SCIENCE', roomId: 'rm-101', roomName: 'Lecture Hall 101', assignmentStatus: 'ASSIGNED' },
    [cellKey('r-p1', 'THU')]: { rowId: 'r-p1', columnId: 'THU', periodId: 'r-p1', day: 'THU', startTime: '09:00', endTime: '09:45', periodType: 'TEACHING_PERIOD', subjectId: 'sub-math', subjectName: 'Mathematics', teacherId: 'tch-5', teacherName: 'Prof. Hannah Alvarez', classId: 'cls-xi-sci', sectionId: 'A', streamId: 'SCIENCE', roomId: 'rm-204', roomName: 'Room 204', assignmentStatus: 'ASSIGNED' },
    [cellKey('r-p1', 'FRI')]: { rowId: 'r-p1', columnId: 'FRI', periodId: 'r-p1', day: 'FRI', startTime: '09:00', endTime: '09:45', periodType: 'TEACHING_PERIOD', subjectId: 'sub-phy', subjectName: 'Physics', teacherId: 'tch-1', teacherName: 'Dr. Marcus Sterling', classId: 'cls-xi-sci', sectionId: 'A', streamId: 'SCIENCE', roomId: 'rm-101', roomName: 'Lecture Hall 101', assignmentStatus: 'ASSIGNED' },
    [cellKey('r-p1', 'SAT')]: { rowId: 'r-p1', columnId: 'SAT', periodId: 'r-p1', day: 'SAT', startTime: '09:00', endTime: '09:45', periodType: 'TEACHING_PERIOD', subjectId: 'sub-eng', subjectName: 'English', teacherId: 'tch-4', teacherName: 'Julian Henderson', classId: 'cls-xi-sci', sectionId: 'A', streamId: 'SCIENCE', roomId: 'rm-101', roomName: 'Lecture Hall 101', assignmentStatus: 'ASSIGNED' },
  },
  createdBy: 'principal@nalanda.edu',
  updatedBy: 'dean@nalanda.edu',
  approvedBy: 'Principal',
  publishedBy: 'Dean Academics',
  publishedAt: '2026-11-25 14:20',
  createdAt: '2026-11-18 10:00',
  updatedAt: '2026-11-25 14:20',
};

const INITIAL_VISIBILITY: ITimetableVisibilitySettings = {
  mode: 'OWN_ONLY',
  authorizedClassesByTeacher: { 'tch-1': ['cls-xi-sci'] },
  allowTeachersViewMobile: true,
  allowTeachersDownload: true,
  allowTeachersPrint: true,
  allowTeachersViewPreviousVersions: false,
  allowTeachersViewChanges: true,
  allowTeachersViewSubstitutes: true,
  allowTeachersViewRoomsAndLabs: true,
  allowTeachersCustomizeReminders: true,
};

const INITIAL_GENERAL: ITimetableGeneralSettings = {
  defaultView: 'WEEKLY',
  institutionTimezone: 'Asia/Kolkata',
  timeFormat: '12H',
  firstDayOfWeek: 'MON',
  defaultWorkingDays: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'],
  defaultAcademicYear: '2026-27',
  defaultPeriodDurationMin: 45,
  minPeriodDurationMin: 20,
  maxPeriodDurationMin: 180,
  allowOverlappingPeriods: false,
  requireTeacherSubjectMapping: true,
  allowMultipleTeachersPerPeriod: true,
  allowCoTeaching: true,
  defaultMaxWeeklyPeriodsPerTeacher: 24,
  requireApprovalForTeacherReassignment: true,
  requirePrincipalApprovalToPublish: true,
  allowScheduledPublication: true,
  notifyTeachersOnPublish: true,
  notifyStudentsOnPublish: true,
  requireReasonForEmergencyChanges: true,
};

const INITIAL_REMINDERS: IReminderGlobalSettings = {
  remindersEnabled: true,
  allNotificationsEnabled: true,
  allowMultipleReminders: true,
  intervalsBeforeMin: [30, 15, 5],
  customIntervalsMin: [],
  notifyClassStart: true,
  notifyClassEnd: true,
  notifyNextClass: true,
  notifyDailyTimetable: true,
  dailySummaryTime: '07:00',
  notifyEndOfDaySummary: true,
  endOfDaySummaryTime: '18:00',
  notifyWeeklyTimetable: true,
  notifyTimetableChanges: true,
  notifySubstitutes: true,
  notifyRoomChanges: true,
  notifyEmergencyChanges: true,
  notifyBreakTransitions: true,
  categorySchedules: [
    { category: 'REGULAR', enabled: true, intervalsBeforeMin: [30, 15, 5], notifyAtStart: true, notifyAtEnd: true },
    { category: 'PRACTICAL', enabled: true, intervalsBeforeMin: [45, 15], notifyAtStart: true, notifyAtEnd: true },
  ],
  enabledChannels: { IN_APP: true, MOBILE_PUSH: true, EMAIL: true, SMS: false, WHATSAPP: true },
  quietHoursEnabled: true,
  quietHoursStart: '21:30',
  quietHoursEnd: '06:30',
  weeklyHolidays: ['SUN'],
  publicHolidays: ['2026-01-26', '2026-08-15'],
  suppressRoutineOnHolidays: true,
  maxRetryCount: 3,
  retryDelaySec: 60,
};

const INITIAL_TEMPLATES: IReminderTemplate[] = [
  { id: 'tpl-30m', key: 'REMINDER_30M', name: '30-Minute Reminder', subject: 'Upcoming Class', body: 'Hello {{teacher_name}}, your {{subject_name}} class for {{class_name}} {{section}} starts at {{start_time}}. Room: {{room}}.', enabled: true, channels: ['IN_APP', 'MOBILE_PUSH'] },
  { id: 'tpl-15m', key: 'REMINDER_15M', name: '15-Minute Reminder', subject: 'Class in 15m', body: 'Your {{subject_name}} class begins in 15 minutes in {{room}}.', enabled: true, channels: ['IN_APP', 'MOBILE_PUSH'] },
  { id: 'tpl-5m', key: 'REMINDER_5M', name: '5-Minute Reminder', subject: 'Class in 5m', body: 'Proceed to {{room}} — {{subject_name}} begins in 5 minutes.', enabled: true, channels: ['IN_APP', 'MOBILE_PUSH', 'WHATSAPP'] },
  { id: 'tpl-sub', key: 'SUBSTITUTE_ASSIGNED', name: 'Substitute Duty', subject: 'Substitute Assigned', body: 'You are covering {{subject_name}} ({{class_name}} {{section}}) at {{start_time}} in {{room}}.', enabled: true, channels: ['IN_APP', 'MOBILE_PUSH'] },
];

interface MobileTimetableState {
  classes: IAcademicClassRef[];
  subjects: IAcademicSubjectRef[];
  teachers: IAcademicTeacherRef[];
  rooms: IAcademicRoomRef[];
  mappings: ITeacherSubjectMapping[];
  timetables: ITimetable[];
  versions: ITimetableVersion[];
  substitutes: ISubstituteAssignment[];
  activeTimetableId: string;
  generalSettings: ITimetableGeneralSettings;
  visibilitySettings: ITimetableVisibilitySettings;
  reminderGlobal: IReminderGlobalSettings;
  teacherOverrides: Record<string, ITeacherReminderOverride>;
  templates: IReminderTemplate[];
  deliveryLogs: IReminderDeliveryLog[];

  setActiveTimetable: (id: string) => void;
  createTimetable: (input: { name: string; stream: string; classId: string; sectionId: string; timetableType: TimetableType; preset: WorkingDaysPreset; durationMin: number }) => string;
  addPeriodRow: (timetableId: string, label: string, rowType: TimetableRowType, startTime: string, endTime: string) => void;
  deletePeriodRow: (timetableId: string, rowId: string) => void;
  addDayColumn: (timetableId: string, label: string) => void;
  updateCell: (timetableId: string, rowId: string, columnId: string, patch: Partial<ITimetableCellAssignment>) => void;
  copyDayTimetable: (timetableId: string, fromCol: string, toCol: string) => void;
  addMapping: (m: Omit<ITeacherSubjectMapping, 'id'>) => void;
  assignSubstitute: (s: Omit<ISubstituteAssignment, 'id' | 'status' | 'assignedBy' | 'createdAt'>) => void;
  publishTimetable: (timetableId: string, summary?: string) => { ok: boolean; error?: string };
  restoreVersion: (timetableId: string, version: number) => void;
  updateGeneralSettings: (patch: Partial<ITimetableGeneralSettings>) => void;
  updateVisibilitySettings: (patch: Partial<ITimetableVisibilitySettings>) => void;
  updateReminderGlobal: (patch: Partial<IReminderGlobalSettings>) => void;
  setTeacherOverride: (teacherId: string, patch: Partial<ITeacherReminderOverride>) => void;
  sendTestReminder: (teacherId: string) => void;
  retryFailedReminder: (logId: string) => void;
}

const seedDeliveries = generateReminderJobsForDate({
  tenantId: 'tenant-rc',
  collegeName: 'Nalanda Residential College',
  dateIso: '2026-11-28',
  dayKey: 'MON',
  timetables: [INITIAL_TIMETABLE],
  substitutes: [],
  globalSettings: INITIAL_REMINDERS,
  teacherOverrides: {},
  templates: INITIAL_TEMPLATES,
}).map((j, i) =>
  i === 0
    ? { ...j, status: 'DELIVERED' as const, processedAtIso: '2026-11-28T08:30:00' }
    : i === 1
    ? { ...j, status: 'FAILED' as const, failureReason: 'APNs / FCM temporary timeout', retryCount: 1 }
    : j,
);

export const useMobileTimetableStore = create<MobileTimetableState>()(
  persist(
    (set, get) => ({
      classes: CLASSES,
      subjects: SUBJECTS,
      teachers: TEACHERS,
      rooms: ROOMS,
      mappings: INITIAL_MAPPINGS,
      timetables: [INITIAL_TIMETABLE],
      versions: [
        {
          id: 'mv-1',
          timetableId: INITIAL_TIMETABLE.id,
          version: 1,
          statusAtSnapshot: 'PUBLISHED',
          publishedBy: 'Principal',
          publishedAt: '2026-11-18 11:00',
          changeSummary: 'Initial Term 1 timetable publication',
          rows: INITIAL_ROWS,
          columns: INITIAL_COLS,
          cells: INITIAL_TIMETABLE.cells,
        },
      ],
      substitutes: [],
      activeTimetableId: INITIAL_TIMETABLE.id,
      generalSettings: INITIAL_GENERAL,
      visibilitySettings: INITIAL_VISIBILITY,
      reminderGlobal: INITIAL_REMINDERS,
      teacherOverrides: {},
      templates: INITIAL_TEMPLATES,
      deliveryLogs: seedDeliveries,

      setActiveTimetable: (id) => set({ activeTimetableId: id }),

      createTimetable: ({ name, stream, classId, sectionId, timetableType, preset, durationMin }) => {
        const cls = get().classes.find((c) => c.id === classId);
        const days = preset === 'MON_FRI' ? ['MON', 'TUE', 'WED', 'THU', 'FRI'] : ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
        const id = `mtt-${Date.now()}`;
        const newTt: ITimetable = {
          id,
          tenantId: 'tenant-rc',
          name,
          academicYear: '2026-27',
          admissionSession: '2026-27',
          stream,
          classId,
          className: cls?.name || classId,
          sectionId,
          timetableType,
          workingDaysPreset: preset,
          effectiveStartDate: '2026-12-01',
          effectiveEndDate: '2027-04-30',
          defaultPeriodDurationMin: durationMin,
          status: 'DRAFT',
          version: 1,
          versionLock: 1,
          rows: INITIAL_ROWS,
          columns: days.map((d) => ({ id: d, dayKey: d, label: d, columnType: d === 'SAT' ? 'WEEKEND' : 'WORKING_DAY', widthPx: 170 })),
          cells: {},
          createdBy: 'Admin',
          updatedBy: 'Admin',
          createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
          updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
        };
        set((s) => ({ timetables: [newTt, ...s.timetables], activeTimetableId: id }));
        return id;
      },

      addPeriodRow: (timetableId, label, rowType, startTime, endTime) =>
        set((s) => ({
          timetables: s.timetables.map((t) =>
            t.id === timetableId
              ? { ...t, rows: [...t.rows, { id: `mr-${Date.now()}`, label, rowType, startTime, endTime }] }
              : t,
          ),
        })),

      deletePeriodRow: (timetableId, rowId) =>
        set((s) => ({
          timetables: s.timetables.map((t) => (t.id === timetableId ? { ...t, rows: t.rows.filter((r) => r.id !== rowId) } : t)),
        })),

      addDayColumn: (timetableId, label) =>
        set((s) => ({
          timetables: s.timetables.map((t) => {
            const key = label.toUpperCase().slice(0, 3);
            return t.id === timetableId
              ? { ...t, columns: [...t.columns, { id: `${key}-${Date.now().toString().slice(-2)}`, dayKey: key, label, columnType: 'CUSTOM', widthPx: 170 }] }
              : t;
          }),
        })),

      updateCell: (timetableId, rowId, columnId, patch) =>
        set((s) => ({
          timetables: s.timetables.map((t) => {
            if (t.id !== timetableId) return t;
            const row = t.rows.find((r) => r.id === rowId);
            const col = t.columns.find((c) => c.id === columnId);
            const k = cellKey(rowId, columnId);
            const prev = t.cells[k] || {
              rowId,
              columnId,
              periodId: rowId,
              day: col?.dayKey || columnId,
              startTime: row?.startTime || '09:00',
              endTime: row?.endTime || '09:45',
              periodType: row?.rowType || 'TEACHING_PERIOD',
              classId: t.classId,
              sectionId: t.sectionId,
              streamId: t.stream,
              assignmentStatus: 'UNASSIGNED' as const,
            };
            return {
              ...t,
              cells: {
                ...t.cells,
                [k]: { ...prev, ...patch, changedSinceLastVersion: t.status === 'PUBLISHED', assignmentStatus: 'ASSIGNED' },
              },
            };
          }),
        })),

      copyDayTimetable: (timetableId, fromCol, toCol) =>
        set((s) => ({
          timetables: s.timetables.map((t) => {
            if (t.id !== timetableId) return t;
            const nextCells = { ...t.cells };
            t.rows.forEach((r) => {
              const src = t.cells[cellKey(r.id, fromCol)];
              if (src) nextCells[cellKey(r.id, toCol)] = { ...src, columnId: toCol, day: toCol };
            });
            return { ...t, cells: nextCells };
          }),
        })),

      addMapping: (m) =>
        set((s) => ({ mappings: [{ ...m, id: `mmap-${Date.now()}` }, ...s.mappings] })),

      assignSubstitute: (subInput) =>
        set((s) => ({
          substitutes: [
            { ...subInput, id: `msub-${Date.now()}`, status: 'APPROVED', assignedBy: 'Admin', createdAt: new Date().toISOString().slice(0, 16) },
            ...s.substitutes,
          ],
        })),

      publishTimetable: (timetableId, summary = 'Published via Mobile Command') => {
        const s = get();
        const tt = s.timetables.find((x) => x.id === timetableId);
        if (!tt) return { ok: false, error: 'Not found' };
        const val = validateTimetableGridConflicts({
          timetable: tt,
          otherTimetables: s.timetables,
          teachers: s.teachers,
          mappings: s.mappings,
          requireTeacherSubjectMapping: s.generalSettings.requireTeacherSubjectMapping,
        });
        if (!val.isPublishReady) {
          return { ok: false, error: `${val.conflicts.filter((c) => c.severity === 'ERROR').length} blocking conflicts detected.` };
        }
        const nextVer = tt.status === 'PUBLISHED' ? tt.version + 1 : tt.version;
        const pubAt = new Date().toISOString().slice(0, 16).replace('T', ' ');
        set((st) => ({
          timetables: st.timetables.map((x) => (x.id === timetableId ? { ...x, status: 'PUBLISHED', version: nextVer, publishedAt: pubAt } : x)),
          versions: [{ id: `mv-${Date.now()}`, timetableId, version: nextVer, statusAtSnapshot: 'PUBLISHED', publishedBy: 'Mobile Admin', publishedAt: pubAt, changeSummary: summary, rows: tt.rows, columns: tt.columns, cells: tt.cells }, ...st.versions],
        }));
        return { ok: true };
      },

      restoreVersion: (timetableId, version) =>
        set((s) => {
          const snap = s.versions.find((v) => v.timetableId === timetableId && v.version === version);
          if (!snap) return s;
          return {
            timetables: s.timetables.map((t) =>
              t.id === timetableId ? { ...t, rows: snap.rows, columns: snap.columns, cells: snap.cells, version: t.version + 1, status: 'PUBLISHED' } : t,
            ),
          };
        }),

      updateGeneralSettings: (patch) =>
        set((s) => ({ generalSettings: { ...s.generalSettings, ...patch } })),

      updateVisibilitySettings: (patch) =>
        set((s) => ({ visibilitySettings: { ...s.visibilitySettings, ...patch } })),

      updateReminderGlobal: (patch) =>
        set((s) => ({ reminderGlobal: { ...s.reminderGlobal, ...patch } })),

      setTeacherOverride: (teacherId, patch) =>
        set((s) => {
          const cur = s.teacherOverrides[teacherId] || {
            teacherId,
            enabled: true,
            intervalsBeforeMin: s.reminderGlobal.intervalsBeforeMin,
            channels: ['IN_APP', 'MOBILE_PUSH'],
            dailyScheduleEnabled: true,
            weeklyScheduleEnabled: true,
            weekendNotifications: true,
            holidayNotifications: false,
            managedByAdmin: false,
          };
          return { teacherOverrides: { ...s.teacherOverrides, [teacherId]: { ...cur, ...patch } } };
        }),

      sendTestReminder: (teacherId) =>
        set((s) => {
          const tch = s.teachers.find((t) => t.id === teacherId);
          return {
            deliveryLogs: [
              {
                id: `mrem-test-${Date.now()}`,
                idempotencyKey: `mtest:${Date.now()}`,
                tenantId: 'tenant-rc',
                timetableId: s.activeTimetableId,
                timetableVersion: 2,
                teacherId,
                teacherName: tch?.name || 'Faculty',
                subjectName: 'Physics (Test)',
                className: 'Class XI Science',
                sectionId: 'A',
                roomName: 'Lecture Hall 101',
                periodTime: '09:00 AM - 09:45 AM',
                reminderType: 'Mobile Push Test',
                templateKey: 'REMINDER_15M',
                channel: 'MOBILE_PUSH',
                scheduledForIso: new Date().toISOString().slice(0, 19),
                processedAtIso: new Date().toISOString().slice(0, 19),
                status: 'ACCEPTED_BY_PROVIDER',
                renderedMessage: `Your Physics class begins in 15 minutes in Lecture Hall 101.`,
                providerResponse: 'Accepted by Push Relay',
                retryCount: 0,
              },
              ...s.deliveryLogs,
            ],
          };
        }),

      retryFailedReminder: (logId) =>
        set((s) => ({
          deliveryLogs: s.deliveryLogs.map((l) =>
            l.id === logId ? { ...l, status: 'DELIVERED', retryCount: l.retryCount + 1, failureReason: undefined } : l,
          ),
        })),
    }),
    {
      name: 'businessos-mobile-timetable-v1',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
