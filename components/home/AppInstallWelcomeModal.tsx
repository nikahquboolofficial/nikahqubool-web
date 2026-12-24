"use client";

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, CheckCircle2, Bell, Video, Check, X } from 'lucide-react';

const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=in.nikahqubool.app';

export default function AppInstallWelcomeModal() {
  // Always show whenever Dashboard (/dashboard) opens; closes cleanly on "Will do later"
  const [visible, setVisible] = useState(true);

  // Lock background page scroll while full-screen welcome is visible
  useEffect(() => {
    if (!visible) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [visible]);

  const handleSkip = () => {
    setVisible(false);
  };

  const handleDownloadClick = () => {
    window.open(PLAY_STORE_URL, '_blank', 'noopener,noreferrer');
    setVisible(false);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24 }}
          className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/60 md:backdrop-blur-sm md:p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full h-[100dvh] md:h-auto md:max-h-[92vh] md:max-w-[400px] bg-white md:rounded-[34px] md:shadow-[0_32px_80px_rgba(0,0,0,0.42)] flex flex-col justify-between overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {/* Subtle Desktop Close Button */}
            <button
              type="button"
              onClick={handleSkip}
              aria-label="Close"
              className="hidden md:flex absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-white/85 hover:bg-white border border-slate-200/80 items-center justify-center text-slate-500 hover:text-slate-800 shadow-sm transition cursor-pointer"
            >
              <X size={15} />
            </button>

            <div>
              {/* TOP ROSE SUNBURST + REAL TWIN ONBOARDING PORTRAITS */}
              <div className="relative h-[206px] sm:h-[214px] flex items-end justify-center pb-2.5 overflow-hidden">
                <div
                  className="pointer-events-none absolute -top-[120px] left-1/2 -translate-x-1/2 w-[580px] h-[350px]"
                  style={{
                    background:
                      'repeating-conic-gradient(from 0deg at 50% 62%, rgba(226,30,91,0.16) 0deg 10deg, rgba(255,255,255,0) 10deg 20deg)',
                  }}
                />
                <div
                  className="pointer-events-none absolute bottom-0 inset-x-0 h-[76px]"
                  style={{
                    background: 'linear-gradient(to bottom, rgba(255,255,255,0), #FFFFFF 92%)',
                  }}
                />

                <motion.div
                  animate={{ y: [0, -5, 0] }}
                  transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                  className="relative z-10 w-[206px] h-[150px] flex items-center justify-center"
                >
                  {/* Floating Verified Rose Seal */}
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 z-20 w-[34px] h-[34px] rounded-full bg-gradient-to-br from-[#E21E5B] to-[#BE123C] border-[3.5px] border-white shadow-[0_8px_18px_rgba(226,30,91,0.38)] flex items-center justify-center text-white">
                    <Check size={16} strokeWidth={3} />
                  </div>

                  {/* Left Tilted Card — Real Onboarding Groom Photo */}
                  <div className="absolute left-2 bottom-1 w-[98px] h-[128px] rounded-[20px] p-[3.5px] bg-white shadow-[0_14px_30px_rgba(15,23,42,0.16),0_3px_8px_rgba(226,30,91,0.14)] -rotate-[9deg] z-[2]">
                    <img
                      src="/onboarding-groom.jpg"
                      alt="Nikah Qubool Groom"
                      className="w-full h-full object-cover object-top rounded-[16.5px] block"
                    />
                  </div>

                  {/* Right Tilted Card — Real Onboarding Bride Photo */}
                  <div className="absolute right-2 bottom-1 w-[98px] h-[128px] rounded-[20px] p-[3.5px] bg-white shadow-[0_14px_30px_rgba(15,23,42,0.16),0_3px_8px_rgba(226,30,91,0.14)] rotate-[9deg] z-[3]">
                    <img
                      src="/onboarding-bride.jpg"
                      alt="Nikah Qubool Bride"
                      className="w-full h-full object-cover object-top rounded-[16.5px] block"
                    />
                  </div>
                </motion.div>
              </div>

              {/* HEADLINE & SINGLE ELEVATED WHITE PERK CARD */}
              <div className="px-5 pt-1 pb-2">
                <h2 className="text-center text-[21px] font-extrabold text-slate-900 tracking-tight mb-1.5">
                  Your Nikah Journey, Simplified ✨
                </h2>
                <p className="text-center text-[12.5px] text-slate-500 leading-relaxed max-w-[300px] mx-auto mb-4">
                  Get the official Nikah Qubool Android App for verified matches, private photos &amp; instant chat.
                </p>

                <div className="bg-white rounded-[24px] px-[18px] pt-4 pb-3.5 border border-slate-100 shadow-[0_10px_34px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.04)]">
                  <div className="flex items-center justify-center gap-2.5 text-[13px] font-bold text-slate-800 mb-3.5">
                    <span className="text-[10px] opacity-75">★</span>
                    <span>Why Use Nikah Qubool App</span>
                    <span className="text-[10px] opacity-75">★</span>
                  </div>

                  <div className="space-y-3 pb-3.5 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="w-[35px] h-[35px] rounded-[11px] bg-gradient-to-br from-[#E21E5B] to-[#BE123C] text-white flex items-center justify-center shrink-0">
                        <ShieldCheck size={18} />
                      </div>
                      <span className="text-[13.5px] font-semibold text-slate-800">
                        Enhanced Photo &amp; Number Privacy
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="w-[35px] h-[35px] rounded-[11px] bg-gradient-to-br from-[#E21E5B] to-[#BE123C] text-white flex items-center justify-center shrink-0">
                        <CheckCircle2 size={18} />
                      </div>
                      <span className="text-[13.5px] font-semibold text-slate-800">
                        100% Selfie-Verified Profiles
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="w-[35px] h-[35px] rounded-[11px] bg-gradient-to-br from-[#E21E5B] to-[#BE123C] text-white flex items-center justify-center shrink-0">
                        <Bell size={18} />
                      </div>
                      <span className="text-[13.5px] font-semibold text-slate-800">
                        Instant Proposal &amp; Chat Alerts
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="w-[35px] h-[35px] rounded-[11px] bg-gradient-to-br from-[#E21E5B] to-[#BE123C] text-white flex items-center justify-center shrink-0">
                        <Video size={18} />
                      </div>
                      <span className="text-[13.5px] font-semibold text-slate-800">
                        Private HD Video Calling
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 pt-3 text-center">
                    <div>
                      <div className="text-[16.5px] font-extrabold text-slate-900 leading-tight">100%</div>
                      <div className="text-[11px] font-medium text-slate-500 mt-0.5">Verified</div>
                    </div>
                    <div>
                      <div className="text-[16.5px] font-extrabold text-slate-900 leading-tight">Private</div>
                      <div className="text-[11px] font-medium text-slate-500 mt-0.5">Photo Blur</div>
                    </div>
                    <div>
                      <div className="text-[16.5px] font-extrabold text-slate-900 leading-tight">Free</div>
                      <div className="text-[11px] font-medium text-slate-500 mt-0.5">On Android</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* BOTTOM PINNED GOOGLE PLAY PILL CTA + SKIP */}
            <div className="px-5 pt-3 pb-[max(24px,env(safe-area-inset-bottom))] text-center">
              <button
                type="button"
                onClick={handleDownloadClick}
                className="w-full py-3.5 px-5 rounded-full bg-slate-900 hover:bg-slate-800 active:scale-[0.98] text-white font-extrabold text-[14.5px] shadow-[0_12px_26px_rgba(15,23,42,0.28)] flex items-center justify-center gap-2.5 transition cursor-pointer"
              >
                <svg className="w-[19px] h-[19px] fill-current shrink-0" viewBox="0 0 24 24">
                  <path d="M3.609 1.814L13.792 12 3.61 22.186a.996.996 0 0 1-.61-.92V2.734a1 1 0 0 1 .609-.92zm10.89 10.893l2.302 2.302-10.937 6.333 8.635-8.635zm3.199-3.198l2.807 1.626a1 1 0 0 1 0 1.73l-2.808 1.626L15.206 12l2.492-2.491zM5.864 2.658L16.8 8.99l-2.302 2.302-8.634-8.634z" />
                </svg>
                <span>Download on Play Store</span>
              </button>

              <button
                type="button"
                onClick={handleSkip}
                className="mt-2.5 py-1.5 px-4 text-[13px] font-semibold text-slate-400 hover:text-slate-600 transition cursor-pointer"
              >
                Will do later
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
