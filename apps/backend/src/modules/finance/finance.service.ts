import {
  allocatePaymentAcrossInvoices,
  autoMatchBankStatement,
  BatchGenerateInvoicesSchema,
  buildBalancedJournalEntry,
  CollectPaymentSchema,
  computeBudgetStatus,
  computeCashierShiftExpectedCash,
  computeFinancialStatements,
  computeReceivablesAgeing,
  CreateFeeHeadSchema,
  CreateJournalEntrySchema,
  evaluateNoDuesRefund,
  fromMinorUnits,
  generateReceiptVerificationToken,
  generateTallyPrimeXml,
  IJournalLine,
  roundMoney,
  toMinorUnits,
  UserRole,
} from '@businessos/shared';
import {
  BankAccountModel,
  BankStatementLineModel,
  BudgetAllocationModel,
  CashierShiftModel,
  ConcessionRequestModel,
  ExpenseBillModel,
  FeeHeadModel,
  FeeInvoiceModel,
  FeePlanModel,
  FinanceAuditLogModel,
  FinanceSettingsModel,
  GLAccountModel,
  JournalEntryModel,
  PaymentTransactionModel,
  PayrollRunModel,
  RefundVoucherModel,
  ScholarshipSchemeModel,
  StudentFeeAccountModel,
  StudentLedgerEntryModel,
  VendorAccountModel,
} from '../../database/models/finance.model';
import { OutboxService } from '../../messaging/rabbitmq/outbox.service';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../common/errors/app-error';

export interface FinanceActorContext {
  tenantId: string;
  userId: string;
  email: string;
  role: UserRole;
  isCounterClerk?: boolean;
}

const FINANCE_MANAGER_ROLES = new Set<UserRole>([UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE]);
const APPROVER_ROLES = new Set<UserRole>([UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN]);

function plain<T = any>(doc: any): T {
  const o = typeof doc?.toObject === 'function' ? doc.toObject() : { ...doc };
  return { ...o, id: o._id ? o._id.toString() : o.id } as T;
}

export class FinanceService {
  private static async nextSequence(tenantId: string, field: 'receiptSequence' | 'invoiceSequence' | 'voucherSequence' | 'refundSequence' | 'poSequence' | 'expenseSequence') {
    const doc = await FinanceSettingsModel.findOneAndUpdate(
      { tenantId },
      { $inc: { [field]: 1 } },
      { new: true, upsert: true }
    ).setOptions({ tenantContext: { tenantId } });
    return Number((doc as any)[field] || 1001);
  }

  private static async logAudit(ctx: FinanceActorContext, module: string, action: string, targetId: string, details: string) {
    await FinanceAuditLogModel.create({
      tenantId: ctx.tenantId,
      timestamp: new Date().toISOString(),
      actor: ctx.email,
      actorRole: ctx.role,
      module,
      action,
      targetId,
      details,
    });
  }

  static async getOrCreateSettings(tenantId: string) {
    let doc = await FinanceSettingsModel.findOne({ tenantId }).setOptions({ tenantContext: { tenantId } });
    if (!doc) {
      doc = await FinanceSettingsModel.create({ tenantId });
    }
    return plain(doc);
  }

  static async updateSettings(ctx: FinanceActorContext, patch: Record<string, any>) {
    if (!APPROVER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Only Owner or Principal/Admin can modify Finance Settings.');
    }
    await this.getOrCreateSettings(ctx.tenantId);
    const updated = await FinanceSettingsModel.findOneAndUpdate(
      { tenantId: ctx.tenantId },
      { $set: patch },
      { new: true }
    ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
    await this.logAudit(ctx, 'SETTINGS', 'SETTINGS_UPDATED', ctx.tenantId, 'Updated institutional finance configuration.');
    return plain(updated);
  }

  // ==========================================
  // 1. FEE HEADS, PLANS & BATCH INVOICING
  // ==========================================

  static async listFeeHeads(tenantId: string) {
    const docs = await FeeHeadModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } });
    return docs.map((d) => plain(d));
  }

  static async upsertFeeHead(ctx: FinanceActorContext, body: any) {
    if (!FINANCE_MANAGER_ROLES.has(ctx.role) || ctx.isCounterClerk) {
      throw new ForbiddenError('Fee Counter Clerk cannot alter institutional fee structures.');
    }
    const parsed = CreateFeeHeadSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid Fee Head fields', parsed.error.flatten());
    const doc = await FeeHeadModel.findOneAndUpdate(
      { tenantId: ctx.tenantId, code: parsed.data.code },
      { $set: { ...parsed.data, effectiveFrom: body.effectiveFrom || new Date().toISOString().slice(0, 10), active: true } },
      { new: true, upsert: true }
    ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
    await this.logAudit(ctx, 'FEE_STRUCTURE', 'FEE_HEAD_UPSERT', doc._id.toString(), `Saved Fee Head ${parsed.data.code} (${parsed.data.name})`);
    return plain(doc);
  }

  static async generateBatchInvoices(ctx: FinanceActorContext, body: any) {
    if (!FINANCE_MANAGER_ROLES.has(ctx.role) || ctx.isCounterClerk) {
      throw new ForbiddenError('Insufficient permission to batch generate invoices.');
    }
    const parsed = BatchGenerateInvoicesSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid batch invoice criteria', parsed.error.flatten());
    const settings = await this.getOrCreateSettings(ctx.tenantId);

    const accounts = await StudentFeeAccountModel.find({
      tenantId: ctx.tenantId,
      ...(parsed.data.streamFilter !== 'ALL' ? { stream: parsed.data.streamFilter } : {}),
      ...(parsed.data.scholarType === 'HOSTELLER' ? { isHosteller: true } : parsed.data.scholarType === 'DAY_SCHOLAR' ? { isHosteller: false } : {}),
      ...(parsed.data.hostelBlockId !== 'ALL' ? { hostelBlockId: parsed.data.hostelBlockId } : {}),
    }).setOptions({ tenantContext: { tenantId: ctx.tenantId } });

    const created: any[] = [];
    const skipped: string[] = [];

    for (const acc of accounts) {
      const existing = await FeeInvoiceModel.findOne({
        tenantId: ctx.tenantId,
        studentId: acc.studentId,
        cycleKey: parsed.data.cycleKey,
        status: { $ne: 'CANCELLED' },
      }).setOptions({ tenantContext: { tenantId: ctx.tenantId } });

      if (existing) {
        skipped.push(acc.studentId);
        continue;
      }

      const seq = await this.nextSequence(ctx.tenantId, 'invoiceSequence');
      const invoiceNo = `${settings.invoicePrefix}-${seq}`;
      const lineItems = Array.isArray(body.lineItems) && body.lineItems.length > 0 ? body.lineItems : [];
      const totalAmt = roundMoney(lineItems.reduce((s: number, l: any) => s + Number(l.netAmount || l.grossAmount || 0), 0));
      if (totalAmt <= 0) {
        skipped.push(acc.studentId);
        continue;
      }

      const inv = await FeeInvoiceModel.create({
        tenantId: ctx.tenantId,
        invoiceNo,
        cycleKey: parsed.data.cycleKey,
        kind: 'BULK',
        studentId: acc.studentId,
        studentName: acc.studentName,
        rollNo: acc.rollNo,
        academicYear: settings.academicYear,
        termLabel: parsed.data.termLabel,
        feePlanId: parsed.data.feePlanId,
        currency: settings.currency,
        issueDate: parsed.data.issueDate,
        dueDate: parsed.data.dueDate,
        lineItems,
        grossAmount: totalAmt,
        concessionAmount: 0,
        taxAmount: 0,
        lateFineAmount: 0,
        totalAmount: totalAmt,
        paidAmount: 0,
        balanceAmount: totalAmt,
        status: 'ISSUED',
        createdBy: ctx.email,
      });

      const newOut = fromMinorUnits(toMinorUnits(acc.totalOutstanding) + toMinorUnits(totalAmt));
      await StudentFeeAccountModel.findOneAndUpdate(
        { _id: acc._id, tenantId: ctx.tenantId },
        {
          $inc: { totalDemand: totalAmt, totalBilled: totalAmt, totalOutstanding: totalAmt, versionLock: 1 },
          $set: { status: acc.totalCollected > 0 ? 'PARTIAL' : 'PENDING', nextDueDate: parsed.data.dueDate },
        }
      ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });

      await StudentLedgerEntryModel.create({
        tenantId: ctx.tenantId,
        studentId: acc.studentId,
        academicYear: settings.academicYear,
        date: parsed.data.issueDate,
        voucherNo: invoiceNo,
        entryType: 'INVOICE',
        feeHeadName: parsed.data.termLabel,
        debit: totalAmt,
        credit: 0,
        runningBalance: newOut,
        status: 'POSTED',
        sourceDocId: inv._id.toString(),
        createdBy: ctx.email,
      });

      await OutboxService.recordEvent({
        tenantId: ctx.tenantId,
        eventType: 'finance.invoice.issued',
        routingKey: 'finance.invoice.issued',
        payload: { invoiceId: inv._id.toString(), invoiceNo, studentId: acc.studentId, totalAmount: totalAmt },
      });

      created.push(plain(inv));
    }

    await this.logAudit(ctx, 'INVOICING', 'BATCH_GENERATE', parsed.data.cycleKey, `Created ${created.length} invoices; skipped ${skipped.length}`);
    return { createdCount: created.length, skippedCount: skipped.length, created };
  }

  // ==========================================
  // 2. IDEMPOTENT PAYMENT COLLECTION & SPLIT ALLOCATION
  // ==========================================

  static async collectPayment(ctx: FinanceActorContext, body: any) {
    const parsed = CollectPaymentSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid payment request', parsed.error.flatten());
    const data = parsed.data;
    const settings = await this.getOrCreateSettings(ctx.tenantId);

    const todayDate = new Date().toISOString().slice(0, 10);
    if (Array.isArray(settings.lockedDayCloseDates) && settings.lockedDayCloseDates.includes(todayDate)) {
      throw new ConflictError(`Day Register for ${todayDate} is LOCKED. Unlock with authorization before posting.`);
    }

    // Strict Idempotency Check
    const existingDup = await PaymentTransactionModel.findOne({
      tenantId: ctx.tenantId,
      idempotencyKey: data.idempotencyKey,
    }).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
    if (existingDup) {
      return { duplicate: true, payment: plain(existingDup) };
    }

    const account = await StudentFeeAccountModel.findOne({
      tenantId: ctx.tenantId,
      studentId: data.studentId,
    }).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
    if (!account) throw new NotFoundError('Student fee account not found');

    const openInvoicesDocs = await FeeInvoiceModel.find({
      tenantId: ctx.tenantId,
      studentId: data.studentId,
      status: { $ne: 'CANCELLED' },
    }).setOptions({ tenantContext: { tenantId: ctx.tenantId } });

    const allocResult = allocatePaymentAcrossInvoices({
      amount: data.amount,
      invoices: openInvoicesDocs.map((d) => plain(d)),
      manualAllocations: data.allocations,
    });
    if (!allocResult.ok) throw new ValidationError(allocResult.error || 'Allocation error');

    const receiptSeq = await this.nextSequence(ctx.tenantId, 'receiptSequence');
    const voucherSeq = await this.nextSequence(ctx.tenantId, 'voucherSequence');
    const receiptNo = `${settings.receiptPrefix}-${receiptSeq}`;
    const voucherNo = `${settings.voucherPrefix}-${voucherSeq}`;
    const qrToken = generateReceiptVerificationToken(ctx.tenantId, receiptNo, data.amount, data.studentId);

    const isPendingClearance = data.mode === 'CHEQUE' || data.mode === 'DD';
    const txnStatus = isPendingClearance ? 'PENDING_CLEARANCE' : 'SUCCESSFUL';

    const journalLines: IJournalLine[] = [
      {
        glAccountId: data.mode === 'CASH' ? 'gl-cash' : 'gl-bank',
        glAccountCode: data.mode === 'CASH' ? '1001' : '1002',
        glAccountName: data.mode === 'CASH' ? 'Cash in Hand' : 'Institutional Bank Account',
        debit: data.amount,
        credit: 0,
      },
      {
        glAccountId: 'gl-receivables',
        glAccountCode: '1100',
        glAccountName: 'Student Fee Receivables',
        debit: 0,
        credit: data.amount,
      },
    ];
    const journalBuild = buildBalancedJournalEntry({
      id: `jrnl-${voucherSeq}`,
      tenantId: ctx.tenantId,
      voucherNo,
      voucherType: 'RECEIPT',
      entryDate: todayDate,
      sourceModule: 'FEE_PAYMENT',
      sourceDocId: receiptNo,
      narration: `Fee receipt ${receiptNo} for ${account.studentName} (${account.rollNo}) via ${data.mode}`,
      lines: journalLines,
      postedBy: ctx.email,
    });

    let journalDocId: string | undefined;
    if (!isPendingClearance && journalBuild.ok && journalBuild.entry) {
      const createdJ = await JournalEntryModel.create({ ...journalBuild.entry, tenantId: ctx.tenantId });
      journalDocId = createdJ._id.toString();
    }

    const paymentDoc = await PaymentTransactionModel.create({
      tenantId: ctx.tenantId,
      idempotencyKey: data.idempotencyKey,
      receiptNo,
      voucherNo,
      studentId: account.studentId,
      studentName: account.studentName,
      rollNo: account.rollNo,
      parentName: account.parentName,
      source: body.source || 'COUNTER',
      currency: settings.currency,
      mode: data.mode,
      amount: roundMoney(data.amount),
      allocatedAmount: allocResult.allocatedAmount,
      unallocatedAdvance: allocResult.unallocatedAdvance,
      allocations: allocResult.allocations,
      referenceNo: data.referenceNo,
      bankAccountId: data.bankAccountId,
      bankName: data.bankName,
      chequeNo: data.chequeNo,
      instrumentDate: data.instrumentDate,
      clearanceStatus: isPendingClearance ? 'PENDING' : undefined,
      gatewayReconciled: false,
      status: txnStatus,
      refundedAmount: 0,
      collectedBy: ctx.email,
      collectedAt: new Date().toISOString(),
      qrVerificationToken: qrToken,
      journalEntryId: journalDocId,
    });

    // Apply invoice & account ledger updates only if cleared/instant (Cheque remains pending until cleared!)
    if (!isPendingClearance) {
      for (const invDoc of openInvoicesDocs) {
        const appliedForInv = allocResult.allocations.filter((a) => a.invoiceId === invDoc._id.toString());
        if (appliedForInv.length === 0) continue;
        const sumApplied = appliedForInv.reduce((s, a) => s + a.amountApplied, 0);
        const nextPaid = fromMinorUnits(toMinorUnits(invDoc.paidAmount) + toMinorUnits(sumApplied));
        const nextBal = Math.max(0, fromMinorUnits(toMinorUnits(invDoc.totalAmount) - toMinorUnits(nextPaid)));
        const nextStatus = nextBal === 0 ? 'PAID' : 'PARTIAL';
        await FeeInvoiceModel.findOneAndUpdate(
          { _id: invDoc._id, tenantId: ctx.tenantId },
          { $set: { paidAmount: nextPaid, balanceAmount: nextBal, status: nextStatus }, $inc: { versionLock: 1 } }
        ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
      }

      const nextCollected = fromMinorUnits(toMinorUnits(account.totalCollected) + toMinorUnits(data.amount));
      const nextOutstanding = Math.max(0, fromMinorUnits(toMinorUnits(account.totalOutstanding) - toMinorUnits(allocResult.allocatedAmount)));
      const nextAdvance = fromMinorUnits(toMinorUnits(account.advanceCredit) + toMinorUnits(allocResult.unallocatedAdvance));
      await StudentFeeAccountModel.findOneAndUpdate(
        { _id: account._id, tenantId: ctx.tenantId },
        {
          $set: {
            totalCollected: nextCollected,
            totalOutstanding: nextOutstanding,
            advanceCredit: nextAdvance,
            lastPaymentDate: todayDate,
            status: nextOutstanding === 0 ? 'PAID' : 'PARTIAL',
          },
          $inc: { versionLock: 1 },
        }
      ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });

      await StudentLedgerEntryModel.create({
        tenantId: ctx.tenantId,
        studentId: account.studentId,
        academicYear: account.academicYear,
        date: todayDate,
        voucherNo: receiptNo,
        entryType: 'PAYMENT',
        feeHeadName: allocResult.allocations.map((a) => a.feeHeadName).join(', ') || 'Advance Credit',
        debit: 0,
        credit: data.amount,
        runningBalance: nextOutstanding,
        paymentMode: data.mode,
        reference: data.referenceNo,
        status: 'POSTED',
        sourceDocId: paymentDoc._id.toString(),
        journalEntryId: journalDocId,
        createdBy: ctx.email,
      });

      await OutboxService.recordEvent({
        tenantId: ctx.tenantId,
        eventType: 'finance.receipt.issued',
        routingKey: 'finance.receipt.issued',
        payload: { receiptNo, studentId: account.studentId, amount: data.amount, mode: data.mode },
      });
    }

    await this.logAudit(ctx, 'PAYMENT', 'COLLECT_PAYMENT', paymentDoc._id.toString(), `Receipt ${receiptNo} (${txnStatus}) for ${account.rollNo}`);
    return { duplicate: false, payment: plain(paymentDoc) };
  }

  // ==========================================
  // 3. MAKER-CHECKER CONCESSIONS & REFUNDS
  // ==========================================

  static async reviewRefund(ctx: FinanceActorContext, refundId: string, approve: boolean, reason?: string) {
    if (!APPROVER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Only Principal or Owner/Trustee can approve refund payouts.');
    }
    const refund = await RefundVoucherModel.findOne({ _id: refundId, tenantId: ctx.tenantId }).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
    if (!refund) throw new NotFoundError('Refund voucher not found');
    if (refund.requestedBy === ctx.email) {
      throw new ForbiddenError('Maker-Checker violation: requester cannot approve their own refund voucher.');
    }
    const noDuesEval = evaluateNoDuesRefund(refund.grossEligibleAmount, refund.noDuesItems || []);
    if (approve && !noDuesEval.allCleared) {
      throw new ConflictError('All No-Dues departments must clear before refund approval.');
    }
    const updated = await RefundVoucherModel.findOneAndUpdate(
      { _id: refundId, tenantId: ctx.tenantId },
      {
        $set: {
          status: approve ? 'APPROVED' : 'REJECTED',
          approvedBy: ctx.email,
          totalDeductions: noDuesEval.totalDeductions,
          netRefundAmount: noDuesEval.netRefundAmount,
          rejectionReason: approve ? undefined : reason || 'Rejected by approver',
        },
      },
      { new: true }
    ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });

    await this.logAudit(ctx, 'REFUND', approve ? 'REFUND_APPROVED' : 'REFUND_REJECTED', refundId, `Net refund ${noDuesEval.netRefundAmount}`);
    return plain(updated);
  }

  // ==========================================
  // 4. ACCOUNTING STATEMENTS, RECON & TALLY XML
  // ==========================================

  static async getFinancialStatements(tenantId: string) {
    const [accountsDocs, journalDocs] = await Promise.all([
      GLAccountModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } }),
      JournalEntryModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } }),
    ]);
    return computeFinancialStatements(
      accountsDocs.map((d) => plain(d)),
      journalDocs.map((d) => plain(d))
    );
  }

  static async postManualJournal(ctx: FinanceActorContext, body: any) {
    if (!FINANCE_MANAGER_ROLES.has(ctx.role) || ctx.isCounterClerk) {
      throw new ForbiddenError('Fee Counter Clerk cannot post manual journal entries.');
    }
    const parsed = CreateJournalEntrySchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid journal entry', parsed.error.flatten());
    const settings = await this.getOrCreateSettings(ctx.tenantId);
    const fiscalPeriod = parsed.data.entryDate.slice(0, 7);
    if (Array.isArray(settings.lockedFiscalPeriods) && settings.lockedFiscalPeriods.includes(fiscalPeriod)) {
      throw new ConflictError(`Fiscal period ${fiscalPeriod} is LOCKED.`);
    }

    const seq = await this.nextSequence(ctx.tenantId, 'voucherSequence');
    const voucherNo = `${settings.voucherPrefix}-${seq}`;
    const built = buildBalancedJournalEntry({
      id: `jv-${seq}`,
      tenantId: ctx.tenantId,
      voucherNo,
      voucherType: parsed.data.voucherType,
      entryDate: parsed.data.entryDate,
      sourceModule: 'MANUAL_JOURNAL',
      sourceDocId: voucherNo,
      narration: parsed.data.narration,
      lines: parsed.data.lines,
      postedBy: ctx.email,
    });
    if (!built.ok || !built.entry) throw new ValidationError(built.error || 'Journal validation failed');

    const created = await JournalEntryModel.create({ ...built.entry, tenantId: ctx.tenantId });
    await this.logAudit(ctx, 'GENERAL_LEDGER', 'JOURNAL_POSTED', created._id.toString(), `Posted ${voucherNo}: ${parsed.data.narration}`);
    return plain(created);
  }

  static async exportTallyXml(ctx: FinanceActorContext, fromDate?: string, toDate?: string) {
    const settings = await this.getOrCreateSettings(ctx.tenantId);
    const query: Record<string, any> = { tenantId: ctx.tenantId };
    if (fromDate || toDate) {
      query.entryDate = {};
      if (fromDate) query.entryDate.$gte = fromDate;
      if (toDate) query.entryDate.$lte = toDate;
    }
    const journalDocs = await JournalEntryModel.find(query).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
    const xml = generateTallyPrimeXml({
      companyName: settings.institutionName,
      currency: settings.currency,
      journals: journalDocs.map((d) => plain(d)),
    });
    return { voucherCount: journalDocs.length, xml };
  }

  static async getDashboardSummary(tenantId: string) {
    const [accounts, invoices, payments, bills, budgets, shifts] = await Promise.all([
      StudentFeeAccountModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } }),
      FeeInvoiceModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } }),
      PaymentTransactionModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } }),
      ExpenseBillModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } }),
      BudgetAllocationModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } }),
      CashierShiftModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } }),
    ]);
    const today = new Date().toISOString().slice(0, 10);
    return {
      studentAccountsCount: accounts.length,
      totalBilled: roundMoney(accounts.reduce((s, a) => s + a.totalBilled, 0)),
      totalCollected: roundMoney(accounts.reduce((s, a) => s + a.totalCollected, 0)),
      totalOutstanding: roundMoney(accounts.reduce((s, a) => s + a.totalOutstanding, 0)),
      totalOperatingExpenses: roundMoney(bills.filter((b: any) => b.status !== 'REJECTED').reduce((s: number, b: any) => s + b.netPayable, 0)),
      totalVendorPayables: roundMoney(bills.filter((b: any) => !['PAID', 'REJECTED'].includes(b.status)).reduce((s: number, b: any) => s + b.balanceAmount, 0)),
      receivablesAgeing: computeReceivablesAgeing(invoices.map((i) => plain(i)), today),
      paymentsCount: payments.length,
      budgetsCount: budgets.length,
      openShiftsCount: shifts.filter((s: any) => s.status === 'OPEN').length,
      budgetMetrics: budgets.map((b: any) => computeBudgetStatus(plain(b), [], bills.map((eb) => plain(eb)))),
      activeShiftsSummary: shifts.slice(0, 5).map((s: any) => ({ ...plain(s), expectedCash: computeCashierShiftExpectedCash(plain(s)) })),
    };
  }

  static async reconcileBankStatement(ctx: FinanceActorContext, bankAccountId: string) {
    const [lines, payments, bills] = await Promise.all([
      BankStatementLineModel.find({ tenantId: ctx.tenantId, bankAccountId }).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
      PaymentTransactionModel.find({ tenantId: ctx.tenantId }).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
      ExpenseBillModel.find({ tenantId: ctx.tenantId }).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
    ]);
    const matched = autoMatchBankStatement(
      lines.map((l) => plain(l)),
      payments.map((p) => plain(p)),
      bills.map((b) => plain(b))
    );
    for (const m of matched) {
      await BankStatementLineModel.findOneAndUpdate(
        { _id: m.id, tenantId: ctx.tenantId },
        { $set: { matchStatus: m.matchStatus, matchedDocType: m.matchedDocType, matchedDocId: m.matchedDocId, confidenceScore: m.confidenceScore } }
      ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
    }
    return matched;
  }

  static async listPaginatedAccounts(tenantId: string, page = 1, limit = 25, search = '') {
    const safeLimit = Math.min(Math.max(limit, 1), 100);
    const skip = (Math.max(page, 1) - 1) * safeLimit;
    const filter: Record<string, any> = { tenantId };
    if (search.trim()) {
      const rx = new RegExp(search.trim(), 'i');
      filter.$or = [{ studentName: rx }, { rollNo: rx }, { admissionNo: rx }, { parentPhone: rx }];
    }
    const [docs, total] = await Promise.all([
      StudentFeeAccountModel.find(filter).sort({ rollNo: 1 }).skip(skip).limit(safeLimit).setOptions({ tenantContext: { tenantId } }),
      StudentFeeAccountModel.countDocuments(filter),
    ]);
    return { items: docs.map((d) => plain(d)), total, page, limit: safeLimit };
  }
}
