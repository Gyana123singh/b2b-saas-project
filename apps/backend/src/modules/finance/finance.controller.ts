import { NextFunction, Request, Response } from 'express';
import { FinanceService } from './finance.service';
import {
  ConcessionRequestModel,
  ExpenseBillModel,
  FeeInvoiceModel,
  FinanceAuditLogModel,
  PaymentTransactionModel,
  PayrollRunModel,
  RefundVoucherModel,
  StudentLedgerEntryModel,
  VendorAccountModel,
} from '../../database/models/finance.model';

function actorFromReq(req: Request) {
  return {
    tenantId: req.tenantContext!.tenantId,
    userId: req.tenantContext!.userId,
    email: req.user?.email || 'bursar@nalanda.edu',
    role: req.tenantContext!.role,
    branchId: req.tenantContext!.branchId,
    permissions: req.tenantContext!.permissions,
  };
}

export class FinanceController {
  static async dashboardSummary(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.getDashboardSummary(req.tenantContext!.tenantId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async getSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.getOrCreateSettings(req.tenantContext!.tenantId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async updateSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.updateSettings(actorFromReq(req), req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listFeeHeads(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.listFeeHeads(req.tenantContext!.tenantId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async upsertFeeHead(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.upsertFeeHead(actorFromReq(req), req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async batchInvoices(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.generateBatchInvoices(actorFromReq(req), req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listAccounts(req: Request, res: Response, next: NextFunction) {
    try {
      const page = Number(req.query.page || 1);
      const limit = Number(req.query.limit || 25);
      const search = String(req.query.search || '');
      const data = await FinanceService.listPaginatedAccounts(req.tenantContext!.tenantId, page, limit, search);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async studentLedger(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await StudentLedgerEntryModel.find({
        tenantId: req.tenantContext!.tenantId,
        studentId: req.params.studentId,
      })
        .sort({ createdAt: -1 })
        .setOptions({ tenantContext: { tenantId: req.tenantContext!.tenantId } });
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async collectPayment(req: Request, res: Response, next: NextFunction) {
    try {
      const idemHeader = req.headers['idempotency-key'] as string | undefined;
      const data = await FinanceService.collectPayment(actorFromReq(req), {
        ...req.body,
        idempotencyKey: req.body?.idempotencyKey || idemHeader,
      });
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listPayments(req: Request, res: Response, next: NextFunction) {
    try {
      const limit = Math.min(Number(req.query.limit || 50), 200);
      const data = await PaymentTransactionModel.find({ tenantId: req.tenantContext!.tenantId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .setOptions({ tenantContext: { tenantId: req.tenantContext!.tenantId } });
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async reviewRefund(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.reviewRefund(
        actorFromReq(req),
        req.params.refundId,
        Boolean(req.body?.approve),
        req.body?.reason
      );
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listVendors(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await VendorAccountModel.find({ tenantId: req.tenantContext!.tenantId }).setOptions({
        tenantContext: { tenantId: req.tenantContext!.tenantId },
      });
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listExpenses(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await ExpenseBillModel.find({ tenantId: req.tenantContext!.tenantId })
        .sort({ createdAt: -1 })
        .setOptions({ tenantContext: { tenantId: req.tenantContext!.tenantId } });
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listConcessions(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await ConcessionRequestModel.find({ tenantId: req.tenantContext!.tenantId })
        .sort({ createdAt: -1 })
        .setOptions({ tenantContext: { tenantId: req.tenantContext!.tenantId } });
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listPayrollRuns(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await PayrollRunModel.find({ tenantId: req.tenantContext!.tenantId })
        .sort({ createdAt: -1 })
        .setOptions({ tenantContext: { tenantId: req.tenantContext!.tenantId } });
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listGLAccounts(req: Request, res: Response, next: NextFunction) {
    try {
      const scope = (req.query.institutionScope as 'ALL' | 'EDUCATION' | 'RESIDENTIAL_COLLEGE') || 'RESIDENTIAL_COLLEGE';
      const data = await FinanceService.listGLAccounts(req.tenantContext!.tenantId, scope);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async upsertGLAccount(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.upsertGLAccount(actorFromReq(req), req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async toggleGLAccountStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const active = Boolean(req.body?.active);
      const data = await FinanceService.toggleGLAccountStatus(actorFromReq(req), req.params.accountId, active);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listFinancialYears(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.listFinancialYearsAndPeriods(req.tenantContext!.tenantId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async createFinancialYear(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.createFinancialYear(actorFromReq(req), req.body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async updatePeriodStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.updatePeriodStatus(actorFromReq(req), req.params.periodId, req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listJournals(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.listJournals(req.tenantContext!.tenantId, {
        fromDate: req.query.fromDate as string | undefined,
        toDate: req.query.toDate as string | undefined,
        voucherType: req.query.voucherType as string | undefined,
        fiscalPeriod: req.query.fiscalPeriod as string | undefined,
        accountCode: req.query.accountCode as string | undefined,
        limit: req.query.limit ? Number(req.query.limit) : undefined,
      });
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async accountRegister(req: Request, res: Response, next: NextFunction) {
    try {
      const accountCode = (req.query.accountCode as string) || '1001';
      const data = await FinanceService.getAccountRegister(
        req.tenantContext!.tenantId,
        accountCode,
        req.query.fromDate as string | undefined,
        req.query.toDate as string | undefined
      );
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async financialStatements(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.getFinancialStatements(req.tenantContext!.tenantId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async postJournal(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.postManualJournal(actorFromReq(req), req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async reverseJournal(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.reverseJournalEntry(actorFromReq(req), req.params.journalId, req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async exportTally(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.exportTallyXml(
        actorFromReq(req),
        req.query.fromDate as string | undefined,
        req.query.toDate as string | undefined
      );
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async reconcileBank(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.reconcileBankStatement(actorFromReq(req), req.params.bankAccountId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listAuditLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceAuditLogModel.find({ tenantId: req.tenantContext!.tenantId })
        .sort({ createdAt: -1 })
        .limit(100)
        .setOptions({ tenantContext: { tenantId: req.tenantContext!.tenantId } });
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  // --- PRIORITY 2: FEE PLANS, BILLING, CONCESSIONS, RECEIPTS & RECEIVABLES ---

  static async listFeePlans(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.listFeePlans(req.tenantContext!.tenantId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async upsertFeePlan(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.upsertFeePlan(actorFromReq(req), req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async upsertStudentAccount(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.upsertStudentFeeAccount(actorFromReq(req), req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listInvoices(req: Request, res: Response, next: NextFunction) {
    try {
      const filter: Record<string, any> = { tenantId: req.tenantContext!.tenantId };
      if (req.query.studentId) filter.studentId = req.query.studentId;
      if (req.query.status && req.query.status !== 'ALL') filter.status = req.query.status;
      const limit = Math.min(Number(req.query.limit || 200), 500);
      const data = await FeeInvoiceModel.find(filter)
        .sort({ createdAt: -1 })
        .limit(limit)
        .setOptions({ tenantContext: { tenantId: req.tenantContext!.tenantId } });
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async issueSingleInvoice(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.issueSingleInvoice(actorFromReq(req), req.body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async cancelInvoiceCreditNote(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.cancelInvoiceWithCreditNote(actorFromReq(req), req.params.invoiceId, req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async assessLateFees(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.assessOverdueLateFees(actorFromReq(req), req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async chequeClearance(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.processChequeClearance(actorFromReq(req), req.params.paymentId, req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async cancelReceipt(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.cancelReceipt(actorFromReq(req), req.params.paymentId, req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async collectionAnalytics(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.getCollectionAnalytics(
        req.tenantContext!.tenantId,
        req.query.fromDate as string | undefined,
        req.query.toDate as string | undefined
      );
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listScholarshipSchemes(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.listScholarshipSchemes(req.tenantContext!.tenantId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async upsertScholarshipScheme(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.upsertScholarshipScheme(actorFromReq(req), req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async createConcessionRequest(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.createConcessionRequest(actorFromReq(req), req.body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async reviewConcessionRequest(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.reviewConcessionRequest(actorFromReq(req), req.params.requestId, req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async receivablesOverview(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.getReceivablesOverview(
        req.tenantContext!.tenantId,
        req.query.asOfDate as string | undefined
      );
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async createCollectionFollowUp(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.createCollectionFollowUp(actorFromReq(req), req.body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async updateCommitmentStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.updateCommitmentStatus(actorFromReq(req), req.params.followUpId, req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async createFeeDispute(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.createFeeDispute(actorFromReq(req), req.body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async resolveFeeDispute(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.resolveFeeDispute(actorFromReq(req), req.params.disputeId, req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  // --- PRIORITY 3: RESIDENTIAL COLLEGE ACCOUNTING ---

  static async listHostelCharges(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.listHostelCharges(
        req.tenantContext!.tenantId,
        req.query.billingMonth as string | undefined
      );
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async recordHostelCharge(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.recordHostelCharge(actorFromReq(req), req.body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listMessLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.listMessLogs(req.tenantContext!.tenantId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async recordMessLog(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.recordMessLog(actorFromReq(req), req.body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listTransportRoutes(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.listTransportRoutes(req.tenantContext!.tenantId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async upsertTransportRoute(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.upsertTransportRoute(actorFromReq(req), req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listDepositLedgers(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.listDepositLedgers(req.tenantContext!.tenantId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async recordCautionDeposit(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.recordCautionDeposit(actorFromReq(req), req.body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async settleCautionDeposit(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.settleCautionDeposit(actorFromReq(req), req.params.depositId, req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  // --- PRIORITY 4: VENDORS, EXPENSES, GRANTS & FIXED ASSETS ---

  static async upsertVendor(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.upsertVendor(actorFromReq(req), req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async createExpenseBill(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.createExpenseBill(actorFromReq(req), req.body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async payExpenseBill(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.payExpenseBill(actorFromReq(req), req.params.billId, req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listGrants(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.listGrantsAndDonations(req.tenantContext!.tenantId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async recordGrant(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.recordGrantOrDonation(actorFromReq(req), req.body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async utilizeGrant(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.utilizeConditionalGrant(actorFromReq(req), req.params.grantId, req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listAssets(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.listFixedAssets(req.tenantContext!.tenantId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async registerAsset(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.registerFixedAsset(actorFromReq(req), req.body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async runDepreciation(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.runMonthlyDepreciation(actorFromReq(req), req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async statutoryTaxSummary(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.getStatutoryTaxSummary(
        req.tenantContext!.tenantId,
        req.query.fromDate as string | undefined,
        req.query.toDate as string | undefined
      );
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async financialIntelligence(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.getFinancialIntelligence(req.tenantContext!.tenantId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async exportAuditPack(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.exportAuditPack(
        actorFromReq(req),
        req.query.fromDate as string | undefined,
        req.query.toDate as string | undefined
      );
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listInventory(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.listInventoryItems(req.tenantContext!.tenantId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async upsertInventory(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.upsertInventoryItem(actorFromReq(req), req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async recordInventoryMovement(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.recordInventoryMovement(actorFromReq(req), req.params.itemId, req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async multiCampusSummary(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await FinanceService.getMultiCampusSummary(req.tenantContext!.tenantId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
}
