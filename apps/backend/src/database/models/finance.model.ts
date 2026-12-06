import { Schema, model, Document } from 'mongoose';
import { tenantIsolationPlugin } from '../plugins/tenant-isolation.plugin';

const mixedDef = { type: Schema.Types.Mixed, default: {} };

// 1. FeeHead
export interface IFeeHeadDocument extends Document {
  tenantId: Schema.Types.ObjectId;
  code: string;
  name: string;
  description?: string;
  category: string;
  frequency: string;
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
  applicableHostelTypes: string[];
  glAccountId: string;
  active: boolean;
}

const FeeHeadSchema = new Schema<IFeeHeadDocument>(
  {
    code: { type: String, required: true },
    name: { type: String, required: true },
    description: { type: String },
    category: { type: String, required: true, index: true },
    frequency: { type: String, default: 'ANNUAL' },
    defaultAmount: { type: Number, required: true, min: 0 },
    refundable: { type: Boolean, default: false },
    mandatory: { type: Boolean, default: true },
    taxApplicable: { type: Boolean, default: false },
    taxRatePct: { type: Number, default: 0 },
    hsnSacCode: { type: String },
    effectiveFrom: { type: String, required: true },
    effectiveTo: { type: String },
    applicableClasses: { type: [String], default: [] },
    applicableStreams: { type: [String], default: [] },
    applicableHostelTypes: { type: [String], default: ['ALL'] },
    glAccountId: { type: String, required: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);
FeeHeadSchema.plugin(tenantIsolationPlugin);
FeeHeadSchema.index({ tenantId: 1, code: 1 }, { unique: true });
export const FeeHeadModel = model<IFeeHeadDocument>('FinanceFeeHead', FeeHeadSchema);

// 2. FeeStructurePlan
export interface IFeePlanDocument extends Document {
  tenantId: Schema.Types.ObjectId;
  code: string;
  name: string;
  academicYear: string;
  version: number;
  status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  currency: string;
  applicableStream: string;
  applicableClassOrYear: string;
  applicableSection?: string;
  campusId?: string;
  batchName?: string;
  semester?: string;
  scholarType: string;
  hostelBlockId?: string;
  roomType?: string;
  studentCategory?: string;
  admissionCategory?: string;
  installmentFrequency: string;
  items: any[];
  totalAnnualAmount: number;
  installments: any[];
  lateFineRule: any;
  earlyPaymentDiscountPct: number;
  effectiveFrom: string;
  createdBy: string;
}

const FeePlanSchema = new Schema<IFeePlanDocument>(
  {
    code: { type: String, required: true },
    name: { type: String, required: true },
    academicYear: { type: String, required: true, index: true },
    version: { type: Number, default: 1 },
    status: { type: String, enum: ['DRAFT', 'ACTIVE', 'ARCHIVED'], default: 'ACTIVE', index: true },
    currency: { type: String, default: 'INR' },
    applicableStream: { type: String, default: 'ALL' },
    applicableClassOrYear: { type: String, default: 'ALL' },
    applicableSection: { type: String },
    campusId: { type: String },
    batchName: { type: String },
    semester: { type: String },
    scholarType: { type: String, default: 'ALL' },
    hostelBlockId: { type: String },
    roomType: { type: String, default: 'ALL' },
    studentCategory: { type: String },
    admissionCategory: { type: String },
    installmentFrequency: { type: String, default: 'SEMESTER' },
    items: { type: Schema.Types.Mixed, default: [] },
    totalAnnualAmount: { type: Number, default: 0 },
    installments: { type: Schema.Types.Mixed, default: [] },
    lateFineRule: mixedDef,
    earlyPaymentDiscountPct: { type: Number, default: 0 },
    effectiveFrom: { type: String, required: true },
    createdBy: { type: String, required: true },
  },
  { timestamps: true }
);
FeePlanSchema.plugin(tenantIsolationPlugin);
FeePlanSchema.index({ tenantId: 1, code: 1, version: 1 }, { unique: true });
export const FeePlanModel = model<IFeePlanDocument>('FinanceFeePlan', FeePlanSchema);

// 3. StudentFeeAccount
export interface IStudentFeeAccountDocument extends Document {
  tenantId: Schema.Types.ObjectId;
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
  currency: string;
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
  status: string;
  activeScholarshipNames: string[];
  holdFlags: any;
  admissionsSynced: boolean;
  internalNotes: any[];
  versionLock: number;
}

const StudentFeeAccountSchema = new Schema<IStudentFeeAccountDocument>(
  {
    studentId: { type: String, required: true, index: true },
    admissionNo: { type: String, required: true },
    rollNo: { type: String, required: true, index: true },
    studentName: { type: String, required: true },
    academicYear: { type: String, default: '2026-27' },
    classOrYear: { type: String, default: '1st Year' },
    stream: { type: String, default: 'SCIENCE', index: true },
    section: { type: String, default: 'A' },
    campusId: { type: String, index: true },
    batchName: { type: String },
    semester: { type: String },
    studentCategory: { type: String },
    admissionCategory: { type: String },
    parentName: { type: String, default: '' },
    parentPhone: { type: String, default: '' },
    parentEmail: { type: String },
    isHosteller: { type: Boolean, default: false, index: true },
    hostelBlockId: { type: String },
    hostelBlockName: { type: String },
    roomNumber: { type: String },
    assignedFeePlanId: { type: String },
    assignedFeePlanName: { type: String },
    currency: { type: String, default: 'INR' },
    totalDemand: { type: Number, default: 0 },
    totalConcessions: { type: Number, default: 0 },
    totalBilled: { type: Number, default: 0 },
    totalCollected: { type: Number, default: 0 },
    totalRefunded: { type: Number, default: 0 },
    totalOutstanding: { type: Number, default: 0, index: true },
    advanceCredit: { type: Number, default: 0 },
    overdueAmount: { type: Number, default: 0 },
    securityDepositHeld: { type: Number, default: 0 },
    nextDueDate: { type: String },
    lastPaymentDate: { type: String },
    status: { type: String, default: 'PENDING', index: true },
    activeScholarshipNames: { type: [String], default: [] },
    holdFlags: { type: Schema.Types.Mixed, default: { examAdmitCardHold: false, reportCardHold: false, outingNonEmergencyHold: false } },
    admissionsSynced: { type: Boolean, default: false },
    internalNotes: { type: Schema.Types.Mixed, default: [] },
    versionLock: { type: Number, default: 1 },
  },
  { timestamps: true }
);
StudentFeeAccountSchema.plugin(tenantIsolationPlugin);
StudentFeeAccountSchema.index({ tenantId: 1, studentId: 1, academicYear: 1 }, { unique: true });
export const StudentFeeAccountModel = model<IStudentFeeAccountDocument>('FinanceStudentAccount', StudentFeeAccountSchema);

// 4. FeeInvoice (Idempotent per cycleKey + studentId)
export interface IFeeInvoiceDocument extends Document {
  tenantId: Schema.Types.ObjectId;
  invoiceNo: string;
  cycleKey: string;
  kind: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  academicYear: string;
  termLabel: string;
  feePlanId?: string;
  installmentLabel?: string;
  currency: string;
  issueDate: string;
  dueDate: string;
  lineItems: any[];
  grossAmount: number;
  concessionAmount: number;
  taxAmount: number;
  lateFineAmount: number;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  status: string;
  notes?: string;
  createdBy: string;
  cancelledReason?: string;
  versionLock: number;
}

const FeeInvoiceSchema = new Schema<IFeeInvoiceDocument>(
  {
    invoiceNo: { type: String, required: true },
    cycleKey: { type: String, required: true },
    kind: { type: String, default: 'STANDARD' },
    studentId: { type: String, required: true, index: true },
    studentName: { type: String, required: true },
    rollNo: { type: String, required: true },
    academicYear: { type: String, required: true },
    termLabel: { type: String, required: true },
    feePlanId: { type: String },
    installmentLabel: { type: String },
    currency: { type: String, default: 'INR' },
    issueDate: { type: String, required: true },
    dueDate: { type: String, required: true, index: true },
    lineItems: { type: Schema.Types.Mixed, default: [] },
    grossAmount: { type: Number, required: true },
    concessionAmount: { type: Number, default: 0 },
    taxAmount: { type: Number, default: 0 },
    lateFineAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    paidAmount: { type: Number, default: 0 },
    balanceAmount: { type: Number, required: true },
    status: { type: String, default: 'ISSUED', index: true },
    notes: { type: String },
    createdBy: { type: String, required: true },
    cancelledReason: { type: String },
    versionLock: { type: Number, default: 1 },
  },
  { timestamps: true }
);
FeeInvoiceSchema.plugin(tenantIsolationPlugin);
FeeInvoiceSchema.index({ tenantId: 1, invoiceNo: 1 }, { unique: true });
FeeInvoiceSchema.index(
  { tenantId: 1, studentId: 1, cycleKey: 1 },
  { unique: true, partialFilterExpression: { status: { $ne: 'CANCELLED' } } }
);
export const FeeInvoiceModel = model<IFeeInvoiceDocument>('FinanceFeeInvoice', FeeInvoiceSchema);

// 5. PaymentTransaction
export interface IPaymentTransactionDocument extends Document {
  tenantId: Schema.Types.ObjectId;
  idempotencyKey: string;
  receiptNo: string;
  voucherNo: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  parentName?: string;
  source: string;
  sourceRefId?: string;
  currency: string;
  mode: string;
  amount: number;
  allocatedAmount: number;
  unallocatedAdvance: number;
  allocations: any[];
  referenceNo: string;
  bankAccountId?: string;
  bankName?: string;
  chequeNo?: string;
  instrumentDate?: string;
  clearanceStatus?: string;
  cashDenominations?: any;
  gatewayReconciled: boolean;
  reconciledBankLineId?: string;
  status: string;
  refundedAmount: number;
  reversalOfPaymentId?: string;
  reversalReason?: string;
  cashierShiftId?: string;
  collectedBy: string;
  collectedAt: string;
  qrVerificationToken: string;
  journalEntryId?: string;
}

const PaymentTransactionSchema = new Schema<IPaymentTransactionDocument>(
  {
    idempotencyKey: { type: String, required: true },
    receiptNo: { type: String, required: true },
    voucherNo: { type: String, required: true },
    studentId: { type: String, required: true, index: true },
    studentName: { type: String, required: true },
    rollNo: { type: String, required: true },
    parentName: { type: String },
    source: { type: String, default: 'COUNTER' },
    sourceRefId: { type: String },
    currency: { type: String, default: 'INR' },
    mode: { type: String, required: true, index: true },
    amount: { type: Number, required: true },
    allocatedAmount: { type: Number, default: 0 },
    unallocatedAdvance: { type: Number, default: 0 },
    allocations: { type: Schema.Types.Mixed, default: [] },
    referenceNo: { type: String, required: true, index: true },
    bankAccountId: { type: String },
    bankName: { type: String },
    chequeNo: { type: String },
    instrumentDate: { type: String },
    clearanceStatus: { type: String },
    cashDenominations: { type: Schema.Types.Mixed },
    gatewayReconciled: { type: Boolean, default: false },
    reconciledBankLineId: { type: String },
    status: { type: String, default: 'SUCCESSFUL', index: true },
    refundedAmount: { type: Number, default: 0 },
    reversalOfPaymentId: { type: String },
    reversalReason: { type: String },
    cashierShiftId: { type: String, index: true },
    collectedBy: { type: String, required: true },
    collectedAt: { type: String, required: true, index: true },
    qrVerificationToken: { type: String, required: true },
    journalEntryId: { type: String },
  },
  { timestamps: true }
);
PaymentTransactionSchema.plugin(tenantIsolationPlugin);
PaymentTransactionSchema.index({ tenantId: 1, idempotencyKey: 1 }, { unique: true });
PaymentTransactionSchema.index({ tenantId: 1, receiptNo: 1 }, { unique: true });
export const PaymentTransactionModel = model<IPaymentTransactionDocument>('FinancePaymentTransaction', PaymentTransactionSchema);

// 6. Immutable StudentLedgerEntry
const StudentLedgerEntrySchema = new Schema(
  {
    studentId: { type: String, required: true, index: true },
    academicYear: { type: String, required: true },
    date: { type: String, required: true, index: true },
    voucherNo: { type: String, required: true },
    entryType: { type: String, required: true },
    feeHeadName: { type: String, required: true },
    termLabel: { type: String },
    debit: { type: Number, default: 0 },
    credit: { type: Number, default: 0 },
    runningBalance: { type: Number, required: true },
    paymentMode: { type: String },
    reference: { type: String },
    status: { type: String, default: 'POSTED' },
    sourceDocId: { type: String, required: true },
    journalEntryId: { type: String },
    createdBy: { type: String, required: true },
    remarks: { type: String },
  },
  { timestamps: true }
);
StudentLedgerEntrySchema.plugin(tenantIsolationPlugin);
export const StudentLedgerEntryModel = model('FinanceStudentLedgerEntry', StudentLedgerEntrySchema);

// 7. Scholarships & Concessions
const ScholarshipSchemeSchema = new Schema(
  {
    code: { type: String, required: true },
    name: { type: String, required: true },
    type: { type: String, required: true },
    discountType: { type: String, enum: ['FIXED', 'PERCENT'], required: true },
    value: { type: Number, required: true },
    maxCapAmount: { type: Number },
    applicableFeeHeadIds: { type: [String], default: [] },
    recurrence: { type: String, default: 'ANNUAL' },
    minPercentageEligibility: { type: Number },
    maxRecipients: { type: Number },
    utilizedCount: { type: Number, default: 0 },
    validFrom: { type: String, required: true },
    validTo: { type: String, required: true },
    requiresSupportingDoc: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);
ScholarshipSchemeSchema.plugin(tenantIsolationPlugin);
export const ScholarshipSchemeModel = model('FinanceScholarshipScheme', ScholarshipSchemeSchema);

const ConcessionRequestSchema = new Schema(
  {
    requestNo: { type: String, required: true },
    studentId: { type: String, required: true, index: true },
    studentName: { type: String, required: true },
    rollNo: { type: String, required: true },
    schemeId: { type: String },
    schemeName: { type: String, required: true },
    type: { type: String, required: true },
    targetInvoiceId: { type: String },
    feeHeadId: { type: String },
    requestedAmount: { type: Number, required: true },
    approvedAmount: { type: Number, default: 0 },
    reason: { type: String, required: true },
    evidenceDocName: { type: String },
    status: { type: String, default: 'PENDING_VERIFICATION', index: true },
    requestedBy: { type: String, required: true },
    requestedAt: { type: String, required: true },
    reviewedBy: { type: String },
    approvedBy: { type: String },
    approvedAt: { type: String },
    rejectionReason: { type: String },
    appliedToLedger: { type: Boolean, default: false },
    journalEntryId: { type: String },
  },
  { timestamps: true }
);
ConcessionRequestSchema.plugin(tenantIsolationPlugin);
export const ConcessionRequestModel = model('FinanceConcessionRequest', ConcessionRequestSchema);

// 8. RefundVoucher
const RefundVoucherSchema = new Schema(
  {
    voucherNo: { type: String, required: true },
    idempotencyKey: { type: String, required: true },
    studentId: { type: String, required: true, index: true },
    studentName: { type: String, required: true },
    rollNo: { type: String, required: true },
    refundType: { type: String, required: true },
    sourcePaymentId: { type: String },
    grossEligibleAmount: { type: Number, required: true },
    noDuesItems: { type: Schema.Types.Mixed, default: [] },
    totalDeductions: { type: Number, default: 0 },
    netRefundAmount: { type: Number, required: true },
    payoutMode: { type: String, required: true },
    bankBeneficiaryName: { type: String },
    bankAccountMasked: { type: String },
    bankIfsc: { type: String },
    payoutReference: { type: String },
    status: { type: String, default: 'REQUESTED', index: true },
    requestedBy: { type: String, required: true },
    verifiedBy: { type: String },
    approvedBy: { type: String },
    paidAt: { type: String },
    rejectionReason: { type: String },
    journalEntryId: { type: String },
  },
  { timestamps: true }
);
RefundVoucherSchema.plugin(tenantIsolationPlugin);
RefundVoucherSchema.index({ tenantId: 1, idempotencyKey: 1 }, { unique: true });
export const RefundVoucherModel = model('FinanceRefundVoucher', RefundVoucherSchema);

// 9. Vendors, Procurement, Expenses & Budgets
const VendorAccountSchema = new Schema(
  {
    vendorCode: { type: String, required: true },
    name: { type: String, required: true },
    category: { type: String, required: true },
    contactPerson: { type: String, default: '' },
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
    address: { type: String, default: '' },
    gstin: { type: String },
    pan: { type: String },
    tdsSection: { type: String },
    tdsRatePct: { type: Number, default: 0 },
    bankName: { type: String },
    bankAccountMasked: { type: String },
    ifsc: { type: String },
    creditPeriodDays: { type: Number, default: 30 },
    totalPurchases: { type: Number, default: 0 },
    totalPaid: { type: Number, default: 0 },
    outstandingPayable: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);
VendorAccountSchema.plugin(tenantIsolationPlugin);
VendorAccountSchema.index({ tenantId: 1, vendorCode: 1 }, { unique: true });
export const VendorAccountModel = model('FinanceVendorAccount', VendorAccountSchema);

const ExpenseBillSchema = new Schema(
  {
    billNumber: { type: String, required: true },
    title: { type: String, required: true },
    category: { type: String, required: true, index: true },
    department: { type: String, required: true },
    costCenter: { type: String, required: true },
    hostelBlockId: { type: String },
    vendorId: { type: String, index: true },
    vendorName: { type: String, required: true },
    sourceModule: { type: String, default: 'MANUAL' },
    sourceRefId: { type: String, index: true },
    poId: { type: String },
    grnId: { type: String },
    threeWayMatched: { type: Boolean, default: false },
    vendorInvoiceNo: { type: String, required: true },
    billDate: { type: String, required: true },
    dueDate: { type: String, required: true },
    grossAmount: { type: Number, required: true },
    taxAmount: { type: Number, default: 0 },
    tdsAmount: { type: Number, default: 0 },
    netPayable: { type: Number, required: true },
    paidAmount: { type: Number, default: 0 },
    balanceAmount: { type: Number, required: true },
    budgetId: { type: String },
    attachmentNames: { type: [String], default: [] },
    description: { type: String, default: '' },
    submittedBy: { type: String, required: true },
    verifiedBy: { type: String },
    approvedBy: { type: String },
    status: { type: String, default: 'SUBMITTED', index: true },
    rejectionReason: { type: String },
    paymentHistory: { type: Schema.Types.Mixed, default: [] },
    journalEntryId: { type: String },
    glExpenseAccountId: { type: String, required: true },
  },
  { timestamps: true }
);
ExpenseBillSchema.plugin(tenantIsolationPlugin);
ExpenseBillSchema.index({ tenantId: 1, billNumber: 1 }, { unique: true });
export const ExpenseBillModel = model('FinanceExpenseBill', ExpenseBillSchema);

const ProcurementDocumentSchema = new Schema(
  {
    docKind: { type: String, enum: ['PR', 'PO', 'GRN'], required: true, index: true },
    docNumber: { type: String, required: true },
    payload: { type: Schema.Types.Mixed, default: {} },
    status: { type: String, default: 'DRAFT', index: true },
  },
  { timestamps: true }
);
ProcurementDocumentSchema.plugin(tenantIsolationPlugin);
export const ProcurementDocumentModel = model('FinanceProcurementDoc', ProcurementDocumentSchema);

const BudgetAllocationSchema = new Schema(
  {
    name: { type: String, required: true },
    financialYear: { type: String, required: true, index: true },
    budgetType: { type: String, required: true },
    department: { type: String, required: true },
    costCenter: { type: String, required: true },
    plannedIncome: { type: Number, default: 0 },
    approvedExpenditure: { type: Number, required: true },
    alertThresholdPct: { type: Number, default: 75 },
    status: { type: String, default: 'APPROVED' },
    approvedBy: { type: String },
    effectiveFrom: { type: String, required: true },
    effectiveTo: { type: String, required: true },
  },
  { timestamps: true }
);
BudgetAllocationSchema.plugin(tenantIsolationPlugin);
export const BudgetAllocationModel = model('FinanceBudgetAllocation', BudgetAllocationSchema);

const PayrollRunSchema = new Schema(
  {
    runNo: { type: String, required: true },
    monthYear: { type: String, required: true, index: true },
    status: { type: String, default: 'DRAFT', index: true },
    lines: { type: Schema.Types.Mixed, default: [] },
    totalGross: { type: Number, default: 0 },
    totalDeductions: { type: Number, default: 0 },
    totalNetPay: { type: Number, default: 0 },
    preparedBy: { type: String, required: true },
    approvedBy: { type: String },
    disbursedAt: { type: String },
    journalEntryId: { type: String },
  },
  { timestamps: true }
);
PayrollRunSchema.plugin(tenantIsolationPlugin);
PayrollRunSchema.index({ tenantId: 1, monthYear: 1, runNo: 1 }, { unique: true });
export const PayrollRunModel = model('FinancePayrollRun', PayrollRunSchema);

// 10. General Ledger, Chart of Accounts, Bank Accounts, Recon & Cashier Shifts
const GLAccountSchema = new Schema(
  {
    code: { type: String, required: true },
    name: { type: String, required: true },
    type: { type: String, enum: ['ASSET', 'LIABILITY', 'EQUITY', 'INCOME', 'EXPENSE'], required: true, index: true },
    groupName: { type: String, required: true },
    parentAccountCode: { type: String },
    normalBalance: { type: String, enum: ['DEBIT', 'CREDIT'] },
    description: { type: String },
    institutionScope: { type: String, enum: ['ALL', 'EDUCATION', 'RESIDENTIAL_COLLEGE'], default: 'ALL' },
    branchId: { type: String, index: true },
    systemManaged: { type: Boolean, default: true },
    openingBalance: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);
GLAccountSchema.plugin(tenantIsolationPlugin);
GLAccountSchema.index({ tenantId: 1, code: 1 }, { unique: true });
export const GLAccountModel = model('FinanceGLAccount', GLAccountSchema);

const JournalEntrySchema = new Schema(
  {
    voucherNo: { type: String, required: true },
    voucherType: { type: String, required: true, index: true },
    entryDate: { type: String, required: true, index: true },
    postingDate: { type: String },
    fiscalPeriod: { type: String, required: true, index: true },
    financialYear: { type: String, index: true },
    branchId: { type: String, index: true },
    sourceModule: { type: String, required: true },
    sourceDocId: { type: String, required: true, index: true },
    narration: { type: String, required: true },
    lines: { type: Schema.Types.Mixed, required: true },
    totalDebit: { type: Number, required: true },
    totalCredit: { type: Number, required: true },
    postedBy: { type: String, required: true },
    postedAt: { type: String, required: true },
    approvalStatus: { type: String, enum: ['DRAFT', 'APPROVED', 'POSTED', 'REVERSED'], default: 'POSTED', index: true },
    reversalReason: { type: String },
    reversedByEntryId: { type: String },
    reversalOfEntryId: { type: String },
    locked: { type: Boolean, default: false },
  },
  { timestamps: true }
);
JournalEntrySchema.plugin(tenantIsolationPlugin);
JournalEntrySchema.index({ tenantId: 1, voucherNo: 1 }, { unique: true });

// Immutability guard: posted journal amounts/lines/voucherNo cannot be modified after posting;
// use an explicit reversal journal entry instead.
JournalEntrySchema.pre(['updateOne', 'findOneAndUpdate'], async function (this: any) {
  const update = this.getUpdate() || {};
  const setFields = (update.$set || update) as Record<string, any>;
  const immutableKeys = ['lines', 'totalDebit', 'totalCredit', 'voucherNo', 'entryDate', 'fiscalPeriod'];
  const touchesImmutable = immutableKeys.some((k) => k in setFields && k !== '$set');
  if (touchesImmutable) {
    throw new Error('Posted journal entries are immutable. Post a reversal journal entry instead.');
  }
});

export const JournalEntryModel = model('FinanceJournalEntry', JournalEntrySchema);

const BankAccountSchema = new Schema(
  {
    bankName: { type: String, required: true },
    accountName: { type: String, required: true },
    accountNumberMasked: { type: String, required: true },
    ifsc: { type: String, required: true },
    branch: { type: String, required: true },
    accountType: { type: String, default: 'CURRENT' },
    currency: { type: String, default: 'INR' },
    openingBalance: { type: Number, default: 0 },
    glAccountId: { type: String, required: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);
BankAccountSchema.plugin(tenantIsolationPlugin);
export const BankAccountModel = model('FinanceBankAccount', BankAccountSchema);

const BankStatementLineSchema = new Schema(
  {
    bankAccountId: { type: String, required: true, index: true },
    transactionDate: { type: String, required: true },
    valueDate: { type: String, required: true },
    narration: { type: String, required: true },
    utrOrRef: { type: String, default: '' },
    debit: { type: Number, default: 0 },
    credit: { type: Number, default: 0 },
    runningBalance: { type: Number, default: 0 },
    matchStatus: { type: String, default: 'UNMATCHED', index: true },
    matchedDocType: { type: String },
    matchedDocId: { type: String },
    confidenceScore: { type: Number },
  },
  { timestamps: true }
);
BankStatementLineSchema.plugin(tenantIsolationPlugin);
export const BankStatementLineModel = model('FinanceBankStatementLine', BankStatementLineSchema);

const CashierShiftSchema = new Schema(
  {
    shiftNo: { type: String, required: true },
    cashierName: { type: String, required: true },
    counterName: { type: String, default: 'Counter #01' },
    openedAt: { type: String, required: true },
    closedAt: { type: String },
    businessDate: { type: String, required: true, index: true },
    openingCash: { type: Number, default: 0 },
    openingDenominations: { type: Schema.Types.Mixed, default: {} },
    cashCollected: { type: Number, default: 0 },
    cashRefunded: { type: Number, default: 0 },
    cashExpensesPaid: { type: Number, default: 0 },
    upiCollected: { type: Number, default: 0 },
    bankCollected: { type: Number, default: 0 },
    cardCollected: { type: Number, default: 0 },
    chequeCollected: { type: Number, default: 0 },
    receiptCount: { type: Number, default: 0 },
    cancelledCount: { type: Number, default: 0 },
    expectedCash: { type: Number, default: 0 },
    actualCashCounted: { type: Number },
    closingDenominations: { type: Schema.Types.Mixed },
    cashVariance: { type: Number },
    varianceExplanation: { type: String },
    varianceApprovedBy: { type: String },
    status: { type: String, enum: ['OPEN', 'CLOSED', 'LOCKED'], default: 'OPEN', index: true },
    unlockReason: { type: String },
    unlockedBy: { type: String },
  },
  { timestamps: true }
);
CashierShiftSchema.plugin(tenantIsolationPlugin);
CashierShiftSchema.index({ tenantId: 1, shiftNo: 1 }, { unique: true });
export const CashierShiftModel = model('FinanceCashierShift', CashierShiftSchema);

const FinanceSettingsSchema = new Schema(
  {
    institutionName: { type: String, default: 'Nalanda Residential College & Campus' },
    address: { type: String, default: 'Knowledge City Campus, Pune' },
    currency: { type: String, default: 'INR' },
    financialYear: { type: String, default: '2026-27' },
    academicYear: { type: String, default: '2026-27' },
    invoicePrefix: { type: String, default: 'INV-NAL' },
    receiptPrefix: { type: String, default: 'REC-NAL' },
    voucherPrefix: { type: String, default: 'VCH-NAL' },
    refundPrefix: { type: String, default: 'RFD-NAL' },
    poPrefix: { type: String, default: 'PO-NAL' },
    expensePrefix: { type: String, default: 'EXP-NAL' },
    payrollPrefix: { type: String, default: 'PAY-NAL' },
    receiptSequence: { type: Number, default: 1000 },
    invoiceSequence: { type: Number, default: 1000 },
    voucherSequence: { type: Number, default: 1000 },
    refundSequence: { type: Number, default: 100 },
    poSequence: { type: Number, default: 100 },
    expenseSequence: { type: Number, default: 100 },
    upiVpa: { type: String, default: 'nalandabursar@icici' },
    upiMerchantName: { type: String, default: 'Nalanda Residential College' },
    allowPartialPayments: { type: Boolean, default: true },
    allowAdvancePayments: { type: Boolean, default: true },
    minimumLeaveDaysForMessRebate: { type: Number, default: 5 },
    dailyMessRebateINR: { type: Number, default: 140 },
    lockedFiscalPeriods: { type: [String], default: [] },
    lockedDayCloseDates: { type: [String], default: [] },
    taxConfig: { type: Schema.Types.Mixed, default: {} },
    makerCheckerRules: { type: Schema.Types.Mixed, default: [] },
    feeHoldThresholds: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);
FinanceSettingsSchema.plugin(tenantIsolationPlugin);
export const FinanceSettingsModel = model('FinanceSettings', FinanceSettingsSchema);

const FinanceAuditLogSchema = new Schema(
  {
    timestamp: { type: String, required: true, index: true },
    actor: { type: String, required: true },
    actorRole: { type: String, required: true },
    module: { type: String, required: true },
    action: { type: String, required: true },
    targetId: { type: String, required: true },
    details: { type: String, required: true },
    previousValue: { type: String },
    newValue: { type: String },
  },
  { timestamps: true }
);
FinanceAuditLogSchema.plugin(tenantIsolationPlugin);
export const FinanceAuditLogModel = model('FinanceAuditLog', FinanceAuditLogSchema);

// 13. Indian Financial Year (Apr 1 - Mar 31) & Monthly Accounting Periods
const FinancialYearSchema = new Schema(
  {
    code: { type: String, required: true }, // e.g. "2026-27"
    label: { type: String, required: true }, // e.g. "FY 2026-27 (Apr 2026 – Mar 2027)"
    startDate: { type: String, required: true }, // YYYY-04-01
    endDate: { type: String, required: true }, // YYYY-03-31
    status: { type: String, enum: ['OPEN', 'SOFT_LOCKED', 'CLOSED'], default: 'OPEN' },
    isCurrent: { type: Boolean, default: false },
    closedBy: { type: String },
    closedAt: { type: String },
  },
  { timestamps: true }
);
FinancialYearSchema.plugin(tenantIsolationPlugin);
FinancialYearSchema.index({ tenantId: 1, code: 1 }, { unique: true });
export const FinancialYearModel = model('FinanceFinancialYear', FinancialYearSchema);

const AccountingPeriodSchema = new Schema(
  {
    financialYearId: { type: String, required: true, index: true },
    financialYearCode: { type: String, required: true },
    periodKey: { type: String, required: true }, // YYYY-MM
    label: { type: String, required: true }, // Apr 2026
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    status: { type: String, enum: ['OPEN', 'SOFT_LOCKED', 'CLOSED'], default: 'OPEN', index: true },
    lockedBy: { type: String },
    lockedAt: { type: String },
  },
  { timestamps: true }
);
AccountingPeriodSchema.plugin(tenantIsolationPlugin);
AccountingPeriodSchema.index({ tenantId: 1, periodKey: 1 }, { unique: true });
export const AccountingPeriodModel = model('FinanceAccountingPeriod', AccountingPeriodSchema);

// 14. Accounts Receivable Collection Follow-Ups, Commitments & Fee Disputes
const CollectionFollowUpSchema = new Schema(
  {
    studentId: { type: String, required: true, index: true },
    studentName: { type: String, required: true },
    rollNo: { type: String, required: true },
    channel: { type: String, enum: ['WHATSAPP', 'SMS', 'EMAIL', 'CALL', 'IN_PERSON'], required: true },
    contactedPerson: { type: String, required: true },
    notes: { type: String, required: true },
    followUpDate: { type: String, required: true, index: true },
    nextReminderDate: { type: String },
    promisedDate: { type: String },
    promisedAmount: { type: Number, default: 0 },
    commitmentStatus: { type: String, enum: ['NONE', 'OPEN', 'KEPT', 'BROKEN'], default: 'NONE', index: true },
    createdBy: { type: String, required: true },
  },
  { timestamps: true }
);
CollectionFollowUpSchema.plugin(tenantIsolationPlugin);
export const CollectionFollowUpModel = model('FinanceCollectionFollowUp', CollectionFollowUpSchema);

const FeeDisputeSchema = new Schema(
  {
    disputeNo: { type: String, required: true },
    studentId: { type: String, required: true, index: true },
    studentName: { type: String, required: true },
    rollNo: { type: String, required: true },
    invoiceId: { type: String },
    invoiceNo: { type: String },
    category: {
      type: String,
      enum: ['WRONG_FEE_HEAD', 'DUPLICATE_CHARGE', 'CONCESSION_PENDING', 'HOSTEL_MESS_REBATE', 'TRANSPORT_CHANGE', 'OTHER'],
      required: true,
    },
    disputedAmount: { type: Number, required: true },
    adjustedAmount: { type: Number, default: 0 },
    reason: { type: String, required: true },
    status: { type: String, enum: ['OPEN', 'UNDER_REVIEW', 'RESOLVED_ADJUSTED', 'REJECTED'], default: 'OPEN', index: true },
    raisedBy: { type: String, required: true },
    raisedAt: { type: String, required: true },
    resolvedBy: { type: String },
    resolvedAt: { type: String },
    resolutionNote: { type: String },
  },
  { timestamps: true }
);
FeeDisputeSchema.plugin(tenantIsolationPlugin);
FeeDisputeSchema.index({ tenantId: 1, disputeNo: 1 }, { unique: true });
export const FeeDisputeModel = model('FinanceFeeDispute', FeeDisputeSchema);

// 15. Residential College Accounting: Hostel, Mess, Transport & Refundable Deposits
const HostelBillingSchema = new Schema(
  {
    voucherNo: { type: String, required: true },
    studentId: { type: String, required: true, index: true },
    studentName: { type: String, required: true },
    rollNo: { type: String, required: true },
    hostelBlockName: { type: String, required: true },
    roomNumber: { type: String, required: true },
    chargeType: {
      type: String,
      enum: ['HOSTEL_RENT', 'ELECTRICITY', 'WATER', 'LAUNDRY', 'MAINTENANCE', 'PENALTY', 'ROOM_TRANSFER_ADJUSTMENT'],
      required: true,
    },
    billingMonth: { type: String, required: true, index: true },
    amount: { type: Number, required: true },
    description: { type: String, required: true },
    billedDate: { type: String, required: true },
    journalEntryId: { type: String },
    createdBy: { type: String, required: true },
  },
  { timestamps: true }
);
HostelBillingSchema.plugin(tenantIsolationPlugin);
HostelBillingSchema.index({ tenantId: 1, voucherNo: 1 }, { unique: true });
export const HostelBillingModel = model('FinanceHostelBilling', HostelBillingSchema);

const MessDiningLogSchema = new Schema(
  {
    monthKey: { type: String, required: true, index: true },
    hostelBlockName: { type: String, required: true },
    activeHostellers: { type: Number, required: true },
    mealsServed: { type: Number, required: true },
    guestMealsCount: { type: Number, default: 0 },
    guestMealRevenue: { type: Number, default: 0 },
    messPlanBilledRevenue: { type: Number, default: 0 },
    foodPurchaseCost: { type: Number, required: true },
    wastageKg: { type: Number, default: 0 },
    wastageCost: { type: Number, default: 0 },
    notes: { type: String },
    journalEntryId: { type: String },
    recordedBy: { type: String, required: true },
    recordedAt: { type: String, required: true },
  },
  { timestamps: true }
);
MessDiningLogSchema.plugin(tenantIsolationPlugin);
export const MessDiningLogModel = model('FinanceMessDiningLog', MessDiningLogSchema);

const TransportRouteLedgerSchema = new Schema(
  {
    routeCode: { type: String, required: true },
    routeName: { type: String, required: true },
    vehicleNumber: { type: String, required: true },
    driverName: { type: String, required: true },
    assignedStudents: { type: Number, default: 0 },
    monthlyFeeCollected: { type: Number, default: 0 },
    driverSalaryAllocated: { type: Number, default: 0 },
    fuelExpense: { type: Number, default: 0 },
    repairsAndMaintenance: { type: Number, default: 0 },
    insuranceAndPermitCost: { type: Number, default: 0 },
    vehicleDepreciation: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);
TransportRouteLedgerSchema.plugin(tenantIsolationPlugin);
TransportRouteLedgerSchema.index({ tenantId: 1, routeCode: 1 }, { unique: true });
export const TransportRouteLedgerModel = model('FinanceTransportRouteLedger', TransportRouteLedgerSchema);

const DepositLedgerSchema = new Schema(
  {
    depositNo: { type: String, required: true },
    studentId: { type: String, required: true, index: true },
    studentName: { type: String, required: true },
    rollNo: { type: String, required: true },
    depositType: { type: String, enum: ['HOSTEL_CAUTION', 'SECURITY', 'MESS_CAUTION'], default: 'HOSTEL_CAUTION' },
    glAccountCode: { type: String, enum: ['2010', '2011'], default: '2011' },
    receiptAmount: { type: Number, required: true },
    damageRecoveryAmount: { type: Number, default: 0 },
    forfeitedAmount: { type: Number, default: 0 },
    refundedAmount: { type: Number, default: 0 },
    balanceHeld: { type: Number, required: true },
    status: { type: String, enum: ['HELD', 'PARTIAL_REFUNDED', 'SETTLED'], default: 'HELD', index: true },
    receivedDate: { type: String, required: true },
    settledDate: { type: String },
    settlementNotes: { type: String },
    journalEntryId: { type: String },
  },
  { timestamps: true }
);
DepositLedgerSchema.plugin(tenantIsolationPlugin);
DepositLedgerSchema.index({ tenantId: 1, depositNo: 1 }, { unique: true });
export const DepositLedgerModel = model('FinanceDepositLedger', DepositLedgerSchema);

// 16. Institutional Grants, Donations, Endowments & Fixed Assets Register
const GrantDonationSchema = new Schema(
  {
    referenceNo: { type: String, required: true },
    fundType: {
      type: String,
      enum: ['DONATION', 'ENDOWMENT', 'GOVERNMENT_GRANT', 'RESEARCH_GRANT', 'CSR_FUND', 'ALUMNI_CONTRIBUTION'],
      required: true,
    },
    donorName: { type: String, required: true },
    purpose: { type: String, required: true },
    isConditional: { type: Boolean, default: false },
    sanctionedAmount: { type: Number, required: true },
    receivedAmount: { type: Number, required: true },
    utilizedAmount: { type: Number, default: 0 },
    balanceAmount: { type: Number, required: true },
    receivedDate: { type: String, required: true },
    glAccountCode: { type: String, required: true },
    status: { type: String, enum: ['ACTIVE', 'UTILIZED', 'REFUNDABLE'], default: 'ACTIVE', index: true },
    journalEntryId: { type: String },
  },
  { timestamps: true }
);
GrantDonationSchema.plugin(tenantIsolationPlugin);
GrantDonationSchema.index({ tenantId: 1, referenceNo: 1 }, { unique: true });
export const GrantDonationModel = model('FinanceGrantDonation', GrantDonationSchema);

const FixedAssetSchema = new Schema(
  {
    assetCode: { type: String, required: true },
    name: { type: String, required: true },
    category: {
      type: String,
      enum: ['FURNITURE', 'COMPUTERS', 'LAB_EQUIPMENT', 'LIBRARY_BOOKS', 'BUILDING', 'LAND', 'VEHICLE'],
      required: true,
    },
    acquisitionDate: { type: String, required: true },
    cost: { type: Number, required: true },
    salvageValue: { type: Number, default: 0 },
    usefulLifeYears: { type: Number, default: 5 },
    depreciationMethod: { type: String, enum: ['SLM', 'WDV'], default: 'SLM' },
    annualRatePct: { type: Number, default: 15 },
    accumulatedDepreciation: { type: Number, default: 0 },
    netBookValue: { type: Number, required: true },
    glAssetCode: { type: String, required: true },
    location: { type: String },
    status: { type: String, enum: ['ACTIVE', 'DISPOSED'], default: 'ACTIVE', index: true },
  },
  { timestamps: true }
);
FixedAssetSchema.plugin(tenantIsolationPlugin);
FixedAssetSchema.index({ tenantId: 1, assetCode: 1 }, { unique: true });
export const FixedAssetModel = model('FinanceFixedAsset', FixedAssetSchema);

// 17. Stores & Inventory Accounting
const InventoryItemSchema = new Schema(
  {
    itemCode: { type: String, required: true },
    name: { type: String, required: true },
    category: {
      type: String,
      enum: ['MESS_PROVISIONS', 'LAB_CONSUMABLES', 'STATIONERY_BOOKS', 'SPORTS_GEAR', 'UNIFORMS', 'MAINTENANCE_STORES'],
      required: true,
    },
    unit: { type: String, default: 'Units' },
    quantityOnHand: { type: Number, default: 0 },
    reorderLevel: { type: Number, default: 10 },
    unitCost: { type: Number, default: 0 },
    totalValue: { type: Number, default: 0 },
    glExpenseCode: { type: String, default: '5301' },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);
InventoryItemSchema.plugin(tenantIsolationPlugin);
InventoryItemSchema.index({ tenantId: 1, itemCode: 1 }, { unique: true });
export const InventoryItemModel = model('FinanceInventoryItem', InventoryItemSchema);
