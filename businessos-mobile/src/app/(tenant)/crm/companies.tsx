import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { Avatar, SimulatedBanner } from '@/components/ui/Badges';
import { FloatingActionButton, PrimaryButton } from '@/components/ui/Buttons';
import { ListItem } from '@/components/ui/Cards';
import { FormField, SearchBar, SelectField } from '@/components/ui/Inputs';
import { BottomSheet } from '@/components/ui/Sheets';
import { usePlatformStore } from '@/stores/platform.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing } from '@/theme/tokens';
import { formatCurrency } from '@/utils/format';

const CompanySchema = z.object({
  name: z.string().trim().min(2, 'Company name required'),
  domain: z.string().trim().min(3, 'Domain required'),
  industry: z.string().trim().min(2, 'Industry required'),
  tier: z.enum(['ENTERPRISE', 'MID_MARKET', 'GROWTH']),
  employees: z.string().trim().min(1, 'Headcount required'),
  arrValue: z.string().trim().refine((v) => !Number.isNaN(Number(v)) && Number(v) >= 0, 'Valid ARR required'),
  location: z.string().trim().min(2, 'Location required'),
});

type CompanyForm = z.infer<typeof CompanySchema>;

export default function CrmCompaniesScreen() {
  const companies = usePlatformStore((s) => s.companies);
  const addCompany = usePlatformStore((s) => s.addCompany);
  const showToast = useUiStore((s) => s.showToast);

  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const { control, handleSubmit, reset } = useForm<CompanyForm>({
    resolver: zodResolver(CompanySchema),
    defaultValues: { name: '', domain: '', industry: '', tier: 'GROWTH', employees: '120', arrValue: '42000', location: '' },
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return companies;
    return companies.filter((c) => c.name.toLowerCase().includes(q) || c.industry.toLowerCase().includes(q));
  }, [companies, query]);

  const onAdd = handleSubmit((vals) => {
    addCompany({ ...vals, arrValue: Number(vals.arrValue) });
    showToast('Company Added', `${vals.name} added to CRM accounts.`, 'success');
    reset();
    setOpen(false);
  });

  return (
    <ScreenShell
      title="Companies & Accounts"
      subtitle={`${companies.length} B2B Organizations`}
      showBack
      floatingSlot={<FloatingActionButton icon="Plus" label="Add Account" onPress={() => setOpen(true)} />}
    >
      <SimulatedBanner text="Account Hierarchies & Annual Recurring Value Tracking" />
      <SearchBar value={query} onChangeText={setQuery} placeholder="Search organization or sector..." />

      {filtered.map((cmp) => (
        <ListItem
          key={cmp.id}
          title={cmp.name}
          subtitle={`${cmp.industry} • ${cmp.employees} employees • ${cmp.location}`}
          meta={`${cmp.domain} • ARR ${formatCurrency(cmp.arrValue)}`}
          badge={cmp.tier.replace('_', ' ')}
          badgeTone={cmp.tier === 'ENTERPRISE' ? 'primary' : 'info'}
          left={<Avatar initials={cmp.name.slice(0, 2).toUpperCase()} size={40} />}
          showChevron={false}
        />
      ))}

      <BottomSheet visible={open} title="Add Company Account" onClose={() => setOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="name" label="Organization Name" />
          <FormField control={control} name="domain" label="Web Domain" placeholder="acme.com" autoCapitalize="none" />
          <FormField control={control} name="industry" label="Sector" />
          <SelectField
            control={control}
            name="tier"
            label="Account Tier"
            options={[
              { label: 'ENTERPRISE', value: 'ENTERPRISE' },
              { label: 'MID MARKET', value: 'MID_MARKET' },
              { label: 'GROWTH', value: 'GROWTH' },
            ]}
          />
          <FormField control={control} name="employees" label="Employees" />
          <FormField control={control} name="arrValue" label="Contract ARR (USD)" keyboardType="numeric" />
          <FormField control={control} name="location" label="HQ City" />
          <PrimaryButton label="Save Company" onPress={onAdd} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}
