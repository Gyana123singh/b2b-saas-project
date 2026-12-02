import React from 'react';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { Avatar, SimulatedBanner } from '@/components/ui/Badges';
import { ListItem } from '@/components/ui/Cards';
import { useVerticalsStore } from '@/stores/verticals.store';
import { useUiStore } from '@/stores/ui.store';

export default function RetailSuppliersScreen() {
  const suppliers = useVerticalsStore((s) => s.suppliers);
  const showToast = useUiStore((s) => s.showToast);

  return (
    <ScreenShell title="Suppliers Directory" subtitle={`${suppliers.length} Wholesale Vendors`} showBack>
      <SimulatedBanner text="Vendor Lead Times, Ratings & Contact Info" />
      {suppliers.map((sup) => (
        <ListItem
          key={sup.id}
          title={sup.name}
          subtitle={`${sup.category} • Lead time: ${sup.leadTimeDays} days`}
          meta={sup.email}
          badge={`${sup.rating.toFixed(1)} ★`}
          badgeTone="success"
          left={<Avatar initials={sup.name.slice(0, 2).toUpperCase()} size={40} />}
          onPress={() => showToast('Supplier Selected', `${sup.name} (${sup.email})`, 'info')}
        />
      ))}
    </ScreenShell>
  );
}
