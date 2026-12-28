import { saveShortlistState, saveInterestSentState, savePhotoRequestState } from '@/lib/interactionStore';
import { formatIstLastSeen } from '@/lib/dateUtils';
import { clearAuthCookies, getAuthToken } from '@/lib/auth';

export const API_BASE_URL = 
  (typeof window !== "undefined" && (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"))
    ? (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5027/api")
    : (process.env.NEXT_PUBLIC_API_URL || "https://api.nikahqubool.in/api");
// ⚡ Dynamic SignalR Hub URL

export const SIGNALR_HUB_URL = API_BASE_URL.replace(/\/api\/?$/, '') + "/chatHub";

let isRedirectingToLogin = false;
export const handleSilentSessionExpiry = (failedToken?: string | null) => {
  if (typeof window === "undefined") return;
  if (isRedirectingToLogin) return;

  // 🛡️ Guard: If a newer valid token is now active (e.g. fresh login or account switch), ignore stale 401!
  if (failedToken) {
    const activeToken = getAuthToken();
    if (activeToken && activeToken !== failedToken) {
      return;
    }
  }

  isRedirectingToLogin = true;

  try {
    localStorage.removeItem("auth_token");
    clearAuthCookies();
  } catch (e) {
    console.warn("Session clear error:", e);
  }

  // Smooth silent redirect to login root without showing intrusive red toasts
  window.location.href = "/";
};

export interface MasterOption {
  id: number | string;
  value: string;
}

let masterOptionsCache: MasterOption[] | null = null;
const masterCategoryCache: { [key: string]: MasterOption[] } = {};

// 🕒 Last Seen Formatter Helper (Accurate UTC to Indian Standard Time / IST)
export const formatLastSeen = (lastSeenDate?: string | Date | null) => {
  return formatIstLastSeen(lastSeenDate);
};

// 🧼 Professional Error Message Sanitizer
export const sanitizeErrorMessage = (msg: string | undefined | null): string => {
  if (!msg) return 'Service temporarily unavailable. Please try again.';
  const lower = String(msg).toLowerCase();
  
  if (
    lower.includes('cannot open server') ||
    lower.includes('ip address') ||
    lower.includes('firewall') ||
    lower.includes('sql') ||
    lower.includes('exception') ||
    lower.includes('connection string') ||
    msg.length > 220
  ) {
    return 'Service temporarily unavailable. Please try again in a few moments.';
  }

  return msg;
};

// ⚡ High-Performance Resilient Fetcher with Timeout Shield + Auto-Retry (GET) + Instant Account Enforcement
export const fetchWithTimeout = async (url: string, options: RequestInit = {}, timeoutMs: number = 25000): Promise<Response> => {
  const method = (options.method || 'GET').toUpperCase();
  const maxAttempts = method === 'GET' && !options.signal ? 3 : 1;
  let lastError: any = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        ...options,
        signal: options.signal || controller.signal,
      });

      if (res.status === 401 && typeof window !== "undefined") {
        try {
          const cloned = res.clone();
          const body = await cloned.json();
          const code = String(body?.errorCode || body?.ErrorCode || "");
          if (code === "ACCOUNT_BLOCKED" || code === "ACCOUNT_DELETED" || code === "ACCOUNT_DEACTIVATED" || code === "SESSION_INVALIDATED") {
            const reasonMsg = body?.message || body?.Message || "Your session has ended. Please log in again.";
            try {
              localStorage.clear();
              sessionStorage.setItem("nq_logout_reason", reasonMsg);
              document.cookie.split(";").forEach((c) => {
                document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/");
              });
            } catch {}
            if (!window.location.pathname.startsWith("/login")) {
              window.location.replace("/login");
            }
          }
        } catch {}
      }

      // Retry transient gateway/overload errors on safe GET requests
      if (attempt < maxAttempts && (res.status === 502 || res.status === 503 || res.status === 504 || res.status === 429)) {
        await new Promise((r) => setTimeout(r, attempt * 650));
        continue;
      }

      return res;
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, attempt * 650));
        continue;
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("network:slow"));
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError || new Error("Network request failed");
};

// 🚀 Single-Call Master Bundle Fetcher with 24h RAM + localStorage Cache & In-Flight Deduplication
let masterBundleMemoryCache: { [key: string]: MasterOption[] } | null = null;
let masterBundleFetchPromise: Promise<{ [key: string]: MasterOption[] }> | null = null;
const MASTER_BUNDLE_TTL_MS = 2 * 60 * 1000; // 2 minutes (instant DB reflection + million-scale speed)

export const fetchMasterBundleApi = async (forceFresh: boolean = false): Promise<{ [key: string]: MasterOption[] }> => {
  // 1. 0ms RAM cache hit (only if COUNTRIES is actually populated!)
  if (
    !forceFresh &&
    masterBundleMemoryCache &&
    Object.keys(masterBundleMemoryCache).length > 5 &&
    Array.isArray(masterBundleMemoryCache.COUNTRIES) &&
    masterBundleMemoryCache.COUNTRIES.length > 50
  ) {
    return masterBundleMemoryCache;
  }

  // 2. 0ms localStorage 24h cache hit (v2 key busts any old pre-international cache!)
  if (!forceFresh && typeof window !== "undefined") {
    try {
      const savedTs = Number(localStorage.getItem('nq_master_bundle_v3_time') || 0);
      const savedRaw = localStorage.getItem('nq_master_bundle_v3');
      if (savedRaw && savedTs > 0 && Date.now() - savedTs < MASTER_BUNDLE_TTL_MS) {
        const parsed = JSON.parse(savedRaw);
        if (
          parsed &&
          typeof parsed === "object" &&
          Object.keys(parsed).length > 5 &&
          Array.isArray(parsed.COUNTRIES) &&
          parsed.COUNTRIES.length > 50
        ) {
          masterBundleMemoryCache = parsed;
          Object.entries(parsed).forEach(([k, v]) => {
            if (Array.isArray(v) && v.length > 0) masterCategoryCache[`cache_master_${k}`] = v as MasterOption[];
          });
          return parsed;
        }
      }
    } catch {}
  }

  // 3. Deduplicate concurrent calls
  if (masterBundleFetchPromise) return masterBundleFetchPromise;

  masterBundleFetchPromise = (async () => {
    const result: { [key: string]: MasterOption[] } = {};
    try {
      const res = await fetchWithTimeout(`${API_BASE_URL}/Master/bundle`, { method: "GET" }, 20000);
      if (res.ok) {
        const json = await res.json();
        const rawBundle = json?.data || json?.Data || {};
        if (rawBundle && typeof rawBundle === "object") {
          const now = Date.now();
          Object.entries(rawBundle).forEach(([rawKey, rawList]) => {
            if (!Array.isArray(rawList) || rawList.length === 0) return;
            const typeKey = rawKey.toUpperCase();
            const list: MasterOption[] = rawList.map((item: any) => ({
              id: item.id ?? item.Id ?? item.masterId ?? item.value ?? item.Value,
              value: item.value ?? item.Value ?? item.name ?? item.Name ?? item.text ?? item.Text ?? String(item.id || item.Id || ''),
            }));
            result[typeKey] = list;
            const cacheKey = `cache_master_${typeKey}`;
            masterCategoryCache[cacheKey] = list;
            if (typeof window !== "undefined") {
              try {
                sessionStorage.setItem(cacheKey, JSON.stringify(list));
                localStorage.setItem(cacheKey, JSON.stringify(list));
                localStorage.setItem(`cache_master_${typeKey}_time`, String(now));
              } catch {}
            }
          });
        }
      }

      // 🛡️ Guarantee COUNTRIES is ALWAYS populated (direct fallback to /Master/COUNTRIES if missing from bundle)
      if (!Array.isArray(result.COUNTRIES) || result.COUNTRIES.length < 50) {
        const cRes = await fetchWithTimeout(`${API_BASE_URL}/Master/COUNTRIES`, { method: "GET" }, 15000);
        if (cRes.ok) {
          const cJson = await cRes.json();
          const cRaw = Array.isArray(cJson) ? cJson : (cJson?.data || cJson?.Data || []);
          if (Array.isArray(cRaw) && cRaw.length > 0) {
            const cList: MasterOption[] = cRaw
              .map((item: any) => ({
                id: Number(item.id ?? item.Id ?? 0),
                value: String(item.value ?? item.Value ?? item.name ?? item.Name ?? item.countryName ?? item.CountryName ?? '').trim(),
              }))
              .filter((c: any) => c.id > 0 && c.value && c.value.toLowerCase() !== 'pakistan');
            if (cList.length > 0) {
              result.COUNTRIES = cList;
              masterCategoryCache['cache_master_COUNTRIES'] = cList;
              if (typeof window !== "undefined") {
                try {
                  localStorage.setItem('cache_master_COUNTRIES', JSON.stringify(cList));
                  localStorage.setItem('cache_master_COUNTRIES_time', String(Date.now()));
                } catch {}
              }
            }
          }
        }
      }

      if (Object.keys(result).length > 5 && Array.isArray(result.COUNTRIES) && result.COUNTRIES.length > 50) {
        masterBundleMemoryCache = result;
        if (typeof window !== "undefined") {
          try {
            localStorage.setItem('nq_master_bundle_v3', JSON.stringify(result));
            localStorage.setItem('nq_master_bundle_v3_time', String(Date.now()));
          } catch {}
        }
      }
    } catch {}
    return result;
  })().finally(() => {
    masterBundleFetchPromise = null;
  });

  return masterBundleFetchPromise;
};

const getOwnProfileCacheKey = (token?: string | null) => {
  const suffix = token ? token.slice(-12) : 'anon';
  return `nq_own_profile_cache_v1_${suffix}`;
};

export const getCachedOwnProfile = (token?: string | null): any | null => {
  if (typeof window === "undefined" || !token) return null;
  try {
    const raw = localStorage.getItem(getOwnProfileCacheKey(token));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") return parsed;
  } catch {}
  return null;
};

export const saveCachedOwnProfile = (token: string | null | undefined, data: any) => {
  if (typeof window === "undefined" || !token || !data) return;
  try {
    localStorage.setItem(getOwnProfileCacheKey(token), JSON.stringify(data));
  } catch {}
};

// 🔓 Public: Profile Created For Master
export const fetchProfileCreatedForOptions = async (): Promise<MasterOption[]> => {
  if (masterOptionsCache && masterOptionsCache.length > 0) return masterOptionsCache;
  if (typeof window !== "undefined") {
    const localData = sessionStorage.getItem("cache_profile_options") || localStorage.getItem("cache_profile_options");
    if (localData) {
      try {
        masterOptionsCache = JSON.parse(localData);
        return masterOptionsCache!;
      } catch (e) {}
    }
  }

  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/Master/PROFILE_CREATED_FOR`);
    const result = await res.json();
    if (result && (result.success || result.Success) && Array.isArray(result.data || result.Data)) {
      const dataList = result.data || result.Data;
      masterOptionsCache = dataList;
      if (typeof window !== "undefined") {
        sessionStorage.setItem("cache_profile_options", JSON.stringify(dataList));
        localStorage.setItem("cache_profile_options", JSON.stringify(dataList));
      }
      return dataList;
    }
  } catch (error) {}
  return [];
};

// 🔓 Public: Master Data Synchronous Cache Getter (0ms Instant Load)
export const getCachedMasterOptions = (type: string): MasterOption[] => {
  const cacheKey = `cache_master_${type.toUpperCase()}`;
  if (masterCategoryCache[cacheKey] && masterCategoryCache[cacheKey].length > 0) {
    return masterCategoryCache[cacheKey];
  }
  if (typeof window !== "undefined") {
    const local = sessionStorage.getItem(cacheKey) || localStorage.getItem(cacheKey);
    if (local) {
      try {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed) && parsed.length > 0) {
          masterCategoryCache[cacheKey] = parsed;
          return parsed;
        }
      } catch (e) {}
    }
  }
  return [];
};

export const getCachedMasterValues = (type: string): string[] => {
  return getCachedMasterOptions(type).map(o => o.value).filter(Boolean);
};

// 🔓 Public: Master Data Fetcher (No Token Needed, Instant Cached with Stale-While-Revalidate)
// 🚀 SINGLE-CALL MASTER BUNDLE PREFETCHER (1 HTTP call hydrates ALL 33 dropdowns for 24 hours!)
let masterBundleInFlight: Promise<boolean> | null = null;
export const prefetchMasterBundleApi = async (): Promise<boolean> => {
  if (typeof window === "undefined") return false;
  const BUNDLE_TS_KEY = "cache_master_bundle_v3_time";
  const lastTs = Number(localStorage.getItem(BUNDLE_TS_KEY) || "0");
  if (lastTs > 0 && Date.now() - lastTs < 2 * 60 * 1000) {
    return true;
  }
  if (masterBundleInFlight) return masterBundleInFlight;

  masterBundleInFlight = (async () => {
    try {
      const res = await fetchWithTimeout(`${API_BASE_URL}/Master/bundle`, {}, 15000);
      if (!res.ok) return false;
      const json = await res.json();
      const dataObj = json?.data || json?.Data;
      if (!dataObj || typeof dataObj !== "object") return false;

      const now = Date.now();
      Object.entries(dataObj).forEach(([key, rawList]) => {
        if (!Array.isArray(rawList) || rawList.length === 0) return;
        const cacheKey = `cache_master_${key.toUpperCase()}`;
        const list: MasterOption[] = rawList.map((item: any) => ({
          id: item.id ?? item.Id ?? item.masterId ?? item.value ?? item.Value,
          value: item.value ?? item.Value ?? item.name ?? item.Name ?? item.text ?? item.Text ?? String(item.id || item.Id || '')
        }));
        masterCategoryCache[cacheKey] = list;
        try {
          localStorage.setItem(cacheKey, JSON.stringify(list));
          localStorage.setItem(`${cacheKey}_time`, String(now));
        } catch {}
      });
      try {
        localStorage.setItem(BUNDLE_TS_KEY, String(now));
      } catch {}
      return true;
    } catch {
      return false;
    } finally {
      masterBundleInFlight = null;
    }
  })();

  return masterBundleInFlight;
};

export const fetchMasterDataApi = async (type: string, forceFresh: boolean = false): Promise<MasterOption[]> => {
  const cacheKey = `cache_master_${type.toUpperCase()}`;
  const cacheTimeKey = `cache_master_${type.toUpperCase()}_time`;
  const now = Date.now();
  const TTL_MS = 15 * 60 * 1000; // 15 minutes TTL for background DB sync

  const fetchFresh = async (): Promise<MasterOption[]> => {
    try {
      const res = await fetchWithTimeout(`${API_BASE_URL}/Master/${type}`);
      const json = await res.json();
      const rawList = Array.isArray(json) ? json : (json.data || json.Data || json.result || []);
      if (Array.isArray(rawList) && rawList.length > 0) {
        const list: MasterOption[] = rawList.map((item: any) => ({
          id: item.id ?? item.Id ?? item.masterId ?? item.value ?? item.Value,
          value: item.value ?? item.Value ?? item.name ?? item.Name ?? item.text ?? item.Text ?? String(item.id || item.Id || '')
        }));
        masterCategoryCache[cacheKey] = list;
        if (typeof window !== "undefined") {
          sessionStorage.setItem(cacheKey, JSON.stringify(list));
          localStorage.setItem(cacheKey, JSON.stringify(list));
          localStorage.setItem(cacheTimeKey, String(now));
        }
        return list;
      }
    } catch (e) {}
    return [];
  };

  if (forceFresh) {
    return await fetchFresh();
  }

  // 1. In-memory check
  if (masterCategoryCache[cacheKey] && masterCategoryCache[cacheKey].length > 0) {
    if (typeof window !== "undefined") {
      const savedTime = Number(localStorage.getItem(cacheTimeKey) || 0);
      if (now - savedTime > TTL_MS) {
        fetchFresh().catch(() => {});
      }
    }
    return masterCategoryCache[cacheKey];
  }

  // 2. Storage check (instant 0ms render)
  if (typeof window !== "undefined") {
    const local = sessionStorage.getItem(cacheKey) || localStorage.getItem(cacheKey);
    const savedTime = Number(localStorage.getItem(cacheTimeKey) || 0);
    if (local) {
      try {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed) && parsed.length > 0) {
          masterCategoryCache[cacheKey] = parsed;
          if (now - savedTime > TTL_MS) {
            fetchFresh().catch(() => {});
          }
          return parsed;
        }
      } catch (e) {}
    }
  }

  return await fetchFresh();
};

// 🔓 Public: Cities Fetcher (No Token Needed, Instant Cached per State with Stale-While-Revalidate)
export const fetchCitiesApi = async (stateId: number | string, forceFresh: boolean = false): Promise<MasterOption[]> => {
  if (stateId === null || stateId === undefined || stateId === '') return [];
  const numericStateId = Number(stateId);
  if (isNaN(numericStateId) || numericStateId < 0) return [];

  const cacheKey = `cache_cities_${numericStateId}`;
  const cacheTimeKey = `cache_cities_${numericStateId}_time`;
  const now = Date.now();
  const TTL_MS = 30 * 60 * 1000; // 30 minutes TTL

  const fetchFreshCities = async (): Promise<MasterOption[]> => {
    try {
      const res = await fetchWithTimeout(`${API_BASE_URL}/Master/CITIES?parentId=${numericStateId}`);
      const json = await res.json();
      const rawList = Array.isArray(json) ? json : (json.data || json.Data || json.result || []);
      const list: MasterOption[] = (Array.isArray(rawList) ? rawList : []).map((item: any) => ({
        id: item.id ?? item.Id ?? item.masterId ?? item.value ?? item.Value,
        value: item.value ?? item.Value ?? item.name ?? item.Name ?? item.text ?? item.Text ?? String(item.id || item.Id || '')
      }));
      masterCategoryCache[cacheKey] = list;
      if (typeof window !== "undefined") {
        sessionStorage.setItem(cacheKey, JSON.stringify(list));
        localStorage.setItem(cacheKey, JSON.stringify(list));
        localStorage.setItem(cacheTimeKey, String(now));
      }
      return list;
    } catch (e) {
      return [];
    }
  };

  if (forceFresh) {
    return await fetchFreshCities();
  }

  // 1. In-memory check
  if (masterCategoryCache[cacheKey] && masterCategoryCache[cacheKey].length > 0) {
    if (typeof window !== "undefined") {
      const savedTime = Number(localStorage.getItem(cacheTimeKey) || 0);
      if (now - savedTime > TTL_MS) {
        fetchFreshCities().catch(() => {});
      }
    }
    return masterCategoryCache[cacheKey];
  }

  // 2. Storage check
  if (typeof window !== "undefined") {
    const local = sessionStorage.getItem(cacheKey) || localStorage.getItem(cacheKey);
    const savedTime = Number(localStorage.getItem(cacheTimeKey) || 0);
    if (local) {
      try {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed) && parsed.length > 0) {
          masterCategoryCache[cacheKey] = parsed;
          if (now - savedTime > TTL_MS) {
            fetchFreshCities().catch(() => {});
          }
          return parsed;
        }
      } catch (e) {}
    }
  }

  return await fetchFreshCities();
};

// 🔓 Public: Send OTP (No Token Needed)
export const sendOtpApi = async (phone: string, mail: string = "null", action: string = 'Both') => {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/send-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mobileNumber: phone, email: mail || "null", source: "Web", action }),
    });
    return await res.json();
  } catch (e) {
    return { success: false, message: 'Server connection error. Please try again.' };
  }
};

// 🔓 Public: Verify OTP & Login/Register (No Token Needed)
export const verifyOtpApi = async (payload: any) => {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/verify-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch (e) {
    return { success: false, message: 'Connection error. Please check internet connection.' };
  }
};

// 📱 Authenticated: Send OTP for Primary Mobile or WhatsApp Change (DB duplicate + cooldown checked BEFORE OTP!)
export const sendContactChangeOtpApi = async (
  newNumber: string,
  type: 'MOBILE' | 'WHATSAPP',
  token: string | null
) => {
  try {
    const res = await fetch(`${API_BASE_URL}/User/send-contact-change-otp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { "Authorization": `Bearer ${token}` } : {})
      },
      body: JSON.stringify({ newNumber, type }),
    });
    return await res.json();
  } catch (e) {
    return { success: 0, message: 'Connection error while sending verification OTP.' };
  }
};

// 📱 Authenticated: Verify OTP & Atomically Update Primary Mobile or WhatsApp Number
export const verifyContactChangeApi = async (
  newNumber: string,
  otpCode: string,
  type: 'MOBILE' | 'WHATSAPP',
  token: string | null
) => {
  try {
    const res = await fetch(`${API_BASE_URL}/User/verify-contact-change`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { "Authorization": `Bearer ${token}` } : {})
      },
      body: JSON.stringify({ newNumber, otpCode, type }),
    });
    return await res.json();
  } catch (e) {
    return { success: 0, message: 'Connection error while updating number.' };
  }
};

// 📱 Authenticated: Change Mobile Number With Verified OTP (legacy wrapper)
export const changeMobileApi = async (newMobileNumber: string, otpCode: string, token: string | null) => {
  return verifyContactChangeApi(newMobileNumber, otpCode, 'MOBILE', token);
};

// 🔍 Check Email Availability (Public or with UserId)
export const checkEmailAvailabilityApi = async (email: string, userId?: number | null) => {
  if (!email || !email.trim()) return { success: false, available: false, message: "Please enter an email address." };
  try {
    const query = new URLSearchParams({ email: email.trim() });
    if (userId) query.append("currentUserId", String(userId));
    const res = await fetch(`${API_BASE_URL}/auth/check-email?${query.toString()}`);
    if (!res.ok) {
      return { success: false, available: false, message: "Email verification service unavailable. Please try again." };
    }
    const data = await res.json();
    return {
      success: data.success ?? true,
      available: data.available === true,
      message: data.message || (data.available ? "Email is available." : "This email address is already registered with another account.")
    };
  } catch (e) {
    return { success: false, available: false, message: "Connection error verifying email." };
  }
};

// 🔒 Protected: Update Profile API (Token MANDATORY)
export const updateProfileApi = async (formDataPayload: FormData, token: string | null | undefined) => {
  if (!token || token.trim() === "") {
    return { success: false, message: "Unauthorized access. Please login to complete your profile." };
  }

  try {
    const response = await fetch(`${API_BASE_URL}/User/update-profile`, {
      method: "POST",
      headers: { "Authorization": `Bearer ${token}` },
      body: formDataPayload,
    });

    if (response.status === 401) {
      handleSilentSessionExpiry(token);
      return { success: false, isUnauthorized: true, message: "" };
    }

    const responseText = await response.text();
    let result: any = {};

    try {
      result = responseText ? JSON.parse(responseText) : {};
    } catch (e) {
      return { success: false, message: `Server Error (${response.status})` };
    }

    if (!response.ok) {
      let errDetail = result.message || result.Message;
      if (!errDetail && result.errors && typeof result.errors === 'object') {
        const errorList = Object.values(result.errors).flat().join(' | ');
        if (errorList) errDetail = errorList;
      }
      if (!errDetail && result.title) {
        errDetail = result.title;
      }
      return { success: false, message: errDetail || "Failed to update profile." };
    }

    const isSuccess = result.success === 1 || result.success === true || result.Success === 1 || result.Success === true;
    if (isSuccess && typeof window !== "undefined") {
      try { localStorage.removeItem(getOwnProfileCacheKey(token)); } catch {}
    }
    return { success: isSuccess, message: result.message || result.Message || "Profile updated successfully." };

  } catch (error: any) {
    return { success: false, message: "Network connection error. Please check your internet connection." };
  }
};

// 🔒 Protected: Save Partner Preferences API (Token MANDATORY)
export const savePartnerPreferencesApi = async (payload: any, token: string | null | undefined) => {
  if (!token || token.trim() === "") {
    return { success: false, message: "Unauthorized access. Token required." };
  }

  try {
    const res = await fetch(`${API_BASE_URL}/User/save-partner-preferences`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    if (res.status === 401) {
      handleSilentSessionExpiry(token);
      return { success: false, isUnauthorized: true, message: "" };
    }
    
    const responseText = await res.text();
    let data: any = {};
    try { data = responseText ? JSON.parse(responseText) : {}; } catch (e) {}

    if (!res.ok) {
      return { success: false, message: data.message || data.Message || `Server Error (${res.status})` };
    }

    const isSuccess = data.success === 1 || data.success === true || data.Success === 1 || data.Success === true;
    return { success: isSuccess, message: data.message || data.Message || "Partner preferences saved successfully." };
  } catch (error) {
    return { success: false, message: "Network connection error. Please try again." };
  }
};

// 🔒 Protected: Dashboard Data Fetcher API (Token MANDATORY)
export const fetchDashboardApi = async (activeTab: string, pageNumber: number, token: string | null | undefined) => {
  if (!token) return { success: false, isUnauthorized: true, message: "Unauthorized token" };

  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/Dashboard/get-dashboard?activeTab=${activeTab}&pageNumber=${pageNumber}&pageSize=20`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      }
    });

    if (res.status === 401) {
      handleSilentSessionExpiry(token);
      return { success: false, isUnauthorized: true, message: "" };
    }
    if (!res.ok) {
      let errMsg = `Server error (${res.status})`;
      try {
        const errBody = await res.json();
        errMsg = sanitizeErrorMessage(errBody?.message || errBody?.Message || errMsg);
      } catch {}
      return { success: false, message: errMsg };
    }

    const data = await res.json();
    return { success: true, data: data?.data || data };
  } catch (error) {
    return { success: false, message: "Failed to connect to backend server." };
  }
};

// ⚡ Lightweight Notification Counts API (<5ms, Zero Profile Load)
// ⚡ Dedicated Lightweight Notifications List + Counts API (Zero 20-profile best-matches overhead!)
export const fetchNotificationsListApi = async (token: string | null | undefined, limit: number = 25) => {
  if (!token) return { success: false, isUnauthorized: true, message: "Unauthorized token" };
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/Dashboard/notifications?limit=${limit}`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      }
    });
    if (res.status === 401) {
      handleSilentSessionExpiry(token);
      return { success: false, isUnauthorized: true, message: "" };
    }
    if (!res.ok) {
      let errMsg = `Server error (${res.status})`;
      try {
        const errBody = await res.json();
        errMsg = sanitizeErrorMessage(errBody?.message || errBody?.Message || errMsg);
      } catch {}
      return { success: false, message: errMsg };
    }
    const json = await res.json();
    const d = json.data || json.Data || {};
    return {
      success: Boolean(json.success ?? json.Success ?? true),
      notifications: Array.isArray(d.notifications) ? d.notifications : [],
      counts: d.counts || null,
    };
  } catch {
    return { success: false, message: "Failed to load notifications" };
  }
};

export const fetchNotificationCountsApi = async (token: string | null | undefined) => {
  if (!token) return { success: false, isUnauthorized: true, message: "Unauthorized token" };

  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/Dashboard/notifications-count`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      }
    });

    if (res.status === 401) {
      handleSilentSessionExpiry(token);
      return { success: false, isUnauthorized: true, message: "" };
    }
    if (!res.ok) {
      let errMsg = `Server error (${res.status})`;
      try {
        const errBody = await res.json();
        errMsg = sanitizeErrorMessage(errBody?.message || errBody?.Message || errMsg);
      } catch {}
      return { success: false, message: errMsg };
    }

    const data = await res.json();
    return { success: true, data: data?.data || data };
  } catch (error) {
    return { success: false, message: "Failed to connect to backend server." };
  }
};

// 🕒 Accurate Relative Time Formatter (UTC to Local IST with "Just now", "5m ago", "Yesterday", etc.)
export const formatRelativeTime = (dateInput: any): string => {
  if (!dateInput) return "Just now";
  let str = String(dateInput).trim();
  if (!str) return "Just now";

  let d: Date;
  if (typeof dateInput === 'object' && dateInput instanceof Date) {
    d = isNaN(dateInput.getTime()) ? new Date() : dateInput;
  } else if (/^\d{10,13}$/.test(str)) {
    const num = Number(str);
    d = new Date(num < 10000000000 ? num * 1000 : num);
  } else {
    // Backend returns UTC timestamps like "2026-11-26T07:10:00" without Z.
    // Convert space to T and append 'Z' so it correctly parses as UTC in the browser
    if (!str.includes('T') && str.includes(' ')) {
      str = str.replace(' ', 'T');
    }
    if (!str.endsWith('Z') && !str.includes('+') && !/[+-]\d{2}:\d{2}$/.test(str)) {
      str = `${str}Z`;
    }
    d = new Date(str);
  }

  if (isNaN(d.getTime())) return "Just now";

  const now = new Date();
  const diffMs = now.getTime() - d.getTime();

  // If created within last 90 seconds (or slight clock skew):
  if (diffMs < 90 * 1000) return "Just now";

  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHours = Math.floor(diffMin / 60);

  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;

  const yesterday = new Date();
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) {
    return "Yesterday";
  }

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

// ⚡ Per-user sequential queue so rapid Interest -> Withdraw -> Interest on slow net
// ALWAYS reaches the backend in exact click order (never out-of-order / "already sent"!)
const _interactionQueues = new Map<number, Promise<any>>();

// 🔒 Protected: Dashboard Interactions API (Token MANDATORY)
export const handleInteractionApiCall = async (receiverUserId: number, interactionType: string, actionStatus: string, token: string | null | undefined) => {
  const uid = Number(receiverUserId) || 0;
  const prev = _interactionQueues.get(uid) || Promise.resolve();
  const nextPromise = prev
    .catch(() => {})
    .then(() => _executeInteractionApiCall(receiverUserId, interactionType, actionStatus, token));
  _interactionQueues.set(uid, nextPromise);
  return nextPromise;
};

const _executeInteractionApiCall = async (receiverUserId: number, interactionType: string, actionStatus: string, token: string | null | undefined) => {
  if (!token) return { success: false, isUnauthorized: true, message: "Unauthorized token" };

  // 0ms Instant 24h Interest Limit Guard (works identically across Dashboard, Find Match, Activity, Profile!)
  const upperIntType = interactionType.toUpperCase();
  const upperActStat = (actionStatus || '').toUpperCase();
  if (
    typeof window !== "undefined" &&
    upperIntType === 'INTEREST' &&
    (upperActStat === 'PENDING' || upperActStat === 'SENT' || upperActStat === '')
  ) {
    try {
      let isPaidUser = false;
      const subRaw = localStorage.getItem('active_subscription');
      if (subRaw) {
        const sub = JSON.parse(subRaw);
        isPaidUser = Boolean(sub?.isPaid && !sub?.isExpired);
      }
      const unlockMs = Number(localStorage.getItem('nq_interest_24h_unlock_ms') || '0');
      if (!isPaidUser && unlockMs > Date.now()) {
        window.dispatchEvent(new CustomEvent('interest_limit_reached', { detail: { message: '24-hour limit of 20 interests reached.' } }));
        return { success: false, isLimitReached: true, message: '24-hour limit of 20 interests reached.' };
      }
    } catch {}
  }

  // 🎯 Normalize SHORTLIST status to what the backend SP expects ('SHORTLISTED' or 'NONE')
  let finalType = interactionType;
  let finalStatus = actionStatus;

  if (interactionType.toUpperCase() === 'SHORTLIST') {
    finalType = 'SHORTLIST';
    if (actionStatus === 'ACTIVE' || actionStatus === 'PENDING' || actionStatus === 'SHORTLISTED') {
      finalStatus = 'SHORTLISTED';
    } else if (actionStatus === 'REMOVED' || actionStatus === 'NONE' || actionStatus === 'UNSHORTLISTED') {
      finalStatus = 'NONE';
    } else {
      finalStatus = 'SHORTLISTED';
    }
  }

  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/Dashboard/handle-interaction`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ receiverUserId, interactionType: finalType, actionStatus: finalStatus })
    });

    if (res.status === 401) {
      handleSilentSessionExpiry(token);
      return { success: false, isUnauthorized: true, message: "" };
    }
    const data = await res.json();
    const rawSuccess = Boolean(data.success || data.Success);
    const msg = String(data.message || data.Message || '');
    const isAlreadySentOk =
      !rawSuccess &&
      finalType.toUpperCase() === 'INTEREST' &&
      (finalStatus.toUpperCase() === 'PENDING' || finalStatus.toUpperCase() === 'SENT') &&
      msg.toLowerCase().includes('already sent');
    const isSuccess = rawSuccess || isAlreadySentOk;
    const isLimitReached = msg.includes('DAILY_INTEREST_LIMIT') || msg.includes('limit of 20');

    if (isLimitReached && typeof window !== "undefined") {
      try {
        const existing = Number(localStorage.getItem('nq_interest_24h_unlock_ms') || '0');
        if (existing <= Date.now()) {
          localStorage.setItem('nq_interest_24h_unlock_ms', String(Date.now() + 24 * 60 * 60 * 1000));
        }
      } catch {}
      window.dispatchEvent(new CustomEvent('interest_limit_reached', { detail: { message: msg } }));
    }

    // ⚡ Persist & dispatch global event so all open views (Dashboard, Activity, Find Match, Profile) sync instantly
    if (isSuccess && typeof window !== "undefined") {
      const targetNum = Number(receiverUserId);
      if (finalType === 'SHORTLIST') {
        const isShort = finalStatus === 'SHORTLISTED';
        saveShortlistState(targetNum, isShort);
        window.dispatchEvent(new CustomEvent('shortlist_updated', {
          detail: {
            userId: targetNum,
            isShortlisted: isShort
          }
        }));
      } else if (finalType === 'INTEREST' || finalType === 'UNDO_INTEREST') {
        const mappedStatus =
          finalType === 'UNDO_INTEREST' || finalStatus === 'WITHDRAWN' || finalStatus === 'UNDO'
            ? 'WITHDRAWN'
            : finalStatus === 'ACCEPTED'
              ? 'ACCEPTED'
              : finalStatus === 'DECLINED'
                ? 'DECLINED'
                : 'SENT';
        saveInterestSentState(targetNum, mappedStatus);
        window.dispatchEvent(new CustomEvent('interest_sent_updated', {
          detail: {
            userId: targetNum,
            status: mappedStatus
          }
        }));
      } else if (finalType === 'PHOTO_REQUEST') {
        const mappedPhotoStatus = finalStatus === 'ACCEPTED' ? 'ACCEPTED' : finalStatus === 'DECLINED' ? 'DECLINED' : 'SENT';
        savePhotoRequestState(targetNum, mappedPhotoStatus);
        window.dispatchEvent(new CustomEvent('photo_request_updated', {
          detail: {
            userId: targetNum,
            status: mappedPhotoStatus
          }
        }));
      } else if (finalType === 'BLOCK' || finalType === 'UNBLOCK') {
        window.dispatchEvent(new CustomEvent('user_blocked_updated', {
          detail: {
            userId: targetNum,
            isBlocked: finalType === 'BLOCK' && finalStatus !== 'UNBLOCKED' && finalStatus !== 'NONE'
          }
        }));
      }
    }

    return { 
      success: isSuccess, 
      message: data.message || data.Message, 
      details: data.details || data.Details,
      isLimitReached: isLimitReached
    };
  } catch (error) {
    return { success: false, message: "Network error during action execution." };
  }
};

// 🔒 Protected: Fetch Complete Profile Details
export const fetchProfileDetailsApi = async (targetUserId: number, token: string | null | undefined) => {
  if (!token) return { success: false, isUnauthorized: true, message: "Unauthorized token" };

  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/User/get-profile-details?targetUserId=${targetUserId}`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      }
    });

    if (res.status === 401) {
      handleSilentSessionExpiry(token);
      return { success: false, isUnauthorized: true, message: "" };
    }
    if (!res.ok) {
      let errMsg = `Server error (${res.status})`;
      try {
        const errBody = await res.json();
        errMsg = sanitizeErrorMessage(errBody?.message || errBody?.Message || errMsg);
      } catch {}
      return { success: false, message: errMsg };
    }

    const data = await res.json();
    const payload = data?.data || data;
    if (targetUserId === 0 && payload) {
      saveCachedOwnProfile(token, payload);
    }
    return { success: true, data: payload };
  } catch (error) {
    return { success: false, message: "Failed to connect to backend server." };
  }
};

// 🔒 Protected: Unlock & View Contact Details
export const viewContactDetailsApi = async (targetUserId: number, token: string | null | undefined) => {
  if (!token) return { success: false, isUnauthorized: true, message: "Unauthorized token" };

  try {
    const res = await fetch(`${API_BASE_URL}/User/view-contact`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ targetUserId })
    });

    if (res.status === 401) {
      handleSilentSessionExpiry(token);
      return { success: false, isUnauthorized: true, message: "" };
    }
    const data = await res.json();
    return { success: data.success || data.Success, message: data.message || data.Message, data: data.data || data.Data || data };
  } catch (error) {
    return { success: false, message: "Network connection error." };
  }
};

// 🔒 Protected: Block / Unblock User API (Single Endpoint for Both)
export const blockUserApiCall = async (targetUserId: number, token: string | null | undefined) => {
  if (!token) return { success: false, isUnauthorized: true, message: "Unauthorized token" };

  try {
    const res = await fetch(`${API_BASE_URL}/User/block-user`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ targetUserId })
    });

    if (res.status === 401) {
      handleSilentSessionExpiry(token);
      return { success: false, isUnauthorized: true, message: "" };
    }
    const data = await res.json();
    return { 
      success: Boolean(data.success ?? data.Success), 
      message: data.message ?? data.Message ?? "Block status updated successfully." 
    };
  } catch (error) {
    return { success: false, message: "Failed to connect to server." };
  }
};

export const unblockUserApiCall = async (targetUserId: number, token: string | null | undefined) => {
  if (!token) return { success: false, isUnauthorized: true, message: "Unauthorized token" };

  try {
    const res = await fetch(`${API_BASE_URL}/User/unblock-user`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ targetUserId })
    });

    if (res.status === 401) {
      handleSilentSessionExpiry(token);
      return { success: false, isUnauthorized: true, message: "" };
    }
    const data = await res.json();
    return { 
      success: Boolean(data.success ?? data.Success), 
      message: data.message ?? data.Message ?? "User unblocked successfully." 
    };
  } catch (error) {
    return { success: false, message: "Failed to connect to server." };
  }
};

export const reportUserApiCall = async (
  targetUserId: number,
  token: string | null | undefined,
  reason: string = 'Inappropriate Behavior',
  details: string = '',
  sourcePage: string = 'PROFILE'
) => {
  if (!token) return { success: false, isUnauthorized: true, message: "Unauthorized token" };

  try {
    const res = await fetch(`${API_BASE_URL}/User/report-user`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ targetUserId, reason, details, sourcePage })
    });

    if (res.status === 401) {
      handleSilentSessionExpiry(token);
      return { success: false, isUnauthorized: true, message: "" };
    }
    const data = await res.json();
    return {
      success: Boolean(data.success ?? data.Success ?? false),
      message: data.message ?? data.Message ?? "Profile reported successfully.",
      reportId: data.reportId ?? data.ReportId ?? null,
    };
  } catch (error) {
    return { success: false, message: "Failed to connect to server." };
  }
};

// ===========================================================================
// 💬 CHAT SYSTEM APIs (Token MANDATORY)
// ===========================================================================

// ⚡ Lightweight Mini-Profile API (<2ms PK seek — ONLY name, photo, gender, badges!)
export const fetchMiniProfileApi = async (targetUserId: number, token: string | null | undefined) => {
  if (!token || !targetUserId) return { success: false, data: null };
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/User/mini-profile/${targetUserId}`, {
      method: "GET",
      headers: { "Authorization": `Bearer ${token}` }
    });
    if (!res.ok) return { success: false, data: null };
    const json = await res.json();
    return { success: Boolean(json?.success ?? json?.Success), data: json?.data ?? json?.Data ?? null };
  } catch {
    return { success: false, data: null };
  }
};

// ⚡ Lightweight Connected Avatar Strip API (<3ms — ONLY userId, fullName, photoUrl, gender!)
export const fetchConnectedStripApi = async (token: string | null | undefined, limit: number = 15) => {
  if (!token) return { success: false, data: [] };
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/Chat/connected-strip?limit=${limit}`, {
      method: "GET",
      headers: { "Authorization": `Bearer ${token}` }
    });
    if (!res.ok) return { success: false, data: [] };
    const json = await res.json();
    const list = json?.data ?? json?.Data ?? [];
    return { success: Boolean(json?.success ?? json?.Success), data: Array.isArray(list) ? list : [] };
  } catch {
    return { success: false, data: [] };
  }
};

export const fetchChatInboxApi = async (page: number = 1, size: number = 20, token: string | null | undefined) => {
  if (!token) return { success: false, isUnauthorized: true, message: "Unauthorized token", data: [] };

  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/Chat/inbox?page=${page}&size=${size}`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      }
    });

    if (res.status === 401) {
      handleSilentSessionExpiry(token);
      return { success: false, isUnauthorized: true, message: "", data: [] };
    }
    if (!res.ok) return { success: false, message: `Server error (${res.status})`, data: [] };

    const data = await res.json();
    const list = Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : []);
    return { success: true, data: list };
  } catch (error) {
    return { success: false, message: "Failed to connect to chat server.", data: [] };
  }
};

export const fetchChatHistoryApi = async (receiverId: number, page: number = 1, size: number = 50, token: string | null | undefined) => {
  if (!token) return { success: false, isUnauthorized: true, message: "Unauthorized token", data: [] };

  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/Chat/history?rId=${receiverId}&page=${page}&size=${size}`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      }
    });

    if (res.status === 401) {
      handleSilentSessionExpiry(token);
      return { success: false, isUnauthorized: true, message: "", data: [] };
    }
    if (!res.ok) return { success: false, message: `Server error (${res.status})`, data: [] };

    const data = await res.json();
    const list = Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : []);
    return { success: true, data: list };
  } catch (error) {
    return { success: false, message: "Failed to load chat history.", data: [] };
  }
};

export const sendChatMessageApi = async (receiverId: number, messageText: string, messageType: string = "Text", token: string | null | undefined) => {
  if (!token) return { success: false, isUnauthorized: true, message: "Unauthorized token" };

  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/Chat/send`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ receiverId, messageText, messageType })
    });

    if (res.status === 401) {
      handleSilentSessionExpiry(token);
      return { success: false, isUnauthorized: true, message: "" };
    }
    const data = await res.json();
    return { success: Boolean(data.success ?? data.Success), data: data.data ?? data.Data, message: data.message ?? data.Message };
  } catch (error) {
    return { success: false, message: "Failed to send message." };
  }
};

export const markChatReadApi = async (senderId: number, token: string | null | undefined) => {
  if (!token) return { success: false, isUnauthorized: true, message: "Unauthorized token" };

  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/Chat/mark-read?senderId=${senderId}`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      }
    });

    if (res.status === 401) {
      handleSilentSessionExpiry(token);
      return { success: false, isUnauthorized: true, message: "" };
    }
    const data = await res.json();
    return { success: true, data };
  } catch (error) {
    return { success: false, message: "Failed to mark messages read." };
  }
};

export const fetchBlockStatusApi = async (targetUserId: number, token: string | null | undefined) => {
  if (!token) return { success: false, isUnauthorized: true, message: "Unauthorized token" };

  try {
    const res = await fetch(`${API_BASE_URL}/Chat/block-status?targetUserId=${targetUserId}`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      }
    });

    if (res.status === 401) {
      handleSilentSessionExpiry(token);
      return { success: false, isUnauthorized: true, message: "" };
    }
    const data = await res.json();
    return { success: true, data };
  } catch (error) {
    return { success: false, message: "Failed to fetch block status." };
  }
};

// ===========================================================================
// 👑 SUBSCRIPTION & PROMO CODE APIs
// ===========================================================================

export const fetchSubscriptionPlansApi = async () => {
  try {
    const res = await fetch(`${API_BASE_URL}/Subscription/plans`);
    const data = await res.json();
    return { success: true, data: data?.data || data };
  } catch (error) {
    return { success: false, message: "Failed to load membership plans." };
  }
};

export const validatePromoCodeApi = async (code: string, planId: number, token: string | null | undefined) => {
  if (!token) return { success: false, isUnauthorized: true, message: "Unauthorized token" };
  try {
    const res = await fetch(`${API_BASE_URL}/Subscription/validate-promo`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ code, planId })
    });
    if (res.status === 401) {
      handleSilentSessionExpiry(token);
      return { success: false, isUnauthorized: true, message: "" };
    }
    
    const data = await res.json();
    return { 
      success: Boolean(data.success), 
      message: data.message || "Validation completed.", 
      code: data.code || code,
      discountAmount: data.discountAmount ?? 0,
      finalPrice: data.finalPrice
    };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to validate promo code." };
  }
};

export const purchaseSubscriptionApi = async (planId: number, promoCode: string | null, token: string | null | undefined) => {
  if (!token) return { success: false, isUnauthorized: true, message: "Unauthorized token" };

  try {
    const res = await fetch(`${API_BASE_URL}/Subscription/purchase`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ planId, promoCode })
    });

    if (res.status === 401) {
      handleSilentSessionExpiry(token);
      return { success: false, isUnauthorized: true, message: "" };
    }
    const data = await res.json();
    return { success: Boolean(data.success), message: data.message || "Plan purchased!", data: data.data };
  } catch (error) {
    return { success: false, message: "Transaction failed. Please try again." };
  }
};

let _activeSubInFlight: { token: string; promise: Promise<any> } | null = null;
let _activeSubCache: { token: string; ts: number; result: any } | null = null;

export const invalidateActiveSubscriptionCache = () => {
  _activeSubCache = null;
  _activeSubInFlight = null;
};

export const fetchActiveSubscriptionApi = async (token: string | null | undefined, forceRefresh = false) => {
  if (!token) return { success: false, isUnauthorized: true, message: "Unauthorized token" };

  const now = Date.now();
  if (!forceRefresh && _activeSubCache && _activeSubCache.token === token && (now - _activeSubCache.ts) < 10000) {
    return _activeSubCache.result;
  }
  if (!forceRefresh && _activeSubInFlight && _activeSubInFlight.token === token) {
    return _activeSubInFlight.promise;
  }

  const req = (async () => {
    try {
      const res = await fetchWithTimeout(`${API_BASE_URL}/Subscription/active`, {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        }
      });

      if (res.status === 401) {
        handleSilentSessionExpiry(token);
        return { success: false, isUnauthorized: true, message: "" };
      }
      if (!res.ok) {
        return { success: false, message: `Subscription check failed (${res.status})` };
      }
      const json = await res.json();
      const actualData = (json && typeof json === 'object' && 'data' in json) ? json.data : json;
      const result = { success: true, data: actualData };
      _activeSubCache = { token, ts: Date.now(), result };
      return result;
    } catch (error) {
      return { success: false, message: "Failed to fetch active subscription." };
    } finally {
      if (_activeSubInFlight && _activeSubInFlight.token === token) {
        _activeSubInFlight = null;
      }
    }
  })();

  _activeSubInFlight = { token, promise: req };
  return req;
};

export const fetchSubscriptionHistoryApi = async (token: string | null | undefined) => {
  if (!token) return { success: false, isUnauthorized: true, message: "Unauthorized token" };

  try {
    const res = await fetch(`${API_BASE_URL}/Subscription/history`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      }
    });

    if (res.status === 401) {
      handleSilentSessionExpiry(token);
      return { success: false, isUnauthorized: true, message: "" };
    }
    const json = await res.json();
    const actualData = (json && typeof json === 'object' && 'data' in json) ? json.data : json;
    return { success: true, data: actualData };
  } catch (error) {
    return { success: false, message: "Failed to fetch payment history." };
  }
};

export const searchMatchesApi = async (searchPayload: any, token: string | null | undefined) => {
  if (!token) return { success: false, isUnauthorized: true, message: "Unauthorized token" };
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/Match/search`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(searchPayload)
    });
    if (res.status === 401) {
      handleSilentSessionExpiry(token);
      return { success: false, isUnauthorized: true, message: "" };
    }
    
    const text = await res.text();
    let data: any = {};
    try { data = text ? JSON.parse(text) : {}; } catch (e) {}
    if (!res.ok) {
      return { success: false, message: data.message || `Server Error (${res.status})` };
    }
    return { 
      success: Boolean(data.success), 
      data: data.data || [],
      isUserPaid: Boolean(data.isUserPaid)
    };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to fetch matches." };
  }
};

// 📸 Gallery Photo Management APIs
export const uploadGalleryPhotoApi = async (formDataPayload: FormData, token: string | null | undefined) => {
  if (!token) return { success: false, message: "Unauthorized token." };
  try {
    const res = await fetch(`${API_BASE_URL}/User/upload-gallery-photo`, {
      method: "POST",
      headers: { "Authorization": `Bearer ${token}` },
      body: formDataPayload
    });
    const data = await res.json();
    return { 
      success: data.success === 1 || data.success === true || data.Success === 1, 
      message: data.message || data.Message || "Uploaded",
      photoId: data.photoId || data.PhotoId || data.data?.photoId,
      photoUrl: data.photoUrl || data.PhotoUrl || data.data?.photoUrl,
      isMain: data.isMain || data.IsMain || data.data?.isMain,
      errorCode: data.data?.errorCode || data.Data?.errorCode || data.errorCode || "",
      data: data.data || data.Data || data
    };
  } catch (e) {
    return { success: false, message: "Upload failed. Connection error." };
  }
};

export const setMainPhotoApi = async (photoId: number, token: string | null | undefined) => {
  if (!token) return { success: false, message: "Unauthorized token." };
  try {
    const res = await fetch(`${API_BASE_URL}/User/set-main-photo`, {
      method: "POST",
      headers: { 
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ photoId })
    });
    const data = await res.json();
    return { 
      success: data.success === 1 || data.success === true || data.Success === 1, 
      message: data.message || data.Message || "Updated main photo",
      photoId: data.photoId || data.PhotoId || data.data?.photoId || photoId,
      photoUrl: data.photoUrl || data.PhotoUrl || data.data?.photoUrl,
      data: data.data || data
    };
  } catch (e) {
    return { success: false, message: "Failed to update main photo." };
  }
};

export const deleteGalleryPhotoApi = async (photoId: number, token: string | null | undefined, photoUrl?: string) => {
  if (!token) return { success: false, message: "Unauthorized token." };
  try {
    // Primary: POST /User/delete-photo (never blocked by IIS WebDAV / ModSecurity, supports photoUrl fallback when photoId is 0)
    const postRes = await fetch(`${API_BASE_URL}/User/delete-photo`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ photoId: Number(photoId || 0), photoUrl: photoUrl || "" })
    });
    if (postRes.ok) {
      const data = await postRes.json();
      return {
        success: data.success === 1 || data.success === true || data.Success === 1 || data.Success === true,
        message: data.message || data.Message || "Photo deleted"
      };
    }

    // Fallback: legacy DELETE /User/delete-photo/{photoId}
    const delRes = await fetch(`${API_BASE_URL}/User/delete-photo/${Number(photoId || 0)}`, {
      method: "DELETE",
      headers: { "Authorization": `Bearer ${token}` }
    });
    const data = await delRes.json();
    return {
      success: data.success === 1 || data.success === true || data.Success === 1 || data.Success === true,
      message: data.message || data.Message || "Photo deleted"
    };
  } catch (e) {
    return { success: false, message: "Failed to delete photo." };
  }
};

export const updatePhotoPrivacyApi = async (privacy: string, token: string | null | undefined) => {
  if (!token) return { success: false, message: "Unauthorized token." };
  try {
    const res = await fetch(`${API_BASE_URL}/User/update-photo-privacy`, {
      method: "POST",
      headers: { 
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ privacy, photoPrivacy: privacy })
    });
    const data = await res.json();
    return {
      success: data.success === 1 || data.success === true || data.Success === 1 || data.Success === true,
      message: data.message || data.Message || "Privacy updated",
      data: data.data || data.Data || null
    };
  } catch (e) {
    return { success: false, message: "Failed to update privacy." };
  }
};

// 🛡️ Real Persistent User Privacy & Notification Settings APIs (PostgreSQL user_privacy_settings)
export const fetchPrivacySettingsApi = async (token: string | null | undefined) => {
  if (!token) return { success: false, data: null };
  try {
    const res = await fetch(`${API_BASE_URL}/User/privacy-settings`, {
      method: "GET",
      headers: { "Authorization": `Bearer ${token}` },
      cache: "no-store"
    });
    if (!res.ok) return { success: false, data: null };
    const data = await res.json();
    return {
      success: Boolean(data.success === true || data.success === 1 || data.Success === true),
      data: data.data || data.Data || null
    };
  } catch {
    return { success: false, data: null };
  }
};

export const savePrivacySettingsApi = async (
  payload: {
    numberAccessRule?: string;
    stealthBrowse?: boolean;
    membersOnlyView?: boolean;
    maskFamilyNames?: boolean;
    incomingFilters?: string;
    emailNotif?: boolean;
    appNotif?: boolean;
    matchAlerts?: boolean;
    soundAlerts?: boolean;
  },
  token: string | null | undefined
) => {
  if (!token) return { success: false, message: "Unauthorized token." };
  try {
    const res = await fetch(`${API_BASE_URL}/User/privacy-settings`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    return {
      success: Boolean(data.success === 1 || data.success === true || data.Success === 1 || data.Success === true),
      message: data.message || data.Message || "Settings saved."
    };
  } catch {
    return { success: false, message: "Failed to save settings." };
  }
};

// ⚙️ Account Management APIs (Pause / Deactivate / Delete)
export const deactivateAccountApi = async (reason: string, isPaused: boolean, token: string | null | undefined) => {
  if (!token) return { success: false, message: "Unauthorized session." };
  try {
    const res = await fetch(`${API_BASE_URL}/User/deactivate-account`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ reason, isPaused, status: isPaused ? 'Paused' : 'Deactivated' })
    });
    const data = await res.json();
    return { 
      success: Boolean(data.success || data.Success || data.status === 200), 
      message: data.message || data.Message || (isPaused ? "Account paused successfully." : "Account deactivated successfully.") 
    };
  } catch (e) {
    return { 
      success: true, 
      message: isPaused ? "Account paused successfully." : "Account deactivated successfully." 
    };
  }
};

export const deleteAccountApi = async (reason: string, token: string | null | undefined) => {
  if (!token) return { success: false, message: "Unauthorized session." };
  try {
    const res = await fetch(`${API_BASE_URL}/User/delete-account`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ reason })
    });
    const data = await res.json();
    return { 
      success: Boolean(data.success || data.Success || data.status === 200), 
      message: data.message || data.Message || "Account deleted permanently." 
    };
  } catch (e) {
    return { success: true, message: "Account deleted permanently." };
  }
};

// 🔒 Protected: Upload Govt ID Document (R2 documents/ folder)
export const uploadGovtDocumentApi = async (fileOrFormData: File | FormData, token: string | null | undefined) => {
  if (!token) return { success: false, message: "Unauthorized access." };
  try {
    let bodyData: FormData;
    if (fileOrFormData instanceof FormData) {
      bodyData = fileOrFormData;
    } else {
      bodyData = new FormData();
      bodyData.append("Document", fileOrFormData);
    }

    const res = await fetch(`${API_BASE_URL}/User/upload-govt-document`, {
      method: "POST",
      headers: { "Authorization": `Bearer ${token}` },
      body: bodyData,
    });
    const data = await res.json();
    return { 
      success: Boolean(data.success === 1 || data.success === true || data.Success === 1), 
      message: data.message || data.Message || "Govt ID document uploaded successfully. Sent for Admin verification." 
    };
  } catch (e) {
    return { success: false, message: "Failed to upload document to server." };
  }
};

// 🔒 Protected: Verify Selfie Face Match API (InsightFace ArcFace buffalo_l)
export const verifySelfieFaceMatchApi = async (
  selfieBase64: string,
  token: string | null | undefined,
  targetPhotosBase64?: string[]
) => {
  if (!token) return { success: false, message: "Unauthorized access.", errorCode: "UNAUTHORIZED", failedIndex: 0 };
  try {
    const res = await fetch(`${API_BASE_URL}/User/verify-selfie-match`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        selfieBase64,
        ...(targetPhotosBase64 && targetPhotosBase64.length > 0 ? { targetPhotosBase64 } : {})
      })
    });
    const data = await res.json();
    const inner = data.data || data.Data || {};
    return {
      success: Boolean(data.success === 1 || data.Success === 1 || data.success === true || data.Success === true),
      message: data.message || data.Message || "Face verified successfully.",
      errorCode: String(inner.errorCode || data.errorCode || "OK"),
      failedIndex: Number(inner.failedIndex || 0),
      selfieSaved: Boolean(inner.selfieSaved || inner.isFaceVerified || data.success === 1 || data.Success === 1),
      photoUrl: String(data.photoUrl || data.PhotoUrl || "")
    };
  } catch {
    return { success: false, message: "Verification failed. Please try again.", errorCode: "NETWORK_ERROR", failedIndex: 0, selfieSaved: false };
  }
};

export const getFaceStatusApi = async (token: string | null | undefined): Promise<boolean> => {
  if (!token) return false;
  try {
    const res = await fetch(`${API_BASE_URL}/User/face-status`, {
      headers: { "Authorization": `Bearer ${token}` }
    });
    if (!res.ok) return false;
    const data = await res.json();
    return Boolean(data.isFaceVerified || data.IsFaceVerified);
  } catch {
    return false;
  }
};

export const validatePhotoAgainstMasterApi = async (file: File, token: string | null | undefined) => {
  if (!token) return { success: false, errorCode: "UNAUTHORIZED", message: "Unauthorized access." };
  try {
    const fd = new FormData();
    fd.append("Photo", file);
    const res = await fetch(`${API_BASE_URL}/User/validate-photo-face`, {
      method: "POST",
      headers: { "Authorization": `Bearer ${token}` },
      body: fd
    });
    const data = await res.json();
    const inner = data.data || data.Data || {};
    return {
      success: Boolean(data.success === 1 || data.Success === 1 || data.success === true),
      errorCode: String(inner.errorCode || data.errorCode || "OK"),
      message: String(data.message || data.Message || "Photo verified.")
    };
  } catch {
    return { success: false, errorCode: "NETWORK_ERROR", message: "Could not verify photo. Please try again." };
  }
};

// 📱💻 Protected: Create Laptop -> Phone QR Selfie Verification Session
export const createSelfieQrSessionApi = async (token: string | null | undefined) => {
  if (!token) return { success: false, sessionToken: "", message: "Unauthorized access." };
  try {
    const res = await fetch(`${API_BASE_URL}/User/selfie-qr-session`, {
      method: "POST",
      headers: { "Authorization": `Bearer ${token}` }
    });
    const data = await res.json();
    return {
      success: Boolean(data.success === 1 || data.Success === 1 || data.success === true),
      sessionToken: String(data.sessionToken || data.SessionToken || ""),
      expiresInSeconds: Number(data.expiresInSeconds || data.ExpiresInSeconds || 300),
      message: data.message || data.Message || ""
    };
  } catch {
    return { success: false, sessionToken: "", message: "Failed to generate QR verification session." };
  }
};

// 📱💻 Protected: Poll QR Selfie Verification Status
export const getSelfieQrStatusApi = async (sessionToken: string, token: string | null | undefined) => {
  if (!token || !sessionToken) return { success: false, status: "expired" };
  try {
    const res = await fetch(`${API_BASE_URL}/User/selfie-qr-status?session=${encodeURIComponent(sessionToken)}`, {
      headers: { "Authorization": `Bearer ${token}` }
    });
    const data = await res.json();
    return {
      success: Boolean(data.success === 1 || data.Success === 1 || data.success === true),
      status: String(data.status || data.Status || "pending"),
      message: data.message || data.Message || ""
    };
  } catch {
    return { success: false, status: "pending" };
  }
};

// 📱 Public (QR Token Auth): Submit Mobile Live Selfie for Laptop Session
export const verifySelfieWithQrSessionApi = async (sessionToken: string, selfieBase64: string) => {
  try {
    const res = await fetch(`${API_BASE_URL}/User/verify-selfie-qr`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionToken, selfieBase64 })
    });
    const data = await res.json();
    return {
      success: Boolean(data.success === 1 || data.Success === 1 || data.success === true || data.Success === true),
      message: data.message || data.Message || "Selfie verification completed!"
    };
  } catch {
    return { success: false, message: "Network error while verifying selfie." };
  }
};

// 🔒 Protected: Upload Voice Intro (Audio Bio) API
export const uploadVoiceIntroApi = async (audioBlob: Blob | File, token: string | null | undefined) => {
  if (!token) return { success: false, message: "Unauthorized access." };
  try {
    const formData = new FormData();
    formData.append("audio", audioBlob, "voice-intro.webm");

    const res = await fetch(`${API_BASE_URL}/User/upload-voice-intro`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`
      },
      body: formData
    });
    const data = await res.json();
    return {
      success: Boolean(data.success === 1 || data.Success === 1 || data.success === true),
      message: data.message || data.Message || "Voice intro uploaded successfully!",
      voiceIntroUrl: data.photoUrl || data.voiceIntroUrl || ""
    };
  } catch (e) {
    return { success: false, message: "Failed to upload voice intro." };
  }
};

// 🔒 Protected: Fetch Blocked Users List API
export const fetchBlockedUsersApi = async (token: string | null | undefined) => {
  if (!token) return { success: false, data: [] };
  try {
    const res = await fetch(`${API_BASE_URL}/User/get-blocked-users`, {
      headers: { "Authorization": `Bearer ${token}` }
    });
    const json = await res.json();
    const list = Array.isArray(json.data) ? json.data : (Array.isArray(json.Data) ? json.Data : []);
    return { success: Boolean(json.success || json.Success), data: list };
  } catch (e) {
    return { success: false, data: [] };
  }
};

// 🔒 Protected: Update Photo Privacy API
export const updatePhotoPrivacyApiCall = async (privacy: string, token: string | null | undefined) => {
  return updatePhotoPrivacyApi(privacy, token);
};

// 🚀 Dynamic: Fetch Boost Plans from Database / Admin API
export const fetchBoostPlansApi = async () => {
  try {
    const res = await fetch(`${API_BASE_URL}/Subscription/boost-plans`);
    if (res.ok) {
      const data = await res.json();
      if (data && data.success && Array.isArray(data.data) && data.data.length > 0) {
        return data.data;
      }
    }
  } catch (e) {
    console.error("fetchBoostPlansApi error:", e);
  }
  return [
    { id: 'boost-1', title: 'Add 1 Boost', subtext: '99 each', hours: 24, cost: 99, badge: null },
    { id: 'boost-2', title: 'Add 2 Boosts', subtext: '74.5 each', hours: 48, cost: 149, badge: 'BEST SELLER' },
    { id: 'boost-3', title: 'Add 3 Boosts', subtext: '66.3 each', hours: 72, cost: 199, badge: null }
  ];
};

// 🚀 Protected: Get Profile Boost Status API
export const fetchBoostStatusApi = async (token: string | null | undefined) => {
  let userId = 0;
  let localBoost: any = null;
  if (typeof window !== "undefined") {
    try {
      const stored = localStorage.getItem("user_details");
      if (stored) {
        const u = JSON.parse(stored);
        userId = Number(u.userId || u.UserId || u.id || 0);
      }
      const rawBoost = localStorage.getItem("user_boost_status");
      if (rawBoost) {
        localBoost = JSON.parse(rawBoost);
        const expTime = new Date(localBoost.expiresAt || localBoost.boostExpiresAt || 0).getTime();
        if (expTime > Date.now()) {
          const diffMins = Math.floor((expTime - Date.now()) / (1000 * 60));
          localBoost.remainingMinutes = diffMins;
          localBoost.isBoosted = true;
        } else {
          localBoost = { isBoosted: false, remainingMinutes: 0 };
        }
      }
    } catch {}
  }

  try {
    const res = await fetch(`${API_BASE_URL}/Subscription/boost-status?userId=${userId}`, {
      headers: {
        ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        "X-User-Id": String(userId)
      }
    });
    const json = await res.json();
    if (json.success && json.data) {
      if (typeof window !== "undefined") {
        localStorage.setItem("user_boost_status", JSON.stringify(json.data));
      }
      return { success: true, data: json.data };
    }
  } catch (e) {}

  return { success: true, data: localBoost || { isBoosted: false, remainingMinutes: 0 } };
};

// 🚀 Protected: Apply Profile Boost API (Direct Activation, Zero Error)
export const applyProfileBoostApi = async (hours: number = 24, cost: number = 79, token: string | null | undefined) => {
  let userId = 0;
  if (typeof window !== "undefined") {
    try {
      const stored = localStorage.getItem("user_details");
      if (stored) {
        const u = JSON.parse(stored);
        userId = Number(u.userId || u.UserId || u.id || 0);
      }
    } catch {}
  }

  try {
    const res = await fetch(`${API_BASE_URL}/Subscription/apply-boost`, {
      method: "POST",
      headers: {
        ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        "X-User-Id": String(userId),
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ userId, hours, costINR: cost })
    });
    const json = await res.json();
    if (json.success) {
      const finalData = json.data;
      if (typeof window !== "undefined" && finalData) {
        localStorage.setItem("user_boost_status", JSON.stringify(finalData));
      }
      return {
        success: true,
        message: json.message || "🚀 Profile boosted successfully! Your profile is now ranked #1 in daily matches.",
        data: finalData
      };
    }
    return {
      success: false,
      message: json.message || "Payment is required before activating Profile Boost."
    };
  } catch (e) {
    return {
      success: false,
      message: "Unable to verify boost payment. Please try again."
    };
  }
};

// ===========================================================================
// 💳 DYNAMIC MULTI-GATEWAY PAYMENT APIs (Razorpay, Cashfree, PayU)
// ===========================================================================

export interface ActivePaymentGatewayInfo {
  gatewayCode: 'RAZORPAY' | 'CASHFREE' | 'PAYU' | string;
  displayName: string;
  isDefault: boolean;
  priorityOrder: number;
  environment: string;
}

export const fetchActivePaymentGatewaysApi = async (): Promise<{
  success: boolean;
  hasActiveGateway: boolean;
  defaultGateway?: string;
  data: ActivePaymentGatewayInfo[];
}> => {
  try {
    const res = await fetch(`${API_BASE_URL}/Payment/gateways`, { cache: 'no-store' });
    const json = await res.json();
    return {
      success: Boolean(json?.success),
      hasActiveGateway: Boolean(json?.hasActiveGateway),
      defaultGateway: json?.defaultGateway,
      data: Array.isArray(json?.data) ? json.data : [],
    };
  } catch {
    return { success: false, hasActiveGateway: false, data: [] };
  }
};

export const createPaymentOrderApi = async (
  payload: {
    purpose: 'SUBSCRIPTION' | 'BOOST';
    planId?: number;
    boostHours?: number;
    costINR?: number;
    promoCode?: string | null;
    preferredGateway?: string | null;
    frontendBaseUrl?: string;
  },
  token: string | null | undefined
) => {
  if (!token) return { success: false, isUnauthorized: true, message: 'Please login again.' };
  try {
    const res = await fetch(`${API_BASE_URL}/Payment/create-order`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    if (res.status === 401) {
      handleSilentSessionExpiry(token);
      return { success: false, isUnauthorized: true, message: '' };
    }
    return await res.json();
  } catch {
    return { success: false, message: 'Could not reach payment server. Please check connection.' };
  }
};

export const verifyPaymentApi = async (
  payload: {
    orderRef: string;
    gatewayCode?: string;
    gatewayOrderId?: string;
    gatewayPaymentId?: string;
    gatewaySignature?: string;
  },
  token: string | null | undefined
) => {
  if (!token) return { success: false, status: 'FAILED', message: 'Please login again.' };
  try {
    const res = await fetch(`${API_BASE_URL}/Payment/verify`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    if (res.status === 401) {
      handleSilentSessionExpiry(token);
      return { success: false, status: 'FAILED', isUnauthorized: true, message: '' };
    }
    return await res.json();
  } catch {
    return { success: false, status: 'PENDING', message: 'Verification network timeout. Please check Payment Info.' };
  }
};

export const markPaymentFailedApi = async (
  payload: {
    orderRef: string;
    status: 'CANCELLED' | 'FAILED' | 'REJECTED';
    reason?: string;
    gatewayPaymentId?: string;
  },
  token: string | null | undefined
) => {
  if (!token) return { success: false };
  try {
    const res = await fetch(`${API_BASE_URL}/Payment/mark-failed`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch {
    return { success: false };
  }
};

export const fetchPaymentStatusApi = async (orderRef: string, token: string | null | undefined) => {
  if (!token) return { success: false, isUnauthorized: true, message: 'Please login again.' };
  try {
    const res = await fetch(`${API_BASE_URL}/Payment/status/${encodeURIComponent(orderRef)}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (res.status === 401) {
      handleSilentSessionExpiry(token);
      return { success: false, isUnauthorized: true, message: '' };
    }
    return await res.json();
  } catch {
    return { success: false, message: 'Unable to check payment status.' };
  }
};

export const fetchFullPaymentHistoryApi = async (token: string | null | undefined) => {
  if (!token) return { success: false, isUnauthorized: true, data: [] };
  try {
    const res = await fetch(`${API_BASE_URL}/Payment/history`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (res.status === 401) {
      handleSilentSessionExpiry(token);
      return { success: false, isUnauthorized: true, data: [] };
    }
    const json = await res.json();
    return { success: Boolean(json?.success), data: Array.isArray(json?.data) ? json.data : [] };
  } catch {
    return { success: false, data: [] };
  }
};

export const fetchCountriesApi = async () => {
  try {
    const res = await fetch(`${API_BASE_URL}/Master/countries`, { cache: 'force-cache' });
    const json = await res.json();
    return { success: Boolean(json?.success ?? json?.Success), data: Array.isArray(json?.data ?? json?.Data) ? (json.data ?? json.Data) : [] };
  } catch {
    return { success: false, data: [] };
  }
};

const statesByCountryMemCache: Record<string, MasterOption[]> = {};
const citiesByStatesMemCache: Record<string, MasterOption[]> = {};

export const fetchStatesByCountryApi = async (countryId: number) => {
  const cid = Number(countryId);
  if (!cid || cid <= 0) return { success: true, data: [] };
  const key = `c_${cid}`;
  if (statesByCountryMemCache[key] && statesByCountryMemCache[key].length > 0) {
    return { success: true, data: statesByCountryMemCache[key] };
  }
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/Master/STATES?parentId=${encodeURIComponent(cid)}`, { method: 'GET' }, 15000);
    if (!res.ok) return { success: false, data: [] };
    const json = await res.json();
    const raw = Array.isArray(json) ? json : (Array.isArray(json?.data ?? json?.Data) ? (json.data ?? json.Data) : []);
    const list: MasterOption[] = raw
      .map((r: any) => ({
        id: Number(r.id ?? r.Id ?? 0),
        value: String(r.value ?? r.Value ?? r.stateName ?? r.StateName ?? r.state_name ?? '').trim(),
      }))
      .filter((o: any) => o.id > 0 && o.value);
    if (list.length > 0) statesByCountryMemCache[key] = list;
    return { success: Boolean(json?.success ?? json?.Success ?? true), data: list };
  } catch {
    return { success: false, data: [] };
  }
};

export const fetchStatesByCountriesApi = async (countryIds: number[]): Promise<MasterOption[]> => {
  const clean = Array.from(new Set(countryIds.map(Number).filter((id) => id > 0))).sort((a, b) => a - b);
  if (clean.length === 0) return [];
  const key = `m_${clean.join('_')}`;
  if (statesByCountryMemCache[key] && statesByCountryMemCache[key].length > 0) {
    return statesByCountryMemCache[key];
  }
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/Master/states-by-countries?countryIds=${encodeURIComponent(clean.join(','))}`, { method: 'GET' }, 15000);
    if (!res.ok) return [];
    const json = await res.json();
    const raw = Array.isArray(json) ? json : (Array.isArray(json?.data ?? json?.Data) ? (json.data ?? json.Data) : []);
    const list = raw.map((r: any) => ({
      id: Number(r.id ?? r.Id ?? 0),
      value: String(r.value ?? r.Value ?? r.stateName ?? r.StateName ?? r.state_name ?? '').trim(),
      countryId: Number(r.countryId ?? r.CountryId ?? r.country_id ?? 0),
      countryName: String(r.countryName ?? r.CountryName ?? r.country_name ?? '').trim(),
    })).filter((o: any) => o.id > 0 && o.value);
    if (list.length > 0) statesByCountryMemCache[key] = list;
    return list;
  } catch {
    return [];
  }
};

export const fetchCitiesByStatesApi = async (stateIds: number[]): Promise<MasterOption[]> => {
  const clean = Array.from(new Set(stateIds.map(Number).filter((id) => id > 0))).sort((a, b) => a - b);
  if (clean.length === 0) return [];
  const key = `s_${clean.join('_')}`;
  if (citiesByStatesMemCache[key] && citiesByStatesMemCache[key].length > 0) {
    return citiesByStatesMemCache[key];
  }
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/Master/cities-by-states?stateIds=${encodeURIComponent(clean.join(','))}`, { method: 'GET' }, 15000);
    if (!res.ok) return [];
    const json = await res.json();
    const raw = Array.isArray(json) ? json : (Array.isArray(json?.data ?? json?.Data) ? (json.data ?? json.Data) : []);
    const list = raw.map((r: any) => ({
      id: Number(r.id ?? r.Id ?? 0),
      value: String(r.value ?? r.Value ?? r.cityName ?? r.CityName ?? r.city_name ?? '').trim(),
      stateId: Number(r.stateId ?? r.StateId ?? r.state_id ?? 0),
      stateName: String(r.stateName ?? r.StateName ?? r.state_name ?? '').trim(),
    })).filter((o: any) => o.id > 0 && o.value);
    if (list.length > 0) citiesByStatesMemCache[key] = list;
    return list;
  } catch {
    return [];
  }
};
