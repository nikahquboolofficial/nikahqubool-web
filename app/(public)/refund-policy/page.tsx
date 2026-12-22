import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { RefreshCw, CheckCircle2, AlertTriangle, Clock, ShieldCheck } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Refund & Cancellation Policy | Nikah Qubool Matrimony',
  description:
    'Transparent Refund and Cancellation Policy of Nikah Qubool Matrimony. Covers instant digital VIP subscriptions, valid duplicate-payment refund eligibility, 5-7 business day settlement timelines, and billing support.',
  keywords: [
    'Nikah Qubool Refund Policy',
    'Matrimony Subscription Cancellation Policy',
    'VIP Membership Refund Rules India',
  ],
  alternates: { canonical: 'https://nikahqubool.in/refund-policy' },
  openGraph: {
    title: 'Refund & Cancellation Policy | Nikah Qubool Matrimony',
    description: 'Clear, transparent refund & cancellation rules for Nikah Qubool VIP subscriptions and digital add-ons.',
    url: 'https://nikahqubool.in/refund-policy',
    siteName: 'Nikah Qubool Matrimony',
    images: [{ url: '/nikah-qubool-logo.png', width: 1200, height: 630, alt: 'Nikah Qubool Refund Policy' }],
    type: 'article',
  },
};

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50 py-10 sm:py-16 px-4 sm:px-6 lg:px-[8%] font-sans text-slate-800 selection:bg-[#d91b5c] selection:text-white">
      <article className="max-w-4xl mx-auto bg-white rounded-3xl p-6 sm:p-12 shadow-sm border border-slate-200/90 space-y-9">
        <header className="text-center pb-8 border-b border-slate-100 space-y-3">
          <span className="bg-rose-50 text-[#d91b5c] border border-rose-200 text-[11px] font-black uppercase px-4 py-1.5 rounded-full tracking-widest inline-flex items-center gap-1.5">
            <RefreshCw size={13} /> Billing Transparency
          </span>
          <h1 className="text-3xl sm:text-4xl font-serif font-black text-slate-900">
            Refund &amp; Cancellation Policy
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium max-w-2xl mx-auto">
            Effective Date: December 8, 2026 &bull; Operated by <strong>Nikah Qubool Matrimony Private Limited</strong> (CIN: <strong>U96091UP2026PTC255730</strong>) &bull; Applies to all VIP Membership Plans and Profile Boosts on <strong>nikahqubool.in</strong>.
          </p>
        </header>

        <div className="space-y-8 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              1. Nature of Digital Matrimony Subscriptions
            </h2>
            <p>
              Nikah Qubool provides instant digital matrimonial services. The moment a payment is successfully authorized via our RBI-compliant, PCI-DSS certified Indian payment gateway partners, your account immediately receives digital benefits including VIP badge visibility, verified contact view credits, unlimited direct encrypted chat initiation, unlimited daily profile browsing, or Profile Boost priority placement. Because these digital entitlements are provisioned and consumable instantly, <strong>subscription and Profile Boost fees paid are generally non-refundable once activated and utilized.</strong>
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              2. Eligible Scenarios for a 100% Refund
            </h2>
            <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2.5">
              <p className="font-bold text-emerald-950 flex items-center gap-1.5">
                <CheckCircle2 size={16} className="text-emerald-600" /> We Guarantee a Full Refund in the Following Verified Cases:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-emerald-950/90">
                <li><strong>Duplicate / Double Payment:</strong> Your bank account, UPI, or card was charged twice for the exact same subscription order due to a network or gateway glitch.</li>
                <li><strong>Payment Debited Without Plan Activation:</strong> Money was deducted from your account, yet your VIP plan was not activated on Nikah Qubool even after 24 hours of reporting to support.</li>
                <li><strong>Verified Unauthorized Transaction:</strong> Proven fraudulent or unauthorized charge verified jointly with our payment gateway&apos;s risk team.</li>
              </ul>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              3. Non-Refundable Scenarios
            </h2>
            <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2">
              <p className="font-bold text-amber-950 flex items-center gap-1.5">
                <AlertTriangle size={16} className="text-amber-600" /> Refunds Cannot Be Issued When:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-amber-950/90">
                <li>You have already used VIP benefits (e.g., unlocked one or more member contact numbers, sent direct chat messages, or activated a Profile Boost).</li>
                <li>You decide to pause or permanently delete your account after finding a match (Mubarak!) or due to a change of personal plans before the subscription expiry date.</li>
                <li>A specific member does not respond to or declines your proposal/message (matchmaking responses depend solely on mutual consent).</li>
                <li>Your account is suspended or permanently banned due to violating our <Link href="/terms-conditions" className="text-[#d91b5c] font-bold underline">Terms &amp; Conditions</Link> (fake profile, harassment, dowry solicitation, or scam activity).</li>
              </ul>
            </div>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              4. Cancellation &amp; Zero Auto-Renewal Assurance
            </h2>
            <p>
              Nikah Qubool VIP memberships are <strong>one-time prepaid plans</strong> â€” we do <strong>not</strong> lock members into hidden recurring auto-debit mandates. When your validity period expires, your account simply returns to Free Member status unless you voluntarily choose to renew. You may also pause or permanently delete your profile at any time from <em>Account Settings</em> without any cancellation penalty.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              5. How to Request a Refund &amp; Settlement Timeline
            </h2>
            <p>If your transaction qualifies under Section 2, please raise a request within <strong>7 days of the transaction date</strong>:</p>
            <ol className="list-decimal pl-5 space-y-1.5">
              <li>Email <a href="mailto:support@nikahqubool.in" className="text-[#d91b5c] font-bold underline">support@nikahqubool.in</a> / <a href="mailto:info@nikahqubool.in" className="text-[#d91b5c] font-bold underline">info@nikahqubool.in</a> or WhatsApp <strong>+91 86790 77002</strong> with the subject <em>&ldquo;Billing / Refund Request&rdquo;</em>.</li>
              <li>Include your <strong>Registered Mobile Number</strong>, <strong>Member ID</strong>, <strong>Payment Date</strong>, and <strong>Transaction / UTR / Payment Gateway Order ID</strong> (along with payment screenshot).</li>
              <li>Under the <strong>Consumer Protection (E-Commerce) Rules, 2020</strong>, our billing grievance desk acknowledges your complaint within <strong>24â€“48 business hours</strong> (and within 15 days final disposal).</li>
              <li>Once approved, the refund is initiated back to your <strong>original payment source</strong> (UPI / Debit Card / Credit Card / Net Banking) and typically reflects in your bank statement within <strong>5â€“7 working days</strong> depending on your bank&apos;s settlement cycle. (Failed, uncaptured checkout attempts auto-reverse via your bank within <strong>3â€“5 business days</strong>.)</li>
            </ol>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-3 text-xs text-slate-700 mt-3">
              <Clock size={18} className="text-[#d91b5c] shrink-0" />
              <span><strong>Standard Refund Processing Time:</strong> Approved refunds are processed within 2 business days by Nikah Qubool and credited to your source bank/UPI account within <strong>5â€“7 working days</strong>.</span>
            </div>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              6. Billing Grievance Officer &amp; Jurisdiction
            </h2>
            <p>
              <strong>Nikah Qubool Matrimony Private Limited</strong> (CIN: <strong>U96091UP2026PTC255730</strong>) &bull; Designated Grievance Officer: <strong>Mr. Yasar Mishkat</strong>, SA-15, Deen Dayal Puram, Bareilly, Uttar Pradesh â€“ 243001, India &bull; Email: <a href="mailto:support@nikahqubool.in" className="text-[#d91b5c] font-bold underline">support@nikahqubool.in</a> / <a href="mailto:info@nikahqubool.in" className="text-[#d91b5c] font-bold underline">info@nikahqubool.in</a> &bull; Helpline: <strong>+91 86790 77002</strong>. All billing disputes are governed by Indian law under the exclusive jurisdiction of courts in Bareilly, Uttar Pradesh.
            </p>
          </section>

          <section className="p-6 rounded-2xl bg-slate-950 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="font-bold text-sm text-amber-300 flex items-center gap-1.5">
                <ShieldCheck size={16} /> Need Urgent Billing Help?
              </p>
              <p className="text-xs text-slate-300">Reach our Bareilly billing support team directly before raising any bank chargeback â€” we resolve genuine gateway issues on priority.</p>
            </div>
            <Link href="/contact-us" className="px-5 py-2.5 rounded-xl bg-[#E21E5B] hover:bg-rose-600 text-white text-xs font-bold shrink-0 transition-all">
              Contact Billing Desk
            </Link>
          </section>
        </div>
      </article>
    </div>
  );
}
