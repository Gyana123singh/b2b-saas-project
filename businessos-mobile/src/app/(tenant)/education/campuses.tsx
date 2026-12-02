import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner } from '@/components/ui/Badges';
import { FloatingActionButton, PrimaryButton } from '@/components/ui/Buttons';
import { ListItem } from '@/components/ui/Cards';
import { FormField } from '@/components/ui/Inputs';
import { BottomSheet } from '@/components/ui/Sheets';
import { BranchSchema } from '@/schemas/validation';
import { useAuthStore } from '@/stores/auth.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing } from '@/theme/tokens';

type CampusValues = z.infer<typeof BranchSchema>;

export default function EducationCampusesScreen() {
  const branches = useAuthStore((s) => s.branches);
  const activeTenantId = useAuthStore((s) => s.activeTenantId);
  const activeBranchId = useAuthStore((s) => s.activeBranchId);
  const switchBranch = useAuthStore((s) => s.switchBranch);
  const addBranch = useAuthStore((s) => s.addBranch);
  const showToast = useUiStore((s) => s.showToast);

  const [open, setOpen] = useState(false);

  const campuses = useMemo(
    () => branches.filter((b) => b.tenantId === activeTenantId || b.tenantId === 'tenant-edu'),
    [branches, activeTenantId],
  );

  const { control, handleSubmit, reset } = useForm<CampusValues>({
    resolver: zodResolver(BranchSchema),
    defaultValues: { name: '', code: '', city: '', address: '', phone: '' },
  });

  const onSave = handleSubmit((vals) => {
    addBranch(vals);
    showToast('Campus Added', `${vals.name} synced to institution directory.`, 'success');
    reset();
    setOpen(false);
  });

  return (
    <ScreenShell
      title="Multi-Campus Directory"
      subtitle={`${campuses.length} School Campuses & Wings`}
      showBack
      floatingSlot={<FloatingActionButton icon="Plus" label="Add Campus" onPress={() => setOpen(true)} />}
    >
      <SimulatedBanner text="Tap Any Campus to Switch Active Institutional Context" />

      {campuses.map((camp) => (
        <ListItem
          key={camp.id}
          title={camp.name}
          subtitle={`${camp.city} • ${camp.address}`}
          meta={`Code: ${camp.code} • ${camp.phone}`}
          badge={camp.id === activeBranchId ? 'ACTIVE' : camp.isMainBranch ? 'MAIN' : 'CAMPUS'}
          badgeTone={camp.id === activeBranchId ? 'success' : 'info'}
          onPress={() => {
            switchBranch(camp.id);
            showToast('Campus Switched', `Active campus is now ${camp.name}.`, 'info');
          }}
        />
      ))}

      <BottomSheet visible={open} title="Add School Campus" onClose={() => setOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="name" label="Campus Name" placeholder="East STEM Annex" />
          <FormField control={control} name="code" label="Campus Code" placeholder="CAMP-EAST" autoCapitalize="characters" />
          <FormField control={control} name="city" label="City" />
          <FormField control={control} name="address" label="Address" />
          <FormField control={control} name="phone" label="Phone" keyboardType="phone-pad" />
          <PrimaryButton label="Save Campus" onPress={onSave} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}
