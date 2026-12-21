import { API_BASE_URL } from './api';
import {
  CountryOption,
  DEFAULT_INDIA_COUNTRY,
  findCountryByIso2,
  isCountryBlocked,
} from './countriesData';

export interface GeoInfo {
  countryIso2: string;
  country: CountryOption;
  isBlocked: boolean;
  isIndia: boolean;
  currencyCode: 'INR' | 'USD';
  currencySymbol: '₹' | '$';
}

const SESSION_KEY = 'nq_geo_info_v1';
let memoryCache: GeoInfo | null = null;
let inflight: Promise<GeoInfo> | null = null;

function buildGeo(iso2: string, isBlocked = false): GeoInfo {
  const up = (iso2 || 'IN').toUpperCase();
  const blocked = isBlocked || isCountryBlocked(up);
  const safeIso = blocked ? 'IN' : up;
  const country = findCountryByIso2(safeIso);
  const isIndia = country.iso2 === 'IN';
  return {
    countryIso2: country.iso2,
    country,
    isBlocked: blocked,
    isIndia,
    currencyCode: isIndia ? 'INR' : 'USD',
    currencySymbol: isIndia ? '₹' : '$',
  };
}

export function getCachedGeoSync(): GeoInfo {
  if (memoryCache) return memoryCache;
  if (typeof window !== 'undefined') {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.countryIso2) {
          memoryCache = buildGeo(parsed.countryIso2, Boolean(parsed.isBlocked));
          return memoryCache;
        }
      }
    } catch {}
  }
  return buildGeo(DEFAULT_INDIA_COUNTRY.iso2, false);
}

export async function detectUserGeo(): Promise<GeoInfo> {
  if (memoryCache) return memoryCache;
  if (inflight) return inflight;

  inflight = (async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/Master/geo`, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        const iso = String(json?.countryIso2 ?? json?.CountryIso2 ?? 'IN');
        const blocked = Boolean(json?.isBlocked ?? json?.IsBlocked);
        const info = buildGeo(iso, blocked);
        memoryCache = info;
        if (typeof window !== 'undefined') {
          try {
            sessionStorage.setItem(
              SESSION_KEY,
              JSON.stringify({ countryIso2: info.countryIso2, isBlocked: info.isBlocked })
            );
          } catch {}
        }
        return info;
      }
    } catch {}
    const fallback = buildGeo('IN', false);
    memoryCache = fallback;
    return fallback;
  })();

  try {
    return await inflight;
  } finally {
    inflight = null;
  }
}
