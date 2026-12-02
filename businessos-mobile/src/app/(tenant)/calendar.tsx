import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { FloatingActionButton, IconButton, PrimaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { EmptyState } from '@/components/ui/Feedback';
import { DatePickerField, FormField, SelectField } from '@/components/ui/Inputs';
import { BottomSheet, SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { CalendarEventSchema } from '@/schemas/validation';
import { usePlatformStore } from '@/stores/platform.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';

type EventForm = z.infer<typeof CalendarEventSchema>;

export default function TenantCalendarScreen() {
  const { colors } = useAppTheme();
  const events = usePlatformStore((s) => s.events);
  const addCalendarEvent = usePlatformStore((s) => s.addCalendarEvent);
  const deleteCalendarEvent = usePlatformStore((s) => s.deleteCalendarEvent);
  const showToast = useUiStore((s) => s.showToast);

  const [mode, setMode] = useState<'AGENDA' | 'WEEK' | 'MONTH'>('AGENDA');
  const [selectedDay, setSelectedDay] = useState<string>('ALL');
  const [open, setOpen] = useState(false);

  const { control, handleSubmit, reset } = useForm<EventForm>({
    resolver: zodResolver(CalendarEventSchema),
    defaultValues: {
      title: '',
      type: 'MEETING',
      date: '2026-11-28',
      time: '10:00 AM',
      location: '',
      notes: '',
    },
  });

  const uniqueDates = useMemo(() => {
    const dates = Array.from(new Set(events.map((e) => e.date))).sort();
    return dates;
  }, [events]);

  const filtered = useMemo(() => {
    const sorted = [...events].sort((a, b) => a.date.localeCompare(b.date));
    if (selectedDay === 'ALL') return sorted;
    return sorted.filter((e) => e.date === selectedDay);
  }, [events, selectedDay]);

  const onSave = handleSubmit((vals) => {
    addCalendarEvent(vals);
    showToast('Event Scheduled', `${vals.title} on ${vals.date} at ${vals.time}.`, 'success');
    reset();
    setOpen(false);
  });

  return (
    <ScreenShell
      title="Calendar & Events"
      subtitle="Meetings, Campus Visits & Milestone Deadlines"
      showBack
      floatingSlot={<FloatingActionButton icon="Plus" label="Schedule Event" onPress={() => setOpen(true)} />}
    >
      <SimulatedBanner text="Unified Team Calendar with Local Date Picker Support" />

      <SegmentedControl
        options={[
          { key: 'AGENDA', label: 'Agenda' },
          { key: 'WEEK', label: 'Week Strip' },
          { key: 'MONTH', label: 'Month Grid' },
        ]}
        value={mode}
        onChange={(v) => setMode(v as 'AGENDA' | 'WEEK' | 'MONTH')}
      />

      {mode !== 'AGENDA' ? (
        <DataCard style={{ gap: Spacing.sm }}>
          <Text style={[Typography.bodyMedium, { color: colors.text }]}>
            November – December 2026 Dates with Events
          </Text>
          <View style={styles.dateGrid}>
            <TouchableOpacity
              onPress={() => setSelectedDay('ALL')}
              style={[
                styles.datePill,
                {
                  backgroundColor: selectedDay === 'ALL' ? colors.primary : colors.surfaceSubtle,
                  borderColor: selectedDay === 'ALL' ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={[Typography.caption, { color: selectedDay === 'ALL' ? '#FFFFFF' : colors.text }]}>
                All ({events.length})
              </Text>
            </TouchableOpacity>
            {uniqueDates.map((d) => {
              const active = selectedDay === d;
              return (
                <TouchableOpacity
                  key={d}
                  onPress={() => setSelectedDay(d)}
                  style={[
                    styles.datePill,
                    {
                      backgroundColor: active ? colors.primary : colors.surfaceSubtle,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={[Typography.caption, { color: active ? '#FFFFFF' : colors.text }]}>{d}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </DataCard>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState title="No Events Scheduled" description="Tap Schedule Event to add one." icon="Calendar" />
      ) : (
        filtered.map((ev) => (
          <DataCard key={ev.id} style={{ gap: Spacing.xs }}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={[Typography.h3, { color: colors.text }]}>{ev.title}</Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  {ev.date} • {ev.time} • {ev.location}
                </Text>
              </View>
              <StatusBadge
                label={ev.type}
                tone={ev.type === 'DEADLINE' ? 'danger' : ev.type === 'VISIT' ? 'success' : 'info'}
              />
            </View>
            {ev.notes ? (
              <Text style={[Typography.body, { color: colors.textSecondary }]}>{ev.notes}</Text>
            ) : null}
            <View style={{ alignItems: 'flex-end' }}>
              <IconButton
                icon="Trash2"
                accessibilityLabel="Delete event"
                onPress={() => {
                  deleteCalendarEvent(ev.id);
                  showToast('Event Removed', ev.title);
                }}
              />
            </View>
          </DataCard>
        ))
      )}

      <BottomSheet visible={open} title="Schedule Calendar Event" onClose={() => setOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="title" label="Event Title" placeholder="e.g. Parent Orientation Sync" />
          <SelectField
            control={control}
            name="type"
            label="Category"
            options={[
              { label: 'MEETING', value: 'MEETING' },
              { label: 'CALL', value: 'CALL' },
              { label: 'VISIT', value: 'VISIT' },
              { label: 'DEADLINE', value: 'DEADLINE' },
              { label: 'SYNC', value: 'SYNC' },
            ]}
          />
          <Controller
            control={control}
            name="date"
            render={({ field: { value, onChange }, fieldState: { error } }) => (
              <DatePickerField label="Event Date" value={value} onChange={onChange} error={error?.message} />
            )}
          />
          <FormField control={control} name="time" label="Time Slot" placeholder="10:30 AM" />
          <FormField control={control} name="location" label="Room / Link / Site" placeholder="Conference Room B" />
          <FormField control={control} name="notes" label="Agenda Notes (Optional)" multiline />
          <PrimaryButton label="Save Event" leftIcon="Check" onPress={onSave} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  dateGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  datePill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
});
