import React from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Login with Mobile OTP | Nikah Qubool Muslim Matrimony',
  description:
    'Secure OTP login to your Nikah Qubool Matrimony account. Access verified Muslim proposals, private photo requests, real-time messages, and live matches across Bareilly & India.',
  keywords: ['Nikah Qubool Login', 'Muslim Matrimony Login India', 'OTP Login Matrimony'],
  alternates: { canonical: 'https://nikahqubool.in/login' },
  openGraph: {
    title: 'Login | Nikah Qubool Matrimony',
    description: 'Sign in securely via mobile OTP to view your verified Muslim matches and proposals.',
    url: 'https://nikahqubool.in/login',
    siteName: 'Nikah Qubool Matrimony',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Nikah Qubool Login' }],
    type: 'website',
  },
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
