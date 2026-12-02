import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ShieldCheck, Lock, EyeOff, FileCheck2, Trash2, Mail, PhoneCall } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy – Data, Photo & Identity Protection | Nikah Qubool',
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
            Effective Date: January 1, 2026 &bull; Last Updated: December 2026 &bull; Applicable to <strong>nikahqubool.in</strong> and all official Nikah Qubool web/mobile applications operated by <strong>Nikah Qubool Matrimony Private Limited</strong>.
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
              <strong>Nikah Qubool™</strong> (operated by <strong>Nikah Qubool Matrimony Private Limited</strong>, &ldquo;Nikah Qubool&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;), operated by <strong>Nikah Qubool Matrimony Private Limited</strong> (Bareilly, Uttar Pradesh, India), is deeply committed to protecting the dignity, modesty, and personal data of every individual and family registering on our platform. This Privacy Policy is published in compliance with the <strong>Information Technology Act, 2000</strong>, the <strong>Information Technology (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011</strong>, and the <strong>Digital Personal Data Protection Act, 2023 (DPDP Act)</strong> of India.
            </p>
            <p>
              By creating an account, browsing profiles, uploading photographs, or using our messaging and subscription features, you expressly consent to the collection, processing, and safeguarding of your information as described in this Privacy Policy.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              2. Information We Collect
            </h2>
            <p>To deliver accurate, verified Muslim matchmaking services, we collect the following categories of information:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li><strong>Account &amp; Contact Information:</strong> Full name, mobile number (verified via SMS OTP), email address, gender, date of birth, and account creator role (Self, Parent, Sibling, or Relative).</li>
              <li><strong>Matrimonial Biodata &amp; Preferences:</strong> Marital status, height, city, state, sect (Sunni, Shia, Hanafi, Barelvi, Deobandi, Ahl-e-Hadees, etc.), biradari/caste, mother tongue, education, profession, annual income bracket, family background (father/mother occupation, siblings, native place), religious practice (Namaz, Quran, Roza, Zakat, Hajj/Umrah), lifestyle details, and partner expectations.</li>
              <li><strong>Photographs &amp; Media:</strong> Up to 4 profile photographs (1 Main Photo + 3 Additional Gallery Photos) uploaded by you and stored on encrypted cloud object storage (Cloudflare R2).</li>
              <li><strong>Identity &amp; Selfie Verification Data:</strong> Optional live selfie image (processed via automated facial comparison to confirm profile authenticity) and optional Government ID proof (Masked Aadhaar [first 8 digits hidden], Passport, PAN, or Driving Licence) submitted solely for manual/automated trust badge verification. <strong>Your Govt ID documents are strictly confidential and are NEVER displayed to any other member.</strong></li>
              <li><strong>Platform Activity &amp; Communications:</strong> Proposals sent/received/accepted/declined/withdrawn, shortlisted profiles, profile visits, private photo access requests, contact unlocks, block/report records, and encrypted chat messages exchanged on our platform.</li>
              <li><strong>Billing &amp; Transaction Records:</strong> Subscription plan selected, Razorpay/Cashfree transaction ID, payment status, invoice date, and amount paid. We <strong>never store</strong> your credit/debit card numbers, CVV, net-banking passwords, or UPI PINs.</li>
              <li><strong>Technical &amp; Presence Metadata:</strong> Device type, browser version, IP address, authentication tokens, and real-time WebSocket connection status (used exclusively to show accurate Online / Last Seen indicators and prevent automated bot abuse).</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              3. How We Use Your Personal Data
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Creating and displaying your matrimonial profile to eligible opposite-gender members matching legal marriage age and preference criteria.</li>
              <li>Authenticating logins securely via OTP and preventing duplicate, fake, underage, or fraudulent accounts.</li>
              <li>Delivering real-time notifications for incoming proposals, accepted connections, private photo requests, profile visitors, contact views, and direct messages.</li>
              <li>Enforcing your custom privacy preferences (Photo Lock, Private Album Requests, Block list, and Profile Pause).</li>
              <li>Processing VIP membership upgrades, contact view credits, profile boosts, and automated digital invoices.</li>
              <li>Investigating reported profiles, enforcing community safety rules, and complying with lawful requests from Indian law enforcement or judicial authorities when legally mandated.</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              4. Photo Privacy, Contact Protection &amp; Visibility Controls
            </h2>
            <p>Nikah Qubool gives members industry-leading control over sensitive visibility:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Public Visibility:</strong> Photos are visible to logged-in opposite-gender members.</li>
              <li><strong>VIP / Premium Members Only:</strong> Photos remain blurred for free members and visible only to verified paid VIP members.</li>
              <li><strong>Approved Requests Only (Private Album):</strong> Your photos stay strictly blurred until another member sends a Photo Access Request and you explicitly click <strong>Allow</strong> inside your Activity Center. You may deny or reconsider requests at any time.</li>
              <li><strong>Contact Number Shield:</strong> Registered mobile numbers are masked by default and can only be viewed by eligible VIP members within their verified contact quota, and every contact unlock is logged transparently in your <em>Activity &rarr; Contacts &rarr; Viewed Yours</em> tab.</li>
              <li><strong>Instant Blocking:</strong> Blocking a member immediately hides your profile from them, prevents messaging and proposals, and removes them from active feeds. You can review or unblock members anytime from <em>Proposals &rarr; Blocked</em> or <em>Account Settings</em>.</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              5. Data Storage, Encryption &amp; Security Measures
            </h2>
            <p>
              We implement layered technical and organizational safeguards including 256-bit HTTPS/TLS encryption for all data in transit, JWT-signed authenticated APIs and SignalR WebSockets, parameterized database queries to prevent SQL injection, segregated cloud media storage (Cloudflare R2), and strict role-based access controls for administrative staff. While we adopt strong security practices, no internet transmission is 100% immune to external threats, and members are advised never to share OTPs, bank credentials, or sensitive financial documents over chat.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              6. Data Sharing &amp; Third-Party Service Providers
            </h2>
            <p>We do <strong>not</strong> sell or monetize your personal data to advertisers or third-party data brokers. Limited data is shared strictly with vetted infrastructure processors necessary to operate Nikah Qubool:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Payment Gateways (Razorpay / Cashfree):</strong> For PCI-DSS compliant payment processing and refund settlements.</li>
              <li><strong>SMS &amp; Communication Gateways (Fast2SMS / Email Providers):</strong> Solely for delivering login OTPs and transactional receipts.</li>
              <li><strong>Cloud Media &amp; Verification Infrastructure (Cloudflare R2 / Face Match APIs):</strong> Exclusively for secure image hosting and automated selfie authenticity verification.</li>
              <li><strong>Legal Compliance:</strong> Where required by valid court order, police cybercrime notice, or statutory obligation under Indian law.</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              7. Cookies, Local Storage &amp; Session Caching
            </h2>
            <p>
              Nikah Qubool uses essential authentication cookies and browser local/session storage solely to keep you securely signed in, remember your search filters and unread notification read-states, and deliver instant page loading without lag. We do not deploy invasive third-party cross-site advertising trackers inside member dashboards.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              8. Your Rights: Access, Correction, Pause &amp; Permanent Deletion
            </h2>
            <p>Under the DPDP Act 2023 and Nikah Qubool&apos;s user-first controls, you have full rights to:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Edit &amp; Correct:</strong> Update your biodata, photos, partner preferences, or registered mobile number anytime from <em>Edit Profile</em>.</li>
              <li><strong>Pause Account:</strong> Temporarily hide your profile from all searches and dashboards via <em>Account Settings &rarr; Pause Profile</em> without losing your data; simply sign back in to reactivate.</li>
              <li><strong>Permanent Deletion (Right to Erasure):</strong> Permanently delete your profile directly inside <em>Account Settings</em> (by typing <code>DELETE</code> to confirm) or by emailing <a href="mailto:support@nikahqubool.in" className="text-[#d91b5c] font-bold underline">support@nikahqubool.in</a>. Upon deletion, your profile becomes immediately inaccessible to all users and personal data/photos are purged from active systems within 30 days, subject only to minimal billing/fraud logs required by Indian tax or cyber law.</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              9. Minimum Age &amp; Child Protection Policy
            </h2>
            <p>
              In strict compliance with Indian marriage laws, Nikah Qubool is strictly restricted to individuals who have attained the legal marriageable age in India (<strong>18 years or older for Brides</strong> and <strong>21 years or older for Grooms</strong>). We do not knowingly collect data from minors. Any profile suspected of belonging to a minor is terminated immediately upon detection or reporting.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-serif font-bold text-lg text-slate-900 border-l-4 border-[#d91b5c] pl-3">
              10. Grievance Officer &amp; Contact Information
            </h2>
            <p>
              In accordance with the Information Technology Act, 2000 and rules made thereunder, if you have any privacy concerns, data erasure requests, or complaints regarding misuse of your profile or photographs, please contact our designated Grievance Officer:
            </p>
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs sm:text-sm">
              <p className="font-bold text-slate-900 flex items-center gap-2">
                <FileCheck2 size={16} className="text-[#d91b5c]" /> Grievance Officer: Mr. Yasar Mishkat (Nikah Qubool Matrimony Private Limited)
              </p>
              <p><strong>Office Address:</strong> Civil Lines / Stadium Road, Bareilly, Uttar Pradesh – 243001, India</p>
              <p className="flex items-center gap-1.5"><Mail size={14} className="text-[#d91b5c]" /> <strong>Email:</strong> support@nikahqubool.in (Subject: &ldquo;Privacy / Grievance Request&rdquo;)</p>
              <p className="flex items-center gap-1.5"><PhoneCall size={14} className="text-[#d91b5c]" /> <strong>Helpline:</strong> +91 84452 20256 (Mon – Sat, 10:00 AM – 7:00 PM IST)</p>
              <p className="text-slate-500 text-xs pt-1">We acknowledge all formal grievances within 24–48 business hours and resolve them within 15 days as mandated by Indian IT Rules.</p>
            </div>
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
