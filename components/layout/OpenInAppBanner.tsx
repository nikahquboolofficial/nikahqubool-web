'use client';

import React, { useEffect, useState } from 'react';
import { X, Smartphone } from 'lucide-react';

/**
 * Smart Android "Open in Nikah Qubool App" Strip:
 * - Visible ONLY on Android mobile browsers (hidden on desktop, iOS, or inside installed app/PWA).
 * - Uses Android `intent://` URI with `S.browser_fallback_url` set to the CURRENT website URL:
 *   -> If `in.nikahqubool.app` IS installed: opens the Nikah Qubool App immediately!
 *   -> If `in.nikahqubool.app` is NOT installed: stays right on the website (NEVER redirects to Play Store!).
 */
export default function OpenInAppBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const ua = navigator.userAgent || '';
    const isAndroid = /Android/i.test(ua);
    const isStandalone =
      window.matchMedia?.('(display-mode: standalone)')?.matches ||
      (window.navigator as any)?.standalone === true;
    const dismissed = sessionStorage.getItem('nq_open_app_dismissed') === '1';

    if (isAndroid && !isStandalone && !dismissed) {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  const handleOpenApp = () => {
    if (typeof window === 'undefined') return;
    const currentUrl = encodeURIComponent(window.location.href);
    // Strict website fallback: if app is NOT installed, Chrome stays on currentUrl and NEVER opens Play Store
    const intentUrl = `intent://open#Intent;scheme=nikahqubool;package=in.nikahqubool.app;S.browser_fallback_url=${currentUrl};end`;
    window.location.href = intentUrl;
  };

  const handleDismiss = () => {
    setVisible(false);
    try {
      sessionStorage.setItem('nq_open_app_dismissed', '1');
    } catch {}
  };

  return (
    <div className="lg:hidden sticky top-0 z-[1200] bg-slate-900 text-white px-3 py-2 flex items-center justify-between gap-2.5 border-b border-white/10 shadow-sm">
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Close"
          className="p-1 rounded-full text-slate-400 hover:text-white shrink-0"
        >
          <X size={15} />
        </button>
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#F43F5E] to-[#E21E5B] flex items-center justify-center shrink-0">
          <Smartphone size={14} className="text-white" />
        </div>
        <div className="min-w-0">
          <div className="text-[12px] font-extrabold leading-tight truncate">
            Nikah Qubool App
          </div>
          <div className="text-[10px] text-slate-300 leading-tight truncate">
            Faster experience in the installed app
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={handleOpenApp}
        className="shrink-0 px-3.5 py-1.5 rounded-full bg-[#E21E5B] hover:bg-[#c8184f] active:scale-95 text-white text-[11.5px] font-extrabold transition-transform cursor-pointer"
      >
        Open App
      </button>
    </div>
  );
}
