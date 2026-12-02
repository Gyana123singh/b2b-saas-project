// ===========================================================================
// BusinessOS – Residential College Campus Mock Data
// 500 students with Indian names, INR currency, Science/Arts/Commerce streams
// ===========================================================================

import {
  AdmissionStage,
  ComplaintCategory,
  ComplaintStatus,
  DayOfWeek,
  GatePassStatus,
  HostelAttendanceSession,
  HostelType,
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
  IMessMeal,
  IRoomAllocation,
  IStudentMovement,
  ITimetableSlot,
  IAssignment,
  LeaveStatus,
  LeaveType,
  MealType,
  MovementStatus,
  RoomType,
  SecurityAlertType,
  StreamType,
} from '@/types/campus';

// ── Helpers ────────────────────────────────────────────────────────────────

const INDIAN_FIRST_NAMES_M = [
  'Aarav','Vivaan','Aditya','Vihaan','Arjun','Reyansh','Sai','Ayaan','Krishna','Ishaan',
  'Shaurya','Atharv','Advait','Dhruv','Kabir','Ritvik','Aarush','Kian','Darsh','Pranav',
  'Rudra','Arnav','Samar','Yash','Rohan','Dev','Harsh','Rahul','Nikhil','Ankit',
  'Aman','Kunal','Varun','Siddharth','Kartik','Manan','Aryan','Tanmay','Parth','Rishabh',
  'Tushar','Shivam','Gaurav','Abhishek','Ravi','Suresh','Mahesh','Prakash','Vikram','Ajay',
  'Deepak','Naveen','Ashwin','Lokesh','Surya','Naman','Tejas','Ojas','Mihir','Akash',
];

const INDIAN_FIRST_NAMES_F = [
  'Saanvi','Aanya','Diya','Ananya','Myra','Pari','Sara','Anika','Navya','Aadhya',
  'Riya','Priya','Isha','Meera','Kavya','Tanya','Nisha','Pooja','Shruti','Neha',
  'Anjali','Kritika','Divya','Sakshi','Tanvi','Rashmi','Jyoti','Swati','Vidya','Lakshmi',
  'Bhavya','Trisha','Mahi','Avni','Kiara','Zara','Rhea','Sia','Aradhya','Vanya',
  'Khushi','Mansi','Palak','Sneha','Aisha','Radhika','Charvi','Drishti','Gauri','Nidhi',
];

const INDIAN_LAST_NAMES = [
  'Sharma','Patel','Verma','Singh','Kumar','Gupta','Joshi','Reddy','Nair','Pillai',
  'Das','Mehta','Shah','Rao','Iyer','Chopra','Kapoor','Malhotra','Bhatia','Agarwal',
  'Mishra','Pandey','Tiwari','Saxena','Chauhan','Thakur','Desai','Kulkarni','Naik','Hegde',
  'Banerjee','Mukherjee','Ghosh','Sen','Bose','Roy','Dutta','Mitra','Nandi','Saha',
  'Menon','Krishnan','Rajan','Subramaniam','Venkatesh','Srinivasan','Sundaram','Narayan','Mohan','Prasad',
];

const STATES = ['Maharashtra','Karnataka','Tamil Nadu','Kerala','Gujarat','Rajasthan','UP','Delhi','Telangana','West Bengal','Madhya Pradesh','Punjab','Haryana','Andhra Pradesh','Bihar'];
const CITIES = ['Mumbai','Pune','Bengaluru','Chennai','Hyderabad','Ahmedabad','Jaipur','Delhi','Lucknow','Kolkata','Indore','Chandigarh','Kochi','Bhopal','Patna'];
const BLOOD_GROUPS = ['A+','A-','B+','B-','AB+','AB-','O+','O-'];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateRollNo(stream: StreamType, year: string, index: number): string {
  const prefix: Record<StreamType, string> = {
    [StreamType.SCIENCE]: 'SCI',
    [StreamType.COMMERCE]: 'COM',
    [StreamType.ARTS]: 'ART',
    [StreamType.ENGINEERING]: 'ENG',
    [StreamType.MANAGEMENT]: 'MGT',
  };
  return `${prefix[stream]}-${year.slice(2)}-${String(index + 1).padStart(3, '0')}`;
}

function generateAdmNo(year: number, index: number): string {
  return `BOS-${year}-${String(index + 1).padStart(4, '0')}`;
}

// ── Generate 500 Students ──────────────────────────────────────────────────

function generateStudents(): ICampusStudent[] {
  const students: ICampusStudent[] = [];
  const streams = [StreamType.SCIENCE, StreamType.COMMERCE, StreamType.ARTS];
  const years = ['1st Year', '2nd Year', '3rd Year'];
  const sections = ['A', 'B', 'C'];
  const statuses: MovementStatus[] = [MovementStatus.INSIDE_CAMPUS, MovementStatus.INSIDE_CAMPUS, MovementStatus.INSIDE_CAMPUS, MovementStatus.OUTSIDE_CAMPUS, MovementStatus.ON_LEAVE];

  for (let i = 0; i < 500; i++) {
    const isMale = i % 2 === 0;
    const firstName = isMale
      ? INDIAN_FIRST_NAMES_M[i % INDIAN_FIRST_NAMES_M.length]
      : INDIAN_FIRST_NAMES_F[i % INDIAN_FIRST_NAMES_F.length];
    const lastName = INDIAN_LAST_NAMES[i % INDIAN_LAST_NAMES.length];
    const stream = streams[i % 3];
    const year = years[Math.floor(i / 167) % 3];
    const section = sections[Math.floor(i / 56) % 3];
    const batch = `${year} ${stream} - ${section}`;
    const isHosteller = i < 400; // 80% are hostellers
    const parentFirstM = INDIAN_FIRST_NAMES_M[(i + 30) % INDIAN_FIRST_NAMES_M.length];
    const parentFirstF = INDIAN_FIRST_NAMES_F[(i + 30) % INDIAN_FIRST_NAMES_F.length];
    const parentFirst = i % 3 === 0 ? parentFirstF : parentFirstM;
    const rollNo = generateRollNo(stream, `202${4 + (Math.floor(i / 167) % 3)}`, i % 167);
    const totalFees = stream === StreamType.SCIENCE ? 185000 : stream === StreamType.COMMERCE ? 145000 : 125000;
    const paidPct = [1, 0.75, 0.5, 0.25, 0][i % 5];
    const paidAmt = Math.round(totalFees * paidPct);

    students.push({
      id: `cstu-${i + 1}`,
      rollNo,
      admissionNo: generateAdmNo(2024 + (Math.floor(i / 167) % 3), i),
      name: `${firstName} ${lastName}`,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@college.edu.in`,
      phone: `+91 ${9000000000 + i}`,
      dateOfBirth: `200${3 + (i % 5)}-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`,
      gender: isMale ? 'MALE' : 'FEMALE',
      bloodGroup: BLOOD_GROUPS[i % 8],
      stream,
      year,
      section,
      batch,
      parentId: `cpar-${i + 1}`,
      parentName: `${parentFirst} ${lastName}`,
      parentPhone: `+91 ${8000000000 + i}`,
      parentEmail: `${parentFirst.toLowerCase()}.${lastName.toLowerCase()}@parent.in`,
      address: `${100 + i}, ${pickRandom(['MG Road', 'Station Road', 'Gandhi Nagar', 'Civil Lines', 'Model Town', 'Nehru Colony'])}`,
      city: CITIES[i % CITIES.length],
      state: STATES[i % STATES.length],
      pincode: `${400000 + (i * 7) % 200000}`,
      hostelBuildingId: isHosteller ? `hb-${(i % 4) + 1}` : undefined,
      hostelRoomId: isHosteller ? `hr-${(i % 200) + 1}` : undefined,
      roomNumber: isHosteller ? `${(Math.floor(i / 4) % 5) + 1}${String((i % 20) + 1).padStart(2, '0')}` : undefined,
      buildingName: isHosteller ? ['Vivekananda Hostel', 'Tagore Hostel', 'Kalam Hostel', 'Sarojini Hostel'][i % 4] : undefined,
      isHosteller,
      movementStatus: isHosteller ? statuses[i % statuses.length] : MovementStatus.INSIDE_CAMPUS,
      attendancePct: 70 + (i % 30),
      cgpa: Number((5 + (i % 50) / 10).toFixed(2)),
      feesPaidINR: paidAmt,
      totalFeesINR: totalFees,
      feeStatus: paidPct === 1 ? 'PAID' : paidPct >= 0.5 ? 'PARTIAL' : paidPct > 0 ? 'PENDING' : 'OVERDUE',
      admissionStage: AdmissionStage.ENROLLED,
      admissionDate: `2024-0${(i % 6) + 1}-${String((i % 28) + 1).padStart(2, '0')}`,
      isActive: true,
    });
  }
  return students;
}

export const CAMPUS_STUDENTS: ICampusStudent[] = generateStudents();

// ── Hostel Buildings ───────────────────────────────────────────────────────

export const HOSTEL_BUILDINGS: IHostelBuilding[] = [
  {
    id: 'hb-1', name: 'Vivekananda Hostel', code: 'VH', type: HostelType.BOYS,
    totalFloors: 5, totalRooms: 100, occupancy: 95, capacity: 200,
    wardenId: 'usr-edu-warden', wardenName: 'Dr. Ramesh Chandra',
    contactPhone: '+91 9876543210', address: 'Block A, Main Campus',
    facilities: ['Wi-Fi', 'Common Room', 'Gym', 'Laundry', 'RO Water', 'Solar Heater'],
  },
  {
    id: 'hb-2', name: 'Tagore Hostel', code: 'TH', type: HostelType.BOYS,
    totalFloors: 4, totalRooms: 80, occupancy: 75, capacity: 160,
    wardenId: 'usr-edu-warden', wardenName: 'Dr. Ramesh Chandra',
    contactPhone: '+91 9876543211', address: 'Block B, Main Campus',
    facilities: ['Wi-Fi', 'Common Room', 'Library Corner', 'Laundry', 'RO Water'],
  },
  {
    id: 'hb-3', name: 'Kalam Hostel', code: 'KH', type: HostelType.BOYS,
    totalFloors: 4, totalRooms: 60, occupancy: 55, capacity: 120,
    wardenId: 'usr-edu-warden', wardenName: 'Dr. Ramesh Chandra',
    contactPhone: '+91 9876543212', address: 'Block C, East Wing',
    facilities: ['Wi-Fi', 'Common Room', 'Indoor Games', 'RO Water'],
  },
  {
    id: 'hb-4', name: 'Sarojini Hostel', code: 'SH', type: HostelType.GIRLS,
    totalFloors: 5, totalRooms: 100, occupancy: 92, capacity: 200,
    wardenId: 'usr-edu-warden-f', wardenName: 'Dr. Sunita Devi',
    contactPhone: '+91 9876543213', address: 'Block D, West Wing',
    facilities: ['Wi-Fi', 'Common Room', 'Gym', 'Salon', 'Laundry', 'RO Water', 'CCTV'],
  },
];

// ── Hostel Floors ──────────────────────────────────────────────────────────

export const HOSTEL_FLOORS: IHostelFloor[] = HOSTEL_BUILDINGS.flatMap((b) =>
  Array.from({ length: b.totalFloors }, (_, i) => ({
    id: `hf-${b.id}-${i + 1}`,
    buildingId: b.id,
    floorNumber: i + 1,
    label: `${i + 1}${['st', 'nd', 'rd'][i] || 'th'} Floor`,
    totalRooms: Math.ceil(b.totalRooms / b.totalFloors),
    occupiedRooms: Math.ceil((b.occupancy / b.totalFloors) * 0.95),
  }))
);

// ── Hostel Rooms (first 50 representative rooms) ───────────────────────────

function generateRooms(): IHostelRoom[] {
  const rooms: IHostelRoom[] = [];
  let idx = 0;
  for (const building of HOSTEL_BUILDINGS) {
    for (let floor = 1; floor <= Math.min(building.totalFloors, 3); floor++) {
      for (let room = 1; room <= 10; room++) {
        const roomNum = `${floor}${String(room).padStart(2, '0')}`;
        const type = room <= 2 ? RoomType.SINGLE : room <= 7 ? RoomType.DOUBLE : RoomType.TRIPLE;
        const cap = type === RoomType.SINGLE ? 1 : type === RoomType.DOUBLE ? 2 : 3;
        const occ = Math.min(cap, Math.max(0, cap - (idx % 4 === 0 ? 1 : 0)));
        const studentSlice = CAMPUS_STUDENTS.filter(s => s.isHosteller).slice(idx, idx + occ);
        rooms.push({
          id: `hr-${idx + 1}`,
          buildingId: building.id,
          floorId: `hf-${building.id}-${floor}`,
          roomNumber: roomNum,
          roomType: type,
          capacity: cap,
          occupants: occ,
          occupantIds: studentSlice.map(s => s.id),
          occupantNames: studentSlice.map(s => s.name),
          hasAC: room <= 3,
          hasAttachedBath: room <= 2,
          monthlyRentINR: type === RoomType.SINGLE ? 8000 : type === RoomType.DOUBLE ? 5500 : 4000,
          status: occ === cap ? 'FULL' : occ > 0 ? 'OCCUPIED' : 'AVAILABLE',
        });
        idx++;
      }
    }
  }
  return rooms;
}

export const HOSTEL_ROOMS: IHostelRoom[] = generateRooms();

// ── Room Allocations (first 20 for display) ────────────────────────────────

export const ROOM_ALLOCATIONS: IRoomAllocation[] = CAMPUS_STUDENTS.filter(s => s.isHosteller).slice(0, 20).map((s, i) => ({
  id: `ra-${i + 1}`,
  studentId: s.id,
  studentName: s.name,
  rollNo: s.rollNo,
  roomId: s.hostelRoomId!,
  roomNumber: s.roomNumber!,
  buildingName: s.buildingName!,
  floorLabel: `${Math.floor(i / 10) + 1}${['st', 'nd', 'rd'][Math.floor(i / 10)] || 'th'} Floor`,
  bedNumber: (i % 3) + 1,
  allocatedDate: s.admissionDate,
  stream: s.stream,
  year: s.year,
  parentPhone: s.parentPhone,
}));

// ── Hostel Attendance Records ──────────────────────────────────────────────

export const HOSTEL_ATTENDANCE: IHostelAttendanceRecord[] = [
  {
    id: 'ha-1', date: '2026-11-26', session: HostelAttendanceSession.MORNING,
    buildingId: 'hb-1', buildingName: 'Vivekananda Hostel', floorId: 'hf-hb-1-1',
    totalStudents: 40, presentCount: 37, absentCount: 1, onLeaveCount: 2,
    markedBy: 'Dr. Ramesh Chandra', markedAt: '06:30 AM',
    entries: CAMPUS_STUDENTS.filter(s => s.hostelBuildingId === 'hb-1').slice(0, 10).map(s => ({
      studentId: s.id, studentName: s.name, roomNumber: s.roomNumber || '101',
      status: s.movementStatus === MovementStatus.ON_LEAVE ? 'ON_LEAVE' as const : 'PRESENT' as const,
    })),
  },
  {
    id: 'ha-2', date: '2026-11-26', session: HostelAttendanceSession.EVENING,
    buildingId: 'hb-1', buildingName: 'Vivekananda Hostel', floorId: 'hf-hb-1-1',
    totalStudents: 40, presentCount: 35, absentCount: 3, onLeaveCount: 2,
    markedBy: 'Dr. Ramesh Chandra', markedAt: '06:00 PM',
    entries: CAMPUS_STUDENTS.filter(s => s.hostelBuildingId === 'hb-1').slice(0, 10).map(s => ({
      studentId: s.id, studentName: s.name, roomNumber: s.roomNumber || '101',
      status: 'PRESENT' as const,
    })),
  },
  {
    id: 'ha-3', date: '2026-11-26', session: HostelAttendanceSession.NIGHT,
    buildingId: 'hb-4', buildingName: 'Sarojini Hostel', floorId: 'hf-hb-4-1',
    totalStudents: 40, presentCount: 38, absentCount: 0, onLeaveCount: 2,
    markedBy: 'Dr. Sunita Devi', markedAt: '09:30 PM',
    entries: CAMPUS_STUDENTS.filter(s => s.hostelBuildingId === 'hb-4').slice(0, 10).map(s => ({
      studentId: s.id, studentName: s.name, roomNumber: s.roomNumber || '101',
      status: 'PRESENT' as const,
    })),
  },
];

// ── Leave Requests ─────────────────────────────────────────────────────────

export const INITIAL_LEAVE_REQUESTS: ILeaveRequest[] = [
  {
    id: 'lr-1', studentId: 'cstu-1', studentName: 'Aarav Sharma', rollNo: 'SCI-24-001',
    roomNumber: '101', buildingName: 'Vivekananda Hostel',
    parentId: 'cpar-1', parentName: 'Prakash Sharma', parentPhone: '+91 8000000001',
    leaveType: LeaveType.HOME_VISIT, reason: 'Sister\'s wedding ceremony',
    fromDate: '2026-11-28', toDate: '2026-12-01', destination: 'Pune, Maharashtra',
    emergencyContact: '+91 8000000001', status: LeaveStatus.SUBMITTED,
    submittedAt: '2026-11-26T10:30:00',
  },
  {
    id: 'lr-2', studentId: 'cstu-3', studentName: 'Aditya Verma', rollNo: 'SCI-24-003',
    roomNumber: '102', buildingName: 'Vivekananda Hostel',
    parentId: 'cpar-3', parentName: 'Ravi Verma', parentPhone: '+91 8000000003',
    leaveType: LeaveType.MEDICAL, reason: 'Dental surgery scheduled at city hospital',
    fromDate: '2026-11-27', toDate: '2026-11-28', destination: 'Bengaluru, Karnataka',
    emergencyContact: '+91 8000000003', status: LeaveStatus.PARENT_APPROVED,
    submittedAt: '2026-11-25T14:00:00',
    parentActionAt: '2026-11-25T16:30:00', parentRemarks: 'Appointment confirmed. Please take care.',
  },
  {
    id: 'lr-3', studentId: 'cstu-5', studentName: 'Arjun Singh', rollNo: 'SCI-24-005',
    roomNumber: '201', buildingName: 'Vivekananda Hostel',
    parentId: 'cpar-5', parentName: 'Harpreet Singh', parentPhone: '+91 8000000005',
    leaveType: LeaveType.FESTIVAL, reason: 'Diwali celebrations with family',
    fromDate: '2026-11-30', toDate: '2026-12-03', destination: 'Chandigarh, Punjab',
    emergencyContact: '+91 8000000005', status: LeaveStatus.WARDEN_APPROVED,
    submittedAt: '2026-11-24T09:00:00',
    parentActionAt: '2026-11-24T11:00:00', parentRemarks: 'Approved. Return on time.',
    wardenActionAt: '2026-11-24T14:00:00', wardenRemarks: 'Approved. Valid gate pass issued.',
    gatePassId: 'gp-1',
  },
  {
    id: 'lr-4', studentId: 'cstu-7', studentName: 'Sai Kumar', rollNo: 'SCI-24-007',
    roomNumber: '202', buildingName: 'Vivekananda Hostel',
    parentId: 'cpar-7', parentName: 'Venkatesh Kumar', parentPhone: '+91 8000000007',
    leaveType: LeaveType.PERSONAL, reason: 'Need to collect documents from home',
    fromDate: '2026-11-29', toDate: '2026-11-29', destination: 'Hyderabad, Telangana',
    emergencyContact: '+91 8000000007', status: LeaveStatus.PARENT_REJECTED,
    submittedAt: '2026-11-25T18:00:00',
    parentActionAt: '2026-11-26T08:00:00', parentRemarks: 'Exams are near. Focus on studies.',
  },
  {
    id: 'lr-5', studentId: 'cstu-2', studentName: 'Saanvi Patel', rollNo: 'COM-24-001',
    roomNumber: '101', buildingName: 'Sarojini Hostel',
    parentId: 'cpar-2', parentName: 'Meena Patel', parentPhone: '+91 8000000002',
    leaveType: LeaveType.FAMILY_EMERGENCY, reason: 'Grandmother hospitalized',
    fromDate: '2026-11-26', toDate: '2026-11-28', destination: 'Ahmedabad, Gujarat',
    emergencyContact: '+91 8000000002', status: LeaveStatus.WARDEN_APPROVED,
    submittedAt: '2026-11-26T06:00:00',
    parentActionAt: '2026-11-26T06:30:00', parentRemarks: 'Urgent. Please approve immediately.',
    wardenActionAt: '2026-11-26T07:00:00', wardenRemarks: 'Emergency approved. Take care.',
    gatePassId: 'gp-2',
  },
];

// ── Gate Passes ─────────────────────────────────────────────────────────────

export const INITIAL_GATE_PASSES: IGatePass[] = [
  {
    id: 'gp-1', leaveRequestId: 'lr-3', studentId: 'cstu-5', studentName: 'Arjun Singh',
    rollNo: 'SCI-24-005', roomNumber: '201', buildingName: 'Vivekananda Hostel',
    parentName: 'Harpreet Singh', parentPhone: '+91 8000000005',
    validFrom: '2026-11-30T08:00:00', validUntil: '2026-12-03T20:00:00',
    destination: 'Chandigarh, Punjab', purpose: 'Diwali celebrations with family',
    qrData: 'BOS-GP-ARJUN-SCI2405-20261130',
    status: GatePassStatus.ACTIVE, approvedByWarden: 'Dr. Ramesh Chandra',
    approvedAt: '2026-11-24T14:00:00',
  },
  {
    id: 'gp-2', leaveRequestId: 'lr-5', studentId: 'cstu-2', studentName: 'Saanvi Patel',
    rollNo: 'COM-24-001', roomNumber: '101', buildingName: 'Sarojini Hostel',
    parentName: 'Meena Patel', parentPhone: '+91 8000000002',
    validFrom: '2026-11-26T08:00:00', validUntil: '2026-11-28T20:00:00',
    destination: 'Ahmedabad, Gujarat', purpose: 'Grandmother hospitalized',
    qrData: 'BOS-GP-SAANVI-COM2401-20261126',
    status: GatePassStatus.USED, approvedByWarden: 'Dr. Ramesh Chandra',
    approvedAt: '2026-11-26T07:00:00',
    exitTime: '2026-11-26T08:15:00', exitVerifiedBy: 'Raju Singh (Watchman)',
  },
  {
    id: 'gp-3', leaveRequestId: 'lr-expired', studentId: 'cstu-10', studentName: 'Ishaan Gupta',
    rollNo: 'SCI-24-010', roomNumber: '301', buildingName: 'Vivekananda Hostel',
    parentName: 'Mohit Gupta', parentPhone: '+91 8000000010',
    validFrom: '2026-11-20T08:00:00', validUntil: '2026-11-22T20:00:00',
    destination: 'Delhi', purpose: 'Medical checkup',
    qrData: 'BOS-GP-ISHAAN-SCI2410-20261120',
    status: GatePassStatus.EXPIRED, approvedByWarden: 'Dr. Ramesh Chandra',
    approvedAt: '2026-11-19T14:00:00',
    exitTime: '2026-11-20T07:45:00', returnTime: '2026-11-22T18:30:00',
    exitVerifiedBy: 'Raju Singh (Watchman)', returnVerifiedBy: 'Raju Singh (Watchman)',
  },
];

// ── Student Movements ──────────────────────────────────────────────────────

export const INITIAL_MOVEMENTS: IStudentMovement[] = [
  {
    id: 'mv-1', studentId: 'cstu-2', studentName: 'Saanvi Patel', rollNo: 'COM-24-001',
    gatePassId: 'gp-2', movementType: 'EXIT', timestamp: '2026-11-26T08:15:00',
    verifiedBy: 'Raju Singh', status: MovementStatus.OUTSIDE_CAMPUS,
  },
  {
    id: 'mv-2', studentId: 'cstu-10', studentName: 'Ishaan Gupta', rollNo: 'SCI-24-010',
    gatePassId: 'gp-3', movementType: 'EXIT', timestamp: '2026-11-20T07:45:00',
    verifiedBy: 'Raju Singh', status: MovementStatus.RETURNED,
  },
  {
    id: 'mv-3', studentId: 'cstu-10', studentName: 'Ishaan Gupta', rollNo: 'SCI-24-010',
    gatePassId: 'gp-3', movementType: 'RETURN', timestamp: '2026-11-22T18:30:00',
    verifiedBy: 'Raju Singh', status: MovementStatus.RETURNED,
  },
];

// ── Campus Visitors ────────────────────────────────────────────────────────

export const INITIAL_CAMPUS_VISITORS: ICampusVisitor[] = [
  {
    id: 'cv-1', name: 'Rajendra Prasad', phone: '+91 9812345678',
    idType: 'AADHAAR', idNumber: '1234-5678-9012',
    purpose: 'Parent meeting with Warden', personToMeet: 'Dr. Ramesh Chandra',
    department: 'Hostel Administration', entryTime: '2026-11-26T09:00:00',
    status: 'INSIDE', passNumber: 'VP-2026-001', verifiedBy: 'Raju Singh',
  },
  {
    id: 'cv-2', name: 'Meera Enterprises', phone: '+91 9876123456',
    idType: 'PAN', idNumber: 'ABCDE1234F',
    purpose: 'Mess supplies delivery', personToMeet: 'Mr. Santosh (Mess Manager)',
    department: 'Mess & Catering', vehicleNumber: 'MH-12-AB-1234',
    entryTime: '2026-11-26T07:30:00', exitTime: '2026-11-26T08:45:00',
    status: 'EXITED', passNumber: 'VP-2026-002', verifiedBy: 'Raju Singh',
  },
  {
    id: 'cv-3', name: 'Dr. Anand Kulkarni', phone: '+91 9900112233',
    idType: 'DRIVING_LICENSE', idNumber: 'KA-01-2024-001234',
    purpose: 'Guest lecture on AI & Machine Learning', personToMeet: 'Prof. Amit Joshi',
    department: 'Computer Science', entryTime: '2026-11-26T10:00:00',
    status: 'INSIDE', passNumber: 'VP-2026-003', verifiedBy: 'Raju Singh',
  },
];

// ── Mess Menu ──────────────────────────────────────────────────────────────

export const MESS_MENUS: IMessMenu[] = [
  {
    id: 'mm-1', day: DayOfWeek.MONDAY, date: '2026-11-30',
    meals: [
      { type: MealType.BREAKFAST, items: ['Idli', 'Sambar', 'Coconut Chutney', 'Boiled Eggs', 'Tea/Coffee', 'Milk'], timing: '7:30 AM - 9:00 AM', expectedCount: 380 },
      { type: MealType.LUNCH, items: ['Rice', 'Dal Tadka', 'Paneer Butter Masala', 'Roti', 'Mixed Veg', 'Curd', 'Salad', 'Pickle'], timing: '12:30 PM - 2:00 PM', expectedCount: 400 },
      { type: MealType.SNACKS, items: ['Samosa', 'Chai', 'Biscuits'], timing: '4:30 PM - 5:30 PM', expectedCount: 350 },
      { type: MealType.DINNER, items: ['Rice', 'Rajma Masala', 'Chapati', 'Aloo Gobi', 'Raita', 'Gulab Jamun'], timing: '7:30 PM - 9:00 PM', expectedCount: 390 },
    ],
  },
  {
    id: 'mm-2', day: DayOfWeek.TUESDAY, date: '2026-12-01',
    meals: [
      { type: MealType.BREAKFAST, items: ['Poha', 'Jalebi', 'Sprouts', 'Banana', 'Tea/Coffee', 'Milk'], timing: '7:30 AM - 9:00 AM', expectedCount: 380 },
      { type: MealType.LUNCH, items: ['Rice', 'Chana Dal', 'Chicken Curry / Soya Chunk', 'Roti', 'Bhindi Masala', 'Papad', 'Salad'], timing: '12:30 PM - 2:00 PM', expectedCount: 400 },
      { type: MealType.SNACKS, items: ['Bread Pakora', 'Green Chutney', 'Chai'], timing: '4:30 PM - 5:30 PM', expectedCount: 350 },
      { type: MealType.DINNER, items: ['Jeera Rice', 'Dal Makhani', 'Butter Naan', 'Mixed Veg Curry', 'Kheer'], timing: '7:30 PM - 9:00 PM', expectedCount: 390 },
    ],
  },
  {
    id: 'mm-3', day: DayOfWeek.WEDNESDAY, date: '2026-12-02',
    meals: [
      { type: MealType.BREAKFAST, items: ['Paratha', 'Curd', 'Pickle', 'Omelette', 'Tea/Coffee', 'Juice'], timing: '7:30 AM - 9:00 AM', expectedCount: 380 },
      { type: MealType.LUNCH, items: ['Biryani (Veg/Non-Veg)', 'Raita', 'Mirchi Ka Salan', 'Papad', 'Onion Salad'], timing: '12:30 PM - 2:00 PM', expectedCount: 400, specialNote: '🎉 Wednesday Special' },
      { type: MealType.SNACKS, items: ['Vada Pav', 'Chai'], timing: '4:30 PM - 5:30 PM', expectedCount: 350 },
      { type: MealType.DINNER, items: ['Rice', 'Palak Paneer', 'Roti', 'Aloo Matar', 'Salad', 'Ice Cream'], timing: '7:30 PM - 9:00 PM', expectedCount: 390 },
    ],
  },
  {
    id: 'mm-4', day: DayOfWeek.THURSDAY, date: '2026-12-03',
    meals: [
      { type: MealType.BREAKFAST, items: ['Dosa', 'Sambar', 'Tomato Chutney', 'Upma', 'Tea/Coffee', 'Milk'], timing: '7:30 AM - 9:00 AM', expectedCount: 380 },
      { type: MealType.LUNCH, items: ['Rice', 'Moong Dal', 'Kadhai Paneer / Egg Curry', 'Roti', 'Cabbage Poriyal', 'Buttermilk'], timing: '12:30 PM - 2:00 PM', expectedCount: 400 },
      { type: MealType.SNACKS, items: ['Pav Bhaji', 'Lemonade'], timing: '4:30 PM - 5:30 PM', expectedCount: 350 },
      { type: MealType.DINNER, items: ['Fried Rice', 'Manchurian', 'Noodles', 'Sweet Corn Soup', 'Fruit Custard'], timing: '7:30 PM - 9:00 PM', expectedCount: 390, specialNote: '🍜 Chinese Night' },
    ],
  },
  {
    id: 'mm-5', day: DayOfWeek.FRIDAY, date: '2026-12-04',
    meals: [
      { type: MealType.BREAKFAST, items: ['Chole Bhature', 'Lassi', 'Tea/Coffee'], timing: '7:30 AM - 9:00 AM', expectedCount: 380, specialNote: '🎊 Friday Special' },
      { type: MealType.LUNCH, items: ['Rice', 'Sambar', 'Rasam', 'Poriyal', 'Papad', 'Payasam'], timing: '12:30 PM - 2:00 PM', expectedCount: 400 },
      { type: MealType.SNACKS, items: ['Maggi', 'Chai', 'Bun Maska'], timing: '4:30 PM - 5:30 PM', expectedCount: 350 },
      { type: MealType.DINNER, items: ['Rice', 'Butter Chicken / Paneer Lababdar', 'Garlic Naan', 'Dal Fry', 'Salad', 'Rasmalai'], timing: '7:30 PM - 9:00 PM', expectedCount: 390 },
    ],
  },
  {
    id: 'mm-6', day: DayOfWeek.SATURDAY, date: '2026-12-05',
    meals: [
      { type: MealType.BREAKFAST, items: ['Aloo Paratha', 'Raita', 'Pickle', 'Tea/Coffee'], timing: '8:00 AM - 9:30 AM', expectedCount: 360 },
      { type: MealType.LUNCH, items: ['Pulao', 'Kadhi', 'Bhindi Masala', 'Roti', 'Salad', 'Papad'], timing: '12:30 PM - 2:00 PM', expectedCount: 380 },
      { type: MealType.SNACKS, items: ['Dhokla', 'Green Chutney', 'Chai'], timing: '4:30 PM - 5:30 PM', expectedCount: 320 },
      { type: MealType.DINNER, items: ['Rice', 'Matar Paneer', 'Chapati', 'Aloo Bhujia', 'Halwa'], timing: '7:30 PM - 9:00 PM', expectedCount: 370 },
    ],
  },
  {
    id: 'mm-7', day: DayOfWeek.SUNDAY, date: '2026-12-06',
    meals: [
      { type: MealType.BREAKFAST, items: ['Puri Bhaji', 'Suji Halwa', 'Banana', 'Tea/Coffee', 'Juice'], timing: '8:00 AM - 10:00 AM', expectedCount: 350, specialNote: '😴 Late Start Sunday' },
      { type: MealType.LUNCH, items: ['Chicken Biryani / Veg Biryani', 'Raita', 'Kebab / Paneer Tikka', 'Gulab Jamun'], timing: '12:30 PM - 2:30 PM', expectedCount: 400, specialNote: '🍗 Sunday Special' },
      { type: MealType.SNACKS, items: ['Pasta', 'Cold Drink / Buttermilk'], timing: '5:00 PM - 6:00 PM', expectedCount: 340 },
      { type: MealType.DINNER, items: ['Fried Rice', 'Dal Tadka', 'Roti', 'Raita', 'Mixed Veg', 'Custard'], timing: '7:30 PM - 9:00 PM', expectedCount: 370 },
    ],
  },
];

// ── Hostel Complaints ──────────────────────────────────────────────────────

export const INITIAL_COMPLAINTS: IHostelComplaint[] = [
  {
    id: 'hc-1', studentId: 'cstu-1', studentName: 'Aarav Sharma',
    roomNumber: '101', buildingName: 'Vivekananda Hostel',
    category: ComplaintCategory.PLUMBING, title: 'Leaking tap in washroom',
    description: 'The hot water tap in the attached bathroom is continuously dripping. Wastage of water.',
    priority: 'HIGH', status: ComplaintStatus.ASSIGNED, assignedTo: 'Mr. Raju (Maintenance)',
    submittedAt: '2026-11-25T10:00:00',
  },
  {
    id: 'hc-2', studentId: 'cstu-15', studentName: 'Pranav Reddy',
    roomNumber: '205', buildingName: 'Vivekananda Hostel',
    category: ComplaintCategory.ELECTRICAL, title: 'Ceiling fan not working',
    description: 'The ceiling fan in room 205 stopped working last night. Regulator seems burned.',
    priority: 'MEDIUM', status: ComplaintStatus.IN_PROGRESS, assignedTo: 'Mr. Dinesh (Electrician)',
    submittedAt: '2026-11-24T22:00:00',
  },
  {
    id: 'hc-3', studentId: 'cstu-4', studentName: 'Vihaan Singh',
    roomNumber: '102', buildingName: 'Vivekananda Hostel',
    category: ComplaintCategory.FOOD_QUALITY, title: 'Cold chapatis during dinner',
    description: 'Chapatis served during dinner were cold and stale. Need improvement in serving.',
    priority: 'LOW', status: ComplaintStatus.RESOLVED, assignedTo: 'Mr. Santosh (Mess Manager)',
    submittedAt: '2026-11-23T21:30:00', resolvedAt: '2026-11-24T10:00:00',
    resolution: 'Instructed kitchen staff to serve hot rotis in batches.',
  },
  {
    id: 'hc-4', studentId: 'cstu-50', studentName: 'Nidhi Kapoor',
    roomNumber: '103', buildingName: 'Sarojini Hostel',
    category: ComplaintCategory.SAFETY, title: 'Corridor light not working on 1st floor',
    description: 'The corridor lights on 1st floor of Sarojini Hostel are not working since 2 days.',
    priority: 'CRITICAL', status: ComplaintStatus.OPEN,
    submittedAt: '2026-11-26T06:00:00',
  },
];

// ── Emergency Alerts ───────────────────────────────────────────────────────

export const INITIAL_ALERTS: IEmergencyAlert[] = [
  {
    id: 'ea-1', type: SecurityAlertType.OVERDUE_RETURN,
    title: 'Student overdue return', description: 'Ishaan Gupta (SCI-24-010) gate pass expired at 8:00 PM yesterday. Not returned yet.',
    studentId: 'cstu-10', studentName: 'Ishaan Gupta',
    severity: 'HIGH', raisedAt: '2026-11-23T20:30:00', raisedBy: 'System (Auto)',
    status: 'RESOLVED', resolvedAt: '2026-11-22T18:30:00',
  },
  {
    id: 'ea-2', type: SecurityAlertType.VISITOR_OVERSTAY,
    title: 'Visitor overstay detected', description: 'Rajendra Prasad (VP-2026-001) has been inside campus for over 3 hours.',
    severity: 'MEDIUM', raisedAt: '2026-11-26T12:00:00', raisedBy: 'System (Auto)',
    status: 'ACTIVE',
  },
];

// ── Campus Teachers ────────────────────────────────────────────────────────

export const CAMPUS_TEACHERS: ICampusTeacher[] = [
  { id: 'ct-1', name: 'Prof. Amit Joshi', email: 'amit.joshi@college.edu.in', phone: '+91 9800000001', department: 'Computer Science', designation: 'Head of Department', qualification: 'Ph.D. (IIT Bombay)', specialization: 'Machine Learning & AI', assignedClasses: ['1st Year Science - A', '2nd Year Science - B'], isClassTeacher: true, classTeacherOf: '1st Year Science - A', experience: 15, rating: 4.9 },
  { id: 'ct-2', name: 'Dr. Priya Nair', email: 'priya.nair@college.edu.in', phone: '+91 9800000002', department: 'Physics', designation: 'Associate Professor', qualification: 'Ph.D. (IISc)', specialization: 'Quantum Mechanics', assignedClasses: ['1st Year Science - A', '1st Year Science - B'], isClassTeacher: true, classTeacherOf: '1st Year Science - B', experience: 12, rating: 4.8 },
  { id: 'ct-3', name: 'Prof. Rajesh Mehta', email: 'rajesh.mehta@college.edu.in', phone: '+91 9800000003', department: 'Mathematics', designation: 'Professor', qualification: 'M.Sc., M.Phil.', specialization: 'Calculus & Linear Algebra', assignedClasses: ['1st Year Science - A', '2nd Year Science - A'], isClassTeacher: false, experience: 20, rating: 4.7 },
  { id: 'ct-4', name: 'Dr. Sunita Sharma', email: 'sunita.sharma@college.edu.in', phone: '+91 9800000004', department: 'Chemistry', designation: 'Associate Professor', qualification: 'Ph.D. (JNU)', specialization: 'Organic Chemistry', assignedClasses: ['1st Year Science - B', '2nd Year Science - B'], isClassTeacher: true, classTeacherOf: '2nd Year Science - B', experience: 10, rating: 4.6 },
  { id: 'ct-5', name: 'Prof. Arun Pillai', email: 'arun.pillai@college.edu.in', phone: '+91 9800000005', department: 'Commerce', designation: 'Head of Department', qualification: 'CA, MBA', specialization: 'Financial Accounting', assignedClasses: ['1st Year Commerce - A', '2nd Year Commerce - A'], isClassTeacher: true, classTeacherOf: '1st Year Commerce - A', experience: 18, rating: 4.85 },
  { id: 'ct-6', name: 'Dr. Kavita Das', email: 'kavita.das@college.edu.in', phone: '+91 9800000006', department: 'English', designation: 'Assistant Professor', qualification: 'Ph.D. (DU)', specialization: 'English Literature', assignedClasses: ['1st Year Arts - A', '2nd Year Arts - A', '1st Year Commerce - A'], isClassTeacher: true, classTeacherOf: '1st Year Arts - A', experience: 8, rating: 4.5 },
  { id: 'ct-7', name: 'Prof. Mahesh Kulkarni', email: 'mahesh.kulkarni@college.edu.in', phone: '+91 9800000007', department: 'Economics', designation: 'Professor', qualification: 'Ph.D. (LSE)', specialization: 'Macroeconomics', assignedClasses: ['1st Year Commerce - B', '2nd Year Arts - A'], isClassTeacher: false, experience: 22, rating: 4.9 },
  { id: 'ct-8', name: 'Dr. Deepika Rao', email: 'deepika.rao@college.edu.in', phone: '+91 9800000008', department: 'Biology', designation: 'Associate Professor', qualification: 'Ph.D. (AIIMS)', specialization: 'Genetics & Biotechnology', assignedClasses: ['1st Year Science - A', '1st Year Science - B', '3rd Year Science - A'], isClassTeacher: false, experience: 14, rating: 4.75 },
];

// ── Fee Transactions ───────────────────────────────────────────────────────

export const INITIAL_FEE_TRANSACTIONS: IFeeTransaction[] = CAMPUS_STUDENTS.slice(0, 20).map((s, i) => ({
  id: `ft-${i + 1}`,
  studentId: s.id,
  studentName: s.name,
  rollNo: s.rollNo,
  feeType: i % 3 === 0 ? 'Tuition Fee' : i % 3 === 1 ? 'Hostel Fee' : 'Exam Fee',
  amountINR: s.totalFeesINR,
  paidAmountINR: s.feesPaidINR,
  dueDate: `2026-${String(((i % 6) + 7)).padStart(2, '0')}-15`,
  paidDate: s.feesPaidINR > 0 ? `2026-${String(((i % 6) + 7)).padStart(2, '0')}-${String((i % 14) + 1).padStart(2, '0')}` : undefined,
  mode: s.feesPaidINR > 0 ? (['UPI', 'CARD', 'CASH', 'NET_BANKING', 'CHEQUE'] as const)[i % 5] : undefined,
  receiptNo: s.feesPaidINR > 0 ? `RCP-2026-${String(i + 1).padStart(4, '0')}` : undefined,
  status: s.feeStatus,
  semester: `${s.year} - Semester ${(i % 2) + 1}`,
}));

// ── Timetable ──────────────────────────────────────────────────────────────

const SUBJECTS_SCIENCE = [
  { code: 'PHY-101', name: 'Physics', teacher: 'Dr. Priya Nair' },
  { code: 'CHM-101', name: 'Chemistry', teacher: 'Dr. Sunita Sharma' },
  { code: 'MTH-101', name: 'Mathematics', teacher: 'Prof. Rajesh Mehta' },
  { code: 'CS-101', name: 'Computer Science', teacher: 'Prof. Amit Joshi' },
  { code: 'ENG-101', name: 'English', teacher: 'Dr. Kavita Das' },
  { code: 'BIO-101', name: 'Biology', teacher: 'Dr. Deepika Rao' },
];

export const CAMPUS_TIMETABLE: ITimetableSlot[] = [DayOfWeek.MONDAY, DayOfWeek.TUESDAY, DayOfWeek.WEDNESDAY, DayOfWeek.THURSDAY, DayOfWeek.FRIDAY].flatMap((day, dayIdx) =>
  Array.from({ length: 6 }, (_, periodIdx) => {
    const subj = SUBJECTS_SCIENCE[(dayIdx + periodIdx) % SUBJECTS_SCIENCE.length];
    const startHour = 9 + periodIdx + (periodIdx >= 3 ? 1 : 0); // 1hr lunch break after 3rd period
    return {
      id: `tt-${dayIdx}-${periodIdx}`,
      day,
      periodNumber: periodIdx + 1,
      startTime: `${String(startHour).padStart(2, '0')}:00`,
      endTime: `${String(startHour).padStart(2, '0')}:50`,
      subjectCode: subj.code,
      subjectName: subj.name,
      teacherName: subj.teacher,
      room: `Room ${101 + (periodIdx % 4)}`,
      batch: '1st Year Science',
      section: 'A',
    };
  })
);

// ── Assignments ────────────────────────────────────────────────────────────

export const INITIAL_ASSIGNMENTS: IAssignment[] = [
  { id: 'asn-1', title: 'Newton\'s Laws Lab Report', subjectCode: 'PHY-101', subjectName: 'Physics', teacherName: 'Dr. Priya Nair', batch: '1st Year Science', section: 'A', maxMarks: 25, dueDate: '2026-12-01', instructions: 'Submit detailed lab report with graphs and error analysis.', submittedCount: 32, totalStudents: 56, status: 'ACTIVE' },
  { id: 'asn-2', title: 'Organic Chemistry Worksheet', subjectCode: 'CHM-101', subjectName: 'Chemistry', teacherName: 'Dr. Sunita Sharma', batch: '1st Year Science', section: 'A', maxMarks: 20, dueDate: '2026-11-29', instructions: 'Solve all reaction mechanisms from Chapter 8.', submittedCount: 48, totalStudents: 56, status: 'ACTIVE' },
  { id: 'asn-3', title: 'Calculus Problem Set', subjectCode: 'MTH-101', subjectName: 'Mathematics', teacherName: 'Prof. Rajesh Mehta', batch: '1st Year Science', section: 'A', maxMarks: 30, dueDate: '2026-11-28', instructions: 'Complete all integration problems from tutorial sheet.', submittedCount: 56, totalStudents: 56, status: 'CLOSED' },
  { id: 'asn-4', title: 'Python Data Structures Project', subjectCode: 'CS-101', subjectName: 'Computer Science', teacherName: 'Prof. Amit Joshi', batch: '1st Year Science', section: 'A', maxMarks: 50, dueDate: '2026-12-05', instructions: 'Implement BST, AVL tree with test cases.', submittedCount: 15, totalStudents: 56, status: 'ACTIVE' },
];

// ── Exam Results (sample) ──────────────────────────────────────────────────

export const INITIAL_EXAM_RESULTS: IExamResult[] = CAMPUS_STUDENTS.slice(0, 10).map((s, i) => ({
  id: `er-${i + 1}`,
  studentId: s.id,
  studentName: s.name,
  rollNo: s.rollNo,
  examName: 'Mid-Semester Examination - Nov 2026',
  subjects: SUBJECTS_SCIENCE.slice(0, 5).map((subj, j) => {
    const max = 100;
    const obt = 50 + ((i * 7 + j * 13) % 45);
    const pct = obt / max * 100;
    return {
      code: subj.code, name: subj.name, maxMarks: max, obtainedMarks: obt,
      grade: pct >= 90 ? 'O' : pct >= 75 ? 'A+' : pct >= 60 ? 'A' : pct >= 50 ? 'B+' : 'B',
      credits: 4, gradePoints: pct >= 90 ? 10 : pct >= 75 ? 9 : pct >= 60 ? 8 : pct >= 50 ? 7 : 6,
    };
  }),
  totalMarks: 500,
  obtainedMarks: 300 + ((i * 17) % 180),
  percentage: Number((60 + ((i * 17) % 36)).toFixed(1)),
  grade: i < 3 ? 'A+' : i < 6 ? 'A' : 'B+',
  rank: i + 1,
  semester: '1st Year - Semester 1',
  publishedDate: '2026-11-25',
}));
