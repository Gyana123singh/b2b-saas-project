import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  calculateDistanceMeters,
  calculatePagarBookPayrollLine,
  calculateStudentAttendanceSummary,
  evaluateStaffPunch,
  getDaysInMonth,
  type IStaffFacultyProfile,
  type PagarAttendanceAutomationRules,
  type PagarAttendanceCaptureMode,
  type PagarDisbursementMode,
  type PagarDispatchNotificationLog,
  type PagarIndustryScope,
  type PagarLeaveType,
  type PagarMonthCalculationMode,
  type PagarPayrollCycleRun,
  type PagarSalaryBasis,
  type PagarShiftConfig,
  type PagarStaffAdvanceLoan,
  type PagarStaffAttendanceRecord,
  type PagarStaffAttendanceStatus,
  type PagarStaffCompensationConfig,
  type PagarStaffLeaveRequest,
  type PagarStudentAttendanceEntry,
  type PagarStudentDirectoryItem,
  type PagarStudentLeaveApplication,
  type PagarWorkBasisEntry,
  type StudentAttendanceCode,
  type StudentAttendanceOverallSummary,
} from '@businessos/shared';
import { useStaffDirectoryStore } from './staff-directory-store';
import { useWebCampusStore } from './campus-store';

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
    reason: string;
  }) => { ok: boolean; error?: string };
  reviewStaffLeave: (leaveId: string, decision: 'APPROVED' | 'REJECTED', reviewer: string) => void;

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
  sendPayslipNotification: (params: {
    monthYear: string;
    staffId: string;
    staffName: string;
    recipient: string;
    netPay: number;
    payslipNo: string;
    channel: 'WHATSAPP' | 'SMS' | 'EMAIL';
  }) => void;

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
        const daysCount = dates.length;
        const balances = get().staffLeaveBalances[input.staffId] || { CL: 8, SL: 6, PL: 12, COMP_OFF: 2 };
        if (input.leaveType !== 'UL') {
          const avail = balances[input.leaveType];
          if (avail < daysCount) {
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

          if (decision === 'APPROVED') {
            if (leave.leaveType !== 'UL') {
              const curr = nextBalances[leave.staffId] || { CL: 8, SL: 6, PL: 12, COMP_OFF: 2 };
              nextBalances[leave.staffId] = {
                ...curr,
                [leave.leaveType]: Math.max(0, curr[leave.leaveType] - leave.daysCount),
              };
            }
            const dates = enumerateDateStrings(leave.fromDate, leave.toDate);
            const prof = useStaffDirectoryStore.getState().profiles.find((p) => p.id === leave.staffId);
            const mappedStatus: PagarStaffAttendanceStatus = leave.leaveType === 'UL' ? 'UL' : 'PL';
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
                  workedMinutes: mappedStatus === 'PL' ? 450 : 0,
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
          };
        });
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
        const lines = profiles.map((prof, idx) => {
          const comp = getEffectiveCompConfig(prof, st.staffCompConfigs);
          const shiftId = st.staffShiftMap[prof.id] || getDefaultShiftIdForProfile(prof);
          const shift = st.shifts.find((s) => s.id === shiftId) || DEFAULT_SHIFTS[0];
          const records = st.staffAttendance.filter((r) => r.staffId === prof.id && r.date.startsWith(monthYear));

          const workUnitsCount = st.workBasisEntries
            .filter((w) => w.staffId === prof.id && w.monthYear === monthYear && w.approved)
            .reduce((acc, w) => acc + w.units, 0);

          const activeAdv = st.staffAdvances.find(
            (a) => a.staffId === prof.id && a.status === 'ACTIVE' && a.outstandingAmount > 0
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
            activeAdvanceOutstanding: activeAdv?.outstandingAmount || 0,
            activeAdvanceMonthlyEmi: activeAdv?.monthlyEmi || 0,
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
            const rec = recoveryByStaff.get(adv.staffId);
            if (!rec || adv.status === 'SETTLED') return adv;
            const applied = Math.min(adv.outstandingAmount, rec);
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
    }),
    {
      name: 'businessos-pagarbook-v1',
      storage: createJSONStorage(() => localStorage),
    }
  )
);
