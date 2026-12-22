import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ShieldCheck, Lock, EyeOff, FileCheck2, Trash2, Mail, PhoneCall } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy â€“ Data, Photo & Identity Protection | Nikah Qubool',
  description:
    'Read the comprehensive Privacy Policy of Nikah Qubool Matrimony. Learn how we protect your personal data, private photo albums, selfie verification, contact numbers, and DPDP Act 2023 privacy rights.',
  keywords: [
    'Nikah Qubool Privacy Policy',
    'Muslim Matrimony Photo Privacy',
    'DPDP Act Matrimony Privacy India',
    'Halal Matrimony Data Security',
    'Protected Matrimony Photos',
  ],
  alternates: { canonical: 'https://nikahqubool.in/privacy-policy' },
  openGraph: {
    title: 'Privacy Policy | Nikah Qubool Matrimony',
    description: 'Complete transparency on how Nikah Qubool safeguards your identity, private photo albums, chat messages, and personal data.',
    url: 'https://nikahqubool.in/privacy-policy',
    siteName: 'Nikah Qubool Matrimony',
    images: [{ url: '/nikah-qubool-logo.png', width: 1200, height: 630, alt: 'Nikah Qubool Privacy Policy' }],
    type: 'article',
  },
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50 py-10 sm:py-16 px-4 sm:px-6 lg:px-[8%] font-sans text-slate-800 selection:bg-[#d91b5c] selection:text-white">
      <article className="max-w-4xl mx-auto bg-white rounded-3xl p-6 sm:p-12 shadow-sm border border-slate-200/90 space-y-10">
        {/* HEADER */}
        <header className="text-center pb-8 border-b border-slate-100 space-y-3">
          <span className="bg-rose-50 text-[#d91b5c] border border-rose-200 text-[11px] font-black uppercase px-4 py-1.5 rounded-full tracking-widest inline-flex items-center gap-1.5">
            <Lock size={13} /> Privacy &amp; Data Protection
          </span>
          <h1 className="text-3xl sm:text-4xl font-serif font-black text-slate-900">
            Privacy Policy
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium max-w-2xl mx-auto leading-relaxed">
            Effective Date: December 8, 2026 &bull; Applicable to <strong>nikahqubool.in</strong> and all official Nikah Qubool web/mobile applications operated by <strong>Nikah Qubool Matrimony Private Limited</strong> (CIN: <strong>U96091UP2026PTC255730</strong>).
          </p>
        </header>

        {/* TRUST SUMMARY CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-rose-50/60 border border-rose-100 space-y-1.5">
            <EyeOff size={18} className="text-[#d91b5c]" />
            <h2 className="text-xs font-black text-slate-900">Private Photo Albums</h2>
            <p className="text-[11px] text-slate-600 leading-relaxed">Lock photos behind explicit Allow / Deny requests so only trusted families can view them.</p>
          </div>
          <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-100 space-y-1.5">
            <ShieldCheck size={18} className="text-emerald-600" />
            <h2 className="text-xs font-black text-slate-900">Zero Data Selling</h2>
            <p className="text-[11px] text-slate-600 leading-relaxed">We never sell, rent, or trade member phone numbers, emails, or biodata to third-party marketers.</p>
          </div>
          <div className="p-4 rounded-2xl bg-sky-50/60 border border-sky-100 space-y-1.5">
            <Trash2 size={18} className="text-sky-600" />
            <h2 className="text-xs font-black text-slate-900">Pause or Delete Anytime</h2>
            <p className="text-[11px] text-slate-600 leading-relaxed">Temporarily pause visibility or permanently erase your account directly from Account Settings.</p>
          </div>
        </div>

        {/* DETAILED CLAUSES */}
        <div className="space-y-8 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              1. Introduction &amp; Statutory Compliance
            </h2>
            <p>
              <strong>Nikah Quboolâ„¢</strong> (operated by <strong>Nikah Qubool Matrimony Private Limited</strong>, CIN: <strong>U96091UP2026PTC255730</strong>, Bareilly, Uttar Pradesh, India â€” hereinafter &ldquo;Nikah Qubool&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;) is deeply committed to protecting the dignity, modesty, and personal data of every individual and family registering on our platform. This Privacy Policy is published in compliance with the <strong>Information Technology Act, 2000</strong>, the <strong>Information Technology (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011</strong>, the <strong>Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021</strong>, the <strong>MeitY Matrimonial Websites Advisory (2016)</strong>, and the <strong>Digital Personal Data Protection Act, 2023 (DPDP Act)</strong> of India.
            </p>
            <p>
              By creating an account, ticking the registration consent checkbox, logging in via SMS OTP, browsing profiles, uploading media, or using our messaging and subscription features, you expressly consent to the collection, processing, and safeguarding of your information strictly for bona fide Muslim matrimonial matchmaking as described in this Privacy Policy.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              2. Information We Collect (Verified System Scope)
            </h2>
            <p>To deliver accurate, verified Muslim matchmaking services, we collect only the following categories of information directly supported by our platform:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li><strong>Account &amp; Registration Credentials:</strong> Full name, 10-digit Indian mobile number (verified via 6-digit DLT-registered SMS OTP), optional email address, gender, date of birth, and profile creator role (Self, Parent, Sibling, or Relative).</li>
              <li><strong>Matrimonial Biodata, Family &amp; Guardian (Wali) Details:</strong> Marital status, height, weight, complexion, disability disclosure (optional), current city/state, native place, sect/maslak, biradari/caste, mother tongue, education &amp; college, employment sector, occupation, annual income bracket, family background (parents&apos; names/occupations, siblings, family type/values/status), optional Guardian (<em>Wali</em>) name, relation and contact number, optional WhatsApp number, religious practice (Namaz, Quran, Roza, Hijab/Beard, Zakat, Hajj/Umrah), lifestyle habits, hobbies, sports, music, languages known, and partner preferences.</li>
              <li><strong>Photographs &amp; Voice Introductions:</strong> Up to 4 profile photographs (1 Main Photo + 3 Gallery Photos) and an optional short voice introduction audio clip uploaded by you and hosted on Cloudflare R2 cloud object storage.</li>
              <li><strong>Selfie &amp; Government ID Verification Data:</strong> Optional live selfie image (validated for single-face authenticity and compared against your profile photos/duplicate-face index using AWS Rekognition in the <code>ap-south-1</code> Mumbai region to prevent impersonation and duplicate accounts) and optional Government ID proof (<strong>Masked Aadhaar [first 8 digits hidden]</strong>, <strong>Passport</strong>, <strong>Driving Licence</strong>, or <strong>Voter ID</strong>) stored privately in access-restricted cloud storage strictly for internal Admin Trust Badge review. <strong>Your selfie and Government ID documents are NEVER displayed publicly or shared with other members.</strong></li>
              <li><strong>Platform Interactions &amp; Encrypted Chat:</strong> Proposals sent/received/accepted/declined/withdrawn, shortlisted profiles, profile visits, private photo access requests, contact unlock logs, block lists, push-notification device tokens (Firebase Cloud Messaging, when permitted), notification/stealth privacy preferences, and direct chat messages encrypted at rest using <strong>AES-256-CBC</strong>.</li>
              <li><strong>Billing &amp; Transaction Records:</strong> Selected VIP Membership plan or Profile Boost duration, promo code applied, transaction/order reference ID, payment status, billed amount (INR), validity dates, and contact unlock usage. We <strong>never collect or store</strong> your debit/credit card numbers, CVV, net-banking passwords, or UPI PINs.</li>
              <li><strong>Technical, Presence &amp; Legal Audit Metadata:</strong> Device browser User-Agent, IP address, JWT authentication sessions, real-time SignalR WebSocket presence state (<code>Online / Last Seen</code>, hideable via Stealth Mode), and mandatory <strong>Legal Consent Audit Logs</strong> (recording OTP requests, registration/login timestamps, IP address, User-Agent, and consent version under MeitY compliance guidelines).</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              3. How We Use Your Personal Data
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Creating and displaying your matrimonial profile to eligible opposite-gender members matching legal marriage age and search/incoming preference filters.</li>
              <li>Authenticating logins securely via SMS OTP and detecting underage, screenshot-based, duplicate, or impersonated accounts.</li>
              <li>Delivering real-time in-app, WebSocket, SMS (transactional DLT alerts), and optional mobile/browser push notifications for proposals, photo requests, contact views, and direct chat messages.</li>
              <li>Enforcing your chosen Photo Privacy tier, Stealth Mode (hiding online/last-seen indicator), Incoming Interest Filters, Block list, and Profile Pause state.</li>
              <li>Provisioning VIP memberships, contact view credits, Profile Boost placements, and downloadable digital payment receipts under <em>My Profile &rarr; Payment Info</em>.</li>
              <li>Preserving IP and consent audit trails and complying with valid court orders, police/cybercrime notices, or statutory obligations under Indian law.</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              4. Photo Privacy, Contact Protection &amp; Visibility Controls
            </h2>
            <p>Nikah Qubool gives members granular control over profile and contact exposure:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>All Members:</strong> Profile photos are visible to logged-in opposite-gender members.</li>
              <li><strong>VIP / Premium Members Only:</strong> Profile photos remain blurred for free members and visible only to active paid VIP members.</li>
              <li><strong>Approved Requests Only (Private Album):</strong> Your photos stay strictly blurred until another member sends a Photo Access Request and you explicitly tap <strong>Allow</strong> inside your Activity Center. You may deny or manage access at any time.</li>
              <li><strong>Contact Number Access Controls &amp; Audit Log:</strong> Registered mobile numbers are hidden by default and unlocked only according to your Privacy Settings (VIP quota unlock, accepted proposals only, or private manual sharing in chat). Every contact unlock is logged transparently in <em>Activity &rarr; Contacts &rarr; Viewed Yours</em>.</li>
              <li><strong>Incoming Interest Filters, Stealth Mode &amp; Blocking:</strong> Filter out unwanted proposals by age, marital status, income, education, sect, height, state, or religious practice; enable Stealth Mode to hide your online/last-seen status; or instantly Block members from Profile Detail or Chat (manage anytime in <em>Settings</em>).</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              5. Data Storage, Encryption &amp; Security Practices
            </h2>
            <p>
              Under Section 43A of the IT Act, 2000 and SPDI Rules, 2011, we enforce 256-bit HTTPS/TLS encryption for all data in transit, JWT-signed API and SignalR WebSocket authentication, rate-limited OTP endpoints, parameterized stored-procedure database queries (PostgreSQL), AES-256-CBC encryption-at-rest for chat messages, and segregated Cloudflare R2 cloud media storage. While we apply strict safeguards, no internet transmission is 100% immune to external risks; members must never share OTPs, bank credentials, or confidential financial details over chat.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              6. Data Sharing &amp; Vetted Infrastructure Processors
            </h2>
            <p>We <strong>never</strong> sell, rent, or trade member phone numbers, emails, or biodata to advertisers or third-party data brokers. Limited data is processed strictly through essential infrastructure providers:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>SMS OTP &amp; Transactional Alert Gateway (Fast2SMS DLT):</strong> Strictly for delivering OTPs and account/subscription alerts to Indian mobile numbers.</li>
              <li><strong>Cloud Media &amp; Facial Authenticity Infrastructure (Cloudflare R2 &amp; AWS Rekognition <code>ap-south-1</code> Mumbai):</strong> Exclusively for image/voice hosting, duplicate-face prevention, and selfie-to-profile verification.</li>
              <li><strong>Authorized Payment Gateways:</strong> RBI-compliant, PCI-DSS certified Indian payment gateway partners configured for checkout processing and eligible refund settlements.</li>
              <li><strong>Push Notification Delivery (Firebase Cloud Messaging):</strong> Delivering real-time match/chat notifications solely to devices you register.</li>
              <li><strong>Indian Law Enforcement &amp; Judicial Authorities:</strong> Disclosed only when mandated by valid court order, Section 69B IT Act direction, BNSS/CrPC notice, or Cybercrime portal inquiry.</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              7. Cookies, Local Storage &amp; Session Caching
            </h2>
            <p>
              Nikah Qubool uses essential authentication tokens, HTTP cookies, and browser local/session storage strictly to keep you signed in securely, preserve your search filters and unread notification counts, and speed up page loads. We do not deploy invasive third-party advertising trackers inside member dashboards.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              8. Data Retention, Consent Withdrawal &amp; Your DPDP Act 2023 Rights
            </h2>
            <p>Under the Digital Personal Data Protection Act, 2023 (Sections 6, 11â€“13), you have full rights over your personal data:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Right to Access &amp; Correction:</strong> Edit your biodata, partner preferences, photos, privacy settings, or registered mobile number anytime from <em>Edit Profile</em> or <em>Account Settings</em>.</li>
              <li><strong>Profile Pause (Temporary Deactivation):</strong> Instantly hide your profile from search and discovery feeds via <em>Account Settings &rarr; Pause Profile</em>; signing in again restores active status.</li>
              <li><strong>Self-Deletion &amp; Permanent Media/Database Erasure:</strong> Using <em>Account Settings &rarr; Delete Account</em> (typing <code>DELETE</code> to confirm) <strong>immediately marks your account as Deleted, removes you from all member feeds and searches, and permanently blocks future sign-ins with that account</strong>. To request <strong>complete hard erasure</strong> of historical uploaded photos, selfies, Government ID files, or database records from backup/object storage (Right to Erasure / Consent Withdrawal), email <a href="mailto:support@nikahqubool.in" className="text-[#d91b5c] font-bold underline">support@nikahqubool.in</a> / <a href="mailto:info@nikahqubool.in" className="text-[#d91b5c] font-bold underline">info@nikahqubool.in</a> from your registered details â€” our team completes hard purge requests within <strong>15â€“30 days</strong>.</li>
              <li><strong>Right to Withdraw Consent &amp; Statutory Retention:</strong> You may withdraw consent at any time via account deletion or written notice to our Grievance Officer; withdrawing consent terminates platform matchmaking access. Please note that minimal legal audit logs (<code>user_legal_audit_logs</code>), payment transaction history, and cyber-safety/fraud logs are retained as required by the IT Act 2000, Companies Act 2013, and Indian tax/accounting statutes even after profile erasure.</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              9. Minimum Legal Marriage Age &amp; Child Protection
            </h2>
            <p>
              In strict compliance with the <strong>Prohibition of Child Marriage Act, 2006</strong>, Nikah Qubool strictly prohibits registration by minors and restricts access exclusively to individuals who have completed <strong>18 years of age (Brides)</strong> and <strong>21 years of age (Grooms)</strong>. We do not knowingly collect or process data of minors; any suspected underage profile is blocked immediately upon detection or complaint.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              10. Grievance Officer &amp; IT Rules 2021 Redressal Desk
            </h2>
            <p>
              In accordance with Rule 3(2) of the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021 and the DPDP Act, 2023, for privacy requests, data erasure, impersonation complaints, or non-consensual photo takedown notices, contact our designated Grievance Officer:
            </p>
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs sm:text-sm">
              <p className="font-bold text-slate-900 flex items-center gap-2">
                <FileCheck2 size={16} className="text-[#d91b5c]" /> Grievance Officer: Mr. Yasar Mishkat (Founder &amp; CEO â€” Nikah Qubool Matrimony Private Limited)
              </p>
              <p><strong>CIN:</strong> U96091UP2026PTC255730</p>
              <p><strong>Registered Office:</strong> SA-15, Deen Dayal Puram, Bareilly, Uttar Pradesh â€“ 243001, India</p>
              <p className="flex items-center gap-1.5"><Mail size={14} className="text-[#d91b5c]" /> <strong>Email:</strong> support@nikahqubool.in / info@nikahqubool.in (Subject: &ldquo;Privacy / Grievance / Erasure Request&rdquo;)</p>
              <p className="flex items-center gap-1.5"><PhoneCall size={14} className="text-[#d91b5c]" /> <strong>Helpline:</strong> +91 86790 77002 (Mon â€“ Sat, 10:00 AM â€“ 7:00 PM IST)</p>
              <p className="text-slate-500 text-xs pt-1"><strong>Statutory Timelines:</strong> All grievances are acknowledged within <strong>24 hours</strong> and resolved within <strong>15 days</strong>. Complaints involving impersonation or morphed/non-consensual imagery are actioned on priority within <strong>24 hours</strong> of verification.</p>
            </div>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              International Privacy Compliance (GDPR, UK-GDPR, CCPA &amp; GCC PDPL)
            </h2>
            <p>
              Nikah Qubool serves Muslim members globally across India, the GCC (UAE, Saudi Arabia, Qatar, Kuwait, Oman, Bahrain), the United Kingdom, the United States, Canada, Australia, Europe, and other supported jurisdictions. In addition to India&apos;s <strong>DPDP Act, 2023</strong>, international members have the right to access, correct, export, or permanently delete their personal data (including religious/community profile details submitted with explicit consent) directly from Account Settings or by emailing <strong>support@nikahqubool.in / info@nikahqubool.in</strong>. We do not sell personal data to third parties (CCPA/CPRA). Cross-border data transfers are encrypted in transit (TLS 1.3) and at rest.
            </p>
          </section>

          <section className="space-y-2 pt-2 border-t border-slate-100">
            <p className="text-xs text-slate-500">
              We may update this Privacy Policy periodically to reflect legal or feature enhancements. Continued use of Nikah Qubool after updates constitutes acceptance of the revised policy. Also review our{' '}
              <Link href="/terms-conditions" className="text-[#d91b5c] font-bold underline">Terms &amp; Conditions</Link>,{' '}
              <Link href="/refund-policy" className="text-[#d91b5c] font-bold underline">Refund Policy</Link>, and{' '}
              <Link href="/safety-tips" className="text-[#d91b5c] font-bold underline">Safe Matrimony Guidelines</Link>.
            </p>
          </section>
        </div>
      </article>
    </div>
  );
}
