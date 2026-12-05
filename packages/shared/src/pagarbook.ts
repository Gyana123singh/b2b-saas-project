import type { StaffCategoryGroup } from './staff';

function roundMoney(amount: number): number {
  return Math.round((Number(amount) + Number.EPSILON) * 100) / 100;
}

function toMinorUnits(amount: number): number {
  return Math.round((Number(amount) + Number.EPSILON) * 100);
}

function fromMinorUnits(minor: number): number {
  return roundMoney(minor / 100);
}

// ============================================================================
// PAGARBOOK ATTENDANCE & PAYROLL SHARED TYPES + DETERMINISTIC ENGINE
// ============================================================================

export type PagarIndustryScope = 'EDUCATION' | 'RESIDENTIAL_COLLEGE';

export type PagarShiftType = 'PRECISE' | 'FLEXI';

export type PagarStaffAttendanceStatus =
  | 'P'   // Present
  | 'A'   // Absent
  | 'HD'  // Half Day (0.5)
  | 'PL'  // Paid Leave
  | 'UL'  // Unpaid Leave / LOP
  | 'L'   // Late Present
  | 'WO'  // Weekly Off (Paid)
  | 'H';  // Public / Institutional Holiday (Paid)

export type PagarAttendanceCaptureMode =
  | 'MANUAL'
  | 'SELFIE_KIOSK'
  | 'GPS_GEOFENCE'
  | 'BIOMETRIC_DEVICE'
  | 'AUTO_RULE';

export type PagarMonthCalculationMode =
  | 'CALENDAR_MONTH'       // Divide by actual days in month (28/29/30/31)
  | 'FIXED_30_DAYS'        // Divide by 30 every month
  | 'EXCLUDE_WEEKLY_OFFS'; // Divide by working days excluding weekly offs

export type PagarSalaryBasis =
  | 'MONTHLY'
  | 'DAILY'
  | 'HOURLY'
  | 'WORK_BASIS'; // Per extra lecture, lab session, or output unit

export type PagarLateFineMode =
  | 'FIXED_PER_INSTANCE'
  | 'PER_MINUTE'
  | 'SLAB_N_LATES_HALF_DAY';

export type PagarLeaveType = 'CL' | 'SL' | 'PL' | 'UL' | 'COMP_OFF';

export type PagarDisbursementMode = 'BANK_TRANSFER' | 'UPI' | 'CASH' | 'CHEQUE';

export interface PagarShiftConfig {
  id: string;
  name: string;
  shiftType: PagarShiftType;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  targetMinutes: number; // Required daily minutes (especially for FLEXI shifts)
  graceMinutes: number;
  breakMinutes?: number;
  isBreakPaid?: boolean;
  halfDayThresholdMinutes: number;
  absentThresholdMinutes: number;
  weeklyOffDays: number[]; // 0=Sunday, 6=Saturday
  alternateSaturdayOff?: boolean;
  applicableCategories: StaffCategoryGroup[];
}

export interface PagarRosterSwapRequest {
  id: string;
  date: string;
  staffId: string;
  staffName: string;
  currentShiftId: string;
  requestedShiftId: string;
  swapWithStaffId?: string;
  swapWithStaffName?: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedBy?: string;
  createdAt: string;
}

export interface PagarBiometricDeviceItem {
  id: string;
  deviceCode: string;
  vendorAdapter: 'ESSL_BIOTIME' | 'ZKTECO_PUSH' | 'PAGARBOOK_LENS' | 'PAGARBOOK_ID' | 'GENERIC_WEBHOOK';
  locationName: string;
  healthStatus: 'ONLINE' | 'DEGRADED' | 'OFFLINE';
  lastSyncAt: string;
  totalSynced: number;
  duplicatesSkipped: number;
}

export interface PagarAttendanceAutomationRules {
  enableLateFine: boolean;
  lateFineMode: PagarLateFineMode;
  lateFinePerInstance: number;
  lateFinePerMinute: number;
  latesPerHalfDaySlab: number;
  enableEarlyExitFine: boolean;
  earlyExitFinePerInstance: number;
  enableOvertime: boolean;
  overtimeThresholdMinutes: number;
  overtimeMultiplier: number;
  weeklyOffHolidayOtMultiplier: number;
  requireOtApproval: boolean;
  geofenceRadiusMeters: number;
  campusLat: number;
  campusLng: number;
  campusName: string;
  selfieVerificationRequired: boolean;
}

export interface PagarStaffAttendanceRecord {
  id: string;
  tenantId: string;
  staffId: string;
  employeeCode: string;
  staffName: string;
  date: string; // YYYY-MM-DD
  shiftId: string;
  status: PagarStaffAttendanceStatus;
  mode: PagarAttendanceCaptureMode;
  punchInTime?: string;  // HH:mm
  punchOutTime?: string; // HH:mm
  workedMinutes: number;
  lateMinutes: number;
  earlyExitMinutes: number;
  overtimeMinutes: number;
  overtimeApproved: boolean;
  fineAmount: number;
  lat?: number;
  lng?: number;
  distanceMeters?: number;
  withinGeofence?: boolean;
  selfieVerified?: boolean;
  selfieConfidencePct?: number;
  deviceId?: string;
  notes?: string;
  updatedAt: string;
}

export interface PagarWorkBasisEntry {
  id: string;
  staffId: string;
  date: string; // YYYY-MM-DD
  monthYear: string; // YYYY-MM
  unitLabel: string; // e.g., "Extra Period", "Lab Supervision", "Invigilation"
  units: number;
  ratePerUnit: number;
  totalAmount: number;
  approved: boolean;
  remarks?: string;
}

export interface PagarStaffLeaveRequest {
  id: string;
  staffId: string;
  staffName: string;
  department: string;
  leaveType: PagarLeaveType;
  fromDate: string; // YYYY-MM-DD
  toDate: string;
  isHalfDay?: boolean;
  halfDaySlot?: 'FIRST_HALF' | 'SECOND_HALF';
  daysCount: number;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface PagarLeaveLedgerRecord {
  id: string;
  staffId: string;
  staffName: string;
  leaveType: PagarLeaveType;
  txType: 'ACCRUAL' | 'USAGE' | 'CANCELLATION_REVERSAL' | 'CARRY_FORWARD' | 'EXPIRY';
  deltaDays: number;
  balanceAfter: number;
  notes: string;
  createdAt: string;
}

export interface PagarStaffCompensationConfig {
  staffId: string;
  salaryBasis: PagarSalaryBasis;
  dailyRate: number;
  hourlyRate: number;
  workUnitLabel: string;
  workUnitRate: number;
  paymentMode: PagarDisbursementMode;
  upiId?: string;
  customBonusDefault?: number;
}

export interface PagarStaffAdvanceLoan {
  id: string;
  staffId: string;
  staffName: string;
  issuedDate: string;
  principalAmount: number;
  monthlyEmi: number;
  recoveredAmount: number;
  outstandingAmount: number;
  reason: string;
  status: 'ACTIVE' | 'SETTLED';
}

export interface PagarPayrollLine {
  staffId: string;
  employeeCode: string;
  staffName: string;
  department: string;
  designation: string;
  staffCategory: StaffCategoryGroup;
  salaryBasis: PagarSalaryBasis;
  monthMode: PagarMonthCalculationMode;
  monthDenominator: number;
  presentDays: number;
  halfDays: number;
  paidLeaveDays: number;
  unpaidLeaveDays: number;
  absentDays: number;
  weeklyOffDays: number;
  holidayDays: number;
  payableDays: number;
  workedHours: number;
  approvedOtHours: number;
  lateCount: number;
  workUnitsCount: number;
  baseSalaryMonthly: number;
  earnedBasePay: number;
  allowancesTotal: number;
  basicEarned: number;
  hraEarned: number;
  daEarned: number;
  otherAllowancesEarned: number;
  overtimePay: number;
  workBasisPay: number;
  bonusPay: number;
  grossEarnings: number;
  lopDeduction: number;
  lateEarlyFine: number;
  slabLatePenalty: number;
  epfDeduction: number;
  esiDeduction: number;
  ptDeduction: number;
  tdsDeduction: number;
  advanceRecovery: number;
  totalDeductions: number;
  netPay: number;
  paymentMode: PagarDisbursementMode;
  disbursementStatus: 'PENDING' | 'PAID';
  payslipNo: string;
  paidAt?: string;
  transactionRef?: string;
  notificationSent?: boolean;
}

export type PagarPayrollRunStage =
  | 'DRAFT'
  | 'VALIDATED'
  | 'HR_REVIEW'
  | 'FINANCE_APPROVED'
  | 'FINALIZED'
  | 'LOCKED'
  | 'DISBURSED'
  | 'REVERSED';

export interface PagarAttendanceRegularization {
  id: string;
  staffId: string;
  staffName: string;
  department: string;
  date: string;
  requestType: 'MISSED_PUNCH' | 'WRONG_STATUS' | 'LATE_WAIVER' | 'SHIFT_CHANGE';
  requestedInTime?: string;
  requestedOutTime?: string;
  requestedStatus?: PagarStaffAttendanceStatus;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedBy?: string;
  reviewedAt?: string;
  auditBeforeSnapshot?: { status?: string; punchInTime?: string; punchOutTime?: string; fineAmount?: number } | null;
  auditAfterSnapshot?: { status?: string; punchInTime?: string; punchOutTime?: string; fineAmount?: number } | null;
  createdAt: string;
}

export interface PagarReimbursementClaim {
  id: string;
  staffId: string;
  staffName: string;
  category: 'TRAVEL' | 'FOOD' | 'TRANSPORT' | 'MEDICAL' | 'ACADEMIC' | 'OTHER';
  expenseDate: string;
  amount: number;
  description: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'PAID';
  reviewedBy?: string;
  createdAt: string;
}

export interface PagarPayrollCycleRun {
  id: string;
  tenantScope: string;
  monthYear: string; // YYYY-MM
  monthMode: PagarMonthCalculationMode;
  status: PagarPayrollRunStage;
  lines: PagarPayrollLine[];
  totalGross: number;
  totalDeductions: number;
  totalNetPay: number;
  generatedAt: string;
  lockedAt?: string;
  disbursedAt?: string;
  reversedAt?: string;
  reversalReason?: string;
  approvalHistory?: Array<{
    stage: PagarPayrollRunStage;
    actor: string;
    actedAt: string;
    notes?: string;
  }>;
  notes?: string;
}

export interface PagarDispatchNotificationLog {
  id: string;
  monthYear: string;
  staffId: string;
  staffName: string;
  channel: 'WHATSAPP' | 'SMS' | 'EMAIL';
  recipient: string;
  messagePreview: string;
  sentAt: string;
}

// ============================================================================
// STUDENT-SIDE ATTENDANCE TYPES
// ============================================================================

export type StudentAttendanceCode = 'P' | 'A' | 'L' | 'E' | 'HD';

export interface PagarStudentDirectoryItem {
  id: string;
  industryScope: PagarIndustryScope;
  rollNo: string;
  name: string;
  cohort: string; // e.g., "Grade 10 - Section A" or "Batch 2026-A (Science)"
  streamOrGrade: string;
  parentName: string;
  parentPhone: string;
  isHosteller: boolean;
  movementStatus?: 'INSIDE_CAMPUS' | 'OUTSIDE_CAMPUS' | 'ON_LEAVE' | 'RETURNED';
}

export interface PagarStudentAttendanceEntry {
  id: string;
  studentId: string;
  rollNo: string;
  studentName: string;
  cohort: string;
  date: string; // YYYY-MM-DD
  period: string; // e.g., "Daily Roll", "Period 1 (Math)"
  subject: string;
  status: StudentAttendanceCode;
  markedBy: string;
  mode: 'DAILY' | 'PERIOD_WISE' | 'HOSTEL_SYNC';
  remarks?: string;
  isLocked: boolean;
  updatedAt: string;
}

export interface PagarStudentLeaveApplication {
  id: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  cohort: string;
  submittedByRole: 'STUDENT' | 'PARENT';
  submittedByName: string;
  fromDate: string;
  toDate: string;
  leaveType: 'MEDICAL' | 'FAMILY_EVENT' | 'COMPETITION' | 'CASUAL';
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface StudentAttendanceSubjectSummary {
  subject: string;
  totalSessions: number;
  present: number;
  late: number;
  halfDay: number;
  excused: number;
  absent: number;
  attendancePct: number;
}

export interface StudentAttendanceOverallSummary {
  totalSessions: number;
  presentCount: number;
  lateCount: number;
  halfDayCount: number;
  excusedCount: number;
  absentCount: number;
  attendancePct: number;
  isShortAttendance: boolean; // < 75%
  subjectBreakdown: StudentAttendanceSubjectSummary[];
}

// ============================================================================
// DETERMINISTIC TIME, GEO-FENCE, PUNCH, PAYROLL & STUDENT CALCULATIONS
// ============================================================================

export function parsePagarTimeToMinutes(hhmm: string): number {
  const parts = hhmm.trim().split(':');
  if (parts.length !== 2) return 0;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return Math.max(0, Math.min(23, h)) * 60 + Math.max(0, Math.min(59, m));
}

export function getDaysInMonth(monthYear: string): number {
  const [yStr, mStr] = monthYear.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) {
    return 30;
  }
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function countWeeklyOffsInMonth(
  monthYear: string,
  weeklyOffDays: number[],
  alternateSaturdayOff = false
): number {
  const days = getDaysInMonth(monthYear);
  const [yStr, mStr] = monthYear.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  let count = 0;
  let satIndex = 0;
  for (let d = 1; d <= days; d += 1) {
    const dow = new Date(Date.UTC(year, month - 1, d)).getUTCDay();
    if (dow === 6) satIndex += 1;
    const isAltSat = alternateSaturdayOff && dow === 6 && (satIndex === 2 || satIndex === 4);
    if (weeklyOffDays.includes(dow) || isAltSat) {
      count += 1;
    }
  }
  return count;
}

export function calculateDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function evaluateStaffPunch(params: {
  shift: PagarShiftConfig;
  rules: PagarAttendanceAutomationRules;
  punchInTime: string;
  punchOutTime?: string;
  isWeeklyOff?: boolean;
  isHoliday?: boolean;
}): {
  status: PagarStaffAttendanceStatus;
  workedMinutes: number;
  lateMinutes: number;
  earlyExitMinutes: number;
  overtimeMinutes: number;
  fineAmount: number;
} {
  const { shift, rules, punchInTime, punchOutTime, isWeeklyOff, isHoliday } = params;
  let inMin = parsePagarTimeToMinutes(punchInTime);
  const startMin = parsePagarTimeToMinutes(shift.startTime);
  let endMin = parsePagarTimeToMinutes(shift.endTime);
  if (endMin <= startMin) {
    endMin += 24 * 60; // Overnight warden/hostel shift
    // Unwrap post-midnight punch-in (e.g., 00:10 on a 21:00-06:00 shift)
    if (inMin < startMin - 360) {
      inMin += 24 * 60;
    }
  }

  let outMin = punchOutTime ? parsePagarTimeToMinutes(punchOutTime) : endMin;
  if (outMin < inMin) {
    outMin += 24 * 60;
  }

  const rawSpan = Math.max(0, outMin - inMin);
  const unpaidBreak =
    shift.breakMinutes && shift.isBreakPaid === false && rawSpan > shift.breakMinutes + 60
      ? shift.breakMinutes
      : 0;
  const workedMinutes = Math.max(0, rawSpan - unpaidBreak);
  const requiredMinutes =
    shift.shiftType === 'FLEXI' ? shift.targetMinutes : Math.max(60, endMin - startMin);

  let lateMinutes = 0;
  let earlyExitMinutes = 0;

  if (shift.shiftType === 'PRECISE' && !isWeeklyOff && !isHoliday) {
    const rawLate = inMin - startMin;
    if (rawLate > shift.graceMinutes) {
      lateMinutes = rawLate - shift.graceMinutes;
    }
    if (outMin < endMin) {
      earlyExitMinutes = endMin - outMin;
    }
  } else if (shift.shiftType === 'FLEXI' && !isWeeklyOff && !isHoliday) {
    if (workedMinutes < requiredMinutes) {
      earlyExitMinutes = requiredMinutes - workedMinutes;
    }
  }

  let overtimeMinutes = 0;
  if (rules.enableOvertime) {
    if (isWeeklyOff || isHoliday) {
      overtimeMinutes = workedMinutes;
    } else if (workedMinutes > requiredMinutes + rules.overtimeThresholdMinutes) {
      overtimeMinutes = workedMinutes - requiredMinutes;
    }
  }

  let status: PagarStaffAttendanceStatus = 'P';
  if (workedMinutes < shift.absentThresholdMinutes) {
    status = 'A';
  } else if (workedMinutes < shift.halfDayThresholdMinutes) {
    status = 'HD';
  } else if (lateMinutes > 0) {
    status = 'L';
  }

  let fineMinor = 0;
  if (rules.enableLateFine && lateMinutes > 0) {
    if (rules.lateFineMode === 'FIXED_PER_INSTANCE') {
      fineMinor += toMinorUnits(rules.lateFinePerInstance);
    } else if (rules.lateFineMode === 'PER_MINUTE') {
      fineMinor += toMinorUnits(lateMinutes * rules.lateFinePerMinute);
    }
  }
  if (rules.enableEarlyExitFine && earlyExitMinutes >= 30) {
    fineMinor += toMinorUnits(rules.earlyExitFinePerInstance);
  }

  return {
    status,
    workedMinutes,
    lateMinutes,
    earlyExitMinutes,
    overtimeMinutes,
    fineAmount: fromMinorUnits(fineMinor),
  };
}

export function getStaffDayWeight(status: PagarStaffAttendanceStatus): number {
  switch (status) {
    case 'P':
    case 'PL':
    case 'L':
    case 'WO':
    case 'H':
      return 1;
    case 'HD':
      return 0.5;
    case 'A':
    case 'UL':
    default:
      return 0;
  }
}

export function calculateMonthDenominator(params: {
  monthYear: string;
  monthMode: PagarMonthCalculationMode;
  weeklyOffDays: number[];
  alternateSaturdayOff?: boolean;
}): { denominator: number; totalDays: number; weeklyOffCount: number } {
  const totalDays = getDaysInMonth(params.monthYear);
  const weeklyOffCount = countWeeklyOffsInMonth(
    params.monthYear,
    params.weeklyOffDays,
    params.alternateSaturdayOff
  );
  if (params.monthMode === 'FIXED_30_DAYS') {
    return { denominator: 30, totalDays, weeklyOffCount };
  }
  if (params.monthMode === 'EXCLUDE_WEEKLY_OFFS') {
    return { denominator: Math.max(1, totalDays - weeklyOffCount), totalDays, weeklyOffCount };
  }
  return { denominator: totalDays, totalDays, weeklyOffCount };
}

export function calculatePagarBookPayrollLine(params: {
  staffId: string;
  employeeCode: string;
  staffName: string;
  department: string;
  designation: string;
  staffCategory: StaffCategoryGroup;
  monthYear: string;
  monthMode: PagarMonthCalculationMode;
  weeklyOffDays: number[];
  alternateSaturdayOff?: boolean;
  salaryBasis: PagarSalaryBasis;
  basicPay: number;
  hra: number;
  da: number;
  teachingAllowance: number;
  hostelDutyAllowance: number;
  nightDutyAllowance: number;
  transportAllowance: number;
  otherEarnings: number;
  dailyRate: number;
  hourlyRate: number;
  workUnitRate: number;
  epfEmployeePct: number;
  esiEmployeePct: number;
  professionalTax: number;
  tdsMonthly: number;
  paymentMode: PagarDisbursementMode;
  records: PagarStaffAttendanceRecord[];
  rules: PagarAttendanceAutomationRules;
  workUnitsCount: number;
  bonusPay: number;
  activeAdvanceOutstanding: number;
  activeAdvanceMonthlyEmi: number;
  payslipNo: string;
}): PagarPayrollLine {
  const { denominator } = calculateMonthDenominator({
    monthYear: params.monthYear,
    monthMode: params.monthMode,
    weeklyOffDays: params.weeklyOffDays,
    alternateSaturdayOff: params.alternateSaturdayOff,
  });

  let presentDays = 0;
  let halfDays = 0;
  let paidLeaveDays = 0;
  let unpaidLeaveDays = 0;
  let absentDays = 0;
  let weeklyOffDays = 0;
  let holidayDays = 0;
  let lateCount = 0;
  let workedMinutesSum = 0;
  let approvedRegularOtMinutes = 0;
  let approvedHolidayWoOtMinutes = 0;
  let instanceLateEarlyFineMinor = 0;

  for (const rec of params.records) {
    if (!rec.date.startsWith(params.monthYear)) continue;
    workedMinutesSum += rec.workedMinutes;
    if (rec.lateMinutes > 0 || rec.status === 'L') lateCount += 1;
    if (rec.overtimeMinutes > 0 && (rec.overtimeApproved || !params.rules.requireOtApproval)) {
      if (rec.status === 'WO' || rec.status === 'H') {
        approvedHolidayWoOtMinutes += rec.overtimeMinutes;
      } else {
        approvedRegularOtMinutes += rec.overtimeMinutes;
      }
    }
    // Avoid double-deducting stored per-instance fine when SLAB_N_LATES_HALF_DAY is active
    if (!(params.rules.enableLateFine && params.rules.lateFineMode === 'SLAB_N_LATES_HALF_DAY')) {
      instanceLateEarlyFineMinor += toMinorUnits(rec.fineAmount || 0);
    }

    switch (rec.status) {
      case 'P':
      case 'L':
        presentDays += 1;
        break;
      case 'HD':
        halfDays += 1;
        break;
      case 'PL':
        paidLeaveDays += 1;
        break;
      case 'UL':
        unpaidLeaveDays += 1;
        break;
      case 'A':
        absentDays += 1;
        break;
      case 'WO':
        weeklyOffDays += 1;
        break;
      case 'H':
        holidayDays += 1;
        break;
    }
  }

  let payableDays =
    presentDays + halfDays * 0.5 + paidLeaveDays + holidayDays +
    (params.monthMode === 'EXCLUDE_WEEKLY_OFFS' ? 0 : weeklyOffDays);

  if (params.monthMode === 'FIXED_30_DAYS') {
    payableDays = Math.min(30, payableDays);
  } else {
    payableDays = Math.min(denominator, payableDays);
  }

  const fixedAllowancesMonthly =
    params.hra +
    params.da +
    params.teachingAllowance +
    params.hostelDutyAllowance +
    params.nightDutyAllowance +
    params.transportAllowance +
    params.otherEarnings;

  const baseSalaryMonthly = roundMoney(params.basicPay + fixedAllowancesMonthly);
  const payRatio = denominator > 0 ? Math.max(0, Math.min(1, payableDays / denominator)) : 0;

  const totalApprovedOtMinutes = approvedRegularOtMinutes + approvedHolidayWoOtMinutes;
  const workedHours = roundMoney(workedMinutesSum / 60);
  const regularHoursForHourly = roundMoney(Math.max(0, workedMinutesSum - totalApprovedOtMinutes) / 60);
  const approvedRegularOtHours = roundMoney(approvedRegularOtMinutes / 60);
  const approvedHolidayWoOtHours = roundMoney(approvedHolidayWoOtMinutes / 60);
  const approvedOtHours = roundMoney(totalApprovedOtMinutes / 60);

  let basicEarnedMinor = 0;
  let hraEarnedMinor = 0;
  let daEarnedMinor = 0;
  let otherAllowEarnedMinor = 0;
  let earnedBasePayMinor = 0;
  let lopDeductionMinor = 0;

  if (params.salaryBasis === 'MONTHLY') {
    basicEarnedMinor = Math.round(toMinorUnits(params.basicPay) * payRatio);
    hraEarnedMinor = Math.round(toMinorUnits(params.hra) * payRatio);
    daEarnedMinor = Math.round(toMinorUnits(params.da) * payRatio);
    otherAllowEarnedMinor = Math.round(
      toMinorUnits(
        params.teachingAllowance +
          params.hostelDutyAllowance +
          params.nightDutyAllowance +
          params.transportAllowance +
          params.otherEarnings
      ) * payRatio
    );
    earnedBasePayMinor = basicEarnedMinor;
    const fullMonthlyMinor = toMinorUnits(baseSalaryMonthly);
    const totalEarnedFixedMinor =
      basicEarnedMinor + hraEarnedMinor + daEarnedMinor + otherAllowEarnedMinor;
    lopDeductionMinor = Math.max(0, fullMonthlyMinor - totalEarnedFixedMinor);
  } else if (params.salaryBasis === 'DAILY') {
    const paidDailyUnits = presentDays + halfDays * 0.5 + paidLeaveDays;
    earnedBasePayMinor = Math.round(toMinorUnits(params.dailyRate) * paidDailyUnits);
    basicEarnedMinor = earnedBasePayMinor;
    otherAllowEarnedMinor = Math.round(
      toMinorUnits(params.hostelDutyAllowance + params.nightDutyAllowance + params.transportAllowance)
    );
  } else if (params.salaryBasis === 'HOURLY') {
    // Pay regular hours at base hourly rate; overtime hours are paid separately via overtimePayMinor
    earnedBasePayMinor = Math.round(toMinorUnits(params.hourlyRate) * regularHoursForHourly);
    basicEarnedMinor = earnedBasePayMinor;
    otherAllowEarnedMinor = Math.round(toMinorUnits(params.transportAllowance));
  } else {
    // WORK_BASIS: pay calculated by completed units/periods/tasks
    earnedBasePayMinor = Math.round(toMinorUnits(params.workUnitRate) * params.workUnitsCount);
    basicEarnedMinor = earnedBasePayMinor;
  }

  const perDayMinor =
    params.salaryBasis === 'MONTHLY'
      ? Math.round(toMinorUnits(baseSalaryMonthly) / Math.max(1, denominator))
      : params.salaryBasis === 'DAILY'
      ? toMinorUnits(params.dailyRate)
      : toMinorUnits(params.hourlyRate * 8);

  const hourlyEquivMinor =
    params.salaryBasis === 'HOURLY'
      ? toMinorUnits(params.hourlyRate)
      : Math.round(perDayMinor / 8);

  const overtimePayMinor =
    Math.round(hourlyEquivMinor * params.rules.overtimeMultiplier * approvedRegularOtHours) +
    Math.round(hourlyEquivMinor * params.rules.weeklyOffHolidayOtMultiplier * approvedHolidayWoOtHours);

  // Additional work/substitute units bonus for non-WORK_BASIS staff (or 0 if already counted in base)
  const workBasisPayMinor =
    params.salaryBasis === 'WORK_BASIS'
      ? 0
      : Math.round(toMinorUnits(params.workUnitRate) * params.workUnitsCount);

  const bonusPayMinor = toMinorUnits(params.bonusPay);
  const allowancesTotalMinor = hraEarnedMinor + daEarnedMinor + otherAllowEarnedMinor;
  const grossEarningsMinor =
    earnedBasePayMinor + allowancesTotalMinor + overtimePayMinor + workBasisPayMinor + bonusPayMinor;

  // Slab late penalty if SLAB_N_LATES_HALF_DAY
  let slabLatePenaltyMinor = 0;
  if (
    params.rules.enableLateFine &&
    params.rules.lateFineMode === 'SLAB_N_LATES_HALF_DAY' &&
    params.rules.latesPerHalfDaySlab > 0 &&
    lateCount >= params.rules.latesPerHalfDaySlab
  ) {
    const halfDayPenalties = Math.floor(lateCount / params.rules.latesPerHalfDaySlab);
    slabLatePenaltyMinor = Math.round(halfDayPenalties * 0.5 * perDayMinor);
  }

  const epfMinor = Math.round((basicEarnedMinor * params.epfEmployeePct) / 100);
  const esiMinor = Math.round((grossEarningsMinor * params.esiEmployeePct) / 100);
  const ptMinor = payableDays > 0 || workedHours > 0 ? toMinorUnits(params.professionalTax) : 0;
  const tdsMinor = payableDays > 0 || workedHours > 0 ? toMinorUnits(params.tdsMonthly) : 0;

  const statutoryAndFinesMinor =
    instanceLateEarlyFineMinor + slabLatePenaltyMinor + epfMinor + esiMinor + ptMinor + tdsMinor;
  const availableBeforeAdvanceMinor = Math.max(0, grossEarningsMinor - statutoryAndFinesMinor);
  const requestedAdvanceMinor = toMinorUnits(
    Math.min(params.activeAdvanceOutstanding, params.activeAdvanceMonthlyEmi)
  );
  const advanceRecoveryMinor = Math.min(availableBeforeAdvanceMinor, requestedAdvanceMinor);

  const totalDeductionsMinor = statutoryAndFinesMinor + advanceRecoveryMinor;
  const netPayMinor = Math.max(0, grossEarningsMinor - totalDeductionsMinor);

  return {
    staffId: params.staffId,
    employeeCode: params.employeeCode,
    staffName: params.staffName,
    department: params.department,
    designation: params.designation,
    staffCategory: params.staffCategory,
    salaryBasis: params.salaryBasis,
    monthMode: params.monthMode,
    monthDenominator: denominator,
    presentDays,
    halfDays,
    paidLeaveDays,
    unpaidLeaveDays,
    absentDays,
    weeklyOffDays,
    holidayDays,
    payableDays: roundMoney(payableDays),
    workedHours,
    approvedOtHours,
    lateCount,
    workUnitsCount: params.workUnitsCount,
    baseSalaryMonthly,
    earnedBasePay: fromMinorUnits(earnedBasePayMinor),
    allowancesTotal: fromMinorUnits(allowancesTotalMinor),
    basicEarned: fromMinorUnits(basicEarnedMinor),
    hraEarned: fromMinorUnits(hraEarnedMinor),
    daEarned: fromMinorUnits(daEarnedMinor),
    otherAllowancesEarned: fromMinorUnits(otherAllowEarnedMinor),
    overtimePay: fromMinorUnits(overtimePayMinor),
    workBasisPay: fromMinorUnits(workBasisPayMinor),
    bonusPay: fromMinorUnits(bonusPayMinor),
    grossEarnings: fromMinorUnits(grossEarningsMinor),
    lopDeduction: fromMinorUnits(lopDeductionMinor),
    lateEarlyFine: fromMinorUnits(instanceLateEarlyFineMinor),
    slabLatePenalty: fromMinorUnits(slabLatePenaltyMinor),
    epfDeduction: fromMinorUnits(epfMinor),
    esiDeduction: fromMinorUnits(esiMinor),
    ptDeduction: fromMinorUnits(ptMinor),
    tdsDeduction: fromMinorUnits(tdsMinor),
    advanceRecovery: fromMinorUnits(advanceRecoveryMinor),
    totalDeductions: fromMinorUnits(totalDeductionsMinor),
    netPay: fromMinorUnits(netPayMinor),
    paymentMode: params.paymentMode,
    disbursementStatus: 'PENDING',
    payslipNo: params.payslipNo,
  };
}

export function calculateStudentAttendanceSummary(
  entries: PagarStudentAttendanceEntry[]
): StudentAttendanceOverallSummary {
  const totalSessions = entries.length;
  let presentCount = 0;
  let lateCount = 0;
  let halfDayCount = 0;
  let excusedCount = 0;
  let absentCount = 0;

  const bySubject = new Map<
    string,
    {
      total: number;
      present: number;
      late: number;
      halfDay: number;
      excused: number;
      absent: number;
    }
  >();

  for (const e of entries) {
    const subj = e.subject || 'General Roll';
    const curr = bySubject.get(subj) || {
      total: 0,
      present: 0,
      late: 0,
      halfDay: 0,
      excused: 0,
      absent: 0,
    };
    curr.total += 1;

    switch (e.status) {
      case 'P':
        presentCount += 1;
        curr.present += 1;
        break;
      case 'L':
        lateCount += 1;
        curr.late += 1;
        break;
      case 'HD':
        halfDayCount += 1;
        curr.halfDay += 1;
        break;
      case 'E':
        excusedCount += 1;
        curr.excused += 1;
        break;
      case 'A':
        absentCount += 1;
        curr.absent += 1;
        break;
    }
    bySubject.set(subj, curr);
  }

  const effectivePresent = presentCount + lateCount + excusedCount + halfDayCount * 0.5;
  const attendancePct =
    totalSessions > 0 ? Math.round((effectivePresent / totalSessions) * 1000) / 10 : 100;

  const subjectBreakdown: StudentAttendanceSubjectSummary[] = Array.from(bySubject.entries()).map(
    ([subject, stats]) => {
      const subjEff = stats.present + stats.late + stats.excused + stats.halfDay * 0.5;
      return {
        subject,
        totalSessions: stats.total,
        present: stats.present,
        late: stats.late,
        halfDay: stats.halfDay,
        excused: stats.excused,
        absent: stats.absent,
        attendancePct: stats.total > 0 ? Math.round((subjEff / stats.total) * 1000) / 10 : 100,
      };
    }
  );

  return {
    totalSessions,
    presentCount,
    lateCount,
    halfDayCount,
    excusedCount,
    absentCount,
    attendancePct,
    isShortAttendance: totalSessions > 0 && attendancePct < 75,
    subjectBreakdown,
  };
}

// ============================================================================
// ENTERPRISE HRMS EXTENSIONS: STATUTORY COMPLIANCE, F&F EXIT, POLICIES & SPECIALIZATION
// ============================================================================

export interface PagarPtSlab {
  minGross: number;
  maxGross: number;
  monthlyTax: number;
}

export interface PagarStatutoryComplianceConfig {
  effectiveFrom: string; // YYYY-MM-DD
  epfEnabled: boolean;
  epfEmployeePct: number;
  epfEmployerPct: number;
  epfWageCeiling: number;
  esiEnabled: boolean;
  esiEmployeePct: number;
  esiEmployerPct: number;
  esiGrossCeiling: number;
  ptState: string;
  ptSlabs: PagarPtSlab[];
  lwfEnabled: boolean;
  lwfMonthlyEmployee: number;
  lwfMonthlyEmployer: number;
  gratuityYearsEligibility: number;
  gratuityFormulaFactor: number; // default 15/26
}

export interface PagarStatutoryBreakup {
  epfEmployee: number;
  epfEmployer: number;
  esiEmployee: number;
  esiEmployer: number;
  professionalTax: number;
  lwfEmployee: number;
  lwfEmployer: number;
}

export interface PagarLeavePolicyRule {
  leaveType: PagarLeaveType;
  annualQuota: number;
  monthlyAccrualRate: number;
  maxCarryForward: number;
  encashableOnExit: boolean;
  allowHalfDay: boolean;
  allowNegativeBalance: boolean;
}

export interface PagarOnboardingRecord {
  id: string;
  staffId: string;
  staffName: string;
  department: string;
  joiningDate: string;
  checklist: Array<{ key: string; label: string; completed: boolean }>;
  appointmentLetterIssued: boolean;
  bankVerified: boolean;
  overallStatus: 'IN_PROGRESS' | 'COMPLETED';
}

export interface PagarSalaryRevisionRecord {
  id: string;
  staffId: string;
  staffName: string;
  effectiveFromDate: string;
  oldBasicPay: number;
  oldHra: number;
  oldDa: number;
  newBasicPay: number;
  newHra: number;
  newDa: number;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedBy?: string;
  createdAt: string;
}

export interface PagarExitSettlementRecord {
  id: string;
  staffId: string;
  staffName: string;
  department: string;
  resignationDate: string;
  lastWorkingDate: string;
  noticePeriodDays: number;
  completedServiceYears: number;
  remainingWorkingDays: number;
  encashablePlDays: number;
  remainingSalaryPayable: number;
  leaveEncashmentAmount: number;
  gratuityAmount: number;
  loanRecoveryDeducted: number;
  netFinalSettlement: number;
  managerApproved: boolean;
  hrApproved: boolean;
  assetCleared: boolean;
  status: 'INITIATED' | 'SETTLED' | 'CANCELLED';
  relievingLetterRef?: string;
  reason: string;
}

export interface PagarTeacherSubstitutionEntry {
  id: string;
  date: string;
  monthYear: string;
  absentTeacherId: string;
  absentTeacherName: string;
  substituteTeacherId: string;
  substituteTeacherName: string;
  cohort: string;
  subject: string;
  period: string;
  allowanceAmount: number;
  approved: boolean;
}

export interface PagarWardenDutyHandover {
  id: string;
  date: string;
  buildingName: string;
  shiftLabel: string;
  outgoingWardenId: string;
  outgoingWardenName: string;
  incomingWardenId: string;
  incomingWardenName: string;
  headcountPresent: number;
  headcountOnLeave: number;
  emergencyNotes: string;
  acknowledged: boolean;
}

export function calculateStatutoryCompliance(params: {
  earnedBasic: number;
  grossEarnings: number;
  config: PagarStatutoryComplianceConfig;
}): PagarStatutoryBreakup {
  const { earnedBasic, grossEarnings, config } = params;
  const epfEligibleWage = Math.min(earnedBasic, config.epfWageCeiling);
  const epfEmployee =
    config.epfEnabled && earnedBasic > 0
      ? fromMinorUnits(Math.round((toMinorUnits(epfEligibleWage) * config.epfEmployeePct) / 100))
      : 0;
  const epfEmployer =
    config.epfEnabled && earnedBasic > 0
      ? fromMinorUnits(Math.round((toMinorUnits(epfEligibleWage) * config.epfEmployerPct) / 100))
      : 0;

  const esiEligible = config.esiEnabled && grossEarnings > 0 && grossEarnings <= config.esiGrossCeiling;
  const esiEmployee = esiEligible
    ? fromMinorUnits(Math.round((toMinorUnits(grossEarnings) * config.esiEmployeePct) / 100))
    : 0;
  const esiEmployer = esiEligible
    ? fromMinorUnits(Math.round((toMinorUnits(grossEarnings) * config.esiEmployerPct) / 100))
    : 0;

  let professionalTax = 0;
  if (grossEarnings > 0) {
    const matchedSlab = config.ptSlabs.find(
      (s) => grossEarnings >= s.minGross && grossEarnings <= s.maxGross
    );
    if (matchedSlab) professionalTax = roundMoney(matchedSlab.monthlyTax);
  }

  const lwfEmployee = config.lwfEnabled && grossEarnings > 0 ? roundMoney(config.lwfMonthlyEmployee) : 0;
  const lwfEmployer = config.lwfEnabled && grossEarnings > 0 ? roundMoney(config.lwfMonthlyEmployer) : 0;

  return {
    epfEmployee,
    epfEmployer,
    esiEmployee,
    esiEmployer,
    professionalTax,
    lwfEmployee,
    lwfEmployer,
  };
}

export function detectShiftOverlap(
  a: Pick<PagarShiftConfig, 'startTime' | 'endTime'>,
  b: Pick<PagarShiftConfig, 'startTime' | 'endTime'>
): boolean {
  const normalize = (s: Pick<PagarShiftConfig, 'startTime' | 'endTime'>): [number, number] => {
    const st = parsePagarTimeToMinutes(s.startTime);
    let en = parsePagarTimeToMinutes(s.endTime);
    if (en <= st) en += 1440;
    return [st, en];
  };
  const [a1, a2] = normalize(a);
  const [b1, b2] = normalize(b);
  return Math.max(a1, b1) < Math.min(a2, b2);
}

export function calculateFullAndFinalSettlement(params: {
  monthlyGross: number;
  lastDrawnBasicPlusDa: number;
  remainingWorkingDays: number;
  encashablePlDays: number;
  completedServiceYears: number;
  outstandingLoanAmount: number;
  config: PagarStatutoryComplianceConfig;
}): {
  remainingSalaryPayable: number;
  leaveEncashmentAmount: number;
  gratuityAmount: number;
  loanRecoveryDeducted: number;
  netFinalSettlement: number;
} {
  const dailyGrossMinor = Math.round(toMinorUnits(params.monthlyGross) / 30);
  const dailyBasicDaMinor = Math.round(toMinorUnits(params.lastDrawnBasicPlusDa) / 26);

  const remainingSalaryMinor = Math.round(dailyGrossMinor * Math.max(0, params.remainingWorkingDays));
  const leaveEncashmentMinor = Math.round(dailyBasicDaMinor * Math.max(0, params.encashablePlDays));
  const gratuityMinor =
    params.completedServiceYears >= params.config.gratuityYearsEligibility
      ? Math.round(
          toMinorUnits(params.lastDrawnBasicPlusDa) *
            params.config.gratuityFormulaFactor *
            Math.floor(params.completedServiceYears)
        )
      : 0;

  const grossPayableMinor = remainingSalaryMinor + leaveEncashmentMinor + gratuityMinor;
  const loanRecoveryMinor = Math.min(grossPayableMinor, toMinorUnits(Math.max(0, params.outstandingLoanAmount)));
  const netMinor = Math.max(0, grossPayableMinor - loanRecoveryMinor);

  return {
    remainingSalaryPayable: fromMinorUnits(remainingSalaryMinor),
    leaveEncashmentAmount: fromMinorUnits(leaveEncashmentMinor),
    gratuityAmount: fromMinorUnits(gratuityMinor),
    loanRecoveryDeducted: fromMinorUnits(loanRecoveryMinor),
    netFinalSettlement: fromMinorUnits(netMinor),
  };
}
