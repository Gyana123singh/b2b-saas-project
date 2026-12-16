import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';
import { SmoothScrollProvider } from '@/components/layout/SmoothScrollProvider';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { WhatsAppFloatingCta } from '@/components/layout/WhatsAppFloatingCta';
import { COMPANY_INFO } from '@/data/platform-data';

export const metadata: Metadata = {
  metadataBase: new URL(COMPANY_INFO.websiteUrl),
  title: {
    default: `${COMPANY_INFO.name} (${COMPANY_INFO.domain}) — Software Company in Bhubaneswar | Web Apps, Mobile Apps & BusinessOS SaaS`,
    template: `%s | ${COMPANY_INFO.name}`,
  },
  description:
    'BarinaTech is a software, SaaS & digital solutions company in Chandrashekharpur, Bhubaneswar, Odisha. We build custom Website Applications, iOS & Android Mobile Apps, and BusinessOS — One Unified SaaS Platform for Schools, Residential Colleges, Healthcare, Real Estate, Retail POS, Hospitality & Agencies.',
  keywords: [
    'BarinaTech',
    'barinatech.online',
    'software company in Bhubaneswar',
    'software company in Odisha',
    'website development company Bhubaneswar',
    'mobile app development Bhubaneswar Odisha',
    'BusinessOS SaaS platform',
    'school management software Odisha',
    'residential college ERP hostel QR gate pass',
    'PagarBook attendance payroll software',
    'Chandrashekharpur Bhubaneswar IT company',
  ],
  authors: [{ name: COMPANY_INFO.name, url: COMPANY_INFO.websiteUrl }],
  creator: COMPANY_INFO.name,
  publisher: COMPANY_INFO.name,
  category: 'Software & Technology',
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    title: `${COMPANY_INFO.name} — Web Apps, Mobile Apps & One Unified SaaS Platform`,
    description:
      'Custom Website Applications, Native iOS & Android Mobile Apps, and BusinessOS Unified SaaS Platform engineered by BarinaTech in Bhubaneswar, Odisha.',
    url: COMPANY_INFO.websiteUrl,
    siteName: COMPANY_INFO.name,
    locale: 'en_IN',
    images: [
      {
        url: COMPANY_INFO.logoPath,
        width: 1200,
        height: 630,
        alt: `${COMPANY_INFO.name} — ${COMPANY_INFO.brandSubtitle}`,
      },
    ],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${COMPANY_INFO.name} (${COMPANY_INFO.domain}) — Web, Mobile & BusinessOS SaaS`,
    description:
      'Software, SaaS & Digital Solutions from Bhubaneswar, Odisha. 7 Industry Verticals, 34 RBAC Roles, 124+ Web Routes & Native Mobile Apps.',
    images: [COMPANY_INFO.logoPath],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLdGraph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${COMPANY_INFO.websiteUrl}/#organization`,
        name: COMPANY_INFO.name,
        url: COMPANY_INFO.websiteUrl,
        logo: {
          '@type': 'ImageObject',
          url: `${COMPANY_INFO.websiteUrl}${COMPANY_INFO.logoPath}`,
        },
        email: COMPANY_INFO.email,
        telephone: COMPANY_INFO.phoneDisplay,
        address: {
          '@type': 'PostalAddress',
          streetAddress: `${COMPANY_INFO.address.line1}, ${COMPANY_INFO.address.line2}`,
          addressLocality: COMPANY_INFO.address.city,
          addressRegion: COMPANY_INFO.address.state,
          addressCountry: 'IN',
        },
      },
      {
        '@type': 'ProfessionalService',
        '@id': `${COMPANY_INFO.websiteUrl}/#localbusiness`,
        name: `${COMPANY_INFO.name} — Software, SaaS & Digital Solutions`,
        url: COMPANY_INFO.websiteUrl,
        image: `${COMPANY_INFO.websiteUrl}${COMPANY_INFO.logoPath}`,
        telephone: COMPANY_INFO.phoneDisplay,
        email: COMPANY_INFO.email,
        priceRange: '$$',
        address: {
          '@type': 'PostalAddress',
          streetAddress: `${COMPANY_INFO.address.line1}, ${COMPANY_INFO.address.line2}`,
          addressLocality: 'Bhubaneswar',
          addressRegion: 'Odisha',
          addressCountry: 'IN',
        },
        areaServed: [
          { '@type': 'City', name: 'Bhubaneswar' },
          { '@type': 'State', name: 'Odisha' },
          { '@type': 'Country', name: 'India' },
        ],
        serviceType: [
          'Website & Web Application Development',
          'iOS & Android Mobile Application Development',
          'Multi-Tenant SaaS & ERP Software (BusinessOS)',
          'School & Residential College ERP Software',
        ],
      },
      {
        '@type': 'SoftwareApplication',
        '@id': `${COMPANY_INFO.websiteUrl}/#businessos`,
        name: `${COMPANY_INFO.productName} by ${COMPANY_INFO.name}`,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web, iOS, Android',
        url: COMPANY_INFO.websiteUrl,
        publisher: {
          '@id': `${COMPANY_INFO.websiteUrl}/#organization`,
        },
        offers: {
          '@type': 'AggregateOffer',
          priceCurrency: 'USD',
          lowPrice: '49',
          highPrice: '399',
          offerCount: '3',
        },
      },
      {
        '@type': 'WebSite',
        '@id': `${COMPANY_INFO.websiteUrl}/#website`,
        url: COMPANY_INFO.websiteUrl,
        name: COMPANY_INFO.name,
        publisher: {
          '@id': `${COMPANY_INFO.websiteUrl}/#organization`,
        },
      },
    ],
  };

  return (
    <html lang="en">
      <body className="font-sans antialiased bg-[#F8FAFF] text-brand-navy selection:bg-[#2255EE]/20 selection:text-brand-navy">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdGraph) }}
        />
        <SmoothScrollProvider>
          <Navbar />
          <main className="min-h-screen">{children}</main>
          <Footer />
          <WhatsAppFloatingCta />
        </SmoothScrollProvider>
        <Script
          src={`${process.env.NEXT_PUBLIC_API_URL || 'https://api.barinatech.online/api/v1'}/leads/public/widget.js`}
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
