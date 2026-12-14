'use client';

import React, { useState } from 'react';
import { Car, Search, Zap } from 'lucide-react';
import { useApartmentStore } from '@/store/apartment-store';

export default function ApartmentParkingPage() {
  const { parkingSlots, toggleParkingOccupancy } = useApartmentStore();
  const [plateSearch, setPlateSearch] = useState('');

  const filtered = parkingSlots.filter((s) => {
    const q = plateSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      s.slotCode.toLowerCase().includes(q) ||
      (s.vehicleNumber || '').toLowerCase().includes(q) ||
      (s.assignedFlat || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-ink-primary flex items-center gap-2.5">
            <Car className="w-6 h-6 text-sky-600" />
            <span>Parking &amp; EV Charging Slots</span>
          </h1>
          <p className="text-sm text-ink-secondary mt-0.5">
            Search vehicles by number plate, track EV charger bays, and manage visitor parking slots.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-2.5" />
          <input
            type="text"
            value={plateSearch}
            onChange={(e) => setPlateSearch(e.target.value)}
            placeholder="Lookup plate (OD-02...) or flat"
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-line bg-surface-card text-xs"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((slot) => (
          <div key={slot.id} className="bg-surface-card rounded-2xl border border-line p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-sm font-extrabold text-ink-primary">
                {slot.slotCode}
              </span>
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                  slot.type === 'EV_CHARGER'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : slot.type === 'VISITOR'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-sky-50 text-sky-700 border-sky-200'
                }`}
              >
                {slot.type === 'EV_CHARGER' && <Zap className="w-3 h-3" />}
                {slot.type.replace('_', ' ')}
              </span>
            </div>

            <div className="text-xs text-ink-secondary space-y-1">
              <p>Zone: {slot.zone}</p>
              <p>Assigned: {slot.assignedFlat || 'Open Visitor Bay'}</p>
              <p className="font-mono font-bold text-ink-primary">
                {slot.vehicleNumber || 'No vehicle logged'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => toggleParkingOccupancy(slot.id)}
              className={`w-full py-2 rounded-xl text-xs font-bold transition ${
                slot.occupied
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-slate-900 text-white'
              }`}
            >
              {slot.occupied ? 'Occupied (Mark Vacated)' : 'Available (Mark Occupied)'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
