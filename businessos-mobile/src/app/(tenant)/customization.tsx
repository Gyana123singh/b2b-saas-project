import React, { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { FloatingActionButton, IconButton, PrimaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { FormField, SelectField } from '@/components/ui/Inputs';
import { BottomSheet } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { CustomFieldSchema } from '@/schemas/validation';
import { usePlatformStore } from '@/stores/platform.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';
import { CustomFieldType } from '@/types/domain';

type FieldForm = z.infer<typeof CustomFieldSchema>;

const ALL_14_FIELD_TYPES = Object.values(CustomFieldType);

export default function TenantCustomizationScreen() {
  const { colors } = useAppTheme();
  const customFields = usePlatformStore((s) => s.customFields);
  const addCustomField = usePlatformStore((s) => s.addCustomField);
  const deleteCustomField = usePlatformStore((s) => s.deleteCustomField);
  const showToast = useUiStore((s) => s.showToast);

  const [open, setOpen] = useState(false);

  const { control, handleSubmit, reset, watch } = useForm<FieldForm>({
    resolver: zodResolver(CustomFieldSchema),
    defaultValues: {
      module: 'education',
      entityName: 'Student',
      name: '',
      fieldKey: '',
      fieldType: CustomFieldType.TEXT,
      required: false,
      optionsCsv: '',
      min: '',
      max: '',
      defaultValue: '',
    },
  });

  const watchedType = watch('fieldType');
  const needsOptions =
    watchedType === CustomFieldType.DROPDOWN ||
    watchedType === CustomFieldType.MULTISELECT ||
    watchedType === CustomFieldType.RADIO;

  const onCreate = handleSubmit((vals) => {
    const opts = vals.optionsCsv
      ? vals.optionsCsv
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : undefined;
    addCustomField({
      module: vals.module,
      entityName: vals.entityName,
      name: vals.name,
      fieldKey: vals.fieldKey,
      fieldType: vals.fieldType,
      required: vals.required,
      options: opts,
      min: vals.min ? Number(vals.min) : undefined,
      max: vals.max ? Number(vals.max) : undefined,
      defaultValue: vals.defaultValue || undefined,
      isVisible: true,
      isFilterable: true,
    });
    showToast('Custom Field Published', `${vals.name} (${vals.fieldType}) saved.`, 'success');
    reset();
    setOpen(false);
  });

  return (
    <ScreenShell
      title="Customization Studio"
      subtitle="All 14 Dynamic Custom Field Types Supported"
      showBack
      floatingSlot={<FloatingActionButton icon="Plus" label="Add Field" onPress={() => setOpen(true)} />}
    >
      <SimulatedBanner text="Supports Text, Number, Email, Phone, Date, DateTime, Dropdown, Multiselect, Checkbox, Radio, Currency, File Upload, URL & Textarea" />

      <DataCard style={{ gap: 6 }}>
        <Text style={[Typography.bodyMedium, { color: colors.text }]}>Supported Schema Field Types (14)</Text>
        <View style={styles.chipWrap}>
          {ALL_14_FIELD_TYPES.map((ft) => (
            <StatusBadge key={ft} label={ft} tone="info" showIcon={false} />
          ))}
        </View>
      </DataCard>

      {customFields.map((field) => (
        <DataCard key={field.id} style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{field.name}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {field.module}.{field.entityName} • key: {field.fieldKey}
              </Text>
            </View>
            <StatusBadge label={field.fieldType} tone="primary" />
          </View>

          {field.options?.length ? (
            <Text style={[Typography.caption, { color: colors.textSecondary }]}>
              Options: {field.options.join(' | ')}
            </Text>
          ) : null}

          <View style={styles.rowBetween}>
            <Text style={[Typography.caption, { color: colors.textMuted }]}>
              {field.required ? 'Required Field' : 'Optional'} • {field.isFilterable ? 'Filterable' : 'Standard'}
            </Text>
            <IconButton
              icon="Trash2"
              accessibilityLabel="Delete custom field"
              onPress={() => {
                deleteCustomField(field.id);
                showToast('Field Removed', field.name);
              }}
            />
          </View>
        </DataCard>
      ))}

      <BottomSheet
        visible={open}
        title="Register Custom Field"
        subtitle="Validated with Zod CustomFieldSchema"
        onClose={() => setOpen(false)}
      >
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="module" label="Module Key" placeholder="e.g. education, crm, healthcare" />
          <FormField control={control} name="entityName" label="Entity Name" placeholder="e.g. Student, Lead, Patient" />
          <FormField control={control} name="name" label="Display Label" placeholder="e.g. Guardian Occupation" />
          <FormField control={control} name="fieldKey" label="Database Key (snake_case)" placeholder="guardian_occupation" autoCapitalize="none" />
          <SelectField
            control={control}
            name="fieldType"
            label="Field Type (All 14 Types)"
            options={ALL_14_FIELD_TYPES.map((t) => ({ label: t.replace(/_/g, ' '), value: t }))}
          />
          {needsOptions ? (
            <FormField
              control={control}
              name="optionsCsv"
              label="Comma-Separated Options"
              placeholder="Option A, Option B, Option C"
            />
          ) : null}
          <FormField control={control} name="defaultValue" label="Default Value (Optional)" />
          <Controller
            control={control}
            name="required"
            render={({ field: { value, onChange } }) => (
              <View style={styles.rowBetween}>
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>Mark Field Required</Text>
                <Switch value={value} onValueChange={onChange} trackColor={{ false: colors.border, true: colors.primary }} />
              </View>
            )}
          />
          <PrimaryButton label="Save Custom Field" leftIcon="Check" onPress={onCreate} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
