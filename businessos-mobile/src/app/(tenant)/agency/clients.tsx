import React, { useState } from 'react';
import { View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { Avatar, SimulatedBanner } from '@/components/ui/Badges';
import { FloatingActionButton, PrimaryButton } from '@/components/ui/Buttons';
import { ListItem } from '@/components/ui/Cards';
import { FormField } from '@/components/ui/Inputs';
import { BottomSheet } from '@/components/ui/Sheets';
import { ClientSchema } from '@/schemas/validation';
import { useVerticalsStore } from '@/stores/verticals.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing } from '@/theme/tokens';
import { formatCurrency } from '@/utils/format';

type ClientForm = z.infer<typeof ClientSchema>;

export default function AgencyClientsScreen() {
  const clients = useVerticalsStore((s) => s.clients);
  const addAgencyClient = useVerticalsStore((s) => s.addAgencyClient);
  const showToast = useUiStore((s) => s.showToast);

  const [open, setOpen] = useState(false);

  const { control, handleSubmit, reset } = useForm<ClientForm>({
    resolver: zodResolver(ClientSchema),
    defaultValues: { name: '', industry: '', monthlyRetainer: '15000', accountLead: 'Nathan Brooks', email: '' },
  });

  const onSave = handleSubmit((vals) => {
    addAgencyClient({ ...vals, monthlyRetainer: Number(vals.monthlyRetainer) });
    showToast('Client Added', `${vals.name} onboarded.`, 'success');
    reset();
    setOpen(false);
  });

  return (
    <ScreenShell
      title="Clients Directory"
      subtitle={`${clients.length} Active Retainer Accounts`}
      showBack
      floatingSlot={<FloatingActionButton icon="Plus" label="Add Client" onPress={() => setOpen(true)} />}
    >
      <SimulatedBanner text="Account Health Scoring, Leads & Monthly Retainer Tiers" />

      {clients.map((cli) => (
        <ListItem
          key={cli.id}
          title={cli.name}
          subtitle={`${cli.industry} • Lead: ${cli.accountLead} • ${cli.activeProjects} projects`}
          meta={`${cli.email} • ${formatCurrency(cli.monthlyRetainer)}/mo`}
          badge={cli.health.replace('_', ' ')}
          badgeTone={cli.health === 'EXCELLENT' ? 'success' : cli.health === 'GOOD' ? 'info' : 'danger'}
          left={<Avatar initials={cli.name.slice(0, 2).toUpperCase()} size={42} />}
          showChevron={false}
        />
      ))}

      <BottomSheet visible={open} title="Add Agency Client" subtitle="Validated with Zod ClientSchema" onClose={() => setOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="name" label="Client Brand Name" />
          <FormField control={control} name="industry" label="Industry Vertical" />
          <FormField control={control} name="monthlyRetainer" label="Monthly Retainer (USD)" keyboardType="numeric" />
          <FormField control={control} name="accountLead" label="Account Director" />
          <FormField control={control} name="email" label="Client Email" keyboardType="email-address" autoCapitalize="none" />
          <PrimaryButton label="Save Client" onPress={onSave} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}
