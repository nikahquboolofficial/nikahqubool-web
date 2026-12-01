"use client";

import Link from 'next/link';
import { getClientSubscriptionStatus } from '@/lib/subscriptionUtils';
import React, { useState } from 'react';
import {
  Heart, Bookmark, Check, X, MessageCircle, RotateCcw,
  Loader2, Crown, Camera, Rocket, MapPin, Briefcase, Wallet, Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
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
  const { onlineUsers } = useSignalR();
  const [localHearts, setLocalHearts] = useState<{ id: number; x: number }[]>([]);
  const [isImgLoaded, setIsImgLoaded] = useState<boolean>(false);

  const userIdNum = Number(profile.userId || profile.UserId || 0);
  const presence = onlineUsers[userIdNum];
  const isOnline = presence ? Boolean(presence.isOnline) : false;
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
  } else if (rawPrivacy.includes('approved')) {
    isPhotoHidden = true;
  } else if (rawPrivacy.includes('premium')) {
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
  const isShortlisted = Boolean(profile.isShortlisted || profile.IsShortlisted);

  const photosCount = Number(profile.photosCount || profile.PhotosCount || (profile.userPhotos?.length || (rawPhoto ? 1 : 0)));
  const displayJob = job && job !== 'Professional' ? job : (edu && edu !== 'Education N/A' ? edu : 'Professional');
  const displayCommunity = [sect, caste].filter(Boolean).join(' • ') || (sect || caste || 'Sunni');

  const formatIncome = (inc: any) => {
    if (!inc || String(inc).trim() === '' || String(inc).toLowerCase().includes('no income') || String(inc).toLowerCase().includes('not disclosed')) {
      return '';
    }
    const s = String(inc).trim();
    if (s.toLowerCase().startsWith('earns')) return s.replace(/^earns\s+/i, '');
    if (s.toLowerCase().startsWith('rs') || s.startsWith('₹')) return s;
    return `₹${s}`;
  };
  const displayIncome = formatIncome(rawIncome);

  const triggerLocalHearts = () => {
    const newHearts = Array.from({ length: 7 }).map((_, i) => ({
      id: Date.now() + i + Math.random(),
      x: (Math.random() - 0.5) * 120
    }));
    setLocalHearts((prev) => [...prev, ...newHearts]);
    setTimeout(() => {
      setLocalHearts((prev) => prev.filter((h) => !newHearts.some((nh) => nh.id === h.id)));
    }, 1400);
  };

  return (
    <article
      className="bg-white rounded-[28px] overflow-hidden shadow-[0_10px_34px_rgba(26,16,37,0.08)] hover:shadow-[0_16px_42px_rgba(217,27,92,0.12)] transition-all duration-300 relative group flex flex-col select-none border border-rose-100/80"
      style={{ scrollSnapAlign: 'center', scrollSnapStop: 'always' }}
    >
      {/* 1. CLEAN UNOBSTRUCTED EDITORIAL PORTRAIT (ZERO BUTTONS COVERING THE PHOTO) */}
      <div className="relative w-full aspect-[4/4.35] sm:aspect-[4/4.2] overflow-hidden bg-slate-900 select-none">
        <Link
          href={`/dashboard/profile?userId=${userIdNum}`}
          prefetch={true}
          onClick={(e) => {
            e.preventDefault();
            onViewProfile(userIdNum);
          }}
          className="absolute inset-0 z-10 block cursor-pointer touch-manipulation"
          aria-label={`View profile of ${displayName}`}
        />

        {!isImgLoaded && (
          <div className="absolute inset-0 bg-slate-100 animate-pulse flex items-center justify-center z-0">
            <Loader2 size={28} className="animate-spin text-rose-300" />
          </div>
        )}
        <img
          src={photo}
          alt={displayName}
          onLoad={() => setIsImgLoaded(true)}
          className={`w-full h-full object-cover object-top transition-all duration-500 group-hover:scale-[1.03] ${
            isImgLoaded ? 'opacity-100' : 'opacity-0'
          } ${isPhotoHidden ? 'blur-2xl scale-110 opacity-80' : ''}`}
          onError={(e) => {
            const fallback = getFallbackPhoto(profile?.gender, profile?.userId || 1);
            if ((e.target as HTMLImageElement).src !== fallback) {
              (e.target as HTMLImageElement).src = fallback;
            }
            setIsImgLoaded(true);
          }}
        />

        {/* Delicate Soft Vignette Only at Very Bottom Edge for Name Legibility */}
        <div
          className="absolute inset-x-0 bottom-0 h-2/5 pointer-events-none z-10"
          style={{
            background: 'linear-gradient(to top, rgba(20,12,28,0.86) 0%, rgba(20,12,28,0.35) 55%, rgba(20,12,28,0) 100%)'
          }}
        />

        {/* Top-Left: Boosted / Online Status Chips */}
        <div className="absolute top-3.5 left-3.5 z-20 pointer-events-none flex items-center gap-1.5 flex-wrap">
          {isProfileBoosted && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r from-[#D91B5C] to-[#9D174D] text-white text-[10px] font-black tracking-wide uppercase shadow-md border border-white/25">
              <Rocket size={11} className="fill-white" />
              Featured
            </span>
          )}
          {isOnline && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/92 backdrop-blur-md text-slate-900 text-[10px] font-extrabold shadow-sm border border-white">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Active Now
            </span>
          )}
        </div>

        {/* Top-Right: Photo Counter + VIP Royal Crest */}
        <div className="absolute top-3.5 right-3.5 z-20 pointer-events-none flex items-center gap-1.5">
          {photosCount > 1 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1A1025]/70 backdrop-blur-md border border-white/20 text-white text-[10px] font-bold shadow-sm">
              <Camera size={12} />
              {photosCount}
            </span>
          )}
          {isTargetPremium && (
            <span
              title="Nikah Qubool VIP"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 text-[10px] font-black shadow-md"
            >
              <Crown size={11} className="fill-slate-950" />
              VIP
            </span>
          )}
        </div>

        {/* Rising Hearts Celebration Burst */}
        <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden">
          <AnimatePresence>
            {localHearts.map((heart) => (
              <motion.div
                key={heart.id}
                initial={{ opacity: 1, bottom: '20px', left: '50%', x: heart.x, scale: 0.45 }}
                animate={{
                  opacity: [1, 1, 0],
                  bottom: '220px',
                  x: heart.x * 2,
                  scale: [0.5, 1.35, 1.7],
                  rotate: [0, -14, 14, 0]
                }}
                transition={{ duration: 1.35, ease: "easeOut" }}
                className="absolute text-[#E21E5B] drop-shadow-[0_4px_14px_rgba(226,30,91,0.85)]"
              >
                <Heart size={30} className="fill-[#E21E5B] text-[#E21E5B]" />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Clean Left-Aligned Name + Badges at Bottom of Photo */}
        <div
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); onViewProfile(userIdNum); }}
          className="absolute bottom-3.5 left-4 right-4 z-20 cursor-pointer flex items-end justify-between gap-2"
        >
          <div className="min-w-0">
            <h4 className="text-xl font-black tracking-tight text-white flex items-center gap-1.5 drop-shadow-sm truncate">
              <span className="truncate">{displayName}, {displayAge}</span>
              <ProfileStatusIcons isVerified={isVerified} isPremium={false} size={18} />
            </h4>
            <p className="text-[11px] font-semibold text-white/90 flex items-center gap-1 mt-0.5 truncate">
              <MapPin size={11} className="text-rose-300 shrink-0" />
              <span className="truncate">{displayLocation}</span>
            </p>
          </div>
          {isConnected && (
            <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/95 text-white text-[10px] font-extrabold shadow-sm">
              <Sparkles size={10} /> Connected
            </span>
          )}
        </div>
      </div>

      {/* 2. PURE WHITE EDITORIAL INFO + SIGNATURE SCULPTURAL PILL-DOCK FOOTER */}
      <div className="p-4 bg-white space-y-3.5">
        {/* Structured Crisp Info Chips (Never Cluttered Over Photo!) */}
        <div
          onClick={() => onViewProfile(userIdNum)}
          className="cursor-pointer space-y-2"
        >
          <div className="flex items-center flex-wrap gap-1.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF5F7] border border-rose-100/90 text-slate-800 text-[11px] font-bold">
              <Briefcase size={11} className="text-[#D91B5C] shrink-0" />
              <span className="truncate max-w-[180px]">{displayJob}</span>
            </span>
            <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/70 text-slate-700 text-[11px] font-semibold">
              {displayCommunity}
            </span>
            {displayIncome && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50/70 border border-amber-200/60 text-amber-900 text-[11px] font-bold">
                <Wallet size={11} className="text-amber-600 shrink-0" />
                <span>{displayIncome}</span>
              </span>
            )}
          </div>
        </div>

        {/* Signature Nikah Qubool Sculptural Pill-Dock Action Bar */}
        <div
          className="flex items-center gap-2.5 pt-0.5"
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
        >
          {(isInterestReceived || activeTab === 'requests') ? (
            /* INCOMING PROPOSAL: DECLINE + ACCEPT RISHTA */
            <>
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                disabled={actionLoading}
                onClick={(e) => {
                  e.stopPropagation();
                  onInteraction(userIdNum, 'INTEREST', 'DECLINED');
                }}
                className="flex-1 h-12 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <X size={16} className="stroke-[2.5]" />
                <span>Not Now</span>
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                disabled={actionLoading}
                onClick={(e) => {
                  e.stopPropagation();
                  triggerLocalHearts();
                  onInteraction(userIdNum, 'INTEREST', 'ACCEPTED');
                }}
                className="flex-[1.35] h-12 rounded-2xl bg-gradient-to-r from-[#0F766E] to-emerald-600 hover:brightness-105 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
              >
                {actionLoading ? <Loader2 size={16} className="animate-spin" /> : <Check size={17} className="stroke-[3]" />}
                <span>Accept Rishta</span>
              </motion.button>
            </>
          ) : (
            <>
              {/* 1. Compact Tactile Bookmark / Save Square-Pill */}
              <motion.button
                type="button"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.92 }}
                disabled={actionLoading}
                onClick={(e) => {
                  e.stopPropagation();
                  onInteraction(userIdNum, 'SHORTLIST', isShortlisted ? 'NONE' : 'SHORTLISTED');
                }}
                className={`w-12 h-12 shrink-0 rounded-2xl border flex items-center justify-center transition-all cursor-pointer ${
                  isShortlisted
                    ? 'bg-amber-50 border-amber-300 text-amber-600 shadow-xs'
                    : 'bg-slate-50 hover:bg-rose-50/60 border-slate-200/90 text-slate-600 hover:text-[#D91B5C]'
                }`}
                title={isShortlisted ? 'Saved to Shortlist' : 'Save Profile'}
                aria-label={isShortlisted ? 'Saved' : 'Save'}
              >
                {actionLoading && actionLoadingType === 'SHORTLIST' ? (
                  <Loader2 size={17} className="animate-spin text-amber-500" />
                ) : (
                  <Bookmark size={19} className={isShortlisted ? 'fill-amber-500 text-amber-500' : 'stroke-[2]'} />
                )}
              </motion.button>

              {/* 2. Message / Start Chat Pill */}
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                disabled={actionLoading}
                onClick={(e) => {
                  e.stopPropagation();
                  if (onInitiateChat) onInitiateChat(profile);
                }}
                className={`flex-1 h-12 rounded-2xl font-extrabold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  isConnected
                    ? 'bg-gradient-to-r from-[#0F766E] to-[#115E59] text-white shadow-md shadow-teal-700/20'
                    : 'bg-[#1A1025] hover:bg-[#2C1C3D] text-white shadow-sm'
                }`}
              >
                {actionLoading && actionLoadingType === 'CHAT' ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <MessageCircle size={16} className="stroke-[2.2]" />
                )}
                <span>{isConnected ? 'Start Conversation' : 'Say Salaam'}</span>
              </motion.button>

              {/* 3. Send Proposal / Recall Pill (Hidden when Connected!) */}
              {!isConnected && (
                isInterestSent ? (
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.96 }}
                    disabled={actionLoading}
                    onClick={(e) => {
                      e.stopPropagation();
                      onInteraction(userIdNum, 'UNDO_INTEREST', 'WITHDRAWN');
                    }}
                    className="flex-1 h-12 rounded-2xl bg-rose-50 hover:bg-rose-100/80 border border-rose-200 text-[#C2185B] font-extrabold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    title="Recall sent proposal"
                  >
                    {actionLoading && (actionLoadingType === 'INTEREST' || actionLoadingType === 'UNDO_INTEREST') ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <RotateCcw size={15} className="stroke-[2.3]" />
                    )}
                    <span>Recall</span>
                  </motion.button>
                ) : (
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.96 }}
                    disabled={actionLoading}
                    onClick={(e) => {
                      e.stopPropagation();
                      triggerLocalHearts();
                      onInteraction(userIdNum, 'INTEREST', 'PENDING');
                    }}
                    className="flex-1 h-12 rounded-2xl bg-gradient-to-r from-[#E21E5B] to-[#AD1457] hover:brightness-105 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-rose-500/25 transition-all cursor-pointer"
                  >
                    {actionLoading && (actionLoadingType === 'INTEREST' || !actionLoadingType) ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Heart size={16} className="fill-white stroke-none" />
                    )}
                    <span>Send Proposal</span>
                  </motion.button>
                )
              )}
            </>
          )}
        </div>
      </div>
    </article>
  );
}
