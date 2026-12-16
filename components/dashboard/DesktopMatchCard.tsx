"use client";

import React, { useState } from 'react';
import {
  Heart,
  Bookmark,
  Check,
  X,
  MessageCircle,
  RotateCcw,
  Loader2,
  Crown,
  Camera,
  Rocket,
  Lock,
  ArrowUpRight,
  GraduationCap,
  Briefcase,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { getOptimizedImageUrl, getFallbackPhoto } from '@/lib/imageUtils';
import { useSignalR } from '@/context/SignalRContext';
import { ProfileStatusIcons, checkIsVerified, checkIsPremium } from '@/components/common/ProfileBadges';
import { getClientSubscriptionStatus } from '@/lib/subscriptionUtils';

export interface DesktopMatchCardProps {
  profile: any;
  actionLoading?: boolean;
  actionLoadingType?: string | null;
  activeTab?: string;
  headlineText?: string;
  relativeTime?: string;
  customRightActions?: React.ReactNode;
  onInteraction: (receiverUserId: number, type: string, status?: string) => void;
  onViewProfile: (userId: number) => void;
  onInitiateChat?: (profile: any) => void;
}

function cmToFtIn(cmVal: any): string {
  const num = Number(cmVal);
  if (!num || isNaN(num)) return '';
  if (num < 10) return `${num} ft`;
  const totalInches = Math.round(num / 2.54);
  const ft = Math.floor(totalInches / 12);
  const inch = totalInches % 12;
  return `${ft}'${inch}"`;
}

export default function DesktopMatchCard({
  profile,
  actionLoading = false,
  actionLoadingType = null,
  activeTab = 'best-matches',
  headlineText,
  relativeTime,
  customRightActions,
  onInteraction,
  onViewProfile,
  onInitiateChat,
}: DesktopMatchCardProps) {
  const { resolvePresence } = useSignalR();
  const [imgLoaded, setImgLoaded] = useState(false);

  const userIdNum = Number(profile.userId || profile.UserId || 0);
  const { isOnline } = resolvePresence(userIdNum, Boolean(profile.isOnline ?? profile.IsOnline));
  const isVerified = checkIsVerified(profile);
  const isTargetPremium = checkIsPremium(profile);
  const isProfileBoosted = Boolean(profile.isBoosted ?? profile.IsBoosted ?? false);

  const isCurrentUserPaid =
    getClientSubscriptionStatus().isPaid ||
    Boolean(profile.isCurrentUserPaid ?? profile.IsCurrentUserPaid);

  const rawPrivacy = String(profile.photoPrivacy || profile.PhotoPrivacy || 'All Members')
    .toLowerCase()
    .replace(/\s+/g, '');
  const rawPhotoReqStatus = String(
    profile.photoRequestStatus ||
      profile.PhotoRequestStatus ||
      profile.galleryRequestStatus ||
      profile.GalleryRequestStatus ||
      ''
  )
    .trim()
    .toUpperCase();

  const isPhotoReqAccepted =
    rawPhotoReqStatus === 'ACCEPTED' ||
    rawPhotoReqStatus === 'SENTACCEPTED' ||
    rawPhotoReqStatus === 'APPROVED' ||
    Boolean(profile.isPhotoReqAccepted ?? profile.IsPhotoReqAccepted);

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
  }

  const rawPhoto =
    profile.mainPhotoUrl ||
    profile.MainPhotoUrl ||
    profile.photoUrl ||
    profile.PhotoUrl ||
    profile.mainPhoto ||
    profile.MainPhoto ||
    profile.profilePhoto ||
    profile.ProfilePhoto ||
    profile.avatarUrl ||
    profile.AvatarUrl ||
    (profile.userPhotos && profile.userPhotos[0]?.photoUrl) ||
    (profile.UserPhotos && profile.UserPhotos[0]?.PhotoUrl);
  const photo = getOptimizedImageUrl(rawPhoto, userIdNum, profile.gender || profile.Gender);

  const rawLocation = profile.location || profile.Location || profile.fullLocation || profile.FullLocation;
  const state =
    profile.stateName ||
    profile.StateName ||
    profile.currentStateName ||
    profile.CurrentStateName ||
    profile.state ||
    profile.State ||
    (rawLocation && rawLocation.includes(',') ? rawLocation.split(',')[1]?.trim() : '') ||
    '';
  const city =
    profile.cityName ||
    profile.CityName ||
    profile.currentCityName ||
    profile.CurrentCityName ||
    profile.city ||
    profile.City ||
    profile.currentCity ||
    profile.CurrentCity ||
    (rawLocation && rawLocation.includes(',') ? rawLocation.split(',')[0]?.trim() : '') ||
    '';
  const displayLocation = city && state ? `${city}, ${state}` : city || state || rawLocation || 'India';

  const displayName = profile.fullName || profile.FullName || profile.name || profile.Name || 'Member';
  const displayAge = !profile.age || profile.age <= 0 ? 24 : profile.age;
  const heightRaw = profile.height || profile.Height || profile.heightCm || profile.HeightCm;
  const displayHeight = typeof heightRaw === 'string' && heightRaw.includes("'") ? heightRaw : cmToFtIn(heightRaw);

  const sect = profile.sect || profile.Sect || 'Muslim';
  const caste = profile.caste || profile.Caste || '';
  const community = [sect, caste].filter(Boolean).join(', ');

  const maritalStatus = profile.maritalStatus || profile.MaritalStatus || 'Never Married';
  const motherTongue = profile.motherTongue || profile.MotherTongue || '';
  const edu = profile.education || profile.Education || profile.highestDegree || profile.HighestDegree || '';
  const job =
    profile.profession ||
    profile.Profession ||
    profile.designation ||
    profile.Designation ||
    profile.job ||
    profile.Job ||
    '';
  const rawIncome = profile.annualIncome || profile.AnnualIncome || profile.income || profile.Income || '';
  const bio = profile.aboutMe || profile.AboutMe || profile.bio || profile.Bio || '';
  const memberCode = profile.profileCode || profile.ProfileCode || profile.memberId || `NQ${userIdNum || '---'}`;

  const photosCount = Number(profile.photosCount || profile.PhotosCount || (profile.userPhotos?.length || (rawPhoto ? 1 : 0)));

  const interestStatus = String(profile.interestStatus || profile.InterestStatus || 'None');
  const isConnected = interestStatus === 'Accepted' || interestStatus === 'ACCEPTED';
  const isInterestReceived =
    !isConnected &&
    Boolean(
      profile.isInterestReceived ||
        profile.IsInterestReceived ||
        interestStatus === 'ReceivedPending' ||
        interestStatus === 'Received' ||
        interestStatus === 'RECEIVED' ||
        interestStatus === 'SentToMe' ||
        interestStatus === 'Incoming'
    );
  const isInterestSent =
    !isConnected &&
    !isInterestReceived &&
    Boolean(
      profile.isInterestSent ||
        profile.IsInterestSent ||
        profile.hasSentInterest ||
        interestStatus === 'SentPending' ||
        interestStatus === 'Sent' ||
        interestStatus === 'SENT'
    );
  const isShortlisted = Boolean(profile.isShortlisted || profile.IsShortlisted);

  return (
    <article className="hidden lg:flex bg-white rounded-2xl border border-slate-200/85 hover:border-rose-200/90 shadow-[0_2px_14px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_30px_rgba(15,23,42,0.08)] transition-all overflow-hidden group">
      {/* LEFT PORTRAIT PHOTO STAGE */}
      <div
        onClick={() => onViewProfile(userIdNum)}
        className="relative w-[220px] xl:w-[238px] min-h-[255px] shrink-0 bg-slate-100 overflow-hidden cursor-pointer select-none"
      >
        {!imgLoaded && <div className="absolute inset-0 bg-slate-200 animate-pulse" />}
        <img
          src={photo}
          alt={displayName}
          onLoad={() => setImgLoaded(true)}
          className={`w-full h-full object-cover object-top transition-transform duration-300 ${
            imgLoaded ? 'opacity-100' : 'opacity-0'
          } ${isPhotoHidden ? 'blur-[18px] scale-115' : 'group-hover:scale-[1.03]'}`}
          onError={(e) => {
            const fallback = getFallbackPhoto(profile?.gender, profile?.userId || 1);
            if ((e.target as HTMLImageElement).src !== fallback) {
              (e.target as HTMLImageElement).src = fallback;
            }
            setImgLoaded(true);
          }}
        />

        {/* Top Left Status */}
        <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5">
          {isProfileBoosted && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-[#E21E5B] text-white text-[10px] font-bold shadow">
              <Rocket size={10} className="fill-white" />
              Featured
            </span>
          )}
          {isOnline && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-900/70 backdrop-blur-sm text-white text-[10px] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Online
            </span>
          )}
        </div>

        {/* Top Right VIP Crown */}
        {isTargetPremium && (
          <span
            title="VIP Member"
            className="absolute top-3 right-3 z-10 w-7 h-7 rounded-full bg-slate-900/70 backdrop-blur-sm border border-amber-300/50 text-amber-300 flex items-center justify-center shadow"
          >
            <Crown size={13} className="fill-amber-300" />
          </span>
        )}

        {/* Protected Overlay */}
        {isPhotoHidden && (
          <div className="absolute inset-0 bg-slate-900/25 flex flex-col items-center justify-center text-white p-3 text-center">
            <div className="w-9 h-9 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center mb-1.5 border border-white/25">
              <Lock size={15} />
            </div>
            <span className="text-[11px] font-bold">Photo Protected</span>
          </div>
        )}

        {/* Bottom subtle photo count */}
        <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/65 to-transparent flex items-end justify-between px-3 pb-2.5 text-white">
          <span className="text-[11px] font-semibold flex items-center gap-1 opacity-95">
            <Camera size={12} />
            {photosCount || 1} {photosCount === 1 ? 'Photo' : 'Photos'}
          </span>
          <span className="text-[10px] font-semibold text-white/90 group-hover:underline">View Photos</span>
        </div>
      </div>

      {/* CENTER STRUCTURED BIODATA */}
      <div className="flex-1 p-5 flex flex-col justify-between min-w-0">
        <div className="space-y-3">
          {/* Optional Activity Headline Banner */}
          {headlineText && (
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E21E5B]">
                <Sparkles size={13} />
                {headlineText}
              </span>
              {relativeTime && <span className="text-[11px] font-medium text-slate-400 shrink-0">{relativeTime}</span>}
            </div>
          )}

          {/* Header Row: Name + Badges + ID */}
          <div className="flex items-start justify-between gap-3">
            <div
              onClick={() => onViewProfile(userIdNum)}
              className="min-w-0 cursor-pointer group/title"
            >
              <h3 className="text-lg font-bold text-slate-900 group-hover/title:text-[#E21E5B] transition-colors flex items-center gap-1.5 min-w-0">
                <span className="truncate">{displayName}</span>
                <ProfileStatusIcons profile={profile} isVerified={isVerified} isPremium={isTargetPremium} size={17} />
              </h3>
              <p className="text-xs font-medium text-slate-500 mt-0.5 flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-slate-700">
                  {displayAge} yrs{displayHeight ? ` • ${displayHeight}` : ''}
                </span>
                <span>•</span>
                <span>{maritalStatus}</span>
                {motherTongue && (
                  <>
                    <span>•</span>
                    <span>{motherTongue}</span>
                  </>
                )}
              </p>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[11px] font-semibold shrink-0">
              {memberCode}
            </span>
          </div>

          {/* Structured 2-Column Matrimonial Metadata Grid */}
          <div className="grid grid-cols-2 gap-x-5 gap-y-2 pt-1 text-[12.5px]">
            <div className="flex items-center gap-2 min-w-0 text-slate-700">
              <MapPin size={14} className="text-slate-400 shrink-0" />
              <span className="truncate">{displayLocation}</span>
            </div>
            <div className="flex items-center gap-2 min-w-0 text-slate-700">
              <Sparkles size={14} className="text-slate-400 shrink-0" />
              <span className="truncate">{community}</span>
            </div>
            <div className="flex items-center gap-2 min-w-0 text-slate-700">
              <GraduationCap size={14} className="text-slate-400 shrink-0" />
              <span className="truncate">{edu || 'Education Not Specified'}</span>
            </div>
            <div className="flex items-center gap-2 min-w-0 text-slate-700">
              <Briefcase size={14} className="text-slate-400 shrink-0" />
              <span className="truncate">
                {job || 'Professional'}
                {rawIncome && !String(rawIncome).toLowerCase().includes('no income') ? ` • ${rawIncome}` : ''}
              </span>
            </div>
          </div>

          {/* Short Bio Preview */}
          {bio && String(bio).trim().length > 0 && (
            <p className="text-xs text-slate-500 leading-relaxed line-clamp-2 pt-1 border-t border-slate-100/80">
              {String(bio).trim()}
            </p>
          )}
        </div>

        {/* Bottom subtle footer link */}
        <div className="pt-3 mt-2 border-t border-slate-100 flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={() => onViewProfile(userIdNum)}
            className="font-semibold text-[#E21E5B] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <span>View Full Biodata</span>
            <ArrowUpRight size={14} />
          </button>
          {isConnected && (
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
              Connected Match
            </span>
          )}
        </div>
      </div>

      {/* RIGHT DESKTOP ACTION RAIL */}
      <div className="w-[210px] border-l border-slate-100 bg-[#FAF9FB] p-4 flex flex-col justify-center gap-2.5 shrink-0">
        {customRightActions ? (
          customRightActions
        ) : isInterestReceived || activeTab === 'requests' ? (
          <>
            <p className="text-[11px] font-semibold text-slate-500 text-center">Sent you a proposal</p>
            <button
              type="button"
              disabled={actionLoading}
              onClick={() => onInteraction(userIdNum, 'INTEREST', 'ACCEPTED')}
              className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer disabled:opacity-60"
            >
              {actionLoading ? <Loader2 size={14} className="animate-spin" /> : <Check size={15} className="stroke-[2.5]" />}
              <span>Accept Proposal</span>
            </button>
            <button
              type="button"
              disabled={actionLoading}
              onClick={() => onInteraction(userIdNum, 'INTEREST', 'DECLINED')}
              className="w-full py-2 px-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-60"
            >
              <X size={14} />
              <span>Decline</span>
            </button>
          </>
        ) : (
          <>
            {!isConnected &&
              (isInterestSent ? (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => onInteraction(userIdNum, 'UNDO_INTEREST', 'WITHDRAWN')}
                  className="w-full py-2.5 px-3 rounded-xl bg-rose-50 border border-rose-200 text-[#E21E5B] hover:bg-rose-100/70 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-60"
                >
                  {actionLoading && (actionLoadingType === 'INTEREST' || actionLoadingType === 'UNDO_INTEREST') ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <RotateCcw size={13} />
                  )}
                  <span>Withdraw Interest</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => onInteraction(userIdNum, 'INTEREST', 'PENDING')}
                  className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#E21E5B] to-[#C2185B] hover:opacity-95 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition cursor-pointer disabled:opacity-60"
                >
                  {actionLoading && (actionLoadingType === 'INTEREST' || !actionLoadingType) ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Heart size={14} className="fill-white" />
                  )}
                  <span>Send Interest</span>
                </button>
              ))}

            {onInitiateChat && (
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => onInitiateChat(profile)}
                className="w-full py-2.5 px-3 rounded-xl bg-[#5B52F5] hover:bg-[#4C43E8] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer disabled:opacity-60"
              >
                <MessageCircle size={14} className="fill-white" />
                <span>Send Message</span>
              </button>
            )}

            <button
              type="button"
              disabled={actionLoading}
              onClick={() => onInteraction(userIdNum, 'SHORTLIST', isShortlisted ? 'NONE' : 'SHORTLISTED')}
              className={`w-full py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-60 ${
                isShortlisted
                  ? 'bg-amber-50 border-amber-300 text-amber-800'
                  : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {actionLoading && actionLoadingType === 'SHORTLIST' ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Bookmark size={13} className={isShortlisted ? 'fill-amber-600 text-amber-600' : ''} />
              )}
              <span>{isShortlisted ? 'Shortlisted' : 'Shortlist'}</span>
            </button>
          </>
        )}
      </div>
    </article>
  );
}
