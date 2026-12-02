import React, { useEffect, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { FloatingActionButton, PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { FormField } from '@/components/ui/Inputs';
import { BottomSheet } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { TimesheetSchema } from '@/schemas/validation';
import { useVerticalsStore } from '@/stores/verticals.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';
import { formatCurrency, formatTimer } from '@/utils/format';

type TimeForm = z.infer<typeof TimesheetSchema>;

export default function AgencyTimesheetsScreen() {
  const { colors } = useAppTheme();
  const timesheets = useVerticalsStore((s) => s.timesheets);
  const logTimesheet = useVerticalsStore((s) => s.logTimesheet);
  const approveTimesheet = useVerticalsStore((s) => s.approveTimesheet);
  const showToast = useUiStore((s) => s.showToast);

  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [running]);

  const { control, handleSubmit, reset, setValue } = useForm<TimeForm>({
    resolver: zodResolver(TimesheetSchema),
    defaultValues: {
      clientProject: 'Acme • Q4 Design System',
      hours: '1.5',
      ratePerHour: '165',
      description: '',
      billable: true,
    },
  });

  const handleStopAndLog = () => {
    setRunning(false);
    const hrs = Math.max(0.25, Number((seconds / 3600).toFixed(2)));
    setValue('hours', String(hrs));
    setOpen(true);
  };

  const onSave = handleSubmit((vals) => {
    logTimesheet({
      clientProject: vals.clientProject,
      hours: Number(vals.hours),
      ratePerHour: Number(vals.ratePerHour),
      description: vals.description,
      billable: vals.billable,
    });
    showToast('Timesheet Logged', `Recorded ${vals.hours}h on ${vals.clientProject}.`, 'success');
    setSeconds(0);
    reset();
    setOpen(false);
  });

  return (
    <ScreenShell
      title="Timesheets & Live Timer"
      subtitle="Stopwatch Billing & Manager Sign-Off"
      showBack
      floatingSlot={<FloatingActionButton icon="Clock" label="Log Hours" onPress={() => setOpen(true)} />}
    >
      <SimulatedBanner text="Live Billable Stopwatch Timer — Persists Entries to Agency Retainers" />

      <DataCard style={{ borderLeftWidth: 4, borderLeftColor: colors.primary, gap: Spacing.sm }}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={[Typography.caption, { color: colors.textMuted, fontWeight: '700' }]}>
              ACTIVE SPRINT TIMER
            </Text>
            <Text style={[Typography.h1, { color: colors.text, fontFamily: Typography.mono }]}>
              {formatTimer(seconds)}
            </Text>
          </View>
          <StatusBadge label={running ? 'RECORDING' : 'PAUSED'} tone={running ? 'danger' : 'neutral'} />
        </View>

        <View style={styles.btnRow}>
          <View style={{ flex: 1 }}>
            <PrimaryButton
              label={running ? 'Pause Timer' : 'Start Timer'}
              leftIcon={running ? 'Pause' : 'Play'}
              onPress={() => setRunning((r) => !r)}
            />
          </View>
          <SecondaryButton label="Log Session" leftIcon="Check" onPress={handleStopAndLog} />
        </View>
      </DataCard>

      <Text style={[Typography.h3, { color: colors.text }]}>Recent Time Entries ({timesheets.length})</Text>
      {timesheets.map((ts) => (
        <DataCard key={ts.id} style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{ts.clientProject}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {ts.memberName} • {ts.date} • {ts.hours}h @ {formatCurrency(ts.ratePerHour)}/h
              </Text>
            </View>
            <StatusBadge label={ts.status} tone={ts.status === 'APPROVED' ? 'success' : 'warning'} />
          </View>
          <Text style={[Typography.body, { color: colors.textSecondary }]}>{ts.description}</Text>
          {ts.status === 'LOGGED' ? (
            <PrimaryButton
              label="Approve Entry"
              compact
              leftIcon="Check"
              onPress={() => {
                approveTimesheet(ts.id);
                showToast('Timesheet Approved', `${ts.hours}h billable entry approved.`, 'success');
              }}
            />
          ) : null}
        </DataCard>
      ))}

      <BottomSheet visible={open} title="Log Billable Hours" subtitle="Validated with Zod TimesheetSchema" onClose={() => setOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="clientProject" label="Client & Project" />
          <FormField control={control} name="hours" label="Hours Worked (max 24)" keyboardType="decimal-pad" />
          <FormField control={control} name="ratePerHour" label="Billable Rate (USD/h)" keyboardType="numeric" />
          <FormField control={control} name="description" label="Work Summary" multiline />
          <Controller
            control={control}
            name="billable"
            render={({ field: { value, onChange } }) => (
              <View style={styles.rowBetween}>
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>Client Billable Entry</Text>
                <Switch value={value} onValueChange={onChange} trackColor={{ false: colors.border, true: colors.primary }} />
              </View>
            )}
          />
          <PrimaryButton label="Save Time Entry" leftIcon="Check" onPress={onSave} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  btnRow: { flexDirection: 'row', gap: 10 },
});
