import React, { useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { Control, Controller, FieldPath, FieldValues } from 'react-hook-form';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { Calendar, ChevronDown, Eye, EyeOff, FileText, Image as ImageIcon, Search, Upload, X } from 'lucide-react-native';
import { Image } from 'expo-image';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useUiStore } from '@/stores/ui.store';
import { Radii, TouchTarget, Typography } from '@/theme/tokens';
import { FilterSheet } from './Sheets';

export function SearchBar({
  value,
  onChangeText,
  placeholder = 'Search...',
  onFilterPress,
  rightElement,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onFilterPress?: () => void;
  rightElement?: React.ReactNode;
}) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.searchRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Search size={18} color={colors.textMuted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        style={[styles.searchInput, { color: colors.text }]}
        returnKeyType="search"
        accessibilityLabel={placeholder}
      />
      {value.length > 0 ? (
        <Pressable onPress={() => onChangeText('')} hitSlop={8} accessibilityLabel="Clear search">
          <X size={16} color={colors.textMuted} />
        </Pressable>
      ) : null}
      {onFilterPress ? (
        <Pressable onPress={onFilterPress} style={[styles.filterChip, { backgroundColor: colors.primarySoft }]}>
          <Text style={[Typography.caption, { color: colors.primary, fontWeight: '700' }]}>Filter</Text>
        </Pressable>
      ) : null}
      {rightElement}
    </View>
  );
}

export function FormField<T extends FieldValues>({
  control,
  name,
  label,
  placeholder,
  multiline,
  secureTextEntry,
  keyboardType,
  autoCapitalize,
  maxLength,
  helperText,
  leftIcon,
}: {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  placeholder?: string;
  multiline?: boolean;
  secureTextEntry?: boolean;
  keyboardType?: TextInputProps['keyboardType'];
  autoCapitalize?: TextInputProps['autoCapitalize'];
  maxLength?: number;
  helperText?: string;
  leftIcon?: React.ReactNode;
}) {
  const { colors } = useAppTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(Boolean(secureTextEntry));

  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
        <View style={{ gap: 6 }}>
          <Text style={[Typography.caption, { color: colors.textSecondary, fontWeight: '700' }]}>
            {label}
          </Text>
          <View
            style={[
              styles.inputWrapper,
              {
                backgroundColor: focused ? colors.surface : colors.surfaceSubtle,
                borderColor: error ? colors.danger : focused ? colors.primary : colors.border,
                minHeight: multiline ? 92 : TouchTarget.buttonHeight,
                alignItems: multiline ? 'flex-start' : 'center',
              },
            ]}
          >
            {leftIcon ? <View style={styles.inputIconLeft}>{leftIcon}</View> : null}
            <TextInput
              value={value === undefined || value === null ? '' : String(value)}
              onChangeText={onChange}
              onBlur={() => {
                setFocused(false);
                onBlur();
              }}
              onFocus={() => setFocused(true)}
              placeholder={placeholder}
              placeholderTextColor={colors.textMuted}
              multiline={multiline}
              secureTextEntry={secureTextEntry ? hidden : false}
              keyboardType={keyboardType}
              autoCapitalize={autoCapitalize ?? 'sentences'}
              maxLength={maxLength}
              accessibilityLabel={label}
              style={[
                styles.inputInner,
                {
                  color: colors.text,
                  minHeight: multiline ? 84 : TouchTarget.buttonHeight - 4,
                  textAlignVertical: multiline ? 'top' : 'center',
                },
              ]}
            />
            {secureTextEntry ? (
              <Pressable
                onPress={() => setHidden((prev) => !prev)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
                style={styles.inputIconRight}
              >
                {hidden ? <Eye size={17} color={colors.textMuted} /> : <EyeOff size={17} color={colors.primary} />}
              </Pressable>
            ) : null}
          </View>
          {error?.message ? (
            <Text style={[Typography.caption, { color: colors.danger }]}>{error.message}</Text>
          ) : helperText ? (
            <Text style={[Typography.caption, { color: colors.textMuted }]}>{helperText}</Text>
          ) : null}
        </View>
      )}
    />
  );
}

export function SelectField<T extends FieldValues>({
  control,
  name,
  label,
  options,
  placeholder = 'Select an option',
}: {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  options: { label: string; value: string }[];
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const { colors } = useAppTheme();

  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, value }, fieldState: { error } }) => {
        const matched = options.find((o) => o.value === value);
        return (
          <View style={{ gap: 6 }}>
            <Text style={[Typography.caption, { color: colors.textSecondary, fontWeight: '700' }]}>
              {label}
            </Text>
            <Pressable
              onPress={() => setOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={label}
              style={[
                styles.selectBox,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: error ? colors.danger : colors.border,
                },
              ]}
            >
              <Text style={[Typography.body, { color: matched ? colors.text : colors.textMuted }]}>
                {matched?.label ?? placeholder}
              </Text>
              <ChevronDown size={18} color={colors.textMuted} />
            </Pressable>
            {error?.message ? (
              <Text style={[Typography.caption, { color: colors.danger }]}>{error.message}</Text>
            ) : null}
            <FilterSheet
              visible={open}
              title={label}
              options={options}
              selectedValue={String(value ?? '')}
              onSelect={(v) => onChange(v)}
              onClose={() => setOpen(false)}
            />
          </View>
        );
      }}
    />
  );
}

export function DatePickerField({
  label,
  value,
  onChange,
  error,
}: {
  label: string;
  value: string;
  onChange: (isoDate: string) => void;
  error?: string;
}) {
  const [show, setShow] = useState(false);
  const { colors } = useAppTheme();
  const parsedDate = value ? new Date(value) : new Date();
  const safeDate = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;

  return (
    <View style={{ gap: 6 }}>
      <Text style={[Typography.caption, { color: colors.textSecondary, fontWeight: '700' }]}>
        {label}
      </Text>
      <Pressable
        onPress={() => setShow((prev) => !prev)}
        style={[
          styles.selectBox,
          {
            backgroundColor: colors.surfaceSubtle,
            borderColor: error ? colors.danger : colors.border,
          },
        ]}
      >
        <Text style={[Typography.body, { color: value ? colors.text : colors.textMuted }]}>
          {value || 'Select Date'}
        </Text>
        <Calendar size={18} color={colors.primary} />
      </Pressable>
      {error ? <Text style={[Typography.caption, { color: colors.danger }]}>{error}</Text> : null}
      {show ? (
        Platform.OS === 'web' ? (
          <TextInput
            value={value}
            onChangeText={onChange}
            placeholder="YYYY-MM-DD"
            style={[styles.inputBox, { borderColor: colors.border, color: colors.text, backgroundColor: colors.surface }]}
          />
        ) : (
          <DateTimePicker
            value={safeDate}
            mode="date"
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            onChange={(_event, selected) => {
              if (Platform.OS === 'android') setShow(false);
              if (selected) {
                onChange(selected.toISOString().split('T')[0]);
              }
            }}
          />
        )
      ) : null}
    </View>
  );
}

export function ImagePickerField({
  label,
  uri,
  onPick,
  onClear,
}: {
  label: string;
  uri?: string;
  onPick: (uri: string) => void;
  onClear?: () => void;
}) {
  const { colors } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);

  const handlePick = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.7,
      });
      if (!res.canceled && res.assets?.[0]?.uri) {
        onPick(res.assets[0].uri);
        showToast('Image selected', label, 'success');
      }
    } catch {
      showToast('Image picker unavailable', 'Using local preview mode.', 'warning');
    }
  };

  return (
    <View style={{ gap: 6 }}>
      <Text style={[Typography.caption, { color: colors.textSecondary, fontWeight: '700' }]}>
        {label}
      </Text>
      <View style={[styles.pickerCard, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
        {uri ? (
          <Image source={{ uri }} style={styles.previewImg} contentFit="cover" />
        ) : (
          <View style={[styles.previewPlaceholder, { backgroundColor: colors.primarySoft }]}>
            <ImageIcon size={20} color={colors.primary} />
          </View>
        )}
        <Pressable onPress={handlePick} style={{ flex: 1 }}>
          <Text style={[Typography.bodyMedium, { color: colors.primary }]}>
            {uri ? 'Change Image' : 'Pick from Gallery'}
          </Text>
          <Text style={[Typography.caption, { color: colors.textMuted }]}>
            PNG / JPG stored locally on device
          </Text>
        </Pressable>
        {uri && onClear ? (
          <Pressable onPress={onClear} hitSlop={8} accessibilityLabel="Remove image">
            <X size={18} color={colors.danger} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export function FileUploadField({
  label,
  fileName,
  onPick,
  allowedExtensions = ['pdf', 'doc', 'docx', 'png', 'jpg'],
}: {
  label: string;
  fileName?: string;
  onPick: (file: { name: string; uri: string; sizeLabel: string }) => void;
  allowedExtensions?: string[];
}) {
  const { colors } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);

  const handlePickDoc = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (!res.canceled && res.assets?.[0]) {
        const asset = res.assets[0];
        const ext = asset.name.split('.').pop()?.toLowerCase() ?? '';
        if (allowedExtensions.length > 0 && ext && !allowedExtensions.includes(ext)) {
          showToast('Unsupported file type', `Allowed: ${allowedExtensions.join(', ')}`, 'error');
          return;
        }
        const sizeBytes = asset.size ?? 0;
        if (sizeBytes > 15 * 1024 * 1024) {
          showToast('File too large', 'Maximum demo attachment size is 15 MB.', 'error');
          return;
        }
        const kb = Math.max(1, Math.round(sizeBytes / 1024));
        onPick({
          name: asset.name,
          uri: asset.uri,
          sizeLabel: kb > 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`,
        });
        showToast('Document attached locally', asset.name, 'success');
      }
    } catch {
      showToast('Document picker canceled', undefined, 'info');
    }
  };

  return (
    <View style={{ gap: 6 }}>
      <Text style={[Typography.caption, { color: colors.textSecondary, fontWeight: '700' }]}>
        {label}
      </Text>
      <Pressable
        onPress={handlePickDoc}
        style={[styles.pickerCard, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
      >
        <View style={[styles.previewPlaceholder, { backgroundColor: colors.primarySoft }]}>
          {fileName ? <FileText size={20} color={colors.primary} /> : <Upload size={20} color={colors.primary} />}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[Typography.bodyMedium, { color: colors.text }]} numberOfLines={1}>
            {fileName || 'Tap to choose local document'}
          </Text>
          <Text style={[Typography.caption, { color: colors.textMuted }]}>
            Supports {allowedExtensions.join(', ').toUpperCase()} (max 15 MB)
          </Text>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 46,
    paddingHorizontal: 14,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 8,
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.sm,
  },
  inputBox: {
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
  },
  inputWrapper: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    gap: 8,
  },
  inputIconLeft: {
    justifyContent: 'center',
    paddingTop: 2,
  },
  inputInner: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 10,
  },
  inputIconRight: {
    justifyContent: 'center',
    paddingLeft: 4,
  },
  selectBox: {
    minHeight: TouchTarget.buttonHeight,
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  previewImg: {
    width: 44,
    height: 44,
    borderRadius: Radii.sm,
  },
  previewPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
