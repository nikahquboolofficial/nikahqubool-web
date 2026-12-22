import React from 'react';
import type { Metadata } from 'next';
import BiodataMakerClient from '@/components/public/BiodataMakerClient';

export const metadata: Metadata = {
  title: 'Free Online Marriage Biodata Maker & Muslim Shaadi Biodata Creator (HD PNG / PDF) | Nikah Qubool',
  description:
    'Create a free marriage biodata online in 2 minutes without login! Best online biodata maker & Muslim marriage biodata creator with royal templates, custom colors, font styles, photo privacy & instant HD PNG / PDF download.',
  keywords: [
    'Biodata Maker',
    'Online Biodata Maker',
    'Free Biodata Maker',
    'Marriage Biodata Maker',
    'Free Marriage Biodata Maker',
    'Shaadi Biodata Maker',
    'Shadi Biodata Format',
    'Muslim Marriage Biodata Maker',
    'Free Muslim Marriage Biodata',
    'Muslim Marriage Biodata Creator',
    'Islamic Marriage Biodata Maker',
    'Nikah Biodata Maker Online',
    'Biodata Format for Marriage',
    'Marriage Biodata for Boy',
    'Marriage Biodata for Girl',
    'Online Biodata Maker Free Download PDF',
    'Biodata Banane Wala Website',
    'Nikah Qubool Biodata Maker',
  ],
  alternates: { canonical: 'https://nikahqubool.in/biodata-maker' },
  openGraph: {
    title: 'Free Online Marriage & Muslim Shaadi Biodata Maker (No Login Required) | Nikah Qubool',
    description:
      'Design a professional marriage biodata online for free — choose templates, colors, fonts, optional photo privacy, and download HD PNG or PDF instantly.',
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

  const howToSchema = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: 'How to Create a Free Marriage Biodata Online in 2 Minutes',
    description: 'Step-by-step guide to creating and downloading a free marriage & Muslim shaadi biodata online without login.',
    step: [
      { '@type': 'HowToStep', name: 'Choose a Template, Color & Font', text: 'Select from Royal Mughal Gold, Emerald Nikah, Rose Velvet, or Navy Classic templates and customize your accent color and font style.' },
      { '@type': 'HowToStep', name: 'Enter Personal, Education & Family Details', text: 'Fill in name, date of birth, height, sect, education, job, family background, and contact details or add custom fields.' },
      { '@type': 'HowToStep', name: 'Optional Photo & Instant HD Download', text: 'Optionally upload a photo (or keep it hidden for privacy) and click Download HD Image (PNG) or Save / Print PDF.' },
    ],
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'Is this online marriage biodata maker completely free without login?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes! Nikah Qubool Free Online Biodata Maker requires zero login, zero signup, and zero payment. You can customize and download HD PNG or PDF marriage biodata instantly.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I make both boy and girl Muslim marriage biodata here?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, you can easily customize all fields, headings, Bismillah calligraphy, colors, and add custom fields to create a shaadi biodata for both boys (grooms) and girls (brides).',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I create a Muslim marriage biodata without adding a photo for privacy?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. Photo upload is 100% optional — you can hide the photo for complete Parda/Haya privacy, and even if uploaded, your photo never leaves your browser.',
        },
      },
      {
        '@type': 'Question',
        name: 'How can I share my downloaded shaadi biodata on WhatsApp?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Click Download HD Image (PNG) to get a crisp 1240x1754 high-resolution image that looks sharp on WhatsApp, or click Save / Print PDF for an A4 printable marriage biodata PDF.',
        },
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <BiodataMakerClient />
    </>
  );
}
