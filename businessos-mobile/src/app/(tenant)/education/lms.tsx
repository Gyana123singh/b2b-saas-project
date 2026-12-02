import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { FloatingActionButton, PrimaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { FileUploadField, FormField } from '@/components/ui/Inputs';
import { BottomSheet } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useEducationStore } from '@/stores/education.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';

const LmsSchema = z.object({
  courseCode: z.string().trim().min(2, 'Course code required'),
  unit: z.string().trim().min(3, 'Unit / chapter title required'),
  title: z.string().trim().min(3, 'Resource title required'),
});

type LmsForm = z.infer<typeof LmsSchema>;

export default function EducationLmsScreen() {
  const { colors } = useAppTheme();
  const lmsResources = useEducationStore((s) => s.lmsResources);
  const addLmsResource = useEducationStore((s) => s.addLmsResource);
  const showToast = useUiStore((s) => s.showToast);

  const [open, setOpen] = useState(false);
  const [attachedFile, setAttachedFile] = useState<{ name: string; uri: string; sizeLabel: string } | null>(null);

  const { control, handleSubmit, reset, setValue } = useForm<LmsForm>({
    resolver: zodResolver(LmsSchema),
    defaultValues: { courseCode: 'PHY-101', unit: '', title: '' },
  });

  const onAdd = handleSubmit((vals) => {
    addLmsResource({
      courseCode: vals.courseCode.toUpperCase(),
      unit: vals.unit,
      title: attachedFile?.name || vals.title,
      fileType: attachedFile ? `LOCAL • ${attachedFile.sizeLabel}` : 'PDF • Local',
      localUri: attachedFile?.uri,
    });
    showToast('LMS Unit Published', `${vals.unit} is now visible in Student Portal.`, 'success');
    reset();
    setAttachedFile(null);
    setOpen(false);
  });

  return (
    <ScreenShell
      title="LMS Course Modules"
      subtitle="Study Packets, Lab Manuals & Local File Attachments"
      showBack
      floatingSlot={<FloatingActionButton icon="Upload" label="Add Resource" onPress={() => setOpen(true)} />}
    >
      <SimulatedBanner text="Attach Real Local Study PDFs / Images via Expo DocumentPicker" />

      {lmsResources.map((res) => (
        <DataCard key={res.id} style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{res.title}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {res.courseCode} • {res.unit}
              </Text>
            </View>
            <StatusBadge label={res.fileType} tone="info" />
          </View>
          {res.localUri ? (
            <Text style={[Typography.caption, { color: colors.primary }]} numberOfLines={1}>
              Local attachment linked on device
            </Text>
          ) : null}
        </DataCard>
      ))}

      <BottomSheet visible={open} title="Publish LMS Study Resource" onClose={() => setOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="courseCode" label="Subject Code" autoCapitalize="characters" />
          <FormField control={control} name="unit" label="Chapter / Unit Name" placeholder="e.g. Unit 5: Optics" />
          <FormField control={control} name="title" label="Resource Title" placeholder="Wave Optics Worksheet.pdf" />
          <FileUploadField
            label="Attach Local File (Optional)"
            fileName={attachedFile?.name}
            onPick={(file) => {
              setAttachedFile(file);
              setValue('title', file.name);
            }}
          />
          <PrimaryButton label="Publish to Course Feed" leftIcon="Check" onPress={onAdd} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
