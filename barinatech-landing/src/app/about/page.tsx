import type { Metadata } from 'next';
import { AboutSection } from '@/components/sections/AboutSection';
import { ProcessSection } from '@/components/sections/ProcessSection';
import { ArchitectureSection } from '@/components/sections/ArchitectureSection';
import { ContactAndLocationSection } from '@/components/sections/ContactAndLocationSection';

export const metadata: Metadata = {
  title: 'About BarinaTech — Software Company in Bhubaneswar, Odisha',
  description:
    'Learn about BarinaTech in Niladri Vihar, Chandrashekharpur, Bhubaneswar, Odisha—our engineering principles, unified Web + Mobile DNA, and BusinessOS platform.',
  alternates: { canonical: '/about' },
};

export default function AboutPage() {
  return (
    <div className="pt-16">
      <AboutSection />
      <ProcessSection />
      <ArchitectureSection />
      <ContactAndLocationSection />
    </div>
  );
}
