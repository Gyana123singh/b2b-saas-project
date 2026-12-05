import { Router } from 'express';
import { UserRole } from '@businessos/shared';
import { authGuard } from '../../common/guards/auth.guard';
import { requireRoles } from '../../common/guards/rbac.guard';
import { tenantContextMiddleware } from '../../common/middleware/tenant-context.middleware';
import { HrmsController } from './hrms.controller';
import { HrmsAttendanceService } from './hrms-attendance.service';
import { HrmsPayrollService } from './hrms-payroll.service';
import { HrmsReimbursementModel } from '../../database/models/hrms.model';
import { sendCreated, sendSuccess } from '../../common/utils/response';

const router = Router();
router.use(
  authGuard,
  tenantContextMiddleware,
  requireRoles(UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE)
);

router.get('/profile', HrmsController.essProfile);
router.post('/punch', HrmsController.essPunch);
router.get('/leave-balances', HrmsController.essLeaveBalances);
router.get('/payslips', HrmsController.essPayslips);

router.get('/attendance', async (req, res, next) => {
  try {
    const profile = await HrmsPayrollService.resolveSelfProfile(
      req.tenantContext!.tenantId,
      req.tenantContext!.userId
    );
    const monthYear = (req.query.monthYear as string) || new Date().toISOString().slice(0, 7);
    const allMuster = await HrmsAttendanceService.getMonthlyMuster(
      req.tenantContext!.tenantId,
      monthYear
    );
    const ownRecords = allMuster.filter(
      (r: any) => String(r.staffId) === String(profile._id)
    );
    sendSuccess(res, ownRecords);
  } catch (err) {
    next(err);
  }
});

router.post('/regularizations', async (req, res, next) => {
  try {
    const profile = await HrmsPayrollService.resolveSelfProfile(
      req.tenantContext!.tenantId,
      req.tenantContext!.userId
    );
    const data = await HrmsAttendanceService.submitRegularization(
      {
        tenantId: req.tenantContext!.tenantId,
        userId: req.tenantContext!.userId,
        email: req.user?.email || profile.workEmail,
        role: req.tenantContext!.role,
      },
      { ...req.body, staffId: profile._id.toString() }
    );
    sendCreated(res, data, 'Self attendance regularization submitted');
  } catch (err) {
    next(err);
  }
});

router.post('/leaves', async (req, res, next) => {
  try {
    const profile = await HrmsPayrollService.resolveSelfProfile(
      req.tenantContext!.tenantId,
      req.tenantContext!.userId
    );
    const data = await HrmsPayrollService.applyLeave(
      {
        tenantId: req.tenantContext!.tenantId,
        userId: req.tenantContext!.userId,
        email: req.user?.email || profile.workEmail,
        role: req.tenantContext!.role,
      },
      { ...req.body, staffId: profile._id.toString() }
    );
    sendCreated(res, data, 'Self leave application submitted');
  } catch (err) {
    next(err);
  }
});

router.post('/loans', async (req, res, next) => {
  try {
    const profile = await HrmsPayrollService.resolveSelfProfile(
      req.tenantContext!.tenantId,
      req.tenantContext!.userId
    );
    const data = await HrmsPayrollService.applyLoan(
      {
        tenantId: req.tenantContext!.tenantId,
        userId: req.tenantContext!.userId,
        email: req.user?.email || profile.workEmail,
        role: req.tenantContext!.role,
      },
      { ...req.body, staffId: profile._id.toString() }
    );
    sendCreated(res, data, 'Self advance / loan request submitted');
  } catch (err) {
    next(err);
  }
});

router.post('/reimbursements', async (req, res, next) => {
  try {
    const profile = await HrmsPayrollService.resolveSelfProfile(
      req.tenantContext!.tenantId,
      req.tenantContext!.userId
    );
    const data = await HrmsReimbursementModel.create({
      ...req.body,
      tenantId: req.tenantContext!.tenantId,
      staffId: profile._id,
      staffName: profile.fullName,
      status: 'PENDING',
    });
    sendCreated(res, data, 'Self reimbursement claim submitted');
  } catch (err) {
    next(err);
  }
});

export const essRoutes = router;
