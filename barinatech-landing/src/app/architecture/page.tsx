import type { Metadata } from 'next';
import { ArchitectureSection } from '@/components/sections/ArchitectureSection';
import { MetricsStrip } from '@/components/sections/MetricsStrip';
import { ContactAndLocationSection } from '@/components/sections/ContactAndLocationSection';

export const metadata: Metadata = {
  title: 'Enterprise Architecture & Multi-Tenant Security',
  description:
    'Cryptographic JWT tenant isolation, Mongoose query scoping, MongoDB Transactional Outbox with RabbitMQ, Redis caching, Socket.IO rooms, and Next.js 15 + Expo SDK 58.',
  alternates: { canonical: '/architecture' },
};

export default function ArchitecturePage() {
  return (
    <div className="pt-20">
      <ArchitectureSection />
      <MetricsStrip />
      <ContactAndLocationSection />
    </div>
  );
}
