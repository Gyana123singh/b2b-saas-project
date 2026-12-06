import {
  buildSeatsForTable,
  createDynamicTable,
  generatePhysicalSeatingPlan,
  type IExaminationTable,
  type IPhysicalExaminationRoom,
  type IRoomLayoutElement,
  type ISeatingAuditLog,
  type ISeatingPlan,
  type ISeatingPlannerSettings,
  type ISeatingPrintHistoryEntry,
  type ISeatingSlipPrintTemplate,
  type IStudentPhysicalSeatAllocation,
} from '@businessos/shared';
import { SEED_EXAM_CANDIDATES } from './examination-seed';

function makeRoomElements(roomId: string): IRoomLayoutElement[] {
  return [
    { id: `${roomId}-el-bb`, kind: 'BLACKBOARD', label: 'Whiteboard / Exam Notice Board', x: 260, y: 18, width: 480, height: 28, rotationAngle: 0 },
    { id: `${roomId}-el-inv`, kind: 'INVIGILATOR_DESK', label: 'Invigilator Desk', x: 780, y: 68, width: 150, height: 52, rotationAngle: 0 },
    { id: `${roomId}-el-ent`, kind: 'ENTRANCE', label: 'Main Entrance', x: 24, y: 24, width: 110, height: 34, rotationAngle: 0 },
    { id: `${roomId}-el-ext`, kind: 'EXIT', label: 'Emergency Exit', x: 870, y: 580, width: 106, height: 34, rotationAngle: 0 },
    { id: `${roomId}-el-aisle`, kind: 'WALKING_AISLE', label: 'Center Walking Aisle', x: 470, y: 120, width: 52, height: 470, rotationAngle: 0 },
  ];
}

// Room 101: 10 tables × 2 seats = 20 seats
const r101Tables: IExaminationTable[] = Array.from({ length: 10 }, (_, idx) => {
  const row = Math.floor(idx / 2);
  const col = idx % 2;
  return createDynamicTable({
    id: `r101-t${idx + 1}`,
    roomId: 'phys-rm-101',
    displayNumber: `T${String(idx + 1).padStart(2, '0')}`,
    seatCount: 2,
    shape: 'RECTANGLE',
    x: col === 0 ? 110 : 620,
    y: 145 + row * 95,
  });
});

// Room 102: 8 tables × 3 seats = 24 seats
const r102Tables: IExaminationTable[] = Array.from({ length: 8 }, (_, idx) => {
  const row = Math.floor(idx / 2);
  const col = idx % 2;
  return createDynamicTable({
    id: `r102-t${idx + 1}`,
    roomId: 'phys-rm-102',
    displayNumber: `T${String(idx + 1).padStart(2, '0')}`,
    seatCount: 3,
    shape: 'RECTANGLE',
    x: col === 0 ? 90 : 590,
    y: 145 + row * 112,
  });
});

// Room 103: Exact Mixed-Capacity Showcase!
// T01=1, T02=3, T03=2, T04=1, T05=3, T06=2 => 6 Tables, Total 12 Seats!
const r103SeatSpecs = [1, 3, 2, 1, 3, 2];
const r103Tables: IExaminationTable[] = r103SeatSpecs.map((cap, idx) => {
  const row = Math.floor(idx / 2);
  const col = idx % 2;
  return createDynamicTable({
    id: `r103-t${idx + 1}`,
    roomId: 'phys-rm-103',
    displayNumber: `T${String(idx + 1).padStart(2, '0')}`,
    seatCount: cap,
    shape: cap === 1 ? 'SQUARE' : 'RECTANGLE',
    x: col === 0 ? 130 : 600,
    y: 155 + row * 135,
  });
});

// Room 104: 12 Single-Seat Desks × 1 seat = 12 seats
const r104Tables: IExaminationTable[] = Array.from({ length: 12 }, (_, idx) => {
  const row = Math.floor(idx / 3);
  const col = idx % 3;
  return createDynamicTable({
    id: `r104-t${idx + 1}`,
    roomId: 'phys-rm-104',
    displayNumber: `T${String(idx + 1).padStart(2, '0')}`,
    seatCount: 1,
    shape: 'SQUARE',
    x: 110 + col * 290,
    y: 145 + row * 112,
  });
});

// Laboratory 1 (LAB-01): 10 tables (alternating 2 & 3 seats => 20 + 2 = 22 seats!)
const lab1Specs = [3, 2, 2, 2, 3, 2, 2, 2, 2, 2]; // Sum = 22 seats across 10 tables!
const lab1Tables: IExaminationTable[] = lab1Specs.map((cap, idx) => {
  const row = Math.floor(idx / 2);
  const col = idx % 2;
  return createDynamicTable({
    id: `lab1-t${idx + 1}`,
    roomId: 'phys-lab-01',
    displayNumber: `T${String(idx + 1).padStart(2, '0')}`,
    seatCount: cap,
    shape: cap === 3 ? 'CIRCULAR' : 'RECTANGLE',
    x: col === 0 ? 110 : 610,
    y: 140 + row * 96,
  });
});

// Ensure one disabled seat example in Lab 1 Station T10 (still leaves 21 or add 1 to T09 -> keep 22 active cleanly!)
lab1Tables[9].seats = buildSeatsForTable(lab1Tables[9].id, 2, 'LINEAR_TOP');

export const SEED_PHYSICAL_ROOMS: IPhysicalExaminationRoom[] = [
  {
    id: 'phys-rm-103',
    tenantId: 'demo-tenant',
    name: 'Room 103 (Mixed Desk Layout)',
    roomNumber: 'Room 103',
    building: 'Academic Block A',
    floor: 1,
    roomType: 'EXAM_HALL',
    description: 'Mixed-capacity examination hall demonstrating 1-seat, 2-seat & 3-seat tables.',
    length: 36,
    width: 28,
    measurementUnit: 'FEET',
    canvasWidth: 1000,
    canvasHeight: 650,
    status: 'ACTIVE',
    availableForExams: true,
    specialInstructions: 'Mixed table seating order (T01:1, T02:3, T03:2, T04:1, T05:3, T06:2)',
    layoutVersion: 1,
    tables: r103Tables,
    elements: makeRoomElements('phys-rm-103'),
    updatedAt: '2026-10-01T09:00:00Z',
  },
  {
    id: 'phys-rm-101',
    tenantId: 'demo-tenant',
    name: 'Room 101 — Main Wing',
    roomNumber: 'Room 101',
    building: 'Academic Block A',
    floor: 1,
    roomType: 'EXAM_HALL',
    description: 'Standard 10-bench examination hall (2 seats per bench = 20 seats).',
    length: 44,
    width: 32,
    measurementUnit: 'FEET',
    canvasWidth: 1000,
    canvasHeight: 650,
    status: 'ACTIVE',
    availableForExams: true,
    specialInstructions: 'Dual-invigilator hall',
    layoutVersion: 1,
    tables: r101Tables,
    elements: makeRoomElements('phys-rm-101'),
    updatedAt: '2026-10-01T09:00:00Z',
  },
  {
    id: 'phys-rm-102',
    tenantId: 'demo-tenant',
    name: 'Room 102 — Science Hall',
    roomNumber: 'Room 102',
    building: 'Academic Block A',
    floor: 2,
    roomType: 'EXAM_HALL',
    description: 'Wide 8-bench examination hall (3 seats per bench = 24 seats).',
    length: 48,
    width: 34,
    measurementUnit: 'FEET',
    canvasWidth: 1000,
    canvasHeight: 650,
    status: 'ACTIVE',
    availableForExams: true,
    layoutVersion: 1,
    tables: r102Tables,
    elements: makeRoomElements('phys-rm-102'),
    updatedAt: '2026-10-01T09:00:00Z',
  },
  {
    id: 'phys-rm-104',
    tenantId: 'demo-tenant',
    name: 'Room 104 — Single-Desk Isolation',
    roomNumber: 'Room 104',
    building: 'Academic Block B',
    floor: 2,
    roomType: 'SPECIAL_ROOM',
    description: '12 isolated single-student examination desks (12 seats total).',
    length: 38,
    width: 30,
    measurementUnit: 'FEET',
    canvasWidth: 1000,
    canvasHeight: 650,
    status: 'ACTIVE',
    availableForExams: true,
    layoutVersion: 1,
    tables: r104Tables,
    elements: makeRoomElements('phys-rm-104'),
    updatedAt: '2026-10-01T09:00:00Z',
  },
  {
    id: 'phys-lab-01',
    tenantId: 'demo-tenant',
    name: 'Laboratory 1 — Tech & Practical Hall',
    roomNumber: 'Lab 01',
    building: 'Science Labs Wing',
    floor: 1,
    roomType: 'LABORATORY',
    description: '10 mixed lab islands with 22 workstation seats.',
    length: 45,
    width: 36,
    measurementUnit: 'FEET',
    canvasWidth: 1000,
    canvasHeight: 650,
    status: 'ACTIVE',
    availableForExams: true,
    layoutVersion: 1,
    tables: lab1Tables,
    elements: makeRoomElements('phys-lab-01'),
    updatedAt: '2026-10-01T09:00:00Z',
  },
];

export const SEED_PRINT_TEMPLATES: ISeatingSlipPrintTemplate[] = [
  {
    id: 'tpl-compact-90x60',
    name: 'Compact Desk Sticker (A4 4-Column Grid)',
    paperSize: 'A4_SHEET',
    labelWidthMm: 46,
    labelHeightMm: 52,
    pageOrientation: 'PORTRAIT',
    labelsPerRow: 4,
    labelsPerColumn: 5,
    horizontalGapMm: 4,
    verticalGapMm: 6,
    marginTopMm: 10,
    marginLeftMm: 10,
    showLogo: true,
    showQrCode: true,
    showStudentPhoto: false,
    showCollegeAddress: false,
    showInstructions: true,
    showBorder: true,
    showCutLines: true,
    fontFamily: 'Inter',
    fontSizePt: 9,
    rollNumberFontSizePt: 15,
    headerText: 'EXAMINATION DESK LABEL',
    footerText: 'Verify roll number before sitting.',
    collegeName: 'Nalanda Residential College',
    collegeAddress: 'Knowledge City Campus, Bengaluru',
    printOrder: 'ROOM_PHYSICAL_ORDER',
  },
  {
    id: 'tpl-a4-multi',
    name: 'A4 Multi-Label Sheet (4-Column Desk Slips)',
    paperSize: 'A4_SHEET',
    labelWidthMm: 46,
    labelHeightMm: 56,
    pageOrientation: 'PORTRAIT',
    labelsPerRow: 4,
    labelsPerColumn: 5,
    horizontalGapMm: 4,
    verticalGapMm: 6,
    marginTopMm: 12,
    marginLeftMm: 8,
    showLogo: true,
    showQrCode: true,
    showStudentPhoto: false,
    showCollegeAddress: true,
    showInstructions: true,
    showBorder: true,
    showCutLines: true,
    fontFamily: 'Inter',
    fontSizePt: 9,
    rollNumberFontSizePt: 16,
    headerText: 'CANDIDATE TABLE SEAT SLIP',
    footerText: 'Do not write on this desk label.',
    collegeName: 'Nalanda Residential College',
    collegeAddress: 'Knowledge City Campus, Sector 14, Bengaluru',
    printOrder: 'TABLE_WISE',
  },
  {
    id: 'tpl-a5-admit',
    name: 'A5 Pocket Hall Ticket & Seat Slip',
    paperSize: 'A5_SHEET',
    labelWidthMm: 138,
    labelHeightMm: 95,
    pageOrientation: 'LANDSCAPE',
    labelsPerRow: 1,
    labelsPerColumn: 2,
    horizontalGapMm: 4,
    verticalGapMm: 6,
    marginTopMm: 8,
    marginLeftMm: 8,
    showLogo: true,
    showQrCode: true,
    showStudentPhoto: true,
    showCollegeAddress: true,
    showInstructions: true,
    showBorder: true,
    showCutLines: false,
    fontFamily: 'Inter',
    fontSizePt: 10,
    rollNumberFontSizePt: 18,
    headerText: 'OFFICIAL ADMIT & SEAT ALLOCATION SLIP',
    footerText: 'Mandatory desk & hall entry identification.',
    collegeName: 'Nalanda Residential College',
    collegeAddress: 'Knowledge City Campus, Bengaluru — 560103',
    printOrder: 'ROLL_NUMBER_WISE',
  },
];

// Generate an initial PUBLISHED Seating Plan using Room 103 (12 seats matching exact mixed table spec!)
const seedRoomList = [SEED_PHYSICAL_ROOMS[0], SEED_PHYSICAL_ROOMS[1]];
const initialPlanResult = generatePhysicalSeatingPlan({
  seatingPlanId: 'sp-hy-2026-phy',
  examId: 'ex-hy-2026',
  examName: 'Half-Yearly Examination — Oct 2026',
  examDate: '2026-10-12',
  session: 'MORNING',
  subjectOrGroup: 'Physics & Core Science Group',
  candidates: SEED_EXAM_CANDIDATES.slice(0, 12),
  rooms: seedRoomList,
  strategy: 'ROLL_SEQUENTIAL',
  separationRules: {
    separateClasses: false,
    separateSections: false,
    separateStreams: false,
    mixDifferentClasses: false,
    avoidSameSectionAdjacentOnTable: false,
    separateStudentPairs: [],
    respectReservedSeats: true,
  },
});

export const SEED_SEATING_PLANS: ISeatingPlan[] = [
  {
    id: 'sp-hy-2026-phy',
    tenantId: 'demo-tenant',
    title: 'Half-Yearly Oct 2026 — Room 103 Mixed Layout Plan',
    academicYear: '2026-27',
    examId: 'ex-hy-2026',
    examName: 'Half-Yearly Examination — Oct 2026',
    examDate: '2026-10-12',
    session: 'MORNING',
    subjectOrGroup: 'Physics & Core Science Group',
    applicableStreams: ['SCIENCE', 'COMMERCE', 'ARTS'],
    applicableClassIds: ['cls-xi-sci', 'cls-xi-com', 'cls-xi-art'],
    applicableSections: ['A', 'B'],
    eligibleStudentIds: SEED_EXAM_CANDIDATES.slice(0, 12).map((c) => c.id),
    selectedRoomIds: ['phys-rm-103', 'phys-rm-101'],
    strategy: 'ROLL_SEQUENTIAL',
    separationRules: {
      separateClasses: false,
      separateSections: false,
      separateStreams: false,
      mixDifferentClasses: false,
      avoidSameSectionAdjacentOnTable: false,
      separateStudentPairs: [],
      respectReservedSeats: true,
    },
    status: 'PUBLISHED',
    roomLayoutSnapshots: initialPlanResult.roomSnapshots,
    unallocatedStudentIds: [],
    createdBy: 'Academic Controller',
    approvedBy: 'Principal Office',
    publishedBy: 'Principal Office',
    publishedAt: '2026-10-08T10:00:00Z',
    createdAt: '2026-10-07T09:00:00Z',
    updatedAt: '2026-10-08T10:00:00Z',
  },
];

export const SEED_PHYSICAL_ALLOCATIONS: IStudentPhysicalSeatAllocation[] = initialPlanResult.allocations;

export const SEED_SEATING_AUDIT_LOGS: ISeatingAuditLog[] = [
  {
    id: 'saud-1',
    seatingPlanId: 'sp-hy-2026-phy',
    roomId: 'phys-rm-103',
    action: 'PLAN_PUBLISHED',
    actor: 'Principal Office',
    timestamp: '2026-10-08T10:00:00Z',
    newState: 'PUBLISHED (12 students seated across Room 103 Tables T01–T06)',
  },
];

export const SEED_PRINT_HISTORY: ISeatingPrintHistoryEntry[] = [
  {
    id: 'spr-1',
    seatingPlanId: 'sp-hy-2026-phy',
    templateId: 'tpl-compact-90x60',
    printOrder: 'ROOM_PHYSICAL_ORDER',
    scope: 'Room 103 (T01–T06 Physical Table Order • 12 Slips)',
    slipsCount: 12,
    isReprint: false,
    printedBy: 'Examination Cell',
    printedAt: '2026-10-08T10:30:00Z',
  },
];

export const SEED_SEATING_SETTINGS: ISeatingPlannerSettings = {
  defaultRoomPrefix: 'Room',
  defaultMeasurementUnit: 'FEET',
  defaultRoomLength: 40,
  defaultRoomWidth: 30,
  preventDeleteRoomInConfirmedPlan: true,
  defaultTableShape: 'RECTANGLE',
  defaultTableWidth: 110,
  defaultTableHeight: 66,
  defaultSeatsPerTable: 2,
  defaultSeatNumberFormat: 'S{00}',
  snapToGridPx: 10,
  defaultStrategy: 'ROLL_SEQUENTIAL',
  allowMixedClassDefault: false,
  avoidAdjacentSameSectionDefault: true,
  allowStudentsViewFullSeatingList: false,
  requireApprovalBeforePublish: true,
  defaultTemplateId: 'tpl-compact-90x60',
  defaultPrintOrder: 'ROOM_PHYSICAL_ORDER',
  permissions: {
    roomCreators: ['ADMIN', 'COORDINATOR'],
    layoutEditors: ['ADMIN', 'COORDINATOR'],
    seatingGenerators: ['ADMIN', 'COORDINATOR'],
    manualEditors: ['ADMIN', 'COORDINATOR'],
    planApprovers: ['ADMIN', 'PRINCIPAL'],
    planPublishers: ['ADMIN', 'PRINCIPAL'],
    slipPrinters: ['ADMIN', 'COORDINATOR', 'STAFF'],
  },
};
