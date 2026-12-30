"use client";

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Edit3, CheckCircle2, BadgeCheck, ChevronRight, Crown, Settings, 
  CreditCard, HelpCircle, Camera, Lock, ShieldCheck,
  LogOut, Loader2, Sparkles, Check, Eye, Copy,
  SlidersHorizontal, HeartHandshake
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast, Toaster } from 'sonner';
import { 
  fetchActiveSubscriptionApi, 
  fetchMasterDataApi,
  fetchProfileDetailsApi, 
  updatePhotoPrivacyApiCall,
  MasterOption
} from '@/lib/api';
import { getOptimizedImageUrl, getFallbackPhoto, DEFAULT_FEMALE_AVATAR } from '@/lib/imageUtils';
import { getAuthToken, getStoredUserPhoto, clearAuthCookies } from '@/lib/auth';
import DesktopAccountShell from '@/components/layout/dashboard/DesktopAccountShell';
import { showWebToast } from '@/components/IosDynamicToast';
import { confirmLogout } from '@/components/ConfirmActionSheet';
import { ProfileStatusIcons } from '@/components/common/ProfileBadges';

// 🧮 100% REAL PROFILE COMPLETION CALCULATION
export const calculateRealProfileCompletion = (p: any): number => {
  if (!p) return 50;

  const apiScore = Number(p.profileCompletionScore ?? p.ProfileCompletionScore ?? 0);
  if (apiScore > 0) {
    return Math.min(100, Math.max(50, apiScore));
  }

  let score = 50;

  // 1. Photos (+20%)
  const rawPhoto = p.mainPhotoUrl || p.photoUrl || p.PhotoUrl || p.mainPhoto || p.photo;
  const hasPhoto = Boolean(rawPhoto && !String(rawPhoto).includes('placeholder') && !String(rawPhoto).includes('default') && String(rawPhoto).trim().length > 0);
  if (hasPhoto) score += 20;

  // 2. Family Details (+10%)
  const hasFamily = Boolean(
    Number(p.familyType || p.FamilyType) > 0 ||
    Number(p.fatherOccupationId || p.FatherOccupationId) > 0 ||
    (p.fatherOccupation && String(p.fatherOccupation).trim().length > 0 && String(p.fatherOccupation) !== 'None') ||
    (p.nativeLocation && String(p.nativeLocation).trim().length > 0) ||
    (Array.isArray(p.completedSections) && p.completedSections.includes('family'))
  );
  if (hasFamily) score += 10;

  // 3. Religious Details (+5%)
  const hasReligious = Boolean(
    Number(p.namazHabitId || p.NamazHabitId) > 0 ||
    (p.namazHabit && String(p.namazHabit).trim().length > 0) ||
    Number(p.quranReadingId || p.QuranReadingId) > 0 ||
    (p.quranReading && String(p.quranReading).trim().length > 0) ||
    (Array.isArray(p.completedSections) && p.completedSections.includes('religious'))
  );
  if (hasReligious) score += 5;

  // 4. Lifestyle & Interests (+10%)
  const hasLifestyle = Boolean(
    Number(p.dietTypeId || p.DietTypeId) > 0 ||
    (p.dietType && String(p.dietType).trim().length > 0) ||
    (p.hobbies && String(p.hobbies).trim().length > 0) ||
    (p.music && String(p.music).trim().length > 0) ||
    (p.sports && String(p.sports).trim().length > 0) ||
    (p.languagesKnown && String(p.languagesKnown).trim().length > 0) ||
    (Array.isArray(p.completedSections) && p.completedSections.includes('lifestyle'))
  );
  if (hasLifestyle) score += 10;

  // 5. Other Details (+5%)
  const hasOther = Boolean(
    (p.aboutMe && String(p.aboutMe).trim().length > 0) ||
    (p.collegeName && String(p.collegeName).trim().length > 0) ||
    Number(p.disabilityId || p.DisabilityId) > 0 ||
    (p.whatsAppNumber && String(p.whatsAppNumber).trim().length > 0) ||
    (Array.isArray(p.completedSections) && p.completedSections.includes('other'))
  );
  if (hasOther) score += 5;

  return Math.min(100, Math.max(50, score));
};

export default function MyProfilePage() {
  const router = useRouter();

  useEffect(() => {
    router.prefetch('/dashboard/edit-profile');
    router.prefetch('/dashboard/gallery');
    router.prefetch('/dashboard/membership');
    router.prefetch('/dashboard/settings');
    router.prefetch('/dashboard/payment-info');
    router.prefetch('/dashboard/support');
  }, [router]);

  const [profileData, setProfileData] = useState<any>(null);
  const [activePlan, setActivePlan] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [isPhotoLoaded, setIsPhotoLoaded] = useState<boolean>(false);
  const [mounted, setMounted] = useState(false);

  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);
  const [selectedPrivacy, setSelectedPrivacy] = useState<string>('All Members');
  const [privacyOptions, setPrivacyOptions] = useState<MasterOption[]>([]);
  const [savingPrivacy, setSavingPrivacy] = useState(false);

  useEffect(() => {
    fetchMasterDataApi('PHOTO_PRIVACY').then((opts) => {
      if (opts && opts.length > 0) setPrivacyOptions(opts);
    });
  }, []);

  const getToken = useCallback(() => getAuthToken(), []);

  // ⚡ INSTANT 0ms HYDRATION FROM LOCAL CACHE
  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      sessionStorage.setItem("last_browse_page", "/dashboard/my-profile");
      const cached = localStorage.getItem("cached_profile_details") || localStorage.getItem("user_details");
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          const p = parsed.profile || parsed.Profile || parsed;
          if (p && typeof p === "object") {
            setProfileData(p);
          }
        } catch (e) {}
      }

      const storedSub = localStorage.getItem("active_subscription");
      if (storedSub) {
        try {
          setActivePlan(JSON.parse(storedSub));
        } catch {}
      }
    }
  }, []);

  const loadMyProfile = useCallback(async () => {
    const token = getToken();
    if (!token) {
      router.push('/');
      return;
    }

    let userId = 0;
    if (typeof window !== "undefined") {
      const storedUser = localStorage.getItem("user_details");
      if (storedUser) {
        try {
          const parsed = JSON.parse(storedUser);
          userId = parsed.userId || parsed.UserId || parsed.id;
        } catch (e) {}
      }
    }

    if (!profileData && typeof window !== "undefined" && !localStorage.getItem("cached_profile_details") && !localStorage.getItem("user_details")) {
      setLoading(true);
    }

    try {
      const [profileRes, subRes] = await Promise.all([
        fetchProfileDetailsApi(userId > 0 ? userId : 0, token),
        fetchActiveSubscriptionApi(token)
      ]);

      if (profileRes.success && profileRes.data) {
        const p = profileRes.data.profile || profileRes.data.Profile || profileRes.data;
        setProfileData(p);
        setSelectedPrivacy(p.photoPrivacy || p.PhotoPrivacy || 'All Members');
        if (typeof window !== "undefined") {
          localStorage.setItem("cached_profile_details", JSON.stringify(p));
        }
      }

      if (subRes.success && subRes.data) {
        setActivePlan(subRes.data);
      }
    } catch (err) {
      console.error("Failed to load profile details", err);
    } finally {
      setLoading(false);
    }
  }, [getToken, router]);

  useEffect(() => {
    loadMyProfile();
  }, [loadMyProfile]);

  useEffect(() => {
    const handlePhotoUpdated = (e: any) => {
      const newPhoto = e?.detail?.photoUrl !== undefined ? e.detail.photoUrl : getStoredUserPhoto();
      setProfileData((prev: any) => ({
        ...prev,
        mainPhotoUrl: newPhoto,
        photoUrl: newPhoto,
        PhotoUrl: newPhoto,
        mainPhoto: newPhoto,
        photo: newPhoto
      }));
      loadMyProfile();
    };

    const handleSubUpdated = () => {
      loadMyProfile();
    };

    if (typeof window !== "undefined") {
      window.addEventListener("user_photo_updated", handlePhotoUpdated);
      window.addEventListener("subscription_updated", handleSubUpdated);
      window.addEventListener("user_details_updated", handleSubUpdated);
      return () => {
        window.removeEventListener("user_photo_updated", handlePhotoUpdated);
        window.removeEventListener("subscription_updated", handleSubUpdated);
        window.removeEventListener("user_details_updated", handleSubUpdated);
      };
    }
  }, [loadMyProfile]);

  const handleSavePrivacy = async (privacyOption: string) => {
    const token = getToken();
    if (!token) {
      toast.error("Please login again to update privacy.", { id: 'nq-toast' });
      return;
    }
    setSavingPrivacy(true);
    const res = await updatePhotoPrivacyApiCall(privacyOption, token);
    setSavingPrivacy(false);
    if (res.success) {
      const savedText = res.data?.photoPrivacy || privacyOption;
      const savedId = res.data?.photoPrivacyId;
      setSelectedPrivacy(savedText);
      setProfileData((prev: any) => prev ? ({
        ...prev,
        photoPrivacy: savedText,
        photoPrivacyDisplayName: savedText,
        ...(savedId ? { photoPrivacyId: savedId } : {})
      }) : prev);
      if (typeof window !== 'undefined') {
        try {
          const cached = localStorage.getItem('cached_profile_details');
          if (cached) {
            const parsed = JSON.parse(cached);
            const target = parsed.profile || parsed.Profile || parsed;
            if (target && typeof target === 'object') {
              target.photoPrivacy = savedText;
              target.photoPrivacyDisplayName = savedText;
              if (savedId) target.photoPrivacyId = savedId;
              localStorage.setItem('cached_profile_details', JSON.stringify(parsed));
            }
          }
        } catch {}
      }
      toast.success("Photo privacy updated!", { id: 'nq-toast' });
      setIsPrivacyModalOpen(false);
    } else {
      toast.error(res.message || "Failed to update privacy.", { id: 'nq-toast' });
    }
  };

  const [copiedId, setCopiedId] = useState(false);

  const handleCopyMemberId = (id: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(id);
      setCopiedId(true);
      toast.success(`Member ID ${id} copied!`, { id: 'nq-toast' });
      setTimeout(() => setCopiedId(false), 1800);
    }
  };

  const handleLogout = async () => {
    const ok = await confirmLogout();
    if (!ok) return;
    clearAuthCookies();
    if (typeof window !== "undefined") {
      window.location.href = '/';
    } else {
      router.push('/');
    }
  };

  // Calculations
  const rawPhoto = profileData?.mainPhotoUrl || profileData?.photoUrl || profileData?.PhotoUrl || profileData?.mainPhoto || profileData?.photo;
  const hasRealPhoto = Boolean(rawPhoto && rawPhoto !== '/placeholder.png' && !String(rawPhoto).includes('default') && !String(rawPhoto).startsWith('data:image'));
  const ownGender = profileData?.gender || profileData?.Gender || '';
  const storedPhoto = mounted ? getStoredUserPhoto() : '';
  const hasStoredReal = Boolean(storedPhoto && !storedPhoto.includes('default-female') && !storedPhoto.includes('default-male') && !storedPhoto.includes('placeholder'));
  const photo = hasRealPhoto
    ? getOptimizedImageUrl(rawPhoto, profileData?.userId || 1, ownGender)
    : (hasStoredReal ? storedPhoto : getFallbackPhoto(ownGender || 'Female'));
  const fullName = profileData?.fullName || 'Member Profile';
  const rawVerifStatus = String(
    profileData?.verificationStatus ??
    profileData?.VerificationStatus ??
    profileData?.govtIdStatus ??
    profileData?.GovtIdStatus ??
    ''
  ).trim().toLowerCase();
  const isVerified = Boolean(
    profileData?.isVerified ??
    profileData?.IsVerified ??
    profileData?.is_verified ??
    profileData?.isProfileVerified ??
    (rawVerifStatus === 'verified' || rawVerifStatus === 'approved')
  );
  
  // Real percentage calculation
  const profileCompletion = calculateRealProfileCompletion(profileData);
  const isIncomplete = profileCompletion < 100;

  // Member ID generation
  const userIdNum = Number(profileData?.userId || profileData?.UserId || 1);
  const memberId = profileData?.memberId || profileData?.MemberId || `NQ${(8800000 + userIdNum).toString()}`;

  // Plan & Expiry (ONLY show "Plan Expired" if user actually purchased a subscription in the past!)
  const rawExpiry = activePlan?.expiresAt || activePlan?.ExpiresAt || activePlan?.expiryDate || activePlan?.ExpiryDate || profileData?.planExpiryDate || profileData?.PlanExpiryDate;
  const hasPreviousPlan = Boolean(
    rawExpiry ||
    Number(activePlan?.userSubId ?? activePlan?.UserSubId ?? 0) > 0 ||
    activePlan?.hasPreviousPlan === true ||
    activePlan?.HasPreviousPlan === true
  );

  const isExpired = hasPreviousPlan && Boolean(
    activePlan?.isExpired ?? activePlan?.IsExpired ?? profileData?.isPlanExpired ?? profileData?.IsPlanExpired ??
    (mounted && rawExpiry ? new Date(rawExpiry).getTime() < Date.now() : false)
  );

  const rawPlanName = activePlan?.planName || activePlan?.PlanName || profileData?.planName || profileData?.PlanName || '';
  const isPaid = !isExpired && Boolean(
    activePlan?.isPaid ?? activePlan?.IsPaid ?? 
    activePlan?.isActive ?? activePlan?.IsActive ?? 
    profileData?.isPaid ?? profileData?.IsPaid ?? 
    profileData?.isPremium ?? profileData?.IsPremium ??
    (rawPlanName && !rawPlanName.toLowerCase().includes('free'))
  );
  const planName = rawPlanName || (isPaid ? "VIP Member" : "Free Member");
  
  const formatExpiry = (exp: any) => {
    if (!exp) return "";
    try {
      const d = new Date(exp);
      if (isNaN(d.getTime())) return "";
      return `Valid till ${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`;
    } catch {
      return "";
    }
  };
  const displayExpiry = formatExpiry(rawExpiry);

  // SVG circular completion calculation
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (profileCompletion / 100) * circumference;

  const goToGallery = () => {
    if (typeof window !== "undefined") sessionStorage.setItem('gallery_return_url', '/dashboard/my-profile');
    router.push('/dashboard/gallery');
  };

  if (loading && !profileData) {
    return (
      <DesktopAccountShell
        sectionTitle="Profile Overview"
        sectionSubtitle="Manage your biodata, photo visibility, verification badge, and membership plan"
      >
        <div className="min-h-screen lg:min-h-0 bg-[#FAF9FB] lg:bg-transparent pb-28 lg:pb-0 pt-14 lg:pt-0">
          <div className="max-w-xl lg:max-w-none mx-auto px-4 sm:px-6 lg:px-0 space-y-4">
            <div className="bg-white rounded-[24px] border border-slate-100 p-6 flex flex-col items-center gap-3">
              <div className="w-28 h-28 rounded-full shimmer-apple" />
              <div className="w-40 h-5 rounded-lg shimmer-apple" />
              <div className="w-28 h-3.5 rounded-md shimmer-apple" />
              <div className="w-full h-12 rounded-2xl shimmer-apple mt-2" />
            </div>
            <div className="w-36 h-3 rounded-md shimmer-apple ml-2" />
            <div className="w-full h-64 rounded-[20px] shimmer-apple" />
            <div className="w-40 h-3 rounded-md shimmer-apple ml-2" />
            <div className="w-full h-52 rounded-[20px] shimmer-apple" />
          </div>
        </div>
      </DesktopAccountShell>
    );
  }

  return (
    <DesktopAccountShell
      sectionTitle="Profile Overview"
      sectionSubtitle="Manage your biodata, photo visibility, verification badge, and membership plan"
    >
      <div className="min-h-screen lg:min-h-0 bg-[#FAF9FB] lg:bg-transparent font-sans text-slate-900 pb-28 lg:pb-0 pt-0 selection:bg-[#E21E5B] selection:text-white nq-page-enter">

        {/* TOP BAR (100% MOBILE-ONLY FIXED HEADER) */}
        <div className="lg:hidden fixed top-0 inset-x-0 z-40 bg-white py-3 px-4 sm:px-6 border-b border-slate-100 shadow-[0_1px_3px_rgba(0,0,0,0.02)]">
          <div className="max-w-xl mx-auto flex items-center justify-between">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              My Profile
            </h1>

            <button
              type="button"
              onClick={() => {
                handleCopyMemberId(memberId);
              }}
              className="flex items-center gap-1.5 px-3 py-1 bg-slate-50 hover:bg-slate-100 border border-slate-200/90 rounded-full text-xs font-bold text-slate-700 active:scale-95 transition-all cursor-pointer shadow-2xs"
              title="Click to copy Member ID"
            >
              <span>ID: <strong className="text-slate-900 font-extrabold">{memberId}</strong></span>
              {copiedId ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} className="text-slate-500" />}
            </button>
          </div>
        </div>

        <div className="max-w-xl lg:max-w-none mx-auto px-4 sm:px-6 lg:px-0 pt-14 lg:pt-0 space-y-4 lg:space-y-5">

        {/* 1. LUXURY EDITORIAL PROFILE HERO CARD */}
        <div className="bg-white rounded-[28px] shadow-[0_8px_32px_rgba(15,23,42,0.055)] border border-slate-200/75 overflow-hidden relative">
          {/* Soft Blush-Pearl Top Arch Header Strip */}
          <div className="relative h-24 bg-gradient-to-br from-[#FFF0F5] via-[#FFF8FA] to-[#FFFBF2] px-4 pt-3.5 flex items-start justify-between overflow-hidden">
            {/* Subtle decorative soft glows */}
            <div className="absolute -top-10 -left-10 w-36 h-36 rounded-full bg-rose-200/35 blur-2xl pointer-events-none" />
            <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full bg-amber-200/30 blur-2xl pointer-events-none" />

            {/* Top-Left: Completion Status Pill (Clickable ONLY if incomplete!) */}
            {isIncomplete ? (
              <button
                type="button"
                onClick={() => router.push('/dashboard/edit-profile')}
                className="relative z-10 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 hover:bg-white border border-rose-200 text-[#E21E5B] text-[11px] font-bold shadow-2xs transition cursor-pointer"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#E21E5B] animate-pulse" />
                <span>{profileCompletion}% &bull; Complete Now</span>
              </button>
            ) : (
              <span className="relative z-10 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/90 border border-emerald-200/80 text-emerald-700 text-[11px] font-bold shadow-2xs select-none cursor-default">
                <Check size={12} className="stroke-[3]" />
                <span>100% Completed</span>
              </span>
            )}

            {/* Top-Right: VIP / Free Tier Glass Pill */}
            {isPaid ? (
              <span className="relative z-10 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 border border-amber-200/90 text-amber-900 text-[11px] font-extrabold shadow-2xs select-none">
                <Crown size={12} className="fill-amber-400 text-amber-500" />
                <span>{planName}</span>
              </span>
            ) : isExpired ? (
              <Link
                prefetch={false}
                href="/dashboard/membership"
                className="relative z-10 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-[#E21E5B] text-[11px] font-extrabold shadow-2xs hover:bg-rose-100 transition"
              >
                <span>Renew VIP</span>
              </Link>
            ) : (
              <Link
                prefetch={false}
                href="/dashboard/membership"
                className="relative z-10 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/90 border border-slate-200/80 text-slate-700 hover:text-[#E21E5B] text-[11px] font-bold shadow-2xs transition"
              >
                <span>Free Plan</span>
              </Link>
            )}
          </div>

          {/* Center Floating Portrait + Member Identity */}
          <div className="px-5 pb-5 text-center relative">
            {/* Overlapping Rounded-Square Portrait Frame */}
            <div className="relative w-[112px] h-[122px] mx-auto -mt-14 mb-3">
              <div
                onClick={goToGallery}
                title="Click to manage photos"
                className="w-full h-full rounded-[28px] p-[3px] bg-gradient-to-br from-[#E21E5B] via-[#F43F5E] to-[#FDA4AF] shadow-[0_12px_30px_rgba(226,30,91,0.18)] cursor-pointer group transition-transform duration-300 hover:scale-[1.02]"
              >
                <div className="w-full h-full rounded-[25px] bg-white p-[3px]">
                  <div className="relative w-full h-full rounded-[22px] overflow-hidden bg-slate-100">
                    {hasRealPhoto && !isPhotoLoaded && (
                      <div className="absolute inset-0 bg-slate-200 animate-pulse flex items-center justify-center z-10">
                        <Loader2 size={22} className="animate-spin text-slate-400" />
                      </div>
                    )}
                    <img
                      src={photo}
                      alt={fullName}
                      onLoad={() => setIsPhotoLoaded(true)}
                      className={`w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105 ${hasRealPhoto && !isPhotoLoaded ? 'opacity-0' : 'opacity-100'}`}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = getFallbackPhoto(profileData?.gender || profileData?.Gender || 'Female');
                        setIsPhotoLoaded(true);
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Sleek Camera Squircle Action Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goToGallery();
                }}
                className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-xl bg-slate-900 hover:bg-[#E21E5B] text-white border-[2.5px] border-white shadow-md flex items-center justify-center active:scale-95 transition-all cursor-pointer z-20"
                title="Manage Photos"
              >
                <Camera size={14} />
              </button>
            </div>

            {/* Name + Unified 3-Badge Strip (Crown, Boost Star, Insta Verified Seal) */}
            <div className="space-y-1.5">
              <h2 className="text-[19px] sm:text-[21px] font-extrabold tracking-tight text-slate-900 flex items-center justify-center gap-1.5 select-none cursor-default leading-tight min-w-0">
                <span className="truncate">{fullName}</span>
                <ProfileStatusIcons profile={profileData} isVerified={isVerified} isPremium={isPaid} size={19} />
              </h2>

              {/* Verified Trust Pill (when admin verified) */}
              {isVerified && (
                <div className="flex justify-center">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200/80 text-sky-700 text-[10.5px] font-bold select-none cursor-default">
                    <BadgeCheck size={13} className="fill-[#0284C7] text-white shrink-0" />
                    <span>Admin Verified Profile</span>
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Integrated 3-Column Clean Membership & Trust Strip */}
          <div className="grid grid-cols-3 divide-x divide-slate-100 border-t border-slate-100 bg-[#FCFBFC] px-2 py-3 text-center">
            <div className="px-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Plan
              </span>
              <span className="text-xs font-extrabold text-slate-900 mt-0.5 flex items-center justify-center gap-1 truncate">
                {isPaid ? (
                  <>
                    <Crown size={12} className="fill-amber-400 text-amber-500 shrink-0" />
                    <span className="truncate">{planName}</span>
                  </>
                ) : isExpired ? (
                  <span className="text-rose-600">Expired</span>
                ) : (
                  <span className="text-slate-600">Free</span>
                )}
              </span>
            </div>

            <div className="px-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                {isPaid ? 'Valid Till' : 'Upgrade'}
              </span>
              <span className="text-xs font-extrabold text-slate-900 mt-0.5 block truncate">
                {isPaid ? (
                  displayExpiry ? displayExpiry.replace(/^Valid till\s*/i, '') : 'Active'
                ) : (
                  <Link href="/dashboard/membership" className="text-[#E21E5B] hover:underline">
                    {isExpired ? 'Renew Now' : 'Go VIP'}
                  </Link>
                )}
              </span>
            </div>

            <div className="px-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Profile
              </span>
              {isIncomplete ? (
                <button
                  type="button"
                  onClick={() => router.push('/dashboard/edit-profile')}
                  className="text-xs font-extrabold text-[#E21E5B] hover:underline mt-0.5 cursor-pointer"
                >
                  {profileCompletion}% Edit
                </button>
              ) : (
                <span className="text-xs font-extrabold text-emerald-700 mt-0.5 block select-none cursor-default">
                  {isVerified ? 'Verified' : '100% Ready'}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 2. ORIGINAL NIKAH QUBOOL PRIVILEGED CIRCLE BANNER */}
        <Link
          href="/dashboard/membership"
          className="bg-gradient-to-r from-[#FFF5F8] via-white to-[#FFFBF2] hover:from-[#FFECF2] hover:to-[#FFF6E5] border border-rose-200/80 rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3 text-slate-900 transition-all shadow-[0_3px_14px_rgba(226,30,91,0.06)] group cursor-pointer block"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#E21E5B] to-[#C2185B] text-white flex items-center justify-center shrink-0 shadow-sm">
              <Crown size={18} className="fill-amber-300 text-amber-200" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#d91b5c] block">
                Nikah Qubool VIP
              </span>
              <span className="text-xs sm:text-[13px] font-extrabold text-slate-900 leading-snug block truncate">
                {isPaid
                  ? 'Get More Contact Numbers & Top Priority'
                  : 'See Phone Numbers & Chat Without Limits'}
              </span>
              <span className="text-[11px] font-medium text-slate-500 block truncate">
                {isPaid
                  ? `Upgrade from ${planName} for extra contacts & higher visibility`
                  : 'Unlock verified family numbers, private photos & VIP badge'}
              </span>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-white border border-rose-200 text-[#E21E5B] text-[11px] font-extrabold inline-flex items-center gap-0.5 shrink-0 group-hover:bg-[#E21E5B] group-hover:text-white group-hover:border-[#E21E5B] transition-colors">
            <span>{isPaid ? 'Upgrade' : 'Plans'}</span>
            <ChevronRight size={13} />
          </span>
        </Link>

        {/* 3. DESIGN 4: TWO GROUPED iOS SETTINGS CARDS (Monochrome Slate Circles + Instant Prefetch) */}
        <div className="space-y-4">
          <div>
            <p className="text-[10.5px] font-extrabold uppercase tracking-[0.09em] text-slate-400 pl-3 pb-2">
              Profile &amp; Membership
            </p>
            <div className="bg-white rounded-[20px] shadow-[0_4px_16px_rgba(15,23,42,0.03)] border border-slate-200/75 overflow-hidden divide-y divide-slate-100">
              <Link
                href="/dashboard/edit-profile"
                className="w-full px-3.5 py-3.5 flex items-center justify-between hover:bg-slate-50/80 transition-colors group cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-[38px] h-[38px] rounded-full bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#0F172A] shrink-0">
                    <Edit3 size={17} />
                  </div>
                  <div className="text-left min-w-0">
                    <span className="text-[14px] font-bold text-[#0F172A] block leading-snug">Edit my profile</span>
                    <span className="text-[11.5px] text-slate-500 block font-medium truncate">Personal, education, career &amp; family biodata</span>
                  </div>
                </div>
                <ChevronRight size={16} className="text-slate-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </Link>

              <Link
                href="/dashboard/settings?tab=preferences"
                className="w-full px-3.5 py-3.5 flex items-center justify-between hover:bg-slate-50/80 transition-colors group cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-[38px] h-[38px] rounded-full bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#0F172A] shrink-0">
                    <SlidersHorizontal size={17} />
                  </div>
                  <div className="text-left min-w-0">
                    <span className="text-[14px] font-bold text-[#0F172A] block leading-snug">Ideal Partner Criteria</span>
                    <span className="text-[11.5px] text-slate-500 block font-medium truncate">Set age, sect, education &amp; city filters</span>
                  </div>
                </div>
                <ChevronRight size={16} className="text-slate-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </Link>

              <Link
                href="/dashboard/verification"
                className="w-full px-3.5 py-3.5 flex items-center justify-between hover:bg-slate-50/80 transition-colors group cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-[38px] h-[38px] rounded-full bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#0F172A] shrink-0">
                    <ShieldCheck size={17} />
                  </div>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[14px] font-bold text-[#0F172A] truncate">Identity &amp; Trust Badge</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                      isVerified ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-[#E11D48]'
                    }`}>
                      {isVerified ? '✓ Verified' : 'Verify Now'}
                    </span>
                  </div>
                </div>
                <ChevronRight size={16} className="text-slate-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </Link>

              <Link
                href="/dashboard/membership"
                className="w-full px-3.5 py-3.5 flex items-center justify-between hover:bg-slate-50/80 transition-colors group cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-[38px] h-[38px] rounded-full bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#0F172A] shrink-0">
                    <Crown size={17} />
                  </div>
                  <div className="text-left min-w-0">
                    <span className="text-[14px] font-bold text-[#0F172A] block leading-snug">VIP Membership Plans</span>
                    <span className="text-[11.5px] text-slate-500 block font-medium truncate">Unlock direct chats, contacts &amp; 10X priority</span>
                  </div>
                </div>
                <ChevronRight size={16} className="text-slate-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </Link>

              <Link
                href="/dashboard/payment-info"
                className="w-full px-3.5 py-3.5 flex items-center justify-between hover:bg-slate-50/80 transition-colors group cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-[38px] h-[38px] rounded-full bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#0F172A] shrink-0">
                    <CreditCard size={17} />
                  </div>
                  <div className="text-left min-w-0">
                    <span className="text-[14px] font-bold text-[#0F172A] block leading-snug">Billing &amp; Receipts</span>
                    <span className="text-[11.5px] text-slate-500 block font-medium truncate">Active membership &amp; payment receipts</span>
                  </div>
                </div>
                <ChevronRight size={16} className="text-slate-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </Link>
            </div>
          </div>

          <div>
            <p className="text-[10.5px] font-extrabold uppercase tracking-[0.09em] text-slate-400 pl-3 pb-2">
              Privacy, Help &amp; Account
            </p>
            <div className="bg-white rounded-[20px] shadow-[0_4px_16px_rgba(15,23,42,0.03)] border border-slate-200/75 overflow-hidden divide-y divide-slate-100">
              <Link
                href="/dashboard/settings?tab=privacy"
                className="w-full px-3.5 py-3.5 flex items-center justify-between hover:bg-slate-50/80 transition-colors group cursor-pointer text-left"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-[38px] h-[38px] rounded-full bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#0F172A] shrink-0">
                    <Lock size={17} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[14px] font-bold text-[#0F172A] block leading-snug">Privacy &amp; Safety</span>
                    <span className="text-[11.5px] text-slate-500 block font-medium truncate">Photo visibility: {selectedPrivacy} &bull; Restricted list</span>
                  </div>
                </div>
                <ChevronRight size={16} className="text-slate-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </Link>

              <Link
                href="/dashboard/support"
                className="w-full px-3.5 py-3.5 flex items-center justify-between hover:bg-slate-50/80 transition-colors group cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-[38px] h-[38px] rounded-full bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#0F172A] shrink-0">
                    <HelpCircle size={17} />
                  </div>
                  <div className="text-left min-w-0">
                    <span className="text-[14px] font-bold text-[#0F172A] block leading-snug">Member Care &amp; Help</span>
                    <span className="text-[11.5px] text-slate-500 block font-medium truncate">FAQs, guides &amp; WhatsApp desk</span>
                  </div>
                </div>
                <ChevronRight size={16} className="text-slate-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </Link>

              <Link
                href="/dashboard/settings"
                className="w-full px-3.5 py-3.5 flex items-center justify-between hover:bg-slate-50/80 transition-colors group cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-[38px] h-[38px] rounded-full bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#0F172A] shrink-0">
                    <Settings size={17} />
                  </div>
                  <div className="text-left min-w-0">
                    <span className="text-[14px] font-bold text-[#0F172A] block leading-snug">Account &amp; Preferences</span>
                    <span className="text-[11.5px] text-slate-500 block font-medium truncate">Alerts, mobile number &amp; account status</span>
                  </div>
                </div>
                <ChevronRight size={16} className="text-slate-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="w-full px-3.5 py-3.5 flex items-center justify-between hover:bg-rose-50/40 transition-colors group cursor-pointer text-left"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-[38px] h-[38px] rounded-full bg-[#FFF1F2] border border-[#FECDD3] flex items-center justify-center text-[#E11D48] shrink-0">
                    <LogOut size={17} />
                  </div>
                  <span className="text-[14px] font-bold text-[#E11D48]">Logout Account</span>
                </div>
                <ChevronRight size={16} className="text-rose-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
    </DesktopAccountShell>
  );
}
