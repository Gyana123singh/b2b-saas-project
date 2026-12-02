import { Request, Response, NextFunction } from 'express';
import { ForbiddenError, UnauthorizedError } from '../errors/app-error';

/**
 * Super Admin Guard
 * 
 * Enforces rule: "Never mix Super Admin functionality with tenant Admin functionality."
 * Completely restricts platform management endpoints to verified platform owners.
 */
export function superAdminGuard(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    return next(new UnauthorizedError('Platform authentication required'));
  }

  if (!req.user.isPlatformAdmin) {
    return next(
      new ForbiddenError('Access restricted strictly to platform Super Administrators')
    );
  }

  next();
}
