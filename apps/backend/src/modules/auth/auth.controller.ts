import { Request, Response, NextFunction } from 'express';
import { AuthService } from './auth.service';
import { sendCreated, sendSuccess } from '../../common/utils/response';
import { RegisterUserSchema, LoginSchema, RefreshTokenSchema, StaffPasswordSchema } from '@businessos/shared';
import { z } from 'zod';

const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: StaffPasswordSchema,
});

export class AuthController {
  public static async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = RegisterUserSchema.parse(req.body);
      const session = await AuthService.register(validated);
      sendCreated(res, session, 'Business workspace and account registered successfully');
    } catch (err) {
      next(err);
    }
  }

  public static async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = LoginSchema.parse(req.body);
      const session = await AuthService.login(validated);
      sendSuccess(res, session, 'Logged in successfully');
    } catch (err) {
      next(err);
    }
  }

  public static async refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { refreshToken } = RefreshTokenSchema.parse(req.body);
      const tokens = await AuthService.refreshToken(refreshToken);
      sendSuccess(res, tokens, 'Tokens refreshed successfully');
    } catch (err) {
      next(err);
    }
  }

  public static async getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const currentTenantId = req.headers['x-tenant-id'] as string;
      const session = await AuthService.getMe(req.user!.userId, currentTenantId);
      sendSuccess(res, session);
    } catch (err) {
      next(err);
    }
  }

  public static async changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { currentPassword, newPassword } = ChangePasswordSchema.parse(req.body);
      const result = await AuthService.changePassword(req.user!.userId, currentPassword, newPassword);
      sendSuccess(res, result, 'Password updated successfully');
    } catch (err) {
      next(err);
    }
  }
}
