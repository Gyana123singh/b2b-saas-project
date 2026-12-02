import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { Avatar, SimulatedBanner } from '@/components/ui/Badges';
import { FloatingActionButton, PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard, ListItem } from '@/components/ui/Cards';
import { FormField, SearchBar, SelectField } from '@/components/ui/Inputs';
import { BottomSheet } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { IContactItem } from '@/mocks/platform';
import { ContactSchema } from '@/schemas/validation';
import { usePlatformStore } from '@/stores/platform.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';

type ContactValues = z.infer<typeof ContactSchema>;

export default function CrmContactsScreen() {
  const { colors } = useAppTheme();
  const contacts = usePlatformStore((s) => s.contacts);
  const addContact = usePlatformStore((s) => s.addContact);
  const addContactNote = usePlatformStore((s) => s.addContactNote);
  const deleteContact = usePlatformStore((s) => s.deleteContact);
  const showToast = useUiStore((s) => s.showToast);

  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<IContactItem | null>(null);
  const [note, setNote] = useState('');

  const { control, handleSubmit, reset } = useForm<ContactValues>({
    resolver: zodResolver(ContactSchema),
    defaultValues: { name: '', company: '', title: '', email: '', phone: '', stage: 'LEAD' },
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(
      (c) => c.name.toLowerCase().includes(q) || c.company.toLowerCase().includes(q),
    );
  }, [contacts, query]);

  const currentContact = useMemo(
    () => (selected ? contacts.find((c) => c.id === selected.id) ?? selected : null),
    [selected, contacts],
  );

  const onAdd = handleSubmit((vals) => {
    addContact(vals);
    showToast('Contact Added', `${vals.name} saved to directory.`, 'success');
    reset();
    setOpen(false);
  });

  return (
    <ScreenShell
      title="Contacts Directory"
      subtitle={`${contacts.length} Stakeholders & Decision Makers`}
      showBack
      floatingSlot={<FloatingActionButton icon="Plus" label="Add Contact" onPress={() => setOpen(true)} />}
    >
      <SimulatedBanner text="Unified CRM Contact Records & Relationship Notes" />
      <SearchBar value={query} onChangeText={setQuery} placeholder="Search name or company..." />

      {filtered.map((c) => (
        <ListItem
          key={c.id}
          title={c.name}
          subtitle={`${c.title} • ${c.company}`}
          meta={`${c.email} • ${c.phone}`}
          badge={c.stage}
          badgeTone={c.stage === 'CHAMPION' ? 'success' : 'info'}
          left={<Avatar initials={c.name.slice(0, 2).toUpperCase()} size={40} />}
          onPress={() => setSelected(c)}
        />
      ))}

      <BottomSheet
        visible={Boolean(currentContact)}
        title={currentContact?.name ?? 'Contact'}
        subtitle={currentContact ? `${currentContact.title} @ ${currentContact.company}` : undefined}
        onClose={() => setSelected(null)}
      >
        {currentContact ? (
          <View style={{ gap: Spacing.md }}>
            <DataCard style={{ gap: 4 }}>
              <Text style={[Typography.body, { color: colors.text }]}>{currentContact.email}</Text>
              <Text style={[Typography.body, { color: colors.textSecondary }]}>{currentContact.phone}</Text>
            </DataCard>
            <View style={styles.row}>
              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder="Log stakeholder note..."
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { borderColor: colors.border, color: colors.text, backgroundColor: colors.surfaceSubtle }]}
              />
              <PrimaryButton
                label="Save"
                compact
                onPress={() => {
                  if (!note.trim()) return;
                  addContactNote(currentContact.id, note.trim());
                  setNote('');
                  showToast('Note Logged', 'Updated contact history.', 'success');
                }}
              />
            </View>
            {currentContact.notes.map((n, i) => (
              <Text key={i} style={[Typography.caption, { color: colors.textSecondary }]}>• {n}</Text>
            ))}
            <SecondaryButton
              label="Delete Contact"
              leftIcon="Trash2"
              onPress={() => {
                deleteContact(currentContact.id);
                setSelected(null);
                showToast('Contact Removed', currentContact.name);
              }}
            />
          </View>
        ) : null}
      </BottomSheet>

      <BottomSheet visible={open} title="New CRM Contact" onClose={() => setOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="name" label="Full Name" />
          <FormField control={control} name="company" label="Company" />
          <FormField control={control} name="title" label="Job Title" />
          <FormField control={control} name="email" label="Email" keyboardType="email-address" autoCapitalize="none" />
          <FormField control={control} name="phone" label="Phone" keyboardType="phone-pad" />
          <SelectField
            control={control}
            name="stage"
            label="Relationship Stage"
            options={[
              { label: 'LEAD', value: 'LEAD' },
              { label: 'CUSTOMER', value: 'CUSTOMER' },
              { label: 'CHAMPION', value: 'CHAMPION' },
              { label: 'PARTNER', value: 'PARTNER' },
            ]}
          />
          <PrimaryButton label="Save Contact" onPress={onAdd} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: { flex: 1, minHeight: 44, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12 },
});
