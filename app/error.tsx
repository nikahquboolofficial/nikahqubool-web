"use client";

import React, { useEffect, useState } from "react";
import { ShieldAlert, RefreshCw, Home } from "lucide-react";
import {
  isChunkLoadError,
  triggerSilentChunkReload,
} from "@/components/ChunkRecoveryGuard";

export default function GlobalErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [recovering, setRecovering] = useState(false);

  useEffect(() => {
    if (isChunkLoadError(error)) {
      setRecovering(true);
      const reloaded = triggerSilentChunkReload();
      if (reloaded) return;
      setRecovering(false);
    }
  }, [error]);

  if (recovering) {
    return (
      <div className="min-h-screen bg-[#FAF9FB] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-10 h-10 rounded-full border-[3px] border-rose-100 border-t-[#E11D48] animate-spin mb-4" />
        <p className="text-sm font-bold text-[#0F172A]">Refreshing latest update…</p>
        <p className="text-xs text-slate-500 mt-1">Just a moment</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9FB] flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-md bg-white border border-slate-200/80 rounded-3xl p-7 text-center space-y-5 shadow-[0_16px_44px_rgba(15,23,42,0.06)]">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-100 text-[#E11D48] flex items-center justify-center mx-auto">
          <ShieldAlert size={28} />
        </div>

        <div className="space-y-1.5">
          <h2 className="text-xl font-extrabold text-[#0F172A] tracking-tight">
            Page Refresh Needed
          </h2>
          <p className="text-xs font-medium text-slate-500 leading-relaxed max-w-xs mx-auto">
            A new update was just published or your connection hiccupped. Your account data is 100% safe.
          </p>
        </div>

        <div className="pt-1 flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (isChunkLoadError(error)) {
                window.location.reload();
              } else {
                reset();
              }
            }}
            className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#BE123C] hover:brightness-105 text-white font-bold text-xs tracking-wide shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95"
          >
            <RefreshCw size={14} />
            <span>Reload Page</span>
          </button>

          <button
            type="button"
            onClick={() => (window.location.href = "/dashboard")}
            className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200/80 text-slate-800 font-bold text-xs tracking-wide flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95"
          >
            <Home size={14} />
            <span>Go to Dashboard</span>
          </button>
        </div>
      </div>
    </div>
  );
}
