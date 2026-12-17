"use client";

/**
 * Centralized 0ms Zero-Refresh Live Sync Bus for Nikah Qubool Web.
 * Ensures uploading/changing a profile photo, completing/editing profile,
 * or subscription changes reflect INSTANTLY across Header, Bottom Dock,
 * Profile Drawer, My Profile, and Dashboard without a single page reload.
 */

export const PROFILE_PHOTO_UPDATED_EVENT = "nq_profile_photo_updated";
export const PROFILE_UPDATED_EVENT = "nq_profile_updated";

function patchStoredUserObject(storageKey: string, patch: Record<string, any>) {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : {};
    if (parsed && typeof parsed === "object") {
      const merged = { ...parsed, ...patch };
      if (parsed.user && typeof parsed.user === "object") {
        merged.user = { ...parsed.user, ...patch };
      }
      if (parsed.profile && typeof parsed.profile === "object") {
        merged.profile = { ...parsed.profile, ...patch };
      }
      localStorage.setItem(storageKey, JSON.stringify(merged));
    }
  } catch {}
}

export function broadcastProfilePhotoUpdated(photoUrl: string | null | undefined) {
  if (typeof window === "undefined") return;
  const cleanUrl = (photoUrl || "").trim();
  const patch = {
    mainPhotoUrl: cleanUrl,
    MainPhotoUrl: cleanUrl,
    photoUrl: cleanUrl,
    PhotoUrl: cleanUrl,
    profilePhoto: cleanUrl,
    avatarUrl: cleanUrl,
  };
  patchStoredUserObject("user_details", patch);
  patchStoredUserObject("user_session", patch);

  window.dispatchEvent(new CustomEvent(PROFILE_PHOTO_UPDATED_EVENT, { detail: { photoUrl: cleanUrl } }));
  window.dispatchEvent(new Event("user_photo_updated"));
  window.dispatchEvent(new Event("user_details_updated"));
  window.dispatchEvent(new CustomEvent("user_profile_updated", { detail: patch }));
  window.dispatchEvent(new CustomEvent(PROFILE_UPDATED_EVENT, { detail: patch }));
}

export function broadcastProfileUpdated(patch: Record<string, any>) {
  if (typeof window === "undefined" || !patch || typeof patch !== "object") return;
  patchStoredUserObject("user_details", patch);
  patchStoredUserObject("user_session", patch);

  if (patch.mainPhotoUrl || patch.photoUrl || patch.MainPhotoUrl || patch.PhotoUrl) {
    const photoUrl = String(patch.mainPhotoUrl || patch.photoUrl || patch.MainPhotoUrl || patch.PhotoUrl || "").trim();
    window.dispatchEvent(new CustomEvent(PROFILE_PHOTO_UPDATED_EVENT, { detail: { photoUrl } }));
  }
  window.dispatchEvent(new CustomEvent("user_profile_updated", { detail: patch }));
  window.dispatchEvent(new CustomEvent(PROFILE_UPDATED_EVENT, { detail: patch }));
}
