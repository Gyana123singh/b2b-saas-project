import { Request, Response, NextFunction } from 'express';
import { ForbiddenError, UnauthorizedError } from '../errors/app-error';
import { UserRole, PermissionAction } from '@businessos/shared';

/**
 * Role-Based Access Control Guard
 * 
 * Verifies that the active tenant user has either:
 * - TENANT_OWNER role (implicit full access within their tenant)
 * - Required role in the allowed roles array
 * - Or required granular permission (module + resource + action)
 */
export function requireRoles(...allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.tenantContext) {
      return next(new UnauthorizedError('Tenant context required'));
    }

    if (req.tenantContext.role === UserRole.TENANT_OWNER) {
      return next();
    }

    if (!allowedRoles.includes(req.tenantContext.role)) {
      return next(
        new ForbiddenError(
          `Access denied. Requires one of roles: [${allowedRoles.join(', ')}]`
        )
      );
    }

    next();
  };
}

export function requirePermission(
  module: string,
  resource: string,
  action: PermissionAction
) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.tenantContext) {
      return next(new UnauthorizedError('Tenant context required'));
    }

    // Tenant owner has implicit permissions across their business
    if (req.tenantContext.role === UserRole.TENANT_OWNER) {
      return next();
    }

    const matchedPermission = req.tenantContext.permissions.find(
      (p) => p.module === module && p.resource === resource
    );

    if (
      !matchedPermission ||
      (!matchedPermission.actions.includes(action) &&
        !matchedPermission.actions.includes(PermissionAction.MANAGE))
    ) {
      return next(
        new ForbiddenError(
          `Access denied. Missing permission: ${module}.${resource}.${action}`
        )
      );
    }

    next();
  };
}
