'use client';

import React, { useMemo, useState } from 'react';
import { BedDouble, Building2, Plus, Search, Sliders, X } from 'lucide-react';
import { canManageStaffProvisioning } from '@businessos/shared';
import DynamicDropdownConfigModal from '@/components/warden/DynamicDropdownConfigModal';
import { useAuthStore } from '@/store/auth-store';
import { useWebCampusStore } from '@/store/campus-store';

export default function HostelPage() {
  const { buildings, students, allocateBed } = useWebCampusStore();
  const { user, activeMembership, previewRoleId } = useAuthStore();
  const isOwnerOrAdmin = canManageStaffProvisioning(activeMembership?.role, previewRoleId);
  const actorName = user ? `${user.firstName} ${user.lastName}`.trim() : 'Campus Admin';
  const [manageHostelOpen, setManageHostelOpen] = useState(false);
  const [selectedBuildingId, setSelectedBuildingId] = useState(buildings[0]?.id ?? 'hb-1');
  const [query, setQuery] = useState('');
  const [allocOpen, setAllocOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [roomInput, setRoomInput] = useState('104');

  const dayScholars = useMemo(() => students.filter((s) => !s.isHosteller).slice(0, 20), [students]);

  const residents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students
      .filter((s) => s.isHosteller && s.buildingId === selectedBuildingId)
      .filter((s) => !q || s.name.toLowerCase().includes(q) || s.rollNo.toLowerCase().includes(q) || (s.roomNumber ?? '').includes(q))
      .slice(0, 30);
  }, [students, selectedBuildingId, query]);

  const handleAllocate = (e: React.FormEvent) => {
    e.preventDefault();
    const stuId = selectedStudentId || dayScholars[0]?.id;
    if (!stuId || !roomInput.trim()) return;
    allocateBed(stuId, selectedBuildingId, roomInput.trim());
    setAllocOpen(false);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-primary">
            <BedDouble className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-ink-primary">Hostel Buildings & Room Allocation</h1>
            <p className="text-xs text-ink-secondary mt-0.5">
              {buildings.length} Residential Blocks • Room Matrix, Facilities & Bed Assignment
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isOwnerOrAdmin && (
            <button
              type="button"
              onClick={() => setManageHostelOpen(true)}
              className="px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-800 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-indigo-100 transition"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Add Hostel / Dropdowns</span>
            </button>
          )}
          <button
            onClick={() => {
              setSelectedStudentId(dayScholars[0]?.id ?? '');
              setAllocOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-primary text-white text-xs font-bold inline-flex items-center gap-2 hover:opacity-90 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Allocate Hostel Bed</span>
          </button>
        </div>
      </div>

      <DynamicDropdownConfigModal
        open={manageHostelOpen}
        onClose={() => setManageHostelOpen(false)}
        isOwnerOrAdmin={isOwnerOrAdmin}
        actorName={actorName}
        initialTab="buildings"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {buildings.map((b) => {
          const active = b.id === selectedBuildingId;
          const pct = Math.round((b.occupancy / b.capacity) * 100);
          return (
            <button
              key={b.id}
              onClick={() => setSelectedBuildingId(b.id)}
              className={`text-left bg-surface-card border rounded-2xl p-4 shadow-card transition space-y-2 ${
                active ? 'border-primary ring-2 ring-primary/15' : 'border-line hover:border-primary/40'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-ink-primary">{b.name}</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-surface-subtle border border-line">
                  {b.type}
                </span>
              </div>
              <div className="text-xs text-ink-muted">Warden: {b.wardenName}</div>
              <div className="w-full h-1.5 rounded-full bg-line overflow-hidden">
                <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
              </div>
              <div className="text-xs font-mono text-ink-secondary">
                {b.occupancy}/{b.capacity} Beds ({b.capacity - b.occupancy} free)
              </div>
            </button>
          );
        })}
      </div>

      <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-ink-primary flex items-center gap-2">
            <Building2 className="w-4 h-4 text-primary" />
            <span>Residents in {buildings.find((b) => b.id === selectedBuildingId)?.name}</span>
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-2.5" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search student, roll no, room..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs text-ink-primary"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {residents.map((s) => (
            <div key={s.id} className="p-3.5 rounded-2xl bg-surface-subtle border border-line flex items-center justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-ink-primary">{s.name}</div>
                <div className="text-xs text-ink-muted">{s.rollNo} • {s.batch}</div>
                <div className="text-[11px] text-ink-secondary mt-0.5">Parent: {s.parentPhone}</div>
              </div>
              <div className="text-right shrink-0">
                <span className="inline-block px-2.5 py-1 rounded-lg bg-indigo-50 text-primary text-xs font-mono font-bold">
                  Room {s.roomNumber}
                </span>
                <div className={`text-[10px] font-bold mt-1 ${s.movementStatus === 'INSIDE_CAMPUS' ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {s.movementStatus.replace('_', ' ')}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {allocOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <form onSubmit={handleAllocate} className="bg-surface-card border border-line rounded-3xl p-6 w-full max-w-md space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-ink-primary">Allocate Hostel Bed</h3>
              <button type="button" onClick={() => setAllocOpen(false)} className="text-ink-muted hover:text-ink-primary">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-ink-secondary">Day Scholar Student</label>
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs text-ink-primary"
              >
                {dayScholars.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.rollNo}) — {s.batch}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-ink-secondary">Room Number</label>
              <input
                value={roomInput}
                onChange={(e) => setRoomInput(e.target.value)}
                placeholder="e.g. 204"
                required
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs text-ink-primary"
              />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-primary text-white text-xs font-bold">
              Confirm Bed Allocation
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
