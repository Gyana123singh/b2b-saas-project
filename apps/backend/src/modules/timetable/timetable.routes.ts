import { Router } from 'express';
import { UserRole } from '@businessos/shared';
import { authGuard } from '../../common/guards/auth.guard';
import { requireRoles } from '../../common/guards/rbac.guard';
import { requireAnyModuleAccess } from '../../common/guards/entitlement.guard';
import { tenantContextMiddleware } from '../../common/middleware/tenant-context.middleware';
import { TimetableController } from './timetable.controller';

const router = Router();

router.use(
  authGuard,
  tenantContextMiddleware,
  requireAnyModuleAccess(['timetable', 'teacher-workspace', 'class-teacher-workspace'])
);

const ADMIN_OR_COORD = requireRoles(UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN, UserRole.MANAGER);
const ALL_CAMPUS_ROLES = requireRoles(
  UserRole.TENANT_OWNER,
  UserRole.TENANT_ADMIN,
  UserRole.MANAGER,
  UserRole.EMPLOYEE,
  UserRole.CUSTOMER
);

// Visibility-enforced retrieval (teachers & students get API-filtered responses; unauthorized queries return 403)
router.get('/visible', ALL_CAMPUS_ROLES, TimetableController.listVisible);

// Authoring & Lifecycle
router.post('/', ADMIN_OR_COORD, TimetableController.create);
router.put('/:id/grid', ADMIN_OR_COORD, TimetableController.saveDraftGrid);
router.post('/:id/validate', ADMIN_OR_COORD, TimetableController.validate);
router.post('/:id/submit-review', ADMIN_OR_COORD, TimetableController.submitReview);
router.post('/:id/approve', requireRoles(UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN), TimetableController.approve);
router.post('/:id/publish', ADMIN_OR_COORD, TimetableController.publish);

// Version History & Restore
router.get('/:id/versions', ADMIN_OR_COORD, TimetableController.listVersions);
router.post('/:id/versions/:version/restore', ADMIN_OR_COORD, TimetableController.restoreVersion);

// Teacher-Subject Mappings & Substitutes
router.get('/mappings', ALL_CAMPUS_ROLES, TimetableController.listMappings);
router.post('/mappings', ADMIN_OR_COORD, TimetableController.createMapping);
router.get('/substitutes', ALL_CAMPUS_ROLES, TimetableController.listSubstitutes);
router.post('/substitutes', ADMIN_OR_COORD, TimetableController.createSubstitute);

// Settings, Visibility Policy & Reminder Engine
router.get('/settings', ALL_CAMPUS_ROLES, TimetableController.getSettings);
router.put('/settings/visibility', requireRoles(UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN), TimetableController.updateVisibility);
router.put('/settings/reminders', ADMIN_OR_COORD, TimetableController.updateReminders);
router.get('/reminders/history', ALL_CAMPUS_ROLES, TimetableController.getReminderHistory);
router.post('/reminders/:jobId/retry', ADMIN_OR_COORD, TimetableController.retryReminder);

export const timetableRoutes = router;
