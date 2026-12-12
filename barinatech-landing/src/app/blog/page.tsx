import type { Metadata } from 'next';
import { BlogSection } from '@/components/sections/BlogSection';
import { ContactAndLocationSection } from '@/components/sections/ContactAndLocationSection';

export const metadata: Metadata = {
  title: 'Engineering Blog & SaaS Insights',
  description:
    'Technical deep dives from BarinaTech on multi-tenant MongoDB isolation, Next.js 15 & Expo SDK 58 architecture, Residential College ERPs, and website & mobile app development in Odisha.',
  alternates: { canonical: '/blog' },
};

export default function BlogPage() {
  return (
    <div className="pt-16">
      <BlogSection />
      <ContactAndLocationSection />
    </div>
  );
}
