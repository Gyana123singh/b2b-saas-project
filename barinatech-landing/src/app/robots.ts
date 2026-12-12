import type { MetadataRoute } from 'next';
import { COMPANY_INFO } from '@/data/platform-data';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },
    ],
    sitemap: `${COMPANY_INFO.websiteUrl}/sitemap.xml`,
    host: COMPANY_INFO.websiteUrl,
  };
}
