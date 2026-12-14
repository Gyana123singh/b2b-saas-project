'use client';

import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Plus, Wrench } from 'lucide-react';
import { IAptTicket, TicketPriority, useApartmentStore } from '@/store/apartment-store';

export default function ApartmentHelpdeskPage() {
  const { units, tickets, createTicket, updateTicketStatus } = useApartmentStore();
  const [form, setForm] = useState({
    unitId: units[0]?.id || '',
    category: 'Plumbing' as IAptTicket['category'],
    title: '',
    description: '',
    priority: 'MEDIUM' as TicketPriority,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    createTicket(form);
    setForm((f) => ({ ...f, title: '', description: '' }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-ink-primary flex items-center gap-2.5">
          <Wrench className="w-6 h-6 text-sky-600" />
          <span>Helpdesk &amp; SLA Escalation Tickets</span>
        </h1>
        <p className="text-sm text-ink-secondary mt-0.5">
          Log plumbing, electrical, lift/DG, and housekeeping tickets with SLA timers and escalation controls.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-surface-card rounded-2xl border border-line p-6 space-y-3 text-xs"
        >
          <h2 className="text-base font-bold text-ink-primary flex items-center gap-2">
            <Plus className="w-4 h-4 text-sky-600" />
            <span>Raise Society Ticket</span>
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <select
              value={form.unitId}
              onChange={(e) => setForm((f) => ({ ...f, unitId: e.target.value }))}
              className="px-3 py-2 rounded-xl border border-line bg-surface-subtle"
            >
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.flatNo} ({u.residentName})
                </option>
              ))}
            </select>
            <select
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as IAptTicket['category'] }))}
              className="px-3 py-2 rounded-xl border border-line bg-surface-subtle"
            >
              <option value="Plumbing">Plumbing</option>
              <option value="Electrical">Electrical</option>
              <option value="Lift & DG">Lift &amp; DG</option>
              <option value="Housekeeping">Housekeeping</option>
              <option value="Security">Security</option>
            </select>
          </div>
          <select
            value={form.priority}
            onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value as TicketPriority }))}
            className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
          >
            <option value="LOW">Low Priority (24h SLA)</option>
            <option value="MEDIUM">Medium Priority (12h SLA)</option>
            <option value="HIGH">High Priority (6h SLA)</option>
            <option value="URGENT">Urgent (2h SLA)</option>
          </select>
          <input
            type="text"
            required
            placeholder="Issue Subject *"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
          />
          <textarea
            rows={3}
            placeholder="Detailed description..."
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
          />
          <button type="submit" className="w-full py-2.5 rounded-xl bg-sky-600 text-white font-bold">
            Submit Ticket
          </button>
        </form>

        <div className="lg:col-span-7 bg-surface-card rounded-2xl border border-line divide-y divide-line overflow-hidden">
          {tickets.map((t) => (
            <div key={t.id} className="p-5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-sky-600">{t.ticketNo}</span>
                  <span className="font-bold text-sm text-ink-primary">{t.title}</span>
                  {t.escalated && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-full">
                      <AlertTriangle className="w-3 h-3" /> Escalated
                    </span>
                  )}
                </div>
                <span className="font-mono text-[10px] font-bold px-2.5 py-1 rounded-full bg-surface-subtle border border-line">
                  {t.status} • {t.slaHours}h SLA
                </span>
              </div>
              <p className="text-xs text-ink-secondary">
                {t.flatLabel} • {t.category} • Assigned: <strong>{t.assignedTo}</strong>
              </p>
              <p className="text-xs text-ink-muted">{t.description}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                {t.status !== 'IN_PROGRESS' && t.status !== 'RESOLVED' && (
                  <button
                    type="button"
                    onClick={() => updateTicketStatus(t.id, 'IN_PROGRESS', 'Facility Technician #2')}
                    className="px-3 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-bold"
                  >
                    Assign &amp; Start
                  </button>
                )}
                {t.status !== 'RESOLVED' && (
                  <>
                    <button
                      type="button"
                      onClick={() => updateTicketStatus(t.id, 'RESOLVED')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Resolve
                    </button>
                    {!t.escalated && (
                      <button
                        type="button"
                        onClick={() => updateTicketStatus(t.id, t.status, t.assignedTo, true)}
                        className="px-3 py-1.5 rounded-xl border border-rose-300 bg-rose-50 text-rose-700 text-xs font-bold"
                      >
                        Escalate SLA
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
