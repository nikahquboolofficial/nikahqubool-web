"use client";

import { ProfileStatusIcons } from '@/components/common/ProfileBadges';

import { useState, useEffect, useLayoutEffect, useRef, useMemo } from 'react';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import { 
  Crown,
  Send, ArrowLeft, ChevronLeft, MoreVertical, CheckCheck, Heart, 
  ShieldAlert, UserX, Smile, ChevronDown, Loader2, 
  CheckCircle2, ShieldCheck, Sparkles, MessageCircle, X, CornerUpLeft,
  Phone, Video, PhoneOff
} from 'lucide-react';
import {
  fetchCallStatusApi,
  requestCallPermissionApi,
  respondCallPermissionApi,
  type CallStatusResponse,
  type CallType,
} from '@/lib/callApi';
import { triggerOutgoingCall } from '@/components/chat/CallOverlayModal';
import { useRouter } from 'next/navigation';
import { useSignalR, playMessageChime } from '@/context/SignalRContext';
import { 
  fetchChatHistoryApi, 
  sendChatMessageApi, 
  markChatReadApi, 
  fetchBlockStatusApi, 
  blockUserApiCall, 
  reportUserApiCall,
  handleInteractionApiCall,
  formatLastSeen,
  fetchMiniProfileApi,
  fetchProfileDetailsApi
} from '@/lib/api';
import { getOptimizedImageUrl, DEFAULT_FEMALE_AVATAR } from '@/lib/imageUtils';
import { getAuthToken } from '@/lib/auth';
import { toast } from 'sonner';
import { parseChatUtcDate, formatIstTime, getIstDateKey, formatIstChatDateLabel } from '@/lib/dateUtils';

// 🌟 MULTI-CATEGORY EXPANDED EMOJIS (Islamic Greetings, Love, Expressions, Gestures)
const EMOJI_CATEGORIES = {
  "Nikah & Pure": ["🌸", "🤲", "💍", "🌹", "🤍", "✨", "🕊️", "🌙", "🕌", "💐", "💖", "❤️"],
  "Smilies": ["😊", "😍", "🥰", "😇", "😌", "😃", "😂", "🤗", "😉", "🤩", "😎", "🥺"],
  "Gestures": ["👍", "🙏", "🤝", "👌", "👏", "🙌", "👋", "🎉", "🔥", "💯", "⭐", "💫"]
};

// ⚡ In-Memory Cache to guarantee 0ms instant display and zero message disappearance
const globalChatHistoryCache: Record<string, any[]> = {};

// 💬 Cross-platform Reply-to-Message Encoder/Decoder (100% compatible with Flutter App)
function encodeReplyPayload(reply: { sender: string; text: string } | null, body: string): string {
  if (!reply) return body;
  const safeSender = reply.sender.replace(/[|⟧\r\n]/g, ' ').trim().slice(0, 40) || 'Message';
  const safeQuote = reply.text.replace(/[|⟧\r\n]/g, ' ').trim().slice(0, 95);
  return `⟦reply|${safeSender}|${safeQuote}⟧\n${body}`;
}

function parseReplyPayload(raw: string): { replySender: string | null; replyQuote: string | null; body: string } {
  const match = raw.match(/^⟦reply\|([^|]*)\|([^⟧]*)⟧\n([\s\S]*)$/);
  if (!match) return { replySender: null, replyQuote: null, body: raw };
  return { replySender: match[1], replyQuote: match[2], body: match[3] };
}

// 💬 WhatsApp-style Left-to-Right Swipe-to-Reply Wrapper (zero default reply icon clutter!)
function SwipeToReplyRow({
  disabled,
  onReply,
  children,
}: {
  disabled: boolean;
  onReply: () => void;
  children: React.ReactNode;
}) {
  const x = useMotionValue(0);
  const iconOpacity = useTransform(x, [8, 40], [0, 1]);
  const iconScale = useTransform(x, [8, 44, 64], [0.5, 1.05, 1.15]);
  const triggeredRef = useRef(false);
  const [armed, setArmed] = useState(false);

  return (
    <div className="relative w-full">
      {/* Reply circle hidden by default; smoothly fades & pops in while swiping left -> right */}
      {!disabled && (
        <motion.div
          style={{ opacity: iconOpacity, scale: iconScale }}
          className={`pointer-events-none absolute left-1.5 top-1/2 -translate-y-1/2 z-0 w-8 h-8 rounded-full flex items-center justify-center shadow-sm transition-colors duration-100 ${
            armed
              ? 'bg-[#E21E5B] text-white shadow-[0_4px_12px_rgba(226,30,91,0.4)]'
              : 'bg-white border border-rose-200 text-[#E21E5B]'
          }`}
          aria-hidden="true"
        >
          <CornerUpLeft size={15} strokeWidth={2.4} />
        </motion.div>
      )}
      <motion.div
        style={{ x, touchAction: 'pan-y' }}
        drag={disabled ? false : 'x'}
        dragDirectionLock
        dragConstraints={{ left: 0, right: 64 }}
        dragElastic={{ left: 0, right: 0.25 }}
        dragSnapToOrigin
        dragTransition={{ bounceStiffness: 520, bounceDamping: 32 }}
        onDrag={(_, info) => {
          if (disabled) return;
          const reached = info.offset.x >= 44;
          if (reached !== armed) setArmed(reached);
          if (reached) triggeredRef.current = true;
        }}
        onDragEnd={(_, info) => {
          const shouldReply = !disabled && (triggeredRef.current || info.offset.x >= 44);
          triggeredRef.current = false;
          setArmed(false);
          if (shouldReply) {
            onReply();
          }
        }}
        className="relative z-10 w-full select-none"
      >
        {children}
      </motion.div>
    </div>
  );
}

export default function ChatWindow({ 
  receiverId, 
  userName, 
  photoUrl, 
  initialIsOnline, 
  initialLastSeen, 
  initialAccountState,
  onBack 
}: any) {
  const router = useRouter();
  const getToken = (): string | null => getAuthToken();
  const { connection, onlineUsers, typingUsers, sendTyping, fetchBulkOnlineStatuses, resolvePresence, isConnected: isSignalRConnected } = useSignalR();

  const [msg, setMsg] = useState("");
  const [replyingTo, setReplyingTo] = useState<{ sender: string; text: string } | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [showMenu, setShowMenu] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [selectedEmojiCategory, setSelectedEmojiCategory] = useState<keyof typeof EMOJI_CATEGORIES>("Nikah & Pure");
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const typingTimeoutRef = useRef<any>(null);
  const isSendingRef = useRef(false);
  const lastSentTextRef = useRef<string>("");
  const lastSentTimeRef = useRef<number>(0);

  const [blockStatus, setBlockStatus] = useState<{
    isBlockedByMe: boolean;
    isBlockedByOther: boolean;
    isTargetDeleted?: boolean;
    isTargetDeactivated?: boolean;
    isTargetAdminBlocked?: boolean;
    targetAccountState?: string;
  }>({ 
    isBlockedByMe: false, 
    isBlockedByOther: false 
  });

  const [proposalState, setProposalState] = useState<'NONE' | 'PENDING' | 'ACCEPTED' | 'DECLINED'>('NONE');
  const [proposalLoading, setProposalLoading] = useState(false);
  const [loading, setLoading] = useState(false);

  // 📜 Professional Keyset/Paged Loading States (WhatsApp / Instagram / Shaadi.com standard)
  const [page, setPage] = useState(1);
  const [hasMoreOlder, setHasMoreOlder] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [unreadWhileScrolled, setUnreadWhileScrolled] = useState(0);
  const pageRef = useRef(1);
  const hasMoreOlderRef = useRef(true);
  const loadingOlderRef = useRef(false);

  // 🛡️ Resolve User Identity Defensively
  const [resolvedName, setResolvedName] = useState<string>(userName || '');
  const [resolvedPhoto, setResolvedPhoto] = useState<string>(photoUrl || '');
  const [targetProfile, setTargetProfile] = useState<any>(null);

  useEffect(() => {
    if (userName) setResolvedName(userName);
    if (photoUrl) setResolvedPhoto(photoUrl);
  }, [userName, photoUrl]);

  useEffect(() => {
    if (!receiverId) return;
    if (resolvedName && resolvedName !== 'Member' && resolvedPhoto) return;

    // Check inbox cache first (0ms)
    try {
      const inboxRaw = sessionStorage.getItem('cached_chat_inbox');
      if (inboxRaw) {
        const list = JSON.parse(inboxRaw);
        if (Array.isArray(list)) {
          const found = list.find((c: any) => (c.userId ?? c.UserId) === Number(receiverId));
          if (found) {
            if (!resolvedName || resolvedName === 'Member') {
              setResolvedName(found.fullName || found.FullName || 'Member');
            }
            if (!resolvedPhoto) {
              setResolvedPhoto(found.photoUrl || found.PhotoUrl || '');
            }
            setTargetProfile(found);
            return;
          }
        }
      }
    } catch (e) {}

    // Fallback: call ultra-lightweight /api/User/mini-profile/{id} (falls back cleanly if API not yet deployed)
    const token = getToken();
    if (token) {
      fetchMiniProfileApi(Number(receiverId), token).then((miniRes) => {
        if (miniRes.success && miniRes.data) {
          const p = miniRes.data;
          if (p.fullName) setResolvedName(p.fullName);
          if (p.photoUrl) setResolvedPhoto(p.photoUrl);
          setTargetProfile(p);
        } else {
          fetchProfileDetailsApi(Number(receiverId), token).then((res) => {
            if (res.success && res.data) {
              const p = res.data.profile || res.data.Profile || res.data;
              const freshName = p.fullName || p.FullName;
              const freshPhoto = p.mainPhotoUrl || p.photoUrl || p.PhotoUrl;
              if (freshName) setResolvedName(freshName);
              if (freshPhoto) setResolvedPhoto(freshPhoto);
              setTargetProfile(p);
            }
          }).catch(() => {});
        }
      }).catch(() => {});
    }
  }, [receiverId, resolvedName, resolvedPhoto]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Dynamic Presence Status (Unified Authoritative SignalR Store + Instant WebSocket Lookup)
  useEffect(() => {
    const targetId = Number(receiverId);
    if (targetId > 0) {
      fetchBulkOnlineStatuses([targetId], true);
    }
  }, [receiverId, isSignalRConnected, fetchBulkOnlineStatuses]);

  const { isOnline, lastSeen: lastSeenTime } = resolvePresence(
    receiverId,
    Boolean(initialIsOnline),
    initialLastSeen ?? null
  );
  const isUserTyping = Boolean(typingUsers && typeof typingUsers === 'object' && typingUsers[Number(receiverId)]);

  const stateStr = String(initialAccountState || blockStatus.targetAccountState || '').toLowerCase();

  const isDeletedUser = Boolean(
    resolvedName === "Deleted User" || 
    (resolvedName && String(resolvedName).toLowerCase().includes("deleted")) ||
    stateStr.includes("del") ||
    blockStatus.isTargetDeleted
  );

  const isDeactiveUser = !isDeletedUser && Boolean(
    resolvedName === "Deactivated User" ||
    (resolvedName && String(resolvedName).toLowerCase().includes("deactivated")) ||
    stateStr.includes("deact") ||
    stateStr.includes("pause") ||
    blockStatus.isTargetDeactivated
  );

  const isAdminBlockedUser = !isDeletedUser && !isDeactiveUser && Boolean(
    resolvedName === "User Unavailable" ||
    stateStr.includes("admin") ||
    blockStatus.isTargetAdminBlocked
  );

  const handleViewProfile = (e: React.MouseEvent) => {
    e.preventDefault();
    if (isDeletedUser || isDeactiveUser || isAdminBlockedUser) return;
    if (inputRef.current) inputRef.current.blur();
    if (typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    if (typeof window !== "undefined") {
      sessionStorage.setItem('last_browse_page', '/dashboard/messages');
      sessionStorage.setItem("viewing_profile_target", JSON.stringify({ 
        userId: Number(receiverId),
        targetUserId: Number(receiverId)
      }));
    }
    router.push('/dashboard/profile?userId=' + receiverId);
  };

  const parseUtcDate = parseChatUtcDate;

  // 📥 FETCH CHAT HISTORY DEFENSIVELY (0ms CACHE HYDRATION + AUTO-RETRY + SMART MERGE)
  useEffect(() => {
    if (!receiverId) return;
    const token = getToken();
    if (!token) return;

    // ⚡ 1. 0ms Instant Hydration from Session Cache & Memory Cache
    if (typeof window !== "undefined") {
      try {
        const cached = sessionStorage.getItem(`cached_chat_history_${receiverId}`);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const list = parsed.filter(m => m && typeof m === 'object').map((m: any, idx: number) => ({
              ...m,
              text: typeof m.text === 'string' ? m.text : (typeof m.messageText === 'string' ? m.messageText : (typeof m.message === 'string' ? m.message : String(m.text || ''))),
              uniqueKey: m.uniqueKey || (m.messageId ? `m-${m.messageId}` : `msg-cache-${idx}`),
              timestamp: parseUtcDate(m.timestamp)
            }));
            globalChatHistoryCache[String(receiverId)] = list;
            setMessages(list);
          }
        }
      } catch (e) {}
    }

    let isMounted = true;

    // Reset pagination state for newly opened conversation
    pageRef.current = 1;
    setPage(1);
    hasMoreOlderRef.current = true;
    setHasMoreOlder(true);
    loadingOlderRef.current = false;
    setLoadingOlder(false);

    const fetchHistoryWithRetry = async (attempt = 1): Promise<any[]> => {
      try {
        const res = await fetchChatHistoryApi(receiverId, 1, 40, token);
        const rawData = Array.isArray(res?.data) ? res.data : (Array.isArray(res?.data?.data) ? res.data.data : []);
        if (rawData.length > 0 || attempt >= 2) {
          return rawData;
        }
      } catch (e) {}

      if (attempt < 2) {
        await new Promise(r => setTimeout(r, 600));
        return fetchHistoryWithRetry(attempt + 1);
      }
      return [];
    };

    const loadData = async () => {
      setLoading(true);
      const rawData = await fetchHistoryWithRetry();

      if (isMounted) {
        if (rawData.length < 40) {
          hasMoreOlderRef.current = false;
          setHasMoreOlder(false);
        } else {
          hasMoreOlderRef.current = true;
          setHasMoreOlder(true);
        }

        if (rawData.length > 0) {
          const formatted = rawData.map((m: any, idx: number) => {
            const rawText = m.messageText ?? m.MessageText ?? m.text ?? m.Text ?? m.message ?? m.Message ?? "";
            return {
              uniqueKey: `hist-${m.messageId ?? m.MessageId ?? idx}`,
              messageId: m.messageId ?? m.MessageId,
              senderId: m.senderId ?? m.SenderId, 
              text: typeof rawText === 'string' ? rawText : (rawText != null ? String(rawText) : ""), 
              timestamp: parseUtcDate(m.sentAt ?? m.SentAt ?? Date.now()),
              isRead: (m.isRead === 1 || m.isRead === true || m.IsRead === 1 || m.IsRead === true) ? 1 : 0
            };
          });

          setMessages(prev => {
            // Merge formatted server messages with any cached or in-flight messages
            const combined = [...prev, ...formatted];

            // Deduplicate by messageId or uniqueKey
            const seen = new Set();
            const cleanMerged: any[] = [];
            for (const m of combined) {
              const key = m.messageId ? `id-${m.messageId}` : m.uniqueKey;
              if (!seen.has(key)) {
                seen.add(key);
                cleanMerged.push(m);
              }
            }

            cleanMerged.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

            globalChatHistoryCache[String(receiverId)] = cleanMerged.slice(-150);
            if (typeof window !== "undefined") {
              try {
                sessionStorage.setItem(`cached_chat_history_${receiverId}`, JSON.stringify(cleanMerged.slice(-150)));
              } catch (e) {}
            }

            return cleanMerged;
          });

          scrollToBottom("auto");
        }
      }

      try {
        const blockRes = await fetchBlockStatusApi(receiverId, token);
        if (isMounted && blockRes?.success && blockRes.data) {
          const bData = blockRes.data ?? {};
          setBlockStatus({
            isBlockedByMe: Boolean(bData.isBlockedByMe ?? bData.IsBlockedByMe),
            isBlockedByOther: Boolean(bData.isBlockedByOther ?? bData.IsBlockedByOther),
            isTargetDeleted: Boolean(bData.isTargetDeleted ?? bData.IsTargetDeleted),
            isTargetDeactivated: Boolean(bData.isTargetDeactivated ?? bData.IsTargetDeactivated),
            isTargetAdminBlocked: Boolean(bData.isTargetAdminBlocked ?? bData.IsTargetAdminBlocked),
            targetAccountState: bData.targetAccountState ?? bData.TargetAccountState ?? 'Active'
          });
        }
      } catch {}

      if (isMounted) setLoading(false);
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, [receiverId]);

  // 🔄 REVERSE INFINITE SCROLL: Load older historical messages seamlessly when scrolling to top
  const loadOlderMessages = async () => {
    if (loadingOlderRef.current || !hasMoreOlderRef.current || !receiverId) return;
    const token = getToken();
    if (!token) return;

    loadingOlderRef.current = true;
    setLoadingOlder(true);

    const prevScrollHeight = scrollRef.current?.scrollHeight || 0;
    const prevScrollTop = scrollRef.current?.scrollTop || 0;
    const nextPage = pageRef.current + 1;

    try {
      const res = await fetchChatHistoryApi(Number(receiverId), nextPage, 40, token);
      const rawData = Array.isArray(res?.data) ? res.data : (Array.isArray(res?.data?.data) ? res.data.data : []);

      if (rawData.length < 40) {
        hasMoreOlderRef.current = false;
        setHasMoreOlder(false);
      }

      if (rawData.length > 0) {
        const formattedOlder = rawData.map((m: any, idx: number) => {
          const rawText = m.messageText ?? m.MessageText ?? m.text ?? m.Text ?? m.message ?? m.Message ?? "";
          return {
            uniqueKey: `hist-${m.messageId ?? m.MessageId ?? `p${nextPage}-${idx}`}`,
            messageId: m.messageId ?? m.MessageId,
            senderId: m.senderId ?? m.SenderId,
            text: typeof rawText === 'string' ? rawText : (rawText != null ? String(rawText) : ""),
            timestamp: parseUtcDate(m.sentAt ?? m.SentAt ?? Date.now()),
            isRead: (m.isRead === 1 || m.isRead === true || m.IsRead === 1 || m.IsRead === true) ? 1 : 0
          };
        });

        setMessages(prev => {
          const combined = [...formattedOlder, ...prev];
          const seen = new Set();
          const cleanMerged: any[] = [];
          for (const m of combined) {
            const key = m.messageId ? `id-${m.messageId}` : m.uniqueKey;
            if (!seen.has(key)) {
              seen.add(key);
              cleanMerged.push(m);
            }
          }
          cleanMerged.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

          globalChatHistoryCache[String(receiverId)] = cleanMerged.slice(-150);
          if (typeof window !== "undefined") {
            try {
              sessionStorage.setItem(`cached_chat_history_${receiverId}`, JSON.stringify(cleanMerged.slice(-150)));
            } catch (e) {}
          }

          return cleanMerged;
        });

        pageRef.current = nextPage;
        setPage(nextPage);

        // ⚓ Maintain exact scroll anchor so view doesn't jump
        requestAnimationFrame(() => {
          if (scrollRef.current) {
            const newScrollHeight = scrollRef.current.scrollHeight;
            scrollRef.current.scrollTop = newScrollHeight - prevScrollHeight + prevScrollTop;
          }
        });
      }
    } catch (e) {
      // network hiccup guard
    } finally {
      loadingOlderRef.current = false;
      setLoadingOlder(false);
    }
  };

  // 🔔 REAL-TIME LIVE MESSAGE RECEPTION (DIRECT SIGNALR + GLOBAL EVENT BUS)
  useEffect(() => {
    if (!receiverId) return;

    const appendIncoming = (senderId: any, rId: any, messageText: string, msgId?: any, sentAt?: string) => {
      const incomingSenderId = Number(senderId);
      const targetId = Number(receiverId);
      if (incomingSenderId === targetId) {
        const newMsgId = msgId ?? Date.now();
        setMessages(prev => {
          if (prev.some(m => m.messageId === newMsgId)) return prev;
          const updated = [...prev, { 
            uniqueKey: `sig-${newMsgId}-${Math.random().toString(36).substring(2, 7)}`,
            messageId: newMsgId,
            senderId: incomingSenderId, 
            text: typeof messageText === 'string' ? messageText : (messageText != null ? String(messageText) : ''), 
            timestamp: sentAt ? parseUtcDate(sentAt) : new Date(), 
            isRead: 1 
          }];
          globalChatHistoryCache[String(receiverId)] = updated.slice(-100);
          if (typeof window !== "undefined") {
            try {
              sessionStorage.setItem(`cached_chat_history_${receiverId}`, JSON.stringify(updated.slice(-100)));
            } catch (e) {}
          }
          return updated;
        });

        playMessageChime();
        markChatReadApi(incomingSenderId, getToken()).catch(() => {});

        // If user is already near bottom, auto-scroll to latest; otherwise alert with unread badge on floating down arrow
        if (scrollRef.current) {
          const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
          if (scrollHeight - scrollTop - clientHeight < 250) {
            scrollToBottom("smooth");
          } else {
            setUnreadWhileScrolled(c => c + 1);
          }
        } else {
          scrollToBottom("smooth");
        }
      }
    };

    const handleGlobalMsg = (e: any) => {
      const { senderId, receiverId: rId, messageText, msgId, sentAt } = e.detail || {};
      if (senderId && messageText) {
        appendIncoming(senderId, rId, messageText, msgId, sentAt);
      }
    };

    window.addEventListener("global_message_received", handleGlobalMsg);

    const handleMessagesRead = (data: any) => {
      if (data && Number(data.readerId ?? data.ReaderId) === Number(receiverId)) {
        setMessages(prev => prev.map(m => ({ ...m, isRead: 1 })));
      }
    };

    if (connection) {
      connection.on("MessagesRead", handleMessagesRead);
    }

    return () => {
      if (connection) {
        connection.off("MessagesRead", handleMessagesRead);
      }
      window.removeEventListener("global_message_received", handleGlobalMsg);
    };
  }, [connection, receiverId]);

  const scrollToBottom = (behavior: ScrollBehavior = "smooth") => {
    setUnreadWhileScrolled(0);
    try {
      if (scrollRef.current) {
        if (behavior === "smooth" && typeof scrollRef.current.scrollTo === 'function') {
          scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
        } else {
          // Instant 0ms jump — no visible scroll animation from top to bottom!
          scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
      }
    } catch {
      try {
        if (scrollRef.current) {
          scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
      } catch {}
    }
  };

  const didInitialScrollRef = useRef<boolean>(false);
  const lastMsgIdRef = useRef<string | number | null>(null);
  const chatOpenedAtRef = useRef<number>(Date.now());

  useLayoutEffect(() => {
    didInitialScrollRef.current = false;
    lastMsgIdRef.current = null;
    chatOpenedAtRef.current = Date.now();
    setReplyingTo(null);
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [receiverId]);

  // 🚀 WhatsApp-Style Instant Bottom Jump BEFORE Paint on Chat Open + Smooth Auto-Scroll on New Message
  useLayoutEffect(() => {
    if (!scrollRef.current || messages.length === 0) return;
    try {
      const latestMsg = messages[messages.length - 1];
      const latestId = latestMsg?.id ?? latestMsg?.messageId ?? messages.length;

      // 1. First render after opening a chat: jump synchronously BEFORE paint so user opens directly at the last message!
      if (!didInitialScrollRef.current) {
        didInitialScrollRef.current = true;
        lastMsgIdRef.current = latestId;
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        requestAnimationFrame(() => {
          if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        });
        return;
      }

      // 2. If fresh history arrived right after opening (within 1.5s), snap instantly instead of animating!
      if (Date.now() - chatOpenedAtRef.current < 1500) {
        lastMsgIdRef.current = latestId;
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        return;
      }

      // 3. When a NEW message is added at the end (sent by me or received from partner):
      if (latestId !== lastMsgIdRef.current) {
        lastMsgIdRef.current = latestId;
        const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
        const isMine = Boolean(latestMsg?.isMe) || Number(latestMsg?.senderId) !== Number(receiverId);
        if (isMine || scrollHeight - scrollTop - clientHeight < 420) {
          requestAnimationFrame(() => scrollToBottom("smooth"));
        }
        return;
      }

      // 4. Typing indicator appeared while near bottom
      if (isUserTyping) {
        const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
        if (scrollHeight - scrollTop - clientHeight < 350) {
          requestAnimationFrame(() => scrollToBottom("smooth"));
        }
      }
    } catch {}
  }, [messages, isUserTyping, receiverId]);

  // 📱 Mobile Viewport auto-scroll when soft keyboard opens
  useEffect(() => {
    if (typeof window === "undefined" || !window.visualViewport) return;
    try {
      const handleViewportResize = () => {
        try {
          scrollToBottom("smooth");
        } catch {}
      };
      const vv = window.visualViewport;
      if (vv && typeof vv.addEventListener === 'function') {
        vv.addEventListener("resize", handleViewportResize);
        return () => {
          try {
            vv.removeEventListener("resize", handleViewportResize);
          } catch {}
        };
      }
    } catch {}
  }, []);

  const handleScroll = () => {
    if (!scrollRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
    const isScrolledUp = scrollHeight - scrollTop - clientHeight > 250;
    setShowScrollBottom(isScrolledUp);
    if (!isScrolledUp) {
      setUnreadWhileScrolled(0);
    }

    // 🔄 Auto-trigger reverse infinite scroll when scrolled near top (< 80px)
    if (scrollTop < 80 && hasMoreOlderRef.current && !loadingOlderRef.current) {
      loadOlderMessages();
    }
  };

  // 🚀 NON-BLOCKING RAPID DISPATCH (WHATSAPP-STYLE RAPID ENTER SAFE + RAPID QUEUE)
  const handleSendText = async (textToSend: string) => {
    const plainTrimmed = textToSend.trim();
    if (!plainTrimmed || isBlocked) return;
    const trimmed = encodeReplyPayload(replyingTo, plainTrimmed);
    
    // 🛡️ Prevent duplicate execution from simultaneous touch & click on same button (80ms guard)
    const nowTimestamp = Date.now();
    if (lastSentTextRef.current === trimmed && (nowTimestamp - lastSentTimeRef.current) < 80) {
      return;
    }
    lastSentTextRef.current = trimmed;
    lastSentTimeRef.current = nowTimestamp;

    const token = getToken();
    if (!token) {
      return;
    }

    const hadExistingConversation = messages.some(m => !String(m.messageId).startsWith('temp-') && !m.isError);

    // Immediately clear input & reply strip for instant butter-smooth typing
    setMsg(""); 
    setReplyingTo(null);
    setShowEmojiPicker(false);

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    sendTyping(Number(receiverId), false);

    const tempId = `temp-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const nowD = new Date();
    const nowIso = `${nowD.getFullYear()}-${String(nowD.getMonth() + 1).padStart(2, '0')}-${String(nowD.getDate()).padStart(2, '0')}T${String(nowD.getHours()).padStart(2, '0')}:${String(nowD.getMinutes()).padStart(2, '0')}:${String(nowD.getSeconds()).padStart(2, '0')}`;
    const optimisticMsg = {
      uniqueKey: tempId,
      messageId: tempId,
      senderId: "me", 
      text: trimmed, 
      timestamp: new Date(), 
      isRead: 0,
      isPending: true
    };

    setMessages(prev => {
      const updated = [...prev, optimisticMsg];
      globalChatHistoryCache[String(receiverId)] = updated.slice(-100);
      if (typeof window !== "undefined") {
        try {
          sessionStorage.setItem(`cached_chat_history_${receiverId}`, JSON.stringify(updated.slice(-100)));
        } catch (e) {}
      }
      return updated;
    });
    scrollToBottom("smooth");

    // ⚡ 0ms INSTANT INBOX SYNC: Immediately add/update this user at top of inbox list
    if (typeof window !== "undefined") {
      try {
        const inboxRaw = sessionStorage.getItem("cached_chat_inbox");
        let inboxList: any[] = inboxRaw ? JSON.parse(inboxRaw) : [];
        if (!Array.isArray(inboxList)) inboxList = [];

        const idx = inboxList.findIndex(c => Number(c.userId ?? c.UserId) === Number(receiverId));
        if (idx !== -1) {
          const item = { ...inboxList[idx], lastMessage: trimmed, lastMessageTime: nowIso };
          inboxList.splice(idx, 1);
          inboxList.unshift(item);
        } else {
          inboxList.unshift({
            userId: Number(receiverId),
            fullName: resolvedName || 'Member',
            photoUrl: resolvedPhoto || '',
            lastMessage: trimmed,
            lastMessageTime: nowIso,
            unreadCount: 0,
            accountState: 'Active',
            isOnline: isOnline
          });
        }
        sessionStorage.setItem("cached_chat_inbox", JSON.stringify(inboxList));
      } catch (e) {}

      window.dispatchEvent(new CustomEvent('chat_conversation_updated', {
        detail: {
          userId: Number(receiverId),
          fullName: resolvedName || 'Member',
          photoUrl: resolvedPhoto || '',
          lastMessage: trimmed,
          lastMessageTime: nowIso
        }
      }));
    }

    // Asynchronously dispatch without blocking future typing
    sendChatMessageApi(Number(receiverId), trimmed, "Text", token).then(res => {
      if (res.success && res.data) {
        const realId = res.data?.messageId ?? res.data?.MessageId;
        if (realId) {
          setMessages(prev => {
            const updated = prev.map(m => m.uniqueKey === tempId ? { ...m, messageId: realId, uniqueKey: `real-${realId}`, isPending: false } : m);
            globalChatHistoryCache[String(receiverId)] = updated.slice(-100);
            if (typeof window !== "undefined") {
              try {
                sessionStorage.setItem(`cached_chat_history_${receiverId}`, JSON.stringify(updated.slice(-100)));
              } catch (e) {}
            }
            return updated;
          });
        }
      } else {
        const errMsg = String(res?.message || "Failed to send message.");
        const isVipBlocked = Boolean((res as any)?.requiresSubscription || (res as any)?.statusCode === 403 || errMsg.toLowerCase().includes('upgrade') || errMsg.toLowerCase().includes('vip'));

        // Remove phantom bubble completely on VIP/403 block; mark error on network/other failures
        setMessages(prev => {
          const updated = isVipBlocked
            ? prev.filter(m => m.uniqueKey !== tempId)
            : prev.map(m => m.uniqueKey === tempId ? { ...m, isPending: false, isError: true } : m);
          globalChatHistoryCache[String(receiverId)] = updated.slice(-100);
          if (typeof window !== "undefined") {
            try {
              sessionStorage.setItem(`cached_chat_history_${receiverId}`, JSON.stringify(updated.slice(-100)));
            } catch (e) {}
          }
          return updated;
        });
        if (typeof window !== "undefined") {
          try {
            const inboxRaw = sessionStorage.getItem("cached_chat_inbox");
            if (inboxRaw) {
              let inboxList: any[] = JSON.parse(inboxRaw);
              if (Array.isArray(inboxList) && !hadExistingConversation) {
                inboxList = inboxList.filter(c => Number(c.userId ?? c.UserId) !== Number(receiverId));
                sessionStorage.setItem("cached_chat_inbox", JSON.stringify(inboxList));
                window.dispatchEvent(new Event("refresh_inbox_list"));
              }
            }
          } catch (e) {}
        }
        if (isVipBlocked) {
          setCallDialog({
            mode: 'UPGRADE',
            callType: 'VIDEO',
            title: 'VIP Membership Required',
            message: 'Upgrade to VIP to start a new conversation. You can reply free if this member messages you first.',
          });
        } else {
          toast.error(errMsg, { id: 'nq-toast' });
        }
      }
    }).catch(() => {
      setMessages(prev => prev.map(m => m.uniqueKey === tempId ? { ...m, isPending: false, isError: true } : m));
    });
  };

  const handleSend = () => handleSendText(msg);

  // Dismiss mobile keyboard on unmount to prevent touch coordinate lock
  useEffect(() => {
    return () => {
      if (typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    };
  }, []);

  const handleBackSafe = () => {
    if (inputRef.current) inputRef.current.blur();
    if (typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    if (onBack) onBack();
  };

  const handleToggleBlock = async () => {
    const token = getToken();
    if (!token) return;
    const res = await blockUserApiCall(Number(receiverId), token);
    if (res.success) {
      setBlockStatus(prev => ({ ...prev, isBlockedByMe: !prev.isBlockedByMe }));
      setShowMenu(false);
    } else {
      toast.error(res.message ?? "Failed to update block status.", { id: 'nq-toast' });
    }
  };

  const handleReportInChat = async () => {
    const token = getToken();
    const targetId = Number(receiverId);
    setShowMenu(false);
    if (!token || !targetId) return;
    const res = await reportUserApiCall(targetId, token, "Reported from Chat");
    if (!res.success) {
      toast.error(res.message || "Failed to report profile.", { id: 'nq-toast' });
    }
  };

  const formatMsgTime = (val: any) => {
    return formatIstTime(val);
  };

  const groupedMessages = useMemo(() => {
    const groups: { [dateStr: string]: any[] } = {};
    if (!Array.isArray(messages)) return groups;

    messages.forEach((m, idx) => {
      if (!m || typeof m !== 'object') return;
      try {
        const dateObj = m.timestamp ? parseUtcDate(m.timestamp) : new Date();
        const dateKey = !isNaN(dateObj.getTime()) ? getIstDateKey(dateObj) : getIstDateKey(new Date());
        if (!groups[dateKey]) groups[dateKey] = [];
        const safeText = typeof m.text === 'string' 
          ? m.text 
          : (typeof m.messageText === 'string' 
            ? m.messageText 
            : (typeof m.message === 'string' 
              ? m.message 
              : (m.text != null ? String(m.text) : '')));
        groups[dateKey].push({
          ...m,
          text: safeText,
          uniqueKey: m.uniqueKey || (m.messageId ? `m-${m.messageId}` : `msg-${idx}-${dateKey}`)
        });
      } catch {
        const fallbackKey = getIstDateKey(new Date());
        if (!groups[fallbackKey]) groups[fallbackKey] = [];
        groups[fallbackKey].push({
          ...m,
          text: typeof m.text === 'string' ? m.text : '',
          uniqueKey: m.uniqueKey || `fallback-${idx}`
        });
      }
    });
    return groups;
  }, [messages]);

  const formatDateLabel = (dateStr: string) => {
    return formatIstChatDateLabel(dateStr);
  };

  const handleProposalAction = async (status: string) => {
    const token = getToken();
    if (!token) return;
    const finalStatus = (status === 'ACCEPT' || status === 'ACCEPTED') ? 'ACCEPTED' : 'DECLINED';
    setProposalLoading(true);
    const res = await handleInteractionApiCall(receiverId, 'INTEREST', finalStatus, token);
    setProposalLoading(false);
    if (res.success) {
      setProposalState(finalStatus);
      // silent accept/decline without toast
    } else {
      toast.error(res.message || "Failed to update proposal status.", { id: 'nq-toast' });
    }
  };

  const [callStatus, setCallStatus] = useState<CallStatusResponse | null>(null);
  const [callBusy, setCallBusy] = useState(false);
  const [callDialog, setCallDialog] = useState<{
    mode: 'PRIVACY' | 'UPGRADE' | 'PENDING' | 'REQUEST';
    callType: CallType;
    title: string;
    message: string;
  } | null>(null);

  const loadCallStatus = async () => {
    const token = getAuthToken();
    if (!token || !receiverId) return;
    const res = await fetchCallStatusApi(receiverId, token);
    if (res?.success) setCallStatus(res);
  };

  useEffect(() => {
    setCallStatus(null);
    loadCallStatus();
  }, [receiverId]);

  useEffect(() => {
    if (!connection) return;
    const onPermUpdate = (payload: any) => {
      const r1 = Number(payload?.requesterId || 0);
      const r2 = Number(payload?.receiverId || 0);
      if (r1 === receiverId || r2 === receiverId) {
        loadCallStatus();
      }
    };
    connection.on('CallPermissionUpdated', onPermUpdate);
    return () => {
      connection.off('CallPermissionUpdated', onPermUpdate);
    };
  }, [connection, receiverId]);

  useEffect(() => {
    const onCallEndedRefresh = (e: Event) => {
      const detail = (e as CustomEvent<{ peerUserId?: number }>).detail;
      if (!detail?.peerUserId || Number(detail.peerUserId) === Number(receiverId)) {
        loadCallStatus();
        const token = getAuthToken();
        if (token) {
          fetchChatHistoryApi(Number(receiverId), 1, 50, token)
            .then((res) => {
              if (res?.success && Array.isArray(res.data)) {
                setMessages(res.data.map((m: any) => ({ ...m, uniqueKey: `real-${m.messageId ?? m.MessageId}` })));
              }
            })
            .catch(() => {});
        }
      }
    };
    window.addEventListener('nq:call-ended-refresh', onCallEndedRefresh);
    return () => window.removeEventListener('nq:call-ended-refresh', onCallEndedRefresh);
  }, [receiverId]);

  const handleCallButtonTap = async (type: CallType) => {
    if (isBlocked || callBusy) return;
    const token = getAuthToken();
    if (!token) return;

    let st = callStatus;
    if (!st) {
      st = await fetchCallStatusApi(receiverId, token);
      if (st?.success) setCallStatus(st);
    }

    // 1. Respect target's global Video Call privacy (STRICT: if OFF, cannot even request!)
    const priv = st?.targetCallPrivacy || 'VIDEO_ONLY';
    if (priv === 'DISABLED' || priv === 'AUDIO_ONLY') {
      setCallDialog({
        mode: 'PRIVACY',
        callType: 'VIDEO',
        title: 'Video Calls Disabled by Member',
        message: `${displayName} has disabled Video Calls in their privacy settings.`,
      });
      return;
    }

    // 2. Check caller's VIP plan Video Call quota & expiry
    if (st && !st.callerPlan.hasPaidPlan) {
      setCallDialog({
        mode: 'UPGRADE',
        callType: 'VIDEO',
        title: 'Unlock Private HD Video Calling',
        message: 'Activate your Free 1-Month Launch Plan (30m Video) or a VIP Membership to place private video calls.',
      });
      return;
    }
    if (st && (!st.callerPlan.allowVideoCall || st.callerPlan.remainingVideoMinutes <= 0)) {
      setCallDialog({
        mode: 'UPGRADE',
        callType: 'VIDEO',
        title: !st.callerPlan.allowVideoCall ? 'Video Calling Not Included in Plan' : 'No Video Call Minutes Left',
        message: !st.callerPlan.allowVideoCall
          ? 'Your current plan does not include Video Calling. Upgrade to a VIP plan with Video Call minutes.'
          : 'You have 0 Video Call minutes remaining in your current plan. Upgrade to Silver, Gold, or Assisted VIP for HD Video Calling.',
      });
      return;
    }

    // 3. Check per-match call permission (ALWAYS ask via VIP Popup first if not yet ALLOWED!)
    if (!st || st.permissionStatus !== 'ALLOWED') {
      if (st?.permissionStatus === 'PENDING' && st.isRequester) {
        setCallDialog({
          mode: 'PENDING',
          callType: 'VIDEO',
          title: 'Video Call Request Pending',
          message: `Your video call permission request has already been sent to ${displayName}. You can call as soon as they approve.`,
        });
        return;
      }
      setCallDialog({
        mode: 'REQUEST',
        callType: 'VIDEO',
        title: 'Request Video Call Permission',
        message: `For Halal privacy, ${displayName} needs to approve your request once before you can place Video Calls.`,
      });
      return;
    }

    // 4. Allowed! Launch VIP Agora HD Video Call
    triggerOutgoingCall({
      targetUserId: receiverId,
      targetName: displayName,
      targetPhoto: resolvedPhoto || '',
      callType: 'VIDEO',
    });
  };

  const handleConfirmSendCallRequest = async () => {
    if (!callDialog || callBusy) return;
    const token = getAuthToken();
    if (!token) return;
    setCallBusy(true);
    const reqRes = await requestCallPermissionApi(receiverId, callDialog.callType, token);
    setCallBusy(false);
    setCallDialog(null);
    if (reqRes?.success) {
      toast.success(reqRes.message || 'Call permission request sent!', { id: 'nq-toast' });
      loadCallStatus();
    } else {
      toast.error(reqRes?.message || 'Unable to send call request.', { id: 'nq-toast' });
    }
  };

  const handleRespondCallPerm = async (action: 'ALLOW' | 'DECLINE' | 'REVOKE') => {
    const token = getAuthToken();
    if (!token) return;
    setCallBusy(true);
    const res = await respondCallPermissionApi(receiverId, action, token);
    setCallBusy(false);
    if (res?.success) {
      toast.success(res.message || 'Updated call permission.', { id: 'nq-toast' });
      loadCallStatus();
    } else {
      toast.error(res?.message || 'Failed to update call permission.', { id: 'nq-toast' });
    }
  };

  const isBlocked = blockStatus.isBlockedByMe || blockStatus.isBlockedByOther || isDeletedUser || isDeactiveUser || isAdminBlockedUser;

  const displayAvatar = (isDeletedUser || isDeactiveUser || isAdminBlockedUser) 
    ? DEFAULT_FEMALE_AVATAR 
    : (resolvedPhoto ? getOptimizedImageUrl(resolvedPhoto) : `https://ui-avatars.com/api/?name=${encodeURIComponent(String(resolvedName || 'User'))}&background=FFF0F3&color=870c3f&bold=true`);

  const displayName = isDeletedUser 
    ? "Deleted User" 
    : (isDeactiveUser 
      ? "Deactivated User" 
      : (isAdminBlockedUser 
        ? "User Unavailable" 
        : (typeof resolvedName === 'string' && resolvedName ? resolvedName : 'Member')));

  const displayStatus = isDeletedUser 
    ? "Account Deleted" 
    : (isDeactiveUser 
      ? "Account Deactivated" 
      : (isAdminBlockedUser 
        ? "Unavailable" 
        : (isUserTyping ? "typing..." : (isOnline ? "Online" : formatLastSeen(lastSeenTime)))));

  const getBlockNoticeMessage = () => {
    if (isDeletedUser) return "This account has been deleted. You can't reply to this conversation.";
    if (isDeactiveUser) return "This account has been deactivated. You can't reply to this conversation.";
    if (isAdminBlockedUser) return "This user is unavailable. You can't reply to this conversation.";
    if (blockStatus.isBlockedByMe) return "You have blocked this account.";
    return "You can't reply to this conversation.";
  };

  return (
    <div className="flex flex-col h-full w-full bg-[#F8FAFC] relative overflow-hidden overscroll-none select-none md:select-auto selection:bg-[#E21E5B] selection:text-white">
      
      {/* 🏷️ PURE WHITE GLOSSY VIP HEADER */}
      <div className="shrink-0 bg-white/95 backdrop-blur-md px-3 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-3 text-slate-900 shadow-[0_1px_3px_rgba(0,0,0,0.03)] z-30 border-b border-slate-100">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button 
            type="button" 
            onClick={handleBackSafe} 
            className="w-9 h-9 rounded-full bg-white border border-slate-200/80 flex items-center justify-center text-slate-700 hover:bg-slate-50 active:scale-95 transition-all shadow-xs cursor-pointer md:hidden shrink-0"
            aria-label="Back"
          >
            <ChevronLeft size={20} strokeWidth={2.5} />
          </button>

          <div 
            onClick={handleViewProfile} 
            className={`flex items-center gap-3 group min-w-0 ${(isDeletedUser || isDeactiveUser || isAdminBlockedUser) ? 'cursor-default' : 'cursor-pointer'}`}
          >
            <div className="relative shrink-0 w-10 h-10 md:w-11 md:h-11">
              <img 
                src={displayAvatar} 
                className="w-10 h-10 md:w-11 md:h-11 rounded-full shadow-2xs border border-slate-200/90 object-cover object-top shrink-0 group-hover:scale-102 transition-transform" 
                alt={displayName}
                onError={(e) => { 
                  const target = e.target as HTMLImageElement;
                  target.onerror = null;
                  target.src = DEFAULT_FEMALE_AVATAR; 
                }}
              />
              {isOnline && !isDeletedUser && !isDeactiveUser && !isAdminBlockedUser && (
                <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-white rounded-full z-20 shadow-xs ring-1 ring-emerald-500/20" />
              )}
            </div>

            <div className="flex flex-col min-w-0">
              <h3 className={`font-bold text-sm md:text-base leading-tight text-slate-900 tracking-tight flex items-center gap-1.5 truncate ${(isDeletedUser || isDeactiveUser || isAdminBlockedUser) ? '' : 'group-hover:text-[#E21E5B] transition-colors'}`}>
                <span className="truncate">{displayName}</span>
                {(!isDeletedUser && !isDeactiveUser && !isAdminBlockedUser) && (
                  <ProfileStatusIcons profile={targetProfile} size={15} />
                )}
              </h3>
              <div className="flex items-center gap-1.5 text-[11px] mt-0.5 truncate">
                {isUserTyping ? (
                  <span className="text-[#E21E5B] font-bold flex items-center gap-1">
                    <span className="flex items-center gap-0.5">
                      <span className="w-1 h-1 rounded-full bg-[#E21E5B] animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-1 h-1 rounded-full bg-[#E21E5B] animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-1 h-1 rounded-full bg-[#E21E5B] animate-bounce" style={{ animationDelay: '300ms' }} />
                    </span>
                    <span>typing...</span>
                  </span>
                ) : isOnline && !isDeletedUser && !isDeactiveUser && !isAdminBlockedUser ? (
                  <span className="text-emerald-600 font-semibold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Online</span>
                  </span>
                ) : (
                  <span className="text-slate-400 font-medium">
                    {displayStatus}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {!isBlocked && (
            <button
              type="button"
              onClick={() => handleCallButtonTap('VIDEO')}
              disabled={callBusy}
              title={callStatus?.permissionStatus === 'ALLOWED' ? 'Video Call' : 'Request Video Call'}
              className="w-9 h-9 rounded-full bg-rose-50/90 hover:bg-rose-100 border border-rose-200/80 flex items-center justify-center text-[#E21E5B] shadow-2xs cursor-pointer transition active:scale-95 disabled:opacity-50"
              aria-label="Video Call"
            >
              <Video size={17} />
            </button>
          )}
          {!isDeletedUser && !isDeactiveUser && !isAdminBlockedUser && (
            <button
              type="button"
              onClick={handleViewProfile}
              className="hidden lg:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-slate-200 hover:border-rose-200 bg-white hover:bg-rose-50/50 text-xs font-semibold text-slate-700 hover:text-[#E21E5B] transition cursor-pointer"
            >
              <span>View Biodata</span>
            </button>
          )}
          <div className="relative shrink-0">
          <button 
            type="button"
            onClick={() => setShowMenu(!showMenu)} 
            className="w-9 h-9 rounded-full bg-white hover:bg-slate-50 border border-slate-200/80 flex items-center justify-center text-slate-600 shadow-xs cursor-pointer transition active:scale-95"
            aria-label="More options"
          >
            <MoreVertical size={18} />
          </button>

          {showMenu && (
            <div className="absolute right-0 top-11 w-52 bg-white rounded-2xl shadow-xl border border-slate-100 py-1.5 z-50 text-slate-800 animate-in fade-in zoom-in-95">
              {!isDeletedUser && !isDeactiveUser && !isAdminBlockedUser && (
                <button 
                  type="button"
                  onClick={(e) => { setShowMenu(false); handleViewProfile(e); }}
                  className="w-full px-4 py-2.5 text-left text-xs font-bold flex items-center gap-2.5 hover:bg-slate-50 text-slate-800 transition-colors cursor-pointer border-b border-slate-100"
                >
                  <Sparkles size={15} className="text-[#E21E5B]" /> View Full Profile
                </button>
              )}
              {callStatus?.permissionStatus === 'ALLOWED' && (
                <button
                  type="button"
                  onClick={() => { setShowMenu(false); handleRespondCallPerm('REVOKE'); }}
                  className="w-full px-4 py-2.5 text-left text-xs font-bold flex items-center gap-2.5 hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer border-b border-slate-100"
                >
                  <PhoneOff size={15} className="text-rose-500" /> Disable Calls for Match
                </button>
              )}
              <button 
                type="button"
                onClick={handleToggleBlock}
                className="w-full px-4 py-2.5 text-left text-xs font-bold flex items-center gap-2.5 hover:bg-rose-50 text-rose-700 transition-colors cursor-pointer"
              >
                <UserX size={16} /> {blockStatus.isBlockedByMe ? "Unblock User" : "Block User"}
              </button>
              <button 
                type="button"
                onClick={handleReportInChat}
                className="w-full px-4 py-2.5 text-left text-xs font-bold flex items-center gap-2.5 hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer"
              >
                <ShieldAlert size={16} className="text-amber-500" /> Report Profile
              </button>
            </div>
          )}
          </div>
        </div>
      </div>

      {/* 📞 INCOMING CALL PERMISSION REQUEST BANNER */}
      {!isBlocked && callStatus?.permissionStatus === 'PENDING' && !callStatus.isRequester && (
        <div className="shrink-0 bg-gradient-to-r from-[#FFF5F8] to-[#FFFBEB] border-b border-rose-200/70 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 z-20">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
            <Video size={14} className="text-[#E21E5B] shrink-0" />
            <span>{displayName} requested permission for Video Call</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleRespondCallPerm('DECLINE')}
              disabled={callBusy}
              className="px-3 py-1 rounded-full bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 text-[11px] font-bold cursor-pointer"
            >
              Decline
            </button>
            <button
              type="button"
              onClick={() => handleRespondCallPerm('ALLOW')}
              disabled={callBusy}
              className="px-3.5 py-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer shadow-xs"
            >
              Allow Calls
            </button>
          </div>
        </div>
      )}

      {/* 📜 MESSAGES SCROLL AREA (Luxury Alabaster Canvas + External Timestamps + Reply) */}
      <div 
        ref={scrollRef} 
        onScroll={handleScroll}
        className="flex-1 min-h-0 overflow-y-auto px-3.5 py-4 sm:px-5 md:px-6 space-y-3 bg-[#FCFBFD] overscroll-contain"
      >
        {loading && messages.length === 0 ? (
          <div className="text-center py-12 space-y-2">
            <Loader2 size={24} className="animate-spin text-[#E21E5B] mx-auto" />
            <p className="text-xs font-semibold text-slate-400">Loading conversation...</p>
          </div>
        ) : null}

        {/* 🔄 TOP REVERSE PAGINATION LOADER */}
        {loadingOlder && (
          <div className="py-2.5 flex items-center justify-center gap-2 text-xs font-semibold text-slate-500 animate-in fade-in duration-200">
            <Loader2 size={16} className="animate-spin text-[#E21E5B]" />
            <span>Loading previous messages...</span>
          </div>
        )}

        {!hasMoreOlder && messages.length >= 40 && (
          <div className="py-2 text-center select-none">
            <span className="text-[11px] font-medium text-slate-400 bg-white/90 px-3.5 py-1 rounded-full border border-rose-100/80 shadow-2xs inline-flex items-center gap-1.5">
              <span>Beginning of conversation</span>
            </span>
          </div>
        )}

        {Object.keys(groupedMessages).map(dateKey => (
          <div key={dateKey} className="space-y-3">
            <div className="flex justify-center my-3 sticky top-2 z-10 pointer-events-none">
              <span className="bg-white/95 backdrop-blur-md text-slate-600 text-[11px] font-bold px-4 py-1 rounded-full shadow-[0_2px_8px_rgba(15,23,42,0.04)] border border-rose-100/80">
                {formatDateLabel(dateKey)}
              </span>
            </div>

            {groupedMessages[dateKey].map((m, mIdx) => {
              if (!m) return null;
              const isMe = String(m.senderId) === 'me' || (m.senderId && Number(m.senderId) !== Number(receiverId));
              const isMessageRead = m.isRead === 1 || m.isRead === true;
              const msgKey = m.uniqueKey || `msg-${dateKey}-${mIdx}`;
              const rawContent = typeof m.text === 'string' ? m.text : (m.text != null ? String(m.text) : '');
              const parsed = parseReplyPayload(rawContent);
              const firstName = String(displayName || 'Member').trim().split(' ')[0];

              const handleSelectReply = () => {
                if (isBlocked) return;
                setReplyingTo({
                  sender: isMe ? 'You' : firstName,
                  text: parsed.body || rawContent,
                });
                requestAnimationFrame(() => inputRef.current?.focus());
              };

              return (
                <SwipeToReplyRow key={msgKey} disabled={Boolean(isBlocked)} onReply={handleSelectReply}>
                <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} group`}>
                  <div className={`flex items-end gap-2 max-w-[88%] md:max-w-[70%] ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                    {/* Partner Avatar beside received message */}
                    {!isMe && (
                      <img
                        src={displayAvatar}
                        alt={String(displayName)}
                        className="w-7 h-7 rounded-full object-cover object-top border border-white shadow-xs shrink-0 mb-0.5"
                      />
                    )}

                    {/* Message Stack: Quoted Reply (if any) + Main Bubble */}
                    <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} min-w-0`}>
                      {parsed.replyQuote && (
                        <div className="mb-1.5 max-w-full rounded-xl bg-gradient-to-r from-[#FFF5F8] to-[#FFF9FB] border border-rose-200/70 border-l-[3.5px] border-l-[#DC1E58] px-3 py-1.5 shadow-2xs">
                          <span className="block text-[11px] font-bold text-[#DC1E58] leading-tight">
                            {parsed.replySender || 'Message'}
                          </span>
                          <span className="block text-[12px] text-slate-600 truncate max-w-[230px] sm:max-w-[300px]">
                            {parsed.replyQuote}
                          </span>
                        </div>
                      )}

                      {/* Bubble — Design 2 Royal Crimson Luxury (Swipe right to reply like WhatsApp) */}
                      <div
                        onDoubleClick={handleSelectReply}
                        className={`px-4 py-2.5 text-[13.5px] sm:text-[14px] leading-relaxed break-words transition-all cursor-grab active:cursor-grabbing ${
                          isMe
                            ? 'bg-gradient-to-br from-[#E21E5B] to-[#BE1248] text-white rounded-[20px] rounded-br-[5px] shadow-[0_4px_14px_rgba(226,30,91,0.26)] font-medium'
                            : 'bg-white text-slate-900 rounded-[20px] rounded-bl-[5px] border border-slate-200/90 shadow-[0_2px_10px_rgba(15,23,42,0.04)] font-medium'
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{parsed.body}</p>
                      </div>
                    </div>
                  </div>

                  {/* External Timestamp & Read Receipt cleanly BELOW bubble */}
                  <div className={`flex items-center gap-1 mt-1 text-[10.5px] text-slate-400 font-medium ${isMe ? 'pr-1' : 'pl-9'}`}>
                    <span>{formatMsgTime(m.timestamp)}</span>
                    {isMe && (
                      <span>
                        {isMessageRead ? (
                          <CheckCheck size={13} className="text-sky-500" strokeWidth={2.3} />
                        ) : (
                          <CheckCheck size={13} className="text-slate-300" strokeWidth={2} />
                        )}
                      </span>
                    )}
                  </div>
                </div>
                </SwipeToReplyRow>
              );
            })}
          </div>
        ))}

        {/* ✍️ REAL-TIME VIP TYPING INDICATOR BUBBLE WITH CANDIDATE NAME & SMOOTH BOUNCE */}
        {isUserTyping && (
          <div className="flex items-end gap-2 justify-start animate-in fade-in slide-in-from-bottom-2 duration-200">
            <img
              src={displayAvatar}
              alt={String(displayName)}
              className="w-6 h-6 rounded-full object-cover object-top border border-slate-200 shrink-0 mb-0.5"
            />
            <div className="bg-white border border-slate-200/90 rounded-2xl rounded-tl-xs px-3.5 py-2 shadow-2xs flex items-center gap-2">
              <span className="text-[11px] font-bold text-slate-700">{String(displayName)} is typing</span>
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#E21E5B] animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-[#E21E5B] animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-[#E21E5B] animate-bounce" style={{ animationDelay: '300ms' }} />
              </span>
            </div>
          </div>
        )}

        <div className="h-1" />
      </div>

      {showScrollBottom && (
        <button 
          onClick={() => scrollToBottom("smooth")}
          className="absolute bottom-20 right-5 bg-white text-slate-700 hover:text-[#E21E5B] p-2.5 rounded-full shadow-lg hover:shadow-xl active:scale-95 transition-all z-30 border border-slate-200 cursor-pointer flex items-center gap-1.5 animate-in fade-in"
          aria-label="Scroll to bottom"
        >
          <ChevronDown size={18} />
          {unreadWhileScrolled > 0 && (
            <span className="bg-[#E21E5B] text-white text-[10px] font-black px-1.5 py-0.5 rounded-full shadow-xs leading-none">
              {unreadWhileScrolled}
            </span>
          )}
        </button>
      )}

      {/* 🌟 EXPANDED RICH EMOJI PICKER WITH CATEGORIES */}
      {showEmojiPicker && (
        <div className="absolute bottom-20 left-3 right-3 sm:left-4 sm:right-auto sm:w-80 bg-white border border-slate-200 shadow-2xl rounded-3xl p-3 z-50 animate-in fade-in zoom-in-95">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
            <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
              {(Object.keys(EMOJI_CATEGORIES) as Array<keyof typeof EMOJI_CATEGORIES>).map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedEmojiCategory(cat)}
                  className={`text-[10px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap transition-all cursor-pointer ${
                    selectedEmojiCategory === cat ? 'bg-[#E21E5B] text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <button 
              type="button" 
              onClick={() => setShowEmojiPicker(false)}
              className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
            >
              <X size={15} />
            </button>
          </div>

          <div className="grid grid-cols-6 gap-2 max-h-40 overflow-y-auto">
            {EMOJI_CATEGORIES[selectedEmojiCategory].map(emoji => (
              <button 
                key={emoji} 
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setMsg(prev => prev + emoji);
                  requestAnimationFrame(() => inputRef.current?.focus());
                }}
                className="text-xl p-2 hover:bg-slate-100 rounded-2xl transition-all hover:scale-125 cursor-pointer text-center"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 📌 WHATSAPP-STYLE DOCKED INPUT PANEL + HALAL ICEBREAKERS */}
      <div className="shrink-0 bg-white/95 backdrop-blur-md border-t border-slate-100 z-30 shadow-[0_-2px_10px_rgba(0,0,0,0.03)] p-2.5 sm:p-3 space-y-2 pb-[max(env(safe-area-inset-bottom,0px),10px)]">
        {!isBlocked && !loading && messages.length <= 1 && (
          <div className="max-w-4xl mx-auto space-y-1.5 pb-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-1">
              Quick conversation starters
            </span>
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
              {[
                "Assalam-o-Alaikum! 😊",
                "Assalamu Alaikum! I really appreciated your profile.",
                "Would you like to connect and get to know each other better?",
                "Family ke baare me jaanna chahenge?"
              ].map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => {
                    setMsg(starter);
                    requestAnimationFrame(() => inputRef.current?.focus());
                  }}
                  className="shrink-0 px-3 py-1.5 rounded-full bg-rose-50/70 hover:bg-rose-100/80 border border-rose-200/80 text-[#C2185B] text-[11px] font-bold transition-all active:scale-95 cursor-pointer"
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>
        )}
        
        {isBlocked ? (
          <div className="p-3 bg-slate-50 rounded-2xl text-center border border-slate-200">
            <p className="text-xs font-bold text-slate-600 tracking-wide">
              {getBlockNoticeMessage()}
            </p>
            {blockStatus.isBlockedByMe && !isDeletedUser && !isDeactiveUser && !isAdminBlockedUser && (
              <button type="button" onClick={handleToggleBlock} className="text-xs font-bold text-[#E21E5B] underline mt-1 cursor-pointer">
                Unblock User
              </button>
            )}
          </div>
        ) : (
          <div className="max-w-4xl mx-auto space-y-2">
            {/* 💬 REPLY PREVIEW BAR (Slides up when replying to a message) */}
            {replyingTo && (
              <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-[#FFF5F8] to-[#FFF9FB] border border-rose-200/80 border-l-4 border-l-[#DC1E58] rounded-xl px-3.5 py-2 shadow-2xs animate-in fade-in slide-in-from-bottom-1 duration-150">
                <div className="min-w-0">
                  <span className="block text-[11.5px] font-bold text-[#DC1E58]">
                    Replying to {replyingTo.sender}
                  </span>
                  <span className="block text-[12.5px] font-medium text-slate-700 truncate">
                    {replyingTo.text}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setReplyingTo(null)}
                  className="p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-white transition-colors cursor-pointer shrink-0"
                  aria-label="Cancel reply"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            <div className="bg-white p-1.5 pl-3 rounded-full border border-slate-200 focus-within:border-[#E21E5B] focus-within:ring-2 focus-within:ring-[#E21E5B]/12 flex items-center gap-2 transition-all shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
            <button 
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setShowEmojiPicker(!showEmojiPicker)} 
              className="p-1.5 text-slate-400 hover:text-[#E21E5B] rounded-full transition-colors cursor-pointer active:scale-95"
              title="Add Emoji"
            >
              <Smile size={21} />
            </button>
            <input 
              ref={inputRef}
              value={msg} 
              enterKeyHint="send"
              autoComplete="off"
              autoCorrect="off"
              onFocus={() => {
                setTimeout(() => scrollToBottom("smooth"), 150);
              }}
              onChange={(e) => {
                setMsg(e.target.value);
                sendTyping(Number(receiverId), true);
                if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
                typingTimeoutRef.current = setTimeout(() => {
                  sendTyping(Number(receiverId), false);
                }, 2000);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Type a message..." 
              maxLength={1000}
              className="flex-1 py-1.5 text-xs sm:text-sm font-medium text-slate-800 bg-transparent placeholder-slate-400 outline-none"
            />
            <button 
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleSend} 
              className="h-9 w-9 sm:h-10 sm:w-10 bg-gradient-to-r from-[#E21E5B] to-[#C2185B] hover:brightness-105 active:scale-90 rounded-full flex items-center justify-center text-white shadow-xs transition-transform flex-shrink-0 cursor-pointer touch-manipulation"
              title="Send Message"
            >
              <Send size={15} className="ml-0.5 text-white" />
            </button>
            </div>
          </div>
        )}
      </div>

      {/* VIP Call Permission / Privacy / Upgrade Popup Modal (App Parity) */}
      {callDialog && (
        <div
          className="fixed inset-0 z-[10020] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !callBusy && setCallDialog(null)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-rose-100 p-6 text-center space-y-4 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-[#FFF1F5] to-[#FFE4EC] border border-rose-200 flex items-center justify-center text-[#E21E5B]">
              {callDialog.callType === 'VIDEO' ? <Video size={26} /> : <Phone size={26} />}
            </div>

            <div className="space-y-1.5">
              <h3 className="text-lg font-extrabold text-slate-900">{callDialog.title}</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{callDialog.message}</p>
            </div>

            {callStatus?.callerPlan?.hasPaidPlan && (
              <div className="flex items-center justify-center gap-3 text-[11px] font-bold text-slate-700 bg-slate-50 border border-slate-200/80 rounded-xl py-2 px-3">
                <span>📹 HD Video Call: {callStatus.callerPlan.remainingVideoMinutes}m left</span>
              </div>
            )}

            <div className="flex items-center gap-2.5 pt-1">
              {callDialog.mode === 'REQUEST' ? (
                <>
                  <button
                    type="button"
                    disabled={callBusy}
                    onClick={() => setCallDialog(null)}
                    className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={callBusy}
                    onClick={handleConfirmSendCallRequest}
                    className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#E21E5B] to-[#C2185B] text-white text-xs font-bold shadow-md hover:brightness-105 transition cursor-pointer disabled:opacity-60"
                  >
                    {callBusy ? 'Sending...' : 'Send Request'}
                  </button>
                </>
              ) : callDialog.mode === 'UPGRADE' ? (
                <>
                  <button
                    type="button"
                    onClick={() => setCallDialog(null)}
                    className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 transition cursor-pointer"
                  >
                    Later
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCallDialog(null);
                      router.push('/dashboard/membership');
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#E21E5B] to-[#C2185B] text-white text-xs font-bold shadow-md hover:brightness-105 transition cursor-pointer"
                  >
                    View VIP Plans
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setCallDialog(null)}
                  className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition cursor-pointer"
                >
                  Got It
                </button>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
