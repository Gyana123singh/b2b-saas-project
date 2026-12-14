'use client';

import React, { useState } from 'react';
import { CheckCircle2, DoorOpen, LogOut, Plus, QrCode, XCircle } from 'lucide-react';
import { VisitorType, useApartmentStore } from '@/store/apartment-store';

export default function ApartmentGatePage() {
  const { units, visitorPasses, createVisitorPass, updateVisitorStatus, verifyOtpEntry } =
    useApartmentStore();

  const [otpInput, setOtpInput] = useState('739204');
  const [otpFeedback, setOtpFeedback] = useState<string | null>(null);
  const [form, setForm] = useState({
    visitorName: '',
    phone: '',
    type: 'GUEST' as VisitorType,
    companyOrNote: '',
    unitId: units[0]?.id || '',
    vehicleNo: '',
    preApprove: true,
  });

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const res = verifyOtpEntry(otpInput);
    if (res) {
      setOtpFeedback(`OTP Verified! Boom barrier unlocked for ${res.visitorName} → ${res.flatLabel}.`);
    } else {
      setOtpFeedback('Invalid, rejected, or already-exited OTP code.');
    }
  };

  const handleCreatePass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.visitorName.trim()) return;
    const created = createVisitorPass(form);
    setOtpInput(created.otpCode);
    setForm((f) => ({ ...f, visitorName: '', phone: '', companyOrNote: '', vehicleNo: '' }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-ink-primary flex items-center gap-2.5">
          <QrCode className="w-6 h-6 text-sky-600" />
          <span>Visitor OTP &amp; Delivery Gate Security</span>
        </h1>
        <p className="text-sm text-ink-secondary mt-0.5">
          MyGate-style pre-approved 6-digit OTP passes, delivery verification, and resident instant approval.
        </p>
      </div>

      {/* Gate OTP Scanner + Pre-Approve Pass Creator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleVerifyOtp}
          className="lg:col-span-5 bg-slate-900 text-white rounded-2xl p-6 space-y-4"
        >
          <h2 className="text-base font-bold flex items-center gap-2">
            <DoorOpen className="w-5 h-5 text-sky-400" />
            <span>Main Gate OTP Verification</span>
          </h2>
          <input
            type="text"
            value={otpInput}
            onChange={(e) => setOtpInput(e.target.value)}
            placeholder="Enter 6-digit OTP (e.g. 739204)"
            className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 font-mono text-base tracking-widest text-white"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold"
          >
            Verify OTP &amp; Allow Entry
          </button>
          {otpFeedback && (
            <p className="text-xs font-semibold text-emerald-300 bg-white/10 rounded-xl p-3">
              {otpFeedback}
            </p>
          )}
        </form>

        <form
          onSubmit={handleCreatePass}
          className="lg:col-span-7 bg-surface-card rounded-2xl border border-line p-6 space-y-3 text-xs"
        >
          <h2 className="text-base font-bold text-ink-primary flex items-center gap-2">
            <Plus className="w-4 h-4 text-sky-600" />
            <span>Issue Pre-Approved Visitor / Delivery Pass</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder="Visitor / Delivery Name *"
              value={form.visitorName}
              onChange={(e) => setForm((f) => ({ ...f, visitorName: e.target.value }))}
              className="px-3 py-2 rounded-xl border border-line bg-surface-subtle"
            />
            <select
              value={form.type}
              onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as VisitorType }))}
              className="px-3 py-2 rounded-xl border border-line bg-surface-subtle"
            >
              <option value="GUEST">Guest</option>
              <option value="DELIVERY">Delivery (Swiggy/Amazon)</option>
              <option value="CAB">Cab (Uber/Ola)</option>
              <option value="VENDOR">Service Vendor</option>
            </select>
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
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="tel"
              placeholder="Phone"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              className="px-3 py-2 rounded-xl border border-line bg-surface-subtle"
            />
            <input
              type="text"
              placeholder="Vehicle No (optional)"
              value={form.vehicleNo}
              onChange={(e) => setForm((f) => ({ ...f, vehicleNo: e.target.value }))}
              className="px-3 py-2 rounded-xl border border-line bg-surface-subtle"
            />
            <input
              type="text"
              placeholder="Company / Purpose"
              value={form.companyOrNote}
              onChange={(e) => setForm((f) => ({ ...f, companyOrNote: e.target.value }))}
              className="px-3 py-2 rounded-xl border border-line bg-surface-subtle"
            />
          </div>
          <button type="submit" className="px-5 py-2.5 rounded-xl bg-sky-600 text-white font-bold">
            Generate 6-Digit Gate Pass
          </button>
        </form>
      </div>

      {/* Active Gate Register */}
      <div className="bg-surface-card rounded-2xl border border-line overflow-hidden divide-y divide-line">
        {visitorPasses.map((p) => (
          <div
            key={p.id}
            className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200">
                  OTP {p.otpCode}
                </span>
                <span className="font-bold text-sm text-ink-primary">{p.visitorName}</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-surface-subtle border border-line">
                  {p.type}
                </span>
              </div>
              <p className="text-xs text-ink-secondary mt-0.5">
                {p.flatLabel} • {p.companyOrNote}
                {p.vehicleNo ? ` • Vehicle: ${p.vehicleNo}` : ''}
                {p.enteredAt ? ` • In: ${p.enteredAt}` : ''}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-800">
                {p.status}
              </span>
              {p.status === 'WAITING_APPROVAL' && (
                <>
                  <button
                    type="button"
                    onClick={() => updateVisitorStatus(p.id, 'INSIDE')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => updateVisitorStatus(p.id, 'REJECTED')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                </>
              )}
              {p.status === 'INSIDE' && (
                <button
                  type="button"
                  onClick={() => updateVisitorStatus(p.id, 'EXITED')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-line text-xs font-bold text-ink-secondary"
                >
                  <LogOut className="w-3.5 h-3.5" /> Mark Exit
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
