'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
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
  computeCashierShiftExpectedCash,
  computeFinancialStatements,
  VoucherType,
} from '@businessos/shared';
import { useFinanceStore } from '@/store/finance-store';
import { FinanceShell, useFinanceContext } from '@/components/finance/FinanceShell';

type Tab = 'ledger' | 'statements' | 'bankrecon' | 'shifts' | 'tally' | 'reports' | 'settings';

export default function InstitutionalAccountingAndTreasuryPage() {
  const { fmt, actorName } = useFinanceContext();
  const {
    settings,
    glAccounts,
    journals,
    bankAccounts,
    bankStatementLines,
    cashierShifts,
    tallyExports,
    auditLogs,
    customReports,
    accounts,
    expenseBills,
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
  const flash = (ok: boolean, text: string) => {
    setMsg({ ok, text });
    setTimeout(() => setMsg(null), 4500);
  };

  // Manual Journal State
  const [jvType, setJvType] = useState<VoucherType>('JOURNAL');
  const [jvDate, setJvDate] = useState(new Date().toISOString().slice(0, 10));
  const [jvNarration, setJvNarration] = useState('');
  const [jvDrAcctId, setJvDrAcctId] = useState(glAccounts[2]?.id || 'gl-bank');
  const [jvCrAcctId, setJvCrAcctId] = useState(glAccounts[0]?.id || 'gl-cash');
  const [jvAmount, setJvAmount] = useState('5000');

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
      <div className="flex items-center gap-1.5 overflow-x-auto bg-surface-card p-1.5 rounded-2xl border border-line shadow-card text-xs">
        {[
          { id: 'ledger' as const, label: `General Ledger & Vouchers (${journals.length})` },
          { id: 'statements' as const, label: 'Trial Balance, P&L & Balance Sheet' },
          { id: 'bankrecon' as const, label: `Bank Reconciliation (${bankStatementLines.length})` },
          { id: 'shifts' as const, label: `Cashier Shifts & Day-Close (${cashierShifts.length})` },
          { id: 'tally' as const, label: 'Tally XML & Audit Pack' },
          { id: 'reports' as const, label: 'Report Builder' },
          { id: 'settings' as const, label: 'Tax, Maker-Checker & Settings' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`px-3.5 py-2 rounded-xl font-semibold whitespace-nowrap transition ${
              activeTab === t.id ? 'bg-teal-700 text-white' : 'text-ink-secondary hover:bg-surface-subtle'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: DOUBLE-ENTRY GENERAL LEDGER & VOUCHERS */}
      {activeTab === 'ledger' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          <div className="lg:col-span-2 bg-surface-card border border-line rounded-2xl overflow-hidden shadow-card">
            <div className="p-4 border-b border-line bg-surface-subtle flex items-center justify-between">
              <span className="font-bold text-ink-primary">Immutable Double-Entry Journal Register</span>
              <span className="font-mono text-[11px] font-bold text-emerald-700">
                SUM(Dr) {fmt(statements.trialBalance.totalDebit)} = SUM(Cr) {fmt(statements.trialBalance.totalCredit)}
              </span>
            </div>
            <div className="divide-y divide-line max-h-[540px] overflow-y-auto">
              {journals.slice(0, 40).map((j) => (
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
                            const res = reverseJournalEntry(j.id, 'Audit correction reversal', actorName);
                            flash(res.ok, res.ok ? `Posted immutable offsetting reversal for ${j.voucherNo}.` : res.error || '');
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
            onSubmit={(e) => {
              e.preventDefault();
              const drAcct = glAccounts.find((a) => a.id === jvDrAcctId)!;
              const crAcct = glAccounts.find((a) => a.id === jvCrAcctId)!;
              if (drAcct.id === crAcct.id) {
                flash(false, 'Debit and Credit accounts must be different.');
                return;
              }
              const amt = Number(jvAmount) || 0;
              const res = postManualJournal({
                voucherType: jvType,
                entryDate: jvDate,
                narration: jvNarration.trim() || `${jvType} transfer`,
                lines: [
                  { glAccountId: drAcct.id, glAccountCode: drAcct.code, glAccountName: drAcct.name, debit: amt, credit: 0 },
                  { glAccountId: crAcct.id, glAccountCode: crAcct.code, glAccountName: crAcct.name, debit: 0, credit: amt },
                ],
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

      {/* TAB 2: TRIAL BALANCE, INCOME & EXPENDITURE, BALANCE SHEET */}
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
