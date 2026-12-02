export type AcademicYearOption = string;
export type DateRangeFilter = 'TODAY' | '7D' | '30D' | 'SEMESTER';
export type ShiftFilter = string;

export interface CampusDropdownOption {
  id: string;
  value: string;
  label: string;
  isSystem?: boolean;
}

export type CampusDropdownCategory =
  | 'academicYears'
  | 'floors'
  | 'rooms'
  | 'genders'
  | 'shifts'
  | 'roles';

export interface WardenDropdownRegistry {
  academicYears: CampusDropdownOption[];
  floors: CampusDropdownOption[];
  rooms: CampusDropdownOption[];
  genders: CampusDropdownOption[];
  shifts: CampusDropdownOption[];
  roles: CampusDropdownOption[];
}

export interface WardenDashboardFilters {
  academicYear: AcademicYearOption;
  buildingId: string;
  floor: number | 'ALL';
  roomNumber: string;
  gender: string;
  wardenName: string;
  dateRange: DateRangeFilter;
  shift: ShiftFilter;
}

export type RollCallStudentStatus =
  | 'PRESENT'
  | 'ABSENT'
  | 'APPROVED_LEAVE'
  | 'MEDICAL_LEAVE'
  | 'OUTSIDE_CAMPUS'
  | 'NOT_VERIFIED'
  | 'LATE_ARRIVAL';

export interface WebRollCallEntry {
  studentId: string;
  studentName: string;
  rollNo: string;
  roomNumber: string;
  status: RollCallStudentStatus;
  note?: string;
}

export type InspectionType =
  | 'DAILY_ROOM'
  | 'WEEKLY_HOSTEL'
  | 'HYGIENE_SANITATION'
  | 'ELECTRICAL_SAFETY'
  | 'FIRE_SAFETY'
  | 'WATER_PLUMBING'
  | 'WASHROOM_CLEANLINESS'
  | 'COMMON_AREA'
  | 'SURPRISE_INSPECTION';

export type InspectionStatus =
  | 'SCHEDULED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'VIOLATION_FLAGGED'
  | 'VERIFIED_CLOSED';

export interface InspectionChecklistTemplate {
  id: string;
  name: string;
  type: InspectionType;
  items: { id: string; label: string; category: string; critical: boolean }[];
}

export interface HostelInspection {
  id: string;
  title: string;
  type: InspectionType;
  buildingId: string;
  buildingName: string;
  floor: number;
  roomNumber: string;
  inspectorName: string;
  assignedTo: string;
  scheduledDate: string;
  completedAt?: string;
  verifiedBy?: string;
  status: InspectionStatus;
  scorePct: number;
  items: { id: string; label: string; result: 'PASS' | 'FAIL' | 'NA'; note?: string }[];
  violations: string[];
  linkedComplaintIds: string[];
}

export type WelfareReferralType =
  | 'MEDICAL_ATTENTION'
  | 'COUNSELLOR_REFERRAL'
  | 'ACADEMIC_STRESS'
  | 'HOMESICKNESS'
  | 'ROOMMATE_CONFLICT'
  | 'FAMILY_SUPPORT';

export interface WelfareCase {
  id: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  buildingId: string;
  buildingName: string;
  roomNumber: string;
  referralType: WelfareReferralType;
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH';
  status: 'OPEN' | 'IN_COUNSELLING' | 'FOLLOW_UP' | 'CLOSED';
  assignedCounsellor: string;
  createdAt: string;
  lastFollowUp: string;
  parentNotified: boolean;
  confidentialNotes: string;
  actionPlan: string;
}

export type IncidentType =
  | 'DAMAGE_TO_PROPERTY'
  | 'CURFEW_VIOLATION'
  | 'UNAUTHORIZED_GUEST'
  | 'RAGGING'
  | 'BULLYING'
  | 'FIGHTING'
  | 'PROHIBITED_ITEM'
  | 'NOISE_DISRUPTION'
  | 'THEFT'
  | 'SECURITY_BREACH'
  | 'MEDICAL_EMERGENCY'
  | 'SAFETY_INCIDENT';

export type IncidentStatus =
  | 'REPORTED'
  | 'UNDER_REVIEW'
  | 'ASSIGNED'
  | 'INVESTIGATION'
  | 'ACTION_REQUIRED'
  | 'RESOLVED'
  | 'CLOSED';

export interface HostelIncident {
  id: string;
  type: IncidentType;
  title: string;
  buildingId: string;
  buildingName: string;
  roomNumber: string;
  reportedAt: string;
  reportedBy: string;
  involvedStudents: string[];
  witnesses: string[];
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  status: IncidentStatus;
  assignedInvestigator: string;
  immediateAction: string;
  escalatedToChiefWarden: boolean;
  auditTrail: { timestamp: string; actor: string; action: string }[];
}

export interface BlacklistedVisitor {
  id: string;
  name: string;
  phone: string;
  idNumber: string;
  reason: string;
  addedAt: string;
  addedBy: string;
}

export type StaffCategory =
  | 'CHIEF_WARDEN'
  | 'HOSTEL_WARDEN'
  | 'ASSISTANT_WARDEN'
  | 'HOSTEL_SUPERVISOR'
  | 'SECURITY_GUARD'
  | 'CLEANING_STAFF'
  | 'MAINTENANCE_TECHNICIAN'
  | 'MEDICAL_FIRST_AID';

export interface HostelStaffMember {
  id: string;
  name: string;
  roleCategory: StaffCategory;
  phone: string;
  buildingId: string;
  buildingName: string;
  shift: string;
  weeklyOff: string;
  onDutyToday: boolean;
  attendanceStatus: 'PRESENT' | 'LATE' | 'WEEKLY_OFF' | 'ABSENT';
  isEscalationContact: boolean;
  handoverNote?: string;
  lastHandoverAt?: string;
}

export interface DietaryAlert {
  id: string;
  studentId: string;
  studentName: string;
  roomNumber: string;
  allergyOrDiet: string;
  severity: 'SEVERE_ALLERGY' | 'MODERATE' | 'PREFERENCE';
  medicalVerified: boolean;
}

export interface MessFeedbackItem {
  id: string;
  studentName: string;
  meal: string;
  rating: number;
  comment: string;
  submittedAt: string;
}

export interface MessOpsState {
  hygieneScorePct: number;
  kitchenInspectionStatus: 'PASSED' | 'NEEDS_ATTENTION';
  wastageKgToday: number;
  cancelledMealsCount: number;
  dietaryAlerts: DietaryAlert[];
  feedbackItems: MessFeedbackItem[];
}

export interface HostelAsset {
  id: string;
  code: string;
  name: string;
  category:
    | 'BED'
    | 'MATTRESS'
    | 'STUDY_TABLE'
    | 'CHAIR'
    | 'LOCKER'
    | 'FAN_AC'
    | 'FIRE_EXTINGUISHER'
    | 'WATER_PURIFIER'
    | 'CCTV_CAMERA';
  buildingId: string;
  buildingName: string;
  roomNumber: string;
  condition: 'GOOD' | 'NEEDS_REPAIR' | 'DAMAGED' | 'REPLACED';
  lastInspected: string;
}

export interface HostelAnnouncement {
  id: string;
  title: string;
  message: string;
  targetBuildingId: string;
  targetFloor?: number;
  channels: ('IN_APP' | 'WHATSAPP' | 'NOTICE_BOARD')[];
  sentBy: string;
  sentAt: string;
  totalRecipients: number;
  readCount: number;
}

export interface EmergencyDrill {
  id: string;
  type: 'FIRE_DRILL' | 'EVACUATION' | 'EARTHQUAKE' | 'NIGHT_LOCKDOWN';
  buildingId: string;
  buildingName: string;
  assemblyPoint: string;
  conductedAt: string;
  durationMinutes: number;
  totalExpected: number;
  accountedCount: number;
  status: 'COMPLETED' | 'IN_PROGRESS';
  checklist: { id: string; label: string; checked: boolean }[];
}

export type WardenRole =
  | 'OWNER'
  | 'PRINCIPAL'
  | 'CHIEF_WARDEN'
  | 'HOSTEL_WARDEN'
  | 'ASSISTANT_WARDEN'
  | 'SECURITY_GUARD'
  | 'HOSTEL_SUPERVISOR'
  | 'COLLEGE_ADMIN'
  | (string & {});

export type WardenPermission =
  | 'VIEW_WELFARE_NOTES'
  | 'MANAGE_INCIDENTS'
  | 'ESCALATE_INCIDENTS'
  | 'APPROVE_OUTING'
  | 'REVOKE_QR'
  | 'MANUAL_MOVEMENT_CORRECTION'
  | 'TRANSFER_ROOMS'
  | 'MANAGE_MAINTENANCE_BUDGET'
  | 'MANAGE_RBAC'
  | 'MANAGE_ROSTER'
  | 'TRIGGER_EMERGENCY_DRILL';

export interface WardenAuditLog {
  id: string;
  timestamp: string;
  actor: string;
  actorRole: WardenRole;
  module: string;
  action: string;
  targetId: string;
  details: string;
}

const ALL_WARDEN_PERMS: WardenPermission[] = [
  'VIEW_WELFARE_NOTES',
  'MANAGE_INCIDENTS',
  'ESCALATE_INCIDENTS',
  'APPROVE_OUTING',
  'REVOKE_QR',
  'MANUAL_MOVEMENT_CORRECTION',
  'TRANSFER_ROOMS',
  'MANAGE_MAINTENANCE_BUDGET',
  'MANAGE_RBAC',
  'MANAGE_ROSTER',
  'TRIGGER_EMERGENCY_DRILL',
];

export const DEFAULT_WARDEN_ROLE_PERMISSIONS: Record<string, WardenPermission[]> = {
  OWNER: [...ALL_WARDEN_PERMS],
  PRINCIPAL: [...ALL_WARDEN_PERMS],
  CHIEF_WARDEN: [...ALL_WARDEN_PERMS],
  COLLEGE_ADMIN: [...ALL_WARDEN_PERMS],
  HOSTEL_WARDEN: [
    'MANAGE_INCIDENTS',
    'ESCALATE_INCIDENTS',
    'APPROVE_OUTING',
    'REVOKE_QR',
    'MANUAL_MOVEMENT_CORRECTION',
    'TRANSFER_ROOMS',
    'MANAGE_MAINTENANCE_BUDGET',
    'MANAGE_ROSTER',
    'TRIGGER_EMERGENCY_DRILL',
  ],
  ASSISTANT_WARDEN: [
    'APPROVE_OUTING',
    'TRANSFER_ROOMS',
    'MANAGE_INCIDENTS',
  ],
  HOSTEL_SUPERVISOR: [
    'TRANSFER_ROOMS',
    'MANAGE_MAINTENANCE_BUDGET',
    'MANAGE_ROSTER',
  ],
  SECURITY_GUARD: [
    'REVOKE_QR',
    'TRIGGER_EMERGENCY_DRILL',
  ],
};

export function hasWardenPermission(
  role: WardenRole,
  permission: WardenPermission,
  matrix: Record<string, WardenPermission[]> = DEFAULT_WARDEN_ROLE_PERMISSIONS,
): boolean {
  if (role === 'OWNER' || role === 'PRINCIPAL' || role === 'COLLEGE_ADMIN') {
    const configured = matrix[role];
    return configured ? configured.includes(permission) : true;
  }
  return (matrix[role] || []).includes(permission);
}

export const INITIAL_WARDEN_DROPDOWNS: WardenDropdownRegistry = {
  academicYears: [
    { id: 'opt-ay-2627', value: '2026-27', label: 'AY 2026-27', isSystem: true },
    { id: 'opt-ay-2526', value: '2025-26', label: 'AY 2025-26', isSystem: true },
  ],
  floors: [
    { id: 'opt-fl-1', value: '1', label: 'Floor 1', isSystem: true },
    { id: 'opt-fl-2', value: '2', label: 'Floor 2', isSystem: true },
    { id: 'opt-fl-3', value: '3', label: 'Floor 3', isSystem: true },
    { id: 'opt-fl-4', value: '4', label: 'Floor 4', isSystem: true },
    { id: 'opt-fl-5', value: '5', label: 'Floor 5', isSystem: true },
  ],
  rooms: [
    { id: 'opt-rm-101', value: '101', label: 'Room 101' },
    { id: 'opt-rm-102', value: '102', label: 'Room 102' },
    { id: 'opt-rm-103', value: '103', label: 'Room 103' },
    { id: 'opt-rm-104', value: '104', label: 'Room 104' },
    { id: 'opt-rm-201', value: '201', label: 'Room 201' },
    { id: 'opt-rm-205', value: '205', label: 'Room 205' },
  ],
  genders: [
    { id: 'opt-g-boys', value: 'BOYS', label: 'Boys Blocks', isSystem: true },
    { id: 'opt-g-girls', value: 'GIRLS', label: 'Girls Blocks', isSystem: true },
  ],
  shifts: [
    { id: 'opt-sh-m', value: 'MORNING', label: 'Morning Shift', isSystem: true },
    { id: 'opt-sh-e', value: 'EVENING', label: 'Evening Shift', isSystem: true },
    { id: 'opt-sh-n', value: 'NIGHT', label: 'Night Shift', isSystem: true },
  ],
  roles: [
    { id: 'opt-r-owner', value: 'OWNER', label: 'Owner / Trustee', isSystem: true },
    { id: 'opt-r-prin', value: 'PRINCIPAL', label: 'Principal / Admin', isSystem: true },
    { id: 'opt-r-chief', value: 'CHIEF_WARDEN', label: 'Chief Warden', isSystem: true },
    { id: 'opt-r-ward', value: 'HOSTEL_WARDEN', label: 'Hostel Warden', isSystem: true },
    { id: 'opt-r-asst', value: 'ASSISTANT_WARDEN', label: 'Asst. Warden', isSystem: true },
    { id: 'opt-r-sup', value: 'HOSTEL_SUPERVISOR', label: 'Supervisor', isSystem: true },
    { id: 'opt-r-sec', value: 'SECURITY_GUARD', label: 'Security Guard', isSystem: true },
    { id: 'opt-r-adm', value: 'COLLEGE_ADMIN', label: 'College Admin', isSystem: true },
  ],
};

export const DEFAULT_WARDEN_FILTERS: WardenDashboardFilters = {
  academicYear: '2026-27',
  buildingId: 'ALL',
  floor: 'ALL',
  roomNumber: '',
  gender: 'ALL',
  wardenName: 'ALL',
  dateRange: 'TODAY',
  shift: 'ALL',
};

export const INITIAL_CHECKLIST_TEMPLATES: InspectionChecklistTemplate[] = [
  {
    id: 'chk-tpl-1',
    name: 'Daily Room Hygiene & Safety Checklist',
    type: 'DAILY_ROOM',
    items: [
      { id: 'ci-1', label: 'Floor swept & mopped, zero food waste', category: 'Hygiene', critical: false },
      { id: 'ci-2', label: 'Electrical sockets & study lamps intact', category: 'Electrical', critical: true },
      { id: 'ci-3', label: 'Window latch & door lock functional', category: 'Security', critical: true },
      { id: 'ci-4', label: 'RO drinking bottle rack clean', category: 'Water', critical: false },
    ],
  },
  {
    id: 'chk-tpl-2',
    name: 'Fire & Emergency Exit Compliance',
    type: 'FIRE_SAFETY',
    items: [
      { id: 'ci-5', label: 'ABC fire extinguisher pressure gauge green', category: 'Fire', critical: true },
      { id: 'ci-6', label: 'Corridor emergency exit unblocked', category: 'Safety', critical: true },
      { id: 'ci-7', label: 'Smoke detector LED active', category: 'Fire', critical: true },
    ],
  },
  {
    id: 'chk-tpl-3',
    name: 'Washroom & Plumbing Sanitation Audit',
    type: 'WASHROOM_CLEANLINESS',
    items: [
      { id: 'ci-8', label: 'No leaking taps or flush cisterns', category: 'Plumbing', critical: false },
      { id: 'ci-9', label: 'Exhaust fan & corridor drainage clear', category: 'Sanitation', critical: true },
    ],
  },
];

export const INITIAL_INSPECTIONS: HostelInspection[] = [
  {
    id: 'ins-1',
    title: 'Morning Wing Audit — Floor 1',
    type: 'DAILY_ROOM',
    buildingId: 'hb-1',
    buildingName: 'Vivekananda Hostel',
    floor: 1,
    roomNumber: '101',
    inspectorName: 'Dr. Ramesh Chandra',
    assignedTo: 'Suresh Nair (Supervisor)',
    scheduledDate: '2026-11-28',
    completedAt: '2026-11-28 08:20',
    status: 'VIOLATION_FLAGGED',
    scorePct: 75,
    items: [
      { id: 'ci-1', label: 'Floor swept & mopped', result: 'PASS' },
      { id: 'ci-2', label: 'Electrical sockets intact', result: 'PASS' },
      { id: 'ci-3', label: 'Window latch & door lock', result: 'FAIL', note: 'Main bolt loose; repair needed' },
      { id: 'ci-4', label: 'Drinking water station clean', result: 'PASS' },
    ],
    violations: ['Room 101 main door bolt loose'],
    linkedComplaintIds: ['hc-1'],
  },
  {
    id: 'ins-2',
    title: 'Girls Block Corridor Fire & Lighting Check',
    type: 'FIRE_SAFETY',
    buildingId: 'hb-4',
    buildingName: 'Sarojini Hostel',
    floor: 1,
    roomNumber: '103',
    inspectorName: 'Dr. Sunita Devi',
    assignedTo: 'Kavita Rao (Asst. Warden)',
    scheduledDate: '2026-11-28',
    status: 'IN_PROGRESS',
    scorePct: 67,
    items: [
      { id: 'ci-5', label: 'ABC fire extinguisher pressure green', result: 'PASS' },
      { id: 'ci-6', label: 'Corridor emergency lighting operational', result: 'FAIL', note: 'Tube light ballast fused near 103' },
      { id: 'ci-7', label: 'Smoke detector LED active', result: 'PASS' },
    ],
    violations: ['Corridor emergency lighting dark near Room 103'],
    linkedComplaintIds: ['hc-2'],
  },
  {
    id: 'ins-3',
    title: 'Weekly Washroom & Water Purifier Hygiene',
    type: 'HYGIENE_SANITATION',
    buildingId: 'hb-2',
    buildingName: 'Tagore Hostel',
    floor: 2,
    roomNumber: '204',
    inspectorName: 'Dr. Ramesh Chandra',
    assignedTo: 'Mahesh Yadav (Cleaning)',
    scheduledDate: '2026-11-27',
    completedAt: '2026-11-27 17:10',
    verifiedBy: 'Dr. Ramesh Chandra',
    status: 'VERIFIED_CLOSED',
    scorePct: 100,
    items: [
      { id: 'ci-8', label: 'No leaking taps or flush cisterns', result: 'PASS' },
      { id: 'ci-9', label: 'Exhaust fan & drainage clear', result: 'PASS' },
    ],
    violations: [],
    linkedComplaintIds: [],
  },
];

export const INITIAL_WELFARE_CASES: WelfareCase[] = [
  {
    id: 'wf-1',
    studentId: 'cstu-7',
    studentName: 'Vihaan Mehta',
    rollNo: 'SCI-24-007',
    buildingId: 'hb-3',
    buildingName: 'Kalam Hostel',
    roomNumber: '107',
    referralType: 'ACADEMIC_STRESS',
    riskLevel: 'MODERATE',
    status: 'IN_COUNSELLING',
    assignedCounsellor: 'Dr. Anjali Rao (Campus Counsellor)',
    createdAt: '2026-11-24',
    lastFollowUp: '2026-11-27',
    parentNotified: false,
    confidentialNotes: '1st year Science student reported exam anxiety before mid-semesters. Attending bi-weekly sessions; sleeping schedule stabilized.',
    actionPlan: 'Weekly 1:1 check-in with counsellor + quiet study bay access approved.',
  },
  {
    id: 'wf-2',
    studentId: 'cstu-4',
    studentName: 'Aanya Singh',
    rollNo: 'SCI-24-004',
    buildingId: 'hb-4',
    buildingName: 'Sarojini Hostel',
    roomNumber: '104',
    referralType: 'HOMESICKNESS',
    riskLevel: 'LOW',
    status: 'FOLLOW_UP',
    assignedCounsellor: 'Dr. Sunita Devi & Counsellor',
    createdAt: '2026-11-20',
    lastFollowUp: '2026-11-26',
    parentNotified: true,
    confidentialNotes: 'First term away from home; encouraged peer study group and weekend parent video check-in.',
    actionPlan: 'Floor mentor paired; parent update shared via consent.',
  },
];

export const INITIAL_INCIDENTS: HostelIncident[] = [
  {
    id: 'inc-1',
    type: 'CURFEW_VIOLATION',
    title: 'Late gate entry past 9:30 PM hostel curfew',
    buildingId: 'hb-1',
    buildingName: 'Vivekananda Hostel',
    roomNumber: '205',
    reportedAt: '2026-11-27 22:05',
    reportedBy: 'Raju Singh (Night Watchman)',
    involvedStudents: ['Arjun Gupta (SCI-24-009)'],
    witnesses: ['Gate Duty Watchman', 'Wing Prefect'],
    severity: 'MEDIUM',
    status: 'INVESTIGATION',
    assignedInvestigator: 'Dr. Ramesh Chandra',
    immediateAction: 'Student escorted safely to room; warning notice scheduled.',
    escalatedToChiefWarden: false,
    auditTrail: [
      { timestamp: '2026-11-27 22:05', actor: 'Raju Singh', action: 'Incident logged at Main Gate' },
      { timestamp: '2026-11-27 22:20', actor: 'Dr. Ramesh Chandra', action: 'Moved to Investigation; parent intimation drafted' },
    ],
  },
  {
    id: 'inc-2',
    type: 'SAFETY_INCIDENT',
    title: 'Unauthorized electrical heater found during wing round',
    buildingId: 'hb-2',
    buildingName: 'Tagore Hostel',
    roomNumber: '302',
    reportedAt: '2026-11-28 07:45',
    reportedBy: 'Suresh Nair (Supervisor)',
    involvedStudents: ['Kabir Das (COM-24-012)'],
    witnesses: ['Floor Monitor Room 301'],
    severity: 'HIGH',
    status: 'ACTION_REQUIRED',
    assignedInvestigator: 'Chief Warden Desk',
    immediateAction: 'Appliance confiscated and logged in asset vault; breaker tested.',
    escalatedToChiefWarden: true,
    auditTrail: [
      { timestamp: '2026-11-28 07:45', actor: 'Suresh Nair', action: 'Reported high-load hazard' },
      { timestamp: '2026-11-28 08:10', actor: 'Dr. Ramesh Chandra', action: 'Escalated to Chief Warden for undertaking bond' },
    ],
  },
];

export const INITIAL_BLACKLISTED_VISITORS: BlacklistedVisitor[] = [
  {
    id: 'blv-1',
    name: 'Vikram Solanki',
    phone: '+91 9900112233',
    idNumber: '9876-4321-1100',
    reason: 'Repeated unauthorized entry attempt near girls block boundary (Oct 2026)',
    addedAt: '2026-10-18',
    addedBy: 'Chief Warden & Security Lead',
  },
];

export const INITIAL_STAFF_ROSTER: HostelStaffMember[] = [
  {
    id: 'stf-1',
    name: 'Dr. Ramesh Chandra',
    roleCategory: 'CHIEF_WARDEN',
    phone: '+91 9876543210',
    buildingId: 'hb-1',
    buildingName: 'Vivekananda Hostel',
    shift: 'MORNING',
    weeklyOff: 'Sunday',
    onDutyToday: true,
    attendanceStatus: 'PRESENT',
    isEscalationContact: true,
    handoverNote: 'Watch overdue return for Saanvi Patel (COM-24-002); Room 101 lock repair pending.',
    lastHandoverAt: '2026-11-28 08:00',
  },
  {
    id: 'stf-2',
    name: 'Dr. Sunita Devi',
    roleCategory: 'HOSTEL_WARDEN',
    phone: '+91 9876543213',
    buildingId: 'hb-4',
    buildingName: 'Sarojini Hostel',
    shift: 'MORNING',
    weeklyOff: 'Sunday',
    onDutyToday: true,
    attendanceStatus: 'PRESENT',
    isEscalationContact: true,
    handoverNote: 'Corridor emergency light near Room 103 marked Critical.',
    lastHandoverAt: '2026-11-28 08:15',
  },
  {
    id: 'stf-3',
    name: 'Raju Singh',
    roleCategory: 'SECURITY_GUARD',
    phone: '+91 9845001122',
    buildingId: 'hb-1',
    buildingName: 'Main Gate & Vivekananda',
    shift: 'EVENING',
    weeklyOff: 'Wednesday',
    onDutyToday: true,
    attendanceStatus: 'PRESENT',
    isEscalationContact: false,
    handoverNote: 'QR scanner sync healthy; visitor VP-2026-001 still inside campus.',
    lastHandoverAt: '2026-11-28 14:00',
  },
  {
    id: 'stf-4',
    name: 'Kavita Rao',
    roleCategory: 'ASSISTANT_WARDEN',
    phone: '+91 9845001133',
    buildingId: 'hb-4',
    buildingName: 'Sarojini Hostel',
    shift: 'NIGHT',
    weeklyOff: 'Tuesday',
    onDutyToday: true,
    attendanceStatus: 'PRESENT',
    isEscalationContact: true,
  },
  {
    id: 'stf-5',
    name: 'Mahesh Yadav',
    roleCategory: 'CLEANING_STAFF',
    phone: '+91 9845001144',
    buildingId: 'hb-2',
    buildingName: 'Tagore Hostel',
    shift: 'MORNING',
    weeklyOff: 'Monday',
    onDutyToday: true,
    attendanceStatus: 'PRESENT',
    isEscalationContact: false,
  },
  {
    id: 'stf-6',
    name: 'Sister Mercy George',
    roleCategory: 'MEDICAL_FIRST_AID',
    phone: '+91 9845001155',
    buildingId: 'hb-3',
    buildingName: 'Kalam Hostel / Infirmary',
    shift: 'NIGHT',
    weeklyOff: 'Thursday',
    onDutyToday: true,
    attendanceStatus: 'PRESENT',
    isEscalationContact: true,
  },
];

export const INITIAL_MESS_OPS: MessOpsState = {
  hygieneScorePct: 94,
  kitchenInspectionStatus: 'PASSED',
  wastageKgToday: 6.4,
  cancelledMealsCount: 14,
  dietaryAlerts: [
    { id: 'da-1', studentId: 'cstu-1', studentName: 'Aarav Sharma', roomNumber: '101', allergyOrDiet: 'Severe Peanut & Tree Nut Allergy', severity: 'SEVERE_ALLERGY', medicalVerified: true },
    { id: 'da-2', studentId: 'cstu-6', studentName: 'Diya Kulkarni', roomNumber: '102', allergyOrDiet: 'Lactose Intolerant (Soy Milk Sub)', severity: 'MODERATE', medicalVerified: true },
    { id: 'da-3', studentId: 'cstu-8', studentName: 'Ananya Joshi', roomNumber: '104', allergyOrDiet: 'Jain Pure Veg (No Onion/Garlic)', severity: 'PREFERENCE', medicalVerified: false },
  ],
  feedbackItems: [
    { id: 'mf-1', studentName: 'Vivaan Verma', meal: 'Breakfast', rating: 5, comment: 'Idli sambar hot and hygienic today.', submittedAt: '2026-11-28 09:15' },
    { id: 'mf-2', studentName: 'Riya Patel', meal: 'Dinner (Prev)', rating: 4, comment: 'Rajma well cooked; chapati counter slightly slow.', submittedAt: '2026-11-27 21:05' },
  ],
};

export const INITIAL_ASSETS: HostelAsset[] = [
  { id: 'ast-1', code: 'AST-VH-FE-01', name: 'ABC 6kg Fire Extinguisher (Floor 1)', category: 'FIRE_EXTINGUISHER', buildingId: 'hb-1', buildingName: 'Vivekananda Hostel', roomNumber: 'Corridor-1', condition: 'GOOD', lastInspected: '2026-11-25' },
  { id: 'ast-2', code: 'AST-SH-CC-04', name: 'Corridor Dome CCTV Cam #4', category: 'CCTV_CAMERA', buildingId: 'hb-4', buildingName: 'Sarojini Hostel', roomNumber: 'Corridor-1', condition: 'GOOD', lastInspected: '2026-11-26' },
  { id: 'ast-3', code: 'AST-VH-WP-02', name: 'Commercial 50L UV+RO Purifier', category: 'WATER_PURIFIER', buildingId: 'hb-1', buildingName: 'Vivekananda Hostel', roomNumber: 'Floor-2 Wing', condition: 'GOOD', lastInspected: '2026-11-24' },
  { id: 'ast-4', code: 'AST-TH-FN-18', name: 'Ceiling Fan & Regulator Set (Rm 202)', category: 'FAN_AC', buildingId: 'hb-2', buildingName: 'Tagore Hostel', roomNumber: '202', condition: 'NEEDS_REPAIR', lastInspected: '2026-11-27' },
  { id: 'ast-5', code: 'AST-KH-BD-44', name: 'Steel Bunk Bed Frame #44', category: 'BED', buildingId: 'hb-3', buildingName: 'Kalam Hostel', roomNumber: '102', condition: 'GOOD', lastInspected: '2026-11-20' },
];

export const INITIAL_ANNOUNCEMENTS: HostelAnnouncement[] = [
  {
    id: 'ann-1',
    title: 'Night Roll Call Biometric & Warden Round at 9:30 PM',
    message: 'All hostellers across Vivekananda, Tagore, Kalam, and Sarojini blocks must remain in allotted rooms for the 9:30 PM physical verification round.',
    targetBuildingId: 'ALL',
    channels: ['IN_APP', 'WHATSAPP', 'NOTICE_BOARD'],
    sentBy: 'Dr. Ramesh Chandra (Chief Warden)',
    sentAt: '2026-11-28 16:30',
    totalRecipients: 400,
    readCount: 364,
  },
];

export const INITIAL_DRILLS: EmergencyDrill[] = [
  {
    id: 'drl-1',
    type: 'FIRE_DRILL',
    buildingId: 'hb-1',
    buildingName: 'Vivekananda Hostel',
    assemblyPoint: 'Main Athletics Quadrangle — North Lawn',
    conductedAt: '2026-11-15 11:00',
    durationMinutes: 6,
    totalExpected: 184,
    accountedCount: 184,
    status: 'COMPLETED',
    checklist: [
      { id: 'dc-1', label: 'Fire alarm hooter & strobe tested across 5 floors', checked: true },
      { id: 'dc-2', label: 'All stairwells evacuated cleanly without lift usage', checked: true },
      { id: 'dc-3', label: 'Room sweep completed by floor wardens', checked: true },
      { id: 'dc-4', label: '100% resident headcount verified at assembly point', checked: true },
    ],
  },
];

export const INITIAL_AUDIT_LOGS: WardenAuditLog[] = [
  { id: 'aud-1', timestamp: '2026-11-28 08:20', actor: 'Dr. Ramesh Chandra', actorRole: 'CHIEF_WARDEN', module: 'INSPECTIONS', action: 'FLAGGED_VIOLATION', targetId: 'ins-1', details: 'Flagged loose door bolt in VH-101; linked maintenance hc-1.' },
  { id: 'aud-2', timestamp: '2026-11-27 22:20', actor: 'Dr. Ramesh Chandra', actorRole: 'CHIEF_WARDEN', module: 'INCIDENTS', action: 'ASSIGNED_INVESTIGATOR', targetId: 'inc-1', details: 'Started curfew late-entry investigation for SCI-24-009.' },
  { id: 'aud-3', timestamp: '2026-11-26 08:15', actor: 'Raju Singh', actorRole: 'SECURITY_GUARD', module: 'GATE_PASS', action: 'EXIT_VERIFIED', targetId: 'gp-2', details: 'Verified exit QR pass BOS-GP-SAANVI-COM24002 for Saanvi Patel.' },
];
