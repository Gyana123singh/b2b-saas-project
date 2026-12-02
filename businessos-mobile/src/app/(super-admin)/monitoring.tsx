import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { AreaSparkChart, ChartCard } from '@/components/charts/SvgCharts';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard, StatCard } from '@/components/ui/Cards';
import { ProgressIndicator } from '@/components/ui/Feedback';
import { LucideIcon } from '@/components/ui/LucideIcon';
import { useAppTheme } from '@/hooks/use-app-theme';
import { usePlatformStore } from '@/stores/platform.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';

interface InfraNode {
  id: string;
  name: string;
  engine: string;
  region: string;
  latencyMs: number;
  cpuPct: number;
  memoryPct: number;
  status: 'HEALTHY' | 'DEGRADED';
}

const INITIAL_NODES: InfraNode[] = [
  { id: 'mongo', name: 'MongoDB Primary Replica', engine: 'MongoDB 7.0', region: 'us-east-1', latencyMs: 12, cpuPct: 34, memoryPct: 61, status: 'HEALTHY' },
  { id: 'redis', name: 'Redis Tenant Cache Cluster', engine: 'Redis 7.2', region: 'us-east-1', latencyMs: 3, cpuPct: 22, memoryPct: 48, status: 'HEALTHY' },
  { id: 'rmq', name: 'RabbitMQ Async Event Bus', engine: 'RabbitMQ 3.13', region: 'us-east-1', latencyMs: 8, cpuPct: 19, memoryPct: 39, status: 'HEALTHY' },
  { id: 'gateway', name: 'Socket.IO & Edge API Pod', engine: 'Node 22 LTS', region: 'global-edge', latencyMs: 18, cpuPct: 41, memoryPct: 54, status: 'HEALTHY' },
];

export default function SuperAdminMonitoringScreen() {
  const { colors, industryColor } = useAppTheme(true);
  const showToast = useUiStore((s) => s.showToast);
  const appendAuditLog = usePlatformStore((s) => s.appendAuditLog);
  const [live, setLive] = useState(true);
  const [nodes, setNodes] = useState<InfraNode[]>(INITIAL_NODES);
  const [latencyHistory, setLatencyHistory] = useState<number[]>([18, 21, 17, 19, 16, 18]);

  useEffect(() => {
    if (!live) return;
    const timer = setInterval(() => {
      setNodes((prev) =>
        prev.map((node) => ({
          ...node,
          latencyMs: Math.max(2, node.latencyMs + Math.floor(Math.random() * 5) - 2),
          cpuPct: Math.min(92, Math.max(12, node.cpuPct + Math.floor(Math.random() * 7) - 3)),
        })),
      );
      setLatencyHistory((prev) => [
        ...prev.slice(1),
        Math.max(12, Math.min(34, prev[prev.length - 1] + Math.floor(Math.random() * 7) - 3)),
      ]);
    }, 2500);
    return () => clearInterval(timer);
  }, [live]);

  const handlePing = () => {
    appendAuditLog('INFRA_HEALTH_CHECK', 'All 4 Clusters', 'Manual health probe returned 200 OK.');
    showToast('Diagnostic Probe Complete', 'All simulated clusters responded within SLA (<25ms).', 'success');
  };

  return (
    <ScreenShell
      title="System Health & Infra"
      subtitle="Simulated Live Cluster Telemetry & Latency Stream"
      showBack
      forceSuperAdmin
      rightSlot={
        <StatusBadge
          label={live ? 'STREAM LIVE' : 'PAUSED'}
          tone={live ? 'success' : 'warning'}
        />
      }
    >
      <SimulatedBanner text="Simulated Infrastructure Telemetry (No Live DB / Redis / RabbitMQ Connections)" />

      <View style={styles.controlRow}>
        <View style={{ flex: 1 }}>
          <PrimaryButton
            label={live ? 'Pause Live Stream' : 'Resume Stream'}
            leftIcon={live ? 'Pause' : 'Play'}
            onPress={() => setLive((v) => !v)}
          />
        </View>
        <View style={{ flex: 1 }}>
          <SecondaryButton label="Run Health Probe" leftIcon="Activity" onPress={handlePing} />
        </View>
      </View>

      <View style={styles.kpiRow}>
        <View style={{ flex: 1 }}>
          <StatCard label="API P95 Latency" value={`${latencyHistory[latencyHistory.length - 1]}ms`} trend="SLA < 50ms" trendTone="success" icon="Zap" />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard label="Queue Backlog" value="14 jobs" trend="0 dead-letter" trendTone="success" icon="Layers" />
        </View>
      </View>

      <ChartCard
        title="Edge Gateway Latency (ms)"
        subtitle="Sampling every 2.5 seconds"
        badge={live ? 'Auto-updating' : 'Paused'}
      >
        <AreaSparkChart
          data={latencyHistory}
          labels={['-12s', '-10s', '-7s', '-5s', '-2s', 'Now']}
          color={industryColor.accent}
          height={130}
        />
      </ChartCard>

      <Text style={[Typography.h3, { color: colors.text }]}>Cluster Services</Text>
      {nodes.map((node) => (
        <DataCard key={node.id} style={{ gap: Spacing.sm }}>
          <View style={styles.nodeHeader}>
            <View style={[styles.iconBox, { backgroundColor: colors.surfaceSubtle }]}>
              <LucideIcon name="Server" size={18} color={colors.text} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.bodyMedium, { color: colors.text }]}>{node.name}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {node.engine} • {node.region} • {node.latencyMs}ms
              </Text>
            </View>
            <StatusBadge label={node.status} tone="success" />
          </View>
          <ProgressIndicator
            progress={node.cpuPct}
            label={`CPU Utilization (${node.cpuPct}%)`}
            color={node.cpuPct > 75 ? colors.warning : colors.primary}
          />
          <ProgressIndicator
            progress={node.memoryPct}
            label={`Memory Allocation (${node.memoryPct}%)`}
            color="#0284C7"
          />
        </DataCard>
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  controlRow: {
    flexDirection: 'row',
    gap: 10,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 10,
  },
  nodeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
