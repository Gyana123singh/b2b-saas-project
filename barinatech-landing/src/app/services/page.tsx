import type { Metadata } from 'next';
import { SolutionsShowcase } from '@/components/sections/SolutionsShowcase';
import { ProcessSection } from '@/components/sections/ProcessSection';
import { FlagshipModulesBento } from '@/components/sections/FlagshipModulesBento';
import { ArchitectureSection } from '@/components/sections/ArchitectureSection';
import { ContactAndLocationSection } from '@/components/sections/ContactAndLocationSection';
import { Badge } from '@/components/ui/Primitives';

export const metadata: Metadata = {
  title: 'Website, Mobile App & Unified SaaS Services in Bhubaneswar',
  description:
    'Explore BarinaTech software engineering services in Bhubaneswar, Odisha: custom Website & Web Applications, native iOS & Android Mobile Apps, and BusinessOS Unified SaaS.',
  alternates: { canonical: '/services' },
};

export default function ServicesPage() {
  return (
    <div className="pt-20">
      <section className="py-16 lg:py-20 bg-[#F8FAFF] border-b border-slate-200/80 text-center">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <Badge tone="brand" pulse>
            Services • Web, Mobile &amp; SaaS Engineering
          </Badge>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-brand-navy">
            Full-Cycle Software Services by{' '}
            <span className="text-gradient-brand">BarinaTech.</span>
          </h1>
          <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto">
            Partner with our Bhubaneswar engineering studio for custom Website Applications, native
            iOS &amp; Android Mobile Apps, or turnkey BusinessOS multi-tenant SaaS deployment.
          </p>
        </div>
      </section>

      <SolutionsShowcase />
      <ProcessSection />
      <FlagshipModulesBento />
      <ArchitectureSection />
      <ContactAndLocationSection />
    </div>
  );
}
