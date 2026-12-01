import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BookOpen, ArrowRight, Clock, Sparkles } from 'lucide-react';
import { SEO_GUIDES } from '@/lib/seoGuides';

export const metadata: Metadata = {
  title: 'Muslim Matrimony Guides, Biodata Tips & Halal Nikah Advice | Nikah Qubool Blog',
  description:
    'Read expert Islamic matrimony guides from Nikah Qubool: Bareilly Muslim matrimony guide, ideal Muslim marriage biodata format, second marriage & divorced rishte advice, NRI matchmaking, and online rishta safety checklist.',
  keywords: [
    'Muslim Matrimony Blog India',
    'Halal Nikah Guide',
    'Muslim Marriage Biodata Format',
    'Bareilly Muslim Matrimony Guide',
    'Second Marriage in Islam Guide',
    'Safe Online Rishta Tips',
  ],
  alternates: { canonical: 'https://nikahqubool.in/blog' },
  openGraph: {
    title: 'Nikah Qubool Guides – Halal Matrimony, Biodata & Family Safety',
    description: 'Practical family guides for verified Muslim matchmaking across Bareilly & India.',
    url: 'https://nikahqubool.in/blog',
    siteName: 'Nikah Qubool Matrimony',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Nikah Qubool Guides' }],
    type: 'website',
  },
};

export default function BlogIndexPage() {
  const blogJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'Nikah Qubool Halal Matrimony Guides',
    url: 'https://nikahqubool.in/blog',
    publisher: {
      '@type': 'Organization',
      name: 'Nikah Qubool Matrimony',
      url: 'https://nikahqubool.in',
    },
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 font-sans selection:bg-[#d91b5c] selection:text-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(blogJsonLd) }} />

      <section className="bg-gradient-to-br from-[#140B14] via-[#2F0A1D] to-[#6B0E32] text-white py-14 sm:py-20 px-4 sm:px-6 lg:px-[6%] text-center">
        <div className="max-w-4xl mx-auto space-y-4">
          <span className="inline-flex items-center gap-1.5 bg-white/10 text-amber-300 border border-white/20 px-4 py-1 rounded-full text-[11px] font-black uppercase tracking-widest">
            <BookOpen size={13} /> Islamic Matchmaking Knowledge Hub
          </span>
          <h1 className="text-3xl sm:text-5xl font-serif font-black tracking-tight">
            Nikah Qubool Guides &amp; Marriage Advice
          </h1>
          <p className="text-xs sm:text-sm text-rose-100/90 max-w-2xl mx-auto leading-relaxed">
            Honest, practical guidance for Muslim brides, grooms, and parents covering biodata preparation, Bareilly &amp; Indian matchmaking, second marriage dignity, NRI rishte, and family safety.
          </p>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {SEO_GUIDES.map((guide) => (
            <article
              key={guide.slug}
              className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xs hover:border-rose-200 hover:shadow-md transition-all flex flex-col justify-between space-y-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                  <span className="px-3 py-1 rounded-full bg-rose-50 text-[#d91b5c] border border-rose-100">
                    {guide.category}
                  </span>
                  <span className="text-slate-400 flex items-center gap-1">
                    <Clock size={12} /> {guide.readTime}
                  </span>
                </div>
                <h2 className="text-lg sm:text-xl font-serif font-black text-slate-900 leading-snug">
                  <Link href={`/blog/${guide.slug}`} className="hover:text-[#d91b5c] transition-colors">
                    {guide.title}
                  </Link>
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{guide.excerpt}</p>
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <Link
                  href={`/blog/${guide.slug}`}
                  className="text-xs font-extrabold text-[#d91b5c] hover:text-rose-700 inline-flex items-center gap-1.5"
                >
                  <span>Read Full Guide</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            </article>
          ))}
        </div>

        <div className="bg-slate-950 text-white rounded-3xl p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-amber-300 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles size={13} /> Ready to Begin?
            </p>
            <h2 className="text-lg font-serif font-bold">Explore Verified Muslim Rishte in Your City</h2>
          </div>
          <Link
            href="/matrimony"
            className="px-6 py-3 rounded-2xl bg-[#E21E5B] hover:bg-rose-600 text-white text-xs font-bold inline-flex items-center gap-2 shrink-0"
          >
            <span>Browse City Directory</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}
