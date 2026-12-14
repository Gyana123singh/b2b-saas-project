'use client';

import React, { useState } from 'react';
import { BadgeCheck, DoorOpen, Shield } from 'lucide-react';
import { useApartmentStore } from '@/store/apartment-store';

export default function ApartmentStaffPage() {
  const { dailyHelp, patrolLogs, toggleDailyHelpGate, addPatrolLog } = useApartmentStore();
  const [patrolForm, setPatrolForm] = useState({
    guardName: 'Suresh Swain',
    checkpoint: 'Tower C Roof & Lift Machine Room',
    status: 'ALL_CLEAR' as 'ALL_CLEAR' | 'INCIDENT_FLAGGED',
    note: 'Routine round completed cleanly',
  });

  const handleAddPatrol = (e: React.FormEvent) => {
    e.preventDefault();
    addPatrolLog(patrolForm);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-ink-primary flex items-center gap-2.5">
          <Shield className="w-6 h-6 text-sky-600" />
          <span>Daily Help Attendance &amp; Guard Patrols</span>
        </h1>
        <p className="text-sm text-ink-secondary mt-0.5">
          Police-verified domestic staff gate tracking and security patrol checkpoint audits.
        </p>
      </div>

      {/* Daily Help Roster */}
      <div className="bg-surface-card rounded-2xl border border-line overflow-hidden">
        <div className="px-5 py-3.5 border-b border-line">
          <h2 className="text-sm font-bold text-ink-primary">Maids, Cooks &amp; Drivers Registry</h2>
        </div>
        <div className="divide-y divide-line">
          {dailyHelp.map((d) => (
            <div
              key={d.id}
              className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-sky-600">{d.passCode}</span>
                  <span className="font-bold text-sm text-ink-primary">{d.name}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-surface-subtle border border-line">
                    {d.role}
                  </span>
                  {d.policeVerified && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                      <BadgeCheck className="w-3 h-3" /> Police Verified
                    </span>
                  )}
                </div>
                <p className="text-xs text-ink-secondary mt-0.5">
                  Assigned Flats: {d.assignedFlats.join(', ')} • {d.phone}
                  {d.lastEntryAt ? ` • Last Entry: ${d.lastEntryAt}` : ''}
                </p>
              </div>

              <button
                type="button"
                onClick={() => toggleDailyHelpGate(d.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold ${
                  d.isInside
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-sky-600 text-white'
                }`}
              >
                <DoorOpen className="w-3.5 h-3.5" />
                <span>{d.isInside ? 'Inside (Check Out)' : 'Outside (Check In)'}</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Security Guard Patrol Checkpoints */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleAddPatrol}
          className="lg:col-span-5 bg-surface-card rounded-2xl border border-line p-6 space-y-3 text-xs"
        >
          <h2 className="text-base font-bold text-ink-primary">Log Guard Patrol Checkpoint</h2>
          <input
            type="text"
            value={patrolForm.guardName}
            onChange={(e) => setPatrolForm((f) => ({ ...f, guardName: e.target.value }))}
            placeholder="Guard Name"
            className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
          />
          <input
            type="text"
            value={patrolForm.checkpoint}
            onChange={(e) => setPatrolForm((f) => ({ ...f, checkpoint: e.target.value }))}
            placeholder="Checkpoint Name"
            className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
          />
          <select
            value={patrolForm.status}
            onChange={(e) =>
              setPatrolForm((f) => ({
                ...f,
                status: e.target.value as 'ALL_CLEAR' | 'INCIDENT_FLAGGED',
              }))
            }
            className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
          >
            <option value="ALL_CLEAR">ALL CLEAR</option>
            <option value="INCIDENT_FLAGGED">INCIDENT FLAGGED</option>
          </select>
          <input
            type="text"
            value={patrolForm.note}
            onChange={(e) => setPatrolForm((f) => ({ ...f, note: e.target.value }))}
            placeholder="Observation Note"
            className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
          />
          <button type="submit" className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold">
            Record Patrol Scan
          </button>
        </form>

        <div className="lg:col-span-7 bg-surface-card rounded-2xl border border-line divide-y divide-line overflow-hidden">
          {patrolLogs.map((log) => (
            <div key={log.id} className="px-5 py-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-ink-primary">{log.checkpoint}</p>
                <p className="text-xs text-ink-secondary">
                  {log.guardName} • {log.timestamp} — {log.note}
                </p>
              </div>
              <span
                className={`font-mono text-[10px] font-bold px-2.5 py-1 rounded-full ${
                  log.status === 'ALL_CLEAR'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                {log.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
