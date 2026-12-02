import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  buildSeatsForTable,
  createDynamicTable,
  generatePhysicalSeating,
  type IPhysicalExaminationRoom,
  type ISeatingPlan,
  type IStudentCandidateRef,
  type IStudentPhysicalSeatAllocation,
  type PhysicalSeatingStrategy,
  type SeatStatus,
} from '@/utils/seating-engine';

const SEED_CANDIDATES: IStudentCandidateRef[] = [
  { id: 'cstu-1', name: 'Aarav Sharma', rollNo: 'SCI-24-001', classId: 'cls-xi-sci', className: 'XI Science', sectionId: 'A', stream: 'SCIENCE' },
  { id: 'cstu-2', name: 'Aanya Patel', rollNo: 'COM-24-002', classId: 'cls-xi-com', className: 'XI Commerce', sectionId: 'A', stream: 'COMMERCE' },
  { id: 'cstu-3', name: 'Aditya Verma', rollNo: 'ART-24-003', classId: 'cls-xi-art', className: 'XI Arts', sectionId: 'A', stream: 'ARTS' },
  { id: 'cstu-4', name: 'Ananya Singh', rollNo: 'SCI-24-004', classId: 'cls-xi-sci', className: 'XI Science', sectionId: 'A', stream: 'SCIENCE' },
  { id: 'cstu-5', name: 'Arjun Kumar', rollNo: 'COM-24-005', classId: 'cls-xi-com', className: 'XI Commerce', sectionId: 'A', stream: 'COMMERCE' },
  { id: 'cstu-7', name: 'Diya Joshi', rollNo: 'SCI-24-007', classId: 'cls-xi-sci', className: 'XI Science', sectionId: 'A', stream: 'SCIENCE' },
  { id: 'cstu-10', name: 'Ishaan Reddy', rollNo: 'SCI-24-010', classId: 'cls-xi-sci', className: 'XI Science', sectionId: 'A', stream: 'SCIENCE' },
  { id: 'cstu-13', name: 'Kavya Nair', rollNo: 'SCI-24-013', classId: 'cls-xi-sci', className: 'XI Science', sectionId: 'A', stream: 'SCIENCE' },
  { id: 'cstu-16', name: 'Meera Mehta', rollNo: 'SCI-24-016', classId: 'cls-xi-sci', className: 'XI Science', sectionId: 'B', stream: 'SCIENCE' },
  { id: 'cstu-19', name: 'Pranav Kulkarni', rollNo: 'SCI-24-019', classId: 'cls-xi-sci', className: 'XI Science', sectionId: 'B', stream: 'SCIENCE' },
  { id: 'cstu-22', name: 'Rohan Das', rollNo: 'SCI-24-022', classId: 'cls-xi-sci', className: 'XI Science', sectionId: 'B', stream: 'SCIENCE' },
  { id: 'cstu-25', name: 'Saanvi Sharma', rollNo: 'SCI-24-025', classId: 'cls-xi-sci', className: 'XI Science', sectionId: 'B', stream: 'SCIENCE' },
];

const r103Tables = [1, 3, 2, 1, 3, 2].map((cap, idx) =>
  createDynamicTable({ id: `m-r103-t${idx + 1}`, roomId: 'phys-rm-103', displayNumber: `T${String(idx + 1).padStart(2, '0')}`, seatCount: cap })
);
const r101Tables = Array.from({ length: 10 }, (_, idx) =>
  createDynamicTable({ id: `m-r101-t${idx + 1}`, roomId: 'phys-rm-101', displayNumber: `T${String(idx + 1).padStart(2, '0')}`, seatCount: 2 })
);
const r102Tables = Array.from({ length: 8 }, (_, idx) =>
  createDynamicTable({ id: `m-r102-t${idx + 1}`, roomId: 'phys-rm-102', displayNumber: `T${String(idx + 1).padStart(2, '0')}`, seatCount: 3 })
);
const r104Tables = Array.from({ length: 12 }, (_, idx) =>
  createDynamicTable({ id: `m-r104-t${idx + 1}`, roomId: 'phys-rm-104', displayNumber: `T${String(idx + 1).padStart(2, '0')}`, seatCount: 1 })
);
const labTables = [3, 2, 2, 2, 3, 2, 2, 2, 2, 2].map((cap, idx) =>
  createDynamicTable({ id: `m-lab-t${idx + 1}`, roomId: 'phys-lab-01', displayNumber: `T${String(idx + 1).padStart(2, '0')}`, seatCount: cap })
);

const INITIAL_ROOMS: IPhysicalExaminationRoom[] = [
  { id: 'phys-rm-103', name: 'Room 103 (Mixed Desks)', roomNumber: 'Room 103', building: 'Block A', floor: 1, length: 36, width: 28, measurementUnit: 'FEET', status: 'ACTIVE', availableForExams: true, layoutVersion: 1, tables: r103Tables },
  { id: 'phys-rm-101', name: 'Room 101 — Main Wing', roomNumber: 'Room 101', building: 'Block A', floor: 1, length: 44, width: 32, measurementUnit: 'FEET', status: 'ACTIVE', availableForExams: true, layoutVersion: 1, tables: r101Tables },
  { id: 'phys-rm-102', name: 'Room 102 — Science Hall', roomNumber: 'Room 102', building: 'Block A', floor: 2, length: 48, width: 34, measurementUnit: 'FEET', status: 'ACTIVE', availableForExams: true, layoutVersion: 1, tables: r102Tables },
  { id: 'phys-rm-104', name: 'Room 104 — Single Desks', roomNumber: 'Room 104', building: 'Block B', floor: 2, length: 38, width: 30, measurementUnit: 'FEET', status: 'ACTIVE', availableForExams: true, layoutVersion: 1, tables: r104Tables },
  { id: 'phys-lab-01', name: 'Laboratory 1', roomNumber: 'Lab 01', building: 'Tech Wing', floor: 1, length: 45, width: 36, measurementUnit: 'FEET', status: 'ACTIVE', availableForExams: true, layoutVersion: 1, tables: labTables },
];

const initGen = generatePhysicalSeating({
  seatingPlanId: 'sp-hy-2026-phy',
  examId: 'ex-hy-2026',
  examName: 'Half-Yearly Examination — Oct 2026',
  examDate: '2026-10-12',
  session: 'MORNING',
  candidates: SEED_CANDIDATES,
  rooms: [INITIAL_ROOMS[0], INITIAL_ROOMS[1]],
  strategy: 'ROLL_SEQUENTIAL',
});

interface MobileSeatingState {
  rooms: IPhysicalExaminationRoom[];
  plans: ISeatingPlan[];
  allocations: IStudentPhysicalSeatAllocation[];
  candidates: IStudentCandidateRef[];
  activeRoomId: string;
  activePlanId: string;
  allowStudentsViewFullList: boolean;

  setActiveRoomId: (id: string) => void;
  addRoom: (name: string, roomNumber: string, tableSpecs?: number[]) => void;
  addTable: (roomId: string, seats: number, count?: number) => void;
  changeTableCapacity: (roomId: string, tableId: string, seatCount: number) => { ok: boolean; error?: string };
  toggleSeatDisabled: (roomId: string, tableId: string, seatId: string) => void;
  generatePlan: (strategy: PhysicalSeatingStrategy, roomIds: string[], candidateCount?: number) => { allocated: number; unallocated: number };
  swapSeats: (idA: string, idB: string) => void;
  publishActivePlan: () => { ok: boolean; error?: string };
}

export const useSeatingMobileStore = create<MobileSeatingState>()(
  persist(
    (set, get) => ({
      rooms: INITIAL_ROOMS,
      plans: [
        {
          id: 'sp-hy-2026-phy',
          title: 'Half-Yearly Oct 2026 — Room 103 Mixed Plan',
          examId: 'ex-hy-2026',
          examName: 'Half-Yearly Examination — Oct 2026',
          examDate: '2026-10-12',
          session: 'MORNING',
          selectedRoomIds: ['phys-rm-103', 'phys-rm-101'],
          strategy: 'ROLL_SEQUENTIAL',
          status: 'PUBLISHED',
          roomLayoutSnapshots: initGen.roomLayoutSnapshots,
          unallocatedStudentIds: [],
        },
      ],
      allocations: initGen.allocations,
      candidates: SEED_CANDIDATES,
      activeRoomId: 'phys-rm-103',
      activePlanId: 'sp-hy-2026-phy',
      allowStudentsViewFullList: false,

      setActiveRoomId: (id) => set({ activeRoomId: id }),

      addRoom: (name, roomNumber, tableSpecs = [2, 2, 2, 2]) =>
        set((s) => {
          const roomId = `m-rm-${Date.now()}`;
          const specs = tableSpecs.length > 0 ? tableSpecs : [2];
          const tables = specs.map((cap, idx) =>
            createDynamicTable({
              id: `${roomId}-t${idx + 1}`,
              roomId,
              displayNumber: `T${String(idx + 1).padStart(2, '0')}`,
              seatCount: Math.max(1, Math.min(50, cap || 1)),
            })
          );
          const rm: IPhysicalExaminationRoom = {
            id: roomId,
            name,
            roomNumber,
            building: 'Block A',
            floor: 1,
            length: 40,
            width: 30,
            measurementUnit: 'FEET',
            status: 'ACTIVE',
            availableForExams: true,
            layoutVersion: 1,
            tables,
          };
          return { rooms: [...s.rooms, rm], activeRoomId: rm.id };
        }),

      addTable: (roomId, seats, count = 1) =>
        set((s) => ({
          rooms: s.rooms.map((r) => {
            if (r.id !== roomId) return r;
            const added = Array.from({ length: Math.max(1, Math.min(50, count)) }, (_, idx) =>
              createDynamicTable({
                id: `m-t-${Date.now()}-${idx}`,
                roomId,
                displayNumber: `T${String(r.tables.length + idx + 1).padStart(2, '0')}`,
                seatCount: Math.max(1, Math.min(50, seats)),
              })
            );
            return { ...r, layoutVersion: r.layoutVersion + 1, tables: [...r.tables, ...added] };
          }),
        })),

      changeTableCapacity: (roomId, tableId, seatCount) => {
        const s = get();
        const blocked = s.allocations.some((a) => a.tableId === tableId && a.seatNumber > seatCount);
        if (blocked) return { ok: false, error: 'Cannot shrink table while students sit on removed seat positions.' };
        set({
          rooms: s.rooms.map((r) =>
            r.id === roomId
              ? {
                  ...r,
                  layoutVersion: r.layoutVersion + 1,
                  tables: r.tables.map((t) =>
                    t.id === tableId ? { ...t, seatCount, seats: buildSeatsForTable(t.id, seatCount, t.seats) } : t
                  ),
                }
              : r
          ),
        });
        return { ok: true };
      },

      toggleSeatDisabled: (roomId, tableId, seatId) =>
        set((s) => ({
          rooms: s.rooms.map((r) =>
            r.id === roomId
              ? {
                  ...r,
                  tables: r.tables.map((t) =>
                    t.id === tableId
                      ? {
                          ...t,
                          seats: t.seats.map((st) =>
                            st.id === seatId
                              ? { ...st, status: (st.status === 'DISABLED' ? 'AVAILABLE' : 'DISABLED') as SeatStatus }
                              : st
                          ),
                        }
                      : t
                  ),
                }
              : r
          ),
        })),

      generatePlan: (strategy, roomIds) => {
        const s = get();
        const targetRooms = s.rooms.filter((r) => roomIds.includes(r.id));
        const res = generatePhysicalSeating({
          seatingPlanId: s.activePlanId,
          examId: 'ex-hy-2026',
          examName: 'Half-Yearly Examination — Oct 2026',
          examDate: '2026-10-12',
          session: 'MORNING',
          candidates: s.candidates,
          rooms: targetRooms,
          strategy,
        });
        set({
          allocations: [...s.allocations.filter((a) => a.seatingPlanId !== s.activePlanId), ...res.allocations],
          plans: s.plans.map((p) =>
            p.id === s.activePlanId
              ? {
                  ...p,
                  strategy,
                  selectedRoomIds: roomIds,
                  status: 'PREVIEW',
                  roomLayoutSnapshots: res.roomLayoutSnapshots,
                  unallocatedStudentIds: res.unallocatedStudents.map((u) => u.id),
                }
              : p
          ),
        });
        return { allocated: res.allocations.length, unallocated: res.unallocatedStudents.length };
      },

      swapSeats: (idA, idB) =>
        set((s) => {
          const a = s.allocations.find((x) => x.id === idA);
          const b = s.allocations.find((x) => x.id === idB);
          if (!a || !b || a.id === b.id) return s;
          return {
            allocations: s.allocations.map((x) => {
              if (x.id === idA) {
                return { ...x, studentId: b.studentId, studentName: b.studentName, rollNo: b.rollNo, classId: b.classId, className: b.className, sectionId: b.sectionId, stream: b.stream, allocationStatus: 'CONFIRMED_MANUAL' };
              }
              if (x.id === idB) {
                return { ...x, studentId: a.studentId, studentName: a.studentName, rollNo: a.rollNo, classId: a.classId, className: a.className, sectionId: a.sectionId, stream: a.stream, allocationStatus: 'CONFIRMED_MANUAL' };
              }
              return x;
            }),
          };
        }),

      publishActivePlan: () => {
        const s = get();
        const plan = s.plans.find((p) => p.id === s.activePlanId);
        if (!plan) return { ok: false, error: 'Plan missing' };
        if (plan.unallocatedStudentIds.length > 0) {
          return { ok: false, error: `${plan.unallocatedStudentIds.length} students unallocated.` };
        }
        set({
          plans: s.plans.map((p) => (p.id === s.activePlanId ? { ...p, status: 'PUBLISHED' } : p)),
        });
        return { ok: true };
      },
    }),
    {
      name: 'businessos-mobile-seating-planner-v1',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
