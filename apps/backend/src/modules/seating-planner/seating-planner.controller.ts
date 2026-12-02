import { NextFunction, Request, Response } from 'express';
import { SeatingPlannerService } from './seating-planner.service';
import { SeatingAuditLogModel, SeatingPrintHistoryModel } from '../../database/models/seating-planner.model';

function getActor(req: Request) {
  return {
    tenantId: req.tenantContext!.tenantId,
    userId: req.tenantContext!.userId,
    email: req.user?.email || 'user@campus.edu',
    role: req.tenantContext!.role,
    studentId: (req.headers['x-student-id'] as string) || (req.query.studentId as string) || req.tenantContext!.userId,
    linkedChildIds: req.headers['x-linked-children']
      ? String(req.headers['x-linked-children']).split(',').map((s) => s.trim()).filter(Boolean)
      : [],
  };
}

export class SeatingPlannerController {
  static async listRooms(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await SeatingPlannerService.listRooms(req.tenantContext!.tenantId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async upsertRoom(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await SeatingPlannerService.upsertRoom(getActor(req), req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async deleteRoom(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await SeatingPlannerService.deleteRoom(getActor(req), req.params.roomId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listPlans(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await SeatingPlannerService.listPlans(getActor(req));
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async generatePlan(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await SeatingPlannerService.generatePlan(getActor(req), req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listPlanAllocations(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await SeatingPlannerService.listPlanAllocations(getActor(req), req.params.planId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async approvePlan(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await SeatingPlannerService.approveOrPublishPlan(getActor(req), req.params.planId, 'APPROVED');
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async publishPlan(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await SeatingPlannerService.approveOrPublishPlan(getActor(req), req.params.planId, 'PUBLISHED');
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listTemplates(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await SeatingPlannerService.listPrintTemplates(req.tenantContext!.tenantId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async upsertTemplate(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await SeatingPlannerService.upsertPrintTemplate(getActor(req), req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async recordPrint(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await SeatingPlannerService.recordPrintActivity(getActor(req), req.body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listPrintHistory(req: Request, res: Response, next: NextFunction) {
    try {
      const docs = await SeatingPrintHistoryModel.find({ tenantId: req.tenantContext!.tenantId })
        .sort({ printedAt: -1 })
        .setOptions({ tenantContext: { tenantId: req.tenantContext!.tenantId } });
      res.status(200).json({ success: true, data: docs });
    } catch (error) {
      next(error);
    }
  }

  static async listAuditLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const docs = await SeatingAuditLogModel.find({ tenantId: req.tenantContext!.tenantId })
        .sort({ timestamp: -1 })
        .setOptions({ tenantContext: { tenantId: req.tenantContext!.tenantId } });
      res.status(200).json({ success: true, data: docs });
    } catch (error) {
      next(error);
    }
  }

  static async getSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await SeatingPlannerService.getOrCreateSettings(req.tenantContext!.tenantId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async updateSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await SeatingPlannerService.updateSettings(getActor(req), req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
}
