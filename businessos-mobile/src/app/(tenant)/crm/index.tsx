import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { FloatingActionButton, PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard, KanbanCard, ListItem } from '@/components/ui/Cards';
import { EmptyState } from '@/components/ui/Feedback';
import { FormField, SearchBar, SelectField } from '@/components/ui/Inputs';
import { BottomSheet, SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { ILeadItem } from '@/mocks/platform';
import { LeadSchema } from '@/schemas/validation';
import { usePlatformStore } from '@/stores/platform.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';
import { formatCurrency } from '@/utils/format';

type LeadValues = z.infer<typeof LeadSchema>;

const STAGES: ILeadItem['status'][] = ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'WON'];

export default function CrmLeadsScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const leads = usePlatformStore((s) => s.leads);
  const addLead = usePlatformStore((s) => s.addLead);
  const updateLeadStatus = usePlatformStore((s) => s.updateLeadStatus);
  const addLeadNote = usePlatformStore((s) => s.addLeadNote);
  const convertLeadToDeal = usePlatformStore((s) => s.convertLeadToDeal);
  const deleteLead = usePlatformStore((s) => s.deleteLead);
  const showToast = useUiStore((s) => s.showToast);

  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<'LIST' | 'KANBAN'>('LIST');
  const [stageFilter, setStageFilter] = useState<'ALL' | ILeadItem['status']>('ALL');
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<ILeadItem | null>(null);
  const [noteInput, setNoteInput] = useState('');

  const { control, handleSubmit, reset } = useForm<LeadValues>({
    resolver: zodResolver(LeadSchema),
    defaultValues: {
      name: '',
      company: '',
      email: '',
      phone: '',
      value: '25000',
      source: 'Website',
      priority: 'HIGH',
    },
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return leads.filter((l) => {
      const matchStage = viewMode === 'KANBAN' || stageFilter === 'ALL' || l.status === stageFilter;
      const matchQ =
        !q ||
        l.name.toLowerCase().includes(q) ||
        l.company.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q);
      return matchStage && matchQ;
    });
  }, [leads, viewMode, stageFilter, query]);

  const currentLead = useMemo(
    () => (selectedLead ? leads.find((l) => l.id === selectedLead.id) ?? selectedLead : null),
    [selectedLead, leads],
  );

  const onCreate = handleSubmit((vals) => {
    addLead({
      name: vals.name,
      company: vals.company,
      email: vals.email,
      phone: vals.phone,
      value: Number(vals.value),
      source: vals.source,
      priority: vals.priority,
    });
    showToast('Lead Captured', `${vals.name} (${vals.company}) added to pipeline.`, 'success');
    reset();
    setCreateOpen(false);
  });

  return (
    <ScreenShell
      title="CRM & Leads"
      subtitle="Unified Lead Capture, Stages & Deal Conversion"
      showBack
      floatingSlot={
        <FloatingActionButton icon="Plus" label="Add Lead" onPress={() => setCreateOpen(true)} />
      }
    >
      <SimulatedBanner text="Shared CRM — Convert Qualified Leads Directly into Revenue Deals" />

      {/* Sub-module Pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {[
          { label: 'Deals Pipeline', route: '/(tenant)/crm/deals' },
          { label: 'Contacts', route: '/(tenant)/crm/contacts' },
          { label: 'Companies', route: '/(tenant)/crm/companies' },
          { label: 'Activities', route: '/(tenant)/crm/activities' },
        ].map((nav) => (
          <TouchableOpacity
            key={nav.route}
            onPress={() => router.push(nav.route as never)}
            style={[styles.subNavChip, { backgroundColor: colors.primarySoft, borderColor: colors.border }]}
          >
            <Text style={[Typography.caption, { color: colors.primary, fontWeight: '700' }]}>{nav.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <SearchBar value={query} onChangeText={setQuery} placeholder="Search lead name, account or email..." />

      <SegmentedControl
        options={[
          { key: 'LIST', label: 'Pipeline List' },
          { key: 'KANBAN', label: 'Stage Board' },
        ]}
        value={viewMode}
        onChange={(v) => setViewMode(v as 'LIST' | 'KANBAN')}
      />

      {viewMode === 'LIST' ? (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {(['ALL', ...STAGES] as const).map((st) => {
              const active = stageFilter === st;
              return (
                <TouchableOpacity
                  key={st}
                  onPress={() => setStageFilter(st)}
                  style={[
                    styles.filterPill,
                    {
                      backgroundColor: active ? colors.primary : colors.surfaceSubtle,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={[Typography.caption, { color: active ? '#FFFFFF' : colors.textSecondary, fontWeight: '700' }]}>
                    {st}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {filtered.length === 0 ? (
            <EmptyState
              title="No matching leads"
              description="Try another filter or tap Add Lead."
              icon="Sparkles"
            />
          ) : (
            filtered.map((lead) => (
              <ListItem
                key={lead.id}
                title={lead.name}
                subtitle={`${lead.company} • ${lead.source} • Owner: ${lead.owner}`}
                meta={`${formatCurrency(lead.value)} • Created ${lead.createdAt}`}
                badge={lead.status}
                badgeTone={lead.status === 'WON' ? 'success' : lead.priority === 'HIGH' ? 'warning' : 'info'}
                onPress={() => setSelectedLead(lead)}
              />
            ))
          )}
        </>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
          {STAGES.map((stage) => {
            const colLeads = filtered.filter((l) => l.status === stage);
            return (
              <View
                key={stage}
                style={[styles.kanbanCol, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
              >
                <View style={styles.colHeader}>
                  <Text style={[Typography.bodyMedium, { color: colors.text }]}>{stage}</Text>
                  <StatusBadge label={String(colLeads.length)} tone="neutral" showIcon={false} />
                </View>
                {colLeads.map((lead) => (
                  <KanbanCard
                    key={lead.id}
                    title={lead.company}
                    subtitle={lead.name}
                    amountOrTag={formatCurrency(lead.value)}
                    priority={lead.priority}
                    footerLeft={lead.source}
                    onPress={() => setSelectedLead(lead)}
                  />
                ))}
              </View>
            );
          })}
        </ScrollView>
      )}

      {/* Lead Inspector Sheet */}
      <BottomSheet
        visible={Boolean(currentLead)}
        title={currentLead?.name ?? 'Lead'}
        subtitle={currentLead ? `${currentLead.company} • ${formatCurrency(currentLead.value)}` : undefined}
        onClose={() => setSelectedLead(null)}
      >
        {currentLead ? (
          <View style={{ gap: Spacing.md }}>
            <DataCard style={{ gap: 6 }}>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>Email: {currentLead.email}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>Phone: {currentLead.phone}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>Owner: {currentLead.owner}</Text>
            </DataCard>

            <View style={{ gap: 8 }}>
              <Text style={[Typography.caption, { color: colors.textSecondary, fontWeight: '700' }]}>Move Stage</Text>
              <View style={styles.wrapRow}>
                {STAGES.map((s) => (
                  <TouchableOpacity
                    key={s}
                    onPress={() => {
                      updateLeadStatus(currentLead.id, s);
                      showToast('Lead Stage Updated', `${currentLead.name} -> ${s}.`);
                    }}
                    style={[
                      styles.filterPill,
                      {
                        backgroundColor: currentLead.status === s ? colors.primary : colors.surfaceSubtle,
                        borderColor: currentLead.status === s ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text style={[Typography.caption, { color: currentLead.status === s ? '#FFFFFF' : colors.text }]}>
                      {s}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={{ gap: 8 }}>
              <Text style={[Typography.caption, { color: colors.textSecondary, fontWeight: '700' }]}>Call / Meeting Notes</Text>
              <View style={styles.noteInputRow}>
                <TextInput
                  value={noteInput}
                  onChangeText={setNoteInput}
                  placeholder="Add activity note..."
                  placeholderTextColor={colors.textMuted}
                  style={[styles.noteBox, { borderColor: colors.border, color: colors.text, backgroundColor: colors.surfaceSubtle }]}
                />
                <SecondaryButton
                  label="Add"
                  compact
                  onPress={() => {
                    if (!noteInput.trim()) return;
                    addLeadNote(currentLead.id, noteInput.trim());
                    setNoteInput('');
                    showToast('Note Added', 'Saved to lead timeline.', 'success');
                  }}
                />
              </View>
              {currentLead.notes.map((n, idx) => (
                <Text key={idx} style={[Typography.caption, { color: colors.textSecondary }]}>
                  • {n}
                </Text>
              ))}
            </View>

            <PrimaryButton
              label="Convert Lead to Deal"
              leftIcon="DollarSign"
              onPress={() => {
                convertLeadToDeal(currentLead.id);
                setSelectedLead(null);
                showToast('Converted to Deal', `${currentLead.company} deal added to pipeline.`, 'success');
              }}
            />
            <SecondaryButton
              label="Delete Lead"
              leftIcon="Trash2"
              onPress={() => {
                deleteLead(currentLead.id);
                setSelectedLead(null);
                showToast('Lead Deleted', 'Removed from CRM list.');
              }}
            />
          </View>
        ) : null}
      </BottomSheet>

      {/* Add Lead Sheet */}
      <BottomSheet
        visible={createOpen}
        title="Add New CRM Lead"
        subtitle="Validated with Zod LeadSchema"
        onClose={() => setCreateOpen(false)}
      >
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="name" label="Contact Name" placeholder="e.g. Hannah Abbott" />
          <FormField control={control} name="company" label="Company / Account" placeholder="e.g. Summit Ventures" />
          <FormField control={control} name="email" label="Work Email" keyboardType="email-address" autoCapitalize="none" />
          <FormField control={control} name="phone" label="Phone Number" keyboardType="phone-pad" placeholder="+1 555 019 8822" />
          <FormField control={control} name="value" label="Estimated Value (USD)" keyboardType="numeric" />
          <SelectField
            control={control}
            name="source"
            label="Acquisition Source"
            options={[
              { label: 'Website', value: 'Website' },
              { label: 'Referral', value: 'Referral' },
              { label: 'Partner', value: 'Partner' },
              { label: 'Outbound', value: 'Outbound' },
              { label: 'Social', value: 'Social' },
            ]}
          />
          <SelectField
            control={control}
            name="priority"
            label="Priority Tier"
            options={[
              { label: 'HIGH', value: 'HIGH' },
              { label: 'MEDIUM', value: 'MEDIUM' },
              { label: 'LOW', value: 'LOW' },
            ]}
          />
          <PrimaryButton label="Save Lead" leftIcon="Check" onPress={onCreate} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  subNavChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  kanbanCol: {
    width: 260,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
  },
  colHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  noteInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  noteBox: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 14,
  },
});
