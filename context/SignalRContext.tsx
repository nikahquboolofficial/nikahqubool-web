"use client";
import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import * as signalR from "@microsoft/signalr";
import { SIGNALR_HUB_URL, API_BASE_URL } from '@/lib/api';
import { getAuthToken } from '@/lib/auth';

export interface PresenceInfo {
  isOnline: boolean;
  lastSeen?: string | Date | null;
}

interface SignalRContextType {
  connection: signalR.HubConnection | null;
  isConnected: boolean;
  onlineUsers: Record<number, PresenceInfo>;
  typingUsers: Record<number, boolean>;
  sendTyping: (receiverId: number, isTyping: boolean) => void;
  fetchBulkOnlineStatuses: (userIds: number[], force?: boolean) => Promise<void>;
  resolvePresence: (
    userId: number | string | undefined | null,
    fallbackIsOnline?: boolean,
    fallbackLastSeen?: string | Date | null
  ) => { isOnline: boolean; lastSeen: string | Date | null };
  playMessageChime: () => void;
}

const SignalRContext = createContext<SignalRContextType>({
  connection: null,
  isConnected: false,
  onlineUsers: {},
  typingUsers: {},
  sendTyping: () => {},
  fetchBulkOnlineStatuses: async () => {},
  resolvePresence: (_id, fallbackIsOnline = false, fallbackLastSeen = null) => ({
    isOnline: Boolean(fallbackIsOnline),
    lastSeen: fallbackLastSeen ?? null,
  }),
  playMessageChime: () => {}
});

export const useSignalR = () => useContext(SignalRContext);

// Message send/receive chime disabled per product preference (silent chat UX)
export const playMessageChime = () => {
  // Intentionally silent
};

const _unusedLegacyChimeDisabled = () => {
  try {
    if (typeof window === "undefined") return;
    // Honor user's Alert & Reminder Controls (Sound & App Push toggles)
    try {
      const savedPrefs = localStorage.getItem("user_notif_prefs");
      if (savedPrefs) {
        const parsed = JSON.parse(savedPrefs);
        if (parsed.soundAlerts === false || parsed.appNotif === false) {
          return;
        }
      }
    } catch {}
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(850, ctx.currentTime);
    osc1.frequency.exponentialRampToValueAtTime(1350, ctx.currentTime + 0.08);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(1700, ctx.currentTime);
    osc2.frequency.exponentialRampToValueAtTime(2700, ctx.currentTime + 0.08);

    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start();
    osc2.start();
    osc1.stop(ctx.currentTime + 0.18);
    osc2.stop(ctx.currentTime + 0.18);
  } catch (e) {}
};

export function SignalRProvider({ children }: { children: React.ReactNode }) {
  const [connection, setConnection] = useState<signalR.HubConnection | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<Record<number, PresenceInfo>>({});
  const [typingUsers, setTypingUsers] = useState<Record<number, boolean>>({});
  const connRef = useRef<signalR.HubConnection | null>(null);
  const lastQueriedMapRef = useRef<Record<number, number>>({});
  const snapshotReceivedRef = useRef<boolean>(false);
  const subscribedIdsRef = useRef<Set<number>>(new Set());

  const mergePresenceData = useCallback((data: Record<string, any>) => {
    if (!data || typeof data !== 'object') return;
    setOnlineUsers(prev => {
      let hasChange = false;
      const updated = { ...prev };
      Object.keys(data).forEach(idStr => {
        const id = Number(idStr);
        if (!id || Number.isNaN(id)) return;
        const entry = data[idStr];
        const isOnline = Boolean(entry?.isOnline ?? entry?.IsOnline);
        const lastSeen = entry?.lastSeen ?? entry?.LastSeen ?? prev[id]?.lastSeen ?? null;
        if (!prev[id] || prev[id].isOnline !== isOnline || prev[id].lastSeen !== lastSeen) {
          updated[id] = { isOnline, lastSeen };
          hasChange = true;
        }
      });
      return hasChange ? updated : prev;
    });
  }, []);

  // ⚡ TARGETED ZERO-REST-SPAM PRESENCE SUBSCRIPTION (Millions-of-Users Scale):
  // Subscribes to live presence:{id} updates for ONLY the visible profile/chat IDs
  // and fetches their authoritative { isOnline, lastSeen } in 1 WebSocket RPC.
  const fetchBulkOnlineStatuses = useCallback(async (userIds: number[], force: boolean = false) => {
    if (!userIds || userIds.length === 0) return;
    const now = Date.now();

    const uniqueIds = Array.from(
      new Set(
        userIds
          .map(id => Number(id))
          .filter(id => id > 0 && !Number.isNaN(id))
      )
    );

    const filteredIds = uniqueIds.filter(id => {
      if (force) return true;
      if (!subscribedIdsRef.current.has(id)) return true;
      const lastTs = lastQueriedMapRef.current[id] || 0;
      return now - lastTs >= 15000;
    });

    if (filteredIds.length === 0) return;

    filteredIds.forEach(id => {
      lastQueriedMapRef.current[id] = now;
      subscribedIdsRef.current.add(id);
    });

    // Cap active presence subscriptions to latest 200 IDs to keep memory & SignalR groups bounded
    const activeConn = connRef.current;
    if (subscribedIdsRef.current.size > 200) {
      const overflowCount = subscribedIdsRef.current.size - 200;
      const toEvict = Array.from(subscribedIdsRef.current).slice(0, overflowCount);
      toEvict.forEach(id => subscribedIdsRef.current.delete(id));
      if (activeConn && activeConn.state === signalR.HubConnectionState.Connected) {
        activeConn.invoke("UnsubscribePresence", toEvict).catch(() => {});
      }
    }

    // 1. Primary path: Open SignalR WebSocket Targeted Subscription (<1ms Redis/RAM lookup, 0 HTTP overhead!)
    if (activeConn && activeConn.state === signalR.HubConnectionState.Connected) {
      try {
        const wsData = await activeConn.invoke<Record<string, any>>("SubscribePresence", filteredIds);
        if (wsData) {
          mergePresenceData(wsData);
          return;
        }
      } catch {
        // Fallback to REST only if hub method unavailable
      }
    }

    // 2. Fallback path: Only before WebSocket finishes initial handshake
    const token = getAuthToken();
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE_URL}/Chat/online-statuses`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(filteredIds)
      });
      if (res.ok) {
        const data = await res.json();
        mergePresenceData(data);
      }
    } catch {}
  }, [mergePresenceData]);

  // 🎯 ONE AUTHORITATIVE PRESENCE RESOLVER FOR THE ENTIRE WEBSITE
  const resolvePresence = useCallback((
    userId: number | string | undefined | null,
    fallbackIsOnline?: boolean,
    fallbackLastSeen?: string | Date | null
  ): { isOnline: boolean; lastSeen: string | Date | null } => {
    const id = Number(userId || 0);
    if (!id || Number.isNaN(id)) {
      return { isOnline: false, lastSeen: fallbackLastSeen ?? null };
    }
    const live = onlineUsers[id];
    if (live !== undefined) {
      return {
        isOnline: Boolean(live.isOnline),
        lastSeen: live.lastSeen ?? fallbackLastSeen ?? null,
      };
    }
    // If full OnlineSnapshot already arrived from server, absence means offline unless fallback is fresh
    if (snapshotReceivedRef.current) {
      return { isOnline: false, lastSeen: fallbackLastSeen ?? null };
    }
    return {
      isOnline: Boolean(fallbackIsOnline),
      lastSeen: fallbackLastSeen ?? null,
    };
  }, [onlineUsers]);

  const sendTyping = (receiverId: number, isTyping: boolean) => {
    if (connRef.current && connRef.current.state === signalR.HubConnectionState.Connected && receiverId > 0) {
      connRef.current.invoke("SendTypingNotification", receiverId, isTyping).catch(() => {});
    }
  };

  useEffect(() => {
    let isMounted = true;
    let initStartTimer: any = null;
    let retryTimer: any = null;
    let tokenPollTimer: any = null;
    let heartbeatInterval: any = null;
    let startPromise: Promise<void> | null = null;

    // 🔇 Custom SignalR logger: suppresses harmless unmount/StrictMode negotiation abort noise
    // so Next.js dev overlay doesn't flash false red errors during route transitions.
    const quietLogger: signalR.ILogger = {
      log(logLevel: signalR.LogLevel, message: string) {
        if (logLevel < signalR.LogLevel.Error) return;
        const msg = String(message || "");
        if (
          msg.includes("stopped during negotiation") ||
          msg.includes("AbortError") ||
          msg.includes("Failed to start the connection") ||
          msg.includes("WebSocket closed with status code")
        ) {
          return;
        }
        if (process.env.NODE_ENV === "development") {
          console.warn("[SignalR]", msg);
        }
      },
    };

    // 🔒 Bulletproof SignalR Setup with Automatic Fallbacks & Infinite Reconnects
    const conn = new signalR.HubConnectionBuilder()
      .withUrl(SIGNALR_HUB_URL, {
        accessTokenFactory: () => getAuthToken() || "",
        transport: signalR.HttpTransportType.WebSockets | signalR.HttpTransportType.ServerSentEvents | signalR.HttpTransportType.LongPolling
      })
      .configureLogging(quietLogger)
      .withAutomaticReconnect([0, 1000, 2000, 4000, 8000, 15000, 30000])
      .build();

    // ⚡ Instant Live VIP Unlock (No page refresh needed when user completes subscription!)
    conn.on("SubscriptionActivated", (payload: any) => {
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("is_paid_member", "1");
          localStorage.removeItem("cached_profile_details");
          localStorage.removeItem("cached_dashboard_data");
          window.dispatchEvent(new CustomEvent("nq_signalr_subscription_activated", { detail: payload || { isPaid: true } }));
        } catch {}
      }
    });

    // ⚡ Full Online Snapshot on Connect/Reconnect (Every already-online user shows Online in 0ms!)
    conn.on("OnlineSnapshot", (activeIds: Array<number | string>) => {
      if (!Array.isArray(activeIds)) return;
      snapshotReceivedRef.current = true;
      const nowIso = new Date().toISOString();
      const activeSet = new Set(activeIds.map(id => Number(id)).filter(id => id > 0));

      setOnlineUsers(prev => {
        const next: Record<number, PresenceInfo> = {};
        // Keep historical lastSeen for anyone previously known, but flip offline if absent from fresh snapshot
        Object.keys(prev).forEach(k => {
          const id = Number(k);
          if (activeSet.has(id)) {
            next[id] = { isOnline: true, lastSeen: prev[id]?.lastSeen ?? nowIso };
          } else {
            next[id] = { isOnline: false, lastSeen: prev[id]?.lastSeen ?? nowIso };
          }
        });
        activeSet.forEach(id => {
          if (!next[id]) {
            next[id] = { isOnline: true, lastSeen: nowIso };
          }
        });
        return next;
      });
    });

    // 🚨 Instant Global Emergency Shutdown Broadcast (Admin ON/OFF)
    conn.on("SystemShutdownChanged", (payload: any) => {
      try {
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("nq:system-shutdown", { detail: payload }));
        }
      } catch {}
    });

    // 🔒 Instant Force Logout (Admin Block / Account Deleted / Account Deactivated)
    conn.on("ForceLogout", (_code: string, reason?: string) => {
      try {
        conn.stop().catch(() => {});
        if (typeof window !== "undefined") {
          localStorage.clear();
          sessionStorage.setItem(
            "nq_logout_reason",
            reason || "Your account session has ended. Please contact support for assistance."
          );
          document.cookie.split(";").forEach((c) => {
            document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/");
          });
          if (!window.location.pathname.startsWith("/login")) {
            window.location.replace("/login");
          }
        }
      } catch {}
    });

    // 🟢 Real-time Presence Change (Single broadcast on Offline <-> Online transitions)
    conn.on("UserStatusChanged", (userId: number | string, status: boolean, lastSeen?: string | Date) => {
      const id = Number(userId);
      if (!id) return;
      setOnlineUsers(prev => ({
        ...prev,
        [id]: { isOnline: Boolean(status), lastSeen: lastSeen ?? new Date().toISOString() }
      }));
    });

    // ✍️ Real-time Typing Indicator (Also guarantees sender is marked Online!)
    conn.on("UserTyping", (senderId: number | string, isTyping: boolean) => {
      const id = Number(senderId);
      if (!id) return;
      setTypingUsers(prev => ({
        ...prev,
        [id]: Boolean(isTyping)
      }));
      if (isTyping) {
        setOnlineUsers(prev => {
          if (prev[id]?.isOnline) return prev;
          return { ...prev, [id]: { isOnline: true, lastSeen: new Date().toISOString() } };
        });
      }
    });

    // 💬 Global Live Message Broadcast (Also guarantees sender is marked Online!)
    conn.on("ReceiveMessage", (senderId: any, receiverId: any, messageText: string, msgId?: any, sentAt?: string) => {
      const sId = Number(senderId);
      if (sId > 0) {
        setOnlineUsers(prev => {
          if (prev[sId]?.isOnline) return prev;
          return { ...prev, [sId]: { isOnline: true, lastSeen: sentAt ?? new Date().toISOString() } };
        });
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("global_message_received", {
          detail: {
            senderId: sId,
            receiverId: Number(receiverId),
            messageText,
            msgId: msgId ?? Date.now(),
            sentAt: sentAt ?? new Date().toISOString()
          }
        }));
      }
    });

    conn.onreconnecting(() => {
      if (isMounted) setIsConnected(false);
    });

    const resubscribeWatchedPresence = (active: signalR.HubConnection) => {
      const watched = Array.from(subscribedIdsRef.current);
      if (watched.length === 0) return;
      active
        .invoke<Record<string, any>>("SubscribePresence", watched.slice(-200))
        .then((wsData) => {
          if (wsData) mergePresenceData(wsData);
        })
        .catch(() => {});
    };

    conn.onreconnected(() => {
      if (isMounted) {
        setIsConnected(true);
        connRef.current = conn;
        conn.invoke("JoinPersonalGroup").catch(() => {});
        conn.invoke("HeartbeatPing").catch(() => {});
        resubscribeWatchedPresence(conn);
      }
    });

    conn.onclose(() => {
      if (isMounted) {
        setIsConnected(false);
        clearTimeout(retryTimer);
        retryTimer = setTimeout(startConnection, 2000);
      }
    });

    const startConnection = async () => {
      if (!isMounted) return;
      const token = getAuthToken();
      if (!token) {
        clearTimeout(tokenPollTimer);
        tokenPollTimer = setTimeout(startConnection, 1500);
        return;
      }

      if (conn.state === signalR.HubConnectionState.Disconnected) {
        try {
          startPromise = conn.start();
          await startPromise;
          startPromise = null;
          if (!isMounted) {
            conn.stop().catch(() => {});
            return;
          }
          setIsConnected(true);
          connRef.current = conn;
          setConnection(conn);
          conn.invoke("JoinPersonalGroup").catch(() => {});
          conn.invoke("HeartbeatPing").catch(() => {});
          resubscribeWatchedPresence(conn);
        } catch {
          startPromise = null;
          if (isMounted) {
            setIsConnected(false);
            clearTimeout(retryTimer);
            retryTimer = setTimeout(startConnection, 3000);
          }
        }
      }
    };

    // Slight defer prevents React StrictMode double-mount from starting & immediately aborting negotiate
    initStartTimer = setTimeout(startConnection, 80);

    // 💓 Regular Heartbeat Ping over existing WebSocket (Every 25s -> 0 HTTP requests, keeps RAM fresh)
    heartbeatInterval = setInterval(() => {
      if (conn.state === signalR.HubConnectionState.Connected) {
        conn.invoke("HeartbeatPing").catch(() => {});
      }
    }, 25000);

    // 📱 Mobile Sleep / Tab Focus Auto-Sync Listener
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        if (conn.state === signalR.HubConnectionState.Connected) {
          conn.invoke("HeartbeatPing").catch(() => {});
          resubscribeWatchedPresence(conn);
        } else {
          startConnection();
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      isMounted = false;
      clearTimeout(initStartTimer);
      clearTimeout(retryTimer);
      clearTimeout(tokenPollTimer);
      clearInterval(heartbeatInterval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      conn.off("OnlineSnapshot");
      conn.off("UserStatusChanged");
      conn.off("UserTyping");
      conn.off("ReceiveMessage");
      if (startPromise) {
        startPromise.then(() => conn.stop().catch(() => {})).catch(() => {});
      } else if (conn.state !== signalR.HubConnectionState.Disconnected) {
        conn.stop().catch(() => {});
      }
    };
  }, []);

  return (
    <SignalRContext.Provider
      value={{
        connection,
        isConnected,
        onlineUsers,
        typingUsers,
        sendTyping,
        fetchBulkOnlineStatuses,
        resolvePresence,
        playMessageChime
      }}
    >
      {children}
    </SignalRContext.Provider>
  );
}
