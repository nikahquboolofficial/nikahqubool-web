import React from 'react';
import type { Metadata } from 'next';
import ContactUsClient from '@/components/public/ContactUsClient';

export const metadata: Metadata = {
  title: 'Contact Us â€“ Bareilly Office, Helpline & WhatsApp Support | Nikah Qubool',
  description:
    'Contact Nikah Qubool Matrimony (SA-15, Deen Dayal Puram, Bareilly, UP 243001). Helpline & WhatsApp: +91 86790 77002 | Email: support@nikahqubool.in / info@nikahqubool.in.',
  keywords: [
    'Contact Nikah Qubool',
    'Nikah Qubool Bareilly Office',
    'Muslim Matrimony Helpline India',
    'Bareilly Muslim Marriage Bureau Contact',
    'Nikah Qubool Support Number',
  ],
  alternates: { canonical: 'https://nikahqubool.in/contact-us' },
  openGraph: {
    title: 'Contact Nikah Qubool Matrimony | Bareilly HQ & Support Desk',
    description: 'Reach our dedicated matrimonial advisors via Phone/WhatsApp (+91 86790 77002) or Email (support@nikahqubool.in / info@nikahqubool.in).',
    url: 'https://nikahqubool.in/contact-us',
    siteName: 'Nikah Qubool Matrimony',
    images: [{ url: '/nikah-qubool-logo.png', width: 1200, height: 630, alt: 'Contact Nikah Qubool' }],
    type: 'website',
  },
};

export default function ContactUsPage() {
  const contactJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: 'Contact Nikah Qubool Matrimony',
    url: 'https://nikahqubool.in/contact-us',
    mainEntity: {
      '@type': 'LocalBusiness',
      name: 'Nikah Quboolâ„¢',
      legalName: 'Nikah Qubool Matrimony Private Limited',
      identifier: {
        '@type': 'PropertyValue',
        name: 'Corporate Identity Number (CIN)',
        value: 'U96091UP2026PTC255730',
      },
            url: 'https://nikahqubool.in',
      sameAs: ['https://www.linkedin.com/company/nikahqubool'],
      image: 'https://nikahqubool.in/nikah-qubool-logo.png',
      telephone: '+91-86790-77002',
      email: 'support@nikahqubool.in',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'SA-15, Deen Dayal Puram',
        addressLocality: 'Bareilly',
        addressRegion: 'Uttar Pradesh',
        postalCode: '243001',
        addressCountry: 'IN',
      },
      openingHours: 'Mo-Sa 10:00-19:00',
      areaServed: ['Bareilly', 'Uttar Pradesh', 'India'],
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(contactJsonLd) }} />
      <ContactUsClient />
    </>
  );
}
