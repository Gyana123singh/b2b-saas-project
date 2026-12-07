import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createBranchScopedStorage, registerBranchStore } from '@/lib/branch-storage';
import { apiClient } from '@/lib/api-client';
import { hasRealBackendJwt } from '@/lib/hrms-api';
import { registerLocalAccountCredential } from '@/lib/unified-auth';
import { useAuthStore } from './auth-store';
import {
  buildOnboardingCredentialEmail,
  canManageStaffProvisioning,
  CreateStaffFacultySchema,
  deriveNetSalaryEstimate,
  generateStrongStaffPassword,
  hashDemoCredentialPassword,
  type HostelRoleCategory,
  type IAcademicTeacherRef,
  type ISalaryStructure,
  type IStaffAuditEntry,
  type IStaffFacultyProfile,
  type IStaffMailDispatch,
  ResetStaffPasswordSchema,
  type StaffAccountStatus,
  type StaffCategoryGroup,
  UpdateStaffFacultySchema,
  UserRole,
  verifyDemoCredentialPassword,
} from '@businessos/shared';
import { SEED_TEACHERS } from './timetable-seed';
import { useTimetableStore } from './timetable-store';
import { INITIAL_STAFF_ROSTER, type HostelStaffMember } from './warden-ops-types';
import { useWebCampusStore } from './campus-store';
import { useFinanceStore } from './finance-store';
import { z } from 'zod';

function nowIso(): string {
  return new Date().toISOString();
}

function nowStamp(): string {
  return new Date().toISOString().slice(0, 16).replace('T', ' ');
}

function buildInitialStaffProfiles(): IStaffFacultyProfile[] {
  const defaultPwdHash = (email: string) => hashDemoCredentialPassword(email, 'Campus@2026');
  const joinedDefault = '2026-06-01';

  const facultyProfiles: IStaffFacultyProfile[] = SEED_TEACHERS.map((t, idx) => {
    const parts = t.name.replace(/^(Dr\.|Prof\.|Ms\.|Mr\.)\s*/i, '').trim().split(/\s+/);
    const firstName = parts[0] || t.name;
    const lastName = parts.slice(1).join(' ') || 'Faculty';
    const isSenior = idx < 2;
    return {
      id: `stf-prof-${t.id}`,
      tenantId: 'tenant-rc',
      userId: t.userId || t.id,
      employeeCode: `FAC-NAL-${String(idx + 1).padStart(3, '0')}`,
      firstName,
      lastName,
      fullName: t.name,
      workEmail: t.email.toLowerCase(),
      personalEmail: `${firstName.toLowerCase()}.personal@gmail.com`,
      phone: t.phone,
      emergencyContactName: 'Faculty Emergency Desk',
      emergencyContactPhone: '+91 9800001000',
      gender: idx % 2 === 0 ? 'MALE' : 'FEMALE',
      address: 'Faculty Quarters, Knowledge City Campus, Pune',
      passwordHash: defaultPwdHash(t.email),
      mustChangePassword: false,
      accountStatus: t.active ? 'ACTIVE' : 'SUSPENDED',
      welcomeMailSent: true,
      lastMailSentAt: '2026-06-01T09:00:00.000Z',
      staffCategory: 'TEACHING_FACULTY',
      baseRole: idx === 0 ? UserRole.MANAGER : UserRole.EMPLOYEE,
      previewRoleId: idx === 0 ? 'RC_CLASS_TEACHER' : 'RC_TEACHER',
      designation: isSenior ? 'Senior Professor' : 'Assistant Professor',
      department: t.department,
      branchId: 'HQ-01',
      branchName: 'Main Residential Campus (Pune)',
      reportingManager: 'Dr. Alistair Vance (Principal)',
      allowedModules: ['/teacher-portal', '/batches', '/students', '/timetable', '/attendance', '/examinations', '/results'],
      qualification: isSenior ? 'Ph.D., NET' : 'M.Sc., B.Ed.',
      specialization: t.specialization,
      experienceYears: isSenior ? 12 : 6,
      subjectsTaught: t.specialization.split(/[,&]/).map((s) => s.trim()).filter(Boolean),
      assignedStreams: idx <= 1 ? ['SCIENCE'] : idx === 2 ? ['COMMERCE'] : ['SCIENCE', 'COMMERCE', 'ARTS'],
      assignedBatches: ['2026-27'],
      isClassTeacher: idx === 0,
      classTeacherFor: idx === 0 ? 'Class XI Science — Section A' : undefined,
      maxWeeklyPeriods: t.maxWeeklyPeriods,
      workingHoursStart: t.workingHours?.start || '08:30',
      workingHoursEnd: t.workingHours?.end || '16:30',
      canInvigilateExams: true,
      canVerifyMarks: isSenior,
      teacherRefId: t.id,
      dutyShift: 'MORNING',
      weeklyOff: 'Sunday',
      isEscalationContact: false,
      employmentType: 'FULL_TIME',
      dateOfJoining: joinedDefault,
      bankName: 'HDFC Bank',
      bankAccountMasked: `XXXX-${5100 + idx}`,
      ifscCode: 'HDFC0000104',
      basicPay: isSenior ? 52000 : 42000,
      hra: isSenior ? 15600 : 12600,
      da: 6000,
      teachingAllowance: 5000,
      hostelDutyAllowance: idx % 2 === 0 ? 3500 : 0,
      nightDutyAllowance: 0,
      transportAllowance: 2000,
      otherEarnings: 0,
      epfEmployeePct: 12,
      esiEmployeePct: 0,
      professionalTax: 200,
      tdsMonthly: isSenior ? 3200 : 1400,
      salaryStructureId: `sal-${t.id}`,
      createdBy: 'director@nalanda.edu',
      createdByRole: UserRole.TENANT_OWNER,
      createdAt: '2026-06-01T09:00:00.000Z',
      updatedAt: '2026-06-01T09:00:00.000Z',
    };
  });

  const hostelStaffProfiles: IStaffFacultyProfile[] = INITIAL_STAFF_ROSTER.map((h, idx) => {
    const parts = h.name.replace(/^(Dr\.|Sister)\s*/i, '').trim().split(/\s+/);
    const firstName = parts[0] || h.name;
    const lastName = parts.slice(1).join(' ') || 'Staff';
    const workEmail = `${firstName.toLowerCase()}.${lastName.toLowerCase().replace(/[^a-z0-9]/g, '')}@nalanda.edu`;
    const isSecurity = h.roleCategory === 'SECURITY_GUARD';
    const isWarden = h.roleCategory === 'CHIEF_WARDEN' || h.roleCategory === 'HOSTEL_WARDEN' || h.roleCategory === 'ASSISTANT_WARDEN';
    const isMedical = h.roleCategory === 'MEDICAL_FIRST_AID';
    return {
      id: `stf-prof-${h.id}`,
      tenantId: 'tenant-rc',
      userId: h.id,
      employeeCode: `HST-NAL-${String(idx + 1).padStart(3, '0')}`,
      firstName,
      lastName,
      fullName: h.name,
      workEmail,
      phone: h.phone,
      address: `${h.buildingName} Staff Quarters, Nalanda Campus`,
      passwordHash: defaultPwdHash(workEmail),
      mustChangePassword: false,
      accountStatus: 'ACTIVE',
      welcomeMailSent: true,
      lastMailSentAt: '2026-06-01T09:00:00.000Z',
      staffCategory: isSecurity ? 'SECURITY_GATE' : isWarden ? 'HOSTEL_WARDEN' : isMedical ? 'MEDICAL_COUNSELLOR' : 'SUPPORT_OPS',
      baseRole: isWarden ? UserRole.MANAGER : UserRole.EMPLOYEE,
      previewRoleId: isSecurity ? 'RC_WATCHMAN' : 'RC_WARDEN',
      designation: h.roleCategory.replace(/_/g, ' '),
      department: h.buildingName,
      branchId: 'HQ-01',
      branchName: 'Main Residential Campus (Pune)',
      reportingManager: 'Dr. Ramesh Chandra (Chief Warden)',
      allowedModules: isSecurity
        ? ['/gate-security']
        : ['/warden-portal', '/hostel', '/hostel-attendance', '/leave-approvals', '/mess-management', '/hostel-complaints'],
      subjectsTaught: [],
      assignedStreams: [],
      assignedBatches: [],
      isClassTeacher: false,
      maxWeeklyPeriods: 0,
      workingHoursStart: h.shift === 'NIGHT' ? '20:00' : h.shift === 'EVENING' ? '14:00' : '06:00',
      workingHoursEnd: h.shift === 'NIGHT' ? '06:00' : h.shift === 'EVENING' ? '22:00' : '14:00',
      canInvigilateExams: false,
      canVerifyMarks: false,
      hostelRoleCategory: h.roleCategory as HostelRoleCategory,
      hostelBuildingId: h.buildingId,
      hostelBuildingName: h.buildingName,
      dutyShift:
        h.shift === 'MORNING' || h.shift === 'EVENING' || h.shift === 'NIGHT' || h.shift === 'GENERAL'
          ? h.shift
          : 'GENERAL',
      weeklyOff: h.weeklyOff,
      isEscalationContact: h.isEscalationContact,
      hostelStaffRefId: h.id,
      employmentType: 'FULL_TIME',
      dateOfJoining: joinedDefault,
      bankName: 'State Bank of India',
      bankAccountMasked: `XXXX-${6200 + idx}`,
      ifscCode: 'SBIN0004120',
      basicPay: isWarden ? 36000 : 18000,
      hra: isWarden ? 9000 : 4500,
      da: isWarden ? 4000 : 2000,
      teachingAllowance: 0,
      hostelDutyAllowance: 1500,
      nightDutyAllowance: h.shift === 'NIGHT' ? 2000 : 0,
      transportAllowance: 1000,
      otherEarnings: 0,
      epfEmployeePct: 12,
      esiEmployeePct: isWarden ? 0 : 0.75,
      professionalTax: 200,
      tdsMonthly: isWarden ? 1000 : 0,
      salaryStructureId: idx < 5 ? `sal-${h.id}` : undefined,
      createdBy: 'director@nalanda.edu',
      createdByRole: UserRole.TENANT_OWNER,
      createdAt: '2026-06-01T09:00:00.000Z',
      updatedAt: '2026-06-01T09:00:00.000Z',
    };
  });

  const adminFinanceProfiles: IStaffFacultyProfile[] = [
    {
      id: 'stf-prof-bursar',
      tenantId: 'tenant-rc',
      userId: 'usr-bursar-rc',
      employeeCode: 'FIN-NAL-001',
      firstName: 'Arvind',
      lastName: 'Kulkarni',
      fullName: 'Arvind Kulkarni (College Bursar)',
      workEmail: 'bursar@nalanda.edu',
      phone: '+91 9822004411',
      address: 'Admin Block, Knowledge City Campus, Pune',
      passwordHash: defaultPwdHash('bursar@nalanda.edu'),
      mustChangePassword: false,
      accountStatus: 'ACTIVE',
      welcomeMailSent: true,
      lastMailSentAt: '2026-06-01T09:00:00.000Z',
      staffCategory: 'FINANCE_ACCOUNTS',
      baseRole: UserRole.EMPLOYEE,
      previewRoleId: 'RC_ACCOUNTANT',
      designation: 'Chief College Bursar & Accountant',
      department: 'Accounts & Bursar Office',
      branchId: 'HQ-01',
      branchName: 'Main Residential Campus (Pune)',
      reportingManager: 'Dr. Alistair Vance (Trustee)',
      allowedModules: ['/finance-portal', '/fees', '/finance/accounts', '/finance/receivables', '/finance/payables', '/finance/transactions'],
      subjectsTaught: [],
      assignedStreams: [],
      assignedBatches: [],
      isClassTeacher: false,
      maxWeeklyPeriods: 0,
      workingHoursStart: '09:00',
      workingHoursEnd: '17:30',
      canInvigilateExams: false,
      canVerifyMarks: false,
      dutyShift: 'GENERAL',
      weeklyOff: 'Sunday',
      isEscalationContact: true,
      employmentType: 'FULL_TIME',
      dateOfJoining: joinedDefault,
      bankName: 'HDFC Bank',
      bankAccountMasked: 'XXXX-8801',
      ifscCode: 'HDFC0000104',
      basicPay: 48000,
      hra: 14400,
      da: 5500,
      teachingAllowance: 0,
      hostelDutyAllowance: 0,
      nightDutyAllowance: 0,
      transportAllowance: 2500,
      otherEarnings: 0,
      epfEmployeePct: 12,
      esiEmployeePct: 0,
      professionalTax: 200,
      tdsMonthly: 2800,
      createdBy: 'director@nalanda.edu',
      createdByRole: UserRole.TENANT_OWNER,
      createdAt: '2026-06-01T09:00:00.000Z',
      updatedAt: '2026-06-01T09:00:00.000Z',
    },
    {
      id: 'stf-prof-dean',
      tenantId: 'tenant-rc',
      userId: 'usr-dean-rc',
      employeeCode: 'ACA-NAL-001',
      firstName: 'Dr. Anand',
      lastName: 'Deshmukh',
      fullName: 'Dr. Anand Deshmukh',
      workEmail: 'dean@nalanda.edu',
      phone: '+91 9822004422',
      address: 'Principal Bungalow Lane, Pune',
      passwordHash: defaultPwdHash('dean@nalanda.edu'),
      mustChangePassword: false,
      accountStatus: 'ACTIVE',
      welcomeMailSent: true,
      lastMailSentAt: '2026-06-01T09:00:00.000Z',
      staffCategory: 'ACADEMIC_ADMIN',
      baseRole: UserRole.TENANT_ADMIN,
      previewRoleId: 'RC_ADMIN',
      designation: 'Principal & Registrar',
      department: 'Institutional Administration',
      branchId: 'HQ-01',
      branchName: 'Main Residential Campus (Pune)',
      allowedModules: ['*'],
      qualification: 'Ph.D. Physics, M.Ed.',
      specialization: 'Academic Governance & Accreditation',
      experienceYears: 18,
      subjectsTaught: ['Physics'],
      assignedStreams: ['SCIENCE', 'COMMERCE', 'ARTS'],
      assignedBatches: ['2026-27'],
      isClassTeacher: false,
      maxWeeklyPeriods: 6,
      workingHoursStart: '08:30',
      workingHoursEnd: '17:30',
      canInvigilateExams: false,
      canVerifyMarks: true,
      dutyShift: 'GENERAL',
      weeklyOff: 'Sunday',
      isEscalationContact: true,
      employmentType: 'FULL_TIME',
      dateOfJoining: joinedDefault,
      bankName: 'ICICI Bank',
      bankAccountMasked: 'XXXX-9012',
      ifscCode: 'ICIC0000102',
      basicPay: 78000,
      hra: 23400,
      da: 9000,
      teachingAllowance: 4000,
      hostelDutyAllowance: 0,
      nightDutyAllowance: 0,
      transportAllowance: 4000,
      otherEarnings: 0,
      epfEmployeePct: 12,
      esiEmployeePct: 0,
      professionalTax: 200,
      tdsMonthly: 8500,
      createdBy: 'director@nalanda.edu',
      createdByRole: UserRole.TENANT_OWNER,
      createdAt: '2026-06-01T09:00:00.000Z',
      updatedAt: '2026-06-01T09:00:00.000Z',
    },
    {
      id: 'stf-prof-edu-1',
      tenantId: 'tenant-edu',
      userId: 'usr-edu-tch1',
      employeeCode: 'FAC-BEA-001',
      firstName: 'Margaret',
      lastName: 'Sterling',
      fullName: 'Prof. Margaret Sterling',
      workEmail: 'm.sterling@beacon.edu',
      phone: '+1 (555) 892-1100',
      passwordHash: defaultPwdHash('m.sterling@beacon.edu'),
      mustChangePassword: false,
      accountStatus: 'ACTIVE',
      welcomeMailSent: true,
      lastMailSentAt: '2026-06-01T09:00:00.000Z',
      staffCategory: 'TEACHING_FACULTY',
      baseRole: UserRole.EMPLOYEE,
      previewRoleId: 'EDU_TEACHER',
      designation: 'Senior CS Lecturer',
      department: 'Computer Science & AI',
      branchId: 'HQ-01',
      branchName: 'Main School Campus',
      allowedModules: ['/teacher-portal', '/teacher-workspace', '/courses', '/batches', '/timetable', '/lms', '/attendance', '/examinations', '/results'],
      qualification: 'M.S. Computer Science',
      specialization: 'Neural Architectures & Algorithms',
      experienceYears: 9,
      subjectsTaught: ['Computer Science', 'AI'],
      assignedStreams: ['SCIENCE'],
      assignedBatches: ['Grade 10 - Section A', 'Batch 2026-A'],
      isClassTeacher: false,
      maxWeeklyPeriods: 24,
      workingHoursStart: '08:00',
      workingHoursEnd: '15:30',
      canInvigilateExams: true,
      canVerifyMarks: true,
      dutyShift: 'MORNING',
      weeklyOff: 'Sunday',
      isEscalationContact: false,
      employmentType: 'FULL_TIME',
      dateOfJoining: joinedDefault,
      basicPay: 5200,
      hra: 1200,
      da: 0,
      teachingAllowance: 400,
      hostelDutyAllowance: 0,
      nightDutyAllowance: 0,
      transportAllowance: 200,
      otherEarnings: 0,
      epfEmployeePct: 6,
      esiEmployeePct: 0,
      professionalTax: 0,
      tdsMonthly: 650,
      createdBy: 'director@beaconacademy.edu',
      createdByRole: UserRole.TENANT_OWNER,
      createdAt: '2026-06-01T09:00:00.000Z',
      updatedAt: '2026-06-01T09:00:00.000Z',
    },
    {
      id: 'stf-prof-edu-2',
      tenantId: 'tenant-edu',
      userId: 'usr-edu-principal',
      employeeCode: 'ACA-BEA-002',
      firstName: 'Marcus',
      lastName: 'Vance',
      fullName: 'Dr. Marcus Vance',
      workEmail: 'principal@beacon.edu',
      phone: '+1 (555) 892-1001',
      passwordHash: defaultPwdHash('principal@beacon.edu'),
      mustChangePassword: false,
      accountStatus: 'ACTIVE',
      welcomeMailSent: true,
      lastMailSentAt: '2026-06-01T09:00:00.000Z',
      staffCategory: 'ACADEMIC_ADMIN',
      baseRole: UserRole.TENANT_ADMIN,
      previewRoleId: 'EDU_ADMIN',
      designation: 'School Principal & Dean',
      department: 'School Leadership',
      branchId: 'HQ-01',
      branchName: 'Main School Campus',
      allowedModules: ['*'],
      qualification: 'Ph.D. Educational Leadership',
      specialization: 'K-12 Curriculum & Compliance',
      experienceYears: 16,
      subjectsTaught: ['Leadership Ethics'],
      assignedStreams: ['SCIENCE', 'COMMERCE'],
      assignedBatches: ['Grade 10 - Section A', 'Grade 10 - Section B'],
      isClassTeacher: false,
      maxWeeklyPeriods: 6,
      workingHoursStart: '08:00',
      workingHoursEnd: '16:30',
      canInvigilateExams: false,
      canVerifyMarks: true,
      dutyShift: 'MORNING',
      weeklyOff: 'Sunday',
      isEscalationContact: true,
      employmentType: 'FULL_TIME',
      dateOfJoining: joinedDefault,
      bankName: 'Chase Academic Bank',
      bankAccountMasked: 'XXXX-4101',
      ifscCode: 'CHAS0001021',
      basicPay: 7200,
      hra: 1800,
      da: 400,
      teachingAllowance: 0,
      hostelDutyAllowance: 0,
      nightDutyAllowance: 0,
      transportAllowance: 300,
      otherEarnings: 0,
      epfEmployeePct: 6,
      esiEmployeePct: 0,
      professionalTax: 50,
      tdsMonthly: 1100,
      createdBy: 'director@beaconacademy.edu',
      createdByRole: UserRole.TENANT_OWNER,
      createdAt: '2026-06-01T09:00:00.000Z',
      updatedAt: '2026-06-01T09:00:00.000Z',
    },
    {
      id: 'stf-prof-edu-3',
      tenantId: 'tenant-edu',
      userId: 'usr-edu-acct',
      employeeCode: 'FIN-BEA-003',
      firstName: 'Priya',
      lastName: 'Deshpande',
      fullName: 'Ms. Priya Deshpande',
      workEmail: 'accounts@beacon.edu',
      phone: '+1 (555) 892-1220',
      passwordHash: defaultPwdHash('accounts@beacon.edu'),
      mustChangePassword: false,
      accountStatus: 'ACTIVE',
      welcomeMailSent: true,
      lastMailSentAt: '2026-06-01T09:00:00.000Z',
      staffCategory: 'FINANCE_ACCOUNTS',
      baseRole: UserRole.EMPLOYEE,
      previewRoleId: 'EDU_ACCOUNTANT',
      designation: 'School Bursar & Payroll Officer',
      department: 'Accounts & Payroll',
      branchId: 'HQ-01',
      branchName: 'Main School Campus',
      allowedModules: ['/finance-portal', '/fees', '/finance/accounts', '/finance/receivables', '/finance/payables', '/payroll', '/attendance'],
      subjectsTaught: [],
      assignedStreams: [],
      assignedBatches: [],
      isClassTeacher: false,
      maxWeeklyPeriods: 0,
      workingHoursStart: '09:00',
      workingHoursEnd: '17:00',
      canInvigilateExams: false,
      canVerifyMarks: false,
      dutyShift: 'GENERAL',
      weeklyOff: 'Sunday',
      isEscalationContact: true,
      employmentType: 'FULL_TIME',
      dateOfJoining: joinedDefault,
      bankName: 'Citibank Education Trust',
      bankAccountMasked: 'XXXX-4190',
      ifscCode: 'CITI0000811',
      basicPay: 4500,
      hra: 1000,
      da: 200,
      teachingAllowance: 0,
      hostelDutyAllowance: 0,
      nightDutyAllowance: 0,
      transportAllowance: 200,
      otherEarnings: 0,
      epfEmployeePct: 6,
      esiEmployeePct: 0,
      professionalTax: 50,
      tdsMonthly: 450,
      createdBy: 'director@beaconacademy.edu',
      createdByRole: UserRole.TENANT_OWNER,
      createdAt: '2026-06-01T09:00:00.000Z',
      updatedAt: '2026-06-01T09:00:00.000Z',
    },
    {
      id: 'stf-prof-edu-4',
      tenantId: 'tenant-edu',
      userId: 'usr-edu-ct',
      employeeCode: 'FAC-BEA-004',
      firstName: 'Elena',
      lastName: 'Samson',
      fullName: 'Ms. Elena Samson',
      workEmail: 'e.samson@beacon.edu',
      phone: '+1 (555) 892-1350',
      passwordHash: defaultPwdHash('e.samson@beacon.edu'),
      mustChangePassword: false,
      accountStatus: 'ACTIVE',
      welcomeMailSent: true,
      lastMailSentAt: '2026-06-01T09:00:00.000Z',
      staffCategory: 'TEACHING_FACULTY',
      baseRole: UserRole.EMPLOYEE,
      previewRoleId: 'EDU_CLASS_TEACHER',
      designation: 'Mathematics Lead & Class Teacher',
      department: 'Mathematics & Olympiad',
      branchId: 'HQ-01',
      branchName: 'Main School Campus',
      allowedModules: ['/class-teacher-workspace', '/teacher-portal', '/attendance', '/students', '/batches', '/timetable'],
      qualification: 'M.Sc. Mathematics, B.Ed.',
      specialization: 'AP Calculus & Olympiad Coaching',
      experienceYears: 8,
      subjectsTaught: ['Mathematics', 'Calculus'],
      assignedStreams: ['SCIENCE'],
      assignedBatches: ['Grade 10 - Section A', 'Batch 2026-A'],
      isClassTeacher: true,
      classTeacherFor: 'Grade 10 - Section A',
      maxWeeklyPeriods: 26,
      workingHoursStart: '08:00',
      workingHoursEnd: '15:30',
      canInvigilateExams: true,
      canVerifyMarks: true,
      dutyShift: 'MORNING',
      weeklyOff: 'Sunday',
      isEscalationContact: false,
      employmentType: 'FULL_TIME',
      dateOfJoining: joinedDefault,
      bankName: 'Chase Academic Bank',
      bankAccountMasked: 'XXXX-4220',
      ifscCode: 'CHAS0001021',
      basicPay: 4800,
      hra: 1100,
      da: 0,
      teachingAllowance: 500,
      hostelDutyAllowance: 0,
      nightDutyAllowance: 0,
      transportAllowance: 200,
      otherEarnings: 0,
      epfEmployeePct: 6,
      esiEmployeePct: 0,
      professionalTax: 50,
      tdsMonthly: 520,
      createdBy: 'director@beaconacademy.edu',
      createdByRole: UserRole.TENANT_OWNER,
      createdAt: '2026-06-01T09:00:00.000Z',
      updatedAt: '2026-06-01T09:00:00.000Z',
    },
  ];

  return [...adminFinanceProfiles, ...facultyProfiles, ...hostelStaffProfiles];
}

export interface StaffDirectoryStoreState {
  profiles: IStaffFacultyProfile[];
  mailDispatches: IStaffMailDispatch[];
  auditLogs: IStaffAuditEntry[];

  createStaffOrFaculty: (
    rawInput: z.input<typeof CreateStaffFacultySchema>,
    actor: {
      tenantId: string;
      tenantName: string;
      workspaceDomain: string;
      actorName: string;
      actorEmail: string;
      baseRole: UserRole | string;
      previewRoleId?: string | null;
      portalPath?: string;
    }
  ) => {
    ok: boolean;
    error?: string;
    profile?: IStaffFacultyProfile;
    mailDispatch?: IStaffMailDispatch;
    plainPassword?: string;
  };

  hydrateStaffFromApi: () => Promise<void>;
  createStaffOrFacultyAsync: (
    rawInput: z.input<typeof CreateStaffFacultySchema>,
    actor: {
      tenantId: string;
      tenantName: string;
      workspaceDomain: string;
      actorName: string;
      actorEmail: string;
      baseRole: UserRole | string;
      previewRoleId?: string | null;
      portalPath?: string;
    }
  ) => Promise<{
    ok: boolean;
    error?: string;
    profile?: IStaffFacultyProfile;
    mailDispatch?: IStaffMailDispatch;
    plainPassword?: string;
  }>;

  updateStaffProfile: (
    staffId: string,
    patch: z.infer<typeof UpdateStaffFacultySchema>,
    actor: { actorName: string; baseRole: UserRole | string; previewRoleId?: string | null }
  ) => { ok: boolean; error?: string; profile?: IStaffFacultyProfile };

  resetStaffPassword: (
    staffId: string,
    input: { newPassword: string; mustChangePassword: boolean; sendMail: boolean; reason?: string },
    actor: {
      tenantName: string;
      workspaceDomain: string;
      actorName: string;
      baseRole: UserRole | string;
      previewRoleId?: string | null;
    }
  ) => { ok: boolean; error?: string; mailDispatch?: IStaffMailDispatch; plainPassword?: string };

  updateAccountStatus: (
    staffId: string,
    status: StaffAccountStatus,
    actor: { actorName: string; baseRole: UserRole | string; previewRoleId?: string | null }
  ) => { ok: boolean; error?: string };

  resendWelcomeCredentialsMail: (
    staffId: string,
    actor: {
      tenantName: string;
      workspaceDomain: string;
      actorName: string;
      baseRole: UserRole | string;
      previewRoleId?: string | null;
    }
  ) => { ok: boolean; error?: string; mailDispatch?: IStaffMailDispatch; plainPassword?: string };

  authenticateStaffLogin: (
    email: string,
    password: string
  ) => { ok: boolean; matched?: boolean; error?: string; profile?: IStaffFacultyProfile };
}

const initialProfiles = buildInitialStaffProfiles();

export const useStaffDirectoryStore = create<StaffDirectoryStoreState>()(
  persist(
    (set, get) => ({
      profiles: initialProfiles,
      mailDispatches: initialProfiles.slice(0, 4).map((p, idx) => ({
        id: `mail-seed-${idx + 1}`,
        tenantId: p.tenantId,
        staffId: p.id,
        employeeCode: p.employeeCode,
        recipientEmail: p.workEmail,
        recipientName: p.fullName,
        mailType: 'ONBOARDING_CREDENTIALS',
        subject: `[Nalanda Residential College] Welcome Aboard — Your ERP Account Credentials (${p.employeeCode})`,
        bodyText: `Portal credentials provisioned for ${p.fullName} (${p.workEmail}) as ${p.designation}. Default demo password: Campus@2026`,
        workspaceUrl: 'https://campus.nalandacampus.com/login',
        sentBy: 'director@nalanda.edu',
        sentAt: '2026-06-01T09:00:00.000Z',
        status: 'DISPATCHED',
        includesTempPassword: false,
      })),
      auditLogs: [
        {
          id: 'stfaud-seed-1',
          timestamp: '2026-06-01 09:00',
          actor: 'Dr. Alistair Vance',
          actorRole: UserRole.TENANT_OWNER,
          action: 'CREATED',
          targetStaffId: 'stf-prof-dean',
          details: 'Initial institutional faculty, hostel warden, security & bursar credentials provisioned.',
        },
      ],

      createStaffOrFaculty: (rawInput, actor) => {
        if (!canManageStaffProvisioning(actor.baseRole, actor.previewRoleId)) {
          return {
            ok: false,
            error: 'Access Denied: Only Tenant Owner or Principal / Admin may create staff & faculty accounts.',
          };
        }

        const parsed = CreateStaffFacultySchema.safeParse(rawInput);
        if (!parsed.success) {
          const firstIssue = parsed.error.issues[0];
          const fieldLabel = firstIssue?.path?.length ? `${firstIssue.path.join('.')}: ` : '';
          return { ok: false, error: `${fieldLabel}${firstIssue?.message || 'Invalid staff onboarding fields.'}` };
        }
        const input = parsed.data;
        const cleanEmail = input.workEmail.toLowerCase().trim();
        const existing = get().profiles.find(
          (p) => p.workEmail.toLowerCase() === cleanEmail && p.tenantId === actor.tenantId
        );
        if (existing) {
          return { ok: false, error: `Work email "${cleanEmail}" is already assigned to ${existing.fullName}.` };
        }

        const countInTenant = get().profiles.filter((p) => p.tenantId === actor.tenantId).length + 1;
        const prefix =
          input.staffCategory === 'TEACHING_FACULTY'
            ? 'FAC'
            : input.staffCategory === 'HOSTEL_WARDEN'
            ? 'WRD'
            : input.staffCategory === 'FINANCE_ACCOUNTS'
            ? 'FIN'
            : 'STF';
        const employeeCode =
          input.employeeCode?.toUpperCase() || `${prefix}-${String(countInTenant).padStart(4, '0')}`;

        if (get().profiles.some((p) => p.tenantId === actor.tenantId && p.employeeCode === employeeCode)) {
          return { ok: false, error: `Employee code "${employeeCode}" is already in use.` };
        }

        const staffId = `stf-prof-${Date.now()}`;
        const userId = `usr-staff-${Date.now()}`;
        const fullName = `${input.firstName} ${input.lastName}`.trim();
        const ts = nowIso();

        // Sync 1: Academic Teaching Faculty -> Timetable / Examination / Results
        let teacherRefId: string | undefined;
        if (input.staffCategory === 'TEACHING_FACULTY' || input.staffCategory === 'ACADEMIC_ADMIN') {
          teacherRefId = `tch-${Date.now()}`;
          const teacherRef: IAcademicTeacherRef = {
            id: teacherRefId,
            userId,
            name: fullName,
            department: input.department,
            specialization: input.specialization || input.subjectsTaught.join(', ') || input.designation,
            email: cleanEmail,
            phone: input.phone,
            maxWeeklyPeriods: input.maxWeeklyPeriods || 24,
            workingHours: { start: input.workingHoursStart || '08:30', end: input.workingHoursEnd || '16:30' },
            active: input.accountStatus === 'ACTIVE',
          };
          useTimetableStore.setState((s) => ({
            teachers: [teacherRef, ...s.teachers],
          }));
        }

        // Sync 2: Hostel / Security / Medical / Support -> Warden Command Center Staff Roster
        let hostelStaffRefId: string | undefined;
        if (
          input.hostelRoleCategory ||
          input.staffCategory === 'HOSTEL_WARDEN' ||
          input.staffCategory === 'SECURITY_GATE'
        ) {
          hostelStaffRefId = `stf-${Date.now()}`;
          const hostelCat: HostelRoleCategory =
            input.hostelRoleCategory ||
            (input.staffCategory === 'SECURITY_GATE'
              ? 'SECURITY_GUARD'
              : input.staffCategory === 'MEDICAL_COUNSELLOR'
              ? 'MEDICAL_FIRST_AID'
              : 'HOSTEL_WARDEN');
          const buildingId = input.hostelBuildingId || 'hb-1';
          const buildingName = input.hostelBuildingName || input.department || 'Main Campus Block';
          const campusMember: HostelStaffMember = {
            id: hostelStaffRefId,
            name: fullName,
            roleCategory: hostelCat,
            phone: input.phone,
            buildingId,
            buildingName,
            shift: input.dutyShift === 'GENERAL' ? 'MORNING' : input.dutyShift,
            weeklyOff: input.weeklyOff || 'Sunday',
            onDutyToday: input.accountStatus === 'ACTIVE',
            attendanceStatus: input.accountStatus === 'ON_LEAVE' ? 'WEEKLY_OFF' : 'PRESENT',
            isEscalationContact: input.isEscalationContact,
          };
          useWebCampusStore.setState((s) => ({
            staffRoster: [campusMember, ...s.staffRoster],
          }));
        }

        // Sync 3: Payroll Salary Structure -> Finance Bursar Payroll Module
        let salaryStructureId: string | undefined;
        if (input.basicPay > 0) {
          salaryStructureId = `sal-${staffId}`;
          const salaryEntry: ISalaryStructure = {
            id: salaryStructureId,
            tenantId: actor.tenantId,
            employeeId: teacherRefId || hostelStaffRefId || staffId,
            employeeName: fullName,
            employeeType:
              input.staffCategory === 'TEACHING_FACULTY'
                ? 'FACULTY'
                : input.staffCategory === 'HOSTEL_WARDEN' || input.staffCategory === 'SECURITY_GATE'
                ? 'HOSTEL_STAFF'
                : 'ADMIN_STAFF',
            department: input.department,
            designation: input.designation,
            bankAccountMasked: input.bankAccountMasked || undefined,
            ifsc: input.ifscCode || undefined,
            basicPay: input.basicPay,
            hra: input.hra,
            da: input.da,
            teachingAllowance: input.teachingAllowance,
            hostelDutyAllowance: input.hostelDutyAllowance,
            nightDutyAllowance: input.nightDutyAllowance,
            transportAllowance: input.transportAllowance,
            otherEarnings: input.otherEarnings,
            epfEmployeePct: input.epfEmployeePct,
            esiEmployeePct: input.esiEmployeePct,
            professionalTax: input.professionalTax,
            tdsMonthly: input.tdsMonthly,
          };
          useFinanceStore.setState((s) => ({
            salaryStructures: [salaryEntry, ...s.salaryStructures],
          }));
        }

        const profile: IStaffFacultyProfile = {
          id: staffId,
          tenantId: actor.tenantId,
          userId,
          employeeCode,
          firstName: input.firstName,
          lastName: input.lastName,
          fullName,
          workEmail: cleanEmail,
          personalEmail: input.personalEmail || undefined,
          phone: input.phone,
          alternatePhone: input.alternatePhone,
          emergencyContactName: input.emergencyContactName,
          emergencyContactPhone: input.emergencyContactPhone,
          dateOfBirth: input.dateOfBirth,
          gender: input.gender,
          bloodGroup: input.bloodGroup,
          address: input.address,
          passwordHash: hashDemoCredentialPassword(cleanEmail, input.password),
          mustChangePassword: input.mustChangePassword,
          accountStatus: input.accountStatus,
          welcomeMailSent: input.sendWelcomeMail,
          lastMailSentAt: input.sendWelcomeMail ? ts : undefined,
          staffCategory: input.staffCategory,
          baseRole: input.baseRole,
          previewRoleId: input.previewRoleId,
          designation: input.designation,
          department: input.department,
          branchId: input.branchId,
          branchName: input.branchName,
          reportingManager: input.reportingManager,
          allowedModules: input.allowedModules,
          qualification: input.qualification,
          specialization: input.specialization,
          experienceYears: input.experienceYears,
          subjectsTaught: input.subjectsTaught,
          assignedStreams: input.assignedStreams,
          assignedBatches: input.assignedBatches,
          isClassTeacher: input.isClassTeacher,
          classTeacherFor: input.classTeacherFor,
          maxWeeklyPeriods: input.maxWeeklyPeriods,
          workingHoursStart: input.workingHoursStart,
          workingHoursEnd: input.workingHoursEnd,
          canInvigilateExams: input.canInvigilateExams,
          canVerifyMarks: input.canVerifyMarks,
          teacherRefId,
          hostelRoleCategory: input.hostelRoleCategory,
          hostelBuildingId: input.hostelBuildingId,
          hostelBuildingName: input.hostelBuildingName,
          dutyShift: input.dutyShift,
          weeklyOff: input.weeklyOff,
          isEscalationContact: input.isEscalationContact,
          hostelStaffRefId,
          employmentType: input.employmentType,
          dateOfJoining: input.dateOfJoining,
          panNumber: input.panNumber,
          aadhaarLast4: input.aadhaarLast4,
          epfUan: input.epfUan,
          bankName: input.bankName,
          bankAccountMasked: input.bankAccountMasked,
          ifscCode: input.ifscCode,
          basicPay: input.basicPay,
          hra: input.hra,
          da: input.da,
          teachingAllowance: input.teachingAllowance,
          hostelDutyAllowance: input.hostelDutyAllowance,
          nightDutyAllowance: input.nightDutyAllowance,
          transportAllowance: input.transportAllowance,
          otherEarnings: input.otherEarnings,
          epfEmployeePct: input.epfEmployeePct,
          esiEmployeePct: input.esiEmployeePct,
          professionalTax: input.professionalTax,
          tdsMonthly: input.tdsMonthly,
          salaryStructureId,
          createdBy: actor.actorName,
          createdByRole: String(actor.baseRole),
          createdAt: ts,
          updatedAt: ts,
        };

        let mailDispatch: IStaffMailDispatch | undefined;
        if (input.sendWelcomeMail) {
          const emailPayload = buildOnboardingCredentialEmail({
            institutionName: actor.tenantName,
            workspaceDomain: actor.workspaceDomain || 'campus.nalandacampus.com',
            fullName,
            employeeCode,
            workEmail: cleanEmail,
            password: input.password,
            roleLabel: input.previewRoleId,
            designation: input.designation,
            department: input.department,
            portalPath: actor.portalPath || '/dashboard',
            createdBy: actor.actorName,
            mustChangePassword: input.mustChangePassword,
          });
          mailDispatch = {
            id: `mail-${Date.now()}`,
            tenantId: actor.tenantId,
            staffId,
            employeeCode,
            recipientEmail: cleanEmail,
            recipientName: fullName,
            mailType: 'ONBOARDING_CREDENTIALS',
            subject: emailPayload.subject,
            bodyText: emailPayload.bodyText,
            workspaceUrl: `https://${(actor.workspaceDomain || 'campus.nalandacampus.com').replace(/^https?:\/\//, '')}/login`,
            sentBy: actor.actorName,
            sentAt: ts,
            status: 'DISPATCHED',
            includesTempPassword: true,
          };
        }

        const netSummary = deriveNetSalaryEstimate(profile);
        const audit: IStaffAuditEntry = {
          id: `stfaud-${Date.now()}`,
          timestamp: nowStamp(),
          actor: actor.actorName,
          actorRole: String(actor.baseRole),
          action: 'CREATED',
          targetStaffId: staffId,
          details: `Created ${fullName} (${employeeCode}) • ${input.designation} • Login ${cleanEmail} • Net Pay Est ${netSummary.netPay}${mailDispatch ? ' • Welcome email dispatched' : ''}`,
        };

        set((s) => ({
          profiles: [profile, ...s.profiles],
          mailDispatches: mailDispatch ? [mailDispatch, ...s.mailDispatches] : s.mailDispatches,
          auditLogs: [audit, ...s.auditLogs],
        }));

        const activeTenantObj = useAuthStore.getState().activeTenant;
        if (activeTenantObj && activeTenantObj.id === actor.tenantId) {
          const staffBranchId = input.branchId || 'HQ-01';
          registerLocalAccountCredential({
            email: cleanEmail,
            password: input.password,
            firstName: input.firstName,
            lastName: input.lastName,
            tenant: activeTenantObj,
            membership: {
              id: `mem-${staffId}`,
              tenantId: actor.tenantId,
              userId,
              role: input.baseRole,
              branchIds: input.baseRole === UserRole.TENANT_OWNER ? [] : [staffBranchId],
              title: input.designation,
              isActive: input.accountStatus === 'ACTIVE',
              joinedAt: ts,
            },
          });
        }

        return { ok: true, profile, mailDispatch, plainPassword: input.password };
      },

      updateStaffProfile: (staffId, rawPatch, actor) => {
        if (!canManageStaffProvisioning(actor.baseRole, actor.previewRoleId)) {
          return { ok: false, error: 'Only Admin or Owner may update staff HR, role, or salary details.' };
        }
        const parsed = UpdateStaffFacultySchema.safeParse(rawPatch);
        if (!parsed.success) {
          return { ok: false, error: parsed.error.issues[0]?.message || 'Invalid update fields.' };
        }
        const patch = parsed.data;
        const existing = get().profiles.find((p) => p.id === staffId);
        if (!existing) return { ok: false, error: 'Staff record not found.' };

        const fullName =
          patch.firstName || patch.lastName
            ? `${patch.firstName ?? existing.firstName} ${patch.lastName ?? existing.lastName}`.trim()
            : existing.fullName;
        const updated: IStaffFacultyProfile = {
          ...existing,
          ...patch,
          personalEmail: patch.personalEmail === '' ? undefined : (patch.personalEmail ?? existing.personalEmail),
          fullName,
          updatedAt: nowIso(),
        };

        if (updated.teacherRefId) {
          useTimetableStore.setState((s) => ({
            teachers: s.teachers.map((t) =>
              t.id === updated.teacherRefId
                ? {
                    ...t,
                    name: updated.fullName,
                    department: updated.department,
                    specialization: updated.specialization || updated.designation,
                    email: updated.workEmail,
                    phone: updated.phone,
                    maxWeeklyPeriods: updated.maxWeeklyPeriods,
                    active: updated.accountStatus === 'ACTIVE',
                  }
                : t
            ),
          }));
        }

        if (updated.hostelStaffRefId) {
          useWebCampusStore.setState((s) => ({
            staffRoster: s.staffRoster.map((h) =>
              h.id === updated.hostelStaffRefId
                ? {
                    ...h,
                    name: updated.fullName,
                    phone: updated.phone,
                    buildingName: updated.hostelBuildingName || updated.department,
                    shift: updated.dutyShift === 'GENERAL' ? 'MORNING' : updated.dutyShift,
                    weeklyOff: updated.weeklyOff,
                    onDutyToday: updated.accountStatus === 'ACTIVE',
                  }
                : h
            ),
          }));
        }

        if (updated.salaryStructureId) {
          useFinanceStore.setState((s) => ({
            salaryStructures: s.salaryStructures.map((sal) =>
              sal.id === updated.salaryStructureId
                ? {
                    ...sal,
                    employeeName: updated.fullName,
                    department: updated.department,
                    designation: updated.designation,
                    basicPay: updated.basicPay,
                    hra: updated.hra,
                    da: updated.da,
                    teachingAllowance: updated.teachingAllowance,
                    hostelDutyAllowance: updated.hostelDutyAllowance,
                    nightDutyAllowance: updated.nightDutyAllowance,
                    transportAllowance: updated.transportAllowance,
                    otherEarnings: updated.otherEarnings,
                    epfEmployeePct: updated.epfEmployeePct,
                    esiEmployeePct: updated.esiEmployeePct,
                    professionalTax: updated.professionalTax,
                    tdsMonthly: updated.tdsMonthly,
                  }
                : sal
            ),
          }));
        }

        const audit: IStaffAuditEntry = {
          id: `stfaud-${Date.now()}`,
          timestamp: nowStamp(),
          actor: actor.actorName,
          actorRole: String(actor.baseRole),
          action: 'UPDATED',
          targetStaffId: staffId,
          details: `Updated HR, role & compensation details for ${updated.fullName} (${updated.employeeCode})`,
        };

        set((s) => ({
          profiles: s.profiles.map((p) => (p.id === staffId ? updated : p)),
          auditLogs: [audit, ...s.auditLogs],
        }));

        return { ok: true, profile: updated };
      },

      resetStaffPassword: (staffId, input, actor) => {
        if (!canManageStaffProvisioning(actor.baseRole, actor.previewRoleId)) {
          return { ok: false, error: 'Only Admin or Owner may reset staff/faculty passwords.' };
        }
        const parsed = ResetStaffPasswordSchema.safeParse(input);
        if (!parsed.success) {
          return { ok: false, error: parsed.error.issues[0]?.message || 'Password failed policy checks.' };
        }
        const existing = get().profiles.find((p) => p.id === staffId);
        if (!existing) return { ok: false, error: 'Staff record not found.' };

        const ts = nowIso();
        let mailDispatch: IStaffMailDispatch | undefined;
        if (parsed.data.sendMail) {
          const emailPayload = buildOnboardingCredentialEmail({
            institutionName: actor.tenantName,
            workspaceDomain: actor.workspaceDomain || 'campus.nalandacampus.com',
            fullName: existing.fullName,
            employeeCode: existing.employeeCode,
            workEmail: existing.workEmail,
            password: parsed.data.newPassword,
            roleLabel: existing.previewRoleId,
            designation: existing.designation,
            department: existing.department,
            portalPath: '/dashboard',
            createdBy: actor.actorName,
            mustChangePassword: parsed.data.mustChangePassword,
            isReset: true,
          });
          mailDispatch = {
            id: `mail-${Date.now()}`,
            tenantId: existing.tenantId,
            staffId: existing.id,
            employeeCode: existing.employeeCode,
            recipientEmail: existing.workEmail,
            recipientName: existing.fullName,
            mailType: 'PASSWORD_RESET',
            subject: emailPayload.subject,
            bodyText: emailPayload.bodyText,
            workspaceUrl: `https://${(actor.workspaceDomain || 'campus.nalandacampus.com').replace(/^https?:\/\//, '')}/login`,
            sentBy: actor.actorName,
            sentAt: ts,
            status: 'DISPATCHED',
            includesTempPassword: true,
          };
        }

        const updated: IStaffFacultyProfile = {
          ...existing,
          passwordHash: hashDemoCredentialPassword(existing.workEmail, parsed.data.newPassword),
          mustChangePassword: parsed.data.mustChangePassword,
          lastPasswordResetAt: ts,
          lastMailSentAt: mailDispatch ? ts : existing.lastMailSentAt,
          updatedAt: ts,
        };

        const audit: IStaffAuditEntry = {
          id: `stfaud-${Date.now()}`,
          timestamp: nowStamp(),
          actor: actor.actorName,
          actorRole: String(actor.baseRole),
          action: 'PASSWORD_RESET',
          targetStaffId: staffId,
          details: `Password reset for ${existing.workEmail}${parsed.data.reason ? ` — ${parsed.data.reason}` : ''}`,
        };

        set((s) => ({
          profiles: s.profiles.map((p) => (p.id === staffId ? updated : p)),
          mailDispatches: mailDispatch ? [mailDispatch, ...s.mailDispatches] : s.mailDispatches,
          auditLogs: [audit, ...s.auditLogs],
        }));

        return { ok: true, mailDispatch, plainPassword: parsed.data.newPassword };
      },

      updateAccountStatus: (staffId, status, actor) => {
        if (!canManageStaffProvisioning(actor.baseRole, actor.previewRoleId)) {
          return { ok: false, error: 'Only Admin or Owner may change account access status.' };
        }
        const existing = get().profiles.find((p) => p.id === staffId);
        if (!existing) return { ok: false, error: 'Staff record not found.' };

        const active = status === 'ACTIVE';
        if (existing.teacherRefId) {
          useTimetableStore.setState((s) => ({
            teachers: s.teachers.map((t) => (t.id === existing.teacherRefId ? { ...t, active } : t)),
          }));
        }
        if (existing.hostelStaffRefId) {
          useWebCampusStore.setState((s) => ({
            staffRoster: s.staffRoster.map((h) => (h.id === existing.hostelStaffRefId ? { ...h, onDutyToday: active } : h)),
          }));
        }

        const audit: IStaffAuditEntry = {
          id: `stfaud-${Date.now()}`,
          timestamp: nowStamp(),
          actor: actor.actorName,
          actorRole: String(actor.baseRole),
          action: 'STATUS_CHANGED',
          targetStaffId: staffId,
          details: `Account status updated ${existing.accountStatus} -> ${status} for ${existing.workEmail}`,
        };

        set((s) => ({
          profiles: s.profiles.map((p) =>
            p.id === staffId ? { ...p, accountStatus: status, updatedAt: nowIso() } : p
          ),
          auditLogs: [audit, ...s.auditLogs],
        }));

        return { ok: true };
      },

      resendWelcomeCredentialsMail: (staffId, actor) => {
        const existing = get().profiles.find((p) => p.id === staffId);
        if (!existing) return { ok: false, error: 'Staff record not found.' };
        const freshPassword = generateStrongStaffPassword(existing.firstName);
        return get().resetStaffPassword(
          staffId,
          {
            newPassword: freshPassword,
            mustChangePassword: true,
            sendMail: true,
            reason: 'Welcome credential email re-dispatched with fresh temporary password',
          },
          actor
        );
      },

      authenticateStaffLogin: (email, password) => {
        const normalized = email.trim().toLowerCase();
        const found = get().profiles.find((p) => p.workEmail.toLowerCase() === normalized);
        if (!found) {
          return { ok: false, matched: false };
        }
        if (found.accountStatus === 'LOCKED' || found.accountStatus === 'SUSPENDED' || found.accountStatus === 'EXITED') {
          return {
            ok: false,
            matched: true,
            error: `Account ${normalized} is ${found.accountStatus}. Contact Campus Admin or Owner.`,
          };
        }
        if (!verifyDemoCredentialPassword(normalized, password, found.passwordHash)) {
          return {
            ok: false,
            matched: true,
            error: 'Invalid password for provisioned staff/faculty account.',
          };
        }
        const ts = nowIso();
        set((s) => ({
          profiles: s.profiles.map((p) => (p.id === found.id ? { ...p, lastLoginAt: ts } : p)),
          auditLogs: [
            {
              id: `stfaud-${Date.now()}`,
              timestamp: nowStamp(),
              actor: found.fullName,
              actorRole: String(found.baseRole),
              action: 'LOGIN_VERIFIED',
              targetStaffId: found.id,
              details: `Authenticated via portal login (${found.workEmail} -> ${found.previewRoleId})`,
            },
            ...s.auditLogs,
          ],
        }));
        return { ok: true, matched: true, profile: found };
      },

      hydrateStaffFromApi: async () => {
        if (!hasRealBackendJwt()) return;
        try {
          const res = await apiClient.get<{ success: boolean; data: any[] }>('/staff');
          if (res.data?.success && Array.isArray(res.data.data)) {
            const mapped: IStaffFacultyProfile[] = res.data.data.map((doc) => ({
              ...doc,
              id: doc._id?.toString() || doc.id,
              tenantId: doc.tenantId?.toString() || doc.tenantId,
              userId: doc.userId?.toString() || doc.userId,
              membershipId: doc.membershipId?.toString() || doc.membershipId,
            }));
            set({ profiles: mapped });
          }
        } catch {
          // Non-blocking fallback to persisted branch store
        }
      },

      createStaffOrFacultyAsync: async (rawInput, actor) => {
        if (!hasRealBackendJwt()) {
          return get().createStaffOrFaculty(rawInput, actor);
        }
        const parsed = CreateStaffFacultySchema.safeParse(rawInput);
        if (!parsed.success) {
          const firstIssue = parsed.error.issues[0];
          const fieldLabel = firstIssue?.path?.length ? `${firstIssue.path.join('.')}: ` : '';
          return { ok: false, error: `${fieldLabel}${firstIssue?.message || 'Invalid staff onboarding fields.'}` };
        }
        try {
          const res = await apiClient.post<{
            success: boolean;
            data: { profile: any; mailDispatch?: any };
          }>('/staff', parsed.data);
          if (res.data?.success && res.data.data?.profile) {
            const p = res.data.data.profile;
            const createdProfile: IStaffFacultyProfile = {
              ...p,
              id: p._id?.toString() || p.id,
              tenantId: p.tenantId?.toString() || actor.tenantId,
              userId: p.userId?.toString() || p.userId,
              membershipId: p.membershipId?.toString() || p.membershipId,
            };
            const md = res.data.data.mailDispatch;
            const mappedMail: IStaffMailDispatch | undefined = md
              ? { ...md, id: md._id?.toString() || md.id }
              : undefined;
            set((s) => ({
              profiles: [createdProfile, ...s.profiles.filter((x) => x.id !== createdProfile.id)],
              mailDispatches: mappedMail ? [mappedMail, ...s.mailDispatches] : s.mailDispatches,
            }));
            const activeTenantObj = useAuthStore.getState().activeTenant;
            if (activeTenantObj && activeTenantObj.id === actor.tenantId) {
              registerLocalAccountCredential({
                email: createdProfile.workEmail,
                password: parsed.data.password,
                firstName: createdProfile.firstName,
                lastName: createdProfile.lastName,
                tenant: activeTenantObj,
                membership: {
                  id: p.membershipId?.toString() || `mem-${createdProfile.id}`,
                  tenantId: actor.tenantId,
                  userId: createdProfile.userId,
                  role: createdProfile.baseRole,
                  branchIds:
                    createdProfile.baseRole === UserRole.TENANT_OWNER
                      ? []
                      : [createdProfile.branchId || 'HQ-01'],
                  title: createdProfile.designation,
                  isActive: createdProfile.accountStatus === 'ACTIVE',
                  joinedAt: createdProfile.createdAt || new Date().toISOString(),
                },
              });
            }
            return {
              ok: true,
              profile: createdProfile,
              mailDispatch: mappedMail,
              plainPassword: parsed.data.password,
            };
          }
          return { ok: false, error: 'Unexpected response from staff provisioning API.' };
        } catch (err: any) {
          return {
            ok: false,
            error: err?.response?.data?.message || 'Failed to provision staff account on server.',
          };
        }
      },
    }),
    {
      name: 'businessos-staff-directory-v1',
      storage: createJSONStorage(() => createBranchScopedStorage('businessos-staff-directory-v1')),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<StaffDirectoryStoreState> | undefined;
        if (!persisted) return currentState;
        const existingProfiles = Array.isArray(persisted.profiles) ? persisted.profiles : [];
        const existingIds = new Set(existingProfiles.map((p) => p.id));
        const missingDefaults = currentState.profiles.filter((p) => !existingIds.has(p.id));
        return {
          ...currentState,
          ...persisted,
          profiles: [...existingProfiles, ...missingDefaults],
        };
      },
    }
  )
);
registerBranchStore(useStaffDirectoryStore);

export type { StaffCategoryGroup };
