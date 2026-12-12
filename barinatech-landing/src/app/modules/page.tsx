import type { Metadata } from 'next';
import { SolutionsShowcase } from '@/components/sections/SolutionsShowcase';
import { FlagshipModulesBento } from '@/components/sections/FlagshipModulesBento';
import { MetricsStrip } from '@/components/sections/MetricsStrip';
import { PricingSection } from '@/components/sections/PricingSection';

export const metadata: Metadata = {
  title: 'Web Apps, Mobile Apps & Flagship SaaS Modules',
  description:
    'Website Applications, iOS & Android Mobile Applications, PagarBook HRMS & Payroll, Examination Seating Planner, WYSIWYG Report Card Builder, Warden QR Gate Security, and White-Label Studio.',
  alternates: { canonical: '/modules' },
};

export default function ModulesPage() {
  return (
    <div className="pt-16">
      <SolutionsShowcase />
      <FlagshipModulesBento />
      <MetricsStrip />
      <PricingSection />
    </div>
  );
}
