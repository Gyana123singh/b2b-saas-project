import { Router } from 'express';
import { UserRole } from '@businessos/shared';
import { authGuard } from '../../common/guards/auth.guard';
import { requireRoles } from '../../common/guards/rbac.guard';
import { requireAnyModuleAccess } from '../../common/guards/entitlement.guard';
import { tenantContextMiddleware } from '../../common/middleware/tenant-context.middleware';
import { FinanceController } from './finance.controller';

const router = Router();
router.use(
  authGuard,
  tenantContextMiddleware,
  requireAnyModuleAccess(['fees', 'finance-portal', 'finance/accounts', 'billing'])
);

const ALL_CAMPUS = requireRoles(
  UserRole.TENANT_OWNER,
  UserRole.TENANT_ADMIN,
  UserRole.MANAGER,
  UserRole.EMPLOYEE,
  UserRole.CUSTOMER
);
const STAFF_OR_FINANCE = requireRoles(UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE);
const PAYROLL_ADMIN_OR_FINANCE = requireRoles(UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN, UserRole.MANAGER);
const EXEC_APPROVERS = requireRoles(UserRole.TENANT_OWNER, UserRole.TENANT_ADMIN);

router.get('/dashboard-summary', STAFF_OR_FINANCE, FinanceController.dashboardSummary);
router.get('/settings', ALL_CAMPUS, FinanceController.getSettings);
router.put('/settings', EXEC_APPROVERS, FinanceController.updateSettings);

router.get('/fee-heads', ALL_CAMPUS, FinanceController.listFeeHeads);
router.post('/fee-heads', STAFF_OR_FINANCE, FinanceController.upsertFeeHead);
router.post('/invoices/generate-batch', STAFF_OR_FINANCE, FinanceController.batchInvoices);

router.get('/accounts', STAFF_OR_FINANCE, FinanceController.listAccounts);
router.get('/accounts/:studentId/ledger', ALL_CAMPUS, FinanceController.studentLedger);

router.get('/payments', STAFF_OR_FINANCE, FinanceController.listPayments);
router.post('/payments/collect', ALL_CAMPUS, FinanceController.collectPayment);

router.get('/concessions', STAFF_OR_FINANCE, FinanceController.listConcessions);
router.patch('/refunds/:refundId/review', EXEC_APPROVERS, FinanceController.reviewRefund);

router.get('/vendors', STAFF_OR_FINANCE, FinanceController.listVendors);
router.get('/expenses', STAFF_OR_FINANCE, FinanceController.listExpenses);
router.get('/payroll/runs', PAYROLL_ADMIN_OR_FINANCE, FinanceController.listPayrollRuns);

router.get('/gl/statements', STAFF_OR_FINANCE, FinanceController.financialStatements);
router.post('/gl/journals', STAFF_OR_FINANCE, FinanceController.postJournal);
router.get('/exports/tally-xml', STAFF_OR_FINANCE, FinanceController.exportTally);
router.post('/reconciliation/:bankAccountId/auto-match', STAFF_OR_FINANCE, FinanceController.reconcileBank);
router.get('/audit-logs', EXEC_APPROVERS, FinanceController.listAuditLogs);

export const financeRoutes = router;
