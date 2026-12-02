import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { LucideIcon } from '@/components/ui/LucideIcon';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useCampusStore } from '@/stores/campus.store';
import { useUiStore } from '@/stores/ui.store';
import { GatePassStatus } from '@/types/campus';
import { Radii, Spacing, Typography } from '@/theme/tokens';

export default function QrScannerScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);

  const gatePasses = useCampusStore((s) => s.gatePasses);
  const lookupGatePass = useCampusStore((s) => s.lookupGatePass);

  const [qrInput, setQrInput] = useState('');

  const handleVerifyCode = (code: string) => {
    const trimmed = code.trim();
    if (!trimmed) {
      showToast('Enter QR Code', 'Scan or type a gate pass QR code.', 'warning');
      return;
    }
    const found = lookupGatePass(trimmed);
    if (!found) {
      showToast('Invalid Gate Pass', `No pass found matching "${trimmed}".`, 'error');
      return;
    }
    router.push({ pathname: '/(tenant)/gate/gate-verify', params: { passId: found.id } } as never);
  };

  return (
    <ScreenShell title="QR Gate Pass Scanner" subtitle="Point camera at student QR pass or select demo pass" showBack>
      <SimulatedBanner text="Simulated Camera Viewfinder — Tap any Demo Pass below to test instant QR scan" />

      {/* Simulated Camera Viewfinder */}
      <View style={[styles.viewfinder, { backgroundColor: '#0F172A', borderColor: colors.primary }]}>
        <View style={[styles.reticle, { borderColor: '#22C55E' }]}>
          <LucideIcon name="QrCode" size={76} color="#94A3B8" />
        </View>
        <Text style={[Typography.bodyMedium, { color: '#FFFFFF', marginTop: 12 }]}>
          Align QR Pass inside the green frame
        </Text>
        <Text style={[Typography.caption, { color: '#94A3B8' }]}>
          Auto-detect enabled • Outdoor brightness mode
        </Text>
      </View>

      <DataCard style={{ gap: Spacing.sm }}>
        <Text style={[Typography.caption, { color: colors.textSecondary, fontWeight: '700' }]}>
          Manual QR / Pass Code Entry
        </Text>
        <TextInput
          placeholder="e.g. BOS-GP-ARJUN-SCI2405-20261130"
          placeholderTextColor={colors.textMuted}
          value={qrInput}
          onChangeText={setQrInput}
          style={{
            height: 46,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surfaceSubtle,
            color: colors.text,
            borderRadius: Radii.md,
            paddingHorizontal: 12,
          }}
        />
        <PrimaryButton
          label="Verify Pass Code"
          leftIcon="ShieldCheck"
          onPress={() => handleVerifyCode(qrInput)}
        />
      </DataCard>

      <Text style={[Typography.h3, { color: colors.text }]}>
        Quick Simulate Scan ({gatePasses.length} Passes in System)
      </Text>
      {gatePasses.map((gp) => (
        <TouchableOpacity
          key={gp.id}
          activeOpacity={0.8}
          onPress={() => handleVerifyCode(gp.qrData)}
          style={[styles.demoPassRow, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[Typography.bodyMedium, { color: colors.text }]}>{gp.studentName}</Text>
            <Text style={[{ fontFamily: Typography.mono }, { color: colors.primary, fontSize: 11 }]}>{gp.qrData}</Text>
            <Text style={[Typography.caption, { color: colors.textMuted }]}>
              {gp.rollNo} • {gp.destination}
            </Text>
          </View>
          <StatusBadge
            label={gp.status === GatePassStatus.ACTIVE ? 'TAP TO EXIT' : gp.status === GatePassStatus.USED && !gp.returnTime ? 'TAP TO RETURN' : gp.status}
            tone={gp.status === GatePassStatus.ACTIVE ? 'success' : gp.status === GatePassStatus.USED ? 'warning' : 'neutral'}
          />
        </TouchableOpacity>
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  viewfinder: {
    borderRadius: Radii.xl,
    borderWidth: 2,
    paddingVertical: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reticle: {
    width: 150,
    height: 150,
    borderRadius: Radii.lg,
    borderWidth: 3,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoPassRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: Radii.lg,
    borderWidth: 1,
    gap: 10,
  },
});
