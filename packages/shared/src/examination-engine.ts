import type {
  ICalculationPolicy,
  IExamination,
  IExaminationRoom,
  IExaminationSettings,
  IGradeRange,
  IGradingScheme,
  IInvigilatorAssignment,
  IMarksEntry,
  ISeatingAllocation,
  IStudentExaminationResult,
  ISubjectCalculatedResult,
  SeatingStrategy,
} from './examination';
import { intervalsOverlap, parseTimeToMinutes } from './timetable-engine';

export interface IExamStudentCandidate {
  id: string;
  name: string;
  rollNo: string;
  admissionNo: string;
  classId: string;
  className: string;
  sectionId: string;
  stream: string;
  parentId?: string;
}

// ==========================================
// 1. GRADING SCHEME VALIDATION
// ==========================================

export function validateGradingRanges(ranges: IGradeRange[]): {
  valid: boolean;
  errors: string[];
} {
  const sorted = [...ranges].sort((a, b) => a.minPercentage - b.minPercentage);
  const errors: string[] = [];

  for (let i = 0; i < sorted.length; i++) {
    const cur = sorted[i];
    if (cur.minPercentage > cur.maxPercentage) {
      errors.push(`Grade ${cur.gradeName}: Min percentage (${cur.minPercentage}) exceeds Max (${cur.maxPercentage}).`);
    }
    if (i > 0) {
      const prev = sorted[i - 1];
      if (cur.minPercentage <= prev.maxPercentage) {
        errors.push(`Grade overlap between ${prev.gradeName} (max ${prev.maxPercentage}) and ${cur.gradeName} (min ${cur.minPercentage}).`);
      } else if (cur.minPercentage - prev.maxPercentage > 1.01) {
        errors.push(`Unintended gap between ${prev.gradeName} (${prev.maxPercentage}%) and ${cur.gradeName} (${cur.minPercentage}%).`);
      }
    }
  }
  return { valid: errors.length === 0, errors };
}

export function resolveGradeForPct(pct: number, scheme: IGradingScheme): IGradeRange {
  const sorted = [...scheme.ranges].sort((a, b) => b.minPercentage - a.minPercentage);
  const found = sorted.find((r) => pct >= r.minPercentage && pct <= r.maxPercentage + 0.001);
  if (found) return found;
  return (
    sorted[sorted.length - 1] || {
      id: 'fallback-f',
      gradeName: pct >= 40 ? 'P' : 'F',
      minPercentage: 0,
      maxPercentage: 100,
      gradePoint: pct >= 40 ? 4 : 0,
      description: 'Auto fallback',
      isPass: pct >= 40,
      remarks: '',
    }
  );
}

// ==========================================
// 2. AUTOMATIC SEATING ALLOCATION ENGINE
// ==========================================

export function generateSeatingAllocations(params: {
  examId: string;
  examDate: string;
  session: string;
  subjectId?: string;
  candidates: IExamStudentCandidate[];
  rooms: IExaminationRoom[];
  strategy: SeatingStrategy;
  studentsPerBench?: number;
  emptySeatSpacing?: number; // e.g. 0 or 1 empty seat between candidates
  avoidConsecutiveSameClass?: boolean;
  existingConfirmedAllocations?: ISeatingAllocation[];
}): {
  allocations: ISeatingAllocation[];
  unallocatedStudents: IExamStudentCandidate[];
  unusedSeatsCount: number;
  roomUtilization: { roomId: string; roomNumber: string; assigned: number; capacity: number }[];
} {
  const {
    examId,
    examDate,
    session,
    subjectId,
    candidates,
    rooms,
    strategy,
    emptySeatSpacing = 0,
    avoidConsecutiveSameClass = false,
    existingConfirmedAllocations = [],
  } = params;

  const confirmedSameSlot = existingConfirmedAllocations.filter(
    (a) => a.examId === examId && a.examDate === examDate && a.session === session && a.confirmedManual,
  );
  const alreadySeatedStudentIds = new Set(confirmedSameSlot.map((a) => a.studentId));
  const occupiedSeatKeys = new Set(confirmedSameSlot.map((a) => `${a.roomId}:${a.seatLabel}`));

  const eligibleCandidates = candidates.filter((c) => !alreadySeatedStudentIds.has(c.id));

  let ordered: IExamStudentCandidate[] = [];
  if (strategy === 'ROLL_SEQUENTIAL') {
    ordered = [...eligibleCandidates].sort((a, b) => a.rollNo.localeCompare(b.rollNo));
  } else if (strategy === 'CLASS_WISE' || strategy === 'SECTION_WISE') {
    ordered = [...eligibleCandidates].sort(
      (a, b) => a.classId.localeCompare(b.classId) || a.sectionId.localeCompare(b.sectionId) || a.rollNo.localeCompare(b.rollNo),
    );
  } else if (strategy === 'STREAM_WISE') {
    ordered = [...eligibleCandidates].sort((a, b) => a.stream.localeCompare(b.stream) || a.rollNo.localeCompare(b.rollNo));
  } else if (strategy === 'MIXED_CLASS') {
    // Interleave students across classes/sections cleanly
    const buckets = new Map<string, IExamStudentCandidate[]>();
    [...eligibleCandidates]
      .sort((a, b) => a.rollNo.localeCompare(b.rollNo))
      .forEach((c) => {
        const key = `${c.classId}:${c.sectionId}`;
        buckets.set(key, [...(buckets.get(key) || []), c]);
      });
    const keys = Array.from(buckets.keys());
    let placed = true;
    while (placed) {
      placed = false;
      for (const k of keys) {
        const list = buckets.get(k)!;
        if (list.length > 0) {
          ordered.push(list.shift()!);
          placed = true;
        }
      }
    }
  } else if (strategy === 'RANDOM') {
    ordered = [...eligibleCandidates].sort((a, b) => ((a.id.charCodeAt(a.id.length - 1) * 31) % 97) - ((b.id.charCodeAt(b.id.length - 1) * 31) % 97));
  } else {
    ordered = [...eligibleCandidates];
  }

  const activeRooms = rooms.filter((r) => r.status === 'ACTIVE');
  const allocations: ISeatingAllocation[] = [...confirmedSameSlot];
  const assignedStudentIds = new Set(alreadySeatedStudentIds);
  const queue = [...ordered];
  let totalPhysicalSeats = 0;

  const roomUtilMap = new Map<string, { roomId: string; roomNumber: string; assigned: number; capacity: number }>();

  for (const room of activeRooms) {
    const cap = Math.max(0, room.totalCapacity);
    totalPhysicalSeats += cap;
    let roomAssigned = confirmedSameSlot.filter((a) => a.roomId === room.id).length;

    const cols = Math.max(1, room.columns);
    const rows = Math.max(1, room.rows);
    const step = 1 + Math.max(0, emptySeatSpacing);
    let lastAssignedClass = '';

    for (let r = 1; r <= rows && queue.length > 0 && roomAssigned < cap; r++) {
      for (let c = 1; c <= cols && queue.length > 0 && roomAssigned < cap; c += step) {
        const seatsPerSpot = Math.max(1, room.seatsPerBench || 1);
        for (let s = 1; s <= seatsPerSpot && queue.length > 0 && roomAssigned < cap; s++) {
          const seatLabel = `R${r}-C${c}-S${s}`;
          if (occupiedSeatKeys.has(`${room.id}:${seatLabel}`)) continue;

          let candIdx = 0;
          if (avoidConsecutiveSameClass && lastAssignedClass) {
            const diffIdx = queue.findIndex((x) => `${x.classId}:${x.sectionId}` !== lastAssignedClass);
            if (diffIdx >= 0) candIdx = diffIdx;
          }
          const stu = queue.splice(candIdx, 1)[0];
          if (!stu || assignedStudentIds.has(stu.id)) continue;

          assignedStudentIds.add(stu.id);
          occupiedSeatKeys.add(`${room.id}:${seatLabel}`);
          lastAssignedClass = `${stu.classId}:${stu.sectionId}`;
          roomAssigned++;

          allocations.push({
            id: `seat-${examId}-${room.id}-${seatLabel}-${stu.id}`,
            examId,
            examDate,
            session,
            subjectId,
            roomId: room.id,
            roomNumber: room.roomNumber,
            roomName: room.name,
            rowNum: r,
            colNum: c,
            benchNumber: (r - 1) * cols + c,
            seatNumber: roomAssigned,
            seatLabel,
            studentId: stu.id,
            studentName: stu.name,
            rollNo: stu.rollNo,
            admissionNo: stu.admissionNo,
            classId: stu.classId,
            className: stu.className,
            sectionId: stu.sectionId,
            stream: stu.stream,
          });
        }
      }
    }

    roomUtilMap.set(room.id, {
      roomId: room.id,
      roomNumber: room.roomNumber,
      assigned: roomAssigned,
      capacity: cap,
    });
  }

  return {
    allocations,
    unallocatedStudents: queue,
    unusedSeatsCount: Math.max(0, totalPhysicalSeats - allocations.length),
    roomUtilization: Array.from(roomUtilMap.values()),
  };
}

// ==========================================
// 3. EXAM TIMETABLE & INVIGILATOR CONFLICTS
// ==========================================

export function validateExamScheduleAndInvigilation(params: {
  exam: IExamination;
  invigilators: IInvigilatorAssignment[];
  settings: IExaminationSettings;
  teacherUnavailableDates?: Record<string, string[]>;
}): { conflicts: { id: string; severity: 'ERROR' | 'WARNING'; message: string }[] } {
  const { exam, invigilators, settings, teacherUnavailableDates = {} } = params;
  const conflicts: { id: string; severity: 'ERROR' | 'WARNING'; message: string }[] = [];

  if (exam.startDate > exam.endDate) {
    conflicts.push({ id: `ex-dates-${exam.id}`, severity: 'ERROR', message: `Exam endDate (${exam.endDate}) precedes startDate (${exam.startDate}).` });
  }

  for (let i = 0; i < exam.subjects.length; i++) {
    const s1 = exam.subjects[i];
    if (parseTimeToMinutes(s1.startTime) >= parseTimeToMinutes(s1.endTime)) {
      conflicts.push({ id: `ex-tm-${s1.id}`, severity: 'ERROR', message: `${s1.subjectName} (${s1.examDate}): startTime must precede endTime.` });
    }
    for (let j = i + 1; j < exam.subjects.length; j++) {
      const s2 = exam.subjects[j];
      if (s1.examDate !== s2.examDate) continue;
      if (!intervalsOverlap(s1.startTime, s1.endTime, s2.startTime, s2.endTime)) continue;

      if (s1.roomId && s2.roomId && s1.roomId === s2.roomId) {
        conflicts.push({
          id: `ex-rm-${s1.id}-${s2.id}`,
          severity: 'ERROR',
          message: `Exam Room conflict on ${s1.examDate}: ${s1.roomName || s1.roomId} booked simultaneously for ${s1.subjectName} & ${s2.subjectName}.`,
        });
      }
      if (s1.classId === s2.classId && s1.sectionId === s2.sectionId) {
        conflicts.push({
          id: `ex-stu-${s1.id}-${s2.id}`,
          severity: 'ERROR',
          message: `Student exam overlap on ${s1.examDate}: ${s1.classId} Sec ${s1.sectionId} has ${s1.subjectName} and ${s2.subjectName} overlapping.`,
        });
      }
    }
  }

  // Invigilator collision & own-subject restriction check
  const examInv = invigilators.filter((x) => x.examId === exam.id && x.status !== 'CANCELLED');
  for (let i = 0; i < examInv.length; i++) {
    const d1 = examInv[i];

    // Check teacher leave dates
    if ((teacherUnavailableDates[d1.mainInvigilatorId] || []).includes(d1.examDate)) {
      conflicts.push({
        id: `inv-leave-${d1.id}`,
        severity: 'ERROR',
        message: `${d1.mainInvigilatorName} is on approved leave on ${d1.examDate}.`,
      });
    }

    // Own-subject policy
    if (!settings.allowSubjectTeacherInvigilateOwnSubject) {
      const matchingSub = exam.subjects.find((s) => s.subjectId === d1.subjectId);
      if (matchingSub && (matchingSub.teacherId === d1.mainInvigilatorId || matchingSub.teacherId === d1.assistantInvigilatorId)) {
        conflicts.push({
          id: `inv-ownsub-${d1.id}`,
          severity: 'ERROR',
          message: `Institutional policy blocks subject teacher (${matchingSub.teacherName}) from invigilating their own subject (${d1.subjectName}).`,
        });
      }
    }

    for (let j = i + 1; j < examInv.length; j++) {
      const d2 = examInv[j];
      if (d1.examDate !== d2.examDate) continue;
      if (!intervalsOverlap(d1.dutyStartTime, d1.dutyEndTime, d2.dutyStartTime, d2.dutyEndTime)) continue;

      const teachers1 = [d1.mainInvigilatorId, d1.assistantInvigilatorId].filter(Boolean);
      const teachers2 = [d2.mainInvigilatorId, d2.assistantInvigilatorId].filter(Boolean);
      const overlapTeacher = teachers1.find((id) => teachers2.includes(id));
      if (overlapTeacher) {
        conflicts.push({
          id: `inv-ovl-${d1.id}-${d2.id}`,
          severity: 'ERROR',
          message: `Invigilator duty conflict on ${d1.examDate} (${d1.dutyStartTime}-${d1.dutyEndTime}) across Room ${d1.roomNumber} and Room ${d2.roomNumber}.`,
        });
      }
    }
  }

  return { conflicts };
}

// ==========================================
// 4. DETERMINISTIC RESULT CALCULATION ENGINE
// ==========================================

function roundScore(val: number, mode: ICalculationPolicy['roundingMode']): number {
  if (mode === 'ROUND_UP') return Math.ceil(val);
  if (mode === 'ROUND_DOWN') return Math.floor(val);
  if (mode === 'NEAREST_HALF') return Math.round(val * 2) / 2;
  return Number(val.toFixed(2));
}

export function calculateStudentExamResult(params: {
  exam: IExamination;
  student: IExamStudentCandidate;
  marksEntries: IMarksEntry[];
  policy: ICalculationPolicy;
  gradingScheme: IGradingScheme;
  existingResultRemarks?: { teacherRemarks?: string; principalRemarks?: string };
  existingApprovalStatus?: IStudentExaminationResult['approvalStatus'];
}): IStudentExaminationResult {
  const { exam, student, marksEntries, policy, gradingScheme, existingResultRemarks, existingApprovalStatus } = params;

  const studentSubjects = exam.subjects.filter(
    (s) => s.classId === student.classId && (s.sectionId === student.sectionId || s.sectionId === 'ALL'),
  );

  const subjectResults: ISubjectCalculatedResult[] = [];
  let totalObtained = 0;
  let totalMax = 0;
  let subjectsPassed = 0;
  let subjectsFailed = 0;
  let absentCount = 0;
  let exemptedCount = 0;
  let hasWithheld = false;

  for (const subCfg of studentSubjects) {
    const entry = marksEntries.find(
      (m) => m.examId === exam.id && m.studentId === student.id && (m.subjectConfigId === subCfg.id || m.subjectId === subCfg.subjectId),
    );
    const status = entry?.status || 'PENDING';
    const rawComp = entry?.componentMarks || {};

    let rawSum = 0;
    let maxSub = subCfg.maxMarks;
    let componentPassOk = true;

    if (policy.method === 'WEIGHTED_SUM' || policy.method === 'PERCENTAGE_CONVERSION') {
      let weightedScore = 0;
      let totalWeight = 0;
      subCfg.components.forEach((c) => {
        const score = Number(rawComp[c.key] ?? 0);
        const pct = c.maxMarks > 0 ? score / c.maxMarks : 0;
        const w = c.weightagePct || c.maxMarks;
        weightedScore += pct * w;
        totalWeight += w;
        if (policy.requireSeparateTheoryPracticalPass && (c.key === 'THEORY' || c.key === 'PRACTICAL') && score < c.passingMarks) {
          componentPassOk = false;
        }
        if (policy.requireInternalSeparatePass && c.key === 'INTERNAL' && score < c.passingMarks) {
          componentPassOk = false;
        }
      });
      rawSum = totalWeight > 0 ? roundScore((weightedScore / totalWeight) * maxSub, policy.roundingMode) : 0;
    } else {
      subCfg.components.forEach((c) => {
        const score = Number(rawComp[c.key] ?? 0);
        rawSum += score;
        if (policy.requireSeparateTheoryPracticalPass && (c.key === 'THEORY' || c.key === 'PRACTICAL') && score < c.passingMarks) {
          componentPassOk = false;
        }
        if (policy.requireInternalSeparatePass && c.key === 'INTERNAL' && score < c.passingMarks) {
          componentPassOk = false;
        }
      });
      rawSum = roundScore(rawSum, policy.roundingMode);
    }

    if (status === 'EXEMPTED' || status === 'NOT_APPLICABLE') {
      exemptedCount++;
      subjectResults.push({
        subjectId: subCfg.subjectId,
        subjectName: subCfg.subjectName,
        subjectCode: subCfg.subjectCode,
        isOptional: subCfg.isOptional,
        status,
        componentMarks: rawComp,
        componentConfigs: subCfg.components,
        obtainedMarks: 0,
        maxMarks: maxSub,
        percentage: 0,
        passingMarks: subCfg.passingMarks,
        isPass: true,
        grade: 'EX',
        gradePoint: 0,
      });
      if (policy.excludeExemptedFromTotal) continue;
      totalMax += maxSub;
      continue;
    }

    if (status === 'ABSENT') absentCount++;
    if (status === 'WITHHELD' || status === 'MALPRACTICE') hasWithheld = true;

    const effectiveObtained = status === 'ABSENT' ? (policy.treatAbsentAsZero ? 0 : 0) : rawSum;
    const subPct = maxSub > 0 ? Number(((effectiveObtained / maxSub) * 100).toFixed(2)) : 0;
    const isSubPass = status !== 'ABSENT' && status !== 'WITHHELD' && status !== 'MALPRACTICE' && effectiveObtained >= subCfg.passingMarks && componentPassOk;
    const gradeObj = resolveGradeForPct(subPct, gradingScheme);

    if (isSubPass) subjectsPassed++;
    else if (!subCfg.isOptional) subjectsFailed++;

    if (!subCfg.isOptional || policy.includeOptionalSubjects) {
      totalObtained += effectiveObtained;
      totalMax += maxSub;
    }

    subjectResults.push({
      subjectId: subCfg.subjectId,
      subjectName: subCfg.subjectName,
      subjectCode: subCfg.subjectCode,
      isOptional: subCfg.isOptional,
      status,
      componentMarks: rawComp,
      componentConfigs: subCfg.components,
      obtainedMarks: effectiveObtained,
      maxMarks: maxSub,
      percentage: subPct,
      passingMarks: subCfg.passingMarks,
      isPass: isSubPass,
      grade: gradeObj.gradeName,
      gradePoint: gradeObj.gradePoint,
    });
  }

  // Best-of-N adjustment if configured
  if (policy.method === 'BEST_OF_N' && policy.bestOfCount && policy.bestOfCount > 0) {
    const eligibleSubs = subjectResults
      .filter((s) => s.status !== 'EXEMPTED' && (!s.isOptional || policy.includeOptionalSubjects))
      .sort((a, b) => b.percentage - a.percentage)
      .slice(0, policy.bestOfCount);
    totalObtained = eligibleSubs.reduce((acc, s) => acc + s.obtainedMarks, 0);
    totalMax = eligibleSubs.reduce((acc, s) => acc + s.maxMarks, 0);
  }

  const overallPercentage = totalMax > 0 ? Number(((totalObtained / totalMax) * 100).toFixed(2)) : 0;
  const overallGradeObj = resolveGradeForPct(overallPercentage, gradingScheme);

  let overallResult: IStudentExaminationResult['overallResult'] = 'PASS';
  if (hasWithheld) {
    overallResult = 'WITHHELD';
  } else if (absentCount > 0 && absentCount === studentSubjects.length) {
    overallResult = 'ABSENT';
  } else if (subjectsFailed === 1 && subjectsPassed >= policy.minSubjectsToPass && !policy.requireAllSubjectsPass) {
    overallResult = 'COMPARTMENT';
  } else if (
    (policy.requireAllSubjectsPass && subjectsFailed > 0) ||
    subjectsPassed < policy.minSubjectsToPass ||
    overallPercentage < policy.overallPassingPct
  ) {
    overallResult = 'FAIL';
  }

  return {
    id: `res-${exam.id}-${student.id}`,
    examId: exam.id,
    examName: exam.name,
    academicYear: exam.academicYear,
    studentId: student.id,
    studentName: student.name,
    rollNo: student.rollNo,
    admissionNo: student.admissionNo,
    classId: student.classId,
    className: student.className,
    sectionId: student.sectionId,
    stream: student.stream,
    subjectResults,
    totalObtained: roundScore(totalObtained, policy.roundingMode),
    totalMax,
    overallPercentage,
    overallGrade: overallGradeObj.gradeName,
    overallGradePoint: overallGradeObj.gradePoint,
    subjectsPassed,
    subjectsFailed,
    absentCount,
    exemptedCount,
    graceApplied: 0,
    overallResult,
    teacherRemarks: existingResultRemarks?.teacherRemarks || (overallResult === 'PASS' ? 'Consistent academic performance.' : 'Needs focused revision & remedial support.'),
    principalRemarks: existingResultRemarks?.principalRemarks || (overallResult === 'PASS' ? 'Promoted / Qualified' : 'Review Required'),
    appliedPolicySnapshot: structuredClone(policy),
    appliedGradingSnapshot: structuredClone(gradingScheme),
    approvalStatus: existingApprovalStatus || 'PROVISIONAL',
  };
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
  const rows = students
    .filter((s) => exam.eligibleStudentIds.length === 0 || exam.eligibleStudentIds.includes(s.id))
    .map((stu) => {
      const prev = existingResults.find((r) => r.examId === exam.id && r.studentId === stu.id);
      // Preserve immutable published historical snapshots without recalculating if already LOCKED/PUBLISHED
      if (prev && (prev.approvalStatus === 'PUBLISHED' || prev.approvalStatus === 'LOCKED')) {
        return prev;
      }
      return calculateStudentExamResult({
        exam,
        student: stu,
        marksEntries,
        policy,
        gradingScheme,
        existingResultRemarks: prev,
        existingApprovalStatus: prev?.approvalStatus,
      });
    });

  // Assign rank cleanly among passed students
  const ranked = [...rows]
    .filter((r) => r.overallResult === 'PASS')
    .sort((a, b) => b.overallPercentage - a.overallPercentage);
  ranked.forEach((r, idx) => {
    r.rank = idx + 1;
  });

  return rows;
}

// ==========================================
// 5. API & ROLE-BASED ACCESS AUTHORIZATION
// ==========================================

export function assertTeacherSubjectPermission(params: {
  role: 'ADMIN' | 'PRINCIPAL' | 'COORDINATOR' | 'TEACHER' | 'INVIGILATOR' | 'STUDENT' | 'PARENT';
  teacherId: string;
  targetSubjectId: string;
  targetClassId: string;
  exam: IExamination;
  settings: IExaminationSettings;
}): { allowed: boolean; statusCode: 200 | 403; error?: string } {
  const { role, teacherId, targetSubjectId, targetClassId, exam, settings } = params;
  if (role === 'ADMIN' || role === 'PRINCIPAL' || role === 'COORDINATOR') {
    return { allowed: true, statusCode: 200 };
  }
  if (role !== 'TEACHER') {
    return { allowed: false, statusCode: 403, error: `Role ${role} is not permitted to enter or modify subject marks.` };
  }

  const assignedOnExam = exam.subjects.some(
    (s) => s.subjectId === targetSubjectId && s.classId === targetClassId && s.teacherId === teacherId,
  );
  const explicitGrant = settings.subjectTeacherPermissions[teacherId];
  const grantedBySettings =
    Boolean(explicitGrant) &&
    explicitGrant.subjectIds.includes(targetSubjectId) &&
    explicitGrant.classIds.includes(targetClassId);

  if (!assignedOnExam && !grantedBySettings) {
    return {
      allowed: false,
      statusCode: 403,
      error: `Access denied: Teacher ${teacherId} is not assigned or authorized for subject ${targetSubjectId} in class ${targetClassId}.`,
    };
  }
  return { allowed: true, statusCode: 200 };
}

export function filterResultsForStudentOrParent(params: {
  results: IStudentExaminationResult[];
  viewerRole: 'ADMIN' | 'STUDENT' | 'PARENT';
  studentId?: string;
  linkedChildIds?: string[];
}): { allowed: boolean; statusCode: 200 | 403; error?: string; results: IStudentExaminationResult[] } {
  const { results, viewerRole, studentId, linkedChildIds = [] } = params;
  if (viewerRole === 'ADMIN') {
    return { allowed: true, statusCode: 200, results };
  }
  const allowedIds = new Set(viewerRole === 'STUDENT' ? [studentId || ''] : linkedChildIds);
  const published = results.filter(
    (r) =>
      allowedIds.has(r.studentId) &&
      (r.approvalStatus === 'PUBLISHED' || r.approvalStatus === 'LOCKED'),
  );
  return { allowed: true, statusCode: 200, results: published };
}
