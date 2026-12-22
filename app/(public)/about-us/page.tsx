import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import {
  ShieldCheck, HeartHandshake, Lock, Sparkles, CheckCircle2,
  Users, MapPin, Award, MessageCircle, PhoneCall, ArrowRight,
  Compass, Target, Building2, Mail, Headphones
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'About Us & Leadership | Nikah Qubool Matrimony Private Limited (Yasar Mishkat)',
  description:
    'Nikah Quboolâ„¢ (Nikah Qubool Matrimony Private Limited), founded by Yasar Mishkat (Founder & CEO) with Co-Founders Amaan Hussain & Amaan Ali, is Indiaâ€™s trusted Halal Muslim matrimony & marriage bureau headquartered at SA-15, Deen Dayal Puram, Bareilly.',
  keywords: [
    'About Nikah Qubool',
    'Nikah Qubool Founder',
    'Yasar Mishkat Nikah Qubool',
    'Nikah Qubool CEO Owner',
    'Nikah Qubool Matrimony Private Limited',
    'Amaan Hussain Amaan Ali Nikah Qubool',
    'Halal Muslim Matrimony India',
    'Verified Muslim Marriage Bureau Bareilly',
  ],
  alternates: { canonical: 'https://nikahqubool.in/about-us' },
  openGraph: {
    title: 'About Nikah Quboolâ„¢ & Leadership | Founded by Yasar Mishkat',
    description:
      'Operated by Nikah Qubool Matrimony Private Limited (SA-15, Deen Dayal Puram, Bareilly). Led by Founder & CEO Yasar Mishkat and Co-Founders Amaan Hussain & Amaan Ali.',
    url: 'https://nikahqubool.in/about-us',
    siteName: 'Nikah Qubool Matrimony',
    images: [{ url: '/nikah-qubool-logo.png', width: 1200, height: 630, alt: 'About Nikah Qubool Matrimony' }],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About Nikah Qubool Matrimony Pvt. Ltd.',
    description: 'Meet the leadership behind Nikah Quboolâ„¢: Yasar Mishkat (Founder & CEO), Amaan Hussain, and Amaan Ali.',
    images: ['/nikah-qubool-logo.png'],
  },
};

export default function AboutUsPage() {
  const aboutJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: 'About Nikah Qubool Matrimony Private Limited',
    url: 'https://nikahqubool.in/about-us',
    description:
      'Nikah Qubool is Indiaâ€™s Halal Muslim matrimony platform operated by Nikah Qubool Matrimony Private Limited, founded by Yasar Mishkat (Founder & CEO) alongside Co-Founders Amaan Hussain and Amaan Ali, headquartered in Bareilly, Uttar Pradesh.',
    mainEntity: {
      '@type': 'Organization',
      name: 'Nikah Quboolâ„¢',
      legalName: 'Nikah Qubool Matrimony Private Limited',
      foundingDate: '2026-12-08',
      identifier: {
        '@type': 'PropertyValue',
        name: 'Corporate Identity Number (CIN)',
        value: 'U96091UP2026PTC255730',
      },
      alternateName: ['Nikah Qubool', 'Nikah Qubool Matrimony', 'Nikah Qubool Matrimony Pvt Ltd'],
      url: 'https://nikahqubool.in',
      sameAs: ['https://www.linkedin.com/company/nikahqubool'],
      logo: 'https://nikahqubool.in/nikah-qubool-logo.png',
      telephone: '+91-86790-77002',
      email: 'support@nikahqubool.in',
      founder: [
        {
          '@type': 'Person',
          name: 'Yasar Mishkat',
          jobTitle: 'Founder & CEO',
          url: 'https://www.linkedin.com/in/yasar-mishkat',
          sameAs: ['https://www.linkedin.com/in/yasar-mishkat'],
          description: 'Yasar Mishkat holds a Master of Computer Applications (MCA) degree and is Founder & CEO of Nikah Qubool Matrimony Private Limited, leading product architecture, platform technology, and pan-India matchmaking strategy.',
        },
        {
          '@type': 'Person',
          name: 'Amaan Hussain',
          jobTitle: 'Co-Founder & Director',
          description: 'Amaan Hussain holds a Master of Business Administration (MBA) degree and serves as Co-Founder & Director at Nikah Qubool Matrimony Private Limited, managing core operations, verification workflows, and strategic growth.',
        },
        {
          '@type': 'Person',
          name: 'Amaan Ali',
          jobTitle: 'Co-Founder & Director',
          url: 'https://www.linkedin.com/in/amaan-ali-b0188b416/',
          sameAs: ['https://www.linkedin.com/in/amaan-ali-b0188b416/'],
          description: 'Amaan Ali holds a Bachelor of Commerce (B.Com) degree and serves as Co-Founder & Director at Nikah Qubool Matrimony Private Limited, leading financial administration, community outreach, and member support.',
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
    },
  };

  const leadershipFaqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'Who is the founder, CEO, and owner of Nikah Qubool?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yasar Mishkat (MCA) is the Founder & CEO of Nikah Quboolâ„¢ (Nikah Qubool Matrimony Private Limited, CIN: U96091UP2026PTC255730), alongside Co-Founders and Directors Amaan Hussain (MBA) and Amaan Ali (B.Com). The company is headquartered at SA-15, Deen Dayal Puram, Bareilly, Uttar Pradesh â€“ 243001.',
        },
      },
      {
        '@type': 'Question',
        name: 'Nikah Qubool ka owner, founder aur CEO kaun hai? (à¤¨à¤¿à¥˜à¤¾à¤¹ à¥˜à¤¬à¥‚à¤² à¤•à¥‡ à¤®à¤¾à¤²à¤¿à¤• à¤”à¤° à¤¸à¤‚à¤¸à¥à¤¥à¤¾à¤ªà¤• à¤•à¥Œà¤¨ à¤¹à¥ˆà¤‚?)',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Nikah Quboolâ„¢ (Nikah Qubool Matrimony Private Limited, CIN: U96091UP2026PTC255730) ke Founder aur CEO Yasar Mishkat (MCA) hain, aur Co-Founders & Directors Amaan Hussain (MBA) aur Amaan Ali (B.Com) hain. Company ka registered office SA-15, Deen Dayal Puram, Bareilly (UP 243001) mein hai.',
        },
      },
    ],
  };

  return (
    <div className="min-h-screen bg-white font-sans text-slate-800 selection:bg-[#d91b5c] selection:text-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(leadershipFaqJsonLd) }} />

      {/* HERO BANNER */}
      <section className="relative bg-gradient-to-br from-[#140B14] via-[#2B0C1E] to-[#5E0E2F] text-white py-16 sm:py-24 px-4 sm:px-6 lg:px-[8%] overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-[#E21E5B]/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />
        <div className="max-w-4xl mx-auto text-center space-y-5 relative z-10">
          <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/10 border border-white/20 text-amber-300 text-[11px] font-bold uppercase tracking-widest backdrop-blur-sm">
            <Sparkles size={13} /> Our Mission & Heritage
          </span>
          <h1 className="text-3xl sm:text-5xl font-serif font-black tracking-tight leading-tight">
            Dignified, Verified &amp; 100% Halal Muslim Matchmaking for Modern Families
          </h1>
          <p className="text-sm sm:text-base text-rose-100/90 max-w-2xl mx-auto leading-relaxed">
            Founded in Bareilly, Uttar Pradesh and trusted by respected families across India, <strong className="text-white">Nikah Qubool</strong> was built to replace casual dating apps and unverified portals with a deeply respectful, privacy-first platform designed exclusively for serious Nikah proposals.
          </p>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-16">
        {/* SECTION 1: COMPANY OVERVIEW (WHO WE ARE) */}
        <section className="space-y-6">
          <div className="space-y-2">
            <span className="text-xs font-black uppercase tracking-widest text-[#d91b5c]">About the Company</span>
            <h2 className="text-2xl sm:text-3xl font-serif font-black text-slate-900">
              Built with Islamic Etiquette, Powered by Modern Technology
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-slate-600 leading-relaxed">
            <p>
              Searching for a righteous life partner is one of the most sacred responsibilities for any Muslim individual and their family. Yet for years, Indian Muslim families had to choose between slow traditional word-of-mouth marriage bureaus with steep commissions or unverified online portals lacking modesty and photo safety.
            </p>
            <p>
              Operated by <strong className="text-slate-900">Nikah Qubool Matrimony Private Limited</strong> (CIN: <strong className="font-mono text-slate-800">U96091UP2026PTC255730</strong>) from our corporate headquarters in <strong className="text-slate-900">Bareilly, Uttar Pradesh</strong>, <strong className="text-slate-900">Nikah Quboolâ„¢</strong> bridges Islamic values (<em>Haya</em>) and verified technologyâ€”enabling brides, grooms, and parents across India to connect safely and respectfully for serious Nikah proposals.
            </p>
          </div>

          {/* Corporate Identity Quick Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-2">
            {[
              { label: 'Registered Entity', value: 'Nikah Qubool Matrimony Pvt. Ltd.' },
              { label: 'MCA Corporate ID (CIN)', value: 'U96091UP2026PTC255730', mono: true },
              { label: 'Incorporated On', value: 'December 8, 2026 (India)' },
              { label: 'Registered Office', value: 'SA-15, Deen Dayal Puram, Bareilly 243001' },
            ].map((item) => (
              <div key={item.label} className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                  {item.label}
                </span>
                <span className={`text-xs font-bold text-slate-900 block ${item.mono ? 'font-mono' : ''}`}>
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 2: VISION & MISSION */}
        <section className="space-y-6">
          <div className="space-y-2">
            <span className="text-xs font-black uppercase tracking-widest text-[#d91b5c]">Purpose &amp; Direction</span>
            <h2 className="text-2xl sm:text-3xl font-serif font-black text-slate-900">
              Our Vision &amp; Mission
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-7 rounded-3xl bg-gradient-to-br from-[#FFF5F7] via-white to-white border border-rose-200/90 shadow-xs space-y-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#E21E5B] text-white flex items-center justify-center shadow-sm">
                <Compass size={21} />
              </div>
              <h3 className="text-xl font-serif font-black text-slate-900">Our Vision</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                To become India&apos;s most trusted, privacy-first Halal Muslim matrimonial ecosystemâ€”where every family across cities, towns, and NRI communities can find pious, well-matched life partners with complete confidence, dignity, and zero broker interference.
              </p>
              <ul className="space-y-1.5 text-xs text-slate-600 pt-1">
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={14} className="text-[#d91b5c] shrink-0" />
                  <span>Preserve Islamic modesty (<em>Haya</em>) in modern online matchmaking</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={14} className="text-[#d91b5c] shrink-0" />
                  <span>Eliminate fake profiles, hidden fees, and middleman commissions</span>
                </li>
              </ul>
            </div>

            <div className="p-7 rounded-3xl bg-gradient-to-br from-slate-50 via-white to-white border border-slate-200/90 shadow-xs space-y-3.5">
              <div className="w-11 h-11 rounded-2xl bg-slate-900 text-amber-300 flex items-center justify-center shadow-sm">
                <Target size={21} />
              </div>
              <h3 className="text-xl font-serif font-black text-slate-900">Our Mission</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                To empower Muslim brides, grooms, and parents with multi-layer identity verification, granular Allow/Deny photo-access controls, and transparent matchmaking tools across every Indian cityâ€”backed by responsive human Member Care.
              </p>
              <ul className="space-y-1.5 text-xs text-slate-600 pt-1">
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                  <span>Enforce 100% OTP authentication, Selfie &amp; Govt ID verification</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                  <span>Support simple, anti-dowry, family-backed Nikah conversations</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* SECTION 3: FOUNDERS & LEADERSHIP (E-E-A-T & KNOWLEDGE GRAPH) */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="text-xs font-black uppercase tracking-widest text-[#d91b5c]">Leadership &amp; Governance</span>
              <h2 className="text-2xl sm:text-3xl font-serif font-black text-slate-900">
                Board of Directors &amp; Founding Leadership
              </h2>
              <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
                <strong>Nikah Quboolâ„¢ (Nikah Qubool Matrimony Private Limited)</strong> is led by{' '}
                <strong className="text-slate-900">Yasar Mishkat (Founder &amp; CEO, MCA)</strong> alongside Co-Founders &amp; Directors{' '}
                <strong className="text-slate-900">Amaan Hussain (MBA)</strong> and <strong className="text-slate-900">Amaan Ali (B.Com)</strong> â€” combining software engineering, business strategy, and transparent administration to serve families across India.
              </p>
            </div>
            <a
              href="https://www.linkedin.com/company/nikahqubool"
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#BFDBFE] text-[#0A66C2] text-xs font-bold transition-all self-start sm:self-end"
            >
              <span>Company LinkedIn</span>
              <ArrowRight size={13} />
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                initials: 'YM',
                name: 'Yasar Mishkat',
                role: 'Founder & CEO',
                degree: 'MCA (Master of Computer Applications)',
                highlight: true,
                linkedinUrl: 'https://www.linkedin.com/in/yasar-mishkat',
                bio: 'Leads overall corporate vision, full-stack product engineering, AI-assisted verification systems, and data-privacy architecture across web and mobile apps.',
                duties: [
                  'Product Vision & Technology Architecture',
                  'Privacy Engineering & Security Compliance',
                  'Designated Grievance Officer (IT Rules 2021)',
                ],
              },
              {
                initials: 'AH',
                name: 'Amaan Hussain',
                role: 'Co-Founder & Director',
                degree: 'MBA (Master of Business Administration)',
                highlight: false,
                linkedinUrl: '',
                bio: 'Oversees business operations, strategic growth, verification quality governance, and service excellence across Indian cities.',
                duties: [
                  'Business Operations & Growth Strategy',
                  'Profile Verification & Trust-Safety Audits',
                  'Membership Experience & Partnerships',
                ],
              },
              {
                initials: 'AA',
                name: 'Amaan Ali',
                role: 'Co-Founder & Director',
                degree: 'B.Com (Bachelor of Commerce)',
                highlight: false,
                linkedinUrl: 'https://www.linkedin.com/in/amaan-ali-b0188b416/',
                bio: 'Drives financial administration, community outreach, brand awareness, and dedicated family advisory support.',
                duties: [
                  'Financial Administration & Billing Governance',
                  'Community Outreach & Regional Expansion',
                  'Family Support Desk Coordination',
                ],
              },
            ].map((leader) => (
              <div
                key={leader.name}
                className={`p-6 rounded-3xl border space-y-4 transition-all flex flex-col justify-between ${
                  leader.highlight
                    ? 'bg-gradient-to-b from-rose-50/70 via-white to-white border-rose-200 shadow-sm'
                    : 'bg-slate-50/70 border-slate-200/80'
                }`}
              >
                <div className="space-y-3.5">
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`w-13 h-13 rounded-2xl flex items-center justify-center font-serif font-black text-base shrink-0 ${
                        leader.highlight
                          ? 'bg-gradient-to-br from-[#E21E5B] to-[#C2185B] text-white shadow-sm'
                          : 'bg-slate-900 text-amber-300'
                      }`}
                    >
                      {leader.initials}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-serif font-bold text-base text-slate-900 truncate">{leader.name}</h3>
                      <span className="inline-block text-[11px] font-bold text-[#d91b5c] uppercase tracking-wide">
                        {leader.role}
                      </span>
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200/90 text-[11px] font-bold text-slate-700 shadow-2xs">
                    <Award size={12} className="text-[#d91b5c] shrink-0" />
                    <span>{leader.degree}</span>
                  </div>
                  <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">{leader.bio}</p>
                  <ul className="space-y-1.5 pt-1 border-t border-slate-200/70">
                    {leader.duties.map((duty) => (
                      <li key={duty} className="flex items-start gap-2 text-[11.5px] font-medium text-slate-700">
                        <CheckCircle2 size={12} className="text-emerald-600 shrink-0 mt-0.5" />
                        <span>{duty}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                {leader.linkedinUrl && (
                  <div className="pt-2.5 border-t border-rose-100">
                    <a
                      href={leader.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0A66C2] hover:underline"
                    >
                      <span>LinkedIn Profile</span>
                      <ArrowRight size={13} />
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 4: 6 PILLARS OF NIKAH QUBOOL */}
        <section className="space-y-6">
          <div className="space-y-2">
            <span className="text-xs font-black uppercase tracking-widest text-[#d91b5c]">Why Families Trust Us</span>
            <h2 className="text-2xl sm:text-3xl font-serif font-black text-slate-900">
              Six Pillars That Set Nikah Qubool Apart
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                icon: ShieldCheck,
                title: 'Multi-Layer Identity Verification',
                body: 'Every member verifies their mobile number via real-time OTP and can complete AI-assisted live selfie face verification plus Government ID verification (Masked Aadhaar [first 8 digits hidden], Passport, PAN, or Driving Licence) to earn a Verified Trust Badge.',
              },
              {
                icon: Lock,
                title: 'Granular Photo Privacy Controls',
                body: 'Brides and families enjoy complete authority over who sees their photographs. Keep your album public, visible to VIP members only, or locked behind Private Photo Access Requests where you explicitly Allow or Deny each viewer.',
              },
              {
                icon: HeartHandshake,
                title: 'Serious Nikah Intent Only',
                body: 'We strictly prohibit casual dating, timepass, or disrespectful conduct. Legal marriage age (18+ for Brides, 21+ for Grooms) is automatically enforced across registration and partner search filters.',
              },
              {
                icon: MessageCircle,
                title: 'Real-Time Encrypted Chat & Activity',
                body: 'Track incoming proposals, outgoing interests, mutual connections, profile visitors, contact views, and photo requests in one unified Activity Center with instant WebSocket messaging and live online presence.',
              },
              {
                icon: Users,
                title: 'Inclusive Across All Sects & Biradaris',
                body: 'Precision filters for Sect (Sunni, Shia, Hanafi, Barelvi, Deobandi, Ahl-e-Hadees), Biradari/Caste (Syed, Sheikh, Pathan, Ansari, Siddiqui, Qureshi, Khan, Malik, Mansoori, Saifi), Education, Profession, and Deen practice.',
              },
              {
                icon: Award,
                title: 'Transparent Membership & Full Control',
                body: 'Zero hidden auto-renewals, instant digital activation via PCI-DSS compliant Indian payment gateways, and one-tap Account Pause or Permanent Deletion controls whenever you find your match.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="p-6 rounded-3xl bg-slate-50/80 border border-slate-200/80 space-y-3 hover:border-rose-200 hover:bg-rose-50/20 transition-all">
                  <div className="w-11 h-11 rounded-2xl bg-rose-50 border border-rose-100 text-[#d91b5c] flex items-center justify-center">
                    <Icon size={21} />
                  </div>
                  <h3 className="font-serif font-bold text-base text-slate-900">{item.title}</h3>
                  <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">{item.body}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* SECTION 3: HOW NIKAH QUBOOL WORKS STEP BY STEP */}
        <section className="bg-[#FAF7F8] rounded-3xl p-6 sm:p-10 border border-rose-100 space-y-6">
          <div className="space-y-1.5">
            <span className="text-xs font-black uppercase tracking-widest text-[#d91b5c]">The Journey</span>
            <h2 className="text-2xl sm:text-3xl font-serif font-black text-slate-900">
              How Matchmaking Works on Nikah Qubool
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
            {[
              { step: '01', title: 'Register & Verify', desc: 'Sign up free with your mobile OTP, enter authentic family, education, religious, and career details, and verify your identity via live selfie or Govt ID.' },
              { step: '02', title: 'Set Privacy & Preferences', desc: 'Choose your exact Photo Privacy mode and configure partner preferences by age, height, city, sect, biradari, education, and occupation.' },
              { step: '03', title: 'Send or Accept Proposals', desc: 'Explore curated Top Matches, Online Now members, and City-specific results. Shortlist profiles, send proposals, or review incoming requests with full transparency.' },
              { step: '04', title: 'Connect & Involve Families', desc: 'Once mutually interested or upgraded to VIP, exchange respectful messages, unlock verified family contact numbers, and proceed towards a blessed Nikah.' },
            ].map((s) => (
              <div key={s.step} className="bg-white p-5 rounded-2xl border border-rose-100/80 space-y-2 shadow-2xs">
                <span className="text-2xl font-black text-[#d91b5c]/25 font-serif">{s.step}</span>
                <h3 className="font-bold text-sm text-slate-900">{s.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 4: BAREILLY HEADQUARTERS & PAN-INDIA REACH */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="text-xs font-black uppercase tracking-widest text-[#d91b5c]">Rooted in Bareilly, Serving All India</span>
            <h2 className="text-2xl sm:text-3xl font-serif font-black text-slate-900">
              From Rohilkhand &amp; Uttar Pradesh to Every Major Indian City
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Headquartered at <strong className="text-slate-900">SA-15, Deen Dayal Puram, Bareilly (UP 243001)</strong>, Nikah Qubool holds deep community roots across Bareilly, Pilibhit, Badaun, Shahjahanpur, Rampur, Moradabad, Aligarh, Lucknow, Kanpur, Agra, and Delhi NCR â€” while connecting thousands of verified Muslim brides and grooms across Mumbai, Hyderabad, Bengaluru, Pune, Bhopal, Patna, Jaipur, Ahmedabad, Surat, Kolkata, and NRI families abroad.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {[
                { label: 'Bareilly Matrimony', href: '/matrimony/bareilly-muslim-matrimony' },
                { label: 'Delhi NCR Rishte', href: '/matrimony/muslim-matrimony-in-delhi' },
                { label: 'Lucknow Rishte', href: '/matrimony/muslim-matrimony-in-lucknow' },
                { label: 'Mumbai Rishte', href: '/matrimony/muslim-matrimony-in-mumbai' },
                { label: 'Hyderabad Rishte', href: '/matrimony/muslim-matrimony-in-hyderabad' },
                { label: 'Browse All Cities', href: '/matrimony' },
              ].map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="px-3.5 py-1.5 rounded-full bg-rose-50 hover:bg-[#d91b5c] text-[#d91b5c] hover:text-white border border-rose-200 text-xs font-bold transition-all"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-slate-950 text-white rounded-3xl p-7 space-y-4 shadow-xl">
            <div className="flex items-center gap-2 text-amber-300 text-xs font-bold uppercase tracking-wider">
              <Headphones size={15} /> Registered Office, Help Desk &amp; Grievance Cell
            </div>
            <div className="space-y-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
              <p className="font-bold text-white text-base flex items-center gap-2">
                <Building2 size={16} className="text-[#E21E5B] shrink-0" />
                <span>Nikah Qubool Matrimony Private Limited</span>
              </p>
              <p className="text-amber-200/95 font-mono text-xs">CIN: U96091UP2026PTC255730 &bull; Inc. 8 Dec 2026</p>
              <p className="flex items-start gap-2">
                <MapPin size={14} className="text-rose-400 shrink-0 mt-1" />
                <span>SA-15, Deen Dayal Puram, Bareilly, Uttar Pradesh â€“ 243001, India</span>
              </p>
              <p className="pt-1 flex items-center gap-2 text-white font-semibold">
                <PhoneCall size={14} className="text-rose-400 shrink-0" />
                <span>Member Helpline &amp; WhatsApp: +91 86790 77002</span>
              </p>
              <p className="text-[11px] text-slate-400 pl-5">Support Hours: Monday â€“ Saturday, 10:00 AM â€“ 7:00 PM IST</p>
              <p className="flex items-center gap-2 text-rose-300 font-semibold">
                <Mail size={14} className="text-rose-400 shrink-0" />
                <span>support@nikahqubool.in / info@nikahqubool.in</span>
              </p>
              <div className="pt-2 mt-2 border-t border-white/10 text-[11px] text-slate-300 space-y-1">
                <p><strong className="text-white">Grievance Officer (IT Rules 2021):</strong> Mr. Yasar Mishkat</p>
                <p className="text-slate-400">All privacy, photo misuse, or billing queries are acknowledged within 24â€“48 business hours.</p>
              </div>
            </div>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                href="/register"
                className="px-5 py-2.5 rounded-full bg-[#E21E5B] hover:bg-[#c8184e] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-all"
              >
                <span>Register Free</span>
                <ArrowRight size={14} />
              </Link>
              <Link
                href="/contact-us"
                className="px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 transition-all"
              >
                Member Help Desk
              </Link>
              <a
                href="https://www.linkedin.com/company/nikahqubool"
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 rounded-full bg-[#0A66C2]/90 hover:bg-[#0A66C2] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-all"
              >
                <span>LinkedIn Company</span>
                <ArrowRight size={14} />
              </a>
            </div>
          </div>
        </section>

        {/* SECTION 7: COMMITMENT TO ANTI-DOWRY & ZERO FRAUD */}
        <section className="p-6 sm:p-8 rounded-3xl bg-emerald-50/70 border border-emerald-200 space-y-3">
          <h3 className="text-lg font-serif font-bold text-emerald-950 flex items-center gap-2">
            <CheckCircle2 size={20} className="text-emerald-600" /> Our Ethical Charter: Sunnah Simplicity &amp; Zero-Tolerance for Fraud
          </h3>
          <p className="text-xs sm:text-sm text-emerald-900/85 leading-relaxed">
            In alignment with Islamic teachings and Indian law (including the <em>Dowry Prohibition Act, 1961</em> and the <em>Information Technology Act, 2000</em>), Nikah Qubool promotes simple, blessed Nikah ceremonies free from dowry demands, deception, or harassment. Any profile found soliciting money, making unlawful dowry demands, misrepresenting marital status, or harassing members is permanently suspended by our moderation team.
          </p>
        </section>
      </div>
    </div>
  );
}
