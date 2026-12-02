import {
  ALLOWED_REMINDER_VARIABLES,
  type IAcademicTeacherRef,
  type IDerivedTeacherPeriod,
  type IReminderDeliveryLog,
  type IReminderGlobalSettings,
  type IReminderTemplate,
  type ISubstituteAssignment,
  type ITeacherReminderOverride,
  type ITeacherSubjectMapping,
  type ITimetable,
  type ITimetableCellAssignment,
  type ITimetableConflict,
  type ITimetableVisibilitySettings,
} from './timetable';

// ==========================================
// TIME HELPERS
// ==========================================

export function parseTimeToMinutes(hhmm: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec((hhmm || '').trim());
  if (!m) return -1;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return -1;
  return h * 60 + min;
}

export function formatTimeDisplay(
  hhmm: string,
  format: '12H' | '24H' | 'CUSTOM' = '12H',
  customPattern = '{HH}:{mm} hrs',
): string {
  const mins = parseTimeToMinutes(hhmm);
  if (mins < 0) return hhmm;
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const mm = String(m).padStart(2, '0');
  const HH = String(h24).padStart(2, '0');
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12Num = h24 % 12 === 0 ? 12 : h24 % 12;
  const hh = String(h12Num).padStart(2, '0');

  if (format === 'CUSTOM') {
    return (customPattern || '{HH}:{mm} hrs')
      .replace(/\{HH\}/g, HH)
      .replace(/\{H\}/g, String(h24))
      .replace(/\{hh\}/g, hh)
      .replace(/\{h\}/g, String(h12Num))
      .replace(/\{mm\}/g, mm)
      .replace(/\{AM\}/g, suffix)
      .replace(/\{ampm\}/g, suffix.toLowerCase());
  }
  if (format === '24H') {
    return `${HH}:${mm}`;
  }
  return `${hh}:${mm} ${suffix}`;
}

export function intervalsOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  const s1 = parseTimeToMinutes(aStart);
  const e1 = parseTimeToMinutes(aEnd);
  const s2 = parseTimeToMinutes(bStart);
  const e2 = parseTimeToMinutes(bEnd);
  if (s1 < 0 || e1 < 0 || s2 < 0 || e2 < 0) return false;
  return s1 < e2 && s2 < e1;
}

export function cellKey(rowId: string, columnId: string): string {
  return `${rowId}::${columnId}`;
}

const TEACHING_REQUIRED_ROW_TYPES = new Set(['TEACHING_PERIOD', 'PRACTICAL', 'EXAMINATION']);

// ==========================================
// CONFLICT VALIDATION ENGINE
// ==========================================

export function validateTimetableGridConflicts(params: {
  timetable: ITimetable;
  otherTimetables: ITimetable[];
  teachers: IAcademicTeacherRef[];
  mappings: ITeacherSubjectMapping[];
  requireTeacherSubjectMapping?: boolean;
  allowOverlappingPeriods?: boolean;
}): {
  conflicts: ITimetableConflict[];
  unassignedCount: number;
  isPublishReady: boolean;
} {
  const {
    timetable,
    otherTimetables,
    teachers,
    mappings,
    requireTeacherSubjectMapping = true,
    allowOverlappingPeriods = false,
  } = params;

  const conflicts: ITimetableConflict[] = [];
  let unassignedCount = 0;

  const teacherById = new Map(teachers.map((t) => [t.id, t]));
  const activePeers = otherTimetables.filter(
    (other) =>
      other.id !== timetable.id &&
      other.academicYear === timetable.academicYear &&
      (other.status === 'PUBLISHED' || other.status === 'APPROVED'),
  );

  // 1. Validate row start/end times and overlapping rows inside same timetable
  for (let i = 0; i < timetable.rows.length; i++) {
    const r1 = timetable.rows[i];
    const s1 = parseTimeToMinutes(r1.startTime);
    const e1 = parseTimeToMinutes(r1.endTime);
    if (s1 < 0 || e1 < 0 || s1 >= e1) {
      conflicts.push({
        id: `cfl-time-${r1.id}`,
        severity: 'ERROR',
        kind: 'INVALID_TIME_RANGE',
        timetableId: timetable.id,
        rowId: r1.id,
        startTime: r1.startTime,
        endTime: r1.endTime,
        message: `Row "${r1.label}" has invalid start/end time (${r1.startTime} - ${r1.endTime}). Start must precede end.`,
      });
    }

    if (!allowOverlappingPeriods) {
      for (let j = i + 1; j < timetable.rows.length; j++) {
        const r2 = timetable.rows[j];
        if (intervalsOverlap(r1.startTime, r1.endTime, r2.startTime, r2.endTime)) {
          conflicts.push({
            id: `cfl-overlap-${r1.id}-${r2.id}`,
            severity: 'ERROR',
            kind: 'OVERLAPPING_PERIODS',
            timetableId: timetable.id,
            rowId: r2.id,
            startTime: r2.startTime,
            endTime: r2.endTime,
            message: `Row "${r2.label}" (${r2.startTime}-${r2.endTime}) overlaps with "${r1.label}" (${r1.startTime}-${r1.endTime}).`,
          });
        }
      }
    }
  }

  // Track weekly period load per teacher across published timetables + current draft
  const teacherPeriodCount = new Map<string, number>();
  for (const peer of activePeers) {
    Object.values(peer.cells).forEach((c) => {
      if (c.teacherId && c.assignmentStatus !== 'CANCELLED') {
        teacherPeriodCount.set(c.teacherId, (teacherPeriodCount.get(c.teacherId) || 0) + 1);
      }
    });
  }

  // 2. Inspect each cell of target timetable
  for (const row of timetable.rows) {
    for (const col of timetable.columns) {
      const key = cellKey(row.id, col.id);
      const cell: ITimetableCellAssignment | undefined = timetable.cells[key];
      const periodType = cell?.periodType || row.rowType;
      const startTime = cell?.startTime || row.startTime;
      const endTime = cell?.endTime || row.endTime;

      const sMin = parseTimeToMinutes(startTime);
      const eMin = parseTimeToMinutes(endTime);
      if (cell && (sMin < 0 || eMin < 0 || sMin >= eMin)) {
        conflicts.push({
          id: `cfl-celltime-${key}`,
          severity: 'ERROR',
          kind: 'INVALID_TIME_RANGE',
          timetableId: timetable.id,
          cellKey: key,
          rowId: row.id,
          columnId: col.id,
          day: col.dayKey,
          startTime,
          endTime,
          message: `${col.label} ${row.label}: Start time (${startTime}) must be before End time (${endTime}).`,
        });
      }

      const requiresSubjectAndTeacher =
        TEACHING_REQUIRED_ROW_TYPES.has(periodType) || Boolean(row.requireTeacherForBreak);

      if (!requiresSubjectAndTeacher) {
        continue;
      }

      if (!cell || !cell.subjectId) {
        unassignedCount++;
        conflicts.push({
          id: `cfl-subj-${key}`,
          severity: 'WARNING',
          kind: 'MISSING_SUBJECT',
          timetableId: timetable.id,
          cellKey: key,
          rowId: row.id,
          columnId: col.id,
          day: col.dayKey,
          startTime,
          endTime,
          message: `${col.label} • ${row.label}: Missing subject assignment.`,
        });
        continue;
      }

      if (!cell.teacherId) {
        unassignedCount++;
        conflicts.push({
          id: `cfl-tch-${key}`,
          severity: 'ERROR',
          kind: 'MISSING_TEACHER',
          timetableId: timetable.id,
          cellKey: key,
          rowId: row.id,
          columnId: col.id,
          day: col.dayKey,
          startTime,
          endTime,
          message: `${col.label} • ${row.label} (${cell.subjectName || cell.subjectId}): No teacher assigned.`,
        });
        continue;
      }

      if (cell.assignmentStatus === 'CANCELLED') {
        continue;
      }

      const teacher = teacherById.get(cell.teacherId);
      teacherPeriodCount.set(cell.teacherId, (teacherPeriodCount.get(cell.teacherId) || 0) + 1);

      // 2a. Subject-Teacher Eligibility Mapping Check
      if (requireTeacherSubjectMapping) {
        const eligible = mappings.some(
          (m) =>
            m.active &&
            m.teacherId === cell.teacherId &&
            m.subjectId === cell.subjectId &&
            (m.stream === timetable.stream || m.stream === 'ALL') &&
            (m.classId === timetable.classId || m.classId === 'ALL'),
        );
        if (!eligible && cell.assignmentStatus !== 'CONFLICT_OVERRIDDEN') {
          const suggestedTeacherIds = mappings
            .filter(
              (m) =>
                m.active &&
                m.subjectId === cell.subjectId &&
                (m.stream === timetable.stream || m.stream === 'ALL'),
            )
            .map((m) => m.teacherId);
          conflicts.push({
            id: `cfl-map-${key}`,
            severity: 'WARNING',
            kind: 'TEACHER_SUBJECT_MISMATCH',
            timetableId: timetable.id,
            cellKey: key,
            rowId: row.id,
            columnId: col.id,
            day: col.dayKey,
            startTime,
            endTime,
            teacherId: cell.teacherId,
            suggestedTeacherIds,
            message: `${teacher?.name || cell.teacherName} is not mapped to ${cell.subjectName} for ${timetable.className} (${timetable.stream}).`,
          });
        }
      }

      // 2b. Teacher availability & working hours
      if (teacher) {
        if (teacher.workingHours) {
          const whStart = parseTimeToMinutes(teacher.workingHours.start);
          const whEnd = parseTimeToMinutes(teacher.workingHours.end);
          if (sMin >= 0 && eMin >= 0 && (sMin < whStart || eMin > whEnd)) {
            conflicts.push({
              id: `cfl-wh-${key}`,
              severity: 'WARNING',
              kind: 'OUTSIDE_WORKING_HOURS',
              timetableId: timetable.id,
              cellKey: key,
              rowId: row.id,
              columnId: col.id,
              day: col.dayKey,
              startTime,
              endTime,
              teacherId: teacher.id,
              message: `${teacher.name} working hours are ${teacher.workingHours.start}-${teacher.workingHours.end}, conflicting with ${startTime}-${endTime}.`,
            });
          }
        }
        const unavail = (teacher.unavailableSlots || []).find(
          (u) => u.dayKey === col.dayKey && intervalsOverlap(u.startTime, u.endTime, startTime, endTime),
        );
        if (unavail && cell.assignmentStatus !== 'CONFLICT_OVERRIDDEN') {
          conflicts.push({
            id: `cfl-unavail-${key}`,
            severity: 'ERROR',
            kind: 'TEACHER_UNAVAILABLE',
            timetableId: timetable.id,
            cellKey: key,
            rowId: row.id,
            columnId: col.id,
            day: col.dayKey,
            startTime,
            endTime,
            teacherId: teacher.id,
            message: `${teacher.name} marked unavailable on ${col.label} (${unavail.startTime}-${unavail.endTime}${unavail.reason ? `: ${unavail.reason}` : ''}).`,
          });
        }
      }

      // 2c. Cross-timetable Teacher & Room & Class-Section Collisions
      for (const peer of activePeers) {
        Object.values(peer.cells).forEach((pCell) => {
          if (pCell.assignmentStatus === 'CANCELLED') return;
          if (pCell.day !== col.dayKey) return;
          if (!intervalsOverlap(startTime, endTime, pCell.startTime, pCell.endTime)) return;

          if (pCell.teacherId && pCell.teacherId === cell.teacherId && cell.assignmentStatus !== 'CONFLICT_OVERRIDDEN') {
            const suggestedTeacherIds = mappings
              .filter((m) => m.active && m.subjectId === cell.subjectId && m.teacherId !== cell.teacherId)
              .map((m) => m.teacherId);
            conflicts.push({
              id: `cfl-tcol-${key}-${peer.id}-${pCell.periodId}`,
              severity: 'ERROR',
              kind: 'TEACHER_CONFLICT',
              timetableId: timetable.id,
              cellKey: key,
              rowId: row.id,
              columnId: col.id,
              day: col.dayKey,
              startTime,
              endTime,
              teacherId: cell.teacherId,
              conflictingWithTimetableName: `${peer.className} ${peer.sectionId}`,
              suggestedTeacherIds,
              overridden: false,
              message: `Teacher Collision: ${cell.teacherName || teacher?.name} is already teaching ${pCell.subjectName} for ${peer.className} ${peer.sectionId} on ${col.label} (${pCell.startTime}-${pCell.endTime}).`,
            });
          }

          if (cell.roomId && pCell.roomId && pCell.roomId === cell.roomId && cell.assignmentStatus !== 'CONFLICT_OVERRIDDEN') {
            conflicts.push({
              id: `cfl-rcol-${key}-${peer.id}-${pCell.periodId}`,
              severity: 'ERROR',
              kind: 'ROOM_CONFLICT',
              timetableId: timetable.id,
              cellKey: key,
              rowId: row.id,
              columnId: col.id,
              day: col.dayKey,
              startTime,
              endTime,
              roomId: cell.roomId,
              conflictingWithTimetableName: `${peer.className} ${peer.sectionId}`,
              overridden: false,
              message: `Classroom Conflict: ${cell.roomName || cell.roomId} is already occupied by ${peer.className} ${peer.sectionId} on ${col.label} (${pCell.startTime}-${pCell.endTime}).`,
            });
          }

          if (peer.classId === timetable.classId && peer.sectionId === timetable.sectionId) {
            conflicts.push({
              id: `cfl-ccol-${key}-${peer.id}-${pCell.periodId}`,
              severity: 'ERROR',
              kind: 'CLASS_SECTION_CONFLICT',
              timetableId: timetable.id,
              cellKey: key,
              rowId: row.id,
              columnId: col.id,
              day: col.dayKey,
              startTime,
              endTime,
              conflictingWithTimetableName: peer.name,
              message: `Class Conflict: ${timetable.className} ${timetable.sectionId} already has ${peer.name} overlapping on ${col.label} (${pCell.startTime}-${pCell.endTime}).`,
            });
          }
        });
      }
    }
  }

  // 3. Weekly load ceiling check
  teacherPeriodCount.forEach((count, tId) => {
    const teacher = teacherById.get(tId);
    if (teacher && count > teacher.maxWeeklyPeriods) {
      conflicts.push({
        id: `cfl-load-${tId}`,
        severity: 'WARNING',
        kind: 'MAX_WEEKLY_PERIODS_EXCEEDED',
        timetableId: timetable.id,
        rowId: timetable.rows[0]?.id || 'row-1',
        startTime: timetable.rows[0]?.startTime || '09:00',
        endTime: timetable.rows[0]?.endTime || '09:45',
        teacherId: tId,
        message: `${teacher.name} assigned ${count} periods/week across timetables (configured max: ${teacher.maxWeeklyPeriods}).`,
      });
    }
  });

  const hasBlockingErrors = conflicts.some((c) => c.severity === 'ERROR' && !c.overridden);
  return {
    conflicts,
    unassignedCount,
    isPublishReady: !hasBlockingErrors,
  };
}

// ==========================================
// DERIVED TEACHER SCHEDULE & VISIBILITY GUARD
// ==========================================

export function deriveTeacherSchedule(params: {
  timetables: ITimetable[];
  teacherId: string;
  substitutes?: ISubstituteAssignment[];
}): IDerivedTeacherPeriod[] {
  const { timetables, teacherId, substitutes = [] } = params;
  const published = timetables.filter((t) => t.status === 'PUBLISHED');
  const out: IDerivedTeacherPeriod[] = [];

  for (const tt of published) {
    const rowMap = new Map(tt.rows.map((r) => [r.id, r]));
    Object.values(tt.cells).forEach((c) => {
      if (c.assignmentStatus === 'CANCELLED') return;
      const row = rowMap.get(c.rowId);
      const isDirectTeacher = c.teacherId === teacherId || (c.coTeacherIds || []).includes(teacherId);

      // Check active approved substitute replacement
      const activeSubForCell = substitutes.find(
        (sub) =>
          sub.timetableId === tt.id &&
          sub.rowId === c.rowId &&
          sub.columnId === c.columnId &&
          sub.status === 'APPROVED',
      );

      const isSubReplacingMe =
        Boolean(activeSubForCell) &&
        activeSubForCell!.originalTeacherId === teacherId &&
        activeSubForCell!.substituteTeacherId !== teacherId;
      const isMeActingAsSub =
        Boolean(activeSubForCell) && activeSubForCell!.substituteTeacherId === teacherId;

      if ((!isDirectTeacher && !isMeActingAsSub) || isSubReplacingMe) {
        return;
      }

      out.push({
        timetableId: tt.id,
        timetableName: tt.name,
        timetableType: tt.timetableType,
        version: tt.version,
        rowId: c.rowId,
        columnId: c.columnId,
        day: c.day,
        startTime: c.startTime,
        endTime: c.endTime,
        periodNumber: row?.periodNumber,
        periodLabel: row?.label || c.periodId,
        periodType: c.periodType,
        subjectId: c.subjectId,
        subjectName: c.subjectName || c.customLabel || 'Session',
        classId: tt.classId,
        className: tt.className,
        sectionId: tt.sectionId,
        stream: tt.stream,
        teacherId,
        teacherName: isMeActingAsSub ? activeSubForCell!.substituteTeacherName : (c.teacherName || ''),
        roomId: c.roomId,
        roomName: c.roomName || 'Assigned Room',
        isSubstitute: isMeActingAsSub,
        originalTeacherName: isMeActingAsSub ? activeSubForCell!.originalTeacherName : undefined,
        changedSinceLastVersion: c.changedSinceLastVersion,
      });
    });
  }

  return out.sort((a, b) => a.day.localeCompare(b.day) || parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime));
}

export function filterVisibleTimetablesForViewer(params: {
  timetables: ITimetable[];
  visibility: ITimetableVisibilitySettings;
  substitutes?: ISubstituteAssignment[];
  viewer: {
    role: 'ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT';
    teacherId?: string;
    studentClassId?: string;
    studentSectionId?: string;
    requestedTeacherId?: string;
    requestedClassId?: string;
  };
}): {
  allowed: boolean;
  statusCode: 200 | 403;
  error?: string;
  timetables: ITimetable[];
  periods: IDerivedTeacherPeriod[];
} {
  const { timetables, visibility, substitutes = [], viewer } = params;

  if (viewer.role === 'ADMIN') {
    const periods: IDerivedTeacherPeriod[] = [];
    timetables.forEach((tt) => {
      Object.values(tt.cells).forEach((c) => {
        if (viewer.requestedTeacherId && c.teacherId !== viewer.requestedTeacherId) return;
        if (viewer.requestedClassId && tt.classId !== viewer.requestedClassId) return;
        const row = tt.rows.find((r) => r.id === c.rowId);
        periods.push({
          timetableId: tt.id,
          timetableName: tt.name,
          timetableType: tt.timetableType,
          version: tt.version,
          rowId: c.rowId,
          columnId: c.columnId,
          day: c.day,
          startTime: c.startTime,
          endTime: c.endTime,
          periodNumber: row?.periodNumber,
          periodLabel: row?.label || c.periodId,
          periodType: c.periodType,
          subjectId: c.subjectId,
          subjectName: c.subjectName || c.customLabel || row?.label || 'Period',
          classId: tt.classId,
          className: tt.className,
          sectionId: tt.sectionId,
          stream: tt.stream,
          teacherId: c.teacherId,
          teacherName: c.teacherName || 'Unassigned',
          roomId: c.roomId,
          roomName: c.roomName || '',
        });
      });
    });
    return { allowed: true, statusCode: 200, timetables, periods };
  }

  const publishedOnly = timetables.filter((t) => t.status === 'PUBLISHED');

  if (viewer.role === 'STUDENT' || viewer.role === 'PARENT') {
    const scoped = publishedOnly.filter(
      (t) =>
        (!viewer.studentClassId || t.classId === viewer.studentClassId) &&
        (!viewer.studentSectionId || t.sectionId === viewer.studentSectionId),
    );
    const periods: IDerivedTeacherPeriod[] = [];
    scoped.forEach((tt) => {
      tt.rows.forEach((row) => {
        tt.columns.forEach((col) => {
          const c = tt.cells[cellKey(row.id, col.id)];
          if (c?.assignmentStatus === 'CANCELLED') return;
          periods.push({
            timetableId: tt.id,
            timetableName: tt.name,
            timetableType: tt.timetableType,
            version: tt.version,
            rowId: row.id,
            columnId: col.id,
            day: col.dayKey,
            startTime: c?.startTime || row.startTime,
            endTime: c?.endTime || row.endTime,
            periodNumber: row.periodNumber,
            periodLabel: row.label,
            periodType: c?.periodType || row.rowType,
            subjectId: c?.subjectId,
            subjectName: c?.subjectName || c?.customLabel || row.label,
            classId: tt.classId,
            className: tt.className,
            sectionId: tt.sectionId,
            stream: tt.stream,
            teacherName: c?.teacherName || '',
            roomName: c?.roomName || '',
            changedSinceLastVersion: c?.changedSinceLastVersion,
          });
        });
      });
    });
    return { allowed: true, statusCode: 200, timetables: scoped, periods };
  }

  // TEACHER role API-level authorization enforcement
  const myId = viewer.teacherId || '';
  if (visibility.mode === 'OWN_ONLY') {
    if (viewer.requestedTeacherId && viewer.requestedTeacherId !== myId) {
      return {
        allowed: false,
        statusCode: 403,
        error: 'Visibility policy OWN_ONLY forbids viewing other teachers timetables.',
        timetables: [],
        periods: [],
      };
    }
    if (viewer.requestedClassId) {
      return {
        allowed: false,
        statusCode: 403,
        error: 'Visibility policy OWN_ONLY forbids browsing full class timetables.',
        timetables: [],
        periods: [],
      };
    }

    // Strip cells belonging to other teachers even at object payload level
    const strippedTimetables = publishedOnly
      .map((tt) => {
        const filteredCells: Record<string, ITimetableCellAssignment> = {};
        Object.entries(tt.cells).forEach(([k, c]) => {
          const isMine =
            c.teacherId === myId ||
            substitutes.some((sub) => sub.timetableId === tt.id && sub.rowId === c.rowId && sub.columnId === c.columnId && sub.substituteTeacherId === myId && sub.status === 'APPROVED');
          if (isMine) filteredCells[k] = visibility.allowTeachersViewRoomsAndLabs ? c : { ...c, roomId: undefined, roomName: undefined };
        });
        return { ...tt, cells: filteredCells };
      })
      .filter((tt) => Object.keys(tt.cells).length > 0);

    const periods = deriveTeacherSchedule({ timetables: publishedOnly, teacherId: myId, substitutes });
    return { allowed: true, statusCode: 200, timetables: strippedTimetables, periods };
  }

  if (visibility.mode === 'OWN_PLUS_AUTHORIZED_CLASSES') {
    const authClasses = new Set(visibility.authorizedClassesByTeacher[myId] || []);
    if (viewer.requestedTeacherId && viewer.requestedTeacherId !== myId) {
      return {
        allowed: false,
        statusCode: 403,
        error: 'Cannot inspect another teacher timetable directly under OWN_PLUS_AUTHORIZED_CLASSES policy.',
        timetables: [],
        periods: [],
      };
    }
    if (viewer.requestedClassId && !authClasses.has(viewer.requestedClassId)) {
      return {
        allowed: false,
        statusCode: 403,
        error: `Class ${viewer.requestedClassId} is not in your authorized classes list.`,
        timetables: [],
        periods: [],
      };
    }

    const visibleTimetables = publishedOnly.filter((tt) => {
      if (authClasses.has(tt.classId)) return true;
      return Object.values(tt.cells).some((c) => c.teacherId === myId);
    });
    const sanitized = visibleTimetables.map((tt) => {
      if (authClasses.has(tt.classId)) return tt;
      const ownCells: Record<string, ITimetableCellAssignment> = {};
      Object.entries(tt.cells).forEach(([k, c]) => {
        if (c.teacherId === myId) ownCells[k] = c;
      });
      return { ...tt, cells: ownCells };
    });

    const periods = deriveTeacherSchedule({ timetables: publishedOnly, teacherId: myId, substitutes });
    return { allowed: true, statusCode: 200, timetables: sanitized, periods };
  }

  // Mode B: COMPLETE_COLLEGE
  const scoped = publishedOnly.filter((t) => (!viewer.requestedClassId || t.classId === viewer.requestedClassId));
  const periods = viewer.requestedTeacherId
    ? deriveTeacherSchedule({ timetables: scoped, teacherId: viewer.requestedTeacherId, substitutes })
    : deriveTeacherSchedule({ timetables: scoped, teacherId: myId, substitutes });

  return { allowed: true, statusCode: 200, timetables: scoped, periods };
}

// ==========================================
// REMINDER TEMPLATE & SCHEDULER ENGINE
// ==========================================

export function validateReminderTemplateVariables(body: string): { valid: boolean; invalidVars: string[] } {
  const matches = Array.from(body.matchAll(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g)).map((m) => m[1]);
  const allowedSet = new Set<string>(ALLOWED_REMINDER_VARIABLES);
  const invalidVars = matches.filter((v) => !allowedSet.has(v));
  return { valid: invalidVars.length === 0, invalidVars };
}

export function renderReminderMessage(templateBody: string, vars: Record<string, string | number | undefined>): string {
  return templateBody.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key: string) => {
    const val = vars[key];
    return val !== undefined && val !== '' ? String(val) : '';
  });
}

export function isTimestampInQuietHours(hhmm: string, quietStart: string, quietEnd: string): boolean {
  const t = parseTimeToMinutes(hhmm);
  const qs = parseTimeToMinutes(quietStart);
  const qe = parseTimeToMinutes(quietEnd);
  if (t < 0 || qs < 0 || qe < 0) return false;
  if (qs <= qe) return t >= qs && t < qe;
  // Overnight quiet window (e.g. 21:00 to 07:00)
  return t >= qs || t < qe;
}

export function generateReminderJobsForDate(params: {
  tenantId: string;
  collegeName: string;
  dateIso: string; // YYYY-MM-DD
  dayKey: string;  // MON, TUE...
  timetables: ITimetable[];
  substitutes: ISubstituteAssignment[];
  globalSettings: IReminderGlobalSettings;
  teacherOverrides: Record<string, ITeacherReminderOverride>;
  templates: IReminderTemplate[];
}): IReminderDeliveryLog[] {
  const {
    tenantId,
    collegeName,
    dateIso,
    dayKey,
    timetables,
    substitutes,
    globalSettings,
    teacherOverrides,
    templates,
  } = params;

  if (!globalSettings.remindersEnabled || !globalSettings.allNotificationsEnabled) {
    return [];
  }

  const isHoliday =
    globalSettings.weeklyHolidays.includes(dayKey) ||
    globalSettings.publicHolidays.includes(dateIso);

  const published = timetables.filter((t) => t.status === 'PUBLISHED');
  const jobs: IReminderDeliveryLog[] = [];
  const templateByKey = new Map(templates.map((t) => [t.key, t]));

  const teachersSeen = new Map<string, IDerivedTeacherPeriod[]>();
  published.forEach((tt) => {
    tt.rows.forEach((row) => {
      const col = tt.columns.find((c) => c.dayKey === dayKey);
      if (!col) return;
      const cell = tt.cells[cellKey(row.id, col.id)];
      if (!cell || cell.assignmentStatus === 'CANCELLED' || !cell.subjectId || !cell.teacherId) return;

      const sub = substitutes.find(
        (s) => s.timetableId === tt.id && s.date === dateIso && s.rowId === row.id && s.columnId === col.id && s.status === 'APPROVED',
      );
      const effectiveTeacherId = sub ? sub.substituteTeacherId : cell.teacherId;
      const effectiveTeacherName = sub ? sub.substituteTeacherName : (cell.teacherName || 'Faculty');

      const period: IDerivedTeacherPeriod = {
        timetableId: tt.id,
        timetableName: tt.name,
        timetableType: tt.timetableType,
        version: tt.version,
        rowId: row.id,
        columnId: col.id,
        day: dayKey,
        startTime: cell.startTime || row.startTime,
        endTime: cell.endTime || row.endTime,
        periodNumber: row.periodNumber,
        periodLabel: row.label,
        periodType: cell.periodType || row.rowType,
        subjectId: cell.subjectId,
        subjectName: cell.subjectName || 'Subject',
        classId: tt.classId,
        className: tt.className,
        sectionId: tt.sectionId,
        stream: tt.stream,
        teacherId: effectiveTeacherId,
        teacherName: effectiveTeacherName,
        roomId: cell.roomId,
        roomName: cell.roomName || 'Assigned Room',
        isSubstitute: Boolean(sub),
      };

      const arr = teachersSeen.get(effectiveTeacherId) || [];
      arr.push(period);
      teachersSeen.set(effectiveTeacherId, arr);
    });
  });

  teachersSeen.forEach((periods, teacherId) => {
    const sortedPeriods = periods.sort((a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime));
    const override = teacherOverrides[teacherId];
    if (override && !override.enabled) return;

    if (isHoliday && globalSettings.suppressRoutineOnHolidays && !(override?.holidayNotifications)) {
      return;
    }

    const intervals = override?.intervalsBeforeMin?.length
      ? override.intervalsBeforeMin
      : Array.from(new Set([...globalSettings.intervalsBeforeMin, ...globalSettings.customIntervalsMin]));

    const channels = (override?.channels?.length ? override.channels : Object.entries(globalSettings.enabledChannels)
      .filter(([, v]) => v)
      .map(([k]) => k)) as IReminderDeliveryLog['channel'][];

    const primaryChannel = channels[0] || 'IN_APP';

    sortedPeriods.forEach((p, idx) => {
      const nextPeriod = sortedPeriods[idx + 1];
      const startMins = parseTimeToMinutes(p.startTime);
      const endMins = parseTimeToMinutes(p.endTime);

      const vars = {
        teacher_name: p.teacherName,
        subject_name: p.subjectName,
        class_name: p.className,
        section: p.sectionId,
        stream: p.stream,
        period_number: p.periodNumber || idx + 1,
        start_time: formatTimeDisplay(p.startTime),
        end_time: formatTimeDisplay(p.endTime),
        room: p.roomName,
        day: dayKey,
        date: dateIso,
        college_name: collegeName,
        next_subject: nextPeriod?.subjectName || 'No further class',
        next_start_time: nextPeriod ? formatTimeDisplay(nextPeriod.startTime) : '-',
      };

      const pushJob = (offsetMin: number, templateKey: IReminderTemplate['key'], label: string) => {
        const targetMins = startMins - offsetMin;
        if (targetMins < 0) return;
        const hhmm = `${String(Math.floor(targetMins / 60)).padStart(2, '0')}:${String(targetMins % 60).padStart(2, '0')}`;

        const qStart = override?.quietHoursStart || globalSettings.quietHoursStart;
        const qEnd = override?.quietHoursEnd || globalSettings.quietHoursEnd;
        if (globalSettings.quietHoursEnabled && isTimestampInQuietHours(hhmm, qStart, qEnd)) {
          return;
        }

        const tpl = templateByKey.get(templateKey) || templateByKey.get('REMINDER_CUSTOM');
        const body = tpl ? renderReminderMessage(tpl.body, { ...vars, time_remaining: `${offsetMin} minutes` }) : label;
        const idempotencyKey = `${tenantId}:${p.timetableId}:v${p.version}:${teacherId}:${dateIso}:${p.rowId}:${offsetMin}:${primaryChannel}`;

        jobs.push({
          id: `rem-${p.timetableId}-${p.rowId}-${teacherId}-${offsetMin}`,
          idempotencyKey,
          tenantId,
          timetableId: p.timetableId,
          timetableVersion: p.version,
          teacherId,
          teacherName: p.teacherName,
          subjectName: p.subjectName,
          className: p.className,
          sectionId: p.sectionId,
          roomName: p.roomName,
          periodTime: `${formatTimeDisplay(p.startTime)} - ${formatTimeDisplay(p.endTime)}`,
          reminderType: label,
          templateKey,
          channel: primaryChannel,
          scheduledForIso: `${dateIso}T${hhmm}:00`,
          status: 'SCHEDULED',
          renderedMessage: body,
          retryCount: 0,
        });
      };

      const effectiveIntervals = globalSettings.allowMultipleReminders ? intervals : intervals.slice(0, 1);
      effectiveIntervals.forEach((mins) => {
        const key: IReminderTemplate['key'] =
          mins === 30 ? 'REMINDER_30M' : mins === 15 ? 'REMINDER_15M' : mins === 5 ? 'REMINDER_5M' : 'REMINDER_CUSTOM';
        pushJob(mins, key, `${mins}m Before Class${p.isSubstitute ? ' (Substitute)' : ''}`);
      });

      if (globalSettings.notifyClassStart) {
        pushJob(0, 'CLASS_STARTED', 'At Class Start');
      }

      if (globalSettings.notifyClassEnd && endMins > startMins) {
        const endHhmm = `${String(Math.floor(endMins / 60)).padStart(2, '0')}:${String(endMins % 60).padStart(2, '0')}`;
        const tpl = templateByKey.get('CLASS_ENDED');
        const msg = tpl
          ? renderReminderMessage(tpl.body, vars)
          : `Your ${p.subjectName} period has ended.${nextPeriod ? ` Next: ${nextPeriod.subjectName} at ${formatTimeDisplay(nextPeriod.startTime)}.` : ''}`;
        jobs.push({
          id: `rem-end-${p.timetableId}-${p.rowId}-${teacherId}`,
          idempotencyKey: `${tenantId}:${p.timetableId}:v${p.version}:${teacherId}:${dateIso}:${p.rowId}:end:${primaryChannel}`,
          tenantId,
          timetableId: p.timetableId,
          timetableVersion: p.version,
          teacherId,
          teacherName: p.teacherName,
          subjectName: p.subjectName,
          className: p.className,
          sectionId: p.sectionId,
          roomName: p.roomName,
          periodTime: `${formatTimeDisplay(p.startTime)} - ${formatTimeDisplay(p.endTime)}`,
          reminderType: 'At Class End',
          templateKey: 'CLASS_ENDED',
          channel: primaryChannel,
          scheduledForIso: `${dateIso}T${endHhmm}:00`,
          status: 'SCHEDULED',
          renderedMessage: msg,
          retryCount: 0,
        });
      }
    });
  });

  return jobs;
}
