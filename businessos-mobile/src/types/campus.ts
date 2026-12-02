// ===========================================================================
// BusinessOS – Residential College ERP & Campus Management Types
// Indian college context: INR currency, Science/Arts/Commerce streams
// ===========================================================================

// ── Enums ──────────────────────────────────────────────────────────────────

export enum HostelAttendanceSession {
  MORNING = 'MORNING',
  EVENING = 'EVENING',
  NIGHT = 'NIGHT',
}

export enum LeaveType {
  HOME_VISIT = 'HOME_VISIT',
  MEDICAL = 'MEDICAL',
  PERSONAL = 'PERSONAL',
  FESTIVAL = 'FESTIVAL',
  EXAM_PREPARATION = 'EXAM_PREPARATION',
  FAMILY_EMERGENCY = 'FAMILY_EMERGENCY',
  OTHER = 'OTHER',
}

export enum LeaveStatus {
  DRAFT = 'DRAFT',
  SUBMITTED = 'SUBMITTED',
  PARENT_APPROVED = 'PARENT_APPROVED',
  PARENT_REJECTED = 'PARENT_REJECTED',
  WARDEN_APPROVED = 'WARDEN_APPROVED',
  WARDEN_REJECTED = 'WARDEN_REJECTED',
  CANCELLED = 'CANCELLED',
  EXPIRED = 'EXPIRED',
}

export enum GatePassStatus {
  PENDING = 'PENDING',
  ACTIVE = 'ACTIVE',
  USED = 'USED',
  EXPIRED = 'EXPIRED',
  CANCELLED = 'CANCELLED',
}

export enum MovementStatus {
  INSIDE_CAMPUS = 'INSIDE_CAMPUS',
  OUTSIDE_CAMPUS = 'OUTSIDE_CAMPUS',
  ON_LEAVE = 'ON_LEAVE',
  RETURNED = 'RETURNED',
}

export enum ComplaintStatus {
  OPEN = 'OPEN',
  ASSIGNED = 'ASSIGNED',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
}

export enum ComplaintCategory {
  MAINTENANCE = 'MAINTENANCE',
  ELECTRICAL = 'ELECTRICAL',
  PLUMBING = 'PLUMBING',
  CLEANLINESS = 'CLEANLINESS',
  FOOD_QUALITY = 'FOOD_QUALITY',
  SAFETY = 'SAFETY',
  NOISE = 'NOISE',
  ROOMMATE = 'ROOMMATE',
  OTHER = 'OTHER',
}

export enum MealType {
  BREAKFAST = 'BREAKFAST',
  LUNCH = 'LUNCH',
  SNACKS = 'SNACKS',
  DINNER = 'DINNER',
}

export enum HostelType {
  BOYS = 'BOYS',
  GIRLS = 'GIRLS',
  CO_ED = 'CO_ED',
}

export enum RoomType {
  SINGLE = 'SINGLE',
  DOUBLE = 'DOUBLE',
  TRIPLE = 'TRIPLE',
  DORMITORY = 'DORMITORY',
}

export enum StreamType {
  SCIENCE = 'SCIENCE',
  COMMERCE = 'COMMERCE',
  ARTS = 'ARTS',
  ENGINEERING = 'ENGINEERING',
  MANAGEMENT = 'MANAGEMENT',
}

export enum AdmissionStage {
  ENQUIRY = 'ENQUIRY',
  APPLICATION = 'APPLICATION',
  DOCUMENT_VERIFICATION = 'DOCUMENT_VERIFICATION',
  ENTRANCE_TEST = 'ENTRANCE_TEST',
  INTERVIEW = 'INTERVIEW',
  MERIT_LIST = 'MERIT_LIST',
  FEE_PAYMENT = 'FEE_PAYMENT',
  HOSTEL_ALLOTMENT = 'HOSTEL_ALLOTMENT',
  ID_CARD_ISSUED = 'ID_CARD_ISSUED',
  ENROLLED = 'ENROLLED',
}

export enum SecurityAlertType {
  OVERDUE_RETURN = 'OVERDUE_RETURN',
  EXPIRED_PASS = 'EXPIRED_PASS',
  UNAUTHORIZED_EXIT = 'UNAUTHORIZED_EXIT',
  MISSING_STUDENT = 'MISSING_STUDENT',
  VISITOR_OVERSTAY = 'VISITOR_OVERSTAY',
  EMERGENCY = 'EMERGENCY',
}

export enum DayOfWeek {
  MONDAY = 'MONDAY',
  TUESDAY = 'TUESDAY',
  WEDNESDAY = 'WEDNESDAY',
  THURSDAY = 'THURSDAY',
  FRIDAY = 'FRIDAY',
  SATURDAY = 'SATURDAY',
  SUNDAY = 'SUNDAY',
}

// ── Interfaces ─────────────────────────────────────────────────────────────

export interface IHostelBuilding {
  id: string;
  name: string;
  code: string;
  type: HostelType;
  totalFloors: number;
  totalRooms: number;
  occupancy: number;
  capacity: number;
  wardenId: string;
  wardenName: string;
  contactPhone: string;
  address: string;
  facilities: string[];
}

export interface IHostelFloor {
  id: string;
  buildingId: string;
  floorNumber: number;
  label: string;
  totalRooms: number;
  occupiedRooms: number;
}

export interface IHostelRoom {
  id: string;
  buildingId: string;
  floorId: string;
  roomNumber: string;
  roomType: RoomType;
  capacity: number;
  occupants: number;
  occupantIds: string[];
  occupantNames: string[];
  hasAC: boolean;
  hasAttachedBath: boolean;
  monthlyRentINR: number;
  status: 'AVAILABLE' | 'OCCUPIED' | 'FULL' | 'MAINTENANCE' | 'RESERVED';
}

export interface IRoomAllocation {
  id: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  roomId: string;
  roomNumber: string;
  buildingName: string;
  floorLabel: string;
  bedNumber: number;
  allocatedDate: string;
  stream: StreamType;
  year: string;
  parentPhone: string;
}

export interface IHostelAttendanceRecord {
  id: string;
  date: string;
  session: HostelAttendanceSession;
  buildingId: string;
  buildingName: string;
  floorId: string;
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  onLeaveCount: number;
  markedBy: string;
  markedAt: string;
  entries: IHostelAttendanceEntry[];
}

export interface IHostelAttendanceEntry {
  studentId: string;
  studentName: string;
  roomNumber: string;
  status: 'PRESENT' | 'ABSENT' | 'ON_LEAVE' | 'MEDICAL';
}

export interface ILeaveRequest {
  id: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  roomNumber: string;
  buildingName: string;
  parentId: string;
  parentName: string;
  parentPhone: string;
  leaveType: LeaveType;
  reason: string;
  fromDate: string;
  toDate: string;
  destination: string;
  emergencyContact: string;
  status: LeaveStatus;
  submittedAt: string;
  parentActionAt?: string;
  parentRemarks?: string;
  wardenActionAt?: string;
  wardenRemarks?: string;
  gatePassId?: string;
}

export interface IGatePass {
  id: string;
  leaveRequestId: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  photo?: string;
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
  approvedAt: string;
  exitTime?: string;
  returnTime?: string;
  exitVerifiedBy?: string;
  returnVerifiedBy?: string;
}

export interface IStudentMovement {
  id: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  gatePassId?: string;
  movementType: 'EXIT' | 'RETURN';
  timestamp: string;
  verifiedBy: string;
  status: MovementStatus;
  notes?: string;
}

export interface ICampusVisitor {
  id: string;
  name: string;
  phone: string;
  idType: 'AADHAAR' | 'PAN' | 'DRIVING_LICENSE' | 'VOTER_ID' | 'PASSPORT';
  idNumber: string;
  photo?: string;
  purpose: string;
  personToMeet: string;
  department: string;
  vehicleNumber?: string;
  entryTime: string;
  exitTime?: string;
  status: 'INSIDE' | 'EXITED';
  passNumber: string;
  verifiedBy: string;
}

export interface IMessMenu {
  id: string;
  day: DayOfWeek;
  date: string;
  meals: IMessMeal[];
}

export interface IMessMeal {
  type: MealType;
  items: string[];
  timing: string;
  expectedCount: number;
  actualCount?: number;
  specialNote?: string;
}

export interface IHostelComplaint {
  id: string;
  studentId: string;
  studentName: string;
  roomNumber: string;
  buildingName: string;
  category: ComplaintCategory;
  title: string;
  description: string;
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  status: ComplaintStatus;
  assignedTo?: string;
  submittedAt: string;
  resolvedAt?: string;
  resolution?: string;
}

export interface IEmergencyAlert {
  id: string;
  type: SecurityAlertType;
  title: string;
  description: string;
  studentId?: string;
  studentName?: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  raisedAt: string;
  raisedBy: string;
  resolvedAt?: string;
  status: 'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED';
}

export interface ICampusStudent {
  id: string;
  rollNo: string;
  admissionNo: string;
  name: string;
  email: string;
  phone: string;
  photo?: string;
  dateOfBirth: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  bloodGroup: string;
  stream: StreamType;
  year: string;
  section: string;
  batch: string;
  parentId: string;
  parentName: string;
  parentPhone: string;
  parentEmail: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  hostelBuildingId?: string;
  hostelRoomId?: string;
  roomNumber?: string;
  buildingName?: string;
  isHosteller: boolean;
  movementStatus: MovementStatus;
  attendancePct: number;
  cgpa: number;
  feesPaidINR: number;
  totalFeesINR: number;
  feeStatus: 'PAID' | 'PARTIAL' | 'PENDING' | 'OVERDUE';
  admissionStage: AdmissionStage;
  admissionDate: string;
  isActive: boolean;
}

export interface ICampusTeacher {
  id: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  qualification: string;
  specialization: string;
  assignedClasses: string[];
  isClassTeacher: boolean;
  classTeacherOf?: string;
  experience: number;
  rating: number;
}

export interface IExamResult {
  id: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  examName: string;
  subjects: ISubjectResult[];
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  grade: string;
  rank?: number;
  semester: string;
  publishedDate: string;
}

export interface ISubjectResult {
  code: string;
  name: string;
  maxMarks: number;
  obtainedMarks: number;
  grade: string;
  credits: number;
  gradePoints: number;
}

export interface IFeeTransaction {
  id: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  feeType: string;
  amountINR: number;
  paidAmountINR: number;
  dueDate: string;
  paidDate?: string;
  mode?: 'UPI' | 'CARD' | 'CASH' | 'NET_BANKING' | 'CHEQUE' | 'DD';
  receiptNo?: string;
  status: 'PAID' | 'PARTIAL' | 'PENDING' | 'OVERDUE';
  semester: string;
}

export interface ITimetableSlot {
  id: string;
  day: DayOfWeek;
  periodNumber: number;
  startTime: string;
  endTime: string;
  subjectCode: string;
  subjectName: string;
  teacherName: string;
  room: string;
  batch: string;
  section: string;
}

export interface IAssignment {
  id: string;
  title: string;
  subjectCode: string;
  subjectName: string;
  teacherName: string;
  batch: string;
  section: string;
  maxMarks: number;
  dueDate: string;
  instructions: string;
  submittedCount: number;
  totalStudents: number;
  status: 'ACTIVE' | 'CLOSED' | 'GRADED';
}
