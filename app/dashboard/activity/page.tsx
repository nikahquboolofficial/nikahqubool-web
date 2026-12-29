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
import { ProfileStatusIcons, checkIsVerified, checkIsPremium, checkIsBoosted } from '@/components/common/ProfileBadges';
import {
  applyPersistedInteractions,
  saveShortlistState,
  saveInterestSentState,
  savePhotoRequestState,
  getCurrentUserId
} from '@/lib/interactionStore';
import { getAuthToken } from '@/lib/auth';
import {
  EMPTY_NOTIF_COUNTS,
  NOTIF_SEEN_EVENT,
  NotifCountsMap,
  NotifCountKey,
  formatBadgeCount,
  getNotifSeenStorageKey,
  getUnreadCount,
  loadNotifSeenCounts,
  markNotifKeysSeen,
  reconcileNotifSeenCounts,
} from '@/lib/notificationState';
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

  const [rawLive, setRawLive] = useState<NotifCountsMap>(() => ({ ...EMPTY_NOTIF_COUNTS }));
  const [notifSeen, setNotifSeen] = useState<NotifCountsMap>(() => ({ ...EMPTY_NOTIF_COUNTS }));
  const [countsLoaded, setCountsLoaded] = useState(false);

  // Single source of truth synced with layout.tsx (Header Bell + Notification Drawer)
  useEffect(() => {
    setNotifSeen(loadNotifSeenCounts());
    const onSeenSync = (e: Event) => {
      const custom = e as CustomEvent<NotifCountsMap>;
      setNotifSeen(custom?.detail ? custom.detail : loadNotifSeenCounts());
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === getNotifSeenStorageKey()) setNotifSeen(loadNotifSeenCounts());
    };
    window.addEventListener(NOTIF_SEEN_EVENT, onSeenSync);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(NOTIF_SEEN_EVENT, onSeenSync);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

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
        const nextLiveMap: NotifCountsMap = {
          requestsCount: Math.max(0, Number(d.requestsCount ?? d.RequestsCount ?? 0)),
          acceptedCount: Math.max(0, Number(d.acceptedCount ?? d.AcceptedCount ?? 0)),
          photosCount: Math.max(0, Number(d.photosCount ?? d.PhotosCount ?? 0)),
          visitorsCount: Math.max(0, Number(d.visitorsCount ?? d.VisitorsCount ?? 0)),
          contactViewsReceivedCount: Math.max(0, Number(d.contactViewsReceivedCount ?? d.ContactViewsReceivedCount ?? 0)),
          shortlistedMeCount: Math.max(0, Number(d.shortlistedMeCount ?? d.ShortlistedMeCount ?? 0)),
        };

        let mergedSeen = reconcileNotifSeenCounts(nextLiveMap);

        const curMain = activeMainTabRef.current;
        const curSub = activeSubTabRef.current;
        if (curMain === 'interests' && curSub === 'accepted') {
          mergedSeen = markNotifKeysSeen({ acceptedCount: nextLiveMap.acceptedCount });
        } else if (curMain === 'interests') {
          mergedSeen = markNotifKeysSeen({ requestsCount: nextLiveMap.requestsCount });
        } else if (curMain === 'gallery') {
          mergedSeen = markNotifKeysSeen({ photosCount: nextLiveMap.photosCount });
        } else if (curMain === 'visitors') {
          mergedSeen = markNotifKeysSeen({ visitorsCount: nextLiveMap.visitorsCount });
        } else if (curMain === 'contacts') {
          mergedSeen = markNotifKeysSeen({ contactViewsReceivedCount: nextLiveMap.contactViewsReceivedCount });
        } else if (curMain === 'shortlist' && curSub === 'shortlisted-me') {
          mergedSeen = markNotifKeysSeen({ shortlistedMeCount: nextLiveMap.shortlistedMeCount });
        } else if (curMain === 'recent') {
          mergedSeen = markNotifKeysSeen(nextLiveMap);
        }

        setRawLive(nextLiveMap);
        setNotifSeen(mergedSeen);
        setCountsLoaded(true);
      }
    } catch {}
  }, [getToken]);

  useEffect(() => {
    refreshTabCounts();
  }, [refreshTabCounts]);

  useEffect(() => {
    if (!countsLoaded) return;
    if (activeMainTab === 'interests' && activeSubTab === 'accepted') {
      setNotifSeen(markNotifKeysSeen({ acceptedCount: rawLive.acceptedCount }));
    } else if (activeMainTab === 'interests') {
      setNotifSeen(markNotifKeysSeen({ requestsCount: rawLive.requestsCount }));
    } else if (activeMainTab === 'gallery') {
      setNotifSeen(markNotifKeysSeen({ photosCount: rawLive.photosCount }));
    } else if (activeMainTab === 'visitors') {
      setNotifSeen(markNotifKeysSeen({ visitorsCount: rawLive.visitorsCount }));
    } else if (activeMainTab === 'contacts') {
      setNotifSeen(markNotifKeysSeen({ contactViewsReceivedCount: rawLive.contactViewsReceivedCount }));
    } else if (activeMainTab === 'shortlist' && activeSubTab === 'shortlisted-me') {
      setNotifSeen(markNotifKeysSeen({ shortlistedMeCount: rawLive.shortlistedMeCount }));
    } else if (activeMainTab === 'recent') {
      setNotifSeen(markNotifKeysSeen(rawLive));
    }
  }, [activeMainTab, activeSubTab, rawLive, countsLoaded]);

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
    const cacheKey = `${getCurrentUserId()}_${tabName}`;

    if (pageNum === 1) {
      if (activityTabCache[cacheKey]?.profiles?.length > 0 && Date.now() - activityTabCache[cacheKey].timestamp < 30000) {
        setProfiles(applyPersistedInteractions(activityTabCache[cacheKey].profiles));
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
          activityTabCache[cacheKey] = { profiles: sorted, timestamp: Date.now() };
          // If an incoming tab actually loaded 0 rows on page 1, immediately clear any ghost badge for it
          const tabToKey: Partial<Record<string, NotifCountKey>> = {
            requests: 'requestsCount',
            accepted: 'acceptedCount',
            'gallery-requests-received': 'photosCount',
            visitors: 'visitorsCount',
            'contact-views-received': 'contactViewsReceivedCount',
            'shortlisted-me': 'shortlistedMeCount',
          };
          const matchedKey = tabToKey[tabName];
          if (matchedKey && sorted.length === 0) {
            setRawLive((prev) => (prev[matchedKey] === 0 ? prev : { ...prev, [matchedKey]: 0 }));
            setNotifSeen(reconcileNotifSeenCounts({ [matchedKey]: 0 }));
          }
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
    window.addEventListener('nq_auth_changed', clearAllActivityCache);
    return () => {
      window.removeEventListener('shortlist_updated', handleShortlistUpdate);
      window.removeEventListener('interest_sent_updated', handleInterestUpdate);
      window.removeEventListener('photo_request_updated', handlePhotoUpdate);
      window.removeEventListener('user_blocked_updated', handleBlockedUpdate);
      window.removeEventListener('nq_auth_changed', clearAllActivityCache);
    };
  }, []);

  const handleMainTabChange = (mainTab: MainTab, explicitSubTab?: string) => {
    let nextSub = explicitSubTab || lastSubTabMapRef.current[mainTab] || getDefaultSubTab(mainTab);
    // If tapping a tab that has unseen incoming items on a non-default sub-tab, jump straight to it!
    if (!explicitSubTab) {
      if (mainTab === 'shortlist' && getUnreadCount(rawLive.shortlistedMeCount, notifSeen.shortlistedMeCount) > 0) {
        nextSub = 'shortlisted-me';
      } else if (
        mainTab === 'interests' &&
        getUnreadCount(rawLive.acceptedCount, notifSeen.acceptedCount) > 0 &&
        getUnreadCount(rawLive.requestsCount, notifSeen.requestsCount) === 0
      ) {
        nextSub = 'accepted';
      }
    }
    activeMainTabRef.current = mainTab;
    activeSubTabRef.current = nextSub;
    setActiveMainTab(mainTab);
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
    setActionInProgress((prev) => ({ ...prev, [receiverId]: true }));

    if (type === 'UNDO_INTEREST' || (type === 'INTEREST' && status === 'WITHDRAWN')) {
      const targetUser = profiles.find((p) => Number(p.userId || p.UserId) === receiverId);
      const memberName = targetUser?.fullName || targetUser?.FullName || 'this member';
      const ok = await confirmWithdrawInterest(memberName);
      if (!ok) {
        setActionInProgress((prev) => ({ ...prev, [receiverId]: false }));
        return;
      }
    }

    const isSendInterest = type === 'INTEREST' && status === 'PENDING';
    if (type === 'INTEREST' && status === 'ACCEPTED') {
      showActionFeedback('Proposal Accepted!', 'accept');
    } else if (type === 'INTEREST' && status === 'DECLINED') {
      showActionFeedback('Proposal Declined', 'neutral');
    } else if (type === 'PHOTO_REQUEST' && status === 'WITHDRAWN') {
      showActionFeedback('Photo Request Cancelled', 'undo');
    } else if (type === 'UNDO_INTEREST' || (type === 'INTEREST' && status === 'WITHDRAWN')) {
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
    } else if (type === 'UNDO_INTEREST' || (type === 'INTEREST' && status === 'WITHDRAWN')) {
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
      } else {
        setProfiles((prev) =>
          prev.map((p) =>
            Number(p.userId || p.UserId) === receiverId
              ? { ...p, photoRequestStatus: 'Declined', hasRequestedMyPhoto: false, HasRequestedMyPhoto: false, isPhotoDeclinedByMe: true, IsPhotoDeclinedByMe: true }
              : p
          )
        );
      }
    } else if (type === 'PHOTO_REQUEST' && status === 'WITHDRAWN') {
      savePhotoRequestState(receiverId, 'WITHDRAWN');
      if (activeSubTab === 'gallery-requests') {
        setProfiles((prev) => prev.filter((p) => Number(p.userId || p.UserId) !== receiverId));
      } else {
        setProfiles((prev) =>
          prev.map((p) =>
            Number(p.userId || p.UserId) === receiverId
              ? { ...p, photoRequestStatus: 'Withdrawn', hasRequestedPhoto: false, HasRequestedPhoto: false }
              : p
          )
        );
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
      // Wait for server response before firing heart/updating card (respects 24h cancel cooldown & 20-limit)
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
        if (isSendInterest) {
          saveInterestSentState(receiverId, 'SENT');
          showActionFeedback('Proposal Sent!', 'heart');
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
        }
        clearAllActivityCache();
        refreshTabCounts();
      } else {
        if (!isSendInterest) setProfiles(prevSnapshot);
        if (!res?.isLimitReached) {
          toast.error(res?.message || "Could not complete action.", { id: 'nq-toast' });
        }
      }
    } catch {
      setProfiles(prevSnapshot);
      toast.error("Something went wrong. Please try again.", { id: 'nq-toast' });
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

      const photoReqSt = String(user.photoRequestStatus || user.PhotoRequestStatus || user.galleryRequestStatus || '').toUpperCase();
      const isPhotoUnlocked = photoReqSt === 'ACCEPTED' || photoReqSt === 'SENTACCEPTED' || photoReqSt === 'APPROVED' || Boolean(user.isPhotoReqAccepted);

      // Match headline strictly to `lastActivityType` so it ALWAYS aligns with the real `interactionDate` timestamp
      if (lastType === 'INTEREST') {
        if (intStatus === 'accepted') return `You and ${firstName} are connected`;
        if (isRec) return `${firstName} sent you a proposal`;
        if (isSent) return `You sent ${firstName} a proposal`;
        return `Proposal activity with ${firstName}`;
      }
      if (lastType === 'PHOTO_REQUEST' || lastType === 'GALLERY_REQUEST') {
        if (isPhotoUnlocked) return `Photo access unlocked with ${firstName}`;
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
      if (lastType === 'CONTACT_VIEW' || lastType === 'CONTACT') {
        return `Contact activity with ${firstName}`;
      }
      if (intStatus === 'accepted') return `You and ${firstName} are connected`;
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
      {/* 1. Save / Saved (Option B — Royal Velvet) */}
      <div className="flex flex-col items-center gap-1.5 min-w-[64px]">
        <motion.button
          type="button"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.86 }}
          onClick={() => handleInteraction(uId, 'SHORTLIST', isShortlisted ? 'NONE' : 'SHORTLISTED')}
          className={`w-[58px] h-[58px] rounded-full backdrop-blur-md border-[1.5px] flex items-center justify-center transition-all cursor-pointer ${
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
          onClick={() => startChat(user)}
          className="w-[58px] h-[58px] rounded-full bg-gradient-to-br from-[#6366F1] to-[#4338CA] hover:brightness-110 border-[1.5px] border-indigo-300/45 text-white flex items-center justify-center shadow-[0_10px_24px_rgba(99,102,241,0.48)] transition-all cursor-pointer"
          aria-label="Say Salam"
        >
          <MessageCircle size={23} className="fill-white stroke-none" />
        </motion.button>
        <span className="text-[11px] font-semibold text-white/95 tracking-wide">Say Salam</span>
      </div>

      {/* 3. Proposal / Cancel (Hidden when Connected — only Save & Say Salam shown!) */}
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
              whileTap={{ scale: 0.86 }}
              onClick={() => handleInteraction(uId, 'UNDO_INTEREST', 'WITHDRAWN')}
              className="w-[58px] h-[58px] rounded-full bg-slate-950/75 hover:bg-slate-900 text-rose-300 border-[1.5px] border-rose-300/70 flex items-center justify-center shadow-[0_0_18px_rgba(253,164,175,0.28)] backdrop-blur-md cursor-pointer transition-all"
              aria-label="Cancel proposal"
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
              onClick={() => handleInteraction(uId, 'INTEREST', 'PENDING')}
              className="w-[58px] h-[58px] rounded-full bg-gradient-to-br from-[#F43F5E] to-[#BE123C] hover:brightness-110 text-white border-[1.5px] border-rose-300/55 flex items-center justify-center shadow-[0_10px_26px_rgba(244,63,94,0.54)] cursor-pointer transition-all"
              aria-label="Proposal"
            >
              <Heart size={24} className="fill-white text-white stroke-[0]" />
            </motion.button>
            <span className="text-[11px] font-extrabold text-white tracking-wide">
              {activeSubTab === 'withdrawn' ? 'Resend' : 'Proposal'}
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

      {/* FIXED CLEAN WHITE HEADER: ROSE PILL MAIN TABS + CRIMSON UNDERLINE SUB-TABS */}
      <div className="fixed top-0 lg:top-[60px] inset-x-0 z-40 bg-white/95 backdrop-blur-md pt-3 lg:pt-3.5 px-4 lg:px-6 border-b border-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
        <div className="max-w-md lg:max-w-[1160px] mx-auto space-y-2">
          {/* LEVEL 1: ROSE-CRIMSON PILL MAIN TABS */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {MAIN_TABS_LIST.map((tab) => {
              const isActive = activeMainTab === tab.id;
              const unseenByTab: Record<MainTab, number> = {
                recent:
                  getUnreadCount(rawLive.requestsCount, notifSeen.requestsCount) +
                  getUnreadCount(rawLive.acceptedCount, notifSeen.acceptedCount) +
                  getUnreadCount(rawLive.photosCount, notifSeen.photosCount) +
                  getUnreadCount(rawLive.visitorsCount, notifSeen.visitorsCount) +
                  getUnreadCount(rawLive.contactViewsReceivedCount, notifSeen.contactViewsReceivedCount) +
                  getUnreadCount(rawLive.shortlistedMeCount, notifSeen.shortlistedMeCount),
                interests:
                  getUnreadCount(rawLive.requestsCount, notifSeen.requestsCount) +
                  getUnreadCount(rawLive.acceptedCount, notifSeen.acceptedCount),
                visitors: getUnreadCount(rawLive.visitorsCount, notifSeen.visitorsCount),
                contacts: getUnreadCount(rawLive.contactViewsReceivedCount, notifSeen.contactViewsReceivedCount),
                gallery: getUnreadCount(rawLive.photosCount, notifSeen.photosCount),
                shortlist: getUnreadCount(rawLive.shortlistedMeCount, notifSeen.shortlistedMeCount),
              };
              const unseenCount = (!countsLoaded || isActive) ? 0 : unseenByTab[tab.id];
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
                      ? 'bg-gradient-to-r from-[#E21E5B] to-[#BE123C] text-white border-[#E21E5B] shadow-[0_4px_12px_rgba(226,30,91,0.28)]'
                      : 'bg-[#F8FAFC] text-slate-600 border-slate-200 hover:border-rose-200 hover:text-slate-900'
                  }`}
                >
                  <span>{tab.label}</span>
                  {unseenCount > 0 && (
                    <span className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1.5 rounded-full text-[10px] font-black leading-none ${
                      isActive ? 'bg-white/25 text-white' : 'bg-[#FFE4EC] text-[#DC1E58]'
                    }`}>
                      {formatBadgeCount(unseenCount)}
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
                          className={`w-full h-full object-cover object-top transition-transform ${topHidden ? (String(photo).includes('/api/Photo/blurred') ? 'blur-[1.5px] scale-[1.03]' : 'blur-[10px] scale-105') : 'group-hover:scale-[1.04]'}`}
                          onError={(e) => { (e.target as HTMLImageElement).src = getFallbackPhoto(topUser.gender || topUser.Gender, uId); }}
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
          <div className="space-y-6 lg:space-y-0 lg:grid lg:grid-cols-2 xl:grid-cols-3 lg:gap-6 pt-1">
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
          <div className="space-y-6 lg:space-y-0 lg:grid lg:grid-cols-2 xl:grid-cols-3 lg:gap-6 pt-1">
            <AnimatePresence mode="popLayout">
              {profiles.map((user, idx) => {
                const uId = Number(user.userId || user.UserId);
                const name = user.fullName || user.FullName || 'Member';
                const age = user.age || user.Age || 24;
                const isPremium = checkIsPremium(user);
                const isVerified = checkIsVerified(user);
                const isBoosted = checkIsBoosted(user);
                const isOnline = resolvePresence(uId, Boolean(user.isOnline || user.IsOnline)).isOnline;
                const location = `${user.cityName || user.CityName || 'India'}${user.stateName || user.StateName ? `, ${user.stateName || user.StateName}` : ''}`;
                const community = `${user.sect || user.Sect || 'Muslim'}${user.caste || user.Caste ? ` • ${user.caste || user.Caste}` : ''}`;
                const profession = user.profession || user.Profession || user.education || user.Education || 'Professional';
                const photoUrl = getOptimizedImageUrl(user.photoUrl || user.PhotoUrl, uId, user.gender || user.Gender);
                const rawPrivacy = String(user.photoPrivacy || user.PhotoPrivacy || 'All Members').toLowerCase().replace(/\s+/g, '');
                const rawPhotoReqStatus = String(user.photoRequestStatus || user.PhotoRequestStatus || user.galleryRequestStatus || user.GalleryRequestStatus || '').trim().toUpperCase();
                const isPhotoApproved = rawPhotoReqStatus === 'ACCEPTED' || rawPhotoReqStatus === 'SENTACCEPTED' || rawPhotoReqStatus === 'APPROVED' || Boolean(user.isPhotoReqAccepted ?? user.IsPhotoReqAccepted);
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
                const rawActType = String(user.lastActivityType || user.LastActivityType || user.activityType || user.ActivityType || user.interactionType || '').toUpperCase();
                const hasRequestedMyPhoto = Boolean(user.hasRequestedMyPhoto || user.HasRequestedMyPhoto) || rawPhotoReqStatus === 'RECEIVEDPENDING';
                const isVisitorVipLocked = !isViewerPaid && (
                  activeSubTab === 'visitors' ||
                  (activeSubTab === 'recent-feed' && (rawActType === 'PROFILE_VIEW' || rawActType === 'PROFILE_VISIT' || rawActType === 'VIEWED_ME' || rawActType === 'VISIT'))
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

                    {/* AVATAR + STACKED HEADLINE & DATE ABOVE CARD */}
                    <div
                      onClick={() => isVisitorVipLocked ? setShowSubscriptionModal(true) : openProfileView(user)}
                      className="flex items-center gap-3 px-0.5 cursor-pointer group/hdr"
                    >
                      <div className="w-9 h-9 rounded-full overflow-hidden border border-slate-200 bg-[#262729] shrink-0">
                        <img
                          src={photoUrl || getFallbackPhoto(user.gender)}
                          alt={isVisitorVipLocked ? 'VIP Locked Visitor' : name}
                          className={`w-full h-full object-cover object-top ${(isPhotoHidden || isVisitorVipLocked) ? 'blur-[6px] scale-115' : ''}`}
                          onError={(e) => { (e.target as HTMLImageElement).src = getFallbackPhoto(user.gender); }}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[13.5px] font-bold text-slate-900 truncate group-hover/hdr:text-[#E21E5B] transition-colors">
                          {headlineText}
                        </div>
                        {relativeTime && (
                          <div className="text-[11.5px] font-medium text-slate-500">
                            {relativeTime}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* COMPACT SQUARE 1:1 DARK-GRADIENT CARD WITH SPACIOUS CIRCULAR ACTION BUTTONS */}
                    <div className="relative aspect-square rounded-[20px] overflow-hidden shadow-[0_8px_24px_rgba(0,0,0,0.14)] bg-[#262729] border border-slate-200/70 group">
                      <img
                        src={photoUrl || getFallbackPhoto(user.gender)}
                        alt={isVisitorVipLocked ? 'VIP Locked Visitor' : name}
                        onClick={() => isVisitorVipLocked ? setShowSubscriptionModal(true) : openProfileView(user)}
                        className={`w-full h-full object-cover object-top cursor-pointer transition-transform duration-500 ${
                          isVisitorVipLocked
                            ? (String(photoUrl).includes('/api/Photo/blurred') ? 'blur-[1.5px] scale-[1.03] select-none' : 'blur-[10px] scale-105 select-none')
                            : isPhotoHidden
                              ? (String(photoUrl).includes('/api/Photo/blurred') ? 'blur-[1.5px] scale-[1.03] select-none' : 'blur-[10px] scale-105 select-none')
                              : 'group-hover:scale-[1.03]'
                        }`}
                        onError={(e) => { (e.target as HTMLImageElement).src = getFallbackPhoto(user.gender); }}
                      />

                      {/* Seamless Dark Bottom Gradient */}
                      <div
                        className="absolute inset-x-0 bottom-0 pointer-events-none"
                        style={{
                          height: isVisitorVipLocked ? '100%' : '64%',
                          background: isVisitorVipLocked
                            ? 'linear-gradient(rgba(15,23,42,0.45) 0%, rgba(15,23,42,0.72) 55%, rgba(15,23,42,0.88) 100%)'
                            : 'linear-gradient(rgba(0,0,0,0) 0%, rgba(0,0,0,0.42) 30%, rgba(0,0,0,0.88) 74%, #000000 100%)',
                        }}
                      />

                      {/* Celebration Particles */}
                      <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden">
                        <AnimatePresence>
                          {bursts.map((pt) => (
                            <motion.div
                              key={pt.id}
                              initial={{ opacity: 1, bottom: '40px', left: '50%', x: pt.x, scale: 0.45 }}
                              animate={{
                                opacity: [1, 1, 0],
                                bottom: '250px',
                                x: pt.x * 2,
                                scale: [0.5, 1.35, 1.7],
                                rotate: [0, -14, 14, 0],
                              }}
                              transition={{ duration: 1.15, ease: 'easeOut' }}
                              className="absolute"
                            >
                              {pt.kind === 'check' ? (
                                <Check size={32} className="text-emerald-400 stroke-[3.5] drop-shadow-[0_4px_12px_rgba(16,185,129,0.9)]" />
                              ) : (
                                <Heart size={32} className="fill-[#E21E5B] text-[#E21E5B] drop-shadow-[0_4px_14px_rgba(226,30,91,0.85)]" />
                              )}
                            </motion.div>
                          ))}
                        </AnimatePresence>
                      </div>

                      {/* Top-Left Boosted Pill (when Boosted) & Top-Right Cross-Activity Frosted Chips */}
                      {!isVisitorVipLocked && isBoosted && (
                        <div className="absolute top-3 left-3 z-10 pointer-events-none">
                          <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 text-slate-950 text-[10px] font-black tracking-wide flex items-center gap-1 shadow-md">
                            <Sparkles size={10} className="fill-slate-950" /> BOOSTED
                          </span>
                        </div>
                      )}
                      {crossBadges.length > 0 && (
                        <div className="absolute top-3 right-3 flex flex-col items-end gap-1.5 z-10 pointer-events-none">
                          {crossBadges.map((b) => (
                            <span
                              key={b.key}
                              className="px-2.5 py-1 rounded-full bg-black/60 text-white text-[10px] font-bold tracking-tight flex items-center gap-1.5 shadow-md backdrop-blur-md border border-white/20"
                            >
                              {b.icon === 'heart' && <Heart size={10} className="fill-[#FF4D79] text-[#FF4D79] shrink-0" />}
                              {b.icon === 'eye' && <Eye size={10} className="text-sky-300 shrink-0" />}
                              {b.icon === 'lock' && <Lock size={10} className="text-amber-300 shrink-0" />}
                              {b.icon === 'bookmark' && <Bookmark size={10} className="fill-amber-300 text-amber-300 shrink-0" />}
                              <span>{b.label}</span>
                            </span>
                          ))}
                        </div>
                      )}

                      {isVisitorVipLocked ? (
                        <div
                          onClick={() => setShowSubscriptionModal(true)}
                          className="absolute inset-0 z-20 flex flex-col items-center justify-center text-center px-6 cursor-pointer"
                        >
                          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-amber-600 flex items-center justify-center shadow-[0_8px_24px_rgba(245,158,11,0.5)] border-2 border-white/70 mb-3.5">
                            <Crown size={26} className="fill-white text-white" />
                          </div>
                          <h4 className="text-[17px] font-black text-white tracking-tight drop-shadow-sm">
                            See Who Viewed Your Profile
                          </h4>
                          <p className="text-[12px] text-white/85 font-medium mt-1.5 max-w-[240px] leading-relaxed">
                            Photo, Name &amp; Details are hidden for Free members. Upgrade to VIP to unlock!
                          </p>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowSubscriptionModal(true);
                            }}
                            className="mt-4 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#E21E5B] to-[#BE123C] hover:from-[#F43F5E] hover:to-[#E11D48] text-white text-[12.5px] font-black shadow-[0_8px_20px_rgba(226,30,91,0.45)] border border-white/25 inline-flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                          >
                            <Lock size={13} />
                            <span>Unlock Visitors with VIP</span>
                          </button>
                        </div>
                      ) : (
                        /* Bottom Centered Details & Spacious Circular Action Buttons */
                        <div className="absolute bottom-0 inset-x-0 px-4 pb-5 pt-4 space-y-4 z-10">
                        <div
                          onClick={() => openProfileView(user)}
                          className="text-white text-center cursor-pointer space-y-1"
                        >
                          <div className="flex items-center justify-center gap-1.5 text-lg sm:text-xl font-black tracking-tight drop-shadow-xs min-w-0">
                            <span className="truncate">{name}, {age}</span>
                            <ProfileStatusIcons profile={user} isVerified={isVerified} isPremium={isPremium} isBoosted={isBoosted} size={19} />
                            {isOnline && (
                              <span
                                title="Online now"
                                className="w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-emerald-400/35 shrink-0"
                              />
                            )}
                          </div>
                          <div className="text-xs text-white/90 font-medium drop-shadow-xs">
                            {location} &bull; {community}
                          </div>
                          <div className="text-[11px] text-white/80 font-medium drop-shadow-xs">
                            {profession}
                          </div>
                        </div>

                        {/* 📷 INDEPENDENT INCOMING PHOTO REQUEST BAR (Shows in All / Connected / Any tab when member also requested your photos!) */}
                        {hasRequestedMyPhoto && !isGalleryIncoming && !isBlockedTab && (
                          <div
                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
                            className="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 shadow-lg"
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <Lock size={13} className="text-amber-300 shrink-0" />
                              <span className="text-[11px] font-bold text-white truncate">Requested your photos</span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                disabled={actionInProgress[uId]}
                                onClick={() => handleInteraction(uId, 'PHOTO_REQUEST', 'DECLINED')}
                                className="px-2.5 py-1 rounded-full bg-slate-900/80 hover:bg-slate-900 text-white/95 text-[10.5px] font-bold border border-white/20 cursor-pointer transition active:scale-95"
                              >
                                Deny
                              </button>
                              <button
                                type="button"
                                disabled={actionInProgress[uId]}
                                onClick={() => handleInteraction(uId, 'PHOTO_REQUEST', 'ACCEPTED')}
                                className="px-2.5 py-1 rounded-full bg-emerald-500 hover:bg-emerald-400 text-white text-[10.5px] font-extrabold shadow-sm cursor-pointer transition active:scale-95"
                              >
                                Allow
                              </button>
                            </div>
                          </div>
                        )}

                        {/* 📷 OUTGOING PHOTO REQUEST STATUS (No Cancel button — clean status badge only) */}
                        {activeMainTab === 'gallery' && activeSubTab === 'gallery-requests' && (
                          <div className="flex justify-center">
                            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-950/75 text-white/90 border border-white/20 text-[11px] font-bold backdrop-blur-md select-none">
                              <span>Photo Request Sent</span>
                            </span>
                          </div>
                        )}

                        {/* SPACIOUS CIRCULAR ACTION BUTTONS */}
                        <div className="flex items-center justify-center gap-8 sm:gap-10 pt-0.5">
                          {isBlockedTab ? (
                            <div className="flex flex-col items-center gap-1.5">
                              <motion.button
                                type="button"
                                whileHover={{ scale: 1.07 }}
                                whileTap={{ scale: 0.9 }}
                                disabled={actionInProgress[uId]}
                                onClick={() => handleInteraction(uId, 'UNBLOCK', 'UNBLOCKED')}
                                className="w-[58px] h-[58px] rounded-full bg-white/20 hover:bg-white/30 text-white border border-white/30 backdrop-blur-md flex items-center justify-center shadow-lg cursor-pointer transition-all"
                                aria-label="Unblock member"
                              >
                                <ShieldOff size={23} />
                              </motion.button>
                              <span className="text-[11px] font-bold text-white">Unblock</span>
                            </div>
                          ) : isGalleryIncoming ? (
                            <>
                              <div className="flex flex-col items-center gap-1.5 min-w-[64px]">
                                <motion.button
                                  type="button"
                                  whileHover={{ scale: 1.08 }}
                                  whileTap={{ scale: 0.88 }}
                                  disabled={actionInProgress[uId]}
                                  onClick={() => handleInteraction(uId, 'PHOTO_REQUEST', 'DECLINED')}
                                  className="w-[60px] h-[60px] rounded-full bg-slate-800/85 hover:bg-slate-900 text-white border border-white/25 flex items-center justify-center shadow-lg backdrop-blur-md cursor-pointer transition-all"
                                >
                                  <X size={25} className="stroke-[2.5]" />
                                </motion.button>
                                <span className="text-[11px] font-semibold text-white/95">Deny</span>
                              </div>
                              <div className="flex flex-col items-center gap-1.5 min-w-[64px]">
                                <motion.button
                                  type="button"
                                  whileHover={{ scale: 1.08 }}
                                  whileTap={{ scale: 0.88 }}
                                  disabled={actionInProgress[uId]}
                                  onClick={() => handleInteraction(uId, 'PHOTO_REQUEST', 'ACCEPTED')}
                                  className="w-[60px] h-[60px] rounded-full bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-300/35 flex items-center justify-center shadow-[0_8px_24px_rgba(16,185,129,0.45)] cursor-pointer transition-all"
                                >
                                  <Check size={27} className="stroke-[3]" />
                                </motion.button>
                                <span className="text-[11px] font-bold text-white">Allow</span>
                              </div>
                            </>
                          ) : isGalleryDeclined && isPhotoDeclinedByMe ? (
                            <>
                              <div className="flex flex-col items-center gap-1.5 min-w-[64px]">
                                <motion.button
                                  type="button"
                                  whileHover={{ scale: 1.08 }}
                                  whileTap={{ scale: 0.88 }}
                                  onClick={() => handleInteraction(uId, 'SHORTLIST', isShortlisted ? 'NONE' : 'SHORTLISTED')}
                                  className={`w-[58px] h-[58px] rounded-full backdrop-blur-md border flex items-center justify-center shadow-lg cursor-pointer ${
                                    isShortlisted ? 'bg-amber-400 text-slate-950 border-amber-200' : 'bg-black/45 text-white border-white/25'
                                  }`}
                                >
                                  <Bookmark size={23} className={isShortlisted ? 'fill-slate-950' : ''} />
                                </motion.button>
                                <span className="text-[11px] font-semibold text-white/95">{isShortlisted ? 'Shortlisted' : 'Shortlist'}</span>
                              </div>
                              <div className="flex flex-col items-center gap-1.5 min-w-[64px]">
                                <motion.button
                                  type="button"
                                  whileHover={{ scale: 1.08 }}
                                  whileTap={{ scale: 0.88 }}
                                  disabled={actionInProgress[uId]}
                                  onClick={() => handleInteraction(uId, 'PHOTO_REQUEST', 'ACCEPTED')}
                                  className="w-[58px] h-[58px] rounded-full bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-300/35 flex items-center justify-center shadow-[0_8px_24px_rgba(16,185,129,0.45)] cursor-pointer"
                                >
                                  <Check size={26} className="stroke-[3]" />
                                </motion.button>
                                <span className="text-[11px] font-bold text-white">Allow</span>
                              </div>
                            </>
                          ) : isInterestDeclinedTab ? (
                            isInterestDeclinedByMe ? (
                              <>
                                <div className="flex flex-col items-center gap-1.5 min-w-[64px]">
                                  <motion.button
                                    type="button"
                                    whileHover={{ scale: 1.08 }}
                                    whileTap={{ scale: 0.88 }}
                                    onClick={() => handleInteraction(uId, 'SHORTLIST', isShortlisted ? 'NONE' : 'SHORTLISTED')}
                                    className={`w-[58px] h-[58px] rounded-full backdrop-blur-md border flex items-center justify-center shadow-lg cursor-pointer ${
                                      isShortlisted ? 'bg-amber-400 text-slate-950 border-amber-200' : 'bg-black/45 text-white border-white/25'
                                    }`}
                                  >
                                    <Bookmark size={23} className={isShortlisted ? 'fill-slate-950' : ''} />
                                  </motion.button>
                                  <span className="text-[11px] font-semibold text-white/95">{isShortlisted ? 'Shortlisted' : 'Shortlist'}</span>
                                </div>
                                <div className="flex flex-col items-center gap-1.5 min-w-[64px]">
                                  <motion.button
                                    type="button"
                                    whileHover={{ scale: 1.08 }}
                                    whileTap={{ scale: 0.88 }}
                                    disabled={actionInProgress[uId]}
                                    onClick={() => handleInteraction(uId, 'INTEREST', 'ACCEPTED')}
                                    className="w-[58px] h-[58px] rounded-full bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-300/35 flex items-center justify-center shadow-[0_8px_24px_rgba(16,185,129,0.45)] cursor-pointer"
                                  >
                                    <Check size={26} className="stroke-[3]" />
                                  </motion.button>
                                  <span className="text-[11px] font-bold text-white">Accept</span>
                                </div>
                              </>
                            ) : (
                              <>
                                <div className="flex flex-col items-center gap-1.5 min-w-[64px]">
                                  <motion.button
                                    type="button"
                                    whileHover={{ scale: 1.08 }}
                                    whileTap={{ scale: 0.88 }}
                                    onClick={() => handleInteraction(uId, 'SHORTLIST', isShortlisted ? 'NONE' : 'SHORTLISTED')}
                                    className={`w-[58px] h-[58px] rounded-full backdrop-blur-md border flex items-center justify-center shadow-lg cursor-pointer ${
                                      isShortlisted ? 'bg-amber-400 text-slate-950 border-amber-200' : 'bg-black/45 text-white border-white/25'
                                    }`}
                                  >
                                    <Bookmark size={23} className={isShortlisted ? 'fill-slate-950' : ''} />
                                  </motion.button>
                                  <span className="text-[11px] font-semibold text-white/95">{isShortlisted ? 'Shortlisted' : 'Shortlist'}</span>
                                </div>
                                <div className="flex flex-col items-center gap-1.5 min-w-[64px] opacity-65">
                                  <div className="w-[58px] h-[58px] rounded-full bg-white/15 text-white/80 border border-white/20 flex items-center justify-center backdrop-blur-md cursor-not-allowed">
                                    <Ban size={22} />
                                  </div>
                                  <span className="text-[11px] font-semibold text-white/80">Declined</span>
                                </div>
                              </>
                            )
                          ) : isPendingInterestReceived ? (
                            <>
                              <div className="flex flex-col items-center gap-1.5 min-w-[64px]">
                                <motion.button
                                  type="button"
                                  whileHover={{ scale: 1.08 }}
                                  whileTap={{ scale: 0.88 }}
                                  disabled={actionInProgress[uId]}
                                  onClick={() => handleInteraction(uId, 'INTEREST', 'DECLINED')}
                                  className="w-[60px] h-[60px] rounded-full bg-slate-800/85 hover:bg-slate-900 text-white border border-white/25 flex items-center justify-center shadow-lg backdrop-blur-md cursor-pointer transition-all"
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
                                  disabled={actionInProgress[uId]}
                                  onClick={() => handleInteraction(uId, 'INTEREST', 'ACCEPTED')}
                                  className="w-[60px] h-[60px] rounded-full bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-300/35 flex items-center justify-center shadow-[0_8px_24px_rgba(16,185,129,0.45)] cursor-pointer transition-all"
                                >
                                  <Check size={27} className="stroke-[3]" />
                                </motion.button>
                                <span className="text-[11px] font-bold text-white">Accept</span>
                              </div>
                            </>
                          ) : (
                            renderCircularActionRow(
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
                      )}
                    </div>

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
