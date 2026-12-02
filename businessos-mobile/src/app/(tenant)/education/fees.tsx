import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton } from '@/components/ui/Buttons';
import { DataCard, StatCard } from '@/components/ui/Cards';
import { SearchBar } from '@/components/ui/Inputs';
import { BottomSheet, SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useAuthStore } from '@/stores/auth.store';
import { useCampusStore } from '@/stores/campus.store';
import { useEducationStore } from '@/stores/education.store';
import { useUiStore } from '@/stores/ui.store';
import { Radii, Spacing, TouchTarget, Typography } from '@/theme/tokens';
import { IndustryType } from '@/types/domain';
import { formatCurrency, formatINR, triggerHaptic } from '@/utils/format';

type PayMode = 'UPI' | 'CARD' | 'CASH' | 'NET_BANKING' | 'CHEQUE';

interface NormalizedFeeAccount {
  id: string;
  studentName: string;
  rollNo: string;
  subtitle: string;
  totalDue: number;
  paidAmount: number;
  balance: number;
  status: 'PAID' | 'PARTIAL' | 'PENDING' | 'OVERDUE';
}

export default function FeesScreen() {
  const { colors } = useAppTheme();
  const activeIndustry = useAuthStore((s) => s.activeIndustry);
  const tenants = useAuthStore((s) => s.tenants);
  const activeTenantId = useAuthStore((s) => s.activeTenantId);
  const activeTenant = useMemo(() => tenants.find((t) => t.id === activeTenantId), [tenants, activeTenantId]);

  const isCollege = activeIndustry === IndustryType.RESIDENTIAL_COLLEGE;
  const currency = isCollege ? 'INR' : (activeTenant?.currency ?? 'USD');
  const fmt = (val: number) => (currency === 'INR' ? formatINR(val) : formatCurrency(val, currency));

  // Residential College Store (INR)
  const campusStudents = useCampusStore((s) => s.students);
  const feeTransactions = useCampusStore((s) => s.feeTransactions);
  const recordCampusFeePayment = useCampusStore((s) => s.recordFeePayment);

  // K-12 Store (USD)
  const schoolAccounts = useEducationStore((s) => s.feeAccounts);
  const recordSchoolFeePayment = useEducationStore((s) => s.recordFeePayment);
  const showToast = useUiStore((s) => s.showToast);

  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<'ACCOUNTS' | 'RECEIPTS'>('ACCOUNTS');
  const [selected, setSelected] = useState<NormalizedFeeAccount | null>(null);
  const [amountText, setAmountText] = useState('');
  const [feeHeadLabel, setFeeHeadLabel] = useState('Tuition & Hostel Fee');
  const [payMode, setPayMode] = useState<PayMode>('UPI');
  const [refText, setRefText] = useState('');

  const accounts = useMemo<NormalizedFeeAccount[]>(() => {
    if (isCollege) {
      return campusStudents.map((s) => ({
        id: s.id,
        studentName: s.name,
        rollNo: s.rollNo,
        subtitle: `${s.stream} • ${s.isHosteller ? s.buildingName || 'Hosteller' : 'Day Scholar'}`,
        totalDue: s.totalFeesINR,
        paidAmount: s.feesPaidINR,
        balance: Math.max(0, s.totalFeesINR - s.feesPaidINR),
        status: s.feesPaidINR >= s.totalFeesINR ? 'PAID' : s.feeStatus,
      }));
    }
    return schoolAccounts.map((a) => ({
      id: a.id,
      studentName: a.studentName,
      rollNo: a.rollNo,
      subtitle: `${a.term} • ${a.parentName}`,
      totalDue: a.totalBilled,
      paidAmount: a.paidAmount,
      balance: a.outstandingBalance,
      status: a.status,
    }));
  }, [isCollege, campusStudents, schoolAccounts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return accounts.slice(0, 50);
    return accounts
      .filter((a) => a.studentName.toLowerCase().includes(q) || a.rollNo.toLowerCase().includes(q) || a.subtitle.toLowerCase().includes(q))
      .slice(0, 50);
  }, [accounts, query]);

  const stats = useMemo(() => {
    const collected = accounts.reduce((s, a) => s + a.paidAmount, 0);
    const outstanding = accounts.reduce((s, a) => s + a.balance, 0);
    const overdue = accounts.filter((a) => a.status === 'OVERDUE').length;
    return { collected, outstanding, overdue };
  }, [accounts]);

  const receiptSeqRef = React.useRef(101);

  const handleOpenCollect = (acc: NormalizedFeeAccount) => {
    setSelected(acc);
    setAmountText(String(acc.balance));
    const seq = String(receiptSeqRef.current++).padStart(4, '0');
    setRefText(isCollege ? `UTR-${seq}` : `RCP-${seq}`);
  };

  const handleCollect = () => {
    if (!selected) return;
    const amt = Number(amountText);
    if (!Number.isFinite(amt) || amt <= 0) {
      showToast('Invalid amount', 'Enter a positive fee amount.', 'error');
      return;
    }
    if (isCollege) {
      const seq = String(receiptSeqRef.current++).padStart(4, '0');
      const receipt = refText.trim() || `RCP-${seq}`;
      recordCampusFeePayment(selected.id, feeHeadLabel || 'Tuition & Hostel Fee', amt, payMode, receipt);
      triggerHaptic();
      showToast('INR Receipt Issued', `${fmt(amt)} recorded for ${selected.studentName} (${receipt}).`, 'success');
    } else {
      recordSchoolFeePayment(selected.id, amt);
      triggerHaptic();
      showToast('Payment recorded', `${fmt(amt)} received from ${selected.studentName}.`, 'success');
    }
    setSelected(null);
  };

  return (
    <ScreenShell
      title={isCollege ? 'Fee Collection & INR Receipts' : 'Fee Ledger & Collections'}
      subtitle={
        isCollege
          ? `Student Billing, Split Modes & Digital INR Receipts (${currency})`
          : `Student accounts, installments & receipts (${currency})`
      }
      showBack
    >
      <SimulatedBanner
        text={
          isCollege
            ? `Active Currency: ${currency} (₹) — Nalanda Residential College Bursar Counter`
            : `Active Currency: ${currency} — Beacon Academy Fee Counter`
        }
      />

      <View style={styles.kpiRow}>
        <View style={{ flex: 1 }}>
          <StatCard label="Collected" value={fmt(stats.collected)} trend="Session total" trendTone="success" icon="Wallet" />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard
            label="Pending"
            value={fmt(stats.outstanding)}
            trend={`${stats.overdue} overdue`}
            trendTone="danger"
            icon="AlertCircle"
          />
        </View>
      </View>

      {isCollege ? (
        <SegmentedControl
          options={[
            { key: 'ACCOUNTS', label: `Fee Accounts (${accounts.length})` },
            { key: 'RECEIPTS', label: `Receipts (${feeTransactions.length})` },
          ]}
          value={viewMode}
          onChange={(v) => setViewMode(v as 'ACCOUNTS' | 'RECEIPTS')}
        />
      ) : null}

      <SearchBar value={query} onChangeText={setQuery} placeholder="Search scholar, roll no or stream..." />

      {viewMode === 'ACCOUNTS' ? (
        <View style={{ gap: Spacing.sm }}>
          {filtered.map((acc) => (
            <DataCard key={acc.id} style={{ gap: Spacing.xs }}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={[Typography.h3, { color: colors.text }]}>{acc.studentName}</Text>
                  <Text style={[Typography.caption, { color: colors.textMuted }]}>
                    {acc.rollNo} • {acc.subtitle}
                  </Text>
                </View>
                <StatusBadge
                  label={acc.status}
                  tone={acc.status === 'PAID' ? 'success' : acc.status === 'OVERDUE' ? 'danger' : 'warning'}
                />
              </View>

              <View style={styles.rowBetween}>
                <View>
                  <Text style={[Typography.caption, { color: colors.textMuted }]}>Billed / Paid</Text>
                  <Text style={[Typography.bodyMedium, { color: colors.text }]}>
                    {fmt(acc.paidAmount)} / {fmt(acc.totalDue)}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[Typography.caption, { color: colors.textMuted }]}>Balance Due</Text>
                  <Text
                    style={[
                      Typography.h3,
                      { color: acc.balance > 0 ? colors.danger : colors.success },
                    ]}
                  >
                    {fmt(acc.balance)}
                  </Text>
                </View>
              </View>

              {acc.balance > 0 ? (
                <PrimaryButton
                  label={`Collect ${fmt(acc.balance)} (${currency})`}
                  compact
                  leftIcon="IndianRupee"
                  onPress={() => handleOpenCollect(acc)}
                />
              ) : null}
            </DataCard>
          ))}
        </View>
      ) : (
        <View style={{ gap: Spacing.sm }}>
          {feeTransactions.map((txn) => (
            <DataCard key={txn.id} style={{ gap: 4 }}>
              <View style={styles.rowBetween}>
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>
                  {txn.receiptNo ?? txn.id} — {txn.studentName}
                </Text>
                <StatusBadge
                  label={txn.status}
                  tone={txn.status === 'PAID' ? 'success' : txn.status === 'OVERDUE' ? 'danger' : 'warning'}
                />
              </View>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {txn.rollNo} • {txn.feeType} • {txn.semester}
              </Text>
              <View style={styles.rowBetween}>
                <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                  Mode: {txn.mode ?? 'Pending'} {txn.paidDate ? `• ${txn.paidDate}` : ''}
                </Text>
                <Text style={[Typography.bodyMedium, { color: colors.primary }]}>
                  {formatINR(txn.paidAmountINR)}
                </Text>
              </View>
            </DataCard>
          ))}
        </View>
      )}

      <BottomSheet
        visible={Boolean(selected)}
        title={`Collect Fee — ${selected?.studentName ?? ''}`}
        subtitle={
          selected
            ? `${selected.rollNo} • Pending Balance ${fmt(selected.balance)} (${currency})`
            : undefined
        }
        onClose={() => setSelected(null)}
      >
        <View style={{ gap: Spacing.md }}>
          {isCollege ? (
            <View style={{ gap: 6 }}>
              <Text style={[Typography.caption, { color: colors.textSecondary, fontWeight: '700' }]}>
                Fee Head
              </Text>
              <View style={styles.chipRow}>
                {(['Tuition & Hostel Fee', 'Tuition Fee', 'Hostel & Mess', 'Exam Fee'] as const).map((lbl) => {
                  const active = feeHeadLabel === lbl;
                  return (
                    <TouchableOpacity
                      key={lbl}
                      onPress={() => setFeeHeadLabel(lbl)}
                      style={[
                        styles.modeChip,
                        {
                          backgroundColor: active ? colors.primary : colors.surfaceSubtle,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '700', color: active ? '#FFFFFF' : colors.text }}>
                        {lbl}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ) : null}

          <View style={{ gap: 6 }}>
            <Text style={[Typography.caption, { color: colors.textSecondary, fontWeight: '700' }]}>
              Amount ({currency})
            </Text>
            <TextInput
              value={amountText}
              onChangeText={setAmountText}
              keyboardType="numeric"
              style={[
                styles.inputBox,
                {
                  borderColor: colors.border,
                  backgroundColor: colors.surfaceSubtle,
                  color: colors.text,
                },
              ]}
            />
          </View>

          {isCollege ? (
            <>
              <View style={{ gap: 6 }}>
                <Text style={[Typography.caption, { color: colors.textSecondary, fontWeight: '700' }]}>
                  Payment Mode
                </Text>
                <View style={styles.chipRow}>
                  {(['UPI', 'NET_BANKING', 'CARD', 'CASH', 'CHEQUE'] as const).map((m) => {
                    const active = payMode === m;
                    return (
                      <TouchableOpacity
                        key={m}
                        onPress={() => setPayMode(m)}
                        style={[
                          styles.modeChip,
                          {
                            backgroundColor: active ? colors.primary : colors.surfaceSubtle,
                            borderColor: active ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <Text style={{ fontSize: 11, fontWeight: '700', color: active ? '#FFFFFF' : colors.text }}>
                          {m.replace('_', ' ')}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={{ gap: 6 }}>
                <Text style={[Typography.caption, { color: colors.textSecondary, fontWeight: '700' }]}>
                  Receipt / UTR Reference
                </Text>
                <TextInput
                  value={refText}
                  onChangeText={setRefText}
                  placeholder="UTR / Cheque / Receipt Ref"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.inputBox,
                    {
                      borderColor: colors.border,
                      backgroundColor: colors.surfaceSubtle,
                      color: colors.text,
                    },
                  ]}
                />
              </View>
            </>
          ) : null}

          <PrimaryButton
            label={isCollege ? `Issue Digital ${currency} Receipt` : `Confirm ${currency} Receipt`}
            leftIcon="CheckCircle"
            onPress={handleCollect}
          />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  kpiRow: { flexDirection: 'row', gap: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  modeChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: Radii.sm, borderWidth: 1 },
  inputBox: {
    borderWidth: 1,
    borderRadius: Radii.md,
    minHeight: TouchTarget.buttonHeight,
    paddingHorizontal: Spacing.md,
    ...Typography.bodyMedium,
  },
});
