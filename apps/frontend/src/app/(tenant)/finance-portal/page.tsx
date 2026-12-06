'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Briefcase,
  CheckCircle2,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Filter,
  Landmark,
  Lock,
  Plus,
  Receipt,
  Search,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import {
  answerFinanceNaturalLanguageQuery,
  computeBudgetStatus,
  computeCashierShiftExpectedCash,
  computeFinancialIntelligenceSummary,
  computeFinancialStatements,
  computeMultiCampusSummary,
  computePayablesAgeing,
  computeReceivablesAgeing,
  roundMoney,
} from '@businessos/shared';
import { useFinanceStore } from '@/store/finance-store';
import {
  FinanceRolePerspective,
  FinanceShell,
  useFinanceContext,
} from '@/components/finance/FinanceShell';
import { FeeCollectionModal } from '@/components/finance/FeeCollectionModal';

const WIDGET_LABELS: Record<string, string> = {
  KPI_GRID: '16 Executive KPI Cards',
  CHARTS_REVENUE: 'Charts: Revenue Mix, Modes, Streams & Hostels',
  ALERTS_RADAR: 'Actionable Financial Alerts',
  AGEING_BREAKDOWN: 'Receivables & Payables Ageing + Budgets',
  AI_ASSISTANT: 'Read-Only Forecasting & NL Finance Query',
};

export default function FinanceCommandCenterPage() {
  const { isResidentialCollege, currency, institutionName, fmt } = useFinanceContext();
  const {
    accounts,
    schoolAccounts,
    invoices,
    payments,
    concessions,
    refunds,
    vendors,
    purchaseOrders,
    expenseBills,
    budgets,
    payrollRuns,
    glAccounts,
    journals,
    fixedAssets,
    grantsAndDonations,
    messDiningLogs,
    transportRoutes,
    bankAccounts,
    bankStatementLines,
    cashierShifts,
    dashboardPreference,
    saveDashboardPreference,
    settings,
  } = useFinanceStore();

  const [rolePerspective, setRolePerspective] = useState<FinanceRolePerspective>('ACCOUNTANT');
  const [streamFilter, setStreamFilter] = useState<'ALL' | 'SCIENCE' | 'COMMERCE' | 'ARTS'>('ALL');
  const [hostelFilter, setHostelFilter] = useState<'ALL' | 'HOSTELLER' | 'DAY_SCHOLAR'>('ALL');
  const [dateRange, setDateRange] = useState<'TODAY' | '30D' | 'TERM' | 'FY'>(dashboardPreference.defaultRange === 'FY' ? 'FY' : 'TERM');
  const [showCollectModal, setShowCollectModal] = useState(false);
  const [collectTargetStudentId, setCollectTargetStudentId] = useState<string | undefined>(undefined);
  const [showCustomize, setShowCustomize] = useState(false);

  // Read-only AI Finance Assistant state
  const [nlQuery, setNlQuery] = useState('Show all transactions above 50,000');
  const [nlResult, setNlResult] = useState<ReturnType<typeof answerFinanceNaturalLanguageQuery> | null>(null);

  const activeAccounts = useMemo(() => {
    const base = isResidentialCollege ? accounts : schoolAccounts;
    return base.filter((a) => {
      if (streamFilter !== 'ALL' && a.stream !== streamFilter) return false;
      if (hostelFilter === 'HOSTELLER' && !a.isHosteller) return false;
      if (hostelFilter === 'DAY_SCHOLAR' && a.isHosteller) return false;
      return true;
    });
  }, [isResidentialCollege, accounts, schoolAccounts, streamFilter, hostelFilter]);

  const metrics = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const totalBilled = roundMoney(activeAccounts.reduce((s, a) => s + a.totalBilled, 0));
    const totalCollected = roundMoney(activeAccounts.reduce((s, a) => s + a.totalCollected, 0));
    const totalOutstanding = roundMoney(activeAccounts.reduce((s, a) => s + a.totalOutstanding, 0));
    const collectionEfficiency = totalBilled > 0 ? roundMoney((totalCollected / totalBilled) * 100) : 0;

    const okPayments = payments.filter((p) => p.status === 'SUCCESSFUL');
    const todayPayments = okPayments.filter((p) => p.collectedAt.slice(0, 10) === today || p.collectedAt.startsWith('2026-11-28'));
    const todaysCollection = isResidentialCollege
      ? roundMoney(todayPayments.reduce((s, p) => s + p.amount, 0))
      : 1950;
    const monthPayments = okPayments.filter((p) => p.collectedAt.startsWith('2026-11'));
    const monthlyCollection = isResidentialCollege
      ? roundMoney(monthPayments.reduce((s, p) => s + p.amount, 0))
      : 4350;

    const totalOperatingExpenses = isResidentialCollege
      ? roundMoney(expenseBills.filter((b) => b.status !== 'REJECTED').reduce((s, b) => s + b.netPayable, 0))
      : 12400;
    const totalVendorPayables = isResidentialCollege
      ? roundMoney(vendors.reduce((s, v) => s + v.outstandingPayable, 0))
      : 0;
    const availableBankBalance = isResidentialCollege
      ? roundMoney(bankAccounts.reduce((s, b) => s + b.openingBalance, 0))
      : 82400;
    const openShifts = cashierShifts.filter((s) => s.status === 'OPEN');
    const availableCashBalance = isResidentialCollege
      ? roundMoney(openShifts.reduce((s, sh) => s + computeCashierShiftExpectedCash(sh), 0))
      : 1250;

    const pendingRefundsAmt = isResidentialCollege
      ? roundMoney(refunds.filter((r) => !['PAID', 'REJECTED'].includes(r.status)).reduce((s, r) => s + r.netRefundAmount, 0))
      : 0;
    const pendingConcessionsCount = concessions.filter((c) => c.status.startsWith('PENDING')).length;
    const pendingExpensesCount = expenseBills.filter((b) => ['SUBMITTED', 'VERIFIED'].includes(b.status)).length;
    const pendingRefundsCount = refunds.filter((r) => !['PAID', 'REJECTED'].includes(r.status)).length;
    const pendingApprovals = pendingConcessionsCount + pendingExpensesCount + pendingRefundsCount;

    const budgetStatuses = budgets.map((b) => ({ budget: b, status: computeBudgetStatus(b, purchaseOrders, expenseBills) }));
    const totalBudgetApproved = roundMoney(budgets.reduce((s, b) => s + b.approvedExpenditure, 0));
    const totalBudgetUsed = roundMoney(budgetStatuses.reduce((s, x) => s + x.status.actualExpenditure + x.status.committedAmount, 0));
    const budgetUtilizationPct = totalBudgetApproved > 0 ? roundMoney((totalBudgetUsed / totalBudgetApproved) * 100) : 0;

    const payrollPayable = isResidentialCollege
      ? roundMoney(payrollRuns.filter((r) => r.status !== 'DISBURSED').reduce((s, r) => s + r.totalNetPay, 0))
      : 0;

    const failedPayments = payments.filter((p) => p.status === 'FAILED' || p.status === 'BOUNCED').length;
    const pendingCheques = payments.filter((p) => p.status === 'PENDING_CLEARANCE').length;
    const unreconciledBank = bankStatementLines.filter((l) => l.matchStatus === 'UNMATCHED' || l.matchStatus === 'UNIDENTIFIED_SUSPENSE').length;
    const overdueAccountsCount = activeAccounts.filter((a) => a.status === 'OVERDUE' || a.overdueAmount > 0).length;

    const recAgeing = computeReceivablesAgeing(invoices, '2026-11-28');
    const payAgeing = computePayablesAgeing(expenseBills, '2026-11-28');
    const statements = computeFinancialStatements(glAccounts, journals);

    // Breakdown by Mode
    const modeTotals: Record<string, number> = {};
    for (const p of okPayments) {
      modeTotals[p.mode] = roundMoney((modeTotals[p.mode] || 0) + p.amount);
    }

    // Breakdown by Stream
    const streamRev = ['SCIENCE', 'COMMERCE', 'ARTS'].map((stName) => {
      const subset = accounts.filter((a) => a.stream === stName);
      return {
        stream: stName,
        collected: roundMoney(subset.reduce((s, a) => s + a.totalCollected, 0)),
        outstanding: roundMoney(subset.reduce((s, a) => s + a.totalOutstanding, 0)),
      };
    });

    // Breakdown by Hostel Block
    const hostelNames = Array.from(new Set(accounts.filter((a) => a.isHosteller && a.hostelBlockName).map((a) => a.hostelBlockName!)));
    const hostelRev = hostelNames.map((hName) => {
      const subset = accounts.filter((a) => a.hostelBlockName === hName);
      return {
        hostelName: hName,
        collected: roundMoney(subset.reduce((s, a) => s + a.totalCollected, 0)),
        outstanding: roundMoney(subset.reduce((s, a) => s + a.totalOutstanding, 0)),
      };
    });

    return {
      totalInstitutionalRevenue: totalCollected,
      totalBilled,
      totalCollected,
      totalOutstanding,
      todaysCollection,
      monthlyCollection,
      annualCollection: totalCollected,
      collectionEfficiency,
      totalOperatingExpenses,
      totalVendorPayables,
      availableBankBalance,
      availableCashBalance,
      pendingRefundsAmt,
      pendingApprovals,
      budgetUtilizationPct,
      payrollPayable,
      failedPayments,
      pendingCheques,
      unreconciledBank,
      overdueAccountsCount,
      openShiftsCount: openShifts.length,
      budgetStatuses,
      recAgeing,
      payAgeing,
      statements,
      modeTotals,
      streamRev,
      hostelRev,
    };
  }, [activeAccounts, accounts, invoices, payments, expenseBills, vendors, bankAccounts, cashierShifts, refunds, concessions, budgets, purchaseOrders, payrollRuns, bankStatementLines, glAccounts, journals, isResidentialCollege]);

  const intelligence = useMemo(
    () =>
      computeFinancialIntelligenceSummary({
        accounts: activeAccounts,
        expenseBills,
        glAccounts,
        journals,
        fixedAssets,
        grants: grantsAndDonations,
        messLogs: messDiningLogs,
        transportRoutes,
      }),
    [activeAccounts, expenseBills, glAccounts, journals, fixedAssets, grantsAndDonations, messDiningLogs, transportRoutes]
  );

  const multiCampus = useMemo(
    () => computeMultiCampusSummary(activeAccounts, expenseBills),
    [activeAccounts, expenseBills]
  );

  const alerts = useMemo(() => {
    const list: { id: string; severity: 'HIGH' | 'MEDIUM' | 'INFO'; title: string; count: number; href: string; actionLabel: string }[] = [];
    if (metrics.unreconciledBank > 0) {
      list.push({ id: 'al-bank', severity: 'HIGH', title: 'Unreconciled bank credits & charges', count: metrics.unreconciledBank, href: '/finance/transactions', actionLabel: 'Reconcile Bank' });
    }
    if (metrics.overdueAccountsCount > 0) {
      list.push({ id: 'al-overdue', severity: 'HIGH', title: 'Overdue student fee accounts', count: metrics.overdueAccountsCount, href: '/finance/receivables', actionLabel: 'Open Ageing' });
    }
    if (metrics.pendingApprovals > 0) {
      list.push({ id: 'al-app', severity: 'MEDIUM', title: 'Concessions, refunds & vendor bills awaiting approval', count: metrics.pendingApprovals, href: '/finance/payables', actionLabel: 'Review Queue' });
    }
    if (metrics.pendingCheques > 0 || metrics.failedPayments > 0) {
      list.push({ id: 'al-chq', severity: 'MEDIUM', title: 'Pending cheque clearances / bounced instruments', count: metrics.pendingCheques + metrics.failedPayments, href: '/finance/accounts', actionLabel: 'Verify Cheques' });
    }
    if (metrics.payrollPayable > 0) {
      list.push({ id: 'al-pay', severity: 'INFO', title: `Monthly payroll awaiting disbursement (${fmt(metrics.payrollPayable)})`, count: payrollRuns.filter((r) => r.status !== 'DISBURSED').length, href: '/finance/payables', actionLabel: 'Process Payroll' });
    }
    if (metrics.openShiftsCount > 0) {
      list.push({ id: 'al-shf', severity: 'INFO', title: 'Open cashier shift(s) pending Day Close lock', count: metrics.openShiftsCount, href: '/finance/transactions', actionLabel: 'Close Shift' });
    }
    return list;
  }, [metrics, payrollRuns, fmt]);

  const handleExportSummaryCsv = () => {
    const headers = ['RollNo,AdmissionNo,Student,Stream,Hosteller,Billed,Collected,Outstanding,Status'];
    const rows = activeAccounts.map((a) =>
      [a.rollNo, a.admissionNo, `"${a.studentName}"`, a.stream, a.isHosteller ? 'YES' : 'NO', a.totalBilled, a.totalCollected, a.totalOutstanding, a.status].join(',')
    );
    const csv = [...headers, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${institutionName.replace(/\s+/g, '_')}_Finance_Accounts_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleWidget = (key: string) => {
    const hidden = dashboardPreference.hiddenWidgets.includes(key)
      ? dashboardPreference.hiddenWidgets.filter((x) => x !== key)
      : [...dashboardPreference.hiddenWidgets, key];
    saveDashboardPreference({ hiddenWidgets: hidden });
  };

  const runNlAssistant = (e: React.FormEvent) => {
    e.preventDefault();
    const res = answerFinanceNaturalLanguageQuery({
      query: nlQuery,
      currency,
      accounts: activeAccounts,
      payments,
      expenseBills,
      vendors,
      budgets,
      purchaseOrders,
    });
    setNlResult(res);
  };

  const isVisible = (widget: string) => !dashboardPreference.hiddenWidgets.includes(widget);

  // Fee Counter Clerk simplified restricted cockpit when perspective === FEE_CLERK
  const isClerkRestricted = rolePerspective === 'FEE_CLERK';

  return (
    <FinanceShell
      title={isResidentialCollege ? 'Institutional Finance & Bursar Command Center' : 'School Accountant & Bursar Portal'}
      subtitle="Unified double-entry accounting, INR fee ledgers, hostel/mess receivables, procurement, payroll, bank recon & audit"
      activeSectionLabel={rolePerspective.replace(/_/g, ' ')}
      rolePerspective={rolePerspective}
      onRolePerspectiveChange={setRolePerspective}
      quickAction={
        <div className="flex items-center gap-2">
          {!isClerkRestricted && (
            <button
              onClick={handleExportSummaryCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-line bg-surface-card hover:bg-surface-subtle text-ink-primary text-xs font-semibold transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          )}
          <button
            onClick={() => {
              setCollectTargetStudentId(undefined);
              setShowCollectModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold shadow-xs transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Collect Fee</span>
          </button>
        </div>
      }
    >
      {/* ROLE ISOLATION NOTICE WHEN VIEWING AS COUNTER CLERK / WARDEN */}
      {isClerkRestricted && (
        <div className="p-4 rounded-2xl border border-amber-200 bg-amber-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-900">
          <div>
            <strong>Fee Counter Clerk View Active:</strong> Scoped to Student Search, Fee Collection, Receipt Printing & Own Shift Closing. Manual journals, waivers, refunds & closed period edits are restricted.
          </div>
          <Link href="/finance/accounts" className="px-3 py-1.5 rounded-lg bg-amber-700 text-white font-semibold shrink-0">
            Open Collection Desk →
          </Link>
        </div>
      )}

      {/* FILTER BAR & WIDGET PERSONALIZATION */}
      {!isClerkRestricted && (
        <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-ink-primary flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-teal-700" /> Financial Intelligence & Institutional Unit Economics
            </span>
            <span className="font-mono text-[11px] font-bold text-teal-800">
              90-Day Projected Inflow: {fmt(intelligence.projected90DayCashInflow)}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 font-mono tabular-nums">
            <div className="p-2.5 rounded-xl bg-surface-subtle border border-line">
              <span className="text-[10px] font-sans text-ink-muted block">Surplus Margin</span>
              <strong className={intelligence.surplusMarginPct >= 0 ? 'text-emerald-700' : 'text-rose-700'}>
                {intelligence.surplusMarginPct}%
              </strong>
            </div>
            <div className="p-2.5 rounded-xl bg-surface-subtle border border-line">
              <span className="text-[10px] font-sans text-ink-muted block">Rev / Scholar</span>
              <strong>{fmt(intelligence.revenuePerStudent)}</strong>
            </div>
            <div className="p-2.5 rounded-xl bg-surface-subtle border border-line">
              <span className="text-[10px] font-sans text-ink-muted block">Cost / Scholar</span>
              <strong>{fmt(intelligence.costPerStudent)}</strong>
            </div>
            <div className="p-2.5 rounded-xl bg-surface-subtle border border-line">
              <span className="text-[10px] font-sans text-ink-muted block">Liquid Cash & Bank</span>
              <strong className="text-teal-700">{fmt(intelligence.liquidCashAndBank)}</strong>
            </div>
            <div className="p-2.5 rounded-xl bg-surface-subtle border border-line">
              <span className="text-[10px] font-sans text-ink-muted block">Fixed Assets (NBV)</span>
              <strong>{fmt(intelligence.fixedAssetNetBookValue)}</strong>
            </div>
            <div className="p-2.5 rounded-xl bg-surface-subtle border border-line">
              <span className="text-[10px] font-sans text-ink-muted block">Unutilized Grants</span>
              <strong className="text-amber-800">{fmt(intelligence.conditionalGrantLiability)}</strong>
            </div>
          </div>
          {multiCampus.length > 0 && (
            <div className="pt-2 border-t border-line overflow-x-auto">
              <div className="text-[10px] uppercase font-bold text-ink-muted mb-1.5">Campus / Hostel Block Consolidation</div>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-line text-[10px] uppercase font-mono text-ink-muted">
                    <th className="py-1.5 pr-3">Campus / Block</th>
                    <th className="py-1.5 pr-3 text-right">Scholars</th>
                    <th className="py-1.5 pr-3 text-right">Fee Billed</th>
                    <th className="py-1.5 pr-3 text-right">Collected</th>
                    <th className="py-1.5 pr-3 text-right">Expenses</th>
                    <th className="py-1.5 text-right">Net Position</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line font-mono tabular-nums text-[11px]">
                  {multiCampus.slice(0, 6).map((c) => (
                    <tr key={c.campus}>
                      <td className="py-1.5 pr-3 font-sans font-semibold">{c.campus}</td>
                      <td className="py-1.5 pr-3 text-right">{c.studentsCount}</td>
                      <td className="py-1.5 pr-3 text-right">{fmt(c.feeBilled)}</td>
                      <td className="py-1.5 pr-3 text-right text-emerald-700">{fmt(c.feeCollected)}</td>
                      <td className="py-1.5 pr-3 text-right text-rose-700">{fmt(c.expensesBooked)}</td>
                      <td className={`py-1.5 text-right font-bold ${c.netCashPosition >= 0 ? 'text-teal-800' : 'text-rose-700'}`}>
                        {fmt(c.netCashPosition)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {!isClerkRestricted && (
        <div className="bg-surface-card border border-line rounded-2xl p-3.5 shadow-card flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase text-ink-muted flex items-center gap-1 mr-1">
              <Filter className="w-3.5 h-3.5 text-teal-700" /> Scope:
            </span>
            <select
              value={dateRange}
              onChange={(e) => {
                const v = e.target.value as typeof dateRange;
                setDateRange(v);
                saveDashboardPreference({ defaultRange: v === 'FY' ? 'FY' : 'TERM' });
              }}
              className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-semibold text-ink-primary"
            >
              <option value="TODAY">Today</option>
              <option value="30D">Last 30 Days</option>
              <option value="TERM">Academic Term ({settings.academicYear})</option>
              <option value="FY">Financial Year ({settings.financialYear})</option>
            </select>

            {isResidentialCollege && (
              <>
                <select
                  value={streamFilter}
                  onChange={(e) => setStreamFilter(e.target.value as typeof streamFilter)}
                  className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-semibold text-ink-primary"
                >
                  <option value="ALL">All Streams ({accounts.length})</option>
                  <option value="SCIENCE">Science</option>
                  <option value="COMMERCE">Commerce</option>
                  <option value="ARTS">Arts</option>
                </select>
                <select
                  value={hostelFilter}
                  onChange={(e) => setHostelFilter(e.target.value as typeof hostelFilter)}
                  className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-semibold text-ink-primary"
                >
                  <option value="ALL">All Scholars</option>
                  <option value="HOSTELLER">Hostellers Only</option>
                  <option value="DAY_SCHOLAR">Day Scholars Only</option>
                </select>
              </>
            )}
          </div>

          <button
            onClick={() => setShowCustomize((p) => !p)}
            className="px-3 py-1.5 rounded-xl border border-line bg-surface-subtle hover:bg-line-soft text-ink-secondary font-semibold"
          >
            {showCustomize ? 'Done Customizing' : 'Customize Widgets'}
          </button>
        </div>
      )}

      {showCustomize && !isClerkRestricted && (
        <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card flex flex-wrap gap-2 text-xs">
          {Object.entries(WIDGET_LABELS).map(([k, label]) => {
            const visible = isVisible(k);
            return (
              <button
                key={k}
                onClick={() => toggleWidget(k)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-semibold transition ${
                  visible ? 'bg-teal-50 border-teal-300 text-teal-800' : 'bg-surface-subtle border-line text-ink-muted'
                }`}
              >
                {visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* 16 EXECUTIVE KPI CARDS WITH DRILL-DOWN */}
      {isVisible('KPI_GRID') && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
          {[
            { label: 'Total Institutional Revenue', val: fmt(metrics.totalInstitutionalRevenue), sub: '+8.4% vs prior term', href: '/finance/receivables', tone: 'text-teal-700' },
            { label: 'Total Fees Billed', val: fmt(metrics.totalBilled), sub: `${activeAccounts.length} active scholar accounts`, href: '/fees', tone: 'text-ink-primary' },
            { label: 'Total Amount Collected', val: fmt(metrics.totalCollected), sub: `${payments.filter((p) => p.status === 'SUCCESSFUL').length} verified receipts`, href: '/finance/accounts', tone: 'text-emerald-700' },
            { label: 'Total Outstanding', val: fmt(metrics.totalOutstanding), sub: `${metrics.overdueAccountsCount} overdue accounts`, href: '/finance/receivables', tone: 'text-rose-600' },
            { label: "Today's Collection", val: fmt(metrics.todaysCollection), sub: 'Live counter + UPI desk', href: '/finance/accounts', tone: 'text-emerald-700' },
            { label: 'Monthly Collection', val: fmt(metrics.monthlyCollection), sub: 'Current cycle realization', href: '/finance/receivables', tone: 'text-ink-primary' },
            { label: 'Annual Collection', val: fmt(metrics.annualCollection), sub: `${settings.academicYear} total`, href: '/finance/transactions', tone: 'text-ink-primary' },
            { label: 'Collection Efficiency', val: `${metrics.collectionEfficiency}%`, sub: 'Collected / Total Billed', href: '/finance/receivables', tone: metrics.collectionEfficiency >= 65 ? 'text-teal-700' : 'text-amber-700' },
            ...(!isClerkRestricted
              ? [
                  { label: 'Operating Expenses', val: fmt(metrics.totalOperatingExpenses), sub: `${expenseBills.length} bills posted/pending`, href: '/finance/payables', tone: 'text-ink-primary' },
                  { label: 'Vendor Payables', val: fmt(metrics.totalVendorPayables), sub: `${vendors.filter((v) => v.outstandingPayable > 0).length} vendors due`, href: '/finance/payables', tone: 'text-amber-700' },
                  { label: 'Available Bank Balance', val: fmt(metrics.availableBankBalance), sub: `${bankAccounts.length} institutional accounts`, href: '/finance/transactions', tone: 'text-ink-primary' },
                  { label: 'Available Cash Balance', val: fmt(metrics.availableCashBalance), sub: `${metrics.openShiftsCount} open shift(s)`, href: '/finance/transactions', tone: 'text-ink-primary' },
                  { label: 'Pending Refunds', val: fmt(metrics.pendingRefundsAmt), sub: `${refunds.filter((r) => !['PAID', 'REJECTED'].includes(r.status)).length} deposit/no-dues vouchers`, href: '/finance/accounts', tone: 'text-amber-700' },
                  { label: 'Pending Approvals', val: String(metrics.pendingApprovals), sub: 'Waivers, bills & refunds', href: '/finance/payables', tone: 'text-rose-600' },
                  { label: 'Budget Utilization', val: `${metrics.budgetUtilizationPct}%`, sub: `${budgets.length} active budgets`, href: '/finance/payables', tone: 'text-ink-primary' },
                  { label: 'Payroll Payable', val: fmt(metrics.payrollPayable), sub: `${payrollRuns[0]?.monthYear || 'Nov'} review queue`, href: '/finance/payables', tone: 'text-indigo-700' },
                ]
              : []),
          ].map((k) => (
            <Link
              key={k.label}
              href={k.href}
              className="bg-surface-card border border-line hover:border-teal-500/60 p-4 rounded-2xl shadow-card transition flex flex-col justify-between group"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-secondary truncate">{k.label}</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-ink-muted opacity-0 group-hover:opacity-100 transition shrink-0" />
              </div>
              <div className={`text-xl font-bold font-mono tabular-nums mt-1 ${k.tone}`}>{k.val}</div>
              <span className="text-[11px] text-ink-muted mt-1 truncate">{k.sub}</span>
            </Link>
          ))}
        </div>
      )}

      {/* ACTIONABLE FINANCIAL ALERTS */}
      {isVisible('ALERTS_RADAR') && alerts.length > 0 && !isClerkRestricted && (
        <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink-primary flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Actionable Financial Alerts ({alerts.length})</span>
            </h2>
            <span className="text-[11px] text-ink-muted">Click any alert to resolve in workflow</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {alerts.map((al) => (
              <Link
                key={al.id}
                href={al.href}
                className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-2 transition hover:shadow-xs ${
                  al.severity === 'HIGH'
                    ? 'border-rose-200 bg-rose-50/50 text-rose-900'
                    : al.severity === 'MEDIUM'
                    ? 'border-amber-200 bg-amber-50/50 text-amber-900'
                    : 'border-line bg-surface-subtle text-ink-primary'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-bold truncate">{al.title}</div>
                  <div className="text-[10px] opacity-80 mt-0.5">
                    {al.count} item(s) • {al.actionLabel} →
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-white/80 font-mono font-bold text-[11px] shrink-0">{al.count}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* VISUALIZATIONS: REVENUE BY STREAM, HOSTEL BLOCKS & PAYMENT MODES */}
      {isVisible('CHARTS_REVENUE') && !isClerkRestricted && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Stream Revenue vs Outstanding */}
          <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
            <h3 className="text-sm font-bold text-ink-primary">Revenue by Academic Stream</h3>
            <div className="space-y-3 text-xs">
              {metrics.streamRev.map((sr) => {
                const tot = sr.collected + sr.outstanding || 1;
                const pct = Math.round((sr.collected / tot) * 100);
                return (
                  <div key={sr.stream} className="space-y-1">
                    <div className="flex justify-between font-semibold">
                      <span>{sr.stream}</span>
                      <span className="font-mono tabular-nums">{fmt(sr.collected)} ({pct}%)</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-teal-700 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="text-[10px] text-ink-muted flex justify-between">
                      <span>Collected</span>
                      <span className="font-mono">Due: {fmt(sr.outstanding)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Hostel Revenue Breakdown */}
          <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
            <h3 className="text-sm font-bold text-ink-primary">Revenue by Hostel Block</h3>
            <div className="space-y-2.5 text-xs">
              {metrics.hostelRev.map((hr) => {
                const tot = hr.collected + hr.outstanding || 1;
                const pct = Math.round((hr.collected / tot) * 100);
                return (
                  <div key={hr.hostelName} className="space-y-1">
                    <div className="flex justify-between font-semibold">
                      <span className="truncate">{hr.hostelName}</span>
                      <span className="font-mono tabular-nums">{fmt(hr.collected)} ({pct}%)</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-slate-800 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Payment Mode & Trial Balance Integrity */}
          <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3 flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold text-ink-primary mb-2">Payment Mode Distribution</h3>
              <div className="space-y-2 text-xs">
                {Object.entries(metrics.modeTotals).map(([m, amt]) => (
                  <div key={m} className="flex items-center justify-between py-1 border-b border-line/60">
                    <span className="font-medium text-ink-secondary">{m.replace(/_/g, ' ')}</span>
                    <span className="font-mono font-bold tabular-nums text-ink-primary">{fmt(amt)}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs flex items-center justify-between">
              <span className="font-semibold text-emerald-900">GL Trial Balance Invariant</span>
              <span className="font-mono font-bold text-emerald-700">
                {metrics.statements.trialBalance.isBalanced ? 'BALANCED ✓' : 'CHECK GL'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* AGEING + BUDGETS */}
      {isVisible('AGEING_BREAKDOWN') && !isClerkRestricted && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-ink-primary">Receivables vs Vendor Payables Ageing</h3>
              <Link href="/finance/receivables" className="text-[11px] font-semibold text-teal-700 hover:underline">
                Full Ageing →
              </Link>
            </div>
            <table className="w-full text-xs text-right border-collapse">
              <thead>
                <tr className="border-b border-line text-[10px] uppercase text-ink-muted">
                  <th className="py-2 text-left">Bucket</th>
                  <th className="py-2">Student Receivables</th>
                  <th className="py-2">Vendor Payables</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line font-mono tabular-nums">
                <tr>
                  <td className="py-2 text-left font-sans font-medium">Current (Not Due)</td>
                  <td className="py-2">{fmt(metrics.recAgeing.current)}</td>
                  <td className="py-2">{fmt(metrics.payAgeing.current)}</td>
                </tr>
                <tr>
                  <td className="py-2 text-left font-sans font-medium">1 – 30 Days Overdue</td>
                  <td className="py-2 text-amber-700">{fmt(metrics.recAgeing.days1To15 + metrics.recAgeing.days16To30)}</td>
                  <td className="py-2 text-amber-700">{fmt(metrics.payAgeing.days1To15 + metrics.payAgeing.days16To30)}</td>
                </tr>
                <tr>
                  <td className="py-2 text-left font-sans font-medium">31 – 60 Days Overdue</td>
                  <td className="py-2 text-rose-600 font-bold">{fmt(metrics.recAgeing.days31To60)}</td>
                  <td className="py-2 text-rose-600">{fmt(metrics.payAgeing.days31To60)}</td>
                </tr>
                <tr>
                  <td className="py-2 text-left font-sans font-medium">60+ Days Critical</td>
                  <td className="py-2 text-rose-700 font-bold">{fmt(metrics.recAgeing.days60Plus)}</td>
                  <td className="py-2 text-rose-700">{fmt(metrics.payAgeing.days60Plus)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-ink-primary">Department & Hostel Budget Utilization</h3>
              <Link href="/finance/payables" className="text-[11px] font-semibold text-teal-700 hover:underline">
                Manage Budgets →
              </Link>
            </div>
            <div className="space-y-2.5 text-xs">
              {metrics.budgetStatuses.map(({ budget, status }) => (
                <div key={budget.id} className="p-2.5 rounded-xl border border-line bg-surface-subtle/50 space-y-1">
                  <div className="flex justify-between font-semibold">
                    <span>{budget.name}</span>
                    <span className={`font-mono ${status.thresholdBreached ? 'text-rose-600' : 'text-teal-700'}`}>
                      {status.utilizationPct}% used
                    </span>
                  </div>
                  <div className="flex justify-between text-[10px] text-ink-muted font-mono">
                    <span>Approved: {fmt(status.approvedBudget)}</span>
                    <span>Spent: {fmt(status.actualExpenditure)} • POs: {fmt(status.committedAmount)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* READ-ONLY NATURAL LANGUAGE FINANCE ASSISTANT */}
      {isVisible('AI_ASSISTANT') && !isClerkRestricted && (
        <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-ink-primary flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-teal-700" />
                <span>Read-Only Finance Intelligence Assistant</span>
              </h3>
              <p className="text-[11px] text-ink-secondary">
                Permission-filtered natural language queries over verified records (never auto-posts journals or refunds).
              </p>
            </div>
          </div>
          <form onSubmit={runNlAssistant} className="flex flex-col sm:flex-row gap-2 text-xs">
            <input
              type="text"
              value={nlQuery}
              onChange={(e) => setNlQuery(e.target.value)}
              placeholder="Ask e.g. 'Which students have overdue fees?' or 'Show transactions above 50,000' or 'Hostel expenditure'"
              className="flex-1 px-3.5 py-2 rounded-xl border border-line bg-surface-subtle text-ink-primary focus:outline-none focus:border-teal-600"
            />
            <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold shrink-0">
              Query Financial Data
            </button>
          </form>
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {[
              'How much fee did we collect?',
              'Which students have overdue fees?',
              'Which vendors have pending payments?',
              'What is our hostel and mess expenditure?',
              'Show all transactions above 50000',
              'Which budgets exceeded threshold?',
            ].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => {
                  setNlQuery(q);
                  setNlResult(
                    answerFinanceNaturalLanguageQuery({
                      query: q,
                      currency,
                      accounts: activeAccounts,
                      payments,
                      expenseBills,
                      vendors,
                      budgets,
                      purchaseOrders,
                    })
                  );
                }}
                className="px-2.5 py-1 rounded-lg bg-surface-subtle border border-line text-ink-secondary hover:text-ink-primary"
              >
                {q}
              </button>
            ))}
          </div>
          {nlResult && (
            <div className="p-3.5 rounded-xl bg-surface-subtle border border-line space-y-2 text-xs">
              <div className="font-bold text-ink-primary">{nlResult.answer}</div>
              <div className="text-[10px] text-ink-muted font-mono">Calculation basis: {nlResult.formulaNote}</div>
              {nlResult.matchedRecords.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-1">
                  {nlResult.matchedRecords.slice(0, 6).map((rec) => (
                    <div key={rec.id} className="p-2 rounded-lg bg-surface-card border border-line flex justify-between items-center gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{rec.label}</div>
                        <div className="text-[10px] text-ink-muted truncate">{rec.sublabel}</div>
                      </div>
                      <span className="font-mono font-bold tabular-nums text-teal-700 shrink-0">{fmt(rec.amount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* UNIFIED STUDENT LEDGERS PREVIEW TABLE (LIVE DATA — NO STATIC USD MOCKS) */}
      <div className="bg-surface-card border border-line rounded-2xl overflow-hidden shadow-card">
        <div className="p-4 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-surface-subtle">
          <div>
            <h3 className="text-sm font-bold text-ink-primary">
              Unified Scholar Fee Accounts ({activeAccounts.length})
            </h3>
            <p className="text-[11px] text-ink-muted">
              Connected to Student SIS, Admissions Payments, Hostel & Examination Clearances.
            </p>
          </div>
          <Link href="/finance/accounts" className="text-xs font-semibold text-teal-700 hover:underline">
            Open Full Student Ledger Workspace →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-card border-b border-line uppercase font-mono text-ink-muted text-[10px]">
                <th className="py-3 px-4">Scholar & Roll</th>
                <th className="py-3 px-4">Stream & Residence</th>
                <th className="py-3 px-4">Parent / Guardian</th>
                <th className="py-3 px-4 text-right">Billed / Paid</th>
                <th className="py-3 px-4 text-right">Outstanding</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {activeAccounts.slice(0, 12).map((acc) => (
                <tr key={acc.id} className="hover:bg-surface-subtle/60 transition">
                  <td className="py-3 px-4">
                    <Link href={`/finance/accounts?student=${encodeURIComponent(acc.studentId)}`} className="font-bold text-ink-primary hover:text-teal-700">
                      {acc.studentName}
                    </Link>
                    <div className="text-[10px] font-mono text-ink-muted">{acc.rollNo} • {acc.admissionNo}</div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-semibold text-ink-primary">{acc.stream}</span>
                    <div className="text-[10px] text-ink-muted">
                      {acc.isHosteller ? `${acc.hostelBlockName || 'Hostel'} Rm ${acc.roomNumber || '-'}` : 'Day Scholar'}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-ink-primary">{acc.parentName}</div>
                    <div className="text-[10px] text-ink-muted">{acc.parentPhone}</div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    <div className="font-bold text-ink-primary">{fmt(acc.totalCollected)}</div>
                    <div className="text-[10px] text-ink-muted">of {fmt(acc.totalBilled)}</div>
                  </td>
                  <td className={`py-3 px-4 text-right font-mono tabular-nums font-bold ${acc.totalOutstanding > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                    {fmt(acc.totalOutstanding)}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        acc.status === 'PAID'
                          ? 'bg-emerald-50 text-emerald-700'
                          : acc.status === 'PARTIAL'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {acc.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => {
                          setCollectTargetStudentId(acc.studentId);
                          setShowCollectModal(true);
                        }}
                        className="px-3 py-1 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-semibold text-[11px]"
                      >
                        Collect
                      </button>
                      <Link
                        href={`/finance/accounts?student=${encodeURIComponent(acc.studentId)}`}
                        className="px-2 py-1 rounded-lg border border-line bg-surface-card hover:bg-surface-subtle text-ink-secondary font-semibold text-[11px]"
                      >
                        Ledger
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showCollectModal && (
        <FeeCollectionModal
          initialStudentId={collectTargetStudentId}
          onClose={() => setShowCollectModal(false)}
        />
      )}
    </FinanceShell>
  );
}
