"use client";

import { ProfileStatusIcons, checkIsVerified, checkIsPremium } from '@/components/common/ProfileBadges';
import RoyalEmptyState from '@/components/common/RoyalEmptyState';

import SubscriptionModal from '@/components/dashboard/SubscriptionModal';
import { confirmWithdrawInterest, showActionFeedback } from '@/components/ConfirmActionSheet';
import { applyPersistedInteractions, saveShortlistState, saveInterestSentState, savePhotoRequestState } from '@/lib/interactionStore';

import { getClientSubscriptionStatus } from '@/lib/subscriptionUtils';
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { 
  ArrowLeft, MoreVertical, Info, GraduationCap, 
  Users, Moon, Sparkles, Heart, CheckCircle2, Lock, 
  Flag, Ban, Star, MessageCircle, Loader2, ChevronLeft, ChevronRight, Crown, Camera, Image as ImageIcon,
  MapPin, Briefcase, Calendar, User, UserX, ShieldCheck, Check, X, Maximize2,
  BookOpen, Home, HeartHandshake, Compass, Phone, Copy, Mail, Share2, Printer, Mic,
  Ruler, Globe, Wallet, Bookmark, ChevronDown, ChevronUp, RotateCcw
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast, Toaster } from 'sonner';
import { 
  fetchProfileDetailsApi, 
  viewContactDetailsApi, 
  handleInteractionApiCall, 
  blockUserApiCall, 
  reportUserApiCall, 
  formatLastSeen,
  fetchMasterDataApi,
  fetchMasterBundleApi,
  fetchStatesByCountriesApi,
  fetchCitiesByStatesApi
} from '@/lib/api';
import { 
  resolveMasterText, 
  resolveMultiMasterList, 
  formatHeightPreference, 
  formatAgePreference 
} from '@/lib/masterResolver';
import { getOptimizedImageUrl, getFallbackPhoto, DEFAULT_FEMALE_AVATAR } from '@/lib/imageUtils';
import { useSignalR } from '@/context/SignalRContext';
import IslamicBiodataModal from '@/components/dashboard/IslamicBiodataModal';
import CompatibilityScoreModal, { calculateCompatibilityScore } from '@/components/dashboard/CompatibilityScoreModal';
import { getAuthToken } from '@/lib/auth';

export default function ProfileDetailPage() {
  const router = useRouter();
  const { fetchBulkOnlineStatuses, resolvePresence, isConnected: isSignalRConnected } = useSignalR();
  const [profileData, setProfileData] = useState<any>(null);
  const [gallery, setGallery] = useState<any[]>([]);
  const [preferences, setPreferences] = useState<any>(null);
  const [masterCountries, setMasterCountries] = useState<any[]>([]);
  const [masterStates, setMasterStates] = useState<any[]>([]);
  const [masterCities, setMasterCities] = useState<any[]>([]);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('Fake / Impersonation Profile');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);

  useEffect(() => {
    fetchMasterBundleApi().then(bundle => {
      const countries = Array.isArray(bundle?.COUNTRIES) ? bundle.COUNTRIES : [];
      if (countries.length > 0) setMasterCountries(countries);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    const rawCountry = String(preferences?.preferredCountryID ?? preferences?.PreferredCountryID ?? preferences?.preferredCountry ?? preferences?.PreferredCountry ?? '').trim();
    const countryIds = rawCountry.split(',').map(s => Number(s.trim())).filter(n => n > 0);
    if (countryIds.length > 0) {
      fetchStatesByCountriesApi(countryIds).then(res => {
        if (Array.isArray(res) && res.length > 0) setMasterStates(res);
      }).catch(() => {});
    } else {
      fetchMasterDataApi('STATES').then(res => {
        if (Array.isArray(res) && res.length > 0) setMasterStates(res);
      }).catch(() => {});
    }
  }, [preferences?.preferredCountryID, preferences?.PreferredCountryID, preferences?.preferredCountry, preferences?.PreferredCountry]);

  useEffect(() => {
    const rawState = String(preferences?.preferredStateID ?? preferences?.PreferredStateID ?? preferences?.preferredState ?? preferences?.PreferredState ?? '').trim();
    const stateIds = rawState.split(',').map(s => Number(s.trim())).filter(n => n > 0);
    if (stateIds.length > 0) {
      fetchCitiesByStatesApi(stateIds).then(res => {
        if (Array.isArray(res) && res.length > 0) setMasterCities(res);
      }).catch(() => {});
    }
  }, [preferences?.preferredStateID, preferences?.PreferredStateID, preferences?.preferredState, preferences?.PreferredState]);

  // 🌟 Clean Human-Readable Partner Preferences & Expectations (Zero Numeric IDs)
  const expectationsNote = profileData?.partnerExpectations || profileData?.PartnerExpectations || preferences?.partnerExpectations;

  const prefAgeText = useMemo(() => {
    return formatAgePreference(preferences?.minAge, preferences?.maxAge);
  }, [preferences?.minAge, preferences?.maxAge]);

  const prefHeightText = useMemo(() => {
    return formatHeightPreference(preferences?.minHeight, preferences?.maxHeight);
  }, [preferences?.minHeight, preferences?.maxHeight]);

  const prefMaritalStatusList = useMemo(() => {
    return resolveMultiMasterList('MARITAL_STATUS', preferences?.preferredMaritalStatus || preferences?.maritalStatus);
  }, [preferences?.preferredMaritalStatus, preferences?.maritalStatus]);

  const prefSectList = useMemo(() => {
    return resolveMultiMasterList('SECTS', preferences?.preferredSect || preferences?.sect);
  }, [preferences?.preferredSect, preferences?.sect]);

  const prefCasteList = useMemo(() => {
    return resolveMultiMasterList('CASTES', preferences?.preferredCaste || preferences?.caste);
  }, [preferences?.preferredCaste, preferences?.caste]);

  const prefEducationList = useMemo(() => {
    return resolveMultiMasterList('EDUCATIONS', preferences?.preferredEducation || preferences?.education);
  }, [preferences?.preferredEducation, preferences?.education]);

  const prefOccupationList = useMemo(() => {
    return resolveMultiMasterList('OCCUPATIONS', preferences?.preferredOccupation || preferences?.occupation || preferences?.profession);
  }, [preferences?.preferredOccupation, preferences?.occupation, preferences?.profession]);

  const prefMotherTongueList = useMemo(() => {
    return resolveMultiMasterList('MOTHER_TONGUES', preferences?.preferredMotherTongue || preferences?.motherTongue || preferences?.languageIds);
  }, [preferences?.preferredMotherTongue, preferences?.motherTongue, preferences?.languageIds]);

  const prefNamazList = useMemo(() => {
    return resolveMultiMasterList('NAMAZ_HABITS', preferences?.preferredNamazHabit || preferences?.namazHabit);
  }, [preferences?.preferredNamazHabit, preferences?.namazHabit]);

  const prefHijabBeardList = useMemo(() => {
    return resolveMultiMasterList('HIJAB_BEARD', preferences?.preferredHijabOrBeard || preferences?.hijabOrBeard);
  }, [preferences?.preferredHijabOrBeard, preferences?.hijabOrBeard]);

  const { prefCountryText, prefStateText, prefCityText, prefLocationText } = useMemo(() => {
    const resolveMultiLoc = (rawIds: any, rawName: any, list: any[], fallbackType?: string): string => {
      const cleanName = String(rawName ?? '').trim();
      if (cleanName && !/^\d+(\s*,\s*\d+)*$/.test(cleanName)) {
        return cleanName;
      }
      const raw = String(rawIds ?? '').trim();
      if (!raw || raw.toLowerCase() === 'any' || raw.toLowerCase() === 'open to all') return '';
      const tokens = raw.split(',').map(s => s.trim()).filter(Boolean);
      const resolved: string[] = [];
      for (const tok of tokens) {
        if (/^\d+$/.test(tok)) {
          const num = Number(tok);
          const match = list.find(m => Number(m?.id ?? m?.Id ?? m?.ID) === num);
          if (match) {
            const label = String(match.value || match.name || match.Name || '').trim();
            if (label && !resolved.includes(label)) resolved.push(label);
          } else if (fallbackType) {
            const fb = resolveMasterText(fallbackType, tok, list);
            if (fb && !/^\d+$/.test(fb) && !resolved.includes(fb)) resolved.push(fb);
          }
        } else if (!resolved.includes(tok)) {
          resolved.push(tok);
        }
      }
      return resolved.join(', ');
    };

    const countryText = resolveMultiLoc(
      preferences?.preferredCountryID ?? preferences?.PreferredCountryID ?? preferences?.preferredCountry ?? preferences?.PreferredCountry,
      preferences?.preferredCountryName ?? preferences?.PreferredCountryName ?? preferences?.countryName,
      masterCountries
    );
    const stateText = resolveMultiLoc(
      preferences?.preferredStateID ?? preferences?.PreferredStateID ?? preferences?.preferredState ?? preferences?.PreferredState,
      preferences?.preferredStateName ?? preferences?.PreferredStateName ?? preferences?.stateName,
      masterStates,
      'STATES'
    );
    const cityText = resolveMultiLoc(
      preferences?.preferredCityID ?? preferences?.PreferredCityID ?? preferences?.preferredCity ?? preferences?.PreferredCity,
      preferences?.preferredCityName ?? preferences?.PreferredCityName ?? preferences?.cityName,
      masterCities,
      'CITIES'
    );

    const combined = [cityText, stateText, countryText].filter(Boolean).join(' • ');
    return {
      prefCountryText: countryText,
      prefStateText: stateText,
      prefCityText: cityText,
      prefLocationText: combined,
    };
  }, [preferences, masterCountries, masterStates, masterCities]);

  const hasAnyPreference = Boolean(
    expectationsNote ||
    prefAgeText ||
    prefHeightText ||
    prefMaritalStatusList.length > 0 ||
    prefSectList.length > 0 ||
    prefCasteList.length > 0 ||
    prefEducationList.length > 0 ||
    prefOccupationList.length > 0 ||
    prefLocationText ||
    prefMotherTongueList.length > 0 ||
    prefNamazList.length > 0 ||
    prefHijabBeardList.length > 0
  );
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const urlId = Number(urlParams.get('userId') || urlParams.get('id') || urlParams.get('targetUserId') || 0);
      const preview = sessionStorage.getItem("viewing_profile_target") || localStorage.getItem("viewing_profile_target");
      if (preview) {
        const parsed = JSON.parse(preview);
        const parsedId = Number(parsed.userId || parsed.UserId || parsed.targetUserId || 0);
        if (!urlId || parsedId === urlId) {
          setProfileData((prev: any) => prev || parsed);
          setLoading(false);
        }
      }
    } catch (e) {}
  }, []);
  const [currentUserData, setCurrentUserData] = useState<any>(null);
  const [contactData, setContactData] = useState<{ mobile: string; email: string } | null>(null);
  const [contactQuota, setContactQuota] = useState<{ total: number; used: number; remaining: number } | null>(null);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [subscriptionModalTitle, setSubscriptionModalTitle] = useState("VIP Subscription Required");
  const [subscriptionModalSubtitle, setSubscriptionModalSubtitle] = useState("Direct messaging & contact view are exclusive features for VIP Premium members.");
  const [showBiodataModal, setShowBiodataModal] = useState(false);
  const [showCompatibilityModal, setShowCompatibilityModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionLoadingType, setActionLoadingType] = useState<string | null>(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [showThreeDotMenu, setShowThreeDotMenu] = useState(false);
  const [showPhotoModal, setShowPhotoModal] = useState(
    () => typeof window !== "undefined" && new URLSearchParams(window.location.search).get('openGallery') === '1'
  );
  const [activeTabId, setActiveTabId] = useState<string>('section-basic');
  const [localPhotoReqSent, setLocalPhotoReqSent] = useState<boolean>(false);
  const [isBioExpanded, setIsBioExpanded] = useState<boolean>(false);

  // Load current user profile from localStorage to compute "Things you both share in common"
  // And ⚡ PRE-SEED target profile data for 0ms instantaneous page opening
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem("user_details") || localStorage.getItem("user_session");
        if (stored) {
          setCurrentUserData(JSON.parse(stored));
        }

        const urlParams = new URLSearchParams(window.location.search);
        const urlId = Number(urlParams.get('userId') || urlParams.get('id') || urlParams.get('targetUserId') || 0);
        // ⚡ 0ms Instant Hydrate from full profile detail cache (Back/Re-open = 0ms!)
        if (urlId > 0) {
          const cachedDetail = sessionStorage.getItem(`cached_profile_detail_${urlId}`);
          if (cachedDetail) {
            const parsedCache = JSON.parse(cachedDetail);
            if (parsedCache?.profile) {
              setProfileData(applyPersistedInteractions([parsedCache.profile])[0]);
              if (Array.isArray(parsedCache.gallery)) setGallery(parsedCache.gallery);
              if (parsedCache.preferences !== undefined) setPreferences(parsedCache.preferences);
              setLoading(false);
              return;
            }
          }
        }
        const previewTarget = sessionStorage.getItem("viewing_profile_target") || localStorage.getItem("viewing_profile_target");
        if (previewTarget) {
          const parsed = JSON.parse(previewTarget);
          const parsedId = Number(parsed.userId || parsed.UserId || parsed.targetUserId || 0);
          if (parsed && (!urlId || parsedId === urlId) && (parsed.fullName || parsed.FullName || parsed.photoUrl || parsed.PhotoUrl)) {
            setProfileData((prev: any) => prev || parsed);
            setLoading(false);
          }
        }
      } catch (e) {}
    }
  }, []);

  const handleBack = useCallback(() => {
    if (typeof window !== "undefined") {
      const lastPage = sessionStorage.getItem('last_browse_page');
      if (lastPage && !lastPage.includes('/dashboard/profile')) {
        router.push(lastPage);
        return;
      }
      if (window.history.length > 1) {
        router.back();
        return;
      }
    }
    router.push('/dashboard/find-match');
  }, [router]);

  const getToken = useCallback(() => getAuthToken(), []);

  const checkIsUserPaid = useCallback((profile?: any, apiData?: any): boolean => {
    const status = getClientSubscriptionStatus();
    // If live client subscription snapshot explicitly shows expired/free, never let stale cached profile JSON override it!
    if (typeof window !== 'undefined' && localStorage.getItem('active_subscription')) {
      return Boolean(status.isPaid && !status.isExpired);
    }
    if (status.isPaid && status.canChat) return true;
    if (apiData && (apiData.isCurrentUserPaid === true || apiData.isCurrentUserPaid === 1 || apiData.IsCurrentUserPaid === true || apiData.IsCurrentUserPaid === 1)) return true;
    if (profile && (profile.isCurrentUserPaid === true || profile.isCurrentUserPaid === 1 || profile.IsCurrentUserPaid === true || profile.IsCurrentUserPaid === 1)) return true;
    return false;
  }, []);

  const loadProfileDetails = useCallback(async (showFullLoader: boolean = true) => {
    const token = getToken();
    if (!token) {
      if (typeof window !== "undefined") {
        const fullCurrentPath = window.location.pathname + window.location.search;
        sessionStorage.setItem('auth_redirect_target', fullCurrentPath);
        router.push(`/login?redirect=${encodeURIComponent(fullCurrentPath)}`);
      } else {
        router.push('/login');
      }
      return;
    }

    let targetUserId = 0;
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      const urlId = urlParams.get('userId') || urlParams.get('id') || urlParams.get('targetUserId');
      if (urlId && parseInt(urlId, 10) > 0) {
        targetUserId = parseInt(urlId, 10);
      } else {
        const storedSession = sessionStorage.getItem("viewing_profile_target");
        const storedLocal = localStorage.getItem("viewing_profile_target");
        const stored = storedSession || storedLocal;
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            targetUserId = parsed.userId || parsed.targetUserId || parsed.id || 0;
          } catch (e) {}
        }
      }
    }

    if (!targetUserId || targetUserId <= 0) {
      toast.error("Profile context missing.", { id: 'nq-toast' });
      router.push('/dashboard');
      return;
    }

    if (showFullLoader) setLoading(true);
    const res = await fetchProfileDetailsApi(targetUserId, token);

    // 🛡️ Race-condition guard: Discard response if user has already navigated to a different profile
    if (typeof window !== "undefined") {
      const currentUrlParams = new URLSearchParams(window.location.search);
      const currentUrlId = Number(currentUrlParams.get('userId') || currentUrlParams.get('id') || currentUrlParams.get('targetUserId') || 0);
      if (currentUrlId && targetUserId !== currentUrlId) {
        return;
      }
    }

    if (res.isUnauthorized) {
      toast.dismiss();
      toast.error("Session expired.", { id: 'nq-toast' });
      router.push('/');
      return;
    }

    if (res.success && res.data) {
      const rawP = res.data.profile || res.data.Profile || res.data;
      const p = applyPersistedInteractions([rawP])[0];
      setProfileData(p);
      const nextGallery = res.data.gallery || res.data.Gallery || [];
      const nextPrefs = res.data.preferences || res.data.Preferences || null;
      setGallery(nextGallery);
      setPreferences(nextPrefs);
      if (typeof window !== "undefined" && targetUserId > 0) {
        try {
          sessionStorage.setItem(
            `cached_profile_detail_${targetUserId}`,
            JSON.stringify({ profile: p, gallery: nextGallery, preferences: nextPrefs, ts: Date.now() })
          );
        } catch {}
      }

      const existingMob = p.mobileNumber || p.MobileNumber || p.mobile || p.Mobile || p.phoneNumber || p.PhoneNumber || p.contactNumber || p.phone || p.Phone;
      const existingEml = p.email || p.Email;
      
      const isUnmaskedInBackend = Boolean(p.isContactUnlocked || p.IsContactUnlocked);
      const userPaid = checkIsUserPaid(p, res.data);

      // 🔒 STRICT PRIVACY: NEVER UNMASK ON LOAD UNLESS VERIFIED UNLOCKED ON SERVER AND CURRENT USER IS PAID
      if (isUnmaskedInBackend && userPaid && existingMob && !String(existingMob).includes('*')) {
        setContactData({
          mobile: existingMob,
          email: existingEml || 'Not Disclosed'
        });
      } else {
        setContactData(null);
      }

      if (p.remainingContactsAllowed !== undefined && p.remainingContactsAllowed !== null) {
        setContactQuota({
          total: 100,
          used: 0,
          remaining: p.remainingContactsAllowed
        });
      }

      if (targetUserId > 0) {
        try {
          fetchBulkOnlineStatuses([targetUserId]);
          handleInteractionApiCall(targetUserId, 'PROFILE_VIEW', 'VIEW', token).catch(() => {});
        } catch (e) {}
      }
    } else if (showFullLoader && !profileData) {
      toast.error(res.message || "Failed to load profile details.", { id: 'nq-toast' });
    }
    if (showFullLoader) setLoading(false);
  }, [getToken, router]);

  const initialLoadDoneRef = React.useRef<string | null>(null);

  useEffect(() => {
    let urlId = '';
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem("unlocked_contact_profiles");
      } catch (e) {}
      const urlParams = new URLSearchParams(window.location.search);
      urlId = urlParams.get('userId') || urlParams.get('id') || urlParams.get('targetUserId') || '';
    }
    if (initialLoadDoneRef.current !== urlId) {
      initialLoadDoneRef.current = urlId;
      // 🛡️ Immediately wipe prior state to prevent double profile flash or stale data ghosting
      setProfileData(null);
      setGallery([]);
      setPreferences(null);
      setContactData(null);
      setLoading(true);
      loadProfileDetails(true);
    }
  }, [loadProfileDetails]);

  const handleUnlockContact = async (e?: React.MouseEvent) => {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    
    const isUserPaid = checkIsUserPaid(profileData);

    // 🔒 1. UNPAID FREE USER: SHOW POPUP ONLY — STRICTLY NO RED ERROR TOAST!
    if (!isUserPaid) {
      setSubscriptionModalTitle("VIP Membership Required");
      setSubscriptionModalSubtitle("Viewing verified candidate and family contact details is exclusive to VIP Premium members. Upgrade now to connect instantly.");
      setShowSubscriptionModal(true);
      return;
    }

    // 🔒 2. CHECK IF PAID USER HAS ALREADY EXHAUSTED THEIR CONTACT VIEWS QUOTA
    if (remainingContactsCount <= 0) {
      setSubscriptionModalTitle("Contact View Limit Reached");
      setSubscriptionModalSubtitle("You have used all available contact views included in your current subscription. Please upgrade your package to unlock more verified contact numbers.");
      setShowSubscriptionModal(true);
      return;
    }

    const token = getToken();
    const targetId = Number(profileData?.userId || profileData?.UserId || 0);

    setActionLoading(true);
    setActionLoadingType('VIEW_CONTACT');
    const res = await viewContactDetailsApi(targetId, token);
    setActionLoading(false);
    setActionLoadingType(null);

    if (res.success && res.data) {
      const d = res.data.data || res.data.profile || res.data;
      const mob = d.mobileNumber || d.MobileNumber || d.mobile || d.Mobile || d.phoneNumber || d.PhoneNumber || d.contactNumber || d.phone || d.Phone || res.data.mobileNumber || res.data.MobileNumber || res.data.mobile || res.data.Mobile;
      const eml = d.email || d.Email || res.data.email || res.data.Email;

      setContactData({ 
        mobile: (mob && !String(mob).includes('*')) ? mob : 'Not Disclosed', 
        email: (eml && !String(eml).includes('*')) ? eml : 'Not Disclosed' 
      });

      const total = d.totalContactsAllowed || d.TotalContactsAllowed || res.data.totalContactsAllowed || res.data.TotalContactsAllowed || 50;
      const used = d.contactsUsed || d.ContactsUsed || res.data.contactsUsed || res.data.ContactsUsed || 1;
      const remaining = Math.max(0, total - used);
      setContactQuota({ total, used, remaining });

      setProfileData((prev: any) => ({
        ...prev,
        isContactUnlocked: true,
        remainingContactsAllowed: remaining
      }));
      handleInteractionApiCall(targetId, 'CONTACT_VIEW', 'VIEWED', token).catch(() => {});
    } else {
      const msg = String(res.message || '').toLowerCase();
      // Only show Upgrade/Limit popup for genuine quota/subscription/expiry errors — NEVER for generic 500 server errors!
      const isQuotaOrSubError =
        msg.includes('quota') ||
        msg.includes('limit') ||
        msg.includes('exhaust') ||
        msg.includes('upgrade') ||
        msg.includes('subscription') ||
        msg.includes('expired') ||
        msg.includes('vip');
      if (isQuotaOrSubError) {
        setSubscriptionModalTitle(msg.includes('expired') || msg.includes('vip') || msg.includes('subscription') ? "VIP Membership Required" : "Contact View Limit Reached");
        setSubscriptionModalSubtitle(res.message || "Please upgrade your package to unlock more verified contact numbers.");
        setShowSubscriptionModal(true);
      } else {
        toast.error(res.message || "Failed to unlock contact details. Please try again.", { id: 'nq-toast' });
      }
    }
  };

  const handleInitiateChat = (e?: React.MouseEvent) => {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    const subStatus = getClientSubscriptionStatus();
    const isPaid = subStatus.isPaid && subStatus.canChat;
    if (isPaid) {
      sessionStorage.setItem('active_chat_target', JSON.stringify({
        userId: profileData.userId || profileData.UserId,
        fullName: profileData.fullName || profileData.FullName,
        photoUrl: profileData.mainPhotoUrl || profileData.MainPhotoUrl || ''
      }));
      router.push('/dashboard/messages');
    } else {
      setSubscriptionModalTitle("VIP Subscription Required");
      setSubscriptionModalSubtitle("Direct messaging & chat are exclusive features for VIP Premium members.");
      setShowSubscriptionModal(true);
    }
  };

  const handleInteraction = async (e: React.MouseEvent | null, type: string, status: string = 'PENDING') => {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    if (actionLoading) return;

    if (type === 'UNDO_INTEREST' || status === 'WITHDRAWN') {
      const memberName = profileData?.fullName || profileData?.FullName || 'this member';
      const ok = await confirmWithdrawInterest(memberName);
      if (!ok) return;
    }

    const token = getToken();
    const targetId = Number(profileData?.userId || profileData?.UserId || 0);
    const prevProfileSnapshot = profileData ? { ...profileData } : null;
    setShowThreeDotMenu(false);

    // ⚡ 0ms Optimistic UI: flip button state IMMEDIATELY on first click (no blocking spinner!)
    if (type === 'PHOTO_REQUEST') {
      if (status === 'ACCEPTED') {
        savePhotoRequestState(targetId, 'ACCEPTED');
        showActionFeedback('Photo Request Accepted!', 'accept');
        setProfileData((prev: any) => ({
          ...prev,
          hasRequestedMyPhoto: false,
          HasRequestedMyPhoto: false,
          photoRequestStatus: 'Accepted',
        }));
      } else if (status === 'DECLINED') {
        savePhotoRequestState(targetId, 'DECLINED');
        showActionFeedback('Photo Request Declined', 'neutral');
        setProfileData((prev: any) => ({
          ...prev,
          hasRequestedMyPhoto: false,
          HasRequestedMyPhoto: false,
          isPhotoDeclinedByMe: true,
          IsPhotoDeclinedByMe: true,
          photoRequestStatus: 'Declined',
        }));
      } else if (status === 'WITHDRAWN') {
        savePhotoRequestState(targetId, 'WITHDRAWN');
        setLocalPhotoReqSent(false);
        showActionFeedback('Photo Request Cancelled', 'undo');
        setProfileData((prev: any) => ({
          ...prev,
          hasRequestedPhoto: false,
          HasRequestedPhoto: false,
          photoRequestStatus: 'Withdrawn',
        }));
      } else {
        savePhotoRequestState(targetId, 'SENT');
        setLocalPhotoReqSent(true);
        showActionFeedback('Photo Request Sent', 'neutral');
        setProfileData((prev: any) => ({
          ...prev,
          hasRequestedPhoto: true,
          HasRequestedPhoto: true,
          photoRequestStatus: 'SentPending',
        }));
      }
    } else if (type === 'UNDO_INTEREST' || status === 'WITHDRAWN') {
      saveInterestSentState(targetId, 'WITHDRAWN');
      showActionFeedback('Proposal Removed', 'undo');
      setProfileData((prev: any) => ({
        ...prev,
        isInterestSent: false,
        IsInterestSent: false,
        hasSentInterest: false,
        interestStatus: 'Withdrawn',
        InterestStatus: 'Withdrawn'
      }));
    } else if (type === 'INTEREST') {
      if (status === 'ACCEPTED') {
        saveInterestSentState(targetId, 'ACCEPTED');
        showActionFeedback('Proposal Accepted!', 'accept');
        setProfileData((prev: any) => ({ ...prev, isInterestSent: false, isInterestReceived: false, interestStatus: 'Accepted' }));
      } else if (status === 'DECLINED') {
        saveInterestSentState(targetId, 'DECLINED');
        showActionFeedback('Proposal Declined', 'neutral');
        setProfileData((prev: any) => ({ ...prev, isInterestSent: false, isInterestReceived: false, interestStatus: 'Declined' }));
      }
      // For status === 'PENDING', validate with server FIRST before animating or flipping button!
    } else if (type === 'SHORTLIST') {
      const nextShort = (status === 'SHORTLISTED' || status === 'ACTIVE');
      saveShortlistState(targetId, nextShort);
      showActionFeedback(nextShort ? 'Saved ★' : 'Removed from Saved', nextShort ? 'sparkle' : 'neutral');
      setProfileData((prev: any) => ({
        ...prev,
        isShortlisted: nextShort,
        IsShortlisted: nextShort
      }));
    }

    const res = await handleInteractionApiCall(profileData.userId, type, status, token);
    if (res?.success) {
      if (type === 'INTEREST' && status === 'PENDING') {
        saveInterestSentState(targetId, 'SENT');
        showActionFeedback('Proposal Sent!', 'heart');
        setProfileData((prev: any) => ({ ...prev, isInterestSent: true, isInterestReceived: false, interestStatus: 'SentPending' }));
      }
    } else {
      if (prevProfileSnapshot && !(type === 'INTEREST' && status === 'PENDING')) {
        setProfileData(prevProfileSnapshot);
      }
      if (type === 'PHOTO_REQUEST') setLocalPhotoReqSent(false);
      if (!res?.isLimitReached && res?.message) {
        toast.error(res.message, { id: 'nq-toast' });
      }
    }
    loadProfileDetails(false);
  };

  const handleReportUser = async (e?: React.MouseEvent) => {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    setShowThreeDotMenu(false);
    setReportReason('Fake / Impersonation Profile');
    setReportDetails('');
    setShowReportModal(true);
  };

  const handleSubmitReport = async () => {
    const token = getToken();
    const targetId = Number(profileData?.userId || profileData?.UserId || 0);
    if (!targetId || targetId <= 0) return;

    setReportSubmitting(true);
    const res = await reportUserApiCall(targetId, token, reportReason, reportDetails, 'PROFILE');
    setReportSubmitting(false);

    if (res.success) {
      setShowReportModal(false);
      toast.success(res.message || "Report submitted! Our moderation team will review it.", { id: 'nq-toast' });
    } else {
      toast.error(res.message || "Failed to report user.", { id: 'nq-toast' });
    }
  };

  const handleBlockUser = async (e?: React.MouseEvent) => {
    if (e) { e.preventDefault(); e.stopPropagation(); }

    const token = getToken();
    const targetId = Number(profileData?.userId || profileData?.UserId || 0);
    if (!targetId || targetId <= 0) return;

    setActionLoading(true);
    const res = await blockUserApiCall(targetId, token);
    setActionLoading(false);
    setShowThreeDotMenu(false);
    toast.dismiss();

    if (res.success) {
      router.push('/dashboard');
    } else {
      toast.error(res.message || "Failed to block user.", { id: 'nq-toast' });
    }
  };

  const targetUserIdNum = Number(profileData?.userId || profileData?.UserId || 0);
  const fullName = profileData?.fullName || profileData?.FullName || "Member Profile";
  const profileMemberId = profileData?.memberId || profileData?.MemberId || `NQ${(8800000 + targetUserIdNum).toString()}`;

  useEffect(() => {
    if (isSignalRConnected && targetUserIdNum > 0) {
      fetchBulkOnlineStatuses([targetUserIdNum], true);
    }
  }, [isSignalRConnected, targetUserIdNum, fetchBulkOnlineStatuses]);

  // ⚡ Live Zero-Refresh Subscription Sync on Profile Detail Page
  useEffect(() => {
    const handleSubSync = (e: any) => {
      const live = getClientSubscriptionStatus();
      const nextPaid = Boolean(e?.detail?.isPaid ?? live.isPaid);
      setProfileData((prev: any) =>
        prev
          ? {
              ...prev,
              isCurrentUserPaid: nextPaid,
              IsCurrentUserPaid: nextPaid,
              remainingContactsAllowed: nextPaid ? live.remainingContacts : 0,
            }
          : prev
      );
      if (e?.detail?.changed) {
        loadProfileDetails(false);
      }
    };
    window.addEventListener('subscription_updated', handleSubSync);
    return () => window.removeEventListener('subscription_updated', handleSubSync);
  }, [loadProfileDetails]);

  const handleShareProfile = (e?: React.MouseEvent) => {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    setShowThreeDotMenu(false);

    // 🌐 STRICT LIVE URL FOR SHARING AS PER USER REQUIREMENT
    const liveBaseUrl = "https://nikahqubool.in";
    const shareUrl = `${liveBaseUrl}/dashboard/profile?userId=${targetUserIdNum}`;
    const shareText = `Check out ${fullName}'s profile (Member ID: ${profileMemberId}) on Nikah Qubool Matrimony:\n${shareUrl}`;

    if (typeof navigator !== "undefined" && navigator.share) {
      navigator.share({
        title: `${fullName} (${profileMemberId}) - Nikah Qubool`,
        text: shareText,
        url: shareUrl,
      }).catch(() => {});
    } else {
      const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;
      window.open(whatsappUrl, '_blank');
      if (navigator.clipboard) {
        navigator.clipboard.writeText(shareText);
      }
    }
  };

  // Helper function for Sect mapping
  const getSectText = (sectVal: any, sectNameVal: any) => {
    if (sectNameVal && String(sectNameVal).trim() !== '' && isNaN(Number(sectNameVal))) {
      return String(sectNameVal).trim();
    }
    if (!sectVal || sectVal === 0 || sectVal === '0') return '';
    if (typeof sectVal === 'string' && isNaN(Number(sectVal))) return sectVal.trim();
    const num = Number(sectVal);
    const map: { [key: number]: string } = {
      1: 'Sunni',
      2: 'Shia',
      3: 'Just Muslim'
    };
    return map[num] || String(sectVal);
  };

  // Helper function for Maslak mapping
  const getMaslakText = (maslakVal: any, maslakNameVal: any) => {
    if (maslakNameVal && String(maslakNameVal).trim() !== '' && isNaN(Number(maslakNameVal))) {
      return String(maslakNameVal).trim();
    }
    if (!maslakVal || maslakVal === 0 || maslakVal === '0') return '';
    if (typeof maslakVal === 'string' && isNaN(Number(maslakVal))) return maslakVal.trim();
    const num = Number(maslakVal);
    const map: { [key: number]: string } = {
      1: 'No Maslak',
      2: 'Ahle Hadees',
      3: 'Barelvi',
      4: 'Deobandi',
      5: 'Sufi',
      6: 'Tablighi Jamaat',
      7: 'Others'
    };
    return map[num] || String(maslakVal);
  };

  const getCanCookText = (val: any) => {
    if (val === null || val === undefined || val === '') return null;
    const str = String(val).trim().toLowerCase();
    if (str === 'yes' || str === 'true' || str === '1') return 'Yes, Can Cook';
    if (str === 'no' || str === 'false' || str === '0') return 'No';
    return String(val);
  };

  const getComplexionText = (val: any) => {
    if (val === null || val === undefined || val === '' || val === 0 || val === '0' || val === 'N/A') return null;
    if (typeof val === 'string' && isNaN(Number(val))) return val;
    const num = Number(val);
    const map: { [key: number]: string } = {
      1: 'Very Fair',
      2: 'Fair',
      3: 'Wheatish',
      4: 'Wheatish Brown',
      5: 'Dark'
    };
    return map[num] || null;
  };

  const sectText = profileData ? getSectText(profileData.sect || profileData.Sect, profileData.sectName || profileData.SectName) : '';
  const maslakText = profileData ? getMaslakText(profileData.maslak || profileData.Maslak, profileData.maslakName || profileData.MaslakName) : '';

  // Masked Phone display: e.g., "+91 - 91******53" or "+91 - 98******21"
  const maskedPhoneDisplay = useMemo(() => {
    const rawMob = String(profileData?.mobileNumber || profileData?.MobileNumber || profileData?.mobile || '').trim();
    const digits = rawMob.replace(/\D/g, '');
    if (digits.length >= 10) {
      const last10 = digits.slice(-10);
      return `+91 - ${last10.slice(0, 2)}******${last10.slice(-2)}`;
    }
    return '+91 - 91******53';
  }, [profileData]);

  // Masked Email display: e.g., "ya*********@XXXXX.com" or "as*********@XXXXX.com"
  const maskedEmailDisplay = useMemo(() => {
    const rawEmail = String(profileData?.email || profileData?.Email || '').trim();
    const atIndex = rawEmail.indexOf('@');
    if (atIndex > 2) {
      const prefix = rawEmail.slice(0, 2);
      return `${prefix}*********@XXXXX.com`;
    }
    if (rawEmail && rawEmail.length >= 2) {
      return `${rawEmail.slice(0, 2)}*********@XXXXX.com`;
    }
    return 'as*********@XXXXX.com';
  }, [profileData]);

  // Remaining contacts quota (accurate count from API or localStorage)
  const remainingContactsCount = useMemo(() => {
    if (contactQuota?.remaining !== undefined) return contactQuota.remaining;
    if (profileData?.remainingContactsAllowed !== undefined && profileData.remainingContactsAllowed !== null) {
      return profileData.remainingContactsAllowed;
    }
    if (profileData?.RemainingContactsAllowed !== undefined && profileData.RemainingContactsAllowed !== null) {
      return profileData.RemainingContactsAllowed;
    }
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem("user_details");
        if (stored) {
          const u = JSON.parse(stored);
          if (u.remainingContactsAllowed !== undefined) return u.remainingContactsAllowed;
          if (u.contactsRemaining !== undefined) return u.contactsRemaining;
          if (u.totalContactsAllowed && u.contactsUsed !== undefined) {
            return Math.max(0, u.totalContactsAllowed - u.contactsUsed);
          }
        }
      } catch (e) {}
    }
    return 56;
  }, [contactQuota, profileData]);

  // Determine available tabs strictly based on data presence
  const availableTabs = useMemo(() => {
    if (!profileData) return [];

    const tabs: { id: string; label: string }[] = [];

    // Basic: Always available
    tabs.push({ id: 'section-basic', label: 'Basic' });

    // Contact: Always available
    tabs.push({ id: 'section-contact', label: 'Contact' });

    // Education & Career: only if any education/career field is filled
    const hasEducation = Boolean(
      profileData.highestDegreeName || profileData.HighestDegreeName || profileData.highestDegree || profileData.HighestDegree ||
      profileData.collegeName || profileData.CollegeName ||
      profileData.employmentSectorName || profileData.EmploymentSectorName || profileData.employmentSector || profileData.EmploymentSector ||
      profileData.designationName || profileData.DesignationName || profileData.designation || profileData.Designation || profileData.profession ||
      profileData.annualIncome || profileData.AnnualIncome || profileData.occupationDetails || profileData.OccupationDetails
    );
    if (hasEducation) tabs.push({ id: 'section-education', label: 'Education & Career' });

    // Family: only if family fields are filled
    const hasFamily = Boolean(
      profileData.familyTypeName || profileData.FamilyTypeName || profileData.familyType || profileData.FamilyType ||
      profileData.familyStatusName || profileData.FamilyStatusName || profileData.familyStatus || profileData.FamilyStatus ||
      profileData.fatherName || profileData.FatherName ||
      profileData.fatherOccupationName || profileData.FatherOccupationName || profileData.fatherOccupation || profileData.FatherOccupation ||
      profileData.motherName || profileData.MotherName ||
      profileData.motherOccupationName || profileData.MotherOccupationName || profileData.motherOccupation || profileData.MotherOccupation ||
      (profileData.totalBrothers !== undefined && profileData.totalBrothers !== null && Number(profileData.totalBrothers) > 0) ||
      (profileData.totalSisters !== undefined && profileData.totalSisters !== null && Number(profileData.totalSisters) > 0) ||
      profileData.familyAbout
    );
    if (hasFamily) tabs.push({ id: 'section-family', label: 'Family' });

    // Religious: only if actual Religious Details pills have real user-entered values
    const isRealField = (v: any) => {
      if (v === undefined || v === null) return false;
      const s = String(v).trim().toLowerCase();
      return s.length > 0 && s !== 'null' && s !== 'undefined' && s !== 'none' && s !== 'n/a' && !s.startsWith('select') && !s.includes('not specified') && !s.includes('not mentioned');
    };
    const hasReligious = Boolean(
      isRealField(profileData.namazHabit || profileData.NamazHabit) ||
      isRealField(profileData.rozaHabit || profileData.RozaHabit || profileData.fastingHabit) ||
      isRealField(profileData.quranReading || profileData.QuranReading || profileData.quranHabit) ||
      isRealField(profileData.zakatHabit || profileData.ZakatHabit) ||
      isRealField(profileData.hajjUmrah || profileData.HajjUmrah) ||
      isRealField(profileData.hijabOrBeard || profileData.HijabOrBeard)
    );
    if (hasReligious) tabs.push({ id: 'section-religious', label: 'Religious' });

    // Lifestyle: only if actual Lifestyle & Interest pills have real user-entered values
    const hasLifestyle = Boolean(
      isRealField(profileData.dietType || profileData.DietType) ||
      isRealField(profileData.smokeHabit || profileData.SmokeHabit) ||
      isRealField(profileData.drinkHabit || profileData.DrinkHabit) ||
      (profileData.canCook !== undefined && profileData.canCook !== null && String(profileData.canCook).trim() !== '') ||
      isRealField(profileData.languagesKnown || profileData.LanguagesKnown) ||
      isRealField(profileData.sports || profileData.Sports) ||
      isRealField(profileData.hobbies || profileData.Hobbies) ||
      isRealField(profileData.interests || profileData.Interests)
    );
    if (hasLifestyle) tabs.push({ id: 'section-lifestyle', label: 'Lifestyle' });

    // Expectations: only if partner preferences or expectations exist
    if (hasAnyPreference) tabs.push({ id: 'section-preferences', label: 'Expectations' });

    return tabs;
  }, [profileData, preferences, sectText, maslakText, hasAnyPreference]);

  // Scroll to section handler with responsive offset
  const scrollToSection = (id: string) => {
    setActiveTabId(id);
    const element = document.getElementById(id);
    if (element) {
      const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 1024;
      const yOffset = isDesktop ? -130 : -55;
      const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  // Sticky Scroll Spy to highlight active tab smoothly
  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const tabIds = availableTabs.map((t) => t.id);
          const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 1024;
          const scrollPosition = window.scrollY + (isDesktop ? 140 : 65);

          for (let i = tabIds.length - 1; i >= 0; i--) {
            const el = document.getElementById(tabIds[i]);
            if (el && el.offsetTop <= scrollPosition) {
              setActiveTabId((prev) => (prev !== tabIds[i] ? tabIds[i] : prev));
              break;
            }
          }
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [availableTabs]);

  // Calculate High-Precision AI Compatibility Match Score & Breakdown
  const compatibility = useMemo(() => {
    return calculateCompatibilityScore(currentUserData, profileData);
  }, [currentUserData, profileData]);

  // Compute common traits between current user and profile candidate
  const commonTraits = useMemo(() => {
    if (!currentUserData || !profileData) return [];
    const traits: string[] = [];

    // Marital Status
    const myMarital = String(currentUserData.maritalStatus || currentUserData.maritalStatusName || '').toLowerCase().trim();
    const theirMarital = String(profileData.maritalStatus || profileData.maritalStatusName || '').toLowerCase().trim();
    if (myMarital && theirMarital && (myMarital === theirMarital || (myMarital.includes('never') && theirMarital.includes('never')))) {
      traits.push(profileData.maritalStatus || 'Never Married');
    }

    // Sect
    const mySect = String(currentUserData.sect || currentUserData.sectName || '').toLowerCase().trim();
    const theirSect = String(sectText || '').toLowerCase().trim();
    if (mySect && theirSect && mySect === theirSect) {
      traits.push(sectText);
    }

    // Location
    const myState = String(currentUserData.stateName || currentUserData.currentStateName || '').toLowerCase().trim();
    const theirState = String(profileData.currentStateName || profileData.stateName || '').toLowerCase().trim();
    if (myState && theirState && myState === theirState) {
      traits.push(`Same State (${profileData.currentStateName || profileData.stateName})`);
    }

    // Mother Tongue
    const myLang = String(currentUserData.motherTongue || currentUserData.motherTongueName || '').toLowerCase().trim();
    const theirLang = String(profileData.motherTongue || profileData.motherTongueName || '').toLowerCase().trim();
    if (myLang && theirLang && myLang === theirLang) {
      traits.push(`Speaks ${profileData.motherTongue || profileData.motherTongueName}`);
    }

    // Diet
    const myDiet = String(currentUserData.dietType || '').toLowerCase().trim();
    const theirDiet = String(profileData.dietType || '').toLowerCase().trim();
    if (myDiet && theirDiet && myDiet === theirDiet) {
      traits.push(profileData.dietType);
    }

    return traits;
  }, [currentUserData, profileData, sectText]);

  const outsideCardPhoto = useMemo(() => {
    return profileData?.outsideCardPhoto || profileData?.mainPhotoUrl || profileData?.MainPhotoUrl || 
           profileData?.photoUrl || profileData?.PhotoUrl || 
           profileData?.mainPhoto || profileData?.MainPhoto || 
           profileData?.profilePhoto || profileData?.ProfilePhoto || 
           profileData?.avatarUrl || profileData?.AvatarUrl || null;
  }, [profileData]);

  const allPhotos = useMemo(() => {
    let list: any[] = Array.isArray(gallery) && gallery.length > 0 ? [...gallery] : [];

    const getUrl = (item: any) => item?.photoUrl || item?.PhotoUrl || item?.url || item?.Url || '';
    const cleanUrl = (u: string) => (u || '').split('?')[0].replace(/^https?:\/\/[^\/]+\//, '').replace(/^\/+/, '').toLowerCase();

    const targetUrl = cleanUrl(outsideCardPhoto || '');

    if (targetUrl) {
      const matchIndex = list.findIndex(item => cleanUrl(getUrl(item)) === targetUrl);
      if (matchIndex > -1) {
        const [matched] = list.splice(matchIndex, 1);
        list.unshift(matched);
      } else {
        list.unshift({ photoUrl: outsideCardPhoto, isMain: true });
      }
    } else if (list.length === 0) {
      list = [{ photoUrl: getFallbackPhoto(profileData?.userId || 1, profileData?.gender), isMain: true }];
    }

    return list;
  }, [gallery, outsideCardPhoto, profileData?.userId, profileData?.gender]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9FB] pb-20 selection:bg-[#d91b5c] selection:text-white">
        <div className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 py-3 flex items-center justify-between">
          <div className="w-9 h-9 rounded-full shimmer-apple" />
          <div className="w-32 h-5 rounded-full shimmer-apple" />
          <div className="w-9 h-9 rounded-full shimmer-apple" />
        </div>
        <div className="max-w-3xl mx-auto p-4 md:p-6 space-y-4 pt-4">
          <div className="w-full aspect-[4/5] md:aspect-[16/9] rounded-3xl shimmer-apple" />
          <div className="h-12 bg-white rounded-2xl border border-slate-100 p-3 flex items-center gap-3">
            <div className="w-2/3 h-4 rounded-md shimmer-apple" />
          </div>
          <div className="h-44 bg-white rounded-3xl border border-slate-100 p-5 space-y-3">
            <div className="w-1/3 h-4 rounded-md shimmer-apple" />
            <div className="w-full h-3.5 rounded shimmer-apple" />
            <div className="w-3/4 h-3.5 rounded shimmer-apple" />
          </div>
        </div>
      </div>
    );
  }

  if (!profileData) {
    return (
      <div className="min-h-screen bg-[#FAF9FB] flex items-center justify-center p-6">
        <RoyalEmptyState
          icon={User}
          title="Profile Not Found"
          subtitle="This candidate profile could not be loaded or may no longer be available."
          actionLabel="Return to Dashboard"
          onAction={() => router.push('/dashboard')}
        />
      </div>
    );
  }


  const interestStatus = profileData.interestStatus || profileData.InterestStatus || 'None';
  const rawPrivacy = profileData.photoPrivacy || profileData.PhotoPrivacy || 'All Members';
  const privacyClean = String(rawPrivacy).toLowerCase().replace(/\s+/g, '');
  const isUserPaid = checkIsUserPaid(profileData);
  const hasRequestedPhoto = Boolean(profileData.hasRequestedPhoto ?? profileData.HasRequestedPhoto);
  
  const rawPhotoReqStatus = String(
    profileData.photoRequestStatus || profileData.PhotoRequestStatus || 
    profileData.galleryRequestStatus || profileData.GalleryRequestStatus || ''
  ).trim().toUpperCase();

  const isPhotoReqAccepted = (
    rawPhotoReqStatus === 'ACCEPTED' || 
    rawPhotoReqStatus === 'SENTACCEPTED' || 
    rawPhotoReqStatus === 'APPROVED' ||
    Boolean(profileData.isPhotoReqAccepted ?? profileData.IsPhotoReqAccepted)
  );

  const isPhotoReqSent = localPhotoReqSent || hasRequestedPhoto || (rawPhotoReqStatus === 'SENTPENDING');

  // Check if current user is viewing their own profile
  let isOwnProfile = false;
  if (typeof window !== "undefined") {
    try {
      const stored = localStorage.getItem("user_details") || localStorage.getItem("user_session");
      if (stored) {
        const u = JSON.parse(stored);
        const myId = Number(u.userId || u.UserId || u.id || u.user?.userId || u.user?.id || 0);
        if (myId > 0 && targetUserIdNum > 0 && myId === targetUserIdNum) {
          isOwnProfile = true;
        }
      }
    } catch (e) {}
  }

  // Block access to Deleted / Deactivated profiles
  const targetAccountState = String(profileData.accountState || profileData.AccountState || '').toLowerCase();
  const targetIsActive = Boolean(profileData.isActive ?? profileData.IsActive ?? true);

  if (!isOwnProfile && (
    targetAccountState.includes('del') || 
    targetAccountState.includes('deact') || 
    targetAccountState.includes('pause') || 
    targetAccountState.includes('admin') || 
    targetAccountState.includes('block') || 
    targetIsActive === false
  )) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-20 h-20 rounded-full bg-rose-100 flex items-center justify-center text-[#E21E5B] mb-4 shadow-md border-2 border-rose-200">
          <UserX size={40} />
        </div>
        <h2 className="text-2xl font-serif font-extrabold text-slate-900 mb-2 uppercase tracking-tight">Profile Unavailable</h2>
        <p className="text-sm font-semibold text-slate-500 max-w-sm mb-6 leading-relaxed">
          This candidate profile is no longer available because the account has been deleted or temporarily deactivated.
        </p>
        <button
          onClick={() => router.push('/dashboard')}
          className="px-6 py-3 bg-[#E21E5B] text-white font-bold text-xs uppercase tracking-widest rounded-2xl shadow-lg hover:bg-[#c2154b] transition-all cursor-pointer"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  // Photo privacy condition
  const photoPrivacyIdNum = Number(profileData.photoPrivacyId ?? profileData.PhotoPrivacyId ?? 0);
  let isPhotoHidden = false;
  if (!isOwnProfile) {
    if (isPhotoReqAccepted) {
      isPhotoHidden = false;
    } else if (photoPrivacyIdNum === 3 || privacyClean.includes('approve') || privacyClean.includes('request') || privacyClean.includes('private') || privacyClean.includes('protect')) {
      isPhotoHidden = true;
    } else if (photoPrivacyIdNum === 2 || privacyClean.includes('premium') || privacyClean.includes('vip')) {
      isPhotoHidden = !isUserPaid;
    } else {
      isPhotoHidden = Boolean(profileData.isPhotoHidden ?? profileData.IsPhotoHidden ?? false);
    }
  }

  const isVerified = checkIsVerified(profileData);
  const isPremium = checkIsPremium(profileData);
  const rawPhotoSrc = allPhotos[activePhotoIndex]?.photoUrl || outsideCardPhoto;
  const currentPhotoSrc = getOptimizedImageUrl(rawPhotoSrc, profileData.userId || 1, profileData.gender);
  const myAvatarUrl = getOptimizedImageUrl(
    currentUserData?.mainPhotoUrl || currentUserData?.photoUrl,
    currentUserData?.userId || 1,
    currentUserData?.gender
  );

  const displayAge = profileData.age || 24;
  const maritalStatus = profileData.maritalStatusName || profileData.MaritalStatusName || profileData.maritalStatus || profileData.MaritalStatus || 'Never Married';

  const { isOnline, lastSeen: lastSeenTime } = resolvePresence(
    targetUserIdNum,
    Boolean(profileData.isOnline ?? profileData.IsOnline),
    profileData.lastSeen || profileData.LastSeen || null
  );

  const isConnected = interestStatus === 'Accepted' || interestStatus === 'ACCEPTED';
  const isInterestSent = !isConnected && !Boolean(
    profileData.isInterestReceived || profileData.IsInterestReceived ||
    interestStatus === 'ReceivedPending' || interestStatus.includes('Received') ||
    interestStatus === 'RECEIVED'
  ) && Boolean(
    profileData.isInterestSent || profileData.IsInterestSent || 
    interestStatus === 'SentPending' || interestStatus.includes('Sent') ||
    interestStatus === 'SENT' || interestStatus === 'PENDING' || interestStatus === 'Sent'
  );
  const isInterestReceived = !isConnected && Boolean(
    profileData.isInterestReceived || profileData.IsInterestReceived ||
    interestStatus === 'ReceivedPending' || interestStatus.includes('Received') ||
    interestStatus === 'RECEIVED'
  );
  const isInterestDeclined = !isConnected && !isInterestReceived && !isInterestSent && (
    interestStatus === 'Declined' || interestStatus === 'DECLINED'
  );
  const isInterestDeclinedByMe = Boolean(profileData.isInterestDeclinedByMe || profileData.IsInterestDeclinedByMe);
  const hasRequestedMyPhoto = Boolean(profileData.hasRequestedMyPhoto || profileData.HasRequestedMyPhoto) || rawPhotoReqStatus === 'RECEIVEDPENDING';
  const isPhotoReqDeclinedByOther = !isPhotoReqAccepted && !hasRequestedMyPhoto && (rawPhotoReqStatus === 'DECLINED') && !Boolean(profileData.isPhotoDeclinedByMe || profileData.IsPhotoDeclinedByMe);
  const isShortlisted = Boolean(profileData.isShortlisted || profileData.IsShortlisted);

  return (
    <div className="min-h-screen bg-white lg:bg-[#F9F8FA] font-sans text-slate-900 w-full relative selection:bg-[#E21E5B] selection:text-white pb-32 lg:pb-16">

      <div className="max-w-3xl lg:max-w-[1200px] mx-auto md:py-6 lg:pt-20 md:px-4 lg:px-6 space-y-4">

        {/* DESKTOP BREADCRUMB & QUICK ACTIONS BAR (HIDDEN ON MOBILE) */}
        <div className="hidden lg:flex items-center justify-between bg-white rounded-2xl border border-slate-200/80 px-5 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.025)]">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <button
              type="button"
              onClick={() => router.push('/dashboard')}
              className="hover:text-[#d91b5c] font-semibold cursor-pointer transition"
            >
              Home
            </button>
            <span className="text-slate-300">/</span>
            <button
              type="button"
              onClick={handleBack}
              className="hover:text-[#d91b5c] font-semibold cursor-pointer transition"
            >
              Matches
            </button>
            <span className="text-slate-300">/</span>
            <span className="font-bold text-slate-800">{fullName}</span>
            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-mono text-[11px] font-semibold">
              {profileMemberId}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowBiodataModal(true)}
              className="px-3.5 py-1.5 rounded-full bg-[#FFF5F8] hover:bg-[#FFE3EC] border border-rose-200/80 text-[#d91b5c] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
            >
              <Printer size={14} />
              <span>Biodata PDF</span>
            </button>
            <button
              type="button"
              onClick={handleShareProfile}
              className="px-3.5 py-1.5 rounded-full bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
            >
              <Share2 size={14} />
              <span>Share</span>
            </button>
            <button
              type="button"
              onClick={handleReportUser}
              className="p-2 rounded-full bg-slate-50 hover:bg-amber-50 border border-slate-200/80 text-slate-600 hover:text-amber-600 cursor-pointer transition"
              title="Report Profile"
            >
              <Flag size={14} />
            </button>
            <button
              type="button"
              onClick={handleBlockUser}
              className="p-2 rounded-full bg-slate-50 hover:bg-rose-50 border border-slate-200/80 text-slate-600 hover:text-rose-600 cursor-pointer transition"
              title="Block Profile"
            >
              <Ban size={14} />
            </button>
          </div>
        </div>

        {/* 2-COLUMN DESKTOP WORKSPACE (Mobile renders flush vertical single-column with zero gap) */}
        <div className="lg:grid lg:grid-cols-12 lg:gap-7 lg:items-start space-y-0 lg:space-y-0">

          {/* LEFT STICKY PHOTO & DESKTOP ACTIONS COLUMN */}
          <div className="lg:col-span-5 lg:sticky lg:top-[80px] space-y-0 lg:space-y-4">

            {/* 🖼️ HERO PROFILE PHOTO CONTAINER */}
            <div className="relative w-full rounded-none md:rounded-3xl overflow-hidden bg-slate-950 md:shadow-lg md:border md:border-slate-200">
              
              {/* MOBILE HEADER NAV BAR (HIDDEN ON DESKTOP) */}
              <div className="lg:hidden absolute top-3.5 inset-x-3.5 z-30 flex items-center justify-between pointer-events-auto">
                <button
                  type="button"
                  onClick={handleBack}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)] cursor-pointer transition-transform duration-100 active:scale-90 touch-manipulation select-none"
                  aria-label="Back"
                >
                  <ChevronLeft size={28} strokeWidth={2.4} />
                </button>

                <div className="flex items-center gap-2.5">
                  <div className="relative">
                    <button 
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowThreeDotMenu(!showThreeDotMenu);
                      }}
                      className="w-9 h-9 rounded-full bg-white hover:bg-slate-50 text-slate-800 flex items-center justify-center shadow-[0_3px_12px_rgba(0,0,0,0.22)] cursor-pointer transition-all active:scale-90"
                      aria-label="More Options"
                    >
                      <MoreVertical size={18} />
                    </button>

                  <AnimatePresence>
                    {showThreeDotMenu && (
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.92, y: -8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.92, y: -8 }}
                        className="absolute right-0 mt-2.5 w-48 bg-white rounded-2xl shadow-2xl border border-slate-100 py-1.5 z-50 overflow-hidden"
                      >
                        <button 
                          onClick={handleReportUser}
                          className="w-full px-4 py-2.5 text-left text-[13px] font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition-colors cursor-pointer"
                        >
                          <Flag size={15} className="text-slate-600" />
                          <span>Report</span>
                        </button>

                        <button 
                          onClick={handleBlockUser}
                          className="w-full px-4 py-2.5 text-left text-[13px] font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-600 flex items-center gap-3 transition-colors cursor-pointer"
                        >
                          <Ban size={15} className="text-slate-600" />
                          <span>Block</span>
                        </button>

                        <button 
                          onClick={handleShareProfile}
                          className="w-full px-4 py-2.5 text-left text-[13px] font-semibold text-slate-700 hover:bg-rose-50 hover:text-[#E21E5B] flex items-center gap-3 transition-colors cursor-pointer"
                        >
                          <Share2 size={15} className="text-slate-600" />
                          <span>Share Profile</span>
                        </button>

                        <button 
                          onClick={() => {
                            setShowThreeDotMenu(false);
                            setShowBiodataModal(true);
                          }}
                          className="w-full px-4 py-2.5 text-left text-[13px] font-semibold text-slate-700 hover:bg-amber-50 hover:text-amber-900 flex items-center gap-3 transition-colors cursor-pointer border-t border-slate-100"
                        >
                          <Printer size={15} className="text-slate-600" />
                          <span>Biodata PDF</span>
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  </div>

                  {/* White Circle Gallery Button with Pink Count Badge (Default 1+) */}
                  {!isPhotoHidden && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowPhotoModal(true);
                      }}
                      className="relative w-9 h-9 rounded-full bg-white hover:bg-slate-50 text-slate-800 flex items-center justify-center shadow-[0_3px_12px_rgba(0,0,0,0.22)] cursor-pointer transition-all active:scale-90"
                      title="View Photo Gallery"
                      aria-label="View Photo Gallery"
                    >
                      <ImageIcon size={18} strokeWidth={1.9} />
                      <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E21E5B] text-white text-[10px] font-extrabold flex items-center justify-center border-[1.5px] border-white leading-none shadow-xs">
                        {Math.max(1, allPhotos.length)}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* MAIN PHOTO FRAME */}
              <div 
                onClick={() => !isPhotoHidden && setShowPhotoModal(true)}
                className="relative aspect-[4/4.85] md:aspect-[16/10] lg:aspect-[4/4.6] w-full bg-slate-950 cursor-pointer overflow-hidden"
              >
                <img 
                  src={currentPhotoSrc}
                  alt={fullName}
                  className={`w-full h-full object-cover object-top ${isPhotoHidden ? (String(currentPhotoSrc).includes('/api/Photo/blurred') ? 'blur-[1.5px] scale-[1.03] select-none pointer-events-none' : 'blur-[10px] scale-105 select-none pointer-events-none') : ''}`}
                />

                {/* DESKTOP GALLERY COUNT BADGE + DIRECT MULTI-IMAGE ARROWS */}
                {!isPhotoHidden && (
                  <>
                    <button 
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowPhotoModal(true);
                      }}
                      className="hidden lg:flex absolute top-4 right-4 z-30 w-10 h-10 rounded-full bg-white hover:bg-slate-50 text-slate-800 items-center justify-center shadow-[0_3px_12px_rgba(0,0,0,0.22)] cursor-pointer transition-all active:scale-90"
                      title="View Full Photo Gallery"
                    >
                      <ImageIcon size={19} strokeWidth={1.9} />
                      <span className="absolute -top-1 -right-1 min-w-[19px] h-[19px] px-1 rounded-full bg-[#E21E5B] text-white text-[10px] font-extrabold flex items-center justify-center border-[1.5px] border-white leading-none shadow-xs">
                        {Math.max(1, allPhotos.length)}
                      </span>
                    </button>

                    {allPhotos.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActivePhotoIndex((prev) => (prev > 0 ? prev - 1 : allPhotos.length - 1));
                          }}
                          className="absolute left-3 top-1/2 -translate-y-1/2 z-30 w-9 h-9 rounded-full bg-black/45 hover:bg-black/70 backdrop-blur-md text-white border border-white/20 flex items-center justify-center cursor-pointer transition-all active:scale-90"
                          aria-label="Previous photo"
                        >
                          <ChevronLeft size={20} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActivePhotoIndex((prev) => (prev < allPhotos.length - 1 ? prev + 1 : 0));
                          }}
                          className="absolute right-3 top-1/2 -translate-y-1/2 z-30 w-9 h-9 rounded-full bg-black/45 hover:bg-black/70 backdrop-blur-md text-white border border-white/20 flex items-center justify-center cursor-pointer transition-all active:scale-90"
                          aria-label="Next photo"
                        >
                          <ChevronRight size={20} />
                        </button>

                        {/* Story-style sleek progress dots at top */}
                        <div className="absolute top-1.5 inset-x-4 z-30 flex items-center gap-1.5 pointer-events-none">
                          {allPhotos.map((_, i) => (
                            <div
                              key={i}
                              className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                                i === activePhotoIndex ? 'bg-white shadow-xs' : 'bg-white/35'
                              }`}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </>
                )}

                {/* PHOTO HIDDEN — CLEAN MINIMALIST CENTERED PILL (Full Proposal-Parity: Request / Cancel / Declined) */}
                {isPhotoHidden && (
                  <div 
                    onClick={(e) => e.stopPropagation()} 
                    className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2.5 p-6 cursor-default"
                  >
                    {isPhotoReqDeclinedByOther ? (
                      <div className="px-5 py-2.5 bg-slate-900/80 backdrop-blur-md text-white/85 font-semibold text-xs sm:text-sm rounded-full border border-white/15 shadow-[0_6px_24px_rgba(0,0,0,0.28)] select-none flex items-center gap-1.5">
                        <Ban size={14} className="text-rose-300" />
                        <span>Photo request declined</span>
                      </div>
                    ) : isPhotoReqSent ? (
                      <div className="px-5 py-2.5 bg-slate-900/85 backdrop-blur-md text-white font-semibold text-xs sm:text-sm rounded-full shadow-[0_6px_24px_rgba(0,0,0,0.28)] select-none">
                        Photo request sent
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => handleInteraction(e, 'PHOTO_REQUEST', 'PENDING')}
                        disabled={actionLoading}
                        className="px-7 py-2.5 bg-white hover:bg-rose-50 text-[#E21E5B] font-bold text-xs sm:text-sm rounded-full shadow-[0_6px_24px_rgba(0,0,0,0.22)] transition-all cursor-pointer flex items-center gap-2 active:scale-95 disabled:opacity-70"
                      >
                        {actionLoading && actionLoadingType === 'PHOTO_REQUEST' && (
                          <Loader2 size={15} className="animate-spin text-[#E21E5B]" />
                        )}
                        <span>Request Photo</span>
                      </button>
                    )}
                  </div>
                )}

                {/* GRADIENT OVERLAY */}
                <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/75 via-black/30 to-transparent pointer-events-none z-20" />

                {/* CANDIDATE INFO OVERLAY */}
                <div className="absolute bottom-4 inset-x-4 z-30 text-white pointer-events-none space-y-0.5">
                  {isOnline && (
                    <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
                      <span>Online</span>
                      <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(74,222,128,0.85)]" />
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 min-w-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]">
                    <h2 className="font-sans font-extrabold text-[22px] md:text-[25px] tracking-tight truncate">
                      {fullName}, {displayAge}
                    </h2>
                    <div className="flex items-center gap-1 shrink-0 pointer-events-auto">
                      <ProfileStatusIcons profile={profileData} isVerified={isVerified} isPremium={isPremium} size={20} />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* DESKTOP PHOTO THUMBNAILS FILMSTRIP (HIDDEN ON MOBILE) */}
            {!isPhotoHidden && allPhotos.length > 1 && (
              <div className="hidden lg:grid grid-cols-4 gap-2 bg-white p-2.5 rounded-2xl border border-slate-200/80 shadow-2xs">
                {allPhotos.slice(0, 4).map((pItem, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActivePhotoIndex(idx)}
                    className={`relative aspect-square rounded-xl overflow-hidden border-2 transition cursor-pointer ${
                      activePhotoIndex === idx
                        ? 'border-[#E21E5B] shadow-sm'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={getOptimizedImageUrl(pItem.photoUrl, profileData.userId, profileData.gender)}
                      alt={`Photo ${idx + 1}`}
                      className="w-full h-full object-cover object-top"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* 📷 INDEPENDENT INCOMING PHOTO REQUEST BANNER (Works on Mobile & Desktop even when Connected!) */}
            {hasRequestedMyPhoto && (
              <div className="mx-3 lg:mx-0 mt-3 p-3.5 rounded-2xl bg-gradient-to-r from-amber-50 via-rose-50/70 to-amber-50 border border-amber-200/80 shadow-xs flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    <Lock size={16} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-slate-900 truncate">
                      {fullName.split(' ')[0]} requested your photos
                    </div>
                    <div className="text-[11px] font-medium text-slate-600">
                      Allow access to unlock your private gallery for them
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={(e) => handleInteraction(e, 'PHOTO_REQUEST', 'DECLINED')}
                    className="px-3 py-1.5 rounded-full bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold border border-slate-200 cursor-pointer transition active:scale-95"
                  >
                    Deny
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={(e) => handleInteraction(e, 'PHOTO_REQUEST', 'ACCEPTED')}
                    className="px-3.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow-sm cursor-pointer transition active:scale-95"
                  >
                    Allow
                  </button>
                </div>
              </div>
            )}

            {/* DESKTOP STICKY PROFILE ACTION BAR (HIDDEN ON MOBILE) */}
            <div className="hidden lg:block bg-white rounded-3xl p-5 border border-slate-200/80 shadow-[0_2px_14px_rgba(15,23,42,0.03)] space-y-4">
              {isInterestReceived ? (
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={(e) => handleInteraction(e, 'INTEREST', 'DECLINED')}
                    disabled={actionLoading}
                    className="py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition"
                  >
                    <X size={16} />
                    <span>Decline</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleInteraction(e, 'INTEREST', 'ACCEPTED')}
                    disabled={actionLoading}
                    className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition shadow-sm"
                  >
                    <Check size={16} />
                    <span>Accept</span>
                  </button>
                </div>
              ) : (isInterestDeclined && isInterestDeclinedByMe) ? (
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={(e) => handleInteraction(e, 'INTEREST', 'ACCEPTED')}
                    disabled={actionLoading}
                    className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition shadow-sm"
                  >
                    <Check size={16} />
                    <span>Accept Proposal</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2.5">
                  {!isConnected && (
                    isInterestDeclined ? (
                      <div className="flex-1 py-3 px-4 rounded-xl bg-slate-100 text-slate-500 font-bold text-xs flex items-center justify-center gap-2 cursor-not-allowed select-none">
                        <Ban size={15} />
                        <span>Declined</span>
                      </div>
                    ) : isInterestSent ? (
                      <button
                        type="button"
                        onClick={(e) => handleInteraction(e, 'UNDO_INTEREST', 'WITHDRAWN')}
                        disabled={actionLoading}
                        className="flex-1 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition"
                      >
                        <RotateCcw size={15} />
                        <span>Cancel</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => handleInteraction(e, 'INTEREST', 'PENDING')}
                        disabled={actionLoading}
                        className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-[#F43F5E] to-[#BE123C] hover:brightness-110 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition shadow-sm"
                      >
                        <Heart size={16} className="fill-white" />
                        <span>Proposal</span>
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    onClick={handleInitiateChat}
                    disabled={actionLoading}
                    className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#4338CA] hover:brightness-110 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition shadow-sm"
                  >
                    <MessageCircle size={16} className="fill-white" />
                    <span>Say Salam</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => handleInteraction(e, 'SHORTLIST', isShortlisted ? 'NONE' : 'SHORTLISTED')}
                    disabled={actionLoading}
                    className={`p-3 rounded-xl border transition cursor-pointer ${
                      isShortlisted
                        ? 'bg-amber-400 border-amber-300 text-slate-950'
                        : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                    }`}
                    title={isShortlisted ? 'Shortlisted' : 'Shortlist'}
                  >
                    <Bookmark size={17} className={isShortlisted ? 'fill-slate-950' : ''} />
                  </button>
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>
                  Profile ID: <strong className="font-mono text-slate-800">{profileMemberId}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const liveShareUrl = `https://nikahqubool.in/dashboard/profile?userId=${targetUserIdNum}`;
                    if (navigator.clipboard) navigator.clipboard.writeText(liveShareUrl);
                  }}
                  className="inline-flex items-center gap-1 text-[#d91b5c] font-semibold hover:underline cursor-pointer"
                >
                  <Copy size={13} />
                  <span>Copy Link</span>
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT SCROLLABLE BIODATA COLUMN */}
          <div className="lg:col-span-7 space-y-4 min-w-0">

            {/* 🚀 HORIZONTAL UNDERLINE TABS BAR (FLUSH STICKY AT TOP:0 WITH ZERO GAP) */}
            {availableTabs.length > 0 && (
              <div className="sticky top-0 lg:top-[64px] z-40 bg-white border-b border-slate-200/90 px-4 py-0 md:rounded-2xl transition-all">
                <div className="flex items-center gap-6 overflow-x-auto no-scrollbar scroll-smooth">
                  {availableTabs.map((tab) => {
                    const isActive = activeTabId === tab.id;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => scrollToSection(tab.id)}
                        className={`py-3.5 text-[13.5px] whitespace-nowrap transition-all duration-200 cursor-pointer border-b-2 font-bold ${
                          isActive
                            ? 'border-[#E21E5B] text-[#E21E5B]'
                            : 'border-transparent text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 📋 PROFILE SECTIONS STACK */}
            <div className="space-y-4 px-3.5 pt-4 pb-28 md:px-0 md:pt-0 lg:pb-6">

          {/* 1. 👤 BASIC DETAILS */}
          <section id="section-basic" className="bg-white rounded-3xl p-5 md:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)] border border-slate-200/75 space-y-4 scroll-mt-20">
            <div className="flex items-center gap-2">
              <span className="w-1 h-4 rounded-full bg-[#E21E5B]" />
              <h3 className="font-semibold text-[15.5px] md:text-base text-slate-800 tracking-tight">Basic Details</h3>
            </div>
            <div className="space-y-3 pt-0.5">
              {/* Marital Status */}
              <div className="flex items-center gap-3.5">
                <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                  <HeartHandshake size={16} />
                </div>
                <div className="min-w-0">
                  <span className="text-[13.5px] font-medium text-slate-700 block font-sans">
                    {maritalStatus || "Never Married"}
                  </span>
                </div>
              </div>

              {/* Height */}
              {(profileData.height || profileData.Height) && (
                <div className="flex items-center gap-3.5">
                  <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                    <Ruler size={16} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13.5px] font-medium text-slate-700 block font-sans">
                      {profileData.height || profileData.Height}
                    </span>
                  </div>
                </div>
              )}

              {/* Location */}
              {((profileData.currentCityName || profileData.CurrentCityName || profileData.cityName) || profileData.currentStateName || profileData.stateName) && (
                <div className="flex items-center gap-3.5">
                  <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                    <MapPin size={16} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13.5px] font-medium text-slate-700 block font-sans">
                      {[profileData.currentCityName || profileData.CurrentCityName || profileData.cityName, profileData.currentStateName || profileData.CurrentStateName || profileData.stateName, profileData.currentCountryName || profileData.CurrentCountryName || profileData.countryName || profileData.CountryName].filter(Boolean).join(", ")}
                    </span>
                  </div>
                </div>
              )}

              {/* Date of Birth (Shown only when unlocked by server for Paid VIP / Own Profile) */}
              {(profileData.dateOfBirth || profileData.DateOfBirth) && (
                <div className="flex items-center gap-3.5">
                  <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                    <Calendar size={16} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11.5px] text-slate-400 font-medium block">Date of Birth</span>
                    <span className="text-[13.5px] font-medium text-slate-700 block font-sans">
                      {new Date(profileData.dateOfBirth || profileData.DateOfBirth).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </span>
                  </div>
                </div>
              )}

              {/* Language / Mother Tongue */}
              {(profileData.motherTongueName || profileData.MotherTongueName || profileData.motherTongue || profileData.MotherTongue) && (
                <div className="flex items-center gap-3.5">
                  <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                    <Globe size={16} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13.5px] font-medium text-slate-700 block font-sans">
                      {profileData.motherTongueName || profileData.MotherTongueName || profileData.motherTongue || profileData.MotherTongue}
                    </span>
                  </div>
                </div>
              )}

              {/* Sect / Caste / Maslak */}
              {(sectText || maslakText || profileData.casteName || profileData.caste) && (
                <div className="flex items-center gap-3.5">
                  <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                    <Moon size={16} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13.5px] font-medium text-slate-700 block font-sans">
                      {[sectText || "Muslim", profileData.casteName || profileData.caste, maslakText].filter(Boolean).join(", ")}
                    </span>
                  </div>
                </div>
              )}

              {/* Profile Created By */}
              <div className="flex items-center gap-3.5">
                <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                  <User size={16} />
                </div>
                <div className="min-w-0">
                  <span className="text-[13.5px] font-medium text-slate-700 block font-sans">
                    {profileData.profileCreatedForName || profileData.ProfileCreatedForName 
                      ? `Profile created for ${profileData.profileCreatedForName || profileData.ProfileCreatedForName}`
                      : profileData.profileCreatedFor 
                        ? `Profile created for ${profileData.profileCreatedFor}`
                        : "Profile created by Self"}
                  </span>
                </div>
              </div>

              {/* Native Place */}
              {(profileData.nativeCityName || profileData.NativeCityName) && (
                <div className="flex items-center gap-3.5">
                  <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                    <Compass size={16} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13.5px] font-medium text-slate-700 block font-sans">
                      Native: {[profileData.nativeCityName || profileData.NativeCityName, profileData.nativeStateName || profileData.NativeStateName].filter(Boolean).join(", ")}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* 2. 📌 CANDIDATE'S BIO */}
          {(profileData.aboutMe || profileData.AboutMe) && (
            <section id="section-about" className="bg-white rounded-3xl p-5 md:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)] border border-slate-200/75 space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-1 h-4 rounded-full bg-[#E21E5B]" />
                <h3 className="font-semibold text-[15.5px] md:text-base text-slate-800 tracking-tight">
                  {profileData.fullName ? `${String(profileData.fullName).trim().split(' ')[0]}'s Bio` : "Candidate's Bio"}
                </h3>
              </div>
              <div className="text-[13.5px] text-slate-600 leading-relaxed font-normal font-sans">
                <p className={isBioExpanded ? '' : 'line-clamp-3'}>
                  {profileData.aboutMe || profileData.AboutMe}
                </p>
                {String(profileData.aboutMe || profileData.AboutMe).length > 130 && (
                  <button 
                    type="button"
                    onClick={() => setIsBioExpanded(!isBioExpanded)}
                    className="text-[#E21E5B] font-semibold text-xs mt-1.5 hover:underline cursor-pointer inline-flex items-center gap-1"
                  >
                    <span>{isBioExpanded ? 'View Less' : 'View More'}</span>
                  </button>
                )}
              </div>
            </section>
          )}

          {/* 3. 🤝 THINGS YOU BOTH SHARE IN COMMON */}
          {commonTraits.length > 0 && (
            <section className="bg-white rounded-3xl p-5 md:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)] border border-slate-200/75 space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center -space-x-3">
                  <img 
                    src={myAvatarUrl} 
                    alt="You" 
                    className="w-10 h-10 rounded-full border-2 border-white object-cover shadow-sm bg-slate-200" 
                  />
                  <img 
                    src={currentPhotoSrc} 
                    alt={fullName} 
                    className="w-10 h-10 rounded-full border-2 border-white object-cover shadow-sm bg-slate-200" 
                  />
                </div>
                <div>
                  <h4 className="font-semibold text-sm text-slate-800">Things you both share in common</h4>
                  <p className="text-[11.5px] text-slate-400 font-normal">You both have {commonTraits.length} matching preferences</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {commonTraits.map((trait, idx) => (
                  <span 
                    key={idx} 
                    className="px-3 py-1 rounded-full bg-[#FFF5F8] text-[#d91b5c] border border-rose-200/80 text-xs font-medium"
                  >
                    {trait}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* 3. 📱 DIRECT CANDIDATE CONTACT DETAILS CARD */}
          <section id="section-contact" className="space-y-3">
            <h3 className="font-bold text-[17px] md:text-[18px] text-slate-900 tracking-tight px-0.5">
              Contact Details
            </h3>

            <div className="bg-white rounded-2xl p-5 md:p-6 border border-[#FBCFE8] shadow-[0_4px_18px_rgba(226,30,91,0.06)]">
              {!contactData ? (
                /* MASKED CONTACT CARD */
                <div className="space-y-3.5">
                  {/* Masked Phone Row */}
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[#8B6B43] shrink-0">
                      <Phone size={18} strokeWidth={1.7} />
                    </div>
                    <span className="text-[14.5px] font-bold text-slate-900 tracking-wide">
                      {maskedPhoneDisplay}
                    </span>
                  </div>

                  {/* Masked Email Row */}
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[#8B6B43] shrink-0">
                      <Mail size={18} strokeWidth={1.7} />
                    </div>
                    <span className="text-[14.5px] font-bold text-slate-900 tracking-wide truncate">
                      {maskedEmailDisplay}
                    </span>
                  </div>

                  {/* Hairline Divider & CTA */}
                  <div className="border-t border-slate-100 pt-4 mt-4 text-center space-y-3">
                    <p className="text-[15px] font-bold text-slate-900">
                      View contact details
                    </p>

                    {isUserPaid ? (
                      <>
                        <button
                          onClick={handleUnlockContact}
                          disabled={actionLoading}
                          className="w-full max-w-[290px] mx-auto py-3 px-8 rounded-full bg-[#DC1E58] hover:bg-[#BE1248] text-white font-bold text-[14.5px] shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] disabled:opacity-70"
                        >
                          {actionLoading && actionLoadingType === 'VIEW_CONTACT' && (
                            <Loader2 size={17} className="animate-spin text-white" />
                          )}
                          <span>{actionLoading && actionLoadingType === 'VIEW_CONTACT' ? 'Unlocking...' : 'View Contact'}</span>
                        </button>

                        <p className="text-[13px] text-slate-500 font-normal pt-0.5">
                          You currently have <span className="text-[#DC1E58] font-bold">{remainingContactsCount} contacts left</span>
                        </p>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => {
                            setSubscriptionModalTitle("VIP Membership Required");
                            setSubscriptionModalSubtitle("Upgrade to a VIP plan to view verified candidate and family contact details.");
                            setShowSubscriptionModal(true);
                          }}
                          className="w-full max-w-[290px] mx-auto py-3 px-8 rounded-full bg-[#DC1E58] hover:bg-[#BE1248] text-white font-bold text-[14.5px] shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
                        >
                          <Crown size={15} className="text-amber-200 fill-amber-200" />
                          <span>Upgrade to View Contact</span>
                        </button>

                        <p className="text-[13px] text-slate-500 font-normal pt-0.5">
                          Upgrade to VIP to unlock verified phone & email
                        </p>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                /* UNLOCKED CONTACT DETAILS — Ultra-clean 2-row card matching reference */
                <div className="space-y-3.5">
                  {/* Phone Unlocked */}
                  <div className="flex items-center justify-between gap-3">
                    <a
                      href={`tel:${contactData.mobile}`}
                      className="flex items-center gap-3.5 min-w-0 group"
                    >
                      <div className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[#8B6B43] shrink-0">
                        <Phone size={18} strokeWidth={1.7} />
                      </div>
                      <span className="text-[15px] font-bold text-slate-900 tracking-wide truncate group-hover:text-[#DC1E58] transition-colors">
                        {contactData.mobile}
                      </span>
                    </a>
                    <button
                      onClick={() => navigator.clipboard.writeText(contactData.mobile)}
                      className="p-1.5 rounded-lg text-slate-300 hover:text-[#DC1E58] hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                      title="Copy Number"
                    >
                      <Copy size={15} />
                    </button>
                  </div>

                  {/* Email Unlocked */}
                  <div className="flex items-center justify-between gap-3">
                    <a
                      href={`mailto:${contactData.email}`}
                      className="flex items-center gap-3.5 min-w-0 group"
                    >
                      <div className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[#8B6B43] shrink-0">
                        <Mail size={18} strokeWidth={1.7} />
                      </div>
                      <span className="text-[14.5px] font-bold text-slate-900 truncate group-hover:text-[#DC1E58] transition-colors">
                        {contactData.email}
                      </span>
                    </a>
                    <button
                      onClick={() => navigator.clipboard.writeText(contactData.email)}
                      className="p-1.5 rounded-lg text-slate-300 hover:text-[#DC1E58] hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                      title="Copy Email"
                    >
                      <Copy size={15} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* 5. 🎓 EDUCATION & CAREER */}
          {(profileData.highestDegreeName || profileData.HighestDegreeName || profileData.highestDegree || profileData.HighestDegree || profileData.collegeName || profileData.designationName || profileData.designation || profileData.profession || profileData.annualIncome) && (
            <section id="section-education" className="bg-white rounded-3xl p-5 md:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)] border border-slate-200/75 space-y-4 scroll-mt-20">
              <div className="flex items-center gap-2">
                <span className="w-1 h-4 rounded-full bg-[#E21E5B]" />
                <h3 className="font-semibold text-[15.5px] md:text-base text-slate-800 tracking-tight">Education &amp; Career</h3>
              </div>
              <div className="space-y-3.5 pt-0.5">
                {/* Degree */}
                {/* Education */}
                {(profileData.highestDegreeName || profileData.HighestDegreeName || profileData.highestDegree || profileData.HighestDegree || profileData.collegeName || profileData.CollegeName) && (
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                      <GraduationCap size={16} />
                    </div>
                    <div className="min-w-0 pt-0.5">
                      {(profileData.highestDegreeName || profileData.HighestDegreeName || profileData.highestDegree || profileData.HighestDegree) && (
                        <span className="text-[13.5px] font-semibold text-slate-800 block font-sans">
                          {profileData.highestDegreeName || profileData.HighestDegreeName || profileData.highestDegree || profileData.HighestDegree}
                        </span>
                      )}
                      {(profileData.collegeName || profileData.CollegeName) && (
                        <span className="text-xs text-slate-400 font-normal block mt-0.5">
                          {profileData.collegeName || profileData.CollegeName}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Profession / Sector */}
                {(profileData.designationName || profileData.DesignationName || profileData.designation || profileData.profession || profileData.employmentSectorName || profileData.EmploymentSectorName || profileData.employmentSector) && (
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                      <Briefcase size={16} />
                    </div>
                    <div className="min-w-0 pt-0.5">
                      {(profileData.designationName || profileData.DesignationName || profileData.designation || profileData.profession) && (
                        <span className="text-[13.5px] font-semibold text-slate-800 block font-sans">
                          {profileData.designationName || profileData.DesignationName || profileData.designation || profileData.profession}
                        </span>
                      )}
                      {(profileData.employmentSectorName || profileData.EmploymentSectorName || profileData.employmentSector) && (
                        <span className="text-xs text-slate-400 font-normal block mt-0.5">
                          {profileData.employmentSectorName || profileData.EmploymentSectorName || profileData.employmentSector}
                        </span>
                      )}
                      {(profileData.occupationDetails || profileData.OccupationDetails) && (
                        <span className="text-xs text-slate-600 font-medium block mt-0.5">
                          {profileData.occupationDetails || profileData.OccupationDetails}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Income */}
                {(profileData.annualIncome || profileData.AnnualIncome) && (
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                      <Wallet size={16} />
                    </div>
                    <div className="min-w-0 pt-0.5">
                      <span className="text-[13.5px] font-semibold text-slate-800 block font-sans">
                        {profileData.annualIncome || profileData.AnnualIncome}
                      </span>
                      <span className="text-xs text-slate-400 font-normal block mt-0.5">
                        Annual Income
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* 6. 🏡 FAMILY DETAILS */}
          {(() => {
            const isFamilyLockedForFree = !isOwnProfile && !Boolean(profileData.isCurrentUserPaid || profileData.IsCurrentUserPaid);
            const hasFamilySection = Boolean(
              isFamilyLockedForFree ||
              profileData.familyTypeName || profileData.familyType ||
              profileData.fatherName || profileData.FatherName ||
              profileData.fatherOccupation || profileData.FatherOccupation ||
              profileData.motherName || profileData.MotherName ||
              profileData.motherOccupation || profileData.MotherOccupation ||
              (profileData.totalBrothers !== undefined && profileData.totalBrothers !== null && Number(profileData.totalBrothers) > 0) ||
              (profileData.totalSisters !== undefined && profileData.totalSisters !== null && Number(profileData.totalSisters) > 0) ||
              profileData.familyAbout
            );
            if (!hasFamilySection) return null;
            const renderLockedFamilyRow = (label: string, isOcc: boolean = false) => (
              <div
                onClick={() => {
                  setSubscriptionModalSubtitle("Upgrade to VIP to view Father's & Mother's Name and Occupation.");
                  setShowSubscriptionModal(true);
                }}
                className="flex items-start gap-3.5 cursor-pointer group"
              >
                <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                  {isOcc ? <Briefcase size={16} /> : <User size={16} />}
                </div>
                <div className="min-w-0 pt-0.5">
                  <span className="text-[11.5px] text-slate-400 font-medium block">{label}</span>
                  <span className="inline-flex items-center gap-1.5 mt-1 px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-200/80 text-[11.5px] font-bold text-[#d91b5c] group-hover:bg-rose-100 transition-colors">
                    <Lock size={11} />
                    <span>Upgrade to VIP to view</span>
                  </span>
                </div>
              </div>
            );
            return (
            <section id="section-family" className="bg-white rounded-3xl p-5 md:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)] border border-slate-200/75 space-y-4 scroll-mt-20">
              <div className="flex items-center gap-2">
                <span className="w-1 h-4 rounded-full bg-[#E21E5B]" />
                <h3 className="font-semibold text-[15.5px] md:text-base text-slate-800 tracking-tight">Family Details</h3>
              </div>
              <div className="space-y-3.5 pt-0.5">
                {/* Family Location */}
                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                    <MapPin size={16} />
                  </div>
                  <div className="min-w-0 pt-0.5">
                    <span className="text-[11.5px] text-slate-400 font-medium block">Family Lives In</span>
                    <span className="text-[13.5px] font-medium text-slate-800 block mt-0.5">
                      {[profileData.currentCityName || profileData.CurrentCityName || profileData.cityName, profileData.currentStateName || profileData.CurrentStateName || profileData.stateName, profileData.currentCountryName || profileData.CurrentCountryName || profileData.countryName || profileData.CountryName].filter(Boolean).join(", ")}
                    </span>
                  </div>
                </div>

                {/* Native Place */}
                {(profileData.nativeCityName || profileData.NativeCityName) && (
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                      <Compass size={16} />
                    </div>
                    <div className="min-w-0 pt-0.5">
                      <span className="text-[11.5px] text-slate-400 font-medium block">Native Place</span>
                      <span className="text-[13.5px] font-medium text-slate-800 block mt-0.5">
                        {[profileData.nativeCityName || profileData.NativeCityName, profileData.nativeStateName || profileData.NativeStateName].filter(Boolean).join(", ")}
                      </span>
                    </div>
                  </div>
                )}

                {/* Family Background */}
                {(profileData.familyStatusName || profileData.FamilyStatusName || profileData.familyStatus || profileData.familyTypeName || profileData.FamilyTypeName || profileData.familyType) && (
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                      <Users size={16} />
                    </div>
                    <div className="min-w-0 pt-0.5">
                      <span className="text-[11.5px] text-slate-400 font-medium block">Family Background</span>
                      <span className="text-[13.5px] font-medium text-slate-800 block mt-0.5">
                        {[profileData.familyStatusName || profileData.FamilyStatusName || profileData.familyStatus, profileData.familyTypeName || profileData.FamilyTypeName || profileData.familyType].filter(Boolean).join(", ")}
                      </span>
                    </div>
                  </div>
                )}

                {/* 1. Father's Name */}
                {(profileData.fatherName || profileData.FatherName) ? (
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                      <User size={16} />
                    </div>
                    <div className="min-w-0 pt-0.5">
                      <span className="text-[11.5px] text-slate-400 font-medium block">Father&apos;s Name</span>
                      <span className="text-[13.5px] font-medium text-slate-800 block mt-0.5">
                        {profileData.fatherName || profileData.FatherName}
                      </span>
                    </div>
                  </div>
                ) : isFamilyLockedForFree ? renderLockedFamilyRow("Father's Name", false) : null}

                {/* 2. Father's Occupation */}
                {(profileData.fatherOccupationName || profileData.FatherOccupationName || profileData.fatherOccupation || profileData.FatherOccupation) ? (
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                      <Briefcase size={16} />
                    </div>
                    <div className="min-w-0 pt-0.5">
                      <span className="text-[11.5px] text-slate-400 font-medium block">Father&apos;s Occupation</span>
                      <span className="text-[13.5px] font-medium text-slate-800 block mt-0.5">
                        {profileData.fatherOccupationName || profileData.FatherOccupationName || profileData.fatherOccupation || profileData.FatherOccupation}
                      </span>
                    </div>
                  </div>
                ) : isFamilyLockedForFree ? renderLockedFamilyRow("Father's Occupation", true) : null}

                {/* 3. Mother's Name */}
                {(profileData.motherName || profileData.MotherName) ? (
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                      <User size={16} />
                    </div>
                    <div className="min-w-0 pt-0.5">
                      <span className="text-[11.5px] text-slate-400 font-medium block">Mother&apos;s Name</span>
                      <span className="text-[13.5px] font-medium text-slate-800 block mt-0.5">
                        {profileData.motherName || profileData.MotherName}
                      </span>
                    </div>
                  </div>
                ) : isFamilyLockedForFree ? renderLockedFamilyRow("Mother's Name", false) : null}

                {/* 4. Mother's Occupation */}
                {(profileData.motherOccupationName || profileData.MotherOccupationName || profileData.motherOccupation || profileData.MotherOccupation) ? (
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                      <Briefcase size={16} />
                    </div>
                    <div className="min-w-0 pt-0.5">
                      <span className="text-[11.5px] text-slate-400 font-medium block">Mother&apos;s Occupation</span>
                      <span className="text-[13.5px] font-medium text-slate-800 block mt-0.5">
                        {profileData.motherOccupationName || profileData.MotherOccupationName || profileData.motherOccupation || profileData.MotherOccupation}
                      </span>
                    </div>
                  </div>
                ) : isFamilyLockedForFree ? renderLockedFamilyRow("Mother's Occupation", true) : null}

                {/* Siblings — ONLY show when user has > 0 brothers or > 0 sisters */}
                {(Number(profileData.totalBrothers || 0) > 0 || Number(profileData.totalSisters || 0) > 0) && (
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                      <Users size={16} />
                    </div>
                    <div className="min-w-0 pt-0.5">
                      <span className="text-[11.5px] text-slate-400 font-medium block">Brothers &amp; Sisters</span>
                      <span className="text-[13.5px] font-medium text-slate-800 block mt-0.5">
                        {[
                          Number(profileData.totalBrothers || 0) > 0 ? `${profileData.totalBrothers} Brother${Number(profileData.totalBrothers) > 1 ? 's' : ''}${Number(profileData.marriedBrothers || 0) > 0 ? ` (${profileData.marriedBrothers} Married)` : ''}` : null,
                          Number(profileData.totalSisters || 0) > 0 ? `${profileData.totalSisters} Sister${Number(profileData.totalSisters) > 1 ? 's' : ''}${Number(profileData.marriedSisters || 0) > 0 ? ` (${profileData.marriedSisters} Married)` : ''}` : null
                        ].filter(Boolean).join(", ")}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {profileData.familyAbout && (
                <div className="pt-3 border-t border-slate-100">
                  <span className="text-[11.5px] font-medium text-slate-400 block mb-1">About Family</span>
                  <p className="text-xs text-slate-600 leading-relaxed bg-slate-50/70 p-3.5 rounded-2xl border border-slate-100">
                    {profileData.familyAbout}
                  </p>
                </div>
              )}
            </section>
            );
          })()}

          {/* 7. 🕌 RELIGIOUS DETAILS — ONLY show if user actually filled at least 1 religious field */}
          {(() => {
            const cleanRel = (v: any) => {
              if (v === undefined || v === null) return '';
              const s = String(v).trim();
              const low = s.toLowerCase();
              return (s.length > 0 && low !== 'null' && low !== 'undefined' && low !== 'none' && low !== 'n/a' && !low.startsWith('select') && !low.includes('not specified') && !low.includes('not mentioned')) ? s : '';
            };
            const namaz = cleanRel(profileData.namazHabit || profileData.NamazHabit);
            const roza = cleanRel(profileData.rozaHabit || profileData.RozaHabit || profileData.fastingHabit);
            const quran = cleanRel(profileData.quranReading || profileData.QuranReading || profileData.quranHabit);
            const zakat = cleanRel(profileData.zakatHabit || profileData.ZakatHabit);
            const hajj = cleanRel(profileData.hajjUmrah || profileData.HajjUmrah);
            const hijab = cleanRel(profileData.hijabOrBeard || profileData.HijabOrBeard);
            if (!namaz && !roza && !quran && !zakat && !hajj && !hijab) return null;
            return (
              <section id="section-religious" className="bg-white rounded-3xl p-5 md:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)] border border-slate-200/75 space-y-3.5 scroll-mt-20">
                <div className="flex items-center gap-2">
                  <span className="w-1 h-4 rounded-full bg-[#E21E5B]" />
                  <h3 className="font-semibold text-[15.5px] md:text-base text-slate-800 tracking-tight">Religious Details</h3>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  {namaz && (
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FAF8FA] border border-slate-200/80 text-xs font-medium text-slate-700">
                      <span>🕌</span>
                      <span>Namaz: {namaz}</span>
                    </span>
                  )}
                  {roza && (
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FAF8FA] border border-slate-200/80 text-xs font-medium text-slate-700">
                      <Check size={13} className="text-emerald-600 stroke-[2.5]" />
                      <span>Roza: {roza}</span>
                    </span>
                  )}
                  {quran && (
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FAF8FA] border border-slate-200/80 text-xs font-medium text-slate-700">
                      <span>📖</span>
                      <span>Quran: {quran}</span>
                    </span>
                  )}
                  {zakat && (
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FAF8FA] border border-slate-200/80 text-xs font-medium text-slate-700">
                      <span>🤲</span>
                      <span>Zakat: {zakat}</span>
                    </span>
                  )}
                  {hajj && (
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FAF8FA] border border-slate-200/80 text-xs font-medium text-slate-700">
                      <span>🕋</span>
                      <span>Hajj / Umrah: {hajj}</span>
                    </span>
                  )}
                  {hijab && (
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FAF8FA] border border-slate-200/80 text-xs font-medium text-slate-700">
                      <span>✨</span>
                      <span>{hijab}</span>
                    </span>
                  )}
                </div>
              </section>
            );
          })()}

          {/* 8. 🌿 LIFESTYLE & INTEREST — ONLY show if user actually filled at least 1 lifestyle/hobby field */}
          {(() => {
            const cleanLife = (v: any) => {
              if (v === undefined || v === null) return '';
              const s = String(v).trim();
              const low = s.toLowerCase();
              return (s.length > 0 && low !== 'null' && low !== 'undefined' && low !== 'none' && low !== 'n/a' && !low.startsWith('select') && !low.includes('not specified') && !low.includes('not mentioned')) ? s : '';
            };
            const diet = cleanLife(profileData.dietType || profileData.DietType);
            const smoke = cleanLife(profileData.smokeHabit || profileData.SmokeHabit);
            const drink = cleanLife(profileData.drinkHabit || profileData.DrinkHabit);
            const canCookRaw = profileData.canCook;
            const hasCanCook = canCookRaw !== undefined && canCookRaw !== null && String(canCookRaw).trim() !== '';
            const langs = cleanLife(profileData.languagesKnown || profileData.LanguagesKnown);
            const sports = cleanLife(profileData.sports || profileData.Sports);
            const hobbies = cleanLife(profileData.hobbies || profileData.Hobbies);
            const interests = cleanLife(profileData.interests || profileData.Interests);
            if (!diet && !smoke && !drink && !hasCanCook && !langs && !sports && !hobbies && !interests) return null;
            return (
              <section id="section-lifestyle" className="bg-white rounded-3xl p-5 md:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)] border border-slate-200/75 space-y-3.5 scroll-mt-20">
                <div className="flex items-center gap-2">
                  <span className="w-1 h-4 rounded-full bg-[#E21E5B]" />
                  <h3 className="font-semibold text-[15.5px] md:text-base text-slate-800 tracking-tight">Lifestyle &amp; Interest</h3>
                </div>
                {(diet || smoke || drink || hasCanCook || langs || sports) && (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    {diet && (
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FAF8FA] border border-slate-200/80 text-xs font-medium text-slate-700">
                        <span>🍲</span>
                        <span>Diet: {diet}</span>
                      </span>
                    )}
                    {smoke && (
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FAF8FA] border border-slate-200/80 text-xs font-medium text-slate-700">
                        <span>🚭</span>
                        <span>Smoke: {smoke}</span>
                      </span>
                    )}
                    {drink && (
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FAF8FA] border border-slate-200/80 text-xs font-medium text-slate-700">
                        <span>🍷</span>
                        <span>Drink: {drink}</span>
                      </span>
                    )}
                    {hasCanCook && (
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FAF8FA] border border-slate-200/80 text-xs font-medium text-slate-700">
                        <span>🍳</span>
                        <span>Can Cook: {canCookRaw === true ? 'Yes' : (canCookRaw === false ? 'No' : String(canCookRaw))}</span>
                      </span>
                    )}
                    {langs && (
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FAF8FA] border border-slate-200/80 text-xs font-medium text-slate-700">
                        <span>🗣️</span>
                        <span>Languages: {langs}</span>
                      </span>
                    )}
                    {sports && (
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FAF8FA] border border-slate-200/80 text-xs font-medium text-slate-700">
                        <span>⚽</span>
                        <span>Sports: {sports}</span>
                      </span>
                    )}
                  </div>
                )}

                {/* Hobbies / Interests chips */}
                {(hobbies || interests) && (
                  <div className="pt-2.5 border-t border-slate-100 space-y-2.5">
                    {hobbies && (
                      <div>
                        <span className="text-[11.5px] font-medium text-slate-400 block mb-1.5">Hobbies</span>
                        <div className="flex flex-wrap gap-1.5">
                          {hobbies.split(',').filter((x: string) => x.trim()).map((item: string, idx: number) => (
                            <span key={idx} className="px-3 py-1 rounded-full bg-slate-50 text-slate-700 font-medium text-xs border border-slate-200/70">
                              {item.trim()}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {interests && (
                      <div>
                        <span className="text-[11.5px] font-medium text-slate-400 block mb-1.5">Music &amp; Interests</span>
                        <div className="flex flex-wrap gap-1.5">
                          {interests.split(',').filter((x: string) => x.trim()).map((item: string, idx: number) => (
                            <span key={idx} className="px-3 py-1 rounded-full bg-[#FFF5F8] text-[#d91b5c] font-medium text-xs border border-rose-100">
                              {item.trim()}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })()}

          {/* 9. 🎯 PARTNER EXPECTATIONS */}
          {hasAnyPreference && (
            <section id="section-preferences" className="bg-white rounded-3xl p-5 md:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)] border border-slate-200/75 space-y-4 scroll-mt-20">
              <div className="flex items-center gap-2">
                <span className="w-1 h-4 rounded-full bg-[#E21E5B]" />
                <h3 className="font-semibold text-[15.5px] md:text-base text-slate-800 tracking-tight">Partner Expectations</h3>
              </div>

              {/* Note / Message from user */}
              {expectationsNote && (
                <div className="relative p-4 rounded-2xl bg-[#FFF7FA] border border-rose-100/90">
                  <span className="text-[11px] font-medium text-[#d91b5c] block mb-1">In Their Own Words</span>
                  <p className="text-xs sm:text-[13.5px] text-slate-600 italic leading-relaxed font-normal">
                    &ldquo;{expectationsNote}&rdquo;
                  </p>
                </div>
              )}

              {/* Consistent Refined Layout */}
              <div className="space-y-3.5 pt-0.5">
                {/* 1. Preferred Age */}
                {prefAgeText && (
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                      <Calendar size={16} />
                    </div>
                    <div className="min-w-0 pt-0.5">
                      <span className="text-[11.5px] text-slate-400 font-medium block">Preferred Age</span>
                      <span className="text-[13.5px] font-medium text-slate-800 block mt-0.5">
                        {prefAgeText}
                      </span>
                    </div>
                  </div>
                )}

                {/* 2. Preferred Height */}
                {prefHeightText && (
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                      <Ruler size={16} />
                    </div>
                    <div className="min-w-0 pt-0.5">
                      <span className="text-[11.5px] text-slate-400 font-medium block">Preferred Height</span>
                      <span className="text-[13.5px] font-medium text-slate-800 block mt-0.5">
                        {prefHeightText}
                      </span>
                    </div>
                  </div>
                )}

                {/* 3. Preferred Marital Status */}
                {prefMaritalStatusList.length > 0 && (
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                      <Heart size={16} />
                    </div>
                    <div className="min-w-0 pt-0.5">
                      <span className="text-[11.5px] text-slate-400 font-medium block">Preferred Marital Status</span>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {prefMaritalStatusList.map((item, idx) => (
                          <span key={idx} className="px-3 py-1 rounded-full bg-slate-50 text-slate-700 font-medium text-xs border border-slate-200/70">
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* 4. Preferred Sect & Caste */}
                {(prefSectList.length > 0 || prefCasteList.length > 0) && (
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                      <Compass size={16} />
                    </div>
                    <div className="min-w-0 pt-0.5">
                      <span className="text-[11.5px] text-slate-400 font-medium block">Community &amp; Sect</span>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {prefSectList.map((s, idx) => (
                          <span key={`sect-${idx}`} className="px-3 py-1 rounded-full bg-[#FFF5F8] text-[#d91b5c] font-medium text-xs border border-rose-100">
                            {s}
                          </span>
                        ))}
                        {prefCasteList.map((c, idx) => (
                          <span key={`caste-${idx}`} className="px-3 py-1 rounded-full bg-slate-50 text-slate-700 font-medium text-xs border border-slate-200/70">
                            {c}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* 5. Preferred Education */}
                {prefEducationList.length > 0 && (
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                      <GraduationCap size={16} />
                    </div>
                    <div className="min-w-0 pt-0.5">
                      <span className="text-[11.5px] text-slate-400 font-medium block">Preferred Education</span>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {prefEducationList.map((edu, idx) => (
                          <span key={idx} className="px-3 py-1 rounded-full bg-slate-50 text-slate-700 font-medium text-xs border border-slate-200/70">
                            {edu}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* 6. Preferred Profession */}
                {prefOccupationList.length > 0 && (
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                      <Briefcase size={16} />
                    </div>
                    <div className="min-w-0 pt-0.5">
                      <span className="text-[11.5px] text-slate-400 font-medium block">Preferred Profession</span>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {prefOccupationList.map((occ, idx) => (
                          <span key={idx} className="px-3 py-1 rounded-full bg-slate-50 text-slate-700 font-medium text-xs border border-slate-200/70">
                            {occ}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* 7. Preferred Location (Country / State / City — Resolved Names Only) */}
                {prefLocationText && (
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                      <MapPin size={16} />
                    </div>
                    <div className="min-w-0 pt-0.5 space-y-1">
                      <span className="text-[11.5px] text-slate-400 font-medium block">Preferred Location</span>
                      {prefCountryText && (
                        <span className="text-[13.5px] font-medium text-slate-800 block">
                          <span className="text-slate-400 font-normal">Country: </span>{prefCountryText}
                        </span>
                      )}
                      {prefStateText && (
                        <span className="text-[13.5px] font-medium text-slate-800 block">
                          <span className="text-slate-400 font-normal">State: </span>{prefStateText}
                        </span>
                      )}
                      {prefCityText && (
                        <span className="text-[13.5px] font-medium text-slate-800 block">
                          <span className="text-slate-400 font-normal">City: </span>{prefCityText}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* 8. Preferred Mother Tongue */}
                {prefMotherTongueList.length > 0 && (
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                      <Globe size={16} />
                    </div>
                    <div className="min-w-0 pt-0.5">
                      <span className="text-[11.5px] text-slate-400 font-medium block">Preferred Mother Tongue</span>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {prefMotherTongueList.map((lang, idx) => (
                          <span key={idx} className="px-3 py-1 rounded-full bg-slate-50 text-slate-700 font-medium text-xs border border-slate-200/70">
                            {lang}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* 9. Religious Practices */}
                {(prefNamazList.length > 0 || prefHijabBeardList.length > 0) && (
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-[#FFF5F8] border border-rose-100/90 flex items-center justify-center text-[#d91b5c] shrink-0">
                      <Moon size={16} />
                    </div>
                    <div className="min-w-0 pt-0.5">
                      <span className="text-[11.5px] text-slate-400 font-medium block">Religious Practices</span>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {prefNamazList.map((item, idx) => (
                          <span key={`namaz-${idx}`} className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-medium text-xs border border-emerald-100">
                            🕌 {item}
                          </span>
                        ))}
                        {prefHijabBeardList.map((item, idx) => (
                          <span key={`hijab-${idx}`} className="px-3 py-1 rounded-full bg-slate-50 text-slate-700 font-medium text-xs border border-slate-200/70">
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* 10. 🏷️ MEMBER PROFILE ID CARD (MOBILE ONLY — Floating circular actions stay fixed transparently below!) */}
          <div className="lg:hidden bg-white rounded-2xl p-4 shadow-xs border border-slate-200/80 text-center">
            <div className="inline-flex items-center gap-2">
              <span className="text-xs sm:text-sm font-bold text-slate-700">
                Member Profile ID: <strong className="font-mono text-slate-900 uppercase">{profileMemberId}</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  const liveShareUrl = `https://nikahqubool.in/dashboard/profile?userId=${targetUserIdNum}`;
                  if (navigator.clipboard) {
                    navigator.clipboard.writeText(liveShareUrl);
                  }
                }}
                className="p-1 text-slate-400 hover:text-[#E21E5B] cursor-pointer transition-colors"
                title="Copy live profile link"
              >
                <Copy size={15} />
              </button>
            </div>
          </div>

          </div>
        </div>
        </div>
      </div>

      {/* ✨ IDEA 3: TRANSPARENT FLOATING BOTTOM CIRCULAR ACTION BAR (MOBILE ONLY — ICONS ONLY) */}
      <div className="lg:hidden fixed bottom-3.5 inset-x-0 z-40 pointer-events-none px-6 pb-[env(safe-area-inset-bottom,0px)]">
        <div className="flex items-center justify-center gap-8 sm:gap-10 max-w-md mx-auto">
          {isInterestReceived ? (
            <>
              <motion.button
                type="button"
                whileTap={{ scale: 0.88 }}
                onClick={(e) => handleInteraction(e, 'INTEREST', 'DECLINED')}
                disabled={actionLoading}
                className="pointer-events-auto w-[56px] h-[56px] rounded-full bg-slate-900/95 hover:bg-slate-900 text-white border border-slate-700 flex items-center justify-center shadow-[0_8px_22px_rgba(15,23,42,0.28)] cursor-pointer transition-all"
                aria-label="Decline proposal"
              >
                <X size={24} className="stroke-[2.5]" />
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.88 }}
                onClick={(e) => handleInteraction(e, 'INTEREST', 'ACCEPTED')}
                disabled={actionLoading}
                className="pointer-events-auto w-[56px] h-[56px] rounded-full bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-400/40 flex items-center justify-center shadow-[0_8px_22px_rgba(16,185,129,0.40)] cursor-pointer transition-all"
                aria-label="Accept proposal"
              >
                <Check size={25} className="stroke-[3]" />
              </motion.button>
            </>
          ) : (
            <>
              {/* 1. Save / Saved */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.88 }}
                onClick={(e) => handleInteraction(e, 'SHORTLIST', isShortlisted ? 'NONE' : 'SHORTLISTED')}
                disabled={actionLoading}
                className={`pointer-events-auto w-[56px] h-[56px] rounded-full border flex items-center justify-center shadow-[0_8px_22px_rgba(15,23,42,0.20)] transition-all cursor-pointer ${
                  isShortlisted
                    ? 'bg-gradient-to-br from-amber-400 to-amber-500 border-amber-200 text-slate-950 shadow-amber-400/45'
                    : 'bg-white/95 hover:bg-white border-slate-200 text-slate-800'
                }`}
                aria-label={isShortlisted ? "Saved" : "Save"}
              >
                <Bookmark size={22} className={isShortlisted ? 'fill-slate-950 stroke-[2]' : 'fill-none stroke-[2]'} />
              </motion.button>

              {/* 2. Say Salam */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.88 }}
                onClick={handleInitiateChat}
                disabled={actionLoading}
                className="pointer-events-auto w-[56px] h-[56px] rounded-full bg-gradient-to-br from-[#6366F1] to-[#4338CA] hover:brightness-110 text-white border border-indigo-300/45 flex items-center justify-center shadow-[0_8px_22px_rgba(99,102,241,0.45)] transition-all cursor-pointer"
                aria-label="Say Salam"
              >
                <MessageCircle size={23} className="fill-white stroke-none" />
              </motion.button>

              {/* 3. Proposal / Cancel / Declined (Hidden when Connected — only Save & Say Salam shown!) */}
              {!isConnected && (
                isInterestDeclined && isInterestDeclinedByMe ? (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.88 }}
                    onClick={(e) => handleInteraction(e, 'INTEREST', 'ACCEPTED')}
                    disabled={actionLoading}
                    className="pointer-events-auto w-[56px] h-[56px] rounded-full bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-400/40 flex items-center justify-center shadow-[0_8px_22px_rgba(16,185,129,0.40)] cursor-pointer transition-all"
                    aria-label="Accept proposal"
                  >
                    <Check size={25} className="stroke-[3]" />
                  </motion.button>
                ) : isInterestDeclined ? (
                  <div
                    className="pointer-events-auto w-[56px] h-[56px] rounded-full bg-slate-200/90 text-slate-500 border border-slate-300 flex items-center justify-center shadow-sm cursor-not-allowed"
                    aria-label="Proposal declined"
                  >
                    <Ban size={22} />
                  </div>
                ) : isInterestSent ? (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.88 }}
                    onClick={(e) => handleInteraction(e, 'UNDO_INTEREST', 'WITHDRAWN')}
                    disabled={actionLoading}
                    className="pointer-events-auto w-[56px] h-[56px] rounded-full bg-slate-950/85 hover:bg-slate-900 text-rose-300 border border-rose-300/70 flex items-center justify-center shadow-[0_8px_22px_rgba(15,23,42,0.28)] cursor-pointer transition-all"
                    aria-label="Cancel proposal"
                  >
                    <RotateCcw size={21} className="stroke-[2.2]" />
                  </motion.button>
                ) : (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.88 }}
                    onClick={(e) => handleInteraction(e, 'INTEREST', 'PENDING')}
                    disabled={actionLoading}
                    className="pointer-events-auto w-[56px] h-[56px] rounded-full bg-gradient-to-br from-[#F43F5E] to-[#BE123C] hover:brightness-110 text-white border border-rose-300/50 flex items-center justify-center shadow-[0_8px_24px_rgba(244,63,94,0.48)] cursor-pointer transition-all"
                    aria-label="Send Proposal"
                  >
                    <Heart size={24} className="fill-white stroke-none" />
                  </motion.button>
                )
              )}
            </>
          )}
        </div>
      </div>



      {/* 🖼️ FULL PHOTO GALLERY MODAL (POPUP WITH COUNTER & ARROWS) */}
      {showPhotoModal && !isPhotoHidden && !loading && (
        <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col justify-between p-4 md:p-6 select-none">
          {/* Top Header: Close Button on Left, Counter on Right */}
          <div className="flex items-center justify-between z-20">
            <button 
              onClick={() => setShowPhotoModal(false)}
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all cursor-pointer"
              aria-label="Close"
            >
              <X size={22} />
            </button>

            <span className="text-sm font-bold text-white tracking-wider">
              {activePhotoIndex + 1} / {Math.max(1, allPhotos.length)}
            </span>
          </div>

          {/* Center Image with Prev / Next Navigation Arrows */}
          <div className="relative flex-1 flex items-center justify-center my-4">
            {allPhotos.length > 1 && (
              <button
                type="button"
                onClick={() => setActivePhotoIndex((prev) => (prev > 0 ? prev - 1 : allPhotos.length - 1))}
                className="absolute left-2 md:left-6 z-20 w-11 h-11 rounded-full bg-black/50 hover:bg-black/80 text-white border border-white/20 flex items-center justify-center cursor-pointer transition-all"
                aria-label="Previous Photo"
              >
                <ChevronLeft size={24} />
              </button>
            )}

            <img 
              src={getOptimizedImageUrl(allPhotos[activePhotoIndex]?.photoUrl || currentPhotoSrc, profileData.userId, profileData.gender)} 
              alt={`${fullName} photo ${activePhotoIndex + 1}`}
              className="max-h-[70vh] max-w-full object-contain rounded-xl shadow-2xl transition-all duration-300"
            />

            {allPhotos.length > 1 && (
              <button
                type="button"
                onClick={() => setActivePhotoIndex((prev) => (prev < allPhotos.length - 1 ? prev + 1 : 0))}
                className="absolute right-2 md:right-6 z-20 w-11 h-11 rounded-full bg-black/50 hover:bg-black/80 text-white border border-white/20 flex items-center justify-center cursor-pointer transition-all"
                aria-label="Next Photo"
              >
                <ChevronRight size={24} />
              </button>
            )}
          </div>

          {/* Bottom Horizontal Thumbnails Strip */}
          {allPhotos.length > 1 && (
            <div className="flex items-center justify-center gap-2 overflow-x-auto py-2 z-20 no-scrollbar">
              {allPhotos.map((photo, index) => (
                <button
                  key={index}
                  onClick={() => setActivePhotoIndex(index)}
                  className={`w-14 h-14 rounded-lg overflow-hidden border-2 transition-all cursor-pointer shrink-0 ${
                    activePhotoIndex === index 
                      ? 'border-[#E21E5B] scale-105 shadow-md shadow-rose-500/30' 
                      : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <img 
                    src={getOptimizedImageUrl(photo.photoUrl, profileData.userId, profileData.gender)} 
                    alt="thumb" 
                    className="w-full h-full object-cover" 
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUBSCRIPTION MODAL FOR UNPAID USERS */}
      {showSubscriptionModal && (
        <SubscriptionModal 
          isOpen={showSubscriptionModal} 
          onClose={() => setShowSubscriptionModal(false)}
          title={subscriptionModalTitle}
          subtitle={subscriptionModalSubtitle}
        />
      )}

      {/* 📄 OFFICIAL ISLAMIC BIODATA MODAL */}
      {showBiodataModal && (
        <IslamicBiodataModal
          isOpen={showBiodataModal}
          onClose={() => setShowBiodataModal(false)}
          profile={profileData}
          contactData={contactData}
          isUserPaid={isUserPaid}
          maskedPhone={maskedPhoneDisplay}
          maskedEmail={maskedEmailDisplay}
          isPhotoHidden={isPhotoHidden}
        />
      )}

      {/* ⚡ AI COMPATIBILITY SCORE BREAKDOWN MODAL */}
      {showCompatibilityModal && (
        <CompatibilityScoreModal
          isOpen={showCompatibilityModal}
          onClose={() => setShowCompatibilityModal(false)}
          currentUser={currentUserData}
          targetProfile={profileData}
        />
      )}

      {/* 🚩 REPORT PROFILE MODAL (Saved to Admin Moderation Queue) */}
      {showReportModal && (
        <div className="fixed inset-0 z-[10000] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => !reportSubmitting && setShowReportModal(false)}>
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-full bg-rose-50 text-[#E21E5B] flex items-center justify-center">
                  <Flag size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Report Profile</h3>
                  <p className="text-[11px] text-slate-500">Confidential moderation inquiry ({fullName})</p>
                </div>
              </div>
              <button
                type="button"
                disabled={reportSubmitting}
                onClick={() => setShowReportModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 block">Select Reason</label>
              <div className="grid grid-cols-1 gap-1.5 max-h-52 overflow-y-auto pr-1">
                {[
                  'Fake / Impersonation Profile',
                  'Financial Scam / Asking for Money',
                  'Dowry (Jahez) Demand',
                  'Harassment / Inappropriate Messages',
                  'Already Married / Hidden Marital Status',
                  'Stolen or Misleading Photos',
                  'Underage Suspect (< 18/21 yrs)',
                  'Other Concern',
                ].map((reasonOpt) => (
                  <label
                    key={reasonOpt}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition ${
                      reportReason === reasonOpt
                        ? 'border-[#E21E5B] bg-rose-50/70 text-[#E21E5B]'
                        : 'border-slate-200 bg-slate-50/50 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="reportReason"
                      checked={reportReason === reasonOpt}
                      onChange={() => setReportReason(reasonOpt)}
                      className="accent-[#E21E5B]"
                    />
                    <span>{reasonOpt}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">Additional Details (Optional)</label>
              <textarea
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Share what happened so our moderation team can investigate faster..."
                className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800 outline-none focus:border-[#E21E5B] focus:bg-white"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={reportSubmitting}
                onClick={() => setShowReportModal(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={reportSubmitting}
                onClick={handleSubmitReport}
                className="px-5 py-2.5 rounded-xl bg-[#E21E5B] hover:bg-[#C2185B] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60"
              >
                {reportSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Flag size={14} />}
                <span>{reportSubmitting ? 'Submitting...' : 'Submit Report'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
