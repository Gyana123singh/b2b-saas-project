import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '@businessos/shared') {
      return nextResolve(new URL('../../../packages/shared/dist/index.js', import.meta.url).href, context);
    }
    if (
      (context.parentURL || '').endsWith('.ts') &&
      specifier.startsWith('./') &&
      !specifier.endsWith('.ts') &&
      !specifier.endsWith('.js') &&
      !specifier.endsWith('.mjs')
    ) {
      return nextResolve(`${specifier}.ts`, context);
    }
    return nextResolve(specifier, context);
  },
});

const storage = new Map();
globalThis.localStorage = {
  getItem: (k) => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => storage.set(k, String(v)),
  removeItem: (k) => storage.delete(k),
  clear: () => storage.clear(),
};

const shared = await import('../../../packages/shared/dist/index.js');
const { useTimetableStore } = await import('../src/store/timetable-store.ts');

console.log('Running Dynamic Timetable & Teacher Reminder verification suite...');

// 1. Dynamic Creation & Structure Customization (Rows & Columns)
let createdId;
{
  const s = useTimetableStore.getState();
  const res = s.createTimetable({
    name: 'Class XII Science Sec B — Regular 2026-27',
    academicYear: '2026-27',
    admissionSession: '2026-27',
    stream: 'SCIENCE',
    classId: 'cls-xii-sci',
    sectionId: 'B',
    semester: 'Term 1',
    timetableType: 'REGULAR',
    workingDaysPreset: 'MON_SAT',
    effectiveStartDate: '2026-12-01',
    effectiveEndDate: '2027-04-30',
    defaultPeriodDurationMin: 50,
    defaultRoomId: 'rm-302',
  });
  assert.equal(res.ok, true);
  createdId = res.id;

  const afterCreate = useTimetableStore.getState();
  const tt = afterCreate.timetables.find((x) => x.id === createdId);
  assert.equal(tt.columns.length, 6, 'MON_SAT must create 6 columns');
  assert.equal(tt.rows.length, 5, 'Initial rows generated');

  // Add row, reorder row, duplicate row, delete row
  afterCreate.addRow(createdId, { label: 'Extra Seminar', rowType: 'CUSTOM_ACTIVITY', startTime: '14:00', endTime: '14:45' });
  let updated = useTimetableStore.getState().timetables.find((x) => x.id === createdId);
  assert.equal(updated.rows.length, 6);
  const extraRowId = updated.rows[5].id;
  useTimetableStore.getState().moveRow(createdId, extraRowId, 'UP');
  updated = useTimetableStore.getState().timetables.find((x) => x.id === createdId);
  assert.equal(updated.rows[4].id, extraRowId, 'Row must move up cleanly');

  useTimetableStore.getState().duplicateRow(createdId, extraRowId);
  updated = useTimetableStore.getState().timetables.find((x) => x.id === createdId);
  assert.equal(updated.rows.length, 7);
  useTimetableStore.getState().deleteRow(createdId, updated.rows[5].id);
  updated = useTimetableStore.getState().timetables.find((x) => x.id === createdId);
  assert.equal(updated.rows.length, 6);

  // Add & remove column
  useTimetableStore.getState().addColumn(createdId, 'Sunday Remediation', undefined, 'WEEKEND');
  updated = useTimetableStore.getState().timetables.find((x) => x.id === createdId);
  assert.equal(updated.columns.length, 7);
  useTimetableStore.getState().deleteColumn(createdId, updated.columns[6].id);
  assert.equal(useTimetableStore.getState().timetables.find((x) => x.id === createdId).columns.length, 6);
}

// 2. Cell edits, Copy/Paste, Day Duplication, Undo/Redo, Optimistic Concurrency Lock
{
  const s = useTimetableStore.getState();
  const tt = s.timetables.find((x) => x.id === createdId);
  const r0 = tt.rows[0].id;
  const r1 = tt.rows[1].id;
  s.updateCell(createdId, r0, 'MON', {
    startTime: '09:00',
    endTime: '09:50',
    subjectId: 'sub-phy',
    subjectName: 'Physics',
    teacherId: 'tch-1',
    teacherName: 'Dr. Marcus Sterling',
    roomId: 'rm-302',
    roomName: 'Room 302',
  });
  let cur = useTimetableStore.getState().timetables.find((x) => x.id === createdId);
  assert.equal(cur.cells[`${r0}::MON`].subjectId, 'sub-phy');

  // Undo & Redo
  useTimetableStore.getState().undo();
  cur = useTimetableStore.getState().timetables.find((x) => x.id === createdId);
  assert.equal(cur.cells[`${r0}::MON`], undefined, 'Undo must revert cell change');
  useTimetableStore.getState().redo();
  cur = useTimetableStore.getState().timetables.find((x) => x.id === createdId);
  assert.equal(cur.cells[`${r0}::MON`].subjectId, 'sub-phy', 'Redo must restore cell change');

  // Copy Day
  useTimetableStore.getState().copyDayTimetable(createdId, 'MON', 'TUE');
  cur = useTimetableStore.getState().timetables.find((x) => x.id === createdId);
  assert.equal(cur.cells[`${r0}::TUE`].subjectId, 'sub-phy');

  // Optimistic Concurrency Lock prevents stale overwrites
  const staleSave = useTimetableStore.getState().saveDraft(createdId, 999);
  assert.equal(staleSave.ok, false, 'Stale versionLock must fail concurrent overwrite');
  const freshSave = useTimetableStore.getState().saveDraft(createdId, cur.versionLock);
  assert.equal(freshSave.ok, true);
}

// 3. Conflict Detection: Teacher Collision, Room Collision, Invalid Time Range, Override
{
  const s = useTimetableStore.getState();
  const tt = s.timetables.find((x) => x.id === createdId);
  const r0 = tt.rows[0].id;
  // Compare against seeded PUBLISHED tt-xi-sci-a where tch-1 (Dr. Marcus Sterling) & rm-101 are busy MON 09:00-09:45!
  s.updateCell(createdId, r0, 'MON', {
    startTime: '09:00',
    endTime: '09:45',
    subjectId: 'sub-phy',
    subjectName: 'Physics',
    teacherId: 'tch-1',
    teacherName: 'Dr. Marcus Sterling',
    roomId: 'rm-101',
    roomName: 'Lecture Hall 101',
  });
  const cur = useTimetableStore.getState().timetables.find((x) => x.id === createdId);
  const report = shared.validateTimetableGridConflicts({
    timetable: cur,
    otherTimetables: useTimetableStore.getState().timetables,
    teachers: s.teachers,
    mappings: s.mappings,
    requireTeacherSubjectMapping: true,
  });
  assert.equal(report.isPublishReady, false, 'Conflicting grid must block publish');
  assert.ok(report.conflicts.some((c) => c.kind === 'TEACHER_CONFLICT'), 'Expected TEACHER_CONFLICT');
  assert.ok(report.conflicts.some((c) => c.kind === 'ROOM_CONFLICT'), 'Expected ROOM_CONFLICT');

  // Verify publish blocks cleanly
  const pubFail = useTimetableStore.getState().publishTimetable(createdId, 'Should fail');
  assert.equal(pubFail.ok, false);

  // Move to non-conflicting teacher/room or override -> publish
  useTimetableStore.getState().updateCell(createdId, r0, 'MON', {
    teacherId: 'tch-5',
    teacherName: 'Prof. Hannah Alvarez',
    subjectId: 'sub-math',
    subjectName: 'Mathematics',
    roomId: 'rm-302',
    roomName: 'Room 302',
  });
  // Pick a quiet afternoon time on r0 so Tuesday copy doesn't clash
  useTimetableStore.getState().updateRowConfig(createdId, r0, { startTime: '15:00', endTime: '15:45' });
  useTimetableStore.getState().updateCell(createdId, r0, 'TUE', { startTime: '15:00', endTime: '15:45', roomId: 'rm-302', roomName: 'Room 302' });

  useTimetableStore.getState().setActiveActor('PRINCIPAL');
  useTimetableStore.getState().approveTimetable(createdId);
  const pubOk = useTimetableStore.getState().publishTimetable(createdId, 'Published clean afternoon slot', true);
  assert.equal(pubOk.ok, true, 'Approved & conflict-free timetable must publish');
}

// 4. Visibility API-Level Enforcement (Mode A, B, C & Student Isolation)
{
  const s = useTimetableStore.getState();

  // Mode A: OWN_ONLY
  s.updateVisibilitySettings({ mode: 'OWN_ONLY' });
  const ownOk = shared.filterVisibleTimetablesForViewer({
    timetables: s.timetables,
    visibility: useTimetableStore.getState().visibilitySettings,
    viewer: { role: 'TEACHER', teacherId: 'tch-1' },
  });
  assert.equal(ownOk.allowed, true);
  assert.ok(ownOk.periods.every((p) => p.teacherId === 'tch-1'), 'Teacher OWN_ONLY must only expose own periods');

  const snoopingBlocked = shared.filterVisibleTimetablesForViewer({
    timetables: s.timetables,
    visibility: useTimetableStore.getState().visibilitySettings,
    viewer: { role: 'TEACHER', teacherId: 'tch-1', requestedTeacherId: 'tch-3' },
  });
  assert.equal(snoopingBlocked.allowed, false);
  assert.equal(snoopingBlocked.statusCode, 403, 'Querying another teacher under OWN_ONLY must return 403');

  // Mode C: OWN_PLUS_AUTHORIZED_CLASSES
  s.updateVisibilitySettings({
    mode: 'OWN_PLUS_AUTHORIZED_CLASSES',
    authorizedClassesByTeacher: { 'tch-1': ['cls-xi-sci'] },
  });
  const authClassOk = shared.filterVisibleTimetablesForViewer({
    timetables: s.timetables,
    visibility: useTimetableStore.getState().visibilitySettings,
    viewer: { role: 'TEACHER', teacherId: 'tch-1', requestedClassId: 'cls-xi-sci' },
  });
  assert.equal(authClassOk.allowed, true);
  const unauthClassDenied = shared.filterVisibleTimetablesForViewer({
    timetables: s.timetables,
    visibility: useTimetableStore.getState().visibilitySettings,
    viewer: { role: 'TEACHER', teacherId: 'tch-1', requestedClassId: 'cls-xi-com' },
  });
  assert.equal(unauthClassDenied.allowed, false);
  assert.equal(unauthClassDenied.statusCode, 403);

  // Mode B: COMPLETE_COLLEGE
  s.updateVisibilitySettings({ mode: 'COMPLETE_COLLEGE' });
  const fullCollege = shared.filterVisibleTimetablesForViewer({
    timetables: s.timetables,
    visibility: useTimetableStore.getState().visibilitySettings,
    viewer: { role: 'TEACHER', teacherId: 'tch-1', requestedClassId: 'cls-xi-com' },
  });
  assert.equal(fullCollege.allowed, true);
  assert.ok(fullCollege.timetables.some((t) => t.classId === 'cls-xi-com'));

  // Student Portal Isolation
  const studentView = shared.filterVisibleTimetablesForViewer({
    timetables: s.timetables,
    visibility: useTimetableStore.getState().visibilitySettings,
    viewer: { role: 'STUDENT', studentClassId: 'cls-xi-sci', studentSectionId: 'A' },
  });
  assert.equal(studentView.allowed, true);
  assert.ok(studentView.timetables.every((t) => t.classId === 'cls-xi-sci' && t.sectionId === 'A'));
}

// 5. Substitute Assignment, Version Restore & Teacher Reminder Engine
{
  const s = useTimetableStore.getState();

  // Restore v1 of tt-xi-sci-a as new publication v3
  const vBefore = s.timetables.find((x) => x.id === 'tt-xi-sci-a').version;
  const restoreRes = s.restoreVersion('tt-xi-sci-a', 1);
  assert.equal(restoreRes.ok, true);
  assert.equal(useTimetableStore.getState().timetables.find((x) => x.id === 'tt-xi-sci-a').version, vBefore + 1);

  // Template variable validation & Custom Hour formatter
  assert.equal(shared.formatTimeDisplay('09:05', 'CUSTOM', '{HH}h{mm}'), '09h05');
  assert.equal(shared.formatTimeDisplay('14:30', 'CUSTOM', 'Hr {h}:{mm} {AM}'), 'Hr 2:30 PM');
  const badTpl = shared.validateReminderTemplateVariables('Hi {{unknown_var}}');
  assert.equal(badTpl.valid, false);
  assert.deepEqual(badTpl.invalidVars, ['unknown_var']);

  // Generate reminders on a normal working day (Monday)
  const monJobs = shared.generateReminderJobsForDate({
    tenantId: 'tenant-rc',
    collegeName: 'Nalanda Residential College',
    dateIso: '2026-11-30',
    dayKey: 'MON',
    timetables: useTimetableStore.getState().timetables,
    substitutes: useTimetableStore.getState().substitutes,
    globalSettings: useTimetableStore.getState().reminderGlobal,
    teacherOverrides: useTimetableStore.getState().teacherReminderOverrides,
    templates: useTimetableStore.getState().templates,
  });
  assert.ok(monJobs.length >= 6, 'Expected multi-interval + start/end reminders on MON');

  // Holiday suppression check (Sunday & Republic Day)
  const sunJobs = shared.generateReminderJobsForDate({
    tenantId: 'tenant-rc',
    collegeName: 'Nalanda Residential College',
    dateIso: '2026-11-29',
    dayKey: 'SUN',
    timetables: useTimetableStore.getState().timetables,
    substitutes: useTimetableStore.getState().substitutes,
    globalSettings: useTimetableStore.getState().reminderGlobal,
    teacherOverrides: useTimetableStore.getState().teacherReminderOverrides,
    templates: useTimetableStore.getState().templates,
  });
  assert.equal(sunJobs.length, 0, 'Routine reminders must be suppressed on weekly holiday SUN');

  const holidayJobs = shared.generateReminderJobsForDate({
    tenantId: 'tenant-rc',
    collegeName: 'Nalanda Residential College',
    dateIso: '2026-01-26',
    dayKey: 'MON',
    timetables: useTimetableStore.getState().timetables,
    substitutes: useTimetableStore.getState().substitutes,
    globalSettings: useTimetableStore.getState().reminderGlobal,
    teacherOverrides: useTimetableStore.getState().teacherReminderOverrides,
    templates: useTimetableStore.getState().templates,
  });
  assert.equal(holidayJobs.length, 0, 'Routine reminders must be suppressed on configured public holiday');

  // Worker processing & Failed Retry
  const processedCount = useTimetableStore.getState().processDueRemindersNow();
  assert.ok(processedCount >= 1);
  const failedJob = useTimetableStore.getState().deliveryLogs.find((l) => l.status === 'FAILED');
  if (failedJob) {
    useTimetableStore.getState().retryFailedDelivery(failedJob.id);
    const retried = useTimetableStore.getState().deliveryLogs.find((l) => l.id === failedJob.id);
    assert.notEqual(retried.status, 'FAILED');
    assert.ok(retried.retryCount >= 2);
  }
}

console.log('ALL TIMETABLE, VISIBILITY & REMINDER VERIFICATION SUITES PASSED!');
