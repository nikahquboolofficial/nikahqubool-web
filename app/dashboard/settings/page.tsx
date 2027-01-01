"use client";

import { confirmLogout } from '@/components/ConfirmActionSheet';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import {
  Bell, ChevronLeft, Check, Save, PauseCircle, Trash2, Power, Loader2,
  ChevronRight, LogOut, AlertTriangle, Eye, UserX, Shield, ShieldCheck,
  SlidersHorizontal, CheckCircle2, Info, X, Search, Phone, Video, Camera,
  CreditCard, Copy, Filter, EyeOff, Lock, Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import {
  fetchMasterDataApi,
  fetchMasterBundleApi,
  getCachedOwnProfile,
  fetchStatesByCountryApi,
  fetchStatesByCountriesApi,
  fetchCitiesByStatesApi,
  fetchCitiesApi,
  savePartnerPreferencesApi,
  fetchProfileDetailsApi,
  deactivateAccountApi,
  deleteAccountApi,
  fetchBlockedUsersApi,
  unblockUserApiCall,
  updatePhotoPrivacyApiCall,
  fetchPrivacySettingsApi,
  savePrivacySettingsApi,
  sendOtpApi,
  changeMobileApi,
  MasterOption,
} from '@/lib/api';
import { getAuthToken, clearAuthCookies } from '@/lib/auth';
import { fetchCallPrivacyApi, updateCallPrivacyApi, type CallPrivacyMode } from '@/lib/callApi';
import { getOptimizedImageUrl, DEFAULT_FEMALE_AVATAR } from '@/lib/imageUtils';
import { formatISTDate } from '@/lib/dateUtils';
import DesktopAccountShell from '@/components/layout/dashboard/DesktopAccountShell';

const PREF_INCOME_OPTIONS: MasterOption[] = [
  { id: 'Any Income', value: 'Any Income' },
  { id: '1', value: 'No Income' },
  { id: '2', value: 'Rs. 0 - 1 Lakh' },
  { id: '3', value: 'Rs. 1 - 2 Lakh' },
  { id: '4', value: 'Rs. 2 - 3 Lakh' },
  { id: '5', value: 'Rs. 3 - 4 Lakh' },
  { id: '6', value: 'Rs. 4 - 5 Lakh' },
  { id: '7', value: 'Rs. 5 - 7 Lakh' },
  { id: '8', value: 'Rs. 7 - 10 Lakh' },
  { id: '9', value: 'Rs. 10 - 12 Lakh' },
  { id: '10', value: 'Rs. 12 - 15 Lakh' },
  { id: '11', value: 'Rs. 15 - 20 Lakh' },
  { id: '12', value: 'Rs. 20 - 35 Lakh' },
  { id: '13', value: 'Rs. 35 - 50 Lakh' },
  { id: '14', value: 'Rs. 50 - 75 Lakh' },
  { id: '15', value: 'Rs. 75 - 100 Lakh' },
  { id: '16', value: 'Rs. 1 Crore & Above' },
];

const PREF_NAMAZ_OPTIONS: MasterOption[] = [
  { id: '1', value: 'Always (5 Times Daily)' },
  { id: '2', value: 'Regularly (Most Times)' },
  { id: '3', value: 'Only Friday / Jummah Only' },
  { id: '4', value: 'Occasionally / Sometimes' },
  { id: '5', value: 'Planning to Start' },
];

const PREF_HIJAB_BEARD_OPTIONS: MasterOption[] = [
  { id: '1', value: 'Always Hijab / Niqab' },
  { id: '2', value: 'Hijab (Headscarf)' },
  { id: '3', value: 'Modest Dress (No Hijab)' },
  { id: '4', value: 'Planning to wear Hijab' },
  { id: '5', value: 'Full Sunnah Beard' },
  { id: '6', value: 'Trimmed Beard' },
  { id: '7', value: 'Short Stubble' },
  { id: '8', value: 'Clean Shaven' },
];

const NUMBER_ACCESS_RULES = [
  {
    id: 'vip_only',
    title: 'Verified VIP Members Only',
    desc: 'Only active paid subscribers can view your contact details.',
  },
  {
    id: 'accepted_only',
    title: 'Accepted Proposals Only',
    desc: 'Reveal your number only after you accept a member’s proposal.',
  },
  {
    id: 'hide_all',
    title: 'Private (Share Manually in Chat)',
    desc: 'Keep your number hidden everywhere until you choose to share it.',
  },
];

const INCOMING_FILTER_ITEMS = [
  { key: 'verifiedOnly', label: 'Verified Members Only' },
  { key: 'photoOnly', label: 'Members With Photo Only' },
  { key: 'age', label: 'Age Range' },
  { key: 'maritalStatus', label: 'Marital Status' },
  { key: 'income', label: 'Annual Income' },
  { key: 'education', label: 'Education Level' },
  { key: 'sect', label: 'Sect & Maslak' },
  { key: 'height', label: 'Height Range' },
  { key: 'state', label: 'Home State' },
  { key: 'namaz', label: 'Religious Practice (Namaz)' },
];

const PAUSE_DURATIONS = ['7 Days', '15 Days', '30 Days', 'Until I Return'];

function normalizePrivacyKey(val: string): 'all' | 'premium' | 'approved' {
  const lower = (val || '').toLowerCase().trim();
  if (
    lower === '3' ||
    lower.includes('approve') ||
    lower.includes('ask') ||
    lower.includes('request') ||
    lower.includes('private') ||
    lower.includes('protect') ||
    lower.includes('hidden') ||
    lower.includes('parda')
  ) {
    return 'approved';
  }
  if (lower === '2' || lower.includes('premium') || lower.includes('vip') || lower.includes('paid')) {
    return 'premium';
  }
  return 'all';
}

function calcAgeFromDob(dob?: string | null): number | null {
  if (!dob) return null;
  const d = new Date(dob);
  if (isNaN(d.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age > 17 && age < 99 ? age : null;
}

interface DualRangeSliderProps {
  min: number;
  max: number;
  step?: number;
  minVal: number;
  maxVal: number;
  minGap?: number;
  formatValue?: (val: number) => string;
  onChange: (min: number, max: number) => void;
}

function DualRangeSlider({
  min,
  max,
  step = 1,
  minVal,
  maxVal,
  minGap = 1,
  formatValue,
  onChange,
}: DualRangeSliderProps) {
  const span = max - min || 1;
  const minPercent = Math.max(0, Math.min(100, ((minVal - min) / span) * 100));
  const maxPercent = Math.max(0, Math.min(100, ((maxVal - min) / span) * 100));

  const minLabel = formatValue ? formatValue(minVal) : String(minVal);
  const maxLabel = formatValue ? formatValue(maxVal) : String(maxVal);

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
    <div className="relative w-full pt-8 pb-1 select-none touch-none">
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

      <div className="relative w-full h-7 flex items-center">
        <div className="absolute inset-x-0 h-1.5 bg-[#E2E8F0] rounded-full" />
        <div
          className="absolute h-1.5 bg-gradient-to-r from-[#F43F5E] to-[#E21E5B] rounded-full pointer-events-none transition-[left,width] duration-75"
          style={{ left: `${minPercent}%`, width: `${Math.max(0, maxPercent - minPercent)}%` }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={minVal}
          onChange={(e) => onChange(Math.min(Number(e.target.value), maxVal - minGap), maxVal)}
          className="absolute inset-x-0 w-full h-1.5 appearance-none bg-transparent pointer-events-none cursor-pointer
            [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-[22px] [&::-webkit-slider-thumb]:h-[22px] [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#E21E5B] [&::-webkit-slider-thumb]:border-[3px] [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:shadow-[0_3px_10px_rgba(226,30,91,0.42)] [&::-webkit-slider-thumb]:hover:scale-110 [&::-webkit-slider-thumb]:transition-transform
            [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:w-[22px] [&::-moz-range-thumb]:h-[22px] [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-[#E21E5B] [&::-moz-range-thumb]:border-[3px] [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:shadow-[0_3px_10px_rgba(226,30,91,0.42)] [&::-moz-range-thumb]:hover:scale-110 [&::-moz-range-thumb]:transition-transform"
          style={{ zIndex: minVal > max - (max - min) * 0.15 ? 25 : 20 }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={maxVal}
          onChange={(e) => onChange(minVal, Math.max(Number(e.target.value), minVal + minGap))}
          className="absolute inset-x-0 w-full h-1.5 appearance-none bg-transparent pointer-events-none cursor-pointer
            [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-[22px] [&::-webkit-slider-thumb]:h-[22px] [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#E21E5B] [&::-webkit-slider-thumb]:border-[3px] [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:shadow-[0_3px_10px_rgba(226,30,91,0.42)] [&::-webkit-slider-thumb]:hover:scale-110 [&::-webkit-slider-thumb]:transition-transform
            [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:w-[22px] [&::-moz-range-thumb]:h-[22px] [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-[#E21E5B] [&::-moz-range-thumb]:border-[3px] [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:shadow-[0_3px_10px_rgba(226,30,91,0.42)] [&::-moz-range-thumb]:hover:scale-110 [&::-moz-range-thumb]:transition-transform"
          style={{ zIndex: 22 }}
        />
      </div>
    </div>
  );
}

function CleanSwitch({
  checked,
  disabled = false,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (val: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-[26px] w-[46px] shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      } ${checked ? 'bg-[#d91b5c]' : 'bg-slate-200'}`}
    >
      <span
        className={`pointer-events-none inline-block h-[22px] w-[22px] transform rounded-full bg-white shadow-sm transition duration-200 ease-in-out ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

function RadioCircle({ selected }: { selected: boolean }) {
  return (
    <span
      className={`w-[22px] h-[22px] rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
        selected ? 'border-[#d91b5c]' : 'border-slate-300'
      }`}
    >
      {selected && <span className="w-[11px] h-[11px] rounded-full bg-[#d91b5c]" />}
    </span>
  );
}

type SettingsView =
  | 'menu'
  | 'notifications'
  | 'preferences'
  | 'privacy'
  | 'privacy-photo'
  | 'privacy-calls'
  | 'privacy-contact'
  | 'privacy-shield'
  | 'privacy-filters'
  | 'privacy-blocked'
  | 'change-phone'
  | 'manage'
  | 'manage-pause'
  | 'manage-delete';

function SettingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as SettingsView) || 'menu';

  const [activeTab, setActiveTab] = useState<SettingsView>(initialTab);
  const [loading, setLoading] = useState(false);
  const [savingPref, setSavingPref] = useState(false);
  const [statusNote, setStatusNote] = useState<string>('');

  // Member summary for ID copy & phone display
  const [memberId, setMemberId] = useState<string>('');
  const [currentPhone, setCurrentPhone] = useState<string>('');
  const [callPrivacy, setCallPrivacy] = useState<CallPrivacyMode>('BOTH');
  const [savingCallPrivacy, setSavingCallPrivacy] = useState(false);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) return;
    fetchCallPrivacyApi(token).then((res) => {
      if (res.success) setCallPrivacy(res.callPrivacy);
    });
  }, []);

  const handleSelectCallPrivacy = async (mode: CallPrivacyMode) => {
    const token = getAuthToken();
    if (!token) return;
    setCallPrivacy(mode);
    setSavingCallPrivacy(true);
    const res = await updateCallPrivacyApi(mode, token);
    setSavingCallPrivacy(false);
    if (res?.success) {
      toast.success('Call privacy updated.', { id: 'nq-toast' });
    } else {
      toast.error(res?.message || 'Failed to update call privacy.', { id: 'nq-toast' });
    }
  };
  const [copiedId, setCopiedId] = useState<boolean>(false);

  // 1. Alert & Reminder Controls
  const [emailNotif, setEmailNotif] = useState(true);
  const [appNotif, setAppNotif] = useState(true);
  const [matchAlerts, setMatchAlerts] = useState(true);
  const [soundAlerts, setSoundAlerts] = useState(true);

  // 2. Partner Criteria State
  const [prefData, setPrefData] = useState<any>({
    minAge: null,
    maxAge: null,
    minHeight: '',
    maxHeight: '',
    maritalStatusList: [],
    educationIds: [],
    occupationIds: [],
    casteIds: [],
    languageIds: [],
    sectIds: [],
    countryIds: [] as number[],
    stateIds: [] as number[],
    cityIds: [] as number[],
    incomeLabel: 'Any Income',
    namazHabits: [],
    hijabOrBeard: [],
  });
  const [masterData, setMasterData] = useState<{ [key: string]: MasterOption[] }>({});
  const [activeSheet, setActiveSheet] = useState<string | null>(null);
  const [sheetSearch, setSheetSearch] = useState<string>('');

  // 3. Privacy & Safety State
  const [hasUserPhoto, setHasUserPhoto] = useState<boolean>(false);
  const [photoPrivacy, setPhotoPrivacy] = useState<string>('All Members');
  const [savingPhotoPrivacy, setSavingPhotoPrivacy] = useState(false);

  const [numberAccessRule, setNumberAccessRule] = useState<string>('vip_only');
  const [shieldPrefs, setShieldPrefs] = useState({
    stealthBrowse: false,
    membersOnlyView: true,
    maskFamilyNames: true,
  });
  const [incomingFilters, setIncomingFilters] = useState<Record<string, boolean>>({
    age: false,
    maritalStatus: false,
    income: false,
    education: false,
    sect: false,
    height: false,
    state: false,
    namaz: false,
  });
  const [showFilterInfo, setShowFilterInfo] = useState<boolean>(false);

  const [blockedUsers, setBlockedUsers] = useState<any[]>([]);
  const [loadingBlockedUsers, setLoadingBlockedUsers] = useState(false);
  const [unblockingUserId, setUnblockingUserId] = useState<number | null>(null);

  // 4. Update Mobile Number State
  const [newMobileInput, setNewMobileInput] = useState('');
  const [mobileOtpInput, setMobileOtpInput] = useState('');
  const [otpSentStage, setOtpSentStage] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [updatingMobile, setUpdatingMobile] = useState(false);

  // 5. Account Status & Exit (Pause / Close) State
  const [isAccountPaused, setIsAccountPaused] = useState(false);
  const [selectedPauseDuration, setSelectedPauseDuration] = useState<string>('7 Days');
  const [pauseRemark, setPauseRemark] = useState('');
  const [pausingLoading, setPausingLoading] = useState(false);

  const [deleteStep, setDeleteStep] = useState<1 | 2>(1);
  const [deleteReason, setDeleteReason] = useState('Found my life partner on Nikah Qubool');
  const [deleteRemark, setDeleteRemark] = useState('');
  const [deleteConfirmedCheck, setDeleteConfirmedCheck] = useState(false);
  const [deleteKeyword, setDeleteKeyword] = useState('');
  const [deletingLoading, setDeletingLoading] = useState(false);

  const getToken = useCallback((): string | null => getAuthToken(), []);

  const flashNote = useCallback((msg: string) => {
    setStatusNote(msg);
    setTimeout(() => setStatusNote((prev) => (prev === msg ? '' : prev)), 4500);
  }, []);

  // Hydrate persisted client preferences safely inside useEffect
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const n = localStorage.getItem('user_notif_prefs');
      if (n) {
        const parsed = JSON.parse(n);
        if (parsed.emailNotif !== undefined) setEmailNotif(parsed.emailNotif);
        if (parsed.appNotif !== undefined) setAppNotif(parsed.appNotif);
        if (parsed.matchAlerts !== undefined) setMatchAlerts(parsed.matchAlerts);
        if (parsed.soundAlerts !== undefined) setSoundAlerts(parsed.soundAlerts);
      }
      const rule = localStorage.getItem('nq_contact_privacy_rule');
      if (rule) setNumberAccessRule(rule);

      const shield = localStorage.getItem('nq_profile_shield');
      if (shield) setShieldPrefs((prev) => ({ ...prev, ...JSON.parse(shield) }));

      const filters = localStorage.getItem('nq_incoming_filters');
      if (filters) setIncomingFilters((prev) => ({ ...prev, ...JSON.parse(filters) }));

      const cached = localStorage.getItem('cached_profile_details') || localStorage.getItem('user_details');
      if (cached) {
        const parsed = JSON.parse(cached);
        const p = parsed.profile || parsed.Profile || parsed;
        const g = parsed.gallery || parsed.Gallery || p?.userPhotos || p?.UserPhotos || [];
        if ((Array.isArray(g) && g.length > 0) || Boolean(p?.mainPhotoUrl || p?.photoUrl)) {
          setHasUserPhoto(true);
        }
        if (p?.photoPrivacy || p?.PhotoPrivacy) {
          setPhotoPrivacy(p.photoPrivacy || p.PhotoPrivacy);
        }
        const uid = Number(p?.userId || p?.UserId || p?.id || 0);
        if (p?.memberId || p?.MemberId || uid > 0) {
          setMemberId(p?.memberId || p?.MemberId || `NQ${String(uid).padStart(7, '0')}`);
        }
        if (p?.mobileNumber || p?.MobileNumber) {
          setCurrentPhone(String(p.mobileNumber || p.MobileNumber));
        }
      }
    } catch {}
  }, []);

  useEffect(() => {
    router.prefetch('/dashboard/payment-info');
    router.prefetch('/dashboard/my-profile');
    router.prefetch('/dashboard/membership');
    router.prefetch('/dashboard/verification');
    const tabParam = searchParams.get('tab') as SettingsView | null;
    if (tabParam) {
      setActiveTab(tabParam);
    } else {
      setActiveTab('menu');
    }
  }, [searchParams, router]);

  // Load core account, photo privacy, AND real PostgreSQL user_privacy_settings
  useEffect(() => {
    const needsProfile =
      activeTab === 'menu' ||
      activeTab === 'notifications' ||
      activeTab === 'privacy' ||
      activeTab === 'privacy-photo' ||
      activeTab === 'privacy-contact' ||
      activeTab === 'privacy-shield' ||
      activeTab === 'privacy-filters' ||
      activeTab === 'manage' ||
      activeTab === 'manage-pause' ||
      activeTab === 'change-phone';
    if (!needsProfile) return;

    let isMounted = true;
    const loadCore = async () => {
      const token = getToken();
      if (!token) return;
      try {
        const [privOpts, profileRes, dbPrivacyRes] = await Promise.all([
          fetchMasterDataApi('PHOTO_PRIVACY').catch(() => []),
          fetchProfileDetailsApi(0, token).catch(() => null),
          fetchPrivacySettingsApi(token).catch(() => null),
        ]);
        if (!isMounted) return;
        if (Array.isArray(privOpts) && privOpts.length > 0) {
          setMasterData((prev) => ({ ...prev, PHOTO_PRIVACY: privOpts }));
        }
        if (dbPrivacyRes && dbPrivacyRes.success && dbPrivacyRes.data) {
          const s = dbPrivacyRes.data;
          if (s.numberAccessRule) setNumberAccessRule(s.numberAccessRule);
          setShieldPrefs({
            stealthBrowse: Boolean(s.stealthBrowse),
            membersOnlyView: s.membersOnlyView !== false,
            maskFamilyNames: s.maskFamilyNames !== false,
          });
          if (s.incomingFilters) {
            try {
              const parsedFilters =
                typeof s.incomingFilters === 'string'
                  ? JSON.parse(s.incomingFilters)
                  : s.incomingFilters;
              if (parsedFilters && typeof parsedFilters === 'object') {
                setIncomingFilters((prev) => ({ ...prev, ...parsedFilters }));
              }
            } catch {}
          }
          if (s.emailNotif !== undefined) setEmailNotif(Boolean(s.emailNotif));
          if (s.appNotif !== undefined) setAppNotif(Boolean(s.appNotif));
          if (s.matchAlerts !== undefined) setMatchAlerts(Boolean(s.matchAlerts));
          if (s.soundAlerts !== undefined) setSoundAlerts(Boolean(s.soundAlerts));
          if (s.photoPrivacy) setPhotoPrivacy(s.photoPrivacy);
          if (s.accountState) {
            setIsAccountPaused(s.accountState === 'Paused' || s.accountState === 'Deactivated');
          }
        }
        if (profileRes && profileRes.success && profileRes.data) {
          const p = profileRes.data.profile || profileRes.data.Profile || profileRes.data;
          if (p) {
            setPhotoPrivacy(p.photoPrivacyDisplayName || p.photoPrivacy || p.PhotoPrivacy || 'All Members');
            setIsAccountPaused(p.accountState === 'Paused' || p.accountState === 'Deactivated');
            const uid = Number(p.userId || p.UserId || 0);
            setMemberId(p.memberId || p.MemberId || (uid > 0 ? `NQ${String(uid).padStart(7, '0')}` : ''));
            if (p.mobileNumber || p.MobileNumber) {
              setCurrentPhone(String(p.mobileNumber || p.MobileNumber));
            }
            const hasPhotos = Boolean(
              p.mainPhotoUrl ||
                p.photoUrl ||
                p.PhotoUrl ||
                (Array.isArray(profileRes.data.gallery) && profileRes.data.gallery.length > 0) ||
                (Array.isArray(p.userPhotos) && p.userPhotos.length > 0) ||
                Number(p.photosCount || 0) > 0
            );
            setHasUserPhoto(hasPhotos);
          }
        }
      } catch {}
    };
    loadCore();
    return () => {
      isMounted = false;
    };
  }, [activeTab, getToken]);

  // Load Partner Criteria masters & values when Preferences is opened
  useEffect(() => {
    if (activeTab !== 'preferences') return;
    let isMounted = true;

    const hydratePrefsFromPayload = (payload: any) => {
      if (!payload || !isMounted) return false;
      const pref = payload.preferences || payload.Preferences;
      if (!pref || typeof pref !== 'object') return false;
      const parseList = (val: any) => {
        if (!val) return [];
        if (Array.isArray(val)) return val.map(Number);
        return String(val)
          .split(',')
          .map((s) => Number(s.trim()))
          .filter((n) => !isNaN(n) && n > 0);
      };
      const parseStringList = (val: any) => {
        if (!val) return [];
        if (Array.isArray(val)) return val.map(String);
        return String(val)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      };
      const parsedCountryIds = parseList(pref.preferredCountryID || pref.preferredCountry);
      const parsedStateIds = parseList(pref.preferredStateID || pref.preferredState);
      const parsedCityIds = parseList(pref.preferredCityID || pref.preferredCity);
      if (parsedCountryIds.length > 0) {
        fetchStatesByCountriesApi(parsedCountryIds).then((list) => {
          if (isMounted) setMasterData((prev) => ({ ...prev, STATES: list }));
        }).catch(() => {});
      }
      if (parsedStateIds.length > 0) {
        fetchCitiesByStatesApi(parsedStateIds).then((cities) => {
          if (isMounted) setMasterData((prev) => ({ ...prev, CITIES: cities }));
        }).catch(() => {});
      }
      const parsedSectList = parseList(pref.preferredSect);
      const fallbackSect = Number(pref.preferredSect || 0);
      setPrefData({
        minAge: pref.minAge && Number(pref.minAge) >= 18 ? Number(pref.minAge) : null,
        maxAge: pref.maxAge && Number(pref.maxAge) >= 18 ? Number(pref.maxAge) : null,
        minHeight: pref.minHeight && parseFloat(String(pref.minHeight)) >= 4.0 ? String(pref.minHeight) : '',
        maxHeight: pref.maxHeight && parseFloat(String(pref.maxHeight)) >= 4.0 ? String(pref.maxHeight) : '',
        maritalStatusList: parseList(pref.preferredMaritalStatus),
        educationIds: parseList(pref.preferredEducation),
        occupationIds: parseList(pref.preferredOccupation),
        casteIds: parseList(pref.preferredCaste),
        languageIds: parseList(pref.preferredMotherTongue),
        sectIds:
          parsedSectList.length > 0
            ? [parsedSectList[0]]
            : fallbackSect > 0 && pref.preferredSect
              ? [fallbackSect]
              : [],
        countryIds: parsedCountryIds,
        stateIds: parsedStateIds,
        cityIds: parsedCityIds,
        incomeLabel: pref.incomeLabel || 'Any Income',
        namazHabits: parseStringList(pref.preferredNamazHabit || pref.namazHabit),
        hijabOrBeard: parseStringList(pref.preferredHijabOrBeard || pref.hijabOrBeard),
      });
      return true;
    };

    const loadMastersAndPref = async () => {
      const token = getToken();
      // 1. Instant 0ms cache hydration so preferences never appear blank on slow net
      const hydratedCache = token ? hydratePrefsFromPayload(getCachedOwnProfile(token)) : false;

      // 2. Single-call Master Bundle in parallel (replaces 9 separate calls!)
      fetchMasterBundleApi().then((bundle) => {
        if (!isMounted || !bundle || Object.keys(bundle).length === 0) return;
        setMasterData((prev) => ({ ...prev, ...bundle }));
      }).catch(() => {});

      // 3. Live Partner Preferences refresh (with built-in 3x auto-retry)
      if (token) {
        try {
          const profileRes = await fetchProfileDetailsApi(0, token);
          if (!isMounted) return;
          if (profileRes.success && profileRes.data) {
            hydratePrefsFromPayload(profileRes.data);
          } else if (!profileRes.isUnauthorized) {
            toast.error(
              hydratedCache
                ? 'Weak connection — showing last saved preferences.'
                : 'Unable to load partner preferences. Please check your internet and retry.',
              { id: 'nq-pref-err' }
            );
          }
        } catch {
          if (isMounted) {
            toast.error('Weak connection. Please check your internet and try again.', { id: 'nq-pref-err' });
          }
        }
      }
    };

    loadMastersAndPref();
    return () => {
      isMounted = false;
    };
  }, [activeTab, getToken]);

  // Fetch States dynamically for ALL selected Countries (Multi-select cascading!)
  useEffect(() => {
    const cIds: number[] = Array.isArray(prefData.countryIds) ? prefData.countryIds.map(Number).filter((n: number) => n > 0) : [];
    if (cIds.length > 0) {
      fetchStatesByCountriesApi(cIds).then((list) => {
        setMasterData((prev) => ({ ...prev, STATES: list }));
        const validSet = new Set(list.map((s) => Number(s.id)));
        setPrefData((prev: any) => {
          const curStates: number[] = Array.isArray(prev.stateIds) ? prev.stateIds : [];
          const pruned = curStates.filter((id) => validSet.has(Number(id)));
          return pruned.length === curStates.length ? prev : { ...prev, stateIds: pruned };
        });
      });
    } else {
      setMasterData((prev) => ({ ...prev, STATES: [], CITIES: [] }));
      setPrefData((prev: any) =>
        (prev.stateIds?.length || prev.cityIds?.length)
          ? { ...prev, stateIds: [], cityIds: [] }
          : prev
      );
    }
  }, [JSON.stringify(prefData.countryIds)]);

  // Fetch Cities dynamically for ALL selected States (Multi-select cascading!)
  useEffect(() => {
    const sIds: number[] = Array.isArray(prefData.stateIds) ? prefData.stateIds.map(Number).filter((n: number) => n > 0) : [];
    if (sIds.length > 0) {
      fetchCitiesByStatesApi(sIds).then((cities) => {
        setMasterData((prev) => ({ ...prev, CITIES: cities }));
        const validSet = new Set(cities.map((c) => Number(c.id)));
        setPrefData((prev: any) => {
          const curCities: number[] = Array.isArray(prev.cityIds) ? prev.cityIds : [];
          const pruned = curCities.filter((id) => validSet.has(Number(id)));
          return pruned.length === curCities.length ? prev : { ...prev, cityIds: pruned };
        });
      });
    } else {
      setMasterData((prev) => ({ ...prev, CITIES: [] }));
      setPrefData((prev: any) => (prev.cityIds?.length ? { ...prev, cityIds: [] } : prev));
    }
  }, [JSON.stringify(prefData.stateIds)]);

  // Load Restricted (Blocked) Members when Privacy hub or Blocked view is open
  useEffect(() => {
    if (activeTab !== 'privacy' && activeTab !== 'privacy-blocked') return;
    const token = getToken();
    if (!token) return;
    setLoadingBlockedUsers(true);
    fetchBlockedUsersApi(token).then((res) => {
      setBlockedUsers(res.data || []);
      setLoadingBlockedUsers(false);
    });
  }, [activeTab, getToken]);

  const handleLogout = useCallback(() => {
    clearAuthCookies();
    if (typeof window !== 'undefined') {
      window.location.href = '/';
    } else {
      router.push('/');
    }
  }, [router]);

  const handleSelectPhotoPrivacy = async (newValue: string) => {
    const token = getToken();
    if (!token) {
      toast.error('Please login again to update photo visibility.', { id: 'nq-toast' });
      return;
    }
    const prevVal = photoPrivacy;
    setPhotoPrivacy(newValue);
    setSavingPhotoPrivacy(true);
    const res = await updatePhotoPrivacyApiCall(newValue, token);
    setSavingPhotoPrivacy(false);
    if (res.success) {
      const savedText = res.data?.photoPrivacy || newValue;
      const savedId = res.data?.photoPrivacyId;
      setPhotoPrivacy(savedText);
      if (typeof window !== 'undefined') {
        try {
          const cached = localStorage.getItem('cached_profile_details');
          if (cached) {
            const parsed = JSON.parse(cached);
            const target = parsed.profile || parsed.Profile || parsed;
            if (target && typeof target === 'object') {
              target.photoPrivacy = savedText;
              target.photoPrivacyDisplayName = savedText;
              if (savedId) target.photoPrivacyId = savedId;
              localStorage.setItem('cached_profile_details', JSON.stringify(parsed));
            }
          }
          window.dispatchEvent(new CustomEvent('user_details_updated'));
        } catch {}
      }
      flashNote('Photo visibility updated.');
      toast.success('Photo visibility updated!', { id: 'nq-toast' });
    } else {
      setPhotoPrivacy(prevVal);
      toast.error(res.message || 'Failed to update photo visibility.', { id: 'nq-toast' });
    }
  };

  const handleSelectNumberRule = async (ruleId: string) => {
    const prevRule = numberAccessRule;
    setNumberAccessRule(ruleId);
    if (typeof window !== 'undefined') {
      localStorage.setItem('nq_contact_privacy_rule', ruleId);
    }
    const res = await savePrivacySettingsApi({ numberAccessRule: ruleId }, getToken());
    if (res.success) {
      flashNote('Number access rule saved to your account.');
      toast.success('Number access rule updated!', { id: 'nq-toast' });
    } else {
      setNumberAccessRule(prevRule);
      toast.error(res.message || 'Could not save rule. Restart API if newly updated.', { id: 'nq-toast' });
    }
  };

  const handleToggleShield = async (key: keyof typeof shieldPrefs, val: boolean) => {
    const prev = shieldPrefs;
    const next = { ...shieldPrefs, [key]: val };
    setShieldPrefs(next);
    if (typeof window !== 'undefined') {
      localStorage.setItem('nq_profile_shield', JSON.stringify(next));
    }
    const res = await savePrivacySettingsApi({ [key]: val }, getToken());
    if (res.success) {
      flashNote('Profile shield updated in database.');
    } else {
      setShieldPrefs(prev);
      toast.error(res.message || 'Could not update profile shield.', { id: 'nq-toast' });
    }
  };

  const handleToggleIncomingFilter = async (key: string, val: boolean) => {
    const prev = incomingFilters;
    const next = { ...incomingFilters, [key]: val };
    setIncomingFilters(next);
    if (typeof window !== 'undefined') {
      localStorage.setItem('nq_incoming_filters', JSON.stringify(next));
    }
    const res = await savePrivacySettingsApi({ incomingFilters: JSON.stringify(next) }, getToken());
    if (res.success) {
      flashNote('Incoming proposal filter saved.');
    } else {
      setIncomingFilters(prev);
      toast.error(res.message || 'Could not save filter setting.', { id: 'nq-toast' });
    }
  };

  const handleUnblockUser = async (targetUserId: number) => {
    const token = getToken();
    setUnblockingUserId(targetUserId);
    const res = await unblockUserApiCall(targetUserId, token);
    setUnblockingUserId(null);

    if (res.success) {
      setBlockedUsers((prev) => prev.filter((u) => Number(u.userId ?? u.UserId) !== targetUserId));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('user_blocked_updated', {
            detail: { userId: targetUserId, isBlocked: false },
          })
        );
      }
      toast.success('Member restored from restricted list.', { id: 'nq-toast' });
    } else {
      toast.error(res.message || 'Failed to unblock member.', { id: 'nq-toast' });
    }
  };

  const handleSaveNotifications = async () => {
    setLoading(true);
    const prefsPayload = { emailNotif, appNotif, matchAlerts, soundAlerts };
    if (typeof window !== 'undefined') {
      localStorage.setItem('user_notif_prefs', JSON.stringify(prefsPayload));
      window.dispatchEvent(new CustomEvent('notif_prefs_updated', { detail: prefsPayload }));
    }
    const res = await savePrivacySettingsApi(prefsPayload, getToken());
    setLoading(false);
    if (res.success) {
      flashNote('Alert preferences saved to database.');
      toast.success('Alert & reminder settings saved!', { id: 'nq-toast' });
    } else {
      toast.error(res.message || 'Could not save alert settings.', { id: 'nq-toast' });
    }
  };

  const handleSendMobileOtp = async () => {
    const cleaned = newMobileInput.replace(/\D/g, '').slice(-10);
    if (cleaned.length !== 10) {
      toast.error('Please enter a valid 10-digit mobile number.', { id: 'nq-toast' });
      return;
    }
    setSendingOtp(true);
    const res = await sendOtpApi(cleaned, 'null', 'ChangeMobile');
    setSendingOtp(false);
    if (res?.success === 1 || res?.success === true || res?.Success === 1) {
      setOtpSentStage(true);
      toast.success('Verification OTP sent to your new number!', { id: 'nq-toast' });
    } else {
      toast.error(res?.message || res?.Message || 'Could not send OTP right now.', {
        id: 'nq-toast',
      });
    }
  };

  const handleConfirmChangeMobile = async () => {
    const cleaned = newMobileInput.replace(/\D/g, '').slice(-10);
    if (cleaned.length !== 10 || mobileOtpInput.trim().length < 4) {
      toast.error('Please enter the verification OTP sent to your number.', { id: 'nq-toast' });
      return;
    }
    setUpdatingMobile(true);
    const res = await changeMobileApi(cleaned, mobileOtpInput.trim(), getToken());
    setUpdatingMobile(false);
    if (res?.success === 1 || res?.success === true || res?.Success === 1) {
      setCurrentPhone(cleaned);
      setNewMobileInput('');
      setMobileOtpInput('');
      setOtpSentStage(false);
      flashNote('Mobile number updated successfully.');
      toast.success('Mobile number updated!', { id: 'nq-toast' });
    } else {
      toast.error(res?.message || res?.Message || 'Invalid OTP or number already in use.', {
        id: 'nq-toast',
      });
    }
  };

  const handleConfirmPauseAccount = async () => {
    const token = getToken();
    const finalReason = pauseRemark.trim()
      ? `Paused (${selectedPauseDuration}) - ${pauseRemark.trim()}`
      : `Paused (${selectedPauseDuration})`;
    setPausingLoading(true);
    const res = await deactivateAccountApi(finalReason, true, token);
    setPausingLoading(false);
    if (res.success) {
      setIsAccountPaused(true);
      try {
        localStorage.clear();
        sessionStorage.setItem('nq_logout_reason', 'Your profile has been deactivated and hidden from all members. Log in anytime to reactivate.');
      } catch {}
      handleLogout();
    } else {
      toast.error(res.message || 'Failed to pause profile.', { id: 'nq-toast' });
    }
  };

  const handleReactivateAccount = async () => {
    const token = getToken();
    setPausingLoading(true);
    const res = await deactivateAccountApi('Reactivated', false, token);
    setPausingLoading(false);
    if (res.success) {
      setIsAccountPaused(false);
      flashNote('Your profile is active again.');
      toast.success('Welcome back! Your profile is visible again.', { id: 'nq-toast' });
    } else {
      toast.error(res.message || 'Failed to resume profile.', { id: 'nq-toast' });
    }
  };

  const handleConfirmDeleteAccount = async () => {
    if (deleteKeyword.trim().toUpperCase() !== 'DELETE') {
      toast.error('Please type DELETE to confirm permanent closure.', { id: 'nq-toast' });
      return;
    }
    const token = getToken();
    const finalReason = deleteRemark.trim()
      ? `${deleteReason} - ${deleteRemark.trim()}`
      : deleteReason;
    setDeletingLoading(true);
    const res = await deleteAccountApi(finalReason, token);
    setDeletingLoading(false);
    if (res.success) {
      try {
        localStorage.clear();
        sessionStorage.setItem('nq_logout_reason', 'Your account has been permanently deleted.');
      } catch {}
      handleLogout();
    } else {
      toast.error(res.message || 'Failed to close account.', { id: 'nq-toast' });
    }
  };

  const handleCopyMemberId = () => {
    if (!memberId) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(memberId);
      setCopiedId(true);
      toast.success('Member ID copied!', { id: 'nq-toast' });
      setTimeout(() => setCopiedId(false), 2000);
    }
  };

  // Partner Criteria helpers
  const toggleOption = (fieldKey: string, optId: any) => {
    setPrefData((prev: any) => {
      const list = Array.isArray(prev[fieldKey]) ? [...prev[fieldKey]] : [];
      const exists = list.some((item: any) => String(item) === String(optId));
      if (!exists && list.length >= 15) {
        toast.error('Maximum 15 options can be selected.', { id: 'nq-toast' });
        return prev;
      }
      const updated = exists
        ? list.filter((item: any) => String(item) !== String(optId))
        : [...list, optId];
      return { ...prev, [fieldKey]: updated };
    });
  };

  const updatePrefField = (field: string, val: any) => {
    setPrefData((prev: any) => ({ ...prev, [field]: val }));
  };

  const getSummaryText = (id: string): string => {
    switch (id) {
      case 'age':
        return (prefData.minAge && prefData.maxAge) ? `${prefData.minAge} - ${prefData.maxAge} yrs` : 'Not set';
      case 'maritalStatus': {
        const list = prefData.maritalStatusList || [];
        if (list.length === 0) return 'Not set';
        const names = (masterData.MARITAL_STATUS || [])
          .filter((m) => list.some((x: any) => String(x) === String(m.id)))
          .map((m) => m.value);
        if (names.length === 0) return 'Not set';
        return names.length <= 2 ? names.join(', ') : `${names[0]}, ${names[1]} (+${names.length - 2})`;
      }
      case 'income':
        return prefData.incomeLabel || 'Not set';
      case 'education': {
        const list = prefData.educationIds || [];
        if (list.length === 0) return 'Not set';
        const names = (masterData.EDUCATIONS || [])
          .filter((m) => list.some((x: any) => String(x) === String(m.id)))
          .map((m) => m.value);
        if (names.length === 0) return 'Not set';
        return names.length <= 2 ? names.join(', ') : `${names[0]} (+${names.length - 1})`;
      }
      case 'occupation': {
        const list = prefData.occupationIds || [];
        if (list.length === 0) return 'Not set';
        const names = (masterData.OCCUPATIONS || [])
          .filter((m) => list.some((x: any) => String(x) === String(m.id)))
          .map((m) => m.value);
        if (names.length === 0) return 'Not set';
        return names.length <= 2 ? names.join(', ') : `${names[0]} (+${names.length - 1})`;
      }
      case 'motherTongue': {
        const list = prefData.languageIds || [];
        if (list.length === 0) return 'Not set';
        const names = (masterData.MOTHER_TONGUES || [])
          .filter((m) => list.some((x: any) => String(x) === String(m.id)))
          .map((m) => m.value);
        if (names.length === 0) return 'Not set';
        return names.length <= 2 ? names.join(', ') : `${names[0]} (+${names.length - 1})`;
      }
      case 'sect': {
        const list = prefData.sectIds || [];
        if (list.length === 0) return 'Not set';
        const names = (masterData.SECTS || [])
          .filter((m) => list.some((x: any) => String(x) === String(m.id)))
          .map((m) => m.value);
        if (names.length === 0) return 'Not set';
        return names.length <= 2 ? names.join(', ') : `${names[0]} (+${names.length - 1})`;
      }
      case 'caste': {
        const list = prefData.casteIds || [];
        if (list.length === 0) return 'Not set';
        const names = (masterData.CASTES || [])
          .filter((m) => list.some((x: any) => String(x) === String(m.id)))
          .map((m) => m.value);
        if (names.length === 0) return 'Not set';
        return names.length <= 2 ? names.join(', ') : `${names[0]} (+${names.length - 1})`;
      }
      case 'height':
        return (prefData.minHeight && prefData.maxHeight) ? `${prefData.minHeight} - ${prefData.maxHeight} ft` : 'Not set';
      case 'country': {
        const ids: number[] = prefData.countryIds || [];
        if (ids.length === 0) return 'Not set';
        const names = (masterData.COUNTRIES || [])
          .filter((x) => ids.some((id) => Number(id) === Number(x.id)))
          .map((x) => x.value);
        if (names.length === 0) return `${ids.length} selected`;
        return names.length <= 2 ? names.join(', ') : `${names[0]} (+${names.length - 1})`;
      }
      case 'state': {
        const cIds: number[] = prefData.countryIds || [];
        if (cIds.length === 0) return 'Select a country first';
        const ids: number[] = prefData.stateIds || [];
        if (ids.length === 0) return 'Not set';
        const names = (masterData.STATES || [])
          .filter((x) => ids.some((id) => Number(id) === Number(x.id)))
          .map((x) => x.value);
        if (names.length === 0) return `${ids.length} selected`;
        return names.length <= 2 ? names.join(', ') : `${names[0]} (+${names.length - 1})`;
      }
      case 'city': {
        const cIds: number[] = prefData.countryIds || [];
        const sIds: number[] = prefData.stateIds || [];
        if (cIds.length === 0) return 'Select a country and state first';
        if (sIds.length === 0) return 'Select a state first';
        const ids: number[] = prefData.cityIds || [];
        if (ids.length === 0) return 'Not set';
        const names = (masterData.CITIES || [])
          .filter((x) => ids.some((id) => Number(id) === Number(x.id)))
          .map((x) => x.value);
        if (names.length === 0) return `${ids.length} selected`;
        return names.length <= 2 ? names.join(', ') : `${names[0]} (+${names.length - 1})`;
      }
      case 'namaz': {
        const list = prefData.namazHabits || [];
        if (list.length === 0) return 'Not set';
        const opts = (masterData.NAMAZ_HABITS && masterData.NAMAZ_HABITS.length > 0) ? masterData.NAMAZ_HABITS : PREF_NAMAZ_OPTIONS;
        const names = list.map((item: any) => {
          const m = opts.find((o) => String(o.id) === String(item) || o.value.toLowerCase() === String(item).toLowerCase());
          return m ? m.value : String(item);
        });
        return names.length <= 2 ? names.join(', ') : `${names[0]} (+${names.length - 1})`;
      }
      case 'hijab': {
        const list = prefData.hijabOrBeard || [];
        if (list.length === 0) return 'Not set';
        const opts = (masterData.HIJAB_BEARD && masterData.HIJAB_BEARD.length > 0) ? masterData.HIJAB_BEARD : PREF_HIJAB_BEARD_OPTIONS;
        const names = list.map((item: any) => {
          const m = opts.find((o) => String(o.id) === String(item) || o.value.toLowerCase() === String(item).toLowerCase());
          return m ? m.value : String(item);
        });
        return names.length <= 2 ? names.join(', ') : `${names[0]} (+${names.length - 1})`;
      }
      default:
        return 'Not set';
    }
  };

  const handleSavePartnerPreferences = async () => {
    const token = getToken();
    if (!token) return;
    setSavingPref(true);

    let currentUserId = 0;
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('user_details') || localStorage.getItem('user_session');
        if (stored) {
          const u = JSON.parse(stored);
          currentUserId = u.userId || u.UserId || u.id || 0;
        }
      } catch {}
    }

    const cleanArr = (arr: any) => {
      if (!arr) return '';
      if (Array.isArray(arr)) return arr.filter(Boolean).join(',');
      return String(arr).trim();
    };

    const prefPayload = {
      userId: currentUserId,
      minAge: Number(prefData.minAge || 18),
      maxAge: Number(prefData.maxAge || 60),
      minHeight: parseFloat(prefData.minHeight || '4.0'),
      maxHeight: parseFloat(prefData.maxHeight || '7.0'),
      preferredSect: cleanArr(prefData.sectIds) || '',
      preferredCountryID: cleanArr(prefData.countryIds) || '',
      preferredStateID: cleanArr(prefData.stateIds) || '',
      preferredCityID: cleanArr(prefData.cityIds) || '',
      preferredEducation: cleanArr(prefData.educationIds) || '',
      preferredOccupation: cleanArr(prefData.occupationIds) || '',
      minAnnualIncome: 0,
      preferredMaritalStatus: cleanArr(prefData.maritalStatusList) || '',
      preferredMotherTongue: cleanArr(prefData.languageIds) || '',
      preferredCaste: cleanArr(prefData.casteIds) || '',
      preferredNamazHabit: cleanArr(prefData.namazHabits) || '',
      preferredHijabOrBeard: cleanArr(prefData.hijabOrBeard) || '',
    };

    const res = await savePartnerPreferencesApi(prefPayload, token);
    setSavingPref(false);
    if (!res.success) {
      toast.error(res.message || 'Failed to save criteria.', { id: 'nq-toast' });
    }
  };

  const PREFERENCE_ROWS = [
    { id: 'age', label: 'Age Range' },
    { id: 'maritalStatus', label: 'Marital Status' },
    { id: 'income', label: 'Annual Income' },
    { id: 'education', label: 'Education' },
    { id: 'occupation', label: 'Profession' },
    { id: 'motherTongue', label: 'Mother Tongue' },
    { id: 'sect', label: 'Sect' },
    { id: 'caste', label: 'Community / Caste' },
    { id: 'height', label: 'Height Range' },
    { id: 'country', label: 'Country' },
    { id: 'state', label: 'State' },
    { id: 'city', label: 'City' },
    { id: 'namaz', label: 'Namaz Practice' },
    { id: 'hijab', label: 'Hijab / Beard' },
  ];

  const getSheetTitle = (id: string | null) => {
    const found = PREFERENCE_ROWS.find((r) => r.id === id);
    return found ? `Select ${found.label}` : 'Select Option';
  };

  const renderMultiSelectSheet = (fieldKey: string, options: MasterOption[], showSearch = false) => {
    const selectedList: any[] = Array.isArray(prefData[fieldKey]) ? prefData[fieldKey] : [];
    const selectedOptions = options.filter((o) =>
      selectedList.some((s) => String(s) === String(o.id || o.value))
    );
    const filteredOptions =
      showSearch && sheetSearch.trim()
        ? options.filter((o) => o.value.toLowerCase().includes(sheetSearch.toLowerCase().trim()))
        : options;

    return (
      <div className="space-y-3">
        {selectedOptions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pb-2 border-b border-slate-100">
            {selectedOptions.slice(0, 3).map((opt) => (
              <span
                key={opt.id || opt.value}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#d91b5c] text-slate-800 bg-rose-50/30 text-xs font-semibold"
              >
                <span>{opt.value}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleOption(fieldKey, opt.id || opt.value);
                  }}
                  className="hover:text-[#d91b5c] cursor-pointer"
                >
                  <X size={13} strokeWidth={2.5} />
                </button>
              </span>
            ))}
            {selectedOptions.length > 3 && (
              <span className="text-xs font-bold text-[#d91b5c]">
                +{selectedOptions.length - 3} more
              </span>
            )}
          </div>
        )}

        {showSearch && (
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={sheetSearch}
              onChange={(e) => setSheetSearch(e.target.value)}
              placeholder="Search..."
              className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 outline-none focus:border-[#d91b5c]"
            />
          </div>
        )}

        <div className="space-y-0.5 divide-y divide-slate-100 max-h-[46vh] overflow-y-auto px-1">
          {filteredOptions.map((opt) => {
            const isChecked = selectedList.some((s) => String(s) === String(opt.id || opt.value));
            return (
              <div
                key={opt.id || opt.value}
                onClick={() => toggleOption(fieldKey, opt.id || opt.value)}
                className="flex items-center justify-between py-3.5 px-2 cursor-pointer hover:bg-slate-50 rounded-xl transition"
              >
                <span className={`text-sm ${isChecked ? 'font-bold text-slate-900' : 'font-medium text-slate-700'}`}>
                  {opt.value}
                </span>
                <div
                  className={`w-5 h-5 rounded-md flex items-center justify-center transition ${
                    isChecked ? 'bg-[#d91b5c] text-white shadow-xs' : 'border-2 border-slate-300'
                  }`}
                >
                  {isChecked && <Check size={14} strokeWidth={3} />}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderSheetContent = () => {
    switch (activeSheet) {
      case 'age': {
        const minA = prefData.minAge || 18;
        const maxA = prefData.maxAge || 60;
        return (
          <div className="space-y-6 py-2">
            <div className="bg-slate-50/80 rounded-2xl border border-slate-200/80 p-5 space-y-4">
              <div className="flex items-center justify-between text-sm font-bold text-slate-900">
                <span>Min {minA} yrs</span>
                <span>Max {maxA} yrs</span>
              </div>
              <DualRangeSlider
                min={18}
                max={90}
                minVal={minA}
                maxVal={maxA}
                minGap={1}
                formatValue={(v) => `${v} yrs`}
                onChange={(minVal, maxVal) =>
                  setPrefData((prev: any) => ({ ...prev, minAge: minVal, maxAge: maxVal }))
                }
              />
            </div>
          </div>
        );
      }
      case 'height': {
        const minH = parseFloat(prefData.minHeight || '4.5') || 4.5;
        const maxH = parseFloat(prefData.maxHeight || '6.5') || 6.5;
        return (
          <div className="space-y-6 py-2">
            <div className="bg-slate-50/80 rounded-2xl border border-slate-200/80 p-5 space-y-4">
              <div className="flex items-center justify-between text-sm font-bold text-slate-900">
                <span>Min {minH.toFixed(1)} ft</span>
                <span>Max {maxH.toFixed(1)} ft</span>
              </div>
              <DualRangeSlider
                min={4.0}
                max={7.5}
                step={0.1}
                minVal={minH}
                maxVal={maxH}
                minGap={0.1}
                formatValue={(v) => `${v.toFixed(1)} ft`}
                onChange={(minVal, maxVal) =>
                  setPrefData((prev: any) => ({
                    ...prev,
                    minHeight: minVal.toFixed(1),
                    maxHeight: maxVal.toFixed(1),
                  }))
                }
              />
            </div>
          </div>
        );
      }
      case 'maritalStatus':
        return renderMultiSelectSheet('maritalStatusList', masterData.MARITAL_STATUS || [], false);
      case 'income': {
        const currentVal = prefData.incomeLabel || 'Any Income';
        const dynamicIncomeOpts: MasterOption[] =
          masterData.INCOME_RANGES && masterData.INCOME_RANGES.length > 0
            ? [{ id: 'Any Income', value: 'Any Income' }, ...masterData.INCOME_RANGES]
            : PREF_INCOME_OPTIONS;
        return (
          <div className="space-y-0.5 divide-y divide-slate-100 max-h-[50vh] overflow-y-auto px-1">
            {dynamicIncomeOpts.map((opt) => {
              const isSelected = currentVal === opt.value;
              return (
                <div
                  key={opt.id}
                  onClick={() => updatePrefField('incomeLabel', opt.value)}
                  className="flex items-center justify-between py-3.5 px-2 cursor-pointer hover:bg-slate-50 rounded-xl transition"
                >
                  <span className={`text-sm ${isSelected ? 'font-bold text-slate-900' : 'font-medium text-slate-700'}`}>
                    {opt.value}
                  </span>
                  <div
                    className={`w-5 h-5 rounded-md flex items-center justify-center transition ${
                      isSelected ? 'bg-[#d91b5c] text-white shadow-xs' : 'border-2 border-slate-300'
                    }`}
                  >
                    {isSelected && <Check size={14} strokeWidth={3} />}
                  </div>
                </div>
              );
            })}
          </div>
        );
      }
      case 'education':
        return renderMultiSelectSheet('educationIds', masterData.EDUCATIONS || [], true);
      case 'occupation':
        return renderMultiSelectSheet('occupationIds', masterData.OCCUPATIONS || [], true);
      case 'motherTongue':
        return renderMultiSelectSheet('languageIds', masterData.MOTHER_TONGUES || [], true);
      case 'sect': {
        const currentSectId = Number((prefData.sectIds && prefData.sectIds[0]) || 0);
        return (
          <div className="space-y-0.5 divide-y divide-slate-100 max-h-[48vh] overflow-y-auto px-1">
            <div
              onClick={() => updatePrefField('sectIds', [])}
              className="flex items-center justify-between py-3.5 px-2 cursor-pointer hover:bg-slate-50 rounded-xl transition"
            >
              <span className={`text-sm ${!currentSectId ? 'font-bold text-slate-900' : 'font-medium text-slate-700'}`}>
                Open to all
              </span>
              <RadioCircle selected={!currentSectId} />
            </div>
            {(masterData.SECTS || []).map((opt) => {
              const isSelected = currentSectId === Number(opt.id);
              return (
                <div
                  key={opt.id}
                  onClick={() => updatePrefField('sectIds', [Number(opt.id)])}
                  className="flex items-center justify-between py-3.5 px-2 cursor-pointer hover:bg-slate-50 rounded-xl transition"
                >
                  <span className={`text-sm ${isSelected ? 'font-bold text-slate-900' : 'font-medium text-slate-700'}`}>
                    {opt.value}
                  </span>
                  <RadioCircle selected={isSelected} />
                </div>
              );
            })}
          </div>
        );
      }
      case 'caste':
        return renderMultiSelectSheet('casteIds', masterData.CASTES || [], true);
      case 'country': {
        const allowedCountries = (masterData.COUNTRIES || []).filter(
          (c) => String(c.value || '').toLowerCase() !== 'pakistan'
        );
        return renderMultiSelectSheet('countryIds', allowedCountries, true);
      }
      case 'state':
        return renderMultiSelectSheet('stateIds', masterData.STATES || [], true);
      case 'city':
        return renderMultiSelectSheet('cityIds', masterData.CITIES || [], true);
      case 'namaz':
        return renderMultiSelectSheet(
          'namazHabits',
          masterData.NAMAZ_HABITS && masterData.NAMAZ_HABITS.length > 0 ? masterData.NAMAZ_HABITS : PREF_NAMAZ_OPTIONS,
          false
        );
      case 'hijab':
        return renderMultiSelectSheet(
          'hijabOrBeard',
          masterData.HIJAB_BEARD && masterData.HIJAB_BEARD.length > 0 ? masterData.HIJAB_BEARD : PREF_HIJAB_BEARD_OPTIONS,
          false
        );
      default:
        return null;
    }
  };

  const getSubTitle = (): string => {
    switch (activeTab) {
      case 'notifications':
        return 'Alert & Reminder Controls';
      case 'preferences':
        return 'Ideal Partner Criteria';
      case 'privacy':
        return 'Privacy & Safety';
      case 'privacy-photo':
        return 'Photo Visibility Control';
      case 'privacy-calls':
        return 'Video Call Privacy';
      case 'privacy-contact':
        return 'Number Access Rules';
      case 'privacy-shield':
        return 'Discovery & Profile Shield';
      case 'privacy-filters':
        return 'Incoming Interest Filters';
      case 'privacy-blocked':
        return 'Restricted Members';
      case 'change-phone':
        return 'Update Mobile Number';
      case 'manage':
        return 'Account Status & Exit';
      case 'manage-pause':
        return 'Pause Profile Visibility';
      case 'manage-delete':
        return 'Close Account';
      default:
        return 'Account & Preferences';
    }
  };

  const handleBackNavigation = () => {
    setStatusNote('');
    if (
      activeTab === 'privacy-photo' ||
      activeTab === 'privacy-calls' ||
      activeTab === 'privacy-contact' ||
      activeTab === 'privacy-shield' ||
      activeTab === 'privacy-filters' ||
      activeTab === 'privacy-blocked'
    ) {
      setActiveTab('privacy');
      return;
    }
    if (activeTab === 'manage-pause' || activeTab === 'manage-delete') {
      setDeleteStep(1);
      setActiveTab('manage');
      return;
    }
    const urlTab = searchParams.get('tab');
    if (activeTab !== 'menu' && !urlTab) {
      setActiveTab('menu');
      return;
    }
    if (typeof window !== 'undefined') {
      const last = sessionStorage.getItem('last_browse_page');
      if (last && !last.startsWith('/dashboard/settings')) {
        router.push(last);
        return;
      }
      if (window.history.length > 1) {
        router.back();
        return;
      }
    }
    router.push('/dashboard/my-profile');
  };

  const dynamicPhotoPrivacyOptions: Array<{ id: string; value: string; desc: string }> =
    masterData.PHOTO_PRIVACY && masterData.PHOTO_PRIVACY.length > 0
      ? masterData.PHOTO_PRIVACY.map((opt: any) => {
          const val = String(opt.value || opt.id || '').trim();
          const key = normalizePrivacyKey(val);
          const desc =
            key === 'premium'
              ? 'Only verified VIP members can see your gallery clearly.'
              : key === 'approved'
                ? 'Keep photos blurred until you approve a member’s request.'
                : 'Visible to all signed-in Nikah Qubool members.';
          return { id: String(opt.id || val), value: val, desc };
        })
      : [
          {
            id: '1',
            value: 'All Members',
            desc: 'Visible to all signed-in Nikah Qubool members.',
          },
          {
            id: '2',
            value: 'Premium Members',
            desc: 'Only verified VIP members can see your gallery clearly.',
          },
          {
            id: '3',
            value: 'Members I Approve',
            desc: 'Keep photos blurred until you approve a member’s request.',
          },
        ];

  const currentPhotoPrivacyKey = normalizePrivacyKey(photoPrivacy);
  const displayPhotoPrivacyLabel =
    dynamicPhotoPrivacyOptions.find((o) => normalizePrivacyKey(o.value) === currentPhotoPrivacyKey)
      ?.value || photoPrivacy;

  const activeFiltersCount = Object.values(incomingFilters).filter(Boolean).length;

  return (
    <DesktopAccountShell
      sectionTitle={getSubTitle()}
      sectionSubtitle="Manage your ideal partner preferences, notifications, privacy locks, and account status"
    >
      <div className="min-h-screen lg:min-h-0 bg-white sm:bg-[#F7F5F8] lg:bg-transparent font-sans text-slate-900 pb-24 lg:pb-0 lg:pt-0 selection:bg-[#d91b5c] selection:text-white">
        <div className="w-full max-w-[480px] lg:max-w-none mx-auto min-h-screen sm:min-h-[78vh] lg:min-h-0 bg-white sm:my-6 lg:my-0 sm:rounded-[26px] lg:rounded-2xl sm:border sm:border-slate-200/70 lg:border-slate-200/80 sm:shadow-[0_12px_40px_rgba(15,23,42,0.06)] lg:shadow-[0_4px_20px_rgba(15,23,42,0.04)] overflow-hidden flex flex-col">
          {/* TOP HEADER BAR (Mobile Only) */}
          <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-100 px-3.5 py-3 flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleBackNavigation}
              className="w-9 h-9 rounded-full flex items-center justify-center text-slate-800 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer shrink-0"
              aria-label="Go Back"
            >
              <ChevronLeft size={22} className="stroke-[2.2]" />
            </button>
            <h1 className="text-[16px] font-bold tracking-tight text-slate-900 truncate">
              {getSubTitle()}
            </h1>
          </header>

          {/* BODY CONTAINER */}
          <div className="p-4 sm:p-5 lg:p-6 flex-1 space-y-4">
            {['notifications', 'privacy-blocked', 'change-phone', 'manage-pause', 'manage-delete'].includes(activeTab) && (
              <div className="hidden lg:flex items-center pb-2 border-b border-slate-100">
                <button
                  type="button"
                  onClick={handleBackNavigation}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E21E5B] hover:underline cursor-pointer"
                >
                  <ChevronLeft size={15} />
                  <span>
                    Back to {activeTab === 'privacy-blocked' ? 'Privacy & Safety' : 'Account & Preferences'}
                  </span>
                </button>
              </div>
            )}
          {/* Inline Green Confirmation Note */}
          <AnimatePresence>
            {statusNote && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="rounded-xl bg-[#EAF9F0] border border-[#CDEED9] px-4 py-2.5 text-[13px] font-medium text-[#157347] flex items-center gap-2"
              >
                <CheckCircle2 size={15} className="shrink-0" />
                <span>{statusNote}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ============================================================ */}
          {/* 1. MAIN ACCOUNT & PREFERENCES HUB                            */}
          {/* ============================================================ */}
          {activeTab === 'menu' && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
              {isAccountPaused && (
                <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200/80 space-y-2.5">
                  <div className="flex items-center gap-2 text-amber-800">
                    <PauseCircle size={18} className="text-amber-600 shrink-0" />
                    <h3 className="font-bold text-xs uppercase tracking-wide">
                      Profile Visibility Paused
                    </h3>
                  </div>
                  <p className="text-xs text-amber-700 leading-relaxed">
                    Your profile is currently hidden from discovery. Tap below to appear in matches again.
                  </p>
                  <button
                    type="button"
                    onClick={handleReactivateAccount}
                    disabled={pausingLoading}
                    className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl cursor-pointer inline-flex items-center gap-1.5"
                  >
                    {pausingLoading ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                    <span>Resume Profile Now</span>
                  </button>
                </div>
              )}

              {/* DESIGN 4: TWO GROUPED iOS CARDS (Monochrome Slate Circles) */}
              <div className="space-y-4">
                <div>
                  <p className="text-[10.5px] font-extrabold uppercase tracking-[0.09em] text-slate-400 pl-3 pb-2">
                    Preferences &amp; Safety
                  </p>
                  <div className="bg-white rounded-[20px] border border-slate-200/75 shadow-[0_4px_16px_rgba(15,23,42,0.03)] divide-y divide-slate-100 overflow-hidden">
                    {[
                      {
                        icon: Bell,
                        title: 'Alert & Reminder Controls',
                        sub: 'Push, email & daily match notifications',
                        action: () => setActiveTab('notifications'),
                      },
                      {
                        icon: Shield,
                        title: 'Privacy & Safety',
                        sub: `Photo: ${displayPhotoPrivacyLabel}`,
                        action: () => setActiveTab('privacy'),
                      },
                      {
                        icon: SlidersHorizontal,
                        title: 'Ideal Partner Criteria',
                        sub: 'Age, sect, education & location preferences',
                        action: () => setActiveTab('preferences'),
                      },
                    ].map((row) => {
                      const Icon = row.icon;
                      return (
                        <button
                          key={row.title}
                          type="button"
                          onClick={row.action}
                          className="w-full px-3.5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors cursor-pointer group text-left"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="w-[38px] h-[38px] rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[#0F172A] flex items-center justify-center shrink-0">
                              <Icon size={17} />
                            </div>
                            <div className="min-w-0">
                              <span className="text-[14px] font-bold text-[#0F172A] block truncate">
                                {row.title}
                              </span>
                              <span className="text-[11.5px] text-slate-500 font-medium block truncate mt-0.5">
                                {row.sub}
                              </span>
                            </div>
                          </div>
                          <ChevronRight size={16} className="text-slate-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-[10.5px] font-extrabold uppercase tracking-[0.09em] text-slate-400 pl-3 pb-2">
                    Trust, Billing &amp; Account
                  </p>
                  <div className="bg-white rounded-[20px] border border-slate-200/75 shadow-[0_4px_16px_rgba(15,23,42,0.03)] divide-y divide-slate-100 overflow-hidden">
                    {[
                      {
                        icon: ShieldCheck,
                        title: 'Identity & Trust Badge',
                        sub: 'Verify with selfie or Govt ID',
                        action: () => router.push('/dashboard/verification'),
                      },
                      {
                        icon: CreditCard,
                        title: 'Billing & Receipts',
                        sub: 'Active plan & payment receipts',
                        action: () => router.push('/dashboard/payment-info'),
                      },
                      {
                        icon: Power,
                        title: 'Account Status & Exit',
                        sub: 'Pause visibility or close account',
                        action: () => setActiveTab('manage'),
                      },
                    ].map((row) => {
                      const Icon = row.icon;
                      return (
                        <button
                          key={row.title}
                          type="button"
                          onClick={row.action}
                          className="w-full px-3.5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors cursor-pointer group text-left"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="w-[38px] h-[38px] rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[#0F172A] flex items-center justify-center shrink-0">
                              <Icon size={17} />
                            </div>
                            <div className="min-w-0">
                              <span className="text-[14px] font-bold text-[#0F172A] block truncate">
                                {row.title}
                              </span>
                              <span className="text-[11.5px] text-slate-500 font-medium block truncate mt-0.5">
                                {row.sub}
                              </span>
                            </div>
                          </div>
                          <ChevronRight size={16} className="text-slate-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await confirmLogout();
                        if (ok) handleLogout();
                      }}
                      className="w-full px-3.5 py-3.5 flex items-center justify-between gap-3 hover:bg-rose-50/40 transition-colors cursor-pointer group text-left"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-[38px] h-[38px] rounded-full bg-[#FFF1F2] border border-[#FECDD3] text-[#E11D48] flex items-center justify-center shrink-0">
                          <LogOut size={17} />
                        </div>
                        <div className="min-w-0">
                          <span className="text-[14px] font-bold text-[#E11D48] block truncate">Sign Out</span>
                          <span className="text-[11.5px] text-slate-500 font-medium block truncate mt-0.5">Log out from this browser</span>
                        </div>
                      </div>
                      <ChevronRight size={16} className="text-rose-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ============================================================ */}
          {/* 2. PRIVACY & SAFETY HUB (DESIGN 4: TWO GROUPED iOS CARDS)    */}
          {/* ============================================================ */}
          {activeTab === 'privacy' && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <div>
                <p className="text-[10.5px] font-extrabold uppercase tracking-[0.09em] text-slate-400 pl-3 pb-2">
                  Media &amp; Communication
                </p>
                <div className="bg-white rounded-[20px] border border-slate-200/75 shadow-[0_4px_16px_rgba(15,23,42,0.03)] divide-y divide-slate-100 overflow-hidden">
                  {[
                    {
                      icon: Camera,
                      title: 'Photo Visibility Control',
                      sub: `Active: ${displayPhotoPrivacyLabel}`,
                      action: () => setActiveTab('privacy-photo'),
                    },
                    {
                      icon: Video,
                      title: 'Video Call Privacy',
                      sub:
                        callPrivacy === 'DISABLED'
                          ? 'Video Calls & Call Requests Disabled'
                          : 'Allow HD Video Calls (Approved Matches)',
                      action: () => setActiveTab('privacy-calls'),
                    },
                    {
                      icon: Phone,
                      title: 'Number Access Rules',
                      sub:
                        NUMBER_ACCESS_RULES.find((r) => r.id === numberAccessRule)?.title ||
                        'Control who can unlock your phone',
                      action: () => setActiveTab('privacy-contact'),
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.title}
                        type="button"
                        onClick={item.action}
                        className="w-full px-3.5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors cursor-pointer group text-left"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-[38px] h-[38px] rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[#0F172A] flex items-center justify-center shrink-0">
                            <Icon size={17} />
                          </div>
                          <div className="min-w-0">
                            <span className="text-[14px] font-bold text-[#0F172A] block truncate">
                              {item.title}
                            </span>
                            <span className="text-[11.5px] text-slate-500 font-medium block truncate mt-0.5">
                              {item.sub}
                            </span>
                          </div>
                        </div>
                        <ChevronRight size={16} className="text-slate-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-[10.5px] font-extrabold uppercase tracking-[0.09em] text-slate-400 pl-3 pb-2">
                  Visibility &amp; Restrictions
                </p>
                <div className="bg-white rounded-[20px] border border-slate-200/75 shadow-[0_4px_16px_rgba(15,23,42,0.03)] divide-y divide-slate-100 overflow-hidden">
                  {[
                    {
                      icon: EyeOff,
                      title: 'Discovery & Profile Shield',
                      sub: isAccountPaused ? 'Profile currently hidden' : 'Stealth browse & family guard',
                      action: () => setActiveTab('privacy-shield'),
                    },
                    {
                      icon: Filter,
                      title: 'Incoming Interest Filters',
                      sub:
                        activeFiltersCount > 0
                          ? `${activeFiltersCount} criteria filters active`
                          : 'Screen incoming proposals by criteria',
                      action: () => setActiveTab('privacy-filters'),
                    },
                    {
                      icon: UserX,
                      title: 'Restricted Members',
                      sub:
                        blockedUsers.length > 0
                          ? `${blockedUsers.length} member${blockedUsers.length > 1 ? 's' : ''} restricted`
                          : 'Manage members you have blocked',
                      action: () => setActiveTab('privacy-blocked'),
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.title}
                        type="button"
                        onClick={item.action}
                        className="w-full px-3.5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors cursor-pointer group text-left"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-[38px] h-[38px] rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[#0F172A] flex items-center justify-center shrink-0">
                            <Icon size={17} />
                          </div>
                          <div className="min-w-0">
                            <span className="text-[14px] font-bold text-[#0F172A] block truncate">
                              {item.title}
                            </span>
                            <span className="text-[11.5px] text-slate-500 font-medium block truncate mt-0.5">
                              {item.sub}
                            </span>
                          </div>
                        </div>
                        <ChevronRight size={16} className="text-slate-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-start gap-2.5">
                <Lock size={15} className="text-[#E11D48] shrink-0 mt-0.5" />
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  All Nikah Qubool privacy controls take effect immediately across search, discovery cards, and member profiles.
                </p>
              </div>
            </motion.div>
          )}

          {/* 2A. PHOTO VISIBILITY CONTROL (100% DYNAMIC MASTER OPTIONS) */}
          {activeTab === 'privacy-photo' && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              {!hasUserPhoto ? (
                <div className="bg-white rounded-2xl p-6 border border-slate-200/80 text-center space-y-3">
                  <div className="w-12 h-12 rounded-full bg-rose-50 text-[#d91b5c] flex items-center justify-center mx-auto">
                    <Camera size={22} />
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">Upload a Photo First</h4>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                    Add at least one photo in your Gallery to customize who can see your pictures.
                  </p>
                  <button
                    type="button"
                    onClick={() => router.push('/dashboard/gallery')}
                    className="py-2.5 px-6 rounded-full bg-[#d91b5c] hover:bg-[#b8164d] text-white font-bold text-xs cursor-pointer transition"
                  >
                    Open Photo Gallery
                  </button>
                </div>
              ) : (
                <>
                  <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
                    {dynamicPhotoPrivacyOptions.map((opt) => {
                      const isSelected = normalizePrivacyKey(opt.value) === currentPhotoPrivacyKey;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={savingPhotoPrivacy}
                          onClick={() => handleSelectPhotoPrivacy(opt.value)}
                          className="w-full px-4 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors cursor-pointer disabled:opacity-60"
                        >
                          <div className="space-y-0.5 pr-2">
                            <span
                              className={`text-[14px] block ${
                                isSelected ? 'font-bold text-slate-900' : 'font-medium text-slate-700'
                              }`}
                            >
                              {opt.value}
                            </span>
                            <span className="text-[11px] text-slate-400 font-medium block leading-snug">
                              {opt.desc}
                            </span>
                          </div>
                          {savingPhotoPrivacy && isSelected ? (
                            <Loader2 size={18} className="animate-spin text-[#d91b5c] shrink-0" />
                          ) : (
                            <RadioCircle selected={isSelected} />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (typeof window !== 'undefined') {
                        sessionStorage.setItem('gallery_return_url', '/dashboard/settings?tab=privacy-photo');
                      }
                      router.push('/dashboard/gallery');
                    }}
                    className="w-full py-3 rounded-xl bg-[#FFF1F5] hover:bg-[#FFE3EC] text-[#d91b5c] font-bold text-xs transition cursor-pointer"
                  >
                    Manage Uploaded Photos in Gallery
                  </button>
                </>
              )}
            </motion.div>
          )}

          {/* 2A-2. VIDEO CALL PRIVACY (2 CLEAN MODES — SYNCED WITH DB) */}
          {activeTab === 'privacy-calls' && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
                {(
                  [
                    {
                      id: 'VIDEO_ONLY' as CallPrivacyMode,
                      title: 'Allow Video Calls (With Permission)',
                      desc: 'Matches must send a Video Call Request first. Calls connect only after you approve.',
                    },
                    {
                      id: 'DISABLED' as CallPrivacyMode,
                      title: 'Disable Video Calls',
                      desc: 'No one can video call you or send a Video Call Permission Request.',
                    },
                  ]
                ).map((opt) => {
                  const normalizedPriv = callPrivacy === 'DISABLED' ? 'DISABLED' : 'VIDEO_ONLY';
                  const isSelected = normalizedPriv === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectCallPrivacy(opt.id)}
                      className="w-full px-4 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
                    >
                      <div className="space-y-0.5 pr-2">
                        <span className={`text-[14px] block ${isSelected ? 'font-bold text-slate-900' : 'font-medium text-slate-700'}`}>
                          {opt.title}
                        </span>
                        <span className="text-[11px] text-slate-400 font-medium block leading-snug">
                          {opt.desc}
                        </span>
                      </div>
                      {savingCallPrivacy && isSelected ? (
                        <Loader2 size={18} className="animate-spin text-[#d91b5c] shrink-0" />
                      ) : (
                        <RadioCircle selected={isSelected} />
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-start gap-2.5">
                <Lock size={15} className="text-[#d91b5c] shrink-0 mt-0.5" />
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Even when calls are enabled, members must always send a Call Permission Request first — nobody can ring you unexpectedly.
                </p>
              </div>
            </motion.div>
          )}

          {/* 2B. NUMBER ACCESS RULES */}
          {activeTab === 'privacy-contact' && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
                {NUMBER_ACCESS_RULES.map((rule) => {
                  const isSelected = numberAccessRule === rule.id;
                  return (
                    <button
                      key={rule.id}
                      type="button"
                      onClick={() => handleSelectNumberRule(rule.id)}
                      className="w-full px-4 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
                    >
                      <div className="space-y-0.5 pr-2">
                        <span
                          className={`text-[14px] block ${
                            isSelected ? 'font-bold text-slate-900' : 'font-medium text-slate-700'
                          }`}
                        >
                          {rule.title}
                        </span>
                        <span className="text-[11px] text-slate-400 font-medium block leading-snug">
                          {rule.desc}
                        </span>
                      </div>
                      <RadioCircle selected={isSelected} />
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* 2C. DISCOVERY & PROFILE SHIELD */}
          {activeTab === 'privacy-shield' && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
                <div className="px-4 py-4 flex items-center justify-between gap-3">
                  <div className="space-y-0.5 pr-2">
                    <span className="text-[14px] font-semibold text-slate-900 block">
                      Stealth Browse Mode
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium block leading-snug">
                      Hide your online dot & recent active status while exploring profiles.
                    </span>
                  </div>
                  <CleanSwitch
                    checked={shieldPrefs.stealthBrowse}
                    onChange={(v) => handleToggleShield('stealthBrowse', v)}
                  />
                </div>

                <div className="px-4 py-4 flex items-center justify-between gap-3">
                  <div className="space-y-0.5 pr-2">
                    <span className="text-[14px] font-semibold text-slate-900 block">
                      Members-Only Profile View
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium block leading-snug">
                      Only registered Nikah Qubool members can view your full biodata.
                    </span>
                  </div>
                  <CleanSwitch
                    checked={shieldPrefs.membersOnlyView}
                    onChange={(v) => handleToggleShield('membersOnlyView', v)}
                  />
                </div>

                <div className="px-4 py-4 flex items-center justify-between gap-3">
                  <div className="space-y-0.5 pr-2">
                    <span className="text-[14px] font-semibold text-slate-900 block">
                      Family Names Guard
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium block leading-snug">
                      Keep parent names masked until a proposal is mutually connected.
                    </span>
                  </div>
                  <CleanSwitch
                    checked={shieldPrefs.maskFamilyNames}
                    onChange={(v) => handleToggleShield('maskFamilyNames', v)}
                  />
                </div>

                <div className="px-4 py-4 flex items-center justify-between gap-3">
                  <div className="space-y-0.5 pr-2">
                    <span className="text-[14px] font-semibold text-slate-900 block">
                      Temporarily Hide My Profile
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium block leading-snug">
                      Pause your profile from all searches & match suggestions.
                    </span>
                  </div>
                  <CleanSwitch
                    checked={isAccountPaused}
                    disabled={pausingLoading}
                    onChange={(val) => {
                      if (val) {
                        setActiveTab('manage-pause');
                      } else {
                        handleReactivateAccount();
                      }
                    }}
                  />
                </div>
              </div>
            </motion.div>
          )}

          {/* 2D. INCOMING INTEREST FILTERS */}
          {activeTab === 'privacy-filters' && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
                <div className="px-4 pt-4 pb-3 border-b border-slate-100 space-y-2">
                  <p className="text-[12px] text-slate-500 leading-relaxed">
                    Enable strict screening so only members matching your saved Ideal Partner Criteria can message or contact you directly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowFilterInfo((p) => !p)}
                    className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#d91b5c] cursor-pointer hover:underline"
                  >
                    <Info size={14} />
                    <span>How screening works</span>
                  </button>
                  {showFilterInfo && (
                    <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-100 text-[11px] text-slate-600 leading-relaxed">
                      Turn on any criteria below. Your saved values from <strong>Ideal Partner Criteria</strong> will be used to prioritize relevant proposals and filter out mismatches.
                    </div>
                  )}
                </div>

                <div className="divide-y divide-slate-100">
                  {INCOMING_FILTER_ITEMS.map((item) => (
                    <div
                      key={item.key}
                      className="px-4 py-3.5 flex items-center justify-between gap-3"
                    >
                      <span className="text-[14px] font-medium text-slate-800">{item.label}</span>
                      <CleanSwitch
                        checked={Boolean(incomingFilters[item.key])}
                        onChange={(v) => handleToggleIncomingFilter(item.key, v)}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('preferences')}
                className="w-full py-3 rounded-xl bg-[#FFF1F5] hover:bg-[#FFE3EC] text-[#d91b5c] font-bold text-xs transition cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <SlidersHorizontal size={14} />
                <span>Customize Ideal Partner Criteria Values</span>
              </button>
            </motion.div>
          )}

          {/* 2E. RESTRICTED (BLOCKED) MEMBERS — RICH PHOTO CARDS */}
          {activeTab === 'privacy-blocked' && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-3.5">
              {loadingBlockedUsers ? (
                <div className="space-y-3">
                  {[1, 2].map((i) => (
                    <div key={i} className="w-full aspect-[4/3.6] rounded-2xl shimmer-luxury border border-slate-100" />
                  ))}
                </div>
              ) : blockedUsers.length === 0 ? (
                <div className="bg-white rounded-2xl p-8 border border-slate-200/80 text-center space-y-2.5">
                  <div className="w-12 h-12 bg-rose-50 text-[#d91b5c] rounded-full flex items-center justify-center mx-auto">
                    <UserX size={22} />
                  </div>
                  <h4 className="font-bold text-sm text-slate-900">No Restricted Members</h4>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                    Members you block from profiles or chats will appear here so you can manage or restore them anytime.
                  </p>
                </div>
              ) : (
                <>
                  <p className="text-xs font-bold text-slate-500 px-0.5">
                    {blockedUsers.length} {blockedUsers.length === 1 ? 'Profile' : 'Profiles'}
                  </p>

                  <div className="space-y-3.5">
                    {blockedUsers.map((user) => {
                      const uId = Number(user.userId ?? user.UserId);
                      const uName = user.fullName ?? user.FullName ?? `Member #${uId}`;
                      const rawPhoto = user.photoUrl ?? user.PhotoUrl;
                      const uPhoto = rawPhoto ? getOptimizedImageUrl(rawPhoto, uId, user.gender) : '';
                      const age = calcAgeFromDob(user.dateOfBirth ?? user.DateOfBirth);
                      const blockedOnRaw = user.blockedOn ?? user.BlockedOn;
                      const blockedDate = blockedOnRaw ? formatISTDate(blockedOnRaw) : '';
                      const isUnblocking = unblockingUserId === uId;

                      return (
                        <div
                          key={uId}
                          className="relative w-full aspect-[4/3.8] rounded-2xl overflow-hidden bg-slate-900 shadow-sm border border-slate-200/70"
                        >
                          {uPhoto ? (
                            <img
                              src={uPhoto}
                              alt={uName}
                              className="w-full h-full object-cover object-top"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = DEFAULT_FEMALE_AVATAR;
                              }}
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center text-white text-4xl font-bold">
                              {uName.charAt(0).toUpperCase()}
                            </div>
                          )}

                          {/* Bottom dark gradient overlay with Name + Unblock Pill */}
                          <div className="absolute inset-x-0 bottom-0 p-4 pt-16 bg-gradient-to-t from-black/85 via-black/45 to-transparent flex items-end justify-between gap-3">
                            <div className="min-w-0 text-white">
                              <h4 className="text-[16px] font-bold leading-tight truncate">
                                {uName}
                                {age ? `, ${age}` : ''}
                              </h4>
                              <p className="text-[11px] text-white/80 font-medium mt-0.5 truncate">
                                {blockedDate ? `Restricted on ${blockedDate}` : 'Restricted Member'}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleUnblockUser(uId)}
                              disabled={isUnblocking}
                              className="px-4 py-2 rounded-full bg-white hover:bg-rose-50 text-slate-900 hover:text-[#d91b5c] text-xs font-bold shadow-md transition active:scale-95 cursor-pointer disabled:opacity-60 shrink-0 inline-flex items-center gap-1.5"
                            >
                              {isUnblocking && <Loader2 size={13} className="animate-spin text-[#d91b5c]" />}
                              <span>Unblock</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </motion.div>
          )}

          {/* ============================================================ */}
          {/* 3. ALERT & REMINDER CONTROLS                                 */}
          {/* ============================================================ */}
          {activeTab === 'notifications' && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
                {[
                  {
                    title: 'Proposal & Interest Emails',
                    desc: 'Receive email alerts for new interests and accepted proposals.',
                    val: emailNotif,
                    set: setEmailNotif,
                  },
                  {
                    title: 'Instant Chat & Activity Push',
                    desc: 'Real-time alerts when someone messages you or views your profile.',
                    val: appNotif,
                    set: setAppNotif,
                  },
                  {
                    title: 'Curated Daily Matches',
                    desc: 'Daily highlights tailored to your religious & family criteria.',
                    val: matchAlerts,
                    set: setMatchAlerts,
                  },
                  {
                    title: 'In-App Notification Sound',
                    desc: 'Play a subtle chime when new messages arrive.',
                    val: soundAlerts,
                    set: setSoundAlerts,
                  },
                ].map((row) => (
                  <div key={row.title} className="px-4 py-4 flex items-center justify-between gap-3">
                    <div className="space-y-0.5 pr-2">
                      <span className="text-[14px] font-semibold text-slate-900 block">
                        {row.title}
                      </span>
                      <span className="text-[11px] text-slate-400 font-medium block leading-snug">
                        {row.desc}
                      </span>
                    </div>
                    <CleanSwitch checked={row.val} onChange={row.set} />
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={handleSaveNotifications}
                disabled={loading}
                className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#E21E5B] to-[#C2185B] text-white font-bold text-sm shadow-md hover:opacity-95 active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2 transition"
              >
                {loading ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                <span>Save Alert Controls</span>
              </button>
            </motion.div>
          )}

          {/* ============================================================ */}
          {/* 4. IDEAL PARTNER CRITERIA (PURE-WHITE SINGLE-LAYER LIST)     */}
          {/* ============================================================ */}
          {/* DESIGN 5: ROYAL PEARL CONCIERGE PARTNER PREFERENCES */}
          {activeTab === 'preferences' && (() => {
            const prefSections = [
              { title: 'Basics & Physical', ids: ['age', 'height', 'maritalStatus'] },
              { title: 'Education & Career', ids: ['education', 'occupation'] },
              { title: 'Faith & Community', ids: ['motherTongue', 'sect', 'caste', 'namaz', 'hijab'] },
              { title: 'Preferred Location', ids: ['country', 'state', 'city'] },
            ];
            const isSetRow = (id: string) => {
              const s = getSummaryText(id);
              return Boolean(s && s !== 'Not set' && s !== 'Open to all' && !s.startsWith('Select '));
            };
            const setCount = PREFERENCE_ROWS.filter((r) => isSetRow(r.id)).length;

            return (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                {/* Concierge Status Summary Strip */}
                <div className="bg-white rounded-[18px] border border-slate-200/80 px-4 py-3 flex items-center justify-between gap-3 shadow-[0_3px_12px_rgba(15,23,42,0.025)]">
                  <div className="min-w-0">
                    <p className="text-[13px] font-extrabold text-[#0F172A]">
                      {setCount > 0 ? 'Custom Match Criteria Active' : 'Open to All Matches'}
                    </p>
                    <p className="text-[11px] font-medium text-slate-500 mt-0.5">
                      {setCount > 0 ? 'Tap any criterion below to refine' : 'Set any preference to tailor matches'}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border shrink-0 ${
                      setCount > 0
                        ? 'bg-[#FFF1F2] text-[#E11D48] border-[#FECDD3]'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                  >
                    {setCount}/{PREFERENCE_ROWS.length} set
                  </span>
                </div>

                {prefSections.map((sec) => {
                  const rows = sec.ids
                    .map((id) => PREFERENCE_ROWS.find((r) => r.id === id))
                    .filter(Boolean) as typeof PREFERENCE_ROWS;
                  if (rows.length === 0) return null;
                  return (
                    <div key={sec.title}>
                      <p className="text-[10.5px] font-extrabold uppercase tracking-[0.09em] text-slate-400 pl-3 pb-2">
                        {sec.title}
                      </p>
                      <div className="bg-white rounded-[20px] border border-slate-200/75 shadow-[0_4px_16px_rgba(15,23,42,0.03)] divide-y divide-slate-100 overflow-hidden">
                        {rows.map((row) => {
                          const summary = getSummaryText(row.id);
                          const isSet = isSetRow(row.id);
                          return (
                            <div
                              key={row.id}
                              onClick={() => {
                                if (row.id === 'state' && !(prefData.countryIds?.length > 0)) {
                                  toast.info('Please select a country first.', { id: 'nq-toast' });
                                  return;
                                }
                                if (row.id === 'city' && !(prefData.countryIds?.length > 0)) {
                                  toast.info('Please select a country and state first.', { id: 'nq-toast' });
                                  return;
                                }
                                if (row.id === 'city' && !(prefData.stateIds?.length > 0)) {
                                  toast.info('Please select a state first.', { id: 'nq-toast' });
                                  return;
                                }
                                setSheetSearch('');
                                setActiveSheet(row.id);
                              }}
                              className={`flex items-center justify-between px-3.5 py-3.5 cursor-pointer hover:bg-[#FCFBFD] transition-colors group border-l-[3px] ${
                                isSet ? 'border-l-[#E11D48]' : 'border-l-transparent'
                              }`}
                            >
                              <div className="min-w-0 pr-3">
                                <span className="text-[14px] font-bold text-[#0F172A] block leading-snug">
                                  {row.label}
                                </span>
                                <span
                                  className={`text-[11.5px] block truncate mt-0.5 ${
                                    isSet
                                      ? 'font-semibold text-slate-600'
                                      : 'font-medium italic text-slate-400'
                                  }`}
                                >
                                  {summary}
                                </span>
                              </div>
                              <ChevronRight
                                size={16}
                                className="text-slate-300 group-hover:translate-x-0.5 transition-transform shrink-0"
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            );
          })()}

          {/* ============================================================ */}
          {/* 5. UPDATE MOBILE NUMBER (LIVE OTP + API FLOW)                */}
          {/* ============================================================ */}
          {activeTab === 'change-phone' && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                    Current Registered Number
                  </span>
                  <p className="text-base font-bold text-slate-900">
                    {currentPhone || 'Not available'}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    New Mobile Number (10 digits)
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-600">
                      +91
                    </span>
                    <input
                      type="tel"
                      maxLength={10}
                      value={newMobileInput}
                      onChange={(e) => setNewMobileInput(e.target.value.replace(/\D/g, ''))}
                      placeholder="Enter 10-digit number"
                      disabled={otpSentStage}
                      className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-900 outline-none focus:border-[#d91b5c] disabled:opacity-60"
                    />
                  </div>
                </div>

                {otpSentStage && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">
                      Enter Verification OTP
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      value={mobileOtpInput}
                      onChange={(e) => setMobileOtpInput(e.target.value.replace(/\D/g, ''))}
                      placeholder="6-digit OTP"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold tracking-widest text-center text-slate-900 outline-none focus:border-[#d91b5c]"
                    />
                  </div>
                )}

                {!otpSentStage ? (
                  <button
                    type="button"
                    onClick={handleSendMobileOtp}
                    disabled={sendingOtp || newMobileInput.length !== 10}
                    className="w-full py-3 rounded-full bg-gradient-to-r from-[#E21E5B] to-[#C2185B] text-white font-bold text-sm shadow-sm cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-2"
                  >
                    {sendingOtp && <Loader2 size={15} className="animate-spin" />}
                    <span>Send Verification OTP</span>
                  </button>
                ) : (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={handleConfirmChangeMobile}
                      disabled={updatingMobile || mobileOtpInput.length < 4}
                      className="w-full py-3 rounded-full bg-gradient-to-r from-[#E21E5B] to-[#C2185B] text-white font-bold text-sm shadow-sm cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-2"
                    >
                      {updatingMobile && <Loader2 size={15} className="animate-spin" />}
                      <span>Verify & Update Number</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOtpSentStage(false);
                        setMobileOtpInput('');
                      }}
                      className="w-full py-2 text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      Change entered number
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* ============================================================ */}
          {/* 6. ACCOUNT STATUS & EXIT HUB                                 */}
          {/* ============================================================ */}
          {activeTab === 'manage' && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setActiveTab('manage-pause')}
                  className="w-full px-4 py-4 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors cursor-pointer text-left"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-semibold text-slate-900">
                        Take a Break (Pause Profile)
                      </span>
                      {isAccountPaused && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                          Paused
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400 font-medium block">
                      Hide your profile temporarily without losing chats or matches
                    </span>
                  </div>
                  <ChevronRight size={17} className="text-slate-400 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDeleteStep(1);
                    setDeleteConfirmedCheck(false);
                    setDeleteKeyword('');
                    setActiveTab('manage-delete');
                  }}
                  className="w-full px-4 py-4 flex items-center justify-between gap-3 hover:bg-rose-50/40 transition-colors cursor-pointer text-left"
                >
                  <div className="space-y-0.5">
                    <span className="text-[14px] font-semibold text-[#d91b5c] block">
                      Close Account Permanently
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium block">
                      Permanently erase your profile, gallery & messages
                    </span>
                  </div>
                  <ChevronRight size={17} className="text-slate-400 shrink-0" />
                </button>
              </div>

              {memberId && (
                <div className="flex items-center justify-center pt-1">
                  <button
                    type="button"
                    onClick={handleCopyMemberId}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-xs font-bold text-slate-700 cursor-pointer transition active:scale-95"
                  >
                    <span>
                      Nikah Qubool ID: <strong className="text-slate-900">{memberId}</strong>
                    </span>
                    {copiedId ? (
                      <Check size={14} className="text-emerald-600" />
                    ) : (
                      <Copy size={14} className="text-slate-500" />
                    )}
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {/* 6A. PAUSE PROFILE VISIBILITY SUB-VIEW */}
          {activeTab === 'manage-pause' && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-5 pt-2">
              <div className="text-center space-y-2 px-2">
                <div className="w-14 h-14 rounded-full bg-slate-100 text-slate-900 flex items-center justify-center mx-auto">
                  <Power size={28} strokeWidth={2.2} />
                </div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  {isAccountPaused ? 'Your Profile is Paused' : 'Take a Break from Discovery'}
                </h2>
                <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto">
                  {isAccountPaused
                    ? 'Your profile is hidden from searches and daily matches. You can resume anytime with one tap.'
                    : 'Your profile stays invisible to others while your photos, matches, and messages remain completely safe.'}
                </p>
              </div>

              {isAccountPaused ? (
                <button
                  type="button"
                  onClick={handleReactivateAccount}
                  disabled={pausingLoading}
                  className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#E21E5B] to-[#C2185B] text-white font-bold text-sm shadow-md cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  {pausingLoading && <Loader2 size={16} className="animate-spin" />}
                  <span>Resume My Profile</span>
                </button>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700 block">
                      How long would you like to pause?
                    </label>
                    <div className="space-y-2">
                      {PAUSE_DURATIONS.map((dur) => {
                        const active = selectedPauseDuration === dur;
                        return (
                          <button
                            key={dur}
                            type="button"
                            onClick={() => setSelectedPauseDuration(dur)}
                            className={`w-full px-4 py-3 rounded-xl border text-left text-[13px] transition cursor-pointer flex items-center justify-between ${
                              active
                                ? 'border-[#d91b5c] bg-rose-50/30 text-[#d91b5c] font-bold'
                                : 'border-slate-200 bg-white text-slate-700 font-medium hover:border-slate-300'
                            }`}
                          >
                            <span>{dur}</span>
                            {active && <Check size={15} className="text-[#d91b5c]" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">
                      Optional Note
                    </label>
                    <input
                      type="text"
                      value={pauseRemark}
                      onChange={(e) => setPauseRemark(e.target.value)}
                      placeholder="e.g., Busy with family events, Found a match..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:border-[#d91b5c]"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleConfirmPauseAccount}
                    disabled={pausingLoading}
                    className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#E21E5B] to-[#C2185B] text-white font-bold text-sm shadow-md hover:opacity-95 active:scale-[0.99] cursor-pointer inline-flex items-center justify-center gap-2 transition"
                  >
                    {pausingLoading && <Loader2 size={16} className="animate-spin" />}
                    <span>Confirm & Pause Profile</span>
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {/* 6B. CLOSE ACCOUNT PERMANENTLY SUB-VIEW */}
          {activeTab === 'manage-delete' && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-5 pt-2">
              {deleteStep === 1 ? (
                <div className="text-center space-y-5 px-2">
                  <div className="w-14 h-14 rounded-full bg-rose-50 text-slate-900 flex items-center justify-center mx-auto">
                    <Trash2 size={26} strokeWidth={2.2} />
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="text-lg font-extrabold text-slate-900">
                      Close your Nikah Qubool account?
                    </h2>
                    <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto">
                      Closing your account is permanent and removes all matches, chats, and photos. Consider taking a break to stay hidden instead.
                    </p>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setActiveTab('manage-pause')}
                      className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#E21E5B] to-[#C2185B] text-white font-bold text-sm shadow-md hover:opacity-95 cursor-pointer transition"
                    >
                      Take a Break Instead
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteStep(2)}
                      className="w-full py-3.5 rounded-full bg-white hover:bg-rose-50/60 border border-[#d91b5c] text-[#d91b5c] font-bold text-sm cursor-pointer transition"
                    >
                      Continue to Close Account
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5">
                    <AlertTriangle size={16} className="text-rose-600 shrink-0 mt-0.5" />
                    <p className="text-[11px] text-rose-800 leading-relaxed font-medium">
                      This cannot be undone. Your profile, gallery photos, proposal history, and chats will be permanently erased.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700 block">
                      Reason for leaving
                    </label>
                    {[
                      'Found my life partner on Nikah Qubool',
                      'Found a match through family / friends',
                      'Taking a long break from marriage search',
                      'Privacy or personal preference',
                      'Other reason',
                    ].map((reason) => (
                      <label
                        key={reason}
                        className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer text-xs font-semibold text-slate-800"
                      >
                        <input
                          type="radio"
                          name="deleteReason"
                          value={reason}
                          checked={deleteReason === reason}
                          onChange={(e) => setDeleteReason(e.target.value)}
                          className="accent-[#d91b5c]"
                        />
                        <span>{reason}</span>
                      </label>
                    ))}
                  </div>

                  <textarea
                    value={deleteRemark}
                    onChange={(e) => setDeleteRemark(e.target.value)}
                    placeholder="Optional feedback to help us improve..."
                    rows={2}
                    className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:border-[#d91b5c]"
                  />

                  <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={deleteConfirmedCheck}
                      onChange={(e) => setDeleteConfirmedCheck(e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-[#d91b5c]"
                    />
                    <span className="text-[11px] font-medium text-slate-600">
                      I understand this action is irreversible and all my data will be permanently deleted.
                    </span>
                  </label>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">
                      Type <span className="text-rose-600">DELETE</span> to confirm
                    </label>
                    <input
                      type="text"
                      value={deleteKeyword}
                      onChange={(e) => setDeleteKeyword(e.target.value)}
                      placeholder="Type DELETE"
                      className="w-full text-center tracking-widest font-bold uppercase p-3 bg-slate-50 border-2 border-rose-200 rounded-xl text-xs text-rose-700 focus:outline-none focus:border-rose-500"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={
                      !deleteConfirmedCheck ||
                      deleteKeyword.trim().toUpperCase() !== 'DELETE' ||
                      deletingLoading
                    }
                    onClick={handleConfirmDeleteAccount}
                    className="w-full py-3.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm cursor-pointer disabled:opacity-40 inline-flex items-center justify-center gap-2 transition"
                  >
                    {deletingLoading ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                    <span>Permanently Close Account</span>
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </div>
      </div>

      {/* PARTNER CRITERIA BOTTOM SHEET DIALOG */}
      <AnimatePresence>
        {activeSheet && (
          <div className="fixed inset-0 z-[10000] flex flex-col justify-end bg-black/60 backdrop-blur-xs">
            <div className="absolute inset-0 -z-10" onClick={() => setActiveSheet(null)} />

            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="flex justify-center mb-3 pointer-events-auto"
            >
              <button
                type="button"
                onClick={() => setActiveSheet(null)}
                className="w-11 h-11 bg-white rounded-full flex items-center justify-center text-slate-800 shadow-2xl hover:scale-105 active:scale-95 transition cursor-pointer"
                aria-label="Close"
              >
                <X size={20} strokeWidth={2.5} />
              </button>
            </motion.div>

            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="bg-white rounded-t-[32px] w-full max-w-lg mx-auto p-5 sm:p-6 shadow-2xl max-h-[82vh] flex flex-col relative z-10"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-base sm:text-lg font-bold text-slate-900 mb-3 shrink-0">
                {getSheetTitle(activeSheet)}
              </h3>
              <div className="flex-1 overflow-y-auto min-h-0 pr-1">{renderSheetContent()}</div>
              <div className="pt-3 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setActiveSheet(null);
                    handleSavePartnerPreferences();
                  }}
                  className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#E21E5B] to-[#C2185B] text-white font-bold text-sm tracking-wide shadow-md hover:opacity-95 active:scale-[0.99] transition cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>Done</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      </div>
    </DesktopAccountShell>
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white flex items-center justify-center">
          <Loader2 size={28} className="animate-spin text-[#d91b5c]" />
        </div>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}
