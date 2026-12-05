import { NextFunction, Request, Response } from 'express';
import {
  CreateStaffFacultySchema,
  ResetStaffPasswordSchema,
  UpdateStaffFacultySchema,
} from '@businessos/shared';
import { z } from 'zod';
import { sendCreated, sendSuccess } from '../../common/utils/response';
import { StaffService } from './staff.service';

const StatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED', 'ON_LEAVE', 'LOCKED', 'EXITED']),
});

function actorFromReq(req: Request) {
  return {
    tenantId: req.tenantContext!.tenantId,
    userId: req.tenantContext!.userId,
    actorEmail: req.user?.email || 'admin@institution.edu',
    role: req.tenantContext!.role,
  };
}

export class StaffController {
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { category, status, search } = req.query as Record<string, string>;
      const data = await StaffService.listStaff(
        req.tenantContext!.tenantId,
        { category, status, search },
        {
          userId: req.tenantContext!.userId,
          role: req.tenantContext!.role,
          branchId: req.tenantContext!.branchId,
        }
      );
      sendSuccess(res, data);
    } catch (err) {
      next(err);
    }
  }

  static async getOne(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await StaffService.getStaffById(
        req.tenantContext!.tenantId,
        req.params.id,
        {
          userId: req.tenantContext!.userId,
          role: req.tenantContext!.role,
          branchId: req.tenantContext!.branchId,
        }
      );
      sendSuccess(res, data);
    } catch (err) {
      next(err);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const validated = CreateStaffFacultySchema.parse(req.body);
      const data = await StaffService.createStaffOrFaculty(actorFromReq(req), validated);
      sendCreated(res, data, 'Staff/Faculty account provisioned and credentials dispatched');
    } catch (err) {
      next(err);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const validated = UpdateStaffFacultySchema.parse(req.body);
      const data = await StaffService.updateStaffProfile(actorFromReq(req), req.params.id, validated);
      sendSuccess(res, data, 'Staff/Faculty profile updated');
    } catch (err) {
      next(err);
    }
  }

  static async resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const validated = ResetStaffPasswordSchema.parse(req.body);
      const data = await StaffService.resetPassword(actorFromReq(req), req.params.id, validated);
      sendSuccess(res, data, 'Password reset and notification dispatched');
    } catch (err) {
      next(err);
    }
  }

  static async updateStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { status } = StatusSchema.parse(req.body);
      const data = await StaffService.updateStatus(actorFromReq(req), req.params.id, status);
      sendSuccess(res, data, `Account status updated to ${status}`);
    } catch (err) {
      next(err);
    }
  }

  static async resendMail(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await StaffService.resendOnboardingMail(actorFromReq(req), req.params.id);
      sendSuccess(res, data, 'Fresh credentials issued and welcome email dispatched');
    } catch (err) {
      next(err);
    }
  }

  static async listMails(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await StaffService.listMailDispatches(
        req.tenantContext!.tenantId,
        req.query.staffId as string | undefined
      );
      sendSuccess(res, data);
    } catch (err) {
      next(err);
    }
  }

  static async listAudits(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await StaffService.listAuditLogs(req.tenantContext!.tenantId);
      sendSuccess(res, data);
    } catch (err) {
      next(err);
    }
  }
}
