import {
  buildBalancedJournalEntry,
  calculatePayrollLine,
  formatMoney,
  fromMinorUnits,
  generateReceiptVerificationToken,
  IBankAccount,
  IBankStatementLine,
  IBudgetAllocation,
  ICashierShift,
  IChartOfAccount,
  IConcessionOrScholarshipRequest,
  IExpenseBill,
  IFeeHead,
  IFeeInvoice,
  IFeeStructurePlan,
  IFinanceAuditLog,
  IFinanceSettings,
  IGoodsReceiptNote,
  IJournalEntry,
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
  IVendorAccount,
  roundMoney,
  toMinorUnits,
} from '@businessos/shared';
import type { HostelStaffMember, WebCampusStudent, WebComplaint } from './campus-store';
import type { IAcademicTeacherRef, ISubstituteAssignment } from '@businessos/shared';

export const SEED_GL_ACCOUNTS: IChartOfAccount[] = [
  { id: 'gl-cash', tenantId: 'tenant-rc', code: '1001', name: 'Cash in Hand (Counter #1)', type: 'ASSET', groupName: 'Current Assets', systemManaged: true, openingBalance: 18500, active: true },
  { id: 'gl-petty-cash', tenantId: 'tenant-rc', code: '1002', name: 'Hostel & Mess Petty Cash Imprest', type: 'ASSET', groupName: 'Current Assets', systemManaged: true, openingBalance: 25000, active: true },
  { id: 'gl-bank', tenantId: 'tenant-rc', code: '1010', name: 'HDFC Institutional Current A/c', type: 'ASSET', groupName: 'Bank Accounts', systemManaged: true, openingBalance: 4250000, active: true },
  { id: 'gl-bank-escrow', tenantId: 'tenant-rc', code: '1012', name: 'SBI Caution Deposit Escrow A/c', type: 'ASSET', groupName: 'Bank Accounts', systemManaged: true, openingBalance: 1600000, active: true },
  { id: 'gl-receivables', tenantId: 'tenant-rc', code: '1100', name: 'Student Fee Receivables', type: 'ASSET', groupName: 'Accounts Receivable', systemManaged: true, openingBalance: 0, active: true },
  { id: 'gl-staff-adv', tenantId: 'tenant-rc', code: '1120', name: 'Staff & Faculty Advances', type: 'ASSET', groupName: 'Loans & Advances', systemManaged: true, openingBalance: 0, active: true },

  { id: 'gl-sec-dep', tenantId: 'tenant-rc', code: '2010', name: 'Hostel & Caution Security Deposits', type: 'LIABILITY', groupName: 'Refundable Deposits', systemManaged: true, openingBalance: 1600000, active: true },
  { id: 'gl-adv-fees', tenantId: 'tenant-rc', code: '2020', name: 'Student Advance Fees (Unearned)', type: 'LIABILITY', groupName: 'Current Liabilities', systemManaged: true, openingBalance: 0, active: true },
  { id: 'gl-ap', tenantId: 'tenant-rc', code: '2100', name: 'Vendor & Contractor Payables', type: 'LIABILITY', groupName: 'Accounts Payable', systemManaged: true, openingBalance: 0, active: true },
  { id: 'gl-sal-pay', tenantId: 'tenant-rc', code: '2110', name: 'Salary & Payroll Payable', type: 'LIABILITY', groupName: 'Payroll Liabilities', systemManaged: true, openingBalance: 0, active: true },
  { id: 'gl-stat-pay', tenantId: 'tenant-rc', code: '2200', name: 'Statutory Payables (TDS/EPF/PT)', type: 'LIABILITY', groupName: 'Statutory Dues', systemManaged: true, openingBalance: 0, active: true },

  { id: 'gl-equity', tenantId: 'tenant-rc', code: '3000', name: 'Institutional Corpus & Capital Fund', type: 'EQUITY', groupName: 'Capital & Reserves', systemManaged: true, openingBalance: 4293500, active: true },

  { id: 'gl-inc-tuition', tenantId: 'tenant-rc', code: '4001', name: 'Tuition & Academic Fees Income', type: 'INCOME', groupName: 'Academic Revenue', systemManaged: true, openingBalance: 0, active: true },
  { id: 'gl-inc-admission', tenantId: 'tenant-rc', code: '4002', name: 'Admissions & Registration Income', type: 'INCOME', groupName: 'Academic Revenue', systemManaged: true, openingBalance: 0, active: true },
  { id: 'gl-inc-hostel', tenantId: 'tenant-rc', code: '4010', name: 'Hostel Accommodation Income', type: 'INCOME', groupName: 'Residential Revenue', systemManaged: true, openingBalance: 0, active: true },
  { id: 'gl-inc-mess', tenantId: 'tenant-rc', code: '4015', name: 'Mess & Dining Charges Income', type: 'INCOME', groupName: 'Residential Revenue', systemManaged: true, openingBalance: 0, active: true },
  { id: 'gl-inc-exam', tenantId: 'tenant-rc', code: '4020', name: 'Examination & Laboratory Fees', type: 'INCOME', groupName: 'Academic Revenue', systemManaged: true, openingBalance: 0, active: true },
  { id: 'gl-inc-fine', tenantId: 'tenant-rc', code: '4030', name: 'Late Fine & Misc Income', type: 'INCOME', groupName: 'Other Revenue', systemManaged: true, openingBalance: 0, active: true },

  { id: 'gl-exp-concession', tenantId: 'tenant-rc', code: '5005', name: 'Scholarships & Fee Waivers', type: 'EXPENSE', groupName: 'Student Grants', systemManaged: true, openingBalance: 0, active: true },
  { id: 'gl-exp-sal', tenantId: 'tenant-rc', code: '5100', name: 'Faculty & Staff Salaries', type: 'EXPENSE', groupName: 'Payroll Expenses', systemManaged: true, openingBalance: 0, active: true },
  { id: 'gl-exp-mess', tenantId: 'tenant-rc', code: '5200', name: 'Mess Provisions & Catering', type: 'EXPENSE', groupName: 'Hostel & Mess Ops', systemManaged: true, openingBalance: 0, active: true },
  { id: 'gl-exp-maint', tenantId: 'tenant-rc', code: '5210', name: 'Hostel Maintenance & Repairs', type: 'EXPENSE', groupName: 'Hostel & Mess Ops', systemManaged: true, openingBalance: 0, active: true },
  { id: 'gl-exp-util', tenantId: 'tenant-rc', code: '5220', name: 'Campus Electricity, Water & Internet', type: 'EXPENSE', groupName: 'Utilities', systemManaged: true, openingBalance: 0, active: true },
  { id: 'gl-exp-lab', tenantId: 'tenant-rc', code: '5300', name: 'Academic & Science Lab Supplies', type: 'EXPENSE', groupName: 'Academic Ops', systemManaged: true, openingBalance: 0, active: true },
  { id: 'gl-exp-bank', tenantId: 'tenant-rc', code: '5400', name: 'Bank & Payment Gateway Charges', type: 'EXPENSE', groupName: 'Finance Costs', systemManaged: true, openingBalance: 0, active: true },
];

export const SEED_FEE_HEADS: IFeeHead[] = [
  { id: 'fh-tuition', tenantId: 'tenant-rc', code: 'TUI', name: 'Annual Tuition Fee', description: 'Core +2 academic instruction', category: 'ACADEMIC', frequency: 'ANNUAL', defaultAmount: 65000, refundable: false, mandatory: true, taxApplicable: false, taxRatePct: 0, effectiveFrom: '2026-04-01', applicableClasses: ['1st Year', '2nd Year'], applicableStreams: ['SCIENCE', 'COMMERCE', 'ARTS'], applicableHostelTypes: ['ALL'], glAccountId: 'gl-inc-tuition', active: true },
  { id: 'fh-lab', tenantId: 'tenant-rc', code: 'LAB', name: 'Science & AI Laboratory Fee', description: 'Physics, Chemistry, Biology & Maker Lab consumables', category: 'ACADEMIC', frequency: 'ANNUAL', defaultAmount: 18000, refundable: false, mandatory: true, taxApplicable: false, taxRatePct: 0, effectiveFrom: '2026-04-01', applicableClasses: ['1st Year', '2nd Year'], applicableStreams: ['SCIENCE', 'COMMERCE'], applicableHostelTypes: ['ALL'], glAccountId: 'gl-inc-exam', active: true },
  { id: 'fh-exam', tenantId: 'tenant-rc', code: 'EXM', name: 'Board & Half-Yearly Exam Fee', description: 'Examination papers, seating & evaluation', category: 'EXAMINATION', frequency: 'SEMESTER', defaultAmount: 4500, refundable: false, mandatory: true, taxApplicable: false, taxRatePct: 0, effectiveFrom: '2026-04-01', applicableClasses: ['1st Year', '2nd Year'], applicableStreams: ['SCIENCE', 'COMMERCE', 'ARTS'], applicableHostelTypes: ['ALL'], glAccountId: 'gl-inc-exam', active: true },
  { id: 'fh-hostel', tenantId: 'tenant-rc', code: 'HOS', name: 'Hostel Accommodation & Maintenance', description: 'Double/Triple shared hostel lodging + utilities', category: 'RESIDENTIAL', frequency: 'ANNUAL', defaultAmount: 54000, refundable: false, mandatory: false, taxApplicable: false, taxRatePct: 0, effectiveFrom: '2026-04-01', applicableClasses: ['1st Year', '2nd Year'], applicableStreams: ['SCIENCE', 'COMMERCE', 'ARTS'], applicableHostelTypes: ['BOYS', 'GIRLS'], glAccountId: 'gl-inc-hostel', active: true },
  { id: 'fh-mess', tenantId: 'tenant-rc', code: 'MES', name: 'Residential Mess & Dining Plan', description: '4 meals daily balanced campus dining', category: 'MESS', frequency: 'ANNUAL', defaultAmount: 42000, refundable: false, mandatory: false, taxApplicable: false, taxRatePct: 0, effectiveFrom: '2026-04-01', applicableClasses: ['1st Year', '2nd Year'], applicableStreams: ['SCIENCE', 'COMMERCE', 'ARTS'], applicableHostelTypes: ['BOYS', 'GIRLS'], glAccountId: 'gl-inc-mess', active: true },
  { id: 'fh-laundry', tenantId: 'tenant-rc', code: 'LND', name: 'Hostel Laundry & Linen Charge', description: 'Weekly wash & press service', category: 'RESIDENTIAL', frequency: 'ANNUAL', defaultAmount: 4500, refundable: false, mandatory: false, taxApplicable: true, taxRatePct: 18, hsnSacCode: '999712', effectiveFrom: '2026-04-01', applicableClasses: ['1st Year', '2nd Year'], applicableStreams: ['SCIENCE', 'COMMERCE', 'ARTS'], applicableHostelTypes: ['BOYS', 'GIRLS'], glAccountId: 'gl-inc-hostel', active: true },
  { id: 'fh-deposit', tenantId: 'tenant-rc', code: 'SEC', name: 'Hostel & Caution Security Deposit', description: 'Refundable upon No-Dues clearance', category: 'DEPOSIT', frequency: 'ONE_TIME', defaultAmount: 5000, refundable: true, mandatory: true, taxApplicable: false, taxRatePct: 0, effectiveFrom: '2026-04-01', applicableClasses: ['1st Year'], applicableStreams: ['SCIENCE', 'COMMERCE', 'ARTS'], applicableHostelTypes: ['ALL'], glAccountId: 'gl-sec-dep', active: true },
  { id: 'fh-fine', tenantId: 'tenant-rc', code: 'FNE', name: 'Late Fee / Cheque Bounce Charge', description: 'Overdue penalty or bank return fee', category: 'FINE', frequency: 'AD_HOC', defaultAmount: 500, refundable: false, mandatory: false, taxApplicable: false, taxRatePct: 0, effectiveFrom: '2026-04-01', applicableClasses: ['1st Year', '2nd Year'], applicableStreams: ['SCIENCE', 'COMMERCE', 'ARTS'], applicableHostelTypes: ['ALL'], glAccountId: 'gl-inc-fine', active: true },
];

export const SEED_FEE_PLANS: IFeeStructurePlan[] = [
  {
    id: 'fp-rc-sci-hostel',
    tenantId: 'tenant-rc',
    code: 'FP-2026-SCI-H',
    name: '+2 Science Residential (Hosteller Complete Plan)',
    academicYear: '2026-27',
    version: 1,
    status: 'ACTIVE',
    currency: 'INR',
    applicableStream: 'SCIENCE',
    applicableClassOrYear: 'ALL',
    scholarType: 'HOSTELLER',
    roomType: 'DOUBLE',
    installmentFrequency: 'SEMESTER',
    items: [
      { feeHeadId: 'fh-tuition', feeHeadCode: 'TUI', feeHeadName: 'Annual Tuition Fee', category: 'ACADEMIC', amount: 67000, taxRatePct: 0, mandatory: true, refundable: false },
      { feeHeadId: 'fh-lab', feeHeadCode: 'LAB', feeHeadName: 'Science & AI Laboratory Fee', category: 'ACADEMIC', amount: 18000, taxRatePct: 0, mandatory: true, refundable: false },
      { feeHeadId: 'fh-exam', feeHeadCode: 'EXM', feeHeadName: 'Board & Half-Yearly Exam Fee', category: 'EXAMINATION', amount: 4000, taxRatePct: 0, mandatory: true, refundable: false },
      { feeHeadId: 'fh-hostel', feeHeadCode: 'HOS', feeHeadName: 'Hostel Accommodation & Maintenance', category: 'RESIDENTIAL', amount: 54000, taxRatePct: 0, mandatory: true, refundable: false },
      { feeHeadId: 'fh-mess', feeHeadCode: 'MES', feeHeadName: 'Residential Mess & Dining Plan', category: 'MESS', amount: 42000, taxRatePct: 0, mandatory: true, refundable: false },
    ],
    totalAnnualAmount: 185000,
    installments: [
      { id: 'inst-1', label: 'Installment 1 (Admission / Term 1)', sequence: 1, dueDate: '2026-06-30', graceDays: 10, mode: 'PERCENT', value: 50 },
      { id: 'inst-2', label: 'Installment 2 (Term 2)', sequence: 2, dueDate: '2026-10-15', graceDays: 10, mode: 'PERCENT', value: 25 },
      { id: 'inst-3', label: 'Installment 3 (Final Exam Cycle)', sequence: 3, dueDate: '2026-12-15', graceDays: 7, mode: 'PERCENT', value: 25 },
    ],
    lateFineRule: { enabled: true, mode: 'PER_DAY', amount: 50, maxCap: 1500, graceDays: 10 },
    earlyPaymentDiscountPct: 2,
    earlyPaymentCutoffDate: '2026-06-15',
    effectiveFrom: '2026-04-01',
    createdBy: 'College Bursar',
    createdAt: '2026-04-01',
  },
  {
    id: 'fp-rc-com-hostel',
    tenantId: 'tenant-rc',
    code: 'FP-2026-COM-H',
    name: '+2 Commerce Residential (Hosteller Complete Plan)',
    academicYear: '2026-27',
    version: 1,
    status: 'ACTIVE',
    currency: 'INR',
    applicableStream: 'COMMERCE',
    applicableClassOrYear: 'ALL',
    scholarType: 'HOSTELLER',
    roomType: 'DOUBLE',
    installmentFrequency: 'SEMESTER',
    items: [
      { feeHeadId: 'fh-tuition', feeHeadCode: 'TUI', feeHeadName: 'Annual Tuition Fee', category: 'ACADEMIC', amount: 45000, taxRatePct: 0, mandatory: true, refundable: false },
      { feeHeadId: 'fh-exam', feeHeadCode: 'EXM', feeHeadName: 'Board & Half-Yearly Exam Fee', category: 'EXAMINATION', amount: 4000, taxRatePct: 0, mandatory: true, refundable: false },
      { feeHeadId: 'fh-hostel', feeHeadCode: 'HOS', feeHeadName: 'Hostel Accommodation & Maintenance', category: 'RESIDENTIAL', amount: 54000, taxRatePct: 0, mandatory: true, refundable: false },
      { feeHeadId: 'fh-mess', feeHeadCode: 'MES', feeHeadName: 'Residential Mess & Dining Plan', category: 'MESS', amount: 42000, taxRatePct: 0, mandatory: true, refundable: false },
    ],
    totalAnnualAmount: 145000,
    installments: [
      { id: 'inst-c1', label: 'Installment 1 (Term 1)', sequence: 1, dueDate: '2026-06-30', graceDays: 10, mode: 'PERCENT', value: 50 },
      { id: 'inst-c2', label: 'Installment 2 (Term 2)', sequence: 2, dueDate: '2026-10-15', graceDays: 10, mode: 'PERCENT', value: 25 },
      { id: 'inst-c3', label: 'Installment 3 (Term 3)', sequence: 3, dueDate: '2026-12-15', graceDays: 7, mode: 'PERCENT', value: 25 },
    ],
    lateFineRule: { enabled: true, mode: 'FLAT', amount: 500, maxCap: 1500, graceDays: 10 },
    earlyPaymentDiscountPct: 2,
    effectiveFrom: '2026-04-01',
    createdBy: 'College Bursar',
    createdAt: '2026-04-01',
  },
  {
    id: 'fp-rc-art-hostel',
    tenantId: 'tenant-rc',
    code: 'FP-2026-ART-H',
    name: '+2 Arts & Humanities Residential Plan',
    academicYear: '2026-27',
    version: 1,
    status: 'ACTIVE',
    currency: 'INR',
    applicableStream: 'ARTS',
    applicableClassOrYear: 'ALL',
    scholarType: 'ALL',
    roomType: 'TRIPLE',
    installmentFrequency: 'SEMESTER',
    items: [
      { feeHeadId: 'fh-tuition', feeHeadCode: 'TUI', feeHeadName: 'Annual Tuition Fee', category: 'ACADEMIC', amount: 35000, taxRatePct: 0, mandatory: true, refundable: false },
      { feeHeadId: 'fh-exam', feeHeadCode: 'EXM', feeHeadName: 'Board & Half-Yearly Exam Fee', category: 'EXAMINATION', amount: 4000, taxRatePct: 0, mandatory: true, refundable: false },
      { feeHeadId: 'fh-hostel', feeHeadCode: 'HOS', feeHeadName: 'Hostel Accommodation & Maintenance', category: 'RESIDENTIAL', amount: 44000, taxRatePct: 0, mandatory: false, refundable: false },
      { feeHeadId: 'fh-mess', feeHeadCode: 'MES', feeHeadName: 'Residential Mess & Dining Plan', category: 'MESS', amount: 42000, taxRatePct: 0, mandatory: false, refundable: false },
    ],
    totalAnnualAmount: 125000,
    installments: [
      { id: 'inst-a1', label: 'Installment 1 (Term 1)', sequence: 1, dueDate: '2026-06-30', graceDays: 10, mode: 'PERCENT', value: 50 },
      { id: 'inst-a2', label: 'Installment 2 (Term 2)', sequence: 2, dueDate: '2026-10-15', graceDays: 10, mode: 'PERCENT', value: 25 },
      { id: 'inst-a3', label: 'Installment 3 (Term 3)', sequence: 3, dueDate: '2026-12-15', graceDays: 7, mode: 'PERCENT', value: 25 },
    ],
    lateFineRule: { enabled: true, mode: 'FLAT', amount: 400, maxCap: 1200, graceDays: 10 },
    earlyPaymentDiscountPct: 0,
    effectiveFrom: '2026-04-01',
    createdBy: 'College Bursar',
    createdAt: '2026-04-01',
  },
];

export const SEED_SCHOLARSHIP_SCHEMES: IScholarshipScheme[] = [
  { id: 'sch-merit', tenantId: 'tenant-rc', code: 'MERIT-95', name: 'Nalanda Academic Excellence (>=90%)', type: 'MERIT', discountType: 'PERCENT', value: 25, maxCapAmount: 35000, applicableFeeHeadIds: ['fh-tuition'], recurrence: 'ANNUAL', minPercentageEligibility: 90, maxRecipients: 50, utilizedCount: 14, validFrom: '2026-04-01', validTo: '2027-03-31', requiresSupportingDoc: true, active: true },
  { id: 'sch-sports', tenantId: 'tenant-rc', code: 'SPRT-STATE', name: 'State / National Sports Quota Grant', type: 'SPORTS', discountType: 'FIXED', value: 20000, applicableFeeHeadIds: ['fh-tuition', 'fh-hostel'], recurrence: 'ANNUAL', utilizedCount: 6, validFrom: '2026-04-01', validTo: '2027-03-31', requiresSupportingDoc: true, active: true },
  { id: 'sch-sibling', tenantId: 'tenant-rc', code: 'SIB-15', name: 'Residential Sibling Tuition Concession', type: 'SIBLING_DISCOUNT', discountType: 'PERCENT', value: 15, maxCapAmount: 15000, applicableFeeHeadIds: ['fh-tuition'], recurrence: 'ANNUAL', utilizedCount: 9, validFrom: '2026-04-01', validTo: '2027-03-31', requiresSupportingDoc: false, active: true },
  { id: 'sch-staff', tenantId: 'tenant-rc', code: 'STF-WARD', name: 'Faculty & Staff Ward Waiver', type: 'STAFF_WARD', discountType: 'PERCENT', value: 50, maxCapAmount: 45000, applicableFeeHeadIds: ['fh-tuition'], recurrence: 'ANNUAL', utilizedCount: 4, validFrom: '2026-04-01', validTo: '2027-03-31', requiresSupportingDoc: true, active: true },
];

export const SEED_VENDORS: IVendorAccount[] = [
  { id: 'vnd-1', tenantId: 'tenant-rc', vendorCode: 'VND-MES-01', name: 'Sahyadri Agro & Dairy Supplies Pvt Ltd', category: 'MESS_PROVISIONS', contactPerson: 'Ramesh Kulkarni', phone: '+91 9822011223', email: 'billing@sahyadriagro.in', address: 'Market Yard Gate 4, Pune', gstin: '27AABCS1429B1Z5', pan: 'AABCS1429B', tdsSection: '194C', tdsRatePct: 1, bankName: 'HDFC Bank', bankAccountMasked: 'XXXX-8821', ifsc: 'HDFC0000421', creditPeriodDays: 15, totalPurchases: 485000, totalPaid: 360000, outstandingPayable: 125000, active: true },
  { id: 'vnd-2', tenantId: 'tenant-rc', vendorCode: 'VND-ELC-02', name: 'SparkGrid Electricals & AMC Services', category: 'MAINTENANCE_CONTRACTOR', contactPerson: 'Vikram Pawar', phone: '+91 9823044556', email: 'accounts@sparkgrid.in', address: 'Shivajinagar, Pune', gstin: '27AAECS7788K1Z2', pan: 'AAECS7788K', tdsSection: '194C', tdsRatePct: 2, bankName: 'ICICI Bank', bankAccountMasked: 'XXXX-4190', ifsc: 'ICIC0000312', creditPeriodDays: 30, totalPurchases: 142000, totalPaid: 98000, outstandingPayable: 44000, active: true },
  { id: 'vnd-3', tenantId: 'tenant-rc', vendorCode: 'VND-UTL-03', name: 'MSEDCL Campus Power & Utility Grid', category: 'UTILITIES', contactPerson: 'Commercial Circle', phone: '1912', email: 'ebill@mahadiscom.in', address: 'Pune Urban Circle', creditPeriodDays: 10, totalPurchases: 640000, totalPaid: 560000, outstandingPayable: 80000, active: true },
  { id: 'vnd-4', tenantId: 'tenant-rc', vendorCode: 'VND-LAB-04', name: 'Borosil Scientific & Lab Consumables', category: 'LAB_EQUIPMENT', contactPerson: 'Anita Deshmukh', phone: '+91 9765088771', email: 'orders@borosillab.in', address: 'Pimpri Industrial Area', gstin: '27AAACB9921D1Z9', pan: 'AAACB9921D', tdsSection: '194J', tdsRatePct: 10, bankName: 'SBI', bankAccountMasked: 'XXXX-9014', ifsc: 'SBIN0001420', creditPeriodDays: 30, totalPurchases: 195000, totalPaid: 195000, outstandingPayable: 0, active: true },
];

export const SEED_BUDGETS: IBudgetAllocation[] = [
  { id: 'bud-hostel', tenantId: 'tenant-rc', name: 'Hostel Buildings Maintenance & Upkeep', financialYear: '2026-27', budgetType: 'HOSTEL', department: 'Hostel Operations', costCenter: 'CC-HOSTEL', plannedIncome: 21600000, approvedExpenditure: 1800000, alertThresholdPct: 75, status: 'APPROVED', approvedBy: 'Board of Trustees', effectiveFrom: '2026-04-01', effectiveTo: '2027-03-31' },
  { id: 'bud-mess', tenantId: 'tenant-rc', name: 'Central Mess & Kitchen Operations', financialYear: '2026-27', budgetType: 'MESS', department: 'Mess & Catering', costCenter: 'CC-MESS', plannedIncome: 16800000, approvedExpenditure: 9600000, alertThresholdPct: 80, status: 'APPROVED', approvedBy: 'Board of Trustees', effectiveFrom: '2026-04-01', effectiveTo: '2027-03-31' },
  { id: 'bud-lab', tenantId: 'tenant-rc', name: 'Science & AI Lab Equipment & Supplies', financialYear: '2026-27', budgetType: 'LABORATORY', department: 'Sciences', costCenter: 'CC-SCIENCE-LAB', plannedIncome: 3200000, approvedExpenditure: 1200000, alertThresholdPct: 75, status: 'APPROVED', approvedBy: 'Principal Office', effectiveFrom: '2026-04-01', effectiveTo: '2027-03-31' },
  { id: 'bud-util', tenantId: 'tenant-rc', name: 'Campus Power, Solar & High-Speed Fiber', financialYear: '2026-27', budgetType: 'MAINTENANCE', department: 'Campus Estates', costCenter: 'CC-UTILITIES', plannedIncome: 0, approvedExpenditure: 1500000, alertThresholdPct: 85, status: 'APPROVED', approvedBy: 'Principal Office', effectiveFrom: '2026-04-01', effectiveTo: '2027-03-31' },
];

export const SEED_BANK_ACCOUNTS: IBankAccount[] = [
  { id: 'bnk-hdfc', tenantId: 'tenant-rc', bankName: 'HDFC Bank Ltd', accountName: 'Nalanda Fee Collection & Ops A/c', accountNumberMasked: 'XXXXXX4821', ifsc: 'HDFC0000104', branch: 'Knowledge City Pune', accountType: 'CURRENT', currency: 'INR', openingBalance: 4250000, glAccountId: 'gl-bank', active: true },
  { id: 'bnk-sbi', tenantId: 'tenant-rc', bankName: 'State Bank of India', accountName: 'Caution & Hostel Escrow A/c', accountNumberMasked: 'XXXXXX9104', ifsc: 'SBIN0004120', branch: 'Deccan Gymkhana', accountType: 'ESCROW', currency: 'INR', openingBalance: 1600000, glAccountId: 'gl-bank-escrow', active: true },
];

export const DEFAULT_RC_FINANCE_SETTINGS: IFinanceSettings = {
  tenantId: 'tenant-rc',
  institutionName: 'Nalanda Residential College & Campus',
  address: 'Knowledge City Campus, Pune, Maharashtra 411001',
  currency: 'INR',
  financialYear: '2026-27',
  academicYear: '2026-27',
  invoicePrefix: 'INV-NAL',
  receiptPrefix: 'REC-NAL',
  voucherPrefix: 'VCH-NAL',
  refundPrefix: 'RFD-NAL',
  poPrefix: 'PO-NAL',
  expensePrefix: 'EXP-NAL',
  payrollPrefix: 'PAY-NAL',
  receiptSequence: 1200,
  invoiceSequence: 2400,
  voucherSequence: 3100,
  refundSequence: 105,
  poSequence: 310,
  expenseSequence: 410,
  upiVpa: 'nalandacollege@icici',
  upiMerchantName: 'Nalanda Residential College Bursar',
  allowPartialPayments: true,
  allowAdvancePayments: true,
  minimumLeaveDaysForMessRebate: 5,
  dailyMessRebateINR: 140,
  lockedFiscalPeriods: ['2026-04', '2026-05'],
  lockedDayCloseDates: ['2026-11-26'],
  taxConfig: {
    gstEnabled: true,
    gstin: '27AAATN4120E1ZP',
    defaultEducationalFeeExempt: true,
    ancillaryServiceGstPct: 18,
    tdsEnabled: true,
    tanNumber: 'PUNN04120F',
    defaultContractorTdsPct: 2,
    professionalTdsPct: 10,
    pfEmployerPct: 12,
    pfEmployeePct: 12,
  },
  makerCheckerRules: [
    { id: 'mc-waiver', actionType: 'FEE_WAIVER', label: 'Fee Waiver / Concession > ₹2,500', thresholdAmount: 2500, preventSelfApproval: true, approverRoles: ['PRINCIPAL', 'TRUSTEE'], active: true },
    { id: 'mc-refund', actionType: 'REFUND', label: 'Refund / Deposit Release', thresholdAmount: 0, preventSelfApproval: true, approverRoles: ['BURSAR', 'PRINCIPAL'], active: true },
    { id: 'mc-rev', actionType: 'RECEIPT_REVERSAL', label: 'Receipt / Journal Reversal', thresholdAmount: 0, preventSelfApproval: true, approverRoles: ['BURSAR', 'PRINCIPAL'], active: true },
    { id: 'mc-vendor', actionType: 'VENDOR_PAYMENT', label: 'Vendor Payout >= ₹25,000', thresholdAmount: 25000, preventSelfApproval: true, approverRoles: ['PRINCIPAL', 'TRUSTEE'], active: true },
    { id: 'mc-payroll', actionType: 'PAYROLL_APPROVAL', label: 'Monthly Payroll Disbursement', thresholdAmount: 0, preventSelfApproval: true, approverRoles: ['PRINCIPAL', 'TRUSTEE'], active: true },
    { id: 'mc-dayclose', actionType: 'DAY_CLOSE_UNLOCK', label: 'Unlock Closed Day / Period', thresholdAmount: 0, preventSelfApproval: true, approverRoles: ['OWNER', 'PRINCIPAL'], active: true },
  ],
  feeHoldThresholds: {
    overdueDaysBeforeAdmitCardHold: 30,
    overdueAmountThreshold: 30000,
    enforceExamAdmitCardHold: true,
    enforceReportCardHold: false,
    enforceOutingNonEmergencyHold: false,
  },
};

export function buildRCFinanceSeedFromCampus(params: {
  students: WebCampusStudent[];
  complaints: WebComplaint[];
  teachers: IAcademicTeacherRef[];
  substitutes: ISubstituteAssignment[];
  staffRoster: HostelStaffMember[];
}) {
  const accounts: IStudentFeeAccount[] = [];
  const invoices: IFeeInvoice[] = [];
  const payments: IPaymentTransaction[] = [];
  const ledgerEntries: IStudentLedgerEntry[] = [];
  const journals: IJournalEntry[] = [];
  const auditLogs: IFinanceAuditLog[] = [];

  let invSeq = 2001;
  let recSeq = 1001;
  let jSeq = 3001;

  // Build unified ledgers for ALL 500 students from campus-store (no hardcoded 3 mock USD records!)
  params.students.forEach((stu, idx) => {
    const plan =
      stu.stream === 'SCIENCE'
        ? SEED_FEE_PLANS[0]
        : stu.stream === 'COMMERCE'
        ? SEED_FEE_PLANS[1]
        : SEED_FEE_PLANS[2];

    const billed = stu.totalFeesINR;
    const paid = stu.feesPaidINR;
    const outstanding = Math.max(0, billed - paid);
    const depositHeld = stu.isHosteller ? 5000 : 2000;
    const isOverdue = outstanding > billed * 0.4;
    const accStatus: IStudentFeeAccount['status'] =
      outstanding === 0 ? 'PAID' : isOverdue ? 'OVERDUE' : paid > 0 ? 'PARTIAL' : 'PENDING';

    // Generate itemized invoice for each student
    const invId = `inv-rc-${stu.id}`;
    const invNo = `INV-NAL-${invSeq++}`;
    const scaleFactor = billed / (plan.totalAnnualAmount || billed);
    const lineItems = plan.items.map((item, liIdx) => {
      const gross = liIdx === 0
        ? Math.max(0, billed - plan.items.slice(1).reduce((s, x) => s + Math.round(x.amount * scaleFactor), 0))
        : Math.round(item.amount * scaleFactor);
      return {
        id: `li-${stu.id}-${item.feeHeadId}`,
        feeHeadId: item.feeHeadId,
        feeHeadCode: item.feeHeadCode,
        feeHeadName: item.feeHeadName,
        category: item.category,
        description: `${stu.year} ${stu.stream} — ${item.feeHeadName}`,
        grossAmount: gross,
        concessionAmount: 0,
        taxAmount: 0,
        netAmount: gross,
        paidAmount: 0,
        balanceAmount: gross,
        glAccountId: item.feeHeadId === 'fh-hostel' ? 'gl-inc-hostel' : item.feeHeadId === 'fh-mess' ? 'gl-inc-mess' : 'gl-inc-tuition',
      };
    });

    // Apply initial paid amount proportionally/FIFO across line items
    let remPaidMinor = toMinorUnits(paid);
    for (const li of lineItems) {
      if (remPaidMinor <= 0) break;
      const takeMinor = Math.min(remPaidMinor, toMinorUnits(li.netAmount));
      li.paidAmount = fromMinorUnits(takeMinor);
      li.balanceAmount = fromMinorUnits(toMinorUnits(li.netAmount) - takeMinor);
      remPaidMinor -= takeMinor;
    }

    const dueDate = idx % 3 === 0 ? '2026-10-15' : '2026-12-10';
    invoices.push({
      id: invId,
      tenantId: 'tenant-rc',
      invoiceNo: invNo,
      cycleKey: `AY-2026-27-ANNUAL`,
      kind: 'STANDARD',
      studentId: stu.id,
      studentName: stu.name,
      rollNo: stu.rollNo,
      academicYear: '2026-27',
      termLabel: 'Academic Session 2026-27 Fee Demand',
      feePlanId: plan.id,
      installmentLabel: 'Annual / Installment Demand',
      currency: 'INR',
      issueDate: '2026-06-15',
      dueDate,
      lineItems,
      grossAmount: billed,
      concessionAmount: 0,
      taxAmount: 0,
      lateFineAmount: 0,
      totalAmount: billed,
      paidAmount: paid,
      balanceAmount: outstanding,
      status: outstanding === 0 ? 'PAID' : isOverdue ? 'OVERDUE' : paid > 0 ? 'PARTIAL' : 'ISSUED',
      createdBy: 'Bursar Automation',
      createdAt: '2026-06-15',
      versionLock: 1,
    });

    // Create sample payment receipt and ledger entries for first 60 paid records + keep running summary accurate for all 500
    if (paid > 0 && idx < 45) {
      const recNo = `REC-NAL-${recSeq++}`;
      const vNo = `VCH-NAL-${jSeq++}`;
      const modes: IPaymentTransaction['mode'][] = ['UPI', 'NET_BANKING', 'NEFT', 'CARD', 'CASH'];
      const mode = modes[idx % modes.length];
      const collDate = idx % 4 === 0 ? '2026-11-28' : idx % 3 === 0 ? '2026-11-18' : '2026-08-12';
      const pId = `pay-rc-${stu.id}`;
      const allocs = lineItems
        .filter((li) => li.paidAmount > 0)
        .map((li) => ({
          invoiceId: invId,
          invoiceNo: invNo,
          feeHeadId: li.feeHeadId,
          feeHeadName: li.feeHeadName,
          amountApplied: li.paidAmount,
        }));

      payments.push({
        id: pId,
        tenantId: 'tenant-rc',
        idempotencyKey: `seed-${pId}`,
        receiptNo: recNo,
        voucherNo: vNo,
        studentId: stu.id,
        studentName: stu.name,
        rollNo: stu.rollNo,
        parentName: stu.parentName,
        source: idx % 3 === 0 ? 'PARENT_PORTAL' : 'COUNTER',
        currency: 'INR',
        mode,
        amount: paid,
        allocatedAmount: paid,
        unallocatedAdvance: 0,
        allocations: allocs,
        referenceNo: mode === 'CASH' ? `CSH-${200 + idx}` : `UTR-${880410 + idx}`,
        bankAccountId: 'bnk-hdfc',
        gatewayReconciled: idx % 2 === 0,
        status: 'SUCCESSFUL',
        refundedAmount: 0,
        cashierShiftId: collDate === '2026-11-28' ? 'shf-today' : undefined,
        collectedBy: mode === 'CASH' ? 'Mr. Suresh Rao (Cashier)' : 'Online Gateway',
        collectedAt: `${collDate}T10:${String(10 + (idx % 45)).padStart(2, '0')}:00Z`,
        qrVerificationToken: generateReceiptVerificationToken('tenant-rc', recNo, paid, stu.id),
      });

      if (idx < 20) {
        const jBuilt = buildBalancedJournalEntry({
          id: `jrnl-${pId}`,
          tenantId: 'tenant-rc',
          voucherNo: vNo,
          voucherType: 'RECEIPT',
          entryDate: collDate,
          sourceModule: 'FEE_PAYMENT',
          sourceDocId: recNo,
          narration: `Fee receipt ${recNo} for ${stu.name} (${stu.rollNo})`,
          lines: [
            {
              glAccountId: mode === 'CASH' ? 'gl-cash' : 'gl-bank',
              glAccountCode: mode === 'CASH' ? '1001' : '1010',
              glAccountName: mode === 'CASH' ? 'Cash in Hand (Counter #1)' : 'HDFC Institutional Current A/c',
              debit: paid,
              credit: 0,
            },
            {
              glAccountId: 'gl-receivables',
              glAccountCode: '1100',
              glAccountName: 'Student Fee Receivables',
              debit: 0,
              credit: paid,
            },
          ],
          postedBy: 'Bursar System',
        });
        if (jBuilt.ok && jBuilt.entry) journals.push(jBuilt.entry);
      }

      ledgerEntries.push(
        {
          id: `ldg-inv-${stu.id}`,
          tenantId: 'tenant-rc',
          studentId: stu.id,
          academicYear: '2026-27',
          date: '2026-06-15',
          voucherNo: invNo,
          entryType: 'INVOICE',
          feeHeadName: 'Academic Session 2026-27 Fee Demand',
          termLabel: 'Session 2026-27',
          debit: billed,
          credit: 0,
          runningBalance: billed,
          status: 'POSTED',
          sourceDocId: invId,
          createdBy: 'Bursar Automation',
        },
        {
          id: `ldg-pay-${stu.id}`,
          tenantId: 'tenant-rc',
          studentId: stu.id,
          academicYear: '2026-27',
          date: collDate,
          voucherNo: recNo,
          entryType: 'PAYMENT',
          feeHeadName: allocs.map((a) => a.feeHeadName).slice(0, 2).join(' + '),
          termLabel: 'Installment Payment',
          debit: 0,
          credit: paid,
          runningBalance: outstanding,
          paymentMode: mode,
          reference: mode === 'CASH' ? `CSH-${200 + idx}` : `UTR-${880410 + idx}`,
          status: 'POSTED',
          sourceDocId: pId,
          createdBy: 'Bursar Desk',
        }
      );
    } else {
      ledgerEntries.push({
        id: `ldg-inv-${stu.id}`,
        tenantId: 'tenant-rc',
        studentId: stu.id,
        academicYear: '2026-27',
        date: '2026-06-15',
        voucherNo: invNo,
        entryType: 'INVOICE',
        feeHeadName: 'Academic Session 2026-27 Fee Demand',
        termLabel: 'Session 2026-27',
        debit: billed,
        credit: 0,
        runningBalance: outstanding,
        status: 'POSTED',
        sourceDocId: invId,
        createdBy: 'Bursar Automation',
      });
    }

    // Also add sample invoice journal for top 20 accounts so Trial Balance starts clean & realistic
    if (idx < 20) {
      const invJ = buildBalancedJournalEntry({
        id: `jrnl-${invId}`,
        tenantId: 'tenant-rc',
        voucherNo: `JV-INV-${200 + idx}`,
        voucherType: 'SALES',
        entryDate: '2026-06-15',
        sourceModule: 'FEE_INVOICE',
        sourceDocId: invNo,
        narration: `Term demand ${invNo} raised for ${stu.name}`,
        lines: [
          { glAccountId: 'gl-receivables', glAccountCode: '1100', glAccountName: 'Student Fee Receivables', debit: billed, credit: 0 },
          { glAccountId: 'gl-inc-tuition', glAccountCode: '4001', glAccountName: 'Tuition & Academic Fees Income', debit: 0, credit: billed },
        ],
        postedBy: 'Bursar System',
      });
      if (invJ.ok && invJ.entry) journals.push(invJ.entry);
    }

    accounts.push({
      id: `fa-${stu.id}`,
      tenantId: 'tenant-rc',
      studentId: stu.id,
      admissionNo: stu.admissionNo,
      rollNo: stu.rollNo,
      studentName: stu.name,
      academicYear: '2026-27',
      classOrYear: stu.year,
      stream: stu.stream,
      section: stu.batch.split('-').pop()?.trim() || 'A',
      parentName: stu.parentName,
      parentPhone: stu.parentPhone,
      isHosteller: stu.isHosteller,
      hostelBlockId: stu.buildingId,
      hostelBlockName: stu.buildingName,
      roomNumber: stu.roomNumber,
      assignedFeePlanId: plan.id,
      assignedFeePlanName: plan.name,
      currency: 'INR',
      totalDemand: billed,
      totalConcessions: 0,
      totalBilled: billed,
      totalCollected: paid,
      totalRefunded: 0,
      totalOutstanding: outstanding,
      advanceCredit: 0,
      overdueAmount: isOverdue ? outstanding : 0,
      securityDepositHeld: depositHeld,
      nextDueDate: outstanding > 0 ? dueDate : undefined,
      lastPaymentDate: paid > 0 ? (idx % 4 === 0 ? '2026-11-28' : '2026-08-12') : undefined,
      status: accStatus,
      activeScholarshipNames: idx % 10 === 0 ? ['Nalanda Academic Excellence (>=90%)'] : [],
      holdFlags: {
        examAdmitCardHold: isOverdue && outstanding > 60000,
        reportCardHold: false,
        outingNonEmergencyHold: false,
      },
      admissionsSynced: false,
      internalNotes: [],
      versionLock: 1,
    });
  });

  // Sync Warden Hostel Complaints that carry expenseINR into verified/submitted ExpenseBills
  const expenseBills: IExpenseBill[] = params.complaints
    .filter((c) => (c.expenseINR ?? 0) > 0)
    .map((c, idx) => ({
      id: `exp-hc-${c.id}`,
      tenantId: 'tenant-rc',
      billNumber: `EXP-NAL-40${idx + 1}`,
      title: `${c.buildingName} Rm ${c.roomNumber}: ${c.title}`,
      category: 'HOSTEL_MAINTENANCE',
      department: 'Hostel Operations',
      costCenter: 'CC-HOSTEL',
      hostelBlockId: c.buildingId,
      vendorId: 'vnd-2',
      vendorName: c.vendorName || c.assignedTo || 'Hostel Maintenance Contractor',
      sourceModule: 'HOSTEL_COMPLAINT',
      sourceRefId: c.id,
      vendorInvoiceNo: `HC-REF-${c.id.toUpperCase()}`,
      billDate: c.submittedAt.slice(0, 10),
      dueDate: c.deadline || '2026-11-30',
      grossAmount: c.expenseINR || 0,
      taxAmount: 0,
      tdsAmount: 0,
      netPayable: c.expenseINR || 0,
      paidAmount: 0,
      balanceAmount: c.expenseINR || 0,
      budgetId: 'bud-hostel',
      attachmentNames: [],
      description: `${c.description}${c.partsUsed ? ` | Parts: ${c.partsUsed}` : ''}`,
      submittedBy: 'Warden Command Desk',
      status: 'SUBMITTED',
      paymentHistory: [],
      glExpenseAccountId: 'gl-exp-maint',
    }));

  // Add sample Mess & Utility vendor bills
  expenseBills.push(
    {
      id: 'exp-mess-nov',
      tenantId: 'tenant-rc',
      billNumber: 'EXP-NAL-408',
      title: 'November Mess Grains, Dairy & Cooking Fuel Supply',
      category: 'MESS_FOOD_SUPPLIES',
      department: 'Mess & Catering',
      costCenter: 'CC-MESS',
      vendorId: 'vnd-1',
      vendorName: 'Sahyadri Agro & Dairy Supplies Pvt Ltd',
      sourceModule: 'MESS_OPS',
      vendorInvoiceNo: 'SAD-2026-9914',
      billDate: '2026-11-20',
      dueDate: '2026-12-05',
      grossAmount: 125000,
      taxAmount: 0,
      tdsAmount: 1250,
      netPayable: 123750,
      paidAmount: 0,
      balanceAmount: 123750,
      budgetId: 'bud-mess',
      attachmentNames: ['sahyadri_inv_9914.pdf'],
      description: 'Fortnightly mess supplies for 400 residential hostellers',
      submittedBy: 'Mr. Santosh (Mess Manager)',
      verifiedBy: 'College Bursar',
      status: 'APPROVED',
      paymentHistory: [],
      glExpenseAccountId: 'gl-exp-mess',
    },
    {
      id: 'exp-util-nov',
      tenantId: 'tenant-rc',
      billNumber: 'EXP-NAL-409',
      title: 'Campus & Hostel Grid Electricity Bill — Nov 2026',
      category: 'ELECTRICITY',
      department: 'Campus Estates',
      costCenter: 'CC-UTILITIES',
      vendorId: 'vnd-3',
      vendorName: 'MSEDCL Campus Power & Utility Grid',
      sourceModule: 'UTILITY',
      vendorInvoiceNo: 'MSEDCL-NOV-2026',
      billDate: '2026-11-22',
      dueDate: '2026-12-02',
      grossAmount: 80000,
      taxAmount: 0,
      tdsAmount: 0,
      netPayable: 80000,
      paidAmount: 0,
      balanceAmount: 80000,
      budgetId: 'bud-util',
      attachmentNames: ['msedcl_nov_2026.pdf'],
      description: 'Academic blocks + 4 Hostel blocks smart meter billing',
      submittedBy: 'Estate Officer',
      status: 'VERIFIED',
      paymentHistory: [],
      glExpenseAccountId: 'gl-exp-util',
    }
  );

  // Sample Procurement PR, PO & GRN
  const purchaseRequisitions: IPurchaseRequisition[] = [
    {
      id: 'pr-1',
      tenantId: 'tenant-rc',
      prNumber: 'PR-2026-101',
      department: 'Mess & Catering',
      costCenter: 'CC-MESS',
      requestedBy: 'Mr. Santosh (Mess)',
      requestedAt: '2026-11-25',
      requiredByDate: '2026-12-02',
      items: [
        { id: 'pri-1', description: 'Sona Masoori Rice (25kg Bags)', unit: 'Bag', quantity: 100, estimatedUnitCost: 1450, totalEstimated: 145000 },
        { id: 'pri-2', description: 'Refined Cooking Oil (15L Tins)', unit: 'Tin', quantity: 30, estimatedUnitCost: 1950, totalEstimated: 58500 },
      ],
      estimatedTotal: 203500,
      budgetId: 'bud-mess',
      quotations: [
        { vendorId: 'vnd-1', vendorName: 'Sahyadri Agro & Dairy Supplies Pvt Ltd', quotedAmount: 198000, deliveryDays: 3, notes: 'Free campus unloading', selected: true },
        { vendorId: 'vnd-alt', vendorName: 'Deccan Wholesale Foods', quotedAmount: 206500, deliveryDays: 5, selected: false },
      ],
      status: 'PO_ISSUED',
    },
  ];

  const purchaseOrders: IPurchaseOrder[] = [
    {
      id: 'po-1',
      tenantId: 'tenant-rc',
      poNumber: 'PO-NAL-309',
      prId: 'pr-1',
      vendorId: 'vnd-1',
      vendorName: 'Sahyadri Agro & Dairy Supplies Pvt Ltd',
      department: 'Mess & Catering',
      costCenter: 'CC-MESS',
      budgetId: 'bud-mess',
      items: [
        { itemId: 'poi-1', description: 'Sona Masoori Rice (25kg Bags)', unit: 'Bag', orderedQty: 100, receivedQty: 100, unitPrice: 1410, taxPct: 0, lineTotal: 141000 },
        { itemId: 'poi-2', description: 'Refined Cooking Oil (15L Tins)', unit: 'Tin', orderedQty: 30, receivedQty: 30, unitPrice: 1900, taxPct: 0, lineTotal: 57000 },
      ],
      subtotal: 198000,
      taxAmount: 0,
      totalAmount: 198000,
      issueDate: '2026-11-26',
      expectedDeliveryDate: '2026-11-29',
      status: 'RECEIVED',
      approvedBy: 'Dr. Alistair (Principal)',
    },
  ];

  const grns: IGoodsReceiptNote[] = [
    {
      id: 'grn-1',
      tenantId: 'tenant-rc',
      grnNumber: 'GRN-2026-201',
      poId: 'po-1',
      poNumber: 'PO-NAL-309',
      vendorId: 'vnd-1',
      receivedBy: 'Mess Storekeeper',
      receivedAt: '2026-11-28',
      lines: [
        { itemId: 'poi-1', description: 'Sona Masoori Rice (25kg Bags)', qtyReceived: 100, condition: 'GOOD' },
        { itemId: 'poi-2', description: 'Refined Cooking Oil (15L Tins)', qtyReceived: 30, condition: 'GOOD' },
      ],
      notes: 'All 100 rice bags + 30 oil tins weighed & verified at Central Mess Store.',
    },
  ];

  const pettyCashFunds: IPettyCashFund[] = [
    {
      id: 'pc-warden',
      tenantId: 'tenant-rc',
      name: 'Chief Warden Hostel Imprest Fund',
      custodianName: 'Dr. Ramesh Chandra',
      department: 'Hostel Operations',
      openingBalance: 15000,
      maxLimit: 25000,
      currentBalance: 11850,
      status: 'ACTIVE',
      transactions: [
        { id: 'pct-1', date: '2026-11-20', type: 'ISSUE_FLOAT', amount: 15000, purpose: 'Monthly Hostel Petty Float', actor: 'College Bursar', approvedBy: 'Principal' },
        { id: 'pct-2', date: '2026-11-24', type: 'EXPENSE', amount: 1850, purpose: 'Emergency plumbing spare valves (Vivekananda Hostel)', receiptRef: 'BILL-412', actor: 'Dr. Ramesh Chandra' },
        { id: 'pct-3', date: '2026-11-27', type: 'EXPENSE', amount: 1300, purpose: 'Infirmary first-aid & ORS kits restock', receiptRef: 'MED-098', actor: 'Dr. Sunita Devi' },
      ],
    },
  ];

  const staffAdvances: IStaffAdvance[] = [
    {
      id: 'adv-1',
      tenantId: 'tenant-rc',
      advanceNo: 'SADV-2026-014',
      employeeId: params.staffRoster[0]?.id || 'stf-1',
      employeeName: params.staffRoster[0]?.name || 'Raju Singh (Security)',
      department: 'Gate Security',
      advanceType: 'SALARY',
      requestedAmount: 10000,
      approvedAmount: 10000,
      paidAmount: 10000,
      recoveredAmount: 2500,
      outstandingAmount: 7500,
      monthlyInstallmentDeduction: 2500,
      reason: 'Family medical travel advance',
      status: 'DISBURSED',
      issuedAt: '2026-10-15',
    },
  ];

  const concessions: IConcessionOrScholarshipRequest[] = [
    {
      id: 'conc-1',
      tenantId: 'tenant-rc',
      requestNo: 'CONC-2026-041',
      studentId: params.students[2]?.id || 'cstu-3',
      studentName: params.students[2]?.name || 'Aditya Verma',
      rollNo: params.students[2]?.rollNo || 'ART-24-003',
      schemeId: 'sch-merit',
      schemeName: 'Nalanda Academic Excellence (>=90%)',
      type: 'MERIT',
      requestedAmount: 8750,
      approvedAmount: 0,
      reason: 'Scored 94.6% in Class X Boards + active merit topper',
      evidenceDocName: 'board_marksheet_verified.pdf',
      status: 'PENDING_PRINCIPAL',
      requestedBy: 'College Bursar',
      requestedAt: '2026-11-27',
      appliedToLedger: false,
    },
  ];

  const refunds: IRefundVoucher[] = [
    {
      id: 'rfd-1',
      tenantId: 'tenant-rc',
      voucherNo: 'RFD-NAL-104',
      idempotencyKey: 'seed-rfd-104',
      studentId: params.students[4]?.id || 'cstu-5',
      studentName: params.students[4]?.name || 'Aditya Kumar',
      rollNo: params.students[4]?.rollNo || 'COM-24-005',
      refundType: 'SECURITY_DEPOSIT',
      grossEligibleAmount: 5000,
      noDuesItems: [
        { department: 'LIBRARY', cleared: true, deductionAmount: 0, remarks: 'No pending books', clearedBy: 'Librarian', clearedAt: '2026-11-26' },
        { department: 'HOSTEL', cleared: true, deductionAmount: 250, remarks: 'Study lamp bulb replacement', clearedBy: 'Dr. Ramesh Chandra', clearedAt: '2026-11-27' },
        { department: 'LABORATORY', cleared: true, deductionAmount: 0, remarks: 'All glassware returned', clearedBy: 'Lab Incharge', clearedAt: '2026-11-27' },
        { department: 'MESS', cleared: true, deductionAmount: 0, remarks: 'Mess dues settled', clearedBy: 'Mess Manager', clearedAt: '2026-11-27' },
        { department: 'ACCOUNTS', cleared: true, deductionAmount: 0, remarks: 'Fee ledger verified', clearedBy: 'College Bursar', clearedAt: '2026-11-28' },
      ],
      totalDeductions: 250,
      netRefundAmount: 4750,
      payoutMode: 'NEFT',
      bankBeneficiaryName: 'Harpreet Kumar',
      bankAccountMasked: 'XXXX-7391',
      bankIfsc: 'SBIN0004120',
      status: 'VERIFIED',
      requestedBy: 'Fee Counter Clerk',
      verifiedBy: 'College Bursar',
    },
  ];

  // Build Payroll structures from real Teachers & Hostel Staff Roster
  const salaryStructures: ISalaryStructure[] = [
    ...params.teachers.map((t, i) => ({
      id: `sal-${t.id}`,
      tenantId: 'tenant-rc',
      employeeId: t.id,
      employeeName: t.name,
      employeeType: 'FACULTY' as const,
      department: t.department,
      designation: i < 2 ? 'Senior Professor' : 'Assistant Professor',
      bankAccountMasked: `XXXX-${5100 + i}`,
      ifsc: 'HDFC0000104',
      basicPay: i < 2 ? 52000 : 42000,
      hra: i < 2 ? 15600 : 12600,
      da: 6000,
      teachingAllowance: 5000,
      hostelDutyAllowance: i % 2 === 0 ? 3500 : 0,
      nightDutyAllowance: 0,
      transportAllowance: 2000,
      otherEarnings: 0,
      epfEmployeePct: 12,
      esiEmployeePct: 0,
      professionalTax: 200,
      tdsMonthly: i < 2 ? 3200 : 1400,
    })),
    ...params.staffRoster.slice(0, 5).map((s, i) => ({
      id: `sal-${s.id}`,
      tenantId: 'tenant-rc',
      employeeId: s.id,
      employeeName: s.name,
      employeeType: 'HOSTEL_STAFF' as const,
      department: s.buildingName,
      designation: s.roleCategory.replace(/_/g, ' '),
      bankAccountMasked: `XXXX-${6200 + i}`,
      ifsc: 'SBIN0004120',
      basicPay: 18000,
      hra: 4500,
      da: 2000,
      teachingAllowance: 0,
      hostelDutyAllowance: 1500,
      nightDutyAllowance: s.shift === 'NIGHT' ? 2000 : 0,
      transportAllowance: 1000,
      otherEarnings: 0,
      epfEmployeePct: 12,
      esiEmployeePct: 0.75,
      professionalTax: 200,
      tdsMonthly: 0,
    })),
  ];

  const payrollLines = salaryStructures.map((st, idx) => {
    const subCount = params.substitutes.filter((sb) => sb.substituteTeacherId === st.employeeId).length;
    const staffAtt = params.staffRoster.find((r) => r.id === st.employeeId);
    const lopDays = staffAtt?.attendanceStatus === 'ABSENT' ? 1 : 0;
    const advRec = staffAdvances.find((a) => a.employeeId === st.employeeId && a.status === 'DISBURSED')?.monthlyInstallmentDeduction || 0;
    return calculatePayrollLine({
      structure: st,
      workingDays: 26,
      lopDays,
      substitutePeriodsCount: subCount,
      substituteRatePerPeriod: 500,
      advanceRecovery: advRec,
      payslipNo: `PS-202611-${String(idx + 1).padStart(3, '0')}`,
    });
  });

  const payrollRuns: IPayrollRun[] = [
    {
      id: 'prun-2026-11',
      tenantId: 'tenant-rc',
      runNo: 'PAY-NAL-2026-11',
      monthYear: '2026-11',
      status: 'REVIEW',
      lines: payrollLines,
      totalGross: roundMoney(payrollLines.reduce((a, l) => a + l.grossEarnings, 0)),
      totalDeductions: roundMoney(payrollLines.reduce((a, l) => a + l.totalDeductions, 0)),
      totalNetPay: roundMoney(payrollLines.reduce((a, l) => a + l.netPay, 0)),
      preparedBy: 'College Bursar',
    },
  ];

  // Bank Statement lines (mixed matched + unmatched + bank charge for reconciliation demo)
  const firstUpiPay = payments.find((p) => p.mode !== 'CASH');
  const bankStatementLines: IBankStatementLine[] = [
    ...(firstUpiPay
      ? [
          {
            id: 'bsl-1',
            tenantId: 'tenant-rc',
            bankAccountId: 'bnk-hdfc',
            transactionDate: '2026-11-28',
            valueDate: '2026-11-28',
            narration: `UPI/${firstUpiPay.referenceNo}/${firstUpiPay.studentName.toUpperCase()}`,
            utrOrRef: firstUpiPay.referenceNo,
            debit: 0,
            credit: firstUpiPay.amount,
            runningBalance: 4250000 + firstUpiPay.amount,
            matchStatus: 'UNMATCHED' as const,
          },
        ]
      : []),
    {
      id: 'bsl-2',
      tenantId: 'tenant-rc',
      bankAccountId: 'bnk-hdfc',
      transactionDate: '2026-11-28',
      valueDate: '2026-11-28',
      narration: 'NEFT INWARD FROM UNKNOWN PARENT REF 99124401',
      utrOrRef: 'NEFT-99124401',
      debit: 0,
      credit: 46250,
      runningBalance: 4481250,
      matchStatus: 'UNIDENTIFIED_SUSPENSE',
      confidenceScore: 0,
    },
    {
      id: 'bsl-3',
      tenantId: 'tenant-rc',
      bankAccountId: 'bnk-hdfc',
      transactionDate: '2026-11-28',
      valueDate: '2026-11-28',
      narration: 'HDFC PAYMENT GATEWAY SETTLEMENT & SMS CHARGES',
      utrOrRef: 'BNK-CHG-1128',
      debit: 640,
      credit: 0,
      runningBalance: 4480610,
      matchStatus: 'UNMATCHED',
    },
  ];

  // Cashier Shifts (Today's open shift + yesterday closed locked shift)
  const todayCashPayments = payments.filter((p) => p.cashierShiftId === 'shf-today' && p.mode === 'CASH');
  const todayCashTotal = todayCashPayments.reduce((s, p) => s + p.amount, 0);
  const todayUpiTotal = payments.filter((p) => p.cashierShiftId === 'shf-today' && (p.mode === 'UPI' || p.mode === 'DYNAMIC_UPI_QR')).reduce((s, p) => s + p.amount, 0);

  const cashierShifts: ICashierShift[] = [
    {
      id: 'shf-today',
      tenantId: 'tenant-rc',
      shiftNo: 'SHF-2026-1128-01',
      cashierName: 'Mr. Suresh Rao (Counter Clerk)',
      counterName: 'Admin Block Fee Counter #1',
      openedAt: '2026-11-28T08:30:00Z',
      businessDate: '2026-11-28',
      openingCash: 10000,
      openingDenominations: { '500': 16, '200': 8, '100': 4 },
      cashCollected: todayCashTotal,
      cashRefunded: 0,
      cashExpensesPaid: 0,
      upiCollected: todayUpiTotal,
      bankCollected: 0,
      cardCollected: 0,
      chequeCollected: 0,
      receiptCount: payments.filter((p) => p.cashierShiftId === 'shf-today').length,
      cancelledCount: 0,
      expectedCash: 10000 + todayCashTotal,
      status: 'OPEN',
    },
    {
      id: 'shf-prev',
      tenantId: 'tenant-rc',
      shiftNo: 'SHF-2026-1126-01',
      cashierName: 'Mr. Suresh Rao (Counter Clerk)',
      counterName: 'Admin Block Fee Counter #1',
      openedAt: '2026-11-26T08:30:00Z',
      closedAt: '2026-11-26T17:15:00Z',
      businessDate: '2026-11-26',
      openingCash: 10000,
      openingDenominations: { '500': 20 },
      cashCollected: 36500,
      cashRefunded: 0,
      cashExpensesPaid: 0,
      upiCollected: 185000,
      bankCollected: 92500,
      cardCollected: 0,
      chequeCollected: 0,
      receiptCount: 9,
      cancelledCount: 0,
      expectedCash: 46500,
      actualCashCounted: 46500,
      cashVariance: 0,
      status: 'LOCKED',
    },
  ];

  auditLogs.push({
    id: 'faud-seed-1',
    tenantId: 'tenant-rc',
    timestamp: '2026-11-28 08:30',
    actor: 'College Bursar',
    actorRole: 'RC_ACCOUNTANT',
    module: 'SYSTEM_SYNC',
    action: 'UNIFIED_LEDGER_INITIALIZED',
    targetId: 'tenant-rc',
    details: `Synced ${accounts.length} Residential College scholars (${formatMoney(accounts.reduce((s, a) => s + a.totalCollected, 0), 'INR')} collected) & ${expenseBills.length} hostel/mess bills.`,
  });

  return {
    accounts,
    invoices,
    payments,
    ledgerEntries,
    expenseBills,
    purchaseRequisitions,
    purchaseOrders,
    grns,
    pettyCashFunds,
    staffAdvances,
    concessions,
    refunds,
    salaryStructures,
    payrollRuns,
    journals,
    bankStatementLines,
    cashierShifts,
    auditLogs,
  };
}
