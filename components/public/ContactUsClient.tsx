"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Phone, Mail, MapPin, Clock, MessageSquare,
  CheckCircle2, Send, ShieldCheck, ExternalLink, FileCheck2
} from 'lucide-react';

export default function ContactUsClient() {
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', mobile: '', topic: 'General Support', message: '' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.mobile || !form.message) return;
    setSubmitted(true);
  };

  const whatsappDirectUrl = `https://wa.me/918679077002?text=${encodeURIComponent(
    `Assalamu Alaikum Nikah Qubool Team,\nName: ${form.name || 'Member'}\nMobile: ${form.mobile || ''}\nTopic: ${form.topic}\nMessage: ${form.message || 'Need assistance with my matrimony profile.'}`
  )}`;

  const mailtoUrl = `mailto:support@nikahqubool.in?subject=${encodeURIComponent(
    `[${form.topic}] Inquiry from ${form.name || 'Nikah Qubool Visitor'}`
  )}&body=${encodeURIComponent(
    `Name: ${form.name}\nMobile: ${form.mobile}\nEmail: ${form.email}\n\nMessage:\n${form.message}`
  )}`;

  return (
    <div className="min-h-screen bg-slate-50 py-10 sm:py-16 px-4 sm:px-6 lg:px-[8%] font-sans text-slate-800 selection:bg-[#d91b5c] selection:text-white">
      <div className="max-w-5xl mx-auto space-y-10">
        {/* HEADER */}
        <header className="text-center max-w-2xl mx-auto space-y-3">
          <span className="bg-rose-50 text-[#d91b5c] border border-rose-200 text-[11px] font-black uppercase px-4 py-1.5 rounded-full tracking-widest inline-flex items-center gap-1.5">
            <MessageSquare size={13} /> Dedicated Family Support
          </span>
          <h1 className="text-3xl sm:text-5xl font-serif font-black text-slate-900 tracking-tight">
            Contact Nikah Qubool Support
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium leading-relaxed">
            Need help with profile registration, selfie/ID verification, photo privacy, VIP billing, or reporting a concern? Connect directly with our Bareilly matrimonial advisory desk.
          </p>
        </header>

        {/* 2-COLUMN CONTACT GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start text-left">
          {/* LEFT COLUMN */}
          <div className="lg:col-span-5 space-y-5">
            <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-xs space-y-5">
              <h2 className="text-lg font-serif font-bold text-slate-900 border-b border-slate-100 pb-3">
                Official Helpdesk &amp; Bareilly Office
              </h2>

              <div className="space-y-4 text-xs sm:text-sm">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-[#d91b5c] shrink-0">
                    <Phone size={17} />
                  </div>
                  <div>
                    <p className="font-bold text-slate-900">Phone &amp; WhatsApp Helpline</p>
                    <a href="tel:+918679077002" className="text-[#d91b5c] font-bold hover:underline block mt-0.5">
                      +91 86790 77002
                    </a>
                    <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                      <Clock size={11} /> Mon â€“ Sat, 10:00 AM â€“ 7:00 PM IST
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-[#d91b5c] shrink-0">
                    <Mail size={17} />
                  </div>
                  <div>
                    <p className="font-bold text-slate-900">Official Support &amp; General Emails</p>
                    <a href="mailto:support@nikahqubool.in" className="text-slate-700 font-semibold hover:text-[#d91b5c] block mt-0.5">
                      support@nikahqubool.in / info@nikahqubool.in
                    </a>
                    <a href="mailto:info@nikahqubool.in" className="text-slate-700 font-semibold hover:text-[#d91b5c] block mt-0.5">
                      info@nikahqubool.in
                    </a>
                    <p className="text-[11px] text-slate-500 mt-0.5">Response within 4â€“6 business hours</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-[#d91b5c] shrink-0">
                    <MapPin size={17} />
                  </div>
                  <div>
                    <p className="font-bold text-slate-900">Registered Corporate Office</p>
                    <p className="text-slate-600 mt-0.5 leading-relaxed">
                      Nikah Quboolâ„¢ (Nikah Qubool Matrimony Private Limited)<br />
                      <span className="font-mono text-[11px] font-semibold text-slate-700">CIN: U96091UP2026PTC255730</span><br />
                      SA-15, Deen Dayal Puram, Bareilly,<br />
                      Uttar Pradesh â€“ 243001, India
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <a
                  href="https://wa.me/918679077002?text=Assalamu%20Alaikum%20Nikah%20Qubool%20Support%2C%20I%20need%20help%20with%20my%20profile."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all"
                >
                  <MessageSquare size={15} />
                  <span>WhatsApp Desk</span>
                  <ExternalLink size={13} />
                </a>
                <a
                  href="https://www.linkedin.com/company/nikahqubool"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-4 rounded-2xl bg-[#0A66C2] hover:bg-[#08539c] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all"
                >
                  <span>LinkedIn Page</span>
                  <ExternalLink size={13} />
                </a>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-2">
              <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <FileCheck2 size={15} className="text-[#d91b5c]" /> Grievance Officer: Mr. Yasar Mishkat
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                For formal privacy, takedown, photo misuse, or billing grievances under Indian IT Rules 2021, email <strong>support@nikahqubool.in / info@nikahqubool.in</strong> with your Member ID and registered mobile number. Acknowledged within 24â€“48 hours.
              </p>
            </div>
          </div>

          {/* RIGHT COLUMN: FORM */}
          <div className="lg:col-span-7 bg-white p-6 sm:p-10 rounded-3xl border border-slate-200/90 shadow-xs">
            {submitted ? (
              <div className="py-8 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 size={34} />
                </div>
                <h2 className="text-xl font-serif font-bold text-slate-900">
                  Inquiry Prepared â€” Choose Instant Dispatch
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                  JazakAllah Khair, <strong>{form.name}</strong>! For the fastest response from our Bareilly support desk, tap below to send your pre-filled inquiry directly via WhatsApp or Email:
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                  <a
                    href={whatsappDirectUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2 shadow-sm"
                  >
                    <MessageSquare size={15} /> Send via WhatsApp
                  </a>
                  <a
                    href={mailtoUrl}
                    className="w-full sm:w-auto px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-2 shadow-sm"
                  >
                    <Mail size={15} /> Send via Email
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-2 text-xs font-bold text-[#d91b5c] underline hover:text-rose-700 cursor-pointer"
                >
                  Edit inquiry details
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                  <h2 className="text-lg font-serif font-bold text-slate-900">
                    Send Us a Message
                  </h2>
                  <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
                    <ShieldCheck size={14} /> 100% Confidential
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Enter your name"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white text-xs text-slate-900 outline-none focus:border-[#d91b5c]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Topic</label>
                    <select
                      value={form.topic}
                      onChange={(e) => setForm({ ...form, topic: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white text-xs text-slate-900 outline-none focus:border-[#d91b5c]"
                    >
                      <option>General Support</option>
                      <option>Profile Verification / Photo Approval</option>
                      <option>VIP Membership &amp; Billing</option>
                      <option>Report Fake Profile / Safety</option>
                      <option>Account Pause / Deletion Request</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Mobile Number *</label>
                    <input
                      type="tel"
                      required
                      value={form.mobile}
                      onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                      placeholder="10-digit registered mobile"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white text-xs text-slate-900 outline-none focus:border-[#d91b5c]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Email Address (Optional)</label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="your.email@example.com"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white text-xs text-slate-900 outline-none focus:border-[#d91b5c]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Your Message / Query *</label>
                  <textarea
                    required
                    rows={4}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Mention your Member ID (if registered) and how our team can assist you..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white text-xs text-slate-900 outline-none focus:border-[#d91b5c] resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#E21E5B] to-[#C2185B] hover:brightness-105 text-white text-xs font-bold uppercase tracking-wider transition-all shadow-md active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2"
                >
                  <Send size={14} />
                  <span>Continue to Send Inquiry</span>
                </button>

                <p className="text-[11px] text-slate-400 text-center">
                  Looking for quick answers? Check our <Link href="/faq" className="text-[#d91b5c] font-bold underline">FAQ Center</Link> or <Link href="/safety-tips" className="text-[#d91b5c] font-bold underline">Safety Guidelines</Link>.
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
