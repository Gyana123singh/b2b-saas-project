import { Request, Response, NextFunction } from 'express';
import { TeacherService } from './teacher.service';

export class TeacherController {
  static async getDashboard(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const ctx = {
        tenantId: req.tenantContext!.tenantId,
        userId: req.tenantContext!.userId,
        role: req.tenantContext!.role,
      };

      const result = await TeacherService.getDashboard(ctx);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  static async getClasses(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const ctx = {
        tenantId: req.tenantContext!.tenantId,
        userId: req.tenantContext!.userId,
        role: req.tenantContext!.role,
      };

      const result = await TeacherService.getClasses(ctx);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  static async submitAttendance(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const ctx = {
        tenantId: req.tenantContext!.tenantId,
        userId: req.tenantContext!.userId,
        role: req.tenantContext!.role,
      };

      const result = await TeacherService.submitAttendance(ctx, req.body);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  static async createAssignment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const ctx = {
        tenantId: req.tenantContext!.tenantId,
        userId: req.tenantContext!.userId,
        role: req.tenantContext!.role,
      };

      const result = await TeacherService.createAssignment(ctx, req.body);
      res.status(201).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  static async generateWithAI(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { promptType, topic, grade } = req.body;
      const result = await TeacherService.generateWithAI(promptType || 'lesson_plan', topic, grade);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }
}
