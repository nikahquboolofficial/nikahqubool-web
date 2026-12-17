"use client";

import React from 'react';
import { useRouter } from 'next/navigation';
import { Crown, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface SubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
}

/**
 * Style 5: Compact Crimson-Accent VIP Bottom Sheet (Professional English — 100% Parity with Flutter)
 */
export default function SubscriptionModal({
  isOpen,
  onClose,
  title = "VIP Membership Required",
  subtitle = "Upgrade to a VIP plan to initiate direct conversations, unlock verified contact details, and enjoy priority matchmaking."
}: SubscriptionModalProps) {
  const router = useRouter();

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div
        onClick={onClose}
        className="fixed inset-0 z-[10000] flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-[3px] sm:p-4"
      >
        <motion.div
          initial={{ y: 60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 60, opacity: 0 }}
          transition={{ type: 'spring', damping: 28, stiffness: 340 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-white w-full sm:max-w-[400px] rounded-t-[26px] sm:rounded-[26px] px-6 pt-3.5 pb-6 shadow-2xl border-t-[3px] border-t-[#E21E5B] text-center relative"
        >
          {/* Subtle drag handle */}
          <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-3.5" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>

          {/* Soft Rose Circular Crown Badge */}
          <div className="w-[52px] h-[52px] rounded-full bg-gradient-to-br from-[#FFF1F5] to-[#FFE4EC] border border-[#FBCFE8] flex items-center justify-center mx-auto mb-3 shadow-[0_6px_18px_rgba(226,30,91,0.14)]">
            <Crown size={24} className="text-[#E21E5B] fill-[#E21E5B]/20" />
          </div>

          <h3 className="text-[17px] font-extrabold text-slate-900 tracking-tight">
            {title}
          </h3>

          <p className="mt-1.5 text-[12.5px] text-slate-500 leading-relaxed font-medium max-w-[310px] mx-auto">
            {subtitle}
          </p>

          {/* Compact VIP Perks */}
          <div className="mt-3.5 flex items-center justify-center flex-wrap gap-1.5">
            {['Unlimited Salam', 'Verified Contacts', 'Who Viewed You'].map((perk) => (
              <span
                key={perk}
                className="px-2.5 py-1 rounded-full bg-[#FFF1F5] text-[#DC1E58] border border-[#FBCFE8] text-[10.5px] font-bold"
              >
                {perk}
              </span>
            ))}
          </div>

          {/* Primary Pill CTA + Subtle Dismiss */}
          <div className="mt-5 space-y-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                router.push('/dashboard/membership');
              }}
              className="w-full py-3 rounded-full bg-gradient-to-r from-[#E21E5B] to-[#BE1248] text-white text-[13.5px] font-extrabold shadow-[0_8px_20px_rgba(226,30,91,0.32)] hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer"
            >
              View VIP Plans
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-1.5 text-[12px] font-bold text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
            >
              Not Now
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
