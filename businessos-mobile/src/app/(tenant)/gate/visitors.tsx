import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { FormField } from '@/components/ui/Inputs';
import { FullScreenModal, SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { VisitorRegistrationSchema } from '@/schemas/campus';
import { useCampusStore } from '@/stores/campus.store';
import { useUiStore } from '@/stores/ui.store';
import { Radii, Spacing, Typography } from '@/theme/tokens';
import { z } from 'zod';

type VisitorForm = z.infer<typeof VisitorRegistrationSchema>;

export default function GateVisitorsScreen() {
  const { colors } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);

  const visitors = useCampusStore((s) => s.visitors);
  const registerVisitor = useCampusStore((s) => s.registerVisitor);
  const exitVisitor = useCampusStore((s) => s.exitVisitor);

  const [tab, setTab] = useState<'INSIDE' | 'EXITED'>('INSIDE');
  const [modalOpen, setModalOpen] = useState(false);

  const filtered = useMemo(
    () => visitors.filter((v) => v.status === tab),
    [visitors, tab],
  );

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    reset,
  } = useForm<VisitorForm>({
    resolver: zodResolver(VisitorRegistrationSchema),
    defaultValues: {
      name: '',
      phone: '',
      idType: 'AADHAAR',
      idNumber: '',
      purpose: '',
      personToMeet: '',
      department: 'Hostel Administration',
      vehicleNumber: '',
    },
  });

  const idType = watch('idType');

  const onSubmit = (data: VisitorForm) => {
    registerVisitor({
      ...data,
      verifiedBy: 'Raju Singh (Watchman)',
    });
    setModalOpen(false);
    reset();
    showToast('Visitor Checked In', `Issued gate pass for ${data.name}.`, 'success');
  };

  return (
    <ScreenShell title="Gate Visitor Registry" subtitle="Aadhaar / ID Verification & Check-Out" showBack>
      <PrimaryButton label="Register New Visitor" leftIcon="UserPlus" onPress={() => setModalOpen(true)} />

      <SegmentedControl
        options={[
          { key: 'INSIDE', label: 'Inside Campus' },
          { key: 'EXITED', label: 'Exited' },
        ]}
        value={tab}
        onChange={(v) => setTab(v as 'INSIDE' | 'EXITED')}
      />

      {filtered.map((v) => (
        <DataCard key={v.id} style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{v.name}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {v.passNumber} • {v.idType}: {v.idNumber}
              </Text>
            </View>
            <StatusBadge label={v.status} tone={v.status === 'INSIDE' ? 'warning' : 'success'} />
          </View>
          <Text style={[Typography.body, { color: colors.textSecondary }]}>
            Meeting: {v.personToMeet} ({v.department}){'\n'}
            Purpose: {v.purpose}
            {v.vehicleNumber ? `\nVehicle: ${v.vehicleNumber}` : ''}
          </Text>
          <Text style={[Typography.caption, { color: colors.textMuted }]}>
            In: {v.entryTime.replace('T', ' ').slice(0, 16)}
            {v.exitTime ? ` • Out: ${v.exitTime.replace('T', ' ').slice(0, 16)}` : ''}
          </Text>
          {v.status === 'INSIDE' && (
            <SecondaryButton
              label="Mark Visitor Exit"
              leftIcon="LogOut"
              compact
              onPress={() => {
                exitVisitor(v.id);
                showToast('Visitor Exited', `${v.name} checked out at Main Gate.`, 'success');
              }}
            />
          )}
        </DataCard>
      ))}

      <FullScreenModal visible={modalOpen} title="Check In Campus Visitor" onClose={() => setModalOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="name" label="Visitor Full Name" placeholder="e.g. Suresh Nair" />
          <FormField control={control} name="phone" label="Mobile Number" placeholder="+91 9876543210" keyboardType="phone-pad" />
          <Text style={[Typography.caption, { color: colors.text, fontWeight: '700' }]}>ID Document Type</Text>
          <View style={styles.idRow}>
            {(['AADHAAR', 'PAN', 'DRIVING_LICENSE'] as const).map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => setValue('idType', t)}
                style={[
                  styles.idChip,
                  {
                    backgroundColor: idType === t ? colors.primary : colors.surfaceSubtle,
                    borderColor: idType === t ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: idType === t ? '#FFFFFF' : colors.text }}>
                  {t.replace('_', ' ')}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <FormField control={control} name="idNumber" label="ID Number" placeholder="e.g. 4521-8890-1234" />
          <FormField control={control} name="personToMeet" label="Person to Meet" placeholder="e.g. Dr. Ramesh Chandra" />
          <FormField control={control} name="department" label="Department / Hostel" placeholder="Hostel Administration" />
          <FormField control={control} name="purpose" label="Purpose of Visit" placeholder="Parent meeting / Delivery" />
          <FormField control={control} name="vehicleNumber" label="Vehicle Number (Optional)" placeholder="MH-12-AB-1234" />
          <PrimaryButton label="Issue Visitor Pass" leftIcon="Check" onPress={handleSubmit(onSubmit)} />
        </View>
      </FullScreenModal>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  idRow: { flexDirection: 'row', gap: 8 },
  idChip: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: Radii.md, borderWidth: 1 },
});
