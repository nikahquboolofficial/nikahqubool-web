import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { Scale, ShieldAlert, CheckCircle2, FileText } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Terms & Conditions â€“ User Agreement | Nikah Qubool Matrimony',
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
            Effective Date: December 8, 2026 &bull; Governing access to <strong>nikahqubool.in</strong> and all associated services provided by <strong>Nikah Qubool Matrimony Private Limited</strong> (CIN: <strong>U96091UP2026PTC255730</strong>, Bareilly, Uttar Pradesh, India).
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
              <li><strong>Minimum Legal Age:</strong> Under the <strong>Prohibition of Child Marriage Act, 2006</strong>, female candidates (Brides) must be at least <strong>18 completed years of age</strong>, and male candidates (Grooms) must be at least <strong>21 completed years of age</strong>.</li>
              <li>Profiles may be created either by the candidate themselves or by an authorized parent, guardian (<em>Wali</em>), sibling, or close family relative with the candidate&apos;s genuine knowledge and consent.</li>
              <li><strong>Single Marital Intent &amp; Truthfulness (MeitY Matrimonial Advisory):</strong> You must be registering solely for lawful Muslim marriage (Nikah). You must disclose your true marital status (Never Married, Divorced / Khula, or Widowed). Concealing an existing marriage, bigamy fraud, or registering for casual dating/friendship is strictly prohibited and grounds for immediate termination.</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              3. Account Registration, Authenticity &amp; Legal Audit Logging
            </h2>
            <p>
              You agree to provide truthful, accurate, and up-to-date information regarding your age, marital status, education, profession, city, sect, and family details. Each individual may maintain <strong>only one active profile</strong>. Duplicate accounts (including accounts detected via automated facial matching), stock/celebrity photographs, scenery images, screenshots, or misleading biodata may be rejected or removed without notice.
            </p>
            <p>
              Under the <strong>MeitY Matrimonial Websites Advisory (2016)</strong>, Nikah Qubool verifies users via Indian mobile SMS OTP and maintains mandatory <strong>Legal Consent &amp; Access Audit Logs</strong> (IP address, browser User-Agent, mobile number, consent version, and UTC timestamp) on OTP requests, registrations, and logins to assist law enforcement in investigating impersonation or fraud.
            </p>
            <p>
              Submitting a live selfie (matched against your profile photos via facial recognition) or Government ID proof (Masked Aadhaar, Passport, Driving Licence, or Voter ID) assists us in confirming basic identity authenticity for a Trust Badge, but does <strong>not</strong> constitute a criminal background check, financial audit, employment verification, or character guarantee by Nikah Qubool.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              4. Free Membership, VIP Plans &amp; Verified Fair Usage Limits
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Free Accounts:</strong> Enjoy free registration, profile creation, 3-tier photo privacy controls, Stealth Mode, Incoming Interest Filters, search filters, shortlisting, browsing up to <strong>20 profiles per feed tab on a 24-hour rolling cooldown</strong>, sending up to <strong>20 outgoing Interest proposals per IST calendar day</strong>, and replying to conversations already initiated with you by VIP members.</li>
              <li><strong>VIP Paid Memberships:</strong> Unlock unlimited profile browsing across feed tabs, unlimited outgoing Interest proposals, initiating new direct encrypted chat conversations, verified contact number unlocks per your plan quota, and optional Profile Boosts.</li>
              <li><strong>Non-Transferable:</strong> Memberships, Profile Boosts, and contact view credits are strictly personal to the registered profile and cannot be transferred, resold, or shared across multiple accounts or marriage brokers.</li>
              <li><strong>No Guaranteed Marriage Outcome:</strong> Nikah Qubool provides a verified matchmaking technology platform and communication tools; we do not guarantee acceptance of any proposal, response from any specific member, or solemnization of marriage within a fixed period.</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              5. Strict Code of Conduct &amp; IT Rules 2021 Prohibited Content
            </h2>
            <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-2">
              <p className="font-bold text-rose-900 flex items-center gap-1.5">
                <ShieldAlert size={16} className="text-[#d91b5c]" /> Zero-Tolerance Violations (Immediate Permanent Ban Without Refund)
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-rose-950/90">
                <li><strong>Dowry Demands:</strong> Demanding, negotiating, giving, or soliciting dowry (<em>Jahez</em>) is a criminal offence under the <strong>Dowry Prohibition Act, 1961</strong> and strictly prohibited on Nikah Qubool.</li>
                <li><strong>Financial Fraud &amp; Scams:</strong> Requesting money, bank transfers, UPI payments, loans, crypto investments, gift cards, or travel/customs fees from any member.</li>
                <li><strong>Harassment, Obscenity &amp; IT Rules 2021 Violations:</strong> Uploading or transmitting content that is defamatory, obscene, pornographic, harmful to minors, infringes privacy/copyright, promotes hatred/public disorder, contains software viruses/malware, or involves repetitive unsolicited contact after a proposal is declined.</li>
                <li><strong>Impersonation &amp; Photo Misuse:</strong> Impersonating another individual, uploading another person&apos;s photograph without consent, or screenshotting, downloading, morphing, or redistributing member photos/contact details on external sites or messaging apps.</li>
                <li><strong>Commercial / Broker Abuse:</strong> Using automated bots, scrapers, or operating as an unauthorized commercial marriage bureau harvesting member phone numbers.</li>
              </ul>
            </div>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              6. Intermediary Status, NRI Caution &amp; Family Due Diligence
            </h2>
            <p>
              Nikah Qubool Matrimony Private Limited operates strictly as an online matchmaking <strong>intermediary</strong> as defined under <strong>Section 2(1)(w) and Section 79 of the Information Technology Act, 2000</strong> and the IT (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021. All profile descriptions, photographs, occupation claims, family details, and chat messages are user-generated content supplied directly by respective members.
            </p>
            <p>
              <strong>Mandatory Family &amp; NRI Verification Caution:</strong> Before finalizing any engagement or Nikah, <strong>both families bear sole responsibility</strong> for independently verifying the candidate&apos;s identity, family reputation, current marital status, educational degrees, employment, income, residential address, and medical/personal compatibility. For <strong>NRI or overseas matches</strong>, families are strongly advised to verify passport, visa/immigration status, overseas workplace, and local family ties independently. Nikah Qubool shall not be liable for any misrepresentation, breach of promise, emotional distress, or financial loss arising from member interactions on or off the platform.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              7. Reporting, Moderation &amp; Account Termination
            </h2>
            <p>
              Members can immediately <strong>Block</strong> any user from Profile Detail or Chat to stop all communication and visibility, and may submit an in-app <strong>Report</strong> or write directly to our Grievance Desk (<a href="mailto:support@nikahqubool.in" className="text-[#d91b5c] font-bold underline">support@nikahqubool.in</a> / <a href="mailto:info@nikahqubool.in" className="text-[#d91b5c] font-bold underline">info@nikahqubool.in</a>). Nikah Qubool reserves the right to review accounts, request supporting KYC documents, suspend visibility, remove violating content, or permanently terminate accounts â€” without any obligation to refund remaining membership fees in cases of policy violations. Complaints regarding impersonation or morphed/non-consensual photos are acted upon within <strong>24 hours</strong> of verified reporting per IT Rules 2021.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              8. Intellectual Property Rights
            </h2>
            <p>
              <strong>Nikah Quboolâ„¢</strong> is a brand of <strong>Nikah Qubool Matrimony Private Limited</strong> (Trade Marks Act, 1999). All trademarks, brand logos, UI design, software code, database architecture, and written content on this website are the exclusive intellectual property of <strong>Nikah Qubool Matrimony Private Limited</strong>. Unauthorized copying, reverse engineering, framing, or commercial reproduction is strictly prohibited. You retain ownership of your uploaded photographs while granting Nikah Qubool a limited, revocable license to host and display them strictly within your chosen privacy tier on the platform.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              9. Limitation of Liability, Indemnification &amp; Force Majeure
            </h2>
            <p>
              To the maximum extent permitted by Indian law, Nikah Qubool Matrimony Private Limited&apos;s total aggregate liability for any claim arising out of platform usage shall not exceed the actual subscription amount paid by the claiming member to Nikah Qubool during the preceding 3 months. You agree to indemnify and hold Nikah Qubool, its directors, officers, and employees harmless against any legal claims, damages, or costs arising from false data submitted by you or your violation of these Terms.
            </p>
            <p>
              <strong>Force Majeure &amp; Service Availability:</strong> Nikah Qubool shall not be liable for temporary interruptions caused by telecom/SMS DLT downtime, cloud storage outages, payment gateway failures, cyber-attacks, government directives, or events beyond reasonable control.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              10. Governing Law, Severability, Updates &amp; Jurisdiction
            </h2>
            <p>
              These Terms &amp; Conditions shall be governed by and construed strictly in accordance with the laws of the <strong>Republic of India</strong>. If any provision is held unenforceable, the remaining clauses shall continue in full force (<strong>Severability</strong>). Clauses relating to Intellectual Property, Indemnification, Limitation of Liability, Audit Logs, and Governing Law shall survive account termination (<strong>Survival</strong>). We may update these Terms periodically by updating the effective date above; continued use after changes constitutes acceptance. Any dispute, controversy, or legal proceeding arising out of or relating to Nikah Qubool shall be subject to the <strong>exclusive jurisdiction of the competent courts in Bareilly, Uttar Pradesh, India</strong>.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              11. International Usage &amp; Restricted Jurisdictions
            </h2>
            <p>
              Nikah Qubool is available to eligible Muslim members worldwide in supported countries. International members must satisfy the legal minimum marriage age of their country of residence (and at least <strong>18 years</strong> in all cases). Due to Indian regulatory (RBI/FEMA) and international payment compliance requirements, registration, access, and financial transactions are strictly prohibited from restricted/sanctioned jurisdictions including <strong>Pakistan (+92), North Korea, Iran, Syria, and Cuba</strong>. Any account created by bypassing regional restrictions (via VPN, proxy, or false credentials) will be permanently terminated without refund. Subscription prices are dynamically displayed in INR (India) or USD (international) and settled via authorized payment gateways or Apple/Google In-App Purchase.
            </p>
          </section>

          <section className="p-5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="font-bold text-slate-900 flex items-center gap-1.5">
                <FileText size={16} className="text-[#d91b5c]" /> Grievance &amp; Compliance Officer: Mr. Yasar Mishkat
              </p>
              <p className="text-xs text-slate-600">
                Nikah Qubool Matrimony Private Limited (CIN: <strong>U96091UP2026PTC255730</strong>) &bull; SA-15, Deen Dayal Puram, Bareilly, UP â€“ 243001 &bull; Email: <strong>support@nikahqubool.in / info@nikahqubool.in</strong> &bull; Helpline: <strong>+91 86790 77002</strong>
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
