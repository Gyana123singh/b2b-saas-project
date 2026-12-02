import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const shared = require('../../../packages/shared/dist/index.js');

const {
  toMinorUnits,
  fromMinorUnits,
  roundMoney,
  sumMoney,
  formatMoney,
  validateInstallmentSchedule,
  allocatePaymentAcrossInvoices,
  validateBalancedJournal,
  buildBalancedJournalEntry,
  computeTrialBalance,
  computeFinancialStatements,
  computeCashierShiftExpectedCash,
  evaluateNoDuesRefund,
  computeBudgetStatus,
  computeReceivablesAgeing,
  computePayablesAgeing,
  calculatePayrollLine,
  autoMatchBankStatement,
  generateReceiptVerificationToken,
  generateTallyPrimeXml,
  answerFinanceNaturalLanguageQuery,
} = shared;

console.log('=== BusinessOS Institutional Finance & Accounting Verification ===');

// 1. Minor-Unit & Multi-Currency Precision
assert.equal(roundMoney(0.1 + 0.2), 0.3, 'Float drift eliminated via minor units');
assert.equal(toMinorUnits(1234.56), 123456);
assert.equal(fromMinorUnits(123456), 1234.56);
assert.equal(sumMoney([10000.1, 20000.2, 30000.3]), 60000.6);

const inrFormatted = formatMoney(125450, 'INR');
const usdFormatted = formatMoney(1950, 'USD');
assert.ok(inrFormatted.includes('₹') && inrFormatted.includes('1,25,450'), `Unexpected INR format: ${inrFormatted}`);
assert.ok(usdFormatted.includes('$') && usdFormatted.includes('1,950'), `Unexpected USD format: ${usdFormatted}`);
console.log('✓ 1. Minor-unit precision & multi-currency INR/USD formatting passed');

// 2. Installment Schedule Validation
assert.equal(
  validateInstallmentSchedule(120000, [
    { id: 'i1', label: 'Term 1', sequence: 1, dueDate: '2026-06-15', graceDays: 10, mode: 'PERCENT', value: 40 },
    { id: 'i2', label: 'Term 2', sequence: 2, dueDate: '2026-10-15', graceDays: 10, mode: 'PERCENT', value: 35 },
    { id: 'i3', label: 'Term 3', sequence: 3, dueDate: '2027-01-15', graceDays: 10, mode: 'PERCENT', value: 25 },
  ]).valid,
  true
);
assert.equal(
  validateInstallmentSchedule(120000, [
    { id: 'i1', label: 'T1', sequence: 1, dueDate: '2026-06-15', graceDays: 0, mode: 'PERCENT', value: 50 },
    { id: 'i2', label: 'T2', sequence: 2, dueDate: '2026-10-15', graceDays: 0, mode: 'FIXED', value: 60000 },
  ]).valid,
  false,
  'Mixed PERCENT/FIXED schedules must fail'
);
assert.equal(
  validateInstallmentSchedule(100000, [
    { id: 'i1', label: 'T1', sequence: 1, dueDate: '2026-06-15', graceDays: 5, mode: 'FIXED', value: 60000 },
    { id: 'i2', label: 'T2', sequence: 2, dueDate: '2026-10-15', graceDays: 5, mode: 'FIXED', value: 40000 },
  ]).valid,
  true
);
console.log('✓ 2. Installment schedule rules passed');

// 3. FIFO & Manual Payment Allocation across Invoices & Fines
const sampleInvoices = [
  {
    id: 'inv-2',
    tenantId: 't-rc',
    invoiceNo: 'INV-2026-0002',
    studentId: 'stu-1',
    studentName: 'Aarav Sharma',
    rollNo: 'SCI-24-001',
    academicYear: '2026-27',
    cycleKey: '2026-T2',
    kind: 'STANDARD',
    termLabel: 'Term 2',
    issueDate: '2026-09-01',
    dueDate: '2026-10-15',
    currency: 'INR',
    lineItems: [
      { id: 'li-3', feeHeadId: 'fh-tui', feeHeadCode: 'TUI', feeHeadName: 'Tuition', category: 'ACADEMIC', description: 'T2 Tuition', grossAmount: 30000, concessionAmount: 0, taxAmount: 0, netAmount: 30000, paidAmount: 0, balanceAmount: 30000 },
    ],
    subtotal: 30000,
    concessionTotal: 0,
    taxTotal: 0,
    fineTotal: 0,
    netTotal: 30000,
    paidAmount: 0,
    balanceAmount: 30000,
    status: 'ISSUED',
    issuedBy: 'Bursar',
  },
  {
    id: 'inv-1',
    tenantId: 't-rc',
    invoiceNo: 'INV-2026-0001',
    studentId: 'stu-1',
    studentName: 'Aarav Sharma',
    rollNo: 'SCI-24-001',
    academicYear: '2026-27',
    cycleKey: '2026-T1',
    kind: 'STANDARD',
    termLabel: 'Term 1',
    issueDate: '2026-06-01',
    dueDate: '2026-06-15',
    currency: 'INR',
    lineItems: [
      { id: 'li-1', feeHeadId: 'fh-hos', feeHeadCode: 'HOS', feeHeadName: 'Hostel', category: 'RESIDENTIAL', description: 'T1 Hostel', grossAmount: 18000, concessionAmount: 0, taxAmount: 0, netAmount: 18000, paidAmount: 0, balanceAmount: 18000 },
      { id: 'li-2', feeHeadId: 'fh-fine', feeHeadCode: 'FIN', feeHeadName: 'Late Fine', category: 'FINE', description: 'Late Fine', grossAmount: 500, concessionAmount: 0, taxAmount: 0, netAmount: 500, paidAmount: 0, balanceAmount: 500 },
    ],
    subtotal: 18500,
    concessionTotal: 0,
    taxTotal: 0,
    fineTotal: 500,
    netTotal: 18500,
    paidAmount: 0,
    balanceAmount: 18500,
    status: 'OVERDUE',
    issuedBy: 'Bursar',
  },
];

const fifoAlloc = allocatePaymentAcrossInvoices({ amount: 25000, invoices: sampleInvoices });
assert.equal(fifoAlloc.ok, true);
assert.equal(fifoAlloc.allocations[0].feeHeadName, 'Late Fine', 'Fines within oldest overdue invoice allocated first');
assert.equal(fifoAlloc.allocations[0].amountApplied, 500);
assert.equal(fifoAlloc.allocations[1].amountApplied, 18000);
assert.equal(fifoAlloc.allocations[2].invoiceNo, 'INV-2026-0002');
assert.equal(fifoAlloc.allocations[2].amountApplied, 6500);
assert.equal(fifoAlloc.allocatedAmount, 25000);
assert.equal(fifoAlloc.unallocatedAdvance, 0);

const overPayAlloc = allocatePaymentAcrossInvoices({ amount: 60000, invoices: sampleInvoices });
assert.equal(overPayAlloc.allocatedAmount, 48500);
assert.equal(overPayAlloc.unallocatedAdvance, 11500);
console.log('✓ 3. FIFO invoice & fine allocation + advance credit split passed');

// 4. Double-Entry Validation, Trial Balance & Financial Statements
const glAccounts = [
  { id: 'gl-bank', tenantId: 't-rc', code: '1010', name: 'SBI Escrow Bank', type: 'ASSET', normalBalance: 'DEBIT', openingBalance: 500000, isSystem: true, active: true },
  { id: 'gl-ar', tenantId: 't-rc', code: '1100', name: 'Student Receivables', type: 'ASSET', normalBalance: 'DEBIT', openingBalance: 0, isSystem: true, active: true },
  { id: 'gl-ap', tenantId: 't-rc', code: '2010', name: 'Vendor Payables', type: 'LIABILITY', normalBalance: 'CREDIT', openingBalance: 0, isSystem: true, active: true },
  { id: 'gl-eq', tenantId: 't-rc', code: '3000', name: 'Corpus Fund', type: 'EQUITY', normalBalance: 'CREDIT', openingBalance: 500000, isSystem: true, active: true },
  { id: 'gl-inc', tenantId: 't-rc', code: '4000', name: 'Tuition Fee Income', type: 'INCOME', normalBalance: 'CREDIT', openingBalance: 0, isSystem: true, active: true },
  { id: 'gl-exp', tenantId: 't-rc', code: '5010', name: 'Hostel Maintenance Expense', type: 'EXPENSE', normalBalance: 'DEBIT', openingBalance: 0, isSystem: true, active: true },
];

const badJournal = validateBalancedJournal([
  { id: 'l1', glAccountId: 'gl-bank', glAccountCode: '1010', glAccountName: 'SBI Escrow Bank', debit: 10000, credit: 0 },
  { id: 'l2', glAccountId: 'gl-inc', glAccountCode: '4000', glAccountName: 'Tuition Fee Income', debit: 0, credit: 9000 },
]);
assert.equal(badJournal.valid, false, 'Unbalanced journal entry must be blocked');

const j1 = buildBalancedJournalEntry({
  id: 'je-1',
  tenantId: 't-rc',
  voucherNo: 'JV-2026-0001',
  voucherType: 'SALES',
  entryDate: '2026-06-01',
  sourceModule: 'BILLING',
  sourceDocId: 'inv-1',
  narration: 'Fee demand recognized',
  postedBy: 'Bursar',
  lines: [
    { id: 'jl-1', glAccountId: 'gl-ar', glAccountCode: '1100', glAccountName: 'Student Receivables', debit: 48500, credit: 0 },
    { id: 'jl-2', glAccountId: 'gl-inc', glAccountCode: '4000', glAccountName: 'Tuition Fee Income', debit: 0, credit: 48500 },
  ],
});
assert.equal(j1.ok, true);

const j2 = buildBalancedJournalEntry({
  id: 'je-2',
  tenantId: 't-rc',
  voucherNo: 'RV-2026-0001',
  voucherType: 'RECEIPT',
  entryDate: '2026-06-10',
  sourceModule: 'COLLECTION',
  sourceDocId: 'pay-1',
  narration: 'Receipt via SBI UTR',
  postedBy: 'Cashier',
  lines: [
    { id: 'jl-3', glAccountId: 'gl-bank', glAccountCode: '1010', glAccountName: 'SBI Escrow Bank', debit: 25000, credit: 0 },
    { id: 'jl-4', glAccountId: 'gl-ar', glAccountCode: '1100', glAccountName: 'Student Receivables', debit: 0, credit: 25000 },
  ],
});
assert.equal(j2.ok, true);

const j3 = buildBalancedJournalEntry({
  id: 'je-3',
  tenantId: 't-rc',
  voucherNo: 'PV-2026-0001',
  voucherType: 'PURCHASE',
  entryDate: '2026-06-12',
  sourceModule: 'EXPENSE',
  sourceDocId: 'bill-1',
  narration: 'Hostel plumbing maintenance bill',
  postedBy: 'Accountant',
  lines: [
    { id: 'jl-5', glAccountId: 'gl-exp', glAccountCode: '5010', glAccountName: 'Hostel Maintenance Expense', debit: 8500, credit: 0 },
    { id: 'jl-6', glAccountId: 'gl-ap', glAccountCode: '2010', glAccountName: 'Vendor Payables', debit: 0, credit: 8500 },
  ],
});
assert.equal(j3.ok, true);

const stmts = computeFinancialStatements(glAccounts, [j1.entry, j2.entry, j3.entry]);
assert.equal(stmts.trialBalance.isBalanced, true);
assert.equal(stmts.trialBalance.totalDebit, stmts.trialBalance.totalCredit);
assert.equal(stmts.incomeAndExpenditure.netSurplus, 40000);
assert.equal(stmts.balanceSheet.isBalanced, true, 'Balance Sheet Assets must equal Liabilities + Equity + Surplus');
assert.equal(stmts.balanceSheet.totalAssets, 548500);
console.log('✓ 4. Double-entry GL, Trial Balance, P&L & Balance Sheet accounting equation passed');

// 5. Cashier Shift Cash Equation & No-Dues Refund Evaluation
const expectedCash = computeCashierShiftExpectedCash({
  openingCash: 5000,
  cashCollected: 38500,
  cashRefunded: 1500,
  cashExpensesPaid: 2000,
});
assert.equal(expectedCash, 40000);

const pendingNoDues = evaluateNoDuesRefund(10000, [
  { department: 'LIBRARY', cleared: true, deductionAmount: 500, remarks: '1 lost book' },
  { department: 'HOSTEL', cleared: false, deductionAmount: 0, remarks: 'Pending warden inspection' },
]);
assert.equal(pendingNoDues.allCleared, false);
assert.equal(pendingNoDues.netRefundAmount, 9500);

const clearedNoDues = evaluateNoDuesRefund(10000, [
  { department: 'LIBRARY', cleared: true, deductionAmount: 500, remarks: '1 lost book' },
  { department: 'HOSTEL', cleared: true, deductionAmount: 300, remarks: 'Locker key replacement' },
]);
assert.equal(clearedNoDues.allCleared, true);
assert.equal(clearedNoDues.totalDeductions, 800);
assert.equal(clearedNoDues.netRefundAmount, 9200);
console.log('✓ 5. Cashier shift expected cash & No-Dues refund calculation passed');

// 6. Budget Control (Zero PO/Bill Double-Counting)
const budgetRes = computeBudgetStatus(
  {
    id: 'bud-hostel',
    tenantId: 't-rc',
    name: 'Hostel Maintenance Budget',
    financialYear: '2026-27',
    budgetType: 'HOSTEL',
    department: 'Hostel Ops',
    costCenter: 'CC-HOSTEL',
    plannedIncome: 0,
    approvedExpenditure: 500000,
    alertThresholdPct: 80,
    status: 'APPROVED',
    effectiveFrom: '2026-04-01',
    effectiveTo: '2027-03-31',
  },
  [
    { id: 'po-1', tenantId: 't-rc', poNumber: 'PO-01', vendorId: 'v1', vendorName: 'V1', department: 'Hostel', costCenter: 'CC-HOSTEL', budgetId: 'bud-hostel', items: [], subtotal: 120000, taxAmount: 0, totalAmount: 120000, issueDate: '2026-05-01', expectedDeliveryDate: '2026-05-10', status: 'BILLED', approvedBy: 'Principal' },
    { id: 'po-2', tenantId: 't-rc', poNumber: 'PO-02', vendorId: 'v1', vendorName: 'V1', department: 'Hostel', costCenter: 'CC-HOSTEL', budgetId: 'bud-hostel', items: [], subtotal: 80000, taxAmount: 0, totalAmount: 80000, issueDate: '2026-06-01', expectedDeliveryDate: '2026-06-15', status: 'ISSUED', approvedBy: 'Principal' },
  ],
  [
    { id: 'eb-1', tenantId: 't-rc', billNumber: 'EXP-01', title: 'Billed PO-1', category: 'HOSTEL_MAINTENANCE', department: 'Hostel', costCenter: 'CC-HOSTEL', vendorName: 'V1', sourceModule: 'PROCUREMENT', poId: 'po-1', vendorInvoiceNo: 'VI-1', billDate: '2026-05-12', dueDate: '2026-06-12', grossAmount: 120000, taxAmount: 0, tdsAmount: 0, netPayable: 120000, paidAmount: 120000, balanceAmount: 0, budgetId: 'bud-hostel', attachmentNames: [], description: '', submittedBy: 'Warden', status: 'PAID', paymentHistory: [], glExpenseAccountId: 'gl-exp' },
    { id: 'eb-2', tenantId: 't-rc', billNumber: 'EXP-02', title: 'Direct Electrical Repair', category: 'REPAIRS', department: 'Hostel', costCenter: 'CC-HOSTEL', vendorName: 'V2', sourceModule: 'HOSTEL_COMPLAINT', vendorInvoiceNo: 'VI-2', billDate: '2026-06-15', dueDate: '2026-06-30', grossAmount: 50000, taxAmount: 0, tdsAmount: 0, netPayable: 50000, paidAmount: 0, balanceAmount: 50000, budgetId: 'bud-hostel', attachmentNames: [], description: '', submittedBy: 'Warden', status: 'APPROVED', paymentHistory: [], glExpenseAccountId: 'gl-exp' },
  ]
);
assert.equal(budgetRes.actualExpenditure, 170000);
assert.equal(budgetRes.committedAmount, 80000, 'PO-1 must not be double-counted after billing');
assert.equal(budgetRes.availableBalance, 250000);
assert.equal(budgetRes.utilizationPct, 50);
console.log('✓ 6. Budget utilization & anti-double-counting passed');

// 7. Ageing, Payroll & Bank UTR Reconciliation
const recAge = computeReceivablesAgeing(sampleInvoices, '2026-07-05');
assert.equal(recAge.days16To30, 18500);
assert.equal(recAge.current, 30000);
assert.equal(recAge.total, 48500);

const payAge = computePayablesAgeing(
  [
    { id: 'eb-open', tenantId: 't-rc', billNumber: 'EXP-99', title: 'Vendor Inv', category: 'MESS_FOOD_SUPPLIES', department: 'Mess', costCenter: 'CC-MESS', vendorName: 'GrainCo', sourceModule: 'MANUAL', vendorInvoiceNo: 'G-1', billDate: '2026-05-01', dueDate: '2026-06-01', grossAmount: 45000, taxAmount: 0, tdsAmount: 0, netPayable: 45000, paidAmount: 0, balanceAmount: 45000, attachmentNames: [], description: '', submittedBy: 'Mess Mgr', status: 'APPROVED', paymentHistory: [], glExpenseAccountId: 'gl-exp' },
  ],
  '2026-07-10'
);
assert.equal(payAge.days31To60, 45000);

const payLine = calculatePayrollLine({
  structure: {
    id: 'sal-1',
    tenantId: 't-rc',
    employeeId: 'emp-1',
    employeeName: 'Dr. Priya Nair',
    employeeType: 'FACULTY',
    department: 'Physics',
    designation: 'Senior Professor',
    basicPay: 60000,
    hra: 15000,
    da: 10000,
    teachingAllowance: 5000,
    hostelDutyAllowance: 0,
    nightDutyAllowance: 0,
    transportAllowance: 2000,
    otherEarnings: 0,
    epfEmployeePct: 12,
    esiEmployeePct: 0,
    professionalTax: 200,
    tdsMonthly: 4000,
  },
  workingDays: 30,
  lopDays: 0,
  substitutePeriodsCount: 4,
  substituteRatePerPeriod: 500,
  advanceRecovery: 2000,
  payslipNo: 'PS-2026-001',
});
assert.equal(payLine.grossEarnings, 94000); // 92000 + 2000 sub bonus
assert.equal(payLine.epfDeduction, 7200); // 12% of 60000
assert.equal(payLine.totalDeductions, 13400); // 7200 + 200 + 4000 + 2000
assert.equal(payLine.netPay, 80600);

const reconLines = autoMatchBankStatement(
  [
    { id: 'bs-1', bankAccountId: 'ba-1', txnDate: '2026-06-10', valueDate: '2026-06-10', narration: 'UPI/CR/UTR889911/Aarav', utrOrRef: 'UTR889911', debit: 0, credit: 25000, balanceAfter: 525000, matchStatus: 'UNMATCHED', confidenceScore: 0 },
    { id: 'bs-2', bankAccountId: 'ba-1', txnDate: '2026-06-11', valueDate: '2026-06-11', narration: 'NEFT UNKNOWN REMITTER', utrOrRef: 'NEFT000', debit: 0, credit: 18500, balanceAfter: 543500, matchStatus: 'UNMATCHED', confidenceScore: 0 },
    { id: 'bs-3', bankAccountId: 'ba-1', txnDate: '2026-06-12', valueDate: '2026-06-12', narration: 'SMS ALERT CHARGES Q1', utrOrRef: 'CHG01', debit: 295, credit: 0, balanceAfter: 543205, matchStatus: 'UNMATCHED', confidenceScore: 0 },
  ],
  [
    {
      id: 'pay-1',
      tenantId: 't-rc',
      receiptNo: 'RCP-2026-0001',
      idempotencyKey: 'idem-1',
      studentId: 'stu-1',
      studentName: 'Aarav Sharma',
      rollNo: 'SCI-24-001',
      amount: 25000,
      currency: 'INR',
      mode: 'UPI',
      referenceNo: 'UTR889911',
      allocations: [],
      unallocatedAdvance: 0,
      collectedBy: 'Cashier',
      collectedAt: '2026-06-10T10:00:00Z',
      status: 'SUCCESSFUL',
      verificationToken: 'VRF-TEST',
      printCount: 1,
    },
  ],
  []
);
assert.equal(reconLines[0].matchStatus, 'AUTO_MATCHED');
assert.equal(reconLines[0].confidenceScore, 99);
assert.equal(reconLines[1].matchStatus, 'UNIDENTIFIED_SUSPENSE');
assert.equal(reconLines[2].matchStatus, 'BANK_CHARGE');
console.log('✓ 7. Ageing, faculty substitute/LOP payroll & bank UTR auto-reconciliation passed');

// 8. QR Verification Token, Tally Prime XML & Read-Only NL Query
const tok1 = generateReceiptVerificationToken('t-rc', 'RCP-2026-0001', 25000, 'stu-1');
const tok2 = generateReceiptVerificationToken('t-rc', 'RCP-2026-0001', 25000, 'stu-1');
const tokTampered = generateReceiptVerificationToken('t-rc', 'RCP-2026-0001', 2500, 'stu-1');
assert.equal(tok1, tok2);
assert.notEqual(tok1, tokTampered);

const xml = generateTallyPrimeXml({
  companyName: 'Nalanda Residential College',
  currency: 'INR',
  journals: [j2.entry],
});
assert.ok(xml.includes('<SVCURRENTCURRENCY>INR</SVCURRENTCURRENCY>'));
assert.ok(xml.includes('<VOUCHER VCHTYPE="Receipt" ACTION="Create">'));
assert.ok(xml.includes('SBI Escrow Bank'));

const nlRes = answerFinanceNaturalLanguageQuery({
  query: 'Show payments above 20000',
  currency: 'INR',
  accounts: [],
  payments: [
    {
      id: 'pay-1',
      tenantId: 't-rc',
      receiptNo: 'RCP-2026-0001',
      idempotencyKey: 'idem-1',
      studentId: 'stu-1',
      studentName: 'Aarav Sharma',
      rollNo: 'SCI-24-001',
      amount: 25000,
      currency: 'INR',
      mode: 'UPI',
      referenceNo: 'UTR889911',
      allocations: [],
      unallocatedAdvance: 0,
      collectedBy: 'Cashier',
      collectedAt: '2026-06-10T10:00:00Z',
      status: 'SUCCESSFUL',
      verificationToken: tok1,
      printCount: 1,
    },
  ],
  expenseBills: [],
  vendors: [],
  budgets: [],
  purchaseOrders: [],
});
assert.ok(nlRes.answer.includes('1 successful student receipts'));
assert.equal(nlRes.matchedRecords.length, 1);
console.log('✓ 8. QR verification token, Tally Prime XML & read-only NL assistant passed');

console.log('\nALL 8 INSTITUTIONAL FINANCE ENGINE VERIFICATION SUITES PASSED SUCCESSFULLY.');
