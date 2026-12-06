import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createBranchScopedStorage, registerBranchStore } from '@/lib/branch-storage';
import {
  assertTeacherSubjectPermission,
  calculateClassResultSheet,
  generateSeatingAllocations,
  type ICalculationPolicy,
  type IDynamicReportCardTemplate,
  type IExamAttendanceRecord,
  type IExamination,
  type IExaminationRoom,
  type IExaminationSettings,
  type IExaminationTypeConfig,
  type IExamStudentCandidate,
  type IExamSubjectConfig,
  type IGeneratedStudentReportCard,
  type IGradingScheme,
  type IInvigilatorAssignment,
  type IMarksCorrectionLog,
  type IMarksEntry,
  type ISeatingAllocation,
  type IStudentExaminationResult,
  type MarksApprovalStatus,
  type MarksCellStatus,
  type SeatingStrategy,
  validateExamScheduleAndInvigilation,
  validateGradingRanges,
} from '@businessos/shared';
import {
  SEED_ATTENDANCE,
  SEED_CALCULATION_POLICIES,
  SEED_CORRECTION_LOGS,
  SEED_EXAM_CANDIDATES,
  SEED_EXAM_RESULTS,
  SEED_EXAM_ROOMS,
  SEED_EXAM_SETTINGS,
  SEED_EXAM_TYPES,
  SEED_EXAMINATIONS,
  SEED_GENERATED_REPORT_CARDS,
  SEED_GRADING_SCHEMES,
  SEED_INVIGILATORS,
  SEED_MARKS_ENTRIES,
  SEED_REPORT_CARD_TEMPLATES,
  SEED_SEATING,
} from './examination-seed';

export interface ExaminationStoreState {
  examTypes: IExaminationTypeConfig[];
  examinations: IExamination[];
  rooms: IExaminationRoom[];
  seatingAllocations: ISeatingAllocation[];
  invigilatorAssignments: IInvigilatorAssignment[];
  attendanceRecords: IExamAttendanceRecord[];
  marksEntries: IMarksEntry[];
  correctionLogs: IMarksCorrectionLog[];
  results: IStudentExaminationResult[];
  gradingSchemes: IGradingScheme[];
  calculationPolicies: ICalculationPolicy[];
  reportCardTemplates: IDynamicReportCardTemplate[];
  generatedReportCards: IGeneratedStudentReportCard[];
  settings: IExaminationSettings;
  teacherUnavailableDates: Record<string, string[]>;
  activeExamId: string;

  setActiveExamId: (examId: string) => void;
  upsertExamType: (cfg: IExaminationTypeConfig) => void;
  toggleExamTypeActive: (id: string) => void;

  createExamination: (exam: IExamination) => { ok: boolean; error?: string };
  updateExamination: (examId: string, patch: Partial<IExamination>) => { ok: boolean; error?: string };
  deleteExamination: (examId: string) => void;
  updateExamSubjects: (examId: string, subjects: IExamSubjectConfig[]) => { ok: boolean; conflicts: { id: string; severity: 'ERROR' | 'WARNING'; message: string }[] };
  publishExamTimetable: (examId: string) => { ok: boolean; error?: string; conflicts?: { id: string; severity: 'ERROR' | 'WARNING'; message: string }[] };
  updateExamStatus: (examId: string, status: IExamination['status']) => void;

  upsertRoom: (room: IExaminationRoom) => void;
  generateSeatingForExam: (params: {
    examId: string;
    examDate: string;
    session: string;
    subjectId?: string;
    candidates: IExamStudentCandidate[];
    strategy: SeatingStrategy;
    emptySeatSpacing?: number;
    avoidConsecutiveSameClass?: boolean;
    overwriteExisting?: boolean;
  }) => {
    ok: boolean;
    needsConfirmation?: boolean;
    allocatedCount: number;
    unallocatedStudents: IExamStudentCandidate[];
    unusedSeatsCount: number;
    error?: string;
  };
  swapSeats: (allocationIdA: string, allocationIdB: string) => void;
  moveStudentToSeat: (allocationId: string, targetRoomId: string, rowNum: number, colNum: number) => void;

  assignInvigilator: (duty: Omit<IInvigilatorAssignment, 'id'>) => { ok: boolean; error?: string };
  removeInvigilator: (dutyId: string) => void;
  recordAttendance: (records: Omit<IExamAttendanceRecord, 'id' | 'markedAt'>[]) => void;

  upsertMarksEntry: (params: {
    actorRole: 'ADMIN' | 'PRINCIPAL' | 'COORDINATOR' | 'TEACHER' | 'INVIGILATOR' | 'STUDENT' | 'PARENT';
    actorId: string;
    actorName: string;
    examId: string;
    subjectConfigId: string;
    studentId: string;
    studentName: string;
    rollNo: string;
    componentMarks: Record<string, number>;
    status: MarksCellStatus;
    correctionReason?: string;
  }) => { ok: boolean; statusCode: 200 | 400 | 403; error?: string };
  reviewSubjectMarks: (params: {
    examId: string;
    subjectId: string;
    approvalStatus: MarksApprovalStatus;
    rejectionReason?: string;
  }) => void;

  calculateResultsForExam: (examId: string, candidates?: IExamStudentCandidate[]) => { ok: boolean; count: number; error?: string };
  publishResultsForExam: (examId: string, publisherName: string, templateId?: string) => { ok: boolean; count: number; error?: string };
  updateStudentRemarks: (resultId: string, teacherRemarks: string, principalRemarks: string) => void;

  upsertGradingScheme: (scheme: IGradingScheme) => { ok: boolean; errors: string[] };
  upsertCalculationPolicy: (policy: ICalculationPolicy) => void;
  upsertReportCardTemplate: (tpl: IDynamicReportCardTemplate) => void;
  updateSettings: (patch: Partial<IExaminationSettings>) => void;
  setTeacherUnavailableDate: (teacherId: string, date: string, onLeave: boolean) => void;
}

export const useExaminationStore = create<ExaminationStoreState>()(
  persist(
    (set, get) => ({
      examTypes: SEED_EXAM_TYPES,
      examinations: SEED_EXAMINATIONS,
      rooms: SEED_EXAM_ROOMS,
      seatingAllocations: SEED_SEATING,
      invigilatorAssignments: SEED_INVIGILATORS,
      attendanceRecords: SEED_ATTENDANCE,
      marksEntries: SEED_MARKS_ENTRIES,
      correctionLogs: SEED_CORRECTION_LOGS,
      results: SEED_EXAM_RESULTS,
      gradingSchemes: SEED_GRADING_SCHEMES,
      calculationPolicies: SEED_CALCULATION_POLICIES,
      reportCardTemplates: SEED_REPORT_CARD_TEMPLATES,
      generatedReportCards: SEED_GENERATED_REPORT_CARDS,
      settings: SEED_EXAM_SETTINGS,
      teacherUnavailableDates: { 'tch-6': ['2026-10-12'] }, // seeded leave date for conflict testing!
      activeExamId: 'ex-hy-2026',

      setActiveExamId: (examId) => set({ activeExamId: examId }),

      upsertExamType: (cfg) =>
        set((s) => ({
          examTypes: s.examTypes.some((e) => e.id === cfg.id)
            ? s.examTypes.map((e) => (e.id === cfg.id ? cfg : e))
            : [...s.examTypes, cfg],
        })),

      toggleExamTypeActive: (id) =>
        set((s) => ({
          examTypes: s.examTypes.map((e) => (e.id === id ? { ...e, active: !e.active } : e)),
        })),

      createExamination: (exam) => {
        const state = get();
        if (state.examinations.some((e) => e.code.toLowerCase() === exam.code.toLowerCase())) {
          return { ok: false, error: `Examination code "${exam.code}" already exists.` };
        }
        set({
          examinations: [exam, ...state.examinations],
          activeExamId: exam.id,
        });
        return { ok: true };
      },

      updateExamSubjects: (examId, subjects) => {
        const state = get();
        const exam = state.examinations.find((e) => e.id === examId);
        if (!exam) return { ok: false, conflicts: [] };
        const updatedExam: IExamination = { ...exam, subjects, updatedAt: new Date().toISOString() };
        const { conflicts } = validateExamScheduleAndInvigilation({
          exam: updatedExam,
          invigilators: state.invigilatorAssignments,
          settings: state.settings,
          teacherUnavailableDates: state.teacherUnavailableDates,
        });
        set({
          examinations: state.examinations.map((e) => (e.id === examId ? updatedExam : e)),
        });
        return { ok: true, conflicts };
      },

      publishExamTimetable: (examId) => {
        const state = get();
        const exam = state.examinations.find((e) => e.id === examId);
        if (!exam) return { ok: false, error: 'Examination not found' };
        const { conflicts } = validateExamScheduleAndInvigilation({
          exam,
          invigilators: state.invigilatorAssignments,
          settings: state.settings,
          teacherUnavailableDates: state.teacherUnavailableDates,
        });
        const blocking = conflicts.filter((c) => c.severity === 'ERROR');
        if (blocking.length > 0) {
          return {
            ok: false,
            error: blocking[0].message,
            conflicts: blocking,
          };
        }
        set({
          examinations: state.examinations.map((e) =>
            e.id === examId
              ? { ...e, timetableStatus: 'PUBLISHED', status: e.status === 'DRAFT' ? 'SCHEDULED' : e.status, updatedAt: new Date().toISOString() }
              : e
          ),
        });
        return { ok: true, conflicts: [] };
      },

      updateExamStatus: (examId, status) =>
        set((s) => ({
          examinations: s.examinations.map((e) =>
            e.id === examId ? { ...e, status, updatedAt: new Date().toISOString() } : e
          ),
        })),

      updateExamination: (examId, patch) => {
        const state = get();
        if (
          patch.code &&
          state.examinations.some(
            (e) => e.id !== examId && e.code.toLowerCase() === patch.code!.trim().toLowerCase()
          )
        ) {
          return { ok: false, error: `Examination code "${patch.code}" already exists.` };
        }
        set({
          examinations: state.examinations.map((e) =>
            e.id === examId
              ? {
                  ...e,
                  ...patch,
                  code: patch.code ? patch.code.trim().toUpperCase() : e.code,
                  updatedAt: new Date().toISOString(),
                }
              : e
          ),
        });
        return { ok: true };
      },

      deleteExamination: (examId) =>
        set((s) => {
          const remaining = s.examinations.filter((e) => e.id !== examId);
          return {
            examinations: remaining,
            activeExamId: s.activeExamId === examId ? remaining[0]?.id || '' : s.activeExamId,
          };
        }),

      upsertRoom: (room) =>
        set((s) => ({
          rooms: s.rooms.some((r) => r.id === room.id)
            ? s.rooms.map((r) => (r.id === room.id ? room : r))
            : [...s.rooms, room],
        })),

      generateSeatingForExam: ({
        examId,
        examDate,
        session,
        subjectId,
        candidates,
        strategy,
        emptySeatSpacing = 0,
        avoidConsecutiveSameClass = false,
        overwriteExisting = false,
      }) => {
        const state = get();
        const existingSlot = state.seatingAllocations.filter(
          (a) => a.examId === examId && a.examDate === examDate && a.session === session
        );
        if (existingSlot.length > 0 && !overwriteExisting) {
          return {
            ok: false,
            needsConfirmation: true,
            allocatedCount: existingSlot.length,
            unallocatedStudents: [],
            unusedSeatsCount: 0,
            error: `Existing seating chart found for ${examDate} (${session}). Confirm overwrite to regenerate.`,
          };
        }

        const result = generateSeatingAllocations({
          examId,
          examDate,
          session,
          subjectId,
          candidates,
          rooms: state.rooms,
          strategy,
          emptySeatSpacing,
          avoidConsecutiveSameClass,
          existingConfirmedAllocations: overwriteExisting ? existingSlot.filter((a) => a.confirmedManual) : existingSlot,
        });

        const remaining = state.seatingAllocations.filter(
          (a) => !(a.examId === examId && a.examDate === examDate && a.session === session)
        );
        set({
          seatingAllocations: [...remaining, ...result.allocations],
        });

        return {
          ok: true,
          allocatedCount: result.allocations.length,
          unallocatedStudents: result.unallocatedStudents,
          unusedSeatsCount: result.unusedSeatsCount,
        };
      },

      swapSeats: (idA, idB) =>
        set((s) => {
          const a = s.seatingAllocations.find((x) => x.id === idA);
          const b = s.seatingAllocations.find((x) => x.id === idB);
          if (!a || !b || a.id === b.id) return s;
          return {
            seatingAllocations: s.seatingAllocations.map((item) => {
              if (item.id === idA) {
                return {
                  ...item,
                  studentId: b.studentId,
                  studentName: b.studentName,
                  rollNo: b.rollNo,
                  admissionNo: b.admissionNo,
                  classId: b.classId,
                  className: b.className,
                  sectionId: b.sectionId,
                  stream: b.stream,
                  confirmedManual: true,
                };
              }
              if (item.id === idB) {
                return {
                  ...item,
                  studentId: a.studentId,
                  studentName: a.studentName,
                  rollNo: a.rollNo,
                  admissionNo: a.admissionNo,
                  classId: a.classId,
                  className: a.className,
                  sectionId: a.sectionId,
                  stream: a.stream,
                  confirmedManual: true,
                };
              }
              return item;
            }),
          };
        }),

      moveStudentToSeat: (allocationId, targetRoomId, rowNum, colNum) =>
        set((s) => {
          const room = s.rooms.find((r) => r.id === targetRoomId);
          const cur = s.seatingAllocations.find((a) => a.id === allocationId);
          if (!room || !cur) return s;
          const seatLabel = `R${rowNum}-C${colNum}-S1`;
          const occupied = s.seatingAllocations.some(
            (a) =>
              a.id !== allocationId &&
              a.examId === cur.examId &&
              a.examDate === cur.examDate &&
              a.session === cur.session &&
              a.roomId === targetRoomId &&
              a.seatLabel === seatLabel
          );
          if (occupied) return s;
          return {
            seatingAllocations: s.seatingAllocations.map((a) =>
              a.id === allocationId
                ? {
                    ...a,
                    roomId: room.id,
                    roomNumber: room.roomNumber,
                    roomName: room.name,
                    rowNum,
                    colNum,
                    benchNumber: (rowNum - 1) * room.columns + colNum,
                    seatLabel,
                    confirmedManual: true,
                  }
                : a
            ),
          };
        }),

      assignInvigilator: (duty) => {
        const state = get();
        const exam = state.examinations.find((e) => e.id === duty.examId);
        if (!exam) return { ok: false, error: 'Examination not found' };
        const proposed: IInvigilatorAssignment = { ...duty, id: `inv-${Date.now()}` };
        const { conflicts } = validateExamScheduleAndInvigilation({
          exam,
          invigilators: [...state.invigilatorAssignments, proposed],
          settings: state.settings,
          teacherUnavailableDates: state.teacherUnavailableDates,
        });
        const invErrors = conflicts.filter((c) => c.severity === 'ERROR' && c.id.startsWith('inv-'));
        if (invErrors.length > 0) {
          return { ok: false, error: invErrors[0].message };
        }
        set({ invigilatorAssignments: [...state.invigilatorAssignments, proposed] });
        return { ok: true };
      },

      removeInvigilator: (dutyId) =>
        set((s) => ({
          invigilatorAssignments: s.invigilatorAssignments.filter((d) => d.id !== dutyId),
        })),

      recordAttendance: (records) =>
        set((s) => {
          const nowIso = new Date().toISOString();
          const next = [...s.attendanceRecords];
          for (const rec of records) {
            const idx = next.findIndex(
              (a) => a.examId === rec.examId && a.examDate === rec.examDate && a.studentId === rec.studentId
            );
            const full: IExamAttendanceRecord = {
              ...rec,
              id: idx >= 0 ? next[idx].id : `exatt-${rec.examId}-${rec.studentId}-${rec.examDate}`,
              markedAt: nowIso,
            };
            if (idx >= 0) next[idx] = full;
            else next.push(full);
          }
          return { attendanceRecords: next };
        }),

      upsertMarksEntry: (params) => {
        const state = get();
        const exam = state.examinations.find((e) => e.id === params.examId);
        if (!exam) return { ok: false, statusCode: 400, error: 'Examination not found' };
        const subCfg = exam.subjects.find((s) => s.id === params.subjectConfigId);
        if (!subCfg) return { ok: false, statusCode: 400, error: 'Subject configuration not found' };

        const perm = assertTeacherSubjectPermission({
          role: params.actorRole,
          teacherId: params.actorId,
          targetSubjectId: subCfg.subjectId,
          targetClassId: subCfg.classId,
          exam,
          settings: state.settings,
        });
        if (!perm.allowed) {
          return { ok: false, statusCode: 403, error: perm.error };
        }

        for (const comp of subCfg.components) {
          const val = Number(params.componentMarks[comp.key] ?? 0);
          if (Number.isNaN(val) || val < 0 || val > comp.maxMarks) {
            return {
              ok: false,
              statusCode: 400,
              error: `${comp.label} marks (${val}) exceed valid range 0-${comp.maxMarks}.`,
            };
          }
          if (!state.settings.allowDecimalMarks && !Number.isInteger(val)) {
            return { ok: false, statusCode: 400, error: `Decimal marks not enabled for ${comp.label}.` };
          }
        }

        const existing = state.marksEntries.find(
          (m) => m.examId === params.examId && m.subjectId === subCfg.subjectId && m.studentId === params.studentId
        );
        if (existing?.approvalStatus === 'LOCKED' && params.actorRole !== 'ADMIN' && params.actorRole !== 'PRINCIPAL') {
          return { ok: false, statusCode: 403, error: 'Marks are LOCKED after result publication.' };
        }

        const obtainedTotal = Object.values(params.componentMarks).reduce((a, b) => a + Number(b || 0), 0);
        const nowIso = new Date().toISOString();

        const logsToAdd: IMarksCorrectionLog[] = [];
        if (existing && (existing.status !== 'PENDING' || existing.approvalStatus !== 'DRAFT') && existing.obtainedTotal !== obtainedTotal) {
          if (!params.correctionReason?.trim()) {
            return {
              ok: false,
              statusCode: 400,
              error: 'Audit reason is required when modifying saved or approved marks.',
            };
          }
          logsToAdd.push({
            id: `corr-${Date.now()}-${params.studentId}`,
            examId: params.examId,
            studentId: params.studentId,
            studentName: params.studentName,
            subjectId: subCfg.subjectId,
            subjectName: subCfg.subjectName,
            previousValue: existing.componentMarks,
            newValue: params.componentMarks,
            previousTotal: existing.obtainedTotal,
            newTotal: obtainedTotal,
            changedBy: params.actorName,
            reason: params.correctionReason,
            timestamp: nowIso,
          });
        }

        const updated: IMarksEntry = {
          id: existing?.id || `mk-${params.examId}-${subCfg.subjectId}-${params.studentId}`,
          examId: params.examId,
          subjectConfigId: subCfg.id,
          subjectId: subCfg.subjectId,
          subjectName: subCfg.subjectName,
          classId: subCfg.classId,
          sectionId: subCfg.sectionId,
          studentId: params.studentId,
          studentName: params.studentName,
          rollNo: params.rollNo,
          componentMarks: params.componentMarks,
          obtainedTotal,
          maxTotal: subCfg.maxMarks,
          status: params.status,
          approvalStatus: existing?.approvalStatus === 'LOCKED' ? 'APPROVED' : existing?.approvalStatus || 'DRAFT',
          enteredByTeacherId: params.actorId,
          enteredByName: params.actorName,
          versionLock: (existing?.versionLock || 0) + 1,
          updatedAt: nowIso,
        };

        set((s) => ({
          marksEntries: existing
            ? s.marksEntries.map((m) => (m.id === existing.id ? updated : m))
            : [...s.marksEntries, updated],
          correctionLogs: [...logsToAdd, ...s.correctionLogs],
        }));

        return { ok: true, statusCode: 200 };
      },

      reviewSubjectMarks: ({ examId, subjectId, approvalStatus, rejectionReason }) =>
        set((s) => ({
          marksEntries: s.marksEntries.map((m) =>
            m.examId === examId && m.subjectId === subjectId
              ? {
                  ...m,
                  approvalStatus,
                  rejectionReason: rejectionReason ?? m.rejectionReason,
                  versionLock: m.versionLock + 1,
                  updatedAt: new Date().toISOString(),
                }
              : m
          ),
        })),

      calculateResultsForExam: (examId, candidates = SEED_EXAM_CANDIDATES) => {
        const state = get();
        const exam = state.examinations.find((e) => e.id === examId);
        if (!exam) return { ok: false, count: 0, error: 'Examination not found' };

        const examMarks = state.marksEntries.filter((m) => m.examId === examId);
        if (state.settings.requireMarksApprovalBeforeResult) {
          const pending = examMarks.filter((m) => m.approvalStatus !== 'APPROVED' && m.approvalStatus !== 'LOCKED');
          if (pending.length > 0 && examMarks.length > 0) {
            return {
              ok: false,
              count: 0,
              error: `${pending.length} marks entries are still unapproved. Approve all subject marks first (or disable gate in Settings).`,
            };
          }
        }

        const policy = state.calculationPolicies.find((p) => p.id === exam.calculationPolicyId) || state.calculationPolicies[0];
        const scheme = state.gradingSchemes.find((g) => g.id === exam.gradingSchemeId) || state.gradingSchemes[0];

        const nextExamResults = calculateClassResultSheet({
          exam,
          students: candidates,
          marksEntries: state.marksEntries,
          policy,
          gradingScheme: scheme,
          existingResults: state.results,
        });

        set((s) => ({
          results: [...s.results.filter((r) => r.examId !== examId), ...nextExamResults],
          examinations: s.examinations.map((e) =>
            e.id === examId ? { ...e, resultStatus: 'CALCULATED', updatedAt: new Date().toISOString() } : e
          ),
        }));

        return { ok: true, count: nextExamResults.length };
      },

      publishResultsForExam: (examId, publisherName, templateId) => {
        const state = get();
        const exam = state.examinations.find((e) => e.id === examId);
        if (!exam) return { ok: false, count: 0, error: 'Examination not found' };

        const examResults = state.results.filter((r) => r.examId === examId);
        if (examResults.length === 0) {
          return { ok: false, count: 0, error: 'Calculate class results before publishing.' };
        }

        const nowIso = new Date().toISOString();
        const tpl =
          state.reportCardTemplates.find((t) => t.id === (templateId || state.settings.defaultReportCardTemplateId)) ||
          state.reportCardTemplates[0];

        const publishedResults: IStudentExaminationResult[] = examResults.map((r) => ({
          ...r,
          approvalStatus: 'PUBLISHED',
          publishedAt: nowIso,
        }));

        const cards: IGeneratedStudentReportCard[] = publishedResults.map((r) => ({
          id: `rc-${r.examId}-${r.studentId}`,
          examId: r.examId,
          examName: r.examName,
          academicYear: r.academicYear,
          studentId: r.studentId,
          templateId: tpl.id,
          templateSnapshot: structuredClone(tpl),
          resultSnapshot: structuredClone(r),
          qrHash: `NRC-${r.rollNo}-${r.examId}`.toUpperCase(),
          generatedAt: nowIso,
          published: true,
        }));

        set((s) => ({
          results: [...s.results.filter((r) => r.examId !== examId), ...publishedResults],
          generatedReportCards: [...s.generatedReportCards.filter((c) => c.examId !== examId), ...cards],
          marksEntries: s.marksEntries.map((m) => (m.examId === examId ? { ...m, approvalStatus: 'LOCKED' } : m)),
          examinations: s.examinations.map((e) =>
            e.id === examId
              ? { ...e, status: 'PUBLISHED', resultStatus: 'PUBLISHED', publishedBy: publisherName, publishedAt: nowIso }
              : e
          ),
        }));

        return { ok: true, count: publishedResults.length };
      },

      updateStudentRemarks: (resultId, teacherRemarks, principalRemarks) =>
        set((s) => ({
          results: s.results.map((r) =>
            r.id === resultId ? { ...r, teacherRemarks, principalRemarks } : r
          ),
        })),

      upsertGradingScheme: (scheme) => {
        const check = validateGradingRanges(scheme.ranges);
        if (!check.valid) return { ok: false, errors: check.errors };
        set((s) => ({
          gradingSchemes: s.gradingSchemes.some((g) => g.id === scheme.id)
            ? s.gradingSchemes.map((g) => (g.id === scheme.id ? scheme : g))
            : [...s.gradingSchemes, scheme],
        }));
        return { ok: true, errors: [] };
      },

      upsertCalculationPolicy: (policy) =>
        set((s) => ({
          calculationPolicies: s.calculationPolicies.some((p) => p.id === policy.id)
            ? s.calculationPolicies.map((p) => (p.id === policy.id ? policy : p))
            : [...s.calculationPolicies, policy],
        })),

      upsertReportCardTemplate: (tpl) =>
        set((s) => ({
          reportCardTemplates: s.reportCardTemplates.some((t) => t.id === tpl.id)
            ? s.reportCardTemplates.map((t) => (t.id === tpl.id ? tpl : t))
            : [...s.reportCardTemplates, tpl],
        })),

      updateSettings: (patch) =>
        set((s) => ({
          settings: { ...s.settings, ...patch },
        })),

      setTeacherUnavailableDate: (teacherId, date, onLeave) =>
        set((s) => {
          const cur = s.teacherUnavailableDates[teacherId] || [];
          const next = onLeave ? Array.from(new Set([...cur, date])) : cur.filter((d) => d !== date);
          return { teacherUnavailableDates: { ...s.teacherUnavailableDates, [teacherId]: next } };
        }),
    }),
    {
      name: 'businessos-examination-store-v1',
      storage: createJSONStorage(() => createBranchScopedStorage('businessos-examination-store-v1')),
    }
  )
);
registerBranchStore(useExaminationStore);
