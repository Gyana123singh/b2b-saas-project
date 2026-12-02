export type ExaminationCategory =
  | 'CLASS_TEST'
  | 'MONTHLY_TEST'
  | 'UNIT_TEST'
  | 'HALF_YEARLY'
  | 'ANNUAL'
  | 'PRACTICAL'
  | 'INTERNAL_ASSESSMENT'
  | 'PRE_BOARD'
  | 'MODEL_EXAM'
  | 'CUSTOM';

export type ExaminationStatus =
  | 'DRAFT'
  | 'SCHEDULED'
  | 'ONGOING'
  | 'EVALUATION'
  | 'VERIFIED'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'ARCHIVED';

export type ExamRoomType = 'REGULAR_CLASSROOM' | 'EXAM_HALL' | 'LABORATORY' | 'SPECIAL_ROOM' | 'ACCESSIBLE_ROOM' | 'RESERVED';
export type SeatingStrategy = 'ROLL_SEQUENTIAL' | 'CLASS_WISE' | 'SECTION_WISE' | 'MIXED_CLASS' | 'STREAM_WISE' | 'RANDOM' | 'CUSTOM_MANUAL';
export type ExamAttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'MEDICAL_LEAVE' | 'APPROVED_ABSENCE' | 'MALPRACTICE';
export type MarksCellStatus = 'PENDING' | 'ENTERED' | 'ABSENT' | 'EXEMPTED' | 'WITHHELD' | 'MALPRACTICE' | 'NOT_APPLICABLE';
export type MarksApprovalStatus = 'DRAFT' | 'SUBMITTED' | 'CORRECTION_REQUESTED' | 'APPROVED' | 'REJECTED' | 'LOCKED';
export type CalculationMethod = 'SIMPLE_SUM' | 'WEIGHTED_SUM' | 'PERCENTAGE_CONVERSION' | 'COMPONENT_WISE' | 'BEST_OF_N' | 'AVERAGE' | 'CUSTOM';

export interface IAssessmentComponentConfig {
  key: string;
  label: string;
  maxMarks: number;
  passingMarks: number;
  weightagePct: number;
  optional?: boolean;
}

export interface IGradeRange {
  id: string;
  gradeName: string;
  minPercentage: number;
  maxPercentage: number;
  gradePoint: number;
  description: string;
  isPass: boolean;
  remarks: string;
}

export interface IGradingScheme {
  id: string;
  name: string;
  applicableCategories: ExaminationCategory[];
  applicableStreams: string[];
  applicableClasses: string[];
  academicYear: string;
  ranges: IGradeRange[];
  active: boolean;
}

export interface ICalculationPolicy {
  id: string;
  name: string;
  method: CalculationMethod;
  bestOfCount?: number;
  includeOptionalSubjects: boolean;
  excludeExemptedFromTotal: boolean;
  treatAbsentAsZero: boolean;
  requireSeparateTheoryPracticalPass: boolean;
  requireInternalSeparatePass: boolean;
  requireAllSubjectsPass: boolean;
  minSubjectsToPass: number;
  overallPassingPct: number;
  graceMarksMax: number;
  allowDecimalMarks: boolean;
  roundingMode: 'NEAREST_HALF' | 'ROUND_UP' | 'ROUND_DOWN' | 'EXACT_2DP';
}

export interface IExaminationTypeConfig {
  id: string;
  name: string;
  shortCode: string;
  description: string;
  category: ExaminationCategory;
  defaultMaxMarks: number;
  defaultPassingMarks: number;
  defaultComponents: IAssessmentComponentConfig[];
  active: boolean;
}

export interface IExamSubjectConfig {
  id: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  classId: string;
  sectionId: string;
  stream: string;
  isOptional?: boolean;
  maxMarks: number;
  passingMarks: number;
  components: IAssessmentComponentConfig[];
  examDate: string;
  startTime: string;
  endTime: string;
  durationMin: number;
  teacherId?: string;
  teacherName?: string;
  roomId?: string;
  roomName?: string;
}

export interface IExamination {
  id: string;
  name: string;
  code: string;
  examTypeId: string;
  examTypeName: string;
  category: ExaminationCategory;
  academicYear: string;
  termOrSemester: string;
  startDate: string;
  endDate: string;
  resultPublishDate: string;
  applicableStreams: string[];
  applicableClassIds: string[];
  applicableSections: string[];
  eligibleStudentIds: string[];
  subjects: IExamSubjectConfig[];
  gradingSchemeId: string;
  calculationPolicyId: string;
  status: ExaminationStatus;
  timetableStatus: 'DRAFT' | 'APPROVED' | 'PUBLISHED';
  resultStatus: 'PENDING' | 'CALCULATED' | 'APPROVED' | 'PUBLISHED';
}

export interface IExaminationRoom {
  id: string;
  name: string;
  roomNumber: string;
  building: string;
  roomType: ExamRoomType;
  rows: number;
  columns: number;
  seatsPerBench: number;
  totalCapacity: number;
  status: 'ACTIVE' | 'MAINTENANCE' | 'INACTIVE';
}

export interface ISeatingAllocation {
  id: string;
  examId: string;
  examDate: string;
  session: string;
  roomId: string;
  roomNumber: string;
  roomName: string;
  rowNum: number;
  colNum: number;
  benchNumber: number;
  seatLabel: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  classId: string;
  className: string;
  sectionId: string;
  stream: string;
  confirmedManual?: boolean;
}

export interface IInvigilatorAssignment {
  id: string;
  examId: string;
  examDate: string;
  session: string;
  subjectId: string;
  subjectName: string;
  roomId: string;
  roomNumber: string;
  mainInvigilatorId: string;
  mainInvigilatorName: string;
  assistantInvigilatorId?: string;
  assistantInvigilatorName?: string;
  reportingTime: string;
  dutyStartTime: string;
  dutyEndTime: string;
  status: 'ASSIGNED' | 'CONFIRMED' | 'SUBSTITUTED' | 'CANCELLED';
}

export interface IExamAttendanceRecord {
  id: string;
  examId: string;
  examDate: string;
  roomId: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  seatLabel: string;
  status: ExamAttendanceStatus;
  markedAt: string;
}

export interface IMarksEntry {
  id: string;
  examId: string;
  subjectConfigId: string;
  subjectId: string;
  subjectName: string;
  classId: string;
  sectionId: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  componentMarks: Record<string, number>;
  obtainedTotal: number;
  maxTotal: number;
  status: MarksCellStatus;
  approvalStatus: MarksApprovalStatus;
  enteredByTeacherId: string;
  enteredByName: string;
  updatedAt: string;
}

export interface IMarksCorrectionLog {
  id: string;
  examId: string;
  studentId: string;
  studentName: string;
  subjectName: string;
  previousTotal: number;
  newTotal: number;
  changedBy: string;
  reason: string;
  timestamp: string;
}

export interface ISubjectCalculatedResult {
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  isOptional?: boolean;
  status: MarksCellStatus;
  componentMarks: Record<string, number>;
  componentConfigs: IAssessmentComponentConfig[];
  obtainedMarks: number;
  maxMarks: number;
  percentage: number;
  passingMarks: number;
  isPass: boolean;
  grade: string;
  gradePoint: number;
}

export interface IStudentExaminationResult {
  id: string;
  examId: string;
  examName: string;
  academicYear: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  classId: string;
  className: string;
  sectionId: string;
  stream: string;
  subjectResults: ISubjectCalculatedResult[];
  totalObtained: number;
  totalMax: number;
  overallPercentage: number;
  overallGrade: string;
  overallGradePoint: number;
  subjectsPassed: number;
  subjectsFailed: number;
  overallResult: 'PASS' | 'FAIL' | 'COMPARTMENT' | 'ABSENT' | 'WITHHELD';
  rank?: number;
  teacherRemarks: string;
  principalRemarks: string;
  appliedPolicySnapshot: ICalculationPolicy;
  appliedGradingSnapshot: IGradingScheme;
  approvalStatus: 'PROVISIONAL' | 'VERIFIED' | 'APPROVED' | 'PUBLISHED' | 'LOCKED';
  publishedAt?: string;
}

export interface IExaminationSettings {
  allowDecimalMarks: boolean;
  allowMixedClassSeating: boolean;
  allowSubjectTeacherInvigilateOwnSubject: boolean;
  requireMarksApprovalBeforeResult: boolean;
  requirePrincipalApprovalToPublish: boolean;
  showRankOnReportCard: boolean;
  subjectTeacherPermissions: Record<string, { subjectIds: string[]; classIds: string[] }>;
}

export interface IExamStudentCandidate {
  id: string;
  name: string;
  rollNo: string;
  classId: string;
  className: string;
  sectionId: string;
  stream: string;
}

function toMins(hhmm: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec((hhmm || '').trim());
  if (!m) return -1;
  return Number(m[1]) * 60 + Number(m[2]);
}

function timesOverlap(s1: string, e1: string, s2: string, e2: string): boolean {
  const a1 = toMins(s1);
  const b1 = toMins(e1);
  const a2 = toMins(s2);
  const b2 = toMins(e2);
  return a1 >= 0 && b1 > a1 && a2 >= 0 && b2 > a2 && a1 < b2 && a2 < b1;
}

export function validateGradingRanges(ranges: IGradeRange[]): { valid: boolean; errors: string[] } {
  const sorted = [...ranges].sort((a, b) => a.minPercentage - b.minPercentage);
  const errors: string[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const cur = sorted[i];
    if (cur.minPercentage > cur.maxPercentage) errors.push(`Grade ${cur.gradeName}: min > max`);
    if (i > 0) {
      const prev = sorted[i - 1];
      if (cur.minPercentage <= prev.maxPercentage) errors.push(`Overlap: ${prev.gradeName} & ${cur.gradeName}`);
    }
  }
  return { valid: errors.length === 0, errors };
}

export function resolveGradeForPct(pct: number, scheme: IGradingScheme): IGradeRange {
  const sorted = [...scheme.ranges].sort((a, b) => b.minPercentage - a.minPercentage);
  return (
    sorted.find((r) => pct >= r.minPercentage && pct <= r.maxPercentage + 0.001) ||
    sorted[sorted.length - 1]
  );
}

export function generateSeatingAllocations(params: {
  examId: string;
  examDate: string;
  session: string;
  candidates: IExamStudentCandidate[];
  rooms: IExaminationRoom[];
  strategy: SeatingStrategy;
  emptySeatSpacing?: number;
  avoidConsecutiveSameClass?: boolean;
}): {
  allocations: ISeatingAllocation[];
  unallocatedStudents: IExamStudentCandidate[];
} {
  const { examId, examDate, session, candidates, rooms, strategy, emptySeatSpacing = 0, avoidConsecutiveSameClass = false } = params;
  const queue = [...candidates].sort((a, b) =>
    strategy === 'CLASS_WISE'
      ? a.classId.localeCompare(b.classId) || a.rollNo.localeCompare(b.rollNo)
      : a.rollNo.localeCompare(b.rollNo)
  );
  const activeRooms = rooms.filter((r) => r.status === 'ACTIVE');
  const allocations: ISeatingAllocation[] = [];
  const assignedIds = new Set<string>();

  for (const room of activeRooms) {
    let assignedInRoom = 0;
    let lastCls = '';
    const step = 1 + Math.max(0, emptySeatSpacing);
    for (let r = 1; r <= room.rows && queue.length > 0 && assignedInRoom < room.totalCapacity; r++) {
      for (let c = 1; c <= room.columns && queue.length > 0 && assignedInRoom < room.totalCapacity; c += step) {
        for (let s = 1; s <= Math.max(1, room.seatsPerBench) && queue.length > 0 && assignedInRoom < room.totalCapacity; s++) {
          let idx = 0;
          if (avoidConsecutiveSameClass && lastCls) {
            const diff = queue.findIndex((x) => `${x.classId}:${x.sectionId}` !== lastCls);
            if (diff >= 0) idx = diff;
          }
          const stu = queue.splice(idx, 1)[0];
          if (!stu || assignedIds.has(stu.id)) continue;
          assignedIds.add(stu.id);
          lastCls = `${stu.classId}:${stu.sectionId}`;
          assignedInRoom++;
          allocations.push({
            id: `seat-${examId}-${room.id}-R${r}-C${c}-S${s}`,
            examId,
            examDate,
            session,
            roomId: room.id,
            roomNumber: room.roomNumber,
            roomName: room.name,
            rowNum: r,
            colNum: c,
            benchNumber: (r - 1) * room.columns + c,
            seatLabel: `R${r}-C${c}-S${s}`,
            studentId: stu.id,
            studentName: stu.name,
            rollNo: stu.rollNo,
            classId: stu.classId,
            className: stu.className,
            sectionId: stu.sectionId,
            stream: stu.stream,
          });
        }
      }
    }
  }
  return { allocations, unallocatedStudents: queue };
}

export function validateInvigilationDuty(params: {
  exam: IExamination;
  existing: IInvigilatorAssignment[];
  proposed: IInvigilatorAssignment;
  settings: IExaminationSettings;
}): string | null {
  const { exam, existing, proposed, settings } = params;
  if (!settings.allowSubjectTeacherInvigilateOwnSubject) {
    const paper = exam.subjects.find((s) => s.subjectId === proposed.subjectId);
    if (paper && paper.teacherId === proposed.mainInvigilatorId) {
      return `Blocked: ${paper.teacherName} cannot invigilate their own subject (${proposed.subjectName}).`;
    }
  }
  const clash = existing.find(
    (d) =>
      d.examDate === proposed.examDate &&
      (d.mainInvigilatorId === proposed.mainInvigilatorId || d.assistantInvigilatorId === proposed.mainInvigilatorId) &&
      timesOverlap(d.dutyStartTime, d.dutyEndTime, proposed.dutyStartTime, proposed.dutyEndTime)
  );
  if (clash) {
    return `Blocked: ${proposed.mainInvigilatorName} already assigned to Room ${clash.roomNumber} during this window.`;
  }
  return null;
}

export function assertTeacherSubjectPermission(params: {
  role: 'ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT';
  teacherId: string;
  subjectId: string;
  classId: string;
  exam: IExamination;
  settings: IExaminationSettings;
}): { allowed: boolean; error?: string } {
  if (params.role === 'ADMIN') return { allowed: true };
  if (params.role !== 'TEACHER') return { allowed: false, error: 'Only faculty or administrators can enter marks.' };
  const onExam = params.exam.subjects.some(
    (s) => s.subjectId === params.subjectId && s.classId === params.classId && s.teacherId === params.teacherId
  );
  const grant = params.settings.subjectTeacherPermissions[params.teacherId];
  const inSettings = Boolean(grant?.subjectIds.includes(params.subjectId) && grant?.classIds.includes(params.classId));
  if (!onExam && !inSettings) {
    return { allowed: false, error: `Access denied: Not authorized for this subject/class paper.` };
  }
  return { allowed: true };
}

export function calculateClassResultSheet(params: {
  exam: IExamination;
  students: IExamStudentCandidate[];
  marksEntries: IMarksEntry[];
  policy: ICalculationPolicy;
  gradingScheme: IGradingScheme;
  existingResults?: IStudentExaminationResult[];
}): IStudentExaminationResult[] {
  const { exam, students, marksEntries, policy, gradingScheme, existingResults = [] } = params;
  const rows: IStudentExaminationResult[] = students.map((stu): IStudentExaminationResult => {
    const prev = existingResults.find((r) => r.examId === exam.id && r.studentId === stu.id);
    if (prev && (prev.approvalStatus === 'PUBLISHED' || prev.approvalStatus === 'LOCKED')) return prev;

    const studentSubjects = exam.subjects.filter((s) => s.classId === stu.classId);
    const subjectResults: ISubjectCalculatedResult[] = [];
    let totalObtained = 0;
    let totalMax = 0;
    let passed = 0;
    let failed = 0;

    for (const subCfg of studentSubjects) {
      const entry = marksEntries.find((m) => m.examId === exam.id && m.studentId === stu.id && m.subjectId === subCfg.subjectId);
      const status = entry?.status || 'PENDING';
      const compMap = entry?.componentMarks || {};
      let sum = 0;
      let compPass = true;
      for (const c of subCfg.components) {
        const val = Number(compMap[c.key] ?? 0);
        sum += val;
        if (policy.requireSeparateTheoryPracticalPass && (c.key === 'THEORY' || c.key === 'PRACTICAL') && val < c.passingMarks) {
          compPass = false;
        }
      }
      if (status === 'EXEMPTED') {
        subjectResults.push({
          subjectId: subCfg.subjectId,
          subjectName: subCfg.subjectName,
          subjectCode: subCfg.subjectCode,
          status,
          componentMarks: compMap,
          componentConfigs: subCfg.components,
          obtainedMarks: 0,
          maxMarks: subCfg.maxMarks,
          percentage: 0,
          passingMarks: subCfg.passingMarks,
          isPass: true,
          grade: 'EX',
          gradePoint: 0,
        });
        continue;
      }
      const eff = status === 'ABSENT' ? 0 : sum;
      const pct = subCfg.maxMarks > 0 ? Number(((eff / subCfg.maxMarks) * 100).toFixed(1)) : 0;
      const isPass = status !== 'ABSENT' && eff >= subCfg.passingMarks && compPass;
      if (isPass) passed++;
      else if (!subCfg.isOptional) failed++;
      totalObtained += eff;
      totalMax += subCfg.maxMarks;
      const gradeObj = resolveGradeForPct(pct, gradingScheme);
      subjectResults.push({
        subjectId: subCfg.subjectId,
        subjectName: subCfg.subjectName,
        subjectCode: subCfg.subjectCode,
        isOptional: subCfg.isOptional,
        status,
        componentMarks: compMap,
        componentConfigs: subCfg.components,
        obtainedMarks: eff,
        maxMarks: subCfg.maxMarks,
        percentage: pct,
        passingMarks: subCfg.passingMarks,
        isPass,
        grade: gradeObj.gradeName,
        gradePoint: gradeObj.gradePoint,
      });
    }

    const overallPercentage = totalMax > 0 ? Number(((totalObtained / totalMax) * 100).toFixed(1)) : 0;
    const gObj = resolveGradeForPct(overallPercentage, gradingScheme);
    const overallResult =
      failed > 0 || overallPercentage < policy.overallPassingPct || passed < Math.min(policy.minSubjectsToPass, studentSubjects.length)
        ? 'FAIL'
        : 'PASS';

    return {
      id: `res-${exam.id}-${stu.id}`,
      examId: exam.id,
      examName: exam.name,
      academicYear: exam.academicYear,
      studentId: stu.id,
      studentName: stu.name,
      rollNo: stu.rollNo,
      classId: stu.classId,
      className: stu.className,
      sectionId: stu.sectionId,
      stream: stu.stream,
      subjectResults,
      totalObtained,
      totalMax,
      overallPercentage,
      overallGrade: gObj.gradeName,
      overallGradePoint: gObj.gradePoint,
      subjectsPassed: passed,
      subjectsFailed: failed,
      overallResult,
      teacherRemarks: prev?.teacherRemarks || (overallResult === 'PASS' ? 'Consistent academic performance.' : 'Needs remedial mentoring.'),
      principalRemarks: prev?.principalRemarks || (overallResult === 'PASS' ? 'Qualified' : 'Review Required'),
      appliedPolicySnapshot: JSON.parse(JSON.stringify(policy)),
      appliedGradingSnapshot: JSON.parse(JSON.stringify(gradingScheme)),
      approvalStatus: prev?.approvalStatus || 'PROVISIONAL',
    } satisfies IStudentExaminationResult;
  });

  const ranked = [...rows].filter((r) => r.overallResult === 'PASS').sort((a, b) => b.overallPercentage - a.overallPercentage);
  ranked.forEach((r, idx) => {
    r.rank = idx + 1;
  });
  return rows;
}
