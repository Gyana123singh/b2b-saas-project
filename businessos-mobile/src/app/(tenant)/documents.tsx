import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { FloatingActionButton, PrimaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { FileUploadField } from '@/components/ui/Inputs';
import { BottomSheet, SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { IDocumentItem } from '@/mocks/platform';
import { usePlatformStore } from '@/stores/platform.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';

export default function TenantDocumentsScreen() {
  const { colors } = useAppTheme();
  const documents = usePlatformStore((s) => s.documents);
  const addDocument = usePlatformStore((s) => s.addDocument);
  const showToast = useUiStore((s) => s.showToast);

  const [catFilter, setCatFilter] = useState<'ALL' | IDocumentItem['category']>('ALL');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [pickedFile, setPickedFile] = useState<{ name: string; uri: string; sizeLabel: string } | null>(null);
  const [category, setCategory] = useState<IDocumentItem['category']>('Contract');

  const filtered = catFilter === 'ALL' ? documents : documents.filter((d) => d.category === catFilter);

  const handleSaveUpload = () => {
    if (!pickedFile) {
      showToast('Pick a File First', 'Tap the local document picker below.', 'warning');
      return;
    }
    addDocument({
      title: pickedFile.name,
      category,
      entity: 'Active Workspace',
      size: pickedFile.sizeLabel,
      status: 'DRAFT',
      localUri: pickedFile.uri,
    });
    showToast('Document Saved Locally', `${pickedFile.name} added to Vault.`, 'success');
    setPickedFile(null);
    setUploadOpen(false);
  };

  return (
    <ScreenShell
      title="Documents Vault"
      subtitle="Contracts, Compliance Policies & Expo File Picker"
      showBack
      floatingSlot={<FloatingActionButton icon="Upload" label="Attach File" onPress={() => setUploadOpen(true)} />}
    >
      <SimulatedBanner text="Local On-Device Document Attachment via Expo Document Picker (No Cloud Upload)" />

      <SegmentedControl
        options={[
          { key: 'ALL', label: 'All' },
          { key: 'Contract', label: 'Contracts' },
          { key: 'Compliance', label: 'Compliance' },
          { key: 'Academic', label: 'Academic' },
        ]}
        value={catFilter}
        onChange={(v) => setCatFilter(v as 'ALL' | IDocumentItem['category'])}
      />

      {filtered.map((doc) => (
        <DataCard key={doc.id} style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.bodyMedium, { color: colors.text }]}>{doc.title}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {doc.category} • {doc.entity} • {doc.size} • {doc.updatedAt}
              </Text>
            </View>
            <StatusBadge
              label={doc.status.replace('_', ' ')}
              tone={doc.status === 'EXECUTED' ? 'success' : doc.status === 'AWAITING_SIGNATURE' ? 'warning' : 'neutral'}
            />
          </View>
          {doc.localUri ? (
            <Text style={[Typography.caption, { color: colors.primary }]} numberOfLines={1}>
              Local Device URI attached
            </Text>
          ) : null}
        </DataCard>
      ))}

      <BottomSheet
        visible={uploadOpen}
        title="Attach Local Document"
        subtitle="Uses Expo DocumentPicker (PDF, DOC, DOCX, PNG, JPG <= 15 MB)"
        onClose={() => setUploadOpen(false)}
      >
        <View style={{ gap: Spacing.md }}>
          <SegmentedControl
            options={[
              { key: 'Contract', label: 'Contract' },
              { key: 'Compliance', label: 'Compliance' },
              { key: 'Policy', label: 'Policy' },
              { key: 'Academic', label: 'Academic' },
            ]}
            value={category}
            onChange={(v) => setCategory(v as IDocumentItem['category'])}
          />
          <FileUploadField
            label="Select Document from Device"
            fileName={pickedFile?.name}
            onPick={(file) => setPickedFile(file)}
          />
          <PrimaryButton label="Save to Vault (Local)" leftIcon="Check" onPress={handleSaveUpload} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
});
