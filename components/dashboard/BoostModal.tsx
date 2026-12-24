"use client";

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { 
  X, Loader2, Sparkles, Clock, Rocket
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { fetchBoostStatusApi, fetchBoostPlansApi } from '@/lib/api';
import { launchGatewayCheckout } from '@/lib/paymentCheckout';
import { getAuthToken } from '@/lib/auth';
import { IST_TIME_ZONE } from '@/lib/dateUtils';
import { toast } from 'sonner';

interface BoostModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBoostSuccess?: () => void;
}

export default function BoostModal({ isOpen, onClose, onBoostSuccess }: BoostModalProps) {
  const [plans, setPlans] = useState<any[]>([
    { id: 'boost-1', title: 'Add 1 Boost', subtext: '99 each', hours: 24, cost: 99, badge: null },
    { id: 'boost-2', title: 'Add 2 Boosts', subtext: '74.5 each', hours: 48, cost: 149, badge: 'BEST SELLER' },
    { id: 'boost-3', title: 'Add 3 Boosts', subtext: '66.3 each', hours: 72, cost: 199, badge: null }
  ]);
  const [selectedPlanId, setSelectedPlanId] = useState<string>('boost-2');
  const [loading, setLoading] = useState(false);
  const [boostStatus, setBoostStatus] = useState<{
    isBoosted: boolean;
    remainingMinutes: number;
    expiresAt?: string;
  } | null>(null);

  const selectedPlan = plans.find(p => p.id === selectedPlanId) || plans[0] || { hours: 24, cost: 99 };
  const [mounted, setMounted] = useState(false);

  const loadPlans = async () => {
    const data = await fetchBoostPlansApi();
    if (Array.isArray(data) && data.length > 0) {
      const normalized = data.map((p: any, idx: number) => ({
        id: String(p.id ?? p.Id ?? p.planKey ?? p.PlanKey ?? `boost-${idx + 1}`),
        boostPlanId: Number(p.boostPlanId ?? p.BoostPlanId ?? idx + 1),
        title: String(p.title ?? p.Title ?? `Add ${idx + 1} Boost`),
        subtext: String(p.subtext ?? p.Subtext ?? ''),
        hours: Number(p.hours ?? p.Hours ?? 24),
        cost: Number(p.cost ?? p.Cost ?? 99),
        badge: p.badge ?? p.Badge ?? null,
      }));
      setPlans(normalized);
      setSelectedPlanId((prev) => {
        if (normalized.some((p: any) => p.id === prev)) return prev;
        const bestSeller = normalized.find((p: any) =>
          String(p.badge || '').toLowerCase().includes('best') ||
          String(p.badge || '').toLowerCase().includes('popular')
        );
        if (bestSeller) return bestSeller.id;
        return normalized.length > 1 ? normalized[1].id : normalized[0].id;
      });
    }
  };

  useEffect(() => {
    setMounted(true);
    loadPlans();
  }, []);

  const loadStatus = async () => {
    const token = getAuthToken();
    try {
      const res = await fetchBoostStatusApi(token);
      if (res.success && res.data) {
        const d = res.data;
        const isBoosted = Boolean(d.isBoosted ?? d.IsBoosted);
        const remainingMinutes = Number(d.remainingMinutes ?? d.RemainingMinutes ?? d.minutesRemaining ?? 0);
        const expiresAt = d.boostExpiresAt || d.BoostExpiresAt || d.expiresAt;
        setBoostStatus({ isBoosted, remainingMinutes, expiresAt });
      }
    } catch (e) {
      console.error("Boost status fetch failed", e);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadPlans();
      loadStatus();
    }
  }, [isOpen]);

  const handleBuyNow = async () => {
    const token = getAuthToken();
    if (!token) {
      toast.error("Please login again to purchase Profile Boost.", { id: 'nq-toast' });
      return;
    }
    if (Number(selectedPlan?.cost ?? 0) > 0) {
      toast.info("Online payment gateway is being activated soon.", { id: 'nq-toast' });
      return;
    }
    setLoading(true);
    try {
      const checkoutRes = await launchGatewayCheckout({
        purpose: 'BOOST',
        boostHours: selectedPlan.hours,
        costINR: selectedPlan.cost,
        token,
      });

      if (checkoutRes.status === 'REDIRECTING') {
        toast.info(checkoutRes.message, { id: 'nq-toast' });
        return;
      }

      if (checkoutRes.success && checkoutRes.status === 'SUCCESS') {
        toast.success(checkoutRes.message || "🚀 Profile Boosted Successfully!", { id: 'nq-toast' });
        await loadStatus();
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("boost_updated", { detail: checkoutRes.completion || { isBoosted: true } }));
        }
        if (onBoostSuccess) onBoostSuccess();
        setTimeout(() => {
          onClose();
        }, 1200);
      } else {
        toast.error(checkoutRes.message || `Boost ${checkoutRes.status}: Payment not completed.`, { id: 'nq-toast' });
      }
    } catch {
      toast.error("Failed to start boost checkout.", { id: 'nq-toast' });
    } finally {
      setLoading(false);
    }
  };

  const formatRemainingTime = (totalMins: number) => {
    if (totalMins <= 0) return "Expired";
    const hours = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m left`;
    }
    return `${mins}m left`;
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[99999] flex items-end sm:items-center justify-center p-0 sm:p-4">
          
          {/* BACKDROP CLICK */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={onClose}
          />

          {/* FINAL DESIGN 5: ROSE-CRIMSON 3-COLUMN BOOST PURCHASE SHEET */}
          <motion.div 
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 320 }}
            className="relative w-full max-w-md bg-gradient-to-b from-[#FFF5F8] via-white to-white rounded-t-[30px] sm:rounded-[30px] shadow-2xl overflow-hidden z-10 px-5 pt-4 pb-7 border-t-[3px] border-t-[#E21E5B] text-slate-900 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            {/* DRAG HANDLE */}
            <div className="w-10 h-1 bg-rose-200 rounded-full mx-auto mb-3.5" />

            {/* TOP CLOSE BUTTON */}
            <button 
              type="button"
              onClick={onClose}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/90 hover:bg-rose-50 border border-slate-200/80 text-slate-500 hover:text-[#E21E5B] flex items-center justify-center transition-all cursor-pointer"
              aria-label="Close"
            >
              <X size={16} />
            </button>

            {/* ANIMATED PULSING ROSE-CRIMSON ROCKET CORE */}
            <div className="relative w-[72px] h-[72px] mx-auto mb-3 flex items-center justify-center">
              <span className="absolute inset-0 rounded-full border-2 border-[#E21E5B]/30 animate-ping" />
              <motion.div
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
                className="relative z-10 w-[56px] h-[56px] rounded-full bg-gradient-to-br from-[#FF4D84] via-[#E21E5B] to-[#BE1248] border-2 border-white shadow-[0_10px_24px_rgba(226,30,91,0.40)] flex items-center justify-center text-white"
              >
                <Rocket size={26} className="fill-white/20" />
              </motion.div>
            </div>

            {/* HEADLINE & SUBTITLE */}
            <div className="space-y-1 mb-4">
              <h3 className="text-[19px] sm:text-[21px] font-extrabold text-slate-900 tracking-tight">
                Add Boost &amp; Get 10x Matches
              </h3>
              <p className="text-[12.5px] text-slate-500 font-medium max-w-xs mx-auto leading-relaxed">
                Stay featured at the top of Best Matches and multiply your proposals &amp; profile visits.
              </p>
            </div>

            {/* ACTIVE STATUS NOTIFICATION IF ALREADY BOOSTED */}
            {boostStatus?.isBoosted && (
              <div className="mb-4 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-left space-y-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                    <span className="font-bold text-emerald-900">Current Boost Active!</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white font-black text-[10.5px] flex items-center gap-1">
                    <Clock size={11} /> {formatRemainingTime(boostStatus.remainingMinutes)}
                  </span>
                </div>
                {boostStatus.expiresAt && (
                  <p className="text-[11px] text-emerald-700 font-medium">
                    Valid till: {new Date(boostStatus.expiresAt).toLocaleString('en-IN', { timeZone: IST_TIME_ZONE, day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })}
                  </p>
                )}
              </div>
            )}

            {/* 3-COLUMN LUXURY SELECTABLE BOOST CARDS */}
            <div className="grid grid-cols-3 gap-2.5 my-4 pt-1">
              {plans.map((plan, idx) => {
                const isSelected = selectedPlanId === plan.id;
                const boostNumMatch = String(plan.title || '').match(/\d+/);
                const boostNum = boostNumMatch ? boostNumMatch[0] : String(idx + 1);
                const boostWord = Number(boostNum) === 1 ? 'Boost' : 'Boosts';
                return (
                  <motion.div
                    key={plan.id}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setSelectedPlanId(plan.id)}
                    className={`relative rounded-[20px] px-2 pt-4 pb-3 border transition-all cursor-pointer flex flex-col items-center justify-between gap-1 ${
                      isSelected
                        ? 'border-2 border-[#E21E5B] bg-gradient-to-b from-[#FFF1F5] to-white -translate-y-1 shadow-[0_10px_24px_rgba(226,30,91,0.18)]'
                        : 'border-slate-200/90 hover:border-rose-200 bg-white shadow-2xs'
                    }`}
                  >
                    {plan.badge && (
                      <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-gradient-to-r from-[#E21E5B] to-[#9D174D] text-white text-[8px] font-black uppercase tracking-wider whitespace-nowrap shadow-xs">
                        {plan.badge}
                      </span>
                    )}

                    <span className={`text-[21px] font-black leading-none ${isSelected ? 'text-[#E21E5B]' : 'text-slate-900'}`}>
                      {boostNum}
                    </span>
                    <span className="text-[11px] font-extrabold text-slate-700 leading-tight">
                      {boostWord}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400">
                      {plan.hours} Hours
                    </span>

                    <span className={`mt-1.5 px-2.5 py-0.5 rounded-full text-[13.5px] font-black transition-colors ${
                      isSelected ? 'bg-[#E21E5B] text-white' : 'bg-slate-100 text-slate-900'
                    }`}>
                      ₹{plan.cost}
                    </span>
                    {plan.subtext && (
                      <span className="text-[9.5px] font-medium text-slate-400 truncate max-w-full">
                        {plan.subtext}
                      </span>
                    )}
                  </motion.div>
                );
              })}
            </div>

            {/* BOTTOM FULL-WIDTH ROSE-CRIMSON CTA */}
            <div className="pt-2 space-y-2">
              <button
                type="button"
                onClick={handleBuyNow}
                disabled={loading}
                className="w-full py-3.5 px-6 rounded-full bg-gradient-to-r from-[#F43F5E] via-[#E21E5B] to-[#BE1248] hover:brightness-105 text-white font-extrabold text-[14.5px] shadow-[0_10px_24px_rgba(226,30,91,0.36)] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 active:scale-[0.98]"
              >
                {loading ? (
                  <>
                    <Loader2 size={18} className="animate-spin text-white" />
                    <span>Activating Boost...</span>
                  </>
                ) : (
                  <>
                    <Rocket size={16} />
                    <span>Buy {selectedPlan.title?.replace(/^Add\s+/i, '') || 'Boost'} — ₹{selectedPlan.cost}</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-full py-1 text-xs font-bold text-slate-400 hover:text-slate-700 cursor-pointer transition-colors"
              >
                Maybe Later
              </button>
            </div>

          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
