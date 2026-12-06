'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Award,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  Lock,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  ShieldCheck,
  Undo2,
  Unlock,
} from 'lucide-react';
import { NoDuesDepartment } from '@businessos/shared';
import { financeApi } from '@/lib/finance-api';
import { useFinanceStore } from '@/store/finance-store';
import { FinanceShell, useFinanceContext } from '@/components/finance/FinanceShell';
import { FeeCollectionModal, ReceiptPrintModal } from '@/components/finance/FeeCollectionModal';

type Tab = 'profiles' | 'receipts' | 'scholarships' | 'refunds';

function StudentFinanceAccountsContent() {
  const searchParams = useSearchParams();
  const qStudent = searchParams.get('student');
  const { isResidentialCollege, fmt, actorName } = useFinanceContext();
  const {
    accounts,
    schoolAccounts,
    payments,
    ledgerEntries,
    scholarshipSchemes,
    concessions,
    refunds,
    clearPendingCheque,
    bouncePendingCheque,
    reverseReceipt,
    addStudentFinanceNote,
    overrideStudentFeeHold,
    generateSingleInvoice,
    feeHeads,
    requestConcession,
    reviewConcession,
    syncMessRebateCredits,
    requestRefund,
    updateNoDuesDepartment,
    reviewAndPayRefund,
    assessOverdueLateFees,
  } = useFinanceStore();

  const [activeTab, setActiveTab] = useState<Tab>('profiles');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PAID' | 'PARTIAL' | 'PENDING' | 'OVERDUE'>('ALL');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 15;

  const activeList = isResidentialCollege ? accounts : schoolAccounts;
  const [selectedStudentId, setSelectedStudentId] = useState<string>(qStudent || activeList[0]?.studentId || '');
  const selectedAccount = useMemo(
    () => activeList.find((a) => a.studentId === selectedStudentId) || activeList[0],
    [activeList, selectedStudentId]
  );

  const [showCollectModal, setShowCollectModal] = useState(false);
  const [printReceiptId, setPrintReceiptId] = useState<string | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [adhocHeadId, setAdhocHeadId] = useState('fh-fine');
  const [adhocAmt, setAdhocAmt] = useState('500');
  const [adhocLabel, setAdhocLabel] = useState('Supplementary Fee / Fine');
  const [actionMsg, setActionMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Scholarship Request form
  const [concSchemeId, setConcSchemeId] = useState('sch-merit');
  const [concAmount, setConcAmount] = useState('15000');
  const [concReason, setConcReason] = useState('');

  // Refund Request form
  const [rfdType, setRfdType] = useState<'SECURITY_DEPOSIT' | 'CAUTION_MONEY' | 'EXCESS_PAYMENT' | 'HOSTEL_EXIT'>('SECURITY_DEPOSIT');
  const [rfdAmount, setRfdAmount] = useState('5000');

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeList.filter((a) => {
      if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
      if (q && !a.studentName.toLowerCase().includes(q) && !a.rollNo.toLowerCase().includes(q) && !a.admissionNo.toLowerCase().includes(q) && !a.parentPhone.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [activeList, search, statusFilter]);

  const pagedAccounts = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredAccounts.slice(start, start + PAGE_SIZE);
  }, [filteredAccounts, page]);

  const selectedLedger = useMemo(
    () => ledgerEntries.filter((l) => l.studentId === selectedAccount?.studentId),
    [ledgerEntries, selectedAccount?.studentId]
  );

  const receiptToPrint = useMemo(
    () => payments.find((p) => p.id === printReceiptId) || null,
    [payments, printReceiptId]
  );

  const flash = (ok: boolean, text: string) => {
    setActionMsg({ ok, text });
    setTimeout(() => setActionMsg(null), 4000);
  };

  const handleDownloadStatementCsv = () => {
    if (!selectedAccount) return;
    const rows = [
      'Date,VoucherNo,Type,FeeHead,Debit,Credit,RunningBalance,Mode,Reference,Status',
      ...selectedLedger.map((l) =>
        [l.date, l.voucherNo, l.entryType, `"${l.feeHeadName}"`, l.debit, l.credit, l.runningBalance, l.paymentMode || '', l.reference || '', l.status].join(',')
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Ledger_${selectedAccount.rollNo}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <FinanceShell
      title="Student Financial Profiles, Receipts, Scholarships & Refunds"
      subtitle="Unified running student passbooks, counter receipts, cheque clearance, maker-checker concessions & No-Dues security deposit refunds"
      activeSectionLabel="STUDENT FINANCE & AIDS"
      quickAction={
        <button
          onClick={() => setShowCollectModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold shadow-xs transition"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Collect Fee</span>
        </button>
      }
    >
      {actionMsg && (
        <div className={`p-3 rounded-xl border text-xs font-semibold ${actionMsg.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'}`}>
          {actionMsg.text}
        </div>
      )}

      {/* SUB-TABS */}
      <div className="flex items-center gap-1.5 overflow-x-auto bg-surface-card p-1.5 rounded-2xl border border-line shadow-card text-xs">
        {[
          { id: 'profiles' as const, label: `Student Accounts & Passbooks (${filteredAccounts.length})` },
          { id: 'receipts' as const, label: `Receipts & Cheques (${payments.length})` },
          { id: 'scholarships' as const, label: `Scholarships & Concessions (${concessions.length})` },
          { id: 'refunds' as const, label: `Caution Deposits & Refunds (${refunds.length})` },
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

      {/* TAB 1: STUDENT PROFILES + CHRONOLOGICAL PASSBOOK LEDGER */}
      {activeTab === 'profiles' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
          {/* Left: Paginated Student Directory */}
          <div className="lg:col-span-5 bg-surface-card border border-line rounded-2xl overflow-hidden shadow-card flex flex-col">
            <div className="p-3.5 border-b border-line bg-surface-subtle space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search scholar, roll, admission no..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-line bg-surface-card text-ink-primary"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value as typeof statusFilter);
                    setPage(1);
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-line bg-surface-card font-semibold"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="PAID">Paid</option>
                  <option value="PARTIAL">Partial</option>
                  <option value="PENDING">Pending</option>
                  <option value="OVERDUE">Overdue</option>
                </select>
                <span className="text-[11px] font-mono text-ink-muted">
                  Page {page}/{Math.max(1, Math.ceil(filteredAccounts.length / PAGE_SIZE))}
                </span>
              </div>
            </div>

            <div className="divide-y divide-line flex-1 overflow-y-auto max-h-[560px]">
              {pagedAccounts.map((a) => {
                const active = selectedAccount?.studentId === a.studentId;
                return (
                  <button
                    key={a.id}
                    onClick={() => setSelectedStudentId(a.studentId)}
                    className={`w-full text-left p-3.5 flex items-center justify-between gap-2 transition ${
                      active ? 'bg-teal-50/70 border-l-4 border-teal-700' : 'hover:bg-surface-subtle'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-ink-primary truncate">{a.studentName}</div>
                      <div className="text-[10px] font-mono text-ink-muted">
                        {a.rollNo} • {a.stream} {a.isHosteller ? `• ${a.hostelBlockName?.split(' ')[0]} ${a.roomNumber}` : '• Day'}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className={`font-mono font-bold tabular-nums ${a.totalOutstanding > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                        {fmt(a.totalOutstanding)}
                      </div>
                      <span className="text-[10px] font-semibold text-ink-muted">{a.status}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="p-2.5 border-t border-line bg-surface-subtle flex items-center justify-between">
              <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="px-2.5 py-1 rounded border border-line bg-surface-card disabled:opacity-40">
                Prev
              </button>
              <span className="text-[11px] text-ink-muted">{filteredAccounts.length} accounts</span>
              <button disabled={page * PAGE_SIZE >= filteredAccounts.length} onClick={() => setPage((p) => p + 1)} className="px-2.5 py-1 rounded border border-line bg-surface-card disabled:opacity-40">
                Next
              </button>
            </div>
          </div>

          {/* Right: Complete Student Financial Profile & Ledger */}
          {selectedAccount && (
            <div className="lg:col-span-7 space-y-4">
              <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-ink-primary">{selectedAccount.studentName}</h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-teal-50 text-teal-800 border border-teal-200">
                        {selectedAccount.rollNo}
                      </span>
                      {selectedAccount.holdFlags.examAdmitCardHold && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                          ADMIT CARD HOLD
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-ink-secondary mt-0.5">
                      Adm: {selectedAccount.admissionNo} • {selectedAccount.classOrYear} {selectedAccount.stream} Sec {selectedAccount.section} • Parent: {selectedAccount.parentName} ({selectedAccount.parentPhone})
                    </div>
                    <div className="text-[11px] text-ink-muted mt-0.5">
                      {selectedAccount.isHosteller ? `Hosteller (${selectedAccount.hostelBlockName} Rm ${selectedAccount.roomNumber})` : 'Day Scholar'} • Plan: {selectedAccount.assignedFeePlanName || 'Standard'}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setShowCollectModal(true)}
                      className="px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold"
                    >
                      Collect Payment
                    </button>
                    <button
                      onClick={handleDownloadStatementCsv}
                      className="px-3 py-2 rounded-xl border border-line bg-surface-subtle hover:bg-line-soft font-semibold inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" /> Statement
                    </button>
                    <button
                      onClick={async () => {
                        let backendRes: { updatedCount: number; totalFineAssessed: number } | null = null;
                        if (financeApi.isConnected()) {
                          try {
                            backendRes = await financeApi.assessLateFees();
                          } catch {}
                        }
                        const res = assessOverdueLateFees(undefined, undefined, actorName);
                        const count = backendRes ? backendRes.updatedCount : res.updatedCount;
                        const total = backendRes ? backendRes.totalFineAssessed : res.totalFineAssessed;
                        flash(true, count > 0 ? `Assessed ${fmt(total)} late fee across ${count} overdue invoice(s).` : 'No additional overdue late fines eligible today.');
                      }}
                      className="px-3 py-2 rounded-xl border border-line bg-surface-subtle hover:bg-line-soft font-semibold"
                    >
                      Assess Overdue Late Fees
                    </button>
                    {selectedAccount.holdFlags.examAdmitCardHold && (
                      <button
                        onClick={() => {
                          overrideStudentFeeHold(selectedAccount.studentId, 'Bursar installment undertaking approved', actorName, true);
                          flash(true, 'Cleared Exam Admit Card fee hold override.');
                        }}
                        className="px-3 py-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 font-semibold inline-flex items-center gap-1"
                      >
                        <Unlock className="w-3.5 h-3.5" /> Override Hold
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  <div className="p-2.5 rounded-xl bg-surface-subtle border border-line">
                    <span className="text-[10px] text-ink-muted block">Total Billed</span>
                    <strong className="font-mono tabular-nums">{fmt(selectedAccount.totalBilled)}</strong>
                  </div>
                  <div className="p-2.5 rounded-xl bg-surface-subtle border border-line">
                    <span className="text-[10px] text-ink-muted block">Concessions</span>
                    <strong className="font-mono tabular-nums text-indigo-700">{fmt(selectedAccount.totalConcessions)}</strong>
                  </div>
                  <div className="p-2.5 rounded-xl bg-surface-subtle border border-line">
                    <span className="text-[10px] text-ink-muted block">Collected</span>
                    <strong className="font-mono tabular-nums text-emerald-700">{fmt(selectedAccount.totalCollected)}</strong>
                  </div>
                  <div className="p-2.5 rounded-xl bg-surface-subtle border border-line">
                    <span className="text-[10px] text-ink-muted block">Outstanding</span>
                    <strong className="font-mono tabular-nums text-rose-600">{fmt(selectedAccount.totalOutstanding)}</strong>
                  </div>
                  <div className="p-2.5 rounded-xl bg-surface-subtle border border-line">
                    <span className="text-[10px] text-ink-muted block">Deposit Held</span>
                    <strong className="font-mono tabular-nums text-teal-700">{fmt(selectedAccount.securityDepositHeld)}</strong>
                  </div>
                </div>

                {/* Ad-hoc Fee / Fine Invoice Action */}
                {isResidentialCollege && (
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-line">
                    <select value={adhocHeadId} onChange={(e) => setAdhocHeadId(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-line bg-surface-subtle">
                      {feeHeads.map((h) => (
                        <option key={h.id} value={h.id}>{h.code} — {h.name}</option>
                      ))}
                    </select>
                    <input type="text" value={adhocLabel} onChange={(e) => setAdhocLabel(e.target.value)} placeholder="Description" className="px-2.5 py-1.5 rounded-lg border border-line bg-surface-subtle flex-1 min-w-36" />
                    <input type="number" min={1} value={adhocAmt} onChange={(e) => setAdhocAmt(e.target.value)} className="w-24 px-2.5 py-1.5 rounded-lg border border-line bg-surface-subtle font-mono" />
                    <button
                      onClick={() => {
                        const res = generateSingleInvoice({
                          studentId: selectedAccount.studentId,
                          termLabel: adhocLabel,
                          dueDate: '2026-12-15',
                          kind: 'AD_HOC',
                          items: [{ feeHeadId: adhocHeadId, amount: Number(adhocAmt) || 0, description: adhocLabel }],
                          actor: actorName,
                        });
                        if (res.ok) flash(true, `Generated ad-hoc invoice ${res.invoiceNo} and posted GL entry.`);
                        else flash(false, res.error || 'Error');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold"
                    >
                      + Issue Ad-hoc Charge
                    </button>
                  </div>
                )}
              </div>

              {/* Chronological Running Balance Ledger */}
              <div className="bg-surface-card border border-line rounded-2xl overflow-hidden shadow-card">
                <div className="p-3.5 border-b border-line bg-surface-subtle flex items-center justify-between">
                  <span className="font-bold text-ink-primary">Immutable Student Financial Passbook ({selectedLedger.length} Entries)</span>
                  <span className="text-[10px] text-ink-muted">Adjustments use Credit/Debit Notes only</span>
                </div>
                <div className="overflow-x-auto max-h-72 overflow-y-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-line text-[10px] uppercase font-mono text-ink-muted bg-surface-card">
                        <th className="py-2 px-3">Date</th>
                        <th className="py-2 px-3">Voucher #</th>
                        <th className="py-2 px-3">Fee Head / Type</th>
                        <th className="py-2 px-3 text-right">Debit (+)</th>
                        <th className="py-2 px-3 text-right">Credit (-)</th>
                        <th className="py-2 px-3 text-right">Balance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {selectedLedger.map((le) => (
                        <tr key={le.id} className="hover:bg-surface-subtle/40">
                          <td className="py-2 px-3 font-mono text-[11px]">{le.date}</td>
                          <td className="py-2 px-3 font-mono font-bold text-teal-800">{le.voucherNo}</td>
                          <td className="py-2 px-3">
                            <div className="font-medium text-ink-primary">{le.feeHeadName}</div>
                            <div className="text-[10px] text-ink-muted">{le.entryType} {le.paymentMode ? `• ${le.paymentMode}` : ''} • {le.status}</div>
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums text-rose-700">{le.debit > 0 ? fmt(le.debit) : '—'}</td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums text-emerald-700">{le.credit > 0 ? fmt(le.credit) : '—'}</td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums font-bold">{fmt(le.runningBalance)}</td>
                        </tr>
                      ))}
                      {selectedLedger.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-6 text-center text-ink-muted">No individual ledger lines recorded yet.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Finance Internal Note */}
              <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card flex gap-2">
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Add internal bursar note (parent promise-to-pay, loan letter)..."
                  className="flex-1 px-3 py-1.5 rounded-xl border border-line bg-surface-subtle"
                />
                <button
                  onClick={() => {
                    if (!noteInput.trim()) return;
                    addStudentFinanceNote(selectedAccount.studentId, noteInput.trim(), actorName);
                    setNoteInput('');
                    flash(true, 'Internal finance note appended.');
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-900 text-white font-semibold"
                >
                  Save Note
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: RECEIPTS DIRECTORY, CHEQUE CLEARANCE & REVERSALS */}
      {activeTab === 'receipts' && (
        <div className="bg-surface-card border border-line rounded-2xl overflow-hidden shadow-card text-xs">
          <div className="p-4 border-b border-line bg-surface-subtle flex items-center justify-between">
            <span className="font-bold text-ink-primary">Official Fee Receipts & Pending Instruments</span>
            <span className="text-[11px] text-ink-muted">Includes synced Admissions receipts & Counter receipts</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-line text-[10px] uppercase font-mono text-ink-muted">
                  <th className="py-3 px-4">Receipt #</th>
                  <th className="py-3 px-4">Scholar</th>
                  <th className="py-3 px-4">Mode / Ref</th>
                  <th className="py-3 px-4">Source</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {payments.slice(0, 40).map((p) => (
                  <tr key={p.id} className="hover:bg-surface-subtle/50">
                    <td className="py-3 px-4 font-mono font-bold text-teal-800">{p.receiptNo}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-ink-primary">{p.studentName}</div>
                      <div className="text-[10px] font-mono text-ink-muted">{p.rollNo} • {p.collectedAt.slice(0, 10)}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-semibold">{p.mode}</span>
                      <div className="text-[10px] font-mono text-ink-muted">{p.referenceNo}</div>
                    </td>
                    <td className="py-3 px-4">{p.source}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold">{fmt(p.amount)}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          p.status === 'SUCCESSFUL'
                            ? 'bg-emerald-50 text-emerald-700'
                            : p.status === 'PENDING_CLEARANCE'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button onClick={() => setPrintReceiptId(p.id)} className="px-2 py-1 rounded-lg border border-line bg-surface-card hover:bg-surface-subtle font-semibold">
                          Receipt PDF
                        </button>
                        {p.status === 'PENDING_CLEARANCE' && (
                          <>
                            <button
                              onClick={async () => {
                                if (financeApi.isConnected()) {
                                  try { await financeApi.processChequeClearance(p.id, 'CLEAR'); } catch {}
                                }
                                const res = clearPendingCheque(p.id, actorName);
                                flash(res.ok, res.ok ? `${p.receiptNo} Cheque cleared.` : res.error || '');
                              }}
                              className="px-2 py-1 rounded-lg bg-emerald-600 text-white font-semibold"
                            >
                              Clear
                            </button>
                            <button
                              onClick={async () => {
                                if (financeApi.isConnected()) {
                                  try { await financeApi.processChequeClearance(p.id, 'BOUNCE', 500, 'Insufficient funds / Dishonored'); } catch {}
                                }
                                const res = bouncePendingCheque(p.id, 500, actorName, 'Insufficient funds / Dishonored');
                                flash(res.ok, res.ok ? `${p.receiptNo} marked bounced + penalty posted.` : res.error || '');
                              }}
                              className="px-2 py-1 rounded-lg bg-rose-600 text-white font-semibold"
                            >
                              Bounce
                            </button>
                          </>
                        )}
                        {p.status === 'SUCCESSFUL' && (
                          <button
                            onClick={async () => {
                              if (financeApi.isConnected()) {
                                try { await financeApi.cancelReceipt(p.id, 'Incorrect allocation reversal'); } catch {}
                              }
                              const res = reverseReceipt(p.id, 'Incorrect allocation reversal', actorName);
                              flash(res.ok, res.ok ? `Immutable reversal posted for ${p.receiptNo}.` : res.error || 'Error');
                            }}
                            className="px-2 py-1 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50"
                          >
                            Reverse
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: SCHOLARSHIPS, CONCESSIONS & MESS REBATES */}
      {activeTab === 'scholarships' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-ink-primary">Concession, Scholarship & Mess Rebate Approvals</h3>
                <button
                  onClick={() => {
                    const count = syncMessRebateCredits(actorName);
                    flash(true, `Scanned approved warden leaves: ${count} new mess rebate request(s) queued.`);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-teal-50 text-teal-800 border border-teal-200 font-semibold"
                >
                  Scan Warden Leave Mess Rebates
                </button>
              </div>
              <div className="space-y-2.5">
                {concessions.map((c) => (
                  <div key={c.id} className="p-3.5 rounded-xl border border-line flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-ink-primary">
                        {c.requestNo} — {c.studentName} ({c.rollNo})
                      </div>
                      <div className="text-[11px] text-ink-secondary">
                        {c.schemeName} • Requested: <strong className="font-mono">{fmt(c.requestedAmount)}</strong> • By: {c.requestedBy}
                      </div>
                      <div className="text-[10px] text-ink-muted mt-0.5">{c.reason}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${c.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700' : c.status === 'REJECTED' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>
                        {c.status}
                      </span>
                      {!c.appliedToLedger && c.status !== 'REJECTED' && (
                        <>
                          <button
                            onClick={async () => {
                              if (financeApi.isConnected()) {
                                try { await financeApi.reviewConcessionRequest(c.id, true, c.requestedAmount); } catch {}
                              }
                              const res = reviewConcession(c.id, true, c.requestedAmount, 'Dr. Alistair (Principal Office)', 'RC_PRINCIPAL');
                              flash(res.ok, res.ok ? `Approved ${c.requestNo} and credited ledger.` : res.error || '');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold"
                          >
                            Approve & Credit
                          </button>
                          <button
                            onClick={async () => {
                              if (financeApi.isConnected()) {
                                try { await financeApi.reviewConcessionRequest(c.id, false, 0, 'Criteria not met'); } catch {}
                              }
                              reviewConcession(c.id, false, 0, 'Dr. Alistair (Principal Office)', 'RC_PRINCIPAL', 'Criteria not met');
                            }}
                            className="px-2.5 py-1 rounded-lg border border-rose-200 text-rose-700 font-semibold"
                          >
                            Reject
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-2.5">
              <h4 className="text-sm font-bold text-ink-primary">Active Scholarship Schemes ({scholarshipSchemes.length})</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {scholarshipSchemes.map((s) => (
                  <div key={s.id} className="p-3 rounded-xl border border-line bg-surface-subtle/50">
                    <div className="font-bold text-ink-primary">{s.name}</div>
                    <div className="text-[10px] font-mono text-teal-700 mt-0.5">
                      {s.discountType === 'PERCENT' ? `${s.value}% Discount` : fmt(s.value)} • Utilized: {s.utilizedCount}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!selectedAccount) return;
              const sch = scholarshipSchemes.find((x) => x.id === concSchemeId);
              const reqPayload = {
                studentId: selectedAccount.studentId,
                schemeId: sch?.id,
                schemeName: sch?.name || 'Special Institution Concession',
                type: sch?.type || 'SPECIAL',
                requestedAmount: Number(concAmount) || 0,
                reason: concReason.trim() || 'Financial aid request',
                requestedBy: actorName,
              };
              requestConcession(reqPayload);
              if (financeApi.isConnected()) {
                void financeApi.createConcessionRequest(reqPayload).catch(() => {});
              }
              setConcReason('');
              flash(true, 'Concession request submitted for Principal/Trustee approval.');
            }}
            className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3 h-fit"
          >
            <h4 className="text-sm font-bold text-ink-primary">Request Fee Concession / Aid</h4>
            <div className="p-2.5 rounded-xl bg-surface-subtle border border-line">
              Scholar: <strong>{selectedAccount?.studentName}</strong> ({selectedAccount?.rollNo})
            </div>
            <select value={concSchemeId} onChange={(e) => setConcSchemeId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle">
              {scholarshipSchemes.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <input type="number" min={1} required value={concAmount} onChange={(e) => setConcAmount(e.target.value)} placeholder="Amount" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
            <textarea required value={concReason} onChange={(e) => setConcReason(e.target.value)} rows={3} placeholder="Justification & supporting document ref..." className="w-full p-2.5 rounded-xl border border-line bg-surface-subtle" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-teal-700 text-white font-semibold">
              Submit for Approval
            </button>
          </form>
        </div>
      )}

      {/* TAB 4: REFUNDS, CAUTION DEPOSITS & NO-DUES CLEARANCE */}
      {activeTab === 'refunds' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          <div className="lg:col-span-2 space-y-3">
            {refunds.map((r) => (
              <div key={r.id} className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-ink-primary text-sm">
                      {r.voucherNo} — {r.studentName} ({r.rollNo})
                    </div>
                    <div className="text-[11px] text-ink-secondary">
                      {r.refundType.replace(/_/g, ' ')} • Gross Deposit: <strong className="font-mono">{fmt(r.grossEligibleAmount)}</strong> • Deductions: <strong className="font-mono text-rose-600">{fmt(r.totalDeductions)}</strong> • Net Refund: <strong className="font-mono text-teal-700">{fmt(r.netRefundAmount)}</strong>
                    </div>
                    <div className="text-[10px] text-ink-muted">
                      Mode: {r.payoutMode} • Bank: {r.bankBeneficiaryName} ({r.bankAccountMasked} / {r.bankIfsc})
                    </div>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${r.status === 'PAID' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
                    {r.status}
                  </span>
                </div>

                {/* No-Dues Clearance Matrix */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {r.noDuesItems.map((nd) => (
                    <button
                      key={nd.department}
                      type="button"
                      disabled={r.status === 'PAID'}
                      onClick={() => updateNoDuesDepartment(r.id, nd.department, !nd.cleared, nd.deductionAmount, nd.cleared ? 'Re-opened' : 'No dues verified', actorName)}
                      className={`p-2 rounded-xl border text-left transition ${
                        nd.cleared ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900' : 'bg-amber-50 border-amber-200 text-amber-900'
                      }`}
                    >
                      <div className="font-bold text-[10px]">{nd.department}</div>
                      <div className="text-[10px]">{nd.cleared ? 'Cleared ✓' : 'Pending'}</div>
                      {nd.deductionAmount > 0 && <div className="font-mono text-[10px] text-rose-700">-{fmt(nd.deductionAmount)}</div>}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-line">
                  {r.status === 'REQUESTED' && (
                    <button onClick={() => reviewAndPayRefund(r.id, 'VERIFY', actorName)} className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold">
                      Verify No-Dues
                    </button>
                  )}
                  {(r.status === 'VERIFIED' || r.status === 'REQUESTED') && (
                    <button
                      onClick={() => {
                        const res = reviewAndPayRefund(r.id, 'APPROVE', 'Dr. Alistair (Principal)');
                        flash(res.ok, res.ok ? `Approved ${r.voucherNo}.` : res.error || '');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold"
                    >
                      Principal Approve
                    </button>
                  )}
                  {r.status === 'APPROVED' && (
                    <button
                      onClick={() => {
                        const res = reviewAndPayRefund(r.id, 'PAY', actorName, `NEFT-${Date.now().toString().slice(-6)}`);
                        flash(res.ok, res.ok ? `Refund ${r.voucherNo} disbursed & GL posted.` : res.error || '');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold"
                    >
                      Disburse Refund & Post GL
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!selectedAccount) return;
              requestRefund({
                studentId: selectedAccount.studentId,
                refundType: rfdType,
                grossEligibleAmount: Number(rfdAmount) || 0,
                payoutMode: 'NEFT',
                requestedBy: actorName,
              });
              flash(true, 'Created Caution Deposit / Refund Voucher with multi-department No-Dues checklist.');
            }}
            className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3 h-fit"
          >
            <h4 className="text-sm font-bold text-ink-primary">Initiate Refund / Deposit Release</h4>
            <div className="p-2.5 rounded-xl bg-surface-subtle border border-line">
              Scholar: <strong>{selectedAccount?.studentName}</strong> • Held: <strong className="font-mono">{fmt(selectedAccount?.securityDepositHeld || 0)}</strong>
            </div>
            <select value={rfdType} onChange={(e) => setRfdType(e.target.value as typeof rfdType)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle">
              <option value="SECURITY_DEPOSIT">Hostel Security Deposit Return</option>
              <option value="CAUTION_MONEY">College Caution Money Refund</option>
              <option value="EXCESS_PAYMENT">Excess Payment Refund</option>
              <option value="HOSTEL_EXIT">Hostel Exit Settlement</option>
            </select>
            <input type="number" min={1} required value={rfdAmount} onChange={(e) => setRfdAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-teal-700 text-white font-semibold">
              Create Refund & No-Dues Voucher
            </button>
          </form>
        </div>
      )}

      {showCollectModal && (
        <FeeCollectionModal initialStudentId={selectedAccount?.studentId} onClose={() => setShowCollectModal(false)} />
      )}
      {receiptToPrint && <ReceiptPrintModal payment={receiptToPrint} onClose={() => setPrintReceiptId(null)} />}
    </FinanceShell>
  );
}

export default function StudentFinanceAccountsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-ink-muted">Loading student financial accounts...</div>}>
      <StudentFinanceAccountsContent />
    </Suspense>
  );
}
