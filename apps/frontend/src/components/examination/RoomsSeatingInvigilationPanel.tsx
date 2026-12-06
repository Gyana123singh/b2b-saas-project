'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Grid3X3,
  Plus,
  Printer,
  ShieldAlert,
  Sparkles,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  type ExamAttendanceStatus,
  type ExamRoomType,
  type IExaminationRoom,
  type SeatingStrategy,
} from '@businessos/shared';
import { useExaminationStore } from '../../store/examination-store';
import { mapCampusStudentToCandidate, SEED_EXAM_CANDIDATES } from '../../store/examination-seed';
import { useWebCampusStore } from '../../store/campus-store';
import { SEED_TEACHERS } from '../../store/timetable-seed';

interface Props {
  subView: 'ROOMS' | 'SEATING' | 'INVIGILATION' | 'ATTENDANCE';
  onToast: (msg: string, isErr?: boolean) => void;
  canManageInvigilators?: boolean;
}

const STRATEGIES: { value: SeatingStrategy; label: string }[] = [
  { value: 'ROLL_SEQUENTIAL', label: 'Roll Number Sequential' },
  { value: 'CLASS_WISE', label: 'Class-Wise Grouping' },
  { value: 'SECTION_WISE', label: 'Section-Wise Grouping' },
  { value: 'MIXED_CLASS', label: 'Mixed-Class Alternate Separation' },
  { value: 'STREAM_WISE', label: 'Stream-Wise Distribution' },
  { value: 'RANDOM', label: 'Randomized Shuffling' },
  { value: 'CUSTOM_MANUAL', label: 'Custom Manual Layout' },
];

export function RoomsSeatingInvigilationPanel({
  subView,
  onToast,
  canManageInvigilators = true,
}: Props) {
  const store = useExaminationStore();
  const campusStudents = useWebCampusStore((s) => s.students);

  const activeExam = useMemo(
    () => store.examinations.find((e) => e.id === store.activeExamId) || store.examinations[0],
    [store.examinations, store.activeExamId]
  );

  // ---------- ROOM FORM STATE ----------
  const [rmName, setRmName] = useState('');
  const [rmNo, setRmNo] = useState('');
  const [rmBuilding, setRmBuilding] = useState('Academic Block A');
  const [rmType, setRmType] = useState<ExamRoomType>('EXAM_HALL');
  const [rmRows, setRmRows] = useState(4);
  const [rmCols, setRmCols] = useState(3);
  const [rmSeatsPerBench, setRmSeatsPerBench] = useState(2);

  // ---------- SEATING CONTROLS ----------
  const [seatDate, setSeatDate] = useState(activeExam?.subjects[0]?.examDate || '2026-10-12');
  const [seatSession, setSeatSession] = useState('MORNING');
  const [strategy, setStrategy] = useState<SeatingStrategy>('ROLL_SEQUENTIAL');
  const [spacing, setSpacing] = useState(1);
  const [avoidSameClass, setAvoidSameClass] = useState(true);
  const [selectedRoomFilter, setSelectedRoomFilter] = useState(store.rooms[0]?.id || 'exrm-1');
  const [swapPickId, setSwapPickId] = useState<string | null>(null);
  const [pendingOverwriteConfirm, setPendingOverwriteConfirm] = useState(false);

  // ---------- INVIGILATOR FORM ----------
  const [invSubjectId, setInvSubjectId] = useState(activeExam?.subjects[0]?.subjectId || 'sub-phy');
  const [invRoomId, setInvRoomId] = useState(store.rooms[0]?.id || 'exrm-1');
  const [invMainId, setInvMainId] = useState('tch-4');
  const [invAsstId, setInvAsstId] = useState('tch-3');
  const [invDate, setInvDate] = useState(activeExam?.subjects[0]?.examDate || '2026-10-12');
  const [invStart, setInvStart] = useState('09:00');
  const [invEnd, setInvEnd] = useState('12:00');

  // ---------- ATTENDANCE CONTROLS ----------
  const [attRoomId, setAttRoomId] = useState(store.rooms[0]?.id || 'exrm-1');
  const [attDate, setAttDate] = useState(activeExam?.subjects[0]?.examDate || '2026-10-12');

  const eligibleCandidates = useMemo(() => {
    if (!activeExam) return SEED_EXAM_CANDIDATES;
    const allCampus = campusStudents.map(mapCampusStudentToCandidate);
    const filtered = allCampus.filter((s) =>
      activeExam.eligibleStudentIds.length > 0
        ? activeExam.eligibleStudentIds.includes(s.id)
        : activeExam.applicableClassIds.includes(s.classId)
    );
    return filtered.length > 0 ? filtered : SEED_EXAM_CANDIDATES.slice(0, 12);
  }, [activeExam, campusStudents]);

  const handleAddRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rmName.trim() || !rmNo.trim()) {
      onToast('Room name and number are required.', true);
      return;
    }
    const total = rmRows * rmCols * rmSeatsPerBench;
    const room: IExaminationRoom = {
      id: `exrm-${Date.now()}`,
      name: rmName.trim(),
      roomNumber: rmNo.trim().toUpperCase(),
      building: rmBuilding,
      floor: 1,
      roomType: rmType,
      rows: rmRows,
      columns: rmCols,
      benchesCount: rmRows * rmCols,
      seatsPerBench: rmSeatsPerBench,
      totalCapacity: total,
      availableSeats: total,
      status: 'ACTIVE',
    };
    store.upsertRoom(room);
    setRmName('');
    setRmNo('');
    onToast(`Exam Room "${room.roomNumber}" added (${total} seats).`);
  };

  const runSeatingGeneration = (overwrite: boolean) => {
    if (!activeExam) return;
    const res = store.generateSeatingForExam({
      examId: activeExam.id,
      examDate: seatDate,
      session: seatSession,
      candidates: eligibleCandidates,
      strategy,
      emptySeatSpacing: spacing,
      avoidConsecutiveSameClass: avoidSameClass,
      overwriteExisting: overwrite,
    });
    if (res.needsConfirmation) {
      setPendingOverwriteConfirm(true);
      onToast(res.error || 'Confirm overwrite to regenerate existing seating chart.', true);
      return;
    }
    setPendingOverwriteConfirm(false);
    if (res.unallocatedStudents.length > 0) {
      onToast(
        `Seated ${res.allocatedCount} students. Warning: ${res.unallocatedStudents.length} students left unallocated due to capacity!`,
        true
      );
    } else {
      onToast(`Auto-seating complete: ${res.allocatedCount} students assigned (${res.unusedSeatsCount} unused seats remaining).`);
    }
  };

  const exportSeatingCsv = () => {
    if (!activeExam) return;
    const rows = store.seatingAllocations.filter((a) => a.examId === activeExam.id && a.examDate === seatDate);
    const csv = [
      'Room,Seat,RollNo,StudentName,Class,Section,Stream',
      ...rows.map((r) => `${r.roomNumber},${r.seatLabel},${r.rollNo},"${r.studentName}",${r.className},${r.sectionId},${r.stream}`),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `seating-${activeExam.code}-${seatDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('Exported seating chart CSV.');
  };

  // ==========================================
  // 1. EXAM ROOMS & CAPACITY
  // ==========================================
  if (subView === 'ROOMS') {
    const totalActiveCapacity = store.rooms.filter((r) => r.status === 'ACTIVE').reduce((a, b) => a + b.totalCapacity, 0);
    return (
      <div className="space-y-6">
        <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-bold text-indigo-950 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-indigo-600" />
            Active Examination Capacity: {totalActiveCapacity} Seats across {store.rooms.filter((r) => r.status === 'ACTIVE').length} Halls/Labs
          </div>
          <span className="text-xs font-semibold text-indigo-700">
            Selected Exam Candidates: {eligibleCandidates.length} ({totalActiveCapacity >= eligibleCandidates.length ? 'Sufficient Capacity' : 'Capacity Shortfall!'})
          </span>
        </div>

        <form onSubmit={handleAddRoom} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-8 gap-3 items-end">
          <div className="md:col-span-2">
            <label className="text-[11px] font-bold text-slate-600">Hall / Room Name</label>
            <input value={rmName} onChange={(e) => setRmName(e.target.value)} placeholder="Hall 305" className="mt-1 w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl" />
          </div>
          <div>
            <label className="text-[11px] font-bold text-slate-600">Code</label>
            <input value={rmNo} onChange={(e) => setRmNo(e.target.value)} placeholder="H-305" className="mt-1 w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl" />
          </div>
          <div>
            <label className="text-[11px] font-bold text-slate-600">Room Type</label>
            <select value={rmType} onChange={(e) => setRmType(e.target.value as ExamRoomType)} className="mt-1 w-full px-2 py-2 text-xs bg-white border border-slate-200 rounded-xl">
              <option value="EXAM_HALL">Exam Hall</option>
              <option value="REGULAR_CLASSROOM">Classroom</option>
              <option value="LABORATORY">Laboratory</option>
              <option value="ACCESSIBLE_ROOM">Accessible</option>
              <option value="SPECIAL_ROOM">Special Room</option>
            </select>
          </div>
          <div>
            <label className="text-[11px] font-bold text-slate-600">Rows</label>
            <input type="number" min={1} max={20} value={rmRows} onChange={(e) => setRmRows(Number(e.target.value))} className="mt-1 w-full px-2 py-2 text-xs bg-white border border-slate-200 rounded-xl" />
          </div>
          <div>
            <label className="text-[11px] font-bold text-slate-600">Cols</label>
            <input type="number" min={1} max={12} value={rmCols} onChange={(e) => setRmCols(Number(e.target.value))} className="mt-1 w-full px-2 py-2 text-xs bg-white border border-slate-200 rounded-xl" />
          </div>
          <div>
            <label className="text-[11px] font-bold text-slate-600">Seats/Bench</label>
            <input type="number" min={1} max={3} value={rmSeatsPerBench} onChange={(e) => setRmSeatsPerBench(Number(e.target.value))} className="mt-1 w-full px-2 py-2 text-xs bg-white border border-slate-200 rounded-xl" />
          </div>
          <button type="submit" className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl">
            <Plus className="w-4 h-4 inline mr-1" /> Add Hall
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {store.rooms.map((rm) => (
            <div key={rm.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-xs font-mono font-bold text-indigo-600">{rm.roomNumber} • {rm.roomType.replace('_', ' ')}</div>
                  <div className="text-sm font-bold text-slate-900">{rm.name}</div>
                  <div className="text-xs text-slate-500">{rm.building} (Floor {rm.floor})</div>
                </div>
                <button
                  onClick={() =>
                    store.upsertRoom({
                      ...rm,
                      status: rm.status === 'ACTIVE' ? 'MAINTENANCE' : 'ACTIVE',
                    })
                  }
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                    rm.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {rm.status}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center">
                <div className="bg-slate-50 rounded-lg p-1.5">
                  <div className="text-[10px] text-slate-500 font-bold">Layout</div>
                  <div className="text-xs font-bold text-slate-800">{rm.rows}×{rm.columns}</div>
                </div>
                <div className="bg-slate-50 rounded-lg p-1.5">
                  <div className="text-[10px] text-slate-500 font-bold">Bench Cap</div>
                  <div className="text-xs font-bold text-slate-800">{rm.seatsPerBench}/bench</div>
                </div>
                <div className="bg-indigo-50 rounded-lg p-1.5">
                  <div className="text-[10px] text-indigo-600 font-bold">Total Seats</div>
                  <div className="text-xs font-black text-indigo-900">{rm.totalCapacity}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ==========================================
  // 2. AUTOMATIC & MANUAL SEATING ARRANGEMENT
  // ==========================================
  if (subView === 'SEATING') {
    const slotAllocations = store.seatingAllocations.filter(
      (a) => a.examId === activeExam?.id && a.examDate === seatDate && a.session === seatSession
    );
    const activeRoom = store.rooms.find((r) => r.id === selectedRoomFilter) || store.rooms[0];
    const roomAllocations = slotAllocations.filter((a) => a.roomId === activeRoom?.id);

    return (
      <div className="space-y-5">
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
            <div>
              <label className="text-[11px] font-bold text-slate-600">Exam Date</label>
              <input type="date" value={seatDate} onChange={(e) => setSeatDate(e.target.value)} className="mt-1 w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600">Session</label>
              <select value={seatSession} onChange={(e) => setSeatSession(e.target.value)} className="mt-1 w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-xl">
                <option value="MORNING">MORNING</option>
                <option value="AFTERNOON">AFTERNOON</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="text-[11px] font-bold text-slate-600">Allocation Strategy</label>
              <select value={strategy} onChange={(e) => setStrategy(e.target.value as SeatingStrategy)} className="mt-1 w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-xl">
                {STRATEGIES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600">Spacing</label>
              <select value={spacing} onChange={(e) => setSpacing(Number(e.target.value))} className="mt-1 w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-xl">
                <option value={0}>Adjacent Seats</option>
                <option value={1}>Alternate Bench Empty</option>
              </select>
            </div>
            <button
              onClick={() => runSeatingGeneration(false)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" /> Auto-Generate
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 text-xs">
            <label className="flex items-center gap-2 font-semibold text-slate-700">
              <input type="checkbox" checked={avoidSameClass} onChange={(e) => setAvoidSameClass(e.target.checked)} />
              Enforce Adjacent Same-Class Separation (Anti-Cheating)
            </label>
            <div className="flex items-center gap-2">
              <button onClick={exportSeatingCsv} className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg font-bold flex items-center gap-1">
                <Download className="w-3.5 h-3.5" /> CSV Slips
              </button>
              <button onClick={() => window.print()} className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg font-bold flex items-center gap-1">
                <Printer className="w-3.5 h-3.5" /> Print Room Chart
              </button>
            </div>
          </div>

          {pendingOverwriteConfirm && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-amber-900">
                Existing seating chart detected ({slotAllocations.length} seats). Regenerating replaces unconfirmed seats while preserving manually locked seats.
              </span>
              <div className="flex gap-2">
                <button onClick={() => setPendingOverwriteConfirm(false)} className="px-3 py-1 text-xs bg-white border border-slate-200 rounded-lg font-bold">Cancel</button>
                <button onClick={() => runSeatingGeneration(true)} className="px-3 py-1 text-xs bg-amber-600 text-white rounded-lg font-bold">Confirm Regenerate</button>
              </div>
            </div>
          )}
        </div>

        {/* Visual Top-Down Hall Grid + Click-to-Swap */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Grid3X3 className="w-4 h-4 text-indigo-600" />
              <span className="text-sm font-bold text-slate-900">Visual Top-Down Hall Layout</span>
              <span className="text-xs text-slate-500">
                (Click two occupied seats to swap students manually)
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {store.rooms.map((r) => (
                <button
                  key={r.id}
                  onClick={() => setSelectedRoomFilter(r.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold border ${
                    selectedRoomFilter === r.id ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {r.roomNumber} ({slotAllocations.filter((a) => a.roomId === r.id).length}/{r.totalCapacity})
                </button>
              ))}
            </div>
          </div>

          {activeRoom && (
            <div className="space-y-3">
              <div className="text-center py-1.5 bg-slate-800 text-white text-[11px] font-bold uppercase tracking-widest rounded-lg">
                Invigilator Desk / Front Blackboard — {activeRoom.name} ({activeRoom.roomNumber})
              </div>
              <div
                className="grid gap-3"
                style={{ gridTemplateColumns: `repeat(${activeRoom.columns}, minmax(0, 1fr))` }}
              >
                {Array.from({ length: activeRoom.rows }).map((_, rIdx) =>
                  Array.from({ length: activeRoom.columns }).map((_, cIdx) => {
                    const rNum = rIdx + 1;
                    const cNum = cIdx + 1;
                    const deskSeats = roomAllocations.filter((a) => a.rowNum === rNum && a.colNum === cNum);
                    return (
                      <div key={`${rNum}-${cNum}`} className="border border-slate-200 rounded-xl p-2 bg-slate-50 space-y-1.5">
                        <div className="text-[10px] font-bold text-slate-400">Row {rNum} • Col {cNum}</div>
                        {Array.from({ length: activeRoom.seatsPerBench }).map((__, sIdx) => {
                          const seatLabel = `R${rNum}-C${cNum}-S${sIdx + 1}`;
                          const alloc = deskSeats.find((a) => a.seatLabel === seatLabel);
                          const isPicked = alloc && swapPickId === alloc.id;
                          return alloc ? (
                            <button
                              key={seatLabel}
                              onClick={() => {
                                if (!swapPickId) {
                                  setSwapPickId(alloc.id);
                                  onToast(`Selected ${alloc.studentName} (${alloc.seatLabel}). Click another seat to swap.`);
                                } else if (swapPickId === alloc.id) {
                                  setSwapPickId(null);
                                } else {
                                  store.swapSeats(swapPickId, alloc.id);
                                  setSwapPickId(null);
                                  onToast('Swapped student seating allocations cleanly (locked manual override).');
                                }
                              }}
                              className={`w-full text-left p-2 rounded-lg border text-xs transition ${
                                isPicked
                                  ? 'bg-amber-100 border-amber-500 ring-2 ring-amber-400'
                                  : 'bg-white border-indigo-200 hover:border-indigo-400'
                              }`}
                            >
                              <div className="flex items-center justify-between text-[10px] font-mono text-indigo-700 font-bold">
                                <span>{alloc.seatLabel}</span>
                                {alloc.confirmedManual && <ArrowLeftRight className="w-3 h-3 text-amber-600" />}
                              </div>
                              <div className="font-bold text-slate-900 truncate">{alloc.studentName}</div>
                              <div className="text-[10px] text-slate-500">{alloc.rollNo} • {alloc.stream}</div>
                            </button>
                          ) : (
                            <div key={seatLabel} className="p-2 rounded-lg border border-dashed border-slate-200 text-[10px] text-slate-400 text-center">
                              {seatLabel} — Empty
                            </div>
                          );
                        })}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==========================================
  // 3. TEACHER INVIGILATOR ASSIGNMENT
  // ==========================================
  if (subView === 'INVIGILATION') {
    const examDuties = store.invigilatorAssignments.filter((d) => d.examId === activeExam?.id);
    return (
      <div className="space-y-5">
        {canManageInvigilators ? (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-indigo-600" /> Assign Room Invigilators & Prevent Conflicts
            </div>
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-2">
              <input
                type="checkbox"
                checked={store.settings.allowSubjectTeacherInvigilateOwnSubject}
                onChange={(e) => store.updateSettings({ allowSubjectTeacherInvigilateOwnSubject: e.target.checked })}
              />
              Allow Subject Teacher to Invigilate Own Subject Paper
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
            <div>
              <label className="text-[11px] font-bold text-slate-600">Subject Paper</label>
              <select value={invSubjectId} onChange={(e) => setInvSubjectId(e.target.value)} className="mt-1 w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-xl">
                {(activeExam?.subjects || []).map((s) => <option key={s.id} value={s.subjectId}>{s.subjectName} ({s.examDate})</option>)}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600">Hall / Room</label>
              <select value={invRoomId} onChange={(e) => setInvRoomId(e.target.value)} className="mt-1 w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-xl">
                {store.rooms.map((r) => <option key={r.id} value={r.id}>{r.roomNumber}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600">Main Invigilator</label>
              <select value={invMainId} onChange={(e) => setInvMainId(e.target.value)} className="mt-1 w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-xl">
                {SEED_TEACHERS.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600">Assistant Invigilator</label>
              <select value={invAsstId} onChange={(e) => setInvAsstId(e.target.value)} className="mt-1 w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-xl">
                <option value="">None</option>
                {SEED_TEACHERS.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600">Duty Date</label>
              <input type="date" value={invDate} onChange={(e) => setInvDate(e.target.value)} className="mt-1 w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-xl" />
            </div>
            <button
              onClick={() => {
                if (!activeExam) return;
                const sub = activeExam.subjects.find((s) => s.subjectId === invSubjectId);
                const rm = store.rooms.find((r) => r.id === invRoomId);
                const main = SEED_TEACHERS.find((t) => t.id === invMainId);
                const asst = SEED_TEACHERS.find((t) => t.id === invAsstId);
                const res = store.assignInvigilator({
                  examId: activeExam.id,
                  examDate: invDate,
                  session: 'MORNING',
                  subjectId: invSubjectId,
                  subjectName: sub?.subjectName || 'Subject',
                  roomId: invRoomId,
                  roomNumber: rm?.roomNumber || 'H-101',
                  mainInvigilatorId: invMainId,
                  mainInvigilatorName: main?.name || 'Faculty',
                  assistantInvigilatorId: asst?.id,
                  assistantInvigilatorName: asst?.name,
                  reportingTime: '08:40',
                  dutyStartTime: invStart,
                  dutyEndTime: invEnd,
                  status: 'ASSIGNED',
                });
                if (!res.ok) onToast(res.error || 'Invigilator conflict blocked!', true);
                else onToast(`Assigned ${main?.name} to Room ${rm?.roomNumber} for ${sub?.subjectName}.`);
              }}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl"
            >
              + Assign Duty
            </button>
          </div>
          <div className="text-[11px] text-amber-700 font-semibold flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5" />
            Live Guards Active: Faculty on approved leave ({Object.keys(store.teacherUnavailableDates).join(', ')}), overlapping time duties, and own-subject restrictions are automatically blocked.
          </div>
        </div>
        ) : (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex items-center justify-between">
            <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-indigo-600" /> Exam Invigilation Duty Roster ({examDuties.length})
            </div>
            <span className="px-3 py-1 bg-slate-200/80 text-slate-700 rounded-xl text-xs font-bold">
              View-Only Duty Roster
            </span>
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500 font-bold">
              <tr>
                <th className="px-4 py-3">Date & Window</th>
                <th className="px-4 py-3">Subject Paper</th>
                <th className="px-4 py-3">Exam Room</th>
                <th className="px-4 py-3">Main Invigilator</th>
                <th className="px-4 py-3">Assistant Invigilator</th>
                <th className="px-4 py-3">Status</th>
                {canManageInvigilators && <th className="px-4 py-3 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {examDuties.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                    <div>{d.examDate}</div>
                    <div className="text-slate-400">{d.dutyStartTime}–{d.dutyEndTime} (Rep {d.reportingTime})</div>
                  </td>
                  <td className="px-4 py-3 font-bold text-slate-900">{d.subjectName}</td>
                  <td className="px-4 py-3 font-mono text-xs font-bold text-indigo-700">{d.roomNumber}</td>
                  <td className="px-4 py-3 font-semibold text-slate-800">{d.mainInvigilatorName}</td>
                  <td className="px-4 py-3 text-slate-600">{d.assistantInvigilatorName || '—'}</td>
                  <td className="px-4 py-3"><span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">{d.status}</span></td>
                  {canManageInvigilators && (
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => store.removeInvigilator(d.id)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ==========================================
  // 4. EXAMINATION ATTENDANCE (HALL ROLL CALL)
  // ==========================================
  const seatedInRoom = store.seatingAllocations.filter(
    (a) => a.examId === activeExam?.id && a.roomId === attRoomId && a.examDate === attDate
  );

  const getAttStatus = (studentId: string): ExamAttendanceStatus => {
    const rec = store.attendanceRecords.find(
      (r) => r.examId === activeExam?.id && r.studentId === studentId && r.examDate === attDate
    );
    return rec?.status || 'PRESENT';
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
        <div className="flex items-center gap-3">
          <ClipboardCheck className="w-4 h-4 text-indigo-600" />
          <select value={attRoomId} onChange={(e) => setAttRoomId(e.target.value)} className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl font-bold">
            {store.rooms.map((r) => <option key={r.id} value={r.id}>{r.roomNumber} — {r.name}</option>)}
          </select>
          <input type="date" value={attDate} onChange={(e) => setAttDate(e.target.value)} className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl" />
        </div>
        <button
          onClick={() => {
            if (!activeExam || seatedInRoom.length === 0) return;
            store.recordAttendance(
              seatedInRoom.map((s) => ({
                examId: activeExam.id,
                examDate: attDate,
                roomId: attRoomId,
                studentId: s.studentId,
                studentName: s.studentName,
                rollNo: s.rollNo,
                className: s.className,
                sectionId: s.sectionId,
                seatLabel: s.seatLabel,
                status: 'PRESENT',
                markedBy: 'Room Invigilator',
              }))
            );
            onToast(`Marked all ${seatedInRoom.length} seated students PRESENT.`);
          }}
          className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl"
        >
          <CheckCircle2 className="w-3.5 h-3.5 inline mr-1" /> Mark Room Present
        </button>
      </div>

      {seatedInRoom.length === 0 ? (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 text-center text-xs font-semibold text-amber-800">
          <AlertTriangle className="w-5 h-5 mx-auto mb-2" />
          No students allocated to this room on {attDate}. Run Auto-Seating first!
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500 font-bold">
              <tr>
                <th className="px-4 py-3">Seat</th>
                <th className="px-4 py-3">Roll No</th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Attendance Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {seatedInRoom.map((s) => {
                const st = getAttStatus(s.studentId);
                return (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-mono text-xs font-bold text-indigo-700">{s.seatLabel}</td>
                    <td className="px-4 py-2.5 font-mono text-xs">{s.rollNo}</td>
                    <td className="px-4 py-2.5 font-bold text-slate-900">{s.studentName}</td>
                    <td className="px-4 py-2.5">
                      <select
                        value={st}
                        onChange={(e) => {
                          if (!activeExam) return;
                          store.recordAttendance([
                            {
                              examId: activeExam.id,
                              examDate: attDate,
                              roomId: attRoomId,
                              studentId: s.studentId,
                              studentName: s.studentName,
                              rollNo: s.rollNo,
                              className: s.className,
                              sectionId: s.sectionId,
                              seatLabel: s.seatLabel,
                              status: e.target.value as ExamAttendanceStatus,
                              markedBy: 'Invigilator',
                            },
                          ]);
                          onToast(`${s.studentName} marked ${e.target.value}.`);
                        }}
                        className="px-2.5 py-1 text-xs font-bold border border-slate-200 rounded-lg bg-white"
                      >
                        {(['PRESENT', 'ABSENT', 'LATE', 'MEDICAL_LEAVE', 'APPROVED_ABSENCE', 'MALPRACTICE'] as ExamAttendanceStatus[]).map((opt) => (
                          <option key={opt} value={opt}>{opt.replace('_', ' ')}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
