import React from 'react';
import type { Metadata } from 'next';
import MatrimonySlugClient from '@/components/public/MatrimonySlugClient';
import { parseMatrimonySlug } from '@/lib/seoCities';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = parseMatrimonySlug(slug);
  const canonicalUrl = `https://nikahqubool.in/matrimony/${encodeURIComponent(data.slug)}`;
  const ogImageUrl = `/matrimony/${encodeURIComponent(data.slug)}/opengraph-image`;

  return {
    title: data.metaTitle,
    description: data.metaDescription,
    keywords: data.keywords,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: data.metaTitle,
      description: data.metaDescription,
      url: canonicalUrl,
      siteName: 'Nikah Qubool Matrimony',
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: data.h1,
        },
      ],
      type: 'website',
      locale: 'en_IN',
    },
    twitter: {
      card: 'summary_large_image',
      title: data.metaTitle,
      description: data.metaDescription,
      images: [ogImageUrl],
    },
  };
}

export default async function DynamicMatrimonyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = parseMatrimonySlug(slug);
  const canonicalUrl = `https://nikahqubool.in/matrimony/${encodeURIComponent(data.slug)}`;

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://nikahqubool.in' },
      { '@type': 'ListItem', position: 2, name: 'Muslim Matrimony', item: 'https://nikahqubool.in/matrimony' },
      { '@type': 'ListItem', position: 3, name: data.h1, item: canonicalUrl },
    ],
  };

  const serviceJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: data.h1,
    description: data.metaDescription,
    url: canonicalUrl,
    serviceType: 'Halal Muslim Matrimony & Matchmaking',
    areaServed: data.city
      ? {
          '@type': 'City',
          name: data.city.name,
          address: {
            '@type': 'PostalAddress',
            addressLocality: data.city.name,
            addressRegion: data.city.state,
            addressCountry: data.city.countryCode || 'IN',
          },
        }
      : { '@type': 'Country', name: 'India' },
    provider: {
      '@type': 'Organization',
      '@id': 'https://nikahqubool.in/#organization',
      name: 'Nikah Qubool Matrimony Private Limited',
      url: 'https://nikahqubool.in',
      telephone: '+91-88790-77002',
      founder: { '@id': 'https://nikahqubool.in/#founder-yasar-mishkat' },
    },
  };

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: data.faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <MatrimonySlugClient data={data} />
    </>
  );
}
