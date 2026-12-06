import { UserRole } from '@businessos/shared';

export type ExamTabId =
  | 'EXAMS'
  | 'TYPES'
  | 'CREATE'
  | 'TIMETABLE'
  | 'SEATING_PLANNER'
  | 'ROOMS'
  | 'SEATING'
  | 'INVIGILATION'
  | 'ATTENDANCE'
  | 'MARKS'
  | 'CLASS_RESULT'
  | 'REPORT_CARDS'
  | 'ANALYTICS'
  | 'SETTINGS';

export type ExamAccessTier = 'ADMIN_DEAN' | 'FACULTY' | 'STUDENT_PARENT' | 'STAFF_VIEW';

export interface ExamRolePolicy {
  tier: ExamAccessTier;
  roleLabel: string;
  allowedTabs: ExamTabId[];
  canViewUnpublishedResults: boolean;
  canAccessExamCommand: boolean;
  canManageTimetable: boolean;
  canManageInvigilators: boolean;
  canApproveAndLockMarks: boolean;
  canPublishResults: boolean;
}

const ADMIN_DEAN_TABS: ExamTabId[] = [
  'EXAMS',
  'CREATE',
  'TIMETABLE',
  'SEATING_PLANNER',
  'INVIGILATION',
  'ATTENDANCE',
  'MARKS',
  'CLASS_RESULT',
  'REPORT_CARDS',
  'ANALYTICS',
  'SETTINGS',
];

const FACULTY_TABS: ExamTabId[] = [
  'EXAMS',
  'TIMETABLE',
  'INVIGILATION',
  'ATTENDANCE',
  'MARKS',
  'CLASS_RESULT',
  'REPORT_CARDS',
];

const STUDENT_PARENT_TABS: ExamTabId[] = ['EXAMS', 'TIMETABLE', 'REPORT_CARDS'];

const STAFF_VIEW_TABS: ExamTabId[] = ['EXAMS', 'TIMETABLE', 'CLASS_RESULT'];

export function resolveExamRolePolicy(params: {
  baseRole?: UserRole | null;
  previewRoleId?: string | null;
  roleTitle?: string | null;
}): ExamRolePolicy {
  const pid = (params.previewRoleId || '').toUpperCase();
  const title = (params.roleTitle || '').toLowerCase();
  const base = params.baseRole;

  if (
    pid.includes('STUDENT') ||
    pid.includes('PARENT') ||
    base === UserRole.CUSTOMER ||
    title.includes('student') ||
    title.includes('parent')
  ) {
    return {
      tier: 'STUDENT_PARENT',
      roleLabel: params.roleTitle || 'Student / Parent',
      allowedTabs: STUDENT_PARENT_TABS,
      canViewUnpublishedResults: false,
      canAccessExamCommand: false,
      canManageTimetable: false,
      canManageInvigilators: false,
      canApproveAndLockMarks: false,
      canPublishResults: false,
    };
  }

  if (
    base === UserRole.SUPER_ADMIN ||
    base === UserRole.TENANT_OWNER ||
    base === UserRole.TENANT_ADMIN ||
    base === UserRole.MANAGER ||
    pid.includes('OWNER') ||
    pid.includes('ADMIN') ||
    pid.includes('ACAD_COORD') ||
    title.includes('dean') ||
    title.includes('principal') ||
    title.includes('registrar') ||
    title.includes('coordinator')
  ) {
    return {
      tier: 'ADMIN_DEAN',
      roleLabel: params.roleTitle || 'Administrator / Dean',
      allowedTabs: ADMIN_DEAN_TABS,
      canViewUnpublishedResults: true,
      canAccessExamCommand: true,
      canManageTimetable: true,
      canManageInvigilators: true,
      canApproveAndLockMarks: true,
      canPublishResults: true,
    };
  }

  if (
    pid.includes('TEACHER') ||
    title.includes('lecturer') ||
    title.includes('teacher') ||
    title.includes('faculty') ||
    title.includes('mentor')
  ) {
    return {
      tier: 'FACULTY',
      roleLabel: params.roleTitle || 'Faculty / Lecturer',
      allowedTabs: FACULTY_TABS,
      canViewUnpublishedResults: true,
      canAccessExamCommand: true,
      canManageTimetable: false,
      canManageInvigilators: false,
      canApproveAndLockMarks: false,
      canPublishResults: false,
    };
  }

  return {
    tier: 'STAFF_VIEW',
    roleLabel: params.roleTitle || 'Staff View',
    allowedTabs: STAFF_VIEW_TABS,
    canViewUnpublishedResults: false,
    canAccessExamCommand: false,
    canManageTimetable: false,
    canManageInvigilators: false,
    canApproveAndLockMarks: false,
    canPublishResults: false,
  };
}
