'use client';

import React from 'react';
import { AlertTriangle, CheckCircle2, KeyRound, Wrench } from 'lucide-react';
import { useGymStore } from '@/store/gym-store';

export default function GymEquipmentPage() {
  const { equipment, members, updateEquipmentStatus } = useGymStore();
  const assignedLockers = members.filter((m) => m.lockerNumber);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-ink-primary flex items-center gap-2.5">
          <Wrench className="w-6 h-6 text-rose-600" />
          <span>Equipment Maintenance &amp; Smart Lockers</span>
        </h1>
        <p className="text-sm text-ink-secondary mt-0.5">
          Track floor machine uptime, schedule preventive servicing, and monitor assigned member lockers.
        </p>
      </div>

      {/* Equipment Registry */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {equipment.map((eq) => (
          <div key={eq.id} className="bg-surface-card rounded-2xl border border-line p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="font-mono text-[10px] text-ink-muted">
                  {eq.assetCode} • {eq.zone}
                </span>
                <h2 className="text-base font-extrabold text-ink-primary mt-0.5">{eq.name}</h2>
                <p className="text-xs text-ink-secondary">{eq.brand}</p>
              </div>
              <span
                className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${
                  eq.status === 'OPERATIONAL'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : eq.status === 'MAINTENANCE_DUE'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-rose-50 text-rose-700 border-rose-200'
                }`}
              >
                {eq.status.replace('_', ' ')}
              </span>
            </div>

            <p className="text-xs text-ink-secondary">
              Last Serviced: {eq.lastServicedAt} • Next Due: {eq.nextServiceDue}
            </p>
            {eq.issueNote && (
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{eq.issueNote}</span>
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => updateEquipmentStatus(eq.id, 'OPERATIONAL')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Mark Serviced</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  updateEquipmentStatus(eq.id, 'MAINTENANCE_DUE', 'Technician inspection flagged')
                }
                className="px-3 py-1.5 rounded-xl border border-amber-300 bg-amber-50 text-amber-800 text-xs font-bold"
              >
                Flag Maintenance
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Smart Lockers */}
      <div className="bg-surface-card rounded-2xl border border-line p-6 space-y-4">
        <h2 className="text-base font-bold text-ink-primary flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-rose-600" />
          <span>Assigned Smart Lockers ({assignedLockers.length})</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {assignedLockers.map((m) => (
            <div
              key={m.id}
              className="p-3.5 rounded-xl bg-surface-subtle border border-line flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-bold text-ink-primary">{m.fullName}</p>
                <p className="text-[11px] text-ink-muted">{m.planName}</p>
              </div>
              <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg bg-slate-900 text-white">
                {m.lockerNumber}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
