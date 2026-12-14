import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createBranchScopedStorage, registerBranchStore } from '@/lib/branch-storage';
import { formatIstDateTime } from '@/lib/ist-time';
import {
  type AcademicYearOption,
  type BlacklistedVisitor,
  type CampusDropdownCategory,
  DEFAULT_WARDEN_FILTERS,
  DEFAULT_WARDEN_ROLE_PERMISSIONS,
  type EmergencyDrill,
  hasWardenPermission,
  type HostelAnnouncement,
  type HostelAsset,
  type HostelIncident,
  type HostelInspection,
  type HostelStaffMember,
  type IncidentStatus,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_ASSETS,
  INITIAL_AUDIT_LOGS,
  INITIAL_BLACKLISTED_VISITORS,
  INITIAL_CHECKLIST_TEMPLATES,
  INITIAL_DRILLS,
  INITIAL_INCIDENTS,
  INITIAL_INSPECTIONS,
  INITIAL_MESS_OPS,
  INITIAL_STAFF_ROSTER,
  INITIAL_WARDEN_DROPDOWNS,
  INITIAL_WELFARE_CASES,
  type InspectionChecklistTemplate,
  type MessFeedbackItem,
  type MessOpsState,
  type RollCallStudentStatus,
  type WardenAuditLog,
  type WardenDashboardFilters,
  type WardenDropdownRegistry,
  type WardenPermission,
  type WardenRole,
  type WebRollCallEntry,
  type WelfareCase,
} from './warden-ops-types';

export * from './warden-ops-types';

export type StreamType = 'SCIENCE' | 'COMMERCE' | 'ARTS';
export type MovementStatus = 'INSIDE_CAMPUS' | 'OUTSIDE_CAMPUS' | 'ON_LEAVE' | 'RETURNED';
export type LeaveStatus =
  | 'SUBMITTED'
  | 'PARENT_APPROVED'
  | 'PARENT_REJECTED'
  | 'WARDEN_APPROVED'
  | 'WARDEN_REJECTED'
  | 'INFO_REQUESTED'
  | 'FORWARDED_TO_CHIEF'
  | 'ESCALATED';
export type GatePassStatus = 'ACTIVE' | 'USED' | 'EXPIRED' | 'REVOKED';
export type HostelSession = 'MORNING' | 'AFTERNOON' | 'EVENING' | 'NIGHT' | 'EMERGENCY';
export type ComplaintStatus =
  | 'OPEN'
  | 'NEW'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'WAITING_FOR_PARTS'
  | 'WAITING_FOR_APPROVAL'
  | 'COMPLETED'
  | 'VERIFIED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'RESOLVED';

export interface WebCampusStudent {
  id: string;
  rollNo: string;
  admissionNo: string;
  name: string;
  email?: string;
  stream: StreamType | string;
  year: string;
  classId?: string;
  className?: string;
  section?: string;
  batch: string;
  parentId: string;
  parentName: string;
  parentPhone: string;
  isHosteller: boolean;
  buildingId?: string;
  buildingName?: string;
  roomNumber?: string;
  movementStatus: MovementStatus;
  attendancePct: number;
  cgpa: number;
  feesPaidINR: number;
  totalFeesINR: number;
}

export interface WebHostelBuilding {
  id: string;
  name: string;
  code: string;
  type: string;
  totalFloors: number;
  totalRooms: number;
  occupancy: number;
  capacity: number;
  wardenName: string;
  contactPhone: string;
  facilities: string[];
}

export interface WebLeaveRequest {
  id: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  roomNumber: string;
  buildingName: string;
  parentName: string;
  parentPhone: string;
  leaveType: string;
  reason: string;
  fromDate: string;
  toDate: string;
  destination: string;
  status: LeaveStatus;
  submittedAt: string;
  parentRemarks?: string;
  wardenRemarks?: string;
  gatePassId?: string;
  pickupPersonName?: string;
  pickupRelation?: string;
  pickupPhone?: string;
  infoRequestNote?: string;
  escalatedTo?: string;
  escalatedReason?: string;
  extendedToDate?: string;
}

export interface GatePassAuditEntry {
  timestamp: string;
  gate: string;
  verifiedBy: string;
  action:
    | 'ISSUED'
    | 'EXIT_VERIFIED'
    | 'RETURN_VERIFIED'
    | 'REPLAY_BLOCKED'
    | 'REVOKED_BLOCKED'
    | 'EXPIRED_BLOCKED'
    | 'REVOKED'
    | 'EXTENDED';
  note: string;
}

export interface WebGatePass {
  id: string;
  leaveRequestId: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  roomNumber: string;
  buildingName: string;
  parentName: string;
  parentPhone: string;
  validFrom: string;
  validUntil: string;
  destination: string;
  purpose: string;
  qrData: string;
  status: GatePassStatus;
  approvedByWarden: string;
  exitTime?: string;
  returnTime?: string;
  exitVerifiedBy?: string;
  returnVerifiedBy?: string;
  singleUse?: boolean;
  revoked?: boolean;
  revokedReason?: string;
  revokedBy?: string;
  revokedAt?: string;
  scanCount?: number;
  isOverdue?: boolean;
  extendedUntil?: string;
  verificationAudit?: GatePassAuditEntry[];
}

export interface WebMovement {
  id: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  gatePassId?: string;
  movementType: 'EXIT' | 'RETURN' | 'MANUAL_CORRECTION';
  timestamp: string;
  verifiedBy: string;
  status: MovementStatus;
  reason?: string;
  authorizedByRole?: string;
  buildingName?: string;
  roomNumber?: string;
}

export interface PermanentGateQrConfig {
  tenantKey: string;
  campusName: string;
  gateCode: string;
  gateName: string;
  createdBy: string;
  createdAtIst: string;
  scanCount: number;
  isLocked: boolean;
}

export interface WebVisitor {
  id: string;
  name: string;
  address?: string;
  phone: string;
  idType: 'AADHAAR' | 'PAN' | 'DRIVING_LICENSE' | 'SELF_QR';
  idNumber: string;
  purpose: string;
  personToMeet: string;
  department: string;
  vehicleNumber?: string;
  entryTime: string;
  entryTimestamp?: number;
  exitTime?: string;
  exitTimestamp?: number;
  durationMinutes?: number;
  status: 'INSIDE' | 'EXITED';
  passNumber: string;
  passQrToken?: string;
  gateCode?: string;
  verifiedExitBy?: string;
  appointmentType?: 'WALK_IN' | 'PRE_APPROVED';
  validUntilTime?: string;
  relationship?: string;
  buildingName?: string;
  blacklistChecked?: boolean;
}

export interface WebComplaint {
  id: string;
  studentName: string;
  roomNumber: string;
  buildingName: string;
  category: string;
  title: string;
  description: string;
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  status: ComplaintStatus;
  assignedTo?: string;
  resolution?: string;
  submittedAt: string;
  buildingId?: string;
  expenseINR?: number;
  partsUsed?: string;
  vendorName?: string;
  deadline?: string;
  verifiedBy?: string;
  sourceInspectionId?: string;
  reopenedCount?: number;
}

export interface WebSecurityAlert {
  id: string;
  type: string;
  title: string;
  description: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  raisedAt: string;
  raisedBy: string;
  status: 'ACTIVE' | 'RESOLVED';
}

export interface WebRollCallLog {
  id: string;
  date: string;
  session: HostelSession;
  buildingId: string;
  buildingName: string;
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  onLeaveCount: number;
  markedAt: string;
  lateArrivalCount?: number;
  medicalLeaveCount?: number;
  outsideCampusCount?: number;
  notVerifiedCount?: number;
  wardenVerifiedBy?: string;
  verifiedAt?: string;
  entries?: WebRollCallEntry[];
}

export interface WebMessDay {
  day: string;
  meals: { type: string; timing: string; items: string[]; expectedCount: number; specialNote?: string }[];
}

export function formatINR(amount: number): string {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `₹${amount.toLocaleString('en-IN')}`;
  }
}

const FIRST_M = ['Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Krishna', 'Ishaan', 'Rohan', 'Pranav', 'Kabir', 'Dhruv'];
const FIRST_F = ['Saanvi', 'Aanya', 'Diya', 'Ananya', 'Myra', 'Riya', 'Priya', 'Isha', 'Meera', 'Kavya', 'Nidhi', 'Sneha'];
const LAST = ['Sharma', 'Patel', 'Verma', 'Singh', 'Kumar', 'Gupta', 'Joshi', 'Reddy', 'Nair', 'Mehta', 'Kulkarni', 'Das'];

function generateWebStudents(): WebCampusStudent[] {
  const streams: StreamType[] = ['SCIENCE', 'COMMERCE', 'ARTS'];
  const years = ['1st Year', '2nd Year', '3rd Year'];
  const buildings = [
    { id: 'hb-1', name: 'Vivekananda Hostel' },
    { id: 'hb-2', name: 'Tagore Hostel' },
    { id: 'hb-3', name: 'Kalam Hostel' },
    { id: 'hb-4', name: 'Sarojini Hostel' },
  ];
  return Array.from({ length: 500 }, (_, i) => {
    const isMale = i % 2 === 0;
    const f = isMale ? FIRST_M[i % FIRST_M.length] : FIRST_F[i % FIRST_F.length];
    const l = LAST[i % LAST.length];
    const stream = streams[i % 3];
    const year = years[Math.floor(i / 167) % 3];
    const isHosteller = i < 400;
    const b = buildings[i % 4];
    const totalFeesINR = stream === 'SCIENCE' ? 185000 : stream === 'COMMERCE' ? 145000 : 125000;
    const feesPaidINR = Math.round(totalFeesINR * [1, 0.75, 0.5, 0.25][i % 4]);
    return {
      id: `cstu-${i + 1}`,
      rollNo: `${stream.slice(0, 3)}-24-${String(i + 1).padStart(3, '0')}`,
      admissionNo: `BOS-2024-${String(i + 1).padStart(4, '0')}`,
      name: `${f} ${l}`,
      stream,
      year,
      batch: `${year} ${stream} - ${['A', 'B', 'C'][i % 3]}`,
      parentId: `cpar-${i + 1}`,
      parentName: `${FIRST_M[(i + 4) % FIRST_M.length]} ${l}`,
      parentPhone: `+91 ${8000000000 + i}`,
      isHosteller,
      buildingId: isHosteller ? b.id : undefined,
      buildingName: isHosteller ? b.name : undefined,
      roomNumber: isHosteller ? `${(Math.floor(i / 4) % 5) + 1}${String((i % 20) + 1).padStart(2, '0')}` : undefined,
      movementStatus: i === 1 ? 'OUTSIDE_CAMPUS' : 'INSIDE_CAMPUS',
      attendancePct: 76 + (i % 24),
      cgpa: Number((6.2 + (i % 35) / 10).toFixed(2)),
      feesPaidINR,
      totalFeesINR,
    };
  });
}

const INITIAL_BUILDINGS: WebHostelBuilding[] = [
  { id: 'hb-1', name: 'Vivekananda Hostel', code: 'VH', type: 'BOYS', totalFloors: 5, totalRooms: 100, occupancy: 184, capacity: 200, wardenName: 'Dr. Ramesh Chandra', contactPhone: '+91 9876543210', facilities: ['Wi-Fi', 'Gym', 'Laundry', 'RO Water', 'Solar'] },
  { id: 'hb-2', name: 'Tagore Hostel', code: 'TH', type: 'BOYS', totalFloors: 4, totalRooms: 80, occupancy: 148, capacity: 160, wardenName: 'Dr. Ramesh Chandra', contactPhone: '+91 9876543211', facilities: ['Wi-Fi', 'Reading Room', 'Laundry', 'RO Water'] },
  { id: 'hb-3', name: 'Kalam Hostel', code: 'KH', type: 'BOYS', totalFloors: 4, totalRooms: 60, occupancy: 110, capacity: 120, wardenName: 'Dr. Ramesh Chandra', contactPhone: '+91 9876543212', facilities: ['Wi-Fi', 'Indoor Games', 'RO Water'] },
  { id: 'hb-4', name: 'Sarojini Hostel', code: 'SH', type: 'GIRLS', totalFloors: 5, totalRooms: 100, occupancy: 188, capacity: 200, wardenName: 'Dr. Sunita Devi', contactPhone: '+91 9876543213', facilities: ['Wi-Fi', 'Gym', 'CCTV', 'Laundry', 'RO Water'] },
];

const INITIAL_LEAVES: WebLeaveRequest[] = [
  { id: 'lr-1', studentId: 'cstu-1', studentName: 'Aarav Sharma', rollNo: 'SCI-24-001', roomNumber: '101', buildingName: 'Vivekananda Hostel', parentName: 'Prakash Sharma', parentPhone: '+91 8000000001', leaveType: 'HOME_VISIT', reason: "Sister's wedding ceremony in Pune", fromDate: '2026-11-28', toDate: '2026-12-01', destination: 'Pune, Maharashtra', status: 'SUBMITTED', submittedAt: '2026-11-26 10:30' },
  { id: 'lr-2', studentId: 'cstu-3', studentName: 'Vivaan Verma', rollNo: 'ART-24-003', roomNumber: '102', buildingName: 'Kalam Hostel', parentName: 'Ravi Verma', parentPhone: '+91 8000000003', leaveType: 'MEDICAL', reason: 'Dental surgery at city hospital', fromDate: '2026-11-27', toDate: '2026-11-28', destination: 'Bengaluru, Karnataka', status: 'PARENT_APPROVED', submittedAt: '2026-11-25 14:00', parentRemarks: 'Appointment confirmed. Please approve.' },
  { id: 'lr-3', studentId: 'cstu-5', studentName: 'Aditya Kumar', rollNo: 'COM-24-005', roomNumber: '201', buildingName: 'Vivekananda Hostel', parentName: 'Harpreet Kumar', parentPhone: '+91 8000000005', leaveType: 'FESTIVAL', reason: 'Family celebration at home', fromDate: '2026-11-30', toDate: '2026-12-03', destination: 'Chandigarh, Punjab', status: 'WARDEN_APPROVED', submittedAt: '2026-11-24 09:00', parentRemarks: 'Approved.', wardenRemarks: 'QR Pass issued.', gatePassId: 'gp-1' },
];

const INITIAL_PASSES: WebGatePass[] = [
  {
    id: 'gp-1',
    leaveRequestId: 'lr-3',
    studentId: 'cstu-5',
    studentName: 'Aditya Kumar',
    rollNo: 'COM-24-005',
    roomNumber: '201',
    buildingName: 'Vivekananda Hostel',
    parentName: 'Harpreet Kumar',
    parentPhone: '+91 8000000005',
    validFrom: '2026-11-30',
    validUntil: '2026-12-03',
    destination: 'Chandigarh, Punjab',
    purpose: 'Family celebration at home',
    qrData: 'BOS-GP-ADITYA-COM24005',
    status: 'ACTIVE',
    approvedByWarden: 'Dr. Ramesh Chandra',
    singleUse: true,
    revoked: false,
    scanCount: 0,
    isOverdue: false,
    verificationAudit: [
      { timestamp: '2026-11-24 10:15', gate: 'Warden Desk', verifiedBy: 'Dr. Ramesh Chandra', action: 'ISSUED', note: 'Single-use QR gate pass approved after parent confirmation.' },
    ],
  },
  {
    id: 'gp-2',
    leaveRequestId: 'lr-5',
    studentId: 'cstu-2',
    studentName: 'Saanvi Patel',
    rollNo: 'COM-24-002',
    roomNumber: '101',
    buildingName: 'Sarojini Hostel',
    parentName: 'Meena Patel',
    parentPhone: '+91 8000000002',
    validFrom: '2026-11-26',
    validUntil: '2026-11-28',
    destination: 'Ahmedabad, Gujarat',
    purpose: 'Family medical emergency',
    qrData: 'BOS-GP-SAANVI-COM24002',
    status: 'USED',
    approvedByWarden: 'Dr. Ramesh Chandra',
    exitTime: '2026-11-26 08:15',
    exitVerifiedBy: 'Raju Singh (Watchman)',
    singleUse: true,
    revoked: false,
    scanCount: 1,
    isOverdue: true,
    verificationAudit: [
      { timestamp: '2026-11-25 18:00', gate: 'Warden Desk', verifiedBy: 'Dr. Ramesh Chandra', action: 'ISSUED', note: 'Medical emergency pass issued.' },
      { timestamp: '2026-11-26 08:15', gate: 'Main Gate #1', verifiedBy: 'Raju Singh (Watchman)', action: 'EXIT_VERIFIED', note: 'QR verified & single-use exit stamped.' },
    ],
  },
];

const INITIAL_VISITORS: WebVisitor[] = [
  { id: 'cv-1', name: 'Rajendra Prasad', phone: '+91 9812345678', idType: 'AADHAAR', idNumber: '1234-5678-9012', purpose: 'Parent meeting with Warden', personToMeet: 'Dr. Ramesh Chandra', department: 'Hostel Administration', entryTime: '09:00 AM', status: 'INSIDE', passNumber: 'VP-2026-001', appointmentType: 'PRE_APPROVED', validUntilTime: '05:00 PM', relationship: 'Father', buildingName: 'Vivekananda Hostel', blacklistChecked: true },
  { id: 'cv-2', name: 'Meera Enterprises', phone: '+91 9876123456', idType: 'PAN', idNumber: 'ABCDE1234F', purpose: 'Mess supplies delivery', personToMeet: 'Mr. Santosh (Mess)', department: 'Mess & Catering', vehicleNumber: 'MH-12-AB-1234', entryTime: '07:30 AM', exitTime: '08:45 AM', status: 'EXITED', passNumber: 'VP-2026-002', appointmentType: 'WALK_IN', validUntilTime: '10:00 AM', relationship: 'Vendor', buildingName: 'Central Mess', blacklistChecked: true },
];

const INITIAL_MESS: WebMessDay[] = [
  {
    day: 'Monday',
    meals: [
      { type: 'Breakfast', timing: '7:30 AM - 9:00 AM', items: ['Idli', 'Sambar', 'Coconut Chutney', 'Boiled Eggs', 'Tea/Coffee'], expectedCount: 380 },
      { type: 'Lunch', timing: '12:30 PM - 2:00 PM', items: ['Steamed Rice', 'Dal Tadka', 'Paneer Butter Masala', 'Roti', 'Curd', 'Salad'], expectedCount: 400 },
      { type: 'Snacks', timing: '4:30 PM - 5:30 PM', items: ['Samosa', 'Masala Chai', 'Biscuits'], expectedCount: 350 },
      { type: 'Dinner', timing: '7:30 PM - 9:00 PM', items: ['Rice', 'Rajma Masala', 'Chapati', 'Aloo Gobi', 'Gulab Jamun'], expectedCount: 390 },
    ],
  },
  {
    day: 'Wednesday',
    meals: [
      { type: 'Breakfast', timing: '7:30 AM - 9:00 AM', items: ['Aloo Paratha', 'Curd', 'Pickle', 'Tea/Coffee'], expectedCount: 380 },
      { type: 'Lunch', timing: '12:30 PM - 2:00 PM', items: ['Veg/Chicken Biryani', 'Raita', 'Mirchi Ka Salan', 'Papad'], expectedCount: 400, specialNote: 'Wednesday Special' },
      { type: 'Snacks', timing: '4:30 PM - 5:30 PM', items: ['Vada Pav', 'Chai'], expectedCount: 350 },
      { type: 'Dinner', timing: '7:30 PM - 9:00 PM', items: ['Rice', 'Palak Paneer', 'Roti', 'Ice Cream'], expectedCount: 390 },
    ],
  },
  {
    day: 'Sunday',
    meals: [
      { type: 'Breakfast', timing: '8:00 AM - 10:00 AM', items: ['Puri Bhaji', 'Suji Halwa', 'Banana', 'Juice'], expectedCount: 350, specialNote: 'Sunday Brunch' },
      { type: 'Lunch', timing: '12:30 PM - 2:30 PM', items: ['Special Biryani', 'Raita', 'Paneer Tikka', 'Gulab Jamun'], expectedCount: 400, specialNote: 'Sunday Feast' },
      { type: 'Snacks', timing: '5:00 PM - 6:00 PM', items: ['Pasta', 'Buttermilk'], expectedCount: 340 },
      { type: 'Dinner', timing: '7:30 PM - 9:00 PM', items: ['Fried Rice', 'Dal Tadka', 'Roti', 'Custard'], expectedCount: 370 },
    ],
  },
];

const INITIAL_COMPLAINTS: WebComplaint[] = [
  { id: 'hc-1', studentName: 'Aarav Sharma', roomNumber: '101', buildingName: 'Vivekananda Hostel', buildingId: 'hb-1', category: 'PLUMBING', title: 'Leaking tap & loose door bolt in washroom', description: 'Hot water tap continuously dripping; bolt inspection flagged.', priority: 'HIGH', status: 'ASSIGNED', assignedTo: 'Mr. Raju (Plumber)', expenseINR: 650, partsUsed: 'Brass Spindle Valve + SS Bolt', deadline: '2026-11-29', sourceInspectionId: 'ins-1', submittedAt: '2026-11-25 10:00' },
  { id: 'hc-2', studentName: 'Nidhi Kapoor', roomNumber: '103', buildingName: 'Sarojini Hostel', buildingId: 'hb-4', category: 'ELECTRICAL', title: 'Corridor emergency light not working', description: '1st floor corridor lights out for 2 days.', priority: 'CRITICAL', status: 'OPEN', expenseINR: 1200, partsUsed: 'LED 20W Emergency Batten', deadline: '2026-11-28', sourceInspectionId: 'ins-2', submittedAt: '2026-11-26 06:00' },
  { id: 'hc-3', studentName: 'Rohan Joshi', roomNumber: '202', buildingName: 'Tagore Hostel', buildingId: 'hb-2', category: 'ELECTRICAL', title: 'Ceiling fan regulator sparking', description: 'Regulator smells slightly warm on speed 4.', priority: 'HIGH', status: 'WAITING_FOR_PARTS', assignedTo: 'Vikram (Electrician)', expenseINR: 480, partsUsed: '5-Step Modular Dimmer', deadline: '2026-11-29', submittedAt: '2026-11-27 16:30' },
];

const INITIAL_ALERTS: WebSecurityAlert[] = [
  { id: 'ea-1', type: 'VISITOR_OVERSTAY', title: 'Visitor overstay detected', description: 'Rajendra Prasad (VP-2026-001) has been inside campus for over 3 hours.', severity: 'MEDIUM', raisedAt: '2026-11-26 12:00', raisedBy: 'System (Auto)', status: 'ACTIVE' },
  { id: 'ea-2', type: 'OVERDUE_RETURN', title: 'Overdue return alert — Saanvi Patel', description: 'COM-24-002 (Sarojini Hostel Rm 101) exited via gp-2 at 08:15 and has not recorded return scan.', severity: 'HIGH', raisedAt: '2026-11-28 19:30', raisedBy: 'Gate Sync Monitor', status: 'ACTIVE' },
];

interface ActionResult {
  ok: boolean;
  reason?: string;
  visitor?: WebVisitor;
}

interface WebCampusState {
  students: WebCampusStudent[];
  buildings: WebHostelBuilding[];
  leaveRequests: WebLeaveRequest[];
  gatePasses: WebGatePass[];
  movements: WebMovement[];
  visitors: WebVisitor[];
  permanentGateQr: PermanentGateQrConfig | null;
  messMenus: WebMessDay[];
  complaints: WebComplaint[];
  alerts: WebSecurityAlert[];
  rollCallLogs: WebRollCallLog[];

  // Upgraded Warden Operations Command Center state
  wardenFilters: WardenDashboardFilters;
  dropdownOptions: WardenDropdownRegistry;
  activeWardenRole: WardenRole;
  activeWardenActor: string;
  wardenRolePermissions: Record<string, WardenPermission[]>;
  deviceSyncStatus: 'ONLINE' | 'DEGRADED';
  lastSyncedAt: string;
  roomCapacities: Record<string, number>;
  checklistTemplates: InspectionChecklistTemplate[];
  inspections: HostelInspection[];
  welfareCases: WelfareCase[];
  incidents: HostelIncident[];
  blacklistedVisitors: BlacklistedVisitor[];
  staffRoster: HostelStaffMember[];
  messOps: MessOpsState;
  assets: HostelAsset[];
  announcements: HostelAnnouncement[];
  drills: EmergencyDrill[];
  wardenAuditLogs: WardenAuditLog[];

  submitLeaveRequest: (input: Omit<WebLeaveRequest, 'id' | 'status' | 'submittedAt'>) => void;
  addStudent: (
    input: Omit<
      WebCampusStudent,
      'id' | 'movementStatus' | 'attendancePct' | 'cgpa' | 'feesPaidINR' | 'totalFeesINR'
    > &
      Partial<
        Pick<
          WebCampusStudent,
          'id' | 'movementStatus' | 'attendancePct' | 'cgpa' | 'feesPaidINR' | 'totalFeesINR'
        >
      >,
  ) => WebCampusStudent;
  parentApproveLeave: (leaveId: string, remarks?: string) => void;
  parentRejectLeave: (leaveId: string, remarks?: string) => void;
  wardenApproveLeave: (leaveId: string, remarks?: string) => void;
  wardenRejectLeave: (leaveId: string, remarks?: string) => void;
  requestLeaveInfo: (leaveId: string, note: string, actor?: string) => void;
  forwardToChiefWarden: (leaveId: string, note: string, actor?: string) => void;
  escalateLeave: (leaveId: string, reason: string, actor?: string) => void;
  extendGatePassReturn: (gatePassId: string, newValidUntil: string, reason: string, actor?: string) => void;
  revokeGatePass: (gatePassId: string, reason: string, actor?: string) => ActionResult;
  confirmGateExit: (gatePassId: string, watchmanName?: string) => ActionResult;
  confirmGateReturn: (gatePassId: string, watchmanName?: string) => ActionResult;
  manualCorrectMovement: (
    studentId: string,
    targetStatus: MovementStatus,
    reason: string,
    actorName: string,
    actorRole?: WardenRole,
  ) => ActionResult;
  initPermanentGateQr: (params: {
    tenantKey?: string;
    campusName?: string;
    gateName?: string;
    createdBy?: string;
  }) => PermanentGateQrConfig;
  setPermanentGateQr: (cfg: PermanentGateQrConfig) => void;
  mergeBackendVisitors: (remoteVisitors: WebVisitor[]) => void;
  registerVisitor: (
    v: Omit<WebVisitor, 'id' | 'entryTime' | 'status' | 'passNumber' | 'idType' | 'idNumber'> & {
      idType?: WebVisitor['idType'];
      idNumber?: string;
      passNumber?: string;
      passQrToken?: string;
      entryTime?: string;
      entryTimestamp?: number;
    }
  ) => ActionResult;
  exitVisitor: (visitorId: string, verifiedBy?: string) => void;
  exitVisitorByLookup: (lookup: string, verifiedBy?: string) => ActionResult;
  allocateBed: (studentId: string, buildingId: string, roomNumber: string) => ActionResult;
  transferStudentRoom: (studentId: string, targetBuildingId: string, targetRoomNumber: string, reason?: string) => ActionResult;
  saveRollCall: (log: Omit<WebRollCallLog, 'id'>) => void;
  verifyRollCallLog: (logId: string, wardenName: string) => void;
  submitComplaint: (c: Omit<WebComplaint, 'id' | 'status' | 'submittedAt'>) => void;
  assignComplaint: (id: string, assignee: string) => void;
  resolveComplaint: (id: string, resolution: string) => void;
  updateMaintenanceTicket: (
    id: string,
    patch: Partial<Pick<WebComplaint, 'status' | 'assignedTo' | 'expenseINR' | 'partsUsed' | 'vendorName' | 'deadline' | 'resolution' | 'verifiedBy'>> & { reopen?: boolean },
    actor?: string,
  ) => void;
  raiseAlert: (title: string, description: string, severity: 'CRITICAL' | 'HIGH' | 'MEDIUM') => void;
  resolveAlert: (id: string) => void;

  // New Warden Command Center Actions
  setWardenFilters: (patch: Partial<WardenDashboardFilters>) => void;
  resetWardenFilters: () => void;
  setActiveWardenRole: (role: WardenRole, actorName?: string) => void;
  toggleWardenRolePermission: (role: WardenRole, permission: WardenPermission) => ActionResult;
  syncDevices: () => void;
  addDropdownOption: (
    category: CampusDropdownCategory,
    input: { value: string; label: string },
    actorName?: string,
  ) => { ok: boolean; error?: string };
  removeDropdownOption: (category: CampusDropdownCategory, optionId: string, actorName?: string) => void;
  addHostelBuilding: (
    input: {
      name: string;
      code: string;
      type: string;
      totalFloors: number;
      totalRooms: number;
      capacity: number;
      wardenName: string;
      contactPhone: string;
      facilities?: string[];
    },
    actorName?: string,
  ) => { ok: boolean; id?: string; error?: string };

  addChecklistTemplate: (tpl: Omit<InspectionChecklistTemplate, 'id'>) => void;
  createInspection: (
    input: Pick<HostelInspection, 'title' | 'type' | 'buildingId' | 'floor' | 'roomNumber' | 'assignedTo' | 'scheduledDate'> & {
      templateId?: string;
    },
  ) => void;
  completeInspection: (
    inspectionId: string,
    items: HostelInspection['items'],
    actorName?: string,
  ) => { spawnedComplaintIds: string[]; scorePct: number };
  verifyCloseInspection: (inspectionId: string, verifierName: string) => void;

  addWelfareCase: (
    input: Omit<WelfareCase, 'id' | 'createdAt' | 'lastFollowUp'>,
  ) => ActionResult;
  updateWelfareCase: (
    caseId: string,
    patch: Partial<Pick<WelfareCase, 'status' | 'riskLevel' | 'parentNotified' | 'confidentialNotes' | 'actionPlan' | 'assignedCounsellor'>>,
  ) => ActionResult;

  reportIncident: (
    input: Omit<HostelIncident, 'id' | 'reportedAt' | 'status' | 'escalatedToChiefWarden' | 'auditTrail'>,
  ) => void;
  advanceIncident: (incidentId: string, nextStatus: IncidentStatus, note: string, actorName?: string) => void;
  escalateIncident: (incidentId: string, reason: string, actorName?: string) => void;

  addBlacklistedVisitor: (v: Omit<BlacklistedVisitor, 'id' | 'addedAt'>) => void;
  removeBlacklistedVisitor: (id: string) => void;

  addStaffMember: (s: Omit<HostelStaffMember, 'id'>) => void;
  updateDutyShift: (staffId: string, shift: string, attendanceStatus: HostelStaffMember['attendanceStatus']) => void;
  saveHandoverNote: (staffId: string, note: string) => void;

  addMessFeedback: (item: Omit<MessFeedbackItem, 'id' | 'submittedAt'>) => void;
  updateMessMetrics: (patch: Partial<Pick<MessOpsState, 'hygieneScorePct' | 'kitchenInspectionStatus' | 'wastageKgToday'>>) => void;

  registerAsset: (asset: Omit<HostelAsset, 'id'>) => void;
  updateAssetCondition: (assetId: string, condition: HostelAsset['condition']) => void;

  postAnnouncement: (a: Omit<HostelAnnouncement, 'id' | 'sentAt' | 'readCount'>) => void;

  startEvacuationDrill: (input: {
    type: EmergencyDrill['type'];
    buildingId: string;
    assemblyPoint: string;
  }) => void;
  toggleDrillChecklistItem: (drillId: string, itemId: string) => void;
  completeEvacuationDrill: (drillId: string, accountedCount: number, durationMinutes: number) => void;
}

const initialStudents = generateWebStudents();

function buildInitialRoomCapacities(students: WebCampusStudent[]): Record<string, number> {
  const counts: Record<string, number> = {};
  students.forEach((st) => {
    if (st.isHosteller && st.buildingId && st.roomNumber) {
      const k = `${st.buildingId}:${st.roomNumber}`;
      counts[k] = (counts[k] || 0) + 1;
    }
  });
  const caps: Record<string, number> = {};
  Object.entries(counts).forEach(([k, cnt]) => {
    caps[k] = Math.max(4, cnt);
  });
  // Ensure sample full & partial rooms are deterministic
  return caps;
}

function nowStamp(): string {
  return new Date().toISOString().slice(0, 16).replace('T', ' ');
}

function makeAudit(
  actor: string,
  actorRole: WardenRole,
  module: string,
  action: string,
  targetId: string,
  details: string,
): WardenAuditLog {
  return {
    id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: nowStamp(),
    actor,
    actorRole,
    module,
    action,
    targetId,
    details,
  };
}

export const useWebCampusStore = create<WebCampusState>()(
  persist(
    (set, get) => ({
      students: initialStudents,
      buildings: INITIAL_BUILDINGS,
      leaveRequests: INITIAL_LEAVES,
      gatePasses: INITIAL_PASSES,
      movements: [
        { id: 'mv-1', studentId: 'cstu-2', studentName: 'Saanvi Patel', rollNo: 'COM-24-002', gatePassId: 'gp-2', movementType: 'EXIT', timestamp: '2026-11-26 08:15', verifiedBy: 'Raju Singh (Watchman)', status: 'OUTSIDE_CAMPUS', buildingName: 'Sarojini Hostel', roomNumber: '101' },
      ],
      visitors: INITIAL_VISITORS,
      permanentGateQr: null,
      messMenus: INITIAL_MESS,
      complaints: INITIAL_COMPLAINTS,
      alerts: INITIAL_ALERTS,
      rollCallLogs: [
        {
          id: 'rc-1',
          date: '2026-11-27',
          session: 'NIGHT',
          buildingId: 'hb-1',
          buildingName: 'Vivekananda Hostel',
          totalStudents: 100,
          presentCount: 95,
          absentCount: 2,
          onLeaveCount: 2,
          lateArrivalCount: 1,
          medicalLeaveCount: 0,
          outsideCampusCount: 0,
          notVerifiedCount: 0,
          markedAt: '09:30 PM',
          wardenVerifiedBy: 'Dr. Ramesh Chandra',
          verifiedAt: '2026-11-27 21:45',
          entries: [
            { studentId: 'cstu-9', studentName: 'Arjun Gupta', rollNo: 'SCI-24-009', roomNumber: '205', status: 'ABSENT', note: 'Repeated absence day 2' },
            { studentId: 'cstu-13', studentName: 'Rohan Sharma', rollNo: 'SCI-24-013', roomNumber: '401', status: 'ABSENT', note: 'Parent informed for lab extension' },
          ],
        },
        {
          id: 'rc-2',
          date: '2026-11-28',
          session: 'MORNING',
          buildingId: 'hb-1',
          buildingName: 'Vivekananda Hostel',
          totalStudents: 100,
          presentCount: 94,
          absentCount: 3,
          onLeaveCount: 1,
          lateArrivalCount: 1,
          medicalLeaveCount: 1,
          outsideCampusCount: 0,
          notVerifiedCount: 0,
          markedAt: '07:15 AM',
          entries: [
            { studentId: 'cstu-9', studentName: 'Arjun Gupta', rollNo: 'SCI-24-009', roomNumber: '205', status: 'ABSENT', note: 'Missed morning roll call' },
            { studentId: 'cstu-17', studentName: 'Pranav Joshi', rollNo: 'COM-24-017', roomNumber: '502', status: 'LATE_ARRIVAL', note: 'Arrived 07:22 AM' },
          ],
        },
      ],

      wardenFilters: DEFAULT_WARDEN_FILTERS,
      dropdownOptions: INITIAL_WARDEN_DROPDOWNS,
      activeWardenRole: 'CHIEF_WARDEN',
      activeWardenActor: 'Dr. Ramesh Chandra',
      wardenRolePermissions: DEFAULT_WARDEN_ROLE_PERMISSIONS,
      deviceSyncStatus: 'ONLINE',
      lastSyncedAt: '2026-11-28 21:50',
      roomCapacities: buildInitialRoomCapacities(initialStudents),
      checklistTemplates: INITIAL_CHECKLIST_TEMPLATES,
      inspections: INITIAL_INSPECTIONS,
      welfareCases: INITIAL_WELFARE_CASES,
      incidents: INITIAL_INCIDENTS,
      blacklistedVisitors: INITIAL_BLACKLISTED_VISITORS,
      staffRoster: INITIAL_STAFF_ROSTER,
      messOps: INITIAL_MESS_OPS,
      assets: INITIAL_ASSETS,
      announcements: INITIAL_ANNOUNCEMENTS,
      drills: INITIAL_DRILLS,
      wardenAuditLogs: INITIAL_AUDIT_LOGS,

      submitLeaveRequest: (input) =>
        set((s) => ({
          leaveRequests: [
            { ...input, id: `lr-${Date.now()}`, status: 'SUBMITTED', submittedAt: nowStamp() },
            ...s.leaveRequests,
          ],
          wardenAuditLogs: [
            makeAudit(input.studentName, s.activeWardenRole, 'OUTING_PASS', 'SUBMITTED_LEAVE', input.studentId, `${input.leaveType} leave to ${input.destination}`),
            ...s.wardenAuditLogs,
          ],
        })),

      parentApproveLeave: (leaveId, remarks = 'Approved by Parent.') =>
        set((s) => ({
          leaveRequests: s.leaveRequests.map((l) => (l.id === leaveId ? { ...l, status: 'PARENT_APPROVED', parentRemarks: remarks } : l)),
          wardenAuditLogs: [
            makeAudit('Parent Consent Desk', s.activeWardenRole, 'OUTING_PASS', 'PARENT_APPROVED', leaveId, remarks),
            ...s.wardenAuditLogs,
          ],
        })),

      parentRejectLeave: (leaveId, remarks = 'Declined by Parent.') =>
        set((s) => ({
          leaveRequests: s.leaveRequests.map((l) => (l.id === leaveId ? { ...l, status: 'PARENT_REJECTED', parentRemarks: remarks } : l)),
          wardenAuditLogs: [
            makeAudit('Parent Consent Desk', s.activeWardenRole, 'OUTING_PASS', 'PARENT_REJECTED', leaveId, remarks),
            ...s.wardenAuditLogs,
          ],
        })),

      wardenApproveLeave: (leaveId, remarks = 'Approved. Valid QR Gate Pass issued.') =>
        set((s) => {
          const lr = s.leaveRequests.find((l) => l.id === leaveId);
          if (!lr) return s;
          const gpId = `gp-${Date.now()}`;
          const now = nowStamp();
          const newPass: WebGatePass = {
            id: gpId,
            leaveRequestId: leaveId,
            studentId: lr.studentId,
            studentName: lr.studentName,
            rollNo: lr.rollNo,
            roomNumber: lr.roomNumber,
            buildingName: lr.buildingName,
            parentName: lr.parentName,
            parentPhone: lr.parentPhone,
            validFrom: lr.fromDate,
            validUntil: lr.toDate,
            destination: lr.destination,
            purpose: lr.reason,
            qrData: `BOS-GP-${lr.studentName.split(' ')[0].toUpperCase()}-${lr.rollNo.replace(/-/g, '')}-${Date.now().toString().slice(-4)}`,
            status: 'ACTIVE',
            approvedByWarden: s.activeWardenActor,
            singleUse: true,
            revoked: false,
            scanCount: 0,
            isOverdue: false,
            verificationAudit: [
              { timestamp: now, gate: 'Warden Command Desk', verifiedBy: s.activeWardenActor, action: 'ISSUED', note: `QR pass generated (${lr.leaveType})` },
            ],
          };
          return {
            leaveRequests: s.leaveRequests.map((l) => (l.id === leaveId ? { ...l, status: 'WARDEN_APPROVED', wardenRemarks: remarks, gatePassId: gpId } : l)),
            gatePasses: [newPass, ...s.gatePasses],
            wardenAuditLogs: [
              makeAudit(s.activeWardenActor, s.activeWardenRole, 'OUTING_PASS', 'WARDEN_APPROVED_QR_ISSUED', gpId, `Issued QR pass for ${lr.studentName} (${lr.rollNo})`),
              ...s.wardenAuditLogs,
            ],
          };
        }),

      wardenRejectLeave: (leaveId, remarks = 'Rejected by Warden.') =>
        set((s) => ({
          leaveRequests: s.leaveRequests.map((l) => (l.id === leaveId ? { ...l, status: 'WARDEN_REJECTED', wardenRemarks: remarks } : l)),
          wardenAuditLogs: [
            makeAudit(s.activeWardenActor, s.activeWardenRole, 'OUTING_PASS', 'WARDEN_REJECTED', leaveId, remarks),
            ...s.wardenAuditLogs,
          ],
        })),

      requestLeaveInfo: (leaveId, note, actor) =>
        set((s) => ({
          leaveRequests: s.leaveRequests.map((l) => (l.id === leaveId ? { ...l, status: 'INFO_REQUESTED', infoRequestNote: note } : l)),
          wardenAuditLogs: [
            makeAudit(actor || s.activeWardenActor, s.activeWardenRole, 'OUTING_PASS', 'INFO_REQUESTED', leaveId, note),
            ...s.wardenAuditLogs,
          ],
        })),

      forwardToChiefWarden: (leaveId, note, actor) =>
        set((s) => ({
          leaveRequests: s.leaveRequests.map((l) => (l.id === leaveId ? { ...l, status: 'FORWARDED_TO_CHIEF', wardenRemarks: note } : l)),
          wardenAuditLogs: [
            makeAudit(actor || s.activeWardenActor, s.activeWardenRole, 'OUTING_PASS', 'FORWARDED_TO_CHIEF', leaveId, note),
            ...s.wardenAuditLogs,
          ],
        })),

      escalateLeave: (leaveId, reason, actor) =>
        set((s) => ({
          leaveRequests: s.leaveRequests.map((l) => (l.id === leaveId ? { ...l, status: 'ESCALATED', escalatedTo: 'Chief Warden Desk', escalatedReason: reason } : l)),
          wardenAuditLogs: [
            makeAudit(actor || s.activeWardenActor, s.activeWardenRole, 'OUTING_PASS', 'ESCALATED', leaveId, reason),
            ...s.wardenAuditLogs,
          ],
        })),

      extendGatePassReturn: (gatePassId, newValidUntil, reason, actor) =>
        set((s) => {
          const now = nowStamp();
          const who = actor || s.activeWardenActor;
          return {
            gatePasses: s.gatePasses.map((g) =>
              g.id === gatePassId
                ? {
                    ...g,
                    validUntil: newValidUntil,
                    extendedUntil: newValidUntil,
                    isOverdue: false,
                    verificationAudit: [
                      ...(g.verificationAudit || []),
                      { timestamp: now, gate: 'Warden Desk', verifiedBy: who, action: 'EXTENDED', note: `Extended return to ${newValidUntil}: ${reason}` },
                    ],
                  }
                : g,
            ),
            wardenAuditLogs: [
              makeAudit(who, s.activeWardenRole, 'GATE_PASS', 'RETURN_EXTENDED', gatePassId, `Extended until ${newValidUntil} — ${reason}`),
              ...s.wardenAuditLogs,
            ],
          };
        }),

      revokeGatePass: (gatePassId, reason, actor) => {
        const s = get();
        if (!hasWardenPermission(s.activeWardenRole, 'REVOKE_QR', s.wardenRolePermissions)) {
          return { ok: false, reason: 'PERMISSION_DENIED' };
        }
        const gp = s.gatePasses.find((g) => g.id === gatePassId);
        if (!gp) return { ok: false, reason: 'NOT_FOUND' };
        const now = nowStamp();
        const who = actor || s.activeWardenActor;
        set((st) => ({
          gatePasses: st.gatePasses.map((g) =>
            g.id === gatePassId
              ? {
                  ...g,
                  status: 'REVOKED',
                  revoked: true,
                  revokedReason: reason,
                  revokedBy: who,
                  revokedAt: now,
                  verificationAudit: [
                    ...(g.verificationAudit || []),
                    { timestamp: now, gate: 'Warden Desk', verifiedBy: who, action: 'REVOKED', note: reason },
                  ],
                }
              : g,
          ),
          wardenAuditLogs: [
            makeAudit(who, st.activeWardenRole, 'GATE_PASS', 'QR_REVOKED', gatePassId, `Revoked pass ${gp.qrData}: ${reason}`),
            ...st.wardenAuditLogs,
          ],
        }));
        return { ok: true };
      },

      confirmGateExit: (gatePassId, watchmanName = 'Raju Singh (Watchman)') => {
        const s = get();
        const gp = s.gatePasses.find((g) => g.id === gatePassId);
        if (!gp) return { ok: false, reason: 'NOT_FOUND' };
        const now = nowStamp();

        if (gp.revoked || gp.status === 'REVOKED') {
          set((st) => ({
            gatePasses: st.gatePasses.map((g) =>
              g.id === gatePassId
                ? {
                    ...g,
                    scanCount: (g.scanCount || 0) + 1,
                    verificationAudit: [
                      ...(g.verificationAudit || []),
                      { timestamp: now, gate: 'Main Gate #1', verifiedBy: watchmanName, action: 'REVOKED_BLOCKED', note: `Blocked revoked QR scan (${gp.revokedReason || 'Revoked by Warden'})` },
                    ],
                  }
                : g,
            ),
            alerts: [
              { id: `ea-${Date.now()}`, type: 'REVOKED_QR_ATTEMPT', title: `Blocked revoked QR exit — ${gp.studentName}`, description: `Watchman ${watchmanName} scanned revoked pass ${gp.qrData}.`, severity: 'HIGH', raisedAt: now, raisedBy: watchmanName, status: 'ACTIVE' },
              ...st.alerts,
            ],
            wardenAuditLogs: [makeAudit(watchmanName, st.activeWardenRole, 'GATE_SECURITY', 'REVOKED_SCAN_BLOCKED', gatePassId, `Blocked revoked pass ${gp.qrData}`), ...st.wardenAuditLogs],
          }));
          return { ok: false, reason: 'REVOKED' };
        }

        if (gp.status === 'EXPIRED') {
          set((st) => ({
            gatePasses: st.gatePasses.map((g) =>
              g.id === gatePassId
                ? {
                    ...g,
                    scanCount: (g.scanCount || 0) + 1,
                    verificationAudit: [
                      ...(g.verificationAudit || []),
                      { timestamp: now, gate: 'Main Gate #1', verifiedBy: watchmanName, action: 'EXPIRED_BLOCKED', note: 'Blocked expired QR pass at gate.' },
                    ],
                  }
                : g,
            ),
          }));
          return { ok: false, reason: 'EXPIRED' };
        }

        if (gp.status === 'USED' && gp.singleUse !== false) {
          set((st) => ({
            gatePasses: st.gatePasses.map((g) =>
              g.id === gatePassId
                ? {
                    ...g,
                    scanCount: (g.scanCount || 0) + 1,
                    verificationAudit: [
                      ...(g.verificationAudit || []),
                      { timestamp: now, gate: 'Main Gate #1', verifiedBy: watchmanName, action: 'REPLAY_BLOCKED', note: 'Duplicate QR exit attempt blocked (anti-replay guard).' },
                    ],
                  }
                : g,
            ),
            alerts: [
              { id: `ea-${Date.now()}`, type: 'DUPLICATE_QR_REPLAY', title: `Duplicate QR replay blocked — ${gp.studentName}`, description: `Single-use pass ${gp.qrData} already stamped USED at ${gp.exitTime}.`, severity: 'CRITICAL', raisedAt: now, raisedBy: 'QR Anti-Replay Guard', status: 'ACTIVE' },
              ...st.alerts,
            ],
            wardenAuditLogs: [makeAudit(watchmanName, st.activeWardenRole, 'GATE_SECURITY', 'REPLAY_BLOCKED', gatePassId, `Anti-replay guard blocked duplicate scan of ${gp.qrData}`), ...st.wardenAuditLogs],
          }));
          return { ok: false, reason: 'REPLAY_BLOCKED' };
        }

        if (gp.status !== 'ACTIVE') return { ok: false, reason: 'INVALID_STATUS' };

        set((st) => ({
          gatePasses: st.gatePasses.map((g) =>
            g.id === gatePassId
              ? {
                  ...g,
                  status: 'USED',
                  exitTime: now,
                  exitVerifiedBy: watchmanName,
                  scanCount: (g.scanCount || 0) + 1,
                  verificationAudit: [
                    ...(g.verificationAudit || []),
                    { timestamp: now, gate: 'Main Gate #1', verifiedBy: watchmanName, action: 'EXIT_VERIFIED', note: 'Gate exit physically verified.' },
                  ],
                }
              : g,
          ),
          movements: [
            { id: `mv-${Date.now()}`, studentId: gp.studentId, studentName: gp.studentName, rollNo: gp.rollNo, gatePassId, movementType: 'EXIT', timestamp: now, verifiedBy: watchmanName, status: 'OUTSIDE_CAMPUS', buildingName: gp.buildingName, roomNumber: gp.roomNumber },
            ...st.movements,
          ],
          students: st.students.map((stu) => (stu.id === gp.studentId ? { ...stu, movementStatus: 'OUTSIDE_CAMPUS' } : stu)),
          wardenAuditLogs: [makeAudit(watchmanName, st.activeWardenRole, 'GATE_SECURITY', 'EXIT_VERIFIED', gatePassId, `${gp.studentName} exited campus using ${gp.qrData}`), ...st.wardenAuditLogs],
        }));
        return { ok: true };
      },

      confirmGateReturn: (gatePassId, watchmanName = 'Raju Singh (Watchman)') => {
        const s = get();
        const gp = s.gatePasses.find((g) => g.id === gatePassId);
        if (!gp || gp.status !== 'USED' || gp.returnTime) return { ok: false, reason: 'NOT_ELIGIBLE_FOR_RETURN' };
        const now = nowStamp();
        set((st) => ({
          gatePasses: st.gatePasses.map((g) =>
            g.id === gatePassId
              ? {
                  ...g,
                  returnTime: now,
                  returnVerifiedBy: watchmanName,
                  isOverdue: false,
                  verificationAudit: [
                    ...(g.verificationAudit || []),
                    { timestamp: now, gate: 'Main Gate #1', verifiedBy: watchmanName, action: 'RETURN_VERIFIED', note: 'Student returned inside hostel campus.' },
                  ],
                }
              : g,
          ),
          movements: [
            { id: `mv-${Date.now()}`, studentId: gp.studentId, studentName: gp.studentName, rollNo: gp.rollNo, gatePassId, movementType: 'RETURN', timestamp: now, verifiedBy: watchmanName, status: 'RETURNED', buildingName: gp.buildingName, roomNumber: gp.roomNumber },
            ...st.movements,
          ],
          students: st.students.map((stu) => (stu.id === gp.studentId ? { ...stu, movementStatus: 'INSIDE_CAMPUS' } : stu)),
          wardenAuditLogs: [makeAudit(watchmanName, st.activeWardenRole, 'GATE_SECURITY', 'RETURN_VERIFIED', gatePassId, `${gp.studentName} safely returned`), ...st.wardenAuditLogs],
        }));
        return { ok: true };
      },

      manualCorrectMovement: (studentId, targetStatus, reason, actorName, actorRole) => {
        const s = get();
        const role = actorRole || s.activeWardenRole;
        if (!hasWardenPermission(role, 'MANUAL_MOVEMENT_CORRECTION', s.wardenRolePermissions)) {
          return { ok: false, reason: 'PERMISSION_DENIED' };
        }
        if (!reason.trim()) {
          return { ok: false, reason: 'REASON_REQUIRED' };
        }
        const stu = s.students.find((x) => x.id === studentId);
        if (!stu) return { ok: false, reason: 'STUDENT_NOT_FOUND' };
        const now = nowStamp();
        set((st) => ({
          students: st.students.map((x) => (x.id === studentId ? { ...x, movementStatus: targetStatus } : x)),
          movements: [
            {
              id: `mv-${Date.now()}`,
              studentId,
              studentName: stu.name,
              rollNo: stu.rollNo,
              movementType: 'MANUAL_CORRECTION',
              timestamp: now,
              verifiedBy: actorName,
              status: targetStatus,
              reason,
              authorizedByRole: role,
              buildingName: stu.buildingName,
              roomNumber: stu.roomNumber,
            },
            ...st.movements,
          ],
          gatePasses: targetStatus === 'INSIDE_CAMPUS' || targetStatus === 'RETURNED'
            ? st.gatePasses.map((g) => (g.studentId === studentId && g.isOverdue ? { ...g, isOverdue: false, returnTime: now, returnVerifiedBy: `${actorName} (Manual Correction)` } : g))
            : st.gatePasses,
          wardenAuditLogs: [
            makeAudit(actorName, role, 'MOVEMENT_MONITOR', 'MANUAL_CORRECTION', studentId, `Corrected ${stu.name} -> ${targetStatus} (${reason})`),
            ...st.wardenAuditLogs,
          ],
        }));
        return { ok: true };
      },

      initPermanentGateQr: ({ tenantKey, campusName, gateName, createdBy }) => {
        const existing = get().permanentGateQr;
        if (existing) return existing;
        const cleanKey = (tenantKey || 'nalanda-campus').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-');
        const prefix = cleanKey.replace(/[^a-z0-9]/gi, '').slice(0, 8).toUpperCase() || 'CAMPUS';
        const cfg: PermanentGateQrConfig = {
          tenantKey: cleanKey,
          campusName: campusName || 'Residential Campus',
          gateCode: `GATE-${prefix}-01`,
          gateName: gateName || 'Main Gate #1',
          createdBy: createdBy || 'System Owner',
          createdAtIst: formatIstDateTime(),
          scanCount: 0,
          isLocked: true,
        };
        set({ permanentGateQr: cfg });
        return cfg;
      },

      setPermanentGateQr: (cfg) => set({ permanentGateQr: cfg }),

      mergeBackendVisitors: (remoteVisitors) =>
        set((st) => {
          const map = new Map<string, WebVisitor>();
          remoteVisitors.forEach((rv) => {
            map.set(rv.passNumber, rv);
          });
          st.visitors.forEach((lv) => {
            if (!map.has(lv.passNumber)) {
              map.set(lv.passNumber, lv);
            }
          });
          const merged = Array.from(map.values()).sort(
            (a, b) => (b.entryTimestamp || 0) - (a.entryTimestamp || 0)
          );
          return { visitors: merged };
        }),

      registerVisitor: (v) => {
        const s = get();
        const normalizedPhone = v.phone.replace(/\s+/g, '');
        const normalizedId = (v.idNumber || '').trim().toLowerCase();
        const blacklisted = s.blacklistedVisitors.find(
          (b) =>
            b.phone.replace(/\s+/g, '') === normalizedPhone ||
            (normalizedId.length > 0 && b.idNumber.trim().toLowerCase() === normalizedId)
        );
        if (blacklisted) {
          const now = nowStamp();
          set((st) => ({
            alerts: [
              { id: `ea-${Date.now()}`, type: 'BLACKLISTED_VISITOR', title: `Blocked Blacklisted Visitor: ${v.name}`, description: `Matched watchlist (${blacklisted.reason}). Entry denied at Gate.`, severity: 'CRITICAL', raisedAt: now, raisedBy: 'Gate Watchlist Guard', status: 'ACTIVE' },
              ...st.alerts,
            ],
            wardenAuditLogs: [makeAudit(st.activeWardenActor, st.activeWardenRole, 'VISITOR_DESK', 'BLACKLIST_BLOCKED', blacklisted.id, `Blocked ${v.name} (${v.phone})`), ...st.wardenAuditLogs],
          }));
          return { ok: false, reason: `BLACKLISTED: ${blacklisted.reason}` };
        }
        const now = new Date();
        const entryTimestamp = v.entryTimestamp ?? now.getTime();
        const entryTime = v.entryTime || formatIstDateTime(now);
        const year = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', year: 'numeric' }).format(now);
        const seq = String(s.visitors.length + 1).padStart(4, '0');
        const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
        const passNumber = v.passNumber || `VIS-${year}-${seq}-${suffix}`;
        const passQrToken = v.passQrToken || `BARINA-${passNumber}`;
        const newVisitor: WebVisitor = {
          ...v,
          id: `cv-${entryTimestamp}-${suffix}`,
          idType: v.idType || 'SELF_QR',
          idNumber: v.idNumber || 'QR-SELF-SCAN',
          entryTime,
          entryTimestamp,
          status: 'INSIDE',
          passNumber,
          passQrToken,
          gateCode: v.gateCode || s.permanentGateQr?.gateCode || 'MAIN-GATE-01',
          blacklistChecked: true,
        };
        set((st) => ({
          visitors: [newVisitor, ...st.visitors],
          permanentGateQr: st.permanentGateQr
            ? { ...st.permanentGateQr, scanCount: st.permanentGateQr.scanCount + 1 }
            : st.permanentGateQr,
        }));
        return { ok: true, visitor: newVisitor };
      },

      exitVisitor: (visitorId, verifiedBy) =>
        set((s) => {
          const now = new Date();
          const exitTimestamp = now.getTime();
          const exitTime = formatIstDateTime(now);
          return {
            visitors: s.visitors.map((v) => {
              if (v.id !== visitorId && v.passNumber !== visitorId) return v;
              const durationMinutes = v.entryTimestamp
                ? Math.max(1, Math.round((exitTimestamp - v.entryTimestamp) / 60000))
                : undefined;
              return {
                ...v,
                status: 'EXITED',
                exitTime,
                exitTimestamp,
                durationMinutes,
                verifiedExitBy: verifiedBy || 'Gate Watchman',
              };
            }),
          };
        }),

      exitVisitorByLookup: (lookup, verifiedBy) => {
        const s = get();
        const clean = lookup.trim();
        const digits = clean.replace(/\D/g, '');
        const tailDigits = digits.length >= 8 ? digits.slice(-10) : '';
        const matches = (v: WebVisitor) => {
          if (v.passNumber.toLowerCase() === clean.toLowerCase()) return true;
          if (v.passQrToken && v.passQrToken.toLowerCase() === clean.toLowerCase()) return true;
          if (v.phone.trim() === clean) return true;
          if (tailDigits && v.phone.replace(/\D/g, '').endsWith(tailDigits)) return true;
          return false;
        };
        const active = s.visitors.find((v) => matches(v) && v.status === 'INSIDE');
        if (!active) {
          const closed = s.visitors.find((v) => matches(v) && v.status === 'EXITED');
          if (closed) {
            return {
              ok: false,
              reason: `Metro Token ${closed.passNumber} already exited (${closed.exitTime || 'completed'}).`,
            };
          }
          return { ok: false, reason: `No active visitor token found for "${clean}".` };
        }
        const now = new Date();
        const exitTimestamp = now.getTime();
        const exitTime = formatIstDateTime(now);
        const durationMinutes = active.entryTimestamp
          ? Math.max(1, Math.round((exitTimestamp - active.entryTimestamp) / 60000))
          : undefined;
        const updatedVisitor: WebVisitor = {
          ...active,
          status: 'EXITED',
          exitTime,
          exitTimestamp,
          durationMinutes,
          verifiedExitBy: verifiedBy || 'Gate QR Return Scan',
        };
        set((st) => ({
          visitors: st.visitors.map((v) => (v.id === active.id ? updatedVisitor : v)),
        }));
        return { ok: true, visitor: updatedVisitor };
      },

      allocateBed: (studentId, buildingId, roomNumber) => {
        const s = get();
        const b = s.buildings.find((x) => x.id === buildingId);
        const stu = s.students.find((x) => x.id === studentId);
        if (!b || !stu) return { ok: false, reason: 'NOT_FOUND' };
        if (stu.isHosteller && stu.buildingId === buildingId && stu.roomNumber === roomNumber) {
          return { ok: false, reason: 'DUPLICATE_BED_ALLOCATION' };
        }
        const key = `${buildingId}:${roomNumber}`;
        const roomCap = s.roomCapacities[key] ?? 4;
        const currentOccupants = s.students.filter((x) => x.isHosteller && x.buildingId === buildingId && x.roomNumber === roomNumber && x.id !== studentId);
        if (currentOccupants.length >= roomCap) {
          return { ok: false, reason: 'ROOM_CAPACITY_EXCEEDED' };
        }
        const prevBuildingId = stu.isHosteller ? stu.buildingId : undefined;
        set((st) => ({
          students: st.students.map((x) => (x.id === studentId ? { ...x, isHosteller: true, buildingId, buildingName: b.name, roomNumber } : x)),
          buildings: st.buildings.map((x) => {
            if (x.id === buildingId && x.id !== prevBuildingId) return { ...x, occupancy: Math.min(x.capacity, x.occupancy + 1) };
            if (x.id === prevBuildingId && x.id !== buildingId) return { ...x, occupancy: Math.max(0, x.occupancy - 1) };
            return x;
          }),
          roomCapacities: { ...st.roomCapacities, [key]: roomCap },
          wardenAuditLogs: [makeAudit(st.activeWardenActor, st.activeWardenRole, 'BEDS_ROOMS', 'BED_ALLOCATED', studentId, `${stu.name} -> ${b.name} Rm ${roomNumber}`), ...st.wardenAuditLogs],
        }));
        return { ok: true };
      },

      transferStudentRoom: (studentId, targetBuildingId, targetRoomNumber, reason = 'Warden room transfer') => {
        const s = get();
        if (!hasWardenPermission(s.activeWardenRole, 'TRANSFER_ROOMS', s.wardenRolePermissions)) {
          return { ok: false, reason: 'PERMISSION_DENIED' };
        }
        const res = get().allocateBed(studentId, targetBuildingId, targetRoomNumber);
        if (res.ok) {
          set((st) => ({
            wardenAuditLogs: [
              makeAudit(st.activeWardenActor, st.activeWardenRole, 'BEDS_ROOMS', 'ROOM_TRANSFER', studentId, `Transferred to ${targetBuildingId} Rm ${targetRoomNumber}: ${reason}`),
              ...st.wardenAuditLogs,
            ],
          }));
        }
        return res;
      },

      saveRollCall: (log) =>
        set((s) => ({
          rollCallLogs: [{ ...log, id: `rc-${Date.now()}` }, ...s.rollCallLogs],
          wardenAuditLogs: [makeAudit(s.activeWardenActor, s.activeWardenRole, 'ROLL_CALL', 'SAVED_SESSION', log.buildingId, `${log.session} roll call saved (${log.presentCount}/${log.totalStudents} present, ${log.absentCount} absent)`), ...s.wardenAuditLogs],
        })),

      verifyRollCallLog: (logId, wardenName) =>
        set((s) => ({
          rollCallLogs: s.rollCallLogs.map((r) => (r.id === logId ? { ...r, wardenVerifiedBy: wardenName, verifiedAt: nowStamp() } : r)),
          wardenAuditLogs: [makeAudit(wardenName, s.activeWardenRole, 'ROLL_CALL', 'WARDEN_VERIFIED', logId, `Physically verified roll call log ${logId}`), ...s.wardenAuditLogs],
        })),

      submitComplaint: (c) =>
        set((s) => ({
          complaints: [{ ...c, id: `hc-${Date.now()}`, status: 'OPEN', submittedAt: nowStamp() }, ...s.complaints],
        })),

      assignComplaint: (id, assignee) =>
        set((s) => ({
          complaints: s.complaints.map((c) => (c.id === id ? { ...c, status: 'ASSIGNED', assignedTo: assignee } : c)),
          wardenAuditLogs: [makeAudit(s.activeWardenActor, s.activeWardenRole, 'MAINTENANCE', 'ASSIGNED', id, `Assigned ticket to ${assignee}`), ...s.wardenAuditLogs],
        })),

      resolveComplaint: (id, resolution) =>
        set((s) => ({
          complaints: s.complaints.map((c) => (c.id === id ? { ...c, status: 'RESOLVED', resolution } : c)),
          wardenAuditLogs: [makeAudit(s.activeWardenActor, s.activeWardenRole, 'MAINTENANCE', 'RESOLVED', id, resolution), ...s.wardenAuditLogs],
        })),

      updateMaintenanceTicket: (id, patch, actor) =>
        set((s) => {
          const who = actor || s.activeWardenActor;
          const reopen = patch.reopen;
          const { reopen: _unused, ...restPatch } = patch;
          return {
            complaints: s.complaints.map((c) =>
              c.id === id
                ? {
                    ...c,
                    ...restPatch,
                    status: reopen ? 'OPEN' : restPatch.status || c.status,
                    reopenedCount: reopen ? (c.reopenedCount || 0) + 1 : c.reopenedCount,
                  }
                : c,
            ),
            wardenAuditLogs: [
              makeAudit(who, s.activeWardenRole, 'MAINTENANCE', reopen ? 'REOPENED' : `STATUS_${restPatch.status || 'UPDATED'}`, id, `Updated maintenance ticket (${restPatch.partsUsed || restPatch.resolution || 'details'})`),
              ...s.wardenAuditLogs,
            ],
          };
        }),

      raiseAlert: (title, description, severity) =>
        set((s) => ({
          alerts: [{ id: `ea-${Date.now()}`, type: 'EMERGENCY', title, description, severity, raisedAt: nowStamp(), raisedBy: s.activeWardenActor, status: 'ACTIVE' }, ...s.alerts],
          wardenAuditLogs: [makeAudit(s.activeWardenActor, s.activeWardenRole, 'SECURITY_ALERT', 'RAISED', 'ALERT', `${severity}: ${title}`), ...s.wardenAuditLogs],
        })),

      resolveAlert: (id) =>
        set((s) => ({
          alerts: s.alerts.map((a) => (a.id === id ? { ...a, status: 'RESOLVED' } : a)),
          wardenAuditLogs: [makeAudit(s.activeWardenActor, s.activeWardenRole, 'SECURITY_ALERT', 'RESOLVED', id, 'Marked alert resolved'), ...s.wardenAuditLogs],
        })),

      setWardenFilters: (patch) =>
        set((s) => ({ wardenFilters: { ...s.wardenFilters, ...patch } })),

      resetWardenFilters: () =>
        set({ wardenFilters: DEFAULT_WARDEN_FILTERS }),

      setActiveWardenRole: (role, actorName) =>
        set((s) => {
          const roleOpt = (s.dropdownOptions?.roles || INITIAL_WARDEN_DROPDOWNS.roles).find((r) => r.value === role);
          const defaultActor =
            role === 'OWNER'
              ? 'Dr. Alistair Vance (Owner)'
              : role === 'PRINCIPAL' || role === 'COLLEGE_ADMIN'
              ? 'Dr. Anand Deshmukh (Principal / Admin)'
              : role === 'CHIEF_WARDEN'
              ? 'Dr. Ramesh Chandra'
              : role === 'HOSTEL_WARDEN'
              ? 'Dr. Sunita Devi'
              : role === 'SECURITY_GUARD'
              ? 'Raju Singh'
              : `${roleOpt?.label || role.replace(/_/g, ' ')}`;
          const resolvedActor = actorName || defaultActor;
          return {
            activeWardenRole: role,
            activeWardenActor: resolvedActor,
            wardenAuditLogs: [
              makeAudit(resolvedActor, role, 'RBAC', 'ROLE_CONTEXT_SWITCHED', role, `Active command role set to ${role}`),
              ...s.wardenAuditLogs,
            ],
          };
        }),

      addDropdownOption: (category, input, actorName) => {
        const cleanVal = input.value.trim();
        const cleanLabel = input.label.trim();
        if (!cleanVal || !cleanLabel) {
          return { ok: false, error: 'Value and Display Label are both required.' };
        }
        const s = get();
        const reg = s.dropdownOptions || INITIAL_WARDEN_DROPDOWNS;
        const list = reg[category] || [];
        if (list.some((opt) => opt.value.toUpperCase() === cleanVal.toUpperCase())) {
          return { ok: false, error: `Option "${cleanVal}" already exists in ${category}.` };
        }
        const newOpt = {
          id: `opt-${category}-${Date.now()}`,
          value: category === 'roles' || category === 'genders' || category === 'shifts' ? cleanVal.toUpperCase().replace(/\s+/g, '_') : cleanVal,
          label: cleanLabel,
          isSystem: false,
        };
        const who = actorName || s.activeWardenActor;
        set((st) => {
          const curReg = st.dropdownOptions || INITIAL_WARDEN_DROPDOWNS;
          const nextPerms =
            category === 'roles'
              ? {
                  ...st.wardenRolePermissions,
                  [newOpt.value]: st.wardenRolePermissions[newOpt.value] || ['APPROVE_OUTING', 'MANAGE_INCIDENTS'],
                }
              : st.wardenRolePermissions;
          return {
            dropdownOptions: {
              ...curReg,
              [category]: [...(curReg[category] || []), newOpt],
            },
            wardenRolePermissions: nextPerms,
            wardenAuditLogs: [
              makeAudit(who, st.activeWardenRole, 'DROPDOWN_CONFIG', 'OPTION_ADDED', newOpt.value, `Added ${category} option "${newOpt.label}"`),
              ...st.wardenAuditLogs,
            ],
          };
        });
        return { ok: true };
      },

      removeDropdownOption: (category, optionId, actorName) =>
        set((st) => {
          const curReg = st.dropdownOptions || INITIAL_WARDEN_DROPDOWNS;
          const list = curReg[category] || [];
          const target = list.find((o) => o.id === optionId);
          if (!target || target.isSystem) return st;
          const who = actorName || st.activeWardenActor;
          return {
            dropdownOptions: {
              ...curReg,
              [category]: list.filter((o) => o.id !== optionId),
            },
            wardenAuditLogs: [
              makeAudit(who, st.activeWardenRole, 'DROPDOWN_CONFIG', 'OPTION_REMOVED', target.value, `Removed custom ${category} option "${target.label}"`),
              ...st.wardenAuditLogs,
            ],
          };
        }),

      addHostelBuilding: (input, actorName) => {
        const name = input.name.trim();
        const code = input.code.trim().toUpperCase();
        if (!name || !code) return { ok: false, error: 'Hostel Name and Code are required.' };
        const s = get();
        if (s.buildings.some((b) => b.code.toUpperCase() === code || b.name.toLowerCase() === name.toLowerCase())) {
          return { ok: false, error: `Hostel "${name}" (${code}) already exists.` };
        }
        const id = `hb-${Date.now()}`;
        const catVal = input.type.trim().toUpperCase().replace(/\s+/g, '_') || 'BOYS';
        const floorsCount = Math.max(1, Number(input.totalFloors) || 3);
        const newBuilding: WebHostelBuilding = {
          id,
          name,
          code,
          type: catVal,
          totalFloors: floorsCount,
          totalRooms: Math.max(1, Number(input.totalRooms) || 30),
          occupancy: 0,
          capacity: Math.max(1, Number(input.capacity) || 120),
          wardenName: input.wardenName.trim() || 'Assigned Warden',
          contactPhone: input.contactPhone.trim() || '+91 9800000000',
          facilities: input.facilities && input.facilities.length > 0 ? input.facilities : ['Wi-Fi', 'RO Water', '24x7 Security'],
        };
        const who = actorName || s.activeWardenActor;
        set((st) => {
          const curReg = st.dropdownOptions || INITIAL_WARDEN_DROPDOWNS;
          const existingGenders = curReg.genders || [];
          const nextGenders = existingGenders.some((g) => g.value === catVal)
            ? existingGenders
            : [...existingGenders, { id: `opt-g-${Date.now()}`, value: catVal, label: `${catVal.replace(/_/g, ' ')} Blocks`, isSystem: false }];

          const existingFloors = [...(curReg.floors || [])];
          for (let fl = 1; fl <= floorsCount; fl++) {
            if (!existingFloors.some((f) => f.value === String(fl))) {
              existingFloors.push({ id: `opt-fl-${fl}`, value: String(fl), label: `Floor ${fl}`, isSystem: false });
            }
          }
          existingFloors.sort((a, b) => Number(a.value) - Number(b.value));

          return {
            buildings: [...st.buildings, newBuilding],
            dropdownOptions: {
              ...curReg,
              genders: nextGenders,
              floors: existingFloors,
            },
            wardenAuditLogs: [
              makeAudit(who, st.activeWardenRole, 'BEDS_ROOMS', 'BUILDING_CREATED', id, `Created hostel block "${name}" (${code}, ${catVal}, ${floorsCount} floors)`),
              ...st.wardenAuditLogs,
            ],
          };
        });
        return { ok: true, id };
      },

      toggleWardenRolePermission: (role, permission) => {
        const s = get();
        if (!hasWardenPermission(s.activeWardenRole, 'MANAGE_RBAC', s.wardenRolePermissions)) {
          return { ok: false, reason: 'PERMISSION_DENIED' };
        }
        const current = s.wardenRolePermissions[role] || [];
        const updated = current.includes(permission) ? current.filter((p) => p !== permission) : [...current, permission];
        set((st) => ({
          wardenRolePermissions: { ...st.wardenRolePermissions, [role]: updated },
          wardenAuditLogs: [makeAudit(st.activeWardenActor, st.activeWardenRole, 'RBAC', 'PERMISSION_UPDATED', role, `${permission} -> ${updated.includes(permission) ? 'GRANTED' : 'REVOKED'}`), ...st.wardenAuditLogs],
        }));
        return { ok: true };
      },

      syncDevices: () =>
        set({ deviceSyncStatus: 'ONLINE', lastSyncedAt: nowStamp() }),

      addChecklistTemplate: (tpl) =>
        set((s) => ({
          checklistTemplates: [{ ...tpl, id: `chk-tpl-${Date.now()}` }, ...s.checklistTemplates],
        })),

      createInspection: (input) =>
        set((s) => {
          const b = s.buildings.find((x) => x.id === input.buildingId);
          const tpl = s.checklistTemplates.find((t) => t.id === input.templateId) || s.checklistTemplates[0];
          const newId = `ins-${Date.now()}`;
          const newIns: HostelInspection = {
            id: newId,
            title: input.title,
            type: input.type,
            buildingId: input.buildingId,
            buildingName: b?.name || 'Hostel Block',
            floor: input.floor,
            roomNumber: input.roomNumber,
            inspectorName: s.activeWardenActor,
            assignedTo: input.assignedTo,
            scheduledDate: input.scheduledDate,
            status: 'SCHEDULED',
            scorePct: 100,
            items: (tpl?.items || []).map((it) => ({ id: it.id, label: it.label, result: 'PASS' })),
            violations: [],
            linkedComplaintIds: [],
          };
          return {
            inspections: [newIns, ...s.inspections],
            wardenAuditLogs: [makeAudit(s.activeWardenActor, s.activeWardenRole, 'INSPECTIONS', 'CREATED', newId, `${input.title} scheduled for ${b?.name} Rm ${input.roomNumber}`), ...s.wardenAuditLogs],
          };
        }),

      completeInspection: (inspectionId, items, actorName) => {
        const s = get();
        const ins = s.inspections.find((i) => i.id === inspectionId);
        if (!ins) return { spawnedComplaintIds: [], scorePct: 0 };
        const graded = items.filter((i) => i.result !== 'NA');
        const passed = graded.filter((i) => i.result === 'PASS').length;
        const scorePct = graded.length === 0 ? 100 : Math.round((passed / graded.length) * 100);
        const failed = items.filter((i) => i.result === 'FAIL');
        const now = nowStamp();
        const who = actorName || s.activeWardenActor;

        const spawnedComplaints: WebComplaint[] = failed.map((f, idx) => ({
          id: `hc-ins-${Date.now()}-${idx}`,
          studentName: `Inspection Auto-Ticket (${ins.inspectorName})`,
          roomNumber: ins.roomNumber,
          buildingName: ins.buildingName,
          buildingId: ins.buildingId,
          category: ins.type.includes('ELECTRICAL') ? 'ELECTRICAL' : ins.type.includes('WATER') || ins.type.includes('WASHROOM') ? 'PLUMBING' : 'SAFETY',
          title: `Inspection Violation: ${f.label}`,
          description: f.note || `Flagged during ${ins.title} in Room ${ins.roomNumber}`,
          priority: scorePct < 60 ? 'CRITICAL' : 'HIGH',
          status: 'NEW',
          sourceInspectionId: inspectionId,
          submittedAt: now,
        }));
        const spawnedIds = spawnedComplaints.map((c) => c.id);

        set((st) => ({
          inspections: st.inspections.map((x) =>
            x.id === inspectionId
              ? {
                  ...x,
                  items,
                  scorePct,
                  completedAt: now,
                  violations: failed.map((f) => `${f.label}${f.note ? ` (${f.note})` : ''}`),
                  linkedComplaintIds: [...x.linkedComplaintIds, ...spawnedIds],
                  status: failed.length > 0 ? 'VIOLATION_FLAGGED' : 'COMPLETED',
                }
              : x,
          ),
          complaints: [...spawnedComplaints, ...st.complaints],
          wardenAuditLogs: [
            makeAudit(who, st.activeWardenRole, 'INSPECTIONS', failed.length > 0 ? 'VIOLATION_SPAWNED_MAINTENANCE' : 'COMPLETED', inspectionId, `Score ${scorePct}%, spawned ${spawnedIds.length} maintenance tickets`),
            ...st.wardenAuditLogs,
          ],
        }));

        return { spawnedComplaintIds: spawnedIds, scorePct };
      },

      verifyCloseInspection: (inspectionId, verifierName) =>
        set((s) => ({
          inspections: s.inspections.map((x) => (x.id === inspectionId ? { ...x, status: 'VERIFIED_CLOSED', verifiedBy: verifierName } : x)),
          wardenAuditLogs: [makeAudit(verifierName, s.activeWardenRole, 'INSPECTIONS', 'VERIFIED_CLOSED', inspectionId, 'Inspection verified and closed'), ...s.wardenAuditLogs],
        })),

      addWelfareCase: (input) => {
        const s = get();
        if (!hasWardenPermission(s.activeWardenRole, 'VIEW_WELFARE_NOTES', s.wardenRolePermissions) && s.activeWardenRole === 'SECURITY_GUARD') {
          return { ok: false, reason: 'PERMISSION_DENIED' };
        }
        const id = `wf-${Date.now()}`;
        set((st) => ({
          welfareCases: [{ ...input, id, createdAt: nowStamp().slice(0, 10), lastFollowUp: nowStamp().slice(0, 10) }, ...st.welfareCases],
          wardenAuditLogs: [makeAudit(st.activeWardenActor, st.activeWardenRole, 'WELFARE', 'CASE_LOGGED', id, `Referred ${input.studentName} (${input.referralType})`), ...st.wardenAuditLogs],
        }));
        return { ok: true };
      },

      updateWelfareCase: (caseId, patch) => {
        const s = get();
        if (!hasWardenPermission(s.activeWardenRole, 'VIEW_WELFARE_NOTES', s.wardenRolePermissions)) {
          return { ok: false, reason: 'PERMISSION_DENIED' };
        }
        set((st) => ({
          welfareCases: st.welfareCases.map((w) => (w.id === caseId ? { ...w, ...patch, lastFollowUp: nowStamp().slice(0, 10) } : w)),
          wardenAuditLogs: [makeAudit(st.activeWardenActor, st.activeWardenRole, 'WELFARE', 'CASE_UPDATED', caseId, 'Updated welfare follow-up notes'), ...st.wardenAuditLogs],
        }));
        return { ok: true };
      },

      reportIncident: (input) =>
        set((s) => {
          const now = nowStamp();
          const id = `inc-${Date.now()}`;
          const newInc: HostelIncident = {
            ...input,
            id,
            reportedAt: now,
            status: 'REPORTED',
            escalatedToChiefWarden: input.severity === 'CRITICAL',
            auditTrail: [{ timestamp: now, actor: input.reportedBy, action: `Incident reported (${input.type})` }],
          };
          return {
            incidents: [newInc, ...s.incidents],
            alerts:
              input.severity === 'CRITICAL'
                ? [{ id: `ea-${Date.now()}`, type: 'CRITICAL_INCIDENT', title: input.title, description: `${input.buildingName} Rm ${input.roomNumber} — ${input.immediateAction}`, severity: 'CRITICAL', raisedAt: now, raisedBy: input.reportedBy, status: 'ACTIVE' }, ...s.alerts]
                : s.alerts,
            wardenAuditLogs: [makeAudit(input.reportedBy, s.activeWardenRole, 'INCIDENTS', 'REPORTED', id, `${input.type}: ${input.title}`), ...s.wardenAuditLogs],
          };
        }),

      advanceIncident: (incidentId, nextStatus, note, actorName) =>
        set((s) => {
          const who = actorName || s.activeWardenActor;
          const now = nowStamp();
          return {
            incidents: s.incidents.map((inc) =>
              inc.id === incidentId
                ? {
                    ...inc,
                    status: nextStatus,
                    auditTrail: [...inc.auditTrail, { timestamp: now, actor: who, action: `${nextStatus}: ${note}` }],
                  }
                : inc,
            ),
            wardenAuditLogs: [makeAudit(who, s.activeWardenRole, 'INCIDENTS', `STAGE_${nextStatus}`, incidentId, note), ...s.wardenAuditLogs],
          };
        }),

      escalateIncident: (incidentId, reason, actorName) =>
        set((s) => {
          const who = actorName || s.activeWardenActor;
          const now = nowStamp();
          return {
            incidents: s.incidents.map((inc) =>
              inc.id === incidentId
                ? {
                    ...inc,
                    escalatedToChiefWarden: true,
                    status: inc.status === 'REPORTED' ? 'ACTION_REQUIRED' : inc.status,
                    auditTrail: [...inc.auditTrail, { timestamp: now, actor: who, action: `Escalated to Chief Warden: ${reason}` }],
                  }
                : inc,
            ),
            wardenAuditLogs: [makeAudit(who, s.activeWardenRole, 'INCIDENTS', 'ESCALATED_TO_CHIEF', incidentId, reason), ...s.wardenAuditLogs],
          };
        }),

      addBlacklistedVisitor: (v) =>
        set((s) => ({
          blacklistedVisitors: [{ ...v, id: `blv-${Date.now()}`, addedAt: nowStamp().slice(0, 10) }, ...s.blacklistedVisitors],
          wardenAuditLogs: [makeAudit(v.addedBy, s.activeWardenRole, 'VISITOR_DESK', 'BLACKLIST_ADDED', v.phone, `Added ${v.name} to blacklist`), ...s.wardenAuditLogs],
        })),

      removeBlacklistedVisitor: (id) =>
        set((s) => ({
          blacklistedVisitors: s.blacklistedVisitors.filter((b) => b.id !== id),
        })),

      addStaffMember: (member) =>
        set((s) => ({
          staffRoster: [{ ...member, id: `stf-${Date.now()}` }, ...s.staffRoster],
          wardenAuditLogs: [makeAudit(s.activeWardenActor, s.activeWardenRole, 'STAFF_ROSTER', 'ADDED_STAFF', member.name, `${member.roleCategory} (${member.shift})`), ...s.wardenAuditLogs],
        })),

      updateDutyShift: (staffId, shift, attendanceStatus) =>
        set((s) => ({
          staffRoster: s.staffRoster.map((stf) => (stf.id === staffId ? { ...stf, shift, attendanceStatus, onDutyToday: attendanceStatus === 'PRESENT' || attendanceStatus === 'LATE' } : stf)),
          wardenAuditLogs: [makeAudit(s.activeWardenActor, s.activeWardenRole, 'STAFF_ROSTER', 'SHIFT_UPDATED', staffId, `Shift -> ${shift}, Status -> ${attendanceStatus}`), ...s.wardenAuditLogs],
        })),

      saveHandoverNote: (staffId, note) =>
        set((s) => ({
          staffRoster: s.staffRoster.map((stf) => (stf.id === staffId ? { ...stf, handoverNote: note, lastHandoverAt: nowStamp() } : stf)),
          wardenAuditLogs: [makeAudit(s.activeWardenActor, s.activeWardenRole, 'STAFF_ROSTER', 'HANDOVER_LOGGED', staffId, note), ...s.wardenAuditLogs],
        })),

      addMessFeedback: (item) =>
        set((s) => ({
          messOps: {
            ...s.messOps,
            feedbackItems: [{ ...item, id: `mf-${Date.now()}`, submittedAt: nowStamp() }, ...s.messOps.feedbackItems],
          },
        })),

      updateMessMetrics: (patch) =>
        set((s) => ({
          messOps: { ...s.messOps, ...patch },
        })),

      registerAsset: (asset) =>
        set((s) => ({
          assets: [{ ...asset, id: `ast-${Date.now()}` }, ...s.assets],
        })),

      updateAssetCondition: (assetId, condition) =>
        set((s) => ({
          assets: s.assets.map((a) => (a.id === assetId ? { ...a, condition, lastInspected: nowStamp().slice(0, 10) } : a)),
        })),

      postAnnouncement: (a) =>
        set((s) => ({
          announcements: [{ ...a, id: `ann-${Date.now()}`, sentAt: nowStamp(), readCount: 1 }, ...s.announcements],
          wardenAuditLogs: [makeAudit(a.sentBy, s.activeWardenRole, 'ANNOUNCEMENTS', 'PUBLISHED', a.targetBuildingId, a.title), ...s.wardenAuditLogs],
        })),

      startEvacuationDrill: ({ type, buildingId, assemblyPoint }) =>
        set((s) => {
          const b = s.buildings.find((x) => x.id === buildingId);
          const id = `drl-${Date.now()}`;
          const newDrill: EmergencyDrill = {
            id,
            type,
            buildingId,
            buildingName: b?.name || 'All Hostels',
            assemblyPoint,
            conductedAt: nowStamp(),
            durationMinutes: 0,
            totalExpected: b ? b.occupancy : 400,
            accountedCount: 0,
            status: 'IN_PROGRESS',
            checklist: [
              { id: 'dc-1', label: 'Sound campus siren & flash emergency hooters', checked: true },
              { id: 'dc-2', label: 'Cut non-essential corridor HVAC/power mains', checked: false },
              { id: 'dc-3', label: 'Sweep washrooms & locked rooms on all floors', checked: false },
              { id: 'dc-4', label: 'Verify resident roll count at assembly point', checked: false },
            ],
          };
          return {
            drills: [newDrill, ...s.drills],
            wardenAuditLogs: [makeAudit(s.activeWardenActor, s.activeWardenRole, 'EMERGENCY_DRILL', 'STARTED', id, `${type} at ${b?.name}`), ...s.wardenAuditLogs],
          };
        }),

      toggleDrillChecklistItem: (drillId, itemId) =>
        set((s) => ({
          drills: s.drills.map((d) =>
            d.id === drillId ? { ...d, checklist: d.checklist.map((c) => (c.id === itemId ? { ...c, checked: !c.checked } : c)) } : d,
          ),
        })),

      completeEvacuationDrill: (drillId, accountedCount, durationMinutes) =>
        set((s) => ({
          drills: s.drills.map((d) => (d.id === drillId ? { ...d, status: 'COMPLETED', accountedCount, durationMinutes } : d)),
          wardenAuditLogs: [makeAudit(s.activeWardenActor, s.activeWardenRole, 'EMERGENCY_DRILL', 'COMPLETED', drillId, `Accounted ${accountedCount} residents in ${durationMinutes} min`), ...s.wardenAuditLogs],
        })),

      addStudent: (input) => {
        const created: WebCampusStudent = {
          id: input.id || `cstu-${Date.now()}`,
          rollNo: input.rollNo,
          admissionNo: input.admissionNo,
          name: input.name,
          email: input.email,
          stream: (input.stream || 'SCIENCE').trim().toUpperCase(),
          year: input.year || '1st Year',
          classId: input.classId,
          className: input.className,
          section: input.section ? input.section.trim().toUpperCase() : undefined,
          batch: input.batch,
          parentId: input.parentId,
          parentName: input.parentName,
          parentPhone: input.parentPhone,
          isHosteller: Boolean(input.isHosteller),
          buildingId: input.buildingId,
          buildingName: input.buildingName,
          roomNumber: input.roomNumber,
          movementStatus: input.movementStatus || 'INSIDE_CAMPUS',
          attendancePct: input.attendancePct ?? 100,
          cgpa: input.cgpa ?? 8.5,
          feesPaidINR: input.feesPaidINR ?? 0,
          totalFeesINR: input.totalFeesINR ?? 150000,
        };
        set((s) => ({
          students: [created, ...s.students],
          totalStudents: s.students.length + 1,
        }));
        return created;
      },
    }),
    {
      name: 'businessos-web-campus-v1',
      storage: createJSONStorage(() => createBranchScopedStorage('businessos-web-campus-v1')),
      merge: (persistedState: any, currentState: WebCampusState): WebCampusState => {
        if (!persistedState) return currentState;
        const mergedDropdowns: WardenDropdownRegistry = {
          academicYears: persistedState.dropdownOptions?.academicYears ?? INITIAL_WARDEN_DROPDOWNS.academicYears,
          floors: persistedState.dropdownOptions?.floors ?? INITIAL_WARDEN_DROPDOWNS.floors,
          rooms: persistedState.dropdownOptions?.rooms ?? INITIAL_WARDEN_DROPDOWNS.rooms,
          genders: persistedState.dropdownOptions?.genders ?? INITIAL_WARDEN_DROPDOWNS.genders,
          shifts: persistedState.dropdownOptions?.shifts ?? INITIAL_WARDEN_DROPDOWNS.shifts,
          roles: (() => {
            const stored = persistedState.dropdownOptions?.roles ?? INITIAL_WARDEN_DROPDOWNS.roles;
            const byVal = new Set(stored.map((r: any) => r.value));
            const extras = INITIAL_WARDEN_DROPDOWNS.roles.filter((r) => !byVal.has(r.value));
            return [...extras, ...stored];
          })(),
        };
        return {
          ...currentState,
          ...persistedState,
          dropdownOptions: mergedDropdowns,
          wardenRolePermissions: {
            ...DEFAULT_WARDEN_ROLE_PERMISSIONS,
            ...(persistedState.wardenRolePermissions || {}),
          },
        };
      },
    },
  ),
);
registerBranchStore(useWebCampusStore);
