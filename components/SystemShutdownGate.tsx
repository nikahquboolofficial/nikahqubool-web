"use client";

import React, { useEffect, useState, useCallback } from 'react';
import { Wrench, RefreshCw } from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'https://api.nikahqubool.in/api';

interface ShutdownState {
  isShutdown: boolean;
  title: string;
  message: string;
  estimatedResume: string;
}

const DEFAULT_STATE: ShutdownState = {
  isShutdown: false,
  title: "We'll Be Back Shortly",
  message:
    'Nikah Qubool is currently undergoing an important system upgrade to keep your experience fast and 100% secure.',
  estimatedResume: 'Back online soon',
};

export default function SystemShutdownGate() {
  const [state, setState] = useState<ShutdownState>(DEFAULT_STATE);
  const [checking, setChecking] = useState(false);

  const checkStatus = useCallback(async (manual = false) => {
    if (manual) setChecking(true);
    try {
      const res = await fetch(`${API_BASE}/System/status`, {
        method: 'GET',
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = await res.json();
      setState({
        isShutdown: Boolean(data?.isShutdown),
        title: String(data?.title || DEFAULT_STATE.title),
        message: String(data?.message || DEFAULT_STATE.message),
        estimatedResume: String(data?.estimatedResume || DEFAULT_STATE.estimatedResume),
      });
    } catch {
      // Ignore transient network errors so offline users aren't falsely locked
    } finally {
      if (manual) setChecking(false);
    }
  }, []);

  useEffect(() => {
    checkStatus(false);

    // Poll every 12 seconds so even non-logged-in visitors lock/unlock promptly
    const timer = setInterval(() => checkStatus(false), 12000);

    // Instant <1s real-time SignalR push from SignalRContext
    const handleLiveEvent = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (!detail || typeof detail !== 'object') return;
      setState({
        isShutdown: Boolean(detail.isShutdown),
        title: String(detail.title || DEFAULT_STATE.title),
        message: String(detail.message || DEFAULT_STATE.message),
        estimatedResume: String(detail.estimatedResume || DEFAULT_STATE.estimatedResume),
      });
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') checkStatus(false);
    };

    window.addEventListener('nq:system-shutdown', handleLiveEvent as EventListener);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      clearInterval(timer);
      window.removeEventListener('nq:system-shutdown', handleLiveEvent as EventListener);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [checkStatus]);

  useEffect(() => {
    if (!state.isShutdown) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [state.isShutdown]);

  if (!state.isShutdown) return null;

  return (
    <div className="fixed inset-0 z-[2147483647] bg-white flex flex-col items-center justify-center overflow-hidden px-5 py-8 select-none">
      {/* Rose Sunburst Background Rays */}
      <div
        className="pointer-events-none absolute -top-[140px] left-1/2 -translate-x-1/2 w-[720px] h-[380px]"
        style={{
          background:
            'repeating-conic-gradient(from 0deg at 50% 60%, rgba(226,30,91,0.14) 0deg 10deg, rgba(255,255,255,0) 10deg 20deg)',
        }}
      />
      <div
        className="pointer-events-none absolute top-[180px] inset-x-0 h-28"
        style={{
          background: 'linear-gradient(to bottom, rgba(255,255,255,0), #FFFFFF 90%)',
        }}
      />

      <div className="relative z-10 w-full max-w-[420px] text-center">
        <div className="w-[84px] h-[84px] mx-auto mb-5 rounded-[28px] bg-gradient-to-br from-[#E21E5B] to-[#BE123C] text-white flex items-center justify-center border-4 border-white shadow-[0_18px_36px_rgba(226,30,91,0.32)]">
          <Wrench size={36} />
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFF1F5] border border-pink-200 text-[#BE123C] text-[11px] font-extrabold tracking-wide mb-3">
          <span className="w-2 h-2 rounded-full bg-[#E21E5B] animate-pulse" />
          <span>SYSTEM UPGRADE IN PROGRESS</span>
        </div>

        <h1 className="text-[24px] sm:text-[26px] font-extrabold text-slate-900 tracking-tight mb-2">
          {state.title}
        </h1>
        <p className="text-[13.5px] text-slate-500 leading-relaxed mb-6">
          {state.message}
        </p>

        <div className="bg-white rounded-[22px] border border-slate-100 shadow-[0_10px_30px_rgba(15,23,42,0.07)] p-4 sm:p-5 text-left space-y-2.5 mb-6">
          <div className="text-[13px] font-bold text-slate-900">
            🛡️ &nbsp;Your profile, chats &amp; VIP plan are 100% safe
          </div>
          <div className="text-[13px] font-bold text-slate-900">
            ⏳ &nbsp;Estimated resume: {state.estimatedResume}
          </div>
          <div className="text-[13px] font-bold text-slate-900">
            📩 &nbsp;Need help? support@nikahqubool.in
          </div>
        </div>

        <button
          type="button"
          onClick={() => checkStatus(true)}
          disabled={checking}
          className="w-full py-3.5 px-6 rounded-full bg-slate-900 hover:bg-slate-800 active:scale-[0.98] text-white font-extrabold text-[14px] shadow-[0_12px_24px_rgba(15,23,42,0.24)] flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-70"
        >
          <RefreshCw size={16} className={checking ? 'animate-spin' : ''} />
          <span>{checking ? 'Checking Status...' : 'Check Status Now'}</span>
        </button>
      </div>
    </div>
  );
}
