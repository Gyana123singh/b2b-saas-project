import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { FloatingActionButton, PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { FormField, SelectField } from '@/components/ui/Inputs';
import { BottomSheet } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { ReservationSchema } from '@/schemas/validation';
import { useVerticalsStore } from '@/stores/verticals.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';

type ResForm = z.infer<typeof ReservationSchema>;

export default function RestaurantReservationsScreen() {
  const { colors } = useAppTheme();
  const tables = useVerticalsStore((s) => s.tables);
  const reservations = useVerticalsStore((s) => s.reservations);
  const addReservation = useVerticalsStore((s) => s.addReservation);
  const updateReservationStatus = useVerticalsStore((s) => s.updateReservationStatus);
  const showToast = useUiStore((s) => s.showToast);

  const [open, setOpen] = useState(false);

  const { control, handleSubmit, reset } = useForm<ResForm>({
    resolver: zodResolver(ReservationSchema),
    defaultValues: { guestName: '', phone: '', partySize: '4', tableId: tables[0]?.id ?? '', timeSlot: '08:00 PM', notes: '' },
  });

  const onSave = handleSubmit((vals) => {
    addReservation({
      guestName: vals.guestName,
      phone: vals.phone,
      partySize: Number(vals.partySize),
      tableId: vals.tableId,
      timeSlot: vals.timeSlot,
      notes: vals.notes,
    });
    showToast('Reservation Confirmed', `${vals.guestName} (${vals.partySize} covers) at ${vals.timeSlot}.`, 'success');
    reset();
    setOpen(false);
  });

  return (
    <ScreenShell
      title="Table Reservations"
      subtitle="Hostess Stand Bookings & Guest Seating"
      showBack
      floatingSlot={<FloatingActionButton icon="Plus" label="Book Table" onPress={() => setOpen(true)} />}
    >
      <SimulatedBanner text="Confirm Guest Arrivals & Seat Parties in 1 Tap" />

      {reservations.map((res) => {
        const tbl = tables.find((t) => t.id === res.tableId);
        return (
          <DataCard key={res.id} style={{ gap: Spacing.xs }}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={[Typography.h3, { color: colors.text }]}>{res.guestName}</Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  {res.partySize} Guests • {res.timeSlot} • Table {tbl?.tableNo ?? 'TBD'}
                </Text>
              </View>
              <StatusBadge
                label={res.status}
                tone={res.status === 'SEATED' ? 'success' : res.status === 'CANCELLED' ? 'danger' : 'info'}
              />
            </View>
            {res.notes ? <Text style={[Typography.body, { color: colors.textSecondary }]}>{res.notes}</Text> : null}
            {res.status === 'CONFIRMED' ? (
              <View style={styles.btnRow}>
                <View style={{ flex: 1 }}>
                  <PrimaryButton
                    label="Seat Guests"
                    compact
                    onPress={() => {
                      updateReservationStatus(res.id, 'SEATED');
                      showToast('Party Seated', res.guestName, 'success');
                    }}
                  />
                </View>
                <SecondaryButton
                  label="Cancel"
                  compact
                  onPress={() => {
                    updateReservationStatus(res.id, 'CANCELLED');
                    showToast('Cancelled', res.guestName, 'warning');
                  }}
                />
              </View>
            ) : null}
          </DataCard>
        );
      })}

      <BottomSheet visible={open} title="New Table Reservation" subtitle="Validated with Zod ReservationSchema" onClose={() => setOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="guestName" label="Guest Name" />
          <FormField control={control} name="phone" label="Phone" keyboardType="phone-pad" />
          <FormField control={control} name="partySize" label="Party Size" keyboardType="numeric" />
          <SelectField
            control={control}
            name="tableId"
            label="Assign Table"
            options={tables.map((t) => ({ label: `${t.tableNo} (${t.seats} seats • ${t.zone})`, value: t.id }))}
          />
          <FormField control={control} name="timeSlot" label="Reservation Time" placeholder="07:30 PM" />
          <FormField control={control} name="notes" label="Special Notes (Optional)" />
          <PrimaryButton label="Confirm Booking" onPress={onSave} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
});
