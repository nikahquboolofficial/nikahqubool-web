"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, HelpCircle, PhoneCall, Mail, ArrowRight } from 'lucide-react';

export interface FaqItem {
  category: string;
  q: string;
  a: string;
}

export default function FaqClient({ items }: { items: FaqItem[] }) {
  const categories = ['All', ...Array.from(new Set(items.map((i) => i.category)))];
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const visible = activeCategory === 'All' ? items : items.filter((i) => i.category === activeCategory);

  return (
    <div className="min-h-screen bg-slate-50 py-10 sm:py-16 px-4 sm:px-6 lg:px-[8%] font-sans text-slate-800 selection:bg-[#d91b5c] selection:text-white">
      <div className="max-w-4xl mx-auto space-y-8">
        <header className="text-center space-y-3">
          <span className="bg-rose-50 text-[#d91b5c] border border-rose-200 text-[11px] font-black uppercase px-4 py-1.5 rounded-full tracking-widest inline-flex items-center gap-1.5">
            <HelpCircle size={13} /> Help &amp; Knowledge Base
          </span>
          <h1 className="text-3xl sm:text-5xl font-serif font-black text-slate-900 tracking-tight">
            Frequently Asked Questions
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl mx-auto leading-relaxed">
            Everything you need to know about free registration, selfie &amp; Govt ID verification, photo privacy locks, proposals, VIP membership, and finding verified Muslim rishte across Bareilly and India.
          </p>
        </header>

        {/* CATEGORY FILTER PILLS */}
        <div className="flex items-center justify-center flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => { setActiveCategory(cat); setOpenIndex(0); }}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                activeCategory === cat
                  ? 'bg-slate-950 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:border-rose-200 hover:text-[#d91b5c]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* ACCORDION LIST */}
        <div className="space-y-3">
          {visible.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={`${item.category}-${item.q}`}
                className={`bg-white rounded-2xl border transition-all overflow-hidden ${
                  isOpen ? 'border-rose-200 shadow-md shadow-rose-500/5' : 'border-slate-200/80 shadow-2xs hover:border-slate-300'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                >
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#d91b5c] block">
                      {item.category}
                    </span>
                    <span className="font-bold text-slate-900 text-sm sm:text-[15px] leading-snug block">
                      {item.q}
                    </span>
                  </div>
                  <ChevronDown
                    size={19}
                    className={`text-slate-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-[#d91b5c]' : ''}`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* STILL NEED HELP CTA */}
        <div className="bg-slate-950 text-white rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 shadow-lg">
          <div className="space-y-1.5">
            <h2 className="text-lg font-serif font-bold text-white">Still Have a Question?</h2>
            <p className="text-xs sm:text-sm text-slate-300">
              Our Bareilly support advisors are happy to help you personally via call, WhatsApp, or email.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-semibold text-amber-300">
              <span className="inline-flex items-center gap-1.5"><PhoneCall size={13} /> +91 88790 77002</span>
              <span className="inline-flex items-center gap-1.5"><Mail size={13} /> support@nikahqubool.in / info@nikahqubool.in</span>
            </div>
          </div>
          <Link
            href="/contact-us"
            className="px-6 py-3 rounded-2xl bg-[#E21E5B] hover:bg-rose-600 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-all"
          >
            <span>Contact Support</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}
