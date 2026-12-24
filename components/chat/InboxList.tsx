"use client";

import { ProfileStatusIcons } from '@/components/common/ProfileBadges';
import RoyalEmptyState from '@/components/common/RoyalEmptyState';
import { useEffect, useState, useRef } from 'react';
import { Search, MessageSquare, UserX, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useSignalR } from '@/context/SignalRContext';
import { fetchChatInboxApi, fetchConnectedStripApi, markChatReadApi, blockUserApiCall, fetchDashboardApi } from '@/lib/api';
import { getOptimizedImageUrl, getFallbackPhoto, DEFAULT_FEMALE_AVATAR } from '@/lib/imageUtils';
import { getAuthToken } from '@/lib/auth';
import { getClientSubscriptionStatus } from '@/lib/subscriptionUtils';
import SubscriptionModal from '@/components/dashboard/SubscriptionModal';
import { toast } from 'sonner';
import { parseChatUtcDate, formatIstChatInboxTime } from '@/lib/dateUtils';

// ⚡ Module-level memory cache to eliminate blank flickers & two-stage page jump
let memoryInboxCache: any[] | null = null;
let memoryConnectionsCache: any[] | null = null;

export default function InboxList({ onSelectUser, selectedId }: any) {
  const router = useRouter();
  const { connection, onlineUsers, typingUsers, fetchBulkOnlineStatuses, resolvePresence, isConnected: isSignalRConnected } = useSignalR();

  const [chats, setChats] = useState<any[]>(memoryInboxCache ?? []);
  const [loading, setLoading] = useState<boolean>(memoryInboxCache === null);
  const [loadingConnections, setLoadingConnections] = useState<boolean>(memoryConnectionsCache === null);
  const [searchTerm, setSearchTerm] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [inboxFilter, setInboxFilter] = useState<'all' | 'unread' | 'online'>('all');
  const [connectedMatches, setConnectedMatches] = useState<any[]>(memoryConnectionsCache ?? []);
  const [showVipModal, setShowVipModal] = useState(false);

  useEffect(() => {
    const clearMem = () => {
      memoryInboxCache = null;
      memoryConnectionsCache = null;
    };
    window.addEventListener('nq_auth_changed', clearMem);
    return () => window.removeEventListener('nq_auth_changed', clearMem);
  }, []);
  const selectedIdRef = useRef(selectedId); 
  const isFetchingInboxRef = useRef(false);

  // 📜 Keyset/Paged Loading for Inbox (20 conversations per batch)
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [fetchingMore, setFetchingMore] = useState(false);
  const pageRef = useRef(1);
  const hasMoreRef = useRef(true);
  const isFetchingMoreRef = useRef(false);

  useEffect(() => {
    // When user closes active chat (onBack) or selectedId becomes null/undefined, refresh inbox
    if (!selectedId && selectedIdRef.current) {
      fetchInbox(1, false);
    }
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  // ⚡ 0ms INSTANT ATOMIC HYDRATION FROM SESSION CACHE (Both Inbox + Connections Together — ZERO Jump!)
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = sessionStorage.getItem("cached_chat_inbox");
        const cachedConn = sessionStorage.getItem("cached_chat_connections");
        if (cachedConn) {
          const parsedConn = JSON.parse(cachedConn);
          if (Array.isArray(parsedConn)) {
            memoryConnectionsCache = parsedConn;
            setConnectedMatches(parsedConn);
            setLoadingConnections(false);
          }
        }
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            memoryInboxCache = parsed;
            setChats(parsed);
            setLoading(false);
          }
        }
      } catch (e) {}
    }
  }, []);

  // ⚡ Sync Unread Count to Bottom Nav & Global Layout whenever chats change
  useEffect(() => {
    if (typeof window !== "undefined" && Array.isArray(chats)) {
      memoryInboxCache = chats;
      const total = chats.reduce((sum, c) => sum + Number(c.unreadCount ?? c.UnreadCount ?? 0), 0);
      window.dispatchEvent(new CustomEvent('chat_unread_count_updated', { detail: { count: total } }));
      try {
        sessionStorage.setItem('cached_chat_inbox', JSON.stringify(chats));
      } catch (e) {}
    }
  }, [chats]);

  const getToken = (): string | null => getAuthToken();
  const processedInboxMsgIdsRef = useRef<Set<string>>(new Set());

  const parseUtcDate = parseChatUtcDate;

  const formatChatTime = (dateString: string) => {
    return formatIstChatInboxTime(dateString);
  };

  const fetchInbox = async (pageNum: number = 1, append: boolean = false) => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }

    if (append) {
      if (isFetchingMoreRef.current || !hasMoreRef.current) return;
      isFetchingMoreRef.current = true;
      setFetchingMore(true);
    } else {
      if (isFetchingInboxRef.current) return;
      isFetchingInboxRef.current = true;
    }

    try {
      // 📜 Paging 20 conversations per batch
      const res = await fetchChatInboxApi(pageNum, 20, token);
      if (res && res.success) {
        const list = Array.isArray(res?.data) ? res.data : (Array.isArray(res?.data?.data) ? res.data.data : []);
        
        if (list.length < 20) {
          hasMoreRef.current = false;
          setHasMore(false);
        } else {
          hasMoreRef.current = true;
          setHasMore(true);
        }

        setChats((prev) => {
          let updated: any[];
          if (append) {
            const existingIds = new Set(prev.map(c => Number(c.userId ?? c.UserId)));
            const newAdditions = list.filter((c: any) => !existingIds.has(Number(c.userId ?? c.UserId)));
            updated = [...prev, ...newAdditions];
          } else {
            updated = list;
          }
          memoryInboxCache = updated;
          if (typeof window !== "undefined") {
            try { sessionStorage.setItem("cached_chat_inbox", JSON.stringify(updated)); } catch (e) {}
          }
          return updated;
        });

        if (append) {
          pageRef.current = pageNum;
          setPage(pageNum);
        } else {
          pageRef.current = 1;
          setPage(1);
        }
      }
    } catch {
      // keep existing if any - never wipe out conversations
    } finally {
      if (append) {
        isFetchingMoreRef.current = false;
        setFetchingMore(false);
      } else {
        isFetchingInboxRef.current = false;
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      setLoadingConnections(false);
      return;
    }

    const fetchConnections = async () => {
      try {
        const res = await fetchConnectedStripApi(token, 15);
        if (res?.success && Array.isArray(res.data)) {
          memoryConnectionsCache = res.data;
          setConnectedMatches(res.data);
          try { sessionStorage.setItem("cached_chat_connections", JSON.stringify(res.data)); } catch {}
        } else {
          const fallbackRes = await fetchDashboardApi('accepted', 1, token);
          if (fallbackRes?.success && fallbackRes.data) {
            const list = Array.isArray(fallbackRes.data)
              ? fallbackRes.data
              : (fallbackRes.data.profiles || fallbackRes.data.Profiles || []);
            const sliced = list.slice(0, 15);
            memoryConnectionsCache = sliced;
            setConnectedMatches(sliced);
            try { sessionStorage.setItem("cached_chat_connections", JSON.stringify(sliced)); } catch {}
          }
        }
      } catch {
        // ignore
      } finally {
        setLoadingConnections(false);
      }
    };

    Promise.all([fetchInbox(1, false), fetchConnections()]);
  }, []);

  // 🔔 REAL-TIME MESSAGE RECEPTION (DIRECT SINGLE GLOBAL EVENT BUS WITH DEDUPLICATION)
  useEffect(() => {
    const handleIncomingMessage = (senderId: any, rId: any, messageText: string, msgId?: any, sentAt?: string) => {
      const incomingSenderId = Number(senderId);
      const incomingReceiverId = Number(rId);

      // Deduplicate rapid or duplicate dispatches by unique msgId
      if (msgId) {
        const idKey = String(msgId);
        if (processedInboxMsgIdsRef.current.has(idKey)) return;
        processedInboxMsgIdsRef.current.add(idKey);
      }

      let shouldRefetch = false;
      setChats((prevChats) => {
        const currentList = Array.isArray(prevChats) ? prevChats : [];
        const index = currentList.findIndex(c => {
          const cId = Number(c.userId ?? c.UserId);
          return cId === incomingSenderId || cId === incomingReceiverId;
        });

        const isOpen = Number(selectedIdRef.current) === incomingSenderId || Number(selectedIdRef.current) === incomingReceiverId;

        if (index !== -1) {
          const updated = [...currentList];
          const target = { ...updated[index] };
          target.lastMessage = messageText;
          target.lastMessageTime = sentAt || new Date().toISOString();
          if (!isOpen && incomingSenderId === Number(target.userId ?? target.UserId)) {
            target.unreadCount = (target.unreadCount ?? target.UnreadCount ?? 0) + 1;
          }
          updated.splice(index, 1);
          const finalList = [target, ...updated];
          try { sessionStorage.setItem("cached_chat_inbox", JSON.stringify(finalList)); } catch (e) {}
          return finalList;
        } else {
          // Immediately inject incoming sender at top of inbox list so it appears in 0ms without refresh!
          const newChat = {
            userId: incomingSenderId,
            fullName: 'Member',
            photoUrl: '',
            lastMessage: messageText,
            lastMessageTime: sentAt || new Date().toISOString(),
            unreadCount: isOpen ? 0 : 1,
            accountState: 'Active',
            isOnline: true
          };
          const finalList = [newChat, ...currentList];
          try { sessionStorage.setItem("cached_chat_inbox", JSON.stringify(finalList)); } catch (e) {}
          shouldRefetch = true;
          return finalList;
        }
      });
      if (shouldRefetch) {
        fetchInbox();
      }
    };

    const handleGlobalMsg = (e: any) => {
      const { senderId, receiverId, messageText, msgId, sentAt } = e.detail || {};
      if (senderId && messageText) {
        handleIncomingMessage(senderId, receiverId, messageText, msgId, sentAt);
      }
    };

    // ⚡ INSTANT INBOX SYNC: When current user sends a message to any new or existing user
    const handleConversationUpdated = (e: any) => {
      const data = e.detail;
      if (!data || !data.userId) return;
      const targetUserId = Number(data.userId);

      let shouldRefetch = false;
      setChats((prevChats) => {
        const currentList = Array.isArray(prevChats) ? [...prevChats] : [];
        const index = currentList.findIndex(c => Number(c.userId ?? c.UserId) === targetUserId);

        if (index !== -1) {
          const target = { ...currentList[index] };
          target.lastMessage = data.lastMessage;
          target.lastMessageTime = data.lastMessageTime || new Date().toISOString();
          currentList.splice(index, 1);
          const updated = [target, ...currentList];
          try { sessionStorage.setItem("cached_chat_inbox", JSON.stringify(updated)); } catch (err) {}
          return updated;
        } else {
          const newChat = {
            userId: targetUserId,
            fullName: data.fullName || 'Member',
            photoUrl: data.photoUrl || '',
            lastMessage: data.lastMessage,
            lastMessageTime: data.lastMessageTime || new Date().toISOString(),
            unreadCount: 0,
            accountState: 'Active',
            isOnline: true
          };
          const updated = [newChat, ...currentList];
          try { sessionStorage.setItem("cached_chat_inbox", JSON.stringify(updated)); } catch (err) {}
          shouldRefetch = true;
          return updated;
        }
      });
      if (shouldRefetch) {
        fetchInbox();
      }
    };

    const handleRefresh = () => {
      fetchInbox();
    };

    window.addEventListener("global_message_received", handleGlobalMsg);
    window.addEventListener("chat_conversation_updated", handleConversationUpdated);
    window.addEventListener("refresh_inbox_list", handleRefresh);
    window.addEventListener("focus", handleRefresh);

    return () => {
      window.removeEventListener("global_message_received", handleGlobalMsg);
      window.removeEventListener("chat_conversation_updated", handleConversationUpdated);
      window.removeEventListener("refresh_inbox_list", handleRefresh);
      window.removeEventListener("focus", handleRefresh);
    };
  }, []);

  const handleChatClick = async (chat: any) => {
    const targetUserId = chat.userId ?? chat.UserId;
    const accountStateStr = String(chat.accountState || chat.AccountState || '').toLowerCase();

    const isDeleted = Boolean(
      (chat.isDeleted ?? chat.IsDeleted) ||
      accountStateStr.includes('del') ||
      (chat.fullName && String(chat.fullName).toLowerCase() === 'deleted user')
    );
    const isDeactive = !isDeleted && Boolean(
      (chat.isDeactive ?? chat.IsDeactive) ||
      accountStateStr.includes('deact') || 
      accountStateStr.includes('pause') ||
      (chat.fullName && String(chat.fullName).toLowerCase() === 'deactivated user')
    );
    const isAdminBlocked = !isDeleted && !isDeactive && Boolean(
      (chat.isAdminBlocked ?? chat.IsAdminBlocked) ||
      accountStateStr.includes('admin') ||
      (chat.fullName && String(chat.fullName).toLowerCase() === 'user unavailable')
    );

    let chatToPass = { ...chat };
    if (isDeleted) {
      chatToPass = {
        ...chat,
        fullName: "Deleted User",
        FullName: "Deleted User",
        photoUrl: DEFAULT_FEMALE_AVATAR,
        PhotoUrl: DEFAULT_FEMALE_AVATAR,
        accountState: "Deleted",
        isDeleted: true
      };
    } else if (isDeactive) {
      chatToPass = {
        ...chat,
        fullName: "Deactivated User",
        FullName: "Deactivated User",
        photoUrl: DEFAULT_FEMALE_AVATAR,
        PhotoUrl: DEFAULT_FEMALE_AVATAR,
        accountState: "Deactivated",
        isDeactive: true
      };
    } else if (isAdminBlocked) {
      chatToPass = {
        ...chat,
        fullName: "User Unavailable",
        FullName: "User Unavailable",
        photoUrl: DEFAULT_FEMALE_AVATAR,
        PhotoUrl: DEFAULT_FEMALE_AVATAR,
        accountState: "Blocked",
        isAdminBlocked: true
      };
    }

    onSelectUser(chatToPass);

    const unread = chat.unreadCount ?? chat.UnreadCount ?? 0;
    if (unread > 0) {
      setChats(prev =>
        prev.map(c => ((c.userId ?? c.UserId) === targetUserId ? { ...c, unreadCount: 0, UnreadCount: 0 } : c))
      );
      const token = getToken();
      markChatReadApi(targetUserId, token).catch(() => {});
    }
  };

  // 🔓 INSTANT INBOX UNBLOCK HANDLER
  const handleUnblockUser = async (e: React.MouseEvent, chat: any) => {
    e.stopPropagation();
    const targetUserId = chat.userId ?? chat.UserId;
    const token = getToken();
    if (!token) return;

    const res = await blockUserApiCall(targetUserId, token);
    if (res.success) {
      setChats(prev => prev.map(c => {
        if ((c.userId ?? c.UserId) === targetUserId) {
          return {
            ...c,
            isBlockedByMe: false,
            IsBlockedByMe: false,
            isBlocked: false,
            IsBlocked: false
          };
        }
        return c;
      }));
    } else {
      toast.error(res.message ?? "Failed to unblock user.", { id: 'nq-toast' });
    }
  };

  useEffect(() => {
    const ids = [
      ...chats.map((c: any) => Number(c.userId ?? c.UserId)),
      ...connectedMatches.map((m: any) => Number(m.userId ?? m.UserId)),
    ].filter((id) => id > 0);
    if (ids.length > 0) {
      fetchBulkOnlineStatuses(ids);
    }
  }, [chats, connectedMatches, isSignalRConnected, fetchBulkOnlineStatuses]);

  const safeChatList = Array.isArray(chats) ? chats : [];
  const totalUnreadThreads = safeChatList.filter(c => Number(c.unreadCount ?? c.UnreadCount ?? 0) > 0).length;
  const filteredChats = safeChatList.filter((c) => {
    const matchesSearch = (c.fullName ?? c.FullName ?? "").toLowerCase().includes(searchTerm.toLowerCase());
    if (!matchesSearch) return false;
    if (inboxFilter === 'unread') return Number(c.unreadCount ?? c.UnreadCount ?? 0) > 0;
    if (inboxFilter === 'online') {
      const cid = Number(c.userId ?? c.UserId);
      return resolvePresence(cid, Boolean(c.isOnline ?? c.IsOnline)).isOnline;
    }
    return true;
  });

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    if (scrollTop + clientHeight >= scrollHeight - 80) {
      if (hasMoreRef.current && !isFetchingMoreRef.current && !isFetchingInboxRef.current) {
        fetchInbox(pageRef.current + 1, true);
      }
    }
  };

  return (
    <div className="flex flex-col h-full bg-white border-r border-slate-100 selection:bg-[#E21E5B] selection:text-white">
      <div className="p-4 border-b border-slate-100 bg-white/95 backdrop-blur-xl">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xl font-black text-slate-950 tracking-tight">Chat</h2>
          <button
            type="button"
            onClick={() => {
              setShowSearch((prev) => {
                if (prev) setSearchTerm("");
                return !prev;
              });
            }}
            aria-label="Search conversations"
            className="p-2 rounded-full text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <Search size={19} />
          </button>
        </div>

        {showSearch && (
          <div className="relative mb-3">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
            <input 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              autoFocus
              placeholder="Search conversations..." 
              className="w-full bg-slate-50 border border-slate-200/90 py-2.5 pl-10 pr-4 rounded-2xl text-xs font-medium text-slate-800 outline-none focus:bg-white focus:ring-1 focus:ring-[#E21E5B] focus:border-[#E21E5B] transition-all placeholder-slate-400 shadow-2xs" 
            />
          </div>
        )}

        {/* Sent & Accepted Interests Quick-Launch Avatar Strip (Hidden while unified shimmer is active so ZERO page jump!) */}
        {!(loading || loadingConnections) && connectedMatches.length > 0 && (
          <div className="mt-2">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-[13.5px] font-extrabold text-slate-900 tracking-tight">Sent &amp; Accepted Interests</span>
              <button
                type="button"
                onClick={() => router.push('/dashboard/activity?cat=interests&tab=accepted')}
                className="text-xs font-bold text-[#E21E5B] hover:underline cursor-pointer"
              >
                See all
              </button>
            </div>
            <div className="flex items-center gap-3.5 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
              {connectedMatches.map((m) => {
                const mId = Number(m.userId ?? m.UserId);
                const mName = String(m.fullName ?? m.FullName ?? 'Member');
                const mPhoto = getOptimizedImageUrl(m.photoUrl ?? m.PhotoUrl ?? m.mainPhotoUrl);
                const mOnline = resolvePresence(mId, Boolean(m.isOnline ?? m.IsOnline)).isOnline;
                return (
                  <button
                    key={mId}
                    type="button"
                    onClick={() => {
                      const isPaidNow = getClientSubscriptionStatus().isPaid;
                      const hasExistingChat = safeChatList.some((c: any) => Number(c.userId ?? c.UserId) === mId);
                      // 🔒 Free / Expired users CANNOT open a new cold chat from Connected Circles
                      // unless this member has already messaged them (exists in inbox list).
                      if (!isPaidNow && !hasExistingChat) {
                        setShowVipModal(true);
                        return;
                      }
                      onSelectUser({ userId: mId, fullName: mName, name: mName, photoUrl: m.photoUrl ?? m.PhotoUrl ?? '' });
                    }}
                    className="flex flex-col items-center gap-1.5 shrink-0 group cursor-pointer"
                  >
                    <div className="relative p-[2px] rounded-full border-2 border-emerald-600">
                      <img
                        src={mPhoto}
                        alt={mName}
                        className="w-12 h-12 rounded-full object-cover object-top group-hover:scale-105 transition-transform"
                        onError={(e) => { (e.target as HTMLImageElement).src = getFallbackPhoto(m.gender ?? m.Gender, mId); }}
                      />
                      {mOnline && (
                        <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-white rounded-full" />
                      )}
                    </div>
                    <span className="text-[11px] font-semibold text-slate-700 max-w-[56px] truncate">
                      {mName.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Inbox Filter Pills (All / Unread / Recent Active) */}
        <div className="flex items-center gap-2 mt-3 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {([
            { id: 'all', label: 'All' },
            { id: 'unread', label: totalUnreadThreads > 0 ? `Unread (${totalUnreadThreads})` : 'Unread' },
            { id: 'online', label: 'Recent Active' },
          ] as const).map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setInboxFilter(pill.id)}
              className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                inboxFilter === pill.id
                  ? 'bg-slate-950 text-white border-slate-950 shadow-xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      <div onScroll={handleScroll} className="flex-1 min-h-0 overflow-y-auto no-scrollbar p-2.5 space-y-1.5 bg-white pb-24 md:pb-4 overscroll-contain">
        {(loading || loadingConnections) && safeChatList.length === 0 ? (
          <div className="space-y-3 p-1.5">
            {/* Connections Strip Shimmer */}
            <div className="w-36 h-3 rounded-md shimmer-apple" />
            <div className="flex items-center justify-between gap-2 py-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <div key={n} className="flex flex-col items-center gap-1.5">
                  <div className="w-13 h-13 rounded-full shimmer-apple" />
                  <div className="w-10 h-2 rounded shimmer-apple" />
                </div>
              ))}
            </div>
            {/* Chat Rows Shimmer */}
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50/70 border border-slate-100/80">
                <div className="w-12 h-12 rounded-full shimmer-apple shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="flex justify-between items-center">
                    <div className="w-28 h-3.5 rounded-md shimmer-apple" />
                    <div className="w-10 h-2.5 rounded-md shimmer-apple" />
                  </div>
                  <div className="w-40 h-3 rounded-md shimmer-apple" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredChats.length === 0 ? (
          <RoyalEmptyState
            icon={MessageSquare}
            title="No Conversations Yet"
            subtitle="Send a proposal or accept an interest to start a private conversation."
            actionLabel="Explore Matches"
            onAction={() => router.push('/dashboard')}
          />
        ) : (
          filteredChats.map((chat) => {
            const uId = Number(chat.userId ?? chat.UserId);
            const accountStateStr = String(chat.accountState || chat.AccountState || '').toLowerCase();

            const isDeleted = Boolean(
              (chat.isDeleted ?? chat.IsDeleted) || 
              accountStateStr.includes('del') ||
              (chat.fullName && String(chat.fullName).toLowerCase() === 'deleted user') ||
              ((chat.isActive === false || chat.IsActive === false) && !accountStateStr.includes('deact') && !accountStateStr.includes('pause'))
            );
            const isDeactive = !isDeleted && Boolean(
              (chat.isDeactive ?? chat.IsDeactive) || 
              accountStateStr.includes('deact') || 
              accountStateStr.includes('pause') ||
              (chat.fullName && String(chat.fullName).toLowerCase() === 'deactivated user')
            );
            const isAdminBlocked = !isDeleted && !isDeactive && Boolean(
              (chat.isAdminBlocked ?? chat.IsAdminBlocked) || 
              accountStateStr.includes('admin') ||
              (chat.fullName && String(chat.fullName).toLowerCase() === 'user unavailable')
            );

            const fName = isDeleted ? "Deleted User" : (isDeactive ? "Deactivated User" : (isAdminBlocked ? "User Unavailable" : (chat.fullName ?? chat.FullName ?? "User")));
            const lastMsg = chat.lastMessage ?? chat.LastMessage ?? "Start a conversation...";
            const lastTime = chat.lastMessageTime ?? chat.LastMessageTime;
            const unread = chat.unreadCount ?? chat.UnreadCount ?? 0;
            const isSelected = Number(selectedId) === uId;
            const isUserOnline = !isDeleted && !isDeactive && !isAdminBlocked && resolvePresence(uId, Boolean(chat.isOnline ?? chat.IsOnline)).isOnline;
            const isUserTyping = Boolean(typingUsers[uId]);

            // 🎯 BLOCK PREVIEWS
            const isBlockedByMe = Boolean(chat.isBlockedByMe ?? chat.IsBlockedByMe);
            const isBlockedByOther = Boolean(chat.isBlockedByOther ?? chat.IsBlockedByOther);
            const isBlocked = Boolean(chat.isBlocked ?? chat.IsBlocked);
            
            let displayPreview = String(lastMsg || '')
              .replace(/^⟦reply\|[^⟧]*⟧\n?/, '')
              .replace(/\s+/g, ' ')
              .trim();
            if (isUserTyping) displayPreview = "typing...";
            else if (isDeleted) displayPreview = "Account Deleted";
            else if (isDeactive) displayPreview = "Account Paused";
            else if (isAdminBlocked) displayPreview = "User Unavailable";
            else if (isBlockedByMe) displayPreview = "You blocked this user";
            else if (isBlockedByOther || isBlocked) displayPreview = "User unavailable";
            else if (displayPreview.length > 34) displayPreview = `${displayPreview.slice(0, 34).trimEnd()}...`;

            const rawPhoto = chat.photoUrl ?? chat.PhotoUrl;
            const pUrl = (isDeleted || isDeactive || isAdminBlocked)
              ? DEFAULT_FEMALE_AVATAR 
              : (rawPhoto ? getOptimizedImageUrl(rawPhoto) : `https://ui-avatars.com/api/?name=${encodeURIComponent(fName)}&background=FFF0F3&color=870c3f&bold=true`);

            return (
              <div 
                key={uId} 
                onClick={() => handleChatClick(chat)}
                className={`flex items-center gap-3 p-3 rounded-2xl cursor-pointer transition-all ${
                  isSelected 
                    ? 'bg-rose-50/70 border border-rose-200/80 shadow-xs ring-1 ring-[#E21E5B]/15' 
                    : 'hover:bg-slate-50/80 border border-transparent'
                }`}
              >
                <div className="relative flex-shrink-0 w-11 h-11 sm:w-12 sm:h-12">
                  <img 
                    src={pUrl} 
                    className="w-11 h-11 sm:w-12 sm:h-12 rounded-full object-cover object-top border border-slate-200 shadow-2xs flex-shrink-0" 
                    alt={fName}
                    onError={(e) => { 
                      const target = e.target as HTMLImageElement;
                      target.onerror = null;
                      target.src = DEFAULT_FEMALE_AVATAR; 
                    }}
                  />
                  {isUserOnline && (
                    <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-white rounded-full shadow-xs ring-1 ring-emerald-300 z-10" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 truncate">{fName}</h4>
                      {!isDeleted && !isDeactive && !isAdminBlocked && <ProfileStatusIcons profile={chat} size={15} />}
                    </div>
                    <span className="text-[10px] font-semibold text-slate-400 shrink-0 whitespace-nowrap ml-2">
                      {formatChatTime(lastTime)}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between mt-0.5 gap-3">
                    <p className={`text-xs truncate flex-1 min-w-0 max-w-[78%] pr-2 ${
                      isUserTyping
                        ? "text-[#E21E5B] font-bold animate-pulse"
                        : (isBlockedByMe || isBlockedByOther || isBlocked)
                          ? "text-rose-500 font-medium italic"
                          : unread > 0 ? "text-[#E21E5B] font-bold" : "text-slate-500 font-normal"
                    }`}>
                      {displayPreview}
                    </p>

                    {/* 🔓 UNBLOCK BUTTON */}
                    {isBlockedByMe && (
                      <button 
                        type="button"
                        onClick={(e) => handleUnblockUser(e, chat)}
                        className="text-[10px] font-bold text-[#E21E5B] bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2 py-0.5 rounded-full transition-all flex items-center gap-1 cursor-pointer shrink-0 shadow-2xs"
                      >
                        <UserX size={11} /> Unblock
                      </button>
                    )}

                    {unread > 0 && !isBlockedByMe && !isBlockedByOther && !isBlocked && (
                      <span className="bg-[#E21E5B] text-white text-[10px] font-bold h-4.5 min-w-[18px] px-1.5 rounded-full flex items-center justify-center shadow-xs shrink-0">
                        {unread > 9 ? '9+' : unread}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}

        {fetchingMore && (
          <div className="py-3 flex items-center justify-center gap-2 text-xs font-semibold text-slate-500 animate-in fade-in">
            <Loader2 size={16} className="animate-spin text-[#E21E5B]" />
            <span>Loading more conversations...</span>
          </div>
        )}
      </div>

      <SubscriptionModal
        isOpen={showVipModal}
        onClose={() => setShowVipModal(false)}
        title="VIP Membership Required"
        subtitle="Upgrade to VIP to start a new conversation. You can still reply to members who message you first."
      />
    </div>
  );
}
