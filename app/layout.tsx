import type { Metadata, Viewport } from "next";

import "./globals.css";
import ChunkRecoveryGuard from "@/components/ChunkRecoveryGuard";
import IosToastHost from "@/components/IosDynamicToast";
import NetworkStatusBanner from "@/components/NetworkStatusBanner";
import PrivacyGuard from "@/components/PrivacyGuard";
import SystemShutdownGate from "@/components/SystemShutdownGate";
import TopProgressBar from "@/components/TopProgressBar";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  interactiveWidget: "resizes-content",
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://nikahqubool.in'),
  title: {
    default: "Nikah Qubool™ | Trusted Muslim Matrimony, Shaadi & Marriage Bureau India",
    template: "%s | Nikah Qubool Matrimony"
  },
  description: "Nikah Qubool™ is India's trusted Halal Muslim matrimony & marriage bureau by Nikah Qubool Matrimony Pvt. Ltd. (Bareilly). Find OTP & ID verified rishte across every Indian city.",
  keywords: [
    "Nikah Qubool",
    "Nikah Qubool Matrimony",
    "Nikah Qubool Matrimony Private Limited",
    "Top Muslim Matrimony Site in India",
    "Top 10 Muslim Matrimony Sites",
    "Top 5 Muslim Matrimony Apps",
    "Top Shaadi Site India",
    "Top Muslim Marriage Bureau",
    "Top Matrimony Services India",
    "Top Muslim Rishte Website",
    "Free Islamic Marriage Biodata Maker",
    "NRI Muslim Matrimony Dubai Saudi UK USA",
    "Muslim Matrimony India",
    "Muslim Marriage Bureau",
    "Muslim Shaadi",
    "Online Muslim Shadi",
    "Halal Matrimony",
    "Sunni Matrimony",
    "Shia Matrimony",
    "Syed Pathan Ansari Rishte",
    "Verified Muslim Proposals",
    "Bareilly Muslim Matrimony",
    "Delhi Lucknow Mumbai Hyderabad Muslim Rishte"
  ],
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: [
      { url: "/nikah-qubool-favicon.png", type: "image/png" },
      { url: "/favicon.ico", type: "image/x-icon" },
    ],
    shortcut: "/nikah-qubool-favicon.png",
    apple: "/nikah-qubool-favicon.png",
  },
  openGraph: {
    title: "Nikah Qubool | #1 Trusted Halal Muslim Matrimony Platform",
    description: "Connect with OTP & ID verified Muslim brides and grooms across India. Complete privacy control, Sunnah-guided Nikah, and zero spam.",
    siteName: "Nikah Qubool Matrimony",
    locale: "en_IN",
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Nikah Qubool Halal Matrimony – Verified Muslim Rishte in Bareilly & India',
      },
    ],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Nikah Qubool | Most Trusted Halal Muslim Matrimony',
    description: 'Find your perfect Halal life partner with OTP & ID verified proposals & complete privacy control.',
    images: ['/opengraph-image'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const schemaOrgData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': 'https://nikahqubool.in/#organization',
        name: 'Nikah Qubool™',
        legalName: 'Nikah Qubool Matrimony Private Limited',
        alternateName: [
          'Nikah Qubool',
          'Nikah Qubool Matrimony',
          'Nikah Qubool Matrimony Pvt Ltd',
          'Nikah Qubool Matrimony Private Limited',
          'NikahQubool',
        ],
        url: 'https://nikahqubool.in',
        sameAs: ['https://www.linkedin.com/company/nikahqubool'],
        logo: {
          '@type': 'ImageObject',
          url: 'https://nikahqubool.in/nikah-qubool-logo.png',
        },
        description: 'Nikah Qubool™ (Nikah Qubool Matrimony Private Limited, CIN: U96091UP2026PTC255730) is India’s trusted Halal Muslim Matrimony, Shaadi & Marriage Bureau platform founded by Yasar Mishkat (Founder & CEO), headquartered at SA-15, Deen Dayal Puram, Bareilly, Uttar Pradesh 243001.',
        foundingDate: '2026-12-08',
        identifier: {
          '@type': 'PropertyValue',
          name: 'Corporate Identity Number (CIN)',
          value: 'U96091UP2026PTC255730',
        },
        foundingLocation: {
          '@type': 'Place',
          name: 'Bareilly, Uttar Pradesh, India',
        },
        founder: [
          {
            '@type': 'Person',
            '@id': 'https://nikahqubool.in/#founder-yasar-mishkat',
            name: 'Yasar Mishkat',
            jobTitle: 'Founder & CEO',
            url: 'https://www.linkedin.com/in/yasar-mishkat',
            sameAs: ['https://www.linkedin.com/in/yasar-mishkat'],
            description: 'Yasar Mishkat holds a Master of Computer Applications (MCA) degree and serves as Founder & CEO of Nikah Qubool™ (Nikah Qubool Matrimony Private Limited), leading product strategy, software architecture, privacy engineering, and verified Halal matchmaking across India.',
            worksFor: { '@id': 'https://nikahqubool.in/#organization' },
          },
          {
            '@type': 'Person',
            '@id': 'https://nikahqubool.in/#cofounder-amaan-hussain',
            name: 'Amaan Hussain',
            jobTitle: 'Co-Founder & Director',
            description: 'Amaan Hussain holds a Master of Business Administration (MBA) degree and serves as Co-Founder & Director at Nikah Qubool Matrimony Private Limited, overseeing business operations, member verification governance, and strategic growth.',
            worksFor: { '@id': 'https://nikahqubool.in/#organization' },
          },
          {
            '@type': 'Person',
            '@id': 'https://nikahqubool.in/#cofounder-amaan-ali',
            name: 'Amaan Ali',
            jobTitle: 'Co-Founder & Director',
            url: 'https://www.linkedin.com/in/amaan-ali-b0188b416/',
            sameAs: ['https://www.linkedin.com/in/amaan-ali-b0188b416/'],
            description: 'Amaan Ali holds a Bachelor of Commerce (B.Com) degree and serves as Co-Founder & Director at Nikah Qubool Matrimony Private Limited, managing financial administration, community outreach, and family support coordination.',
            worksFor: { '@id': 'https://nikahqubool.in/#organization' },
          },
        ],
        telephone: '+91-87555-50343',
        email: 'support@nikahqubool.in',
        contactPoint: [
          {
            '@type': 'ContactPoint',
            telephone: '+91-87555-50343',
            email: 'support@nikahqubool.in',
            contactType: 'customer support',
            areaServed: 'IN',
            availableLanguage: ['English', 'Hindi', 'Urdu'],
          },
          {
            '@type': 'ContactPoint',
            telephone: '+91-87555-50343',
            email: 'info@nikahqubool.in',
            contactType: 'general inquiries',
            areaServed: 'IN',
            availableLanguage: ['English', 'Hindi', 'Urdu'],
          },
        ],
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'SA-15, Deen Dayal Puram',
          addressLocality: 'Bareilly',
          addressRegion: 'Uttar Pradesh',
          postalCode: '243001',
          addressCountry: 'IN',
        },
        areaServed: 'India',
      },
      {
        '@type': 'LocalBusiness',
        '@id': 'https://nikahqubool.in/#localbusiness',
        name: 'Nikah Qubool Muslim Matrimony – Bareilly',
        url: 'https://nikahqubool.in/matrimony/bareilly-muslim-matrimony',
        image: 'https://nikahqubool.in/nikah-qubool-logo.png',
        telephone: '+91-87555-50343',
        email: 'info@nikahqubool.in',
        priceRange: 'Free – ₹₹',
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'SA-15, Deen Dayal Puram',
          addressLocality: 'Bareilly',
          addressRegion: 'Uttar Pradesh',
          postalCode: '243001',
          addressCountry: 'IN',
        },
        openingHours: 'Mo-Sa 10:00-19:00',
      },
      {
        '@type': 'WebSite',
        '@id': 'https://nikahqubool.in/#website',
        url: 'https://nikahqubool.in',
        name: 'Nikah Qubool',
        publisher: {
          '@id': 'https://nikahqubool.in/#organization'
        },
        potentialAction: {
          '@type': 'SearchAction',
          target: 'https://nikahqubool.in/matrimony/{search_term_string}',
          'query-input': 'required name=search_term_string'
        }
      }
    ]
  };

  return (
    <html
      lang="en"
      className="h-full antialiased font-sans"
    >
      <head>
        {/* Google Tag Manager (GTM-56HJ6B5M) */}
        <script
          async
          src="https://www.googletagmanager.com/gtm.js?id=GTM-56HJ6B5M"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`,
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Geist:wght@100..900&display=swap" rel="stylesheet" />
        <link rel="icon" href="/nikah-qubool-favicon.png" type="image/png" sizes="any" />
        <link rel="shortcut icon" href="/nikah-qubool-favicon.png" type="image/png" />
        <link rel="apple-touch-icon" href="/nikah-qubool-favicon.png" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaOrgData) }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-56HJ6B5M"
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        <SystemShutdownGate />
        <PrivacyGuard />
        <ChunkRecoveryGuard />
        <IosToastHost />
        <TopProgressBar />
        <NetworkStatusBanner />
        {children}
      </body>
    </html>
  );
}
