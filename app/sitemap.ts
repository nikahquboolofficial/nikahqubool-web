import { MetadataRoute } from 'next';
import { SEO_CITIES, SEO_SECTS, SEO_PROFESSIONS, SEO_NICHE_INTENTS } from '@/lib/seoCities';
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

  // 1. Core Static & Legal Pages
  pushRoute('', 'daily', 1.0);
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

  // 2. Collect All Curated + Live Database Cities, Sects & Castes (Zero Static Gaps!)
  const allCitySlugs = new Set<string>(SEO_CITIES.map((c) => c.slug));
  const allSectSlugs = new Set<string>(SEO_SECTS.map((s) => s.slug));
  const allProfSlugs = new Set<string>(SEO_PROFESSIONS.map((p) => p.slug));

  try {
    const [cityRes, sectRes, casteRes, profRes] = await Promise.allSettled([
      fetch(`${apiUrl}/Master/CITIES`, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(3500) }),
      fetch(`${apiUrl}/Master/SECTS`, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(3500) }),
      fetch(`${apiUrl}/Master/CASTES`, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(3500) }),
      fetch(`${apiUrl}/Master/PROFESSION`, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(3500) }),
    ]);

    const ingest = async (res: PromiseSettledResult<Response>, target: Set<string>, limit: number) => {
      if (res.status !== 'fulfilled' || !res.value.ok) return;
      const json = await res.value.json();
      const list = Array.isArray(json) ? json : (json?.data || json?.Data || []);
      if (!Array.isArray(list)) return;
      let count = 0;
      for (const item of list) {
        if (count >= limit) break;
        const s = slugify(item?.value || item?.Value || item?.name || item?.Name || '');
        if (s && s.length >= 2 && s !== 'other' && s !== 'others' && s !== 'not-applicable') {
          target.add(s);
          count++;
        }
      }
    };

    await Promise.all([
      ingest(cityRes, allCitySlugs, 350),
      ingest(sectRes, allSectSlugs, 30),
      ingest(casteRes, allSectSlugs, 40),
      ingest(profRes, allProfSlugs, 30),
    ]);
  } catch {
    // Graceful fallback to curated master catalog
  }

  // 3. Every Indian City Landing Page (Curated + Live DB Cities!)
  const featuredSet = new Set(SEO_CITIES.filter((c) => c.featured).map((c) => c.slug));
  const curatedCitySet = new Set(SEO_CITIES.map((c) => c.slug));
  allCitySlugs.forEach((citySlug) => {
    if (citySlug === 'bareilly') return;
    const isFeatured = featuredSet.has(citySlug);
    const isCurated = curatedCitySet.has(citySlug);
    pushRoute(`/matrimony/muslim-matrimony-in-${citySlug}`, 'weekly', isFeatured ? 0.92 : 0.85);
    if (isCurated) {
      pushRoute(`/matrimony/nikah-bureau-in-${citySlug}`, 'weekly', isFeatured ? 0.89 : 0.83);
      pushRoute(`/matrimony/muslim-shadi-in-${citySlug}`, 'weekly', isFeatured ? 0.89 : 0.83);
    }
    if (isFeatured) {
      pushRoute(`/matrimony/muslim-brides-in-${citySlug}`, 'weekly', 0.88);
      pushRoute(`/matrimony/muslim-grooms-in-${citySlug}`, 'weekly', 0.88);
    }
  });

  // 4. Bareilly x ALL Sects & Biradaris (Hyper-Local #1 Ranking in Bareilly!)
  allSectSlugs.forEach((sectSlug) => {
    pushRoute(`/matrimony/${sectSlug}-rishte-in-bareilly`, 'weekly', 0.94);
    pushRoute(`/matrimony/${sectSlug}-muslim-matrimony`, 'weekly', 0.86);
  });

  // 5. Top Featured & UP Cities x Core Sects
  const coreSects = ['sunni', 'barelvi', 'deobandi', 'shia', 'syed', 'pathan', 'ansari', 'sheikh'];
  SEO_CITIES.filter((c) => c.featured || c.state === 'Uttar Pradesh').forEach((city) => {
    coreSects.forEach((sectSlug) => {
      pushRoute(`/matrimony/${sectSlug}-rishte-in-${city.slug}`, 'weekly', city.slug === 'bareilly' ? 0.94 : 0.86);
    });
  });

  // 6. Profession-Specific Rishte
  allProfSlugs.forEach((profSlug) => {
    pushRoute(`/matrimony/muslim-${profSlug}-rishte`, 'weekly', 0.85);
  });

  // 7. High-Intent Niche Pages (Second Marriage, Divorced, Widow, NRI, Hafiz/Alim, Online Shadi, Free Rishte)
  SEO_NICHE_INTENTS.forEach((niche) => {
    pushRoute(`/matrimony/${niche.slug}`, 'weekly', 0.91);
  });
  pushRoute('/matrimony/second-marriage-in-bareilly', 'weekly', 0.93);
  pushRoute('/matrimony/divorced-muslim-rishte-in-bareilly', 'weekly', 0.93);

  // 8. Evergreen Islamic Matrimony & Biodata SEO Guides (/blog)
  pushRoute('/blog', 'weekly', 0.9);
  SEO_GUIDES.forEach((guide) => {
    pushRoute(`/blog/${guide.slug}`, 'monthly', 0.88);
  });

  return routes;
}
