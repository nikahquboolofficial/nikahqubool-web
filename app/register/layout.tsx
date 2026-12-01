import React from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Register Free – Create Muslim Matrimony Profile | Nikah Qubool',
  description:
    'Create your free verified Muslim matrimony profile on Nikah Qubool in 2 minutes. Find Sunni, Barelvi, Deobandi, Shia, Syed, Pathan & Ansari brides and grooms across Bareilly & India.',
  keywords: [
    'Free Muslim Matrimony Registration',
    'Register Nikah Qubool',
    'Bareilly Muslim Matrimony Sign Up',
    'Create Halal Matrimony Profile India',
  ],
  alternates: { canonical: 'https://nikahqubool.in/register' },
  openGraph: {
    title: 'Free Registration | Nikah Qubool Muslim Matrimony',
    description: 'Join India’s privacy-first Halal Muslim matrimony platform for free with mobile OTP verification.',
    url: 'https://nikahqubool.in/register',
    siteName: 'Nikah Qubool Matrimony',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Register on Nikah Qubool' }],
    type: 'website',
  },
};

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
