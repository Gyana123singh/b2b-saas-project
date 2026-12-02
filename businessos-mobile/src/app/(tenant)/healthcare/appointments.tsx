import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { FloatingActionButton, PrimaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { DatePickerField, FormField } from '@/components/ui/Inputs';
import { BottomSheet } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { AppointmentSchema } from '@/schemas/validation';
import { useVerticalsStore } from '@/stores/verticals.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';

type ApptForm = z.infer<typeof AppointmentSchema>;

export default function HealthcareAppointmentsScreen() {
  const { colors } = useAppTheme();
  const appointments = useVerticalsStore((s) => s.appointments);
  const bookAppointment = useVerticalsStore((s) => s.bookAppointment);
  const advanceAppointmentStatus = useVerticalsStore((s) => s.advanceAppointmentStatus);
  const showToast = useUiStore((s) => s.showToast);

  const [open, setOpen] = useState(false);

  const { control, handleSubmit, reset } = useForm<ApptForm>({
    resolver: zodResolver(AppointmentSchema),
    defaultValues: { patientName: '', doctorName: 'Dr. Harrison Wells', suite: 'Suite 204', date: '2026-11-28', time: '10:30 AM', reason: '' },
  });

  const onBook = handleSubmit((vals) => {
    bookAppointment(vals);
    showToast('Appointment Booked', `${vals.patientName} scheduled for ${vals.time}.`, 'success');
    reset();
    setOpen(false);
  });

  return (
    <ScreenShell
      title="Clinic Appointments"
      subtitle="Check-In Queue, Consultation Flow & Booking"
      showBack
      floatingSlot={<FloatingActionButton icon="Plus" label="Book Visit" onPress={() => setOpen(true)} />}
    >
      <SimulatedBanner text="Advance Visits Through Checked-In -> Consultation -> Completed" />

      {appointments.map((apt) => {
        const nextStatus =
          apt.status === 'SCHEDULED'
            ? 'CHECKED_IN'
            : apt.status === 'CHECKED_IN'
              ? 'IN_CONSULTATION'
              : apt.status === 'IN_CONSULTATION'
                ? 'COMPLETED'
                : null;
        return (
          <DataCard key={apt.id} style={{ gap: Spacing.xs }}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={[Typography.h3, { color: colors.text }]}>{apt.patientName}</Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  {apt.doctorName} • {apt.suite} • {apt.date} {apt.time}
                </Text>
              </View>
              <StatusBadge
                label={apt.status.replace('_', ' ')}
                tone={apt.status === 'COMPLETED' ? 'success' : apt.status === 'IN_CONSULTATION' ? 'primary' : 'warning'}
              />
            </View>
            <Text style={[Typography.body, { color: colors.textSecondary }]}>{apt.reason}</Text>
            {nextStatus ? (
              <PrimaryButton
                label={`Move to ${nextStatus.replace('_', ' ')}`}
                compact
                leftIcon="CheckCircle2"
                onPress={() => {
                  advanceAppointmentStatus(apt.id, nextStatus);
                  showToast('Queue Updated', `${apt.patientName} -> ${nextStatus}.`, 'success');
                }}
              />
            ) : null}
          </DataCard>
        );
      })}

      <BottomSheet visible={open} title="Book Clinic Appointment" onClose={() => setOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="patientName" label="Patient Full Name" />
          <FormField control={control} name="doctorName" label="Physician" />
          <FormField control={control} name="suite" label="Clinic Suite" />
          <Controller
            control={control}
            name="date"
            render={({ field: { value, onChange }, fieldState: { error } }) => (
              <DatePickerField label="Visit Date" value={value} onChange={onChange} error={error?.message} />
            )}
          />
          <FormField control={control} name="time" label="Time Slot" />
          <FormField control={control} name="reason" label="Reason for Visit" multiline />
          <PrimaryButton label="Confirm Appointment" onPress={onBook} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
