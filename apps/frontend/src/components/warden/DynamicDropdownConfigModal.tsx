'use client';

import React, { useEffect, useState } from 'react';
import { Building2, Lock, Plus, Sliders, Trash2, X } from 'lucide-react';
import { type CampusDropdownCategory, INITIAL_WARDEN_DROPDOWNS, useWebCampusStore } from '@/store/campus-store';

interface Props {
  open: boolean;
  onClose: () => void;
  isOwnerOrAdmin: boolean;
  actorName: string;
  initialTab?: CampusDropdownCategory | 'buildings';
}

type ModalTab = CampusDropdownCategory | 'buildings';

const TABS: { id: ModalTab; label: string }[] = [
  { id: 'academicYears', label: 'Academic Years' },
  { id: 'buildings', label: 'Hostels & Blocks' },
  { id: 'floors', label: 'Floors' },
  { id: 'rooms', label: 'Rooms' },
  { id: 'genders', label: 'Block Categories' },
  { id: 'shifts', label: 'Duty Shifts' },
  { id: 'roles', label: 'Roles (Owner/Principal+)' },
];

export default function DynamicDropdownConfigModal({
  open,
  onClose,
  isOwnerOrAdmin,
  actorName,
  initialTab = 'academicYears',
}: Props) {
  const {
    buildings,
    dropdownOptions,
    addDropdownOption,
    removeDropdownOption,
    addHostelBuilding,
  } = useWebCampusStore();

  const reg = dropdownOptions || INITIAL_WARDEN_DROPDOWNS;
  const [tab, setTab] = useState<ModalTab>(initialTab);
  useEffect(() => {
    if (open && initialTab) {
      setTab(initialTab);
    }
  }, [open, initialTab]);
  const [valInput, setValInput] = useState('');
  const [labelInput, setLabelInput] = useState('');
  const [notice, setNotice] = useState<{ ok: boolean; msg: string } | null>(null);

  // Add Hostel Building state
  const [hbName, setHbName] = useState('');
  const [hbCode, setHbCode] = useState('');
  const [hbType, setHbType] = useState('BOYS');
  const [hbFloors, setHbFloors] = useState('4');
  const [hbRooms, setHbRooms] = useState('40');
  const [hbCap, setHbCap] = useState('160');
  const [hbWarden, setHbWarden] = useState('');
  const [hbPhone, setHbPhone] = useState('+91 9800000000');

  if (!open) return null;

  const currentList = tab !== 'buildings' ? reg[tab] || [] : [];

  const handleAddOption = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwnerOrAdmin || tab === 'buildings') return;
    const rawVal = valInput.trim();
    const rawLabel = labelInput.trim() || rawVal;
    const res = addDropdownOption(tab, { value: rawVal, label: rawLabel }, actorName);
    if (!res.ok) {
      setNotice({ ok: false, msg: res.error || 'Could not add option.' });
      return;
    }
    setNotice({ ok: true, msg: `Added "${rawLabel}" cleanly.` });
    setValInput('');
    setLabelInput('');
  };

  const handleAddBuilding = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwnerOrAdmin) return;
    const res = addHostelBuilding(
      {
        name: hbName,
        code: hbCode,
        type: hbType,
        totalFloors: Number(hbFloors) || 4,
        totalRooms: Number(hbRooms) || 40,
        capacity: Number(hbCap) || 160,
        wardenName: hbWarden || 'Assigned Warden',
        contactPhone: hbPhone,
      },
      actorName,
    );
    if (!res.ok) {
      setNotice({ ok: false, msg: res.error || 'Could not create hostel block.' });
      return;
    }
    setNotice({ ok: true, msg: `Added Hostel "${hbName}" and synced Floors & Block Categories.` });
    setHbName('');
    setHbCode('');
  };

  const placeholderForTab = (): { val: string; lbl: string } => {
    switch (tab) {
      case 'academicYears':
        return { val: '2027-28', lbl: 'AY 2027-28' };
      case 'floors':
        return { val: '6', lbl: 'Floor 6' };
      case 'rooms':
        return { val: '601', lbl: 'Room 601' };
      case 'genders':
        return { val: 'CO_ED', lbl: 'Co-Ed / PG Wing' };
      case 'shifts':
        return { val: 'GENERAL', lbl: 'General Shift (9 AM - 5 PM)' };
      case 'roles':
        return { val: 'NIGHT_PATROL_OFFICER', lbl: 'Night Patrol Officer' };
      default:
        return { val: 'VALUE', lbl: 'Display Label' };
    }
  };

  const ph = placeholderForTab();

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl border border-line shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden text-xs">
        <div className="px-6 py-4 border-b border-line bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-ink-primary">
                Dynamic Filter & Role Dropdown Configurator
              </h3>
              <p className="text-[11px] text-ink-muted">
                Owner & Principal / Admin controlled master options across Hostel Command, Staff Roster & RBAC
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-xl hover:bg-slate-200 text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Category Pills */}
        <div className="px-6 py-3 border-b border-line flex flex-wrap gap-1.5 bg-white">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setNotice(null);
              }}
              className={`px-3 py-1.5 rounded-xl font-bold transition ${
                tab === t.id ? 'bg-slate-900 text-white' : 'bg-surface-subtle text-ink-secondary hover:text-ink-primary'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {!isOwnerOrAdmin && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center gap-2 font-semibold">
              <Lock className="w-4 h-4 text-amber-700 shrink-0" />
              <span>Only Tenant Owner or Principal / Admin may add or remove master dropdown values.</span>
            </div>
          )}

          {notice && (
            <div
              className={`p-3 rounded-xl border font-semibold ${
                notice.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {notice.msg}
            </div>
          )}

          {tab === 'buildings' ? (
            <div className="space-y-4">
              {isOwnerOrAdmin && (
                <form onSubmit={handleAddBuilding} className="p-4 rounded-2xl bg-surface-subtle border border-line space-y-3">
                  <div className="font-bold text-ink-primary flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-indigo-600" /> Add New Hostel / Residential Block
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      required
                      value={hbName}
                      onChange={(e) => setHbName(e.target.value)}
                      placeholder="Hostel Name (e.g. Aryabhata Wing)"
                      className="px-3 py-2 rounded-xl border border-line bg-white"
                    />
                    <input
                      required
                      value={hbCode}
                      onChange={(e) => setHbCode(e.target.value)}
                      placeholder="Code (e.g. HB-ARY)"
                      className="px-3 py-2 rounded-xl border border-line bg-white font-mono"
                    />
                    <select
                      value={hbType}
                      onChange={(e) => setHbType(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-line bg-white font-semibold"
                    >
                      {reg.genders.map((g) => (
                        <option key={g.id} value={g.value}>
                          {g.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    <input
                      type="number"
                      min={1}
                      value={hbFloors}
                      onChange={(e) => setHbFloors(e.target.value)}
                      placeholder="Floors"
                      className="px-3 py-2 rounded-xl border border-line bg-white"
                    />
                    <input
                      type="number"
                      min={1}
                      value={hbRooms}
                      onChange={(e) => setHbRooms(e.target.value)}
                      placeholder="Total Rooms"
                      className="px-3 py-2 rounded-xl border border-line bg-white"
                    />
                    <input
                      type="number"
                      min={1}
                      value={hbCap}
                      onChange={(e) => setHbCap(e.target.value)}
                      placeholder="Bed Capacity"
                      className="px-3 py-2 rounded-xl border border-line bg-white"
                    />
                    <input
                      value={hbWarden}
                      onChange={(e) => setHbWarden(e.target.value)}
                      placeholder="Assigned Warden"
                      className="px-3 py-2 rounded-xl border border-line bg-white"
                    />
                    <button
                      type="submit"
                      className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold inline-flex items-center justify-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Hostel
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-2">
                {buildings.map((b) => (
                  <div key={b.id} className="p-3 rounded-xl border border-line flex items-center justify-between">
                    <div>
                      <span className="font-bold text-ink-primary">{b.name}</span>
                      <span className="ml-2 px-2 py-0.5 rounded bg-slate-100 font-mono text-[10px]">{b.code}</span>
                      <div className="text-[11px] text-ink-muted">
                        {b.type} • {b.totalFloors} Floors • {b.totalRooms} Rooms • Cap {b.capacity} • Warden: {b.wardenName}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {isOwnerOrAdmin && (
                <form onSubmit={handleAddOption} className="p-4 rounded-2xl bg-surface-subtle border border-line flex flex-col sm:flex-row gap-2.5">
                  <input
                    required
                    value={valInput}
                    onChange={(e) => setValInput(e.target.value)}
                    placeholder={`Code / Value (e.g. ${ph.val})`}
                    className="flex-1 px-3 py-2 rounded-xl border border-line bg-white font-mono"
                  />
                  <input
                    value={labelInput}
                    onChange={(e) => setLabelInput(e.target.value)}
                    placeholder={`Display Label (e.g. ${ph.lbl})`}
                    className="flex-1 px-3 py-2 rounded-xl border border-line bg-white"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold inline-flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <Plus className="w-4 h-4" /> Add Option
                  </button>
                </form>
              )}

              <div className="divide-y divide-line border border-line rounded-2xl overflow-hidden">
                {currentList.map((opt) => (
                  <div key={opt.id} className="px-4 py-2.5 flex items-center justify-between bg-white">
                    <div className="flex items-center gap-2.5">
                      <span className="px-2 py-0.5 rounded bg-slate-100 font-mono font-bold text-[10px] text-slate-700">
                        {opt.value}
                      </span>
                      <span className="font-semibold text-ink-primary">{opt.label}</span>
                      {opt.isSystem && (
                        <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-semibold">
                          Core
                        </span>
                      )}
                    </div>
                    {isOwnerOrAdmin && !opt.isSystem && (
                      <button
                        type="button"
                        onClick={() => removeDropdownOption(tab, opt.id, actorName)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                        title="Remove Custom Option"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
