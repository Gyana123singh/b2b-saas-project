import type { MetadataRoute } from 'next';
import { COMPANY_INFO } from '@/data/platform-data';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${COMPANY_INFO.name} — Software, SaaS & Digital Solutions`,
    short_name: COMPANY_INFO.name,
    description:
      'BarinaTech engineers custom Website Applications, native iOS & Android Mobile Apps, and BusinessOS Unified SaaS Platform in Bhubaneswar, Odisha.',
    start_url: '/',
    display: 'standalone',
    background_color: '#F8FAFF',
    theme_color: '#2255EE',
    icons: [
      {
        src: '/images/barinatech-logo.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}
