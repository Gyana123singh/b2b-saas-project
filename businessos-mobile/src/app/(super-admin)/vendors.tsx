import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { SearchBar } from '@/components/ui/Inputs';
import { useAppTheme } from '@/hooks/use-app-theme';
import { usePlatformStore } from '@/stores/platform.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';
import { formatCurrency } from '@/utils/format';

export default function SuperAdminVendorsScreen() {
  const { colors } = useAppTheme(true);
  const vendors = usePlatformStore((s) => s.vendors);
  const approveVendorKyc = usePlatformStore((s) => s.approveVendorKyc);
  const toggleVendorActive = usePlatformStore((s) => s.toggleVendorActive);
  const appendAuditLog = usePlatformStore((s) => s.appendAuditLog);
  const showToast = useUiStore((s) => s.showToast);

  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return vendors;
    return vendors.filter(
      (v) =>
        v.businessName.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q) ||
        v.code.toLowerCase().includes(q),
    );
  }, [vendors, query]);

  return (
    <ScreenShell
      title="B2B Vendors & KYC"
      subtitle="Marketplace Supplier Onboarding & Verification"
      showBack
      forceSuperAdmin
    >
      <SimulatedBanner text="Vendor Directory & KYC Status Controls (Persists Locally)" />

      <SearchBar value={query} onChangeText={setQuery} placeholder="Search vendor, code or category..." />

      {filtered.map((vendor) => (
        <DataCard key={vendor.id} style={{ gap: Spacing.sm }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{vendor.businessName}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {vendor.code} • {vendor.category}
              </Text>
            </View>
            <StatusBadge
              label={vendor.kycStatus.replace('_', ' ')}
              tone={vendor.kycStatus === 'VERIFIED' ? 'success' : 'warning'}
            />
          </View>

          <View style={styles.rowBetween}>
            <Text style={[Typography.body, { color: colors.textSecondary }]}>
              Platform GMV: {formatCurrency(vendor.gmv)}
            </Text>
            <StatusBadge label={vendor.active ? 'ACTIVE' : 'SUSPENDED'} tone={vendor.active ? 'info' : 'danger'} />
          </View>

          <View style={styles.btnRow}>
            {vendor.kycStatus !== 'VERIFIED' ? (
              <View style={{ flex: 1 }}>
                <PrimaryButton
                  label="Verify KYC"
                  compact
                  leftIcon="CheckCircle2"
                  onPress={() => {
                    approveVendorKyc(vendor.id);
                    appendAuditLog('VENDOR_KYC_APPROVED', vendor.businessName, `Verified KYC for ${vendor.code}`);
                    showToast('Vendor KYC Approved', `${vendor.businessName} is now verified.`, 'success');
                  }}
                />
              </View>
            ) : null}
            <View style={{ flex: 1 }}>
              <SecondaryButton
                label={vendor.active ? 'Suspend Vendor' : 'Activate Vendor'}
                compact
                leftIcon={vendor.active ? 'Lock' : 'Unlock'}
                onPress={() => {
                  toggleVendorActive(vendor.id);
                  appendAuditLog(
                    'VENDOR_STATUS_TOGGLED',
                    vendor.businessName,
                    `Active state changed to ${!vendor.active}`,
                    'WARNING',
                  );
                  showToast('Vendor Updated', `${vendor.businessName} ${vendor.active ? 'suspended' : 'reactivated'}.`);
                }}
              />
            </View>
          </View>
        </DataCard>
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 8,
  },
});
