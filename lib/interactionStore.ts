"use client";

// 🔒 Client-Side High-Speed Interaction Persistence Store (Strictly User-ID Scoped)
// Zero cross-account leakage (no shared *_active keys) & always respects authoritative DB states.

import { getAuthToken } from "@/lib/auth";

const SHORTLIST_STORAGE_KEY_PREFIX = "persisted_shortlist_";
const INTEREST_STORAGE_KEY_PREFIX = "persisted_interest_";
const PHOTO_STORAGE_KEY_PREFIX = "persisted_photo_";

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
  } catch {}
  return 0;
}

export function saveShortlistState(targetUserId: number, isShortlisted: boolean): void {
  if (typeof window === "undefined" || !targetUserId) return;
  const currentUserId = getCurrentUserId();
  if (!currentUserId) return;
  const key = `${SHORTLIST_STORAGE_KEY_PREFIX}${currentUserId}`;
  try {
    const raw = localStorage.getItem(key);
    const map: Record<number, boolean> = raw ? JSON.parse(raw) : {};
    map[targetUserId] = isShortlisted;
    localStorage.setItem(key, JSON.stringify(map));
  } catch {}
}

export type PersistedInterestStatus = 'SENT' | 'ACCEPTED' | 'DECLINED' | 'WITHDRAWN';
export type PersistedPhotoStatus = 'SENT' | 'ACCEPTED' | 'DECLINED' | 'WITHDRAWN';

export function saveInterestSentState(targetUserId: number, status: PersistedInterestStatus = 'SENT'): void {
  if (typeof window === "undefined" || !targetUserId) return;
  const currentUserId = getCurrentUserId();
  if (!currentUserId) return;
  const key = `${INTEREST_STORAGE_KEY_PREFIX}${currentUserId}`;
  try {
    const raw = localStorage.getItem(key);
    const map: Record<number, PersistedInterestStatus | boolean> = raw ? JSON.parse(raw) : {};
    map[targetUserId] = status;
    localStorage.setItem(key, JSON.stringify(map));
  } catch {}
}

export function savePhotoRequestState(targetUserId: number, status: PersistedPhotoStatus): void {
  if (typeof window === "undefined" || !targetUserId) return;
  const currentUserId = getCurrentUserId();
  if (!currentUserId) return;
  const key = `${PHOTO_STORAGE_KEY_PREFIX}${currentUserId}`;
  try {
    const raw = localStorage.getItem(key);
    const map: Record<number, PersistedPhotoStatus> = raw ? JSON.parse(raw) : {};
    map[targetUserId] = status;
    localStorage.setItem(key, JSON.stringify(map));
  } catch {}
}

export function clearPersistedInteractions(): void {
  if (typeof window === "undefined") return;
  try {
    const currentUserId = getCurrentUserId();
    const toRemove = [
      `${SHORTLIST_STORAGE_KEY_PREFIX}active`,
      `${INTEREST_STORAGE_KEY_PREFIX}active`,
      `${PHOTO_STORAGE_KEY_PREFIX}active`,
    ];
    if (currentUserId) {
      toRemove.push(
        `${SHORTLIST_STORAGE_KEY_PREFIX}${currentUserId}`,
        `${INTEREST_STORAGE_KEY_PREFIX}${currentUserId}`,
        `${PHOTO_STORAGE_KEY_PREFIX}${currentUserId}`,
      );
    }
    toRemove.forEach((k) => localStorage.removeItem(k));
  } catch {}
}

export function applyPersistedInteractions<T extends Record<string, any>>(profiles: T[]): T[] {
  if (typeof window === "undefined" || !Array.isArray(profiles) || profiles.length === 0) {
    return profiles;
  }

  const currentUserId = getCurrentUserId();
  if (!currentUserId) return profiles;

  let shortlistMap: Record<number, boolean> = {};
  let interestMap: Record<number, PersistedInterestStatus | boolean> = {};
  let photoMap: Record<number, PersistedPhotoStatus> = {};

  try {
    const sRaw = localStorage.getItem(`${SHORTLIST_STORAGE_KEY_PREFIX}${currentUserId}`);
    if (sRaw) shortlistMap = JSON.parse(sRaw);
  } catch {}

  try {
    const iRaw = localStorage.getItem(`${INTEREST_STORAGE_KEY_PREFIX}${currentUserId}`);
    if (iRaw) interestMap = JSON.parse(iRaw);
  } catch {}

  try {
    const pRaw = localStorage.getItem(`${PHOTO_STORAGE_KEY_PREFIX}${currentUserId}`);
    if (pRaw) photoMap = JSON.parse(pRaw);
  } catch {}

  return profiles.map((p) => {
    const uId = Number(p.userId || p.UserId || 0);
    if (!uId) return p;

    let isShort = Boolean(p.isShortlisted || p.IsShortlisted);
    let intStatus = String(p.interestStatus || p.InterestStatus || 'None');
    const normInt = intStatus.toUpperCase();

    let isIntSent = Boolean(
      p.isInterestSent || p.IsInterestSent || p.hasSentInterest ||
      normInt === 'SENTPENDING' || normInt === 'SENT'
    );
    let isIntReceived = Boolean(p.isInterestReceived || p.IsInterestReceived || normInt === 'RECEIVEDPENDING');
    let isDeclinedByMe = Boolean(p.isInterestDeclinedByMe || p.IsInterestDeclinedByMe);

    // Shortlist: apply local optimistic state if present
    if (shortlistMap[uId] !== undefined) {
      isShort = Boolean(shortlistMap[uId]);
    }

    // Interest: NEVER override authoritative DB states (Accepted / Declined / ReceivedPending) with stale SENT/WITHDRAWN
    const dbIsAuthoritative = normInt === 'ACCEPTED' || normInt === 'DECLINED' || normInt === 'RECEIVEDPENDING';
    const savedInt = interestMap[uId];
    if (savedInt === 'ACCEPTED') {
      intStatus = 'Accepted';
      isIntSent = false;
      isIntReceived = false;
      isDeclinedByMe = false;
    } else if (savedInt === 'DECLINED' && normInt !== 'ACCEPTED') {
      intStatus = 'Declined';
      isIntSent = false;
      isIntReceived = false;
      isDeclinedByMe = true;
    } else if (!dbIsAuthoritative) {
      if (savedInt === 'WITHDRAWN') {
        intStatus = 'Withdrawn';
        isIntSent = false;
      } else if ((savedInt === 'SENT' || savedInt === true) && (normInt === 'NONE' || normInt === '' || normInt === 'WITHDRAWN')) {
        intStatus = 'SentPending';
        isIntSent = true;
      }
    }

    let photoStatus = String(p.photoRequestStatus || p.PhotoRequestStatus || 'None');
    const normPhoto = photoStatus.toUpperCase();
    let hasReqMyPhoto = Boolean(p.hasRequestedMyPhoto || p.HasRequestedMyPhoto);
    let hasReqPhoto = Boolean(p.hasRequestedPhoto || p.HasRequestedPhoto);

    const savedPhoto = photoMap[uId];
    if (savedPhoto === 'ACCEPTED') {
      photoStatus = 'Accepted';
      hasReqMyPhoto = false;
    } else if (savedPhoto === 'DECLINED' && normPhoto !== 'ACCEPTED' && normPhoto !== 'RECEIVEDACCEPTED') {
      photoStatus = 'Declined';
      hasReqMyPhoto = false;
    } else if (savedPhoto === 'WITHDRAWN' && normPhoto === 'SENTPENDING') {
      photoStatus = 'Withdrawn';
      hasReqPhoto = false;
    } else if (savedPhoto === 'SENT' && (normPhoto === 'NONE' || normPhoto === '' || normPhoto === 'WITHDRAWN')) {
      photoStatus = 'SentPending';
      hasReqPhoto = true;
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
      hasRequestedPhoto: hasReqPhoto,
      HasRequestedPhoto: hasReqPhoto,
    };
  });
}
