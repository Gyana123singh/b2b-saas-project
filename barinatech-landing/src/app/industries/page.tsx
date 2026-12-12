import type { Metadata } from 'next';
import { IndustryShowcase } from '@/components/sections/IndustryShowcase';
import { RolePortalsShowcase } from '@/components/sections/RolePortalsShowcase';
import { ContactAndLocationSection } from '@/components/sections/ContactAndLocationSection';

export const metadata: Metadata = {
  title: '7 Industry Verticals & Role Portals — BusinessOS',
  description:
    'Explore BarinaTech BusinessOS pre-built workspaces for School Management, Residential Colleges, Healthcare, Real Estate, Retail POS, Hospitality KDS, and Digital Agencies.',
  alternates: { canonical: '/industries' },
};

export default function IndustriesPage() {
  return (
    <div className="pt-20">
      <IndustryShowcase />
      <RolePortalsShowcase />
      <ContactAndLocationSection />
    </div>
  );
}
