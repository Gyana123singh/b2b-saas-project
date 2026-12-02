import { NextFunction, Request, Response } from 'express';
import { ExaminationService } from './examination.service';
import { MarksCorrectionLogModel, MarksEntryModel, ExaminationAttendanceModel } from '../../database/models/examination.model';

function getActor(req: Request) {
  return {
    tenantId: req.tenantContext!.tenantId,
    userId: req.tenantContext!.userId,
    email: req.user?.email || 'user@campus.edu',
    role: req.tenantContext!.role,
    teacherId: (req.headers['x-teacher-id'] as string) || (req.query.teacherId as string) || req.tenantContext!.userId,
    studentId: (req.headers['x-student-id'] as string) || (req.query.studentId as string) || req.tenantContext!.userId,
    linkedChildIds: req.headers['x-linked-children']
      ? String(req.headers['x-linked-children']).split(',').map((s) => s.trim()).filter(Boolean)
      : [],
  };
}

export class ExaminationController {
  static async listTypes(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await ExaminationService.listExamTypes(req.tenantContext!.tenantId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async createType(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await ExaminationService.createExamType(getActor(req), req.body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listExaminations(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await ExaminationService.listExaminations(getActor(req));
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async createExamination(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await ExaminationService.createExamination(getActor(req), req.body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async updateTimetable(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await ExaminationService.updateExamTimetable(
        getActor(req),
        req.params.id,
        req.body.subjects || [],
        req.body.expectedVersionLock
      );
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async publishTimetable(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await ExaminationService.publishExamTimetable(getActor(req), req.params.id);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listRooms(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await ExaminationService.listRooms(req.tenantContext!.tenantId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async upsertRoom(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await ExaminationService.upsertRoom(getActor(req), req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async generateSeating(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await ExaminationService.generateSeating(getActor(req), req.params.id, req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listSeating(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await ExaminationService.listSeating(getActor(req), req.params.id);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async swapSeating(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await ExaminationService.swapSeating(
        getActor(req),
        req.params.id,
        req.body.allocationAId,
        req.body.allocationBId
      );
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listInvigilators(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await ExaminationService.listInvigilators(getActor(req), req.params.id);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async assignInvigilator(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await ExaminationService.assignInvigilator(getActor(req), {
        ...req.body,
        examId: req.params.id,
      });
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listAttendance(req: Request, res: Response, next: NextFunction) {
    try {
      const docs = await ExaminationAttendanceModel.find({
        tenantId: req.tenantContext!.tenantId,
        examId: req.params.id,
      }).setOptions({ tenantContext: { tenantId: req.tenantContext!.tenantId } });
      res.status(200).json({ success: true, data: docs });
    } catch (error) {
      next(error);
    }
  }

  static async recordAttendance(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await ExaminationService.recordAttendance(getActor(req), req.body.records || []);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listMarks(req: Request, res: Response, next: NextFunction) {
    try {
      const docs = await MarksEntryModel.find({
        tenantId: req.tenantContext!.tenantId,
        examId: req.params.id,
        ...(req.query.subjectId ? { subjectId: req.query.subjectId } : {}),
      }).setOptions({ tenantContext: { tenantId: req.tenantContext!.tenantId } });
      res.status(200).json({ success: true, data: docs });
    } catch (error) {
      next(error);
    }
  }

  static async upsertMarks(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await ExaminationService.upsertMarksEntry(getActor(req), {
        ...req.body,
        examId: req.params.id,
      });
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async reviewMarks(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await ExaminationService.reviewMarks(
        getActor(req),
        req.params.id,
        req.body.subjectId,
        req.body.approvalStatus,
        req.body.rejectionReason
      );
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listCorrectionLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const docs = await MarksCorrectionLogModel.find({
        tenantId: req.tenantContext!.tenantId,
        examId: req.params.id,
      })
        .sort({ timestamp: -1 })
        .setOptions({ tenantContext: { tenantId: req.tenantContext!.tenantId } });
      res.status(200).json({ success: true, data: docs });
    } catch (error) {
      next(error);
    }
  }

  static async calculateResults(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await ExaminationService.calculateResults(getActor(req), req.params.id, req.body.candidates || []);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async publishResults(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await ExaminationService.publishResults(getActor(req), req.params.id);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listResults(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await ExaminationService.getVisibleResults(
        getActor(req),
        req.params.id,
        req.query.studentId as string | undefined
      );
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listGradingSchemes(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await ExaminationService.listGradingSchemes(req.tenantContext!.tenantId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async upsertGradingScheme(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await ExaminationService.upsertGradingScheme(getActor(req), req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async listPolicies(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await ExaminationService.listCalculationPolicies(req.tenantContext!.tenantId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async upsertPolicy(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await ExaminationService.upsertCalculationPolicy(getActor(req), req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async getSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await ExaminationService.getOrCreateSettings(req.tenantContext!.tenantId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async updateSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await ExaminationService.updateSettings(getActor(req), req.body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
}
