'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  CreditCard,
  Mail,
  Send,
  TrendingUp,
} from 'lucide-react';
import { computeReceivablesAgeing, roundMoney } from '@businessos/shared';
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
    sendDunningReminders,
    manualMatchBankLine,
  } = useFinanceStore();

  const [streamFilter, setStreamFilter] = useState<'ALL' | 'SCIENCE' | 'COMMERCE' | 'ARTS'>('ALL');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [channel, setChannel] = useState<'WHATSAPP' | 'SMS' | 'EMAIL' | 'PORTAL'>('WHATSAPP');
  const [collectId, setCollectId] = useState<string | null>(null);
  const [dunningFeedback, setDunningFeedback] = useState('');

  const activeList = isResidentialCollege ? accounts : schoolAccounts;
  const defaulters = useMemo(
    () =>
      activeList
        .filter((a) => a.totalOutstanding > 0 && (streamFilter === 'ALL' || a.stream === streamFilter))
        .sort((a, b) => b.totalOutstanding - a.totalOutstanding),
    [activeList, streamFilter]
  );

  const ageing = useMemo(() => computeReceivablesAgeing(invoices, '2026-11-28'), [invoices]);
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
      {/* AGEING SUMMARY CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5 text-xs">
        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-[10px] uppercase font-semibold text-ink-muted">Total Active Receivables</span>
          <div className="text-lg font-bold font-mono tabular-nums mt-1">{fmt(defaulters.reduce((s, a) => s + a.totalOutstanding, 0))}</div>
          <span className="text-[10px] text-ink-secondary">{defaulters.length} pending accounts</span>
        </div>
        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-[10px] uppercase font-semibold text-ink-muted">1 – 30 Days Overdue</span>
          <div className="text-lg font-bold font-mono tabular-nums text-amber-700 mt-1">{fmt(ageing.days1To15 + ageing.days16To30)}</div>
          <span className="text-[10px] text-amber-700">Grace / reminder stage</span>
        </div>
        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-[10px] uppercase font-semibold text-ink-muted">31 – 60 Days Overdue</span>
          <div className="text-lg font-bold font-mono tabular-nums text-rose-600 mt-1">{fmt(ageing.days31To60)}</div>
          <span className="text-[10px] text-rose-600">Parent escalation</span>
        </div>
        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-[10px] uppercase font-semibold text-ink-muted">60+ Days Critical</span>
          <div className="text-lg font-bold font-mono tabular-nums text-rose-800 mt-1">{fmt(ageing.days60Plus)}</div>
          <span className="text-[10px] text-rose-800">Principal / Bursar review</span>
        </div>
        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-[10px] uppercase font-semibold text-ink-muted">30-Day Collection Forecast</span>
          <div className="text-lg font-bold font-mono tabular-nums text-teal-700 mt-1">{fmt(forecastNext30.expected)}</div>
          <span className="text-[10px] text-ink-muted">Range: {fmt(forecastNext30.low)} – {fmt(forecastNext30.high)}</span>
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
