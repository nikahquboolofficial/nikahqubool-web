import React from 'react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import LoginModalWrapper from '@/components/layout/LoginModalWrapper';
import { AuthModalProvider } from '@/context/AuthModalContext';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Nikah Qubool™ | Trusted Muslim Matrimony, Shaadi & Marriage Bureau India',
  description: 'Nikah Qubool™ is India’s trusted Halal Muslim matrimony & marriage bureau by Nikah Qubool Matrimony Pvt. Ltd. Find OTP & ID verified Muslim rishte across every Indian city.',
  keywords: [
    "Nikah Qubool",
    "Nikah Qubool Matrimony",
    "Nikah Qubool Matrimony Private Limited",
    "Yasar Mishkat",
    "Muslim Matrimony India",
    "Muslim Marriage Bureau",
    "Muslim Shaadi Online",
    "Verified Muslim Rishte",
    "Sunni Shia Syed Pathan Ansari Matrimony",
    "Halal Matchmaking India",
    "Free Muslim Matrimonial Registration"
  ],
  icons: {
    icon: [
      { url: "/nikah-qubool-favicon.png", type: "image/png" },
      { url: "/favicon.ico", type: "image/x-icon" },
    ],
    shortcut: "/nikah-qubool-favicon.png",
    apple: "/nikah-qubool-favicon.png",
  },
  openGraph: {
    title: 'Nikah Qubool™ | Trusted Muslim Matrimony, Shaadi & Marriage Bureau',
    description: 'India’s privacy-first Halal Muslim matrimony & marriage bureau by Nikah Qubool Matrimony Pvt. Ltd. Browse OTP & ID verified rishte across India.',
    siteName: 'Nikah Qubool Matrimony',
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Nikah Qubool Halal Matrimony – Bareilly & Pan-India',
      },
    ],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Nikah Qubool™ | Halal Muslim Matrimony & Marriage Bureau',
    description: 'OTP & ID verified Muslim brides and grooms across India with complete photo privacy. Operated by Nikah Qubool Matrimony Pvt. Ltd.',
    images: ['/opengraph-image'],
  },
};

export default function PublicGroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthModalProvider>
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 selection:bg-[#d91b5c] selection:text-white font-sans antialiased">
        <Navbar />
        <main className="flex-grow pt-16 sm:pt-20 w-full">
          {children}
        </main>
        <Footer />
        <LoginModalWrapper />
      </div>
    </AuthModalProvider>
  );
}
