import { API_BASE_URL } from '@/lib/api';

export const CDN_BASE_URL = "https://cdn.nikahqubool.in";

// 👤 PREMIUM GENDER-SPECIFIC VECTOR SILHOUETTE AVATARS (Clean, Elegant, Instant Render)
export const DEFAULT_MALE_AVATAR = "/images/default-male.svg";
export const DEFAULT_FEMALE_AVATAR = "/images/default-female.svg";

// 👤 Default Fallback Avatar Photos (Gender-Specific: Male -> Male Silhouette, Female -> Female Silhouette)
// If backend match row omits `gender`, automatically infers the opposite of the logged-in user's gender!
export const getFallbackPhoto = (userId: number = 1, gender?: string | null): string => {
  const g = String(gender || '').trim().toLowerCase();
  if (g === 'male' || g === 'm' || g === 'groom' || g === 'boy') {
    return DEFAULT_MALE_AVATAR;
  }
  if (g === 'female' || g === 'f' || g === 'bride' || g === 'girl') {
    return DEFAULT_FEMALE_AVATAR;
  }
  if (typeof window !== 'undefined') {
    try {
      const userRaw = localStorage.getItem('user') || localStorage.getItem('userProfile') || '';
      const storedGender = (localStorage.getItem('user_gender') || '').trim().toLowerCase();
      let myGender = storedGender;
      if (!myGender && userRaw) {
        const parsed = JSON.parse(userRaw);
        myGender = String(parsed?.gender || parsed?.Gender || '').trim().toLowerCase();
      }
      // Matrimony matches are opposite gender of logged-in member
      if (myGender === 'female' || myGender === 'f') return DEFAULT_MALE_AVATAR;
      if (myGender === 'male' || myGender === 'm') return DEFAULT_FEMALE_AVATAR;
    } catch {}
  }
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

  // If already absolute URL or data URI, return as-is immediately!
  if (cleanPath.startsWith('http://') || cleanPath.startsWith('https://') || cleanPath.startsWith('data:image/')) {
    return cleanPath;
  }

  // Relative path (e.g. "user-profiles/abc.webp") joined with Cloudflare CDN
  const relative = cleanPath.startsWith('/') ? cleanPath.slice(1) : cleanPath;
  return `${CDN_BASE_URL}/${relative}`;
};

export const getBlurredPhotoUrl = (
  path?: string | null,
  userId: number = 1,
  gender: string = 'Female'
): string => {
  return getOptimizedImageUrl(path, userId, gender);
};
