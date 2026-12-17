"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Crown, Clock, Heart, Sparkles } from 'lucide-react';
import { formatTimeRemaining } from '@/lib/limitUtils';

const ROLLING_24H_MS = 24 * 60 * 60 * 1000;
const INTEREST_LOCK_KEY = 'nq_interest_24h_unlock_ms';

const getRollingInterestRemainingMs = (setIfMissing = false): number => {
  if (typeof window === 'undefined') return ROLLING_24H_MS;
  const now = Date.now();
  const stored = Number(localStorage.getItem(INTEREST_LOCK_KEY) || '0');
  if (stored > now) return stored - now;
  if (setIfMissing) {
    const unlockAt = now + ROLLING_24H_MS;
    try { localStorage.setItem(INTEREST_LOCK_KEY, String(unlockAt)); } catch {}
    return ROLLING_24H_MS;
  }
  return 0;
};

interface InterestLimitModalProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export default function InterestLimitModal({ 
  isOpen: propIsOpen, 
  onClose: propOnClose 
}: InterestLimitModalProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [remainingMs, setRemainingMs] = useState<number>(() => getRollingInterestRemainingMs(false) || ROLLING_24H_MS);

  // Listen for global custom event 'interest_limit_reached'
  useEffect(() => {
    const handleGlobalLimit = () => {
      setRemainingMs(getRollingInterestRemainingMs(true));
      setInternalOpen(true);
    };

    if (typeof window !== "undefined") {
      window.addEventListener('interest_limit_reached', handleGlobalLimit);
      return () => {
        window.removeEventListener('interest_limit_reached', handleGlobalLimit);
      };
    }
  }, []);

  const isOpen = propIsOpen !== undefined ? propIsOpen : internalOpen;

  const handleClose = () => {
    if (propOnClose) propOnClose();
    setInternalOpen(false);
  };

  // Live rolling 24h countdown timer ticking every 1 second
  useEffect(() => {
    if (!isOpen) return;

    setRemainingMs(getRollingInterestRemainingMs(true));
    const interval = setInterval(() => {
      setRemainingMs(getRollingInterestRemainingMs(false));
    }, 1000);

    return () => clearInterval(interval);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/55 backdrop-blur-[3px]">
        {/* Backdrop click to dismiss */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          className="absolute inset-0"
        />

        {/* Style 1: Compact Pure White Bottom Sheet (Professional English) */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 50 }}
          transition={{ type: 'spring', damping: 28, stiffness: 340 }}
          className="relative bg-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl border border-slate-100 sm:max-w-[400px] w-full px-6 pt-3.5 pb-6 text-center z-10 overflow-hidden"
        >
          <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-3.5" />

          <button
            type="button"
            onClick={handleClose}
            className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X size={18} />
          </button>

          {/* Soft Rose Circular Heart Badge */}
          <div className="mx-auto w-[52px] h-[52px] rounded-full bg-gradient-to-br from-[#FFF1F5] to-[#FFE4EC] border border-[#FBCFE8] flex items-center justify-center mb-3 shadow-[0_6px_18px_rgba(226,30,91,0.14)]">
            <Heart size={24} className="text-[#E21E5B] fill-[#E21E5B]/20" />
          </div>

          <h3 className="text-[17px] font-extrabold text-slate-900 tracking-tight mb-1.5">
            Daily Proposal Limit Reached
          </h3>

          <p className="text-[12.5px] text-slate-500 font-medium leading-relaxed max-w-[310px] mx-auto mb-3.5">
            You have used all 20 complimentary proposals for today. Upgrade to a VIP plan to send unlimited proposals without interruption.
          </p>

          {/* Clean Live Countdown Pill */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-full py-1.5 px-4 inline-flex items-center justify-center gap-2 mb-3.5">
            <Clock size={13} className="text-[#DC1E58]" />
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Resets in</span>
            <span className="text-xs font-black font-mono tracking-wider text-[#DC1E58]">
              {formatTimeRemaining(remainingMs)}
            </span>
          </div>

          {/* Compact VIP Perks */}
          <div className="flex items-center justify-center flex-wrap gap-1.5 mb-5">
            {['Unlimited Proposals', 'Direct Chat', 'Verified Contacts'].map((perk) => (
              <span
                key={perk}
                className="px-2.5 py-1 rounded-full bg-[#FFF1F5] text-[#DC1E58] border border-[#FBCFE8] text-[10.5px] font-bold"
              >
                {perk}
              </span>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="space-y-2">
            <Link
              href="/dashboard/membership"
              onClick={handleClose}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full text-[13.5px] font-extrabold text-white bg-gradient-to-r from-[#E21E5B] to-[#BE1248] hover:brightness-105 shadow-[0_8px_20px_rgba(226,30,91,0.32)] active:scale-[0.98] transition-all cursor-pointer"
            >
              <Crown size={15} className="fill-amber-200 text-amber-200" />
              <span>Upgrade to VIP Now</span>
            </Link>

            <button
              type="button"
              onClick={handleClose}
              className="w-full py-1.5 text-[12px] font-bold text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
            >
              Maybe Later
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
