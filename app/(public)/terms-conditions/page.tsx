import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { Scale, ShieldAlert, CheckCircle2, FileText } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Terms & Conditions – User Agreement | Nikah Qubool Matrimony',
  description:
    'Read the complete Terms and Conditions of Nikah Qubool Matrimony. Covers eligibility, legal marriage age, verification, VIP memberships, anti-dowry rules, conduct, intermediary liability, and Bareilly jurisdiction.',
  keywords: [
    'Nikah Qubool Terms and Conditions',
    'Muslim Matrimony User Agreement India',
    'Matrimonial Site Legal Terms',
    'Anti Dowry Matrimony Policy India',
  ],
  alternates: { canonical: 'https://nikahqubool.in/terms-conditions' },
  openGraph: {
    title: 'Terms & Conditions | Nikah Qubool Matrimony',
    description: 'Official legal user agreement, eligibility criteria, community rules, and platform policies for Nikah Qubool Matrimony.',
    url: 'https://nikahqubool.in/terms-conditions',
    siteName: 'Nikah Qubool Matrimony',
    images: [{ url: '/nikah-qubool-logo.png', width: 1200, height: 630, alt: 'Nikah Qubool Terms and Conditions' }],
    type: 'article',
  },
};

export default function TermsConditionsPage() {
  return (
    <div className="min-h-screen bg-slate-50 py-10 sm:py-16 px-4 sm:px-6 lg:px-[8%] font-sans text-slate-800 selection:bg-[#d91b5c] selection:text-white">
      <article className="max-w-4xl mx-auto bg-white rounded-3xl p-6 sm:p-12 shadow-sm border border-slate-200/90 space-y-9">
        <header className="text-center pb-8 border-b border-slate-100 space-y-3">
          <span className="bg-rose-50 text-[#d91b5c] border border-rose-200 text-[11px] font-black uppercase px-4 py-1.5 rounded-full tracking-widest inline-flex items-center gap-1.5">
            <Scale size={13} /> Legally Binding Agreement
          </span>
          <h1 className="text-3xl sm:text-4xl font-serif font-black text-slate-900">
            Terms &amp; Conditions
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium max-w-2xl mx-auto">
            Effective Date: January 1, 2026 &bull; Governing access to <strong>nikahqubool.in</strong> and all associated services provided by <strong>Nikah Qubool Matrimony Private Limited</strong> (Bareilly, Uttar Pradesh, India).
          </p>
        </header>

        <div className="space-y-8 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              1. Acceptance of Terms
            </h2>
            <p>
              Welcome to <strong>Nikah Qubool Matrimony</strong>. This document is an electronic record under the <strong>Information Technology Act, 2000</strong> and rules framed thereunder. By registering, logging in via OTP, browsing profiles, or purchasing any VIP subscription on <strong>nikahqubool.in</strong>, you agree to be legally bound by these Terms &amp; Conditions, our <Link href="/privacy-policy" className="text-[#d91b5c] font-bold underline">Privacy Policy</Link>, and our <Link href="/refund-policy" className="text-[#d91b5c] font-bold underline">Refund Policy</Link>. If you do not agree with any clause, please refrain from using the platform.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              2. Eligibility &amp; Legal Marriage Age
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>You must be legally competent to enter into a contract under the Indian Contract Act, 1872 and legally eligible for marriage under applicable Indian law.</li>
              <li><strong>Minimum Legal Age:</strong> Female candidates (Brides) must be at least <strong>18 completed years of age</strong>, and Male candidates (Grooms) must be at least <strong>21 completed years of age</strong>.</li>
              <li>Profiles may be created either by the candidate themselves or by an authorized parent, guardian (<em>Wali</em>), sibling, or close family relative with the candidate&apos;s genuine knowledge and consent.</li>
              <li>You must be registering with a <strong>bona fide, sincere intention of lawful Muslim marriage (Nikah)</strong>. Married individuals concealing their existing marital status or persons seeking casual dating/friendship are strictly prohibited.</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              3. Account Registration, Authenticity &amp; Verification
            </h2>
            <p>
              You agree to provide truthful, accurate, and up-to-date information regarding your age, marital status, education, profession, city, sect, and family details. Each individual may maintain <strong>only one active profile</strong>. Duplicate accounts, stock/celebrity photographs, scenery images, screenshots, or misleading biodata may be rejected or removed without notice.
            </p>
            <p>
              Submitting a live selfie or Government ID assists us in confirming basic identity authenticity for a Trust Badge, but does <strong>not</strong> constitute a criminal background check, financial audit, or character guarantee by Nikah Qubool.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              4. Free Membership, VIP Plans &amp; Fair Usage Limits
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Free Accounts:</strong> Enjoy free registration, profile creation, photo privacy controls, search filters, sending proposals within daily fair-usage caps, shortlisting, and browsing up to <strong>20 daily profiles per feed category</strong> (automatically resetting at 12:00 AM midnight).</li>
              <li><strong>VIP Paid Memberships:</strong> Unlock expanded/unlimited profile browsing, direct messaging with matched/eligible members, verified contact number unlocks per plan quota, private album requests, and optional Profile Boosts.</li>
              <li><strong>Non-Transferable:</strong> Memberships and contact view credits are strictly personal to the registered profile and cannot be transferred, resold, or shared across multiple accounts or marriage brokers.</li>
              <li><strong>No Guaranteed Marriage Outcome:</strong> Nikah Qubool provides a verified matchmaking platform and communication tools; we do not guarantee acceptance of any proposal, response from any specific member, or solemnization of marriage within a fixed period.</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              5. Strict Code of Conduct &amp; Prohibited Activities
            </h2>
            <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-2">
              <p className="font-bold text-rose-900 flex items-center gap-1.5">
                <ShieldAlert size={16} className="text-[#d91b5c]" /> Zero-Tolerance Violations (Immediate Permanent Ban Without Refund)
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-rose-950/90">
                <li><strong>Dowry Demands:</strong> Demanding, negotiating, or soliciting dowry (<em>Jahez</em>) is a criminal offence under the <strong>Dowry Prohibition Act, 1961</strong> and strictly banned on Nikah Qubool.</li>
                <li><strong>Financial Fraud &amp; Scams:</strong> Requesting money, bank transfers, UPI payments, loans, crypto investments, gift cards, or travel/customs fees from any member.</li>
                <li><strong>Harassment &amp; Indecency:</strong> Sending abusive, vulgar, sexually explicit, threatening, or repetitive unsolicited messages after a proposal has been declined or withdrawn.</li>
                <li><strong>Photo Misuse &amp; Privacy Breach:</strong> Taking screenshots, downloading, morphing, or redistributing another member&apos;s profile photos or contact details on WhatsApp, social media, or any external site.</li>
                <li><strong>Commercial / Broker Abuse:</strong> Using automated bots, scrapers, or operating as an unauthorized commercial marriage agent/bureau harvesting member phone numbers.</li>
              </ul>
            </div>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              6. Intermediary Status &amp; User Due Diligence
            </h2>
            <p>
              Nikah Qubool operates strictly as an online matchmaking <strong>intermediary</strong> as defined under <strong>Section 2(1)(w) and Section 79 of the Information Technology Act, 2000</strong>. All profile descriptions, photographs, occupation claims, and chat messages are user-generated content supplied directly by respective members.
            </p>
            <p>
              Before finalizing any engagement or Nikah, <strong>both families bear sole responsibility</strong> for independently verifying the candidate&apos;s identity, family reputation, marital status, educational degrees, employment, income, residential address, and medical/personal compatibility. Nikah Qubool shall not be liable for any misrepresentation, breach of promise, emotional distress, or financial loss arising from interactions between members on or off the platform.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              7. Reporting, Moderation &amp; Account Termination
            </h2>
            <p>
              Members can instantly <strong>Block</strong> or <strong>Report</strong> any suspicious profile from Profile Detail or Chat. Nikah Qubool reserves the right to review reported accounts, request additional identity documentation, suspend visibility, or permanently terminate accounts that violate these Terms — without any obligation to refund remaining membership fees in cases of policy violations.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              8. Intellectual Property Rights
            </h2>
            <p>
              <strong>Nikah Qubool™</strong> is a trademark applied for under the Trade Marks Act, 1999. All trademarks, brand logos, UI design, software code, database architecture, and written content on this website are the exclusive intellectual property of <strong>Nikah Qubool Matrimony Private Limited</strong>. Unauthorized copying, reverse engineering, framing, or commercial reproduction is strictly prohibited. You retain ownership of your uploaded photographs while granting Nikah Qubool a limited, revocable license to display them strictly within your selected privacy settings on the platform.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              9. Limitation of Liability &amp; Indemnification
            </h2>
            <p>
              To the maximum extent permitted by Indian law, Nikah Qubool Matrimony Private Limited&apos;s total aggregate liability for any claim arising out of platform usage shall not exceed the actual subscription amount paid by the claiming member to Nikah Qubool during the preceding 3 months. You agree to indemnify and hold Nikah Qubool harmless against any legal claims, damages, or costs arising from false data submitted by you or your violation of these Terms.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              10. Governing Law &amp; Jurisdiction
            </h2>
            <p>
              These Terms &amp; Conditions shall be governed by and construed strictly in accordance with the laws of the <strong>Republic of India</strong>. Any dispute, controversy, or legal proceeding arising out of or relating to Nikah Qubool shall be subject to the <strong>exclusive jurisdiction of the competent courts in Bareilly, Uttar Pradesh, India</strong>.
            </p>
          </section>

          <section className="p-5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="font-bold text-slate-900 flex items-center gap-1.5">
                <FileText size={16} className="text-[#d91b5c]" /> Questions About Our Legal Terms?
              </p>
              <p className="text-xs text-slate-600">
                Contact our Compliance &amp; Support Desk at <strong>support@nikahqubool.in</strong> or call <strong>+91 84452 20256</strong>.
              </p>
            </div>
            <Link
              href="/contact-us"
              className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shrink-0 transition-all"
            >
              Reach Legal Desk
            </Link>
          </section>
        </div>
      </article>
    </div>
  );
}
