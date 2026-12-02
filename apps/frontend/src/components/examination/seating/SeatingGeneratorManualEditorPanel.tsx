'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Eye,
  Grid,
  History,
  Lock,
  MoveRight,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  compareAlphanumericRoll,
  computeRoomPhysicalCapacity,
  type PhysicalSeatingStrategy,
  type ISeparationRulesConfig,
  type IStudentPhysicalSeatAllocation,
} from '@businessos/shared';
import { useSeatingPlannerStore } from '@/store/seating-planner-store';
import { useExaminationStore } from '@/store/examination-store';
import { mapCampusStudentToCandidate, SEED_EXAM_CANDIDATES } from '@/store/examination-seed';
import { useWebCampusStore } from '@/store/campus-store';

interface Props {
  subView: 'GENERATE' | 'MANUAL_EDITOR' | 'CHART';
  onToast: (msg: string, isErr?: boolean) => void;
}

const STRATEGIES: { value: PhysicalSeatingStrategy; label: string }[] = [
  { value: 'ROLL_SEQUENTIAL', label: '1. Roll-Number Sequential' },
  { value: 'CLASS_WISE', label: '2. Class-Wise Grouping' },
  { value: 'SECTION_WISE', label: '3. Section-Wise Grouping' },
  { value: 'STREAM_WISE', label: '4. Stream-Wise Distribution' },
  { value: 'MIXED_CLASS', label: '5. Mixed-Class Alternate' },
  { value: 'RANDOM', label: '6. Randomized Shuffle' },
  { value: 'CUSTOM_MANUAL', label: '7. Custom Manual Placement' },
];

export function SeatingGeneratorManualEditorPanel({ subView, onToast }: Props) {
  const seatingStore = useSeatingPlannerStore();
  const examStore = useExaminationStore();
  const campusStudents = useWebCampusStore((s) => s.students);

  const activePlan = useMemo(
    () => seatingStore.plans.find((p) => p.id === seatingStore.activePlanId) || seatingStore.plans[0],
    [seatingStore.plans, seatingStore.activePlanId]
  );

  // ---------- GENERATION CONFIG STATE ----------
  const [selectedExamId, setSelectedExamId] = useState(examStore.examinations[0]?.id || 'ex-hy-2026');
  const [planTitle, setPlanTitle] = useState('Half-Yearly 2026 — Physical Multi-Room Allocation');
  const [examDate, setExamDate] = useState('2026-10-12');
  const [session, setSession] = useState('MORNING');
  const [subjectOrGroup, setSubjectOrGroup] = useState('Physics & Combined Stream Session');
  const [streamFilter, setStreamFilter] = useState<string[]>(['SCIENCE', 'COMMERCE', 'ARTS']);
  const [stuSearch, setStuSearch] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>(
    SEED_EXAM_CANDIDATES.slice(0, 12).map((c) => c.id)
  );
  const [selectedRoomIds, setSelectedRoomIds] = useState<string[]>(['phys-rm-103', 'phys-rm-101']);
  const [strategy, setStrategy] = useState<PhysicalSeatingStrategy>('ROLL_SEQUENTIAL');
  const [preserveManual, setPreserveManual] = useState(true);
  const [rules, setRules] = useState<ISeparationRulesConfig>({
    separateClasses: false,
    separateSections: false,
    separateStreams: false,
    mixDifferentClasses: false,
    avoidSameSectionAdjacentOnTable: true,
    separateStudentPairs: [],
    respectReservedSeats: true,
  });

  // ---------- MANUAL EDITOR STATE ----------
  const [editorRoomId, setEditorRoomId] = useState(activePlan?.selectedRoomIds[0] || seatingStore.rooms[0]?.id || '');
  const [selectedAllocId, setSelectedAllocId] = useState<string | null>(null);
  const [moveTargetAllocId, setMoveTargetAllocId] = useState<string | null>(null);
  const [placingUnallocatedId, setPlacingUnallocatedId] = useState<string | null>(null);

  // ---------- CHART VIEW MODE ----------
  const [chartMode, setChartMode] = useState<'PHYSICAL' | 'TABLE_WISE' | 'STUDENT_WISE' | 'ROLL_WISE'>('PHYSICAL');

  const allCampusCandidates = useMemo(() => {
    const mapped = campusStudents.slice(0, 120).map(mapCampusStudentToCandidate);
    const seedIds = new Set(SEED_EXAM_CANDIDATES.map((c) => c.id));
    return [...SEED_EXAM_CANDIDATES, ...mapped.filter((m) => !seedIds.has(m.id))];
  }, [campusStudents]);

  const filteredRoster = useMemo(() => {
    return allCampusCandidates
      .filter((c) => streamFilter.includes(c.stream))
      .filter(
        (c) =>
          c.name.toLowerCase().includes(stuSearch.toLowerCase()) ||
          c.rollNo.toLowerCase().includes(stuSearch.toLowerCase())
      );
  }, [allCampusCandidates, streamFilter, stuSearch]);

  const selectedCandidates = useMemo(
    () => allCampusCandidates.filter((c) => selectedStudentIds.includes(c.id)),
    [allCampusCandidates, selectedStudentIds]
  );

  const selectedRoomCapacity = useMemo(() => {
    return seatingStore.rooms
      .filter((r) => selectedRoomIds.includes(r.id) && r.status === 'ACTIVE')
      .reduce((acc, r) => acc + computeRoomPhysicalCapacity(r).activeSeats, 0);
  }, [seatingStore.rooms, selectedRoomIds]);

  const planAllocations = useMemo(
    () => seatingStore.allocations.filter((a) => a.seatingPlanId === activePlan?.id),
    [seatingStore.allocations, activePlan]
  );

  // ==========================================
  // 1. MULTI-ROOM SEATING GENERATOR VIEW
  // ==========================================
  if (subView === 'GENERATE') {
    const exam = examStore.examinations.find((e) => e.id === selectedExamId) || examStore.examinations[0];
    const deficit = Math.max(0, selectedCandidates.length - selectedRoomCapacity);

    return (
      <div className="space-y-6">
        {/* Step A: Exam, Session, Rooms & Strategy Config */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="md:col-span-2">
              <label className="text-[11px] font-bold text-slate-600">Seating Plan Title</label>
              <input value={planTitle} onChange={(e) => setPlanTitle(e.target.value)} className="mt-1 w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl font-bold" />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600">Examination</label>
              <select value={selectedExamId} onChange={(e) => setSelectedExamId(e.target.value)} className="mt-1 w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-xl font-bold">
                {examStore.examinations.map((ex) => <option key={ex.id} value={ex.id}>{ex.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600">Allocation Strategy</label>
              <select value={strategy} onChange={(e) => setStrategy(e.target.value as PhysicalSeatingStrategy)} className="mt-1 w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-xl font-bold">
                {STRATEGIES.map((st) => <option key={st.value} value={st.value}>{st.label}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600">Exam Date</label>
              <input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} className="mt-1 w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600">Session</label>
              <select value={session} onChange={(e) => setSession(e.target.value)} className="mt-1 w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-xl">
                <option value="MORNING">MORNING</option>
                <option value="AFTERNOON">AFTERNOON</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="text-[11px] font-bold text-slate-600">Subject / Group Header on Slips</label>
              <input value={subjectOrGroup} onChange={(e) => setSubjectOrGroup(e.target.value)} className="mt-1 w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-xl" />
            </div>
          </div>

          {/* Room Multi-Selector with Exact Table Capacity Badges */}
          <div className="pt-2 border-t border-slate-200 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-800">
                Select Examination Rooms (Total Selected Physical Seats: {selectedRoomCapacity} | Selected Students: {selectedCandidates.length})
              </span>
              {deficit > 0 ? (
                <span className="px-2.5 py-1 bg-rose-100 text-rose-800 rounded-lg font-bold flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> Insufficient Capacity! Need {deficit} more seat(s)
                </span>
              ) : (
                <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-lg font-bold">
                  Sufficient Physical Seats (+{selectedRoomCapacity - selectedCandidates.length} buffer)
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {seatingStore.rooms.map((rm) => {
                const cap = computeRoomPhysicalCapacity(rm).activeSeats;
                const checked = selectedRoomIds.includes(rm.id);
                return (
                  <button
                    key={rm.id}
                    onClick={() =>
                      setSelectedRoomIds((prev) =>
                        checked ? prev.filter((id) => id !== rm.id) : [...prev, rm.id]
                      )
                    }
                    disabled={rm.status !== 'ACTIVE'}
                    className={`px-3 py-2 rounded-xl border text-xs text-left transition ${
                      checked
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                    } disabled:opacity-40`}
                  >
                    <div className="font-bold">{rm.roomNumber} ({rm.tables.length} Tables)</div>
                    <div className={`text-[10px] ${checked ? 'text-indigo-100' : 'text-slate-500'}`}>{cap} Active Seats • {rm.status}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Separation Rules & Safe Regeneration Toggles */}
          <div className="flex flex-wrap gap-4 pt-2 border-t border-slate-200 text-xs font-semibold text-slate-700">
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={rules.avoidSameSectionAdjacentOnTable} onChange={(e) => setRules((r) => ({ ...r, avoidSameSectionAdjacentOnTable: e.target.checked }))} />
              Separate Same-Section Adjacent on Table
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={rules.mixDifferentClasses} onChange={(e) => setRules((r) => ({ ...r, mixDifferentClasses: e.target.checked }))} />
              Mix Classes Per Table
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={rules.respectReservedSeats} onChange={(e) => setRules((r) => ({ ...r, respectReservedSeats: e.target.checked }))} />
              Hold Reserved Seats Empty
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={preserveManual} onChange={(e) => setPreserveManual(e.target.checked)} />
              Preserve Confirmed Manual Seats
            </label>
          </div>
        </div>

        {/* Step B: Student Multi-Select Roster */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {['SCIENCE', 'COMMERCE', 'ARTS'].map((st) => {
                const on = streamFilter.includes(st);
                return (
                  <button
                    key={st}
                    onClick={() => setStreamFilter((p) => (on ? p.filter((x) => x !== st) : [...p, st]))}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${on ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-600 border-slate-200'}`}
                  >
                    {st}
                  </button>
                );
              })}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                <input
                  value={stuSearch}
                  onChange={(e) => setStuSearch(e.target.value)}
                  placeholder="Search roll / name..."
                  className="pl-8 pr-3 py-1 text-xs border border-slate-200 rounded-lg"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <button onClick={() => setSelectedStudentIds(filteredRoster.slice(0, 12).map((c) => c.id))} className="px-2.5 py-1 bg-slate-100 rounded-lg font-bold">Pick 12 (Room 103 Exact Fit)</button>
              <button onClick={() => setSelectedStudentIds(filteredRoster.slice(0, 85).map((c) => c.id))} className="px-2.5 py-1 bg-slate-100 rounded-lg font-bold">Pick 85 (Multi-Room)</button>
              <button onClick={() => setSelectedStudentIds(filteredRoster.slice(0, 100).map((c) => c.id))} className="px-2.5 py-1 bg-rose-50 text-rose-700 rounded-lg font-bold">Pick 100 (Test Shortfall)</button>
              <button onClick={() => setSelectedStudentIds([])} className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg font-bold">Clear</button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-1.5 max-h-40 overflow-y-auto">
            {filteredRoster.slice(0, 120).map((stu) => {
              const picked = selectedStudentIds.includes(stu.id);
              return (
                <label key={stu.id} className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[11px] cursor-pointer ${picked ? 'bg-indigo-50 border-indigo-300 font-bold' : 'bg-slate-50 border-slate-200'}`}>
                  <input
                    type="checkbox"
                    checked={picked}
                    onChange={() =>
                      setSelectedStudentIds((prev) => (picked ? prev.filter((id) => id !== stu.id) : [...prev, stu.id]))
                    }
                  />
                  <span className="truncate">{stu.rollNo}</span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Step C: Generate, Preview, Approve & Publish Action Bar */}
        <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs space-y-0.5">
            <div className="font-black text-indigo-950 text-sm">
              Active Plan: {activePlan?.title} [{activePlan?.status}]
            </div>
            <div className="text-indigo-800 font-semibold">
              Seated: {planAllocations.length} • Unallocated: {activePlan?.unallocatedStudentIds.length || 0} • Rooms Used: {activePlan?.selectedRoomIds.length || 0}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                if (selectedCandidates.length === 0 || selectedRoomIds.length === 0) {
                  onToast('Select at least 1 candidate and 1 examination room.', true);
                  return;
                }
                const res = seatingStore.generatePlan({
                  title: planTitle,
                  academicYear: '2026-27',
                  examId: exam?.id || selectedExamId,
                  examName: exam?.name || 'Examination',
                  examDate,
                  session,
                  subjectOrGroup,
                  applicableStreams: streamFilter,
                  applicableClassIds: ['cls-xi-sci', 'cls-xi-com', 'cls-xi-art'],
                  applicableSections: ['A', 'B'],
                  selectedRoomIds,
                  strategy,
                  separationRules: rules,
                  candidates: selectedCandidates,
                  preserveManualConfirmed: preserveManual,
                });
                if (res.shortfallCount > 0) {
                  onToast(
                    `Generated Preview: Allocated ${res.allocatedCount} students, but ${res.shortfallCount} students remain UNALLOCATED due to capacity limit! Add more rooms/tables before publishing.`,
                    true
                  );
                } else {
                  onToast(`Generated Seating Preview cleanly: All ${res.allocatedCount} students seated across ${selectedRoomIds.length} rooms!`);
                }
              }}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" /> Generate Preview
            </button>

            {activePlan && (
              <>
                <button
                  onClick={() => {
                    seatingStore.approvePlan(activePlan.id);
                    onToast(`Approved "${activePlan.title}". Ready for publication.`);
                  }}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl flex items-center gap-1.5"
                >
                  <ShieldCheck className="w-4 h-4" /> Approve Plan
                </button>
                <button
                  onClick={() => {
                    const res = seatingStore.publishPlan(activePlan.id);
                    if (!res.ok) onToast(res.error || 'Publish blocked', true);
                    else onToast(`PUBLISHED "${activePlan.title}"! Immutable room & table snapshots locked & pushed to Student Portals.`);
                  }}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" /> Publish Plan
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // 2. VISUAL MANUAL SEATING EDITOR
  // ==========================================
  if (subView === 'MANUAL_EDITOR' && activePlan) {
    const roomSnap =
      activePlan.roomLayoutSnapshots[editorRoomId] ||
      seatingStore.rooms.find((r) => r.id === editorRoomId) ||
      seatingStore.rooms[0];

    const roomAllocs = planAllocations.filter((a) => a.roomId === roomSnap?.roomId || a.roomId === (roomSnap as { id?: string })?.id);
    const currentRoomId = roomSnap?.roomId || (roomSnap as { id?: string })?.id || '';
    const pickedAlloc = planAllocations.find((a) => a.id === selectedAllocId);
    const unallocatedStudents = allCampusCandidates.filter((c) => activePlan.unallocatedStudentIds.includes(c.id));

    return (
      <div className="space-y-4">
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={currentRoomId}
              onChange={(e) => setEditorRoomId(e.target.value)}
              className="px-3 py-1.5 text-xs font-bold bg-white border border-slate-200 rounded-xl"
            >
              {activePlan.selectedRoomIds.map((rid) => {
                const rm = activePlan.roomLayoutSnapshots[rid] || seatingStore.rooms.find((r) => r.id === rid);
                return <option key={rid} value={rid}>{rm?.roomNumber || rid} — Manual Seat Editor</option>;
              })}
            </select>
            {pickedAlloc && (
              <span className="px-3 py-1.5 bg-amber-100 text-amber-900 rounded-xl text-xs font-bold flex items-center gap-1.5">
                <ArrowLeftRight className="w-3.5 h-3.5" />
                Selected: {pickedAlloc.rollNo} ({pickedAlloc.studentName}) @ {pickedAlloc.tableDisplayNumber}-{pickedAlloc.seatLabel} — Click any seat to Swap or Empty seat to Move
              </span>
            )}
          </div>
          {pickedAlloc && (
            <div className="flex gap-2">
              <button
                onClick={() => {
                  seatingStore.removeAllocation(activePlan.id, pickedAlloc.id);
                  setSelectedAllocId(null);
                  onToast(`Removed ${pickedAlloc.studentName} from ${pickedAlloc.tableDisplayNumber}-${pickedAlloc.seatLabel} to Unallocated queue.`);
                }}
                className="px-3 py-1.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold rounded-xl"
              >
                <Trash2 className="w-3.5 h-3.5 inline mr-1" /> Unassign Seat
              </button>
              <button onClick={() => setSelectedAllocId(null)} className="px-3 py-1.5 bg-white border border-slate-200 text-xs font-bold rounded-xl">
                Clear Selection
              </button>
            </div>
          )}
        </div>

        {/* Unallocated Queue Banner */}
        {unallocatedStudents.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 space-y-2">
            <div className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
              <UserPlus className="w-4 h-4" /> Unallocated Students ({unallocatedStudents.length}) — Click a student, then click any empty Available seat below:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {unallocatedStudents.map((u) => (
                <button
                  key={u.id}
                  onClick={() => {
                    setPlacingUnallocatedId(u.id);
                    setSelectedAllocId(null);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                    placingUnallocatedId === u.id ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-amber-900 border-amber-300'
                  }`}
                >
                  {u.rollNo} — {u.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Table-by-Table Visual Physical Floor Seats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(roomSnap?.tables || []).map((t) => (
            <div key={t.id} className="bg-white border-2 border-slate-200 rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="font-mono font-black text-indigo-700 text-sm">{t.displayNumber} ({t.seatCount} Seats)</span>
                <span className="text-[10px] font-bold text-slate-400">{t.shape}</span>
              </div>

              <div className="space-y-1.5">
                {t.seats.map((seat) => {
                  const occ = roomAllocs.find((a) => a.tableId === t.id && a.seatId === seat.id);
                  const isPicked = occ && selectedAllocId === occ.id;
                  return (
                    <button
                      key={seat.id}
                      disabled={seat.status === 'DISABLED'}
                      onClick={() => {
                        if (placingUnallocatedId && !occ) {
                          const stu = unallocatedStudents.find((u) => u.id === placingUnallocatedId);
                          if (!stu) return;
                          const res = seatingStore.assignUnallocatedStudent(activePlan.id, stu, currentRoomId, t.id, seat.id);
                          setPlacingUnallocatedId(null);
                          if (!res.ok) onToast(res.error || 'Placement failed', true);
                          else onToast(`Placed ${stu.rollNo} into ${t.displayNumber}-${seat.seatLabel}.`);
                          return;
                        }
                        if (selectedAllocId && occ && selectedAllocId !== occ.id) {
                          seatingStore.swapAllocations(activePlan.id, selectedAllocId, occ.id);
                          setSelectedAllocId(null);
                          onToast('Swapped student seating allocations cleanly.');
                          return;
                        }
                        if (selectedAllocId && !occ) {
                          const res = seatingStore.moveAllocationToSeat(activePlan.id, selectedAllocId, currentRoomId, t.id, seat.id);
                          setSelectedAllocId(null);
                          if (!res.ok) onToast(res.error || 'Move failed', true);
                          else onToast(`Moved student cleanly to ${t.displayNumber}-${seat.seatLabel}.`);
                          return;
                        }
                        if (occ) {
                          setSelectedAllocId(occ.id === selectedAllocId ? null : occ.id);
                          setMoveTargetAllocId(null);
                          setPlacingUnallocatedId(null);
                        }
                      }}
                      className={`w-full text-left p-2.5 rounded-xl border text-xs flex items-center justify-between transition ${
                        seat.status === 'DISABLED'
                          ? 'bg-rose-50 border-rose-200 text-rose-400 cursor-not-allowed'
                          : isPicked
                          ? 'bg-amber-100 border-amber-500 ring-2 ring-amber-300'
                          : occ
                          ? 'bg-indigo-50/60 border-indigo-200 hover:border-indigo-400'
                          : 'bg-slate-50 border-dashed border-slate-300 hover:bg-emerald-50 hover:border-emerald-400'
                      }`}
                    >
                      <div>
                        <span className="font-mono font-bold text-[10px] text-slate-500 mr-2">{seat.seatLabel}</span>
                        {occ ? (
                          <span className="font-bold text-slate-900">{occ.rollNo} — {occ.studentName}</span>
                        ) : (
                          <span className="text-slate-400 font-semibold">
                            {seat.status === 'DISABLED' ? 'DISABLED (Unusable)' : 'AVAILABLE SEAT'}
                          </span>
                        )}
                      </div>
                      {occ && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white border border-slate-200 text-indigo-700">
                          {occ.allocationStatus === 'CONFIRMED_MANUAL' ? 'MANUAL' : 'AUTO'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Manual Seating Audit Log Strip */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
          <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
            <History className="w-4 h-4 text-indigo-600" /> Seating Audit Trail ({seatingStore.auditLogs.length})
          </div>
          <div className="space-y-1 max-h-32 overflow-y-auto text-xs">
            {seatingStore.auditLogs.slice(0, 8).map((log) => (
              <div key={log.id} className="bg-slate-50 border border-slate-100 rounded-lg px-3 py-1.5 flex justify-between gap-2">
                <span>
                  <strong className="text-indigo-700">{log.action}</strong>: {log.previousState ? `${log.previousState} → ` : ''}
                  {log.newState}
                </span>
                <span className="text-slate-400">{log.actor}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // 3. ROOM-WISE VISUAL SEATING CHART (4 MODES)
  // ==========================================
  if (!activePlan) return <div className="p-6 text-xs text-slate-500">Generate or select a seating plan first.</div>;

  const displayRoomSnap =
    activePlan.roomLayoutSnapshots[editorRoomId] ||
    Object.values(activePlan.roomLayoutSnapshots)[0] ||
    seatingStore.rooms[0];

  const sortedByTable = [...planAllocations].sort((a, b) => a.physicalSortKey.localeCompare(b.physicalSortKey));
  const sortedByStudent = [...planAllocations].sort((a, b) => a.studentName.localeCompare(b.studentName));
  const sortedByRoll = [...planAllocations].sort((a, b) => compareAlphanumericRoll(a.rollNo, b.rollNo));

  return (
    <div className="space-y-4">
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Eye className="w-4 h-4 text-indigo-600" />
          <select
            value={displayRoomSnap?.roomId || (displayRoomSnap as { id?: string })?.id || ''}
            onChange={(e) => setEditorRoomId(e.target.value)}
            className="px-3 py-1.5 text-xs font-bold bg-white border border-slate-200 rounded-xl"
          >
            {Object.values(activePlan.roomLayoutSnapshots).map((snap) => (
              <option key={snap.roomId} value={snap.roomId}>{snap.roomNumber} (Snapshot v{snap.layoutVersion})</option>
            ))}
          </select>
          {activePlan.status === 'PUBLISHED' && (
            <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-lg text-[11px] font-bold flex items-center gap-1">
              <Lock className="w-3 h-3" /> Frozen Layout Snapshot Preserved
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'PHYSICAL', label: '1. Physical Layout View' },
            { id: 'TABLE_WISE', label: '2. Table-Wise List' },
            { id: 'STUDENT_WISE', label: '3. Student-Wise List' },
            { id: 'ROLL_WISE', label: '4. Roll-Number-Wise List' },
          ].map((m) => (
            <button
              key={m.id}
              onClick={() => setChartMode(m.id as typeof chartMode)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                chartMode === m.id ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {chartMode === 'PHYSICAL' && displayRoomSnap && (
        <div className="bg-slate-100 border border-slate-300 rounded-2xl p-4 overflow-auto">
          <div style={{ width: 900, height: 585 }} className="relative bg-white border-2 border-slate-400 rounded-xl mx-auto">
            {displayRoomSnap.elements.map((el) => (
              <div
                key={el.id}
                style={{ left: el.x * 0.9, top: el.y * 0.9, width: el.width * 0.9, height: el.height * 0.9 }}
                className="absolute bg-slate-200 border border-slate-300 rounded px-2 flex items-center justify-center text-[10px] font-bold text-slate-700"
              >
                {el.label}
              </div>
            ))}

            {displayRoomSnap.tables.map((t) => (
              <div
                key={t.id}
                style={{
                  left: t.positionX * 0.9,
                  top: t.positionY * 0.9,
                  width: Math.max(t.width * 0.9, t.seatCount * 76),
                  height: Math.max(t.height * 0.9, 64),
                  transform: `rotate(${t.rotationAngle}deg)`,
                  borderRadius: t.shape === 'CIRCULAR' ? '9999px' : '12px',
                }}
                className="absolute bg-white border-2 border-indigo-400 p-1.5 shadow-sm flex flex-col justify-between"
              >
                <div className="text-[10px] font-mono font-black text-indigo-800">{t.displayNumber}</div>
                <div className="flex gap-1">
                  {t.seats.map((seat) => {
                    const alloc = planAllocations.find(
                      (a) =>
                        a.roomId === (displayRoomSnap.roomId || (displayRoomSnap as { id?: string }).id) &&
                        a.tableId === t.id &&
                        a.seatId === seat.id
                    );
                    return (
                      <div
                        key={seat.id}
                        className={`flex-1 rounded px-1 py-0.5 text-center border text-[9px] leading-tight ${
                          seat.status === 'DISABLED'
                            ? 'bg-rose-100 text-rose-700 border-rose-300'
                            : alloc
                            ? 'bg-indigo-600 text-white border-indigo-700 font-bold'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}
                      >
                        <div>{seat.seatLabel}</div>
                        <div className="truncate font-mono">{alloc ? alloc.rollNo : seat.status === 'DISABLED' ? 'DIS' : 'OPEN'}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {chartMode !== 'PHYSICAL' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500 font-bold">
              <tr>
                <th className="px-4 py-3">Roll No</th>
                <th className="px-4 py-3">Student Name</th>
                <th className="px-4 py-3">Class / Stream</th>
                <th className="px-4 py-3">Room</th>
                <th className="px-4 py-3">Table</th>
                <th className="px-4 py-3">Seat</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(chartMode === 'TABLE_WISE'
                ? sortedByTable
                : chartMode === 'STUDENT_WISE'
                ? sortedByStudent
                : sortedByRoll
              ).map((a: IStudentPhysicalSeatAllocation) => (
                <tr key={a.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-mono font-bold text-indigo-700">{a.rollNo}</td>
                  <td className="px-4 py-2.5 font-bold text-slate-900">{a.studentName}</td>
                  <td className="px-4 py-2.5 text-slate-600">{a.className} ({a.sectionId}) • {a.stream}</td>
                  <td className="px-4 py-2.5 font-bold">{a.roomNumber}</td>
                  <td className="px-4 py-2.5 font-mono font-bold">{a.tableDisplayNumber}</td>
                  <td className="px-4 py-2.5 font-mono font-bold text-emerald-700">{a.seatLabel}</td>
                  <td className="px-4 py-2.5"><span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-full text-[10px] font-bold">{a.allocationStatus}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
