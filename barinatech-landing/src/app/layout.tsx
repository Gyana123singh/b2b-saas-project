import type { Metadata } from 'next';
import './globals.css';
import { SmoothScrollProvider } from '@/components/layout/SmoothScrollProvider';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { COMPANY_INFO } from '@/data/platform-data';

export const metadata: Metadata = {
  metadataBase: new URL(COMPANY_INFO.websiteUrl),
  title: {
    default: `${COMPANY_INFO.name} (${COMPANY_INFO.domain}) — Web Apps, Mobile Apps & BusinessOS SaaS`,
    template: `%s | ${COMPANY_INFO.name}`,
  },
  description:
    'BarinaTech engineers custom Website Applications, native-grade iOS & Android Mobile Applications, and BusinessOS — One Unified SaaS Platform for Schools, Residential Colleges, Healthcare, Real Estate, Retail POS, Hospitality, and Agencies. Chandrashekharpur, Bhubaneswar, Odisha.',
  keywords: [
    'BarinaTech',
    'barinatech.online',
    'BusinessOS',
    'Website Application Development Bhubaneswar',
    'Mobile Application Development Odisha',
    'One Unified SaaS Platform',
    'School Management ERP Bhubaneswar',
    'Residential College Hostel QR Gate Pass',
    'PagarBook Payroll HRMS',
  ],
  openGraph: {
    title: `${COMPANY_INFO.name} — Web Apps, Mobile Apps & One Unified SaaS Platform`,
    description:
      '7 Pre-Built Industry Verticals, 34 RBAC Roles, 124+ Web Routes & Native Expo Mobile Apps engineered by BarinaTech in Bhubaneswar, Odisha.',
    url: COMPANY_INFO.websiteUrl,
    siteName: COMPANY_INFO.name,
    images: [{ url: COMPANY_INFO.logoPath }],
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: COMPANY_INFO.name,
    url: COMPANY_INFO.websiteUrl,
    logo: `${COMPANY_INFO.websiteUrl}${COMPANY_INFO.logoPath}`,
    telephone: COMPANY_INFO.phoneDisplay,
    email: COMPANY_INFO.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: `${COMPANY_INFO.address.line1}, ${COMPANY_INFO.address.line2}`,
      addressLocality: COMPANY_INFO.address.city,
      addressRegion: COMPANY_INFO.address.state,
      addressCountry: 'IN',
    },
  };

  return (
    <html lang="en">
      <body className="font-sans antialiased bg-[#F8FAFF] text-brand-navy selection:bg-[#2255EE]/20 selection:text-brand-navy">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <SmoothScrollProvider>
          <Navbar />
          <main className="min-h-screen">{children}</main>
          <Footer />
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
