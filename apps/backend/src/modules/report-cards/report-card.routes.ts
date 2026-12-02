import { Router } from 'express';
import { ReportCardController } from './report-card.controller';
import { authGuard } from '../../common/guards/auth.guard';
import { tenantContextMiddleware } from '../../common/middleware/tenant-context.middleware';
import { requireRoles } from '../../common/guards/rbac.guard';
import { requireAnyModuleAccess } from '../../common/guards/entitlement.guard';
import { UserRole } from '@businessos/shared';

const router = Router();

// Enforce auth, tenant isolation & subscription module entitlement
router.use(
  authGuard,
  tenantContextMiddleware,
  requireAnyModuleAccess(['report-card-builder', 'results', 'examinations'])
);

// Permitted for Faculty, Coordinators, and Administrators
router.use(
  requireRoles(
    UserRole.EMPLOYEE,
    UserRole.MANAGER,
    UserRole.TENANT_ADMIN,
    UserRole.TENANT_OWNER
  )
);

// Dashboard metrics
router.get('/dashboard', ReportCardController.getDashboard);

// Template Designer & Library
router.get('/templates', ReportCardController.getTemplates);
router.post('/templates', ReportCardController.createTemplate);

// Class-wise Template Assignment
router.post('/assignments', ReportCardController.assignTemplate);

// Marks & Results Entry
router.post('/results', ReportCardController.saveResults);

// Report Card Generation & Snapshot Preservation
router.post('/generate', ReportCardController.generateReportCard);

export const reportCardRoutes = router;
