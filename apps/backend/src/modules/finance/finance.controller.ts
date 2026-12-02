import { NextFunction, Request, Response } from 'express';
import { FinanceService } from './finance.service';
import {
  ConcessionRequestModel,
  ExpenseBillModel,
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
    isCounterClerk: req.headers['x-finance-subrole'] === 'FEE_CLERK',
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
}
