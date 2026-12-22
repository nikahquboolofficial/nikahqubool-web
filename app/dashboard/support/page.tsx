"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ChevronLeft,
  Search,
  UserCheck,
  Crown,
  HeartHandshake,
  MessageCircle,
  ShieldCheck,
  Wrench,
  ChevronRight,
  Phone,
  Mail,
  X,
  ArrowRight,
  Sparkles,
  Shield,
  Compass,
  Headphones,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import DesktopAccountShell from '@/components/layout/dashboard/DesktopAccountShell';

interface HelpTopic {
  id: string;
  title: string;
  solution: string;
  actionText?: string;
  actionUrl?: string;
}

interface SupportCategory {
  id: string;
  title: string;
  tagline: string;
  icon: any;
  topics: HelpTopic[];
}

const SUPPORT_CATEGORIES: SupportCategory[] = [
  {
    id: 'bio-verification',
    title: 'Profile & Identity Badge',
    tagline: 'Edit biodata, gallery rules & verified checkmark',
    icon: UserCheck,
    topics: [
      {
        id: 'edit-bio-details',
        title: 'How to update personal, deen & career details',
        solution:
          'Open Edit My Profile from your profile menu. You can update your bio, family background, namaz & deen details, education, and profession anytime.',
        actionText: 'Open Edit Profile',
        actionUrl: '/dashboard/edit-profile',
      },
      {
        id: 'badge-verification',
        title: 'How to earn the Verified Trust Badge',
        solution:
          'Upload a Masked Aadhaar (first 8 digits hidden), Passport, Driving License, or Voter ID on the Verification screen. Approved profiles earn the Blue Checkmark and get up to 3x more responses.',
        actionText: 'Verify Identity Now',
        actionUrl: '/dashboard/verification',
      },
      {
        id: 'gallery-upload-rules',
        title: 'Photo quality rules & gallery management',
        solution:
          'Upload up to 4 clear solo photos in your Gallery. You can pick any photo as your Main Profile Photo, replace it, or adjust photo visibility instantly.',
        actionText: 'Open Photo Gallery',
        actionUrl: '/dashboard/gallery',
      },
      {
        id: 'change-login-mobile',
        title: 'Updating your registered mobile number',
        solution:
          'You can change your login mobile number directly from Account & Preferences using OTP verification.',
        actionText: 'Update Mobile Number',
        actionUrl: '/dashboard/settings?tab=change-phone',
      },
    ],
  },
  {
    id: 'vip-plans',
    title: 'Plans & Payment Receipts',
    tagline: 'VIP benefits, contact unlocks & billing receipts',
    icon: Crown,
    topics: [
      {
        id: 'plan-benefits-comparison',
        title: 'What benefits come with VIP memberships?',
        solution:
          'VIP plans unlock direct phone numbers, unlimited halal chat, profile priority, and full access to members who set Premium-Only photo visibility.',
        actionText: 'Explore VIP Plans',
        actionUrl: '/dashboard/membership',
      },
      {
        id: 'contact-credits-usage',
        title: 'How do contact unlock credits work?',
        solution:
          'Viewing a new memberâ€™s phone number uses 1 contact credit. Once unlocked, that memberâ€™s contact stays visible in your history without using another credit.',
        actionText: 'Check Billing & Credits',
        actionUrl: '/dashboard/payment-info',
      },
      {
        id: 'gst-tax-invoice-receipt',
        title: 'Downloading your payment receipt',
        solution:
          'Go to Billing & Receipts from My Profile and tap the Receipt button on any plan card to open a print/PDF-ready payment receipt.',
        actionText: 'Open Billing & Receipts',
        actionUrl: '/dashboard/payment-info',
      },
      {
        id: 'payment-activation-delay',
        title: 'Amount debited but plan not active yet?',
        solution:
          'Bank and UPI confirmations normally complete within 2â€“5 minutes. If your VIP status has not updated after 10 minutes, send your transaction ID on WhatsApp for priority activation.',
        actionText: 'Message Advisor on WhatsApp',
        actionUrl: 'whatsapp',
      },
    ],
  },
  {
    id: 'trust-privacy',
    title: 'Privacy & Protection',
    tagline: 'Photo visibility, number rules & restricted list',
    icon: ShieldCheck,
    topics: [
      {
        id: 'photo-privacy-options',
        title: 'Controlling who sees your photos',
        solution:
          'Choose between All Members, Premium Members, or Members I Approve. When locked, your photos stay blurred on outside cards and require approval inside your profile.',
        actionText: 'Photo Visibility Control',
        actionUrl: '/dashboard/settings?tab=privacy-photo',
      },
      {
        id: 'number-access-rules',
        title: 'Restricting who can unlock your phone number',
        solution:
          'In Number Access Rules, choose Verified VIP Members Only, Accepted Proposals Only, or Private (Share Manually in Chat). It is enforced automatically when anyone taps View Contact.',
        actionText: 'Number Access Rules',
        actionUrl: '/dashboard/settings?tab=privacy-contact',
      },
      {
        id: 'blocking-reporting-users',
        title: 'Managing restricted (blocked) members',
        solution:
          'Blocked members cannot view your profile, appear in your feeds, or message you. You can review and unblock members anytime from Restricted Members.',
        actionText: 'Open Restricted Members',
        actionUrl: '/dashboard/settings?tab=privacy-blocked',
      },
      {
        id: 'pause-profile-visibility',
        title: 'Pausing or closing your profile safely',
        solution:
          'Need a break? Pause your profile visibility for 7, 15, or 30 days without losing your chats or matches. You can also permanently close your account anytime.',
        actionText: 'Account Status & Exit',
        actionUrl: '/dashboard/settings?tab=manage',
      },
    ],
  },
  {
    id: 'rishta-matching',
    title: 'Matches & Partner Criteria',
    tagline: 'Fine-tuning recommendations & incoming filters',
    icon: HeartHandshake,
    topics: [
      {
        id: 'customize-partner-preference',
        title: 'Setting your Ideal Partner Criteria',
        solution:
          'Configure age range, height, marital status, sect, maslak, education, income, and preferred state/city so your discovery feed prioritizes compatible proposals.',
        actionText: 'Ideal Partner Criteria',
        actionUrl: '/dashboard/settings?tab=preferences',
      },
      {
        id: 'incoming-filters',
        title: 'Filtering incoming proposals automatically',
        solution:
          'Enable Incoming Interest Filters under Privacy & Safety to accept proposals only from members who match your selected criteria.',
        actionText: 'Incoming Interest Filters',
        actionUrl: '/dashboard/settings?tab=privacy-filters',
      },
      {
        id: 'saving-shortlisted-proposals',
        title: 'Where to find shortlisted profiles',
        solution:
          'Tap the bookmark icon on any card to save it privately. Revisit all saved profiles under Activity â†’ Shortlist.',
        actionText: 'Open My Shortlist',
        actionUrl: '/dashboard/activity?cat=shortlist&tab=shortlisted-by-me',
      },
    ],
  },
  {
    id: 'chat-contact',
    title: 'Proposals & Family Chat',
    tagline: 'Interests, photo requests & live messaging',
    icon: MessageCircle,
    topics: [
      {
        id: 'unlocking-realtime-chat',
        title: 'How to start a conversation',
        solution:
          'Once a proposal is mutually acceptedâ€”or if you hold an active VIP planâ€”you can open live halal chat directly from the profile or Messages tab.',
        actionText: 'Open Messages',
        actionUrl: '/dashboard/messages',
      },
      {
        id: 'requesting-hidden-photos',
        title: 'Requesting access to private photos',
        solution:
          'When a memberâ€™s photos are protected, tap "Request Photo" inside their profile. Once approved, their gallery unlocks automatically.',
        actionText: 'Photo Access Requests',
        actionUrl: '/dashboard/activity?cat=gallery&tab=gallery-requests-received',
      },
    ],
  },
  {
    id: 'troubleshooting',
    title: 'Login & App Assistance',
    tagline: 'OTP delivery, refresh & connection fixes',
    icon: Wrench,
    topics: [
      {
        id: 'otp-sms-delivery',
        title: 'Not receiving OTP on your phone?',
        solution:
          'Verify cellular network strength and ensure DND is not blocking transactional SMS. If issues continue, reach out to our WhatsApp desk for quick help.',
        actionText: 'WhatsApp Support',
        actionUrl: 'whatsapp',
      },
      {
        id: 'slow-or-stuck-feed',
        title: 'Refreshing feeds or live chat sync',
        solution:
          'If you switched networks (Wi-Fi to mobile data), reload the app to reconnect real-time presence and messages.',
        actionText: 'Reload App Now',
        actionUrl: 'reload',
      },
    ],
  },
];

const NIKAH_GUIDES = [
  {
    id: 'halal-etiquette',
    title: 'Halal Matchmaking Etiquette',
    tagline: 'Dignified family communication & mutual respect',
    icon: HeartHandshake,
    url: '/terms-conditions',
  },
  {
    id: 'ideal-matrimony-bio',
    title: 'Writing a Thoughtful Bio',
    tagline: 'Highlight your deen, values & family aspirations',
    icon: Sparkles,
    url: '/dashboard/edit-profile',
  },
  {
    id: 'family-safety-protocols',
    title: 'Safe Meeting Checklist',
    tagline: 'Verification tips & involving elders early',
    icon: Shield,
    url: '/safety-tips',
  },
  {
    id: 'sabr-and-istikhara',
    title: 'Frequently Asked Questions',
    tagline: 'Common questions about Nikah Qubool',
    icon: Compass,
    url: '/faq',
  },
];

export default function HelpAndSupportPage() {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState<SupportCategory | null>(null);
  const [expandedTopicId, setExpandedTopicId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isHelpdeskOpen, setIsHelpdeskOpen] = useState(false);

  const handleBack = () => {
    if (selectedCategory) {
      setSelectedCategory(null);
      setExpandedTopicId(null);
      return;
    }
    if (typeof window !== 'undefined') {
      const last = sessionStorage.getItem('last_browse_page');
      if (last && last !== '/dashboard/support') {
        router.push(last);
        return;
      }
      if (window.history.length > 1) {
        router.back();
        return;
      }
    }
    router.push('/dashboard/my-profile');
  };

  const handleActionClick = (url?: string) => {
    if (!url) return;
    if (url === 'whatsapp') {
      window.open(
        'https://wa.me/918679077002?text=Assalamu%20Alaikum%20Nikah%20Qubool%20Member%20Care%2C%20I%20need%20help%20with%20my%20account.',
        '_blank'
      );
      return;
    }
    if (url === 'reload') {
      window.location.reload();
      return;
    }
    router.push(url);
  };

  const searchResults = searchQuery.trim()
    ? SUPPORT_CATEGORIES.flatMap((cat) =>
        cat.topics
          .filter(
            (t) =>
              t.title.toLowerCase().includes(searchQuery.toLowerCase().trim()) ||
              t.solution.toLowerCase().includes(searchQuery.toLowerCase().trim())
          )
          .map((t) => ({ ...t, categoryTitle: cat.title }))
      )
    : [];

  return (
    <DesktopAccountShell
      sectionTitle={selectedCategory ? selectedCategory.title : 'Member Care & Help'}
      sectionSubtitle="Browse FAQs, safety guidelines, or connect directly with our support team"
    >
      <div className="min-h-screen lg:min-h-0 bg-white sm:bg-[#F7F5F8] lg:bg-transparent font-sans text-slate-900 pb-24 lg:pb-0 lg:pt-0 selection:bg-[#d91b5c] selection:text-white">
        <div className="w-full max-w-[480px] lg:max-w-none mx-auto min-h-screen sm:min-h-[78vh] lg:min-h-0 bg-white sm:my-6 lg:my-0 sm:rounded-[26px] lg:rounded-2xl sm:border sm:border-slate-200/70 lg:border-slate-200/80 sm:shadow-[0_12px_40px_rgba(15,23,42,0.06)] lg:shadow-[0_4px_20px_rgba(15,23,42,0.04)] overflow-hidden flex flex-col">
          {/* PURE WHITE TOP HEADER (Mobile Only) */}
          <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-100 px-3.5 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={handleBack}
                className="w-9 h-9 rounded-full flex items-center justify-center text-slate-800 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer shrink-0"
                aria-label="Go Back"
              >
                <ChevronLeft size={22} className="stroke-[2.2]" />
              </button>
              <h1 className="text-[16px] font-bold tracking-tight text-slate-900 truncate">
                {selectedCategory ? selectedCategory.title : 'Member Care & Help'}
              </h1>
            </div>

            <button
              type="button"
              onClick={() => setIsHelpdeskOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFF1F5] hover:bg-[#FFE3EC] text-[#d91b5c] text-xs font-bold transition active:scale-95 cursor-pointer shrink-0"
            >
              <Headphones size={13} />
              <span>Advisor</span>
            </button>
          </header>

          <div className="p-4 sm:p-5 lg:p-6 flex-1 space-y-5">
            <div className="hidden lg:flex items-center justify-between gap-3 pb-1 border-b border-slate-100">
              {selectedCategory ? (
                <button
                  type="button"
                  onClick={handleBack}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#d91b5c] hover:underline cursor-pointer"
                >
                  <ChevronLeft size={15} />
                  <span>All Help Categories</span>
                </button>
              ) : (
                <span className="text-xs font-medium text-slate-500">Select a topic or search your question below</span>
              )}
              <button
                type="button"
                onClick={() => setIsHelpdeskOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFF1F5] hover:bg-[#FFE3EC] text-[#d91b5c] text-xs font-bold transition cursor-pointer shrink-0"
              >
                <Headphones size={13} />
                <span>Contact Advisor</span>
              </button>
            </div>
          {/* CLEAN SEARCH INPUT */}
          {!selectedCategory && (
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search help articles (photo, privacy, receipt...)"
                className="w-full pl-10 pr-9 py-3 bg-white border border-slate-200 rounded-2xl text-[13px] font-medium text-slate-800 placeholder:text-slate-400 outline-none focus:border-[#d91b5c] transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                >
                  <X size={15} />
                </button>
              )}
            </div>
          )}

          {/* SEARCH RESULTS */}
          {searchQuery.trim() ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between px-0.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {searchResults.length} Result{searchResults.length === 1 ? '' : 's'}
                </span>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-xs font-bold text-[#d91b5c] hover:underline cursor-pointer"
                >
                  Clear
                </button>
              </div>

              {searchResults.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200/80 p-7 text-center space-y-2.5">
                  <p className="text-sm font-bold text-slate-900">No matching articles found</p>
                  <p className="text-xs text-slate-400">
                    Try searching &ldquo;photo&rdquo;, &ldquo;privacy&rdquo;, &ldquo;OTP&rdquo;, or &ldquo;receipt&rdquo;.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsHelpdeskOpen(true)}
                    className="mt-2 px-5 py-2.5 rounded-full bg-[#d91b5c] text-white text-xs font-bold cursor-pointer"
                  >
                    Connect with Advisor
                  </button>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
                  {searchResults.map((item) => {
                    const isExpanded = expandedTopicId === item.id;
                    return (
                      <div key={item.id} className="p-4">
                        <button
                          type="button"
                          onClick={() => setExpandedTopicId(isExpanded ? null : item.id)}
                          className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
                        >
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#d91b5c] block mb-0.5">
                              {item.categoryTitle}
                            </span>
                            <span className="text-[13.5px] font-semibold text-slate-900 block">
                              {item.title}
                            </span>
                          </div>
                          <ChevronRight
                            size={17}
                            className={`text-slate-400 shrink-0 transition-transform ${
                              isExpanded ? 'rotate-90 text-[#d91b5c]' : ''
                            }`}
                          />
                        </button>
                        {isExpanded && (
                          <div className="pt-3 mt-3 border-t border-slate-100 space-y-3 text-xs text-slate-600 leading-relaxed">
                            <p>{item.solution}</p>
                            {item.actionText && (
                              <button
                                type="button"
                                onClick={() => handleActionClick(item.actionUrl)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FFF1F5] text-[#d91b5c] text-xs font-bold hover:bg-[#FFE3EC] transition cursor-pointer"
                              >
                                <span>{item.actionText}</span>
                                <ArrowRight size={13} />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : selectedCategory ? (
            /* CATEGORY DETAIL VIEW */
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
                {selectedCategory.topics.map((topic) => {
                  const isExpanded = expandedTopicId === topic.id;
                  return (
                    <div key={topic.id} className="p-4">
                      <button
                        type="button"
                        onClick={() => setExpandedTopicId(isExpanded ? null : topic.id)}
                        className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
                      >
                        <span className="text-[13.5px] font-semibold text-slate-900">
                          {topic.title}
                        </span>
                        <ChevronRight
                          size={17}
                          className={`text-slate-400 shrink-0 transition-transform ${
                            isExpanded ? 'rotate-90 text-[#d91b5c]' : ''
                          }`}
                        />
                      </button>

                      {isExpanded && (
                        <div className="pt-3 mt-3 border-t border-slate-100 space-y-3 text-xs text-slate-600 leading-relaxed">
                          <p>{topic.solution}</p>
                          {topic.actionText && (
                            <button
                              type="button"
                              onClick={() => handleActionClick(topic.actionUrl)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#FFF1F5] hover:bg-[#FFE3EC] text-[#d91b5c] text-xs font-bold transition cursor-pointer"
                            >
                              <span>{topic.actionText}</span>
                              <ArrowRight size={13} />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-[13px] font-bold text-slate-900">Need personal assistance?</h4>
                  <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                    Our dedicated care desk is happy to help.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsHelpdeskOpen(true)}
                  className="px-4 py-2 rounded-full bg-[#d91b5c] hover:bg-[#b8164d] text-white text-xs font-bold cursor-pointer shrink-0 transition"
                >
                  Contact
                </button>
              </div>
            </div>
          ) : (
            /* PURE WHITE MAIN MEMBER CARE HUB */
            <>
              {/* Quick Direct Channels */}
              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href="https://wa.me/918679077002?text=Assalamu%20Alaikum%20Nikah%20Qubool%20Member%20Care%2C%20I%20need%20help%20with%20my%20account."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-3.5 rounded-2xl bg-white border border-slate-200/80 hover:border-emerald-300 transition flex items-center gap-3 group"
                >
                  <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <MessageCircle size={17} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-slate-900 block truncate">
                      WhatsApp Desk
                    </span>
                    <span className="text-[10.5px] text-slate-400 font-medium block truncate">
                      Quick replies
                    </span>
                  </div>
                </a>

                <a
                  href="tel:+918679077002"
                  className="p-3.5 rounded-2xl bg-white border border-slate-200/80 hover:border-rose-300 transition flex items-center gap-3 group"
                >
                  <div className="w-9 h-9 rounded-full bg-rose-50 text-[#d91b5c] flex items-center justify-center shrink-0">
                    <Phone size={17} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-slate-900 block truncate">
                      Call Helpline
                    </span>
                    <span className="text-[10.5px] text-slate-400 font-medium block truncate">
                      10 AM â€“ 7 PM IST
                    </span>
                  </div>
                </a>
              </div>

              {/* Clean Divided Categories List */}
              <div className="space-y-2">
                <h2 className="text-[13px] font-bold text-slate-500 px-0.5">Browse by Topic</h2>
                <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
                  {SUPPORT_CATEGORIES.map((cat) => {
                    const Icon = cat.icon;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setSelectedCategory(cat);
                          setExpandedTopicId(null);
                        }}
                        className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors cursor-pointer group text-left"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-slate-50 border border-slate-100 text-slate-700 group-hover:bg-rose-50 group-hover:text-[#d91b5c] group-hover:border-rose-100 flex items-center justify-center shrink-0 transition-colors">
                            <Icon size={17} />
                          </div>
                          <div className="min-w-0">
                            <span className="text-[14px] font-semibold text-slate-900 block truncate group-hover:text-[#d91b5c] transition-colors">
                              {cat.title}
                            </span>
                            <span className="text-[11px] text-slate-400 font-medium block truncate mt-0.5">
                              {cat.tagline}
                            </span>
                          </div>
                        </div>
                        <ChevronRight
                          size={17}
                          className="text-slate-400 group-hover:text-[#d91b5c] group-hover:translate-x-0.5 transition-all shrink-0"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Clean Pure-White Guides */}
              <div className="space-y-2">
                <h2 className="text-[13px] font-bold text-slate-500 px-0.5">
                  Nikah Qubool Guides
                </h2>
                <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
                  {NIKAH_GUIDES.map((guide) => {
                    const Icon = guide.icon;
                    return (
                      <button
                        key={guide.id}
                        type="button"
                        onClick={() => router.push(guide.url)}
                        className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors cursor-pointer group text-left"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Icon
                            size={16}
                            className="text-slate-500 group-hover:text-[#d91b5c] shrink-0 transition-colors"
                          />
                          <div className="min-w-0">
                            <span className="text-[13.5px] font-semibold text-slate-800 block truncate">
                              {guide.title}
                            </span>
                            <span className="text-[11px] text-slate-400 font-medium block truncate">
                              {guide.tagline}
                            </span>
                          </div>
                        </div>
                        <ChevronRight size={16} className="text-slate-300 shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* PURE WHITE ADVISOR CONTACT SHEET */}
      <AnimatePresence>
        {isHelpdeskOpen && (
          <div className="fixed inset-0 z-[10000] flex flex-col justify-end bg-black/50 backdrop-blur-xs">
            <div className="absolute inset-0 -z-10" onClick={() => setIsHelpdeskOpen(false)} />

            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="bg-white rounded-t-[28px] w-full max-w-[480px] mx-auto p-5 sm:p-6 shadow-2xl space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Nikah Qubool Member Care</h3>
                  <p className="text-xs text-slate-400 font-medium mt-0.5">
                    Reach our relationship advisors directly
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsHelpdeskOpen(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
                <a
                  href="https://wa.me/918679077002?text=Assalamu%20Alaikum%20Nikah%20Qubool%20Member%20Care%2C%20I%20need%20help%20with%20my%20account."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 transition"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <MessageCircle size={17} />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">WhatsApp Advisory</span>
                      <span className="text-[11px] text-slate-400 block">+91 86790 77002</span>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-slate-400" />
                </a>

                <a
                  href="tel:+918679077002"
                  className="px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 transition"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-rose-50 text-[#d91b5c] flex items-center justify-center">
                      <Phone size={17} />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">Direct Helpline</span>
                      <span className="text-[11px] text-slate-400 block">Mon â€“ Sat, 10 AM â€“ 7 PM IST</span>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-slate-400" />
                </a>

                <a
                  href="mailto:support@nikahqubool.in?subject=Nikah%20Qubool%20Member%20Support"
                  className="px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 transition"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center">
                      <Mail size={17} />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">Email Support</span>
                      <span className="text-[11px] text-slate-400 block">support@nikahqubool.in &bull; info@nikahqubool.in</span>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-slate-400" />
                </a>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      </div>
    </DesktopAccountShell>
  );
}
