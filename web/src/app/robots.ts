import type { MetadataRoute } from 'next';
import { SITE } from './sitemap';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/login'] },
    sitemap: `${SITE}/sitemap.xml`,
  };
}
