import { Router } from 'express';
import { UserRole } from '@businessos/shared';
import { authGuard } from '../../common/guards/auth.guard';
import { requireRoles } from '../../common/guards/rbac.guard';
import { requireAnyModuleAccess } from '../../common/guards/entitlement.guard';
import { tenantContextMiddleware } from '../../common/middleware/tenant-context.middleware';
import { HrmsController } from './hrms.controller';

const router = Router();
router.use(
  authGuard,
  tenantContextMiddleware,
  requireAnyModuleAccess(['attendance', 'payroll', 'employees', 'finance-portal'])
);

const EXEC_ONLY = requireRoles(UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN);
const HR_AND_MANAGERS = requireRoles(
  UserRole.TENANT_OWNER,
  UserRole.TENANT_ADMIN,
  UserRole.MANAGER
);

// Institutional HRMS Policies, Shifts & Rosters
router.get('/settings', HR_AND_MANAGERS, HrmsController.getSettings);
router.put('/settings', EXEC_ONLY, HrmsController.updateSettings);
router.get('/shifts', HR_AND_MANAGERS, HrmsController.listShifts);
router.post('/shifts', EXEC_ONLY, HrmsController.upsertShift);
router.get('/rosters', HR_AND_MANAGERS, HrmsController.listRosters);
router.post('/rosters', HR_AND_MANAGERS, HrmsController.assignRoster);

// Staff Attendance, Punches, Muster & Regularization
router.post('/attendance/punch', HR_AND_MANAGERS, HrmsController.recordPunch);
router.post('/attendance/mark-bulk', HR_AND_MANAGERS, HrmsController.markBulkAttendance);
router.get('/attendance/muster', HR_AND_MANAGERS, HrmsController.getMonthlyMuster);
router.get('/regularizations', HR_AND_MANAGERS, HrmsController.listRegularizations);
router.post('/regularizations', HR_AND_MANAGERS, HrmsController.submitRegularization);
router.patch('/regularizations/:id/review', HR_AND_MANAGERS, HrmsController.reviewRegularization);

// Leave Policies, Accruals & Applications
router.get('/leave-policies', HR_AND_MANAGERS, HrmsController.listLeavePolicies);
router.put('/leave-policies', EXEC_ONLY, HrmsController.upsertLeavePolicy);
router.post('/leaves/accrue', EXEC_ONLY, HrmsController.runAccrual);
router.get('/leaves', HR_AND_MANAGERS, HrmsController.listLeaves);
router.post('/leaves', HR_AND_MANAGERS, HrmsController.applyLeave);
router.patch('/leaves/:id/review', HR_AND_MANAGERS, HrmsController.reviewLeave);

// Advances & Loans
router.get('/loans', HR_AND_MANAGERS, HrmsController.listLoans);
router.post('/loans', HR_AND_MANAGERS, HrmsController.applyLoan);
router.patch('/loans/:id/disburse', EXEC_ONLY, HrmsController.disburseLoan);
router.post('/loans/:id/repay', HR_AND_MANAGERS, HrmsController.repayLoan);

// Payroll Runs & Multi-Stage Approval / Locking / Reversal
router.get('/payroll/runs', HR_AND_MANAGERS, HrmsController.listPayrollRuns);
router.get('/payroll/runs/:id', HR_AND_MANAGERS, HrmsController.getPayrollRun);
router.post('/payroll/runs', EXEC_ONLY, HrmsController.generatePayrollRun);
router.post('/payroll/runs/:id/transition', EXEC_ONLY, HrmsController.transitionPayrollRun);
router.patch('/payments/:lineId/reconcile', EXEC_ONLY, HrmsController.reconcilePayment);
router.get('/devices', HR_AND_MANAGERS, HrmsController.listDevices);
router.post('/devices', EXEC_ONLY, HrmsController.registerDevice);
router.get('/reports/form24q', EXEC_ONLY, HrmsController.form24QSummary);

// Salary Revisions, Reimbursements, Onboarding, Exit/F&F & Analytics
router.get('/salary-revisions', HR_AND_MANAGERS, HrmsController.listRevisions);
router.post('/salary-revisions', HR_AND_MANAGERS, HrmsController.requestRevision);
router.patch('/salary-revisions/:id/review', EXEC_ONLY, HrmsController.reviewRevision);
router.get('/reimbursements', HR_AND_MANAGERS, HrmsController.listReimbursements);
router.post('/reimbursements', HR_AND_MANAGERS, HrmsController.submitReimbursement);
router.get('/onboarding', HR_AND_MANAGERS, HrmsController.listOnboarding);
router.post('/exit', EXEC_ONLY, HrmsController.initiateExit);
router.post('/exit/:id/finalize', EXEC_ONLY, HrmsController.finalizeExit);
router.get('/analytics/overview', HR_AND_MANAGERS, HrmsController.analyticsOverview);

export const hrmsRoutes = router;
