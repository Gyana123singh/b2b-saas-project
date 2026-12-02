import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard, StatCard } from '@/components/ui/Cards';
import { SearchBar } from '@/components/ui/Inputs';
import { SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useAuthStore } from '@/stores/auth.store';
import { useCampusStore } from '@/stores/campus.store';
import { useEducationStore } from '@/stores/education.store';
import { Radii, Spacing, Typography } from '@/theme/tokens';
import { IndustryType } from '@/types/domain';
import { formatCurrency, formatINR } from '@/utils/format';

type StatusFilter = 'ALL' | 'OVERDUE' | 'PARTIAL' | 'PAID';

export default function FinancePortalScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();

  const activeIndustry = useAuthStore((s) => s.activeIndustry);
  const tenants = useAuthStore((s) => s.tenants);
  const activeTenantId = useAuthStore((s) => s.activeTenantId);
  const activeTenant = useMemo(() => tenants.find((t) => t.id === activeTenantId), [tenants, activeTenantId]);

  const isCollege = activeIndustry === IndustryType.RESIDENTIAL_COLLEGE;
  const currency = isCollege ? 'INR' : (activeTenant?.currency ?? 'USD');
  const fmt = (val: number) => (currency === 'INR' ? formatINR(val) : formatCurrency(val, currency));

  // Residential College State (500 Scholars INR Master Ledger)
  const campusStudents = useCampusStore((s) => s.students);
  const feeTransactions = useCampusStore((s) => s.feeTransactions);
  const complaints = useCampusStore((s) => s.complaints);

  // K-12 Education State (USD Accounts)
  const schoolAccounts = useEducationStore((s) => s.feeAccounts);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  const ledgerRows = useMemo(() => {
    if (isCollege) {
      return campusStudents.map((s) => ({
        id: s.id,
        name: s.name,
        rollNo: s.rollNo,
        groupLabel: `${s.stream} • ${s.isHosteller ? s.buildingName || 'Hosteller' : 'Day Scholar'}`,
        totalBilled: s.totalFeesINR,
        paidAmount: s.feesPaidINR,
        balance: Math.max(0, s.totalFeesINR - s.feesPaidINR),
        status: (s.feesPaidINR >= s.totalFeesINR ? 'PAID' : s.feeStatus) as 'PAID' | 'PARTIAL' | 'PENDING' | 'OVERDUE',
      }));
    }
    return schoolAccounts.map((acc) => ({
      id: acc.id,
      name: acc.studentName,
      rollNo: acc.rollNo,
      groupLabel: `${acc.term} • ${acc.parentName}`,
      totalBilled: acc.totalBilled,
      paidAmount: acc.paidAmount,
      balance: acc.outstandingBalance,
      status: acc.status as 'PAID' | 'PARTIAL' | 'PENDING' | 'OVERDUE',
    }));
  }, [isCollege, campusStudents, schoolAccounts]);

  const totals = useMemo(() => {
    const billed = ledgerRows.reduce((a, r) => a + r.totalBilled, 0);
    const collected = ledgerRows.reduce((a, r) => a + r.paidAmount, 0);
    const outstanding = ledgerRows.reduce((a, r) => a + r.balance, 0);
    const overdues = ledgerRows.filter((r) => r.status === 'OVERDUE' || r.balance > 0).length;
    const rate = billed > 0 ? Math.round((collected / billed) * 100) : 0;
    return { billed, collected, outstanding, overdues, rate };
  }, [ledgerRows]);

  const visibleRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ledgerRows
      .filter((r) => {
        if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
        if (!q) return true;
        return r.name.toLowerCase().includes(q) || r.rollNo.toLowerCase().includes(q) || r.groupLabel.toLowerCase().includes(q);
      })
      .slice(0, 40);
  }, [ledgerRows, statusFilter, query]);

  return (
    <ScreenShell
      title={isCollege ? 'College Bursar & Finance Hub' : 'School Accountant Portal'}
      subtitle={
        isCollege
          ? `${activeTenant?.name ?? 'Nalanda Residential College'} • INR (${currency}) Unified Ledger`
          : `${activeTenant?.name ?? 'Beacon Academy'} • Fee Collection & Ledgers (${currency})`
      }
      showBack
    >
      <SimulatedBanner
        text={
          isCollege
            ? `Bursar Live Ledger — ${campusStudents.length} Scholars, Hostel Maintenance Queue & INR Receipts`
            : `Accountant Hub — Track ${currency} invoices, fee schedules & overdue balances`
        }
      />

      <View style={styles.kpiRow}>
        <View style={{ flex: 1 }}>
          <StatCard
            label={`Collected (${currency})`}
            value={fmt(totals.collected)}
            trend={`${totals.rate}% realized`}
            trendTone={totals.rate >= 65 ? 'success' : 'warning'}
            icon="IndianRupee"
          />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard
            label={`Outstanding (${currency})`}
            value={fmt(totals.outstanding)}
            trend={`${totals.overdues} due accounts`}
            trendTone="danger"
            icon="AlertCircle"
          />
        </View>
      </View>

      {isCollege ? (
        <View style={styles.kpiRow}>
          <View style={{ flex: 1 }}>
            <StatCard
              label="Receipts Issued"
              value={String(feeTransactions.filter((t) => t.paidAmountINR > 0).length)}
              trend="UPI / Bank / Cash"
              trendTone="info"
              icon="Receipt"
            />
          </View>
          <View style={{ flex: 1 }}>
            <StatCard
              label="Hostel Repairs Queue"
              value={String(complaints.filter((c) => c.status !== 'CLOSED' && c.status !== 'RESOLVED').length)}
              trend="AP Sync Active"
              trendTone="warning"
              icon="Wrench"
            />
          </View>
        </View>
      ) : null}

      <View style={styles.actionRow}>
        <View style={{ flex: 1 }}>
          <PrimaryButton
            label={isCollege ? 'Collect Fee & Issue INR Receipt' : `Collect Fee (${currency})`}
            leftIcon="CreditCard"
            onPress={() => router.push('/(tenant)/education/fees' as never)}
          />
        </View>
        <View style={{ flex: 1 }}>
          <SecondaryButton
            label="Receipts Ledger"
            leftIcon="FileText"
            onPress={() => router.push('/(tenant)/education/fees' as never)}
          />
        </View>
      </View>

      <SearchBar
        value={query}
        onChangeText={setQuery}
        placeholder="Search scholar, roll no, stream or hostel..."
      />

      <SegmentedControl
        options={[
          { key: 'ALL', label: `All (${ledgerRows.length})` },
          { key: 'OVERDUE', label: 'Overdue' },
          { key: 'PARTIAL', label: 'Partial' },
          { key: 'PAID', label: 'Paid' },
        ]}
        value={statusFilter}
        onChange={(v) => setStatusFilter(v as StatusFilter)}
      />

      <Text style={[Typography.h3, { color: colors.text }]}>
        Student Financial Accounts ({visibleRows.length})
      </Text>

      <View style={{ gap: Spacing.sm }}>
        {visibleRows.map((row) => (
          <TouchableOpacity
            key={row.id}
            activeOpacity={0.8}
            onPress={() => router.push('/(tenant)/education/fees' as never)}
          >
            <DataCard style={{ gap: 6 }}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={[Typography.bodyMedium, { color: colors.text }]}>
                    {row.name} ({row.rollNo})
                  </Text>
                  <Text style={[Typography.caption, { color: colors.textMuted }]}>{row.groupLabel}</Text>
                </View>
                <StatusBadge
                  label={row.status}
                  tone={row.status === 'PAID' ? 'success' : row.status === 'OVERDUE' ? 'danger' : 'warning'}
                />
              </View>
              <View style={styles.rowBetween}>
                <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                  Paid {fmt(row.paidAmount)} / {fmt(row.totalBilled)}
                </Text>
                <Text
                  style={[
                    Typography.bodyMedium,
                    { color: row.balance > 0 ? colors.danger : colors.success },
                  ]}
                >
                  {row.balance > 0 ? `Due: ${fmt(row.balance)}` : 'Cleared'}
                </Text>
              </View>
            </DataCard>
          </TouchableOpacity>
        ))}
      </View>

      {isCollege && feeTransactions.length > 0 ? (
        <View style={{ gap: Spacing.sm, marginTop: Spacing.xs }}>
          <Text style={[Typography.h3, { color: colors.text }]}>Recent INR Receipts</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
            {feeTransactions.slice(0, 6).map((txn) => (
              <DataCard key={txn.id} style={[styles.receiptChip, { borderColor: colors.border }]}>
                <Text style={[Typography.caption, { color: colors.primary, fontWeight: '700' }]}>
                  {txn.receiptNo ?? txn.id}
                </Text>
                <Text style={[Typography.bodyMedium, { color: colors.text }]} numberOfLines={1}>
                  {txn.studentName}
                </Text>
                <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                  {formatINR(txn.paidAmountINR)} • {txn.mode ?? 'UPI'}
                </Text>
              </DataCard>
            ))}
          </ScrollView>
        </View>
      ) : null}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  kpiRow: { flexDirection: 'row', gap: 10 },
  actionRow: { flexDirection: 'row', gap: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  receiptChip: { width: 190, gap: 4, borderWidth: 1, borderRadius: Radii.md },
});
