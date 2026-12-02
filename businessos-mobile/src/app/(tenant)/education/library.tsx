import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { FormField, SearchBar, SelectField } from '@/components/ui/Inputs';
import { BottomSheet, SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useEducationStore } from '@/stores/education.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';

const IssueSchema = z.object({
  bookId: z.string().min(1, 'Select a book'),
  borrowerName: z.string().trim().min(2, 'Student name required'),
  rollNo: z.string().trim().min(2, 'Roll number required'),
});

type IssueForm = z.infer<typeof IssueSchema>;

export default function EducationLibraryScreen() {
  const { colors } = useAppTheme();
  const books = useEducationStore((s) => s.books);
  const issuedBooks = useEducationStore((s) => s.issuedBooks);
  const issueLibraryBook = useEducationStore((s) => s.issueLibraryBook);
  const returnLibraryBook = useEducationStore((s) => s.returnLibraryBook);
  const showToast = useUiStore((s) => s.showToast);

  const [tab, setTab] = useState<'CATALOG' | 'ISSUED'>('CATALOG');
  const [query, setQuery] = useState('');
  const [issueOpen, setIssueOpen] = useState(false);

  const { control, handleSubmit, setValue, reset } = useForm<IssueForm>({
    resolver: zodResolver(IssueSchema),
    defaultValues: { bookId: books[0]?.id ?? '', borrowerName: '', rollNo: '' },
  });

  const filteredBooks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return books;
    return books.filter((b) => b.title.toLowerCase().includes(q) || b.isbn.toLowerCase().includes(q));
  }, [books, query]);

  const onIssue = handleSubmit((vals) => {
    issueLibraryBook(vals.bookId, vals.borrowerName, vals.rollNo);
    showToast('Book Issued', `Checked out to ${vals.borrowerName}.`, 'success');
    reset();
    setIssueOpen(false);
  });

  return (
    <ScreenShell
      title="Library Management"
      subtitle="ISBN Catalog, Lending & Return Ledger"
      showBack
      rightSlot={
        <PrimaryButton label="Issue Book" compact leftIcon="BookOpen" onPress={() => setIssueOpen(true)} />
      }
    >
      <SimulatedBanner text="Digital Library Lending Desk — Instant Copy Tracking" />

      <SegmentedControl
        options={[
          { key: 'CATALOG', label: `Catalog (${books.length})` },
          { key: 'ISSUED', label: `Active Loans (${issuedBooks.length})` },
        ]}
        value={tab}
        onChange={(v) => setTab(v as 'CATALOG' | 'ISSUED')}
      />

      {tab === 'CATALOG' ? (
        <>
          <SearchBar value={query} onChangeText={setQuery} placeholder="Search book title or ISBN..." />
          {filteredBooks.map((bk) => (
            <DataCard key={bk.id} style={{ gap: Spacing.xs }}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={[Typography.h3, { color: colors.text }]}>{bk.title}</Text>
                  <Text style={[Typography.caption, { color: colors.textMuted }]}>
                    {bk.author} • ISBN {bk.isbn}
                  </Text>
                </View>
                <StatusBadge
                  label={`${bk.copiesAvailable}/${bk.totalCopies} AVAIL`}
                  tone={bk.copiesAvailable > 2 ? 'success' : 'warning'}
                />
              </View>
              <SecondaryButton
                label="Quick Issue This Title"
                compact
                onPress={() => {
                  setValue('bookId', bk.id);
                  setIssueOpen(true);
                }}
              />
            </DataCard>
          ))}
        </>
      ) : (
        issuedBooks.map((iss) => (
          <DataCard key={iss.id} style={{ gap: Spacing.xs }}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>{iss.bookTitle}</Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  Borrower: {iss.borrowerName} ({iss.rollNo}) • Due {iss.dueDate}
                </Text>
              </View>
              <StatusBadge label={iss.isOverdue ? 'OVERDUE' : 'ISSUED'} tone={iss.isOverdue ? 'danger' : 'info'} />
            </View>
            <PrimaryButton
              label="Mark Book Returned"
              compact
              leftIcon="Check"
              onPress={() => {
                returnLibraryBook(iss.id);
                showToast('Book Returned', `${iss.bookTitle} checked back into shelves.`, 'success');
              }}
            />
          </DataCard>
        ))
      )}

      <BottomSheet visible={issueOpen} title="Issue Library Book" onClose={() => setIssueOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <SelectField
            control={control}
            name="bookId"
            label="Select Book"
            options={books.map((b) => ({ label: `${b.title} (${b.copiesAvailable} left)`, value: b.id }))}
          />
          <FormField control={control} name="borrowerName" label="Student Name" />
          <FormField control={control} name="rollNo" label="Roll No." placeholder="e.g. 10-A-01" />
          <PrimaryButton label="Confirm Checkout" onPress={onIssue} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
