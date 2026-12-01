"use client";

import React, { useState, useEffect, useCallback, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Sparkles, Heart, Crown, Eye, Lock,
  ChevronRight, X, Check, Bookmark, MessageCircle,
  Loader2, Ban, RotateCcw, ShieldOff, ArrowRight,
  HeartHandshake, PhoneCall, Camera, MapPin, Briefcase
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast, Toaster } from 'sonner';
import { fetchDashboardApi, fetchNotificationCountsApi, handleInteractionApiCall } from '@/lib/api';
import {
  applyPersistedInteractions,
  saveShortlistState,
  saveInterestSentState,
  savePhotoRequestState,
  getCurrentUserId
} from '@/lib/interactionStore';
import { getAuthToken } from '@/lib/auth';
import { getClientSubscriptionStatus } from '@/lib/subscriptionUtils';
import { getOptimizedImageUrl, DEFAULT_FEMALE_AVATAR } from '@/lib/imageUtils';
import SubscriptionModal from '@/components/dashboard/SubscriptionModal';

type MainTab = 'recent' | 'interests' | 'visitors' | 'contacts' | 'gallery' | 'shortlist';

interface SubTabItem {
  id: string;
  label: string;
}

const SUBTABS_CONFIG: Record<MainTab, SubTabItem[]> = {
  recent: [],
  interests: [
    { id: 'requests', label: 'Awaiting Reply' },
    { id: 'interests-sent', label: 'Sent by You' },
    { id: 'accepted', label: 'Connected' },
    { id: 'declined', label: 'Declined' },
    { id: 'withdrawn', label: 'Recalled' },
    { id: 'blocked', label: 'Restricted' },
  ],
  visitors: [
    { id: 'visitors', label: 'Visited You' },
    { id: 'profiles-viewed', label: 'You Visited' },
  ],
  contacts: [
    { id: 'contact-views-received', label: 'Unlocked Yours' },
    { id: 'contact-views', label: 'You Unlocked' },
  ],
  gallery: [
    { id: 'gallery-requests-received', label: 'Pending In' },
    { id: 'gallery-requests', label: 'Sent Out' },
    { id: 'gallery-requests-accepted', label: 'Permitted' },
    { id: 'gallery-requests-declined', label: 'Declined' },
  ],
  shortlist: [
    { id: 'shortlisted-by-me', label: 'Bookmarked' },
    { id: 'shortlisted-me', label: 'Admired You' },
  ],
};

const MAIN_TABS_LIST: { id: MainTab; label: string; icon: React.ReactNode }[] = [
  { id: 'recent', label: 'Updates', icon: <Sparkles size={13} /> },
  { id: 'interests', label: 'Rishta Box', icon: <HeartHandshake size={13} /> },
  { id: 'visitors', label: 'Footprints', icon: <Eye size={13} /> },
  { id: 'contacts', label: 'Contacts', icon: <PhoneCall size={13} /> },
  { id: 'gallery', label: 'Private Album', icon: <Camera size={13} /> },
  { id: 'shortlist', label: 'Bookmarks', icon: <Bookmark size={13} /> },
];

// Global In-Memory Tab Cache (instantly wiped on any interaction so zero stale UI exists)
const activityTabCache: Record<string, { profiles: any[]; timestamp: number }> = {};

function clearAllActivityCache() {
  Object.keys(activityTabCache).forEach((key) => {
    delete activityTabCache[key];
  });
}

function normalizeMainTab(raw: string | null): MainTab {
  if (!raw) return 'interests';
  if (raw === 'all' || raw === 'recent-feed' || raw === 'recent') return 'recent';
  if (raw in SUBTABS_CONFIG) return raw as MainTab;
  return 'interests';
}

function getDefaultSubTab(mainTab: MainTab): string {
  if (mainTab === 'recent') return 'recent-feed';
  return SUBTABS_CONFIG[mainTab][0].id;
}

function getSeenCountsStorageKey(): string {
  const uid = getCurrentUserId();
  return `nq_activity_seen_counts_${uid || 'active'}`;
}

function loadSeenCounts(): Record<MainTab, number> {
  const fallback: Record<MainTab, number> = {
    recent: 0,
    interests: 0,
    visitors: 0,
    contacts: 0,
    gallery: 0,
    shortlist: 0,
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(getSeenCountsStorageKey());
    if (raw) return { ...fallback, ...JSON.parse(raw) };
  } catch {}
  return fallback;
}

function persistSeenCounts(counts: Record<MainTab, number>) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(getSeenCountsStorageKey(), JSON.stringify(counts));
  } catch {}
}

function parseDateSafe(dateInput: any): Date | null {
  if (!dateInput) return null;
  if (dateInput instanceof Date) return isNaN(dateInput.getTime()) ? null : dateInput;
  let str = String(dateInput).trim();
  if (!str) return null;
  if (/^\d{10,13}$/.test(str)) {
    const num = Number(str);
    const d = new Date(num < 10000000000 ? num * 1000 : num);
    return isNaN(d.getTime()) ? null : d;
  }
  if (!str.includes('T') && str.includes(' ')) str = str.replace(' ', 'T');
  if (!str.endsWith('Z') && !str.includes('+') && !/[+-]\d{2}:\d{2}$/.test(str)) str = `${str}Z`;
  const d = new Date(str);
  return isNaN(d.getTime()) ? null : d;
}

function formatRelativeTime(dateInput: any): string {
  const d = parseDateSafe(dateInput);
  if (!d) return "Just now";

  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  if (diffMs < 90 * 1000) return "Just now";

  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHours = Math.floor(diffMin / 60);

  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHours < 24 && d.toDateString() === now.toDateString()) {
    return `${diffHours} ${diffHours === 1 ? 'hr' : 'hrs'} ago`;
  }

  const yesterday = new Date();
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function getDateBucketLabel(dateInput: any): 'Today' | 'Yesterday' | 'This Week' | 'Earlier' {
  const d = parseDateSafe(dateInput);
  if (!d) return 'Today';
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return 'Today';
  const yesterday = new Date();
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  const diffDays = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
  if (diffDays <= 7) return 'This Week';
  return 'Earlier';
}

function getActivityTimestamp(item: any): number {
  if (!item) return 0;
  const d = parseDateSafe(item.interactionDate || item.InteractionDate || item.createdAt || item.CreatedAt || item.updatedAt || item.UpdatedAt);
  return d ? d.getTime() : 0;
}

function sortActivitiesDescending(list: any[]): any[] {
  if (!Array.isArray(list) || list.length <= 1) return list;
  return [...list].sort((a, b) => {
    const timeB = getActivityTimestamp(b);
    const timeA = getActivityTimestamp(a);
    if (timeB !== timeA) return timeB - timeA;
    return (Number(b.userId || b.UserId) || 0) - (Number(a.userId || a.UserId) || 0);
  });
}

interface CrossActivityBadge {
  key: string;
  label: string;
  icon: 'heart' | 'eye' | 'lock' | 'bookmark';
}

function getCrossActivityBadges(user: any, activeMainTab: MainTab): CrossActivityBadge[] {
  const badges: CrossActivityBadge[] = [];
  const intStatus = String(user.interestStatus || user.InterestStatus || 'None');
  const photoStatus = String(user.photoRequestStatus || user.PhotoRequestStatus || 'None');
  const isPendingInterest = intStatus === 'ReceivedPending' || Boolean(user.isInterestReceived || user.IsInterestReceived);
  const hasVisited = Boolean(user.hasVisitedMe || user.HasVisitedMe);
  const hasPhotoReq = Boolean(user.hasRequestedMyPhoto || user.HasRequestedMyPhoto) || photoStatus === 'ReceivedPending';
  const hasShortlisted = Boolean(user.hasShortlistedMe || user.HasShortlistedMe);

  if (activeMainTab !== 'interests' && isPendingInterest) {
    badges.push({ key: 'interest', label: 'Sent proposal too', icon: 'heart' });
  }
  if (activeMainTab !== 'gallery' && hasPhotoReq) {
    badges.push({ key: 'photo', label: 'Requested album too', icon: 'lock' });
  }
  if (activeMainTab !== 'visitors' && hasVisited) {
    badges.push({ key: 'visit', label: 'Visited profile too', icon: 'eye' });
  }
  if (activeMainTab !== 'shortlist' && hasShortlisted) {
    badges.push({ key: 'shortlist', label: 'Bookmarked you', icon: 'bookmark' });
  }

  if (activeMainTab === 'recent') {
    const lastType = String(user.lastActivityType || user.LastActivityType || '').toUpperCase();
    return badges
      .filter((b) => {
        if (b.key === 'interest' && (lastType === 'INTEREST' || isPendingInterest)) return false;
        if (b.key === 'photo' && lastType === 'PHOTO_REQUEST') return false;
        if (b.key === 'visit' && lastType === 'PROFILE_VIEW') return false;
        if (b.key === 'shortlist' && lastType === 'SHORTLIST') return false;
        return true;
      })
      .slice(0, 2);
  }

  return badges.slice(0, 2);
}

function ActivityContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialMainTab: MainTab = normalizeMainTab(searchParams.get('cat'));
  const rawTabParam = searchParams.get('tab');
  const validSubTabs = SUBTABS_CONFIG[initialMainTab].map((t) => t.id);
  const initialSubTab =
    initialMainTab === 'recent'
      ? 'recent-feed'
      : rawTabParam && validSubTabs.includes(rawTabParam)
        ? rawTabParam
        : getDefaultSubTab(initialMainTab);

  const [activeMainTab, setActiveMainTab] = useState<MainTab>(initialMainTab);
  const [activeSubTab, setActiveSubTab] = useState<string>(initialSubTab);

  const lastSubTabMapRef = useRef<Record<MainTab, string>>({
    recent: 'recent-feed',
    interests: 'requests',
    visitors: 'visitors',
    contacts: 'contact-views-received',
    gallery: 'gallery-requests-received',
    shortlist: 'shortlisted-by-me',
  });

  const [liveCounts, setLiveCounts] = useState<Record<MainTab, number>>({
    recent: 0,
    interests: 0,
    visitors: 0,
    contacts: 0,
    gallery: 0,
    shortlist: 0,
  });
  const [seenCounts, setSeenCounts] = useState<Record<MainTab, number>>(() => loadSeenCounts());
  const [countsLoaded, setCountsLoaded] = useState(false);

  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const subTabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    tabRefs.current[activeMainTab]?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [activeMainTab]);

  useEffect(() => {
    subTabRefs.current[activeSubTab]?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [activeSubTab]);

  const [profiles, setProfiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchingMore, setFetchingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [burstByUser, setBurstByUser] = useState<Record<number, { id: number; x: number; kind: 'heart' | 'check' }[]>>({});
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [actionInProgress, setActionInProgress] = useState<Record<number, boolean>>({});

  const triggerCardBurst = (userId: number, kind: 'heart' | 'check') => {
    const particles = Array.from({ length: 7 }).map((_, i) => ({
      id: Date.now() + i + Math.random(),
      x: (Math.random() - 0.5) * 110,
      kind,
    }));
    setBurstByUser((prev) => ({ ...prev, [userId]: [...(prev[userId] || []), ...particles] }));
    setTimeout(() => {
      setBurstByUser((prev) => ({
        ...prev,
        [userId]: (prev[userId] || []).filter((p) => !particles.some((np) => np.id === p.id)),
      }));
    }, 1200);
  };

  const getToken = useCallback(() => getAuthToken(), []);
  const activeSubTabRef = useRef(activeSubTab);
  const activeMainTabRef = useRef(activeMainTab);
  useEffect(() => { activeSubTabRef.current = activeSubTab; }, [activeSubTab]);
  useEffect(() => { activeMainTabRef.current = activeMainTab; }, [activeMainTab]);

  const refreshTabCounts = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    try {
      const res = await fetchNotificationCountsApi(token);
      if (res?.success && res.data) {
        const d = res.data;
        const reqC = Number(d.requestsCount ?? d.RequestsCount ?? 0);
        const galC = Number(d.photosCount ?? d.PhotosCount ?? 0);
        const visC = Number(d.visitorsCount ?? d.VisitorsCount ?? 0);
        const conC = Number(d.contactViewsReceivedCount ?? d.ContactViewsReceivedCount ?? 0);
        const shoC = Number(d.shortlistedMeCount ?? d.ShortlistedMeCount ?? 0);

        const nextLive: Record<MainTab, number> = {
          recent: reqC + galC + visC + conC + shoC,
          interests: reqC,
          visitors: visC,
          contacts: conC,
          gallery: galC,
          shortlist: shoC,
        };
        setLiveCounts(nextLive);
        setSeenCounts((prev) => {
          const updated = { ...prev };
          (Object.keys(nextLive) as MainTab[]).forEach((k) => {
            if (nextLive[k] < updated[k]) updated[k] = nextLive[k];
          });
          updated[activeMainTabRef.current] = nextLive[activeMainTabRef.current];
          persistSeenCounts(updated);
          return updated;
        });
        setCountsLoaded(true);
      }
    } catch {}
  }, [getToken]);

  useEffect(() => {
    refreshTabCounts();
  }, [refreshTabCounts]);

  useEffect(() => {
    if (!countsLoaded) return;
    setSeenCounts((prev) => {
      if (prev[activeMainTab] === liveCounts[activeMainTab]) return prev;
      const updated = { ...prev, [activeMainTab]: liveCounts[activeMainTab] };
      persistSeenCounts(updated);
      return updated;
    });
  }, [activeMainTab, liveCounts, countsLoaded]);

  useEffect(() => {
    const catParam = searchParams.get('cat');
    const tabParam = searchParams.get('tab');
    if (catParam) {
      const normCat = normalizeMainTab(catParam);
      setActiveMainTab(normCat);
      if (normCat === 'recent') {
        setActiveSubTab('recent-feed');
      } else {
        const validIds = SUBTABS_CONFIG[normCat].map((t) => t.id);
        const nextSub = tabParam && validIds.includes(tabParam) ? tabParam : getDefaultSubTab(normCat);
        lastSubTabMapRef.current[normCat] = nextSub;
        setActiveSubTab(nextSub);
      }
    }
  }, [searchParams]);

  const loadData = useCallback(async (tabName: string, pageNum: number, append: boolean = false) => {
    const token = getToken();
    if (!token) return;

    if (pageNum === 1) {
      if (activityTabCache[tabName]?.profiles?.length > 0 && Date.now() - activityTabCache[tabName].timestamp < 30000) {
        setProfiles(applyPersistedInteractions(activityTabCache[tabName].profiles));
        setLoading(false);
      } else {
        setProfiles([]);
        setLoading(true);
      }
    } else {
      setFetchingMore(true);
    }

    try {
      const res = await fetchDashboardApi(tabName, pageNum, token);
      if (activeSubTabRef.current !== tabName) return;

      if (res && res.success && res.data) {
        const rawList = Array.isArray(res.data)
          ? res.data
          : (res.data?.profiles || res.data?.Profiles || (Array.isArray(res.data?.data) ? res.data.data : []));

        const sorted = applyPersistedInteractions(sortActivitiesDescending(rawList));
        if (append) {
          setProfiles((prev) => {
            const seenIds = new Set(prev.map((x) => Number(x.userId || x.UserId)));
            const uniqueNew = sorted.filter((x) => !seenIds.has(Number(x.userId || x.UserId)));
            return applyPersistedInteractions(sortActivitiesDescending([...prev, ...uniqueNew]));
          });
        } else {
          setProfiles(sorted);
          activityTabCache[tabName] = { profiles: sorted, timestamp: Date.now() };
        }
        setHasMore(rawList.length >= 20);
      }
    } catch (err) {
      console.error("Error loading activity:", err);
    } finally {
      setLoading(false);
      setFetchingMore(false);
    }
  }, [getToken]);

  useEffect(() => {
    const handleScroll = () => {
      if (loading || fetchingMore || !hasMore) return;
      if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 400) {
        setPage((prev) => {
          const nextPage = prev + 1;
          loadData(activeSubTab, nextPage, true);
          return nextPage;
        });
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [loading, fetchingMore, hasMore, activeSubTab, loadData]);

  useEffect(() => {
    try {
      router.prefetch('/dashboard/profile');
      router.prefetch('/dashboard');
      router.prefetch('/dashboard/find-match');
      router.prefetch('/dashboard/messages');
      router.prefetch('/dashboard/my-profile');
    } catch {}
    setPage(1);
    setHasMore(true);
    loadData(activeSubTab, 1, false);
  }, [activeSubTab, loadData, router]);

  useEffect(() => {
    const handleShortlistUpdate = (e: any) => {
      const { userId, isShortlisted } = e.detail || {};
      if (!userId) return;
      clearAllActivityCache();
      setProfiles((prev) => {
        if (activeSubTabRef.current === 'shortlisted-by-me' && !isShortlisted) {
          return prev.filter((p) => Number(p.userId || p.UserId) !== Number(userId));
        }
        return prev.map((p) =>
          Number(p.userId || p.UserId) === Number(userId)
            ? { ...p, isShortlisted, IsShortlisted: isShortlisted }
            : p
        );
      });
    };

    const handleInterestUpdate = (e: any) => {
      const { userId, status } = e.detail || {};
      if (!userId) return;
      clearAllActivityCache();
      const targetId = Number(userId);
      setProfiles((prev) => {
        if (status === 'ACCEPTED' || status === 'DECLINED') {
          if (activeSubTabRef.current === 'requests' || activeSubTabRef.current === 'declined') {
            return prev.filter((p) => Number(p.userId || p.UserId) !== targetId);
          }
          return prev.map((p) =>
            Number(p.userId || p.UserId) === targetId
              ? {
                  ...p,
                  interestStatus: status === 'ACCEPTED' ? 'Accepted' : 'Declined',
                  InterestStatus: status === 'ACCEPTED' ? 'Accepted' : 'Declined',
                  isInterestReceived: false,
                  IsInterestReceived: false,
                  isInterestSent: false,
                  IsInterestSent: false,
                  isInterestDeclinedByMe: status === 'DECLINED',
                  IsInterestDeclinedByMe: status === 'DECLINED',
                }
              : p
          );
        }
        if (status === 'WITHDRAWN') {
          if (activeSubTabRef.current === 'interests-sent') {
            return prev.filter((p) => Number(p.userId || p.UserId) !== targetId);
          }
          return prev.map((p) =>
            Number(p.userId || p.UserId) === targetId
              ? { ...p, interestStatus: 'Withdrawn', InterestStatus: 'Withdrawn', isInterestSent: false, IsInterestSent: false, hasSentInterest: false }
              : p
          );
        }
        if (activeSubTabRef.current === 'withdrawn') {
          return prev.filter((p) => Number(p.userId || p.UserId) !== targetId);
        }
        return prev.map((p) =>
          Number(p.userId || p.UserId) === targetId
            ? { ...p, isInterestSent: true, IsInterestSent: true, hasSentInterest: true, interestStatus: 'SentPending', InterestStatus: 'SentPending' }
            : p
        );
      });
    };

    const handlePhotoUpdate = (e: any) => {
      const { userId, status } = e.detail || {};
      if (!userId) return;
      clearAllActivityCache();
      const targetId = Number(userId);
      setProfiles((prev) => {
        if (
          (status === 'ACCEPTED' || status === 'DECLINED') &&
          (activeSubTabRef.current === 'gallery-requests-received' || activeSubTabRef.current === 'gallery-requests-declined')
        ) {
          return prev.filter((p) => Number(p.userId || p.UserId) !== targetId);
        }
        return prev.map((p) =>
          Number(p.userId || p.UserId) === targetId
            ? { ...p, photoRequestStatus: status === 'ACCEPTED' ? 'Accepted' : status === 'DECLINED' ? 'Declined' : 'SentPending', hasRequestedMyPhoto: false, HasRequestedMyPhoto: false }
            : p
        );
      });
    };

    const handleBlockedUpdate = (e: any) => {
      const { userId, isBlocked } = e.detail || {};
      if (!userId) return;
      clearAllActivityCache();
      if (!isBlocked && activeSubTabRef.current === 'blocked') {
        setProfiles((prev) => prev.filter((p) => Number(p.userId || p.UserId) !== Number(userId)));
      }
    };

    window.addEventListener('shortlist_updated', handleShortlistUpdate);
    window.addEventListener('interest_sent_updated', handleInterestUpdate);
    window.addEventListener('photo_request_updated', handlePhotoUpdate);
    window.addEventListener('user_blocked_updated', handleBlockedUpdate);
    return () => {
      window.removeEventListener('shortlist_updated', handleShortlistUpdate);
      window.removeEventListener('interest_sent_updated', handleInterestUpdate);
      window.removeEventListener('photo_request_updated', handlePhotoUpdate);
      window.removeEventListener('user_blocked_updated', handleBlockedUpdate);
    };
  }, []);

  const handleMainTabChange = (mainTab: MainTab, explicitSubTab?: string) => {
    setActiveMainTab(mainTab);
    const nextSub = explicitSubTab || lastSubTabMapRef.current[mainTab] || getDefaultSubTab(mainTab);
    lastSubTabMapRef.current[mainTab] = nextSub;
    setActiveSubTab(nextSub);
    router.replace(`/dashboard/activity?cat=${mainTab}&tab=${nextSub}`);
  };

  const handleSubTabChange = (subTabId: string) => {
    lastSubTabMapRef.current[activeMainTab] = subTabId;
    setActiveSubTab(subTabId);
    router.replace(`/dashboard/activity?cat=${activeMainTab}&tab=${subTabId}`);
  };

  const handleInteraction = async (
    receiverId: number,
    type: 'INTEREST' | 'UNDO_INTEREST' | 'PHOTO_REQUEST' | 'SHORTLIST' | 'UNBLOCK',
    status: 'ACCEPTED' | 'DECLINED' | 'PENDING' | 'WITHDRAWN' | 'SHORTLISTED' | 'NONE' | 'UNBLOCKED'
  ) => {
    const token = getToken();
    if (!token) return;

    if ((type === 'INTEREST' && status === 'PENDING') || (type === 'INTEREST' && status === 'ACCEPTED')) {
      triggerCardBurst(receiverId, type === 'INTEREST' && status === 'ACCEPTED' ? 'check' : 'heart');
    } else if (type === 'PHOTO_REQUEST' && status === 'ACCEPTED') {
      triggerCardBurst(receiverId, 'check');
    }

    setActionInProgress((prev) => ({ ...prev, [receiverId]: true }));
    try {
      const res = await handleInteractionApiCall(receiverId, type, status, token);
      if (res && res.success) {
        clearAllActivityCache();

        if (type === 'UNBLOCK') {
          toast.success("Member restored successfully.");
          setProfiles((prev) => prev.filter((p) => Number(p.userId || p.UserId) !== receiverId));
          refreshTabCounts();
        } else if (type === 'UNDO_INTEREST' || status === 'WITHDRAWN') {
          toast.info("Proposal recalled.");
          saveInterestSentState(receiverId, 'WITHDRAWN');
          if (activeSubTab === 'interests-sent') {
            setProfiles((prev) => prev.filter((p) => Number(p.userId || p.UserId) !== receiverId));
          } else {
            setProfiles((prev) =>
              prev.map((p) =>
                Number(p.userId || p.UserId) === receiverId
                  ? { ...p, interestStatus: 'Withdrawn', InterestStatus: 'Withdrawn', isInterestSent: false, IsInterestSent: false, hasSentInterest: false }
                  : p
              )
            );
          }
          refreshTabCounts();
        } else if (type === 'PHOTO_REQUEST' && status === 'ACCEPTED') {
          toast.success("Private album access granted!");
          savePhotoRequestState(receiverId, 'ACCEPTED');
          if (activeSubTab === 'gallery-requests-received' || activeSubTab === 'gallery-requests-declined') {
            setTimeout(() => {
              setProfiles((prev) => prev.filter((p) => Number(p.userId || p.UserId) !== receiverId));
            }, 320);
          } else {
            setProfiles((prev) =>
              prev.map((p) =>
                Number(p.userId || p.UserId) === receiverId
                  ? { ...p, photoRequestStatus: 'Accepted', hasRequestedMyPhoto: false, HasRequestedMyPhoto: false }
                  : p
              )
            );
          }
          refreshTabCounts();
        } else if (type === 'PHOTO_REQUEST' && status === 'DECLINED') {
          toast.info("Album access request declined.");
          savePhotoRequestState(receiverId, 'DECLINED');
          if (activeSubTab === 'gallery-requests-received') {
            setProfiles((prev) => prev.filter((p) => Number(p.userId || p.UserId) !== receiverId));
          }
          refreshTabCounts();
        } else if (type === 'INTEREST' && status === 'ACCEPTED') {
          toast.success("Mubarak! You are now connected.");
          saveInterestSentState(receiverId, 'ACCEPTED');
          if (activeSubTab === 'requests' || activeSubTab === 'declined') {
            setTimeout(() => {
              setProfiles((prev) => prev.filter((p) => Number(p.userId || p.UserId) !== receiverId));
            }, 320);
          } else {
            setProfiles((prev) =>
              prev.map((p) =>
                Number(p.userId || p.UserId) === receiverId
                  ? { ...p, interestStatus: 'Accepted', InterestStatus: 'Accepted', isInterestReceived: false, IsInterestReceived: false, isInterestSent: false, IsInterestSent: false, isInterestDeclinedByMe: false, IsInterestDeclinedByMe: false }
                  : p
              )
            );
          }
          refreshTabCounts();
        } else if (type === 'INTEREST' && status === 'DECLINED') {
          toast.info("Proposal declined.");
          saveInterestSentState(receiverId, 'DECLINED');
          if (activeSubTab === 'requests') {
            setProfiles((prev) => prev.filter((p) => Number(p.userId || p.UserId) !== receiverId));
          } else {
            setProfiles((prev) =>
              prev.map((p) =>
                Number(p.userId || p.UserId) === receiverId
                  ? { ...p, interestStatus: 'Declined', InterestStatus: 'Declined', isInterestReceived: false, IsInterestReceived: false, isInterestDeclinedByMe: true, IsInterestDeclinedByMe: true }
                  : p
              )
            );
          }
          refreshTabCounts();
        } else if (type === 'INTEREST' && status === 'PENDING') {
          toast.success("Proposal sent successfully!");
          saveInterestSentState(receiverId, 'SENT');
          if (activeSubTab === 'withdrawn') {
            setTimeout(() => {
              setProfiles((prev) => prev.filter((p) => Number(p.userId || p.UserId) !== receiverId));
            }, 320);
          } else {
            setProfiles((prev) =>
              prev.map((p) =>
                Number(p.userId || p.UserId) === receiverId
                  ? { ...p, isInterestSent: true, IsInterestSent: true, hasSentInterest: true, interestStatus: 'SentPending', InterestStatus: 'SentPending' }
                  : p
              )
            );
          }
          refreshTabCounts();
        } else if (type === 'SHORTLIST') {
          setProfiles((prev) => {
            if (activeSubTab === 'shortlisted-by-me' && status === 'NONE') {
              saveShortlistState(receiverId, false);
              return prev.filter((p) => Number(p.userId || p.UserId) !== receiverId);
            }
            return prev.map((p) => {
              if (Number(p.userId || p.UserId) === receiverId) {
                const nextVal = status === 'SHORTLISTED';
                saveShortlistState(receiverId, nextVal);
                return { ...p, isShortlisted: nextVal, IsShortlisted: nextVal };
              }
              return p;
            });
          });
        }
      } else {
        toast.error(res?.message || "Could not complete action.");
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setActionInProgress((prev) => ({ ...prev, [receiverId]: false }));
    }
  };

  const isNavigatingRef = useRef(false);
  const openProfileView = (user: any) => {
    if (isNavigatingRef.current) return;
    isNavigatingRef.current = true;
    setTimeout(() => { isNavigatingRef.current = false; }, 1200);
    const uId = user.userId || user.UserId;
    if (typeof window !== "undefined") {
      sessionStorage.setItem("last_browse_page", `/dashboard/activity?cat=${activeMainTab}&tab=${activeSubTab}`);
      sessionStorage.setItem("viewing_profile_target", JSON.stringify(user));
      localStorage.setItem("viewing_profile_target", JSON.stringify(user));
    }
    router.push(`/dashboard/profile?userId=${uId}`);
  };

  const startChat = (user: any) => {
    const status = getClientSubscriptionStatus();
    if (!status.isPaid || !status.canChat) {
      setShowSubscriptionModal(true);
      return;
    }
    const uId = Number(user.userId || user.UserId);
    const name = user.fullName || user.FullName || user.name || user.Name || 'Member';
    const photo = user.photoUrl || user.PhotoUrl || user.mainPhotoUrl || '';
    if (typeof window !== "undefined") {
      sessionStorage.setItem("last_browse_page", `/dashboard/activity?cat=${activeMainTab}&tab=${activeSubTab}`);
      sessionStorage.setItem('active_chat_target', JSON.stringify({
        userId: uId,
        fullName: name,
        name: name,
        photoUrl: photo,
      }));
    }
    router.push('/dashboard/messages');
  };

  // 100% Original Nikah Qubool Activity Event Copy
  const getActivityHeadline = (user: any, name: string) => {
    const firstName = name.split(' ')[0] || name;
    const isIntDeclinedByMe = Boolean(user.isInterestDeclinedByMe || user.IsInterestDeclinedByMe);
    const isPhotoDeclinedByMe = Boolean(user.isPhotoDeclinedByMe || user.IsPhotoDeclinedByMe);

    if (activeMainTab === 'recent') {
      const intStatus = String(user.interestStatus || user.InterestStatus || 'None');
      const lastType = String(user.lastActivityType || user.LastActivityType || '').toUpperCase();
      if (intStatus === 'ReceivedPending' || lastType === 'INTEREST') return `${firstName} wants to connect with you`;
      if (intStatus === 'Accepted') return `Connected with ${firstName}`;
      if (lastType === 'PHOTO_REQUEST' || Boolean(user.hasRequestedMyPhoto || user.HasRequestedMyPhoto)) return `${firstName} requested private album access`;
      if (lastType === 'CONTACT_VIEW') return `${firstName} unlocked your contact details`;
      if (lastType === 'SHORTLIST' || Boolean(user.hasShortlistedMe || user.HasShortlistedMe)) return `${firstName} bookmarked your profile`;
      if (lastType === 'PROFILE_VIEW' || Boolean(user.hasVisitedMe || user.HasVisitedMe)) return `${firstName} checked your profile`;
      return `${firstName} noticed your profile`;
    }

    if (activeMainTab === 'interests') {
      if (activeSubTab === 'requests') return `${firstName} wants to connect with you`;
      if (activeSubTab === 'interests-sent') return `Proposal sent to ${firstName}`;
      if (activeSubTab === 'accepted') return `Connected with ${firstName}`;
      if (activeSubTab === 'withdrawn') return `Recalled proposal to ${firstName}`;
      if (activeSubTab === 'blocked') return `Restricted ${firstName}'s profile`;
      if (activeSubTab === 'declined') {
        return isIntDeclinedByMe
          ? `You declined ${firstName}'s proposal`
          : `${firstName} declined your proposal`;
      }
    }
    if (activeMainTab === 'gallery') {
      if (activeSubTab === 'gallery-requests-received') return `${firstName} requested private album access`;
      if (activeSubTab === 'gallery-requests') return `Album request sent to ${firstName}`;
      if (activeSubTab === 'gallery-requests-accepted') return `Private album permitted with ${firstName}`;
      if (activeSubTab === 'gallery-requests-declined') {
        return isPhotoDeclinedByMe
          ? `You declined ${firstName}'s album request`
          : `${firstName} declined your album request`;
      }
    }
    if (activeMainTab === 'visitors') {
      if (activeSubTab === 'visitors') return `${firstName} checked your profile`;
      if (activeSubTab === 'profiles-viewed') return `You visited ${firstName}'s profile`;
    }
    if (activeMainTab === 'contacts') {
      if (activeSubTab === 'contact-views-received') return `${firstName} unlocked your contact`;
      if (activeSubTab === 'contact-views') return `You unlocked ${firstName}'s contact`;
    }
    if (activeMainTab === 'shortlist') {
      if (activeSubTab === 'shortlisted-by-me') return `Bookmarked ${firstName}'s profile`;
      if (activeSubTab === 'shortlisted-me') return `${firstName} bookmarked your profile`;
    }
    return `${firstName} noticed your profile`;
  };

  // Nikah Qubool Signature Sculptural Pill-Dock Action Bar
  const renderPillDockButtons = (
    user: any,
    uId: number,
    isShortlisted: boolean,
    isConnected: boolean,
    isInterestSent: boolean,
    isDeclinedByOther: boolean
  ) => (
    <>
      {/* 1. Compact Square-Rounded Bookmark Button */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.92 }}
        onClick={() => handleInteraction(uId, 'SHORTLIST', isShortlisted ? 'NONE' : 'SHORTLISTED')}
        className={`w-12 h-12 shrink-0 rounded-2xl border flex items-center justify-center transition-all cursor-pointer ${
          isShortlisted
            ? 'bg-amber-50 border-amber-300 text-amber-600 shadow-xs'
            : 'bg-slate-50 hover:bg-rose-50/60 border-slate-200/90 text-slate-600 hover:text-[#D91B5C]'
        }`}
        title={isShortlisted ? 'Bookmarked' : 'Bookmark Profile'}
        aria-label={isShortlisted ? 'Bookmarked' : 'Bookmark'}
      >
        <Bookmark size={19} className={isShortlisted ? 'fill-amber-500 text-amber-500' : 'stroke-[2]'} />
      </motion.button>

      {/* 2. Message / Start Conversation Button */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.96 }}
        onClick={() => startChat(user)}
        className={`flex-1 h-12 rounded-2xl font-extrabold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
          isConnected
            ? 'bg-gradient-to-r from-[#0F766E] to-[#115E59] text-white shadow-md shadow-teal-700/20'
            : 'bg-[#1A1025] hover:bg-[#2C1C3D] text-white shadow-xs'
        }`}
      >
        <MessageCircle size={16} className="stroke-[2.2]" />
        <span>{isConnected ? 'Start Chat' : 'Say Salaam'}</span>
      </motion.button>

      {/* 3. Proposal Action Button (Hidden when Connected!) */}
      {!isConnected && (
        isDeclinedByOther ? (
          <div className="flex-1 h-12 rounded-2xl bg-slate-100 border border-slate-200 text-slate-400 font-bold text-xs flex items-center justify-center gap-1.5 cursor-not-allowed">
            <Ban size={14} />
            <span>Declined</span>
          </div>
        ) : isInterestSent ? (
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            disabled={actionInProgress[uId]}
            onClick={() => handleInteraction(uId, 'UNDO_INTEREST', 'WITHDRAWN')}
            className="flex-1 h-12 rounded-2xl bg-rose-50 hover:bg-rose-100/80 border border-rose-200 text-[#C2185B] font-extrabold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            title="Recall sent proposal"
          >
            {actionInProgress[uId] ? <Loader2 size={15} className="animate-spin" /> : <RotateCcw size={15} className="stroke-[2.3]" />}
            <span>Recall</span>
          </motion.button>
        ) : (
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            disabled={actionInProgress[uId]}
            onClick={() => handleInteraction(uId, 'INTEREST', 'PENDING')}
            className="flex-1 h-12 rounded-2xl bg-gradient-to-r from-[#E21E5B] to-[#AD1457] hover:brightness-105 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-rose-500/25 transition-all cursor-pointer"
          >
            {actionInProgress[uId] ? <Loader2 size={15} className="animate-spin" /> : <Heart size={15} className="fill-white stroke-none" />}
            <span>{activeSubTab === 'withdrawn' ? 'Send Again' : 'Send Proposal'}</span>
          </motion.button>
        )
      )}
    </>
  );

  let lastBucketLabel: string | null = null;
  let shownVisitsShortcut = false;
  let shownGalleryShortcut = false;

  return (
    <div className="min-h-screen bg-[#FAF7F5] font-sans text-slate-900 pb-24 selection:bg-[#E21E5B] selection:text-white">
      <Toaster position="top-center" richColors />

      {/* FIXED SIGNATURE SEGMENTED NAVIGATION HEADER */}
      <div className="fixed top-0 lg:top-15 inset-x-0 z-40 bg-white/95 backdrop-blur-md pt-2.5 pb-2.5 px-3.5 border-b border-rose-100/80 shadow-[0_2px_12px_rgba(26,16,37,0.04)]">
        <div className="max-w-md mx-auto space-y-2.5">
          {/* MAIN TAB PILLS WITH ICONS & UNSEEN BADGES */}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {MAIN_TABS_LIST.map((tab) => {
              const isActive = activeMainTab === tab.id;
              const unseenCount = isActive ? 0 : Math.max(0, (liveCounts[tab.id] || 0) - (seenCounts[tab.id] || 0));
              return (
                <button
                  key={tab.id}
                  ref={(el) => { tabRefs.current[tab.id] = el; }}
                  onClick={(e) => {
                    e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                    handleMainTabChange(tab.id);
                  }}
                  className={`shrink-0 px-3.5 py-2 rounded-2xl text-xs font-extrabold transition-all cursor-pointer select-none flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-[#1A1025] text-white shadow-sm'
                      : 'bg-[#FAF5F7] text-slate-600 hover:bg-rose-50 hover:text-[#D91B5C] border border-rose-100/70'
                  }`}
                >
                  <span className={isActive ? 'text-rose-300' : 'text-[#D91B5C]'}>{tab.icon}</span>
                  <span>{tab.label}</span>
                  {unseenCount > 0 && (
                    <motion.span
                      initial={{ scale: 0.6 }}
                      animate={{ scale: 1 }}
                      className="inline-flex items-center justify-center min-w-[17px] h-[17px] px-1 rounded-full bg-[#E21E5B] text-white text-[10px] font-black leading-none"
                    >
                      {unseenCount > 99 ? '99+' : unseenCount}
                    </motion.span>
                  )}
                </button>
              );
            })}
          </div>

          {/* SUB-TAB UNDERLINE STRIP (DISTINCT FROM MAIN PILLS!) */}
          {SUBTABS_CONFIG[activeMainTab].length > 0 && (
            <div className="flex items-center gap-4 overflow-x-auto px-1 pt-0.5 scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
              {SUBTABS_CONFIG[activeMainTab].map((subTab) => {
                const isSelected = activeSubTab === subTab.id;
                return (
                  <button
                    key={subTab.id}
                    ref={(el) => { subTabRefs.current[subTab.id] = el; }}
                    onClick={(e) => {
                      e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                      handleSubTabChange(subTab.id);
                    }}
                    className={`shrink-0 pb-1.5 text-xs relative transition-colors cursor-pointer select-none ${
                      isSelected ? 'text-[#D91B5C] font-black' : 'text-slate-500 font-bold hover:text-slate-800'
                    }`}
                  >
                    <span>{subTab.label}</span>
                    {isSelected && (
                      <motion.div
                        layoutId="nqSubTabBar"
                        transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                        className="absolute bottom-0 inset-x-0 h-[2.5px] rounded-full bg-gradient-to-r from-[#E21E5B] to-[#AD1457]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div
        className={`max-w-md mx-auto px-4 pb-28 space-y-5 ${
          SUBTABS_CONFIG[activeMainTab].length > 0
            ? 'pt-[112px] lg:pt-[168px]'
            : 'pt-[68px] lg:pt-[126px]'
        }`}
      >

        {/* PRIORITY RISHTA SPOTLIGHT (Rishta Box -> Awaiting Reply) */}
        {activeMainTab === 'interests' && activeSubTab === 'requests' && profiles.length > 0 && (
          <div className="bg-white p-4 rounded-[26px] border border-rose-100/90 shadow-[0_6px_22px_rgba(217,27,92,0.06)] space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-[#1A1025] flex items-center gap-1.5">
                  <Sparkles size={14} className="text-[#E21E5B]" />
                  <span>Priority Rishtas</span>
                </h3>
                <p className="text-[11px] font-medium text-slate-500">
                  Members eagerly awaiting your reply
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-rose-50 text-[#D91B5C] text-[10px] font-black border border-rose-100">
                {profiles.length} Pending
              </span>
            </div>

            <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pt-0.5">
              {profiles.slice(0, 5).map((topUser, idx) => {
                const uId = topUser.userId || topUser.UserId;
                const name = topUser.fullName || topUser.FullName || 'Member';
                const age = topUser.age || topUser.Age || 24;
                const city = topUser.cityName || topUser.CityName || 'India';
                const photo = getOptimizedImageUrl(topUser.photoUrl || topUser.PhotoUrl);

                return (
                  <motion.div
                    key={uId || idx}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => openProfileView(topUser)}
                    className="relative shrink-0 w-24 flex flex-col items-center gap-1.5 cursor-pointer group"
                  >
                    <div className="p-0.5 rounded-2xl bg-gradient-to-tr from-[#E21E5B] via-rose-400 to-amber-300 shadow-xs">
                      <img
                        src={photo}
                        alt={name}
                        className="w-20 h-24 rounded-[14px] object-cover object-top border-2 border-white group-hover:scale-[1.03] transition-transform"
                        onError={(e) => { (e.target as HTMLImageElement).src = DEFAULT_FEMALE_AVATAR; }}
                      />
                    </div>
                    <div className="text-center w-full">
                      <div className="text-[11px] font-extrabold text-slate-900 truncate">{name.split(' ')[0]}, {age}</div>
                      <div className="text-[9px] font-medium text-slate-500 truncate">{city}</div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}

        {/* EDITORIAL SPLIT-CARD FEED */}
        {loading ? (
          <div className="space-y-5 pt-1">
            {[1, 2].map((i) => (
              <div key={i} className="bg-white rounded-[28px] overflow-hidden border border-rose-100/70 shadow-xs">
                <div className="p-3.5 flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-slate-200 animate-pulse" />
                  <div className="h-3.5 w-44 bg-slate-200 rounded animate-pulse" />
                </div>
                <div className="aspect-[4/4.2] shimmer-luxury" />
                <div className="p-4 flex gap-2.5">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 animate-pulse" />
                  <div className="flex-1 h-12 rounded-2xl bg-slate-100 animate-pulse" />
                  <div className="flex-1 h-12 rounded-2xl bg-rose-50 animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : profiles.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-[28px] p-9 border border-rose-100/80 shadow-xs text-center space-y-3 mt-4"
          >
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-[#D91B5C] flex items-center justify-center mx-auto border border-rose-100">
              <Sparkles size={24} />
            </div>
            <h3 className="text-base font-black text-[#1A1025]">All Caught Up</h3>
            <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
              No records in this section yet. Browse curated matches to start meaningful conversations.
            </p>
            <button
              onClick={() => router.push('/dashboard/find-match')}
              className="mt-2 px-6 py-2.5 rounded-2xl bg-gradient-to-r from-[#E21E5B] to-[#AD1457] text-white text-xs font-extrabold shadow-md active:scale-95 transition-all cursor-pointer"
            >
              Discover Matches
            </button>
          </motion.div>
        ) : (
          <div className="space-y-5 pt-1">
            <AnimatePresence mode="popLayout">
              {profiles.map((user, idx) => {
                const uId = Number(user.userId || user.UserId);
                const name = user.fullName || user.FullName || 'Member';
                const age = user.age || user.Age || 24;
                const isPremium = Boolean(user.isPremium || user.IsPremium);
                const isOnline = Boolean(user.isOnline || user.IsOnline);
                const location = `${user.cityName || user.CityName || 'India'}${user.stateName || user.StateName ? `, ${user.stateName || user.StateName}` : ''}`;
                const community = `${user.sect || user.Sect || 'Muslim'}${user.caste || user.Caste ? ` • ${user.caste || user.Caste}` : ''}`;
                const profession = user.profession || user.Profession || user.education || user.Education || 'Professional';
                const photoUrl = getOptimizedImageUrl(user.photoUrl || user.PhotoUrl);
                const isShortlisted = Boolean(user.isShortlisted || user.IsShortlisted);

                const rawIntStatus = String(user.interestStatus || user.InterestStatus || 'None');
                const isConnected = rawIntStatus === 'Accepted' || rawIntStatus === 'ACCEPTED' || activeSubTab === 'accepted';
                const isPendingInterestReceived = !isConnected && (
                  activeSubTab === 'requests' ||
                  rawIntStatus === 'ReceivedPending' ||
                  Boolean(user.isInterestReceived || user.IsInterestReceived)
                );
                const isInterestSent = !isConnected && !isPendingInterestReceived && (
                  activeSubTab === 'interests-sent' ||
                  rawIntStatus === 'SentPending' || rawIntStatus === 'Sent' || rawIntStatus === 'SENT' ||
                  Boolean(user.isInterestSent || user.IsInterestSent || user.hasSentInterest)
                );
                const isInterestDeclined = !isConnected && !isPendingInterestReceived && !isInterestSent && (
                  rawIntStatus === 'Declined' || rawIntStatus === 'DECLINED' || activeSubTab === 'declined'
                );
                const isInterestDeclinedByMe = Boolean(user.isInterestDeclinedByMe || user.IsInterestDeclinedByMe);
                const isPhotoDeclinedByMe = Boolean(user.isPhotoDeclinedByMe || user.IsPhotoDeclinedByMe);

                const isBlockedTab = activeMainTab === 'interests' && activeSubTab === 'blocked';
                const isGalleryIncoming = activeMainTab === 'gallery' && activeSubTab === 'gallery-requests-received';
                const isGalleryDeclined = activeMainTab === 'gallery' && activeSubTab === 'gallery-requests-declined';
                const isInterestDeclinedTab = activeMainTab === 'interests' && activeSubTab === 'declined';

                const rawDate = user.interactionDate || user.InteractionDate || user.createdAt || user.CreatedAt;
                const relativeTime = formatRelativeTime(rawDate);
                const headlineText = getActivityHeadline(user, name);
                const crossBadges = isBlockedTab ? [] : getCrossActivityBadges(user, activeMainTab);

                let showDateHeader: string | null = null;
                let inlineJumpPill: { label: string; targetMain: MainTab; targetSub: string } | null = null;
                if (activeMainTab === 'recent') {
                  const bucket = getDateBucketLabel(rawDate);
                  if (bucket !== lastBucketLabel) {
                    showDateHeader = bucket;
                    lastBucketLabel = bucket;
                  }
                  if (idx === 2 && !shownVisitsShortcut) {
                    shownVisitsShortcut = true;
                    inlineJumpPill = { label: 'Explore all footprints', targetMain: 'visitors', targetSub: 'visitors' };
                  } else if (idx === 5 && !shownGalleryShortcut) {
                    shownGalleryShortcut = true;
                    inlineJumpPill = { label: 'Check private album requests', targetMain: 'gallery', targetSub: 'gallery-requests-received' };
                  }
                }

                const bursts = burstByUser[uId] || [];

                return (
                  <motion.div
                    key={`${activeSubTab}_${uId || idx}`}
                    layout
                    initial={{ opacity: 0, y: 14, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 40, scale: 0.94, transition: { duration: 0.22 } }}
                    transition={{ duration: 0.25, ease: 'easeOut' }}
                    className="space-y-2.5"
                  >
                    {showDateHeader && (
                      <div className="pt-1 pb-0.5 flex items-center gap-2.5">
                        <span className="text-[11px] font-black uppercase tracking-wider text-[#1A1025]/70">{showDateHeader}</span>
                        <div className="h-px flex-1 bg-rose-200/50" />
                      </div>
                    )}

                    {/* NIKAH QUBOOL SIGNATURE EDITORIAL SPLIT-CARD */}
                    <article className="bg-white rounded-[28px] overflow-hidden shadow-[0_10px_32px_rgba(26,16,37,0.07)] border border-rose-100/80 group">
                      {/* Card Top Event Ribbon (Integrated Inside Card!) */}
                      <div className="px-4 py-3 flex items-center justify-between gap-2 bg-gradient-to-r from-[#FFF8FA] to-white border-b border-rose-100/60">
                        <div
                          onClick={() => openProfileView(user)}
                          className="flex items-center gap-2.5 min-w-0 cursor-pointer"
                        >
                          <img
                            src={photoUrl}
                            alt={name}
                            className="w-8 h-8 rounded-xl object-cover object-top border border-rose-200/80 shrink-0"
                            onError={(e) => { (e.target as HTMLImageElement).src = DEFAULT_FEMALE_AVATAR; }}
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-[#1A1025] truncate hover:text-[#D91B5C] transition-colors">
                              {headlineText}
                            </div>
                          </div>
                        </div>
                        <span className="shrink-0 text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-0.5 rounded-full border border-slate-100">
                          {relativeTime}
                        </span>
                      </div>

                      {/* Clean Unobstructed Portrait Photo */}
                      <div className="relative aspect-[4/4.2] bg-slate-900 overflow-hidden">
                        <img
                          src={photoUrl}
                          alt={name}
                          onClick={() => openProfileView(user)}
                          className="w-full h-full object-cover object-top cursor-pointer group-hover:scale-[1.03] transition-transform duration-500"
                          onError={(e) => { (e.target as HTMLImageElement).src = DEFAULT_FEMALE_AVATAR; }}
                        />

                        {/* Subtle Bottom Name Vignette Only */}
                        <div
                          className="absolute inset-x-0 bottom-0 h-2/5 pointer-events-none"
                          style={{
                            background: 'linear-gradient(to top, rgba(20,12,28,0.88) 0%, rgba(20,12,28,0.3) 55%, rgba(20,12,28,0) 100%)',
                          }}
                        />

                        {/* Celebration Particles */}
                        <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden">
                          <AnimatePresence>
                            {bursts.map((pt) => (
                              <motion.div
                                key={pt.id}
                                initial={{ opacity: 1, bottom: '20px', left: '50%', x: pt.x, scale: 0.45 }}
                                animate={{
                                  opacity: [1, 1, 0],
                                  bottom: '220px',
                                  x: pt.x * 2,
                                  scale: [0.5, 1.35, 1.7],
                                  rotate: [0, -14, 14, 0],
                                }}
                                transition={{ duration: 1.15, ease: 'easeOut' }}
                                className="absolute"
                              >
                                {pt.kind === 'check' ? (
                                  <Check size={30} className="text-emerald-400 stroke-[3.5] drop-shadow-[0_4px_12px_rgba(16,185,129,0.9)]" />
                                ) : (
                                  <Heart size={30} className="fill-[#E21E5B] text-[#E21E5B] drop-shadow-[0_4px_14px_rgba(226,30,91,0.85)]" />
                                )}
                              </motion.div>
                            ))}
                          </AnimatePresence>
                        </div>

                        {/* Top-Left (VIP / Online) & Top-Right (Cross-Activity Frosted Chips) */}
                        <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2 z-10 pointer-events-none">
                          <div className="flex items-center gap-1.5">
                            {isPremium && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 text-[10px] font-black shadow-md">
                                <Crown size={11} className="fill-slate-950" /> VIP
                              </span>
                            )}
                            {isOnline && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/92 text-slate-900 text-[10px] font-extrabold shadow-sm">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Active
                              </span>
                            )}
                          </div>

                          <div className="flex flex-col items-end gap-1.5">
                            {crossBadges.map((b) => (
                              <span
                                key={b.key}
                                className="px-2.5 py-1 rounded-full bg-[#1A1025]/80 text-white text-[10px] font-bold tracking-tight flex items-center gap-1.5 shadow-md backdrop-blur-md border border-white/20"
                              >
                                {b.icon === 'heart' && <Heart size={10} className="fill-[#FF4D79] text-[#FF4D79] shrink-0" />}
                                {b.icon === 'eye' && <Eye size={10} className="text-sky-300 shrink-0" />}
                                {b.icon === 'lock' && <Lock size={10} className="text-amber-300 shrink-0" />}
                                {b.icon === 'bookmark' && <Bookmark size={10} className="fill-amber-300 text-amber-300 shrink-0" />}
                                <span>{b.label}</span>
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Clean Left-Aligned Name & Location at Bottom Edge of Portrait */}
                        <div
                          onClick={() => openProfileView(user)}
                          className="absolute bottom-3.5 left-4 right-4 z-10 cursor-pointer flex items-end justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <h4 className="text-lg sm:text-xl font-black text-white tracking-tight truncate drop-shadow-xs">
                              {name}, {age}
                            </h4>
                            <p className="text-[11px] font-semibold text-white/90 flex items-center gap-1 mt-0.5 truncate">
                              <MapPin size={11} className="text-rose-300 shrink-0" />
                              <span className="truncate">{location}</span>
                            </p>
                          </div>
                          {isConnected && (
                            <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/95 text-white text-[10px] font-extrabold shadow-xs">
                              <Sparkles size={10} /> Connected
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Pure White Editorial Metadata & Sculptural Pill-Dock Action Footer */}
                      <div className="p-4 bg-white space-y-3.5">
                        <div
                          onClick={() => openProfileView(user)}
                          className="flex items-center flex-wrap gap-1.5 cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF5F7] border border-rose-100/90 text-slate-800 text-[11px] font-bold">
                            <Briefcase size={11} className="text-[#D91B5C] shrink-0" />
                            <span className="truncate max-w-[180px]">{profession}</span>
                          </span>
                          <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/70 text-slate-700 text-[11px] font-semibold">
                            {community}
                          </span>
                        </div>

                        {/* SCULPTURAL PILL-DOCK ACTIONS */}
                        <div className="flex items-center gap-2.5">
                          {isBlockedTab ? (
                            <motion.button
                              type="button"
                              whileHover={{ scale: 1.01 }}
                              whileTap={{ scale: 0.97 }}
                              disabled={actionInProgress[uId]}
                              onClick={() => handleInteraction(uId, 'UNBLOCK', 'UNBLOCKED')}
                              className="w-full h-12 rounded-2xl bg-slate-100 hover:bg-rose-50 text-slate-800 hover:text-[#D91B5C] border border-slate-200 font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
                            >
                              {actionInProgress[uId] ? <Loader2 size={15} className="animate-spin" /> : <ShieldOff size={15} />}
                              <span>Restore & Unblock Member</span>
                            </motion.button>
                          ) : isGalleryIncoming ? (
                            <>
                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.96 }}
                                disabled={actionInProgress[uId]}
                                onClick={() => handleInteraction(uId, 'PHOTO_REQUEST', 'DECLINED')}
                                className="flex-1 h-12 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                              >
                                {actionInProgress[uId] ? <Loader2 size={15} className="animate-spin" /> : <X size={16} className="stroke-[2.5]" />}
                                <span>Decline</span>
                              </motion.button>
                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.96 }}
                                disabled={actionInProgress[uId]}
                                onClick={() => handleInteraction(uId, 'PHOTO_REQUEST', 'ACCEPTED')}
                                className="flex-[1.35] h-12 rounded-2xl bg-gradient-to-r from-[#0F766E] to-emerald-600 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 cursor-pointer"
                              >
                                {actionInProgress[uId] ? <Loader2 size={15} className="animate-spin" /> : <Check size={17} className="stroke-[3]" />}
                                <span>Allow Photos</span>
                              </motion.button>
                            </>
                          ) : isGalleryDeclined && isPhotoDeclinedByMe ? (
                            <>
                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.92 }}
                                onClick={() => handleInteraction(uId, 'SHORTLIST', isShortlisted ? 'NONE' : 'SHORTLISTED')}
                                className={`w-12 h-12 shrink-0 rounded-2xl border flex items-center justify-center cursor-pointer ${
                                  isShortlisted ? 'bg-amber-50 border-amber-300 text-amber-600' : 'bg-slate-50 border-slate-200 text-slate-600'
                                }`}
                              >
                                <Bookmark size={19} className={isShortlisted ? 'fill-amber-500 text-amber-500' : ''} />
                              </motion.button>
                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.96 }}
                                disabled={actionInProgress[uId]}
                                onClick={() => handleInteraction(uId, 'PHOTO_REQUEST', 'ACCEPTED')}
                                className="flex-1 h-12 rounded-2xl bg-gradient-to-r from-[#0F766E] to-emerald-600 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                              >
                                {actionInProgress[uId] ? <Loader2 size={15} className="animate-spin" /> : <Check size={17} className="stroke-[3]" />}
                                <span>Allow Photos Now</span>
                              </motion.button>
                            </>
                          ) : isInterestDeclinedTab ? (
                            isInterestDeclinedByMe ? (
                              <>
                                <motion.button
                                  type="button"
                                  whileTap={{ scale: 0.92 }}
                                  onClick={() => handleInteraction(uId, 'SHORTLIST', isShortlisted ? 'NONE' : 'SHORTLISTED')}
                                  className={`w-12 h-12 shrink-0 rounded-2xl border flex items-center justify-center cursor-pointer ${
                                    isShortlisted ? 'bg-amber-50 border-amber-300 text-amber-600' : 'bg-slate-50 border-slate-200 text-slate-600'
                                  }`}
                                >
                                  <Bookmark size={19} className={isShortlisted ? 'fill-amber-500 text-amber-500' : ''} />
                                </motion.button>
                                <motion.button
                                  type="button"
                                  whileTap={{ scale: 0.96 }}
                                  disabled={actionInProgress[uId]}
                                  onClick={() => handleInteraction(uId, 'INTEREST', 'ACCEPTED')}
                                  className="flex-1 h-12 rounded-2xl bg-gradient-to-r from-[#0F766E] to-emerald-600 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                                >
                                  {actionInProgress[uId] ? <Loader2 size={15} className="animate-spin" /> : <Check size={17} className="stroke-[3]" />}
                                  <span>Reconsider & Accept</span>
                                </motion.button>
                              </>
                            ) : (
                              <>
                                <motion.button
                                  type="button"
                                  whileTap={{ scale: 0.92 }}
                                  onClick={() => handleInteraction(uId, 'SHORTLIST', isShortlisted ? 'NONE' : 'SHORTLISTED')}
                                  className={`w-12 h-12 shrink-0 rounded-2xl border flex items-center justify-center cursor-pointer ${
                                    isShortlisted ? 'bg-amber-50 border-amber-300 text-amber-600' : 'bg-slate-50 border-slate-200 text-slate-600'
                                  }`}
                                >
                                  <Bookmark size={19} className={isShortlisted ? 'fill-amber-500 text-amber-500' : ''} />
                                </motion.button>
                                <div className="flex-1 h-12 rounded-2xl bg-slate-100 border border-slate-200 text-slate-400 font-bold text-xs flex items-center justify-center gap-1.5 cursor-not-allowed">
                                  <Ban size={14} />
                                  <span>Proposal Declined</span>
                                </div>
                              </>
                            )
                          ) : isPendingInterestReceived ? (
                            <>
                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.96 }}
                                disabled={actionInProgress[uId]}
                                onClick={() => handleInteraction(uId, 'INTEREST', 'DECLINED')}
                                className="flex-1 h-12 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                              >
                                {actionInProgress[uId] ? <Loader2 size={15} className="animate-spin" /> : <X size={16} className="stroke-[2.5]" />}
                                <span>Not Now</span>
                              </motion.button>
                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.96 }}
                                disabled={actionInProgress[uId]}
                                onClick={() => handleInteraction(uId, 'INTEREST', 'ACCEPTED')}
                                className="flex-[1.35] h-12 rounded-2xl bg-gradient-to-r from-[#0F766E] to-emerald-600 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 cursor-pointer"
                              >
                                {actionInProgress[uId] ? <Loader2 size={15} className="animate-spin" /> : <Check size={17} className="stroke-[3]" />}
                                <span>Accept Rishta</span>
                              </motion.button>
                            </>
                          ) : (
                            renderPillDockButtons(
                              user,
                              uId,
                              isShortlisted,
                              isConnected,
                              isInterestSent,
                              isInterestDeclined && !isInterestDeclinedByMe
                            )
                          )}
                        </div>
                      </div>
                    </article>

                    {inlineJumpPill && (
                      <div className="pt-1 flex justify-center">
                        <button
                          type="button"
                          onClick={() => handleMainTabChange(inlineJumpPill!.targetMain, inlineJumpPill!.targetSub)}
                          className="px-4 py-2 rounded-2xl border border-rose-200 bg-white hover:bg-rose-50 text-[#D91B5C] text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs transition-all cursor-pointer active:scale-95"
                        >
                          <span>{inlineJumpPill.label}</span>
                          <ArrowRight size={13} />
                        </button>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}

        {fetchingMore && (
          <div className="py-6 flex items-center justify-center gap-2 text-xs font-semibold text-slate-500">
            <Loader2 size={20} className="animate-spin text-[#E21E5B]" />
            <span>Loading more updates...</span>
          </div>
        )}
      </div>

      {showSubscriptionModal && (
        <SubscriptionModal
          isOpen={showSubscriptionModal}
          onClose={() => setShowSubscriptionModal(false)}
          title="VIP Membership Required"
          subtitle="Direct messaging & contact details are exclusive to VIP members."
        />
      )}
    </div>
  );
}

export default function ActivityPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-[#FAF7F5]">
        <Loader2 size={28} className="animate-spin text-[#E21E5B]" />
      </div>
    }>
      <ActivityContent />
    </Suspense>
  );
}
