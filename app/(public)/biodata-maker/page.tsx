import React from 'react';
import type { Metadata } from 'next';
import BiodataMakerClient from '@/components/public/BiodataMakerClient';

export const metadata: Metadata = {
  title: 'Free Islamic Marriage Biodata Maker Online (Download HD PNG & PDF) | Nikah Qubool',
  description:
    'Create a beautiful Muslim marriage biodata online for free in 2 minutes. Customize templates, colors, fonts, Bismillah header, optional photo privacy, and download HD PNG or PDF instantly on Nikah Qubool.',
  keywords: [
    'Free Islamic Marriage Biodata Maker',
    'Muslim Marriage Biodata Format Online',
    'Nikah Biodata Maker Free Download',
    'Muslim Shadi Biodata PDF Maker',
    'Halal Matrimony Biodata Generator',
    'Nikah Qubool Biodata Maker',
  ],
  alternates: { canonical: 'https://nikahqubool.in/biodata-maker' },
  openGraph: {
    title: 'Free Islamic Marriage Biodata Maker Online | Nikah Qubool',
    description:
      'Design a royal Muslim marriage biodata with custom colors, fonts, Islamic templates, and instant HD PNG/PDF download — 100% Free.',
    url: 'https://nikahqubool.in/biodata-maker',
    siteName: 'Nikah Qubool Matrimony',
    type: 'website',
  },
};

export default function BiodataMakerPage() {
  const webAppSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Nikah Qubool Free Islamic Marriage Biodata Maker',
    url: 'https://nikahqubool.in/biodata-maker',
    applicationCategory: 'LifestyleApplication',
    operatingSystem: 'All',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
    description:
      'Free online Muslim marriage biodata maker with royal Islamic templates, custom colors, fonts, photo privacy toggle, and instant HD PNG & PDF download.',
    provider: {
      '@type': 'Organization',
      '@id': 'https://nikahqubool.in/#organization',
      name: 'Nikah Qubool Matrimony Private Limited',
    },
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'Is the Nikah Qubool Islamic Marriage Biodata Maker completely free?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes! You can customize your Muslim marriage biodata with royal templates, colors, fonts, and download HD PNG or PDF completely free without any login or payment.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I create a Muslim biodata without adding a photograph for privacy?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. You can keep the photo hidden for complete Islamic privacy (Parda/Haya) or upload a photo with one click — everything stays privately inside your browser.',
        },
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <BiodataMakerClient />
    </>
  );
}
