"use client";

import React from 'react';
import Link from 'next/link';
import {
  ShieldCheck, MapPin, Lock, Sparkles, CheckCircle2,
  ArrowRight, Users, HeartHandshake, MessageCircle, Search, ChevronRight
} from 'lucide-react';
import { useAuthModal } from '@/context/AuthModalContext';
import type { ParsedSeoPage } from '@/lib/seoCities';

export default function MatrimonySlugClient({ data }: { data: ParsedSeoPage }) {
  const { openRegisterModal, openLoginModal } = useAuthModal();
  const cityLabel = data.city?.name || 'India';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 selection:bg-[#d91b5c] selection:text-white font-sans">
      {/* HERO BANNER */}
      <section className="relative bg-gradient-to-br from-[#140B14] via-[#2F0A1D] to-[#6B0E32] text-white py-14 sm:py-20 px-4 sm:px-6 lg:px-[6%] overflow-hidden border-b border-rose-950">
        <div className="absolute top-0 right-0 w-96 h-96 bg-rose-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="max-w-4xl mx-auto text-center space-y-4 relative z-10">
          {/* BREADCRUMB */}
          <nav aria-label="Breadcrumb" className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-rose-200/80">
            <Link href="/" className="hover:text-white transition-colors">Home</Link>
            <ChevronRight size={12} />
            <Link href="/matrimony" className="hover:text-white transition-colors">Muslim Matrimony</Link>
            <ChevronRight size={12} />
            <span className="text-amber-300 truncate max-w-[200px]">{data.city?.name || data.sectName || data.professionName || data.slug}</span>
          </nav>

          <span className="inline-flex items-center gap-1.5 bg-white/10 text-amber-300 border border-white/20 px-3.5 py-1 rounded-full text-[11px] font-black tracking-widest uppercase backdrop-blur-sm">
            <Sparkles size={13} /> 100% Verified Halal Matchmaking
          </span>

          <h1 className="text-2xl sm:text-4xl md:text-5xl font-black font-serif tracking-tight leading-tight text-white">
            {data.h1}
          </h1>

          <p className="text-rose-100/90 text-xs sm:text-sm max-w-2xl mx-auto leading-relaxed">
            {data.introParagraph}
          </p>

          <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={openRegisterModal}
              className="w-full sm:w-auto bg-gradient-to-r from-[#E21E5B] to-rose-600 hover:brightness-110 text-white font-extrabold px-8 py-3.5 rounded-full text-xs uppercase tracking-wider shadow-lg shadow-rose-950/40 active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2 border border-rose-400/30"
            >
              <span>Register Free &amp; View Live Matches</span>
              <ArrowRight size={15} />
            </button>
            <button
              type="button"
              onClick={openLoginModal}
              className="w-full sm:w-auto bg-white/10 hover:bg-white/20 text-white font-bold px-7 py-3.5 rounded-full text-xs uppercase tracking-wider border border-white/20 transition-all cursor-pointer"
            >
              Already Registered? Login
            </button>
          </div>
        </div>
      </section>

      {/* TRUST STRIP */}
      <div className="bg-white border-b border-slate-200 py-5 px-4 sm:px-6 lg:px-[6%]">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          {[
            { icon: ShieldCheck, title: 'OTP & Selfie Verified', sub: 'Genuine Identities Only' },
            { icon: Lock, title: 'Private Photo Albums', sub: 'Allow / Deny Access Control' },
            { icon: MessageCircle, title: 'Real-Time Chat', sub: 'Instant Online Presence' },
            { icon: HeartHandshake, title: 'Family-First Nikah', sub: '100% Halal & Respectful' },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.title} className="flex flex-col items-center gap-1 p-2">
                <Icon size={20} className="text-[#d91b5c]" />
                <p className="text-xs sm:text-sm font-black text-slate-900">{stat.title}</p>
                <p className="text-[11px] font-medium text-slate-500">{stat.sub}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 space-y-10">
        {/* PRIVACY-PROTECTED LIVE ACCESS CARD (ZERO FAKE/DUMMY PROFILES!) */}
        <section className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/90 shadow-xs space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                <Lock size={12} /> Member Privacy Protected
              </span>
              <h2 className="text-xl sm:text-2xl font-serif font-black text-slate-900 pt-1">
                Live Verified Muslim Brides &amp; Grooms in {cityLabel}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 max-w-2xl">
                To protect the modesty (<em>Haya</em>) and personal data of our members, Nikah Qubool never exposes real member photographs, names, or phone numbers publicly on Google. Create your free verified account in 2 minutes to browse live matches in {cityLabel}.
              </p>
            </div>
            <button
              type="button"
              onClick={openRegisterModal}
              className="px-6 py-3 rounded-2xl bg-[#E21E5B] hover:bg-[#c8184e] text-white text-xs font-bold shadow-md shrink-0 cursor-pointer flex items-center justify-center gap-2 transition-all"
            >
              <Search size={15} /> Unlock Live Profiles
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              {
                title: `${cityLabel} Verified Brides`,
                desc: `Filter educated Muslim brides in ${cityLabel} by age (18+), height, education, sect, biradari, and family values.`,
                cta: 'Browse Brides Free',
              },
              {
                title: `${cityLabel} Verified Grooms`,
                desc: `Explore well-settled Muslim grooms in ${cityLabel} (21+) across doctors, engineers, CA, business, and government sectors.`,
                cta: 'Browse Grooms Free',
              },
              {
                title: 'Smart Match Filters',
                desc: 'Filter instantly by Online Now, Verified Only, With Photos, Sect, Biradari, Mother Tongue, and City.',
                cta: 'Open Match Finder',
              },
            ].map((card) => (
              <div key={card.title} className="p-5 rounded-2xl bg-slate-50/90 border border-slate-200/80 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="w-10 h-10 rounded-xl bg-rose-50 text-[#d91b5c] border border-rose-100 flex items-center justify-center">
                    <Users size={19} />
                  </div>
                  <h3 className="font-bold text-sm text-slate-900">{card.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{card.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={openRegisterModal}
                  className="text-xs font-extrabold text-[#d91b5c] hover:text-rose-700 inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>{card.cta}</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* LOCALIZED CITY & COMMUNITY GUIDE (RICH UNIQUE SEO CONTENT) */}
        <section className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/90 shadow-xs space-y-4">
          <h2 className="text-xl sm:text-2xl font-serif font-black text-slate-900 flex items-center gap-2">
            <MapPin size={20} className="text-[#d91b5c]" />
            <span>Why Muslim Families in {cityLabel} Choose Nikah Qubool</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {data.localDetailsParagraph}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs text-slate-700">
            {[
              '100% Mobile OTP & optional Live Selfie / Govt ID Verification.',
              'Full Private Photo Album control — Allow or Deny requests individually.',
              'Dedicated Activity Center tracking Proposals, Visitors, Contacts & Photo Access.',
              'Zero fake dating features — strict anti-dowry and respectful family culture.',
            ].map((pt) => (
              <div key={pt} className="flex items-start gap-2 p-3 rounded-xl bg-slate-50 border border-slate-100">
                <CheckCircle2 size={15} className="text-emerald-600 shrink-0 mt-0.5" />
                <span>{pt}</span>
              </div>
            ))}
          </div>
        </section>

        {/* LOCAL FAQS */}
        <section className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/90 shadow-xs space-y-5">
          <h2 className="text-xl sm:text-2xl font-serif font-black text-slate-900">
            Frequently Asked Questions – {cityLabel} Muslim Matrimony
          </h2>
          <div className="space-y-4">
            {data.faqs.map((f) => (
              <div key={f.q} className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 space-y-1.5">
                <h3 className="font-bold text-sm text-slate-900">{f.q}</h3>
                <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">{f.a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* RELATED CITIES & SECTS INTERNAL LINKING (SEO POWERHOUSE) */}
        <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-xs space-y-4">
          <h2 className="text-base sm:text-lg font-serif font-bold text-slate-900">
            Explore Nearby Cities &amp; Communities
          </h2>
          <div className="flex flex-wrap gap-2">
            {data.relatedLinks.map((lnk) => (
              <Link
                key={lnk.href}
                href={lnk.href}
                className="px-3.5 py-2 rounded-full bg-slate-50 hover:bg-rose-50 text-slate-700 hover:text-[#d91b5c] border border-slate-200 hover:border-rose-200 text-xs font-bold transition-all"
              >
                {lnk.label}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
