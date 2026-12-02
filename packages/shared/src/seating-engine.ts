import type { IExamStudentCandidate } from './examination-engine';
import type {
  IExaminationSeat,
  IExaminationTable,
  IPhysicalExaminationRoom,
  IPhysicalRoomCapacitySummary,
  PhysicalRoomStatus,
  IRoomLayoutSnapshot,
  ISeatingPlan,
  ISeparationRulesConfig,
  IStudentPhysicalSeatAllocation,
  PhysicalSeatingStrategy,
  PrintOrderMode,
  TableShape,
} from './seating-planner';

// ==========================================
// 1. SEAT & TABLE BUILDERS + CAPACITY CALCULATOR
// ==========================================

export function buildSeatsForTable(
  tableId: string,
  seatCount: number,
  arrangement: IExaminationTable['seatArrangement'] = 'LINEAR_TOP',
  existingSeats: IExaminationSeat[] = []
): IExaminationSeat[] {
  const count = Math.max(1, Math.min(50, seatCount));
  const seats: IExaminationSeat[] = [];

  for (let i = 1; i <= count; i++) {
    const prev = existingSeats.find((s) => s.seatNumber === i);
    const cols = Math.min(count, 6);
    const colIdx = (i - 1) % cols;
    const rowIdx = Math.floor((i - 1) / cols);
    const totalRows = Math.ceil(count / cols);
    const dx = cols === 1 ? 50 : Math.round(((colIdx + 0.5) / cols) * 100);
    const dy =
      arrangement === 'CIRCULAR'
        ? Math.round(50 + 38 * Math.sin(((i - 1) / count) * Math.PI * 2))
        : totalRows > 1
        ? Math.round(((rowIdx + 0.5) / totalRows) * 100)
        : arrangement === 'LINEAR_BOTTOM'
        ? 75
        : arrangement === 'ALTERNATING'
        ? i % 2 === 1
          ? 28
          : 72
        : 50;

    seats.push({
      id: prev?.id || `${tableId}-s${i}`,
      tableId,
      seatNumber: i,
      seatLabel: `S${String(i).padStart(2, '0')}`,
      positionInTable: { dx, dy },
      orientation: prev?.orientation ?? 0,
      status: prev?.status || 'AVAILABLE',
      disabledReason: prev?.disabledReason,
      reservedNote: prev?.reservedNote,
    });
  }
  return seats;
}

export function createDynamicTable(params: {
  id: string;
  roomId: string;
  displayNumber: string;
  seatCount: number;
  shape?: TableShape;
  x?: number;
  y?: number;
  rotationAngle?: number;
}): IExaminationTable {
  const { id, roomId, displayNumber, seatCount, shape = 'RECTANGLE', x = 80, y = 120, rotationAngle = 0 } = params;
  const cols = Math.min(seatCount, 6);
  const rows = Math.ceil(seatCount / cols);
  const width =
    shape === 'CIRCULAR' || shape === 'SQUARE'
      ? Math.max(92, Math.min(180, Math.ceil(Math.sqrt(seatCount)) * 46))
      : Math.max(88, Math.min(340, cols * 54));
  const height =
    shape === 'CIRCULAR' || shape === 'SQUARE'
      ? Math.max(92, Math.min(180, Math.ceil(Math.sqrt(seatCount)) * 46))
      : Math.max(66, rows * 34 + 32);
  return {
    id,
    roomId,
    displayNumber,
    name: `Table ${displayNumber}`,
    tableType: seatCount === 1 ? 'SINGLE_DESK' : seatCount === 2 ? 'DUAL_BENCH' : seatCount === 3 ? 'TRIPLE_BENCH' : 'CUSTOM',
    width,
    height,
    shape,
    orientation: 'HORIZONTAL',
    seatCount,
    seatNumberingFormat: 'S{00}',
    seatArrangement: shape === 'CIRCULAR' ? 'CIRCULAR' : 'LINEAR_TOP',
    positionX: x,
    positionY: y,
    rotationAngle,
    active: true,
    seats: buildSeatsForTable(id, seatCount, shape === 'CIRCULAR' ? 'CIRCULAR' : 'LINEAR_TOP'),
  };
}

export function buildCustomTablesForRoom(params: {
  roomId: string;
  specs: { displayNumber?: string; seatCount: number; shape?: TableShape }[];
  startIndex?: number;
}): IExaminationTable[] {
  const { roomId, specs, startIndex = 0 } = params;
  const cols = specs.length <= 6 ? 2 : specs.length <= 12 ? 3 : 4;
  return specs.map((spec, idx) => {
    const seq = startIndex + idx + 1;
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const displayNumber = spec.displayNumber?.trim() || `T${String(seq).padStart(2, '0')}`;
    const tblId = `${roomId}-t${seq}-${Date.now().toString(36).slice(-4)}${idx}`;
    return createDynamicTable({
      id: tblId,
      roomId,
      displayNumber,
      seatCount: Math.max(1, Math.min(50, Math.round(spec.seatCount || 1))),
      shape: spec.shape || (spec.seatCount === 1 ? 'SQUARE' : 'RECTANGLE'),
      x: 70 + col * Math.floor(860 / cols),
      y: 120 + row * 104,
    });
  });
}

/**
 * Dynamically calculates physical room capacity from individual active tables and non-disabled seats.
 * Never multiplies table count by a shared constant!
 */
export function computeRoomPhysicalCapacity(
  room: IPhysicalExaminationRoom,
  allocations: IStudentPhysicalSeatAllocation[] = []
): IPhysicalRoomCapacitySummary {
  const activeTables = room.tables.filter((t) => t.active);
  const roomAllocs = allocations.filter((a) => a.roomId === room.id);
  const occupiedSeatIds = new Set(roomAllocs.map((a) => a.seatId));

  let totalSeats = 0;
  let activeSeats = 0;
  let reservedSeats = 0;
  let disabledSeats = 0;
  let occupiedSeats = 0;

  for (const tbl of room.tables) {
    totalSeats += tbl.seats.length;
    if (!tbl.active) {
      disabledSeats += tbl.seats.length;
      continue;
    }
    for (const seat of tbl.seats) {
      if (seat.status === 'DISABLED') {
        disabledSeats++;
      } else if (occupiedSeatIds.has(seat.id) || seat.status === 'OCCUPIED') {
        activeSeats++;
        occupiedSeats++;
      } else if (seat.status === 'RESERVED') {
        activeSeats++;
        reservedSeats++;
      } else {
        activeSeats++;
      }
    }
  }

  return {
    roomId: room.id,
    roomNumber: room.roomNumber,
    roomName: room.name,
    totalTables: room.tables.length,
    activeTables: activeTables.length,
    totalSeats,
    activeSeats,
    occupiedSeats,
    availableSeats: Math.max(0, activeSeats - occupiedSeats - reservedSeats),
    reservedSeats,
    disabledSeats,
  };
}

// ==========================================
// 2. SAFETY VALIDATORS (DELETE, CAPACITY SHRINK, SEAT CONFLICT)
// ==========================================

export function canDeletePhysicalRoom(roomId: string, plans: ISeatingPlan[]): { allowed: boolean; reason?: string } {
  const referencing = plans.find(
    (p) => (p.status === 'APPROVED' || p.status === 'PUBLISHED') && p.selectedRoomIds.includes(roomId)
  );
  if (referencing) {
    return {
      allowed: false,
      reason: `Room is referenced by confirmed/published seating plan "${referencing.title}". Reassign or cancel that plan first.`,
    };
  }
  return { allowed: true };
}

export function validateTableCapacityChange(
  tableId: string,
  newSeatCount: number,
  activeAllocations: IStudentPhysicalSeatAllocation[]
): { allowed: boolean; affectedStudents: IStudentPhysicalSeatAllocation[]; reason?: string } {
  const beyondNewCount = activeAllocations.filter((a) => a.tableId === tableId && a.seatNumber > newSeatCount);
  if (beyondNewCount.length > 0) {
    return {
      allowed: false,
      affectedStudents: beyondNewCount,
      reason: `Cannot shrink table capacity to ${newSeatCount}: ${beyondNewCount.map((a) => `${a.studentName} (${a.seatLabel})`).join(', ')} currently occupy removed seat positions. Reassign them first.`,
    };
  }
  return { allowed: true, affectedStudents: [] };
}

// ==========================================
// 3. ALPHANUMERIC ROLL COMPARATOR & MULTI-ROOM ENGINE
// ==========================================

export function compareAlphanumericRoll(rollA: string, rollB: string): number {
  return rollA.localeCompare(rollB, undefined, { numeric: true, sensitivity: 'base' });
}

export function createRoomLayoutSnapshot(room: IPhysicalExaminationRoom): IRoomLayoutSnapshot {
  return {
    roomId: room.id,
    roomNumber: room.roomNumber,
    roomName: room.name,
    building: room.building,
    floor: room.floor,
    layoutVersion: room.layoutVersion,
    canvasWidth: room.canvasWidth,
    canvasHeight: room.canvasHeight,
    tables: JSON.parse(JSON.stringify(room.tables)),
    elements: JSON.parse(JSON.stringify(room.elements)),
  };
}

function sortTablesPhysically(tables: IExaminationTable[]): IExaminationTable[] {
  // Top-to-bottom row bands (45px tolerance), then left-to-right, falling back to natural display number
  return [...tables].sort((a, b) => {
    const rowDiff = Math.round(a.positionY / 45) - Math.round(b.positionY / 45);
    if (rowDiff !== 0) return rowDiff;
    if (Math.abs(a.positionX - b.positionX) > 20) return a.positionX - b.positionX;
    return a.displayNumber.localeCompare(b.displayNumber, undefined, { numeric: true });
  });
}

export function generatePhysicalSeatingPlan(params: {
  seatingPlanId: string;
  examId: string;
  examName: string;
  examDate: string;
  session: string;
  subjectOrGroup: string;
  candidates: IExamStudentCandidate[];
  rooms: IPhysicalExaminationRoom[];
  strategy: PhysicalSeatingStrategy;
  separationRules: ISeparationRulesConfig;
  existingConfirmedAllocations?: IStudentPhysicalSeatAllocation[];
}): {
  allocations: IStudentPhysicalSeatAllocation[];
  unallocatedStudents: IExamStudentCandidate[];
  roomSnapshots: Record<string, IRoomLayoutSnapshot>;
  roomSummaries: IPhysicalRoomCapacitySummary[];
  totalSelectedStudents: number;
  totalAvailableSeats: number;
  shortfallCount: number;
} {
  const {
    seatingPlanId,
    examId,
    examName,
    examDate,
    session,
    subjectOrGroup,
    candidates,
    rooms,
    strategy,
    separationRules,
    existingConfirmedAllocations = [],
  } = params;

  const activeRooms = rooms.filter((r) => r.status === ('ACTIVE' as PhysicalRoomStatus) && r.availableForExams);
  const confirmedManual = existingConfirmedAllocations.filter((a) => a.allocationStatus === 'CONFIRMED_MANUAL');
  const assignedStudentIds = new Set(confirmedManual.map((a) => a.studentId));
  const occupiedSeatKeys = new Set(confirmedManual.map((a) => `${a.roomId}:${a.tableId}:${a.seatId}`));

  // Order candidate queue stably
  const eligible = candidates.filter((c) => !assignedStudentIds.has(c.id));
  let queue: IExamStudentCandidate[] = [];

  if (strategy === 'ROLL_SEQUENTIAL' || strategy === 'CUSTOM_MANUAL') {
    queue = [...eligible].sort((a, b) => compareAlphanumericRoll(a.rollNo, b.rollNo));
  } else if (strategy === 'CLASS_WISE') {
    queue = [...eligible].sort((a, b) => a.classId.localeCompare(b.classId) || compareAlphanumericRoll(a.rollNo, b.rollNo));
  } else if (strategy === 'SECTION_WISE') {
    queue = [...eligible].sort(
      (a, b) => a.classId.localeCompare(b.classId) || a.sectionId.localeCompare(b.sectionId) || compareAlphanumericRoll(a.rollNo, b.rollNo)
    );
  } else if (strategy === 'STREAM_WISE') {
    queue = [...eligible].sort((a, b) => a.stream.localeCompare(b.stream) || compareAlphanumericRoll(a.rollNo, b.rollNo));
  } else if (strategy === 'MIXED_CLASS') {
    const buckets = new Map<string, IExamStudentCandidate[]>();
    [...eligible]
      .sort((a, b) => compareAlphanumericRoll(a.rollNo, b.rollNo))
      .forEach((c) => {
        const key = `${c.classId}:${c.sectionId}`;
        buckets.set(key, [...(buckets.get(key) || []), c]);
      });
    const keys = Array.from(buckets.keys());
    let hasMore = true;
    while (hasMore) {
      hasMore = false;
      for (const k of keys) {
        const bucket = buckets.get(k)!;
        if (bucket.length > 0) {
          queue.push(bucket.shift()!);
          hasMore = true;
        }
      }
    }
  } else {
    queue = [...eligible].sort(
      (a, b) => ((a.id.charCodeAt(a.id.length - 1) * 37) % 97) - ((b.id.charCodeAt(b.id.length - 1) * 37) % 97)
    );
  }

  const allocations: IStudentPhysicalSeatAllocation[] = [...confirmedManual];
  const roomSnapshots: Record<string, IRoomLayoutSnapshot> = {};
  let totalAvailableSeats = confirmedManual.length;

  activeRooms.forEach((room, roomIdx) => {
    roomSnapshots[room.id] = createRoomLayoutSnapshot(room);
    const sortedTables = sortTablesPhysically(room.tables.filter((t) => t.active));
    const roomStudentIds = new Set(allocations.filter((a) => a.roomId === room.id).map((a) => a.studentId));
    let roomClassLock = '';

    for (const tbl of sortedTables) {
      const sortedSeats = [...tbl.seats].sort((a, b) => a.seatNumber - b.seatNumber);
      let prevOnSameTable: IExamStudentCandidate | null = null;

      for (const seat of sortedSeats) {
        if (seat.status === 'DISABLED') continue;
        if (seat.status === 'RESERVED' && separationRules.respectReservedSeats) continue;

        const key = `${room.id}:${tbl.id}:${seat.id}`;
        if (occupiedSeatKeys.has(key)) {
          totalAvailableSeats++;
          continue;
        }
        totalAvailableSeats++;
        if (queue.length === 0) continue;

        // Pick next student obeying separation policies
        let pickIdx = queue.findIndex((cand) => {
          if (assignedStudentIds.has(cand.id)) return false;
          // Check separateStudentPairs in same room
          const pairedConflict = separationRules.separateStudentPairs.some(
            ([p1, p2]) =>
              (cand.id === p1 && roomStudentIds.has(p2)) || (cand.id === p2 && roomStudentIds.has(p1))
          );
          if (pairedConflict) return false;
          if (separationRules.separateClasses && roomClassLock && cand.classId !== roomClassLock) return false;
          if (separationRules.mixDifferentClasses && prevOnSameTable && cand.classId === prevOnSameTable.classId) return false;
          if (
            separationRules.avoidSameSectionAdjacentOnTable &&
            prevOnSameTable &&
            `${cand.classId}:${cand.sectionId}` === `${prevOnSameTable.classId}:${prevOnSameTable.sectionId}`
          ) {
            return false;
          }
          return true;
        });

        // If strict separation had no match cleanly, fall back only if not separateStudentPairs & not strict separateClasses
        if (pickIdx < 0) {
          pickIdx = queue.findIndex((cand) => {
            if (assignedStudentIds.has(cand.id)) return false;
            const pairedConflict = separationRules.separateStudentPairs.some(
              ([p1, p2]) =>
                (cand.id === p1 && roomStudentIds.has(p2)) || (cand.id === p2 && roomStudentIds.has(p1))
            );
            return !pairedConflict;
          });
        }
        if (pickIdx < 0) continue;

        const stu = queue.splice(pickIdx, 1)[0];
        assignedStudentIds.add(stu.id);
        occupiedSeatKeys.add(key);
        roomStudentIds.add(stu.id);
        if (!roomClassLock) roomClassLock = stu.classId;
        prevOnSameTable = stu;

        const physicalSortKey = `${String(roomIdx + 1).padStart(3, '0')}-${room.roomNumber}-${tbl.displayNumber}-${String(seat.seatNumber).padStart(2, '0')}`;

        allocations.push({
          id: `pseat-${seatingPlanId}-${room.id}-${tbl.id}-${seat.id}`,
          seatingPlanId,
          examId,
          examName,
          examDate,
          session,
          subjectOrGroup,
          studentId: stu.id,
          studentName: stu.name,
          admissionNo: stu.admissionNo,
          rollNo: stu.rollNo,
          classId: stu.classId,
          className: stu.className,
          sectionId: stu.sectionId,
          stream: stu.stream,
          roomId: room.id,
          roomNumber: room.roomNumber,
          roomName: room.name,
          building: room.building,
          tableId: tbl.id,
          tableDisplayNumber: tbl.displayNumber,
          seatId: seat.id,
          seatNumber: seat.seatNumber,
          seatLabel: seat.seatLabel,
          allocationStatus: 'ALLOCATED',
          physicalSortKey,
          assignedAt: new Date().toISOString(),
        });
      }
    }
  });

  const roomSummaries = activeRooms.map((r) => computeRoomPhysicalCapacity(r, allocations));
  return {
    allocations,
    unallocatedStudents: queue,
    roomSnapshots,
    roomSummaries,
    totalSelectedStudents: candidates.length,
    totalAvailableSeats,
    shortfallCount: queue.length,
  };
}

// ==========================================
// 4. PHYSICAL & ROLL-WISE PRINT ORDER SORTER + RBAC
// ==========================================

export function sortAllocationsForPrint(
  allocations: IStudentPhysicalSeatAllocation[],
  orderMode: PrintOrderMode,
  roomSnapshots: Record<string, IRoomLayoutSnapshot> = {}
): IStudentPhysicalSeatAllocation[] {
  const list = [...allocations];
  if (orderMode === 'ROLL_NUMBER_WISE') {
    return list.sort((a, b) => compareAlphanumericRoll(a.rollNo, b.rollNo));
  }
  if (orderMode === 'SEAT_WISE') {
    return list.sort((a, b) => a.seatNumber - b.seatNumber || a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true }));
  }
  if (orderMode === 'ROW_WISE') {
    return list.sort((a, b) => {
      if (a.roomNumber !== b.roomNumber) return a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true });
      const snap = roomSnapshots[a.roomId];
      const ta = snap?.tables.find((t) => t.id === a.tableId);
      const tb = snap?.tables.find((t) => t.id === b.tableId);
      if (ta && tb) {
        const yDiff = Math.round(ta.positionY / 45) - Math.round(tb.positionY / 45);
        if (yDiff !== 0) return yDiff;
        if (ta.positionX !== tb.positionX) return ta.positionX - tb.positionX;
      }
      return a.seatNumber - b.seatNumber;
    });
  }
  // ROOM_PHYSICAL_ORDER | TABLE_WISE | ENTIRE_EXAMINATION
  return list.sort(
    (a, b) =>
      a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true }) ||
      a.tableDisplayNumber.localeCompare(b.tableDisplayNumber, undefined, { numeric: true }) ||
      a.seatNumber - b.seatNumber
  );
}

export function filterStudentOwnSeating(params: {
  plan?: ISeatingPlan;
  allocations: IStudentPhysicalSeatAllocation[];
  viewerRole: 'ADMIN' | 'STUDENT' | 'PARENT';
  studentId?: string;
  linkedChildIds?: string[];
  allowStudentsViewFullList: boolean;
}): { allowed: boolean; allocations: IStudentPhysicalSeatAllocation[]; statusCode: 200 | 403; error?: string } {
  const { plan, allocations, viewerRole, studentId, linkedChildIds = [], allowStudentsViewFullList } = params;
  if (viewerRole === 'ADMIN') {
    return { allowed: true, allocations, statusCode: 200 };
  }
  if (plan && plan.status !== 'PUBLISHED') {
    return { allowed: true, allocations: [], statusCode: 200 };
  }
  if (allowStudentsViewFullList) {
    return { allowed: true, allocations, statusCode: 200 };
  }
  const allowedIds = new Set(viewerRole === 'STUDENT' ? [studentId || ''] : linkedChildIds);
  const mine = allocations.filter((a) => allowedIds.has(a.studentId));
  return { allowed: true, allocations: mine, statusCode: 200 };
}
