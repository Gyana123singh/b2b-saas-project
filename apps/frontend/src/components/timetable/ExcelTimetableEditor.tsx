'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ClipboardCopy,
  ClipboardPaste,
  Columns3,
  Copy,
  Eraser,
  Plus,
  Redo2,
  Replace,
  Rows3,
  Save,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  cellKey,
  formatTimeDisplay,
  type ITimetableCellAssignment,
  type TimetableRowType,
  validateTimetableGridConflicts,
} from '@businessos/shared';
import { useTimetableStore } from '@/store/timetable-store';

const ROW_TYPES: { value: TimetableRowType; label: string }[] = [
  { value: 'TEACHING_PERIOD', label: 'Teaching Period' },
  { value: 'PRACTICAL', label: 'Practical / Lab' },
  { value: 'EXAMINATION', label: 'Examination' },
  { value: 'BREAK', label: 'Short Break' },
  { value: 'LUNCH', label: 'Lunch Break' },
  { value: 'ASSEMBLY', label: 'Morning Assembly' },
  { value: 'LIBRARY', label: 'Library' },
  { value: 'SPORTS', label: 'Sports' },
  { value: 'FREE_PERIOD', label: 'Free Period' },
  { value: 'CUSTOM_ACTIVITY', label: 'Custom Activity' },
];

export default function ExcelTimetableEditor() {
  const {
    timetables,
    activeTimetableId,
    classes,
    subjects,
    teachers,
    rooms,
    mappings,
    generalSettings,
    lastAutoSavedAt,
    undoStack,
    redoStack,
    setActiveTimetable,
    addRow,
    deleteRow,
    renameRow,
    duplicateRow,
    moveRow,
    updateRowConfig,
    addColumn,
    deleteColumn,
    renameColumn,
    duplicateColumn,
    moveColumn,
    resizeColumn,
    updateCell,
    clearCells,
    pasteCell,
    bulkAssignCells,
    copyDayTimetable,
    duplicateTimetableToClass,
    swapCells,
    searchAndReplaceTeacherOrSubject,
    overrideCellConflict,
    undo,
    redo,
    saveDraft,
    addTeacherMapping,
    submitForReview,
    approveTimetable,
    publishTimetable,
    updateGeneralSettings,
  } = useTimetableStore();

  const tt = useMemo(
    () => timetables.find((t) => t.id === activeTimetableId) || timetables[0],
    [timetables, activeTimetableId],
  );

  const [selectedCell, setSelectedCell] = useState<{ rowId: string; colId: string } | null>(() =>
    tt ? { rowId: tt.rows[1]?.id || tt.rows[0]?.id, colId: tt.columns[0]?.id } : null,
  );
  const [multiSelectedKeys, setMultiSelectedKeys] = useState<string[]>([]);
  const [clipboardCell, setClipboardCell] = useState<ITimetableCellAssignment | null>(null);
  const [dragSourceKey, setDragSourceKey] = useState<string | null>(null);
  const timeDisplayFormat = generalSettings.timeFormat;
  const customHourPattern = generalSettings.customHourFormat || '{HH}:{mm} hrs';
  const [showCustomHourPanel, setShowCustomHourPanel] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Context Menu
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; rowId: string; colId: string } | null>(null);

  // Copy Day / Search & Replace / Clone Class helpers
  const [copyFromCol, setCopyFromCol] = useState('');
  const [copyToCol, setCopyToCol] = useState('');
  const [showReplaceBar, setShowReplaceBar] = useState(false);
  const [replaceMode, setReplaceMode] = useState<'TEACHER' | 'SUBJECT'>('TEACHER');
  const [replaceFromId, setReplaceFromId] = useState('');
  const [replaceToId, setReplaceToId] = useState('');
  const [cloneTargetClass, setCloneTargetClass] = useState(classes[1]?.id || 'cls-xii-sci');
  const [cloneTargetSection, setCloneTargetSection] = useState('A');
  const [overrideReason, setOverrideReason] = useState('');
  const [bulkSubjectId, setBulkSubjectId] = useState('');
  const [bulkTeacherId, setBulkTeacherId] = useState('');

  // Quick-add Column modal/input
  const [newColLabel, setNewColLabel] = useState('');

  useEffect(() => {
    if (!tt) return;
    if (!copyFromCol && tt.columns[0]) setCopyFromCol(tt.columns[0].id);
    if (!copyToCol && tt.columns[1]) setCopyToCol(tt.columns[1].id);
  }, [tt, copyFromCol, copyToCol]);

  const conflictReport = useMemo(() => {
    if (!tt) return { conflicts: [], unassignedCount: 0, isPublishReady: true };
    return validateTimetableGridConflicts({
      timetable: tt,
      otherTimetables: timetables,
      teachers,
      mappings,
      requireTeacherSubjectMapping: generalSettings.requireTeacherSubjectMapping,
      allowOverlappingPeriods: generalSettings.allowOverlappingPeriods,
    });
  }, [tt, timetables, teachers, mappings, generalSettings]);

  const conflictsByCellKey = useMemo(() => {
    const map: Record<string, typeof conflictReport.conflicts> = {};
    conflictReport.conflicts.forEach((c) => {
      if (c.cellKey) {
        map[c.cellKey] = [...(map[c.cellKey] || []), c];
      }
    });
    return map;
  }, [conflictReport]);

  if (!tt) {
    return <div className="p-6 text-sm text-ink-muted">No timetables configured yet. Create one from Create Timetable tab.</div>;
  }

  const activeKey = selectedCell ? cellKey(selectedCell.rowId, selectedCell.colId) : '';
  const activeRow = tt.rows.find((r) => r.id === selectedCell?.rowId);
  const activeCol = tt.columns.find((c) => c.id === selectedCell?.colId);
  const activeCell: ITimetableCellAssignment | undefined = activeKey ? tt.cells[activeKey] : undefined;

  // Dynamic subjects valid for this stream + class
  const eligibleSubjects = subjects.filter(
    (sub) =>
      sub.streams.includes(tt.stream) &&
      (sub.eligibleClasses.length === 0 || sub.eligibleClasses.includes(tt.classId)),
  );

  const selectedSubjectId = activeCell?.subjectId || '';
  const eligibleTeachersForSubject = useMemo(() => {
    if (!selectedSubjectId) return [];
    const mappedIds = new Set(
      mappings
        .filter(
          (m) =>
            m.active &&
            m.subjectId === selectedSubjectId &&
            (m.stream === tt.stream || m.stream === 'ALL') &&
            (m.classId === tt.classId || m.classId === 'ALL'),
        )
        .map((m) => m.teacherId),
    );
    return teachers.filter((t) => t.active && mappedIds.has(t.id));
  }, [mappings, selectedSubjectId, teachers, tt.stream, tt.classId]);

  const teacherWeeklyCount = (teacherId: string) => {
    let count = 0;
    timetables
      .filter((x) => x.status === 'PUBLISHED' || x.id === tt.id)
      .forEach((x) => {
        Object.values(x.cells).forEach((c) => {
          if (c.teacherId === teacherId && c.assignmentStatus !== 'CANCELLED') count++;
        });
      });
    return count;
  };

  // Excel-like Keyboard navigation
  const handleCellKeyDown = (e: React.KeyboardEvent, rowIdx: number, colIdx: number) => {
    if (!tt) return;
    if (e.key === 'ArrowDown' && rowIdx < tt.rows.length - 1) {
      e.preventDefault();
      setSelectedCell({ rowId: tt.rows[rowIdx + 1].id, colId: tt.columns[colIdx].id });
    } else if (e.key === 'ArrowUp' && rowIdx > 0) {
      e.preventDefault();
      setSelectedCell({ rowId: tt.rows[rowIdx - 1].id, colId: tt.columns[colIdx].id });
    } else if ((e.key === 'ArrowRight' || e.key === 'Tab') && colIdx < tt.columns.length - 1) {
      e.preventDefault();
      setSelectedCell({ rowId: tt.rows[rowIdx].id, colId: tt.columns[colIdx + 1].id });
    } else if (e.key === 'ArrowLeft' && colIdx > 0) {
      e.preventDefault();
      setSelectedCell({ rowId: tt.rows[rowIdx].id, colId: tt.columns[colIdx - 1].id });
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
      const k = cellKey(tt.rows[rowIdx].id, tt.columns[colIdx].id);
      if (tt.cells[k]) {
        setClipboardCell(tt.cells[k]);
        setBanner({ type: 'ok', text: `Copied ${tt.cells[k].subjectName || 'cell'} to clipboard.` });
      }
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
      if (clipboardCell) {
        pasteCell(tt.id, tt.rows[rowIdx].id, tt.columns[colIdx].id, clipboardCell);
        setBanner({ type: 'ok', text: 'Pasted cell into selected slot.' });
      }
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      clearCells(tt.id, [cellKey(tt.rows[rowIdx].id, tt.columns[colIdx].id)]);
    }
  };

  const handleSelectCell = (e: React.MouseEvent, rowId: string, colId: string) => {
    setCtxMenu(null);
    const k = cellKey(rowId, colId);
    if (e.ctrlKey || e.metaKey || e.shiftKey) {
      setMultiSelectedKeys((prev) => (prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k]));
    } else {
      setMultiSelectedKeys([k]);
    }
    setSelectedCell({ rowId, colId });
  };

  return (
    <div className="space-y-4" onClick={() => ctxMenu && setCtxMenu(null)}>
      {/* Top Spreadsheet Toolbar */}
      <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Active Timetable"
              value={tt.id}
              onChange={(e) => setActiveTimetable(e.target.value)}
              className="px-3 py-1.5 text-xs font-bold rounded-xl border border-line bg-surface-subtle text-ink-primary"
            >
              {timetables.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({item.status})
                </option>
              ))}
            </select>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
              v{tt.version} • {tt.stream} • Lock#{tt.versionLock}
            </span>
            <span className="text-[11px] text-emerald-700 font-semibold">{lastAutoSavedAt}</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={undo}
              disabled={undoStack.length === 0}
              className="px-2.5 py-1.5 rounded-lg border border-line bg-surface-subtle text-xs font-semibold disabled:opacity-40 inline-flex items-center gap-1"
              title="Undo"
            >
              <Undo2 className="w-3.5 h-3.5" /> Undo
            </button>
            <button
              onClick={redo}
              disabled={redoStack.length === 0}
              className="px-2.5 py-1.5 rounded-lg border border-line bg-surface-subtle text-xs font-semibold disabled:opacity-40 inline-flex items-center gap-1"
              title="Redo"
            >
              <Redo2 className="w-3.5 h-3.5" /> Redo
            </button>
            <div className="inline-flex items-center rounded-lg border border-line bg-surface-subtle overflow-hidden">
              <select
                aria-label="Hour Display Mode"
                value={timeDisplayFormat}
                onChange={(e) => {
                  const fmt = e.target.value as '12H' | '24H' | 'CUSTOM';
                  updateGeneralSettings({ timeFormat: fmt });
                  if (fmt === 'CUSTOM') setShowCustomHourPanel(true);
                }}
                className="px-2.5 py-1.5 bg-transparent text-xs font-bold text-ink-primary outline-none cursor-pointer"
              >
                <option value="12H">12H</option>
                <option value="24H">24H</option>
                <option value="CUSTOM">Custom Hour</option>
              </select>
              <button
                onClick={() => setShowCustomHourPanel((v) => !v)}
                className="px-2 py-1.5 border-l border-line text-[11px] font-bold text-primary hover:bg-surface-card"
                title="Configure Custom Hour Format & Period Hours"
              >
                Edit
              </button>
            </div>
            <button
              onClick={() => {
                const res = saveDraft(tt.id);
                setBanner(res.ok ? { type: 'ok', text: 'Timetable draft saved cleanly.' } : { type: 'err', text: res.error || 'Error saving' });
              }}
              className="px-3 py-1.5 rounded-lg border border-line bg-surface-card hover:bg-surface-subtle text-xs font-bold inline-flex items-center gap-1"
            >
              <Save className="w-3.5 h-3.5 text-primary" /> Save Draft
            </button>
            {tt.status === 'DRAFT' && (
              <button
                onClick={() => {
                  submitForReview(tt.id);
                  setBanner({ type: 'ok', text: 'Submitted to Principal for Review.' });
                }}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold"
              >
                Submit Review
              </button>
            )}
            {(tt.status === 'UNDER_REVIEW' || tt.status === 'DRAFT') && (
              <button
                onClick={() => {
                  approveTimetable(tt.id);
                  setBanner({ type: 'ok', text: 'Approved by Principal.' });
                }}
                className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-bold"
              >
                Approve
              </button>
            )}
            <button
              onClick={() => {
                const res = publishTimetable(tt.id, 'Published from Excel Timetable Editor');
                setBanner(
                  res.ok
                    ? { type: 'ok', text: 'Timetable Published! Derived teacher schedules & reminders updated.' }
                    : { type: 'err', text: res.error || 'Cannot publish with unresolved errors.' },
                );
              }}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1"
            >
              <Send className="w-3.5 h-3.5" /> Publish
            </button>
          </div>
        </div>

        {/* Dynamic Structure & Excel Action Bar */}
        <div className="pt-3 border-t border-line flex flex-wrap items-center gap-2 text-xs">
          <button
            onClick={() => addRow(tt.id, { rowType: 'TEACHING_PERIOD' })}
            className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white font-semibold inline-flex items-center gap-1"
          >
            <Rows3 className="w-3.5 h-3.5" /> + Add Period Row
          </button>
          <button
            onClick={() => addRow(tt.id, { rowType: 'BREAK', label: 'Break / Recess' })}
            className="px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 font-semibold"
          >
            + Add Break Row
          </button>

          <div className="inline-flex items-center gap-1 bg-surface-subtle px-2 py-1 rounded-lg border border-line">
            <input
              value={newColLabel}
              onChange={(e) => setNewColLabel(e.target.value)}
              placeholder="New Day / Column"
              className="w-28 bg-transparent text-xs outline-none"
            />
            <button
              onClick={() => {
                const lbl = newColLabel.trim() || `Day ${tt.columns.length + 1}`;
                addColumn(tt.id, lbl);
                setNewColLabel('');
              }}
              className="px-2 py-0.5 rounded bg-primary text-white font-bold inline-flex items-center gap-0.5"
            >
              <Columns3 className="w-3 h-3" /> + Col
            </button>
          </div>

          <div className="inline-flex items-center gap-1 bg-surface-subtle px-2 py-1 rounded-lg border border-line">
            <span className="text-[11px] font-semibold text-ink-muted">Copy Day:</span>
            <select value={copyFromCol} onChange={(e) => setCopyFromCol(e.target.value)} className="bg-transparent text-xs font-bold">
              {tt.columns.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
            <span>→</span>
            <select value={copyToCol} onChange={(e) => setCopyToCol(e.target.value)} className="bg-transparent text-xs font-bold">
              {tt.columns.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
            <button
              onClick={() => {
                if (copyFromCol && copyToCol && copyFromCol !== copyToCol) {
                  copyDayTimetable(tt.id, copyFromCol, copyToCol);
                  setBanner({ type: 'ok', text: `Copied ${copyFromCol} schedule to ${copyToCol}.` });
                }
              }}
              className="px-2 py-0.5 rounded bg-slate-900 text-white font-bold"
            >
              Duplicate
            </button>
          </div>

          <div className="inline-flex items-center gap-1 bg-surface-subtle px-2 py-1 rounded-lg border border-line">
            <span className="text-[11px] font-semibold text-ink-muted">Clone to:</span>
            <select value={cloneTargetClass} onChange={(e) => setCloneTargetClass(e.target.value)} className="bg-transparent text-xs font-bold">
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <input
              value={cloneTargetSection}
              onChange={(e) => setCloneTargetSection(e.target.value)}
              className="w-8 bg-white px-1 rounded border border-line text-center font-bold"
              title="Target Section"
            />
            <button
              onClick={() => {
                const newId = duplicateTimetableToClass(tt.id, cloneTargetClass, cloneTargetSection || 'B');
                if (newId) setBanner({ type: 'ok', text: `Duplicated grid to ${cloneTargetClass} (${cloneTargetSection}) draft.` });
              }}
              className="px-2 py-0.5 rounded bg-indigo-600 text-white font-bold"
            >
              Clone Class
            </button>
          </div>

          <button
            onClick={() => setShowReplaceBar((v) => !v)}
            className="px-2.5 py-1.5 rounded-lg border border-line bg-surface-subtle font-semibold inline-flex items-center gap-1 ml-auto"
          >
            <Replace className="w-3.5 h-3.5" /> Find & Replace
          </button>
        </div>

        {/* Search & Replace Bar */}
        {showReplaceBar && (
          <div className="p-3 rounded-xl bg-surface-subtle border border-line flex flex-wrap items-center gap-2 text-xs">
            <select value={replaceMode} onChange={(e) => setReplaceMode(e.target.value as 'TEACHER' | 'SUBJECT')} className="px-2 py-1 rounded border border-line bg-white font-bold">
              <option value="TEACHER">Replace Teacher</option>
              <option value="SUBJECT">Replace Subject</option>
            </select>
            <select value={replaceFromId} onChange={(e) => setReplaceFromId(e.target.value)} className="px-2 py-1 rounded border border-line bg-white">
              <option value="">From...</option>
              {(replaceMode === 'TEACHER' ? teachers : subjects).map((x) => (
                <option key={x.id} value={x.id}>{x.name}</option>
              ))}
            </select>
            <span>→</span>
            <select value={replaceToId} onChange={(e) => setReplaceToId(e.target.value)} className="px-2 py-1 rounded border border-line bg-white">
              <option value="">To...</option>
              {(replaceMode === 'TEACHER' ? teachers : subjects).map((x) => (
                <option key={x.id} value={x.id}>{x.name}</option>
              ))}
            </select>
            <button
              onClick={() => {
                if (!replaceFromId || !replaceToId) return;
                const replaced = searchAndReplaceTeacherOrSubject(tt.id, replaceMode, replaceFromId, replaceToId);
                setBanner({ type: 'ok', text: `Replaced ${replaced} cell assignment(s).` });
              }}
              className="px-3 py-1 rounded-lg bg-slate-900 text-white font-bold"
            >
              Replace All
            </button>
          </div>
        )}

        {/* Multi-cell Bulk Assign Bar */}
        {multiSelectedKeys.length > 1 && (
          <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-indigo-900">{multiSelectedKeys.length} cells selected (Ctrl/Shift-Click)</span>
            <select value={bulkSubjectId} onChange={(e) => setBulkSubjectId(e.target.value)} className="px-2 py-1 rounded border border-indigo-300 bg-white">
              <option value="">Bulk Subject...</option>
              {eligibleSubjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <select value={bulkTeacherId} onChange={(e) => setBulkTeacherId(e.target.value)} className="px-2 py-1 rounded border border-indigo-300 bg-white">
              <option value="">Bulk Teacher...</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
            <button
              onClick={() => {
                const sub = subjects.find((x) => x.id === bulkSubjectId);
                const tch = teachers.find((x) => x.id === bulkTeacherId);
                bulkAssignCells(tt.id, multiSelectedKeys, {
                  subjectId: sub?.id,
                  subjectName: sub?.name,
                  teacherId: tch?.id,
                  teacherName: tch?.name,
                });
                setBanner({ type: 'ok', text: `Bulk updated ${multiSelectedKeys.length} cells.` });
              }}
              className="px-3 py-1 rounded-lg bg-indigo-600 text-white font-bold"
            >
              Apply Bulk
            </button>
            <button
              onClick={() => {
                clearCells(tt.id, multiSelectedKeys);
                setMultiSelectedKeys([]);
              }}
              className="px-3 py-1 rounded-lg bg-red-50 text-red-700 border border-red-200 font-bold"
            >
              Clear Selected
            </button>
          </div>
        )}

        {banner && (
          <div className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between ${
            banner.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'
          }`}>
            <span>{banner.text}</span>
            <button onClick={() => setBanner(null)} className="underline ml-2">Dismiss</button>
          </div>
        )}

        {/* Live Conflict Strip */}
        {showCustomHourPanel && (
          <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-extrabold text-indigo-950">
                Custom Hour Format & Per-Period Duration Controls
              </div>
              <button onClick={() => setShowCustomHourPanel(false)} className="text-indigo-700 underline font-semibold">Done</button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <div>
                <label className="text-[11px] font-bold text-indigo-900 block mb-1">Hour Mode</label>
                <div className="flex gap-1">
                  {(['12H', '24H', 'CUSTOM'] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => updateGeneralSettings({ timeFormat: m })}
                      className={`px-2.5 py-1 rounded-lg font-bold border ${
                        timeDisplayFormat === m ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-ink-primary border-line'
                      }`}
                    >
                      {m === 'CUSTOM' ? 'Custom Hour' : m}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-[11px] font-bold text-indigo-900 block mb-1">
                  Custom Hour Pattern (Preview: {formatTimeDisplay('09:00', 'CUSTOM', customHourPattern)})
                </label>
                <input
                  value={customHourPattern}
                  onChange={(e) => updateGeneralSettings({ timeFormat: 'CUSTOM', customHourFormat: e.target.value })}
                  placeholder="e.g. {HH}:{mm} hrs or Hr {h}:{mm} {AM}"
                  className="w-full px-2.5 py-1 rounded-lg border border-indigo-300 bg-white font-mono"
                />
              </div>
              {activeRow && (
                <div>
                  <label className="text-[11px] font-bold text-indigo-900 block mb-1">
                    Custom Hour Label ({activeRow.label})
                  </label>
                  <input
                    value={activeRow.customHourLabel || ''}
                    onChange={(e) => updateRowConfig(tt.id, activeRow.id, { customHourLabel: e.target.value })}
                    placeholder="e.g. Morning Double Hr"
                    className="w-full px-2.5 py-1 rounded-lg border border-indigo-300 bg-white"
                  />
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="font-bold text-indigo-900">Presets:</span>
              {['{HH}:{mm} hrs', '{HH}h{mm}', 'Hr {h}:{mm} {AM}', '{H} Hr {mm}m'].map((pat) => (
                <button
                  key={pat}
                  onClick={() => updateGeneralSettings({ timeFormat: 'CUSTOM', customHourFormat: pat })}
                  className="px-2 py-0.5 rounded bg-white border border-indigo-200 font-mono text-indigo-800 hover:bg-indigo-100"
                >
                  {pat}
                </button>
              ))}
            </div>
          </div>
        )}

        {conflictReport.conflicts.length > 0 && (
          <div className="px-3.5 py-2.5 rounded-xl bg-red-50/80 border border-red-200 text-xs text-red-900 flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 font-bold">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              {conflictReport.conflicts.length} Validation Issue(s) ({conflictReport.conflicts.filter((c) => c.severity === 'ERROR' && !c.overridden).length} Blocking Errors)
            </div>
            <span className="text-[11px] text-red-700">Click highlighted red/amber cells to inspect or override.</span>
          </div>
        )}
      </div>

      {/* Main Excel Grid + Right Side Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* SPREADSHEET AREA */}
        <div className="xl:col-span-8 bg-surface-card border border-line rounded-2xl shadow-card overflow-hidden relative">
          <div className="overflow-x-auto max-h-[650px]">
            <table className="border-collapse text-xs w-full">
              <thead className="sticky top-0 z-20 bg-surface-subtle border-b border-line">
                <tr>
                  <th className="sticky left-0 z-30 bg-surface-subtle border-r border-line p-2.5 text-left min-w-[205px]">
                    <div className="font-extrabold text-ink-primary uppercase tracking-wider text-[11px]">Period / Custom Timing</div>
                    <div className="text-[10px] text-ink-muted">Arrow keys • Drag swap • Right-click menu</div>
                  </th>
                  {tt.columns.map((col, colIdx) => (
                    <th
                      key={col.id}
                      style={{ minWidth: `${col.widthPx || 180}px` }}
                      className="border-r border-line p-2 text-left align-top group"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <input
                          value={col.label}
                          onChange={(e) => renameColumn(tt.id, col.id, e.target.value)}
                          className="font-extrabold text-ink-primary bg-transparent outline-none w-full text-xs focus:bg-white focus:px-1 rounded"
                        />
                        <div className="flex items-center gap-0.5 opacity-70 group-hover:opacity-100 shrink-0">
                          <button onClick={() => moveColumn(tt.id, col.id, 'LEFT')} disabled={colIdx === 0} title="Move Left" className="p-0.5 hover:bg-line/50 rounded disabled:opacity-30">
                            <ArrowLeft className="w-3 h-3" />
                          </button>
                          <button onClick={() => moveColumn(tt.id, col.id, 'RIGHT')} disabled={colIdx === tt.columns.length - 1} title="Move Right" className="p-0.5 hover:bg-line/50 rounded disabled:opacity-30">
                            <ArrowRight className="w-3 h-3" />
                          </button>
                          <button onClick={() => resizeColumn(tt.id, col.id, (col.widthPx || 185) + 30)} title="Widen Column" className="px-1 text-[10px] font-bold hover:bg-line/50 rounded">+</button>
                          <button onClick={() => duplicateColumn(tt.id, col.id)} title="Duplicate Column" className="p-0.5 hover:bg-line/50 rounded">
                            <Copy className="w-3 h-3" />
                          </button>
                          <button onClick={() => deleteColumn(tt.id, col.id)} title="Delete Column" className="p-0.5 text-red-600 hover:bg-red-50 rounded">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <div className="text-[10px] text-ink-muted mt-0.5">{col.columnType.replace(/_/g, ' ')}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {tt.rows.map((row, rowIdx) => {
                  const isSpecialRow = row.rowType === 'BREAK' || row.rowType === 'LUNCH' || row.rowType === 'ASSEMBLY';
                  return (
                    <tr
                      key={row.id}
                      style={{ height: row.heightPx ? `${row.heightPx}px` : undefined }}
                      className={isSpecialRow ? 'bg-amber-50/40' : 'hover:bg-surface-subtle/30'}
                    >
                      {/* Sticky Row Header */}
                      <td className="sticky left-0 z-10 bg-surface-card border-r border-line p-2.5 align-top group">
                        <div className="flex items-center justify-between gap-1">
                          <input
                            value={row.label}
                            onChange={(e) => renameRow(tt.id, row.id, e.target.value)}
                            className="font-bold text-ink-primary bg-transparent outline-none w-full text-xs focus:bg-surface-subtle focus:px-1 rounded"
                          />
                          <div className="flex items-center gap-0.5 opacity-70 group-hover:opacity-100 shrink-0">
                            <button onClick={() => moveRow(tt.id, row.id, 'UP')} disabled={rowIdx === 0} title="Move Up" className="p-0.5 hover:bg-line/50 rounded disabled:opacity-30">
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button onClick={() => moveRow(tt.id, row.id, 'DOWN')} disabled={rowIdx === tt.rows.length - 1} title="Move Down" className="p-0.5 hover:bg-line/50 rounded disabled:opacity-30">
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button onClick={() => duplicateRow(tt.id, row.id)} title="Duplicate Row" className="p-0.5 hover:bg-line/50 rounded">
                              <Copy className="w-3 h-3" />
                            </button>
                            <button onClick={() => deleteRow(tt.id, row.id)} title="Delete Row" className="p-0.5 text-red-600 hover:bg-red-50 rounded">
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                        <div className="text-[11px] font-mono text-ink-secondary mt-0.5">
                          {row.customHourLabel
                            ? row.customHourLabel
                            : `${formatTimeDisplay(row.startTime, timeDisplayFormat, customHourPattern)} – ${formatTimeDisplay(row.endTime, timeDisplayFormat, customHourPattern)}`}
                        </div>
                        <select
                          value={row.rowType}
                          onChange={(e) => updateRowConfig(tt.id, row.id, { rowType: e.target.value as TimetableRowType })}
                          className="mt-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-surface-subtle border border-line text-ink-muted"
                        >
                          {ROW_TYPES.map((rt) => (
                            <option key={rt.value} value={rt.value}>{rt.label}</option>
                          ))}
                        </select>
                      </td>

                      {/* Grid Cells */}
                      {tt.columns.map((col, colIdx) => {
                        const k = cellKey(row.id, col.id);
                        const cell = tt.cells[k];
                        const isSelected = selectedCell?.rowId === row.id && selectedCell?.colId === col.id;
                        const isMulti = multiSelectedKeys.includes(k);
                        const cellConflicts = conflictsByCellKey[k] || [];
                        const hasBlocking = cellConflicts.some((c) => c.severity === 'ERROR' && !c.overridden);
                        const hasWarn = cellConflicts.some((c) => c.severity === 'WARNING');
                        const cellType = cell?.periodType || row.rowType;
                        const isBreakCell = cellType === 'BREAK' || cellType === 'LUNCH' || cellType === 'ASSEMBLY';

                        return (
                          <td
                            key={col.id}
                            tabIndex={0}
                            draggable={!isBreakCell}
                            onDragStart={() => setDragSourceKey(k)}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => {
                              if (dragSourceKey && dragSourceKey !== k) {
                                swapCells(tt.id, dragSourceKey, k);
                                setDragSourceKey(null);
                                setBanner({ type: 'ok', text: 'Swapped cell schedule via drag-and-drop.' });
                              }
                            }}
                            onClick={(e) => handleSelectCell(e, row.id, col.id)}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              setSelectedCell({ rowId: row.id, colId: col.id });
                              setCtxMenu({ x: e.clientX, y: e.clientY, rowId: row.id, colId: col.id });
                            }}
                            onKeyDown={(e) => handleCellKeyDown(e, rowIdx, colIdx)}
                            className={`border-r border-line p-2 align-top cursor-pointer outline-none transition-all ${
                              isSelected
                                ? 'ring-2 ring-inset ring-primary bg-primary-soft/20'
                                : isMulti
                                ? 'bg-indigo-50/70 ring-1 ring-inset ring-indigo-300'
                                : hasBlocking
                                ? 'bg-red-50/80 ring-1 ring-inset ring-red-400'
                                : hasWarn
                                ? 'bg-amber-50/60'
                                : ''
                            }`}
                          >
                            {isBreakCell && !cell?.subjectId ? (
                              <div className="h-full min-h-[58px] rounded-xl border border-dashed border-amber-300 bg-amber-50/70 p-2 flex flex-col justify-center">
                                <div className="font-bold text-amber-900 text-[11px]">{cell?.customLabel || row.label}</div>
                                <div className="text-[10px] text-amber-700">Non-teaching / Free</div>
                              </div>
                            ) : cell?.subjectId ? (
                              <div className="rounded-xl border border-line bg-surface-card p-2 space-y-1 shadow-2xs">
                                <div className="flex items-start justify-between gap-1">
                                  <span className="font-bold text-ink-primary leading-tight">{cell.subjectName}</span>
                                  {cell.assignmentStatus === 'CONFLICT_OVERRIDDEN' && (
                                    <span className="text-[9px] font-bold px-1 rounded bg-purple-100 text-purple-800">OVR</span>
                                  )}
                                  {hasBlocking && <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0" />}
                                </div>
                                <div className="text-[11px] font-semibold text-primary truncate">
                                  {cell.teacherName || 'Unassigned Teacher'}
                                </div>
                                <div className="flex items-center justify-between text-[10px] text-ink-muted">
                                  <span>{cell.roomName || 'Room TBD'}</span>
                                  <span className="font-mono">
                                    {formatTimeDisplay(cell.startTime, timeDisplayFormat, customHourPattern)}-{formatTimeDisplay(cell.endTime, timeDisplayFormat, customHourPattern)}
                                  </span>
                                </div>
                              </div>
                            ) : (
                              <div className="h-full min-h-[58px] rounded-xl border border-dashed border-line/80 p-2 flex flex-col justify-center items-center text-center text-ink-muted hover:border-primary/50">
                                <Plus className="w-3.5 h-3.5 opacity-60" />
                                <span className="text-[10px] mt-0.5">{cell?.customLabel || 'Assign'}</span>
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* SIDE INSPECTOR PANEL */}
        <div className="xl:col-span-4 bg-surface-card border border-line rounded-2xl p-4 shadow-card space-y-4 sticky top-4">
          {selectedCell && activeRow && activeCol ? (
            <>
              <div className="flex items-center justify-between border-b border-line pb-3">
                <div>
                  <h3 className="text-sm font-extrabold text-ink-primary">{activeCol.label} • {activeRow.label}</h3>
                  <p className="text-[11px] text-ink-muted">
                    {tt.className} Section {tt.sectionId} • {tt.stream}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      if (activeCell) {
                        setClipboardCell(activeCell);
                        setBanner({ type: 'ok', text: 'Copied cell.' });
                      }
                    }}
                    className="p-1.5 rounded-lg border border-line bg-surface-subtle hover:bg-surface-card"
                    title="Copy Cell"
                  >
                    <ClipboardCopy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => clipboardCell && pasteCell(tt.id, activeRow.id, activeCol.id, clipboardCell)}
                    disabled={!clipboardCell}
                    className="p-1.5 rounded-lg border border-line bg-surface-subtle hover:bg-surface-card disabled:opacity-40"
                    title="Paste Cell"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => clearCells(tt.id, [activeKey])}
                    className="p-1.5 rounded-lg border border-red-200 bg-red-50 text-red-700"
                    title="Clear Cell"
                  >
                    <Eraser className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Custom Start & End Time per cell/row */}
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div>
                  <label className="text-[11px] font-bold text-ink-muted block mb-1">Start Hour</label>
                  <input
                    type="time"
                    value={activeCell?.startTime || activeRow.startTime}
                    onChange={(e) => {
                      updateCell(tt.id, activeRow.id, activeCol.id, { startTime: e.target.value });
                      updateRowConfig(tt.id, activeRow.id, { startTime: e.target.value });
                    }}
                    className="w-full px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-ink-muted block mb-1">End Hour</label>
                  <input
                    type="time"
                    value={activeCell?.endTime || activeRow.endTime}
                    onChange={(e) => {
                      updateCell(tt.id, activeRow.id, activeCol.id, { endTime: e.target.value });
                      updateRowConfig(tt.id, activeRow.id, { endTime: e.target.value });
                    }}
                    className="w-full px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono font-bold"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1 text-[10px]">
                <span className="font-bold text-ink-muted">Custom Duration:</span>
                {[30, 40, 45, 50, 60, 90].map((mins) => (
                  <button
                    key={mins}
                    onClick={() => {
                      const st = activeCell?.startTime || activeRow.startTime;
                      const [h, m] = st.split(':').map(Number);
                      const total = Math.min(23 * 60 + 55, (h || 9) * 60 + (m || 0) + mins);
                      const endStr = `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
                      updateCell(tt.id, activeRow.id, activeCol.id, { endTime: endStr });
                      updateRowConfig(tt.id, activeRow.id, { endTime: endStr });
                    }}
                    className="px-2 py-0.5 rounded bg-surface-subtle border border-line font-bold hover:border-primary"
                  >
                    {mins}m
                  </button>
                ))}
              </div>

              <div>
                <label className="text-[11px] font-bold text-ink-muted block mb-1">Period / Cell Type</label>
                <select
                  value={activeCell?.periodType || activeRow.rowType}
                  onChange={(e) => updateCell(tt.id, activeRow.id, activeCol.id, { periodType: e.target.value as TimetableRowType })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-line bg-surface-subtle font-semibold"
                >
                  {ROW_TYPES.map((rt) => (
                    <option key={rt.value} value={rt.value}>{rt.label}</option>
                  ))}
                </select>
              </div>

              {/* Subject Dropdown filtered by Stream & Class */}
              <div>
                <label className="text-[11px] font-bold text-ink-muted block mb-1">
                  Subject ({tt.stream} • {tt.className})
                </label>
                <select
                  value={activeCell?.subjectId || ''}
                  onChange={(e) => {
                    const sub = subjects.find((s) => s.id === e.target.value);
                    const autoRoom = rooms.find((r) => r.id === sub?.defaultRoomId);
                    updateCell(tt.id, activeRow.id, activeCol.id, {
                      subjectId: sub?.id,
                      subjectName: sub?.name,
                      teacherId: undefined,
                      teacherName: undefined,
                      roomId: autoRoom?.id || activeCell?.roomId || tt.defaultRoomId,
                      roomName: autoRoom?.name || activeCell?.roomName,
                    });
                  }}
                  className="w-full px-2.5 py-2 text-xs rounded-xl border border-line bg-surface-subtle font-semibold text-ink-primary"
                >
                  <option value="">-- Select Eligible Subject --</option>
                  {eligibleSubjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name} ({sub.code}) {sub.isPractical ? '[Lab]' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Dynamic Teacher Dropdown filtered by Subject-Teacher Mappings */}
              <div>
                <label className="text-[11px] font-bold text-ink-muted block mb-1">
                  Assigned Teacher (Filtered by Subject Mapping)
                </label>
                {selectedSubjectId && eligibleTeachersForSubject.length === 0 ? (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs space-y-2">
                    <div className="font-bold text-amber-900">No active teacher mapped to this subject for {tt.className}.</div>
                    <select
                      onChange={(e) => {
                        const tid = e.target.value;
                        if (!tid) return;
                        addTeacherMapping({
                          teacherId: tid,
                          subjectId: selectedSubjectId,
                          academicYear: tt.academicYear,
                          stream: tt.stream,
                          classId: tt.classId,
                          isPractical: false,
                          maxWeeklyPeriods: 22,
                          active: true,
                        });
                        const tch = teachers.find((x) => x.id === tid);
                        if (tch) updateCell(tt.id, activeRow.id, activeCol.id, { teacherId: tch.id, teacherName: tch.name });
                      }}
                      className="w-full px-2 py-1.5 rounded-lg border border-amber-300 bg-white font-semibold"
                    >
                      <option value="">+ Quick-Map & Assign Eligible Faculty...</option>
                      {teachers.map((t) => (
                        <option key={t.id} value={t.id}>{t.name} ({t.department})</option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <select
                    value={activeCell?.teacherId || ''}
                    disabled={!selectedSubjectId}
                    onChange={(e) => {
                      const tch = teachers.find((t) => t.id === e.target.value);
                      updateCell(tt.id, activeRow.id, activeCol.id, {
                        teacherId: tch?.id,
                        teacherName: tch?.name,
                      });
                    }}
                    className="w-full px-2.5 py-2 text-xs rounded-xl border border-line bg-surface-subtle font-semibold text-ink-primary disabled:opacity-50"
                  >
                    <option value="">{selectedSubjectId ? '-- Select Eligible Faculty --' : 'Select Subject first'}</option>
                    {eligibleTeachersForSubject.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.id}) • {t.department} • Load {teacherWeeklyCount(t.id)}/{t.maxWeeklyPeriods}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Room / Laboratory */}
              <div>
                <label className="text-[11px] font-bold text-ink-muted block mb-1">Classroom / Laboratory</label>
                <select
                  value={activeCell?.roomId || ''}
                  onChange={(e) => {
                    const rm = rooms.find((r) => r.id === e.target.value);
                    updateCell(tt.id, activeRow.id, activeCol.id, { roomId: rm?.id, roomName: rm?.name });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-line bg-surface-subtle font-semibold"
                >
                  <option value="">-- Select Room / Lab --</option>
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>{r.name} ({r.type} • Cap {r.capacity})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-ink-muted block mb-1">Custom Activity Label / Cell Notes</label>
                <input
                  value={activeCell?.customLabel || activeCell?.notes || ''}
                  onChange={(e) => updateCell(tt.id, activeRow.id, activeCol.id, { customLabel: e.target.value, notes: e.target.value })}
                  placeholder="Optional label or special instruction..."
                  className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-line bg-surface-subtle"
                />
              </div>

              {/* Cell Conflicts & Audited Override */}
              {(conflictsByCellKey[activeKey] || []).length > 0 && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 space-y-2 text-xs">
                  <div className="font-bold text-red-900 inline-flex items-center gap-1">
                    <ShieldAlert className="w-4 h-4 text-red-600" /> Cell Validation Alerts
                  </div>
                  {(conflictsByCellKey[activeKey] || []).map((c) => (
                    <div key={c.id} className="text-red-800 bg-white/80 p-2 rounded-lg border border-red-200">
                      <div>{c.message}</div>
                      {c.suggestedTeacherIds && c.suggestedTeacherIds.length > 0 && (
                        <div className="text-[11px] text-emerald-700 font-semibold mt-1">
                          Suggested Free Substitute: {c.suggestedTeacherIds.map((id) => teachers.find((t) => t.id === id)?.name || id).join(', ')}
                        </div>
                      )}
                    </div>
                  ))}
                  <div className="flex gap-1.5 pt-1">
                    <input
                      value={overrideReason}
                      onChange={(e) => setOverrideReason(e.target.value)}
                      placeholder="Mandatory override audit reason..."
                      className="flex-1 px-2 py-1 rounded border border-red-300 bg-white text-[11px]"
                    />
                    <button
                      onClick={() => {
                        if (!overrideReason.trim()) return;
                        overrideCellConflict(tt.id, activeKey, overrideReason.trim());
                        setOverrideReason('');
                        setBanner({ type: 'ok', text: 'Conflict overridden with audit reason logged.' });
                      }}
                      className="px-2.5 py-1 rounded bg-red-700 text-white text-[11px] font-bold"
                    >
                      Override
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="text-xs text-ink-muted py-12 text-center">Click any cell in the Excel grid to edit timing, subject, teacher, and classroom.</div>
          )}
        </div>
      </div>

      {/* Right-Click Context Menu */}
      {ctxMenu && (
        <div
          style={{ top: ctxMenu.y, left: ctxMenu.x }}
          className="fixed z-50 w-52 bg-surface-card border border-line rounded-xl shadow-xl py-1.5 text-xs"
        >
          <button
            onClick={() => {
              const src = tt.cells[cellKey(ctxMenu.rowId, ctxMenu.colId)];
              if (src) setClipboardCell(src);
              setCtxMenu(null);
            }}
            className="w-full px-3 py-1.5 text-left hover:bg-surface-subtle font-semibold"
          >
            Copy Cell
          </button>
          <button
            onClick={() => {
              if (clipboardCell) pasteCell(tt.id, ctxMenu.rowId, ctxMenu.colId, clipboardCell);
              setCtxMenu(null);
            }}
            disabled={!clipboardCell}
            className="w-full px-3 py-1.5 text-left hover:bg-surface-subtle font-semibold disabled:opacity-40"
          >
            Paste Cell
          </button>
          <button
            onClick={() => {
              clearCells(tt.id, [cellKey(ctxMenu.rowId, ctxMenu.colId)]);
              setCtxMenu(null);
            }}
            className="w-full px-3 py-1.5 text-left hover:bg-surface-subtle text-red-600 font-semibold"
          >
            Clear Cell
          </button>
          <div className="my-1 border-t border-line" />
          <button
            onClick={() => {
              const rIdx = tt.rows.findIndex((r) => r.id === ctxMenu.rowId);
              addRow(tt.id, { rowType: 'TEACHING_PERIOD' }, rIdx >= 0 ? rIdx : 0);
              setCtxMenu(null);
            }}
            className="w-full px-3 py-1.5 text-left hover:bg-surface-subtle"
          >
            Insert Row Above
          </button>
          <button
            onClick={() => {
              const rIdx = tt.rows.findIndex((r) => r.id === ctxMenu.rowId);
              addRow(tt.id, { rowType: 'TEACHING_PERIOD' }, rIdx >= 0 ? rIdx + 1 : tt.rows.length);
              setCtxMenu(null);
            }}
            className="w-full px-3 py-1.5 text-left hover:bg-surface-subtle"
          >
            Insert Row Below
          </button>
          <button
            onClick={() => {
              const cIdx = tt.columns.findIndex((c) => c.id === ctxMenu.colId);
              addColumn(tt.id, `Custom ${tt.columns.length + 1}`, cIdx >= 0 ? cIdx + 1 : tt.columns.length);
              setCtxMenu(null);
            }}
            className="w-full px-3 py-1.5 text-left hover:bg-surface-subtle"
          >
            Insert Column After
          </button>
          <div className="my-1 border-t border-line" />
          <button
            onClick={() => {
              deleteRow(tt.id, ctxMenu.rowId);
              setCtxMenu(null);
            }}
            className="w-full px-3 py-1.5 text-left hover:bg-red-50 text-red-600"
          >
            Delete Row
          </button>
          <button
            onClick={() => {
              deleteColumn(tt.id, ctxMenu.colId);
              setCtxMenu(null);
            }}
            className="w-full px-3 py-1.5 text-left hover:bg-red-50 text-red-600"
          >
            Delete Column
          </button>
        </div>
      )}
    </div>
  );
}
