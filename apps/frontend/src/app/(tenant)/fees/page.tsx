'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  CreditCard,
  FileText,
  Layers,
  Plus,
  Printer,
  Settings2,
} from 'lucide-react';
import {
  FeeHeadCategory,
  FeeFrequency,
  IFeeInvoice,
  roundMoney,
  validateInstallmentSchedule,
} from '@businessos/shared';
import { financeApi } from '@/lib/finance-api';
import { useFinanceStore } from '@/store/finance-store';
import { FinanceShell, useFinanceContext } from '@/components/finance/FinanceShell';
import { FeeCollectionModal } from '@/components/finance/FeeCollectionModal';

type Tab = 'invoices' | 'plans' | 'heads' | 'batch' | 'template';

export default function UnifiedFeesManagementPage() {
  const { isResidentialCollege, currency, institutionName, fmt, actorName } = useFinanceContext();
  const {
    accounts,
    schoolAccounts,
    feeHeads,
    feePlans,
    invoices,
    settings,
    upsertFeeHead,
    toggleFeeHeadActive,
    createFeePlan,
    createNewPlanVersion,
    generateBatchInvoices,
    cancelDraftOrUnpaidInvoice,
  } = useFinanceStore();

  const [activeTab, setActiveTab] = useState<Tab>('invoices');
  const [showCollectModal, setShowCollectModal] = useState(false);
  const [collectStudentId, setCollectStudentId] = useState<string | undefined>(undefined);
  const [invSearch, setInvSearch] = useState('');
  const [invStatusFilter, setInvStatusFilter] = useState<'ALL' | 'PAID' | 'PARTIAL' | 'ISSUED' | 'OVERDUE' | 'CANCELLED'>('ALL');
  const [invPage, setInvPage] = useState(1);
  const PAGE_SIZE = 20;

  // Fee Head Form
  const [fhCode, setFhCode] = useState('');
  const [fhName, setFhName] = useState('');
  const [fhCategory, setFhCategory] = useState<FeeHeadCategory>('ACADEMIC');
  const [fhFreq, setFhFreq] = useState<FeeFrequency>('ANNUAL');
  const [fhAmt, setFhAmt] = useState('5000');
  const [fhRefundable, setFhRefundable] = useState(false);
  const [fhTaxPct, setFhTaxPct] = useState('0');
  const [fhFeedback, setFhFeedback] = useState('');

  // Fee Plan Form
  const [fpCode, setFpCode] = useState('FP-2026-CUSTOM');
  const [fpName, setFpName] = useState('');
  const [fpStream, setFpStream] = useState<'SCIENCE' | 'COMMERCE' | 'ARTS' | 'ALL'>('SCIENCE');
  const [fpScholarType, setFpScholarType] = useState<'HOSTELLER' | 'DAY_SCHOLAR' | 'ALL'>('HOSTELLER');
  const [fpSelectedHeads, setFpSelectedHeads] = useState<Record<string, number>>({
    'fh-tuition': 65000,
    'fh-hostel': 54000,
    'fh-mess': 42000,
  });
  const [fpInst1, setFpInst1] = useState('50');
  const [fpInst2, setFpInst2] = useState('50');
  const [fpFeedback, setFpFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Batch Generator Form
  const [batchCycleKey, setBatchCycleKey] = useState('AY-2026-27-TERM-2-EXAM');
  const [batchTermLabel, setBatchTermLabel] = useState('Half-Yearly Examination & Lab Fee (Nov 2026)');
  const [batchStream, setBatchStream] = useState<'ALL' | 'SCIENCE' | 'COMMERCE' | 'ARTS'>('ALL');
  const [batchScholarType, setBatchScholarType] = useState<'ALL' | 'HOSTELLER' | 'DAY_SCHOLAR'>('ALL');
  const [batchFeeHeadId, setBatchFeeHeadId] = useState('fh-exam');
  const [batchCustomAmt, setBatchCustomAmt] = useState('4500');
  const [batchDueDate, setBatchDueDate] = useState('2026-12-10');
  const [batchFeedback, setBatchFeedback] = useState<string | null>(null);

  // Invoice Print Preview
  const [previewInv, setPreviewInv] = useState<IFeeInvoice | null>(invoices[0] || null);
  const [tplShowLogo, setTplShowLogo] = useState(true);
  const [tplShowQr, setTplShowQr] = useState(true);
  const [tplFooter, setTplFooter] = useState('Pay online via Parent Portal UPI or Campus Bursar Counter. Late fine applies after due date.');

  const activeAccounts = isResidentialCollege ? accounts : schoolAccounts;

  const summary = useMemo(() => {
    const billed = roundMoney(activeAccounts.reduce((s, a) => s + a.totalBilled, 0));
    const collected = roundMoney(activeAccounts.reduce((s, a) => s + a.totalCollected, 0));
    const outstanding = roundMoney(activeAccounts.reduce((s, a) => s + a.totalOutstanding, 0));
    const rate = billed > 0 ? roundMoney((collected / billed) * 100) : 0;
    return { billed, collected, outstanding, rate };
  }, [activeAccounts]);

  const filteredInvoices = useMemo(() => {
    const q = invSearch.trim().toLowerCase();
    return invoices.filter((i) => {
      if (invStatusFilter !== 'ALL' && i.status !== invStatusFilter) return false;
      if (q && !i.invoiceNo.toLowerCase().includes(q) && !i.studentName.toLowerCase().includes(q) && !i.rollNo.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [invoices, invSearch, invStatusFilter]);

  const pagedInvoices = useMemo(() => {
    const start = (invPage - 1) * PAGE_SIZE;
    return filteredInvoices.slice(start, start + PAGE_SIZE);
  }, [filteredInvoices, invPage]);

  const batchPreview = useMemo(() => {
    const matched = accounts.filter((a) => {
      if (batchStream !== 'ALL' && a.stream !== batchStream) return false;
      if (batchScholarType === 'HOSTELLER' && !a.isHosteller) return false;
      if (batchScholarType === 'DAY_SCHOLAR' && a.isHosteller) return false;
      return true;
    });
    const alreadyBilledCount = matched.filter((a) =>
      invoices.some((i) => i.studentId === a.studentId && i.cycleKey === batchCycleKey && i.status !== 'CANCELLED')
    ).length;
    const toGenerateCount = matched.length - alreadyBilledCount;
    const unitAmt = Number(batchCustomAmt) || 0;
    const fh = feeHeads.find((h) => h.id === batchFeeHeadId);
    const taxAmt = fh?.taxApplicable ? roundMoney((unitAmt * fh.taxRatePct) / 100) : 0;
    const netPerStudent = roundMoney(unitAmt + taxAmt);
    return {
      totalMatched: matched.length,
      alreadyBilledCount,
      toGenerateCount,
      netTotal: roundMoney(toGenerateCount * netPerStudent),
      netPerStudent,
    };
  }, [accounts, invoices, batchStream, batchScholarType, batchCycleKey, batchCustomAmt, batchFeeHeadId, feeHeads]);

  const handleAddFeeHead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fhCode.trim() || !fhName.trim()) return;
    const headPayload = {
      code: fhCode.trim().toUpperCase(),
      name: fhName.trim(),
      category: fhCategory,
      frequency: fhFreq,
      defaultAmount: Number(fhAmt) || 0,
      refundable: fhRefundable,
      mandatory: false,
      taxApplicable: Number(fhTaxPct) > 0,
      taxRatePct: Number(fhTaxPct) || 0,
      effectiveFrom: new Date().toISOString().slice(0, 10),
      applicableClasses: ['1st Year', '2nd Year'],
      applicableStreams: ['SCIENCE', 'COMMERCE', 'ARTS'],
      applicableHostelTypes: ['ALL'] as ('BOYS' | 'GIRLS' | 'DAY_SCHOLAR' | 'ALL')[],
      glAccountId: fhCategory === 'DEPOSIT' ? 'gl-sec-dep' : fhCategory === 'MESS' ? 'gl-inc-mess' : fhCategory === 'RESIDENTIAL' ? 'gl-inc-hostel' : 'gl-inc-tuition',
      active: true,
    };
    upsertFeeHead(headPayload, actorName);
    if (financeApi.isConnected()) {
      void financeApi.upsertFeeHead(headPayload).catch(() => {});
    }
    setFhCode('');
    setFhName('');
    setFhFeedback('Saved Fee Head into institutional catalog.');
    setTimeout(() => setFhFeedback(''), 3000);
  };

  const handleCreatePlan = (e: React.FormEvent) => {
    e.preventDefault();
    const items = Object.entries(fpSelectedHeads)
      .filter(([, amt]) => amt > 0)
      .map(([fhId, amt]) => {
        const fh = feeHeads.find((h) => h.id === fhId)!;
        return {
          feeHeadId: fh.id,
          feeHeadCode: fh.code,
          feeHeadName: fh.name,
          category: fh.category,
          amount: amt,
          taxRatePct: fh.taxRatePct,
          mandatory: fh.mandatory,
          refundable: fh.refundable,
        };
      });
    const total = roundMoney(items.reduce((s, x) => s + x.amount, 0));
    const installments = [
      { id: 'i1', label: 'Installment 1', sequence: 1, dueDate: '2026-06-30', graceDays: 10, mode: 'PERCENT' as const, value: Number(fpInst1) || 0 },
      { id: 'i2', label: 'Installment 2', sequence: 2, dueDate: '2026-11-30', graceDays: 10, mode: 'PERCENT' as const, value: Number(fpInst2) || 0 },
    ];
    const check = validateInstallmentSchedule(total, installments);
    if (!check.valid) {
      setFpFeedback({ ok: false, msg: check.error || 'Installment percentages must sum to 100%.' });
      return;
    }
    const planPayload = {
      code: fpCode.trim().toUpperCase(),
      name: fpName.trim() || `${fpStream} ${fpScholarType} Custom Plan`,
      academicYear: settings.academicYear,
      status: 'ACTIVE' as const,
      currency,
      applicableStream: fpStream,
      applicableClassOrYear: 'ALL',
      scholarType: fpScholarType,
      installmentFrequency: 'SEMESTER' as const,
      items,
      totalAnnualAmount: total,
      installments,
      lateFineRule: { enabled: true, mode: 'FLAT' as const, amount: 500, maxCap: 1500, graceDays: 10 },
      earlyPaymentDiscountPct: 2,
      effectiveFrom: new Date().toISOString().slice(0, 10),
      createdBy: actorName,
    };
    const res = createFeePlan(planPayload);
    if (res.ok && financeApi.isConnected()) {
      void financeApi.upsertFeePlan(planPayload).catch(() => {});
    }
    if (!res.ok) {
      setFpFeedback({ ok: false, msg: res.error || 'Error creating fee plan' });
      return;
    }
    setFpName('');
    setFpFeedback({ ok: true, msg: 'Created new Fee Structure Plan.' });
  };

  const handleRunBatch = (e: React.FormEvent) => {
    e.preventDefault();
    const res = generateBatchInvoices({
      cycleKey: batchCycleKey.trim(),
      termLabel: batchTermLabel.trim(),
      customLineItems: [{ feeHeadId: batchFeeHeadId, amount: Number(batchCustomAmt) || 0 }],
      issueDate: new Date().toISOString().slice(0, 10),
      dueDate: batchDueDate,
      streamFilter: batchStream,
      scholarType: batchScholarType,
      hostelBlockId: 'ALL',
      actor: actorName,
    });
    if (!res.ok) {
      setBatchFeedback(res.error || 'Failed to generate batch');
      return;
    }
    setBatchFeedback(`Generated ${res.createdCount} invoices. Skipped ${res.skippedCount} duplicate-cycle students.`);
  };

  return (
    <FinanceShell
      title="Fee Structures, Plans & Batch Invoicing"
      subtitle="Configurable fee heads, stream/hostel plans, versioned rules, idempotent batch invoice generation & print templates"
      activeSectionLabel="STUDENT BILLING"
      quickAction={
        <button
          onClick={() => setShowCollectModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold shadow-xs transition"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Record Receipt</span>
        </button>
      }
    >
      {/* 4 LIVE SUMMARY CARDS (ZERO USD MOCKS FOR RESIDENTIAL COLLEGE) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-[11px] font-semibold uppercase text-ink-secondary">Total Billed Fees</span>
          <div className="text-xl font-bold font-mono tabular-nums text-ink-primary mt-1">{fmt(summary.billed)}</div>
          <span className="text-[11px] text-ink-muted">{invoices.length} invoices issued</span>
        </div>
        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-[11px] font-semibold uppercase text-ink-secondary">Collected to Date</span>
          <div className="text-xl font-bold font-mono tabular-nums text-emerald-700 mt-1">{fmt(summary.collected)}</div>
          <span className="text-[11px] text-emerald-700 font-semibold">{summary.rate}% realization</span>
        </div>
        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-[11px] font-semibold uppercase text-ink-secondary">Pending Balances</span>
          <div className="text-xl font-bold font-mono tabular-nums text-rose-600 mt-1">{fmt(summary.outstanding)}</div>
          <span className="text-[11px] text-amber-700 font-semibold">Across {activeAccounts.filter((a) => a.totalOutstanding > 0).length} accounts</span>
        </div>
        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-[11px] font-semibold uppercase text-ink-secondary">Active Fee Plans</span>
          <div className="text-xl font-bold font-mono text-ink-primary mt-1">{feePlans.filter((p) => p.status === 'ACTIVE').length} Plans</div>
          <span className="text-[11px] text-ink-muted">{feeHeads.filter((h) => h.active).length} active fee heads</span>
        </div>
      </div>

      {/* SECTION TABS */}
      <div className="flex items-center gap-1.5 overflow-x-auto bg-surface-card p-1.5 rounded-2xl border border-line shadow-card text-xs">
        {[
          { id: 'invoices' as const, label: `Invoices Registry (${filteredInvoices.length})` },
          { id: 'batch' as const, label: 'Batch Invoice Generator' },
          { id: 'plans' as const, label: `Fee Plans & Versions (${feePlans.length})` },
          { id: 'heads' as const, label: `Fee Heads Catalog (${feeHeads.length})` },
          { id: 'template' as const, label: 'Invoice Print Template' },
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

      {/* TAB 1: INVOICES REGISTRY */}
      {activeTab === 'invoices' && (
        <div className="bg-surface-card border border-line rounded-2xl overflow-hidden shadow-card">
          <div className="p-4 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface-subtle text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={invSearch}
                onChange={(e) => {
                  setInvSearch(e.target.value);
                  setInvPage(1);
                }}
                placeholder="Search invoice #, student or roll..."
                className="px-3 py-1.5 rounded-xl border border-line bg-surface-card text-ink-primary w-64"
              />
              <select
                value={invStatusFilter}
                onChange={(e) => {
                  setInvStatusFilter(e.target.value as typeof invStatusFilter);
                  setInvPage(1);
                }}
                className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-card font-semibold"
              >
                <option value="ALL">All Statuses</option>
                <option value="ISSUED">Issued</option>
                <option value="PARTIAL">Partial</option>
                <option value="PAID">Paid</option>
                <option value="OVERDUE">Overdue</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
            <div className="text-ink-muted font-mono">
              Page {invPage} of {Math.max(1, Math.ceil(filteredInvoices.length / PAGE_SIZE))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-surface-card border-b border-line text-ink-muted uppercase font-mono text-[10px]">
                  <th className="py-3 px-4">Invoice #</th>
                  <th className="py-3 px-4">Student & Roll</th>
                  <th className="py-3 px-4">Term / Cycle</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4 text-right">Paid</th>
                  <th className="py-3 px-4 text-right">Balance</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {pagedInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-surface-subtle/50">
                    <td className="py-3 px-4 font-mono font-bold text-teal-800">{inv.invoiceNo}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-ink-primary">{inv.studentName}</div>
                      <div className="text-[10px] font-mono text-ink-muted">{inv.rollNo}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-ink-primary">{inv.termLabel}</div>
                      <div className="text-[10px] font-mono text-ink-muted">{inv.cycleKey}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-ink-secondary">{inv.dueDate}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold">{fmt(inv.totalAmount)}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 font-semibold">{fmt(inv.paidAmount)}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-rose-600">{fmt(inv.balanceAmount)}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          inv.status === 'PAID'
                            ? 'bg-emerald-50 text-emerald-700'
                            : inv.status === 'PARTIAL'
                            ? 'bg-amber-50 text-amber-700'
                            : inv.status === 'CANCELLED'
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {inv.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {inv.balanceAmount > 0 && inv.status !== 'CANCELLED' && (
                          <button
                            onClick={() => {
                              setCollectStudentId(inv.studentId);
                              setShowCollectModal(true);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-semibold text-[11px]"
                          >
                            Collect
                          </button>
                        )}
                        <button
                          onClick={() => {
                            setPreviewInv(inv);
                            setActiveTab('template');
                          }}
                          className="px-2 py-1 rounded-lg border border-line bg-surface-card hover:bg-surface-subtle text-[11px]"
                        >
                          Preview
                        </button>
                        {inv.paidAmount === 0 && inv.status !== 'CANCELLED' && (
                          <button
                            onClick={() => {
                              cancelDraftOrUnpaidInvoice(inv.id, 'Administrative void', actorName);
                              if (financeApi.isConnected()) {
                                void financeApi.cancelInvoiceCreditNote(inv.id, 'Administrative Credit Note Void').catch(() => {});
                              }
                            }}
                            className="px-2 py-1 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-[11px]"
                          >
                            Void / CN
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-3 border-t border-line flex items-center justify-between text-xs bg-surface-subtle">
            <button
              disabled={invPage <= 1}
              onClick={() => setInvPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1 rounded-lg border border-line bg-surface-card disabled:opacity-40 font-semibold"
            >
              Previous
            </button>
            <span className="text-ink-muted">Showing {pagedInvoices.length} of {filteredInvoices.length}</span>
            <button
              disabled={invPage * PAGE_SIZE >= filteredInvoices.length}
              onClick={() => setInvPage((p) => p + 1)}
              className="px-3 py-1 rounded-lg border border-line bg-surface-card disabled:opacity-40 font-semibold"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: BATCH INVOICE GENERATOR WITH DRY-RUN PREVIEW & DUPLICATE GUARD */}
      {activeTab === 'batch' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          <form onSubmit={handleRunBatch} className="lg:col-span-2 bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-4">
            <h3 className="text-sm font-bold text-ink-primary">Batch Invoice Generator (Idempotent Cycle Lock)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-ink-secondary font-semibold block mb-1">Unique Billing Cycle Key</label>
                <input
                  type="text"
                  required
                  value={batchCycleKey}
                  onChange={(e) => setBatchCycleKey(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono"
                />
              </div>
              <div>
                <label className="text-ink-secondary font-semibold block mb-1">Invoice Term Label</label>
                <input
                  type="text"
                  required
                  value={batchTermLabel}
                  onChange={(e) => setBatchTermLabel(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
                />
              </div>
              <div>
                <label className="text-ink-secondary font-semibold block mb-1">Stream Scope</label>
                <select value={batchStream} onChange={(e) => setBatchStream(e.target.value as typeof batchStream)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-semibold">
                  <option value="ALL">All Streams</option>
                  <option value="SCIENCE">Science</option>
                  <option value="COMMERCE">Commerce</option>
                  <option value="ARTS">Arts</option>
                </select>
              </div>
              <div>
                <label className="text-ink-secondary font-semibold block mb-1">Residence Filter</label>
                <select value={batchScholarType} onChange={(e) => setBatchScholarType(e.target.value as typeof batchScholarType)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-semibold">
                  <option value="ALL">All Scholars</option>
                  <option value="HOSTELLER">Hostellers Only</option>
                  <option value="DAY_SCHOLAR">Day Scholars Only</option>
                </select>
              </div>
              <div>
                <label className="text-ink-secondary font-semibold block mb-1">Fee Head to Demand</label>
                <select
                  value={batchFeeHeadId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setBatchFeeHeadId(id);
                    const fh = feeHeads.find((h) => h.id === id);
                    if (fh) setBatchCustomAmt(String(fh.defaultAmount));
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-semibold"
                >
                  {feeHeads.filter((h) => h.active).map((h) => (
                    <option key={h.id} value={h.id}>{h.code} — {h.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-ink-secondary font-semibold block mb-1">Amount</label>
                  <input type="number" min={1} required value={batchCustomAmt} onChange={(e) => setBatchCustomAmt(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono font-bold" />
                </div>
                <div>
                  <label className="text-ink-secondary font-semibold block mb-1">Due Date</label>
                  <input type="date" required value={batchDueDate} onChange={(e) => setBatchDueDate(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
                </div>
              </div>
            </div>

            {batchFeedback && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold">{batchFeedback}</div>
            )}

            <button type="submit" disabled={batchPreview.toGenerateCount === 0} className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-40 text-white font-semibold">
              Generate {batchPreview.toGenerateCount} Invoices & Post Receivables GL
            </button>
          </form>

          {/* Dry Run Preview Card */}
          <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
            <h4 className="text-sm font-bold text-ink-primary">Pre-Generation Dry-Run Preview</h4>
            <div className="space-y-2">
              <div className="flex justify-between py-1.5 border-b border-line">
                <span className="text-ink-secondary">Matching Cohort:</span>
                <span className="font-mono font-bold">{batchPreview.totalMatched} scholars</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-line">
                <span className="text-ink-secondary">Already Billed (Skipped):</span>
                <span className="font-mono font-bold text-amber-700">{batchPreview.alreadyBilledCount}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-line">
                <span className="text-ink-secondary">New Invoices to Issue:</span>
                <span className="font-mono font-bold text-teal-700">{batchPreview.toGenerateCount}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-line">
                <span className="text-ink-secondary">Net Per Scholar (incl. tax):</span>
                <span className="font-mono font-bold">{fmt(batchPreview.netPerStudent)}</span>
              </div>
              <div className="flex justify-between pt-2 text-sm font-bold">
                <span>Projected Total Demand:</span>
                <span className="font-mono text-teal-800">{fmt(batchPreview.netTotal)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: FEE PLANS & VERSIONING */}
      {activeTab === 'plans' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          <div className="lg:col-span-2 space-y-3">
            {feePlans.map((plan) => (
              <div key={plan.id} className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-teal-700">{plan.code}</span>
                      <span className="text-sm font-bold text-ink-primary">{plan.name}</span>
                      <span className="px-2 py-0.5 rounded-full bg-surface-subtle border border-line font-mono text-[10px]">
                        v{plan.version} • {plan.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-ink-muted mt-0.5">
                      Stream: {plan.applicableStream} • Residence: {plan.scholarType} • Effective: {plan.effectiveFrom}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-base font-bold font-mono tabular-nums text-ink-primary">{fmt(plan.totalAnnualAmount)}</div>
                    <button
                      onClick={() => createNewPlanVersion(plan.id, actorName)}
                      className="text-[11px] font-semibold text-teal-700 hover:underline inline-flex items-center gap-1 mt-0.5"
                    >
                      <Copy className="w-3 h-3" /> Clone New Version
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {plan.items.map((it) => (
                    <span key={it.feeHeadId} className="px-2 py-1 rounded-lg bg-surface-subtle border border-line text-[11px] font-mono">
                      {it.feeHeadCode}: {fmt(it.amount)}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleCreatePlan} className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3 h-fit">
            <h4 className="text-sm font-bold text-ink-primary">Create Fee Structure Plan</h4>
            <input type="text" required value={fpCode} onChange={(e) => setFpCode(e.target.value)} placeholder="Plan Code e.g. FP-2026-SCI-DAY" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
            <input type="text" required value={fpName} onChange={(e) => setFpName(e.target.value)} placeholder="Plan Title" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <div className="grid grid-cols-2 gap-2">
              <select value={fpStream} onChange={(e) => setFpStream(e.target.value as typeof fpStream)} className="px-3 py-2 rounded-xl border border-line bg-surface-subtle">
                <option value="SCIENCE">Science</option>
                <option value="COMMERCE">Commerce</option>
                <option value="ARTS">Arts</option>
                <option value="ALL">All Streams</option>
              </select>
              <select value={fpScholarType} onChange={(e) => setFpScholarType(e.target.value as typeof fpScholarType)} className="px-3 py-2 rounded-xl border border-line bg-surface-subtle">
                <option value="HOSTELLER">Hosteller</option>
                <option value="DAY_SCHOLAR">Day Scholar</option>
                <option value="ALL">All</option>
              </select>
            </div>
            <div className="space-y-1.5 max-h-40 overflow-y-auto border border-line rounded-xl p-2.5">
              {feeHeads.filter((h) => h.active).map((h) => (
                <div key={h.id} className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="truncate">{h.name}</span>
                  <input
                    type="number"
                    min={0}
                    value={fpSelectedHeads[h.id] ?? 0}
                    onChange={(e) => setFpSelectedHeads((p) => ({ ...p, [h.id]: Number(e.target.value) }))}
                    className="w-24 px-2 py-1 rounded border border-line bg-surface-subtle font-mono text-right"
                  />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-ink-muted block">Installment 1 (%)</label>
                <input type="number" value={fpInst1} onChange={(e) => setFpInst1(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-surface-subtle font-mono" />
              </div>
              <div>
                <label className="text-[10px] text-ink-muted block">Installment 2 (%)</label>
                <input type="number" value={fpInst2} onChange={(e) => setFpInst2(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-surface-subtle font-mono" />
              </div>
            </div>
            {fpFeedback && (
              <div className={`p-2 rounded-lg font-semibold ${fpFeedback.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                {fpFeedback.msg}
              </div>
            )}
            <button type="submit" className="w-full py-2.5 rounded-xl bg-teal-700 text-white font-semibold">
              Save Fee Plan
            </button>
          </form>
        </div>
      )}

      {/* TAB 4: FEE HEADS CATALOG */}
      {activeTab === 'heads' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          <div className="lg:col-span-2 bg-surface-card border border-line rounded-2xl overflow-hidden shadow-card">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-subtle border-b border-line text-[10px] uppercase font-mono text-ink-muted">
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Fee Head</th>
                  <th className="py-3 px-4">Category / Freq</th>
                  <th className="py-3 px-4 text-right">Default</th>
                  <th className="py-3 px-4">Rules</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {feeHeads.map((fh) => (
                  <tr key={fh.id}>
                    <td className="py-3 px-4 font-mono font-bold text-teal-700">{fh.code}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-ink-primary">{fh.name}</div>
                      <div className="text-[10px] text-ink-muted">{fh.description}</div>
                    </td>
                    <td className="py-3 px-4">{fh.category} • {fh.frequency}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold">{fmt(fh.defaultAmount)}</td>
                    <td className="py-3 px-4 text-[10px]">
                      {fh.refundable ? 'Refundable' : 'Non-Ref'} • {fh.taxApplicable ? `GST ${fh.taxRatePct}%` : 'Exempt'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => toggleFeeHeadActive(fh.id)}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${fh.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}
                      >
                        {fh.active ? 'ACTIVE' : 'INACTIVE'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <form onSubmit={handleAddFeeHead} className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3 h-fit">
            <h4 className="text-sm font-bold text-ink-primary">Add Custom Fee Head</h4>
            <input type="text" required value={fhCode} onChange={(e) => setFhCode(e.target.value)} placeholder="Code e.g. LIB" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
            <input type="text" required value={fhName} onChange={(e) => setFhName(e.target.value)} placeholder="Fee Head Name" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <div className="grid grid-cols-2 gap-2">
              <select value={fhCategory} onChange={(e) => setFhCategory(e.target.value as FeeHeadCategory)} className="px-3 py-2 rounded-xl border border-line bg-surface-subtle">
                <option value="ACADEMIC">Academic</option>
                <option value="RESIDENTIAL">Hostel / Residential</option>
                <option value="MESS">Mess</option>
                <option value="EXAMINATION">Examination</option>
                <option value="DEPOSIT">Security Deposit</option>
                <option value="TRANSPORT">Transport</option>
                <option value="FINE">Fine / Penalty</option>
              </select>
              <select value={fhFreq} onChange={(e) => setFhFreq(e.target.value as FeeFrequency)} className="px-3 py-2 rounded-xl border border-line bg-surface-subtle">
                <option value="ANNUAL">Annual</option>
                <option value="SEMESTER">Semester</option>
                <option value="MONTHLY">Monthly</option>
                <option value="ONE_TIME">One Time</option>
                <option value="AD_HOC">Ad Hoc</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" min={0} value={fhAmt} onChange={(e) => setFhAmt(e.target.value)} placeholder="Amount" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
              <input type="number" min={0} max={28} value={fhTaxPct} onChange={(e) => setFhTaxPct(e.target.value)} placeholder="GST %" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
            </div>
            <label className="flex items-center gap-2 text-ink-secondary">
              <input type="checkbox" checked={fhRefundable} onChange={(e) => setFhRefundable(e.target.checked)} />
              <span>Refundable Caution/Security Head</span>
            </label>
            {fhFeedback && <div className="text-emerald-700 font-semibold">{fhFeedback}</div>}
            <button type="submit" className="w-full py-2.5 rounded-xl bg-teal-700 text-white font-semibold">
              Add Fee Head
            </button>
          </form>
        </div>
      )}

      {/* TAB 5: CUSTOMIZABLE INVOICE TEMPLATE & PRINT */}
      {activeTab === 'template' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3 h-fit">
            <h4 className="text-sm font-bold text-ink-primary flex items-center gap-1.5">
              <Settings2 className="w-4 h-4 text-teal-700" />
              <span>Invoice Template Configuration</span>
            </h4>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={tplShowLogo} onChange={(e) => setTplShowLogo(e.target.checked)} />
              <span>Show Institutional Emblem & Address</span>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={tplShowQr} onChange={(e) => setTplShowQr(e.target.checked)} />
              <span>Show Campus UPI QR Payment Block</span>
            </label>
            <div>
              <label className="font-semibold text-ink-secondary block mb-1">Terms / Footer Note</label>
              <textarea value={tplFooter} onChange={(e) => setTplFooter(e.target.value)} rows={3} className="w-full p-2.5 rounded-xl border border-line bg-surface-subtle" />
            </div>
            <button onClick={() => typeof window !== 'undefined' && window.print()} className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-semibold inline-flex items-center justify-center gap-1.5">
              <Printer className="w-3.5 h-3.5" /> Print Invoice PDF
            </button>
          </div>

          <div className="lg:col-span-2 bg-white text-slate-900 border border-slate-200 rounded-2xl p-6 shadow-card space-y-4">
            {previewInv ? (
              <>
                <div className="flex justify-between items-start border-b border-slate-200 pb-4">
                  <div>
                    {tplShowLogo && <div className="text-lg font-bold">{institutionName}</div>}
                    <div className="text-[11px] text-slate-500">{settings.address}</div>
                    {settings.taxConfig.gstEnabled && <div className="text-[10px] font-mono text-slate-500">GSTIN: {settings.taxConfig.gstin}</div>}
                  </div>
                  <div className="text-right font-mono">
                    <div className="text-xs font-bold text-teal-800">FEE INVOICE</div>
                    <div className="text-sm font-bold">{previewInv.invoiceNo}</div>
                    <div className="text-[10px] text-slate-500">Due: {previewInv.dueDate}</div>
                  </div>
                </div>
                <div className="flex justify-between text-xs">
                  <div>
                    <span className="text-slate-500">Billed To:</span> <strong>{previewInv.studentName}</strong> ({previewInv.rollNo})
                  </div>
                  <div>{previewInv.termLabel}</div>
                </div>
                <table className="w-full text-xs border-t border-b border-slate-200">
                  <thead>
                    <tr className="text-[10px] uppercase text-slate-500 border-b border-slate-200">
                      <th className="py-2 text-left">Fee Head</th>
                      <th className="py-2 text-right">Amount</th>
                      <th className="py-2 text-right">Paid</th>
                      <th className="py-2 text-right">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {previewInv.lineItems.map((li) => (
                      <tr key={li.id}>
                        <td className="py-2">{li.feeHeadName}</td>
                        <td className="py-2 text-right font-mono tabular-nums">{fmt(li.netAmount)}</td>
                        <td className="py-2 text-right font-mono tabular-nums text-emerald-700">{fmt(li.paidAmount)}</td>
                        <td className="py-2 text-right font-mono tabular-nums font-bold">{fmt(li.balanceAmount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="flex items-center justify-between pt-2">
                  <div className="text-[10px] text-slate-500 max-w-md">{tplFooter}</div>
                  {tplShowQr && (
                    <div className="text-right font-mono text-[10px] text-teal-800">
                      UPI: {settings.upiVpa}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="text-center py-8 text-slate-500">Select an invoice from the registry to preview.</div>
            )}
          </div>
        </div>
      )}

      {showCollectModal && (
        <FeeCollectionModal initialStudentId={collectStudentId} onClose={() => setShowCollectModal(false)} />
      )}
    </FinanceShell>
  );
}
