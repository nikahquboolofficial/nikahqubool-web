import { MetadataRoute } from 'next';
import { SEO_CITIES, SEO_INTERNATIONAL_CITIES, SEO_SECTS, SEO_PROFESSIONS, SEO_NICHE_INTENTS } from '@/lib/seoCities';
import { SEO_GUIDES } from '@/lib/seoGuides';

function slugify(input: string): string {
  return String(input || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://nikahqubool.in';
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'https://api.nikahqubool.in/api';
  const now = new Date().toISOString();

  const seenUrls = new Set<string>();
  const routes: MetadataRoute.Sitemap = [];

  const pushRoute = (path: string, changeFrequency: 'daily' | 'weekly' | 'monthly', priority: number) => {
    const url = `${baseUrl}${path}`;
    if (seenUrls.has(url)) return;
    seenUrls.add(url);
    routes.push({ url, lastModified: now, changeFrequency, priority });
  };

  // 1. Core Static, Tool & Legal Pages
  pushRoute('', 'daily', 1.0);
  pushRoute('/biodata-maker', 'weekly', 0.97);
  pushRoute('/matrimony', 'daily', 0.96);
  pushRoute('/matrimony/bareilly-muslim-matrimony', 'daily', 0.98);
  pushRoute('/matrimony/muslim-matrimony-in-bareilly', 'daily', 0.96);
  pushRoute('/matrimony/muslim-brides-in-bareilly', 'daily', 0.95);
  pushRoute('/matrimony/muslim-grooms-in-bareilly', 'daily', 0.95);
  pushRoute('/matrimony/nikah-bureau-in-bareilly', 'daily', 0.95);
  pushRoute('/about-us', 'monthly', 0.85);
  pushRoute('/contact-us', 'monthly', 0.85);
  pushRoute('/faq', 'weekly', 0.85);
  pushRoute('/safety-tips', 'monthly', 0.8);
  pushRoute('/pricing-policy', 'monthly', 0.8);
  pushRoute('/privacy-policy', 'monthly', 0.7);
  pushRoute('/terms-conditions', 'monthly', 0.7);
  pushRoute('/refund-policy', 'monthly', 0.7);
  pushRoute('/register', 'weekly', 0.85);
  pushRoute('/login', 'weekly', 0.8);

  // 2. Curated High-Authority Indian Cities (1 primary URL per city prevents doorway/cannibalization penalties)
  SEO_CITIES.forEach((city) => {
    if (city.slug === 'bareilly') return;
    pushRoute(`/matrimony/muslim-matrimony-in-${city.slug}`, 'weekly', city.featured ? 0.92 : 0.86);
    if (city.featured) {
      pushRoute(`/matrimony/muslim-brides-in-${city.slug}`, 'weekly', 0.88);
      pushRoute(`/matrimony/muslim-grooms-in-${city.slug}`, 'weekly', 0.88);
    }
  });

  // 2B. International / NRI Global Cities (UAE, Saudi, Qatar, Kuwait, Oman, UK, USA, Canada, Australia, Singapore, Malaysia)
  SEO_INTERNATIONAL_CITIES.forEach((city) => {
    pushRoute(`/matrimony/muslim-matrimony-in-${city.slug}`, 'weekly', city.featured ? 0.93 : 0.87);
  });

  // 2C. Dynamic Live Cities from Backend API (Zero Duplicates via seenUrls, Pakistan Excluded)
  try {
    const cityRes = await fetch(`${apiUrl}/Master/CITIES`, { next: { revalidate: 86400 } });
    if (cityRes.ok) {
      const json = await cityRes.json();
      const list = Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : [];
      let addedDynamic = 0;
      for (const item of list) {
        if (addedDynamic >= 400) break;
        const rawName = String(item?.value || item?.Value || item?.cityName || item?.CityName || '').trim();
        if (!rawName || rawName.length < 3) continue;
        const cSlug = slugify(rawName);
        if (!cSlug || cSlug.includes('pakistan') || cSlug.includes('karachi') || cSlug.includes('lahore') || cSlug.includes('islamabad')) continue;
        const routePath = cSlug === 'bareilly' ? '/matrimony/bareilly-muslim-matrimony' : `/matrimony/muslim-matrimony-in-${cSlug}`;
        if (!seenUrls.has(`${baseUrl}${routePath}`)) {
          pushRoute(routePath, 'monthly', 0.8);
          addedDynamic++;
        }
      }
    }
  } catch {}

  // 3. Bareilly x Curated Sects & Pan-India Sects (Hyper-Local #1 Ranking in Bareilly + National Sects)
  SEO_SECTS.forEach((sect) => {
    pushRoute(`/matrimony/${sect.slug}-rishte-in-bareilly`, 'weekly', 0.94);
    pushRoute(`/matrimony/${sect.slug}-muslim-matrimony`, 'weekly', 0.87);
  });

  // 4. Profession-Specific Rishte (Curated)
  SEO_PROFESSIONS.forEach((prof) => {
    pushRoute(`/matrimony/muslim-${prof.slug}-rishte`, 'weekly', 0.85);
  });

  // 5. High-Intent Niche Pages (Second Marriage, Divorced, Widow, NRI, Hafiz/Alim, Online Shadi, Free Rishte)
  SEO_NICHE_INTENTS.forEach((niche) => {
    pushRoute(`/matrimony/${niche.slug}`, 'weekly', 0.91);
  });
  pushRoute('/matrimony/second-marriage-in-bareilly', 'weekly', 0.93);
  pushRoute('/matrimony/divorced-muslim-rishte-in-bareilly', 'weekly', 0.93);

  // 6. Evergreen Islamic Matrimony & Biodata SEO Guides (/blog)
  pushRoute('/blog', 'weekly', 0.9);
  SEO_GUIDES.forEach((guide) => {
    pushRoute(`/blog/${guide.slug}`, 'monthly', 0.88);
  });

  return routes;
}
