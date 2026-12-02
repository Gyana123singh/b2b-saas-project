'use client';

import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, ShieldAlert, Wrench } from 'lucide-react';
import { useWebCampusStore } from '@/store/campus-store';

export default function HostelComplaintsPage() {
  const { complaints, alerts, assignComplaint, resolveComplaint, raiseAlert, resolveAlert } = useWebCampusStore();
  const [sosTitle, setSosTitle] = useState('');
  const [sosDesc, setSosDesc] = useState('');

  const handleRaiseSos = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sosTitle.trim() || !sosDesc.trim()) return;
    raiseAlert(sosTitle.trim(), sosDesc.trim(), 'CRITICAL');
    setSosTitle('');
    setSosDesc('');
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center text-red-600">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-ink-primary">Hostel Complaints & Emergency SOS Desk</h1>
            <p className="text-xs text-ink-secondary mt-0.5">Maintenance Tickets, Staff Dispatch & Campus Security Alerts</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wider">Maintenance & Hostel Complaints ({complaints.length})</h2>
          {complaints.map((c) => (
            <div key={c.id} className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-ink-primary">{c.title}</h3>
                  <p className="text-xs text-ink-muted">{c.studentName} • {c.buildingName} Room {c.roomNumber} • {c.category}</p>
                </div>
                <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                  c.status === 'RESOLVED' ? 'bg-emerald-50 text-emerald-700' : c.priority === 'CRITICAL' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'
                }`}>
                  {c.status} ({c.priority})
                </span>
              </div>
              <p className="text-xs text-ink-secondary">{c.description}</p>
              {c.assignedTo && <div className="text-xs text-ink-muted">Assigned: {c.assignedTo}</div>}
              {c.resolution && <div className="text-xs text-emerald-700 font-semibold">Resolution: {c.resolution}</div>}
              {c.status !== 'RESOLVED' && (
                <div className="flex items-center gap-2 pt-1">
                  {!c.assignedTo && (
                    <button
                      onClick={() => assignComplaint(c.id, 'Mr. Raju (Maintenance)')}
                      className="px-3 py-1.5 rounded-lg border border-line bg-surface-subtle text-xs font-semibold text-ink-primary inline-flex items-center gap-1"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      <span>Assign Staff</span>
                    </button>
                  )}
                  <button
                    onClick={() => resolveComplaint(c.id, 'Fixed and verified by Hostel Maintenance.')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Mark Resolved</span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="space-y-4">
          <form onSubmit={handleRaiseSos} className="bg-surface-card border border-red-200 rounded-2xl p-5 shadow-card space-y-3">
            <h2 className="text-sm font-bold text-red-700 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4" />
              <span>Broadcast Emergency Alert</span>
            </h2>
            <input
              value={sosTitle}
              onChange={(e) => setSosTitle(e.target.value)}
              placeholder="Alert title (e.g. Student missing)"
              required
              className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs text-ink-primary"
            />
            <textarea
              value={sosDesc}
              onChange={(e) => setSosDesc(e.target.value)}
              placeholder="Location, student details & immediate action..."
              rows={3}
              required
              className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs text-ink-primary"
            />
            <button type="submit" className="w-full py-2 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 transition">
              Broadcast SOS to Gate & Admin
            </button>
          </form>

          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-ink-muted">Security Alerts ({alerts.length})</h3>
            {alerts.map((a) => (
              <div key={a.id} className={`p-4 rounded-2xl border space-y-1.5 ${a.status === 'ACTIVE' ? 'bg-red-50/60 border-red-200' : 'bg-surface-card border-line'}`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-ink-primary">{a.title}</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${a.status === 'ACTIVE' ? 'bg-red-100 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
                    {a.status}
                  </span>
                </div>
                <p className="text-xs text-ink-secondary">{a.description}</p>
                {a.status === 'ACTIVE' && (
                  <button onClick={() => resolveAlert(a.id)} className="text-xs font-bold text-emerald-700 hover:underline">
                    Mark Resolved ✓
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
