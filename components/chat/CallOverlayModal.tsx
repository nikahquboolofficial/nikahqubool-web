"use client";

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  Video,
  VideoOff,
  SwitchCamera,
  ShieldCheck,
  Clock,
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
  callType: CallType;
}) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('nq:start-call', { detail }));
  }
}

export default function CallOverlayModal() {
  const { connection } = useSignalR();
  const [session, setSession] = useState<ActiveCallSession | null>(null);
  const [micMuted, setMicMuted] = useState(false);
  const [videoOff, setVideoOff] = useState(false);
  const [hasRemoteVideo, setHasRemoteVideo] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  const agoraClientRef = useRef<any>(null);
  const localAudioTrackRef = useRef<any>(null);
  const localVideoTrackRef = useRef<any>(null);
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
            // Pleasant WhatsApp-style dual chime (C6 -> E6 -> G6)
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
            // Classic soft ringback tone ("trrring...")
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(440, now);
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.exponentialRampToValueAtTime(0.08, now + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.78);
          }
        } catch {}
      };

      playBurst();
      ringIntervalRef.current = setInterval(playBurst, mode === 'INCOMING' ? 2000 : 2800);
    },
    [stopWebRingtone]
  );

  // Play ringtone while RINGING, stop immediately when CONNECTED or ended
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

  const cleanupMedia = useCallback(async () => {
    if (ringTimeoutRef.current) {
      clearTimeout(ringTimeoutRef.current);
      ringTimeoutRef.current = null;
    }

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
    setHasRemoteVideo(false);
    endingRef.current = false;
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
    },
    [cleanupMedia]
  );

  const joinAgoraChannel = useCallback(
    async (sess: ActiveCallSession, startVideoMuted: boolean) => {
      const AgoraRTC = (await import('agora-rtc-sdk-ng')).default;
      AgoraRTC.setLogLevel(3);

      const client = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });
      agoraClientRef.current = client;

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
            setHasRemoteVideo(true);
            setTimeout(() => {
              if (remoteVideoContainerRef.current) {
                remoteUser.videoTrack?.play(remoteVideoContainerRef.current);
              }
            }, 60);
          }
        } catch {}
      });

      client.on('user-unpublished', (_remoteUser: any, mediaType: 'audio' | 'video') => {
        if (mediaType === 'video') {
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

      const audioTrack = await AgoraRTC.createMicrophoneAudioTrack();
      localAudioTrackRef.current = audioTrack;

      const tracksToPublish: any[] = [audioTrack];

      if (sess.callType === 'VIDEO') {
        try {
          camerasRef.current = await AgoraRTC.getCameras();
          cameraIdxRef.current = 0;
        } catch {
          camerasRef.current = [];
        }

        const videoTrack = await AgoraRTC.createCameraVideoTrack({
          encoderConfig: '720p_2',
        });
        localVideoTrackRef.current = videoTrack;

        if (startVideoMuted) {
          await videoTrack.setEnabled(false);
          setVideoOff(true);
        } else {
          setVideoOff(false);
          setTimeout(() => {
            if (localVideoContainerRef.current) {
              videoTrack.play(localVideoContainerRef.current);
            }
          }, 80);
        }
        tracksToPublish.push(videoTrack);
      } else {
        setVideoOff(true);
      }

      await client.publish(tracksToPublish);
    },
    [finalizeCall]
  );

  // Start Outgoing Call via CustomEvent
  useEffect(() => {
    const onStartCall = async (ev: Event) => {
      const custom = ev as CustomEvent<{
        targetUserId: number;
        targetName: string;
        targetPhoto?: string;
        callType: CallType;
      }>;
      const { targetUserId, targetName, targetPhoto, callType } = custom.detail || {};
      if (!targetUserId || sessionRef.current) return;

      const token = getAuthToken();
      if (!token) {
        toast.error('Please login again to place a call.');
        return;
      }

      const initRes = await initiateCallApi(targetUserId, callType, token);
      if (!initRes?.success) {
        toast.error(initRes?.message || 'Unable to start call.');
        return;
      }

      if (!initRes.agoraAppId || !initRes.agoraChannel) {
        toast.error('Calling service configuration unavailable. Please try again.');
        return;
      }

      const newSession: ActiveCallSession = {
        roomId: initRes.roomId,
        peerUserId: targetUserId,
        peerName: targetName || 'Member',
        peerPhoto: targetPhoto || '',
        callType,
        direction: 'OUTGOING',
        status: 'RINGING',
        maxAllowedSeconds: Number(initRes.maxAllowedSeconds || 900),
        agoraAppId: initRes.agoraAppId,
        agoraChannel: initRes.agoraChannel,
        agoraToken: initRes.agoraToken || '',
        agoraUid: Number(initRes.agoraUid || 0),
      };

      setSession(newSession);
      setVideoOff(callType !== 'VIDEO');

      try {
        await joinAgoraChannel(newSession, false);

        // Auto-miss after 40s if not answered
        ringTimeoutRef.current = setTimeout(() => {
          if (sessionRef.current?.status === 'RINGING') {
            toast.info('No answer. Call ended.');
            finalizeCall('MISSED', 'NO_ANSWER');
          }
        }, 40000);
      } catch {
        toast.error('Camera/Microphone permission is required to place a call.');
        await endCallApi(initRes.roomId, 'FAILED', 0, 'MEDIA_PERMISSION_DENIED', token);
        await cleanupMedia();
      }
    };

    window.addEventListener('nq:start-call', onStartCall);
    return () => window.removeEventListener('nq:start-call', onStartCall);
  }, [joinAgoraChannel, finalizeCall, cleanupMedia]);

  // Accept Incoming Call (Parda privacy: receiver joins with Camera OFF by default!)
  const handleAcceptIncoming = async () => {
    const cur = sessionRef.current;
    if (!cur) return;

    setSession((prev) => (prev ? { ...prev, status: 'CONNECTING' } : prev));
    try {
      if (connection) {
        connection.invoke('SendCallAction', cur.peerUserId, cur.roomId, 'ACCEPTED').catch(() => {});
      }
      await joinAgoraChannel(cur, cur.callType === 'VIDEO');
      setSession((prev) => (prev ? { ...prev, status: 'CONNECTED' } : prev));
    } catch {
      toast.error('Microphone/Camera permission denied.');
      finalizeCall('FAILED', 'MEDIA_DENIED');
    }
  };

  // SignalR Call Listeners (Incoming ring + instant Hangup/Decline)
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
        callType: String(payload.callType ?? payload.CallType ?? 'AUDIO').toUpperCase() === 'VIDEO' ? 'VIDEO' : 'AUDIO',
        direction: 'INCOMING',
        status: 'RINGING',
        maxAllowedSeconds: Number(payload.maxAllowedSeconds ?? payload.MaxAllowedSeconds ?? 900),
        agoraAppId: payload.agoraAppId || payload.AgoraAppId || '',
        agoraChannel: payload.agoraChannel || payload.AgoraChannel || rId,
        agoraToken: payload.agoraToken || payload.AgoraToken || '',
        agoraUid: Number(payload.agoraUid ?? payload.AgoraUid ?? 0),
      };
      setSession(incoming);
      // Fire Browser Desktop Notification if user is on another tab/minimized window
      try {
        if (typeof window !== 'undefined' && 'Notification' in window && document.visibilityState !== 'visible') {
          if (Notification.permission === 'granted') {
            const n = new Notification(
              `${incoming.callType === 'VIDEO' ? '📹 Incoming Video Call' : '📞 Incoming Audio Call'}`,
              {
                body: `${incoming.peerName} is calling you on Nikah Qubool — Click to answer!`,
                requireInteraction: true,
              }
            );
            n.onclick = () => {
              window.focus();
              n.close();
            };
          }
        }
      } catch {}
      ringTimeoutRef.current = setTimeout(() => {
        if (sessionRef.current?.status === 'RINGING') {
          cleanupMedia();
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
        toast.info(payload?.status === 'DECLINED' ? 'Call declined.' : 'Call ended.');
        cleanupMedia();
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
  }, [connection, cleanupMedia]);

  // Live Call Timer + Auto-Disconnect when Plan Quota / Max Call Limit Reached
  useEffect(() => {
    if (!session || session.status !== 'CONNECTED') return;
    const interval = setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1;
        const remaining = session.maxAllowedSeconds - next;
        if (remaining === 60) {
          toast.info('1 minute remaining in this call.');
        }
        if (remaining <= 0) {
          toast.info('Call limit reached. Disconnecting...');
          finalizeCall('ENDED', 'TIME_LIMIT_REACHED');
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [session, finalizeCall]);

  const toggleMic = async () => {
    if (!localAudioTrackRef.current) return;
    const nextMuted = !micMuted;
    await localAudioTrackRef.current.setEnabled(!nextMuted);
    setMicMuted(nextMuted);
  };

  const toggleVideo = async () => {
    if (!localVideoTrackRef.current || session?.callType !== 'VIDEO') return;
    const nextOff = !videoOff;
    await localVideoTrackRef.current.setEnabled(!nextOff);
    setVideoOff(nextOff);
    if (!nextOff && localVideoContainerRef.current) {
      setTimeout(() => {
        if (localVideoContainerRef.current) {
          localVideoTrackRef.current?.play(localVideoContainerRef.current);
        }
      }, 50);
    }
  };

  const switchCamera = async () => {
    if (!localVideoTrackRef.current || session?.callType !== 'VIDEO') return;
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
  const peerImg = session.peerPhoto ? getOptimizedImageUrl(session.peerPhoto, session.peerUserId) : '';

  return (
    <div className="fixed inset-0 z-[10050] bg-gradient-to-br from-[#0F0A14] via-[#1E0A19] to-[#0B1324] text-white flex flex-col items-center justify-between p-6 select-none">
      {/* Remote Fullscreen Video (Agora HD Video Container) */}
      {session.callType === 'VIDEO' && (
        <div
          ref={remoteVideoContainerRef}
          className={`absolute inset-0 w-full h-full transition-opacity duration-300 ${
            session.status === 'CONNECTED' && hasRemoteVideo ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        />
      )}

      {/* Top Gradient & VIP Header */}
      <div className="relative z-10 w-full max-w-lg flex items-center justify-between bg-black/40 backdrop-blur-md border border-white/15 rounded-full px-4 py-2">
        <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
          <ShieldCheck size={15} />
          <span>Nikah Qubool Private {session.callType === 'VIDEO' ? 'Video' : 'Audio'} Call</span>
        </div>
        {session.status === 'CONNECTED' && (
          <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-emerald-300">
            <Clock size={13} />
            <span>
              {mm}:{ss}
            </span>
          </div>
        )}
      </div>

      {/* Center Avatar / Status */}
      <div className="relative z-10 flex flex-col items-center text-center space-y-4 my-auto">
        {(session.callType === 'AUDIO' || session.status !== 'CONNECTED' || !hasRemoteVideo) && (
          <>
            <div className="relative">
              <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden border-4 border-rose-400/60 shadow-[0_0_50px_rgba(226,30,91,0.45)] bg-slate-800 flex items-center justify-center">
                {peerImg ? (
                  <img src={peerImg} alt={session.peerName} className="w-full h-full object-cover object-top" />
                ) : (
                  <span className="text-4xl font-black text-rose-200">{session.peerName.charAt(0).toUpperCase()}</span>
                )}
              </div>
              {session.status === 'RINGING' && (
                <span className="absolute inset-0 rounded-full border-2 border-rose-400 animate-ping opacity-50" />
              )}
            </div>

            <div className="space-y-1">
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight">{session.peerName}</h2>
              <p className="text-xs sm:text-sm font-semibold text-rose-200/90">
                {session.status === 'RINGING'
                  ? session.direction === 'INCOMING'
                    ? `Incoming ${session.callType === 'VIDEO' ? 'Video' : 'Audio'} Call...`
                    : 'Ringing...'
                  : session.status === 'CONNECTING'
                    ? 'Connecting securely...'
                    : `${mm}:${ss} • HD Encrypted Call`}
              </p>
            </div>
          </>
        )}
      </div>

      {/* Local PiP Video */}
      {session.callType === 'VIDEO' && session.status !== 'RINGING' && (
        <div className="absolute bottom-28 right-5 z-20 w-28 h-40 sm:w-36 sm:h-52 rounded-2xl overflow-hidden border-2 border-white/30 shadow-2xl bg-slate-900">
          <div
            ref={localVideoContainerRef}
            className={`w-full h-full ${videoOff ? 'opacity-0' : 'opacity-100'}`}
          />
          {videoOff && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/95 text-[10px] font-bold text-slate-300 gap-1">
              <VideoOff size={20} className="text-rose-400" />
              <span>Camera Off</span>
            </div>
          )}
        </div>
      )}

      {/* Bottom Controls */}
      <div className="relative z-20 w-full max-w-md flex items-center justify-center gap-4 sm:gap-5 bg-black/45 backdrop-blur-xl border border-white/15 rounded-full px-6 py-4 shadow-2xl">
        {session.direction === 'INCOMING' && session.status === 'RINGING' ? (
          <div className="flex items-center justify-center gap-12">
            <div className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={() => finalizeCall('DECLINED', 'USER_DECLINED')}
                className="w-16 h-16 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-lg active:scale-95 transition cursor-pointer"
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
                className="w-16 h-16 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center shadow-lg animate-bounce active:scale-95 transition cursor-pointer"
                title="Accept Call"
              >
                {session.callType === 'VIDEO' ? <Video size={26} /> : <Phone size={26} />}
              </button>
              <span className="text-xs font-extrabold text-emerald-300">Accept</span>
            </div>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={toggleMic}
              className={`w-12 h-12 rounded-full flex items-center justify-center transition cursor-pointer ${
                micMuted ? 'bg-white text-slate-900' : 'bg-white/15 hover:bg-white/25 text-white'
              }`}
              title={micMuted ? 'Unmute Mic' : 'Mute Mic'}
            >
              {micMuted ? <MicOff size={20} /> : <Mic size={20} />}
            </button>

            {session.callType === 'VIDEO' && (
              <>
                <button
                  type="button"
                  onClick={toggleVideo}
                  className={`w-12 h-12 rounded-full flex items-center justify-center transition cursor-pointer ${
                    videoOff ? 'bg-white text-slate-900' : 'bg-white/15 hover:bg-white/25 text-white'
                  }`}
                  title={videoOff ? 'Turn Camera On' : 'Turn Camera Off'}
                >
                  {videoOff ? <VideoOff size={20} /> : <Video size={20} />}
                </button>
                <button
                  type="button"
                  onClick={switchCamera}
                  className="w-12 h-12 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition cursor-pointer"
                  title="Switch Front / Back Camera"
                >
                  <SwitchCamera size={20} />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => finalizeCall(session.status === 'CONNECTED' ? 'ENDED' : 'MISSED', 'USER_HANGUP')}
              className="w-14 h-14 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-lg active:scale-95 transition cursor-pointer"
              title="End Call"
            >
              <PhoneOff size={24} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
