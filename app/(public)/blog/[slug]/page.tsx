import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronRight, Clock } from 'lucide-react';
import { SEO_GUIDES, getGuideBySlug } from '@/lib/seoGuides';

export function generateStaticParams() {
  return SEO_GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);
  if (!guide) {
    return { title: 'Guide Not Found | Nikah Qubool' };
  }
  const canonicalUrl = `https://nikahqubool.in/blog/${guide.slug}`;
  const ogImage = `/blog/${guide.slug}/opengraph-image`;

  return {
    title: guide.metaTitle,
    description: guide.metaDescription,
    keywords: guide.keywords,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: guide.metaTitle,
      description: guide.metaDescription,
      url: canonicalUrl,
      siteName: 'Nikah Qubool Matrimony',
      type: 'article',
      publishedTime: guide.updatedAt,
      images: [{ url: ogImage, width: 1200, height: 630, alt: guide.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: guide.metaTitle,
      description: guide.metaDescription,
      images: [ogImage],
    },
  };
}

export default async function GuideArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);
  if (!guide) notFound();

  const canonicalUrl = `https://nikahqubool.in/blog/${guide.slug}`;

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: guide.title,
    description: guide.metaDescription,
    datePublished: guide.updatedAt,
    dateModified: guide.updatedAt,
    mainEntityOfPage: canonicalUrl,
    image: `https://nikahqubool.in/blog/${guide.slug}/opengraph-image`,
    author: {
      '@type': 'Person',
      '@id': 'https://nikahqubool.in/#founder-yasar-mishkat',
      name: 'Yasar Mishkat',
      jobTitle: 'Founder & CEO',
      url: 'https://www.linkedin.com/in/yasar-mishkat',
    },
    publisher: {
      '@type': 'Organization',
      '@id': 'https://nikahqubool.in/#organization',
      name: 'Nikah Qubool Matrimony Private Limited',
      url: 'https://nikahqubool.in',
      logo: { '@type': 'ImageObject', url: 'https://nikahqubool.in/nikah-qubool-logo.png' },
    },
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://nikahqubool.in' },
      { '@type': 'ListItem', position: 2, name: 'Guides', item: 'https://nikahqubool.in/blog' },
      { '@type': 'ListItem', position: 3, name: guide.title, item: canonicalUrl },
    ],
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 sm:py-16 px-4 sm:px-6 lg:px-[8%] font-sans text-slate-800 selection:bg-[#d91b5c] selection:text-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />

      <article className="max-w-3xl mx-auto bg-white rounded-3xl p-6 sm:p-12 shadow-sm border border-slate-200/90 space-y-8">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
          <Link href="/" className="hover:text-[#d91b5c]">Home</Link>
          <ChevronRight size={13} />
          <Link href="/blog" className="hover:text-[#d91b5c]">Guides</Link>
          <ChevronRight size={13} />
          <span className="text-slate-600 truncate">{guide.category}</span>
        </nav>

        <header className="space-y-3 pb-6 border-b border-slate-100">
          <div className="flex items-center gap-3 text-xs font-bold">
            <span className="px-3 py-1 rounded-full bg-rose-50 text-[#d91b5c] border border-rose-100">
              {guide.category}
            </span>
            <span className="text-slate-400 flex items-center gap-1">
              <Clock size={13} /> {guide.readTime}
            </span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-serif font-black text-slate-900 leading-tight">
            {guide.title}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">{guide.excerpt}</p>
        </header>

        <div className="space-y-8 text-xs sm:text-sm text-slate-700 leading-relaxed">
          {guide.sections.map((sec) => (
            <section key={sec.heading} className="space-y-3">
              <h2 className="text-lg sm:text-xl font-serif font-bold text-slate-900 border-l-4 border-[#d91b5c] pl-3">
                {sec.heading}
              </h2>
              {sec.paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
              {sec.bullets && (
                <ul className="space-y-2 pt-1">
                  {sec.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        {/* RELATED CITY/CATEGORY LINKS */}
        <section className="pt-6 border-t border-slate-100 space-y-3">
          <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">
            Explore Related Matrimony Pages
          </h3>
          <div className="flex flex-wrap gap-2">
            {guide.relatedMatrimonyLinks.map((lnk) => (
              <Link
                key={lnk.href}
                href={lnk.href}
                className="px-3.5 py-2 rounded-full bg-rose-50 hover:bg-[#d91b5c] text-[#d91b5c] hover:text-white border border-rose-200 text-xs font-bold transition-all"
              >
                {lnk.label}
              </Link>
            ))}
          </div>
        </section>

        {/* CTA */}
        <div className="bg-slate-950 text-white rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-serif font-bold text-base">Start Your Verified Halal Match Search Today</h3>
            <p className="text-xs text-slate-300">Free registration with mobile OTP verification &amp; full photo privacy.</p>
          </div>
          <Link
            href="/register"
            className="px-5 py-2.5 rounded-xl bg-[#E21E5B] hover:bg-rose-600 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
          >
            <span>Register Free</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className="pt-2">
          <Link href="/blog" className="text-xs font-bold text-slate-500 hover:text-[#d91b5c] inline-flex items-center gap-1.5">
            <ArrowLeft size={14} /> Back to All Guides
          </Link>
        </div>
      </article>
    </div>
  );
}
