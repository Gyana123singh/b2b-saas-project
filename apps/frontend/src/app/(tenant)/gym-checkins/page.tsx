'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  DoorOpen,
  LogOut,
  QrCode,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { GymZone, IGymCheckInLog, useGymStore } from '@/store/gym-store';

const ZONES: GymZone[] = ['Main Floor', 'CrossFit Rig', 'Cardio Deck', 'Recovery Sauna'];

export default function GymCheckInsPage() {
  const { members, checkIns, processQrCheckIn, checkOutFloorEntry } = useGymStore();
  const [scanInput, setScanInput] = useState('QR-IC-1001');
  const [zone, setZone] = useState<GymZone>('Main Floor');
  const [lastResult, setLastResult] = useState<IGymCheckInLog | null>(null);

  const activeOnFloor = checkIns.filter((c) => c.result === 'GRANTED' && !c.checkedOutAt);

  const handleScan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scanInput.trim()) return;
    const res = processQrCheckIn(scanInput, zone);
    setLastResult(res);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-ink-primary flex items-center gap-2.5">
            <QrCode className="w-6 h-6 text-rose-600" />
            <span>24/7 QR Gate &amp; Turnstile Check-In</span>
          </h1>
          <p className="text-sm text-ink-secondary mt-0.5">
            Instant QR pass verification with automatic freeze/expiry blocking and live floor occupancy.
          </p>
        </div>

        <div className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-slate-900 text-white text-xs font-bold">
          <Users className="w-4 h-4 text-emerald-400" />
          <span>Live Floor Occupancy: {activeOnFloor.length} / 120</span>
        </div>
      </div>

      {/* Turnstile Scanner + Live Gate Decision */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleScan}
          className="lg:col-span-6 bg-surface-card rounded-2xl border border-line p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-ink-primary">Simulate QR / Turnstile Scan</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-ink-secondary mb-1">
                QR Pass Token / GYM Code / Name
              </label>
              <input
                type="text"
                value={scanInput}
                onChange={(e) => setScanInput(e.target.value)}
                placeholder="QR-IC-1001 or GYM-1003"
                className="w-full px-3.5 py-2.5 rounded-xl border border-line bg-surface-subtle font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-secondary mb-1">
                Access Zone
              </label>
              <select
                value={zone}
                onChange={(e) => setZone(e.target.value as GymZone)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-line bg-surface-subtle text-xs"
              >
                {ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {members.slice(0, 5).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setScanInput(m.qrToken)}
                className="text-[11px] font-mono px-2.5 py-1 rounded-lg border border-line bg-surface-subtle hover:border-rose-400 text-ink-secondary"
              >
                {m.qrToken} ({m.status})
              </button>
            ))}
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition"
          >
            <DoorOpen className="w-4 h-4" />
            <span>Verify &amp; Trigger Turnstile</span>
          </button>
        </form>

        {/* Gate Decision Banner */}
        <div className="lg:col-span-6 bg-surface-card rounded-2xl border border-line p-6 flex flex-col justify-center">
          {lastResult ? (
            <div
              className={`p-5 rounded-2xl border ${
                lastResult.result === 'GRANTED'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              <div className="flex items-center gap-3 mb-2">
                {lastResult.result === 'GRANTED' ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                ) : (
                  <ShieldAlert className="w-6 h-6 text-rose-600" />
                )}
                <div>
                  <p className="font-mono text-xs font-extrabold uppercase">
                    {lastResult.result.replace('_', ' ')}
                  </p>
                  <h3 className="text-lg font-extrabold">{lastResult.memberName}</h3>
                </div>
              </div>
              <p className="text-xs font-medium">{lastResult.note}</p>
              <p className="text-[11px] font-mono opacity-80 mt-2">
                Zone: {lastResult.zone} • {lastResult.timestamp}
              </p>
            </div>
          ) : (
            <div className="text-center text-sm text-ink-muted py-8">
              Scan any member QR token (e.g. <span className="font-mono">QR-IC-1001</span> or frozen{' '}
              <span className="font-mono">QR-IC-1003</span>) to test live access rules.
            </div>
          )}
        </div>
      </div>

      {/* Live Gate Log */}
      <div className="bg-surface-card rounded-2xl border border-line overflow-hidden">
        <div className="px-5 py-3.5 border-b border-line flex items-center justify-between">
          <h2 className="text-sm font-bold text-ink-primary">Turnstile Access Log</h2>
          <span className="text-xs text-ink-muted">{checkIns.length} entries</span>
        </div>
        <div className="divide-y divide-line">
          {checkIns.map((log) => (
            <div key={log.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-ink-primary">{log.memberName}</span>
                  <span className="font-mono text-[11px] text-ink-muted">{log.qrToken}</span>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-surface-subtle border border-line text-ink-secondary">
                    {log.zone}
                  </span>
                </div>
                <p className="text-xs text-ink-secondary mt-0.5">
                  {log.note} • {log.timestamp}
                  {log.checkedOutAt ? ` → Out: ${log.checkedOutAt}` : ''}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`font-mono text-[10px] font-bold px-2.5 py-1 rounded-full ${
                    log.result === 'GRANTED'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  {log.result}
                </span>
                {log.result === 'GRANTED' && !log.checkedOutAt && (
                  <button
                    type="button"
                    onClick={() => checkOutFloorEntry(log.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-line text-[11px] font-semibold text-ink-secondary hover:text-ink-primary"
                  >
                    <LogOut className="w-3 h-3" />
                    Check Out
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
