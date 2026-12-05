import assert from 'node:assert/strict';
import {
  calculateDistanceMeters,
  calculateFullAndFinalSettlement,
  calculateMonthDenominator,
  calculatePagarBookPayrollLine,
  calculateStatutoryCompliance,
  calculateStudentAttendanceSummary,
  detectShiftOverlap,
  evaluateStaffPunch,
  getDaysInMonth,
} from '../../../packages/shared/dist/index.js';

// 1. Month Denominators
assert.equal(getDaysInMonth('2026-11'), 30, 'November should have 30 days');
assert.equal(getDaysInMonth('2026-12'), 31, 'December should have 31 days');
assert.equal(getDaysInMonth('2026-02'), 28, 'Feb 2026 should have 28 days');

const calNov = calculateMonthDenominator({ monthYear: '2026-11', monthMode: 'CALENDAR_MONTH', weeklyOffDays: [0] });
assert.equal(calNov.denominator, 30);

const fixed30 = calculateMonthDenominator({ monthYear: '2026-12', monthMode: 'FIXED_30_DAYS', weeklyOffDays: [0] });
assert.equal(fixed30.denominator, 30);

const exclWoNov = calculateMonthDenominator({ monthYear: '2026-11', monthMode: 'EXCLUDE_WEEKLY_OFFS', weeklyOffDays: [0] });
assert.equal(exclWoNov.weeklyOffCount, 5, 'Nov 2026 has 5 Sundays');
assert.equal(exclWoNov.denominator, 25);

// 2. Geo-fence distance calculation
const distZero = calculateDistanceMeters(18.5204, 73.8567, 18.5204, 73.8567);
assert.equal(distZero, 0);
const distFar = calculateDistanceMeters(18.5204, 73.8567, 18.5704, 73.9067);
assert.ok(distFar > 5000, 'Expected >5km outside campus radius');

// 3. Punch evaluation (Precise vs Flexi + Overtime + Grace Period)
const preciseShift = {
  id: 's1',
  name: 'Morning',
  shiftType: 'PRECISE',
  startTime: '08:30',
  endTime: '16:00',
  targetMinutes: 450,
  graceMinutes: 15,
  halfDayThresholdMinutes: 240,
  absentThresholdMinutes: 120,
  weeklyOffDays: [0],
  applicableCategories: ['TEACHING_FACULTY'],
};

const rules = {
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
  campusName: 'Campus',
  selfieVerificationRequired: true,
};

const onTimeWithOt = evaluateStaffPunch({
  shift: preciseShift,
  rules,
  punchInTime: '08:40', // within 15m grace
  punchOutTime: '17:30', // +90m past 16:00 (> 30m OT threshold)
});
assert.equal(onTimeWithOt.status, 'P');
assert.equal(onTimeWithOt.lateMinutes, 0);
assert.equal(onTimeWithOt.fineAmount, 0);
assert.equal(onTimeWithOt.overtimeMinutes, 80);

const latePunch = evaluateStaffPunch({
  shift: preciseShift,
  rules,
  punchInTime: '09:05', // 35m after 08:30 -> 20m past grace
  punchOutTime: '16:00',
});
assert.equal(latePunch.status, 'L');
assert.equal(latePunch.lateMinutes, 20);
assert.equal(latePunch.fineAmount, 150);

// 4. Payroll calculations across Monthly, Daily, Hourly, Work-Basis + Advance Recovery
const sampleMonthlyRecords = Array.from({ length: 30 }, (_, idx) => {
  const day = String(idx + 1).padStart(2, '0');
  return {
    id: `r-${day}`,
    tenantId: 'tenant-rc',
    staffId: 'stf-1',
    employeeCode: 'FAC-001',
    staffName: 'Dr. Test',
    date: `2026-11-${day}`,
    shiftId: 's1',
    status: idx === 28 ? 'A' : idx === 27 ? 'HD' : idx < 3 ? 'L' : idx % 7 === 0 ? 'WO' : 'P',
    mode: 'MANUAL',
    workedMinutes: idx === 28 ? 0 : idx === 27 ? 240 : 480,
    lateMinutes: idx < 3 ? 20 : 0,
    earlyExitMinutes: 0,
    overtimeMinutes: idx === 5 ? 120 : 0,
    overtimeApproved: idx === 5,
    fineAmount: idx < 3 ? 150 : 0,
    updatedAt: '2026-11-30T00:00:00Z',
  };
});

const monthlyLine = calculatePagarBookPayrollLine({
  staffId: 'stf-1',
  employeeCode: 'FAC-001',
  staffName: 'Dr. Test',
  department: 'Physics',
  designation: 'Professor',
  staffCategory: 'TEACHING_FACULTY',
  monthYear: '2026-11',
  monthMode: 'CALENDAR_MONTH',
  weeklyOffDays: [0],
  salaryBasis: 'MONTHLY',
  basicPay: 30000,
  hra: 0,
  da: 0,
  teachingAllowance: 0,
  hostelDutyAllowance: 0,
  nightDutyAllowance: 0,
  transportAllowance: 0,
  otherEarnings: 0,
  dailyRate: 1000,
  hourlyRate: 150,
  workUnitRate: 500,
  epfEmployeePct: 12,
  esiEmployeePct: 0,
  professionalTax: 200,
  tdsMonthly: 0,
  paymentMode: 'BANK_TRANSFER',
  records: sampleMonthlyRecords,
  rules,
  workUnitsCount: 2, // +1000
  bonusPay: 500,
  activeAdvanceOutstanding: 5000,
  activeAdvanceMonthlyEmi: 2000,
  payslipNo: 'PB-001',
});

assert.equal(monthlyLine.monthDenominator, 30);
assert.equal(monthlyLine.payableDays, 28.5, '28 full + 1 half day - 1 absent = 28.5');
assert.equal(monthlyLine.lateEarlyFine, 450, '3 late instances x 150');
assert.equal(monthlyLine.workBasisPay, 1000, '2 extra classes x 500');
assert.equal(monthlyLine.advanceRecovery, 2000, 'EMI recovery of 2000');
assert.ok(monthlyLine.overtimePay > 0, '2h approved OT should add overtimePay');
assert.equal(
  monthlyLine.netPay,
  Math.round((monthlyLine.grossEarnings - monthlyLine.totalDeductions) * 100) / 100
);

// Daily basis test
const dailyLine = calculatePagarBookPayrollLine({
  staffId: 'stf-2',
  employeeCode: 'HST-002',
  staffName: 'Warden Daily',
  department: 'Hostel',
  designation: 'Supervisor',
  staffCategory: 'HOSTEL_STAFF',
  monthYear: '2026-11',
  monthMode: 'CALENDAR_MONTH',
  weeklyOffDays: [0],
  salaryBasis: 'DAILY',
  basicPay: 0,
  hra: 0,
  da: 0,
  teachingAllowance: 0,
  hostelDutyAllowance: 0,
  nightDutyAllowance: 0,
  transportAllowance: 0,
  otherEarnings: 0,
  dailyRate: 1000,
  hourlyRate: 125,
  workUnitRate: 0,
  epfEmployeePct: 0,
  esiEmployeePct: 0,
  professionalTax: 0,
  tdsMonthly: 0,
  paymentMode: 'UPI',
  records: [
    { id: 'd1', tenantId: 't', staffId: 'stf-2', employeeCode: 'H', staffName: 'W', date: '2026-11-02', shiftId: 's1', status: 'P', mode: 'MANUAL', workedMinutes: 480, lateMinutes: 0, earlyExitMinutes: 0, overtimeMinutes: 0, overtimeApproved: false, fineAmount: 0, updatedAt: '' },
    { id: 'd2', tenantId: 't', staffId: 'stf-2', employeeCode: 'H', staffName: 'W', date: '2026-11-03', shiftId: 's1', status: 'HD', mode: 'MANUAL', workedMinutes: 240, lateMinutes: 0, earlyExitMinutes: 0, overtimeMinutes: 0, overtimeApproved: false, fineAmount: 0, updatedAt: '' },
  ],
  rules,
  workUnitsCount: 0,
  bonusPay: 0,
  activeAdvanceOutstanding: 0,
  activeAdvanceMonthlyEmi: 0,
  payslipNo: 'PB-002',
});
assert.equal(dailyLine.earnedBasePay, 1500, '1 full + 1 half day x 1000 = 1500');

// Work-basis test
const workLine = calculatePagarBookPayrollLine({
  staffId: 'stf-3',
  employeeCode: 'VIS-003',
  staffName: 'Coach',
  department: 'Sports',
  designation: 'Visiting Coach',
  staffCategory: 'TEACHING_FACULTY',
  monthYear: '2026-11',
  monthMode: 'CALENDAR_MONTH',
  weeklyOffDays: [0],
  salaryBasis: 'WORK_BASIS',
  basicPay: 0,
  hra: 0,
  da: 0,
  teachingAllowance: 0,
  hostelDutyAllowance: 0,
  nightDutyAllowance: 0,
  transportAllowance: 0,
  otherEarnings: 0,
  dailyRate: 0,
  hourlyRate: 0,
  workUnitRate: 600,
  epfEmployeePct: 0,
  esiEmployeePct: 0,
  professionalTax: 0,
  tdsMonthly: 0,
  paymentMode: 'CASH',
  records: [],
  rules,
  workUnitsCount: 10,
  bonusPay: 0,
  activeAdvanceOutstanding: 0,
  activeAdvanceMonthlyEmi: 0,
  payslipNo: 'PB-003',
});
assert.equal(workLine.earnedBasePay, 6000);
assert.equal(workLine.netPay, 6000);

// 5. Student-side Attendance Engine check
const stuSummary = calculateStudentAttendanceSummary([
  { id: '1', studentId: 'stu-x', rollNo: '1', studentName: 'A', cohort: 'G10', date: '2026-12-01', period: 'P1', subject: 'Math', status: 'P', markedBy: 'T', mode: 'PERIOD_WISE', isLocked: false, updatedAt: '' },
  { id: '2', studentId: 'stu-x', rollNo: '1', studentName: 'A', cohort: 'G10', date: '2026-12-02', period: 'P1', subject: 'Math', status: 'A', markedBy: 'T', mode: 'PERIOD_WISE', isLocked: false, updatedAt: '' },
  { id: '3', studentId: 'stu-x', rollNo: '1', studentName: 'A', cohort: 'G10', date: '2026-12-03', period: 'P1', subject: 'Physics', status: 'E', markedBy: 'T', mode: 'PERIOD_WISE', isLocked: false, updatedAt: '' },
  { id: '4', studentId: 'stu-x', rollNo: '1', studentName: 'A', cohort: 'G10', date: '2026-12-04', period: 'P1', subject: 'Physics', status: 'HD', markedBy: 'T', mode: 'PERIOD_WISE', isLocked: false, updatedAt: '' },
]);
assert.equal(stuSummary.totalSessions, 4);
assert.equal(stuSummary.attendancePct, 62.5, '(1 + 1 + 0.5)/4 = 62.5%');
assert.equal(stuSummary.isShortAttendance, true, '<75% triggers shortage alert');
assert.equal(stuSummary.subjectBreakdown.length, 2);

// 6. Bug-fix regression tests (Overnight wrap, Hourly OT no double-count, Holiday 2x OT, Slab fine isolation)
const nightShift = {
  ...preciseShift,
  id: 'shift-night',
  startTime: '21:00',
  endTime: '06:00',
  targetMinutes: 540,
  graceMinutes: 15,
};
const midnightLatePunch = evaluateStaffPunch({
  shift: nightShift,
  rules,
  punchInTime: '00:10', // 3h 10m late after 21:00, worked until 06:00 = 350m (>240m HD, <540m)
  punchOutTime: '06:00',
});
assert.equal(midnightLatePunch.workedMinutes, 350, 'Overnight post-midnight punch must unwrap cleanly');
assert.equal(midnightLatePunch.lateMinutes, 175, '21:15 grace to 00:10 = 175m late');
assert.equal(midnightLatePunch.status, 'L');

const hourlyNoDoubleCount = calculatePagarBookPayrollLine({
  staffId: 'stf-h1',
  employeeCode: 'HR-001',
  staffName: 'Hourly Lecturer',
  department: 'Science',
  designation: 'Visiting Lecturer',
  staffCategory: 'TEACHING_FACULTY',
  monthYear: '2026-11',
  monthMode: 'CALENDAR_MONTH',
  weeklyOffDays: [0],
  salaryBasis: 'HOURLY',
  basicPay: 0,
  hra: 0,
  da: 0,
  teachingAllowance: 0,
  hostelDutyAllowance: 0,
  nightDutyAllowance: 0,
  transportAllowance: 0,
  otherEarnings: 0,
  dailyRate: 0,
  hourlyRate: 200,
  workUnitRate: 0,
  epfEmployeePct: 0,
  esiEmployeePct: 0,
  professionalTax: 0,
  tdsMonthly: 0,
  paymentMode: 'BANK_TRANSFER',
  records: [
    // 10h worked on regular day = 8h regular + 2h OT (1.5x) => 8*200 + 2*200*1.5 = 1600 + 600 = 2200
    { id: 'h1', tenantId: 't', staffId: 'stf-h1', employeeCode: 'HR-001', staffName: 'H', date: '2026-11-02', shiftId: 's1', status: 'P', mode: 'MANUAL', workedMinutes: 600, lateMinutes: 0, earlyExitMinutes: 0, overtimeMinutes: 120, overtimeApproved: true, fineAmount: 0, updatedAt: '' },
    // 4h worked on Holiday = 0h regular + 4h Holiday OT (2.0x) => 4*200*2.0 = 1600
    { id: 'h2', tenantId: 't', staffId: 'stf-h1', employeeCode: 'HR-001', staffName: 'H', date: '2026-11-14', shiftId: 's1', status: 'H', mode: 'MANUAL', workedMinutes: 240, lateMinutes: 0, earlyExitMinutes: 0, overtimeMinutes: 240, overtimeApproved: true, fineAmount: 0, updatedAt: '' },
  ],
  rules,
  workUnitsCount: 0,
  bonusPay: 0,
  activeAdvanceOutstanding: 0,
  activeAdvanceMonthlyEmi: 0,
  payslipNo: 'PB-H1',
});
assert.equal(hourlyNoDoubleCount.earnedBasePay, 1600, '8h regular * 200 = 1600 (OT hours excluded from base)');
assert.equal(hourlyNoDoubleCount.overtimePay, 2200, '2h*200*1.5 (600) + 4h*200*2.0 (1600) = 2200');
assert.equal(hourlyNoDoubleCount.netPay, 3800);

const slabModeLine = calculatePagarBookPayrollLine({
  staffId: 'stf-slab',
  employeeCode: 'SL-001',
  staffName: 'Slab Test',
  department: 'Admin',
  designation: 'Staff',
  staffCategory: 'GENERAL_STAFF',
  monthYear: '2026-11',
  monthMode: 'FIXED_30_DAYS',
  weeklyOffDays: [0],
  salaryBasis: 'MONTHLY',
  basicPay: 30000,
  hra: 0,
  da: 0,
  teachingAllowance: 0,
  hostelDutyAllowance: 0,
  nightDutyAllowance: 0,
  transportAllowance: 0,
  otherEarnings: 0,
  dailyRate: 0,
  hourlyRate: 0,
  workUnitRate: 0,
  epfEmployeePct: 0,
  esiEmployeePct: 0,
  professionalTax: 0,
  tdsMonthly: 0,
  paymentMode: 'BANK_TRANSFER',
  records: [
    // 3 lates even with legacy stored fineAmount=150 each must NOT double-deduct under SLAB_N_LATES_HALF_DAY
    { id: 'sl1', tenantId: 't', staffId: 'stf-slab', employeeCode: 'SL', staffName: 'S', date: '2026-11-02', shiftId: 's1', status: 'L', mode: 'MANUAL', workedMinutes: 450, lateMinutes: 20, earlyExitMinutes: 0, overtimeMinutes: 0, overtimeApproved: false, fineAmount: 150, updatedAt: '' },
    { id: 'sl2', tenantId: 't', staffId: 'stf-slab', employeeCode: 'SL', staffName: 'S', date: '2026-11-03', shiftId: 's1', status: 'L', mode: 'MANUAL', workedMinutes: 450, lateMinutes: 20, earlyExitMinutes: 0, overtimeMinutes: 0, overtimeApproved: false, fineAmount: 150, updatedAt: '' },
    { id: 'sl3', tenantId: 't', staffId: 'stf-slab', employeeCode: 'SL', staffName: 'S', date: '2026-11-04', shiftId: 's1', status: 'L', mode: 'MANUAL', workedMinutes: 450, lateMinutes: 20, earlyExitMinutes: 0, overtimeMinutes: 0, overtimeApproved: false, fineAmount: 150, updatedAt: '' },
  ],
  rules: { ...rules, lateFineMode: 'SLAB_N_LATES_HALF_DAY', latesPerHalfDaySlab: 3 },
  workUnitsCount: 0,
  bonusPay: 0,
  activeAdvanceOutstanding: 0,
  activeAdvanceMonthlyEmi: 0,
  payslipNo: 'PB-SL1',
});
assert.equal(slabModeLine.lateEarlyFine, 0, 'Instance fine skipped in slab mode');
assert.equal(slabModeLine.slabLatePenalty, 500, '3 lates = 0.5 day of 1000/day = 500');

// 7. Configurable Indian Statutory Compliance & Full & Final Exit Settlement
const statConfig = {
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
};

// Below ESI threshold (Gross 18000, Basic 12000) -> EPF 12% of 12000 = 1440, ESI 0.75% of 18000 = 135, PT 200, LWF 25
const statLow = calculateStatutoryCompliance({
  earnedBasic: 12000,
  grossEarnings: 18000,
  config: statConfig,
});
assert.equal(statLow.epfEmployee, 1440);
assert.equal(statLow.esiEmployee, 135);
assert.equal(statLow.professionalTax, 200);
assert.equal(statLow.lwfEmployee, 25);

// Above EPF ceiling & above ESI threshold (Basic 40000 capped at 15000, Gross 60000 -> ESI = 0)
const statHigh = calculateStatutoryCompliance({
  earnedBasic: 40000,
  grossEarnings: 60000,
  config: statConfig,
});
assert.equal(statHigh.epfEmployee, 1800, 'EPF capped at 15000 ceiling -> 1800');
assert.equal(statHigh.esiEmployee, 0, 'Gross > 21000 excluded from ESI');

// F&F Exit Settlement with Gratuity >= 5 yrs, PL Encashment, and Loan recovery
const ff = calculateFullAndFinalSettlement({
  monthlyGross: 30000,
  lastDrawnBasicPlusDa: 26000,
  remainingWorkingDays: 15, // 15 * 1000 = 15000
  encashablePlDays: 10,     // 10 * (26000/26) = 10000
  completedServiceYears: 6, // 6 * (15/26) * 26000 = 90000
  outstandingLoanAmount: 20000,
  config: statConfig,
});
assert.equal(ff.remainingSalaryPayable, 15000);
assert.equal(ff.leaveEncashmentAmount, 10000);
assert.equal(ff.gratuityAmount, 90000);
assert.equal(ff.loanRecoveryDeducted, 20000);
assert.equal(ff.netFinalSettlement, 95000);

// 8. Unpaid break deduction, shift overlap detection & negative net salary prevention
const unpaidBreakShift = { ...preciseShift, breakMinutes: 30, isBreakPaid: false };
const breakPunch = evaluateStaffPunch({
  shift: unpaidBreakShift,
  rules,
  punchInTime: '08:30',
  punchOutTime: '16:30', // 8h span - 30m unpaid break = 450m worked
});
assert.equal(breakPunch.workedMinutes, 450, 'Unpaid 30m break subtracted from 480m span');

assert.equal(
  detectShiftOverlap({ startTime: '08:30', endTime: '16:30' }, { startTime: '15:00', endTime: '22:00' }),
  true,
  'Overlapping shifts detected'
);
assert.equal(
  detectShiftOverlap({ startTime: '08:30', endTime: '16:00' }, { startTime: '17:00', endTime: '23:00' }),
  false,
  'Non-overlapping shifts clean'
);

const highAdvanceCapped = calculatePagarBookPayrollLine({
  staffId: 'stf-neg',
  employeeCode: 'NEG-001',
  staffName: 'High EMI Test',
  department: 'Ops',
  designation: 'Staff',
  staffCategory: 'GENERAL_STAFF',
  monthYear: '2026-11',
  monthMode: 'CALENDAR_MONTH',
  weeklyOffDays: [0],
  salaryBasis: 'DAILY',
  basicPay: 0,
  hra: 0,
  da: 0,
  teachingAllowance: 0,
  hostelDutyAllowance: 0,
  nightDutyAllowance: 0,
  transportAllowance: 0,
  otherEarnings: 0,
  dailyRate: 1000,
  hourlyRate: 0,
  workUnitRate: 0,
  epfEmployeePct: 0,
  esiEmployeePct: 0,
  professionalTax: 200,
  tdsMonthly: 0,
  paymentMode: 'BANK_TRANSFER',
  records: [
    { id: 'n1', tenantId: 't', staffId: 'stf-neg', employeeCode: 'N', staffName: 'N', date: '2026-11-02', shiftId: 's1', status: 'P', mode: 'MANUAL', workedMinutes: 480, lateMinutes: 0, earlyExitMinutes: 0, overtimeMinutes: 0, overtimeApproved: false, fineAmount: 0, updatedAt: '' },
  ],
  rules,
  workUnitsCount: 0,
  bonusPay: 0,
  activeAdvanceOutstanding: 50000,
  activeAdvanceMonthlyEmi: 25000, // Exceeds 1000 gross
  payslipNo: 'PB-NEG',
});
assert.equal(highAdvanceCapped.advanceRecovery, 800, 'Advance recovery capped at net available after PT (1000 - 200)');
assert.equal(highAdvanceCapped.netPay, 0, 'Net salary must never go negative');

console.log('ALL PAGARBOOK ATTENDANCE, PAYROLL & STUDENT ATTENDANCE CHECKS PASSED');
