"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShieldCheck, Lock, Heart, Sparkles, CheckCircle2, 
  ChevronRight, ChevronLeft, ArrowRight, HelpCircle, Star, Users,
  Phone, Smartphone, Check, UserCheck, Search, MessageCircle, 
  Award, Building2, MapPin, GraduationCap, Briefcase
} from 'lucide-react';
import BrowseProfilesSection from '@/components/home/BrowseProfilesSection';
import { ProfileStatusIcons } from '@/components/common/ProfileBadges';

export default function HomePage() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [profileType, setProfileType] = useState<'bride' | 'groom'>('bride');
  const [activeFaq, setActiveFaq] = useState<number | null>(0);

  // 🕌 High-Quality Halal Muslim Couple Banners
  const slides = [
    { img: "https://images.unsplash.com/photo-1583939003579-730e3918a45a?q=80&w=1600" },
    { img: "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?q=80&w=1600" },
    { img: "https://images.unsplash.com/photo-1519741497674-611481863552?q=80&w=1600" }
  ];

  // Auto-advance banner every 6 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const faqs = [
    {
      q: "How does Nikah Qubool ensure genuine, verified profiles?",
      a: "Every member verifies their mobile number through an authentic 6-digit OTP during registration. Furthermore, our dedicated moderation team manually screens each profile, photos, and family details before granting full access."
    },
    {
      q: "Is my photo and contact information private?",
      a: "Yes, 100%. We take Islamic modesty and privacy very seriously. You have complete control to set photo visibility to 'Visible to all', 'Visible on request only', or 'Blurred preview'. Your phone number is never shared without your mutual consent."
    },
    {
      q: "Can parents or guardians register on behalf of their children?",
      a: "Absolutely. A significant percentage of profiles on Nikah Qubool are managed by parents, elder siblings, or guardians looking for honorable proposals for their son, daughter, brother, or sister."
    },
    {
      q: "How can I start interacting with a compatible proposal?",
      a: "Simply create your profile in 1 minute. Once registered, you can browse compatible matches, send interest requests, and initiate dignified conversations through our secure real-time chat."
    },
    {
      q: "Who is the Founder, CEO & Owner of Nikah Qubool Matrimony Private Limited?",
      a: "Nikah Qubool™ (Nikah Qubool Matrimony Private Limited, CIN: U96091UP2026PTC255730) was founded by Yasar Mishkat (Founder & CEO, MCA) alongside Co-Founders & Directors Amaan Hussain (MBA) and Amaan Ali (B.Com), headquartered at SA-15, Deen Dayal Puram, Bareilly, Uttar Pradesh – 243001."
    },
    {
      q: "Nikah Qubool ke founder, CEO aur malik (owner) kaun hain? (निक़ाह क़बूल के संस्थापक कौन हैं?)",
      a: "Nikah Qubool™ (Nikah Qubool Matrimony Private Limited) ke Founder aur CEO Yasar Mishkat (MCA) hain, aur unke saath Co-Founders & Directors Amaan Hussain (MBA) aur Amaan Ali (B.Com) hain. Company ka registered office SA-15, Deen Dayal Puram, Bareilly (UP 243001) mein sthit hai."
    }
  ];

  const homeFaqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };

  return (
    <div className="min-h-screen bg-white text-slate-800 font-sans selection:bg-[#d91b5c] selection:text-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(homeFaqJsonLd) }} />
      
      {/* ================================================================
          1. LUXURY MUSLIM MATRIMONY HERO BANNER (ORIGINAL DESIGN)
          ================================================================ */}
      <section className="relative w-full bg-[#15191e] overflow-hidden">
        
        {/* DESKTOP BANNER CONTAINER (HIDDEN ON MOBILE) */}
        <div className="hidden md:block relative w-full h-[560px] lg:h-[620px] xl:h-[660px] overflow-hidden">
          <div 
            className="absolute inset-0 bg-cover"
            style={{ 
              backgroundImage: "url('/desktop-hero-banner.jpg')",
              backgroundPosition: 'right 15%'
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#12161b] via-[#12161b]/70 via-40% to-transparent pointer-events-none" />

          {/* Left-Aligned Headline, Tagline & Action Badges (Natural Wide Headline in 2 Lines) */}
          <div className="relative z-10 h-full w-full max-w-2xl lg:max-w-3xl px-6 sm:px-10 lg:px-[6%] xl:px-[8%] flex flex-col justify-center items-start text-left text-white space-y-5 pb-12">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-400/10 backdrop-blur-md border border-amber-400/25 text-xs font-bold text-amber-300 uppercase tracking-wider shadow-sm">
              <Sparkles size={13} className="text-amber-300 shrink-0" />
              <span>Dedicated to Pure Sunnah Matchmaking</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[42px] xl:text-5xl font-serif font-black tracking-tight leading-[1.2] text-white drop-shadow-md">
              Find Your Pious Life Partner<br />With Trust &amp; Dignity
            </h1>

            <p className="text-sm lg:text-base text-slate-200 font-medium leading-relaxed drop-shadow max-w-xl">
              India&apos;s verified matrimonial platform for practicing Muslim families. OTP & ID verified identities with strict photo privacy and direct family interaction.
            </p>

            {/* CTA + App Store Download Badges */}
            <div className="pt-2 flex flex-wrap items-center gap-3.5">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#d91b5c] to-rose-600 hover:from-[#c2144f] hover:to-rose-700 text-white font-bold text-sm shadow-lg active:scale-95 transition-all cursor-pointer"
              >
                <span>Register Free</span>
                <ArrowRight size={15} />
              </Link>

              {/* Google Play */}
              <a
                href="https://play.google.com/store/apps/details?id=in.nikahqubool.app"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-black/80 hover:bg-black border border-white/25 text-white backdrop-blur-md transition-all active:scale-95 cursor-pointer shadow-lg group"
                title="Download on Google Play"
              >
                <svg className="w-4 h-4 text-amber-400 fill-current shrink-0" viewBox="0 0 24 24">
                  <path d="M3.609 1.814L13.792 12 3.61 22.186a2.21 2.21 0 0 1-.61-.954V2.768c.14-.37.36-.697.61-.954zm11.306 11.309l2.428-2.428-2.428-2.428L12.59 10.59l2.325 2.533zM4.717.703l11.492 6.55-2.025 2.025L4.717.703zm11.492 16.044L4.717 23.297l9.467-8.575 2.025 2.025z"/>
                </svg>
                <div className="text-left leading-tight">
                  <span className="block text-[7px] uppercase tracking-wider text-slate-300 font-medium">Get it on</span>
                  <span className="block text-xs font-bold text-white">Google Play</span>
                </div>
              </a>

              {/* Apple App Store */}
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-black/80 hover:bg-black border border-white/25 text-white backdrop-blur-md transition-all active:scale-95 cursor-pointer shadow-lg group"
                title="Download on Apple App Store"
              >
                <svg className="w-4 h-4 text-white fill-current shrink-0" viewBox="0 0 24 24">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.64-.78 1.08-1.86.96-2.95-1 .04-2.16.67-2.83 1.45-.59.68-1.11 1.77-.97 2.83 1.11.09 2.2-.55 2.84-1.33z"/>
                </svg>
                <div className="text-left leading-tight">
                  <span className="block text-[7px] uppercase tracking-wider text-slate-300 font-medium">Download on</span>
                  <span className="block text-xs font-bold text-white">App Store</span>
                </div>
              </Link>
            </div>
          </div>
        </div>

        {/* MOBILE BANNER CONTAINER (CLEAN ARTWORK WITHOUT TEXT OVER FACES - EXTENDED PROPORTIONAL HEIGHT) */}
        <div className="block md:hidden relative w-full h-[450px] sm:h-[500px] overflow-hidden">
          <div 
            className="absolute inset-0 bg-cover"
            style={{ 
              backgroundImage: "url('/mobile-hero-banner.jpg')",
              backgroundPosition: 'center top'
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#15191e] via-transparent to-black/20 pointer-events-none" />
        </div>

      </section>

      {/* ================================================================
          2. FLOATING OVERLAPPING "OUR MATRIMONIAL PILLARS" CARD
          ================================================================ */}
      <section className="relative z-20 px-3 sm:px-6 lg:px-[6%] -mt-6 sm:-mt-8 md:-mt-10">
        <div className="max-w-4xl mx-auto bg-white rounded-3xl shadow-2xl border border-rose-100/80 p-5 sm:p-7 md:p-8 text-center space-y-5">
          
          <div className="space-y-1">
            <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-[#d91b5c]">
              The Nikah Qubool Promise
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              Three sacred pillars that make our matchmaking safe, respectful, and blessed
            </p>
          </div>

          {/* 3 DISTINCTIVE PILLARS (NOT NIKAHFOREVER COPIED COUNTERS) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-6 pt-1">
            
            {/* Pillar 1 */}
            <div className="flex sm:flex-col items-center gap-3 sm:gap-2.5 p-3.5 sm:p-4 rounded-2xl bg-rose-50/50 sm:bg-transparent border border-rose-100 sm:border-0 text-left sm:text-center">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-100 to-rose-50 text-[#d91b5c] flex items-center justify-center shadow-xs border border-rose-200/60 shrink-0">
                <Heart size={22} className="stroke-[2.2] fill-[#d91b5c]/20" />
              </div>
              <div>
                <p className="text-sm sm:text-base font-black text-slate-900 tracking-tight">100% Sunnah Aligned</p>
                <p className="text-[11px] font-medium text-slate-500 leading-tight pt-0.5">Parent &amp; Wali guided dignified rishtey</p>
              </div>
            </div>

            {/* Pillar 2 */}
            <div className="flex sm:flex-col items-center gap-3 sm:gap-2.5 p-3.5 sm:p-4 rounded-2xl bg-rose-50/50 sm:bg-transparent border border-rose-100 sm:border-0 text-left sm:text-center">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-100 to-rose-50 text-[#d91b5c] flex items-center justify-center shadow-xs border border-rose-200/60 shrink-0">
                <Lock size={22} className="stroke-[2.2]" />
              </div>
              <div>
                <p className="text-sm sm:text-base font-black text-slate-900 tracking-tight">Strict Photo Privacy</p>
                <p className="text-[11px] font-medium text-slate-500 leading-tight pt-0.5">Visible only to profiles you approve</p>
              </div>
            </div>

            {/* Pillar 3 */}
            <div className="flex sm:flex-col items-center gap-3 sm:gap-2.5 p-3.5 sm:p-4 rounded-2xl bg-rose-50/50 sm:bg-transparent border border-rose-100 sm:border-0 text-left sm:text-center">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-100 to-rose-50 text-[#d91b5c] flex items-center justify-center shadow-xs border border-rose-200/60 shrink-0">
                <ShieldCheck size={22} className="stroke-[2.2]" />
              </div>
              <div>
                <p className="text-sm sm:text-base font-black text-slate-900 tracking-tight">Manual Verification</p>
                <p className="text-[11px] font-medium text-slate-500 leading-tight pt-0.5">Zero fake accounts, verified contacts</p>
              </div>
            </div>

          </div>

          {/* Mobile Quick Action Strip */}
          <div className="block sm:hidden pt-2 border-t border-rose-100">
            <Link
              href="/login"
              className="flex items-center justify-between p-3 rounded-2xl bg-gradient-to-r from-[#d91b5c] to-rose-600 text-white shadow-md active:scale-95 transition-all cursor-pointer"
            >
              <div className="text-left">
                <span className="block text-[10px] font-medium text-rose-100">Begin your blessed journey</span>
                <span className="block text-xs font-black">Register Free on Nikah Qubool</span>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-white text-[#d91b5c] text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-xs">
                <span>Start</span>
                <ArrowRight size={12} />
              </div>
            </Link>
          </div>

        </div>
      </section>

      {/* ================================================================
          3. FEATURED PROPOSALS PREVIEW (CLEAN CARDS)
          ================================================================ */}
      <section className="px-3 sm:px-6 lg:px-[6%] py-12 sm:py-16 bg-[#faf7f5] border-y border-rose-100/60">
        <div className="max-w-6xl mx-auto space-y-8">
          
          <div className="text-center max-w-xl mx-auto space-y-2">
            <span className="text-[11px] font-black uppercase tracking-widest text-[#d91b5c] bg-white px-3.5 py-1 rounded-full border border-rose-200 shadow-xs inline-block">
              Verified Profiles
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif font-black text-slate-900 tracking-tight">
              Explore Suitable Proposals
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">
              Browse genuine, verified candidates seeking pure Sunnah matrimony.
            </p>

            {/* Groom / Bride Toggle */}
            <div className="pt-2 flex justify-center">
              <div className="inline-flex p-1 bg-white rounded-full border border-rose-200 shadow-xs">
                <button
                  type="button"
                  onClick={() => setProfileType('bride')}
                  className={"px-5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer " + (profileType === 'bride' ? "bg-[#d91b5c] text-white shadow-xs" : "text-slate-600 hover:text-slate-900")}
                >
                  Muslim Brides
                </button>
                <button
                  type="button"
                  onClick={() => setProfileType('groom')}
                  className={"px-5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer " + (profileType === 'groom' ? "bg-[#d91b5c] text-white shadow-xs" : "text-slate-600 hover:text-slate-900")}
                >
                  Muslim Grooms
                </button>
              </div>
            </div>
          </div>

          {/* Privacy-Protected Category Showcase (Zero Fake / Stock Member Profiles) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {(profileType === 'bride'
              ? [
                  { id: 1, title: 'Medical & Healthcare Brides', city: 'Bareilly, Lucknow & UP', sect: 'Sunni, Barelvi, Deobandi, Shia', education: 'MBBS, BDS, B.Pharm, BHMS', role: 'Doctors & Healthcare' },
                  { id: 2, title: 'Engineering & IT Brides', city: 'Delhi NCR, Noida & Bengaluru', sect: 'Syed, Sheikh, Pathan, Ansari', education: 'B.Tech, MCA, M.Sc IT', role: 'Software & Tech Professionals' },
                  { id: 3, title: 'Education & Deen Brides', city: 'Bareilly, Aligarh & Moradabad', sect: 'Practicing & Family-Oriented', education: 'M.A, B.Ed, Alima, Hafiza', role: 'Teachers, Lecturers & Homemakers' },
                  { id: 4, title: 'Finance & Management Brides', city: 'Mumbai, Hyderabad & Pune', sect: 'All Sects & Open to All', education: 'MBA, CA, B.Com, LLB', role: 'Corporate & Finance Specialists' },
                ]
              : [
                  { id: 5, title: 'Medical & Doctor Grooms', city: 'Bareilly, Delhi NCR & Lucknow', sect: 'Sunni, Barelvi, Deobandi, Shia', education: 'MBBS, MD, MS, BDS', role: 'Physicians & Surgeons' },
                  { id: 6, title: 'Software & Tech Grooms', city: 'Noida, Bengaluru, Hyderabad & Pune', sect: 'Syed, Sheikh, Pathan, Siddiqui', education: 'B.Tech, M.Tech, MCA', role: 'IT & Product Engineers' },
                  { id: 7, title: 'Business & Family Grooms', city: 'Bareilly, Rampur, Moradabad & Agra', sect: 'Established Muslim Families', education: 'MBA, BBA, Graduate', role: 'Entrepreneurs & Industrialists' },
                  { id: 8, title: 'Govt, CA & NRI Grooms', city: 'Pan-India, UAE, Saudi & UK', sect: 'All Sects & Open to All', education: 'CA, UPSC/PCS, LLB, Masters', role: 'Officers, Advocates & NRIs' },
                ]
            ).map((cat) => (
              <div
                key={cat.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md hover:border-rose-300 transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-40 w-full bg-gradient-to-br from-[#1A0D18] via-[#3A0C24] to-[#6E1036] flex flex-col items-center justify-center p-4 text-center text-white">
                    <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center mb-2.5 backdrop-blur-sm">
                      <Lock size={22} className="text-amber-300" />
                    </div>
                    <p className="text-sm font-bold leading-snug">{cat.title}</p>
                    <span className="text-[10px] font-semibold text-rose-200 mt-1">
                      Photos Protected • Login to View Real Matches
                    </span>
                  </div>

                  <div className="p-3.5 space-y-1.5 text-xs text-slate-600 text-left">
                    <p className="flex items-center gap-1.5 truncate">
                      <MapPin size={13} className="text-[#d91b5c] shrink-0" />
                      <span>{cat.city}</span>
                    </p>
                    <p className="flex items-center gap-1.5 truncate">
                      <Building2 size={13} className="text-[#d91b5c] shrink-0" />
                      <span>{cat.sect}</span>
                    </p>
                    <p className="flex items-center gap-1.5 truncate">
                      <GraduationCap size={13} className="text-[#d91b5c] shrink-0" />
                      <span>{cat.education}</span>
                    </p>
                    <p className="flex items-center gap-1.5 truncate font-semibold text-slate-800">
                      <Briefcase size={13} className="text-[#d91b5c] shrink-0" />
                      <span>{cat.role}</span>
                    </p>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 border-t border-slate-100">
                  <Link
                    href="/login"
                    className="w-full py-2 rounded-xl bg-[#d91b5c] hover:bg-[#c21450] text-white text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1 shadow-xs cursor-pointer"
                  >
                    <span>View Live Matches</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center pt-2">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-white border border-rose-200 text-[#d91b5c] hover:bg-rose-50 text-xs font-bold tracking-wider shadow-xs transition-all cursor-pointer"
            >
              <Search size={14} />
              <span>Register Free to Browse Live Verified Profiles</span>
            </Link>
          </div>

        </div>
      </section>

      {/* ================================================================
          4. WHY CHOOSE NIKAH QUBOOL (CLEAN VALUE CARDS)
          ================================================================ */}
      <section className="px-3 sm:px-6 lg:px-[6%] py-12 sm:py-18 bg-white">
        <div className="max-w-6xl mx-auto space-y-10">
          
          <div className="text-center max-w-xl mx-auto space-y-2">
            <span className="text-[11px] font-black uppercase tracking-widest text-[#d91b5c] bg-rose-50 px-3.5 py-1 rounded-full border border-rose-200 shadow-xs inline-block">
              Why Nikah Qubool
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif font-black text-slate-900 tracking-tight">
              Designed For Honor, Privacy & Faith
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">
              We prioritize Sunnah values and user security above everything else.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            <div className="p-6 sm:p-7 rounded-2xl bg-white border border-slate-200 shadow-xs hover:border-rose-200 hover:shadow-md transition-all space-y-3 text-left">
              <div className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-[#d91b5c]">
                <ShieldCheck size={24} />
              </div>
              <h3 className="text-lg font-serif font-bold text-slate-900">
                100% Manual Screening
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                Every profile is thoroughly reviewed to eliminate non-serious users. We verify identities via phone OTP and documentation.
              </p>
            </div>

            <div className="p-6 sm:p-7 rounded-2xl bg-white border border-slate-200 shadow-xs hover:border-rose-200 hover:shadow-md transition-all space-y-3 text-left">
              <div className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-[#d91b5c]">
                <Lock size={24} />
              </div>
              <h3 className="text-lg font-serif font-bold text-slate-900">
                Photo & Contact Privacy
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                Control exactly who views your photos and personal contacts. Only members you mutually accept can see your full details.
              </p>
            </div>

            <div className="p-6 sm:p-7 rounded-2xl bg-white border border-slate-200 shadow-xs hover:border-rose-200 hover:shadow-md transition-all space-y-3 text-left">
              <div className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-[#d91b5c]">
                <Heart size={24} />
              </div>
              <h3 className="text-lg font-serif font-bold text-slate-900">
                Pure Halal Matchmaking
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                No casual dating or meaningless swiping. Nikah Qubool is built exclusively for serious Muslim singles and respectable families.
              </p>
            </div>

          </div>

        </div>
      </section>

      {/* ================================================================
          5. HOW IT WORKS (3 SIMPLE STEPS)
          ================================================================ */}
      <section className="px-3 sm:px-6 lg:px-[6%] py-12 sm:py-16 bg-[#faf7f5] border-y border-rose-100/60">
        <div className="max-w-6xl mx-auto space-y-10">
          
          <div className="text-center max-w-xl mx-auto space-y-2">
            <span className="text-[11px] font-black uppercase tracking-widest text-[#d91b5c] bg-white px-3.5 py-1 rounded-full border border-rose-200 shadow-xs inline-block">
              Easy Journey
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif font-black text-slate-900 tracking-tight">
              How Nikah Qubool Works
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">
              Find your ideal life partner in three simple, respectful steps.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            <div className="bg-white p-6 sm:p-7 rounded-2xl border border-slate-200 shadow-xs text-left space-y-3 relative overflow-hidden">
              <span className="text-3xl font-serif font-black text-rose-200 absolute top-4 right-4">
                01
              </span>
              <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center text-[#d91b5c] font-black text-sm">
                1
              </div>
              <h3 className="text-base font-serif font-bold text-slate-900">
                Create Free Profile
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Enter your mobile number, verify via OTP, and fill basic family and lifestyle details in under 2 minutes.
              </p>
            </div>

            <div className="bg-white p-6 sm:p-7 rounded-2xl border border-slate-200 shadow-xs text-left space-y-3 relative overflow-hidden">
              <span className="text-3xl font-serif font-black text-rose-200 absolute top-4 right-4">
                02
              </span>
              <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center text-[#d91b5c] font-black text-sm">
                2
              </div>
              <h3 className="text-base font-serif font-bold text-slate-900">
                Set Preferences & Search
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Filter proposals by age, location, education, sect (Hanafi, Shafi, Syed, etc.), and professional background.
              </p>
            </div>

            <div className="bg-white p-6 sm:p-7 rounded-2xl border border-slate-200 shadow-xs text-left space-y-3 relative overflow-hidden">
              <span className="text-3xl font-serif font-black text-rose-200 absolute top-4 right-4">
                03
              </span>
              <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center text-[#d91b5c] font-black text-sm">
                3
              </div>
              <h3 className="text-base font-serif font-bold text-slate-900">
                Connect & Involve Family
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Express interest, chat securely, and share contact details when both families are ready to take discussions forward.
              </p>
            </div>

          </div>

          <div className="text-center pt-2">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-8 py-3 rounded-full bg-[#d91b5c] hover:bg-[#c21450] text-white text-xs sm:text-sm font-bold uppercase tracking-wider transition-all shadow-md active:scale-95 cursor-pointer"
            >
              <span>Begin Your Search Today</span>
              <ArrowRight size={14} />
            </Link>
          </div>

        </div>
      </section>

      {/* ================================================================
          6. OUR PROMISE TO MUSLIM FAMILIES (HONEST, ZERO FAKE TESTIMONIALS)
          ================================================================ */}
      <section className="px-3 sm:px-6 lg:px-[6%] py-12 sm:py-18 bg-white">
        <div className="max-w-6xl mx-auto space-y-10">
          
          <div className="text-center max-w-xl mx-auto space-y-2">
            <span className="text-[11px] font-black uppercase tracking-widest text-[#d91b5c] bg-rose-50 px-3.5 py-1 rounded-full border border-rose-200 shadow-xs inline-block">
              Our Family Charter
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif font-black text-slate-900 tracking-tight">
              Built for Dignity, Privacy &amp; Sunnah Simplicity
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">
              Honest commitments every bride, groom, and parent can rely on from day one.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                badge: 'Modesty & Privacy',
                title: 'Zero Public Photo Leaks',
                text: 'Member photographs and contact numbers are never exposed publicly on Google. Keep your album locked behind explicit Allow / Deny Photo Access Requests at all times.',
                footer: 'Full Member Control',
              },
              {
                badge: 'Ethical Charter',
                title: 'Strictly Anti-Dowry & Serious Nikah Only',
                text: 'We strictly prohibit casual dating, fake brokers, and unlawful dowry demands (Dowry Prohibition Act, 1961). Legal marriage age (18+ Female / 21+ Male) is enforced across registration and search.',
                footer: 'Lawful & Respectful',
              },
              {
                badge: 'Dedicated Advisory',
                title: 'Bareilly HQ & Pan-India Support Desk',
                text: 'Headquartered at SA-15, Deen Dayal Puram, Bareilly, Uttar Pradesh – 243001 (+91 86790 77002 | support@nikahqubool.in / info@nikahqubool.in) with instant Block & Report moderation and transparent one-time VIP plans.',
                footer: 'Real Human Support',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="bg-slate-50/70 p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4 text-left flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <span className="inline-block px-3 py-1 rounded-full bg-rose-50 text-[#d91b5c] border border-rose-100 text-[10px] font-black uppercase tracking-wider">
                    {item.badge}
                  </span>
                  <h3 className="text-base font-serif font-bold text-slate-900">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {item.text}
                  </p>
                </div>
                <p className="text-[10px] font-bold text-[#d91b5c] uppercase tracking-wider pt-2 border-t border-slate-200/80">
                  {item.footer}
                </p>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* ================================================================
          7. FREQUENTLY ASKED QUESTIONS (ACCORDION)
          ================================================================ */}
      <section className="px-3 sm:px-6 lg:px-[6%] py-12 sm:py-16 bg-[#faf7f5] border-t border-rose-100/60">
        <div className="max-w-3xl mx-auto space-y-8">
          
          <div className="text-center space-y-2">
            <span className="text-[11px] font-black uppercase tracking-widest text-[#d91b5c] bg-white px-3.5 py-1 rounded-full border border-rose-200 shadow-xs inline-block">
              Got Questions?
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif font-black text-slate-900 tracking-tight">
              Frequently Asked Questions
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">
              Everything you need to know about our halal matrimonial platform.
            </p>
          </div>

          <div className="space-y-3">
            {faqs.map((f, idx) => (
              <div
                key={idx}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs"
              >
                <button
                  type="button"
                  onClick={() => setActiveFaq(activeFaq === idx ? null : idx)}
                  className="w-full p-4 sm:p-5 text-left flex items-center justify-between text-xs sm:text-sm font-bold text-slate-900 hover:text-[#d91b5c] transition-colors cursor-pointer"
                >
                  <span>{f.q}</span>
                  <ChevronRight
                    size={16}
                    className={"text-slate-400 transition-transform duration-200 shrink-0 ml-2 " + (activeFaq === idx ? "rotate-90 text-[#d91b5c]" : "")}
                  />
                </button>
                {activeFaq === idx && (
                  <div className="px-4 pb-4 sm:px-5 sm:pb-5 pt-0 text-xs text-slate-600 leading-relaxed border-t border-slate-50">
                    {f.a}
                  </div>
                )}
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* ================================================================
          7B. EXPLORE VERIFIED MUSLIM RISHTE BY CITY (BAREILLY & PAN-INDIA SEO HUB)
          ================================================================ */}
      <section className="px-3 sm:px-6 lg:px-[6%] py-12 sm:py-16 bg-white border-t border-slate-100">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="text-center space-y-2">
            <span className="text-[11px] font-black uppercase tracking-widest text-[#d91b5c] bg-rose-50 px-3.5 py-1 rounded-full border border-rose-200 inline-block">
              Bareilly &amp; Pan-India Network
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif font-black text-slate-900 tracking-tight">
              Browse Muslim Matrimony by City &amp; Community
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 max-w-2xl mx-auto">
              Headquartered in Bareilly, Uttar Pradesh and connecting verified Sunni, Barelvi, Deobandi, Shia, Syed, Pathan &amp; Ansari families across every major city in India.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
            {[
              { label: 'Bareilly Matrimony', href: '/matrimony/bareilly-muslim-matrimony', highlight: true },
              { label: 'Bareilly Brides', href: '/matrimony/muslim-brides-in-bareilly', highlight: true },
              { label: 'Bareilly Grooms', href: '/matrimony/muslim-grooms-in-bareilly', highlight: true },
              { label: 'Bareilly Bureau', href: '/matrimony/nikah-bureau-in-bareilly', highlight: true },
              { label: 'Delhi NCR', href: '/matrimony/muslim-matrimony-in-delhi' },
              { label: 'Lucknow', href: '/matrimony/muslim-matrimony-in-lucknow' },
              { label: 'Mumbai', href: '/matrimony/muslim-matrimony-in-mumbai' },
              { label: 'Hyderabad', href: '/matrimony/muslim-matrimony-in-hyderabad' },
              { label: 'Bengaluru', href: '/matrimony/muslim-matrimony-in-bengaluru' },
              { label: 'Pune', href: '/matrimony/muslim-matrimony-in-pune' },
              { label: 'Kolkata', href: '/matrimony/muslim-matrimony-in-kolkata' },
              { label: 'Chennai', href: '/matrimony/muslim-matrimony-in-chennai' },
              { label: 'Ahmedabad', href: '/matrimony/muslim-matrimony-in-ahmedabad' },
              { label: 'Surat', href: '/matrimony/muslim-matrimony-in-surat' },
              { label: 'Jaipur', href: '/matrimony/muslim-matrimony-in-jaipur' },
              { label: 'Bhopal', href: '/matrimony/muslim-matrimony-in-bhopal' },
              { label: 'Patna', href: '/matrimony/muslim-matrimony-in-patna' },
              { label: 'Aligarh', href: '/matrimony/muslim-matrimony-in-aligarh' },
              { label: 'Moradabad', href: '/matrimony/muslim-matrimony-in-moradabad' },
              { label: 'Rampur', href: '/matrimony/muslim-matrimony-in-rampur' },
              { label: 'Kanpur', href: '/matrimony/muslim-matrimony-in-kanpur' },
              { label: 'Agra', href: '/matrimony/muslim-matrimony-in-agra' },
              { label: 'Srinagar', href: '/matrimony/muslim-matrimony-in-srinagar' },
              { label: 'Kochi', href: '/matrimony/muslim-matrimony-in-kochi' },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3.5 py-2.5 rounded-2xl text-xs font-bold text-center transition-all border ${
                  item.highlight
                    ? 'bg-rose-50 text-[#d91b5c] border-rose-200 hover:bg-[#d91b5c] hover:text-white'
                    : 'bg-slate-50 text-slate-700 border-slate-200/80 hover:border-rose-200 hover:text-[#d91b5c] hover:bg-rose-50/50'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="text-center">
            <Link
              href="/matrimony"
              className="inline-flex items-center gap-1.5 text-xs font-black text-[#d91b5c] hover:underline"
            >
              <span>View All 110+ Indian Cities, Shaadi, Marriage Bureau &amp; Sects</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* ================================================================
          8. CALL TO ACTION BANNER (CLEAN & WARM)
          ================================================================ */}
      <section className="px-3 sm:px-6 lg:px-[6%] py-12 sm:py-16 bg-white">
        <div className="max-w-4xl mx-auto rounded-3xl bg-gradient-to-r from-[#d91b5c] via-[#ce1755] to-[#b8124b] text-white p-8 sm:p-12 text-center space-y-4 shadow-xl">
          <span className="inline-block p-2 rounded-full bg-white/15 text-amber-300">
            <Heart size={24} />
          </span>
          <h2 className="text-2xl sm:text-4xl font-serif font-black tracking-tight">
            Your Soulmate is Waiting.
          </h2>
          <p className="text-xs sm:text-sm text-rose-100 max-w-lg mx-auto font-medium">
            Take the first step towards completing half your deen today. Free registration takes less than 2 minutes!
          </p>
          <div className="pt-2">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-8 py-3 rounded-full bg-white text-[#d91b5c] hover:bg-rose-50 text-xs sm:text-sm font-bold uppercase tracking-wider transition-all shadow-md active:scale-95 cursor-pointer"
            >
              <span>Register Free Now</span>
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
