import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import {
  ShieldCheck, AlertTriangle, Users, Lock, Banknote,
  MapPin, PhoneCall, Flag, CheckCircle2, Eye
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Safe Matrimony Guidelines & Fraud Prevention | Nikah Qubool',
  description:
    'Essential safety tips, family verification checklist, photo privacy advice, anti-scam warnings, and cybercrime reporting resources for Muslim brides, grooms, and parents on Nikah Qubool.',
  keywords: [
    'Safe Muslim Matrimony Tips',
    'Matrimony Fraud Prevention India',
    'Halal Matchmaking Safety Guide',
    'Protect Photos on Matrimony Site',
    'Nikah Qubool Safety Guidelines',
  ],
  alternates: { canonical: 'https://nikahqubool.in/safety-tips' },
  openGraph: {
    title: 'Safe Matrimony Guidelines | Nikah Qubool',
    description: 'Stay safe while searching for a Halal life partner: family involvement, photo locks, red flags, and instant block/report tools.',
    url: 'https://nikahqubool.in/safety-tips',
    siteName: 'Nikah Qubool Matrimony',
    images: [{ url: '/nikah-qubool-logo.png', width: 1200, height: 630, alt: 'Nikah Qubool Safety Guidelines' }],
    type: 'article',
  },
};

export default function SafetyTipsPage() {
  return (
    <div className="min-h-screen bg-slate-50 py-10 sm:py-16 px-4 sm:px-6 lg:px-[8%] font-sans text-slate-800 selection:bg-[#d91b5c] selection:text-white">
      <article className="max-w-4xl mx-auto bg-white rounded-3xl p-6 sm:p-12 shadow-sm border border-slate-200/90 space-y-10">
        <header className="text-center pb-8 border-b border-slate-100 space-y-3">
          <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-black uppercase px-4 py-1.5 rounded-full tracking-widest inline-flex items-center gap-1.5">
            <ShieldCheck size={13} /> Trust &amp; Family Safety Center
          </span>
          <h1 className="text-3xl sm:text-4xl font-serif font-black text-slate-900">
            Safe Matrimony Guidelines
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium max-w-2xl mx-auto leading-relaxed">
            Your dignity, emotional well-being, and financial security come first. Please follow these Sunnah-aligned safety practices before exchanging personal contact details or meeting any match in person.
          </p>
        </header>

        {/* CRITICAL FINANCIAL WARNING BANNER */}
        <div className="p-5 sm:p-6 rounded-2xl bg-rose-50 border-2 border-rose-200 flex items-start gap-4">
          <div className="w-11 h-11 rounded-2xl bg-[#E21E5B] text-white flex items-center justify-center shrink-0 shadow-sm">
            <Banknote size={22} />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-sm sm:text-base font-black text-rose-950">
              Golden Rule: NEVER Send Money, Gifts, or OTPs to Any Match
            </h2>
            <p className="text-xs sm:text-sm text-rose-900/90 leading-relaxed">
              No genuine bride, groom, or respectable Muslim family will ever ask you for urgent medical money, customs clearance fees for an &ldquo;NRI gift parcel&rdquo;, flight tickets, crypto/stock investments, loan transfers, or bank OTPs. If anyone asks for money â€” even after weeks of polite conversation â€” <strong>stop immediately, block them, and report the profile</strong>.
            </p>
          </div>
        </div>

        {/* 6 CORE SAFETY CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[
            {
              icon: Users,
              title: '1. Involve Parents / Wali Early',
              body: 'Keep your parents, elder siblings, or guardian informed from the initial proposal stage. Genuine profiles welcome early family-to-family phone calls and introductions. Be cautious of anyone who insists on keeping conversations secret from both families.',
            },
            {
              icon: Lock,
              title: '2. Use Nikah Qubool Photo Privacy Locks',
              body: 'Prefer our "Approved Requests Only" setting in Photo Privacy if you want strict modesty. Your photos stay blurred until you personally review the requesterâ€™s profile and tap Allow. Avoid sharing private family photos on external apps until trust is verified.',
            },
            {
              icon: Eye,
              title: '3. Verify Details Independently',
              body: 'A Verified Badge confirms mobile OTP / selfie / ID authenticity on our platform, NOT employment or family background. Always verify education degrees, workplace details, residential address, and marital history independently through trusted community or family references.',
            },
            {
              icon: MapPin,
              title: '4. Meet Only in Safe Public Places with Family',
              body: 'For first meetings, always choose a reputable public location (such as a family restaurant or community center) during daytime hours, accompanied by parents or a Mahram/relative. Never travel alone to an unfamiliar city or private residence.',
            },
            {
              icon: ShieldCheck,
              title: '5. Keep Initial Chats Inside Nikah Qubool',
              body: 'Use Nikah Quboolâ€™s encrypted in-app messaging until you are comfortable with the personâ€™s etiquette and sincerity. Moving too quickly to WhatsApp or social media exposes your personal number and private social profiles prematurely.',
            },
            {
              icon: Flag,
              title: '6. Use Instant Block & Report Support',
              body: 'If any member behaves rudely, makes dowry demands, uses suspicious photos, or pressures you after you decline, tap Block & Report from their Profile or Chat to sever contact immediately, and send urgent screenshots/evidence to support@nikahqubool.in / info@nikahqubool.in for priority moderation action.',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.title} className="p-5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-[#d91b5c] flex items-center justify-center shadow-2xs">
                  <Icon size={19} />
                </div>
                <h3 className="font-serif font-bold text-base text-slate-900">{card.title}</h3>
                <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">{card.body}</p>
              </div>
            );
          })}
        </div>

        {/* RED FLAGS CHECKLIST */}
        <section className="space-y-3">
          <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
            Common Red Flags to Watch Out For
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm text-slate-700">
            {[
              'Refuses video calls or family phone introductions repeatedly with excuses.',
              'Claims to be an NRI/Doctor/Businessman abroad and suddenly faces an "airport customs" or "bank freeze" emergency.',
              'Pressures you into rapid emotional attachment within 24â€“48 hours or hides existing marriage/children.',
              'Asks for dowry (Jahez), cash gifts, or expensive items directly or through relatives.',
              'Profile details contradict what they say during calls (age, city, previous marriage, or job). For NRI matches, always verify passport, visa & overseas employment independently.',
              'Sends suspicious external links or asks you to install unknown APK / screen-sharing apps (AnyDesk / TeamViewer).',
            ].map((flag) => (
              <div key={flag} className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50/60 border border-amber-200/80">
                <AlertTriangle size={15} className="text-amber-600 shrink-0 mt-0.5" />
                <span>{flag}</span>
              </div>
            ))}
          </div>
        </section>

        {/* EMERGENCY CYBERCRIME & SAFETY DESK */}
        <section className="p-6 rounded-2xl bg-slate-950 text-white space-y-4">
          <h2 className="font-serif font-bold text-base sm:text-lg text-amber-300 flex items-center gap-2">
            <PhoneCall size={18} /> Emergency Reporting, Women&apos;s Safety &amp; Cybercrime Helplines (India)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs sm:text-sm text-slate-300">
            <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-1">
              <p className="font-bold text-white">Nikah Qubool Grievance Desk</p>
              <p>Helpline / WhatsApp: <strong className="text-rose-300">+91 86790 77002</strong></p>
              <p>Email: <strong className="text-rose-300">support@nikahqubool.in / info@nikahqubool.in</strong></p>
              <p className="text-[11px] text-slate-400">24h priority takedown for impersonation or morphed photos</p>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-1">
              <p className="font-bold text-white">National Cyber Crime Portal</p>
              <p>24Ã—7 Toll-Free Helpline: <strong className="text-emerald-300">1930</strong></p>
              <p>Portal: <strong className="text-emerald-300">cybercrime.gov.in</strong></p>
              <p className="text-[11px] text-slate-400">Report financial scams, blackmail, or fake profiles immediately</p>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-1">
              <p className="font-bold text-white">Women &amp; Police Helplines</p>
              <p>Women Helpline: <strong className="text-amber-300">181 / 1091</strong></p>
              <p>Emergency Police: <strong className="text-amber-300">112</strong></p>
              <p className="text-[11px] text-slate-400">24Ã—7 Govt. of India emergency protection &amp; legal assistance</p>
            </div>
          </div>
          <div className="pt-1 flex flex-wrap gap-3">
            <Link href="/contact-us" className="px-5 py-2.5 rounded-xl bg-[#E21E5B] hover:bg-rose-600 text-white text-xs font-bold inline-flex items-center gap-1.5">
              <CheckCircle2 size={14} /> Report a Concern to Our Team
            </Link>
            <Link href="/privacy-policy" className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15">
              Read Privacy Policy
            </Link>
          </div>
        </section>
      </article>
    </div>
  );
}
