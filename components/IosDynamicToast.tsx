"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, AlertCircle, AlertTriangle, Info } from "lucide-react";

export type WebToastType = "success" | "error" | "warning" | "info";

interface ToastPayload {
  id: number;
  message: string;
  type: WebToastType;
}

const EVENT_NAME = "nq:ios-toast";

/**
 * Global Dynamic Island Top Pill Toast matching Flutter `showIosToast` (Design 1).
 * Works from anywhere in the web app with zero provider boilerplate.
 */
export function showWebToast(message: string, type: WebToastType = "success") {
  if (typeof window === "undefined" || !message?.trim()) return;
  window.dispatchEvent(
    new CustomEvent<ToastPayload>(EVENT_NAME, {
      detail: { id: Date.now() + Math.random(), message: message.trim(), type },
    })
  );
}

export default function IosToastHost() {
  const [toast, setToast] = useState<ToastPayload | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let hideTimer: ReturnType<typeof setTimeout> | null = null;
    let clearTimer: ReturnType<typeof setTimeout> | null = null;

    const handler = (e: Event) => {
      const detail = (e as CustomEvent<ToastPayload>).detail;
      if (!detail) return;
      if (hideTimer) clearTimeout(hideTimer);
      if (clearTimer) clearTimeout(clearTimer);

      setToast(detail);
      requestAnimationFrame(() => setVisible(true));

      hideTimer = setTimeout(() => {
        setVisible(false);
        clearTimer = setTimeout(() => setToast(null), 240);
      }, 2800);
    };

    window.addEventListener(EVENT_NAME, handler);
    return () => {
      window.removeEventListener(EVENT_NAME, handler);
      if (hideTimer) clearTimeout(hideTimer);
      if (clearTimer) clearTimeout(clearTimer);
    };
  }, []);

  if (!toast) return null;

  const icon =
    toast.type === "error" ? (
      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
    ) : toast.type === "warning" ? (
      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
    ) : toast.type === "info" ? (
      <Info className="w-4 h-4 text-sky-400 shrink-0" />
    ) : (
      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
    );

  return (
    <div
      className="fixed top-4 left-1/2 -translate-x-1/2 z-[9999] pointer-events-none px-4 w-full max-w-md flex justify-center"
      aria-live="polite"
    >
      <div
        className={`pointer-events-auto inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-[#0F172A]/95 backdrop-blur-xl text-white border border-white/10 shadow-[0_14px_34px_rgba(15,23,42,0.34)] transition-all duration-200 ease-out ${
          visible
            ? "opacity-100 translate-y-0 scale-100"
            : "opacity-0 -translate-y-3 scale-95"
        }`}
      >
        {icon}
        <span className="text-[13px] font-semibold tracking-[-0.01em] leading-snug">
          {toast.message}
        </span>
      </div>
    </div>
  );
}
