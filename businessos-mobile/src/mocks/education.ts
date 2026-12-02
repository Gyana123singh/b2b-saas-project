export interface IStudentRecord {
  id: string;
  rollNo: string;
  admissionNo: string;
  name: string;
  email: string;
  batch: string;
  course: string;
  guardianName: string;
  guardianPhone: string;
  attendancePct: number;
  gpa: number;
  feeStatus: 'PAID' | 'PARTIAL' | 'PENDING' | 'OVERDUE';
  todayStatus: 'P' | 'A' | 'L' | 'E';
  learningStrength: string;
  notes: string;
  needsAttention: boolean;
}

export interface IAdmissionApp {
  id: string;
  candidateName: string;
  program: string;
  entranceScore: number;
  status: 'APPLIED' | 'INTERVIEW' | 'APPROVED' | 'ENROLLED' | 'DECLINED';
  appliedDate: string;
  guardianPhone: string;
}

export interface ITeacherRecord {
  id: string;
  name: string;
  department: string;
  specialization: string;
  email: string;
  phone: string;
  assignedBatches: string[];
  activeCourses: number;
  rating: number;
}

export interface ICourseRecord {
  id: string;
  code: string;
  title: string;
  department: string;
  credits: number;
  duration: string;
  enrolledCount: number;
  activeBatches: number;
  leadInstructor: string;
  progressPct: number;
}

export interface IBatchRecord {
  id: string;
  name: string;
  courseTitle: string;
  status: 'ONGOING' | 'UPCOMING' | 'COMPLETED';
  schedule: string;
  enrolled: number;
  capacity: number;
  mentor: string;
  room: string;
}

export interface IExamScheduleItem {
  id: string;
  title: string;
  courseCode: string;
  date: string;
  time: string;
  hall: string;
  maxMarks: number;
  candidates: number;
  status: 'SCHEDULED' | 'LOCKED' | 'GRADED';
}

export interface IFeeAccountItem {
  id: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  parentName: string;
  term: string;
  totalBilled: number;
  paidAmount: number;
  outstandingBalance: number;
  status: 'PAID' | 'PARTIAL' | 'OVERDUE';
  lastPaymentDate: string;
}

export interface ILibraryBook {
  id: string;
  isbn: string;
  title: string;
  author: string;
  category: string;
  copiesAvailable: number;
  totalCopies: number;
}

export interface IIssuedBook {
  id: string;
  bookId: string;
  bookTitle: string;
  borrowerName: string;
  rollNo: string;
  dueDate: string;
  isOverdue: boolean;
}

export interface IReportCardSectionField {
  id: string;
  label: string;
  key: string;
  fieldType: 'TEXT' | 'NUMERIC' | 'DATE' | 'SELECT' | 'CALCULATED' | 'IMAGE' | 'QR';
  defaultValue?: string;
  required: boolean;
  isVisible: boolean;
}

export interface IReportCardSection {
  id: string;
  title: string;
  type:
    | 'HEADER'
    | 'STUDENT_INFO'
    | 'SUBJECT_MARKS_TABLE'
    | 'CO_CURRICULAR'
    | 'SKILLS'
    | 'ATTENDANCE'
    | 'REMARKS'
    | 'SIGNATURES'
    | 'QR_VERIFICATION'
    | 'CUSTOM';
  order: number;
  isVisible: boolean;
  fields: IReportCardSectionField[];
}

export interface IReportCardTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  pageSize: 'A4' | 'LETTER' | 'LEGAL';
  orientation: 'PORTRAIT' | 'LANDSCAPE';
  version: number;
  theme: {
    primaryColor: string;
    secondaryColor: string;
    accentColor: string;
    tableHeaderBg: string;
    borderColor: string;
    cardBg: string;
    fontFamily: 'System' | 'Serif' | 'Monospace';
    borderStyle: 'SOLID' | 'DOUBLE' | 'MINIMAL' | 'ORNATE' | 'NONE';
    showInstitutionLogo: boolean;
    showWatermark: boolean;
    logoUri?: string;
    backgroundUri?: string;
    backgroundOpacity: number;
    teacherSignatureUri?: string;
    principalSignatureUri?: string;
    sealUri?: string;
  };
  sections: IReportCardSection[];
  gradingScale: { minPct: number; maxPct: number; grade: string; gradePoint: number; remarks: string }[];
}

export interface IReportCardAssignment {
  id: string;
  className: string;
  examType: string;
  templateId: string;
}

export interface IStudentSubjectMark {
  code: string;
  subjectName: string;
  theory: number;
  practical: number;
  internal: number;
  maxMarks: number;
}

export interface IStudentMarksheetEntry {
  studentId: string;
  rollNo: string;
  studentName: string;
  className: string;
  subjects: IStudentSubjectMark[];
  coCurricular: { discipline: string; sports: string; creativity: string };
  skills: { criticalThinking: string; numeracy: string; communication: string };
  attendanceDays: { attended: number; working: number };
  teacherRemarks: string;
  principalRemarks: string;
}

export interface IGeneratedReportCard {
  id: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  className: string;
  examType: string;
  templateName: string;
  percentage: number;
  grade: string;
  qrHash: string;
  generatedAt: string;
  primaryColor: string;
  borderStyle: IReportCardTemplate['theme']['borderStyle'];
}

export const REPORT_CARD_COLOR_PRESETS = [
  { id: 'oxford', name: 'Royal Oxford Indigo', primary: '#4F46E5', secondary: '#1E293B', accent: '#EEF2FF', headerBg: '#4F46E5', border: '#4F46E5', cardBg: '#FFFFFF', borderStyle: 'SOLID' as const },
  { id: 'cambridge', name: 'Cambridge Emerald', primary: '#059669', secondary: '#064E3B', accent: '#ECFDF5', headerBg: '#059669', border: '#059669', cardBg: '#FFFFFF', borderStyle: 'DOUBLE' as const },
  { id: 'harvard', name: 'Harvard Crimson', primary: '#BE123C', secondary: '#881337', accent: '#FFF1F2', headerBg: '#BE123C', border: '#BE123C', cardBg: '#FFFFFF', borderStyle: 'SOLID' as const },
  { id: 'sapphire', name: 'Sapphire & Gold', primary: '#1D4ED8', secondary: '#1E3A8A', accent: '#EFF6FF', headerBg: '#1E3A8A', border: '#D97706', cardBg: '#FFFFFF', borderStyle: 'DOUBLE' as const },
  { id: 'amethyst', name: 'Imperial Amethyst', primary: '#7C3AED', secondary: '#581C87', accent: '#FAF5FF', headerBg: '#7C3AED', border: '#7C3AED', cardBg: '#FFFFFF', borderStyle: 'SOLID' as const },
  { id: 'amber', name: 'Golden Convocation', primary: '#D97706', secondary: '#78350F', accent: '#FFFBEB', headerBg: '#D97706', border: '#B45309', cardBg: '#FFFDF7', borderStyle: 'DOUBLE' as const },
  { id: 'slate', name: 'Executive Slate', primary: '#334155', secondary: '#0F172A', accent: '#F8FAFC', headerBg: '#1E293B', border: '#334155', cardBg: '#FFFFFF', borderStyle: 'MINIMAL' as const },
  { id: 'teal', name: 'Maritime Teal', primary: '#0D9488', secondary: '#134E4A', accent: '#F0FDFA', headerBg: '#0D9488', border: '#0D9488', cardBg: '#FFFFFF', borderStyle: 'SOLID' as const },
  { id: 'parchment', name: 'Heritage Parchment', primary: '#78350F', secondary: '#451A03', accent: '#FEF3C7', headerBg: '#451A03', border: '#78350F', cardBg: '#FAFAF9', borderStyle: 'ORNATE' as const },
];

export const INITIAL_STUDENTS: IStudentRecord[] = [
  { id: 'stu-1', rollNo: '10-A-01', admissionNo: 'BA-2022-849', name: 'Aria Montgomery', email: 'aria.m@beaconacademy.edu', batch: 'Grade 10 - Section A', course: 'STEM & Applied Sciences', guardianName: 'Eleanor Montgomery', guardianPhone: '+1 555-234-8901', attendancePct: 98.2, gpa: 3.92, feeStatus: 'PAID', todayStatus: 'P', learningStrength: 'Visual STEM modeling', notes: 'Exceptional scientific maturity and experimental precision.', needsAttention: false },
  { id: 'stu-2', rollNo: '10-A-02', admissionNo: 'BA-2022-850', name: 'Benjamin Hayes', email: 'ben.h@beaconacademy.edu', batch: 'Grade 10 - Section A', course: 'STEM & Applied Sciences', guardianName: 'Marcus Hayes', guardianPhone: '+1 555-234-8902', attendancePct: 92.4, gpa: 3.58, feeStatus: 'PARTIAL', todayStatus: 'P', learningStrength: 'Mathematical proofs', notes: 'Strong problem solver in calculus.', needsAttention: false },
  { id: 'stu-3', rollNo: '10-A-03', admissionNo: 'BA-2022-851', name: 'Chloe Vance', email: 'chloe.v@beaconacademy.edu', batch: 'Grade 10 - Section A', course: 'STEM & Applied Sciences', guardianName: 'Dr. Alistair Vance', guardianPhone: '+1 555-234-8903', attendancePct: 95.0, gpa: 3.79, feeStatus: 'PAID', todayStatus: 'P', learningStrength: 'Verbal reasoning', notes: 'Debate lead and consistent academic standing.', needsAttention: false },
  { id: 'stu-4', rollNo: '10-A-04', admissionNo: 'BA-2022-852', name: 'David Kim', email: 'david.k@beaconacademy.edu', batch: 'Grade 10 - Section A', course: 'STEM & Applied Sciences', guardianName: 'Jin-Woo Kim', guardianPhone: '+1 555-234-8904', attendancePct: 76.5, gpa: 2.95, feeStatus: 'OVERDUE', todayStatus: 'A', learningStrength: 'Hands-on hardware', notes: '3 consecutive Monday absences. Catch-up plan assigned.', needsAttention: true },
  { id: 'stu-5', rollNo: '8-B-01', admissionNo: 'BA-2024-312', name: 'Elena Rostova', email: 'elena.r@beaconacademy.edu', batch: 'Grade 8 - Section B', course: 'General Science & Arts', guardianName: 'Irina Rostova', guardianPhone: '+1 555-234-8905', attendancePct: 88.0, gpa: 3.35, feeStatus: 'PAID', todayStatus: 'L', learningStrength: 'Creative design', notes: 'Bus route delay noted; mid-term review needed.', needsAttention: true },
  { id: 'stu-6', rollNo: '9-A-01', admissionNo: 'BA-2023-410', name: 'Grace Hopper', email: 'grace.h@beaconacademy.edu', batch: 'Grade 9 - Section A', course: 'Robotics & Computing', guardianName: 'Admiral W. Hopper', guardianPhone: '+1 555-234-8906', attendancePct: 100, gpa: 4.0, feeStatus: 'PAID', todayStatus: 'P', learningStrength: 'Algorithmic logic', notes: 'Top Olympiad rank candidate.', needsAttention: false },
];

export const INITIAL_ADMISSIONS: IAdmissionApp[] = [
  { id: 'adm-1', candidateName: 'Noah Alexander', program: 'Grade 10 — STEM Track', entranceScore: 94, status: 'INTERVIEW', appliedDate: '2026-11-20', guardianPhone: '+1 555-812-3001' },
  { id: 'adm-2', candidateName: 'Zara Patel', program: 'Grade 9 — Robotics', entranceScore: 97, status: 'APPROVED', appliedDate: '2026-11-18', guardianPhone: '+1 555-812-3002' },
  { id: 'adm-3', candidateName: 'Lucas Brooks', program: 'Grade 8 — General', entranceScore: 81, status: 'APPLIED', appliedDate: '2026-11-24', guardianPhone: '+1 555-812-3003' },
];

export const INITIAL_TEACHERS: ITeacherRecord[] = [
  { id: 't-1', name: 'Dr. Marcus Sterling', department: 'Applied Physics', specialization: 'Electromagnetism & Mechanics', email: 'm.sterling@beaconacademy.edu', phone: '+1 555-892-1100', assignedBatches: ['Grade 10-A', 'Grade 8-B', 'Grade 9-A'], activeCourses: 3, rating: 4.9 },
  { id: 't-2', name: 'Prof. Hannah Alvarez', department: 'Mathematics', specialization: 'Calculus & Linear Algebra', email: 'h.alvarez@beaconacademy.edu', phone: '+1 555-741-2289', assignedBatches: ['Grade 10-A', 'Grade 11-A'], activeCourses: 2, rating: 4.85 },
  { id: 't-3', name: 'Ms. Mei Chen', department: 'Computer Science', specialization: 'Python, AI & Robotics', email: 'm.chen@beaconacademy.edu', phone: '+1 555-432-8871', assignedBatches: ['Grade 9-A', 'Grade 10-A'], activeCourses: 3, rating: 4.95 },
];

export const INITIAL_COURSES: ICourseRecord[] = [
  { id: 'crs-1', code: 'PHY-101', title: 'Advanced Physics & Mechanics', department: 'Sciences', credits: 4, duration: '36 Weeks', enrolledCount: 114, activeBatches: 3, leadInstructor: 'Dr. Marcus Sterling', progressPct: 68 },
  { id: 'crs-2', code: 'MTH-102', title: 'Differential Calculus & Geometry', department: 'Mathematics', credits: 4, duration: '36 Weeks', enrolledCount: 148, activeBatches: 4, leadInstructor: 'Prof. Hannah Alvarez', progressPct: 74 },
  { id: 'crs-3', code: 'CS-105', title: 'Python Algorithms & Robotics', department: 'Computing', credits: 3, duration: '24 Weeks', enrolledCount: 92, activeBatches: 2, leadInstructor: 'Ms. Mei Chen', progressPct: 85 },
];

export const INITIAL_BATCHES: IBatchRecord[] = [
  { id: 'bat-1', name: 'Grade 10 - Section A', courseTitle: 'STEM & Applied Sciences', status: 'ONGOING', schedule: 'Mon–Fri • 08:30 AM', enrolled: 38, capacity: 40, mentor: 'Dr. Marcus Sterling', room: 'Room 302' },
  { id: 'bat-2', name: 'Grade 8 - Section B', courseTitle: 'General Science & Humanities', status: 'ONGOING', schedule: 'Mon–Fri • 10:00 AM', enrolled: 34, capacity: 38, mentor: 'Ms. Clara Oswald', room: 'Room 105' },
  { id: 'bat-3', name: 'Grade 9 - Section A', courseTitle: 'Robotics & STEM Cohort', status: 'ONGOING', schedule: 'Mon–Fri • 01:30 PM', enrolled: 32, capacity: 35, mentor: 'Mr. Arthur Davies', room: 'Maker Lab' },
];

export const INITIAL_EXAMS: IExamScheduleItem[] = [
  { id: 'ex-1', title: 'Mid-Term Theory: Advanced Physics', courseCode: 'PHY-101', date: '2026-11-28', time: '09:00 AM', hall: 'Exam Hall A', maxMarks: 80, candidates: 38, status: 'LOCKED' },
  { id: 'ex-2', title: 'Practical Lab: Solenoid Induction', courseCode: 'PHY-101', date: '2026-12-04', time: '10:30 AM', hall: 'Physics Lab II', maxMarks: 20, candidates: 38, status: 'SCHEDULED' },
  { id: 'ex-3', title: 'Calculus Unit Test II', courseCode: 'MTH-102', date: '2026-11-20', time: '08:30 AM', hall: 'Room 302', maxMarks: 50, candidates: 38, status: 'GRADED' },
];

export const INITIAL_FEE_ACCOUNTS: IFeeAccountItem[] = [
  { id: 'fa-1', studentId: 'stu-1', studentName: 'Aria Montgomery', rollNo: '10-A-01', parentName: 'Eleanor Montgomery', term: 'Term 2 Tuition & Lab', totalBilled: 2400, paidAmount: 2400, outstandingBalance: 0, status: 'PAID', lastPaymentDate: '2026-11-02' },
  { id: 'fa-2', studentId: 'stu-2', studentName: 'Benjamin Hayes', rollNo: '10-A-02', parentName: 'Marcus Hayes', term: 'Term 2 Tuition & Lab', totalBilled: 2400, paidAmount: 1500, outstandingBalance: 900, status: 'PARTIAL', lastPaymentDate: '2026-11-10' },
  { id: 'fa-3', studentId: 'stu-4', studentName: 'David Kim', rollNo: '10-A-04', parentName: 'Jin-Woo Kim', term: 'Term 2 Tuition & Transport', totalBilled: 2850, paidAmount: 650, outstandingBalance: 2200, status: 'OVERDUE', lastPaymentDate: '2026-09-14' },
];

export const INITIAL_LIBRARY_BOOKS: ILibraryBook[] = [
  { id: 'bk-1', isbn: '978-0134685991', title: 'Effective TypeScript & Systems', author: 'Dan Vanderkam', category: 'Computer Science', copiesAvailable: 6, totalCopies: 8 },
  { id: 'bk-2', isbn: '978-0321982384', title: 'University Physics Vol. 2', author: 'Hugh D. Young', category: 'Physics', copiesAvailable: 12, totalCopies: 15 },
  { id: 'bk-3', isbn: '978-0596517748', title: 'Calculus Early Transcendentals', author: 'James Stewart', category: 'Mathematics', copiesAvailable: 4, totalCopies: 10 },
];

export const INITIAL_ISSUED_BOOKS: IIssuedBook[] = [
  { id: 'iss-1', bookId: 'bk-2', bookTitle: 'University Physics Vol. 2', borrowerName: 'David Kim', rollNo: '10-A-04', dueDate: '2026-11-19', isOverdue: true },
  { id: 'iss-2', bookId: 'bk-1', bookTitle: 'Effective TypeScript & Systems', borrowerName: 'Grace Hopper', rollNo: '9-A-01', dueDate: '2026-12-03', isOverdue: false },
];

export const INITIAL_REPORT_TEMPLATES: IReportCardTemplate[] = [
  {
    id: 'tpl-sec-cbse',
    name: 'Secondary School Marksheet (CBSE / Cambridge)',
    description: 'Theory, practical, internal marks, co-curricular 3-point scale, signatures & QR seal.',
    category: 'Secondary School Report Card',
    pageSize: 'A4',
    orientation: 'PORTRAIT',
    version: 2,
    theme: {
      primaryColor: '#4F46E5',
      secondaryColor: '#1E293B',
      accentColor: '#EEF2FF',
      tableHeaderBg: '#4F46E5',
      borderColor: '#4F46E5',
      cardBg: '#FFFFFF',
      fontFamily: 'System',
      borderStyle: 'SOLID',
      showInstitutionLogo: true,
      showWatermark: true,
      backgroundOpacity: 0.08,
    },
    sections: [
      {
        id: 'sec-header',
        title: 'Institution Header & Accreditation',
        type: 'HEADER',
        order: 1,
        isVisible: true,
        fields: [
          { id: 'f1', label: 'School Title', key: 'institutionName', fieldType: 'TEXT', defaultValue: 'BEACON ACADEMY INTERNATIONAL', required: true, isVisible: true },
          { id: 'f2', label: 'Affiliation', key: 'affiliation', fieldType: 'TEXT', defaultValue: 'CBSE & Cambridge International Assessment', required: true, isVisible: true },
        ],
      },
      {
        id: 'sec-student',
        title: 'Student Profile & Enrollment',
        type: 'STUDENT_INFO',
        order: 2,
        isVisible: true,
        fields: [
          { id: 'f3', label: 'Student Name', key: 'studentName', fieldType: 'TEXT', required: true, isVisible: true },
          { id: 'f4', label: 'Roll Number', key: 'rollNo', fieldType: 'TEXT', required: true, isVisible: true },
          { id: 'f5', label: 'Admission No', key: 'admissionNo', fieldType: 'TEXT', required: true, isVisible: true },
        ],
      },
      {
        id: 'sec-marks',
        title: 'Scholastic Academic Achievement',
        type: 'SUBJECT_MARKS_TABLE',
        order: 3,
        isVisible: true,
        fields: [],
      },
      {
        id: 'sec-cocurricular',
        title: 'Co-Curricular & Skills Assessment',
        type: 'CO_CURRICULAR',
        order: 4,
        isVisible: true,
        fields: [
          { id: 'f6', label: 'Discipline & Conduct', key: 'discipline', fieldType: 'SELECT', defaultValue: 'A+', required: true, isVisible: true },
          { id: 'f7', label: 'Sports & Physical Health', key: 'sports', fieldType: 'SELECT', defaultValue: 'A', required: true, isVisible: true },
        ],
      },
      {
        id: 'sec-attendance',
        title: 'Attendance & Promotion Status',
        type: 'ATTENDANCE',
        order: 5,
        isVisible: true,
        fields: [],
      },
      {
        id: 'sec-remarks',
        title: 'Faculty & Principal Remarks',
        type: 'REMARKS',
        order: 6,
        isVisible: true,
        fields: [],
      },
      {
        id: 'sec-sigs',
        title: 'Signatures, Seal & QR Verification',
        type: 'SIGNATURES',
        order: 7,
        isVisible: true,
        fields: [],
      },
    ],
    gradingScale: [
      { minPct: 90, maxPct: 100, grade: 'A+', gradePoint: 10, remarks: 'Outstanding' },
      { minPct: 80, maxPct: 89, grade: 'A', gradePoint: 9, remarks: 'Excellent' },
      { minPct: 70, maxPct: 79, grade: 'B+', gradePoint: 8, remarks: 'Very Good' },
      { minPct: 60, maxPct: 69, grade: 'B', gradePoint: 7, remarks: 'Good' },
      { minPct: 50, maxPct: 59, grade: 'C', gradePoint: 6, remarks: 'Satisfactory' },
      { minPct: 40, maxPct: 49, grade: 'D', gradePoint: 5, remarks: 'Passed' },
      { minPct: 0, maxPct: 39, grade: 'F', gradePoint: 0, remarks: 'Needs Improvement' },
    ],
  },
  {
    id: 'tpl-pri-hpc',
    name: 'Primary Holistic Progress Card (NEP Aligned)',
    description: 'Foundational literacy, numeracy, social play, and competency rubric.',
    category: 'Primary School Report Card',
    pageSize: 'A4',
    orientation: 'PORTRAIT',
    version: 1,
    theme: {
      primaryColor: '#059669',
      secondaryColor: '#064E3B',
      accentColor: '#ECFDF5',
      tableHeaderBg: '#059669',
      borderColor: '#059669',
      cardBg: '#FFFFFF',
      fontFamily: 'System',
      borderStyle: 'DOUBLE',
      showInstitutionLogo: true,
      showWatermark: false,
      backgroundOpacity: 0.08,
    },
    sections: [
      { id: 'p-h', title: 'Beacon Junior Foundation', type: 'HEADER', order: 1, isVisible: true, fields: [{ id: 'p1', label: 'Campus', key: 'campus', fieldType: 'TEXT', defaultValue: 'BEACON JUNIOR FOUNDATION', required: true, isVisible: true }] },
      { id: 'p-s', title: 'Learner Info', type: 'STUDENT_INFO', order: 2, isVisible: true, fields: [] },
      { id: 'p-m', title: 'Core Competencies & Marks', type: 'SUBJECT_MARKS_TABLE', order: 3, isVisible: true, fields: [] },
      { id: 'p-r', title: 'Teacher Reflections', type: 'REMARKS', order: 4, isVisible: true, fields: [] },
      { id: 'p-sig', title: 'Sign-offs', type: 'SIGNATURES', order: 5, isVisible: true, fields: [] },
    ],
    gradingScale: [
      { minPct: 80, maxPct: 100, grade: 'Mastered', gradePoint: 3, remarks: 'Independent Learner' },
      { minPct: 50, maxPct: 79, grade: 'Developing', gradePoint: 2, remarks: 'Steady Progress' },
      { minPct: 0, maxPct: 49, grade: 'Emerging', gradePoint: 1, remarks: 'Needs Support' },
    ],
  },
  {
    id: 'tpl-col-obe',
    name: 'University Credit & SGPA Marksheet (OBE)',
    description: 'Course credits, internal assessments, SGPA & outcome-based verification.',
    category: 'College Semester Marksheet',
    pageSize: 'LETTER',
    orientation: 'LANDSCAPE',
    version: 1,
    theme: {
      primaryColor: '#334155',
      secondaryColor: '#0F172A',
      accentColor: '#F8FAFC',
      tableHeaderBg: '#1E293B',
      borderColor: '#334155',
      cardBg: '#FFFFFF',
      fontFamily: 'Monospace',
      borderStyle: 'MINIMAL',
      showInstitutionLogo: true,
      showWatermark: true,
      backgroundOpacity: 0.08,
    },
    sections: [
      { id: 'u-h', title: 'Faculty of Applied Sciences', type: 'HEADER', order: 1, isVisible: true, fields: [{ id: 'u1', label: 'University', key: 'univ', fieldType: 'TEXT', defaultValue: 'BEACON INSTITUTE OF TECHNOLOGY', required: true, isVisible: true }] },
      { id: 'u-s', title: 'Candidate Credentials', type: 'STUDENT_INFO', order: 2, isVisible: true, fields: [] },
      { id: 'u-m', title: 'Credit Ledger', type: 'SUBJECT_MARKS_TABLE', order: 3, isVisible: true, fields: [] },
      { id: 'u-sig', title: 'Registrar Verification', type: 'SIGNATURES', order: 4, isVisible: true, fields: [] },
    ],
    gradingScale: [
      { minPct: 90, maxPct: 100, grade: 'O', gradePoint: 10, remarks: 'Outstanding' },
      { minPct: 80, maxPct: 89, grade: 'A+', gradePoint: 9, remarks: 'Excellent' },
      { minPct: 70, maxPct: 79, grade: 'A', gradePoint: 8, remarks: 'Very Good' },
      { minPct: 40, maxPct: 69, grade: 'B', gradePoint: 6, remarks: 'Pass' },
      { minPct: 0, maxPct: 39, grade: 'F', gradePoint: 0, remarks: 'Fail' },
    ],
  },
];

export const INITIAL_REPORT_ASSIGNMENTS: IReportCardAssignment[] = [
  { id: 'ra-1', className: 'Grade 10 - Section A', examType: 'Term 2 Mid-Term', templateId: 'tpl-sec-cbse' },
  { id: 'ra-2', className: 'Grade 8 - Section B', examType: 'Term 2 Mid-Term', templateId: 'tpl-pri-hpc' },
  { id: 'ra-3', className: 'Grade 9 - Section A', examType: 'Term 2 Mid-Term', templateId: 'tpl-col-obe' },
];

export const INITIAL_MARKSHEETS: IStudentMarksheetEntry[] = [
  {
    studentId: 'stu-1',
    rollNo: '10-A-01',
    studentName: 'Aria Montgomery',
    className: 'Grade 10 - Section A',
    subjects: [
      { code: 'PHY-101', subjectName: 'Advanced Physics', theory: 68, practical: 18, internal: 9, maxMarks: 100 },
      { code: 'MTH-102', subjectName: 'Differential Calculus', theory: 74, practical: 0, internal: 20, maxMarks: 100 },
      { code: 'CS-105', subjectName: 'Python & Robotics', theory: 75, practical: 19, internal: 4, maxMarks: 100 },
    ],
    coCurricular: { discipline: 'A+', sports: 'A', creativity: 'A+' },
    skills: { criticalThinking: 'Exemplary', numeracy: 'Exemplary', communication: 'Proficient' },
    attendanceDays: { attended: 108, working: 110 },
    teacherRemarks: 'Displays exceptional scientific maturity and experimental precision.',
    principalRemarks: 'Promoted with Academic Honors & STEM Distinction.',
  },
  {
    studentId: 'stu-2',
    rollNo: '10-A-02',
    studentName: 'Benjamin Hayes',
    className: 'Grade 10 - Section A',
    subjects: [
      { code: 'PHY-101', subjectName: 'Advanced Physics', theory: 60, practical: 16, internal: 8, maxMarks: 100 },
      { code: 'MTH-102', subjectName: 'Differential Calculus', theory: 66, practical: 0, internal: 18, maxMarks: 100 },
      { code: 'CS-105', subjectName: 'Python & Robotics', theory: 64, practical: 17, internal: 5, maxMarks: 100 },
    ],
    coCurricular: { discipline: 'A', sports: 'A+', creativity: 'A' },
    skills: { criticalThinking: 'Proficient', numeracy: 'Exemplary', communication: 'Proficient' },
    attendanceDays: { attended: 102, working: 110 },
    teacherRemarks: 'Strong mathematical proofs; keep refining lab documentation speed.',
    principalRemarks: 'Promoted to Next Grade.',
  },
  {
    studentId: 'stu-4',
    rollNo: '10-A-04',
    studentName: 'David Kim',
    className: 'Grade 10 - Section A',
    subjects: [
      { code: 'PHY-101', subjectName: 'Advanced Physics', theory: 48, practical: 14, internal: 7, maxMarks: 100 },
      { code: 'MTH-102', subjectName: 'Differential Calculus', theory: 52, practical: 0, internal: 15, maxMarks: 100 },
      { code: 'CS-105', subjectName: 'Python & Robotics', theory: 56, practical: 16, internal: 4, maxMarks: 100 },
    ],
    coCurricular: { discipline: 'B+', sports: 'A', creativity: 'A' },
    skills: { criticalThinking: 'Developing', numeracy: 'Proficient', communication: 'Developing' },
    attendanceDays: { attended: 84, working: 110 },
    teacherRemarks: 'Good hardware intuition; improve Monday attendance consistency.',
    principalRemarks: 'Promoted with Remedial Mentoring.',
  },
];

export const INITIAL_GENERATED_CARDS: IGeneratedReportCard[] = [
  { id: 'grc-1', studentId: 'stu-1', studentName: 'Aria Montgomery', rollNo: '10-A-01', className: 'Grade 10 - Section A', examType: 'Term 2 Mid-Term', templateName: 'Secondary School Marksheet (CBSE / Cambridge)', percentage: 95.7, grade: 'A+', qrHash: 'BOS-CERT-9A1F8420', generatedAt: '2026-11-24', primaryColor: '#4F46E5', borderStyle: 'SOLID' },
  { id: 'grc-2', studentId: 'stu-2', studentName: 'Benjamin Hayes', rollNo: '10-A-02', className: 'Grade 10 - Section A', examType: 'Term 2 Mid-Term', templateName: 'Secondary School Marksheet (CBSE / Cambridge)', percentage: 84.7, grade: 'A', qrHash: 'BOS-CERT-8B2E7114', generatedAt: '2026-11-24', primaryColor: '#4F46E5', borderStyle: 'SOLID' },
];
