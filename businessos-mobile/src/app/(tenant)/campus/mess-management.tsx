import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { StatusBadge } from '@/components/ui/Badges';
import { DataCard } from '@/components/ui/Cards';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useCampusStore } from '@/stores/campus.store';
import { DayOfWeek } from '@/types/campus';
import { Radii, Spacing, Typography } from '@/theme/tokens';

export default function MessManagementScreen() {
  const { colors } = useAppTheme();
  const messMenus = useCampusStore((s) => s.messMenus);
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(messMenus[0]?.day ?? DayOfWeek.MONDAY);

  const dayMenu = useMemo(
    () => messMenus.find((m) => m.day === selectedDay) ?? messMenus[0],
    [messMenus, selectedDay],
  );

  return (
    <ScreenShell title="Mess & Dining Menu" subtitle="Weekly Meal Plan & Expected Headcounts" showBack>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {messMenus.map((m) => {
          const active = m.day === selectedDay;
          return (
            <TouchableOpacity
              key={m.id}
              onPress={() => setSelectedDay(m.day)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.primary : colors.surfaceSubtle,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={[Typography.caption, { color: active ? '#FFFFFF' : colors.text, fontWeight: '700' }]}>
                {m.day.slice(0, 3)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {dayMenu && (
        <View style={{ gap: Spacing.md }}>
          <Text style={[Typography.h3, { color: colors.text }]}>
            {dayMenu.day} • {dayMenu.date}
          </Text>
          {dayMenu.meals.map((meal) => (
            <DataCard key={meal.type} style={{ gap: Spacing.xs }}>
              <View style={styles.rowBetween}>
                <View>
                  <Text style={[Typography.h3, { color: colors.text }]}>{meal.type}</Text>
                  <Text style={[Typography.caption, { color: colors.textMuted }]}>{meal.timing}</Text>
                </View>
                <StatusBadge label={`~${meal.expectedCount} plates`} tone="info" />
              </View>
              {meal.specialNote && <StatusBadge label={meal.specialNote} tone="warning" />}
              <View style={styles.itemsWrap}>
                {meal.items.map((item) => (
                  <View key={item} style={[styles.itemTag, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
                    <Text style={[Typography.caption, { color: colors.text }]}>{item}</Text>
                  </View>
                ))}
              </View>
            </DataCard>
          ))}
        </View>
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  chip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: Radii.full, borderWidth: 1 },
  itemsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  itemTag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radii.sm, borderWidth: 1 },
});
