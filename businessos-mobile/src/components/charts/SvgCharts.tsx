import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop, Line } from 'react-native-svg';
import { useAppTheme } from '@/hooks/use-app-theme';
import { Radii, Shadows, Typography } from '@/theme/tokens';

export function ChartCard({
  title,
  subtitle,
  badge,
  children,
}: {
  title: string;
  subtitle?: string;
  badge?: string;
  children: React.ReactNode;
}) {
  const { colors } = useAppTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
        Shadows.card,
      ]}
    >
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={[Typography.h3, { color: colors.text }]}>{title}</Text>
          {subtitle ? (
            <Text style={[Typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {badge ? (
          <View style={[styles.badge, { backgroundColor: colors.primarySoft }]}>
            <Text style={[Typography.micro, { color: colors.primary }]}>{badge}</Text>
          </View>
        ) : null}
      </View>
      {children}
    </View>
  );
}

export function AreaSparkChart({
  data,
  labels,
  color,
  height = 140,
}: {
  data: number[];
  labels?: string[];
  color?: string;
  height?: number;
}) {
  const { colors } = useAppTheme();
  const stroke = color ?? colors.primary;
  const width = 300;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const span = Math.max(1, max - min);
  const padY = 16;
  const innerH = height - padY * 2;

  const points = data.map((val, i) => {
    const x = data.length === 1 ? width / 2 : (i / (data.length - 1)) * width;
    const y = padY + innerH - ((val - min) / span) * innerH;
    return { x, y };
  });

  const linePath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;

  return (
    <View style={{ gap: 6 }}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <LinearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={stroke} stopOpacity="0.32" />
            <Stop offset="100%" stopColor={stroke} stopOpacity="0.02" />
          </LinearGradient>
        </Defs>
        <Line x1="0" y1={height * 0.25} x2={width} y2={height * 0.25} stroke={colors.border} strokeWidth="1" />
        <Line x1="0" y1={height * 0.65} x2={width} y2={height * 0.65} stroke={colors.border} strokeWidth="1" />
        <Path d={areaPath} fill="url(#areaGrad)" />
        <Path d={linePath} fill="none" stroke={stroke} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((pt, idx) => (
          <Circle key={idx} cx={pt.x} cy={pt.y} r="3.5" fill={stroke} stroke={colors.surface} strokeWidth="1.5" />
        ))}
      </Svg>
      {labels && labels.length > 0 ? (
        <View style={styles.labelRow}>
          {labels.map((lbl, idx) => (
            <Text key={idx} style={[Typography.micro, { color: colors.textMuted }]}>
              {lbl}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function BarVelocityChart({
  data,
  labels,
  color,
  height = 130,
}: {
  data: number[];
  labels?: string[];
  color?: string;
  height?: number;
}) {
  const { colors } = useAppTheme();
  const fill = color ?? colors.primary;
  const max = Math.max(...data, 1);
  const width = 300;
  const barGap = 8;
  const barWidth = Math.max(8, (width - barGap * (data.length - 1)) / Math.max(1, data.length));

  return (
    <View style={{ gap: 6 }}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        {data.map((val, idx) => {
          const barH = Math.max(6, (val / max) * (height - 16));
          const x = idx * (barWidth + barGap);
          const y = height - barH;
          return (
            <Rect
              key={idx}
              x={x}
              y={y}
              width={barWidth}
              height={barH}
              rx={5}
              fill={fill}
              opacity={0.75 + (idx / Math.max(1, data.length)) * 0.25}
            />
          );
        })}
      </Svg>
      {labels && labels.length > 0 ? (
        <View style={styles.labelRow}>
          {labels.map((lbl, idx) => (
            <Text key={idx} style={[Typography.micro, { color: colors.textMuted }]}>
              {lbl}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function DonutBreakdownChart({
  segments,
}: {
  segments: { label: string; value: number; color: string }[];
}) {
  const { colors } = useAppTheme();
  const total = Math.max(1, segments.reduce((acc, s) => acc + s.value, 0));
  const size = 112;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const slices = segments.map((seg, idx) => {
    const dash = (seg.value / total) * circumference;
    const prevSum = segments.slice(0, idx).reduce((acc, prev) => acc + prev.value, 0);
    const offset = (prevSum / total) * circumference;
    return { ...seg, dash, offset };
  });

  return (
    <View style={styles.donutWrap}>
      <Svg width={size} height={size}>
        {slices.map((seg, idx) => (
          <Circle
            key={idx}
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={seg.color}
            strokeWidth={strokeWidth}
            fill="transparent"
            strokeDasharray={`${seg.dash} ${circumference - seg.dash}`}
            strokeDashoffset={-seg.offset}
            rotation="-90"
            origin={`${size / 2}, ${size / 2}`}
          />
        ))}
      </Svg>
      <View style={{ flex: 1, gap: 6 }}>
        {segments.map((seg, idx) => (
          <View key={idx} style={styles.legendRow}>
            <View style={[styles.legendDot, { backgroundColor: seg.color }]} />
            <Text style={[Typography.caption, { color: colors.textSecondary, flex: 1 }]} numberOfLines={1}>
              {seg.label}
            </Text>
            <Text style={[Typography.caption, { color: colors.text, fontWeight: '700' }]}>
              {Math.round((seg.value / total) * 100)}%
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    borderRadius: Radii.xl,
    borderWidth: 1,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.full,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  donutWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
