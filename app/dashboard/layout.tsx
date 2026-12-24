"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef, Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  Bell, MessageSquare, ChevronDown, User, 
  LogOut, Edit3, Search, X, 
  BellRing, Heart, Crown, Sparkles, 
  Eye, Bookmark, Send, Inbox, Flame, ChevronRight, LayoutDashboard, CheckCircle2,
  ArrowLeft, ExternalLink, HeartHandshake, Lock, Settings, PhoneCall, CheckCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Toaster } from 'sonner';
import DashboardHeader from '@/components/layout/dashboard/DashboardHeader';
import DashboardBottomNav from '@/components/layout/dashboard/DashboardBottomNav';
import InterestLimitModal from '@/components/dashboard/InterestLimitModal';
import ConfirmActionSheetHost, { confirmLogout } from '@/components/ConfirmActionSheet';
import { fetchDashboardApi, fetchChatInboxApi, fetchNotificationCountsApi, fetchNotificationsListApi, prefetchMasterBundleApi, handleInteractionApiCall, fetchActiveSubscriptionApi, fetchPrivacySettingsApi } from '@/lib/api';
import { formatIstActivityTime } from '@/lib/dateUtils';
import { syncSubscriptionToStorage, getClientSubscriptionStatus } from '@/lib/subscriptionUtils';
import { DEFAULT_FEMALE_AVATAR } from '@/lib/imageUtils';
import GlobalPresence from '@/components/layout/GlobalPresence';
import CallOverlayModal from '@/components/chat/CallOverlayModal';
import { SignalRProvider } from '@/context/SignalRContext';

import { clearAuthCookies, getAuthToken } from '@/lib/auth';
import {
  EMPTY_NOTIF_COUNTS,
  NOTIF_SEEN_EVENT,
  NotifCountKey,
  NotifCountsMap,
  getNotifSeenStorageKey,
  getUnreadCount,
  loadNotifSeenCounts,
  markNotifKeysSeen,
  reconcileNotifSeenCounts,
} from '@/lib/notificationState';

function DashboardLayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const lastFetchedCountsRef = useRef<number>(0);

  // 💬 MOBILE CHAT STATE
  const [isChatOpenOnMobile, setIsChatOpenOnMobile] = useState(false);

  useEffect(() => {
    const handleChatStateChange = (e: any) => {
      setIsChatOpenOnMobile(Boolean(e.detail?.isChatOpen));
    };
    window.addEventListener('chat_view_changed', handleChatStateChange);
    return () => window.removeEventListener('chat_view_changed', handleChatStateChange);
  }, []);

  useEffect(() => {
    if (!pathname.startsWith('/dashboard/messages')) {
      setIsChatOpenOnMobile(false);
    }
  }, [pathname]);

  // 🚪 LOGOUT FUNCTION (with glossy confirmation bottom-sheet)
  const handleLogout = useCallback(async () => {
    const ok = await confirmLogout();
    if (!ok) return;
    clearAuthCookies();
    if (typeof window !== "undefined") {
      window.location.href = '/';
    } else {
      router.push('/');
    }
  }, [router]);

  // 🔄 CROSS-TAB AUTH SYNC: Prevents stale/mixed user state when another tab logs out or switches accounts
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'user_token') {
        if (!e.newValue) {
          window.location.href = '/';
        } else if (e.oldValue && e.newValue !== e.oldValue) {
          window.location.reload();
        }
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const [isProfileDrawerOpen, setIsProfileDrawerOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);

  // 🔔 NOTIFICATION DRAWER STATE
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [notificationsList, setNotificationsList] = useState<any[]>([]);
  const [seenCounts, setSeenCounts] = useState<NotifCountsMap>(() => ({ ...EMPTY_NOTIF_COUNTS }));
  const [hasHydratedSeen, setHasHydratedSeen] = useState(false);
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>([]);
  const [notifPrefs, setNotifPrefs] = useState<{ emailNotif: boolean; appNotif: boolean; matchAlerts: boolean; soundAlerts: boolean }>({
    emailNotif: true,
    appNotif: true,
    matchAlerts: true,
    soundAlerts: true,
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem("read_notification_ids");
      if (saved) setReadNotificationIds(JSON.parse(saved));
      const savedPrefs = localStorage.getItem("user_notif_prefs");
      if (savedPrefs) {
        const parsed = JSON.parse(savedPrefs);
        setNotifPrefs((prev) => ({ ...prev, ...parsed }));
      }
    } catch (e) {}

    // Sync alert preferences live from PostgreSQL
    const token = getAuthToken();
    if (token) {
      fetchPrivacySettingsApi(token).then((res) => {
        if (res.success && res.data) {
          const synced = {
            emailNotif: res.data.emailNotif !== false,
            appNotif: res.data.appNotif !== false,
            matchAlerts: res.data.matchAlerts !== false,
            soundAlerts: res.data.soundAlerts !== false,
          };
          setNotifPrefs(synced);
          try { localStorage.setItem("user_notif_prefs", JSON.stringify(synced)); } catch {}
        }
      }).catch(() => {});
    }

    const onNotifPrefsUpdated = (e: any) => {
      if (e?.detail) {
        setNotifPrefs((prev) => ({ ...prev, ...e.detail }));
      } else {
        try {
          const latest = localStorage.getItem("user_notif_prefs");
          if (latest) setNotifPrefs((prev) => ({ ...prev, ...JSON.parse(latest) }));
        } catch {}
      }
    };
    window.addEventListener("notif_prefs_updated", onNotifPrefsUpdated);
    return () => window.removeEventListener("notif_prefs_updated", onNotifPrefsUpdated);
  }, []);
  const [unreadChatCount, setUnreadChatCount] = useState<number>(0);

  // 💬 REAL UNREAD CHAT COUNT TRACKER
  const refreshChatUnreadCount = useCallback(() => {
    if (typeof window === "undefined") return;
    try {
      const cached = sessionStorage.getItem('cached_chat_inbox');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) {
          const total = parsed.reduce((sum: number, c: any) => sum + Number(c.unreadCount ?? c.UnreadCount ?? 0), 0);
          setUnreadChatCount(total);
          return;
        }
      }
    } catch (e) {}
  }, []);

  const lastSubSyncRef = useRef<number>(0);

  const syncLiveSubscription = useCallback(async (force: boolean = false) => {
    const token = getAuthToken();
    if (!token) return;
    const now = Date.now();
    if (!force && now - lastSubSyncRef.current < 15000) return;
    lastSubSyncRef.current = now;

    try {
      const res = await fetchActiveSubscriptionApi(token);
      if (res && res.success) {
        // Always sync EVEN when null or expired so expired VIPs immediately downgrade to Free!
        syncSubscriptionToStorage(res.data ?? null);
      }
    } catch {}
  }, []);

  useEffect(() => {
    refreshChatUnreadCount();

    // 👑 Live subscription sync on mount
    syncLiveSubscription(true);

    // ⚡ SHAADI.COM-STYLE SILENT BACKGROUND PRE-WARMING (0ms Tab Switches with Zero Shimmer!)
    const prewarmTimer = setTimeout(() => {
      try {
        router.prefetch('/dashboard');
        router.prefetch('/dashboard/activity');
        router.prefetch('/dashboard/find-match');
        router.prefetch('/dashboard/messages');
        router.prefetch('/dashboard/my-profile');
        router.prefetch('/dashboard/edit-profile');
        router.prefetch('/dashboard/settings');
        router.prefetch('/dashboard/membership');
        router.prefetch('/dashboard/verification');
        router.prefetch('/dashboard/gallery');
        router.prefetch('/dashboard/payment-info');
        router.prefetch('/dashboard/support');

        const token = getAuthToken();
        // Pre-warm all 33 master dropdowns in 1 single 12KB Brotli call (cached 24h in localStorage)
        prefetchMasterBundleApi();
        if (!token || typeof window === 'undefined') return;

        if (!sessionStorage.getItem('cached_chat_inbox')) {
          fetchChatInboxApi(1, 20, token).then((res) => {
            if (res?.success && Array.isArray(res.data)) {
              try {
                sessionStorage.setItem('cached_chat_inbox', JSON.stringify(res.data));
                const totalUnread = res.data.reduce((s: number, c: any) => s + Number(c.unreadCount ?? c.UnreadCount ?? 0), 0);
                setUnreadChatCount(totalUnread);
              } catch {}
            }
          }).catch(() => {});
        }

        if (!sessionStorage.getItem('cached_activity_recent-feed')) {
          fetchDashboardApi('recent-feed', 1, token).then((res) => {
            if (res?.success && res.data) {
              const list = Array.isArray(res.data) ? res.data : (res.data.profiles || res.data.Profiles || []);
              if (Array.isArray(list) && list.length > 0) {
                try {
                  sessionStorage.setItem('cached_activity_recent-feed', JSON.stringify(list));
                } catch {}
              }
            }
          }).catch(() => {});
        }
      } catch {}
    }, 1200);

    // 🕒 ZERO-REFRESH LIVE EXPIRY WATCHDOG:
    // Checks every 30s if a user's active plan expiry timestamp has just passed while app stayed open (e.g. 3 Dec -> 4 Dec)
    const expiryWatchdog = setInterval(() => {
      try {
        const raw = localStorage.getItem('active_subscription');
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed?.isPaid) {
          const liveStatus = getClientSubscriptionStatus();
          if (!liveStatus.isPaid || liveStatus.isExpired) {
            // Plan just expired on the clock -> downgrade immediately without page refresh or logout!
            syncSubscriptionToStorage({
              ...parsed,
              isPaid: false,
              isActive: false,
              isExpired: true,
              remainingContacts: 0,
            });
            syncLiveSubscription(true);
          }
        }
      } catch {}
    }, 30000);

    // 🔄 Re-verify live subscription when user brings mobile/browser tab back to foreground
    const handleVisibilityOrFocus = () => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        syncLiveSubscription(false);
      }
    };

    const handleChatCountUpdate = (e: any) => {
      if (e?.detail?.count !== undefined) {
        setUnreadChatCount(Number(e.detail.count));
      } else {
        refreshChatUnreadCount();
      }
    };
    const handleGlobalMsg = () => {
      setUnreadChatCount(prev => prev + 1);
    };

    window.addEventListener('chat_unread_count_updated', handleChatCountUpdate);
    window.addEventListener('global_message_received', handleGlobalMsg);
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    return () => {
      clearTimeout(prewarmTimer);
      clearInterval(expiryWatchdog);
      window.removeEventListener('chat_unread_count_updated', handleChatCountUpdate);
      window.removeEventListener('global_message_received', handleGlobalMsg);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [refreshChatUnreadCount, syncLiveSubscription]);

  // 🔄 Re-verify subscription on route transitions (throttled 15s) so expired plans never slip across pages
  useEffect(() => {
    syncLiveSubscription(false);
  }, [pathname, syncLiveSubscription]);
  
  const [counts, setCounts] = useState({
    requestsCount: 0,
    acceptedCount: 0,
    photosCount: 0,
    visitorsCount: 0,
    contactViewsReceivedCount: 0,
    matchesCount: 0,
    shortlistedMeCount: 0,
    shortlistedCount: 0
  });

  // 📱 MOBILE BOTTOM NAV & MAIN HEADER VISIBILITY RULES
  // 📱 MOBILE BOTTOM NAV VISIBILITY RULES:
  // Visible ONLY on main feed tabs: /dashboard, /dashboard/activity, /dashboard/my-profile, and /dashboard/messages (inbox list only).
  // HIDDEN on: /dashboard/find-match, and all sub-pages (edit-profile, gallery, settings, membership, payment-info, support, profile details).
  const isMobileBottomNavVisible = 
    pathname === '/dashboard' ||
    pathname === '/dashboard/activity' ||
    pathname === '/dashboard/my-profile' ||
    (pathname.startsWith('/dashboard/messages') && !isChatOpenOnMobile);

  // 📱 MOBILE MAIN HEADER VISIBILITY RULES:
  // Visible ONLY on /dashboard (home feed).
  // HIDDEN on: /dashboard/activity, /dashboard/find-match, /dashboard/my-profile, messages, and all sub-pages.
  const isMainHeaderVisibleOnMobile = pathname === '/dashboard';

  const isStandaloneBackVisibleOnMobile = false;

  useEffect(() => {
    setSeenCounts(loadNotifSeenCounts());
    setHasHydratedSeen(true);

    const handleSeenSync = (e: Event) => {
      const custom = e as CustomEvent<NotifCountsMap>;
      if (custom?.detail) {
        setSeenCounts(custom.detail);
      } else {
        setSeenCounts(loadNotifSeenCounts());
      }
    };

    const handleCrossTabSeen = (e: StorageEvent) => {
      if (e.key === getNotifSeenStorageKey()) {
        setSeenCounts(loadNotifSeenCounts());
      }
    };

    window.addEventListener(NOTIF_SEEN_EVENT, handleSeenSync);
    window.addEventListener('storage', handleCrossTabSeen);
    return () => {
      window.removeEventListener(NOTIF_SEEN_EVENT, handleSeenSync);
      window.removeEventListener('storage', handleCrossTabSeen);
    };
  }, []);

  const getNotifId = (item: any): string => {
    return String(item?.id || item?.notificationId || item?.interactionId || `${item?.senderUserId || item?.userId}_${item?.type || 'msg'}_${item?.createdAt || ''}`);
  };

  const getNotificationActivityRoute = (item: any, currentCat: string | null): string => {
    const rawType = String(item?.type || item?.notificationType || item?.interactionType || item?.category || currentCat || '').toUpperCase();
    const rawStatus = String(item?.status || item?.interactionStatus || '').toUpperCase();

    if (rawType.includes('PHOTO') || rawType.includes('GALLERY') || rawType.includes('UNLOCK')) {
      return '/dashboard/activity?cat=gallery&tab=gallery-requests-received';
    }
    if (rawType.includes('VISIT') || rawType.includes('VIEW') || rawType.includes('VISITOR')) {
      return '/dashboard/activity?cat=visitors&tab=visitors';
    }
    if (rawType.includes('SHORTLIST')) {
      return '/dashboard/activity?cat=shortlist&tab=shortlisted-me';
    }
    if (rawStatus === 'ACCEPTED' || rawType.includes('ACCEPTED')) {
      return '/dashboard/activity?cat=interests&tab=accepted';
    }
    return '/dashboard/activity?cat=interests&tab=requests';
  };

  const markNotificationAsRead = (notifId: string) => {
    if (!notifId) return;
    setReadNotificationIds((prev) => {
      if (prev.includes(notifId)) return prev;
      const updated = [...prev, notifId];
      try { localStorage.setItem("read_notification_ids", JSON.stringify(updated)); } catch (e) {}
      return updated;
    });
  };

  const markAllNotificationsAsRead = () => {
    const allIds = notificationsList.map(getNotifId);
    setReadNotificationIds((prev) => {
      const merged = Array.from(new Set([...prev, ...allIds]));
      try { localStorage.setItem("read_notification_ids", JSON.stringify(merged)); } catch (e) {}
      return merged;
    });
    const updated = markNotifKeysSeen({
      requestsCount: counts.requestsCount,
      acceptedCount: counts.acceptedCount,
      photosCount: counts.photosCount,
      visitorsCount: counts.visitorsCount,
      contactViewsReceivedCount: counts.contactViewsReceivedCount,
      shortlistedMeCount: counts.shortlistedMeCount,
    });
    setSeenCounts(updated);
  };

  const CATEGORY_TO_COUNT_KEY: Record<string, NotifCountKey> = {
    'interests-requests': 'requestsCount',
    'interests-accepted': 'acceptedCount',
    'photo-requests': 'photosCount',
    'profile-visitors': 'visitorsCount',
    'contact-views': 'contactViewsReceivedCount',
    'shortlisted-me': 'shortlistedMeCount',
  };

  const markKeyAsRead = (key: string) => {
    const countKey = CATEGORY_TO_COUNT_KEY[key];
    if (!countKey) return;
    const updated = markNotifKeysSeen({ [countKey]: counts[countKey] });
    setSeenCounts(updated);
  };

  const getToken = useCallback((): string | null => getAuthToken(), []);

  // ⚡ ULTRA-FAST NON-BLOCKING NOTIFICATION COUNTS (<5ms)
  const loadNotificationCounts = useCallback(async (forceRefresh = false) => {
    const token = getToken();
    if (!token) return;

    // Deduplicate calls within 25 seconds unless forced (e.g. drawer opened)
    const now = Date.now();
    if (!forceRefresh && now - lastFetchedCountsRef.current < 25000) {
      return;
    }
    lastFetchedCountsRef.current = now;

    if (isNotificationOpen) {
      // ⚡ Call dedicated lightweight /api/Dashboard/notifications (falls back cleanly if API not yet deployed)
      let notifList: any[] = [];
      let cLive: any = {};
      let cDash: any = {};

      const lightRes = await fetchNotificationsListApi(token, 25);
      if (lightRes.success) {
        notifList = Array.isArray(lightRes.notifications) ? lightRes.notifications : [];
        cLive = lightRes.counts || {};
      } else {
        const [dashRes, countRes] = await Promise.all([
          fetchDashboardApi('best-matches', 1, token),
          fetchNotificationCountsApi(token).catch(() => null),
        ]);
        cDash = dashRes?.success && dashRes?.data
          ? (dashRes.data.tabCounts || dashRes.data.TabCounts || dashRes.data.counts || dashRes.data.Counts || {})
          : {};
        cLive = countRes?.success && countRes?.data ? countRes.data : {};
        if (dashRes?.success && dashRes?.data) {
          let notes = dashRes.data.notifications || dashRes.data.Notifications || dashRes.data.recentNotifications || [];
          if (notes && !Array.isArray(notes) && typeof notes === 'object') {
            notes = Object.values(notes).flat();
          }
          notifList = Array.isArray(notes) ? notes : [];
        }
      }

      setNotificationsList(notifList);

      setCounts(prev => {
        const next = {
          requestsCount: Number(cLive.requestsCount ?? cLive.RequestsCount ?? cDash.requestsCount ?? cDash.RequestsCount ?? prev.requestsCount),
          acceptedCount: Number(cLive.acceptedCount ?? cLive.AcceptedCount ?? cDash.acceptedCount ?? cDash.AcceptedCount ?? prev.acceptedCount),
          photosCount: Number(cLive.photosCount ?? cLive.PhotosCount ?? cDash.photosCount ?? cDash.PhotosCount ?? prev.photosCount),
          visitorsCount: Number(cLive.visitorsCount ?? cLive.VisitorsCount ?? cDash.visitorsCount ?? cDash.VisitorsCount ?? prev.visitorsCount),
          contactViewsReceivedCount: Number(cLive.contactViewsReceivedCount ?? cLive.ContactViewsReceivedCount ?? prev.contactViewsReceivedCount),
          matchesCount: Number(cDash.matchesCount ?? cDash.MatchesCount ?? prev.matchesCount),
          shortlistedMeCount: Number(cLive.shortlistedMeCount ?? cLive.ShortlistedMeCount ?? prev.shortlistedMeCount),
          shortlistedCount: Number(cLive.shortlistedCount ?? cLive.ShortlistedCount ?? cDash.shortlistedCount ?? cDash.ShortlistedCount ?? prev.shortlistedCount),
        };
        return next;
      });
      setSeenCounts(reconcileNotifSeenCounts({
        requestsCount: cLive.requestsCount ?? cLive.RequestsCount ?? cDash.requestsCount ?? cDash.RequestsCount,
        acceptedCount: cLive.acceptedCount ?? cLive.AcceptedCount ?? cDash.acceptedCount ?? cDash.AcceptedCount,
        photosCount: cLive.photosCount ?? cLive.PhotosCount ?? cDash.photosCount ?? cDash.PhotosCount,
        visitorsCount: cLive.visitorsCount ?? cLive.VisitorsCount ?? cDash.visitorsCount ?? cDash.VisitorsCount,
        contactViewsReceivedCount: cLive.contactViewsReceivedCount ?? cLive.ContactViewsReceivedCount,
        shortlistedMeCount: cLive.shortlistedMeCount ?? cLive.ShortlistedMeCount,
      }));
    } else {
      const res = await fetchNotificationCountsApi(token);
      if (res.success && res.data) {
        const c = res.data;
        setCounts(prev => ({
          ...prev,
          requestsCount: Number(c.requestsCount ?? c.RequestsCount ?? prev.requestsCount),
          acceptedCount: Number(c.acceptedCount ?? c.AcceptedCount ?? prev.acceptedCount),
          photosCount: Number(c.photosCount ?? c.PhotosCount ?? prev.photosCount),
          visitorsCount: Number(c.visitorsCount ?? c.VisitorsCount ?? prev.visitorsCount),
          contactViewsReceivedCount: Number(c.contactViewsReceivedCount ?? c.ContactViewsReceivedCount ?? prev.contactViewsReceivedCount),
          shortlistedMeCount: Number(c.shortlistedMeCount ?? c.ShortlistedMeCount ?? prev.shortlistedMeCount),
          shortlistedCount: Number(c.shortlistedCount ?? c.ShortlistedCount ?? prev.shortlistedCount),
        }));
        setSeenCounts(reconcileNotifSeenCounts({
          requestsCount: c.requestsCount ?? c.RequestsCount,
          acceptedCount: c.acceptedCount ?? c.AcceptedCount,
          photosCount: c.photosCount ?? c.PhotosCount,
          visitorsCount: c.visitorsCount ?? c.VisitorsCount,
          contactViewsReceivedCount: c.contactViewsReceivedCount ?? c.ContactViewsReceivedCount,
          shortlistedMeCount: c.shortlistedMeCount ?? c.ShortlistedMeCount,
        }));
      }
    }
  }, [getToken, isNotificationOpen]);

  useEffect(() => {
    loadNotificationCounts(isNotificationOpen);
  }, [pathname, isNotificationOpen, loadNotificationCounts]);

  const handleNotificationAction = async (senderUserId: number, type: string, status: string) => {
    const token = getToken();
    if (!senderUserId) return;
    await handleInteractionApiCall(senderUserId, type, status, token);
    loadNotificationCounts();
  };

  const handleViewUserProfile = (userId: number) => {
    if (!userId) return;
    sessionStorage.setItem("viewing_profile_target", JSON.stringify({ userId }));
    closeAll();
    router.push('/dashboard/profile');
  };

  const closeAll = useCallback(() => {
    setIsProfileDrawerOpen(false);
    setIsMobileMenuOpen(false);
    setIsNotificationOpen(false);
    setSelectedCategory(null);
  }, []);

  useEffect(() => {
    closeAll();
  }, [pathname, closeAll]);

  // 🔔 CLEAN PURE-WHITE NOTIFICATION CATEGORIES (EXACT REAL UNREAD COUNTS)
  const unreadRequests = getUnreadCount(counts.requestsCount, seenCounts.requestsCount);
  const unreadAccepted = getUnreadCount(counts.acceptedCount, seenCounts.acceptedCount);
  const unreadPhotos = getUnreadCount(counts.photosCount, seenCounts.photosCount);
  const unreadVisitors = getUnreadCount(counts.visitorsCount, seenCounts.visitorsCount);
  const unreadContactViews = getUnreadCount(counts.contactViewsReceivedCount, seenCounts.contactViewsReceivedCount);
  const unreadShortlisted = getUnreadCount(counts.shortlistedMeCount, seenCounts.shortlistedMeCount);

  const categoriesList = [
    {
      key: 'interests-requests',
      label: 'Proposal Requests',
      desc: 'Incoming interests awaiting your reply',
      count: unreadRequests,
      path: '/dashboard/activity?cat=interests&tab=requests',
      icon: Heart,
    },
    {
      key: 'interests-accepted',
      label: 'Accepted Proposals',
      desc: 'Members now connected with you',
      count: unreadAccepted,
      path: '/dashboard/activity?cat=interests&tab=accepted',
      icon: CheckCircle2,
    },
    {
      key: 'photo-requests',
      label: 'Photo Access Requests',
      desc: 'Requests to unlock your private photos',
      count: unreadPhotos,
      path: '/dashboard/activity?cat=gallery&tab=gallery-requests-received',
      icon: Lock,
    },
    {
      key: 'profile-visitors',
      label: 'Profile Visitors',
      desc: 'Members who recently visited your profile',
      count: unreadVisitors,
      path: '/dashboard/activity?cat=visitors&tab=visitors',
      icon: Eye,
    },
    {
      key: 'contact-views',
      label: 'Contact Views',
      desc: 'Members who viewed your contact number',
      count: unreadContactViews,
      path: '/dashboard/activity?cat=contacts&tab=contact-views-received',
      icon: PhoneCall,
    },
    {
      key: 'shortlisted-me',
      label: 'Shortlisted You',
      desc: 'Members who saved your profile',
      count: unreadShortlisted,
      path: '/dashboard/activity?cat=shortlist&tab=shortlisted-me',
      icon: Bookmark,
    },
  ];

  const activeCategoryObj = categoriesList.find((c) => c.key === selectedCategory);

  const activeNotifications = useMemo(() => {
    return notificationsList.filter(item => !readNotificationIds.includes(getNotifId(item)));
  }, [notificationsList, readNotificationIds]);

  const filteredNotifications = useMemo(() => {
    if (!selectedCategory) return activeNotifications;
    return activeNotifications.filter((item) => {
      if (item.category === selectedCategory || item.key === selectedCategory || item.type === selectedCategory) return true;
      const itemType = String(item.type || item.notificationType || item.interactionType || item.category || '').toUpperCase();
      const itemStatus = String(item.status || item.interactionStatus || '').toUpperCase();
      if (selectedCategory === 'interests-requests') {
        if (itemStatus === 'ACCEPTED' || itemStatus === 'DECLINED') return false;
        return (itemType.includes('INTEREST') || itemType.includes('PROPOSAL')) && !itemType.includes('PHOTO');
      }
      if (selectedCategory === 'interests-accepted') return itemType.includes('ACCEPT') || itemStatus === 'ACCEPTED' || itemType.includes('ACCEPTED');
      if (selectedCategory === 'photo-requests') return itemType.includes('PHOTO') || itemType.includes('GALLERY') || itemType.includes('UNLOCK');
      if (selectedCategory === 'profile-visitors') return itemType.includes('PROFILE_VIEW') || itemType.includes('VISIT');
      if (selectedCategory === 'contact-views') return itemType.includes('CONTACT');
      if (selectedCategory === 'shortlisted-me') return itemType.includes('SHORTLIST');
      return true;
    });
  }, [selectedCategory, activeNotifications]);

  // TOTAL UNREAD NOTIFICATIONS COUNT ACROSS ALL CATEGORIES (Exact real sum, honors appNotif & matchAlerts)
  const unreadTotal = (!hasHydratedSeen || !notifPrefs.appNotif)
    ? 0
    : unreadRequests
      + unreadAccepted
      + unreadPhotos
      + unreadContactViews
      + (notifPrefs.matchAlerts ? unreadVisitors : 0)
      + (notifPrefs.matchAlerts ? unreadShortlisted : 0);

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans text-slate-900 selection:bg-[#d91b5c] selection:text-white">
      <Toaster
        position="top-center"
        visibleToasts={1}
        duration={2600}
        toastOptions={{
          style: {
            background: 'rgba(15, 23, 42, 0.95)',
            backdropFilter: 'blur(14px)',
            color: '#FFFFFF',
            border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: '9999px',
            padding: '10px 18px',
            fontSize: '12.5px',
            fontWeight: 600,
            boxShadow: '0 14px 34px rgba(15,23,42,0.32)',
          },
          classNames: {
            success: '!bg-[#0F172A]/95 !text-white !border-emerald-400/25',
            error: '!bg-[#0F172A]/95 !text-white !border-rose-400/30',
            info: '!bg-[#0F172A]/95 !text-white !border-white/15',
            warning: '!bg-[#0F172A]/95 !text-white !border-amber-400/30',
          },
        }}
      />
      
      {/* 🟢 WEBSITE-WIDE REALTIME ONLINE PRESENCE */}
      <GlobalPresence />
      <CallOverlayModal />

      {/* 📌 TOP MAIN HEADER (VISIBLE ON DESKTOP & ON MAIN TABS MOBILE) */}
      <div className={isMainHeaderVisibleOnMobile ? 'block' : 'hidden lg:block'}>
        <DashboardHeader 
          unreadCount={unreadTotal}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          onOpenNotifications={() => setIsNotificationOpen(true)}
          handleLogout={handleLogout}
        />
      </div>

      {/* 📌 STANDALONE MOBILE BACK BUTTON ONLY (FOR SUBPAGES WHERE BOTTOM NAV & MAIN HEADER ARE HIDDEN) */}
      {isStandaloneBackVisibleOnMobile && (
        <div className="lg:hidden sticky top-0 z-[100] bg-white/95 backdrop-blur-xl border-b-2 border-rose-100 px-4 py-3 flex items-center shadow-xs">
          <button 
            type="button" 
            onClick={() => {
              if (typeof window !== "undefined") {
                const last = sessionStorage.getItem('last_browse_page');
                if (last && last !== pathname) {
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
            className="p-2.5 -ml-2 rounded-full text-[#d91b5c] hover:bg-rose-50 active:scale-90 transition-transform duration-100 cursor-pointer flex items-center justify-center touch-manipulation select-none"
            aria-label="Back"
            title="Go Back"
          >
            <ArrowLeft size={22} className="stroke-[2.5]" />
          </button>
        </div>
      )}

      {/* MAIN CANVAS (Silky 170ms page-enter fade — zero jarring refresh feel) */}
      <main
        key={pathname}
        className={(pathname.startsWith('/dashboard/edit-profile') || pathname.startsWith('/dashboard/messages')) ? "flex-1 w-full p-0 m-0 overflow-hidden nq-page-enter" : "flex-1 w-full pb-20 lg:pb-0 nq-page-enter"}
      >
        {children}
      </main>

      {/* MOBILE BOTTOM DOCK */}
      {isMobileBottomNavVisible && (
        <DashboardBottomNav 
          unreadCount={unreadTotal}
          unreadChatCount={unreadChatCount}
        />
      )}

      {/* PURE-WHITE MINIMALIST NOTIFICATION SIDE DRAWER */}
      <AnimatePresence>
        {isNotificationOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeAll}
              className="fixed inset-0 bg-slate-900/35 backdrop-blur-[2px] z-[9990]"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: "spring", damping: 30, stiffness: 280 }}
              className="fixed top-0 right-0 bottom-0 w-[90%] max-w-[390px] bg-white rounded-l-3xl overflow-hidden z-[9999] shadow-[0_18px_50px_rgba(15,23,42,0.14)] flex flex-col border-l border-slate-200/80 text-slate-900"
            >
              {/* CLEAN PURE-WHITE HEADER */}
              <div className="px-5 py-4 bg-white border-b border-slate-100 sticky top-0 z-10">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {selectedCategory ? (
                      <button
                        type="button"
                        onClick={() => setSelectedCategory(null)}
                        className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 transition-colors cursor-pointer shrink-0"
                        aria-label="Back"
                      >
                        <ArrowLeft size={16} />
                      </button>
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-[#FFF1F5] text-[#E21E5B] flex items-center justify-center shrink-0">
                        <BellRing size={17} />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-[15px] tracking-tight text-slate-900 truncate">
                          {selectedCategory ? activeCategoryObj?.label : 'Notifications'}
                        </h3>
                        {!selectedCategory && unreadTotal > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-[#FFF1F5] text-[#E21E5B] border border-rose-200/80 text-[10px] font-extrabold leading-none">
                            {unreadTotal > 9 ? '9+' : unreadTotal}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 font-medium truncate mt-0.5">
                        {selectedCategory ? activeCategoryObj?.desc : 'Real-time profile updates & alerts'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {unreadTotal > 0 && !selectedCategory && (
                      <button
                        type="button"
                        onClick={markAllNotificationsAsRead}
                        className="px-2.5 py-1.5 rounded-full bg-slate-50 hover:bg-rose-50 border border-slate-200/80 hover:border-rose-200 text-[10.5px] font-bold text-slate-600 hover:text-[#E21E5B] flex items-center gap-1 transition-all cursor-pointer"
                        title="Mark all as read"
                      >
                        <CheckCheck size={12} />
                        <span>Read all</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={closeAll}
                      className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition-colors cursor-pointer"
                      aria-label="Close notifications"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
              </div>

              {!selectedCategory ? (
                <div className="flex-1 flex flex-col justify-between overflow-y-auto bg-[#FCFBFD]">
                  <div className="flex-1">
                    {!notifPrefs.appNotif && (
                      <div className="mx-4 mt-4 p-3.5 rounded-2xl bg-rose-50/60 border border-rose-200/70 text-center space-y-2">
                        <p className="text-xs font-bold text-slate-900">Activity Alerts are Paused</p>
                        <p className="text-[11px] text-slate-500 leading-relaxed">
                          You turned off Instant Chat &amp; Activity Push in Alert &amp; Reminder Controls.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            closeAll();
                            router.push('/dashboard/settings?tab=notifications');
                          }}
                          className="px-4 py-1.5 rounded-full bg-[#E21E5B] text-white text-[11px] font-bold cursor-pointer"
                        >
                          Turn On Alerts
                        </button>
                      </div>
                    )}

                    <div className="flex items-center justify-between px-4 pt-4 pb-2.5">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                        Activity Alerts
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          closeAll();
                          router.push('/dashboard/settings?tab=notifications');
                        }}
                        className="text-[11px] font-bold text-[#DC1E58] hover:underline cursor-pointer"
                      >
                        Manage Alerts
                      </button>
                    </div>

                    {/* STYLE 4: CRIMSON ACCENT CARDS */}
                    <div className="px-3.5 pb-4 space-y-2.5">
                      {categoriesList.map((cat) => {
                        const Icon = cat.icon;
                        const hasUnread = cat.count > 0;
                        return (
                          <button
                            key={cat.key}
                            type="button"
                            onClick={() => {
                              markKeyAsRead(cat.key);
                              setSelectedCategory(cat.key);
                              closeAll();
                              router.push(cat.path);
                            }}
                            className={`w-full text-left flex items-center justify-between gap-3 px-3.5 py-3 rounded-[14px] border border-l-[3.5px] transition-all cursor-pointer group shadow-[0_2px_8px_rgba(15,23,42,0.03)] ${
                              hasUnread
                                ? 'bg-[#FFF8FA] border-rose-200/80 border-l-[#DC1E58] hover:bg-[#FFF1F5]'
                                : 'bg-white border-slate-100 border-l-slate-200 hover:border-rose-100 hover:border-l-[#DC1E58]'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                                  hasUnread
                                    ? 'bg-[#FFF1F5] text-[#DC1E58]'
                                    : 'bg-slate-50 text-slate-600 group-hover:bg-[#FFF1F5] group-hover:text-[#DC1E58]'
                                }`}
                              >
                                <Icon size={18} className="stroke-[2]" />
                              </div>
                              <div className="min-w-0">
                                <span className="font-bold text-slate-900 text-[13px] block truncate group-hover:text-[#DC1E58] transition-colors">
                                  {cat.label}
                                </span>
                                <span className="text-[11px] font-medium text-slate-500 block truncate mt-0.5">
                                  {cat.desc}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {hasUnread && (
                                <span className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#DC1E58] text-white text-[10.5px] font-extrabold inline-flex items-center justify-center shadow-xs">
                                  {cat.count > 9 ? '9+' : cat.count}
                                </span>
                              )}
                              <ChevronRight size={15} className="text-slate-300 group-hover:text-[#DC1E58] group-hover:translate-x-0.5 transition-all" />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* CLEAN WHITE FOOTER CTA */}
                  <div className="p-4 bg-white border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        closeAll();
                        router.push('/dashboard/activity?cat=recent&tab=recent-feed');
                      }}
                      className="w-full py-3 rounded-full bg-[#E21E5B] hover:bg-[#c8184f] text-white text-xs font-bold tracking-wide flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.99] transition-all cursor-pointer"
                    >
                      <span>View All Recent Activity</span>
                      <ChevronRight size={15} />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto flex flex-col justify-between bg-white">
                  <div className="divide-y divide-slate-100">
                    {filteredNotifications.length === 0 ? (
                      <div className="text-center py-16 px-6 space-y-2.5">
                        <div className="w-11 h-11 rounded-full bg-slate-50 text-slate-400 flex items-center justify-center mx-auto border border-slate-200/70">
                          <BellRing size={20} />
                        </div>
                        <p className="text-xs font-semibold text-slate-500">No new alerts in this section</p>
                      </div>
                    ) : (
                      filteredNotifications.map((item, idx) => {
                        const senderId = item.senderUserId || item.userId || item.fromUserId || item.id;
                        const senderName = item.senderName || item.userName || item.name || item.fullName || 'Member';
                        const senderPhoto = item.senderPhoto || item.userPhoto || item.photo || item.profilePhoto || DEFAULT_FEMALE_AVATAR;
                        const message = item.notificationMessage || item.message || item.text || item.title || 'Interaction update';

                        return (
                          <div key={idx} className="px-5 py-3.5 bg-white hover:bg-slate-50/70 flex items-center justify-between gap-3 transition-colors">
                            <div className="flex items-center gap-3 cursor-pointer min-w-0" onClick={() => { 
                                const targetPath = getNotificationActivityRoute(item, selectedCategory);
                                markNotificationAsRead(getNotifId(item));
                                closeAll();
                                router.push(targetPath);
                              }}>
                              <img src={senderPhoto} alt={senderName} className="w-10 h-10 rounded-full object-cover object-top border border-slate-200 flex-shrink-0" onError={(e) => { (e.target as HTMLImageElement).src = DEFAULT_FEMALE_AVATAR; }} />
                              <div className="min-w-0">
                                <h4 className="text-[13px] font-bold text-slate-900 hover:text-[#E21E5B] truncate">{senderName}</h4>
                                <p className="text-[11.5px] font-normal text-slate-500 truncate">{message}</p>
                                <span className="text-[10px] font-medium text-slate-400">
                                  {formatIstActivityTime(item.createdAt || item.CreatedAt)}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 flex-shrink-0">
                              {selectedCategory === 'interests-requests' ? (
                                <>
                                  <button onClick={() => { markNotificationAsRead(getNotifId(item)); handleNotificationAction(senderId, 'INTEREST', 'ACCEPTED'); }} className="px-3 py-1.5 rounded-full bg-[#E21E5B] hover:bg-[#c8184f] text-white text-[10.5px] font-bold transition-colors cursor-pointer">Accept</button>
                                  <button onClick={() => { markNotificationAsRead(getNotifId(item)); handleNotificationAction(senderId, 'INTEREST', 'DECLINED'); }} className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10.5px] font-bold transition-colors cursor-pointer">Decline</button>
                                </>
                              ) : selectedCategory === 'photo-requests' ? (
                                <button onClick={() => { markNotificationAsRead(getNotifId(item)); handleNotificationAction(senderId, 'PHOTO_REQUEST', 'ACCEPTED'); }} className="px-3.5 py-1.5 rounded-full bg-[#E21E5B] hover:bg-[#c8184f] text-white text-[10.5px] font-bold transition-colors cursor-pointer">Allow</button>
                              ) : (
                                <button onClick={() => { 
                                  const targetPath = getNotificationActivityRoute(item, selectedCategory);
                                  markNotificationAsRead(getNotifId(item));
                                  closeAll();
                                  router.push(targetPath);
                                }} className="px-3 py-1.5 rounded-full bg-[#FFF1F5] hover:bg-[#FFE3EC] text-[#E21E5B] text-[10.5px] font-bold cursor-pointer transition-colors">
                                  View
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                  <div className="p-4 border-t border-slate-100 bg-white">
                    <button onClick={() => { const path = activeCategoryObj?.path || '/dashboard/activity'; closeAll(); router.push(path); }} className="w-full py-3 rounded-full bg-[#E21E5B] hover:bg-[#c8184f] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition-all">
                      <span>Open in Activity</span>
                      <ExternalLink size={14} />
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* MOBILE MENU DRAWER */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={closeAll} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9990]" />
            <motion.div initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: "spring", damping: 25, stiffness: 220 }} className="fixed top-0 left-0 bottom-0 w-[88%] max-w-sm bg-white z-[9999] shadow-2xl flex flex-col border-r-2 border-rose-100 text-slate-800">
              <div className="p-4 flex justify-between items-center border-b-2 border-rose-100 bg-slate-50">
                <img src="/nikah-qubool-logo.png" alt="Nikah Qubool Logo" className="h-10 sm:h-12 w-auto max-w-[190px] object-contain object-left" />
                <button onClick={closeAll} className="p-2 bg-white rounded-full text-slate-700 border-2 border-slate-200 hover:bg-slate-100 cursor-pointer"><X size={20}/></button>
              </div>
              <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
                <Link href="/dashboard" onClick={closeAll} className="flex items-center gap-3 p-4 bg-slate-50 text-slate-900 font-black rounded-2xl text-xs uppercase tracking-wider border-2 border-slate-200 hover:border-rose-300">
                  <LayoutDashboard size={18} className="text-[#d91b5c]" /> For You / Dashboard
                </Link>
                <Link href="/dashboard/activity" onClick={closeAll} className="flex items-center gap-3 p-4 bg-slate-50 text-slate-900 font-black rounded-2xl text-xs uppercase tracking-wider border-2 border-slate-200 hover:border-rose-300">
                  <HeartHandshake size={18} className="text-[#d91b5c]" /> Activity Center
                </Link>
                <Link href="/dashboard/find-match" onClick={closeAll} className="flex items-center gap-3 p-4 text-slate-900 font-black border-2 border-slate-200 rounded-2xl text-xs uppercase tracking-wider hover:bg-rose-50/50 hover:border-rose-300">
                  <Search size={18} className="text-[#d91b5c]" /> Find Matches
                </Link>
                <Link href="/dashboard/messages" onClick={closeAll} className="flex items-center gap-3 p-4 text-slate-900 font-black border-2 border-slate-200 rounded-2xl text-xs uppercase tracking-wider hover:bg-rose-50/50 hover:border-rose-300">
                  <MessageSquare size={18} className="text-[#d91b5c]" /> Messages
                </Link>
                <Link href="/dashboard/my-profile" onClick={closeAll} className="flex items-center gap-3 p-4 text-slate-900 font-black border-2 border-slate-200 rounded-2xl text-xs uppercase tracking-wider hover:bg-rose-50/50 hover:border-rose-300">
                  <User size={18} className="text-[#d91b5c]" /> My Profile
                </Link>
                <Link href="/dashboard/settings" onClick={closeAll} className="flex items-center gap-3 p-4 text-slate-900 font-black border-2 border-slate-200 rounded-2xl text-xs uppercase tracking-wider hover:bg-rose-50/50 hover:border-rose-300">
                  <Settings size={18} className="text-[#d91b5c]" /> Account Settings & Deactivate
                </Link>

                <Link href="/dashboard/membership" onClick={closeAll} className="flex items-center justify-center gap-2 p-4 bg-gradient-to-r from-[#d91b5c] via-[#e11d48] to-[#d91b5c] hover:brightness-110 text-white font-black rounded-2xl text-xs uppercase tracking-wider shadow-lg shadow-rose-900/20 border border-rose-300/30">
                  <Crown size={18} className="text-amber-300 fill-amber-300" /> Upgrade VIP Membership
                </Link>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* 🔒 20 DAILY INTEREST LIMIT POPUP FOR FREE MEMBERS (CROSS-PLATFORM DYNAMIC SYNC) */}
      <InterestLimitModal />

      {/* 🛡️ GLOBAL GLOSSY CONFIRMATION SHEET (Withdraw Interest, Logout, etc.) */}
      <ConfirmActionSheetHost />

    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <SignalRProvider>
      <DashboardLayoutContent>
        <Suspense fallback={null}>
          {children}
        </Suspense>
      </DashboardLayoutContent>
    </SignalRProvider>
  );
}
