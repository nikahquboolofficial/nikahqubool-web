"use client";

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Edit3, CheckCircle2, ChevronRight, Crown, Settings, 
  CreditCard, HelpCircle, Camera, Lock,
  LogOut, Loader2, Sparkles, Check, Eye, Copy,
  SlidersHorizontal, HeartHandshake
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast, Toaster } from 'sonner';
import { 
  fetchActiveSubscriptionApi, 
  fetchProfileDetailsApi, 
  updatePhotoPrivacyApiCall 
} from '@/lib/api';
import { getOptimizedImageUrl, DEFAULT_FEMALE_AVATAR } from '@/lib/imageUtils';
import { getAuthToken, getStoredUserPhoto } from '@/lib/auth';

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

  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);
  const [selectedPrivacy, setSelectedPrivacy] = useState<string>('All Members');
  const [savingPrivacy, setSavingPrivacy] = useState(false);

  const getToken = useCallback(() => getAuthToken(), []);

  // ⚡ INSTANT 0ms HYDRATION FROM LOCAL CACHE
  useEffect(() => {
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
  }, [getToken, router, profileData]);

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
    if (!token) return;
    setSavingPrivacy(true);
    const res = await updatePhotoPrivacyApiCall(privacyOption, token);
    setSavingPrivacy(false);
    if (res.success) {
      setSelectedPrivacy(privacyOption);
      toast.success("Profile privacy updated successfully!");
      setIsPrivacyModalOpen(false);
      loadMyProfile();
    } else {
      toast.error(res.message || "Failed to update privacy.");
    }
  };

  const handleCopyMemberId = (id: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(id);
      toast.success("Member ID copied to clipboard!");
    }
  };

  const handleLogout = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("user_token");
      localStorage.removeItem("user_session");
      localStorage.removeItem("user_details");
      document.cookie = "user_token=; path=/; max-age=0;";
    }
    router.push('/');
  };

  // Calculations
  const rawPhoto = profileData?.mainPhotoUrl || profileData?.photoUrl || profileData?.PhotoUrl || profileData?.mainPhoto || profileData?.photo;
  const hasRealPhoto = Boolean(rawPhoto && rawPhoto !== '/placeholder.png' && !String(rawPhoto).includes('default') && !String(rawPhoto).startsWith('data:image'));
  const photo = hasRealPhoto ? getOptimizedImageUrl(rawPhoto, profileData?.userId || 1, profileData?.gender) : getStoredUserPhoto();
  const fullName = profileData?.fullName || 'Member Profile';
  const isVerified = Boolean(profileData?.isVerified ?? profileData?.IsVerified ?? false);
  
  // Real percentage calculation
  const profileCompletion = calculateRealProfileCompletion(profileData);
  const isIncomplete = profileCompletion < 100;

  // Member ID generation
  const userIdNum = Number(profileData?.userId || profileData?.UserId || 1);
  const memberId = profileData?.memberId || profileData?.MemberId || `NQ${(8800000 + userIdNum).toString()}`;

  // Plan & Expiry
  const rawExpiry = activePlan?.expiresAt || activePlan?.ExpiresAt || activePlan?.expiryDate || activePlan?.ExpiryDate || profileData?.planExpiryDate || profileData?.PlanExpiryDate;
  
  const isExpired = Boolean(
    activePlan?.isExpired ?? activePlan?.IsExpired ?? profileData?.isPlanExpired ?? profileData?.IsPlanExpired ??
    (rawExpiry ? new Date(rawExpiry).getTime() < Date.now() : false)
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

  return (
    <div className="min-h-screen bg-[#FAF7F5] font-sans text-slate-900 pb-32 pt-0 selection:bg-[#E21E5B] selection:text-white">
      <Toaster position="top-center" richColors duration={2000} />

      {/* FIXED EDITORIAL TOP BAR */}
      <div className="fixed top-0 lg:top-20 inset-x-0 z-40 bg-white/95 backdrop-blur-md py-3 px-4 sm:px-6 border-b border-rose-100/80 shadow-[0_1px_6px_rgba(26,16,37,0.03)]">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-lg sm:text-xl font-black tracking-tight text-[#1A1025]">
              Member Hub
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopyMemberId(memberId)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#FAF5F7] hover:bg-rose-50 border border-rose-200/70 rounded-xl text-[11px] font-bold text-slate-700 active:scale-95 transition-all cursor-pointer"
              title="Copy Member ID"
            >
              <span><strong className="text-[#1A1025] font-black">{memberId}</strong></span>
              <Copy size={12} className="text-[#D91B5C]" />
            </button>
            <Link
              prefetch={false}
              href="/dashboard/settings"
              className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 flex items-center justify-center transition-colors"
              aria-label="Account Settings"
            >
              <Settings size={16} />
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-xl mx-auto px-4 sm:px-6 pt-16 lg:pt-24 space-y-4">

        {/* 1. ROYAL ELITE MEMBER PASS (100% ORIGINAL HORIZONTAL LUXURY CARD) */}
        <div className="rounded-[28px] p-5 sm:p-6 bg-gradient-to-br from-[#1A1025] via-[#2D1135] to-[#4A1137] text-white shadow-[0_16px_42px_rgba(26,16,37,0.22)] border border-amber-300/20 relative overflow-hidden space-y-5">
          {/* Subtle Decorative Glow */}
          <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-[#E21E5B]/20 blur-2xl pointer-events-none" />
          <div className="absolute -bottom-14 -left-10 w-36 h-36 rounded-full bg-amber-400/10 blur-2xl pointer-events-none" />

          <div className="relative z-10 flex items-center gap-4">
            {/* Rounded-2xl Portrait + Camera Trigger */}
            <div
              className="relative w-20 h-24 rounded-2xl overflow-hidden shrink-0 border-2 border-amber-300/40 shadow-lg cursor-pointer group bg-white/10"
              onClick={() => {
                if (typeof window !== "undefined") sessionStorage.setItem('gallery_return_url', '/dashboard/my-profile');
                router.push('/dashboard/gallery');
              }}
              title="Open Photo Studio"
            >
              {hasRealPhoto && !isPhotoLoaded && (
                <div className="absolute inset-0 bg-white/10 animate-pulse flex items-center justify-center z-10">
                  <Loader2 size={20} className="animate-spin text-white/60" />
                </div>
              )}
              <img
                src={photo}
                alt={fullName}
                onLoad={() => setIsPhotoLoaded(true)}
                className={`w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300 ${hasRealPhoto && !isPhotoLoaded ? 'opacity-0' : 'opacity-100'}`}
                onError={(e) => {
                  (e.target as HTMLImageElement).src = DEFAULT_FEMALE_AVATAR;
                  setIsPhotoLoaded(true);
                }}
              />
              <div className="absolute bottom-1 right-1 w-6 h-6 rounded-lg bg-[#E21E5B] text-white flex items-center justify-center shadow-md border border-white/30">
                <Camera size={12} />
              </div>
            </div>

            {/* Identity & Membership Tier */}
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                  isPaid
                    ? 'bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950'
                    : 'bg-white/15 text-rose-200 border border-white/15'
                }`}>
                  {isPaid ? <Crown size={10} className="fill-slate-950" /> : <Sparkles size={10} />}
                  {planName}
                </span>
                {isVerified && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[10px] font-bold">
                    <CheckCircle2 size={10} /> Verified
                  </span>
                )}
              </div>

              <h2
                onClick={() => router.push('/dashboard/edit-profile')}
                className="text-lg sm:text-xl font-black tracking-tight text-white truncate cursor-pointer hover:text-rose-200 transition-colors"
              >
                {fullName}
              </h2>

              <p className="text-[11px] font-medium text-white/75">
                {isPaid
                  ? (displayExpiry || 'Active VIP Membership')
                  : isExpired
                    ? `Plan Expired ${displayExpiry ? `(${displayExpiry})` : ''}`
                    : 'Unlock direct Salaam & private contacts with VIP'}
              </p>
            </div>
          </div>

          {/* Horizontal Profile Strength Progress Bar */}
          <div className="relative z-10 bg-white/10 backdrop-blur-md rounded-2xl p-3.5 border border-white/12 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-white/90">
                Profile Strength: <strong className="text-amber-300 font-black">{profileCompletion}%</strong>
              </span>
              {isIncomplete ? (
                <button
                  type="button"
                  onClick={() => router.push('/dashboard/edit-profile')}
                  className="text-[11px] font-extrabold text-rose-200 hover:text-white flex items-center gap-0.5 cursor-pointer"
                >
                  <span>Complete Now</span>
                  <ChevronRight size={13} />
                </button>
              ) : (
                <span className="text-[11px] font-extrabold text-emerald-300 flex items-center gap-1">
                  <Check size={13} className="stroke-[3]" /> All Set
                </span>
              )}
            </div>
            <div className="w-full h-2 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#E21E5B] via-rose-400 to-amber-300 transition-all duration-700"
                style={{ width: `${profileCompletion}%` }}
              />
            </div>
          </div>
        </div>

        {/* 2. 2x2 ROYAL BENTO QUICK-ACTION GRID (COMPLETELY ORIGINAL LAYOUT!) */}
        <div className="grid grid-cols-2 gap-3">
          <Link
            prefetch={false}
            href="/dashboard/edit-profile"
            className="bg-white rounded-[22px] p-4 border border-rose-100/80 shadow-[0_6px_20px_rgba(26,16,37,0.04)] hover:border-[#E21E5B]/40 hover:shadow-md transition-all group flex flex-col justify-between gap-3"
          >
            <div className="w-10 h-10 rounded-2xl bg-rose-50 text-[#D91B5C] flex items-center justify-center group-hover:scale-105 transition-transform">
              <Edit3 size={19} />
            </div>
            <div>
              <div className="text-xs sm:text-sm font-black text-[#1A1025]">Edit Biodata</div>
              <div className="text-[11px] font-medium text-slate-500 mt-0.5">Personal, career & family</div>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined") sessionStorage.setItem('gallery_return_url', '/dashboard/my-profile');
              router.push('/dashboard/gallery');
            }}
            className="bg-white rounded-[22px] p-4 border border-rose-100/80 shadow-[0_6px_20px_rgba(26,16,37,0.04)] hover:border-amber-300/70 hover:shadow-md transition-all group flex flex-col justify-between gap-3 text-left cursor-pointer"
          >
            <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Camera size={19} />
            </div>
            <div>
              <div className="text-xs sm:text-sm font-black text-[#1A1025]">Photo Studio</div>
              <div className="text-[11px] font-medium text-slate-500 mt-0.5">Upload & manage album</div>
            </div>
          </button>

          <Link
            prefetch={false}
            href="/dashboard/settings?tab=preferences"
            className="bg-white rounded-[22px] p-4 border border-rose-100/80 shadow-[0_6px_20px_rgba(26,16,37,0.04)] hover:border-teal-300/70 hover:shadow-md transition-all group flex flex-col justify-between gap-3"
          >
            <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center group-hover:scale-105 transition-transform">
              <SlidersHorizontal size={19} />
            </div>
            <div>
              <div className="text-xs sm:text-sm font-black text-[#1A1025]">Ideal Partner</div>
              <div className="text-[11px] font-medium text-slate-500 mt-0.5">Match preferences</div>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => {
              if (hasRealPhoto) setIsPrivacyModalOpen(true);
              else router.push('/dashboard/settings');
            }}
            className="bg-white rounded-[22px] p-4 border border-rose-100/80 shadow-[0_6px_20px_rgba(26,16,37,0.04)] hover:border-purple-300/70 hover:shadow-md transition-all group flex flex-col justify-between gap-3 text-left cursor-pointer"
          >
            <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Lock size={19} />
            </div>
            <div>
              <div className="text-xs sm:text-sm font-black text-[#1A1025]">Privacy Vault</div>
              <div className="text-[11px] font-medium text-slate-500 mt-0.5 truncate">{selectedPrivacy}</div>
            </div>
          </button>
        </div>

        {/* 3. VIP PRIVILEGES BANNER */}
        <Link
          prefetch={false}
          href="/dashboard/membership"
          className="bg-gradient-to-r from-[#FFF8EB] via-[#FFFDF7] to-[#FFF5F7] hover:brightness-[0.99] border border-amber-200/90 rounded-[22px] p-4 flex items-center justify-between shadow-xs group cursor-pointer block"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 flex items-center justify-center shrink-0 shadow-xs">
              <Crown size={18} className="fill-slate-950" />
            </div>
            <div>
              <span className="text-xs sm:text-sm font-black text-[#1A1025] block">
                {isPaid ? 'Explore VIP Add-ons & Renewals' : 'Elevate to Nikah Qubool VIP'}
              </span>
              <span className="text-[11px] font-medium text-slate-500 block">
                Unlimited Salaam messages, direct phone access & priority visibility
              </span>
            </div>
          </div>
          <ChevronRight size={18} className="text-amber-600 group-hover:translate-x-1 transition-transform shrink-0" />
        </Link>

        {/* 4. ACCOUNT & CONCIERGE PANEL */}
        <div className="bg-white rounded-[24px] shadow-[0_6px_24px_rgba(26,16,37,0.04)] border border-rose-100/80 overflow-hidden divide-y divide-slate-100">
          <Link
            prefetch={false}
            href="/dashboard/payment-info"
            className="w-full p-4 flex items-center justify-between hover:bg-[#FAF7F5] transition-colors group cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 group-hover:bg-rose-50 group-hover:text-[#D91B5C] flex items-center justify-center transition-colors">
                <CreditCard size={16} />
              </div>
              <span className="text-sm font-bold text-slate-800">Billing & Invoices</span>
            </div>
            <ChevronRight size={17} className="text-slate-400 group-hover:translate-x-1 transition-transform" />
          </Link>

          <Link
            prefetch={false}
            href="/dashboard/support"
            className="w-full p-4 flex items-center justify-between hover:bg-[#FAF7F5] transition-colors group cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 group-hover:bg-rose-50 group-hover:text-[#D91B5C] flex items-center justify-center transition-colors">
                <HelpCircle size={16} />
              </div>
              <span className="text-sm font-bold text-slate-800">Member Concierge & Help</span>
            </div>
            <ChevronRight size={17} className="text-slate-400 group-hover:translate-x-1 transition-transform" />
          </Link>

          <Link
            prefetch={false}
            href="/dashboard/settings"
            className="w-full p-4 flex items-center justify-between hover:bg-[#FAF7F5] transition-colors group cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 group-hover:bg-rose-50 group-hover:text-[#D91B5C] flex items-center justify-center transition-colors">
                <Settings size={16} />
              </div>
              <div className="text-left">
                <span className="text-sm font-bold text-slate-800 block">Account & Security Controls</span>
                <span className="text-[11px] text-slate-400 block font-medium">Blocked members, alerts & deactivation</span>
              </div>
            </div>
            <ChevronRight size={17} className="text-slate-400 group-hover:translate-x-1 transition-transform" />
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full p-4 flex items-center justify-between hover:bg-rose-50/50 transition-colors group cursor-pointer text-left"
          >
            <div className="flex items-center gap-3.5 text-rose-600">
              <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <LogOut size={16} />
              </div>
              <span className="text-sm font-bold">Sign Out</span>
            </div>
            <ChevronRight size={17} className="text-rose-300 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

      </div>

      {/* 🔒 PROFILE PRIVACY MODAL / BOTTOM SHEET */}
      <AnimatePresence>
        {isPrivacyModalOpen && (
          <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0"
              onClick={() => setIsPrivacyModalOpen(false)}
            />
            <motion.div 
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 50 }}
              className="relative w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl z-10 space-y-4"
            >
              <div className="w-12 h-1.5 rounded-full bg-slate-200 mx-auto sm:hidden mb-2" />
              
              <div className="text-left space-y-1">
                <h3 className="text-lg font-bold text-slate-900">Photo & Profile Privacy</h3>
                <p className="text-xs text-slate-500">Control who can view your photos and profile details.</p>
              </div>

              <div className="space-y-2 pt-2">
                {[
                  { value: 'All Members', title: 'All Members', desc: 'Visible to all registered members (Recommended for fastest proposals)' },
                  { value: 'Premium Only', title: 'Premium Only', desc: 'Visible only to verified paid VIP subscribers' },
                  { value: 'Only Approved', title: 'Only Approved', desc: 'Photos blurred until you accept photo request' }
                ].map((item) => {
                  const isSelected = selectedPrivacy === item.value;
                  return (
                    <div
                      key={item.value}
                      onClick={() => handleSavePrivacy(item.value)}
                      className={`p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between ${
                        isSelected 
                          ? 'border-[#E21E5B] bg-rose-50/60 shadow-xs' 
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-900">{item.title}</p>
                        <p className="text-[11px] text-slate-500 leading-tight mt-0.5">{item.desc}</p>
                      </div>
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ml-3 ${
                        isSelected ? 'border-[#E21E5B] bg-[#E21E5B]' : 'border-slate-300'
                      }`}>
                        {isSelected && <Check size={12} className="text-white stroke-[3]" />}
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setIsPrivacyModalOpen(false)}
                className="w-full py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer mt-2"
              >
                Close
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
