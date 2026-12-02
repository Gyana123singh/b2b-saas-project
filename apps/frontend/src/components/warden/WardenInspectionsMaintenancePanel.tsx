'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  BedDouble,
  CheckCircle2,
  ClipboardList,
  Plus,
  ShieldAlert,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  type ComplaintStatus,
  formatINR,
  type HostelInspection,
  type InspectionType,
  useWebCampusStore,
} from '@/store/campus-store';

interface Props {
  selectedBuildingId: string;
}

const INSPECTION_TYPES: InspectionType[] = [
  'DAILY_ROOM',
  'WEEKLY_HOSTEL',
  'HYGIENE_SANITATION',
  'ELECTRICAL_SAFETY',
  'FIRE_SAFETY',
  'WATER_PLUMBING',
  'WASHROOM_CLEANLINESS',
  'COMMON_AREA',
  'SURPRISE_INSPECTION',
];

const MAINTENANCE_CATEGORIES = [
  'ELECTRICAL',
  'PLUMBING',
  'CARPENTRY',
  'FURNITURE',
  'WATER_SUPPLY',
  'WIFI',
  'CLEANING',
  'PEST_CONTROL',
  'SAFETY',
  'CCTV_LOCK',
  'MEDICAL_EQUIPMENT',
  'MESS_FACILITY',
];

const MAINTENANCE_STATUSES: ComplaintStatus[] = [
  'NEW',
  'OPEN',
  'ASSIGNED',
  'IN_PROGRESS',
  'WAITING_FOR_PARTS',
  'WAITING_FOR_APPROVAL',
  'COMPLETED',
  'VERIFIED',
  'RESOLVED',
  'REJECTED',
  'CANCELLED',
];

export default function WardenInspectionsMaintenancePanel({ selectedBuildingId }: Props) {
  const {
    buildings,
    students,
    roomCapacities,
    inspections,
    checklistTemplates,
    complaints,
    activeWardenActor,
    createInspection,
    completeInspection,
    verifyCloseInspection,
    addChecklistTemplate,
    submitComplaint,
    updateMaintenanceTicket,
    transferStudentRoom,
  } = useWebCampusStore();

  const [subTab, setSubTab] = useState<'INSPECTIONS' | 'MAINTENANCE' | 'ROOMS_TRANSFERS'>('INSPECTIONS');
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Inspection creation
  const [insTitle, setInsTitle] = useState('Evening Hygiene & Lock Sweep');
  const [insType, setInsType] = useState<InspectionType>('DAILY_ROOM');
  const [insBuildingId, setInsBuildingId] = useState(selectedBuildingId !== 'ALL' ? selectedBuildingId : buildings[0]?.id || 'hb-1');
  const [insRoom, setInsRoom] = useState('101');
  const [insAssignee, setInsAssignee] = useState('Suresh Nair (Supervisor)');
  const [insTplId, setInsTplId] = useState(checklistTemplates[0]?.id || 'chk-tpl-1');

  // Interactive runner
  const [activeRunner, setActiveRunner] = useState<HostelInspection | null>(null);
  const [runnerItems, setRunnerItems] = useState<HostelInspection['items']>([]);

  // Template builder
  const [tplName, setTplName] = useState('');
  const [tplItemLabel, setTplItemLabel] = useState('');

  // Maintenance ticket creation
  const [mtTitle, setMtTitle] = useState('');
  const [mtCategory, setMtCategory] = useState('ELECTRICAL');
  const [mtBuildingId, setMtBuildingId] = useState(selectedBuildingId !== 'ALL' ? selectedBuildingId : buildings[0]?.id || 'hb-1');
  const [mtRoom, setMtRoom] = useState('101');
  const [mtPriority, setMtPriority] = useState<'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'>('HIGH');
  const [expenseEdits, setExpenseEdits] = useState<Record<string, { expense: string; parts: string }>>({});

  // Room transfer tool
  const [matrixBuildingId, setMatrixBuildingId] = useState(selectedBuildingId !== 'ALL' ? selectedBuildingId : buildings[0]?.id || 'hb-1');
  const [transferStudentId, setTransferStudentId] = useState(students[0]?.id || 'cstu-1');
  const [transferTargetRoom, setTransferTargetRoom] = useState('102');
  const [transferReason, setTransferReason] = useState('Study group relocation / AC room upgrade');

  const filteredInspections = useMemo(
    () => inspections.filter((i) => selectedBuildingId === 'ALL' || i.buildingId === selectedBuildingId),
    [inspections, selectedBuildingId],
  );

  const avgHygieneScore = useMemo(() => {
    if (filteredInspections.length === 0) return 100;
    return Math.round(filteredInspections.reduce((acc, i) => acc + i.scorePct, 0) / filteredInspections.length);
  }, [filteredInspections]);

  const filteredComplaints = useMemo(
    () => complaints.filter((c) => selectedBuildingId === 'ALL' || !c.buildingId || c.buildingId === selectedBuildingId),
    [complaints, selectedBuildingId],
  );

  const roomMatrix = useMemo(() => {
    const map: Record<string, { room: string; occupants: typeof students; capacity: number }> = {};
    students
      .filter((s) => s.isHosteller && s.buildingId === matrixBuildingId && s.roomNumber)
      .forEach((s) => {
        const rm = s.roomNumber!;
        if (!map[rm]) {
          map[rm] = { room: rm, occupants: [], capacity: roomCapacities[`${matrixBuildingId}:${rm}`] ?? 4 };
        }
        map[rm].occupants.push(s);
      });
    return Object.values(map).sort((a, b) => a.room.localeCompare(b.room));
  }, [students, matrixBuildingId, roomCapacities]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-surface-subtle p-1 rounded-xl border border-line gap-1">
          {[
            { id: 'INSPECTIONS', label: `Inspections & Hygiene (${avgHygieneScore}%)` },
            { id: 'MAINTENANCE', label: `Maintenance & Expenses (${filteredComplaints.length})` },
            { id: 'ROOMS_TRANSFERS', label: 'Rooms, Beds & Transfers' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                subTab === t.id ? 'bg-surface-card text-ink-primary shadow-sm border border-line' : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {banner && (
        <div className={`px-4 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between ${
          banner.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'
        }`}>
          <span>{banner.text}</span>
          <button onClick={() => setBanner(null)} className="underline ml-3">Dismiss</button>
        </div>
      )}

      {/* INSPECTIONS TAB */}
      {subTab === 'INSPECTIONS' && (
        <div className="space-y-5">
          {/* Interactive Runner */}
          {activeRunner && (
            <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-amber-950">Running Inspection: {activeRunner.title}</h4>
                  <p className="text-xs text-amber-800">{activeRunner.buildingName} • Room {activeRunner.roomNumber} (Failed items auto-create Maintenance Tickets)</p>
                </div>
                <button onClick={() => setActiveRunner(null)} className="text-xs text-amber-900 underline">Cancel</button>
              </div>
              <div className="space-y-2">
                {runnerItems.map((it, idx) => (
                  <div key={it.id} className="bg-white p-3 rounded-xl border border-amber-200 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink-primary flex-1">{it.label}</span>
                    <div className="flex items-center gap-1.5">
                      {(['PASS', 'FAIL', 'NA'] as const).map((r) => (
                        <button
                          key={r}
                          onClick={() =>
                            setRunnerItems((prev) => prev.map((x, j) => (j === idx ? { ...x, result: r } : x)))
                          }
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                            it.result === r
                              ? r === 'PASS'
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : r === 'FAIL'
                                ? 'bg-red-600 text-white border-red-600'
                                : 'bg-slate-600 text-white border-slate-600'
                              : 'bg-surface-subtle text-ink-secondary border-line'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <button
                onClick={() => {
                  const res = completeInspection(activeRunner.id, runnerItems, activeWardenActor);
                  setActiveRunner(null);
                  setBanner({
                    type: 'ok',
                    text: `Inspection completed (Hygiene Score ${res.scorePct}%). Auto-created ${res.spawnedComplaintIds.length} maintenance ticket(s).`,
                  });
                }}
                className="px-4 py-2 rounded-xl bg-amber-700 text-white text-xs font-semibold"
              >
                Submit Inspection & Spawn Corrective Tickets
              </button>
            </div>
          )}

          {/* Create Inspection + Quick Template */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 bg-surface-card border border-line rounded-2xl p-4 space-y-3">
              <h4 className="text-xs font-bold text-ink-primary uppercase tracking-wider inline-flex items-center gap-1.5">
                <ClipboardList className="w-4 h-4 text-primary" /> Schedule Room / Hostel Inspection
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                <input
                  value={insTitle}
                  onChange={(e) => setInsTitle(e.target.value)}
                  placeholder="Inspection title"
                  className="px-3 py-2 text-xs rounded-xl border border-line bg-surface-subtle text-ink-primary"
                />
                <select
                  value={insType}
                  onChange={(e) => setInsType(e.target.value as InspectionType)}
                  className="px-3 py-2 text-xs rounded-xl border border-line bg-surface-subtle text-ink-primary"
                >
                  {INSPECTION_TYPES.map((t) => (
                    <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
                  ))}
                </select>
                <select
                  value={insBuildingId}
                  onChange={(e) => setInsBuildingId(e.target.value)}
                  className="px-3 py-2 text-xs rounded-xl border border-line bg-surface-subtle text-ink-primary"
                >
                  {buildings.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
                <input
                  value={insRoom}
                  onChange={(e) => setInsRoom(e.target.value)}
                  placeholder="Room (e.g. 101)"
                  className="px-3 py-2 text-xs rounded-xl border border-line bg-surface-subtle text-ink-primary"
                />
                <select
                  value={insTplId}
                  onChange={(e) => setInsTplId(e.target.value)}
                  className="px-3 py-2 text-xs rounded-xl border border-line bg-surface-subtle text-ink-primary"
                >
                  {checklistTemplates.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
                <button
                  onClick={() => {
                    createInspection({
                      title: insTitle,
                      type: insType,
                      buildingId: insBuildingId,
                      floor: Number(insRoom[0]) || 1,
                      roomNumber: insRoom,
                      assignedTo: insAssignee,
                      scheduledDate: '2026-11-28',
                      templateId: insTplId,
                    });
                    setBanner({ type: 'ok', text: `Scheduled "${insTitle}" for Room ${insRoom}.` });
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
                >
                  + Create Inspection
                </button>
              </div>
            </div>

            {/* Custom Checklist Builder */}
            <div className="bg-surface-card border border-line rounded-2xl p-4 space-y-2.5">
              <h4 className="text-xs font-bold text-ink-primary uppercase tracking-wider inline-flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-emerald-600" /> Custom Checklist Builder
              </h4>
              <input
                value={tplName}
                onChange={(e) => setTplName(e.target.value)}
                placeholder="Template name (e.g. Rainy Monsoon Leak Audit)"
                className="w-full px-3 py-1.5 text-xs rounded-xl border border-line bg-surface-subtle text-ink-primary"
              />
              <input
                value={tplItemLabel}
                onChange={(e) => setTplItemLabel(e.target.value)}
                placeholder="Primary critical check item"
                className="w-full px-3 py-1.5 text-xs rounded-xl border border-line bg-surface-subtle text-ink-primary"
              />
              <button
                onClick={() => {
                  if (!tplName.trim() || !tplItemLabel.trim()) return;
                  addChecklistTemplate({
                    name: tplName.trim(),
                    type: insType,
                    items: [{ id: `ci-${Date.now()}`, label: tplItemLabel.trim(), category: 'Custom', critical: true }],
                  });
                  setTplName('');
                  setTplItemLabel('');
                  setBanner({ type: 'ok', text: 'Custom inspection checklist template saved.' });
                }}
                className="w-full py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
              >
                Save Checklist Template
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {filteredInspections.map((ins) => (
              <div key={ins.id} className="bg-surface-card border border-line rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-ink-primary">{ins.title}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      ins.status === 'VERIFIED_CLOSED'
                        ? 'bg-emerald-50 text-emerald-700'
                        : ins.status === 'VIOLATION_FLAGGED'
                        ? 'bg-red-50 text-red-700'
                        : 'bg-amber-50 text-amber-800'
                    }`}>
                      {ins.status.replace(/_/g, ' ')} • Hygiene {ins.scorePct}%
                    </span>
                  </div>
                  <div className="text-xs text-ink-muted mt-0.5">
                    {ins.buildingName} Floor {ins.floor} Rm {ins.roomNumber} • Assigned: {ins.assignedTo}
                    {ins.linkedComplaintIds.length > 0 && ` • Linked Maintenance: ${ins.linkedComplaintIds.join(', ')}`}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {ins.status !== 'VERIFIED_CLOSED' && (
                    <button
                      onClick={() => {
                        setActiveRunner(ins);
                        setRunnerItems(ins.items);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                    >
                      Run Checklist
                    </button>
                  )}
                  {ins.status !== 'VERIFIED_CLOSED' && (
                    <button
                      onClick={() => {
                        verifyCloseInspection(ins.id, activeWardenActor);
                        setBanner({ type: 'ok', text: `Inspection ${ins.title} verified & closed.` });
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Verify & Close
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MAINTENANCE TAB */}
      {subTab === 'MAINTENANCE' && (
        <div className="space-y-4">
          <div className="bg-surface-card border border-line rounded-2xl p-4 grid grid-cols-1 md:grid-cols-5 gap-2.5">
            <input
              value={mtTitle}
              onChange={(e) => setMtTitle(e.target.value)}
              placeholder="Maintenance issue title (e.g. Geyser thermostat)"
              className="md:col-span-2 px-3 py-2 text-xs rounded-xl border border-line bg-surface-subtle text-ink-primary"
            />
            <select
              value={mtCategory}
              onChange={(e) => setMtCategory(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-line bg-surface-subtle text-ink-primary"
            >
              {MAINTENANCE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>
              ))}
            </select>
            <select
              value={mtBuildingId}
              onChange={(e) => setMtBuildingId(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-line bg-surface-subtle text-ink-primary"
            >
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
            <div className="flex gap-2">
              <input
                value={mtRoom}
                onChange={(e) => setMtRoom(e.target.value)}
                placeholder="Rm"
                className="w-16 px-2.5 py-2 text-xs rounded-xl border border-line bg-surface-subtle text-ink-primary"
              />
              <button
                onClick={() => {
                  if (!mtTitle.trim()) return;
                  const b = buildings.find((x) => x.id === mtBuildingId);
                  submitComplaint({
                    studentName: activeWardenActor,
                    roomNumber: mtRoom,
                    buildingName: b?.name || 'Hostel',
                    buildingId: mtBuildingId,
                    category: mtCategory,
                    title: mtTitle.trim(),
                    description: `Logged from Warden Maintenance Desk (${mtPriority})`,
                    priority: mtPriority,
                  });
                  setMtTitle('');
                  setBanner({ type: 'ok', text: `Maintenance ticket logged in shared Hostel Complaints ledger.` });
                }}
                className="flex-1 px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold inline-flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Create
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {filteredComplaints.map((c) => {
              const edit = expenseEdits[c.id] || {
                expense: String(c.expenseINR || 0),
                parts: c.partsUsed || '',
              };
              return (
                <div key={c.id} className="bg-surface-card border border-line rounded-2xl p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <Wrench className="w-4 h-4 text-amber-600" />
                        <span className="text-sm font-bold text-ink-primary">{c.title}</span>
                        {c.sourceInspectionId && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">From Inspection</span>
                        )}
                      </div>
                      <p className="text-xs text-ink-muted mt-0.5">
                        {c.buildingName} Rm {c.roomNumber} • {c.category} • Priority: {c.priority}
                        {c.expenseINR ? ` • Cost: ${formatINR(c.expenseINR)}` : ''}
                      </p>
                    </div>
                    <select
                      value={c.status}
                      onChange={(e) => {
                        updateMaintenanceTicket(c.id, { status: e.target.value as ComplaintStatus }, activeWardenActor);
                        setBanner({ type: 'ok', text: `Ticket ${c.id} status moved to ${e.target.value}.` });
                      }}
                      className="px-2.5 py-1 text-xs rounded-lg border border-line bg-surface-subtle font-bold text-ink-primary"
                    >
                      {MAINTENANCE_STATUSES.map((st) => (
                        <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-2 pt-1">
                    <input
                      value={edit.parts}
                      onChange={(e) => setExpenseEdits((p) => ({ ...p, [c.id]: { ...edit, parts: e.target.value } }))}
                      placeholder="Parts replaced"
                      className="md:col-span-2 px-2.5 py-1.5 text-xs rounded-lg border border-line bg-surface-subtle"
                    />
                    <input
                      type="number"
                      value={edit.expense}
                      onChange={(e) => setExpenseEdits((p) => ({ ...p, [c.id]: { ...edit, expense: e.target.value } }))}
                      placeholder="Cost INR"
                      className="px-2.5 py-1.5 text-xs rounded-lg border border-line bg-surface-subtle"
                    />
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => {
                          updateMaintenanceTicket(
                            c.id,
                            { expenseINR: Number(edit.expense) || 0, partsUsed: edit.parts },
                            activeWardenActor,
                          );
                          setBanner({ type: 'ok', text: `Saved expense & parts for ${c.id}.` });
                        }}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                      >
                        Save Cost
                      </button>
                      {(c.status === 'RESOLVED' || c.status === 'COMPLETED' || c.status === 'VERIFIED') && (
                        <button
                          onClick={() => updateMaintenanceTicket(c.id, { reopen: true }, activeWardenActor)}
                          className="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 text-xs font-semibold"
                        >
                          Reopen
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ROOMS, BEDS & SAFE TRANSFERS */}
      {subTab === 'ROOMS_TRANSFERS' && (
        <div className="space-y-4">
          <div className="bg-surface-card border border-line rounded-2xl p-4 space-y-3">
            <h4 className="text-xs font-bold text-ink-primary uppercase tracking-wider inline-flex items-center gap-1.5">
              <ArrowRightLeft className="w-4 h-4 text-primary" /> Safe Student Room & Bed Transfer (Capacity & Duplicate Guarded)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
              <select
                value={transferStudentId}
                onChange={(e) => setTransferStudentId(e.target.value)}
                className="md:col-span-2 px-3 py-2 text-xs rounded-xl border border-line bg-surface-subtle text-ink-primary"
              >
                {students.slice(0, 40).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.buildingName ? `${s.buildingName} Rm ${s.roomNumber}` : 'Day Scholar'})
                  </option>
                ))}
              </select>
              <select
                value={matrixBuildingId}
                onChange={(e) => setMatrixBuildingId(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-line bg-surface-subtle text-ink-primary"
              >
                {buildings.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
              <input
                value={transferTargetRoom}
                onChange={(e) => setTransferTargetRoom(e.target.value)}
                placeholder="Target Room (e.g. 102)"
                className="px-3 py-2 text-xs rounded-xl border border-line bg-surface-subtle text-ink-primary"
              />
              <button
                onClick={() => {
                  const res = transferStudentRoom(transferStudentId, matrixBuildingId, transferTargetRoom.trim(), transferReason);
                  setBanner(
                    res.ok
                      ? { type: 'ok', text: `Transferred student safely to ${buildings.find((b) => b.id === matrixBuildingId)?.name} Room ${transferTargetRoom}.` }
                      : { type: 'err', text: `Transfer Blocked: ${res.reason}` },
                  );
                }}
                className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold"
              >
                Transfer Bed
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {roomMatrix.map((rm) => {
              const full = rm.occupants.length >= rm.capacity;
              return (
                <div key={rm.room} className={`rounded-2xl p-3.5 border ${
                  full ? 'bg-amber-50/50 border-amber-200' : 'bg-surface-card border-line'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-ink-primary inline-flex items-center gap-1">
                      <BedDouble className="w-3.5 h-3.5 text-primary" /> Rm {rm.room}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      full ? 'bg-amber-100 text-amber-800' : 'bg-emerald-50 text-emerald-700'
                    }`}>
                      {rm.occupants.length}/{rm.capacity} Beds
                    </span>
                  </div>
                  <div className="mt-2 space-y-1">
                    {rm.occupants.map((o) => (
                      <div key={o.id} className="text-[11px] text-ink-secondary truncate">
                        • {o.name} ({o.rollNo})
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
