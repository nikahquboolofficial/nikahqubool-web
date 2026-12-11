import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MapPin, Users, Briefcase, Sparkles, ArrowRight, ShieldCheck, HeartHandshake, BookOpen } from 'lucide-react';
import { SEO_CITIES, SEO_SECTS, SEO_PROFESSIONS, SEO_NICHE_INTENTS } from '@/lib/seoCities';
import { SEO_GUIDES } from '@/lib/seoGuides';

export const revalidate = 86400; // Refresh live Master API cities daily (ISR)

export const metadata: Metadata = {
  title: 'Muslim Matrimony by City, Sect, Second Marriage & Profession | Nikah Qubool',
  description:
    'Browse OTP & ID verified Muslim brides and grooms across Bareilly, Uttar Pradesh, and all live Indian cities, sects (Sunni, Barelvi, Deobandi, Shia, Syed, Pathan, Ansari), Second Marriage, NRI, and Professions on Nikah Qubool.',
  keywords: [
    'Muslim Matrimony Directory India',
    'Bareilly Muslim Matrimony',
    'Online Muslim Shadi India',
    'Second Marriage Muslim Matrimony',
    'NRI Muslim Matrimony',
    'Free Muslim Rishte',
  ],
  alternates: { canonical: 'https://nikahqubool.in/matrimony' },
  openGraph: {
    title: 'Explore Verified Muslim Matrimony by City & Community | Nikah Qubool',
    description: 'Dynamic pan-India Muslim matrimony directory powered by live cities, sects, and communities with complete photo privacy.',
    url: 'https://nikahqubool.in/matrimony',
    siteName: 'Nikah Qubool Matrimony',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Nikah Qubool Matrimony Directory' }],
    type: 'website',
  },
};

function slugify(input: string): string {
  return String(input || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

async function fetchLiveDynamicCities(): Promise<{ slug: string; name: string }[]> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'https://api.nikahqubool.in/api';
  const knownSlugs = new Set(SEO_CITIES.map((c) => c.slug));
  const extra: { slug: string; name: string }[] = [];

  try {
    const res = await fetch(`${apiUrl}/Master/CITIES`, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(3500) });
    if (res.ok) {
      const json = await res.json();
      const list = Array.isArray(json) ? json : (json?.data || json?.Data || []);
      if (Array.isArray(list)) {
        for (const item of list) {
          const name = String(item?.value || item?.Value || item?.name || item?.Name || '').trim();
          const slug = slugify(name);
          if (slug && slug.length >= 2 && !knownSlugs.has(slug) && slug !== 'other' && slug !== 'others') {
            knownSlugs.add(slug);
            extra.push({ slug, name });
            if (extra.length >= 80) break;
          }
        }
      }
    }
  } catch {
    // Graceful fallback if API offline during build
  }

  return extra;
}

export default async function MatrimonyDirectoryPage() {
  const upAndRohilkhandCities = SEO_CITIES.filter((c) => c.state === 'Uttar Pradesh');
  const otherIndiaCities = SEO_CITIES.filter((c) => c.state !== 'Uttar Pradesh');
  const liveExtraCities = await fetchLiveDynamicCities();

  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Nikah Qubool Muslim Matrimony Directory',
    url: 'https://nikahqubool.in/matrimony',
    description: 'Browse verified Halal Muslim matrimony proposals by Indian city, sect, biradari, second marriage, NRI, and profession.',
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 font-sans selection:bg-[#d91b5c] selection:text-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }} />

      {/* HERO */}
      <section className="bg-gradient-to-br from-[#140B14] via-[#2F0A1D] to-[#6B0E32] text-white py-14 sm:py-20 px-4 sm:px-6 lg:px-[6%] text-center">
        <div className="max-w-4xl mx-auto space-y-4">
          <span className="inline-flex items-center gap-1.5 bg-white/10 text-amber-300 border border-white/20 px-3.5 py-1 rounded-full text-[11px] font-black uppercase tracking-widest">
            <Sparkles size={13} /> Dynamic Pan-India Halal Matchmaking Directory
          </span>
          <h1 className="text-3xl sm:text-5xl font-serif font-black tracking-tight">
            Explore Verified Muslim Rishte Across Every Indian City
          </h1>
          <p className="text-xs sm:text-sm text-rose-100/90 max-w-2xl mx-auto leading-relaxed">
            Discover verified Muslim brides and grooms from Bareilly, Uttar Pradesh, Delhi NCR, Mumbai, Hyderabad, Bengaluru, and cities nationwide — filtered by Sect, Biradari, Second Marriage, NRI, and Profession.
          </p>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 space-y-10">
        {/* FEATURED BAREILLY SPOTLIGHT */}
        <section className="bg-gradient-to-r from-rose-50 via-white to-amber-50/50 rounded-3xl p-6 sm:p-8 border-2 border-rose-200/80 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-wider text-[#d91b5c]">
                <ShieldCheck size={14} /> Headquartered in Bareilly, UP
              </span>
              <h2 className="text-xl sm:text-2xl font-serif font-black text-slate-900">
                Bareilly &amp; Rohilkhand Muslim Matrimony
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
                Connect with verified Sunni, Barelvi, Deobandi, Syed, Pathan, Sheikh &amp; Ansari families across Civil Lines, Stadium Road, Shahdana, Qila, Rajendra Nagar, Izatnagar, Pilibhit, Badaun, Shahjahanpur, Rampur, and Moradabad.
              </p>
            </div>
            <Link
              href="/matrimony/bareilly-muslim-matrimony"
              className="px-6 py-3 rounded-2xl bg-[#E21E5B] hover:bg-rose-600 text-white text-xs font-bold inline-flex items-center gap-2 shrink-0 shadow-md transition-all"
            >
              <span>Explore Bareilly Rishte</span>
              <ArrowRight size={14} />
            </Link>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {[
              { label: 'Bareilly Brides', href: '/matrimony/muslim-brides-in-bareilly' },
              { label: 'Bareilly Grooms', href: '/matrimony/muslim-grooms-in-bareilly' },
              { label: 'Bareilly Nikah Bureau', href: '/matrimony/nikah-bureau-in-bareilly' },
              { label: 'Sunni Rishte in Bareilly', href: '/matrimony/sunni-rishte-in-bareilly' },
              { label: 'Barelvi Rishte in Bareilly', href: '/matrimony/barelvi-rishte-in-bareilly' },
              { label: 'Deobandi Rishte in Bareilly', href: '/matrimony/deobandi-rishte-in-bareilly' },
              { label: 'Syed Rishte in Bareilly', href: '/matrimony/syed-rishte-in-bareilly' },
              { label: 'Pathan Rishte in Bareilly', href: '/matrimony/pathan-rishte-in-bareilly' },
              { label: 'Ansari Rishte in Bareilly', href: '/matrimony/ansari-rishte-in-bareilly' },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="px-3.5 py-1.5 rounded-full bg-white hover:bg-[#d91b5c] text-slate-800 hover:text-white border border-rose-200 text-xs font-bold transition-all"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </section>

        {/* HIGH-DEMAND SPECIAL CATEGORIES (SECOND MARRIAGE, NRI, ONLINE SHADI, HAFIZ/ALIM) */}
        <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-xs space-y-5">
          <h2 className="text-lg sm:text-xl font-serif font-black text-slate-900 flex items-center gap-2">
            <HeartHandshake size={19} className="text-[#d91b5c]" /> Special Muslim Matrimony Categories
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {SEO_NICHE_INTENTS.map((item) => (
              <Link
                key={item.slug}
                href={`/matrimony/${item.slug}`}
                className="p-4 rounded-2xl bg-slate-50 hover:bg-rose-50 border border-slate-200/80 hover:border-rose-200 text-xs font-bold text-slate-800 hover:text-[#d91b5c] transition-all flex items-center justify-between gap-2"
              >
                <span>{item.short}</span>
                <ArrowRight size={13} className="opacity-60 shrink-0" />
              </Link>
            ))}
          </div>
        </section>

        {/* UTTAR PRADESH CITIES */}
        <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-xs space-y-5">
          <h2 className="text-lg sm:text-xl font-serif font-black text-slate-900 flex items-center gap-2">
            <MapPin size={19} className="text-[#d91b5c]" /> Muslim Matrimony in Uttar Pradesh
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {upAndRohilkhandCities.map((c) => (
              <Link
                key={c.slug}
                href={c.slug === 'bareilly' ? '/matrimony/bareilly-muslim-matrimony' : `/matrimony/muslim-matrimony-in-${c.slug}`}
                className="px-4 py-3 rounded-2xl bg-slate-50 hover:bg-rose-50 border border-slate-200/80 hover:border-rose-200 text-xs font-bold text-slate-800 hover:text-[#d91b5c] transition-all flex items-center justify-between"
              >
                <span>{c.name}</span>
                <ArrowRight size={13} className="opacity-50" />
              </Link>
            ))}
          </div>
        </section>

        {/* ALL MAJOR INDIAN CITIES */}
        <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-xs space-y-5">
          <h2 className="text-lg sm:text-xl font-serif font-black text-slate-900 flex items-center gap-2">
            <MapPin size={19} className="text-[#d91b5c]" /> Muslim Matrimony in Major Indian Cities
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {otherIndiaCities.map((c) => (
              <Link
                key={c.slug}
                href={`/matrimony/muslim-matrimony-in-${c.slug}`}
                className="px-4 py-3 rounded-2xl bg-slate-50 hover:bg-rose-50 border border-slate-200/80 hover:border-rose-200 text-xs font-bold text-slate-800 hover:text-[#d91b5c] transition-all flex items-center justify-between"
              >
                <div>
                  <span className="block">{c.name}</span>
                  <span className="text-[10px] font-medium text-slate-400">{c.state}</span>
                </div>
                <ArrowRight size={13} className="opacity-50 shrink-0" />
              </Link>
            ))}
          </div>

          {/* LIVE DATABASE-SYNCED ADDITIONAL CITIES */}
          {liveExtraCities.length > 0 && (
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">
                More Indian Cities (Live Directory)
              </h3>
              <div className="flex flex-wrap gap-2">
                {liveExtraCities.map((c) => (
                  <Link
                    key={c.slug}
                    href={`/matrimony/muslim-matrimony-in-${c.slug}`}
                    className="px-3 py-1.5 rounded-full bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-[11px] font-bold text-slate-700 hover:text-[#d91b5c] transition-all"
                  >
                    {c.name}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* BY SECT & BIRADARI */}
        <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-xs space-y-5">
          <h2 className="text-lg sm:text-xl font-serif font-black text-slate-900 flex items-center gap-2">
            <Users size={19} className="text-[#d91b5c]" /> Browse by Muslim Sect &amp; Biradari
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {SEO_SECTS.map((s) => (
              <Link
                key={s.slug}
                href={`/matrimony/${s.slug}-muslim-matrimony`}
                className="px-4 py-2 rounded-full bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-xs font-bold text-slate-800 hover:text-[#d91b5c] transition-all"
              >
                {s.name} Matrimony
              </Link>
            ))}
          </div>
        </section>

        {/* BY PROFESSION */}
        <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-xs space-y-5">
          <h2 className="text-lg sm:text-xl font-serif font-black text-slate-900 flex items-center gap-2">
            <Briefcase size={19} className="text-[#d91b5c]" /> Browse by Profession
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {SEO_PROFESSIONS.map((p) => (
              <Link
                key={p.slug}
                href={`/matrimony/muslim-${p.slug}-rishte`}
                className="px-4 py-2 rounded-full bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-xs font-bold text-slate-800 hover:text-[#d91b5c] transition-all"
              >
                Muslim {p.name} Rishte
              </Link>
            ))}
          </div>
        </section>

        {/* HELPFUL GUIDES LINKS */}
        <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-xs space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-lg sm:text-xl font-serif font-black text-slate-900 flex items-center gap-2">
              <BookOpen size={19} className="text-[#d91b5c]" /> Halal Matchmaking &amp; Biodata Guides
            </h2>
            <Link href="/blog" className="text-xs font-bold text-[#d91b5c] hover:underline">
              View All Guides &rarr;
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {SEO_GUIDES.slice(0, 4).map((g) => (
              <Link
                key={g.slug}
                href={`/blog/${g.slug}`}
                className="p-4 rounded-2xl bg-slate-50 hover:bg-rose-50/60 border border-slate-200/80 hover:border-rose-200 transition-all space-y-1"
              >
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#d91b5c]">{g.category}</span>
                <p className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-2">{g.title}</p>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
