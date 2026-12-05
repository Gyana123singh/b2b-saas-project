import { Router } from 'express';
import mongoose from 'mongoose';
import { SuperAdminController } from './super-admin.controller';
import { authGuard } from '../../common/guards/auth.guard';
import { superAdminGuard } from '../../common/guards/super-admin.guard';
import { AppError } from '../../common/errors/app-error';

const router = Router();

// Completely protected by Auth and Super Admin Guard
router.use(authGuard, superAdminGuard);
router.use((_req, _res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return next(
      new AppError(
        'Database is currently offline; unable to complete super-admin request.',
        503,
        'DB_OFFLINE'
      )
    );
  }
  next();
});

router.get('/dashboard', SuperAdminController.getDashboardStats);
router.get('/tenants', SuperAdminController.listTenants);
router.post('/tenants', SuperAdminController.provisionTenantOrganization);
router.patch('/tenants/:tenantId/status', SuperAdminController.updateTenantStatus);
router.patch('/tenants/:tenantId/subscription', SuperAdminController.assignTenantSubscription);
router.patch('/tenants/:tenantId/white-label', SuperAdminController.updateTenantWhiteLabel);
router.post('/tenants/:tenantId/verify-domain', SuperAdminController.verifyTenantDomain);

router.get('/industries', SuperAdminController.listIndustries);
router.post('/industries', SuperAdminController.createIndustry);
router.patch('/industries/:id', SuperAdminController.updateIndustry);
router.delete('/industries/:id', SuperAdminController.deleteIndustry);

router.get('/plans', SuperAdminController.listPlans);
router.post('/plans', SuperAdminController.createPlan);
router.patch('/plans/:planId', SuperAdminController.updatePlan);
router.delete('/plans/:planId', SuperAdminController.deletePlan);

router.get('/credentials', SuperAdminController.getCredentialsProfile);
router.patch('/credentials', SuperAdminController.updateCredentials);

export const superAdminRoutes = router;
