'use client';

import React, { useState } from 'react';
import { CalendarCheck, CheckCircle2, MapPin } from 'lucide-react';
import { useApartmentStore } from '@/store/apartment-store';

export default function ApartmentAmenitiesPage() {
  const { amenities, amenityBookings, units, bookAmenity } = useApartmentStore();
  const [form, setForm] = useState({
    amenityId: amenities[0]?.id || '',
    unitId: units[0]?.id || '',
    date: '2026-12-21',
    slot: '06:00 PM - 09:00 PM',
  });
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleBook = (e: React.FormEvent) => {
    e.preventDefault();
    const res = bookAmenity(form);
    setFeedback(res.message);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-ink-primary flex items-center gap-2.5">
          <CalendarCheck className="w-6 h-6 text-sky-600" />
          <span>Amenities &amp; Clubhouse Booking</span>
        </h1>
        <p className="text-sm text-ink-secondary mt-0.5">
          Book the Clubhouse Banquet Hall, Badminton Court, or AC Guest Suites with automatic clash checks.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {amenities.map((am) => (
          <div key={am.id} className="bg-surface-card rounded-2xl border border-line p-5 space-y-2">
            <h2 className="text-base font-extrabold text-ink-primary">{am.name}</h2>
            <p className="text-xs text-ink-secondary inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-sky-600" /> {am.location}
            </p>
            <p className="text-lg font-black text-sky-600">
              ₹{am.feePerSlot.toLocaleString()}{' '}
              <span className="text-xs font-normal text-ink-muted">/ slot</span>
            </p>
            <p className="text-[11px] text-ink-muted">
              Cap: {am.capacity} • Deposit: ₹{am.securityDeposit} • {am.timings}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleBook}
          className="lg:col-span-5 bg-surface-card rounded-2xl border border-line p-6 space-y-3 text-xs"
        >
          <h2 className="text-base font-bold text-ink-primary">Reserve Facility Slot</h2>
          <select
            value={form.amenityId}
            onChange={(e) => setForm((f) => ({ ...f, amenityId: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
          >
            {amenities.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} (₹{a.feePerSlot})
              </option>
            ))}
          </select>
          <select
            value={form.unitId}
            onChange={(e) => setForm((f) => ({ ...f, unitId: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
          >
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.flatNo} ({u.residentName})
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
              className="px-3 py-2 rounded-xl border border-line bg-surface-subtle"
            />
            <input
              type="text"
              value={form.slot}
              onChange={(e) => setForm((f) => ({ ...f, slot: e.target.value }))}
              className="px-3 py-2 rounded-xl border border-line bg-surface-subtle"
            />
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-sky-600 text-white font-bold">
            Confirm Reservation
          </button>
          {feedback && <p className="text-xs font-semibold text-emerald-700">{feedback}</p>}
        </form>

        <div className="lg:col-span-7 bg-surface-card rounded-2xl border border-line divide-y divide-line overflow-hidden">
          {amenityBookings.map((b) => (
            <div key={b.id} className="px-5 py-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-ink-primary">{b.amenityName}</p>
                <p className="text-xs text-ink-secondary">
                  Flat {b.flatLabel} ({b.residentName}) • {b.date} • {b.slot}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                <CheckCircle2 className="w-3.5 h-3.5" /> ₹{b.fee}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
