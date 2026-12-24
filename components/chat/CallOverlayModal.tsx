"use client";

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  PhoneOff,
  Mic,
  MicOff,
  Video,
  VideoOff,
  SwitchCamera,
  ShieldCheck,
  Clock,
  Wifi,
} from 'lucide-react';
import { toast } from 'sonner';
import { useSignalR } from '@/context/SignalRContext';
import { getAuthToken } from '@/lib/auth';
import { endCallApi, fetchPendingIncomingCallApi, initiateCallApi, type CallType } from '@/lib/callApi';
import { getOptimizedImageUrl } from '@/lib/imageUtils';

interface ActiveCallSession {
  roomId: string;
  peerUserId: number;
  peerName: string;
  peerPhoto: string;
  callType: CallType;
  direction: 'OUTGOING' | 'INCOMING';
  status: 'RINGING' | 'CONNECTING' | 'CONNECTED';
  maxAllowedSeconds: number;
  agoraAppId: string;
  agoraChannel: string;
  agoraToken: string;
  agoraUid: number;
}

export function triggerOutgoingCall(detail: {
  targetUserId: number;
  targetName: string;
  targetPhoto?: string;
  callType?: CallType;
}) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('nq:start-call', { detail: { ...detail, callType: 'VIDEO' } }));
  }
}

export default function CallOverlayModal() {
  const { connection } = useSignalR();
  const [session, setSession] = useState<ActiveCallSession | null>(null);
  const [micMuted, setMicMuted] = useState(false);
  const [videoOff, setVideoOff] = useState(false);
  const [hasLocalVideo, setHasLocalVideo] = useState(false);
  const [hasRemoteVideo, setHasRemoteVideo] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  const agoraClientRef = useRef<any>(null);
  const localAudioTrackRef = useRef<any>(null);
  const localVideoTrackRef = useRef<any>(null);
  const remoteVideoTrackRef = useRef<any>(null);
  const localVideoContainerRef = useRef<HTMLDivElement | null>(null);
  const remoteVideoContainerRef = useRef<HTMLDivElement | null>(null);
  const camerasRef = useRef<MediaDeviceInfo[]>([]);
  const cameraIdxRef = useRef<number>(0);

  const sessionRef = useRef<ActiveCallSession | null>(null);
  const handledRoomsRef = useRef<Set<string>>(new Set());
  const elapsedRef = useRef<number>(0);
  const ringTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ringIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const endingRef = useRef<boolean>(false);

  const stopWebRingtone = useCallback(() => {
    if (ringIntervalRef.current) {
      clearInterval(ringIntervalRef.current);
      ringIntervalRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        audioCtxRef.current.close();
      } catch {}
      audioCtxRef.current = null;
    }
  }, []);

  const startWebRingtone = useCallback(
    (mode: 'INCOMING' | 'OUTGOING') => {
      stopWebRingtone();
      if (typeof window === 'undefined') return;
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;

      const playBurst = () => {
        try {
          const ctx = audioCtxRef.current || new AudioCtx();
          audioCtxRef.current = ctx;
          if (ctx.state === 'suspended') {
            ctx.resume().catch(() => {});
          }
          const now = ctx.currentTime;
          if (mode === 'INCOMING') {
            const freqs = [523.25, 659.25, 783.99, 659.25];
            freqs.forEach((f, idx) => {
              const osc = ctx.createOscillator();
              const gain = ctx.createGain();
              osc.type = 'sine';
              osc.frequency.setValueAtTime(f, now + idx * 0.16);
              gain.gain.setValueAtTime(0.0001, now + idx * 0.16);
              gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.16 + 0.03);
              gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.16 + 0.15);
              osc.connect(gain);
              gain.connect(ctx.destination);
              osc.start(now + idx * 0.16);
              osc.stop(now + idx * 0.16 + 0.16);
            });
          } else {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(440, now);
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.exponentialRampToValueAtTime(0.07, now + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.75);
          }
        } catch {}
      };

      playBurst();
      ringIntervalRef.current = setInterval(playBurst, mode === 'INCOMING' ? 2000 : 2800);
    },
    [stopWebRingtone]
  );

  useEffect(() => {
    if (session && session.status === 'RINGING') {
      startWebRingtone(session.direction);
    } else {
      stopWebRingtone();
    }
    return () => stopWebRingtone();
  }, [session?.status, session?.direction, startWebRingtone, stopWebRingtone]);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    elapsedRef.current = elapsedSec;
  }, [elapsedSec]);

  // 🎥 ALWAYS keep Local PiP Video smoothly attached whenever container mounts or camera unmutes
  useEffect(() => {
    if (!session || videoOff || !hasLocalVideo) return;
    const track = localVideoTrackRef.current;
    const container = localVideoContainerRef.current;
    if (track && container) {
      try {
        track.play(container, { fit: 'cover' });
      } catch {}
    }
  }, [session?.roomId, session?.status, videoOff, hasLocalVideo]);

  // 🎥 ALWAYS keep Remote Fullscreen Video smoothly attached on any React state update
  useEffect(() => {
    if (!session || !hasRemoteVideo) return;
    const track = remoteVideoTrackRef.current;
    const container = remoteVideoContainerRef.current;
    if (track && container) {
      try {
        track.play(container, { fit: 'cover' });
      } catch {}
    }
  }, [session?.roomId, session?.status, hasRemoteVideo]);

  const cleanupMedia = useCallback(async () => {
    if (ringTimeoutRef.current) {
      clearTimeout(ringTimeoutRef.current);
      ringTimeoutRef.current = null;
    }

    remoteVideoTrackRef.current = null;

    try {
      if (localAudioTrackRef.current) {
        localAudioTrackRef.current.stop();
        localAudioTrackRef.current.close();
        localAudioTrackRef.current = null;
      }
    } catch {}

    try {
      if (localVideoTrackRef.current) {
        localVideoTrackRef.current.stop();
        localVideoTrackRef.current.close();
        localVideoTrackRef.current = null;
      }
    } catch {}

    try {
      if (agoraClientRef.current) {
        agoraClientRef.current.removeAllListeners();
        await agoraClientRef.current.leave();
        agoraClientRef.current = null;
      }
    } catch {}

    setSession(null);
    setElapsedSec(0);
    setMicMuted(false);
    setVideoOff(false);
    setHasLocalVideo(false);
    setHasRemoteVideo(false);
    setIsReconnecting(false);
    endingRef.current = false;
  }, []);

  const notifyChatInstantRefresh = useCallback((peerUserId: number) => {
    if (typeof window === 'undefined') return;
    try {
      window.dispatchEvent(new Event('refresh_inbox_list'));
      window.dispatchEvent(new CustomEvent('nq:call-ended-refresh', { detail: { peerUserId } }));
    } catch {}
  }, []);

  const finalizeCall = useCallback(
    async (status: 'ENDED' | 'MISSED' | 'DECLINED' | 'FAILED', reason: string) => {
      if (endingRef.current) return;
      endingRef.current = true;
      const cur = sessionRef.current;
      const dur = elapsedRef.current;
      await cleanupMedia();
      if (!cur) return;
      const token = getAuthToken();
      if (token) {
        await endCallApi(cur.roomId, status, dur, reason, token);
      }
      notifyChatInstantRefresh(cur.peerUserId);
    },
    [cleanupMedia, notifyChatInstantRefresh]
  );

  const joinAgoraChannel = useCallback(
    async (sess: ActiveCallSession, startVideoMuted: boolean) => {
      const AgoraRTC = (await import('agora-rtc-sdk-ng')).default;
      AgoraRTC.setLogLevel(3);

      const client = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });
      agoraClientRef.current = client;

      // Enable adaptive dual-stream for rock-solid 4G/WiFi stability
      try {
        await client.enableDualStream();
      } catch {}

      client.on('connection-state-change', (curState: string) => {
        if (curState === 'RECONNECTING') {
          setIsReconnecting(true);
        } else if (curState === 'CONNECTED') {
          setIsReconnecting(false);
        }
      });

      client.on('user-joined', () => {
        if (ringTimeoutRef.current) {
          clearTimeout(ringTimeoutRef.current);
          ringTimeoutRef.current = null;
        }
        setSession((prev) => (prev ? { ...prev, status: 'CONNECTED' } : prev));
      });

      client.on('user-published', async (remoteUser: any, mediaType: 'audio' | 'video') => {
        try {
          await client.subscribe(remoteUser, mediaType);
          if (ringTimeoutRef.current) {
            clearTimeout(ringTimeoutRef.current);
            ringTimeoutRef.current = null;
          }
          setSession((prev) => (prev ? { ...prev, status: 'CONNECTED' } : prev));

          if (mediaType === 'audio') {
            remoteUser.audioTrack?.play();
          }
          if (mediaType === 'video') {
            remoteVideoTrackRef.current = remoteUser.videoTrack;
            setHasRemoteVideo(true);
            requestAnimationFrame(() => {
              if (remoteVideoContainerRef.current && remoteUser.videoTrack) {
                try {
                  remoteUser.videoTrack.play(remoteVideoContainerRef.current, { fit: 'cover' });
                } catch {}
              }
            });
          }
        } catch {}
      });

      client.on('user-unpublished', (_remoteUser: any, mediaType: 'audio' | 'video') => {
        if (mediaType === 'video') {
          remoteVideoTrackRef.current = null;
          setHasRemoteVideo(false);
        }
      });

      client.on('user-left', () => {
        finalizeCall('ENDED', 'PEER_LEFT');
      });

      await client.join(
        sess.agoraAppId,
        sess.agoraChannel,
        sess.agoraToken || null,
        sess.agoraUid
      );

      // Acquire mic & camera in parallel for instant startup
      try {
        camerasRef.current = await AgoraRTC.getCameras();
        cameraIdxRef.current = 0;
      } catch {
        camerasRef.current = [];
      }

      const [audioTrack, videoTrack] = await AgoraRTC.createMicrophoneAndCameraTracks(
        { AEC: true, ANS: true, AGC: true },
        {
          encoderConfig: {
            width: { ideal: 640, max: 1280 },
            height: { ideal: 480, max: 720 },
            frameRate: 24,
            bitrateMax: 900,
          },
          optimizationMode: 'motion',
        }
      );

      localAudioTrackRef.current = audioTrack;
      localVideoTrackRef.current = videoTrack;
      setHasLocalVideo(true);

      // ⚡ Publish BOTH tracks warm & use setMuted() for instant <20ms camera toggle (zero camera re-init delay!)
      await client.publish([audioTrack, videoTrack]);

      if (startVideoMuted) {
        await videoTrack.setMuted(true);
        setVideoOff(true);
      } else {
        setVideoOff(false);
        requestAnimationFrame(() => {
          if (localVideoContainerRef.current) {
            try {
              videoTrack.play(localVideoContainerRef.current, { fit: 'cover' });
            } catch {}
          }
        });
      }
    },
    [finalizeCall]
  );

  // Start Outgoing Video Call via CustomEvent
  useEffect(() => {
    const onStartCall = async (ev: Event) => {
      const custom = ev as CustomEvent<{
        targetUserId: number;
        targetName: string;
        targetPhoto?: string;
        callType?: CallType;
      }>;
      const { targetUserId, targetName, targetPhoto } = custom.detail || {};
      if (!targetUserId || sessionRef.current) return;

      const token = getAuthToken();
      if (!token) {
        toast.error('Please login again to place a video call.');
        return;
      }

      const initRes = await initiateCallApi(targetUserId, 'VIDEO', token);
      if (!initRes?.success) {
        toast.error(initRes?.message || 'Unable to start video call.');
        return;
      }

      if (!initRes.agoraAppId || !initRes.agoraChannel) {
        toast.error('Video calling service unavailable. Please try again.');
        return;
      }

      const newSession: ActiveCallSession = {
        roomId: initRes.roomId,
        peerUserId: targetUserId,
        peerName: targetName || 'Member',
        peerPhoto: targetPhoto || '',
        callType: 'VIDEO',
        direction: 'OUTGOING',
        status: 'RINGING',
        maxAllowedSeconds: Number(initRes.maxAllowedSeconds || 900),
        agoraAppId: initRes.agoraAppId,
        agoraChannel: initRes.agoraChannel,
        agoraToken: initRes.agoraToken || '',
        agoraUid: Number(initRes.agoraUid || 0),
      };

      setSession(newSession);
      setVideoOff(false);

      try {
        await joinAgoraChannel(newSession, false);

        ringTimeoutRef.current = setTimeout(() => {
          if (sessionRef.current?.status === 'RINGING') {
            toast.info('No answer. Video call ended.');
            finalizeCall('MISSED', 'NO_ANSWER');
          }
        }, 40000);
      } catch {
        toast.error('Camera & Microphone permission is required for video calls.');
        await endCallApi(initRes.roomId, 'FAILED', 0, 'MEDIA_PERMISSION_DENIED', token);
        await cleanupMedia();
        notifyChatInstantRefresh(targetUserId);
      }
    };

    window.addEventListener('nq:start-call', onStartCall);
    return () => window.removeEventListener('nq:start-call', onStartCall);
  }, [joinAgoraChannel, finalizeCall, cleanupMedia, notifyChatInstantRefresh]);

  // Accept Incoming Video Call (Parda privacy: receiver joins with Camera muted by default, 1-tap instant unmute!)
  const handleAcceptIncoming = async () => {
    const cur = sessionRef.current;
    if (!cur) return;

    setSession((prev) => (prev ? { ...prev, status: 'CONNECTING' } : prev));
    try {
      if (connection) {
        connection.invoke('SendCallAction', cur.peerUserId, cur.roomId, 'ACCEPTED').catch(() => {});
      }
      await joinAgoraChannel(cur, true);
      setSession((prev) => (prev ? { ...prev, status: 'CONNECTED' } : prev));
    } catch {
      toast.error('Camera / Microphone permission denied.');
      finalizeCall('FAILED', 'MEDIA_DENIED');
    }
  };

  // SignalR Call Listeners
  useEffect(() => {
    if (!connection) return;

    const onIncomingCall = (payload: any) => {
      if (sessionRef.current) return;
      const rId = String(payload?.roomId ?? payload?.RoomId ?? '');
      if (!rId || handledRoomsRef.current.has(rId)) return;
      handledRoomsRef.current.add(rId);
      const incoming: ActiveCallSession = {
        roomId: rId,
        peerUserId: Number(payload.callerId ?? payload.CallerId ?? 0),
        peerName: payload.callerName || payload.CallerName || 'Member',
        peerPhoto: payload.callerPhoto || payload.CallerPhoto || '',
        callType: 'VIDEO',
        direction: 'INCOMING',
        status: 'RINGING',
        maxAllowedSeconds: Number(payload.maxAllowedSeconds ?? payload.MaxAllowedSeconds ?? 900),
        agoraAppId: payload.agoraAppId || payload.AgoraAppId || '',
        agoraChannel: payload.agoraChannel || payload.AgoraChannel || rId,
        agoraToken: payload.agoraToken || payload.AgoraToken || '',
        agoraUid: Number(payload.agoraUid ?? payload.AgoraUid ?? 0),
      };
      setSession(incoming);
      try {
        if (typeof window !== 'undefined' && 'Notification' in window && document.visibilityState !== 'visible') {
          if (Notification.permission === 'granted') {
            const n = new Notification('📹 Incoming Video Call', {
              body: `${incoming.peerName} is calling you on Nikah Qubool — Click to answer!`,
              requireInteraction: true,
            });
            n.onclick = () => {
              window.focus();
              n.close();
            };
          }
        }
      } catch {}
      ringTimeoutRef.current = setTimeout(() => {
        if (sessionRef.current?.status === 'RINGING') {
          const peerId = sessionRef.current.peerUserId;
          cleanupMedia();
          notifyChatInstantRefresh(peerId);
        }
      }, 42000);
    };

    const checkPendingCall = async () => {
      if (sessionRef.current) return;
      const token = getAuthToken();
      if (!token) return;
      const res = await fetchPendingIncomingCallApi(token);
      if (res?.success && res?.hasIncoming && res?.roomId) {
        onIncomingCall(res);
      }
    };

    const onFocusCheck = () => {
      if (document.visibilityState === 'visible') checkPendingCall();
    };
    const pendingInterval = setInterval(checkPendingCall, 4000);
    document.addEventListener('visibilitychange', onFocusCheck);
    window.addEventListener('focus', checkPendingCall);

    const onCallAction = (payload: any) => {
      if (!sessionRef.current || sessionRef.current.roomId !== payload?.roomId) return;
      if (payload?.action === 'ACCEPTED') {
        if (ringTimeoutRef.current) {
          clearTimeout(ringTimeoutRef.current);
          ringTimeoutRef.current = null;
        }
        setSession((prev) => (prev ? { ...prev, status: 'CONNECTED' } : prev));
      }
    };

    const onCallEnded = (payload: any) => {
      if (sessionRef.current && (!payload?.roomId || sessionRef.current.roomId === payload.roomId)) {
        const peerId = sessionRef.current.peerUserId;
        toast.info(payload?.status === 'DECLINED' ? 'Video call declined.' : 'Video call ended.');
        cleanupMedia();
        notifyChatInstantRefresh(peerId);
      }
    };

    connection.on('IncomingCall', onIncomingCall);
    connection.on('CallAction', onCallAction);
    connection.on('CallEnded', onCallEnded);

    return () => {
      clearInterval(pendingInterval);
      document.removeEventListener('visibilitychange', onFocusCheck);
      window.removeEventListener('focus', checkPendingCall);
      connection.off('IncomingCall', onIncomingCall);
      connection.off('CallAction', onCallAction);
      connection.off('CallEnded', onCallEnded);
    };
  }, [connection, cleanupMedia, notifyChatInstantRefresh]);

  // Live Call Timer + Auto-Disconnect when Plan Quota / Max Call Limit Reached
  useEffect(() => {
    if (!session || session.status !== 'CONNECTED') return;
    const interval = setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1;
        const remaining = session.maxAllowedSeconds - next;
        if (remaining === 60) {
          toast.info('1 minute remaining in this video call.');
        }
        if (remaining <= 0) {
          toast.info('Video call limit reached. Disconnecting...');
          finalizeCall('ENDED', 'TIME_LIMIT_REACHED');
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [session, finalizeCall]);

  // ⚡ Instant <15ms Mic Mute
  const toggleMic = async () => {
    if (!localAudioTrackRef.current) return;
    const nextMuted = !micMuted;
    setMicMuted(nextMuted);
    try {
      await localAudioTrackRef.current.setMuted(nextMuted);
    } catch {
      await localAudioTrackRef.current.setEnabled(!nextMuted);
    }
  };

  // ⚡ Instant <20ms Camera Mute / Unmute (zero hardware teardown!)
  const toggleVideo = async () => {
    if (!localVideoTrackRef.current) return;
    const nextOff = !videoOff;
    setVideoOff(nextOff);
    try {
      await localVideoTrackRef.current.setMuted(nextOff);
    } catch {
      await localVideoTrackRef.current.setEnabled(!nextOff);
    }
    if (!nextOff && localVideoContainerRef.current) {
      requestAnimationFrame(() => {
        if (localVideoContainerRef.current && localVideoTrackRef.current) {
          try {
            localVideoTrackRef.current.play(localVideoContainerRef.current, { fit: 'cover' });
          } catch {}
        }
      });
    }
  };

  const switchCamera = async () => {
    if (!localVideoTrackRef.current) return;
    try {
      if (camerasRef.current.length < 2) {
        const AgoraRTC = (await import('agora-rtc-sdk-ng')).default;
        camerasRef.current = await AgoraRTC.getCameras();
      }
      if (camerasRef.current.length < 2) {
        toast.info('Only one camera detected on this device.');
        return;
      }
      cameraIdxRef.current = (cameraIdxRef.current + 1) % camerasRef.current.length;
      await localVideoTrackRef.current.setDevice(camerasRef.current[cameraIdxRef.current].deviceId);
    } catch {
      toast.error('Unable to switch camera on this device.');
    }
  };

  if (!session) return null;

  const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const ss = String(elapsedSec % 60).padStart(2, '0');
  const remainingSecs = Math.max(0, session.maxAllowedSeconds - elapsedSec);
  const peerImg = session.peerPhoto ? getOptimizedImageUrl(session.peerPhoto, session.peerUserId) : '';
  const showLocalPip = hasLocalVideo && !(session.direction === 'INCOMING' && session.status === 'RINGING');

  return (
    <div className="fixed inset-0 z-[10050] bg-[#090B10] text-white flex flex-col items-center justify-between p-4 sm:p-6 select-none overflow-hidden">
      {/* Subtle Ambient Backdrop when remote video is off/ringing */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#15101F] via-[#0D0E15] to-[#080A10] pointer-events-none" />

      {/* 🎥 Remote Fullscreen Video (Always mounted — zero detach flash!) */}
      <div
        ref={remoteVideoContainerRef}
        className={`absolute inset-0 w-full h-full transition-opacity duration-300 ${
          session.status === 'CONNECTED' && hasRemoteVideo ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Top & Bottom WhatsApp-style Cinematic Vignettes for crisp button contrast */}
      <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/75 via-black/30 to-transparent pointer-events-none z-10" />
      <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/85 via-black/40 to-transparent pointer-events-none z-10" />

      {/* Top Floating Glass Bar */}
      <div className="relative z-20 w-full max-w-lg flex items-center justify-between bg-black/45 backdrop-blur-xl border border-white/15 rounded-full px-4 py-2 shadow-lg">
        <div className="flex items-center gap-2 min-w-0">
          <ShieldCheck size={15} className="text-emerald-400 shrink-0" />
          <span className="text-xs font-bold text-white/95 truncate">
            {session.status === 'CONNECTED' && hasRemoteVideo ? session.peerName : 'Nikah Qubool HD Video'}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {isReconnecting && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10.5px] font-bold">
              <Wifi size={11} className="animate-pulse" /> Reconnecting
            </span>
          )}
          {session.status === 'CONNECTED' && (
            <div className={`flex items-center gap-1.5 text-xs font-mono font-bold px-2.5 py-0.5 rounded-full ${
              remainingSecs <= 60 ? 'bg-rose-500/25 text-rose-300' : 'bg-white/10 text-emerald-300'
            }`}>
              <Clock size={12} />
              <span>{mm}:{ss}</span>
            </div>
          )}
        </div>
      </div>

      {/* Center Avatar / Status (Shown while Ringing or Peer Camera Off) */}
      <div className="relative z-20 flex flex-col items-center text-center space-y-4 my-auto">
        {(session.status !== 'CONNECTED' || !hasRemoteVideo) && (
          <>
            <div className="relative">
              <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden border-[3px] border-white/25 shadow-[0_0_55px_rgba(226,30,91,0.38)] bg-slate-800 flex items-center justify-center">
                {peerImg ? (
                  <img src={peerImg} alt={session.peerName} className="w-full h-full object-cover object-top" />
                ) : (
                  <span className="text-4xl font-black text-rose-200">{session.peerName.charAt(0).toUpperCase()}</span>
                )}
              </div>
              {session.status === 'RINGING' && (
                <span className="absolute -inset-2 rounded-full border-2 border-emerald-400/60 animate-ping opacity-50" />
              )}
            </div>

            <div className="space-y-1">
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight drop-shadow-md">{session.peerName}</h2>
              <p className="text-xs sm:text-sm font-semibold text-white/80">
                {session.status === 'RINGING'
                  ? session.direction === 'INCOMING'
                    ? 'Incoming Video Call...'
                    : 'Ringing...'
                  : session.status === 'CONNECTING'
                    ? 'Connecting HD video...'
                    : `${session.peerName.split(' ')[0]}'s camera is off • ${mm}:${ss}`}
              </p>
            </div>
          </>
        )}
      </div>

      {/* 🎥 Local PiP Video (ALWAYS visible for Caller & Receiver once joined — mirrored like WhatsApp!) */}
      {showLocalPip && (
        <div className="absolute bottom-28 right-4 sm:right-6 z-30 w-28 h-40 sm:w-36 sm:h-52 rounded-2xl overflow-hidden border-2 border-white/30 shadow-[0_12px_36px_rgba(0,0,0,0.6)] bg-slate-900">
          <div
            ref={localVideoContainerRef}
            className={`w-full h-full scale-x-[-1] transition-opacity duration-150 ${videoOff ? 'opacity-0' : 'opacity-100'}`}
          />
          {videoOff && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/95 text-[10.5px] font-bold text-slate-300 gap-1.5">
              <VideoOff size={20} className="text-rose-400" />
              <span>Camera Off</span>
            </div>
          )}
        </div>
      )}

      {/* WhatsApp-Style Frosted Floating Bottom Control Dock */}
      <div className="relative z-30 w-full max-w-sm flex items-center justify-center gap-4 sm:gap-5 bg-[#12151E]/80 backdrop-blur-2xl border border-white/15 rounded-full px-6 py-3.5 shadow-[0_16px_44px_rgba(0,0,0,0.65)]">
        {session.direction === 'INCOMING' && session.status === 'RINGING' ? (
          <div className="flex items-center justify-center gap-14 py-1">
            <div className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={() => finalizeCall('DECLINED', 'USER_DECLINED')}
                className="w-16 h-16 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-[0_8px_24px_rgba(225,29,72,0.5)] active:scale-95 transition cursor-pointer"
                title="Decline"
              >
                <PhoneOff size={26} />
              </button>
              <span className="text-xs font-bold text-rose-200">Decline</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={handleAcceptIncoming}
                className="w-16 h-16 rounded-full bg-emerald-500 hover:bg-emerald-400 text-white flex items-center justify-center shadow-[0_8px_24px_rgba(16,185,129,0.55)] animate-pulse active:scale-95 transition cursor-pointer"
                title="Accept Video Call"
              >
                <Video size={26} />
              </button>
              <span className="text-xs font-extrabold text-emerald-300">Accept</span>
            </div>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={toggleMic}
              className={`w-12 h-12 rounded-full flex items-center justify-center transition active:scale-90 cursor-pointer ${
                micMuted ? 'bg-white text-slate-950 shadow-md' : 'bg-white/15 hover:bg-white/25 text-white'
              }`}
              title={micMuted ? 'Unmute Mic' : 'Mute Mic'}
            >
              {micMuted ? <MicOff size={20} /> : <Mic size={20} />}
            </button>

            <button
              type="button"
              onClick={toggleVideo}
              className={`w-12 h-12 rounded-full flex items-center justify-center transition active:scale-90 cursor-pointer ${
                videoOff ? 'bg-white text-slate-950 shadow-md' : 'bg-white/15 hover:bg-white/25 text-white'
              }`}
              title={videoOff ? 'Turn Camera On' : 'Turn Camera Off'}
            >
              {videoOff ? <VideoOff size={20} /> : <Video size={20} />}
            </button>

            <button
              type="button"
              onClick={switchCamera}
              className="w-12 h-12 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition active:scale-90 cursor-pointer"
              title="Flip Camera"
            >
              <SwitchCamera size={20} />
            </button>

            <button
              type="button"
              onClick={() => finalizeCall(session.status === 'CONNECTED' ? 'ENDED' : 'MISSED', 'USER_HANGUP')}
              className="w-14 h-14 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-[0_8px_24px_rgba(225,29,72,0.55)] active:scale-90 transition cursor-pointer"
              title="End Video Call"
            >
              <PhoneOff size={24} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
