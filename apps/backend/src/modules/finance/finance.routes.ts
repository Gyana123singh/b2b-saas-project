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
router.post('/fee-heads', PAYROLL_ADMIN_OR_FINANCE, FinanceController.upsertFeeHead);
router.get('/fee-plans', ALL_CAMPUS, FinanceController.listFeePlans);
router.post('/fee-plans', PAYROLL_ADMIN_OR_FINANCE, FinanceController.upsertFeePlan);

router.get('/invoices', STAFF_OR_FINANCE, FinanceController.listInvoices);
router.post('/invoices', PAYROLL_ADMIN_OR_FINANCE, FinanceController.issueSingleInvoice);
router.post('/invoices/generate-batch', PAYROLL_ADMIN_OR_FINANCE, FinanceController.batchInvoices);
router.post('/invoices/:invoiceId/credit-note', EXEC_APPROVERS, FinanceController.cancelInvoiceCreditNote);
router.post('/invoices/assess-late-fees', PAYROLL_ADMIN_OR_FINANCE, FinanceController.assessLateFees);

router.get('/accounts', STAFF_OR_FINANCE, FinanceController.listAccounts);
router.post('/accounts', PAYROLL_ADMIN_OR_FINANCE, FinanceController.upsertStudentAccount);
router.get('/accounts/:studentId/ledger', ALL_CAMPUS, FinanceController.studentLedger);

router.get('/payments', STAFF_OR_FINANCE, FinanceController.listPayments);
router.post('/payments/collect', ALL_CAMPUS, FinanceController.collectPayment);
router.post('/payments/:paymentId/cheque-clearance', PAYROLL_ADMIN_OR_FINANCE, FinanceController.chequeClearance);
router.post('/payments/:paymentId/cancel', EXEC_APPROVERS, FinanceController.cancelReceipt);
router.get('/collections/analytics', STAFF_OR_FINANCE, FinanceController.collectionAnalytics);

router.get('/scholarships/schemes', ALL_CAMPUS, FinanceController.listScholarshipSchemes);
router.post('/scholarships/schemes', PAYROLL_ADMIN_OR_FINANCE, FinanceController.upsertScholarshipScheme);
router.get('/concessions', STAFF_OR_FINANCE, FinanceController.listConcessions);
router.post('/concessions', STAFF_OR_FINANCE, FinanceController.createConcessionRequest);
router.patch('/concessions/:requestId/review', EXEC_APPROVERS, FinanceController.reviewConcessionRequest);
router.patch('/refunds/:refundId/review', EXEC_APPROVERS, FinanceController.reviewRefund);

router.get('/receivables/overview', STAFF_OR_FINANCE, FinanceController.receivablesOverview);
router.post('/receivables/follow-ups', STAFF_OR_FINANCE, FinanceController.createCollectionFollowUp);
router.patch('/receivables/follow-ups/:followUpId/commitment', STAFF_OR_FINANCE, FinanceController.updateCommitmentStatus);
router.post('/receivables/disputes', ALL_CAMPUS, FinanceController.createFeeDispute);
router.patch('/receivables/disputes/:disputeId/resolve', PAYROLL_ADMIN_OR_FINANCE, FinanceController.resolveFeeDispute);

router.get('/residential/hostel-charges', STAFF_OR_FINANCE, FinanceController.listHostelCharges);
router.post('/residential/hostel-charges', PAYROLL_ADMIN_OR_FINANCE, FinanceController.recordHostelCharge);
router.get('/residential/mess-logs', STAFF_OR_FINANCE, FinanceController.listMessLogs);
router.post('/residential/mess-logs', PAYROLL_ADMIN_OR_FINANCE, FinanceController.recordMessLog);
router.get('/residential/transport-routes', STAFF_OR_FINANCE, FinanceController.listTransportRoutes);
router.post('/residential/transport-routes', PAYROLL_ADMIN_OR_FINANCE, FinanceController.upsertTransportRoute);
router.get('/residential/deposits', STAFF_OR_FINANCE, FinanceController.listDepositLedgers);
router.post('/residential/deposits', STAFF_OR_FINANCE, FinanceController.recordCautionDeposit);
router.post('/residential/deposits/:depositId/settle', EXEC_APPROVERS, FinanceController.settleCautionDeposit);

router.get('/vendors', STAFF_OR_FINANCE, FinanceController.listVendors);
router.post('/vendors', PAYROLL_ADMIN_OR_FINANCE, FinanceController.upsertVendor);
router.get('/expenses', STAFF_OR_FINANCE, FinanceController.listExpenses);
router.post('/expenses', PAYROLL_ADMIN_OR_FINANCE, FinanceController.createExpenseBill);
router.post('/expenses/:billId/pay', EXEC_APPROVERS, FinanceController.payExpenseBill);
router.get('/payroll/runs', PAYROLL_ADMIN_OR_FINANCE, FinanceController.listPayrollRuns);

router.get('/grants', STAFF_OR_FINANCE, FinanceController.listGrants);
router.post('/grants', PAYROLL_ADMIN_OR_FINANCE, FinanceController.recordGrant);
router.post('/grants/:grantId/utilize', EXEC_APPROVERS, FinanceController.utilizeGrant);

router.get('/assets', STAFF_OR_FINANCE, FinanceController.listAssets);
router.post('/assets', PAYROLL_ADMIN_OR_FINANCE, FinanceController.registerAsset);
router.post('/assets/depreciate', EXEC_APPROVERS, FinanceController.runDepreciation);

router.get('/gl/accounts', STAFF_OR_FINANCE, FinanceController.listGLAccounts);
router.post('/gl/accounts', PAYROLL_ADMIN_OR_FINANCE, FinanceController.upsertGLAccount);
router.patch('/gl/accounts/:accountId/status', EXEC_APPROVERS, FinanceController.toggleGLAccountStatus);

router.get('/gl/fiscal-years', STAFF_OR_FINANCE, FinanceController.listFinancialYears);
router.post('/gl/fiscal-years', EXEC_APPROVERS, FinanceController.createFinancialYear);
router.patch('/gl/periods/:periodId/status', EXEC_APPROVERS, FinanceController.updatePeriodStatus);

router.get('/gl/journals', STAFF_OR_FINANCE, FinanceController.listJournals);
router.post('/gl/journals', PAYROLL_ADMIN_OR_FINANCE, FinanceController.postJournal);
router.post('/gl/journals/:journalId/reverse', EXEC_APPROVERS, FinanceController.reverseJournal);
router.get('/gl/register', STAFF_OR_FINANCE, FinanceController.accountRegister);
router.get('/gl/statements', STAFF_OR_FINANCE, FinanceController.financialStatements);

router.get('/exports/tally-xml', STAFF_OR_FINANCE, FinanceController.exportTally);
router.get('/statutory/tax-summary', STAFF_OR_FINANCE, FinanceController.statutoryTaxSummary);
router.get('/intelligence/summary', STAFF_OR_FINANCE, FinanceController.financialIntelligence);
router.get('/intelligence/multi-campus', STAFF_OR_FINANCE, FinanceController.multiCampusSummary);
router.get('/audit-pack/export', EXEC_APPROVERS, FinanceController.exportAuditPack);

router.get('/inventory', STAFF_OR_FINANCE, FinanceController.listInventory);
router.post('/inventory', PAYROLL_ADMIN_OR_FINANCE, FinanceController.upsertInventory);
router.post('/inventory/:itemId/movement', PAYROLL_ADMIN_OR_FINANCE, FinanceController.recordInventoryMovement);
router.post('/reconciliation/:bankAccountId/auto-match', STAFF_OR_FINANCE, FinanceController.reconcileBank);
router.get('/audit-logs', EXEC_APPROVERS, FinanceController.listAuditLogs);

export const financeRoutes = router;
