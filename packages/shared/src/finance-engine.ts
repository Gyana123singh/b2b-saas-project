import {
  CurrencyCode,
  fromMinorUnits,
  IAccountingPeriod,
  IAccountRegisterEntry,
  IBankStatementLine,
  IBudgetAllocation,
  ICashFlowStatement,
  ICashierShift,
  IChartOfAccount,
  IDepositLedgerEntry,
  IExpenseBill,
  IFeeInvoice,
  IFinancialYear,
  IFixedAssetItem,
  IGrantOrDonation,
  IInstallmentRule,
  IInventoryItem,
  IJournalEntry,
  IJournalLine,
  ILateFineRule,
  IMessDiningLog,
  INoDuesClearanceItem,
  IPaymentAllocation,
  IPaymentTransaction,
  IPayrollLineItem,
  IPurchaseOrder,
  IReceivableAnalyticsSummary,
  IReceivableSegmentBreakdown,
  ISalaryStructure,
  IStatutoryTaxSummary,
  IFinancialIntelligenceSummary,
  IStudentFeeAccount,
  ITransportRouteLedger,
  roundMoney,
  toMinorUnits,
  VoucherType,
} from './finance';

// ============================================================================
// BusinessOS — Deterministic Institutional Accounting & Finance Engine
// Uses integer minor-unit (paise/cents) arithmetic for zero float drift.
// ============================================================================

export function validateInstallmentSchedule(
  totalAmount: number,
  installments: IInstallmentRule[]
): { valid: boolean; computedSum: number; expectedSum: number; error?: string } {
  const expectedMinor = toMinorUnits(totalAmount);
  if (installments.length === 0) {
    return { valid: true, computedSum: totalAmount, expectedSum: totalAmount };
  }
  const hasMixed =
    installments.some((i) => i.mode === 'PERCENT') && installments.some((i) => i.mode === 'FIXED');
  if (hasMixed) {
    return {
      valid: false,
      computedSum: 0,
      expectedSum: totalAmount,
      error: 'Installments must use either all PERCENT or all FIXED mode for consistency.',
    };
  }
  if (installments[0].mode === 'PERCENT') {
    const pctSum = roundMoney(installments.reduce((acc, i) => acc + i.value, 0));
    if (Math.abs(pctSum - 100) > 0.05) {
      return {
        valid: false,
        computedSum: pctSum,
        expectedSum: 100,
        error: `Installment percentages must equal 100% (currently ${pctSum}%).`,
      };
    }
    return { valid: true, computedSum: totalAmount, expectedSum: totalAmount };
  }
  const fixedMinor = installments.reduce((acc, i) => acc + toMinorUnits(i.value), 0);
  if (fixedMinor !== expectedMinor) {
    return {
      valid: false,
      computedSum: fromMinorUnits(fixedMinor),
      expectedSum: totalAmount,
      error: `Fixed installment total (${fromMinorUnits(fixedMinor)}) must equal plan total (${totalAmount}).`,
    };
  }
  return { valid: true, computedSum: totalAmount, expectedSum: totalAmount };
}

export function allocatePaymentAcrossInvoices(params: {
  amount: number;
  invoices: IFeeInvoice[];
  manualAllocations?: { invoiceId: string; feeHeadId: string; amountApplied: number }[];
}): {
  ok: boolean;
  error?: string;
  allocations: IPaymentAllocation[];
  allocatedAmount: number;
  unallocatedAdvance: number;
} {
  const paymentMinor = toMinorUnits(params.amount);
  if (paymentMinor <= 0) {
    return { ok: false, error: 'Payment amount must be positive.', allocations: [], allocatedAmount: 0, unallocatedAdvance: 0 };
  }

  const allocations: IPaymentAllocation[] = [];
  let remainingMinor = paymentMinor;

  if (params.manualAllocations && params.manualAllocations.length > 0) {
    const manualSumMinor = params.manualAllocations.reduce((s, a) => s + toMinorUnits(a.amountApplied), 0);
    if (manualSumMinor > paymentMinor) {
      return {
        ok: false,
        error: 'Manual head-wise allocations exceed payment amount.',
        allocations: [],
        allocatedAmount: 0,
        unallocatedAdvance: 0,
      };
    }
    for (const reqAlloc of params.manualAllocations) {
      const inv = params.invoices.find((i) => i.id === reqAlloc.invoiceId && i.status !== 'CANCELLED');
      const line = inv?.lineItems.find((li) => li.feeHeadId === reqAlloc.feeHeadId);
      if (!inv || !line) {
        return {
          ok: false,
          error: `Invalid invoice or fee head allocation (${reqAlloc.invoiceId} / ${reqAlloc.feeHeadId}).`,
          allocations: [],
          allocatedAmount: 0,
          unallocatedAdvance: 0,
        };
      }
      const applyMinor = Math.min(toMinorUnits(reqAlloc.amountApplied), toMinorUnits(line.balanceAmount));
      if (applyMinor > 0) {
        allocations.push({
          invoiceId: inv.id,
          invoiceNo: inv.invoiceNo,
          feeHeadId: line.feeHeadId,
          feeHeadName: line.feeHeadName,
          amountApplied: fromMinorUnits(applyMinor),
        });
        remainingMinor -= applyMinor;
      }
    }
    const allocatedMinor = paymentMinor - remainingMinor;
    return {
      ok: true,
      allocations,
      allocatedAmount: fromMinorUnits(allocatedMinor),
      unallocatedAdvance: fromMinorUnits(remainingMinor),
    };
  }

  // Automatic FIFO Allocation (Oldest Due Date First -> Fines First)
  const openInvoices = [...params.invoices]
    .filter((i) => i.status !== 'CANCELLED' && toMinorUnits(i.balanceAmount) > 0)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  for (const inv of openInvoices) {
    if (remainingMinor <= 0) break;
    const sortedLines = [...inv.lineItems].sort((a, b) => {
      if (a.category === 'FINE' && b.category !== 'FINE') return -1;
      if (b.category === 'FINE' && a.category !== 'FINE') return 1;
      return 0;
    });
    for (const line of sortedLines) {
      if (remainingMinor <= 0) break;
      const lineBalMinor = toMinorUnits(line.balanceAmount);
      if (lineBalMinor <= 0) continue;
      const takeMinor = Math.min(remainingMinor, lineBalMinor);
      allocations.push({
        invoiceId: inv.id,
        invoiceNo: inv.invoiceNo,
        feeHeadId: line.feeHeadId,
        feeHeadName: line.feeHeadName,
        amountApplied: fromMinorUnits(takeMinor),
      });
      remainingMinor -= takeMinor;
    }
  }

  const allocatedMinor = paymentMinor - remainingMinor;
  return {
    ok: true,
    allocations,
    allocatedAmount: fromMinorUnits(allocatedMinor),
    unallocatedAdvance: fromMinorUnits(remainingMinor),
  };
}

// ============================================================================
// DOUBLE-ENTRY JOURNAL VALIDATION & EVENT BUILDERS
// ============================================================================

export function validateBalancedJournal(lines: IJournalLine[]): {
  valid: boolean;
  totalDebit: number;
  totalCredit: number;
  error?: string;
} {
  if (!lines || lines.length < 2) {
    return { valid: false, totalDebit: 0, totalCredit: 0, error: 'Journal requires at least 2 lines.' };
  }
  let debitMinor = 0;
  let creditMinor = 0;
  for (const l of lines) {
    const d = toMinorUnits(l.debit);
    const c = toMinorUnits(l.credit);
    if (d < 0 || c < 0) {
      return { valid: false, totalDebit: 0, totalCredit: 0, error: 'Negative debit/credit values are not permitted.' };
    }
    if (d === 0 && c === 0) {
      return { valid: false, totalDebit: 0, totalCredit: 0, error: `Zero-value line on account ${l.glAccountCode}.` };
    }
    if (d > 0 && c > 0) {
      return { valid: false, totalDebit: 0, totalCredit: 0, error: `Account ${l.glAccountCode} cannot have both debit and credit on same line.` };
    }
    debitMinor += d;
    creditMinor += c;
  }
  if (debitMinor === 0 || debitMinor !== creditMinor) {
    return {
      valid: false,
      totalDebit: fromMinorUnits(debitMinor),
      totalCredit: fromMinorUnits(creditMinor),
      error: `Unbalanced journal: Debit (${fromMinorUnits(debitMinor)}) != Credit (${fromMinorUnits(creditMinor)}).`,
    };
  }
  return {
    valid: true,
    totalDebit: fromMinorUnits(debitMinor),
    totalCredit: fromMinorUnits(creditMinor),
  };
}

export function buildBalancedJournalEntry(params: {
  id: string;
  tenantId: string;
  voucherNo: string;
  voucherType: VoucherType;
  entryDate: string;
  sourceModule: IJournalEntry['sourceModule'];
  sourceDocId: string;
  narration: string;
  lines: IJournalLine[];
  postedBy: string;
  reversalOfEntryId?: string;
}): { ok: boolean; entry?: IJournalEntry; error?: string } {
  const check = validateBalancedJournal(params.lines);
  if (!check.valid) {
    return { ok: false, error: check.error };
  }
  return {
    ok: true,
    entry: {
      id: params.id,
      tenantId: params.tenantId,
      voucherNo: params.voucherNo,
      voucherType: params.voucherType,
      entryDate: params.entryDate,
      fiscalPeriod: params.entryDate.slice(0, 7),
      sourceModule: params.sourceModule,
      sourceDocId: params.sourceDocId,
      narration: params.narration,
      lines: params.lines.map((l) => ({
        ...l,
        debit: roundMoney(l.debit),
        credit: roundMoney(l.credit),
      })),
      totalDebit: check.totalDebit,
      totalCredit: check.totalCredit,
      postedBy: params.postedBy,
      postedAt: new Date().toISOString(),
      reversalOfEntryId: params.reversalOfEntryId,
      locked: false,
    },
  };
}

export function computeTrialBalance(
  accounts: IChartOfAccount[],
  journals: IJournalEntry[]
): {
  rows: {
    accountId: string;
    code: string;
    name: string;
    type: IChartOfAccount['type'];
    openingDebit: number;
    openingCredit: number;
    periodDebit: number;
    periodCredit: number;
    closingDebit: number;
    closingCredit: number;
  }[];
  totalDebit: number;
  totalCredit: number;
  isBalanced: boolean;
} {
  const totalsById: Record<string, { debitMinor: number; creditMinor: number }> = {};
  const totalsByCode: Record<string, { debitMinor: number; creditMinor: number }> = {};
  for (const j of journals) {
    if (j.approvalStatus === 'DRAFT') continue;
    for (const l of j.lines) {
      if (l.glAccountId) {
        if (!totalsById[l.glAccountId]) totalsById[l.glAccountId] = { debitMinor: 0, creditMinor: 0 };
        totalsById[l.glAccountId].debitMinor += toMinorUnits(l.debit);
        totalsById[l.glAccountId].creditMinor += toMinorUnits(l.credit);
      }
      if (l.glAccountCode) {
        if (!totalsByCode[l.glAccountCode]) totalsByCode[l.glAccountCode] = { debitMinor: 0, creditMinor: 0 };
        totalsByCode[l.glAccountCode].debitMinor += toMinorUnits(l.debit);
        totalsByCode[l.glAccountCode].creditMinor += toMinorUnits(l.credit);
      }
    }
  }

  let totalClosingDebitMinor = 0;
  let totalClosingCreditMinor = 0;

  const rows = accounts.map((acct) => {
    const isDebitNormal = acct.type === 'ASSET' || acct.type === 'EXPENSE';
    const openMinor = toMinorUnits(acct.openingBalance);
    const openingDebitMinor = isDebitNormal && openMinor > 0 ? openMinor : 0;
    const openingCreditMinor = !isDebitNormal && openMinor > 0 ? openMinor : 0;

    const activity = totalsById[acct.id] || totalsByCode[acct.code] || { debitMinor: 0, creditMinor: 0 };
    const netMinor = openingDebitMinor + activity.debitMinor - (openingCreditMinor + activity.creditMinor);

    const closingDebitMinor = netMinor > 0 ? netMinor : 0;
    const closingCreditMinor = netMinor < 0 ? Math.abs(netMinor) : 0;
    totalClosingDebitMinor += closingDebitMinor;
    totalClosingCreditMinor += closingCreditMinor;

    return {
      accountId: acct.id,
      code: acct.code,
      name: acct.name,
      type: acct.type,
      openingDebit: fromMinorUnits(openingDebitMinor),
      openingCredit: fromMinorUnits(openingCreditMinor),
      periodDebit: fromMinorUnits(activity.debitMinor),
      periodCredit: fromMinorUnits(activity.creditMinor),
      closingDebit: fromMinorUnits(closingDebitMinor),
      closingCredit: fromMinorUnits(closingCreditMinor),
    };
  });

  return {
    rows,
    totalDebit: fromMinorUnits(totalClosingDebitMinor),
    totalCredit: fromMinorUnits(totalClosingCreditMinor),
    isBalanced: totalClosingDebitMinor === totalClosingCreditMinor,
  };
}

export function computeFinancialStatements(accounts: IChartOfAccount[], journals: IJournalEntry[]) {
  const tb = computeTrialBalance(accounts, journals);
  let totalIncomeMinor = 0;
  let totalExpenseMinor = 0;
  let totalAssetsMinor = 0;
  let totalLiabilitiesMinor = 0;
  let totalEquityMinor = 0;

  const incomeLines: { code: string; name: string; amount: number }[] = [];
  const expenseLines: { code: string; name: string; amount: number }[] = [];
  const assetLines: { code: string; name: string; amount: number }[] = [];
  const liabilityLines: { code: string; name: string; amount: number }[] = [];
  const equityLines: { code: string; name: string; amount: number }[] = [];

  for (const r of tb.rows) {
    const netCreditMinor = toMinorUnits(r.closingCredit) - toMinorUnits(r.closingDebit);
    const netDebitMinor = toMinorUnits(r.closingDebit) - toMinorUnits(r.closingCredit);

    if (r.type === 'INCOME') {
      totalIncomeMinor += netCreditMinor;
      incomeLines.push({ code: r.code, name: r.name, amount: fromMinorUnits(netCreditMinor) });
    } else if (r.type === 'EXPENSE') {
      totalExpenseMinor += netDebitMinor;
      expenseLines.push({ code: r.code, name: r.name, amount: fromMinorUnits(netDebitMinor) });
    } else if (r.type === 'ASSET') {
      totalAssetsMinor += netDebitMinor;
      assetLines.push({ code: r.code, name: r.name, amount: fromMinorUnits(netDebitMinor) });
    } else if (r.type === 'LIABILITY') {
      totalLiabilitiesMinor += netCreditMinor;
      liabilityLines.push({ code: r.code, name: r.name, amount: fromMinorUnits(netCreditMinor) });
    } else if (r.type === 'EQUITY') {
      totalEquityMinor += netCreditMinor;
      equityLines.push({ code: r.code, name: r.name, amount: fromMinorUnits(netCreditMinor) });
    }
  }

  const netSurplusMinor = totalIncomeMinor - totalExpenseMinor;

  const cashFlow = computeCashFlowStatement(accounts, journals);

  return {
    trialBalance: tb,
    incomeAndExpenditure: {
      incomeLines,
      expenseLines,
      totalIncome: fromMinorUnits(totalIncomeMinor),
      totalExpense: fromMinorUnits(totalExpenseMinor),
      netSurplus: fromMinorUnits(netSurplusMinor),
    },
    balanceSheet: {
      assetLines,
      liabilityLines,
      equityLines: [...equityLines, { code: '3999', name: 'Current Period Surplus / (Deficit)', amount: fromMinorUnits(netSurplusMinor) }],
      totalAssets: fromMinorUnits(totalAssetsMinor),
      totalLiabilitiesAndEquity: fromMinorUnits(totalLiabilitiesMinor + totalEquityMinor + netSurplusMinor),
      isBalanced: totalAssetsMinor === totalLiabilitiesMinor + totalEquityMinor + netSurplusMinor,
    },
    cashFlow,
  };
}

export function computeCashFlowStatement(
  accounts: IChartOfAccount[],
  journals: IJournalEntry[]
): ICashFlowStatement {
  const cashBankCodes = new Set(
    accounts
      .filter((a) => /cash|bank/i.test(a.groupName) || a.code === '1001' || a.code === '1002' || a.code === '1003')
      .map((a) => a.code)
  );
  const cashBankIds = new Set(
    accounts
      .filter((a) => cashBankCodes.has(a.code))
      .map((a) => a.id)
  );

  const openingCashBankMinor = accounts
    .filter((a) => cashBankCodes.has(a.code))
    .reduce((sum, a) => sum + toMinorUnits(a.openingBalance), 0);

  let operatingInflowsMinor = 0;
  let operatingOutflowsMinor = 0;
  let investingNetMinor = 0;
  let financingNetMinor = 0;

  for (const j of journals) {
    if (j.approvalStatus === 'DRAFT') continue;
    for (const l of j.lines) {
      const isCashLine = cashBankIds.has(l.glAccountId) || cashBankCodes.has(l.glAccountCode);
      if (isCashLine) continue;

      const pairedCashLine = j.lines.some(
        (other) => cashBankIds.has(other.glAccountId) || cashBankCodes.has(other.glAccountCode)
      );
      if (!pairedCashLine) continue;

      const acct = accounts.find((a) => a.id === l.glAccountId || a.code === l.glAccountCode);
      const grp = (acct?.groupName || '').toLowerCase();
      const debitMinor = toMinorUnits(l.debit);
      const creditMinor = toMinorUnits(l.credit);

      if (grp.includes('fixed asset') || grp.includes('equipment') || grp.includes('building') || grp.includes('land') || grp.includes('vehicle')) {
        investingNetMinor += creditMinor - debitMinor;
      } else if (grp.includes('loan') || grp.includes('equity') || grp.includes('corpus') || grp.includes('deposit')) {
        financingNetMinor += creditMinor - debitMinor;
      } else {
        operatingInflowsMinor += creditMinor;
        operatingOutflowsMinor += debitMinor;
      }
    }
  }

  const netOperatingMinor = operatingInflowsMinor - operatingOutflowsMinor;
  const netChangeMinor = netOperatingMinor + investingNetMinor + financingNetMinor;

  return {
    operatingInflows: fromMinorUnits(operatingInflowsMinor),
    operatingOutflows: fromMinorUnits(operatingOutflowsMinor),
    netOperatingCash: fromMinorUnits(netOperatingMinor),
    investingNetCash: fromMinorUnits(investingNetMinor),
    financingNetCash: fromMinorUnits(financingNetMinor),
    openingCashAndBank: fromMinorUnits(openingCashBankMinor),
    netCashChange: fromMinorUnits(netChangeMinor),
    closingCashAndBank: fromMinorUnits(openingCashBankMinor + netChangeMinor),
    lines: [
      { section: 'OPERATING', label: 'Fee & Institutional Receipts', amount: fromMinorUnits(operatingInflowsMinor) },
      { section: 'OPERATING', label: 'Operating, Payroll & Vendor Outflows', amount: -fromMinorUnits(operatingOutflowsMinor) },
      { section: 'INVESTING', label: 'Fixed Assets & Capital Expenditure', amount: fromMinorUnits(investingNetMinor) },
      { section: 'FINANCING', label: 'Deposits, Loans & Capital/Corpus Funds', amount: fromMinorUnits(financingNetMinor) },
    ],
  };
}

export function buildAccountLedgerRegister(params: {
  account: IChartOfAccount;
  journals: IJournalEntry[];
  fromDate?: string;
  toDate?: string;
}): {
  openingBalance: number;
  closingBalance: number;
  totalDebit: number;
  totalCredit: number;
  entries: IAccountRegisterEntry[];
} {
  const { account, journals, fromDate, toDate } = params;
  const isDebitNormal = account.type === 'ASSET' || account.type === 'EXPENSE';
  let runningMinor = isDebitNormal ? toMinorUnits(account.openingBalance) : -toMinorUnits(account.openingBalance);
  let totalDebitMinor = 0;
  let totalCreditMinor = 0;

  const sorted = [...journals]
    .filter((j) => j.approvalStatus !== 'DRAFT')
    .sort((a, b) => a.entryDate.localeCompare(b.entryDate) || a.voucherNo.localeCompare(b.voucherNo));

  const entries: IAccountRegisterEntry[] = [];
  let effectiveOpeningMinor = runningMinor;

  for (const j of sorted) {
    const matchedLines = j.lines.filter(
      (l) => l.glAccountId === account.id || l.glAccountCode === account.code
    );
    if (matchedLines.length === 0) continue;

    for (const line of matchedLines) {
      const dMinor = toMinorUnits(line.debit);
      const cMinor = toMinorUnits(line.credit);
      runningMinor += dMinor - cMinor;

      if (fromDate && j.entryDate < fromDate) {
        effectiveOpeningMinor = runningMinor;
        continue;
      }
      if (toDate && j.entryDate > toDate) continue;

      totalDebitMinor += dMinor;
      totalCreditMinor += cMinor;
      const contra = j.lines
        .filter((other) => other.glAccountCode !== line.glAccountCode)
        .map((other) => other.glAccountName)
        .join(', ');

      entries.push({
        journalId: j.id,
        date: j.entryDate,
        voucherNo: j.voucherNo,
        voucherType: j.voucherType,
        particulars: j.narration,
        contraAccounts: contra || account.name,
        sourceModule: j.sourceModule,
        debit: fromMinorUnits(dMinor),
        credit: fromMinorUnits(cMinor),
        runningBalance: fromMinorUnits(Math.abs(runningMinor)),
        reversedByEntryId: j.reversedByEntryId,
        reversalOfEntryId: j.reversalOfEntryId,
      });
    }
  }

  return {
    openingBalance: fromMinorUnits(Math.abs(effectiveOpeningMinor)),
    closingBalance: fromMinorUnits(Math.abs(runningMinor)),
    totalDebit: fromMinorUnits(totalDebitMinor),
    totalCredit: fromMinorUnits(totalCreditMinor),
    entries,
  };
}

export function seedDefaultIndianInstitutionCoA(
  tenantId: string,
  institutionScope: 'ALL' | 'EDUCATION' | 'RESIDENTIAL_COLLEGE' = 'ALL'
): Omit<IChartOfAccount, 'id'>[] {
  const base: Omit<IChartOfAccount, 'id' | 'tenantId'>[] = [
    // ASSETS
    { code: '1001', name: 'Cash in Hand', type: 'ASSET', groupName: 'Cash & Cash Equivalents', normalBalance: 'DEBIT', systemManaged: true, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '1002', name: 'Institutional Bank Account (Main)', type: 'ASSET', groupName: 'Bank Accounts', normalBalance: 'DEBIT', systemManaged: true, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '1003', name: 'Savings / Escrow Bank Account', type: 'ASSET', groupName: 'Bank Accounts', normalBalance: 'DEBIT', systemManaged: true, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '1100', name: 'Student Fee Receivables', type: 'ASSET', groupName: 'Current Assets', normalBalance: 'DEBIT', systemManaged: true, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '1110', name: 'Other Receivables', type: 'ASSET', groupName: 'Current Assets', normalBalance: 'DEBIT', systemManaged: false, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '1120', name: 'Vendor Advances', type: 'ASSET', groupName: 'Advances', normalBalance: 'DEBIT', systemManaged: true, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '1130', name: 'Staff Advances & Loans Receivable', type: 'ASSET', groupName: 'Advances', normalBalance: 'DEBIT', systemManaged: true, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '1200', name: 'Stores & Inventory Stock', type: 'ASSET', groupName: 'Inventory', normalBalance: 'DEBIT', systemManaged: true, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '1501', name: 'Furniture & Fixtures', type: 'ASSET', groupName: 'Fixed Assets', normalBalance: 'DEBIT', systemManaged: false, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '1502', name: 'Computers & IT Infrastructure', type: 'ASSET', groupName: 'Fixed Assets', normalBalance: 'DEBIT', systemManaged: false, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '1503', name: 'Laboratory Equipment', type: 'ASSET', groupName: 'Fixed Assets', normalBalance: 'DEBIT', systemManaged: false, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '1504', name: 'Library Books & Periodicals', type: 'ASSET', groupName: 'Fixed Assets', normalBalance: 'DEBIT', systemManaged: false, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '1505', name: 'Campus Buildings & Structures', type: 'ASSET', groupName: 'Fixed Assets', normalBalance: 'DEBIT', systemManaged: false, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '1506', name: 'Campus Land', type: 'ASSET', groupName: 'Fixed Assets', normalBalance: 'DEBIT', systemManaged: false, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '1507', name: 'Transport Vehicles & Buses', type: 'ASSET', groupName: 'Fixed Assets', normalBalance: 'DEBIT', systemManaged: false, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '1590', name: 'Accumulated Depreciation', type: 'ASSET', groupName: 'Fixed Assets', normalBalance: 'CREDIT', systemManaged: true, openingBalance: 0, active: true, institutionScope: 'ALL' },
    // LIABILITIES
    { code: '2001', name: 'Student Refund Payable', type: 'LIABILITY', groupName: 'Current Liabilities', normalBalance: 'CREDIT', systemManaged: true, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '2010', name: 'Security Deposits Payable', type: 'LIABILITY', groupName: 'Refundable Deposits', normalBalance: 'CREDIT', systemManaged: true, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '2011', name: 'Hostel Caution Deposits', type: 'LIABILITY', groupName: 'Refundable Deposits', normalBalance: 'CREDIT', systemManaged: true, openingBalance: 0, active: true, institutionScope: 'RESIDENTIAL_COLLEGE' },
    { code: '2100', name: 'Vendor & Sundry Payables', type: 'LIABILITY', groupName: 'Current Liabilities', normalBalance: 'CREDIT', systemManaged: true, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '2200', name: 'Salary Payable', type: 'LIABILITY', groupName: 'Payroll Liabilities', normalBalance: 'CREDIT', systemManaged: true, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '2210', name: 'Statutory Deductions Payable (EPF/ESI/PT/TDS)', type: 'LIABILITY', groupName: 'Statutory Liabilities', normalBalance: 'CREDIT', systemManaged: true, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '2300', name: 'Institutional Loans Payable', type: 'LIABILITY', groupName: 'Loans & Borrowings', normalBalance: 'CREDIT', systemManaged: false, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '2400', name: 'Conditional Grants Unutilized Liability', type: 'LIABILITY', groupName: 'Restricted Grants', normalBalance: 'CREDIT', systemManaged: true, openingBalance: 0, active: true, institutionScope: 'ALL' },
    // EQUITY & FUNDS
    { code: '3001', name: 'Institutional Corpus & General Fund', type: 'EQUITY', groupName: 'Corpus & General Funds', normalBalance: 'CREDIT', systemManaged: true, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '3010', name: 'Restricted Endowment Fund', type: 'EQUITY', groupName: 'Restricted Funds', normalBalance: 'CREDIT', systemManaged: true, openingBalance: 0, active: true, institutionScope: 'ALL' },
    // INCOME
    { code: '4001', name: 'Admission Fees', type: 'INCOME', groupName: 'Student Fee Income', normalBalance: 'CREDIT', systemManaged: true, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '4002', name: 'Registration Fees', type: 'INCOME', groupName: 'Student Fee Income', normalBalance: 'CREDIT', systemManaged: true, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '4003', name: 'Tuition Fees', type: 'INCOME', groupName: 'Student Fee Income', normalBalance: 'CREDIT', systemManaged: true, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '4004', name: 'Examination Fees', type: 'INCOME', groupName: 'Student Fee Income', normalBalance: 'CREDIT', systemManaged: true, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '4005', name: 'Development Fees', type: 'INCOME', groupName: 'Student Fee Income', normalBalance: 'CREDIT', systemManaged: false, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '4006', name: 'Library & Laboratory Fees', type: 'INCOME', groupName: 'Student Fee Income', normalBalance: 'CREDIT', systemManaged: false, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '4007', name: 'Sports & Activity Fees', type: 'INCOME', groupName: 'Student Fee Income', normalBalance: 'CREDIT', systemManaged: false, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '4010', name: 'Hostel Accommodation Fees', type: 'INCOME', groupName: 'Residential Income', normalBalance: 'CREDIT', systemManaged: true, openingBalance: 0, active: true, institutionScope: 'RESIDENTIAL_COLLEGE' },
    { code: '4011', name: 'Mess & Dining Fees', type: 'INCOME', groupName: 'Residential Income', normalBalance: 'CREDIT', systemManaged: true, openingBalance: 0, active: true, institutionScope: 'RESIDENTIAL_COLLEGE' },
    { code: '4012', name: 'Transport Route Fees', type: 'INCOME', groupName: 'Transport Income', normalBalance: 'CREDIT', systemManaged: true, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '4090', name: 'Other Student & Misc Fees', type: 'INCOME', groupName: 'Student Fee Income', normalBalance: 'CREDIT', systemManaged: false, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '4101', name: 'Interest Income', type: 'INCOME', groupName: 'Other Institutional Income', normalBalance: 'CREDIT', systemManaged: false, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '4102', name: 'Donations & Sponsorships', type: 'INCOME', groupName: 'Donations & Grants', normalBalance: 'CREDIT', systemManaged: false, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '4103', name: 'Government & Research Grants Recognized', type: 'INCOME', groupName: 'Donations & Grants', normalBalance: 'CREDIT', systemManaged: false, openingBalance: 0, active: true, institutionScope: 'ALL' },
    // EXPENSES
    { code: '5001', name: 'Faculty & Teaching Salary', type: 'EXPENSE', groupName: 'Payroll Expenses', normalBalance: 'DEBIT', systemManaged: true, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '5002', name: 'Non-Teaching & Support Staff Salary', type: 'EXPENSE', groupName: 'Payroll Expenses', normalBalance: 'DEBIT', systemManaged: true, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '5010', name: 'Scholarship & Fee Concession Expense', type: 'EXPENSE', groupName: 'Concessions & Waivers', normalBalance: 'DEBIT', systemManaged: true, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '5101', name: 'Electricity, Water & Utilities', type: 'EXPENSE', groupName: 'Utilities & Infrastructure', normalBalance: 'DEBIT', systemManaged: false, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '5102', name: 'Internet & Telecommunications', type: 'EXPENSE', groupName: 'Utilities & Infrastructure', normalBalance: 'DEBIT', systemManaged: false, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '5103', name: 'Repairs & Building Maintenance', type: 'EXPENSE', groupName: 'Utilities & Infrastructure', normalBalance: 'DEBIT', systemManaged: false, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '5201', name: 'Hostel Operating Expenses', type: 'EXPENSE', groupName: 'Residential Expenses', normalBalance: 'DEBIT', systemManaged: false, openingBalance: 0, active: true, institutionScope: 'RESIDENTIAL_COLLEGE' },
    { code: '5202', name: 'Mess Groceries & Dining Expenses', type: 'EXPENSE', groupName: 'Residential Expenses', normalBalance: 'DEBIT', systemManaged: false, openingBalance: 0, active: true, institutionScope: 'RESIDENTIAL_COLLEGE' },
    { code: '5203', name: 'Transport Fuel & Vehicle Maintenance', type: 'EXPENSE', groupName: 'Transport Expenses', normalBalance: 'DEBIT', systemManaged: false, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '5301', name: 'Stationery, Books & Lab Consumables', type: 'EXPENSE', groupName: 'Academic Expenses', normalBalance: 'DEBIT', systemManaged: false, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '5302', name: 'Examination & Sports Expenses', type: 'EXPENSE', groupName: 'Academic Expenses', normalBalance: 'DEBIT', systemManaged: false, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '5401', name: 'Insurance, Advertisement & Software', type: 'EXPENSE', groupName: 'Administrative Expenses', normalBalance: 'DEBIT', systemManaged: false, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '5402', name: 'Professional, Audit & Legal Fees', type: 'EXPENSE', groupName: 'Administrative Expenses', normalBalance: 'DEBIT', systemManaged: false, openingBalance: 0, active: true, institutionScope: 'ALL' },
    { code: '5500', name: 'Depreciation Expense', type: 'EXPENSE', groupName: 'Depreciation', normalBalance: 'DEBIT', systemManaged: true, openingBalance: 0, active: true, institutionScope: 'ALL' },
  ];

  return base
    .filter((a) => institutionScope === 'ALL' || a.institutionScope === 'ALL' || a.institutionScope === institutionScope)
    .map((a) => ({ ...a, tenantId }));
}

export function seedFinancialYearWithPeriods(params: {
  tenantId: string;
  startYear: number;
  isCurrent?: boolean;
}): {
  financialYear: Omit<IFinancialYear, 'id'>;
  periods: Omit<IAccountingPeriod, 'id' | 'financialYearId'>[];
} {
  const { tenantId, startYear, isCurrent = true } = params;
  const endYearShort = String((startYear + 1) % 100).padStart(2, '0');
  const code = `FY${startYear}-${endYearShort}`;
  const months: { month: number; yearOffset: number; label: string; days: number }[] = [
    { month: 4, yearOffset: 0, label: 'Apr', days: 30 },
    { month: 5, yearOffset: 0, label: 'May', days: 31 },
    { month: 6, yearOffset: 0, label: 'Jun', days: 30 },
    { month: 7, yearOffset: 0, label: 'Jul', days: 31 },
    { month: 8, yearOffset: 0, label: 'Aug', days: 31 },
    { month: 9, yearOffset: 0, label: 'Sep', days: 30 },
    { month: 10, yearOffset: 0, label: 'Oct', days: 31 },
    { month: 11, yearOffset: 0, label: 'Nov', days: 30 },
    { month: 12, yearOffset: 0, label: 'Dec', days: 31 },
    { month: 1, yearOffset: 1, label: 'Jan', days: 31 },
    { month: 2, yearOffset: 1, label: 'Feb', days: (startYear + 1) % 4 === 0 && ((startYear + 1) % 100 !== 0 || (startYear + 1) % 400 === 0) ? 29 : 28 },
    { month: 3, yearOffset: 1, label: 'Mar', days: 31 },
  ];

  return {
    financialYear: {
      tenantId,
      code,
      label: `FY ${startYear}-${endYearShort} (Apr 1, ${startYear} – Mar 31, ${startYear + 1})`,
      startDate: `${startYear}-04-01`,
      endDate: `${startYear + 1}-03-31`,
      status: 'OPEN',
      isCurrent,
    },
    periods: months.map((m) => {
      const y = startYear + m.yearOffset;
      const mm = String(m.month).padStart(2, '0');
      return {
        tenantId,
        financialYearCode: code,
        periodKey: `${y}-${mm}`,
        label: `${m.label} ${y}`,
        startDate: `${y}-${mm}-01`,
        endDate: `${y}-${mm}-${String(m.days).padStart(2, '0')}`,
        status: 'OPEN',
      };
    }),
  };
}

// ============================================================================
// CASHIER SHIFT, BUDGETS, AGEING, PAYROLL & NO-DUES CALCULATIONS
// ============================================================================

export function computeCashierShiftExpectedCash(shift: Pick<ICashierShift, 'openingCash' | 'cashCollected' | 'cashRefunded' | 'cashExpensesPaid'>): number {
  const minor =
    toMinorUnits(shift.openingCash) +
    toMinorUnits(shift.cashCollected) -
    toMinorUnits(shift.cashRefunded) -
    toMinorUnits(shift.cashExpensesPaid);
  return fromMinorUnits(minor);
}

export function evaluateNoDuesRefund(grossEligibleDeposit: number, noDuesItems: INoDuesClearanceItem[]) {
  const allCleared = noDuesItems.every((i) => i.cleared);
  const deductionsMinor = noDuesItems.reduce((acc, i) => acc + toMinorUnits(i.deductionAmount), 0);
  const grossMinor = toMinorUnits(grossEligibleDeposit);
  const netMinor = Math.max(0, grossMinor - deductionsMinor);
  return {
    allCleared,
    totalDeductions: fromMinorUnits(deductionsMinor),
    netRefundAmount: fromMinorUnits(netMinor),
  };
}

export function computeBudgetStatus(
  budget: IBudgetAllocation,
  purchaseOrders: IPurchaseOrder[],
  expenseBills: IExpenseBill[]
) {
  const linkedBills = expenseBills.filter((b) => b.budgetId === budget.id && b.status !== 'REJECTED');
  const actualMinor = linkedBills.reduce((acc, b) => acc + toMinorUnits(b.netPayable), 0);

  // Only count POs NOT yet converted/billed to avoid double counting
  const billedPoIds = new Set(linkedBills.map((b) => b.poId).filter(Boolean));
  const openPos = purchaseOrders.filter(
    (po) => po.budgetId === budget.id && !['BILLED', 'CANCELLED'].includes(po.status) && !billedPoIds.has(po.id)
  );
  const committedMinor = openPos.reduce((acc, po) => acc + toMinorUnits(po.totalAmount), 0);

  const approvedMinor = toMinorUnits(budget.approvedExpenditure);
  const availableMinor = approvedMinor - actualMinor - committedMinor;
  const utilizationPct = approvedMinor > 0 ? roundMoney(((actualMinor + committedMinor) / approvedMinor) * 100) : 0;

  return {
    approvedBudget: fromMinorUnits(approvedMinor),
    actualExpenditure: fromMinorUnits(actualMinor),
    committedAmount: fromMinorUnits(committedMinor),
    availableBalance: fromMinorUnits(availableMinor),
    utilizationPct,
    isOverBudget: availableMinor < 0,
    thresholdBreached: utilizationPct >= budget.alertThresholdPct,
  };
}

export interface AgeingBuckets {
  current: number; // Not Due
  days1To15: number;
  days16To30: number;
  days1To30: number; // Spec: 1–30 Days
  days31To60: number; // Spec: 31–60 Days
  days61To90: number; // Spec: 61–90 Days
  days91To180: number; // Spec: 91–180 Days
  days180Plus: number; // Spec: Above 180 Days
  days60Plus: number; // Convenience aggregate (61+)
  total: number;
}

export function computeLateFineAmount(params: {
  balanceAmount: number;
  dueDate: string;
  asOfDate: string;
  rule: ILateFineRule;
}): { overdueDays: number; fineAmount: number } {
  const { balanceAmount, dueDate, asOfDate, rule } = params;
  if (!rule.enabled || toMinorUnits(balanceAmount) <= 0 || toMinorUnits(rule.amount) <= 0) {
    return { overdueDays: 0, fineAmount: 0 };
  }
  const refTime = new Date(asOfDate).getTime();
  const dueTime = new Date(dueDate).getTime();
  const rawOverdue = Math.floor((refTime - dueTime) / (1000 * 60 * 60 * 24));
  const chargeableDays = rawOverdue - Math.max(0, rule.graceDays || 0);
  if (chargeableDays <= 0) {
    return { overdueDays: Math.max(0, rawOverdue), fineAmount: 0 };
  }

  const unitFineMinor = toMinorUnits(rule.amount);
  const rawFineMinor = rule.mode === 'FLAT' ? unitFineMinor : unitFineMinor * chargeableDays;
  const maxCapMinor = rule.maxCap && rule.maxCap > 0 ? toMinorUnits(rule.maxCap) : rawFineMinor;
  const fineMinor = Math.min(rawFineMinor, maxCapMinor);
  return { overdueDays: rawOverdue, fineAmount: fromMinorUnits(fineMinor) };
}

function bucketizeAgeing(
  items: Array<{ dueDate: string; balanceAmount: number }>,
  asOfDate: string
): AgeingBuckets {
  const refTime = new Date(asOfDate).getTime();
  const b = { c: 0, d15: 0, d30: 0, d60: 0, d90: 0, d180: 0, d180p: 0 };

  for (const item of items) {
    const balMinor = toMinorUnits(item.balanceAmount);
    if (balMinor <= 0) continue;
    const dueTime = new Date(item.dueDate).getTime();
    const diffDays = Math.floor((refTime - dueTime) / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) b.c += balMinor;
    else if (diffDays <= 15) b.d15 += balMinor;
    else if (diffDays <= 30) b.d30 += balMinor;
    else if (diffDays <= 60) b.d60 += balMinor;
    else if (diffDays <= 90) b.d90 += balMinor;
    else if (diffDays <= 180) b.d180 += balMinor;
    else b.d180p += balMinor;
  }

  const d1To30 = b.d15 + b.d30;
  const d60Plus = b.d90 + b.d180 + b.d180p;

  return {
    current: fromMinorUnits(b.c),
    days1To15: fromMinorUnits(b.d15),
    days16To30: fromMinorUnits(b.d30),
    days1To30: fromMinorUnits(d1To30),
    days31To60: fromMinorUnits(b.d60),
    days61To90: fromMinorUnits(b.d90),
    days91To180: fromMinorUnits(b.d180),
    days180Plus: fromMinorUnits(b.d180p),
    days60Plus: fromMinorUnits(d60Plus),
    total: fromMinorUnits(b.c + d1To30 + b.d60 + d60Plus),
  };
}

export function computeReceivablesAgeing(invoices: IFeeInvoice[], asOfDate: string): AgeingBuckets {
  return bucketizeAgeing(
    invoices.filter((inv) => inv.status !== 'CANCELLED' && inv.status !== 'PAID'),
    asOfDate
  );
}

function groupReceivableSegment(
  accounts: IStudentFeeAccount[],
  keyFn: (a: IStudentFeeAccount) => string
): IReceivableSegmentBreakdown[] {
  const buckets: Record<
    string,
    { count: number; billedMinor: number; collectedMinor: number; outMinor: number; overdueMinor: number }
  > = {};

  for (const a of accounts) {
    const key = keyFn(a) || 'Unassigned';
    if (!buckets[key]) {
      buckets[key] = { count: 0, billedMinor: 0, collectedMinor: 0, outMinor: 0, overdueMinor: 0 };
    }
    buckets[key].count += 1;
    buckets[key].billedMinor += toMinorUnits(a.totalBilled);
    buckets[key].collectedMinor += toMinorUnits(a.totalCollected);
    buckets[key].outMinor += toMinorUnits(a.totalOutstanding);
    buckets[key].overdueMinor += toMinorUnits(a.overdueAmount);
  }

  return Object.entries(buckets)
    .map(([segment, s]) => ({
      segment,
      studentsCount: s.count,
      totalBilled: fromMinorUnits(s.billedMinor),
      totalCollected: fromMinorUnits(s.collectedMinor),
      totalOutstanding: fromMinorUnits(s.outMinor),
      overdueAmount: fromMinorUnits(s.overdueMinor),
      collectionPct: s.billedMinor > 0 ? roundMoney((s.collectedMinor / s.billedMinor) * 100) : 0,
    }))
    .sort((a, b) => b.totalOutstanding - a.totalOutstanding);
}

export function computeAccountsReceivableAnalytics(params: {
  accounts: IStudentFeeAccount[];
  invoices: IFeeInvoice[];
  payments: IPaymentTransaction[];
  asOfDate: string;
}): IReceivableAnalyticsSummary {
  const { accounts, invoices, payments, asOfDate } = params;
  const refMs = new Date(asOfDate).getTime();

  let billedMinor = 0;
  let collectedMinor = 0;
  let outMinor = 0;
  let overdueMinor = 0;

  for (const a of accounts) {
    billedMinor += toMinorUnits(a.totalBilled);
    collectedMinor += toMinorUnits(a.totalCollected);
    outMinor += toMinorUnits(a.totalOutstanding);
    overdueMinor += toMinorUnits(a.overdueAmount);
  }

  let dueBilledMinor = 0;
  let dueCollectedMinor = 0;
  for (const inv of invoices) {
    if (inv.status === 'CANCELLED') continue;
    if (new Date(inv.dueDate).getTime() <= refMs) {
      dueBilledMinor += toMinorUnits(inv.totalAmount);
      dueCollectedMinor += toMinorUnits(inv.paidAmount);
    }
  }

  const invById = new Map(invoices.map((i) => [i.id, i]));
  let delayWeightedDays = 0;
  let delayWeightMinor = 0;
  for (const p of payments) {
    if (p.status !== 'SUCCESSFUL' || !p.allocations || p.allocations.length === 0) continue;
    const paidMs = new Date(p.collectedAt.slice(0, 10)).getTime();
    for (const al of p.allocations) {
      const inv = invById.get(al.invoiceId);
      if (!inv) continue;
      const dueMs = new Date(inv.dueDate).getTime();
      const delayDays = Math.max(0, Math.floor((paidMs - dueMs) / (1000 * 60 * 60 * 24)));
      const wt = toMinorUnits(al.amountApplied);
      delayWeightedDays += delayDays * wt;
      delayWeightMinor += wt;
    }
  }

  return {
    totalBilled: fromMinorUnits(billedMinor),
    totalCollected: fromMinorUnits(collectedMinor),
    collectionPct: billedMinor > 0 ? roundMoney((collectedMinor / billedMinor) * 100) : 0,
    outstandingFees: fromMinorUnits(outMinor),
    overdueFees: fromMinorUnits(overdueMinor),
    collectionEfficiencyPct:
      dueBilledMinor > 0 ? roundMoney((dueCollectedMinor / dueBilledMinor) * 100) : billedMinor > 0 ? roundMoney((collectedMinor / billedMinor) * 100) : 0,
    avgCollectionDelayDays: delayWeightMinor > 0 ? roundMoney(delayWeightedDays / delayWeightMinor) : 0,
    byClass: groupReceivableSegment(accounts, (a) => a.classOrYear),
    byStream: groupReceivableSegment(accounts, (a) => a.stream),
    byCampus: groupReceivableSegment(accounts, (a) => a.campusId || a.hostelBlockName || 'Main Campus'),
  };
}

export function computePayablesAgeing(bills: IExpenseBill[], asOfDate: string): AgeingBuckets {
  return bucketizeAgeing(
    bills.filter((bill) => bill.status !== 'PAID' && bill.status !== 'REJECTED'),
    asOfDate
  );
}

export function calculatePayrollLine(params: {
  structure: ISalaryStructure;
  workingDays: number;
  lopDays: number;
  substitutePeriodsCount: number;
  substituteRatePerPeriod: number;
  advanceRecovery: number;
  payslipNo: string;
}): IPayrollLineItem {
  const s = params.structure;
  const grossEarningsMinor =
    toMinorUnits(s.basicPay) +
    toMinorUnits(s.hra) +
    toMinorUnits(s.da) +
    toMinorUnits(s.teachingAllowance) +
    toMinorUnits(s.hostelDutyAllowance) +
    toMinorUnits(s.nightDutyAllowance) +
    toMinorUnits(s.transportAllowance) +
    toMinorUnits(s.otherEarnings);

  const subBonusMinor = toMinorUnits(params.substitutePeriodsCount * params.substituteRatePerPeriod);
  const perDayMinor = params.workingDays > 0 ? Math.round(grossEarningsMinor / params.workingDays) : 0;
  const lopDeductionMinor = Math.min(grossEarningsMinor, Math.round(perDayMinor * Math.max(0, params.lopDays)));

  const basicEarnedMinor = Math.max(0, toMinorUnits(s.basicPay) - lopDeductionMinor);
  const epfMinor = Math.round((basicEarnedMinor * s.epfEmployeePct) / 100);
  const esiMinor = Math.round(((grossEarningsMinor - lopDeductionMinor) * s.esiEmployeePct) / 100);
  const ptMinor = toMinorUnits(s.professionalTax);
  const tdsMinor = toMinorUnits(s.tdsMonthly);
  const advMinor = toMinorUnits(params.advanceRecovery);

  const totalDeductionsMinor = lopDeductionMinor + epfMinor + esiMinor + ptMinor + tdsMinor + advMinor;
  const netPayMinor = Math.max(0, grossEarningsMinor + subBonusMinor - totalDeductionsMinor);

  return {
    employeeId: s.employeeId,
    employeeName: s.employeeName,
    employeeType: s.employeeType,
    department: s.department,
    workingDays: params.workingDays,
    presentDays: Math.max(0, params.workingDays - params.lopDays),
    lopDays: params.lopDays,
    substitutePeriodsCount: params.substitutePeriodsCount,
    substituteBonus: fromMinorUnits(subBonusMinor),
    grossEarnings: fromMinorUnits(grossEarningsMinor + subBonusMinor),
    lopDeduction: fromMinorUnits(lopDeductionMinor),
    epfDeduction: fromMinorUnits(epfMinor),
    esiDeduction: fromMinorUnits(esiMinor),
    ptDeduction: fromMinorUnits(ptMinor),
    tdsDeduction: fromMinorUnits(tdsMinor),
    advanceRecovery: fromMinorUnits(advMinor),
    totalDeductions: fromMinorUnits(totalDeductionsMinor),
    netPay: fromMinorUnits(netPayMinor),
    disbursementStatus: 'PENDING',
    payslipNo: params.payslipNo,
  };
}

// ============================================================================
// BANK RECONCILIATION AUTO-MATCHER & QR / TALLY PRIME XML EXPORTS
// ============================================================================

export function autoMatchBankStatement(
  statementLines: IBankStatementLine[],
  payments: IPaymentTransaction[],
  expenseBills: IExpenseBill[]
): IBankStatementLine[] {
  const usedPaymentIds = new Set<string>(
    statementLines.filter((l) => l.matchedDocType === 'PAYMENT' && l.matchedDocId).map((l) => l.matchedDocId!)
  );

  return statementLines.map((line) => {
    if (line.matchStatus === 'MANUALLY_MATCHED' || line.matchStatus === 'AUTO_MATCHED') {
      return line;
    }

    const creditMinor = toMinorUnits(line.credit);
    const debitMinor = toMinorUnits(line.debit);
    const utr = line.utrOrRef.trim().toLowerCase();

    // Credit match against student receipts
    if (creditMinor > 0) {
      const exactUtrMatch = payments.find(
        (p) =>
          !usedPaymentIds.has(p.id) &&
          p.status === 'SUCCESSFUL' &&
          toMinorUnits(p.amount) === creditMinor &&
          (p.referenceNo.trim().toLowerCase() === utr || line.narration.toLowerCase().includes(p.referenceNo.trim().toLowerCase()))
      );
      if (exactUtrMatch) {
        usedPaymentIds.add(exactUtrMatch.id);
        return {
          ...line,
          matchStatus: 'AUTO_MATCHED',
          matchedDocType: 'PAYMENT',
          matchedDocId: exactUtrMatch.id,
          confidenceScore: 99,
        };
      }

      const amountOnlyMatch = payments.find(
        (p) => !usedPaymentIds.has(p.id) && p.status === 'SUCCESSFUL' && toMinorUnits(p.amount) === creditMinor && p.mode !== 'CASH'
      );
      if (amountOnlyMatch) {
        usedPaymentIds.add(amountOnlyMatch.id);
        return {
          ...line,
          matchStatus: 'AUTO_MATCHED',
          matchedDocType: 'PAYMENT',
          matchedDocId: amountOnlyMatch.id,
          confidenceScore: 76,
        };
      }

      return { ...line, matchStatus: 'UNIDENTIFIED_SUSPENSE', confidenceScore: 0 };
    }

    // Debit match against vendor expense payouts
    if (debitMinor > 0) {
      for (const bill of expenseBills) {
        const pay = bill.paymentHistory.find(
          (ph) => toMinorUnits(ph.amount) === debitMinor && (ph.refNo.trim().toLowerCase() === utr || line.narration.toLowerCase().includes(ph.refNo.trim().toLowerCase()))
        );
        if (pay) {
          return {
            ...line,
            matchStatus: 'AUTO_MATCHED',
            matchedDocType: 'EXPENSE_PAYMENT',
            matchedDocId: bill.id,
            confidenceScore: 95,
          };
        }
      }
      if (line.narration.toLowerCase().includes('charge') || line.narration.toLowerCase().includes('sms')) {
        return { ...line, matchStatus: 'BANK_CHARGE', confidenceScore: 88 };
      }
    }

    return line;
  });
}

export function generateReceiptVerificationToken(
  tenantId: string,
  receiptNo: string,
  amount: number,
  studentId: string
): string {
  const payload = `${tenantId}|${receiptNo}|${toMinorUnits(amount)}|${studentId}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const partA = (h1 >>> 0).toString(16).toUpperCase().padStart(8, '0');
  const partB = (h2 >>> 0).toString(16).toUpperCase().padStart(8, '0');
  return `VRF-${partA}-${partB}`;
}

export function generateTallyPrimeXml(params: {
  companyName: string;
  currency: CurrencyCode;
  journals: IJournalEntry[];
}): string {
  const esc = (s: string) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const voucherXml = params.journals
    .map((j) => {
      const tallyType =
        j.voucherType === 'RECEIPT'
          ? 'Receipt'
          : j.voucherType === 'PAYMENT'
          ? 'Payment'
          : j.voucherType === 'CONTRA'
          ? 'Contra'
          : j.voucherType === 'PURCHASE'
          ? 'Purchase'
          : j.voucherType === 'SALES'
          ? 'Sales'
          : 'Journal';
      const dateStr = j.entryDate.replace(/-/g, '');
      const entriesXml = j.lines
        .map((l) => {
          const isDeemedPositive = l.debit > 0 ? 'Yes' : 'No';
          const amt = l.debit > 0 ? -roundMoney(l.debit) : roundMoney(l.credit);
          return `      <ALLLEDGERENTRIES.LIST>
        <LEDGERNAME>${esc(l.glAccountName)}</LEDGERNAME>
        <ISDEEMEDPOSITIVE>${isDeemedPositive}</ISDEEMEDPOSITIVE>
        <AMOUNT>${amt.toFixed(2)}</AMOUNT>
      </ALLLEDGERENTRIES.LIST>`;
        })
        .join('\n');

      return `  <TALLYMESSAGE xmlns:UDF="TallyUDF">
    <VOUCHER VCHTYPE="${tallyType}" ACTION="Create">
      <DATE>${dateStr}</DATE>
      <VOUCHERTYPENAME>${tallyType}</VOUCHERTYPENAME>
      <VOUCHERNUMBER>${esc(j.voucherNo)}</VOUCHERNUMBER>
      <NARRATION>${esc(j.narration)}</NARRATION>
${entriesXml}
    </VOUCHER>
  </TALLYMESSAGE>`;
    })
    .join('\n');

  return `<ENVELOPE>
  <HEADER>
    <TALLYREQUEST>Import Data</TALLYREQUEST>
  </HEADER>
  <BODY>
    <IMPORTDATA>
      <REQUESTDESC>
        <REPORTNAME>Vouchers</REPORTNAME>
        <STATICVARIABLES>
          <SVCURRENTCOMPANY>${esc(params.companyName)}</SVCURRENTCOMPANY>
          <SVCURRENTCURRENCY>${params.currency}</SVCURRENTCURRENCY>
        </STATICVARIABLES>
      </REQUESTDESC>
      <REQUESTDATA>
${voucherXml}
      </REQUESTDATA>
    </IMPORTDATA>
  </BODY>
</ENVELOPE>`;
}

// ============================================================================
// READ-ONLY FINANCIAL AI FORECASTING & NATURAL LANGUAGE QUERY ENGINE
// Never mutates records; computes answers strictly from authorized state.
// ============================================================================

export function answerFinanceNaturalLanguageQuery(params: {
  query: string;
  currency: CurrencyCode;
  accounts: IStudentFeeAccount[];
  payments: IPaymentTransaction[];
  expenseBills: IExpenseBill[];
  vendors: { id: string; name: string; outstandingPayable: number }[];
  budgets: IBudgetAllocation[];
  purchaseOrders: IPurchaseOrder[];
}): {
  answer: string;
  formulaNote: string;
  matchedRecords: { id: string; label: string; sublabel: string; amount: number }[];
} {
  const q = params.query.trim().toLowerCase();
  const fmt = (n: number) => `${params.currency === 'INR' ? '₹' : '$'}${roundMoney(n).toLocaleString(params.currency === 'INR' ? 'en-IN' : 'en-US')}`;

  if (q.includes('above') || q.includes('50,000') || q.includes('50000') || q.includes('large')) {
    const thresholdMatch = q.match(/(\d[\d,]*)/);
    const threshold = thresholdMatch ? Number(thresholdMatch[1].replace(/,/g, '')) : 50000;
    const highTxns = params.payments
      .filter((p) => p.status === 'SUCCESSFUL' && p.amount >= threshold)
      .map((p) => ({ id: p.id, label: `${p.receiptNo} — ${p.studentName}`, sublabel: `${p.mode} • ${p.collectedAt.slice(0, 10)}`, amount: p.amount }));
    const sum = highTxns.reduce((a, r) => a + r.amount, 0);
    return {
      answer: `Found ${highTxns.length} successful student receipts >= ${fmt(threshold)} totaling ${fmt(sum)}.`,
      formulaNote: `Filtered successful PaymentTransaction records where amount >= ${threshold}.`,
      matchedRecords: highTxns.slice(0, 15),
    };
  }

  if (q.includes('overdue') || q.includes('defaulter')) {
    const overdue = params.accounts
      .filter((a) => a.totalOutstanding > 0 && (a.status === 'OVERDUE' || a.overdueAmount > 0))
      .sort((a, b) => b.totalOutstanding - a.totalOutstanding);
    const total = overdue.reduce((s, a) => s + a.totalOutstanding, 0);
    return {
      answer: `${overdue.length} scholars currently have overdue fee balances totaling ${fmt(total)}.`,
      formulaNote: 'Filtered StudentFeeAccount where status == OVERDUE or overdueAmount > 0.',
      matchedRecords: overdue.slice(0, 15).map((a) => ({
        id: a.id,
        label: `${a.studentName} (${a.rollNo})`,
        sublabel: `${a.stream} • ${a.isHosteller ? a.hostelBlockName || 'Hosteller' : 'Day Scholar'}`,
        amount: a.totalOutstanding,
      })),
    };
  }

  if (q.includes('vendor') || q.includes('payable')) {
    const pendingVendors = params.vendors.filter((v) => v.outstandingPayable > 0);
    const total = pendingVendors.reduce((s, v) => s + v.outstandingPayable, 0);
    return {
      answer: `${pendingVendors.length} vendors have pending accounts payable totaling ${fmt(total)}.`,
      formulaNote: 'Summed VendorAccount.outstandingPayable for active vendors with balance > 0.',
      matchedRecords: pendingVendors.slice(0, 15).map((v) => ({
        id: v.id,
        label: v.name,
        sublabel: 'Accounts Payable Balance',
        amount: v.outstandingPayable,
      })),
    };
  }

  if (q.includes('budget') || q.includes('exceeded')) {
    const breached = params.budgets
      .map((b) => ({ b, status: computeBudgetStatus(b, params.purchaseOrders, params.expenseBills) }))
      .filter((x) => x.status.thresholdBreached || x.status.isOverBudget);
    return {
      answer: `${breached.length} of ${params.budgets.length} department/hostel budgets have crossed alert thresholds.`,
      formulaNote: 'Available Budget = Approved - Actual Expenses - Unbilled Committed POs.',
      matchedRecords: breached.map((x) => ({
        id: x.b.id,
        label: `${x.b.name} (${x.status.utilizationPct}%)`,
        sublabel: `Approved ${fmt(x.b.approvedExpenditure)}`,
        amount: x.status.actualExpenditure + x.status.committedAmount,
      })),
    };
  }

  if (q.includes('hostel') || q.includes('mess')) {
    const hostelBills = params.expenseBills.filter(
      (b) => b.category === 'HOSTEL_MAINTENANCE' || b.category === 'MESS_FOOD_SUPPLIES' || Boolean(b.hostelBlockId)
    );
    const total = hostelBills.reduce((s, b) => s + b.netPayable, 0);
    return {
      answer: `Hostel & Mess expenditure totals ${fmt(total)} across ${hostelBills.length} recorded bills.`,
      formulaNote: 'Summed ExpenseBill.netPayable where category in {HOSTEL_MAINTENANCE, MESS_FOOD_SUPPLIES} or hostelBlockId present.',
      matchedRecords: hostelBills.slice(0, 15).map((b) => ({
        id: b.id,
        label: `${b.billNumber} — ${b.title}`,
        sublabel: `${b.vendorName} • ${b.status}`,
        amount: b.netPayable,
      })),
    };
  }

  // Default: Collection summary
  const okPayments = params.payments.filter((p) => p.status === 'SUCCESSFUL');
  const totalCollected = okPayments.reduce((s, p) => s + p.amount, 0);
  const totalOut = params.accounts.reduce((s, a) => s + a.totalOutstanding, 0);
  return {
    answer: `Total fee receipts recorded: ${fmt(totalCollected)} (${okPayments.length} receipts). Total outstanding receivables across ${params.accounts.length} student accounts: ${fmt(totalOut)}.`,
    formulaNote: 'Aggregated verified PaymentTransaction records and StudentFeeAccount balances.',
    matchedRecords: okPayments.slice(0, 8).map((p) => ({
      id: p.id,
      label: `${p.receiptNo} — ${p.studentName}`,
      sublabel: `${p.mode} • ${p.collectedAt.slice(0, 10)}`,
      amount: p.amount,
    })),
  };
}

// ============================================================================
// RESIDENTIAL COLLEGE ANALYTICS (MESS & TRANSPORT ROUTE PROFITABILITY)
// ============================================================================

export function computeMessAnalytics(logs: IMessDiningLog[]): {
  totalRevenue: number;
  totalFoodExpenditure: number;
  totalWastageCost: number;
  totalMealsServed: number;
  avgCostPerMeal: number;
  avgCostPerStudent: number;
  messSurplusOrDeficit: number;
} {
  let revMinor = 0;
  let foodMinor = 0;
  let wastageMinor = 0;
  let totalMeals = 0;
  let totalHostellers = 0;

  for (const l of logs) {
    revMinor += toMinorUnits(l.messPlanBilledRevenue) + toMinorUnits(l.guestMealRevenue);
    foodMinor += toMinorUnits(l.foodPurchaseCost);
    wastageMinor += toMinorUnits(l.wastageCost);
    totalMeals += Math.max(0, l.mealsServed || 0);
    totalHostellers += Math.max(0, l.activeHostellers || 0);
  }

  const avgCostPerMeal = totalMeals > 0 ? roundMoney(fromMinorUnits(foodMinor) / totalMeals) : 0;
  const avgCostPerStudent = totalHostellers > 0 ? roundMoney(fromMinorUnits(foodMinor) / totalHostellers) : 0;

  return {
    totalRevenue: fromMinorUnits(revMinor),
    totalFoodExpenditure: fromMinorUnits(foodMinor),
    totalWastageCost: fromMinorUnits(wastageMinor),
    totalMealsServed: totalMeals,
    avgCostPerMeal,
    avgCostPerStudent,
    messSurplusOrDeficit: fromMinorUnits(revMinor - foodMinor),
  };
}

export function computeTransportRouteProfitability(routes: ITransportRouteLedger[]): {
  routes: Array<
    ITransportRouteLedger & {
      totalOperatingCost: number;
      netProfit: number;
      profitMarginPct: number;
    }
  >;
  totalRevenue: number;
  totalOperatingCost: number;
  netProfit: number;
} {
  let totalRevMinor = 0;
  let totalCostMinor = 0;

  const computed = routes.map((r) => {
    const revMinor = toMinorUnits(r.monthlyFeeCollected);
    const costMinor =
      toMinorUnits(r.driverSalaryAllocated) +
      toMinorUnits(r.fuelExpense) +
      toMinorUnits(r.repairsAndMaintenance) +
      toMinorUnits(r.insuranceAndPermitCost) +
      toMinorUnits(r.vehicleDepreciation);
    totalRevMinor += revMinor;
    totalCostMinor += costMinor;
    const netMinor = revMinor - costMinor;
    const margin = revMinor > 0 ? roundMoney((netMinor / revMinor) * 100) : 0;

    return {
      ...r,
      totalOperatingCost: fromMinorUnits(costMinor),
      netProfit: fromMinorUnits(netMinor),
      profitMarginPct: margin,
    };
  });

  return {
    routes: computed,
    totalRevenue: fromMinorUnits(totalRevMinor),
    totalOperatingCost: fromMinorUnits(totalCostMinor),
    netProfit: fromMinorUnits(totalRevMinor - totalCostMinor),
  };
}

export function computeMonthlyAssetDepreciation(asset: Pick<
  IFixedAssetItem,
  'category' | 'cost' | 'salvageValue' | 'usefulLifeYears' | 'depreciationMethod' | 'annualRatePct' | 'accumulatedDepreciation' | 'status'
>): number {
  if (asset.status !== 'ACTIVE' || asset.category === 'LAND') return 0;
  const costMinor = toMinorUnits(asset.cost);
  const salvageMinor = Math.min(costMinor, toMinorUnits(asset.salvageValue || 0));
  const accumMinor = toMinorUnits(asset.accumulatedDepreciation || 0);
  const remainingDepreciableMinor = Math.max(0, costMinor - salvageMinor - accumMinor);
  if (remainingDepreciableMinor === 0) return 0;

  let monthlyMinor = 0;
  if (asset.depreciationMethod === 'WDV') {
    const nbvMinor = Math.max(0, costMinor - accumMinor);
    monthlyMinor = Math.round((nbvMinor * (asset.annualRatePct || 0)) / 100 / 12);
  } else {
    const lifeMonths = Math.max(1, (asset.usefulLifeYears || 1) * 12);
    monthlyMinor = Math.round((costMinor - salvageMinor) / lifeMonths);
  }

  return fromMinorUnits(Math.min(remainingDepreciableMinor, Math.max(0, monthlyMinor)));
}

// ============================================================================
// STATUTORY COMPLIANCE (GST / TDS) & FINANCIAL INTELLIGENCE
// ============================================================================

export function computeStatutoryTaxSummary(params: {
  invoices: IFeeInvoice[];
  expenseBills: IExpenseBill[];
  fromDate?: string;
  toDate?: string;
}): IStatutoryTaxSummary {
  const { invoices, expenseBills, fromDate, toDate } = params;
  const inRange = (d?: string) => {
    if (!d) return true;
    if (fromDate && d < fromDate) return false;
    if (toDate && d > toDate) return false;
    return true;
  };

  let outputGstMinor = 0;
  let taxableInvoicesCount = 0;
  for (const inv of invoices) {
    if (inv.status === 'CANCELLED' || !inRange(inv.issueDate)) continue;
    const taxM = toMinorUnits(inv.taxAmount || 0);
    if (taxM > 0) {
      outputGstMinor += taxM;
      taxableInvoicesCount += 1;
    }
  }

  let inputGstMinor = 0;
  let tdsMinor = 0;
  let tdsBillsCount = 0;
  const vendorTdsMap: Record<string, { grossMinor: number; tdsMinor: number; billsCount: number }> = {};

  for (const b of expenseBills) {
    if (b.status === 'REJECTED' || !inRange(b.billDate)) continue;
    inputGstMinor += toMinorUnits(b.taxAmount || 0);
    const bTdsM = toMinorUnits(b.tdsAmount || 0);
    if (bTdsM > 0) {
      tdsMinor += bTdsM;
      tdsBillsCount += 1;
      const vKey = b.vendorName || 'Sundry Vendor';
      if (!vendorTdsMap[vKey]) vendorTdsMap[vKey] = { grossMinor: 0, tdsMinor: 0, billsCount: 0 };
      vendorTdsMap[vKey].grossMinor += toMinorUnits(b.grossAmount || 0);
      vendorTdsMap[vKey].tdsMinor += bTdsM;
      vendorTdsMap[vKey].billsCount += 1;
    }
  }

  const netGstMinor = Math.max(0, outputGstMinor - inputGstMinor);

  return {
    fromDate,
    toDate,
    outputGst: fromMinorUnits(outputGstMinor),
    inputGst: fromMinorUnits(inputGstMinor),
    netGstPayable: fromMinorUnits(netGstMinor),
    taxableInvoicesCount,
    tdsDeductedPayable: fromMinorUnits(tdsMinor),
    tdsBillsCount,
    tdsByVendor: Object.entries(vendorTdsMap)
      .map(([vendorName, v]) => ({
        vendorName,
        grossAmount: fromMinorUnits(v.grossMinor),
        tdsAmount: fromMinorUnits(v.tdsMinor),
        billsCount: v.billsCount,
      }))
      .sort((a, b) => b.tdsAmount - a.tdsAmount),
  };
}

export function computeFinancialIntelligenceSummary(params: {
  accounts: IStudentFeeAccount[];
  expenseBills: IExpenseBill[];
  glAccounts: IChartOfAccount[];
  journals: IJournalEntry[];
  fixedAssets?: IFixedAssetItem[];
  grants?: IGrantOrDonation[];
  messLogs?: IMessDiningLog[];
  transportRoutes?: ITransportRouteLedger[];
}): IFinancialIntelligenceSummary {
  const { accounts, glAccounts, journals, fixedAssets = [], grants = [], messLogs = [], transportRoutes = [] } = params;
  const statements = computeFinancialStatements(glAccounts, journals);

  const totalBilledMinor = accounts.reduce((s, a) => s + toMinorUnits(a.totalBilled), 0);
  const totalCollectedMinor = accounts.reduce((s, a) => s + toMinorUnits(a.totalCollected), 0);
  const totalOutstandingMinor = accounts.reduce((s, a) => s + toMinorUnits(a.totalOutstanding), 0);

  const totalStudents = accounts.length;
  const revRecognized = statements.incomeAndExpenditure.totalIncome;
  const opExpense = statements.incomeAndExpenditure.totalExpense;
  const surplus = statements.incomeAndExpenditure.netSurplus;

  const messNet = computeMessAnalytics(messLogs).messSurplusOrDeficit;
  const transportNet = computeTransportRouteProfitability(transportRoutes).netProfit;

  const fixedAssetNBV = fromMinorUnits(
    fixedAssets.filter((a) => a.status === 'ACTIVE').reduce((s, a) => s + toMinorUnits(a.netBookValue), 0)
  );
  const grantBalance = fromMinorUnits(
    grants.filter((g) => g.isConditional && g.status === 'ACTIVE').reduce((s, g) => s + toMinorUnits(g.balanceAmount), 0)
  );

  // Conservative 90-day inflow projection: 70% of current open student receivables
  const projected90 = fromMinorUnits(Math.round(totalOutstandingMinor * 0.7));

  return {
    totalStudents,
    collectionRatePct: totalBilledMinor > 0 ? roundMoney((totalCollectedMinor / totalBilledMinor) * 100) : 0,
    totalRevenueRecognized: revRecognized,
    totalOperatingExpense: opExpense,
    operatingSurplus: surplus,
    surplusMarginPct: revRecognized > 0 ? roundMoney((surplus / revRecognized) * 100) : 0,
    revenuePerStudent: totalStudents > 0 ? roundMoney(revRecognized / totalStudents) : 0,
    costPerStudent: totalStudents > 0 ? roundMoney(opExpense / totalStudents) : 0,
    liquidCashAndBank: statements.cashFlow.closingCashAndBank,
    fixedAssetNetBookValue: fixedAssetNBV,
    conditionalGrantLiability: grantBalance,
    messNetContribution: messNet,
    transportNetContribution: transportNet,
    projected90DayCashInflow: projected90,
  };
}

export function computeInventoryValuation(items: IInventoryItem[]): {
  totalItems: number;
  totalStockValue: number;
  lowStockItemsCount: number;
} {
  let valMinor = 0;
  let lowStock = 0;
  for (const it of items) {
    if (!it.active) continue;
    valMinor += toMinorUnits(it.totalValue);
    if (it.quantityOnHand <= it.reorderLevel) lowStock += 1;
  }
  return {
    totalItems: items.filter((i) => i.active).length,
    totalStockValue: fromMinorUnits(valMinor),
    lowStockItemsCount: lowStock,
  };
}

export function computeMultiCampusSummary(
  accounts: IStudentFeeAccount[],
  expenseBills: IExpenseBill[]
): Array<{
  campus: string;
  studentsCount: number;
  feeBilled: number;
  feeCollected: number;
  feeOutstanding: number;
  expensesBooked: number;
  netCashPosition: number;
}> {
  const map: Record<
    string,
    { students: number; billedM: number; collectedM: number; outM: number; expM: number }
  > = {};

  for (const a of accounts) {
    const key = a.campusId || a.hostelBlockName || 'Main Campus';
    if (!map[key]) map[key] = { students: 0, billedM: 0, collectedM: 0, outM: 0, expM: 0 };
    map[key].students += 1;
    map[key].billedM += toMinorUnits(a.totalBilled);
    map[key].collectedM += toMinorUnits(a.totalCollected);
    map[key].outM += toMinorUnits(a.totalOutstanding);
  }

  for (const b of expenseBills) {
    if (b.status === 'REJECTED') continue;
    const key = b.hostelBlockId || b.costCenter || 'Main Campus';
    if (!map[key]) map[key] = { students: 0, billedM: 0, collectedM: 0, outM: 0, expM: 0 };
    map[key].expM += toMinorUnits(b.netPayable);
  }

  return Object.entries(map)
    .map(([campus, v]) => ({
      campus,
      studentsCount: v.students,
      feeBilled: fromMinorUnits(v.billedM),
      feeCollected: fromMinorUnits(v.collectedM),
      feeOutstanding: fromMinorUnits(v.outM),
      expensesBooked: fromMinorUnits(v.expM),
      netCashPosition: fromMinorUnits(v.collectedM - v.expM),
    }))
    .sort((a, b) => b.feeCollected - a.feeCollected);
}
