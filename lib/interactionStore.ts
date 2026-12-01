"use client";

// 🔒 Client-Side High-Speed Interaction Persistence Store
// Ensures Shortlist & Interest states survive page refreshes, tab switching & network delays

import { getAuthToken } from "@/lib/auth";

const SHORTLIST_STORAGE_KEY_PREFIX = "persisted_shortlist_";
const INTEREST_STORAGE_KEY_PREFIX = "persisted_interest_";

export function getCurrentUserId(): number {
  if (typeof window === "undefined") return 0;
  try {
    for (const key of ["user_details", "user_session", "cached_profile_details"]) {
      const raw = localStorage.getItem(key);
      if (raw) {
        const u = JSON.parse(raw);
        const id = Number(u.userId || u.UserId || u.id || u.Id || 0);
        if (id > 0) return id;
      }
    }
    // Also try decoding from JWT token if available
    const token = getAuthToken();
    if (token && token.includes(".")) {
      const parts = token.split(".");
      if (parts.length >= 2) {
        const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
        const id = Number(
          payload.userId || payload.UserId || payload.id || payload.Id ||
          payload.nameid || payload["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"] || 0
        );
        if (id > 0) return id;
      }
    }
  } catch (e) {}
  return 0;
}

export function saveShortlistState(targetUserId: number, isShortlisted: boolean): void {
  if (typeof window === "undefined" || !targetUserId) return;
  const currentUserId = getCurrentUserId();
  const keys = [
    `${SHORTLIST_STORAGE_KEY_PREFIX}${currentUserId}`,
    `${SHORTLIST_STORAGE_KEY_PREFIX}active`
  ];
  keys.forEach((key) => {
    try {
      const raw = localStorage.getItem(key);
      const map: Record<number, boolean> = raw ? JSON.parse(raw) : {};
      map[targetUserId] = isShortlisted;
      localStorage.setItem(key, JSON.stringify(map));
    } catch (e) {}
  });
}

export type PersistedInterestStatus = 'SENT' | 'ACCEPTED' | 'DECLINED' | 'WITHDRAWN';
export type PersistedPhotoStatus = 'SENT' | 'ACCEPTED' | 'DECLINED';

const PHOTO_STORAGE_KEY_PREFIX = "persisted_photo_";

export function saveInterestSentState(targetUserId: number, status: PersistedInterestStatus = 'SENT'): void {
  if (typeof window === "undefined" || !targetUserId) return;
  const currentUserId = getCurrentUserId();
  const keys = [
    `${INTEREST_STORAGE_KEY_PREFIX}${currentUserId}`,
    `${INTEREST_STORAGE_KEY_PREFIX}active`
  ];
  keys.forEach((key) => {
    try {
      const raw = localStorage.getItem(key);
      const map: Record<number, PersistedInterestStatus | boolean> = raw ? JSON.parse(raw) : {};
      map[targetUserId] = status;
      localStorage.setItem(key, JSON.stringify(map));
    } catch (e) {}
  });
}

export function savePhotoRequestState(targetUserId: number, status: PersistedPhotoStatus): void {
  if (typeof window === "undefined" || !targetUserId) return;
  const currentUserId = getCurrentUserId();
  const keys = [
    `${PHOTO_STORAGE_KEY_PREFIX}${currentUserId}`,
    `${PHOTO_STORAGE_KEY_PREFIX}active`
  ];
  keys.forEach((key) => {
    try {
      const raw = localStorage.getItem(key);
      const map: Record<number, PersistedPhotoStatus> = raw ? JSON.parse(raw) : {};
      map[targetUserId] = status;
      localStorage.setItem(key, JSON.stringify(map));
    } catch (e) {}
  });
}

export function applyPersistedInteractions<T extends Record<string, any>>(profiles: T[]): T[] {
  if (typeof window === "undefined" || !Array.isArray(profiles) || profiles.length === 0) {
    return profiles;
  }

  const currentUserId = getCurrentUserId();
  let shortlistMap: Record<number, boolean> = {};
  let interestMap: Record<number, PersistedInterestStatus | boolean> = {};
  let photoMap: Record<number, PersistedPhotoStatus> = {};

  try {
    const sRaw = localStorage.getItem(`${SHORTLIST_STORAGE_KEY_PREFIX}${currentUserId}`) || localStorage.getItem(`${SHORTLIST_STORAGE_KEY_PREFIX}active`);
    if (sRaw) shortlistMap = JSON.parse(sRaw);
  } catch (e) {}

  try {
    const iRaw = localStorage.getItem(`${INTEREST_STORAGE_KEY_PREFIX}${currentUserId}`) || localStorage.getItem(`${INTEREST_STORAGE_KEY_PREFIX}active`);
    if (iRaw) interestMap = JSON.parse(iRaw);
  } catch (e) {}

  try {
    const pRaw = localStorage.getItem(`${PHOTO_STORAGE_KEY_PREFIX}${currentUserId}`) || localStorage.getItem(`${PHOTO_STORAGE_KEY_PREFIX}active`);
    if (pRaw) photoMap = JSON.parse(pRaw);
  } catch (e) {}

  return profiles.map((p) => {
    const uId = Number(p.userId || p.UserId || 0);
    if (!uId) return p;

    let isShort = Boolean(p.isShortlisted || p.IsShortlisted);
    let intStatus = String(p.interestStatus || p.InterestStatus || 'None');
    let isIntSent = Boolean(
      p.isInterestSent || p.IsInterestSent || p.hasSentInterest ||
      intStatus === 'SentPending' || intStatus === 'Sent' || intStatus === 'SENT'
    );
    let isIntReceived = Boolean(p.isInterestReceived || p.IsInterestReceived || intStatus === 'ReceivedPending');
    let isDeclinedByMe = Boolean(p.isInterestDeclinedByMe || p.IsInterestDeclinedByMe);

    // Apply Shortlist override if present in local persistent store
    if (shortlistMap[uId] !== undefined) {
      isShort = Boolean(shortlistMap[uId]);
    } else if (isShort) {
      shortlistMap[uId] = true;
      try {
        localStorage.setItem(`${SHORTLIST_STORAGE_KEY_PREFIX}${currentUserId}`, JSON.stringify(shortlistMap));
        localStorage.setItem(`${SHORTLIST_STORAGE_KEY_PREFIX}active`, JSON.stringify(shortlistMap));
      } catch (e) {}
    }

    // Apply Interest override (respects ACCEPTED / DECLINED / WITHDRAWN / SENT without breaking DB truth)
    const savedInt = interestMap[uId];
    if (savedInt === 'ACCEPTED') {
      intStatus = 'Accepted';
      isIntSent = false;
      isIntReceived = false;
    } else if (savedInt === 'DECLINED') {
      if (intStatus !== 'Accepted' && intStatus !== 'ACCEPTED') {
        intStatus = 'Declined';
        isIntSent = false;
        isIntReceived = false;
        isDeclinedByMe = true;
      }
    } else if (savedInt === 'WITHDRAWN') {
      if (intStatus !== 'Accepted' && intStatus !== 'ACCEPTED' && intStatus !== 'ReceivedPending') {
        intStatus = 'Withdrawn';
        isIntSent = false;
      }
    } else if (savedInt === 'SENT' || savedInt === true) {
      if (intStatus === 'None' || !intStatus || intStatus === '') {
        intStatus = 'SentPending';
        isIntSent = true;
      }
    } else if (intStatus === 'Accepted' || intStatus === 'ACCEPTED') {
      interestMap[uId] = 'ACCEPTED';
      try {
        localStorage.setItem(`${INTEREST_STORAGE_KEY_PREFIX}${currentUserId}`, JSON.stringify(interestMap));
        localStorage.setItem(`${INTEREST_STORAGE_KEY_PREFIX}active`, JSON.stringify(interestMap));
      } catch (e) {}
    }

    let photoStatus = String(p.photoRequestStatus || p.PhotoRequestStatus || 'None');
    let hasReqMyPhoto = Boolean(p.hasRequestedMyPhoto || p.HasRequestedMyPhoto);
    const savedPhoto = photoMap[uId];
    if (savedPhoto === 'ACCEPTED') {
      photoStatus = 'Accepted';
      hasReqMyPhoto = false;
    } else if (savedPhoto === 'DECLINED') {
      if (photoStatus !== 'Accepted' && photoStatus !== 'ReceivedAccepted') {
        photoStatus = 'Declined';
        hasReqMyPhoto = false;
      }
    }

    return {
      ...p,
      isShortlisted: isShort,
      IsShortlisted: isShort,
      isInterestSent: isIntSent,
      IsInterestSent: isIntSent,
      hasSentInterest: isIntSent,
      isInterestReceived: isIntReceived,
      IsInterestReceived: isIntReceived,
      isInterestDeclinedByMe: isDeclinedByMe,
      IsInterestDeclinedByMe: isDeclinedByMe,
      interestStatus: intStatus,
      InterestStatus: intStatus,
      photoRequestStatus: photoStatus,
      PhotoRequestStatus: photoStatus,
      hasRequestedMyPhoto: hasReqMyPhoto,
      HasRequestedMyPhoto: hasReqMyPhoto,
    };
  });
}
