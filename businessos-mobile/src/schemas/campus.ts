// ===========================================================================
// BusinessOS – Residential College Zod Validation Schemas
// ===========================================================================

import { z } from 'zod';

const phoneRegex = /^[+]?[\d\s()-]{7,20}$/;

export const LeaveRequestSchema = z.object({
  leaveType: z.enum(['HOME_VISIT', 'MEDICAL', 'PERSONAL', 'FESTIVAL', 'EXAM_PREPARATION', 'FAMILY_EMERGENCY', 'OTHER']),
  reason: z.string().trim().min(10, 'Provide a detailed reason (min 10 characters)').max(500),
  fromDate: z.string().trim().min(4, 'Start date is required'),
  toDate: z.string().trim().min(4, 'End date is required'),
  destination: z.string().trim().min(3, 'Destination city is required').max(100),
  emergencyContact: z.string().trim().regex(phoneRegex, 'Valid emergency contact required'),
});

export const GatePassVerificationSchema = z.object({
  qrData: z.string().trim().min(5, 'Scan or enter gate pass QR code'),
});

export const VisitorRegistrationSchema = z.object({
  name: z.string().trim().min(2, 'Visitor name is required').max(80),
  phone: z.string().trim().regex(phoneRegex, 'Valid phone number required'),
  idType: z.enum(['AADHAAR', 'PAN', 'DRIVING_LICENSE', 'VOTER_ID', 'PASSPORT']),
  idNumber: z.string().trim().min(4, 'ID number is required').max(30),
  purpose: z.string().trim().min(3, 'Purpose of visit is required').max(200),
  personToMeet: z.string().trim().min(2, 'Person to meet is required').max(80),
  department: z.string().trim().min(2, 'Department is required').max(50),
  vehicleNumber: z.string().trim().optional(),
});

export const HostelAttendanceSchema = z.object({
  session: z.enum(['MORNING', 'EVENING', 'NIGHT']),
  buildingId: z.string().min(1, 'Select hostel building'),
  floorId: z.string().min(1, 'Select floor'),
});

export const AssignmentSchema = z.object({
  title: z.string().trim().min(3, 'Assignment title is required').max(120),
  subjectCode: z.string().trim().min(2, 'Subject code is required'),
  batch: z.string().trim().min(2, 'Batch is required'),
  section: z.string().trim().min(1, 'Section is required'),
  maxMarks: z.string().trim().min(1, 'Max marks is required').refine(
    (v) => !Number.isNaN(Number(v)) && Number(v) > 0 && Number(v) <= 500,
    'Marks must be 1-500'
  ),
  dueDate: z.string().trim().min(4, 'Due date is required'),
  instructions: z.string().trim().min(8, 'Provide clear instructions'),
});

export const MarksEntrySchema = z.object({
  studentId: z.string().min(1, 'Select a student'),
  subjectCode: z.string().min(1, 'Select a subject'),
  obtainedMarks: z.string().trim().min(1, 'Marks are required').refine(
    (v) => !Number.isNaN(Number(v)) && Number(v) >= 0,
    'Marks must be 0 or greater'
  ),
  maxMarks: z.string().trim().min(1, 'Max marks is required').refine(
    (v) => !Number.isNaN(Number(v)) && Number(v) > 0,
    'Max marks must be greater than 0'
  ),
});

export const CampusFeePaymentSchema = z.object({
  studentId: z.string().min(1, 'Select a student'),
  feeType: z.enum(['Tuition Fee', 'Hostel Fee', 'Exam Fee', 'Library Fee', 'Lab Fee', 'Mess Fee', 'Transport Fee']),
  amountINR: z.string().trim().min(1, 'Amount is required').refine(
    (v) => !Number.isNaN(Number(v)) && Number(v) > 0,
    'Amount must be greater than 0'
  ),
  mode: z.enum(['UPI', 'CARD', 'CASH', 'NET_BANKING', 'CHEQUE', 'DD']),
  reference: z.string().trim().min(3, 'Receipt/Reference number required'),
});

export const HostelComplaintSchema = z.object({
  category: z.enum(['MAINTENANCE', 'ELECTRICAL', 'PLUMBING', 'CLEANLINESS', 'FOOD_QUALITY', 'SAFETY', 'NOISE', 'ROOMMATE', 'OTHER']),
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(120),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(500),
  priority: z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']),
});

export const CampusAdmissionSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required'),
  email: z.string().trim().email('Valid email required'),
  phone: z.string().trim().regex(phoneRegex, 'Valid phone required'),
  dateOfBirth: z.string().trim().min(4, 'Date of birth is required'),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  bloodGroup: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']),
  stream: z.enum(['SCIENCE', 'COMMERCE', 'ARTS', 'ENGINEERING', 'MANAGEMENT']),
  parentName: z.string().trim().min(2, 'Guardian name is required'),
  parentPhone: z.string().trim().regex(phoneRegex, 'Valid guardian phone required'),
  parentEmail: z.string().trim().email('Valid guardian email required'),
  address: z.string().trim().min(5, 'Address is required'),
  city: z.string().trim().min(2, 'City is required'),
  state: z.string().trim().min(2, 'State is required'),
  pincode: z.string().trim().regex(/^\d{6}$/, 'Valid 6-digit pincode required'),
  isHosteller: z.boolean(),
});

export const RoomAllocationSchema = z.object({
  studentId: z.string().min(1, 'Select a student'),
  buildingId: z.string().min(1, 'Select hostel building'),
  floorId: z.string().min(1, 'Select floor'),
  roomId: z.string().min(1, 'Select room'),
  bedNumber: z.string().trim().min(1, 'Bed number is required').refine(
    (v) => !Number.isNaN(Number(v)) && Number(v) > 0 && Number(v) <= 10,
    'Bed number must be 1-10'
  ),
});

export const LeaveApprovalSchema = z.object({
  remarks: z.string().trim().min(3, 'Remarks are required (min 3 characters)').max(300),
  action: z.enum(['APPROVE', 'REJECT']),
});
