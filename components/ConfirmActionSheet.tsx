"use client";

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HeartOff, LogOut, AlertTriangle, X } from 'lucide-react';

export interface ConfirmActionOptions {
  title: string;
  subtitle: string;
  confirmLabel?: string;
  cancelLabel?: string;
  icon?: 'withdraw' | 'logout' | 'warning';
}

type Resolver = (ok: boolean) => void;
let activeListener: ((opts: ConfirmActionOptions, resolve: Resolver) => void) | null = null;

/**
 * Promise-based global glossy confirmation bottom-sheet (100% Parity with Flutter `ConfirmActionSheet`).
 * Works from any page (Dashboard, Activity, Find Match, Profile, Header Logout, Settings).
 */
export function confirmAction(options: ConfirmActionOptions): Promise<boolean> {
  if (typeof window === 'undefined' || !activeListener) {
    return Promise.resolve(true);
  }
  return new Promise<boolean>((resolve) => {
    activeListener?.(options, resolve);
  });
}

export function confirmWithdrawInterest(memberName?: string | null): Promise<boolean> {
  const cleanName = (memberName || '').trim() || 'this member';
  return confirmAction({
    title: `Remove interest to ${cleanName}?`,
    subtitle: "They won't be notified about this.",
    confirmLabel: 'Remove interest',
    cancelLabel: 'Cancel',
    icon: 'withdraw',
  });
}

export function confirmLogout(): Promise<boolean> {
  return confirmAction({
    title: 'Logout Account?',
    subtitle: 'Are you sure you want to logout from Nikah Qubool? You can sign back in anytime.',
    confirmLabel: 'Logout',
    cancelLabel: 'Cancel',
    icon: 'logout',
  });
}

export default function ConfirmActionSheetHost() {
  const [req, setReq] = useState<{ opts: ConfirmActionOptions; resolve: Resolver } | null>(null);

  useEffect(() => {
    activeListener = (opts, resolve) => setReq({ opts, resolve });
    return () => {
      activeListener = null;
    };
  }, []);

  const closeWith = (ok: boolean) => {
    if (!req) return;
    const r = req.resolve;
    setReq(null);
    r(ok);
  };

  if (!req) return null;

  const { title, subtitle, confirmLabel = 'Confirm', cancelLabel = 'Cancel', icon = 'warning' } = req.opts;
  const IconComp = icon === 'logout' ? LogOut : icon === 'withdraw' ? HeartOff : AlertTriangle;

  return (
    <AnimatePresence>
      <div
        onClick={() => closeWith(false)}
        className="fixed inset-0 z-[10050] flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-[2px] sm:p-4"
      >
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: 'spring', damping: 28, stiffness: 340 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-white w-full sm:max-w-md rounded-t-[26px] sm:rounded-[26px] px-5 pt-3 pb-6 shadow-2xl border-t sm:border border-slate-100 text-slate-800"
        >
          <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-4 sm:hidden" />

          {icon === 'withdraw' ? (
            <div className="text-center pt-1">
              <h3 className="text-[18px] font-extrabold text-slate-900 tracking-tight">
                {title}
              </h3>
              <p className="mt-1.5 text-[13.5px] text-slate-500 font-medium">
                {subtitle}
              </p>
              <button
                type="button"
                onClick={() => closeWith(true)}
                className="mt-5 w-full py-3.5 rounded-full bg-[#E21E5B] hover:bg-[#BE123C] text-white text-[14.5px] font-extrabold shadow-sm active:scale-[0.98] transition-all cursor-pointer"
              >
                {confirmLabel}
              </button>
              <button
                type="button"
                onClick={() => closeWith(false)}
                className="mt-2 w-full py-2.5 text-[#E21E5B] text-[14px] font-bold hover:opacity-80 transition-opacity cursor-pointer"
              >
                {cancelLabel}
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#FFF1F2] flex items-center justify-center shrink-0">
                  <IconComp size={21} className="text-[#E21E5B]" />
                </div>
                <h3 className="flex-1 text-base font-extrabold text-slate-900 tracking-tight">
                  {title}
                </h3>
                <button
                  type="button"
                  onClick={() => closeWith(false)}
                  aria-label="Close"
                  className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              <p className="mt-2.5 text-[13.5px] text-slate-600 leading-relaxed font-medium">
                {subtitle}
              </p>

              <div className="mt-5 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => closeWith(false)}
                  className="flex-1 py-3 rounded-2xl border border-slate-200 text-slate-600 text-[13.5px] font-bold hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  {cancelLabel}
                </button>
                <button
                  type="button"
                  onClick={() => closeWith(true)}
                  className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-[#F43F5E] to-[#E21E5B] text-white text-[13.5px] font-extrabold shadow-md shadow-rose-500/25 hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer"
                >
                  {confirmLabel}
                </button>
              </div>
            </>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
