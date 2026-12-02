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
import { SiteVisitSchema } from '@/schemas/validation';
import { useVerticalsStore } from '@/stores/verticals.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';

type VisitForm = z.infer<typeof SiteVisitSchema>;

export default function RealEstateSiteVisitsScreen() {
  const { colors } = useAppTheme();
  const properties = useVerticalsStore((s) => s.properties);
  const siteVisits = useVerticalsStore((s) => s.siteVisits);
  const bookSiteVisit = useVerticalsStore((s) => s.bookSiteVisit);
  const updateSiteVisitStatus = useVerticalsStore((s) => s.updateSiteVisitStatus);
  const showToast = useUiStore((s) => s.showToast);

  const [open, setOpen] = useState(false);

  const { control, handleSubmit, reset } = useForm<VisitForm>({
    resolver: zodResolver(SiteVisitSchema),
    defaultValues: { propertyId: properties[0]?.id ?? '', clientName: '', brokerName: 'Alex Chen', dateTime: 'Nov 29 • 03:00 PM', notes: '' },
  });

  const onBook = handleSubmit((vals) => {
    bookSiteVisit(vals);
    showToast('Tour Scheduled', `Booked site visit for ${vals.clientName}.`, 'success');
    reset();
    setOpen(false);
  });

  return (
    <ScreenShell
      title="Field Site Visits"
      subtitle="Mobile Guided Tours & Inspection Notes"
      showBack
      floatingSlot={<FloatingActionButton icon="Compass" label="Book Tour" onPress={() => setOpen(true)} />}
    >
      <SimulatedBanner text="Confirm Buyer Arrivals & Complete Walkthrough Reports in Field" />

      {siteVisits.map((sv) => (
        <DataCard key={sv.id} style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{sv.propertyTitle}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                Client: {sv.clientName} • Agent: {sv.brokerName} • {sv.dateTime}
              </Text>
            </View>
            <StatusBadge
              label={sv.status}
              tone={sv.status === 'COMPLETED' ? 'success' : sv.status === 'CONFIRMED' ? 'info' : 'warning'}
            />
          </View>
          {sv.notes ? <Text style={[Typography.body, { color: colors.textSecondary }]}>{sv.notes}</Text> : null}
          {sv.status !== 'COMPLETED' ? (
            <View style={styles.btnRow}>
              {sv.status === 'SCHEDULED' ? (
                <View style={{ flex: 1 }}>
                  <SecondaryButton
                    label="Confirm Tour"
                    compact
                    onPress={() => {
                      updateSiteVisitStatus(sv.id, 'CONFIRMED');
                      showToast('Tour Confirmed', sv.clientName, 'info');
                    }}
                  />
                </View>
              ) : null}
              <View style={{ flex: 1 }}>
                <PrimaryButton
                  label="Mark Completed"
                  compact
                  onPress={() => {
                    updateSiteVisitStatus(sv.id, 'COMPLETED');
                    showToast('Walkthrough Completed', sv.propertyTitle, 'success');
                  }}
                />
              </View>
            </View>
          ) : null}
        </DataCard>
      ))}

      <BottomSheet visible={open} title="Schedule Field Site Visit" onClose={() => setOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <SelectField
            control={control}
            name="propertyId"
            label="Property Asset"
            options={properties.map((p) => ({ label: p.title, value: p.id }))}
          />
          <FormField control={control} name="clientName" label="Client / Buyer Name" />
          <FormField control={control} name="brokerName" label="Lead Broker" />
          <FormField control={control} name="dateTime" label="Date & Time Slot" />
          <FormField control={control} name="notes" label="Access / Tour Notes" multiline />
          <PrimaryButton label="Schedule Tour" onPress={onBook} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
});
