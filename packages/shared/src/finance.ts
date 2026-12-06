import { z } from 'zod';

// ============================================================================
// BusinessOS — Unified Institutional Finance & Double-Entry Accounting Types
// Supports Residential Colleges (INR), K-12 Schools, Coaching & Multi-Campus
// ============================================================================

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

/** Converts standard currency units (e.g. Rupees/Dollars) to integer minor units (paise/cents). */
export function toMinorUnits(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.round(amount * 100);
}

/** Converts integer minor units (paise/cents) back to standard decimal units safely. */
export function fromMinorUnits(minorUnits: number): number {
  if (!Number.isFinite(minorUnits)) return 0;
  return Math.round(minorUnits) / 100;
}

/** Safe currency rounding to 2 decimal places without float drift. */
export function roundMoney(amount: number): number {
  return fromMinorUnits(toMinorUnits(amount));
}

export function sumMoney(values: number[]): number {
  const totalMinor = values.reduce((acc, v) => acc + toMinorUnits(v), 0);
  return fromMinorUnits(totalMinor);
}

export function formatMoney(amount: number, currency: CurrencyCode | string = 'INR'): string {
  const code = (currency || 'INR').toUpperCase();
  const locale = code === 'INR' ? 'en-IN' : 'en-US';
  const safe = roundMoney(amount);
  const hasFraction = Math.abs(safe % 1) > 0.001;
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: hasFraction ? 2 : 0,
      maximumFractionDigits: hasFraction ? 2 : 0,
    }).format(safe);
  } catch {
    return `${code === 'INR' ? '₹' : '$'}${safe.toLocaleString(locale)}`;
  }
}

// ============================================================================
// 1. FEE HEADS, FEE PLANS & INSTALLMENT SCHEDULES
// ============================================================================

export type FeeHeadCategory =
  | 'ACADEMIC'
  | 'RESIDENTIAL'
  | 'MESS'
  | 'EXAMINATION'
  | 'DEPOSIT'
  | 'TRANSPORT'
  | 'FINE'
  | 'ADMISSION'
  | 'OTHER';

export type FeeFrequency = 'ONE_TIME' | 'MONTHLY' | 'QUARTERLY' | 'SEMESTER' | 'ANNUAL' | 'AD_HOC';

export interface IFeeHead {
  id: string;
  tenantId: string;
  code: string;
  name: string;
  description?: string;
  category: FeeHeadCategory;
  frequency: FeeFrequency;
  defaultAmount: number;
  refundable: boolean;
  mandatory: boolean;
  taxApplicable: boolean;
  taxRatePct: number;
  hsnSacCode?: string;
  effectiveFrom: string;
  effectiveTo?: string;
  applicableClasses: string[];
  applicableStreams: string[];
  applicableHostelTypes: ('BOYS' | 'GIRLS' | 'DAY_SCHOLAR' | 'ALL')[];
  glAccountId: string;
  active: boolean;
}

export interface IInstallmentRule {
  id: string;
  label: string;
  sequence: number;
  dueDate: string;
  graceDays: number;
  mode: 'PERCENT' | 'FIXED';
  value: number; // percent (0-100) or fixed INR/USD amount
}

export interface ILateFineRule {
  enabled: boolean;
  mode: 'FLAT' | 'PER_DAY';
  amount: number;
  maxCap: number;
  graceDays: number;
}

export interface IFeeStructurePlanItem {
  feeHeadId: string;
  feeHeadCode: string;
  feeHeadName: string;
  category: FeeHeadCategory;
  amount: number;
  taxRatePct: number;
  mandatory: boolean;
  refundable: boolean;
}

export interface IFeeStructurePlan {
  id: string;
  tenantId: string;
  code: string;
  name: string;
  academicYear: string;
  version: number;
  status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  currency: CurrencyCode;
  applicableStream: 'SCIENCE' | 'COMMERCE' | 'ARTS' | 'ALL';
  applicableClassOrYear: string;
  applicableSection?: string;
  campusId?: string;
  batchName?: string;
  semester?: string;
  scholarType: 'HOSTELLER' | 'DAY_SCHOLAR' | 'ALL';
  hostelBlockId?: string;
  roomType?: 'SINGLE' | 'DOUBLE' | 'TRIPLE' | 'DORMITORY' | 'ALL';
  studentCategory?: string;
  admissionCategory?: string;
  installmentFrequency: FeeFrequency;
  items: IFeeStructurePlanItem[];
  totalAnnualAmount: number;
  installments: IInstallmentRule[];
  lateFineRule: ILateFineRule;
  earlyPaymentDiscountPct: number;
  earlyPaymentCutoffDate?: string;
  effectiveFrom: string;
  createdBy: string;
  createdAt: string;
}

// ============================================================================
// 2. STUDENT FINANCIAL ACCOUNT, INVOICES, PAYMENTS & LEDGER
// ============================================================================

export type StudentAccountStatus = 'PAID' | 'PARTIAL' | 'PENDING' | 'OVERDUE' | 'FROZEN' | 'CLOSED';

export interface IFeeHoldFlags {
  examAdmitCardHold: boolean;
  reportCardHold: boolean;
  outingNonEmergencyHold: boolean;
  overrideReason?: string;
  overrideBy?: string;
  overrideUntil?: string;
}

export interface IStudentFinanceNote {
  id: string;
  timestamp: string;
  author: string;
  note: string;
}

export interface IStudentFeeAccount {
  id: string;
  tenantId: string;
  studentId: string;
  admissionNo: string;
  rollNo: string;
  studentName: string;
  academicYear: string;
  classOrYear: string;
  stream: string;
  section: string;
  campusId?: string;
  batchName?: string;
  semester?: string;
  studentCategory?: string;
  admissionCategory?: string;
  parentName: string;
  parentPhone: string;
  parentEmail?: string;
  isHosteller: boolean;
  hostelBlockId?: string;
  hostelBlockName?: string;
  roomNumber?: string;
  assignedFeePlanId?: string;
  assignedFeePlanName?: string;
  currency: CurrencyCode;

  totalDemand: number;
  totalConcessions: number;
  totalBilled: number;
  totalCollected: number;
  totalRefunded: number;
  totalOutstanding: number;
  advanceCredit: number;
  overdueAmount: number;
  securityDepositHeld: number;
  nextDueDate?: string;
  lastPaymentDate?: string;
  status: StudentAccountStatus;

  activeScholarshipNames: string[];
  holdFlags: IFeeHoldFlags;
  admissionsSynced: boolean;
  internalNotes: IStudentFinanceNote[];
  versionLock: number;
}

export type InvoiceStatus = 'DRAFT' | 'ISSUED' | 'PARTIAL' | 'PAID' | 'OVERDUE' | 'CANCELLED';
export type InvoiceKind = 'STANDARD' | 'BULK' | 'SCHEDULED' | 'RECURRING' | 'AD_HOC' | 'SUPPLEMENTARY';

export interface IFeeInvoiceLineItem {
  id: string;
  feeHeadId: string;
  feeHeadCode: string;
  feeHeadName: string;
  category: FeeHeadCategory;
  description: string;
  grossAmount: number;
  concessionAmount: number;
  taxAmount: number;
  netAmount: number;
  paidAmount: number;
  balanceAmount: number;
  glAccountId: string;
}

export interface IFeeInvoice {
  id: string;
  tenantId: string;
  invoiceNo: string;
  cycleKey: string; // Prevents duplicate generation for same cycle
  kind: InvoiceKind;
  studentId: string;
  studentName: string;
  rollNo: string;
  academicYear: string;
  termLabel: string;
  feePlanId?: string;
  installmentLabel?: string;
  currency: CurrencyCode;
  issueDate: string;
  dueDate: string;
  lineItems: IFeeInvoiceLineItem[];
  grossAmount: number;
  concessionAmount: number;
  taxAmount: number;
  lateFineAmount: number;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  status: InvoiceStatus;
  notes?: string;
  createdBy: string;
  createdAt: string;
  cancelledReason?: string;
  versionLock: number;
}

export type PaymentMode =
  | 'CASH'
  | 'UPI'
  | 'DYNAMIC_UPI_QR'
  | 'NET_BANKING'
  | 'NEFT'
  | 'RTGS'
  | 'IMPS'
  | 'CARD'
  | 'CHEQUE'
  | 'DD'
  | 'PAYMENT_GATEWAY'
  | 'BANK_TRANSFER'
  | 'ADVANCE_ADJUSTMENT';

export type PaymentTxnStatus =
  | 'INITIATED'
  | 'PENDING_CLEARANCE'
  | 'SUCCESSFUL'
  | 'FAILED'
  | 'BOUNCED'
  | 'REVERSED'
  | 'REFUNDED'
  | 'PARTIALLY_REFUNDED';

export type ChequeClearanceStatus = 'PENDING' | 'CLEARED' | 'BOUNCED';

export interface IPaymentAllocation {
  invoiceId: string;
  invoiceNo: string;
  feeHeadId: string;
  feeHeadName: string;
  amountApplied: number;
}

export interface IPaymentTransaction {
  id: string;
  tenantId: string;
  idempotencyKey: string;
  receiptNo: string;
  voucherNo: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  parentName?: string;
  source: 'COUNTER' | 'PARENT_PORTAL' | 'STUDENT_PORTAL' | 'ADMISSIONS' | 'BANK_RECON';
  sourceRefId?: string;
  currency: CurrencyCode;
  mode: PaymentMode;
  amount: number;
  allocatedAmount: number;
  unallocatedAdvance: number;
  allocations: IPaymentAllocation[];
  referenceNo: string;
  bankAccountId?: string;
  bankName?: string;
  chequeNo?: string;
  instrumentDate?: string;
  clearanceStatus?: ChequeClearanceStatus;
  cashDenominations?: Record<string, number>;
  gatewayProvider?: string;
  gatewayReconciled: boolean;
  reconciledBankLineId?: string;
  status: PaymentTxnStatus;
  refundedAmount: number;
  reversalOfPaymentId?: string;
  reversalReason?: string;
  cashierShiftId?: string;
  collectedBy: string;
  collectedAt: string;
  qrVerificationToken: string;
  journalEntryId?: string;
}

export type StudentLedgerEntryType =
  | 'INVOICE'
  | 'PAYMENT'
  | 'CONCESSION'
  | 'SCHOLARSHIP'
  | 'MESS_REBATE'
  | 'ADVANCE'
  | 'CREDIT_NOTE'
  | 'DEBIT_NOTE'
  | 'REFUND'
  | 'LATE_FINE'
  | 'CHEQUE_BOUNCE_REVERSAL';

export interface IStudentLedgerEntry {
  id: string;
  tenantId: string;
  studentId: string;
  academicYear: string;
  date: string;
  voucherNo: string;
  entryType: StudentLedgerEntryType;
  feeHeadName: string;
  termLabel?: string;
  debit: number;
  credit: number;
  runningBalance: number;
  paymentMode?: PaymentMode;
  reference?: string;
  status: 'POSTED' | 'PENDING' | 'REVERSED' | 'CANCELLED';
  sourceDocId: string;
  journalEntryId?: string;
  createdBy: string;
  remarks?: string;
}

// ============================================================================
// 3. SCHOLARSHIPS, CONCESSIONS & REFUNDS / NO-DUES
// ============================================================================

export type ScholarshipType =
  | 'MERIT'
  | 'ACADEMIC_PERFORMANCE'
  | 'SPORTS'
  | 'GOVERNMENT'
  | 'MINORITY'
  | 'CATEGORY_BASED'
  | 'INSTITUTIONAL'
  | 'MANAGEMENT'
  | 'NEED_BASED'
  | 'FINANCIAL_HARDSHIP'
  | 'SIBLING_DISCOUNT'
  | 'STAFF_WARD'
  | 'TRUSTEE'
  | 'FULL_WAIVER'
  | 'PARTIAL_WAIVER'
  | 'SPECIAL'
  | 'MESS_REBATE';

export type ApprovalStatus =
  | 'DRAFT'
  | 'PENDING_VERIFICATION'
  | 'PENDING_PRINCIPAL'
  | 'PENDING_TRUSTEE'
  | 'APPROVED'
  | 'REJECTED'
  | 'SETTLED';

export interface IScholarshipScheme {
  id: string;
  tenantId: string;
  code: string;
  name: string;
  type: ScholarshipType;
  discountType: 'FIXED' | 'PERCENT';
  value: number;
  maxCapAmount?: number;
  applicableFeeHeadIds: string[];
  recurrence: 'ONE_TIME' | 'SEMESTER' | 'ANNUAL';
  minPercentageEligibility?: number;
  maxRecipients?: number;
  utilizedCount: number;
  validFrom: string;
  validTo: string;
  requiresSupportingDoc: boolean;
  active: boolean;
}

export interface IConcessionOrScholarshipRequest {
  id: string;
  tenantId: string;
  requestNo: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  schemeId?: string;
  schemeName: string;
  type: ScholarshipType;
  targetInvoiceId?: string;
  feeHeadId?: string;
  requestedAmount: number;
  approvedAmount: number;
  reason: string;
  evidenceDocName?: string;
  status: ApprovalStatus;
  requestedBy: string;
  requestedAt: string;
  reviewedBy?: string;
  approvedBy?: string;
  approvedAt?: string;
  rejectionReason?: string;
  appliedToLedger: boolean;
  journalEntryId?: string;
}

export type RefundType =
  | 'ADMISSION_CANCELLATION'
  | 'EXCESS_PAYMENT'
  | 'HOSTEL_EXIT'
  | 'WITHDRAWAL'
  | 'GRADUATION'
  | 'SECURITY_DEPOSIT'
  | 'CAUTION_MONEY'
  | 'DUPLICATE_PAYMENT';

export type NoDuesDepartment = 'LIBRARY' | 'HOSTEL' | 'LABORATORY' | 'MESS' | 'TRANSPORT' | 'ACCOUNTS';

export interface INoDuesClearanceItem {
  department: NoDuesDepartment;
  cleared: boolean;
  deductionAmount: number;
  remarks: string;
  clearedBy?: string;
  clearedAt?: string;
}

export interface IRefundVoucher {
  id: string;
  tenantId: string;
  voucherNo: string;
  idempotencyKey: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  refundType: RefundType;
  sourcePaymentId?: string;
  grossEligibleAmount: number;
  noDuesItems: INoDuesClearanceItem[];
  totalDeductions: number;
  netRefundAmount: number;
  payoutMode: 'GATEWAY_REFUND' | 'NEFT' | 'IMPS' | 'CHEQUE' | 'CARRY_FORWARD';
  bankBeneficiaryName?: string;
  bankAccountMasked?: string;
  bankIfsc?: string;
  payoutReference?: string;
  status: 'REQUESTED' | 'VERIFIED' | 'APPROVED' | 'PAID' | 'REJECTED';
  requestedBy: string;
  verifiedBy?: string;
  approvedBy?: string;
  paidAt?: string;
  rejectionReason?: string;
  journalEntryId?: string;
}

// ============================================================================
// 4. VENDORS, PROCUREMENT, EXPENSES, PETTY CASH & BUDGETS
// ============================================================================

export type VendorCategory =
  | 'MESS_PROVISIONS'
  | 'MAINTENANCE_CONTRACTOR'
  | 'UTILITIES'
  | 'LAB_EQUIPMENT'
  | 'IT_SOFTWARE'
  | 'STATIONERY_BOOKS'
  | 'TRANSPORT_FUEL'
  | 'SECURITY_HOUSEKEEPING'
  | 'OTHER';

export interface IVendorAccount {
  id: string;
  tenantId: string;
  vendorCode: string;
  name: string;
  category: VendorCategory;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  gstin?: string;
  pan?: string;
  tdsSection?: string;
  tdsRatePct?: number;
  bankName?: string;
  bankAccountMasked?: string;
  ifsc?: string;
  creditPeriodDays: number;
  totalPurchases: number;
  totalPaid: number;
  outstandingPayable: number;
  active: boolean;
}

export type ExpenseCategory =
  | 'HOSTEL_MAINTENANCE'
  | 'MESS_FOOD_SUPPLIES'
  | 'ELECTRICITY'
  | 'WATER'
  | 'INTERNET'
  | 'ACADEMIC_SUPPLIES'
  | 'LABORATORY'
  | 'LIBRARY'
  | 'TRANSPORT'
  | 'FUEL'
  | 'VEHICLE_MAINTENANCE'
  | 'SECURITY'
  | 'HOUSEKEEPING'
  | 'MEDICAL'
  | 'REPAIRS'
  | 'EVENTS'
  | 'SOFTWARE_TECH'
  | 'STAFF_WELFARE'
  | 'ADMINISTRATION'
  | 'CONSTRUCTION'
  | 'OTHER';

export interface IPurchaseRequisitionItem {
  id: string;
  description: string;
  unit: string;
  quantity: number;
  estimatedUnitCost: number;
  totalEstimated: number;
}

export interface IVendorQuotation {
  vendorId: string;
  vendorName: string;
  quotedAmount: number;
  deliveryDays: number;
  notes?: string;
  selected: boolean;
}

export interface IPurchaseRequisition {
  id: string;
  tenantId: string;
  prNumber: string;
  department: string;
  costCenter: string;
  requestedBy: string;
  requestedAt: string;
  requiredByDate: string;
  items: IPurchaseRequisitionItem[];
  estimatedTotal: number;
  budgetId?: string;
  quotations: IVendorQuotation[];
  status: 'DRAFT' | 'SUBMITTED' | 'DEPT_APPROVED' | 'FINANCE_VERIFIED' | 'APPROVED' | 'PO_ISSUED' | 'REJECTED';
  rejectionReason?: string;
}

export interface IPurchaseOrder {
  id: string;
  tenantId: string;
  poNumber: string;
  prId?: string;
  vendorId: string;
  vendorName: string;
  department: string;
  costCenter: string;
  budgetId?: string;
  items: { itemId: string; description: string; unit: string; orderedQty: number; receivedQty: number; unitPrice: number; taxPct: number; lineTotal: number }[];
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  issueDate: string;
  expectedDeliveryDate: string;
  status: 'ISSUED' | 'PARTIAL_RECEIVED' | 'RECEIVED' | 'BILLED' | 'CANCELLED';
  approvedBy: string;
}

export interface IGoodsReceiptNote {
  id: string;
  tenantId: string;
  grnNumber: string;
  poId: string;
  poNumber: string;
  vendorId: string;
  receivedBy: string;
  receivedAt: string;
  lines: { itemId: string; description: string; qtyReceived: number; condition: 'GOOD' | 'DAMAGED' | 'SHORT' }[];
  notes?: string;
}

export interface IExpenseBill {
  id: string;
  tenantId: string;
  billNumber: string;
  title: string;
  category: ExpenseCategory;
  department: string;
  costCenter: string;
  campusId?: string;
  hostelBlockId?: string;
  vendorId?: string;
  vendorName: string;
  sourceModule: 'MANUAL' | 'HOSTEL_COMPLAINT' | 'MESS_OPS' | 'PROCUREMENT' | 'UTILITY' | 'REIMBURSEMENT';
  sourceRefId?: string; // e.g., complaint id 'hc-1' or PO id
  poId?: string;
  grnId?: string;
  threeWayMatched?: boolean;
  vendorInvoiceNo: string;
  billDate: string;
  dueDate: string;
  grossAmount: number;
  taxAmount: number;
  tdsAmount: number;
  netPayable: number;
  paidAmount: number;
  balanceAmount: number;
  budgetId?: string;
  recurring?: boolean;
  emergency?: boolean;
  attachmentNames: string[];
  description: string;
  submittedBy: string;
  verifiedBy?: string;
  approvedBy?: string;
  status: 'DRAFT' | 'SUBMITTED' | 'VERIFIED' | 'APPROVED' | 'SCHEDULED' | 'PARTIAL_PAID' | 'PAID' | 'REJECTED';
  rejectionReason?: string;
  paymentHistory: { id: string; date: string; amount: number; mode: PaymentMode; refNo: string; paidBy: string; bankAccountId?: string }[];
  journalEntryId?: string;
  glExpenseAccountId: string;
}

export interface IBudgetAllocation {
  id: string;
  tenantId: string;
  name: string;
  financialYear: string;
  budgetType: 'ANNUAL_INSTITUTIONAL' | 'ACADEMIC_DEPT' | 'HOSTEL' | 'MESS' | 'LIBRARY' | 'LABORATORY' | 'TRANSPORT' | 'MAINTENANCE' | 'EVENT' | 'PROJECT';
  department: string;
  costCenter: string;
  plannedIncome: number;
  approvedExpenditure: number;
  alertThresholdPct: number;
  status: 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'LOCKED';
  approvedBy?: string;
  effectiveFrom: string;
  effectiveTo: string;
}

export interface IPettyCashTransaction {
  id: string;
  date: string;
  type: 'ISSUE_FLOAT' | 'EXPENSE' | 'RETURN_CASH' | 'REPLENISHMENT';
  amount: number;
  purpose: string;
  receiptRef?: string;
  actor: string;
  approvedBy?: string;
}

export interface IPettyCashFund {
  id: string;
  tenantId: string;
  name: string;
  custodianName: string;
  department: string;
  openingBalance: number;
  maxLimit: number;
  currentBalance: number;
  status: 'ACTIVE' | 'CLOSED';
  transactions: IPettyCashTransaction[];
}

export interface IStaffAdvance {
  id: string;
  tenantId: string;
  advanceNo: string;
  employeeId: string;
  employeeName: string;
  department: string;
  advanceType: 'SALARY' | 'EMERGENCY' | 'TRAVEL' | 'PURCHASE' | 'EVENT';
  requestedAmount: number;
  approvedAmount: number;
  paidAmount: number;
  recoveredAmount: number;
  outstandingAmount: number;
  monthlyInstallmentDeduction: number;
  reason: string;
  status: 'REQUESTED' | 'APPROVED' | 'DISBURSED' | 'SETTLED' | 'REJECTED';
  issuedAt?: string;
}

// ============================================================================
// 5. PAYROLL & STAFF FINANCE
// ============================================================================

export interface ISalaryStructure {
  id: string;
  tenantId: string;
  employeeId: string;
  employeeName: string;
  employeeType: 'FACULTY' | 'HOSTEL_STAFF' | 'ADMIN_STAFF';
  department: string;
  designation: string;
  bankAccountMasked?: string;
  ifsc?: string;
  basicPay: number;
  hra: number;
  da: number;
  teachingAllowance: number;
  hostelDutyAllowance: number;
  nightDutyAllowance: number;
  transportAllowance: number;
  otherEarnings: number;
  epfEmployeePct: number;
  esiEmployeePct: number;
  professionalTax: number;
  tdsMonthly: number;
}

export interface IPayrollLineItem {
  employeeId: string;
  employeeName: string;
  employeeType: 'FACULTY' | 'HOSTEL_STAFF' | 'ADMIN_STAFF';
  department: string;
  workingDays: number;
  presentDays: number;
  lopDays: number;
  substitutePeriodsCount: number;
  substituteBonus: number;
  grossEarnings: number;
  lopDeduction: number;
  epfDeduction: number;
  esiDeduction: number;
  ptDeduction: number;
  tdsDeduction: number;
  advanceRecovery: number;
  totalDeductions: number;
  netPay: number;
  disbursementStatus: 'PENDING' | 'PAID';
  payslipNo: string;
}

export interface IPayrollRun {
  id: string;
  tenantId: string;
  runNo: string;
  monthYear: string; // YYYY-MM
  status: 'DRAFT' | 'REVIEW' | 'APPROVED' | 'DISBURSED';
  lines: IPayrollLineItem[];
  totalGross: number;
  totalDeductions: number;
  totalNetPay: number;
  preparedBy: string;
  approvedBy?: string;
  disbursedAt?: string;
  journalEntryId?: string;
}

// ============================================================================
// 6. DOUBLE-ENTRY ACCOUNTING, BANK RECONCILIATION & CASHIER SHIFTS
// ============================================================================

export type GLAccountType = 'ASSET' | 'LIABILITY' | 'EQUITY' | 'INCOME' | 'EXPENSE';

export type PeriodStatus = 'OPEN' | 'SOFT_LOCKED' | 'CLOSED';

export interface IFinancialYear {
  id: string;
  tenantId: string;
  code: string; // e.g. FY2026-27
  label: string; // e.g. FY 2026-27 (Apr 2026 - Mar 2027)
  startDate: string; // YYYY-04-01
  endDate: string; // YYYY-03-31
  status: PeriodStatus;
  isCurrent: boolean;
  closedBy?: string;
  closedAt?: string;
}

export interface IAccountingPeriod {
  id: string;
  tenantId: string;
  financialYearId: string;
  financialYearCode: string;
  periodKey: string; // YYYY-MM
  label: string; // Apr 2026
  startDate: string;
  endDate: string;
  status: PeriodStatus;
  lockedBy?: string;
  lockedAt?: string;
}

export interface IChartOfAccount {
  id: string;
  tenantId: string;
  code: string;
  name: string;
  type: GLAccountType;
  groupName: string;
  parentAccountCode?: string;
  normalBalance?: 'DEBIT' | 'CREDIT';
  description?: string;
  institutionScope?: 'ALL' | 'EDUCATION' | 'RESIDENTIAL_COLLEGE';
  branchId?: string;
  systemManaged: boolean;
  openingBalance: number;
  active: boolean;
}

export interface IAccountRegisterEntry {
  journalId: string;
  date: string;
  voucherNo: string;
  voucherType: VoucherType;
  particulars: string;
  contraAccounts: string;
  sourceModule: string;
  debit: number;
  credit: number;
  runningBalance: number;
  reversedByEntryId?: string;
  reversalOfEntryId?: string;
}

export interface ICashFlowStatement {
  operatingInflows: number;
  operatingOutflows: number;
  netOperatingCash: number;
  investingNetCash: number;
  financingNetCash: number;
  openingCashAndBank: number;
  netCashChange: number;
  closingCashAndBank: number;
  lines: { section: 'OPERATING' | 'INVESTING' | 'FINANCING'; label: string; amount: number }[];
}

export type VoucherType =
  | 'RECEIPT'
  | 'PAYMENT'
  | 'CONTRA'
  | 'JOURNAL'
  | 'PURCHASE'
  | 'SALES'
  | 'DEBIT_NOTE'
  | 'CREDIT_NOTE'
  | 'OPENING_BALANCE';

export interface IJournalLine {
  glAccountId: string;
  glAccountCode: string;
  glAccountName: string;
  debit: number;
  credit: number;
  costCenter?: string;
  memo?: string;
}

export interface IJournalEntry {
  id: string;
  tenantId: string;
  voucherNo: string;
  voucherType: VoucherType;
  entryDate: string;
  fiscalPeriod: string; // YYYY-MM
  sourceModule:
    | 'FEE_INVOICE'
    | 'FEE_PAYMENT'
    | 'CONCESSION'
    | 'CHEQUE_BOUNCE'
    | 'REFUND'
    | 'EXPENSE_BILL'
    | 'VENDOR_PAYMENT'
    | 'PETTY_CASH'
    | 'PAYROLL'
    | 'BANK_CHARGE'
    | 'MANUAL_JOURNAL'
    | 'REVERSAL';
  sourceDocId: string;
  narration: string;
  lines: IJournalLine[];
  totalDebit: number;
  totalCredit: number;
  postedBy: string;
  postedAt: string;
  branchId?: string;
  financialYear?: string;
  postingDate?: string;
  approvalStatus?: 'DRAFT' | 'APPROVED' | 'POSTED' | 'REVERSED';
  reversalReason?: string;
  reversedByEntryId?: string;
  reversalOfEntryId?: string;
  locked: boolean;
}

export interface IBankAccount {
  id: string;
  tenantId: string;
  bankName: string;
  accountName: string;
  accountNumberMasked: string;
  ifsc: string;
  branch: string;
  accountType: 'CURRENT' | 'SAVINGS' | 'ESCROW' | 'FD';
  currency: CurrencyCode;
  openingBalance: number;
  glAccountId: string;
  active: boolean;
}

export interface IBankStatementLine {
  id: string;
  tenantId: string;
  bankAccountId: string;
  transactionDate: string;
  valueDate: string;
  narration: string;
  utrOrRef: string;
  debit: number;
  credit: number;
  runningBalance: number;
  matchStatus: 'UNMATCHED' | 'AUTO_MATCHED' | 'MANUALLY_MATCHED' | 'UNIDENTIFIED_SUSPENSE' | 'BANK_CHARGE';
  matchedDocType?: 'PAYMENT' | 'EXPENSE_PAYMENT' | 'PAYROLL' | 'CONTRA';
  matchedDocId?: string;
  confidenceScore?: number;
}

export type CashierShiftStatus = 'OPEN' | 'CLOSED' | 'LOCKED';

export interface ICashierShift {
  id: string;
  tenantId: string;
  shiftNo: string;
  cashierName: string;
  counterName: string;
  openedAt: string;
  closedAt?: string;
  businessDate: string; // YYYY-MM-DD
  openingCash: number;
  openingDenominations: Record<string, number>;
  cashCollected: number;
  cashRefunded: number;
  cashExpensesPaid: number;
  upiCollected: number;
  bankCollected: number;
  cardCollected: number;
  chequeCollected: number;
  receiptCount: number;
  cancelledCount: number;
  expectedCash: number;
  actualCashCounted?: number;
  closingDenominations?: Record<string, number>;
  cashVariance?: number;
  varianceExplanation?: string;
  varianceApprovedBy?: string;
  status: CashierShiftStatus;
  unlockReason?: string;
  unlockedBy?: string;
}

// ============================================================================
// 7. TAX, MAKER-CHECKER GOVERNANCE, SETTINGS & AUDIT
// ============================================================================

export interface ITaxConfig {
  gstEnabled: boolean;
  gstin?: string;
  defaultEducationalFeeExempt: boolean;
  ancillaryServiceGstPct: number;
  tdsEnabled: boolean;
  tanNumber?: string;
  defaultContractorTdsPct: number;
  professionalTdsPct: number;
  pfEmployerPct: number;
  pfEmployeePct: number;
}

export interface IMakerCheckerRule {
  id: string;
  actionType:
    | 'FEE_WAIVER'
    | 'REFUND'
    | 'RECEIPT_REVERSAL'
    | 'MANUAL_JOURNAL'
    | 'VENDOR_PAYMENT'
    | 'PURCHASE_ORDER'
    | 'EMERGENCY_EXPENSE'
    | 'PAYROLL_APPROVAL'
    | 'DAY_CLOSE_UNLOCK'
    | 'PERIOD_UNLOCK';
  label: string;
  thresholdAmount: number;
  preventSelfApproval: boolean;
  approverRoles: string[];
  active: boolean;
}

export interface IFinanceSettings {
  tenantId: string;
  institutionName: string;
  address: string;
  currency: CurrencyCode;
  financialYear: string;
  academicYear: string;
  invoicePrefix: string;
  receiptPrefix: string;
  voucherPrefix: string;
  refundPrefix: string;
  poPrefix: string;
  expensePrefix: string;
  payrollPrefix: string;
  receiptSequence: number;
  invoiceSequence: number;
  voucherSequence: number;
  refundSequence: number;
  poSequence: number;
  expenseSequence: number;
  upiVpa: string;
  upiMerchantName: string;
  allowPartialPayments: boolean;
  allowAdvancePayments: boolean;
  minimumLeaveDaysForMessRebate: number;
  dailyMessRebateINR: number;
  lockedFiscalPeriods: string[];
  lockedDayCloseDates: string[];
  taxConfig: ITaxConfig;
  makerCheckerRules: IMakerCheckerRule[];
  feeHoldThresholds: {
    overdueDaysBeforeAdmitCardHold: number;
    overdueAmountThreshold: number;
    enforceExamAdmitCardHold: boolean;
    enforceReportCardHold: boolean;
    enforceOutingNonEmergencyHold: boolean;
  };
}

export interface IFinanceAuditLog {
  id: string;
  tenantId: string;
  timestamp: string;
  actor: string;
  actorRole: string;
  module: string;
  action: string;
  targetId: string;
  details: string;
  previousValue?: string;
  newValue?: string;
}

export interface ITallyExportLog {
  id: string;
  tenantId: string;
  exportedAt: string;
  exportedBy: string;
  format: 'TALLY_XML' | 'EXCEL_CSV' | 'GST_SUMMARY';
  fromDate: string;
  toDate: string;
  voucherCount: number;
  status: 'COMPLETED' | 'FAILED';
  fileName: string;
  voucherIdsHash: string;
}

export interface ICollectionFollowUp {
  id: string;
  tenantId: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  channel: 'WHATSAPP' | 'SMS' | 'EMAIL' | 'CALL' | 'IN_PERSON';
  contactedPerson: string;
  notes: string;
  followUpDate: string;
  nextReminderDate?: string;
  promisedDate?: string;
  promisedAmount: number;
  commitmentStatus: 'NONE' | 'OPEN' | 'KEPT' | 'BROKEN';
  createdBy: string;
  createdAt: string;
}

export interface IFeeDispute {
  id: string;
  tenantId: string;
  disputeNo: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  invoiceId?: string;
  invoiceNo?: string;
  category: 'WRONG_FEE_HEAD' | 'DUPLICATE_CHARGE' | 'CONCESSION_PENDING' | 'HOSTEL_MESS_REBATE' | 'TRANSPORT_CHANGE' | 'OTHER';
  disputedAmount: number;
  adjustedAmount: number;
  reason: string;
  status: 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED_ADJUSTED' | 'REJECTED';
  raisedBy: string;
  raisedAt: string;
  resolvedBy?: string;
  resolvedAt?: string;
  resolutionNote?: string;
}

export interface IReceivableSegmentBreakdown {
  segment: string;
  studentsCount: number;
  totalBilled: number;
  totalCollected: number;
  totalOutstanding: number;
  overdueAmount: number;
  collectionPct: number;
}

export interface IReceivableAnalyticsSummary {
  totalBilled: number;
  totalCollected: number;
  collectionPct: number;
  outstandingFees: number;
  overdueFees: number;
  collectionEfficiencyPct: number;
  avgCollectionDelayDays: number;
  byClass: IReceivableSegmentBreakdown[];
  byStream: IReceivableSegmentBreakdown[];
  byCampus: IReceivableSegmentBreakdown[];
}

export interface IDashboardViewPreference {
  hiddenWidgets: string[];
  widgetOrder: string[];
  defaultRange: 'TODAY' | '7D' | '30D' | 'TERM' | 'FY';
}

// ============================================================================
// 8. ZOD VALIDATION SCHEMAS
// ============================================================================

export const CreateFeeHeadSchema = z.object({
  code: z.string().trim().min(2).max(20),
  name: z.string().trim().min(2).max(80),
  category: z.enum(['ACADEMIC', 'RESIDENTIAL', 'MESS', 'EXAMINATION', 'DEPOSIT', 'TRANSPORT', 'FINE', 'ADMISSION', 'OTHER']),
  frequency: z.enum(['ONE_TIME', 'MONTHLY', 'QUARTERLY', 'SEMESTER', 'ANNUAL', 'AD_HOC']),
  defaultAmount: z.number().min(0),
  refundable: z.boolean().default(false),
  mandatory: z.boolean().default(true),
  taxApplicable: z.boolean().default(false),
  taxRatePct: z.number().min(0).max(28).default(0),
  glAccountId: z.string().min(1),
});

export const BatchGenerateInvoicesSchema = z.object({
  cycleKey: z.string().trim().min(3).max(80),
  termLabel: z.string().trim().min(2).max(80),
  feePlanId: z.string().optional(),
  installmentLabel: z.string().optional(),
  issueDate: z.string().min(8),
  dueDate: z.string().min(8),
  streamFilter: z.string().default('ALL'),
  scholarType: z.enum(['ALL', 'HOSTELLER', 'DAY_SCHOLAR']).default('ALL'),
  hostelBlockId: z.string().default('ALL'),
});

export const CollectPaymentSchema = z.object({
  idempotencyKey: z.string().min(6),
  studentId: z.string().min(1),
  amount: z.number().positive('Payment amount must be greater than zero'),
  mode: z.enum([
    'CASH',
    'UPI',
    'DYNAMIC_UPI_QR',
    'NET_BANKING',
    'NEFT',
    'RTGS',
    'IMPS',
    'CARD',
    'CHEQUE',
    'DD',
    'PAYMENT_GATEWAY',
    'BANK_TRANSFER',
    'ADVANCE_ADJUSTMENT',
  ]),
  referenceNo: z.string().trim().min(2, 'Payment reference / receipt ref required'),
  bankAccountId: z.string().optional(),
  chequeNo: z.string().optional(),
  bankName: z.string().optional(),
  instrumentDate: z.string().optional(),
  allocations: z
    .array(
      z.object({
        invoiceId: z.string().min(1),
        feeHeadId: z.string().min(1),
        amountApplied: z.number().positive(),
      })
    )
    .optional(),
});

export const CreateJournalEntrySchema = z.object({
  voucherType: z.enum(['RECEIPT', 'PAYMENT', 'CONTRA', 'JOURNAL', 'PURCHASE', 'SALES', 'DEBIT_NOTE', 'CREDIT_NOTE', 'OPENING_BALANCE']),
  entryDate: z.string().min(8),
  postingDate: z.string().min(8).optional(),
  financialYear: z.string().trim().optional(),
  branchId: z.string().trim().optional(),
  narration: z.string().trim().min(3),
  lines: z
    .array(
      z.object({
        glAccountId: z.string().min(1),
        glAccountCode: z.string().min(1),
        glAccountName: z.string().min(1),
        debit: z.number().min(0),
        credit: z.number().min(0),
        costCenter: z.string().optional(),
        memo: z.string().optional(),
      })
    )
    .min(2, 'Double-entry journal requires at least two lines'),
});

export const UpsertGLAccountSchema = z.object({
  id: z.string().optional(),
  code: z.string().trim().min(2).max(20),
  name: z.string().trim().min(2).max(120),
  type: z.enum(['ASSET', 'LIABILITY', 'EQUITY', 'INCOME', 'EXPENSE']),
  groupName: z.string().trim().min(2).max(80),
  parentAccountCode: z.string().trim().max(20).optional(),
  normalBalance: z.enum(['DEBIT', 'CREDIT']).optional(),
  description: z.string().trim().max(240).optional(),
  institutionScope: z.enum(['ALL', 'EDUCATION', 'RESIDENTIAL_COLLEGE']).default('ALL'),
  branchId: z.string().trim().optional(),
  openingBalance: z.number().default(0),
  active: z.boolean().default(true),
});

export const CreateFinancialYearSchema = z.object({
  startYear: z.number().int().min(2000).max(2100),
  makeCurrent: z.boolean().default(true),
});

export const UpdatePeriodStatusSchema = z.object({
  status: z.enum(['OPEN', 'SOFT_LOCKED', 'CLOSED']),
});

export const ReverseJournalSchema = z.object({
  reason: z.string().trim().min(3, 'Reversal reason is required').max(240),
  reversalDate: z.string().min(8).optional(),
});

export const UpsertFeePlanSchema = z.object({
  id: z.string().optional(),
  code: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(120),
  academicYear: z.string().trim().min(4).max(20),
  applicableStream: z.enum(['SCIENCE', 'COMMERCE', 'ARTS', 'ALL']).default('ALL'),
  applicableClassOrYear: z.string().trim().min(1).max(60),
  applicableSection: z.string().trim().optional(),
  campusId: z.string().trim().optional(),
  batchName: z.string().trim().optional(),
  semester: z.string().trim().optional(),
  scholarType: z.enum(['HOSTELLER', 'DAY_SCHOLAR', 'ALL']).default('ALL'),
  hostelBlockId: z.string().optional(),
  studentCategory: z.string().optional(),
  admissionCategory: z.string().optional(),
  installmentFrequency: z.enum(['ONE_TIME', 'MONTHLY', 'QUARTERLY', 'SEMESTER', 'ANNUAL', 'AD_HOC']).default('ANNUAL'),
  items: z
    .array(
      z.object({
        feeHeadId: z.string().min(1),
        feeHeadCode: z.string().min(1),
        feeHeadName: z.string().min(1),
        category: z.enum(['ACADEMIC', 'RESIDENTIAL', 'MESS', 'EXAMINATION', 'DEPOSIT', 'TRANSPORT', 'FINE', 'ADMISSION', 'OTHER']),
        amount: z.number().min(0),
        taxRatePct: z.number().min(0).max(28).default(0),
        mandatory: z.boolean().default(true),
        refundable: z.boolean().default(false),
      })
    )
    .min(1, 'Fee plan requires at least one fee head item'),
  installments: z
    .array(
      z.object({
        id: z.string().min(1),
        label: z.string().min(1),
        sequence: z.number().int().positive(),
        dueDate: z.string().min(8),
        graceDays: z.number().int().min(0).default(0),
        mode: z.enum(['PERCENT', 'FIXED']),
        value: z.number().min(0),
      })
    )
    .default([]),
  lateFineRule: z
    .object({
      enabled: z.boolean().default(false),
      mode: z.enum(['FLAT', 'PER_DAY']).default('PER_DAY'),
      amount: z.number().min(0).default(0),
      maxCap: z.number().min(0).default(0),
      graceDays: z.number().int().min(0).default(0),
    })
    .default({ enabled: false, mode: 'PER_DAY', amount: 0, maxCap: 0, graceDays: 0 }),
  earlyPaymentDiscountPct: z.number().min(0).max(100).default(0),
  effectiveFrom: z.string().min(8).optional(),
});

export const IssueSingleInvoiceSchema = z.object({
  studentId: z.string().min(1),
  kind: z.enum(['STANDARD', 'BULK', 'SCHEDULED', 'RECURRING', 'AD_HOC', 'SUPPLEMENTARY']).default('AD_HOC'),
  termLabel: z.string().trim().min(2).max(80),
  issueDate: z.string().min(8).optional(),
  dueDate: z.string().min(8),
  notes: z.string().max(240).optional(),
  items: z
    .array(
      z.object({
        feeHeadId: z.string().min(1),
        amount: z.number().positive(),
        description: z.string().optional(),
      })
    )
    .min(1, 'At least one invoice line item is required'),
});

export const CancelInvoiceCreditNoteSchema = z.object({
  reason: z.string().trim().min(3, 'Credit note / cancellation reason is required').max(240),
});

export const UpsertScholarshipSchemeSchema = z.object({
  id: z.string().optional(),
  code: z.string().trim().min(2).max(30),
  name: z.string().trim().min(2).max(120),
  type: z.enum([
    'MERIT',
    'ACADEMIC_PERFORMANCE',
    'SPORTS',
    'GOVERNMENT',
    'MINORITY',
    'CATEGORY_BASED',
    'INSTITUTIONAL',
    'MANAGEMENT',
    'NEED_BASED',
    'FINANCIAL_HARDSHIP',
    'SIBLING_DISCOUNT',
    'STAFF_WARD',
    'TRUSTEE',
    'FULL_WAIVER',
    'PARTIAL_WAIVER',
    'SPECIAL',
    'MESS_REBATE',
  ]),
  discountType: z.enum(['FIXED', 'PERCENT']),
  value: z.number().positive(),
  maxCapAmount: z.number().min(0).optional(),
  applicableFeeHeadIds: z.array(z.string()).default([]),
  recurrence: z.enum(['ONE_TIME', 'SEMESTER', 'ANNUAL']).default('ANNUAL'),
  minPercentageEligibility: z.number().min(0).max(100).optional(),
  maxRecipients: z.number().int().positive().optional(),
  validFrom: z.string().min(8),
  validTo: z.string().min(8),
  requiresSupportingDoc: z.boolean().default(true),
  active: z.boolean().default(true),
});

export const CreateConcessionRequestSchema = z.object({
  studentId: z.string().min(1),
  schemeId: z.string().optional(),
  schemeName: z.string().trim().min(2).max(120),
  type: UpsertScholarshipSchemeSchema.shape.type,
  targetInvoiceId: z.string().optional(),
  feeHeadId: z.string().optional(),
  requestedAmount: z.number().positive(),
  reason: z.string().trim().min(3).max(300),
  evidenceDocName: z.string().optional(),
});

export const ReviewConcessionSchema = z.object({
  approve: z.boolean(),
  approvedAmount: z.number().min(0),
  rejectionReason: z.string().max(240).optional(),
});

export const CancelReceiptSchema = z.object({
  reason: z.string().trim().min(3, 'Receipt cancellation reason is required').max(240),
});

export const ChequeClearanceActionSchema = z.object({
  action: z.enum(['CLEAR', 'BOUNCE']),
  bouncePenalty: z.number().min(0).default(500),
  reason: z.string().max(240).optional(),
});

export const CreateCollectionFollowUpSchema = z.object({
  studentId: z.string().min(1),
  channel: z.enum(['WHATSAPP', 'SMS', 'EMAIL', 'CALL', 'IN_PERSON']),
  contactedPerson: z.string().trim().min(2).max(100),
  notes: z.string().trim().min(2).max(400),
  nextReminderDate: z.string().optional(),
  promisedDate: z.string().optional(),
  promisedAmount: z.number().min(0).default(0),
});

export const UpdateCommitmentStatusSchema = z.object({
  commitmentStatus: z.enum(['NONE', 'OPEN', 'KEPT', 'BROKEN']),
});

export const CreateFeeDisputeSchema = z.object({
  studentId: z.string().min(1),
  invoiceId: z.string().optional(),
  category: z.enum(['WRONG_FEE_HEAD', 'DUPLICATE_CHARGE', 'CONCESSION_PENDING', 'HOSTEL_MESS_REBATE', 'TRANSPORT_CHANGE', 'OTHER']),
  disputedAmount: z.number().positive(),
  reason: z.string().trim().min(3).max(300),
});

export const ResolveFeeDisputeSchema = z.object({
  status: z.enum(['UNDER_REVIEW', 'RESOLVED_ADJUSTED', 'REJECTED']),
  adjustedAmount: z.number().min(0).default(0),
  resolutionNote: z.string().trim().min(2).max(300),
});

export const UpsertStudentFeeAccountSchema = z.object({
  studentId: z.string().min(1),
  admissionNo: z.string().trim().min(1),
  rollNo: z.string().trim().min(1),
  studentName: z.string().trim().min(2),
  academicYear: z.string().trim().default('2026-27'),
  classOrYear: z.string().trim().min(1),
  stream: z.string().trim().default('GENERAL'),
  section: z.string().trim().default('A'),
  campusId: z.string().optional(),
  batchName: z.string().optional(),
  semester: z.string().optional(),
  studentCategory: z.string().optional(),
  admissionCategory: z.string().optional(),
  parentName: z.string().trim().default('Parent/Guardian'),
  parentPhone: z.string().trim().default(''),
  parentEmail: z.string().optional(),
  isHosteller: z.boolean().default(false),
  assignedFeePlanId: z.string().optional(),
  assignedFeePlanName: z.string().optional(),
  totalDemand: z.number().min(0).default(0),
});

// ============================================================================
// 9. RESIDENTIAL COLLEGE ACCOUNTING (HOSTEL, MESS, TRANSPORT, DEPOSITS)
// ============================================================================

export type HostelChargeType =
  | 'HOSTEL_RENT'
  | 'ELECTRICITY'
  | 'WATER'
  | 'LAUNDRY'
  | 'MAINTENANCE'
  | 'PENALTY'
  | 'ROOM_TRANSFER_ADJUSTMENT';

export interface IHostelBillingRecord {
  id: string;
  tenantId: string;
  voucherNo: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  hostelBlockName: string;
  roomNumber: string;
  chargeType: HostelChargeType;
  billingMonth: string; // YYYY-MM
  amount: number; // Negative allowed only for ROOM_TRANSFER_ADJUSTMENT credit
  description: string;
  billedDate: string;
  journalEntryId?: string;
  createdBy: string;
}

export interface IMessDiningLog {
  id: string;
  tenantId: string;
  monthKey: string; // YYYY-MM
  hostelBlockName: string;
  activeHostellers: number;
  mealsServed: number;
  guestMealsCount: number;
  guestMealRevenue: number;
  messPlanBilledRevenue: number;
  foodPurchaseCost: number;
  wastageKg: number;
  wastageCost: number;
  notes?: string;
  journalEntryId?: string;
  recordedBy: string;
  recordedAt: string;
}

export interface ITransportRouteLedger {
  id: string;
  tenantId: string;
  routeCode: string;
  routeName: string;
  vehicleNumber: string;
  driverName: string;
  assignedStudents: number;
  monthlyFeeCollected: number;
  driverSalaryAllocated: number;
  fuelExpense: number;
  repairsAndMaintenance: number;
  insuranceAndPermitCost: number;
  vehicleDepreciation: number;
  active: boolean;
}

export interface IDepositLedgerEntry {
  id: string;
  tenantId: string;
  depositNo: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  depositType: 'HOSTEL_CAUTION' | 'SECURITY' | 'MESS_CAUTION';
  glAccountCode: '2010' | '2011';
  receiptAmount: number;
  damageRecoveryAmount: number;
  forfeitedAmount: number;
  refundedAmount: number;
  balanceHeld: number;
  status: 'HELD' | 'PARTIAL_REFUNDED' | 'SETTLED';
  receivedDate: string;
  settledDate?: string;
  settlementNotes?: string;
  journalEntryId?: string;
}

export const HostelChargeSchema = z.object({
  studentId: z.string().min(1),
  hostelBlockName: z.string().trim().min(1),
  roomNumber: z.string().trim().min(1),
  chargeType: z.enum(['HOSTEL_RENT', 'ELECTRICITY', 'WATER', 'LAUNDRY', 'MAINTENANCE', 'PENALTY', 'ROOM_TRANSFER_ADJUSTMENT']),
  billingMonth: z.string().regex(/^\d{4}-\d{2}$/),
  amount: z.number().refine((v) => v !== 0, 'Amount cannot be zero'),
  description: z.string().trim().min(2).max(240),
});

export const MessDiningLogSchema = z.object({
  monthKey: z.string().regex(/^\d{4}-\d{2}$/),
  hostelBlockName: z.string().trim().min(1).default('All Hostels'),
  activeHostellers: z.number().int().min(0),
  mealsServed: z.number().int().min(0),
  guestMealsCount: z.number().int().min(0).default(0),
  guestMealRevenue: z.number().min(0).default(0),
  messPlanBilledRevenue: z.number().min(0).default(0),
  foodPurchaseCost: z.number().min(0),
  wastageKg: z.number().min(0).default(0),
  wastageCost: z.number().min(0).default(0),
  notes: z.string().max(240).optional(),
});

export const UpsertTransportRouteSchema = z.object({
  id: z.string().optional(),
  routeCode: z.string().trim().min(2).max(30),
  routeName: z.string().trim().min(2).max(120),
  vehicleNumber: z.string().trim().min(2).max(30),
  driverName: z.string().trim().min(2).max(80),
  assignedStudents: z.number().int().min(0).default(0),
  monthlyFeeCollected: z.number().min(0).default(0),
  driverSalaryAllocated: z.number().min(0).default(0),
  fuelExpense: z.number().min(0).default(0),
  repairsAndMaintenance: z.number().min(0).default(0),
  insuranceAndPermitCost: z.number().min(0).default(0),
  vehicleDepreciation: z.number().min(0).default(0),
  active: z.boolean().default(true),
});

export const RecordDepositSchema = z.object({
  studentId: z.string().min(1),
  depositType: z.enum(['HOSTEL_CAUTION', 'SECURITY', 'MESS_CAUTION']).default('HOSTEL_CAUTION'),
  amount: z.number().positive(),
  mode: z.enum(['CASH', 'UPI', 'NEFT', 'RTGS', 'IMPS', 'CARD', 'CHEQUE', 'BANK_TRANSFER']).default('UPI'),
  referenceNo: z.string().trim().min(2).max(60),
});

export const SettleDepositSchema = z.object({
  damageRecoveryAmount: z.number().min(0).default(0),
  forfeitedAmount: z.number().min(0).default(0),
  refundAmount: z.number().min(0).default(0),
  settlementNotes: z.string().trim().min(2).max(240),
});

// ============================================================================
// 10. GRANTS, DONATIONS, ENDOWMENTS, FIXED ASSETS & PAYABLES SCHEMAS
// ============================================================================

export type GrantFundType =
  | 'DONATION'
  | 'ENDOWMENT'
  | 'GOVERNMENT_GRANT'
  | 'RESEARCH_GRANT'
  | 'CSR_FUND'
  | 'ALUMNI_CONTRIBUTION';

export interface IGrantOrDonation {
  id: string;
  tenantId: string;
  referenceNo: string;
  fundType: GrantFundType;
  donorName: string;
  purpose: string;
  isConditional: boolean;
  sanctionedAmount: number;
  receivedAmount: number;
  utilizedAmount: number;
  balanceAmount: number;
  receivedDate: string;
  glAccountCode: string;
  status: 'ACTIVE' | 'UTILIZED' | 'REFUNDABLE';
  journalEntryId?: string;
}

export type FixedAssetCategory =
  | 'FURNITURE'
  | 'COMPUTERS'
  | 'LAB_EQUIPMENT'
  | 'LIBRARY_BOOKS'
  | 'BUILDING'
  | 'LAND'
  | 'VEHICLE';

export interface IFixedAssetItem {
  id: string;
  tenantId: string;
  assetCode: string;
  name: string;
  category: FixedAssetCategory;
  acquisitionDate: string;
  cost: number;
  salvageValue: number;
  usefulLifeYears: number;
  depreciationMethod: 'SLM' | 'WDV';
  annualRatePct: number;
  accumulatedDepreciation: number;
  netBookValue: number;
  glAssetCode: string;
  location?: string;
  status: 'ACTIVE' | 'DISPOSED';
}

export const CreateGrantDonationSchema = z.object({
  fundType: z.enum(['DONATION', 'ENDOWMENT', 'GOVERNMENT_GRANT', 'RESEARCH_GRANT', 'CSR_FUND', 'ALUMNI_CONTRIBUTION']),
  donorName: z.string().trim().min(2).max(120),
  purpose: z.string().trim().min(2).max(240),
  isConditional: z.boolean().default(false),
  receivedAmount: z.number().positive(),
  mode: z.enum(['BANK_TRANSFER', 'NEFT', 'RTGS', 'UPI', 'CHEQUE', 'CASH']).default('NEFT'),
  receivedDate: z.string().min(8).optional(),
});

export const UtilizeGrantSchema = z.object({
  amount: z.number().positive(),
  utilizationNote: z.string().trim().min(2).max(240),
});

export const CreateFixedAssetSchema = z.object({
  assetCode: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(120),
  category: z.enum(['FURNITURE', 'COMPUTERS', 'LAB_EQUIPMENT', 'LIBRARY_BOOKS', 'BUILDING', 'LAND', 'VEHICLE']),
  acquisitionDate: z.string().min(8),
  cost: z.number().positive(),
  salvageValue: z.number().min(0).default(0),
  usefulLifeYears: z.number().int().min(1).max(100).default(5),
  depreciationMethod: z.enum(['SLM', 'WDV']).default('SLM'),
  annualRatePct: z.number().min(0).max(100).default(15),
  location: z.string().optional(),
  paymentMode: z.enum(['BANK_TRANSFER', 'VENDOR_CREDIT']).default('BANK_TRANSFER'),
});

export const RunDepreciationSchema = z.object({
  periodKey: z.string().regex(/^\d{4}-\d{2}$/),
});

export const UpsertVendorSchema = z.object({
  id: z.string().optional(),
  vendorCode: z.string().trim().min(2).max(30),
  name: z.string().trim().min(2).max(120),
  category: z.string().default('OTHER'),
  contactPerson: z.string().trim().default('Accounts'),
  phone: z.string().trim().default(''),
  email: z.string().trim().default(''),
  address: z.string().trim().default(''),
  gstin: z.string().optional(),
  pan: z.string().optional(),
  tdsSection: z.string().optional(),
  tdsRatePct: z.number().min(0).max(30).default(0),
  creditDays: z.number().int().min(0).default(30),
});

export const CreateExpenseBillSchema = z.object({
  title: z.string().trim().min(2).max(140),
  category: z.string().min(2),
  department: z.string().trim().default('Administration'),
  costCenter: z.string().trim().default('MAIN'),
  vendorId: z.string().optional(),
  vendorName: z.string().trim().min(2),
  vendorInvoiceNo: z.string().trim().min(1),
  billDate: z.string().min(8).optional(),
  dueDate: z.string().min(8),
  grossAmount: z.number().positive(),
  taxAmount: z.number().min(0).default(0),
  tdsAmount: z.number().min(0).default(0),
  budgetId: z.string().optional(),
  description: z.string().default(''),
  glExpenseCode: z.string().default('5401'),
});

export const PayExpenseBillSchema = z.object({
  amount: z.number().positive(),
  mode: z.enum(['NEFT', 'RTGS', 'IMPS', 'UPI', 'BANK_TRANSFER', 'CHEQUE', 'CASH']).default('NEFT'),
  referenceNo: z.string().trim().min(2),
});

export interface IStatutoryTaxSummary {
  fromDate?: string;
  toDate?: string;
  outputGst: number;
  inputGst: number;
  netGstPayable: number;
  taxableInvoicesCount: number;
  tdsDeductedPayable: number;
  tdsBillsCount: number;
  tdsByVendor: Array<{ vendorName: string; grossAmount: number; tdsAmount: number; billsCount: number }>;
}

export interface IFinancialIntelligenceSummary {
  totalStudents: number;
  collectionRatePct: number;
  totalRevenueRecognized: number;
  totalOperatingExpense: number;
  operatingSurplus: number;
  surplusMarginPct: number;
  revenuePerStudent: number;
  costPerStudent: number;
  liquidCashAndBank: number;
  fixedAssetNetBookValue: number;
  conditionalGrantLiability: number;
  messNetContribution: number;
  transportNetContribution: number;
  projected90DayCashInflow: number;
}

// ============================================================================
// 11. STORES, INVENTORY & MULTI-CAMPUS CONSOLIDATION
// ============================================================================

export type InventoryCategory = 'MESS_PROVISIONS' | 'LAB_CONSUMABLES' | 'STATIONERY_BOOKS' | 'SPORTS_GEAR' | 'UNIFORMS' | 'MAINTENANCE_STORES';

export interface IInventoryItem {
  id: string;
  tenantId: string;
  itemCode: string;
  name: string;
  category: InventoryCategory;
  unit: string;
  quantityOnHand: number;
  reorderLevel: number;
  unitCost: number;
  totalValue: number;
  glExpenseCode: string;
  active: boolean;
}

export const UpsertInventoryItemSchema = z.object({
  itemCode: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(120),
  category: z.enum(['MESS_PROVISIONS', 'LAB_CONSUMABLES', 'STATIONERY_BOOKS', 'SPORTS_GEAR', 'UNIFORMS', 'MAINTENANCE_STORES']),
  unit: z.string().trim().min(1).max(20).default('Units'),
  quantityOnHand: z.number().min(0).default(0),
  reorderLevel: z.number().min(0).default(10),
  unitCost: z.number().min(0).default(0),
});

export const InventoryMovementSchema = z.object({
  movementType: z.enum(['PURCHASE_IN', 'ISSUE_OUT', 'ADJUSTMENT']),
  quantity: z.number().positive(),
  unitCost: z.number().min(0).optional(),
  department: z.string().trim().default('Campus Stores'),
  notes: z.string().trim().min(2).max(240),
});
