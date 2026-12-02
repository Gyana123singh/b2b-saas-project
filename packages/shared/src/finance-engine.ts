import {
  CurrencyCode,
  fromMinorUnits,
  IBankStatementLine,
  IBudgetAllocation,
  ICashierShift,
  IChartOfAccount,
  IExpenseBill,
  IFeeInvoice,
  IInstallmentRule,
  IJournalEntry,
  IJournalLine,
  INoDuesClearanceItem,
  IPaymentAllocation,
  IPaymentTransaction,
  IPayrollLineItem,
  IPurchaseOrder,
  ISalaryStructure,
  IStudentFeeAccount,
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
  const totalsByAcct: Record<string, { debitMinor: number; creditMinor: number }> = {};
  for (const j of journals) {
    for (const l of j.lines) {
      if (!totalsByAcct[l.glAccountId]) {
        totalsByAcct[l.glAccountId] = { debitMinor: 0, creditMinor: 0 };
      }
      totalsByAcct[l.glAccountId].debitMinor += toMinorUnits(l.debit);
      totalsByAcct[l.glAccountId].creditMinor += toMinorUnits(l.credit);
    }
  }

  let totalClosingDebitMinor = 0;
  let totalClosingCreditMinor = 0;

  const rows = accounts.map((acct) => {
    const isDebitNormal = acct.type === 'ASSET' || acct.type === 'EXPENSE';
    const openMinor = toMinorUnits(acct.openingBalance);
    const openingDebitMinor = isDebitNormal && openMinor > 0 ? openMinor : 0;
    const openingCreditMinor = !isDebitNormal && openMinor > 0 ? openMinor : 0;

    const activity = totalsByAcct[acct.id] || { debitMinor: 0, creditMinor: 0 };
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
  current: number;
  days1To15: number;
  days16To30: number;
  days31To60: number;
  days60Plus: number;
  total: number;
}

export function computeReceivablesAgeing(invoices: IFeeInvoice[], asOfDate: string): AgeingBuckets {
  const refTime = new Date(asOfDate).getTime();
  const b = { c: 0, d15: 0, d30: 0, d60: 0, d60p: 0 };

  for (const inv of invoices) {
    if (inv.status === 'CANCELLED' || inv.status === 'PAID') continue;
    const balMinor = toMinorUnits(inv.balanceAmount);
    if (balMinor <= 0) continue;
    const dueTime = new Date(inv.dueDate).getTime();
    const diffDays = Math.floor((refTime - dueTime) / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) b.c += balMinor;
    else if (diffDays <= 15) b.d15 += balMinor;
    else if (diffDays <= 30) b.d30 += balMinor;
    else if (diffDays <= 60) b.d60 += balMinor;
    else b.d60p += balMinor;
  }

  return {
    current: fromMinorUnits(b.c),
    days1To15: fromMinorUnits(b.d15),
    days16To30: fromMinorUnits(b.d30),
    days31To60: fromMinorUnits(b.d60),
    days60Plus: fromMinorUnits(b.d60p),
    total: fromMinorUnits(b.c + b.d15 + b.d30 + b.d60 + b.d60p),
  };
}

export function computePayablesAgeing(bills: IExpenseBill[], asOfDate: string): AgeingBuckets {
  const refTime = new Date(asOfDate).getTime();
  const b = { c: 0, d15: 0, d30: 0, d60: 0, d60p: 0 };

  for (const bill of bills) {
    if (bill.status === 'PAID' || bill.status === 'REJECTED') continue;
    const balMinor = toMinorUnits(bill.balanceAmount);
    if (balMinor <= 0) continue;
    const dueTime = new Date(bill.dueDate).getTime();
    const diffDays = Math.floor((refTime - dueTime) / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) b.c += balMinor;
    else if (diffDays <= 15) b.d15 += balMinor;
    else if (diffDays <= 30) b.d30 += balMinor;
    else if (diffDays <= 60) b.d60 += balMinor;
    else b.d60p += balMinor;
  }

  return {
    current: fromMinorUnits(b.c),
    days1To15: fromMinorUnits(b.d15),
    days16To30: fromMinorUnits(b.d30),
    days31To60: fromMinorUnits(b.d60),
    days60Plus: fromMinorUnits(b.d60p),
    total: fromMinorUnits(b.c + b.d15 + b.d30 + b.d60 + b.d60p),
  };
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
