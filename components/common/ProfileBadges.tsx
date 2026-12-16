"use client";

import React from 'react';
import { Crown, Star } from 'lucide-react';

/**
 * Helper to reliably determine whether a profile is identity/document verified
 */
export function checkIsVerified(p: any): boolean {
  if (!p) return false;
  const val = (v: any) => v === true || v === 1 || v === "1" || v === "true";
  return Boolean(
    val(p.isVerified) || val(p.IsVerified) ||
    val(p.isIdentityVerified) || val(p.IsIdentityVerified) ||
    val(p.isDocumentVerified) || val(p.IsDocumentVerified) ||
    val(p.isSelfieVerified) || val(p.IsSelfieVerified) ||
    val(p.isMobileVerified) || val(p.IsMobileVerified)
  );
}

/**
 * Helper to reliably determine whether a profile is a paid VIP/Premium member
 */
export function checkIsPremium(p: any): boolean {
  if (!p) return false;
  const val = (v: any) => v === true || v === 1 || v === "1" || v === "true";
  
  if (
    val(p.isPremium) || val(p.IsPremium) ||
    val(p.isPaid) || val(p.IsPaid) ||
    val(p.isVip) || val(p.IsVip) ||
    val(p.isSubscribed) || val(p.IsSubscribed) ||
    val(p.isTargetPremium) || val(p.IsTargetPremium)
  ) {
    return true;
  }

  const mId = Number(p.membershipTypeId || p.MembershipTypeId || 0);
  if (mId > 1) return true;

  const mType = String(p.membershipType || p.MembershipType || p.planName || p.PlanName || '').toLowerCase();
  if (
    mType.includes('vip') || 
    mType.includes('premium') || 
    mType.includes('gold') || 
    mType.includes('diamond') || 
    mType.includes('platinum') || 
    mType.includes('paid')
  ) {
    return true;
  }

  return false;
}

/**
 * Helper to reliably determine whether a profile is currently Boosted / Featured
 */
export function checkIsBoosted(p: any): boolean {
  if (!p) return false;
  const val = (v: any) => v === true || v === 1 || v === "1" || v === "true";
  return Boolean(
    val(p.isBoosted) || val(p.IsBoosted) ||
    val(p.isFeatured) || val(p.IsFeatured) ||
    val(p.hasActiveBoost) || val(p.HasActiveBoost)
  );
}

/**
 * 🛡️ Official Instagram / WhatsApp Scalloped Blue Verified Seal (#0095F6)
 */
export function VerifiedBadge({ size = 19, className = "" }: { size?: number; className?: string }) {
  return (
    <span 
      title="Verified Profile" 
      className={`inline-flex items-center justify-center shrink-0 align-middle select-none cursor-help ${className}`}
    >
      <svg 
        style={{ width: size, height: size }} 
        viewBox="0 0 24 24" 
        className="shrink-0 drop-shadow-[0_1.5px_3px_rgba(0,0,0,0.3)] transition-transform hover:scale-110"
      >
        <path 
          d="M10.605 2.222a1.75 1.75 0 0 1 2.79 0l1.19 1.488a1.75 1.75 0 0 0 1.542.639l1.895-.236a1.75 1.75 0 0 1 1.973 1.973l-.236 1.895a1.75 1.75 0 0 0 .639 1.542l1.488 1.19a1.75 1.75 0 0 1 0 2.79l-1.488 1.19a1.75 1.75 0 0 0-.639 1.542l.236 1.895a1.75 1.75 0 0 1-1.973 1.973l-1.895-.236a1.75 1.75 0 0 0-1.542.639l-1.19 1.488a1.75 1.75 0 0 1-2.79 0l-1.19-1.488a1.75 1.75 0 0 0-1.542-.639l-1.895.236a1.75 1.75 0 0 1-1.973-1.973l.236-1.895a1.75 1.75 0 0 0-.639-1.542l-1.488-1.19a1.75 1.75 0 0 1 0-2.79l1.488-1.19a1.75 1.75 0 0 0 .639-1.542l-.236-1.895a1.75 1.75 0 0 1 1.973-1.973l1.895.236a1.75 1.75 0 0 0 1.542-.639l1.19-1.488z" 
          fill="#0095F6" 
        />
        <path 
          d="M8.4 12.2l2.4 2.4 4.9-4.9" 
          fill="none" 
          stroke="#ffffff" 
          strokeWidth="2.6" 
          strokeLinecap="round" 
          strokeLinejoin="round" 
        />
      </svg>
    </span>
  );
}

/**
 * 👑 Glossy Light-Gold Circle Crown Badge for VIP / Premium Members
 */
export function PremiumCrownBadge({ size = 19, className = "" }: { size?: number; className?: string }) {
  const iconSize = Math.round(size * 0.62);
  return (
    <span 
      title="VIP Premium Member" 
      style={{ width: size, height: size }}
      className={`inline-flex items-center justify-center rounded-full bg-gradient-to-br from-[#FEF08A] to-[#F59E0B] shadow-[0_1.5px_4px_rgba(0,0,0,0.28)] shrink-0 align-middle select-none cursor-help transition-transform hover:scale-110 ${className}`}
    >
      <Crown 
        style={{ width: iconSize, height: iconSize }} 
        className="fill-[#78350F] text-[#78350F] shrink-0" 
      />
    </span>
  );
}

/**
 * ⭐ Dark Slate Circle + Gold Star Badge for Boosted / Featured Profiles
 */
export function BoostedStarBadge({ size = 19, className = "" }: { size?: number; className?: string }) {
  const iconSize = Math.round(size * 0.62);
  return (
    <span 
      title="Boosted Spotlight Profile" 
      style={{ width: size, height: size }}
      className={`inline-flex items-center justify-center rounded-full bg-[#0F172A] border border-amber-400/45 shadow-[0_1.5px_4px_rgba(0,0,0,0.28)] shrink-0 align-middle select-none cursor-help transition-transform hover:scale-110 ${className}`}
    >
      <Star 
        style={{ width: iconSize, height: iconSize }} 
        className="fill-[#FBBF24] text-[#FBBF24] shrink-0" 
      />
    </span>
  );
}

/**
 * Combined Status Icons Component:
 * Displays [Gold Crown] [Dark Gold Star] [Instagram Blue Verified Seal] side-by-side cleanly.
 */
export function ProfileStatusIcons({
  profile,
  isVerified: explicitVerified,
  isPremium: explicitPremium,
  isBoosted: explicitBoosted,
  size = 19,
  className = ""
}: {
  profile?: any;
  isVerified?: boolean;
  isPremium?: boolean;
  isBoosted?: boolean;
  size?: number;
  className?: string;
}) {
  const verified = explicitVerified !== undefined ? explicitVerified : checkIsVerified(profile);
  const premium = explicitPremium !== undefined ? explicitPremium : checkIsPremium(profile);
  const boosted = explicitBoosted !== undefined ? explicitBoosted : checkIsBoosted(profile);

  if (!verified && !premium && !boosted) return null;

  return (
    <span className={`inline-flex items-center gap-1 shrink-0 align-middle ${className}`}>
      {premium && <PremiumCrownBadge size={size} />}
      {boosted && <BoostedStarBadge size={size} />}
      {verified && <VerifiedBadge size={size} />}
    </span>
  );
}
