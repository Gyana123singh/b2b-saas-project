import React from 'react';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { Avatar, SimulatedBanner } from '@/components/ui/Badges';
import { ListItem } from '@/components/ui/Cards';
import { useVerticalsStore } from '@/stores/verticals.store';
import { useUiStore } from '@/stores/ui.store';

export default function HealthcareDoctorsScreen() {
  const doctors = useVerticalsStore((s) => s.doctors);
  const showToast = useUiStore((s) => s.showToast);

  return (
    <ScreenShell title="Doctors & Specialists" subtitle={`${doctors.length} Attending Physicians`} showBack>
      <SimulatedBanner text="Clinic Shift Schedules, Suite Locations & Live Load" />
      {doctors.map((doc) => (
        <ListItem
          key={doc.id}
          title={doc.name}
          subtitle={`${doc.specialty} • ${doc.suite}`}
          meta={`${doc.availability} • ${doc.patientsToday} visits today`}
          badge={doc.status.replace('_', ' ')}
          badgeTone={doc.status === 'AVAILABLE' ? 'success' : doc.status === 'IN_CONSULTATION' ? 'info' : 'neutral'}
          left={<Avatar initials={doc.name.replace('Dr. ', '').slice(0, 2).toUpperCase()} size={42} />}
          onPress={() => showToast(doc.name, `${doc.suite} • ${doc.availability}`, 'info')}
        />
      ))}
    </ScreenShell>
  );
}
