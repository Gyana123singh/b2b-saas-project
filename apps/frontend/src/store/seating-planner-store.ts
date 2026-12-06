import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createBranchScopedStorage, registerBranchStore } from '@/lib/branch-storage';
import {
  buildSeatsForTable,
  canDeletePhysicalRoom,
  createDynamicTable,
  createRoomLayoutSnapshot,
  generatePhysicalSeatingPlan,
  type IExaminationTable,
  type IExamStudentCandidate,
  type IPhysicalExaminationRoom,
  type IRoomLayoutElement,
  type ISeatingAuditLog,
  type ISeatingPlan,
  type ISeatingPlannerSettings,
  type ISeatingPrintHistoryEntry,
  type ISeatingSlipPrintTemplate,
  type ISeparationRulesConfig,
  type IStudentPhysicalSeatAllocation,
  type PhysicalSeatingStrategy,
  type PrintOrderMode,
  type SeatStatus,
  validateTableCapacityChange,
} from '@businessos/shared';
import {
  SEED_PHYSICAL_ALLOCATIONS,
  SEED_PHYSICAL_ROOMS,
  SEED_PRINT_HISTORY,
  SEED_PRINT_TEMPLATES,
  SEED_SEATING_AUDIT_LOGS,
  SEED_SEATING_PLANS,
  SEED_SEATING_SETTINGS,
} from './seating-planner-seed';

export interface SeatingPlannerStoreState {
  rooms: IPhysicalExaminationRoom[];
  plans: ISeatingPlan[];
  allocations: IStudentPhysicalSeatAllocation[];
  printTemplates: ISeatingSlipPrintTemplate[];
  printHistory: ISeatingPrintHistoryEntry[];
  auditLogs: ISeatingAuditLog[];
  settings: ISeatingPlannerSettings;
  activeRoomId: string;
  activePlanId: string;

  setActiveRoomId: (id: string) => void;
  setActivePlanId: (id: string) => void;

  // Room & Dynamic Table Management
  upsertRoom: (room: IPhysicalExaminationRoom, actor?: string) => void;
  duplicateRoom: (roomId: string, actor?: string) => IPhysicalExaminationRoom | null;
  deleteRoom: (roomId: string, actor?: string) => { ok: boolean; error?: string };
  saveRoomLayout: (
    roomId: string,
    tables: IExaminationTable[],
    elements: IRoomLayoutElement[],
    actor?: string
  ) => { ok: boolean; error?: string };
  addTableToRoom: (roomId: string, seatCount: number, shape?: IExaminationTable['shape'], count?: number) => void;
  setTableCapacity: (
    roomId: string,
    tableId: string,
    newSeatCount: number,
    actor?: string
  ) => { ok: boolean; error?: string };
  setSeatStatus: (roomId: string, tableId: string, seatId: string, status: SeatStatus, reason?: string) => void;
  removeTableFromRoom: (roomId: string, tableId: string) => { ok: boolean; error?: string };

  // Seating Generation Engine
  generatePlan: (params: {
    planId?: string;
    title: string;
    academicYear: string;
    examId: string;
    examName: string;
    examDate: string;
    session: string;
    subjectOrGroup: string;
    applicableStreams: string[];
    applicableClassIds: string[];
    applicableSections: string[];
    selectedRoomIds: string[];
    strategy: PhysicalSeatingStrategy;
    separationRules: ISeparationRulesConfig;
    candidates: IExamStudentCandidate[];
    preserveManualConfirmed?: boolean;
    actor?: string;
  }) => {
    ok: boolean;
    plan: ISeatingPlan;
    allocatedCount: number;
    unallocatedStudents: IExamStudentCandidate[];
    totalAvailableSeats: number;
    shortfallCount: number;
  };

  // Manual Seating Editor & Approval Lifecycle
  swapAllocations: (planId: string, allocIdA: string, allocIdB: string, actor?: string) => void;
  moveAllocationToSeat: (
    planId: string,
    allocationId: string,
    targetRoomId: string,
    targetTableId: string,
    targetSeatId: string,
    actor?: string
  ) => { ok: boolean; error?: string };
  removeAllocation: (planId: string, allocationId: string, actor?: string) => void;
  assignUnallocatedStudent: (
    planId: string,
    student: IExamStudentCandidate,
    targetRoomId: string,
    targetTableId: string,
    targetSeatId: string,
    actor?: string
  ) => { ok: boolean; error?: string };
  approvePlan: (planId: string, actor?: string) => void;
  publishPlan: (planId: string, actor?: string) => { ok: boolean; error?: string };

  // Print Templates, Print Tracking & Settings
  upsertPrintTemplate: (tpl: ISeatingSlipPrintTemplate) => void;
  recordPrintJob: (entry: Omit<ISeatingPrintHistoryEntry, 'id' | 'printedAt'>) => void;
  updateSettings: (patch: Partial<ISeatingPlannerSettings>) => void;
}

export const useSeatingPlannerStore = create<SeatingPlannerStoreState>()(
  persist(
    (set, get) => ({
      rooms: SEED_PHYSICAL_ROOMS,
      plans: SEED_SEATING_PLANS,
      allocations: SEED_PHYSICAL_ALLOCATIONS,
      printTemplates: SEED_PRINT_TEMPLATES,
      printHistory: SEED_PRINT_HISTORY,
      auditLogs: SEED_SEATING_AUDIT_LOGS,
      settings: SEED_SEATING_SETTINGS,
      activeRoomId: SEED_PHYSICAL_ROOMS[0].id,
      activePlanId: SEED_SEATING_PLANS[0].id,

      setActiveRoomId: (id) => set({ activeRoomId: id }),
      setActivePlanId: (id) => set({ activePlanId: id }),

      upsertRoom: (room, actor = 'Administrator') =>
        set((s) => {
          const exists = s.rooms.some((r) => r.id === room.id);
          return {
            rooms: exists ? s.rooms.map((r) => (r.id === room.id ? room : r)) : [...s.rooms, room],
            activeRoomId: room.id,
            auditLogs: [
              {
                id: `saud-${Date.now()}`,
                roomId: room.id,
                action: exists ? 'ROOM_UPDATED' : 'ROOM_CREATED',
                actor,
                timestamp: new Date().toISOString(),
                newState: `${room.roomNumber} (${room.tables.length} tables)`,
              },
              ...s.auditLogs,
            ],
          };
        }),

      duplicateRoom: (roomId, actor = 'Administrator') => {
        const src = get().rooms.find((r) => r.id === roomId);
        if (!src) return null;
        const copyId = `phys-rm-${Date.now()}`;
        const clonedTables = src.tables.map((t, idx) => {
          const newTid = `${copyId}-t${idx + 1}`;
          return {
            ...JSON.parse(JSON.stringify(t)),
            id: newTid,
            roomId: copyId,
            seats: buildSeatsForTable(newTid, t.seatCount, t.seatArrangement, t.seats),
          };
        });
        const copy: IPhysicalExaminationRoom = {
          ...JSON.parse(JSON.stringify(src)),
          id: copyId,
          roomNumber: `${src.roomNumber}-COPY`,
          name: `${src.name} (Copy)`,
          layoutVersion: 1,
          tables: clonedTables,
          updatedAt: new Date().toISOString(),
        };
        set((s) => ({
          rooms: [...s.rooms, copy],
          activeRoomId: copy.id,
          auditLogs: [
            {
              id: `saud-${Date.now()}`,
              roomId: copy.id,
              action: 'ROOM_DUPLICATED',
              actor,
              timestamp: new Date().toISOString(),
              previousState: src.roomNumber,
              newState: copy.roomNumber,
            },
            ...s.auditLogs,
          ],
        }));
        return copy;
      },

      deleteRoom: (roomId, actor = 'Administrator') => {
        const state = get();
        if (state.settings.preventDeleteRoomInConfirmedPlan) {
          const check = canDeletePhysicalRoom(roomId, state.plans);
          if (!check.allowed) return { ok: false, error: check.reason };
        }
        const target = state.rooms.find((r) => r.id === roomId);
        set((s) => ({
          rooms: s.rooms.filter((r) => r.id !== roomId),
          activeRoomId: s.activeRoomId === roomId ? s.rooms.find((r) => r.id !== roomId)?.id || '' : s.activeRoomId,
          auditLogs: [
            {
              id: `saud-${Date.now()}`,
              roomId,
              action: 'ROOM_DELETED',
              actor,
              timestamp: new Date().toISOString(),
              previousState: target?.roomNumber,
            },
            ...s.auditLogs,
          ],
        }));
        return { ok: true };
      },

      saveRoomLayout: (roomId, tables, elements, actor = 'Administrator') => {
        const state = get();
        const room = state.rooms.find((r) => r.id === roomId);
        if (!room) return { ok: false, error: 'Room not found' };

        const activePlanAllocs = state.allocations.filter((a) => {
          const p = state.plans.find((pl) => pl.id === a.seatingPlanId);
          return p && p.status !== 'PUBLISHED' && a.roomId === roomId;
        });

        for (const t of tables) {
          const check = validateTableCapacityChange(t.id, t.seatCount, activePlanAllocs);
          if (!check.allowed) return { ok: false, error: check.reason };
        }

        const nextVer = room.layoutVersion + 1;
        set((s) => ({
          rooms: s.rooms.map((r) =>
            r.id === roomId
              ? { ...r, tables, elements, layoutVersion: nextVer, updatedAt: new Date().toISOString() }
              : r
          ),
          auditLogs: [
            {
              id: `saud-${Date.now()}`,
              roomId,
              action: 'LAYOUT_SAVED',
              actor,
              timestamp: new Date().toISOString(),
              previousState: `v${room.layoutVersion} (${room.tables.length} tables)`,
              newState: `v${nextVer} (${tables.length} tables)`,
            },
            ...s.auditLogs,
          ],
        }));
        return { ok: true };
      },

      addTableToRoom: (roomId, seatCount, shape = 'RECTANGLE', count = 1) =>
        set((s) => ({
          rooms: s.rooms.map((r) => {
            if (r.id !== roomId) return r;
            const n = Math.max(1, Math.min(50, Math.round(count || 1)));
            const sc = Math.max(1, Math.min(50, Math.round(seatCount || 1)));
            const added: IExaminationTable[] = Array.from({ length: n }, (_, idx) => {
              const nextNum = r.tables.length + idx + 1;
              return createDynamicTable({
                id: `${roomId}-t${Date.now()}-${idx}`,
                roomId,
                displayNumber: `T${String(nextNum).padStart(2, '0')}`,
                seatCount: sc,
                shape,
                x: 80 + ((nextNum - 1) % 3) * 280,
                y: 130 + Math.floor((nextNum - 1) / 3) * 110,
              });
            });
            return { ...r, tables: [...r.tables, ...added], layoutVersion: r.layoutVersion + 1, updatedAt: new Date().toISOString() };
          }),
        })),

      setTableCapacity: (roomId, tableId, newSeatCount, actor = 'Administrator') => {
        const clamped = Math.max(1, Math.min(50, Math.round(newSeatCount || 1)));
        const state = get();
        const activePlanAllocs = state.allocations.filter((a) => {
          const p = state.plans.find((pl) => pl.id === a.seatingPlanId);
          return p && p.status !== 'PUBLISHED' && a.roomId === roomId;
        });
        const check = validateTableCapacityChange(tableId, clamped, activePlanAllocs);
        if (!check.allowed) return { ok: false, error: check.reason };

        set((s) => ({
          rooms: s.rooms.map((r) => {
            if (r.id !== roomId) return r;
            return {
              ...r,
              layoutVersion: r.layoutVersion + 1,
              updatedAt: new Date().toISOString(),
              tables: r.tables.map((t) => {
                if (t.id !== tableId) return t;
                const cols = Math.min(clamped, 6);
                const rows = Math.ceil(clamped / cols);
                return {
                  ...t,
                  seatCount: clamped,
                  width: t.shape === 'CIRCULAR' || t.shape === 'SQUARE' ? t.width : Math.max(88, Math.min(340, cols * 54)),
                  height: t.shape === 'RECTANGLE' ? Math.max(66, rows * 34 + 32) : t.height,
                  seats: buildSeatsForTable(t.id, clamped, t.seatArrangement, t.seats),
                };
              }),
            };
          }),
          auditLogs: [
            {
              id: `saud-${Date.now()}`,
              roomId,
              action: 'TABLE_MODIFIED',
              actor,
              timestamp: new Date().toISOString(),
              newState: `Table ${tableId} seatCount -> ${clamped}`,
            },
            ...s.auditLogs,
          ],
        }));
        return { ok: true };
      },

      setSeatStatus: (roomId, tableId, seatId, status, reason) =>
        set((s) => ({
          rooms: s.rooms.map((r) =>
            r.id === roomId
              ? {
                  ...r,
                  tables: r.tables.map((t) =>
                    t.id === tableId
                      ? {
                          ...t,
                          seats: t.seats.map((seat) =>
                            seat.id === seatId
                              ? { ...seat, status, disabledReason: status === 'DISABLED' ? reason || 'Marked unusable' : undefined }
                              : seat
                          ),
                        }
                      : t
                  ),
                }
              : r
          ),
        })),

      removeTableFromRoom: (roomId, tableId) => {
        const state = get();
        const activeAllocs = state.allocations.filter((a) => {
          const p = state.plans.find((pl) => pl.id === a.seatingPlanId);
          return p && p.status !== 'PUBLISHED' && a.tableId === tableId;
        });
        if (activeAllocs.length > 0) {
          return { ok: false, error: 'Table has assigned students in an active seating plan. Reassign them first.' };
        }
        set((s) => ({
          rooms: s.rooms.map((r) =>
            r.id === roomId ? { ...r, tables: r.tables.filter((t) => t.id !== tableId), layoutVersion: r.layoutVersion + 1 } : r
          ),
        }));
        return { ok: true };
      },

      generatePlan: (params) => {
        const state = get();
        const planId = params.planId || `sp-${Date.now()}`;
        const selectedRooms = state.rooms.filter((r) => params.selectedRoomIds.includes(r.id));
        const existingAllocs = params.preserveManualConfirmed
          ? state.allocations.filter((a) => a.seatingPlanId === planId && a.allocationStatus === 'CONFIRMED_MANUAL')
          : [];

        const res = generatePhysicalSeatingPlan({
          seatingPlanId: planId,
          examId: params.examId,
          examName: params.examName,
          examDate: params.examDate,
          session: params.session,
          subjectOrGroup: params.subjectOrGroup,
          candidates: params.candidates,
          rooms: selectedRooms,
          strategy: params.strategy,
          separationRules: params.separationRules,
          existingConfirmedAllocations: existingAllocs,
        });

        const nowIso = new Date().toISOString();
        const plan: ISeatingPlan = {
          id: planId,
          tenantId: 'demo-tenant',
          title: params.title,
          academicYear: params.academicYear,
          examId: params.examId,
          examName: params.examName,
          examDate: params.examDate,
          session: params.session,
          subjectOrGroup: params.subjectOrGroup,
          applicableStreams: params.applicableStreams,
          applicableClassIds: params.applicableClassIds,
          applicableSections: params.applicableSections,
          eligibleStudentIds: params.candidates.map((c) => c.id),
          selectedRoomIds: params.selectedRoomIds,
          strategy: params.strategy,
          separationRules: params.separationRules,
          status: 'PREVIEW',
          roomLayoutSnapshots: res.roomSnapshots,
          unallocatedStudentIds: res.unallocatedStudents.map((u) => u.id),
          createdBy: params.actor || 'Administrator',
          createdAt: nowIso,
          updatedAt: nowIso,
        };

        set((s) => ({
          plans: s.plans.some((p) => p.id === planId) ? s.plans.map((p) => (p.id === planId ? plan : p)) : [plan, ...s.plans],
          allocations: [...s.allocations.filter((a) => a.seatingPlanId !== planId), ...res.allocations],
          activePlanId: planId,
          auditLogs: [
            {
              id: `saud-${Date.now()}`,
              seatingPlanId: planId,
              action: 'SEATING_GENERATED',
              actor: params.actor || 'Administrator',
              timestamp: nowIso,
              newState: `${res.allocations.length}/${params.candidates.length} seated (${res.shortfallCount} unallocated)`,
            },
            ...s.auditLogs,
          ],
        }));

        return {
          ok: true,
          plan,
          allocatedCount: res.allocations.length,
          unallocatedStudents: res.unallocatedStudents,
          totalAvailableSeats: res.totalAvailableSeats,
          shortfallCount: res.shortfallCount,
        };
      },

      swapAllocations: (planId, allocIdA, allocIdB, actor = 'Administrator') =>
        set((s) => {
          const a = s.allocations.find((x) => x.seatingPlanId === planId && x.id === allocIdA);
          const b = s.allocations.find((x) => x.seatingPlanId === planId && x.id === allocIdB);
          if (!a || !b || a.id === b.id) return s;

          const nextAllocs = s.allocations.map((item) => {
            if (item.id === a.id) {
              return {
                ...item,
                studentId: b.studentId,
                studentName: b.studentName,
                admissionNo: b.admissionNo,
                rollNo: b.rollNo,
                classId: b.classId,
                className: b.className,
                sectionId: b.sectionId,
                stream: b.stream,
                allocationStatus: 'CONFIRMED_MANUAL' as const,
              };
            }
            if (item.id === b.id) {
              return {
                ...item,
                studentId: a.studentId,
                studentName: a.studentName,
                admissionNo: a.admissionNo,
                rollNo: a.rollNo,
                classId: a.classId,
                className: a.className,
                sectionId: a.sectionId,
                stream: a.stream,
                allocationStatus: 'CONFIRMED_MANUAL' as const,
              };
            }
            return item;
          });

          return {
            allocations: nextAllocs,
            auditLogs: [
              {
                id: `saud-${Date.now()}`,
                seatingPlanId: planId,
                action: 'SEATS_SWAPPED',
                actor,
                timestamp: new Date().toISOString(),
                previousState: `${a.rollNo}@${a.roomNumber}-${a.tableDisplayNumber}-${a.seatLabel} <-> ${b.rollNo}@${b.roomNumber}-${b.tableDisplayNumber}-${b.seatLabel}`,
                newState: 'Swapped manually',
              },
              ...s.auditLogs,
            ],
          };
        }),

      moveAllocationToSeat: (planId, allocationId, targetRoomId, targetTableId, targetSeatId, actor = 'Administrator') => {
        const s = get();
        const plan = s.plans.find((p) => p.id === planId);
        const alloc = s.allocations.find((a) => a.seatingPlanId === planId && a.id === allocationId);
        if (!plan || !alloc) return { ok: false, error: 'Plan or allocation not found.' };

        const occupied = s.allocations.some(
          (a) =>
            a.seatingPlanId === planId &&
            a.id !== allocationId &&
            a.roomId === targetRoomId &&
            a.tableId === targetTableId &&
            a.seatId === targetSeatId
        );
        if (occupied) return { ok: false, error: 'Destination seat is already occupied by another student.' };

        const roomSnap = plan.roomLayoutSnapshots[targetRoomId] || s.rooms.find((r) => r.id === targetRoomId);
        const table = roomSnap?.tables.find((t) => t.id === targetTableId);
        const seat = table?.seats.find((st) => st.id === targetSeatId);
        if (!roomSnap || !table || !seat) return { ok: false, error: 'Target room/table/seat not found.' };
        if (seat.status === 'DISABLED') return { ok: false, error: 'Cannot move student into a DISABLED seat.' };

        set((prev) => ({
          allocations: prev.allocations.map((a) =>
            a.id === allocationId
              ? {
                  ...a,
                  roomId: targetRoomId,
                  roomNumber: roomSnap.roomNumber,
                  roomName: roomSnap.roomName,
                  building: roomSnap.building,
                  tableId: table.id,
                  tableDisplayNumber: table.displayNumber,
                  seatId: seat.id,
                  seatNumber: seat.seatNumber,
                  seatLabel: seat.seatLabel,
                  allocationStatus: 'CONFIRMED_MANUAL',
                  physicalSortKey: `000-${roomSnap.roomNumber}-${table.displayNumber}-${String(seat.seatNumber).padStart(2, '0')}`,
                }
              : a
          ),
          auditLogs: [
            {
              id: `saud-${Date.now()}`,
              seatingPlanId: planId,
              action: 'STUDENT_MOVED',
              actor,
              timestamp: new Date().toISOString(),
              previousState: `${alloc.rollNo} @ ${alloc.roomNumber} ${alloc.tableDisplayNumber} ${alloc.seatLabel}`,
              newState: `${alloc.rollNo} @ ${roomSnap.roomNumber} ${table.displayNumber} ${seat.seatLabel}`,
            },
            ...prev.auditLogs,
          ],
        }));
        return { ok: true };
      },

      removeAllocation: (planId, allocationId, actor = 'Administrator') =>
        set((s) => {
          const target = s.allocations.find((a) => a.id === allocationId);
          return {
            allocations: s.allocations.filter((a) => a.id !== allocationId),
            plans: s.plans.map((p) =>
              p.id === planId && target
                ? { ...p, unallocatedStudentIds: Array.from(new Set([...p.unallocatedStudentIds, target.studentId])) }
                : p
            ),
            auditLogs: [
              {
                id: `saud-${Date.now()}`,
                seatingPlanId: planId,
                action: 'ALLOCATION_REMOVED',
                actor,
                timestamp: new Date().toISOString(),
                previousState: target ? `${target.rollNo} @ ${target.roomNumber} ${target.tableDisplayNumber}-${target.seatLabel}` : '',
              },
              ...s.auditLogs,
            ],
          };
        }),

      assignUnallocatedStudent: (planId, student, targetRoomId, targetTableId, targetSeatId, actor = 'Administrator') => {
        const s = get();
        const plan = s.plans.find((p) => p.id === planId);
        if (!plan) return { ok: false, error: 'Plan not found' };
        const duplicateStu = s.allocations.some((a) => a.seatingPlanId === planId && a.studentId === student.id);
        if (duplicateStu) return { ok: false, error: 'Student is already allocated a seat in this session.' };
        const duplicateSeat = s.allocations.some(
          (a) => a.seatingPlanId === planId && a.roomId === targetRoomId && a.tableId === targetTableId && a.seatId === targetSeatId
        );
        if (duplicateSeat) return { ok: false, error: 'Target seat already occupied.' };

        const roomSnap = plan.roomLayoutSnapshots[targetRoomId] || s.rooms.find((r) => r.id === targetRoomId);
        const table = roomSnap?.tables.find((t) => t.id === targetTableId);
        const seat = table?.seats.find((st) => st.id === targetSeatId);
        if (!roomSnap || !table || !seat || seat.status === 'DISABLED') {
          return { ok: false, error: 'Seat unavailable or disabled.' };
        }

        const newAlloc: IStudentPhysicalSeatAllocation = {
          id: `pseat-${planId}-${targetRoomId}-${table.id}-${seat.id}-${Date.now()}`,
          seatingPlanId: planId,
          examId: plan.examId,
          examName: plan.examName,
          examDate: plan.examDate,
          session: plan.session,
          subjectOrGroup: plan.subjectOrGroup,
          studentId: student.id,
          studentName: student.name,
          admissionNo: student.admissionNo,
          rollNo: student.rollNo,
          classId: student.classId,
          className: student.className,
          sectionId: student.sectionId,
          stream: student.stream,
          roomId: targetRoomId,
          roomNumber: roomSnap.roomNumber,
          roomName: roomSnap.roomName,
          building: roomSnap.building,
          tableId: table.id,
          tableDisplayNumber: table.displayNumber,
          seatId: seat.id,
          seatNumber: seat.seatNumber,
          seatLabel: seat.seatLabel,
          allocationStatus: 'CONFIRMED_MANUAL',
          physicalSortKey: `000-${roomSnap.roomNumber}-${table.displayNumber}-${String(seat.seatNumber).padStart(2, '0')}`,
          assignedAt: new Date().toISOString(),
        };

        set((prev) => ({
          allocations: [...prev.allocations, newAlloc],
          plans: prev.plans.map((p) =>
            p.id === planId ? { ...p, unallocatedStudentIds: p.unallocatedStudentIds.filter((id) => id !== student.id) } : p
          ),
          auditLogs: [
            {
              id: `saud-${Date.now()}`,
              seatingPlanId: planId,
              action: 'MANUAL_OVERRIDE',
              actor,
              timestamp: new Date().toISOString(),
              newState: `${student.rollNo} manually placed @ ${roomSnap.roomNumber} ${table.displayNumber}-${seat.seatLabel}`,
            },
            ...prev.auditLogs,
          ],
        }));
        return { ok: true };
      },

      approvePlan: (planId, actor = 'Principal Office') =>
        set((s) => ({
          plans: s.plans.map((p) => (p.id === planId ? { ...p, status: 'APPROVED', approvedBy: actor } : p)),
          auditLogs: [
            { id: `saud-${Date.now()}`, seatingPlanId: planId, action: 'PLAN_APPROVED', actor, timestamp: new Date().toISOString(), newState: 'APPROVED' },
            ...s.auditLogs,
          ],
        })),

      publishPlan: (planId, actor = 'Principal Office') => {
        const s = get();
        const plan = s.plans.find((p) => p.id === planId);
        if (!plan) return { ok: false, error: 'Seating plan not found.' };
        if (plan.unallocatedStudentIds.length > 0) {
          return {
            ok: false,
            error: `Cannot publish seating plan while ${plan.unallocatedStudentIds.length} students remain unallocated. Add rooms/tables or manually place them first.`,
          };
        }
        const nowIso = new Date().toISOString();
        // Freeze authoritative snapshot of all rooms used in the plan at publication moment!
        const snapshots = { ...plan.roomLayoutSnapshots };
        plan.selectedRoomIds.forEach((rid) => {
          if (!snapshots[rid]) {
            const rm = s.rooms.find((r) => r.id === rid);
            if (rm) snapshots[rid] = createRoomLayoutSnapshot(rm);
          }
        });

        set((prev) => ({
          plans: prev.plans.map((p) =>
            p.id === planId
              ? { ...p, status: 'PUBLISHED', publishedBy: actor, publishedAt: nowIso, roomLayoutSnapshots: snapshots }
              : p
          ),
          auditLogs: [
            {
              id: `saud-${Date.now()}`,
              seatingPlanId: planId,
              action: 'PLAN_PUBLISHED',
              actor,
              timestamp: nowIso,
              newState: 'PUBLISHED (Frozen Layout Snapshot Locked)',
            },
            ...prev.auditLogs,
          ],
        }));
        return { ok: true };
      },

      upsertPrintTemplate: (tpl) =>
        set((s) => ({
          printTemplates: s.printTemplates.some((t) => t.id === tpl.id)
            ? s.printTemplates.map((t) => (t.id === tpl.id ? tpl : t))
            : [...s.printTemplates, tpl],
        })),

      recordPrintJob: (entry) =>
        set((s) => {
          const nowIso = new Date().toISOString();
          const full: ISeatingPrintHistoryEntry = {
            ...entry,
            id: `spr-${Date.now()}`,
            printedAt: nowIso,
          };
          return {
            printHistory: [full, ...s.printHistory],
            auditLogs: [
              {
                id: `saud-${Date.now()}`,
                seatingPlanId: entry.seatingPlanId,
                action: entry.isReprint ? 'SLIP_REPRINTED' : 'SLIP_PRINTED',
                actor: entry.printedBy,
                timestamp: nowIso,
                newState: `${entry.slipsCount} slips (${entry.printOrder}) — ${entry.scope}`,
              },
              ...s.auditLogs,
            ],
          };
        }),

      updateSettings: (patch) =>
        set((s) => ({
          settings: { ...s.settings, ...patch },
        })),
    }),
    {
      name: 'businessos-seating-planner-v1',
      storage: createJSONStorage(() => createBranchScopedStorage('businessos-seating-planner-v1')),
    }
  )
);
registerBranchStore(useSeatingPlannerStore);
