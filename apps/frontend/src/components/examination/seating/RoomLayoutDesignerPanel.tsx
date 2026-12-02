'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Copy,
  Grid,
  Layers,
  Maximize2,
  Plus,
  Redo2,
  RotateCw,
  Save,
  Trash2,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  buildCustomTablesForRoom,
  buildSeatsForTable,
  computeRoomPhysicalCapacity,
  type IExaminationTable,
  type IPhysicalExaminationRoom,
  type IRoomLayoutElement,
  type PhysicalRoomStatus,
  type RoomElementKind,
  type SeatStatus,
  type TableShape,
} from '@businessos/shared';
import { useSeatingPlannerStore } from '@/store/seating-planner-store';

interface Props {
  subView: 'ROOMS' | 'DESIGNER' | 'TABLES';
  onToast: (msg: string, isErr?: boolean) => void;
}

const ROOM_ELEMENTS_PALETTE: { kind: RoomElementKind; label: string; color: string }[] = [
  { kind: 'BLACKBOARD', label: 'Blackboard', color: 'bg-slate-800 text-white' },
  { kind: 'INVIGILATOR_DESK', label: 'Invigilator Desk', color: 'bg-indigo-700 text-white' },
  { kind: 'TEACHER_DESK', label: 'Teacher Desk', color: 'bg-indigo-500 text-white' },
  { kind: 'ENTRANCE', label: 'Entrance', color: 'bg-emerald-600 text-white' },
  { kind: 'EXIT', label: 'Exit', color: 'bg-rose-600 text-white' },
  { kind: 'WALKING_AISLE', label: 'Walking Aisle', color: 'bg-slate-200 text-slate-700' },
  { kind: 'PILLAR', label: 'Structural Pillar', color: 'bg-amber-700 text-white' },
  { kind: 'WINDOW', label: 'Window', color: 'bg-sky-200 text-sky-900' },
  { kind: 'RESTRICTED_AREA', label: 'Restricted Area', color: 'bg-rose-100 text-rose-800' },
];

export function RoomLayoutDesignerPanel({ subView, onToast }: Props) {
  const store = useSeatingPlannerStore();
  const activeRoom = useMemo(
    () => store.rooms.find((r) => r.id === store.activeRoomId) || store.rooms[0],
    [store.rooms, store.activeRoomId]
  );

  // ---------- ROOM FORM STATE ----------
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomNo, setNewRoomNo] = useState('');
  const [newRoomBuilding, setNewRoomBuilding] = useState('Academic Block C');
  const [newRoomLen, setNewRoomLen] = useState(40);
  const [newRoomWid, setNewRoomWid] = useState(30);
  const [newRoomUnit, setNewRoomUnit] = useState<'FEET' | 'METERS'>('FEET');
  const [newRoomTableMode, setNewRoomTableMode] = useState<'UNIFORM' | 'CUSTOM_MIX'>('UNIFORM');
  const [newRoomTableCount, setNewRoomTableCount] = useState(6);
  const [newRoomSeatsPerTable, setNewRoomSeatsPerTable] = useState(2);
  const [newRoomTableShape, setNewRoomTableShape] = useState<TableShape>('RECTANGLE');
  const [newRoomCustomRows, setNewRoomCustomRows] = useState<{ displayNumber: string; seatCount: number; shape: TableShape }[]>([
    { displayNumber: 'T01', seatCount: 1, shape: 'SQUARE' },
    { displayNumber: 'T02', seatCount: 3, shape: 'RECTANGLE' },
    { displayNumber: 'T03', seatCount: 2, shape: 'RECTANGLE' },
    { displayNumber: 'T04', seatCount: 4, shape: 'RECTANGLE' },
  ]);
  const [customSeqInput, setCustomSeqInput] = useState('1, 3, 2, 4');

  // ---------- CUSTOM TABLE ADDER (DESIGNER & MATRIX) ----------
  const [customAddCount, setCustomAddCount] = useState(1);
  const [customAddSeats, setCustomAddSeats] = useState(5);
  const [customAddShape, setCustomAddShape] = useState<TableShape>('RECTANGLE');
  const [newTableSeats, setNewTableSeats] = useState(4);
  const [newTableCount, setNewTableCount] = useState(1);
  const [newTableShape, setNewTableShape] = useState<TableShape>('RECTANGLE');

  // ---------- VISUAL CANVAS STATE ----------
  const [draftTables, setDraftTables] = useState<IExaminationTable[] | null>(null);
  const [draftElements, setDraftElements] = useState<IRoomLayoutElement[] | null>(null);
  const [undoStack, setUndoStack] = useState<{ tables: IExaminationTable[]; elements: IRoomLayoutElement[] }[]>([]);
  const [redoStack, setRedoStack] = useState<{ tables: IExaminationTable[]; elements: IRoomLayoutElement[] }[]>([]);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(0.85);
  const [snapGrid, setSnapGrid] = useState(true);
  const [dirtyRoomId, setDirtyRoomId] = useState<string | null>(null);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const dragTargetRef = useRef<{
    type: 'TABLE' | 'ELEMENT';
    id: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  // Effective displayed tables/elements for activeRoom (draft if editing this room cleanly)
  const isEditingThisRoom = dirtyRoomId === activeRoom?.id;
  const tables = isEditingThisRoom && draftTables ? draftTables : activeRoom?.tables || [];
  const elements = isEditingThisRoom && draftElements ? draftElements : activeRoom?.elements || [];

  const beginMutation = (nextTables: IExaminationTable[], nextElements: IRoomLayoutElement[]) => {
    if (!activeRoom) return;
    setUndoStack((u) => [...u.slice(-14), { tables: JSON.parse(JSON.stringify(tables)), elements: JSON.parse(JSON.stringify(elements)) }]);
    setRedoStack([]);
    setDirtyRoomId(activeRoom.id);
    setDraftTables(nextTables);
    setDraftElements(nextElements);
  };

  const handleUndo = () => {
    if (undoStack.length === 0 || !activeRoom) return;
    const prev = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, { tables: JSON.parse(JSON.stringify(tables)), elements: JSON.parse(JSON.stringify(elements)) }]);
    setUndoStack((u) => u.slice(0, -1));
    setDirtyRoomId(activeRoom.id);
    setDraftTables(prev.tables);
    setDraftElements(prev.elements);
  };

  const handleRedo = () => {
    if (redoStack.length === 0 || !activeRoom) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, { tables: JSON.parse(JSON.stringify(tables)), elements: JSON.parse(JSON.stringify(elements)) }]);
    setRedoStack((r) => r.slice(0, -1));
    setDirtyRoomId(activeRoom.id);
    setDraftTables(next.tables);
    setDraftElements(next.elements);
  };

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomName.trim() || !newRoomNo.trim()) {
      onToast('Room name and number are required.', true);
      return;
    }
    const roomId = `phys-rm-${Date.now()}`;
    const specs =
      newRoomTableMode === 'UNIFORM'
        ? Array.from({ length: Math.max(0, Math.min(100, newRoomTableCount)) }, () => ({
            seatCount: Math.max(1, Math.min(50, newRoomSeatsPerTable)),
            shape: newRoomTableShape,
          }))
        : newRoomCustomRows;

    const generatedTables = buildCustomTablesForRoom({ roomId, specs });
    const totalRoomSeats = generatedTables.reduce((acc, t) => acc + t.seatCount, 0);

    const room: IPhysicalExaminationRoom = {
      id: roomId,
      tenantId: 'demo-tenant',
      name: newRoomName.trim(),
      roomNumber: newRoomNo.trim(),
      building: newRoomBuilding,
      floor: 1,
      roomType: 'EXAM_HALL',
      length: newRoomLen,
      width: newRoomWid,
      measurementUnit: newRoomUnit,
      canvasWidth: 1000,
      canvasHeight: Math.max(650, 200 + Math.ceil(generatedTables.length / 3) * 115),
      status: 'ACTIVE',
      availableForExams: true,
      layoutVersion: 1,
      tables: generatedTables,
      elements: [
        { id: `${roomId}-bb`, kind: 'BLACKBOARD', label: 'Whiteboard / Front', x: 280, y: 18, width: 440, height: 28, rotationAngle: 0 },
        { id: `${roomId}-inv`, kind: 'INVIGILATOR_DESK', label: 'Invigilator Desk', x: 790, y: 68, width: 150, height: 50, rotationAngle: 0 },
      ],
      updatedAt: new Date().toISOString(),
    };
    store.upsertRoom(room);
    setNewRoomName('');
    setNewRoomNo('');
    onToast(`Created "${room.roomNumber}" with ${generatedTables.length} tables and ${totalRoomSeats} physical seats!`);
  };

  // ==========================================
  // 1. EXAMINATION ROOMS MANAGEMENT VIEW
  // ==========================================
  if (subView === 'ROOMS') {
    const activeAllocations = store.allocations.filter((a) => a.seatingPlanId === store.activePlanId);
    const totalCampusPhysicalCap = store.rooms
      .filter((r) => r.status === 'ACTIVE')
      .reduce((acc, r) => acc + computeRoomPhysicalCapacity(r, activeAllocations).activeSeats, 0);

    return (
      <div className="space-y-6">
        <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-black text-indigo-950">
              {store.rooms.length} Examination Rooms Configured • {totalCampusPhysicalCap} Total Physical Active Seats
            </div>
            <div className="text-xs text-indigo-700 mt-0.5">
              Capacity is dynamically summed from every active table&apos;s active seats — zero hardcoded room multipliers.
            </div>
          </div>
        </div>

        {/* Create Unlimited Rooms + Custom Tables & Seats Builder */}
        <form onSubmit={handleCreateRoom} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-7 gap-3 items-end">
            <div className="md:col-span-2">
              <label className="text-[11px] font-bold text-slate-600">Room Name *</label>
              <input value={newRoomName} onChange={(e) => setNewRoomName(e.target.value)} placeholder="Room 105 (Block C)" className="mt-1 w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600">Room Number *</label>
              <input value={newRoomNo} onChange={(e) => setNewRoomNo(e.target.value)} placeholder="Room 105" className="mt-1 w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600">Building</label>
              <input value={newRoomBuilding} onChange={(e) => setNewRoomBuilding(e.target.value)} className="mt-1 w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600">Length</label>
              <input type="number" min={10} value={newRoomLen} onChange={(e) => setNewRoomLen(Number(e.target.value))} className="mt-1 w-full px-2 py-2 text-xs bg-white border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600">Width</label>
              <input type="number" min={10} value={newRoomWid} onChange={(e) => setNewRoomWid(Number(e.target.value))} className="mt-1 w-full px-2 py-2 text-xs bg-white border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600">Unit</label>
              <select value={newRoomUnit} onChange={(e) => setNewRoomUnit(e.target.value as 'FEET' | 'METERS')} className="mt-1 w-full px-2 py-2 text-xs bg-white border border-slate-200 rounded-xl">
                <option value="FEET">Feet</option>
                <option value="METERS">Meters</option>
              </select>
            </div>
          </div>

          {/* Integrated Initial Tables & Custom Seats Setup */}
          <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-bold text-slate-800">Initial Tables & Seats Configuration:</span>
                <button
                  type="button"
                  onClick={() => setNewRoomTableMode('UNIFORM')}
                  className={`px-2.5 py-1 rounded-lg font-bold border ${
                    newRoomTableMode === 'UNIFORM' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  Uniform Batch (Count × Seats)
                </button>
                <button
                  type="button"
                  onClick={() => setNewRoomTableMode('CUSTOM_MIX')}
                  className={`px-2.5 py-1 rounded-lg font-bold border ${
                    newRoomTableMode === 'CUSTOM_MIX' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  Custom Per-Table Seats Mix
                </button>
              </div>
              <div className="text-xs font-black text-indigo-700">
                Preview:{' '}
                {newRoomTableMode === 'UNIFORM'
                  ? `${Math.max(0, newRoomTableCount)} Tables • ${Math.max(0, newRoomTableCount) * Math.max(1, newRoomSeatsPerTable)} Seats`
                  : `${newRoomCustomRows.length} Tables • ${newRoomCustomRows.reduce((a, r) => a + r.seatCount, 0)} Seats`}
              </div>
            </div>

            {newRoomTableMode === 'UNIFORM' ? (
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end text-xs">
                <label className="font-bold text-slate-600">
                  Number of Tables (Custom)
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={newRoomTableCount}
                    onChange={(e) => setNewRoomTableCount(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full px-3 py-1.5 border border-slate-200 rounded-lg font-black text-indigo-700"
                  />
                </label>
                <label className="font-bold text-slate-600">
                  Seats per Table (1–50 Custom)
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={newRoomSeatsPerTable}
                    onChange={(e) => setNewRoomSeatsPerTable(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
                    className="mt-1 w-full px-3 py-1.5 border border-slate-200 rounded-lg font-black text-indigo-700"
                  />
                </label>
                <label className="font-bold text-slate-600">
                  Default Table Shape
                  <select
                    value={newRoomTableShape}
                    onChange={(e) => setNewRoomTableShape(e.target.value as TableShape)}
                    className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="RECTANGLE">Rectangle</option>
                    <option value="SQUARE">Square</option>
                    <option value="CIRCULAR">Circular</option>
                    <option value="CUSTOM">Custom</option>
                  </select>
                </label>
                <button type="submit" className="py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl">
                  + Create Room with Tables & Seats
                </button>
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={customSeqInput}
                    onChange={(e) => setCustomSeqInput(e.target.value)}
                    placeholder="Comma sequence e.g. 1, 3, 2, 5, 4"
                    className="px-3 py-1.5 border border-slate-200 rounded-lg w-64 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const nums = customSeqInput
                        .split(/[,\s]+/)
                        .map((x) => Number(x.trim()))
                        .filter((n) => !Number.isNaN(n) && n >= 1);
                      if (nums.length > 0) {
                        setNewRoomCustomRows(
                          nums.map((n, i) => ({
                            displayNumber: `T${String(i + 1).padStart(2, '0')}`,
                            seatCount: Math.min(50, Math.round(n)),
                            shape: n === 1 ? 'SQUARE' : 'RECTANGLE',
                          }))
                        );
                      }
                    }}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 font-bold rounded-lg"
                  >
                    Apply Pattern
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setNewRoomCustomRows((prev) => [
                        ...prev,
                        { displayNumber: `T${String(prev.length + 1).padStart(2, '0')}`, seatCount: 2, shape: 'RECTANGLE' },
                      ])
                    }
                    className="px-3 py-1.5 bg-indigo-50 text-indigo-700 font-bold rounded-lg border border-indigo-200"
                  >
                    + Add Table Row
                  </button>
                  <button type="submit" className="ml-auto py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl">
                    + Create Room with Custom Tables
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 max-h-40 overflow-y-auto">
                  {newRoomCustomRows.map((row, idx) => (
                    <div key={idx} className="flex items-center gap-1.5 p-2 bg-slate-50 border border-slate-200 rounded-lg">
                      <input
                        value={row.displayNumber}
                        onChange={(e) =>
                          setNewRoomCustomRows((p) => p.map((r, i) => (i === idx ? { ...r, displayNumber: e.target.value } : r)))
                        }
                        className="w-12 px-1.5 py-1 border border-slate-200 rounded font-mono font-bold bg-white"
                      />
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={row.seatCount}
                        onChange={(e) =>
                          setNewRoomCustomRows((p) =>
                            p.map((r, i) => (i === idx ? { ...r, seatCount: Math.max(1, Math.min(50, Number(e.target.value) || 1)) } : r))
                          )
                        }
                        className="w-14 px-1.5 py-1 border border-slate-200 rounded font-bold text-indigo-700 bg-white"
                      />
                      <select
                        value={row.shape}
                        onChange={(e) =>
                          setNewRoomCustomRows((p) => p.map((r, i) => (i === idx ? { ...r, shape: e.target.value as TableShape } : r)))
                        }
                        className="flex-1 px-1 py-1 border border-slate-200 rounded bg-white text-[10px]"
                      >
                        <option value="RECTANGLE">Rect</option>
                        <option value="SQUARE">Sq</option>
                        <option value="CIRCULAR">Circ</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => setNewRoomCustomRows((p) => p.filter((_, i) => i !== idx))}
                        className="text-rose-500 font-bold px-1"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </form>

        {/* Rooms Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {store.rooms.map((rm) => {
            const cap = computeRoomPhysicalCapacity(rm, activeAllocations);
            const selected = rm.id === activeRoom?.id;
            return (
              <div
                key={rm.id}
                onClick={() => store.setActiveRoomId(rm.id)}
                className={`bg-white border rounded-2xl p-4 space-y-3 cursor-pointer transition ${
                  selected ? 'border-indigo-500 ring-2 ring-indigo-100' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-mono font-bold text-indigo-700">{rm.roomNumber} • Layout v{rm.layoutVersion}</div>
                    <div className="text-sm font-black text-slate-900">{rm.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {rm.building} (Floor {rm.floor}) • {rm.length}×{rm.width} {rm.measurementUnit.toLowerCase()}
                    </div>
                  </div>
                  <select
                    value={rm.status}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => store.upsertRoom({ ...rm, status: e.target.value as PhysicalRoomStatus })}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${
                      rm.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                    <option value="UNDER_MAINTENANCE">MAINTENANCE</option>
                    <option value="TEMPORARILY_UNAVAILABLE">UNAVAILABLE</option>
                  </select>
                </div>

                {/* Individual Table Capacities Preview */}
                <div className="flex flex-wrap gap-1">
                  {rm.tables.slice(0, 12).map((t) => (
                    <span
                      key={t.id}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border ${
                        t.active ? 'bg-slate-50 text-slate-700 border-slate-200' : 'bg-rose-50 text-rose-500 border-rose-200 line-through'
                      }`}
                    >
                      {t.displayNumber}:{t.seatCount}
                    </span>
                  ))}
                  {rm.tables.length === 0 && <span className="text-[11px] text-amber-600 font-semibold">No tables yet</span>}
                </div>

                <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-slate-100 text-center text-[11px]">
                  <div className="bg-slate-50 rounded-lg p-1.5">
                    <div className="text-[10px] text-slate-400 font-bold">Tables</div>
                    <div className="font-black text-slate-800">{cap.activeTables}/{cap.totalTables}</div>
                  </div>
                  <div className="bg-indigo-50 rounded-lg p-1.5">
                    <div className="text-[10px] text-indigo-600 font-bold">Active Seats</div>
                    <div className="font-black text-indigo-900">{cap.activeSeats}</div>
                  </div>
                  <div className="bg-emerald-50 rounded-lg p-1.5">
                    <div className="text-[10px] text-emerald-700 font-bold">Avail</div>
                    <div className="font-black text-emerald-900">{cap.availableSeats}</div>
                  </div>
                  <div className="bg-rose-50 rounded-lg p-1.5">
                    <div className="text-[10px] text-rose-700 font-bold">Disab</div>
                    <div className="font-black text-rose-900">{cap.disabledSeats}</div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => {
                      const copy = store.duplicateRoom(rm.id);
                      if (copy) onToast(`Duplicated "${rm.roomNumber}" to "${copy.roomNumber}" with full table geometry.`);
                    }}
                    className="px-2.5 py-1 text-[11px] font-bold bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" /> Duplicate
                  </button>
                  <button
                    onClick={() => {
                      const res = store.deleteRoom(rm.id);
                      if (!res.ok) onToast(res.error || 'Cannot delete room', true);
                      else onToast(`Deleted room "${rm.roomNumber}".`);
                    }}
                    className="px-2.5 py-1 text-[11px] font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" /> Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ==========================================
  // 2. VISUAL ROOM LAYOUT DESIGNER (DRAG & DROP)
  // ==========================================
  if (subView === 'DESIGNER' && activeRoom) {
    const selTable = tables.find((t) => t.id === selectedTableId);
    const selElement = elements.find((el) => el.id === selectedElementId);
    const capSummary = computeRoomPhysicalCapacity({ ...activeRoom, tables }, store.allocations.filter((a) => a.seatingPlanId === store.activePlanId));

    const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!dragTargetRef.current || !canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      let nx = (e.clientX - rect.left) / zoom - dragTargetRef.current.offsetX;
      let ny = (e.clientY - rect.top) / zoom - dragTargetRef.current.offsetY;
      if (snapGrid) {
        nx = Math.round(nx / 10) * 10;
        ny = Math.round(ny / 10) * 10;
      }
      nx = Math.max(0, Math.min(activeRoom.canvasWidth - 60, nx));
      ny = Math.max(0, Math.min(activeRoom.canvasHeight - 40, ny));

      if (dragTargetRef.current.type === 'TABLE') {
        const tid = dragTargetRef.current.id;
        setDirtyRoomId(activeRoom.id);
        setDraftTables((prev) =>
          (prev || tables).map((t) => (t.id === tid ? { ...t, positionX: nx, positionY: ny } : t))
        );
        if (!draftElements) setDraftElements(elements);
      } else {
        const eid = dragTargetRef.current.id;
        setDirtyRoomId(activeRoom.id);
        setDraftElements((prev) =>
          (prev || elements).map((el) => (el.id === eid ? { ...el, x: nx, y: ny } : el))
        );
        if (!draftTables) setDraftTables(tables);
      }
    };

    const handleCanvasPointerUp = () => {
      dragTargetRef.current = null;
    };

    return (
      <div className="space-y-4">
        {/* Designer Top Bar */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={activeRoom.id}
              onChange={(e) => {
                store.setActiveRoomId(e.target.value);
                setDirtyRoomId(null);
                setDraftTables(null);
                setDraftElements(null);
                setSelectedTableId(null);
              }}
              className="px-3 py-1.5 text-xs font-bold bg-white border border-slate-200 rounded-xl"
            >
              {store.rooms.map((r) => {
                const isActiveWithDraft = r.id === activeRoom.id && isEditingThisRoom;
                const tCount = isActiveWithDraft ? tables.length : r.tables.length;
                const sCount = isActiveWithDraft ? capSummary.activeSeats : computeRoomPhysicalCapacity(r).activeSeats;
                return (
                  <option key={r.id} value={r.id}>
                    {r.roomNumber} — {tCount} Tables / {sCount} Seats {isActiveWithDraft ? '(Editing)' : ''}
                  </option>
                );
              })}
            </select>
            <span className="px-2.5 py-1 bg-indigo-100 text-indigo-900 rounded-lg text-[11px] font-bold">
              Active Cap: {capSummary.activeSeats} Seats ({capSummary.activeTables} Tables)
            </span>
            {dirtyRoomId === activeRoom.id && (
              <span className="px-2.5 py-1 bg-amber-100 text-amber-800 rounded-lg text-[11px] font-bold">
                Unsaved Layout Edits
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button onClick={handleUndo} disabled={undoStack.length === 0} className="p-1.5 bg-white border border-slate-200 rounded-lg disabled:opacity-40" title="Undo">
              <Undo2 className="w-4 h-4" />
            </button>
            <button onClick={handleRedo} disabled={redoStack.length === 0} className="p-1.5 bg-white border border-slate-200 rounded-lg disabled:opacity-40" title="Redo">
              <Redo2 className="w-4 h-4" />
            </button>
            <button onClick={() => setSnapGrid((v) => !v)} className={`px-2.5 py-1.5 text-xs font-bold border rounded-lg flex items-center gap-1 ${snapGrid ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white border-slate-200'}`}>
              <Grid className="w-3.5 h-3.5" /> Snap
            </button>
            <button onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.1).toFixed(2))))} className="p-1.5 bg-white border border-slate-200 rounded-lg">
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono font-bold px-1">{Math.round(zoom * 100)}%</span>
            <button onClick={() => setZoom((z) => Math.min(1.3, Number((z + 0.1).toFixed(2))))} className="p-1.5 bg-white border border-slate-200 rounded-lg">
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setDirtyRoomId(null);
                setDraftTables(null);
                setDraftElements(null);
                onToast('Reset visual canvas to last saved layout.');
              }}
              className="px-3 py-1.5 text-xs font-bold bg-white border border-slate-200 rounded-lg"
            >
              Reset
            </button>
            <button
              onClick={() => {
                const res = store.saveRoomLayout(activeRoom.id, tables, elements);
                if (!res.ok) onToast(res.error || 'Cannot save layout', true);
                else {
                  setDirtyRoomId(null);
                  setDraftTables(null);
                  setDraftElements(null);
                  onToast(`Saved layout v${activeRoom.layoutVersion + 1} for ${activeRoom.roomNumber}. Published plans keep their frozen snapshots.`);
                }
              }}
              className="px-4 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" /> Save Layout
            </button>
          </div>
        </div>

        {/* Palette Strip: Flexible Custom Tables + Quick Presets */}
        <div className="flex flex-wrap items-center gap-2 bg-white border border-slate-200 rounded-2xl p-3 text-xs">
          <span className="font-bold text-slate-700">Quick Table:</span>
          {[1, 2, 3].map((cnt) => (
            <button
              key={cnt}
              onClick={() => {
                const added = buildCustomTablesForRoom({
                  roomId: activeRoom.id,
                  specs: [{ seatCount: cnt, shape: cnt === 1 ? 'SQUARE' : 'RECTANGLE' }],
                  startIndex: tables.length,
                });
                beginMutation([...tables, ...added], elements);
                setSelectedTableId(added[0]?.id || null);
              }}
              className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 font-bold rounded-lg border border-indigo-200"
            >
              + {cnt}S
            </button>
          ))}

          <div className="flex flex-wrap items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1">
            <span className="font-bold text-slate-600">Custom Batch:</span>
            <input
              type="number"
              min={1}
              max={50}
              value={customAddCount}
              onChange={(e) => setCustomAddCount(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
              title="How many tables"
              className="w-12 px-1.5 py-0.5 bg-white border border-slate-200 rounded font-bold text-center"
            />
            <span className="text-slate-400 font-bold">×</span>
            <input
              type="number"
              min={1}
              max={50}
              value={customAddSeats}
              onChange={(e) => setCustomAddSeats(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
              title="Seats per table"
              className="w-14 px-1.5 py-0.5 bg-white border border-slate-200 rounded font-black text-indigo-700 text-center"
            />
            <span className="text-[10px] font-bold text-slate-500">Seats</span>
            <select
              value={customAddShape}
              onChange={(e) => setCustomAddShape(e.target.value as TableShape)}
              className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[11px] font-semibold"
            >
              <option value="RECTANGLE">Rect</option>
              <option value="SQUARE">Square</option>
              <option value="CIRCULAR">Circle</option>
              <option value="CUSTOM">Custom</option>
            </select>
            <button
              onClick={() => {
                const added = buildCustomTablesForRoom({
                  roomId: activeRoom.id,
                  specs: Array.from({ length: customAddCount }, () => ({
                    seatCount: customAddSeats,
                    shape: customAddShape,
                  })),
                  startIndex: tables.length,
                });
                beginMutation([...tables, ...added], elements);
                setSelectedTableId(added[0]?.id || null);
              }}
              className="px-2.5 py-0.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg"
            >
              + Add
            </button>
          </div>
          <span className="font-bold text-slate-600 ml-3">Add Room Feature:</span>
          {ROOM_ELEMENTS_PALETTE.slice(0, 6).map((elDef) => (
            <button
              key={elDef.kind}
              onClick={() => {
                const newEl: IRoomLayoutElement = {
                  id: `el-${Date.now()}`,
                  kind: elDef.kind,
                  label: elDef.label,
                  x: 340,
                  y: 280,
                  width: elDef.kind === 'WALKING_AISLE' ? 48 : 130,
                  height: elDef.kind === 'WALKING_AISLE' ? 280 : 38,
                  rotationAngle: 0,
                };
                beginMutation(tables, [...elements, newEl]);
                setSelectedElementId(newEl.id);
              }}
              className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg"
            >
              + {elDef.label}
            </button>
          ))}
        </div>

        {/* Canvas + Inspector Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
          {/* Interactive Scaled Floor Canvas */}
          <div className="xl:col-span-3 bg-slate-100 border border-slate-300 rounded-2xl p-4 overflow-auto">
            <div
              ref={canvasRef}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerLeave={handleCanvasPointerUp}
              style={{
                width: activeRoom.canvasWidth * zoom,
                height: activeRoom.canvasHeight * zoom,
                backgroundImage: snapGrid
                  ? `radial-gradient(#cbd5e1 1px, transparent 1px)`
                  : undefined,
                backgroundSize: `${20 * zoom}px ${20 * zoom}px`,
              }}
              className="relative bg-white border-2 border-slate-400 rounded-xl shadow-inner select-none"
            >
              {/* Visual Physical Room Elements (Non-seat objects) */}
              {elements.map((el) => {
                const meta = ROOM_ELEMENTS_PALETTE.find((x) => x.kind === el.kind);
                const isSel = selectedElementId === el.id;
                return (
                  <div
                    key={el.id}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      const rect = canvasRef.current?.getBoundingClientRect();
                      if (!rect) return;
                      dragTargetRef.current = {
                        type: 'ELEMENT',
                        id: el.id,
                        offsetX: (e.clientX - rect.left) / zoom - el.x,
                        offsetY: (e.clientY - rect.top) / zoom - el.y,
                      };
                      setSelectedElementId(el.id);
                      setSelectedTableId(null);
                    }}
                    style={{
                      left: el.x * zoom,
                      top: el.y * zoom,
                      width: el.width * zoom,
                      height: el.height * zoom,
                      transform: `rotate(${el.rotationAngle}deg)`,
                    }}
                    className={`absolute rounded-lg px-2 flex items-center justify-center text-[10px] font-bold cursor-move shadow-xs ${
                      meta?.color || 'bg-slate-200 text-slate-800'
                    } ${isSel ? 'ring-2 ring-amber-400' : 'opacity-90'}`}
                  >
                    <span className="truncate">{el.label}</span>
                  </div>
                );
              })}

              {/* Interactive Draggable Tables & Individual Seat Visualizations */}
              {tables.map((t) => {
                const isSel = selectedTableId === t.id;
                return (
                  <div
                    key={t.id}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      const rect = canvasRef.current?.getBoundingClientRect();
                      if (!rect) return;
                      dragTargetRef.current = {
                        type: 'TABLE',
                        id: t.id,
                        offsetX: (e.clientX - rect.left) / zoom - t.positionX,
                        offsetY: (e.clientY - rect.top) / zoom - t.positionY,
                      };
                      setSelectedTableId(t.id);
                      setSelectedElementId(null);
                    }}
                    style={{
                      left: t.positionX * zoom,
                      top: t.positionY * zoom,
                      width: t.width * zoom,
                      height: t.height * zoom,
                      transform: `rotate(${t.rotationAngle}deg)`,
                      borderRadius: t.shape === 'CIRCULAR' ? '9999px' : '12px',
                    }}
                    className={`absolute border-2 cursor-move flex flex-col justify-between p-1.5 transition-shadow ${
                      !t.active
                        ? 'bg-slate-100 border-slate-300 opacity-50'
                        : isSel
                        ? 'bg-indigo-50 border-indigo-600 shadow-lg ring-2 ring-indigo-300'
                        : 'bg-white border-slate-400 hover:border-indigo-400 shadow-sm'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono font-black text-slate-800 leading-none">
                      <span>{t.displayNumber}</span>
                      <span className="text-[9px] font-bold text-indigo-700">{t.seatCount}S</span>
                    </div>

                    {/* Distinct Seat Nodes per Table (Wraps cleanly for large custom tables) */}
                    <div className="flex flex-wrap items-center justify-around gap-1 my-auto">
                      {t.seats.map((seat) => (
                        <div
                          key={seat.id}
                          title={`${t.displayNumber}-${seat.seatLabel} (${seat.status})`}
                          className={`px-1.5 py-0.5 rounded-md text-[9px] font-mono font-bold border ${
                            seat.status === 'DISABLED'
                              ? 'bg-rose-100 text-rose-700 border-rose-300 line-through'
                              : seat.status === 'RESERVED'
                              ? 'bg-amber-100 text-amber-800 border-amber-300'
                              : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          }`}
                        >
                          {seat.seatLabel}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Selected Table / Element Property Inspector */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
            {selTable ? (
              <>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div>
                    <div className="text-xs font-mono font-bold text-indigo-600">Table Inspector</div>
                    <div className="text-sm font-black text-slate-900">{selTable.displayNumber} — {selTable.name}</div>
                  </div>
                  <button
                    onClick={() => {
                      beginMutation(tables.filter((x) => x.id !== selTable.id), elements);
                      setSelectedTableId(null);
                    }}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <label className="font-bold text-slate-600">
                      Display Code
                      <input
                        value={selTable.displayNumber}
                        onChange={(e) =>
                          beginMutation(
                            tables.map((t) => (t.id === selTable.id ? { ...t, displayNumber: e.target.value } : t)),
                            elements
                          )
                        }
                        className="mt-1 w-full px-2 py-1 border border-slate-200 rounded-lg font-mono"
                      />
                    </label>
                    <label className="font-bold text-slate-600">
                      Shape
                      <select
                        value={selTable.shape}
                        onChange={(e) => {
                          const sh = e.target.value as TableShape;
                          beginMutation(
                            tables.map((t) => (t.id === selTable.id ? { ...t, shape: sh } : t)),
                            elements
                          );
                        }}
                        className="mt-1 w-full px-2 py-1 border border-slate-200 rounded-lg bg-white"
                      >
                        <option value="RECTANGLE">Rectangle</option>
                        <option value="SQUARE">Square</option>
                        <option value="CIRCULAR">Circular</option>
                        <option value="CUSTOM">Custom</option>
                      </select>
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="font-bold text-slate-600">
                      Seats Capacity (1–50)
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={selTable.seatCount}
                        onChange={(e) => {
                          const n = Math.max(1, Math.min(50, Number(e.target.value) || 1));
                          const cols = Math.min(n, 6);
                          const rows = Math.ceil(n / cols);
                          beginMutation(
                            tables.map((t) =>
                              t.id === selTable.id
                                ? {
                                    ...t,
                                    seatCount: n,
                                    width: t.shape === 'CIRCULAR' || t.shape === 'SQUARE' ? t.width : Math.max(88, Math.min(340, cols * 54)),
                                    height: t.shape === 'RECTANGLE' ? Math.max(66, rows * 34 + 32) : t.height,
                                    seats: buildSeatsForTable(t.id, n, t.seatArrangement, t.seats),
                                  }
                                : t
                            ),
                            elements
                          );
                        }}
                        className="mt-1 w-full px-2 py-1 border border-slate-200 rounded-lg font-black text-indigo-700"
                      />
                    </label>
                    <label className="font-bold text-slate-600">
                      Rotate (°)
                      <div className="flex items-center gap-1 mt-1">
                        <input
                          type="number"
                          value={selTable.rotationAngle}
                          onChange={(e) =>
                            beginMutation(
                              tables.map((t) => (t.id === selTable.id ? { ...t, rotationAngle: Number(e.target.value) || 0 } : t)),
                              elements
                            )
                          }
                          className="w-full px-2 py-1 border border-slate-200 rounded-lg"
                        />
                        <button
                          onClick={() =>
                            beginMutation(
                              tables.map((t) => (t.id === selTable.id ? { ...t, rotationAngle: (t.rotationAngle + 45) % 360 } : t)),
                              elements
                            )
                          }
                          className="p-1 bg-slate-100 rounded"
                        >
                          <RotateCw className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </label>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-slate-100">
                    <div className="font-bold text-slate-700">Individual Seat Statuses:</div>
                    {selTable.seats.map((seat) => (
                      <div key={seat.id} className="flex items-center justify-between bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200">
                        <span className="font-mono font-bold text-slate-800">{selTable.displayNumber}-{seat.seatLabel}</span>
                        <select
                          value={seat.status}
                          onChange={(e) =>
                            beginMutation(
                              tables.map((t) =>
                                t.id === selTable.id
                                  ? {
                                      ...t,
                                      seats: t.seats.map((st) =>
                                        st.id === seat.id ? { ...st, status: e.target.value as SeatStatus } : st
                                      ),
                                    }
                                  : t
                              ),
                              elements
                            )
                          }
                          className="text-[11px] font-bold bg-white border border-slate-200 rounded px-1.5 py-0.5"
                        >
                          <option value="AVAILABLE">Available</option>
                          <option value="RESERVED">Reserved</option>
                          <option value="DISABLED">Disabled (Damaged/Empty)</option>
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : selElement ? (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <strong className="text-slate-900">Element: {selElement.label}</strong>
                  <button
                    onClick={() => {
                      beginMutation(tables, elements.filter((x) => x.id !== selElement.id));
                      setSelectedElementId(null);
                    }}
                    className="text-rose-600 font-bold"
                  >
                    Remove
                  </button>
                </div>
                <label className="block font-bold text-slate-600">
                  Label
                  <input
                    value={selElement.label}
                    onChange={(e) =>
                      beginMutation(
                        tables,
                        elements.map((el) => (el.id === selElement.id ? { ...el, label: e.target.value } : el))
                      )
                    }
                    className="mt-1 w-full px-2 py-1 border border-slate-200 rounded-lg"
                  />
                </label>
              </div>
            ) : (
              <div className="text-xs text-slate-500 py-8 text-center space-y-2">
                <Maximize2 className="w-6 h-6 mx-auto text-slate-300" />
                <div>Drag any table on the canvas to reposition it, or click a table to set custom seat counts (1–50), shape, rotation angle, or disable damaged seats.</div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // 3. DYNAMIC TABLE & SEAT MATRIX VIEW
  // ==========================================
  if (!activeRoom) return <div className="p-6 text-xs text-slate-500">Select an examination room first.</div>;
  const activePlanAllocs = store.allocations.filter((a) => a.seatingPlanId === store.activePlanId);
  const summary = computeRoomPhysicalCapacity(activeRoom, activePlanAllocs);

  return (
    <div className="space-y-5">
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Layers className="w-4 h-4 text-indigo-600" />
          <select
            value={activeRoom.id}
            onChange={(e) => store.setActiveRoomId(e.target.value)}
            className="px-3 py-1.5 text-xs font-bold bg-white border border-slate-200 rounded-xl"
          >
            {store.rooms.map((r) => (
              <option key={r.id} value={r.id}>{r.roomNumber} — {r.name}</option>
            ))}
          </select>
          <span className="text-xs font-bold text-slate-700">
            Total Tables: {summary.totalTables} • Dynamic Seating Capacity: {summary.activeSeats} Seats
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
            Count
            <input
              type="number"
              min={1}
              max={50}
              value={newTableCount}
              onChange={(e) => setNewTableCount(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
              className="w-14 px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-xl font-bold text-center"
            />
          </label>
          <label className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
            Seats/Table
            <input
              type="number"
              min={1}
              max={50}
              value={newTableSeats}
              onChange={(e) => setNewTableSeats(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
              className="w-16 px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-xl font-black text-indigo-700 text-center"
            />
          </label>
          <select
            value={newTableShape}
            onChange={(e) => setNewTableShape(e.target.value as TableShape)}
            className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-xl font-bold"
          >
            <option value="RECTANGLE">Rectangle</option>
            <option value="SQUARE">Square</option>
            <option value="CIRCULAR">Circular</option>
            <option value="CUSTOM">Custom</option>
          </select>
          <button
            onClick={() => {
              store.addTableToRoom(activeRoom.id, newTableSeats, newTableShape, newTableCount);
              onToast(`Added ${newTableCount} table(s) × ${newTableSeats} seats to ${activeRoom.roomNumber}.`);
            }}
            className="px-3.5 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded-xl"
          >
            <Plus className="w-3.5 h-3.5 inline mr-1" /> Add Table(s)
          </button>
        </div>
      </div>

      {/* Exact Prompt-Style Room Configuration Table Summary */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500 font-bold">
            <tr>
              <th className="px-4 py-3">Table</th>
              <th className="px-4 py-3">Shape & Coordinates</th>
              <th className="px-4 py-3">Individual Capacity</th>
              <th className="px-4 py-3">Individual Seat Status Toggles (Available / Reserved / Disabled)</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {activeRoom.tables.map((t) => (
              <tr key={t.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono font-black text-indigo-700">{t.displayNumber}</td>
                <td className="px-4 py-3 text-slate-600">{t.shape} ({Math.round(t.positionX)}, {Math.round(t.positionY)})</td>
                <td className="px-4 py-3">
                  <div className="inline-flex items-center gap-2 bg-slate-100 px-2 py-1 rounded-lg">
                    <button
                      onClick={() => {
                        if (t.seatCount <= 1) return;
                        const res = store.setTableCapacity(activeRoom.id, t.id, t.seatCount - 1);
                        if (!res.ok) onToast(res.error || 'Capacity reduction blocked', true);
                        else onToast(`${t.displayNumber} capacity changed to ${t.seatCount - 1}.`);
                      }}
                      className="px-1.5 font-black bg-white rounded border border-slate-200"
                    >
                      -
                    </button>
                    <span className="font-black text-slate-900">{t.seatCount} Seat{t.seatCount > 1 ? 's' : ''}</span>
                    <button
                      onClick={() => {
                        const res = store.setTableCapacity(activeRoom.id, t.id, Math.min(50, t.seatCount + 1));
                        if (!res.ok) onToast(res.error || 'Update failed', true);
                        else onToast(`${t.displayNumber} capacity changed to ${Math.min(50, t.seatCount + 1)}.`);
                      }}
                      className="px-1.5 font-black bg-white rounded border border-slate-200"
                    >
                      +
                    </button>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    {t.seats.map((seat) => (
                      <button
                        key={seat.id}
                        onClick={() => {
                          const next: SeatStatus =
                            seat.status === 'AVAILABLE'
                              ? 'RESERVED'
                              : seat.status === 'RESERVED'
                              ? 'DISABLED'
                              : 'AVAILABLE';
                          store.setSeatStatus(activeRoom.id, t.id, seat.id, next);
                          onToast(`${t.displayNumber}-${seat.seatLabel} set to ${next}.`);
                        }}
                        className={`px-2 py-1 rounded-lg font-mono text-[10px] font-bold border ${
                          seat.status === 'DISABLED'
                            ? 'bg-rose-100 text-rose-700 border-rose-300'
                            : seat.status === 'RESERVED'
                            ? 'bg-amber-100 text-amber-800 border-amber-300'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        }`}
                      >
                        {seat.seatLabel}: {seat.status}
                      </button>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => {
                      const res = store.removeTableFromRoom(activeRoom.id, t.id);
                      if (!res.ok) onToast(res.error || 'Cannot remove occupied table', true);
                      else onToast(`Removed ${t.displayNumber}.`);
                    }}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
