import { Request, Response, NextFunction } from 'express';
import { ReportCardService } from './report-card.service';

export class ReportCardController {
  static async getDashboard(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const ctx = {
        tenantId: req.tenantContext!.tenantId,
        userId: req.tenantContext!.userId,
        role: req.tenantContext!.role,
      };

      const result = await ReportCardService.getDashboard(ctx);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  static async getTemplates(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const ctx = {
        tenantId: req.tenantContext!.tenantId,
        userId: req.tenantContext!.userId,
        role: req.tenantContext!.role,
      };

      const result = await ReportCardService.getTemplates(ctx);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  static async createTemplate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const ctx = {
        tenantId: req.tenantContext!.tenantId,
        userId: req.tenantContext!.userId,
        role: req.tenantContext!.role,
      };

      const result = await ReportCardService.createTemplate(ctx, req.body);
      res.status(201).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  static async assignTemplate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const ctx = {
        tenantId: req.tenantContext!.tenantId,
        userId: req.tenantContext!.userId,
        role: req.tenantContext!.role,
      };

      const result = await ReportCardService.assignTemplate(ctx, req.body);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  static async saveResults(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const ctx = {
        tenantId: req.tenantContext!.tenantId,
        userId: req.tenantContext!.userId,
        role: req.tenantContext!.role,
      };

      const result = await ReportCardService.saveResults(ctx, req.body);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  static async generateReportCard(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const ctx = {
        tenantId: req.tenantContext!.tenantId,
        userId: req.tenantContext!.userId,
        role: req.tenantContext!.role,
      };

      const result = await ReportCardService.generateReportCard(ctx, req.body);
      res.status(201).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }
}
