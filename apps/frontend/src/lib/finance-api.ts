import {
  AgeingBuckets,
  IAccountingPeriod,
  IAccountRegisterEntry,
  ICashFlowStatement,
  IChartOfAccount,
  ICollectionFollowUp,
  IConcessionOrScholarshipRequest,
  IDepositLedgerEntry,
  IFeeDispute,
  IFeeHead,
  IFeeInvoice,
  IFeeStructurePlan,
  IFinancialIntelligenceSummary,
  IFinancialYear,
  IFixedAssetItem,
  IGrantOrDonation,
  IHostelBillingRecord,
  IInventoryItem,
  IJournalEntry,
  IJournalLine,
  ILateFineRule,
  IMessDiningLog,
  IPaymentTransaction,
  IReceivableAnalyticsSummary,
  IScholarshipScheme,
  IStatutoryTaxSummary,
  IStudentFeeAccount,
  ITransportRouteLedger,
  PeriodStatus,
  VoucherType,
} from '@businessos/shared';
import { apiClient } from './api-client';
import { hasRealBackendJwt } from './hrms-api';

export interface FinancialStatementsResponse {
  trialBalance: {
    rows: {
      accountId: string;
      code: string;
      name: string;
      type: string;
      openingDebit: number;
      openingCredit: number;
      periodDebit: number;
      periodCredit: number;
      closingDebit: number;
      closingCredit: number;
    }[];
    totalDebit: number;
    totalCredit: number;
    isBalanced: boolean;
  };
  incomeAndExpenditure: {
    incomeLines: { code: string; name: string; amount: number }[];
    expenseLines: { code: string; name: string; amount: number }[];
    totalIncome: number;
    totalExpense: number;
    netSurplus: number;
  };
  balanceSheet: {
    assetLines: { code: string; name: string; amount: number }[];
    liabilityLines: { code: string; name: string; amount: number }[];
    equityLines: { code: string; name: string; amount: number }[];
    totalAssets: number;
    totalLiabilities: number;
    totalEquityAndSurplus: number;
    totalLiabilitiesAndEquity: number;
    isBalanced: boolean;
  };
  cashFlow: ICashFlowStatement;
}

export interface AccountRegisterResponse {
  account: IChartOfAccount;
  openingBalance: number;
  closingBalance: number;
  totalDebit: number;
  totalCredit: number;
  entries: IAccountRegisterEntry[];
}

export const financeApi = {
  isConnected(): boolean {
    return hasRealBackendJwt();
  },

  async fetchGLAccounts(institutionScope: 'ALL' | 'EDUCATION' | 'RESIDENTIAL_COLLEGE' = 'RESIDENTIAL_COLLEGE') {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.get<{ success: boolean; data: IChartOfAccount[] }>('/finance/gl/accounts', {
      params: { institutionScope },
    });
    return res.data?.data ?? null;
  },

  async upsertGLAccount(payload: {
    id?: string;
    code: string;
    name: string;
    type: IChartOfAccount['type'];
    groupName: string;
    parentAccountCode?: string;
    normalBalance?: 'DEBIT' | 'CREDIT';
    description?: string;
    institutionScope?: 'ALL' | 'EDUCATION' | 'RESIDENTIAL_COLLEGE';
    openingBalance?: number;
    active?: boolean;
  }) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post<{ success: boolean; data: IChartOfAccount }>('/finance/gl/accounts', payload);
    return res.data?.data ?? null;
  },

  async toggleGLAccountStatus(accountId: string, active: boolean) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.patch<{ success: boolean; data: IChartOfAccount }>(
      `/finance/gl/accounts/${accountId}/status`,
      { active }
    );
    return res.data?.data ?? null;
  },

  async fetchFinancialYears() {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.get<{
      success: boolean;
      data: { financialYears: IFinancialYear[]; periods: IAccountingPeriod[] };
    }>('/finance/gl/fiscal-years');
    return res.data?.data ?? null;
  },

  async createFinancialYear(startYear: number, makeCurrent = true) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post<{ success: boolean; data: IFinancialYear }>('/finance/gl/fiscal-years', {
      startYear,
      makeCurrent,
    });
    return res.data?.data ?? null;
  },

  async updatePeriodStatus(periodId: string, status: PeriodStatus) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.patch<{ success: boolean; data: IAccountingPeriod }>(
      `/finance/gl/periods/${periodId}/status`,
      { status }
    );
    return res.data?.data ?? null;
  },

  async fetchJournals(filters?: {
    fromDate?: string;
    toDate?: string;
    voucherType?: string;
    fiscalPeriod?: string;
    accountCode?: string;
  }) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.get<{ success: boolean; data: IJournalEntry[] }>('/finance/gl/journals', {
      params: filters,
    });
    return res.data?.data ?? null;
  },

  async postManualJournal(payload: {
    voucherType: VoucherType;
    entryDate: string;
    narration: string;
    lines: IJournalLine[];
  }) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post<{ success: boolean; data: IJournalEntry }>('/finance/gl/journals', payload);
    return res.data?.data ?? null;
  },

  async reverseJournalEntry(journalId: string, reason: string, reversalDate?: string) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post<{ success: boolean; data: IJournalEntry }>(
      `/finance/gl/journals/${journalId}/reverse`,
      { reason, reversalDate }
    );
    return res.data?.data ?? null;
  },

  async fetchAccountRegister(accountCode: string, fromDate?: string, toDate?: string) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.get<{ success: boolean; data: AccountRegisterResponse }>('/finance/gl/register', {
      params: { accountCode, fromDate, toDate },
    });
    return res.data?.data ?? null;
  },

  async fetchFinancialStatements() {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.get<{ success: boolean; data: FinancialStatementsResponse }>('/finance/gl/statements');
    return res.data?.data ?? null;
  },

  // --- Priority 2: Fee Structures, Billing, Concessions, Collections & Receivables ---

  async fetchFeePlans() {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.get<{ success: boolean; data: IFeeStructurePlan[] }>('/finance/fee-plans');
    return res.data?.data ?? null;
  },

  async upsertFeePlan(payload: any) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post<{ success: boolean; data: IFeeStructurePlan }>('/finance/fee-plans', payload);
    return res.data?.data ?? null;
  },

  async upsertFeeHead(payload: any) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post<{ success: boolean; data: IFeeHead }>('/finance/fee-heads', payload);
    return res.data?.data ?? null;
  },

  async fetchStudentAccounts(page = 1, limit = 100, search = '') {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.get<{ success: boolean; data: { items: IStudentFeeAccount[]; total: number } }>('/finance/accounts', {
      params: { page, limit, search },
    });
    return res.data?.data ?? null;
  },

  async upsertStudentAccount(payload: any) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post<{ success: boolean; data: IStudentFeeAccount }>('/finance/accounts', payload);
    return res.data?.data ?? null;
  },

  async fetchInvoices(filters?: { studentId?: string; status?: string; limit?: number }) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.get<{ success: boolean; data: IFeeInvoice[] }>('/finance/invoices', { params: filters });
    return res.data?.data ?? null;
  },

  async issueSingleInvoice(payload: any) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post<{ success: boolean; data: IFeeInvoice }>('/finance/invoices', payload);
    return res.data?.data ?? null;
  },

  async cancelInvoiceCreditNote(invoiceId: string, reason: string) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post<{ success: boolean; data: IFeeInvoice }>(`/finance/invoices/${invoiceId}/credit-note`, { reason });
    return res.data?.data ?? null;
  },

  async assessLateFees(asOfDate?: string, rule?: ILateFineRule) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post<{ success: boolean; data: { updatedCount: number; totalFineAssessed: number } }>(
      '/finance/invoices/assess-late-fees',
      { asOfDate, rule }
    );
    return res.data?.data ?? null;
  },

  async collectPayment(payload: any) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post<{ success: boolean; data: { duplicate: boolean; payment: IPaymentTransaction } }>(
      '/finance/payments/collect',
      payload
    );
    return res.data?.data ?? null;
  },

  async fetchPayments(limit = 100) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.get<{ success: boolean; data: IPaymentTransaction[] }>('/finance/payments', { params: { limit } });
    return res.data?.data ?? null;
  },

  async processChequeClearance(paymentId: string, action: 'CLEAR' | 'BOUNCE', bouncePenalty = 500, reason?: string) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post<{ success: boolean; data: IPaymentTransaction }>(
      `/finance/payments/${paymentId}/cheque-clearance`,
      { action, bouncePenalty, reason }
    );
    return res.data?.data ?? null;
  },

  async cancelReceipt(paymentId: string, reason: string) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post<{ success: boolean; data: IPaymentTransaction }>(
      `/finance/payments/${paymentId}/cancel`,
      { reason }
    );
    return res.data?.data ?? null;
  },

  async fetchCollectionAnalytics(fromDate?: string, toDate?: string) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.get<{
      success: boolean;
      data: {
        totalCollected: number;
        receiptCount: number;
        byMode: { mode: string; count: number; total: number }[];
        byCollector: { collector: string; count: number; total: number }[];
      };
    }>('/finance/collections/analytics', { params: { fromDate, toDate } });
    return res.data?.data ?? null;
  },

  async fetchScholarshipSchemes() {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.get<{ success: boolean; data: IScholarshipScheme[] }>('/finance/scholarships/schemes');
    return res.data?.data ?? null;
  },

  async upsertScholarshipScheme(payload: any) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post<{ success: boolean; data: IScholarshipScheme }>('/finance/scholarships/schemes', payload);
    return res.data?.data ?? null;
  },

  async createConcessionRequest(payload: any) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post<{ success: boolean; data: IConcessionOrScholarshipRequest }>('/finance/concessions', payload);
    return res.data?.data ?? null;
  },

  async reviewConcessionRequest(requestId: string, approve: boolean, approvedAmount: number, rejectionReason?: string) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.patch<{ success: boolean; data: IConcessionOrScholarshipRequest }>(
      `/finance/concessions/${requestId}/review`,
      { approve, approvedAmount, rejectionReason }
    );
    return res.data?.data ?? null;
  },

  async fetchReceivablesOverview(asOfDate?: string) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.get<{
      success: boolean;
      data: {
        asOfDate: string;
        ageing: AgeingBuckets;
        analytics: IReceivableAnalyticsSummary;
        followUps: ICollectionFollowUp[];
        disputes: IFeeDispute[];
      };
    }>('/finance/receivables/overview', { params: { asOfDate } });
    return res.data?.data ?? null;
  },

  async createCollectionFollowUp(payload: {
    studentId: string;
    channel: 'WHATSAPP' | 'SMS' | 'EMAIL' | 'CALL' | 'IN_PERSON';
    contactedPerson: string;
    notes: string;
    nextReminderDate?: string;
    promisedDate?: string;
    promisedAmount: number;
  }) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post<{ success: boolean; data: ICollectionFollowUp }>('/finance/receivables/follow-ups', payload);
    return res.data?.data ?? null;
  },

  async updateCommitmentStatus(followUpId: string, commitmentStatus: 'NONE' | 'OPEN' | 'KEPT' | 'BROKEN') {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.patch<{ success: boolean; data: ICollectionFollowUp }>(
      `/finance/receivables/follow-ups/${followUpId}/commitment`,
      { commitmentStatus }
    );
    return res.data?.data ?? null;
  },

  async createFeeDispute(payload: {
    studentId: string;
    invoiceId?: string;
    category: IFeeDispute['category'];
    disputedAmount: number;
    reason: string;
  }) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post<{ success: boolean; data: IFeeDispute }>('/finance/receivables/disputes', payload);
    return res.data?.data ?? null;
  },

  async resolveFeeDispute(
    disputeId: string,
    payload: { status: 'UNDER_REVIEW' | 'RESOLVED_ADJUSTED' | 'REJECTED'; adjustedAmount: number; resolutionNote: string }
  ) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.patch<{ success: boolean; data: IFeeDispute }>(
      `/finance/receivables/disputes/${disputeId}/resolve`,
      payload
    );
    return res.data?.data ?? null;
  },

  // --- Priority 3: Residential College Accounting (Hostel, Mess, Transport, Deposits) ---

  async fetchHostelCharges(billingMonth?: string) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.get<{ success: boolean; data: IHostelBillingRecord[] }>('/finance/residential/hostel-charges', {
      params: { billingMonth },
    });
    return res.data?.data ?? null;
  },

  async recordHostelCharge(payload: {
    studentId: string;
    hostelBlockName: string;
    roomNumber: string;
    chargeType: IHostelBillingRecord['chargeType'];
    billingMonth: string;
    amount: number;
    description: string;
  }) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post<{ success: boolean; data: IHostelBillingRecord }>('/finance/residential/hostel-charges', payload);
    return res.data?.data ?? null;
  },

  async fetchMessLogs() {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.get<{
      success: boolean;
      data: { logs: IMessDiningLog[]; analytics: any };
    }>('/finance/residential/mess-logs');
    return res.data?.data ?? null;
  },

  async recordMessLog(payload: {
    monthKey: string;
    hostelBlockName: string;
    activeHostellers: number;
    mealsServed: number;
    guestMealsCount: number;
    guestMealRevenue: number;
    messPlanBilledRevenue: number;
    foodPurchaseCost: number;
    wastageKg: number;
    wastageCost: number;
    notes?: string;
  }) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post<{ success: boolean; data: IMessDiningLog }>('/finance/residential/mess-logs', payload);
    return res.data?.data ?? null;
  },

  async fetchTransportRoutes() {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.get<{
      success: boolean;
      data: { routes: ITransportRouteLedger[]; totalRevenue: number; totalOperatingCost: number; netProfit: number };
    }>('/finance/residential/transport-routes');
    return res.data?.data ?? null;
  },

  async upsertTransportRoute(payload: Omit<ITransportRouteLedger, 'id' | 'tenantId'> & { id?: string }) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post<{ success: boolean; data: ITransportRouteLedger }>('/finance/residential/transport-routes', payload);
    return res.data?.data ?? null;
  },

  async fetchDepositLedgers() {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.get<{ success: boolean; data: IDepositLedgerEntry[] }>('/finance/residential/deposits');
    return res.data?.data ?? null;
  },

  async recordCautionDeposit(payload: {
    studentId: string;
    depositType: 'HOSTEL_CAUTION' | 'SECURITY' | 'MESS_CAUTION';
    amount: number;
    mode: string;
    referenceNo: string;
  }) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post<{ success: boolean; data: IDepositLedgerEntry }>('/finance/residential/deposits', payload);
    return res.data?.data ?? null;
  },

  async settleCautionDeposit(
    depositId: string,
    payload: { damageRecoveryAmount: number; forfeitedAmount: number; refundAmount: number; settlementNotes: string }
  ) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post<{ success: boolean; data: IDepositLedgerEntry }>(
      `/finance/residential/deposits/${depositId}/settle`,
      payload
    );
    return res.data?.data ?? null;
  },

  // --- Priority 4: Vendors, Expenses, Grants & Fixed Assets ---

  async upsertVendor(payload: any) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post('/finance/vendors', payload);
    return res.data?.data ?? null;
  },

  async createExpenseBill(payload: any) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post('/finance/expenses', payload);
    return res.data?.data ?? null;
  },

  async payExpenseBill(billId: string, payload: { amount: number; mode: string; referenceNo: string }) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post(`/finance/expenses/${billId}/pay`, payload);
    return res.data?.data ?? null;
  },

  async fetchGrants() {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.get<{ success: boolean; data: IGrantOrDonation[] }>('/finance/grants');
    return res.data?.data ?? null;
  },

  async recordGrant(payload: {
    fundType: IGrantOrDonation['fundType'];
    donorName: string;
    purpose: string;
    isConditional: boolean;
    receivedAmount: number;
    mode?: string;
    receivedDate?: string;
  }) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post<{ success: boolean; data: IGrantOrDonation }>('/finance/grants', payload);
    return res.data?.data ?? null;
  },

  async utilizeGrant(grantId: string, amount: number, utilizationNote: string) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post<{ success: boolean; data: IGrantOrDonation }>(`/finance/grants/${grantId}/utilize`, {
      amount,
      utilizationNote,
    });
    return res.data?.data ?? null;
  },

  async fetchFixedAssets() {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.get<{ success: boolean; data: IFixedAssetItem[] }>('/finance/assets');
    return res.data?.data ?? null;
  },

  async registerFixedAsset(payload: any) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post<{ success: boolean; data: IFixedAssetItem }>('/finance/assets', payload);
    return res.data?.data ?? null;
  },

  async runDepreciation(periodKey: string) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post<{ success: boolean; data: { processedAssets: number; totalDepreciation: number } }>(
      '/finance/assets/depreciate',
      { periodKey }
    );
    return res.data?.data ?? null;
  },

  // --- Priority 5: Statutory Tax, Intelligence & Audit Pack ---

  async fetchStatutoryTaxSummary(fromDate?: string, toDate?: string) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.get<{ success: boolean; data: IStatutoryTaxSummary }>('/finance/statutory/tax-summary', {
      params: { fromDate, toDate },
    });
    return res.data?.data ?? null;
  },

  async fetchFinancialIntelligence() {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.get<{ success: boolean; data: IFinancialIntelligenceSummary }>('/finance/intelligence/summary');
    return res.data?.data ?? null;
  },

  async fetchAuditPack(fromDate?: string, toDate?: string) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.get<{ success: boolean; data: any }>('/finance/audit-pack/export', {
      params: { fromDate, toDate },
    });
    return res.data?.data ?? null;
  },

  // --- Priority 6: Inventory & Multi-Campus ---

  async fetchInventory() {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.get<{ success: boolean; data: { items: IInventoryItem[]; valuation: any } }>('/finance/inventory');
    return res.data?.data ?? null;
  },

  async upsertInventoryItem(payload: any) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post<{ success: boolean; data: IInventoryItem }>('/finance/inventory', payload);
    return res.data?.data ?? null;
  },

  async recordInventoryMovement(itemId: string, payload: { movementType: 'PURCHASE_IN' | 'ISSUE_OUT' | 'ADJUSTMENT'; quantity: number; unitCost?: number; notes: string }) {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.post<{ success: boolean; data: IInventoryItem }>(`/finance/inventory/${itemId}/movement`, payload);
    return res.data?.data ?? null;
  },

  async fetchMultiCampusSummary() {
    if (!hasRealBackendJwt()) return null;
    const res = await apiClient.get<{ success: boolean; data: any[] }>('/finance/intelligence/multi-campus');
    return res.data?.data ?? null;
  },
};
