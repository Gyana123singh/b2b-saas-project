'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  KeyRound,
  Lock,
  Mail,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  canManageStaffProvisioning,
  deriveNetSalaryEstimate,
  evaluatePasswordStrength,
  formatMoney,
  generateStrongStaffPassword,
  type HostelRoleCategory,
  IndustryType,
  type IStaffFacultyProfile,
  type IStaffMailDispatch,
  type StaffAccountStatus,
  type StaffCategoryGroup,
  UserRole,
} from '@businessos/shared';
import { INDUSTRY_ROLES } from '@/config/industry-config';
import { useAuthStore } from '@/store/auth-store';
import { useStaffDirectoryStore } from '@/store/staff-directory-store';
import { useWebCampusStore } from '@/store/campus-store';
import { useTimetableStore } from '@/store/timetable-store';

interface Props {
  defaultCategory?: 'ALL' | StaffCategoryGroup;
  pageTitle?: string;
  pageSubtitle?: string;
}

const CATEGORY_OPTIONS: { value: StaffCategoryGroup; label: string }[] = [
  { value: 'TEACHING_FACULTY', label: 'Teaching Faculty / Lecturer' },
  { value: 'ACADEMIC_ADMIN', label: 'Principal / Dean / Coordinator' },
  { value: 'HOSTEL_WARDEN', label: 'Chief / Hostel Warden' },
  { value: 'SECURITY_GATE', label: 'Gate Watchman / Security' },
  { value: 'FINANCE_ACCOUNTS', label: 'Bursar / Accountant / Clerk' },
  { value: 'MEDICAL_COUNSELLOR', label: 'Infirmary / Counsellor' },
  { value: 'SUPPORT_OPS', label: 'Maintenance / Housekeeping / Mess' },
  { value: 'GENERAL_STAFF', label: 'General Operations / Admin Staff' },
];

const SUBJECT_PRESETS = [
  'Physics',
  'Chemistry',
  'Mathematics',
  'Biology',
  'Computer Science',
  'English',
  'Accountancy',
  'Economics',
  'History',
  'Political Science',
  'Geography',
];

type MainTab = 'directory' | 'mails' | 'audit';
type WizardTab = 'identity' | 'academic' | 'payroll' | 'credentials';

export default function StaffFacultyCommandCenter({
  defaultCategory = 'ALL',
  pageTitle,
  pageSubtitle,
}: Props) {
  const { user, activeTenant, activeMembership, activeBranchId, branchesByTenant, previewRoleId, setUserRole } = useAuthStore();
  const { buildings } = useWebCampusStore();
  const { classes } = useTimetableStore();
  const {
    profiles,
    mailDispatches,
    auditLogs,
    hydrateStaffFromApi,
    createStaffOrFacultyAsync,
    updateStaffProfile,
    resetStaffPassword,
    updateAccountStatus,
    resendWelcomeCredentialsMail,
  } = useStaffDirectoryStore();

  useEffect(() => {
    void hydrateStaffFromApi();
  }, [hydrateStaffFromApi]);

  const tenantId = activeTenant?.id || 'tenant-rc';
  const industry = activeTenant?.industry || IndustryType.RESIDENTIAL_COLLEGE;
  const currency = activeTenant?.currency || (industry === IndustryType.RESIDENTIAL_COLLEGE ? 'INR' : 'USD');
  const workspaceDomain =
    activeTenant?.branding?.customDomain || activeTenant?.customDomain || 'campus.nalandacampus.com';
  const tenantName = activeTenant?.name || 'Nalanda Residential College & Campus';
  const fmt = (val: number) => formatMoney(val, currency);

  const availableIndustryRoles = useMemo(
    () => (INDUSTRY_ROLES[industry] || INDUSTRY_ROLES[IndustryType.RESIDENTIAL_COLLEGE]).filter((r) => r.category !== 'PORTAL'),
    [industry]
  );

  const isAdminOrOwner = canManageStaffProvisioning(activeMembership?.role, previewRoleId);
  const actorName = user ? `${user.firstName} ${user.lastName}`.trim() : 'Dr. Alistair Vance';
  const actorEmail = user?.email || 'director@nalanda.edu';

  const [mainTab, setMainTab] = useState<MainTab>('directory');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | StaffCategoryGroup>(defaultCategory);
  const [statusFilter, setStatusFilter] = useState<'ALL' | StaffAccountStatus>('ALL');
  const [departmentFilter, setDepartmentFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Modals / Drawers
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardError, setWizardError] = useState<string | null>(null);
  const [wizardTab, setWizardTab] = useState<WizardTab>('identity');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [inspectProfile, setInspectProfile] = useState<IStaffFacultyProfile | null>(null);
  const [inspectMail, setInspectMail] = useState<IStaffMailDispatch | null>(null);

  // Credential Reveal Card Modal (after Create or Password Reset)
  const [issuedReceipt, setIssuedReceipt] = useState<{
    profile: IStaffFacultyProfile;
    plainPassword: string;
    mailDispatch?: IStaffMailDispatch;
    isReset?: boolean;
  } | null>(null);

  // Password Reset Modal
  const [resetTarget, setResetTarget] = useState<IStaffFacultyProfile | null>(null);
  const [resetPwd, setResetPwd] = useState('');
  const [resetShowPwd, setResetShowPwd] = useState(false);
  const [resetMustChange, setResetMustChange] = useState(true);
  const [resetSendMail, setResetSendMail] = useState(true);
  const [resetReason, setResetReason] = useState('Routine credential reset requested by Admin');

  // Create / Edit Form State
  const buildEmptyForm = () => {
    const defaultRole =
      defaultCategory === 'TEACHING_FACULTY'
        ? availableIndustryRoles.find((r) => r.id.endsWith('_TEACHER')) || availableIndustryRoles[0]
        : availableIndustryRoles.find((r) => r.baseRole === UserRole.EMPLOYEE) || availableIndustryRoles[0];
    return {
      employeeCode: '',
      firstName: '',
      lastName: '',
      workEmail: '',
      personalEmail: '',
      phone: '+91 ',
      alternatePhone: '',
      emergencyContactName: '',
      emergencyContactPhone: '',
      dateOfBirth: '',
      gender: 'MALE' as 'MALE' | 'FEMALE' | 'OTHER',
      bloodGroup: 'O+',
      address: '',

      staffCategory: (defaultCategory === 'ALL' ? 'TEACHING_FACULTY' : defaultCategory) as StaffCategoryGroup,
      baseRole: defaultRole?.baseRole || UserRole.EMPLOYEE,
      previewRoleId: defaultRole?.id || 'RC_TEACHER',
      designation: defaultCategory === 'TEACHING_FACULTY' ? 'Assistant Professor' : 'Staff Officer',
      department: defaultCategory === 'TEACHING_FACULTY' ? 'Physics & Applied Sciences' : 'Administration',
      branchId:
        activeBranchId && activeBranchId !== 'ALL'
          ? activeBranchId
          : (branchesByTenant[tenantId]?.find((b) => b.isMainBranch)?.id || 'HQ-01'),
      branchName:
        branchesByTenant[tenantId]?.find((b) => b.id === activeBranchId || b.code === activeBranchId)?.name ||
        activeTenant?.settings?.branch ||
        'Main Campus',
      reportingManager: 'Dr. Alistair Vance (Principal / Owner)',

      qualification: 'M.Sc., B.Ed.',
      specialization: '',
      experienceYears: '5',
      subjectsTaught: [] as string[],
      assignedStreams: ['SCIENCE'] as string[],
      assignedBatches: ['2026-27'] as string[],
      isClassTeacher: false,
      classTeacherFor: classes[0]?.name || 'Class XI Science — A',
      maxWeeklyPeriods: '24',
      workingHoursStart: '08:30',
      workingHoursEnd: '16:30',
      canInvigilateExams: true,
      canVerifyMarks: false,

      hostelRoleCategory: 'HOSTEL_WARDEN' as HostelRoleCategory,
      hostelBuildingId: buildings[0]?.id || 'hb-1',
      hostelBuildingName: buildings[0]?.name || 'Vivekananda Hostel',
      dutyShift: 'MORNING' as 'MORNING' | 'EVENING' | 'NIGHT' | 'GENERAL',
      weeklyOff: 'Sunday',
      isEscalationContact: false,

      employmentType: 'FULL_TIME' as const,
      dateOfJoining: new Date().toISOString().slice(0, 10),
      panNumber: '',
      aadhaarLast4: '',
      epfUan: '',
      bankName: 'HDFC Bank',
      bankAccountMasked: '',
      ifscCode: 'HDFC0000104',
      basicPay: currency === 'INR' ? '42000' : '4500',
      hra: currency === 'INR' ? '12600' : '1000',
      da: currency === 'INR' ? '5000' : '0',
      teachingAllowance: defaultCategory === 'TEACHING_FACULTY' ? (currency === 'INR' ? '4500' : '300') : '0',
      hostelDutyAllowance: '0',
      nightDutyAllowance: '0',
      transportAllowance: currency === 'INR' ? '2000' : '150',
      otherEarnings: '0',
      epfEmployeePct: currency === 'INR' ? '12' : '6',
      esiEmployeePct: '0',
      professionalTax: currency === 'INR' ? '200' : '0',
      tdsMonthly: currency === 'INR' ? '1500' : '400',

      password: generateStrongStaffPassword('Campus'),
      confirmPassword: '',
      showPassword: true,
      mustChangePassword: true,
      sendWelcomeMail: true,
      accountStatus: 'ACTIVE' as StaffAccountStatus,
    };
  };

  const [form, setForm] = useState(buildEmptyForm);

  // Scoped records (current tenant + RC shares tenant-rc seed when other industries haven't seeded custom records yet)
  const scopedProfiles = useMemo(() => {
    const exact = profiles.filter((p) => p.tenantId === tenantId);
    return exact.length > 0 ? exact : profiles.filter((p) => p.tenantId === 'tenant-rc');
  }, [profiles, tenantId]);

  const scopedMails = useMemo(() => {
    const exact = mailDispatches.filter((m) => m.tenantId === tenantId);
    return exact.length > 0 ? exact : mailDispatches;
  }, [mailDispatches, tenantId]);

  const departments = useMemo(
    () => Array.from(new Set(scopedProfiles.map((p) => p.department))).sort(),
    [scopedProfiles]
  );

  const filteredProfiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedProfiles.filter((p) => {
      if (categoryFilter !== 'ALL' && p.staffCategory !== categoryFilter) return false;
      if (statusFilter !== 'ALL' && p.accountStatus !== statusFilter) return false;
      if (departmentFilter !== 'ALL' && p.department !== departmentFilter) return false;
      if (!q) return true;
      return (
        p.fullName.toLowerCase().includes(q) ||
        p.workEmail.toLowerCase().includes(q) ||
        p.employeeCode.toLowerCase().includes(q) ||
        p.designation.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q) ||
        p.subjectsTaught.some((s) => s.toLowerCase().includes(q)) ||
        (p.hostelBuildingName || '').toLowerCase().includes(q)
      );
    });
  }, [scopedProfiles, categoryFilter, statusFilter, departmentFilter, search]);

  const stats = useMemo(() => {
    const total = scopedProfiles.length;
    const faculty = scopedProfiles.filter((p) => p.staffCategory === 'TEACHING_FACULTY').length;
    const active = scopedProfiles.filter((p) => p.accountStatus === 'ACTIVE').length;
    const mailsSent = scopedMails.length;
    const monthlyPayroll = scopedProfiles
      .filter((p) => p.accountStatus === 'ACTIVE' || p.accountStatus === 'ON_LEAVE')
      .reduce((acc, p) => acc + deriveNetSalaryEstimate(p).netPay, 0);
    return { total, faculty, active, mailsSent, monthlyPayroll };
  }, [scopedProfiles, scopedMails]);

  const liveSalaryPreview = useMemo(
    () =>
      deriveNetSalaryEstimate({
        basicPay: Number(form.basicPay) || 0,
        hra: Number(form.hra) || 0,
        da: Number(form.da) || 0,
        teachingAllowance: Number(form.teachingAllowance) || 0,
        hostelDutyAllowance: Number(form.hostelDutyAllowance) || 0,
        nightDutyAllowance: Number(form.nightDutyAllowance) || 0,
        transportAllowance: Number(form.transportAllowance) || 0,
        otherEarnings: Number(form.otherEarnings) || 0,
        epfEmployeePct: Number(form.epfEmployeePct) || 0,
        esiEmployeePct: Number(form.esiEmployeePct) || 0,
        professionalTax: Number(form.professionalTax) || 0,
        tdsMonthly: Number(form.tdsMonthly) || 0,
      }),
    [form]
  );

  const pwdEval = useMemo(() => evaluatePasswordStrength(form.password), [form.password]);
  const resetPwdEval = useMemo(() => evaluatePasswordStrength(resetPwd), [resetPwd]);

  const showNotice = (ok: boolean, msg: string) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 5000);
  };

  const handleCopy = (label: string, text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
    }
    setCopiedId(label);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const openCreateModal = () => {
    if (!isAdminOrOwner) {
      showNotice(false, 'Only Admin or Owner can create new Staff/Faculty credentials.');
      return;
    }
    const fresh = buildEmptyForm();
    fresh.confirmPassword = fresh.password;
    setEditingId(null);
    setWizardTab('identity');
    setForm(fresh);
    setWizardError(null);
    setWizardOpen(true);
  };

  const openEditModal = (p: IStaffFacultyProfile) => {
    if (!isAdminOrOwner) {
      showNotice(false, 'Only Admin or Owner can edit HR/Role profiles.');
      return;
    }
    setEditingId(p.id);
    setWizardTab('identity');
    setForm({
      employeeCode: p.employeeCode,
      firstName: p.firstName,
      lastName: p.lastName,
      workEmail: p.workEmail,
      personalEmail: p.personalEmail || '',
      phone: p.phone,
      alternatePhone: p.alternatePhone || '',
      emergencyContactName: p.emergencyContactName || '',
      emergencyContactPhone: p.emergencyContactPhone || '',
      dateOfBirth: p.dateOfBirth || '',
      gender: p.gender || 'MALE',
      bloodGroup: p.bloodGroup || 'O+',
      address: p.address || '',

      staffCategory: p.staffCategory,
      baseRole: p.baseRole,
      previewRoleId: p.previewRoleId,
      designation: p.designation,
      department: p.department,
      branchId: p.branchId,
      branchName: p.branchName,
      reportingManager: p.reportingManager || '',

      qualification: p.qualification || '',
      specialization: p.specialization || '',
      experienceYears: String(p.experienceYears ?? 0),
      subjectsTaught: p.subjectsTaught,
      assignedStreams: p.assignedStreams,
      assignedBatches: p.assignedBatches,
      isClassTeacher: p.isClassTeacher,
      classTeacherFor: p.classTeacherFor || '',
      maxWeeklyPeriods: String(p.maxWeeklyPeriods),
      workingHoursStart: p.workingHoursStart,
      workingHoursEnd: p.workingHoursEnd,
      canInvigilateExams: p.canInvigilateExams,
      canVerifyMarks: p.canVerifyMarks,

      hostelRoleCategory: p.hostelRoleCategory || 'HOSTEL_WARDEN',
      hostelBuildingId: p.hostelBuildingId || buildings[0]?.id || 'hb-1',
      hostelBuildingName: p.hostelBuildingName || '',
      dutyShift: p.dutyShift,
      weeklyOff: p.weeklyOff,
      isEscalationContact: p.isEscalationContact,

      employmentType: p.employmentType as any,
      dateOfJoining: p.dateOfJoining,
      panNumber: p.panNumber || '',
      aadhaarLast4: p.aadhaarLast4 || '',
      epfUan: p.epfUan || '',
      bankName: p.bankName || '',
      bankAccountMasked: p.bankAccountMasked || '',
      ifscCode: p.ifscCode || '',
      basicPay: String(p.basicPay),
      hra: String(p.hra),
      da: String(p.da),
      teachingAllowance: String(p.teachingAllowance),
      hostelDutyAllowance: String(p.hostelDutyAllowance),
      nightDutyAllowance: String(p.nightDutyAllowance),
      transportAllowance: String(p.transportAllowance),
      otherEarnings: String(p.otherEarnings),
      epfEmployeePct: String(p.epfEmployeePct),
      esiEmployeePct: String(p.esiEmployeePct),
      professionalTax: String(p.professionalTax),
      tdsMonthly: String(p.tdsMonthly),

      password: '',
      confirmPassword: '',
      showPassword: false,
      mustChangePassword: p.mustChangePassword,
      sendWelcomeMail: false,
      accountStatus: p.accountStatus,
    });
    setWizardError(null);
    setWizardOpen(true);
  };

  const handleSaveWizard = async (e: React.FormEvent) => {
    e.preventDefault();
    setWizardError(null);
    if (!editingId) {
      if (!form.firstName.trim() || form.firstName.trim().length < 2) {
        setWizardTab('identity');
        const msg = 'First Name is required (at least 2 characters).';
        setWizardError(msg);
        showNotice(false, msg);
        return;
      }
      if (!form.lastName.trim()) {
        setWizardTab('identity');
        const msg = 'Last Name is required.';
        setWizardError(msg);
        showNotice(false, msg);
        return;
      }
      if (!form.workEmail.trim() || !form.workEmail.includes('@')) {
        setWizardTab('identity');
        const msg = 'Valid Work Login Email is required.';
        setWizardError(msg);
        showNotice(false, msg);
        return;
      }
      if (!form.phone.trim() || form.phone.trim().length < 7) {
        setWizardTab('identity');
        const msg = 'Valid Mobile Phone (at least 7 characters) is required.';
        setWizardError(msg);
        showNotice(false, msg);
        return;
      }
      if (!pwdEval.valid) {
        setWizardTab('credentials');
        const msg = 'Password must be >= 8 characters with uppercase, lowercase, and numeric digit (see Section 4).';
        setWizardError(msg);
        showNotice(false, msg);
        return;
      }
      if (form.confirmPassword !== form.password) {
        setWizardTab('credentials');
        const msg = 'Password and Confirm Password do not match.';
        setWizardError(msg);
        showNotice(false, msg);
        return;
      }
      const selectedRoleDef = availableIndustryRoles.find((r) => r.id === form.previewRoleId);
      const selectedBuilding = buildings.find((b) => b.id === form.hostelBuildingId);

      const res = await createStaffOrFacultyAsync(
        {
          employeeCode: form.employeeCode.trim() || undefined,
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          workEmail: form.workEmail.trim().toLowerCase(),
          personalEmail: form.personalEmail.trim() || undefined,
          phone: form.phone.trim(),
          alternatePhone: form.alternatePhone.trim() || undefined,
          emergencyContactName: form.emergencyContactName.trim() || undefined,
          emergencyContactPhone: form.emergencyContactPhone.trim() || undefined,
          dateOfBirth: form.dateOfBirth || undefined,
          gender: form.gender,
          bloodGroup: form.bloodGroup || undefined,
          address: form.address || undefined,
          password: form.password,
          mustChangePassword: form.mustChangePassword,
          sendWelcomeMail: form.sendWelcomeMail,
          accountStatus: form.accountStatus,
          staffCategory: form.staffCategory,
          baseRole:
            form.baseRole === UserRole.TENANT_OWNER ||
            form.baseRole === UserRole.TENANT_ADMIN ||
            form.baseRole === UserRole.MANAGER
              ? form.baseRole
              : UserRole.EMPLOYEE,
          previewRoleId: form.previewRoleId,
          designation: form.designation.trim(),
          department: form.department.trim(),
          branchId: form.branchId,
          branchName: form.branchName,
          reportingManager: form.reportingManager || undefined,
          allowedModules: selectedRoleDef?.allowedRoutes || ['/dashboard'],
          qualification: form.qualification || undefined,
          specialization: form.specialization || undefined,
          experienceYears: Number(form.experienceYears) || 0,
          subjectsTaught: form.subjectsTaught,
          assignedStreams: form.assignedStreams,
          assignedBatches: form.assignedBatches,
          isClassTeacher: form.isClassTeacher,
          classTeacherFor: form.isClassTeacher ? form.classTeacherFor : undefined,
          maxWeeklyPeriods: Number(form.maxWeeklyPeriods) || 24,
          workingHoursStart: form.workingHoursStart,
          workingHoursEnd: form.workingHoursEnd,
          canInvigilateExams: form.canInvigilateExams,
          canVerifyMarks: form.canVerifyMarks,
          hostelRoleCategory:
            form.staffCategory === 'HOSTEL_WARDEN' ||
            form.staffCategory === 'SECURITY_GATE' ||
            form.staffCategory === 'SUPPORT_OPS' ||
            form.staffCategory === 'MEDICAL_COUNSELLOR'
              ? form.hostelRoleCategory
              : undefined,
          hostelBuildingId: form.hostelBuildingId,
          hostelBuildingName: selectedBuilding?.name || form.hostelBuildingName,
          dutyShift: form.dutyShift,
          weeklyOff: form.weeklyOff,
          isEscalationContact: form.isEscalationContact,
          employmentType: form.employmentType,
          dateOfJoining: form.dateOfJoining,
          panNumber: form.panNumber || undefined,
          aadhaarLast4: form.aadhaarLast4 || undefined,
          epfUan: form.epfUan || undefined,
          bankName: form.bankName || undefined,
          bankAccountMasked: form.bankAccountMasked || undefined,
          ifscCode: form.ifscCode || undefined,
          basicPay: Number(form.basicPay) || 0,
          hra: Number(form.hra) || 0,
          da: Number(form.da) || 0,
          teachingAllowance: Number(form.teachingAllowance) || 0,
          hostelDutyAllowance: Number(form.hostelDutyAllowance) || 0,
          nightDutyAllowance: Number(form.nightDutyAllowance) || 0,
          transportAllowance: Number(form.transportAllowance) || 0,
          otherEarnings: Number(form.otherEarnings) || 0,
          epfEmployeePct: Number(form.epfEmployeePct) || 0,
          esiEmployeePct: Number(form.esiEmployeePct) || 0,
          professionalTax: Number(form.professionalTax) || 0,
          tdsMonthly: Number(form.tdsMonthly) || 0,
        },
        {
          tenantId,
          tenantName,
          workspaceDomain,
          actorName,
          actorEmail,
          baseRole: activeMembership?.role || UserRole.TENANT_OWNER,
          previewRoleId,
          portalPath: selectedRoleDef?.href || '/dashboard',
        }
      );

      if (!res.ok || !res.profile) {
        const msg = res.error || 'Failed to provision staff account.';
        setWizardError(msg);
        showNotice(false, msg);
        return;
      }

      setWizardOpen(false);
      setIssuedReceipt({
        profile: res.profile,
        plainPassword: res.plainPassword || form.password,
        mailDispatch: res.mailDispatch,
      });
      showNotice(
        true,
        `Provisioned ${res.profile.fullName} (${res.profile.employeeCode}) & ${
          res.mailDispatch ? `dispatched login mail to ${res.profile.workEmail}` : 'saved credentials'
        }.`
      );
    } else {
      const selectedRoleDef = availableIndustryRoles.find((r) => r.id === form.previewRoleId);
      const selectedBuilding = buildings.find((b) => b.id === form.hostelBuildingId);
      const res = updateStaffProfile(
        editingId,
        {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          personalEmail: form.personalEmail.trim() || undefined,
          phone: form.phone.trim(),
          alternatePhone: form.alternatePhone.trim() || undefined,
          emergencyContactName: form.emergencyContactName.trim() || undefined,
          emergencyContactPhone: form.emergencyContactPhone.trim() || undefined,
          gender: form.gender,
          bloodGroup: form.bloodGroup || undefined,
          address: form.address || undefined,
          staffCategory: form.staffCategory,
          baseRole:
            form.baseRole === UserRole.TENANT_OWNER ||
            form.baseRole === UserRole.TENANT_ADMIN ||
            form.baseRole === UserRole.MANAGER
              ? form.baseRole
              : UserRole.EMPLOYEE,
          previewRoleId: form.previewRoleId,
          designation: form.designation.trim(),
          department: form.department.trim(),
          reportingManager: form.reportingManager || undefined,
          allowedModules: selectedRoleDef?.allowedRoutes || ['/dashboard'],
          qualification: form.qualification || undefined,
          specialization: form.specialization || undefined,
          experienceYears: Number(form.experienceYears) || 0,
          subjectsTaught: form.subjectsTaught,
          assignedStreams: form.assignedStreams,
          assignedBatches: form.assignedBatches,
          isClassTeacher: form.isClassTeacher,
          classTeacherFor: form.isClassTeacher ? form.classTeacherFor : undefined,
          maxWeeklyPeriods: Number(form.maxWeeklyPeriods) || 24,
          workingHoursStart: form.workingHoursStart,
          workingHoursEnd: form.workingHoursEnd,
          canInvigilateExams: form.canInvigilateExams,
          canVerifyMarks: form.canVerifyMarks,
          hostelBuildingId: form.hostelBuildingId,
          hostelBuildingName: selectedBuilding?.name || form.hostelBuildingName,
          dutyShift: form.dutyShift,
          weeklyOff: form.weeklyOff,
          isEscalationContact: form.isEscalationContact,
          employmentType: form.employmentType,
          panNumber: form.panNumber || undefined,
          bankName: form.bankName || undefined,
          bankAccountMasked: form.bankAccountMasked || undefined,
          ifscCode: form.ifscCode || undefined,
          basicPay: Number(form.basicPay) || 0,
          hra: Number(form.hra) || 0,
          da: Number(form.da) || 0,
          teachingAllowance: Number(form.teachingAllowance) || 0,
          hostelDutyAllowance: Number(form.hostelDutyAllowance) || 0,
          nightDutyAllowance: Number(form.nightDutyAllowance) || 0,
          transportAllowance: Number(form.transportAllowance) || 0,
          epfEmployeePct: Number(form.epfEmployeePct) || 0,
          esiEmployeePct: Number(form.esiEmployeePct) || 0,
          professionalTax: Number(form.professionalTax) || 0,
          tdsMonthly: Number(form.tdsMonthly) || 0,
          accountStatus: form.accountStatus,
        },
        {
          actorName,
          baseRole: activeMembership?.role || UserRole.TENANT_OWNER,
          previewRoleId,
        }
      );

      if (!res.ok) {
        const msg = res.error || 'Update failed.';
        setWizardError(msg);
        showNotice(false, msg);
        return;
      }
      setWizardOpen(false);
      showNotice(true, `Updated HR, role & compensation details for ${res.profile?.fullName}.`);
    }
  };

  const handleOpenResetModal = (p: IStaffFacultyProfile) => {
    if (!isAdminOrOwner) {
      showNotice(false, 'Only Admin or Owner can reset passwords.');
      return;
    }
    setResetTarget(p);
    setResetPwd(generateStrongStaffPassword(p.firstName));
    setResetShowPwd(true);
    setResetMustChange(true);
    setResetSendMail(true);
    setResetReason('Admin / Owner password reset');
  };

  const handleSubmitResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    if (!resetPwdEval.valid) {
      showNotice(false, 'New password must be >= 8 characters with uppercase, lowercase, and numeric digit.');
      return;
    }
    const res = resetStaffPassword(
      resetTarget.id,
      {
        newPassword: resetPwd,
        mustChangePassword: resetMustChange,
        sendMail: resetSendMail,
        reason: resetReason,
      },
      {
        tenantName,
        workspaceDomain,
        actorName,
        baseRole: activeMembership?.role || UserRole.TENANT_OWNER,
        previewRoleId,
      }
    );
    if (!res.ok) {
      showNotice(false, res.error || 'Password reset failed.');
      return;
    }
    const updatedProf = { ...resetTarget, mustChangePassword: resetMustChange };
    setResetTarget(null);
    setIssuedReceipt({
      profile: updatedProf,
      plainPassword: res.plainPassword || resetPwd,
      mailDispatch: res.mailDispatch,
      isReset: true,
    });
    showNotice(true, `Password reset for ${resetTarget.workEmail}${res.mailDispatch ? ' & email sent' : ''}.`);
  };

  const handleExportCsv = () => {
    const header = [
      'Employee Code',
      'Full Name',
      'Work Email',
      'Phone',
      'Category',
      'Portal Role',
      'Designation',
      'Department',
      'Status',
      'Basic Pay',
      'Net Pay Estimate',
      'Date of Joining',
    ];
    const rows = filteredProfiles.map((p) => [
      p.employeeCode,
      `"${p.fullName}"`,
      p.workEmail,
      `"${p.phone}"`,
      p.staffCategory,
      p.previewRoleId,
      `"${p.designation}"`,
      `"${p.department}"`,
      p.accountStatus,
      String(p.basicPay),
      String(deriveNetSalaryEstimate(p).netPay),
      p.dateOfJoining,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `staff-faculty-directory-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showNotice(true, `Exported ${filteredProfiles.length} staff & faculty records cleanly.`);
  };

  const unlockAdminPreview = () => {
    const adminRole =
      availableIndustryRoles.find((r) => r.id.endsWith('_ADMIN')) ||
      availableIndustryRoles.find((r) => r.id.endsWith('_OWNER')) ||
      availableIndustryRoles[0];
    if (adminRole) {
      setUserRole(adminRole.baseRole, adminRole.label, adminRole.id);
      showNotice(true, `Switched preview to ${adminRole.label} — full Staff Provisioning enabled.`);
    }
  };

  const title =
    pageTitle ||
    (defaultCategory === 'TEACHING_FACULTY'
      ? 'Faculty & Lecturers HR Directory'
      : 'All Staff & Faculty Provisioning Center');
  const subtitle =
    pageSubtitle ||
    `Admin / Owner controlled onboarding for ${tenantName} • Full HR, Timetable, Hostel & Payroll sync + Email/Password login`;

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="bg-surface-card border border-line rounded-3xl p-5 sm:p-6 shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-teal-700 text-white flex items-center justify-center shrink-0 shadow-md">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-ink-primary">{title}</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-50 text-teal-800 border border-teal-200">
                {scopedProfiles.length} Total Provisioned
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                  isAdminOrOwner
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                {isAdminOrOwner ? 'Owner / Admin Write Access' : 'Read-Only View'}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-ink-secondary mt-1">{subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-line bg-surface-subtle hover:bg-white text-xs font-semibold text-ink-primary transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-xs font-semibold text-indigo-800 transition"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Test Login Screen</span>
          </Link>
          <button
            type="button"
            onClick={openCreateModal}
            disabled={!isAdminOrOwner}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold shadow-sm transition ${
              isAdminOrOwner
                ? 'bg-teal-700 hover:bg-teal-800 text-white'
                : 'bg-slate-200 text-slate-500 cursor-not-allowed'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>Create Staff / Faculty + Credentials</span>
          </button>
        </div>
      </div>

      {/* RBAC Enforcement Alert when Non-Admin previews page */}
      {!isAdminOrOwner && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-900">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong>RBAC Guard Enforced:</strong> Account creation, password assignment/resets, email credential
              dispatches, and payroll edits are strictly reserved for <strong>Tenant Owner</strong> or{' '}
              <strong>Principal / Admin</strong>.
            </div>
          </div>
          <button
            type="button"
            onClick={unlockAdminPreview}
            className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shrink-0"
          >
            Switch to Principal / Admin
          </button>
        </div>
      )}

      {toast && (
        <div
          className={`px-4 py-3 rounded-2xl border text-xs font-semibold flex items-center justify-between ${
            toast.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <span>{toast.msg}</span>
          <button type="button" onClick={() => setToast(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Total Staff & Faculty', val: String(stats.total), sub: `${stats.active} active accounts`, tone: 'text-teal-700', bg: 'bg-teal-50', icon: Users },
          { label: 'Teaching Faculty', val: String(stats.faculty), sub: 'Synced to Timetable & Exams', tone: 'text-indigo-700', bg: 'bg-indigo-50', icon: GraduationCap },
          { label: 'Hostel & Gate Ops', val: String(scopedProfiles.filter((p) => p.hostelStaffRefId).length), sub: 'Synced to Warden Roster', tone: 'text-blue-700', bg: 'bg-blue-50', icon: Building2 },
          { label: 'Credential Mails Sent', val: String(stats.mailsSent), sub: 'Onboarding & Password Resets', tone: 'text-emerald-700', bg: 'bg-emerald-50', icon: Mail },
          { label: 'Monthly Net Payroll', val: fmt(stats.monthlyPayroll), sub: 'Synced to Bursar Payroll', tone: 'text-slate-800', bg: 'bg-slate-100', icon: Wallet },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="bg-surface-card border border-line rounded-2xl p-4 shadow-card">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-ink-muted uppercase tracking-wide">{k.label}</span>
                <div className={`w-7 h-7 rounded-lg ${k.bg} ${k.tone} flex items-center justify-center`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className={`text-lg sm:text-xl font-black mt-1.5 ${k.tone}`}>{k.val}</div>
              <div className="text-[11px] text-ink-muted mt-0.5 truncate">{k.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-surface-card border border-line p-1 rounded-2xl gap-1">
          {[
            { id: 'directory', label: `Staff & Faculty Directory (${scopedProfiles.length})` },
            { id: 'mails', label: `Credential Mail Outbox (${scopedMails.length})` },
            { id: 'audit', label: `Security & HR Audit (${auditLogs.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setMainTab(t.id as MainTab)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                mainTab === t.id ? 'bg-slate-900 text-white shadow-xs' : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="text-[11px] text-ink-muted bg-surface-card border border-line px-3 py-1.5 rounded-xl">
          Seeded Staff Demo Password: <code className="font-mono font-bold text-ink-primary">Campus@2026</code>
        </div>
      </div>

      {/* TAB 1: DIRECTORY */}
      {mainTab === 'directory' && (
        <div className="space-y-4">
          {/* Search & Filters */}
          <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-5 relative">
                <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-2.5" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, code, email, department, subject, hostel..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs focus:bg-white focus:outline-none focus:border-teal-600"
                />
              </div>
              <div className="md:col-span-3">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs font-semibold"
                >
                  <option value="ALL">All Categories</option>
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <select
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs font-semibold"
                >
                  <option value="ALL">All Departments</option>
                  {departments.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs font-semibold"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="ACTIVE">Active</option>
                  <option value="ON_LEAVE">On Leave</option>
                  <option value="SUSPENDED">Suspended</option>
                  <option value="LOCKED">Locked</option>
                </select>
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="bg-surface-card border border-line rounded-2xl shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-surface-subtle border-b border-line text-[11px] uppercase tracking-wider text-ink-muted font-bold">
                    <th className="py-3 px-4">Staff / Faculty</th>
                    <th className="py-3 px-4">Login Email & Auth</th>
                    <th className="py-3 px-4">Role & Assignment</th>
                    <th className="py-3 px-4">Sync & Net Pay</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Admin Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredProfiles.map((p) => {
                    const netEst = deriveNetSalaryEstimate(p);
                    return (
                      <tr key={p.id} className="hover:bg-surface-subtle/50 transition">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-teal-700 text-white font-bold flex items-center justify-center text-xs shrink-0">
                              {p.firstName[0]}
                              {p.lastName[0] || ''}
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-ink-primary truncate">{p.fullName}</div>
                              <div className="text-[11px] font-mono text-ink-muted">
                                {p.employeeCode} • {p.phone}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-teal-800">{p.workEmail}</div>
                          <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-ink-muted">
                            {p.welcomeMailSent ? (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">
                                Mail Sent ✓
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">No Mail</span>
                            )}
                            {p.mustChangePassword && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 font-semibold">
                                Reset Req
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-bold text-ink-primary">{p.designation}</div>
                          <div className="text-[11px] text-ink-secondary">{p.department}</div>
                          <div className="flex flex-wrap gap-1 mt-1">
                            <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-mono font-bold">
                              {p.previewRoleId}
                            </span>
                            {p.subjectsTaught.slice(0, 2).map((sub) => (
                              <span key={sub} className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px]">
                                {sub}
                              </span>
                            ))}
                            {p.hostelBuildingName && (
                              <span className="px-1.5 py-0.5 rounded bg-teal-50 text-teal-800 text-[10px]">
                                {p.hostelBuildingName} ({p.dutyShift})
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-mono font-bold text-ink-primary">
                            {p.basicPay > 0 ? `${fmt(netEst.netPay)} /mo` : 'Unpaid / Visiting'}
                          </div>
                          <div className="flex flex-wrap gap-1 mt-1 text-[10px]">
                            {p.teacherRefId && (
                              <span className="px-1.5 py-0.5 rounded bg-violet-50 text-violet-700 font-semibold">
                                Timetable ✓
                              </span>
                            )}
                            {p.hostelStaffRefId && (
                              <span className="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 font-semibold">
                                Hostel ✓
                              </span>
                            )}
                            {p.basicPay > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">
                                Payroll ✓
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              p.accountStatus === 'ACTIVE'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : p.accountStatus === 'ON_LEAVE'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            {p.accountStatus}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              title="View Full Profile"
                              onClick={() => setInspectProfile(p)}
                              className="p-1.5 rounded-lg border border-line hover:bg-surface-subtle text-ink-secondary"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Edit Details"
                              disabled={!isAdminOrOwner}
                              onClick={() => openEditModal(p)}
                              className="p-1.5 rounded-lg border border-line hover:bg-surface-subtle text-ink-secondary disabled:opacity-40"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Reset Password & Send Mail"
                              disabled={!isAdminOrOwner}
                              onClick={() => handleOpenResetModal(p)}
                              className="p-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 disabled:opacity-40"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              title={p.accountStatus === 'ACTIVE' ? 'Lock / Suspend Account' : 'Activate Account'}
                              disabled={!isAdminOrOwner}
                              onClick={() => {
                                const next: StaffAccountStatus = p.accountStatus === 'ACTIVE' ? 'LOCKED' : 'ACTIVE';
                                const r = updateAccountStatus(p.id, next, {
                                  actorName,
                                  baseRole: activeMembership?.role || UserRole.TENANT_OWNER,
                                  previewRoleId,
                                });
                                showNotice(r.ok, r.ok ? `${p.fullName} marked ${next}.` : r.error || '');
                              }}
                              className="p-1.5 rounded-lg border border-line hover:bg-surface-subtle text-ink-secondary disabled:opacity-40"
                            >
                              {p.accountStatus === 'ACTIVE' ? (
                                <Lock className="w-3.5 h-3.5 text-amber-700" />
                              ) : (
                                <Unlock className="w-3.5 h-3.5 text-emerald-700" />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredProfiles.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-ink-muted">
                        No staff or faculty matched the current filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CREDENTIAL MAIL OUTBOX */}
      {mainTab === 'mails' && (
        <div className="bg-surface-card border border-line rounded-2xl shadow-card overflow-hidden">
          <div className="p-4 border-b border-line flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-ink-primary">Dispatched Onboarding & Password Reset Mails</h3>
              <p className="text-xs text-ink-muted">
                Automatic email log sent when Admin/Owner provisions credentials or resets passwords.
              </p>
            </div>
          </div>
          <div className="divide-y divide-line">
            {scopedMails.map((m) => (
              <div key={m.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[10px]">
                      {m.status}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono font-bold text-[10px]">
                      {m.mailType}
                    </span>
                    <span className="text-xs font-bold text-ink-primary">{m.recipientName}</span>
                    <span className="text-xs font-mono text-teal-800">&lt;{m.recipientEmail}&gt;</span>
                  </div>
                  <div className="text-xs font-semibold text-ink-secondary truncate">{m.subject}</div>
                  <div className="text-[11px] text-ink-muted">
                    Sent by {m.sentBy} • {new Date(m.sentAt).toLocaleString()}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectMail(m)}
                  className="px-3 py-1.5 rounded-xl border border-line bg-surface-subtle hover:bg-white text-xs font-semibold text-ink-primary shrink-0"
                >
                  Inspect Email
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: AUDIT LOG */}
      {mainTab === 'audit' && (
        <div className="bg-surface-card border border-line rounded-2xl shadow-card overflow-hidden">
          <div className="p-4 border-b border-line">
            <h3 className="text-sm font-bold text-ink-primary">HR Provisioning, Credential & Login Audit Trail</h3>
          </div>
          <div className="divide-y divide-line">
            {auditLogs.map((a) => (
              <div key={a.id} className="p-3.5 px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-mono font-bold text-[10px] mr-2">
                    {a.action}
                  </span>
                  <span className="font-semibold text-ink-primary">{a.details}</span>
                </div>
                <div className="text-[11px] text-ink-muted font-mono shrink-0">
                  {a.actor} • {a.timestamp}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          CREATE / EDIT STAFF & FACULTY WIZARD MODAL
         ══════════════════════════════════════════════════════════════════════ */}
      {wizardOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl border border-line shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-line flex items-center justify-between bg-slate-50">
              <div>
                <h2 className="text-lg font-bold text-ink-primary">
                  {editingId ? `Edit Profile — ${form.firstName} ${form.lastName}` : 'Provision New Staff / Faculty Account'}
                </h2>
                <p className="text-xs text-ink-muted">
                  Admin/Owner Onboarding • Full HR, Portal RBAC, Timetable/Hostel Sync, Salary & Email/Password
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWizardOpen(false)}
                className="p-2 rounded-xl hover:bg-slate-200 text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Section Tabs */}
            <div className="px-6 pt-3 pb-2 border-b border-line flex flex-wrap gap-2 bg-white">
              {[
                { id: 'identity', label: '1. Identity & Portal Role' },
                { id: 'academic', label: '2. Academic / Hostel Ops' },
                { id: 'payroll', label: '3. Salary & Statutory HR' },
                ...(!editingId ? [{ id: 'credentials', label: '4. Password & Welcome Mail' }] : []),
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setWizardTab(st.id as WizardTab)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                    wizardTab === st.id
                      ? 'bg-teal-700 text-white'
                      : 'bg-surface-subtle text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <form noValidate onSubmit={handleSaveWizard} className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
              {wizardError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center justify-between gap-2">
                  <span>{wizardError}</span>
                  <button
                    type="button"
                    onClick={() => setWizardError(null)}
                    className="text-rose-600 hover:text-rose-900"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
              {/* TAB 1: IDENTITY & ROLE */}
              {wizardTab === 'identity' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-ink-secondary mb-1">Staff Category *</label>
                      <select
                        value={form.staffCategory}
                        onChange={(e) => {
                          const cat = e.target.value as StaffCategoryGroup;
                          const matchedRole =
                            cat === 'TEACHING_FACULTY'
                              ? availableIndustryRoles.find((r) => r.id.endsWith('_TEACHER'))
                              : cat === 'FINANCE_ACCOUNTS'
                              ? availableIndustryRoles.find((r) => r.id.endsWith('_ACCOUNTANT'))
                              : cat === 'HOSTEL_WARDEN'
                              ? availableIndustryRoles.find((r) => r.id === 'RC_WARDEN')
                              : cat === 'SECURITY_GATE'
                              ? availableIndustryRoles.find((r) => r.id === 'RC_WATCHMAN')
                              : cat === 'ACADEMIC_ADMIN'
                              ? availableIndustryRoles.find((r) => r.id.endsWith('_ACAD_COORD') || r.id.endsWith('_ADMIN'))
                              : availableIndustryRoles.find((r) => r.baseRole === UserRole.EMPLOYEE);
                          setForm((f) => ({
                            ...f,
                            staffCategory: cat,
                            previewRoleId: matchedRole?.id || f.previewRoleId,
                            baseRole: matchedRole?.baseRole || f.baseRole,
                          }));
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-semibold"
                      >
                        {CATEGORY_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-ink-secondary mb-1">Assigned Portal & Access *</label>
                      <select
                        value={form.previewRoleId}
                        onChange={(e) => {
                          const r = availableIndustryRoles.find((x) => x.id === e.target.value);
                          setForm((f) => ({
                            ...f,
                            previewRoleId: e.target.value,
                            baseRole: r?.baseRole || f.baseRole,
                          }));
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-semibold"
                      >
                        {availableIndustryRoles.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.label} ({r.baseRole})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-ink-secondary mb-1">Employee Code (Auto if blank)</label>
                      <input
                        value={form.employeeCode}
                        onChange={(e) => setForm({ ...form, employeeCode: e.target.value })}
                        disabled={Boolean(editingId)}
                        placeholder="e.g. FAC-NAL-008"
                        className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-ink-secondary mb-1">First Name *</label>
                      <input
                        required
                        value={form.firstName}
                        onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                        placeholder="e.g. Dr. Vikram"
                        className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-ink-secondary mb-1">Last Name *</label>
                      <input
                        required
                        value={form.lastName}
                        onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                        placeholder="e.g. Patel"
                        className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-ink-secondary mb-1">Designation *</label>
                      <input
                        required
                        value={form.designation}
                        onChange={(e) => setForm({ ...form, designation: e.target.value })}
                        placeholder="e.g. Associate Professor / Warden"
                        className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-ink-secondary mb-1">Work Login Email *</label>
                      <input
                        type="email"
                        required
                        disabled={Boolean(editingId)}
                        value={form.workEmail}
                        onChange={(e) => setForm({ ...form, workEmail: e.target.value })}
                        placeholder="name@nalanda.edu"
                        className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-ink-secondary mb-1">Personal Email</label>
                      <input
                        type="email"
                        value={form.personalEmail}
                        onChange={(e) => setForm({ ...form, personalEmail: e.target.value })}
                        placeholder="personal@gmail.com"
                        className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-ink-secondary mb-1">Mobile Phone *</label>
                      <input
                        required
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="+91 98XXXXXXXX"
                        className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block font-bold text-ink-secondary mb-1">Department *</label>
                      <input
                        required
                        value={form.department}
                        onChange={(e) => setForm({ ...form, department: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-ink-secondary mb-1">Employment Type</label>
                      <select
                        value={form.employmentType}
                        onChange={(e) => setForm({ ...form, employmentType: e.target.value as any })}
                        className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
                      >
                        <option value="FULL_TIME">Full-Time Permanent</option>
                        <option value="PART_TIME">Part-Time</option>
                        <option value="VISITING">Visiting Lecturer</option>
                        <option value="CONTRACT">Contractual</option>
                        <option value="PROBATION">Probation</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-ink-secondary mb-1">Date of Joining *</label>
                      <input
                        type="date"
                        required
                        value={form.dateOfJoining}
                        onChange={(e) => setForm({ ...form, dateOfJoining: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-ink-secondary mb-1">Gender / Blood Group</label>
                      <div className="flex gap-2">
                        <select
                          value={form.gender}
                          onChange={(e) => setForm({ ...form, gender: e.target.value as any })}
                          className="w-full px-2 py-2 rounded-xl border border-line bg-surface-subtle"
                        >
                          <option value="MALE">Male</option>
                          <option value="FEMALE">Female</option>
                          <option value="OTHER">Other</option>
                        </select>
                        <input
                          value={form.bloodGroup}
                          onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                          placeholder="O+"
                          className="w-16 px-2 py-2 rounded-xl border border-line bg-surface-subtle text-center"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-ink-secondary mb-1">Emergency Contact Name</label>
                      <input
                        value={form.emergencyContactName}
                        onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })}
                        placeholder="Spouse / Guardian Name"
                        className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-ink-secondary mb-1">Emergency Contact Phone</label>
                      <input
                        value={form.emergencyContactPhone}
                        onChange={(e) => setForm({ ...form, emergencyContactPhone: e.target.value })}
                        placeholder="+91 98XXXXXXXX"
                        className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-ink-secondary mb-1">Reporting Manager</label>
                      <input
                        value={form.reportingManager}
                        onChange={(e) => setForm({ ...form, reportingManager: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-ink-secondary mb-1">Residential / Quarters Address</label>
                    <input
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                      placeholder="Full residential address or staff quarters wing"
                      className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: ACADEMIC & CAMPUS */}
              {wizardTab === 'academic' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-200 space-y-3">
                    <h4 className="font-bold text-indigo-900">Academic & Faculty Allocation (Auto-Syncs to Timetable & Exams)</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-bold text-ink-secondary mb-1">Qualification</label>
                        <input
                          value={form.qualification}
                          onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                          placeholder="Ph.D., M.Sc., B.Ed."
                          className="w-full px-3 py-2 rounded-xl border border-line bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-ink-secondary mb-1">Specialization</label>
                        <input
                          value={form.specialization}
                          onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                          placeholder="e.g. Organic Chemistry & Spectroscopy"
                          className="w-full px-3 py-2 rounded-xl border border-line bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-ink-secondary mb-1">Experience (Years) & Max Periods/Wk</label>
                        <div className="flex gap-2">
                          <input
                            type="number"
                            value={form.experienceYears}
                            onChange={(e) => setForm({ ...form, experienceYears: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-line bg-white"
                          />
                          <input
                            type="number"
                            value={form.maxWeeklyPeriods}
                            onChange={(e) => setForm({ ...form, maxWeeklyPeriods: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-line bg-white"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-ink-secondary mb-1.5">Subjects Taught</label>
                      <div className="flex flex-wrap gap-1.5">
                        {SUBJECT_PRESETS.map((sub) => {
                          const active = form.subjectsTaught.includes(sub);
                          return (
                            <button
                              key={sub}
                              type="button"
                              onClick={() =>
                                setForm((f) => ({
                                  ...f,
                                  subjectsTaught: active
                                    ? f.subjectsTaught.filter((s) => s !== sub)
                                    : [...f.subjectsTaught, sub],
                                }))
                              }
                              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition ${
                                active ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-ink-secondary border-line'
                              }`}
                            >
                              {sub}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-4 pt-1">
                      <label className="inline-flex items-center gap-2 font-semibold">
                        <input
                          type="checkbox"
                          checked={form.isClassTeacher}
                          onChange={(e) => setForm({ ...form, isClassTeacher: e.target.checked })}
                        />
                        <span>Class Teacher / Batch Mentor</span>
                      </label>
                      <label className="inline-flex items-center gap-2 font-semibold">
                        <input
                          type="checkbox"
                          checked={form.canInvigilateExams}
                          onChange={(e) => setForm({ ...form, canInvigilateExams: e.target.checked })}
                        />
                        <span>Eligible for Exam Invigilation</span>
                      </label>
                      <label className="inline-flex items-center gap-2 font-semibold">
                        <input
                          type="checkbox"
                          checked={form.canVerifyMarks}
                          onChange={(e) => setForm({ ...form, canVerifyMarks: e.target.checked })}
                        />
                        <span>Authorized to Verify Exam Marks</span>
                      </label>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-teal-50/50 border border-teal-200 space-y-3">
                    <h4 className="font-bold text-teal-900">Campus, Hostel & Shift Assignment (Auto-Syncs to Warden Roster)</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block font-bold text-ink-secondary mb-1">Hostel / Ops Role</label>
                        <select
                          value={form.hostelRoleCategory}
                          onChange={(e) => setForm({ ...form, hostelRoleCategory: e.target.value as HostelRoleCategory })}
                          className="w-full px-3 py-2 rounded-xl border border-line bg-white"
                        >
                          <option value="CHIEF_WARDEN">Chief Warden</option>
                          <option value="HOSTEL_WARDEN">Hostel Warden</option>
                          <option value="ASSISTANT_WARDEN">Assistant Warden</option>
                          <option value="HOSTEL_SUPERVISOR">Hostel Supervisor</option>
                          <option value="SECURITY_GUARD">Gate Security Guard</option>
                          <option value="MEDICAL_FIRST_AID">Medical / First Aid</option>
                          <option value="MAINTENANCE_TECHNICIAN">Maintenance Tech</option>
                          <option value="CLEANING_STAFF">Housekeeping</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold text-ink-secondary mb-1">Assigned Hostel / Block</label>
                        <select
                          value={form.hostelBuildingId}
                          onChange={(e) => setForm({ ...form, hostelBuildingId: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-line bg-white"
                        >
                          {buildings.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold text-ink-secondary mb-1">Duty Shift</label>
                        <select
                          value={form.dutyShift}
                          onChange={(e) => setForm({ ...form, dutyShift: e.target.value as any })}
                          className="w-full px-3 py-2 rounded-xl border border-line bg-white"
                        >
                          <option value="MORNING">Morning Shift</option>
                          <option value="EVENING">Evening Shift</option>
                          <option value="NIGHT">Night Curfew Shift</option>
                          <option value="GENERAL">General Day Hours</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold text-ink-secondary mb-1">Weekly Off</label>
                        <input
                          value={form.weeklyOff}
                          onChange={(e) => setForm({ ...form, weeklyOff: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-line bg-white"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: PAYROLL & STATUTORY */}
              {wizardTab === 'payroll' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-slate-900 text-white grid grid-cols-3 gap-4 text-center">
                    <div>
                      <div className="text-[11px] text-slate-300">Monthly Gross Earnings</div>
                      <div className="text-lg font-black text-emerald-300">{fmt(liveSalaryPreview.grossEarnings)}</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-300">Statutory Deductions</div>
                      <div className="text-lg font-black text-amber-300">-{fmt(liveSalaryPreview.totalDeductions)}</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-300">Net Take-Home (Synced to Payroll)</div>
                      <div className="text-lg font-black text-white">{fmt(liveSalaryPreview.netPay)}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block font-bold text-ink-secondary mb-1">Basic Pay ({currency})</label>
                      <input type="number" min={0} value={form.basicPay} onChange={(e) => setForm({ ...form, basicPay: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
                    </div>
                    <div>
                      <label className="block font-bold text-ink-secondary mb-1">HRA</label>
                      <input type="number" min={0} value={form.hra} onChange={(e) => setForm({ ...form, hra: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
                    </div>
                    <div>
                      <label className="block font-bold text-ink-secondary mb-1">DA</label>
                      <input type="number" min={0} value={form.da} onChange={(e) => setForm({ ...form, da: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
                    </div>
                    <div>
                      <label className="block font-bold text-ink-secondary mb-1">Teaching Allowance</label>
                      <input type="number" min={0} value={form.teachingAllowance} onChange={(e) => setForm({ ...form, teachingAllowance: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
                    </div>
                    <div>
                      <label className="block font-bold text-ink-secondary mb-1">Hostel Duty Allow.</label>
                      <input type="number" min={0} value={form.hostelDutyAllowance} onChange={(e) => setForm({ ...form, hostelDutyAllowance: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
                    </div>
                    <div>
                      <label className="block font-bold text-ink-secondary mb-1">Night Duty Allow.</label>
                      <input type="number" min={0} value={form.nightDutyAllowance} onChange={(e) => setForm({ ...form, nightDutyAllowance: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
                    </div>
                    <div>
                      <label className="block font-bold text-ink-secondary mb-1">Transport Allow.</label>
                      <input type="number" min={0} value={form.transportAllowance} onChange={(e) => setForm({ ...form, transportAllowance: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
                    </div>
                    <div>
                      <label className="block font-bold text-ink-secondary mb-1">EPF Employee %</label>
                      <input type="number" min={0} max={24} value={form.epfEmployeePct} onChange={(e) => setForm({ ...form, epfEmployeePct: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block font-bold text-ink-secondary mb-1">Prof. Tax / TDS Monthly</label>
                      <div className="flex gap-2">
                        <input type="number" min={0} value={form.professionalTax} onChange={(e) => setForm({ ...form, professionalTax: e.target.value })} className="w-full px-2 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
                        <input type="number" min={0} value={form.tdsMonthly} onChange={(e) => setForm({ ...form, tdsMonthly: e.target.value })} className="w-full px-2 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
                      </div>
                    </div>
                    <div>
                      <label className="block font-bold text-ink-secondary mb-1">Bank Name</label>
                      <input value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
                    </div>
                    <div>
                      <label className="block font-bold text-ink-secondary mb-1">Bank Account (Masked)</label>
                      <input value={form.bankAccountMasked} onChange={(e) => setForm({ ...form, bankAccountMasked: e.target.value })} placeholder="XXXX-4421" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
                    </div>
                    <div>
                      <label className="block font-bold text-ink-secondary mb-1">IFSC / PAN</label>
                      <div className="flex gap-2">
                        <input value={form.ifscCode} onChange={(e) => setForm({ ...form, ifscCode: e.target.value })} placeholder="IFSC" className="w-full px-2 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
                        <input value={form.panNumber} onChange={(e) => setForm({ ...form, panNumber: e.target.value })} placeholder="PAN" className="w-full px-2 py-2 rounded-xl border border-line bg-surface-subtle font-mono" />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: CREDENTIALS & WELCOME MAIL */}
              {wizardTab === 'credentials' && !editingId && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-line space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-ink-primary">Login Email & Initial Password</h4>
                        <p className="text-[11px] text-ink-muted">
                          Staff member can immediately sign in at <code className="font-mono">/login</code> using these credentials.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const gen = generateStrongStaffPassword(form.firstName || 'Staff');
                          setForm((f) => ({ ...f, password: gen, confirmPassword: gen, showPassword: true }));
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px]"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Auto-Generate Strong Password</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-bold text-ink-secondary mb-1">Login Email ID *</label>
                        <input
                          type="email"
                          required
                          value={form.workEmail}
                          onChange={(e) => setForm({ ...form, workEmail: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-line bg-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-ink-secondary mb-1">Initial Password *</label>
                        <div className="relative">
                          <input
                            type={form.showPassword ? 'text' : 'password'}
                            required
                            value={form.password}
                            onChange={(e) => setForm({ ...form, password: e.target.value })}
                            className="w-full pl-3 pr-9 py-2 rounded-xl border border-line bg-white font-mono"
                          />
                          <button
                            type="button"
                            onClick={() => setForm((f) => ({ ...f, showPassword: !f.showPassword }))}
                            className="absolute right-2.5 top-2 text-ink-muted"
                          >
                            {form.showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                      <div>
                        <label className="block font-bold text-ink-secondary mb-1">Confirm Password *</label>
                        <input
                          type={form.showPassword ? 'text' : 'password'}
                          required
                          value={form.confirmPassword}
                          onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-line bg-white font-mono"
                        />
                      </div>
                    </div>

                    {/* Strength indicator */}
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span
                        className={`px-2 py-0.5 rounded font-bold ${
                          pwdEval.label === 'STRONG'
                            ? 'bg-emerald-100 text-emerald-800'
                            : pwdEval.label === 'MEDIUM'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        Strength: {pwdEval.label} ({pwdEval.score}/5)
                      </span>
                      <span className={pwdEval.checks.len8 ? 'text-emerald-700' : 'text-ink-muted'}>✓ 8+ Chars</span>
                      <span className={pwdEval.checks.upper ? 'text-emerald-700' : 'text-ink-muted'}>✓ Uppercase</span>
                      <span className={pwdEval.checks.lower ? 'text-emerald-700' : 'text-ink-muted'}>✓ Lowercase</span>
                      <span className={pwdEval.checks.digit ? 'text-emerald-700' : 'text-ink-muted'}>✓ Number</span>
                    </div>

                    <div className="flex flex-wrap gap-4 pt-2 border-t border-line">
                      <label className="inline-flex items-center gap-2 font-semibold">
                        <input
                          type="checkbox"
                          checked={form.mustChangePassword}
                          onChange={(e) => setForm({ ...form, mustChangePassword: e.target.checked })}
                        />
                        <span>Require password change on first sign-in</span>
                      </label>
                      <label className="inline-flex items-center gap-2 font-semibold text-teal-800">
                        <input
                          type="checkbox"
                          checked={form.sendWelcomeMail}
                          onChange={(e) => setForm({ ...form, sendWelcomeMail: e.target.checked })}
                        />
                        <span>Send Onboarding Credential Mail immediately</span>
                      </label>
                    </div>
                  </div>

                  {form.sendWelcomeMail && (
                    <div className="p-4 rounded-2xl border border-teal-200 bg-teal-50/40 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-teal-900">
                        <Mail className="w-4 h-4" />
                        <span>Automated Onboarding Mail Preview → {form.workEmail || '<recipient-email>'}</span>
                      </div>
                      <pre className="p-3 rounded-xl bg-white border border-line text-[11px] font-mono text-ink-secondary whitespace-pre-wrap">
                        {`Subject: [${tenantName}] Welcome Aboard — Your ERP Account Credentials\n\nDear ${form.firstName || 'Staff'} ${form.lastName || ''},\nPortal URL  : https://${workspaceDomain}/login\nLogin Email : ${form.workEmail || '<workEmail>'}\nPassword    : ${form.showPassword ? form.password : '••••••••••••'}\nAssigned    : ${form.designation} (${form.department}) • Role: ${form.previewRoleId}`}
                      </pre>
                    </div>
                  )}
                </div>
              )}

              {/* Footer Actions */}
              <div className="pt-4 border-t border-line flex items-center justify-between gap-3">
                <div className="flex gap-2">
                  {wizardTab !== 'identity' && (
                    <button
                      type="button"
                      onClick={() => {
                        const order: WizardTab[] = editingId
                          ? ['identity', 'academic', 'payroll']
                          : ['identity', 'academic', 'payroll', 'credentials'];
                        const idx = order.indexOf(wizardTab);
                        if (idx > 0) setWizardTab(order[idx - 1]);
                      }}
                      className="px-4 py-2 rounded-xl border border-line bg-surface-subtle font-bold"
                    >
                      Previous
                    </button>
                  )}
                  {((!editingId && wizardTab !== 'credentials') || (editingId && wizardTab !== 'payroll')) && (
                    <button
                      type="button"
                      onClick={() => {
                        const order: WizardTab[] = editingId
                          ? ['identity', 'academic', 'payroll']
                          : ['identity', 'academic', 'payroll', 'credentials'];
                        const idx = order.indexOf(wizardTab);
                        if (idx < order.length - 1) setWizardTab(order[idx + 1]);
                      }}
                      className="px-4 py-2 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-800 font-bold"
                    >
                      Next Section →
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold shadow-sm flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{editingId ? 'Save Updated Profile' : 'Create Staff'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          ONE-TIME CREDENTIAL RECEIPT & PRINTABLE LETTER MODAL
         ══════════════════════════════════════════════════════════════════════ */}
      {issuedReceipt && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-line shadow-2xl w-full max-w-xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-ink-primary">
                    {issuedReceipt.isReset ? 'Password Reset & Mail Dispatched' : 'Staff Account Created & Credentials Ready'}
                  </h3>
                  <p className="text-xs text-ink-muted">
                    {issuedReceipt.profile.fullName} ({issuedReceipt.profile.employeeCode})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIssuedReceipt(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-line space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-ink-muted">Login Email ID:</span>
                <div className="flex items-center gap-2">
                  <strong className="font-mono text-ink-primary">{issuedReceipt.profile.workEmail}</strong>
                  <button
                    type="button"
                    onClick={() => handleCopy('email', issuedReceipt.profile.workEmail)}
                    className="text-indigo-600 font-semibold"
                  >
                    {copiedId === 'email' ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Initial Password:</span>
                <div className="flex items-center gap-2">
                  <strong className="font-mono text-teal-800">{issuedReceipt.plainPassword}</strong>
                  <button
                    type="button"
                    onClick={() => handleCopy('pwd', issuedReceipt.plainPassword)}
                    className="text-indigo-600 font-semibold"
                  >
                    {copiedId === 'pwd' ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Assigned Portal:</span>
                <strong className="font-mono">{issuedReceipt.profile.previewRoleId}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Onboarding Email:</span>
                <strong className={issuedReceipt.mailDispatch ? 'text-emerald-700' : 'text-amber-700'}>
                  {issuedReceipt.mailDispatch ? `DISPATCHED to ${issuedReceipt.profile.workEmail}` : 'Not sent'}
                </strong>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-2 rounded-xl border border-line bg-surface-subtle text-xs font-semibold flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Slip</span>
              </button>
              <Link
                href="/login"
                className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Verify on /login</span>
              </Link>
              <button
                type="button"
                onClick={() => setIssuedReceipt(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          RESET PASSWORD & SEND MAIL MODAL
         ══════════════════════════════════════════════════════════════════════ */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSubmitResetPassword} className="bg-white rounded-3xl border border-line shadow-2xl w-full max-w-md p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-ink-primary">Reset Staff Password & Send Email</h3>
                <p className="text-ink-muted">{resetTarget.fullName} ({resetTarget.workEmail})</p>
              </div>
              <button type="button" onClick={() => setResetTarget(null)}><X className="w-4 h-4" /></button>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold text-ink-secondary">New Password *</label>
                <button
                  type="button"
                  onClick={() => setResetPwd(generateStrongStaffPassword(resetTarget.firstName))}
                  className="text-indigo-600 font-bold"
                >
                  Generate Strong Password
                </button>
              </div>
              <div className="relative">
                <input
                  type={resetShowPwd ? 'text' : 'password'}
                  required
                  value={resetPwd}
                  onChange={(e) => setResetPwd(e.target.value)}
                  className="w-full pl-3 pr-9 py-2 rounded-xl border border-line bg-surface-subtle font-mono"
                />
                <button type="button" onClick={() => setResetShowPwd((s) => !s)} className="absolute right-2.5 top-2">
                  {resetShowPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <div className="mt-1 text-[11px] text-ink-muted">
                Strength: <strong>{resetPwdEval.label}</strong> ({resetPwdEval.score}/5)
              </div>
            </div>

            <div>
              <label className="block font-bold text-ink-secondary mb-1">Audit Reason</label>
              <input value={resetReason} onChange={(e) => setResetReason(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 font-semibold">
                <input type="checkbox" checked={resetMustChange} onChange={(e) => setResetMustChange(e.target.checked)} />
                <span>Require password change on next login</span>
              </label>
              <label className="flex items-center gap-2 font-semibold text-teal-800">
                <input type="checkbox" checked={resetSendMail} onChange={(e) => setResetSendMail(e.target.checked)} />
                <span>Send Password Reset Email to {resetTarget.workEmail}</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setResetTarget(null)} className="px-4 py-2 rounded-xl border border-line font-semibold">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold">
                Update Password & Dispatch Mail
              </button>
            </div>
          </form>
        </div>
      )}

      {/* PROFILE DETAILS MODAL */}
      {inspectProfile && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-line shadow-2xl w-full max-w-2xl max-h-[88vh] overflow-y-auto p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div>
                <h3 className="text-lg font-bold text-ink-primary">{inspectProfile.fullName}</h3>
                <p className="text-ink-muted">
                  {inspectProfile.employeeCode} • {inspectProfile.designation} ({inspectProfile.department})
                </p>
              </div>
              <button type="button" onClick={() => setInspectProfile(null)}><X className="w-5 h-5" /></button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-surface-subtle border border-line space-y-1">
                <div className="font-bold text-ink-primary">Identity & Contact</div>
                <div>Work Email: <strong>{inspectProfile.workEmail}</strong></div>
                <div>Phone: <strong>{inspectProfile.phone}</strong></div>
                <div>Personal Email: {inspectProfile.personalEmail || '—'}</div>
                <div>Address: {inspectProfile.address || '—'}</div>
                <div>Joined: {inspectProfile.dateOfJoining} ({inspectProfile.employmentType})</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-surface-subtle border border-line space-y-1">
                <div className="font-bold text-ink-primary">Academic / Campus Role</div>
                <div>Portal ID: <strong className="font-mono">{inspectProfile.previewRoleId}</strong> ({inspectProfile.baseRole})</div>
                <div>Qualification: {inspectProfile.qualification || '—'} • {inspectProfile.specialization || '—'}</div>
                <div>Subjects: {inspectProfile.subjectsTaught.length > 0 ? inspectProfile.subjectsTaught.join(', ') : '—'}</div>
                <div>Hostel Block: {inspectProfile.hostelBuildingName || '—'} ({inspectProfile.dutyShift})</div>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-900 text-white grid grid-cols-3 gap-3 text-center">
              <div><div className="text-slate-400">Basic Pay</div><div className="font-bold">{fmt(inspectProfile.basicPay)}</div></div>
              <div><div className="text-slate-400">Monthly Gross</div><div className="font-bold text-emerald-300">{fmt(deriveNetSalaryEstimate(inspectProfile).grossEarnings)}</div></div>
              <div><div className="text-slate-400">Net Take-Home</div><div className="font-bold">{fmt(deriveNetSalaryEstimate(inspectProfile).netPay)}</div></div>
            </div>

            {isAdminOrOwner && (
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const res = resendWelcomeCredentialsMail(inspectProfile.id, {
                      tenantName,
                      workspaceDomain,
                      actorName,
                      baseRole: activeMembership?.role || UserRole.TENANT_OWNER,
                      previewRoleId,
                    });
                    setInspectProfile(null);
                    if (res.ok) {
                      setIssuedReceipt({
                        profile: inspectProfile,
                        plainPassword: res.plainPassword || '',
                        mailDispatch: res.mailDispatch,
                        isReset: true,
                      });
                    }
                    showNotice(res.ok, res.ok ? `Re-sent credentials mail to ${inspectProfile.workEmail}.` : res.error || '');
                  }}
                  className="px-4 py-2 rounded-xl border border-teal-200 bg-teal-50 text-teal-900 font-bold flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Resend Fresh Password Mail</span>
                </button>
                <button type="button" onClick={() => setInspectProfile(null)} className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold">
                  Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MAIL BODY VIEWER MODAL */}
      {inspectMail && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-line shadow-2xl w-full max-w-xl p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-ink-primary">{inspectMail.subject}</h3>
              <button type="button" onClick={() => setInspectMail(null)}><X className="w-4 h-4" /></button>
            </div>
            <div className="text-ink-muted">
              To: <strong className="font-mono text-teal-800">{inspectMail.recipientEmail}</strong> • Sent by {inspectMail.sentBy}
            </div>
            <pre className="p-4 rounded-2xl bg-slate-50 border border-line font-mono text-[11px] whitespace-pre-wrap text-ink-primary">
              {inspectMail.bodyText}
            </pre>
            <div className="flex justify-end">
              <button type="button" onClick={() => setInspectMail(null)} className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
