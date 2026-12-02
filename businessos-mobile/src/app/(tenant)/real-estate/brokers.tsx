import React from 'react';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { Avatar, SimulatedBanner } from '@/components/ui/Badges';
import { ListItem } from '@/components/ui/Cards';
import { useVerticalsStore } from '@/stores/verticals.store';
import { formatCompactNumber } from '@/utils/format';

export default function RealEstateBrokersScreen() {
  const brokers = useVerticalsStore((s) => s.brokers);

  return (
    <ScreenShell title="Brokers & Agents" subtitle={`${brokers.length} Licensed Closing Specialists`} showBack>
      <SimulatedBanner text="Broker Licenses, Territorial Assignments & Closed Deal Volume" />
      {brokers.map((brk) => (
        <ListItem
          key={brk.id}
          title={brk.name}
          subtitle={`${brk.region} • License ${brk.licenseNo}`}
          meta={`${brk.dealsClosed} Closings • ${brk.commissionRatePct}% Standard Split`}
          badge={formatCompactNumber(brk.closedVolume)}
          badgeTone="success"
          left={<Avatar initials={brk.name.slice(0, 2).toUpperCase()} size={42} />}
          showChevron={false}
        />
      ))}
    </ScreenShell>
  );
}
