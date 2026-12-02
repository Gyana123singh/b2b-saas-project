import React, { useMemo, useRef, useState } from 'react';
import { StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { Avatar, SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { FloatingActionButton, PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard, ListItem, StatCard } from '@/components/ui/Cards';
import { FormField, SearchBar, SelectField } from '@/components/ui/Inputs';
import { BottomSheet, SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { IEmployeeItem, IStaffMailItem } from '@/mocks/platform';
import { StaffProvisionSchema } from '@/schemas/validation';
import { useAuthStore } from '@/stores/auth.store';
import { useEducationStore } from '@/stores/education.store';
import { usePlatformStore } from '@/stores/platform.store';
import { useUiStore } from '@/stores/ui.store';
import { Radii, Spacing, TouchTarget, Typography } from '@/theme/tokens';
import { IndustryType, UserRole } from '@/types/domain';
import { canManageMobileStaffProvisioning, generateMobileTempPassword } from '@/utils/credentials';

type ProvisionInput = z.input<typeof StaffProvisionSchema>;
type ProvisionOutput = z.output<typeof StaffProvisionSchema>;

export default function TenantEmployeesScreen() {
  const { colors } = useAppTheme();
  const activeRoleId = useAuthStore((s) => s.activeRoleId);
  const activeIndustry = useAuthStore((s) => s.activeIndustry);
  const activeTenantId = useAuthStore((s) => s.activeTenantId);
  const tenants = useAuthStore((s) => s.tenants);
  const currentUser = useAuthStore((s) => s.user);
  const employees = usePlatformStore((s) => s.employees);
  const staffMailLogs = usePlatformStore((s) => s.staffMailLogs);
  const provisionStaffMember = usePlatformStore((s) => s.provisionStaffMember);
  const resetStaffPassword = usePlatformStore((s) => s.resetStaffPassword);
  const toggleEmployeeStatus = usePlatformStore((s) => s.toggleEmployeeStatus);
  const addTeacher = useEducationStore((s) => s.addTeacher);
  const showToast = useUiStore((s) => s.showToast);

  const isAdminOrOwner = canManageMobileStaffProvisioning(activeRoleId);
  const activeTenant = useMemo(() => tenants.find((t) => t.id === activeTenantId), [tenants, activeTenantId]);
  const actorName = currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'Principal / Owner';

  const [tab, setTab] = useState<'DIRECTORY' | 'MAILS'>('DIRECTORY');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [sendMailFlag, setSendMailFlag] = useState(true);
  const [mustChangeFlag, setMustChangeFlag] = useState(true);

  const [issuedSlip, setIssuedSlip] = useState<{
    employee: IEmployeeItem;
    password: string;
    mail?: IStaffMailItem;
  } | null>(null);
  const [selectedEmp, setSelectedEmp] = useState<IEmployeeItem | null>(null);
  const [resetPwdText, setResetPwdText] = useState('Campus@2026');
  const seqRef = useRef(2026);

  const defaultPortal =
    activeIndustry === IndustryType.RESIDENTIAL_COLLEGE ? 'RC_TEACHER' : 'EDU_TEACHER';

  const { control, handleSubmit, setValue, reset } = useForm<ProvisionInput, unknown, ProvisionOutput>({
    resolver: zodResolver(StaffProvisionSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '+91 9800001001',
      role: UserRole.EMPLOYEE,
      previewRoleId: defaultPortal,
      staffCategory: 'TEACHING_FACULTY',
      department: 'Science',
      title: 'Assistant Professor',
      subjectsCsv: 'Physics',
      hostelBuilding: '',
      basicPay: '42000',
      password: 'Campus@2026',
      sendWelcomeMail: true,
      mustChangePassword: true,
    },
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter(
      (e) =>
        `${e.firstName} ${e.lastName}`.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q) ||
        e.title.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q)
    );
  }, [employees, query]);

  const activeCount = employees.filter((e) => e.status === 'ACTIVE').length;

  const onProvision = handleSubmit((vals) => {
    if (!isAdminOrOwner) {
      showToast('Access Denied', 'Only Admin or Owner can provision staff credentials.', 'error');
      return;
    }
    const res = provisionStaffMember({
      firstName: vals.firstName,
      lastName: vals.lastName,
      email: vals.email,
      phone: vals.phone,
      role: vals.role,
      previewRoleId: vals.previewRoleId,
      staffCategory: vals.staffCategory,
      department: vals.department,
      title: vals.title,
      branchName: activeTenant?.name || 'Main Campus',
      subjectsCsv: vals.subjectsCsv,
      hostelBuilding: vals.hostelBuilding,
      basicPay: Number(vals.basicPay) || 0,
      password: vals.password,
      mustChangePassword: mustChangeFlag,
      sendWelcomeMail: sendMailFlag,
      tenantName: activeTenant?.name || 'Nalanda Residential College',
      createdBy: actorName,
    });

    if (vals.staffCategory === 'TEACHING_FACULTY') {
      addTeacher({
        name: `${vals.firstName} ${vals.lastName}`.trim(),
        department: vals.department,
        specialization: vals.subjectsCsv || vals.title,
        email: vals.email.trim().toLowerCase(),
        phone: vals.phone,
        assignedBatches: ['Current Session'],
      });
    }

    setOpen(false);
    setIssuedSlip({ employee: res.employee, password: vals.password, mail: res.mail });
    reset();
    showToast(
      'Credentials Issued',
      `${res.employee.firstName} ${res.employee.lastName} created${res.mail ? ' & welcome mail dispatched' : ''}.`,
      'success'
    );
  });

  const handleGeneratePwd = () => {
    seqRef.current += 1;
    const pwd = generateMobileTempPassword(`C${seqRef.current}`);
    setValue('password', pwd, { shouldValidate: true });
  };

  return (
    <ScreenShell
      title="Staff & Faculty Provisioning"
      subtitle={`${employees.length} Accounts • Credentials & Mail Dispatch`}
      showBack
      floatingSlot={
        isAdminOrOwner ? (
          <FloatingActionButton icon="Plus" label="Add Staff/Faculty" onPress={() => setOpen(true)} />
        ) : undefined
      }
    >
      <SimulatedBanner
        text={
          isAdminOrOwner
            ? 'Owner / Admin Mode — Provision staff & faculty with full profile, email, password & welcome mail'
            : 'Read-Only Roster — Only Owner or Admin may create staff accounts or reset passwords'
        }
      />

      <View style={styles.kpiRow}>
        <View style={{ flex: 1 }}>
          <StatCard label="Active Accounts" value={`${activeCount}/${employees.length}`} trend="Login enabled" trendTone="success" icon="Users" />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard label="Mails Dispatched" value={String(staffMailLogs.length)} trend="Credentials & Resets" trendTone="info" icon="Mail" />
        </View>
      </View>

      <SegmentedControl
        options={[
          { key: 'DIRECTORY', label: `Staff & Faculty (${employees.length})` },
          { key: 'MAILS', label: `Sent Mails (${staffMailLogs.length})` },
        ]}
        value={tab}
        onChange={(v) => setTab(v as 'DIRECTORY' | 'MAILS')}
      />

      {tab === 'DIRECTORY' ? (
        <>
          <SearchBar value={query} onChangeText={setQuery} placeholder="Search name, email, role or dept..." />

          {filtered.map((emp) => (
            <TouchableOpacity
              key={emp.id}
              activeOpacity={0.8}
              onPress={() => {
                setSelectedEmp(emp);
                setResetPwdText(generateMobileTempPassword(emp.firstName));
              }}
            >
              <ListItem
                title={`${emp.firstName} ${emp.lastName}`}
                subtitle={`${emp.title} • ${emp.department}${emp.employeeCode ? ` (${emp.employeeCode})` : ''}`}
                meta={`${emp.email}${emp.welcomeMailSent ? ' • Mail Sent ✓' : ''}`}
                badge={emp.status}
                badgeTone={emp.status === 'ACTIVE' ? 'success' : emp.status === 'INVITED' ? 'info' : 'danger'}
                left={<Avatar initials={`${emp.firstName[0] ?? 'S'}${emp.lastName[0] ?? ''}`} size={40} />}
                showChevron={isAdminOrOwner}
              />
            </TouchableOpacity>
          ))}
        </>
      ) : (
        <View style={{ gap: Spacing.sm }}>
          {staffMailLogs.length === 0 ? (
            <DataCard>
              <Text style={[Typography.body, { color: colors.textMuted }]}>
                No onboarding or password reset emails dispatched yet on mobile. Create a staff account or reset a password to inspect dispatched emails.
              </Text>
            </DataCard>
          ) : (
            staffMailLogs.map((mail) => (
              <DataCard key={mail.id} style={{ gap: 6 }}>
                <View style={styles.rowBetween}>
                  <Text style={[Typography.bodyMedium, { color: colors.text }]}>{mail.recipientName}</Text>
                  <StatusBadge label="DISPATCHED" tone="success" />
                </View>
                <Text style={[Typography.caption, { color: colors.primary }]}>{mail.recipientEmail}</Text>
                <Text style={[Typography.caption, { color: colors.textSecondary, fontWeight: '700' }]}>
                  {mail.subject}
                </Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>{mail.bodyText}</Text>
              </DataCard>
            ))
          )}
        </View>
      )}

      {/* CREATE STAFF / FACULTY MODAL */}
      <BottomSheet
        visible={open}
        title="Provision Staff / Faculty Account"
        subtitle="Creates login email, password & dispatches onboarding mail"
        onClose={() => setOpen(false)}
      >
        <View style={{ gap: Spacing.md }}>
          <SelectField
            control={control}
            name="staffCategory"
            label="Staff Category"
            options={[
              { label: 'Teaching Faculty / Lecturer', value: 'TEACHING_FACULTY' },
              { label: 'Hostel Warden', value: 'HOSTEL_WARDEN' },
              { label: 'Gate Watchman / Security', value: 'SECURITY_GATE' },
              { label: 'Bursar / Accountant', value: 'FINANCE_ACCOUNTS' },
              { label: 'Academic Dean / Principal', value: 'ACADEMIC_ADMIN' },
              { label: 'General Admin / Support', value: 'GENERAL_STAFF' },
            ]}
          />
          <SelectField
            control={control}
            name="previewRoleId"
            label="Assigned Portal Workspace"
            options={[
              { label: 'College Lecturer (RC_TEACHER)', value: 'RC_TEACHER' },
              { label: 'Class Mentor (RC_CLASS_TEACHER)', value: 'RC_CLASS_TEACHER' },
              { label: 'Hostel Warden (RC_WARDEN)', value: 'RC_WARDEN' },
              { label: 'Gate Security (RC_WATCHMAN)', value: 'RC_WATCHMAN' },
              { label: 'College Bursar (RC_ACCOUNTANT)', value: 'RC_ACCOUNTANT' },
              { label: 'College Principal (RC_ADMIN)', value: 'RC_ADMIN' },
              { label: 'School Teacher (EDU_TEACHER)', value: 'EDU_TEACHER' },
            ]}
          />
          <SelectField
            control={control}
            name="role"
            label="System RBAC Privilege"
            options={[
              { label: 'EMPLOYEE (Portal Staff)', value: UserRole.EMPLOYEE },
              { label: 'MANAGER (Dean / Warden Lead)', value: UserRole.MANAGER },
              { label: 'TENANT ADMIN (Full Access)', value: UserRole.TENANT_ADMIN },
            ]}
          />
          <FormField control={control} name="firstName" label="First Name" placeholder="Dr. Vikram" />
          <FormField control={control} name="lastName" label="Last Name" placeholder="Patel" />
          <FormField control={control} name="email" label="Work Login Email" keyboardType="email-address" autoCapitalize="none" placeholder="v.patel@nalanda.edu" />
          <FormField control={control} name="phone" label="Phone Number" keyboardType="phone-pad" />
          <FormField control={control} name="department" label="Department / Hostel Block" placeholder="Physics & Applied Sciences" />
          <FormField control={control} name="title" label="Designation / Title" placeholder="Assistant Professor" />
          <FormField control={control} name="subjectsCsv" label="Subjects Taught / Specialization" placeholder="Physics, Mechanics" />
          <FormField control={control} name="basicPay" label="Monthly Basic Pay" keyboardType="numeric" />

          <View style={{ gap: 6 }}>
            <FormField control={control} name="password" label="Login Password (min 8, Upper+Lower+Digit)" autoCapitalize="none" />
            <SecondaryButton label="Auto-Generate Strong Password" leftIcon="RefreshCw" compact onPress={handleGeneratePwd} />
          </View>

          <View style={styles.switchRow}>
            <Text style={[Typography.caption, { color: colors.text, fontWeight: '700', flex: 1 }]}>
              Require Password Change on First Login
            </Text>
            <Switch value={mustChangeFlag} onValueChange={setMustChangeFlag} />
          </View>

          <View style={styles.switchRow}>
            <Text style={[Typography.caption, { color: colors.text, fontWeight: '700', flex: 1 }]}>
              Send Welcome Mail with Credentials Now
            </Text>
            <Switch value={sendMailFlag} onValueChange={setSendMailFlag} />
          </View>

          <PrimaryButton label="Create Account & Send Mail" leftIcon="Send" onPress={onProvision} />
        </View>
      </BottomSheet>

      {/* CREDENTIAL RECEIPT SHEET */}
      <BottomSheet
        visible={Boolean(issuedSlip)}
        title="Credentials Provisioned & Mail Dispatched"
        onClose={() => setIssuedSlip(null)}
      >
        {issuedSlip && (
          <View style={{ gap: Spacing.md }}>
            <DataCard style={{ gap: 6 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>
                {issuedSlip.employee.firstName} {issuedSlip.employee.lastName}
              </Text>
              <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                Code: {issuedSlip.employee.employeeCode} • Portal: {issuedSlip.employee.previewRoleId}
              </Text>
              <Text style={[Typography.bodyMedium, { color: colors.primary }]}>
                Login Email: {issuedSlip.employee.email}
              </Text>
              <Text style={[Typography.bodyMedium, { color: colors.text }]}>
                Password: {issuedSlip.password}
              </Text>
              <StatusBadge
                label={issuedSlip.mail ? 'WELCOME EMAIL DISPATCHED' : 'LOCAL ACCOUNT CREATED'}
                tone={issuedSlip.mail ? 'success' : 'info'}
              />
            </DataCard>
            <PrimaryButton label="Done" onPress={() => setIssuedSlip(null)} />
          </View>
        )}
      </BottomSheet>

      {/* MANAGE EXISTING STAFF SHEET */}
      <BottomSheet
        visible={Boolean(selectedEmp && isAdminOrOwner)}
        title={selectedEmp ? `${selectedEmp.firstName} ${selectedEmp.lastName}` : 'Manage Staff'}
        subtitle={selectedEmp?.email}
        onClose={() => setSelectedEmp(null)}
      >
        {selectedEmp && (
          <View style={{ gap: Spacing.md }}>
            <DataCard style={{ gap: 4 }}>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {selectedEmp.title} • {selectedEmp.department} • Portal: {selectedEmp.previewRoleId || selectedEmp.role}
              </Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                Status: {selectedEmp.status}
              </Text>
            </DataCard>

            <View style={{ gap: 6 }}>
              <Text style={[Typography.caption, { color: colors.textSecondary, fontWeight: '700' }]}>
                Reset Password & Email Staff
              </Text>
              <TextInput
                value={resetPwdText}
                onChangeText={setResetPwdText}
                autoCapitalize="none"
                style={[styles.inputBox, { borderColor: colors.border, color: colors.text, backgroundColor: colors.surfaceSubtle }]}
              />
              <PrimaryButton
                label="Reset Password & Send Mail"
                leftIcon="KeyRound"
                onPress={() => {
                  const mail = resetStaffPassword(
                    selectedEmp.id,
                    resetPwdText,
                    true,
                    actorName,
                    activeTenant?.name
                  );
                  const empSnap = selectedEmp;
                  setSelectedEmp(null);
                  setIssuedSlip({ employee: empSnap, password: resetPwdText, mail });
                  showToast('Password Reset', `Dispatched new credentials to ${empSnap.email}.`, 'success');
                }}
              />
            </View>

            <SecondaryButton
              label={selectedEmp.status === 'ACTIVE' ? 'Lock / Suspend Account' : 'Activate Account'}
              onPress={() => {
                const next = selectedEmp.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE';
                toggleEmployeeStatus(selectedEmp.id, next);
                setSelectedEmp(null);
                showToast('Status Updated', `${selectedEmp.email} set to ${next}.`, 'info');
              }}
            />
          </View>
        )}
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  kpiRow: { flexDirection: 'row', gap: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  inputBox: {
    borderWidth: 1,
    borderRadius: Radii.md,
    minHeight: TouchTarget.buttonHeight,
    paddingHorizontal: Spacing.md,
    ...Typography.bodyMedium,
  },
});
