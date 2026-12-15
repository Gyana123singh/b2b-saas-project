import { NextFunction, Request, Response } from 'express';
import { ModeratorPermission, UserRole } from '@businessos/shared';
import { ForbiddenError, NotFoundError, UnauthorizedError } from '../../common/errors/app-error';
import { TenantMembershipModel } from '../../database/models/tenant-membership.model';
import {
  EmployerProfileModel,
  IEmployerProfileDocument,
  IRecruiterAssignmentDocument,
  RecruiterAssignmentModel,
} from '../../database/models/jobs/employer.model';
import { MarketplaceSettingsModel } from '../../database/models/jobs/job-taxonomy.model';

export interface EmployerAuthContext {
  userId: string;
  tenantId: string;
  employer: IEmployerProfileDocument;
  role: UserRole | 'RECRUITER';
  recruiterAssignment?: IRecruiterAssignmentDocument | null;
}

declare global {
  namespace Express {
    interface Request {
      employerAuth?: EmployerAuthContext;
    }
  }
}

/**
 * Resolves organization-scoped authorization for Employers and assigned Recruiters.
 * Prevents cross-organization / IDOR access.
 */
export async function requireEmployerAccess(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    const headerTenantId =
      (req.headers['x-tenant-id'] as string) ||
      (req.query.tenantId as string) ||
      req.user.tenantId;

    // 1. Check direct active TenantMembership (TENANT_OWNER, TENANT_ADMIN, MANAGER)
    const membershipQuery: Record<string, any> = {
      userId: req.user.userId,
      isActive: true,
    };
    if (headerTenantId) {
      membershipQuery.tenantId = headerTenantId;
    }

    const membership = await TenantMembershipModel.findOne(membershipQuery).sort({ createdAt: 1 });
    if (membership) {
      const employer = await EmployerProfileModel.findOne({ tenantId: membership.tenantId });
      if (!employer) {
        return next(
          new NotFoundError(
            'Employer profile has not been initialized yet. Complete company onboarding first.'
          )
        );
      }

      if (employer.isSuspended) {
        return next(
          new ForbiddenError(
            `Employer account suspended: ${employer.suspensionReason || 'Contact marketplace moderation'}`
          )
        );
      }

      const assignment = await RecruiterAssignmentModel.findOne({
        employerId: employer._id,
        userId: req.user.userId,
        isActive: true,
      });

      const isOrgAdmin =
        membership.role === UserRole.TENANT_OWNER || membership.role === UserRole.TENANT_ADMIN;

      if (!isOrgAdmin && !assignment) {
        return next(
          new ForbiddenError(
            'You are not authorized as an Employer Admin or assigned Recruiter for this organization.'
          )
        );
      }

      req.employerAuth = {
        userId: req.user.userId,
        tenantId: membership.tenantId.toString(),
        employer,
        role: isOrgAdmin ? membership.role : 'RECRUITER',
        recruiterAssignment: isOrgAdmin ? null : assignment,
      };
      return next();
    }

    // 2. Check explicit cross-org RecruiterAssignment
    const assignmentQuery: Record<string, any> = {
      userId: req.user.userId,
      isActive: true,
    };
    if (headerTenantId) {
      assignmentQuery.tenantId = headerTenantId;
    }
    const recruiterAssignment = await RecruiterAssignmentModel.findOne(assignmentQuery);
    if (!recruiterAssignment) {
      return next(
        new ForbiddenError('Access denied: No active employer or recruiter authorization found')
      );
    }

    const employer = await EmployerProfileModel.findById(recruiterAssignment.employerId);
    if (!employer) {
      return next(new NotFoundError('Assigned employer profile not found'));
    }
    if (employer.isSuspended) {
      return next(new ForbiddenError('Assigned employer organization is suspended'));
    }

    req.employerAuth = {
      userId: req.user.userId,
      tenantId: employer.tenantId.toString(),
      employer,
      role: 'RECRUITER',
      recruiterAssignment,
    };
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Verifies Platform Super Admin OR assigned Admin/Moderator with specific permission.
 */
export function requireJobsModerator(requiredPermission?: ModeratorPermission) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        return next(new UnauthorizedError('Platform authentication required'));
      }

      if (req.user.isPlatformAdmin) {
        return next();
      }

      const settings = await MarketplaceSettingsModel.findOne({ key: 'GLOBAL' }).lean();
      const modGrant = settings?.moderators?.find(
        (m) => m.userId.toString() === req.user!.userId && m.isActive
      );

      if (!modGrant) {
        return next(
          new ForbiddenError('Access restricted to Super Admin or authorized Marketplace Moderators')
        );
      }

      if (requiredPermission && !modGrant.permissions.includes(requiredPermission)) {
        return next(
          new ForbiddenError(`Missing moderator permission: ${requiredPermission}`)
        );
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}
