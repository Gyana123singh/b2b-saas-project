import type { Metadata } from 'next';
import './globals.css';
import { getServerResolvedTenant } from '@/lib/server-branding';

export async function generateMetadata(): Promise<Metadata> {
  const resolved = await getServerResolvedTenant();
  if (resolved?.branding?.enabled) {
    const iconUrl = resolved.branding.faviconUrl || resolved.branding.logoUrl;
    return {
      title: `${resolved.branding.appName} — ${resolved.branding.tagline}`,
      description: resolved.branding.welcomeDescription,
      ...(iconUrl ? { icons: { icon: iconUrl } } : {}),
    };
  }

  return {
    title: 'BusinessOS - Modular Multi-Business SaaS Platform',
    description: 'One Platform. Every Business. Configured Your Way.',
  };
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
