// ===========================================================================
// BusinessOS – Campus & Hostel Zustand Store
// Shared state for Warden, Watchman, Parent, Student portals
// ===========================================================================

import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  ComplaintStatus,
  GatePassStatus,
  IAssignment,
  ICampusStudent,
  ICampusTeacher,
  ICampusVisitor,
  IEmergencyAlert,
  IExamResult,
  IFeeTransaction,
  IGatePass,
  IHostelAttendanceRecord,
  IHostelBuilding,
  IHostelComplaint,
  IHostelFloor,
  IHostelRoom,
  ILeaveRequest,
  IMessMenu,
  IRoomAllocation,
  IStudentMovement,
  ITimetableSlot,
  LeaveStatus,
  MovementStatus,
} from '@/types/campus';
import {
  CAMPUS_STUDENTS,
  CAMPUS_TEACHERS,
  CAMPUS_TIMETABLE,
  HOSTEL_BUILDINGS,
  HOSTEL_FLOORS,
  HOSTEL_ROOMS,
  HOSTEL_ATTENDANCE,
  INITIAL_ALERTS,
  INITIAL_ASSIGNMENTS,
  INITIAL_CAMPUS_VISITORS,
  INITIAL_COMPLAINTS,
  INITIAL_EXAM_RESULTS,
  INITIAL_FEE_TRANSACTIONS,
  INITIAL_GATE_PASSES,
  INITIAL_LEAVE_REQUESTS,
  INITIAL_MOVEMENTS,
  MESS_MENUS,
  ROOM_ALLOCATIONS,
} from '@/mocks/campus';

// ── State Shape ────────────────────────────────────────────────────────────

interface CampusState {
  // Core data
  students: ICampusStudent[];
  teachers: ICampusTeacher[];
  hostelBuildings: IHostelBuilding[];
  hostelFloors: IHostelFloor[];
  hostelRooms: IHostelRoom[];
  roomAllocations: IRoomAllocation[];
  hostelAttendance: IHostelAttendanceRecord[];
  timetable: ITimetableSlot[];
  assignments: IAssignment[];
  examResults: IExamResult[];
  feeTransactions: IFeeTransaction[];
  messMenus: IMessMenu[];

  // Gate workflow (cross-role shared state)
  leaveRequests: ILeaveRequest[];
  gatePasses: IGatePass[];
  movements: IStudentMovement[];
  visitors: ICampusVisitor[];
  complaints: IHostelComplaint[];
  alerts: IEmergencyAlert[];

  // ── Student Actions ────────────────────────────────────────────────────
  submitLeaveRequest: (req: Omit<ILeaveRequest, 'id' | 'status' | 'submittedAt' | 'parentActionAt' | 'parentRemarks' | 'wardenActionAt' | 'wardenRemarks' | 'gatePassId'>) => string;

  // ── Parent Actions ─────────────────────────────────────────────────────
  parentApproveLeave: (leaveId: string, remarks: string) => void;
  parentRejectLeave: (leaveId: string, remarks: string) => void;

  // ── Warden Actions ─────────────────────────────────────────────────────
  wardenApproveLeave: (leaveId: string, remarks: string) => void;
  wardenRejectLeave: (leaveId: string, remarks: string) => void;
  markHostelAttendance: (record: Omit<IHostelAttendanceRecord, 'id'>) => void;
  resolveComplaint: (complaintId: string, resolution: string) => void;
  assignComplaint: (complaintId: string, assignedTo: string) => void;
  raiseAlert: (alert: Omit<IEmergencyAlert, 'id' | 'raisedAt' | 'status'>) => void;
  resolveAlert: (alertId: string) => void;
  allocateRoom: (allocation: Omit<IRoomAllocation, 'id'>) => void;

  // ── Watchman Actions ───────────────────────────────────────────────────
  verifyAndConfirmExit: (gatePassId: string, watchmanName: string) => void;
  confirmReturn: (gatePassId: string, watchmanName: string) => void;
  registerVisitor: (visitor: Omit<ICampusVisitor, 'id' | 'entryTime' | 'status' | 'passNumber'>) => void;
  exitVisitor: (visitorId: string) => void;
  lookupGatePass: (qrData: string) => IGatePass | undefined;

  // ── Utility ────────────────────────────────────────────────────────────
  getStudentById: (id: string) => ICampusStudent | undefined;
  getLeaveRequestsForStudent: (studentId: string) => ILeaveRequest[];
  getLeaveRequestsForParent: (parentId: string) => ILeaveRequest[];
  getPendingWardenApprovals: () => ILeaveRequest[];
  getActiveGatePasses: () => IGatePass[];
  getStudentMovements: (studentId: string) => IStudentMovement[];
  getStudentsInHostel: (buildingId: string) => ICampusStudent[];
  submitComplaint: (complaint: Omit<IHostelComplaint, 'id' | 'submittedAt' | 'status'>) => void;
  recordFeePayment: (studentId: string, feeType: string, amountINR: number, mode: IFeeTransaction['mode'], reference: string) => void;
}

// ── Store ──────────────────────────────────────────────────────────────────

export const useCampusStore = create<CampusState>()(
  persist(
    (set, get) => ({
      students: CAMPUS_STUDENTS,
      teachers: CAMPUS_TEACHERS,
      hostelBuildings: HOSTEL_BUILDINGS,
      hostelFloors: HOSTEL_FLOORS,
      hostelRooms: HOSTEL_ROOMS,
      roomAllocations: ROOM_ALLOCATIONS,
      hostelAttendance: HOSTEL_ATTENDANCE,
      timetable: CAMPUS_TIMETABLE,
      assignments: INITIAL_ASSIGNMENTS,
      examResults: INITIAL_EXAM_RESULTS,
      feeTransactions: INITIAL_FEE_TRANSACTIONS,
      messMenus: MESS_MENUS,
      leaveRequests: INITIAL_LEAVE_REQUESTS,
      gatePasses: INITIAL_GATE_PASSES,
      movements: INITIAL_MOVEMENTS,
      visitors: INITIAL_CAMPUS_VISITORS,
      complaints: INITIAL_COMPLAINTS,
      alerts: INITIAL_ALERTS,

      // ── Student: Submit Leave Request ────────────────────────────────────
      submitLeaveRequest: (req) => {
        const id = `lr-${Date.now()}`;
        set((s) => ({
          leaveRequests: [
            { ...req, id, status: LeaveStatus.SUBMITTED, submittedAt: new Date().toISOString() },
            ...s.leaveRequests,
          ],
        }));
        return id;
      },

      // ── Parent: Approve / Reject Leave ───────────────────────────────────
      parentApproveLeave: (leaveId, remarks) =>
        set((s) => ({
          leaveRequests: s.leaveRequests.map((lr) =>
            lr.id === leaveId
              ? { ...lr, status: LeaveStatus.PARENT_APPROVED, parentActionAt: new Date().toISOString(), parentRemarks: remarks }
              : lr
          ),
        })),

      parentRejectLeave: (leaveId, remarks) =>
        set((s) => ({
          leaveRequests: s.leaveRequests.map((lr) =>
            lr.id === leaveId
              ? { ...lr, status: LeaveStatus.PARENT_REJECTED, parentActionAt: new Date().toISOString(), parentRemarks: remarks }
              : lr
          ),
        })),

      // ── Warden: Approve / Reject Leave ───────────────────────────────────
      wardenApproveLeave: (leaveId, remarks) =>
        set((s) => {
          const lr = s.leaveRequests.find((l) => l.id === leaveId);
          if (!lr) return s;
          const gpId = `gp-${Date.now()}`;
          const gatePass: IGatePass = {
            id: gpId,
            leaveRequestId: leaveId,
            studentId: lr.studentId,
            studentName: lr.studentName,
            rollNo: lr.rollNo,
            roomNumber: lr.roomNumber,
            buildingName: lr.buildingName,
            parentName: lr.parentName,
            parentPhone: lr.parentPhone,
            validFrom: `${lr.fromDate}T08:00:00`,
            validUntil: `${lr.toDate}T20:00:00`,
            destination: lr.destination,
            purpose: lr.reason,
            qrData: `BOS-GP-${lr.studentName.split(' ')[0].toUpperCase()}-${lr.rollNo.replace(/-/g, '')}-${lr.fromDate.replace(/-/g, '')}`,
            status: GatePassStatus.ACTIVE,
            approvedByWarden: 'Dr. Ramesh Chandra',
            approvedAt: new Date().toISOString(),
          };
          return {
            leaveRequests: s.leaveRequests.map((l) =>
              l.id === leaveId
                ? { ...l, status: LeaveStatus.WARDEN_APPROVED, wardenActionAt: new Date().toISOString(), wardenRemarks: remarks, gatePassId: gpId }
                : l
            ),
            gatePasses: [gatePass, ...s.gatePasses],
          };
        }),

      wardenRejectLeave: (leaveId, remarks) =>
        set((s) => ({
          leaveRequests: s.leaveRequests.map((lr) =>
            lr.id === leaveId
              ? { ...lr, status: LeaveStatus.WARDEN_REJECTED, wardenActionAt: new Date().toISOString(), wardenRemarks: remarks }
              : lr
          ),
        })),

      // ── Warden: Hostel Attendance ────────────────────────────────────────
      markHostelAttendance: (record) =>
        set((s) => ({
          hostelAttendance: [{ ...record, id: `ha-${Date.now()}` }, ...s.hostelAttendance],
        })),

      // ── Warden: Complaints ───────────────────────────────────────────────
      resolveComplaint: (complaintId, resolution) =>
        set((s) => ({
          complaints: s.complaints.map((c) =>
            c.id === complaintId
              ? { ...c, status: ComplaintStatus.RESOLVED, resolvedAt: new Date().toISOString(), resolution }
              : c
          ),
        })),

      assignComplaint: (complaintId, assignedTo) =>
        set((s) => ({
          complaints: s.complaints.map((c) =>
            c.id === complaintId ? { ...c, status: ComplaintStatus.ASSIGNED, assignedTo } : c
          ),
        })),

      // ── Warden: Alerts ───────────────────────────────────────────────────
      raiseAlert: (alert) =>
        set((s) => ({
          alerts: [
            { ...alert, id: `ea-${Date.now()}`, raisedAt: new Date().toISOString(), status: 'ACTIVE' },
            ...s.alerts,
          ],
        })),

      resolveAlert: (alertId) =>
        set((s) => ({
          alerts: s.alerts.map((a) =>
            a.id === alertId ? { ...a, status: 'RESOLVED', resolvedAt: new Date().toISOString() } : a
          ),
        })),

      // ── Warden: Room Allocation ──────────────────────────────────────────
      allocateRoom: (allocation) =>
        set((s) => ({
          roomAllocations: [{ ...allocation, id: `ra-${Date.now()}` }, ...s.roomAllocations],
          students: s.students.map((st) =>
            st.id === allocation.studentId
              ? { ...st, isHosteller: true, roomNumber: allocation.roomNumber, buildingName: allocation.buildingName, hostelRoomId: allocation.roomId }
              : st
          ),
          hostelRooms: s.hostelRooms.map((r) =>
            r.id === allocation.roomId
              ? { ...r, occupants: r.occupants + 1, occupantIds: [...r.occupantIds, allocation.studentId], occupantNames: [...r.occupantNames, allocation.studentName], status: r.occupants + 1 >= r.capacity ? 'FULL' : 'OCCUPIED' }
              : r
          ),
        })),

      // ── Watchman: Exit / Return ──────────────────────────────────────────
      verifyAndConfirmExit: (gatePassId, watchmanName) =>
        set((s) => {
          const gp = s.gatePasses.find((g) => g.id === gatePassId);
          if (!gp) return s;
          const movement: IStudentMovement = {
            id: `mv-${Date.now()}`,
            studentId: gp.studentId,
            studentName: gp.studentName,
            rollNo: gp.rollNo,
            gatePassId,
            movementType: 'EXIT',
            timestamp: new Date().toISOString(),
            verifiedBy: watchmanName,
            status: MovementStatus.OUTSIDE_CAMPUS,
          };
          return {
            gatePasses: s.gatePasses.map((g) =>
              g.id === gatePassId
                ? { ...g, status: GatePassStatus.USED, exitTime: new Date().toISOString(), exitVerifiedBy: watchmanName }
                : g
            ),
            movements: [movement, ...s.movements],
            students: s.students.map((st) =>
              st.id === gp.studentId ? { ...st, movementStatus: MovementStatus.OUTSIDE_CAMPUS } : st
            ),
          };
        }),

      confirmReturn: (gatePassId, watchmanName) =>
        set((s) => {
          const gp = s.gatePasses.find((g) => g.id === gatePassId);
          if (!gp) return s;
          const movement: IStudentMovement = {
            id: `mv-${Date.now()}-ret`,
            studentId: gp.studentId,
            studentName: gp.studentName,
            rollNo: gp.rollNo,
            gatePassId,
            movementType: 'RETURN',
            timestamp: new Date().toISOString(),
            verifiedBy: watchmanName,
            status: MovementStatus.RETURNED,
          };
          return {
            gatePasses: s.gatePasses.map((g) =>
              g.id === gatePassId ? { ...g, returnTime: new Date().toISOString(), returnVerifiedBy: watchmanName } : g
            ),
            movements: [movement, ...s.movements],
            students: s.students.map((st) =>
              st.id === gp.studentId ? { ...st, movementStatus: MovementStatus.INSIDE_CAMPUS } : st
            ),
          };
        }),

      // ── Watchman: Visitors ───────────────────────────────────────────────
      registerVisitor: (visitor) =>
        set((s) => ({
          visitors: [
            {
              ...visitor,
              id: `cv-${Date.now()}`,
              entryTime: new Date().toISOString(),
              status: 'INSIDE',
              passNumber: `VP-2026-${String(s.visitors.length + 1).padStart(3, '0')}`,
            },
            ...s.visitors,
          ],
        })),

      exitVisitor: (visitorId) =>
        set((s) => ({
          visitors: s.visitors.map((v) =>
            v.id === visitorId ? { ...v, status: 'EXITED', exitTime: new Date().toISOString() } : v
          ),
        })),

      // ── Watchman: QR Lookup ──────────────────────────────────────────────
      lookupGatePass: (qrData) => {
        return get().gatePasses.find((gp) => gp.qrData === qrData);
      },

      // ── Utility Getters ──────────────────────────────────────────────────
      getStudentById: (id) => get().students.find((s) => s.id === id),

      getLeaveRequestsForStudent: (studentId) =>
        get().leaveRequests.filter((lr) => lr.studentId === studentId),

      getLeaveRequestsForParent: (parentId) =>
        get().leaveRequests.filter((lr) => lr.parentId === parentId),

      getPendingWardenApprovals: () =>
        get().leaveRequests.filter((lr) => lr.status === LeaveStatus.PARENT_APPROVED),

      getActiveGatePasses: () =>
        get().gatePasses.filter((gp) => gp.status === GatePassStatus.ACTIVE || gp.status === GatePassStatus.USED),

      getStudentMovements: (studentId) =>
        get().movements.filter((m) => m.studentId === studentId),

      getStudentsInHostel: (buildingId) =>
        get().students.filter((s) => s.hostelBuildingId === buildingId && s.isHosteller),

      // ── Student: Submit Complaint ────────────────────────────────────────
      submitComplaint: (complaint) =>
        set((s) => ({
          complaints: [
            { ...complaint, id: `hc-${Date.now()}`, submittedAt: new Date().toISOString(), status: ComplaintStatus.OPEN },
            ...s.complaints,
          ],
        })),

      // ── Fee Payment ──────────────────────────────────────────────────────
      recordFeePayment: (studentId, feeType, amountINR, mode, reference) =>
        set((s) => {
          const student = s.students.find((st) => st.id === studentId);
          if (!student) return s;
          const newPaid = Math.min(student.totalFeesINR, student.feesPaidINR + amountINR);
          const feeTransaction: IFeeTransaction = {
            id: `ft-${Date.now()}`,
            studentId,
            studentName: student.name,
            rollNo: student.rollNo,
            feeType,
            amountINR: student.totalFeesINR,
            paidAmountINR: amountINR,
            dueDate: '2026-12-31',
            paidDate: new Date().toISOString().split('T')[0],
            mode,
            receiptNo: reference,
            status: newPaid >= student.totalFeesINR ? 'PAID' : 'PARTIAL',
            semester: `${student.year} - Current`,
          };
          return {
            feeTransactions: [feeTransaction, ...s.feeTransactions],
            students: s.students.map((st) =>
              st.id === studentId
                ? {
                    ...st,
                    feesPaidINR: newPaid,
                    feeStatus: newPaid >= st.totalFeesINR ? 'PAID' : newPaid > 0 ? 'PARTIAL' : st.feeStatus,
                  }
                : st
            ),
          };
        }),
    }),
    {
      name: 'businessos-campus-data',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
