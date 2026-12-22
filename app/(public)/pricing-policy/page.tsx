import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CheckCircle2, Zap, ShieldCheck, Crown, CreditCard, Lock, FileText } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Pricing & Digital Service Delivery Policy | Nikah Qubool Matrimony',
  description:
    'Transparent pricing, Free vs VIP feature comparison, instant 0-15 min digital subscription delivery, automated invoicing, and PCI-DSS payment security at Nikah Qubool Matrimony.',
  keywords: [
    'Nikah Qubool Pricing',
    'Muslim Matrimony VIP Plan India',
    'Halal Matrimony Membership Cost',
    'Digital Service Delivery Policy Matrimony',
  ],
  alternates: { canonical: 'https://nikahqubool.in/pricing-policy' },
  openGraph: {
    title: 'Pricing & Service Delivery Policy | Nikah Qubool Matrimony',
    description: 'Clear INR pricing, Free vs VIP benefits, instant activation, and secure PCI-DSS compliant online billing.',
    url: 'https://nikahqubool.in/pricing-policy',
    siteName: 'Nikah Qubool Matrimony',
    images: [{ url: '/nikah-qubool-logo.png', width: 1200, height: 630, alt: 'Nikah Qubool Pricing Policy' }],
    type: 'article',
  },
};

export default function PricingPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50 py-10 sm:py-16 px-4 sm:px-6 lg:px-[8%] font-sans text-slate-800 selection:bg-[#d91b5c] selection:text-white">
      <article className="max-w-4xl mx-auto bg-white rounded-3xl p-6 sm:p-12 shadow-sm border border-slate-200/90 space-y-10">
        <header className="text-center pb-8 border-b border-slate-100 space-y-3">
          <span className="bg-rose-50 text-[#d91b5c] border border-rose-200 text-[11px] font-black uppercase px-4 py-1.5 rounded-full tracking-widest inline-flex items-center gap-1.5">
            <Zap size={13} /> Transparent Billing &amp; Instant Delivery
          </span>
          <h1 className="text-3xl sm:text-4xl font-serif font-black text-slate-900">
            Pricing &amp; Service Delivery Policy
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium max-w-2xl mx-auto">
            Effective Date: December 8, 2026 &bull; Published by <strong>Nikah Qubool Matrimony Private Limited</strong> (CIN: <strong>U96091UP2026PTC255730</strong>) under the Consumer Protection (E-Commerce) Rules, 2020.
          </p>
        </header>

        <div className="space-y-8 text-xs sm:text-sm text-slate-700 leading-relaxed">
          {/* 1. PRICING OVERVIEW */}
          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              1. Transparent INR Pricing
            </h2>
            <p>
              Creating an account on <strong>Nikah Qubool</strong> is <strong>100% Free</strong>. Members who want unlimited profile browsing, direct chat initiation, verified contact number unlocks, and priority visibility may voluntarily upgrade to any paid VIP Membership Plan or optional Profile Boost shown on our{' '}
              <Link href="/dashboard/membership" className="text-[#d91b5c] font-bold underline">VIP Membership Page</Link>. All listed prices are displayed in <strong>Indian Rupees (INR â‚¹)</strong> as final payable amounts with <strong>zero hidden fees and zero forced auto-renewals</strong>. Should statutory taxes apply in future, complete tax breakdowns will be shown explicitly before payment confirmation.
            </p>
          </section>

          {/* 2. FREE VS VIP TABLE */}
          <section className="space-y-3">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              2. Free Member vs. VIP Premium Benefits
            </h2>
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-white">
                    <th className="py-3.5 px-4 font-bold">Platform Feature</th>
                    <th className="py-3.5 px-4 font-bold text-center">Free Member</th>
                    <th className="py-3.5 px-4 font-bold text-center text-amber-300">VIP Premium</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[
                    ['Profile Registration, Selfie & ID Verification', 'Included', 'Included + VIP Badge'],
                    ['Photo Privacy (All / VIP / Approved Requests)', 'Included', 'Included'],
                    ['Profile Views per Discovery Feed Tab', 'Up to 20 / Tab (24h Cooldown)', 'Unlimited Profiles'],
                    ['Send, Withdraw, Accept & Decline Proposals', 'Up to 20 Interests / Day', 'Unlimited Interests'],
                    ['Real-Time Direct Encrypted Chat', 'Reply to Incoming Chats', 'Initiate & Reply Unlimited'],
                    ['Unlock Verified Family Contact Numbers', 'Locked', 'Included (Plan Quota)'],
                    ['Stealth Mode, Incoming Filters & Saved Search', 'Included', 'Included'],
                    ['Optional Profile Boost for Top Feed Placement', 'Paid Add-on Available', 'Paid Add-on Available'],
                  ].map(([feat, free, vip]) => (
                    <tr key={feat} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-semibold text-slate-800">{feat}</td>
                      <td className="py-3 px-4 text-center text-slate-500">{free}</td>
                      <td className="py-3 px-4 text-center font-bold text-emerald-700">{vip}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 3. DIGITAL DELIVERY TIMELINE */}
          <section className="space-y-3">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              3. Digital Service Delivery &amp; Zero Physical Shipping
            </h2>
            <p>
              Nikah Qubool is a 100% online digital matrimonial platform. <strong>No physical goods, printed biodatas, or courier shipping are involved.</strong>
            </p>
            <div className="bg-emerald-50 border border-emerald-200 p-5 rounded-2xl space-y-2 text-emerald-950">
              <p className="font-bold flex items-center gap-2 text-sm">
                <CheckCircle2 size={17} className="text-emerald-600" /> Instant Digital Activation (0 to 15 Minutes)
              </p>
              <p className="text-xs leading-relaxed text-emerald-900">
                Upon successful payment authorization via our RBI-compliant Indian payment gateway partners (UPI, Debit Card, Credit Card, or Net Banking), our server automatically unlocks your VIP status, direct messaging, and verified contact quota in real time. In rare cases of bank webhook delay, activation completes within 15 minutes or promptly upon contacting support with your payment reference ID.
              </p>
            </div>
          </section>

          {/* 4. RECEIPTS */}
          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              4. Automated Digital Receipts &amp; Payment History
            </h2>
            <p className="flex items-start gap-2">
              <FileText size={16} className="text-[#d91b5c] shrink-0 mt-0.5" />
              <span>
                Every completed order generates a permanent digital <strong>Official Payment Receipt</strong> accessible anytime inside <strong>My Profile &rarr; Payment Info</strong> (<code>/dashboard/payment-info</code>), where you can view transaction history, remaining contact credits, plan validity date, and download/print your payment receipt.
              </span>
            </p>
          </section>

          {/* 5. PAYMENT SECURITY & FAILED TRANSACTIONS */}
          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              5. Payment Security, Failed Payment Auto-Reversal &amp; Consumer Redressal
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>All online checkouts run over 256-bit HTTPS/TLS encrypted connections through authorized, RBI-compliant, PCI-DSS certified Indian payment gateway partners.</li>
              <li>Nikah Qubool <strong>never sees or stores</strong> your card number, CVV, OTP, or UPI PIN.</li>
              <li>If a bank deduction occurs during a failed checkout session where our gateway did not capture the payment, your issuing bank automatically reverses the held amount within <strong>3â€“5 business days</strong>. If captured without plan activation, we activate your plan immediately or process a 100% refund per our <Link href="/refund-policy" className="text-[#d91b5c] font-bold underline">Refund Policy</Link>.</li>
              <li><strong>Consumer Grievance Officer:</strong> Mr. Yasar Mishkat &bull; SA-15, Deen Dayal Puram, Bareilly, Uttar Pradesh â€“ 243001 &bull; Email: <a href="mailto:support@nikahqubool.in" className="text-[#d91b5c] font-bold underline">support@nikahqubool.in</a> / <a href="mailto:info@nikahqubool.in" className="text-[#d91b5c] font-bold underline">info@nikahqubool.in</a> &bull; Helpline: <strong>+91 86790 77002</strong>.</li>
            </ul>
          </section>

          {/* CTA FOOTER */}
          <div className="pt-4 border-t border-slate-100">
            <div className="bg-slate-950 text-white rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-sm text-amber-300 flex items-center gap-1.5">
                  <Crown size={16} /> Ready to Explore Verified Matches?
                </h3>
                <p className="text-xs text-slate-300 mt-1">Register free today or view our transparent VIP plans anytime from your dashboard.</p>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <Link href="/dashboard/membership" className="px-5 py-2.5 rounded-xl bg-[#E21E5B] hover:bg-rose-600 text-white font-bold text-xs shadow-md transition-all">
                  View VIP Plans
                </Link>
                <Link href="/contact-us" className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/15 transition-all">
                  Billing Help
                </Link>
              </div>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
