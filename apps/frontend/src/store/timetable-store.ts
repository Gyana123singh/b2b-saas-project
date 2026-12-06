import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createBranchScopedStorage, registerBranchStore } from '@/lib/branch-storage';
import {
  cellKey,
  CreateTimetableConfigSchema,
  generateReminderJobsForDate,
  type IAcademicClassRef,
  type IAcademicRoomRef,
  type IAcademicSubjectRef,
  type IAcademicTeacherRef,
  type IReminderDeliveryLog,
  type IReminderGlobalSettings,
  type IReminderTemplate,
  type ISubstituteAssignment,
  type ITeacherReminderOverride,
  type ITeacherSubjectMapping,
  type ITimetable,
  type ITimetableAuditEntry,
  type ITimetableCellAssignment,
  type ITimetableColumnConfig,
  type ITimetableGeneralSettings,
  type ITimetableRowConfig,
  type ITimetableVersion,
  type ITimetableVisibilitySettings,
  type TimetableRowType,
  type TimetableType,
  validateReminderTemplateVariables,
  validateTimetableGridConflicts,
  type WorkingDaysPreset,
} from '@businessos/shared';
import {
  SEED_AUDIT_ENTRIES,
  SEED_CLASSES,
  SEED_GENERAL_SETTINGS,
  SEED_MAPPINGS,
  SEED_REMINDER_GLOBAL,
  SEED_REMINDER_TEMPLATES,
  SEED_ROOMS,
  SEED_SUBJECTS,
  SEED_SUBSTITUTES,
  SEED_TEACHER_OVERRIDES,
  SEED_TEACHERS,
  SEED_TIMETABLES,
  SEED_VERSIONS,
  SEED_VISIBILITY_SETTINGS,
} from './timetable-seed';

export * from './timetable-seed';

function nowStamp(): string {
  return new Date().toISOString().slice(0, 16).replace('T', ' ');
}

function makeAudit(
  actor: string,
  actorRole: string,
  module: ITimetableAuditEntry['module'],
  action: string,
  targetId: string,
  details: string,
): ITimetableAuditEntry {
  return {
    id: `taud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: nowStamp(),
    actor,
    actorRole,
    module,
    action,
    targetId,
    details,
  };
}

interface GridSnapshot {
  timetableId: string;
  rows: ITimetableRowConfig[];
  columns: ITimetableColumnConfig[];
  cells: Record<string, ITimetableCellAssignment>;
}

interface TimetableStoreState {
  // Academic entity references (derived/canonical)
  classes: IAcademicClassRef[];
  subjects: IAcademicSubjectRef[];
  teachers: IAcademicTeacherRef[];
  rooms: IAcademicRoomRef[];
  mappings: ITeacherSubjectMapping[];

  // Timetables, versions & substitutes
  timetables: ITimetable[];
  versions: ITimetableVersion[];
  substitutes: ISubstituteAssignment[];
  activeTimetableId: string;
  lastAutoSavedAt: string;

  // Undo / Redo history per active editing session
  undoStack: GridSnapshot[];
  redoStack: GridSnapshot[];

  // Settings & Reminders
  generalSettings: ITimetableGeneralSettings;
  visibilitySettings: ITimetableVisibilitySettings;
  reminderGlobal: IReminderGlobalSettings;
  teacherReminderOverrides: Record<string, ITeacherReminderOverride>;
  templates: IReminderTemplate[];
  deliveryLogs: IReminderDeliveryLog[];
  auditLogs: ITimetableAuditEntry[];

  // Simulated current viewer for role-based previews
  activeActorName: string;
  activeActorRole: 'ADMIN' | 'PRINCIPAL' | 'COORDINATOR' | 'TEACHER' | 'STUDENT';
  activeTeacherId: string;

  // Creation & selection
  setActiveTimetable: (id: string) => void;
  addSubject: (subject: Omit<IAcademicSubjectRef, 'id'> & { id?: string }) => IAcademicSubjectRef;
  setActiveActor: (role: TimetableStoreState['activeActorRole'], teacherId?: string, name?: string) => void;
  createTimetable: (input: {
    name: string;
    academicYear: string;
    admissionSession: string;
    stream: string;
    classId: string;
    sectionId: string;
    semester?: string;
    timetableType: TimetableType;
    workingDaysPreset: WorkingDaysPreset;
    customDays?: string[];
    effectiveStartDate: string;
    effectiveEndDate: string;
    defaultPeriodDurationMin: number;
    defaultRoomId?: string;
  }) => { ok: boolean; id?: string; error?: string };

  // Dynamic Spreadsheet Rows & Columns
  addRow: (timetableId: string, config?: Partial<ITimetableRowConfig>, insertIndex?: number) => void;
  deleteRow: (timetableId: string, rowId: string) => void;
  renameRow: (timetableId: string, rowId: string, label: string) => void;
  duplicateRow: (timetableId: string, rowId: string) => void;
  moveRow: (timetableId: string, rowId: string, direction: 'UP' | 'DOWN') => void;
  updateRowConfig: (timetableId: string, rowId: string, patch: Partial<ITimetableRowConfig>) => void;

  addColumn: (timetableId: string, label: string, insertIndex?: number, columnType?: ITimetableColumnConfig['columnType']) => void;
  deleteColumn: (timetableId: string, columnId: string) => void;
  renameColumn: (timetableId: string, columnId: string, label: string) => void;
  duplicateColumn: (timetableId: string, columnId: string) => void;
  moveColumn: (timetableId: string, columnId: string, direction: 'LEFT' | 'RIGHT') => void;
  resizeColumn: (timetableId: string, columnId: string, widthPx: number) => void;

  // Cell Operations & Excel Interactions
  updateCell: (timetableId: string, rowId: string, columnId: string, patch: Partial<ITimetableCellAssignment>) => void;
  clearCells: (timetableId: string, keys: string[]) => void;
  pasteCell: (timetableId: string, targetRowId: string, targetColId: string, sourceCell: ITimetableCellAssignment) => void;
  bulkAssignCells: (timetableId: string, keys: string[], patch: Partial<ITimetableCellAssignment>) => void;
  copyDayTimetable: (timetableId: string, sourceColId: string, targetColId: string) => void;
  duplicateTimetableToClass: (sourceTimetableId: string, targetClassId: string, targetSectionId: string) => string | null;
  swapCells: (timetableId: string, sourceKey: string, targetKey: string) => void;
  searchAndReplaceTeacherOrSubject: (timetableId: string, mode: 'TEACHER' | 'SUBJECT', fromId: string, toId: string) => number;
  overrideCellConflict: (timetableId: string, cellKeyStr: string, reason: string) => void;
  undo: () => void;
  redo: () => void;
  saveDraft: (timetableId: string, expectedVersionLock?: number) => { ok: boolean; error?: string };

  // Mappings & Substitutes
  addTeacherMapping: (m: Omit<ITeacherSubjectMapping, 'id'>) => void;
  toggleTeacherMapping: (id: string) => void;
  assignSubstitute: (input: Omit<ISubstituteAssignment, 'id' | 'status' | 'assignedBy' | 'createdAt'>) => void;
  cancelSubstitute: (id: string) => void;

  // Workflow & Version Control
  submitForReview: (timetableId: string) => void;
  approveTimetable: (timetableId: string) => void;
  publishTimetable: (timetableId: string, changeSummary?: string, allowOverride?: boolean) => { ok: boolean; error?: string };
  restoreVersion: (timetableId: string, versionNumber: number) => { ok: boolean; error?: string };

  // Settings, Visibility, Templates & Reminders
  updateGeneralSettings: (patch: Partial<ITimetableGeneralSettings>) => void;
  updateVisibilitySettings: (patch: Partial<ITimetableVisibilitySettings>) => void;
  updateReminderGlobal: (patch: Partial<IReminderGlobalSettings>) => void;
  resetReminderDefaults: () => void;
  setTeacherReminderOverride: (teacherId: string, patch: Partial<ITeacherReminderOverride>) => void;
  updateTemplate: (templateId: string, patch: Partial<IReminderTemplate>) => { ok: boolean; error?: string };
  addTemplate: (tpl: Omit<IReminderTemplate, 'id'>) => { ok: boolean; error?: string };
  sendTestReminder: (templateKey: IReminderTemplate['key'], teacherId: string, channel?: IReminderDeliveryLog['channel']) => void;
  recomputeReminderSchedule: (dateIso?: string, dayKey?: string) => number;
  processDueRemindersNow: () => number;
  retryFailedDelivery: (logId: string) => void;
}

const initialDeliverySeed: IReminderDeliveryLog[] = generateReminderJobsForDate({
  tenantId: 'tenant-rc',
  collegeName: 'Nalanda Residential College',
  dateIso: '2026-11-28',
  dayKey: 'SAT',
  timetables: SEED_TIMETABLES,
  substitutes: SEED_SUBSTITUTES,
  globalSettings: SEED_REMINDER_GLOBAL,
  teacherOverrides: SEED_TEACHER_OVERRIDES,
  templates: SEED_REMINDER_TEMPLATES,
}).map((j, idx) =>
  idx === 0
    ? { ...j, status: 'DELIVERED', processedAtIso: '2026-11-28T08:30:05', providerResponse: 'Delivered to faculty app' }
    : idx === 1
    ? { ...j, status: 'FAILED', processedAtIso: '2026-11-28T08:45:02', failureReason: 'WhatsApp gateway timeout (408)', retryCount: 1 }
    : j,
);

function captureSnapshot(tt: ITimetable): GridSnapshot {
  return {
    timetableId: tt.id,
    rows: structuredClone(tt.rows),
    columns: structuredClone(tt.columns),
    cells: structuredClone(tt.cells),
  };
}

function mutateTimetableWithUndo(
  s: TimetableStoreState,
  timetableId: string,
  updater: (tt: ITimetable) => ITimetable,
): Partial<TimetableStoreState> {
  const tt = s.timetables.find((x) => x.id === timetableId);
  if (!tt) return {};
  const snap = captureSnapshot(tt);
  const nextTt = updater(tt);
  return {
    timetables: s.timetables.map((x) =>
      x.id === timetableId
        ? { ...nextTt, updatedAt: nowStamp(), updatedBy: s.activeActorName }
        : x,
    ),
    undoStack: [snap, ...s.undoStack].slice(0, 30),
    redoStack: [],
    lastAutoSavedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
  };
}

export const useTimetableStore = create<TimetableStoreState>()(
  persist(
    (set, get) => ({
      classes: SEED_CLASSES,
      subjects: SEED_SUBJECTS,
      teachers: SEED_TEACHERS,
      rooms: SEED_ROOMS,
      mappings: SEED_MAPPINGS,
      timetables: SEED_TIMETABLES,
      versions: SEED_VERSIONS,
      substitutes: SEED_SUBSTITUTES,
      activeTimetableId: SEED_TIMETABLES[0].id,
      lastAutoSavedAt: 'Auto-saved',
      undoStack: [],
      redoStack: [],
      generalSettings: SEED_GENERAL_SETTINGS,
      visibilitySettings: SEED_VISIBILITY_SETTINGS,
      reminderGlobal: SEED_REMINDER_GLOBAL,
      teacherReminderOverrides: SEED_TEACHER_OVERRIDES,
      templates: SEED_REMINDER_TEMPLATES,
      deliveryLogs: initialDeliverySeed,
      auditLogs: SEED_AUDIT_ENTRIES,
      activeActorName: 'Dean Academics',
      activeActorRole: 'ADMIN',
      activeTeacherId: 'tch-1',

      setActiveTimetable: (id) => set({ activeTimetableId: id, undoStack: [], redoStack: [] }),

      setActiveActor: (role, teacherId, name) =>
        set((s) => ({
          activeActorRole: role,
          activeTeacherId: teacherId || s.activeTeacherId,
          activeActorName:
            name ||
            (role === 'TEACHER'
              ? s.teachers.find((t) => t.id === (teacherId || s.activeTeacherId))?.name || 'Faculty User'
              : role === 'PRINCIPAL'
              ? 'Dr. Anand Mishra (Principal)'
              : 'Dean Academics'),
        })),

      createTimetable: (input) => {
        const s = get();
        const cls = s.classes.find((c) => c.id === input.classId);
        const payload = { ...input, className: cls?.name || input.classId };
        const parsed = CreateTimetableConfigSchema.safeParse(payload);
        if (!parsed.success) {
          return { ok: false, error: parsed.error.issues[0]?.message || 'Invalid configuration' };
        }

        const presets: Record<string, { id: string; dayKey: string; label: string }[]> = {
          MON_FRI: [
            { id: 'MON', dayKey: 'MON', label: 'Monday' },
            { id: 'TUE', dayKey: 'TUE', label: 'Tuesday' },
            { id: 'WED', dayKey: 'WED', label: 'Wednesday' },
            { id: 'THU', dayKey: 'THU', label: 'Thursday' },
            { id: 'FRI', dayKey: 'FRI', label: 'Friday' },
          ],
          MON_SAT: [
            { id: 'MON', dayKey: 'MON', label: 'Monday' },
            { id: 'TUE', dayKey: 'TUE', label: 'Tuesday' },
            { id: 'WED', dayKey: 'WED', label: 'Wednesday' },
            { id: 'THU', dayKey: 'THU', label: 'Thursday' },
            { id: 'FRI', dayKey: 'FRI', label: 'Friday' },
            { id: 'SAT', dayKey: 'SAT', label: 'Saturday' },
          ],
          MON_SUN: [
            { id: 'MON', dayKey: 'MON', label: 'Monday' },
            { id: 'TUE', dayKey: 'TUE', label: 'Tuesday' },
            { id: 'WED', dayKey: 'WED', label: 'Wednesday' },
            { id: 'THU', dayKey: 'THU', label: 'Thursday' },
            { id: 'FRI', dayKey: 'FRI', label: 'Friday' },
            { id: 'SAT', dayKey: 'SAT', label: 'Saturday' },
            { id: 'SUN', dayKey: 'SUN', label: 'Sunday' },
          ],
        };

        const colsSource =
          input.workingDaysPreset === 'CUSTOM' && input.customDays?.length
            ? input.customDays.map((d) => ({
                id: d.toUpperCase().slice(0, 3),
                dayKey: d.toUpperCase().slice(0, 3),
                label: d,
              }))
            : presets[input.workingDaysPreset] || presets.MON_SAT;

        const columns: ITimetableColumnConfig[] = colsSource.map((d) => ({
          ...d,
          columnType: d.dayKey === 'SAT' || d.dayKey === 'SUN' ? 'WEEKEND' : 'WORKING_DAY',
          widthPx: 185,
        }));

        const dur = input.defaultPeriodDurationMin || 45;
        const addM = (baseMin: number) =>
          `${String(Math.floor(baseMin / 60)).padStart(2, '0')}:${String(baseMin % 60).padStart(2, '0')}`;

        let cur = 9 * 60; // 09:00 AM start
        const rows: ITimetableRowConfig[] = [];
        for (let p = 1; p <= 4; p++) {
          if (p === 3) {
            rows.push({ id: `row-brk-${Date.now()}`, label: 'Short Break', rowType: 'BREAK', startTime: addM(cur), endTime: addM(cur + 15) });
            cur += 15;
          }
          rows.push({
            id: `row-${p}-${Date.now()}`,
            label: input.timetableType === 'PRACTICAL_LAB' ? `Lab Slot ${p}` : `Period ${p}`,
            periodNumber: p,
            rowType: input.timetableType === 'EXAMINATION' ? 'EXAMINATION' : input.timetableType === 'PRACTICAL_LAB' ? 'PRACTICAL' : 'TEACHING_PERIOD',
            startTime: addM(cur),
            endTime: addM(cur + dur),
          });
          cur += dur;
        }

        const newId = `tt-${Date.now()}`;
        const newTt: ITimetable = {
          id: newId,
          tenantId: 'tenant-rc',
          name: input.name,
          academicYear: input.academicYear,
          admissionSession: input.admissionSession,
          stream: input.stream,
          classId: input.classId,
          className: cls?.name || input.classId,
          sectionId: input.sectionId,
          semester: input.semester,
          timetableType: input.timetableType,
          workingDaysPreset: input.workingDaysPreset,
          effectiveStartDate: input.effectiveStartDate,
          effectiveEndDate: input.effectiveEndDate,
          defaultPeriodDurationMin: dur,
          defaultRoomId: input.defaultRoomId || cls?.defaultRoomId,
          status: 'DRAFT',
          version: 1,
          versionLock: 1,
          rows,
          columns,
          cells: {},
          createdBy: s.activeActorName,
          updatedBy: s.activeActorName,
          createdAt: nowStamp(),
          updatedAt: nowStamp(),
        };

        set((st) => ({
          timetables: [newTt, ...st.timetables],
          activeTimetableId: newId,
          auditLogs: [makeAudit(st.activeActorName, st.activeActorRole, 'TIMETABLE', 'CREATED', newId, `Created ${input.name}`), ...st.auditLogs],
        }));

        return { ok: true, id: newId };
      },

      addRow: (timetableId, config, insertIndex) =>
        set((s) =>
          mutateTimetableWithUndo(s, timetableId, (tt) => {
            const last = tt.rows[tt.rows.length - 1];
            const startMin = last ? Math.min(22 * 60, (Number(last.endTime.split(':')[0]) * 60 + Number(last.endTime.split(':')[1]))) : 9 * 60;
            const dur = tt.defaultPeriodDurationMin || 45;
            const toHHMM = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
            const nextNum = tt.rows.filter((r) => r.rowType === 'TEACHING_PERIOD').length + 1;
            const row: ITimetableRowConfig = {
              id: `row-${Date.now()}-${Math.floor(Math.random() * 100)}`,
              label: config?.label || (config?.rowType === 'BREAK' ? 'Short Break' : `Period ${nextNum}`),
              periodNumber: config?.rowType === 'BREAK' || config?.rowType === 'LUNCH' ? undefined : nextNum,
              rowType: config?.rowType || 'TEACHING_PERIOD',
              startTime: config?.startTime || toHHMM(startMin),
              endTime: config?.endTime || toHHMM(startMin + (config?.rowType === 'BREAK' ? 15 : dur)),
              heightPx: config?.heightPx,
            };
            const rows = [...tt.rows];
            if (typeof insertIndex === 'number' && insertIndex >= 0 && insertIndex <= rows.length) {
              rows.splice(insertIndex, 0, row);
            } else {
              rows.push(row);
            }
            return { ...tt, rows };
          }),
        ),

      deleteRow: (timetableId, rowId) =>
        set((s) =>
          mutateTimetableWithUndo(s, timetableId, (tt) => {
            if (tt.rows.length <= 1) return tt;
            const cells = { ...tt.cells };
            Object.keys(cells).forEach((k) => {
              if (k.startsWith(`${rowId}::`)) delete cells[k];
            });
            return { ...tt, rows: tt.rows.filter((r) => r.id !== rowId), cells };
          }),
        ),

      renameRow: (timetableId, rowId, label) =>
        set((s) =>
          mutateTimetableWithUndo(s, timetableId, (tt) => ({
            ...tt,
            rows: tt.rows.map((r) => (r.id === rowId ? { ...r, label } : r)),
          })),
        ),

      duplicateRow: (timetableId, rowId) =>
        set((s) =>
          mutateTimetableWithUndo(s, timetableId, (tt) => {
            const idx = tt.rows.findIndex((r) => r.id === rowId);
            if (idx === -1) return tt;
            const src = tt.rows[idx];
            const copyId = `row-${Date.now()}`;
            const cloned: ITimetableRowConfig = { ...src, id: copyId, label: `${src.label} (Copy)` };
            const rows = [...tt.rows];
            rows.splice(idx + 1, 0, cloned);
            const nextCells = { ...tt.cells };
            tt.columns.forEach((col) => {
              const old = tt.cells[cellKey(rowId, col.id)];
              if (old) nextCells[cellKey(copyId, col.id)] = { ...old, rowId: copyId, periodId: copyId };
            });
            return { ...tt, rows, cells: nextCells };
          }),
        ),

      moveRow: (timetableId, rowId, direction) =>
        set((s) =>
          mutateTimetableWithUndo(s, timetableId, (tt) => {
            const idx = tt.rows.findIndex((r) => r.id === rowId);
            if (idx === -1) return tt;
            const target = direction === 'UP' ? idx - 1 : idx + 1;
            if (target < 0 || target >= tt.rows.length) return tt;
            const rows = [...tt.rows];
            [rows[idx], rows[target]] = [rows[target], rows[idx]];
            return { ...tt, rows };
          }),
        ),

      updateRowConfig: (timetableId, rowId, patch) =>
        set((s) =>
          mutateTimetableWithUndo(s, timetableId, (tt) => {
            const nextCells = { ...tt.cells };
            if (patch.startTime || patch.endTime || patch.rowType) {
              tt.columns.forEach((col) => {
                const k = cellKey(rowId, col.id);
                if (nextCells[k]) {
                  nextCells[k] = {
                    ...nextCells[k],
                    startTime: patch.startTime || nextCells[k].startTime,
                    endTime: patch.endTime || nextCells[k].endTime,
                    periodType: patch.rowType || nextCells[k].periodType,
                  };
                }
              });
            }
            return {
              ...tt,
              rows: tt.rows.map((r) => (r.id === rowId ? { ...r, ...patch } : r)),
              cells: nextCells,
            };
          }),
        ),

      addColumn: (timetableId, label, insertIndex, columnType = 'CUSTOM') =>
        set((s) =>
          mutateTimetableWithUndo(s, timetableId, (tt) => {
            const dayKey = label.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || `DAY${tt.columns.length + 1}`;
            const newCol: ITimetableColumnConfig = {
              id: `${dayKey}-${Date.now().toString().slice(-3)}`,
              dayKey,
              label,
              columnType,
              widthPx: 185,
            };
            const cols = [...tt.columns];
            if (typeof insertIndex === 'number' && insertIndex >= 0 && insertIndex <= cols.length) {
              cols.splice(insertIndex, 0, newCol);
            } else {
              cols.push(newCol);
            }
            return { ...tt, columns: cols };
          }),
        ),

      deleteColumn: (timetableId, columnId) =>
        set((s) =>
          mutateTimetableWithUndo(s, timetableId, (tt) => {
            if (tt.columns.length <= 1) return tt;
            const cells = { ...tt.cells };
            Object.keys(cells).forEach((k) => {
              if (k.endsWith(`::${columnId}`)) delete cells[k];
            });
            return { ...tt, columns: tt.columns.filter((c) => c.id !== columnId), cells };
          }),
        ),

      renameColumn: (timetableId, columnId, label) =>
        set((s) =>
          mutateTimetableWithUndo(s, timetableId, (tt) => ({
            ...tt,
            columns: tt.columns.map((c) => (c.id === columnId ? { ...c, label } : c)),
          })),
        ),

      duplicateColumn: (timetableId, columnId) =>
        set((s) =>
          mutateTimetableWithUndo(s, timetableId, (tt) => {
            const idx = tt.columns.findIndex((c) => c.id === columnId);
            if (idx === -1) return tt;
            const src = tt.columns[idx];
            const copyId = `${src.dayKey}-C${Date.now().toString().slice(-2)}`;
            const cloned: ITimetableColumnConfig = { ...src, id: copyId, dayKey: copyId, label: `${src.label} (Copy)` };
            const cols = [...tt.columns];
            cols.splice(idx + 1, 0, cloned);
            const nextCells = { ...tt.cells };
            tt.rows.forEach((r) => {
              const old = tt.cells[cellKey(r.id, columnId)];
              if (old) nextCells[cellKey(r.id, copyId)] = { ...old, columnId: copyId, day: copyId };
            });
            return { ...tt, columns: cols, cells: nextCells };
          }),
        ),

      moveColumn: (timetableId, columnId, direction) =>
        set((s) =>
          mutateTimetableWithUndo(s, timetableId, (tt) => {
            const idx = tt.columns.findIndex((c) => c.id === columnId);
            if (idx === -1) return tt;
            const target = direction === 'LEFT' ? idx - 1 : idx + 1;
            if (target < 0 || target >= tt.columns.length) return tt;
            const columns = [...tt.columns];
            [columns[idx], columns[target]] = [columns[target], columns[idx]];
            return { ...tt, columns };
          }),
        ),

      resizeColumn: (timetableId, columnId, widthPx) =>
        set((s) => ({
          timetables: s.timetables.map((tt) =>
            tt.id === timetableId
              ? { ...tt, columns: tt.columns.map((c) => (c.id === columnId ? { ...c, widthPx: Math.max(120, Math.min(340, widthPx)) } : c)) }
              : tt,
          ),
        })),

      updateCell: (timetableId, rowId, columnId, patch) =>
        set((s) =>
          mutateTimetableWithUndo(s, timetableId, (tt) => {
            const row = tt.rows.find((r) => r.id === rowId);
            const col = tt.columns.find((c) => c.id === columnId);
            const k = cellKey(rowId, columnId);
            const prev: ITimetableCellAssignment = tt.cells[k] || {
              rowId,
              columnId,
              periodId: rowId,
              day: col?.dayKey || columnId,
              startTime: row?.startTime || '09:00',
              endTime: row?.endTime || '09:45',
              periodType: (row?.rowType || 'TEACHING_PERIOD') as TimetableRowType,
              classId: tt.classId,
              sectionId: tt.sectionId,
              streamId: tt.stream,
              assignmentStatus: 'UNASSIGNED',
            };
            const merged: ITimetableCellAssignment = {
              ...prev,
              ...patch,
              changedSinceLastVersion: tt.status === 'PUBLISHED' ? true : prev.changedSinceLastVersion,
              assignmentStatus: patch.assignmentStatus || (patch.subjectId ?? prev.subjectId ? 'ASSIGNED' : 'UNASSIGNED'),
            };
            return { ...tt, cells: { ...tt.cells, [k]: merged } };
          }),
        ),

      clearCells: (timetableId, keys) =>
        set((s) =>
          mutateTimetableWithUndo(s, timetableId, (tt) => {
            const cells = { ...tt.cells };
            keys.forEach((k) => delete cells[k]);
            return { ...tt, cells };
          }),
        ),

      pasteCell: (timetableId, targetRowId, targetColId, sourceCell) =>
        set((s) =>
          mutateTimetableWithUndo(s, timetableId, (tt) => {
            const col = tt.columns.find((c) => c.id === targetColId);
            const row = tt.rows.find((r) => r.id === targetRowId);
            const k = cellKey(targetRowId, targetColId);
            return {
              ...tt,
              cells: {
                ...tt.cells,
                [k]: {
                  ...sourceCell,
                  rowId: targetRowId,
                  columnId: targetColId,
                  periodId: targetRowId,
                  day: col?.dayKey || targetColId,
                  startTime: row?.startTime || sourceCell.startTime,
                  endTime: row?.endTime || sourceCell.endTime,
                },
              },
            };
          }),
        ),

      bulkAssignCells: (timetableId, keys, patch) =>
        set((s) =>
          mutateTimetableWithUndo(s, timetableId, (tt) => {
            const nextCells = { ...tt.cells };
            keys.forEach((k) => {
              const [rowId, columnId] = k.split('::');
              const row = tt.rows.find((r) => r.id === rowId);
              const col = tt.columns.find((c) => c.id === columnId);
              if (!row || !col) return;
              const prev = nextCells[k] || {
                rowId,
                columnId,
                periodId: rowId,
                day: col.dayKey,
                startTime: row.startTime,
                endTime: row.endTime,
                periodType: row.rowType,
                classId: tt.classId,
                sectionId: tt.sectionId,
                streamId: tt.stream,
                assignmentStatus: 'ASSIGNED',
              };
              nextCells[k] = { ...prev, ...patch, assignmentStatus: 'ASSIGNED' };
            });
            return { ...tt, cells: nextCells };
          }),
        ),

      copyDayTimetable: (timetableId, sourceColId, targetColId) =>
        set((s) =>
          mutateTimetableWithUndo(s, timetableId, (tt) => {
            const targetCol = tt.columns.find((c) => c.id === targetColId);
            if (!targetCol) return tt;
            const nextCells = { ...tt.cells };
            tt.rows.forEach((r) => {
              const src = tt.cells[cellKey(r.id, sourceColId)];
              const destK = cellKey(r.id, targetColId);
              if (src) {
                nextCells[destK] = { ...src, columnId: targetColId, day: targetCol.dayKey };
              }
            });
            return { ...tt, cells: nextCells };
          }),
        ),

      duplicateTimetableToClass: (sourceTimetableId, targetClassId, targetSectionId) => {
        const s = get();
        const src = s.timetables.find((t) => t.id === sourceTimetableId);
        const targetCls = s.classes.find((c) => c.id === targetClassId);
        if (!src || !targetCls) return null;

        const newId = `tt-${Date.now()}`;
        const remappedCells: Record<string, ITimetableCellAssignment> = {};
        Object.entries(src.cells).forEach(([k, c]) => {
          remappedCells[k] = { ...c, classId: targetClassId, sectionId: targetSectionId, streamId: targetCls.stream };
        });

        const cloned: ITimetable = {
          ...structuredClone(src),
          id: newId,
          name: `${targetCls.name} — Section ${targetSectionId} (Duplicated)`,
          classId: targetClassId,
          className: targetCls.name,
          sectionId: targetSectionId,
          stream: targetCls.stream,
          status: 'DRAFT',
          version: 1,
          versionLock: 1,
          cells: remappedCells,
          createdAt: nowStamp(),
          updatedAt: nowStamp(),
        };

        set((st) => ({
          timetables: [cloned, ...st.timetables],
          activeTimetableId: newId,
          auditLogs: [makeAudit(st.activeActorName, st.activeActorRole, 'TIMETABLE', 'DUPLICATED_TIMETABLE', newId, `Cloned ${src.name} -> ${cloned.name}`), ...st.auditLogs],
        }));
        return newId;
      },

      swapCells: (timetableId, sourceKey, targetKey) =>
        set((s) =>
          mutateTimetableWithUndo(s, timetableId, (tt) => {
            const [sRow, sCol] = sourceKey.split('::');
            const [tRow, tCol] = targetKey.split('::');
            const src = tt.cells[sourceKey];
            const dst = tt.cells[targetKey];
            const cells = { ...tt.cells };
            if (src) {
              const rowT = tt.rows.find((r) => r.id === tRow);
              const colT = tt.columns.find((c) => c.id === tCol);
              cells[targetKey] = {
                ...src,
                rowId: tRow,
                columnId: tCol,
                periodId: tRow,
                day: colT?.dayKey || tCol,
                startTime: rowT?.startTime || src.startTime,
                endTime: rowT?.endTime || src.endTime,
              };
            } else {
              delete cells[targetKey];
            }
            if (dst) {
              const rowS = tt.rows.find((r) => r.id === sRow);
              const colS = tt.columns.find((c) => c.id === sCol);
              cells[sourceKey] = {
                ...dst,
                rowId: sRow,
                columnId: sCol,
                periodId: sRow,
                day: colS?.dayKey || sCol,
                startTime: rowS?.startTime || dst.startTime,
                endTime: rowS?.endTime || dst.endTime,
              };
            } else {
              delete cells[sourceKey];
            }
            return { ...tt, cells };
          }),
        ),

      searchAndReplaceTeacherOrSubject: (timetableId, mode, fromId, toId) => {
        const s = get();
        const tt = s.timetables.find((x) => x.id === timetableId);
        if (!tt) return 0;
        let count = 0;
        const targetTeacher = s.teachers.find((t) => t.id === toId);
        const targetSubject = s.subjects.find((sub) => sub.id === toId);
        set((st) =>
          mutateTimetableWithUndo(st, timetableId, (cur) => {
            const nextCells: Record<string, ITimetableCellAssignment> = {};
            Object.entries(cur.cells).forEach(([k, c]) => {
              if (mode === 'TEACHER' && c.teacherId === fromId && targetTeacher) {
                count++;
                nextCells[k] = { ...c, teacherId: targetTeacher.id, teacherName: targetTeacher.name };
              } else if (mode === 'SUBJECT' && c.subjectId === fromId && targetSubject) {
                count++;
                nextCells[k] = { ...c, subjectId: targetSubject.id, subjectName: targetSubject.name };
              } else {
                nextCells[k] = c;
              }
            });
            return { ...cur, cells: nextCells };
          }),
        );
        return count;
      },

      overrideCellConflict: (timetableId, cellKeyStr, reason) =>
        set((s) => ({
          ...mutateTimetableWithUndo(s, timetableId, (tt) => {
            const existing = tt.cells[cellKeyStr];
            if (!existing) return tt;
            return {
              ...tt,
              cells: {
                ...tt.cells,
                [cellKeyStr]: { ...existing, assignmentStatus: 'CONFLICT_OVERRIDDEN', overrideReason: reason },
              },
            };
          }),
          auditLogs: [
            makeAudit(s.activeActorName, s.activeActorRole, 'TIMETABLE', 'CONFLICT_OVERRIDDEN', `${timetableId}:${cellKeyStr}`, reason),
            ...s.auditLogs,
          ],
        })),

      undo: () =>
        set((s) => {
          const top = s.undoStack[0];
          if (!top) return s;
          const curTt = s.timetables.find((t) => t.id === top.timetableId);
          if (!curTt) return s;
          const redoSnap = captureSnapshot(curTt);
          return {
            timetables: s.timetables.map((t) =>
              t.id === top.timetableId ? { ...t, rows: top.rows, columns: top.columns, cells: top.cells } : t,
            ),
            undoStack: s.undoStack.slice(1),
            redoStack: [redoSnap, ...s.redoStack].slice(0, 30),
          };
        }),

      redo: () =>
        set((s) => {
          const top = s.redoStack[0];
          if (!top) return s;
          const curTt = s.timetables.find((t) => t.id === top.timetableId);
          if (!curTt) return s;
          const undoSnap = captureSnapshot(curTt);
          return {
            timetables: s.timetables.map((t) =>
              t.id === top.timetableId ? { ...t, rows: top.rows, columns: top.columns, cells: top.cells } : t,
            ),
            redoStack: s.redoStack.slice(1),
            undoStack: [undoSnap, ...s.undoStack].slice(0, 30),
          };
        }),

      saveDraft: (timetableId, expectedVersionLock) => {
        const s = get();
        const tt = s.timetables.find((t) => t.id === timetableId);
        if (!tt) return { ok: false, error: 'Timetable not found' };
        if (typeof expectedVersionLock === 'number' && tt.versionLock !== expectedVersionLock) {
          return { ok: false, error: `Concurrent modification conflict (expected vLock ${expectedVersionLock}, found vLock ${tt.versionLock})` };
        }
        set((st) => ({
          timetables: st.timetables.map((t) => (t.id === timetableId ? { ...t, versionLock: t.versionLock + 1, updatedAt: nowStamp() } : t)),
          lastAutoSavedAt: `Saved ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
          auditLogs: [makeAudit(st.activeActorName, st.activeActorRole, 'TIMETABLE', 'SAVED_DRAFT', timetableId, `Saved ${tt.name}`), ...st.auditLogs],
        }));
        return { ok: true };
      },

      addTeacherMapping: (m) =>
        set((s) => ({
          mappings: [{ ...m, id: `map-${Date.now()}` }, ...s.mappings],
          auditLogs: [makeAudit(s.activeActorName, s.activeActorRole, 'MAPPING', 'CREATED_MAPPING', m.teacherId, `${m.teacherId} -> ${m.subjectId} (${m.stream} ${m.classId})`), ...s.auditLogs],
        })),

      toggleTeacherMapping: (id) =>
        set((s) => ({
          mappings: s.mappings.map((m) => (m.id === id ? { ...m, active: !m.active } : m)),
        })),

      assignSubstitute: (input) => {
        const subId = `sub-${Date.now()}`;
        set((s) => {
          const newSub: ISubstituteAssignment = {
            ...input,
            id: subId,
            status: 'APPROVED',
            assignedBy: s.activeActorName,
            createdAt: nowStamp(),
          };
          const nextSubs = [newSub, ...s.substitutes];
          // Cancel original teacher pending reminders for that slot & notify substitute teacher
          const updatedLogs: IReminderDeliveryLog[] = s.deliveryLogs.map((l) =>
            l.timetableId === input.timetableId && l.teacherId === input.originalTeacherId && l.status === 'SCHEDULED'
              ? { ...l, status: 'CANCELLED', failureReason: `Replaced by substitute ${input.substituteTeacherName}` }
              : l,
          );
          const subAlert: IReminderDeliveryLog = {
            id: `rem-sub-${Date.now()}`,
            idempotencyKey: `sub:${subId}:${input.substituteTeacherId}`,
            tenantId: 'tenant-rc',
            timetableId: input.timetableId,
            timetableVersion: 1,
            teacherId: input.substituteTeacherId,
            teacherName: input.substituteTeacherName,
            subjectName: input.subjectName,
            className: input.className,
            sectionId: input.sectionId,
            roomName: input.roomName,
            periodTime: `${input.startTime} - ${input.endTime}`,
            reminderType: 'Substitute Assigned',
            templateKey: 'SUBSTITUTE_ASSIGNED',
            channel: 'IN_APP',
            scheduledForIso: new Date().toISOString().slice(0, 19),
            processedAtIso: new Date().toISOString().slice(0, 19),
            status: 'DELIVERED',
            renderedMessage: `Hello ${input.substituteTeacherName}, you are assigned to cover ${input.subjectName} for ${input.className} ${input.sectionId} on ${input.date} (${input.startTime}) in ${input.roomName || 'Assigned Room'}.`,
            retryCount: 0,
          };
          return {
            substitutes: nextSubs,
            deliveryLogs: [subAlert, ...updatedLogs],
            auditLogs: [makeAudit(s.activeActorName, s.activeActorRole, 'SUBSTITUTE', 'ASSIGNED_SUBSTITUTE', subId, `${input.substituteTeacherName} covering for ${input.originalTeacherName}`), ...s.auditLogs],
          };
        });
      },

      cancelSubstitute: (id) =>
        set((s) => ({
          substitutes: s.substitutes.map((x) => (x.id === id ? { ...x, status: 'CANCELLED' } : x)),
        })),

      submitForReview: (timetableId) =>
        set((s) => ({
          timetables: s.timetables.map((t) => (t.id === timetableId ? { ...t, status: 'UNDER_REVIEW', reviewedBy: s.activeActorName } : t)),
          auditLogs: [makeAudit(s.activeActorName, s.activeActorRole, 'PUBLICATION', 'SUBMITTED_REVIEW', timetableId, 'Submitted for Principal review'), ...s.auditLogs],
        })),

      approveTimetable: (timetableId) =>
        set((s) => ({
          timetables: s.timetables.map((t) => (t.id === timetableId ? { ...t, status: 'APPROVED', approvedBy: s.activeActorName } : t)),
          auditLogs: [makeAudit(s.activeActorName, s.activeActorRole, 'PUBLICATION', 'APPROVED', timetableId, 'Approved for institutional publication'), ...s.auditLogs],
        })),

      publishTimetable: (timetableId, changeSummary = 'Published revised schedule', allowOverride = false) => {
        const s = get();
        const tt = s.timetables.find((t) => t.id === timetableId);
        if (!tt) return { ok: false, error: 'Timetable not found' };

        if (
          s.generalSettings.requirePrincipalApprovalToPublish &&
          tt.status !== 'APPROVED' &&
          tt.status !== 'PUBLISHED' &&
          s.activeActorRole !== 'PRINCIPAL' &&
          s.activeActorRole !== 'ADMIN'
        ) {
          return { ok: false, error: 'Principal approval is required before publication' };
        }

        const validation = validateTimetableGridConflicts({
          timetable: tt,
          otherTimetables: s.timetables,
          teachers: s.teachers,
          mappings: s.mappings,
          requireTeacherSubjectMapping: s.generalSettings.requireTeacherSubjectMapping,
          allowOverlappingPeriods: s.generalSettings.allowOverlappingPeriods,
        });

        if (!allowOverride && !validation.isPublishReady) {
          return {
            ok: false,
            error: `Cannot publish: ${validation.conflicts.filter((c) => c.severity === 'ERROR').length} blocking conflict(s) detected.`,
          };
        }

        const prevMaxVer = s.versions
          .filter((v) => v.timetableId === timetableId)
          .reduce((mx, v) => Math.max(mx, v.version), 0);
        const nextVer = prevMaxVer > 0 ? Math.max(tt.version, prevMaxVer) + 1 : tt.version;
        const pubTime = nowStamp();

        const updatedTimetable: ITimetable = {
          ...tt,
          status: 'PUBLISHED',
          version: nextVer,
          versionLock: tt.versionLock + 1,
          publishedBy: s.activeActorName,
          publishedAt: pubTime,
        };

        const snapshot: ITimetableVersion = {
          id: `ttv-${timetableId}-v${nextVer}-${Date.now()}`,
          timetableId,
          version: nextVer,
          statusAtSnapshot: 'PUBLISHED',
          publishedBy: s.activeActorName,
          publishedAt: pubTime,
          changeSummary,
          rows: structuredClone(updatedTimetable.rows),
          columns: structuredClone(updatedTimetable.columns),
          cells: structuredClone(updatedTimetable.cells),
        };

        // Cancel outdated reminder jobs for previous version & queue change notifications for affected teachers only
        const affectedTeachers = new Map<string, string>();
        Object.values(updatedTimetable.cells).forEach((c) => {
          if (c.teacherId && c.teacherName) affectedTeachers.set(c.teacherId, c.teacherName);
        });

        const cleanedOldLogs: IReminderDeliveryLog[] = s.deliveryLogs.map((l) =>
          l.timetableId === timetableId && l.timetableVersion < nextVer && (l.status === 'SCHEDULED' || l.status === 'QUEUED')
            ? { ...l, status: 'CANCELLED', failureReason: `Superseded by timetable version v${nextVer}` }
            : l,
        );

        const changeLogs: IReminderDeliveryLog[] = s.reminderGlobal.notifyTimetableChanges
          ? Array.from(affectedTeachers.entries()).map(([tid, tname]) => ({
              id: `rem-pub-${timetableId}-v${nextVer}-${tid}`,
              idempotencyKey: `pub:${timetableId}:v${nextVer}:${tid}`,
              tenantId: 'tenant-rc',
              timetableId,
              timetableVersion: nextVer,
              teacherId: tid,
              teacherName: tname,
              subjectName: 'Multiple / Assigned Periods',
              className: updatedTimetable.className,
              sectionId: updatedTimetable.sectionId,
              periodTime: 'Effective ' + updatedTimetable.effectiveStartDate,
              reminderType: 'Timetable Published / Updated',
              templateKey: 'TIMETABLE_CHANGED',
              channel: 'IN_APP',
              scheduledForIso: new Date().toISOString().slice(0, 19),
              processedAtIso: new Date().toISOString().slice(0, 19),
              status: 'DELIVERED',
              renderedMessage: `Your timetable has been updated for ${updatedTimetable.className} ${updatedTimetable.sectionId} (v${nextVer}: ${changeSummary}).`,
              retryCount: 0,
            }))
          : [];

        const nextTimetables = s.timetables.map((x) => (x.id === timetableId ? updatedTimetable : x));
        const newScheduleJobs = generateReminderJobsForDate({
          tenantId: 'tenant-rc',
          collegeName: 'Nalanda Residential College',
          dateIso: '2026-11-28',
          dayKey: 'MON',
          timetables: nextTimetables,
          substitutes: s.substitutes,
          globalSettings: s.reminderGlobal,
          teacherOverrides: s.teacherReminderOverrides,
          templates: s.templates,
        }).filter((job) => job.timetableId === timetableId);

        const existingKeys = new Set(cleanedOldLogs.map((x) => x.idempotencyKey));
        const dedupedNewJobs = newScheduleJobs.filter((j) => !existingKeys.has(j.idempotencyKey));

        set((st) => ({
          timetables: nextTimetables,
          versions: [snapshot, ...st.versions],
          deliveryLogs: [...changeLogs, ...dedupedNewJobs, ...cleanedOldLogs],
          auditLogs: [makeAudit(st.activeActorName, st.activeActorRole, 'PUBLICATION', `PUBLISHED_V${nextVer}`, timetableId, changeSummary), ...st.auditLogs],
        }));

        return { ok: true };
      },

      restoreVersion: (timetableId, versionNumber) => {
        const s = get();
        const snap = s.versions.find((v) => v.timetableId === timetableId && v.version === versionNumber);
        if (!snap) return { ok: false, error: `Version v${versionNumber} not found` };

        set((st) => ({
          timetables: st.timetables.map((t) =>
            t.id === timetableId
              ? { ...t, rows: structuredClone(snap.rows), columns: structuredClone(snap.columns), cells: structuredClone(snap.cells), status: 'APPROVED' }
              : t,
          ),
        }));

        return get().publishTimetable(timetableId, `Restored from snapshot v${versionNumber}`, true);
      },

      updateGeneralSettings: (patch) =>
        set((s) => ({
          generalSettings: { ...s.generalSettings, ...patch },
          auditLogs: [makeAudit(s.activeActorName, s.activeActorRole, 'VISIBILITY', 'UPDATED_GENERAL_SETTINGS', 'SETTINGS', Object.keys(patch).join(', ')), ...s.auditLogs],
        })),

      updateVisibilitySettings: (patch) =>
        set((s) => ({
          visibilitySettings: { ...s.visibilitySettings, ...patch },
          auditLogs: [makeAudit(s.activeActorName, s.activeActorRole, 'VISIBILITY', 'UPDATED_VISIBILITY', 'VISIBILITY', `Mode: ${patch.mode || s.visibilitySettings.mode}`), ...s.auditLogs],
        })),

      updateReminderGlobal: (patch) =>
        set((s) => ({
          reminderGlobal: { ...s.reminderGlobal, ...patch },
          auditLogs: [makeAudit(s.activeActorName, s.activeActorRole, 'REMINDERS', 'UPDATED_GLOBAL_REMINDERS', 'REMINDER_SETTINGS', Object.keys(patch).join(', ')), ...s.auditLogs],
        })),

      resetReminderDefaults: () =>
        set((s) => ({
          reminderGlobal: SEED_REMINDER_GLOBAL,
          templates: SEED_REMINDER_TEMPLATES,
          auditLogs: [makeAudit(s.activeActorName, s.activeActorRole, 'REMINDERS', 'RESET_DEFAULTS', 'REMINDER_SETTINGS', 'Restored default reminder policy and templates'), ...s.auditLogs],
        })),

      setTeacherReminderOverride: (teacherId, patch) =>
        set((s) => {
          const existing = s.teacherReminderOverrides[teacherId] || {
            teacherId,
            enabled: true,
            intervalsBeforeMin: s.reminderGlobal.intervalsBeforeMin,
            channels: ['IN_APP', 'MOBILE_PUSH'],
            dailyScheduleEnabled: true,
            weeklyScheduleEnabled: true,
            weekendNotifications: true,
            holidayNotifications: false,
            managedByAdmin: s.activeActorRole !== 'TEACHER',
          };
          return {
            teacherReminderOverrides: {
              ...s.teacherReminderOverrides,
              [teacherId]: { ...existing, ...patch },
            },
            auditLogs: [makeAudit(s.activeActorName, s.activeActorRole, 'REMINDERS', 'TEACHER_OVERRIDE_UPDATED', teacherId, `Updated reminder preferences for ${teacherId}`), ...s.auditLogs],
          };
        }),

      updateTemplate: (templateId, patch) => {
        if (typeof patch.body === 'string') {
          const v = validateReminderTemplateVariables(patch.body);
          if (!v.valid) {
            return { ok: false, error: `Unsupported template variables: ${v.invalidVars.join(', ')}` };
          }
        }
        set((s) => ({
          templates: s.templates.map((t) => (t.id === templateId ? { ...t, ...patch } : t)),
          auditLogs: [makeAudit(s.activeActorName, s.activeActorRole, 'REMINDERS', 'TEMPLATE_UPDATED', templateId, patch.name || templateId), ...s.auditLogs],
        }));
        return { ok: true };
      },

      addTemplate: (tpl) => {
        const v = validateReminderTemplateVariables(tpl.body);
        if (!v.valid) {
          return { ok: false, error: `Unsupported variables: ${v.invalidVars.join(', ')}` };
        }
        const id = `tpl-${Date.now()}`;
        set((s) => ({
          templates: [{ ...tpl, id }, ...s.templates],
        }));
        return { ok: true };
      },

      sendTestReminder: (templateKey, teacherId, channel = 'IN_APP') =>
        set((s) => {
          const teacher = s.teachers.find((t) => t.id === teacherId);
          const tpl = s.templates.find((t) => t.key === templateKey) || s.templates[0];
          const msg = tpl.body
            .replace(/\{\{teacher_name\}\}/g, teacher?.name || 'Faculty')
            .replace(/\{\{subject_name\}\}/g, 'Physics')
            .replace(/\{\{class_name\}\}/g, 'Class XI Science')
            .replace(/\{\{section\}\}/g, 'A')
            .replace(/\{\{start_time\}\}/g, '09:00 AM')
            .replace(/\{\{room\}\}/g, 'Lecture Hall 101')
            .replace(/\{\{next_subject\}\}/g, 'Mathematics')
            .replace(/\{\{next_start_time\}\}/g, '09:45 AM');

          const testLog: IReminderDeliveryLog = {
            id: `rem-test-${Date.now()}`,
            idempotencyKey: `test:${Date.now()}:${teacherId}`,
            tenantId: 'tenant-rc',
            timetableId: s.activeTimetableId,
            timetableVersion: 1,
            teacherId,
            teacherName: teacher?.name || 'Faculty',
            subjectName: 'Physics (Test)',
            className: 'Class XI Science',
            sectionId: 'A',
            roomName: 'Lecture Hall 101',
            periodTime: '09:00 AM - 09:45 AM',
            reminderType: `Test Send (${tpl.name})`,
            templateKey,
            channel,
            scheduledForIso: new Date().toISOString().slice(0, 19),
            processedAtIso: new Date().toISOString().slice(0, 19),
            status: channel === 'IN_APP' ? 'DELIVERED' : 'ACCEPTED_BY_PROVIDER',
            renderedMessage: msg,
            providerResponse: channel === 'IN_APP' ? 'Delivered to Test Inbox' : `Accepted by ${channel} sandbox relay`,
            retryCount: 0,
          };
          return {
            deliveryLogs: [testLog, ...s.deliveryLogs],
          };
        }),

      recomputeReminderSchedule: (dateIso = '2026-11-30', dayKey = 'MON') => {
        const s = get();
        const fresh = generateReminderJobsForDate({
          tenantId: 'tenant-rc',
          collegeName: 'Nalanda Residential College',
          dateIso,
          dayKey,
          timetables: s.timetables,
          substitutes: s.substitutes,
          globalSettings: s.reminderGlobal,
          teacherOverrides: s.teacherReminderOverrides,
          templates: s.templates,
        });
        const existingKeys = new Set(s.deliveryLogs.map((l) => l.idempotencyKey));
        const unique = fresh.filter((f) => !existingKeys.has(f.idempotencyKey));
        set((st) => ({ deliveryLogs: [...unique, ...st.deliveryLogs] }));
        return unique.length;
      },

      processDueRemindersNow: () => {
        let count = 0;
        set((s) => ({
          deliveryLogs: s.deliveryLogs.map((l) => {
            if (l.status === 'SCHEDULED' || l.status === 'QUEUED') {
              count++;
              return {
                ...l,
                status: l.channel === 'IN_APP' ? 'DELIVERED' : 'ACCEPTED_BY_PROVIDER',
                processedAtIso: new Date().toISOString().slice(0, 19),
                providerResponse: l.channel === 'IN_APP' ? 'Delivered by Background Worker' : `Accepted by ${l.channel} worker`,
              };
            }
            return l;
          }),
        }));
        return count;
      },

      retryFailedDelivery: (logId) =>
        set((s) => ({
          deliveryLogs: s.deliveryLogs.map((l) =>
            l.id === logId && l.status === 'FAILED'
              ? {
                  ...l,
                  status: l.channel === 'IN_APP' ? 'DELIVERED' : 'ACCEPTED_BY_PROVIDER',
                  retryCount: l.retryCount + 1,
                  processedAtIso: new Date().toISOString().slice(0, 19),
                  failureReason: undefined,
                  providerResponse: 'Manual retry accepted cleanly',
                }
              : l,
          ),
          auditLogs: [makeAudit(s.activeActorName, s.activeActorRole, 'REMINDERS', 'RETRIED_DELIVERY', logId, 'Retried failed notification delivery'), ...s.auditLogs],
        })),

      addSubject: (subject) => {
        const created: IAcademicSubjectRef = {
          id: subject.id || `sub-${Date.now()}`,
          code: subject.code.trim().toUpperCase(),
          name: subject.name.trim(),
          department: subject.department || 'General',
          streams: subject.streams.length > 0 ? subject.streams : ['SCIENCE'],
          eligibleClasses: subject.eligibleClasses,
          isPractical: subject.isPractical,
          defaultRoomId: subject.defaultRoomId,
        };
        set((s) => ({
          subjects: [created, ...s.subjects],
        }));
        return created;
      },
    }),
    {
      name: 'businessos-web-timetable-v1',
      storage: createJSONStorage(() => createBranchScopedStorage('businessos-web-timetable-v1')),
    },
  ),
);
registerBranchStore(useTimetableStore);
