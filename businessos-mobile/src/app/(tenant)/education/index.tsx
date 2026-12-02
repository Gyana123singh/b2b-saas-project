import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton } from '@/components/ui/Buttons';
import { DataCard, ListItem, StatCard } from '@/components/ui/Cards';
import { LucideIcon } from '@/components/ui/LucideIcon';
import { TENANT_MODULE_DIRECTORY } from '@/config/navigation';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useEducationStore } from '@/stores/education.store';
import { Spacing, Typography } from '@/theme/tokens';
import { IndustryType } from '@/types/domain';
import { formatCurrency } from '@/utils/format';

export default function EducationHubScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const students = useEducationStore((s) => s.students);
  const teachers = useEducationStore((s) => s.teachers);
  const batches = useEducationStore((s) => s.batches);
  const feeAccounts = useEducationStore((s) => s.feeAccounts);
  const generatedCards = useEducationStore((s) => s.generatedCards);

  const eduModules = TENANT_MODULE_DIRECTORY[IndustryType.EDUCATION];
  const presentToday = students.filter((s) => s.todayStatus === 'P').length;
  const dueAmount = feeAccounts.reduce((a, f) => a + f.outstandingBalance, 0);

  return (
    <ScreenShell title="Education & Academics" subtitle="21-Module Campus Suite & Report Card Studio" showBack>
      <SimulatedBanner text="Education Vertical Hub — Priority Mobile Workflows & Role Portals" />

      <View style={styles.kpiRow}>
        <View style={{ flex: 1 }}>
          <StatCard label="Enrolled Students" value={`${students.length}`} trend={`${presentToday} present today`} trendTone="success" icon="Users" />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard label="Tuition Balance" value={formatCurrency(dueAmount)} trend={`${feeAccounts.length} term ledgers`} trendTone="warning" icon="CreditCard" />
        </View>
      </View>

      <DataCard style={{ borderLeftWidth: 4, borderLeftColor: colors.primary, gap: Spacing.sm }}>
        <View style={styles.rowBetween}>
          <Text style={[Typography.h3, { color: colors.text }]}>Report Card Studio</Text>
          <StatusBadge label={`${generatedCards.length} ISSUED`} tone="primary" />
        </View>
        <Text style={[Typography.body, { color: colors.textSecondary }]}>
          Edit marksheets, choose 9 academic presets, upload logos/signatures, verify grades & preview mobile report cards.
        </Text>
        <PrimaryButton
          label="Open Report Card Builder"
          leftIcon="FileSpreadsheet"
          onPress={() => router.push('/(tenant)/education/report-card-builder' as never)}
        />
      </DataCard>

      <View style={styles.portalRow}>
        {[
          { label: 'Teacher Portal', route: '/(portals)/teacher', icon: 'GraduationCap' },
          { label: 'Parent Portal', route: '/(portals)/parent', icon: 'Home' },
          { label: 'Student Portal', route: '/(portals)/student', icon: 'BookOpen' },
        ].map((p) => (
          <TouchableOpacity
            key={p.route}
            onPress={() => router.push(p.route as never)}
            style={[styles.portalBtn, { backgroundColor: colors.primarySoft, borderColor: colors.border }]}
          >
            <LucideIcon name={p.icon} size={18} color={colors.primary} />
            <Text style={[Typography.caption, { color: colors.primary, fontWeight: '700' }]}>{p.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={[Typography.h3, { color: colors.text }]}>
        All Education Modules ({eduModules.length}) • {teachers.length} Faculty • {batches.length} Batches
      </Text>

      {eduModules.map((mod) => (
        <ListItem
          key={mod.id}
          title={mod.title}
          subtitle={mod.subtitle}
          badge={mod.badge}
          badgeTone="primary"
          left={
            <View style={[styles.iconBox, { backgroundColor: colors.primarySoft }]}>
              <LucideIcon name={mod.iconName} size={18} color={colors.primary} />
            </View>
          }
          onPress={() => router.push(mod.route as never)}
        />
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  kpiRow: { flexDirection: 'row', gap: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  portalRow: { flexDirection: 'row', gap: 8 },
  portalBtn: {
    flex: 1,
    minHeight: 54,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    padding: 8,
  },
  iconBox: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
