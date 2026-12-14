'use client';

import React, { useMemo, useState } from 'react';
import { Building2, Car, Home, Phone, Plus, Search, X } from 'lucide-react';
import { OccupancyType, useApartmentStore } from '@/store/apartment-store';

const OCCUPANCY_STYLE: Record<OccupancyType, string> = {
  OWNER_OCCUPIED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  TENANT_OCCUPIED: 'bg-sky-50 text-sky-700 border-sky-200',
  VACANT: 'bg-amber-50 text-amber-700 border-amber-200',
};

export default function ApartmentUnitsPage() {
  const { units, addUnit } = useApartmentStore();
  const [towerFilter, setTowerFilter] = useState('ALL');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(units[0]?.id || '');
  const [showAdd, setShowAdd] = useState(false);

  const [form, setForm] = useState({
    tower: 'Tower A',
    flatNo: '',
    floor: 5,
    bhkType: '3 BHK' as '2 BHK' | '3 BHK' | '4 BHK Penthouse',
    sqFt: 1650,
    occupancy: 'OWNER_OCCUPIED' as OccupancyType,
    ownerName: '',
    residentName: '',
    phone: '',
    email: '',
    intercomExt: '',
    vehiclePlate: '',
    parkingSlot: '',
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return units.filter((u) => {
      if (towerFilter !== 'ALL' && u.tower !== towerFilter) return false;
      if (!q) return true;
      return (
        u.flatNo.toLowerCase().includes(q) ||
        u.residentName.toLowerCase().includes(q) ||
        u.ownerName.toLowerCase().includes(q) ||
        u.vehicleNumbers.some((v) => v.toLowerCase().includes(q))
      );
    });
  }, [units, towerFilter, query]);

  const activeUnit = units.find((u) => u.id === selectedId) || filtered[0] || units[0];

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.flatNo.trim() || !form.ownerName.trim()) return;
    addUnit({
      tower: form.tower,
      flatNo: form.flatNo.trim().toUpperCase(),
      floor: form.floor,
      bhkType: form.bhkType,
      sqFt: form.sqFt,
      occupancy: form.occupancy,
      ownerName: form.ownerName.trim(),
      residentName: form.residentName.trim() || form.ownerName.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      intercomExt: form.intercomExt.trim() || '1000',
      vehicleNumbers: form.vehiclePlate.trim() ? [form.vehiclePlate.trim().toUpperCase()] : [],
      parkingSlot: form.parkingSlot.trim() || 'Unassigned',
      moveInDate: new Date().toISOString().slice(0, 10),
    });
    setShowAdd(false);
    setForm((f) => ({ ...f, flatNo: '', ownerName: '', residentName: '', phone: '', email: '', vehiclePlate: '' }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-ink-primary flex items-center gap-2.5">
            <Home className="w-6 h-6 text-sky-600" />
            <span>Towers, Flats &amp; Resident Directory</span>
          </h1>
          <p className="text-sm text-ink-secondary mt-0.5">
            Manage flat ownership, tenant leases, intercom extensions, registered vehicles, and RWA dues.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Add Flat / Resident</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-surface-card p-4 rounded-2xl border border-line flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search flat (A-402), resident, owner, or vehicle plate..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-line bg-surface-subtle text-xs"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['ALL', 'Tower A', 'Tower B', 'Tower C', 'Tower D'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTowerFilter(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                towerFilter === t
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-surface-subtle text-ink-secondary border-line'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Directory + Unit 360 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-surface-card rounded-2xl border border-line overflow-hidden divide-y divide-line">
          {filtered.map((u) => (
            <button
              key={u.id}
              type="button"
              onClick={() => setSelectedId(u.id)}
              className={`w-full text-left p-4 flex items-center justify-between gap-4 transition ${
                activeUnit?.id === u.id ? 'bg-sky-50/70' : 'hover:bg-surface-subtle'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded bg-slate-900 text-white">
                    {u.flatNo}
                  </span>
                  <span className="font-bold text-sm text-ink-primary">{u.residentName}</span>
                </div>
                <p className="text-xs text-ink-secondary mt-1">
                  {u.tower} • {u.bhkType} ({u.sqFt} sq.ft) • Intercom #{u.intercomExt}
                </p>
              </div>
              <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${OCCUPANCY_STYLE[u.occupancy]}`}>
                {u.occupancy.replace('_', ' ')}
              </span>
            </button>
          ))}
        </div>

        {activeUnit && (
          <div className="lg:col-span-5 bg-surface-card rounded-2xl border border-line p-6 space-y-4">
            <div className="flex items-start justify-between border-b border-line pb-4">
              <div>
                <span className="font-mono text-xs font-bold text-sky-600">
                  {activeUnit.tower} • Floor {activeUnit.floor}
                </span>
                <h2 className="text-xl font-extrabold text-ink-primary mt-0.5">
                  Flat {activeUnit.flatNo} — {activeUnit.residentName}
                </h2>
                <p className="text-xs text-ink-secondary mt-0.5">
                  Owner: {activeUnit.ownerName} • {activeUnit.bhkType} ({activeUnit.sqFt} sq.ft)
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-surface-subtle border border-line">
                <span className="text-ink-muted inline-flex items-center gap-1">
                  <Phone className="w-3 h-3" /> Contact &amp; Intercom
                </span>
                <p className="font-bold text-ink-primary mt-1">{activeUnit.phone}</p>
                <p className="font-mono text-[11px] text-sky-600">Ext #{activeUnit.intercomExt}</p>
              </div>
              <div className="p-3 rounded-xl bg-surface-subtle border border-line">
                <span className="text-ink-muted inline-flex items-center gap-1">
                  <Car className="w-3 h-3" /> Parking &amp; Vehicles
                </span>
                <p className="font-bold text-ink-primary mt-1">{activeUnit.parkingSlot}</p>
                <p className="font-mono text-[11px] text-ink-secondary">
                  {activeUnit.vehicleNumbers.join(', ') || 'None'}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-surface-subtle border border-line">
                <span className="text-ink-muted inline-flex items-center gap-1">
                  <Building2 className="w-3 h-3" /> Move-In / Lease
                </span>
                <p className="font-bold text-ink-primary mt-1">{activeUnit.moveInDate}</p>
                {activeUnit.leaseExpiry && (
                  <p className="text-[11px] text-amber-600">Lease ends {activeUnit.leaseExpiry}</p>
                )}
              </div>
              <div className="p-3 rounded-xl bg-surface-subtle border border-line">
                <span className="text-ink-muted">RWA Balance Due</span>
                <p className={`text-base font-extrabold mt-1 ${activeUnit.maintenanceDue > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                  ₹{activeUnit.maintenanceDue.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-surface-card rounded-2xl border border-line max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h3 className="text-base font-bold text-ink-primary">Register Flat / Resident</h3>
              <button type="button" onClick={() => setShowAdd(false)}>
                <X className="w-4 h-4 text-ink-muted" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={form.tower}
                  onChange={(e) => setForm((f) => ({ ...f, tower: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-line bg-surface-subtle"
                >
                  <option value="Tower A">Tower A</option>
                  <option value="Tower B">Tower B</option>
                  <option value="Tower C">Tower C</option>
                  <option value="Tower D">Tower D</option>
                </select>
                <input
                  type="text"
                  required
                  placeholder="Flat No (e.g. A-503)"
                  value={form.flatNo}
                  onChange={(e) => setForm((f) => ({ ...f, flatNo: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-line bg-surface-subtle"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Owner Name *"
                  value={form.ownerName}
                  onChange={(e) => setForm((f) => ({ ...f, ownerName: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-line bg-surface-subtle"
                />
                <input
                  type="text"
                  placeholder="Resident Name (if tenant)"
                  value={form.residentName}
                  onChange={(e) => setForm((f) => ({ ...f, residentName: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-line bg-surface-subtle"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="tel"
                  placeholder="Phone"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-line bg-surface-subtle"
                />
                <input
                  type="text"
                  placeholder="Vehicle Plate (OD-02-...)"
                  value={form.vehiclePlate}
                  onChange={(e) => setForm((f) => ({ ...f, vehiclePlate: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-line bg-surface-subtle"
                />
              </div>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-sky-600 text-white font-bold">
                Save Flat Record
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
