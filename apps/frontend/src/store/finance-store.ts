import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createBranchScopedStorage, registerBranchStore } from '@/lib/branch-storage';
import {
  allocatePaymentAcrossInvoices,
  autoMatchBankStatement,
  buildBalancedJournalEntry,
  calculatePayrollLine,
  computeCashierShiftExpectedCash,
  computeLateFineAmount,
  computeMonthlyAssetDepreciation,
  CurrencyCode,
  evaluateNoDuesRefund,
  fromMinorUnits,
  generateReceiptVerificationToken,
  generateTallyPrimeXml,
  IBankAccount,
  IBankStatementLine,
  IBudgetAllocation,
  ICashierShift,
  IChartOfAccount,
  ICollectionFollowUp,
  IConcessionOrScholarshipRequest,
  IDashboardViewPreference,
  IDepositLedgerEntry,
  IExpenseBill,
  IFeeDispute,
  IFeeHead,
  IFeeInvoice,
  IFeeInvoiceLineItem,
  IFeeStructurePlan,
  IFinanceAuditLog,
  IFinanceSettings,
  IFixedAssetItem,
  IGoodsReceiptNote,
  IGrantOrDonation,
  IInventoryItem,
  IHostelBillingRecord,
  IJournalEntry,
  IJournalLine,
  ILateFineRule,
  IMessDiningLog,
  ITransportRouteLedger,
  IMakerCheckerRule,
  IndustryType,
  IPaymentTransaction,
  IPayrollRun,
  IPettyCashFund,
  IPurchaseOrder,
  IPurchaseRequisition,
  IRefundVoucher,
  ISalaryStructure,
  IScholarshipScheme,
  IStaffAdvance,
  IStudentFeeAccount,
  IStudentLedgerEntry,
  ITallyExportLog,
  IVendorAccount,
  NoDuesDepartment,
  PaymentMode,
  PeriodStatus,
  roundMoney,
  seedFinancialYearWithPeriods,
  toMinorUnits,
  validateInstallmentSchedule,
  IAccountingPeriod,
  IFinancialYear,
} from '@businessos/shared';
import { useWebCampusStore } from './campus-store';
import { SEED_SUBSTITUTES, SEED_TEACHERS } from './timetable-seed';
import { useCollegeAdmissionsStore } from './college-admissions-store';
import {
  buildRCFinanceSeedFromCampus,
  DEFAULT_RC_FINANCE_SETTINGS,
  SEED_BANK_ACCOUNTS,
  SEED_BUDGETS,
  SEED_FEE_HEADS,
  SEED_FEE_PLANS,
  SEED_GL_ACCOUNTS,
  SEED_SCHOLARSHIP_SCHEMES,
  SEED_VENDORS,
} from './finance-seed';

export interface IDunningLogEntry {
  id: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  channel: 'WHATSAPP' | 'SMS' | 'EMAIL' | 'PORTAL';
  amountDue: number;
  sentAt: string;
  sentBy: string;
  status: 'SENT' | 'DELIVERED';
}

export interface ICustomReportTemplate {
  id: string;
  name: string;
  source: 'FEES' | 'EXPENSES' | 'PAYROLL' | 'GL_JOURNALS' | 'VENDORS';
  columns: string[];
  createdBy: string;
  createdAt: string;
}

export interface FinanceStoreState {
  // Core Subledgers & Accounting State (Tenant: Residential College INR Master Ledger)
  settings: IFinanceSettings;
  glAccounts: IChartOfAccount[];
  financialYears: IFinancialYear[];
  accountingPeriods: IAccountingPeriod[];
  feeHeads: IFeeHead[];
  feePlans: IFeeStructurePlan[];
  accounts: IStudentFeeAccount[];
  invoices: IFeeInvoice[];
  payments: IPaymentTransaction[];
  ledgerEntries: IStudentLedgerEntry[];
  scholarshipSchemes: IScholarshipScheme[];
  concessions: IConcessionOrScholarshipRequest[];
  refunds: IRefundVoucher[];
  vendors: IVendorAccount[];
  purchaseRequisitions: IPurchaseRequisition[];
  purchaseOrders: IPurchaseOrder[];
  grns: IGoodsReceiptNote[];
  expenseBills: IExpenseBill[];
  budgets: IBudgetAllocation[];
  pettyCashFunds: IPettyCashFund[];
  staffAdvances: IStaffAdvance[];
  salaryStructures: ISalaryStructure[];
  payrollRuns: IPayrollRun[];
  journals: IJournalEntry[];
  bankAccounts: IBankAccount[];
  bankStatementLines: IBankStatementLine[];
  cashierShifts: ICashierShift[];
  tallyExports: ITallyExportLog[];
  dunningLogs: IDunningLogEntry[];
  collectionFollowUps: ICollectionFollowUp[];
  feeDisputes: IFeeDispute[];
  hostelCharges: IHostelBillingRecord[];
  messDiningLogs: IMessDiningLog[];
  transportRoutes: ITransportRouteLedger[];
  depositLedgers: IDepositLedgerEntry[];
  grantsAndDonations: IGrantOrDonation[];
  fixedAssets: IFixedAssetItem[];
  inventoryItems: IInventoryItem[];
  auditLogs: IFinanceAuditLog[];
  customReports: ICustomReportTemplate[];
  dashboardPreference: IDashboardViewPreference;

  // Separate School Demo Slice so K-12 vertical retains USD cleanly
  schoolAccounts: IStudentFeeAccount[];

  // Cross-module sync & helpers
  syncCrossModuleData: () => { admissionsSynced: number; complaintsSynced: number; messRebatesFound: number };

  // Student Finance, Fee Heads, Plans & Invoicing
  upsertFeeHead: (head: Omit<IFeeHead, 'id' | 'tenantId'> & { id?: string }, actor?: string) => void;
  toggleFeeHeadActive: (id: string) => void;
  createFeePlan: (plan: Omit<IFeeStructurePlan, 'id' | 'tenantId' | 'version' | 'createdAt'>) => { ok: boolean; error?: string };
  createNewPlanVersion: (planId: string, actor?: string) => void;
  assignFeePlanToStudent: (studentId: string, planId: string, actor?: string) => void;
  generateBatchInvoices: (params: {
    cycleKey: string;
    termLabel: string;
    feePlanId?: string;
    customLineItems?: { feeHeadId: string; amount: number; description?: string }[];
    issueDate: string;
    dueDate: string;
    streamFilter: string;
    scholarType: 'ALL' | 'HOSTELLER' | 'DAY_SCHOLAR';
    hostelBlockId: string;
    actor: string;
  }) => { ok: boolean; createdCount: number; skippedCount: number; error?: string };
  generateSingleInvoice: (params: {
    studentId: string;
    termLabel: string;
    dueDate: string;
    kind: IFeeInvoice['kind'];
    items: { feeHeadId: string; amount: number; description?: string }[];
    actor: string;
  }) => { ok: boolean; invoiceNo?: string; error?: string };
  cancelDraftOrUnpaidInvoice: (invoiceId: string, reason: string, actor: string) => { ok: boolean; error?: string };

  // Collection, Cheques, Reversals & Hold Overrides
  collectPayment: (params: {
    idempotencyKey?: string;
    studentId: string;
    amount: number;
    mode: PaymentMode;
    referenceNo: string;
    source?: IPaymentTransaction['source'];
    sourceRefId?: string;
    bankAccountId?: string;
    bankName?: string;
    chequeNo?: string;
    instrumentDate?: string;
    cashDenominations?: Record<string, number>;
    manualAllocations?: { invoiceId: string; feeHeadId: string; amountApplied: number }[];
    collectedBy: string;
    actorRole?: string;
  }) => { ok: boolean; duplicate?: boolean; receiptNo?: string; payment?: IPaymentTransaction; error?: string };
  clearPendingCheque: (paymentId: string, actor: string) => { ok: boolean; error?: string };
  bouncePendingCheque: (paymentId: string, bouncePenalty: number, actor: string, reason: string) => { ok: boolean; error?: string };
  reverseReceipt: (paymentId: string, reason: string, actor: string, actorRole?: string) => { ok: boolean; error?: string };
  addStudentFinanceNote: (studentId: string, note: string, author: string) => void;
  overrideStudentFeeHold: (studentId: string, reason: string, actor: string, unlock: boolean) => void;
  sendDunningReminders: (studentIds: string[], channel: IDunningLogEntry['channel'], sentBy: string) => number;
  addCollectionFollowUp: (input: {
    studentId: string;
    channel: ICollectionFollowUp['channel'];
    contactedPerson: string;
    notes: string;
    nextReminderDate?: string;
    promisedDate?: string;
    promisedAmount: number;
    actor: string;
  }) => { ok: boolean; error?: string };
  updateCommitmentStatus: (followUpId: string, commitmentStatus: ICollectionFollowUp['commitmentStatus']) => void;
  createFeeDispute: (input: {
    studentId: string;
    invoiceId?: string;
    category: IFeeDispute['category'];
    disputedAmount: number;
    reason: string;
    actor: string;
  }) => { ok: boolean; error?: string };
  resolveFeeDispute: (
    disputeId: string,
    input: { status: 'UNDER_REVIEW' | 'RESOLVED_ADJUSTED' | 'REJECTED'; adjustedAmount: number; resolutionNote: string; actor: string }
  ) => void;
  assessOverdueLateFees: (asOfDate?: string, rule?: ILateFineRule, actor?: string) => { updatedCount: number; totalFineAssessed: number };
  hydrateReceivablesFromBackend: (payload: { followUps?: ICollectionFollowUp[]; disputes?: IFeeDispute[]; accounts?: IStudentFeeAccount[]; invoices?: IFeeInvoice[]; payments?: IPaymentTransaction[] }) => void;

  // Priority 3: Residential College (Hostel, Mess, Transport, Deposits)
  recordHostelCharge: (input: {
    studentId: string;
    hostelBlockName: string;
    roomNumber: string;
    chargeType: IHostelBillingRecord['chargeType'];
    billingMonth: string;
    amount: number;
    description: string;
    actor: string;
  }) => { ok: boolean; error?: string };
  recordMessLog: (input: Omit<IMessDiningLog, 'id' | 'tenantId' | 'recordedBy' | 'recordedAt'> & { actor: string }) => void;
  upsertTransportRoute: (input: Omit<ITransportRouteLedger, 'id' | 'tenantId'> & { id?: string }) => void;
  recordCautionDeposit: (input: { studentId: string; depositType: IDepositLedgerEntry['depositType']; amount: number; actor: string }) => { ok: boolean; error?: string };
  settleCautionDeposit: (
    depositId: string,
    input: { damageRecoveryAmount: number; forfeitedAmount: number; refundAmount: number; settlementNotes: string; actor: string }
  ) => { ok: boolean; error?: string };
  hydrateResidentialFromBackend: (payload: {
    hostelCharges?: IHostelBillingRecord[];
    messDiningLogs?: IMessDiningLog[];
    transportRoutes?: ITransportRouteLedger[];
    depositLedgers?: IDepositLedgerEntry[];
  }) => void;

  // Priority 4: Grants, Donations & Fixed Assets
  recordGrantOrDonation: (input: {
    fundType: IGrantOrDonation['fundType'];
    donorName: string;
    purpose: string;
    isConditional: boolean;
    receivedAmount: number;
    actor: string;
  }) => void;
  utilizeConditionalGrant: (grantId: string, amount: number, note: string, actor: string) => { ok: boolean; error?: string };
  registerFixedAsset: (input: Omit<IFixedAssetItem, 'id' | 'tenantId' | 'accumulatedDepreciation' | 'netBookValue' | 'glAssetCode' | 'status'>) => void;
  runMonthlyDepreciation: (periodKey: string, actor: string) => { processedAssets: number; totalDepreciation: number };
  hydrateGrantsAndAssetsFromBackend: (payload: { grants?: IGrantOrDonation[]; assets?: IFixedAssetItem[] }) => void;

  // Priority 6: Stores & Inventory
  upsertInventoryItem: (input: Omit<IInventoryItem, 'id' | 'tenantId' | 'totalValue' | 'glExpenseCode' | 'active'>) => void;
  recordInventoryMovement: (itemId: string, movementType: 'PURCHASE_IN' | 'ISSUE_OUT' | 'ADJUSTMENT', quantity: number, actor: string) => { ok: boolean; error?: string };
  hydrateInventoryFromBackend: (items: IInventoryItem[]) => void;

  // Scholarships, Concessions & Refunds
  upsertScholarshipScheme: (scheme: Omit<IScholarshipScheme, 'id' | 'tenantId' | 'utilizedCount'> & { id?: string }) => void;
  requestConcession: (input: {
    studentId: string;
    schemeId?: string;
    schemeName: string;
    type: IConcessionOrScholarshipRequest['type'];
    targetInvoiceId?: string;
    requestedAmount: number;
    reason: string;
    evidenceDocName?: string;
    requestedBy: string;
  }) => void;
  reviewConcession: (requestId: string, approve: boolean, approvedAmount: number, actor: string, actorRole: string, rejectionReason?: string) => { ok: boolean; error?: string };
  syncMessRebateCredits: (actor: string) => number;
  requestRefund: (input: {
    studentId: string;
    refundType: IRefundVoucher['refundType'];
    grossEligibleAmount: number;
    payoutMode: IRefundVoucher['payoutMode'];
    bankBeneficiaryName?: string;
    bankAccountMasked?: string;
    bankIfsc?: string;
    requestedBy: string;
  }) => void;
  updateNoDuesDepartment: (refundId: string, department: NoDuesDepartment, cleared: boolean, deductionAmount: number, remarks: string, actor: string) => void;
  reviewAndPayRefund: (refundId: string, action: 'VERIFY' | 'APPROVE' | 'PAY' | 'REJECT', actor: string, payoutRef?: string, reason?: string) => { ok: boolean; error?: string };

  // Vendors, Procurement, Expenses, Petty Cash & Advances
  upsertVendor: (v: Omit<IVendorAccount, 'id' | 'tenantId' | 'totalPurchases' | 'totalPaid' | 'outstandingPayable'> & { id?: string }) => void;
  createPurchaseRequisition: (input: {
    department: string;
    costCenter: string;
    requiredByDate: string;
    budgetId?: string;
    requestedBy: string;
    items: { description: string; unit: string; quantity: number; estimatedUnitCost: number }[];
    quotations?: { vendorId: string; vendorName: string; quotedAmount: number; deliveryDays: number; notes?: string }[];
  }) => void;
  advancePurchaseRequisition: (prId: string, status: IPurchaseRequisition['status'], actor: string, selectedVendorId?: string) => void;
  createGoodsReceipt: (poId: string, receivedBy: string, notes?: string) => { ok: boolean; grnNumber?: string; error?: string };
  createExpenseBill: (input: {
    title: string;
    category: IExpenseBill['category'];
    department: string;
    costCenter: string;
    hostelBlockId?: string;
    vendorId?: string;
    vendorName: string;
    vendorInvoiceNo: string;
    dueDate: string;
    grossAmount: number;
    taxAmount?: number;
    tdsAmount?: number;
    budgetId?: string;
    poId?: string;
    grnId?: string;
    description: string;
    attachmentNames?: string[];
    submittedBy: string;
  }) => void;
  reviewExpenseBill: (billId: string, action: 'VERIFY' | 'APPROVE' | 'REJECT', actor: string, reason?: string) => { ok: boolean; error?: string };
  payExpenseBill: (billId: string, amount: number, mode: PaymentMode, refNo: string, bankAccountId: string, actor: string) => { ok: boolean; error?: string };
  upsertBudget: (b: Omit<IBudgetAllocation, 'id' | 'tenantId'> & { id?: string }) => void;
  recordPettyCashTxn: (fundId: string, type: 'EXPENSE' | 'RETURN_CASH' | 'REPLENISHMENT', amount: number, purpose: string, receiptRef: string, actor: string) => { ok: boolean; error?: string };
  requestStaffAdvance: (input: {
    employeeId: string;
    employeeName: string;
    department: string;
    advanceType: IStaffAdvance['advanceType'];
    requestedAmount: number;
    monthlyInstallmentDeduction: number;
    reason: string;
  }) => void;
  approveStaffAdvance: (advanceId: string, approve: boolean, actor: string) => void;

  // Payroll
  generatePayrollRun: (monthYear: string, actor: string) => { ok: boolean; runNo?: string; error?: string };
  reviewOrDisbursePayroll: (runId: string, action: 'APPROVE' | 'DISBURSE', actor: string) => { ok: boolean; error?: string };

  // Double-Entry Accounting, Bank Recon, Shifts & Day Close
  upsertGLAccount: (acct: Omit<IChartOfAccount, 'id' | 'tenantId'> & { id?: string }) => void;
  toggleGLAccountStatus: (accountId: string, active: boolean) => { ok: boolean; error?: string };
  createFinancialYear: (startYear: number, makeCurrent?: boolean) => { ok: boolean; error?: string };
  updateAccountingPeriodStatus: (periodId: string, status: PeriodStatus, actor: string) => { ok: boolean; error?: string };
  hydrateAccountingFromBackend: (payload: {
    glAccounts?: IChartOfAccount[];
    journals?: IJournalEntry[];
    financialYears?: IFinancialYear[];
    accountingPeriods?: IAccountingPeriod[];
  }) => void;
  postManualJournal: (input: { voucherType: IJournalEntry['voucherType']; entryDate: string; narration: string; lines: IJournalLine[]; postedBy: string }) => { ok: boolean; voucherNo?: string; error?: string };
  reverseJournalEntry: (journalId: string, reason: string, actor: string) => { ok: boolean; error?: string };
  addBankAccount: (acct: Omit<IBankAccount, 'id' | 'tenantId'>) => void;
  importBankStatementLines: (bankAccountId: string, rows: { transactionDate: string; narration: string; utrOrRef: string; debit: number; credit: number }[]) => void;
  runBankAutoMatch: (bankAccountId: string) => number;
  manualMatchBankLine: (lineId: string, docType: IBankStatementLine['matchedDocType'], docId: string, actor: string) => void;
  openCashierShift: (cashierName: string, counterName: string, openingCash: number) => void;
  closeCashierShift: (shiftId: string, actualCashCounted: number, denominations: Record<string, number>, explanation: string, lockDay: boolean, actor: string) => { ok: boolean; variance?: number; error?: string };
  unlockDayCloseDate: (businessDate: string, reason: string, actor: string, actorRole: string) => { ok: boolean; error?: string };
  lockFiscalPeriod: (period: string, actor: string) => void;

  // Settings, Exports, Preferences
  updateSettings: (patch: Partial<IFinanceSettings>, actor: string) => void;
  updateMakerCheckerRule: (ruleId: string, patch: Partial<IMakerCheckerRule>) => void;
  exportTallyXmlAndRecord: (fromDate: string, toDate: string, actor: string) => { xml: string; voucherCount: number; fileName: string };
  saveDashboardPreference: (patch: Partial<IDashboardViewPreference>) => void;
  addCustomReportTemplate: (tpl: Omit<ICustomReportTemplate, 'id' | 'createdAt'>) => void;

  // School Demo Helper
  collectSchoolDemoPayment: (studentId: string, amount: number, mode: PaymentMode, refNo: string, collectedBy: string) => void;
}

function nowIso(): string {
  return new Date().toISOString();
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function buildInitialRCData() {
  const campus = useWebCampusStore.getState();
  return buildRCFinanceSeedFromCampus({
    students: campus.students,
    complaints: campus.complaints,
    teachers: SEED_TEACHERS,
    substitutes: SEED_SUBSTITUTES,
    staffRoster: campus.staffRoster,
  });
}

const initialSeed = buildInitialRCData();
const initialFYSeed = seedFinancialYearWithPeriods({
  tenantId: DEFAULT_RC_FINANCE_SETTINGS.tenantId,
  startYear: 2026,
  isCurrent: true,
});
const INITIAL_FY: IFinancialYear = { ...initialFYSeed.financialYear, id: 'fy-2026-27' };
const INITIAL_PERIODS: IAccountingPeriod[] = initialFYSeed.periods.map((p, idx) => ({
  ...p,
  id: `prd-2026-${idx + 1}`,
  financialYearId: INITIAL_FY.id,
}));

const INITIAL_SCHOOL_ACCOUNTS: IStudentFeeAccount[] = [
  {
    id: 'edu-fa-1',
    tenantId: 'tenant-edu',
    studentId: 'stu-101',
    admissionNo: 'SCH-2026-042',
    rollNo: '10-A-01',
    studentName: 'Aria Montgomery',
    academicYear: '2026-27',
    classOrYear: 'Grade 10',
    stream: 'STEM',
    section: 'Section A',
    parentName: 'Eleanor Montgomery',
    parentPhone: '+1 (555) 234-8901',
    isHosteller: false,
    assignedFeePlanName: 'Grade 10 Standard Tuition & Lab',
    currency: 'USD',
    totalDemand: 2400,
    totalConcessions: 0,
    totalBilled: 2400,
    totalCollected: 1950,
    totalRefunded: 0,
    totalOutstanding: 450,
    advanceCredit: 0,
    overdueAmount: 0,
    securityDepositHeld: 0,
    nextDueDate: '2026-11-30',
    lastPaymentDate: '2026-08-14',
    status: 'PARTIAL',
    activeScholarshipNames: [],
    holdFlags: { examAdmitCardHold: false, reportCardHold: false, outingNonEmergencyHold: false },
    admissionsSynced: false,
    internalNotes: [],
    versionLock: 1,
  },
  {
    id: 'edu-fa-2',
    tenantId: 'tenant-edu',
    studentId: 'stu-102',
    admissionNo: 'SCH-2026-018',
    rollNo: '10-A-02',
    studentName: 'Benjamin Hayes',
    academicYear: '2026-27',
    classOrYear: 'Grade 10',
    stream: 'STEM',
    section: 'Section A',
    parentName: 'Thomas Hayes',
    parentPhone: '+1 (555) 341-2900',
    isHosteller: false,
    assignedFeePlanName: 'Grade 10 Standard Tuition & Lab',
    currency: 'USD',
    totalDemand: 2400,
    totalConcessions: 0,
    totalBilled: 2400,
    totalCollected: 2400,
    totalRefunded: 0,
    totalOutstanding: 0,
    advanceCredit: 0,
    overdueAmount: 0,
    securityDepositHeld: 0,
    lastPaymentDate: '2026-11-02',
    status: 'PAID',
    activeScholarshipNames: [],
    holdFlags: { examAdmitCardHold: false, reportCardHold: false, outingNonEmergencyHold: false },
    admissionsSynced: false,
    internalNotes: [],
    versionLock: 1,
  },
  {
    id: 'edu-fa-3',
    tenantId: 'tenant-edu',
    studentId: 'stu-103',
    admissionNo: 'SCH-2026-077',
    rollNo: '10-A-03',
    studentName: 'Chloe Vance',
    academicYear: '2026-27',
    classOrYear: 'Grade 10',
    stream: 'Business',
    section: 'Section A',
    parentName: 'Robert Vance',
    parentPhone: '+1 (555) 872-3310',
    isHosteller: false,
    assignedFeePlanName: 'Grade 10 Standard Tuition & Lab',
    currency: 'USD',
    totalDemand: 2400,
    totalConcessions: 0,
    totalBilled: 2400,
    totalCollected: 1200,
    totalRefunded: 0,
    totalOutstanding: 1200,
    advanceCredit: 0,
    overdueAmount: 1200,
    securityDepositHeld: 0,
    nextDueDate: '2026-10-15',
    lastPaymentDate: '2026-06-20',
    status: 'OVERDUE',
    activeScholarshipNames: [],
    holdFlags: { examAdmitCardHold: true, reportCardHold: false, outingNonEmergencyHold: false },
    admissionsSynced: false,
    internalNotes: [],
    versionLock: 1,
  },
];

export const useFinanceStore = create<FinanceStoreState>()(
  persist(
    (set, get) => ({
      settings: DEFAULT_RC_FINANCE_SETTINGS,
      glAccounts: SEED_GL_ACCOUNTS,
      financialYears: [INITIAL_FY],
      accountingPeriods: INITIAL_PERIODS,
      feeHeads: SEED_FEE_HEADS,
      feePlans: SEED_FEE_PLANS,
      accounts: initialSeed.accounts,
      invoices: initialSeed.invoices,
      payments: initialSeed.payments,
      ledgerEntries: initialSeed.ledgerEntries,
      scholarshipSchemes: SEED_SCHOLARSHIP_SCHEMES,
      concessions: initialSeed.concessions,
      refunds: initialSeed.refunds,
      vendors: SEED_VENDORS,
      purchaseRequisitions: initialSeed.purchaseRequisitions,
      purchaseOrders: initialSeed.purchaseOrders,
      grns: initialSeed.grns,
      expenseBills: initialSeed.expenseBills,
      budgets: SEED_BUDGETS,
      pettyCashFunds: initialSeed.pettyCashFunds,
      staffAdvances: initialSeed.staffAdvances,
      salaryStructures: initialSeed.salaryStructures,
      payrollRuns: initialSeed.payrollRuns,
      journals: initialSeed.journals,
      bankAccounts: SEED_BANK_ACCOUNTS,
      bankStatementLines: initialSeed.bankStatementLines,
      cashierShifts: initialSeed.cashierShifts,
      tallyExports: [],
      dunningLogs: [],
      collectionFollowUps: [],
      feeDisputes: [],
      hostelCharges: [],
      messDiningLogs: [
        {
          id: 'mes-seed-1',
          tenantId: DEFAULT_RC_FINANCE_SETTINGS.tenantId,
          monthKey: '2026-11',
          hostelBlockName: 'All Hostels',
          activeHostellers: 340,
          mealsServed: 38200,
          guestMealsCount: 120,
          guestMealRevenue: 14400,
          messPlanBilledRevenue: 1190000,
          foodPurchaseCost: 942000,
          wastageKg: 145,
          wastageCost: 17400,
          notes: 'Monthly residential kitchen procurement & meal count',
          recordedBy: 'Mess Superintendent',
          recordedAt: '2026-11-30',
        },
      ],
      transportRoutes: [
        {
          id: 'trn-seed-1',
          tenantId: DEFAULT_RC_FINANCE_SETTINGS.tenantId,
          routeCode: 'RT-01',
          routeName: 'City Center – Campus Express',
          vehicleNumber: 'OD-02-AB-4410',
          driverName: 'Ramesh Nayak',
          assignedStudents: 48,
          monthlyFeeCollected: 120000,
          driverSalaryAllocated: 24000,
          fuelExpense: 36000,
          repairsAndMaintenance: 6500,
          insuranceAndPermitCost: 4500,
          vehicleDepreciation: 12000,
          active: true,
        },
      ],
      depositLedgers: [],
      grantsAndDonations: [
        {
          id: 'gr-seed-1',
          tenantId: DEFAULT_RC_FINANCE_SETTINGS.tenantId,
          referenceNo: 'GRN-RC-2026-01',
          fundType: 'GOVERNMENT_GRANT',
          donorName: 'State Higher Education Science Modernization Grant',
          purpose: 'AI & Physics Laboratory Equipment Upgrade',
          isConditional: true,
          sanctionedAmount: 1500000,
          receivedAmount: 1500000,
          utilizedAmount: 350000,
          balanceAmount: 1150000,
          receivedDate: '2026-07-15',
          glAccountCode: '2400',
          status: 'ACTIVE',
        },
      ],
      fixedAssets: [
        {
          id: 'fa-seed-1',
          tenantId: DEFAULT_RC_FINANCE_SETTINGS.tenantId,
          assetCode: 'FA-IT-001',
          name: 'Computer Lab Workstations (40 Units)',
          category: 'COMPUTERS',
          acquisitionDate: '2026-04-15',
          cost: 2400000,
          salvageValue: 120000,
          usefulLifeYears: 4,
          depreciationMethod: 'SLM',
          annualRatePct: 25,
          accumulatedDepreciation: 285000,
          netBookValue: 2115000,
          glAssetCode: '1502',
          location: 'Academic Block — Lab 2',
          status: 'ACTIVE',
        },
        {
          id: 'fa-seed-2',
          tenantId: DEFAULT_RC_FINANCE_SETTINGS.tenantId,
          assetCode: 'FA-VEH-001',
          name: 'Campus Shuttle Bus (OD-02-AB-4410)',
          category: 'VEHICLE',
          acquisitionDate: '2025-06-01',
          cost: 2800000,
          salvageValue: 280000,
          usefulLifeYears: 8,
          depreciationMethod: 'WDV',
          annualRatePct: 15,
          accumulatedDepreciation: 420000,
          netBookValue: 2380000,
          glAssetCode: '1507',
          location: 'Transport Bay #1',
          status: 'ACTIVE',
        },
      ],
      inventoryItems: [
        {
          id: 'inv-seed-1',
          tenantId: DEFAULT_RC_FINANCE_SETTINGS.tenantId,
          itemCode: 'STR-MESS-01',
          name: 'Basmati Rice & Dal Dry Rations',
          category: 'MESS_PROVISIONS',
          unit: 'Kg',
          quantityOnHand: 420,
          reorderLevel: 150,
          unitCost: 85,
          totalValue: 35700,
          glExpenseCode: '5202',
          active: true,
        },
        {
          id: 'inv-seed-2',
          tenantId: DEFAULT_RC_FINANCE_SETTINGS.tenantId,
          itemCode: 'STR-LAB-01',
          name: 'Chemistry Lab Reagents & Glassware',
          category: 'LAB_CONSUMABLES',
          unit: 'Packs',
          quantityOnHand: 18,
          reorderLevel: 20,
          unitCost: 1200,
          totalValue: 21600,
          glExpenseCode: '5301',
          active: true,
        },
      ],
      auditLogs: initialSeed.auditLogs,
      customReports: [
        { id: 'cr-1', name: 'Monthly Hostel & Mess Collection Summary', source: 'FEES', columns: ['ReceiptNo', 'Student', 'HostelBlock', 'Mode', 'Amount'], createdBy: 'College Bursar', createdAt: '2026-11-01' },
      ],
      dashboardPreference: {
        hiddenWidgets: [],
        widgetOrder: ['KPI_GRID', 'CHARTS_REVENUE', 'ALERTS_RADAR', 'AGEING_BREAKDOWN', 'AI_ASSISTANT'],
        defaultRange: 'TERM',
      },
      schoolAccounts: INITIAL_SCHOOL_ACCOUNTS,

      // =========================================================================
      // CROSS-MODULE SYNCHRONIZATION (Admissions, Warden Complaints, Mess Rebate)
      // =========================================================================
      syncCrossModuleData: () => {
        const st = get();
        const admState = useCollegeAdmissionsStore.getState();
        const campusState = useWebCampusStore.getState();

        let admissionsSynced = 0;
        let complaintsSynced = 0;
        let messRebatesFound = 0;

        let nextAccounts = [...st.accounts];
        let nextInvoices = [...st.invoices];
        let nextPayments = [...st.payments];
        let nextLedger = [...st.ledgerEntries];
        let nextJournals = [...st.journals];
        let nextExpenses = [...st.expenseBills];
        let nextConcessions = [...st.concessions];
        let nextRecSeq = st.settings.receiptSequence;
        let nextInvSeq = st.settings.invoiceSequence;
        let nextVchSeq = st.settings.voucherSequence;
        let nextExpSeq = st.settings.expenseSequence;
        const nextAudits = [...st.auditLogs];

        // 1. Sync Confirmed Admission Accounts & Successful Payments (strict idempotency!)
        for (const conf of admState.confirmedStudentAccounts) {
          const existingAcc = nextAccounts.find((a) => a.studentId === conf.studentId || a.admissionNo === conf.admissionNo);
          const totalFee =
            conf.manualTotalFeeINR && conf.manualTotalFeeINR > 0
              ? conf.manualTotalFeeINR
              : conf.stream === 'SCIENCE'
                ? 185000
                : conf.stream === 'COMMERCE'
                  ? 145000
                  : 125000;
          const resolvedClass = conf.className || '1st Year';

          if (!existingAcc) {
            nextInvSeq += 1;
            const invNo = `${st.settings.invoicePrefix}-${nextInvSeq}`;
            const newAcc: IStudentFeeAccount = {
              id: `fa-${conf.studentId}`,
              tenantId: st.settings.tenantId,
              studentId: conf.studentId,
              admissionNo: conf.admissionNo,
              rollNo: conf.rollNo,
              studentName: conf.name,
              academicYear: st.settings.academicYear,
              classOrYear: resolvedClass,
              stream: conf.stream,
              section: conf.section,
              parentName: conf.parentLogin,
              parentPhone: '+91 9800000000',
              parentEmail: conf.parentLogin,
              isHosteller: Boolean(conf.hostelRoom),
              hostelBlockName: conf.hostelRoom ? conf.hostelRoom.split(' Rm ')[0] : undefined,
              roomNumber: conf.hostelRoom ? conf.hostelRoom.split(' Rm ')[1] : undefined,
              currency: 'INR',
              totalDemand: totalFee,
              totalConcessions: 0,
              totalBilled: totalFee,
              totalCollected: 0,
              totalRefunded: 0,
              totalOutstanding: totalFee,
              advanceCredit: 0,
              overdueAmount: 0,
              securityDepositHeld: conf.hostelRoom ? 5000 : 2000,
              nextDueDate: '2026-12-15',
              status: 'PENDING',
              activeScholarshipNames: [],
              holdFlags: { examAdmitCardHold: false, reportCardHold: false, outingNonEmergencyHold: false },
              admissionsSynced: true,
              internalNotes: [],
              versionLock: 1,
            };
            nextAccounts.unshift(newAcc);
            nextInvoices.unshift({
              id: `inv-${conf.studentId}`,
              tenantId: st.settings.tenantId,
              invoiceNo: invNo,
              cycleKey: 'ADMISSION-INITIAL-DEMAND',
              kind: 'STANDARD',
              studentId: conf.studentId,
              studentName: conf.name,
              rollNo: conf.rollNo,
              academicYear: st.settings.academicYear,
              termLabel: 'Newly Admitted Annual Demand',
              currency: 'INR',
              issueDate: conf.confirmedAt.slice(0, 10) || todayStr(),
              dueDate: '2026-12-15',
              lineItems: [
                {
                  id: `li-adm-${conf.studentId}`,
                  feeHeadId: 'fh-tuition',
                  feeHeadCode: 'TUI',
                  feeHeadName: 'Tuition & Academic Fees',
                  category: 'ACADEMIC',
                  description: `+2 ${conf.stream} Annual Demand`,
                  grossAmount: totalFee,
                  concessionAmount: 0,
                  taxAmount: 0,
                  netAmount: totalFee,
                  paidAmount: 0,
                  balanceAmount: totalFee,
                  glAccountId: 'gl-inc-tuition',
                },
              ],
              grossAmount: totalFee,
              concessionAmount: 0,
              taxAmount: 0,
              lateFineAmount: 0,
              totalAmount: totalFee,
              paidAmount: 0,
              balanceAmount: totalFee,
              status: 'ISSUED',
              createdBy: 'Admissions Sync',
              createdAt: nowIso(),
              versionLock: 1,
            });
          } else if (
            conf.manualTotalFeeINR &&
            conf.manualTotalFeeINR > 0 &&
            (existingAcc.totalDemand !== totalFee || existingAcc.classOrYear !== resolvedClass)
          ) {
            const nextOutstanding = Math.max(0, totalFee - existingAcc.totalConcessions - existingAcc.totalCollected);
            const nextOverdue =
              existingAcc.nextDueDate && existingAcc.nextDueDate < todayStr() && nextOutstanding > 0
                ? nextOutstanding
                : 0;
            const nextStatus =
              nextOutstanding === 0
                ? 'PAID'
                : nextOverdue > 0
                  ? 'OVERDUE'
                  : existingAcc.totalCollected > 0
                    ? 'PARTIAL'
                    : 'PENDING';
            nextAccounts = nextAccounts.map((a) =>
              a.id === existingAcc.id
                ? {
                    ...a,
                    classOrYear: resolvedClass,
                    totalDemand: totalFee,
                    totalBilled: totalFee,
                    totalOutstanding: nextOutstanding,
                    overdueAmount: nextOverdue,
                    status: nextStatus,
                  }
                : a
            );
            nextInvoices = nextInvoices.map((inv) =>
              inv.id === `inv-${conf.studentId}`
                ? {
                    ...inv,
                    grossAmount: totalFee,
                    totalAmount: totalFee,
                    balanceAmount: Math.max(0, totalFee - inv.paidAmount),
                    status: Math.max(0, totalFee - inv.paidAmount) === 0 ? 'PAID' : inv.paidAmount > 0 ? 'PARTIAL' : 'ISSUED',
                  }
                : inv
            );
          }
        }

        for (const admPay of admState.payments) {
          if (admPay.status !== 'SUCCESSFUL') continue;
          const idemKey = `ADM-SYNC-${admPay.id}`;
          if (nextPayments.some((p) => p.idempotencyKey === idemKey)) continue;

          const app = admState.applications.find((a) => a.id === admPay.applicationId);
          const matchedAccIdx = nextAccounts.findIndex(
            (a) =>
              (app?.confirmedStudentId && a.studentId === app.confirmedStudentId) ||
              (app?.admissionNo && a.admissionNo === app.admissionNo) ||
              a.studentName.toLowerCase() === admPay.studentName.toLowerCase()
          );
          if (matchedAccIdx < 0) continue;

          const acc = nextAccounts[matchedAccIdx];
          nextRecSeq += 1;
          nextVchSeq += 1;
          const recNo = admPay.receiptNo || `${st.settings.receiptPrefix}-${nextRecSeq}`;
          const vNo = `${st.settings.voucherPrefix}-${nextVchSeq}`;
          const pId = `pay-adm-${admPay.id}`;

          const netPaid = Math.max(0, admPay.paidINR - admPay.refundedINR);
          nextPayments.unshift({
            id: pId,
            tenantId: st.settings.tenantId,
            idempotencyKey: idemKey,
            receiptNo: recNo,
            voucherNo: vNo,
            studentId: acc.studentId,
            studentName: acc.studentName,
            rollNo: acc.rollNo,
            parentName: acc.parentName,
            source: 'ADMISSIONS',
            sourceRefId: admPay.id,
            currency: 'INR',
            mode: (admPay.mode as PaymentMode) || 'UPI',
            amount: netPaid,
            allocatedAmount: netPaid,
            unallocatedAdvance: 0,
            allocations: [{ invoiceId: `inv-${acc.studentId}`, invoiceNo: recNo, feeHeadId: 'fh-tuition', feeHeadName: admPay.feeHead.replace(/_/g, ' '), amountApplied: netPaid }],
            referenceNo: admPay.transactionRef || admPay.receiptNo || admPay.id,
            bankAccountId: 'bnk-hdfc',
            gatewayReconciled: true,
            status: 'SUCCESSFUL',
            refundedAmount: admPay.refundedINR,
            collectedBy: 'Admissions Gateway',
            collectedAt: admPay.createdAt,
            qrVerificationToken: generateReceiptVerificationToken(st.settings.tenantId, recNo, netPaid, acc.studentId),
          });

          const newCol = fromMinorUnits(toMinorUnits(acc.totalCollected) + toMinorUnits(netPaid));
          const newOut = Math.max(0, fromMinorUnits(toMinorUnits(acc.totalOutstanding) - toMinorUnits(netPaid)));
          const newSec = admPay.feeHead === 'SECURITY_DEPOSIT' ? acc.securityDepositHeld + netPaid : acc.securityDepositHeld;
          nextAccounts[matchedAccIdx] = {
            ...acc,
            totalCollected: newCol,
            totalOutstanding: newOut,
            securityDepositHeld: newSec,
            admissionsSynced: true,
            lastPaymentDate: admPay.createdAt.slice(0, 10),
            status: newOut === 0 ? 'PAID' : 'PARTIAL',
          };

          nextLedger.unshift({
            id: `ldg-adm-${admPay.id}`,
            tenantId: st.settings.tenantId,
            studentId: acc.studentId,
            academicYear: acc.academicYear,
            date: admPay.createdAt.slice(0, 10),
            voucherNo: recNo,
            entryType: 'PAYMENT',
            feeHeadName: `Admissions Transfer — ${admPay.feeHead.replace(/_/g, ' ')}`,
            debit: 0,
            credit: netPaid,
            runningBalance: newOut,
            paymentMode: admPay.mode as PaymentMode,
            reference: admPay.transactionRef,
            status: 'POSTED',
            sourceDocId: pId,
            createdBy: 'Admissions Bridge',
          });

          const jBuilt = buildBalancedJournalEntry({
            id: `jrnl-adm-${admPay.id}`,
            tenantId: st.settings.tenantId,
            voucherNo: vNo,
            voucherType: 'RECEIPT',
            entryDate: admPay.createdAt.slice(0, 10),
            sourceModule: 'FEE_PAYMENT',
            sourceDocId: recNo,
            narration: `Admissions transfer ${admPay.feeHead} (${recNo}) for ${acc.studentName}`,
            lines: [
              { glAccountId: 'gl-bank', glAccountCode: '1010', glAccountName: 'HDFC Institutional Current A/c', debit: netPaid, credit: 0 },
              {
                glAccountId: admPay.feeHead === 'SECURITY_DEPOSIT' ? 'gl-sec-dep' : 'gl-receivables',
                glAccountCode: admPay.feeHead === 'SECURITY_DEPOSIT' ? '2010' : '1100',
                glAccountName: admPay.feeHead === 'SECURITY_DEPOSIT' ? 'Hostel & Caution Security Deposits' : 'Student Fee Receivables',
                debit: 0,
                credit: netPaid,
              },
            ],
            postedBy: 'Admissions Bridge',
          });
          if (jBuilt.ok && jBuilt.entry) nextJournals.unshift(jBuilt.entry);
          admissionsSynced += 1;
        }

        // 2. Sync Warden Maintenance Complaint Expenses (deduplicated by sourceRefId === complaint.id)
        for (const comp of campusState.complaints) {
          if (!comp.expenseINR || comp.expenseINR <= 0) continue;
          if (nextExpenses.some((eb) => eb.sourceModule === 'HOSTEL_COMPLAINT' && eb.sourceRefId === comp.id)) continue;
          nextExpSeq += 1;
          nextExpenses.unshift({
            id: `exp-hc-${comp.id}`,
            tenantId: st.settings.tenantId,
            billNumber: `${st.settings.expensePrefix}-${nextExpSeq}`,
            title: `${comp.buildingName} Rm ${comp.roomNumber}: ${comp.title}`,
            category: 'HOSTEL_MAINTENANCE',
            department: 'Hostel Operations',
            costCenter: 'CC-HOSTEL',
            hostelBlockId: comp.buildingId,
            vendorId: 'vnd-2',
            vendorName: comp.vendorName || comp.assignedTo || 'Hostel Maintenance Contractor',
            sourceModule: 'HOSTEL_COMPLAINT',
            sourceRefId: comp.id,
            vendorInvoiceNo: `HC-${comp.id.toUpperCase()}`,
            billDate: comp.submittedAt.slice(0, 10),
            dueDate: comp.deadline || todayStr(),
            grossAmount: comp.expenseINR,
            taxAmount: 0,
            tdsAmount: 0,
            netPayable: comp.expenseINR,
            paidAmount: 0,
            balanceAmount: comp.expenseINR,
            budgetId: 'bud-hostel',
            attachmentNames: [],
            description: comp.description,
            submittedBy: 'Warden Command Desk',
            status: 'SUBMITTED',
            paymentHistory: [],
            glExpenseAccountId: 'gl-exp-maint',
          });
          complaintsSynced += 1;
        }

        // 3. Detect eligible long approved leaves for Mess Rebate recommendations
        const minDays = st.settings.minimumLeaveDaysForMessRebate;
        for (const lr of campusState.leaveRequests) {
          if (lr.status !== 'WARDEN_APPROVED') continue;
          const days = Math.max(
            0,
            Math.floor((new Date(lr.toDate).getTime() - new Date(lr.fromDate).getTime()) / (1000 * 60 * 60 * 24))
          );
          if (days < minDays) continue;
          const reqNo = `REB-${lr.id}`;
          if (nextConcessions.some((c) => c.requestNo === reqNo)) continue;
          const amt = days * st.settings.dailyMessRebateINR;
          nextConcessions.unshift({
            id: `conc-${reqNo}`,
            tenantId: st.settings.tenantId,
            requestNo: reqNo,
            studentId: lr.studentId,
            studentName: lr.studentName,
            rollNo: lr.rollNo,
            schemeName: `Mess Rebate (${days} Approved Leave Days)`,
            type: 'MESS_REBATE',
            requestedAmount: amt,
            approvedAmount: 0,
            reason: `Approved ${lr.leaveType} leave ${lr.fromDate} to ${lr.toDate}`,
            status: 'PENDING_VERIFICATION',
            requestedBy: 'Warden Mess Sync',
            requestedAt: todayStr(),
            appliedToLedger: false,
          });
          messRebatesFound += 1;
        }

        if (admissionsSynced + complaintsSynced + messRebatesFound > 0) {
          nextAudits.unshift({
            id: `faud-${Date.now()}`,
            tenantId: st.settings.tenantId,
            timestamp: nowIso().slice(0, 16).replace('T', ' '),
            actor: 'Finance Sync Engine',
            actorRole: 'SYSTEM',
            module: 'CROSS_MODULE_SYNC',
            action: 'SYNC_COMPLETED',
            targetId: 'tenant-rc',
            details: `Synced ${admissionsSynced} admission payments, ${complaintsSynced} warden complaint bills, ${messRebatesFound} mess rebate recommendations.`,
          });
        }

        set({
          accounts: nextAccounts,
          invoices: nextInvoices,
          payments: nextPayments,
          ledgerEntries: nextLedger,
          journals: nextJournals,
          expenseBills: nextExpenses,
          concessions: nextConcessions,
          auditLogs: nextAudits,
          settings: {
            ...st.settings,
            receiptSequence: nextRecSeq,
            invoiceSequence: nextInvSeq,
            voucherSequence: nextVchSeq,
            expenseSequence: nextExpSeq,
          },
        });

        return { admissionsSynced, complaintsSynced, messRebatesFound };
      },

      // =========================================================================
      // FEE HEADS, PLANS & BATCH INVOICE ENGINE
      // =========================================================================
      upsertFeeHead: (head, actor = 'College Bursar') =>
        set((s) => {
          const id = head.id || `fh-${Date.now()}`;
          const full: IFeeHead = { ...head, id, tenantId: s.settings.tenantId };
          const exists = s.feeHeads.some((h) => h.id === id);
          return {
            feeHeads: exists ? s.feeHeads.map((h) => (h.id === id ? full : h)) : [full, ...s.feeHeads],
            auditLogs: [
              { id: `faud-${Date.now()}`, tenantId: s.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor, actorRole: 'RC_ACCOUNTANT', module: 'FEE_HEADS', action: exists ? 'UPDATED_FEE_HEAD' : 'CREATED_FEE_HEAD', targetId: id, details: `${full.code} — ${full.name}` },
              ...s.auditLogs,
            ],
          };
        }),

      toggleFeeHeadActive: (id) =>
        set((s) => ({
          feeHeads: s.feeHeads.map((h) => (h.id === id ? { ...h, active: !h.active } : h)),
        })),

      createFeePlan: (plan) => {
        const total = roundMoney(plan.items.reduce((acc, i) => acc + i.amount, 0));
        const val = validateInstallmentSchedule(total, plan.installments);
        if (!val.valid) return { ok: false, error: val.error };
        set((s) => {
          const id = `fp-${Date.now()}`;
          const newPlan: IFeeStructurePlan = {
            ...plan,
            id,
            tenantId: s.settings.tenantId,
            version: 1,
            totalAnnualAmount: total,
            createdAt: todayStr(),
          };
          return {
            feePlans: [newPlan, ...s.feePlans],
            auditLogs: [
              { id: `faud-${Date.now()}`, tenantId: s.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor: plan.createdBy, actorRole: 'RC_ACCOUNTANT', module: 'FEE_PLANS', action: 'CREATED_FEE_PLAN', targetId: id, details: `${newPlan.code} (${newPlan.name}) Total ${total}` },
              ...s.auditLogs,
            ],
          };
        });
        return { ok: true };
      },

      createNewPlanVersion: (planId, actor = 'College Bursar') =>
        set((s) => {
          const orig = s.feePlans.find((p) => p.id === planId);
          if (!orig) return s;
          const nextVer: IFeeStructurePlan = {
            ...JSON.parse(JSON.stringify(orig)),
            id: `fp-v${orig.version + 1}-${Date.now()}`,
            version: orig.version + 1,
            status: 'ACTIVE',
            effectiveFrom: todayStr(),
            createdBy: actor,
            createdAt: todayStr(),
          };
          return {
            feePlans: [nextVer, ...s.feePlans.map((p) => (p.id === planId ? { ...p, status: 'ARCHIVED' as const } : p))],
            auditLogs: [
              { id: `faud-${Date.now()}`, tenantId: s.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor, actorRole: 'RC_ACCOUNTANT', module: 'FEE_PLANS', action: 'VERSIONED_FEE_PLAN', targetId: nextVer.id, details: `New version v${nextVer.version} of ${orig.code}; existing issued invoices preserved untouched.` },
              ...s.auditLogs,
            ],
          };
        }),

      assignFeePlanToStudent: (studentId, planId, actor = 'College Bursar') =>
        set((s) => {
          const plan = s.feePlans.find((p) => p.id === planId);
          if (!plan) return s;
          return {
            accounts: s.accounts.map((a) =>
              a.studentId === studentId ? { ...a, assignedFeePlanId: plan.id, assignedFeePlanName: plan.name } : a
            ),
            auditLogs: [
              { id: `faud-${Date.now()}`, tenantId: s.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor, actorRole: 'RC_ACCOUNTANT', module: 'FEE_PLANS', action: 'ASSIGNED_PLAN', targetId: studentId, details: `Assigned ${plan.name} (v${plan.version})` },
              ...s.auditLogs,
            ],
          };
        }),

      generateBatchInvoices: (params) => {
        const st = get();
        if (!params.cycleKey.trim()) return { ok: false, createdCount: 0, skippedCount: 0, error: 'Cycle key required for duplicate prevention.' };
        const plan = params.feePlanId ? st.feePlans.find((p) => p.id === params.feePlanId) : undefined;
        const targets = st.accounts.filter((a) => {
          if (params.streamFilter !== 'ALL' && a.stream !== params.streamFilter) return false;
          if (params.scholarType === 'HOSTELLER' && !a.isHosteller) return false;
          if (params.scholarType === 'DAY_SCHOLAR' && a.isHosteller) return false;
          if (params.hostelBlockId !== 'ALL' && a.hostelBlockId !== params.hostelBlockId) return false;
          return true;
        });

        let invSeq = st.settings.invoiceSequence;
        let vchSeq = st.settings.voucherSequence;
        const createdInvoices: IFeeInvoice[] = [];
        const newLedger: IStudentLedgerEntry[] = [];
        const newJournals: IJournalEntry[] = [];
        const accountDelta: Record<string, number> = {};
        let skippedCount = 0;

        for (const acc of targets) {
          const alreadyBilled = st.invoices.some(
            (i) => i.studentId === acc.studentId && i.cycleKey === params.cycleKey && i.status !== 'CANCELLED'
          );
          if (alreadyBilled) {
            skippedCount += 1;
            continue;
          }

          const lineItems: IFeeInvoiceLineItem[] = [];
          if (params.customLineItems && params.customLineItems.length > 0) {
            for (const cli of params.customLineItems) {
              const fh = st.feeHeads.find((h) => h.id === cli.feeHeadId);
              if (!fh || cli.amount <= 0) continue;
              const taxAmt = fh.taxApplicable ? roundMoney((cli.amount * fh.taxRatePct) / 100) : 0;
              const netAmt = roundMoney(cli.amount + taxAmt);
              lineItems.push({
                id: `li-${Date.now()}-${fh.id}-${acc.studentId}`,
                feeHeadId: fh.id,
                feeHeadCode: fh.code,
                feeHeadName: fh.name,
                category: fh.category,
                description: cli.description || fh.name,
                grossAmount: cli.amount,
                concessionAmount: 0,
                taxAmount: taxAmt,
                netAmount: netAmt,
                paidAmount: 0,
                balanceAmount: netAmt,
                glAccountId: fh.glAccountId,
              });
            }
          } else if (plan) {
            for (const item of plan.items) {
              const taxAmt = item.taxRatePct > 0 ? roundMoney((item.amount * item.taxRatePct) / 100) : 0;
              const netAmt = roundMoney(item.amount + taxAmt);
              lineItems.push({
                id: `li-${Date.now()}-${item.feeHeadId}-${acc.studentId}`,
                feeHeadId: item.feeHeadId,
                feeHeadCode: item.feeHeadCode,
                feeHeadName: item.feeHeadName,
                category: item.category,
                description: item.feeHeadName,
                grossAmount: item.amount,
                concessionAmount: 0,
                taxAmount: taxAmt,
                netAmount: netAmt,
                paidAmount: 0,
                balanceAmount: netAmt,
                glAccountId: 'gl-inc-tuition',
              });
            }
          }

          const totalAmt = roundMoney(lineItems.reduce((s, li) => s + li.netAmount, 0));
          if (totalAmt <= 0) {
            skippedCount += 1;
            continue;
          }

          invSeq += 1;
          vchSeq += 1;
          const invoiceNo = `${st.settings.invoicePrefix}-${invSeq}`;
          const invId = `inv-${Date.now()}-${invSeq}`;
          const grossSum = roundMoney(lineItems.reduce((s, li) => s + li.grossAmount, 0));
          const taxSum = roundMoney(lineItems.reduce((s, li) => s + li.taxAmount, 0));

          createdInvoices.push({
            id: invId,
            tenantId: st.settings.tenantId,
            invoiceNo,
            cycleKey: params.cycleKey,
            kind: 'BULK',
            studentId: acc.studentId,
            studentName: acc.studentName,
            rollNo: acc.rollNo,
            academicYear: st.settings.academicYear,
            termLabel: params.termLabel,
            feePlanId: plan?.id,
            currency: st.settings.currency,
            issueDate: params.issueDate,
            dueDate: params.dueDate,
            lineItems,
            grossAmount: grossSum,
            concessionAmount: 0,
            taxAmount: taxSum,
            lateFineAmount: 0,
            totalAmount: totalAmt,
            paidAmount: 0,
            balanceAmount: totalAmt,
            status: 'ISSUED',
            createdBy: params.actor,
            createdAt: nowIso(),
            versionLock: 1,
          });

          accountDelta[acc.studentId] = totalAmt;
          const nextBal = fromMinorUnits(toMinorUnits(acc.totalOutstanding) + toMinorUnits(totalAmt));
          newLedger.push({
            id: `ldg-${invId}`,
            tenantId: st.settings.tenantId,
            studentId: acc.studentId,
            academicYear: acc.academicYear,
            date: params.issueDate,
            voucherNo: invoiceNo,
            entryType: 'INVOICE',
            feeHeadName: params.termLabel,
            termLabel: params.termLabel,
            debit: totalAmt,
            credit: 0,
            runningBalance: nextBal,
            status: 'POSTED',
            sourceDocId: invId,
            createdBy: params.actor,
          });

          const jBuilt = buildBalancedJournalEntry({
            id: `jrnl-${invId}`,
            tenantId: st.settings.tenantId,
            voucherNo: `${st.settings.voucherPrefix}-${vchSeq}`,
            voucherType: 'SALES',
            entryDate: params.issueDate,
            sourceModule: 'FEE_INVOICE',
            sourceDocId: invoiceNo,
            narration: `Batch invoice ${invoiceNo} (${params.termLabel}) for ${acc.studentName}`,
            lines: [
              { glAccountId: 'gl-receivables', glAccountCode: '1100', glAccountName: 'Student Fee Receivables', debit: totalAmt, credit: 0 },
              { glAccountId: 'gl-inc-tuition', glAccountCode: '4001', glAccountName: 'Tuition & Academic Fees Income', debit: 0, credit: totalAmt },
            ],
            postedBy: params.actor,
          });
          if (jBuilt.ok && jBuilt.entry) newJournals.push(jBuilt.entry);
        }

        set({
          invoices: [...createdInvoices, ...st.invoices],
          ledgerEntries: [...newLedger, ...st.ledgerEntries],
          journals: [...newJournals, ...st.journals],
          accounts: st.accounts.map((a) => {
            const addAmt = accountDelta[a.studentId];
            if (!addAmt) return a;
            const nextBilled = fromMinorUnits(toMinorUnits(a.totalBilled) + toMinorUnits(addAmt));
            const nextOut = fromMinorUnits(toMinorUnits(a.totalOutstanding) + toMinorUnits(addAmt));
            return {
              ...a,
              totalDemand: fromMinorUnits(toMinorUnits(a.totalDemand) + toMinorUnits(addAmt)),
              totalBilled: nextBilled,
              totalOutstanding: nextOut,
              nextDueDate: params.dueDate,
              status: a.totalCollected > 0 ? 'PARTIAL' : 'PENDING',
            };
          }),
          settings: { ...st.settings, invoiceSequence: invSeq, voucherSequence: vchSeq },
          auditLogs: [
            { id: `faud-${Date.now()}`, tenantId: st.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor: params.actor, actorRole: 'RC_ACCOUNTANT', module: 'INVOICES', action: 'BATCH_INVOICE_GENERATED', targetId: params.cycleKey, details: `Issued ${createdInvoices.length} invoices, skipped ${skippedCount} duplicates.` },
            ...st.auditLogs,
          ],
        });

        return { ok: true, createdCount: createdInvoices.length, skippedCount };
      },

      generateSingleInvoice: (params) => {
        const st = get();
        const acc = st.accounts.find((a) => a.studentId === params.studentId);
        if (!acc) return { ok: false, error: 'Student financial profile not found.' };
        const lineItems: IFeeInvoiceLineItem[] = params.items
          .map((it) => {
            const fh = st.feeHeads.find((h) => h.id === it.feeHeadId);
            if (!fh || it.amount <= 0) return null;
            const taxAmt = fh.taxApplicable ? roundMoney((it.amount * fh.taxRatePct) / 100) : 0;
            const netAmt = roundMoney(it.amount + taxAmt);
            return {
              id: `li-${Date.now()}-${fh.id}`,
              feeHeadId: fh.id,
              feeHeadCode: fh.code,
              feeHeadName: fh.name,
              category: fh.category,
              description: it.description || fh.name,
              grossAmount: it.amount,
              concessionAmount: 0,
              taxAmount: taxAmt,
              netAmount: netAmt,
              paidAmount: 0,
              balanceAmount: netAmt,
              glAccountId: fh.glAccountId,
            };
          })
          .filter(Boolean) as IFeeInvoiceLineItem[];

        const totalAmt = roundMoney(lineItems.reduce((s, l) => s + l.netAmount, 0));
        if (totalAmt <= 0) return { ok: false, error: 'Add at least one fee head with amount > 0.' };

        const invSeq = st.settings.invoiceSequence + 1;
        const vchSeq = st.settings.voucherSequence + 1;
        const invoiceNo = `${st.settings.invoicePrefix}-${invSeq}`;
        const invId = `inv-s-${Date.now()}`;
        const issueDate = todayStr();

        const inv: IFeeInvoice = {
          id: invId,
          tenantId: st.settings.tenantId,
          invoiceNo,
          cycleKey: `ADHOC-${Date.now()}`,
          kind: params.kind,
          studentId: acc.studentId,
          studentName: acc.studentName,
          rollNo: acc.rollNo,
          academicYear: acc.academicYear,
          termLabel: params.termLabel,
          currency: st.settings.currency,
          issueDate,
          dueDate: params.dueDate,
          lineItems,
          grossAmount: roundMoney(lineItems.reduce((s, l) => s + l.grossAmount, 0)),
          concessionAmount: 0,
          taxAmount: roundMoney(lineItems.reduce((s, l) => s + l.taxAmount, 0)),
          lateFineAmount: 0,
          totalAmount: totalAmt,
          paidAmount: 0,
          balanceAmount: totalAmt,
          status: 'ISSUED',
          createdBy: params.actor,
          createdAt: nowIso(),
          versionLock: 1,
        };

        const nextOut = fromMinorUnits(toMinorUnits(acc.totalOutstanding) + toMinorUnits(totalAmt));
        const jBuilt = buildBalancedJournalEntry({
          id: `jrnl-${invId}`,
          tenantId: st.settings.tenantId,
          voucherNo: `${st.settings.voucherPrefix}-${vchSeq}`,
          voucherType: 'SALES',
          entryDate: issueDate,
          sourceModule: 'FEE_INVOICE',
          sourceDocId: invoiceNo,
          narration: `Invoice ${invoiceNo} (${params.termLabel}) for ${acc.studentName}`,
          lines: [
            { glAccountId: 'gl-receivables', glAccountCode: '1100', glAccountName: 'Student Fee Receivables', debit: totalAmt, credit: 0 },
            { glAccountId: 'gl-inc-tuition', glAccountCode: '4001', glAccountName: 'Tuition & Academic Fees Income', debit: 0, credit: totalAmt },
          ],
          postedBy: params.actor,
        });

        set({
          invoices: [inv, ...st.invoices],
          journals: jBuilt.ok && jBuilt.entry ? [jBuilt.entry, ...st.journals] : st.journals,
          ledgerEntries: [
            {
              id: `ldg-${invId}`,
              tenantId: st.settings.tenantId,
              studentId: acc.studentId,
              academicYear: acc.academicYear,
              date: issueDate,
              voucherNo: invoiceNo,
              entryType: 'INVOICE',
              feeHeadName: params.termLabel,
              debit: totalAmt,
              credit: 0,
              runningBalance: nextOut,
              status: 'POSTED',
              sourceDocId: invId,
              createdBy: params.actor,
            },
            ...st.ledgerEntries,
          ],
          accounts: st.accounts.map((a) =>
            a.studentId === acc.studentId
              ? {
                  ...a,
                  totalDemand: fromMinorUnits(toMinorUnits(a.totalDemand) + toMinorUnits(totalAmt)),
                  totalBilled: fromMinorUnits(toMinorUnits(a.totalBilled) + toMinorUnits(totalAmt)),
                  totalOutstanding: nextOut,
                  nextDueDate: params.dueDate,
                  status: a.totalCollected > 0 ? 'PARTIAL' : 'PENDING',
                }
              : a
          ),
          settings: { ...st.settings, invoiceSequence: invSeq, voucherSequence: vchSeq },
        });
        return { ok: true, invoiceNo };
      },

      cancelDraftOrUnpaidInvoice: (invoiceId, reason, actor) => {
        const st = get();
        const inv = st.invoices.find((i) => i.id === invoiceId);
        if (!inv) return { ok: false, error: 'Invoice not found' };
        if (inv.paidAmount > 0) return { ok: false, error: 'Cannot cancel a partially/fully paid invoice. Issue a Credit Note instead.' };
        set({
          invoices: st.invoices.map((i) => (i.id === invoiceId ? { ...i, status: 'CANCELLED', balanceAmount: 0, cancelledReason: reason } : i)),
          accounts: st.accounts.map((a) => {
            if (a.studentId !== inv.studentId) return a;
            const nextOut = Math.max(0, fromMinorUnits(toMinorUnits(a.totalOutstanding) - toMinorUnits(inv.totalAmount)));
            return {
              ...a,
              totalBilled: Math.max(0, fromMinorUnits(toMinorUnits(a.totalBilled) - toMinorUnits(inv.totalAmount))),
              totalOutstanding: nextOut,
              status: nextOut === 0 ? 'PAID' : a.status,
            };
          }),
          auditLogs: [
            { id: `faud-${Date.now()}`, tenantId: st.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor, actorRole: 'RC_ACCOUNTANT', module: 'INVOICES', action: 'INVOICE_CANCELLED', targetId: invoiceId, details: `${inv.invoiceNo} cancelled: ${reason}` },
            ...st.auditLogs,
          ],
        });
        return { ok: true };
      },

      // =========================================================================
      // PAYMENT COLLECTION, SPLIT ALLOCATIONS, CHEQUE LIFECYCLE & REVERSALS
      // =========================================================================
      collectPayment: (params) => {
        const st = get();
        const dateToday = todayStr();
        if (st.settings.lockedDayCloseDates.includes(dateToday)) {
          return { ok: false, error: `Day register for ${dateToday} is LOCKED. Unlock with authorization before collecting fees.` };
        }
        const idemKey = params.idempotencyKey || `idem-${params.studentId}-${params.mode}-${Math.floor(Date.now() / 5000)}`;
        const dup = st.payments.find((p) => p.idempotencyKey === idemKey);
        if (dup) {
          return { ok: true, duplicate: true, receiptNo: dup.receiptNo, payment: dup };
        }

        const acc = st.accounts.find((a) => a.studentId === params.studentId);
        if (!acc) return { ok: false, error: 'Student fee account not found.' };

        const studentInvoices = st.invoices.filter((i) => i.studentId === acc.studentId && i.status !== 'CANCELLED');
        const allocRes = allocatePaymentAcrossInvoices({
          amount: params.amount,
          invoices: studentInvoices,
          manualAllocations: params.manualAllocations,
        });
        if (!allocRes.ok) return { ok: false, error: allocRes.error };

        const recSeq = st.settings.receiptSequence + 1;
        const vchSeq = st.settings.voucherSequence + 1;
        const receiptNo = `${st.settings.receiptPrefix}-${recSeq}`;
        const voucherNo = `${st.settings.voucherPrefix}-${vchSeq}`;
        const payId = `pay-${Date.now()}-${recSeq}`;
        const qrToken = generateReceiptVerificationToken(st.settings.tenantId, receiptNo, params.amount, acc.studentId);

        const isChequePending = params.mode === 'CHEQUE' || params.mode === 'DD';
        const status: IPaymentTransaction['status'] = isChequePending ? 'PENDING_CLEARANCE' : 'SUCCESSFUL';
        const openShift = st.cashierShifts.find((s) => s.status === 'OPEN');

        let journalEntry: IJournalEntry | undefined;
        if (!isChequePending) {
          const jLines: IJournalLine[] = [
            {
              glAccountId: params.mode === 'CASH' ? 'gl-cash' : 'gl-bank',
              glAccountCode: params.mode === 'CASH' ? '1001' : '1010',
              glAccountName: params.mode === 'CASH' ? 'Cash in Hand (Counter #1)' : 'HDFC Institutional Current A/c',
              debit: params.amount,
              credit: 0,
            },
            ...(allocRes.allocatedAmount > 0
              ? [{ glAccountId: 'gl-receivables', glAccountCode: '1100', glAccountName: 'Student Fee Receivables', debit: 0, credit: allocRes.allocatedAmount }]
              : []),
            ...(allocRes.unallocatedAdvance > 0
              ? [{ glAccountId: 'gl-adv-fees', glAccountCode: '2020', glAccountName: 'Student Advance Fees (Unearned)', debit: 0, credit: allocRes.unallocatedAdvance }]
              : []),
          ];
          const built = buildBalancedJournalEntry({
            id: `jrnl-${payId}`,
            tenantId: st.settings.tenantId,
            voucherNo,
            voucherType: 'RECEIPT',
            entryDate: dateToday,
            sourceModule: 'FEE_PAYMENT',
            sourceDocId: receiptNo,
            narration: `Receipt ${receiptNo} (${params.mode}) from ${acc.studentName} (${acc.rollNo})`,
            lines: jLines,
            postedBy: params.collectedBy,
          });
          if (built.ok && built.entry) journalEntry = built.entry;
        }

        const newPayment: IPaymentTransaction = {
          id: payId,
          tenantId: st.settings.tenantId,
          idempotencyKey: idemKey,
          receiptNo,
          voucherNo,
          studentId: acc.studentId,
          studentName: acc.studentName,
          rollNo: acc.rollNo,
          parentName: acc.parentName,
          source: params.source || 'COUNTER',
          sourceRefId: params.sourceRefId,
          currency: acc.currency,
          mode: params.mode,
          amount: roundMoney(params.amount),
          allocatedAmount: allocRes.allocatedAmount,
          unallocatedAdvance: allocRes.unallocatedAdvance,
          allocations: allocRes.allocations,
          referenceNo: params.referenceNo,
          bankAccountId: params.bankAccountId || 'bnk-hdfc',
          bankName: params.bankName,
          chequeNo: params.chequeNo,
          instrumentDate: params.instrumentDate,
          clearanceStatus: isChequePending ? 'PENDING' : undefined,
          cashDenominations: params.cashDenominations,
          gatewayReconciled: params.mode === 'PAYMENT_GATEWAY' || params.mode === 'DYNAMIC_UPI_QR',
          status,
          refundedAmount: 0,
          cashierShiftId: openShift?.id,
          collectedBy: params.collectedBy,
          collectedAt: nowIso(),
          qrVerificationToken: qrToken,
          journalEntryId: journalEntry?.id,
        };

        // Update invoices & student account if not pending cheque clearance
        const updatedInvoices = isChequePending
          ? st.invoices
          : st.invoices.map((inv) => {
              const forInv = allocRes.allocations.filter((a) => a.invoiceId === inv.id);
              if (forInv.length === 0) return inv;
              const sumApp = forInv.reduce((s, a) => s + a.amountApplied, 0);
              const nextLines = inv.lineItems.map((li) => {
                const lineApp = forInv.filter((a) => a.feeHeadId === li.feeHeadId).reduce((s, a) => s + a.amountApplied, 0);
                if (lineApp <= 0) return li;
                const np = fromMinorUnits(toMinorUnits(li.paidAmount) + toMinorUnits(lineApp));
                const nb = Math.max(0, fromMinorUnits(toMinorUnits(li.netAmount) - toMinorUnits(np)));
                return { ...li, paidAmount: np, balanceAmount: nb };
              });
              const invPaid = fromMinorUnits(toMinorUnits(inv.paidAmount) + toMinorUnits(sumApp));
              const invBal = Math.max(0, fromMinorUnits(toMinorUnits(inv.totalAmount) - toMinorUnits(invPaid)));
              return { ...inv, lineItems: nextLines, paidAmount: invPaid, balanceAmount: invBal, status: invBal === 0 ? ('PAID' as const) : ('PARTIAL' as const) };
            });

        const nextOut = isChequePending ? acc.totalOutstanding : Math.max(0, fromMinorUnits(toMinorUnits(acc.totalOutstanding) - toMinorUnits(allocRes.allocatedAmount)));
        const nextCollected = isChequePending ? acc.totalCollected : fromMinorUnits(toMinorUnits(acc.totalCollected) + toMinorUnits(params.amount));
        const nextAdv = isChequePending ? acc.advanceCredit : fromMinorUnits(toMinorUnits(acc.advanceCredit) + toMinorUnits(allocRes.unallocatedAdvance));

        const updatedAccounts = st.accounts.map((a) => {
          if (a.studentId !== acc.studentId) return a;
          if (isChequePending) return a;
          const clearsHold = nextOut <= st.settings.feeHoldThresholds.overdueAmountThreshold;
          return {
            ...a,
            totalCollected: nextCollected,
            totalOutstanding: nextOut,
            advanceCredit: nextAdv,
            overdueAmount: nextOut === 0 ? 0 : Math.min(a.overdueAmount, nextOut),
            lastPaymentDate: dateToday,
            status: nextOut === 0 ? ('PAID' as const) : ('PARTIAL' as const),
            holdFlags: clearsHold ? { ...a.holdFlags, examAdmitCardHold: false, outingNonEmergencyHold: false } : a.holdFlags,
          };
        });

        // Mirror student feesPaidINR back into useWebCampusStore so Dashboard & SIS stay 100% consistent
        if (!isChequePending) {
          useWebCampusStore.setState((cs) => ({
            students: cs.students.map((stu) => (stu.id === acc.studentId ? { ...stu, feesPaidINR: nextCollected } : stu)),
          }));
        }

        const updatedShifts = st.cashierShifts.map((sh) => {
          if (!openShift || sh.id !== openShift.id) return sh;
          const addCash = params.mode === 'CASH' ? params.amount : 0;
          const addUpi = params.mode === 'UPI' || params.mode === 'DYNAMIC_UPI_QR' ? params.amount : 0;
          const addCard = params.mode === 'CARD' ? params.amount : 0;
          const addCheque = isChequePending ? params.amount : 0;
          const addBank = !addCash && !addUpi && !addCard && !addCheque ? params.amount : 0;
          const nextSh: ICashierShift = {
            ...sh,
            cashCollected: fromMinorUnits(toMinorUnits(sh.cashCollected) + toMinorUnits(addCash)),
            upiCollected: fromMinorUnits(toMinorUnits(sh.upiCollected) + toMinorUnits(addUpi)),
            cardCollected: fromMinorUnits(toMinorUnits(sh.cardCollected) + toMinorUnits(addCard)),
            chequeCollected: fromMinorUnits(toMinorUnits(sh.chequeCollected) + toMinorUnits(addCheque)),
            bankCollected: fromMinorUnits(toMinorUnits(sh.bankCollected) + toMinorUnits(addBank)),
            receiptCount: sh.receiptCount + 1,
            expectedCash: 0,
          };
          nextSh.expectedCash = computeCashierShiftExpectedCash(nextSh);
          return nextSh;
        });

        set({
          payments: [newPayment, ...st.payments],
          invoices: updatedInvoices,
          accounts: updatedAccounts,
          cashierShifts: updatedShifts,
          journals: journalEntry ? [journalEntry, ...st.journals] : st.journals,
          ledgerEntries: [
            {
              id: `ldg-${payId}`,
              tenantId: st.settings.tenantId,
              studentId: acc.studentId,
              academicYear: acc.academicYear,
              date: dateToday,
              voucherNo: receiptNo,
              entryType: allocRes.unallocatedAdvance > 0 && allocRes.allocatedAmount === 0 ? 'ADVANCE' : 'PAYMENT',
              feeHeadName: allocRes.allocations.map((a) => `${a.feeHeadName} (${formatINRSimple(a.amountApplied, acc.currency)})`).join(', ') || 'Advance Credit',
              debit: 0,
              credit: isChequePending ? 0 : params.amount,
              runningBalance: nextOut,
              paymentMode: params.mode,
              reference: params.referenceNo,
              status: isChequePending ? 'PENDING' : 'POSTED',
              sourceDocId: payId,
              journalEntryId: journalEntry?.id,
              createdBy: params.collectedBy,
              remarks: isChequePending ? 'Cheque/DD pending bank clearance' : undefined,
            },
            ...st.ledgerEntries,
          ],
          settings: { ...st.settings, receiptSequence: recSeq, voucherSequence: vchSeq },
          auditLogs: [
            { id: `faud-${Date.now()}`, tenantId: st.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor: params.collectedBy, actorRole: params.actorRole || 'RC_ACCOUNTANT', module: 'COLLECTION', action: 'RECEIPT_ISSUED', targetId: payId, details: `${receiptNo} (${params.mode}) Amt ${params.amount} [${status}]` },
            ...st.auditLogs,
          ],
        });

        return { ok: true, duplicate: false, receiptNo, payment: newPayment };
      },

      clearPendingCheque: (paymentId, actor) => {
        const st = get();
        const pay = st.payments.find((p) => p.id === paymentId);
        if (!pay || pay.status !== 'PENDING_CLEARANCE') {
          return { ok: false, error: 'Only pending cheque/DD payments can be cleared.' };
        }
        const dateToday = todayStr();
        const acc = st.accounts.find((a) => a.studentId === pay.studentId);
        if (!acc) return { ok: false, error: 'Account missing.' };

        const jBuilt = buildBalancedJournalEntry({
          id: `jrnl-clr-${pay.id}`,
          tenantId: st.settings.tenantId,
          voucherNo: pay.voucherNo,
          voucherType: 'RECEIPT',
          entryDate: dateToday,
          sourceModule: 'FEE_PAYMENT',
          sourceDocId: pay.receiptNo,
          narration: `Cheque/DD ${pay.chequeNo || pay.referenceNo} cleared for ${pay.studentName}`,
          lines: [
            { glAccountId: 'gl-bank', glAccountCode: '1010', glAccountName: 'HDFC Institutional Current A/c', debit: pay.amount, credit: 0 },
            { glAccountId: 'gl-receivables', glAccountCode: '1100', glAccountName: 'Student Fee Receivables', debit: 0, credit: pay.amount },
          ],
          postedBy: actor,
        });

        const nextOut = Math.max(0, fromMinorUnits(toMinorUnits(acc.totalOutstanding) - toMinorUnits(pay.allocatedAmount)));
        const nextCol = fromMinorUnits(toMinorUnits(acc.totalCollected) + toMinorUnits(pay.amount));

        useWebCampusStore.setState((cs) => ({
          students: cs.students.map((stu) => (stu.id === acc.studentId ? { ...stu, feesPaidINR: nextCol } : stu)),
        }));

        set({
          payments: st.payments.map((p) => (p.id === paymentId ? { ...p, status: 'SUCCESSFUL', clearanceStatus: 'CLEARED', gatewayReconciled: true, journalEntryId: jBuilt.entry?.id } : p)),
          journals: jBuilt.ok && jBuilt.entry ? [jBuilt.entry, ...st.journals] : st.journals,
          invoices: st.invoices.map((inv) => {
            const forInv = pay.allocations.filter((a) => a.invoiceId === inv.id);
            if (forInv.length === 0) return inv;
            const sumApp = forInv.reduce((s, a) => s + a.amountApplied, 0);
            const invPaid = fromMinorUnits(toMinorUnits(inv.paidAmount) + toMinorUnits(sumApp));
            const invBal = Math.max(0, fromMinorUnits(toMinorUnits(inv.totalAmount) - toMinorUnits(invPaid)));
            return { ...inv, paidAmount: invPaid, balanceAmount: invBal, status: invBal === 0 ? 'PAID' : 'PARTIAL' };
          }),
          accounts: st.accounts.map((a) =>
            a.studentId === acc.studentId ? { ...a, totalCollected: nextCol, totalOutstanding: nextOut, lastPaymentDate: dateToday, status: nextOut === 0 ? 'PAID' : 'PARTIAL' } : a
          ),
          ledgerEntries: st.ledgerEntries.map((le) =>
            le.sourceDocId === pay.id ? { ...le, credit: pay.amount, runningBalance: nextOut, status: 'POSTED', remarks: 'Cheque/DD Cleared' } : le
          ),
          auditLogs: [
            { id: `faud-${Date.now()}`, tenantId: st.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor, actorRole: 'RC_ACCOUNTANT', module: 'CHEQUE', action: 'CHEQUE_CLEARED', targetId: pay.id, details: `Cleared ${pay.receiptNo} (${pay.referenceNo})` },
            ...st.auditLogs,
          ],
        });
        return { ok: true };
      },

      bouncePendingCheque: (paymentId, bouncePenalty, actor, reason) => {
        const st = get();
        const pay = st.payments.find((p) => p.id === paymentId);
        if (!pay || (pay.status !== 'PENDING_CLEARANCE' && pay.status !== 'SUCCESSFUL')) {
          return { ok: false, error: 'Payment not eligible for bounce processing.' };
        }
        const wasCleared = pay.status === 'SUCCESSFUL';
        const acc = st.accounts.find((a) => a.studentId === pay.studentId);
        if (!acc) return { ok: false, error: 'Account missing.' };

        const dateToday = todayStr();
        const vchSeq = st.settings.voucherSequence + 1;
        const vNo = `${st.settings.voucherPrefix}-${vchSeq}`;
        const penalty = Math.max(0, roundMoney(bouncePenalty));

        const nextOut = wasCleared
          ? fromMinorUnits(toMinorUnits(acc.totalOutstanding) + toMinorUnits(pay.allocatedAmount) + toMinorUnits(penalty))
          : fromMinorUnits(toMinorUnits(acc.totalOutstanding) + toMinorUnits(penalty));
        const nextCol = wasCleared ? Math.max(0, fromMinorUnits(toMinorUnits(acc.totalCollected) - toMinorUnits(pay.amount))) : acc.totalCollected;

        const newJournals: IJournalEntry[] = [];
        if (wasCleared) {
          const revJ = buildBalancedJournalEntry({
            id: `jrnl-bnc-${pay.id}`,
            tenantId: st.settings.tenantId,
            voucherNo: vNo,
            voucherType: 'JOURNAL',
            entryDate: dateToday,
            sourceModule: 'CHEQUE_BOUNCE',
            sourceDocId: pay.receiptNo,
            narration: `Cheque bounce reversal for ${pay.receiptNo}: ${reason}`,
            lines: [
              { glAccountId: 'gl-receivables', glAccountCode: '1100', glAccountName: 'Student Fee Receivables', debit: pay.amount, credit: 0 },
              { glAccountId: 'gl-bank', glAccountCode: '1010', glAccountName: 'HDFC Institutional Current A/c', debit: 0, credit: pay.amount },
            ],
            postedBy: actor,
          });
          if (revJ.ok && revJ.entry) newJournals.push(revJ.entry);
        }

        if (penalty > 0) {
          const penJ = buildBalancedJournalEntry({
            id: `jrnl-pen-${pay.id}`,
            tenantId: st.settings.tenantId,
            voucherNo: `${vNo}-PEN`,
            voucherType: 'DEBIT_NOTE',
            entryDate: dateToday,
            sourceModule: 'CHEQUE_BOUNCE',
            sourceDocId: pay.receiptNo,
            narration: `Cheque bounce penalty applied on ${pay.receiptNo}`,
            lines: [
              { glAccountId: 'gl-receivables', glAccountCode: '1100', glAccountName: 'Student Fee Receivables', debit: penalty, credit: 0 },
              { glAccountId: 'gl-inc-fine', glAccountCode: '4030', glAccountName: 'Late Fine & Misc Income', debit: 0, credit: penalty },
            ],
            postedBy: actor,
          });
          if (penJ.ok && penJ.entry) newJournals.push(penJ.entry);
        }

        useWebCampusStore.setState((cs) => ({
          students: cs.students.map((stu) => (stu.id === acc.studentId ? { ...stu, feesPaidINR: nextCol } : stu)),
        }));

        const addedLedger: IStudentLedgerEntry[] = [
          ...(wasCleared
            ? [
                {
                  id: `ldg-bnc-${Date.now()}`,
                  tenantId: st.settings.tenantId,
                  studentId: acc.studentId,
                  academicYear: acc.academicYear,
                  date: dateToday,
                  voucherNo: vNo,
                  entryType: 'CHEQUE_BOUNCE_REVERSAL' as const,
                  feeHeadName: `Cheque Bounce Reversal (${pay.receiptNo})`,
                  debit: pay.amount,
                  credit: 0,
                  runningBalance: fromMinorUnits(toMinorUnits(acc.totalOutstanding) + toMinorUnits(pay.amount)),
                  status: 'POSTED' as const,
                  sourceDocId: pay.id,
                  createdBy: actor,
                  remarks: reason,
                },
              ]
            : []),
          ...(penalty > 0
            ? [
                {
                  id: `ldg-pen-${Date.now() + 1}`,
                  tenantId: st.settings.tenantId,
                  studentId: acc.studentId,
                  academicYear: acc.academicYear,
                  date: dateToday,
                  voucherNo: `${vNo}-PEN`,
                  entryType: 'LATE_FINE' as const,
                  feeHeadName: 'Cheque Return / Bounce Charge',
                  debit: penalty,
                  credit: 0,
                  runningBalance: nextOut,
                  status: 'POSTED' as const,
                  sourceDocId: pay.id,
                  createdBy: actor,
                },
              ]
            : []),
        ];

        set({
          payments: st.payments.map((p) => (p.id === paymentId ? { ...p, status: 'BOUNCED', clearanceStatus: 'BOUNCED', reversalReason: reason } : p)),
          journals: [...newJournals, ...st.journals],
          ledgerEntries: [...addedLedger, ...st.ledgerEntries],
          invoices: wasCleared
            ? st.invoices.map((inv) => {
                const forInv = pay.allocations.filter((a) => a.invoiceId === inv.id);
                if (forInv.length === 0) return inv;
                const sumApp = forInv.reduce((s, a) => s + a.amountApplied, 0);
                const invPaid = Math.max(0, fromMinorUnits(toMinorUnits(inv.paidAmount) - toMinorUnits(sumApp)));
                const invBal = fromMinorUnits(toMinorUnits(inv.totalAmount) - toMinorUnits(invPaid));
                return { ...inv, paidAmount: invPaid, balanceAmount: invBal, status: 'OVERDUE' };
              })
            : st.invoices,
          accounts: st.accounts.map((a) =>
            a.studentId === acc.studentId
              ? {
                  ...a,
                  totalBilled: fromMinorUnits(toMinorUnits(a.totalBilled) + toMinorUnits(penalty)),
                  totalCollected: nextCol,
                  totalOutstanding: nextOut,
                  overdueAmount: nextOut,
                  status: 'OVERDUE',
                }
              : a
          ),
          settings: { ...st.settings, voucherSequence: vchSeq },
          auditLogs: [
            { id: `faud-${Date.now()}`, tenantId: st.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor, actorRole: 'RC_ACCOUNTANT', module: 'CHEQUE', action: 'CHEQUE_BOUNCED', targetId: pay.id, details: `${pay.receiptNo} bounced (${reason}). Penalty: ${penalty}` },
            ...st.auditLogs,
          ],
        });
        return { ok: true };
      },

      reverseReceipt: (paymentId, reason, actor, actorRole = 'RC_ACCOUNTANT') => {
        if (actorRole === 'FEE_CLERK') {
          return { ok: false, error: 'Fee Counter Clerks cannot reverse posted receipts. Requires Bursar/Principal authorization.' };
        }
        const st = get();
        const pay = st.payments.find((p) => p.id === paymentId);
        if (!pay || pay.status !== 'SUCCESSFUL') return { ok: false, error: 'Only successful receipts can be reversed.' };
        if (pay.collectedBy === actor && st.settings.makerCheckerRules.find((r) => r.actionType === 'RECEIPT_REVERSAL')?.preventSelfApproval) {
          return { ok: false, error: 'Maker-Checker rule: collector cannot reverse their own posted receipt.' };
        }
        const acc = st.accounts.find((a) => a.studentId === pay.studentId);
        if (!acc) return { ok: false, error: 'Account missing.' };
        const dateToday = todayStr();
        const vchSeq = st.settings.voucherSequence + 1;
        const vNo = `${st.settings.voucherPrefix}-${vchSeq}`;
        const nextCol = Math.max(0, fromMinorUnits(toMinorUnits(acc.totalCollected) - toMinorUnits(pay.amount)));
        const nextOut = fromMinorUnits(toMinorUnits(acc.totalOutstanding) + toMinorUnits(pay.allocatedAmount));

        const revJ = buildBalancedJournalEntry({
          id: `jrnl-rev-${pay.id}`,
          tenantId: st.settings.tenantId,
          voucherNo: vNo,
          voucherType: 'JOURNAL',
          entryDate: dateToday,
          sourceModule: 'REVERSAL',
          sourceDocId: pay.receiptNo,
          narration: `Immutable reversal of ${pay.receiptNo}: ${reason}`,
          lines: [
            { glAccountId: 'gl-receivables', glAccountCode: '1100', glAccountName: 'Student Fee Receivables', debit: pay.amount, credit: 0 },
            {
              glAccountId: pay.mode === 'CASH' ? 'gl-cash' : 'gl-bank',
              glAccountCode: pay.mode === 'CASH' ? '1001' : '1010',
              glAccountName: pay.mode === 'CASH' ? 'Cash in Hand (Counter #1)' : 'HDFC Institutional Current A/c',
              debit: 0,
              credit: pay.amount,
            },
          ],
          postedBy: actor,
          reversalOfEntryId: pay.journalEntryId,
        });

        useWebCampusStore.setState((cs) => ({
          students: cs.students.map((stu) => (stu.id === acc.studentId ? { ...stu, feesPaidINR: nextCol } : stu)),
        }));

        set({
          payments: st.payments.map((p) => (p.id === paymentId ? { ...p, status: 'REVERSED', reversalReason: reason } : p)),
          journals: revJ.ok && revJ.entry ? [revJ.entry, ...st.journals] : st.journals,
          ledgerEntries: [
            {
              id: `ldg-rev-${Date.now()}`,
              tenantId: st.settings.tenantId,
              studentId: acc.studentId,
              academicYear: acc.academicYear,
              date: dateToday,
              voucherNo: vNo,
              entryType: 'DEBIT_NOTE',
              feeHeadName: `Receipt Reversal (${pay.receiptNo})`,
              debit: pay.amount,
              credit: 0,
              runningBalance: nextOut,
              status: 'POSTED',
              sourceDocId: pay.id,
              createdBy: actor,
              remarks: reason,
            },
            ...st.ledgerEntries,
          ],
          invoices: st.invoices.map((inv) => {
            const forInv = pay.allocations.filter((a) => a.invoiceId === inv.id);
            if (forInv.length === 0) return inv;
            const sumApp = forInv.reduce((s, a) => s + a.amountApplied, 0);
            const invPaid = Math.max(0, fromMinorUnits(toMinorUnits(inv.paidAmount) - toMinorUnits(sumApp)));
            const invBal = fromMinorUnits(toMinorUnits(inv.totalAmount) - toMinorUnits(invPaid));
            return { ...inv, paidAmount: invPaid, balanceAmount: invBal, status: invPaid > 0 ? 'PARTIAL' : 'ISSUED' };
          }),
          accounts: st.accounts.map((a) =>
            a.studentId === acc.studentId
              ? { ...a, totalCollected: nextCol, totalOutstanding: nextOut, status: nextOut === 0 ? 'PAID' : nextCol > 0 ? 'PARTIAL' : 'PENDING' }
              : a
          ),
          settings: { ...st.settings, voucherSequence: vchSeq },
          auditLogs: [
            { id: `faud-${Date.now()}`, tenantId: st.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor, actorRole, module: 'COLLECTION', action: 'RECEIPT_REVERSED', targetId: pay.id, details: `Reversed ${pay.receiptNo}: ${reason}` },
            ...st.auditLogs,
          ],
        });
        return { ok: true };
      },

      addStudentFinanceNote: (studentId, note, author) =>
        set((s) => ({
          accounts: s.accounts.map((a) =>
            a.studentId === studentId
              ? { ...a, internalNotes: [{ id: `fn-${Date.now()}`, timestamp: nowIso().slice(0, 16).replace('T', ' '), author, note }, ...a.internalNotes] }
              : a
          ),
        })),

      overrideStudentFeeHold: (studentId, reason, actor, unlock) =>
        set((s) => ({
          accounts: s.accounts.map((a) =>
            a.studentId === studentId
              ? {
                  ...a,
                  holdFlags: {
                    examAdmitCardHold: unlock ? false : a.overdueAmount > 0,
                    reportCardHold: false,
                    outingNonEmergencyHold: false,
                    overrideReason: reason,
                    overrideBy: actor,
                    overrideUntil: unlock ? '2026-12-31' : undefined,
                  },
                }
              : a
          ),
          auditLogs: [
            { id: `faud-${Date.now()}`, tenantId: s.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor, actorRole: 'RC_ACCOUNTANT', module: 'FEE_HOLD', action: unlock ? 'HOLD_OVERRIDDEN' : 'HOLD_ENFORCED', targetId: studentId, details: reason },
            ...s.auditLogs,
          ],
        })),

      sendDunningReminders: (studentIds, channel, sentBy) => {
        const st = get();
        const logs: IDunningLogEntry[] = [];
        const stamp = nowIso().slice(0, 16).replace('T', ' ');
        for (const sid of studentIds) {
          const acc = st.accounts.find((a) => a.studentId === sid && a.totalOutstanding > 0);
          if (!acc) continue;
          logs.push({
            id: `dun-${Date.now()}-${sid}`,
            studentId: sid,
            studentName: acc.studentName,
            rollNo: acc.rollNo,
            channel,
            amountDue: acc.totalOutstanding,
            sentAt: stamp,
            sentBy,
            status: 'DELIVERED',
          });
        }
        set({
          dunningLogs: [...logs, ...st.dunningLogs],
          auditLogs: [
            { id: `faud-${Date.now()}`, tenantId: st.settings.tenantId, timestamp: stamp, actor: sentBy, actorRole: 'RC_ACCOUNTANT', module: 'DUNNING', action: 'REMINDERS_DISPATCHED', targetId: channel, details: `Dispatched ${logs.length} ${channel} fee overdue reminders.` },
            ...st.auditLogs,
          ],
        });
        return logs.length;
      },

      addCollectionFollowUp: (input) => {
        const st = get();
        const acc = st.accounts.find((a) => a.studentId === input.studentId);
        if (!acc) return { ok: false, error: 'Student fee account not found.' };
        const today = todayStr();
        const item: ICollectionFollowUp = {
          id: `flw-${Date.now()}`,
          tenantId: st.settings.tenantId,
          studentId: acc.studentId,
          studentName: acc.studentName,
          rollNo: acc.rollNo,
          channel: input.channel,
          contactedPerson: input.contactedPerson,
          notes: input.notes,
          followUpDate: today,
          nextReminderDate: input.nextReminderDate,
          promisedDate: input.promisedDate,
          promisedAmount: roundMoney(input.promisedAmount || 0),
          commitmentStatus: input.promisedDate && input.promisedAmount > 0 ? 'OPEN' : 'NONE',
          createdBy: input.actor,
          createdAt: nowIso().slice(0, 10),
        };
        set({
          collectionFollowUps: [item, ...st.collectionFollowUps],
          auditLogs: [
            { id: `faud-${Date.now()}`, tenantId: st.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor: input.actor, actorRole: 'RC_ACCOUNTANT', module: 'RECEIVABLES', action: 'COLLECTION_FOLLOWUP', targetId: item.id, details: `${input.channel} follow-up for ${acc.rollNo}` },
            ...st.auditLogs,
          ],
        });
        return { ok: true };
      },

      updateCommitmentStatus: (followUpId, commitmentStatus) =>
        set((s) => ({
          collectionFollowUps: s.collectionFollowUps.map((f) => (f.id === followUpId ? { ...f, commitmentStatus } : f)),
        })),

      createFeeDispute: (input) => {
        const st = get();
        const acc = st.accounts.find((a) => a.studentId === input.studentId);
        if (!acc) return { ok: false, error: 'Student fee account not found.' };
        const inv = input.invoiceId ? st.invoices.find((i) => i.id === input.invoiceId) : undefined;
        const item: IFeeDispute = {
          id: `dsp-${Date.now()}`,
          tenantId: st.settings.tenantId,
          disputeNo: `DSP-${Date.now().toString().slice(-6)}`,
          studentId: acc.studentId,
          studentName: acc.studentName,
          rollNo: acc.rollNo,
          invoiceId: inv?.id,
          invoiceNo: inv?.invoiceNo,
          category: input.category,
          disputedAmount: roundMoney(input.disputedAmount),
          adjustedAmount: 0,
          reason: input.reason,
          status: 'OPEN',
          raisedBy: input.actor,
          raisedAt: todayStr(),
        };
        set({
          feeDisputes: [item, ...st.feeDisputes],
          auditLogs: [
            { id: `faud-${Date.now()}`, tenantId: st.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor: input.actor, actorRole: 'RC_ACCOUNTANT', module: 'RECEIVABLES', action: 'FEE_DISPUTE_RAISED', targetId: item.id, details: `${item.disputeNo} (${acc.rollNo})` },
            ...st.auditLogs,
          ],
        });
        return { ok: true };
      },

      resolveFeeDispute: (disputeId, input) =>
        set((s) => ({
          feeDisputes: s.feeDisputes.map((d) =>
            d.id === disputeId
              ? {
                  ...d,
                  status: input.status,
                  adjustedAmount: roundMoney(input.adjustedAmount || 0),
                  resolvedBy: input.actor,
                  resolvedAt: todayStr(),
                  resolutionNote: input.resolutionNote,
                }
              : d
          ),
        })),

      assessOverdueLateFees: (asOfDate, rule, actor = 'Finance System') => {
        const st = get();
        const refDate = asOfDate || todayStr();
        const fineRule: ILateFineRule = rule || { enabled: true, mode: 'PER_DAY', amount: 25, maxCap: 1500, graceDays: 5 };
        if (!fineRule.enabled) return { updatedCount: 0, totalFineAssessed: 0 };

        let updatedCount = 0;
        let totalFineMinor = 0;
        const deltaByStudentMinor: Record<string, number> = {};
        const nextInvoices = st.invoices.map((inv) => {
          if (inv.status === 'CANCELLED' || inv.status === 'PAID' || inv.dueDate >= refDate || inv.balanceAmount <= 0) {
            return inv;
          }
          const calc = computeLateFineAmount({ balanceAmount: inv.balanceAmount, dueDate: inv.dueDate, asOfDate: refDate, rule: fineRule });
          const deltaMinor = toMinorUnits(calc.fineAmount) - toMinorUnits(inv.lateFineAmount || 0);
          if (deltaMinor <= 0) {
            return calc.overdueDays > 0 && inv.status !== 'OVERDUE' ? { ...inv, status: 'OVERDUE' as const } : inv;
          }
          updatedCount += 1;
          totalFineMinor += deltaMinor;
          deltaByStudentMinor[inv.studentId] = (deltaByStudentMinor[inv.studentId] || 0) + deltaMinor;
          return {
            ...inv,
            lateFineAmount: fromMinorUnits(toMinorUnits(inv.lateFineAmount || 0) + deltaMinor),
            totalAmount: fromMinorUnits(toMinorUnits(inv.totalAmount) + deltaMinor),
            balanceAmount: fromMinorUnits(toMinorUnits(inv.balanceAmount) + deltaMinor),
            status: 'OVERDUE' as const,
            versionLock: inv.versionLock + 1,
          };
        });

        if (updatedCount > 0) {
          const nextAccounts = st.accounts.map((acc) => {
            const dMinor = deltaByStudentMinor[acc.studentId] || 0;
            if (dMinor <= 0) return acc;
            const dAmt = fromMinorUnits(dMinor);
            return {
              ...acc,
              totalBilled: fromMinorUnits(toMinorUnits(acc.totalBilled) + dMinor),
              totalOutstanding: fromMinorUnits(toMinorUnits(acc.totalOutstanding) + dMinor),
              overdueAmount: fromMinorUnits(toMinorUnits(acc.overdueAmount) + dMinor),
              status: 'OVERDUE' as const,
              versionLock: acc.versionLock + 1,
            };
          });
          set({
            invoices: nextInvoices,
            accounts: nextAccounts,
            auditLogs: [
              { id: `faud-${Date.now()}`, tenantId: st.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor, actorRole: 'RC_ACCOUNTANT', module: 'INVOICING', action: 'LATE_FEE_ASSESSED', targetId: refDate, details: `Assessed ₹${fromMinorUnits(totalFineMinor)} late fine across ${updatedCount} overdue invoices.` },
              ...st.auditLogs,
            ],
          });
        }
        return { updatedCount, totalFineAssessed: fromMinorUnits(totalFineMinor) };
      },

      hydrateReceivablesFromBackend: (payload) =>
        set((s) => ({
          collectionFollowUps: payload.followUps ?? s.collectionFollowUps,
          feeDisputes: payload.disputes ?? s.feeDisputes,
          accounts: payload.accounts && payload.accounts.length > 0 ? payload.accounts : s.accounts,
          invoices: payload.invoices && payload.invoices.length > 0 ? payload.invoices : s.invoices,
          payments: payload.payments && payload.payments.length > 0 ? payload.payments : s.payments,
        })),

      recordHostelCharge: (input) => {
        const st = get();
        const acc = st.accounts.find((a) => a.studentId === input.studentId);
        if (!acc) return { ok: false, error: 'Student account not found.' };
        const rec: IHostelBillingRecord = {
          id: `hst-${Date.now()}`,
          tenantId: st.settings.tenantId,
          voucherNo: `HST-${st.settings.voucherPrefix}-${st.settings.voucherSequence + 1}`,
          studentId: acc.studentId,
          studentName: acc.studentName,
          rollNo: acc.rollNo,
          hostelBlockName: input.hostelBlockName,
          roomNumber: input.roomNumber,
          chargeType: input.chargeType,
          billingMonth: input.billingMonth,
          amount: roundMoney(input.amount),
          description: input.description,
          billedDate: todayStr(),
          createdBy: input.actor,
        };
        const nextOut = Math.max(0, fromMinorUnits(toMinorUnits(acc.totalOutstanding) + toMinorUnits(input.amount)));
        set({
          hostelCharges: [rec, ...st.hostelCharges],
          accounts: st.accounts.map((a) =>
            a.studentId === acc.studentId
              ? { ...a, totalBilled: roundMoney(a.totalBilled + input.amount), totalOutstanding: nextOut, status: nextOut === 0 ? 'PAID' : 'PARTIAL' }
              : a
          ),
          settings: { ...st.settings, voucherSequence: st.settings.voucherSequence + 1 },
        });
        return { ok: true };
      },

      recordMessLog: (input) =>
        set((s) => ({
          messDiningLogs: [
            {
              id: `mes-${Date.now()}`,
              tenantId: s.settings.tenantId,
              monthKey: input.monthKey,
              hostelBlockName: input.hostelBlockName,
              activeHostellers: input.activeHostellers,
              mealsServed: input.mealsServed,
              guestMealsCount: input.guestMealsCount,
              guestMealRevenue: input.guestMealRevenue,
              messPlanBilledRevenue: input.messPlanBilledRevenue,
              foodPurchaseCost: input.foodPurchaseCost,
              wastageKg: input.wastageKg,
              wastageCost: input.wastageCost,
              notes: input.notes,
              recordedBy: input.actor,
              recordedAt: todayStr(),
            },
            ...s.messDiningLogs,
          ],
        })),

      upsertTransportRoute: (input) =>
        set((s) => {
          const id = input.id || `trn-${Date.now()}`;
          const exists = s.transportRoutes.some((r) => r.id === id || r.routeCode === input.routeCode);
          const full: ITransportRouteLedger = { ...input, id, tenantId: s.settings.tenantId };
          return {
            transportRoutes: exists
              ? s.transportRoutes.map((r) => (r.id === id || r.routeCode === input.routeCode ? full : r))
              : [full, ...s.transportRoutes],
          };
        }),

      recordCautionDeposit: (input) => {
        const st = get();
        const acc = st.accounts.find((a) => a.studentId === input.studentId);
        if (!acc) return { ok: false, error: 'Student account not found.' };
        const glCode: '2010' | '2011' = input.depositType === 'SECURITY' ? '2010' : '2011';
        const dep: IDepositLedgerEntry = {
          id: `dep-${Date.now()}`,
          tenantId: st.settings.tenantId,
          depositNo: `DEP-${st.settings.receiptPrefix}-${st.settings.receiptSequence + 1}`,
          studentId: acc.studentId,
          studentName: acc.studentName,
          rollNo: acc.rollNo,
          depositType: input.depositType,
          glAccountCode: glCode,
          receiptAmount: roundMoney(input.amount),
          damageRecoveryAmount: 0,
          forfeitedAmount: 0,
          refundedAmount: 0,
          balanceHeld: roundMoney(input.amount),
          status: 'HELD',
          receivedDate: todayStr(),
        };
        set({
          depositLedgers: [dep, ...st.depositLedgers],
          accounts: st.accounts.map((a) =>
            a.studentId === acc.studentId ? { ...a, securityDepositHeld: roundMoney(a.securityDepositHeld + input.amount) } : a
          ),
          settings: { ...st.settings, receiptSequence: st.settings.receiptSequence + 1 },
        });
        return { ok: true };
      },

      settleCautionDeposit: (depositId, input) => {
        const st = get();
        const dep = st.depositLedgers.find((d) => d.id === depositId);
        if (!dep) return { ok: false, error: 'Deposit not found.' };
        const settledMinor = toMinorUnits(input.damageRecoveryAmount) + toMinorUnits(input.forfeitedAmount) + toMinorUnits(input.refundAmount);
        if (settledMinor <= 0 || settledMinor > toMinorUnits(dep.balanceHeld)) {
          return { ok: false, error: 'Settlement total must be > 0 and <= held balance.' };
        }
        const nextBal = fromMinorUnits(toMinorUnits(dep.balanceHeld) - settledMinor);
        set({
          depositLedgers: st.depositLedgers.map((d) =>
            d.id === depositId
              ? {
                  ...d,
                  damageRecoveryAmount: roundMoney(d.damageRecoveryAmount + input.damageRecoveryAmount),
                  forfeitedAmount: roundMoney(d.forfeitedAmount + input.forfeitedAmount),
                  refundedAmount: roundMoney(d.refundedAmount + input.refundAmount),
                  balanceHeld: nextBal,
                  status: nextBal === 0 ? 'SETTLED' : 'PARTIAL_REFUNDED',
                  settledDate: todayStr(),
                  settlementNotes: input.settlementNotes,
                }
              : d
          ),
        });
        return { ok: true };
      },

      hydrateResidentialFromBackend: (payload) =>
        set((s) => ({
          hostelCharges: payload.hostelCharges ?? s.hostelCharges,
          messDiningLogs: payload.messDiningLogs && payload.messDiningLogs.length > 0 ? payload.messDiningLogs : s.messDiningLogs,
          transportRoutes: payload.transportRoutes && payload.transportRoutes.length > 0 ? payload.transportRoutes : s.transportRoutes,
          depositLedgers: payload.depositLedgers ?? s.depositLedgers,
        })),

      recordGrantOrDonation: (input) =>
        set((s) => {
          const amt = roundMoney(input.receivedAmount);
          const glCode = input.isConditional ? '2400' : input.fundType === 'ENDOWMENT' ? '3010' : input.fundType === 'GOVERNMENT_GRANT' || input.fundType === 'RESEARCH_GRANT' ? '4103' : '4102';
          const item: IGrantOrDonation = {
            id: `gr-${Date.now()}`,
            tenantId: s.settings.tenantId,
            referenceNo: `GRN-${s.settings.receiptPrefix}-${s.settings.receiptSequence + 1}`,
            fundType: input.fundType,
            donorName: input.donorName,
            purpose: input.purpose,
            isConditional: input.isConditional,
            sanctionedAmount: amt,
            receivedAmount: amt,
            utilizedAmount: input.isConditional ? 0 : amt,
            balanceAmount: input.isConditional ? amt : 0,
            receivedDate: todayStr(),
            glAccountCode: glCode,
            status: input.isConditional ? 'ACTIVE' : 'UTILIZED',
          };
          return {
            grantsAndDonations: [item, ...s.grantsAndDonations],
            settings: { ...s.settings, receiptSequence: s.settings.receiptSequence + 1 },
          };
        }),

      utilizeConditionalGrant: (grantId, amount, note, actor) => {
        const st = get();
        const grant = st.grantsAndDonations.find((g) => g.id === grantId);
        if (!grant) return { ok: false, error: 'Grant not found.' };
        const amtMinor = toMinorUnits(amount);
        if (amtMinor <= 0 || amtMinor > toMinorUnits(grant.balanceAmount)) {
          return { ok: false, error: 'Utilization amount exceeds remaining grant balance.' };
        }
        const nextBal = fromMinorUnits(toMinorUnits(grant.balanceAmount) - amtMinor);
        set({
          grantsAndDonations: st.grantsAndDonations.map((g) =>
            g.id === grantId
              ? { ...g, utilizedAmount: roundMoney(g.utilizedAmount + amount), balanceAmount: nextBal, status: nextBal === 0 ? 'UTILIZED' : 'ACTIVE' }
              : g
          ),
          auditLogs: [
            { id: `faud-${Date.now()}`, tenantId: st.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor, actorRole: 'RC_ACCOUNTANT', module: 'GRANTS', action: 'GRANT_UTILIZED', targetId: grantId, details: `${grant.referenceNo}: ${note}` },
            ...st.auditLogs,
          ],
        });
        return { ok: true };
      },

      registerFixedAsset: (input) =>
        set((s) => {
          const glByCat: Record<string, string> = {
            FURNITURE: '1501',
            COMPUTERS: '1502',
            LAB_EQUIPMENT: '1503',
            LIBRARY_BOOKS: '1504',
            BUILDING: '1505',
            LAND: '1506',
            VEHICLE: '1507',
          };
          const item: IFixedAssetItem = {
            ...input,
            id: `fa-${Date.now()}`,
            tenantId: s.settings.tenantId,
            cost: roundMoney(input.cost),
            salvageValue: roundMoney(input.salvageValue),
            accumulatedDepreciation: 0,
            netBookValue: roundMoney(input.cost),
            glAssetCode: glByCat[input.category] || '1501',
            status: 'ACTIVE',
          };
          return { fixedAssets: [item, ...s.fixedAssets] };
        }),

      runMonthlyDepreciation: (periodKey, actor) => {
        const st = get();
        let processedAssets = 0;
        let totalDeprMinor = 0;
        const nextAssets = st.fixedAssets.map((a) => {
          const depr = computeMonthlyAssetDepreciation(a);
          if (depr <= 0) return a;
          processedAssets += 1;
          const dMinor = toMinorUnits(depr);
          totalDeprMinor += dMinor;
          const nextAccum = fromMinorUnits(toMinorUnits(a.accumulatedDepreciation) + dMinor);
          const nextNbv = Math.max(0, fromMinorUnits(toMinorUnits(a.cost) - toMinorUnits(nextAccum)));
          return { ...a, accumulatedDepreciation: nextAccum, netBookValue: nextNbv };
        });
        if (processedAssets > 0) {
          set({
            fixedAssets: nextAssets,
            auditLogs: [
              { id: `faud-${Date.now()}`, tenantId: st.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor, actorRole: 'RC_ACCOUNTANT', module: 'FIXED_ASSETS', action: 'DEPRECIATION_RUN', targetId: periodKey, details: `Depreciated ${processedAssets} assets totaling ₹${fromMinorUnits(totalDeprMinor)}.` },
              ...st.auditLogs,
            ],
          });
        }
        return { processedAssets, totalDepreciation: fromMinorUnits(totalDeprMinor) };
      },

      hydrateGrantsAndAssetsFromBackend: (payload) =>
        set((s) => ({
          grantsAndDonations: payload.grants && payload.grants.length > 0 ? payload.grants : s.grantsAndDonations,
          fixedAssets: payload.assets && payload.assets.length > 0 ? payload.assets : s.fixedAssets,
        })),

      upsertInventoryItem: (input) =>
        set((s) => {
          const glExpenseCode = input.category === 'MESS_PROVISIONS' ? '5202' : input.category === 'MAINTENANCE_STORES' ? '5103' : '5301';
          const existing = s.inventoryItems.find((i) => i.itemCode === input.itemCode);
          const full: IInventoryItem = {
            ...input,
            id: existing?.id || `inv-${Date.now()}`,
            tenantId: s.settings.tenantId,
            glExpenseCode,
            totalValue: roundMoney(input.quantityOnHand * input.unitCost),
            active: true,
          };
          return {
            inventoryItems: existing
              ? s.inventoryItems.map((i) => (i.itemCode === input.itemCode ? full : i))
              : [full, ...s.inventoryItems],
          };
        }),

      recordInventoryMovement: (itemId, movementType, quantity, actor) => {
        const st = get();
        const item = st.inventoryItems.find((i) => i.id === itemId);
        if (!item) return { ok: false, error: 'Inventory item not found.' };
        if (quantity <= 0) return { ok: false, error: 'Quantity must be positive.' };
        const nextQty = movementType === 'PURCHASE_IN' ? item.quantityOnHand + quantity : item.quantityOnHand - quantity;
        if (nextQty < 0) return { ok: false, error: `Insufficient stock (${item.quantityOnHand} ${item.unit} available).` };
        set({
          inventoryItems: st.inventoryItems.map((i) =>
            i.id === itemId ? { ...i, quantityOnHand: nextQty, totalValue: roundMoney(nextQty * i.unitCost) } : i
          ),
          auditLogs: [
            { id: `faud-${Date.now()}`, tenantId: st.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor, actorRole: 'RC_ACCOUNTANT', module: 'INVENTORY', action: `STOCK_${movementType}`, targetId: itemId, details: `${item.itemCode}: ${quantity} ${item.unit}` },
            ...st.auditLogs,
          ],
        });
        return { ok: true };
      },

      hydrateInventoryFromBackend: (items) =>
        set((s) => ({ inventoryItems: items.length > 0 ? items : s.inventoryItems })),

      // =========================================================================
      // SCHOLARSHIPS, CONCESSIONS & REFUNDS / NO-DUES
      // =========================================================================
      upsertScholarshipScheme: (scheme) =>
        set((s) => {
          const id = scheme.id || `sch-${Date.now()}`;
          const existing = s.scholarshipSchemes.some((x) => x.id === id);
          const full: IScholarshipScheme = { ...scheme, id, tenantId: s.settings.tenantId, utilizedCount: existing ? s.scholarshipSchemes.find((x) => x.id === id)!.utilizedCount : 0 };
          return {
            scholarshipSchemes: existing ? s.scholarshipSchemes.map((x) => (x.id === id ? full : x)) : [full, ...s.scholarshipSchemes],
          };
        }),

      requestConcession: (input) =>
        set((s) => {
          const acc = s.accounts.find((a) => a.studentId === input.studentId);
          if (!acc) return s;
          const req: IConcessionOrScholarshipRequest = {
            id: `conc-${Date.now()}`,
            tenantId: s.settings.tenantId,
            requestNo: `CONC-${2026}-${s.concessions.length + 101}`,
            studentId: acc.studentId,
            studentName: acc.studentName,
            rollNo: acc.rollNo,
            schemeId: input.schemeId,
            schemeName: input.schemeName,
            type: input.type,
            targetInvoiceId: input.targetInvoiceId,
            requestedAmount: roundMoney(input.requestedAmount),
            approvedAmount: 0,
            reason: input.reason,
            evidenceDocName: input.evidenceDocName,
            status: 'PENDING_VERIFICATION',
            requestedBy: input.requestedBy,
            requestedAt: todayStr(),
            appliedToLedger: false,
          };
          return { concessions: [req, ...s.concessions] };
        }),

      reviewConcession: (requestId, approve, approvedAmount, actor, actorRole, rejectionReason) => {
        const st = get();
        const req = st.concessions.find((c) => c.id === requestId);
        if (!req) return { ok: false, error: 'Concession request not found.' };
        if (req.appliedToLedger) return { ok: false, error: 'Concession already applied to student ledger.' };

        const mcRule = st.settings.makerCheckerRules.find((r) => r.actionType === 'FEE_WAIVER');
        if (approve && mcRule?.preventSelfApproval && req.requestedBy === actor && approvedAmount > (mcRule?.thresholdAmount || 2500)) {
          return { ok: false, error: 'Maker-Checker rule: requester cannot self-approve concessions above threshold.' };
        }
        if (!approve) {
          set({
            concessions: st.concessions.map((c) => (c.id === requestId ? { ...c, status: 'REJECTED', reviewedBy: actor, rejectionReason: rejectionReason || 'Declined' } : c)),
          });
          return { ok: true };
        }

        const acc = st.accounts.find((a) => a.studentId === req.studentId);
        if (!acc) return { ok: false, error: 'Student account missing.' };
        const grantAmt = Math.min(roundMoney(approvedAmount), acc.totalOutstanding);
        const nextOut = Math.max(0, fromMinorUnits(toMinorUnits(acc.totalOutstanding) - toMinorUnits(grantAmt)));
        const nextConc = fromMinorUnits(toMinorUnits(acc.totalConcessions) + toMinorUnits(grantAmt));
        const vchSeq = st.settings.voucherSequence + 1;
        const vNo = `${st.settings.voucherPrefix}-${vchSeq}`;
        const dateToday = todayStr();

        const jBuilt = buildBalancedJournalEntry({
          id: `jrnl-conc-${req.id}`,
          tenantId: st.settings.tenantId,
          voucherNo: vNo,
          voucherType: 'CREDIT_NOTE',
          entryDate: dateToday,
          sourceModule: 'CONCESSION',
          sourceDocId: req.requestNo,
          narration: `Approved ${req.type} (${req.schemeName}) for ${acc.studentName}`,
          lines: [
            { glAccountId: 'gl-exp-concession', glAccountCode: '5005', glAccountName: 'Scholarships & Fee Waivers', debit: grantAmt, credit: 0 },
            { glAccountId: 'gl-receivables', glAccountCode: '1100', glAccountName: 'Student Fee Receivables', debit: 0, credit: grantAmt },
          ],
          postedBy: actor,
        });

        set({
          concessions: st.concessions.map((c) =>
            c.id === requestId
              ? { ...c, status: 'APPROVED', approvedAmount: grantAmt, approvedBy: actor, approvedAt: dateToday, appliedToLedger: true, journalEntryId: jBuilt.entry?.id }
              : c
          ),
          scholarshipSchemes: req.schemeId
            ? st.scholarshipSchemes.map((sc) => (sc.id === req.schemeId ? { ...sc, utilizedCount: sc.utilizedCount + 1 } : sc))
            : st.scholarshipSchemes,
          journals: jBuilt.ok && jBuilt.entry ? [jBuilt.entry, ...st.journals] : st.journals,
          ledgerEntries: [
            {
              id: `ldg-conc-${req.id}`,
              tenantId: st.settings.tenantId,
              studentId: acc.studentId,
              academicYear: acc.academicYear,
              date: dateToday,
              voucherNo: req.requestNo,
              entryType: req.type === 'MESS_REBATE' ? 'MESS_REBATE' : 'SCHOLARSHIP',
              feeHeadName: req.schemeName,
              debit: 0,
              credit: grantAmt,
              runningBalance: nextOut,
              status: 'POSTED',
              sourceDocId: req.id,
              journalEntryId: jBuilt.entry?.id,
              createdBy: actor,
            },
            ...st.ledgerEntries,
          ],
          accounts: st.accounts.map((a) =>
            a.studentId === acc.studentId
              ? {
                  ...a,
                  totalConcessions: nextConc,
                  totalOutstanding: nextOut,
                  activeScholarshipNames: Array.from(new Set([...a.activeScholarshipNames, req.schemeName])),
                  status: nextOut === 0 ? 'PAID' : a.totalCollected > 0 ? 'PARTIAL' : 'PENDING',
                }
              : a
          ),
          settings: { ...st.settings, voucherSequence: vchSeq },
          auditLogs: [
            { id: `faud-${Date.now()}`, tenantId: st.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor, actorRole, module: 'SCHOLARSHIP', action: 'CONCESSION_APPROVED', targetId: req.id, details: `${req.requestNo} approved for ${grantAmt}` },
            ...st.auditLogs,
          ],
        });
        return { ok: true };
      },

      syncMessRebateCredits: (actor) => {
        const res = get().syncCrossModuleData();
        set((s) => ({
          auditLogs: [
            { id: `faud-${Date.now()}`, tenantId: s.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor, actorRole: 'RC_ACCOUNTANT', module: 'MESS_REBATE', action: 'MESS_REBATE_SCAN', targetId: 'mess', details: `Scanned warden leaves; created ${res.messRebatesFound} pending rebate claims.` },
            ...s.auditLogs,
          ],
        }));
        return res.messRebatesFound;
      },

      requestRefund: (input) =>
        set((s) => {
          const acc = s.accounts.find((a) => a.studentId === input.studentId);
          if (!acc) return s;
          const rSeq = s.settings.refundSequence + 1;
          const voucherNo = `${s.settings.refundPrefix}-${rSeq}`;
          const depts: NoDuesDepartment[] = acc.isHosteller ? ['LIBRARY', 'HOSTEL', 'LABORATORY', 'MESS', 'ACCOUNTS'] : ['LIBRARY', 'LABORATORY', 'ACCOUNTS'];
          const v: IRefundVoucher = {
            id: `rfd-${Date.now()}`,
            tenantId: s.settings.tenantId,
            voucherNo,
            idempotencyKey: `idem-rfd-${Date.now()}-${acc.studentId}`,
            studentId: acc.studentId,
            studentName: acc.studentName,
            rollNo: acc.rollNo,
            refundType: input.refundType,
            grossEligibleAmount: roundMoney(input.grossEligibleAmount),
            noDuesItems: depts.map((d) => ({ department: d, cleared: d === 'ACCOUNTS', deductionAmount: 0, remarks: d === 'ACCOUNTS' ? 'Initiated' : 'Pending dept clearance' })),
            totalDeductions: 0,
            netRefundAmount: roundMoney(input.grossEligibleAmount),
            payoutMode: input.payoutMode,
            bankBeneficiaryName: input.bankBeneficiaryName || acc.parentName,
            bankAccountMasked: input.bankAccountMasked || 'XXXX-0000',
            bankIfsc: input.bankIfsc || 'SBIN0004120',
            status: 'REQUESTED',
            requestedBy: input.requestedBy,
          };
          return {
            refunds: [v, ...s.refunds],
            settings: { ...s.settings, refundSequence: rSeq },
          };
        }),

      updateNoDuesDepartment: (refundId, department, cleared, deductionAmount, remarks, actor) =>
        set((s) => ({
          refunds: s.refunds.map((r) => {
            if (r.id !== refundId) return r;
            const nextItems = r.noDuesItems.map((ni) =>
              ni.department === department ? { ...ni, cleared, deductionAmount: roundMoney(deductionAmount), remarks, clearedBy: actor, clearedAt: todayStr() } : ni
            );
            const ev = evaluateNoDuesRefund(r.grossEligibleAmount, nextItems);
            return { ...r, noDuesItems: nextItems, totalDeductions: ev.totalDeductions, netRefundAmount: ev.netRefundAmount };
          }),
        })),

      reviewAndPayRefund: (refundId, action, actor, payoutRef, reason) => {
        const st = get();
        const r = st.refunds.find((x) => x.id === refundId);
        if (!r) return { ok: false, error: 'Refund voucher not found.' };
        if (action === 'APPROVE' && r.requestedBy === actor) {
          return { ok: false, error: 'Maker-Checker rule: requester cannot self-approve refund voucher.' };
        }
        const ev = evaluateNoDuesRefund(r.grossEligibleAmount, r.noDuesItems);
        if ((action === 'APPROVE' || action === 'PAY') && !ev.allCleared) {
          return { ok: false, error: 'All No-Dues departments must clear before approving or disbursing refund.' };
        }
        if (action === 'REJECT') {
          set({ refunds: st.refunds.map((x) => (x.id === refundId ? { ...x, status: 'REJECTED', rejectionReason: reason || 'Declined' } : x)) });
          return { ok: true };
        }
        if (action === 'VERIFY') {
          set({ refunds: st.refunds.map((x) => (x.id === refundId ? { ...x, status: 'VERIFIED', verifiedBy: actor } : x)) });
          return { ok: true };
        }
        if (action === 'APPROVE') {
          set({ refunds: st.refunds.map((x) => (x.id === refundId ? { ...x, status: 'APPROVED', approvedBy: actor } : x)) });
          return { ok: true };
        }

        // PAY action -> Post immutable Journal & update Account + Deposit
        if (r.status === 'PAID') return { ok: false, error: 'Refund already disbursed.' };
        const acc = st.accounts.find((a) => a.studentId === r.studentId);
        const dateToday = todayStr();
        const vchSeq = st.settings.voucherSequence + 1;
        const jBuilt = buildBalancedJournalEntry({
          id: `jrnl-rfd-${r.id}`,
          tenantId: st.settings.tenantId,
          voucherNo: `${st.settings.voucherPrefix}-${vchSeq}`,
          voucherType: 'PAYMENT',
          entryDate: dateToday,
          sourceModule: 'REFUND',
          sourceDocId: r.voucherNo,
          narration: `Refund ${r.voucherNo} (${r.refundType}) paid to ${r.studentName} via ${r.payoutMode}`,
          lines: [
            {
              glAccountId: r.refundType === 'SECURITY_DEPOSIT' || r.refundType === 'CAUTION_MONEY' ? 'gl-sec-dep' : 'gl-adv-fees',
              glAccountCode: r.refundType === 'SECURITY_DEPOSIT' || r.refundType === 'CAUTION_MONEY' ? '2010' : '2020',
              glAccountName: r.refundType === 'SECURITY_DEPOSIT' || r.refundType === 'CAUTION_MONEY' ? 'Hostel & Caution Security Deposits' : 'Student Advance Fees (Unearned)',
              debit: ev.netRefundAmount,
              credit: 0,
            },
            { glAccountId: 'gl-bank', glAccountCode: '1010', glAccountName: 'HDFC Institutional Current A/c', debit: 0, credit: ev.netRefundAmount },
          ],
          postedBy: actor,
        });

        set({
          refunds: st.refunds.map((x) =>
            x.id === refundId ? { ...x, status: 'PAID', paidAt: dateToday, payoutReference: payoutRef || `NEFT-${Date.now().toString().slice(-6)}`, journalEntryId: jBuilt.entry?.id } : x
          ),
          journals: jBuilt.ok && jBuilt.entry ? [jBuilt.entry, ...st.journals] : st.journals,
          accounts: st.accounts.map((a) =>
            a.studentId === r.studentId
              ? {
                  ...a,
                  totalRefunded: fromMinorUnits(toMinorUnits(a.totalRefunded) + toMinorUnits(ev.netRefundAmount)),
                  securityDepositHeld: Math.max(0, fromMinorUnits(toMinorUnits(a.securityDepositHeld) - toMinorUnits(r.grossEligibleAmount))),
                }
              : a
          ),
          ledgerEntries: [
            {
              id: `ldg-rfd-${r.id}`,
              tenantId: st.settings.tenantId,
              studentId: r.studentId,
              academicYear: acc?.academicYear || st.settings.academicYear,
              date: dateToday,
              voucherNo: r.voucherNo,
              entryType: 'REFUND',
              feeHeadName: `${r.refundType.replace(/_/g, ' ')} Refund`,
              debit: ev.netRefundAmount,
              credit: 0,
              runningBalance: acc?.totalOutstanding || 0,
              paymentMode: 'NEFT',
              reference: payoutRef || r.voucherNo,
              status: 'POSTED',
              sourceDocId: r.id,
              journalEntryId: jBuilt.entry?.id,
              createdBy: actor,
            },
            ...st.ledgerEntries,
          ],
          settings: { ...st.settings, voucherSequence: vchSeq },
          auditLogs: [
            { id: `faud-${Date.now()}`, tenantId: st.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor, actorRole: 'RC_ACCOUNTANT', module: 'REFUND', action: 'REFUND_DISBURSED', targetId: r.id, details: `${r.voucherNo} paid ${ev.netRefundAmount}` },
            ...st.auditLogs,
          ],
        });
        return { ok: true };
      },

      // =========================================================================
      // VENDORS, PROCUREMENT, EXPENSES, BUDGETS, PETTY CASH & ADVANCES
      // =========================================================================
      upsertVendor: (v) =>
        set((s) => {
          const id = v.id || `vnd-${Date.now()}`;
          const existing = s.vendors.find((x) => x.id === id);
          const full: IVendorAccount = {
            ...v,
            id,
            tenantId: s.settings.tenantId,
            totalPurchases: existing?.totalPurchases || 0,
            totalPaid: existing?.totalPaid || 0,
            outstandingPayable: existing?.outstandingPayable || 0,
          };
          return { vendors: existing ? s.vendors.map((x) => (x.id === id ? full : x)) : [full, ...s.vendors] };
        }),

      createPurchaseRequisition: (input) =>
        set((s) => {
          const items = input.items.map((it, idx) => ({ ...it, id: `pri-${Date.now()}-${idx}`, totalEstimated: roundMoney(it.quantity * it.estimatedUnitCost) }));
          const estTotal = roundMoney(items.reduce((a, i) => a + i.totalEstimated, 0));
          const pr: IPurchaseRequisition = {
            id: `pr-${Date.now()}`,
            tenantId: s.settings.tenantId,
            prNumber: `PR-2026-${101 + s.purchaseRequisitions.length}`,
            department: input.department,
            costCenter: input.costCenter,
            requestedBy: input.requestedBy,
            requestedAt: todayStr(),
            requiredByDate: input.requiredByDate,
            items,
            estimatedTotal: estTotal,
            budgetId: input.budgetId,
            quotations: (input.quotations || []).map((q, idx) => ({ ...q, selected: idx === 0 })),
            status: 'SUBMITTED',
          };
          return { purchaseRequisitions: [pr, ...s.purchaseRequisitions] };
        }),

      advancePurchaseRequisition: (prId, status, actor, selectedVendorId) =>
        set((s) => {
          const pr = s.purchaseRequisitions.find((p) => p.id === prId);
          if (!pr) return s;
          const updatedPRs = s.purchaseRequisitions.map((p) =>
            p.id === prId
              ? {
                  ...p,
                  status,
                  quotations: selectedVendorId ? p.quotations.map((q) => ({ ...q, selected: q.vendorId === selectedVendorId })) : p.quotations,
                }
              : p
          );
          if (status !== 'PO_ISSUED') return { purchaseRequisitions: updatedPRs };

          const poSeq = s.settings.poSequence + 1;
          const chosenQuote = pr.quotations.find((q) => q.selected) || pr.quotations[0];
          const vendor = s.vendors.find((v) => v.id === (selectedVendorId || chosenQuote?.vendorId)) || s.vendors[0];
          const poItems = pr.items.map((it, idx) => ({
            itemId: `poi-${Date.now()}-${idx}`,
            description: it.description,
            unit: it.unit,
            orderedQty: it.quantity,
            receivedQty: 0,
            unitPrice: it.estimatedUnitCost,
            taxPct: 0,
            lineTotal: it.totalEstimated,
          }));
          const subtotal = roundMoney(poItems.reduce((a, x) => a + x.lineTotal, 0));
          const po: IPurchaseOrder = {
            id: `po-${Date.now()}`,
            tenantId: s.settings.tenantId,
            poNumber: `${s.settings.poPrefix}-${poSeq}`,
            prId: pr.id,
            vendorId: vendor.id,
            vendorName: vendor.name,
            department: pr.department,
            costCenter: pr.costCenter,
            budgetId: pr.budgetId,
            items: poItems,
            subtotal,
            taxAmount: 0,
            totalAmount: subtotal,
            issueDate: todayStr(),
            expectedDeliveryDate: pr.requiredByDate,
            status: 'ISSUED',
            approvedBy: actor,
          };
          return {
            purchaseRequisitions: updatedPRs,
            purchaseOrders: [po, ...s.purchaseOrders],
            settings: { ...s.settings, poSequence: poSeq },
          };
        }),

      createGoodsReceipt: (poId, receivedBy, notes) => {
        const st = get();
        const po = st.purchaseOrders.find((p) => p.id === poId);
        if (!po) return { ok: false, error: 'Purchase Order not found.' };
        const grnNumber = `GRN-2026-${201 + st.grns.length}`;
        const grn: IGoodsReceiptNote = {
          id: `grn-${Date.now()}`,
          tenantId: st.settings.tenantId,
          grnNumber,
          poId: po.id,
          poNumber: po.poNumber,
          vendorId: po.vendorId,
          receivedBy,
          receivedAt: todayStr(),
          lines: po.items.map((it) => ({ itemId: it.itemId, description: it.description, qtyReceived: it.orderedQty, condition: 'GOOD' })),
          notes,
        };
        set({
          grns: [grn, ...st.grns],
          purchaseOrders: st.purchaseOrders.map((p) =>
            p.id === poId ? { ...p, status: 'RECEIVED', items: p.items.map((it) => ({ ...it, receivedQty: it.orderedQty })) } : p
          ),
        });
        return { ok: true, grnNumber };
      },

      createExpenseBill: (input) =>
        set((s) => {
          const expSeq = s.settings.expenseSequence + 1;
          const tax = roundMoney(input.taxAmount || 0);
          const tds = roundMoney(input.tdsAmount || 0);
          const netPayable = roundMoney(input.grossAmount + tax - tds);
          const threeWay = Boolean(input.poId && input.grnId);
          const bill: IExpenseBill = {
            id: `exp-${Date.now()}`,
            tenantId: s.settings.tenantId,
            billNumber: `${s.settings.expensePrefix}-${expSeq}`,
            title: input.title,
            category: input.category,
            department: input.department,
            costCenter: input.costCenter,
            hostelBlockId: input.hostelBlockId,
            vendorId: input.vendorId,
            vendorName: input.vendorName,
            sourceModule: input.poId ? 'PROCUREMENT' : 'MANUAL',
            poId: input.poId,
            grnId: input.grnId,
            threeWayMatched: threeWay,
            vendorInvoiceNo: input.vendorInvoiceNo,
            billDate: todayStr(),
            dueDate: input.dueDate,
            grossAmount: roundMoney(input.grossAmount),
            taxAmount: tax,
            tdsAmount: tds,
            netPayable,
            paidAmount: 0,
            balanceAmount: netPayable,
            budgetId: input.budgetId,
            attachmentNames: input.attachmentNames || [],
            description: input.description,
            submittedBy: input.submittedBy,
            status: 'SUBMITTED',
            paymentHistory: [],
            glExpenseAccountId: input.category === 'MESS_FOOD_SUPPLIES' ? 'gl-exp-mess' : input.category === 'ELECTRICITY' ? 'gl-exp-util' : 'gl-exp-maint',
          };
          return {
            expenseBills: [bill, ...s.expenseBills],
            purchaseOrders: input.poId ? s.purchaseOrders.map((po) => (po.id === input.poId ? { ...po, status: 'BILLED' } : po)) : s.purchaseOrders,
            vendors: input.vendorId
              ? s.vendors.map((v) =>
                  v.id === input.vendorId
                    ? { ...v, totalPurchases: v.totalPurchases + netPayable, outstandingPayable: v.outstandingPayable + netPayable }
                    : v
                )
              : s.vendors,
            settings: { ...s.settings, expenseSequence: expSeq },
          };
        }),

      reviewExpenseBill: (billId, action, actor, reason) => {
        const st = get();
        const bill = st.expenseBills.find((b) => b.id === billId);
        if (!bill) return { ok: false, error: 'Expense bill not found.' };
        if (action === 'REJECT') {
          set({ expenseBills: st.expenseBills.map((b) => (b.id === billId ? { ...b, status: 'REJECTED', rejectionReason: reason || 'Rejected' } : b)) });
          return { ok: true };
        }
        if (action === 'VERIFY') {
          set({ expenseBills: st.expenseBills.map((b) => (b.id === billId ? { ...b, status: 'VERIFIED', verifiedBy: actor } : b)) });
          return { ok: true };
        }

        // Approve & post Vendor Payable Journal Entry
        const vchSeq = st.settings.voucherSequence + 1;
        const jBuilt = buildBalancedJournalEntry({
          id: `jrnl-exp-${bill.id}`,
          tenantId: st.settings.tenantId,
          voucherNo: `${st.settings.voucherPrefix}-${vchSeq}`,
          voucherType: 'PURCHASE',
          entryDate: todayStr(),
          sourceModule: 'EXPENSE_BILL',
          sourceDocId: bill.billNumber,
          narration: `Approved bill ${bill.billNumber} (${bill.vendorName}): ${bill.title}`,
          lines: [
            { glAccountId: bill.glExpenseAccountId, glAccountCode: '5210', glAccountName: 'Institutional Operating Expense', debit: bill.grossAmount + bill.taxAmount, credit: 0, costCenter: bill.costCenter },
            ...(bill.tdsAmount > 0
              ? [{ glAccountId: 'gl-stat-pay', glAccountCode: '2200', glAccountName: 'Statutory Payables (TDS/EPF/PT)', debit: 0, credit: bill.tdsAmount }]
              : []),
            { glAccountId: 'gl-ap', glAccountCode: '2100', glAccountName: 'Vendor & Contractor Payables', debit: 0, credit: bill.netPayable },
          ],
          postedBy: actor,
        });

        set({
          expenseBills: st.expenseBills.map((b) => (b.id === billId ? { ...b, status: 'APPROVED', approvedBy: actor, journalEntryId: jBuilt.entry?.id } : b)),
          journals: jBuilt.ok && jBuilt.entry ? [jBuilt.entry, ...st.journals] : st.journals,
          settings: { ...st.settings, voucherSequence: vchSeq },
        });
        return { ok: true };
      },

      payExpenseBill: (billId, amount, mode, refNo, bankAccountId, actor) => {
        const st = get();
        const bill = st.expenseBills.find((b) => b.id === billId);
        if (!bill) return { ok: false, error: 'Bill not found.' };
        if (bill.status !== 'APPROVED' && bill.status !== 'PARTIAL_PAID' && bill.status !== 'SCHEDULED') {
          return { ok: false, error: 'Expense bill must be APPROVED before disbursement.' };
        }
        const payAmt = Math.min(roundMoney(amount), bill.balanceAmount);
        if (payAmt <= 0) return { ok: false, error: 'Payment amount must be positive.' };

        const dateToday = todayStr();
        const vchSeq = st.settings.voucherSequence + 1;
        const jBuilt = buildBalancedJournalEntry({
          id: `jrnl-paybill-${Date.now()}`,
          tenantId: st.settings.tenantId,
          voucherNo: `${st.settings.voucherPrefix}-${vchSeq}`,
          voucherType: 'PAYMENT',
          entryDate: dateToday,
          sourceModule: 'VENDOR_PAYMENT',
          sourceDocId: bill.billNumber,
          narration: `Vendor payout ${bill.billNumber} to ${bill.vendorName} (${refNo})`,
          lines: [
            { glAccountId: 'gl-ap', glAccountCode: '2100', glAccountName: 'Vendor & Contractor Payables', debit: payAmt, credit: 0 },
            {
              glAccountId: mode === 'CASH' ? 'gl-cash' : 'gl-bank',
              glAccountCode: mode === 'CASH' ? '1001' : '1010',
              glAccountName: mode === 'CASH' ? 'Cash in Hand (Counter #1)' : 'HDFC Institutional Current A/c',
              debit: 0,
              credit: payAmt,
            },
          ],
          postedBy: actor,
        });

        const nextPaid = fromMinorUnits(toMinorUnits(bill.paidAmount) + toMinorUnits(payAmt));
        const nextBal = Math.max(0, fromMinorUnits(toMinorUnits(bill.netPayable) - toMinorUnits(nextPaid)));
        const settled = nextBal === 0;

        // If originating from Warden complaint, update complaint verification cleanly
        if (settled && bill.sourceModule === 'HOSTEL_COMPLAINT' && bill.sourceRefId) {
          useWebCampusStore.setState((cs) => ({
            complaints: cs.complaints.map((c) => (c.id === bill.sourceRefId ? { ...c, verifiedBy: `Settled by Bursar (${refNo})` } : c)),
          }));
        }

        set({
          expenseBills: st.expenseBills.map((b) =>
            b.id === billId
              ? {
                  ...b,
                  paidAmount: nextPaid,
                  balanceAmount: nextBal,
                  status: settled ? 'PAID' : 'PARTIAL_PAID',
                  paymentHistory: [...b.paymentHistory, { id: `epay-${Date.now()}`, date: dateToday, amount: payAmt, mode, refNo, paidBy: actor, bankAccountId }],
                }
              : b
          ),
          vendors: bill.vendorId
            ? st.vendors.map((v) =>
                v.id === bill.vendorId
                  ? { ...v, totalPaid: v.totalPaid + payAmt, outstandingPayable: Math.max(0, v.outstandingPayable - payAmt) }
                  : v
              )
            : st.vendors,
          journals: jBuilt.ok && jBuilt.entry ? [jBuilt.entry, ...st.journals] : st.journals,
          settings: { ...st.settings, voucherSequence: vchSeq },
          auditLogs: [
            { id: `faud-${Date.now()}`, tenantId: st.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor, actorRole: 'RC_ACCOUNTANT', module: 'ACCOUNTS_PAYABLE', action: 'VENDOR_PAID', targetId: billId, details: `Paid ${payAmt} on ${bill.billNumber} (${refNo})` },
            ...st.auditLogs,
          ],
        });
        return { ok: true };
      },

      upsertBudget: (b) =>
        set((s) => {
          const id = b.id || `bud-${Date.now()}`;
          const exists = s.budgets.some((x) => x.id === id);
          const full: IBudgetAllocation = { ...b, id, tenantId: s.settings.tenantId };
          return { budgets: exists ? s.budgets.map((x) => (x.id === id ? full : x)) : [full, ...s.budgets] };
        }),

      recordPettyCashTxn: (fundId, type, amount, purpose, receiptRef, actor) => {
        const st = get();
        const fund = st.pettyCashFunds.find((f) => f.id === fundId);
        if (!fund) return { ok: false, error: 'Petty cash fund not found.' };
        const amt = roundMoney(amount);
        if (amt <= 0) return { ok: false, error: 'Amount must be positive.' };
        const nextBal = type === 'EXPENSE' ? fund.currentBalance - amt : fund.currentBalance + amt;
        if (nextBal < 0) return { ok: false, error: 'Insufficient petty cash balance.' };
        if (nextBal > fund.maxLimit && type === 'REPLENISHMENT') return { ok: false, error: `Replenishment exceeds fund max limit (${fund.maxLimit}).` };

        set({
          pettyCashFunds: st.pettyCashFunds.map((f) =>
            f.id === fundId
              ? {
                  ...f,
                  currentBalance: roundMoney(nextBal),
                  transactions: [{ id: `pct-${Date.now()}`, date: todayStr(), type, amount: amt, purpose, receiptRef, actor }, ...f.transactions],
                }
              : f
          ),
        });
        return { ok: true };
      },

      requestStaffAdvance: (input) =>
        set((s) => ({
          staffAdvances: [
            {
              id: `adv-${Date.now()}`,
              tenantId: s.settings.tenantId,
              advanceNo: `SADV-2026-${100 + s.staffAdvances.length + 1}`,
              employeeId: input.employeeId,
              employeeName: input.employeeName,
              department: input.department,
              advanceType: input.advanceType,
              requestedAmount: roundMoney(input.requestedAmount),
              approvedAmount: 0,
              paidAmount: 0,
              recoveredAmount: 0,
              outstandingAmount: 0,
              monthlyInstallmentDeduction: roundMoney(input.monthlyInstallmentDeduction),
              reason: input.reason,
              status: 'REQUESTED',
            },
            ...s.staffAdvances,
          ],
        })),

      approveStaffAdvance: (advanceId, approve, actor) =>
        set((s) => ({
          staffAdvances: s.staffAdvances.map((a) =>
            a.id === advanceId
              ? approve
                ? { ...a, status: 'DISBURSED', approvedAmount: a.requestedAmount, paidAmount: a.requestedAmount, outstandingAmount: a.requestedAmount, issuedAt: todayStr() }
                : { ...a, status: 'REJECTED' }
              : a
          ),
          auditLogs: [
            { id: `faud-${Date.now()}`, tenantId: s.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor, actorRole: 'RC_ACCOUNTANT', module: 'STAFF_ADVANCE', action: approve ? 'ADVANCE_DISBURSED' : 'ADVANCE_REJECTED', targetId: advanceId, details: `Advance ${advanceId}` },
            ...s.auditLogs,
          ],
        })),

      // =========================================================================
      // PAYROLL PROCESSING & ACCOUNTING
      // =========================================================================
      generatePayrollRun: (monthYear, actor) => {
        const st = get();
        if (st.payrollRuns.some((r) => r.monthYear === monthYear)) {
          return { ok: false, error: `Payroll run for ${monthYear} already exists.` };
        }
        const campus = useWebCampusStore.getState();
        const lines = st.salaryStructures.map((str, idx) => {
          const subCount = SEED_SUBSTITUTES.filter((sb) => sb.substituteTeacherId === str.employeeId).length;
          const staffAtt = campus.staffRoster.find((r) => r.id === str.employeeId);
          const lopDays = staffAtt?.attendanceStatus === 'ABSENT' ? 1 : 0;
          const advRec = st.staffAdvances.find((a) => a.employeeId === str.employeeId && a.status === 'DISBURSED' && a.outstandingAmount > 0)?.monthlyInstallmentDeduction || 0;
          return calculatePayrollLine({
            structure: str,
            workingDays: 26,
            lopDays,
            substitutePeriodsCount: subCount,
            substituteRatePerPeriod: 500,
            advanceRecovery: advRec,
            payslipNo: `PS-${monthYear.replace('-', '')}-${String(idx + 1).padStart(3, '0')}`,
          });
        });

        const runNo = `${st.settings.payrollPrefix}-${monthYear}`;
        const run: IPayrollRun = {
          id: `prun-${monthYear}`,
          tenantId: st.settings.tenantId,
          runNo,
          monthYear,
          status: 'REVIEW',
          lines,
          totalGross: roundMoney(lines.reduce((a, l) => a + l.grossEarnings, 0)),
          totalDeductions: roundMoney(lines.reduce((a, l) => a + l.totalDeductions, 0)),
          totalNetPay: roundMoney(lines.reduce((a, l) => a + l.netPay, 0)),
          preparedBy: actor,
        };
        set({ payrollRuns: [run, ...st.payrollRuns] });
        return { ok: true, runNo };
      },

      reviewOrDisbursePayroll: (runId, action, actor) => {
        const st = get();
        const run = st.payrollRuns.find((r) => r.id === runId);
        if (!run) return { ok: false, error: 'Payroll run not found.' };
        if (action === 'APPROVE') {
          if (run.preparedBy === actor && st.settings.makerCheckerRules.find((r) => r.actionType === 'PAYROLL_APPROVAL')?.preventSelfApproval) {
            return { ok: false, error: 'Maker-Checker rule: preparer cannot self-approve monthly payroll.' };
          }
          set({ payrollRuns: st.payrollRuns.map((r) => (r.id === runId ? { ...r, status: 'APPROVED', approvedBy: actor } : r)) });
          return { ok: true };
        }
        if (run.status === 'DISBURSED') return { ok: false, error: 'Payroll already disbursed.' };

        const vchSeq = st.settings.voucherSequence + 1;
        const statTotal = roundMoney(run.lines.reduce((a, l) => a + l.epfDeduction + l.esiDeduction + l.ptDeduction + l.tdsDeduction, 0));
        const advRecTotal = roundMoney(run.lines.reduce((a, l) => a + l.advanceRecovery, 0));
        const jBuilt = buildBalancedJournalEntry({
          id: `jrnl-pay-${run.id}`,
          tenantId: st.settings.tenantId,
          voucherNo: `${st.settings.voucherPrefix}-${vchSeq}`,
          voucherType: 'PAYMENT',
          entryDate: todayStr(),
          sourceModule: 'PAYROLL',
          sourceDocId: run.runNo,
          narration: `Disbursed payroll ${run.runNo} (${run.monthYear})`,
          lines: [
            { glAccountId: 'gl-exp-sal', glAccountCode: '5100', glAccountName: 'Faculty & Staff Salaries', debit: roundMoney(run.totalNetPay + statTotal + advRecTotal), credit: 0 },
            { glAccountId: 'gl-bank', glAccountCode: '1010', glAccountName: 'HDFC Institutional Current A/c', debit: 0, credit: run.totalNetPay },
            ...(statTotal > 0 ? [{ glAccountId: 'gl-stat-pay', glAccountCode: '2200', glAccountName: 'Statutory Payables (TDS/EPF/PT)', debit: 0, credit: statTotal }] : []),
            ...(advRecTotal > 0 ? [{ glAccountId: 'gl-staff-adv', glAccountCode: '1120', glAccountName: 'Staff & Faculty Advances', debit: 0, credit: advRecTotal }] : []),
          ],
          postedBy: actor,
        });

        set({
          payrollRuns: st.payrollRuns.map((r) =>
            r.id === runId
              ? { ...r, status: 'DISBURSED', disbursedAt: todayStr(), journalEntryId: jBuilt.entry?.id, lines: r.lines.map((l) => ({ ...l, disbursementStatus: 'PAID' })) }
              : r
          ),
          staffAdvances: st.staffAdvances.map((adv) => {
            const matchLine = run.lines.find((l) => l.employeeId === adv.employeeId && l.advanceRecovery > 0);
            if (!matchLine) return adv;
            const nextRec = adv.recoveredAmount + matchLine.advanceRecovery;
            const nextOut = Math.max(0, adv.approvedAmount - nextRec);
            return { ...adv, recoveredAmount: nextRec, outstandingAmount: nextOut, status: nextOut === 0 ? 'SETTLED' : adv.status };
          }),
          journals: jBuilt.ok && jBuilt.entry ? [jBuilt.entry, ...st.journals] : st.journals,
          settings: { ...st.settings, voucherSequence: vchSeq },
          auditLogs: [
            { id: `faud-${Date.now()}`, tenantId: st.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor, actorRole: 'RC_ACCOUNTANT', module: 'PAYROLL', action: 'PAYROLL_DISBURSED', targetId: run.id, details: `Disbursed ${run.runNo}: Net Pay ${run.totalNetPay}` },
            ...st.auditLogs,
          ],
        });
        return { ok: true };
      },

      // =========================================================================
      // GENERAL LEDGER, BANK RECONCILIATION, CASHIER SHIFTS & EXPORTS
      // =========================================================================
      upsertGLAccount: (acct) =>
        set((s) => {
          const existingById = acct.id ? s.glAccounts.find((a) => a.id === acct.id) : undefined;
          const existingByCode = s.glAccounts.find((a) => a.code === acct.code);
          const id = existingById?.id || existingByCode?.id || acct.id || `gl-${Date.now()}`;
          const exists = s.glAccounts.some((a) => a.id === id);
          const full: IChartOfAccount = {
            ...acct,
            id,
            tenantId: s.settings.tenantId,
            normalBalance: acct.normalBalance || (acct.type === 'ASSET' || acct.type === 'EXPENSE' ? 'DEBIT' : 'CREDIT'),
          };
          return { glAccounts: exists ? s.glAccounts.map((a) => (a.id === id ? full : a)) : [...s.glAccounts, full].sort((a, b) => a.code.localeCompare(b.code)) };
        }),

      toggleGLAccountStatus: (accountId, active) => {
        const st = get();
        const acct = st.glAccounts.find((a) => a.id === accountId);
        if (!acct) return { ok: false, error: 'Account not found.' };
        if (acct.systemManaged && ['1001', '1002', '1010', '1100'].includes(acct.code) && !active) {
          return { ok: false, error: `Core control account ${acct.code} (${acct.name}) cannot be deactivated.` };
        }
        set({
          glAccounts: st.glAccounts.map((a) => (a.id === accountId ? { ...a, active } : a)),
        });
        return { ok: true };
      },

      createFinancialYear: (startYear, makeCurrent = true) => {
        const st = get();
        const seeded = seedFinancialYearWithPeriods({
          tenantId: st.settings.tenantId,
          startYear,
          isCurrent: makeCurrent,
        });
        if (st.financialYears.some((f) => f.code === seeded.financialYear.code)) {
          return { ok: false, error: `Financial year ${seeded.financialYear.code} already exists.` };
        }
        const fyId = `fy-${seeded.financialYear.code}`;
        const newFy: IFinancialYear = { ...seeded.financialYear, id: fyId };
        const newPeriods: IAccountingPeriod[] = seeded.periods.map((p, idx) => ({
          ...p,
          id: `prd-${startYear}-${idx + 1}-${Date.now()}`,
          financialYearId: fyId,
        }));
        set({
          financialYears: [
            newFy,
            ...(makeCurrent ? st.financialYears.map((f) => ({ ...f, isCurrent: false })) : st.financialYears),
          ],
          accountingPeriods: [...st.accountingPeriods, ...newPeriods],
        });
        return { ok: true };
      },

      updateAccountingPeriodStatus: (periodId, status, actor) => {
        const st = get();
        const target = st.accountingPeriods.find((p) => p.id === periodId);
        if (!target) return { ok: false, error: 'Accounting period not found.' };
        const nextPeriods = st.accountingPeriods.map((p) =>
          p.id === periodId
            ? {
                ...p,
                status,
                lockedBy: status === 'OPEN' ? undefined : actor,
                lockedAt: status === 'OPEN' ? undefined : nowIso().slice(0, 10),
              }
            : p
        );
        const lockedKeys = Array.from(
          new Set(
            nextPeriods
              .filter((p) => p.status !== 'OPEN')
              .map((p) => p.periodKey)
          )
        );
        set({
          accountingPeriods: nextPeriods,
          settings: { ...st.settings, lockedFiscalPeriods: lockedKeys },
        });
        return { ok: true };
      },

      hydrateAccountingFromBackend: (payload) =>
        set((s) => ({
          glAccounts: payload.glAccounts && payload.glAccounts.length > 0 ? payload.glAccounts : s.glAccounts,
          journals: payload.journals && payload.journals.length > 0 ? payload.journals : s.journals,
          financialYears: payload.financialYears && payload.financialYears.length > 0 ? payload.financialYears : s.financialYears,
          accountingPeriods:
            payload.accountingPeriods && payload.accountingPeriods.length > 0
              ? payload.accountingPeriods
              : s.accountingPeriods,
        })),

      postManualJournal: (input) => {
        const st = get();
        const period = input.entryDate.slice(0, 7);
        const accPeriod = st.accountingPeriods.find((p) => p.periodKey === period);
        if (accPeriod && accPeriod.status !== 'OPEN') {
          return { ok: false, error: `Accounting period ${accPeriod.label} (${period}) is ${accPeriod.status}.` };
        }
        if (st.settings.lockedFiscalPeriods.includes(period)) {
          return { ok: false, error: `Fiscal period ${period} is LOCKED.` };
        }
        const vchSeq = st.settings.voucherSequence + 1;
        const voucherNo = `${st.settings.voucherPrefix}-${vchSeq}`;
        const built = buildBalancedJournalEntry({
          id: `jrnl-man-${Date.now()}`,
          tenantId: st.settings.tenantId,
          voucherNo,
          voucherType: input.voucherType,
          entryDate: input.entryDate,
          sourceModule: 'MANUAL_JOURNAL',
          sourceDocId: voucherNo,
          narration: input.narration,
          lines: input.lines,
          postedBy: input.postedBy,
        });
        if (!built.ok || !built.entry) return { ok: false, error: built.error };

        const enrichedEntry: IJournalEntry = {
          ...built.entry,
          postingDate: todayStr(),
          approvalStatus: 'POSTED',
        };
        set({
          journals: [enrichedEntry, ...st.journals],
          settings: { ...st.settings, voucherSequence: vchSeq },
          auditLogs: [
            { id: `faud-${Date.now()}`, tenantId: st.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor: input.postedBy, actorRole: 'RC_ACCOUNTANT', module: 'GENERAL_LEDGER', action: 'MANUAL_JOURNAL', targetId: built.entry.id, details: `${voucherNo}: ${input.narration}` },
            ...st.auditLogs,
          ],
        });
        return { ok: true, voucherNo };
      },

      reverseJournalEntry: (journalId, reason, actor) => {
        const st = get();
        const orig = st.journals.find((j) => j.id === journalId);
        if (!orig) return { ok: false, error: 'Journal entry not found.' };
        if (orig.reversedByEntryId || orig.approvalStatus === 'REVERSED') {
          return { ok: false, error: 'Journal entry has already been reversed.' };
        }
        const revDate = todayStr();
        const revPeriod = revDate.slice(0, 7);
        const accPeriod = st.accountingPeriods.find((p) => p.periodKey === revPeriod);
        if (accPeriod && accPeriod.status !== 'OPEN') {
          return { ok: false, error: `Current accounting period ${accPeriod.label} is ${accPeriod.status}.` };
        }
        const vchSeq = st.settings.voucherSequence + 1;
        const voucherNo = `${st.settings.voucherPrefix}-${vchSeq}`;
        const flippedLines: IJournalLine[] = orig.lines.map((l) => ({
          ...l,
          debit: l.credit,
          credit: l.debit,
          memo: `Reversal of ${orig.voucherNo}`,
        }));
        const built = buildBalancedJournalEntry({
          id: `jrnl-rev-${Date.now()}`,
          tenantId: st.settings.tenantId,
          voucherNo,
          voucherType: 'JOURNAL',
          entryDate: revDate,
          sourceModule: 'REVERSAL',
          sourceDocId: orig.voucherNo,
          narration: `Reversal of ${orig.voucherNo}: ${reason}`,
          lines: flippedLines,
          postedBy: actor,
          reversalOfEntryId: orig.id,
        });
        if (!built.ok || !built.entry) return { ok: false, error: built.error };

        const revEntry: IJournalEntry = {
          ...built.entry,
          postingDate: revDate,
          approvalStatus: 'POSTED',
          reversalReason: reason,
          locked: true,
        };
        set({
          journals: [
            revEntry,
            ...st.journals.map((j) =>
              j.id === journalId
                ? { ...j, reversedByEntryId: revEntry.id, reversalReason: reason, approvalStatus: 'REVERSED' as const, locked: true }
                : j
            ),
          ],
          settings: { ...st.settings, voucherSequence: vchSeq },
        });
        return { ok: true };
      },

      addBankAccount: (acct) =>
        set((s) => ({
          bankAccounts: [...s.bankAccounts, { ...acct, id: `bnk-${Date.now()}`, tenantId: s.settings.tenantId }],
        })),

      importBankStatementLines: (bankAccountId, rows) =>
        set((s) => ({
          bankStatementLines: [
            ...rows.map((r, idx) => ({
              id: `bsl-${Date.now()}-${idx}`,
              tenantId: s.settings.tenantId,
              bankAccountId,
              transactionDate: r.transactionDate,
              valueDate: r.transactionDate,
              narration: r.narration,
              utrOrRef: r.utrOrRef,
              debit: r.debit,
              credit: r.credit,
              runningBalance: 0,
              matchStatus: 'UNMATCHED' as const,
            })),
            ...s.bankStatementLines,
          ],
        })),

      runBankAutoMatch: (bankAccountId) => {
        const st = get();
        const targetLines = st.bankStatementLines.filter((l) => l.bankAccountId === bankAccountId);
        const updatedTarget = autoMatchBankStatement(targetLines, st.payments, st.expenseBills);
        const matchCount = updatedTarget.filter((l) => l.matchStatus === 'AUTO_MATCHED').length;
        const mapById = new Map(updatedTarget.map((u) => [u.id, u]));

        set({
          bankStatementLines: st.bankStatementLines.map((l) => mapById.get(l.id) || l),
          payments: st.payments.map((p) => {
            const linked = updatedTarget.find((u) => u.matchedDocType === 'PAYMENT' && u.matchedDocId === p.id);
            return linked ? { ...p, gatewayReconciled: true, reconciledBankLineId: linked.id } : p;
          }),
        });
        return matchCount;
      },

      manualMatchBankLine: (lineId, docType, docId, actor) =>
        set((s) => ({
          bankStatementLines: s.bankStatementLines.map((l) =>
            l.id === lineId ? { ...l, matchStatus: 'MANUALLY_MATCHED', matchedDocType: docType, matchedDocId: docId, confidenceScore: 100 } : l
          ),
          auditLogs: [
            { id: `faud-${Date.now()}`, tenantId: s.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor, actorRole: 'RC_ACCOUNTANT', module: 'BANK_RECON', action: 'MANUAL_MATCH', targetId: lineId, details: `Matched bank line to ${docType} (${docId})` },
            ...s.auditLogs,
          ],
        })),

      openCashierShift: (cashierName, counterName, openingCash) =>
        set((s) => {
          const dt = todayStr();
          const sh: ICashierShift = {
            id: `shf-${Date.now()}`,
            tenantId: s.settings.tenantId,
            shiftNo: `SHF-${dt.replace(/-/g, '')}-${s.cashierShifts.length + 1}`,
            cashierName,
            counterName,
            openedAt: nowIso(),
            businessDate: dt,
            openingCash: roundMoney(openingCash),
            openingDenominations: {},
            cashCollected: 0,
            cashRefunded: 0,
            cashExpensesPaid: 0,
            upiCollected: 0,
            bankCollected: 0,
            cardCollected: 0,
            chequeCollected: 0,
            receiptCount: 0,
            cancelledCount: 0,
            expectedCash: roundMoney(openingCash),
            status: 'OPEN',
          };
          return { cashierShifts: [sh, ...s.cashierShifts] };
        }),

      closeCashierShift: (shiftId, actualCashCounted, denominations, explanation, lockDay, actor) => {
        const st = get();
        const sh = st.cashierShifts.find((x) => x.id === shiftId);
        if (!sh) return { ok: false, error: 'Shift not found.' };
        const expected = computeCashierShiftExpectedCash(sh);
        const variance = fromMinorUnits(toMinorUnits(actualCashCounted) - toMinorUnits(expected));
        if (variance !== 0 && !explanation.trim()) {
          return { ok: false, variance, error: `Cash variance of ${variance} detected. Explanation is mandatory before closing shift.` };
        }
        set({
          cashierShifts: st.cashierShifts.map((x) =>
            x.id === shiftId
              ? {
                  ...x,
                  expectedCash: expected,
                  actualCashCounted: roundMoney(actualCashCounted),
                  closingDenominations: denominations,
                  cashVariance: variance,
                  varianceExplanation: explanation || undefined,
                  closedAt: nowIso(),
                  status: lockDay ? 'LOCKED' : 'CLOSED',
                }
              : x
          ),
          settings: lockDay
            ? { ...st.settings, lockedDayCloseDates: Array.from(new Set([...st.settings.lockedDayCloseDates, sh.businessDate])) }
            : st.settings,
          auditLogs: [
            { id: `faud-${Date.now()}`, tenantId: st.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor, actorRole: 'RC_ACCOUNTANT', module: 'CASHIER_SHIFT', action: lockDay ? 'DAY_CLOSE_LOCKED' : 'SHIFT_CLOSED', targetId: shiftId, details: `${sh.shiftNo} Expected ${expected}, Actual ${actualCashCounted}, Variance ${variance}` },
            ...st.auditLogs,
          ],
        });
        return { ok: true, variance };
      },

      unlockDayCloseDate: (businessDate, reason, actor, actorRole) => {
        if (!['OWNER', 'TENANT_OWNER', 'PRINCIPAL', 'RC_PRINCIPAL', 'RC_OWNER', 'ADMIN', 'TENANT_ADMIN'].includes(actorRole)) {
          return { ok: false, error: 'Only Owner/Trustee or Principal can unlock a closed day register.' };
        }
        if (!reason.trim()) return { ok: false, error: 'Audit reason is mandatory to unlock day close.' };
        set((s) => ({
          settings: { ...s.settings, lockedDayCloseDates: s.settings.lockedDayCloseDates.filter((d) => d !== businessDate) },
          cashierShifts: s.cashierShifts.map((sh) =>
            sh.businessDate === businessDate && sh.status === 'LOCKED' ? { ...sh, status: 'CLOSED', unlockReason: reason, unlockedBy: actor } : sh
          ),
          auditLogs: [
            { id: `faud-${Date.now()}`, tenantId: s.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor, actorRole, module: 'DAY_CLOSE', action: 'DAY_CLOSE_UNLOCKED', targetId: businessDate, details: `Unlocked ${businessDate}: ${reason}` },
            ...s.auditLogs,
          ],
        }));
        return { ok: true };
      },

      lockFiscalPeriod: (period, actor) =>
        set((s) => ({
          settings: { ...s.settings, lockedFiscalPeriods: Array.from(new Set([...s.settings.lockedFiscalPeriods, period])) },
          auditLogs: [
            { id: `faud-${Date.now()}`, tenantId: s.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor, actorRole: 'RC_ACCOUNTANT', module: 'PERIOD_LOCK', action: 'FISCAL_PERIOD_LOCKED', targetId: period, details: `Locked accounting period ${period}` },
            ...s.auditLogs,
          ],
        })),

      updateSettings: (patch, actor) =>
        set((s) => ({
          settings: { ...s.settings, ...patch },
          auditLogs: [
            { id: `faud-${Date.now()}`, tenantId: s.settings.tenantId, timestamp: nowIso().slice(0, 16).replace('T', ' '), actor, actorRole: 'RC_ACCOUNTANT', module: 'SETTINGS', action: 'SETTINGS_UPDATED', targetId: s.settings.tenantId, details: 'Updated finance & numbering settings.' },
            ...s.auditLogs,
          ],
        })),

      updateMakerCheckerRule: (ruleId, patch) =>
        set((s) => ({
          settings: {
            ...s.settings,
            makerCheckerRules: s.settings.makerCheckerRules.map((r) => (r.id === ruleId ? { ...r, ...patch } : r)),
          },
        })),

      exportTallyXmlAndRecord: (fromDate, toDate, actor) => {
        const st = get();
        const filtered = st.journals.filter((j) => (!fromDate || j.entryDate >= fromDate) && (!toDate || j.entryDate <= toDate));
        const hash = filtered.map((j) => j.voucherNo).join('|').slice(0, 64);
        const xml = generateTallyPrimeXml({
          companyName: st.settings.institutionName,
          currency: st.settings.currency,
          journals: filtered,
        });
        const fileName = `TallyPrime_${st.settings.institutionName.replace(/\s+/g, '_')}_${fromDate}_to_${toDate}.xml`;
        set({
          tallyExports: [
            {
              id: `texp-${Date.now()}`,
              tenantId: st.settings.tenantId,
              exportedAt: nowIso().slice(0, 16).replace('T', ' '),
              exportedBy: actor,
              format: 'TALLY_XML',
              fromDate,
              toDate,
              voucherCount: filtered.length,
              status: 'COMPLETED',
              fileName,
              voucherIdsHash: hash || 'EMPTY',
            },
            ...st.tallyExports,
          ],
        });
        return { xml, voucherCount: filtered.length, fileName };
      },

      saveDashboardPreference: (patch) =>
        set((s) => ({ dashboardPreference: { ...s.dashboardPreference, ...patch } })),

      addCustomReportTemplate: (tpl) =>
        set((s) => ({
          customReports: [{ ...tpl, id: `cr-${Date.now()}`, createdAt: todayStr() }, ...s.customReports],
        })),

      collectSchoolDemoPayment: (studentId, amount, mode, refNo, collectedBy) =>
        set((s) => ({
          schoolAccounts: s.schoolAccounts.map((acc) => {
            if (acc.studentId !== studentId) return acc;
            const nextCol = roundMoney(acc.totalCollected + amount);
            const nextOut = Math.max(0, roundMoney(acc.totalBilled - nextCol));
            return {
              ...acc,
              totalCollected: nextCol,
              totalOutstanding: nextOut,
              lastPaymentDate: todayStr(),
              status: nextOut === 0 ? 'PAID' : 'PARTIAL',
              holdFlags: nextOut === 0 ? { ...acc.holdFlags, examAdmitCardHold: false } : acc.holdFlags,
            };
          }),
          auditLogs: [
            { id: `faud-${Date.now()}`, tenantId: 'tenant-edu', timestamp: nowIso().slice(0, 16).replace('T', ' '), actor: collectedBy, actorRole: 'EDU_ACCOUNTANT', module: 'SCHOOL_COLLECTION', action: 'SCHOOL_FEE_COLLECTED', targetId: studentId, details: `Collected USD ${amount} via ${mode} (${refNo})` },
            ...s.auditLogs,
          ],
        })),
    }),
    {
      name: 'businessos-unified-finance-v1',
      storage: createJSONStorage(() => createBranchScopedStorage('businessos-unified-finance-v1')),
      partialize: (state) => ({
        settings: state.settings,
        glAccounts: state.glAccounts,
        financialYears: state.financialYears,
        accountingPeriods: state.accountingPeriods,
        feeHeads: state.feeHeads,
        feePlans: state.feePlans,
        accounts: state.accounts,
        invoices: state.invoices,
        payments: state.payments,
        ledgerEntries: state.ledgerEntries,
        scholarshipSchemes: state.scholarshipSchemes,
        concessions: state.concessions,
        refunds: state.refunds,
        vendors: state.vendors,
        purchaseRequisitions: state.purchaseRequisitions,
        purchaseOrders: state.purchaseOrders,
        grns: state.grns,
        expenseBills: state.expenseBills,
        budgets: state.budgets,
        pettyCashFunds: state.pettyCashFunds,
        staffAdvances: state.staffAdvances,
        salaryStructures: state.salaryStructures,
        payrollRuns: state.payrollRuns,
        journals: state.journals,
        bankAccounts: state.bankAccounts,
        bankStatementLines: state.bankStatementLines,
        cashierShifts: state.cashierShifts,
        tallyExports: state.tallyExports,
        dunningLogs: state.dunningLogs,
        collectionFollowUps: state.collectionFollowUps,
        feeDisputes: state.feeDisputes,
        hostelCharges: state.hostelCharges,
        messDiningLogs: state.messDiningLogs,
        transportRoutes: state.transportRoutes,
        depositLedgers: state.depositLedgers,
        grantsAndDonations: state.grantsAndDonations,
        fixedAssets: state.fixedAssets,
        inventoryItems: state.inventoryItems,
        auditLogs: state.auditLogs,
        customReports: state.customReports,
        dashboardPreference: state.dashboardPreference,
        schoolAccounts: state.schoolAccounts,
      }),
    }
  )
);
registerBranchStore(useFinanceStore);

function formatINRSimple(amount: number, currency: CurrencyCode): string {
  return currency === 'INR' ? `₹${amount.toLocaleString('en-IN')}` : `$${amount.toLocaleString('en-US')}`;
}
