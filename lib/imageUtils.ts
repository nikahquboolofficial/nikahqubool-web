import { API_BASE_URL } from '@/lib/api';

export const CDN_BASE_URL = "https://cdn.nikahqubool.in";

// 👤 PREMIUM GENDER-SPECIFIC VECTOR SILHOUETTE AVATARS (Clean, Elegant, Instant Render)
export const DEFAULT_MALE_AVATAR = "/images/default-male.svg";
export const DEFAULT_FEMALE_AVATAR = "/images/default-female.svg";

function normalizeGenderValue(raw: unknown): 'male' | 'female' | '' {
  if (raw == null) return '';
  const g = String(raw).trim().toLowerCase();
  if (g === 'male' || g === 'm' || g === 'groom' || g === 'boy' || g === '1') return 'male';
  if (g === 'female' || g === 'f' || g === 'bride' || g === 'girl' || g === '2') return 'female';
  return '';
}

function getLoggedInUserGender(): 'male' | 'female' | '' {
  if (typeof window === 'undefined') return '';
  try {
    const direct = normalizeGenderValue(localStorage.getItem('user_gender') || localStorage.getItem('gender'));
    if (direct) return direct;

    const keys = ['user_details', 'user_session', 'user', 'userProfile'];
    for (const k of keys) {
      const raw = localStorage.getItem(k);
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw);
        const found = normalizeGenderValue(
          parsed?.gender ??
          parsed?.Gender ??
          parsed?.user?.gender ??
          parsed?.user?.Gender ??
          parsed?.profile?.gender ??
          parsed?.profile?.Gender ??
          parsed?.genderId ??
          parsed?.GenderId
        );
        if (found) return found;
      } catch {}
    }
  } catch {}
  return '';
}

/**
 * Gender-Specific Default Fallback Avatar:
 * - Male profile -> DEFAULT_MALE_AVATAR
 * - Female profile -> DEFAULT_FEMALE_AVATAR
 * Accepts either (userId, gender) OR (gender, userId) safely so callers can never swap args!
 * If target gender is omitted on a match card, infers the opposite of the logged-in user's gender.
 */
export const getFallbackPhoto = (
  userIdOrGender: number | string | null | undefined = 1,
  genderOrUserId?: string | number | null
): string => {
  // Check explicit gender from either argument
  const explicitFromSecond = typeof genderOrUserId === 'string' ? normalizeGenderValue(genderOrUserId) : '';
  if (explicitFromSecond === 'male') return DEFAULT_MALE_AVATAR;
  if (explicitFromSecond === 'female') return DEFAULT_FEMALE_AVATAR;

  const explicitFromFirst = typeof userIdOrGender === 'string' ? normalizeGenderValue(userIdOrGender) : '';
  if (explicitFromFirst === 'male') return DEFAULT_MALE_AVATAR;
  if (explicitFromFirst === 'female') return DEFAULT_FEMALE_AVATAR;

  // Fallback for match cards where API omitted `gender`: opposite of logged-in member's gender
  const myGender = getLoggedInUserGender();
  if (myGender === 'female') return DEFAULT_MALE_AVATAR;
  if (myGender === 'male') return DEFAULT_FEMALE_AVATAR;

  return DEFAULT_FEMALE_AVATAR;
};

/**
 * Resolves a profile image URL cleanly whether it's relative ("user-profiles/abc.webp"),
 * absolute ("https://..."), or empty/null.
 */
export const getOptimizedImageUrl = (
  path?: string | null,
  userId: number = 1,
  gender?: string | null
): string => {
  if (!path || path.trim() === '' || path === '/placeholder.png' || path === 'placeholder.png' || path === 'null' || path === 'undefined') {
    return getFallbackPhoto(userId, gender);
  }

  let cleanPath = path.trim();
  // Strip duplicate CDN prefix if backend stored procedure prepended it to an absolute URL
  cleanPath = cleanPath.replace(/^https?:\/\/cdn\.nikahqubool\.in\/(?=https?:\/\/)/, '');

  // If already a local Next.js public asset (e.g. /images/default-male.svg), absolute URL, or data URI, return as-is immediately!
  if (
    cleanPath.startsWith('/images/') ||
    cleanPath === DEFAULT_MALE_AVATAR ||
    cleanPath === DEFAULT_FEMALE_AVATAR ||
    cleanPath.startsWith('http://') ||
    cleanPath.startsWith('https://') ||
    cleanPath.startsWith('data:image/')
  ) {
    return cleanPath;
  }

  // Relative path (e.g. "user-profiles/abc.webp") joined with Cloudflare CDN
  const relative = cleanPath.startsWith('/') ? cleanPath.slice(1) : cleanPath;
  return `${CDN_BASE_URL}/${relative}`;
};

export const getBlurredPhotoUrl = (
  path?: string | null,
  userId: number = 1,
  gender?: string | null
): string => {
  return getOptimizedImageUrl(path, userId, gender);
};
