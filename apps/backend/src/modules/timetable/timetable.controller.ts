import { NextFunction, Request, Response } from 'express';
import { UserRole } from '@businessos/shared';
import { TimetableService } from './timetable.service';
import { TimetableReminderService } from './timetable-reminder.service';
import {
  SubstituteAssignmentModel,
  TeacherSubjectMappingModel,
  TimetableVersionModel,
} from '../../database/models/timetable.model';

function getActor(req: Request) {
  return {
    tenantId: req.tenantContext!.tenantId,
    userId: req.tenantContext!.userId,
    email: req.user?.email || 'user@campus.edu',
    role: req.tenantContext!.role,
  };
}

export class TimetableController {
  static async listVisible(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const ctx = getActor(req);
      const data = await TimetableService.getVisibleScheduleForUser(ctx, {
        requestedTeacherId: req.query.teacherId as string | undefined,
        requestedClassId: req.query.classId as string | undefined,
        studentClassId: req.query.studentClassId as string | undefined,
        studentSectionId: req.query.studentSectionId as string | undefined,
      });
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const doc = await TimetableService.createTimetable(getActor(req), req.body);
      res.status(201).json({ success: true, data: doc });
    } catch (error) {
      next(error);
    }
  }

  static async saveDraftGrid(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const doc = await TimetableService.saveDraftGrid(getActor(req), req.params.id, req.body);
      res.status(200).json({ success: true, data: doc });
    } catch (error) {
      next(error);
    }
  }

  static async validate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const report = await TimetableService.validateConflicts(getActor(req), req.params.id, req.body?.teachers || []);
      res.status(200).json({ success: true, data: report });
    } catch (error) {
      next(error);
    }
  }

  static async submitReview(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const doc = await TimetableService.submitForReview(getActor(req), req.params.id);
      res.status(200).json({ success: true, data: doc });
    } catch (error) {
      next(error);
    }
  }

  static async approve(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const doc = await TimetableService.approveTimetable(getActor(req), req.params.id);
      res.status(200).json({ success: true, data: doc });
    } catch (error) {
      next(error);
    }
  }

  static async publish(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const doc = await TimetableService.publishTimetable(getActor(req), req.params.id, req.body?.changeSummary);
      res.status(200).json({ success: true, data: doc });
    } catch (error) {
      next(error);
    }
  }

  static async listVersions(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const ctx = getActor(req);
      const versions = await TimetableVersionModel.find({
        tenantId: ctx.tenantId,
        timetableId: req.params.id,
      })
        .sort({ version: -1 })
        .setOptions({ tenantContext: { tenantId: ctx.tenantId } });
      res.status(200).json({ success: true, data: versions });
    } catch (error) {
      next(error);
    }
  }

  static async restoreVersion(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const doc = await TimetableService.restoreVersion(getActor(req), req.params.id, Number(req.params.version));
      res.status(200).json({ success: true, data: doc });
    } catch (error) {
      next(error);
    }
  }

  static async getSettings(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const doc = await TimetableReminderService.getOrCreateSettings(getActor(req).tenantId);
      res.status(200).json({ success: true, data: doc });
    } catch (error) {
      next(error);
    }
  }

  static async updateVisibility(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const visibility = await TimetableService.updateVisibilitySettings(getActor(req), req.body);
      res.status(200).json({ success: true, data: visibility });
    } catch (error) {
      next(error);
    }
  }

  static async updateReminders(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const ctx = getActor(req);
      const settings = await TimetableReminderService.updateReminderSettings(
        ctx.tenantId,
        ctx.userId,
        ctx.email,
        req.body
      );
      res.status(200).json({ success: true, data: settings });
    } catch (error) {
      next(error);
    }
  }

  static async getReminderHistory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const ctx = getActor(req);
      const isAdmin =
        ctx.role === UserRole.TENANT_OWNER || ctx.role === UserRole.TENANT_ADMIN || ctx.role === UserRole.MANAGER;
      const logs = await TimetableReminderService.getDeliveryHistory(
        ctx.tenantId,
        { role: ctx.role, teacherId: ctx.userId, isAdmin },
        {
          teacherId: req.query.teacherId as string | undefined,
          status: req.query.status as string | undefined,
          channel: req.query.channel as string | undefined,
        }
      );
      res.status(200).json({ success: true, data: logs });
    } catch (error) {
      next(error);
    }
  }

  static async retryReminder(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const ctx = getActor(req);
      const job = await TimetableReminderService.retryFailedJob(ctx.tenantId, req.params.jobId, ctx.userId, ctx.email);
      res.status(200).json({ success: true, data: job });
    } catch (error) {
      next(error);
    }
  }

  static async listMappings(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const ctx = getActor(req);
      const list = await TeacherSubjectMappingModel.find({ tenantId: ctx.tenantId }).setOptions({
        tenantContext: { tenantId: ctx.tenantId },
      });
      res.status(200).json({ success: true, data: list });
    } catch (error) {
      next(error);
    }
  }

  static async createMapping(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const doc = await TimetableService.upsertTeacherMapping(getActor(req), req.body);
      res.status(201).json({ success: true, data: doc });
    } catch (error) {
      next(error);
    }
  }

  static async listSubstitutes(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const ctx = getActor(req);
      const list = await SubstituteAssignmentModel.find({ tenantId: ctx.tenantId })
        .sort({ date: -1 })
        .setOptions({ tenantContext: { tenantId: ctx.tenantId } });
      res.status(200).json({ success: true, data: list });
    } catch (error) {
      next(error);
    }
  }

  static async createSubstitute(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const sub = await TimetableService.assignSubstitute(getActor(req), req.body);
      res.status(201).json({ success: true, data: sub });
    } catch (error) {
      next(error);
    }
  }
}
