import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import {
  ShieldCheck, HeartHandshake, Lock, Sparkles, CheckCircle2,
  Users, MapPin, Award, MessageCircle, Camera, Eye, PhoneCall, ArrowRight
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'About Us – Trusted Halal Muslim Matrimony Platform in India & Bareilly',
  description:
    'Learn about Nikah Qubool Matrimony ( Bareilly, UP). Discover our Sunnah-guided Halal matchmaking mission, multi-layer selfie & ID verification, private photo controls, and pan-India Muslim marriage services.',
  keywords: [
    'About Nikah Qubool',
    'Nikah Qubool Bareilly',
    'Halal Muslim Matrimony India',
    'Verified Muslim Marriage Bureau Bareilly',
    'Trusted Islamic Matchmaking Platform',
    'Sunni Shia Syed Matrimony India',
  ],
  alternates: { canonical: 'https://nikahqubool.in/about-us' },
  openGraph: {
    title: 'About Nikah Qubool | India’s Trusted Halal Muslim Matrimony Platform',
    description:
      'Headquartered in Bareilly, UP and serving respected Muslim families across India & worldwide with OTP & ID verified profiles, photo privacy controls, and dignified matchmaking.',
    url: 'https://nikahqubool.in/about-us',
    siteName: 'Nikah Qubool Matrimony',
    images: [{ url: '/nikah-qubool-logo.png', width: 1200, height: 630, alt: 'About Nikah Qubool Matrimony' }],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About Nikah Qubool Matrimony',
    description: 'Discover how Nikah Qubool brings honor, privacy, and multi-layer verification to Muslim matchmaking across India.',
    images: ['/nikah-qubool-logo.png'],
  },
};

export default function AboutUsPage() {
  const aboutJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: 'About Nikah Qubool Matrimony',
    url: 'https://nikahqubool.in/about-us',
    description:
      'Nikah Qubool is an Indian Halal Muslim matrimony platform operated by Nikah Qubool Matrimony Private Limited, headquartered in Bareilly, Uttar Pradesh, serving families across India.',
    mainEntity: {
      '@type': 'Organization',
      name: 'Nikah Qubool™',
      legalName: 'Nikah Qubool Matrimony Private Limited',
            url: 'https://nikahqubool.in',
      logo: 'https://nikahqubool.in/nikah-qubool-logo.png',
      telephone: '+91-84452-20256',
      email: 'support@nikahqubool.in',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Civil Lines / Stadium Road',
        addressLocality: 'Bareilly',
        addressRegion: 'Uttar Pradesh',
        postalCode: '243001',
        addressCountry: 'IN',
      },
    },
  };

  return (
    <div className="min-h-screen bg-white font-sans text-slate-800 selection:bg-[#d91b5c] selection:text-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutJsonLd) }} />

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
        {/* SECTION 1: OUR STORY */}
        <section className="space-y-5">
          <div className="space-y-2">
            <span className="text-xs font-black uppercase tracking-widest text-[#d91b5c]">Who We Are</span>
            <h2 className="text-2xl sm:text-3xl font-serif font-black text-slate-900">
              Built with Islamic Etiquette, Powered by Modern Technology
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-slate-600 leading-relaxed">
            <p>
              Searching for a righteous life partner is one of the most sacred responsibilities for any Muslim individual and their family. Yet for years, Indian Muslim families had to choose between slow traditional word-of-mouth brokers with limited reach or generic matrimony websites crowded with unverified profiles, spam messages, and weak photo privacy.
            </p>
            <p>
              Operated by <strong className="text-slate-900">Nikah Qubool Matrimony Private Limited</strong> from our corporate headquarters in <strong className="text-slate-900">Bareilly, Uttar Pradesh</strong>, <strong className="text-slate-900">Nikah Qubool</strong> bridges tradition and technology. Whether you are a parent searching for a suitable match for your son or daughter, or a working professional seeking a practicing partner, every feature on our platform is crafted to protect modesty (<em>Haya</em>), verify authenticity, and foster meaningful family-backed conversations.
            </p>
          </div>
        </section>

        {/* SECTION 2: 6 PILLARS OF NIKAH QUBOOL */}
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
              Headquartered at <strong className="text-slate-900">Civil Lines / Stadium Road, Bareilly (UP 243001)</strong>, Nikah Qubool holds deep community roots across Bareilly, Pilibhit, Badaun, Shahjahanpur, Rampur, Moradabad, Aligarh, Lucknow, Kanpur, Agra, and Delhi NCR — while connecting thousands of verified Muslim brides and grooms across Mumbai, Hyderabad, Bengaluru, Pune, Bhopal, Patna, Jaipur, Ahmedabad, Surat, Kolkata, and NRI families abroad.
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
              <MapPin size={15} /> Corporate Office &amp; Grievance Desk
            </div>
            <div className="space-y-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
              <p className="font-bold text-white text-base">Nikah Qubool™</p>
              <p>Nikah Qubool Matrimony Private Limited</p>
              <p>Civil Lines / Stadium Road, Bareilly, Uttar Pradesh – 243001, India</p>
              <p className="pt-2 flex items-center gap-2 text-white font-semibold">
                <PhoneCall size={14} className="text-rose-400" /> +91 84452 20256 (Mon–Sat, 10 AM – 7 PM IST)
              </p>
              <p className="text-rose-300 font-semibold">Email: support@nikahqubool.in</p>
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
                Contact Us
              </Link>
            </div>
          </div>
        </section>

        {/* SECTION 5: COMMITMENT TO ANTI-DOWRY & ZERO FRAUD */}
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
