import {
  allocatePaymentAcrossInvoices,
  autoMatchBankStatement,
  BatchGenerateInvoicesSchema,
  buildAccountLedgerRegister,
  buildBalancedJournalEntry,
  CancelInvoiceCreditNoteSchema,
  CancelReceiptSchema,
  ChequeClearanceActionSchema,
  CollectPaymentSchema,
  computeAccountsReceivableAnalytics,
  computeBudgetStatus,
  computeCashierShiftExpectedCash,
  computeFinancialStatements,
  computeFinancialIntelligenceSummary,
  computeInventoryValuation,
  computeLateFineAmount,
  computeMessAnalytics,
  computeMonthlyAssetDepreciation,
  computeMultiCampusSummary,
  computeReceivablesAgeing,
  computeStatutoryTaxSummary,
  computeTransportRouteProfitability,
  CreateCollectionFollowUpSchema,
  CreateConcessionRequestSchema,
  CreateExpenseBillSchema,
  CreateFeeDisputeSchema,
  CreateFeeHeadSchema,
  CreateFinancialYearSchema,
  CreateFixedAssetSchema,
  CreateGrantDonationSchema,
  CreateJournalEntrySchema,
  evaluateNoDuesRefund,
  fromMinorUnits,
  generateReceiptVerificationToken,
  generateTallyPrimeXml,
  HostelChargeSchema,
  IJournalLine,
  ILateFineRule,
  InventoryMovementSchema,
  IPermission,
  IssueSingleInvoiceSchema,
  MessDiningLogSchema,
  PayExpenseBillSchema,
  RecordDepositSchema,
  ResolveFeeDisputeSchema,
  ReverseJournalSchema,
  ReviewConcessionSchema,
  roundMoney,
  RunDepreciationSchema,
  seedDefaultIndianInstitutionCoA,
  seedFinancialYearWithPeriods,
  SettleDepositSchema,
  toMinorUnits,
  UpdateCommitmentStatusSchema,
  UpdatePeriodStatusSchema,
  UpsertFeePlanSchema,
  UpsertGLAccountSchema,
  UpsertInventoryItemSchema,
  UpsertScholarshipSchemeSchema,
  UpsertStudentFeeAccountSchema,
  UpsertTransportRouteSchema,
  UpsertVendorSchema,
  UserRole,
  UtilizeGrantSchema,
} from '@businessos/shared';
import {
  AccountingPeriodModel,
  BankAccountModel,
  BankStatementLineModel,
  BudgetAllocationModel,
  CashierShiftModel,
  CollectionFollowUpModel,
  ConcessionRequestModel,
  DepositLedgerModel,
  ExpenseBillModel,
  FeeDisputeModel,
  FeeHeadModel,
  FeeInvoiceModel,
  FeePlanModel,
  FinanceAuditLogModel,
  FinanceSettingsModel,
  FinancialYearModel,
  FixedAssetModel,
  GLAccountModel,
  GrantDonationModel,
  HostelBillingModel,
  InventoryItemModel,
  JournalEntryModel,
  MessDiningLogModel,
  PaymentTransactionModel,
  PayrollRunModel,
  RefundVoucherModel,
  ScholarshipSchemeModel,
  StudentFeeAccountModel,
  StudentLedgerEntryModel,
  TransportRouteLedgerModel,
  VendorAccountModel,
} from '../../database/models/finance.model';
import { ClientSession } from 'mongoose';
import { OutboxService } from '../../messaging/rabbitmq/outbox.service';
import { applySession, runInDbTransaction } from '../../common/utils/db-transaction';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../common/errors/app-error';

export interface FinanceActorContext {
  tenantId: string;
  userId: string;
  email: string;
  role: UserRole;
  branchId?: string;
  permissions?: IPermission[];
  isCounterClerk?: boolean;
}

const FINANCE_MANAGER_ROLES = new Set<UserRole>([UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN, UserRole.MANAGER]);
const APPROVER_ROLES = new Set<UserRole>([UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN]);

async function createWithSession<T>(modelObj: any, doc: Record<string, any>, session: ClientSession | null): Promise<T> {
  if (session) {
    const [created] = await modelObj.create([doc], { session });
    return created as T;
  }
  return (await modelObj.create(doc)) as T;
}

function computeIndianFiscalYearCode(entryDate: string): string {
  const year = Number(entryDate.slice(0, 4)) || new Date().getFullYear();
  const month = Number(entryDate.slice(5, 7)) || 4;
  const startYear = month >= 4 ? year : year - 1;
  return `FY${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
}

function defaultCreditGLForFeeCategory(category?: string): { code: string; name: string } {
  switch (category) {
    case 'ADMISSION':
      return { code: '4001', name: 'Admission Fees' };
    case 'EXAMINATION':
      return { code: '4004', name: 'Examination Fees' };
    case 'RESIDENTIAL':
      return { code: '4010', name: 'Hostel Accommodation Fees' };
    case 'MESS':
      return { code: '4011', name: 'Mess & Dining Fees' };
    case 'TRANSPORT':
      return { code: '4012', name: 'Transport Route Fees' };
    case 'DEPOSIT':
      return { code: '2010', name: 'Security Deposits Payable' };
    case 'FINE':
    case 'OTHER':
      return { code: '4090', name: 'Other Student & Misc Fees' };
    default:
      return { code: '4003', name: 'Tuition Fees' };
  }
}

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

  static async ensurePeriodWritable(tenantId: string, entryDate: string) {
    const periodKey = entryDate.slice(0, 7);
    const [settings, period] = await Promise.all([
      this.getOrCreateSettings(tenantId),
      AccountingPeriodModel.findOne({ tenantId, periodKey }).setOptions({ tenantContext: { tenantId } }),
    ]);

    if (period && (period.status === 'CLOSED' || period.status === 'SOFT_LOCKED')) {
      throw new ConflictError(`Accounting period ${period.label} (${periodKey}) is ${period.status}.`);
    }
    if (Array.isArray(settings.lockedFiscalPeriods) && settings.lockedFiscalPeriods.includes(periodKey)) {
      throw new ConflictError(`Fiscal period ${periodKey} is LOCKED.`);
    }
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
    await this.ensurePeriodWritable(ctx.tenantId, parsed.data.issueDate);
    const settings = await this.getOrCreateSettings(ctx.tenantId);

    const planDoc = parsed.data.feePlanId
      ? await FeePlanModel.findOne({ _id: parsed.data.feePlanId, tenantId: ctx.tenantId }).setOptions({
          tenantContext: { tenantId: ctx.tenantId },
        })
      : null;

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

      const rawItems =
        Array.isArray(body.lineItems) && body.lineItems.length > 0
          ? body.lineItems
          : Array.isArray(planDoc?.items)
          ? planDoc!.items.map((it: any, idx: number) => ({
              id: `bli-${Date.now()}-${idx}`,
              feeHeadId: it.feeHeadId,
              feeHeadCode: it.feeHeadCode,
              feeHeadName: it.feeHeadName,
              category: it.category,
              description: it.feeHeadName,
              grossAmount: roundMoney(it.amount),
              concessionAmount: 0,
              taxAmount: roundMoney((Number(it.amount || 0) * Number(it.taxRatePct || 0)) / 100),
              netAmount: roundMoney(Number(it.amount || 0) + (Number(it.amount || 0) * Number(it.taxRatePct || 0)) / 100),
              paidAmount: 0,
              balanceAmount: roundMoney(Number(it.amount || 0) + (Number(it.amount || 0) * Number(it.taxRatePct || 0)) / 100),
              glAccountId: `gl-${defaultCreditGLForFeeCategory(it.category).code}`,
            }))
          : [];

      const totalAmt = roundMoney(rawItems.reduce((s: number, l: any) => s + Number(l.netAmount || l.grossAmount || 0), 0));
      if (totalAmt <= 0) {
        skipped.push(acc.studentId);
        continue;
      }

      const seq = await this.nextSequence(ctx.tenantId, 'invoiceSequence');
      const vchSeq = await this.nextSequence(ctx.tenantId, 'voucherSequence');
      const invoiceNo = `${settings.invoicePrefix}-${seq}`;
      const voucherNo = `${settings.voucherPrefix}-${vchSeq}`;

      const creditByGL: Record<string, { code: string; name: string; minor: number }> = {};
      for (const l of rawItems) {
        const cr = defaultCreditGLForFeeCategory(l.category);
        if (!creditByGL[cr.code]) creditByGL[cr.code] = { ...cr, minor: 0 };
        creditByGL[cr.code].minor += toMinorUnits(Number(l.netAmount || l.grossAmount || 0));
      }

      const builtJ = buildBalancedJournalEntry({
        id: `jrnl-binv-${seq}`,
        tenantId: ctx.tenantId,
        voucherNo,
        voucherType: 'SALES',
        entryDate: parsed.data.issueDate,
        sourceModule: 'FEE_INVOICE',
        sourceDocId: invoiceNo,
        narration: `Batch invoice ${invoiceNo} (${parsed.data.termLabel}) for ${acc.studentName}`,
        lines: [
          { glAccountId: 'gl-receivables', glAccountCode: '1100', glAccountName: 'Student Fee Receivables', debit: totalAmt, credit: 0 },
          ...Object.values(creditByGL).map((c) => ({
            glAccountId: `gl-${c.code}`,
            glAccountCode: c.code,
            glAccountName: c.name,
            debit: 0,
            credit: fromMinorUnits(c.minor),
          })),
        ],
        postedBy: ctx.email,
      });

      const inv = await runInDbTransaction(async (session) => {
        let jId: string | undefined;
        if (builtJ.ok && builtJ.entry) {
          const jDoc: any = await createWithSession(
            JournalEntryModel,
            {
              ...builtJ.entry,
              tenantId: ctx.tenantId,
              postingDate: parsed.data.issueDate,
              financialYear: computeIndianFiscalYearCode(parsed.data.issueDate),
              approvalStatus: 'POSTED',
            },
            session
          );
          jId = jDoc._id.toString();
        }

        const createdInv: any = await createWithSession(
          FeeInvoiceModel,
          {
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
            lineItems: rawItems,
            grossAmount: totalAmt,
            concessionAmount: 0,
            taxAmount: 0,
            lateFineAmount: 0,
            totalAmount: totalAmt,
            paidAmount: 0,
            balanceAmount: totalAmt,
            status: 'ISSUED',
            createdBy: ctx.email,
          },
          session
        );

        const newOut = fromMinorUnits(toMinorUnits(acc.totalOutstanding) + toMinorUnits(totalAmt));
        await applySession(
          StudentFeeAccountModel.findOneAndUpdate(
            { _id: acc._id, tenantId: ctx.tenantId },
            {
              $inc: { totalDemand: totalAmt, totalBilled: totalAmt, totalOutstanding: totalAmt, versionLock: 1 },
              $set: { status: acc.totalCollected > 0 ? 'PARTIAL' : 'PENDING', nextDueDate: parsed.data.dueDate },
            }
          ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
          session
        );

        await createWithSession(
          StudentLedgerEntryModel,
          {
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
            sourceDocId: createdInv._id.toString(),
            journalEntryId: jId,
            createdBy: ctx.email,
          },
          session
        );

        return createdInv;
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
    await this.ensurePeriodWritable(ctx.tenantId, todayDate);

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

    const paymentDoc = await runInDbTransaction(async (session) => {
      let journalDocId: string | undefined;
      if (!isPendingClearance && journalBuild.ok && journalBuild.entry) {
        const createdJ: any = await createWithSession(
          JournalEntryModel,
          {
            ...journalBuild.entry,
            tenantId: ctx.tenantId,
            postingDate: todayDate,
            financialYear: computeIndianFiscalYearCode(todayDate),
            approvalStatus: 'POSTED',
          },
          session
        );
        journalDocId = createdJ._id.toString();
      }

      const createdPayment: any = await createWithSession(
        PaymentTransactionModel,
        {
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
        },
        session
      );

      // Apply invoice & account ledger updates only if cleared/instant (Cheque remains pending until cleared!)
      if (!isPendingClearance) {
        for (const invDoc of openInvoicesDocs) {
          const appliedForInv = allocResult.allocations.filter((a) => a.invoiceId === invDoc._id.toString());
          if (appliedForInv.length === 0) continue;
          const sumApplied = appliedForInv.reduce((s, a) => s + a.amountApplied, 0);
          const nextPaid = fromMinorUnits(toMinorUnits(invDoc.paidAmount) + toMinorUnits(sumApplied));
          const nextBal = Math.max(0, fromMinorUnits(toMinorUnits(invDoc.totalAmount) - toMinorUnits(nextPaid)));
          const nextStatus = nextBal === 0 ? 'PAID' : 'PARTIAL';
          await applySession(
            FeeInvoiceModel.findOneAndUpdate(
              { _id: invDoc._id, tenantId: ctx.tenantId },
              { $set: { paidAmount: nextPaid, balanceAmount: nextBal, status: nextStatus }, $inc: { versionLock: 1 } }
            ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
            session
          );
        }

        const nextCollected = fromMinorUnits(toMinorUnits(account.totalCollected) + toMinorUnits(data.amount));
        const nextOutstanding = Math.max(0, fromMinorUnits(toMinorUnits(account.totalOutstanding) - toMinorUnits(allocResult.allocatedAmount)));
        const nextAdvance = fromMinorUnits(toMinorUnits(account.advanceCredit) + toMinorUnits(allocResult.unallocatedAdvance));
        await applySession(
          StudentFeeAccountModel.findOneAndUpdate(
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
          ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
          session
        );

        await createWithSession(
          StudentLedgerEntryModel,
          {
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
            sourceDocId: createdPayment._id.toString(),
            journalEntryId: journalDocId,
            createdBy: ctx.email,
          },
          session
        );
      }

      return createdPayment;
    });

    if (!isPendingClearance) {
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

  // ==========================================
  // 4. CHART OF ACCOUNTS, FINANCIAL YEARS & PERIOD LOCKS
  // ==========================================

  static async listGLAccounts(tenantId: string, institutionScope: 'ALL' | 'EDUCATION' | 'RESIDENTIAL_COLLEGE' = 'RESIDENTIAL_COLLEGE') {
    let docs = await GLAccountModel.find({ tenantId }).sort({ code: 1 }).setOptions({ tenantContext: { tenantId } });
    if (docs.length === 0) {
      const seeds = seedDefaultIndianInstitutionCoA(tenantId, institutionScope);
      await GLAccountModel.insertMany(seeds);
      docs = await GLAccountModel.find({ tenantId }).sort({ code: 1 }).setOptions({ tenantContext: { tenantId } });
    }
    return docs.map((d) => plain(d));
  }

  static async upsertGLAccount(ctx: FinanceActorContext, body: any) {
    if (!FINANCE_MANAGER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Insufficient privileges to manage Chart of Accounts.');
    }
    const parsed = UpsertGLAccountSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid GL Account definition', parsed.error.flatten());
    const data = parsed.data;
    const normalBalance = data.normalBalance || (data.type === 'ASSET' || data.type === 'EXPENSE' ? 'DEBIT' : 'CREDIT');

    const updated = await GLAccountModel.findOneAndUpdate(
      { tenantId: ctx.tenantId, code: data.code },
      {
        $set: {
          name: data.name,
          type: data.type,
          groupName: data.groupName,
          parentAccountCode: data.parentAccountCode,
          normalBalance,
          description: data.description,
          institutionScope: data.institutionScope,
          branchId: data.branchId || ctx.branchId,
          openingBalance: roundMoney(data.openingBalance),
          active: data.active,
        },
        $setOnInsert: { systemManaged: false },
      },
      { new: true, upsert: true }
    ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });

    await this.logAudit(ctx, 'CHART_OF_ACCOUNTS', 'UPSERT_GL_ACCOUNT', updated._id.toString(), `Saved GL ${data.code} (${data.name})`);
    return plain(updated);
  }

  static async toggleGLAccountStatus(ctx: FinanceActorContext, accountId: string, active: boolean) {
    if (!APPROVER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Only Institution Admin/Owner can activate or deactivate ledger accounts.');
    }
    const acct = await GLAccountModel.findOne({ _id: accountId, tenantId: ctx.tenantId }).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
    if (!acct) throw new NotFoundError('GL Account not found');
    if (acct.systemManaged && ['1001', '1002', '1100'].includes(acct.code) && !active) {
      throw new ConflictError(`Core control account ${acct.code} (${acct.name}) cannot be deactivated.`);
    }
    const updated = await GLAccountModel.findOneAndUpdate(
      { _id: accountId, tenantId: ctx.tenantId },
      { $set: { active } },
      { new: true }
    ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });

    await this.logAudit(ctx, 'CHART_OF_ACCOUNTS', active ? 'ACTIVATE_GL_ACCOUNT' : 'DEACTIVATE_GL_ACCOUNT', accountId, `${acct.code} ${acct.name}`);
    return plain(updated);
  }

  static async listFinancialYearsAndPeriods(tenantId: string) {
    let fyDocs = await FinancialYearModel.find({ tenantId }).sort({ startDate: -1 }).setOptions({ tenantContext: { tenantId } });
    if (fyDocs.length === 0) {
      const now = new Date();
      const currentStartYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
      const seeded = seedFinancialYearWithPeriods({ tenantId, startYear: currentStartYear, isCurrent: true });
      const createdFy = await FinancialYearModel.create({ ...seeded.financialYear, tenantId });
      await AccountingPeriodModel.insertMany(
        seeded.periods.map((p) => ({ ...p, tenantId, financialYearId: createdFy._id.toString() }))
      );
      fyDocs = [createdFy];
    }
    const periodDocs = await AccountingPeriodModel.find({ tenantId }).sort({ periodKey: 1 }).setOptions({ tenantContext: { tenantId } });
    return {
      financialYears: fyDocs.map((d) => plain(d)),
      periods: periodDocs.map((d) => plain(d)),
    };
  }

  static async createFinancialYear(ctx: FinanceActorContext, body: any) {
    if (!APPROVER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Only Institution Admin/Owner can create Indian Financial Years.');
    }
    const parsed = CreateFinancialYearSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid financial year parameters', parsed.error.flatten());
    const seeded = seedFinancialYearWithPeriods({
      tenantId: ctx.tenantId,
      startYear: parsed.data.startYear,
      isCurrent: parsed.data.makeCurrent,
    });

    const existing = await FinancialYearModel.findOne({ tenantId: ctx.tenantId, code: seeded.financialYear.code }).setOptions({
      tenantContext: { tenantId: ctx.tenantId },
    });
    if (existing) throw new ConflictError(`Financial year ${seeded.financialYear.code} already exists.`);

    const result = await runInDbTransaction(async (session) => {
      if (parsed.data.makeCurrent) {
        await applySession(
          FinancialYearModel.updateMany({ tenantId: ctx.tenantId }, { $set: { isCurrent: false } }).setOptions({
            tenantContext: { tenantId: ctx.tenantId },
          }),
          session
        );
      }
      const createdFy: any = await createWithSession(FinancialYearModel, { ...seeded.financialYear, tenantId: ctx.tenantId }, session);
      const periodPayload = seeded.periods.map((p) => ({
        ...p,
        tenantId: ctx.tenantId,
        financialYearId: createdFy._id.toString(),
      }));
      if (session) {
        await AccountingPeriodModel.insertMany(periodPayload, { session });
      } else {
        await AccountingPeriodModel.insertMany(periodPayload);
      }
      return plain(createdFy);
    });

    await this.logAudit(ctx, 'FISCAL_YEAR', 'CREATE_FINANCIAL_YEAR', result.id, `Initialized ${seeded.financialYear.code}`);
    return result;
  }

  static async updatePeriodStatus(ctx: FinanceActorContext, periodId: string, body: any) {
    if (!APPROVER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Only Institution Admin/Owner can lock or unlock accounting periods.');
    }
    const parsed = UpdatePeriodStatusSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid period status', parsed.error.flatten());

    const period = await AccountingPeriodModel.findOne({ _id: periodId, tenantId: ctx.tenantId }).setOptions({
      tenantContext: { tenantId: ctx.tenantId },
    });
    if (!period) throw new NotFoundError('Accounting period not found');

    const nowIso = new Date().toISOString();
    const updated = await AccountingPeriodModel.findOneAndUpdate(
      { _id: periodId, tenantId: ctx.tenantId },
      {
        $set: {
          status: parsed.data.status,
          lockedBy: parsed.data.status === 'OPEN' ? undefined : ctx.email,
          lockedAt: parsed.data.status === 'OPEN' ? undefined : nowIso,
        },
      },
      { new: true }
    ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });

    if (parsed.data.status === 'OPEN') {
      await FinanceSettingsModel.findOneAndUpdate(
        { tenantId: ctx.tenantId },
        { $pull: { lockedFiscalPeriods: period.periodKey } }
      ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
    } else {
      await FinanceSettingsModel.findOneAndUpdate(
        { tenantId: ctx.tenantId },
        { $addToSet: { lockedFiscalPeriods: period.periodKey } }
      ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
    }

    await this.logAudit(ctx, 'FISCAL_YEAR', 'UPDATE_PERIOD_STATUS', periodId, `${period.periodKey} -> ${parsed.data.status}`);
    return plain(updated);
  }

  static async listJournals(
    tenantId: string,
    filters: { fromDate?: string; toDate?: string; voucherType?: string; fiscalPeriod?: string; accountCode?: string; limit?: number } = {}
  ) {
    const query: Record<string, any> = { tenantId };
    if (filters.voucherType && filters.voucherType !== 'ALL') query.voucherType = filters.voucherType;
    if (filters.fiscalPeriod) query.fiscalPeriod = filters.fiscalPeriod;
    if (filters.fromDate || filters.toDate) {
      query.entryDate = {};
      if (filters.fromDate) query.entryDate.$gte = filters.fromDate;
      if (filters.toDate) query.entryDate.$lte = filters.toDate;
    }
    if (filters.accountCode) {
      query['lines.glAccountCode'] = filters.accountCode;
    }
    const safeLimit = Math.min(Math.max(filters.limit || 200, 1), 500);
    const docs = await JournalEntryModel.find(query)
      .sort({ entryDate: -1, createdAt: -1 })
      .limit(safeLimit)
      .setOptions({ tenantContext: { tenantId } });
    return docs.map((d) => plain(d));
  }

  static async getAccountRegister(tenantId: string, accountCode: string, fromDate?: string, toDate?: string) {
    const accounts = await this.listGLAccounts(tenantId);
    const account = accounts.find((a) => a.code === accountCode || a.id === accountCode);
    if (!account) throw new NotFoundError(`GL Account ${accountCode} not found`);

    const journalDocs = await JournalEntryModel.find({ tenantId })
      .sort({ entryDate: 1, voucherNo: 1 })
      .setOptions({ tenantContext: { tenantId } });

    const register = buildAccountLedgerRegister({
      account,
      journals: journalDocs.map((d) => plain(d)),
      fromDate,
      toDate,
    });
    return { account, ...register };
  }

  static async getFinancialStatements(tenantId: string) {
    const [accounts, journalDocs] = await Promise.all([
      this.listGLAccounts(tenantId),
      JournalEntryModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } }),
    ]);
    return computeFinancialStatements(
      accounts,
      journalDocs.map((d) => plain(d))
    );
  }

  static async postManualJournal(ctx: FinanceActorContext, body: any) {
    if (!FINANCE_MANAGER_ROLES.has(ctx.role) || ctx.isCounterClerk) {
      throw new ForbiddenError('Only Finance Managers or Administrators can post manual journal/contra/note entries.');
    }
    const parsed = CreateJournalEntrySchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid journal entry', parsed.error.flatten());
    const settings = await this.getOrCreateSettings(ctx.tenantId);
    await this.ensurePeriodWritable(ctx.tenantId, parsed.data.entryDate);

    const created = await runInDbTransaction(async (session) => {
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

      return await createWithSession<any>(
        JournalEntryModel,
        {
          ...built.entry,
          tenantId: ctx.tenantId,
          postingDate: parsed.data.postingDate || new Date().toISOString().slice(0, 10),
          financialYear: parsed.data.financialYear || computeIndianFiscalYearCode(parsed.data.entryDate),
          branchId: parsed.data.branchId || ctx.branchId,
          approvalStatus: 'POSTED',
        },
        session
      );
    });

    await this.logAudit(ctx, 'GENERAL_LEDGER', 'JOURNAL_POSTED', created._id.toString(), `Posted ${created.voucherNo}: ${parsed.data.narration}`);
    return plain(created);
  }

  static async reverseJournalEntry(ctx: FinanceActorContext, journalId: string, body: any) {
    if (!APPROVER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Only Institution Admin/Owner can authorize journal reversals.');
    }
    const parsed = ReverseJournalSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid reversal request', parsed.error.flatten());

    const orig = await JournalEntryModel.findOne({ _id: journalId, tenantId: ctx.tenantId }).setOptions({
      tenantContext: { tenantId: ctx.tenantId },
    });
    if (!orig) throw new NotFoundError('Journal entry not found');
    if (orig.reversedByEntryId || orig.approvalStatus === 'REVERSED') {
      throw new ConflictError(`Journal ${orig.voucherNo} has already been reversed.`);
    }

    const reversalDate = parsed.data.reversalDate || new Date().toISOString().slice(0, 10);
    await this.ensurePeriodWritable(ctx.tenantId, reversalDate);
    const settings = await this.getOrCreateSettings(ctx.tenantId);

    const reversalLines: IJournalLine[] = (orig.lines || []).map((l: IJournalLine) => ({
      ...l,
      debit: roundMoney(l.credit),
      credit: roundMoney(l.debit),
      memo: `Reversal of ${orig.voucherNo}`,
    }));

    const reversalDoc = await runInDbTransaction(async (session) => {
      const seq = await this.nextSequence(ctx.tenantId, 'voucherSequence');
      const voucherNo = `${settings.voucherPrefix}-REV-${seq}`;
      const built = buildBalancedJournalEntry({
        id: `jv-rev-${seq}`,
        tenantId: ctx.tenantId,
        voucherNo,
        voucherType: 'JOURNAL',
        entryDate: reversalDate,
        sourceModule: 'REVERSAL',
        sourceDocId: orig._id.toString(),
        narration: `REVERSAL of ${orig.voucherNo}: ${parsed.data.reason}`,
        lines: reversalLines,
        postedBy: ctx.email,
      });
      if (!built.ok || !built.entry) throw new ValidationError(built.error || 'Reversal validation failed');

      const createdRev: any = await createWithSession(
        JournalEntryModel,
        {
          ...built.entry,
          tenantId: ctx.tenantId,
          postingDate: reversalDate,
          financialYear: computeIndianFiscalYearCode(reversalDate),
          reversalOfEntryId: orig._id.toString(),
          reversalReason: parsed.data.reason,
          approvalStatus: 'POSTED',
          locked: true,
        },
        session
      );

      await applySession(
        JournalEntryModel.findOneAndUpdate(
          { _id: orig._id, tenantId: ctx.tenantId },
          {
            $set: {
              reversedByEntryId: createdRev._id.toString(),
              reversalReason: parsed.data.reason,
              approvalStatus: 'REVERSED',
              locked: true,
            },
          }
        ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
        session
      );

      return createdRev;
    });

    await this.logAudit(ctx, 'GENERAL_LEDGER', 'JOURNAL_REVERSED', orig._id.toString(), `Reversed ${orig.voucherNo} via ${reversalDoc.voucherNo}: ${parsed.data.reason}`);
    return plain(reversalDoc);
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

  // ==========================================
  // 5. PRIORITY 2: FEE PLANS, INDIVIDUAL BILLING, CONCESSIONS & RECEIVABLES
  // ==========================================

  static async upsertStudentFeeAccount(ctx: FinanceActorContext, body: any) {
    if (!FINANCE_MANAGER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Insufficient privilege to create or update student fee profiles.');
    }
    const parsed = UpsertStudentFeeAccountSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid student fee profile', parsed.error.flatten());
    const d = parsed.data;
    const settings = await this.getOrCreateSettings(ctx.tenantId);

    const existing = await StudentFeeAccountModel.findOne({
      tenantId: ctx.tenantId,
      studentId: d.studentId,
      academicYear: d.academicYear,
    }).setOptions({ tenantContext: { tenantId: ctx.tenantId } });

    const totalDemand = roundMoney(d.totalDemand);
    const nextOutstanding = existing
      ? Math.max(
          0,
          fromMinorUnits(
            Math.max(toMinorUnits(existing.totalBilled), toMinorUnits(totalDemand)) -
              toMinorUnits(existing.totalConcessions) -
              toMinorUnits(existing.totalCollected)
          )
        )
      : totalDemand;

    const updated = await StudentFeeAccountModel.findOneAndUpdate(
      { tenantId: ctx.tenantId, studentId: d.studentId, academicYear: d.academicYear },
      {
        $set: {
          admissionNo: d.admissionNo,
          rollNo: d.rollNo,
          studentName: d.studentName,
          classOrYear: d.classOrYear,
          stream: d.stream,
          section: d.section,
          campusId: d.campusId || ctx.branchId,
          batchName: d.batchName,
          semester: d.semester,
          studentCategory: d.studentCategory,
          admissionCategory: d.admissionCategory,
          parentName: d.parentName,
          parentPhone: d.parentPhone,
          parentEmail: d.parentEmail,
          isHosteller: d.isHosteller,
          assignedFeePlanId: d.assignedFeePlanId,
          assignedFeePlanName: d.assignedFeePlanName,
          currency: settings.currency,
          totalDemand,
          totalOutstanding: nextOutstanding,
          status: nextOutstanding === 0 && totalDemand > 0 ? 'PAID' : existing?.totalCollected ? 'PARTIAL' : 'PENDING',
        },
        $setOnInsert: {
          totalConcessions: 0,
          totalBilled: totalDemand,
          totalCollected: 0,
          totalRefunded: 0,
          advanceCredit: 0,
          overdueAmount: 0,
          securityDepositHeld: 0,
        },
      },
      { new: true, upsert: true }
    ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });

    await this.logAudit(ctx, 'STUDENT_ACCOUNTS', 'UPSERT_STUDENT_ACCOUNT', updated._id.toString(), `${d.studentName} (${d.rollNo}) demand ${totalDemand}`);
    return plain(updated);
  }

  static async listFeePlans(tenantId: string) {
    const docs = await FeePlanModel.find({ tenantId }).sort({ createdAt: -1 }).setOptions({ tenantContext: { tenantId } });
    return docs.map((d) => plain(d));
  }

  static async upsertFeePlan(ctx: FinanceActorContext, body: any) {
    if (!FINANCE_MANAGER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Insufficient permission to configure institutional fee structures.');
    }
    const parsed = UpsertFeePlanSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid Fee Plan definition', parsed.error.flatten());
    const d = parsed.data;
    const settings = await this.getOrCreateSettings(ctx.tenantId);

    const totalMinor = d.items.reduce((sum, item) => {
      const baseMinor = toMinorUnits(item.amount);
      const taxMinor = Math.round((baseMinor * (item.taxRatePct || 0)) / 100);
      return sum + baseMinor + taxMinor;
    }, 0);
    const totalAnnualAmount = fromMinorUnits(totalMinor);

    const latest = await FeePlanModel.findOne({ tenantId: ctx.tenantId, code: d.code })
      .sort({ version: -1 })
      .setOptions({ tenantContext: { tenantId: ctx.tenantId } });

    const version = d.id && latest ? latest.version : latest ? latest.version + 1 : 1;
    const doc = await FeePlanModel.findOneAndUpdate(
      { tenantId: ctx.tenantId, code: d.code, version },
      {
        $set: {
          name: d.name,
          academicYear: d.academicYear,
          status: 'ACTIVE',
          currency: settings.currency,
          applicableStream: d.applicableStream,
          applicableClassOrYear: d.applicableClassOrYear,
          applicableSection: d.applicableSection,
          campusId: d.campusId || ctx.branchId,
          batchName: d.batchName,
          semester: d.semester,
          scholarType: d.scholarType,
          hostelBlockId: d.hostelBlockId,
          studentCategory: d.studentCategory,
          admissionCategory: d.admissionCategory,
          installmentFrequency: d.installmentFrequency,
          items: d.items,
          totalAnnualAmount,
          installments: d.installments,
          lateFineRule: d.lateFineRule,
          earlyPaymentDiscountPct: d.earlyPaymentDiscountPct,
          effectiveFrom: d.effectiveFrom || new Date().toISOString().slice(0, 10),
          createdBy: ctx.email,
        },
      },
      { new: true, upsert: true }
    ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });

    await this.logAudit(ctx, 'FEE_STRUCTURE', 'UPSERT_FEE_PLAN', doc._id.toString(), `Saved plan ${d.code} v${version} (${totalAnnualAmount})`);
    return plain(doc);
  }

  static async issueSingleInvoice(ctx: FinanceActorContext, body: any) {
    if (!FINANCE_MANAGER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Insufficient privilege to issue student invoices.');
    }
    const parsed = IssueSingleInvoiceSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid invoice payload', parsed.error.flatten());
    const d = parsed.data;
    const issueDate = d.issueDate || new Date().toISOString().slice(0, 10);
    await this.ensurePeriodWritable(ctx.tenantId, issueDate);
    const settings = await this.getOrCreateSettings(ctx.tenantId);

    const account = await StudentFeeAccountModel.findOne({
      tenantId: ctx.tenantId,
      studentId: d.studentId,
    }).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
    if (!account) throw new NotFoundError('Student fee account not found');

    const feeHeadDocs = await FeeHeadModel.find({
      tenantId: ctx.tenantId,
      _id: { $in: d.items.map((i) => i.feeHeadId) },
    }).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
    const headMap = new Map<string, any>(feeHeadDocs.map((h) => [h._id.toString(), plain<any>(h)]));

    let grossMinor = 0;
    let taxMinor = 0;
    const creditByGL: Record<string, { code: string; name: string; minor: number }> = {};

    const lineItems = d.items.map((item, idx) => {
      const head = headMap.get(item.feeHeadId);
      const amtMinor = toMinorUnits(item.amount);
      const taxPct = head?.taxApplicable ? Number(head.taxRatePct || 0) : 0;
      const lineTaxMinor = Math.round((amtMinor * taxPct) / 100);
      const netMinor = amtMinor + lineTaxMinor;
      grossMinor += amtMinor;
      taxMinor += lineTaxMinor;

      const crGL = defaultCreditGLForFeeCategory(head?.category);
      if (!creditByGL[crGL.code]) creditByGL[crGL.code] = { ...crGL, minor: 0 };
      creditByGL[crGL.code].minor += netMinor;

      return {
        id: `ili-${Date.now()}-${idx}`,
        feeHeadId: item.feeHeadId,
        feeHeadCode: head?.code || 'MISC',
        feeHeadName: item.description || head?.name || 'Academic Charge',
        category: head?.category || 'OTHER',
        description: item.description || head?.name || 'Fee Charge',
        grossAmount: fromMinorUnits(amtMinor),
        concessionAmount: 0,
        taxAmount: fromMinorUnits(lineTaxMinor),
        netAmount: fromMinorUnits(netMinor),
        paidAmount: 0,
        balanceAmount: fromMinorUnits(netMinor),
        glAccountId: head?.glAccountId || `gl-${crGL.code}`,
      };
    });

    const totalAmt = fromMinorUnits(grossMinor + taxMinor);
    const invSeq = await this.nextSequence(ctx.tenantId, 'invoiceSequence');
    const vchSeq = await this.nextSequence(ctx.tenantId, 'voucherSequence');
    const invoiceNo = `${settings.invoicePrefix}-${invSeq}`;
    const voucherNo = `${settings.voucherPrefix}-${vchSeq}`;
    const cycleKey = `SINGLE-${invoiceNo}`;

    const glLines: IJournalLine[] = [
      {
        glAccountId: 'gl-receivables',
        glAccountCode: '1100',
        glAccountName: 'Student Fee Receivables',
        debit: totalAmt,
        credit: 0,
      },
      ...Object.values(creditByGL).map((c) => ({
        glAccountId: `gl-${c.code}`,
        glAccountCode: c.code,
        glAccountName: c.name,
        debit: 0,
        credit: fromMinorUnits(c.minor),
      })),
    ];

    const builtJ = buildBalancedJournalEntry({
      id: `jrnl-inv-${invSeq}`,
      tenantId: ctx.tenantId,
      voucherNo,
      voucherType: 'SALES',
      entryDate: issueDate,
      sourceModule: 'FEE_INVOICE',
      sourceDocId: invoiceNo,
      narration: `Fee invoice ${invoiceNo} (${d.termLabel}) issued to ${account.studentName} (${account.rollNo})`,
      lines: glLines,
      postedBy: ctx.email,
    });

    const createdInvoice = await runInDbTransaction(async (session) => {
      let journalDocId: string | undefined;
      if (builtJ.ok && builtJ.entry) {
        const createdJ: any = await createWithSession(
          JournalEntryModel,
          {
            ...builtJ.entry,
            tenantId: ctx.tenantId,
            postingDate: issueDate,
            financialYear: computeIndianFiscalYearCode(issueDate),
            approvalStatus: 'POSTED',
          },
          session
        );
        journalDocId = createdJ._id.toString();
      }

      const inv: any = await createWithSession(
        FeeInvoiceModel,
        {
          tenantId: ctx.tenantId,
          invoiceNo,
          cycleKey,
          kind: d.kind,
          studentId: account.studentId,
          studentName: account.studentName,
          rollNo: account.rollNo,
          academicYear: account.academicYear,
          termLabel: d.termLabel,
          currency: settings.currency,
          issueDate,
          dueDate: d.dueDate,
          lineItems,
          grossAmount: fromMinorUnits(grossMinor),
          concessionAmount: 0,
          taxAmount: fromMinorUnits(taxMinor),
          lateFineAmount: 0,
          totalAmount: totalAmt,
          paidAmount: 0,
          balanceAmount: totalAmt,
          status: 'ISSUED',
          notes: d.notes,
          createdBy: ctx.email,
        },
        session
      );

      const newOut = fromMinorUnits(toMinorUnits(account.totalOutstanding) + grossMinor + taxMinor);
      await applySession(
        StudentFeeAccountModel.findOneAndUpdate(
          { _id: account._id, tenantId: ctx.tenantId },
          {
            $inc: { totalDemand: totalAmt, totalBilled: totalAmt, totalOutstanding: totalAmt, versionLock: 1 },
            $set: { status: account.totalCollected > 0 ? 'PARTIAL' : 'PENDING', nextDueDate: d.dueDate },
          }
        ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
        session
      );

      await createWithSession(
        StudentLedgerEntryModel,
        {
          tenantId: ctx.tenantId,
          studentId: account.studentId,
          academicYear: account.academicYear,
          date: issueDate,
          voucherNo: invoiceNo,
          entryType: 'INVOICE',
          feeHeadName: d.termLabel,
          debit: totalAmt,
          credit: 0,
          runningBalance: newOut,
          status: 'POSTED',
          sourceDocId: inv._id.toString(),
          journalEntryId: journalDocId,
          createdBy: ctx.email,
        },
        session
      );

      return inv;
    });

    await this.logAudit(ctx, 'INVOICING', 'SINGLE_INVOICE_ISSUED', createdInvoice._id.toString(), `Issued ${invoiceNo} (${totalAmt}) to ${account.rollNo}`);
    return plain(createdInvoice);
  }

  static async cancelInvoiceWithCreditNote(ctx: FinanceActorContext, invoiceId: string, body: any) {
    if (!APPROVER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Only Institution Admin/Owner can cancel invoices with Credit Notes.');
    }
    const parsed = CancelInvoiceCreditNoteSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid credit note reason', parsed.error.flatten());

    const inv = await FeeInvoiceModel.findOne({ _id: invoiceId, tenantId: ctx.tenantId }).setOptions({
      tenantContext: { tenantId: ctx.tenantId },
    });
    if (!inv) throw new NotFoundError('Invoice not found');
    if (inv.status === 'CANCELLED') throw new ConflictError(`Invoice ${inv.invoiceNo} is already cancelled.`);
    if (toMinorUnits(inv.balanceAmount) <= 0) {
      throw new ConflictError(`Invoice ${inv.invoiceNo} has zero unpaid balance. Process a refund or receipt reversal instead.`);
    }

    const cancelDate = new Date().toISOString().slice(0, 10);
    await this.ensurePeriodWritable(ctx.tenantId, cancelDate);
    const settings = await this.getOrCreateSettings(ctx.tenantId);
    const account = await StudentFeeAccountModel.findOne({
      tenantId: ctx.tenantId,
      studentId: inv.studentId,
    }).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
    if (!account) throw new NotFoundError('Student fee account not found');

    const creditAmt = roundMoney(inv.balanceAmount);
    const vchSeq = await this.nextSequence(ctx.tenantId, 'voucherSequence');
    const cnVoucherNo = `CN-${settings.voucherPrefix}-${vchSeq}`;
    const firstCat = inv.lineItems?.[0]?.category;
    const drGL = defaultCreditGLForFeeCategory(firstCat);

    const builtJ = buildBalancedJournalEntry({
      id: `jrnl-cn-${vchSeq}`,
      tenantId: ctx.tenantId,
      voucherNo: cnVoucherNo,
      voucherType: 'CREDIT_NOTE',
      entryDate: cancelDate,
      sourceModule: 'CONCESSION',
      sourceDocId: inv.invoiceNo,
      narration: `Credit Note ${cnVoucherNo} cancelling unpaid balance (${creditAmt}) of ${inv.invoiceNo}: ${parsed.data.reason}`,
      lines: [
        { glAccountId: `gl-${drGL.code}`, glAccountCode: drGL.code, glAccountName: drGL.name, debit: creditAmt, credit: 0 },
        { glAccountId: 'gl-receivables', glAccountCode: '1100', glAccountName: 'Student Fee Receivables', debit: 0, credit: creditAmt },
      ],
      postedBy: ctx.email,
    });

    const updatedInv = await runInDbTransaction(async (session) => {
      let journalDocId: string | undefined;
      if (builtJ.ok && builtJ.entry) {
        const jDoc: any = await createWithSession(
          JournalEntryModel,
          {
            ...builtJ.entry,
            tenantId: ctx.tenantId,
            postingDate: cancelDate,
            financialYear: computeIndianFiscalYearCode(cancelDate),
            approvalStatus: 'POSTED',
          },
          session
        );
        journalDocId = jDoc._id.toString();
      }

      const resInv = await applySession(
        FeeInvoiceModel.findOneAndUpdate(
          { _id: inv._id, tenantId: ctx.tenantId },
          {
            $set: {
              balanceAmount: 0,
              status: 'CANCELLED',
              cancelledReason: `${cnVoucherNo}: ${parsed.data.reason}`,
            },
            $inc: { versionLock: 1 },
          },
          { new: true }
        ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
        session
      );

      const nextOut = Math.max(0, fromMinorUnits(toMinorUnits(account.totalOutstanding) - toMinorUnits(creditAmt)));
      await applySession(
        StudentFeeAccountModel.findOneAndUpdate(
          { _id: account._id, tenantId: ctx.tenantId },
          {
            $set: {
              totalOutstanding: nextOut,
              status: nextOut === 0 ? 'PAID' : 'PARTIAL',
            },
            $inc: { totalBilled: -creditAmt, versionLock: 1 },
          }
        ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
        session
      );

      await createWithSession(
        StudentLedgerEntryModel,
        {
          tenantId: ctx.tenantId,
          studentId: inv.studentId,
          academicYear: account.academicYear,
          date: cancelDate,
          voucherNo: cnVoucherNo,
          entryType: 'CREDIT_NOTE',
          feeHeadName: `Credit Note (${inv.invoiceNo}): ${parsed.data.reason}`,
          debit: 0,
          credit: creditAmt,
          runningBalance: nextOut,
          status: 'POSTED',
          sourceDocId: inv._id.toString(),
          journalEntryId: journalDocId,
          createdBy: ctx.email,
        },
        session
      );

      return resInv;
    });

    await this.logAudit(ctx, 'INVOICING', 'INVOICE_CREDIT_NOTE', invoiceId, `Issued ${cnVoucherNo} cancelling ${creditAmt} on ${inv.invoiceNo}`);
    return plain(updatedInv);
  }

  static async assessOverdueLateFees(ctx: FinanceActorContext, body: { asOfDate?: string; rule?: ILateFineRule }) {
    if (!FINANCE_MANAGER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Insufficient privilege to run overdue late-fee assessment.');
    }
    const asOfDate = body?.asOfDate || new Date().toISOString().slice(0, 10);
    await this.ensurePeriodWritable(ctx.tenantId, asOfDate);
    const rule: ILateFineRule = body?.rule || {
      enabled: true,
      mode: 'PER_DAY',
      amount: 25,
      maxCap: 1500,
      graceDays: 5,
    };
    if (!rule.enabled) return { updatedCount: 0, totalFineAssessed: 0 };

    const openInvoices = await FeeInvoiceModel.find({
      tenantId: ctx.tenantId,
      status: { $in: ['ISSUED', 'PARTIAL', 'OVERDUE'] },
      dueDate: { $lt: asOfDate },
      balanceAmount: { $gt: 0 },
    }).setOptions({ tenantContext: { tenantId: ctx.tenantId } });

    const settings = await this.getOrCreateSettings(ctx.tenantId);
    let updatedCount = 0;
    let totalFineMinor = 0;

    for (const inv of openInvoices) {
      const calc = computeLateFineAmount({
        balanceAmount: inv.balanceAmount,
        dueDate: inv.dueDate,
        asOfDate,
        rule,
      });
      const prevFineMinor = toMinorUnits(inv.lateFineAmount || 0);
      const targetFineMinor = toMinorUnits(calc.fineAmount);
      const deltaMinor = targetFineMinor - prevFineMinor;
      if (deltaMinor <= 0) {
        if (calc.overdueDays > 0 && inv.status !== 'OVERDUE') {
          await FeeInvoiceModel.updateOne({ _id: inv._id, tenantId: ctx.tenantId }, { $set: { status: 'OVERDUE' } });
        }
        continue;
      }

      const deltaAmt = fromMinorUnits(deltaMinor);
      const vchSeq = await this.nextSequence(ctx.tenantId, 'voucherSequence');
      const voucherNo = `LF-${settings.voucherPrefix}-${vchSeq}`;
      const builtJ = buildBalancedJournalEntry({
        id: `jrnl-lf-${vchSeq}`,
        tenantId: ctx.tenantId,
        voucherNo,
        voucherType: 'DEBIT_NOTE',
        entryDate: asOfDate,
        sourceModule: 'FEE_INVOICE',
        sourceDocId: inv.invoiceNo,
        narration: `Late fine assessment on ${inv.invoiceNo} (${calc.overdueDays} days overdue)`,
        lines: [
          { glAccountId: 'gl-receivables', glAccountCode: '1100', glAccountName: 'Student Fee Receivables', debit: deltaAmt, credit: 0 },
          { glAccountId: 'gl-4090', glAccountCode: '4090', glAccountName: 'Other Student & Misc Fees', debit: 0, credit: deltaAmt },
        ],
        postedBy: ctx.email,
      });

      await runInDbTransaction(async (session) => {
        if (builtJ.ok && builtJ.entry) {
          await createWithSession(
            JournalEntryModel,
            {
              ...builtJ.entry,
              tenantId: ctx.tenantId,
              postingDate: asOfDate,
              financialYear: computeIndianFiscalYearCode(asOfDate),
              approvalStatus: 'POSTED',
            },
            session
          );
        }
        await applySession(
          FeeInvoiceModel.findOneAndUpdate(
            { _id: inv._id, tenantId: ctx.tenantId },
            {
              $set: {
                lateFineAmount: fromMinorUnits(targetFineMinor),
                totalAmount: fromMinorUnits(toMinorUnits(inv.totalAmount) + deltaMinor),
                balanceAmount: fromMinorUnits(toMinorUnits(inv.balanceAmount) + deltaMinor),
                status: 'OVERDUE',
              },
              $inc: { versionLock: 1 },
            }
          ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
          session
        );
        const acc = await applySession(
          StudentFeeAccountModel.findOneAndUpdate(
            { tenantId: ctx.tenantId, studentId: inv.studentId },
            {
              $inc: { totalBilled: deltaAmt, totalOutstanding: deltaAmt, overdueAmount: deltaAmt, versionLock: 1 },
              $set: { status: 'OVERDUE' },
            },
            { new: true }
          ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
          session
        );
        await createWithSession(
          StudentLedgerEntryModel,
          {
            tenantId: ctx.tenantId,
            studentId: inv.studentId,
            academicYear: settings.academicYear,
            date: asOfDate,
            voucherNo,
            entryType: 'LATE_FINE',
            feeHeadName: `Late Fee (${calc.overdueDays}d overdue on ${inv.invoiceNo})`,
            debit: deltaAmt,
            credit: 0,
            runningBalance: acc?.totalOutstanding || deltaAmt,
            status: 'POSTED',
            sourceDocId: inv._id.toString(),
            createdBy: ctx.email,
          },
          session
        );
      });

      updatedCount += 1;
      totalFineMinor += deltaMinor;
    }

    await this.logAudit(ctx, 'INVOICING', 'LATE_FEE_ASSESSED', asOfDate, `Assessed ${fromMinorUnits(totalFineMinor)} across ${updatedCount} overdue invoices`);
    return { updatedCount, totalFineAssessed: fromMinorUnits(totalFineMinor) };
  }

  static async processChequeClearance(ctx: FinanceActorContext, paymentId: string, body: any) {
    if (!FINANCE_MANAGER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Insufficient privilege to process cheque clearance.');
    }
    const parsed = ChequeClearanceActionSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid cheque action', parsed.error.flatten());

    const payment = await PaymentTransactionModel.findOne({ _id: paymentId, tenantId: ctx.tenantId }).setOptions({
      tenantContext: { tenantId: ctx.tenantId },
    });
    if (!payment) throw new NotFoundError('Payment transaction not found');
    if (payment.status !== 'PENDING_CLEARANCE') {
      throw new ConflictError(`Receipt ${payment.receiptNo} is not in PENDING_CLEARANCE status.`);
    }

    const actionDate = new Date().toISOString().slice(0, 10);
    await this.ensurePeriodWritable(ctx.tenantId, actionDate);
    const settings = await this.getOrCreateSettings(ctx.tenantId);
    const account = await StudentFeeAccountModel.findOne({
      tenantId: ctx.tenantId,
      studentId: payment.studentId,
    }).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
    if (!account) throw new NotFoundError('Student fee account not found');

    const vchSeq = await this.nextSequence(ctx.tenantId, 'voucherSequence');
    const voucherNo = `${settings.voucherPrefix}-${vchSeq}`;

    if (parsed.data.action === 'CLEAR') {
      const builtJ = buildBalancedJournalEntry({
        id: `jrnl-chq-${vchSeq}`,
        tenantId: ctx.tenantId,
        voucherNo,
        voucherType: 'RECEIPT',
        entryDate: actionDate,
        sourceModule: 'FEE_PAYMENT',
        sourceDocId: payment.receiptNo,
        narration: `Cheque/DD cleared for ${payment.receiptNo} (${payment.chequeNo || payment.referenceNo})`,
        lines: [
          { glAccountId: 'gl-bank', glAccountCode: '1002', glAccountName: 'Institutional Bank Account (Main)', debit: payment.amount, credit: 0 },
          { glAccountId: 'gl-receivables', glAccountCode: '1100', glAccountName: 'Student Fee Receivables', debit: 0, credit: payment.amount },
        ],
        postedBy: ctx.email,
      });

      const updated = await runInDbTransaction(async (session) => {
        let jId: string | undefined;
        if (builtJ.ok && builtJ.entry) {
          const jDoc: any = await createWithSession(
            JournalEntryModel,
            {
              ...builtJ.entry,
              tenantId: ctx.tenantId,
              postingDate: actionDate,
              financialYear: computeIndianFiscalYearCode(actionDate),
              approvalStatus: 'POSTED',
            },
            session
          );
          jId = jDoc._id.toString();
        }

        const pDoc = await applySession(
          PaymentTransactionModel.findOneAndUpdate(
            { _id: payment._id, tenantId: ctx.tenantId },
            { $set: { status: 'SUCCESSFUL', clearanceStatus: 'CLEARED', journalEntryId: jId } },
            { new: true }
          ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
          session
        );

        for (const al of payment.allocations || []) {
          const invDoc = await FeeInvoiceModel.findOne({ _id: al.invoiceId, tenantId: ctx.tenantId }).setOptions({
            tenantContext: { tenantId: ctx.tenantId },
          });
          if (!invDoc) continue;
          const nextPaid = fromMinorUnits(toMinorUnits(invDoc.paidAmount) + toMinorUnits(al.amountApplied));
          const nextBal = Math.max(0, fromMinorUnits(toMinorUnits(invDoc.totalAmount) - toMinorUnits(nextPaid)));
          await applySession(
            FeeInvoiceModel.findOneAndUpdate(
              { _id: invDoc._id, tenantId: ctx.tenantId },
              { $set: { paidAmount: nextPaid, balanceAmount: nextBal, status: nextBal === 0 ? 'PAID' : 'PARTIAL' }, $inc: { versionLock: 1 } }
            ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
            session
          );
        }

        const nextCollected = fromMinorUnits(toMinorUnits(account.totalCollected) + toMinorUnits(payment.amount));
        const nextOut = Math.max(0, fromMinorUnits(toMinorUnits(account.totalOutstanding) - toMinorUnits(payment.allocatedAmount)));
        const nextAdv = fromMinorUnits(toMinorUnits(account.advanceCredit) + toMinorUnits(payment.unallocatedAdvance));
        await applySession(
          StudentFeeAccountModel.findOneAndUpdate(
            { _id: account._id, tenantId: ctx.tenantId },
            {
              $set: {
                totalCollected: nextCollected,
                totalOutstanding: nextOut,
                advanceCredit: nextAdv,
                lastPaymentDate: actionDate,
                status: nextOut === 0 ? 'PAID' : 'PARTIAL',
              },
              $inc: { versionLock: 1 },
            }
          ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
          session
        );

        await createWithSession(
          StudentLedgerEntryModel,
          {
            tenantId: ctx.tenantId,
            studentId: account.studentId,
            academicYear: account.academicYear,
            date: actionDate,
            voucherNo: payment.receiptNo,
            entryType: 'PAYMENT',
            feeHeadName: `Cleared Cheque (${payment.chequeNo || payment.referenceNo})`,
            debit: 0,
            credit: payment.amount,
            runningBalance: nextOut,
            paymentMode: payment.mode,
            reference: payment.referenceNo,
            status: 'POSTED',
            sourceDocId: payment._id.toString(),
            journalEntryId: jId,
            createdBy: ctx.email,
          },
          session
        );

        return pDoc;
      });

      await this.logAudit(ctx, 'PAYMENT', 'CHEQUE_CLEARED', paymentId, `Cleared ${payment.receiptNo} (${payment.amount})`);
      return plain(updated);
    }

    // BOUNCE
    const penalty = roundMoney(parsed.data.bouncePenalty || 0);
    const updated = await runInDbTransaction(async (session) => {
      if (penalty > 0) {
        const builtJ = buildBalancedJournalEntry({
          id: `jrnl-bnc-${vchSeq}`,
          tenantId: ctx.tenantId,
          voucherNo,
          voucherType: 'DEBIT_NOTE',
          entryDate: actionDate,
          sourceModule: 'CHEQUE_BOUNCE',
          sourceDocId: payment.receiptNo,
          narration: `Cheque bounce penalty for ${payment.receiptNo}: ${parsed.data.reason || 'Dishonoured'}`,
          lines: [
            { glAccountId: 'gl-receivables', glAccountCode: '1100', glAccountName: 'Student Fee Receivables', debit: penalty, credit: 0 },
            { glAccountId: 'gl-4090', glAccountCode: '4090', glAccountName: 'Other Student & Misc Fees', debit: 0, credit: penalty },
          ],
          postedBy: ctx.email,
        });
        if (builtJ.ok && builtJ.entry) {
          await createWithSession(
            JournalEntryModel,
            { ...builtJ.entry, tenantId: ctx.tenantId, postingDate: actionDate, financialYear: computeIndianFiscalYearCode(actionDate) },
            session
          );
        }
        await applySession(
          StudentFeeAccountModel.findOneAndUpdate(
            { _id: account._id, tenantId: ctx.tenantId },
            { $inc: { totalBilled: penalty, totalOutstanding: penalty, overdueAmount: penalty, versionLock: 1 }, $set: { status: 'OVERDUE' } }
          ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
          session
        );
      }

      const pDoc = await applySession(
        PaymentTransactionModel.findOneAndUpdate(
          { _id: payment._id, tenantId: ctx.tenantId },
          { $set: { status: 'BOUNCED', clearanceStatus: 'BOUNCED', reversalReason: parsed.data.reason || 'Cheque dishonoured' } },
          { new: true }
        ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
        session
      );

      await createWithSession(
        StudentLedgerEntryModel,
        {
          tenantId: ctx.tenantId,
          studentId: account.studentId,
          academicYear: account.academicYear,
          date: actionDate,
          voucherNo,
          entryType: 'CHEQUE_BOUNCE_REVERSAL',
          feeHeadName: `Cheque Bounced (${payment.chequeNo || payment.referenceNo}) + Penalty ${penalty}`,
          debit: penalty,
          credit: 0,
          runningBalance: fromMinorUnits(toMinorUnits(account.totalOutstanding) + toMinorUnits(penalty)),
          paymentMode: payment.mode,
          reference: payment.referenceNo,
          status: 'POSTED',
          sourceDocId: payment._id.toString(),
          createdBy: ctx.email,
        },
        session
      );

      return pDoc;
    });

    await this.logAudit(ctx, 'PAYMENT', 'CHEQUE_BOUNCED', paymentId, `Bounced ${payment.receiptNo} + penalty ${penalty}`);
    return plain(updated);
  }

  static async cancelReceipt(ctx: FinanceActorContext, paymentId: string, body: any) {
    if (!APPROVER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Only Institution Admin/Owner can cancel posted fee receipts.');
    }
    const parsed = CancelReceiptSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid receipt cancellation reason', parsed.error.flatten());

    const payment = await PaymentTransactionModel.findOne({ _id: paymentId, tenantId: ctx.tenantId }).setOptions({
      tenantContext: { tenantId: ctx.tenantId },
    });
    if (!payment) throw new NotFoundError('Payment receipt not found');
    if (payment.status === 'REVERSED' || payment.status === 'BOUNCED') {
      throw new ConflictError(`Receipt ${payment.receiptNo} has already been ${payment.status}.`);
    }

    const revDate = new Date().toISOString().slice(0, 10);
    await this.ensurePeriodWritable(ctx.tenantId, revDate);
    const settings = await this.getOrCreateSettings(ctx.tenantId);
    const account = await StudentFeeAccountModel.findOne({
      tenantId: ctx.tenantId,
      studentId: payment.studentId,
    }).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
    if (!account) throw new NotFoundError('Student fee account not found');

    const updated = await runInDbTransaction(async (session) => {
      if (payment.status === 'SUCCESSFUL') {
        const vchSeq = await this.nextSequence(ctx.tenantId, 'voucherSequence');
        const revVoucherNo = `${settings.voucherPrefix}-REV-${vchSeq}`;
        const builtJ = buildBalancedJournalEntry({
          id: `jrnl-rcpt-rev-${vchSeq}`,
          tenantId: ctx.tenantId,
          voucherNo: revVoucherNo,
          voucherType: 'JOURNAL',
          entryDate: revDate,
          sourceModule: 'REVERSAL',
          sourceDocId: payment.receiptNo,
          narration: `Receipt cancellation ${payment.receiptNo}: ${parsed.data.reason}`,
          lines: [
            { glAccountId: 'gl-receivables', glAccountCode: '1100', glAccountName: 'Student Fee Receivables', debit: payment.amount, credit: 0 },
            {
              glAccountId: payment.mode === 'CASH' ? 'gl-cash' : 'gl-bank',
              glAccountCode: payment.mode === 'CASH' ? '1001' : '1002',
              glAccountName: payment.mode === 'CASH' ? 'Cash in Hand' : 'Institutional Bank Account (Main)',
              debit: 0,
              credit: payment.amount,
            },
          ],
          postedBy: ctx.email,
          reversalOfEntryId: payment.journalEntryId,
        });
        if (builtJ.ok && builtJ.entry) {
          await createWithSession(
            JournalEntryModel,
            {
              ...builtJ.entry,
              tenantId: ctx.tenantId,
              postingDate: revDate,
              financialYear: computeIndianFiscalYearCode(revDate),
              approvalStatus: 'POSTED',
              locked: true,
            },
            session
          );
        }

        for (const al of payment.allocations || []) {
          const invDoc = await FeeInvoiceModel.findOne({ _id: al.invoiceId, tenantId: ctx.tenantId }).setOptions({
            tenantContext: { tenantId: ctx.tenantId },
          });
          if (!invDoc) continue;
          const nextPaid = Math.max(0, fromMinorUnits(toMinorUnits(invDoc.paidAmount) - toMinorUnits(al.amountApplied)));
          const nextBal = Math.max(0, fromMinorUnits(toMinorUnits(invDoc.totalAmount) - toMinorUnits(nextPaid)));
          await applySession(
            FeeInvoiceModel.findOneAndUpdate(
              { _id: invDoc._id, tenantId: ctx.tenantId },
              { $set: { paidAmount: nextPaid, balanceAmount: nextBal, status: nextPaid > 0 ? 'PARTIAL' : 'ISSUED' }, $inc: { versionLock: 1 } }
            ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
            session
          );
        }

        const nextCollected = Math.max(0, fromMinorUnits(toMinorUnits(account.totalCollected) - toMinorUnits(payment.amount)));
        const nextOut = fromMinorUnits(toMinorUnits(account.totalOutstanding) + toMinorUnits(payment.allocatedAmount));
        const nextAdv = Math.max(0, fromMinorUnits(toMinorUnits(account.advanceCredit) - toMinorUnits(payment.unallocatedAdvance)));
        await applySession(
          StudentFeeAccountModel.findOneAndUpdate(
            { _id: account._id, tenantId: ctx.tenantId },
            {
              $set: {
                totalCollected: nextCollected,
                totalOutstanding: nextOut,
                advanceCredit: nextAdv,
                status: nextCollected > 0 ? 'PARTIAL' : 'PENDING',
              },
              $inc: { versionLock: 1 },
            }
          ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
          session
        );

        await createWithSession(
          StudentLedgerEntryModel,
          {
            tenantId: ctx.tenantId,
            studentId: account.studentId,
            academicYear: account.academicYear,
            date: revDate,
            voucherNo: revVoucherNo,
            entryType: 'CHEQUE_BOUNCE_REVERSAL',
            feeHeadName: `Receipt Cancelled (${payment.receiptNo}): ${parsed.data.reason}`,
            debit: payment.amount,
            credit: 0,
            runningBalance: nextOut,
            paymentMode: payment.mode,
            reference: payment.referenceNo,
            status: 'POSTED',
            sourceDocId: payment._id.toString(),
            createdBy: ctx.email,
          },
          session
        );
      }

      return await applySession(
        PaymentTransactionModel.findOneAndUpdate(
          { _id: payment._id, tenantId: ctx.tenantId },
          { $set: { status: 'REVERSED', reversalReason: parsed.data.reason } },
          { new: true }
        ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
        session
      );
    });

    await this.logAudit(ctx, 'PAYMENT', 'RECEIPT_CANCELLED', paymentId, `Cancelled ${payment.receiptNo}: ${parsed.data.reason}`);
    return plain(updated);
  }

  static async getCollectionAnalytics(tenantId: string, fromDate?: string, toDate?: string) {
    const query: Record<string, any> = { tenantId, status: 'SUCCESSFUL' };
    const payments = await PaymentTransactionModel.find(query).setOptions({ tenantContext: { tenantId } });
    const filtered = payments.filter((p: any) => {
      const d = String(p.collectedAt || '').slice(0, 10);
      if (fromDate && d < fromDate) return false;
      if (toDate && d > toDate) return false;
      return true;
    });

    const byModeMinor: Record<string, { mode: string; count: number; totalMinor: number }> = {};
    const byCollectorMinor: Record<string, { collector: string; count: number; totalMinor: number }> = {};
    let totalMinor = 0;

    for (const p of filtered as any[]) {
      const mMinor = toMinorUnits(p.amount);
      totalMinor += mMinor;
      if (!byModeMinor[p.mode]) byModeMinor[p.mode] = { mode: p.mode, count: 0, totalMinor: 0 };
      byModeMinor[p.mode].count += 1;
      byModeMinor[p.mode].totalMinor += mMinor;

      const who = p.collectedBy || 'Counter';
      if (!byCollectorMinor[who]) byCollectorMinor[who] = { collector: who, count: 0, totalMinor: 0 };
      byCollectorMinor[who].count += 1;
      byCollectorMinor[who].totalMinor += mMinor;
    }

    return {
      totalCollected: fromMinorUnits(totalMinor),
      receiptCount: filtered.length,
      byMode: Object.values(byModeMinor).map((r) => ({ mode: r.mode, count: r.count, total: fromMinorUnits(r.totalMinor) })),
      byCollector: Object.values(byCollectorMinor).map((r) => ({ collector: r.collector, count: r.count, total: fromMinorUnits(r.totalMinor) })),
    };
  }

  // ==========================================
  // 6. SCHOLARSHIPS & CONCESSIONS (EXPLICIT ACCOUNTING)
  // ==========================================

  static async listScholarshipSchemes(tenantId: string) {
    const docs = await ScholarshipSchemeModel.find({ tenantId }).sort({ code: 1 }).setOptions({ tenantContext: { tenantId } });
    return docs.map((d) => plain(d));
  }

  static async upsertScholarshipScheme(ctx: FinanceActorContext, body: any) {
    if (!FINANCE_MANAGER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Insufficient privilege to manage scholarship schemes.');
    }
    const parsed = UpsertScholarshipSchemeSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid scholarship scheme', parsed.error.flatten());
    const d = parsed.data;
    const doc = await ScholarshipSchemeModel.findOneAndUpdate(
      { tenantId: ctx.tenantId, code: d.code },
      { $set: d, $setOnInsert: { utilizedCount: 0 } },
      { new: true, upsert: true }
    ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });

    await this.logAudit(ctx, 'SCHOLARSHIP', 'UPSERT_SCHEME', doc._id.toString(), `Saved scheme ${d.code} (${d.name})`);
    return plain(doc);
  }

  static async createConcessionRequest(ctx: FinanceActorContext, body: any) {
    if (!FINANCE_MANAGER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Insufficient privilege to submit concession requests.');
    }
    const parsed = CreateConcessionRequestSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid concession request', parsed.error.flatten());
    const d = parsed.data;

    const account = await StudentFeeAccountModel.findOne({
      tenantId: ctx.tenantId,
      studentId: d.studentId,
    }).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
    if (!account) throw new NotFoundError('Student fee account not found');

    const reqNo = `CONC-${Date.now().toString().slice(-6)}`;
    const created = await ConcessionRequestModel.create({
      tenantId: ctx.tenantId,
      requestNo: reqNo,
      studentId: account.studentId,
      studentName: account.studentName,
      rollNo: account.rollNo,
      schemeId: d.schemeId,
      schemeName: d.schemeName,
      type: d.type,
      targetInvoiceId: d.targetInvoiceId,
      feeHeadId: d.feeHeadId,
      requestedAmount: roundMoney(d.requestedAmount),
      approvedAmount: 0,
      reason: d.reason,
      evidenceDocName: d.evidenceDocName,
      status: 'PENDING_PRINCIPAL',
      requestedBy: ctx.email,
      requestedAt: new Date().toISOString().slice(0, 10),
      appliedToLedger: false,
    });

    await this.logAudit(ctx, 'SCHOLARSHIP', 'CONCESSION_REQUESTED', created._id.toString(), `${reqNo} for ${account.rollNo}: ${d.requestedAmount}`);
    return plain(created);
  }

  static async reviewConcessionRequest(ctx: FinanceActorContext, requestId: string, body: any) {
    if (!APPROVER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Only Institution Admin/Owner can approve or reject fee concessions.');
    }
    const parsed = ReviewConcessionSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid concession decision', parsed.error.flatten());

    const reqDoc = await ConcessionRequestModel.findOne({ _id: requestId, tenantId: ctx.tenantId }).setOptions({
      tenantContext: { tenantId: ctx.tenantId },
    });
    if (!reqDoc) throw new NotFoundError('Concession request not found');
    if (reqDoc.appliedToLedger || reqDoc.status === 'APPROVED' || reqDoc.status === 'REJECTED') {
      throw new ConflictError(`Concession ${reqDoc.requestNo} is already finalized (${reqDoc.status}).`);
    }

    if (!parsed.data.approve) {
      const rejected = await ConcessionRequestModel.findOneAndUpdate(
        { _id: requestId, tenantId: ctx.tenantId },
        {
          $set: {
            status: 'REJECTED',
            approvedAmount: 0,
            reviewedBy: ctx.email,
            rejectionReason: parsed.data.rejectionReason || 'Rejected by approver',
          },
        },
        { new: true }
      ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
      await this.logAudit(ctx, 'SCHOLARSHIP', 'CONCESSION_REJECTED', requestId, `${reqDoc.requestNo} rejected`);
      return plain(rejected);
    }

    const approvedAmt = roundMoney(parsed.data.approvedAmount);
    if (approvedAmt <= 0) throw new ValidationError('Approved concession amount must be greater than zero.');

    const postDate = new Date().toISOString().slice(0, 10);
    await this.ensurePeriodWritable(ctx.tenantId, postDate);
    const settings = await this.getOrCreateSettings(ctx.tenantId);

    const account = await StudentFeeAccountModel.findOne({
      tenantId: ctx.tenantId,
      studentId: reqDoc.studentId,
    }).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
    if (!account) throw new NotFoundError('Student fee account not found');

    const vchSeq = await this.nextSequence(ctx.tenantId, 'voucherSequence');
    const voucherNo = `${settings.voucherPrefix}-SCH-${vchSeq}`;
    const builtJ = buildBalancedJournalEntry({
      id: `jrnl-conc-${vchSeq}`,
      tenantId: ctx.tenantId,
      voucherNo,
      voucherType: 'CREDIT_NOTE',
      entryDate: postDate,
      sourceModule: 'CONCESSION',
      sourceDocId: reqDoc.requestNo,
      narration: `Scholarship/Concession ${reqDoc.schemeName} (${reqDoc.requestNo}) granted to ${reqDoc.studentName}`,
      lines: [
        { glAccountId: 'gl-5010', glAccountCode: '5010', glAccountName: 'Scholarship & Fee Concession Expense', debit: approvedAmt, credit: 0 },
        { glAccountId: 'gl-receivables', glAccountCode: '1100', glAccountName: 'Student Fee Receivables', debit: 0, credit: approvedAmt },
      ],
      postedBy: ctx.email,
    });

    const approved = await runInDbTransaction(async (session) => {
      let jId: string | undefined;
      if (builtJ.ok && builtJ.entry) {
        const jDoc: any = await createWithSession(
          JournalEntryModel,
          {
            ...builtJ.entry,
            tenantId: ctx.tenantId,
            postingDate: postDate,
            financialYear: computeIndianFiscalYearCode(postDate),
            approvalStatus: 'POSTED',
          },
          session
        );
        jId = jDoc._id.toString();
      }

      if (reqDoc.targetInvoiceId) {
        const invDoc = await FeeInvoiceModel.findOne({ _id: reqDoc.targetInvoiceId, tenantId: ctx.tenantId }).setOptions({
          tenantContext: { tenantId: ctx.tenantId },
        });
        if (invDoc && invDoc.status !== 'CANCELLED') {
          const appliedMinor = Math.min(toMinorUnits(invDoc.balanceAmount), toMinorUnits(approvedAmt));
          const nextConc = fromMinorUnits(toMinorUnits(invDoc.concessionAmount || 0) + appliedMinor);
          const nextTotal = Math.max(0, fromMinorUnits(toMinorUnits(invDoc.totalAmount) - appliedMinor));
          const nextBal = Math.max(0, fromMinorUnits(toMinorUnits(invDoc.balanceAmount) - appliedMinor));
          await applySession(
            FeeInvoiceModel.findOneAndUpdate(
              { _id: invDoc._id, tenantId: ctx.tenantId },
              {
                $set: {
                  concessionAmount: nextConc,
                  totalAmount: nextTotal,
                  balanceAmount: nextBal,
                  status: nextBal === 0 ? 'PAID' : invDoc.paidAmount > 0 ? 'PARTIAL' : 'ISSUED',
                },
                $inc: { versionLock: 1 },
              }
            ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
            session
          );
        }
      }

      const nextOut = Math.max(0, fromMinorUnits(toMinorUnits(account.totalOutstanding) - toMinorUnits(approvedAmt)));
      await applySession(
        StudentFeeAccountModel.findOneAndUpdate(
          { _id: account._id, tenantId: ctx.tenantId },
          {
            $set: { totalOutstanding: nextOut, status: nextOut === 0 ? 'PAID' : account.status },
            $inc: { totalConcessions: approvedAmt, versionLock: 1 },
            $addToSet: { activeScholarshipNames: reqDoc.schemeName },
          }
        ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
        session
      );

      if (reqDoc.schemeId) {
        await applySession(
          ScholarshipSchemeModel.findOneAndUpdate(
            { _id: reqDoc.schemeId, tenantId: ctx.tenantId },
            { $inc: { utilizedCount: 1 } }
          ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
          session
        );
      }

      await createWithSession(
        StudentLedgerEntryModel,
        {
          tenantId: ctx.tenantId,
          studentId: reqDoc.studentId,
          academicYear: account.academicYear,
          date: postDate,
          voucherNo,
          entryType: 'CONCESSION',
          feeHeadName: `${reqDoc.schemeName} (${reqDoc.type})`,
          debit: 0,
          credit: approvedAmt,
          runningBalance: nextOut,
          status: 'POSTED',
          sourceDocId: reqDoc._id.toString(),
          journalEntryId: jId,
          createdBy: ctx.email,
        },
        session
      );

      return await applySession(
        ConcessionRequestModel.findOneAndUpdate(
          { _id: requestId, tenantId: ctx.tenantId },
          {
            $set: {
              status: 'APPROVED',
              approvedAmount: approvedAmt,
              approvedBy: ctx.email,
              approvedAt: postDate,
              appliedToLedger: true,
              journalEntryId: jId,
            },
          },
          { new: true }
        ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
        session
      );
    });

    await this.logAudit(ctx, 'SCHOLARSHIP', 'CONCESSION_APPROVED', requestId, `Approved ${approvedAmt} for ${reqDoc.rollNo}`);
    return plain(approved);
  }

  // ==========================================
  // 7. ACCOUNTS RECEIVABLE ANALYTICS, FOLLOW-UPS & DISPUTES
  // ==========================================

  static async getReceivablesOverview(tenantId: string, asOfDate?: string) {
    const refDate = asOfDate || new Date().toISOString().slice(0, 10);
    const [accountDocs, invoiceDocs, paymentDocs, followUpDocs, disputeDocs] = await Promise.all([
      StudentFeeAccountModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } }),
      FeeInvoiceModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } }),
      PaymentTransactionModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } }),
      CollectionFollowUpModel.find({ tenantId }).sort({ createdAt: -1 }).limit(100).setOptions({ tenantContext: { tenantId } }),
      FeeDisputeModel.find({ tenantId }).sort({ createdAt: -1 }).limit(100).setOptions({ tenantContext: { tenantId } }),
    ]);

    const accounts = accountDocs.map((d) => plain(d));
    const invoices = invoiceDocs.map((d) => plain(d));
    const payments = paymentDocs.map((d) => plain(d));

    return {
      asOfDate: refDate,
      ageing: computeReceivablesAgeing(invoices, refDate),
      analytics: computeAccountsReceivableAnalytics({ accounts, invoices, payments, asOfDate: refDate }),
      followUps: followUpDocs.map((d) => plain(d)),
      disputes: disputeDocs.map((d) => plain(d)),
    };
  }

  static async createCollectionFollowUp(ctx: FinanceActorContext, body: any) {
    const parsed = CreateCollectionFollowUpSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid follow-up entry', parsed.error.flatten());
    const d = parsed.data;

    const account = await StudentFeeAccountModel.findOne({
      tenantId: ctx.tenantId,
      studentId: d.studentId,
    }).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
    if (!account) throw new NotFoundError('Student fee account not found');

    const today = new Date().toISOString().slice(0, 10);
    const created = await CollectionFollowUpModel.create({
      tenantId: ctx.tenantId,
      studentId: account.studentId,
      studentName: account.studentName,
      rollNo: account.rollNo,
      channel: d.channel,
      contactedPerson: d.contactedPerson,
      notes: d.notes,
      followUpDate: today,
      nextReminderDate: d.nextReminderDate,
      promisedDate: d.promisedDate,
      promisedAmount: roundMoney(d.promisedAmount || 0),
      commitmentStatus: d.promisedDate && d.promisedAmount > 0 ? 'OPEN' : 'NONE',
      createdBy: ctx.email,
    });

    await this.logAudit(ctx, 'RECEIVABLES', 'COLLECTION_FOLLOWUP', created._id.toString(), `${d.channel} follow-up for ${account.rollNo}`);
    return plain(created);
  }

  static async updateCommitmentStatus(ctx: FinanceActorContext, followUpId: string, body: any) {
    const parsed = UpdateCommitmentStatusSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid commitment status', parsed.error.flatten());
    const updated = await CollectionFollowUpModel.findOneAndUpdate(
      { _id: followUpId, tenantId: ctx.tenantId },
      { $set: { commitmentStatus: parsed.data.commitmentStatus } },
      { new: true }
    ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
    if (!updated) throw new NotFoundError('Collection follow-up not found');
    return plain(updated);
  }

  static async createFeeDispute(ctx: FinanceActorContext, body: any) {
    const parsed = CreateFeeDisputeSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid fee dispute payload', parsed.error.flatten());
    const d = parsed.data;

    const account = await StudentFeeAccountModel.findOne({
      tenantId: ctx.tenantId,
      studentId: d.studentId,
    }).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
    if (!account) throw new NotFoundError('Student fee account not found');

    let invoiceNo: string | undefined;
    if (d.invoiceId) {
      const inv = await FeeInvoiceModel.findOne({ _id: d.invoiceId, tenantId: ctx.tenantId }).setOptions({
        tenantContext: { tenantId: ctx.tenantId },
      });
      invoiceNo = inv?.invoiceNo;
    }

    const disputeNo = `DSP-${Date.now().toString().slice(-6)}`;
    const created = await FeeDisputeModel.create({
      tenantId: ctx.tenantId,
      disputeNo,
      studentId: account.studentId,
      studentName: account.studentName,
      rollNo: account.rollNo,
      invoiceId: d.invoiceId,
      invoiceNo,
      category: d.category,
      disputedAmount: roundMoney(d.disputedAmount),
      adjustedAmount: 0,
      reason: d.reason,
      status: 'OPEN',
      raisedBy: ctx.email,
      raisedAt: new Date().toISOString().slice(0, 10),
    });

    await this.logAudit(ctx, 'RECEIVABLES', 'FEE_DISPUTE_RAISED', created._id.toString(), `${disputeNo} for ${account.rollNo}: ${d.disputedAmount}`);
    return plain(created);
  }

  static async resolveFeeDispute(ctx: FinanceActorContext, disputeId: string, body: any) {
    if (!FINANCE_MANAGER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Insufficient privilege to resolve fee disputes.');
    }
    const parsed = ResolveFeeDisputeSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid dispute resolution payload', parsed.error.flatten());
    const updated = await FeeDisputeModel.findOneAndUpdate(
      { _id: disputeId, tenantId: ctx.tenantId },
      {
        $set: {
          status: parsed.data.status,
          adjustedAmount: roundMoney(parsed.data.adjustedAmount || 0),
          resolvedBy: ctx.email,
          resolvedAt: new Date().toISOString().slice(0, 10),
          resolutionNote: parsed.data.resolutionNote,
        },
      },
      { new: true }
    ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
    if (!updated) throw new NotFoundError('Fee dispute not found');

    await this.logAudit(ctx, 'RECEIVABLES', 'FEE_DISPUTE_RESOLVED', disputeId, `${updated.disputeNo} -> ${parsed.data.status}`);
    return plain(updated);
  }

  // ==========================================
  // 8. PRIORITY 3: RESIDENTIAL COLLEGE ACCOUNTING
  // ==========================================

  static async listHostelCharges(tenantId: string, billingMonth?: string) {
    const filter: Record<string, any> = { tenantId };
    if (billingMonth) filter.billingMonth = billingMonth;
    const docs = await HostelBillingModel.find(filter)
      .sort({ createdAt: -1 })
      .limit(200)
      .setOptions({ tenantContext: { tenantId } });
    return docs.map((d) => plain(d));
  }

  static async recordHostelCharge(ctx: FinanceActorContext, body: any) {
    if (!FINANCE_MANAGER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Insufficient privilege to post hostel billing charges.');
    }
    const parsed = HostelChargeSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid hostel charge payload', parsed.error.flatten());
    const d = parsed.data;
    if (d.amount < 0 && d.chargeType !== 'ROOM_TRANSFER_ADJUSTMENT') {
      throw new ValidationError('Negative amount is only permitted for ROOM_TRANSFER_ADJUSTMENT.');
    }

    const billedDate = new Date().toISOString().slice(0, 10);
    await this.ensurePeriodWritable(ctx.tenantId, billedDate);
    const settings = await this.getOrCreateSettings(ctx.tenantId);

    const account = await StudentFeeAccountModel.findOne({
      tenantId: ctx.tenantId,
      studentId: d.studentId,
    }).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
    if (!account) throw new NotFoundError('Student fee account not found');

    const vchSeq = await this.nextSequence(ctx.tenantId, 'voucherSequence');
    const voucherNo = `HST-${settings.voucherPrefix}-${vchSeq}`;
    const absAmt = Math.abs(roundMoney(d.amount));
    const isCreditAdjustment = d.amount < 0;

    const lines: IJournalLine[] = isCreditAdjustment
      ? [
          { glAccountId: 'gl-4010', glAccountCode: '4010', glAccountName: 'Hostel Accommodation Fees', debit: absAmt, credit: 0 },
          { glAccountId: 'gl-receivables', glAccountCode: '1100', glAccountName: 'Student Fee Receivables', debit: 0, credit: absAmt },
        ]
      : [
          { glAccountId: 'gl-receivables', glAccountCode: '1100', glAccountName: 'Student Fee Receivables', debit: absAmt, credit: 0 },
          {
            glAccountId: d.chargeType === 'PENALTY' ? 'gl-4090' : 'gl-4010',
            glAccountCode: d.chargeType === 'PENALTY' ? '4090' : '4010',
            glAccountName: d.chargeType === 'PENALTY' ? 'Other Student & Misc Fees' : 'Hostel Accommodation Fees',
            debit: 0,
            credit: absAmt,
          },
        ];

    const builtJ = buildBalancedJournalEntry({
      id: `jrnl-hst-${vchSeq}`,
      tenantId: ctx.tenantId,
      voucherNo,
      voucherType: isCreditAdjustment ? 'CREDIT_NOTE' : 'SALES',
      entryDate: billedDate,
      sourceModule: 'FEE_INVOICE',
      sourceDocId: voucherNo,
      narration: `Hostel ${d.chargeType} (${d.hostelBlockName} Rm ${d.roomNumber}): ${d.description}`,
      lines,
      postedBy: ctx.email,
    });

    const created = await runInDbTransaction(async (session) => {
      let jId: string | undefined;
      if (builtJ.ok && builtJ.entry) {
        const jDoc: any = await createWithSession(
          JournalEntryModel,
          { ...builtJ.entry, tenantId: ctx.tenantId, postingDate: billedDate, financialYear: computeIndianFiscalYearCode(billedDate) },
          session
        );
        jId = jDoc._id.toString();
      }

      const rec: any = await createWithSession(
        HostelBillingModel,
        {
          tenantId: ctx.tenantId,
          voucherNo,
          studentId: account.studentId,
          studentName: account.studentName,
          rollNo: account.rollNo,
          hostelBlockName: d.hostelBlockName,
          roomNumber: d.roomNumber,
          chargeType: d.chargeType,
          billingMonth: d.billingMonth,
          amount: roundMoney(d.amount),
          description: d.description,
          billedDate,
          journalEntryId: jId,
          createdBy: ctx.email,
        },
        session
      );

      const nextOut = Math.max(0, fromMinorUnits(toMinorUnits(account.totalOutstanding) + toMinorUnits(d.amount)));
      await applySession(
        StudentFeeAccountModel.findOneAndUpdate(
          { _id: account._id, tenantId: ctx.tenantId },
          {
            $set: { totalOutstanding: nextOut, status: nextOut === 0 ? 'PAID' : 'PARTIAL' },
            $inc: { totalBilled: roundMoney(d.amount), versionLock: 1 },
          }
        ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
        session
      );

      await createWithSession(
        StudentLedgerEntryModel,
        {
          tenantId: ctx.tenantId,
          studentId: account.studentId,
          academicYear: account.academicYear,
          date: billedDate,
          voucherNo,
          entryType: isCreditAdjustment ? 'CREDIT_NOTE' : 'INVOICE',
          feeHeadName: `Hostel ${d.chargeType}: ${d.description}`,
          debit: isCreditAdjustment ? 0 : absAmt,
          credit: isCreditAdjustment ? absAmt : 0,
          runningBalance: nextOut,
          status: 'POSTED',
          sourceDocId: rec._id.toString(),
          journalEntryId: jId,
          createdBy: ctx.email,
        },
        session
      );

      return rec;
    });

    await this.logAudit(ctx, 'RESIDENTIAL_HOSTEL', 'HOSTEL_CHARGE_POSTED', created._id.toString(), `${voucherNo} ${d.chargeType} ${d.amount}`);
    return plain(created);
  }

  static async listMessLogs(tenantId: string) {
    const docs = await MessDiningLogModel.find({ tenantId }).sort({ monthKey: -1, createdAt: -1 }).setOptions({
      tenantContext: { tenantId },
    });
    const logs = docs.map((d) => plain(d));
    return { logs, analytics: computeMessAnalytics(logs) };
  }

  static async recordMessLog(ctx: FinanceActorContext, body: any) {
    if (!FINANCE_MANAGER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Insufficient privilege to record mess dining operations.');
    }
    const parsed = MessDiningLogSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid mess log payload', parsed.error.flatten());
    const d = parsed.data;
    const postDate = new Date().toISOString().slice(0, 10);
    await this.ensurePeriodWritable(ctx.tenantId, postDate);
    const settings = await this.getOrCreateSettings(ctx.tenantId);

    const created = await runInDbTransaction(async (session) => {
      let jId: string | undefined;
      if (d.foodPurchaseCost > 0) {
        const vchSeq = await this.nextSequence(ctx.tenantId, 'voucherSequence');
        const voucherNo = `MES-${settings.voucherPrefix}-${vchSeq}`;
        const builtJ = buildBalancedJournalEntry({
          id: `jrnl-mes-${vchSeq}`,
          tenantId: ctx.tenantId,
          voucherNo,
          voucherType: 'PURCHASE',
          entryDate: postDate,
          sourceModule: 'EXPENSE_BILL',
          sourceDocId: voucherNo,
          narration: `Mess provisions expenditure (${d.monthKey}, ${d.hostelBlockName})`,
          lines: [
            { glAccountId: 'gl-5202', glAccountCode: '5202', glAccountName: 'Mess Groceries & Dining Expenses', debit: roundMoney(d.foodPurchaseCost), credit: 0 },
            { glAccountId: 'gl-2100', glAccountCode: '2100', glAccountName: 'Vendor & Sundry Payables', debit: 0, credit: roundMoney(d.foodPurchaseCost) },
          ],
          postedBy: ctx.email,
        });
        if (builtJ.ok && builtJ.entry) {
          const jDoc: any = await createWithSession(
            JournalEntryModel,
            { ...builtJ.entry, tenantId: ctx.tenantId, postingDate: postDate, financialYear: computeIndianFiscalYearCode(postDate) },
            session
          );
          jId = jDoc._id.toString();
        }
      }

      return await createWithSession(
        MessDiningLogModel,
        {
          tenantId: ctx.tenantId,
          ...d,
          journalEntryId: jId,
          recordedBy: ctx.email,
          recordedAt: postDate,
        },
        session
      );
    });

    await this.logAudit(ctx, 'RESIDENTIAL_MESS', 'MESS_LOG_RECORDED', (created as any)._id.toString(), `${d.monthKey} (${d.mealsServed} meals)`);
    return plain(created);
  }

  static async listTransportRoutes(tenantId: string) {
    const docs = await TransportRouteLedgerModel.find({ tenantId }).sort({ routeCode: 1 }).setOptions({
      tenantContext: { tenantId },
    });
    const routes = docs.map((d) => plain(d));
    return computeTransportRouteProfitability(routes);
  }

  static async upsertTransportRoute(ctx: FinanceActorContext, body: any) {
    if (!FINANCE_MANAGER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Insufficient privilege to manage transport route accounting.');
    }
    const parsed = UpsertTransportRouteSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid transport route payload', parsed.error.flatten());
    const d = parsed.data;
    const updated = await TransportRouteLedgerModel.findOneAndUpdate(
      { tenantId: ctx.tenantId, routeCode: d.routeCode },
      { $set: d },
      { new: true, upsert: true }
    ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });

    await this.logAudit(ctx, 'RESIDENTIAL_TRANSPORT', 'UPSERT_TRANSPORT_ROUTE', updated._id.toString(), `${d.routeCode} (${d.vehicleNumber})`);
    return plain(updated);
  }

  static async listDepositLedgers(tenantId: string) {
    const docs = await DepositLedgerModel.find({ tenantId }).sort({ createdAt: -1 }).setOptions({
      tenantContext: { tenantId },
    });
    return docs.map((d) => plain(d));
  }

  static async recordCautionDeposit(ctx: FinanceActorContext, body: any) {
    const parsed = RecordDepositSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid deposit receipt payload', parsed.error.flatten());
    const d = parsed.data;

    const today = new Date().toISOString().slice(0, 10);
    await this.ensurePeriodWritable(ctx.tenantId, today);
    const settings = await this.getOrCreateSettings(ctx.tenantId);

    const account = await StudentFeeAccountModel.findOne({
      tenantId: ctx.tenantId,
      studentId: d.studentId,
    }).setOptions({ tenantContext: { tenantId: ctx.tenantId } });
    if (!account) throw new NotFoundError('Student fee account not found');

    const glCode = d.depositType === 'SECURITY' ? '2010' : '2011';
    const glName = glCode === '2010' ? 'Security Deposits Payable' : 'Hostel Caution Deposits';
    const amt = roundMoney(d.amount);
    const vchSeq = await this.nextSequence(ctx.tenantId, 'voucherSequence');
    const depositNo = `DEP-${settings.receiptPrefix}-${vchSeq}`;

    // Refundable deposit MUST credit a Liability GL (2010/2011), never Earned Income!
    const builtJ = buildBalancedJournalEntry({
      id: `jrnl-dep-${vchSeq}`,
      tenantId: ctx.tenantId,
      voucherNo: depositNo,
      voucherType: 'RECEIPT',
      entryDate: today,
      sourceModule: 'FEE_PAYMENT',
      sourceDocId: depositNo,
      narration: `Refundable ${d.depositType} deposit (${depositNo}) held for ${account.studentName} (${account.rollNo})`,
      lines: [
        {
          glAccountId: d.mode === 'CASH' ? 'gl-cash' : 'gl-bank',
          glAccountCode: d.mode === 'CASH' ? '1001' : '1002',
          glAccountName: d.mode === 'CASH' ? 'Cash in Hand' : 'Institutional Bank Account (Main)',
          debit: amt,
          credit: 0,
        },
        { glAccountId: `gl-${glCode}`, glAccountCode: glCode, glAccountName: glName, debit: 0, credit: amt },
      ],
      postedBy: ctx.email,
    });

    const created = await runInDbTransaction(async (session) => {
      let jId: string | undefined;
      if (builtJ.ok && builtJ.entry) {
        const jDoc: any = await createWithSession(
          JournalEntryModel,
          { ...builtJ.entry, tenantId: ctx.tenantId, postingDate: today, financialYear: computeIndianFiscalYearCode(today) },
          session
        );
        jId = jDoc._id.toString();
      }

      const dep: any = await createWithSession(
        DepositLedgerModel,
        {
          tenantId: ctx.tenantId,
          depositNo,
          studentId: account.studentId,
          studentName: account.studentName,
          rollNo: account.rollNo,
          depositType: d.depositType,
          glAccountCode: glCode,
          receiptAmount: amt,
          damageRecoveryAmount: 0,
          forfeitedAmount: 0,
          refundedAmount: 0,
          balanceHeld: amt,
          status: 'HELD',
          receivedDate: today,
          journalEntryId: jId,
        },
        session
      );

      await applySession(
        StudentFeeAccountModel.findOneAndUpdate(
          { _id: account._id, tenantId: ctx.tenantId },
          { $inc: { securityDepositHeld: amt, versionLock: 1 } }
        ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
        session
      );

      return dep;
    });

    await this.logAudit(ctx, 'DEPOSITS', 'DEPOSIT_HELD', created._id.toString(), `${depositNo} ${amt} -> Liability GL ${glCode}`);
    return plain(created);
  }

  static async settleCautionDeposit(ctx: FinanceActorContext, depositId: string, body: any) {
    if (!APPROVER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Only Institution Admin/Owner can authorize caution deposit exit settlements.');
    }
    const parsed = SettleDepositSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid deposit settlement payload', parsed.error.flatten());
    const d = parsed.data;

    const dep = await DepositLedgerModel.findOne({ _id: depositId, tenantId: ctx.tenantId }).setOptions({
      tenantContext: { tenantId: ctx.tenantId },
    });
    if (!dep) throw new NotFoundError('Deposit ledger entry not found');
    if (dep.status === 'SETTLED') throw new ConflictError(`Deposit ${dep.depositNo} is already settled.`);

    const totalSettledMinor = toMinorUnits(d.damageRecoveryAmount) + toMinorUnits(d.forfeitedAmount) + toMinorUnits(d.refundAmount);
    if (totalSettledMinor <= 0) throw new ValidationError('Settlement total must be greater than zero.');
    if (totalSettledMinor > toMinorUnits(dep.balanceHeld)) {
      throw new ValidationError(`Total settlement (${fromMinorUnits(totalSettledMinor)}) exceeds balance held (${dep.balanceHeld}).`);
    }

    const settleDate = new Date().toISOString().slice(0, 10);
    await this.ensurePeriodWritable(ctx.tenantId, settleDate);
    const settings = await this.getOrCreateSettings(ctx.tenantId);

    const totalSettled = fromMinorUnits(totalSettledMinor);
    const incomeRecoveryMinor = toMinorUnits(d.damageRecoveryAmount) + toMinorUnits(d.forfeitedAmount);
    const refundMinor = toMinorUnits(d.refundAmount);

    const glName = dep.glAccountCode === '2010' ? 'Security Deposits Payable' : 'Hostel Caution Deposits';
    const lines: IJournalLine[] = [
      { glAccountId: `gl-${dep.glAccountCode}`, glAccountCode: dep.glAccountCode, glAccountName: glName, debit: totalSettled, credit: 0 },
    ];
    if (incomeRecoveryMinor > 0) {
      lines.push({
        glAccountId: 'gl-4090',
        glAccountCode: '4090',
        glAccountName: 'Other Student & Misc Fees',
        debit: 0,
        credit: fromMinorUnits(incomeRecoveryMinor),
      });
    }
    if (refundMinor > 0) {
      lines.push({
        glAccountId: 'gl-bank',
        glAccountCode: '1002',
        glAccountName: 'Institutional Bank Account (Main)',
        debit: 0,
        credit: fromMinorUnits(refundMinor),
      });
    }

    const vchSeq = await this.nextSequence(ctx.tenantId, 'voucherSequence');
    const voucherNo = `DEP-SET-${settings.voucherPrefix}-${vchSeq}`;
    const builtJ = buildBalancedJournalEntry({
      id: `jrnl-depset-${vchSeq}`,
      tenantId: ctx.tenantId,
      voucherNo,
      voucherType: 'PAYMENT',
      entryDate: settleDate,
      sourceModule: 'REFUND',
      sourceDocId: dep.depositNo,
      narration: `Caution deposit exit settlement ${dep.depositNo}: ${d.settlementNotes}`,
      lines,
      postedBy: ctx.email,
    });

    const nextBalance = fromMinorUnits(toMinorUnits(dep.balanceHeld) - totalSettledMinor);
    const nextStatus = nextBalance === 0 ? 'SETTLED' : 'PARTIAL_REFUNDED';

    const updated = await runInDbTransaction(async (session) => {
      if (builtJ.ok && builtJ.entry) {
        await createWithSession(
          JournalEntryModel,
          { ...builtJ.entry, tenantId: ctx.tenantId, postingDate: settleDate, financialYear: computeIndianFiscalYearCode(settleDate) },
          session
        );
      }

      const resDep = await applySession(
        DepositLedgerModel.findOneAndUpdate(
          { _id: dep._id, tenantId: ctx.tenantId },
          {
            $set: {
              balanceHeld: nextBalance,
              status: nextStatus,
              settledDate: settleDate,
              settlementNotes: d.settlementNotes,
            },
            $inc: {
              damageRecoveryAmount: roundMoney(d.damageRecoveryAmount),
              forfeitedAmount: roundMoney(d.forfeitedAmount),
              refundedAmount: roundMoney(d.refundAmount),
            },
          },
          { new: true }
        ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
        session
      );

      await applySession(
        StudentFeeAccountModel.findOneAndUpdate(
          { tenantId: ctx.tenantId, studentId: dep.studentId },
          { $inc: { securityDepositHeld: -totalSettled, totalRefunded: roundMoney(d.refundAmount), versionLock: 1 } }
        ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
        session
      );

      return resDep;
    });

    await this.logAudit(ctx, 'DEPOSITS', 'DEPOSIT_SETTLED', depositId, `${dep.depositNo} settled (${totalSettled})`);
    return plain(updated);
  }

  // ==========================================
  // 9. PRIORITY 4: PAYROLL GL BRIDGE, VENDORS/EXPENSES, GRANTS & FIXED ASSETS
  // ==========================================

  static async postPayrollGLFromHrms(
    ctx: { tenantId: string; email: string; role: UserRole },
    params: {
      runNo: string;
      monthYear: string;
      grossPay: number;
      netPay: number;
      deductionsTotal: number;
      stage: 'FINANCE_APPROVED' | 'FINALIZED' | 'DISBURSED' | 'REVERSED';
      session?: ClientSession | null;
    }
  ) {
    const { runNo, monthYear, grossPay, netPay, deductionsTotal, stage, session = null } = params;
    const gross = roundMoney(grossPay);
    const net = roundMoney(netPay);
    const ded = roundMoney(Math.max(0, deductionsTotal));
    if (gross <= 0 && net <= 0) return null;

    const today = new Date().toISOString().slice(0, 10);
    const settings = await this.getOrCreateSettings(ctx.tenantId);

    if (stage === 'FINANCE_APPROVED' || stage === 'FINALIZED') {
      const sourceDocId = `${runNo}-ACCRUAL`;
      const exists = await JournalEntryModel.findOne({
        tenantId: ctx.tenantId,
        sourceModule: 'PAYROLL',
        sourceDocId,
      })
        .session(session)
        .setOptions({ tenantContext: { tenantId: ctx.tenantId } });
      if (exists) return plain(exists);

      const vchSeq = await this.nextSequence(ctx.tenantId, 'voucherSequence');
      const voucherNo = `PAY-${settings.voucherPrefix}-${vchSeq}`;
      const crSumMinor = toMinorUnits(net) + toMinorUnits(ded);
      const adjGross = crSumMinor > 0 ? fromMinorUnits(crSumMinor) : gross;
      const lines: IJournalLine[] = [
        { glAccountId: 'gl-5001', glAccountCode: '5001', glAccountName: 'Faculty & Teaching Salary', debit: adjGross, credit: 0 },
        { glAccountId: 'gl-2200', glAccountCode: '2200', glAccountName: 'Salary Payable', debit: 0, credit: net },
      ];
      if (ded > 0) {
        lines.push({
          glAccountId: 'gl-2210',
          glAccountCode: '2210',
          glAccountName: 'Statutory Deductions Payable (EPF/ESI/PT/TDS)',
          debit: 0,
          credit: ded,
        });
      }
      const builtJ = buildBalancedJournalEntry({
        id: `jrnl-pay-${vchSeq}`,
        tenantId: ctx.tenantId,
        voucherNo,
        voucherType: 'JOURNAL',
        entryDate: today,
        sourceModule: 'PAYROLL',
        sourceDocId,
        narration: `Payroll accrual ${runNo} (${monthYear})`,
        lines,
        postedBy: ctx.email,
      });
      if (!builtJ.ok || !builtJ.entry) return null;
      const doc = await createWithSession(
        JournalEntryModel,
        { ...builtJ.entry, tenantId: ctx.tenantId, postingDate: today, financialYear: computeIndianFiscalYearCode(today) },
        session
      );
      return plain(doc);
    }

    if (stage === 'DISBURSED' && net > 0) {
      const sourceDocId = `${runNo}-DISBURSED`;
      const exists = await JournalEntryModel.findOne({
        tenantId: ctx.tenantId,
        sourceModule: 'PAYROLL',
        sourceDocId,
      })
        .session(session)
        .setOptions({ tenantContext: { tenantId: ctx.tenantId } });
      if (exists) return plain(exists);

      const vchSeq = await this.nextSequence(ctx.tenantId, 'voucherSequence');
      const voucherNo = `PAY-DISB-${settings.voucherPrefix}-${vchSeq}`;
      const builtJ = buildBalancedJournalEntry({
        id: `jrnl-payd-${vchSeq}`,
        tenantId: ctx.tenantId,
        voucherNo,
        voucherType: 'PAYMENT',
        entryDate: today,
        sourceModule: 'PAYROLL',
        sourceDocId,
        narration: `Salary bank disbursement for ${runNo} (${monthYear})`,
        lines: [
          { glAccountId: 'gl-2200', glAccountCode: '2200', glAccountName: 'Salary Payable', debit: net, credit: 0 },
          { glAccountId: 'gl-bank', glAccountCode: '1002', glAccountName: 'Institutional Bank Account (Main)', debit: 0, credit: net },
        ],
        postedBy: ctx.email,
      });
      if (!builtJ.ok || !builtJ.entry) return null;
      const doc = await createWithSession(
        JournalEntryModel,
        { ...builtJ.entry, tenantId: ctx.tenantId, postingDate: today, financialYear: computeIndianFiscalYearCode(today) },
        session
      );
      return plain(doc);
    }

    if (stage === 'REVERSED') {
      const prevJournals = await JournalEntryModel.find({
        tenantId: ctx.tenantId,
        sourceModule: 'PAYROLL',
        sourceDocId: { $in: [`${runNo}-ACCRUAL`, `${runNo}-DISBURSED`] },
        reversedByEntryId: { $exists: false },
      })
        .session(session)
        .setOptions({ tenantContext: { tenantId: ctx.tenantId } });

      for (const orig of prevJournals) {
        const vchSeq = await this.nextSequence(ctx.tenantId, 'voucherSequence');
        const voucherNo = `${settings.voucherPrefix}-REV-${vchSeq}`;
        const builtJ = buildBalancedJournalEntry({
          id: `jrnl-payrev-${vchSeq}`,
          tenantId: ctx.tenantId,
          voucherNo,
          voucherType: 'JOURNAL',
          entryDate: today,
          sourceModule: 'REVERSAL',
          sourceDocId: orig._id.toString(),
          narration: `Payroll reversal for ${runNo} (${orig.voucherNo})`,
          lines: (orig.lines || []).map((l: IJournalLine) => ({ ...l, debit: l.credit, credit: l.debit })),
          postedBy: ctx.email,
          reversalOfEntryId: orig._id.toString(),
        });
        if (builtJ.ok && builtJ.entry) {
          const revDoc: any = await createWithSession(
            JournalEntryModel,
            { ...builtJ.entry, tenantId: ctx.tenantId, postingDate: today, financialYear: computeIndianFiscalYearCode(today), locked: true },
            session
          );
          await applySession(
            JournalEntryModel.findOneAndUpdate(
              { _id: orig._id, tenantId: ctx.tenantId },
              { $set: { reversedByEntryId: revDoc._id.toString(), approvalStatus: 'REVERSED', locked: true } }
            ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
            session
          );
        }
      }
    }

    return null;
  }

  static async upsertVendor(ctx: FinanceActorContext, body: any) {
    if (!FINANCE_MANAGER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Insufficient privilege to manage vendor master.');
    }
    const parsed = UpsertVendorSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid vendor payload', parsed.error.flatten());
    const d = parsed.data;
    const updated = await VendorAccountModel.findOneAndUpdate(
      { tenantId: ctx.tenantId, vendorCode: d.vendorCode },
      { $set: d, $setOnInsert: { totalPurchases: 0, totalPaid: 0, outstandingPayable: 0, active: true } },
      { new: true, upsert: true }
    ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });

    await this.logAudit(ctx, 'VENDORS', 'UPSERT_VENDOR', updated._id.toString(), `${d.vendorCode} (${d.name})`);
    return plain(updated);
  }

  static async createExpenseBill(ctx: FinanceActorContext, body: any) {
    if (!FINANCE_MANAGER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Insufficient privilege to record expense bills.');
    }
    const parsed = CreateExpenseBillSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid expense bill payload', parsed.error.flatten());
    const d = parsed.data;
    const billDate = d.billDate || new Date().toISOString().slice(0, 10);
    await this.ensurePeriodWritable(ctx.tenantId, billDate);
    const settings = await this.getOrCreateSettings(ctx.tenantId);

    const grossMinor = toMinorUnits(d.grossAmount) + toMinorUnits(d.taxAmount);
    const tdsMinor = Math.min(grossMinor, toMinorUnits(d.tdsAmount));
    const netMinor = grossMinor - tdsMinor;
    const netPayable = fromMinorUnits(netMinor);

    const expSeq = await this.nextSequence(ctx.tenantId, 'expenseSequence');
    const vchSeq = await this.nextSequence(ctx.tenantId, 'voucherSequence');
    const billNumber = `EXP-${expSeq}`;
    const voucherNo = `${settings.voucherPrefix}-${vchSeq}`;

    const glLines: IJournalLine[] = [
      { glAccountId: `gl-${d.glExpenseCode}`, glAccountCode: d.glExpenseCode, glAccountName: d.title, debit: fromMinorUnits(grossMinor), credit: 0 },
      { glAccountId: 'gl-2100', glAccountCode: '2100', glAccountName: 'Vendor & Sundry Payables', debit: 0, credit: netPayable },
    ];
    if (tdsMinor > 0) {
      glLines.push({
        glAccountId: 'gl-2210',
        glAccountCode: '2210',
        glAccountName: 'Statutory Deductions Payable (EPF/ESI/PT/TDS)',
        debit: 0,
        credit: fromMinorUnits(tdsMinor),
      });
    }

    const builtJ = buildBalancedJournalEntry({
      id: `jrnl-exp-${vchSeq}`,
      tenantId: ctx.tenantId,
      voucherNo,
      voucherType: 'PURCHASE',
      entryDate: billDate,
      sourceModule: 'EXPENSE_BILL',
      sourceDocId: billNumber,
      narration: `Vendor bill ${billNumber} (${d.vendorName}): ${d.title}`,
      lines: glLines,
      postedBy: ctx.email,
    });

    const created = await runInDbTransaction(async (session) => {
      let jId: string | undefined;
      if (builtJ.ok && builtJ.entry) {
        const jDoc: any = await createWithSession(
          JournalEntryModel,
          { ...builtJ.entry, tenantId: ctx.tenantId, postingDate: billDate, financialYear: computeIndianFiscalYearCode(billDate) },
          session
        );
        jId = jDoc._id.toString();
      }

      const bill: any = await createWithSession(
        ExpenseBillModel,
        {
          tenantId: ctx.tenantId,
          billNumber,
          title: d.title,
          category: d.category,
          department: d.department,
          costCenter: d.costCenter,
          vendorId: d.vendorId,
          vendorName: d.vendorName,
          vendorInvoiceNo: d.vendorInvoiceNo,
          billDate,
          dueDate: d.dueDate,
          grossAmount: roundMoney(d.grossAmount),
          taxAmount: roundMoney(d.taxAmount),
          tdsAmount: fromMinorUnits(tdsMinor),
          netPayable,
          paidAmount: 0,
          balanceAmount: netPayable,
          budgetId: d.budgetId,
          description: d.description,
          submittedBy: ctx.email,
          status: 'APPROVED',
          journalEntryId: jId,
          glExpenseAccountId: d.glExpenseCode,
        },
        session
      );

      if (d.vendorId) {
        await applySession(
          VendorAccountModel.findOneAndUpdate(
            { _id: d.vendorId, tenantId: ctx.tenantId },
            { $inc: { totalPurchases: netPayable, outstandingPayable: netPayable } }
          ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
          session
        );
      }

      return bill;
    });

    await this.logAudit(ctx, 'EXPENSES', 'EXPENSE_BILL_POSTED', created._id.toString(), `${billNumber} net ${netPayable}`);
    return plain(created);
  }

  static async payExpenseBill(ctx: FinanceActorContext, billId: string, body: any) {
    if (!APPROVER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Only Institution Admin/Owner can disburse vendor payments.');
    }
    const parsed = PayExpenseBillSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid vendor payment payload', parsed.error.flatten());
    const d = parsed.data;

    const bill = await ExpenseBillModel.findOne({ _id: billId, tenantId: ctx.tenantId }).setOptions({
      tenantContext: { tenantId: ctx.tenantId },
    });
    if (!bill) throw new NotFoundError('Expense bill not found');
    const payMinor = toMinorUnits(d.amount);
    if (payMinor > toMinorUnits(bill.balanceAmount)) {
      throw new ValidationError(`Payment (${d.amount}) exceeds bill balance (${bill.balanceAmount}).`);
    }

    const payDate = new Date().toISOString().slice(0, 10);
    await this.ensurePeriodWritable(ctx.tenantId, payDate);
    const settings = await this.getOrCreateSettings(ctx.tenantId);
    const vchSeq = await this.nextSequence(ctx.tenantId, 'voucherSequence');
    const voucherNo = `VP-${settings.voucherPrefix}-${vchSeq}`;
    const payAmt = fromMinorUnits(payMinor);

    const builtJ = buildBalancedJournalEntry({
      id: `jrnl-vp-${vchSeq}`,
      tenantId: ctx.tenantId,
      voucherNo,
      voucherType: 'PAYMENT',
      entryDate: payDate,
      sourceModule: 'VENDOR_PAYMENT',
      sourceDocId: bill.billNumber,
      narration: `Vendor payment ${voucherNo} for ${bill.billNumber} (${bill.vendorName}) via ${d.mode}`,
      lines: [
        { glAccountId: 'gl-2100', glAccountCode: '2100', glAccountName: 'Vendor & Sundry Payables', debit: payAmt, credit: 0 },
        {
          glAccountId: d.mode === 'CASH' ? 'gl-cash' : 'gl-bank',
          glAccountCode: d.mode === 'CASH' ? '1001' : '1002',
          glAccountName: d.mode === 'CASH' ? 'Cash in Hand' : 'Institutional Bank Account (Main)',
          debit: 0,
          credit: payAmt,
        },
      ],
      postedBy: ctx.email,
    });

    const nextPaid = fromMinorUnits(toMinorUnits(bill.paidAmount) + payMinor);
    const nextBal = Math.max(0, fromMinorUnits(toMinorUnits(bill.balanceAmount) - payMinor));

    const updated = await runInDbTransaction(async (session) => {
      if (builtJ.ok && builtJ.entry) {
        await createWithSession(
          JournalEntryModel,
          { ...builtJ.entry, tenantId: ctx.tenantId, postingDate: payDate, financialYear: computeIndianFiscalYearCode(payDate) },
          session
        );
      }

      const resBill = await applySession(
        ExpenseBillModel.findOneAndUpdate(
          { _id: bill._id, tenantId: ctx.tenantId },
          {
            $set: { paidAmount: nextPaid, balanceAmount: nextBal, status: nextBal === 0 ? 'PAID' : 'PARTIAL' },
            $push: { paymentHistory: { date: payDate, amount: payAmt, mode: d.mode, ref: d.referenceNo, voucherNo } },
          },
          { new: true }
        ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
        session
      );

      if (bill.vendorId) {
        await applySession(
          VendorAccountModel.findOneAndUpdate(
            { _id: bill.vendorId, tenantId: ctx.tenantId },
            { $inc: { totalPaid: payAmt, outstandingPayable: -payAmt } }
          ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
          session
        );
      }

      return resBill;
    });

    await this.logAudit(ctx, 'EXPENSES', 'VENDOR_PAYMENT_POSTED', billId, `${voucherNo} paid ${payAmt}`);
    return plain(updated);
  }

  static async listGrantsAndDonations(tenantId: string) {
    const docs = await GrantDonationModel.find({ tenantId }).sort({ createdAt: -1 }).setOptions({
      tenantContext: { tenantId },
    });
    return docs.map((d) => plain(d));
  }

  static async recordGrantOrDonation(ctx: FinanceActorContext, body: any) {
    if (!FINANCE_MANAGER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Insufficient privilege to record institutional grants or donations.');
    }
    const parsed = CreateGrantDonationSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid grant/donation payload', parsed.error.flatten());
    const d = parsed.data;
    const recDate = d.receivedDate || new Date().toISOString().slice(0, 10);
    await this.ensurePeriodWritable(ctx.tenantId, recDate);
    const settings = await this.getOrCreateSettings(ctx.tenantId);

    const amt = roundMoney(d.receivedAmount);
    const vchSeq = await this.nextSequence(ctx.tenantId, 'voucherSequence');
    const referenceNo = `GRN-${settings.receiptPrefix}-${vchSeq}`;

    // Conditional grants sit as Liability (2400) until utilized; Endowments go to Restricted Equity (3010); Unconditional Donations go to Income (4102)
    const crAccount = d.isConditional
      ? { code: '2400', name: 'Conditional Grants Unutilized Liability' }
      : d.fundType === 'ENDOWMENT'
      ? { code: '3010', name: 'Restricted Endowment Fund' }
      : d.fundType === 'GOVERNMENT_GRANT' || d.fundType === 'RESEARCH_GRANT'
      ? { code: '4103', name: 'Government & Research Grants Recognized' }
      : { code: '4102', name: 'Donations & Sponsorships' };

    const builtJ = buildBalancedJournalEntry({
      id: `jrnl-gr-${vchSeq}`,
      tenantId: ctx.tenantId,
      voucherNo: referenceNo,
      voucherType: 'RECEIPT',
      entryDate: recDate,
      sourceModule: 'FEE_PAYMENT',
      sourceDocId: referenceNo,
      narration: `${d.fundType} received from ${d.donorName}: ${d.purpose}`,
      lines: [
        {
          glAccountId: d.mode === 'CASH' ? 'gl-cash' : 'gl-bank',
          glAccountCode: d.mode === 'CASH' ? '1001' : '1002',
          glAccountName: d.mode === 'CASH' ? 'Cash in Hand' : 'Institutional Bank Account (Main)',
          debit: amt,
          credit: 0,
        },
        { glAccountId: `gl-${crAccount.code}`, glAccountCode: crAccount.code, glAccountName: crAccount.name, debit: 0, credit: amt },
      ],
      postedBy: ctx.email,
    });

    const created = await runInDbTransaction(async (session) => {
      let jId: string | undefined;
      if (builtJ.ok && builtJ.entry) {
        const jDoc: any = await createWithSession(
          JournalEntryModel,
          { ...builtJ.entry, tenantId: ctx.tenantId, postingDate: recDate, financialYear: computeIndianFiscalYearCode(recDate) },
          session
        );
        jId = jDoc._id.toString();
      }
      return await createWithSession(
        GrantDonationModel,
        {
          tenantId: ctx.tenantId,
          referenceNo,
          fundType: d.fundType,
          donorName: d.donorName,
          purpose: d.purpose,
          isConditional: d.isConditional,
          sanctionedAmount: amt,
          receivedAmount: amt,
          utilizedAmount: d.isConditional ? 0 : amt,
          balanceAmount: d.isConditional ? amt : 0,
          receivedDate: recDate,
          glAccountCode: crAccount.code,
          status: d.isConditional ? 'ACTIVE' : 'UTILIZED',
          journalEntryId: jId,
        },
        session
      );
    });

    await this.logAudit(ctx, 'GRANTS', 'GRANT_RECORDED', (created as any)._id.toString(), `${referenceNo} ${amt} -> GL ${crAccount.code}`);
    return plain(created);
  }

  static async utilizeConditionalGrant(ctx: FinanceActorContext, grantId: string, body: any) {
    if (!APPROVER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Only Institution Admin/Owner can recognize conditional grant utilization.');
    }
    const parsed = UtilizeGrantSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid grant utilization payload', parsed.error.flatten());
    const grant = await GrantDonationModel.findOne({ _id: grantId, tenantId: ctx.tenantId }).setOptions({
      tenantContext: { tenantId: ctx.tenantId },
    });
    if (!grant) throw new NotFoundError('Grant record not found');
    const amtMinor = toMinorUnits(parsed.data.amount);
    if (amtMinor > toMinorUnits(grant.balanceAmount)) {
      throw new ValidationError(`Utilization (${parsed.data.amount}) exceeds unutilized balance (${grant.balanceAmount}).`);
    }

    const utilDate = new Date().toISOString().slice(0, 10);
    await this.ensurePeriodWritable(ctx.tenantId, utilDate);
    const settings = await this.getOrCreateSettings(ctx.tenantId);
    const vchSeq = await this.nextSequence(ctx.tenantId, 'voucherSequence');
    const voucherNo = `GR-UTL-${settings.voucherPrefix}-${vchSeq}`;
    const amt = fromMinorUnits(amtMinor);

    const builtJ = buildBalancedJournalEntry({
      id: `jrnl-grutl-${vchSeq}`,
      tenantId: ctx.tenantId,
      voucherNo,
      voucherType: 'JOURNAL',
      entryDate: utilDate,
      sourceModule: 'MANUAL_JOURNAL',
      sourceDocId: grant.referenceNo,
      narration: `Recognize conditional grant ${grant.referenceNo}: ${parsed.data.utilizationNote}`,
      lines: [
        { glAccountId: 'gl-2400', glAccountCode: '2400', glAccountName: 'Conditional Grants Unutilized Liability', debit: amt, credit: 0 },
        { glAccountId: 'gl-4103', glAccountCode: '4103', glAccountName: 'Government & Research Grants Recognized', debit: 0, credit: amt },
      ],
      postedBy: ctx.email,
    });

    const nextBal = fromMinorUnits(toMinorUnits(grant.balanceAmount) - amtMinor);
    const updated = await runInDbTransaction(async (session) => {
      if (builtJ.ok && builtJ.entry) {
        await createWithSession(
          JournalEntryModel,
          { ...builtJ.entry, tenantId: ctx.tenantId, postingDate: utilDate, financialYear: computeIndianFiscalYearCode(utilDate) },
          session
        );
      }
      return await applySession(
        GrantDonationModel.findOneAndUpdate(
          { _id: grant._id, tenantId: ctx.tenantId },
          { $set: { balanceAmount: nextBal, status: nextBal === 0 ? 'UTILIZED' : 'ACTIVE' }, $inc: { utilizedAmount: amt } },
          { new: true }
        ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
        session
      );
    });

    await this.logAudit(ctx, 'GRANTS', 'GRANT_UTILIZED', grantId, `Recognized ${amt} on ${grant.referenceNo}`);
    return plain(updated);
  }

  static async listFixedAssets(tenantId: string) {
    const docs = await FixedAssetModel.find({ tenantId }).sort({ assetCode: 1 }).setOptions({
      tenantContext: { tenantId },
    });
    return docs.map((d) => plain(d));
  }

  static async registerFixedAsset(ctx: FinanceActorContext, body: any) {
    if (!FINANCE_MANAGER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Insufficient privilege to capitalize fixed assets.');
    }
    const parsed = CreateFixedAssetSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid fixed asset payload', parsed.error.flatten());
    const d = parsed.data;
    await this.ensurePeriodWritable(ctx.tenantId, d.acquisitionDate);
    const settings = await this.getOrCreateSettings(ctx.tenantId);

    const glByCategory: Record<string, { code: string; name: string }> = {
      FURNITURE: { code: '1501', name: 'Furniture & Fixtures' },
      COMPUTERS: { code: '1502', name: 'Computers & IT Infrastructure' },
      LAB_EQUIPMENT: { code: '1503', name: 'Laboratory Equipment' },
      LIBRARY_BOOKS: { code: '1504', name: 'Library Books & Periodicals' },
      BUILDING: { code: '1505', name: 'Campus Buildings & Structures' },
      LAND: { code: '1506', name: 'Campus Land' },
      VEHICLE: { code: '1507', name: 'Transport Vehicles & Buses' },
    };
    const assetGL = glByCategory[d.category] || glByCategory.FURNITURE;
    const cost = roundMoney(d.cost);
    const vchSeq = await this.nextSequence(ctx.tenantId, 'voucherSequence');
    const voucherNo = `FA-${settings.voucherPrefix}-${vchSeq}`;

    const builtJ = buildBalancedJournalEntry({
      id: `jrnl-fa-${vchSeq}`,
      tenantId: ctx.tenantId,
      voucherNo,
      voucherType: d.paymentMode === 'VENDOR_CREDIT' ? 'PURCHASE' : 'PAYMENT',
      entryDate: d.acquisitionDate,
      sourceModule: 'EXPENSE_BILL',
      sourceDocId: d.assetCode,
      narration: `Capitalize fixed asset ${d.assetCode}: ${d.name}`,
      lines: [
        { glAccountId: `gl-${assetGL.code}`, glAccountCode: assetGL.code, glAccountName: assetGL.name, debit: cost, credit: 0 },
        d.paymentMode === 'VENDOR_CREDIT'
          ? { glAccountId: 'gl-2100', glAccountCode: '2100', glAccountName: 'Vendor & Sundry Payables', debit: 0, credit: cost }
          : { glAccountId: 'gl-bank', glAccountCode: '1002', glAccountName: 'Institutional Bank Account (Main)', debit: 0, credit: cost },
      ],
      postedBy: ctx.email,
    });

    const created = await runInDbTransaction(async (session) => {
      if (builtJ.ok && builtJ.entry) {
        await createWithSession(
          JournalEntryModel,
          { ...builtJ.entry, tenantId: ctx.tenantId, postingDate: d.acquisitionDate, financialYear: computeIndianFiscalYearCode(d.acquisitionDate) },
          session
        );
      }
      return await createWithSession(
        FixedAssetModel,
        {
          tenantId: ctx.tenantId,
          assetCode: d.assetCode,
          name: d.name,
          category: d.category,
          acquisitionDate: d.acquisitionDate,
          cost,
          salvageValue: roundMoney(d.salvageValue),
          usefulLifeYears: d.usefulLifeYears,
          depreciationMethod: d.depreciationMethod,
          annualRatePct: d.annualRatePct,
          accumulatedDepreciation: 0,
          netBookValue: cost,
          glAssetCode: assetGL.code,
          location: d.location,
          status: 'ACTIVE',
        },
        session
      );
    });

    await this.logAudit(ctx, 'FIXED_ASSETS', 'ASSET_CAPITALIZED', (created as any)._id.toString(), `${d.assetCode} (${cost})`);
    return plain(created);
  }

  static async runMonthlyDepreciation(ctx: FinanceActorContext, body: any) {
    if (!APPROVER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Only Institution Admin/Owner can post monthly depreciation.');
    }
    const parsed = RunDepreciationSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid depreciation periodKey (YYYY-MM)', parsed.error.flatten());
    const postDate = `${parsed.data.periodKey}-28`;
    await this.ensurePeriodWritable(ctx.tenantId, postDate);
    const settings = await this.getOrCreateSettings(ctx.tenantId);

    const assets = await FixedAssetModel.find({ tenantId: ctx.tenantId, status: 'ACTIVE' }).setOptions({
      tenantContext: { tenantId: ctx.tenantId },
    });

    let totalDeprMinor = 0;
    const updates: Array<{ id: string; depr: number; nextAccum: number; nextNbv: number }> = [];
    for (const a of assets as any[]) {
      const depr = computeMonthlyAssetDepreciation(plain(a));
      if (depr <= 0) continue;
      const dMinor = toMinorUnits(depr);
      totalDeprMinor += dMinor;
      const nextAccum = fromMinorUnits(toMinorUnits(a.accumulatedDepreciation || 0) + dMinor);
      const nextNbv = Math.max(0, fromMinorUnits(toMinorUnits(a.cost) - toMinorUnits(nextAccum)));
      updates.push({ id: a._id.toString(), depr, nextAccum, nextNbv });
    }

    if (totalDeprMinor <= 0) return { processedAssets: 0, totalDepreciation: 0 };

    const totalDepr = fromMinorUnits(totalDeprMinor);
    const vchSeq = await this.nextSequence(ctx.tenantId, 'voucherSequence');
    const voucherNo = `DEP-${settings.voucherPrefix}-${vchSeq}`;
    const builtJ = buildBalancedJournalEntry({
      id: `jrnl-depr-${vchSeq}`,
      tenantId: ctx.tenantId,
      voucherNo,
      voucherType: 'JOURNAL',
      entryDate: postDate,
      sourceModule: 'MANUAL_JOURNAL',
      sourceDocId: `DEPR-${parsed.data.periodKey}`,
      narration: `Monthly depreciation run for ${parsed.data.periodKey} across ${updates.length} active assets`,
      lines: [
        { glAccountId: 'gl-5500', glAccountCode: '5500', glAccountName: 'Depreciation Expense', debit: totalDepr, credit: 0 },
        { glAccountId: 'gl-1590', glAccountCode: '1590', glAccountName: 'Accumulated Depreciation', debit: 0, credit: totalDepr },
      ],
      postedBy: ctx.email,
    });

    await runInDbTransaction(async (session) => {
      if (builtJ.ok && builtJ.entry) {
        await createWithSession(
          JournalEntryModel,
          { ...builtJ.entry, tenantId: ctx.tenantId, postingDate: postDate, financialYear: computeIndianFiscalYearCode(postDate) },
          session
        );
      }
      for (const u of updates) {
        await applySession(
          FixedAssetModel.findOneAndUpdate(
            { _id: u.id, tenantId: ctx.tenantId },
            { $set: { accumulatedDepreciation: u.nextAccum, netBookValue: u.nextNbv } }
          ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
          session
        );
      }
    });

    await this.logAudit(ctx, 'FIXED_ASSETS', 'DEPRECIATION_RUN', parsed.data.periodKey, `Posted ${totalDepr} depreciation across ${updates.length} assets`);
    return { processedAssets: updates.length, totalDepreciation: totalDepr };
  }

  // ==========================================
  // 10. PRIORITY 5: STATUTORY TAX, INTELLIGENCE & AUDIT PACK
  // ==========================================

  static async getStatutoryTaxSummary(tenantId: string, fromDate?: string, toDate?: string) {
    const [invoices, expenseBills] = await Promise.all([
      FeeInvoiceModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } }),
      ExpenseBillModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } }),
    ]);
    return computeStatutoryTaxSummary({
      invoices: invoices.map((i) => plain(i)),
      expenseBills: expenseBills.map((b) => plain(b)),
      fromDate,
      toDate,
    });
  }

  static async getFinancialIntelligence(tenantId: string) {
    const [accounts, expenseBills, glAccounts, journals, fixedAssets, grants, messLogs, transportRoutes] = await Promise.all([
      StudentFeeAccountModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } }),
      ExpenseBillModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } }),
      this.listGLAccounts(tenantId),
      JournalEntryModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } }),
      FixedAssetModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } }),
      GrantDonationModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } }),
      MessDiningLogModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } }),
      TransportRouteLedgerModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } }),
    ]);

    return computeFinancialIntelligenceSummary({
      accounts: accounts.map((a) => plain(a)),
      expenseBills: expenseBills.map((b) => plain(b)),
      glAccounts,
      journals: journals.map((j) => plain(j)),
      fixedAssets: fixedAssets.map((a) => plain(a)),
      grants: grants.map((g) => plain(g)),
      messLogs: messLogs.map((m) => plain(m)),
      transportRoutes: transportRoutes.map((r) => plain(r)),
    });
  }

  static async exportAuditPack(ctx: FinanceActorContext, fromDate?: string, toDate?: string) {
    const [statements, statutory, intelligence, auditLogs] = await Promise.all([
      this.getFinancialStatements(ctx.tenantId),
      this.getStatutoryTaxSummary(ctx.tenantId, fromDate, toDate),
      this.getFinancialIntelligence(ctx.tenantId),
      FinanceAuditLogModel.find({ tenantId: ctx.tenantId }).sort({ createdAt: -1 }).limit(250).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
    ]);

    await this.logAudit(ctx, 'AUDIT_PACK', 'EXPORT_AUDIT_PACK', ctx.tenantId, `Generated institutional audit pack (${fromDate || 'ALL'} to ${toDate || 'ALL'})`);
    return {
      generatedAt: new Date().toISOString(),
      generatedBy: ctx.email,
      fromDate: fromDate || null,
      toDate: toDate || null,
      statements,
      statutory,
      intelligence,
      auditLogs: auditLogs.map((l) => plain(l)),
    };
  }

  // ==========================================
  // 11. STORES, INVENTORY & MULTI-CAMPUS CONSOLIDATION
  // ==========================================

  static async listInventoryItems(tenantId: string) {
    const docs = await InventoryItemModel.find({ tenantId }).sort({ itemCode: 1 }).setOptions({
      tenantContext: { tenantId },
    });
    const items = docs.map((d) => plain(d));
    return { items, valuation: computeInventoryValuation(items) };
  }

  static async upsertInventoryItem(ctx: FinanceActorContext, body: any) {
    if (!FINANCE_MANAGER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Insufficient privilege to manage stores inventory.');
    }
    const parsed = UpsertInventoryItemSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid inventory item payload', parsed.error.flatten());
    const d = parsed.data;
    const glExpenseCode = d.category === 'MESS_PROVISIONS' ? '5202' : d.category === 'MAINTENANCE_STORES' ? '5103' : '5301';
    const totalValue = roundMoney(d.quantityOnHand * d.unitCost);

    const updated = await InventoryItemModel.findOneAndUpdate(
      { tenantId: ctx.tenantId, itemCode: d.itemCode },
      { $set: { ...d, glExpenseCode, totalValue, active: true } },
      { new: true, upsert: true }
    ).setOptions({ tenantContext: { tenantId: ctx.tenantId } });

    await this.logAudit(ctx, 'INVENTORY', 'UPSERT_ITEM', updated._id.toString(), `${d.itemCode} (${d.name})`);
    return plain(updated);
  }

  static async recordInventoryMovement(ctx: FinanceActorContext, itemId: string, body: any) {
    if (!FINANCE_MANAGER_ROLES.has(ctx.role)) {
      throw new ForbiddenError('Insufficient privilege to post inventory movements.');
    }
    const parsed = InventoryMovementSchema.safeParse(body);
    if (!parsed.success) throw new ValidationError('Invalid inventory movement', parsed.error.flatten());
    const d = parsed.data;

    const item = await InventoryItemModel.findOne({ _id: itemId, tenantId: ctx.tenantId }).setOptions({
      tenantContext: { tenantId: ctx.tenantId },
    });
    if (!item) throw new NotFoundError('Inventory item not found');

    const moveDate = new Date().toISOString().slice(0, 10);
    await this.ensurePeriodWritable(ctx.tenantId, moveDate);
    const settings = await this.getOrCreateSettings(ctx.tenantId);

    const effectiveUnitCost = d.unitCost !== undefined && d.unitCost > 0 ? d.unitCost : Number(item.unitCost || 0);
    const moveValue = roundMoney(d.quantity * effectiveUnitCost);

    let nextQty = Number(item.quantityOnHand || 0);
    if (d.movementType === 'PURCHASE_IN') nextQty += d.quantity;
    else if (d.movementType === 'ISSUE_OUT') {
      if (d.quantity > nextQty) throw new ValidationError(`Insufficient stock (${nextQty} ${item.unit} available).`);
      nextQty -= d.quantity;
    } else {
      nextQty = Math.max(0, nextQty - d.quantity);
    }

    const nextTotalValue = roundMoney(nextQty * effectiveUnitCost);
    const vchSeq = await this.nextSequence(ctx.tenantId, 'voucherSequence');
    const voucherNo = `INV-${settings.voucherPrefix}-${vchSeq}`;

    const glLines: IJournalLine[] =
      d.movementType === 'PURCHASE_IN'
        ? [
            { glAccountId: 'gl-1200', glAccountCode: '1200', glAccountName: 'Stores & Inventory Stock', debit: moveValue, credit: 0 },
            { glAccountId: 'gl-2100', glAccountCode: '2100', glAccountName: 'Vendor & Sundry Payables', debit: 0, credit: moveValue },
          ]
        : [
            { glAccountId: `gl-${item.glExpenseCode}`, glAccountCode: item.glExpenseCode, glAccountName: `Stock Issue (${item.category})`, debit: moveValue, credit: 0 },
            { glAccountId: 'gl-1200', glAccountCode: '1200', glAccountName: 'Stores & Inventory Stock', debit: 0, credit: moveValue },
          ];

    const builtJ = moveValue > 0
      ? buildBalancedJournalEntry({
          id: `jrnl-inv-${vchSeq}`,
          tenantId: ctx.tenantId,
          voucherNo,
          voucherType: d.movementType === 'PURCHASE_IN' ? 'PURCHASE' : 'JOURNAL',
          entryDate: moveDate,
          sourceModule: 'EXPENSE_BILL',
          sourceDocId: voucherNo,
          narration: `Inventory ${d.movementType} (${d.quantity} ${item.unit} of ${item.name}): ${d.notes}`,
          lines: glLines,
          postedBy: ctx.email,
        })
      : { ok: false, entry: null };

    const updated = await runInDbTransaction(async (session) => {
      if (builtJ.ok && builtJ.entry) {
        await createWithSession(
          JournalEntryModel,
          { ...builtJ.entry, tenantId: ctx.tenantId, postingDate: moveDate, financialYear: computeIndianFiscalYearCode(moveDate) },
          session
        );
      }
      return await applySession(
        InventoryItemModel.findOneAndUpdate(
          { _id: item._id, tenantId: ctx.tenantId },
          { $set: { quantityOnHand: nextQty, unitCost: effectiveUnitCost, totalValue: nextTotalValue } },
          { new: true }
        ).setOptions({ tenantContext: { tenantId: ctx.tenantId } }),
        session
      );
    });

    await this.logAudit(ctx, 'INVENTORY', `STOCK_${d.movementType}`, itemId, `${item.itemCode}: ${d.quantity} ${item.unit}`);
    return plain(updated);
  }

  static async getMultiCampusSummary(tenantId: string) {
    const [accounts, bills] = await Promise.all([
      StudentFeeAccountModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } }),
      ExpenseBillModel.find({ tenantId }).setOptions({ tenantContext: { tenantId } }),
    ]);
    return computeMultiCampusSummary(
      accounts.map((a) => plain(a)),
      bills.map((b) => plain(b))
    );
  }
}
