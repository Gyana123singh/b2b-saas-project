import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { registerHooks } from 'node:module';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sharedDistUrl = pathToFileURL(path.resolve(__dirname, '../../../packages/shared/dist/index.js')).href;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '@businessos/shared') {
      return { url: sharedDistUrl, shortCircuit: true };
    }
    if ((context.parentURL || '').endsWith('.ts') && specifier.startsWith('.')) {
      return nextResolve(`${specifier}.ts`, context);
    }
    return nextResolve(specifier, context);
  },
});

const shared = await import('@businessos/shared');
const {
  validateGradingRanges,
  resolveGradeForPct,
  generateSeatingAllocations,
  validateExamScheduleAndInvigilation,
  calculateClassResultSheet,
  assertTeacherSubjectPermission,
  filterResultsForStudentOrParent,
} = shared;

console.log('=== Examination Management E2E Engine & Security Verification ===\n');

// ---------------------------------------------------------
// SUITE 1: Grading Range Overlap, Gap & Lookup Validation
// ---------------------------------------------------------
const overlapCheck = validateGradingRanges([
  { id: '1', gradeName: 'A', minPercentage: 80, maxPercentage: 100, gradePoint: 9, description: '', isPass: true, remarks: '' },
  { id: '2', gradeName: 'B', minPercentage: 60, maxPercentage: 82, gradePoint: 7, description: '', isPass: true, remarks: '' },
]);
assert.equal(overlapCheck.valid, false, 'Overlapping grading percentages must be rejected');

const validScheme = {
  id: 'gs-1',
  name: '10-Point Absolute',
  applicableCategories: ['HALF_YEARLY'],
  applicableStreams: ['SCIENCE'],
  applicableClasses: ['cls-xi-sci'],
  academicYear: '2026-27',
  active: true,
  ranges: [
    { id: 'r1', gradeName: 'A+', minPercentage: 90, maxPercentage: 100, gradePoint: 10, description: 'Distinction', isPass: true, remarks: '' },
    { id: 'r2', gradeName: 'A', minPercentage: 80, maxPercentage: 89.99, gradePoint: 9, description: 'Excellent', isPass: true, remarks: '' },
    { id: 'r3', gradeName: 'B', minPercentage: 60, maxPercentage: 79.99, gradePoint: 7, description: 'Good', isPass: true, remarks: '' },
    { id: 'r4', gradeName: 'D', minPercentage: 33, maxPercentage: 59.99, gradePoint: 4, description: 'Pass', isPass: true, remarks: '' },
    { id: 'r5', gradeName: 'F', minPercentage: 0, maxPercentage: 32.99, gradePoint: 0, description: 'Fail', isPass: false, remarks: '' },
  ],
};
assert.equal(validateGradingRanges(validScheme.ranges).valid, true);
assert.equal(resolveGradeForPct(92.5, validScheme).gradeName, 'A+');
assert.equal(resolveGradeForPct(31.2, validScheme).gradeName, 'F');
console.log('[PASS] Suite 1: Grading validation & boundary grade lookup verified.');

// ---------------------------------------------------------
// SUITE 2: Auto-Seating Strategies, Mixed Separation & Capacity Limits
// ---------------------------------------------------------
const rooms = [
  { id: 'rm-1', name: 'Hall 1', roomNumber: 'H-1', building: 'Block A', floor: 1, roomType: 'EXAM_HALL', rows: 2, columns: 2, benchesCount: 4, seatsPerBench: 1, totalCapacity: 4, availableSeats: 4, status: 'ACTIVE' },
  { id: 'rm-2', name: 'Hall 2', roomNumber: 'H-2', building: 'Block A', floor: 1, roomType: 'EXAM_HALL', rows: 2, columns: 2, benchesCount: 4, seatsPerBench: 1, totalCapacity: 4, availableSeats: 4, status: 'ACTIVE' },
];
const candidates = [
  { id: 's1', name: 'Stu 1', rollNo: 'SCI-01', admissionNo: 'A1', classId: 'cls-xi-sci', className: 'XI Sci', sectionId: 'A', stream: 'SCIENCE' },
  { id: 's2', name: 'Stu 2', rollNo: 'SCI-02', admissionNo: 'A2', classId: 'cls-xi-sci', className: 'XI Sci', sectionId: 'A', stream: 'SCIENCE' },
  { id: 's3', name: 'Stu 3', rollNo: 'SCI-03', admissionNo: 'A3', classId: 'cls-xi-sci', className: 'XI Sci', sectionId: 'A', stream: 'SCIENCE' },
  { id: 's4', name: 'Stu 4', rollNo: 'COM-02', admissionNo: 'A4', classId: 'cls-xi-com', className: 'XI Com', sectionId: 'A', stream: 'COMMERCE' },
  { id: 's5', name: 'Stu 5', rollNo: 'ART-01', admissionNo: 'A5', classId: 'cls-xi-art', className: 'XI Art', sectionId: 'A', stream: 'ARTS' },
  { id: 's6', name: 'Stu 6', rollNo: 'ART-02', admissionNo: 'A6', classId: 'cls-xi-art', className: 'XI Art', sectionId: 'A', stream: 'ARTS' },
  { id: 's7', name: 'Stu 7', rollNo: 'SCI-03', admissionNo: 'A7', classId: 'cls-xi-sci', className: 'XI Sci', sectionId: 'A', stream: 'SCIENCE' },
  { id: 's8', name: 'Stu 8', rollNo: 'COM-03', admissionNo: 'A8', classId: 'cls-xi-com', className: 'XI Com', sectionId: 'A', stream: 'COMMERCE' },
  { id: 's9', name: 'Stu 9', rollNo: 'ART-03', admissionNo: 'A9', classId: 'cls-xi-art', className: 'XI Art', sectionId: 'A', stream: 'ARTS' },
];

const seatingRes = generateSeatingAllocations({
  examId: 'ex-1',
  examDate: '2026-10-12',
  session: 'MORNING',
  candidates,
  rooms,
  strategy: 'MIXED_CLASS',
  avoidConsecutiveSameClass: true,
});
assert.equal(seatingRes.allocations.length, 8, 'Should seat exact total room capacity (8 seats)');
assert.equal(seatingRes.unallocatedStudents.length, 1, 'Should surface exact overflow count (1 unallocated student)');
assert.equal(new Set(seatingRes.allocations.map((a) => a.studentId)).size, 8, 'Zero duplicate student seat allocations');
assert.equal(new Set(seatingRes.allocations.map((a) => `${a.roomId}:${a.seatLabel}`)).size, 8, 'Zero double-booked room seats');
console.log('[PASS] Suite 2: Auto-seating capacity guard, zero double-seat invariant & overflow detection verified.');

// ---------------------------------------------------------
// SUITE 3: Timetable Overlap & Invigilator Leave / Own-Subject Guards
// ---------------------------------------------------------
const testExam = {
  id: 'ex-1',
  tenantId: 't1',
  name: 'Half-Yearly',
  code: 'HY1',
  examTypeId: 'et-hy',
  examTypeName: 'Half-Yearly',
  category: 'HALF_YEARLY',
  academicYear: '2026-27',
  termOrSemester: 'Term 1',
  session: '2026-27',
  startDate: '2026-10-12',
  endDate: '2026-10-20',
  resultPublishDate: '2026-10-25',
  applicableStreams: ['SCIENCE'],
  applicableClassIds: ['cls-xi-sci'],
  applicableSections: ['A'],
  eligibleStudentIds: ['s1', 's2', 's3'],
  gradingSchemeId: 'gs-1',
  calculationPolicyId: 'pol-1',
  status: 'DRAFT',
  timetableStatus: 'DRAFT',
  resultStatus: 'PENDING',
  createdBy: 'Admin',
  createdAt: '',
  updatedAt: '',
  subjects: [
    {
      id: 'subcfg-1',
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
        { key: 'PRACTICAL', label: 'Practical', maxMarks: 30, passingMarks: 10, weightagePct: 30 },
      ],
      examDate: '2026-10-12',
      startTime: '09:00',
      endTime: '12:00',
      durationMin: 180,
      teacherId: 'tch-1',
      teacherName: 'Dr. Marcus Sterling',
      roomId: 'rm-1',
      roomName: 'H-1',
    },
    {
      id: 'subcfg-2',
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
        { key: 'PRACTICAL', label: 'Practical', maxMarks: 30, passingMarks: 10, weightagePct: 30 },
      ],
      examDate: '2026-10-12',
      startTime: '11:00', // Overlaps Physics!
      endTime: '13:00',
      durationMin: 120,
      teacherId: 'tch-2',
      teacherName: 'Dr. Harrison Wells',
      roomId: 'rm-1', // Also overlaps rm-1!
      roomName: 'H-1',
    },
  ],
};

const baseSettings = {
  academicYear: '2026-27',
  defaultDurationMin: 180,
  timeFormat: '24H',
  timezone: 'Asia/Kolkata',
  allowDecimalMarks: true,
  seatLabelFormat: 'R{row}-C{col}-S{seat}',
  allowMixedClassSeating: true,
  maxInvigilationDutiesPerDay: 2,
  allowSubjectTeacherInvigilateOwnSubject: false,
  requireMarksApprovalBeforeResult: true,
  requirePrincipalApprovalToPublish: true,
  showRankOnReportCard: true,
  defaultReportCardTemplateId: 'tpl-1',
  subjectTeacherPermissions: {
    'tch-1': { subjectIds: ['sub-phy'], classIds: ['cls-xi-sci'] },
  },
};

const conflictCheck = validateExamScheduleAndInvigilation({
  exam: testExam,
  invigilators: [
    {
      id: 'i1',
      examId: 'ex-1',
      examDate: '2026-10-12',
      session: 'MORNING',
      subjectId: 'sub-phy',
      subjectName: 'Physics',
      roomId: 'rm-1',
      roomNumber: 'H-1',
      mainInvigilatorId: 'tch-1', // Own-subject teacher violation!
      mainInvigilatorName: 'Dr. Marcus Sterling',
      reportingTime: '08:40',
      dutyStartTime: '09:00',
      dutyEndTime: '12:00',
      status: 'ASSIGNED',
    },
    {
      id: 'i2',
      examId: 'ex-1',
      examDate: '2026-10-12',
      session: 'MORNING',
      subjectId: 'sub-chem',
      subjectName: 'Chemistry',
      roomId: 'rm-2',
      roomNumber: 'H-2',
      mainInvigilatorId: 'tch-6', // On leave on 2026-10-12 + double booked if same
      mainInvigilatorName: 'Ms. Mei Chen',
      reportingTime: '10:40',
      dutyStartTime: '11:00',
      dutyEndTime: '13:00',
      status: 'ASSIGNED',
    },
  ],
  settings: baseSettings,
  teacherUnavailableDates: { 'tch-6': ['2026-10-12'] },
});

assert.ok(conflictCheck.conflicts.some((c) => c.id.startsWith('ex-rm-')), 'Must detect room schedule clash');
assert.ok(conflictCheck.conflicts.some((c) => c.id.startsWith('ex-stu-')), 'Must detect student class paper overlap');
assert.ok(conflictCheck.conflicts.some((c) => c.id.startsWith('inv-ownsub-')), 'Must block subject teacher invigilating own subject');
assert.ok(conflictCheck.conflicts.some((c) => c.id.startsWith('inv-leave-')), 'Must block teacher on approved leave');
console.log('[PASS] Suite 3: Room overlap, student clash, own-subject invigilation & leave guards verified.');

// ---------------------------------------------------------
// SUITE 4 & 5: Calculation Engine, Component Pass & Immutable Historical Snapshot
// ---------------------------------------------------------
testExam.subjects[1].examDate = '2026-10-14';
const policyStd = {
  id: 'pol-1',
  name: 'Separate Theory/Practical Pass',
  method: 'COMPONENT_WISE',
  includeOptionalSubjects: false,
  excludeExemptedFromTotal: true,
  treatAbsentAsZero: true,
  requireSeparateTheoryPracticalPass: true,
  requireInternalSeparatePass: false,
  requireAllSubjectsPass: true,
  minSubjectsToPass: 2,
  overallPassingPct: 33,
  graceMarksMax: 0,
  allowDecimalMarks: true,
  roundingMode: 'NEAREST_HALF',
};

const marks = [
  // s1: Passes both cleanly (92%, 85%)
  { id: 'm1', examId: 'ex-1', subjectConfigId: 'subcfg-1', subjectId: 'sub-phy', subjectName: 'Physics', classId: 'cls-xi-sci', sectionId: 'A', studentId: 's1', studentName: 'Stu 1', rollNo: 'SCI-01', componentMarks: { THEORY: 65, PRACTICAL: 27 }, obtainedTotal: 92, maxTotal: 100, status: 'ENTERED', approvalStatus: 'APPROVED', enteredByTeacherId: 'tch-1', enteredByName: 'T1', versionLock: 1, updatedAt: '' },
  { id: 'm2', examId: 'ex-1', subjectConfigId: 'subcfg-2', subjectId: 'sub-chem', subjectName: 'Chemistry', classId: 'cls-xi-sci', sectionId: 'A', studentId: 's1', studentName: 'Stu 1', rollNo: 'SCI-01', componentMarks: { THEORY: 60, PRACTICAL: 25 }, obtainedTotal: 85, maxTotal: 100, status: 'ENTERED', approvalStatus: 'APPROVED', enteredByTeacherId: 'tch-2', enteredByName: 'T2', versionLock: 1, updatedAt: '' },
  // s2: Fails Theory (< 23) despite total 45 >= 33!
  { id: 'm3', examId: 'ex-1', subjectConfigId: 'subcfg-1', subjectId: 'sub-phy', subjectName: 'Physics', classId: 'cls-xi-sci', sectionId: 'A', studentId: 's2', studentName: 'Stu 2', rollNo: 'SCI-02', componentMarks: { THEORY: 20, PRACTICAL: 25 }, obtainedTotal: 45, maxTotal: 100, status: 'ENTERED', approvalStatus: 'APPROVED', enteredByTeacherId: 'tch-1', enteredByName: 'T1', versionLock: 1, updatedAt: '' },
  { id: 'm4', examId: 'ex-1', subjectConfigId: 'subcfg-2', subjectId: 'sub-chem', subjectName: 'Chemistry', classId: 'cls-xi-sci', sectionId: 'A', studentId: 's2', studentName: 'Stu 2', rollNo: 'SCI-02', componentMarks: { THEORY: 55, PRACTICAL: 22 }, obtainedTotal: 77, maxTotal: 100, status: 'ENTERED', approvalStatus: 'APPROVED', enteredByTeacherId: 'tch-2', enteredByName: 'T2', versionLock: 1, updatedAt: '' },
  // s3: EXEMPTED in Physics, Passed in Chemistry => maxTotal should become 100 instead of 200!
  { id: 'm5', examId: 'ex-1', subjectConfigId: 'subcfg-1', subjectId: 'sub-phy', subjectName: 'Physics', classId: 'cls-xi-sci', sectionId: 'A', studentId: 's3', studentName: 'Stu 3', rollNo: 'COM-01', componentMarks: {}, obtainedTotal: 0, maxTotal: 100, status: 'EXEMPTED', approvalStatus: 'APPROVED', enteredByTeacherId: 'tch-1', enteredByName: 'T1', versionLock: 1, updatedAt: '' },
  { id: 'm6', examId: 'ex-1', subjectConfigId: 'subcfg-2', subjectId: 'sub-chem', subjectName: 'Chemistry', classId: 'cls-xi-sci', sectionId: 'A', studentId: 's3', studentName: 'Stu 3', rollNo: 'COM-01', componentMarks: { THEORY: 60, PRACTICAL: 24 }, obtainedTotal: 84, maxTotal: 100, status: 'ENTERED', approvalStatus: 'APPROVED', enteredByTeacherId: 'tch-2', enteredByName: 'T2', versionLock: 1, updatedAt: '' },
];

const calcRes = calculateClassResultSheet({
  exam: testExam,
  students: candidates.slice(0, 3),
  marksEntries: marks,
  policy: policyStd,
  gradingScheme: validScheme,
});
const resS1 = calcRes.find((r) => r.studentId === 's1');
const resS2 = calcRes.find((r) => r.studentId === 's2');
const resS3 = calcRes.find((r) => r.studentId === 's3');

assert.equal(resS1.overallResult, 'PASS');
assert.equal(resS1.rank, 1);
assert.equal(resS2.overallResult, 'FAIL', 'Separate Theory Pass threshold must mark s2 FAIL even though total is 45');
assert.equal(resS3.totalMax, 100, 'Exempted subject must be excluded from totalMax when excludeExemptedFromTotal=true');
assert.equal(resS3.overallPercentage, 84);

// Freeze s1 as PUBLISHED, change future grading scale drastically, recalculate -> s1 MUST preserve historical grade!
const publishedSnapshot = [{ ...resS1, approvalStatus: 'PUBLISHED' }];
const harshScheme = {
  ...validScheme,
  name: 'Strict Future Scale',
  ranges: [{ id: 'strict-f', gradeName: 'C', minPercentage: 0, maxPercentage: 100, gradePoint: 5, description: '', isPass: true, remarks: '' }],
};
const afterFutureEdit = calculateClassResultSheet({
  exam: testExam,
  students: candidates.slice(0, 3),
  marksEntries: marks,
  policy: policyStd,
  gradingScheme: harshScheme,
  existingResults: publishedSnapshot,
});
const frozenS1 = afterFutureEdit.find((r) => r.studentId === 's1');
assert.equal(frozenS1.overallGrade, 'A', 'Published historical transcript must NOT mutate when future default scheme changes');
assert.equal(frozenS1.appliedGradingSnapshot.name, '10-Point Absolute');
console.log('[PASS] Suite 4 & 5: Component-wise calculation, exemption exclusion, rank & historical snapshot immutability verified.');

// ---------------------------------------------------------
// SUITE 6: API/Engine RBAC — Teacher Subject Marks & Student/Parent Result Isolation
// ---------------------------------------------------------
const allowedPhy = assertTeacherSubjectPermission({
  role: 'TEACHER',
  teacherId: 'tch-1',
  targetSubjectId: 'sub-phy',
  targetClassId: 'cls-xi-sci',
  exam: testExam,
  settings: baseSettings,
});
assert.equal(allowedPhy.allowed, true);
assert.equal(allowedPhy.statusCode, 200);

const blockedChem = assertTeacherSubjectPermission({
  role: 'TEACHER',
  teacherId: 'tch-1',
  targetSubjectId: 'sub-chem',
  targetClassId: 'cls-xi-sci',
  exam: testExam,
  settings: baseSettings,
});
assert.equal(blockedChem.allowed, false);
assert.equal(blockedChem.statusCode, 403, 'Teacher tch-1 must get 403 for unassigned Chemistry marks');

const studentView = filterResultsForStudentOrParent({
  results: afterFutureEdit, // s1 PUBLISHED, s2/s3 PROVISIONAL
  viewerRole: 'STUDENT',
  studentId: 's1',
});
assert.equal(studentView.results.length, 1);
assert.equal(studentView.results[0].studentId, 's1');

const otherStudentView = filterResultsForStudentOrParent({
  results: afterFutureEdit,
  viewerRole: 'STUDENT',
  studentId: 's2', // s2 result is PROVISIONAL (not published yet!)
});
assert.equal(otherStudentView.results.length, 0, 'Unpublished provisional results must be invisible to students & parents');
console.log('[PASS] Suite 6: RBAC subject-level marks guard & published-result visibility isolation verified.');
console.log('\nALL EXAMINATION SYSTEM SUITES PASSED CLEANLY!');
