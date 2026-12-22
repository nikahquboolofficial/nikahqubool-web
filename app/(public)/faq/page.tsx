import React from 'react';
import type { Metadata } from 'next';
import FaqClient, { FaqItem } from '@/components/public/FaqClient';

export const metadata: Metadata = {
  title: 'Frequently Asked Questions (FAQ) | Nikah Qubool Muslim Matrimony',
  description:
    'Find answers to common questions about Nikah Qubool Matrimony: free registration, selfie & Govt ID verification, photo privacy lock, proposals, VIP membership, contact views, and Bareilly & India matchmaking.',
  keywords: [
    'Nikah Qubool FAQ',
    'Muslim Matrimony Questions India',
    'How to Protect Photos on Muslim Matrimony',
    'Bareilly Muslim Matrimony Help',
    'Halal Matchmaking FAQ',
  ],
  alternates: { canonical: 'https://nikahqubool.in/faq' },
  openGraph: {
    title: 'FAQ â€“ Nikah Qubool Halal Muslim Matrimony',
    description: 'Detailed answers about registration, verification, photo locks, VIP plans, privacy, and safety on Nikah Qubool.',
    url: 'https://nikahqubool.in/faq',
    siteName: 'Nikah Qubool Matrimony',
    images: [{ url: '/nikah-qubool-logo.png', width: 1200, height: 630, alt: 'Nikah Qubool FAQ' }],
    type: 'website',
  },
};

const FAQ_ITEMS: FaqItem[] = [
  {
    category: 'Registration & Verification',
    q: 'Is registration free on Nikah Qubool Matrimony?',
    a: 'Yes! Registering your profile, uploading up to 4 photos, configuring photo privacy controls, browsing curated matches (up to 20 profiles per feed daily), shortlisting, and sending/receiving proposals are completely free. You only upgrade to VIP if you want unlimited daily browsing, direct chat initiation, and verified contact number unlocks.',
  },
  {
    category: 'Registration & Verification',
    q: 'Can parents or siblings create a profile on behalf of a bride or groom?',
    a: 'Absolutely. Nikah Qubool is designed for respected Muslim families. Parents, guardians (Wali), brothers, sisters, or relatives can create and manage profiles on behalf of their loved one with their full consent.',
  },
  {
    category: 'Registration & Verification',
    q: 'How does Selfie & Government ID Verification work?',
    a: 'Every account first verifies their 10-digit mobile number via SMS OTP. Additionally, you can verify your live selfie (automated face match against your profile photo) and optionally submit a Government ID (Masked Aadhaar [first 8 digits hidden], Passport, PAN, or Driving Licence) to earn a Verified Trust Badge. Your Govt ID is strictly confidential and is NEVER visible to other members.',
  },
  {
    category: 'Registration & Verification',
    q: 'What is the minimum age to register on Nikah Qubool?',
    a: 'Following Indian marriage law strictly, Brides must be at least 18 completed years old and Grooms must be at least 21 completed years old. Our registration and search filters enforce these legal age requirements automatically.',
  },
  {
    category: 'Privacy & Photo Protection',
    q: 'How can I hide or lock my photos from unknown users?',
    a: 'Go to My Profile â†’ Manage Photos or Account Settings â†’ Photo Privacy. You can select "Visible to Approved Requests Only" (Private Album) or "Visible to VIP Members Only". When set to Approved Requests Only, your photos remain blurred until someone sends a Photo Access Request and you personally tap Allow inside Activity â†’ Photo Access.',
  },
  {
    category: 'Privacy & Photo Protection',
    q: 'Will my mobile number be shown publicly to everyone?',
    a: 'No, never! Your registered mobile number is completely hidden from free users and search engines. Only eligible verified VIP members within their contact unlock quota can request your contact details, and you can immediately see who viewed your contact inside Activity â†’ Contacts â†’ Viewed Yours.',
  },
  {
    category: 'Privacy & Photo Protection',
    q: 'Can I pause or permanently delete my profile once my Nikah is fixed?',
    a: 'Yes! Inside Account Settings, you can either Pause your profile (instantly hiding it from all searches and feeds until you sign back in) or Permanently Delete your account anytime by typing DELETE to confirm.',
  },
  {
    category: 'Proposals & Activity Center',
    q: 'What happens when someone accepts my proposal?',
    a: 'When either side accepts a proposal, both members move to the Connected tab inside Activity â†’ Proposals â†’ Connected. On connected profiles, the Send Interest button automatically hides so you see clean Shortlist and Message options to take the conversation forward.',
  },
  {
    category: 'Proposals & Activity Center',
    q: 'Can I withdraw a sent proposal or reconsider a declined proposal?',
    a: 'Yes! If you accidentally sent an interest, tap Withdraw on the profile or inside Proposals â†’ Outgoing (it moves to Proposals â†’ Withdrawn where you can resend later if you change your mind). Similarly, if you declined someoneâ€™s proposal and later reconsider, visit Proposals â†’ Declined and tap Accept.',
  },
  {
    category: 'Proposals & Activity Center',
    q: 'How do Online indicators work on Nikah Qubool?',
    a: 'Nikah Qubool uses live WebSocket presence across Dashboard, Activity, Find Match, Profile Detail, and Chat. You see a green Online indicator ONLY when a member is actively online right now â€” once they close the app or go offline, the indicator disappears automatically.',
  },
  {
    category: 'VIP Membership & Billing',
    q: 'What extra benefits do VIP Premium members receive?',
    a: 'VIP members unlock unlimited daily profile viewing (removing the 20/day free cap), unlimited direct messaging with members, verified family contact number unlocks per plan quota, access to advanced search filters (city, income, education), and a distinguished VIP Crown badge.',
  },
  {
    category: 'VIP Membership & Billing',
    q: 'How quickly does my VIP plan activate after payment?',
    a: 'Activation is instant (typically 0â€“5 seconds, maximum 15 minutes) via Razorpay / Cashfree using UPI, Debit Card, Credit Card, or Net Banking. You can immediately download your digital payment receipt from My Profile â†’ Payment Info.',
  },
  {
    category: 'VIP Membership & Billing',
    q: 'Are there any hidden auto-renewal charges on VIP plans?',
    a: 'No! All Nikah Qubool VIP plans are transparent one-time prepaid packages. We never auto-debit your card or UPI after expiry.',
  },
  {
    category: 'Bareilly & Pan-India Coverage',
    q: 'Does Nikah Qubool have verified Muslim proposals from Bareilly and Uttar Pradesh?',
    a: 'Yes! Nikah Qubool is headquartered at SA-15, Deen Dayal Puram, Bareilly (UP 243001) and has one of the strongest verified communities across Bareilly, Pilibhit, Badaun, Shahjahanpur, Rampur, Moradabad, Aligarh, Lucknow, Kanpur, Agra, and Delhi NCR â€” along with active verified proposals from Mumbai, Hyderabad, Bengaluru, Pune, Patna, Bhopal, Jaipur, Kolkata, and NRI families.',
  },
  {
    category: 'Bareilly & Pan-India Coverage',
    q: 'Which Muslim sects and biradaris are supported?',
    a: 'Nikah Qubool welcomes all Muslim sects and communities including Sunni, Shia, Hanafi, Barelvi, Deobandi, Ahl-e-Hadees, and biradaris such as Syed, Sheikh, Pathan, Ansari, Siddiqui, Qureshi, Khan, Malik, Mansoori, Saifi, Farooqui, Usmani, Rizvi, and Zaidi â€” plus "Open to All" preference options.',
  },
  {
    category: 'Safety & Support',
    q: 'What should I do if someone behaves inappropriately or asks for money/dowry?',
    a: 'Never transfer money or share OTPs with any member. Immediately open the 3-dot menu on their Profile or Chat Window and tap Block User and Report Profile. You can also contact our Safety Desk directly at +91 86790 77002 or support@nikahqubool.in / info@nikahqubool.in for immediate moderation action.',
  },
  {
    category: 'Company & Leadership',
    q: 'Who is the founder, CEO, and owner of Nikah Qubool Matrimony Private Limited?',
    a: 'Yasar Mishkat (MCA) is the Founder & CEO of Nikah Quboolâ„¢ (Nikah Qubool Matrimony Private Limited), alongside Co-Founders & Directors Amaan Hussain (MBA) and Amaan Ali (B.Com). The company is officially registered as a Private Limited entity in India (CIN: U96091UP2026PTC255730) with its headquarters at SA-15, Deen Dayal Puram, Bareilly, Uttar Pradesh â€“ 243001.',
  },
  {
    category: 'Company & Leadership',
    q: 'Nikah Qubool ka founder, owner aur CEO kaun hai? (à¤¨à¤¿à¥˜à¤¾à¤¹ à¥˜à¤¬à¥‚à¤² à¤•à¥‡ à¤¸à¤‚à¤¸à¥à¤¥à¤¾à¤ªà¤• à¤”à¤° à¤®à¤¾à¤²à¤¿à¤• à¤•à¥Œà¤¨ à¤¹à¥ˆà¤‚?)',
    a: 'Nikah Quboolâ„¢ (Nikah Qubool Matrimony Private Limited, CIN: U96091UP2026PTC255730) ke Founder aur CEO Yasar Mishkat (MCA) hain, aur unke saath Co-Founders & Directors Amaan Hussain (MBA) aur Amaan Ali (B.Com) hain. Company ka registered office SA-15, Deen Dayal Puram, Bareilly, Uttar Pradesh (243001) mein sthit hai.',
  },
];

export default function FaqPage() {
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_ITEMS.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <FaqClient items={FAQ_ITEMS} />
    </>
  );
}
