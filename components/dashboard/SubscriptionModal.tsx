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
 * Compact, Sleek Bottom-Sheet VIP Upgrade Prompt (100% Parity with Flutter App)
 */
export default function SubscriptionModal({
  isOpen,
  onClose,
  title = "Upgrade to VIP",
  subtitle = "Upgrade to VIP to start new chats, view phone numbers, and send unlimited proposals. Free members can still reply to incoming messages."
}: SubscriptionModalProps) {
  const router = useRouter();

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div
        onClick={onClose}
        className="fixed inset-0 z-[10000] flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-[2px] sm:p-4"
      >
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: 'spring', damping: 28, stiffness: 340 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-white w-full sm:max-w-md rounded-t-[26px] sm:rounded-[26px] px-5 pt-3 pb-6 shadow-2xl border-t sm:border border-slate-100 text-slate-800"
        >
          {/* Subtle drag handle (mobile bottom sheet feel) */}
          <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-4 sm:hidden" />

          {/* Compact Header Row */}
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#F43F5E] via-[#E21E5B] to-[#BE185D] flex items-center justify-center shrink-0 shadow-md shadow-rose-500/25">
              <Crown size={22} className="text-amber-200 fill-amber-200" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-base font-extrabold text-slate-900 tracking-tight truncate">
                {title}
              </h3>
              <p className="text-[11px] font-bold text-[#E21E5B]">
                Nikah Qubool Premium
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>

          {/* Crisp 2-line description */}
          <p className="mt-3 text-[13px] text-slate-600 leading-relaxed font-medium">
            {subtitle}
          </p>

          {/* Clean Action Buttons */}
          <div className="mt-5 flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="flex-[4] py-3 rounded-2xl border border-slate-200 text-slate-600 text-[13.5px] font-bold hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Not Now
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                router.push('/dashboard/membership');
              }}
              className="flex-[6] py-3 rounded-2xl bg-gradient-to-r from-[#F43F5E] to-[#E21E5B] text-white text-[13.5px] font-extrabold shadow-md shadow-rose-500/25 hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer"
            >
              View VIP Plans
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
