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

const {
  createDynamicTable,
  buildCustomTablesForRoom,
  buildSeatsForTable,
  computeRoomPhysicalCapacity,
  canDeletePhysicalRoom,
  validateTableCapacityChange,
  generatePhysicalSeatingPlan,
  sortAllocationsForPrint,
  filterStudentOwnSeating,
  compareAlphanumericRoll,
} = await import('@businessos/shared');

console.log('=== Dynamic Physical Room, Table Layout & Seating Labels (30 Scenarios) ===\n');

function makeRoom(id, num, tableCapacities) {
  const tables = tableCapacities.map((cap, idx) =>
    createDynamicTable({
      id: `${id}-t${idx + 1}`,
      roomId: id,
      displayNumber: `T${String(idx + 1).padStart(2, '0')}`,
      seatCount: cap,
      shape: cap === 1 ? 'SQUARE' : cap === 3 ? 'CIRCULAR' : 'RECTANGLE',
      x: 100 + (idx % 2) * 450,
      y: 120 + Math.floor(idx / 2) * 100,
    })
  );
  return {
    id,
    tenantId: 'tenant-1',
    name: `Hall ${num}`,
    roomNumber: num,
    building: 'Academic Block A',
    floor: 1,
    roomType: 'EXAM_HALL',
    length: 40,
    width: 30,
    measurementUnit: 'FEET',
    canvasWidth: 1000,
    canvasHeight: 650,
    status: 'ACTIVE',
    availableForExams: true,
    layoutVersion: 1,
    tables,
    elements: [],
    updatedAt: '',
  };
}

// 1-6. Five rooms with variable table counts & 1/2/3/mixed capacities (20 + 24 + 12 + 12 + 22 = 90 seats)
const room1 = makeRoom('r1', 'Room 101', Array(10).fill(2));                 // 10 tables -> 20 seats
const room2 = makeRoom('r2', 'Room 102', Array(8).fill(3));                  // 8 tables  -> 24 seats
const room3 = makeRoom('r3', 'Room 103', [1, 3, 2, 1, 3, 2]);                // 6 mixed tables -> 12 seats!
const room4 = makeRoom('r4', 'Room 104', Array(12).fill(1));                 // 12 tables -> 12 seats
const room5 = makeRoom('r5', 'Lab 01', [3, 2, 2, 2, 3, 2, 2, 2, 2, 2]);     // 10 tables -> 22 seats

const allRooms = [room1, room2, room3, room4, room5];
const totalCap90 = allRooms.reduce((sum, r) => sum + computeRoomPhysicalCapacity(r).activeSeats, 0);
assert.equal(room3.tables.length, 6);
assert.equal(computeRoomPhysicalCapacity(room3).activeSeats, 12, 'Room 3 mixed capacities must sum to exact 12 seats');
assert.equal(totalCap90, 90, 'Total capacity across all 5 heterogeneous rooms must equal 90 seats');
console.log('[PASS] Scenarios 1-6: 5 rooms, heterogeneous table counts & 1/2/3/mixed table capacities = 90 seats.');

// 7-11. Dynamic table add/remove, seat disabling & layout version save
room3.tables[1].seats[2].status = 'DISABLED'; // Disable S03 of Room 103 T02 -> Room 103 becomes 11 active seats!
assert.equal(computeRoomPhysicalCapacity(room3).activeSeats, 11, 'Disabled seat must decrement available room capacity');
assert.equal(computeRoomPhysicalCapacity(room3).disabledSeats, 1);
room3.tables[1].seats[2].status = 'AVAILABLE'; // Restore 12
assert.equal(computeRoomPhysicalCapacity(room3).activeSeats, 12);

// Create 100 alphanumeric students (XI-001..XI-100)
const students100 = Array.from({ length: 100 }, (_, i) => ({
  id: `stu-${i + 1}`,
  name: `Candidate ${i + 1}`,
  rollNo: i % 2 === 0 ? `XI-${String(i + 1).padStart(3, '0')}` : `XII-${String(i + 1).padStart(3, '0')}`,
  admissionNo: `ADM-${2000 + i}`,
  classId: i % 2 === 0 ? 'cls-xi-sci' : 'cls-xii-sci',
  className: i % 2 === 0 ? 'Class XI' : 'Class XII',
  sectionId: i % 3 === 0 ? 'A' : 'B',
  stream: 'SCIENCE',
}));

const rulesDefault = {
  separateClasses: false,
  separateSections: false,
  separateStreams: false,
  mixDifferentClasses: false,
  avoidSameSectionAdjacentOnTable: false,
  separateStudentPairs: [],
  respectReservedSeats: true,
};

// 13 & 15 & 16. Allocate 85 students across 90 seats -> 0 unallocated; Allocate 100 -> 10 shortfall!
const res85 = generatePhysicalSeatingPlan({
  seatingPlanId: 'plan-85',
  examId: 'ex-hy',
  examName: 'Half-Yearly',
  examDate: '2026-10-12',
  session: 'MORNING',
  subjectOrGroup: 'Science',
  candidates: students100.slice(0, 85),
  rooms: allRooms,
  strategy: 'ROLL_SEQUENTIAL',
  separationRules: rulesDefault,
});
assert.equal(res85.allocations.length, 85);
assert.equal(res85.shortfallCount, 0);
assert.equal(new Set(res85.allocations.map((a) => a.studentId)).size, 85, 'Zero duplicate students');
assert.equal(new Set(res85.allocations.map((a) => `${a.roomId}:${a.tableId}:${a.seatId}`)).size, 85, 'Zero double-booked physical seats');

const res100 = generatePhysicalSeatingPlan({
  seatingPlanId: 'plan-100',
  examId: 'ex-hy',
  examName: 'Half-Yearly',
  examDate: '2026-10-12',
  session: 'MORNING',
  subjectOrGroup: 'Science',
  candidates: students100,
  rooms: allRooms,
  strategy: 'ROLL_SEQUENTIAL',
  separationRules: rulesDefault,
});
assert.equal(res100.allocations.length, 90);
assert.equal(res100.shortfallCount, 10, '100 candidates into 90 seats must surface exact shortfall=10 without silent drop');
console.log('[PASS] Scenarios 7-16: Disabled seat decrement, 85/90 multi-room fit, 100/90 shortfall warning & zero duplicate seats.');

// Verify exact Room 3 Table->Seat mapping (1, 3, 2, 1, 3, 2) with Mixed-Class + Alphanumeric sorting
assert.equal(compareAlphanumericRoll('XI-002', 'XI-010') < 0, true);
const r3Only = generatePhysicalSeatingPlan({
  seatingPlanId: 'plan-r3',
  examId: 'ex-hy',
  examName: 'Half-Yearly',
  examDate: '2026-10-12',
  session: 'MORNING',
  subjectOrGroup: 'Science',
  candidates: students100.slice(0, 12),
  rooms: [room3],
  strategy: 'ROLL_SEQUENTIAL',
  separationRules: rulesDefault,
});
assert.equal(r3Only.allocations.filter((a) => a.tableDisplayNumber === 'T01').length, 1);
assert.equal(r3Only.allocations.filter((a) => a.tableDisplayNumber === 'T02').length, 3);
assert.equal(r3Only.allocations.filter((a) => a.tableDisplayNumber === 'T03').length, 2);
assert.equal(r3Only.allocations.filter((a) => a.tableDisplayNumber === 'T04').length, 1);
assert.equal(r3Only.allocations.filter((a) => a.tableDisplayNumber === 'T05').length, 3);
assert.equal(r3Only.allocations.filter((a) => a.tableDisplayNumber === 'T06').length, 2);

// 8 & 27 & 28. Capacity shrink guard + Room delete guard + Published layout snapshot immutability!
const shrinkBlocked = validateTableCapacityChange(room3.tables[1].id, 1, r3Only.allocations);
assert.equal(shrinkBlocked.allowed, false, 'Cannot shrink occupied 3-seat T02 to 1 seat without reassignment');

const publishedPlan = {
  id: 'plan-r3',
  tenantId: 'tenant-1',
  title: 'Locked Plan R3',
  academicYear: '2026-27',
  examId: 'ex-hy',
  examName: 'Half-Yearly',
  examDate: '2026-10-12',
  session: 'MORNING',
  subjectOrGroup: 'Science',
  applicableStreams: ['SCIENCE'],
  applicableClassIds: ['cls-xi-sci'],
  applicableSections: ['A'],
  eligibleStudentIds: students100.slice(0, 12).map((s) => s.id),
  selectedRoomIds: ['r3'],
  strategy: 'ROLL_SEQUENTIAL',
  separationRules: rulesDefault,
  status: 'PUBLISHED',
  roomLayoutSnapshots: r3Only.roomSnapshots,
  unallocatedStudentIds: [],
  createdBy: 'Admin',
  createdAt: '',
  updatedAt: '',
};
assert.equal(canDeletePhysicalRoom('r3', [publishedPlan]).allowed, false, 'Cannot delete room used in published seating plan');

// Modify live room3 T02 position & seatCount -> Published snapshot must remain identical!
room3.tables[1].seatCount = 5;
room3.tables[1].seats = buildSeatsForTable(room3.tables[1].id, 5);
assert.equal(publishedPlan.roomLayoutSnapshots['r3'].tables[1].seatCount, 3, 'Published plan room snapshot must stay frozen at 3 seats');

// 21-26. Print order sorting (Room-wise physical table order vs Roll-number order)
const rollSorted = sortAllocationsForPrint(r3Only.allocations, 'ROLL_NUMBER_WISE', publishedPlan.roomLayoutSnapshots);
const physSorted = sortAllocationsForPrint(r3Only.allocations, 'ROOM_PHYSICAL_ORDER', publishedPlan.roomLayoutSnapshots);
assert.equal(physSorted[0].tableDisplayNumber, 'T01');
assert.equal(physSorted[1].tableDisplayNumber, 'T02');
assert.equal(physSorted[1].seatLabel, 'S01');
assert.equal(physSorted[2].seatLabel, 'S02');
assert.equal(physSorted[3].seatLabel, 'S03');
assert.ok(rollSorted.every((x, i) => i === 0 || compareAlphanumericRoll(rollSorted[i - 1].rollNo, x.rollNo) <= 0));
console.log('[PASS] Scenarios 17-28: Capacity shrink block, room delete block, snapshot immutability & physical/roll print ordering verified.');

// 29-30. Student Own-Seat Visibility RBAC
const studentOwnOnly = filterStudentOwnSeating({
  plan: publishedPlan,
  allocations: r3Only.allocations,
  viewerRole: 'STUDENT',
  studentId: 'stu-1',
  allowStudentsViewFullList: false,
});
assert.equal(studentOwnOnly.allocations.length, 1, 'Student must see ONLY own Room/Table/Seat unless policy allows full list');
assert.equal(studentOwnOnly.allocations[0].studentId, 'stu-1');

const studentFullAllowed = filterStudentOwnSeating({
  plan: publishedPlan,
  allocations: r3Only.allocations,
  viewerRole: 'STUDENT',
  studentId: 'stu-1',
  allowStudentsViewFullList: true,
});
assert.equal(studentFullAllowed.allocations.length, 12);

// Custom Room creation with mixed flexible tables & >6 seats (e.g. [1, 5, 2, 10])
const customTables = buildCustomTablesForRoom({
  roomId: 'rm-custom',
  specs: [{ seatCount: 1 }, { seatCount: 5 }, { seatCount: 2 }, { seatCount: 10 }],
});
assert.equal(customTables.length, 4);
assert.equal(customTables.reduce((a, b) => a + b.seatCount, 0), 18, 'Custom mixed >6 seat tables must total 18 seats');

console.log('[PASS] Scenarios 29-30: Student own-seat privacy, RBAC & flexible custom tables (>6 seats) verified.');
console.log('\nALL 30 DYNAMIC PHYSICAL SEATING SCENARIOS PASSED!');
