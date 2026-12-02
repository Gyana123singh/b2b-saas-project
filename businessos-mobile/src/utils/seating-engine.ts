export type PhysicalRoomStatus = 'ACTIVE' | 'INACTIVE' | 'UNDER_MAINTENANCE' | 'TEMPORARILY_UNAVAILABLE';
export type TableShape = 'RECTANGLE' | 'SQUARE' | 'CIRCULAR' | 'CUSTOM';
export type SeatStatus = 'AVAILABLE' | 'OCCUPIED' | 'RESERVED' | 'DISABLED';
export type PhysicalSeatingStrategy =
  | 'ROLL_SEQUENTIAL'
  | 'CLASS_WISE'
  | 'SECTION_WISE'
  | 'STREAM_WISE'
  | 'MIXED_CLASS'
  | 'RANDOM'
  | 'CUSTOM_MANUAL';
export type SeatingPlanStatus = 'DRAFT' | 'PREVIEW' | 'APPROVED' | 'PUBLISHED' | 'ARCHIVED';
export type PrintOrderMode =
  | 'ROOM_PHYSICAL_ORDER'
  | 'TABLE_WISE'
  | 'ROW_WISE'
  | 'SEAT_WISE'
  | 'ROLL_NUMBER_WISE'
  | 'ENTIRE_EXAMINATION';

export interface IExaminationSeat {
  id: string;
  tableId: string;
  seatNumber: number;
  seatLabel: string;
  status: SeatStatus;
}

export interface IExaminationTable {
  id: string;
  roomId: string;
  displayNumber: string;
  name: string;
  shape: TableShape;
  seatCount: number;
  positionX: number;
  positionY: number;
  rotationAngle: number;
  active: boolean;
  seats: IExaminationSeat[];
}

export interface IPhysicalExaminationRoom {
  id: string;
  name: string;
  roomNumber: string;
  building: string;
  floor: number;
  length: number;
  width: number;
  measurementUnit: 'FEET' | 'METERS';
  status: PhysicalRoomStatus;
  availableForExams: boolean;
  layoutVersion: number;
  tables: IExaminationTable[];
}

export interface IStudentPhysicalSeatAllocation {
  id: string;
  seatingPlanId: string;
  examId: string;
  examName: string;
  examDate: string;
  session: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  classId: string;
  className: string;
  sectionId: string;
  stream: string;
  roomId: string;
  roomNumber: string;
  roomName: string;
  tableId: string;
  tableDisplayNumber: string;
  seatId: string;
  seatNumber: number;
  seatLabel: string;
  allocationStatus: 'ALLOCATED' | 'CONFIRMED_MANUAL' | 'RESERVED_ALLOCATED';
  physicalSortKey: string;
}

export interface ISeatingPlan {
  id: string;
  title: string;
  examId: string;
  examName: string;
  examDate: string;
  session: string;
  selectedRoomIds: string[];
  strategy: PhysicalSeatingStrategy;
  status: SeatingPlanStatus;
  roomLayoutSnapshots: Record<string, { roomId: string; roomNumber: string; roomName: string; layoutVersion: number; tables: IExaminationTable[] }>;
  unallocatedStudentIds: string[];
}

export interface IStudentCandidateRef {
  id: string;
  name: string;
  rollNo: string;
  classId: string;
  className: string;
  sectionId: string;
  stream: string;
}

export function buildSeatsForTable(tableId: string, seatCount: number, prev: IExaminationSeat[] = []): IExaminationSeat[] {
  const count = Math.max(1, Math.min(50, seatCount));
  return Array.from({ length: count }, (_, i) => {
    const old = prev.find((s) => s.seatNumber === i + 1);
    return {
      id: old?.id || `${tableId}-s${i + 1}`,
      tableId,
      seatNumber: i + 1,
      seatLabel: `S${String(i + 1).padStart(2, '0')}`,
      status: old?.status || 'AVAILABLE',
    };
  });
}

export function createDynamicTable(params: {
  id: string;
  roomId: string;
  displayNumber: string;
  seatCount: number;
  shape?: TableShape;
  x?: number;
  y?: number;
}): IExaminationTable {
  return {
    id: params.id,
    roomId: params.roomId,
    displayNumber: params.displayNumber,
    name: `Table ${params.displayNumber}`,
    shape: params.shape || (params.seatCount === 1 ? 'SQUARE' : 'RECTANGLE'),
    seatCount: params.seatCount,
    positionX: params.x ?? 80,
    positionY: params.y ?? 120,
    rotationAngle: 0,
    active: true,
    seats: buildSeatsForTable(params.id, params.seatCount),
  };
}

export function computeRoomCapacity(room: IPhysicalExaminationRoom) {
  let totalTables = room.tables.length;
  let activeTables = 0;
  let activeSeats = 0;
  let disabledSeats = 0;
  for (const t of room.tables) {
    if (!t.active) {
      disabledSeats += t.seats.length;
      continue;
    }
    activeTables++;
    for (const s of t.seats) {
      if (s.status === 'DISABLED') disabledSeats++;
      else activeSeats++;
    }
  }
  return { totalTables, activeTables, activeSeats, disabledSeats };
}

export function compareRollNatural(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
}

export function generatePhysicalSeating(params: {
  seatingPlanId: string;
  examId: string;
  examName: string;
  examDate: string;
  session: string;
  candidates: IStudentCandidateRef[];
  rooms: IPhysicalExaminationRoom[];
  strategy: PhysicalSeatingStrategy;
}): {
  allocations: IStudentPhysicalSeatAllocation[];
  unallocatedStudents: IStudentCandidateRef[];
  roomLayoutSnapshots: ISeatingPlan['roomLayoutSnapshots'];
} {
  const queue = [...params.candidates].sort((a, b) =>
    params.strategy === 'CLASS_WISE'
      ? a.classId.localeCompare(b.classId) || compareRollNatural(a.rollNo, b.rollNo)
      : compareRollNatural(a.rollNo, b.rollNo)
  );
  const allocations: IStudentPhysicalSeatAllocation[] = [];
  const snapshots: ISeatingPlan['roomLayoutSnapshots'] = {};

  params.rooms
    .filter((r) => r.status === 'ACTIVE')
    .forEach((room, rIdx) => {
      snapshots[room.id] = {
        roomId: room.id,
        roomNumber: room.roomNumber,
        roomName: room.name,
        layoutVersion: room.layoutVersion,
        tables: JSON.parse(JSON.stringify(room.tables)),
      };
      for (const tbl of room.tables.filter((t) => t.active)) {
        for (const seat of tbl.seats) {
          if (seat.status === 'DISABLED' || seat.status === 'RESERVED') continue;
          const stu = queue.shift();
          if (!stu) break;
          allocations.push({
            id: `mpseat-${params.seatingPlanId}-${room.id}-${tbl.id}-${seat.id}`,
            seatingPlanId: params.seatingPlanId,
            examId: params.examId,
            examName: params.examName,
            examDate: params.examDate,
            session: params.session,
            studentId: stu.id,
            studentName: stu.name,
            rollNo: stu.rollNo,
            classId: stu.classId,
            className: stu.className,
            sectionId: stu.sectionId,
            stream: stu.stream,
            roomId: room.id,
            roomNumber: room.roomNumber,
            roomName: room.name,
            tableId: tbl.id,
            tableDisplayNumber: tbl.displayNumber,
            seatId: seat.id,
            seatNumber: seat.seatNumber,
            seatLabel: seat.seatLabel,
            allocationStatus: 'ALLOCATED',
            physicalSortKey: `${String(rIdx + 1).padStart(2, '0')}-${room.roomNumber}-${tbl.displayNumber}-${String(seat.seatNumber).padStart(2, '0')}`,
          });
        }
      }
    });

  return { allocations, unallocatedStudents: queue, roomLayoutSnapshots: snapshots };
}

export function sortMobileAllocationsForPrint(
  list: IStudentPhysicalSeatAllocation[],
  mode: PrintOrderMode
): IStudentPhysicalSeatAllocation[] {
  const arr = [...list];
  if (mode === 'ROLL_NUMBER_WISE') return arr.sort((a, b) => compareRollNatural(a.rollNo, b.rollNo));
  return arr.sort((a, b) => a.physicalSortKey.localeCompare(b.physicalSortKey));
}
