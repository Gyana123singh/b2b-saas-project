import { Router } from 'express';
import { UserRole } from '@businessos/shared';
import { authGuard } from '../../common/guards/auth.guard';
import { requireRoles } from '../../common/guards/rbac.guard';
import { requireAnyModuleAccess } from '../../common/guards/entitlement.guard';
import { tenantContextMiddleware } from '../../common/middleware/tenant-context.middleware';
import { SeatingPlannerController } from './seating-planner.controller';

const router = Router();
router.use(authGuard, tenantContextMiddleware, requireAnyModuleAccess(['examinations']));

const ADMIN_OR_COORD = requireRoles(UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN, UserRole.MANAGER);
const ALL_CAMPUS_ROLES = requireRoles(
  UserRole.TENANT_OWNER,
  UserRole.TENANT_ADMIN,
  UserRole.MANAGER,
  UserRole.EMPLOYEE,
  UserRole.CUSTOMER
);

// Rooms, Dynamic Tables & Visual Layouts
router.get('/rooms', ALL_CAMPUS_ROLES, SeatingPlannerController.listRooms);
router.post('/rooms', ADMIN_OR_COORD, SeatingPlannerController.upsertRoom);
router.delete('/rooms/:roomId', ADMIN_OR_COORD, SeatingPlannerController.deleteRoom);

// Seating Plans & Multi-Room Physical Allocation
router.get('/plans', ALL_CAMPUS_ROLES, SeatingPlannerController.listPlans);
router.post('/plans/generate', ADMIN_OR_COORD, SeatingPlannerController.generatePlan);
router.get('/plans/:planId/allocations', ALL_CAMPUS_ROLES, SeatingPlannerController.listPlanAllocations);
router.post('/plans/:planId/approve', requireRoles(UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN), SeatingPlannerController.approvePlan);
router.post('/plans/:planId/publish', requireRoles(UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN), SeatingPlannerController.publishPlan);

// Printable Slips, Templates, History, Audit & Settings
router.get('/templates', ALL_CAMPUS_ROLES, SeatingPlannerController.listTemplates);
router.post('/templates', ADMIN_OR_COORD, SeatingPlannerController.upsertTemplate);
router.post('/print-history', ADMIN_OR_COORD, SeatingPlannerController.recordPrint);
router.get('/print-history', ADMIN_OR_COORD, SeatingPlannerController.listPrintHistory);
router.get('/audit-logs', ADMIN_OR_COORD, SeatingPlannerController.listAuditLogs);
router.get('/settings', ALL_CAMPUS_ROLES, SeatingPlannerController.getSettings);
router.put('/settings', ADMIN_OR_COORD, SeatingPlannerController.updateSettings);

export const seatingPlannerRoutes = router;
