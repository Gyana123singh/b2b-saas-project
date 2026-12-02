import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const shared = require('../../../packages/shared/dist/index.js');

const {
  UserRole,
  StaffPasswordSchema,
  CreateStaffFacultySchema,
  canManageStaffProvisioning,
  evaluatePasswordStrength,
  generateStrongStaffPassword,
  hashDemoCredentialPassword,
  verifyDemoCredentialPassword,
  deriveNetSalaryEstimate,
  buildOnboardingCredentialEmail,
} = shared;

console.log('=== BusinessOS Staff & Faculty Provisioning Verification ===');

// 1. Strict Owner / Admin RBAC Guard
assert.equal(canManageStaffProvisioning(UserRole.TENANT_OWNER, 'RC_OWNER'), true);
assert.equal(canManageStaffProvisioning(UserRole.TENANT_ADMIN, 'RC_ADMIN'), true);
assert.equal(canManageStaffProvisioning(UserRole.TENANT_ADMIN, 'EDU_ADMIN'), true);
assert.equal(canManageStaffProvisioning(UserRole.MANAGER, 'RC_WARDEN'), false, 'Wardens cannot create staff accounts');
assert.equal(canManageStaffProvisioning(UserRole.EMPLOYEE, 'RC_TEACHER'), false, 'Teachers cannot create staff accounts');
assert.equal(canManageStaffProvisioning(UserRole.EMPLOYEE, 'RC_ACCOUNTANT'), false, 'Accountants cannot reset staff passwords');
assert.equal(canManageStaffProvisioning(UserRole.CUSTOMER, 'RC_STUDENT'), false, 'Students blocked cleanly');
console.log('✓ 1. Owner / Admin strict RBAC provisioning guard passed');

// 2. Password Policy & Strong Generator
assert.equal(StaffPasswordSchema.safeParse('weak').success, false);
assert.equal(StaffPasswordSchema.safeParse('alllowercase1').success, false);
assert.equal(StaffPasswordSchema.safeParse('ALLUPPERCASE1').success, false);
assert.equal(StaffPasswordSchema.safeParse('NoNumbersHere').success, false);
assert.equal(StaffPasswordSchema.safeParse('Campus@2026').success, true);

const genPwd = generateStrongStaffPassword('Vikram');
const evalRes = evaluatePasswordStrength(genPwd);
assert.equal(evalRes.valid, true);
assert.ok(evalRes.score >= 4);
console.log('✓ 2. Password policy & strong password generator passed');

// 3. Full Onboarding Schema & Security Boundaries
const superAdminAttempt = CreateStaffFacultySchema.safeParse({
  firstName: 'Rogue',
  lastName: 'User',
  workEmail: 'rogue@nalanda.edu',
  phone: '+91 9800001111',
  password: 'Strong@Password1',
  staffCategory: 'GENERAL_STAFF',
  baseRole: UserRole.SUPER_ADMIN,
  previewRoleId: 'SUPER_ADMIN',
  designation: 'Hacker',
  department: 'IT',
  dateOfJoining: '2026-11-29',
});
assert.equal(superAdminAttempt.success, false, 'Must reject SUPER_ADMIN creation by tenant admins');

const validFaculty = CreateStaffFacultySchema.parse({
  firstName: 'Dr. Vikram',
  lastName: 'Patel',
  workEmail: '  V.Patel@Nalanda.Edu ',
  phone: '+91 9811223344',
  password: 'Physics@2026',
  staffCategory: 'TEACHING_FACULTY',
  baseRole: UserRole.EMPLOYEE,
  previewRoleId: 'RC_TEACHER',
  designation: 'Associate Professor',
  department: 'Physics & Applied Sciences',
  qualification: 'Ph.D. Physics',
  subjectsTaught: ['Physics', 'Electronics'],
  assignedStreams: ['SCIENCE'],
  basicPay: 55000,
  hra: 16500,
  da: 6000,
  teachingAllowance: 5000,
  transportAllowance: 2500,
  epfEmployeePct: 12,
  professionalTax: 200,
  tdsMonthly: 3500,
  dateOfJoining: '2026-11-29',
});
assert.equal(validFaculty.workEmail, 'v.patel@nalanda.edu', 'Work email trimmed and lowercased');
console.log('✓ 3. Full staff & faculty Zod schema + privilege escalation prevention passed');

// 4. Salted Credential Hash & Verification
const digest = hashDemoCredentialPassword('v.patel@nalanda.edu', 'Physics@2026');
assert.equal(verifyDemoCredentialPassword('V.Patel@Nalanda.Edu', 'Physics@2026', digest), true);
assert.equal(verifyDemoCredentialPassword('v.patel@nalanda.edu', 'Wrong@2026', digest), false);
console.log('✓ 4. Salted credential hashing & login verification passed');

// 5. Minor-Unit Monthly Salary Computation
const salary = deriveNetSalaryEstimate(validFaculty);
assert.equal(salary.grossEarnings, 85000); // 55000 + 16500 + 6000 + 5000 + 2500
assert.equal(salary.totalDeductions, 10300); // EPF 12% of 55000 = 6600 + PT 200 + TDS 3500
assert.equal(salary.netPay, 74700);
console.log('✓ 5. HR Compensation -> Payroll net salary estimation passed');

// 6. Onboarding & Reset Credential Email Builder
const welcomeMail = buildOnboardingCredentialEmail({
  institutionName: 'Nalanda Residential College',
  workspaceDomain: 'campus.nalandacampus.com',
  fullName: 'Dr. Vikram Patel',
  employeeCode: 'FAC-NAL-008',
  workEmail: 'v.patel@nalanda.edu',
  password: 'Physics@2026',
  roleLabel: 'RC_TEACHER',
  designation: 'Associate Professor',
  department: 'Physics & Applied Sciences',
  portalPath: '/teacher-portal',
  createdBy: 'Dr. Alistair Vance',
  mustChangePassword: true,
});
assert.ok(welcomeMail.subject.includes('FAC-NAL-008'));
assert.ok(welcomeMail.bodyText.includes('v.patel@nalanda.edu'));
assert.ok(welcomeMail.bodyText.includes('Physics@2026'));
assert.ok(welcomeMail.bodyText.includes('https://campus.nalandacampus.com/login'));

const resetMail = buildOnboardingCredentialEmail({
  institutionName: 'Nalanda Residential College',
  workspaceDomain: 'campus.nalandacampus.com',
  fullName: 'Dr. Vikram Patel',
  employeeCode: 'FAC-NAL-008',
  workEmail: 'v.patel@nalanda.edu',
  password: genPwd,
  roleLabel: 'RC_TEACHER',
  designation: 'Associate Professor',
  department: 'Physics & Applied Sciences',
  portalPath: '/teacher-portal',
  createdBy: 'Principal Admin',
  mustChangePassword: true,
  isReset: true,
});
assert.ok(resetMail.subject.includes('Password Reset'));
assert.ok(resetMail.bodyText.includes(genPwd));
console.log('✓ 6. Onboarding & password reset email templates passed');

console.log('\nALL 6 STAFF & FACULTY PROVISIONING VERIFICATION SUITES PASSED!');
