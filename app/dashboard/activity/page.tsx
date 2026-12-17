"use client";

import React, { useState, useEffect, useCallback, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { confirmWithdrawInterest, showActionFeedback } from '@/components/ConfirmActionSheet';
import {
  Sparkles, Heart, Crown, Eye, Lock,
  X, Check, Bookmark, MessageCircle,
  Loader2, Ban, RotateCcw, ShieldOff, ArrowRight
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
import { markNotifKeysSeen, reconcileNotifSeenCounts } from '@/lib/notificationState';
import { getClientSubscriptionStatus } from '@/lib/subscriptionUtils';
import { getOptimizedImageUrl, getFallbackPhoto, DEFAULT_FEMALE_AVATAR } from '@/lib/imageUtils';
import SubscriptionModal from '@/components/dashboard/SubscriptionModal';
import { useSignalR } from '@/context/SignalRContext';
import {
  parseUtcDateNullable,
  formatIstActivityTime,
  getIstDateBucketLabel,
} from '@/lib/dateUtils';

type MainTab = 'recent' | 'interests' | 'visitors' | 'contacts' | 'gallery' | 'shortlist';

interface SubTabItem {
  id: string;
  label: string;
}

const SUBTABS_CONFIG: Record<MainTab, SubTabItem[]> = {
  recent: [],
  interests: [
    { id: 'requests', label: 'Incoming' },
    { id: 'interests-sent', label: 'Outgoing' },
    { id: 'accepted', label: 'Connected' },
    { id: 'declined', label: 'Declined' },
    { id: 'withdrawn', label: 'Withdrawn' },
  ],
  visitors: [
    { id: 'visitors', label: 'Viewed You' },
    { id: 'profiles-viewed', label: 'You Viewed' },
  ],
  contacts: [
    { id: 'contact-views-received', label: 'Viewed Yours' },
    { id: 'contact-views', label: 'You Viewed' },
  ],
  gallery: [
    { id: 'gallery-requests-received', label: 'Requests In' },
    { id: 'gallery-requests', label: 'Requests Out' },
    { id: 'gallery-requests-accepted', label: 'Unlocked' },
    { id: 'gallery-requests-declined', label: 'Declined' },
  ],
  shortlist: [
    { id: 'shortlisted-by-me', label: 'Saved by Me' },
    { id: 'shortlisted-me', label: 'Saved Me' },
  ],
};

const MAIN_TABS_LIST: { id: MainTab; label: string }[] = [
  { id: 'recent', label: 'All' },
  { id: 'interests', label: 'Proposals' },
  { id: 'visitors', label: 'Visitors' },
  { id: 'contacts', label: 'Contacts' },
  { id: 'gallery', label: 'Photo Access' },
  { id: 'shortlist', label: 'Saved' },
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
  return parseUtcDateNullable(dateInput);
}

function formatRelativeTime(dateInput: any): string {
  return formatIstActivityTime(dateInput);
}

function getDateBucketLabel(dateInput: any): 'Today' | 'Yesterday' | 'Last 7 Days' | 'Earlier' {
  return getIstDateBucketLabel(dateInput);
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
    badges.push({ key: 'interest', label: 'Sent interest too', icon: 'heart' });
  }
  if (activeMainTab !== 'gallery' && hasPhotoReq) {
    badges.push({ key: 'photo', label: 'Requested photos too', icon: 'lock' });
  }
  if (activeMainTab !== 'visitors' && hasVisited) {
    badges.push({ key: 'visit', label: 'Visited profile too', icon: 'eye' });
  }
  if (activeMainTab !== 'shortlist' && hasShortlisted) {
    badges.push({ key: 'shortlist', label: 'Shortlisted you', icon: 'bookmark' });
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
  const { resolvePresence, fetchBulkOnlineStatuses, isConnected: isSignalRConnected } = useSignalR();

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
  const [seenCounts, setSeenCounts] = useState<Record<MainTab, number>>({
    recent: 0,
    interests: 0,
    visitors: 0,
    contacts: 0,
    gallery: 0,
    shortlist: 0,
  });

  useEffect(() => {
    setSeenCounts(loadSeenCounts());
  }, []);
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
        const accC = Number(d.acceptedCount ?? d.AcceptedCount ?? 0);
        const galC = Number(d.photosCount ?? d.PhotosCount ?? 0);
        const visC = Number(d.visitorsCount ?? d.VisitorsCount ?? 0);
        const conC = Number(d.contactViewsReceivedCount ?? d.ContactViewsReceivedCount ?? 0);
        const shoC = Number(d.shortlistedMeCount ?? d.ShortlistedMeCount ?? 0);

        reconcileNotifSeenCounts({
          requestsCount: reqC,
          acceptedCount: accC,
          photosCount: galC,
          visitorsCount: visC,
          contactViewsReceivedCount: conC,
          shortlistedMeCount: shoC,
        });

        const curMain = activeMainTabRef.current;
        const curSub = activeSubTabRef.current;
        if (curMain === 'interests' && curSub === 'accepted') {
          markNotifKeysSeen({ acceptedCount: accC });
        } else if (curMain === 'interests') {
          markNotifKeysSeen({ requestsCount: reqC });
        } else if (curMain === 'gallery') {
          markNotifKeysSeen({ photosCount: galC });
        } else if (curMain === 'visitors') {
          markNotifKeysSeen({ visitorsCount: visC });
        } else if (curMain === 'contacts') {
          markNotifKeysSeen({ contactViewsReceivedCount: conC });
        } else if (curMain === 'shortlist') {
          markNotifKeysSeen({ shortlistedMeCount: shoC });
        } else if (curMain === 'recent') {
          markNotifKeysSeen({
            requestsCount: reqC,
            acceptedCount: accC,
            photosCount: galC,
            visitorsCount: visC,
            contactViewsReceivedCount: conC,
            shortlistedMeCount: shoC,
          });
        }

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
    if (activeMainTab === 'interests' && activeSubTab !== 'accepted') {
      markNotifKeysSeen({ requestsCount: liveCounts.interests });
    } else if (activeMainTab === 'gallery') {
      markNotifKeysSeen({ photosCount: liveCounts.gallery });
    } else if (activeMainTab === 'visitors') {
      markNotifKeysSeen({ visitorsCount: liveCounts.visitors });
    } else if (activeMainTab === 'contacts') {
      markNotifKeysSeen({ contactViewsReceivedCount: liveCounts.contacts });
    } else if (activeMainTab === 'shortlist') {
      markNotifKeysSeen({ shortlistedMeCount: liveCounts.shortlist });
    }
  }, [activeMainTab, activeSubTab, liveCounts, countsLoaded]);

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

        const filteredList = tabName === 'recent-feed'
          ? rawList.filter((u: any) => {
              const st = String(u.interestStatus || u.InterestStatus || '').toLowerCase();
              return Boolean(
                u.isInterestReceived ||
                u.IsInterestReceived ||
                st === 'received' ||
                st === 'receivedpending' ||
                st === 'accepted' ||
                u.hasVisitedMe ||
                u.HasVisitedMe ||
                u.hasShortlistedMe ||
                u.HasShortlistedMe ||
                u.hasRequestedMyPhoto ||
                u.HasRequestedMyPhoto
              );
            })
          : rawList;

        const sorted = applyPersistedInteractions(sortActivitiesDescending(filteredList));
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
    if (profiles.length > 0) {
      const ids = profiles.map((p) => Number(p.userId || p.UserId)).filter((id) => id > 0);
      if (ids.length > 0) fetchBulkOnlineStatuses(ids);
    }
  }, [profiles, isSignalRConnected, fetchBulkOnlineStatuses]);

  useEffect(() => {
    const handleScroll = () => {
      if (loading || fetchingMore || !hasMore) return;
      if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 1400) {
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
    if (!token || actionInProgress[receiverId]) return;

    if (type === 'UNDO_INTEREST' || status === 'WITHDRAWN') {
      const targetUser = profiles.find((p) => Number(p.userId || p.UserId) === receiverId);
      const memberName = targetUser?.fullName || targetUser?.FullName || 'this member';
      const ok = await confirmWithdrawInterest(memberName);
      if (!ok) return;
    }

    if (type === 'INTEREST' && status === 'PENDING') {
      showActionFeedback('Proposal Sent!', 'heart');
    } else if (type === 'INTEREST' && status === 'ACCEPTED') {
      showActionFeedback('Proposal Accepted!', 'accept');
    } else if (type === 'INTEREST' && status === 'DECLINED') {
      showActionFeedback('Proposal Declined', 'neutral');
    } else if (type === 'UNDO_INTEREST' || status === 'WITHDRAWN') {
      showActionFeedback('Proposal Removed', 'undo');
    } else if (type === 'SHORTLIST') {
      const nextShort = status === 'SHORTLISTED';
      showActionFeedback(nextShort ? 'Saved ★' : 'Removed from Saved', nextShort ? 'sparkle' : 'neutral');
    } else if (type === 'PHOTO_REQUEST' && status === 'ACCEPTED') {
      showActionFeedback('Photo Request Accepted!', 'accept');
    } else if (type === 'PHOTO_REQUEST' && status === 'DECLINED') {
      showActionFeedback('Photo Request Declined', 'neutral');
    } else if (type === 'UNBLOCK') {
      showActionFeedback('Member Unblocked', 'neutral');
    }

    // Snapshot for graceful rollback if API fails
    const prevSnapshot = profiles;

    // ⚡ 0ms Optimistic UI: update card immediately on first click (no blocking button spinner!)
    if (type === 'UNBLOCK') {
      setProfiles((prev) => prev.filter((p) => Number(p.userId || p.UserId) !== receiverId));
    } else if (type === 'UNDO_INTEREST' || status === 'WITHDRAWN') {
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
    } else if (type === 'PHOTO_REQUEST' && status === 'ACCEPTED') {
      savePhotoRequestState(receiverId, 'ACCEPTED');
      if (activeSubTab === 'gallery-requests-received' || activeSubTab === 'gallery-requests-declined') {
        setTimeout(() => {
          setProfiles((prev) => prev.filter((p) => Number(p.userId || p.UserId) !== receiverId));
        }, 220);
      } else {
        setProfiles((prev) =>
          prev.map((p) =>
            Number(p.userId || p.UserId) === receiverId
              ? { ...p, photoRequestStatus: 'Accepted', hasRequestedMyPhoto: false, HasRequestedMyPhoto: false }
              : p
          )
        );
      }
    } else if (type === 'PHOTO_REQUEST' && status === 'DECLINED') {
      savePhotoRequestState(receiverId, 'DECLINED');
      if (activeSubTab === 'gallery-requests-received') {
        setProfiles((prev) => prev.filter((p) => Number(p.userId || p.UserId) !== receiverId));
      }
    } else if (type === 'INTEREST' && status === 'ACCEPTED') {
      saveInterestSentState(receiverId, 'ACCEPTED');
      if (activeSubTab === 'requests' || activeSubTab === 'declined') {
        setTimeout(() => {
          setProfiles((prev) => prev.filter((p) => Number(p.userId || p.UserId) !== receiverId));
        }, 220);
      } else {
        setProfiles((prev) =>
          prev.map((p) =>
            Number(p.userId || p.UserId) === receiverId
              ? { ...p, interestStatus: 'Accepted', InterestStatus: 'Accepted', isInterestReceived: false, IsInterestReceived: false, isInterestSent: false, IsInterestSent: false, isInterestDeclinedByMe: false, IsInterestDeclinedByMe: false }
              : p
          )
        );
      }
    } else if (type === 'INTEREST' && status === 'DECLINED') {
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
    } else if (type === 'INTEREST' && status === 'PENDING') {
      saveInterestSentState(receiverId, 'SENT');
      if (activeSubTab === 'withdrawn') {
        setTimeout(() => {
          setProfiles((prev) => prev.filter((p) => Number(p.userId || p.UserId) !== receiverId));
        }, 220);
      } else {
        setProfiles((prev) =>
          prev.map((p) =>
            Number(p.userId || p.UserId) === receiverId
              ? { ...p, isInterestSent: true, IsInterestSent: true, hasSentInterest: true, interestStatus: 'SentPending', InterestStatus: 'SentPending' }
              : p
          )
        );
      }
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

    try {
      const res = await handleInteractionApiCall(receiverId, type, status, token);
      if (res && res.success) {
        clearAllActivityCache();
        refreshTabCounts();
      } else {
        setProfiles(prevSnapshot);
        toast.error(res?.message || "Could not complete action.", { id: 'nq-toast' });
      }
    } catch {
      setProfiles(prevSnapshot);
      toast.error("Something went wrong. Please try again.", { id: 'nq-toast' });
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

  const getActivityHeadline = (user: any, name: string) => {
    const firstName = name.split(' ')[0] || name;
    const isIntDeclinedByMe = Boolean(user.isInterestDeclinedByMe || user.IsInterestDeclinedByMe);
    const isPhotoDeclinedByMe = Boolean(user.isPhotoDeclinedByMe || user.IsPhotoDeclinedByMe);

    if (activeMainTab === 'recent') {
      const intStatus = String(user.interestStatus || user.InterestStatus || 'None').toLowerCase();
      const lastType = String(user.lastActivityType || user.LastActivityType || '').toUpperCase();
      const isRec = Boolean(user.isInterestReceived || user.IsInterestReceived) || intStatus === 'receivedpending' || intStatus === 'received';
      const isSent = Boolean(user.isInterestSent || user.IsInterestSent || user.hasSentInterest) || intStatus === 'sentpending' || intStatus === 'sent' || intStatus === 'pending';
      const hasVisitedMe = Boolean(user.hasVisitedMe || user.HasVisitedMe);
      const hasShortlistedMe = Boolean(user.hasShortlistedMe || user.HasShortlistedMe);
      const isShortlisted = Boolean(user.isShortlisted || user.IsShortlisted);
      const hasRequestedMyPhoto = Boolean(user.hasRequestedMyPhoto || user.HasRequestedMyPhoto);
      const hasRequestedPhoto = Boolean(user.hasRequestedPhoto || user.HasRequestedPhoto);

      if (intStatus === 'accepted') return `You and ${firstName} are connected`;
      if (lastType === 'INTEREST') {
        if (isRec) return `${firstName} sent you a proposal`;
        if (isSent) return `You sent ${firstName} a proposal`;
        return `Proposal activity with ${firstName}`;
      }
      if (lastType === 'PHOTO_REQUEST') {
        if (hasRequestedMyPhoto) return `${firstName} requested your photos`;
        if (hasRequestedPhoto) return `You requested ${firstName}'s photos`;
        return `Photo request with ${firstName}`;
      }
      if (lastType === 'SHORTLIST') {
        if (hasShortlistedMe) return `${firstName} shortlisted your profile`;
        if (isShortlisted) return `You shortlisted ${firstName}`;
        return `Shortlist activity with ${firstName}`;
      }
      if (lastType === 'PROFILE_VIEW') {
        if (hasVisitedMe) return `${firstName} viewed your profile`;
        return `You viewed ${firstName}'s profile`;
      }
      if (lastType === 'CONTACT_VIEW') {
        return `Contact activity with ${firstName}`;
      }
      if (isRec) return `${firstName} sent you a proposal`;
      if (isSent) return `You sent ${firstName} a proposal`;
      if (hasRequestedMyPhoto) return `${firstName} requested your photos`;
      if (hasShortlistedMe) return `${firstName} shortlisted your profile`;
      if (hasVisitedMe) return `${firstName} viewed your profile`;
      return `Recent activity with ${firstName}`;
    }

    if (activeMainTab === 'interests') {
      if (activeSubTab === 'requests') return `${firstName} sent you an interest`;
      if (activeSubTab === 'interests-sent') return `You sent an interest to ${firstName}`;
      if (activeSubTab === 'accepted') return `Connected with ${firstName}`;
      if (activeSubTab === 'withdrawn') return `You withdrew interest for ${firstName}`;
      if (activeSubTab === 'blocked') return `You blocked ${firstName}`;
      if (activeSubTab === 'declined') {
        return isIntDeclinedByMe
          ? `You declined ${firstName}'s interest`
          : `${firstName} declined your interest`;
      }
    }
    if (activeMainTab === 'gallery') {
      if (activeSubTab === 'gallery-requests-received') return `${firstName} requested photo access`;
      if (activeSubTab === 'gallery-requests') return `You requested ${firstName}'s photos`;
      if (activeSubTab === 'gallery-requests-accepted') return `Photo access unlocked with ${firstName}`;
      if (activeSubTab === 'gallery-requests-declined') {
        return isPhotoDeclinedByMe
          ? `You denied ${firstName}'s photo request`
          : `${firstName} denied your photo request`;
      }
    }
    if (activeMainTab === 'visitors') {
      if (activeSubTab === 'visitors') return `${firstName} viewed your profile`;
      if (activeSubTab === 'profiles-viewed') return `You viewed ${firstName}'s profile`;
    }
    if (activeMainTab === 'contacts') {
      if (activeSubTab === 'contact-views-received') return `${firstName} viewed your contact`;
      if (activeSubTab === 'contact-views') return `You viewed ${firstName}'s contact`;
    }
    if (activeMainTab === 'shortlist') {
      if (activeSubTab === 'shortlisted-by-me') return `You shortlisted ${firstName}`;
      if (activeSubTab === 'shortlisted-me') return `${firstName} shortlisted your profile`;
    }
    return `${firstName} interacted with your profile`;
  };

  // Spacious Circular Overlay Action Buttons (matches Dashboard ProfileCard & Nikah Forever sleek circular icon style)
  const renderCircularActionRow = (
    user: any,
    uId: number,
    isShortlisted: boolean,
    isConnected: boolean,
    isInterestSent: boolean,
    isDeclinedByOther: boolean
  ) => (
    <>
      {/* 1. Shortlist */}
      <div className="flex flex-col items-center gap-1.5 min-w-[64px]">
        <motion.button
          type="button"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.88 }}
          onClick={() => handleInteraction(uId, 'SHORTLIST', isShortlisted ? 'NONE' : 'SHORTLISTED')}
          className={`w-[58px] h-[58px] rounded-full backdrop-blur-md border flex items-center justify-center shadow-lg transition-all cursor-pointer ${
            isShortlisted
              ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-amber-400/35'
              : 'bg-black/45 hover:bg-black/65 text-white border-white/25'
          }`}
          aria-label={isShortlisted ? 'Shortlisted' : 'Shortlist'}
        >
          <Bookmark size={23} className={isShortlisted ? 'fill-slate-950 stroke-[2]' : 'fill-none stroke-[2]'} />
        </motion.button>
        <span className={`text-[11px] ${isShortlisted ? 'font-bold text-amber-300' : 'font-semibold text-white/95'}`}>
          {isShortlisted ? 'Shortlisted' : 'Shortlist'}
        </span>
      </div>

      {/* 2. Message */}
      <div className="flex flex-col items-center gap-1.5 min-w-[64px]">
        <motion.button
          type="button"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.88 }}
          onClick={() => startChat(user)}
          className="w-[58px] h-[58px] rounded-full bg-[#5B52F5] hover:bg-[#4C43E8] border border-indigo-300/35 text-white flex items-center justify-center shadow-[0_8px_24px_rgba(91,82,245,0.42)] transition-all cursor-pointer"
          aria-label="Message"
        >
          <MessageCircle size={24} className="fill-white stroke-none" />
        </motion.button>
        <span className="text-[11px] font-semibold text-white/95">Message</span>
      </div>

      {/* 3. Interest / Withdraw (Hidden when Connected!) */}
      {!isConnected && (
        isDeclinedByOther ? (
          <div className="flex flex-col items-center gap-1.5 min-w-[64px] opacity-65">
            <div className="w-[58px] h-[58px] rounded-full bg-white/15 text-white/80 border border-white/20 flex items-center justify-center backdrop-blur-md cursor-not-allowed">
              <Ban size={22} />
            </div>
            <span className="text-[11px] font-semibold text-white/80">Declined</span>
          </div>
        ) : isInterestSent ? (
          <div className="flex flex-col items-center gap-1.5 min-w-[64px]">
            <motion.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.88 }}
              disabled={actionInProgress[uId]}
              onClick={() => handleInteraction(uId, 'UNDO_INTEREST', 'WITHDRAWN')}
              className="w-[58px] h-[58px] rounded-full bg-black/50 hover:bg-black/70 text-white border border-white/25 flex items-center justify-center shadow-lg backdrop-blur-md cursor-pointer transition-all"
              title="Withdraw sent interest"
              aria-label="Withdraw interest"
            >
              {actionInProgress[uId] ? <Loader2 size={21} className="animate-spin text-white" /> : <RotateCcw size={22} className="stroke-[2.2]" />}
            </motion.button>
            <span className="text-[11px] font-semibold text-white/95">Withdraw</span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1.5 min-w-[64px]">
            <motion.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.88 }}
              disabled={actionInProgress[uId]}
              onClick={() => handleInteraction(uId, 'INTEREST', 'PENDING')}
              className="w-[58px] h-[58px] rounded-full bg-[#E21E5B] hover:bg-[#C9184F] text-white border border-rose-300/35 flex items-center justify-center shadow-[0_8px_24px_rgba(226,30,91,0.5)] cursor-pointer transition-all"
              aria-label="Send Interest"
            >
              {actionInProgress[uId] ? <Loader2 size={21} className="animate-spin text-white" /> : <Heart size={25} className="fill-white stroke-none" />}
            </motion.button>
            <span className="text-[11px] font-bold text-white">
              {activeSubTab === 'withdrawn' ? 'Resend' : 'Interest'}
            </span>
          </div>
        )
      )}
    </>
  );

  let lastBucketLabel: string | null = null;
  let shownVisitsShortcut = false;
  let shownGalleryShortcut = false;

  return (
    <div className="min-h-screen bg-white lg:bg-[#F9F8FA] font-sans text-slate-900 pb-24 lg:pb-12 selection:bg-[#E21E5B] selection:text-white">

      {/* FIXED CLEAN WHITE HEADER: DESIGN 1 OBSIDIAN PILL MAIN TABS + ROSE UNDERLINE SUB-TABS */}
      <div className="fixed top-0 lg:top-[60px] inset-x-0 z-40 bg-white/95 backdrop-blur-md pt-3 lg:pt-3.5 px-4 lg:px-6 border-b border-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
        <div className="max-w-md lg:max-w-[1160px] mx-auto space-y-2">
          {/* LEVEL 1: OBSIDIAN PILL MAIN TABS */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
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
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-extrabold transition-all cursor-pointer select-none flex items-center gap-1.5 border ${
                    isActive
                      ? 'bg-[#0F172A] text-white border-[#0F172A] shadow-xs'
                      : 'bg-[#F8FAFC] text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  <span>{tab.label}</span>
                  {unseenCount > 0 && (
                    <span className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1.5 rounded-full text-[10px] font-black leading-none ${
                      isActive ? 'bg-[#DC1E58] text-white' : 'bg-[#FFE4EC] text-[#DC1E58]'
                    }`}>
                      {unseenCount > 99 ? '99+' : unseenCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* LEVEL 2: CLEAN CRIMSON-UNDERLINE SUB-TABS */}
          {SUBTABS_CONFIG[activeMainTab].length > 0 && (
            <div className="flex items-center gap-5 overflow-x-auto border-t border-slate-100 scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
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
                    className={`shrink-0 py-2.5 text-xs font-bold transition-all cursor-pointer select-none border-b-2 ${
                      isSelected
                        ? 'border-[#DC1E58] text-[#DC1E58]'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {subTab.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div
        className={`max-w-md lg:max-w-[1260px] mx-auto px-4 lg:px-6 pb-28 lg:pb-12 space-y-6 ${
          SUBTABS_CONFIG[activeMainTab].length > 0
            ? 'pt-[118px] lg:pt-[134px]'
            : 'pt-[68px] lg:pt-[134px]'
        }`}
      >
        {/* WHO VIEWED YOU VIP TEASER BANNER (Profile Visits -> Viewed My Profile, ONLY for Free or Expired users) */}
        {activeSubTab === 'visitors' && !getClientSubscriptionStatus().isPaid && profiles.length > 0 && (
          <button
            type="button"
            onClick={() => setShowSubscriptionModal(true)}
            className="w-full text-left p-4 rounded-2xl bg-gradient-to-r from-[#FFF0F5] via-[#FFF6E9] to-[#FFF0F5] border border-[#E21E5B]/25 shadow-[0_6px_18px_rgba(226,30,91,0.08)] flex items-center gap-3.5 hover:shadow-[0_8px_22px_rgba(226,30,91,0.14)] active:scale-[0.99] transition-all cursor-pointer"
          >
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#F43F5E] to-[#E11D48] text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(225,29,72,0.3)]">
              <Eye size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-black text-slate-900 leading-tight">
                Who Viewed You ({profiles.length})
              </div>
              <div className="text-[11.5px] font-semibold text-slate-600 mt-0.5 leading-snug">
                {profiles.length} {profiles.length === 1 ? 'member' : 'members'} viewed your profile &bull; Upgrade to VIP to see who visited you
              </div>
            </div>
            <span className="px-3 py-1.5 rounded-full bg-gradient-to-r from-[#F59E0B] to-[#D97706] text-white text-[11px] font-black shadow-sm flex items-center gap-1 shrink-0">
              <Crown size={12} className="fill-white" />
              <span>VIP</span>
            </span>
          </button>
        )}

        {/* TOP INTERESTS CAROUSEL (Proposals -> Incoming) */}
        {activeMainTab === 'interests' && activeSubTab === 'requests' && profiles.length > 0 && (
          <div className="bg-slate-50/90 p-4 rounded-3xl border border-slate-200/70 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                  <Sparkles size={14} className="text-[#E21E5B]" />
                  <span>Top Interests</span>
                </h3>
                <p className="text-[11px] font-medium text-slate-500">
                  Members waiting for your response
                </p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-[#E21E5B] text-[10px] font-black border border-rose-100">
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
                const topPriv = String(topUser.photoPrivacy || topUser.PhotoPrivacy || 'All Members').toLowerCase().replace(/\s+/g, '');
                const topPhotoReq = String(topUser.photoRequestStatus || topUser.PhotoRequestStatus || '').trim().toUpperCase();
                const topHidden = !(topPhotoReq === 'ACCEPTED' || topPhotoReq === 'APPROVED') && (
                  Boolean(topUser.isPhotoHidden ?? topUser.IsPhotoHidden) ||
                  topPriv.includes('approve') || topPriv.includes('request') || topPriv.includes('private') || topPriv.includes('protect') ||
                  ((topPriv.includes('premium') || topPriv.includes('vip')) && !getClientSubscriptionStatus().isPaid)
                );

                return (
                  <motion.div
                    key={uId || idx}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => openProfileView(topUser)}
                    className="relative shrink-0 w-20 flex flex-col items-center gap-1.5 cursor-pointer group"
                  >
                    <div className="p-0.5 rounded-full bg-gradient-to-tr from-[#E21E5B] via-rose-400 to-amber-300 shadow-xs">
                      <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-white">
                        <img
                          src={photo}
                          alt={name}
                          className={`w-full h-full object-cover object-top transition-transform ${topHidden ? 'blur-[10px] scale-125' : 'group-hover:scale-[1.04]'}`}
                          onError={(e) => { (e.target as HTMLImageElement).src = DEFAULT_FEMALE_AVATAR; }}
                        />
                      </div>
                    </div>
                    <div className="text-center w-full">
                      <div className="text-[11px] font-bold text-slate-900 truncate">{name.split(' ')[0]}, {age}</div>
                      <div className="text-[9px] font-medium text-slate-500 truncate">{city}</div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}

        {/* FULL-PHOTO DARK-GRADIENT CARD FEED */}
        {loading ? (
          <div className="space-y-3.5 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-4 pt-1">
            {[1, 2, 3].map((i) => (
              <div key={i} className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-slate-200 animate-pulse" />
                    <div className="h-3.5 w-44 bg-slate-200 rounded animate-pulse" />
                  </div>
                  <div className="h-3 w-12 bg-slate-100 rounded animate-pulse" />
                </div>
                <div className="aspect-[4/5] rounded-3xl shimmer-luxury shadow-sm border border-slate-100" />
              </div>
            ))}
          </div>
        ) : profiles.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-slate-50/70 rounded-3xl p-9 border border-slate-200/80 text-center space-y-3 mt-4 lg:max-w-lg lg:mx-auto lg:bg-white lg:shadow-sm"
          >
            <div className="w-14 h-14 rounded-full bg-rose-50 text-[#E21E5B] flex items-center justify-center mx-auto border border-rose-100">
              <Sparkles size={24} />
            </div>
            <h3 className="text-base font-bold text-slate-900">All Caught Up</h3>
            <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
              No activity in this section yet. Explore curated matches to start connecting.
            </p>
            <button
              onClick={() => router.push('/dashboard/find-match')}
              className="mt-2 px-6 py-2.5 rounded-full bg-[#E21E5B] hover:bg-[#C9184F] text-white text-xs font-bold shadow-md active:scale-95 transition-all cursor-pointer"
            >
              Find Matches
            </button>
          </motion.div>
        ) : (
          <div className="space-y-3.5 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-4 pt-1">
            <AnimatePresence mode="popLayout">
              {profiles.map((user, idx) => {
                const uId = Number(user.userId || user.UserId);
                const name = user.fullName || user.FullName || 'Member';
                const age = user.age || user.Age || 24;
                const isPremium = Boolean(user.isPremium || user.IsPremium);
                const isOnline = resolvePresence(uId, Boolean(user.isOnline || user.IsOnline)).isOnline;
                const location = `${user.cityName || user.CityName || 'India'}${user.stateName || user.StateName ? `, ${user.stateName || user.StateName}` : ''}`;
                const community = `${user.sect || user.Sect || 'Muslim'}${user.caste || user.Caste ? ` • ${user.caste || user.Caste}` : ''}`;
                const profession = user.profession || user.Profession || user.education || user.Education || 'Professional';
                const photoUrl = getOptimizedImageUrl(user.photoUrl || user.PhotoUrl, uId, user.gender || user.Gender);
                const rawPrivacy = String(user.photoPrivacy || user.PhotoPrivacy || 'All Members').toLowerCase().replace(/\s+/g, '');
                const rawPhotoReqStatus = String(user.photoRequestStatus || user.PhotoRequestStatus || '').trim().toUpperCase();
                const isPhotoApproved = rawPhotoReqStatus === 'ACCEPTED' || rawPhotoReqStatus === 'SENTACCEPTED' || rawPhotoReqStatus === 'APPROVED';
                const isViewerPaid = getClientSubscriptionStatus().isPaid || Boolean(user.isCurrentUserPaid ?? user.IsCurrentUserPaid);
                const isPhotoHidden = !isPhotoApproved && (
                  Boolean(user.isPhotoHidden ?? user.IsPhotoHidden) ||
                  rawPrivacy.includes('approve') ||
                  rawPrivacy.includes('request') ||
                  rawPrivacy.includes('private') ||
                  rawPrivacy.includes('protect') ||
                  rawPrivacy.includes('hidden') ||
                  ((rawPrivacy.includes('premium') || rawPrivacy.includes('vip')) && !isViewerPaid)
                );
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
                const rawActType = String(user.activityType || user.ActivityType || user.interactionType || '').toUpperCase();
                const isVisitorVipLocked = !isViewerPaid && (
                  activeSubTab === 'visitors' ||
                  (activeSubTab === 'recent-feed' && (rawActType === 'PROFILE_VISIT' || rawActType === 'VIEWED_ME' || rawActType === 'VISIT'))
                );
                const headlineText = isVisitorVipLocked ? 'Someone viewed your profile' : getActivityHeadline(user, name);
                const crossBadges = (isBlockedTab || isVisitorVipLocked) ? [] : getCrossActivityBadges(user, activeMainTab);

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
                    inlineJumpPill = { label: 'View all profile visitors', targetMain: 'visitors', targetSub: 'visitors' };
                  } else if (idx === 5 && !shownGalleryShortcut) {
                    shownGalleryShortcut = true;
                    inlineJumpPill = { label: 'View photo access requests', targetMain: 'gallery', targetSub: 'gallery-requests-received' };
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
                      <div className="lg:hidden pt-1 pb-0.5 flex items-center gap-2.5">
                        <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">{showDateHeader}</span>
                        <div className="h-px flex-1 bg-slate-200/80" />
                      </div>
                    )}

                    {/* DESIGN 1: OBSIDIAN SPLIT LUXURY HORIZONTAL CARD */}
                    {isVisitorVipLocked ? (
                      <div
                        onClick={() => setShowSubscriptionModal(true)}
                        className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 p-4 border border-amber-300/40 shadow-[0_6px_20px_rgba(15,23,42,0.12)] flex items-center gap-3.5 cursor-pointer"
                      >
                        <div className="w-[76px] h-[94px] rounded-xl overflow-hidden bg-slate-800 shrink-0 relative border border-white/15">
                          <img
                            src={photoUrl || getFallbackPhoto(user.gender)}
                            alt="VIP Locked Visitor"
                            className="w-full h-full object-cover object-top blur-[14px] scale-125 select-none"
                            onError={(e) => { (e.target as HTMLImageElement).src = getFallbackPhoto(user.gender); }}
                          />
                          <div className="absolute inset-0 bg-slate-950/45 flex items-center justify-center">
                            <Crown size={20} className="fill-amber-400 text-amber-300" />
                          </div>
                        </div>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[10px] font-extrabold">
                            <Lock size={10} /> VIP Locked
                          </span>
                          <div className="text-sm font-black text-white truncate">Someone viewed your profile</div>
                          <p className="text-[11px] text-slate-300 line-clamp-2">Upgrade to VIP to unlock visitor photo, name &amp; contact details.</p>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); setShowSubscriptionModal(true); }}
                            className="mt-1 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#E21E5B] to-[#BE123C] text-white text-[11px] font-extrabold shadow-sm cursor-pointer"
                          >
                            Unlock with VIP
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-white rounded-[20px] p-3 border border-slate-200/80 hover:border-rose-200 shadow-[0_4px_16px_rgba(15,23,42,0.05)] transition-all flex gap-3.5 relative">
                        {/* Left Rounded Portrait Thumbnail */}
                        <div
                          onClick={() => openProfileView(user)}
                          className="relative w-[92px] h-[118px] rounded-2xl overflow-hidden bg-slate-900 shrink-0 cursor-pointer group/img"
                        >
                          <img
                            src={photoUrl || getFallbackPhoto(user.gender)}
                            alt={name}
                            className={`w-full h-full object-cover object-top transition-transform duration-300 ${
                              isPhotoHidden ? 'blur-[12px] scale-115 select-none' : 'group-hover/img:scale-105'
                            }`}
                            onError={(e) => { (e.target as HTMLImageElement).src = getFallbackPhoto(user.gender); }}
                          />
                          {isPremium && (
                            <div className="absolute top-0 left-0 w-6 h-6 rounded-br-lg bg-gradient-to-br from-amber-300 to-amber-500 flex items-center justify-center shadow-xs">
                              <Crown size={11} className="fill-white text-white" />
                            </div>
                          )}
                        </div>

                        {/* Right Details & Sleek Pill Actions */}
                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="inline-block max-w-[78%] truncate px-2.5 py-0.5 rounded-full bg-[#FFF1F5] text-[#DC1E58] text-[10px] font-extrabold border border-rose-100">
                                {headlineText}
                              </span>
                              {relativeTime && (
                                <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                                  {relativeTime}
                                </span>
                              )}
                            </div>

                            <div
                              onClick={() => openProfileView(user)}
                              className="cursor-pointer"
                            >
                              <div className="flex items-center gap-1.5 text-[15px] font-extrabold text-slate-900 truncate">
                                <span className="truncate">{name}, {age}</span>
                                {isOnline && (
                                  <span
                                    title="Online now"
                                    className="w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-emerald-500/25 shrink-0"
                                  />
                                )}
                              </div>
                              <div className="text-[11.5px] font-medium text-slate-500 truncate mt-0.5">
                                {profession} &bull; {location}
                              </div>
                              <div className="text-[11px] font-medium text-slate-400 truncate">
                                {community}
                              </div>
                            </div>
                          </div>

                          {/* Design 1 Sleek Pill Actions */}
                          <div className="flex items-center gap-2 mt-2.5">
                            {isBlockedTab ? (
                              <button
                                type="button"
                                disabled={actionInProgress[uId]}
                                onClick={() => handleInteraction(uId, 'UNBLOCK', 'UNBLOCKED')}
                                className="flex-1 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition"
                              >
                                <ShieldOff size={14} />
                                <span>Unblock</span>
                              </button>
                            ) : isGalleryIncoming ? (
                              <>
                                <button
                                  type="button"
                                  disabled={actionInProgress[uId]}
                                  onClick={() => handleInteraction(uId, 'PHOTO_REQUEST', 'DECLINED')}
                                  className="flex-1 h-9 rounded-full bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer transition"
                                >
                                  <X size={14} />
                                  <span>Deny</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={actionInProgress[uId]}
                                  onClick={() => handleInteraction(uId, 'PHOTO_REQUEST', 'ACCEPTED')}
                                  className="flex-[1.25] h-9 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 hover:brightness-105 text-white text-xs font-extrabold shadow-xs flex items-center justify-center gap-1 cursor-pointer transition"
                                >
                                  <Check size={14} strokeWidth={3} />
                                  <span>Allow</span>
                                </button>
                              </>
                            ) : isGalleryDeclined && isPhotoDeclinedByMe ? (
                              <button
                                type="button"
                                disabled={actionInProgress[uId]}
                                onClick={() => handleInteraction(uId, 'PHOTO_REQUEST', 'ACCEPTED')}
                                className="flex-1 h-9 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition"
                              >
                                <Check size={14} strokeWidth={3} />
                                <span>Allow Photo</span>
                              </button>
                            ) : isInterestDeclinedTab ? (
                              isInterestDeclinedByMe ? (
                                <button
                                  type="button"
                                  disabled={actionInProgress[uId]}
                                  onClick={() => handleInteraction(uId, 'INTEREST', 'ACCEPTED')}
                                  className="flex-1 h-9 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition"
                                >
                                  <Check size={14} strokeWidth={3} />
                                  <span>Accept Now</span>
                                </button>
                              ) : (
                                <span className="flex-1 h-9 rounded-full bg-slate-100 text-slate-400 text-xs font-bold flex items-center justify-center gap-1">
                                  <Ban size={13} /> Declined
                                </span>
                              )
                            ) : isPendingInterestReceived ? (
                              <>
                                <button
                                  type="button"
                                  disabled={actionInProgress[uId]}
                                  onClick={() => handleInteraction(uId, 'INTEREST', 'DECLINED')}
                                  className="flex-1 h-9 rounded-full bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer transition"
                                >
                                  <X size={14} />
                                  <span>Decline</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={actionInProgress[uId]}
                                  onClick={() => handleInteraction(uId, 'INTEREST', 'ACCEPTED')}
                                  className="flex-[1.25] h-9 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 hover:brightness-105 text-white text-xs font-extrabold shadow-[0_4px_12px_rgba(16,185,129,0.28)] flex items-center justify-center gap-1 cursor-pointer transition"
                                >
                                  <Check size={14} strokeWidth={3} />
                                  <span>Accept</span>
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleInteraction(uId, 'SHORTLIST', isShortlisted ? 'NONE' : 'SHORTLISTED')}
                                  className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 cursor-pointer transition ${
                                    isShortlisted
                                      ? 'bg-amber-400 border-amber-300 text-slate-950'
                                      : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-600'
                                  }`}
                                  title={isShortlisted ? 'Saved' : 'Save'}
                                >
                                  <Bookmark size={15} className={isShortlisted ? 'fill-slate-950' : ''} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => startChat(user)}
                                  className="flex-1 h-9 rounded-full bg-gradient-to-r from-[#6366F1] to-[#4338CA] hover:brightness-105 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition"
                                >
                                  <MessageCircle size={14} className="fill-white" />
                                  <span>Say Salam</span>
                                </button>
                                {!isConnected && (
                                  isInterestSent ? (
                                    <button
                                      type="button"
                                      onClick={() => handleInteraction(uId, 'UNDO_INTEREST', 'WITHDRAWN')}
                                      className="flex-1 h-9 rounded-full bg-[#FFF1F5] hover:bg-rose-100 border border-rose-200 text-[#DC1E58] text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer transition"
                                    >
                                      <RotateCcw size={13} />
                                      <span>Cancel</span>
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => handleInteraction(uId, 'INTEREST', 'PENDING')}
                                      className="flex-1 h-9 rounded-full bg-gradient-to-r from-[#F43F5E] to-[#BE123C] hover:brightness-105 text-white text-xs font-extrabold shadow-xs flex items-center justify-center gap-1 cursor-pointer transition"
                                    >
                                      <Heart size={13} className="fill-white" />
                                      <span>Proposal</span>
                                    </button>
                                  )
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {inlineJumpPill && (
                      <div className="pt-1 flex justify-center">
                        <button
                          type="button"
                          onClick={() => handleMainTabChange(inlineJumpPill!.targetMain, inlineJumpPill!.targetSub)}
                          className="px-4 py-2 rounded-full border border-rose-200 bg-rose-50/70 hover:bg-rose-100/70 text-[#E21E5B] text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-all cursor-pointer active:scale-95"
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
            <span>Loading more activity...</span>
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
      <div className="min-h-screen flex items-center justify-center bg-white">
        <Loader2 size={28} className="animate-spin text-[#E21E5B]" />
      </div>
    }>
      <ActivityContent />
    </Suspense>
  );
}
