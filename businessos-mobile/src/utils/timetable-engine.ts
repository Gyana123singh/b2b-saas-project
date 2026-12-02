export type TimetableStatus = 'DRAFT' | 'UNDER_REVIEW' | 'APPROVED' | 'PUBLISHED' | 'ARCHIVED';
export type TimetableType = 'REGULAR' | 'EXAMINATION' | 'PRACTICAL_LAB' | 'SPECIAL' | 'REVISION' | 'WEEKEND' | 'CUSTOM';
export type TimetableRowType = 'TEACHING_PERIOD' | 'BREAK' | 'LUNCH' | 'ASSEMBLY' | 'LIBRARY' | 'SPORTS' | 'PRACTICAL' | 'EXAMINATION' | 'FREE_PERIOD' | 'CUSTOM_ACTIVITY';
export type WorkingDaysPreset = 'MON_FRI' | 'MON_SAT' | 'MON_SUN' | 'CUSTOM';
export type TimetableVisibilityMode = 'OWN_ONLY' | 'COMPLETE_COLLEGE' | 'OWN_PLUS_AUTHORIZED_CLASSES';
export type ReminderChannel = 'IN_APP' | 'MOBILE_PUSH' | 'EMAIL' | 'SMS' | 'WHATSAPP';
export type ReminderDeliveryStatus = 'SCHEDULED' | 'QUEUED' | 'PROCESSING' | 'ACCEPTED_BY_PROVIDER' | 'DELIVERED' | 'FAILED' | 'CANCELLED' | 'EXPIRED';
export type SubstituteStatus = 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export interface IAcademicSubjectRef { id: string; code: string; name: string; department: string; streams: string[]; eligibleClasses: string[]; isPractical?: boolean; defaultRoomId?: string; }
export interface IAcademicTeacherRef { id: string; userId?: string; name: string; department: string; specialization: string; email: string; phone: string; maxWeeklyPeriods: number; unavailableSlots?: { dayKey: string; startTime: string; endTime: string; reason?: string }[]; workingHours?: { start: string; end: string }; active: boolean; }
export interface IAcademicClassRef { id: string; name: string; stream: string; sections: string[]; academicYear: string; defaultRoomId?: string; }
export interface IAcademicRoomRef { id: string; code: string; name: string; building: string; type: 'CLASSROOM' | 'LABORATORY' | 'AUDITORIUM' | 'SEMINAR_HALL' | 'STUDY_HALL'; capacity: number; }
export interface ITeacherSubjectMapping { id: string; teacherId: string; subjectId: string; academicYear: string; stream: string; classId: string; section?: string; isPractical: boolean; roomId?: string; maxWeeklyPeriods: number; active: boolean; }
export interface ITimetableRowConfig { id: string; label: string; periodNumber?: number; rowType: TimetableRowType; startTime: string; endTime: string; customHourLabel?: string; heightPx?: number; requireTeacherForBreak?: boolean; }
export interface ITimetableColumnConfig { id: string; dayKey: string; label: string; columnType: 'WORKING_DAY' | 'WEEKEND' | 'SPECIAL_SESSION' | 'CUSTOM'; widthPx?: number; }
export interface ITimetableCellAssignment { rowId: string; columnId: string; periodId: string; day: string; startTime: string; endTime: string; periodType: TimetableRowType; subjectId?: string; subjectName?: string; teacherId?: string; teacherName?: string; coTeacherIds?: string[]; classId: string; sectionId: string; streamId: string; roomId?: string; roomName?: string; customLabel?: string; notes?: string; assignmentStatus: 'ASSIGNED' | 'UNASSIGNED' | 'CONFLICT_OVERRIDDEN' | 'CANCELLED' | 'SUBSTITUTED'; overrideReason?: string; changedSinceLastVersion?: boolean; }
export interface ITimetable { id: string; tenantId: string; name: string; academicYear: string; admissionSession: string; stream: string; classId: string; className: string; sectionId: string; semester?: string; timetableType: TimetableType; workingDaysPreset: WorkingDaysPreset; effectiveStartDate: string; effectiveEndDate: string; defaultPeriodDurationMin: number; defaultRoomId?: string; status: TimetableStatus; version: number; versionLock: number; rows: ITimetableRowConfig[]; columns: ITimetableColumnConfig[]; cells: Record<string, ITimetableCellAssignment>; createdBy: string; updatedBy: string; reviewedBy?: string; approvedBy?: string; publishedBy?: string; publishedAt?: string; createdAt: string; updatedAt: string; }
export interface ITimetableVersion { id: string; timetableId: string; version: number; statusAtSnapshot: TimetableStatus; publishedBy: string; publishedAt: string; changeSummary: string; rows: ITimetableRowConfig[]; columns: ITimetableColumnConfig[]; cells: Record<string, ITimetableCellAssignment>; }
export interface ISubstituteAssignment { id: string; timetableId: string; date: string; dayKey: string; rowId: string; columnId: string; startTime: string; endTime: string; classId: string; className: string; sectionId: string; subjectId: string; subjectName: string; roomId?: string; roomName?: string; originalTeacherId: string; originalTeacherName: string; substituteTeacherId: string; substituteTeacherName: string; reason: string; status: SubstituteStatus; assignedBy: string; createdAt: string; }
export interface ITimetableConflict { id: string; severity: 'ERROR' | 'WARNING'; kind: string; timetableId: string; cellKey?: string; rowId: string; columnId?: string; day?: string; startTime: string; endTime: string; message: string; teacherId?: string; roomId?: string; overridden?: boolean; }
export interface ITimetableVisibilitySettings { mode: TimetableVisibilityMode; authorizedClassesByTeacher: Record<string, string[]>; allowTeachersViewMobile: boolean; allowTeachersDownload: boolean; allowTeachersPrint: boolean; allowTeachersViewPreviousVersions: boolean; allowTeachersViewChanges: boolean; allowTeachersViewSubstitutes: boolean; allowTeachersViewRoomsAndLabs: boolean; allowTeachersCustomizeReminders: boolean; }
export interface ITimetableGeneralSettings { defaultView: 'DAILY' | 'WEEKLY' | 'LIST' | 'CALENDAR'; institutionTimezone: string; timeFormat: '12H' | '24H' | 'CUSTOM'; customHourFormat?: string; firstDayOfWeek: string; defaultWorkingDays: string[]; defaultAcademicYear: string; defaultPeriodDurationMin: number; minPeriodDurationMin: number; maxPeriodDurationMin: number; allowOverlappingPeriods: boolean; requireTeacherSubjectMapping: boolean; allowMultipleTeachersPerPeriod: boolean; allowCoTeaching: boolean; defaultMaxWeeklyPeriodsPerTeacher: number; requireApprovalForTeacherReassignment: boolean; requirePrincipalApprovalToPublish: boolean; allowScheduledPublication: boolean; notifyTeachersOnPublish: boolean; notifyStudentsOnPublish: boolean; requireReasonForEmergencyChanges: boolean; }
export interface IReminderTemplate { id: string; key: 'REMINDER_30M' | 'REMINDER_15M' | 'REMINDER_5M' | 'REMINDER_CUSTOM' | 'CLASS_STARTED' | 'CLASS_ENDED' | 'BREAK_ENDING' | 'ROOM_CHANGED' | 'TIMETABLE_CHANGED' | 'SUBSTITUTE_ASSIGNED' | 'DAILY_SUMMARY' | 'WEEKLY_SUMMARY'; name: string; subject: string; body: string; enabled: boolean; channels: ReminderChannel[]; }
export interface ITeacherReminderOverride { teacherId: string; enabled: boolean; intervalsBeforeMin: number[]; channels: ReminderChannel[]; dailyScheduleEnabled: boolean; weeklyScheduleEnabled: boolean; quietHoursStart?: string; quietHoursEnd?: string; weekendNotifications: boolean; holidayNotifications: boolean; managedByAdmin: boolean; }
export interface IReminderGlobalSettings { remindersEnabled: boolean; allNotificationsEnabled: boolean; allowMultipleReminders: boolean; intervalsBeforeMin: number[]; customIntervalsMin: number[]; notifyClassStart: boolean; notifyClassEnd: boolean; notifyNextClass: boolean; notifyDailyTimetable: boolean; dailySummaryTime: string; notifyEndOfDaySummary: boolean; endOfDaySummaryTime: string; notifyWeeklyTimetable: boolean; notifyTimetableChanges: boolean; notifySubstitutes: boolean; notifyRoomChanges: boolean; notifyEmergencyChanges: boolean; notifyBreakTransitions: boolean; categorySchedules: { category: string; enabled: boolean; intervalsBeforeMin: number[]; notifyAtStart: boolean; notifyAtEnd: boolean }[]; enabledChannels: Record<ReminderChannel, boolean>; quietHoursEnabled: boolean; quietHoursStart: string; quietHoursEnd: string; weeklyHolidays: string[]; publicHolidays: string[]; suppressRoutineOnHolidays: boolean; maxRetryCount: number; retryDelaySec: number; }
export interface IReminderDeliveryLog { id: string; idempotencyKey: string; tenantId: string; timetableId: string; timetableVersion: number; teacherId: string; teacherName: string; subjectName: string; className: string; sectionId: string; roomName?: string; periodTime: string; reminderType: string; templateKey: IReminderTemplate['key']; channel: ReminderChannel; scheduledForIso: string; processedAtIso?: string; status: ReminderDeliveryStatus; renderedMessage: string; providerResponse?: string; failureReason?: string; retryCount: number; }
export interface IDerivedTeacherPeriod { timetableId: string; timetableName: string; timetableType: TimetableType; version: number; rowId: string; columnId: string; day: string; startTime: string; endTime: string; periodNumber?: number; periodLabel: string; periodType: TimetableRowType; subjectId?: string; subjectName: string; classId: string; className: string; sectionId: string; stream: string; teacherId?: string; teacherName: string; roomId?: string; roomName: string; isSubstitute?: boolean; changedSinceLastVersion?: boolean; }

export function parseTimeToMinutes(hhmm: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec((hhmm || '').trim());
  if (!m) return -1;
  const h = Number(m[1]);
  const min = Number(m[2]);
  return h >= 0 && h <= 23 && min >= 0 && min <= 59 ? h * 60 + min : -1;
}

export function formatTimeDisplay(hhmm: string, format: '12H' | '24H' | 'CUSTOM' = '12H', customPattern = '{HH}:{mm} hrs'): string {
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
  if (format === '24H') return `${HH}:${mm}`;
  return `${hh}:${mm} ${suffix}`;
}

export function intervalsOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  const s1 = parseTimeToMinutes(aStart);
  const e1 = parseTimeToMinutes(aEnd);
  const s2 = parseTimeToMinutes(bStart);
  const e2 = parseTimeToMinutes(bEnd);
  return s1 >= 0 && e1 >= 0 && s2 >= 0 && e2 >= 0 && s1 < e2 && s2 < e1;
}

export function cellKey(rowId: string, columnId: string): string {
  return `${rowId}::${columnId}`;
}

const TEACHING_TYPES = new Set(['TEACHING_PERIOD', 'PRACTICAL', 'EXAMINATION']);

export function validateTimetableGridConflicts(params: {
  timetable: ITimetable;
  otherTimetables: ITimetable[];
  teachers: IAcademicTeacherRef[];
  mappings: ITeacherSubjectMapping[];
  requireTeacherSubjectMapping?: boolean;
}) {
  const { timetable, otherTimetables, teachers, mappings, requireTeacherSubjectMapping = true } = params;
  const conflicts: ITimetableConflict[] = [];
  let unassignedCount = 0;
  const activePeers = otherTimetables.filter((o) => o.id !== timetable.id && (o.status === 'PUBLISHED' || o.status === 'APPROVED'));
  const teacherMap = new Map(teachers.map((t) => [t.id, t]));

  for (const row of timetable.rows) {
    for (const col of timetable.columns) {
      const k = cellKey(row.id, col.id);
      const cell = timetable.cells[k];
      const pType = cell?.periodType || row.rowType;
      const startTime = cell?.startTime || row.startTime;
      const endTime = cell?.endTime || row.endTime;
      if (parseTimeToMinutes(startTime) >= parseTimeToMinutes(endTime)) {
        conflicts.push({ id: `c-tm-${k}`, severity: 'ERROR', kind: 'INVALID_TIME_RANGE', timetableId: timetable.id, cellKey: k, rowId: row.id, columnId: col.id, startTime, endTime, message: `${col.label} ${row.label}: Start time must be before End time.` });
      }
      if (!TEACHING_TYPES.has(pType)) continue;
      if (!cell?.subjectId || !cell?.teacherId) {
        unassignedCount++;
        continue;
      }
      if (requireTeacherSubjectMapping && !mappings.some((m) => m.active && m.teacherId === cell.teacherId && m.subjectId === cell.subjectId)) {
        conflicts.push({ id: `c-map-${k}`, severity: 'WARNING', kind: 'TEACHER_SUBJECT_MISMATCH', timetableId: timetable.id, cellKey: k, rowId: row.id, columnId: col.id, startTime, endTime, message: `${teacherMap.get(cell.teacherId)?.name || cell.teacherName} not mapped to ${cell.subjectName}.` });
      }
      for (const peer of activePeers) {
        Object.values(peer.cells).forEach((pc) => {
          if (pc.day !== col.dayKey || !intervalsOverlap(startTime, endTime, pc.startTime, pc.endTime)) return;
          if (pc.teacherId === cell.teacherId) {
            conflicts.push({ id: `c-t-${k}-${peer.id}`, severity: 'ERROR', kind: 'TEACHER_CONFLICT', timetableId: timetable.id, cellKey: k, rowId: row.id, columnId: col.id, startTime, endTime, message: `Teacher conflict with ${peer.className} ${peer.sectionId}.` });
          }
          if (cell.roomId && pc.roomId === cell.roomId) {
            conflicts.push({ id: `c-r-${k}-${peer.id}`, severity: 'ERROR', kind: 'ROOM_CONFLICT', timetableId: timetable.id, cellKey: k, rowId: row.id, columnId: col.id, startTime, endTime, message: `Room ${cell.roomName} busy in ${peer.className}.` });
          }
        });
      }
    }
  }
  return { conflicts, unassignedCount, isPublishReady: !conflicts.some((c) => c.severity === 'ERROR' && !c.overridden) };
}

export function filterVisibleTimetablesForViewer(params: {
  timetables: ITimetable[];
  visibility: ITimetableVisibilitySettings;
  substitutes?: ISubstituteAssignment[];
  viewer: { role: 'ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT'; teacherId?: string; studentClassId?: string; studentSectionId?: string; requestedTeacherId?: string; requestedClassId?: string };
}): { allowed: boolean; statusCode: 200 | 403; error?: string; timetables: ITimetable[]; periods: IDerivedTeacherPeriod[] } {
  const { timetables, visibility, substitutes = [], viewer } = params;
  const published = timetables.filter((t) => t.status === 'PUBLISHED');
  if (viewer.role === 'STUDENT' || viewer.role === 'PARENT') {
    const scoped = published.filter((t) => (!viewer.studentClassId || t.classId === viewer.studentClassId) && (!viewer.studentSectionId || t.sectionId === viewer.studentSectionId));
    const periods: IDerivedTeacherPeriod[] = [];
    scoped.forEach((tt) => tt.rows.forEach((r) => tt.columns.forEach((col) => {
      const c = tt.cells[cellKey(r.id, col.id)];
      periods.push({ timetableId: tt.id, timetableName: tt.name, timetableType: tt.timetableType, version: tt.version, rowId: r.id, columnId: col.id, day: col.dayKey, startTime: c?.startTime || r.startTime, endTime: c?.endTime || r.endTime, periodLabel: r.label, periodType: c?.periodType || r.rowType, subjectName: c?.subjectName || r.label, classId: tt.classId, className: tt.className, sectionId: tt.sectionId, stream: tt.stream, teacherName: c?.teacherName || '', roomName: c?.roomName || '' });
    })));
    return { allowed: true, statusCode: 200, timetables: scoped, periods };
  }
  const myId = viewer.teacherId || '';
  if (visibility.mode === 'OWN_ONLY' && viewer.requestedTeacherId && viewer.requestedTeacherId !== myId) {
    return { allowed: false, statusCode: 403, error: 'Restricted to own timetable only', timetables: [], periods: [] };
  }
  const periods: IDerivedTeacherPeriod[] = [];
  published.forEach((tt) => Object.values(tt.cells).forEach((c) => {
    const sub = substitutes.find((s) => s.timetableId === tt.id && s.rowId === c.rowId && s.columnId === c.columnId && s.status === 'APPROVED');
    const mine = c.teacherId === myId || sub?.substituteTeacherId === myId;
    if (visibility.mode !== 'COMPLETE_COLLEGE' && !mine) return;
    periods.push({ timetableId: tt.id, timetableName: tt.name, timetableType: tt.timetableType, version: tt.version, rowId: c.rowId, columnId: c.columnId, day: c.day, startTime: c.startTime, endTime: c.endTime, periodLabel: c.periodId, periodType: c.periodType, subjectId: c.subjectId, subjectName: c.subjectName || 'Session', classId: tt.classId, className: tt.className, sectionId: tt.sectionId, stream: tt.stream, teacherId: sub ? sub.substituteTeacherId : c.teacherId, teacherName: sub ? sub.substituteTeacherName : (c.teacherName || ''), roomName: c.roomName || '', isSubstitute: sub?.substituteTeacherId === myId });
  }));
  return { allowed: true, statusCode: 200, timetables: published, periods };
}

export function generateReminderJobsForDate(params: {
  tenantId: string; collegeName: string; dateIso: string; dayKey: string; timetables: ITimetable[]; substitutes: ISubstituteAssignment[]; globalSettings: IReminderGlobalSettings; teacherOverrides: Record<string, ITeacherReminderOverride>; templates: IReminderTemplate[];
}): IReminderDeliveryLog[] {
  const { tenantId, dateIso, dayKey, timetables, globalSettings, templates } = params;
  if (!globalSettings.remindersEnabled || globalSettings.weeklyHolidays.includes(dayKey) || globalSettings.publicHolidays.includes(dateIso)) return [];
  const logs: IReminderDeliveryLog[] = [];
  const tpl = templates[0];
  timetables.filter((t) => t.status === 'PUBLISHED').forEach((tt) => {
    Object.values(tt.cells).forEach((c) => {
      if (c.day !== dayKey || !c.teacherId || !c.subjectName) return;
      globalSettings.intervalsBeforeMin.slice(0, 1).forEach((mins) => {
        logs.push({
          id: `mrem-${tt.id}-${c.rowId}-${c.teacherId}-${mins}`,
          idempotencyKey: `${tenantId}:${tt.id}:v${tt.version}:${c.teacherId}:${dateIso}:${c.rowId}:${mins}`,
          tenantId,
          timetableId: tt.id,
          timetableVersion: tt.version,
          teacherId: c.teacherId!,
          teacherName: c.teacherName || 'Faculty',
          subjectName: c.subjectName || 'Subject',
          className: tt.className,
          sectionId: tt.sectionId,
          roomName: c.roomName,
          periodTime: `${formatTimeDisplay(c.startTime)} - ${formatTimeDisplay(c.endTime)}`,
          reminderType: `${mins}m Before Class`,
          templateKey: tpl?.key || 'REMINDER_15M',
          channel: 'MOBILE_PUSH',
          scheduledForIso: `${dateIso}T${c.startTime}:00`,
          status: 'SCHEDULED',
          renderedMessage: `Your ${c.subjectName} class (${tt.className} ${tt.sectionId}) starts in ${mins} mins in ${c.roomName || 'Campus'}.`,
          retryCount: 0,
        });
      });
    });
  });
  return logs;
}
