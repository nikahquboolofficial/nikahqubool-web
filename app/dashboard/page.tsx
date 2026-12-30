"use client";

import SubscriptionModal from '@/components/dashboard/SubscriptionModal';
import { confirmWithdrawInterest, showActionFeedback } from '@/components/ConfirmActionSheet';
import { getClientSubscriptionStatus, syncSubscriptionToStorage } from '@/lib/subscriptionUtils';
import { applyPersistedInteractions, saveShortlistState, saveInterestSentState } from '@/lib/interactionStore';
import React, { useRef,  useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Sparkles, Flame, RefreshCw, Crown, Lock, ArrowRight, BadgeCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast, Toaster } from 'sonner';
import { fetchDashboardApi, handleInteractionApiCall, fetchActiveSubscriptionApi, fetchProfileDetailsApi, handleSilentSessionExpiry } from '@/lib/api';
import {
  FeedQuotaState,
  DAILY_FREE_PROFILE_LIMIT,
  getStoredFeedQuota,
  resolveFeedQuotaFromServer,
  clearStoredQuotaOnUnlock,
  formatTimeRemaining,
  formatUnlockTimeLabel,
} from '@/lib/limitUtils';
import { getAuthToken } from '@/lib/auth';
import ProfileCard from '@/components/dashboard/ProfileCard';
import ProfileCardSkeleton from '@/components/dashboard/ProfileCardSkeleton';
import RosePulseLoader from '@/components/common/RosePulseLoader';
import ProfileAvatarLoader from '@/components/ProfileAvatarLoader';
import AppInstallWelcomeModal from '@/components/home/AppInstallWelcomeModal';
import { useSignalR } from '@/context/SignalRContext';

const preloadCardImages = (urls: string[]): Promise<void> => {
  if (typeof window === "undefined" || !urls || urls.length === 0) return Promise.resolve();
  const promises = urls.slice(0, 8).map((url) => {
    if (!url || typeof url !== 'string') return Promise.resolve();
    return new Promise<void>((resolve) => {
      const img = new Image();
      img.src = url;
      img.onload = () => resolve();
      img.onerror = () => resolve();
    });
  });
  return Promise.all(promises).then(() => {});
};

function LiveCountdownDisplay({
  unlockAtMs,
  onExpired,
}: {
  unlockAtMs: number | null;
  onExpired?: () => void;
}) {
  const [timeText, setTimeText] = useState(() =>
    unlockAtMs ? formatTimeRemaining(Math.max(0, unlockAtMs - Date.now())) : '24h 00m 00s'
  );
  const expiredTriggeredRef = useRef(false);

  useEffect(() => {
    expiredTriggeredRef.current = false;
    if (!unlockAtMs) return;

    const updateTimer = () => {
      const remaining = Math.max(0, unlockAtMs - Date.now());
      setTimeText(formatTimeRemaining(remaining));
      if (remaining <= 0 && !expiredTriggeredRef.current) {
        expiredTriggeredRef.current = true;
        onExpired?.();
      }
    };
    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [unlockAtMs, onExpired]);

  return <span>{timeText}</span>;
}

// ⚡ GLOBAL IN-MEMORY FEED CACHE (PERSISTS ACROSS SPA ROUTING FOR ZERO SKELETON FLASHES)
const globalFeedCache: Record<
  string,
  { profiles: any[]; hasMore: boolean; page: number; quota?: FeedQuotaState; timestamp: number }
> = {};

const getInitialFeed = (tabName: string = 'best-matches'): any[] => {
  if (typeof window !== "undefined") {
    try {
      const saved = sessionStorage.getItem(`cached_dashboard_feed_${tabName}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.profiles && Array.isArray(parsed.profiles) && parsed.profiles.length > 0 && Date.now() - parsed.timestamp < 300000) {
          const applied = applyPersistedInteractions(parsed.profiles);
          globalFeedCache[tabName] = { ...parsed, page: parsed.page || 1, profiles: applied };
          return applied;
        }
      }
    } catch (e) {}
  }
  const fallback = globalFeedCache[tabName]?.profiles || [];
  return applyPersistedInteractions(fallback);
};

export default function VIPCleanDashboardPage() {
  const router = useRouter();
  const { onlineUsers, fetchBulkOnlineStatuses, resolvePresence } = useSignalR();
  const [activeTab, setActiveTab] = useState('best-matches');
  const [profiles, setProfiles] = useState<any[]>([]);
  const [page, setPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [isInitialBoot, setIsInitialBoot] = useState<boolean>(true);
  const [fetchingMore, setFetchingMore] = useState(false);

  useEffect(() => {
    if (!loading && isInitialBoot) {
      setIsInitialBoot(false);
    }
  }, [loading, isInitialBoot]);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [actionState, setActionState] = useState<{ [key: number]: boolean }>({});
  const [actionTypeState, setActionTypeState] = useState<{ [key: number]: string | null }>({});

  // 🔒 24-HOUR ROLLING 20-PROFILE BATCH QUOTA STATE FOR FREE USERS (20 -> 40 -> 60 -> ...)
  const [isCurrentUserPaid, setIsCurrentUserPaid] = useState<boolean>(false);
  // ☑️ Live verification status for sleek unverified nudge banner (auto-hides once verified!)
  const [isCurrentUserVerified, setIsCurrentUserVerified] = useState<boolean>(true);
  const [feedQuota, setFeedQuota] = useState<FeedQuotaState>({
    isLocked: false,
    unlockedBatches: 1,
    unlockedProfileLimit: 20,
    dailyBatchSize: 20,
    unlockAtMs: null,
  });

  // ⚡ Client-only cache hydration after SSR mount (zero hydration mismatch)
  useEffect(() => {
    const initialFeed = getInitialFeed('best-matches');
    if (initialFeed.length > 0) {
      setProfiles(initialFeed);
      setPage(globalFeedCache['best-matches']?.page || 1);
      setHasMore(globalFeedCache['best-matches'] ? globalFeedCache['best-matches'].hasMore : true);
      setLoading(false);
    }
    const initialPaid = getClientSubscriptionStatus().isPaid;
    setIsCurrentUserPaid(initialPaid);
    setFeedQuota(globalFeedCache['best-matches']?.quota || getStoredFeedQuota(initialPaid, 'best-matches'));

    // Check live verification status for Design 1 unverified nudge banner
    const syncVerifyStatus = async () => {
      try {
        const token = getAuthToken();
        const stored = localStorage.getItem('user_details') || localStorage.getItem('user_session');
        if (!token || !stored) return;
        const parsed = JSON.parse(stored);
        const uid = Number(parsed.userId || parsed.UserId || parsed.id || 0);
        const localVerified = Boolean(parsed.isVerified === true || parsed.isVerified === 1 || parsed.IsVerified === true);
        setIsCurrentUserVerified(localVerified);
        if (uid > 0) {
          const res = await fetchProfileDetailsApi(uid, token);
          if (res?.success && res?.data) {
            const p = res.data.profile || res.data.Profile || res.data;
            const liveVerified = Boolean(p.isVerified === true || p.isVerified === 1 || p.IsVerified === true);
            setIsCurrentUserVerified(liveVerified);
          }
        }
      } catch {}
    };
    syncVerifyStatus();
    window.addEventListener('nq_profile_verified_updated', syncVerifyStatus);
    return () => window.removeEventListener('nq_profile_verified_updated', syncVerifyStatus);
  }, []);

  const isQuotaActive =
    !isCurrentUserPaid &&
    feedQuota.isLocked &&
    feedQuota.unlockAtMs !== null &&
    feedQuota.unlockAtMs > Date.now();

  const getToken = useCallback((): string | null => getAuthToken(), []);
  const latestRequestIdRef = useRef<number>(0);
  const isPaidRef = useRef<boolean>(isCurrentUserPaid);
  useEffect(() => {
    isPaidRef.current = isCurrentUserPaid;
  }, [isCurrentUserPaid]);

  const loadDashboardData = useCallback(async (
    tabName: string,
    pageNum: number,
    append: boolean = false,
    forceFresh: boolean = false
  ) => {
    const token = getToken();
    if (!token) {
      router.push('/');
      return;
    }

    const requestId = ++latestRequestIdRef.current;

    // ⚡ 0MS INSTANT TAB CACHE HIT (ALWAYS HYDRATES QUOTA STATE SO LOCK TIMER NEVER DISAPPEARS!)
    if (!forceFresh && pageNum === 1 && !append && globalFeedCache[tabName] && globalFeedCache[tabName].profiles.length > 0) {
      const cached = globalFeedCache[tabName];
      const livePaid = getClientSubscriptionStatus().isPaid;
      const hydratedQuota = cached.quota || getStoredFeedQuota(livePaid, tabName);
      const quotaExpiredNow =
        !livePaid &&
        hydratedQuota.isLocked &&
        hydratedQuota.unlockAtMs !== null &&
        Date.now() >= hydratedQuota.unlockAtMs;

      if (!quotaExpiredNow) {
        setProfiles(applyPersistedInteractions(cached.profiles));
        setPage(cached.page || 1);
        setHasMore(cached.hasMore);
        setFeedQuota(hydratedQuota);
        setLoading(false);

        // If cached less than 45 seconds ago, skip network call (Zero DB Hit)
        if (Date.now() - cached.timestamp < 45000) {
          return;
        }
      }
    } else if (pageNum === 1 && !append) {
      if (!forceFresh && (!globalFeedCache[tabName] || globalFeedCache[tabName].profiles.length === 0)) {
        setLoading(true);
      }
    } else {
      setFetchingMore(true);
    }

    const res = await fetchDashboardApi(tabName, pageNum, token);

    // 🛡️ Ignore stale out-of-order responses (prevents older page=2 or pre-expiry response from wiping fresh feed!)
    if (requestId !== latestRequestIdRef.current) {
      return;
    }

    if (res.isUnauthorized) {
      toast.dismiss();
      handleSilentSessionExpiry();
      return;
    }

    if (res.success && res.data) {
      const rawList = res.data.profiles || res.data.Profiles || [];
      const list = applyPersistedInteractions(rawList);
      const clientSub = getClientSubscriptionStatus();
      const serverPaid = Boolean(res.data.isCurrentUserPaid || res.data.IsCurrentUserPaid);
      // 🔒 SERVER IS SINGLE SOURCE OF TRUTH (NEVER override server-expired status with stale localStorage!)
      const userPaid = serverPaid;

      // Update ref BEFORE syncSubscriptionToStorage so our own event listener does NOT double-trigger a redundant refetch!
      isPaidRef.current = userPaid;
      setIsCurrentUserPaid(userPaid);

      // Sync authoritative server paid/expired status cleanly across storage
      if (typeof window !== "undefined") {
        const srvPlanName = res.data.currentUserPlanName || res.data.CurrentUserPlanName || '';
        const srvExpiry = res.data.currentUserPlanExpiry || res.data.CurrentUserPlanExpiry || null;
        const srvRemContacts = res.data.remainingContactsAllowed ?? res.data.RemainingContactsAllowed ?? 0;

        if (clientSub.isPaid !== userPaid || (userPaid && srvExpiry && srvExpiry !== clientSub.expiryDate)) {
          syncSubscriptionToStorage(
            userPaid
              ? {
                  isPaid: true,
                  isActive: true,
                  isExpired: false,
                  planName: srvPlanName || 'VIP Member',
                  expiryDate: srvExpiry,
                  remainingContacts: Number(srvRemContacts) || 0,
                }
              : {
                  isPaid: false,
                  isActive: false,
                  isExpired: true,
                  planName: 'Free Member',
                  expiryDate: srvExpiry,
                  remainingContacts: 0,
                }
          );
        }
      }

      const prevCount = append ? (globalFeedCache[tabName]?.profiles?.length || 0) : 0;
      const estimatedTotalLoaded = prevCount + list.length;
      const resolvedQuota = resolveFeedQuotaFromServer(
        res.data,
        estimatedTotalLoaded,
        pageNum,
        userPaid,
        tabName
      );
      setFeedQuota(resolvedQuota);

      const maxAllowedProfiles = userPaid ? Infinity : resolvedQuota.unlockedProfileLimit;
      let finalProfiles: any[] = [];

      if (append) {
        setProfiles((prev) => {
          const seen = new Set(prev.map((p) => Number(p.userId || p.UserId || 0)));
          const uniqueIncoming = list.filter((p: any) => {
            const id = Number(p.userId || p.UserId || 0);
            return id > 0 && !seen.has(id);
          });
          const combined = [...prev, ...uniqueIncoming];
          finalProfiles = userPaid ? combined : combined.slice(0, maxAllowedProfiles);
          return finalProfiles;
        });
      } else {
        finalProfiles = userPaid ? list : list.slice(0, maxAllowedProfiles);
        setProfiles(finalProfiles);
      }

      const isQuotaTab = tabName === 'best-matches' || tabName === 'online';
      const nextHasMore = userPaid || !isQuotaTab
        ? list.length >= DAILY_FREE_PROFILE_LIMIT
        : (!resolvedQuota.isLocked && list.length >= DAILY_FREE_PROFILE_LIMIT && pageNum < resolvedQuota.unlockedBatches);
      setHasMore(nextHasMore);

      // Persist full feed + quota snapshot to memory cache & sessionStorage (even on append!)
      const existingCached = globalFeedCache[tabName]?.profiles || [];
      const mergedForCache = append
        ? (() => {
            const seen = new Set(existingCached.map((p) => Number(p.userId || p.UserId || 0)));
            const fresh = list.filter((p: any) => {
              const id = Number(p.userId || p.UserId || 0);
              return id > 0 && !seen.has(id);
            });
            const combined = [...existingCached, ...fresh];
            return userPaid ? combined : combined.slice(0, maxAllowedProfiles);
          })()
        : finalProfiles;

      const cacheObj = {
        profiles: mergedForCache,
        hasMore: nextHasMore,
        page: pageNum,
        quota: resolvedQuota,
        timestamp: Date.now(),
      };
      globalFeedCache[tabName] = cacheObj;
      if (typeof window !== "undefined") {
        try {
          sessionStorage.setItem(`cached_dashboard_feed_${tabName}`, JSON.stringify(cacheObj));
        } catch (e) {}
      }

      if (!append && finalProfiles.length > 0) {
        const photoUrls = finalProfiles.map((p: any) => p.photoUrl || p.mainPhotoUrl || p.PhotoUrl).filter(Boolean);
        preloadCardImages(photoUrls);
      }
    }

    setLoading(false);
    setFetchingMore(false);
  }, [getToken, router]);

  // 🔓 AUTO-UNLOCK HANDLER: Exact second 24h timer hits 00:00:00, replace with 20 BRAND-NEW unseen fresh matches!
  const handleQuotaExpired = useCallback(() => {
    const unlocked = clearStoredQuotaOnUnlock(activeTab);
    setFeedQuota(unlocked);
    delete globalFeedCache[activeTab];
    if (typeof window !== "undefined") {
      try {
        sessionStorage.removeItem(`cached_dashboard_feed_${activeTab}`);
      } catch {}
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setPage(1);
    setHasMore(false);
    loadDashboardData(activeTab, 1, false, true);
  }, [activeTab, loadDashboardData]);

  useEffect(() => {
    // ⚡ PROACTIVE ROUTE PREFETCHING FOR 0-MS INSTANT SUB-PAGE SWITCHING
    try {
      router.prefetch('/dashboard/profile');
      router.prefetch('/dashboard/activity');
      router.prefetch('/dashboard/find-match');
      router.prefetch('/dashboard/messages');
      router.prefetch('/dashboard/my-profile');
    } catch {}

    const cached = globalFeedCache[activeTab];
    if (cached && cached.profiles.length > 0 && Date.now() - cached.timestamp < 45000) {
      setPage(cached.page || 1);
    } else {
      setPage(1);
    }
    loadDashboardData(activeTab, 1, false);
  }, [activeTab, loadDashboardData, router]);

  // ⚡ LIVE ZERO-REFRESH SUBSCRIPTION REACTION:
  // - Free -> VIP: Immediately clears 20-profile lock card & unlocks unlimited matches!
  // - VIP -> Expired/Free: Immediately clears VIP cache & re-enforces 20-profile lock + 24h timer without page refresh or logout!
  useEffect(() => {
    const handleSubChange = (e: any) => {
      const liveStatus = getClientSubscriptionStatus();
      const nextPaid = Boolean(e?.detail?.isPaid ?? liveStatus.isPaid);
      const actuallyChanged = nextPaid !== isPaidRef.current;

      isPaidRef.current = nextPaid;
      setIsCurrentUserPaid(nextPaid);
      if (nextPaid) {
        setFeedQuota({
          isLocked: false,
          unlockedBatches: 9999,
          unlockedProfileLimit: 999999,
          dailyBatchSize: DAILY_FREE_PROFILE_LIMIT,
          unlockAtMs: null,
        });
      }

      if (actuallyChanged) {
        Object.keys(globalFeedCache).forEach((k) => delete globalFeedCache[k]);
        if (typeof window !== "undefined") {
          try {
            sessionStorage.removeItem(`cached_dashboard_feed_${activeTab}`);
          } catch {}
        }
        setPage(1);
        setHasMore(nextPaid);
        loadDashboardData(activeTab, 1, false, true);
      }
    };

    window.addEventListener('subscription_updated', handleSubChange);
    return () => window.removeEventListener('subscription_updated', handleSubChange);
  }, [activeTab, loadDashboardData]);

  // ⚡ PURE REAL-TIME VERIFICATION: Query Redis to ensure only truly active users show green dots
  useEffect(() => {
    if (profiles.length > 0) {
      const ids = profiles.map((p: any) => Number(p.userId || p.UserId)).filter((id: number) => id > 0);
      if (ids.length > 0) {
        fetchBulkOnlineStatuses(ids);
      }
    }
  }, [profiles, fetchBulkOnlineStatuses]);

  // 🚀 AUTOMATIC INFINITE SCROLL PAGING (TRIGGERED NEAR BOTTOM OF SCROLL)
  useEffect(() => {
    const handleScroll = () => {
      if (loading || fetchingMore || !hasMore) return;
      if (!isCurrentUserPaid && page >= feedQuota.unlockedBatches) return;

      if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 1400) {
        setPage((prevPage) => {
          const nextPage = prevPage + 1;
          loadDashboardData(activeTab, nextPage, true);
          return nextPage;
        });
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [loading, fetchingMore, hasMore, isCurrentUserPaid, page, feedQuota.unlockedBatches, activeTab, loadDashboardData]);

  // 🚀 0MS INSTANT OPTIMISTIC UI INTERACTION
  const shortlistInFlightRef = useRef<Set<number>>(new Set());

  const handleInteraction = async (receiverUserId: number, type: string, status: string = 'PENDING') => {
    const token = getToken();

    const targetId = Number(receiverUserId);
    const upperType = type.toUpperCase();
    const isShortlist = upperType === 'SHORTLIST';

    // Shortlist uses its own independent lock so it NEVER shows a loader on Interest or any other button!
    if (isShortlist) {
      if (shortlistInFlightRef.current.has(targetId)) return;
      shortlistInFlightRef.current.add(targetId);

      const nextShort = status === 'SHORTLISTED' || status === 'ACTIVE';
      saveShortlistState(targetId, nextShort);
      showActionFeedback(nextShort ? 'Saved ★' : 'Removed from Saved', nextShort ? 'sparkle' : 'neutral');
      const patchShort = (p: any) =>
        Number(p.userId || p.UserId || 0) === targetId
          ? { ...p, isShortlisted: nextShort, IsShortlisted: nextShort }
          : p;
      setProfiles((prevProfiles) => prevProfiles.map(patchShort));
      Object.keys(globalFeedCache).forEach((tabKey) => {
        if (globalFeedCache[tabKey]?.profiles) {
          globalFeedCache[tabKey].profiles = globalFeedCache[tabKey].profiles.map(patchShort);
        }
      });

      if (token) {
        try {
          const response = await handleInteractionApiCall(receiverUserId, type, status, token);
          if (response && response.isUnauthorized) {
            toast.dismiss();
            toast.error("Session expired.", { id: 'nq-toast' });
            router.push('/');
          }
        } catch (e) {
          console.error("Shortlist sync failed:", e);
        } finally {
          shortlistInFlightRef.current.delete(targetId);
        }
      } else {
        shortlistInFlightRef.current.delete(targetId);
      }
      return;
    }

    // Latest-wins generation counter (0ms Optimistic UI — NEVER drops a rapid Send -> Withdraw -> Send click!)
    if (!token) return;
    const genKey = `int_${targetId}`;
    const nextGen = ((shortlistInFlightRef as any).genMap?.[genKey] || 0) + 1;
    if (!(shortlistInFlightRef as any).genMap) (shortlistInFlightRef as any).genMap = {};
    (shortlistInFlightRef as any).genMap[genKey] = nextGen;

    const prevProfilesSnapshot = profiles;
    const isPhotoReq = upperType === 'PHOTO_REQUEST';
    const isInterest = upperType === 'INTEREST';
    const isUndoInterest = upperType === 'UNDO_INTEREST' || (isInterest && status === 'WITHDRAWN');
    const isRemoveCard = !isPhotoReq && (status === 'ACCEPTED' || status === 'DECLINED' || activeTab === 'requests');

    // Ask glossy bottom-sheet confirmation before removing/withdrawing a sent interest
    if (isUndoInterest) {
      const targetProfile = profiles.find((p) => Number(p.userId || p.UserId || 0) === targetId);
      const memberName = targetProfile?.fullName || targetProfile?.FullName || 'this member';
      const ok = await confirmWithdrawInterest(memberName);
      if (!ok) return;
    }

    const patchItem = (p: any) => {
      if (Number(p.userId || p.UserId || 0) === targetId) {
        const updated = { ...p };
        if (isPhotoReq) {
          updated.hasRequestedMyPhoto = false;
          updated.HasRequestedMyPhoto = false;
          updated.photoRequestStatus = status === 'ACCEPTED' ? 'Accepted' : status === 'DECLINED' ? 'Declined' : 'SentPending';
        } else if (isUndoInterest) {
          updated.isInterestSent = false;
          updated.IsInterestSent = false;
          updated.hasSentInterest = false;
          updated.interestStatus = 'Withdrawn';
          updated.InterestStatus = 'Withdrawn';
        } else if (isInterest) {
          updated.isInterestSent = true;
          updated.IsInterestSent = true;
          updated.hasSentInterest = true;
          updated.interestStatus = 'SentPending';
          updated.InterestStatus = 'SentPending';
        }
        return updated;
      }
      return p;
    };

    // ⚡ For INTEREST (PENDING), validate with server FIRST so 24h cooldown / 20-limit never fires a fake heart animation or rollback!
    const isSendInterest = isInterest && status === 'PENDING';
    if (!isSendInterest) {
      if (isRemoveCard) {
        if (status === 'ACCEPTED') {
          showActionFeedback('Proposal Accepted!', 'accept');
        } else if (status === 'DECLINED') {
          showActionFeedback('Proposal Declined', 'neutral');
        } else if (isUndoInterest) {
          showActionFeedback('Proposal Removed', 'undo');
        }
        setProfiles((prevProfiles) => prevProfiles.filter((p) => Number(p.userId || p.UserId || 0) !== targetId));
      } else {
        if (isPhotoReq) {
          showActionFeedback(status === 'ACCEPTED' ? 'Photo Request Accepted!' : 'Photo Request Declined', status === 'ACCEPTED' ? 'accept' : 'neutral');
        } else if (isUndoInterest) {
          saveInterestSentState(targetId, 'WITHDRAWN');
          showActionFeedback('Proposal Removed', 'undo');
        }
        setProfiles((prevProfiles) => prevProfiles.map(patchItem));
      }
    }

    try {
      const response = await handleInteractionApiCall(receiverUserId, type, status, token);
      if (response && response.isUnauthorized) {
        if (!isSendInterest) setProfiles(prevProfilesSnapshot);
        toast.dismiss();
        toast.error("Session expired.", { id: 'nq-toast' });
        router.push('/');
        return;
      }

      if (!response || !response.success) {
        // Only roll back if this is still the user's latest click for this card
        if ((shortlistInFlightRef as any).genMap?.[genKey] === nextGen) {
          if (!isSendInterest) {
            setProfiles(prevProfilesSnapshot);
            if (isUndoInterest) saveInterestSentState(targetId, 'SENT');
          }
          if (!response?.isLimitReached && response?.message && !String(response.message).toLowerCase().includes('already sent')) {
            toast.error(response.message, { id: 'nq-toast' });
          }
        }
        return;
      }

      if (isSendInterest) {
        saveInterestSentState(targetId, 'SENT');
        showActionFeedback('Proposal Sent!', 'heart');
        setProfiles((prevProfiles) => prevProfiles.map(patchItem));
      }

      // Sync global & session caches cleanly
      if (isRemoveCard) {
        if (globalFeedCache[activeTab]) {
          globalFeedCache[activeTab].profiles = globalFeedCache[activeTab].profiles.filter(
            (p) => Number(p.userId || p.UserId || 0) !== targetId
          );
        }
      } else {
        Object.keys(globalFeedCache).forEach((tabKey) => {
          if (globalFeedCache[tabKey]?.profiles) {
            globalFeedCache[tabKey].profiles = globalFeedCache[tabKey].profiles.map(patchItem);
            if (typeof window !== "undefined") {
              try {
                sessionStorage.setItem(`cached_dashboard_feed_${tabKey}`, JSON.stringify(globalFeedCache[tabKey]));
              } catch (e) {}
            }
          }
        });
      }
    } catch (e) {
      console.error("Interaction sync failed:", e);
      if ((shortlistInFlightRef as any).genMap?.[genKey] === nextGen) {
        setProfiles(prevProfilesSnapshot);
      }
    }
  };

  const isNavigatingRef = useRef(false);
  const handleViewProfile = (userId: number) => {
    if (isNavigatingRef.current) return;
    isNavigatingRef.current = true;
    setTimeout(() => { isNavigatingRef.current = false; }, 1200);
    if (typeof window !== "undefined") {
      sessionStorage.setItem("last_browse_page", "/dashboard");
    }
    router.push(`/dashboard/profile?userId=${userId}`);
  };

  const handleInitiateChat = (profile: any) => {
    const status = getClientSubscriptionStatus();
    const canChat = status.isPaid && status.canChat;

    if (canChat) {
      if (typeof window !== "undefined") { sessionStorage.setItem("last_browse_page", "/dashboard"); }
      sessionStorage.setItem('active_chat_target', JSON.stringify({
        userId: profile.userId || profile.UserId,
        fullName: profile.fullName || profile.FullName,
        photoUrl: profile.photoUrl || profile.mainPhotoUrl || profile.PhotoUrl || ''
      }));
      router.push('/dashboard/messages');
    } else {
      setShowSubscriptionModal(true);
    }
  };

  const tabs = [
    { id: 'best-matches', label: 'Best Matches' },
    { id: 'online', label: 'Online Now' },
  ];

  // ⚡ PURE REAL-TIME FILTERING: Unified authoritative presence check
  const displayedProfiles = useMemo(() => {
    if (activeTab === 'online') {
      return profiles.filter((p) => {
        const uId = Number(p.userId || p.UserId || 0);
        return resolvePresence(uId, Boolean(p.isOnline ?? p.IsOnline)).isOnline;
      });
    }
    if (activeTab === 'premium') {
      return profiles.filter((p) => Boolean(p.isPremium ?? p.IsPremium));
    }
    return profiles;
  }, [profiles, activeTab, resolvePresence]);

  
  // ⚡ Sync shortlist updates in real-time across all tabs & pages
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
      Object.keys(globalFeedCache).forEach((tabKey) => {
        if (globalFeedCache[tabKey]?.profiles) {
          globalFeedCache[tabKey].profiles = globalFeedCache[tabKey].profiles.map((p) => {
            if (Number(p.userId || p.UserId || 0) === Number(userId)) {
              return { ...p, isShortlisted, IsShortlisted: isShortlisted };
            }
            return p;
          });
          if (typeof window !== "undefined") {
            try {
              sessionStorage.setItem('cached_dashboard_feed_' + tabKey, JSON.stringify(globalFeedCache[tabKey]));
            } catch (e) {}
          }
        }
      });
    };
    const handleInterestSentUpdate = (e: any) => {
      const { userId, status } = e.detail || {};
      if (!userId) return;
      const targetNum = Number(userId);

      const applyPatch = (p: any) => {
        if (Number(p.userId || p.UserId || 0) !== targetNum) return p;
        if (status === 'ACCEPTED') {
          return { ...p, isInterestSent: false, IsInterestSent: false, isInterestReceived: false, IsInterestReceived: false, interestStatus: 'Accepted', InterestStatus: 'Accepted' };
        }
        if (status === 'DECLINED') {
          return { ...p, isInterestSent: false, IsInterestSent: false, isInterestReceived: false, IsInterestReceived: false, interestStatus: 'Declined', InterestStatus: 'Declined' };
        }
        if (status === 'WITHDRAWN') {
          return { ...p, isInterestSent: false, IsInterestSent: false, hasSentInterest: false, interestStatus: 'Withdrawn', InterestStatus: 'Withdrawn' };
        }
        return { ...p, isInterestSent: true, IsInterestSent: true, hasSentInterest: true, interestStatus: 'SentPending', InterestStatus: 'SentPending' };
      };

      setProfiles((prev) => prev.map(applyPatch));

      Object.keys(globalFeedCache).forEach((tabKey) => {
        if (globalFeedCache[tabKey]?.profiles) {
          globalFeedCache[tabKey].profiles = globalFeedCache[tabKey].profiles.map(applyPatch);
          if (typeof window !== "undefined") {
            try {
              sessionStorage.setItem(`cached_dashboard_feed_${tabKey}`, JSON.stringify(globalFeedCache[tabKey]));
            } catch (e) {}
          }
        }
      });
    };

    const handleNetworkRecovered = () => {
      loadDashboardData(activeTab, 1, false);
    };

    window.addEventListener('shortlist_updated', handleShortlistUpdate);
    window.addEventListener('interest_sent_updated', handleInterestSentUpdate);
    window.addEventListener('network_recovered', handleNetworkRecovered);

    return () => {
      window.removeEventListener('shortlist_updated', handleShortlistUpdate);
      window.removeEventListener('interest_sent_updated', handleInterestSentUpdate);
      window.removeEventListener('network_recovered', handleNetworkRecovered);
    };
  }, [activeTab, loadDashboardData]);

  return (
    <div className="min-h-screen bg-white font-sans text-slate-900 pb-28 pt-0 selection:bg-[#e21e5b] selection:text-white">
      <AppInstallWelcomeModal />

      <style jsx global>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
      `}</style>

      {/* 🌟 NIKAH FILTER TABS ROW (100% FIXED UNDER FIXED SLIM HEADER) */}
      <div className="fixed top-14 md:top-15 inset-x-0 z-40 bg-white py-2 px-3 sm:px-6 lg:px-8 border-b border-slate-100 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 overflow-x-auto no-scrollbar">
          {tabs.map((t) => {
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  if (activeTab !== t.id) {
                    const cached = globalFeedCache[t.id];
                    if (cached && cached.profiles && cached.profiles.length > 0) {
                      setProfiles(cached.profiles);
                      setHasMore(cached.hasMore);
                      setPage(cached.page || 1);
                      setFeedQuota(cached.quota || getStoredFeedQuota(isCurrentUserPaid, t.id));
                      setLoading(false);
                    } else {
                      const sessionFeed = getInitialFeed(t.id);
                      setFeedQuota(getStoredFeedQuota(isCurrentUserPaid, t.id));
                      if (sessionFeed.length > 0) {
                        setProfiles(sessionFeed);
                        setHasMore(globalFeedCache[t.id]?.hasMore ?? true);
                        setPage(globalFeedCache[t.id]?.page || 1);
                        setLoading(false);
                      } else {
                        setLoading(true);
                      }
                    }
                    setActiveTab(t.id);
                  }
                }}
                className={`px-4 py-1.5 rounded-xl text-xs sm:text-sm transition-all duration-150 cursor-pointer whitespace-nowrap border ${
                  isActive 
                    ? 'bg-[#0f0f0f] text-white border-[#0f0f0f] font-semibold shadow-xs' 
                    : 'bg-white text-[#0f0f0f] border-slate-200 hover:bg-slate-50 font-medium'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-[110px] md:pt-[116px] space-y-4">
        {/* ☑️ DESIGN 1 UNVERIFIED TRUST NUDGE BANNER (Auto-hides once user earns Blue Tick) */}
        {!isCurrentUserVerified && (
          <div className="rounded-2xl bg-gradient-to-r from-[#FFF1F2] to-[#FFE4E6] border border-[#FECDD3] px-3.5 py-2.5 flex items-center gap-3 shadow-[0_2px_10px_rgba(217,27,92,0.06)]">
            <div className="w-9 h-9 rounded-xl bg-[#0284C7] text-white flex items-center justify-center shrink-0 shadow-xs">
              <BadgeCheck size={19} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-extrabold text-slate-900 leading-tight">
                Get Verified Blue Tick
              </p>
              <p className="text-[11.5px] text-slate-600 leading-tight mt-0.5 truncate">
                Verified profiles get 3× more responses
              </p>
            </div>
            <button
              type="button"
              onClick={() => router.push('/dashboard/verification')}
              className="px-3.5 py-2 rounded-xl bg-[#d91b5c] hover:bg-[#be1650] text-white text-[12px] font-extrabold whitespace-nowrap shadow-xs cursor-pointer transition-all"
            >
              Verify
            </button>
          </div>
        )}

        {/* PROFILES GRID */}
        {loading && isInitialBoot ? (
          <div className="fixed inset-0 z-[9999] bg-white flex items-center justify-center">
            <RosePulseLoader
              title="Finding your best matches…"
              subtitle="Curating verified profiles for you"
              minHeightClass="min-h-screen"
            />
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <ProfileCardSkeleton key={idx} />
            ))}
          </div>
        ) : displayedProfiles.length === 0 ? (
          <div className="py-16 px-4 text-center max-w-md mx-auto space-y-4">
            <div className="w-16 h-16 rounded-full bg-rose-50 border border-rose-100 text-[#d91b5c] flex items-center justify-center mx-auto shadow-xs">
              <Sparkles size={28} className="text-[#d91b5c]" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-serif font-extrabold uppercase text-slate-900 tracking-tight">No Profiles Available</h3>
              <p className="text-slate-500 text-xs font-semibold max-w-xs mx-auto leading-relaxed">
                {activeTab === 'online' 
                  ? 'There are currently no members online right now. Switch to Best Matches to explore profiles.'
                  : 'There are currently no profiles available in this category. Check back later.'}
              </p>
            </div>
            <button 
              type="button"
              onClick={() => loadDashboardData(activeTab, 1, false)}
              className="px-6 py-2.5 rounded-full bg-[#d91b5c] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#b01348] shadow-md flex items-center gap-2 mx-auto cursor-pointer"
            >
              <RefreshCw size={14} /> Refresh Feed
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
              {displayedProfiles.map((profile) => {
                const uId = Number(profile.userId || profile.UserId || 0);
                return (
                  <ProfileCard
                    key={uId}
                    profile={profile}
                    actionLoading={actionState[uId] || false}
                    actionLoadingType={actionTypeState[uId] || null}
                    onInteraction={handleInteraction}
                    onViewProfile={handleViewProfile}
                    onInitiateChat={handleInitiateChat}
                  />
                );
              })}
            </div>

            {/* 🔒 CONTINUOUS 24-HOUR ROLLING LIMIT CARD (ALWAYS VISIBLE BELOW UNLOCKED BATCH UNTIL EXACT 24H UNLOCK) */}
            {(!loading && !isCurrentUserPaid && displayedProfiles.length > 0 && isQuotaActive) && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-gradient-to-b from-white via-[#FFFDF5] to-white text-slate-900 rounded-3xl p-6 sm:p-9 border-2 border-amber-300 shadow-[0_12px_45px_rgba(217,119,6,0.12)] text-center max-w-xl mx-auto space-y-5 relative overflow-hidden my-6 backdrop-blur-md"
              >
                {/* Glowing Glossy Gold Background Accents */}
                <div className="absolute -top-16 -right-16 w-44 h-44 bg-amber-400/20 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute -bottom-16 -left-16 w-44 h-44 bg-[#E21E5B]/10 rounded-full blur-3xl pointer-events-none" />

                <div className="relative">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 via-amber-300 to-yellow-500 text-slate-950 border-2 border-white flex items-center justify-center mx-auto shadow-lg shadow-amber-400/30">
                    <Lock size={28} className="text-slate-950 stroke-[2.5]" />
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="inline-flex items-center gap-1.5 bg-gradient-to-r from-amber-100 to-yellow-100 text-amber-900 border border-amber-300/80 text-[11px] font-black uppercase px-4 py-1.5 rounded-full tracking-wider shadow-xs">
                    <Crown size={13} className="text-amber-600 fill-amber-600" />
                    <span>24-Hour Free Limit Reached</span>
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-serif font-black text-slate-900 tracking-tight mt-1">
                    {activeTab === 'online'
                      ? `${feedQuota.dailyBatchSize} / ${feedQuota.dailyBatchSize} Today's Online Matches Viewed`
                      : `${feedQuota.dailyBatchSize} / ${feedQuota.dailyBatchSize} Today's Free Matches Viewed`}
                  </h3>
                  <p className="text-slate-600 text-xs sm:text-sm font-medium max-w-md mx-auto leading-relaxed">
                    Aapne aaj ke <strong className="text-slate-900">{feedQuota.dailyBatchSize} free rishte</strong> dekh liye hain. Agle{' '}
                    <strong className="text-slate-900">{feedQuota.dailyBatchSize} bilkul naye rishte</strong>{' '}
                    ({formatUnlockTimeLabel(feedQuota.unlockAtMs)}) unlock honge — ya abhi VIP ban kar{' '}
                    <span className="text-[#E21E5B] font-bold">Unlimited Profiles</span> anytime!
                  </p>
                </div>

                {/* 🕒 CONTINUOUS LIVE 24-HOUR ROLLING COUNTDOWN TIMER */}
                <div className="bg-gradient-to-br from-amber-500/10 via-yellow-500/15 to-amber-500/5 p-4 rounded-2xl border-2 border-amber-300/70 max-w-xs mx-auto text-center space-y-1.5 shadow-sm backdrop-blur-xs">
                  <span className="text-[10px] uppercase font-black tracking-widest text-amber-800 block">
                    Next {feedQuota.dailyBatchSize} Fresh Matches Unlock In
                  </span>
                  <div className="flex items-center justify-center gap-2 text-amber-700 font-mono font-black text-2xl sm:text-3xl tracking-widest">
                    <LiveCountdownDisplay
                      unlockAtMs={feedQuota.unlockAtMs}
                      onExpired={handleQuotaExpired}
                    />
                  </div>
                  <span className="text-[11px] font-bold text-amber-900/80 block">
                    Unlocks {formatUnlockTimeLabel(feedQuota.unlockAtMs)}
                  </span>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setShowSubscriptionModal(true)}
                    className="w-full sm:w-auto px-9 py-4 rounded-full bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-500 hover:to-yellow-500 text-slate-950 font-black text-xs uppercase tracking-wider shadow-xl shadow-amber-500/25 hover:shadow-2xl active:scale-95 transition-all flex items-center justify-center gap-2 mx-auto cursor-pointer border border-amber-200"
                  >
                    <Crown size={18} className="fill-slate-950" />
                    <span>Upgrade to VIP &amp; Unlock All</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              </motion.div>
            )}

            {/* INFINITE SCROLL BOTTOM LOADING INDICATOR */}
            {fetchingMore && (
              <div className="flex items-center justify-center gap-2 py-6 text-[#d91b5c]">
                <Loader2 size={24} className="animate-spin text-[#d91b5c]" />
                <span className="text-xs font-extrabold uppercase tracking-widest text-slate-500">Loading More Profiles...</span>
              </div>
            )}
          </div>
        )}

      </div>

      {/* 👑 VIP PREMIUM SUBSCRIPTION MODAL */}
      <SubscriptionModal 
        isOpen={showSubscriptionModal} 
        onClose={() => setShowSubscriptionModal(false)} 
      />

    </div>
  );
}
