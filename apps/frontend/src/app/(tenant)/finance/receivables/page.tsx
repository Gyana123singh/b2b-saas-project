'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Mail,
  MessageSquareWarning,
  Send,
  TrendingUp,
} from 'lucide-react';
import { computeAccountsReceivableAnalytics, computeReceivablesAgeing, IFeeDispute, roundMoney } from '@businessos/shared';
import { financeApi } from '@/lib/finance-api';
import { useFinanceStore } from '@/store/finance-store';
import { FinanceShell, useFinanceContext } from '@/components/finance/FinanceShell';
import { FeeCollectionModal } from '@/components/finance/FeeCollectionModal';

export default function ReceivablesAndDunningPage() {
  const { isResidentialCollege, fmt, actorName } = useFinanceContext();
  const {
    accounts,
    schoolAccounts,
    invoices,
    payments,
    bankStatementLines,
    dunningLogs,
    collectionFollowUps,
    feeDisputes,
    sendDunningReminders,
    manualMatchBankLine,
    addCollectionFollowUp,
    updateCommitmentStatus,
    createFeeDispute,
    resolveFeeDispute,
    hydrateReceivablesFromBackend,
  } = useFinanceStore();

  const [streamFilter, setStreamFilter] = useState<'ALL' | 'SCIENCE' | 'COMMERCE' | 'ARTS'>('ALL');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [channel, setChannel] = useState<'WHATSAPP' | 'SMS' | 'EMAIL' | 'PORTAL'>('WHATSAPP');
  const [collectId, setCollectId] = useState<string | null>(null);
  const [dunningFeedback, setDunningFeedback] = useState('');

  // Commitment & Follow-up Form
  const [flwStudentId, setFlwStudentId] = useState('');
  const [flwChannel, setFlwChannel] = useState<'CALL' | 'WHATSAPP' | 'SMS' | 'EMAIL' | 'IN_PERSON'>('CALL');
  const [flwContact, setFlwContact] = useState('Parent / Guardian');
  const [flwPromiseDate, setFlwPromiseDate] = useState('');
  const [flwPromiseAmt, setFlwPromiseAmt] = useState('');
  const [flwNotes, setFlwNotes] = useState('');

  // Fee Dispute Form
  const [dspStudentId, setDspStudentId] = useState('');
  const [dspCategory, setDspCategory] = useState<IFeeDispute['category']>('WRONG_FEE_HEAD');
  const [dspAmt, setDspAmt] = useState('5000');
  const [dspReason, setDspReason] = useState('');

  const asOfDate = useMemo(() => new Date().toISOString().slice(0, 10), []);

  useEffect(() => {
    let cancelled = false;
    if (!financeApi.isConnected()) return;
    (async () => {
      try {
        const overview = await financeApi.fetchReceivablesOverview();
        if (!cancelled && overview) {
          hydrateReceivablesFromBackend({
            followUps: overview.followUps,
            disputes: overview.disputes,
          });
        }
      } catch {
        // Keep local store offline
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrateReceivablesFromBackend]);

  const activeList = isResidentialCollege ? accounts : schoolAccounts;
  const defaulters = useMemo(
    () =>
      activeList
        .filter((a) => a.totalOutstanding > 0 && (streamFilter === 'ALL' || a.stream === streamFilter))
        .sort((a, b) => b.totalOutstanding - a.totalOutstanding),
    [activeList, streamFilter]
  );

  const ageing = useMemo(() => computeReceivablesAgeing(invoices, asOfDate), [invoices, asOfDate]);
  const analytics = useMemo(
    () => computeAccountsReceivableAnalytics({ accounts: activeList, invoices, payments, asOfDate }),
    [activeList, invoices, payments, asOfDate]
  );
  const unidentifiedCredits = useMemo(
    () => bankStatementLines.filter((l) => l.matchStatus === 'UNIDENTIFIED_SUSPENSE'),
    [bankStatementLines]
  );

  const forecastNext30 = useMemo(() => {
    const dueNext = roundMoney(defaulters.slice(0, 60).reduce((s, a) => s + a.totalOutstanding * 0.45, 0));
    return { expected: dueNext, low: roundMoney(dueNext * 0.8), high: roundMoney(dueNext * 1.15) };
  }, [defaulters]);

  const toggleSelect = (sid: string) => {
    setSelectedIds((p) => (p.includes(sid) ? p.filter((x) => x !== sid) : [...p, sid]));
  };

  const handleBulkDunning = () => {
    const targets = selectedIds.length > 0 ? selectedIds : defaulters.slice(0, 25).map((d) => d.studentId);
    const count = sendDunningReminders(targets, channel, actorName);
    setDunningFeedback(`Dispatched ${count} ${channel} payment reminders.`);
    setSelectedIds([]);
    setTimeout(() => setDunningFeedback(''), 4000);
  };

  return (
    <FinanceShell
      title="Income Register, Receivables Ageing & Defaulter Dunning"
      subtitle="Debtors ageing buckets, automated parent reminders, collection forecast & unidentified bank credit resolution"
      activeSectionLabel="INCOME & RECEIVABLES"
    >
      {/* RECEIVABLES KPI SUMMARY */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
        <div className="bg-surface-card border border-line p-3.5 rounded-2xl shadow-card">
          <span className="text-[10px] uppercase font-semibold text-ink-muted">Total Billed</span>
          <div className="text-base font-bold font-mono tabular-nums mt-1">{fmt(analytics.totalBilled)}</div>
          <span className="text-[10px] text-ink-secondary">{activeList.length} accounts</span>
        </div>
        <div className="bg-surface-card border border-line p-3.5 rounded-2xl shadow-card">
          <span className="text-[10px] uppercase font-semibold text-ink-muted">Total Collected</span>
          <div className="text-base font-bold font-mono tabular-nums text-emerald-700 mt-1">{fmt(analytics.totalCollected)}</div>
          <span className="text-[10px] text-emerald-700">{analytics.collectionPct}% recovered</span>
        </div>
        <div className="bg-surface-card border border-line p-3.5 rounded-2xl shadow-card">
          <span className="text-[10px] uppercase font-semibold text-ink-muted">Outstanding Fees</span>
          <div className="text-base font-bold font-mono tabular-nums text-amber-700 mt-1">{fmt(analytics.outstandingFees)}</div>
          <span className="text-[10px] text-ink-secondary">{defaulters.length} pending</span>
        </div>
        <div className="bg-surface-card border border-line p-3.5 rounded-2xl shadow-card">
          <span className="text-[10px] uppercase font-semibold text-ink-muted">Overdue Amount</span>
          <div className="text-base font-bold font-mono tabular-nums text-rose-700 mt-1">{fmt(analytics.overdueFees)}</div>
          <span className="text-[10px] text-rose-700">Action required</span>
        </div>
        <div className="bg-surface-card border border-line p-3.5 rounded-2xl shadow-card">
          <span className="text-[10px] uppercase font-semibold text-ink-muted">Collection Efficiency</span>
          <div className="text-base font-bold font-mono tabular-nums text-teal-700 mt-1">{analytics.collectionEfficiencyPct}%</div>
          <span className="text-[10px] text-ink-muted">Avg delay: {analytics.avgCollectionDelayDays}d</span>
        </div>
        <div className="bg-surface-card border border-line p-3.5 rounded-2xl shadow-card">
          <span className="text-[10px] uppercase font-semibold text-ink-muted">30-Day Forecast</span>
          <div className="text-base font-bold font-mono tabular-nums text-teal-700 mt-1">{fmt(forecastNext30.expected)}</div>
          <span className="text-[10px] text-ink-muted">{fmt(forecastNext30.low)} – {fmt(forecastNext30.high)}</span>
        </div>
      </div>

      {/* SPEC 6-BUCKET AGEING BREAKDOWN */}
      <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card text-xs space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="font-bold text-ink-primary">Invoice Ageing Buckets (As of {asOfDate})</span>
          <span className="font-mono font-bold text-teal-800">Open Invoice Total: {fmt(ageing.total)}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 font-mono tabular-nums">
          {[
            { label: 'Not Due', val: ageing.current, cls: 'text-emerald-700 bg-emerald-50/70 border-emerald-200' },
            { label: '1–30 Days', val: ageing.days1To30, cls: 'text-amber-800 bg-amber-50/70 border-amber-200' },
            { label: '31–60 Days', val: ageing.days31To60, cls: 'text-orange-800 bg-orange-50/70 border-orange-200' },
            { label: '61–90 Days', val: ageing.days61To90, cls: 'text-rose-700 bg-rose-50/70 border-rose-200' },
            { label: '91–180 Days', val: ageing.days91To180, cls: 'text-rose-800 bg-rose-100/70 border-rose-300' },
            { label: 'Above 180 Days', val: ageing.days180Plus, cls: 'text-red-900 bg-red-100 border-red-300' },
          ].map((b) => (
            <div key={b.label} className={`p-3 rounded-xl border ${b.cls}`}>
              <span className="text-[10px] font-sans uppercase font-bold block opacity-80">{b.label}</span>
              <strong className="text-sm mt-0.5 block">{fmt(b.val)}</strong>
            </div>
          ))}
        </div>
      </div>

      {/* CLASS-WISE & STREAM-WISE RECEIVABLES */}
      <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card text-xs space-y-2.5">
        <h3 className="text-sm font-bold text-ink-primary">Class & Stream Receivable Breakdown</h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-line text-[10px] uppercase font-mono text-ink-muted">
                  <th className="py-2 pr-3">Class / Year</th>
                  <th className="py-2 pr-3 text-right">Scholars</th>
                  <th className="py-2 pr-3 text-right">Billed</th>
                  <th className="py-2 pr-3 text-right">Collected</th>
                  <th className="py-2 text-right">Outstanding</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line font-mono tabular-nums">
                {analytics.byClass.map((row) => (
                  <tr key={row.segment}>
                    <td className="py-2 pr-3 font-sans font-semibold">{row.segment}</td>
                    <td className="py-2 pr-3 text-right">{row.studentsCount}</td>
                    <td className="py-2 pr-3 text-right">{fmt(row.totalBilled)}</td>
                    <td className="py-2 pr-3 text-right text-emerald-700">{fmt(row.totalCollected)}</td>
                    <td className="py-2 text-right font-bold text-rose-700">{fmt(row.totalOutstanding)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-line text-[10px] uppercase font-mono text-ink-muted">
                  <th className="py-2 pr-3">Stream / Program</th>
                  <th className="py-2 pr-3 text-right">Scholars</th>
                  <th className="py-2 pr-3 text-right">Recovery %</th>
                  <th className="py-2 text-right">Outstanding</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line font-mono tabular-nums">
                {analytics.byStream.map((row) => (
                  <tr key={row.segment}>
                    <td className="py-2 pr-3 font-sans font-semibold">{row.segment}</td>
                    <td className="py-2 pr-3 text-right">{row.studentsCount}</td>
                    <td className="py-2 pr-3 text-right text-teal-700 font-bold">{row.collectionPct}%</td>
                    <td className="py-2 text-right font-bold text-rose-700">{fmt(row.totalOutstanding)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* UNIDENTIFIED BANK RECEIPTS ALERT */}
      {unidentifiedCredits.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2.5 text-xs">
          <div className="font-bold text-amber-900 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" />
            <span>Unidentified Bank Credits / Suspense Entries ({unidentifiedCredits.length})</span>
          </div>
          {unidentifiedCredits.map((line) => (
            <div key={line.id} className="p-3 rounded-xl bg-white border border-amber-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-bold text-slate-900">{line.narration}</div>
                <div className="text-[10px] font-mono text-slate-500">{line.transactionDate} • UTR: {line.utrOrRef}</div>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono font-bold text-emerald-700 text-sm">{fmt(line.credit)}</span>
                <button
                  onClick={() => manualMatchBankLine(line.id, 'PAYMENT', payments[0]?.id || 'manual', actorName)}
                  className="px-3 py-1.5 rounded-lg bg-amber-700 text-white font-semibold"
                >
                  Assign to Scholar Receipt
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* DEFAULTER & DUNNING WORKBENCH */}
      <div className="bg-surface-card border border-line rounded-2xl overflow-hidden shadow-card text-xs">
        <div className="p-4 border-b border-line bg-surface-subtle flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-ink-primary">Defaulter Follow-Up Queue ({defaulters.length})</h3>
            <select
              value={streamFilter}
              onChange={(e) => setStreamFilter(e.target.value as typeof streamFilter)}
              className="px-2.5 py-1.5 rounded-lg border border-line bg-surface-card font-semibold"
            >
              <option value="ALL">All Streams</option>
              <option value="SCIENCE">Science</option>
              <option value="COMMERCE">Commerce</option>
              <option value="ARTS">Arts</option>
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select value={channel} onChange={(e) => setChannel(e.target.value as typeof channel)} className="px-2.5 py-1.5 rounded-lg border border-line bg-surface-card font-semibold">
              <option value="WHATSAPP">WhatsApp Alert</option>
              <option value="SMS">SMS Alert</option>
              <option value="EMAIL">Email Statement</option>
              <option value="PORTAL">Parent Portal Push</option>
            </select>
            <button onClick={handleBulkDunning} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 text-white font-semibold">
              <Send className="w-3.5 h-3.5" />
              <span>Send Reminders ({selectedIds.length > 0 ? selectedIds.length : `Top ${Math.min(25, defaulters.length)}`})</span>
            </button>
          </div>
        </div>

        {dunningFeedback && (
          <div className="px-4 py-2 bg-emerald-50 border-b border-emerald-200 text-emerald-800 font-semibold">{dunningFeedback}</div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line text-[10px] uppercase font-mono text-ink-muted">
                <th className="py-3 px-4 w-8">Sel</th>
                <th className="py-3 px-4">Scholar & Roll</th>
                <th className="py-3 px-4">Parent Phone</th>
                <th className="py-3 px-4">Next Due</th>
                <th className="py-3 px-4 text-right">Billed</th>
                <th className="py-3 px-4 text-right">Outstanding</th>
                <th className="py-3 px-4">Policy Hold</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {defaulters.slice(0, 30).map((d) => (
                <tr key={d.id} className="hover:bg-surface-subtle/50">
                  <td className="py-3 px-4">
                    <input type="checkbox" checked={selectedIds.includes(d.studentId)} onChange={() => toggleSelect(d.studentId)} />
                  </td>
                  <td className="py-3 px-4">
                    <Link href={`/finance/accounts?student=${encodeURIComponent(d.studentId)}`} className="font-bold text-ink-primary hover:text-teal-700">
                      {d.studentName}
                    </Link>
                    <div className="text-[10px] font-mono text-ink-muted">{d.rollNo} • {d.stream}</div>
                  </td>
                  <td className="py-3 px-4 font-mono">{d.parentName} • {d.parentPhone}</td>
                  <td className="py-3 px-4 font-mono">{d.nextDueDate || '2026-12-10'}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{fmt(d.totalBilled)}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-rose-600">{fmt(d.totalOutstanding)}</td>
                  <td className="py-3 px-4">
                    {d.holdFlags.examAdmitCardHold ? (
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold">ADMIT HOLD</span>
                    ) : (
                      <span className="text-ink-muted text-[10px]">None</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button onClick={() => setCollectId(d.studentId)} className="px-3 py-1 rounded-lg bg-teal-700 text-white font-semibold">
                      Collect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* COLLECTION FOLLOW-UPS, PAYMENT COMMITMENTS & FEE DISPUTES */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
        <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card space-y-3">
          <h4 className="text-sm font-bold text-ink-primary flex items-center gap-1.5">
            <CalendarClock className="w-4 h-4 text-teal-700" /> Payment Commitments & Follow-Up Log ({collectionFollowUps.length})
          </h4>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const sid = flwStudentId || defaulters[0]?.studentId;
              if (!sid) return;
              const payload = {
                studentId: sid,
                channel: flwChannel,
                contactedPerson: flwContact.trim() || 'Parent',
                notes: flwNotes.trim() || 'Follow-up call recorded',
                promisedDate: flwPromiseDate || undefined,
                promisedAmount: Number(flwPromiseAmt) || 0,
              };
              if (financeApi.isConnected()) {
                try {
                  await financeApi.createCollectionFollowUp(payload);
                } catch {
                  // Also saved locally below
                }
              }
              addCollectionFollowUp({ ...payload, actor: actorName });
              setFlwNotes('');
              setFlwPromiseAmt('');
              setDunningFeedback('Logged collection follow-up & payment commitment.');
              setTimeout(() => setDunningFeedback(''), 3500);
            }}
            className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-surface-subtle border border-line"
          >
            <select value={flwStudentId || defaulters[0]?.studentId || ''} onChange={(e) => setFlwStudentId(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-line bg-white">
              {defaulters.slice(0, 30).map((d) => (
                <option key={d.studentId} value={d.studentId}>{d.studentName} ({d.rollNo})</option>
              ))}
            </select>
            <select value={flwChannel} onChange={(e) => setFlwChannel(e.target.value as typeof flwChannel)} className="px-2.5 py-1.5 rounded-lg border border-line bg-white">
              <option value="CALL">Phone Call</option>
              <option value="WHATSAPP">WhatsApp</option>
              <option value="IN_PERSON">In Person</option>
              <option value="EMAIL">Email</option>
              <option value="SMS">SMS</option>
            </select>
            <input type="text" value={flwContact} onChange={(e) => setFlwContact(e.target.value)} placeholder="Contacted Person" className="px-2.5 py-1.5 rounded-lg border border-line bg-white" />
            <div className="flex gap-1.5">
              <input type="date" value={flwPromiseDate} onChange={(e) => setFlwPromiseDate(e.target.value)} className="flex-1 px-2 py-1.5 rounded-lg border border-line bg-white" />
              <input type="number" value={flwPromiseAmt} onChange={(e) => setFlwPromiseAmt(e.target.value)} placeholder="Promise ₹" className="w-24 px-2 py-1.5 rounded-lg border border-line bg-white font-mono" />
            </div>
            <input type="text" required value={flwNotes} onChange={(e) => setFlwNotes(e.target.value)} placeholder="Conversation summary / payment promise notes..." className="col-span-2 px-2.5 py-1.5 rounded-lg border border-line bg-white" />
            <button type="submit" className="col-span-2 py-1.5 rounded-lg bg-teal-700 text-white font-semibold">
              Record Follow-Up & Commitment
            </button>
          </form>

          <div className="space-y-2 max-h-56 overflow-y-auto">
            {collectionFollowUps.map((f) => (
              <div key={f.id} className="p-2.5 rounded-xl border border-line bg-surface-subtle/40 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-ink-primary">{f.studentName} ({f.rollNo}) • {f.channel}</div>
                  <div className="text-[11px] text-ink-secondary">{f.notes}</div>
                  {f.promisedDate && (
                    <div className="text-[10px] font-mono text-teal-700">Promise: {fmt(f.promisedAmount)} by {f.promisedDate}</div>
                  )}
                </div>
                {f.commitmentStatus !== 'NONE' && (
                  <div className="flex items-center gap-1">
                    {(['OPEN', 'KEPT', 'BROKEN'] as const).map((cs) => (
                      <button
                        key={cs}
                        onClick={async () => {
                          updateCommitmentStatus(f.id, cs);
                          if (financeApi.isConnected()) {
                            try { await financeApi.updateCommitmentStatus(f.id, cs); } catch {}
                          }
                        }}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border ${f.commitmentStatus === cs ? 'bg-slate-900 text-white border-slate-900' : 'bg-white border-line text-ink-muted'}`}
                      >
                        {cs}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card space-y-3">
          <h4 className="text-sm font-bold text-ink-primary flex items-center gap-1.5">
            <MessageSquareWarning className="w-4 h-4 text-rose-600" /> Fee Disputes & Billing Clarifications ({feeDisputes.length})
          </h4>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const sid = dspStudentId || activeList[0]?.studentId;
              if (!sid) return;
              const payload = {
                studentId: sid,
                category: dspCategory,
                disputedAmount: Number(dspAmt) || 0,
                reason: dspReason.trim() || 'Fee discrepancy raised',
              };
              if (financeApi.isConnected()) {
                try {
                  await financeApi.createFeeDispute(payload);
                } catch {}
              }
              createFeeDispute({ ...payload, actor: actorName });
              setDspReason('');
              setDunningFeedback('Logged student fee dispute for accounts review.');
              setTimeout(() => setDunningFeedback(''), 3500);
            }}
            className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-surface-subtle border border-line"
          >
            <select value={dspStudentId || activeList[0]?.studentId || ''} onChange={(e) => setDspStudentId(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-line bg-white">
              {activeList.slice(0, 40).map((d) => (
                <option key={d.studentId} value={d.studentId}>{d.studentName} ({d.rollNo})</option>
              ))}
            </select>
            <select value={dspCategory} onChange={(e) => setDspCategory(e.target.value as IFeeDispute['category'])} className="px-2.5 py-1.5 rounded-lg border border-line bg-white">
              <option value="WRONG_FEE_HEAD">Wrong Fee Head</option>
              <option value="DUPLICATE_CHARGE">Duplicate Charge</option>
              <option value="CONCESSION_PENDING">Concession Not Applied</option>
              <option value="HOSTEL_MESS_REBATE">Hostel / Mess Rebate</option>
              <option value="TRANSPORT_CHANGE">Transport Opt-out / Route</option>
              <option value="OTHER">Other</option>
            </select>
            <input type="number" min={1} value={dspAmt} onChange={(e) => setDspAmt(e.target.value)} placeholder="Disputed ₹" className="px-2.5 py-1.5 rounded-lg border border-line bg-white font-mono" />
            <input type="text" required value={dspReason} onChange={(e) => setDspReason(e.target.value)} placeholder="Reason / parent note..." className="px-2.5 py-1.5 rounded-lg border border-line bg-white" />
            <button type="submit" className="col-span-2 py-1.5 rounded-lg bg-slate-900 text-white font-semibold">
              Raise Fee Dispute Ticket
            </button>
          </form>

          <div className="space-y-2 max-h-56 overflow-y-auto">
            {feeDisputes.map((dsp) => (
              <div key={dsp.id} className="p-2.5 rounded-xl border border-line bg-surface-subtle/40 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-ink-primary">{dsp.disputeNo} — {dsp.studentName} ({fmt(dsp.disputedAmount)})</div>
                  <div className="text-[11px] text-ink-secondary">{dsp.category.replace(/_/g, ' ')}: {dsp.reason}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${dsp.status === 'OPEN' ? 'bg-amber-50 text-amber-800' : dsp.status === 'RESOLVED_ADJUSTED' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                    {dsp.status}
                  </span>
                  {dsp.status === 'OPEN' && (
                    <>
                      <button
                        onClick={async () => {
                          resolveFeeDispute(dsp.id, { status: 'RESOLVED_ADJUSTED', adjustedAmount: dsp.disputedAmount, resolutionNote: 'Adjusted via Bursar review', actor: actorName });
                          if (financeApi.isConnected()) {
                            try { await financeApi.resolveFeeDispute(dsp.id, { status: 'RESOLVED_ADJUSTED', adjustedAmount: dsp.disputedAmount, resolutionNote: 'Adjusted via Bursar review' }); } catch {}
                          }
                        }}
                        className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-semibold"
                      >
                        Resolve & Adjust
                      </button>
                      <button
                        onClick={async () => {
                          resolveFeeDispute(dsp.id, { status: 'REJECTED', adjustedAmount: 0, resolutionNote: 'Charge verified valid', actor: actorName });
                          if (financeApi.isConnected()) {
                            try { await financeApi.resolveFeeDispute(dsp.id, { status: 'REJECTED', adjustedAmount: 0, resolutionNote: 'Charge verified valid' }); } catch {}
                          }
                        }}
                        className="px-2 py-0.5 rounded border border-rose-200 text-rose-700 text-[10px] font-semibold"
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
      </div>

      {/* RECENT REMINDER AUDIT LOG */}
      {dunningLogs.length > 0 && (
        <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card text-xs space-y-2">
          <div className="font-bold text-ink-primary">Dispatched Fee Reminders ({dunningLogs.length})</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {dunningLogs.slice(0, 6).map((dl) => (
              <div key={dl.id} className="p-2.5 rounded-xl bg-surface-subtle border border-line flex justify-between">
                <div>
                  <div className="font-semibold">{dl.studentName} ({dl.rollNo})</div>
                  <div className="text-[10px] text-ink-muted">{dl.channel} • {dl.sentAt}</div>
                </div>
                <span className="font-mono font-bold text-rose-700">{fmt(dl.amountDue)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {collectId && <FeeCollectionModal initialStudentId={collectId} onClose={() => setCollectId(null)} />}
    </FinanceShell>
  );
}
