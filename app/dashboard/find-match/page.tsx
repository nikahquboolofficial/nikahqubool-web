"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { confirmWithdrawInterest, showActionFeedback } from '@/components/ConfirmActionSheet';
import { 
  Search, SlidersHorizontal, X, ChevronRight, ChevronDown, ChevronLeft,
  MapPin, Briefcase, GraduationCap, Heart, Loader2,
  Crown, Lock, RotateCcw, CheckCircle2, Eye, Sparkles, ArrowLeft,
  Globe, Moon, Languages, DollarSign, Star, Bookmark, MessageCircle, Check, Building2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast, Toaster } from 'sonner';
import { 
  searchMatchesApi, handleInteractionApiCall, fetchMasterDataApi, fetchMasterBundleApi,
  fetchStatesByCountriesApi, fetchCitiesByStatesApi, getCachedMasterValues, getCachedMasterOptions, fetchDashboardApi, fetchProfileDetailsApi 
} from '@/lib/api';
import { ALLOWED_COUNTRIES } from '@/lib/countriesData';
import { getAuthToken } from '@/lib/auth';
import { getClientSubscriptionStatus } from '@/lib/subscriptionUtils';
import { applyPersistedInteractions, saveShortlistState, saveInterestSentState } from '@/lib/interactionStore';
import { getOptimizedImageUrl, DEFAULT_FEMALE_AVATAR } from '@/lib/imageUtils';
import SubscriptionModal from '@/components/dashboard/SubscriptionModal';
import { ProfileStatusIcons, checkIsVerified, checkIsPremium, checkIsBoosted } from '@/components/common/ProfileBadges';
import { useSignalR } from '@/context/SignalRContext';

// --- Height Conversion Utilities ---
function cmToFtIn(cm: number): string {
  const totalInches = Math.round(cm / 2.54);
  const ft = Math.floor(totalInches / 12);
  const inch = totalInches % 12;
  return `${ft}ft ${inch}in`;
}

function parseHeightToFeet(val: any): number {
  if (!val) return 5.3;
  if (typeof val === 'number') return val;
  const str = String(val).trim();
  const match = str.match(/(\d+)\s*(?:ft|')(?:\s*(\d+)\s*(?:in|"))?/i);
  if (match) {
    const ft = parseInt(match[1], 10) || 5;
    const inch = parseInt(match[2], 10) || 0;
    return ft + inch / 12;
  }
  const cmMatch = str.match(/(\d{2,3})\s*cm/i);
  if (cmMatch) {
    return (parseInt(cmMatch[1], 10) / 2.54) / 12;
  }
  const num = parseFloat(str);
  return isNaN(num) ? 5.3 : num;
}

const DEFAULT_INCOME_OPTIONS = [
  { id: 1, label: "No Income" },
  { id: 2, label: "Rs. 0 - 1 Lakh" },
  { id: 3, label: "Rs. 1 - 2 Lakh" },
  { id: 4, label: "Rs. 2 - 3 Lakh" },
  { id: 5, label: "Rs. 3 - 4 Lakh" },
  { id: 6, label: "Rs. 4 - 5 Lakh" },
  { id: 7, label: "Rs. 5 - 7 Lakh" },
  { id: 8, label: "Rs. 7 - 10 Lakh" },
  { id: 9, label: "Rs. 10 - 12 Lakh" },
  { id: 10, label: "Rs. 12 - 15 Lakh" },
  { id: 11, label: "Rs. 15 - 20 Lakh" },
  { id: 12, label: "Rs. 20 - 35 Lakh" },
  { id: 13, label: "Rs. 35 - 50 Lakh" },
  { id: 14, label: "Rs. 50 - 75 Lakh" },
  { id: 15, label: "Rs. 75 - 100 Lakh" },
  { id: 16, label: "Rs. 1 Crore & Above" },
];

// Default Filters Model ("Open to All" when untouched!)
const createDefaultFilters = (minAge: number = 18, maxIncomeIdx: number = DEFAULT_INCOME_OPTIONS.length - 1) => ({
  ageMin: minAge,
  ageMax: 90,
  heightMin: 4.0,  // Full open range (only sent to API when narrowed by VIP user)
  heightMax: 7.0,
  maritalStatus: [] as string[],
  motherTongue: [] as string[],
  sect: [] as string[],
  caste: [] as string[],
  countries: [] as string[],
  states: [] as string[],
  cities: [] as string[],
  education: [] as string[],
  employedIn: [] as string[],
  incomeIndexMin: 0,
  incomeIndexMax: maxIncomeIdx,
  profileCreatedFor: [] as string[],
  // Quick Chips (VIP Only)
  verifiedOnly: false,
  withPhotoOnly: false,
  onlineOnly: false,
  premiumOnly: false,
});

const INITIAL_SEARCH_FILTERS = createDefaultFilters(18);

// Exact VIP-only modal tabs (Free users get ONLY: Age, Marital Status, Sect, State — exact parity outside & inside!)
const VIP_LOCKED_MODAL_TABS = new Set<string>([
  "Height",
  "Caste",
  "City",
  "Mother Tongue",
  "Education",
  "Employed In",
  "Annual Income",
  "Verified Profiles",
  "Profiles With Photos",
  "Online Profiles",
  "Premium Profiles",
]);

const STORAGE_KEY = "nikah_find_match_saved_filters_v4";

// 🌟 REUSABLE PREMIUM DUAL-THUMB RANGE SLIDER — DESIGN 2 (Floating Live Value Bubbles)
interface DualRangeSliderProps {
  min: number;
  max: number;
  step?: number;
  minVal: number;
  maxVal: number;
  minGap?: number;
  formatValue?: (val: number) => string;
  showBubbles?: boolean;
  onChange: (min: number, max: number) => void;
}

function formatCompactIncomeBubble(raw: string | undefined): string {
  if (!raw) return 'Any';
  const s = raw.trim();
  if (/no\s*income|not\s*working/i.test(s)) return '₹0';
  if (/open\s*to\s*all|any/i.test(s)) return 'Any';
  const cleaned = s
    .replace(/^Rs\.?\s*/i, '₹')
    .replace(/^INR\s*/i, '₹')
    .replace(/\s*Lakhs?\b/gi, 'L')
    .replace(/\s*Crores?\b/gi, 'Cr')
    .replace(/Under\s*/i, '<')
    .replace(/Above\s*/i, '>')
    .replace(/\s*-\s*/g, '-');
  return cleaned.length > 11 ? `${cleaned.slice(0, 10)}…` : cleaned;
}

function DualRangeSlider({
  min,
  max,
  step = 1,
  minVal,
  maxVal,
  minGap = 1,
  formatValue,
  showBubbles = true,
  onChange,
}: DualRangeSliderProps) {
  const span = max - min || 1;
  const minPercent = Math.max(0, Math.min(100, ((minVal - min) / span) * 100));
  const maxPercent = Math.max(0, Math.min(100, ((maxVal - min) / span) * 100));

  const minLabel = formatValue ? formatValue(minVal) : String(minVal);
  const maxLabel = formatValue ? formatValue(maxVal) : String(maxVal);

  // Separate bubble positions gently when thumbs are close so pills never overlap
  let leftBubblePct = minPercent;
  let rightBubblePct = maxPercent;
  const minPctGap = 20;
  if (rightBubblePct - leftBubblePct < minPctGap) {
    const mid = (leftBubblePct + rightBubblePct) / 2;
    leftBubblePct = Math.max(6, Math.min(100 - minPctGap - 6, mid - minPctGap / 2));
    rightBubblePct = Math.min(94, leftBubblePct + minPctGap);
  } else {
    leftBubblePct = Math.max(6, Math.min(94, leftBubblePct));
    rightBubblePct = Math.max(6, Math.min(94, rightBubblePct));
  }

  return (
    <div className={`relative w-full select-none touch-none ${showBubbles ? 'pt-8 pb-1' : 'py-1'}`}>
      {showBubbles && (
        <>
          {/* Left Floating Live Bubble */}
          <div
            className="pointer-events-none absolute top-0 -translate-x-1/2 flex flex-col items-center transition-[left] duration-75 z-30"
            style={{ left: `calc(${leftBubblePct}% + ${11 - leftBubblePct * 0.22}px)` }}
          >
            <span className="px-2 py-0.5 rounded-lg bg-[#0F172A] text-white text-[10.5px] font-extrabold leading-tight whitespace-nowrap shadow-[0_4px_10px_rgba(15,23,42,0.24)]">
              {minLabel}
            </span>
            <span className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[4.5px] border-t-[#0F172A]" />
          </div>

          {/* Right Floating Live Bubble */}
          <div
            className="pointer-events-none absolute top-0 -translate-x-1/2 flex flex-col items-center transition-[left] duration-75 z-30"
            style={{ left: `calc(${rightBubblePct}% + ${11 - rightBubblePct * 0.22}px)` }}
          >
            <span className="px-2 py-0.5 rounded-lg bg-[#0F172A] text-white text-[10.5px] font-extrabold leading-tight whitespace-nowrap shadow-[0_4px_10px_rgba(15,23,42,0.24)]">
              {maxLabel}
            </span>
            <span className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[4.5px] border-t-[#0F172A]" />
          </div>
        </>
      )}

      <div className="relative w-full h-7 flex items-center">
        {/* Background Track */}
        <div className="absolute inset-x-0 h-1.5 bg-[#E2E8F0] rounded-full" />

        {/* Active Range Highlight Bar */}
        <div
          className="absolute h-1.5 bg-gradient-to-r from-[#F43F5E] to-[#E21E5B] rounded-full pointer-events-none transition-[left,width] duration-75"
          style={{
            left: `${minPercent}%`,
            width: `${Math.max(0, maxPercent - minPercent)}%`,
          }}
        />

        {/* Left Thumb (Min) */}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={minVal}
          onChange={(e) => {
            const val = Math.min(Number(e.target.value), maxVal - minGap);
            onChange(val, maxVal);
          }}
          className="absolute inset-x-0 w-full h-1.5 appearance-none bg-transparent pointer-events-none cursor-pointer
            [&::-webkit-slider-runnable-track]:appearance-none
            [&::-moz-range-track]:appearance-none
            [&::-webkit-slider-thumb]:pointer-events-auto
            [&::-webkit-slider-thumb]:appearance-none
            [&::-webkit-slider-thumb]:w-[22px]
            [&::-webkit-slider-thumb]:h-[22px]
            [&::-webkit-slider-thumb]:rounded-full
            [&::-webkit-slider-thumb]:bg-[#E21E5B]
            [&::-webkit-slider-thumb]:border-[3px]
            [&::-webkit-slider-thumb]:border-white
            [&::-webkit-slider-thumb]:shadow-[0_3px_10px_rgba(226,30,91,0.42)]
            [&::-webkit-slider-thumb]:hover:scale-110
            [&::-webkit-slider-thumb]:active:scale-115
            [&::-webkit-slider-thumb]:transition-transform
            [&::-moz-range-thumb]:pointer-events-auto
            [&::-moz-range-thumb]:appearance-none
            [&::-moz-range-thumb]:w-[22px]
            [&::-moz-range-thumb]:h-[22px]
            [&::-moz-range-thumb]:rounded-full
            [&::-moz-range-thumb]:bg-[#E21E5B]
            [&::-moz-range-thumb]:border-[3px]
            [&::-moz-range-thumb]:border-white
            [&::-moz-range-thumb]:shadow-[0_3px_10px_rgba(226,30,91,0.42)]
            [&::-moz-range-thumb]:hover:scale-110
            [&::-moz-range-thumb]:active:scale-115
            [&::-moz-range-thumb]:transition-transform"
          style={{ zIndex: minVal > max - (max - min) * 0.15 ? 25 : 20 }}
        />

        {/* Right Thumb (Max) */}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={maxVal}
          onChange={(e) => {
            const val = Math.max(Number(e.target.value), minVal + minGap);
            onChange(minVal, val);
          }}
          className="absolute inset-x-0 w-full h-1.5 appearance-none bg-transparent pointer-events-none cursor-pointer
            [&::-webkit-slider-runnable-track]:appearance-none
            [&::-moz-range-track]:appearance-none
            [&::-webkit-slider-thumb]:pointer-events-auto
            [&::-webkit-slider-thumb]:appearance-none
            [&::-webkit-slider-thumb]:w-[22px]
            [&::-webkit-slider-thumb]:h-[22px]
            [&::-webkit-slider-thumb]:rounded-full
            [&::-webkit-slider-thumb]:bg-[#E21E5B]
            [&::-webkit-slider-thumb]:border-[3px]
            [&::-webkit-slider-thumb]:border-white
            [&::-webkit-slider-thumb]:shadow-[0_3px_10px_rgba(226,30,91,0.42)]
            [&::-webkit-slider-thumb]:hover:scale-110
            [&::-webkit-slider-thumb]:active:scale-115
            [&::-webkit-slider-thumb]:transition-transform
            [&::-moz-range-thumb]:pointer-events-auto
            [&::-moz-range-thumb]:appearance-none
            [&::-moz-range-thumb]:w-[22px]
            [&::-moz-range-thumb]:h-[22px]
            [&::-moz-range-thumb]:rounded-full
            [&::-moz-range-thumb]:bg-[#E21E5B]
            [&::-moz-range-thumb]:border-[3px]
            [&::-moz-range-thumb]:border-white
            [&::-moz-range-thumb]:shadow-[0_3px_10px_rgba(226,30,91,0.42)]
            [&::-moz-range-thumb]:hover:scale-110
            [&::-moz-range-thumb]:active:scale-115
            [&::-moz-range-thumb]:transition-transform"
          style={{ zIndex: 21 }}
        />
      </div>
    </div>
  );
}

export default function FindMatchPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { resolvePresence, fetchBulkOnlineStatuses, isConnected: isSignalRConnected } = useSignalR();

  // Mode: 'form' (Search Profiles form) or 'results' (Search Results card feed)
  const [viewMode, setViewMode] = useState<'form' | 'results'>('form');

  // Filters State
  const [filters, setFilters] = useState(INITIAL_SEARCH_FILTERS);

  // Active Bottom Sheet in Form Mode (e.g. 'maritalStatus', 'caste', 'states', etc.)
  const [activeSheet, setActiveSheet] = useState<string | null>(null);
  const [sheetSearch, setSheetSearch] = useState("");

  // User Gender & Minimum Legal Marriage Age (Male searches Female -> min 18, Female searches Male -> min 21)
  const [currentUserGender, setCurrentUserGender] = useState<'Male' | 'Female' | null>(null);

  const targetMinAge = useMemo(() => {
    if (currentUserGender?.toLowerCase() === 'female') {
      return 21; // Female user seeks Groom (Male) -> Indian Legal Marriage Age is 21
    }
    return 18; // Male user seeks Bride (Female) -> Indian Legal Marriage Age is 18
  }, [currentUserGender]);

  // 2-Column Filters Modal in Results Mode (Screenshots 6-9)
  const [showFiltersModal, setShowFiltersModal] = useState(false);
  const [modalActiveTab, setModalActiveTab] = useState<string>("Age");
  const [modalCasteSearch, setModalCasteSearch] = useState("");

  // Results & Profiles State
  const [profiles, setProfiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchingMore, setFetchingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isUserPaid, setIsUserPaid] = useState(false);
  const [unlockedPhotoIds, setUnlockedPhotoIds] = useState<Set<number>>(new Set());
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeFeatureName, setUpgradeFeatureName] = useState("Advanced Filters");

  // Dynamic Masters from DB
  const [incomeOptions, setIncomeOptions] = useState<{ id: number; label: string }[]>(DEFAULT_INCOME_OPTIONS);
  const incomeSteps = useMemo(() => incomeOptions.map((o) => o.label), [incomeOptions]);

  const [masterOptions, setMasterOptions] = useState<Record<string, string[]>>({
    MARITAL_STATUS: ["Never Married", "Divorced", "Widowed", "Awaiting Divorce", "Annulled", "Khula", "Separated"],
    SECTS: ["Sunni", "Shia", "Just Muslim"],
    CASTES: getCachedMasterValues('CASTES').length > 0 ? getCachedMasterValues('CASTES') : [
      "Ansari", "Qureshi", "Syed", "Sheikh or Shaikh", "Khan or Pathan", "Siddiqui",
      "Malik", "Mansoori", "Saifi", "Abbasi", "Farooqui", "Usmani", "No Caste", "Other"
    ],
    MOTHER_TONGUES: ["Urdu", "Hindi", "English", "Bengali", "Punjabi", "Gujarati", "Marathi", "Tamil", "Telugu", "Malayalam", "Kannada", "Kashmiri", "Deccani", "Other"],
    STATES: getCachedMasterValues('STATES').length > 0 ? getCachedMasterValues('STATES') : [
      "Uttar Pradesh", "Delhi", "Maharashtra", "Bihar", "Karnataka", "Telangana", "West Bengal", "Gujarat", "Madhya Pradesh", "Rajasthan"
    ],
    CITIES: [] as string[],
    EDUCATIONS: ["B.A.", "B.Sc.", "B.Com.", "B.Tech / B.E.", "M.B.A.", "M.C.A.", "M.B.B.S.", "Aalim Hafiz / Alaima Hafiza", "Diploma", "Other"],
    EMPLOYED_IN: ["Business/Self Employed", "Defence", "Government/Public Sector", "Private Sector", "Not Working"]
  });

  const [countriesMaster, setCountriesMaster] = useState<{ id: number; name: string }[]>(() =>
    getCachedMasterOptions('COUNTRIES')
      .map(c => ({ id: Number(c.id || 0), name: String(c.value || '').trim() }))
      .filter(c => c.id > 0 && c.name && c.name.toLowerCase() !== 'pakistan')
  );
  const [availableStates, setAvailableStates] = useState<{ id: number; value: string }[]>([]);
  const [loadingStates, setLoadingStates] = useState(false);
  const [availableCities, setAvailableCities] = useState<string[]>([]);
  const [loadingCities, setLoadingCities] = useState(false);

  const getToken = useCallback(() => getAuthToken(), []);

  // 1. Load Saved Filters from localStorage on Mount & Prefetch common routes
  useEffect(() => {
    try {
      router.prefetch('/dashboard/profile');
      router.prefetch('/dashboard');
      router.prefetch('/dashboard/activity');
      router.prefetch('/dashboard/messages');
      router.prefetch('/dashboard/my-profile');
    } catch {}

    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed && typeof parsed === 'object') {
            setFilters(prev => ({ ...prev, ...parsed }));
          }
        } catch {}
      }

      // Check URL query parameters (e.g. if arriving directly with ?view=results)
      if (searchParams.get('view') === 'results') {
        setViewMode('results');
      }

      // Check localStorage for gender
      try {
        const detailsStr = localStorage.getItem("user_details");
        if (detailsStr) {
          const u = JSON.parse(detailsStr);
          const g = u?.gender || u?.Gender;
          if (g && (String(g).toLowerCase() === 'male' || String(g).toLowerCase() === 'female')) {
            setCurrentUserGender(String(g).toLowerCase() === 'female' ? 'Female' : 'Male');
          }
        }
      } catch {}
    }
  }, [searchParams]);

  // 1b. Fetch User Profile to accurately detect Gender & enforce Legal Marriage Age
  useEffect(() => {
    const fetchUserGender = async () => {
      const token = getToken();
      if (!token) return;
      try {
        const [profRes, unlockedRes] = await Promise.all([
          fetchProfileDetailsApi(0, token),
          fetchDashboardApi('gallery-requests-accepted', 1, token),
        ]);
        if (profRes.success && profRes.data) {
          const p = profRes.data.profile || profRes.data.Profile || profRes.data;
          const g = p?.gender || p?.Gender;
          if (g && (String(g).toLowerCase() === 'male' || String(g).toLowerCase() === 'female')) {
            setCurrentUserGender(String(g).toLowerCase() === 'female' ? 'Female' : 'Male');
          }
        }
        const unlockedList = Array.isArray(unlockedRes?.data) ? unlockedRes.data : [];
        if (unlockedList.length > 0) {
          const ids = new Set<number>();
          for (const item of unlockedList) {
            const id = Number(item?.userId ?? item?.UserId ?? item?.id ?? 0);
            if (id > 0) ids.add(id);
          }
          setUnlockedPhotoIds(ids);
        }
      } catch {}
    };
    fetchUserGender();
  }, [getToken]);

  // 1c. Automatically ensure ageMin satisfies targetMinAge constraint
  useEffect(() => {
    setFilters(prev => {
      if (prev.ageMin < targetMinAge) {
        return { ...prev, ageMin: targetMinAge };
      }
      return prev;
    });
  }, [targetMinAge]);

  // 2. Fetch Master Data from 24h Single-Call Bundle (0ms cached!)
  useEffect(() => {
    const loadMasters = async () => {
      try {
        const bundle = await fetchMasterBundleApi();
        const marital = bundle.MARITAL_STATUS || [];
        const sects = bundle.SECTS || [];
        const castes = bundle.CASTES || [];
        const tongues = bundle.MOTHER_TONGUES || [];
        const countries = (bundle.COUNTRIES && bundle.COUNTRIES.length > 0)
          ? bundle.COUNTRIES
          : await fetchMasterDataApi('COUNTRIES').catch(() => []);
        const educations = bundle.EDUCATIONS || [];
        const occupations = bundle.EMPLOYMENT_SECTORS || [];
        const incomes = bundle.INCOME_RANGES || [];

        if (Array.isArray(incomes) && incomes.length > 0) {
          const parsedIncomes = incomes
            .map((i: any, idx: number) => ({
              id: Number(i.id ?? i.Id ?? idx + 1),
              label: String(i.value ?? i.Value ?? i.name ?? i.Name ?? '').trim(),
            }))
            .filter((i: any) => i.id > 0 && i.label);
          if (parsedIncomes.length > 0) {
            setIncomeOptions(parsedIncomes);
            setFilters(prev => ({
              ...prev,
              incomeIndexMin: Math.min(prev.incomeIndexMin, parsedIncomes.length - 1),
              incomeIndexMax: prev.incomeIndexMax >= DEFAULT_INCOME_OPTIONS.length - 1
                ? parsedIncomes.length - 1
                : Math.min(prev.incomeIndexMax, parsedIncomes.length - 1),
            }));
          }
        }

        const extractVals = (list: any[]) => {
          if (Array.isArray(list) && list.length > 0) {
            return list.map(item => String(item.value || item.Value || item.name || item.Name || '').trim()).filter(Boolean);
          }
          return [];
        };

        if (Array.isArray(countries) && countries.length > 0) {
          const parsedCountries = countries
            .map((c: any) => ({
              id: Number(c.id ?? c.Id ?? 0),
              name: String(c.value ?? c.Value ?? c.countryName ?? c.CountryName ?? '').trim(),
            }))
            .filter((c: any) => c.id > 0 && c.name && c.name.toLowerCase() !== 'pakistan');
          if (parsedCountries.length > 0) {
            setCountriesMaster(parsedCountries);
          }
        }

        setMasterOptions(prev => ({
          ...prev,
          MARITAL_STATUS: extractVals(marital).length > 0 ? extractVals(marital) : prev.MARITAL_STATUS,
          SECTS: extractVals(sects).length > 0 ? extractVals(sects) : prev.SECTS,
          CASTES: extractVals(castes).length > 0 ? extractVals(castes) : prev.CASTES,
          MOTHER_TONGUES: extractVals(tongues).length > 0 ? extractVals(tongues) : prev.MOTHER_TONGUES,
          EDUCATIONS: extractVals(educations).length > 0 ? extractVals(educations) : prev.EDUCATIONS,
          EMPLOYED_IN: extractVals(occupations).length > 0 ? extractVals(occupations) : prev.EMPLOYED_IN,
        }));
      } catch {}
    };
    loadMasters();

    // Check user subscription status & listen for live upgrades / expirations without page refresh!
    const syncPaidLive = () => {
      const status = getClientSubscriptionStatus();
      const nextPaid = Boolean(status?.isPaid);
      setIsUserPaid(nextPaid);
      if (!nextPaid) {
        // Plan expired -> immediately clear any VIP-only filters so free restrictions engage live!
        setFilters(prev => ({
          ...prev,
          heightMin: 4.0,
          heightMax: 7.0,
          caste: [],
          motherTongue: [],
          cities: [],
          education: [],
          employedIn: [],
          incomeIndexMin: 0,
          incomeIndexMax: incomeOptions.length - 1,
          verifiedOnly: false,
          withPhotoOnly: false,
          onlineOnly: false,
          premiumOnly: false,
        }));
      }
    };
    syncPaidLive();
    window.addEventListener('subscription_updated', syncPaidLive);
    return () => window.removeEventListener('subscription_updated', syncPaidLive);
  }, []);

  // 3a. Load States dynamically for ALL selected Countries (Free + VIP)
  useEffect(() => {
    if (filters.countries.length === 0) {
      setAvailableStates([]);
      setAvailableCities([]);
      if (filters.states.length > 0 || filters.cities.length > 0) {
        setFilters(prev => ({ ...prev, states: [], cities: [] }));
      }
      return;
    }
    const loadStates = async () => {
      setLoadingStates(true);
      try {
        const selectedIds = countriesMaster
          .filter(c => filters.countries.includes(c.name))
          .map(c => c.id);
        if (selectedIds.length === 0) {
          setAvailableStates([]);
          return;
        }
        const rows = await fetchStatesByCountriesApi(selectedIds);
        const deduped = rows.map(r => ({ id: Number(r.id), value: String(r.value).trim() })).filter(r => r.id > 0 && r.value);
        setAvailableStates(deduped);
        const validSet = new Set(deduped.map(s => s.value));
        setFilters(prev => {
          const validStates = prev.states.filter(s => validSet.has(s));
          return validStates.length === prev.states.length ? prev : { ...prev, states: validStates };
        });
      } catch {
        setAvailableStates([]);
      } finally {
        setLoadingStates(false);
      }
    };
    loadStates();
  }, [filters.countries, countriesMaster]);

  // 3b. Load Cities dynamically for ALL selected States (VIP Only)
  useEffect(() => {
    if (!isUserPaid || filters.states.length === 0) {
      setAvailableCities([]);
      if (filters.states.length === 0 && filters.cities.length > 0) {
        setFilters(prev => ({ ...prev, cities: [] }));
      }
      return;
    }
    const loadCities = async () => {
      setLoadingCities(true);
      try {
        const matchedStateIds = availableStates
          .filter(s => filters.states.includes(s.value))
          .map(s => s.id);
        if (matchedStateIds.length === 0) {
          setAvailableCities([]);
          return;
        }
        const rows = await fetchCitiesByStatesApi(matchedStateIds);
        const merged = Array.from(
          new Set(rows.map(c => String(c.value || '').trim()).filter(Boolean))
        ).sort((a, b) => a.localeCompare(b));
        setAvailableCities(merged);
        const mergedSet = new Set(merged);
        setFilters(prev => {
          const validCities = prev.cities.filter(c => mergedSet.has(c));
          return validCities.length === prev.cities.length ? prev : { ...prev, cities: validCities };
        });
      } catch {
        setAvailableCities([]);
      } finally {
        setLoadingCities(false);
      }
    };
    loadCities();
  }, [filters.states, availableStates, isUserPaid]);

  // 4. Load Matches API Call (100% Exact Filter Logic — 0ms Back-Cache + Background Refresh)
  const loadMatches = useCallback(async (pageNum: number = 1, append: boolean = false, customFilters?: typeof filters, silent: boolean = false) => {
    const token = getToken();
    if (!token) return;

    if (pageNum === 1) {
      if (!silent) setLoading(true);
    } else {
      setFetchingMore(true);
    }

    const f = customFilters || filters;
    const paidAllowed = Boolean(isUserPaid || getClientSubscriptionStatus().isPaid);

    // Only send Height/Income when VIP user explicitly narrowed from Open-to-All full range
    const heightNarrowed = paidAllowed && (f.heightMin > 4.01 || f.heightMax < 6.99);
    const incomeNarrowed = paidAllowed && (f.incomeIndexMin > 0 || f.incomeIndexMax < incomeOptions.length - 1);

    const payload = {
      searchText: "",
      ageMin: Math.max(f.ageMin || targetMinAge, targetMinAge),
      ageMax: f.ageMax || 90,
      heightMin: heightNarrowed ? Number(f.heightMin.toFixed(2)) : null,
      heightMax: heightNarrowed ? Number(f.heightMax.toFixed(2)) : null,
      maritalStatus: f.maritalStatus.length > 0 ? f.maritalStatus : null,
      sect: f.sect.length > 0 ? f.sect : null,
      countries: f.countries.length > 0 ? f.countries : null,
      states: f.states.length > 0 ? f.states : null,
      // VIP-Only Filters (strictly null/false for Free users — also double-enforced on backend API & SQL!)
      caste: paidAllowed && f.caste.length > 0 ? f.caste : null,
      motherTongue: paidAllowed && f.motherTongue.length > 0 ? f.motherTongue : null,
      cities: paidAllowed && f.cities.length > 0 ? f.cities : null,
      education: paidAllowed && f.education.length > 0 ? f.education : null,
      employedIn: paidAllowed && f.employedIn.length > 0 ? f.employedIn : null,
      incomeMinId: incomeNarrowed ? (incomeOptions[f.incomeIndexMin]?.id ?? null) : null,
      incomeMaxId: incomeNarrowed ? (incomeOptions[f.incomeIndexMax]?.id ?? null) : null,
      withPhotoOnly: paidAllowed ? Boolean(f.withPhotoOnly) : false,
      verifiedOnly: paidAllowed ? Boolean(f.verifiedOnly) : false,
      onlineOnly: paidAllowed ? Boolean(f.onlineOnly) : false,
      premiumOnly: paidAllowed ? Boolean(f.premiumOnly) : false,
      pageNumber: pageNum,
      pageSize: 20
    };

    try {
      const res = await searchMatchesApi(payload, token);
      const list = (res && res.success && Array.isArray(res.data)) ? res.data : [];

      if (res?.isUserPaid !== undefined) {
        setIsUserPaid(Boolean(res.isUserPaid));
      }

      const persistedList = applyPersistedInteractions(list);
      setProfiles(prev => {
        const nextList = !append
          ? persistedList
          : (() => {
              const existingIds = new Set(prev.map(p => Number(p.userId || p.UserId)));
              const newAdditions = persistedList.filter((p: any) => !existingIds.has(Number(p.userId || p.UserId)));
              return [...prev, ...newAdditions];
            })();
        if (typeof window !== 'undefined') {
          try {
            sessionStorage.setItem('cached_find_match_results', JSON.stringify({
              profiles: nextList,
              hasMore: list.length >= 20,
              ts: Date.now(),
            }));
          } catch {}
        }
        return nextList;
      });

      setHasMore(list.length >= 20);
    } catch (err) {
      console.error("Error searching matches:", err);
      if (!append && !silent) setProfiles([]);
      setHasMore(false);
    } finally {
      setLoading(false);
      setFetchingMore(false);
    }
  }, [getToken, filters, isUserPaid, targetMinAge]);

  // ⚡ 0ms Back-Navigation Hydrate for Find Match (Mobile & Desktop)
  const hydratedFromCacheRef = useRef(false);
  useEffect(() => {
    if (typeof window === 'undefined' || hydratedFromCacheRef.current) return;
    hydratedFromCacheRef.current = true;
    try {
      const rawCache = sessionStorage.getItem('cached_find_match_results');
      if (rawCache) {
        const parsed = JSON.parse(rawCache);
        if (Array.isArray(parsed?.profiles) && parsed.profiles.length > 0) {
          setProfiles(applyPersistedInteractions(parsed.profiles));
          setHasMore(Boolean(parsed.hasMore));
          setLoading(false);
          if (sessionStorage.getItem('last_browse_page') === '/dashboard/find-match') {
            setViewMode('results');
          }
        }
      }
    } catch {}
  }, []);

  // Do NOT auto-load matches on mount — show clean filter form until user applies filters & clicks Search Matches
  // (Cached results only restore if user navigated back from a profile detail card they opened from Find Match.)

  // Complete Filter Reset Helper (Clears State + localStorage + Cities + Reloads Open All if in results view)
  const handleClearAllFilters = useCallback((reloadResults: boolean = false) => {
    const clean = createDefaultFilters(targetMinAge);
    setFilters(clean);
    setAvailableStates([]);
    setAvailableCities([]);
    setPage(1);
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem("nikah_find_match_saved_filters_v2");
      } catch {}
    }
    if (reloadResults) {
      loadMatches(1, false, clean);
    }
  }, [targetMinAge, loadMatches]);

  // Active Filter Counter (Accurate badge for Filters button & Clear All visibility)
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.ageMin > targetMinAge || filters.ageMax < 90) count++;
    if (filters.maritalStatus.length > 0) count++;
    if (filters.sect.length > 0) count++;
    if (filters.countries.length > 0) count++;
    if (filters.states.length > 0) count++;
    if (isUserPaid) {
      if (filters.heightMin > 4.01 || filters.heightMax < 6.99) count++;
      if (filters.caste.length > 0) count++;
      if (filters.motherTongue.length > 0) count++;
      if (filters.cities.length > 0) count++;
      if (filters.education.length > 0) count++;
      if (filters.employedIn.length > 0) count++;
      if (filters.incomeIndexMin > 0 || filters.incomeIndexMax < incomeOptions.length - 1) count++;
      if (filters.verifiedOnly) count++;
      if (filters.withPhotoOnly) count++;
      if (filters.onlineOnly) count++;
      if (filters.premiumOnly) count++;
    }
    return count;
  }, [filters, targetMinAge, isUserPaid]);

  // 🚀 AUTOMATIC INFINITE SCROLL (20 PROFILES PER PAGE, SMOOTH SCROLL)
  useEffect(() => {
    if (viewMode !== 'results') return;
    const handleScroll = () => {
      if (loading || fetchingMore || !hasMore) return;
      if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 1400) {
        setPage(prev => {
          const nextPage = prev + 1;
          loadMatches(nextPage, true);
          return nextPage;
        });
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [viewMode, loading, fetchingMore, hasMore, loadMatches]);

  // Execute Search from Form
  const handleExecuteSearch = () => {
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(filters));
    }
    setViewMode('results');
    setPage(1);
    loadMatches(1, false, filters);
  };

  // Quick Chip Toggles (VIP Only — Disabled for Free users, no popup!)
  const toggleQuickChip = (chipKey: 'verifiedOnly' | 'withPhotoOnly' | 'onlineOnly' | 'premiumOnly') => {
    if (!isUserPaid) return;
    setFilters(prev => {
      const updated = { ...prev, [chipKey]: !prev[chipKey] };
      setPage(1);
      loadMatches(1, false, updated);
      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      }
      return updated;
    });
  };

  const actionGenRef = useRef<Record<number, number>>({});

  // ⚡ 0ms Optimistic UI + Sequential Queue (Send -> Withdraw -> Send works on 1st click even on slow net!)
  const handleAction = async (receiverId: number, type: string, explicitStatus?: string) => {
    const token = getToken();
    if (!token) return;

    const myGen = (actionGenRef.current[receiverId] || 0) + 1;
    actionGenRef.current[receiverId] = myGen;

    const prevSnapshot = profiles;
    const targetUser = profiles.find(p => Number(p.userId || p.UserId) === receiverId);
    const isCurShort = Boolean(targetUser?.isShortlisted || targetUser?.IsShortlisted);
    const actionStat = explicitStatus || (type === 'SHORTLIST' ? (isCurShort ? 'NONE' : 'SHORTLISTED') : type === 'UNDO_INTEREST' ? 'WITHDRAWN' : 'PENDING');

    if (type === 'UNDO_INTEREST' || actionStat === 'WITHDRAWN') {
      const memberName = targetUser?.fullName || targetUser?.FullName || 'this member';
      const ok = await confirmWithdrawInterest(memberName);
      if (!ok) return;
    }

    // Apply 0ms optimistic flip IMMEDIATELY before API responds
    if (type === 'UNDO_INTEREST' || actionStat === 'WITHDRAWN') {
      saveInterestSentState(receiverId, 'WITHDRAWN');
      showActionFeedback('Proposal Removed', 'undo');
      setProfiles(prev => prev.map(p =>
        Number(p.userId || p.UserId) === receiverId
          ? { ...p, hasSentInterest: false, isInterestSent: false, IsInterestSent: false, interestStatus: 'Withdrawn', InterestStatus: 'Withdrawn' }
          : p
      ));
    } else if (type === 'INTEREST' && actionStat === 'ACCEPTED') {
      saveInterestSentState(receiverId, 'ACCEPTED');
      showActionFeedback('Proposal Accepted!', 'accept');
      setProfiles(prev => prev.map(p =>
        Number(p.userId || p.UserId) === receiverId
          ? { ...p, isInterestReceived: false, IsInterestReceived: false, isInterestSent: false, IsInterestSent: false, interestStatus: 'Accepted', InterestStatus: 'Accepted' }
          : p
      ));
    } else if (type === 'INTEREST' && actionStat === 'DECLINED') {
      saveInterestSentState(receiverId, 'DECLINED');
      showActionFeedback('Proposal Declined', 'neutral');
      setProfiles(prev => prev.map(p =>
        Number(p.userId || p.UserId) === receiverId
          ? { ...p, isInterestReceived: false, IsInterestReceived: false, interestStatus: 'Declined', InterestStatus: 'Declined' }
          : p
      ));
    } else if (type === 'INTEREST') {
      // Wait for server response before animating/marking sent (respects 24h cancel cooldown & daily limit!)
    } else if (type === 'PHOTO_REQUEST') {
      showActionFeedback(actionStat === 'ACCEPTED' ? 'Photo Request Accepted!' : 'Photo Request Declined', actionStat === 'ACCEPTED' ? 'accept' : 'neutral');
      setProfiles(prev => prev.map(p =>
        Number(p.userId || p.UserId) === receiverId
          ? { ...p, hasRequestedMyPhoto: false, HasRequestedMyPhoto: false, photoRequestStatus: actionStat === 'ACCEPTED' ? 'Accepted' : 'Declined' }
          : p
      ));
    } else if (type === 'SHORTLIST') {
      const nextVal = !Boolean(isCurShort);
      saveShortlistState(receiverId, nextVal);
      showActionFeedback(nextVal ? 'Saved ★' : 'Removed from Saved', nextVal ? 'sparkle' : 'neutral');
      setProfiles(prev => prev.map(p =>
        Number(p.userId || p.UserId) === receiverId
          ? { ...p, isShortlisted: nextVal, IsShortlisted: nextVal }
          : p
      ));
    }

    try {
      const res = await handleInteractionApiCall(receiverId, type, actionStat, token);
      if (res && res.success) {
        if (type === 'INTEREST' && actionStat === 'PENDING') {
          saveInterestSentState(receiverId, 'SENT');
          showActionFeedback('Proposal Sent!', 'heart');
          setProfiles(prev => prev.map(p =>
            Number(p.userId || p.UserId) === receiverId
              ? { ...p, hasSentInterest: true, isInterestSent: true, IsInterestSent: true, interestStatus: 'SentPending', InterestStatus: 'SentPending' }
              : p
          ));
        }
      } else if (actionGenRef.current[receiverId] === myGen) {
        if (!(type === 'INTEREST' && actionStat === 'PENDING')) setProfiles(prevSnapshot);
        if (!res?.isLimitReached && res?.message && !String(res.message).toLowerCase().includes('already sent')) {
          toast.error(res.message, { id: 'nq-toast' });
        }
      }
    } catch {
      if (actionGenRef.current[receiverId] === myGen) {
        if (!(type === 'INTEREST' && actionStat === 'PENDING')) setProfiles(prevSnapshot);
        toast.error("Failed to complete action. Please try again.", { id: 'nq-toast' });
      }
    }
  };

  const isNavigatingRef = useRef(false);
  const openProfileDetail = (user: any) => {
    if (isNavigatingRef.current) return;
    isNavigatingRef.current = true;
    setTimeout(() => { isNavigatingRef.current = false; }, 1200);
    const uId = user.userId || user.UserId;
    if (typeof window !== "undefined") {
      sessionStorage.setItem("last_browse_page", "/dashboard/find-match");
      sessionStorage.setItem("viewing_profile_target", JSON.stringify(user));
      localStorage.setItem("viewing_profile_target", JSON.stringify(user));
    }
    router.push(`/dashboard/profile?userId=${uId}`);
  };

  const handleStartChat = (user: any) => {
    const status = getClientSubscriptionStatus();
    if (!status.isPaid || !status.canChat) {
      setUpgradeFeatureName("Unlimited Chatting");
      setShowUpgradeModal(true);
      return;
    }
    const uId = Number(user.userId || user.UserId);
    const name = user.fullName || user.FullName || user.name || user.Name || 'Member';
    const photo = user.photoUrl || user.PhotoUrl || user.mainPhotoUrl || '';
    if (typeof window !== "undefined") {
      sessionStorage.setItem("last_browse_page", "/dashboard/find-match");
      sessionStorage.setItem('active_chat_target', JSON.stringify({
        userId: uId,
        fullName: name,
        name: name,
        photoUrl: photo
      }));
    }
    router.push('/dashboard/messages');
  };

  // Multi-select Toggle Handler for Form Bottom Sheets
  const toggleSheetOption = (listKey: keyof typeof filters, val: string) => {
    setFilters(prev => {
      const list = (prev[listKey] as string[]) || [];
      const exists = list.includes(val);
      const updated = exists ? list.filter(item => item !== val) : [...list, val];
      return { ...prev, [listKey]: updated };
    });
  };

  const setAllOrNone = (listKey: keyof typeof filters) => {
    setFilters(prev => ({ ...prev, [listKey]: [] })); // empty array = "Open to all"
  };

  // Helper formatting for summary text
  const getSummary = (list: string[], fallback: string = "Open to all") => {
    if (!list || list.length === 0) return fallback;
    if (list.length === 1) return list[0];
    return `${list[0]}, ${list[1]}${list.length > 2 ? ` (+${list.length - 2})` : ''}`;
  };

  // Convert decimal feet to label
  const formatHeightFeet = (ftVal: number) => {
    const totalInches = Math.round(ftVal * 12);
    const ft = Math.floor(totalInches / 12);
    const inch = totalInches % 12;
    return inch === 0 ? `${ft}ft` : `${ft}ft ${inch}in`;
  };

  // VIP Feature lock trigger
  const handleVipLockClick = (featureName: string) => {
    setUpgradeFeatureName(featureName);
    setShowUpgradeModal(true);
  };

  
  // ⚡ Sync live online presence over WebSocket for visible search results
  useEffect(() => {
    if (profiles.length > 0) {
      const ids = profiles.map((p) => Number(p.userId || p.UserId)).filter((id) => id > 0);
      if (ids.length > 0) fetchBulkOnlineStatuses(ids);
    }
  }, [profiles, isSignalRConnected, fetchBulkOnlineStatuses]);

  // ⚡ Sync shortlist & interest updates in real-time across pages
  useEffect(() => {
    const handleShortlistUpdate = (e: any) => {
      const { userId, isShortlisted } = e.detail || {};
      if (!userId) return;
      setProfiles((prev) =>
        prev.map((p) => {
          if (Number(p.userId || p.UserId || 0) === Number(userId)) {
            return { ...p, isShortlisted, IsShortlisted: isShortlisted };
          }
          return p;
        })
      );
    };
    const handleInterestUpdate = (e: any) => {
      const { userId, status } = e.detail || {};
      if (!userId) return;
      const targetId = Number(userId);
      setProfiles((prev) =>
        prev.map((p) => {
          if (Number(p.userId || p.UserId || 0) !== targetId) return p;
          if (status === 'ACCEPTED') {
            return { ...p, isInterestSent: false, IsInterestSent: false, hasSentInterest: false, isInterestReceived: false, IsInterestReceived: false, interestStatus: 'Accepted', InterestStatus: 'Accepted' };
          }
          if (status === 'DECLINED') {
            return { ...p, isInterestSent: false, IsInterestSent: false, hasSentInterest: false, isInterestReceived: false, IsInterestReceived: false, interestStatus: 'Declined', InterestStatus: 'Declined' };
          }
          if (status === 'WITHDRAWN') {
            return { ...p, isInterestSent: false, IsInterestSent: false, hasSentInterest: false, interestStatus: 'Withdrawn', InterestStatus: 'Withdrawn' };
          }
          return { ...p, isInterestSent: true, IsInterestSent: true, hasSentInterest: true, interestStatus: 'SentPending', InterestStatus: 'SentPending' };
        })
      );
    };
    window.addEventListener('shortlist_updated', handleShortlistUpdate);
    window.addEventListener('interest_sent_updated', handleInterestUpdate);
    return () => {
      window.removeEventListener('shortlist_updated', handleShortlistUpdate);
      window.removeEventListener('interest_sent_updated', handleInterestUpdate);
    };
  }, []);

  const renderQuickFilterChips = () => (
    <>
      <button
        onClick={() => setShowFiltersModal(true)}
        className="shrink-0 px-4 py-1.5 rounded-full border border-slate-200/90 bg-white text-slate-800 text-xs font-bold flex items-center gap-1.5 shadow-xs hover:border-[#E21E5B] active:scale-95 transition-all cursor-pointer"
      >
        <SlidersHorizontal size={13} className="text-[#E21E5B]" />
        <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
      </button>

      {activeFilterCount > 0 && (
        <button
          type="button"
          onClick={() => handleClearAllFilters(true)}
          className="shrink-0 px-3 py-1.5 rounded-full border border-rose-200 bg-rose-50 text-[#E21E5B] text-xs font-bold flex items-center gap-1 cursor-pointer"
        >
          <X size={12} />
          <span>Clear</span>
        </button>
      )}

      {[
        { key: 'verifiedOnly' as const, label: 'Verified' },
        { key: 'withPhotoOnly' as const, label: 'With Photo' },
        { key: 'onlineOnly' as const, label: 'Online Now' },
        { key: 'premiumOnly' as const, label: 'VIP Members', crown: true },
      ].map((chip) => (
        <button
          key={chip.key}
          type="button"
          disabled={!isUserPaid}
          onClick={() => toggleQuickChip(chip.key)}
          className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-extrabold transition-all flex items-center gap-1.5 select-none ${
            !isUserPaid
              ? 'bg-slate-50 text-slate-400 border border-slate-200/80 opacity-65 cursor-not-allowed'
              : filters[chip.key]
                ? 'bg-gradient-to-r from-[#E21E5B] to-[#9D174D] text-white border border-transparent shadow-[0_4px_12px_rgba(226,30,91,0.26)] cursor-pointer'
                : 'bg-white text-slate-700 border border-slate-200/90 hover:border-rose-200 hover:text-[#DC1E58] cursor-pointer shadow-2xs'
          }`}
        >
          {!isUserPaid ? <Lock size={10} className="text-amber-600" /> : chip.crown ? <Crown size={11} className="text-amber-500" /> : null}
          <span>{chip.label}</span>
        </button>
      ))}
    </>
  );

  const desktopSidebarRows = [
    { key: 'maritalStatus', label: 'Marital Status', value: getSummary(filters.maritalStatus), vip: false },
    { key: 'sect', label: 'Sect', value: getSummary(filters.sect), vip: false },
    { key: 'countries', label: 'Country', value: getSummary(filters.countries), vip: false },
    { key: 'states', label: 'State', value: filters.countries.length === 0 ? 'Select Country first' : getSummary(filters.states), vip: false },
    { key: 'height', label: 'Height Range', value: `${formatHeightFeet(filters.heightMin)} – ${formatHeightFeet(filters.heightMax)}`, vip: true },
    { key: 'caste', label: 'Caste / Biradari', value: getSummary(filters.caste), vip: true },
    { key: 'motherTongue', label: 'Mother Tongue', value: getSummary(filters.motherTongue), vip: true },
    { key: 'cities', label: 'City', value: filters.states.length === 0 ? 'Select State first' : getSummary(filters.cities), vip: true },
    { key: 'education', label: 'Education', value: getSummary(filters.education), vip: true },
    { key: 'income', label: 'Annual Income', value: `${incomeOptions[filters.incomeIndexMin]?.label ?? ''} – ${incomeOptions[filters.incomeIndexMax]?.label ?? ''}`, vip: true },
    { key: 'employedIn', label: 'Employed In', value: getSummary(filters.employedIn), vip: true },
  ];

  return (
    <div className="min-h-screen bg-white lg:bg-[#F9F8FA] font-sans text-slate-900 pb-24 lg:pb-12 selection:bg-[#E21E5B] selection:text-white">

      {/* ========================================================================= */}
      {/* 🧭 VIEW 1: MOBILE-ONLY SEARCH FORM (100% Preserved for <1024px)            */}
      {/* ========================================================================= */}
      {viewMode === 'form' && (
        <div className="lg:hidden">
          {/* Top Bar (Fixed) */}
          <div className="fixed top-0 inset-x-0 z-40 bg-white py-3 px-4 border-b border-slate-100 shadow-[0_1px_3px_rgba(0,0,0,0.02)]">
            <div className="max-w-md mx-auto flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => {
                    if (typeof window !== "undefined") {
                      const last = sessionStorage.getItem('last_browse_page');
                      if (last && last !== '/dashboard/find-match') {
                        router.push(last);
                        return;
                      }
                      if (window.history.length > 1) {
                        router.back();
                        return;
                      }
                    }
                    router.push('/dashboard');
                  }} 
                  className="w-9 h-9 rounded-full bg-white border border-slate-200/80 flex items-center justify-center text-slate-700 hover:bg-slate-50 active:scale-95 transition-all shadow-xs shrink-0 cursor-pointer"
                  aria-label="Back"
                >
                  <ChevronLeft size={20} className="stroke-[2.5]" />
                </button>
                <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                  Search Profiles
                </h1>
              </div>

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={() => handleClearAllFilters(false)}
                  className="text-xs font-bold text-[#E21E5B] hover:underline cursor-pointer px-2 py-1"
                >
                  Clear All ({activeFilterCount})
                </button>
              )}
            </div>
          </div>

          <div className="max-w-md mx-auto px-4 pt-16 lg:pt-24 pb-32 space-y-5">

          {/* SECTION 1: BASIC DETAILS */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 pl-1">Basic Details</h2>

            {/* AGE DUAL SLIDER CARD (FREE + VIP) */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Age</span>
                <span className="text-[10px] font-medium text-slate-400">
                  {currentUserGender === 'Female' ? 'Groom legal min: 21 yrs' : 'Bride legal min: 18 yrs'}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm font-extrabold text-slate-900">
                <span>Min {Math.max(filters.ageMin, targetMinAge)} yrs</span>
                <span>Max {filters.ageMax} yrs</span>
              </div>
              <DualRangeSlider
                min={targetMinAge}
                max={90}
                step={1}
                minVal={Math.max(filters.ageMin, targetMinAge)}
                maxVal={filters.ageMax}
                minGap={1}
                formatValue={(v) => `${v} yrs`}
                onChange={(min, max) => setFilters(prev => ({ ...prev, ageMin: min, ageMax: max }))}
              />
            </div>

            {/* MARITAL STATUS CARD (FREE + VIP) */}
            <div 
              onClick={() => { setSheetSearch(""); setActiveSheet('maritalStatus'); }}
              className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-xs flex items-center justify-between cursor-pointer hover:border-[#E21E5B]/40 active:scale-[0.99] transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-slate-50 border border-slate-200/60 flex items-center justify-center text-slate-600">
                  <Heart size={16} />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">Marital Status</div>
                  <div className="text-[11px] font-medium text-slate-500">
                    {getSummary(filters.maritalStatus)}
                  </div>
                </div>
              </div>
              <ChevronDown size={18} className="text-slate-400" />
            </div>

            {/* HEIGHT DUAL SLIDER CARD (VIP ONLY — Disabled for Free, No Popup) */}
            <div
              aria-disabled={!isUserPaid}
              className={`bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-3 ${!isUserPaid ? 'opacity-65 cursor-not-allowed select-none' : ''}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Height</span>
                {!isUserPaid && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9px] font-bold flex items-center gap-1">
                    <Lock size={9} /> VIP
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between text-sm font-extrabold text-slate-900">
                <span>{isUserPaid ? `Min ${formatHeightFeet(filters.heightMin)}` : 'Open to all'}</span>
                <span>{isUserPaid ? `Max ${formatHeightFeet(filters.heightMax)}` : 'Locked'}</span>
              </div>
              <div className={!isUserPaid ? 'pointer-events-none opacity-45' : ''}>
                <DualRangeSlider
                  min={4.0}
                  max={7.0}
                  step={0.0833}
                  minVal={filters.heightMin}
                  maxVal={filters.heightMax}
                  minGap={0.0833}
                  showBubbles={isUserPaid}
                  formatValue={(v) => formatHeightFeet(v)}
                  onChange={(min, max) => {
                    if (!isUserPaid) return;
                    setFilters(prev => ({ ...prev, heightMin: min, heightMax: max }));
                  }}
                />
              </div>
            </div>

            {/* MOTHER TONGUE CARD (VIP ONLY — Disabled for Free, No Popup) */}
            <div 
              aria-disabled={!isUserPaid}
              onClick={() => {
                if (!isUserPaid) return;
                setSheetSearch("");
                setActiveSheet('motherTongue');
              }}
              className={`bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-xs flex items-center justify-between transition-all ${
                isUserPaid ? 'cursor-pointer hover:border-[#E21E5B]/40 active:scale-[0.99]' : 'opacity-65 cursor-not-allowed select-none'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-slate-50 border border-slate-200/60 flex items-center justify-center text-slate-600">
                  <Languages size={16} />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-900">Mother Tongue</span>
                    {!isUserPaid && (
                      <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9px] font-bold flex items-center gap-0.5">
                        <Lock size={9} /> VIP
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-medium text-slate-500">
                    {isUserPaid ? getSummary(filters.motherTongue) : 'VIP members only'}
                  </div>
                </div>
              </div>
              {isUserPaid ? <ChevronDown size={18} className="text-slate-400" /> : <Lock size={15} className="text-amber-600" />}
            </div>
          </div>

          {/* 🌙 SECTION 2: COMMUNITY */}
          <div className="space-y-3 pt-1">
            <h2 className="text-sm font-bold text-slate-900 pl-1">Community</h2>

            {/* SECT CARD (FREE + VIP) */}
            <div 
              onClick={() => { setSheetSearch(""); setActiveSheet('sect'); }}
              className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-xs flex items-center justify-between cursor-pointer hover:border-[#E21E5B]/40 active:scale-[0.99] transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-slate-50 border border-slate-200/60 flex items-center justify-center text-slate-600">
                  <Moon size={16} />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">Sect</div>
                  <div className="text-[11px] font-medium text-slate-500">
                    {getSummary(filters.sect)}
                  </div>
                </div>
              </div>
              <ChevronDown size={18} className="text-slate-400" />
            </div>

            {/* CASTE CARD (VIP ONLY — Disabled for Free, No Popup) */}
            <div 
              aria-disabled={!isUserPaid}
              onClick={() => {
                if (!isUserPaid) return;
                setSheetSearch("");
                setActiveSheet('caste');
              }}
              className={`bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-xs flex items-center justify-between transition-all ${
                isUserPaid ? 'cursor-pointer hover:border-[#E21E5B]/40 active:scale-[0.99]' : 'opacity-65 cursor-not-allowed select-none'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-slate-50 border border-slate-200/60 flex items-center justify-center text-slate-600">
                  <Sparkles size={16} />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-900">Caste / Biradari</span>
                    {!isUserPaid && (
                      <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9px] font-bold flex items-center gap-0.5">
                        <Lock size={9} /> VIP
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-medium text-slate-500">
                    {isUserPaid ? getSummary(filters.caste) : 'VIP members only'}
                  </div>
                </div>
              </div>
              {isUserPaid ? <ChevronDown size={18} className="text-slate-400" /> : <Lock size={15} className="text-amber-600" />}
            </div>
          </div>

          {/* 📍 SECTION 3: LOCATION */}
          <div className="space-y-3 pt-1">
            <h2 className="text-sm font-bold text-slate-900 pl-1">Location</h2>

            {/* COUNTRY (FREE + VIP) */}
            <div 
              onClick={() => { setSheetSearch(""); setActiveSheet('countries'); }}
              className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-xs flex items-center justify-between cursor-pointer hover:border-[#E21E5B]/40 active:scale-[0.99] transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-slate-50 border border-slate-200/60 flex items-center justify-center text-slate-600">
                  <Globe size={16} />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">Country</div>
                  <div className="text-[11px] font-medium text-slate-500">
                    {getSummary(filters.countries)}
                  </div>
                </div>
              </div>
              <ChevronDown size={18} className="text-slate-400" />
            </div>

            {/* STATE (FREE + VIP — Requires Country first) */}
            <div 
              onClick={() => {
                if (filters.countries.length === 0) {
                  toast.info("Please select a country first.", { id: 'nq-toast' });
                  return;
                }
                setSheetSearch("");
                setActiveSheet('states');
              }}
              className={`bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-xs flex items-center justify-between cursor-pointer transition-all ${
                filters.countries.length === 0
                  ? 'opacity-80'
                  : 'hover:border-[#E21E5B]/40 active:scale-[0.99]'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-slate-50 border border-slate-200/60 flex items-center justify-center text-slate-600">
                  <MapPin size={16} />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">State</div>
                  <div className="text-[11px] font-medium text-slate-500">
                    {filters.countries.length === 0
                      ? "Select a country first"
                      : loadingStates
                        ? "Loading states..."
                        : getSummary(filters.states)}
                  </div>
                </div>
              </div>
              <ChevronDown size={18} className="text-slate-400" />
            </div>

            {/* CITY (VIP ONLY — Disabled for Free, Requires Country & State first) */}
            <div 
              aria-disabled={!isUserPaid}
              onClick={() => {
                if (!isUserPaid) return;
                if (filters.countries.length === 0) {
                  toast.info("Please select a country and state first.", { id: 'nq-toast' });
                  return;
                }
                if (filters.states.length === 0) {
                  toast.info("Please select a state first.", { id: 'nq-toast' });
                  return;
                }
                setSheetSearch("");
                setActiveSheet('cities');
              }}
              className={`bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-xs flex items-center justify-between transition-all ${
                !isUserPaid
                  ? 'opacity-65 cursor-not-allowed select-none'
                  : filters.states.length === 0
                    ? 'opacity-80 cursor-pointer'
                    : 'cursor-pointer hover:border-[#E21E5B]/40'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-slate-50 border border-slate-200/60 flex items-center justify-center text-slate-400">
                  <Building2 size={16} />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-900">City</span>
                    {!isUserPaid && (
                      <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9px] font-bold flex items-center gap-0.5">
                        <Lock size={9} /> VIP
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-medium text-slate-400">
                    {!isUserPaid
                      ? "VIP members only"
                      : filters.countries.length === 0
                        ? "Select a country and state first"
                        : filters.states.length === 0 
                          ? "Select a state first" 
                          : loadingCities
                            ? "Loading cities..."
                            : (filters.cities.length > 0 ? getSummary(filters.cities) : "Open to all cities")}
                  </div>
                </div>
              </div>
              {isUserPaid ? <ChevronDown size={18} className="text-slate-400" /> : <Lock size={15} className="text-amber-600" />}
            </div>
          </div>

          {/* 🎓 SECTION 4: EDUCATION & INCOME (VIP ONLY — Disabled for Free, No Popup) */}
          <div className="space-y-3 pt-1">
            <h2 className="text-sm font-bold text-slate-900 pl-1">Education &amp; Income</h2>

            {/* EDUCATION (VIP ONLY) */}
            <div 
              aria-disabled={!isUserPaid}
              onClick={() => {
                if (!isUserPaid) return;
                setSheetSearch("");
                setActiveSheet('education');
              }}
              className={`bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-xs flex items-center justify-between transition-all ${
                isUserPaid ? 'cursor-pointer hover:border-[#E21E5B]/40 active:scale-[0.99]' : 'opacity-65 cursor-not-allowed select-none'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-slate-50 border border-slate-200/60 flex items-center justify-center text-slate-600">
                  <GraduationCap size={16} />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-900">Education</span>
                    {!isUserPaid && (
                      <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9px] font-bold flex items-center gap-0.5">
                        <Lock size={9} /> VIP
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-medium text-slate-500">
                    {isUserPaid ? getSummary(filters.education) : 'VIP members only'}
                  </div>
                </div>
              </div>
              {isUserPaid ? <ChevronDown size={18} className="text-slate-400" /> : <Lock size={15} className="text-amber-600" />}
            </div>

            {/* ANNUAL INCOME DUAL SLIDER (VIP ONLY) */}
            <div
              aria-disabled={!isUserPaid}
              className={`bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-3 ${!isUserPaid ? 'opacity-65 cursor-not-allowed select-none' : ''}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Annual Income</span>
                {!isUserPaid && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9px] font-bold flex items-center gap-1">
                    <Lock size={9} /> VIP
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between text-xs sm:text-sm font-extrabold text-slate-900">
                <span>{isUserPaid ? incomeSteps[filters.incomeIndexMin] : 'Open to all'}</span>
                <span>{isUserPaid ? incomeSteps[filters.incomeIndexMax] : 'Locked'}</span>
              </div>
              <div className={!isUserPaid ? 'pointer-events-none opacity-45' : ''}>
                <DualRangeSlider
                  min={0}
                  max={Math.max(1, incomeOptions.length - 1)}
                  step={1}
                  minVal={filters.incomeIndexMin}
                  maxVal={filters.incomeIndexMax}
                  minGap={0}
                  showBubbles={isUserPaid}
                  formatValue={(v) => formatCompactIncomeBubble(incomeSteps[Math.round(v)])}
                  onChange={(min, max) => {
                    if (!isUserPaid) return;
                    setFilters(prev => ({ ...prev, incomeIndexMin: min, incomeIndexMax: max }));
                  }}
                />
              </div>
            </div>

            {/* EMPLOYED IN (VIP ONLY) */}
            <div 
              aria-disabled={!isUserPaid}
              onClick={() => {
                if (!isUserPaid) return;
                setSheetSearch("");
                setActiveSheet('employedIn');
              }}
              className={`bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-xs flex items-center justify-between transition-all ${
                isUserPaid ? 'cursor-pointer hover:border-[#E21E5B]/40 active:scale-[0.99]' : 'opacity-65 cursor-not-allowed select-none'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-slate-50 border border-slate-200/60 flex items-center justify-center text-slate-600">
                  <Briefcase size={16} />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-900">Employed In</span>
                    {!isUserPaid && (
                      <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9px] font-bold flex items-center gap-0.5">
                        <Lock size={9} /> VIP
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-medium text-slate-500">
                    {isUserPaid ? getSummary(filters.employedIn) : 'VIP members only'}
                  </div>
                </div>
              </div>
              {isUserPaid ? <ChevronDown size={18} className="text-slate-400" /> : <Lock size={15} className="text-amber-600" />}
            </div>
          </div>

          </div>

          {/* 🔍 SEARCH PROFILES BOTTOM CTA BUTTON (100% FIXED AT BOTTOM) */}
          <div className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 pt-3 pb-[max(env(safe-area-inset-bottom,0px),16px)] shadow-[0_-4px_25px_rgba(0,0,0,0.08)]">
            <div className="max-w-md mx-auto">
              <button
                onClick={handleExecuteSearch}
                className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#E21E5B] via-[#E91E63] to-[#C2185B] text-white font-bold text-sm shadow-md hover:shadow-lg active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Search size={18} className="stroke-[2.5]" />
                <span>Search Profiles</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 📸 VIEW 2: SEARCH RESULTS (Mobile Feed + Desktop Split Workspace)          */}
      {/* ========================================================================= */}
      {viewMode === 'results' && (
        <>
          {/* 🌟 100% MOBILE-ONLY FIXED RESULTS TOP BAR & QUICK-FILTERS */}
          <div className="lg:hidden fixed top-0 inset-x-0 z-40 bg-white pt-2.5 pb-2 px-4 border-b border-slate-100 shadow-[0_1px_3px_rgba(0,0,0,0.02)]">
            <div className="max-w-md mx-auto space-y-2">
              {/* Results Top Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <button 
                    onClick={() => setViewMode('form')} 
                    className="w-9 h-9 rounded-full bg-white border border-slate-200/80 flex items-center justify-center text-slate-700 hover:bg-slate-50 active:scale-95 transition-all shadow-xs shrink-0 cursor-pointer"
                  >
                    <ChevronLeft size={20} className="stroke-[2.5]" />
                  </button>
                  <h1 className="text-lg font-bold tracking-tight text-slate-900">
                    Search Results
                  </h1>
                </div>
                <span className="text-xs font-semibold text-slate-500">
                  {profiles.length} found
                </span>
              </div>

              {/* ⚡ HORIZONTAL QUICK-FILTER CHIPS BAR (VIP CHIPS LOCKED FOR FREE USERS) */}
              <div className="flex items-center gap-2 overflow-x-auto scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden py-0.5">
                {renderQuickFilterChips()}
              </div>
            </div>
          </div>

          <div className="max-w-md lg:max-w-[1280px] mx-auto px-4 lg:px-6 pt-20 lg:pt-[84px] pb-28 lg:pb-12">
            <div className="lg:grid lg:grid-cols-12 lg:gap-7 lg:items-start">
              {/* LEFT STICKY DESKTOP FILTER SIDEBAR */}
              <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 lg:sticky lg:top-[80px] bg-white border border-slate-200/80 rounded-2xl shadow-[0_4px_24px_rgba(15,23,42,0.04)] overflow-hidden">
                <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      <SlidersHorizontal size={15} className="text-[#E21E5B]" />
                      Search Filters
                    </h2>
                    <p className="text-[11px] text-slate-500">Refine matches dynamically</p>
                  </div>
                  {activeFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={() => handleClearAllFilters(true)}
                      className="text-xs font-bold text-[#E21E5B] hover:underline cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>

                <div className="p-4 space-y-4 max-h-[calc(100vh-220px)] overflow-y-auto">
                  {/* Age Range Slider */}
                  <div className="pb-3 border-b border-slate-100 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">Age Range</span>
                      <span className="text-xs font-bold text-[#E21E5B]">
                        {filters.ageMin} – {filters.ageMax} yrs
                      </span>
                    </div>
                    <DualRangeSlider
                      min={targetMinAge}
                      max={90}
                      minVal={filters.ageMin}
                      maxVal={filters.ageMax}
                      formatValue={(v) => `${v} yrs`}
                      onChange={(min, max) => setFilters((prev) => ({ ...prev, ageMin: min, ageMax: max }))}
                    />
                  </div>

                  {/* Filter Criteria Rows */}
                  <div className="divide-y divide-slate-100">
                    {desktopSidebarRows.map((row) => (
                      <button
                        key={row.key}
                        type="button"
                        onClick={() => {
                          if (row.vip && !isUserPaid) {
                            handleVipLockClick(row.label);
                            return;
                          }
                          if (row.key === 'height' || row.key === 'income') {
                            setShowFiltersModal(true);
                            setModalActiveTab(row.key === 'height' ? 'Height' : 'Annual Income');
                            return;
                          }
                          setSheetSearch('');
                          setActiveSheet(row.key);
                        }}
                        className="w-full py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-50/80 px-1.5 -mx-1.5 rounded-lg transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-slate-900">{row.label}</span>
                            {row.vip && !isUserPaid && (
                              <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9px] font-bold flex items-center gap-0.5">
                                <Lock size={9} /> VIP
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 truncate">
                            {row.vip && !isUserPaid ? 'VIP members only' : row.value}
                          </p>
                        </div>
                        {row.vip && !isUserPaid ? (
                          <Lock size={14} className="text-amber-600 shrink-0" />
                        ) : (
                          <ChevronDown size={15} className="text-slate-400 shrink-0" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 border-t border-slate-100 bg-slate-50/60">
                  <button
                    type="button"
                    onClick={handleExecuteSearch}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#E21E5B] to-[#C2185B] text-white font-bold text-xs shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Search size={14} />
                    <span>Apply Search Filters</span>
                  </button>
                </div>
              </aside>

              {/* RIGHT RESULTS AREA (Desktop Bar + Cards Grid) */}
              <div className="lg:col-span-8 xl:col-span-9 space-y-4">
                <div className="hidden lg:flex flex-wrap items-center justify-between gap-3 bg-white border border-rose-100/90 rounded-2xl px-5 py-3.5 shadow-[0_4px_20px_rgba(226,30,91,0.05)]">
                  <div>
                    <h1 className="text-lg font-extrabold tracking-tight text-slate-900">Find Your Match</h1>
                    <p className="text-xs font-medium text-slate-500">Showing <span className="text-[#DC1E58] font-bold">{profiles.length}</span> curated profiles</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {renderQuickFilterChips()}
                  </div>
                </div>

                {/* 🌟 PROFILES CARD FEED */}
                {loading ? (
                  <div className="space-y-4 lg:space-y-0 lg:grid lg:grid-cols-2 xl:grid-cols-3 lg:gap-5 pt-2 lg:pt-0">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                      <div key={i} className="aspect-[4/5] rounded-3xl shimmer-luxury shadow-sm border border-slate-100" />
                    ))}
                  </div>
                ) : profiles.length === 0 ? (
                  <div className="bg-white rounded-3xl p-8 border border-slate-200/80 text-center space-y-3 mt-4 lg:mt-0 shadow-xs">
                    <div className="w-14 h-14 rounded-full bg-rose-50 text-[#E21E5B] flex items-center justify-center mx-auto">
                      <Search size={24} />
                    </div>
                    <h3 className="text-base font-bold text-slate-900">No Matching Profiles</h3>
                    <p className="text-xs text-slate-500 max-w-xs mx-auto">
                      No profiles matched your exact search filters. Clear filters to view all open matches.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleClearAllFilters(true)}
                      className="mt-2 px-5 py-2.5 rounded-full bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
                    >
                      Clear All Filters
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4 lg:space-y-0 lg:grid lg:grid-cols-2 xl:grid-cols-3 lg:gap-5 pt-1 lg:pt-0">
              {profiles.map((user, idx) => {
                const uId = Number(user.userId || user.UserId);
                const name = user.fullName || user.FullName || 'Member';
                const age = user.age || user.Age || 24;
                const isPremium = checkIsPremium(user);
                const isVerified = checkIsVerified(user);
                const isBoosted = checkIsBoosted(user);
                const isOnline = resolvePresence(uId, Boolean(user.isOnline || user.IsOnline)).isOnline;
                const location = `${user.cityName || user.CityName || 'India'}${user.stateName || user.StateName ? `, ${user.stateName || user.StateName}` : ''}`;
                const community = `${user.sect || user.Sect || 'Muslim'}${user.caste || user.Caste ? ` / ${user.caste || user.Caste}` : ''}`;
                const profession = user.profession || user.Profession || user.education || user.Education || 'Professional';
                const photoUrl = getOptimizedImageUrl(user.photoUrl || user.PhotoUrl);
                const rawIntStatus = String(user.interestStatus || user.InterestStatus || 'None');
                const isConnected = rawIntStatus === 'Accepted' || rawIntStatus === 'ACCEPTED';
                const isPendingReceived = !isConnected && (rawIntStatus === 'ReceivedPending' || Boolean(user.isInterestReceived || user.IsInterestReceived));
                const hasSentInterest = !isConnected && !isPendingReceived && Boolean(
                  user.hasSentInterest || user.isInterestSent || user.IsInterestSent ||
                  rawIntStatus === 'SentPending' || rawIntStatus === 'Sent' || rawIntStatus === 'SENT'
                );
                const isShortlisted = Boolean(user.isShortlisted || user.IsShortlisted);
                const rawPrivacy = String(user.photoPrivacy || user.PhotoPrivacy || 'All Members').toLowerCase().replace(/\s+/g, '');
                const rawPhotoReqStatus = String(user.photoRequestStatus || user.PhotoRequestStatus || user.galleryRequestStatus || user.GalleryRequestStatus || '').trim().toUpperCase();
                const isPhotoApproved = unlockedPhotoIds.has(uId) || rawPhotoReqStatus === 'ACCEPTED' || rawPhotoReqStatus === 'SENTACCEPTED' || rawPhotoReqStatus === 'APPROVED' || Boolean(user.isPhotoReqAccepted ?? user.IsPhotoReqAccepted);
                const viewerIsPaid = isUserPaid || getClientSubscriptionStatus().isPaid;
                const isPhotoHidden = !isPhotoApproved && (
                  Boolean(user.isPhotoHidden ?? user.IsPhotoHidden) ||
                  rawPrivacy.includes('approve') ||
                  rawPrivacy.includes('request') ||
                  rawPrivacy.includes('private') ||
                  rawPrivacy.includes('protect') ||
                  rawPrivacy.includes('hidden') ||
                  ((rawPrivacy.includes('premium') || rawPrivacy.includes('vip')) && !viewerIsPaid)
                );

                return (
                  <div
                    key={uId || idx}
                    className={`relative aspect-[4/5] rounded-3xl overflow-hidden bg-slate-900 group ${isBoosted ? 'border-2 border-amber-400 shadow-[0_12px_34px_rgba(245,158,11,0.34)]' : 'border border-slate-200/70 shadow-[0_10px_30px_rgba(0,0,0,0.15)]'}`}
                  >
                    <img
                      src={photoUrl}
                      alt={name}
                      onClick={() => openProfileDetail(user)}
                      className={`w-full h-full object-cover object-top cursor-pointer transition-transform duration-500 ${isPhotoHidden ? (String(photoUrl).includes('/api/Photo/blurred') ? 'blur-[1.5px] scale-[1.03]' : 'blur-[10px] scale-105') : 'group-hover:scale-[1.03]'}`}
                      onError={(e) => { (e.target as HTMLImageElement).src = DEFAULT_FEMALE_AVATAR; }}
                    />

                    <div
                      className="absolute inset-x-0 bottom-0 pointer-events-none"
                      style={{
                        height: '62%',
                        background: 'linear-gradient(rgba(0,0,0,0) 0%, rgba(0,0,0,0.42) 30%, rgba(0,0,0,0.88) 74%, #000000 100%)',
                      }}
                    />

                    <div className="absolute top-3.5 left-3.5 right-3.5 flex items-start justify-between z-10 pointer-events-none">
                      <div className="flex items-center gap-1.5">
                        {isBoosted && (
                          <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 text-slate-950 text-[10px] font-black tracking-wide flex items-center gap-1 shadow-md">
                            <Sparkles size={10} className="fill-slate-950" /> BOOSTED
                          </span>
                        )}
                        {isOnline && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/50 backdrop-blur-md border border-white/15 text-white text-[10px] font-bold shadow-sm">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> Online
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col items-end gap-1.5">
                        {isPendingReceived && (
                          <span className="px-2.5 py-1 rounded-full bg-black/60 text-white text-[10px] font-bold flex items-center gap-1.5 shadow-md backdrop-blur-md border border-white/20">
                            <Heart size={10} className="fill-[#FF4D79] text-[#FF4D79]" /> Sent interest too
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="absolute bottom-0 inset-x-0 px-4 pb-5 pt-4 space-y-4 z-10">
                      <div
                        onClick={() => openProfileDetail(user)}
                        className="text-white text-center cursor-pointer space-y-1"
                      >
                        <div className="flex items-center justify-center gap-1.5 text-lg sm:text-xl font-black tracking-tight drop-shadow-xs">
                          <span>{name}, {age}</span>
                          <ProfileStatusIcons profile={user} isVerified={isVerified} isPremium={isPremium} isBoosted={isBoosted} size={19} />
                        </div>
                        <div className="text-xs text-white/90 font-medium drop-shadow-xs">
                          {location} &bull; {community}
                        </div>
                        <div className="text-[11px] text-white/80 font-medium drop-shadow-xs">
                          {profession}
                        </div>
                      </div>

                      <div className="flex items-center justify-center gap-8 sm:gap-10 pt-0.5">
                        {isPendingReceived ? (
                          <>
                            <div className="flex flex-col items-center gap-1.5 min-w-[64px]">
                              <motion.button
                                type="button"
                                whileHover={{ scale: 1.08 }}
                                whileTap={{ scale: 0.88 }}
                                onClick={() => handleAction(uId, 'INTEREST', 'DECLINED')}
                                className="w-[60px] h-[60px] rounded-full bg-slate-800/85 hover:bg-slate-900 text-white border border-white/25 flex items-center justify-center shadow-lg cursor-pointer backdrop-blur-md transition-all"
                              >
                                <X size={25} className="stroke-[2.5]" />
                              </motion.button>
                              <span className="text-[11px] font-semibold text-white/95">Decline</span>
                            </div>
                            <div className="flex flex-col items-center gap-1.5 min-w-[64px]">
                              <motion.button
                                type="button"
                                whileHover={{ scale: 1.08 }}
                                whileTap={{ scale: 0.88 }}
                                onClick={() => handleAction(uId, 'INTEREST', 'ACCEPTED')}
                                className="w-[60px] h-[60px] rounded-full bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-300/35 flex items-center justify-center shadow-[0_8px_24px_rgba(16,185,129,0.45)] cursor-pointer transition-all"
                              >
                                <Check size={27} className="stroke-[3]" />
                              </motion.button>
                              <span className="text-[11px] font-bold text-white">Accept</span>
                            </div>
                          </>
                        ) : (
                          <>
                            {/* 1. Save / Saved (Option B — Royal Velvet) */}
                            <div className="flex flex-col items-center gap-1.5 min-w-[64px]">
                              <motion.button
                                type="button"
                                whileHover={{ scale: 1.08 }}
                                whileTap={{ scale: 0.86 }}
                                onClick={() => handleAction(uId, 'SHORTLIST')}
                                className={`w-[58px] h-[58px] rounded-full flex items-center justify-center transition-all cursor-pointer backdrop-blur-md border-[1.5px] ${
                                  isShortlisted
                                    ? 'bg-gradient-to-br from-amber-400 to-amber-500 text-slate-950 border-amber-200 shadow-[0_0_22px_rgba(251,191,36,0.58)]'
                                    : 'bg-white/15 hover:bg-white/25 text-white border-white/30 shadow-lg'
                                }`}
                                aria-label={isShortlisted ? 'Saved' : 'Save'}
                              >
                                <Bookmark size={22} className={isShortlisted ? 'fill-slate-950 stroke-[2]' : 'fill-none stroke-[2]'} />
                              </motion.button>
                              <span className={`text-[11px] tracking-wide ${isShortlisted ? 'font-extrabold text-amber-300' : 'font-semibold text-white/95'}`}>
                                {isShortlisted ? 'Saved ★' : 'Save'}
                              </span>
                            </div>

                            {/* 2. Say Salam (Option B — Royal Indigo) */}
                            <div className="flex flex-col items-center gap-1.5 min-w-[64px]">
                              <motion.button
                                type="button"
                                whileHover={{ scale: 1.08 }}
                                whileTap={{ scale: 0.86 }}
                                onClick={() => handleStartChat(user)}
                                className="w-[58px] h-[58px] rounded-full bg-gradient-to-br from-[#6366F1] to-[#4338CA] hover:brightness-110 border-[1.5px] border-indigo-300/45 text-white flex items-center justify-center shadow-[0_10px_24px_rgba(99,102,241,0.48)] cursor-pointer transition-all"
                                aria-label="Say Salam"
                              >
                                <MessageCircle size={23} className="fill-white stroke-none" />
                              </motion.button>
                              <span className="text-[11px] font-semibold text-white/95 tracking-wide">Say Salam</span>
                            </div>

                            {/* 3. Proposal / Cancel (Hidden when Connected — only Save & Say Salam shown!) */}
                            {!isConnected && (
                              hasSentInterest ? (
                                <div className="flex flex-col items-center gap-1.5 min-w-[64px]">
                                  <motion.button
                                    type="button"
                                    whileHover={{ scale: 1.08 }}
                                    whileTap={{ scale: 0.86 }}
                                    onClick={() => handleAction(uId, 'UNDO_INTEREST', 'WITHDRAWN')}
                                    className="w-[58px] h-[58px] rounded-full bg-slate-950/75 hover:bg-slate-900 text-rose-300 border-[1.5px] border-rose-300/70 flex items-center justify-center shadow-[0_0_18px_rgba(253,164,175,0.28)] backdrop-blur-md cursor-pointer transition-all"
                                    aria-label="Cancel Proposal"
                                  >
                                    <RotateCcw size={21} className="stroke-[2.2]" />
                                  </motion.button>
                                  <span className="text-[11px] font-bold text-rose-200 tracking-wide">Cancel</span>
                                </div>
                              ) : (
                                <div className="flex flex-col items-center gap-1.5 min-w-[64px]">
                                  <motion.button
                                    type="button"
                                    whileHover={{ scale: 1.08 }}
                                    whileTap={{ scale: 0.86 }}
                                    onClick={() => handleAction(uId, 'INTEREST', 'PENDING')}
                                    className="w-[58px] h-[58px] rounded-full bg-gradient-to-br from-[#F43F5E] to-[#BE123C] hover:brightness-110 text-white border-[1.5px] border-rose-300/55 flex items-center justify-center shadow-[0_10px_26px_rgba(244,63,94,0.54)] cursor-pointer transition-all"
                                    aria-label="Proposal"
                                  >
                                    <Heart size={24} className="fill-white text-white stroke-[0]" />
                                  </motion.button>
                                  <span className="text-[11px] font-extrabold text-white tracking-wide">Proposal</span>
                                </div>
                              )
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* 🔄 INFINITE SCROLL LOADER (20 PER BATCH) */}
          {fetchingMore && (
            <div className="py-6 flex items-center justify-center gap-2 text-xs font-semibold text-slate-500 animate-in fade-in">
              <Loader2 size={20} className="animate-spin text-[#E21E5B]" />
              <span>Loading more matches...</span>
            </div>
          )}
              </div>
            </div>
          </div>
      </>
      )}

      {/* ========================================================================= */}
      {/* 📋 POPUP 1: SINGLE-FIELD BOTTOM SHEET IN FORM MODE (SCREENSHOT 2)          */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {activeSheet && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 100 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl max-h-[85vh] flex flex-col space-y-4"
            >
              {/* Header */}
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900 capitalize">
                    {activeSheet.replace(/([A-Z])/g, ' $1')}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Select one or more options
                  </p>
                </div>
                <button
                  onClick={() => setActiveSheet(null)}
                  className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 hover:bg-slate-200"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Search input for Country, Caste, City, State */}
              {['countries', 'caste', 'cities', 'states'].includes(activeSheet) && (
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search..."
                    value={sheetSearch}
                    onChange={(e) => setSheetSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#E21E5B]"
                  />
                </div>
              )}

              {/* Options List */}
              <div className="flex-1 overflow-y-auto space-y-2 pr-1 max-h-[50vh]">
                {/* 1. Open to All Option */}
                <div 
                  onClick={() => setAllOrNone(activeSheet as keyof typeof filters)}
                  className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  <div className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors ${
                    (filters[activeSheet as keyof typeof filters] as string[])?.length === 0
                      ? 'bg-[#E21E5B] border-[#E21E5B] text-white'
                      : 'border-slate-300 bg-white'
                  }`}>
                    {(filters[activeSheet as keyof typeof filters] as string[])?.length === 0 && <Check size={13} className="stroke-[3]" />}
                  </div>
                  <span className="text-xs font-bold text-slate-900">Open to all</span>
                </div>

                {/* 2. Specific Options */}
                {(() => {
                  let options: string[] = [];
                  if (activeSheet === 'maritalStatus') options = masterOptions.MARITAL_STATUS;
                  else if (activeSheet === 'motherTongue') options = masterOptions.MOTHER_TONGUES;
                  else if (activeSheet === 'sect') options = masterOptions.SECTS;
                  else if (activeSheet === 'caste') options = masterOptions.CASTES;
                  else if (activeSheet === 'countries') options = countriesMaster.map(c => c.name);
                  else if (activeSheet === 'states') options = availableStates.map(s => s.value);
                  else if (activeSheet === 'cities') options = availableCities;
                  else if (activeSheet === 'education') options = masterOptions.EDUCATIONS;
                  else if (activeSheet === 'employedIn') options = masterOptions.EMPLOYED_IN;

                  const filtered = sheetSearch.trim().length > 0
                    ? options.filter(o => o.toLowerCase().includes(sheetSearch.toLowerCase()))
                    : options;

                  const selectedList = (filters[activeSheet as keyof typeof filters] as string[]) || [];

                  return filtered.map((opt) => {
                    const isChecked = selectedList.includes(opt);
                    return (
                      <div
                        key={opt}
                        onClick={() => toggleSheetOption(activeSheet as keyof typeof filters, opt)}
                        className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors"
                      >
                        <div className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors ${
                          isChecked 
                            ? 'bg-[#E21E5B] border-[#E21E5B] text-white' 
                            : 'border-slate-300 bg-white'
                        }`}>
                          {isChecked && <Check size={13} className="stroke-[3]" />}
                        </div>
                        <span className="text-xs font-semibold text-slate-800">{opt}</span>
                      </div>
                    );
                  });
                })()}
              </div>

              {/* Done Button */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setActiveSheet(null)}
                  className="w-full py-3 rounded-xl bg-[#E21E5B] text-white text-xs font-bold shadow-md hover:bg-[#d91b5c] active:scale-[0.98] transition-all"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* 🧭 POPUP 2: 2-COLUMN FILTERS DRAWER / MODAL (SCREENSHOTS 6 TO 9)            */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {showFiltersModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="w-full max-w-lg h-full sm:h-[88vh] bg-white sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Modal Top Header */}
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <button
                  onClick={() => setShowFiltersModal(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 hover:bg-slate-200 cursor-pointer"
                >
                  <X size={16} />
                </button>
                <h3 className="text-base font-extrabold text-slate-900">Filters</h3>
                <button
                  type="button"
                  onClick={() => handleClearAllFilters(false)}
                  className="text-xs font-bold text-[#E21E5B] hover:underline cursor-pointer"
                >
                  Clear All
                </button>
              </div>

              {/* 2-Column Body */}
              <div className="flex-1 flex overflow-hidden">
                {/* LEFT COLUMN: CATEGORIES TAB LIST (EXACT FREE vs VIP PARITY WITH OUTER FORM!) */}
                <div className="w-[38%] border-r border-slate-200/80 bg-slate-50 overflow-y-auto py-2">
                  {[
                    "Age", "Marital Status", "Sect", "Country", "State",
                    "City", "Caste", "Height", "Mother Tongue",
                    "Education", "Employed In", "Annual Income",
                    "Verified Profiles", "Profiles With Photos",
                    "Online Profiles", "Premium Profiles"
                  ].map((tab) => {
                    const isActive = modalActiveTab === tab;
                    const isLockedForFree = !isUserPaid && VIP_LOCKED_MODAL_TABS.has(tab);
                    return (
                      <div
                        key={tab}
                        aria-disabled={isLockedForFree}
                        onClick={() => {
                          if (isLockedForFree) return;
                          setModalCasteSearch("");
                          setModalActiveTab(tab);
                        }}
                        className={`px-3 py-3 text-xs font-semibold transition-colors relative flex items-center justify-between gap-1 ${
                          isLockedForFree
                            ? 'text-slate-400 opacity-55 cursor-not-allowed select-none'
                            : isActive
                              ? 'bg-white font-extrabold text-[#e21e5b] shadow-xs cursor-pointer'
                              : 'text-slate-700 hover:bg-slate-100/60 cursor-pointer'
                        }`}
                      >
                        {isActive && !isLockedForFree && (
                          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-[#e21e5b] rounded-r-md" />
                        )}
                        <span className="truncate">{tab}</span>
                        {isLockedForFree && <Lock size={11} className="text-amber-600 shrink-0" />}
                      </div>
                    );
                  })}
                </div>

                {/* RIGHT COLUMN: CONTROLS FOR SELECTED TAB */}
                <div className="w-[62%] p-4 overflow-y-auto flex flex-col">
                  {/* 🔒 Guard: Locked VIP tabs stay disabled for Free users (no popup) */}
                  {!isUserPaid && VIP_LOCKED_MODAL_TABS.has(modalActiveTab) ? (
                    <div className="my-auto text-center space-y-2 py-6 px-2 text-slate-400">
                      <Lock size={22} className="mx-auto text-amber-600" />
                      <p className="text-xs font-bold text-slate-600">{modalActiveTab} — VIP Members Only</p>
                    </div>
                  ) : (
                    <>
                      {/* TAB 1: AGE */}
                      {modalActiveTab === "Age" && (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-500">Filter by Age</span>
                            <span className="text-[10px] font-medium text-slate-400">
                              {currentUserGender === 'Female' ? 'Min 21 yrs' : 'Min 18 yrs'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-xs font-extrabold text-slate-900">
                            <span>Min {Math.max(filters.ageMin, targetMinAge)} yrs</span>
                            <span>Max {filters.ageMax} yrs</span>
                          </div>
                          <div className="pt-2">
                            <DualRangeSlider
                              min={targetMinAge}
                              max={90}
                              step={1}
                              minVal={Math.max(filters.ageMin, targetMinAge)}
                              maxVal={filters.ageMax}
                              minGap={1}
                              formatValue={(v) => `${v} yrs`}
                              onChange={(min, max) => setFilters(p => ({ ...p, ageMin: min, ageMax: max }))}
                            />
                          </div>
                        </div>
                      )}

                      {/* TAB 2: HEIGHT (VIP) */}
                      {modalActiveTab === "Height" && (
                        <div className="space-y-4">
                          <div className="text-xs font-semibold text-slate-500">Filter by Height</div>
                          <div className="flex items-center justify-between text-xs font-extrabold text-slate-900">
                            <span>Min {formatHeightFeet(filters.heightMin)}</span>
                            <span>Max {formatHeightFeet(filters.heightMax)}</span>
                          </div>
                          <div className="pt-2">
                            <DualRangeSlider
                              min={4.0}
                              max={7.0}
                              step={0.0833}
                              minVal={filters.heightMin}
                              maxVal={filters.heightMax}
                              minGap={0.0833}
                              formatValue={(v) => formatHeightFeet(v)}
                              onChange={(min, max) => setFilters(p => ({ ...p, heightMin: min, heightMax: max }))}
                            />
                          </div>
                        </div>
                      )}

                      {/* TAB: ANNUAL INCOME (VIP) */}
                      {modalActiveTab === "Annual Income" && (
                        <div className="space-y-4">
                          <div className="text-xs font-semibold text-slate-500">Filter by Annual Income</div>
                          <div className="flex items-center justify-between text-[11px] font-extrabold text-slate-900 gap-2">
                            <span>{incomeSteps[filters.incomeIndexMin]}</span>
                            <span className="text-right">{incomeSteps[filters.incomeIndexMax]}</span>
                          </div>
                          <div className="pt-2">
                            <DualRangeSlider
                              min={0}
                              max={Math.max(1, incomeOptions.length - 1)}
                              step={1}
                              minVal={filters.incomeIndexMin}
                              maxVal={filters.incomeIndexMax}
                              minGap={0}
                              formatValue={(v) => formatCompactIncomeBubble(incomeSteps[Math.round(v)])}
                              onChange={(min, max) => setFilters(p => ({ ...p, incomeIndexMin: min, incomeIndexMax: max }))}
                            />
                          </div>
                        </div>
                      )}

                      {/* TAB: MARITAL STATUS */}
                      {modalActiveTab === "Marital Status" && (
                        <div className="space-y-2">
                          <div 
                            onClick={() => setAllOrNone('maritalStatus')}
                            className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer"
                          >
                            <div className={`w-4 h-4 rounded-xs border flex items-center justify-center ${
                              filters.maritalStatus.length === 0 ? 'bg-[#E21E5B] border-[#E21E5B] text-white' : 'border-slate-300'
                            }`}>
                              {filters.maritalStatus.length === 0 && <Check size={11} className="stroke-[3]" />}
                            </div>
                            <span className="text-xs font-bold text-slate-900">Open to all</span>
                          </div>
                          {masterOptions.MARITAL_STATUS.map((opt) => {
                            const isChecked = filters.maritalStatus.includes(opt);
                            return (
                              <div 
                                key={opt}
                                onClick={() => toggleSheetOption('maritalStatus', opt)}
                                className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer"
                              >
                                <div className={`w-4 h-4 rounded-xs border flex items-center justify-center ${
                                  isChecked ? 'bg-[#E21E5B] border-[#E21E5B] text-white' : 'border-slate-300'
                                }`}>
                                  {isChecked && <Check size={11} className="stroke-[3]" />}
                                </div>
                                <span className="text-xs font-medium text-slate-800">{opt}</span>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* TAB: CASTE (VIP) */}
                      {modalActiveTab === "Caste" && (
                        <div className="space-y-2">
                          <input
                            type="text"
                            placeholder="Search caste..."
                            value={modalCasteSearch}
                            onChange={(e) => setModalCasteSearch(e.target.value)}
                            className="w-full px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:border-[#E21E5B]"
                          />
                          <div 
                            onClick={() => setAllOrNone('caste')}
                            className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer"
                          >
                            <div className={`w-4 h-4 rounded-xs border flex items-center justify-center ${
                              filters.caste.length === 0 ? 'bg-[#E21E5B] border-[#E21E5B] text-white' : 'border-slate-300'
                            }`}>
                              {filters.caste.length === 0 && <Check size={11} className="stroke-[3]" />}
                            </div>
                            <span className="text-xs font-bold text-slate-900">Open to all</span>
                          </div>
                          {masterOptions.CASTES
                            .filter(c => c.toLowerCase().includes(modalCasteSearch.toLowerCase()))
                            .map((c) => {
                              const isChecked = filters.caste.includes(c);
                              return (
                                <div 
                                  key={c}
                                  onClick={() => toggleSheetOption('caste', c)}
                                  className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer"
                                >
                                  <div className={`w-4 h-4 rounded-xs border flex items-center justify-center ${
                                    isChecked ? 'bg-[#E21E5B] border-[#E21E5B] text-white' : 'border-slate-300'
                                  }`}>
                                    {isChecked && <Check size={11} className="stroke-[3]" />}
                                  </div>
                                  <span className="text-xs font-medium text-slate-800">{c}</span>
                                </div>
                              );
                            })}
                        </div>
                      )}

                      {/* TAB: PROFILES WITH PHOTOS (VIP) */}
                      {modalActiveTab === "Profiles With Photos" && (
                        <div className="space-y-2">
                          <div 
                            onClick={() => setFilters(p => ({ ...p, withPhotoOnly: true }))}
                            className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer"
                          >
                            <div className={`w-4 h-4 rounded-xs border flex items-center justify-center ${
                              filters.withPhotoOnly ? 'bg-[#E21E5B] border-[#E21E5B] text-white' : 'border-slate-300'
                            }`}>
                              {filters.withPhotoOnly && <Check size={11} className="stroke-[3]" />}
                            </div>
                            <span className="text-xs font-medium text-slate-800">Profiles with photos only</span>
                          </div>
                          <div 
                            onClick={() => setFilters(p => ({ ...p, withPhotoOnly: false }))}
                            className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer"
                          >
                            <div className={`w-4 h-4 rounded-xs border flex items-center justify-center ${
                              !filters.withPhotoOnly ? 'bg-[#E21E5B] border-[#E21E5B] text-white' : 'border-slate-300'
                            }`}>
                              {!filters.withPhotoOnly && <Check size={11} className="stroke-[3]" />}
                            </div>
                            <span className="text-xs font-medium text-slate-800">All profiles</span>
                          </div>
                        </div>
                      )}

                      {/* TAB: VERIFIED PROFILES (VIP) */}
                      {modalActiveTab === "Verified Profiles" && (
                        <div className="space-y-2">
                          <div 
                            onClick={() => setFilters(p => ({ ...p, verifiedOnly: true }))}
                            className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer"
                          >
                            <div className={`w-4 h-4 rounded-xs border flex items-center justify-center ${
                              filters.verifiedOnly ? 'bg-[#E21E5B] border-[#E21E5B] text-white' : 'border-slate-300'
                            }`}>
                              {filters.verifiedOnly && <Check size={11} className="stroke-[3]" />}
                            </div>
                            <span className="text-xs font-medium text-slate-800">Verified profiles only</span>
                          </div>
                          <div 
                            onClick={() => setFilters(p => ({ ...p, verifiedOnly: false }))}
                            className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer"
                          >
                            <div className={`w-4 h-4 rounded-xs border flex items-center justify-center ${
                              !filters.verifiedOnly ? 'bg-[#E21E5B] border-[#E21E5B] text-white' : 'border-slate-300'
                            }`}>
                              {!filters.verifiedOnly && <Check size={11} className="stroke-[3]" />}
                            </div>
                            <span className="text-xs font-medium text-slate-800">All profiles</span>
                          </div>
                        </div>
                      )}

                      {/* TAB: ONLINE PROFILES (VIP) */}
                      {modalActiveTab === "Online Profiles" && (
                        <div className="space-y-2">
                          <div 
                            onClick={() => setFilters(p => ({ ...p, onlineOnly: true }))}
                            className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer"
                          >
                            <div className={`w-4 h-4 rounded-xs border flex items-center justify-center ${
                              filters.onlineOnly ? 'bg-[#E21E5B] border-[#E21E5B] text-white' : 'border-slate-300'
                            }`}>
                              {filters.onlineOnly && <Check size={11} className="stroke-[3]" />}
                            </div>
                            <span className="text-xs font-medium text-slate-800">Online members only</span>
                          </div>
                          <div 
                            onClick={() => setFilters(p => ({ ...p, onlineOnly: false }))}
                            className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer"
                          >
                            <div className={`w-4 h-4 rounded-xs border flex items-center justify-center ${
                              !filters.onlineOnly ? 'bg-[#E21E5B] border-[#E21E5B] text-white' : 'border-slate-300'
                            }`}>
                              {!filters.onlineOnly && <Check size={11} className="stroke-[3]" />}
                            </div>
                            <span className="text-xs font-medium text-slate-800">All profiles</span>
                          </div>
                        </div>
                      )}

                      {/* TAB: PREMIUM / VIP PROFILES (VIP ONLY) */}
                      {modalActiveTab === "Premium Profiles" && (
                        <div className="space-y-2">
                          <div 
                            onClick={() => setFilters(p => ({ ...p, premiumOnly: true }))}
                            className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer"
                          >
                            <div className={`w-4 h-4 rounded-xs border flex items-center justify-center ${
                              filters.premiumOnly ? 'bg-[#E21E5B] border-[#E21E5B] text-white' : 'border-slate-300'
                            }`}>
                              {filters.premiumOnly && <Check size={11} className="stroke-[3]" />}
                            </div>
                            <span className="text-xs font-medium text-slate-800">VIP / Premium members only</span>
                          </div>
                          <div 
                            onClick={() => setFilters(p => ({ ...p, premiumOnly: false }))}
                            className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer"
                          >
                            <div className={`w-4 h-4 rounded-xs border flex items-center justify-center ${
                              !filters.premiumOnly ? 'bg-[#E21E5B] border-[#E21E5B] text-white' : 'border-slate-300'
                            }`}>
                              {!filters.premiumOnly && <Check size={11} className="stroke-[3]" />}
                            </div>
                            <span className="text-xs font-medium text-slate-800">All profiles</span>
                          </div>
                        </div>
                      )}

                      {/* LIST TABS (Sect, Country, State, City, Education, Employed In, Mother Tongue) */}
                      {["Sect", "Country", "State", "City", "Education", "Employed In", "Mother Tongue"].includes(modalActiveTab) && (
                        <div className="space-y-2">
                          {(() => {
                            let opts: string[] = [];
                            let filterKey: keyof typeof filters = 'sect';

                            if (modalActiveTab === "Sect") { opts = masterOptions.SECTS; filterKey = 'sect'; }
                            else if (modalActiveTab === "Country") { opts = countriesMaster.map(c => c.name); filterKey = 'countries'; }
                            else if (modalActiveTab === "State") { opts = availableStates.map(s => s.value); filterKey = 'states'; }
                            else if (modalActiveTab === "City") { opts = availableCities; filterKey = 'cities'; }
                            else if (modalActiveTab === "Education") { opts = masterOptions.EDUCATIONS; filterKey = 'education'; }
                            else if (modalActiveTab === "Employed In") { opts = masterOptions.EMPLOYED_IN; filterKey = 'employedIn'; }
                            else if (modalActiveTab === "Mother Tongue") { opts = masterOptions.MOTHER_TONGUES; filterKey = 'motherTongue'; }

                            if (modalActiveTab === "State" && filters.countries.length === 0) {
                              return (
                                <p className="text-xs text-slate-500 py-4 text-center">
                                  Please select a country first to choose states.
                                </p>
                              );
                            }

                            if (modalActiveTab === "City" && filters.countries.length === 0) {
                              return (
                                <p className="text-xs text-slate-500 py-4 text-center">
                                  Please select a country and state first to choose cities.
                                </p>
                              );
                            }

                            if (modalActiveTab === "City" && filters.states.length === 0) {
                              return (
                                <p className="text-xs text-slate-500 py-4 text-center">
                                  Please select a state first to choose cities.
                                </p>
                              );
                            }

                            const selectedArr = (filters[filterKey] as string[]) || [];
                            const showSearch = ["Country", "State", "City", "Education"].includes(modalActiveTab);
                            const filteredOpts = showSearch && modalCasteSearch.trim()
                              ? opts.filter((o) => o.toLowerCase().includes(modalCasteSearch.toLowerCase()))
                              : opts;

                            return (
                              <>
                                {showSearch && (
                                  <input
                                    type="text"
                                    placeholder={`Search ${modalActiveTab.toLowerCase()}...`}
                                    value={modalCasteSearch}
                                    onChange={(e) => setModalCasteSearch(e.target.value)}
                                    className="w-full px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:border-[#E21E5B]"
                                  />
                                )}
                                <div 
                                  onClick={() => setAllOrNone(filterKey)}
                                  className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer"
                                >
                                  <div className={`w-4 h-4 rounded-xs border flex items-center justify-center ${
                                    selectedArr.length === 0 ? 'bg-[#E21E5B] border-[#E21E5B] text-white' : 'border-slate-300'
                                  }`}>
                                    {selectedArr.length === 0 && <Check size={11} className="stroke-[3]" />}
                                  </div>
                                  <span className="text-xs font-bold text-slate-900">Open to all</span>
                                </div>
                                {filteredOpts.map((opt) => {
                                  const isChecked = selectedArr.includes(opt);
                                  return (
                                    <div 
                                      key={opt}
                                      onClick={() => toggleSheetOption(filterKey, opt)}
                                      className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer"
                                    >
                                      <div className={`w-4 h-4 rounded-xs border flex items-center justify-center ${
                                        isChecked ? 'bg-[#E21E5B] border-[#E21E5B] text-white' : 'border-slate-300'
                                      }`}>
                                        {isChecked && <Check size={11} className="stroke-[3]" />}
                                      </div>
                                      <span className="text-xs font-medium text-slate-800">{opt}</span>
                                    </div>
                                  );
                                })}
                              </>
                            );
                          })()}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Bottom Sticky Action: Show Profiles */}
              <div className="p-4 border-t border-slate-100 bg-white">
                <button
                  type="button"
                  onClick={() => {
                    setShowFiltersModal(false);
                    setPage(1);
                    if (typeof window !== "undefined") {
                      localStorage.setItem(STORAGE_KEY, JSON.stringify(filters));
                    }
                    loadMatches(1, false, filters);
                  }}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#E21E5B] to-[#C2185B] text-white font-bold text-sm shadow-md active:scale-[0.98] transition-all cursor-pointer"
                >
                  Show Profiles
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Subscription Upgrade Modal */}
      {showUpgradeModal && (
        <SubscriptionModal
          isOpen={showUpgradeModal}
          onClose={() => setShowUpgradeModal(false)}
          title={`Unlock ${upgradeFeatureName}`}
          subtitle={`Upgrade to Nikah Qubool VIP to search by specific cities, income brackets, education levels, and more.`}
        />
      )}
    </div>
  );
}
