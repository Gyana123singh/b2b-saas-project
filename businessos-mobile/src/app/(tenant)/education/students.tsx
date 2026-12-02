import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { Avatar, SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { FloatingActionButton, PrimaryButton } from '@/components/ui/Buttons';
import { DataCard, ListItem } from '@/components/ui/Cards';
import { FormField, SearchBar } from '@/components/ui/Inputs';
import { BottomSheet } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { StudentAdmissionSchema } from '@/schemas/validation';
import { useCampusStore } from '@/stores/campus.store';
import { useEducationStore } from '@/stores/education.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';
import { formatINR } from '@/utils/format';

type AdmissionForm = z.infer<typeof StudentAdmissionSchema>;

export default function EducationStudentsScreen() {
  const { colors } = useAppTheme();
  const campusStudents = useCampusStore((s) => s.students);
  const admitStudent = useEducationStore((s) => s.admitStudent);
  const showToast = useUiStore((s) => s.showToast);

  const [query, setQuery] = useState('');
  const [streamFilter, setStreamFilter] = useState<'ALL' | 'SCIENCE' | 'COMMERCE' | 'ARTS'>('ALL');
  const [selected, setSelected] = useState<(typeof campusStudents)[number] | null>(null);
  const [open, setOpen] = useState(false);

  const { control, handleSubmit, reset } = useForm<AdmissionForm>({
    resolver: zodResolver(StudentAdmissionSchema),
    defaultValues: {
      name: '',
      email: '',
      batch: '1st Year Science - A',
      course: 'SCIENCE',
      guardianName: '',
      guardianPhone: '',
    },
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return campusStudents.filter((s) => {
      if (streamFilter !== 'ALL' && s.stream !== streamFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.rollNo.toLowerCase().includes(q) ||
        s.batch.toLowerCase().includes(q) ||
        (s.buildingName ?? '').toLowerCase().includes(q)
      );
    });
  }, [campusStudents, query, streamFilter]);

  const onAdmit = handleSubmit((vals) => {
    admitStudent(vals);
    showToast('Student Admitted', `${vals.name} enrolled in ${vals.batch}.`, 'success');
    reset();
    setOpen(false);
  });

  return (
    <ScreenShell
      title="Students SIS"
      subtitle={`${campusStudents.length} Residential & Day Scholars • FlashList`}
      showBack
      scrollable={false}
      floatingSlot={<FloatingActionButton icon="Plus" label="Admit Student" onPress={() => setOpen(true)} />}
    >
      <View style={{ padding: 16, paddingBottom: 8, gap: 10 }}>
        <SimulatedBanner text="500-Student Virtualized FlashList Directory (Science / Commerce / Arts)" />
        <SearchBar value={query} onChangeText={setQuery} placeholder="Search name, roll no, batch or hostel..." />
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {(['ALL', 'SCIENCE', 'COMMERCE', 'ARTS'] as const).map((st) => {
            const active = streamFilter === st;
            return (
              <PrimaryButton
                key={st}
                label={st === 'ALL' ? `All (${campusStudents.length})` : st}
                compact
                variant={active ? 'primary' : 'success'}
                style={{ flex: 1, opacity: active ? 1 : 0.65 }}
                onPress={() => setStreamFilter(st)}
              />
            );
          })}
        </View>
      </View>

      <FlashList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 110 }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        renderItem={({ item }) => (
          <ListItem
            title={`${item.name} (${item.rollNo})`}
            subtitle={`${item.batch} • CGPA ${item.cgpa.toFixed(2)} • ${item.isHosteller ? `${item.buildingName} #${item.roomNumber}` : 'Day Scholar'}`}
            meta={`Parent: ${item.parentName} • Fees: ${formatINR(item.feesPaidINR)}/${formatINR(item.totalFeesINR)}`}
            badge={item.feeStatus}
            badgeTone={item.feeStatus === 'PAID' ? 'success' : item.feeStatus === 'OVERDUE' ? 'danger' : 'warning'}
            left={<Avatar initials={item.name.slice(0, 2).toUpperCase()} size={40} />}
            onPress={() => setSelected(item)}
          />
        )}
      />

      <BottomSheet
        visible={Boolean(selected)}
        title={selected?.name ?? 'Student 360'}
        subtitle={selected ? `${selected.rollNo} • ${selected.admissionNo}` : undefined}
        onClose={() => setSelected(null)}
      >
        {selected ? (
          <View style={{ gap: Spacing.md }}>
            <DataCard style={{ gap: 6 }}>
              <View style={styles.rowBetween}>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>Academic Cohort</Text>
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>{selected.batch}</Text>
              </View>
              <View style={styles.rowBetween}>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>Attendance & CGPA</Text>
                <StatusBadge label={`${selected.attendancePct}% • ${selected.cgpa} CGPA`} tone="success" />
              </View>
              <View style={styles.rowBetween}>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>Hostel & Movement</Text>
                <StatusBadge
                  label={selected.isHosteller ? `${selected.roomNumber} • ${selected.movementStatus}` : 'DAY SCHOLAR'}
                  tone={selected.movementStatus === 'INSIDE_CAMPUS' ? 'info' : 'warning'}
                />
              </View>
              <View style={styles.rowBetween}>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>Guardian Contact</Text>
                <Text style={[Typography.caption, { color: colors.text }]}>
                  {selected.parentName} • {selected.parentPhone}
                </Text>
              </View>
            </DataCard>
            <DataCard style={{ gap: 4 }}>
              <Text style={[Typography.bodyMedium, { color: colors.text }]}>Fees & Address (INR)</Text>
              <Text style={[Typography.caption, { color: colors.primary }]}>
                Paid {formatINR(selected.feesPaidINR)} of {formatINR(selected.totalFeesINR)}
              </Text>
              <Text style={[Typography.body, { color: colors.textSecondary }]}>
                {selected.address}, {selected.city}, {selected.state} - {selected.pincode}
              </Text>
            </DataCard>
          </View>
        ) : null}
      </BottomSheet>

      <BottomSheet visible={open} title="Admit New Student" subtitle="Validated with Zod StudentAdmissionSchema" onClose={() => setOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="name" label="Student Full Name" />
          <FormField control={control} name="email" label="Student / Family Email" keyboardType="email-address" autoCapitalize="none" />
          <FormField control={control} name="batch" label="Batch / Class Section" />
          <FormField control={control} name="course" label="Program / Stream" />
          <FormField control={control} name="guardianName" label="Guardian Full Name" />
          <FormField control={control} name="guardianPhone" label="Guardian Phone" keyboardType="phone-pad" />
          <PrimaryButton label="Complete Admission" leftIcon="Check" onPress={onAdmit} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
