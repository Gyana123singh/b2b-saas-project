import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { ForbiddenError, UnauthorizedError, NotFoundError } from '../errors/app-error';
import { TenantMembershipModel } from '../../database/models/tenant-membership.model';
import { TenantModel } from '../../database/models/tenant.model';
import { RoleModel } from '../../database/models/role.model';
import { BranchModel } from '../../database/models/branch.model';
import { PlanEntitlementService } from '../../modules/super-admin/plan-entitlement.service';
import { requestContextStorage } from '../context/request-context';
import {
  assertTenantRequestDomainIsolation,
  extractRequestCustomDomain,
} from '../utils/domain-scope';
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

  // 3b. Enforce White-Label Custom Domain & JWT Domain Pinning Isolation
  try {
    const domainScope = extractRequestCustomDomain({
      xTenantHost: req.headers['x-tenant-host'],
      xForwardedHost: req.headers['x-forwarded-host'],
      origin: req.headers.origin,
      referer: req.headers.referer,
    });
    assertTenantRequestDomainIsolation({
      requestCustomDomain: domainScope.scopedHost,
      jwtBoundCustomDomain: req.user.boundCustomDomain,
      jwtBoundTenantId: req.user.tenantId,
      targetTenant: {
        id: tenant._id.toString(),
        customDomain: tenant.customDomain || tenant.branding?.customDomain,
        domainVerified: Boolean(tenant.branding?.domainVerified),
      },
    });
  } catch (domainErr) {
    return next(domainErr);
  }

  // 4. Branch access evaluation & strict lock for branch-assigned staff
  const rawHeaderBranch = (req.headers['x-branch-id'] as string | undefined)?.trim();
  const requestedBranchId = rawHeaderBranch && rawHeaderBranch !== 'ALL' ? rawHeaderBranch : undefined;
  const assignedBranchIds = (membership.branchIds || []).map((bId) => bId.toString());
  const isAllBranchAdmin =
    (membership.role === UserRole.TENANT_OWNER || membership.role === UserRole.TENANT_ADMIN) &&
    assignedBranchIds.length === 0;

  let effectiveBranchId = requestedBranchId;
  if (assignedBranchIds.length > 0) {
    if (effectiveBranchId) {
      const hasBranchAccess = assignedBranchIds.includes(effectiveBranchId);
      if (!hasBranchAccess) {
        return next(
          new ForbiddenError('Access denied: You do not have permission for the requested branch')
        );
      }
    } else {
      // Branch-restricted member cannot bypass branch isolation by omitting X-Branch-Id
      effectiveBranchId = assignedBranchIds[0];
    }
  } else if (!isAllBranchAdmin && !effectiveBranchId) {
    // Non-owner/admin without explicit branch assignment defaults to tenant Main Branch if present
    const mainBranch = await BranchModel.findOne({ tenantId: tenant._id, isMainBranch: true, isActive: true });
    if (mainBranch) effectiveBranchId = mainBranch._id.toString();
  }

  let isMainBranch = false;
  if (effectiveBranchId) {
    const branchQuery = mongoose.Types.ObjectId.isValid(effectiveBranchId)
      ? { _id: effectiveBranchId, tenantId: tenant._id, isActive: true }
      : { code: effectiveBranchId.toUpperCase(), tenantId: tenant._id, isActive: true };
    const branchDoc = await BranchModel.findOne(branchQuery);
    if (!branchDoc) {
      return next(new ForbiddenError('Requested branch does not exist or is inactive for this workspace'));
    }
    effectiveBranchId = branchDoc._id.toString();
    isMainBranch = Boolean(branchDoc.isMainBranch);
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

  // 7. Bind validated context + AsyncLocalStorage isolation scope
  const tenantIdStr = tenant._id.toString();
  req.tenantContext = {
    tenantId: tenantIdStr,
    branchId: effectiveBranchId,
    userId: req.user.userId,
    role: membership.role,
    permissions,
    entitlements,
  };

  requestContextStorage.run(
    {
      tenantId: tenantIdStr,
      branchId: effectiveBranchId,
      isMainBranch,
      userId: req.user.userId,
      role: membership.role,
      assignedBranchIds,
      isAllBranchAdmin,
    },
    () => next()
  );
}
