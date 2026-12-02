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
  | 'NEED_BASED'
  | 'FINANCIAL_HARDSHIP'
  | 'SIBLING_DISCOUNT'
  | 'STAFF_WARD'
  | 'TRUSTEE'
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

export interface IChartOfAccount {
  id: string;
  tenantId: string;
  code: string;
  name: string;
  type: GLAccountType;
  groupName: string;
  systemManaged: boolean;
  openingBalance: number;
  active: boolean;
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
