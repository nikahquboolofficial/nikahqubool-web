"use client";

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getClientSubscriptionStatus } from '@/lib/subscriptionUtils';
import React, { useState, useRef, useEffect } from 'react';
import {
  Heart, Bookmark, Check, X, MessageCircle, RotateCcw,
  Crown, Camera, Rocket, Ban, Lock
} from 'lucide-react';
import { motion } from 'framer-motion';
import { getOptimizedImageUrl, getFallbackPhoto } from '@/lib/imageUtils';
import { useSignalR } from '@/context/SignalRContext';
import { ProfileStatusIcons, checkIsVerified, checkIsPremium } from '@/components/common/ProfileBadges';

export interface ProfileCardProps {
  profile: any;
  actionLoading?: boolean;
  actionLoadingType?: 'INTEREST' | 'UNDO_INTEREST' | 'SHORTLIST' | 'CHAT' | string | null;
  activeTab?: string;
  onInteraction: (receiverUserId: number, type: string, status?: string) => void;
  onViewProfile: (userId: number) => void;
  onInitiateChat?: (profile: any) => void;
}

export default function ProfileCard({
  profile,
  actionLoading = false,
  actionLoadingType = null,
  activeTab = 'best-matches',
  onInteraction,
  onViewProfile,
  onInitiateChat
}: ProfileCardProps) {
  const router = useRouter();
  const { resolvePresence } = useSignalR();
  const [isImgLoaded, setIsImgLoaded] = useState<boolean>(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setIsImgLoaded(true);
    }
  }, [profile?.userId, profile?.UserId]);

  const userIdNum = Number(profile.userId || profile.UserId || 0);
  const { isOnline } = resolvePresence(userIdNum, Boolean(profile.isOnline ?? profile.IsOnline));
  const isVerified = checkIsVerified(profile);
  const isTargetPremium = checkIsPremium(profile);
  const isProfileBoosted = Boolean(profile.isBoosted ?? profile.IsBoosted ?? false);

  let localPaid = false;
  if (typeof window !== "undefined") {
    try {
      const stored = localStorage.getItem("user_details");
      if (stored) {
        const u = JSON.parse(stored);
        const val = (v: any) => v === true || v === 1 || v === "1" || v === "true";
        if (
          val(u.isPaid) || val(u.IsPaid) ||
          val(u.isCurrentUserPaid) || val(u.IsCurrentUserPaid) ||
          val(u.isCanChat) || val(u.IsCanChat) ||
          val(u.isUserPaid) || val(u.IsUserPaid) ||
          String(u.membershipType || u.MembershipType || '').toLowerCase().includes('paid') ||
          String(u.membershipType || u.MembershipType || '').toLowerCase().includes('vip') ||
          String(u.membershipType || u.MembershipType || '').toLowerCase().includes('premium') ||
          (u.membershipTypeId && Number(u.membershipTypeId) > 1)
        ) {
          localPaid = true;
        }
      }
    } catch (e) {}
  }

  const isCurrentUserPaid = getClientSubscriptionStatus().isPaid || Boolean(
    profile.isCurrentUserPaid ?? profile.IsCurrentUserPaid ?? localPaid
  );

  const rawPrivacy = String(profile.photoPrivacy || profile.PhotoPrivacy || 'All Members').toLowerCase().replace(/\s+/g, '');
  const rawPhotoReqStatus = String(
    profile.photoRequestStatus || profile.PhotoRequestStatus ||
    profile.galleryRequestStatus || profile.GalleryRequestStatus || ''
  ).trim().toUpperCase();

  const isPhotoReqAccepted = (
    rawPhotoReqStatus === 'ACCEPTED' ||
    rawPhotoReqStatus === 'SENTACCEPTED' ||
    rawPhotoReqStatus === 'APPROVED' ||
    Boolean(profile.isPhotoReqAccepted ?? profile.IsPhotoReqAccepted)
  );

  let isPhotoHidden = false;
  if (isPhotoReqAccepted) {
    isPhotoHidden = false;
  } else if (
    Boolean(profile.isPhotoHidden ?? profile.IsPhotoHidden) ||
    rawPrivacy.includes('approve') ||
    rawPrivacy.includes('request') ||
    rawPrivacy.includes('private') ||
    rawPrivacy.includes('protect') ||
    rawPrivacy.includes('hidden')
  ) {
    isPhotoHidden = true;
  } else if (rawPrivacy.includes('premium') || rawPrivacy.includes('vip')) {
    isPhotoHidden = !isCurrentUserPaid;
  } else {
    isPhotoHidden = false;
  }

  const rawPhoto = profile.mainPhotoUrl || profile.MainPhotoUrl || profile.photoUrl || profile.PhotoUrl || profile.mainPhoto || profile.MainPhoto || profile.profilePhoto || profile.ProfilePhoto || profile.avatarUrl || profile.AvatarUrl || (profile.userPhotos && profile.userPhotos[0]?.photoUrl) || (profile.UserPhotos && profile.UserPhotos[0]?.PhotoUrl);
  const photo = getOptimizedImageUrl(rawPhoto, userIdNum, profile.gender || profile.Gender);

  const rawLocation = profile.location || profile.Location || profile.fullLocation || profile.FullLocation;
  const state = profile.stateName || profile.StateName || profile.currentStateName || profile.CurrentStateName || profile.state || profile.State || (rawLocation && rawLocation.includes(',') ? rawLocation.split(',')[1]?.trim() : '') || '';
  const city = profile.cityName || profile.CityName || profile.currentCityName || profile.CurrentCityName || profile.city || profile.City || profile.currentCity || profile.CurrentCity || (rawLocation && rawLocation.includes(',') ? rawLocation.split(',')[0]?.trim() : '') || '';
  const displayLocation = (city && state) ? `${city}, ${state}` : (city || state || rawLocation || 'India');

  const edu = profile.education || profile.Education || profile.highestDegree || profile.HighestDegree || '';
  const job = profile.profession || profile.Profession || profile.designation || profile.Designation || profile.employmentSector || profile.job || profile.Job || '';
  const rawIncome = profile.annualIncome || profile.AnnualIncome || profile.income || profile.Income || '';
  const sect = profile.sect || profile.Sect || '';
  const caste = profile.caste || profile.Caste || '';
  const displayAge = (!profile.age || profile.age <= 0) ? 24 : profile.age;

  const displayName = profile.fullName || profile.FullName || profile.name || profile.Name || 'Member';
  const interestStatus = String(profile.interestStatus || profile.InterestStatus || 'None');
  const isConnected = interestStatus === 'Accepted' || interestStatus === 'ACCEPTED';
  const isInterestReceived = !isConnected && Boolean(
    profile.isInterestReceived || profile.IsInterestReceived ||
    interestStatus === 'ReceivedPending' || interestStatus === 'Received' ||
    interestStatus === 'RECEIVED' || interestStatus === 'SentToMe' || interestStatus === 'Incoming'
  );
  const isInterestSent = !isConnected && !isInterestReceived && Boolean(
    profile.isInterestSent || profile.IsInterestSent ||
    interestStatus === 'SentPending' || interestStatus === 'Sent' || interestStatus === 'SENT'
  );
  const isInterestDeclined = !isConnected && !isInterestReceived && !isInterestSent && (
    interestStatus === 'Declined' || interestStatus === 'DECLINED'
  );
  const isInterestDeclinedByMe = Boolean(profile.isInterestDeclinedByMe || profile.IsInterestDeclinedByMe);
  const hasRequestedMyPhoto = Boolean(profile.hasRequestedMyPhoto || profile.HasRequestedMyPhoto) || rawPhotoReqStatus === 'RECEIVEDPENDING';
  const isShortlisted = Boolean(profile.isShortlisted || profile.IsShortlisted);

  const photosCount = Number(profile.photosCount || profile.PhotosCount || (profile.userPhotos?.length || (rawPhoto ? 1 : 0)));

  const displayJob = job && job !== 'Professional' ? job : (edu && edu !== 'Education N/A' ? edu : 'Professional');
  const displayCommunity = [sect, caste].filter(Boolean).join('/') || (sect || caste || 'Sunni');
  const metaLine2 = [displayJob, displayLocation, displayCommunity].filter(Boolean).join(' • ');

  const formatIncome = (inc: any) => {
    if (!inc || String(inc).trim() === '' || String(inc).toLowerCase().includes('no income')) {
      return 'Earns Not Disclosed';
    }
    const s = String(inc).trim();
    if (s.toLowerCase().startsWith('earns')) return s;
    if (s.toLowerCase().startsWith('rs') || s.startsWith('₹')) return `Earns ${s}`;
    return `Earns Rs. ${s}`;
  };
  const displayIncome = formatIncome(rawIncome);

  return (
    <article
      className="bg-black rounded-3xl overflow-hidden shadow-[0_8px_30px_rgba(0,0,0,0.16)] hover:shadow-[0_20px_40px_rgba(0,0,0,0.25)] transition-all duration-200 relative group flex flex-col select-none border border-slate-800/40 scroll-mt-[110px]"
      style={{ scrollSnapAlign: 'start', scrollSnapStop: 'normal' }}
    >
      <div className="relative w-full h-[calc(100dvh-188px)] min-h-[460px] max-h-[820px] sm:h-[560px] md:h-[580px] lg:h-[600px] overflow-hidden select-none">
        <Link
          href={`/dashboard/profile?userId=${userIdNum}`}
          prefetch={true}
          onClick={(e) => {
            e.preventDefault();
            onViewProfile(userIdNum);
          }}
          className="absolute inset-0 z-10 block cursor-pointer touch-manipulation select-none active:brightness-95 transition-all duration-75"
          aria-label={`View profile of ${displayName}`}
        />

        {!isImgLoaded && (
          <div className="absolute inset-0 bg-gradient-to-br from-[#262729] via-[#323438] to-[#262729] z-0" />
        )}
        <img
          ref={imgRef}
          src={photo}
          alt={displayName}
          loading="eager"
          decoding="async"
          fetchPriority="high"
          onLoad={() => setIsImgLoaded(true)}
          className={`relative z-[1] w-full h-full object-cover object-top transition-transform duration-300 ${
            isPhotoHidden ? (String(photo).includes('/api/Photo/blurred') ? 'blur-[1.5px] scale-[1.03] select-none pointer-events-none' : 'blur-[10px] scale-105 select-none pointer-events-none') : 'group-hover:scale-[1.03]'
          }`}
          onError={(e) => {
            const fallback = getFallbackPhoto(profile?.gender, profile?.userId || 1);
            if ((e.target as HTMLImageElement).src !== fallback) {
              (e.target as HTMLImageElement).src = fallback;
            }
            setIsImgLoaded(true);
          }}
        />

        {/* Seamless Gradient Overlay */}
        <div
          className="absolute inset-x-0 bottom-0 pointer-events-none z-10"
          style={{
            height: '62%',
            background: 'linear-gradient(rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.42) 28%, rgba(0, 0, 0, 0.88) 72%, #000000 100%)'
          }}
        />

        {/* Top Left: Boosted only (Online sits cleanly above Name) */}
        {isProfileBoosted && (
          <div className="absolute top-3.5 left-3.5 z-20 pointer-events-none flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500 via-rose-500 to-[#E21E5B] text-white text-[11px] font-black tracking-tight shadow-[0_2px_10px_rgba(226,30,91,0.5)] border border-white/20 animate-pulse">
              <Rocket size={12} className="fill-white" />
              Boosted
            </span>
          </div>
        )}

        {/* Top Right: Clickable Photo Count Pill -> opens Profile Details + Gallery Lightbox */}
        {photosCount > 1 && (
          <div className="absolute top-3.5 right-3.5 z-20 flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                router.push(`/dashboard/profile?id=${userIdNum}&openGallery=1`);
              }}
              aria-label={`View all ${photosCount} photos`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-black/55 hover:bg-black/75 backdrop-blur-md border border-white/20 text-white text-[11.5px] font-bold shadow-md transition-colors cursor-pointer"
            >
              <Camera size={13} className="text-white/95" />
              {photosCount}
            </button>
          </div>
        )}

        {/* Bottom Details & Spacious Circular Action Buttons */}
        <div className="absolute bottom-0 inset-x-0 p-4 pb-5 z-20 flex flex-col justify-end text-white space-y-3.5 pointer-events-auto">
          <div
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onViewProfile(userIdNum); }}
            className="space-y-1 text-left pointer-events-auto cursor-pointer group/meta select-none active:opacity-90 transition-opacity"
            title={`View profile of ${displayName}`}
          >
            {isOnline && (
              <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-white/95 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>Online</span>
              </div>
            )}
            <h4 className="text-[19px] sm:text-xl font-bold tracking-tight text-white flex items-center gap-1.5 min-w-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
              <span className="truncate">{displayName}, {displayAge}</span>
              <ProfileStatusIcons profile={profile} isVerified={isVerified} isPremium={isTargetPremium} size={19} />
            </h4>

            {metaLine2 && (
              <p className="text-xs text-white/90 font-medium leading-relaxed drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)] line-clamp-1">
                {metaLine2}
              </p>
            )}

            <p className="text-xs sm:text-sm font-semibold text-white/95 flex items-center gap-1 drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]">
              <span>{displayIncome}</span>
            </p>
          </div>

          {/* 📷 INDEPENDENT INCOMING PHOTO REQUEST BAR (Visible even if Proposal is Accepted/Connected!) */}
          {hasRequestedMyPhoto && (
            <div
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
              className="z-30 flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 shadow-lg"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <Lock size={13} className="text-amber-300 shrink-0" />
                <span className="text-[11px] font-bold text-white truncate">Requested your photos</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={(e) => { e.stopPropagation(); onInteraction(userIdNum, 'PHOTO_REQUEST', 'DECLINED'); }}
                  className="px-2.5 py-1 rounded-full bg-slate-900/80 hover:bg-slate-900 text-white/95 text-[10.5px] font-bold border border-white/20 cursor-pointer transition active:scale-95"
                >
                  Deny
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={(e) => { e.stopPropagation(); onInteraction(userIdNum, 'PHOTO_REQUEST', 'ACCEPTED'); }}
                  className="px-2.5 py-1 rounded-full bg-emerald-500 hover:bg-emerald-400 text-white text-[10.5px] font-extrabold shadow-sm cursor-pointer transition active:scale-95"
                >
                  Allow
                </button>
              </div>
            </div>
          )}

          {/* Spacious 58px-60px Circular Action Buttons */}
          <div
            className="pt-1 flex items-center justify-center gap-8 sm:gap-10 z-30 relative pointer-events-auto"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
          >
            {(isInterestReceived || activeTab === 'requests') ? (
              <div className="flex items-center justify-center gap-10 w-full">
                {/* Decline */}
                <div className="flex flex-col items-center gap-1.5 min-w-[64px]">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.08 }}
                    whileTap={{ scale: 0.88 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onInteraction(userIdNum, 'INTEREST', 'DECLINED');
                    }}
                    disabled={actionLoading}
                    className="w-[60px] h-[60px] rounded-full bg-slate-800/80 backdrop-blur-md border border-white/25 text-white hover:bg-slate-900 flex items-center justify-center shadow-lg transition-all cursor-pointer"
                    aria-label="Decline proposal"
                  >
                    <X size={25} className="stroke-[2.5]" />
                  </motion.button>
                  <span className="text-[11px] font-semibold text-white/95">Decline</span>
                </div>

                {/* Accept */}
                <div className="flex flex-col items-center gap-1.5 min-w-[64px]">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.08 }}
                    whileTap={{ scale: 0.88 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onInteraction(userIdNum, 'INTEREST', 'ACCEPTED');
                    }}
                    disabled={actionLoading}
                    className="w-[60px] h-[60px] rounded-full bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-300/30 flex items-center justify-center shadow-[0_8px_24px_rgba(16,185,129,0.45)] transition-all cursor-pointer"
                    aria-label="Accept proposal"
                  >
                    <Check size={27} className="stroke-[3]" />
                  </motion.button>
                  <span className="text-[11px] font-bold text-white">Accept</span>
                </div>
              </div>
            ) : (isInterestDeclined && isInterestDeclinedByMe) ? (
              <>
                {/* 1. Save / Saved */}
                <div className="flex flex-col items-center gap-1.5 min-w-[64px]">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.08 }}
                    whileTap={{ scale: 0.86 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onInteraction(userIdNum, 'SHORTLIST', !isShortlisted ? 'SHORTLISTED' : 'NONE');
                    }}
                    disabled={actionLoading}
                    className={`w-[58px] h-[58px] rounded-full backdrop-blur-md border-[1.5px] flex items-center justify-center transition-all cursor-pointer ${
                      isShortlisted
                        ? 'bg-gradient-to-br from-amber-400 to-amber-500 text-slate-950 border-amber-200 shadow-[0_0_22px_rgba(251,191,36,0.58)]'
                        : 'bg-white/15 hover:bg-white/25 text-white border-white/30 shadow-lg'
                    }`}
                    aria-label={isShortlisted ? "Saved" : "Save"}
                  >
                    <Bookmark size={22} className={isShortlisted ? 'fill-slate-950 stroke-[2]' : 'fill-none stroke-[2]'} />
                  </motion.button>
                  <span className={`text-[11px] tracking-wide ${isShortlisted ? 'font-extrabold text-amber-300' : 'font-semibold text-white/95'}`}>
                    {isShortlisted ? 'Saved ★' : 'Save'}
                  </span>
                </div>

                {/* 2. Accept (Change mind on member you declined) */}
                <div className="flex flex-col items-center gap-1.5 min-w-[64px]">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.08 }}
                    whileTap={{ scale: 0.88 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onInteraction(userIdNum, 'INTEREST', 'ACCEPTED');
                    }}
                    disabled={actionLoading}
                    className="w-[58px] h-[58px] rounded-full bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-300/35 flex items-center justify-center shadow-[0_8px_24px_rgba(16,185,129,0.45)] transition-all cursor-pointer"
                    aria-label="Accept proposal"
                  >
                    <Check size={26} className="stroke-[3]" />
                  </motion.button>
                  <span className="text-[11px] font-bold text-white">Accept</span>
                </div>
              </>
            ) : (
              <>
                {/* 1. Save / Saved */}
                <div className="flex flex-col items-center gap-1.5 min-w-[64px]">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.08 }}
                    whileTap={{ scale: 0.86 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      const nextSave = !isShortlisted;
                      onInteraction(userIdNum, 'SHORTLIST', nextSave ? 'SHORTLISTED' : 'NONE');
                    }}
                    disabled={actionLoading}
                    className={`w-[58px] h-[58px] rounded-full backdrop-blur-md border-[1.5px] flex items-center justify-center transition-all cursor-pointer ${
                      isShortlisted
                        ? 'bg-gradient-to-br from-amber-400 to-amber-500 text-slate-950 border-amber-200 shadow-[0_0_22px_rgba(251,191,36,0.58)]'
                        : 'bg-white/15 hover:bg-white/25 text-white border-white/30 shadow-lg'
                    }`}
                    aria-label={isShortlisted ? "Saved" : "Save"}
                  >
                    <Bookmark
                      size={22}
                      className={isShortlisted ? 'fill-slate-950 stroke-[2]' : 'fill-none stroke-[2]'}
                    />
                  </motion.button>
                  <span className={`text-[11px] tracking-wide ${isShortlisted ? 'font-extrabold text-amber-300' : 'font-semibold text-white/95'}`}>
                    {isShortlisted ? 'Saved ★' : 'Save'}
                  </span>
                </div>

                {/* 2. Say Salam */}
                <div className="flex flex-col items-center gap-1.5 min-w-[64px]">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.08 }}
                    whileTap={{ scale: 0.86 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onInitiateChat) onInitiateChat(profile);
                    }}
                    className="w-[58px] h-[58px] rounded-full bg-gradient-to-br from-[#6366F1] to-[#4338CA] hover:brightness-110 border-[1.5px] border-indigo-300/45 text-white flex items-center justify-center shadow-[0_10px_24px_rgba(99,102,241,0.48)] transition-all cursor-pointer"
                    aria-label="Say Salam"
                  >
                    <MessageCircle size={23} className="fill-white stroke-none" />
                  </motion.button>
                  <span className="text-[11px] font-semibold text-white/95 tracking-wide">Say Salam</span>
                </div>

                {/* 3. Proposal / Cancel / Declined (Hidden when Connected — only Save & Say Salam shown!) */}
                {!isConnected && (
                  isInterestDeclined ? (
                    <div className="flex flex-col items-center gap-1.5 min-w-[64px] opacity-65">
                      <div className="w-[58px] h-[58px] rounded-full bg-white/15 text-white/80 border border-white/20 flex items-center justify-center backdrop-blur-md cursor-not-allowed">
                        <Ban size={22} />
                      </div>
                      <span className="text-[11px] font-semibold text-white/80">Declined</span>
                    </div>
                  ) : isInterestSent ? (
                    <div className="flex flex-col items-center gap-1.5 min-w-[64px]">
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.08 }}
                        whileTap={{ scale: 0.86 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onInteraction(userIdNum, 'UNDO_INTEREST', 'WITHDRAWN');
                        }}
                        className="w-[58px] h-[58px] rounded-full bg-slate-950/75 hover:bg-slate-900 text-rose-300 border-[1.5px] border-rose-300/70 flex items-center justify-center shadow-[0_0_18px_rgba(253,164,175,0.28)] backdrop-blur-md cursor-pointer transition-all"
                        aria-label="Cancel Proposal"
                      >
                        <RotateCcw size={21} className="stroke-[2.2]" />
                      </motion.button>
                      <span className="text-[11px] font-bold text-rose-200 tracking-wide">Cancel</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-1.5 min-w-[64px]">
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.08 }}
                        whileTap={{ scale: 0.86 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onInteraction(userIdNum, 'INTEREST', 'PENDING');
                        }}
                        disabled={actionLoading}
                        className="w-[58px] h-[58px] rounded-full bg-gradient-to-br from-[#F43F5E] to-[#BE123C] hover:brightness-110 text-white border-[1.5px] border-rose-300/55 flex items-center justify-center shadow-[0_10px_26px_rgba(244,63,94,0.54)] cursor-pointer transition-all"
                        aria-label="Proposal"
                      >
                        <Heart size={24} className="fill-white text-white stroke-[0]" />
                      </motion.button>
                      <span className="text-[11px] font-extrabold text-white tracking-wide">Proposal</span>
                    </div>
                  )
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
