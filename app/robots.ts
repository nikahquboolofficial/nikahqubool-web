import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://nikahqubool.in';
  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/biodata-maker',
          '/matrimony',
          '/matrimony/',
          '/blog',
          '/blog/',
          '/about-us',
          '/contact-us',
          '/faq',
          '/privacy-policy',
          '/terms-conditions',
          '/refund-policy',
          '/pricing-policy',
          '/safety-tips',
        ],
        disallow: [
          '/dashboard/',
          '/complete-profile',
          '/verify-selfie',
          '/api/',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
