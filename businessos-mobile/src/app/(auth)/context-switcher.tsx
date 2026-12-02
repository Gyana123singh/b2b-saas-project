import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowRight, Building2, GitBranch, KeyRound, Layers } from 'lucide-react-native';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useAuthStore } from '@/stores/auth.store';
import { ROLE_DEFINITIONS } from '@/config/roles';
import { INDUSTRY_COLORS, Typography } from '@/theme/tokens';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { ListItem } from '@/components/ui/Cards';
import {
  BranchSwitcher,
  IndustrySwitcher,
  RoleSwitcher,
  TenantSwitcher,
} from '@/components/navigation/Switchers';

export default function ContextSwitcherScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const tenants = useAuthStore((s) => s.tenants);
  const branches = useAuthStore((s) => s.branches);
  const activeTenantId = useAuthStore((s) => s.activeTenantId);
  const activeIndustry = useAuthStore((s) => s.activeIndustry);
  const activeBranchId = useAuthStore((s) => s.activeBranchId);
  const activeRoleId = useAuthStore((s) => s.activeRoleId);

  const [showTenant, setShowTenant] = useState(false);
  const [showIndustry, setShowIndustry] = useState(false);
  const [showBranch, setShowBranch] = useState(false);
  const [showRole, setShowRole] = useState(false);

  const tenant = tenants.find((t) => t.id === activeTenantId) ?? tenants[0];
  const branch = branches.find((b) => b.id === activeBranchId) ?? branches.find((b) => b.tenantId === tenant.id);
  const roleDef = ROLE_DEFINITIONS[activeRoleId];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={{ gap: 6, paddingTop: 10 }}>
          <Text style={[Typography.h1, { color: colors.text }]}>Workspace Context</Text>
          <Text style={[Typography.body, { color: colors.textSecondary }]}>
            Confirm your organization, industry vertical, branch & role before launching.
          </Text>
        </View>

        <View style={{ gap: 10 }}>
          <ListItem
            title="Organization / Tenant"
            subtitle={tenant?.name}
            left={<Building2 size={20} color={colors.primary} />}
            badge={tenant?.plan}
            badgeTone="primary"
            onPress={() => setShowTenant(true)}
          />
          <ListItem
            title="Industry Vertical"
            subtitle={INDUSTRY_COLORS[activeIndustry].label}
            left={<Layers size={20} color={colors.primary} />}
            badge={INDUSTRY_COLORS[activeIndustry].badge}
            badgeTone="info"
            onPress={() => setShowIndustry(true)}
          />
          <ListItem
            title="Active Branch / Campus"
            subtitle={branch ? `${branch.name} (${branch.code})` : 'All Branches'}
            left={<GitBranch size={20} color={colors.primary} />}
            onPress={() => setShowBranch(true)}
          />
          <ListItem
            title="Authorized Role"
            subtitle={roleDef?.label}
            left={<KeyRound size={20} color={colors.primary} />}
            badge={roleDef?.badge}
            badgeTone="success"
            onPress={() => setShowRole(true)}
          />
        </View>

        <View style={{ gap: 10, marginTop: 8 }}>
          <PrimaryButton
            label={`Enter ${roleDef?.shortLabel ?? 'Active'} Workspace`}
            rightIcon={<ArrowRight size={18} color="#FFF" />}
            onPress={() => router.replace((roleDef?.homeRoute ?? '/(tenant)/dashboard') as any)}
          />
          <SecondaryButton label="Switch Account" onPress={() => router.replace('/(auth)/login')} />
        </View>
      </ScrollView>

      <TenantSwitcher visible={showTenant} onClose={() => setShowTenant(false)} />
      <IndustrySwitcher visible={showIndustry} onClose={() => setShowIndustry(false)} />
      <BranchSwitcher visible={showBranch} onClose={() => setShowBranch(false)} />
      <RoleSwitcher visible={showRole} onClose={() => setShowRole(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 20, gap: 18 },
});
