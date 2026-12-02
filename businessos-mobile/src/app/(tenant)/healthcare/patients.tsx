import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { Avatar, SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { FloatingActionButton, PrimaryButton } from '@/components/ui/Buttons';
import { DataCard, ListItem } from '@/components/ui/Cards';
import { FormField, SearchBar, SelectField } from '@/components/ui/Inputs';
import { BottomSheet } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { IPatientRecord } from '@/mocks/verticals';
import { PatientSchema } from '@/schemas/validation';
import { useVerticalsStore } from '@/stores/verticals.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';

type PatientForm = z.infer<typeof PatientSchema>;

export default function HealthcarePatientsScreen() {
  const { colors } = useAppTheme();
  const patients = useVerticalsStore((s) => s.patients);
  const addPatient = useVerticalsStore((s) => s.addPatient);
  const showToast = useUiStore((s) => s.showToast);

  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<IPatientRecord | null>(null);
  const [open, setOpen] = useState(false);

  const { control, handleSubmit, reset } = useForm<PatientForm>({
    resolver: zodResolver(PatientSchema),
    defaultValues: { name: '', dob: '1990-04-15', bloodGroup: 'O+', phone: '', primaryDoctor: 'Dr. Harrison Wells', diagnosis: '' },
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter((p) => p.name.toLowerCase().includes(q) || p.mrn.toLowerCase().includes(q));
  }, [patients, query]);

  const onSave = handleSubmit((vals) => {
    addPatient(vals);
    showToast('Patient Registered', `${vals.name} assigned a digital MRN.`, 'success');
    reset();
    setOpen(false);
  });

  return (
    <ScreenShell
      title="Patients EHR Registry"
      subtitle={`${patients.length} Electronic Health Profiles`}
      showBack
      floatingSlot={<FloatingActionButton icon="Plus" label="Register Patient" onPress={() => setOpen(true)} />}
    >
      <SimulatedBanner text="Tap Any Patient to Inspect Vitals, Allergies & Primary Physician" />
      <SearchBar value={query} onChangeText={setQuery} placeholder="Search patient name or MRN..." />

      {filtered.map((pat) => (
        <ListItem
          key={pat.id}
          title={pat.name}
          subtitle={`${pat.mrn} • ${pat.diagnosis}`}
          meta={`DOB ${pat.dob} • Physician: ${pat.primaryDoctor}`}
          badge={pat.bloodGroup}
          badgeTone="danger"
          left={<Avatar initials={pat.name.slice(0, 2).toUpperCase()} size={42} />}
          onPress={() => setSelected(pat)}
        />
      ))}

      <BottomSheet
        visible={Boolean(selected)}
        title={selected?.name ?? 'Patient EHR'}
        subtitle={selected ? `${selected.mrn} • Blood ${selected.bloodGroup} • Last Visit ${selected.lastVisit}` : undefined}
        onClose={() => setSelected(null)}
      >
        {selected ? (
          <View style={{ gap: Spacing.md }}>
            <DataCard style={{ gap: 6 }}>
              <Text style={[Typography.bodyMedium, { color: colors.text }]}>Recent Clinical Vitals</Text>
              <Text style={[Typography.body, { color: colors.textSecondary }]}>
                BP: {selected.vitals.bp} • HR: {selected.vitals.hr} • Temp: {selected.vitals.temp} • SpO2: {selected.vitals.spo2}
              </Text>
            </DataCard>
            <DataCard style={{ gap: 6 }}>
              <Text style={[Typography.bodyMedium, { color: colors.text }]}>Allergies & Diagnosis</Text>
              <View style={styles.badgeWrap}>
                {selected.allergies.map((a) => (
                  <StatusBadge key={a} label={`Allergy: ${a}`} tone={a === 'None' ? 'success' : 'warning'} />
                ))}
              </View>
              <Text style={[Typography.body, { color: colors.textSecondary }]}>{selected.diagnosis}</Text>
            </DataCard>
          </View>
        ) : null}
      </BottomSheet>

      <BottomSheet visible={open} title="Register New Patient" subtitle="Validated with Zod PatientSchema" onClose={() => setOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="name" label="Patient Full Name" />
          <FormField control={control} name="dob" label="Date of Birth (YYYY-MM-DD)" />
          <SelectField
            control={control}
            name="bloodGroup"
            label="Blood Group"
            options={['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((b) => ({ label: b, value: b }))}
          />
          <FormField control={control} name="phone" label="Phone Number" keyboardType="phone-pad" />
          <FormField control={control} name="primaryDoctor" label="Primary Physician" />
          <FormField control={control} name="diagnosis" label="Initial Clinical Note / Diagnosis" multiline />
          <PrimaryButton label="Save Patient EHR" onPress={onSave} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  badgeWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
