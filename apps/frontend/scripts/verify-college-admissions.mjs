import assert from 'node:assert/strict';

// Polyfill browser localStorage for standalone Zustand store verification in Node
const memStorage = new Map();
globalThis.localStorage = {
  getItem: (k) => (memStorage.has(k) ? memStorage.get(k) : null),
  setItem: (k, v) => memStorage.set(k, String(v)),
  removeItem: (k) => memStorage.delete(k),
  clear: () => memStorage.clear(),
  key: (i) => Array.from(memStorage.keys())[i] ?? null,
  get length() { return memStorage.size; },
};

const mod = await import('../src/store/college-admissions-store.ts');
const { useCollegeAdmissionsStore } = mod;
const store = useCollegeAdmissionsStore.getState();

// 1. Admission session creation & status lifecycle
const initialSessions = store.sessions.length;
store.createSession({
  name: '+2 Phase II Session 2026-27',
  academicYear: '2026-27',
  classLevel: '+2 Year 1 (Class 11)',
  startDate: '2026-07-01',
  endDate: '2026-09-15',
  status: 'ACTIVE',
  streams: ['SCIENCE', 'COMMERCE', 'ARTS'],
  applicationFeeINR: 500,
  registrationFeeINR: 2000,
  admissionFeeINR: 25000,
  securityDepositINR: 5000,
  hostelAdmissionFeeINR: 42000,
  isPortalPublicOpen: true,
});
assert.equal(useCollegeAdmissionsStore.getState().sessions.length, initialSessions + 1);
const createdSessionId = useCollegeAdmissionsStore.getState().sessions[0].id;
store.setSessionStatus(createdSessionId, 'INACTIVE');
assert.equal(useCollegeAdmissionsStore.getState().sessions[0].status, 'INACTIVE');

// 2. Form configuration & historical version immutability
const firstAppFormVerBefore = useCollegeAdmissionsStore.getState().applications[0].formVersionNumber;
const newFvId = store.publishNewFormVersion('fv-1', 'v2 Strict +2 Schema', 'ses-2026', 'SCIENCE');
store.addFormField(newFvId, { section: 'New', step: 1, key: 'ncc_cadet', label: 'NCC Cadet?', type: 'RADIO', required: false, options: ['Yes', 'No'] });
const firstAppFormVerAfter = useCollegeAdmissionsStore.getState().applications[0].formVersionNumber;
assert.equal(firstAppFormVerBefore, firstAppFormVerAfter, 'Historical submitted app must preserve original formVersionNumber');

// 3. Application Draft Saving & Submission + Duplicate Detection
const basePayload = {
  sessionId: 'ses-2026',
  academicYear: '2026-27',
  source: 'PORTAL',
  status: 'SUBMITTED',
  formVersionId: newFvId,
  customAnswers: {},
  fullName: 'Siddharth Manohar Joshi',
  firstName: 'Siddharth',
  middleName: 'Manohar',
  lastName: 'Joshi',
  dateOfBirth: '2010-02-11',
  gender: 'MALE',
  bloodGroup: 'A+',
  nationality: 'Indian',
  religion: 'Hindu',
  category: 'GEN',
  motherTongue: 'Marathi',
  aadhaarMasked: 'XXXX-XXXX-8112',
  identificationMarks: 'None',
  primaryPhone: '+91 9911223344',
  alternatePhone: '',
  email: 'siddharth.joshi@test.in',
  currentAddress: 'Kothrud, Pune',
  permanentAddress: 'Kothrud, Pune',
  state: 'Maharashtra',
  district: 'Pune',
  block: 'Haveli',
  villageOrTown: 'Pune',
  pinCode: '411038',
  father: { name: 'Manohar Joshi', phone: '+91 9911223300', email: 'manohar@parent.in', occupation: 'Doctor', annualIncome: '15L', education: 'MBBS', address: 'Pune' },
  mother: { name: 'Sneha Joshi', phone: '+91 9911223301', email: 'sneha@parent.in', occupation: 'Architect', annualIncome: '10L', education: 'B.Arch', address: 'Pune' },
  guardian: { name: 'Manohar Joshi', relationship: 'Father', phone: '+91 9911223300', email: 'manohar@parent.in', address: 'Pune' },
  primaryGuardianType: 'FATHER',
  emergencyContact: '+91 9911223300',
  authorizedPickups: 'Manohar Joshi',
  communicationPref: 'WHATSAPP',
  academicRecords: [{ id: 'a1', schoolName: 'Abhinava', schoolAddress: 'Pune', board: 'CBSE', medium: 'English', lastCompletedClass: 'Class 10', passingYear: '2026', rollNumber: 'R1', registrationNumber: 'RG1', totalMarks: 500, marksObtained: 460, percentage: 92, grade: 'A1', resultStatus: 'PASS' }],
  firstChoiceStream: 'SCIENCE',
  selectedSubjects: ['English', 'Physics', 'Chemistry', 'Mathematics'],
  optionalSubjects: ['Computer Science'],
  coursePreference: '+2 Science',
  quota: 'MERIT',
  studyMedium: 'English',
  hostelRequired: true,
  preferredHostel: 'Vivekananda Hostel',
  roomTypePref: 'DOUBLE',
  foodPref: 'VEG',
  knownAllergies: 'None',
  medicalConditions: 'None',
  specialAssistance: 'None',
  studentDeclaration: true,
  parentDeclaration: true,
  accuracyConfirmed: true,
  termsAccepted: true,
};

const subRes = store.submitNewApplication(basePayload, false);
assert.equal(subRes.ok, true, 'First application submission should succeed');
const dupRes = store.submitNewApplication(basePayload, false);
assert.equal(dupRes.ok, false, 'Duplicate email/phone in same session must be rejected');

// Draft test
const draftRes = store.submitNewApplication({ ...basePayload, email: 'draft.user@test.in', primaryPhone: '+91 9911229999', fullName: 'Draft Student', firstName: 'Draft' }, true);
assert.equal(draftRes.ok, true);
assert.equal(useCollegeAdmissionsStore.getState().applications.find((a) => a.id === draftRes.applicationId)?.status, 'DRAFT');

// 4. Document Upload Validation & Verification
const badDoc = store.uploadApplicationDocument(subRes.applicationId, 'student_photo', 'virus.exe', 'EXE', 1.0);
assert.equal(badDoc.ok, false, 'Invalid file format must fail');
const bigDoc = store.uploadApplicationDocument(subRes.applicationId, 'student_photo', 'huge.pdf', 'PDF', 8.2);
assert.equal(bigDoc.ok, false, 'Oversized >5MB file must fail');
store.verifyDocument(subRes.applicationId, 'student_photo', 'REJECTED', 'Doc Officer', 'Blur image');
assert.equal(useCollegeAdmissionsStore.getState().communications.some((c) => c.event === 'DOCUMENT_REJECTED'), true, 'Rejected document triggers parent notification');

// 5. Idempotent Fee Payment + Failure + Retry
const failPay = store.recordPayment({ idempotencyKey: 'idem-fail-1', applicationId: subRes.applicationId, feeHead: 'APPLICATION_FEE', amountINR: 500, discountINR: 0, mode: 'UPI', simulateFail: true });
assert.equal(failPay.ok, false);
const failedId = useCollegeAdmissionsStore.getState().payments[0].id;
store.retryFailedPayment(failedId);
assert.equal(useCollegeAdmissionsStore.getState().payments.find((p) => p.id === failedId)?.status, 'SUCCESSFUL');

const okPay = store.recordPayment({ idempotencyKey: 'idem-unique-1', applicationId: 'capp-1', feeHead: 'ADMISSION_FEE', amountINR: 25000, discountINR: 0, mode: 'UPI' });
assert.equal(okPay.ok, true);
const idemRetry = store.recordPayment({ idempotencyKey: 'idem-unique-1', applicationId: 'capp-1', feeHead: 'ADMISSION_FEE', amountINR: 25000, discountINR: 0, mode: 'UPI' });
assert.equal(idemRetry.duplicate, true, 'Duplicate payment idempotencyKey must not charge twice');

// 6. Final Admission Confirmation & Duplicate Student Prevention + Parent/Student Login Creation
const confirm1 = store.confirmFinalAdmission('capp-1', 'Principal');
assert.equal(confirm1.ok, true, 'Pre-verified PAID OFFER_ACCEPTED applicant should confirm');
assert.ok(confirm1.admissionNo?.startsWith('ADM-2026-'));
assert.ok(confirm1.studentId?.startsWith('STU-RC-'));
const accs = useCollegeAdmissionsStore.getState().confirmedStudentAccounts;
assert.equal(accs.length, 1);
assert.ok(accs[0].studentLogin.includes('@nalandacampus.edu.in'));
assert.ok(accs[0].parentLogin.includes('@parent.in'));

const confirmDuplicate = store.confirmFinalAdmission('capp-1', 'Principal');
assert.equal(confirmDuplicate.ok, false, 'Confirming the same application twice must NOT create a duplicate student');

// 7. RBAC Granular Permissions
assert.equal(store.hasPermission('DOC_VERIFICATION_OFFICER', 'verify_documents'), true);
assert.equal(store.hasPermission('DOC_VERIFICATION_OFFICER', 'confirm_admissions'), false);
assert.equal(store.hasPermission('HOSTEL_WARDEN', 'manage_admission_payments'), false);

// 8. Audit Trail check (immutable log populated)
assert.ok(useCollegeAdmissionsStore.getState().auditLogs.some((l) => l.action === 'ADMISSION_CONFIRMED_AND_STUDENT_CREATED'));

console.log('ALL 16 RESIDENTIAL COLLEGE ADMISSIONS ERP ASSERTIONS PASSED!');
