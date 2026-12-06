import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createBranchScopedStorage, registerBranchStore } from '@/lib/branch-storage';
import {
  calculateDistanceMeters,
  calculateFullAndFinalSettlement,
  calculatePagarBookPayrollLine,
  calculateStudentAttendanceSummary,
  detectShiftOverlap,
  evaluateStaffPunch,
  getDaysInMonth,
  UserRole,
  type IStaffFacultyProfile,
  type PagarAttendanceAutomationRules,
  type PagarAttendanceCaptureMode,
  type PagarAttendanceRegularization,
  type PagarBiometricDeviceItem,
  type PagarDisbursementMode,
  type PagarDispatchNotificationLog,
  type PagarExitSettlementRecord,
  type PagarIndustryScope,
  type PagarLeaveLedgerRecord,
  type PagarLeavePolicyRule,
  type PagarLeaveType,
  type PagarMonthCalculationMode,
  type PagarOnboardingRecord,
  type PagarPayrollCycleRun,
  type PagarPayrollRunStage,
  type PagarReimbursementClaim,
  type PagarRosterSwapRequest,
  type PagarSalaryBasis,
  type PagarSalaryRevisionRecord,
  type PagarShiftConfig,
  type PagarStaffAdvanceLoan,
  type PagarStaffAttendanceRecord,
  type PagarStaffAttendanceStatus,
  type PagarStaffCompensationConfig,
  type PagarStaffLeaveRequest,
  type PagarStatutoryComplianceConfig,
  type PagarStudentAttendanceEntry,
  type PagarStudentDirectoryItem,
  type PagarStudentLeaveApplication,
  type PagarTeacherSubstitutionEntry,
  type PagarWardenDutyHandover,
  type PagarWorkBasisEntry,
  type StudentAttendanceCode,
  type StudentAttendanceOverallSummary,
} from '@businessos/shared';
import { useStaffDirectoryStore } from './staff-directory-store';
import { useWebCampusStore } from './campus-store';
import { hrmsApi } from '@/lib/hrms-api';

export interface PagarHolidayItem {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
  scope: 'ALL' | PagarIndustryScope;
}

export interface PagarStaffLeaveBalance {
  CL: number; // Casual Leave
  SL: number; // Sick Leave
  PL: number; // Paid Leave
  COMP_OFF: number;
}

export interface PagarBookState {
  // Staff Attendance & Rules
  shifts: PagarShiftConfig[];
  staffShiftMap: Record<string, string>;
  rules: PagarAttendanceAutomationRules;
  holidays: PagarHolidayItem[];
  staffAttendance: PagarStaffAttendanceRecord[];
  staffLeaves: PagarStaffLeaveRequest[];
  staffLeaveBalances: Record<string, PagarStaffLeaveBalance>;

  // PagarBook Payroll & Compensation
  monthCalculationMode: PagarMonthCalculationMode;
  staffCompConfigs: Record<string, PagarStaffCompensationConfig>;
  workBasisEntries: PagarWorkBasisEntry[];
  staffAdvances: PagarStaffAdvanceLoan[];
  payrollRuns: PagarPayrollCycleRun[];
  dispatchLogs: PagarDispatchNotificationLog[];
  // Regularization, Reimbursements & Lifecycle Extensions
  regularizations: PagarAttendanceRegularization[];
  reimbursements: PagarReimbursementClaim[];
  statutoryConfig: PagarStatutoryComplianceConfig;
  leavePolicies: PagarLeavePolicyRule[];
  onboardingRecords: PagarOnboardingRecord[];
  salaryRevisions: PagarSalaryRevisionRecord[];
  exitSettlements: PagarExitSettlementRecord[];
  teacherSubstitutions: PagarTeacherSubstitutionEntry[];
  wardenHandovers: PagarWardenDutyHandover[];
  rosterSwapRequests: PagarRosterSwapRequest[];
  leaveLedger: PagarLeaveLedgerRecord[];
  biometricDevices: PagarBiometricDeviceItem[];

  // Student-Side Attendance & Leave Sync
  schoolStudents: PagarStudentDirectoryItem[];
  studentAttendance: PagarStudentAttendanceEntry[];
  studentLeaves: PagarStudentLeaveApplication[];

  // Staff Attendance Actions
  markStaffAttendance: (params: {
    profile: IStaffFacultyProfile;
    date: string;
    status: PagarStaffAttendanceStatus;
    mode?: PagarAttendanceCaptureMode;
    punchInTime?: string;
    punchOutTime?: string;
    fineAmount?: number;
    overtimeMinutes?: number;
    overtimeApproved?: boolean;
    notes?: string;
  }) => void;
  bulkMarkStaffAttendance: (params: {
    profiles: IStaffFacultyProfile[];
    date: string;
    status: PagarStaffAttendanceStatus;
    mode?: PagarAttendanceCaptureMode;
  }) => void;
  recordGeoOrSelfiePunch: (params: {
    profile: IStaffFacultyProfile;
    date: string;
    action: 'IN' | 'OUT';
    timeHHMM: string;
    mode: 'SELFIE_KIOSK' | 'GPS_GEOFENCE' | 'BIOMETRIC_DEVICE';
    lat?: number;
    lng?: number;
    deviceId?: string;
    selfieConfidencePct?: number;
  }) => { ok: boolean; message: string; distanceMeters?: number; record?: PagarStaffAttendanceRecord };
  syncBiometricLogsBatch: (params: {
    profiles: IStaffFacultyProfile[];
    date: string;
    deviceId: string;
  }) => number;
  approveStaffOvertime: (recordId: string, approved: boolean) => void;
  assignStaffShift: (staffId: string, shiftId: string) => void;
  saveShiftConfig: (shift: PagarShiftConfig) => void;
  updateAutomationRules: (patch: Partial<PagarAttendanceAutomationRules>) => void;
  addHoliday: (holiday: Omit<PagarHolidayItem, 'id'>) => void;
  removeHoliday: (id: string) => void;

  // Staff Leave Actions
  submitStaffLeave: (input: {
    staffId: string;
    staffName: string;
    department: string;
    leaveType: PagarLeaveType;
    fromDate: string;
    toDate: string;
    isHalfDay?: boolean;
    halfDaySlot?: 'FIRST_HALF' | 'SECOND_HALF';
    reason: string;
  }) => { ok: boolean; error?: string };
  reviewStaffLeave: (leaveId: string, decision: 'APPROVED' | 'REJECTED', reviewer: string) => void;
  cancelStaffLeave: (leaveId: string, actor: string) => void;
  runYearEndCarryForward: (profiles: IStaffFacultyProfile[]) => number;
  requestRosterSwap: (input: {
    date: string;
    profile: IStaffFacultyProfile;
    requestedShiftId: string;
    swapWithStaffId?: string;
    swapWithStaffName?: string;
    reason: string;
  }) => { ok: boolean; error?: string };
  reviewRosterSwap: (swapId: string, decision: 'APPROVED' | 'REJECTED', reviewer: string) => void;
  registerBiometricDevice: (input: Omit<PagarBiometricDeviceItem, 'id' | 'lastSyncAt' | 'totalSynced' | 'duplicatesSkipped'>) => void;
  adjustPayrollLine: (runId: string, staffId: string, amountDelta: number, reason: string) => void;

  // PagarBook Payroll Actions
  setMonthCalculationMode: (mode: PagarMonthCalculationMode) => void;
  updateStaffCompensation: (staffId: string, patch: Partial<PagarStaffCompensationConfig>) => void;
  addWorkBasisEntry: (entry: Omit<PagarWorkBasisEntry, 'id' | 'totalAmount'>) => void;
  toggleWorkBasisApproval: (entryId: string) => void;
  issueStaffAdvanceLoan: (input: {
    staffId: string;
    staffName: string;
    principalAmount: number;
    monthlyEmi: number;
    reason: string;
  }) => void;
  recordManualAdvanceRepayment: (advanceId: string, amount: number) => void;
  generatePayrollCycleRun: (params: {
    tenantScope: string;
    monthYear: string;
    profiles: IStaffFacultyProfile[];
  }) => PagarPayrollCycleRun;
  disbursePayrollCycleRun: (params: {
    runId: string;
    paymentModeOverride?: PagarDisbursementMode;
    sendNotifications?: boolean;
  }) => void;
  markSingleLinePaid: (params: {
    runId: string;
    staffId: string;
    paymentMode: PagarDisbursementMode;
    transactionRef: string;
    sendNotification?: boolean;
  }) => void;
  markLinePaymentOutcome: (params: {
    runId: string;
    staffId: string;
    outcome: 'SETTLED' | 'FAILED' | 'REVERSED';
    bankUtr?: string;
  }) => void;
  sendPayslipNotification: (params: {
    monthYear: string;
    staffId: string;
    staffName: string;
    recipient: string;
    netPay: number;
    payslipNo: string;
    channel: 'WHATSAPP' | 'SMS' | 'EMAIL';
  }) => void;

  // Regularization, Reimbursements & Lifecycle Actions
  submitRegularization: (input: {
    staffId: string;
    staffName: string;
    department: string;
    date: string;
    requestType: PagarAttendanceRegularization['requestType'];
    requestedInTime?: string;
    requestedOutTime?: string;
    requestedStatus?: PagarStaffAttendanceStatus;
    reason: string;
  }) => { ok: boolean; error?: string };
  reviewRegularization: (regId: string, decision: 'APPROVED' | 'REJECTED', reviewer: string) => void;
  transitionPayrollRun: (runId: string, stage: PagarPayrollRunStage, actor: string, notes?: string) => void;
  submitReimbursementClaim: (input: {
    staffId: string;
    staffName: string;
    category: PagarReimbursementClaim['category'];
    expenseDate: string;
    amount: number;
    description: string;
  }) => void;
  reviewReimbursementClaim: (claimId: string, decision: 'APPROVED' | 'REJECTED' | 'PAID', reviewer: string) => void;

  // Statutory Compliance, Leave Accrual, Onboarding, Salary Revisions, Exit & Specialization
  updateStatutoryConfig: (patch: Partial<PagarStatutoryComplianceConfig>) => void;
  updateLeavePolicy: (leaveType: PagarLeaveType, patch: Partial<PagarLeavePolicyRule>) => void;
  runMonthlyLeaveAccrual: (profiles: IStaffFacultyProfile[]) => number;
  toggleOnboardingTask: (onboardingId: string, taskKey: string) => void;
  issueAppointmentLetter: (onboardingId: string) => void;
  requestSalaryRevision: (input: {
    profile: IStaffFacultyProfile;
    effectiveFromDate: string;
    newBasicPay: number;
    newHra: number;
    newDa: number;
    reason: string;
  }) => void;
  reviewSalaryRevision: (revisionId: string, decision: 'APPROVED' | 'REJECTED', reviewer: string) => void;
  initiateExitSettlement: (input: {
    profile: IStaffFacultyProfile;
    resignationDate: string;
    lastWorkingDate: string;
    noticePeriodDays: number;
    completedServiceYears: number;
    remainingWorkingDays: number;
    reason: string;
  }) => void;
  finalizeExitSettlement: (exitId: string, reviewer: string) => void;
  assignSubstituteTeacher: (input: Omit<PagarTeacherSubstitutionEntry, 'id' | 'approved'>) => void;
  approveSubstitution: (subId: string) => void;
  recordWardenHandover: (input: Omit<PagarWardenDutyHandover, 'id' | 'acknowledged'>) => void;
  acknowledgeWardenHandover: (handoverId: string) => void;

  // Student-Side Attendance Actions
  markStudentAttendanceBatch: (params: {
    entries: Array<{
      studentId: string;
      rollNo: string;
      studentName: string;
      cohort: string;
      status: StudentAttendanceCode;
      remarks?: string;
    }>;
    date: string;
    period: string;
    subject: string;
    markedBy: string;
    mode: 'DAILY' | 'PERIOD_WISE' | 'HOSTEL_SYNC';
    lockSession?: boolean;
  }) => void;
  syncHostelApprovedLeavesToAttendance: (date: string, markedBy: string) => number;
  submitStudentLeaveApplication: (input: {
    studentId: string;
    studentName: string;
    rollNo: string;
    cohort: string;
    submittedByRole: 'STUDENT' | 'PARENT';
    submittedByName: string;
    fromDate: string;
    toDate: string;
    leaveType: PagarStudentLeaveApplication['leaveType'];
    reason: string;
  }) => void;
  reviewStudentLeaveApplication: (
    leaveId: string,
    decision: 'APPROVED' | 'REJECTED',
    reviewer: string
  ) => void;
  getStudentAttendanceSummary: (studentId: string) => StudentAttendanceOverallSummary;
}

const DEFAULT_SHIFTS: PagarShiftConfig[] = [
  {
    id: 'shift-morning-precise',
    name: 'Morning Campus Shift (Precise)',
    shiftType: 'PRECISE',
    startTime: '08:30',
    endTime: '16:00',
    targetMinutes: 450,
    graceMinutes: 15,
    halfDayThresholdMinutes: 240,
    absentThresholdMinutes: 120,
    weeklyOffDays: [0], // Sunday
    alternateSaturdayOff: true,
    applicableCategories: ['TEACHING_FACULTY'],
  },
  {
    id: 'shift-flexi-senior',
    name: 'Senior Faculty & Dean (Flexi 8 Hrs)',
    shiftType: 'FLEXI',
    startTime: '08:00',
    endTime: '18:00',
    targetMinutes: 480,
    graceMinutes: 30,
    halfDayThresholdMinutes: 240,
    absentThresholdMinutes: 120,
    weeklyOffDays: [0],
    alternateSaturdayOff: false,
    applicableCategories: ['ACADEMIC_ADMIN', 'TEACHING_FACULTY'],
  },
  {
    id: 'shift-admin-office',
    name: 'Accounts, Bursar & Office (Precise)',
    shiftType: 'PRECISE',
    startTime: '09:00',
    endTime: '17:30',
    targetMinutes: 510,
    graceMinutes: 15,
    halfDayThresholdMinutes: 240,
    absentThresholdMinutes: 120,
    weeklyOffDays: [0],
    alternateSaturdayOff: false,
    applicableCategories: ['FINANCE_ACCOUNTS'],
  },
  {
    id: 'shift-hostel-warden',
    name: 'Hostel & Mess Duty (Rotational)',
    shiftType: 'PRECISE',
    startTime: '07:00',
    endTime: '15:00',
    targetMinutes: 480,
    graceMinutes: 10,
    halfDayThresholdMinutes: 240,
    absentThresholdMinutes: 120,
    weeklyOffDays: [0],
    alternateSaturdayOff: false,
    applicableCategories: ['HOSTEL_WARDEN', 'SECURITY_GATE', 'SUPPORT_OPS'],
  },
];

const DEFAULT_RULES: PagarAttendanceAutomationRules = {
  enableLateFine: true,
  lateFineMode: 'FIXED_PER_INSTANCE',
  lateFinePerInstance: 150,
  lateFinePerMinute: 5,
  latesPerHalfDaySlab: 3,
  enableEarlyExitFine: true,
  earlyExitFinePerInstance: 100,
  enableOvertime: true,
  overtimeThresholdMinutes: 30,
  overtimeMultiplier: 1.5,
  weeklyOffHolidayOtMultiplier: 2.0,
  requireOtApproval: true,
  geofenceRadiusMeters: 250,
  campusLat: 18.5204,
  campusLng: 73.8567,
  campusName: 'Main Institutional Campus (Knowledge City)',
  selfieVerificationRequired: true,
};

const DEFAULT_HOLIDAYS: PagarHolidayItem[] = [
  { id: 'hol-1', date: '2026-11-14', name: "Children's Day / Founder's Convocation", scope: 'ALL' },
  { id: 'hol-2', date: '2026-12-25', name: 'Christmas Winter Break', scope: 'ALL' },
  { id: 'hol-3', date: '2026-10-02', name: 'Gandhi Jayanti', scope: 'ALL' },
];

const DEFAULT_SCHOOL_STUDENTS: PagarStudentDirectoryItem[] = [
  {
    id: 'stu-101',
    industryScope: 'EDUCATION',
    rollNo: '10-A-01',
    name: 'Aria Montgomery',
    cohort: 'Grade 10 - Section A',
    streamOrGrade: 'Grade 10 Science',
    parentName: 'Eleanor Montgomery',
    parentPhone: '+1 (555) 349-1100',
    isHosteller: false,
  },
  {
    id: 'stu-102',
    industryScope: 'EDUCATION',
    rollNo: '10-A-02',
    name: 'Liam Chen',
    cohort: 'Grade 10 - Section A',
    streamOrGrade: 'Grade 10 Pre-Med',
    parentName: 'Dr. Kevin Chen',
    parentPhone: '+1 (555) 782-4400',
    isHosteller: false,
  },
  {
    id: 'stu-103',
    industryScope: 'EDUCATION',
    rollNo: '10-A-03',
    name: 'Sophia Rodriguez',
    cohort: 'Grade 10 - Section A',
    streamOrGrade: 'Grade 10 Commerce',
    parentName: 'Maria Rodriguez',
    parentPhone: '+1 (555) 912-3300',
    isHosteller: false,
  },
  {
    id: 'stu-104',
    industryScope: 'EDUCATION',
    rollNo: '10-A-04',
    name: 'David Kim',
    cohort: 'Grade 10 - Section A',
    streamOrGrade: 'Grade 10 Science',
    parentName: 'Grace Kim',
    parentPhone: '+1 (555) 619-4002',
    isHosteller: false,
  },
  {
    id: 'stu-105',
    industryScope: 'EDUCATION',
    rollNo: '10-A-05',
    name: 'Ethan Patel',
    cohort: 'Grade 10 - Section A',
    streamOrGrade: 'Grade 10 Computer Science',
    parentName: 'Rajesh Patel',
    parentPhone: '+1 (555) 231-8800',
    isHosteller: false,
  },
  {
    id: 'stu-106',
    industryScope: 'EDUCATION',
    rollNo: '10-A-06',
    name: 'Maya Lin',
    cohort: 'Grade 10 - Section A',
    streamOrGrade: 'Grade 10 Humanities',
    parentName: 'Jessica Lin',
    parentPhone: '+1 (555) 674-2200',
    isHosteller: false,
  },
];

function enumerateDateStrings(fromDate: string, toDate: string): string[] {
  const start = new Date(`${fromDate}T00:00:00Z`);
  const end = new Date(`${toDate}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return [fromDate];
  const out: string[] = [];
  const cursor = new Date(start);
  let guard = 0;
  while (cursor <= end && guard < 31) {
    out.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    guard += 1;
  }
  return out;
}

function getDefaultShiftIdForProfile(p: IStaffFacultyProfile): string {
  if (p.staffCategory === 'HOSTEL_WARDEN' || p.staffCategory === 'SECURITY_GATE' || p.staffCategory === 'SUPPORT_OPS') return 'shift-hostel-warden';
  if (p.staffCategory === 'FINANCE_ACCOUNTS') return 'shift-admin-office';
  if (p.staffCategory === 'ACADEMIC_ADMIN') return 'shift-flexi-senior';
  return 'shift-morning-precise';
}

export function getEffectiveCompConfig(
  profile: IStaffFacultyProfile,
  map: Record<string, PagarStaffCompensationConfig>
): PagarStaffCompensationConfig {
  const existing = map[profile.id];
  if (existing) return existing;
  const monthlyGross =
    profile.basicPay +
    profile.hra +
    profile.da +
    profile.teachingAllowance +
    profile.hostelDutyAllowance +
    profile.nightDutyAllowance +
    profile.transportAllowance +
    profile.otherEarnings;
  const derivedDaily = Math.max(400, Math.round(monthlyGross / 26));
  const derivedHourly = Math.max(80, Math.round(derivedDaily / 8));
  return {
    staffId: profile.id,
    salaryBasis: profile.employmentType === 'VISITING' ? 'HOURLY' : 'MONTHLY',
    dailyRate: derivedDaily,
    hourlyRate: derivedHourly,
    workUnitLabel: profile.staffCategory === 'TEACHING_FACULTY' ? 'Extra Lecture / Lab' : 'Duty Shift Unit',
    workUnitRate: 450,
    paymentMode: 'BANK_TRANSFER',
    upiId: `${profile.firstName.toLowerCase()}@okaxis`,
    customBonusDefault: 0,
  };
}

function buildInitialStaffAttendanceSeeds(profiles: IStaffFacultyProfile[]): PagarStaffAttendanceRecord[] {
  const records: PagarStaffAttendanceRecord[] = [];
  const holidaySet = new Set(DEFAULT_HOLIDAYS.map((h) => h.date));
  const targetMonths = ['2026-11', '2026-12'];

  for (const monthYear of targetMonths) {
    const days = monthYear === '2026-12' ? 5 : getDaysInMonth(monthYear); // Dec seeded up to today (Dec 5)
    for (let pIdx = 0; pIdx < profiles.length; pIdx += 1) {
      const prof = profiles[pIdx];
      const shiftId = getDefaultShiftIdForProfile(prof);
      for (let d = 1; d <= days; d += 1) {
        const dd = String(d).padStart(2, '0');
        const dateStr = `${monthYear}-${dd}`;
        const dow = new Date(`${dateStr}T00:00:00Z`).getUTCDay();

        let status: PagarStaffAttendanceStatus = 'P';
        let mode: PagarAttendanceCaptureMode = pIdx % 2 === 0 ? 'SELFIE_KIOSK' : 'GPS_GEOFENCE';
        let punchInTime: string | undefined = '08:28';
        let punchOutTime: string | undefined = '16:08';
        let workedMinutes = 460;
        let lateMinutes = 0;
        let earlyExitMinutes = 0;
        let overtimeMinutes = 0;
        let fineAmount = 0;

        if (dow === 0) {
          status = 'WO';
          mode = 'AUTO_RULE';
          punchInTime = undefined;
          punchOutTime = undefined;
          workedMinutes = 0;
        } else if (holidaySet.has(dateStr)) {
          status = 'H';
          mode = 'AUTO_RULE';
          punchInTime = undefined;
          punchOutTime = undefined;
          workedMinutes = 0;
        } else if ((pIdx + d) % 19 === 0) {
          status = 'A';
          mode = 'MANUAL';
          punchInTime = undefined;
          punchOutTime = undefined;
          workedMinutes = 0;
        } else if ((pIdx + d) % 13 === 0) {
          status = 'HD';
          mode = 'SELFIE_KIOSK';
          punchInTime = '08:30';
          punchOutTime = '12:45';
          workedMinutes = 255;
        } else if ((pIdx + d) % 9 === 0) {
          status = 'L';
          mode = 'GPS_GEOFENCE';
          punchInTime = '09:05';
          punchOutTime = '16:15';
          workedMinutes = 430;
          lateMinutes = 20;
          fineAmount = 150;
        } else if ((pIdx + d) % 7 === 0) {
          status = 'P';
          mode = 'BIOMETRIC_DEVICE';
          punchInTime = '08:20';
          punchOutTime = '17:50';
          workedMinutes = 570;
          overtimeMinutes = 120;
        }

        records.push({
          id: `stfatt-${prof.id}-${dateStr}`,
          tenantId: prof.tenantId,
          staffId: prof.id,
          employeeCode: prof.employeeCode,
          staffName: prof.fullName,
          date: dateStr,
          shiftId,
          status,
          mode,
          punchInTime,
          punchOutTime,
          workedMinutes,
          lateMinutes,
          earlyExitMinutes,
          overtimeMinutes,
          overtimeApproved: overtimeMinutes > 0,
          fineAmount,
          withinGeofence: mode === 'GPS_GEOFENCE' ? true : undefined,
          distanceMeters: mode === 'GPS_GEOFENCE' ? 42 : undefined,
          selfieVerified: mode === 'SELFIE_KIOSK' ? true : undefined,
          selfieConfidencePct: mode === 'SELFIE_KIOSK' ? 98 : undefined,
          deviceId: mode === 'BIOMETRIC_DEVICE' ? 'PAGAR-LENS-GATE-01' : undefined,
          updatedAt: `${dateStr}T09:00:00.000Z`,
        });
      }
    }
  }
  return records;
}

function buildInitialStudentAttendanceSeeds(): PagarStudentAttendanceEntry[] {
  const collegeStudents = useWebCampusStore.getState().students.slice(0, 6);
  const allStudents: PagarStudentDirectoryItem[] = [
    ...DEFAULT_SCHOOL_STUDENTS,
    ...collegeStudents.map((cs) => ({
      id: cs.id,
      industryScope: 'RESIDENTIAL_COLLEGE' as const,
      rollNo: cs.rollNo,
      name: cs.name,
      cohort: `${cs.year} ${cs.stream} (${cs.batch})`,
      streamOrGrade: cs.stream,
      parentName: cs.parentName,
      parentPhone: cs.parentPhone,
      isHosteller: cs.isHosteller,
      movementStatus: cs.movementStatus,
    })),
  ];

  const subjects = ['Mathematics', 'Physics', 'Computer Science', 'Chemistry', 'English'];
  const dates = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05'];
  const entries: PagarStudentAttendanceEntry[] = [];

  for (let dIdx = 0; dIdx < dates.length; dIdx += 1) {
    const date = dates[dIdx];
    for (let sIdx = 0; sIdx < subjects.length; sIdx += 1) {
      const subject = subjects[sIdx];
      const period = `Period ${sIdx + 1}`;
      for (const stu of allStudents) {
        let status: StudentAttendanceCode = 'P';
        // Make David Kim (stu-104) & second college student demonstrate short attendance (<75%) & late alerts
        if (stu.id === 'stu-104' && (sIdx + dIdx) % 3 === 0) {
          status = 'A';
        } else if (stu.id === 'stu-104' && (sIdx + dIdx) % 5 === 0) {
          status = 'A';
        } else if (stu.id === 'cstu-2' && (sIdx + dIdx) % 3 === 0) {
          status = 'A';
        } else if (stu.id === 'stu-101' && dIdx === 2 && sIdx === 3) {
          status = 'L';
        } else if (stu.id === 'cstu-1' && dIdx === 3 && sIdx === 4) {
          status = 'E';
        }
        entries.push({
          id: `stuatt-${stu.id}-${date}-${period.replace(/\s+/g, '')}`,
          studentId: stu.id,
          rollNo: stu.rollNo,
          studentName: stu.name,
          cohort: stu.cohort,
          date,
          period,
          subject,
          status,
          markedBy: stu.industryScope === 'EDUCATION' ? 'Ms. Elena Samson' : 'Dr. Vikram Sethi',
          mode: 'PERIOD_WISE',
          isLocked: dIdx < 4,
          updatedAt: `${date}T10:30:00.000Z`,
        });
      }
    }
  }
  return entries;
}

function buildInitialState() {
  const profiles = useStaffDirectoryStore.getState().profiles;
  const staffShiftMap: Record<string, string> = {};
  const staffCompConfigs: Record<string, PagarStaffCompensationConfig> = {};
  const staffLeaveBalances: Record<string, PagarStaffLeaveBalance> = {};

  profiles.forEach((p, idx) => {
    staffShiftMap[p.id] = getDefaultShiftIdForProfile(p);
    const comp = getEffectiveCompConfig(p, {});
    if ((p.staffCategory === 'HOSTEL_WARDEN' || p.staffCategory === 'SUPPORT_OPS') && idx % 2 === 1) {
      comp.salaryBasis = 'DAILY';
    } else if (p.id === 'stf-prof-edu-4') {
      comp.salaryBasis = 'MONTHLY';
      comp.workUnitLabel = 'Extra Olympiad Class';
      comp.workUnitRate = 550;
    }
    staffCompConfigs[p.id] = comp;
    staffLeaveBalances[p.id] = { CL: 8, SL: 6, PL: 12, COMP_OFF: 2 };
  });

  const staffAttendance = buildInitialStaffAttendanceSeeds(profiles);
  const workBasisEntries: PagarWorkBasisEntry[] = [
    {
      id: 'wb-1',
      staffId: 'stf-prof-edu-1',
      date: '2026-12-03',
      monthYear: '2026-12',
      unitLabel: 'Extra AI Robotics Lab',
      units: 3,
      ratePerUnit: 500,
      totalAmount: 1500,
      approved: true,
      remarks: 'Winter hackathon prep batch',
    },
    {
      id: 'wb-2',
      staffId: 'stf-prof-t1',
      date: '2026-11-21',
      monthYear: '2026-11',
      unitLabel: 'Substitute Physics Seminar',
      units: 4,
      ratePerUnit: 650,
      totalAmount: 2600,
      approved: true,
      remarks: 'JEE Intensive Doubt Session',
    },
  ];

  const staffAdvances: PagarStaffAdvanceLoan[] = [
    {
      id: 'padv-1',
      staffId: 'stf-prof-edu-1',
      staffName: 'Prof. Margaret Sterling',
      issuedDate: '2026-10-10',
      principalAmount: 1000,
      monthlyEmi: 250,
      recoveredAmount: 250,
      outstandingAmount: 750,
      reason: 'Laptop hardware upgrade advance',
      status: 'ACTIVE',
    },
    {
      id: 'padv-2',
      staffId: 'stf-prof-t1',
      staffName: 'Dr. Aarav Deshmukh',
      issuedDate: '2026-10-15',
      principalAmount: 24000,
      monthlyEmi: 6000,
      recoveredAmount: 6000,
      outstandingAmount: 18000,
      reason: 'Academic conference travel & medical advance',
      status: 'ACTIVE',
    },
  ];

  const staffLeaves: PagarStaffLeaveRequest[] = [
    {
      id: 'slv-1',
      staffId: 'stf-prof-edu-4',
      staffName: 'Ms. Elena Samson',
      department: 'Mathematics & Olympiad',
      leaveType: 'CL',
      fromDate: '2026-12-08',
      toDate: '2026-12-09',
      daysCount: 2,
      reason: 'Family function outstation travel',
      status: 'PENDING',
      createdAt: '2026-12-04T11:20:00.000Z',
    },
    {
      id: 'slv-2',
      staffId: 'stf-prof-t2',
      staffName: 'Prof. Sunita Menon',
      department: 'Physics',
      leaveType: 'PL',
      fromDate: '2026-12-11',
      toDate: '2026-12-11',
      daysCount: 1,
      reason: 'External university syllabus board meeting',
      status: 'PENDING',
      createdAt: '2026-12-04T14:10:00.000Z',
    },
  ];

  const studentLeaves: PagarStudentLeaveApplication[] = [
    {
      id: 'stulv-1',
      studentId: 'stu-101',
      studentName: 'Aria Montgomery',
      rollNo: '10-A-01',
      cohort: 'Grade 10 - Section A',
      submittedByRole: 'PARENT',
      submittedByName: 'Eleanor Montgomery',
      fromDate: '2026-12-09',
      toDate: '2026-12-09',
      leaveType: 'COMPETITION',
      reason: 'Regional Robotics Inter-School Finals',
      status: 'PENDING',
      createdAt: '2026-12-04T16:30:00.000Z',
    },
  ];

  return {
    shifts: DEFAULT_SHIFTS,
    staffShiftMap,
    rules: DEFAULT_RULES,
    holidays: DEFAULT_HOLIDAYS,
    staffAttendance,
    staffLeaves,
    staffLeaveBalances,
    monthCalculationMode: 'CALENDAR_MONTH' as PagarMonthCalculationMode,
    staffCompConfigs,
    workBasisEntries,
    staffAdvances,
    payrollRuns: [] as PagarPayrollCycleRun[],
    dispatchLogs: [] as PagarDispatchNotificationLog[],
    regularizations: [
      {
        id: 'reg-seed-1',
        staffId: 'stf-prof-edu-1',
        staffName: 'Prof. Margaret Sterling',
        department: 'Computer Science & AI',
        date: '2026-12-03',
        requestType: 'MISSED_PUNCH',
        requestedInTime: '08:25',
        requestedOutTime: '16:15',
        requestedStatus: 'P',
        reason: 'Biometric terminal offline during morning rain',
        status: 'PENDING',
        auditBeforeSnapshot: { status: 'L', punchInTime: '09:05', fineAmount: 150 },
        createdAt: '2026-12-04T09:15:00.000Z',
      },
    ] as PagarAttendanceRegularization[],
    reimbursements: [
      {
        id: 'reimb-seed-1',
        staffId: 'stf-prof-t1',
        staffName: 'Dr. Aarav Deshmukh',
        category: 'ACADEMIC',
        expenseDate: '2026-12-02',
        amount: 1850,
        description: 'Physics Olympiad lab apparatus consumables',
        status: 'PENDING',
        createdAt: '2026-12-03T12:00:00.000Z',
      },
    ] as PagarReimbursementClaim[],
    statutoryConfig: {
      effectiveFrom: '2026-04-01',
      epfEnabled: true,
      epfEmployeePct: 12,
      epfEmployerPct: 12,
      epfWageCeiling: 15000,
      esiEnabled: true,
      esiEmployeePct: 0.75,
      esiEmployerPct: 3.25,
      esiGrossCeiling: 21000,
      ptState: 'Maharashtra',
      ptSlabs: [
        { minGross: 0, maxGross: 7500, monthlyTax: 0 },
        { minGross: 7501, maxGross: 10000, monthlyTax: 175 },
        { minGross: 10001, maxGross: 9999999, monthlyTax: 200 },
      ],
      lwfEnabled: true,
      lwfMonthlyEmployee: 25,
      lwfMonthlyEmployer: 75,
      gratuityYearsEligibility: 5,
      gratuityFormulaFactor: 15 / 26,
    } as PagarStatutoryComplianceConfig,
    leavePolicies: [
      { leaveType: 'CL', annualQuota: 8, monthlyAccrualRate: 0.75, maxCarryForward: 0, encashableOnExit: false, allowHalfDay: true, allowNegativeBalance: false },
      { leaveType: 'SL', annualQuota: 6, monthlyAccrualRate: 0.5, maxCarryForward: 3, encashableOnExit: false, allowHalfDay: true, allowNegativeBalance: false },
      { leaveType: 'PL', annualQuota: 15, monthlyAccrualRate: 1.25, maxCarryForward: 30, encashableOnExit: true, allowHalfDay: true, allowNegativeBalance: false },
      { leaveType: 'COMP_OFF', annualQuota: 12, monthlyAccrualRate: 0, maxCarryForward: 0, encashableOnExit: false, allowHalfDay: true, allowNegativeBalance: false },
      { leaveType: 'UL', annualQuota: 365, monthlyAccrualRate: 0, maxCarryForward: 0, encashableOnExit: false, allowHalfDay: true, allowNegativeBalance: true },
    ] as PagarLeavePolicyRule[],
    onboardingRecords: profiles.slice(0, 3).map((p, idx) => ({
      id: `onb-${p.id}`,
      staffId: p.id,
      staffName: p.fullName,
      department: p.department,
      joiningDate: p.dateOfJoining,
      checklist: [
        { key: 'docs', label: 'KYC & Academic Certificates Verified', completed: true },
        { key: 'bank', label: 'Bank Account & IFSC / Cancelled Cheque Verified', completed: idx !== 1 },
        { key: 'shift', label: 'Shift Roster & Attendance Terminal Enrolled', completed: idx === 0 },
        { key: 'policy', label: 'HR Policy & Appointment Letter Signed', completed: idx === 0 },
      ],
      appointmentLetterIssued: idx === 0,
      bankVerified: idx !== 1,
      overallStatus: idx === 0 ? 'COMPLETED' : 'IN_PROGRESS',
    })) as PagarOnboardingRecord[],
    salaryRevisions: [
      {
        id: 'srev-seed-1',
        staffId: 'stf-prof-edu-1',
        staffName: 'Prof. Margaret Sterling',
        effectiveFromDate: '2026-12-01',
        oldBasicPay: 5200,
        oldHra: 1200,
        oldDa: 0,
        newBasicPay: 5600,
        newHra: 1400,
        newDa: 200,
        reason: 'Annual AI curriculum accreditation & performance increment',
        status: 'PENDING',
        createdAt: '2026-12-02T10:00:00.000Z',
      },
    ] as PagarSalaryRevisionRecord[],
    exitSettlements: [] as PagarExitSettlementRecord[],
    teacherSubstitutions: [
      {
        id: 'tsub-1',
        date: '2026-12-04',
        monthYear: '2026-12',
        absentTeacherId: 'stf-prof-edu-4',
        absentTeacherName: 'Ms. Elena Samson',
        substituteTeacherId: 'stf-prof-edu-1',
        substituteTeacherName: 'Prof. Margaret Sterling',
        cohort: 'Grade 10 - Section A',
        subject: 'AP Calculus BC',
        period: 'Period 3',
        allowanceAmount: 450,
        approved: false,
      },
    ] as PagarTeacherSubstitutionEntry[],
    wardenHandovers: [
      {
        id: 'whov-1',
        date: '2026-12-05',
        buildingName: 'Vivekananda Boys Hostel',
        shiftLabel: 'Night Shift (21:00 - 06:00)',
        outgoingWardenId: 'stf-prof-t1',
        outgoingWardenName: 'Dr. Aarav Deshmukh',
        incomingWardenId: 'stf-prof-t2',
        incomingWardenName: 'Prof. Sunita Menon',
        headcountPresent: 96,
        headcountOnLeave: 4,
        emergencyNotes: '4 hostellers out on approved weekend parent pass; sickbay clear.',
        acknowledged: true,
      },
    ] as PagarWardenDutyHandover[],
    rosterSwapRequests: [] as PagarRosterSwapRequest[],
    leaveLedger: [] as PagarLeaveLedgerRecord[],
    biometricDevices: [
      {
        id: 'bdev-1',
        deviceCode: 'PAGAR-ID-GATE-01',
        vendorAdapter: 'PAGARBOOK_ID',
        locationName: 'Main Academic & Admin Entrance',
        healthStatus: 'ONLINE',
        lastSyncAt: '2026-12-05T08:35:00.000Z',
        totalSynced: 142,
        duplicatesSkipped: 3,
      },
      {
        id: 'bdev-2',
        deviceCode: 'ESSL-HOSTEL-WING-A',
        vendorAdapter: 'ESSL_BIOTIME',
        locationName: 'Vivekananda Hostel Duty Desk',
        healthStatus: 'ONLINE',
        lastSyncAt: '2026-12-05T07:15:00.000Z',
        totalSynced: 58,
        duplicatesSkipped: 1,
      },
    ] as PagarBiometricDeviceItem[],
    schoolStudents: DEFAULT_SCHOOL_STUDENTS,
    studentAttendance: buildInitialStudentAttendanceSeeds(),
    studentLeaves,
  };
}

const seed = buildInitialState();

export const usePagarBookStore = create<PagarBookState>()(
  persist(
    (set, get) => ({
      ...seed,

      markStaffAttendance: ({
        profile,
        date,
        status,
        mode = 'MANUAL',
        punchInTime,
        punchOutTime,
        fineAmount = 0,
        overtimeMinutes = 0,
        overtimeApproved = false,
        notes,
      }) => {
        const shiftId = get().staffShiftMap[profile.id] || getDefaultShiftIdForProfile(profile);
        const shift = get().shifts.find((s) => s.id === shiftId) || DEFAULT_SHIFTS[0];
        const worked =
          status === 'P' || status === 'L'
            ? shift.targetMinutes
            : status === 'HD'
            ? Math.round(shift.targetMinutes / 2)
            : 0;

        const nextRecord: PagarStaffAttendanceRecord = {
          id: `stfatt-${profile.id}-${date}`,
          tenantId: profile.tenantId,
          staffId: profile.id,
          employeeCode: profile.employeeCode,
          staffName: profile.fullName,
          date,
          shiftId,
          status,
          mode,
          punchInTime: punchInTime ?? (status === 'P' || status === 'L' || status === 'HD' ? shift.startTime : undefined),
          punchOutTime: punchOutTime ?? (status === 'P' || status === 'L' ? shift.endTime : undefined),
          workedMinutes: worked,
          lateMinutes: status === 'L' ? 20 : 0,
          earlyExitMinutes: 0,
          overtimeMinutes,
          overtimeApproved,
          fineAmount: status === 'L' && fineAmount === 0 && get().rules.enableLateFine ? get().rules.lateFinePerInstance : fineAmount,
          notes,
          updatedAt: new Date().toISOString(),
        };

        set((st) => ({
          staffAttendance: [
            nextRecord,
            ...st.staffAttendance.filter((r) => !(r.staffId === profile.id && r.date === date)),
          ],
        }));
      },

      bulkMarkStaffAttendance: ({ profiles, date, status, mode = 'MANUAL' }) => {
        profiles.forEach((profile) => {
          get().markStaffAttendance({ profile, date, status, mode });
        });
        void hrmsApi
          .syncBulkAttendance({
            date,
            records: profiles.map((p) => ({ staffId: p.id, status })),
          })
          .catch(() => undefined);
      },

      recordGeoOrSelfiePunch: ({
        profile,
        date,
        action,
        timeHHMM,
        mode,
        lat,
        lng,
        deviceId,
        selfieConfidencePct = 98,
      }) => {
        const st = get();
        const rules = st.rules;
        const shiftId = st.staffShiftMap[profile.id] || getDefaultShiftIdForProfile(profile);
        const shift = st.shifts.find((s) => s.id === shiftId) || DEFAULT_SHIFTS[0];

        let distanceMeters: number | undefined;
        let withinGeofence: boolean | undefined;

        if (mode === 'GPS_GEOFENCE') {
          const pLat = lat ?? rules.campusLat;
          const pLng = lng ?? rules.campusLng;
          distanceMeters = calculateDistanceMeters(rules.campusLat, rules.campusLng, pLat, pLng);
          withinGeofence = distanceMeters <= rules.geofenceRadiusMeters;
          if (!withinGeofence) {
            return {
              ok: false,
              distanceMeters,
              message: `Geo-fence check failed: ${distanceMeters}m away from ${rules.campusName} (limit ${rules.geofenceRadiusMeters}m).`,
            };
          }
        }

        const existing = st.staffAttendance.find((r) => r.staffId === profile.id && r.date === date);
        const punchInTime = action === 'IN' ? timeHHMM : existing?.punchInTime || shift.startTime;
        const punchOutTime = action === 'OUT' ? timeHHMM : existing?.punchOutTime;

        const dow = new Date(`${date}T00:00:00Z`).getUTCDay();
        const isWeeklyOff = shift.weeklyOffDays.includes(dow);
        const isHoliday = st.holidays.some((h) => h.date === date);

        const evaluated = evaluateStaffPunch({
          shift,
          rules,
          punchInTime,
          punchOutTime,
          isWeeklyOff,
          isHoliday,
        });

        const updated: PagarStaffAttendanceRecord = {
          id: `stfatt-${profile.id}-${date}`,
          tenantId: profile.tenantId,
          staffId: profile.id,
          employeeCode: profile.employeeCode,
          staffName: profile.fullName,
          date,
          shiftId,
          status: action === 'IN' && !punchOutTime ? (evaluated.lateMinutes > 0 ? 'L' : 'P') : evaluated.status,
          mode,
          punchInTime,
          punchOutTime,
          workedMinutes: action === 'OUT' ? evaluated.workedMinutes : shift.targetMinutes,
          lateMinutes: evaluated.lateMinutes,
          earlyExitMinutes: action === 'OUT' ? evaluated.earlyExitMinutes : 0,
          overtimeMinutes: action === 'OUT' ? evaluated.overtimeMinutes : 0,
          overtimeApproved: !rules.requireOtApproval,
          fineAmount: evaluated.fineAmount,
          lat,
          lng,
          distanceMeters,
          withinGeofence,
          selfieVerified: mode === 'SELFIE_KIOSK' ? true : existing?.selfieVerified,
          selfieConfidencePct: mode === 'SELFIE_KIOSK' ? selfieConfidencePct : existing?.selfieConfidencePct,
          deviceId: deviceId || existing?.deviceId,
          updatedAt: new Date().toISOString(),
        };

        set((curr) => ({
          staffAttendance: [
            updated,
            ...curr.staffAttendance.filter((r) => !(r.staffId === profile.id && r.date === date)),
          ],
        }));

        return {
          ok: true,
          distanceMeters,
          record: updated,
          message:
            action === 'IN'
              ? `Punch-In verified at ${timeHHMM}${evaluated.lateMinutes > 0 ? ` (${evaluated.lateMinutes}m late)` : ' (On Time)'}`
              : `Punch-Out synced at ${timeHHMM} (${Math.round(updated.workedMinutes / 60 * 10) / 10}h worked${updated.overtimeMinutes > 0 ? `, +${updated.overtimeMinutes}m OT` : ''})`,
        };
      },

      syncBiometricLogsBatch: ({ profiles, date, deviceId }) => {
        let count = 0;
        profiles.forEach((profile, idx) => {
          const punchIn = idx % 4 === 3 ? '09:02' : '08:27';
          const punchOut = idx % 3 === 0 ? '17:20' : '16:10';
          get().recordGeoOrSelfiePunch({
            profile,
            date,
            action: 'IN',
            timeHHMM: punchIn,
            mode: 'BIOMETRIC_DEVICE',
            deviceId,
          });
          get().recordGeoOrSelfiePunch({
            profile,
            date,
            action: 'OUT',
            timeHHMM: punchOut,
            mode: 'BIOMETRIC_DEVICE',
            deviceId,
          });
          count += 1;
        });
        return count;
      },

      approveStaffOvertime: (recordId, approved) => {
        set((st) => ({
          staffAttendance: st.staffAttendance.map((r) =>
            r.id === recordId ? { ...r, overtimeApproved: approved } : r
          ),
        }));
      },

      assignStaffShift: (staffId, shiftId) => {
        set((st) => ({
          staffShiftMap: { ...st.staffShiftMap, [staffId]: shiftId },
        }));
      },

      saveShiftConfig: (shift) => {
        set((st) => {
          const exists = st.shifts.some((s) => s.id === shift.id);
          return {
            shifts: exists
              ? st.shifts.map((s) => (s.id === shift.id ? shift : s))
              : [...st.shifts, shift],
          };
        });
      },

      updateAutomationRules: (patch) => {
        set((st) => ({ rules: { ...st.rules, ...patch } }));
      },

      addHoliday: (holiday) => {
        set((st) => ({
          holidays: [...st.holidays, { ...holiday, id: `hol-${Date.now()}` }],
        }));
      },

      removeHoliday: (id) => {
        set((st) => ({ holidays: st.holidays.filter((h) => h.id !== id) }));
      },

      submitStaffLeave: (input) => {
        const dates = enumerateDateStrings(input.fromDate, input.toDate);
        const daysCount = input.isHalfDay ? 0.5 : dates.length;
        const balances = get().staffLeaveBalances[input.staffId] || { CL: 8, SL: 6, PL: 12, COMP_OFF: 2 };
        const policy = get().leavePolicies.find((p) => p.leaveType === input.leaveType);
        if (input.leaveType !== 'UL') {
          const avail = balances[input.leaveType];
          if (avail < daysCount && !policy?.allowNegativeBalance) {
            return {
              ok: false,
              error: `Insufficient ${input.leaveType} balance (${avail} left, requested ${daysCount} days). Use Unpaid Leave (UL) instead.`,
            };
          }
        }
        const req: PagarStaffLeaveRequest = {
          id: `slv-${Date.now()}`,
          staffId: input.staffId,
          staffName: input.staffName,
          department: input.department,
          leaveType: input.leaveType,
          fromDate: input.fromDate,
          toDate: input.toDate,
          isHalfDay: input.isHalfDay,
          halfDaySlot: input.halfDaySlot,
          daysCount,
          reason: input.reason,
          status: 'PENDING',
          createdAt: new Date().toISOString(),
        };
        set((st) => ({ staffLeaves: [req, ...st.staffLeaves] }));
        return { ok: true };
      },

      reviewStaffLeave: (leaveId, decision, reviewer) => {
        const leave = get().staffLeaves.find((l) => l.id === leaveId);
        if (!leave || leave.status !== 'PENDING') return;

        const now = new Date().toISOString();
        set((st) => {
          const nextLeaves = st.staffLeaves.map((l) =>
            l.id === leaveId ? { ...l, status: decision, reviewedBy: reviewer, reviewedAt: now } : l
          );
          const nextBalances = { ...st.staffLeaveBalances };
          let nextAttendance = [...st.staffAttendance];
          const nextLedger = [...st.leaveLedger];

          if (decision === 'APPROVED') {
            if (leave.leaveType !== 'UL') {
              const curr = nextBalances[leave.staffId] || { CL: 8, SL: 6, PL: 12, COMP_OFF: 2 };
              const updatedBal = Math.round((curr[leave.leaveType] - leave.daysCount) * 100) / 100;
              nextBalances[leave.staffId] = {
                ...curr,
                [leave.leaveType]: updatedBal,
              };
              nextLedger.unshift({
                id: `lled-${Date.now()}-${leave.staffId}`,
                staffId: leave.staffId,
                staffName: leave.staffName,
                leaveType: leave.leaveType,
                txType: 'USAGE',
                deltaDays: -leave.daysCount,
                balanceAfter: updatedBal,
                notes: `${leave.isHalfDay ? 'Half-Day ' : ''}${leave.fromDate} -> ${leave.toDate}`,
                createdAt: now,
              });
            }
            const dates = enumerateDateStrings(leave.fromDate, leave.toDate);
            const prof = useStaffDirectoryStore.getState().profiles.find((p) => p.id === leave.staffId);
            const mappedStatus: PagarStaffAttendanceStatus =
              leave.leaveType === 'UL' ? 'UL' : leave.isHalfDay ? 'HD' : 'PL';
            for (const d of dates) {
              nextAttendance = [
                {
                  id: `stfatt-${leave.staffId}-${d}`,
                  tenantId: prof?.tenantId || 'tenant-edu',
                  staffId: leave.staffId,
                  employeeCode: prof?.employeeCode || 'STF',
                  staffName: leave.staffName,
                  date: d,
                  shiftId: st.staffShiftMap[leave.staffId] || 'shift-morning-precise',
                  status: mappedStatus,
                  mode: 'AUTO_RULE',
                  workedMinutes: mappedStatus === 'PL' ? 450 : mappedStatus === 'HD' ? 240 : 0,
                  lateMinutes: 0,
                  earlyExitMinutes: 0,
                  overtimeMinutes: 0,
                  overtimeApproved: false,
                  fineAmount: 0,
                  notes: `Leave Approved (${leave.leaveType}): ${leave.reason}`,
                  updatedAt: now,
                },
                ...nextAttendance.filter((r) => !(r.staffId === leave.staffId && r.date === d)),
              ];
            }
          }

          return {
            staffLeaves: nextLeaves,
            staffLeaveBalances: nextBalances,
            staffAttendance: nextAttendance,
            leaveLedger: nextLedger.slice(0, 100),
          };
        });
      },

      cancelStaffLeave: (leaveId, actor) => {
        const leave = get().staffLeaves.find((l) => l.id === leaveId);
        if (!leave || (leave.status !== 'APPROVED' && leave.status !== 'PENDING')) return;
        const now = new Date().toISOString();
        set((st) => {
          const nextBalances = { ...st.staffLeaveBalances };
          const nextLedger = [...st.leaveLedger];
          let nextAttendance = [...st.staffAttendance];
          if (leave.status === 'APPROVED') {
            if (leave.leaveType !== 'UL') {
              const curr = nextBalances[leave.staffId] || { CL: 8, SL: 6, PL: 12, COMP_OFF: 2 };
              const restored = Math.round((curr[leave.leaveType] + leave.daysCount) * 100) / 100;
              nextBalances[leave.staffId] = { ...curr, [leave.leaveType]: restored };
              nextLedger.unshift({
                id: `lled-rev-${Date.now()}`,
                staffId: leave.staffId,
                staffName: leave.staffName,
                leaveType: leave.leaveType,
                txType: 'CANCELLATION_REVERSAL',
                deltaDays: leave.daysCount,
                balanceAfter: restored,
                notes: `Cancelled by ${actor}`,
                createdAt: now,
              });
            }
            const dates = new Set(enumerateDateStrings(leave.fromDate, leave.toDate));
            nextAttendance = nextAttendance.filter(
              (r) => !(r.staffId === leave.staffId && dates.has(r.date) && r.mode === 'AUTO_RULE')
            );
          }
          return {
            staffLeaves: st.staffLeaves.map((l) =>
              l.id === leaveId ? { ...l, status: 'CANCELLED', reviewedBy: actor, reviewedAt: now } : l
            ),
            staffLeaveBalances: nextBalances,
            staffAttendance: nextAttendance,
            leaveLedger: nextLedger.slice(0, 100),
          };
        });
      },

      runYearEndCarryForward: (profiles) => {
        const policies = get().leavePolicies;
        const now = new Date().toISOString();
        set((st) => {
          const next = { ...st.staffLeaveBalances };
          const nextLedger = [...st.leaveLedger];
          for (const prof of profiles) {
            const curr = next[prof.id] || { CL: 0, SL: 0, PL: 0, COMP_OFF: 0 };
            const updated = { ...curr };
            for (const pol of policies) {
              if (pol.leaveType === 'UL') continue;
              const k = pol.leaveType as keyof PagarStaffLeaveBalance;
              const prevVal = curr[k] || 0;
              const carried = Math.min(prevVal, pol.maxCarryForward);
              const expired = Math.max(0, prevVal - carried);
              updated[k] = carried;
              if (expired > 0) {
                nextLedger.unshift({
                  id: `lled-exp-${Date.now()}-${prof.id}-${k}`,
                  staffId: prof.id,
                  staffName: prof.fullName,
                  leaveType: k,
                  txType: 'EXPIRY',
                  deltaDays: -expired,
                  balanceAfter: carried,
                  notes: `Year-end expiry (carry-forward cap ${pol.maxCarryForward}d)`,
                  createdAt: now,
                });
              }
            }
            next[prof.id] = updated;
          }
          return { staffLeaveBalances: next, leaveLedger: nextLedger.slice(0, 150) };
        });
        return profiles.length;
      },

      requestRosterSwap: ({ date, profile, requestedShiftId, swapWithStaffId, swapWithStaffName, reason }) => {
        const currentShiftId = get().staffShiftMap[profile.id] || getDefaultShiftIdForProfile(profile);
        if (currentShiftId === requestedShiftId) {
          return { ok: false, error: 'Requested shift is identical to staff current shift.' };
        }
        const currShift = get().shifts.find((s) => s.id === currentShiftId);
        const targetShift = get().shifts.find((s) => s.id === requestedShiftId);
        if (currShift && targetShift && detectShiftOverlap(currShift, targetShift) && !swapWithStaffId) {
          return {
            ok: false,
            error: `Overlap conflict between ${currShift.name} (${currShift.startTime}-${currShift.endTime}) and ${targetShift.name} (${targetShift.startTime}-${targetShift.endTime}). Specify a mutual swap partner.`,
          };
        }
        const req: PagarRosterSwapRequest = {
          id: `rswap-${Date.now()}`,
          date,
          staffId: profile.id,
          staffName: profile.fullName,
          currentShiftId,
          requestedShiftId,
          swapWithStaffId,
          swapWithStaffName,
          reason,
          status: 'PENDING',
          createdAt: new Date().toISOString(),
        };
        set((st) => ({ rosterSwapRequests: [req, ...st.rosterSwapRequests] }));
        return { ok: true };
      },

      reviewRosterSwap: (swapId, decision, reviewer) => {
        const swap = get().rosterSwapRequests.find((s) => s.id === swapId);
        if (!swap || swap.status !== 'PENDING') return;
        set((st) => {
          const nextMap = { ...st.staffShiftMap };
          if (decision === 'APPROVED') {
            nextMap[swap.staffId] = swap.requestedShiftId;
            if (swap.swapWithStaffId) {
              nextMap[swap.swapWithStaffId] = swap.currentShiftId;
            }
          }
          return {
            staffShiftMap: nextMap,
            rosterSwapRequests: st.rosterSwapRequests.map((s) =>
              s.id === swapId ? { ...s, status: decision, reviewedBy: reviewer } : s
            ),
          };
        });
      },

      registerBiometricDevice: (input) => {
        const dev: PagarBiometricDeviceItem = {
          ...input,
          id: `bdev-${Date.now()}`,
          lastSyncAt: new Date().toISOString(),
          totalSynced: 0,
          duplicatesSkipped: 0,
        };
        set((st) => ({ biometricDevices: [dev, ...st.biometricDevices] }));
      },

      adjustPayrollLine: (runId, staffId, amountDelta, reason) => {
        set((st) => ({
          payrollRuns: st.payrollRuns.map((run) => {
            if (run.id !== runId || run.status === 'FINALIZED' || run.status === 'LOCKED' || run.status === 'DISBURSED' || run.status === 'REVERSED') {
              return run;
            }
            const lines = run.lines.map((l) => {
              if (l.staffId !== staffId) return l;
              const nextBonus = Math.max(0, l.bonusPay + (amountDelta > 0 ? amountDelta : 0));
              const nextGross = Math.round((l.grossEarnings + (amountDelta > 0 ? amountDelta : 0)) * 100) / 100;
              const extraDed = amountDelta < 0 ? Math.abs(amountDelta) : 0;
              const nextDed = Math.round((l.totalDeductions + extraDed) * 100) / 100;
              const nextNet = Math.max(0, Math.round((nextGross - nextDed) * 100) / 100);
              return { ...l, bonusPay: nextBonus, grossEarnings: nextGross, totalDeductions: nextDed, netPay: nextNet };
            });
            return {
              ...run,
              lines,
              totalGross: Math.round(lines.reduce((s, l) => s + l.grossEarnings, 0) * 100) / 100,
              totalDeductions: Math.round(lines.reduce((s, l) => s + l.totalDeductions, 0) * 100) / 100,
              totalNetPay: Math.round(lines.reduce((s, l) => s + l.netPay, 0) * 100) / 100,
              approvalHistory: [
                ...(run.approvalHistory || []),
                { stage: run.status, actor: 'Finance', actedAt: new Date().toISOString(), notes: `Adjustment ${amountDelta}: ${reason}` },
              ],
            };
          }),
        }));
      },

      setMonthCalculationMode: (mode) => {
        set({ monthCalculationMode: mode });
      },

      updateStaffCompensation: (staffId, patch) => {
        const prof = useStaffDirectoryStore.getState().profiles.find((p) => p.id === staffId);
        set((st) => {
          const base = prof
            ? getEffectiveCompConfig(prof, st.staffCompConfigs)
            : {
                staffId,
                salaryBasis: 'MONTHLY' as PagarSalaryBasis,
                dailyRate: 1000,
                hourlyRate: 150,
                workUnitLabel: 'Extra Period',
                workUnitRate: 450,
                paymentMode: 'BANK_TRANSFER' as PagarDisbursementMode,
              };
          return {
            staffCompConfigs: {
              ...st.staffCompConfigs,
              [staffId]: { ...base, ...patch },
            },
          };
        });
      },

      addWorkBasisEntry: (entry) => {
        const totalAmount = Math.round((entry.units * entry.ratePerUnit + Number.EPSILON) * 100) / 100;
        set((st) => ({
          workBasisEntries: [
            { ...entry, id: `wb-${Date.now()}`, totalAmount },
            ...st.workBasisEntries,
          ],
        }));
      },

      toggleWorkBasisApproval: (entryId) => {
        set((st) => ({
          workBasisEntries: st.workBasisEntries.map((w) =>
            w.id === entryId ? { ...w, approved: !w.approved } : w
          ),
        }));
      },

      issueStaffAdvanceLoan: ({ staffId, staffName, principalAmount, monthlyEmi, reason }) => {
        const newAdv: PagarStaffAdvanceLoan = {
          id: `padv-${Date.now()}`,
          staffId,
          staffName,
          issuedDate: new Date().toISOString().slice(0, 10),
          principalAmount,
          monthlyEmi: Math.min(principalAmount, monthlyEmi),
          recoveredAmount: 0,
          outstandingAmount: principalAmount,
          reason,
          status: 'ACTIVE',
        };
        set((st) => ({ staffAdvances: [newAdv, ...st.staffAdvances] }));
      },

      recordManualAdvanceRepayment: (advanceId, amount) => {
        set((st) => ({
          staffAdvances: st.staffAdvances.map((adv) => {
            if (adv.id !== advanceId || adv.status === 'SETTLED') return adv;
            const paid = Math.min(adv.outstandingAmount, Math.max(0, amount));
            const nextOutstanding = Math.max(0, adv.outstandingAmount - paid);
            return {
              ...adv,
              recoveredAmount: adv.recoveredAmount + paid,
              outstandingAmount: nextOutstanding,
              status: nextOutstanding <= 0 ? 'SETTLED' : 'ACTIVE',
            };
          }),
        }));
      },

      generatePayrollCycleRun: ({ tenantScope, monthYear, profiles }) => {
        const st = get();
        const existingLocked = st.payrollRuns.find(
          (r) =>
            r.id === `pgrun-${tenantScope}-${monthYear}` &&
            (r.status === 'DISBURSED' || r.status === 'FINALIZED')
        );
        if (existingLocked) {
          return existingLocked;
        }
        const lines = profiles.map((prof, idx) => {
          const comp = getEffectiveCompConfig(prof, st.staffCompConfigs);
          const shiftId = st.staffShiftMap[prof.id] || getDefaultShiftIdForProfile(prof);
          const shift = st.shifts.find((s) => s.id === shiftId) || DEFAULT_SHIFTS[0];
          const records = st.staffAttendance.filter((r) => r.staffId === prof.id && r.date.startsWith(monthYear));

          const workUnitsCount = st.workBasisEntries
            .filter((w) => w.staffId === prof.id && w.monthYear === monthYear && w.approved)
            .reduce((acc, w) => acc + w.units, 0);

          const activeLoans = st.staffAdvances.filter(
            (a) => a.staffId === prof.id && a.status === 'ACTIVE' && a.outstandingAmount > 0
          );
          const activeAdvanceOutstanding = activeLoans.reduce((sum, a) => sum + a.outstandingAmount, 0);
          const activeAdvanceMonthlyEmi = activeLoans.reduce(
            (sum, a) => sum + Math.min(a.outstandingAmount, a.monthlyEmi),
            0
          );

          return calculatePagarBookPayrollLine({
            staffId: prof.id,
            employeeCode: prof.employeeCode,
            staffName: prof.fullName,
            department: prof.department,
            designation: prof.designation,
            staffCategory: prof.staffCategory,
            monthYear,
            monthMode: st.monthCalculationMode,
            weeklyOffDays: shift.weeklyOffDays,
            alternateSaturdayOff: shift.alternateSaturdayOff,
            salaryBasis: comp.salaryBasis,
            basicPay: prof.basicPay,
            hra: prof.hra,
            da: prof.da,
            teachingAllowance: prof.teachingAllowance,
            hostelDutyAllowance: prof.hostelDutyAllowance,
            nightDutyAllowance: prof.nightDutyAllowance,
            transportAllowance: prof.transportAllowance,
            otherEarnings: prof.otherEarnings,
            dailyRate: comp.dailyRate,
            hourlyRate: comp.hourlyRate,
            workUnitRate: comp.workUnitRate,
            epfEmployeePct: prof.epfEmployeePct,
            esiEmployeePct: prof.esiEmployeePct,
            professionalTax: prof.professionalTax,
            tdsMonthly: prof.tdsMonthly,
            paymentMode: comp.paymentMode,
            records,
            rules: st.rules,
            workUnitsCount,
            bonusPay: comp.customBonusDefault || 0,
            activeAdvanceOutstanding,
            activeAdvanceMonthlyEmi,
            payslipNo: `PB-${monthYear.replace('-', '')}-${String(idx + 1).padStart(3, '0')}`,
          });
        });

        const totalGross = Math.round(lines.reduce((s, l) => s + l.grossEarnings, 0) * 100) / 100;
        const totalDeductions = Math.round(lines.reduce((s, l) => s + l.totalDeductions, 0) * 100) / 100;
        const totalNetPay = Math.round(lines.reduce((s, l) => s + l.netPay, 0) * 100) / 100;

        const run: PagarPayrollCycleRun = {
          id: `pgrun-${tenantScope}-${monthYear}`,
          tenantScope,
          monthYear,
          monthMode: st.monthCalculationMode,
          status: 'DRAFT',
          lines,
          totalGross,
          totalDeductions,
          totalNetPay,
          generatedAt: new Date().toISOString(),
        };

        set((curr) => ({
          payrollRuns: [run, ...curr.payrollRuns.filter((r) => r.id !== run.id)],
        }));

        return run;
      },

      disbursePayrollCycleRun: ({ runId, paymentModeOverride, sendNotifications = true }) => {
        const st = get();
        const run = st.payrollRuns.find((r) => r.id === runId);
        if (!run) return;
        const paidAt = new Date().toISOString();
        const profiles = useStaffDirectoryStore.getState().profiles;
        const newLogs: PagarDispatchNotificationLog[] = [];

        const updatedLines = run.lines.map((line) => {
          if (line.disbursementStatus === 'PAID') return line;
          const mode = paymentModeOverride || line.paymentMode;
          const ref = `${mode === 'UPI' ? 'UPI' : mode === 'CASH' ? 'CASH' : 'NEFT'}-${Date.now().toString().slice(-6)}-${line.employeeCode}`;
          if (sendNotifications) {
            const prof = profiles.find((p) => p.id === line.staffId);
            newLogs.push({
              id: `pmsg-${Date.now()}-${line.staffId}`,
              monthYear: run.monthYear,
              staffId: line.staffId,
              staffName: line.staffName,
              channel: 'WHATSAPP',
              recipient: prof?.phone || prof?.workEmail || 'Registered Staff Contact',
              messagePreview: `PagarBook Payslip ${line.payslipNo}: Net Salary Rs.${line.netPay.toLocaleString()} credited via ${mode}. Payable Days: ${line.payableDays}.`,
              sentAt: paidAt,
            });
          }
          return {
            ...line,
            paymentMode: mode,
            disbursementStatus: 'PAID' as const,
            paidAt,
            transactionRef: ref,
            notificationSent: sendNotifications,
          };
        });

        // Recover active advances deducted in this run
        const recoveryByStaff = new Map<string, number>();
        for (const l of run.lines) {
          if (l.disbursementStatus !== 'PAID' && l.advanceRecovery > 0) {
            recoveryByStaff.set(l.staffId, l.advanceRecovery);
          }
        }

        set((curr) => ({
          payrollRuns: curr.payrollRuns.map((r) =>
            r.id === runId
              ? { ...r, status: 'DISBURSED', disbursedAt: paidAt, lines: updatedLines }
              : r
          ),
          staffAdvances: curr.staffAdvances.map((adv) => {
            const rec = recoveryByStaff.get(adv.staffId) || 0;
            if (rec <= 0 || adv.status === 'SETTLED') return adv;
            const applied = Math.min(adv.outstandingAmount, rec);
            recoveryByStaff.set(adv.staffId, rec - applied);
            const nextOutstanding = Math.max(0, adv.outstandingAmount - applied);
            return {
              ...adv,
              recoveredAmount: adv.recoveredAmount + applied,
              outstandingAmount: nextOutstanding,
              status: nextOutstanding <= 0 ? 'SETTLED' : 'ACTIVE',
            };
          }),
          dispatchLogs: [...newLogs, ...curr.dispatchLogs].slice(0, 100),
        }));
      },

      markSingleLinePaid: ({ runId, staffId, paymentMode, transactionRef, sendNotification = true }) => {
        const paidAt = new Date().toISOString();
        const st = get();
        const run = st.payrollRuns.find((r) => r.id === runId);
        const target = run?.lines.find((l) => l.staffId === staffId);
        if (!run || !target || target.disbursementStatus === 'PAID') return;

        const prof = useStaffDirectoryStore.getState().profiles.find((p) => p.id === staffId);
        const log: PagarDispatchNotificationLog | null = sendNotification
          ? {
              id: `pmsg-${Date.now()}-${staffId}`,
              monthYear: run.monthYear,
              staffId,
              staffName: target.staffName,
              channel: 'WHATSAPP',
              recipient: prof?.phone || prof?.workEmail || 'Registered Contact',
              messagePreview: `PagarBook Payslip ${target.payslipNo}: Rs.${target.netPay.toLocaleString()} paid via ${paymentMode} (Ref: ${transactionRef}).`,
              sentAt: paidAt,
            }
          : null;

        set((curr) => ({
          payrollRuns: curr.payrollRuns.map((r) => {
            if (r.id !== runId) return r;
            const lines = r.lines.map((l) =>
              l.staffId === staffId
                ? {
                    ...l,
                    paymentMode,
                    disbursementStatus: 'PAID' as const,
                    paidAt,
                    transactionRef,
                    notificationSent: sendNotification,
                  }
                : l
            );
            const allPaid = lines.every((l) => l.disbursementStatus === 'PAID');
            return {
              ...r,
              status: allPaid ? 'DISBURSED' : r.status,
              disbursedAt: allPaid ? paidAt : r.disbursedAt,
              lines,
            };
          }),
          staffAdvances: curr.staffAdvances.map((adv) => {
            if (adv.staffId !== staffId || adv.status === 'SETTLED' || target.advanceRecovery <= 0) {
              return adv;
            }
            const applied = Math.min(adv.outstandingAmount, target.advanceRecovery);
            const nextOutstanding = Math.max(0, adv.outstandingAmount - applied);
            return {
              ...adv,
              recoveredAmount: adv.recoveredAmount + applied,
              outstandingAmount: nextOutstanding,
              status: nextOutstanding <= 0 ? 'SETTLED' : 'ACTIVE',
            };
          }),
          dispatchLogs: log ? [log, ...curr.dispatchLogs].slice(0, 100) : curr.dispatchLogs,
        }));
      },

      markLinePaymentOutcome: ({ runId, staffId, outcome, bankUtr }) => {
        const st = get();
        const run = st.payrollRuns.find((r) => r.id === runId);
        const line = run?.lines.find((l) => l.staffId === staffId);
        if (!run || !line) return;
        const wasPaid = line.disbursementStatus === 'PAID';

        set((curr) => ({
          payrollRuns: curr.payrollRuns.map((r) =>
            r.id !== runId
              ? r
              : {
                  ...r,
                  lines: r.lines.map((l) =>
                    l.staffId !== staffId
                      ? l
                      : {
                          ...l,
                          disbursementStatus: outcome === 'FAILED' || outcome === 'REVERSED' ? 'PENDING' : 'PAID',
                          transactionRef: bankUtr ? `UTR:${bankUtr}` : `${outcome}:${l.transactionRef || 'REF'}`,
                        }
                  ),
                }
          ),
          // Restore loan balance if a paid salary recovery failed or was reversed at the bank
          staffAdvances:
            wasPaid && (outcome === 'FAILED' || outcome === 'REVERSED') && line.advanceRecovery > 0
              ? curr.staffAdvances.map((adv) => {
                  if (adv.staffId !== staffId) return adv;
                  const restored = Math.min(adv.principalAmount, adv.recoveredAmount);
                  if (restored <= 0) return adv;
                  const restoreAmt = Math.min(restored, line.advanceRecovery);
                  return {
                    ...adv,
                    recoveredAmount: Math.max(0, adv.recoveredAmount - restoreAmt),
                    outstandingAmount: Math.min(adv.principalAmount, adv.outstandingAmount + restoreAmt),
                    status: 'ACTIVE',
                  };
                })
              : curr.staffAdvances,
        }));
      },

      sendPayslipNotification: ({ monthYear, staffId, staffName, recipient, netPay, payslipNo, channel }) => {
        const sentAt = new Date().toISOString();
        const log: PagarDispatchNotificationLog = {
          id: `pmsg-${Date.now()}-${staffId}`,
          monthYear,
          staffId,
          staffName,
          channel,
          recipient,
          messagePreview: `PagarBook Digital Payslip (${payslipNo}) for ${monthYear}: Net Pay Rs.${netPay.toLocaleString()} ready to view/download.`,
          sentAt,
        };
        set((st) => ({ dispatchLogs: [log, ...st.dispatchLogs].slice(0, 100) }));
      },

      markStudentAttendanceBatch: ({ entries, date, period, subject, markedBy, mode, lockSession = false }) => {
        const now = new Date().toISOString();
        set((st) => {
          const incomingIds = new Set(entries.map((e) => `${e.studentId}::${date}::${period}`));
          const kept = st.studentAttendance.filter(
            (e) => !incomingIds.has(`${e.studentId}::${e.date}::${e.period}`)
          );
          const nextEntries: PagarStudentAttendanceEntry[] = entries.map((e) => ({
            id: `stuatt-${e.studentId}-${date}-${period.replace(/\s+/g, '')}`,
            studentId: e.studentId,
            rollNo: e.rollNo,
            studentName: e.studentName,
            cohort: e.cohort,
            date,
            period,
            subject,
            status: e.status,
            markedBy,
            mode,
            remarks: e.remarks,
            isLocked: lockSession,
            updatedAt: now,
          }));
          return { studentAttendance: [...nextEntries, ...kept] };
        });
      },

      syncHostelApprovedLeavesToAttendance: (date, markedBy) => {
        const campusStudents = useWebCampusStore.getState().students;
        const onLeaveStudents = campusStudents.filter(
          (s) => s.movementStatus === 'ON_LEAVE' || s.movementStatus === 'OUTSIDE_CAMPUS'
        );
        if (onLeaveStudents.length === 0) return 0;

        get().markStudentAttendanceBatch({
          entries: onLeaveStudents.map((s) => ({
            studentId: s.id,
            rollNo: s.rollNo,
            studentName: s.name,
            cohort: `${s.year} ${s.stream} (${s.batch})`,
            status: 'E',
            remarks: `Synced from Hostel Gate Pass / ${s.movementStatus}`,
          })),
          date,
          period: 'Daily Roll',
          subject: 'General Roll',
          markedBy,
          mode: 'HOSTEL_SYNC',
        });
        return onLeaveStudents.length;
      },

      submitStudentLeaveApplication: (input) => {
        const req: PagarStudentLeaveApplication = {
          id: `stulv-${Date.now()}`,
          ...input,
          status: 'PENDING',
          createdAt: new Date().toISOString(),
        };
        set((st) => ({ studentLeaves: [req, ...st.studentLeaves] }));
      },

      reviewStudentLeaveApplication: (leaveId, decision, reviewer) => {
        const leave = get().studentLeaves.find((l) => l.id === leaveId);
        if (!leave) return;
        const now = new Date().toISOString();

        set((st) => {
          const nextLeaves = st.studentLeaves.map((l) =>
            l.id === leaveId ? { ...l, status: decision, reviewedBy: reviewer, reviewedAt: now } : l
          );
          if (decision !== 'APPROVED') return { studentLeaves: nextLeaves };

          const dates = enumerateDateStrings(leave.fromDate, leave.toDate);
          let nextAtt = [...st.studentAttendance];
          for (const d of dates) {
            nextAtt = [
              {
                id: `stuatt-${leave.studentId}-${d}-DailyRoll`,
                studentId: leave.studentId,
                rollNo: leave.rollNo,
                studentName: leave.studentName,
                cohort: leave.cohort,
                date: d,
                period: 'Daily Roll',
                subject: 'General Roll',
                status: 'E',
                markedBy: reviewer,
                mode: 'DAILY',
                remarks: `Approved ${leave.leaveType} Leave: ${leave.reason}`,
                isLocked: false,
                updatedAt: now,
              },
              ...nextAtt.filter(
                (a) => !(a.studentId === leave.studentId && a.date === d && a.period === 'Daily Roll')
              ),
            ];
          }
          return { studentLeaves: nextLeaves, studentAttendance: nextAtt };
        });
      },

      getStudentAttendanceSummary: (studentId) => {
        const entries = get().studentAttendance.filter((a) => a.studentId === studentId);
        return calculateStudentAttendanceSummary(entries);
      },

      submitRegularization: (input) => {
        const monthYear = input.date.slice(0, 7);
        const lockedRun = get().payrollRuns.find(
          (r) =>
            r.monthYear === monthYear &&
            (r.status === 'FINALIZED' || r.status === 'LOCKED' || r.status === 'DISBURSED')
        );
        if (lockedRun) {
          return {
            ok: false,
            error: `Period ${monthYear} is locked by payroll run (${lockedRun.status}). Reverse payroll run first.`,
          };
        }
        const existing = get().staffAttendance.find(
          (a) => a.staffId === input.staffId && a.date === input.date
        );
        const req: PagarAttendanceRegularization = {
          id: `reg-${Date.now()}`,
          ...input,
          status: 'PENDING',
          auditBeforeSnapshot: existing
            ? {
                status: existing.status,
                punchInTime: existing.punchInTime,
                punchOutTime: existing.punchOutTime,
                fineAmount: existing.fineAmount,
              }
            : null,
          createdAt: new Date().toISOString(),
        };
        set((st) => ({ regularizations: [req, ...st.regularizations] }));
        return { ok: true };
      },

      reviewRegularization: (regId, decision, reviewer) => {
        const req = get().regularizations.find((r) => r.id === regId);
        if (!req || req.status !== 'PENDING') return;
        const now = new Date().toISOString();
        const prof = useStaffDirectoryStore.getState().profiles.find((p) => p.id === req.staffId);
        const afterSnap =
          decision === 'APPROVED'
            ? {
                status: req.requestedStatus || 'P',
                punchInTime: req.requestedInTime || prof?.workingHoursStart || '08:30',
                punchOutTime: req.requestedOutTime || prof?.workingHoursEnd || '16:30',
                fineAmount: 0,
              }
            : null;

        if (decision === 'APPROVED' && prof) {
          get().markStaffAttendance({
            profile: prof,
            date: req.date,
            status: (req.requestedStatus || 'P') as PagarStaffAttendanceStatus,
            mode: 'MANUAL',
            punchInTime: afterSnap?.punchInTime,
            punchOutTime: afterSnap?.punchOutTime,
            fineAmount: 0,
            notes: `Regularized (${req.requestType}): ${req.reason}`,
          });
        }

        set((st) => ({
          regularizations: st.regularizations.map((r) =>
            r.id === regId
              ? {
                  ...r,
                  status: decision,
                  reviewedBy: reviewer,
                  reviewedAt: now,
                  auditAfterSnapshot: afterSnap,
                }
              : r
          ),
        }));
      },

      transitionPayrollRun: (runId, stage, actor, notes) => {
        const now = new Date().toISOString();
        set((st) => ({
          payrollRuns: st.payrollRuns.map((r) => {
            if (r.id !== runId || r.status === 'REVERSED') return r;
            const history = [
              ...(r.approvalHistory || []),
              { stage, actor, actedAt: now, notes },
            ];
            return {
              ...r,
              status: stage,
              lockedAt: stage === 'FINALIZED' || stage === 'LOCKED' ? now : r.lockedAt,
              reversedAt: stage === 'REVERSED' ? now : r.reversedAt,
              reversalReason: stage === 'REVERSED' ? notes || 'Reversed by Finance/Admin' : r.reversalReason,
              approvalHistory: history,
            };
          }),
        }));
      },

      submitReimbursementClaim: (input) => {
        const claim: PagarReimbursementClaim = {
          id: `reimb-${Date.now()}`,
          ...input,
          status: 'PENDING',
          createdAt: new Date().toISOString(),
        };
        set((st) => ({ reimbursements: [claim, ...st.reimbursements] }));
      },

      reviewReimbursementClaim: (claimId, decision, reviewer) => {
        set((st) => ({
          reimbursements: st.reimbursements.map((c) =>
            c.id === claimId ? { ...c, status: decision, reviewedBy: reviewer } : c
          ),
        }));
      },

      updateStatutoryConfig: (patch) => {
        set((st) => ({ statutoryConfig: { ...st.statutoryConfig, ...patch } }));
      },

      updateLeavePolicy: (leaveType, patch) => {
        set((st) => ({
          leavePolicies: st.leavePolicies.map((p) =>
            p.leaveType === leaveType ? { ...p, ...patch } : p
          ),
        }));
      },

      runMonthlyLeaveAccrual: (profiles) => {
        const policies = get().leavePolicies;
        set((st) => {
          const next = { ...st.staffLeaveBalances };
          for (const prof of profiles) {
            const curr = next[prof.id] || { CL: 8, SL: 6, PL: 12, COMP_OFF: 0 };
            const updated = { ...curr };
            for (const pol of policies) {
              if (pol.monthlyAccrualRate > 0 && pol.leaveType !== 'UL') {
                const k = pol.leaveType as keyof PagarStaffLeaveBalance;
                updated[k] = Math.round(((updated[k] || 0) + pol.monthlyAccrualRate) * 100) / 100;
              }
            }
            next[prof.id] = updated;
          }
          return { staffLeaveBalances: next };
        });
        return profiles.length;
      },

      toggleOnboardingTask: (onboardingId, taskKey) => {
        set((st) => ({
          onboardingRecords: st.onboardingRecords.map((rec) => {
            if (rec.id !== onboardingId) return rec;
            const checklist = rec.checklist.map((item) =>
              item.key === taskKey ? { ...item, completed: !item.completed } : item
            );
            const allDone = checklist.every((c) => c.completed) && rec.appointmentLetterIssued;
            return {
              ...rec,
              checklist,
              bankVerified: checklist.find((c) => c.key === 'bank')?.completed ?? rec.bankVerified,
              overallStatus: allDone ? 'COMPLETED' : 'IN_PROGRESS',
            };
          }),
        }));
      },

      issueAppointmentLetter: (onboardingId) => {
        set((st) => ({
          onboardingRecords: st.onboardingRecords.map((rec) => {
            if (rec.id !== onboardingId) return rec;
            const allDone = rec.checklist.every((c) => c.completed);
            return {
              ...rec,
              appointmentLetterIssued: true,
              overallStatus: allDone ? 'COMPLETED' : 'IN_PROGRESS',
            };
          }),
        }));
      },

      requestSalaryRevision: ({ profile, effectiveFromDate, newBasicPay, newHra, newDa, reason }) => {
        const item: PagarSalaryRevisionRecord = {
          id: `srev-${Date.now()}`,
          staffId: profile.id,
          staffName: profile.fullName,
          effectiveFromDate,
          oldBasicPay: profile.basicPay,
          oldHra: profile.hra,
          oldDa: profile.da,
          newBasicPay,
          newHra,
          newDa,
          reason,
          status: 'PENDING',
          createdAt: new Date().toISOString(),
        };
        set((st) => ({ salaryRevisions: [item, ...st.salaryRevisions] }));
      },

      reviewSalaryRevision: (revisionId, decision, reviewer) => {
        const rev = get().salaryRevisions.find((r) => r.id === revisionId);
        if (!rev || rev.status !== 'PENDING') return;
        if (decision === 'APPROVED') {
          useStaffDirectoryStore.getState().updateStaffProfile(
            rev.staffId,
            {
              basicPay: rev.newBasicPay,
              hra: rev.newHra,
              da: rev.newDa,
            },
            { actorName: reviewer, baseRole: UserRole.TENANT_ADMIN }
          );
        }
        set((st) => ({
          salaryRevisions: st.salaryRevisions.map((r) =>
            r.id === revisionId ? { ...r, status: decision, reviewedBy: reviewer } : r
          ),
        }));
      },

      initiateExitSettlement: ({
        profile,
        resignationDate,
        lastWorkingDate,
        noticePeriodDays,
        completedServiceYears,
        remainingWorkingDays,
        reason,
      }) => {
        const st = get();
        const monthlyGross =
          profile.basicPay +
          profile.hra +
          profile.da +
          profile.teachingAllowance +
          profile.hostelDutyAllowance +
          profile.nightDutyAllowance +
          profile.transportAllowance;
        const bal = st.staffLeaveBalances[profile.id] || { CL: 0, SL: 0, PL: 0, COMP_OFF: 0 };
        const outstandingLoanAmount = st.staffAdvances
          .filter((a) => a.staffId === profile.id && a.status === 'ACTIVE')
          .reduce((sum, a) => sum + a.outstandingAmount, 0);

        const calc = calculateFullAndFinalSettlement({
          monthlyGross,
          lastDrawnBasicPlusDa: profile.basicPay + profile.da,
          remainingWorkingDays,
          encashablePlDays: bal.PL,
          completedServiceYears,
          outstandingLoanAmount,
          config: st.statutoryConfig,
        });

        const exitRec: PagarExitSettlementRecord = {
          id: `exit-${Date.now()}`,
          staffId: profile.id,
          staffName: profile.fullName,
          department: profile.department,
          resignationDate,
          lastWorkingDate,
          noticePeriodDays,
          completedServiceYears,
          remainingWorkingDays,
          encashablePlDays: bal.PL,
          ...calc,
          managerApproved: false,
          hrApproved: false,
          assetCleared: false,
          status: 'INITIATED',
          reason,
        };
        set((curr) => ({ exitSettlements: [exitRec, ...curr.exitSettlements] }));
      },

      finalizeExitSettlement: (exitId, reviewer) => {
        const rec = get().exitSettlements.find((e) => e.id === exitId);
        if (!rec || rec.status !== 'INITIATED') return;

        // Recover outstanding loans & deactivate staff profile cleanly
        let remainingToRecover = rec.loanRecoveryDeducted;
        set((st) => ({
          staffAdvances: st.staffAdvances.map((adv) => {
            if (adv.staffId !== rec.staffId || adv.status !== 'ACTIVE' || remainingToRecover <= 0) {
              return adv;
            }
            const applied = Math.min(adv.outstandingAmount, remainingToRecover);
            remainingToRecover -= applied;
            const nextOutstanding = Math.max(0, adv.outstandingAmount - applied);
            return {
              ...adv,
              recoveredAmount: adv.recoveredAmount + applied,
              outstandingAmount: nextOutstanding,
              status: nextOutstanding <= 0 ? 'SETTLED' : 'ACTIVE',
            };
          }),
          exitSettlements: st.exitSettlements.map((e) =>
            e.id === exitId
              ? {
                  ...e,
                  managerApproved: true,
                  hrApproved: true,
                  assetCleared: true,
                  status: 'SETTLED',
                  relievingLetterRef: `REL-${rec.staffId.slice(-4).toUpperCase()}-2026`,
                }
              : e
          ),
        }));

        useStaffDirectoryStore.getState().updateAccountStatus(rec.staffId, 'EXITED', {
          actorName: reviewer,
          baseRole: UserRole.TENANT_ADMIN,
        });
      },

      assignSubstituteTeacher: (input) => {
        const entry: PagarTeacherSubstitutionEntry = {
          id: `tsub-${Date.now()}`,
          ...input,
          approved: false,
        };
        set((st) => ({ teacherSubstitutions: [entry, ...st.teacherSubstitutions] }));
      },

      approveSubstitution: (subId) => {
        const sub = get().teacherSubstitutions.find((t) => t.id === subId);
        if (!sub || sub.approved) return;
        set((st) => ({
          teacherSubstitutions: st.teacherSubstitutions.map((t) =>
            t.id === subId ? { ...t, approved: true } : t
          ),
          workBasisEntries: [
            {
              id: `wb-sub-${Date.now()}`,
              staffId: sub.substituteTeacherId,
              date: sub.date,
              monthYear: sub.monthYear,
              unitLabel: `Substitute Class: ${sub.subject} (${sub.cohort} • ${sub.period})`,
              units: 1,
              ratePerUnit: sub.allowanceAmount,
              totalAmount: sub.allowanceAmount,
              approved: true,
              remarks: `Cover for ${sub.absentTeacherName}`,
            },
            ...st.workBasisEntries,
          ],
        }));
      },

      recordWardenHandover: (input) => {
        const rec: PagarWardenDutyHandover = {
          id: `whov-${Date.now()}`,
          ...input,
          acknowledged: false,
        };
        set((st) => ({ wardenHandovers: [rec, ...st.wardenHandovers] }));
      },

      acknowledgeWardenHandover: (handoverId) => {
        set((st) => ({
          wardenHandovers: st.wardenHandovers.map((h) =>
            h.id === handoverId ? { ...h, acknowledged: true } : h
          ),
        }));
      },
    }),
    {
      name: 'businessos-pagarbook-v1',
      storage: createJSONStorage(() => createBranchScopedStorage('businessos-pagarbook-v1')),
    }
  )
);
registerBranchStore(usePagarBookStore);
