'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarRange,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FolderTree,
  Landmark,
  Lock,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import {
  buildAccountLedgerRegister,
  computeCashierShiftExpectedCash,
  computeFinancialStatements,
  computeStatutoryTaxSummary,
  GLAccountType,
  PeriodStatus,
  VoucherType,
} from '@businessos/shared';
import { financeApi } from '@/lib/finance-api';
import { useFinanceStore } from '@/store/finance-store';
import { FinanceShell, useFinanceContext } from '@/components/finance/FinanceShell';

type Tab = 'ledger' | 'books' | 'coa' | 'statements' | 'fiscal' | 'bankrecon' | 'shifts' | 'tally' | 'reports' | 'settings';

export default function InstitutionalAccountingAndTreasuryPage() {
  const { fmt, actorName } = useFinanceContext();
  const {
    settings,
    glAccounts,
    financialYears,
    accountingPeriods,
    journals,
    bankAccounts,
    bankStatementLines,
    cashierShifts,
    tallyExports,
    auditLogs,
    customReports,
    accounts,
    invoices,
    expenseBills,
    upsertGLAccount,
    toggleGLAccountStatus,
    createFinancialYear,
    updateAccountingPeriodStatus,
    hydrateAccountingFromBackend,
    postManualJournal,
    reverseJournalEntry,
    importBankStatementLines,
    runBankAutoMatch,
    manualMatchBankLine,
    openCashierShift,
    closeCashierShift,
    unlockDayCloseDate,
    lockFiscalPeriod,
    exportTallyXmlAndRecord,
    updateSettings,
    updateMakerCheckerRule,
    addCustomReportTemplate,
  } = useFinanceStore();

  const [activeTab, setActiveTab] = useState<Tab>('ledger');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [backendSynced, setBackendSynced] = useState(false);
  const flash = (ok: boolean, text: string) => {
    setMsg({ ok, text });
    setTimeout(() => setMsg(null), 4500);
  };

  useEffect(() => {
    let cancelled = false;
    if (!financeApi.isConnected()) return;
    (async () => {
      try {
        const [apiCoa, apiJournals, apiFy] = await Promise.all([
          financeApi.fetchGLAccounts(),
          financeApi.fetchJournals(),
          financeApi.fetchFinancialYears(),
        ]);
        if (cancelled) return;
        if (apiCoa || apiJournals || apiFy) {
          hydrateAccountingFromBackend({
            glAccounts: apiCoa || undefined,
            journals: apiJournals || undefined,
            financialYears: apiFy?.financialYears || undefined,
            accountingPeriods: apiFy?.periods || undefined,
          });
          setBackendSynced(true);
        }
      } catch {
        // Fallback gracefully to offline workspace ledger
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrateAccountingFromBackend]);

  // Manual Journal State
  const [jvType, setJvType] = useState<VoucherType>('JOURNAL');
  const [jvDate, setJvDate] = useState(new Date().toISOString().slice(0, 10));
  const [jvNarration, setJvNarration] = useState('');
  const [jvDrAcctId, setJvDrAcctId] = useState(glAccounts[2]?.id || 'gl-bank');
  const [jvCrAcctId, setJvCrAcctId] = useState(glAccounts[0]?.id || 'gl-cash');
  const [jvAmount, setJvAmount] = useState('5000');
  const [voucherFilter, setVoucherFilter] = useState<string>('ALL');
  const [reversingId, setReversingId] = useState<string | null>(null);
  const [reversalReason, setReversalReason] = useState('');

  // Cash Book / Bank Book / Account Register State
  const [registerCode, setRegisterCode] = useState('1001');
  const [regFromDate, setRegFromDate] = useState('');
  const [regToDate, setRegToDate] = useState('');

  // Chart of Accounts Form State
  const [coaTypeFilter, setCoaTypeFilter] = useState<'ALL' | GLAccountType>('ALL');
  const [coaCode, setCoaCode] = useState('');
  const [coaName, setCoaName] = useState('');
  const [coaType, setCoaType] = useState<GLAccountType>('EXPENSE');
  const [coaGroup, setCoaGroup] = useState('Administrative Expenses');
  const [coaOpening, setCoaOpening] = useState('0');
  const [coaDesc, setCoaDesc] = useState('');

  // Financial Year Form State
  const [newFyStartYear, setNewFyStartYear] = useState('2027');

  // Bank Recon CSV Import
  const [selectedBankId, setSelectedBankId] = useState(bankAccounts[0]?.id || 'bnk-hdfc');
  const [importNarration, setImportNarration] = useState('NEFT PARENT FEE 2026-SCI');
  const [importUtr, setImportUtr] = useState('UTR-994011');
  const [importCredit, setImportCredit] = useState('25000');

  // Cashier Shift Close
  const [actualCashStr, setActualCashStr] = useState('');
  const [varianceNote, setVarianceNote] = useState('');
  const [lockDayOnClose, setLockDayOnClose] = useState(true);
  const [unlockReason, setUnlockReason] = useState('');

  // Tally Export State
  const [tallyFrom, setTallyFrom] = useState('2026-04-01');
  const [tallyTo, setTallyTo] = useState('2026-12-31');
  const [lastXmlPreview, setLastXmlPreview] = useState('');

  // Report Builder
  const [rptName, setRptName] = useState('');
  const [rptSource, setRptSource] = useState<'FEES' | 'EXPENSES' | 'PAYROLL' | 'GL_JOURNALS' | 'VENDORS'>('FEES');

  const statements = useMemo(() => computeFinancialStatements(glAccounts, journals), [glAccounts, journals]);

  const statutoryTax = useMemo(
    () => computeStatutoryTaxSummary({ invoices, expenseBills, fromDate: tallyFrom, toDate: tallyTo }),
    [invoices, expenseBills, tallyFrom, tallyTo]
  );

  const registerAccount = useMemo(() => {
    return (
      glAccounts.find((a) => a.code === registerCode || a.id === registerCode) ||
      glAccounts[0]
    );
  }, [glAccounts, registerCode]);

  const accountRegister = useMemo(() => {
    if (!registerAccount) return null;
    return buildAccountLedgerRegister({
      account: registerAccount,
      journals,
      fromDate: regFromDate || undefined,
      toDate: regToDate || undefined,
    });
  }, [registerAccount, journals, regFromDate, regToDate]);

  const filteredJournals = useMemo(() => {
    if (voucherFilter === 'ALL') return journals;
    return journals.filter((j) => j.voucherType === voucherFilter);
  }, [journals, voucherFilter]);

  const filteredCoa = useMemo(() => {
    return glAccounts
      .filter((a) => coaTypeFilter === 'ALL' || a.type === coaTypeFilter)
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [glAccounts, coaTypeFilter]);

  const handleDownloadTallyXml = () => {
    const res = exportTallyXmlAndRecord(tallyFrom, tallyTo, actorName);
    setLastXmlPreview(res.xml.slice(0, 1600));
    const blob = new Blob([res.xml], { type: 'application/xml;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = res.fileName;
    a.click();
    URL.revokeObjectURL(url);
    flash(true, `Exported ${res.voucherCount} balanced vouchers to Tally Prime XML (${res.fileName}).`);
  };

  return (
    <FinanceShell
      title="Institutional Accounting, Treasury, Bank Recon, Shifts & Reports"
      subtitle="Double-entry general ledger, Chart of Accounts, Trial Balance, Balance Sheet, Bank UTR matching, Cashier Day-Close & Tally Prime XML"
      activeSectionLabel="ACCOUNTING & TREASURY"
    >
      {msg && (
        <div className={`p-3 rounded-xl border text-xs font-semibold ${msg.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'}`}>
          {msg.text}
        </div>
      )}

      {/* SUB-NAVIGATION */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto bg-surface-card p-1.5 rounded-2xl border border-line shadow-card text-xs">
          {[
            { id: 'ledger' as const, label: `General Ledger (${journals.length})` },
            { id: 'books' as const, label: 'Cash & Bank Books' },
            { id: 'coa' as const, label: `Chart of Accounts (${glAccounts.length})` },
            { id: 'statements' as const, label: 'Financial Statements' },
            { id: 'fiscal' as const, label: `FY & Period Locks (${accountingPeriods.filter((p) => p.status !== 'OPEN').length})` },
            { id: 'bankrecon' as const, label: `Bank Recon (${bankStatementLines.length})` },
            { id: 'shifts' as const, label: `Cashier Shifts (${cashierShifts.length})` },
            { id: 'tally' as const, label: 'Tally XML & Audit' },
            { id: 'reports' as const, label: 'Reports' },
            { id: 'settings' as const, label: 'Settings' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-2 rounded-xl font-semibold whitespace-nowrap transition ${
                activeTab === t.id ? 'bg-teal-700 text-white' : 'text-ink-secondary hover:bg-surface-subtle'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${backendSynced ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600 border border-line'}`}>
          {backendSynced ? 'Live Backend GL Synced' : 'Workspace Ledger Mode'}
        </span>
      </div>

      {/* TAB 1: DOUBLE-ENTRY GENERAL LEDGER & VOUCHERS */}
      {activeTab === 'ledger' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          <div className="lg:col-span-2 bg-surface-card border border-line rounded-2xl overflow-hidden shadow-card">
            <div className="p-4 border-b border-line bg-surface-subtle flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-bold text-ink-primary">Immutable Double-Entry Journal Register</span>
                <select
                  value={voucherFilter}
                  onChange={(e) => setVoucherFilter(e.target.value)}
                  className="px-2 py-1 rounded-lg border border-line bg-white text-[11px] font-semibold"
                >
                  <option value="ALL">All Vouchers</option>
                  <option value="RECEIPT">Receipt</option>
                  <option value="PAYMENT">Payment</option>
                  <option value="CONTRA">Contra</option>
                  <option value="JOURNAL">Journal</option>
                  <option value="DEBIT_NOTE">Debit Note</option>
                  <option value="CREDIT_NOTE">Credit Note</option>
                  <option value="PURCHASE">Purchase</option>
                </select>
              </div>
              <span className="font-mono text-[11px] font-bold text-emerald-700">
                SUM(Dr) {fmt(statements.trialBalance.totalDebit)} = SUM(Cr) {fmt(statements.trialBalance.totalCredit)}
              </span>
            </div>
            <div className="divide-y divide-line max-h-[540px] overflow-y-auto">
              {filteredJournals.slice(0, 60).map((j) => (
                <div key={j.id} className="p-4 space-y-2 hover:bg-surface-subtle/30">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-teal-800 mr-2">{j.voucherNo}</span>
                      <span className="px-2 py-0.5 rounded bg-surface-subtle border border-line text-[10px] font-bold mr-2">{j.voucherType}</span>
                      <span className="font-semibold text-ink-primary">{j.narration}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-ink-muted">{j.entryDate}</span>
                      {!j.reversedByEntryId && !j.reversalOfEntryId && (
                        <button
                          onClick={() => {
                            setReversingId(j.id);
                            setReversalReason('');
                          }}
                          className="px-2 py-0.5 rounded border border-rose-200 text-rose-700 text-[10px] font-semibold"
                        >
                          Reverse
                        </button>
                      )}
                      {j.reversedByEntryId && (
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold">REVERSED</span>
                      )}
                    </div>
                  </div>
                  {reversingId === j.id && (
                    <div className="flex items-center gap-2 bg-rose-50/70 border border-rose-200 rounded-xl p-2">
                      <input
                        type="text"
                        value={reversalReason}
                        onChange={(e) => setReversalReason(e.target.value)}
                        placeholder="Mandatory audit reason for reversal..."
                        className="flex-1 px-2.5 py-1 rounded-lg border border-rose-200 bg-white text-xs"
                      />
                      <button
                        onClick={async () => {
                          if (reversalReason.trim().length < 3) {
                            flash(false, 'Enter at least 3 characters for reversal audit reason.');
                            return;
                          }
                          if (financeApi.isConnected()) {
                            try {
                              await financeApi.reverseJournalEntry(j.id, reversalReason.trim());
                              const fresh = await financeApi.fetchJournals();
                              if (fresh) hydrateAccountingFromBackend({ journals: fresh });
                              flash(true, `Posted server reversal for ${j.voucherNo}.`);
                              setReversingId(null);
                              return;
                            } catch (err: any) {
                              flash(false, err?.response?.data?.message || 'Backend reversal failed');
                              return;
                            }
                          }
                          const res = reverseJournalEntry(j.id, reversalReason.trim(), actorName);
                          flash(res.ok, res.ok ? `Posted immutable offsetting reversal for ${j.voucherNo}.` : res.error || '');
                          if (res.ok) setReversingId(null);
                        }}
                        className="px-3 py-1 rounded-lg bg-rose-700 text-white font-semibold text-[11px]"
                      >
                        Confirm Reversal
                      </button>
                      <button onClick={() => setReversingId(null)} className="px-2 py-1 text-[11px] text-ink-muted">
                        Cancel
                      </button>
                    </div>
                  )}
                  <div className="bg-surface-subtle rounded-xl p-2.5 space-y-1 font-mono text-[11px]">
                    {j.lines.map((l, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span>{l.glAccountCode} — {l.glAccountName} {l.costCenter ? `[${l.costCenter}]` : ''}</span>
                        <span>
                          {l.debit > 0 ? <strong className="text-ink-primary">Dr {fmt(l.debit)}</strong> : <strong className="text-teal-700">Cr {fmt(l.credit)}</strong>}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const drAcct = glAccounts.find((a) => a.id === jvDrAcctId)!;
              const crAcct = glAccounts.find((a) => a.id === jvCrAcctId)!;
              if (!drAcct || !crAcct || drAcct.id === crAcct.id) {
                flash(false, 'Debit and Credit accounts must be valid and different.');
                return;
              }
              const amt = Number(jvAmount) || 0;
              const lines = [
                { glAccountId: drAcct.id, glAccountCode: drAcct.code, glAccountName: drAcct.name, debit: amt, credit: 0 },
                { glAccountId: crAcct.id, glAccountCode: crAcct.code, glAccountName: crAcct.name, debit: 0, credit: amt },
              ];
              const narration = jvNarration.trim() || `${jvType} transfer`;

              if (financeApi.isConnected()) {
                try {
                  const created = await financeApi.postManualJournal({
                    voucherType: jvType,
                    entryDate: jvDate,
                    narration,
                    lines,
                  });
                  const fresh = await financeApi.fetchJournals();
                  if (fresh) hydrateAccountingFromBackend({ journals: fresh });
                  setJvNarration('');
                  flash(true, `Posted balanced voucher ${created?.voucherNo || ''} to backend GL.`);
                  return;
                } catch (err: any) {
                  flash(false, err?.response?.data?.message || 'Failed to post voucher to backend');
                  return;
                }
              }

              const res = postManualJournal({
                voucherType: jvType,
                entryDate: jvDate,
                narration,
                lines,
                postedBy: actorName,
              });
              if (!res.ok) flash(false, res.error || 'Error');
              else {
                setJvNarration('');
                flash(true, `Posted balanced voucher ${res.voucherNo}.`);
              }
            }}
            className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3 h-fit"
          >
            <h4 className="text-sm font-bold text-ink-primary">Post Accounting Voucher</h4>
            <div className="grid grid-cols-2 gap-2">
              <select value={jvType} onChange={(e) => setJvType(e.target.value as VoucherType)} className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-semibold">
                <option value="JOURNAL">Journal Voucher</option>
                <option value="CONTRA">Contra (Cash/Bank)</option>
                <option value="PAYMENT">Payment Voucher</option>
                <option value="RECEIPT">Receipt Voucher</option>
                <option value="DEBIT_NOTE">Debit Note</option>
                <option value="CREDIT_NOTE">Credit Note</option>
              </select>
              <input type="date" value={jvDate} onChange={(e) => setJvDate(e.target.value)} className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            </div>
            <div>
              <label className="text-[10px] uppercase font-bold text-ink-muted block mb-1">Debit Account (Dr)</label>
              <select value={jvDrAcctId} onChange={(e) => setJvDrAcctId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle">
                {glAccounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.code} — {a.name} ({a.type})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] uppercase font-bold text-ink-muted block mb-1">Credit Account (Cr)</label>
              <select value={jvCrAcctId} onChange={(e) => setJvCrAcctId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle">
                {glAccounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.code} — {a.name} ({a.type})</option>
                ))}
              </select>
            </div>
            <input type="number" min={1} required value={jvAmount} onChange={(e) => setJvAmount(e.target.value)} placeholder="Amount" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono font-bold" />
            <textarea required value={jvNarration} onChange={(e) => setJvNarration(e.target.value)} rows={2} placeholder="Voucher narration..." className="w-full p-2.5 rounded-xl border border-line bg-surface-subtle" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-teal-700 text-white font-semibold">
              Post Balanced Voucher
            </button>
          </form>
        </div>
      )}

      {/* TAB 1B: CASH BOOK, BANK BOOK & GENERAL LEDGER REGISTER */}
      {activeTab === 'books' && accountRegister && (
        <div className="space-y-4 text-xs">
          <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-ink-primary inline-flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-teal-700" /> Book / Register:
              </span>
              {[
                { label: 'Cash Book (1001)', code: '1001' },
                { label: 'Bank Book (1010/1002)', code: glAccounts.some((a) => a.code === '1010') ? '1010' : '1002' },
                { label: 'Student Receivables (1100)', code: '1100' },
                { label: 'Security Deposits (2010)', code: '2010' },
              ].map((b) => (
                <button
                  key={b.code}
                  onClick={() => setRegisterCode(b.code)}
                  className={`px-3 py-1.5 rounded-xl font-semibold border transition ${
                    registerAccount?.code === b.code ? 'bg-teal-700 text-white border-teal-700' : 'bg-surface-subtle text-ink-secondary border-line'
                  }`}
                >
                  {b.label}
                </button>
              ))}
              <select
                value={registerAccount?.code || '1001'}
                onChange={(e) => setRegisterCode(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-line bg-surface-subtle font-semibold"
              >
                {glAccounts.map((a) => (
                  <option key={a.id} value={a.code}>{a.code} — {a.name} ({a.type})</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <input type="date" value={regFromDate} onChange={(e) => setRegFromDate(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-line bg-surface-subtle" />
              <span className="text-ink-muted">to</span>
              <input type="date" value={regToDate} onChange={(e) => setRegToDate(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-line bg-surface-subtle" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card">
              <span className="text-[10px] uppercase font-bold text-ink-muted block">Opening Balance</span>
              <strong className="text-base font-mono text-ink-primary">{fmt(accountRegister.openingBalance)}</strong>
            </div>
            <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card">
              <span className="text-[10px] uppercase font-bold text-ink-muted block">Total Debit (Inflow / Dr)</span>
              <strong className="text-base font-mono text-emerald-700">{fmt(accountRegister.totalDebit)}</strong>
            </div>
            <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card">
              <span className="text-[10px] uppercase font-bold text-ink-muted block">Total Credit (Outflow / Cr)</span>
              <strong className="text-base font-mono text-rose-700">{fmt(accountRegister.totalCredit)}</strong>
            </div>
            <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card">
              <span className="text-[10px] uppercase font-bold text-ink-muted block">Closing Balance</span>
              <strong className="text-base font-mono text-teal-700">{fmt(accountRegister.closingBalance)}</strong>
            </div>
          </div>

          <div className="bg-surface-card border border-line rounded-2xl overflow-hidden shadow-card">
            <div className="p-4 border-b border-line bg-surface-subtle flex justify-between items-center">
              <span className="font-bold text-ink-primary">{registerAccount?.code} — {registerAccount?.name} ({registerAccount?.groupName})</span>
              <span className="font-mono text-[11px] text-ink-muted">{accountRegister.entries.length} ledger posting(s)</span>
            </div>
            <div className="overflow-x-auto max-h-[480px] overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-line text-[10px] uppercase font-mono text-ink-muted">
                    <th className="py-2.5 px-4">Date</th>
                    <th className="py-2.5 px-4">Voucher No</th>
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4">Contra / Particulars</th>
                    <th className="py-2.5 px-4 text-right">Debit</th>
                    <th className="py-2.5 px-4 text-right">Credit</th>
                    <th className="py-2.5 px-4 text-right">Running Bal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line font-mono tabular-nums">
                  {accountRegister.entries.length === 0 ? (
                    <tr><td colSpan={7} className="py-8 text-center text-ink-muted font-sans">No posted entries in selected account/date range.</td></tr>
                  ) : accountRegister.entries.map((row, idx) => (
                    <tr key={`${row.journalId}-${idx}`} className="hover:bg-surface-subtle/40">
                      <td className="py-2 px-4">{row.date}</td>
                      <td className="py-2 px-4 font-bold text-teal-800">{row.voucherNo}</td>
                      <td className="py-2 px-4 text-[10px]">{row.voucherType}</td>
                      <td className="py-2 px-4 font-sans">
                        <div className="font-medium text-ink-primary">{row.particulars}</div>
                        <div className="text-[10px] text-ink-muted">Contra: {row.contraAccounts}</div>
                      </td>
                      <td className="py-2 px-4 text-right text-emerald-700 font-semibold">{row.debit > 0 ? fmt(row.debit) : '—'}</td>
                      <td className="py-2 px-4 text-right text-rose-700 font-semibold">{row.credit > 0 ? fmt(row.credit) : '—'}</td>
                      <td className="py-2 px-4 text-right font-bold">{fmt(row.runningBalance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 1C: CHART OF ACCOUNTS MANAGER */}
      {activeTab === 'coa' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          <div className="lg:col-span-2 bg-surface-card border border-line rounded-2xl overflow-hidden shadow-card">
            <div className="p-4 border-b border-line bg-surface-subtle flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-ink-primary inline-flex items-center gap-1.5">
                <FolderTree className="w-4 h-4 text-teal-700" /> Institutional Chart of Accounts
              </span>
              <div className="flex flex-wrap gap-1">
                {(['ALL', 'ASSET', 'LIABILITY', 'EQUITY', 'INCOME', 'EXPENSE'] as const).map((tp) => (
                  <button
                    key={tp}
                    onClick={() => setCoaTypeFilter(tp)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                      coaTypeFilter === tp ? 'bg-teal-700 text-white border-teal-700' : 'bg-white text-ink-secondary border-line'
                    }`}
                  >
                    {tp}
                  </button>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-line text-[10px] uppercase font-mono text-ink-muted">
                    <th className="py-2.5 px-4">Code</th>
                    <th className="py-2.5 px-4">Account Name & Group</th>
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4 text-right">Opening Bal</th>
                    <th className="py-2.5 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredCoa.map((acct) => (
                    <tr key={acct.id} className="hover:bg-surface-subtle/40">
                      <td className="py-2 px-4 font-mono font-bold text-teal-800">{acct.code}</td>
                      <td className="py-2 px-4">
                        <div className="font-semibold text-ink-primary">{acct.name}</div>
                        <div className="text-[10px] text-ink-muted">{acct.groupName} {acct.systemManaged ? '• Core System' : ''}</div>
                      </td>
                      <td className="py-2 px-4 font-mono text-[10px] font-bold">{acct.type}</td>
                      <td className="py-2 px-4 text-right font-mono">{fmt(acct.openingBalance)}</td>
                      <td className="py-2 px-4 text-right">
                        <button
                          onClick={async () => {
                            if (financeApi.isConnected()) {
                              try {
                                await financeApi.toggleGLAccountStatus(acct.id, !acct.active);
                                const fresh = await financeApi.fetchGLAccounts();
                                if (fresh) hydrateAccountingFromBackend({ glAccounts: fresh });
                                flash(true, `${acct.code} status updated.`);
                                return;
                              } catch (err: any) {
                                flash(false, err?.response?.data?.message || 'Status update failed');
                                return;
                              }
                            }
                            const res = toggleGLAccountStatus(acct.id, !acct.active);
                            flash(res.ok, res.ok ? `${acct.code} marked ${!acct.active ? 'ACTIVE' : 'INACTIVE'}.` : res.error || '');
                          }}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${acct.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}
                        >
                          {acct.active ? 'ACTIVE' : 'INACTIVE'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const payload = {
                code: coaCode.trim(),
                name: coaName.trim(),
                type: coaType,
                groupName: coaGroup.trim(),
                description: coaDesc.trim() || undefined,
                institutionScope: 'RESIDENTIAL_COLLEGE' as const,
                systemManaged: false,
                openingBalance: Number(coaOpening) || 0,
                active: true,
              };
              if (financeApi.isConnected()) {
                try {
                  await financeApi.upsertGLAccount(payload);
                  const fresh = await financeApi.fetchGLAccounts();
                  if (fresh) hydrateAccountingFromBackend({ glAccounts: fresh });
                  setCoaCode('');
                  setCoaName('');
                  setCoaDesc('');
                  setCoaOpening('0');
                  flash(true, `Saved GL account ${payload.code} (${payload.name}) to database.`);
                  return;
                } catch (err: any) {
                  flash(false, err?.response?.data?.message || 'Could not save GL account');
                  return;
                }
              }
              upsertGLAccount(payload);
              setCoaCode('');
              setCoaName('');
              setCoaDesc('');
              setCoaOpening('0');
              flash(true, `Added / updated GL account ${payload.code}.`);
            }}
            className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3 h-fit"
          >
            <h4 className="text-sm font-bold text-ink-primary">Add / Edit Ledger Account</h4>
            <div className="grid grid-cols-2 gap-2">
              <input type="text" required value={coaCode} onChange={(e) => setCoaCode(e.target.value)} placeholder="Code (e.g. 5450)" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
              <select value={coaType} onChange={(e) => setCoaType(e.target.value as GLAccountType)} className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-semibold">
                <option value="ASSET">ASSET</option>
                <option value="LIABILITY">LIABILITY</option>
                <option value="EQUITY">EQUITY / FUND</option>
                <option value="INCOME">INCOME</option>
                <option value="EXPENSE">EXPENSE</option>
              </select>
            </div>
            <input type="text" required value={coaName} onChange={(e) => setCoaName(e.target.value)} placeholder="Account Name (e.g. Scholarship Fund Income)" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input type="text" required value={coaGroup} onChange={(e) => setCoaGroup(e.target.value)} placeholder="Account Group (e.g. Grants, Fixed Assets)" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input type="number" step="0.01" value={coaOpening} onChange={(e) => setCoaOpening(e.target.value)} placeholder="Opening Balance (INR)" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
            <textarea rows={2} value={coaDesc} onChange={(e) => setCoaDesc(e.target.value)} placeholder="Audit notes / purpose (optional)" className="w-full p-2.5 rounded-xl border border-line bg-surface-subtle" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-teal-700 text-white font-semibold">
              Save Account Head
            </button>
          </form>
        </div>
      )}

      {/* TAB 1D: INDIAN FINANCIAL YEAR & 12-MONTH PERIOD LOCKS */}
      {activeTab === 'fiscal' && (
        <div className="space-y-4 text-xs">
          <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-bold text-ink-primary inline-flex items-center gap-1.5">
                <CalendarRange className="w-4 h-4 text-teal-700" /> Indian Financial Years (April 1 – March 31)
              </h4>
              <p className="text-ink-muted mt-0.5">Closed or Soft-Locked periods prevent unauthorized backdated journal, fee receipt, or expense postings.</p>
            </div>
            <div className="flex items-center gap-2">
              <input type="number" min={2020} max={2050} value={newFyStartYear} onChange={(e) => setNewFyStartYear(e.target.value)} className="w-24 px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono font-bold" />
              <button
                onClick={async () => {
                  const yr = Number(newFyStartYear);
                  if (financeApi.isConnected()) {
                    try {
                      await financeApi.createFinancialYear(yr, true);
                      const fresh = await financeApi.fetchFinancialYears();
                      if (fresh) hydrateAccountingFromBackend({ financialYears: fresh.financialYears, accountingPeriods: fresh.periods });
                      flash(true, `Created FY ${yr}-${String((yr + 1) % 100).padStart(2, '0')} with 12 Apr–Mar periods.`);
                      return;
                    } catch (err: any) {
                      flash(false, err?.response?.data?.message || 'Could not create FY');
                      return;
                    }
                  }
                  const res = createFinancialYear(yr, true);
                  flash(res.ok, res.ok ? `Created FY ${yr}-${String((yr + 1) % 100).padStart(2, '0')} with 12 monthly periods.` : res.error || '');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 text-white font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> Initialize FY
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {financialYears.map((fy) => (
              <div key={fy.id} className="bg-surface-card border border-line rounded-2xl p-4 shadow-card flex justify-between items-center">
                <div>
                  <div className="font-bold text-ink-primary">{fy.label}</div>
                  <div className="text-[11px] font-mono text-ink-muted">{fy.startDate} → {fy.endDate}</div>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${fy.isCurrent ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                  {fy.isCurrent ? 'ACTIVE FY' : fy.status}
                </span>
              </div>
            ))}
          </div>

          <div className="bg-surface-card border border-line rounded-2xl overflow-hidden shadow-card">
            <div className="p-4 border-b border-line bg-surface-subtle font-bold text-ink-primary">
              Monthly Accounting Periods & Period Lock Controls
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 p-4">
              {accountingPeriods.map((p) => (
                <div key={p.id} className="p-3.5 rounded-xl border border-line bg-surface-subtle/40 flex flex-col justify-between gap-2.5">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="font-bold text-ink-primary">{p.label}</div>
                      <div className="text-[10px] font-mono text-ink-muted">{p.periodKey} • {p.startDate} to {p.endDate}</div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      p.status === 'OPEN' ? 'bg-emerald-50 text-emerald-700' : p.status === 'SOFT_LOCKED' ? 'bg-amber-50 text-amber-800' : 'bg-rose-50 text-rose-700'
                    }`}>
                      {p.status}
                    </span>
                  </div>
                  <div className="flex gap-1.5">
                    {(['OPEN', 'SOFT_LOCKED', 'CLOSED'] as PeriodStatus[]).map((st) => (
                      <button
                        key={st}
                        disabled={p.status === st}
                        onClick={async () => {
                          if (financeApi.isConnected()) {
                            try {
                              await financeApi.updatePeriodStatus(p.id, st);
                              const fresh = await financeApi.fetchFinancialYears();
                              if (fresh) hydrateAccountingFromBackend({ financialYears: fresh.financialYears, accountingPeriods: fresh.periods });
                              flash(true, `${p.label} set to ${st}.`);
                              return;
                            } catch (err: any) {
                              flash(false, err?.response?.data?.message || 'Period update failed');
                              return;
                            }
                          }
                          const res = updateAccountingPeriodStatus(p.id, st, actorName);
                          flash(res.ok, res.ok ? `${p.label} marked ${st}.` : res.error || '');
                        }}
                        className={`flex-1 py-1 rounded-lg text-[10px] font-bold border transition ${
                          p.status === st ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-ink-secondary border-line hover:bg-surface-subtle'
                        }`}
                      >
                        {st === 'OPEN' ? 'Open' : st === 'SOFT_LOCKED' ? 'Soft Lock' : 'Close'}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TRIAL BALANCE, INCOME & EXPENDITURE, BALANCE SHEET, CASH FLOW */}
      {activeTab === 'statements' && (
        <div className="space-y-5 text-xs">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
              <div className="flex justify-between items-center">
                <h4 className="text-sm font-bold text-ink-primary">Income & Expenditure Statement</h4>
                <span className="font-mono font-bold text-teal-700">Surplus: {fmt(statements.incomeAndExpenditure.netSurplus)}</span>
              </div>
              <div className="space-y-1.5">
                <div className="text-[10px] uppercase font-bold text-ink-muted">Income Heads</div>
                {statements.incomeAndExpenditure.incomeLines.map((l) => (
                  <div key={l.code} className="flex justify-between py-1 border-b border-line/50">
                    <span>{l.code} — {l.name}</span>
                    <span className="font-mono tabular-nums font-semibold text-emerald-700">{fmt(l.amount)}</span>
                  </div>
                ))}
                <div className="text-[10px] uppercase font-bold text-ink-muted pt-2">Expenditure Heads</div>
                {statements.incomeAndExpenditure.expenseLines.map((l) => (
                  <div key={l.code} className="flex justify-between py-1 border-b border-line/50">
                    <span>{l.code} — {l.name}</span>
                    <span className="font-mono tabular-nums font-semibold text-rose-700">{fmt(l.amount)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
              <div className="flex justify-between items-center">
                <h4 className="text-sm font-bold text-ink-primary">Institutional Balance Sheet</h4>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statements.balanceSheet.isBalanced ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                  {statements.balanceSheet.isBalanced ? 'ASSETS = LIAB + EQUITY ✓' : 'UNBALANCED'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-[10px] uppercase font-bold text-ink-muted mb-1">Assets ({fmt(statements.balanceSheet.totalAssets)})</div>
                  {statements.balanceSheet.assetLines.map((a) => (
                    <div key={a.code} className="flex justify-between py-1 border-b border-line/40 text-[11px]">
                      <span className="truncate pr-2">{a.name}</span>
                      <span className="font-mono tabular-nums">{fmt(a.amount)}</span>
                    </div>
                  ))}
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-ink-muted mb-1">Liabilities & Funds ({fmt(statements.balanceSheet.totalLiabilitiesAndEquity)})</div>
                  {[...statements.balanceSheet.liabilityLines, ...statements.balanceSheet.equityLines].map((l) => (
                    <div key={l.code} className="flex justify-between py-1 border-b border-line/40 text-[11px]">
                      <span className="truncate pr-2">{l.name}</span>
                      <span className="font-mono tabular-nums">{fmt(l.amount)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-surface-card border border-line rounded-2xl overflow-hidden shadow-card">
            <div className="p-4 border-b border-line bg-surface-subtle flex justify-between items-center">
              <h4 className="text-sm font-bold text-ink-primary">Trial Balance Summary</h4>
              <span className="font-mono font-bold text-emerald-700">
                Total Dr: {fmt(statements.trialBalance.totalDebit)} | Total Cr: {fmt(statements.trialBalance.totalCredit)}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-line text-[10px] uppercase font-mono text-ink-muted">
                    <th className="py-2.5 px-4">Code & Account</th>
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4 text-right">Period Debit</th>
                    <th className="py-2.5 px-4 text-right">Period Credit</th>
                    <th className="py-2.5 px-4 text-right">Closing Dr</th>
                    <th className="py-2.5 px-4 text-right">Closing Cr</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line font-mono tabular-nums">
                  {statements.trialBalance.rows.map((r) => (
                    <tr key={r.accountId}>
                      <td className="py-2 px-4 font-sans font-medium">{r.code} — {r.name}</td>
                      <td className="py-2 px-4 text-[10px]">{r.type}</td>
                      <td className="py-2 px-4 text-right">{fmt(r.periodDebit)}</td>
                      <td className="py-2 px-4 text-right">{fmt(r.periodCredit)}</td>
                      <td className="py-2 px-4 text-right font-bold">{r.closingDebit > 0 ? fmt(r.closingDebit) : '—'}</td>
                      <td className="py-2 px-4 text-right font-bold text-teal-800">{r.closingCredit > 0 ? fmt(r.closingCredit) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <h4 className="text-sm font-bold text-ink-primary">Institutional Cash Flow Summary (Direct Cash & Bank Movement)</h4>
              <span className="font-mono font-bold text-teal-800">
                Closing Cash & Bank: {fmt(statements.cashFlow.closingCashAndBank)}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 font-mono">
              <div className="p-3 rounded-xl bg-surface-subtle border border-line">
                <span className="text-[10px] uppercase font-sans text-ink-muted block">Opening Cash & Bank</span>
                <strong className="text-sm">{fmt(statements.cashFlow.openingCashAndBank)}</strong>
              </div>
              <div className="p-3 rounded-xl bg-surface-subtle border border-line">
                <span className="text-[10px] uppercase font-sans text-ink-muted block">Net Operating Cash Flow</span>
                <strong className={`text-sm ${statements.cashFlow.netOperatingCash >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {fmt(statements.cashFlow.netOperatingCash)}
                </strong>
              </div>
              <div className="p-3 rounded-xl bg-surface-subtle border border-line">
                <span className="text-[10px] uppercase font-sans text-ink-muted block">Net Investing (CapEx)</span>
                <strong className="text-sm">{fmt(statements.cashFlow.investingNetCash)}</strong>
              </div>
              <div className="p-3 rounded-xl bg-surface-subtle border border-line">
                <span className="text-[10px] uppercase font-sans text-ink-muted block">Net Financing (Deposits/Loans)</span>
                <strong className="text-sm">{fmt(statements.cashFlow.financingNetCash)}</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: BANK ACCOUNTS & STATEMENT AUTO-RECONCILIATION */}
      {activeTab === 'bankrecon' && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bankAccounts.map((b) => (
              <div key={b.id} className="bg-surface-card border border-line rounded-2xl p-4 shadow-card flex justify-between items-center">
                <div>
                  <div className="font-bold text-sm text-ink-primary">{b.bankName} — {b.accountName}</div>
                  <div className="text-[11px] font-mono text-ink-muted">{b.accountNumberMasked} • IFSC: {b.ifsc} • {b.accountType}</div>
                </div>
                <div className="text-right font-mono">
                  <span className="text-[10px] text-ink-muted block">Ledger Balance</span>
                  <strong className="text-base text-teal-700">{fmt(b.openingBalance)}</strong>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-ink-primary">3-Panel Bank Statement Reconciliation Workbench</h4>
              <button
                onClick={() => {
                  const matched = runBankAutoMatch(selectedBankId);
                  flash(true, `Auto-matched ${matched} bank statement line(s) via UTR & exact amount.`);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 text-white font-semibold"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Run UTR Auto-Match
              </button>
            </div>

            <div className="flex flex-wrap gap-2 p-3 rounded-xl bg-surface-subtle border border-line">
              <input type="text" value={importNarration} onChange={(e) => setImportNarration(e.target.value)} placeholder="Statement Narration" className="flex-1 min-w-44 px-3 py-1.5 rounded-lg border border-line bg-white" />
              <input type="text" value={importUtr} onChange={(e) => setImportUtr(e.target.value)} placeholder="UTR / Ref" className="w-36 px-3 py-1.5 rounded-lg border border-line bg-white font-mono" />
              <input type="number" value={importCredit} onChange={(e) => setImportCredit(e.target.value)} placeholder="Credit" className="w-28 px-3 py-1.5 rounded-lg border border-line bg-white font-mono" />
              <button
                onClick={() => {
                  importBankStatementLines(selectedBankId, [{ transactionDate: new Date().toISOString().slice(0, 10), narration: importNarration, utrOrRef: importUtr, debit: 0, credit: Number(importCredit) || 0 }]);
                  flash(true, 'Imported bank statement line into reconciliation workbench.');
                }}
                className="px-3.5 py-1.5 rounded-lg bg-slate-900 text-white font-semibold"
              >
                + Import Bank Line
              </button>
            </div>

            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-line text-[10px] uppercase font-mono text-ink-muted">
                  <th className="py-2.5 px-3">Date & UTR</th>
                  <th className="py-2.5 px-3">Bank Narration</th>
                  <th className="py-2.5 px-3 text-right">Debit</th>
                  <th className="py-2.5 px-3 text-right">Credit</th>
                  <th className="py-2.5 px-3">Recon Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {bankStatementLines.map((line) => (
                  <tr key={line.id}>
                    <td className="py-2.5 px-3 font-mono">{line.transactionDate}<div className="text-[10px] text-ink-muted">{line.utrOrRef}</div></td>
                    <td className="py-2.5 px-3 font-medium">{line.narration}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-rose-600">{line.debit > 0 ? fmt(line.debit) : '—'}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700 font-bold">{line.credit > 0 ? fmt(line.credit) : '—'}</td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${line.matchStatus.includes('MATCHED') ? 'bg-emerald-50 text-emerald-700' : line.matchStatus === 'BANK_CHARGE' ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-800'}`}>
                        {line.matchStatus} {line.confidenceScore ? `(${line.confidenceScore}%)` : ''}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {!line.matchStatus.includes('MATCHED') && (
                        <button onClick={() => manualMatchBankLine(line.id, 'PAYMENT', 'manual-verify', actorName)} className="px-2.5 py-1 rounded-lg border border-line bg-surface-subtle font-semibold">
                          Manual Match
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: CASHIER SHIFTS & DAY CLOSE REGISTER */}
      {activeTab === 'shifts' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          {cashierShifts.map((sh) => {
            const expected = computeCashierShiftExpectedCash(sh);
            return (
              <div key={sh.id} className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="font-bold text-sm text-ink-primary">{sh.shiftNo} — {sh.counterName}</div>
                    <div className="text-[11px] text-ink-muted">Cashier: {sh.cashierName} • Date: {sh.businessDate}</div>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${sh.status === 'OPEN' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-900 text-white'}`}>
                    {sh.status}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 font-mono tabular-nums">
                  <div className="p-2.5 rounded-xl bg-surface-subtle">
                    <span className="text-[10px] font-sans text-ink-muted block">Opening Cash</span>
                    <strong>{fmt(sh.openingCash)}</strong>
                  </div>
                  <div className="p-2.5 rounded-xl bg-surface-subtle">
                    <span className="text-[10px] font-sans text-ink-muted block">Cash Collected</span>
                    <strong className="text-emerald-700">{fmt(sh.cashCollected)}</strong>
                  </div>
                  <div className="p-2.5 rounded-xl bg-surface-subtle">
                    <span className="text-[10px] font-sans text-ink-muted block">Expected Drawer</span>
                    <strong className="text-teal-700">{fmt(expected)}</strong>
                  </div>
                </div>

                <div className="text-[11px] text-ink-secondary">
                  UPI: {fmt(sh.upiCollected)} • Bank: {fmt(sh.bankCollected)} • Card: {fmt(sh.cardCollected)} • Receipts: {sh.receiptCount}
                </div>

                {sh.status === 'OPEN' ? (
                  <div className="pt-2 border-t border-line space-y-2">
                    <div className="flex flex-wrap gap-2">
                      <input type="number" value={actualCashStr} onChange={(e) => setActualCashStr(e.target.value)} placeholder={`Actual Cash Count (Expected ${expected})`} className="flex-1 px-3 py-1.5 rounded-lg border border-line bg-surface-subtle font-mono" />
                      <input type="text" value={varianceNote} onChange={(e) => setVarianceNote(e.target.value)} placeholder="Variance reason (if any)..." className="flex-1 px-3 py-1.5 rounded-lg border border-line bg-surface-subtle" />
                    </div>
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-1.5">
                        <input type="checkbox" checked={lockDayOnClose} onChange={(e) => setLockDayOnClose(e.target.checked)} />
                        <span>Lock Day Register ({sh.businessDate})</span>
                      </label>
                      <button
                        onClick={() => {
                          const counted = actualCashStr ? Number(actualCashStr) : expected;
                          const r = closeCashierShift(sh.id, counted, {}, varianceNote, lockDayOnClose, actorName);
                          flash(r.ok, r.ok ? `Shift closed cleanly (Variance: ${fmt(r.variance || 0)}).` : r.error || '');
                        }}
                        className="px-4 py-1.5 rounded-xl bg-slate-900 text-white font-semibold"
                      >
                        Close Shift & Reconcile
                      </button>
                    </div>
                  </div>
                ) : (
                  sh.status === 'LOCKED' && (
                    <div className="pt-2 border-t border-line flex gap-2 items-center">
                      <input type="text" value={unlockReason} onChange={(e) => setUnlockReason(e.target.value)} placeholder="Authorized unlock reason..." className="flex-1 px-2.5 py-1.5 rounded-lg border border-line bg-surface-subtle" />
                      <button
                        onClick={() => {
                          const r = unlockDayCloseDate(sh.businessDate, unlockReason, 'Dr. Alistair (Owner)', 'OWNER');
                          flash(r.ok, r.ok ? `Unlocked ${sh.businessDate} with audit trail.` : r.error || '');
                          setUnlockReason('');
                        }}
                        className="px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 font-semibold inline-flex items-center gap-1"
                      >
                        <Unlock className="w-3.5 h-3.5" /> Authorized Unlock
                      </button>
                    </div>
                  )
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 5: TALLY PRIME XML & AUDIT TRAIL */}
      {activeTab === 'tally' && (
        <div className="space-y-4 text-xs">
          <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-ink-primary">Tally Prime XML Export & Voucher Bridge</h4>
                <p className="text-[11px] text-ink-muted">Exports balanced Tally Vouchers (Receipt, Payment, Purchase, Sales, Journal) with ledger mappings.</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input type="date" value={tallyFrom} onChange={(e) => setTallyFrom(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-line bg-surface-subtle" />
                <input type="date" value={tallyTo} onChange={(e) => setTallyTo(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-line bg-surface-subtle" />
                <button onClick={handleDownloadTallyXml} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 text-white font-semibold">
                  <Download className="w-3.5 h-3.5" /> Export Tally Prime XML
                </button>
                <button
                  onClick={async () => {
                    const pack = financeApi.isConnected()
                      ? await financeApi.fetchAuditPack(tallyFrom, tallyTo).catch(() => null)
                      : null;
                    const payload = pack || {
                      generatedAt: new Date().toISOString(),
                      generatedBy: actorName,
                      fromDate: tallyFrom,
                      toDate: tallyTo,
                      statements,
                      statutory: statutoryTax,
                      auditLogs: auditLogs.slice(0, 100),
                    };
                    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8;' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `BusinessOS_Audit_Pack_${tallyFrom}_to_${tallyTo}.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                    flash(true, 'Exported Institutional Statutory & Audit Pack JSON.');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" /> Export Audit Pack
                </button>
              </div>
            </div>
            {lastXmlPreview && (
              <pre className="p-3 rounded-xl bg-slate-900 text-emerald-300 font-mono text-[10px] overflow-x-auto max-h-48">
                {lastXmlPreview}
              </pre>
            )}
            {tallyExports.length > 0 && (
              <div className="space-y-1.5 pt-2">
                <div className="font-bold text-ink-secondary">Export History ({tallyExports.length})</div>
                {tallyExports.map((te) => (
                  <div key={te.id} className="p-2 rounded-lg bg-surface-subtle border border-line flex justify-between font-mono text-[11px]">
                    <span>{te.fileName} ({te.voucherCount} vouchers)</span>
                    <span className="text-emerald-700">{te.exportedAt} • {te.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-ink-primary">Statutory Tax Register — GST & TDS Summary ({tallyFrom} to {tallyTo})</h4>
              <span className="font-mono font-bold text-rose-700">Total TDS Payable (GL 2210): {fmt(statutoryTax.tdsDeductedPayable)}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
              <div className="p-3 rounded-xl bg-surface-subtle border border-line">
                <span className="text-[10px] font-sans text-ink-muted block">Output GST ({statutoryTax.taxableInvoicesCount} Inv)</span>
                <strong className="text-sm">{fmt(statutoryTax.outputGst)}</strong>
              </div>
              <div className="p-3 rounded-xl bg-surface-subtle border border-line">
                <span className="text-[10px] font-sans text-ink-muted block">Input Tax Credit (Bills)</span>
                <strong className="text-sm text-emerald-700">{fmt(statutoryTax.inputGst)}</strong>
              </div>
              <div className="p-3 rounded-xl bg-surface-subtle border border-line">
                <span className="text-[10px] font-sans text-ink-muted block">Net GST Payable</span>
                <strong className="text-sm text-teal-800">{fmt(statutoryTax.netGstPayable)}</strong>
              </div>
              <div className="p-3 rounded-xl bg-surface-subtle border border-line">
                <span className="text-[10px] font-sans text-ink-muted block">TDS Deducted ({statutoryTax.tdsBillsCount} Bills)</span>
                <strong className="text-sm text-rose-700">{fmt(statutoryTax.tdsDeductedPayable)}</strong>
              </div>
            </div>
            {statutoryTax.tdsByVendor.length > 0 && (
              <div className="overflow-x-auto pt-1">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-line text-[10px] uppercase font-mono text-ink-muted">
                      <th className="py-2 pr-3">Vendor</th>
                      <th className="py-2 pr-3 text-right">Bills</th>
                      <th className="py-2 pr-3 text-right">Gross Amount</th>
                      <th className="py-2 text-right">TDS Deducted</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line font-mono tabular-nums">
                    {statutoryTax.tdsByVendor.map((v) => (
                      <tr key={v.vendorName}>
                        <td className="py-1.5 pr-3 font-sans font-semibold">{v.vendorName}</td>
                        <td className="py-1.5 pr-3 text-right">{v.billsCount}</td>
                        <td className="py-1.5 pr-3 text-right">{fmt(v.grossAmount)}</td>
                        <td className="py-1.5 text-right font-bold text-rose-700">{fmt(v.tdsAmount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-2">
            <h4 className="text-sm font-bold text-ink-primary">Immutable Financial Audit Trail ({auditLogs.length})</h4>
            <div className="divide-y divide-line max-h-72 overflow-y-auto">
              {auditLogs.slice(0, 30).map((a) => (
                <div key={a.id} className="py-2 flex justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold text-teal-800 mr-2">{a.action}</span>
                    <span className="text-ink-primary">{a.details}</span>
                  </div>
                  <span className="text-[10px] font-mono text-ink-muted shrink-0">{a.actor} • {a.timestamp}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: REPORT BUILDER & DATASETS */}
      {activeTab === 'reports' && (
        <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold text-ink-primary">Custom Financial Report Builder</h4>
              <p className="text-[11px] text-ink-muted">Build, save & export structured institutional fee, expense, payroll & vendor datasets.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <input type="text" value={rptName} onChange={(e) => setRptName(e.target.value)} placeholder="Report Template Name..." className="flex-1 px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <select value={rptSource} onChange={(e) => setRptSource(e.target.value as typeof rptSource)} className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-semibold">
              <option value="FEES">Student Fee Ledgers ({accounts.length})</option>
              <option value="EXPENSES">Expense Bills ({expenseBills.length})</option>
              <option value="GL_JOURNALS">GL Vouchers ({journals.length})</option>
              <option value="VENDORS">Vendor Payables</option>
              <option value="PAYROLL">Payroll Summary</option>
            </select>
            <button
              onClick={() => {
                if (!rptName.trim()) return;
                addCustomReportTemplate({ name: rptName.trim(), source: rptSource, columns: ['Voucher', 'Entity', 'Amount', 'Status'], createdBy: actorName });
                setRptName('');
                flash(true, 'Saved custom report template.');
              }}
              className="px-4 py-2 rounded-xl bg-teal-700 text-white font-semibold"
            >
              Save Report Template
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {customReports.map((cr) => (
              <div key={cr.id} className="p-3.5 rounded-xl border border-line bg-surface-subtle/50 flex justify-between items-center">
                <div>
                  <div className="font-bold text-ink-primary">{cr.name}</div>
                  <div className="text-[10px] text-ink-muted">Source: {cr.source} • Created: {cr.createdAt}</div>
                </div>
                <button
                  onClick={() => {
                    const csv = `Report,${cr.name}\nSource,${cr.source}\nGenerated,${new Date().toISOString()}`;
                    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${cr.name.replace(/\s+/g, '_')}.csv`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="px-3 py-1 rounded-lg bg-slate-900 text-white font-semibold"
                >
                  Export CSV
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 7: FINANCE SETTINGS, TAX, PERIOD LOCKS & MAKER-CHECKER */}
      {activeTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
            <h4 className="text-sm font-bold text-ink-primary">Institutional Tax, Numbering & Mess Rebate Rules</h4>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[10px] text-ink-muted block">Receipt Prefix</label>
                <input type="text" value={settings.receiptPrefix} onChange={(e) => updateSettings({ receiptPrefix: e.target.value }, actorName)} className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-surface-subtle font-mono" />
              </div>
              <div>
                <label className="text-[10px] text-ink-muted block">Invoice Prefix</label>
                <input type="text" value={settings.invoicePrefix} onChange={(e) => updateSettings({ invoicePrefix: e.target.value }, actorName)} className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-surface-subtle font-mono" />
              </div>
              <div>
                <label className="text-[10px] text-ink-muted block">Min Leave Days for Mess Rebate</label>
                <input type="number" value={settings.minimumLeaveDaysForMessRebate} onChange={(e) => updateSettings({ minimumLeaveDaysForMessRebate: Number(e.target.value) }, actorName)} className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-surface-subtle font-mono" />
              </div>
              <div>
                <label className="text-[10px] text-ink-muted block">Daily Mess Rebate (INR)</label>
                <input type="number" value={settings.dailyMessRebateINR} onChange={(e) => updateSettings({ dailyMessRebateINR: Number(e.target.value) }, actorName)} className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-surface-subtle font-mono" />
              </div>
            </div>
            <div className="pt-2 border-t border-line">
              <div className="font-bold text-ink-primary mb-1">Locked Fiscal Periods: {settings.lockedFiscalPeriods.join(', ')}</div>
              <button
                onClick={() => {
                  lockFiscalPeriod('2026-10', actorName);
                  flash(true, 'Locked fiscal period 2026-10 against backdated entries.');
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold"
              >
                + Lock Period 2026-10
              </button>
            </div>
          </div>

          <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
            <h4 className="text-sm font-bold text-ink-primary">Maker-Checker Approval Thresholds</h4>
            <div className="space-y-2">
              {settings.makerCheckerRules.map((r) => (
                <div key={r.id} className="p-3 rounded-xl border border-line flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-ink-primary">{r.label}</div>
                    <div className="text-[10px] text-ink-muted">Approvers: {r.approverRoles.join(', ')} • Prevent Self-Approve: {r.preventSelfApproval ? 'YES' : 'NO'}</div>
                  </div>
                  <button
                    onClick={() => updateMakerCheckerRule(r.id, { active: !r.active })}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${r.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}
                  >
                    {r.active ? 'ENFORCED' : 'OFF'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </FinanceShell>
  );
}
