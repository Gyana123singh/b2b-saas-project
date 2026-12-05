import { Router } from 'express';
import { UserRole } from '@businessos/shared';
import { authGuard } from '../../common/guards/auth.guard';
import { requireRoles } from '../../common/guards/rbac.guard';
import { requireAnyModuleAccess } from '../../common/guards/entitlement.guard';
import { tenantContextMiddleware } from '../../common/middleware/tenant-context.middleware';
import { StaffController } from './staff.controller';

const router = Router();
router.use(
  authGuard,
  tenantContextMiddleware,
  requireAnyModuleAccess(['employees', 'teachers', 'attendance', 'payroll'])
);

const ADMIN_ONLY = requireRoles(UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN);
const DIRECTORY_VIEWERS = requireRoles(
  UserRole.TENANT_OWNER,
  UserRole.TENANT_ADMIN,
  UserRole.MANAGER,
  UserRole.EMPLOYEE
);

router.get('/', DIRECTORY_VIEWERS, StaffController.list);
router.get('/mails', ADMIN_ONLY, StaffController.listMails);
router.get('/audit-logs', ADMIN_ONLY, StaffController.listAudits);
router.get('/:id', DIRECTORY_VIEWERS, StaffController.getOne);

// Strictly Owner or Administrator only for provisioning, editing, password reset, and mail dispatch
router.post('/', ADMIN_ONLY, StaffController.create);
router.patch('/:id', ADMIN_ONLY, StaffController.update);
router.post('/:id/reset-password', ADMIN_ONLY, StaffController.resetPassword);
router.patch('/:id/status', ADMIN_ONLY, StaffController.updateStatus);
router.post('/:id/resend-mail', ADMIN_ONLY, StaffController.resendMail);

export const staffRoutes = router;
