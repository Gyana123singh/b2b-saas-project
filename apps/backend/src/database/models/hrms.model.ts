import { Schema, model, Document } from 'mongoose';
import { tenantIsolationPlugin } from '../plugins/tenant-isolation.plugin';

// 1. Tenant HRMS Settings, Geofence, Automation & Configurable Statutory Rules
const HrmsSettingsSchema = new Schema(
  {
    industryScope: { type: String, enum: ['EDUCATION', 'RESIDENTIAL_COLLEGE'], default: 'EDUCATION' },
    defaultMonthMode: {
      type: String,
      enum: ['CALENDAR_MONTH', 'FIXED_30_DAYS', 'EXCLUDE_WEEKLY_OFFS'],
      default: 'CALENDAR_MONTH',
    },
    automationRules: {
      enableLateFine: { type: Boolean, default: true },
      lateFineMode: {
        type: String,
        enum: ['FIXED_PER_INSTANCE', 'PER_MINUTE', 'SLAB_N_LATES_HALF_DAY'],
        default: 'FIXED_PER_INSTANCE',
      },
      lateFinePerInstance: { type: Number, default: 150 },
      lateFinePerMinute: { type: Number, default: 5 },
      latesPerHalfDaySlab: { type: Number, default: 3 },
      enableEarlyExitFine: { type: Boolean, default: true },
      earlyExitFinePerInstance: { type: Number, default: 100 },
      enableOvertime: { type: Boolean, default: true },
      overtimeThresholdMinutes: { type: Number, default: 30 },
      overtimeMultiplier: { type: Number, default: 1.5 },
      weeklyOffHolidayOtMultiplier: { type: Number, default: 2.0 },
      requireOtApproval: { type: Boolean, default: true },
      geofenceRadiusMeters: { type: Number, default: 250 },
      campusLat: { type: Number, default: 18.5204 },
      campusLng: { type: Number, default: 73.8567 },
      campusName: { type: String, default: 'Main Institutional Campus' },
      selfieVerificationRequired: { type: Boolean, default: true },
    },
    geofences: [
      {
        branchId: { type: String, required: true },
        name: { type: String, required: true },
        lat: { type: Number, required: true },
        lng: { type: Number, required: true },
        radiusMeters: { type: Number, default: 250 },
        active: { type: Boolean, default: true },
      },
    ],
    holidays: [
      {
        date: { type: String, required: true },
        name: { type: String, required: true },
        scope: { type: String, default: 'ALL' },
      },
    ],
    statutoryRules: {
      effectiveFrom: { type: String, default: '2026-04-01' },
      epfEnabled: { type: Boolean, default: true },
      epfEmployeePct: { type: Number, default: 12 },
      epfEmployerPct: { type: Number, default: 12 },
      epfWageCeiling: { type: Number, default: 15000 },
      esiEnabled: { type: Boolean, default: true },
      esiEmployeePct: { type: Number, default: 0.75 },
      esiEmployerPct: { type: Number, default: 3.25 },
      esiGrossCeiling: { type: Number, default: 21000 },
      ptState: { type: String, default: 'MAHARASHTRA' },
      ptSlabs: [
        {
          minGross: { type: Number, required: true },
          maxGross: { type: Number, required: true },
          monthlyTax: { type: Number, required: true },
        },
      ],
      lwfEnabled: { type: Boolean, default: false },
      lwfMonthlyEmployee: { type: Number, default: 25 },
      lwfMonthlyEmployer: { type: Number, default: 75 },
      gratuityYearsEligibility: { type: Number, default: 5 },
      gratuityFormulaFactor: { type: Number, default: 15 / 26 },
    },
  },
  { timestamps: true }
);
HrmsSettingsSchema.plugin(tenantIsolationPlugin);
HrmsSettingsSchema.index({ tenantId: 1 }, { unique: true });
export const HrmsSettingsModel = model('HrmsSettings', HrmsSettingsSchema);

// 2. Shift Templates & Roster Assignments
const HrmsShiftSchema = new Schema(
  {
    code: { type: String, required: true },
    name: { type: String, required: true },
    branchId: { type: String, default: 'HQ-01' },
    shiftType: { type: String, enum: ['PRECISE', 'FLEXI'], default: 'PRECISE' },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    targetMinutes: { type: Number, default: 480 },
    graceMinutes: { type: Number, default: 15 },
    breakMinutes: { type: Number, default: 30 },
    isBreakPaid: { type: Boolean, default: true },
    halfDayThresholdMinutes: { type: Number, default: 240 },
    absentThresholdMinutes: { type: Number, default: 120 },
    weeklyOffDays: { type: [Number], default: [0] },
    alternateSaturdayOff: { type: Boolean, default: false },
    applicableCategories: { type: [String], default: [] },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);
HrmsShiftSchema.plugin(tenantIsolationPlugin);
HrmsShiftSchema.index({ tenantId: 1, code: 1 }, { unique: true });
export const HrmsShiftModel = model('HrmsShift', HrmsShiftSchema);

const HrmsRosterAssignmentSchema = new Schema(
  {
    staffId: { type: Schema.Types.ObjectId, ref: 'StaffProfile', required: true, index: true },
    shiftId: { type: Schema.Types.ObjectId, ref: 'HrmsShift', required: true },
    branchId: { type: String, default: 'HQ-01' },
    department: { type: String },
    effectiveDate: { type: String, required: true, index: true },
    assignmentType: {
      type: String,
      enum: ['DEFAULT', 'ROTATIONAL', 'SWAP', 'TEMPORARY'],
      default: 'DEFAULT',
    },
    swapWithStaffId: { type: Schema.Types.ObjectId, ref: 'StaffProfile' },
    status: {
      type: String,
      enum: ['ACTIVE', 'PENDING_APPROVAL', 'CANCELLED'],
      default: 'ACTIVE',
    },
    approvedBy: { type: String },
    notes: { type: String },
  },
  { timestamps: true }
);
HrmsRosterAssignmentSchema.plugin(tenantIsolationPlugin);
HrmsRosterAssignmentSchema.index({ tenantId: 1, staffId: 1, effectiveDate: 1 }, { unique: true });
export const HrmsRosterAssignmentModel = model('HrmsRosterAssignment', HrmsRosterAssignmentSchema);

// 3. Immutable Punch Events, Authoritative Daily Roll-up & Regularization
const HrmsPunchEventSchema = new Schema(
  {
    staffId: { type: Schema.Types.ObjectId, ref: 'StaffProfile', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    branchId: { type: String, default: 'HQ-01' },
    date: { type: String, required: true, index: true },
    timeHHMM: { type: String, required: true },
    punchedAtUtc: { type: Date, default: () => new Date() },
    action: { type: String, enum: ['IN', 'OUT', 'BREAK_START', 'BREAK_END'], required: true },
    source: {
      type: String,
      enum: ['MANUAL', 'SELFIE_KIOSK', 'GPS_GEOFENCE', 'BIOMETRIC_DEVICE', 'REGULARIZATION'],
      required: true,
    },
    lat: { type: Number },
    lng: { type: Number },
    distanceMeters: { type: Number },
    withinGeofence: { type: Boolean },
    deviceId: { type: String },
    selfieStorageKey: { type: String },
    verificationStatus: {
      type: String,
      enum: ['VERIFIED', 'UNVERIFIED_SIMULATED', 'FAILED', 'PENDING'],
      default: 'PENDING',
    },
    idempotencyKey: { type: String, required: true },
  },
  { timestamps: true }
);
HrmsPunchEventSchema.plugin(tenantIsolationPlugin);
HrmsPunchEventSchema.index({ tenantId: 1, idempotencyKey: 1 }, { unique: true });
export const HrmsPunchEventModel = model('HrmsPunchEvent', HrmsPunchEventSchema);

const HrmsAttendanceDailySchema = new Schema(
  {
    staffId: { type: Schema.Types.ObjectId, ref: 'StaffProfile', required: true, index: true },
    employeeCode: { type: String, required: true },
    staffName: { type: String, required: true },
    branchId: { type: String, default: 'HQ-01', index: true },
    department: { type: String, default: 'General', index: true },
    date: { type: String, required: true, index: true },
    shiftId: { type: String, required: true },
    status: {
      type: String,
      enum: ['P', 'L', 'HD', 'PL', 'UL', 'A', 'WO', 'H'],
      required: true,
    },
    mode: { type: String, default: 'MANUAL' },
    punchInTime: { type: String },
    punchOutTime: { type: String },
    workedMinutes: { type: Number, default: 0 },
    lateMinutes: { type: Number, default: 0 },
    earlyExitMinutes: { type: Number, default: 0 },
    overtimeMinutes: { type: Number, default: 0 },
    overtimeApproved: { type: Boolean, default: false },
    fineAmount: { type: Number, default: 0 },
    lockedByPayrollRunId: { type: String, index: true },
    notes: { type: String },
  },
  { timestamps: true }
);
HrmsAttendanceDailySchema.plugin(tenantIsolationPlugin);
HrmsAttendanceDailySchema.index({ tenantId: 1, staffId: 1, date: 1 }, { unique: true });
export const HrmsAttendanceDailyModel = model('HrmsAttendanceDaily', HrmsAttendanceDailySchema);

const HrmsRegularizationSchema = new Schema(
  {
    staffId: { type: Schema.Types.ObjectId, ref: 'StaffProfile', required: true, index: true },
    staffName: { type: String, required: true },
    date: { type: String, required: true, index: true },
    requestType: {
      type: String,
      enum: ['MISSED_PUNCH', 'WRONG_STATUS', 'LATE_WAIVER', 'SHIFT_CHANGE'],
      required: true,
    },
    requestedInTime: { type: String },
    requestedOutTime: { type: String },
    requestedStatus: { type: String, enum: ['P', 'HD', 'PL', 'WO', 'H'] },
    reason: { type: String, required: true },
    attachmentKey: { type: String },
    status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED'], default: 'PENDING', index: true },
    reviewedBy: { type: String },
    reviewedAt: { type: String },
    auditBeforeSnapshot: { type: Schema.Types.Mixed },
    auditAfterSnapshot: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);
HrmsRegularizationSchema.plugin(tenantIsolationPlugin);
export const HrmsRegularizationModel = model('HrmsRegularization', HrmsRegularizationSchema);

// 4. Leave Policies, Balances, Ledger & Multi-Level Applications
const HrmsLeavePolicySchema = new Schema(
  {
    leaveType: { type: String, enum: ['CL', 'SL', 'PL', 'COMP_OFF', 'UL'], required: true },
    annualQuota: { type: Number, required: true },
    monthlyAccrualRate: { type: Number, default: 0 },
    maxCarryForward: { type: Number, default: 0 },
    encashableOnExit: { type: Boolean, default: false },
    allowHalfDay: { type: Boolean, default: true },
    allowNegativeBalance: { type: Boolean, default: false },
    approvalLevels: { type: Number, default: 1 },
  },
  { timestamps: true }
);
HrmsLeavePolicySchema.plugin(tenantIsolationPlugin);
HrmsLeavePolicySchema.index({ tenantId: 1, leaveType: 1 }, { unique: true });
export const HrmsLeavePolicyModel = model('HrmsLeavePolicy', HrmsLeavePolicySchema);

const HrmsLeaveBalanceSchema = new Schema(
  {
    staffId: { type: Schema.Types.ObjectId, ref: 'StaffProfile', required: true, index: true },
    year: { type: Number, required: true },
    balances: {
      CL: { type: Number, default: 8 },
      SL: { type: Number, default: 6 },
      PL: { type: Number, default: 12 },
      COMP_OFF: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);
HrmsLeaveBalanceSchema.plugin(tenantIsolationPlugin);
HrmsLeaveBalanceSchema.index({ tenantId: 1, staffId: 1, year: 1 }, { unique: true });
export const HrmsLeaveBalanceModel = model('HrmsLeaveBalance', HrmsLeaveBalanceSchema);

const HrmsLeaveLedgerSchema = new Schema(
  {
    staffId: { type: Schema.Types.ObjectId, ref: 'StaffProfile', required: true, index: true },
    leaveType: { type: String, required: true },
    txType: {
      type: String,
      enum: ['ACCRUAL', 'USAGE', 'REVERSAL', 'CARRY_FORWARD', 'EXPIRY', 'ENCASHMENT', 'ADJUSTMENT'],
      required: true,
    },
    deltaDays: { type: Number, required: true },
    runningBalance: { type: Number, required: true },
    referenceId: { type: String },
    actor: { type: String, required: true },
    notes: { type: String },
  },
  { timestamps: true }
);
HrmsLeaveLedgerSchema.plugin(tenantIsolationPlugin);
export const HrmsLeaveLedgerModel = model('HrmsLeaveLedger', HrmsLeaveLedgerSchema);

const HrmsLeaveApplicationSchema = new Schema(
  {
    staffId: { type: Schema.Types.ObjectId, ref: 'StaffProfile', required: true, index: true },
    staffName: { type: String, required: true },
    department: { type: String, required: true },
    leaveType: { type: String, enum: ['CL', 'SL', 'PL', 'COMP_OFF', 'UL'], required: true },
    fromDate: { type: String, required: true },
    toDate: { type: String, required: true },
    isHalfDay: { type: Boolean, default: false },
    halfDaySlot: { type: String, enum: ['FIRST_HALF', 'SECOND_HALF'] },
    daysCount: { type: Number, required: true },
    reason: { type: String, required: true },
    attachmentKey: { type: String },
    status: {
      type: String,
      enum: ['PENDING', 'L1_APPROVED', 'APPROVED', 'REJECTED', 'CANCELLED'],
      default: 'PENDING',
      index: true,
    },
    reviewedBy: { type: String },
    reviewedAt: { type: String },
  },
  { timestamps: true }
);
HrmsLeaveApplicationSchema.plugin(tenantIsolationPlugin);
export const HrmsLeaveApplicationModel = model('HrmsLeaveApplication', HrmsLeaveApplicationSchema);

// 5. Compensation Config, Salary Revisions, Work Units & Advances/Loans
const HrmsCompensationSchema = new Schema(
  {
    staffId: { type: Schema.Types.ObjectId, ref: 'StaffProfile', required: true, index: true },
    salaryBasis: { type: String, enum: ['MONTHLY', 'DAILY', 'HOURLY', 'WORK_BASIS'], default: 'MONTHLY' },
    dailyRate: { type: Number, default: 1000 },
    hourlyRate: { type: Number, default: 150 },
    workUnitLabel: { type: String, default: 'Extra Period / Lecture' },
    workUnitRate: { type: Number, default: 450 },
    paymentMode: { type: String, enum: ['BANK_TRANSFER', 'UPI', 'CASH', 'CHEQUE'], default: 'BANK_TRANSFER' },
    upiId: { type: String },
    customBonusDefault: { type: Number, default: 0 },
  },
  { timestamps: true }
);
HrmsCompensationSchema.plugin(tenantIsolationPlugin);
HrmsCompensationSchema.index({ tenantId: 1, staffId: 1 }, { unique: true });
export const HrmsCompensationModel = model('HrmsCompensation', HrmsCompensationSchema);

const HrmsSalaryRevisionSchema = new Schema(
  {
    staffId: { type: Schema.Types.ObjectId, ref: 'StaffProfile', required: true, index: true },
    staffName: { type: String, required: true },
    effectiveFromDate: { type: String, required: true },
    oldSnapshot: { type: Schema.Types.Mixed, required: true },
    newSnapshot: { type: Schema.Types.Mixed, required: true },
    reason: { type: String, required: true },
    status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED'], default: 'PENDING', index: true },
    requestedBy: { type: String, required: true },
    approvedBy: { type: String },
    approvedAt: { type: String },
  },
  { timestamps: true }
);
HrmsSalaryRevisionSchema.plugin(tenantIsolationPlugin);
export const HrmsSalaryRevisionModel = model('HrmsSalaryRevision', HrmsSalaryRevisionSchema);

const HrmsWorkBasisEntrySchema = new Schema(
  {
    staffId: { type: Schema.Types.ObjectId, ref: 'StaffProfile', required: true, index: true },
    date: { type: String, required: true },
    monthYear: { type: String, required: true, index: true },
    unitLabel: { type: String, required: true },
    units: { type: Number, required: true },
    ratePerUnit: { type: Number, required: true },
    totalAmount: { type: Number, required: true },
    approved: { type: Boolean, default: true },
    remarks: { type: String },
  },
  { timestamps: true }
);
HrmsWorkBasisEntrySchema.plugin(tenantIsolationPlugin);
export const HrmsWorkBasisEntryModel = model('HrmsWorkBasisEntry', HrmsWorkBasisEntrySchema);

const HrmsAdvanceLoanSchema = new Schema(
  {
    staffId: { type: Schema.Types.ObjectId, ref: 'StaffProfile', required: true, index: true },
    staffName: { type: String, required: true },
    loanType: { type: String, enum: ['SALARY_ADVANCE', 'PERSONAL_LOAN', 'FESTIVAL_ADVANCE'], default: 'SALARY_ADVANCE' },
    issuedDate: { type: String, required: true },
    principalMinor: { type: Number, required: true },
    monthlyEmiMinor: { type: Number, required: true },
    recoveredMinor: { type: Number, default: 0 },
    outstandingMinor: { type: Number, required: true },
    reason: { type: String, required: true },
    status: { type: String, enum: ['REQUESTED', 'APPROVED', 'ACTIVE', 'SETTLED', 'REJECTED'], default: 'REQUESTED', index: true },
    disbursementRef: { type: String },
    approvedBy: { type: String },
  },
  { timestamps: true }
);
HrmsAdvanceLoanSchema.plugin(tenantIsolationPlugin);
export const HrmsAdvanceLoanModel = model('HrmsAdvanceLoan', HrmsAdvanceLoanSchema);

const HrmsLoanLedgerSchema = new Schema(
  {
    loanId: { type: Schema.Types.ObjectId, ref: 'HrmsAdvanceLoan', required: true, index: true },
    staffId: { type: Schema.Types.ObjectId, ref: 'StaffProfile', required: true },
    txType: { type: String, enum: ['DISBURSEMENT', 'PAYROLL_EMI', 'MANUAL_REPAYMENT', 'FF_RECOVERY', 'REVERSAL'], required: true },
    amountMinor: { type: Number, required: true },
    balanceAfterMinor: { type: Number, required: true },
    referenceId: { type: String, required: true },
    actor: { type: String, required: true },
  },
  { timestamps: true }
);
HrmsLoanLedgerSchema.plugin(tenantIsolationPlugin);
export const HrmsLoanLedgerModel = model('HrmsLoanLedger', HrmsLoanLedgerSchema);

// 6. Transaction-Safe Payroll Runs, Line Snapshots & Payments
const HrmsPayrollRunSchema = new Schema(
  {
    runNo: { type: String, required: true },
    monthYear: { type: String, required: true, index: true },
    monthMode: { type: String, enum: ['CALENDAR_MONTH', 'FIXED_30_DAYS', 'EXCLUDE_WEEKLY_OFFS'], required: true },
    branchId: { type: String, default: 'ALL' },
    departmentScope: { type: String, default: 'ALL' },
    status: {
      type: String,
      enum: ['DRAFT', 'VALIDATED', 'HR_REVIEW', 'FINANCE_APPROVED', 'FINALIZED', 'LOCKED', 'DISBURSED', 'REVERSED'],
      default: 'DRAFT',
      index: true,
    },
    totalGross: { type: Number, default: 0 },
    totalDeductions: { type: Number, default: 0 },
    totalNetPay: { type: Number, default: 0 },
    preparedBy: { type: String, required: true },
    approvalHistory: [
      {
        stage: { type: String, required: true },
        actor: { type: String, required: true },
        role: { type: String, required: true },
        actedAt: { type: String, required: true },
        notes: { type: String },
      },
    ],
    lockedAt: { type: String },
    disbursedAt: { type: String },
    reversedAt: { type: String },
    reversalReason: { type: String },
    idempotencyKey: { type: String, required: true },
  },
  { timestamps: true }
);
HrmsPayrollRunSchema.plugin(tenantIsolationPlugin);
HrmsPayrollRunSchema.index({ tenantId: 1, monthYear: 1, branchId: 1, departmentScope: 1, runNo: 1 }, { unique: true });
HrmsPayrollRunSchema.index({ tenantId: 1, idempotencyKey: 1 }, { unique: true });
export const HrmsPayrollRunModel = model('HrmsPayrollRun', HrmsPayrollRunSchema);

const HrmsPayrollLineSchema = new Schema(
  {
    runId: { type: Schema.Types.ObjectId, ref: 'HrmsPayrollRun', required: true, index: true },
    monthYear: { type: String, required: true, index: true },
    staffId: { type: Schema.Types.ObjectId, ref: 'StaffProfile', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    snapshot: { type: Schema.Types.Mixed, required: true },
    loanRecoveriesApplied: [
      {
        loanId: { type: Schema.Types.ObjectId, ref: 'HrmsAdvanceLoan' },
        amountMinor: { type: Number, required: true },
      },
    ],
    adjustmentAmount: { type: Number, default: 0 },
    adjustmentReason: { type: String },
    paymentStatus: {
      type: String,
      enum: ['PENDING', 'DISPATCHED', 'SETTLED', 'FAILED', 'REVERSED'],
      default: 'PENDING',
    },
    paymentMode: { type: String, default: 'BANK_TRANSFER' },
    transactionRef: { type: String },
    bankUtr: { type: String },
    settledAt: { type: String },
  },
  { timestamps: true }
);
HrmsPayrollLineSchema.plugin(tenantIsolationPlugin);
HrmsPayrollLineSchema.index({ tenantId: 1, runId: 1, staffId: 1 }, { unique: true });
export const HrmsPayrollLineModel = model('HrmsPayrollLine', HrmsPayrollLineSchema);

// 7. Reimbursements, Onboarding & Exit F&F Settlements
const HrmsReimbursementSchema = new Schema(
  {
    staffId: { type: Schema.Types.ObjectId, ref: 'StaffProfile', required: true, index: true },
    staffName: { type: String, required: true },
    category: { type: String, enum: ['TRAVEL', 'FOOD', 'TRANSPORT', 'MEDICAL', 'ACADEMIC', 'OTHER'], required: true },
    expenseDate: { type: String, required: true },
    amount: { type: Number, required: true },
    description: { type: String, required: true },
    attachmentKey: { type: String },
    status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED', 'PAID'], default: 'PENDING', index: true },
    reviewedBy: { type: String },
    paidRef: { type: String },
  },
  { timestamps: true }
);
HrmsReimbursementSchema.plugin(tenantIsolationPlugin);
export const HrmsReimbursementModel = model('HrmsReimbursement', HrmsReimbursementSchema);

const HrmsOnboardingSchema = new Schema(
  {
    staffId: { type: Schema.Types.ObjectId, ref: 'StaffProfile', required: true, index: true },
    staffName: { type: String, required: true },
    checklist: [
      {
        key: { type: String, required: true },
        label: { type: String, required: true },
        completed: { type: Boolean, default: false },
        verifiedBy: { type: String },
        verifiedAt: { type: String },
      },
    ],
    appointmentLetterIssued: { type: Boolean, default: false },
    bankVerified: { type: Boolean, default: false },
    overallStatus: { type: String, enum: ['IN_PROGRESS', 'COMPLETED'], default: 'IN_PROGRESS' },
  },
  { timestamps: true }
);
HrmsOnboardingSchema.plugin(tenantIsolationPlugin);
HrmsOnboardingSchema.index({ tenantId: 1, staffId: 1 }, { unique: true });
export const HrmsOnboardingModel = model('HrmsOnboarding', HrmsOnboardingSchema);

const HrmsExitSettlementSchema = new Schema(
  {
    staffId: { type: Schema.Types.ObjectId, ref: 'StaffProfile', required: true, index: true },
    staffName: { type: String, required: true },
    resignationDate: { type: String, required: true },
    lastWorkingDate: { type: String, required: true },
    noticePeriodDays: { type: Number, default: 30 },
    reason: { type: String, required: true },
    managerApproved: { type: Boolean, default: false },
    hrApproved: { type: Boolean, default: false },
    assetCleared: { type: Boolean, default: false },
    remainingSalaryPayable: { type: Number, default: 0 },
    leaveEncashmentAmount: { type: Number, default: 0 },
    loanRecoveryDeducted: { type: Number, default: 0 },
    netFinalSettlement: { type: Number, default: 0 },
    status: { type: String, enum: ['INITIATED', 'CLEARANCE_PENDING', 'SETTLED', 'CANCELLED'], default: 'INITIATED' },
    settledAt: { type: String },
    relievingLetterRef: { type: String },
  },
  { timestamps: true }
);
HrmsExitSettlementSchema.plugin(tenantIsolationPlugin);
export const HrmsExitSettlementModel = model('HrmsExitSettlement', HrmsExitSettlementSchema);

// 8. Biometric Device Registry, Sync Logs & Notification Delivery Ledger
const HrmsBiometricDeviceSchema = new Schema(
  {
    deviceCode: { type: String, required: true },
    vendorAdapter: {
      type: String,
      enum: ['ESSL_BIOTIME', 'ZKTECO_PUSH', 'PAGARBOOK_LENS', 'PAGARBOOK_ID', 'GENERIC_WEBHOOK'],
      default: 'GENERIC_WEBHOOK',
    },
    branchId: { type: String, default: 'HQ-01' },
    locationName: { type: String, required: true },
    apiKeyHash: { type: String, required: true },
    healthStatus: { type: String, enum: ['ONLINE', 'DEGRADED', 'OFFLINE'], default: 'ONLINE' },
    lastHeartbeatAt: { type: String },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);
HrmsBiometricDeviceSchema.plugin(tenantIsolationPlugin);
HrmsBiometricDeviceSchema.index({ tenantId: 1, deviceCode: 1 }, { unique: true });
export const HrmsBiometricDeviceModel = model('HrmsBiometricDevice', HrmsBiometricDeviceSchema);

const HrmsBiometricSyncLogSchema = new Schema(
  {
    deviceId: { type: Schema.Types.ObjectId, ref: 'HrmsBiometricDevice', required: true, index: true },
    deviceCode: { type: String, required: true },
    batchKey: { type: String, required: true },
    totalLogsReceived: { type: Number, default: 0 },
    duplicatesSkipped: { type: Number, default: 0 },
    failedCount: { type: Number, default: 0 },
    retryStatus: { type: String, enum: ['COMPLETED', 'RETRY_QUEUED', 'FAILED'], default: 'COMPLETED' },
    errorDetails: { type: [String], default: [] },
  },
  { timestamps: true }
);
HrmsBiometricSyncLogSchema.plugin(tenantIsolationPlugin);
export const HrmsBiometricSyncLogModel = model('HrmsBiometricSyncLog', HrmsBiometricSyncLogSchema);

const HrmsNotificationDispatchSchema = new Schema(
  {
    monthYear: { type: String, index: true },
    staffId: { type: Schema.Types.ObjectId, ref: 'StaffProfile', index: true },
    staffName: { type: String, required: true },
    channel: { type: String, enum: ['WHATSAPP', 'SMS', 'EMAIL', 'IN_APP'], required: true },
    recipient: { type: String, required: true },
    messagePreview: { type: String, required: true },
    deliveryStatus: {
      type: String,
      enum: ['QUEUED', 'SENT', 'DELIVERED', 'FAILED'],
      default: 'QUEUED',
      index: true,
    },
    providerMessageId: { type: String },
    errorReason: { type: String },
  },
  { timestamps: true }
);
HrmsNotificationDispatchSchema.plugin(tenantIsolationPlugin);
export const HrmsNotificationDispatchModel = model('HrmsNotificationDispatch', HrmsNotificationDispatchSchema);

const HrmsStudentLeaveSchema = new Schema(
  {
    studentId: { type: String, required: true, index: true },
    studentName: { type: String, required: true },
    rollNo: { type: String, required: true },
    cohort: { type: String, required: true },
    submittedByUserId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    submittedByRole: { type: String, enum: ['STUDENT', 'PARENT'], required: true },
    submittedByName: { type: String, required: true },
    fromDate: { type: String, required: true },
    toDate: { type: String, required: true },
    leaveType: { type: String, enum: ['MEDICAL', 'FAMILY_EVENT', 'COMPETITION', 'CASUAL'], required: true },
    reason: { type: String, required: true },
    status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED'], default: 'PENDING', index: true },
    reviewedBy: { type: String },
    reviewedAt: { type: String },
  },
  { timestamps: true }
);
HrmsStudentLeaveSchema.plugin(tenantIsolationPlugin);
export const HrmsStudentLeaveModel = model('HrmsStudentLeave', HrmsStudentLeaveSchema);
