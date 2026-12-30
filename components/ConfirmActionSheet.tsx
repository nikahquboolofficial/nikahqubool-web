"use client";

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HeartOff, LogOut, AlertTriangle, X, Heart, Bookmark, RotateCcw, Check, User, CheckCircle2 } from 'lucide-react';
import { getOptimizedImageUrl } from '@/lib/imageUtils';

export type ActionFeedbackKind = 'heart' | 'sparkle' | 'undo' | 'accept' | 'neutral';

export interface ActionFeedbackEvent {
  id: number;
  message: string;
  kind: ActionFeedbackKind;
}

export interface ConfirmActionOptions {
  title: string;
  subtitle: string;
  confirmLabel?: string;
  cancelLabel?: string;
  icon?: 'withdraw' | 'logout' | 'warning';
}

type Resolver = (ok: boolean) => void;
let activeListener: ((opts: ConfirmActionOptions, resolve: Resolver) => void) | null = null;
let feedbackListener: ((evt: ActionFeedbackEvent) => void) | null = null;

/**
 * Unified animated floating micro-toast + celebration particle burst across all Web pages
 * (Dashboard, Find Match, Activity, Profile Detail) — 100% parity with Flutter `ActionFeedbackToast`.
 */
export function showActionFeedback(message: string, kind: ActionFeedbackKind = 'neutral'): void {
  if (typeof window === 'undefined' || !feedbackListener) return;
  feedbackListener({ id: Date.now() + Math.random(), message, kind });
}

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
    title: `Remove proposal to ${cleanName}?`,
    subtitle: "They won't be notified about this.",
    confirmLabel: 'Remove proposal',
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
  const [feedback, setFeedback] = useState<ActionFeedbackEvent | null>(null);
  const [particles, setParticles] = useState<{ id: number; x: number; kind: ActionFeedbackKind }[]>([]);

  useEffect(() => {
    activeListener = (opts, resolve) => setReq({ opts, resolve });
    let hideTimer: ReturnType<typeof setTimeout> | null = null;
    feedbackListener = (evt) => {
      setFeedback(evt);
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        setFeedback((prev) => (prev?.id === evt.id ? null : prev));
      }, 1450);

      if (evt.kind === 'heart' || evt.kind === 'sparkle' || evt.kind === 'undo' || evt.kind === 'accept') {
        const count = evt.kind === 'heart' ? 7 : evt.kind === 'undo' ? 4 : 5;
        const batch = Array.from({ length: count }).map((_, i) => ({
          id: evt.id + i + Math.random(),
          x: (Math.random() - 0.5) * 140,
          kind: evt.kind,
        }));
        setParticles((prev) => [...prev, ...batch]);
        setTimeout(() => {
          setParticles((prev) => prev.filter((p) => !batch.some((b) => b.id === p.id)));
        }, 1400);
      }
    };
    return () => {
      activeListener = null;
      feedbackListener = null;
      if (hideTimer) clearTimeout(hideTimer);
    };
  }, []);

  const closeWith = (ok: boolean) => {
    if (!req) return;
    const r = req.resolve;
    setReq(null);
    r(ok);
  };

  const feedbackOverlay = (
    <>
      {/* Rising Animated Particles Burst */}
      <div className="fixed inset-0 pointer-events-none z-[10055] overflow-hidden">
        <AnimatePresence>
          {particles.map((pt) => (
            <motion.div
              key={pt.id}
              initial={{ opacity: 1, bottom: '120px', left: '50%', x: pt.x, scale: 0.55 }}
              animate={{
                opacity: [1, 1, 0],
                bottom: pt.kind === 'undo' ? '260px' : '360px',
                x: pt.x * (pt.kind === 'undo' ? 1.5 : 2.1),
                scale: pt.kind === 'undo' ? [0.6, 1.05, 0.7] : [0.55, 1.35, 1.65],
                rotate: pt.kind === 'undo' ? [0, -180, -320] : [0, -14, 14, 0],
              }}
              transition={{ duration: pt.kind === 'undo' ? 1.05 : 1.3, ease: 'easeOut' }}
              className="absolute"
            >
              {pt.kind === 'heart' && (
                <Heart size={28} className="fill-[#E21E5B] text-[#E21E5B] drop-shadow-[0_4px_14px_rgba(226,30,91,0.75)]" />
              )}
              {pt.kind === 'sparkle' && (
                <Bookmark size={24} className="fill-amber-400 text-amber-300 drop-shadow-[0_4px_12px_rgba(251,191,36,0.8)]" />
              )}
              {pt.kind === 'accept' && (
                <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center shadow-[0_4px_14px_rgba(16,185,129,0.75)]">
                  <Check size={18} className="text-white stroke-[3]" />
                </div>
              )}
              {pt.kind === 'undo' && (
                <div className="w-7 h-7 rounded-full bg-slate-900/85 border border-rose-300/60 flex items-center justify-center shadow-md">
                  <RotateCcw size={14} className="text-rose-300 stroke-[2.5]" />
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Centered Floating Glossy Micro-Toast */}
      <AnimatePresence>
        {feedback && (
          <motion.div
            key={feedback.id}
            initial={{ opacity: 0, scale: 0.82, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: -12 }}
            transition={{ type: 'spring', damping: 24, stiffness: 360 }}
            className={`fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[10060] px-4.5 py-2.5 rounded-full backdrop-blur-md border text-[13px] font-extrabold shadow-[0_12px_32px_rgba(15,23,42,0.42)] whitespace-nowrap pointer-events-none flex items-center gap-2 ${
              feedback.kind === 'heart'
                ? 'bg-gradient-to-r from-[#0F172A]/92 via-[#1E1020]/92 to-[#0F172A]/92 border-rose-400/45 text-white'
                : feedback.kind === 'sparkle'
                ? 'bg-slate-950/90 border-amber-300/50 text-amber-200'
                : feedback.kind === 'accept'
                ? 'bg-emerald-950/92 border-emerald-400/55 text-emerald-100'
                : feedback.kind === 'undo'
                ? 'bg-slate-950/90 border-rose-300/40 text-rose-100'
                : 'bg-slate-950/88 border-white/20 text-white'
            }`}
          >
            {feedback.kind === 'heart' && <Heart size={15} className="fill-[#F43F5E] text-[#F43F5E] shrink-0" />}
            {feedback.kind === 'sparkle' && <Bookmark size={14} className="fill-amber-400 text-amber-300 shrink-0" />}
            {feedback.kind === 'accept' && <Check size={15} className="text-emerald-400 stroke-[3] shrink-0" />}
            {feedback.kind === 'undo' && <RotateCcw size={14} className="text-rose-300 stroke-[2.5] shrink-0" />}
            <span>{feedback.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );

  if (!req) return feedbackOverlay;

  const { title, subtitle, confirmLabel = 'Confirm', cancelLabel = 'Cancel', icon = 'warning' } = req.opts;
  const IconComp = icon === 'logout' ? LogOut : icon === 'withdraw' ? HeartOff : AlertTriangle;

  // Logout 2 — Centered Profile Avatar + Quick Login Badge (Middle of Screen, 100% Parity with Flutter)
  if (icon === 'logout') {
    let firstName = 'your account';
    let photoUrl = '';
    if (typeof window !== 'undefined') {
      try {
        const rawDetails = localStorage.getItem('user_details');
        const parsed = rawDetails ? JSON.parse(rawDetails) : null;
        const fullName = String(
          parsed?.fullName || parsed?.FullName || localStorage.getItem('full_name') || ''
        ).trim();
        if (fullName) firstName = fullName.split(/\s+/)[0];
        const rawPhoto = String(
          localStorage.getItem('profile_photo') ||
            parsed?.mainPhotoUrl ||
            parsed?.MainPhotoUrl ||
            parsed?.photoUrl ||
            parsed?.PhotoUrl ||
            ''
        ).trim();
        if (rawPhoto && rawPhoto.toLowerCase() !== 'null') {
          photoUrl = getOptimizedImageUrl(rawPhoto);
        }
      } catch {
        // ignore
      }
    }

    return (
      <>
        {feedbackOverlay}
        <AnimatePresence>
          <div
            onClick={() => closeWith(false)}
            className="fixed inset-0 z-[10050] flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-5"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              transition={{ type: 'spring', damping: 24, stiffness: 360 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white w-full max-w-[330px] rounded-[24px] px-6 pt-6 pb-5 shadow-2xl border border-slate-100 text-center"
            >
              <div className="w-[60px] h-[60px] mx-auto mb-3.5 rounded-full overflow-hidden border-[3px] border-white bg-gradient-to-br from-[#D91B5C] to-[#FB7185] shadow-[0_8px_20px_rgba(217,27,92,0.28)] flex items-center justify-center">
                {photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photoUrl} alt={firstName} className="w-full h-full object-cover" />
                ) : (
                  <User className="w-7 h-7 text-white" strokeWidth={2.2} />
                )}
              </div>

              <h3 className="text-[17.5px] font-extrabold text-slate-900 tracking-tight">
                Sign out of {firstName}?
              </h3>

              <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11.5px] font-bold">
                <CheckCircle2 size={14} className="shrink-0" />
                <span>Your profile &amp; chats stay safe</span>
              </div>

              <div className="mt-5 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => closeWith(false)}
                  className="flex-1 h-11 rounded-[13px] border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-[13.5px] font-extrabold transition-colors cursor-pointer"
                >
                  Stay
                </button>
                <button
                  type="button"
                  onClick={() => closeWith(true)}
                  className="flex-1 h-11 rounded-[13px] bg-[#E11D48] hover:bg-[#BE123C] text-white text-[13.5px] font-extrabold shadow-sm transition-colors cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            </motion.div>
          </div>
        </AnimatePresence>
      </>
    );
  }

  return (
    <>
      {feedbackOverlay}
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
    </>
  );
}
