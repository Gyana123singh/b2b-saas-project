import { Request, Response, NextFunction } from 'express';
import { ForbiddenError, UnauthorizedError, NotFoundError } from '../errors/app-error';
import { TenantMembershipModel } from '../../database/models/tenant-membership.model';
import { TenantModel } from '../../database/models/tenant.model';
import { RoleModel } from '../../database/models/role.model';
import { PlanEntitlementService } from '../../modules/super-admin/plan-entitlement.service';
import { TenantStatus, UserRole, IPermission, ITenantEntitlements } from '@businessos/shared';

export interface TenantContext {
  tenantId: string;
  branchId?: string;
  userId: string;
  role: UserRole;
  permissions: IPermission[];
  entitlements?: ITenantEntitlements;
}

declare global {
  namespace Express {
    interface Request {
      tenantContext?: TenantContext;
    }
  }
}

/**
 * Tenant Context Resolution Middleware
 * 
 * Never trusts tenantId directly from request query or body.
 * Validates the authenticated user has an active membership in the target tenant.
 * Enforces tenant status (rejects suspended tenants).
 * Validates branch access permissions.
 */
export async function tenantContextMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!req.user) {
    return next(new UnauthorizedError('User authentication required before resolving tenant context'));
  }

  // 1. Resolve target tenantId from explicit header or query
  const targetTenantId = (req.headers['x-tenant-id'] as string) || (req.query.tenantId as string);

  // 2. Query verified membership
  let membershipQuery: any = {
    userId: req.user.userId,
    isActive: true,
  };

  if (targetTenantId) {
    membershipQuery.tenantId = targetTenantId;
  }

  const membership = await TenantMembershipModel.findOne(membershipQuery);
  if (!membership) {
    return next(
      new ForbiddenError('Access denied: You do not have an active membership in this tenant workspace')
    );
  }

  // 3. Verify Tenant status
  const tenant = await TenantModel.findById(membership.tenantId);
  if (!tenant) {
    return next(new NotFoundError('Associated business tenant not found'));
  }

  if (tenant.status === TenantStatus.SUSPENDED) {
    return next(
      new ForbiddenError(`Tenant account is currently suspended: ${tenant.statusReason || 'Contact platform admin'}`)
    );
  }

  if (tenant.status === TenantStatus.ARCHIVED) {
    return next(new ForbiddenError('Tenant account has been archived'));
  }

  // 4. Branch access evaluation
  const targetBranchId = req.headers['x-branch-id'] as string | undefined;
  if (targetBranchId && membership.branchIds && membership.branchIds.length > 0) {
    const hasBranchAccess = membership.branchIds.some(
      (bId) => bId.toString() === targetBranchId
    );
    if (!hasBranchAccess) {
      return next(
        new ForbiddenError('Access denied: You do not have permission for the requested branch')
      );
    }
  }

  // 5. Resolve Permissions
  let permissions: IPermission[] = [];
  const customRole = await RoleModel.findOne({
    tenantId: tenant._id,
    role: membership.role,
  });

  if (customRole) {
    permissions = customRole.permissions as IPermission[];
  }

  // 6. Resolve Subscription Plan Entitlements
  const entitlements = await PlanEntitlementService.resolveForTenant(tenant);

  // 7. Bind validated context
  req.tenantContext = {
    tenantId: tenant._id.toString(),
    branchId: targetBranchId,
    userId: req.user.userId,
    role: membership.role,
    permissions,
    entitlements,
  };

  next();
}
