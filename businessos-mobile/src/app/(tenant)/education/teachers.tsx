import React, { useMemo, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { Avatar, SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { FloatingActionButton, PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard, ListItem } from '@/components/ui/Cards';
import { FormField, SelectField } from '@/components/ui/Inputs';
import { BottomSheet } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useAuthStore } from '@/stores/auth.store';
import { useEducationStore } from '@/stores/education.store';
import { usePlatformStore } from '@/stores/platform.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';
import { IndustryType, UserRole } from '@/types/domain';
import { canManageMobileStaffProvisioning, generateMobileTempPassword } from '@/utils/credentials';

const FacultyProvisionSchema = z.object({
  name: z.string().trim().min(3, 'Faculty name required'),
  department: z.string().trim().min(2, 'Department required'),
  specialization: z.string().trim().min(2, 'Subjects / specialization required'),
  email: z.string().trim().email('Valid work email required').toLowerCase(),
  phone: z.string().trim().min(7, 'Phone required'),
  basicPay: z.string().optional(),
  portalRoleId: z.string().default('RC_TEACHER'),
  password: z
    .string()
    .min(8, 'Min 8 characters required')
    .regex(/[A-Z]/, 'Need uppercase letter')
    .regex(/[a-z]/, 'Need lowercase letter')
    .regex(/[0-9]/, 'Need numeric digit'),
});

type FacultyForm = z.input<typeof FacultyProvisionSchema>;

export default function EducationTeachersScreen() {
  const { colors } = useAppTheme();
  const activeRoleId = useAuthStore((s) => s.activeRoleId);
  const activeIndustry = useAuthStore((s) => s.activeIndustry);
  const activeTenantId = useAuthStore((s) => s.activeTenantId);
  const tenants = useAuthStore((s) => s.tenants);
  const currentUser = useAuthStore((s) => s.user);
  const teachers = useEducationStore((s) => s.teachers);
  const addTeacher = useEducationStore((s) => s.addTeacher);
  const provisionStaffMember = usePlatformStore((s) => s.provisionStaffMember);
  const showToast = useUiStore((s) => s.showToast);

  const isAdminOrOwner = canManageMobileStaffProvisioning(activeRoleId);
  const activeTenant = useMemo(() => tenants.find((t) => t.id === activeTenantId), [tenants, activeTenantId]);
  const actorName = currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'Principal / Owner';

  const [open, setOpen] = useState(false);
  const [sendWelcomeMail, setSendWelcomeMail] = useState(true);
  const [createdSlip, setCreatedSlip] = useState<{ name: string; email: string; password: string; mailSent: boolean } | null>(null);

  const defaultPortal = activeIndustry === IndustryType.RESIDENTIAL_COLLEGE ? 'RC_TEACHER' : 'EDU_TEACHER';

  const { control, handleSubmit, setValue, reset } = useForm<FacultyForm>({
    resolver: zodResolver(FacultyProvisionSchema),
    defaultValues: {
      name: '',
      department: '',
      specialization: '',
      email: '',
      phone: '+91 9800001001',
      basicPay: '45000',
      portalRoleId: defaultPortal,
      password: 'Campus@2026',
    },
  });

  const onSave = handleSubmit((vals) => {
    if (!isAdminOrOwner) {
      showToast('Access Denied', 'Only Admin or Owner can onboard faculty credentials.', 'error');
      return;
    }
    const cleanName = vals.name.trim();
    const parts = cleanName.replace(/^(Dr\.|Prof\.|Ms\.|Mr\.)\s*/i, '').split(/\s+/);
    const firstName = parts[0] || cleanName;
    const lastName = parts.slice(1).join(' ') || 'Faculty';

    addTeacher({
      name: cleanName,
      department: vals.department,
      specialization: vals.specialization,
      email: vals.email,
      phone: vals.phone,
      assignedBatches: ['Class XI / XII'],
    });

    const res = provisionStaffMember({
      firstName,
      lastName,
      email: vals.email,
      phone: vals.phone,
      role: UserRole.EMPLOYEE,
      previewRoleId: vals.portalRoleId || defaultPortal,
      staffCategory: 'TEACHING_FACULTY',
      department: vals.department,
      title: 'Faculty Lecturer',
      subjectsCsv: vals.specialization,
      basicPay: Number(vals.basicPay) || 0,
      password: vals.password,
      mustChangePassword: true,
      sendWelcomeMail,
      tenantName: activeTenant?.name || 'Nalanda Residential College',
      createdBy: actorName,
    });

    setOpen(false);
    setCreatedSlip({
      name: cleanName,
      email: vals.email,
      password: vals.password,
      mailSent: Boolean(res.mail),
    });
    reset();
    showToast(
      'Faculty Provisioned',
      `${cleanName} added with login credentials${res.mail ? ' & welcome mail dispatched' : ''}.`,
      'success'
    );
  });

  return (
    <ScreenShell
      title="Faculty & Teaching Directory"
      subtitle={`${teachers.length} Active Educators • Credentials & Mail Sync`}
      showBack
      floatingSlot={
        isAdminOrOwner ? (
          <FloatingActionButton icon="Plus" label="Add Faculty" onPress={() => setOpen(true)} />
        ) : undefined
      }
    >
      <SimulatedBanner
        text={
          isAdminOrOwner
            ? 'Admin / Owner Provisioning — Add Faculty with Subjects, Salary, Password & Onboarding Email'
            : 'Faculty Directory — Only Owner or Admin can create accounts or dispatch login credentials'
        }
      />

      {teachers.map((t) => (
        <ListItem
          key={t.id}
          title={t.name}
          subtitle={`${t.department} • ${t.specialization}`}
          meta={`${t.email} • ${t.assignedBatches.join(', ')}`}
          badge={`${t.rating.toFixed(1)} ★`}
          badgeTone="success"
          left={<Avatar initials={t.name.replace(/^(Dr\.|Prof\.|Ms\.)\s*/i, '').slice(0, 2).toUpperCase()} size={42} />}
          showChevron={false}
        />
      ))}

      <BottomSheet visible={open} title="Provision Faculty & Credentials" onClose={() => setOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="name" label="Full Name & Title" placeholder="Dr. Vikram Patel" />
          <SelectField
            control={control}
            name="portalRoleId"
            label="Faculty Portal Access"
            options={[
              { label: 'College Lecturer (RC_TEACHER)', value: 'RC_TEACHER' },
              { label: 'Class Mentor (RC_CLASS_TEACHER)', value: 'RC_CLASS_TEACHER' },
              { label: 'Dean / Coordinator (RC_ACAD_COORD)', value: 'RC_ACAD_COORD' },
              { label: 'School Teacher (EDU_TEACHER)', value: 'EDU_TEACHER' },
            ]}
          />
          <FormField control={control} name="department" label="Department" placeholder="Physics & Applied Sciences" />
          <FormField control={control} name="specialization" label="Subjects & Specialization" placeholder="Quantum Physics" />
          <FormField control={control} name="email" label="Work Login Email" keyboardType="email-address" autoCapitalize="none" />
          <FormField control={control} name="phone" label="Phone" keyboardType="phone-pad" />
          <FormField control={control} name="basicPay" label="Monthly Basic Pay" keyboardType="numeric" />
          <View style={{ gap: 6 }}>
            <FormField control={control} name="password" label="Login Password (min 8 chars)" autoCapitalize="none" />
            <SecondaryButton
              label="Generate Strong Password"
              leftIcon="RefreshCw"
              compact
              onPress={() => setValue('password', generateMobileTempPassword('Fac'), { shouldValidate: true })}
            />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={[Typography.caption, { color: colors.text, fontWeight: '700' }]}>
              Send Welcome Email with Credentials
            </Text>
            <Switch value={sendWelcomeMail} onValueChange={setSendWelcomeMail} />
          </View>
          <PrimaryButton label="Create Faculty & Send Mail" leftIcon="Send" onPress={onSave} />
        </View>
      </BottomSheet>

      <BottomSheet visible={Boolean(createdSlip)} title="Faculty Login Credentials Ready" onClose={() => setCreatedSlip(null)}>
        {createdSlip && (
          <View style={{ gap: Spacing.md }}>
            <DataCard style={{ gap: 6 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{createdSlip.name}</Text>
              <Text style={[Typography.bodyMedium, { color: colors.primary }]}>Email: {createdSlip.email}</Text>
              <Text style={[Typography.bodyMedium, { color: colors.text }]}>Password: {createdSlip.password}</Text>
              <StatusBadge
                label={createdSlip.mailSent ? 'WELCOME MAIL DISPATCHED' : 'LOCAL CREDENTIALS READY'}
                tone="success"
              />
            </DataCard>
            <PrimaryButton label="Done" onPress={() => setCreatedSlip(null)} />
          </View>
        )}
      </BottomSheet>
    </ScreenShell>
  );
}
