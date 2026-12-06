import { Router } from 'express';
import { TenantController } from './tenant.controller';
import { authGuard } from '../../common/guards/auth.guard';
import { tenantContextMiddleware } from '../../common/middleware/tenant-context.middleware';
import { requireRoles } from '../../common/guards/rbac.guard';
import { UserRole } from '@businessos/shared';

const router = Router();

// Public domain / slug branding resolver for white-label login and customer portals
router.get('/public/resolve', TenantController.resolvePublicBranding);

// Apply auth guard and tenant isolation context to all tenant endpoints
router.use(authGuard, tenantContextMiddleware);

// Profile & Plan Context
router.get('/context', TenantController.getContext);
router.get('/profile', TenantController.getProfile);
router.patch(
  '/profile',
  requireRoles(UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN),
  TenantController.updateProfile
);

// Branches
router.get('/branches', TenantController.getBranches);
router.get(
  '/branches/overview',
  requireRoles(UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN),
  TenantController.getBranchesOverview
);
router.post(
  '/branches',
  requireRoles(UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN),
  TenantController.createBranch
);
router.patch(
  '/branches/:branchId',
  requireRoles(UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN),
  TenantController.updateBranch
);
router.delete(
  '/branches/:branchId',
  requireRoles(UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN),
  TenantController.deactivateBranch
);

// Members & Employees
router.get('/members', TenantController.getMembers);
router.post(
  '/members/invite',
  requireRoles(UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN),
  TenantController.inviteMember
);
router.patch(
  '/members/:membershipId/branches',
  requireRoles(UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN),
  TenantController.assignMemberBranches
);

// Customization: Custom Fields
router.get('/custom-fields', TenantController.getCustomFields);
router.post(
  '/custom-fields',
  requireRoles(UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN),
  TenantController.createCustomField
);

// White-Label Branding & Custom Domain
router.get('/branding', TenantController.getBranding);
router.patch(
  '/branding',
  requireRoles(UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN),
  TenantController.updateBranding
);
router.post(
  '/branding/verify-domain',
  requireRoles(UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN),
  TenantController.verifyDomain
);

export const tenantRoutes = router;
