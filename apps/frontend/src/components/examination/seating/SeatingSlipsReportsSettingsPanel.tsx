'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  History,
  LayoutTemplate,
  Printer,
  QrCode,
  RotateCcw,
  Settings,
  Tag,
} from 'lucide-react';
import {
  computeRoomPhysicalCapacity,
  type IStudentPhysicalSeatAllocation,
  type PaperSizePreset,
  type PrintOrderMode,
  sortAllocationsForPrint,
} from '@businessos/shared';
import { useSeatingPlannerStore } from '@/store/seating-planner-store';
import { useExaminationStore } from '@/store/examination-store';
import { mapCampusStudentToCandidate, SEED_EXAM_CANDIDATES } from '@/store/examination-seed';
import { useWebCampusStore } from '@/store/campus-store';

interface Props {
  subView: 'SLIPS' | 'TABLE_LABELS' | 'REPORTS' | 'SETTINGS';
  onToast: (msg: string, isErr?: boolean) => void;
}

type ReportType =
  | 'ROOM_WISE'
  | 'TABLE_WISE'
  | 'SEAT_WISE'
  | 'ROLL_WISE'
  | 'CLASS_WISE'
  | 'SECTION_WISE'
  | 'UNALLOCATED'
  | 'EMPTY_SEATS'
  | 'ROOM_CAPACITY'
  | 'MASTER_CHART';

export function SeatingSlipsReportsSettingsPanel({ subView, onToast }: Props) {
  const store = useSeatingPlannerStore();
  const examStore = useExaminationStore();
  const campusStudents = useWebCampusStore((s) => s.students);

  const activePlan = useMemo(
    () => store.plans.find((p) => p.id === store.activePlanId) || store.plans[0],
    [store.plans, store.activePlanId]
  );
  const planAllocs = useMemo(
    () => store.allocations.filter((a) => a.seatingPlanId === activePlan?.id),
    [store.allocations, activePlan]
  );

  // ---------- SLIPS & TEMPLATE CONFIG STATE ----------
  const [tplId, setTplId] = useState(store.printTemplates[0]?.id || 'tpl-compact-90x60');
  const activeTemplate = useMemo(
    () => store.printTemplates.find((t) => t.id === tplId) || store.printTemplates[0],
    [store.printTemplates, tplId]
  );

  const [roomFilter, setRoomFilter] = useState('ALL');
  const [classFilter, setClassFilter] = useState('ALL');
  const [studentSingleId, setStudentSingleId] = useState('ALL');
  const [printOrder, setPrintOrder] = useState<PrintOrderMode>(activeTemplate?.printOrder || 'ROOM_PHYSICAL_ORDER');
  const [reportType, setReportType] = useState<ReportType>('ROOM_WISE');

  const filteredAllocations = useMemo(() => {
    const sub = planAllocs
      .filter((a) => (roomFilter === 'ALL' ? true : a.roomId === roomFilter))
      .filter((a) => (classFilter === 'ALL' ? true : a.classId === classFilter))
      .filter((a) => (studentSingleId === 'ALL' ? true : a.studentId === studentSingleId));
    return sortAllocationsForPrint(sub, printOrder, activePlan?.roomLayoutSnapshots || {});
  }, [planAllocs, roomFilter, classFilter, studentSingleId, printOrder, activePlan]);

  // Trigger print + audit logging
  const triggerPrint = (isReprint: boolean) => {
    if (!activePlan || !activeTemplate) return;
    store.recordPrintJob({
      seatingPlanId: activePlan.id,
      templateId: activeTemplate.id,
      printOrder,
      scope:
        studentSingleId !== 'ALL'
          ? `Single Student: ${filteredAllocations[0]?.rollNo || studentSingleId}`
          : roomFilter !== 'ALL'
          ? `Room Filter (${filteredAllocations.length} slips)`
          : `Bulk Examination Pack (${filteredAllocations.length} slips)`,
      slipsCount: filteredAllocations.length,
      isReprint,
      printedBy: 'Examination Cell',
    });
    onToast(
      `${isReprint ? 'Reprint' : 'Print'} job logged (${filteredAllocations.length} slips in ${printOrder.replace('_', ' ')} order). Opening browser print dialog...`
    );
    window.print();
  };

  // ==========================================
  // 1. STUDENT SEATING SLIPS & PRINT DESIGNER
  // ==========================================
  if (subView === 'SLIPS' && activeTemplate) {
    return (
      <div className="space-y-5">
        {/* Controls & Customizer Strip */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-4 print:hidden">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <div>
              <label className="text-[11px] font-bold text-slate-600">Slip Template</label>
              <select
                value={tplId}
                onChange={(e) => {
                  setTplId(e.target.value);
                  const found = store.printTemplates.find((x) => x.id === e.target.value);
                  if (found) setPrintOrder(found.printOrder);
                }}
                className="mt-1 w-full px-2.5 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl"
              >
                {store.printTemplates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600">Physical Print Order</label>
              <select
                value={printOrder}
                onChange={(e) => setPrintOrder(e.target.value as PrintOrderMode)}
                className="mt-1 w-full px-2.5 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl"
              >
                <option value="ROOM_PHYSICAL_ORDER">1. Room → Table → Seat (Physical)</option>
                <option value="TABLE_WISE">2. Table-Wise Order</option>
                <option value="ROW_WISE">3. Row-Wise Layout Order</option>
                <option value="SEAT_WISE">4. Seat-Number Order</option>
                <option value="ROLL_NUMBER_WISE">5. Roll-Number Sequence</option>
                <option value="ENTIRE_EXAMINATION">6. Entire Examination Bulk</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600">Room Filter</label>
              <select value={roomFilter} onChange={(e) => setRoomFilter(e.target.value)} className="mt-1 w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-xl">
                <option value="ALL">All Rooms</option>
                {(activePlan?.selectedRoomIds || []).map((rid) => {
                  const rm = activePlan?.roomLayoutSnapshots[rid] || store.rooms.find((x) => x.id === rid);
                  return <option key={rid} value={rid}>{rm?.roomNumber || rid}</option>;
                })}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600">Class Filter</label>
              <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className="mt-1 w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-xl">
                <option value="ALL">All Classes</option>
                <option value="cls-xi-sci">Class XI Science</option>
                <option value="cls-xi-com">Class XI Commerce</option>
                <option value="cls-xi-art">Class XI Arts</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600">Single Student / Bulk</label>
              <select value={studentSingleId} onChange={(e) => setStudentSingleId(e.target.value)} className="mt-1 w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-xl">
                <option value="ALL">All Filtered ({planAllocs.length})</option>
                {planAllocs.map((a) => (
                  <option key={a.id} value={a.studentId}>{a.rollNo} — {a.studentName}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Live Dimension, Margins, Visibility Toggles */}
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 pt-3 border-t border-slate-200 text-xs">
            <label className="font-bold text-slate-600">
              Label Width (mm)
              <input
                type="number"
                min={50}
                max={210}
                value={activeTemplate.labelWidthMm}
                onChange={(e) => store.upsertPrintTemplate({ ...activeTemplate, labelWidthMm: Number(e.target.value) || 90 })}
                className="mt-1 w-full px-2 py-1 bg-white border border-slate-200 rounded-lg"
              />
            </label>
            <label className="font-bold text-slate-600">
              Label Height (mm)
              <input
                type="number"
                min={35}
                max={297}
                value={activeTemplate.labelHeightMm}
                onChange={(e) => store.upsertPrintTemplate({ ...activeTemplate, labelHeightMm: Number(e.target.value) || 60 })}
                className="mt-1 w-full px-2 py-1 bg-white border border-slate-200 rounded-lg"
              />
            </label>
            <label className="font-bold text-slate-600">
              Labels / Row
              <input
                type="number"
                min={1}
                max={4}
                value={activeTemplate.labelsPerRow}
                onChange={(e) => store.upsertPrintTemplate({ ...activeTemplate, labelsPerRow: Math.max(1, Math.min(4, Number(e.target.value) || 2)) })}
                className="mt-1 w-full px-2 py-1 bg-white border border-slate-200 rounded-lg"
              />
            </label>
            <label className="font-bold text-slate-600">
              Roll No Size (pt)
              <input
                type="number"
                min={10}
                max={26}
                value={activeTemplate.rollNumberFontSizePt}
                onChange={(e) => store.upsertPrintTemplate({ ...activeTemplate, rollNumberFontSizePt: Number(e.target.value) || 15 })}
                className="mt-1 w-full px-2 py-1 bg-white border border-slate-200 rounded-lg"
              />
            </label>
            <label className="font-bold text-slate-600">
              Paper Preset
              <select
                value={activeTemplate.paperSize}
                onChange={(e) => store.upsertPrintTemplate({ ...activeTemplate, paperSize: e.target.value as PaperSizePreset })}
                className="mt-1 w-full px-2 py-1 bg-white border border-slate-200 rounded-lg"
              >
                <option value="CUSTOM_LABEL">Custom Label</option>
                <option value="A4_SHEET">A4 Sheet</option>
                <option value="A5_SHEET">A5 Sheet</option>
                <option value="SINGLE_SLIP">Individual Page</option>
              </select>
            </label>
            <div className="flex items-end gap-1">
              <button onClick={() => triggerPrint(false)} className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg flex items-center justify-center gap-1">
                <Printer className="w-3.5 h-3.5" /> Print ({filteredAllocations.length})
              </button>
              <button onClick={() => triggerPrint(true)} title="Reprint & Track Audit" className="px-2.5 py-1.5 bg-amber-500 text-white font-bold rounded-lg">
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-700">
            {[
              { k: 'showLogo', label: 'College Logo' },
              { k: 'showQrCode', label: 'QR Verification' },
              { k: 'showStudentPhoto', label: 'Photo Placeholder' },
              { k: 'showCollegeAddress', label: 'College Address' },
              { k: 'showInstructions', label: 'Exam Instructions' },
              { k: 'showBorder', label: 'Slip Border' },
              { k: 'showCutLines', label: 'Dashed Cut Lines' },
            ].map((tog) => {
              const key = tog.k as keyof typeof activeTemplate;
              return (
                <label key={tog.k} className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(activeTemplate[key])}
                    onChange={(e) => store.upsertPrintTemplate({ ...activeTemplate, [key]: e.target.checked })}
                  />
                  {tog.label}
                </label>
              );
            })}
          </div>
        </div>

        {/* Live Scalable Desk Labels Preview Grid */}
        <div
          className="grid gap-3 bg-white p-4 rounded-2xl border border-slate-200"
          style={{
            gridTemplateColumns: `repeat(${activeTemplate.labelsPerRow}, minmax(0, 1fr))`,
            gap: `${activeTemplate.verticalGapMm}px ${activeTemplate.horizontalGapMm}px`,
          }}
        >
          {filteredAllocations.map((alloc) => (
            <div
              key={alloc.id}
              style={{
                minHeight: `${Math.max(170, Math.round(activeTemplate.labelHeightMm * 3.1))}px`,
                fontSize: `${activeTemplate.fontSizePt}pt`,
              }}
              className={`bg-white p-3.5 flex flex-col justify-between rounded-xl break-inside-avoid ${
                activeTemplate.showCutLines
                  ? 'border-2 border-dashed border-slate-400'
                  : activeTemplate.showBorder
                  ? 'border-2 border-slate-800'
                  : 'border border-slate-200'
              }`}
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-2">
                <div className="flex items-center gap-2">
                  {activeTemplate.showLogo && (
                    <div className="w-8 h-8 rounded-lg bg-indigo-700 text-white font-black text-xs flex items-center justify-center shrink-0">
                      NRC
                    </div>
                  )}
                  <div>
                    <div className="font-black text-slate-900 leading-tight text-xs">{activeTemplate.collegeName}</div>
                    {activeTemplate.showCollegeAddress && (
                      <div className="text-[10px] text-slate-500">{activeTemplate.collegeAddress}</div>
                    )}
                    <div className="text-[10px] font-bold text-indigo-700">{alloc.examName}</div>
                  </div>
                </div>
                {activeTemplate.showQrCode && (
                  <div className="p-1 border border-slate-200 rounded bg-slate-50 text-center">
                    <QrCode className="w-7 h-7 text-slate-800 mx-auto" />
                    <div className="text-[8px] font-mono">{alloc.rollNo}</div>
                  </div>
                )}
              </div>

              {/* Roll Number Prominent Center + Student & Seat Box */}
              <div className="py-2 grid grid-cols-3 gap-2 items-center">
                <div className="col-span-2 space-y-0.5">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Roll Number</div>
                  <div
                    className="font-mono font-black text-slate-950 tracking-wide"
                    style={{ fontSize: `${activeTemplate.rollNumberFontSizePt}pt`, lineHeight: 1.1 }}
                  >
                    {alloc.rollNo}
                  </div>
                  <div className="font-bold text-slate-900 text-xs">{alloc.studentName}</div>
                  <div className="text-[10px] text-slate-600">
                    {alloc.className} ({alloc.sectionId}) • {alloc.stream} • Adm: {alloc.admissionNo}
                  </div>
                </div>

                {/* Highlighted Physical Location Badge */}
                <div className="bg-slate-900 text-white rounded-xl p-2 text-center space-y-0.5">
                  <div className="text-[9px] uppercase text-slate-300 font-bold">{alloc.roomNumber}</div>
                  <div className="text-sm font-black text-amber-300 font-mono">
                    {alloc.tableDisplayNumber} • {alloc.seatLabel}
                  </div>
                  <div className="text-[9px] text-slate-300">{alloc.examDate} ({alloc.session})</div>
                </div>
              </div>

              {activeTemplate.showInstructions && (
                <div className="text-[9px] text-slate-500 border-t border-slate-100 pt-1 flex justify-between">
                  <span>{activeTemplate.footerText}</span>
                  <span className="font-mono">Room: {alloc.roomName}</span>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Reprint & Print History Log */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2 print:hidden">
          <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
            <History className="w-4 h-4 text-indigo-600" /> Slip Print & Reprint Audit History ({store.printHistory.length})
          </div>
          <div className="space-y-1.5 text-xs">
            {store.printHistory.slice(0, 6).map((h) => (
              <div key={h.id} className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 flex justify-between">
                <span>
                  <strong className={h.isReprint ? 'text-amber-700' : 'text-emerald-700'}>
                    {h.isReprint ? 'REPRINT' : 'PRINT'}
                  </strong>{' '}
                  • {h.scope} ({h.slipsCount} slips • {h.printOrder})
                </span>
                <span className="text-slate-400">{h.printedBy} • {new Date(h.printedAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // 2. TABLE-WISE LABEL SHEET (DESK PASTING GUIDE)
  // ==========================================
  if (subView === 'TABLE_LABELS') {
    const roomsInPlan = (activePlan?.selectedRoomIds || []).map(
      (rid) => activePlan?.roomLayoutSnapshots[rid] || store.rooms.find((r) => r.id === rid)
    );

    return (
      <div className="space-y-5">
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div>
            <div className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Tag className="w-4 h-4 text-indigo-600" /> Table-Wise Desk Pasting Sheet ({activePlan?.title})
            </div>
            <div className="text-xs text-slate-500">
              Exact physical Room → Table → Seat roll sequence for staff desk-stickering before examination entry.
            </div>
          </div>
          <button
            onClick={() => {
              if (activePlan) {
                store.recordPrintJob({
                  seatingPlanId: activePlan.id,
                  templateId: 'table-wise-sheet',
                  printOrder: 'TABLE_WISE',
                  scope: 'Table-Wise Desk Pasting Master Sheet',
                  slipsCount: planAllocs.length,
                  isReprint: false,
                  printedBy: 'Examination Cell',
                });
              }
              window.print();
            }}
            className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" /> Print Table Sheet
          </button>
        </div>

        {roomsInPlan.map((rm) => {
          if (!rm) return null;
          const roomAllocs = planAllocs
            .filter((a) => a.roomId === (rm as { roomId?: string }).roomId || a.roomId === (rm as { id?: string }).id)
            .sort((a, b) => a.physicalSortKey.localeCompare(b.physicalSortKey));

          return (
            <div key={rm.roomNumber} className="bg-white border-2 border-slate-300 rounded-2xl p-5 space-y-4 break-after-page">
              <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                <div>
                  <h3 className="text-base font-black text-slate-900">{rm.roomNumber} — {rm.roomName}</h3>
                  <div className="text-xs text-slate-500">{rm.building} (Floor {rm.floor}) • {rm.tables.length} Tables • {roomAllocs.length} Allocated Candidates</div>
                </div>
                <span className="font-mono text-xs font-bold px-2.5 py-1 bg-slate-100 rounded-lg">Snapshot v{rm.layoutVersion}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {rm.tables.map((t) => {
                  const tableAllocs = roomAllocs.filter((a) => a.tableId === t.id).sort((a, b) => a.seatNumber - b.seatNumber);
                  return (
                    <div key={t.id} className="border border-slate-200 rounded-xl p-3 bg-slate-50 space-y-1.5">
                      <div className="font-mono font-black text-indigo-800 text-xs border-b border-slate-200 pb-1 flex justify-between">
                        <span>Table {t.displayNumber}</span>
                        <span>{t.seatCount} Seat{t.seatCount > 1 ? 's' : ''}</span>
                      </div>
                      {t.seats.map((seat) => {
                        const a = tableAllocs.find((x) => x.seatId === seat.id);
                        return (
                          <div key={seat.id} className="flex items-center justify-between text-xs bg-white px-2.5 py-1.5 rounded-lg border border-slate-200">
                            <span className="font-mono font-bold text-slate-500">{seat.seatLabel}</span>
                            {a ? (
                              <span className="font-bold text-slate-900">{a.rollNo} — {a.studentName}</span>
                            ) : (
                              <span className="text-[11px] text-slate-400">{seat.status}</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // ==========================================
  // 3. ALL 10 SEATING REPORTS + CSV EXPORT
  // ==========================================
  if (subView === 'REPORTS') {
    const allCand = [
      ...SEED_EXAM_CANDIDATES,
      ...campusStudents.slice(0, 120).map(mapCampusStudentToCandidate),
    ];
    const unallocatedCands = allCand.filter((c) => activePlan?.unallocatedStudentIds.includes(c.id));

    const exportReportCsv = () => {
      const lines =
        reportType === 'ROOM_CAPACITY'
          ? [
              'Room,Name,TotalTables,ActiveTables,ActiveSeats,Occupied,Available,Reserved,Disabled',
              ...store.rooms.map((r) => {
                const cap = computeRoomPhysicalCapacity(r, planAllocs);
                return `${cap.roomNumber},"${cap.roomName}",${cap.totalTables},${cap.activeTables},${cap.activeSeats},${cap.occupiedSeats},${cap.availableSeats},${cap.reservedSeats},${cap.disabledSeats}`;
              }),
            ]
          : [
              'Room,Table,Seat,RollNo,StudentName,Class,Section,Stream,Status',
              ...planAllocs.map(
                (a) =>
                  `${a.roomNumber},${a.tableDisplayNumber},${a.seatLabel},${a.rollNo},"${a.studentName}",${a.className},${a.sectionId},${a.stream},${a.allocationStatus}`
              ),
            ];
      const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `seating-report-${reportType.toLowerCase()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      onToast(`Exported ${reportType} report CSV.`);
    };

    return (
      <div className="space-y-4">
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex flex-wrap items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value as ReportType)}
              className="px-3 py-1.5 text-xs font-bold bg-white border border-slate-200 rounded-xl"
            >
              <option value="ROOM_WISE">1. Room-Wise Student List</option>
              <option value="TABLE_WISE">2. Table-Wise Student List</option>
              <option value="SEAT_WISE">3. Seat-Wise Allocation Report</option>
              <option value="ROLL_WISE">4. Roll-Number-Wise Directory</option>
              <option value="CLASS_WISE">5. Class-Wise Seating Report</option>
              <option value="SECTION_WISE">6. Section-Wise Seating Report</option>
              <option value="UNALLOCATED">7. Unallocated Student Report ({unallocatedCands.length})</option>
              <option value="EMPTY_SEATS">8. Empty & Unoccupied Seat Report</option>
              <option value="ROOM_CAPACITY">9. Dynamic Room Capacity Report</option>
              <option value="MASTER_CHART">10. Examination Master Seating Chart</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button onClick={exportReportCsv} className="px-3.5 py-1.5 bg-white border border-slate-200 text-xs font-bold rounded-xl flex items-center gap-1">
              <Download className="w-3.5 h-3.5" /> Export Excel/CSV
            </button>
            <button onClick={() => window.print()} className="px-3.5 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded-xl flex items-center gap-1">
              <Printer className="w-3.5 h-3.5" /> Print Report
            </button>
          </div>
        </div>

        {reportType === 'ROOM_CAPACITY' ? (
          <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Room</th>
                  <th className="px-4 py-3">Tables</th>
                  <th className="px-4 py-3">Active Seats</th>
                  <th className="px-4 py-3">Occupied</th>
                  <th className="px-4 py-3">Available</th>
                  <th className="px-4 py-3">Reserved</th>
                  <th className="px-4 py-3">Disabled</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {store.rooms.map((r) => {
                  const cap = computeRoomPhysicalCapacity(r, planAllocs);
                  return (
                    <tr key={r.id}>
                      <td className="px-4 py-3 font-bold text-slate-900">{cap.roomNumber} — {cap.roomName}</td>
                      <td className="px-4 py-3">{cap.activeTables}/{cap.totalTables}</td>
                      <td className="px-4 py-3 font-black text-indigo-700">{cap.activeSeats}</td>
                      <td className="px-4 py-3 font-bold text-emerald-700">{cap.occupiedSeats}</td>
                      <td className="px-4 py-3">{cap.availableSeats}</td>
                      <td className="px-4 py-3">{cap.reservedSeats}</td>
                      <td className="px-4 py-3 text-rose-600">{cap.disabledSeats}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : reportType === 'UNALLOCATED' ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 text-xs">
            {unallocatedCands.length === 0 ? (
              <div className="text-emerald-700 font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" /> Zero unallocated students! Every eligible candidate holds a verified desk seat.
              </div>
            ) : (
              <ul className="space-y-1.5">
                {unallocatedCands.map((u) => (
                  <li key={u.id} className="px-3 py-2 bg-rose-50 border border-rose-200 rounded-lg font-bold text-rose-800">
                    {u.rollNo} — {u.name} ({u.className} {u.sectionId})
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Room</th>
                  <th className="px-4 py-3">Table</th>
                  <th className="px-4 py-3">Seat</th>
                  <th className="px-4 py-3">Roll No</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Class / Stream</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortAllocationsForPrint(
                  planAllocs,
                  reportType === 'ROLL_WISE'
                    ? 'ROLL_NUMBER_WISE'
                    : reportType === 'SEAT_WISE'
                    ? 'SEAT_WISE'
                    : 'ROOM_PHYSICAL_ORDER',
                  activePlan?.roomLayoutSnapshots || {}
                ).map((a: IStudentPhysicalSeatAllocation) => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-bold">{a.roomNumber}</td>
                    <td className="px-4 py-2.5 font-mono font-bold text-indigo-700">{a.tableDisplayNumber}</td>
                    <td className="px-4 py-2.5 font-mono">{a.seatLabel}</td>
                    <td className="px-4 py-2.5 font-mono font-bold">{a.rollNo}</td>
                    <td className="px-4 py-2.5 font-bold text-slate-900">{a.studentName}</td>
                    <td className="px-4 py-2.5 text-slate-600">{a.className} ({a.sectionId}) • {a.stream}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  // ==========================================
  // 4. 5-GROUP ADMIN SEATING SETTINGS
  // ==========================================
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
          <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <Settings className="w-4 h-4 text-indigo-600" /> Room & Table Defaults
          </div>
          <label className="flex justify-between items-center p-2.5 bg-slate-50 rounded-xl">
            <span className="font-semibold">Prevent Deleting Room in Confirmed Plans</span>
            <input
              type="checkbox"
              checked={store.settings.preventDeleteRoomInConfirmedPlan}
              onChange={(e) => store.updateSettings({ preventDeleteRoomInConfirmedPlan: e.target.checked })}
            />
          </label>
          <label className="flex justify-between items-center p-2.5 bg-slate-50 rounded-xl">
            <span className="font-semibold">Default Table Snap-to-Grid (px)</span>
            <input
              type="number"
              value={store.settings.snapToGridPx}
              onChange={(e) => store.updateSettings({ snapToGridPx: Number(e.target.value) || 10 })}
              className="w-16 px-2 py-1 bg-white border border-slate-200 rounded"
            />
          </label>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
          <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <LayoutTemplate className="w-4 h-4 text-indigo-600" /> Allocation, Portal Privacy & Approvals
          </div>
          <label className="flex justify-between items-center p-2.5 bg-slate-50 rounded-xl">
            <span className="font-semibold">Avoid Same-Section Adjacent Seats by Default</span>
            <input
              type="checkbox"
              checked={store.settings.avoidAdjacentSameSectionDefault}
              onChange={(e) => store.updateSettings({ avoidAdjacentSameSectionDefault: e.target.checked })}
            />
          </label>
          <label className="flex justify-between items-center p-2.5 bg-slate-50 rounded-xl">
            <span className="font-semibold">Require Principal Approval Before Publishing Plan</span>
            <input
              type="checkbox"
              checked={store.settings.requireApprovalBeforePublish}
              onChange={(e) => store.updateSettings({ requireApprovalBeforePublish: e.target.checked })}
            />
          </label>
          <label className="flex justify-between items-center p-2.5 bg-amber-50 border border-amber-200 rounded-xl">
            <span className="font-semibold text-amber-950">Allow Students to View Full Peer Seating List (Off = Own Seat Only)</span>
            <input
              type="checkbox"
              checked={store.settings.allowStudentsViewFullSeatingList}
              onChange={(e) => {
                store.updateSettings({ allowStudentsViewFullSeatingList: e.target.checked });
                onToast(`Student full seating list visibility ${e.target.checked ? 'ENABLED' : 'RESTRICTED TO OWN SEAT ONLY'}.`);
              }}
            />
          </label>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2 text-xs">
        <div className="font-bold text-slate-900">Role Permission Governance Matrix</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 gap-2">
          {Object.entries(store.settings.permissions).map(([permKey, roles]) => (
            <div key={permKey} className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="font-bold text-slate-700 capitalize">{permKey.replace(/([A-Z])/g, ' $1')}</div>
              <div className="text-[11px] font-mono text-indigo-700 mt-1">{roles.join(', ')}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
