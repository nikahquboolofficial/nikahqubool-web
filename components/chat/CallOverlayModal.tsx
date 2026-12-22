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
import { endCallApi, initiateCallApi, type CallType } from '@/lib/callApi';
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
}

const ICE_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
};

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
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [elapsedSec, setElapsedSec] = useState(0);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const pendingOfferRef = useRef<string | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const sessionRef = useRef<ActiveCallSession | null>(null);
  const elapsedRef = useRef<number>(0);
  const ringTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    elapsedRef.current = elapsedSec;
  }, [elapsedSec]);

  const cleanupMedia = useCallback(() => {
    if (ringTimeoutRef.current) {
      clearTimeout(ringTimeoutRef.current);
      ringTimeoutRef.current = null;
    }
    if (pcRef.current) {
      try {
        pcRef.current.onicecandidate = null;
        pcRef.current.ontrack = null;
        pcRef.current.close();
      } catch {}
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    remoteStreamRef.current = null;
    pendingOfferRef.current = null;
    pendingIceRef.current = [];
    setSession(null);
    setElapsedSec(0);
    setMicMuted(false);
    setVideoOff(false);
  }, []);

  const finalizeCall = useCallback(
    async (status: 'ENDED' | 'MISSED' | 'DECLINED' | 'FAILED', reason: string) => {
      const cur = sessionRef.current;
      const dur = elapsedRef.current;
      cleanupMedia();
      if (!cur) return;
      const token = getAuthToken();
      if (token) {
        await endCallApi(cur.roomId, status, dur, reason, token);
      }
    },
    [cleanupMedia]
  );

  const createPeerConnection = useCallback(
    (peerUserId: number, roomId: string) => {
      const pc = new RTCPeerConnection(ICE_CONFIG);
      pcRef.current = pc;

      pc.onicecandidate = (e) => {
        if (e.candidate && connection) {
          connection
            .invoke('SendIceCandidate', peerUserId, roomId, JSON.stringify(e.candidate.toJSON()))
            .catch(() => {});
        }
      };

      pc.ontrack = (e) => {
        const stream = e.streams[0];
        if (!stream) return;
        remoteStreamRef.current = stream;
        if (remoteVideoRef.current) remoteVideoRef.current.srcObject = stream;
        if (remoteAudioRef.current) remoteAudioRef.current.srcObject = stream;
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') {
          if (ringTimeoutRef.current) {
            clearTimeout(ringTimeoutRef.current);
            ringTimeoutRef.current = null;
          }
          setSession((prev) => (prev ? { ...prev, status: 'CONNECTED' } : prev));
        } else if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
          finalizeCall('ENDED', 'CONNECTION_CLOSED');
        }
      };

      return pc;
    },
    [connection, finalizeCall]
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

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: callType === 'VIDEO' ? { facingMode: 'user' } : false,
        });
        localStreamRef.current = stream;

        const newSession: ActiveCallSession = {
          roomId: initRes.roomId,
          peerUserId: targetUserId,
          peerName: targetName || 'Member',
          peerPhoto: targetPhoto || '',
          callType,
          direction: 'OUTGOING',
          status: 'RINGING',
          maxAllowedSeconds: Number(initRes.maxAllowedSeconds || 900),
        };
        setSession(newSession);
        setVideoOff(callType !== 'VIDEO');

        setTimeout(() => {
          if (localVideoRef.current) localVideoRef.current.srcObject = stream;
        }, 80);

        const pc = createPeerConnection(targetUserId, initRes.roomId);
        stream.getTracks().forEach((track) => pc.addTrack(track, stream));

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        if (connection) {
          await connection.invoke(
            'SendCallOffer',
            targetUserId,
            initRes.roomId,
            callType,
            JSON.stringify(offer)
          );
        }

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
        cleanupMedia();
      }
    };

    window.addEventListener('nq:start-call', onStartCall);
    return () => window.removeEventListener('nq:start-call', onStartCall);
  }, [connection, createPeerConnection, finalizeCall, cleanupMedia]);

  // Accept Incoming Call (Receiver joins with Camera OFF by default for Parda!)
  const handleAcceptIncoming = async () => {
    const cur = sessionRef.current;
    if (!cur || !connection) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: cur.callType === 'VIDEO' ? { facingMode: 'user' } : false,
      });
      // Parda privacy: start receiver video muted until they explicitly tap Camera ON
      if (cur.callType === 'VIDEO') {
        stream.getVideoTracks().forEach((t) => (t.enabled = false));
        setVideoOff(true);
      } else {
        setVideoOff(true);
      }
      localStreamRef.current = stream;

      setSession((prev) => (prev ? { ...prev, status: 'CONNECTING' } : prev));
      setTimeout(() => {
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      }, 80);

      const pc = createPeerConnection(cur.peerUserId, cur.roomId);
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      if (pendingOfferRef.current) {
        const offerDesc = JSON.parse(pendingOfferRef.current);
        await pc.setRemoteDescription(new RTCSessionDescription(offerDesc));
        for (const cand of pendingIceRef.current) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(cand));
          } catch {}
        }
        pendingIceRef.current = [];

        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await connection.invoke('SendCallAnswer', cur.peerUserId, cur.roomId, JSON.stringify(answer));
      }
    } catch {
      toast.error('Microphone/Camera permission denied.');
      finalizeCall('FAILED', 'MEDIA_DENIED');
    }
  };

  // SignalR Call Listeners
  useEffect(() => {
    if (!connection) return;

    const onIncomingCall = (payload: any) => {
      if (sessionRef.current) return; // Already busy
      const incoming: ActiveCallSession = {
        roomId: payload.roomId,
        peerUserId: Number(payload.callerId),
        peerName: payload.callerName || 'Member',
        peerPhoto: payload.callerPhoto || '',
        callType: payload.callType === 'VIDEO' ? 'VIDEO' : 'AUDIO',
        direction: 'INCOMING',
        status: 'RINGING',
        maxAllowedSeconds: Number(payload.maxAllowedSeconds || 900),
      };
      setSession(incoming);
      ringTimeoutRef.current = setTimeout(() => {
        if (sessionRef.current?.status === 'RINGING') {
          cleanupMedia();
        }
      }, 42000);
    };

    const onCallOffer = async (payload: any) => {
      pendingOfferRef.current = payload.sdp;
      // If user already tapped accept before offer arrived
      if (pcRef.current && sessionRef.current?.roomId === payload.roomId) {
        try {
          await pcRef.current.setRemoteDescription(new RTCSessionDescription(JSON.parse(payload.sdp)));
          const answer = await pcRef.current.createAnswer();
          await pcRef.current.setLocalDescription(answer);
          await connection.invoke('SendCallAnswer', Number(payload.fromUserId), payload.roomId, JSON.stringify(answer));
        } catch {}
      }
    };

    const onCallAnswer = async (payload: any) => {
      if (!pcRef.current || sessionRef.current?.roomId !== payload.roomId) return;
      try {
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(JSON.parse(payload.sdp)));
        for (const cand of pendingIceRef.current) {
          try {
            await pcRef.current.addIceCandidate(new RTCIceCandidate(cand));
          } catch {}
        }
        pendingIceRef.current = [];
        setSession((prev) => (prev ? { ...prev, status: 'CONNECTED' } : prev));
      } catch {}
    };

    const onIceCandidate = async (payload: any) => {
      try {
        const cand = JSON.parse(payload.candidate);
        if (pcRef.current && pcRef.current.remoteDescription) {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(cand));
        } else {
          pendingIceRef.current.push(cand);
        }
      } catch {}
    };

    const onCallEnded = (payload: any) => {
      if (sessionRef.current && (!payload?.roomId || sessionRef.current.roomId === payload.roomId)) {
        toast.info(payload?.status === 'DECLINED' ? 'Call declined.' : 'Call ended.');
        cleanupMedia();
      }
    };

    connection.on('IncomingCall', onIncomingCall);
    connection.on('CallOffer', onCallOffer);
    connection.on('CallAnswer', onCallAnswer);
    connection.on('CallIceCandidate', onIceCandidate);
    connection.on('CallEnded', onCallEnded);

    return () => {
      connection.off('IncomingCall', onIncomingCall);
      connection.off('CallOffer', onCallOffer);
      connection.off('CallAnswer', onCallAnswer);
      connection.off('CallIceCandidate', onIceCandidate);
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

  const toggleMic = () => {
    if (!localStreamRef.current) return;
    const nextMuted = !micMuted;
    localStreamRef.current.getAudioTracks().forEach((t) => (t.enabled = !nextMuted));
    setMicMuted(nextMuted);
  };

  const toggleVideo = () => {
    if (!localStreamRef.current || session?.callType !== 'VIDEO') return;
    const nextOff = !videoOff;
    localStreamRef.current.getVideoTracks().forEach((t) => (t.enabled = !nextOff));
    setVideoOff(nextOff);
  };

  const switchCamera = async () => {
    if (!localStreamRef.current || !pcRef.current || session?.callType !== 'VIDEO') return;
    const nextFacing = facingMode === 'user' ? 'environment' : 'user';
    try {
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: nextFacing },
        audio: false,
      });
      const newVideoTrack = newStream.getVideoTracks()[0];
      const sender = pcRef.current.getSenders().find((s) => s.track?.kind === 'video');
      if (sender && newVideoTrack) {
        await sender.replaceTrack(newVideoTrack);
        localStreamRef.current.getVideoTracks().forEach((t) => t.stop());
        const combined = new MediaStream([
          ...localStreamRef.current.getAudioTracks(),
          newVideoTrack,
        ]);
        localStreamRef.current = combined;
        if (localVideoRef.current) localVideoRef.current.srcObject = combined;
        setFacingMode(nextFacing);
        setVideoOff(false);
      }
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
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

      {/* Remote Fullscreen Video (when VIDEO & CONNECTED) */}
      {session.callType === 'VIDEO' && (
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
            session.status === 'CONNECTED' ? 'opacity-100' : 'opacity-20'
          }`}
        />
      )}

      {/* Top Gradient & VIP Header */}
      <div className="relative z-10 w-full max-w-lg flex items-center justify-between bg-black/35 backdrop-blur-md border border-white/10 rounded-full px-4 py-2">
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
        {(session.callType === 'AUDIO' || session.status !== 'CONNECTED') && (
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
                    : `${mm}:${ss} • Encrypted Call`}
              </p>
            </div>
          </>
        )}
      </div>

      {/* Local PiP Video */}
      {session.callType === 'VIDEO' && session.status !== 'RINGING' && (
        <div className="absolute bottom-28 right-5 z-20 w-28 h-40 sm:w-36 sm:h-52 rounded-2xl overflow-hidden border-2 border-white/30 shadow-2xl bg-slate-900">
          <video
            ref={localVideoRef}
            autoPlay
            muted
            playsInline
            className={`w-full h-full object-cover ${videoOff ? 'opacity-0' : 'opacity-100'}`}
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
          <>
            <button
              type="button"
              onClick={() => finalizeCall('DECLINED', 'USER_DECLINED')}
              className="w-16 h-16 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-lg active:scale-95 transition cursor-pointer"
              title="Decline"
            >
              <PhoneOff size={26} />
            </button>
            <button
              type="button"
              onClick={handleAcceptIncoming}
              className="w-16 h-16 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center shadow-lg animate-bounce active:scale-95 transition cursor-pointer"
              title="Accept Call"
            >
              {session.callType === 'VIDEO' ? <Video size={26} /> : <Phone size={26} />}
            </button>
          </>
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
