import { Request, Response, NextFunction } from 'express';
import { AuthService } from './auth.service';
import { sendCreated, sendSuccess } from '../../common/utils/response';
import { RegisterUserSchema, LoginSchema, RefreshTokenSchema, StaffPasswordSchema } from '@businessos/shared';
import { extractRequestCustomDomain } from '../../common/utils/domain-scope';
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
      const domainScope = extractRequestCustomDomain({
        bodyCustomDomain: validated.customDomain,
        xTenantHost: req.headers['x-tenant-host'],
        xForwardedHost: req.headers['x-forwarded-host'],
        origin: req.headers.origin,
        referer: req.headers.referer,
      });
      const session = await AuthService.login(validated, {
        scopedCustomDomain: domainScope.scopedHost,
      });
      sendSuccess(res, session, 'Logged in successfully');
    } catch (err) {
      next(err);
    }
  }

  public static async refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { refreshToken } = RefreshTokenSchema.parse(req.body);
      const domainScope = extractRequestCustomDomain({
        xTenantHost: req.headers['x-tenant-host'],
        xForwardedHost: req.headers['x-forwarded-host'],
        origin: req.headers.origin,
        referer: req.headers.referer,
      });
      const tokens = await AuthService.refreshToken(refreshToken, domainScope.scopedHost);
      sendSuccess(res, tokens, 'Tokens refreshed successfully');
    } catch (err) {
      next(err);
    }
  }

  public static async getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const currentTenantId = req.headers['x-tenant-id'] as string;
      const domainScope = extractRequestCustomDomain({
        xTenantHost: req.headers['x-tenant-host'],
        xForwardedHost: req.headers['x-forwarded-host'],
        origin: req.headers.origin,
        referer: req.headers.referer,
      });
      const session = await AuthService.getMe(
        req.user!.userId,
        currentTenantId,
        domainScope.scopedHost,
        req.user!.boundCustomDomain
      );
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
