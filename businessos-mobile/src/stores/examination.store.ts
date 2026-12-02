import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  assertTeacherSubjectPermission,
  calculateClassResultSheet,
  generateSeatingAllocations,
  type ExamAttendanceStatus,
  type ICalculationPolicy,
  type IExamAttendanceRecord,
  type IExamination,
  type IExaminationRoom,
  type IExaminationSettings,
  type IExaminationTypeConfig,
  type IExamStudentCandidate,
  type IGradingScheme,
  type IInvigilatorAssignment,
  type IMarksCorrectionLog,
  type IMarksEntry,
  type ISeatingAllocation,
  type IStudentExaminationResult,
  type MarksApprovalStatus,
  type MarksCellStatus,
  type SeatingStrategy,
  validateInvigilationDuty,
} from '@/utils/examination-engine';

const CANDIDATES: IExamStudentCandidate[] = [
  { id: 'cstu-1', name: 'Aarav Sharma', rollNo: 'SCI-24-001', classId: 'cls-xi-sci', className: 'Class XI Science', sectionId: 'A', stream: 'SCIENCE' },
  { id: 'cstu-4', name: 'Ananya Singh', rollNo: 'SCI-24-004', classId: 'cls-xi-sci', className: 'Class XI Science', sectionId: 'A', stream: 'SCIENCE' },
  { id: 'cstu-7', name: 'Diya Joshi', rollNo: 'SCI-24-007', classId: 'cls-xi-sci', className: 'Class XI Science', sectionId: 'A', stream: 'SCIENCE' },
  { id: 'cstu-10', name: 'Ishaan Reddy', rollNo: 'SCI-24-010', classId: 'cls-xi-sci', className: 'Class XI Science', sectionId: 'A', stream: 'SCIENCE' },
  { id: 'cstu-13', name: 'Kavya Nair', rollNo: 'SCI-24-013', classId: 'cls-xi-sci', className: 'Class XI Science', sectionId: 'A', stream: 'SCIENCE' },
];

const DEFAULT_SCHEMES: IGradingScheme[] = [
  {
    id: 'gs-college-10pt',
    name: 'College 10-Point Scale',
    applicableCategories: ['HALF_YEARLY', 'UNIT_TEST', 'ANNUAL'],
    applicableStreams: ['SCIENCE', 'COMMERCE', 'ARTS'],
    applicableClasses: ['cls-xi-sci'],
    academicYear: '2026-27',
    active: true,
    ranges: [
      { id: 'r1', gradeName: 'A+', minPercentage: 90, maxPercentage: 100, gradePoint: 10, description: 'Distinction', isPass: true, remarks: 'Outstanding' },
      { id: 'r2', gradeName: 'A', minPercentage: 80, maxPercentage: 89.99, gradePoint: 9, description: 'Excellent', isPass: true, remarks: 'Honors' },
      { id: 'r3', gradeName: 'B+', minPercentage: 70, maxPercentage: 79.99, gradePoint: 8, description: 'Very Good', isPass: true, remarks: 'Strong' },
      { id: 'r4', gradeName: 'B', minPercentage: 60, maxPercentage: 69.99, gradePoint: 7, description: 'Good', isPass: true, remarks: 'Good' },
      { id: 'r5', gradeName: 'C', minPercentage: 45, maxPercentage: 59.99, gradePoint: 5, description: 'Average', isPass: true, remarks: 'Satisfactory' },
      { id: 'r6', gradeName: 'D', minPercentage: 33, maxPercentage: 44.99, gradePoint: 4, description: 'Pass', isPass: true, remarks: 'Pass' },
      { id: 'r7', gradeName: 'F', minPercentage: 0, maxPercentage: 32.99, gradePoint: 0, description: 'Fail', isPass: false, remarks: 'Re-exam' },
    ],
  },
];

const DEFAULT_POLICIES: ICalculationPolicy[] = [
  {
    id: 'pol-comp-std',
    name: 'Component Sum (Separate Theory & Practical Pass)',
    method: 'COMPONENT_WISE',
    includeOptionalSubjects: false,
    excludeExemptedFromTotal: true,
    treatAbsentAsZero: true,
    requireSeparateTheoryPracticalPass: true,
    requireInternalSeparatePass: false,
    requireAllSubjectsPass: true,
    minSubjectsToPass: 3,
    overallPassingPct: 33,
    graceMarksMax: 3,
    allowDecimalMarks: true,
    roundingMode: 'NEAREST_HALF',
  },
];

const SEED_ROOMS: IExaminationRoom[] = [
  { id: 'exrm-1', name: 'Exam Hall 101', roomNumber: 'H-101', building: 'Academic Block A', roomType: 'EXAM_HALL', rows: 4, columns: 3, seatsPerBench: 2, totalCapacity: 24, status: 'ACTIVE' },
  { id: 'exrm-2', name: 'Commerce Wing Hall 204', roomNumber: 'C-204', building: 'Academic Block B', roomType: 'REGULAR_CLASSROOM', rows: 5, columns: 3, seatsPerBench: 2, totalCapacity: 30, status: 'ACTIVE' },
  { id: 'exrm-3', name: 'Physics Practical Hall', roomNumber: 'LAB-PHY', building: 'Science Labs', roomType: 'LABORATORY', rows: 4, columns: 2, seatsPerBench: 1, totalCapacity: 8, status: 'ACTIVE' },
];

const SEED_EXAMS: IExamination[] = [
  {
    id: 'ex-hy-2026',
    name: 'Half-Yearly Examination — Oct 2026',
    code: 'HY-2026-XI',
    examTypeId: 'et-hy',
    examTypeName: 'Half-Yearly',
    category: 'HALF_YEARLY',
    academicYear: '2026-27',
    termOrSemester: 'Term 1',
    startDate: '2026-10-12',
    endDate: '2026-10-20',
    resultPublishDate: '2026-10-28',
    applicableStreams: ['SCIENCE'],
    applicableClassIds: ['cls-xi-sci'],
    applicableSections: ['A'],
    eligibleStudentIds: CANDIDATES.map((c) => c.id),
    gradingSchemeId: 'gs-college-10pt',
    calculationPolicyId: 'pol-comp-std',
    status: 'EVALUATION',
    timetableStatus: 'PUBLISHED',
    resultStatus: 'CALCULATED',
    subjects: [
      {
        id: 'exsub-hy-phy',
        subjectId: 'sub-phy',
        subjectName: 'Physics',
        subjectCode: 'PHY',
        classId: 'cls-xi-sci',
        sectionId: 'A',
        stream: 'SCIENCE',
        maxMarks: 100,
        passingMarks: 33,
        components: [
          { key: 'THEORY', label: 'Theory', maxMarks: 70, passingMarks: 23, weightagePct: 70 },
          { key: 'PRACTICAL', label: 'Practical', maxMarks: 20, passingMarks: 7, weightagePct: 20 },
          { key: 'INTERNAL', label: 'Internal', maxMarks: 10, passingMarks: 3, weightagePct: 10 },
        ],
        examDate: '2026-10-12',
        startTime: '09:00',
        endTime: '12:00',
        durationMin: 180,
        teacherId: 'tch-1',
        teacherName: 'Dr. Marcus Sterling',
        roomId: 'exrm-1',
        roomName: 'H-101',
      },
      {
        id: 'exsub-hy-chem',
        subjectId: 'sub-chem',
        subjectName: 'Chemistry',
        subjectCode: 'CHM',
        classId: 'cls-xi-sci',
        sectionId: 'A',
        stream: 'SCIENCE',
        maxMarks: 100,
        passingMarks: 33,
        components: [
          { key: 'THEORY', label: 'Theory', maxMarks: 70, passingMarks: 23, weightagePct: 70 },
          { key: 'PRACTICAL', label: 'Practical', maxMarks: 20, passingMarks: 7, weightagePct: 20 },
          { key: 'INTERNAL', label: 'Internal', maxMarks: 10, passingMarks: 3, weightagePct: 10 },
        ],
        examDate: '2026-10-14',
        startTime: '09:00',
        endTime: '12:00',
        durationMin: 180,
        teacherId: 'tch-2',
        teacherName: 'Dr. Harrison Wells',
        roomId: 'exrm-1',
        roomName: 'H-101',
      },
      {
        id: 'exsub-hy-math',
        subjectId: 'sub-math',
        subjectName: 'Mathematics',
        subjectCode: 'MTH',
        classId: 'cls-xi-sci',
        sectionId: 'A',
        stream: 'SCIENCE',
        maxMarks: 100,
        passingMarks: 33,
        components: [
          { key: 'THEORY', label: 'Theory', maxMarks: 80, passingMarks: 27, weightagePct: 80 },
          { key: 'INTERNAL', label: 'Internal', maxMarks: 20, passingMarks: 6, weightagePct: 20 },
        ],
        examDate: '2026-10-16',
        startTime: '09:00',
        endTime: '12:00',
        durationMin: 180,
        teacherId: 'tch-5',
        teacherName: 'Prof. Hannah Alvarez',
        roomId: 'exrm-1',
        roomName: 'H-101',
      },
    ],
  },
];

const INITIAL_SEATING = generateSeatingAllocations({
  examId: 'ex-hy-2026',
  examDate: '2026-10-12',
  session: 'MORNING',
  candidates: CANDIDATES,
  rooms: SEED_ROOMS,
  strategy: 'ROLL_SEQUENTIAL',
  emptySeatSpacing: 1,
}).allocations;

const INITIAL_MARKS: IMarksEntry[] = [
  { id: 'mk-1', examId: 'ex-hy-2026', subjectConfigId: 'exsub-hy-phy', subjectId: 'sub-phy', subjectName: 'Physics', classId: 'cls-xi-sci', sectionId: 'A', studentId: 'cstu-1', studentName: 'Aarav Sharma', rollNo: 'SCI-24-001', componentMarks: { THEORY: 64, PRACTICAL: 19, INTERNAL: 10 }, obtainedTotal: 93, maxTotal: 100, status: 'ENTERED', approvalStatus: 'APPROVED', enteredByTeacherId: 'tch-1', enteredByName: 'Dr. Marcus Sterling', updatedAt: '2026-10-21T12:00:00Z' },
  { id: 'mk-2', examId: 'ex-hy-2026', subjectConfigId: 'exsub-hy-phy', subjectId: 'sub-phy', subjectName: 'Physics', classId: 'cls-xi-sci', sectionId: 'A', studentId: 'cstu-4', studentName: 'Ananya Singh', rollNo: 'SCI-24-004', componentMarks: { THEORY: 58, PRACTICAL: 18, INTERNAL: 9 }, obtainedTotal: 85, maxTotal: 100, status: 'ENTERED', approvalStatus: 'APPROVED', enteredByTeacherId: 'tch-1', enteredByName: 'Dr. Marcus Sterling', updatedAt: '2026-10-21T12:00:00Z' },
  { id: 'mk-3', examId: 'ex-hy-2026', subjectConfigId: 'exsub-hy-chem', subjectId: 'sub-chem', subjectName: 'Chemistry', classId: 'cls-xi-sci', sectionId: 'A', studentId: 'cstu-1', studentName: 'Aarav Sharma', rollNo: 'SCI-24-001', componentMarks: { THEORY: 61, PRACTICAL: 18, INTERNAL: 9 }, obtainedTotal: 88, maxTotal: 100, status: 'ENTERED', approvalStatus: 'APPROVED', enteredByTeacherId: 'tch-2', enteredByName: 'Dr. Harrison Wells', updatedAt: '2026-10-21T12:00:00Z' },
  { id: 'mk-4', examId: 'ex-hy-2026', subjectConfigId: 'exsub-hy-math', subjectId: 'sub-math', subjectName: 'Mathematics', classId: 'cls-xi-sci', sectionId: 'A', studentId: 'cstu-1', studentName: 'Aarav Sharma', rollNo: 'SCI-24-001', componentMarks: { THEORY: 76, INTERNAL: 19 }, obtainedTotal: 95, maxTotal: 100, status: 'ENTERED', approvalStatus: 'APPROVED', enteredByTeacherId: 'tch-5', enteredByName: 'Prof. Hannah Alvarez', updatedAt: '2026-10-21T12:00:00Z' },
];

const INITIAL_RESULTS = calculateClassResultSheet({
  exam: SEED_EXAMS[0],
  students: CANDIDATES,
  marksEntries: INITIAL_MARKS,
  policy: DEFAULT_POLICIES[0],
  gradingScheme: DEFAULT_SCHEMES[0],
}).map((r) =>
  r.studentId === 'cstu-1' ? { ...r, approvalStatus: 'PUBLISHED' as const, publishedAt: '2026-10-21T15:00:00Z' } : r
);

interface MobileExamState {
  examTypes: IExaminationTypeConfig[];
  examinations: IExamination[];
  rooms: IExaminationRoom[];
  seatingAllocations: ISeatingAllocation[];
  invigilators: IInvigilatorAssignment[];
  attendanceRecords: IExamAttendanceRecord[];
  marksEntries: IMarksEntry[];
  correctionLogs: IMarksCorrectionLog[];
  results: IStudentExaminationResult[];
  gradingSchemes: IGradingScheme[];
  calculationPolicies: ICalculationPolicy[];
  settings: IExaminationSettings;
  candidates: IExamStudentCandidate[];
  activeExamId: string;

  setActiveExamId: (id: string) => void;
  createExamination: (params: { name: string; code: string; category: IExaminationTypeConfig['category']; startDate: string; endDate: string }) => void;
  generateSeating: (examId: string, strategy: SeatingStrategy, spacing: number) => { allocated: number; unallocated: number };
  assignInvigilator: (duty: Omit<IInvigilatorAssignment, 'id'>) => { ok: boolean; error?: string };
  recordAttendance: (examId: string, examDate: string, roomId: string, stu: ISeatingAllocation, status: ExamAttendanceStatus) => void;
  upsertMark: (params: {
    actorRole: 'ADMIN' | 'TEACHER';
    actorId: string;
    actorName: string;
    examId: string;
    subjectConfigId: string;
    studentId: string;
    componentMarks: Record<string, number>;
    status: MarksCellStatus;
    reason?: string;
  }) => { ok: boolean; error?: string };
  approveSubjectMarks: (examId: string, subjectId: string, approvalStatus: MarksApprovalStatus) => void;
  calculateAndPublish: (examId: string, publishNow: boolean) => number;
  updateSettings: (patch: Partial<IExaminationSettings>) => void;
}

export const useExaminationMobileStore = create<MobileExamState>()(
  persist(
    (set, get) => ({
      examTypes: [
        { id: 'et-class', name: 'Class Test', shortCode: 'CT', description: 'Classroom check', category: 'CLASS_TEST', defaultMaxMarks: 25, defaultPassingMarks: 9, defaultComponents: [{ key: 'WRITTEN', label: 'Written', maxMarks: 25, passingMarks: 9, weightagePct: 100 }], active: true },
        { id: 'et-hy', name: 'Half-Yearly', shortCode: 'HY', description: 'Mid-session major exam', category: 'HALF_YEARLY', defaultMaxMarks: 100, defaultPassingMarks: 33, defaultComponents: [{ key: 'THEORY', label: 'Theory', maxMarks: 70, passingMarks: 23, weightagePct: 70 }, { key: 'PRACTICAL', label: 'Practical', maxMarks: 20, passingMarks: 7, weightagePct: 20 }, { key: 'INTERNAL', label: 'Internal', maxMarks: 10, passingMarks: 3, weightagePct: 10 }], active: true },
        { id: 'et-ann', name: 'Annual Exam', shortCode: 'ANN', description: 'Year-end exam', category: 'ANNUAL', defaultMaxMarks: 100, defaultPassingMarks: 33, defaultComponents: [{ key: 'THEORY', label: 'Theory', maxMarks: 80, passingMarks: 27, weightagePct: 80 }, { key: 'INTERNAL', label: 'Internal', maxMarks: 20, passingMarks: 6, weightagePct: 20 }], active: true },
      ],
      examinations: SEED_EXAMS,
      rooms: SEED_ROOMS,
      seatingAllocations: INITIAL_SEATING,
      invigilators: [
        { id: 'inv-1', examId: 'ex-hy-2026', examDate: '2026-10-12', session: 'MORNING', subjectId: 'sub-phy', subjectName: 'Physics', roomId: 'exrm-1', roomNumber: 'H-101', mainInvigilatorId: 'tch-4', mainInvigilatorName: 'Julian Henderson', reportingTime: '08:40', dutyStartTime: '09:00', dutyEndTime: '12:00', status: 'CONFIRMED' },
      ],
      attendanceRecords: [],
      marksEntries: INITIAL_MARKS,
      correctionLogs: [],
      results: INITIAL_RESULTS,
      gradingSchemes: DEFAULT_SCHEMES,
      calculationPolicies: DEFAULT_POLICIES,
      settings: {
        allowDecimalMarks: true,
        allowMixedClassSeating: true,
        allowSubjectTeacherInvigilateOwnSubject: false,
        requireMarksApprovalBeforeResult: false,
        requirePrincipalApprovalToPublish: true,
        showRankOnReportCard: true,
        subjectTeacherPermissions: {
          'tch-1': { subjectIds: ['sub-phy'], classIds: ['cls-xi-sci'] },
          'tch-2': { subjectIds: ['sub-chem'], classIds: ['cls-xi-sci'] },
          'tch-5': { subjectIds: ['sub-math'], classIds: ['cls-xi-sci'] },
        },
      },
      candidates: CANDIDATES,
      activeExamId: 'ex-hy-2026',

      setActiveExamId: (id) => set({ activeExamId: id }),

      createExamination: (params) =>
        set((s) => {
          const exam: IExamination = {
            id: `ex-${Date.now()}`,
            name: params.name,
            code: params.code.toUpperCase(),
            examTypeId: 'et-hy',
            examTypeName: params.category.replace('_', ' '),
            category: params.category,
            academicYear: '2026-27',
            termOrSemester: 'Term 2',
            startDate: params.startDate,
            endDate: params.endDate,
            resultPublishDate: params.endDate,
            applicableStreams: ['SCIENCE'],
            applicableClassIds: ['cls-xi-sci'],
            applicableSections: ['A'],
            eligibleStudentIds: CANDIDATES.map((c) => c.id),
            gradingSchemeId: 'gs-college-10pt',
            calculationPolicyId: 'pol-comp-std',
            status: 'SCHEDULED',
            timetableStatus: 'PUBLISHED',
            resultStatus: 'PENDING',
            subjects: s.examinations[0]?.subjects.map((sub) => ({ ...sub, id: `sub-${Date.now()}-${sub.subjectId}`, examDate: params.startDate })) || [],
          };
          return { examinations: [exam, ...s.examinations], activeExamId: exam.id };
        }),

      generateSeating: (examId, strategy, spacing) => {
        const s = get();
        const exam = s.examinations.find((e) => e.id === examId);
        const date = exam?.subjects[0]?.examDate || '2026-10-12';
        const res = generateSeatingAllocations({
          examId,
          examDate: date,
          session: 'MORNING',
          candidates: s.candidates,
          rooms: s.rooms,
          strategy,
          emptySeatSpacing: spacing,
          avoidConsecutiveSameClass: true,
        });
        set({
          seatingAllocations: [...s.seatingAllocations.filter((a) => a.examId !== examId), ...res.allocations],
        });
        return { allocated: res.allocations.length, unallocated: res.unallocatedStudents.length };
      },

      assignInvigilator: (duty) => {
        const s = get();
        const exam = s.examinations.find((e) => e.id === duty.examId);
        if (!exam) return { ok: false, error: 'Exam not found' };
        const proposed: IInvigilatorAssignment = { ...duty, id: `inv-${Date.now()}` };
        const err = validateInvigilationDuty({ exam, existing: s.invigilators, proposed, settings: s.settings });
        if (err) return { ok: false, error: err };
        set({ invigilators: [...s.invigilators, proposed] });
        return { ok: true };
      },

      recordAttendance: (examId, examDate, roomId, stu, status) =>
        set((s) => {
          const filtered = s.attendanceRecords.filter((a) => !(a.examId === examId && a.studentId === stu.studentId && a.examDate === examDate));
          return {
            attendanceRecords: [
              ...filtered,
              {
                id: `att-${examId}-${stu.studentId}`,
                examId,
                examDate,
                roomId,
                studentId: stu.studentId,
                studentName: stu.studentName,
                rollNo: stu.rollNo,
                seatLabel: stu.seatLabel,
                status,
                markedAt: new Date().toISOString(),
              },
            ],
          };
        }),

      upsertMark: (params) => {
        const s = get();
        const exam = s.examinations.find((e) => e.id === params.examId);
        const subCfg = exam?.subjects.find((x) => x.id === params.subjectConfigId);
        const stu = s.candidates.find((c) => c.id === params.studentId);
        if (!exam || !subCfg || !stu) return { ok: false, error: 'Exam, subject, or student missing.' };

        const perm = assertTeacherSubjectPermission({
          role: params.actorRole,
          teacherId: params.actorId,
          subjectId: subCfg.subjectId,
          classId: subCfg.classId,
          exam,
          settings: s.settings,
        });
        if (!perm.allowed) return { ok: false, error: perm.error };

        for (const c of subCfg.components) {
          const val = Number(params.componentMarks[c.key] ?? 0);
          if (Number.isNaN(val) || val < 0 || val > c.maxMarks) {
            return { ok: false, error: `${c.label} marks must be 0-${c.maxMarks}` };
          }
        }
        const total = Object.values(params.componentMarks).reduce((a, b) => a + b, 0);
        const existing = s.marksEntries.find((m) => m.examId === params.examId && m.subjectId === subCfg.subjectId && m.studentId === params.studentId);
        const newLogs: IMarksCorrectionLog[] = [];
        if (existing && existing.obtainedTotal !== total) {
          newLogs.push({
            id: `corr-${Date.now()}`,
            examId: params.examId,
            studentId: params.studentId,
            studentName: stu.name,
            subjectName: subCfg.subjectName,
            previousTotal: existing.obtainedTotal,
            newTotal: total,
            changedBy: params.actorName,
            reason: params.reason || 'Marks sheet adjustment',
            timestamp: new Date().toISOString(),
          });
        }
        const updated: IMarksEntry = {
          id: existing?.id || `mk-${Date.now()}`,
          examId: params.examId,
          subjectConfigId: subCfg.id,
          subjectId: subCfg.subjectId,
          subjectName: subCfg.subjectName,
          classId: subCfg.classId,
          sectionId: subCfg.sectionId,
          studentId: stu.id,
          studentName: stu.name,
          rollNo: stu.rollNo,
          componentMarks: params.componentMarks,
          obtainedTotal: total,
          maxTotal: subCfg.maxMarks,
          status: params.status,
          approvalStatus: existing?.approvalStatus || 'DRAFT',
          enteredByTeacherId: params.actorId,
          enteredByName: params.actorName,
          updatedAt: new Date().toISOString(),
        };
        set({
          marksEntries: existing ? s.marksEntries.map((m) => (m.id === existing.id ? updated : m)) : [...s.marksEntries, updated],
          correctionLogs: [...newLogs, ...s.correctionLogs],
        });
        return { ok: true };
      },

      approveSubjectMarks: (examId, subjectId, approvalStatus) =>
        set((s) => ({
          marksEntries: s.marksEntries.map((m) => (m.examId === examId && m.subjectId === subjectId ? { ...m, approvalStatus } : m)),
        })),

      calculateAndPublish: (examId, publishNow) => {
        const s = get();
        const exam = s.examinations.find((e) => e.id === examId);
        if (!exam) return 0;
        const next = calculateClassResultSheet({
          exam,
          students: s.candidates,
          marksEntries: s.marksEntries,
          policy: s.calculationPolicies[0],
          gradingScheme: s.gradingSchemes[0],
          existingResults: s.results,
        }).map((r) => (publishNow ? { ...r, approvalStatus: 'PUBLISHED' as const, publishedAt: new Date().toISOString() } : r));

        set({
          results: [...s.results.filter((r) => r.examId !== examId), ...next],
          examinations: s.examinations.map((e) =>
            e.id === examId ? { ...e, resultStatus: publishNow ? 'PUBLISHED' : 'CALCULATED', status: publishNow ? 'PUBLISHED' : e.status } : e
          ),
        });
        return next.length;
      },

      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
    }),
    {
      name: 'businessos-mobile-exam-v1',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
