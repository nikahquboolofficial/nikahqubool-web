"use client";

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  User,
  Edit3,
  Camera,
  SlidersHorizontal,
  Lock,
  ShieldCheck,
  Crown,
  CreditCard,
  HelpCircle,
  Settings,
  LogOut,
  BadgeCheck,
  Copy,
  Check,
  ChevronRight,
} from 'lucide-react';
import { toast } from 'sonner';
import { getOptimizedImageUrl, DEFAULT_FEMALE_AVATAR } from '@/lib/imageUtils';
import { clearAuthCookies, getStoredUserPhoto } from '@/lib/auth';
import { confirmLogout } from '@/components/ConfirmActionSheet';
import { getClientSubscriptionStatus } from '@/lib/subscriptionUtils';

interface DesktopAccountShellProps {
  children: React.ReactNode;
  sectionTitle: string;
  sectionSubtitle?: string;
}

function DesktopAccountShellInner({
  children,
  sectionTitle,
  sectionSubtitle,
}: DesktopAccountShellProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const currentTab = searchParams?.get('tab') || '';

  const [mounted, setMounted] = useState(false);
  const [memberName, setMemberName] = useState('Member Profile');
  const [memberPhoto, setMemberPhoto] = useState(DEFAULT_FEMALE_AVATAR);
  const [memberId, setMemberId] = useState('NQ000001');
  const [isVerified, setIsVerified] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  const [planName, setPlanName] = useState('Free Member');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setMounted(true);
    const hydrate = () => {
      if (typeof window === 'undefined') return;
      try {
        const raw =
          localStorage.getItem('cached_profile_details') ||
          localStorage.getItem('user_details') ||
          localStorage.getItem('user_session');
        if (raw) {
          const parsed = JSON.parse(raw);
          const p = parsed?.profile || parsed?.Profile || parsed;
          if (p) {
            const name = p.fullName || p.FullName || 'Member Profile';
            const uid = Number(p.userId || p.UserId || 1);
            const rawPhoto =
              p.mainPhotoUrl || p.photoUrl || p.PhotoUrl || p.mainPhoto || p.photo;
            const hasReal = Boolean(
              rawPhoto &&
                rawPhoto !== '/placeholder.png' &&
                !String(rawPhoto).includes('default')
            );
            setMemberName(name);
            setMemberId(p.memberId || p.MemberId || `NQ${(8800000 + uid).toString()}`);
            setMemberPhoto(
              hasReal
                ? getOptimizedImageUrl(rawPhoto, uid, p.gender)
                : getStoredUserPhoto()
            );
            const vStatus = String(
              p.verificationStatus ?? p.VerificationStatus ?? ''
            ).toLowerCase();
            setIsVerified(
              Boolean(
                p.isVerified ??
                  p.IsVerified ??
                  p.is_verified ??
                  (vStatus === 'verified' || vStatus === 'approved')
              )
            );
          }
        }
        const sub = getClientSubscriptionStatus();
        setIsPaid(Boolean(sub?.isPaid));
        setPlanName(sub?.isPaid ? sub.planName || 'VIP Member' : 'Free Member');
      } catch {}
    };

    hydrate();
    window.addEventListener('user_photo_updated', hydrate);
    window.addEventListener('subscription_updated', hydrate);
    window.addEventListener('user_details_updated', hydrate);
    return () => {
      window.removeEventListener('user_photo_updated', hydrate);
      window.removeEventListener('subscription_updated', hydrate);
      window.removeEventListener('user_details_updated', hydrate);
    };
  }, [pathname]);

  const handleCopyId = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(memberId);
      setCopied(true);
      toast.success(`Member ID ${memberId} copied!`, { id: 'nq-toast' });
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleLogout = async () => {
    const ok = await confirmLogout();
    if (!ok) return;
    clearAuthCookies();
    if (typeof window !== 'undefined') {
      window.location.href = '/';
    } else {
      router.push('/');
    }
  };

  const navItems = [
    {
      label: 'Profile Overview',
      href: '/dashboard/my-profile',
      icon: User,
      active: pathname === '/dashboard/my-profile',
    },
    {
      label: 'Edit Biodata',
      href: '/dashboard/edit-profile',
      icon: Edit3,
      active: pathname === '/dashboard/edit-profile',
    },
    {
      label: 'Photo Album',
      href: '/dashboard/gallery',
      icon: Camera,
      active: pathname === '/dashboard/gallery',
    },
    {
      label: 'Ideal Partner Criteria',
      href: '/dashboard/settings?tab=preferences',
      icon: SlidersHorizontal,
      active: pathname === '/dashboard/settings' && currentTab === 'preferences',
    },
    {
      label: 'Privacy & Safety',
      href: '/dashboard/settings?tab=privacy',
      icon: Lock,
      active:
        pathname === '/dashboard/settings' &&
        (currentTab === 'privacy' || currentTab.startsWith('privacy-')),
    },
    {
      label: 'Identity & Trust Badge',
      href: '/dashboard/verification',
      icon: ShieldCheck,
      active: pathname === '/dashboard/verification',
    },
    {
      label: 'VIP Membership Plans',
      href: '/dashboard/membership',
      icon: Crown,
      active: pathname === '/dashboard/membership',
    },
    {
      label: 'Billing & Receipts',
      href: '/dashboard/payment-info',
      icon: CreditCard,
      active: pathname === '/dashboard/payment-info',
    },
    {
      label: 'Member Care & Help',
      href: '/dashboard/support',
      icon: HelpCircle,
      active: pathname === '/dashboard/support',
    },
    {
      label: 'Account & Preferences',
      href: '/dashboard/settings',
      icon: Settings,
      active:
        pathname === '/dashboard/settings' &&
        currentTab !== 'preferences' &&
        currentTab !== 'privacy' &&
        !currentTab.startsWith('privacy-'),
    },
  ];

  return (
    <div className="min-h-screen bg-white lg:bg-[#F9F8FA]">
      {/* Desktop Full-Width Account Portal Shell; Mobile renders children 100% untouched */}
      <div className="lg:max-w-[1260px] lg:mx-auto lg:px-6 lg:pt-[76px] lg:pb-12 lg:grid lg:grid-cols-12 lg:gap-7 lg:items-start">
        {/* LEFT PERSISTENT DESKTOP ACCOUNT SIDEBAR (HIDDEN ON MOBILE) */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-[76px] space-y-4">
          {/* Compact Member Identity Card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] p-4">
            <div className="flex items-center gap-3">
              <Link
                prefetch={false}
                href="/dashboard/gallery"
                className="w-14 h-16 rounded-2xl overflow-hidden border-2 border-rose-200 shrink-0 bg-slate-100 block hover:opacity-95 transition"
                title="Manage Photo Album"
              >
                <img
                  src={mounted ? memberPhoto : DEFAULT_FEMALE_AVATAR}
                  alt={memberName}
                  className="w-full h-full object-cover object-top"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = DEFAULT_FEMALE_AVATAR;
                  }}
                />
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <span className="text-sm font-bold text-slate-900 truncate">
                    {mounted ? memberName : 'Member Profile'}
                  </span>
                  {mounted && isVerified && (
                    <BadgeCheck size={15} className="fill-[#0284C7] text-white shrink-0" />
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleCopyId}
                  className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-slate-500 hover:text-[#d91b5c] cursor-pointer transition"
                  title="Copy Member ID"
                >
                  <span>{mounted ? memberId : 'NQ...'}</span>
                  {copied ? (
                    <Check size={11} className="text-emerald-600" />
                  ) : (
                    <Copy size={11} />
                  )}
                </button>

                <div className="mt-1.5">
                  {mounted && isPaid ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                      <Crown size={10} className="fill-amber-400 text-amber-500" />
                      <span>{planName}</span>
                    </span>
                  ) : (
                    <Link
                      prefetch={false}
                      href="/dashboard/membership"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-[#d91b5c] text-[10px] font-bold hover:bg-rose-100 transition"
                    >
                      <Crown size={10} />
                      <span>Upgrade VIP</span>
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Account Navigation Menu */}
          <nav className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] p-2 space-y-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  prefetch={false}
                  href={item.href}
                  className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-[13px] transition-all ${
                    item.active
                      ? 'bg-[#FFF1F5] text-[#d91b5c] font-bold'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      size={16}
                      className={item.active ? 'text-[#d91b5c] shrink-0' : 'text-slate-400 shrink-0'}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.active && <ChevronRight size={14} className="text-[#d91b5c] shrink-0" />}
                </Link>
              );
            })}

            <div className="pt-1.5 mt-1.5 border-t border-slate-100">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-semibold text-rose-600 hover:bg-rose-50/70 transition cursor-pointer text-left"
              >
                <LogOut size={16} className="shrink-0" />
                <span>Logout Account</span>
              </button>
            </div>
          </nav>
        </aside>

        {/* RIGHT WIDE WEBSITE CONTENT AREA (ON MOBILE: FULL-BLEED DIRECT CHILDREN) */}
        <div className="lg:col-span-9 min-w-0">
          {/* Desktop Breadcrumb & Section Title Bar (Hidden on Mobile) */}
          <div className="hidden lg:flex items-center justify-between bg-white rounded-2xl border border-slate-200/80 px-6 py-4 mb-5 shadow-[0_2px_10px_rgba(15,23,42,0.025)]">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400 mb-0.5">
                <Link prefetch={false} href="/dashboard" className="hover:text-[#d91b5c] transition">
                  Home
                </Link>
                <span>/</span>
                <Link prefetch={false} href="/dashboard/my-profile" className="hover:text-[#d91b5c] transition">
                  My Account
                </Link>
                {sectionTitle !== 'Profile Overview' && (
                  <>
                    <span>/</span>
                    <span className="text-slate-600 font-semibold">{sectionTitle}</span>
                  </>
                )}
              </div>
              <h1 className="text-lg font-bold text-slate-900 tracking-tight">{sectionTitle}</h1>
              {sectionSubtitle && (
                <p className="text-xs text-slate-500 mt-0.5">{sectionSubtitle}</p>
              )}
            </div>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}

export default function DesktopAccountShell(props: DesktopAccountShellProps) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white lg:bg-[#F9F8FA]">{props.children}</div>}>
      <DesktopAccountShellInner {...props} />
    </Suspense>
  );
}
