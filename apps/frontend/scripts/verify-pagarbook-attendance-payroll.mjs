import assert from 'node:assert/strict';
import {
  calculateDistanceMeters,
  calculateMonthDenominator,
  calculatePagarBookPayrollLine,
  calculateStudentAttendanceSummary,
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

console.log('ALL PAGARBOOK ATTENDANCE, PAYROLL & STUDENT ATTENDANCE CHECKS PASSED');
