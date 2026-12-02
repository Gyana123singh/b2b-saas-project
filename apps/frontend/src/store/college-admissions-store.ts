import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

// ===========================================================================
// BusinessOS — Residential College ERP Admissions Store
// Sessions, Enquiries, Dynamic Form Builder + Versioning, 8-Step Application,
// Document Verification, Eligibility, Exams, Interviews, Merit/Waiting Lists,
// Offers, Idempotent Payments (INR), Scholarships, Seat Matrix, Atomic Final
// Admission Confirmation (Hostel + Parent/Student Accounts), Comms & Audit Log
// ===========================================================================

export type CollegeStream = 'SCIENCE' | 'COMMERCE' | 'ARTS';
export type SessionStatus = 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
export type EnquiryPriority = 'HIGH' | 'MEDIUM' | 'LOW';
export type ApplicationStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'CORRECTION_REQUIRED'
  | 'ELIGIBLE'
  | 'INELIGIBLE'
  | 'OFFER_SENT'
  | 'OFFER_ACCEPTED'
  | 'CONFIRMED'
  | 'REJECTED';

export type DocStatus =
  | 'NOT_UPLOADED'
  | 'UPLOADED'
  | 'UNDER_REVIEW'
  | 'VERIFIED'
  | 'REJECTED'
  | 'REUPLOAD_REQUIRED';

export type PaymentStatus =
  | 'PENDING'
  | 'INITIATED'
  | 'SUCCESSFUL'
  | 'FAILED'
  | 'PARTIALLY_PAID'
  | 'REFUNDED'
  | 'PARTIALLY_REFUNDED';

export type FormFieldType =
  | 'TEXT'
  | 'TEXTAREA'
  | 'NUMBER'
  | 'EMAIL'
  | 'PHONE'
  | 'DATE'
  | 'DROPDOWN'
  | 'MULTISELECT'
  | 'RADIO'
  | 'CHECKBOX'
  | 'FILE_UPLOAD'
  | 'IMAGE_UPLOAD'
  | 'ADDRESS'
  | 'SECTION_HEADING'
  | 'INFO_TEXT'
  | 'SIGNATURE'
  | 'CONDITIONAL';

export type AdmissionPermission =
  | 'view_enquiries'
  | 'create_enquiries'
  | 'edit_enquiries'
  | 'assign_counsellors'
  | 'view_applications'
  | 'edit_applications'
  | 'verify_documents'
  | 'approve_eligibility'
  | 'manage_examinations'
  | 'enter_marks'
  | 'generate_merit_lists'
  | 'approve_admission_offers'
  | 'manage_admission_payments'
  | 'confirm_admissions'
  | 'export_student_data'
  | 'manage_admission_settings';

export type AdmissionStaffRole =
  | 'SUPER_ADMIN'
  | 'COLLEGE_OWNER'
  | 'COLLEGE_ADMIN'
  | 'ADMISSION_MANAGER'
  | 'ADMISSION_COUNSELLOR'
  | 'DATA_ENTRY_OPERATOR'
  | 'DOC_VERIFICATION_OFFICER'
  | 'ACADEMIC_COORDINATOR'
  | 'EXAMINATION_OFFICER'
  | 'ACCOUNTANT'
  | 'HOSTEL_WARDEN';

export interface IDocumentRequirement {
  id: string;
  key: string;
  label: string;
  mandatory: boolean;
  allowedTypes: ('PDF' | 'JPG' | 'JPEG' | 'PNG')[];
  maxSizeMb: number;
  applicableStreams: CollegeStream[];
  categorySpecific?: ('SC' | 'ST' | 'OBC' | 'EWS')[];
}

export interface IAdmissionSession {
  id: string;
  name: string;
  academicYear: string;
  classLevel: '+2 Year 1 (Class 11)' | '+2 Year 2 (Class 12)';
  startDate: string;
  endDate: string;
  status: SessionStatus;
  streams: CollegeStream[];
  applicationFeeINR: number;
  registrationFeeINR: number;
  admissionFeeINR: number;
  securityDepositINR: number;
  hostelAdmissionFeeINR: number;
  documentRequirements: IDocumentRequirement[];
  formVersionId: string;
  isPortalPublicOpen: boolean;
}

export interface ISubjectConfig {
  id: string;
  code: string;
  name: string;
  streams: CollegeStream[];
  isCompulsory?: boolean;
  isCustom?: boolean;
}

export interface ISeatAllocationMatrix {
  id: string;
  sessionId: string;
  stream: CollegeStream;
  totalSeats: number;
  filledSeats: number;
  hostelSeatsTotal: number;
  hostelSeatsFilled: number;
  minPercentageEligibility: number;
}

export interface IAdmissionEnquiry {
  id: string;
  enquiryNo: string;
  studentName: string;
  studentPhone: string;
  parentPhone: string;
  email: string;
  dateOfBirth: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  interestedStream: CollegeStream;
  interestedCourse: string;
  previousSchool: string;
  district: string;
  sessionId: string;
  source: 'WEBSITE' | 'WALK_IN' | 'REFERRAL' | 'SCHOOL_FAIR' | 'SOCIAL_MEDIA' | 'PHONE';
  assignedCounsellor: string;
  priority: EnquiryPriority;
  status: 'NEW' | 'FOLLOW_UP' | 'CONVERTED' | 'CLOSED';
  notes: string;
  followUpDate: string;
  followUps: { id: string; date: string; by: string; note: string; nextDate?: string }[];
  createdAt: string;
}

export interface IFormFieldDef {
  id: string;
  section: string;
  step: number;
  key: string;
  label: string;
  placeholder?: string;
  helpText?: string;
  type: FormFieldType;
  required: boolean;
  min?: number;
  max?: number;
  options?: string[];
  applicableStreams?: CollegeStream[];
  visibleCategories?: string[];
  applicantTypeOnly?: 'HOSTELLER' | 'DAY_SCHOLAR';
  conditionFieldKey?: string;
  conditionEquals?: string;
}

export interface IFormVersion {
  id: string;
  versionNumber: number;
  title: string;
  sessionId: string;
  streamScope: CollegeStream | 'ALL';
  published: boolean;
  createdAt: string;
  publishedAt?: string;
  fields: IFormFieldDef[];
}

export interface IPrevAcademicRecord {
  id: string;
  schoolName: string;
  schoolAddress: string;
  board: string;
  medium: string;
  lastCompletedClass: string;
  passingYear: string;
  rollNumber: string;
  registrationNumber: string;
  totalMarks: number;
  marksObtained: number;
  percentage: number;
  grade: string;
  resultStatus: 'PASS' | 'FAIL' | 'COMPARTMENT' | 'AWAITING';
}

export interface IApplicationDocument {
  id: string;
  docKey: string;
  label: string;
  mandatory: boolean;
  fileName?: string;
  fileType?: 'PDF' | 'JPG' | 'JPEG' | 'PNG';
  fileSizeMb?: number;
  uploadProgress: number;
  uploadedAt?: string;
  status: DocStatus;
  remarks?: string;
  rejectionReason?: string;
  history: { timestamp: string; status: DocStatus; by: string; note: string }[];
}

export interface IApplicationPayment {
  id: string;
  idempotencyKey: string;
  applicationId: string;
  applicationNo: string;
  studentName: string;
  feeHead: 'APPLICATION_FEE' | 'REGISTRATION_FEE' | 'ADMISSION_FEE' | 'SECURITY_DEPOSIT' | 'HOSTEL_FEE' | 'INSTALLMENT';
  amountINR: number;
  discountINR: number;
  scholarshipName?: string;
  netPayableINR: number;
  paidINR: number;
  mode: 'UPI' | 'NET_BANKING' | 'CARD' | 'CASH' | 'DD' | 'CHEQUE';
  status: PaymentStatus;
  receiptNo?: string;
  transactionRef?: string;
  reconciled: boolean;
  refundedINR: number;
  createdAt: string;
  failureReason?: string;
}

export interface IScholarshipRule {
  id: string;
  name: string;
  criteria: string;
  minPct: number;
  discountType: 'PERCENT' | 'FLAT_INR';
  value: number;
  active: boolean;
}

export interface IAuditLogEntry {
  id: string;
  applicationId: string;
  applicationNo: string;
  user: string;
  userRole: string;
  action: string;
  timestamp: string;
  previousValue?: string;
  newValue?: string;
  remarks?: string;
}

export interface ICommunicationEntry {
  id: string;
  dedupeKey: string;
  event: string;
  applicationId: string;
  recipient: string;
  channel: 'IN_APP' | 'EMAIL' | 'SMS' | 'WHATSAPP';
  subject: string;
  message: string;
  status: 'SENT' | 'DELIVERED' | 'FAILED';
  timestamp: string;
}

export interface INotificationTemplate {
  id: string;
  event: string;
  title: string;
  channel: 'IN_APP' | 'EMAIL' | 'SMS' | 'WHATSAPP';
  language: 'English' | 'Hindi' | 'Odia' | 'Marathi';
  body: string;
  enabled: boolean;
}

export interface IAdmissionApplication {
  id: string;
  applicationNo: string;
  sessionId: string;
  academicYear: string;
  source: 'PORTAL' | 'ENQUIRY_CONVERSION' | 'OFFLINE_DESK';
  status: ApplicationStatus;
  formVersionId: string;
  formVersionNumber: number;
  formSnapshot: IFormFieldDef[];
  customAnswers: Record<string, string | boolean | string[]>;
  createdAt: string;
  submittedAt?: string;

  // Step 1: Basic
  fullName: string;
  firstName: string;
  middleName: string;
  lastName: string;
  dateOfBirth: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  bloodGroup: string;
  nationality: string;
  religion: string;
  category: 'GEN' | 'OBC' | 'SC' | 'ST' | 'EWS';
  motherTongue: string;
  aadhaarMasked: string;
  photoFileName?: string;
  signatureFileName?: string;
  identificationMarks: string;

  // Step 2: Contact
  primaryPhone: string;
  alternatePhone: string;
  email: string;
  currentAddress: string;
  permanentAddress: string;
  state: string;
  district: string;
  block: string;
  villageOrTown: string;
  pinCode: string;
  addressProofFileName?: string;

  // Step 3: Parent & Guardian
  father: { name: string; phone: string; email: string; occupation: string; annualIncome: string; education: string; address: string };
  mother: { name: string; phone: string; email: string; occupation: string; annualIncome: string; education: string; address: string };
  guardian: { name: string; relationship: string; phone: string; email: string; address: string };
  primaryGuardianType: 'FATHER' | 'MOTHER' | 'GUARDIAN';
  emergencyContact: string;
  authorizedPickups: string;
  communicationPref: 'WHATSAPP' | 'SMS' | 'EMAIL' | 'IN_APP';

  // Step 4: Previous Academic Records
  academicRecords: IPrevAcademicRecord[];

  // Step 5: Course & Stream Selection
  firstChoiceStream: CollegeStream;
  secondChoiceStream?: CollegeStream;
  selectedSubjects: string[];
  optionalSubjects: string[];
  coursePreference: string;
  quota: 'MERIT' | 'MANAGEMENT' | 'SPORTS' | 'RESERVED';
  studyMedium: 'English' | 'Hindi' | 'Bilingual';
  hostelRequired: boolean;

  // Step 6: Residential & Medical (Restricted)
  preferredHostel: string;
  roomTypePref: 'SINGLE' | 'DOUBLE' | 'TRIPLE';
  foodPref: 'VEG' | 'NON_VEG' | 'JAIN';
  knownAllergies: string;
  medicalConditions: string;
  specialAssistance: string;

  // Step 7: Documents
  documents: IApplicationDocument[];

  // Step 8: Declaration
  studentDeclaration: boolean;
  parentDeclaration: boolean;
  accuracyConfirmed: boolean;
  termsAccepted: boolean;
  consentTimestamp?: string;

  // Evaluation / Selection Workflow
  eligibilityStatus: 'PENDING' | 'ELIGIBLE' | 'INELIGIBLE';
  eligibilityRemarks?: string;
  hallTicketNo?: string;
  entranceExamDate?: string;
  entranceScore?: number;
  interviewDate?: string;
  interviewPanel?: string;
  interviewScore?: number;
  interviewRemarks?: string;
  meritRank?: number;
  waitlistPosition?: number;
  offerStatus?: 'NOT_SENT' | 'SENT' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED';
  offerSentAt?: string;
  offerExpiresAt?: string;

  // Final Confirmation Artifacts (Strictly generated only upon Final Confirm)
  confirmedStudentId?: string;
  admissionNo?: string;
  allocatedSection?: string;
  allocatedRollNo?: string;
  allocatedHostelRoom?: string;
  studentLoginEmail?: string;
  parentLoginEmail?: string;
  confirmedAt?: string;
}

// ===========================================================================
// Initial Seeds
// ===========================================================================

export const DEFAULT_SUBJECTS: ISubjectConfig[] = [
  { id: 'sub-eng', code: 'ENG-101', name: 'English', streams: ['SCIENCE', 'COMMERCE', 'ARTS'], isCompulsory: true },
  { id: 'sub-phy', code: 'PHY-101', name: 'Physics', streams: ['SCIENCE'] },
  { id: 'sub-che', code: 'CHE-101', name: 'Chemistry', streams: ['SCIENCE'] },
  { id: 'sub-mat', code: 'MAT-101', name: 'Mathematics', streams: ['SCIENCE', 'COMMERCE'] },
  { id: 'sub-bio', code: 'BIO-101', name: 'Biology', streams: ['SCIENCE'] },
  { id: 'sub-csc', code: 'CSC-101', name: 'Computer Science', streams: ['SCIENCE', 'COMMERCE'] },
  { id: 'sub-acc', code: 'ACC-101', name: 'Accountancy', streams: ['COMMERCE'] },
  { id: 'sub-bst', code: 'BST-101', name: 'Business Studies', streams: ['COMMERCE'] },
  { id: 'sub-eco', code: 'ECO-101', name: 'Economics', streams: ['COMMERCE', 'ARTS'] },
  { id: 'sub-his', code: 'HIS-101', name: 'History', streams: ['ARTS'] },
  { id: 'sub-pol', code: 'POL-101', name: 'Political Science', streams: ['ARTS'] },
  { id: 'sub-geo', code: 'GEO-101', name: 'Geography', streams: ['ARTS', 'SCIENCE'] },
  { id: 'sub-edu', code: 'EDU-101', name: 'Education', streams: ['ARTS'] },
  { id: 'sub-soc', code: 'SOC-101', name: 'Sociology', streams: ['ARTS'] },
];

export const DEFAULT_DOC_REQUIREMENTS: IDocumentRequirement[] = [
  { id: 'dr-photo', key: 'student_photo', label: 'Student Photograph', mandatory: true, allowedTypes: ['JPG', 'JPEG', 'PNG'], maxSizeMb: 2, applicableStreams: ['SCIENCE', 'COMMERCE', 'ARTS'] },
  { id: 'dr-sig', key: 'student_signature', label: 'Student Signature', mandatory: true, allowedTypes: ['JPG', 'JPEG', 'PNG'], maxSizeMb: 1, applicableStreams: ['SCIENCE', 'COMMERCE', 'ARTS'] },
  { id: 'dr-mark', key: 'previous_marksheet', label: 'Previous Class Marksheet', mandatory: true, allowedTypes: ['PDF', 'JPG', 'JPEG', 'PNG'], maxSizeMb: 5, applicableStreams: ['SCIENCE', 'COMMERCE', 'ARTS'] },
  { id: 'dr-board', key: 'board_certificate', label: 'Board Examination Certificate', mandatory: true, allowedTypes: ['PDF', 'JPG', 'PNG'], maxSizeMb: 5, applicableStreams: ['SCIENCE', 'COMMERCE', 'ARTS'] },
  { id: 'dr-tc', key: 'transfer_certificate', label: 'Transfer Certificate (CLC/TC)', mandatory: true, allowedTypes: ['PDF', 'JPG', 'PNG'], maxSizeMb: 5, applicableStreams: ['SCIENCE', 'COMMERCE', 'ARTS'] },
  { id: 'dr-mig', key: 'migration_certificate', label: 'Migration Certificate', mandatory: false, allowedTypes: ['PDF', 'JPG'], maxSizeMb: 5, applicableStreams: ['SCIENCE', 'COMMERCE', 'ARTS'] },
  { id: 'dr-char', key: 'character_certificate', label: 'Character Certificate', mandatory: true, allowedTypes: ['PDF', 'JPG'], maxSizeMb: 5, applicableStreams: ['SCIENCE', 'COMMERCE', 'ARTS'] },
  { id: 'dr-dob', key: 'dob_proof', label: 'Date of Birth Proof', mandatory: true, allowedTypes: ['PDF', 'JPG', 'PNG'], maxSizeMb: 5, applicableStreams: ['SCIENCE', 'COMMERCE', 'ARTS'] },
  { id: 'dr-addr', key: 'address_proof', label: 'Address Proof (Aadhaar / Voter / Utility)', mandatory: true, allowedTypes: ['PDF', 'JPG', 'PNG'], maxSizeMb: 5, applicableStreams: ['SCIENCE', 'COMMERCE', 'ARTS'] },
  { id: 'dr-cat', key: 'category_certificate', label: 'Category Certificate (SC/ST/OBC/EWS)', mandatory: false, allowedTypes: ['PDF', 'JPG'], maxSizeMb: 5, applicableStreams: ['SCIENCE', 'COMMERCE', 'ARTS'], categorySpecific: ['SC', 'ST', 'OBC', 'EWS'] },
  { id: 'dr-inc', key: 'income_certificate', label: 'Income Certificate', mandatory: false, allowedTypes: ['PDF', 'JPG'], maxSizeMb: 5, applicableStreams: ['SCIENCE', 'COMMERCE', 'ARTS'] },
  { id: 'dr-dis', key: 'disability_certificate', label: 'Disability Certificate (PwD)', mandatory: false, allowedTypes: ['PDF', 'JPG'], maxSizeMb: 5, applicableStreams: ['SCIENCE', 'COMMERCE', 'ARTS'] },
  { id: 'dr-pid', key: 'parent_id', label: 'Parent / Guardian Photo ID', mandatory: true, allowedTypes: ['PDF', 'JPG', 'PNG'], maxSizeMb: 5, applicableStreams: ['SCIENCE', 'COMMERCE', 'ARTS'] },
];

export const INITIAL_FORM_FIELDS: IFormFieldDef[] = [
  { id: 'ff-1', section: 'Student Identity Extensions', step: 1, key: 'scholarship_interest', label: 'Apply for Merit/Means Scholarship?', placeholder: '', type: 'RADIO', required: false, options: ['Yes', 'No'] },
  { id: 'ff-2', section: 'Student Identity Extensions', step: 1, key: 'bpl_card_no', label: 'Scholarship Reference / BPL Card No', placeholder: 'Enter card number if applying', type: 'TEXT', required: false, conditionFieldKey: 'scholarship_interest', conditionEquals: 'Yes' },
  { id: 'ff-3', section: 'Academic Background Extensions', step: 4, key: 'olympiad_awards', label: 'District / State Olympiad or Sports Honours', placeholder: 'List achievements if any...', type: 'TEXTAREA', required: false },
  { id: 'ff-4', section: 'Hostel Safety Extensions', step: 6, key: 'hostel_bus_req', label: 'Weekend Shuttle Pass Interest', placeholder: '', type: 'CHECKBOX', required: false, applicantTypeOnly: 'HOSTELLER' },
];

export const INITIAL_SESSIONS: IAdmissionSession[] = [
  {
    id: 'ses-2026',
    name: '+2 Residential College Intake 2026-27',
    academicYear: '2026-27',
    classLevel: '+2 Year 1 (Class 11)',
    startDate: '2026-04-01',
    endDate: '2026-08-31',
    status: 'ACTIVE',
    streams: ['SCIENCE', 'COMMERCE', 'ARTS'],
    applicationFeeINR: 500,
    registrationFeeINR: 2000,
    admissionFeeINR: 25000,
    securityDepositINR: 5000,
    hostelAdmissionFeeINR: 42000,
    documentRequirements: DEFAULT_DOC_REQUIREMENTS,
    formVersionId: 'fv-1',
    isPortalPublicOpen: true,
  },
  {
    id: 'ses-2025',
    name: '+2 Residential College Intake 2025-26',
    academicYear: '2025-26',
    classLevel: '+2 Year 1 (Class 11)',
    startDate: '2025-04-01',
    endDate: '2025-08-31',
    status: 'ARCHIVED',
    streams: ['SCIENCE', 'COMMERCE', 'ARTS'],
    applicationFeeINR: 500,
    registrationFeeINR: 1500,
    admissionFeeINR: 22000,
    securityDepositINR: 5000,
    hostelAdmissionFeeINR: 38000,
    documentRequirements: DEFAULT_DOC_REQUIREMENTS,
    formVersionId: 'fv-1',
    isPortalPublicOpen: false,
  },
];

export const ROLE_PERMISSION_DEFAULTS: Record<AdmissionStaffRole, AdmissionPermission[]> = {
  SUPER_ADMIN: ['view_enquiries', 'create_enquiries', 'edit_enquiries', 'assign_counsellors', 'view_applications', 'edit_applications', 'verify_documents', 'approve_eligibility', 'manage_examinations', 'enter_marks', 'generate_merit_lists', 'approve_admission_offers', 'manage_admission_payments', 'confirm_admissions', 'export_student_data', 'manage_admission_settings'],
  COLLEGE_OWNER: ['view_enquiries', 'create_enquiries', 'edit_enquiries', 'assign_counsellors', 'view_applications', 'edit_applications', 'verify_documents', 'approve_eligibility', 'manage_examinations', 'enter_marks', 'generate_merit_lists', 'approve_admission_offers', 'manage_admission_payments', 'confirm_admissions', 'export_student_data', 'manage_admission_settings'],
  COLLEGE_ADMIN: ['view_enquiries', 'create_enquiries', 'edit_enquiries', 'assign_counsellors', 'view_applications', 'edit_applications', 'verify_documents', 'approve_eligibility', 'manage_examinations', 'enter_marks', 'generate_merit_lists', 'approve_admission_offers', 'manage_admission_payments', 'confirm_admissions', 'export_student_data', 'manage_admission_settings'],
  ADMISSION_MANAGER: ['view_enquiries', 'create_enquiries', 'edit_enquiries', 'assign_counsellors', 'view_applications', 'edit_applications', 'verify_documents', 'approve_eligibility', 'generate_merit_lists', 'approve_admission_offers', 'confirm_admissions', 'export_student_data'],
  ADMISSION_COUNSELLOR: ['view_enquiries', 'create_enquiries', 'edit_enquiries', 'view_applications'],
  DATA_ENTRY_OPERATOR: ['view_enquiries', 'create_enquiries', 'view_applications', 'edit_applications'],
  DOC_VERIFICATION_OFFICER: ['view_applications', 'verify_documents', 'approve_eligibility'],
  ACADEMIC_COORDINATOR: ['view_applications', 'approve_eligibility', 'manage_examinations', 'generate_merit_lists'],
  EXAMINATION_OFFICER: ['view_applications', 'manage_examinations', 'enter_marks', 'generate_merit_lists'],
  ACCOUNTANT: ['view_applications', 'manage_admission_payments', 'export_student_data'],
  HOSTEL_WARDEN: ['view_applications', 'confirm_admissions'],
};

function buildInitialDocs(allVerified = false): IApplicationDocument[] {
  return DEFAULT_DOC_REQUIREMENTS.map((req) => ({
    id: `doc-${req.key}`,
    docKey: req.key,
    label: req.label,
    mandatory: req.mandatory,
    fileName: allVerified || req.mandatory ? `${req.key}_verified.pdf` : undefined,
    fileType: allVerified || req.mandatory ? req.allowedTypes[0] : undefined,
    fileSizeMb: allVerified || req.mandatory ? 1.2 : undefined,
    uploadProgress: allVerified || req.mandatory ? 100 : 0,
    uploadedAt: allVerified || req.mandatory ? '2026-06-15 10:20' : undefined,
    status: allVerified ? 'VERIFIED' : req.mandatory ? 'UPLOADED' : 'NOT_UPLOADED',
    history: allVerified
      ? [{ timestamp: '2026-06-15 14:00', status: 'VERIFIED', by: 'Ms. Anjali Das (Doc Officer)', note: 'Original matched.' }]
      : [],
  }));
}

const INITIAL_APPLICATIONS: IAdmissionApplication[] = [
  {
    id: 'capp-1',
    applicationNo: 'APP-2026-1001',
    sessionId: 'ses-2026',
    academicYear: '2026-27',
    source: 'PORTAL',
    status: 'OFFER_ACCEPTED',
    formVersionId: 'fv-1',
    formVersionNumber: 1,
    formSnapshot: INITIAL_FORM_FIELDS,
    customAnswers: { scholarship_interest: 'Yes', hostel_bus_req: true },
    createdAt: '2026-06-10 09:30',
    submittedAt: '2026-06-10 10:15',
    fullName: 'Rohan Rajesh Deshmukh',
    firstName: 'Rohan',
    middleName: 'Rajesh',
    lastName: 'Deshmukh',
    dateOfBirth: '2010-04-12',
    gender: 'MALE',
    bloodGroup: 'O+',
    nationality: 'Indian',
    religion: 'Hindu',
    category: 'GEN',
    motherTongue: 'Marathi',
    aadhaarMasked: 'XXXX-XXXX-4821',
    photoFileName: 'rohan_photo.jpg',
    signatureFileName: 'rohan_sig.png',
    identificationMarks: 'Small mole on right forearm',
    primaryPhone: '+91 9823011223',
    alternatePhone: '+91 9823011224',
    email: 'rohan.deshmukh@student.in',
    currentAddress: '14 FC Road, Shivajinagar',
    permanentAddress: '14 FC Road, Shivajinagar',
    state: 'Maharashtra',
    district: 'Pune',
    block: 'Haveli',
    villageOrTown: 'Pune',
    pinCode: '411004',
    addressProofFileName: 'aadhaar_addr.pdf',
    father: { name: 'Rajesh Deshmukh', phone: '+91 9823011001', email: 'rajesh.d@parent.in', occupation: 'Civil Engineer', annualIncome: 'INR 12,00,000', education: 'B.E. Civil', address: 'Pune' },
    mother: { name: 'Sunanda Deshmukh', phone: '+91 9823011002', email: 'sunanda.d@parent.in', occupation: 'Lecturer', annualIncome: 'INR 8,00,000', education: 'M.Sc.', address: 'Pune' },
    guardian: { name: 'Rajesh Deshmukh', relationship: 'Father', phone: '+91 9823011001', email: 'rajesh.d@parent.in', address: 'Pune' },
    primaryGuardianType: 'FATHER',
    emergencyContact: '+91 9823011001',
    authorizedPickups: 'Rajesh Deshmukh (Father), Sunanda Deshmukh (Mother)',
    communicationPref: 'WHATSAPP',
    academicRecords: [
      { id: 'ar-1', schoolName: 'Fergusson High School', schoolAddress: 'Pune', board: 'CBSE', medium: 'English', lastCompletedClass: 'Class 10', passingYear: '2026', rollNumber: 'CBSE-10-4412', registrationNumber: 'REG-26-882', totalMarks: 500, marksObtained: 472, percentage: 94.4, grade: 'A1', resultStatus: 'PASS' },
    ],
    firstChoiceStream: 'SCIENCE',
    secondChoiceStream: 'COMMERCE',
    selectedSubjects: ['English', 'Physics', 'Chemistry', 'Mathematics'],
    optionalSubjects: ['Computer Science'],
    coursePreference: '+2 Science (PCM + CS)',
    quota: 'MERIT',
    studyMedium: 'English',
    hostelRequired: true,
    preferredHostel: 'Vivekananda Hostel',
    roomTypePref: 'DOUBLE',
    foodPref: 'VEG',
    knownAllergies: 'None',
    medicalConditions: 'None',
    specialAssistance: 'None',
    documents: buildInitialDocs(true),
    studentDeclaration: true,
    parentDeclaration: true,
    accuracyConfirmed: true,
    termsAccepted: true,
    consentTimestamp: '2026-06-10 10:15',
    eligibilityStatus: 'ELIGIBLE',
    eligibilityRemarks: '94.4% exceeds Science threshold (75%).',
    hallTicketNo: 'HT-2026-401',
    entranceExamDate: '2026-06-18',
    entranceScore: 92,
    interviewDate: '2026-06-21',
    interviewPanel: 'Panel A (Physics & Dean)',
    interviewScore: 18,
    interviewRemarks: 'Strong quantitative clarity.',
    meritRank: 3,
    offerStatus: 'ACCEPTED',
    offerSentAt: '2026-06-22',
    offerExpiresAt: '2026-06-30',
  },
  {
    id: 'capp-2',
    applicationNo: 'APP-2026-1002',
    sessionId: 'ses-2026',
    academicYear: '2026-27',
    source: 'ENQUIRY_CONVERSION',
    status: 'UNDER_REVIEW',
    formVersionId: 'fv-1',
    formVersionNumber: 1,
    formSnapshot: INITIAL_FORM_FIELDS,
    customAnswers: { scholarship_interest: 'No' },
    createdAt: '2026-06-14 11:00',
    submittedAt: '2026-06-14 11:45',
    fullName: 'Ananya Bikram Mohanty',
    firstName: 'Ananya',
    middleName: 'Bikram',
    lastName: 'Mohanty',
    dateOfBirth: '2010-08-21',
    gender: 'FEMALE',
    bloodGroup: 'B+',
    nationality: 'Indian',
    religion: 'Hindu',
    category: 'OBC',
    motherTongue: 'Odia',
    aadhaarMasked: 'XXXX-XXXX-9104',
    identificationMarks: 'None',
    primaryPhone: '+91 9437011225',
    alternatePhone: '',
    email: 'ananya.mohanty@student.in',
    currentAddress: 'Plot 42, Saheed Nagar',
    permanentAddress: 'Plot 42, Saheed Nagar',
    state: 'Odisha',
    district: 'Khordha',
    block: 'Bhubaneswar',
    villageOrTown: 'Bhubaneswar',
    pinCode: '751007',
    father: { name: 'Bikram Mohanty', phone: '+91 9437011005', email: 'bikram.m@parent.in', occupation: 'Business', annualIncome: 'INR 6,50,000', education: 'B.Com', address: 'Bhubaneswar' },
    mother: { name: 'Lopamudra Mohanty', phone: '+91 9437011006', email: 'lopa.m@parent.in', occupation: 'Homemaker', annualIncome: '0', education: 'Graduate', address: 'Bhubaneswar' },
    guardian: { name: 'Bikram Mohanty', relationship: 'Father', phone: '+91 9437011005', email: 'bikram.m@parent.in', address: 'Bhubaneswar' },
    primaryGuardianType: 'FATHER',
    emergencyContact: '+91 9437011005',
    authorizedPickups: 'Bikram Mohanty',
    communicationPref: 'WHATSAPP',
    academicRecords: [
      { id: 'ar-2', schoolName: 'SAI International School', schoolAddress: 'Bhubaneswar', board: 'CBSE', medium: 'English', lastCompletedClass: 'Class 10', passingYear: '2026', rollNumber: 'CBSE-10-7711', registrationNumber: 'REG-26-991', totalMarks: 500, marksObtained: 440, percentage: 88.0, grade: 'A2', resultStatus: 'PASS' },
    ],
    firstChoiceStream: 'COMMERCE',
    secondChoiceStream: 'ARTS',
    selectedSubjects: ['English', 'Accountancy', 'Business Studies', 'Economics'],
    optionalSubjects: ['Mathematics'],
    coursePreference: '+2 Commerce + Maths',
    quota: 'MERIT',
    studyMedium: 'English',
    hostelRequired: true,
    preferredHostel: 'Sarojini Hostel',
    roomTypePref: 'DOUBLE',
    foodPref: 'VEG',
    knownAllergies: 'Peanuts (Mild)',
    medicalConditions: 'None',
    specialAssistance: 'None',
    documents: buildInitialDocs(false),
    studentDeclaration: true,
    parentDeclaration: true,
    accuracyConfirmed: true,
    termsAccepted: true,
    consentTimestamp: '2026-06-14 11:45',
    eligibilityStatus: 'PENDING',
    hallTicketNo: 'HT-2026-402',
    entranceExamDate: '2026-06-18',
    entranceScore: 84,
    meritRank: 11,
    offerStatus: 'NOT_SENT',
  },
  {
    id: 'capp-3',
    applicationNo: 'APP-2026-1003',
    sessionId: 'ses-2026',
    academicYear: '2026-27',
    source: 'PORTAL',
    status: 'SUBMITTED',
    formVersionId: 'fv-1',
    formVersionNumber: 1,
    formSnapshot: INITIAL_FORM_FIELDS,
    customAnswers: { scholarship_interest: 'Yes' },
    createdAt: '2026-06-16 15:20',
    submittedAt: '2026-06-16 16:00',
    fullName: 'Kabir Sameer Kulkarni',
    firstName: 'Kabir',
    middleName: 'Sameer',
    lastName: 'Kulkarni',
    dateOfBirth: '2010-11-04',
    gender: 'MALE',
    bloodGroup: 'A+',
    nationality: 'Indian',
    religion: 'Hindu',
    category: 'SC',
    motherTongue: 'Marathi',
    aadhaarMasked: 'XXXX-XXXX-2277',
    identificationMarks: 'None',
    primaryPhone: '+91 9765011229',
    alternatePhone: '',
    email: 'kabir.k@student.in',
    currentAddress: '22 Tilak Road, Nashik',
    permanentAddress: '22 Tilak Road, Nashik',
    state: 'Maharashtra',
    district: 'Nashik',
    block: 'Nashik City',
    villageOrTown: 'Nashik',
    pinCode: '422001',
    father: { name: 'Sameer Kulkarni', phone: '+91 9765011009', email: 'sameer.k@parent.in', occupation: 'Govt Officer', annualIncome: 'INR 9,00,000', education: 'B.A.', address: 'Nashik' },
    mother: { name: 'Meera Kulkarni', phone: '+91 9765011010', email: 'meera.k@parent.in', occupation: 'Nurse', annualIncome: 'INR 5,00,000', education: 'B.Sc Nursing', address: 'Nashik' },
    guardian: { name: 'Sameer Kulkarni', relationship: 'Father', phone: '+91 9765011009', email: 'sameer.k@parent.in', address: 'Nashik' },
    primaryGuardianType: 'FATHER',
    emergencyContact: '+91 9765011009',
    authorizedPickups: 'Sameer Kulkarni',
    communicationPref: 'SMS',
    academicRecords: [
      { id: 'ar-3', schoolName: 'St. Xavier High School', schoolAddress: 'Nashik', board: 'State Board', medium: 'English', lastCompletedClass: 'Class 10', passingYear: '2026', rollNumber: 'MH-10-9102', registrationNumber: 'REG-26-512', totalMarks: 500, marksObtained: 405, percentage: 81.0, grade: 'A', resultStatus: 'PASS' },
    ],
    firstChoiceStream: 'ARTS',
    selectedSubjects: ['English', 'History', 'Political Science', 'Economics'],
    optionalSubjects: ['Sociology'],
    coursePreference: '+2 Humanities & Civil Prep',
    quota: 'RESERVED',
    studyMedium: 'English',
    hostelRequired: false,
    preferredHostel: 'Tagore Hostel',
    roomTypePref: 'TRIPLE',
    foodPref: 'VEG',
    knownAllergies: 'None',
    medicalConditions: 'None',
    specialAssistance: 'None',
    documents: buildInitialDocs(false),
    studentDeclaration: true,
    parentDeclaration: true,
    accuracyConfirmed: true,
    termsAccepted: true,
    consentTimestamp: '2026-06-16 16:00',
    eligibilityStatus: 'PENDING',
    waitlistPosition: 2,
    offerStatus: 'NOT_SENT',
  },
];

// ===========================================================================
// Store Interface & Implementation
// ===========================================================================

interface CollegeAdmissionsState {
  sessions: IAdmissionSession[];
  subjects: ISubjectConfig[];
  seatMatrix: ISeatAllocationMatrix[];
  enquiries: IAdmissionEnquiry[];
  formVersions: IFormVersion[];
  applications: IAdmissionApplication[];
  payments: IApplicationPayment[];
  scholarships: IScholarshipRule[];
  auditLogs: IAuditLogEntry[];
  communications: ICommunicationEntry[];
  templates: INotificationTemplate[];
  rolePermissions: Record<AdmissionStaffRole, AdmissionPermission[]>;
  confirmedStudentAccounts: { studentId: string; admissionNo: string; rollNo: string; name: string; stream: CollegeStream; section: string; hostelRoom?: string; studentLogin: string; parentLogin: string; confirmedAt: string }[];

  // Actions
  createSession: (s: Omit<IAdmissionSession, 'id' | 'documentRequirements' | 'formVersionId'>) => void;
  setSessionStatus: (id: string, status: SessionStatus) => void;
  togglePortalOpen: (id: string) => void;
  updateSessionFees: (id: string, fees: Partial<Pick<IAdmissionSession, 'applicationFeeINR' | 'registrationFeeINR' | 'admissionFeeINR' | 'securityDepositINR' | 'hostelAdmissionFeeINR'>>) => void;
  addDocumentRequirement: (sessionId: string, doc: Omit<IDocumentRequirement, 'id'>) => void;
  addCustomSubject: (name: string, code: string, streams: CollegeStream[]) => void;

  // Enquiries
  addEnquiry: (e: Omit<IAdmissionEnquiry, 'id' | 'enquiryNo' | 'createdAt' | 'followUps'>) => void;
  assignEnquiryCounsellor: (id: string, counsellor: string) => void;
  addEnquiryFollowUp: (id: string, by: string, note: string, nextDate?: string) => void;
  convertEnquiryToDraftApp: (enquiryId: string) => string | null;

  // Form Builder
  addFormField: (versionId: string, field: Omit<IFormFieldDef, 'id'>) => void;
  updateFormField: (versionId: string, fieldId: string, patch: Partial<IFormFieldDef>) => void;
  moveFormField: (versionId: string, fieldId: string, dir: 'UP' | 'DOWN') => void;
  duplicateFormField: (versionId: string, fieldId: string) => void;
  deleteFormField: (versionId: string, fieldId: string) => void;
  publishNewFormVersion: (baseVersionId: string, title: string, sessionId: string, streamScope: CollegeStream | 'ALL') => string;
  togglePublishVersion: (versionId: string) => void;

  // Applications (Draft / Duplicate Check / Submit)
  submitNewApplication: (
    draft: Omit<IAdmissionApplication, 'id' | 'applicationNo' | 'formVersionNumber' | 'formSnapshot' | 'createdAt' | 'documents' | 'eligibilityStatus'>,
    asDraft?: boolean,
  ) => { ok: true; applicationId: string; applicationNo: string } | { ok: false; error: string };

  // Documents & Evaluation
  uploadApplicationDocument: (appId: string, docKey: string, fileName: string, fileType: 'PDF' | 'JPG' | 'JPEG' | 'PNG', fileSizeMb: number) => { ok: boolean; error?: string };
  verifyDocument: (appId: string, docKey: string, status: DocStatus, by: string, remarks: string) => void;
  setEligibility: (appId: string, status: 'ELIGIBLE' | 'INELIGIBLE', remarks: string, by: string) => void;
  scheduleExamAndEnterMarks: (appId: string, examDate: string, score: number, by: string) => void;
  scheduleInterviewAndScore: (appId: string, interviewDate: string, panel: string, score: number, remarks: string, by: string) => void;
  sendAdmissionOffer: (appId: string, by: string) => void;
  respondToOffer: (appId: string, accept: boolean, by: string) => void;

  // Payments (Idempotent)
  recordPayment: (input: {
    idempotencyKey: string;
    applicationId: string;
    feeHead: IApplicationPayment['feeHead'];
    amountINR: number;
    discountINR: number;
    scholarshipName?: string;
    mode: IApplicationPayment['mode'];
    simulateFail?: boolean;
  }) => { ok: boolean; duplicate?: boolean; receiptNo?: string; error?: string };
  retryFailedPayment: (paymentId: string) => void;
  refundPayment: (paymentId: string, amountINR: number) => void;

  // Atomic Final Confirmation (No Duplicate Students)
  confirmFinalAdmission: (appId: string, by: string) => {
    ok: boolean;
    error?: string;
    admissionNo?: string;
    studentId?: string;
  };

  // Notifications & RBAC
  sendNotificationEvent: (event: string, applicationId: string, recipient: string, channel: 'IN_APP' | 'EMAIL' | 'SMS' | 'WHATSAPP', subject: string, message: string, dedupeKey: string) => void;
  retryCommunication: (commId: string) => void;
  toggleRolePermission: (role: AdmissionStaffRole, perm: AdmissionPermission) => void;
  hasPermission: (role: AdmissionStaffRole, perm: AdmissionPermission) => boolean;
}

export const useCollegeAdmissionsStore = create<CollegeAdmissionsState>()(
  persist(
    (set, get) => ({
      sessions: INITIAL_SESSIONS,
      subjects: DEFAULT_SUBJECTS,
      seatMatrix: [
        { id: 'sm-sci', sessionId: 'ses-2026', stream: 'SCIENCE', totalSeats: 180, filledSeats: 112, hostelSeatsTotal: 140, hostelSeatsFilled: 92, minPercentageEligibility: 75 },
        { id: 'sm-com', sessionId: 'ses-2026', stream: 'COMMERCE', totalSeats: 160, filledSeats: 94, hostelSeatsTotal: 110, hostelSeatsFilled: 68, minPercentageEligibility: 60 },
        { id: 'sm-art', sessionId: 'ses-2026', stream: 'ARTS', totalSeats: 160, filledSeats: 78, hostelSeatsTotal: 100, hostelSeatsFilled: 52, minPercentageEligibility: 50 },
      ],
      enquiries: [
        {
          id: 'enq-1',
          enquiryNo: 'ENQ-2026-014',
          studentName: 'Aarohi Pradhan',
          studentPhone: '+91 9861022110',
          parentPhone: '+91 9861022111',
          email: 'aarohi.p@mail.in',
          dateOfBirth: '2010-03-19',
          gender: 'FEMALE',
          interestedStream: 'SCIENCE',
          interestedCourse: '+2 Science (PCB + CS)',
          previousSchool: 'DAV Public School',
          district: 'Cuttack',
          sessionId: 'ses-2026',
          source: 'WEBSITE',
          assignedCounsellor: 'Ms. Rekha Menon',
          priority: 'HIGH',
          status: 'FOLLOW_UP',
          notes: 'Interested in NEET integrated residential batch with AC hostel.',
          followUpDate: '2026-11-30',
          followUps: [{ id: 'fu-1', date: '2026-11-26', by: 'Ms. Rekha Menon', note: 'Shared prospectus & hostel fee structure over call.', nextDate: '2026-11-30' }],
          createdAt: '2026-11-25 14:15',
        },
        {
          id: 'enq-2',
          enquiryNo: 'ENQ-2026-015',
          studentName: 'Devansh Joshi',
          studentPhone: '+91 9822044551',
          parentPhone: '+91 9822044552',
          email: 'devansh.j@mail.in',
          dateOfBirth: '2010-07-08',
          gender: 'MALE',
          interestedStream: 'COMMERCE',
          interestedCourse: '+2 Commerce (CA Foundation Track)',
          previousSchool: 'Modern High School',
          district: 'Pune',
          sessionId: 'ses-2026',
          source: 'WALK_IN',
          assignedCounsellor: 'Mr. Vikram Rao',
          priority: 'MEDIUM',
          status: 'NEW',
          notes: 'Day scholar applicant seeking scholarship details.',
          followUpDate: '2026-12-01',
          followUps: [],
          createdAt: '2026-11-26 11:10',
        },
      ],
      formVersions: [
        {
          id: 'fv-1',
          versionNumber: 1,
          title: 'Standard +2 Residential Application v1',
          sessionId: 'ses-2026',
          streamScope: 'ALL',
          published: true,
          createdAt: '2026-03-15',
          publishedAt: '2026-04-01',
          fields: INITIAL_FORM_FIELDS,
        },
      ],
      applications: INITIAL_APPLICATIONS,
      payments: [
        {
          id: 'pay-1',
          idempotencyKey: 'idem-app-1001-adm',
          applicationId: 'capp-1',
          applicationNo: 'APP-2026-1001',
          studentName: 'Rohan Rajesh Deshmukh',
          feeHead: 'ADMISSION_FEE',
          amountINR: 74500,
          discountINR: 5000,
          scholarshipName: '90%+ Merit Scholar Waiver',
          netPayableINR: 69500,
          paidINR: 69500,
          mode: 'UPI',
          status: 'SUCCESSFUL',
          receiptNo: 'ADM-RCP-2026-081',
          transactionRef: 'UPI-631984221',
          reconciled: true,
          refundedINR: 0,
          createdAt: '2026-06-23 11:20',
        },
        {
          id: 'pay-2',
          idempotencyKey: 'idem-app-1002-appfee',
          applicationId: 'capp-2',
          applicationNo: 'APP-2026-1002',
          studentName: 'Ananya Bikram Mohanty',
          feeHead: 'APPLICATION_FEE',
          amountINR: 500,
          discountINR: 0,
          netPayableINR: 500,
          paidINR: 0,
          mode: 'NET_BANKING',
          status: 'FAILED',
          reconciled: false,
          refundedINR: 0,
          createdAt: '2026-06-14 11:50',
          failureReason: 'Bank gateway timeout — retry available.',
        },
      ],
      scholarships: [
        { id: 'sch-1', name: '90%+ Merit Scholar Waiver', criteria: 'Class 10 Board >= 90%', minPct: 90, discountType: 'FLAT_INR', value: 5000, active: true },
        { id: 'sch-2', name: 'State Sports Quota Grant', criteria: 'State/National Medal', minPct: 60, discountType: 'PERCENT', value: 15, active: true },
        { id: 'sch-3', name: 'EWS / Means Support', criteria: 'Annual income < INR 2.5L', minPct: 55, discountType: 'FLAT_INR', value: 10000, active: true },
      ],
      auditLogs: [
        { id: 'aud-1', applicationId: 'capp-1', applicationNo: 'APP-2026-1001', user: 'Rohan Rajesh Deshmukh', userRole: 'Applicant', action: 'APPLICATION_SUBMITTED', timestamp: '2026-06-10 10:15', newValue: 'SUBMITTED', remarks: 'Submitted under Form v1.' },
        { id: 'aud-2', applicationId: 'capp-1', applicationNo: 'APP-2026-1001', user: 'Ms. Anjali Das', userRole: 'DOC_VERIFICATION_OFFICER', action: 'DOCUMENTS_VERIFIED', timestamp: '2026-06-15 14:00', previousValue: 'UPLOADED', newValue: 'VERIFIED', remarks: 'All 13 docs verified.' },
        { id: 'aud-3', applicationId: 'capp-1', applicationNo: 'APP-2026-1001', user: 'Dr. Amit Joshi', userRole: 'ACADEMIC_COORDINATOR', action: 'OFFER_ACCEPTED', timestamp: '2026-06-23 11:25', previousValue: 'OFFER_SENT', newValue: 'OFFER_ACCEPTED', remarks: 'Ready for Final Confirmation.' },
      ],
      communications: [
        { id: 'com-1', dedupeKey: 'OFFER_SENT:capp-1:WHATSAPP', event: 'ADMISSION_OFFER_SENT', applicationId: 'capp-1', recipient: '+91 9823011001', channel: 'WHATSAPP', subject: 'Admission Offer Issued', message: 'Congratulations! Rohan Deshmukh selected for +2 Science.', status: 'DELIVERED', timestamp: '2026-06-22 16:00' },
      ],
      templates: [
        { id: 'tpl-1', event: 'APPLICATION_SUBMITTED', title: 'Application Confirmation', channel: 'EMAIL', language: 'English', body: 'Dear {{studentName}}, Application {{applicationNo}} has been received for {{sessionName}}.', enabled: true },
        { id: 'tpl-2', event: 'DOCUMENT_REJECTED', title: 'Document Re-upload Required', channel: 'WHATSAPP', language: 'English', body: 'Hello {{parentName}}, document {{docLabel}} for {{applicationNo}} needs re-upload: {{reason}}.', enabled: true },
        { id: 'tpl-3', event: 'ADMISSION_CONFIRMED', title: 'Welcome & Admission Confirmation', channel: 'EMAIL', language: 'English', body: 'Welcome to Nalanda Residential College! Admission No: {{admissionNo}}, Student ID: {{studentId}}, Hostel: {{hostelRoom}}.', enabled: true },
      ],
      rolePermissions: ROLE_PERMISSION_DEFAULTS,
      confirmedStudentAccounts: [],

      createSession: (s) =>
        set((st) => ({
          sessions: [
            { ...s, id: `ses-${Date.now()}`, documentRequirements: DEFAULT_DOC_REQUIREMENTS, formVersionId: st.formVersions.find((f) => f.published)?.id ?? 'fv-1' },
            ...st.sessions,
          ],
        })),

      setSessionStatus: (id, status) =>
        set((st) => ({ sessions: st.sessions.map((s) => (s.id === id ? { ...s, status } : s)) })),

      togglePortalOpen: (id) =>
        set((st) => ({ sessions: st.sessions.map((s) => (s.id === id ? { ...s, isPortalPublicOpen: !s.isPortalPublicOpen } : s)) })),

      updateSessionFees: (id, fees) =>
        set((st) => ({ sessions: st.sessions.map((s) => (s.id === id ? { ...s, ...fees } : s)) })),

      addDocumentRequirement: (sessionId, doc) =>
        set((st) => ({
          sessions: st.sessions.map((s) =>
            s.id === sessionId ? { ...s, documentRequirements: [...s.documentRequirements, { ...doc, id: `dr-${Date.now()}` }] } : s,
          ),
        })),

      addCustomSubject: (name, code, streams) =>
        set((st) => ({
          subjects: [...st.subjects, { id: `sub-${Date.now()}`, name, code: code.toUpperCase(), streams, isCustom: true }],
        })),

      addEnquiry: (e) =>
        set((st) => ({
          enquiries: [
            { ...e, id: `enq-${Date.now()}`, enquiryNo: `ENQ-2026-${String(st.enquiries.length + 101)}`, createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '), followUps: [] },
            ...st.enquiries,
          ],
        })),

      assignEnquiryCounsellor: (id, counsellor) =>
        set((st) => ({ enquiries: st.enquiries.map((e) => (e.id === id ? { ...e, assignedCounsellor: counsellor } : e)) })),

      addEnquiryFollowUp: (id, by, note, nextDate) =>
        set((st) => ({
          enquiries: st.enquiries.map((e) =>
            e.id === id
              ? {
                  ...e,
                  status: 'FOLLOW_UP',
                  followUpDate: nextDate ?? e.followUpDate,
                  followUps: [{ id: `fu-${Date.now()}`, date: new Date().toISOString().split('T')[0], by, note, nextDate }, ...e.followUps],
                }
              : e,
          ),
        })),

      convertEnquiryToDraftApp: (enquiryId) => {
        const st = get();
        const enq = st.enquiries.find((e) => e.id === enquiryId);
        if (!enq) return null;
        const fv = st.formVersions.find((v) => v.published) ?? st.formVersions[0];
        const appNo = `APP-2026-${1001 + st.applications.length}`;
        const appId = `capp-${Date.now()}`;
        const parts = enq.studentName.trim().split(' ');
        const app: IAdmissionApplication = {
          id: appId,
          applicationNo: appNo,
          sessionId: enq.sessionId,
          academicYear: st.sessions.find((s) => s.id === enq.sessionId)?.academicYear ?? '2026-27',
          source: 'ENQUIRY_CONVERSION',
          status: 'DRAFT',
          formVersionId: fv.id,
          formVersionNumber: fv.versionNumber,
          formSnapshot: JSON.parse(JSON.stringify(fv.fields)),
          customAnswers: {},
          createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
          fullName: enq.studentName,
          firstName: parts[0] ?? enq.studentName,
          middleName: parts.length > 2 ? parts.slice(1, -1).join(' ') : '',
          lastName: parts.length > 1 ? parts[parts.length - 1] : '',
          dateOfBirth: enq.dateOfBirth,
          gender: enq.gender,
          bloodGroup: 'O+',
          nationality: 'Indian',
          religion: '',
          category: 'GEN',
          motherTongue: 'Hindi',
          aadhaarMasked: '',
          identificationMarks: '',
          primaryPhone: enq.studentPhone,
          alternatePhone: '',
          email: enq.email,
          currentAddress: enq.district,
          permanentAddress: enq.district,
          state: 'Maharashtra',
          district: enq.district,
          block: '',
          villageOrTown: '',
          pinCode: '411001',
          father: { name: '', phone: enq.parentPhone, email: '', occupation: '', annualIncome: '', education: '', address: '' },
          mother: { name: '', phone: '', email: '', occupation: '', annualIncome: '', education: '', address: '' },
          guardian: { name: '', relationship: '', phone: enq.parentPhone, email: '', address: '' },
          primaryGuardianType: 'FATHER',
          emergencyContact: enq.parentPhone,
          authorizedPickups: '',
          communicationPref: 'WHATSAPP',
          academicRecords: [
            { id: `ar-${Date.now()}`, schoolName: enq.previousSchool, schoolAddress: enq.district, board: 'CBSE', medium: 'English', lastCompletedClass: 'Class 10', passingYear: '2026', rollNumber: '', registrationNumber: '', totalMarks: 500, marksObtained: 400, percentage: 80, grade: 'A', resultStatus: 'PASS' },
          ],
          firstChoiceStream: enq.interestedStream,
          selectedSubjects: ['English'],
          optionalSubjects: [],
          coursePreference: enq.interestedCourse,
          quota: 'MERIT',
          studyMedium: 'English',
          hostelRequired: true,
          preferredHostel: 'Vivekananda Hostel',
          roomTypePref: 'DOUBLE',
          foodPref: 'VEG',
          knownAllergies: 'None',
          medicalConditions: 'None',
          specialAssistance: 'None',
          documents: DEFAULT_DOC_REQUIREMENTS.map((r) => ({ id: `doc-${r.key}`, docKey: r.key, label: r.label, mandatory: r.mandatory, uploadProgress: 0, status: 'NOT_UPLOADED', history: [] })),
          studentDeclaration: false,
          parentDeclaration: false,
          accuracyConfirmed: false,
          termsAccepted: false,
          eligibilityStatus: 'PENDING',
        };
        set((s) => ({
          applications: [app, ...s.applications],
          enquiries: s.enquiries.map((e) => (e.id === enquiryId ? { ...e, status: 'CONVERTED' } : e)),
          auditLogs: [{ id: `aud-${Date.now()}`, applicationId: appId, applicationNo: appNo, user: 'Admissions Desk', userRole: 'ADMISSION_COUNSELLOR', action: 'CONVERTED_FROM_ENQUIRY', timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '), newValue: 'DRAFT', remarks: `From ${enq.enquiryNo}` }, ...s.auditLogs],
        }));
        return appId;
      },

      addFormField: (versionId, field) =>
        set((st) => ({
          formVersions: st.formVersions.map((fv) =>
            fv.id === versionId ? { ...fv, fields: [...fv.fields, { ...field, id: `ff-${Date.now()}` }] } : fv,
          ),
        })),

      updateFormField: (versionId, fieldId, patch) =>
        set((st) => ({
          formVersions: st.formVersions.map((fv) =>
            fv.id === versionId ? { ...fv, fields: fv.fields.map((f) => (f.id === fieldId ? { ...f, ...patch } : f)) } : fv,
          ),
        })),

      moveFormField: (versionId, fieldId, dir) =>
        set((st) => ({
          formVersions: st.formVersions.map((fv) => {
            if (fv.id !== versionId) return fv;
            const idx = fv.fields.findIndex((f) => f.id === fieldId);
            if (idx < 0) return fv;
            const swap = dir === 'UP' ? idx - 1 : idx + 1;
            if (swap < 0 || swap >= fv.fields.length) return fv;
            const next = [...fv.fields];
            [next[idx], next[swap]] = [next[swap], next[idx]];
            return { ...fv, fields: next };
          }),
        })),

      duplicateFormField: (versionId, fieldId) =>
        set((st) => ({
          formVersions: st.formVersions.map((fv) => {
            if (fv.id !== versionId) return fv;
            const orig = fv.fields.find((f) => f.id === fieldId);
            if (!orig) return fv;
            return {
              ...fv,
              fields: [...fv.fields, { ...orig, id: `ff-${Date.now()}`, key: `${orig.key}_copy`, label: `${orig.label} (Copy)` }],
            };
          }),
        })),

      deleteFormField: (versionId, fieldId) =>
        set((st) => ({
          formVersions: st.formVersions.map((fv) =>
            fv.id === versionId ? { ...fv, fields: fv.fields.filter((f) => f.id !== fieldId) } : fv,
          ),
        })),

      publishNewFormVersion: (baseVersionId, title, sessionId, streamScope) => {
        const st = get();
        const base = st.formVersions.find((f) => f.id === baseVersionId) ?? st.formVersions[0];
        const nextNum = Math.max(0, ...st.formVersions.map((f) => f.versionNumber)) + 1;
        const newId = `fv-${Date.now()}`;
        const newVer: IFormVersion = {
          id: newId,
          versionNumber: nextNum,
          title,
          sessionId,
          streamScope,
          published: true,
          createdAt: new Date().toISOString().split('T')[0],
          publishedAt: new Date().toISOString().split('T')[0],
          fields: JSON.parse(JSON.stringify(base.fields)),
        };
        set((s) => ({
          formVersions: [newVer, ...s.formVersions.map((f) => ({ ...f, published: f.sessionId === sessionId ? false : f.published }))],
          sessions: s.sessions.map((ses) => (ses.id === sessionId ? { ...ses, formVersionId: newId } : ses)),
        }));
        return newId;
      },

      togglePublishVersion: (versionId) =>
        set((st) => ({
          formVersions: st.formVersions.map((fv) => (fv.id === versionId ? { ...fv, published: !fv.published } : fv)),
        })),

      submitNewApplication: (draft, asDraft = false) => {
        const st = get();
        // Duplicate application detection for same session
        const dup = st.applications.find(
          (a) =>
            a.sessionId === draft.sessionId &&
            ((draft.email && a.email.toLowerCase() === draft.email.toLowerCase()) ||
              (draft.primaryPhone && a.primaryPhone.replace(/\s+/g, '') === draft.primaryPhone.replace(/\s+/g, ''))),
        );
        if (dup) {
          return {
            ok: false,
            error: `Duplicate application detected (${dup.applicationNo}) for this email/phone in the selected admission session.`,
          };
        }

        const fv = st.formVersions.find((v) => v.id === draft.formVersionId) ?? st.formVersions[0];
        const appNo = `APP-2026-${1001 + st.applications.length}`;
        const appId = `capp-${Date.now()}`;
        const sessionDocs = st.sessions.find((s) => s.id === draft.sessionId)?.documentRequirements ?? DEFAULT_DOC_REQUIREMENTS;
        const now = new Date().toISOString().slice(0, 16).replace('T', ' ');

        const newApp: IAdmissionApplication = {
          ...draft,
          id: appId,
          applicationNo: appNo,
          status: asDraft ? 'DRAFT' : 'SUBMITTED',
          formVersionId: fv.id,
          formVersionNumber: fv.versionNumber,
          formSnapshot: JSON.parse(JSON.stringify(fv.fields)),
          createdAt: now,
          submittedAt: asDraft ? undefined : now,
          eligibilityStatus: 'PENDING',
          documents: sessionDocs.map((req) => ({
            id: `doc-${req.key}`,
            docKey: req.key,
            label: req.label,
            mandatory: req.mandatory,
            uploadProgress: req.mandatory && !asDraft ? 100 : 0,
            fileName: req.mandatory && !asDraft ? `${req.key}_uploaded.pdf` : undefined,
            fileType: req.mandatory && !asDraft ? req.allowedTypes[0] : undefined,
            fileSizeMb: req.mandatory && !asDraft ? 1.1 : undefined,
            uploadedAt: req.mandatory && !asDraft ? now : undefined,
            status: req.mandatory && !asDraft ? 'UPLOADED' : 'NOT_UPLOADED',
            history: req.mandatory && !asDraft ? [{ timestamp: now, status: 'UPLOADED', by: draft.fullName, note: 'Uploaded with application.' }] : [],
          })),
        };

        set((s) => ({
          applications: [newApp, ...s.applications],
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              applicationId: appId,
              applicationNo: appNo,
              user: draft.fullName,
              userRole: 'Applicant',
              action: asDraft ? 'APPLICATION_DRAFT_SAVED' : 'APPLICATION_SUBMITTED',
              timestamp: now,
              newValue: newApp.status,
              remarks: `Preserved Form v${fv.versionNumber}. Admission No pending approval.`,
            },
            ...s.auditLogs,
          ],
        }));

        if (!asDraft) {
          get().sendNotificationEvent(
            'APPLICATION_SUBMITTED',
            appId,
            draft.email,
            'EMAIL',
            `Application ${appNo} Received`,
            `Dear ${draft.fullName}, your application ${appNo} has been submitted under Form v${fv.versionNumber}.`,
            `SUBMIT:${appId}:EMAIL`,
          );
        }

        return { ok: true, applicationId: appId, applicationNo: appNo };
      },

      uploadApplicationDocument: (appId, docKey, fileName, fileType, fileSizeMb) => {
        const allowed: ('PDF' | 'JPG' | 'JPEG' | 'PNG')[] = ['PDF', 'JPG', 'JPEG', 'PNG'];
        if (!allowed.includes(fileType)) {
          return { ok: false, error: 'Unsupported format. Allowed: PDF, JPG, JPEG, PNG.' };
        }
        if (fileSizeMb > 5) {
          return { ok: false, error: 'File exceeds 5 MB maximum limit.' };
        }
        const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
        set((st) => ({
          applications: st.applications.map((a) => {
            if (a.id !== appId) return a;
            return {
              ...a,
              documents: a.documents.map((d) =>
                d.docKey === docKey
                  ? {
                      ...d,
                      fileName,
                      fileType,
                      fileSizeMb,
                      uploadProgress: 100,
                      uploadedAt: now,
                      status: 'UPLOADED',
                      history: [{ timestamp: now, status: 'UPLOADED', by: a.fullName, note: `Uploaded ${fileName}` }, ...d.history],
                    }
                  : d,
              ),
            };
          }),
        }));
        return { ok: true };
      },

      verifyDocument: (appId, docKey, status, by, remarks) => {
        const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
        const app = get().applications.find((a) => a.id === appId);
        if (!app) return;
        const doc = app.documents.find((d) => d.docKey === docKey);
        set((st) => ({
          applications: st.applications.map((a) =>
            a.id === appId
              ? {
                  ...a,
                  documents: a.documents.map((d) =>
                    d.docKey === docKey
                      ? {
                          ...d,
                          status,
                          remarks,
                          rejectionReason: status === 'REJECTED' || status === 'REUPLOAD_REQUIRED' ? remarks : undefined,
                          history: [{ timestamp: now, status, by, note: remarks }, ...d.history],
                        }
                      : d,
                  ),
                }
              : a,
          ),
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              applicationId: appId,
              applicationNo: app.applicationNo,
              user: by,
              userRole: 'DOC_VERIFICATION_OFFICER',
              action: `DOCUMENT_${status}`,
              timestamp: now,
              previousValue: doc?.status,
              newValue: status,
              remarks: `${doc?.label ?? docKey}: ${remarks}`,
            },
            ...st.auditLogs,
          ],
        }));

        if (status === 'REJECTED' || status === 'REUPLOAD_REQUIRED') {
          get().sendNotificationEvent(
            'DOCUMENT_REJECTED',
            appId,
            app.father.phone || app.primaryPhone,
            'WHATSAPP',
            'Document Correction Required',
            `Hello, document "${doc?.label ?? docKey}" for ${app.applicationNo} requires attention: ${remarks}`,
            `DOC_${status}:${appId}:${docKey}`,
          );
        }
      },

      setEligibility: (appId, status, remarks, by) => {
        const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
        const app = get().applications.find((a) => a.id === appId);
        if (!app) return;
        set((st) => ({
          applications: st.applications.map((a) =>
            a.id === appId
              ? { ...a, eligibilityStatus: status, eligibilityRemarks: remarks, status: status === 'INELIGIBLE' ? 'INELIGIBLE' : 'ELIGIBLE' }
              : a,
          ),
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              applicationId: appId,
              applicationNo: app.applicationNo,
              user: by,
              userRole: 'ACADEMIC_COORDINATOR',
              action: 'ELIGIBILITY_UPDATED',
              timestamp: now,
              previousValue: app.eligibilityStatus,
              newValue: status,
              remarks,
            },
            ...st.auditLogs,
          ],
        }));
      },

      scheduleExamAndEnterMarks: (appId, examDate, score, by) => {
        const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
        const app = get().applications.find((a) => a.id === appId);
        if (!app) return;
        const hallTicketNo = app.hallTicketNo ?? `HT-2026-${400 + Math.floor(Math.random() * 500)}`;
        set((st) => ({
          applications: st.applications.map((a) =>
            a.id === appId ? { ...a, entranceExamDate: examDate, entranceScore: score, hallTicketNo } : a,
          ),
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              applicationId: appId,
              applicationNo: app.applicationNo,
              user: by,
              userRole: 'EXAMINATION_OFFICER',
              action: 'ENTRANCE_MARKS_RECORDED',
              timestamp: now,
              newValue: `Score: ${score}/100 (Hall Ticket ${hallTicketNo})`,
              remarks: `Exam date ${examDate}`,
            },
            ...st.auditLogs,
          ],
        }));
      },

      scheduleInterviewAndScore: (appId, interviewDate, panel, score, remarks, by) => {
        const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
        const app = get().applications.find((a) => a.id === appId);
        if (!app) return;
        const compositeRank = Math.max(1, Math.round((100 - (app.entranceScore ?? 75)) * 0.5 + (20 - score)));
        set((st) => ({
          applications: st.applications.map((a) =>
            a.id === appId
              ? { ...a, interviewDate, interviewPanel: panel, interviewScore: score, interviewRemarks: remarks, meritRank: compositeRank }
              : a,
          ),
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              applicationId: appId,
              applicationNo: app.applicationNo,
              user: by,
              userRole: 'ACADEMIC_COORDINATOR',
              action: 'INTERVIEW_EVALUATED',
              timestamp: now,
              newValue: `${score}/20 • Merit Rank #${compositeRank}`,
              remarks,
            },
            ...st.auditLogs,
          ],
        }));
      },

      sendAdmissionOffer: (appId, by) => {
        const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
        const app = get().applications.find((a) => a.id === appId);
        if (!app) return;
        set((st) => ({
          applications: st.applications.map((a) =>
            a.id === appId
              ? { ...a, offerStatus: 'SENT', offerSentAt: now.split(' ')[0], offerExpiresAt: '2026-12-15', status: 'OFFER_SENT' }
              : a,
          ),
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              applicationId: appId,
              applicationNo: app.applicationNo,
              user: by,
              userRole: 'ADMISSION_MANAGER',
              action: 'ADMISSION_OFFER_SENT',
              timestamp: now,
              newValue: 'OFFER_SENT',
              remarks: 'Valid until 2026-12-15',
            },
            ...st.auditLogs,
          ],
        }));
        get().sendNotificationEvent(
          'ADMISSION_OFFER_SENT',
          appId,
          app.email,
          'EMAIL',
          `Admission Offer for ${app.firstChoiceStream}`,
          `Congratulations ${app.fullName}! Accept your offer before 2026-12-15.`,
          `OFFER_SENT:${appId}`,
        );
      },

      respondToOffer: (appId, accept, by) => {
        const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
        const app = get().applications.find((a) => a.id === appId);
        if (!app) return;
        set((st) => ({
          applications: st.applications.map((a) =>
            a.id === appId
              ? { ...a, offerStatus: accept ? 'ACCEPTED' : 'DECLINED', status: accept ? 'OFFER_ACCEPTED' : 'REJECTED' }
              : a,
          ),
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              applicationId: appId,
              applicationNo: app.applicationNo,
              user: by,
              userRole: 'Applicant / Manager',
              action: accept ? 'OFFER_ACCEPTED' : 'OFFER_DECLINED',
              timestamp: now,
              newValue: accept ? 'OFFER_ACCEPTED' : 'REJECTED',
            },
            ...st.auditLogs,
          ],
        }));
      },

      recordPayment: ({ idempotencyKey, applicationId, feeHead, amountINR, discountINR, scholarshipName, mode, simulateFail }) => {
        const st = get();
        // Idempotency protection: never create duplicate payment for same idempotencyKey
        const existing = st.payments.find((p) => p.idempotencyKey === idempotencyKey && p.status === 'SUCCESSFUL');
        if (existing) {
          return { ok: true, duplicate: true, receiptNo: existing.receiptNo };
        }
        const app = st.applications.find((a) => a.id === applicationId);
        if (!app) return { ok: false, error: 'Application not found.' };

        const netPayableINR = Math.max(0, amountINR - discountINR);
        const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
        const payId = `pay-${Date.now()}`;

        if (simulateFail) {
          set((s) => ({
            payments: [
              {
                id: payId,
                idempotencyKey,
                applicationId,
                applicationNo: app.applicationNo,
                studentName: app.fullName,
                feeHead,
                amountINR,
                discountINR,
                scholarshipName,
                netPayableINR,
                paidINR: 0,
                mode,
                status: 'FAILED',
                reconciled: false,
                refundedINR: 0,
                createdAt: now,
                failureReason: 'Simulated bank gateway error — safe to retry.',
              },
              ...s.payments,
            ],
          }));
          return { ok: false, error: 'Payment failed at gateway — click Retry Payment.' };
        }

        const receiptNo = `ADM-RCP-2026-${String(st.payments.length + 101)}`;
        set((s) => ({
          payments: [
            {
              id: payId,
              idempotencyKey,
              applicationId,
              applicationNo: app.applicationNo,
              studentName: app.fullName,
              feeHead,
              amountINR,
              discountINR,
              scholarshipName,
              netPayableINR,
              paidINR: netPayableINR,
              mode,
              status: 'SUCCESSFUL',
              receiptNo,
              transactionRef: `${mode}-${Date.now().toString().slice(-6)}`,
              reconciled: true,
              refundedINR: 0,
              createdAt: now,
            },
            ...s.payments,
          ],
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              applicationId,
              applicationNo: app.applicationNo,
              user: 'Accounts Desk',
              userRole: 'ACCOUNTANT',
              action: 'PAYMENT_RECORDED',
              timestamp: now,
              newValue: `INR ${netPayableINR.toLocaleString('en-IN')} (${receiptNo})`,
              remarks: `${feeHead} via ${mode}`,
            },
            ...s.auditLogs,
          ],
        }));

        get().sendNotificationEvent(
          'PAYMENT_SUCCESSFUL',
          applicationId,
          app.email,
          'IN_APP',
          `Fee Receipt ${receiptNo}`,
          `Payment of ₹${netPayableINR.toLocaleString('en-IN')} received for ${app.applicationNo}.`,
          `PAY:${idempotencyKey}`,
        );

        return { ok: true, receiptNo };
      },

      retryFailedPayment: (paymentId) => {
        const pay = get().payments.find((p) => p.id === paymentId);
        if (!pay || pay.status !== 'FAILED') return;
        const receiptNo = `ADM-RCP-2026-${String(get().payments.length + 111)}`;
        set((st) => ({
          payments: st.payments.map((p) =>
            p.id === paymentId
              ? { ...p, status: 'SUCCESSFUL', paidINR: p.netPayableINR, receiptNo, reconciled: true, failureReason: undefined }
              : p,
          ),
        }));
      },

      refundPayment: (paymentId, amountINR) =>
        set((st) => ({
          payments: st.payments.map((p) => {
            if (p.id !== paymentId || p.status !== 'SUCCESSFUL') return p;
            const nextRefund = Math.min(p.paidINR, p.refundedINR + amountINR);
            return {
              ...p,
              refundedINR: nextRefund,
              status: nextRefund >= p.paidINR ? 'REFUNDED' : 'PARTIALLY_REFUNDED',
            };
          }),
        })),

      confirmFinalAdmission: (appId, by) => {
        const st = get();
        const app = st.applications.find((a) => a.id === appId);
        if (!app) return { ok: false, error: 'Application not found.' };

        // 1. Prevent duplicate student creation
        if (app.confirmedStudentId || app.status === 'CONFIRMED') {
          return {
            ok: false,
            error: `Duplicate prevention triggered: Student already confirmed (${app.admissionNo} / ${app.confirmedStudentId}).`,
          };
        }

        // 2. Check Offer Acceptance
        if (app.offerStatus !== 'ACCEPTED' && app.status !== 'OFFER_ACCEPTED') {
          return { ok: false, error: 'Admission offer must be accepted before final confirmation.' };
        }

        // 3. Check Mandatory Documents
        const missingDocs = app.documents.filter((d) => d.mandatory && d.status !== 'VERIFIED');
        if (missingDocs.length > 0) {
          return { ok: false, error: `${missingDocs.length} mandatory document(s) still require VERIFIED status.` };
        }

        // 4. Check Admission Fee Payment
        const paidTotal = st.payments
          .filter((p) => p.applicationId === appId && p.status === 'SUCCESSFUL')
          .reduce((acc, p) => acc + p.paidINR, 0);
        if (paidTotal <= 0) {
          return { ok: false, error: 'Admission fee payment must be recorded before final confirmation.' };
        }

        // 5. Check Seat Matrix Availability
        const seat = st.seatMatrix.find((m) => m.sessionId === app.sessionId && m.stream === app.firstChoiceStream);
        if (seat && seat.filledSeats >= seat.totalSeats) {
          return { ok: false, error: `No seats left in ${app.firstChoiceStream} stream.` };
        }

        const seq = st.confirmedStudentAccounts.length + 501;
        const admissionNo = `ADM-2026-${String(seq).padStart(4, '0')}`;
        const studentId = `STU-RC-${String(seq).padStart(4, '0')}`;
        const rollNo = `${app.firstChoiceStream.slice(0, 3)}-26-${String(seq).slice(-3)}`;
        const hostelRoom = app.hostelRequired ? `${app.preferredHostel} • Room ${101 + (seq % 40)}` : 'Day Scholar';
        const studentLogin = `${app.firstName.toLowerCase()}.${seq}@nalandacampus.edu.in`;
        const parentLogin = `${app.father.name.split(' ')[0]?.toLowerCase() || 'parent'}.${seq}@parent.in`;
        const now = new Date().toISOString().slice(0, 16).replace('T', ' ');

        set((s) => ({
          applications: s.applications.map((a) =>
            a.id === appId
              ? {
                  ...a,
                  status: 'CONFIRMED',
                  confirmedStudentId: studentId,
                  admissionNo,
                  allocatedSection: 'Section A',
                  allocatedRollNo: rollNo,
                  allocatedHostelRoom: hostelRoom,
                  studentLoginEmail: studentLogin,
                  parentLoginEmail: parentLogin,
                  confirmedAt: now,
                }
              : a,
          ),
          seatMatrix: s.seatMatrix.map((m) =>
            m.sessionId === app.sessionId && m.stream === app.firstChoiceStream
              ? {
                  ...m,
                  filledSeats: m.filledSeats + 1,
                  hostelSeatsFilled: app.hostelRequired ? m.hostelSeatsFilled + 1 : m.hostelSeatsFilled,
                }
              : m,
          ),
          confirmedStudentAccounts: [
            {
              studentId,
              admissionNo,
              rollNo,
              name: app.fullName,
              stream: app.firstChoiceStream,
              section: 'Section A',
              hostelRoom: app.hostelRequired ? hostelRoom : undefined,
              studentLogin,
              parentLogin,
              confirmedAt: now,
            },
            ...s.confirmedStudentAccounts,
          ],
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              applicationId: appId,
              applicationNo: app.applicationNo,
              user: by,
              userRole: 'COLLEGE_ADMIN',
              action: 'ADMISSION_CONFIRMED_AND_STUDENT_CREATED',
              timestamp: now,
              previousValue: 'OFFER_ACCEPTED',
              newValue: `${admissionNo} (${studentId}) • ${hostelRoom}`,
              remarks: 'Created official student profile, parent/student accounts & hostel bed.',
            },
            ...s.auditLogs,
          ],
        }));

        get().sendNotificationEvent(
          'ADMISSION_CONFIRMED',
          appId,
          app.email,
          'EMAIL',
          `Welcome to Nalanda Residential College — ${admissionNo}`,
          `Student ID: ${studentId}, Roll No: ${rollNo}, Login: ${studentLogin}, Hostel: ${hostelRoom}.`,
          `CONFIRMED:${appId}:EMAIL`,
        );

        return { ok: true, admissionNo, studentId };
      },

      sendNotificationEvent: (event, applicationId, recipient, channel, subject, message, dedupeKey) =>
        set((st) => {
          if (st.communications.some((c) => c.dedupeKey === dedupeKey)) {
            return st; // Prevent duplicate notifications for repeated events
          }
          return {
            communications: [
              {
                id: `com-${Date.now()}-${Math.floor(Math.random() * 100)}`,
                dedupeKey,
                event,
                applicationId,
                recipient,
                channel,
                subject,
                message,
                status: 'DELIVERED',
                timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
              },
              ...st.communications,
            ],
          };
        }),

      retryCommunication: (commId) =>
        set((st) => ({
          communications: st.communications.map((c) => (c.id === commId ? { ...c, status: 'DELIVERED' } : c)),
        })),

      toggleRolePermission: (role, perm) =>
        set((st) => {
          const cur = st.rolePermissions[role] ?? [];
          const has = cur.includes(perm);
          return {
            rolePermissions: {
              ...st.rolePermissions,
              [role]: has ? cur.filter((p) => p !== perm) : [...cur, perm],
            },
          };
        }),

      hasPermission: (role, perm) => {
        const list = get().rolePermissions[role] ?? [];
        return list.includes(perm);
      },
    }),
    {
      name: 'businessos-college-admissions-v1',
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
