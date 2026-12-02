'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Building2,
  Eye,
  FileSpreadsheet,
  LayoutGrid,
  Move,
  Printer,
  Settings,
  Sparkles,
  Tag,
} from 'lucide-react';
import { computeRoomPhysicalCapacity } from '@businessos/shared';
import { useSeatingPlannerStore } from '@/store/seating-planner-store';
import { RoomLayoutDesignerPanel } from './RoomLayoutDesignerPanel';
import { SeatingGeneratorManualEditorPanel } from './SeatingGeneratorManualEditorPanel';
import { SeatingSlipsReportsSettingsPanel } from './SeatingSlipsReportsSettingsPanel';

type PlannerSubTab =
  | 'ROOMS'
  | 'DESIGNER'
  | 'TABLES'
  | 'GENERATE'
  | 'MANUAL_EDITOR'
  | 'CHART'
  | 'SLIPS'
  | 'TABLE_LABELS'
  | 'REPORTS'
  | 'SETTINGS';

export function SeatingPlannerHub({ onToast }: { onToast: (msg: string, isErr?: boolean) => void }) {
  const store = useSeatingPlannerStore();
  const [subTab, setSubTab] = useState<PlannerSubTab>('DESIGNER');

  const activePlan = useMemo(
    () => store.plans.find((p) => p.id === store.activePlanId) || store.plans[0],
    [store.plans, store.activePlanId]
  );

  const totalTables = useMemo(() => store.rooms.reduce((a, r) => a + r.tables.length, 0), [store.rooms]);
  const totalCap = useMemo(
    () => store.rooms.filter((r) => r.status === 'ACTIVE').reduce((a, r) => a + computeRoomPhysicalCapacity(r).activeSeats, 0),
    [store.rooms]
  );
  const planSeated = useMemo(
    () => store.allocations.filter((a) => a.seatingPlanId === activePlan?.id).length,
    [store.allocations, activePlan]
  );

  const navItems: { id: PlannerSubTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'ROOMS', label: '1. Exam Rooms', icon: Building2 },
    { id: 'DESIGNER', label: '2. Visual Layout Designer', icon: Move },
    { id: 'TABLES', label: '3. Table & Seat Matrix', icon: LayoutGrid },
    { id: 'GENERATE', label: '4. Generate & Approve', icon: Sparkles },
    { id: 'MANUAL_EDITOR', label: '5. Manual Seat Editor', icon: ArrowLeftRight },
    { id: 'CHART', label: '6. Room Seating Chart', icon: Eye },
    { id: 'SLIPS', label: '7. Student Slips & Print', icon: Printer },
    { id: 'TABLE_LABELS', label: '8. Table-Wise Labels', icon: Tag },
    { id: 'REPORTS', label: '9. Seating Reports', icon: FileSpreadsheet },
    { id: 'SETTINGS', label: '10. Seating Settings', icon: Settings },
  ];

  return (
    <div className="space-y-5">
      {/* Physical Seating Command Summary */}
      <div className="bg-slate-900 text-white rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-300 font-bold">
            Examination → Seating Planner → Physical Room & Table Engine
          </span>
          <h2 className="text-lg font-black mt-0.5">
            {activePlan?.title || 'Dynamic Seating Plan Workspace'}
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">
            {store.rooms.length} Rooms • {totalTables} Physical Tables • {totalCap} Active Seats • {planSeated} Assigned Students
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={activePlan?.id || ''}
            onChange={(e) => store.setActivePlanId(e.target.value)}
            className="px-3 py-2 text-xs font-bold bg-slate-800 text-white border border-slate-700 rounded-xl"
          >
            {store.plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} [{p.status}]
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 10 Submodule Nav Pills */}
      <div className="flex flex-wrap gap-1.5 bg-slate-50 border border-slate-200 p-2 rounded-2xl print:hidden">
        {navItems.map((it) => {
          const Icon = it.icon;
          const active = subTab === it.id;
          return (
            <button
              key={it.id}
              onClick={() => setSubTab(it.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                active ? 'bg-indigo-600 text-white shadow-xs' : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{it.label}</span>
            </button>
          );
        })}
      </div>

      {(subTab === 'ROOMS' || subTab === 'DESIGNER' || subTab === 'TABLES') && (
        <RoomLayoutDesignerPanel subView={subTab} onToast={onToast} />
      )}
      {(subTab === 'GENERATE' || subTab === 'MANUAL_EDITOR' || subTab === 'CHART') && (
        <SeatingGeneratorManualEditorPanel subView={subTab} onToast={onToast} />
      )}
      {(subTab === 'SLIPS' || subTab === 'TABLE_LABELS' || subTab === 'REPORTS' || subTab === 'SETTINGS') && (
        <SeatingSlipsReportsSettingsPanel subView={subTab} onToast={onToast} />
      )}
    </div>
  );
}
