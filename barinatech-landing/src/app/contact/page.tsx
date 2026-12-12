import type { Metadata } from 'next';
import { ContactAndLocationSection } from '@/components/sections/ContactAndLocationSection';
import { PricingSection } from '@/components/sections/PricingSection';

export const metadata: Metadata = {
  title: 'Contact BarinaTech — Bhubaneswar, Odisha',
  description:
    'Reach BarinaTech at Niladri Vihar, Sector-5, Lane-3, Chandrashekharpur, Bhubaneswar, Odisha or call +91 63703 62109 to book a live BusinessOS demo.',
};

export default function ContactPage() {
  return (
    <div className="pt-20">
      <ContactAndLocationSection />
      <PricingSection />
    </div>
  );
}
