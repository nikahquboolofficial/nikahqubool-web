"use client";

import React, { useState, useEffect } from 'react';
import {
  Check,
  ChevronLeft,
  HelpCircle,
  Tag,
  Loader2,
  X,
  FileText,
  Printer,
  History,
  Sparkles,
  Phone,
  MessageSquare,
  CheckCircle,
  AlertCircle,
  Crown,
  ShieldCheck,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  PhoneCall,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import {
  fetchSubscriptionPlansApi,
  fetchActiveSubscriptionApi,
  validatePromoCodeApi,
  fetchSubscriptionHistoryApi,
  fetchActivePaymentGatewaysApi,
  purchaseSubscriptionApi,
  ActivePaymentGatewayInfo,
} from '@/lib/api';
import { launchGatewayCheckout } from '@/lib/paymentCheckout';
import { syncSubscriptionToStorage } from '@/lib/subscriptionUtils';
import { getAuthToken } from '@/lib/auth';
import { formatISTDate } from '@/lib/dateUtils';
import { detectUserGeo } from '@/lib/geoService';

export default function MembershipPage() {
  const router = useRouter();
  const [selectedDuration, setSelectedDuration] = useState<string>('3 Months');
  const [selectedPlanId, setSelectedPlanId] = useState<string>('plan_3');
  const [dynamicPlansConfig, setDynamicPlansConfig] = useState<Record<string, any[]>>({});
  const [availableDurations, setAvailableDurations] = useState<string[]>([
    '3 Months',
    '6 Months',
    'Unlimited',
  ]);

  const [activeSub, setActiveSub] = useState<any>(null);
  const [purchasing, setPurchasing] = useState(false);

  // Promo code state
  const [isPromoOpen, setIsPromoOpen] = useState(false);
  const [promoInput, setPromoInput] = useState('');
  const [validatingPromo, setValidatingPromo] = useState(false);
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; discountAmount: number } | null>(
    null
  );

  // Modals (Help, Receipts Drawer/Modal, GST Invoice)
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyList, setHistoryList] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<any | null>(null);
  const [userDetails, setUserDetails] = useState<any>({});
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(
    null
  );
  const [activeGateways, setActiveGateways] = useState<ActivePaymentGatewayInfo[]>([]);
  const [selectedGateway, setSelectedGateway] = useState<string>('');
  const [currencySymbol, setCurrencySymbol] = useState<string>('â‚¹');
  const [isIndiaUser, setIsIndiaUser] = useState<boolean>(true);
  const [hasUsedFreePlan, setHasUsedFreePlan] = useState<boolean>(false);

  const formatMoney = (inrAmount: number, usdOverride?: number | null) => {
    if (inrAmount <= 0) {
      return isIndiaUser ? 'â‚¹0' : '$0';
    }
    if (isIndiaUser) {
      return `â‚¹${Math.round(inrAmount).toLocaleString('en-IN')}`;
    }
    const usd = usdOverride && usdOverride > 0 ? usdOverride : Math.max(1, Math.round((inrAmount / 84) * 100) / 100);
    return `$${usd % 1 === 0 ? usd.toFixed(0) : usd.toFixed(2)}`;
  };

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3500);
  };

  useEffect(() => {
    try {
      const cached = localStorage.getItem('cached_subscription_plans');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
          setDynamicPlansConfig(parsed);
          const keys = Object.keys(parsed);
          if (keys.length > 0) {
            setAvailableDurations(keys);
            const defDur = keys.includes('3 Months') ? '3 Months' : keys[0];
            setSelectedDuration(defDur);
            const grp = parsed[defDur] || [];
            const pref =
              grp.find((x: any) => x.isPopular || String(x.name || '').toLowerCase().includes('gold')) ||
              grp[0];
            if (pref) setSelectedPlanId(pref.id);
          }
        }
      }
      const stored = localStorage.getItem('user_details') || localStorage.getItem('user_session');
      if (stored) setUserDetails(JSON.parse(stored));
    } catch {}

    const loadAll = async () => {
      try {
        const geo = await detectUserGeo();
        setIsIndiaUser(geo.isIndia);
        setCurrencySymbol(geo.isIndia ? 'â‚¹' : '$');
      } catch {}
      try {
        const plansRes = await fetchSubscriptionPlansApi();
        if (plansRes && plansRes.success && Array.isArray(plansRes.data) && plansRes.data.length > 0) {
          const grouped: Record<string, any[]> = {};

          plansRes.data.forEach((p: any) => {
            const duration =
              p.durationLabel ||
              p.DurationLabel ||
              (p.durationMonths ? `${p.durationMonths} Months` : '3 Months');
            if (!grouped[duration]) grouped[duration] = [];

            let parsedFeatures: string[] = [];
            try {
              const rawFeat = p.features || p.Features;
              if (Array.isArray(rawFeat)) {
                parsedFeatures = rawFeat;
              } else if (typeof rawFeat === 'string' && rawFeat.trim().startsWith('[')) {
                parsedFeatures = JSON.parse(rawFeat);
              } else if (typeof rawFeat === 'string' && rawFeat.trim().length > 0) {
                parsedFeatures = rawFeat.split(',').map((s: string) => s.trim());
              }
            } catch {}

            const contactsVal = Number(p.totalContactsAllowed ?? p.TotalContactsAllowed ?? 0);
            const allowAudio = Boolean(p.allowAudioCall ?? p.AllowAudioCall);
            const allowVideo = Boolean(p.allowVideoCall ?? p.AllowVideoCall);
            const audioMins = Number(p.totalAudioMinutes ?? p.TotalAudioMinutes ?? 0);
            const videoMins = Number(p.totalVideoMinutes ?? p.TotalVideoMinutes ?? 0);

            if (parsedFeatures.length === 0) {
              parsedFeatures = [
                'Send Unlimited Halal Chat Messages',
                contactsVal > 0
                  ? `View up to ${contactsVal} Verified Contact Numbers`
                  : 'Unlimited Chat Messaging (0 Contact Unlocks)',
                'View Protected Member Galleries',
                'Priority Placement in Match Discovery',
              ];
            }
            if (allowAudio && audioMins > 0 && !parsedFeatures.some((f) => f.toLowerCase().includes('audio call'))) {
              parsedFeatures.push(`${audioMins} Mins Private Audio Calling`);
            }
            if (allowVideo && videoMins > 0 && !parsedFeatures.some((f) => f.toLowerCase().includes('video call'))) {
              parsedFeatures.push(`${videoMins} Mins Private HD Video Calling`);
            }

            const orig = Number(p.originalPrice ?? p.OriginalPrice ?? 0);
            const disc = Number(p.discountPrice ?? p.DiscountPrice ?? 0);
            const pctOff = orig > disc && orig > 0 ? Math.round(((orig - disc) / orig) * 100) : 0;
            const durMonths = Math.max(1, Number(p.durationMonths ?? p.DurationMonths ?? 1));

            grouped[duration].push({
              id: `plan_${p.planId ?? p.PlanId}`,
              backendPlanId: Number(p.planId ?? p.PlanId),
              name: p.planName || p.PlanName,
              badge:
                p.badgeText ||
                p.BadgeText ||
                (p.isPopular || p.IsPopular
                  ? 'Best Seller'
                  : p.isBestValue || p.IsBestValue
                    ? 'Best Value'
                    : null),
              isPopular: Boolean(p.isPopular || p.IsPopular),
              durationMonths: durMonths,
              monthlyRate: Math.round(disc / durMonths),
              originalPrice: orig,
              discountPrice: disc,
              originalPriceUsd: Number(p.originalPriceUsd ?? p.OriginalPriceUsd ?? 0) || null,
              discountPriceUsd: Number(p.discountPriceUsd ?? p.DiscountPriceUsd ?? 0) || null,
              pctOff,
              summary:
                p.description ||
                p.Description ||
                (contactsVal > 0
                  ? `${contactsVal} Verified Contact Unlocks included`
                  : 'Direct Halal Chat Messaging included'),
              contacts: contactsVal,
              allowAudioCall: allowAudio,
              allowVideoCall: allowVideo,
              totalAudioMinutes: audioMins,
              totalVideoMinutes: videoMins,
              features: parsedFeatures,
            });
          });

          const durKeys = Object.keys(grouped);
          const apiUsedFree = Boolean((plansRes as any)?.hasUsedFreePlan);
          if (typeof (plansRes as any)?.hasUsedFreePlan === 'boolean') {
            setHasUsedFreePlan(apiUsedFree);
          }
          if (durKeys.length > 0) {
            try {
              localStorage.setItem('cached_subscription_plans', JSON.stringify(grouped));
            } catch {}
            setDynamicPlansConfig(grouped);
            setAvailableDurations(durKeys);
            const freeDur = durKeys.find((k) => grouped[k]?.some((x) => Number(x.discountPrice) <= 0));
            const defaultDur =
              freeDur && !apiUsedFree
                ? freeDur
                : durKeys.includes('3 Months')
                  ? '3 Months'
                  : durKeys[0];
            setSelectedDuration(defaultDur);
            const firstGroup = grouped[defaultDur];
            const preferred =
              firstGroup.find(
                (x) =>
                  Number(x.discountPrice) <= 0 ||
                  x.isPopular ||
                  String(x.badge || '').toLowerCase().includes('best') ||
                  String(x.name || '').toLowerCase().includes('gold')
              ) || firstGroup[0];
            if (preferred) setSelectedPlanId(preferred.id);
          }
        }
      } catch (err) {
        console.error('Error loading subscription plans:', err);
      }

      const token = getAuthToken();
      if (token) {
        try {
          const subRes = await fetchActiveSubscriptionApi(token);
          if (subRes && subRes.success) {
            setActiveSub(subRes.data ?? null);
            syncSubscriptionToStorage(subRes.data ?? null);
          }
        } catch {}

        try {
          setLoadingHistory(true);
          const histRes = await fetchSubscriptionHistoryApi(token);
          setLoadingHistory(false);
          if (histRes && histRes.success && Array.isArray(histRes.data)) {
            setHistoryList(histRes.data);
            const usedFree = histRes.data.some((h: any) => {
              const paid = Number(h.finalPaidAmount ?? h.FinalPaidAmount ?? h.amountPaid ?? h.AmountPaid ?? h.price ?? h.Price ?? 1);
              return !Number.isNaN(paid) && paid <= 0;
            });
            if (usedFree) setHasUsedFreePlan(true);
          }
        } catch {
          setLoadingHistory(false);
        }
      }

      try {
        const gwRes = await fetchActivePaymentGatewaysApi();
        if (gwRes.success && gwRes.data.length > 0) {
          setActiveGateways(gwRes.data);
          setSelectedGateway(gwRes.defaultGateway || gwRes.data[0].gatewayCode);
        }
      } catch {}
    };

    loadAll();
  }, []);

  const currentPlans =
    dynamicPlansConfig[selectedDuration] ||
    dynamicPlansConfig['3 Months'] ||
    Object.values(dynamicPlansConfig)[0] ||
    [];
  const activePlan = currentPlans.find((p) => p.id === selectedPlanId) || currentPlans[0];

  const handleDurationChange = (dur: string) => {
    setSelectedDuration(dur);
    const plansForDur = dynamicPlansConfig[dur] || [];
    const preferred =
      plansForDur.find(
        (x) =>
          x.isPopular ||
          String(x.badge || '').toLowerCase().includes('best') ||
          String(x.name || '').toLowerCase().includes('gold')
      ) || plansForDur[0];
    if (preferred) setSelectedPlanId(preferred.id);
    setAppliedPromo(null);
  };

  const handleApplyPromo = async () => {
    if (!promoInput.trim() || !activePlan) return;
    const token = getAuthToken();
    if (!token) {
      showToast('Please login to apply a promo code.', 'error');
      return;
    }
    setValidatingPromo(true);
    const res = await validatePromoCodeApi(promoInput.trim(), activePlan.backendPlanId, token);
    setValidatingPromo(false);
    if (res && res.success) {
      setAppliedPromo({
        code: res.code || promoInput.trim().toUpperCase(),
        discountAmount: res.discountAmount || 0,
      });
      showToast(res.message || 'Promo code applied!', 'success');
    } else {
      showToast(res?.message || 'Invalid promo code.', 'error');
    }
  };

  const handlePurchase = async () => {
    if (!activePlan) return;
    const token = getAuthToken();
    if (!token) {
      showToast('Please login to upgrade membership.', 'error');
      router.push('/login');
      return;
    }

    const currentFinalPrice = Math.max(
      0,
      Number(activePlan.discountPrice ?? 0) - Number(appliedPromo?.discountAmount ?? 0)
    );

    // 1. ZERO-PRICE (FREE) PLAN: Skip payment gateway, enforce one-time free guard
    if (currentFinalPrice <= 0) {
      if (hasUsedFreePlan) {
        showToast('You have already availed a free plan once. Please select a paid plan.', 'error');
        return;
      }
      setPurchasing(true);
      try {
        const directRes = await purchaseSubscriptionApi(
          activePlan.backendPlanId,
          appliedPromo ? appliedPromo.code : null,
          token
        );
        if (directRes && directRes.success) {
          setHasUsedFreePlan(true);
          showToast(directRes.message || 'Free VIP Membership activated successfully!', 'success');
          try {
            const freshSub = await fetchActiveSubscriptionApi(token);
            if (freshSub && freshSub.success && freshSub.data) {
              syncSubscriptionToStorage(freshSub.data);
            }
          } catch {}
          setTimeout(() => router.push('/dashboard'), 900);
        } else {
          if ((directRes as any)?.code === 'FREE_PLAN_ALREADY_USED') setHasUsedFreePlan(true);
          showToast(directRes?.message || 'Unable to activate free membership.', 'error');
        }
      } finally {
        setPurchasing(false);
      }
      return;
    }

    // 2. PAID PLAN (currentFinalPrice > 0): NEVER activate without payment gateway!
    if (activeGateways.length === 0) {
      showToast('Online payment gateway is being activated soon. Paid plans cannot be activated right now.', 'error');
      return;
    }

    setPurchasing(true);
    try {

      const checkoutRes = await launchGatewayCheckout({
        purpose: 'SUBSCRIPTION',
        planId: activePlan.backendPlanId,
        promoCode: appliedPromo ? appliedPromo.code : null,
        preferredGateway: selectedGateway || null,
        token,
      });

      if (checkoutRes.status === 'REDIRECTING') {
        showToast(checkoutRes.message || 'Redirecting to payment gateway...', 'success');
        return;
      }

      if (checkoutRes.success && checkoutRes.status === 'SUCCESS') {
        showToast(checkoutRes.message || 'Payment verified & membership activated!', 'success');
        try {
          const freshSub = await fetchActiveSubscriptionApi(token);
          if (freshSub && freshSub.success && freshSub.data) {
            syncSubscriptionToStorage(freshSub.data);
          }
        } catch {}
        setTimeout(() => router.push('/dashboard'), 1200);
      } else {
        showToast(
          checkoutRes?.message || `Payment ${checkoutRes?.status || 'FAILED'}: Membership was not activated.`,
          'error'
        );
      }
    } finally {
      setPurchasing(false);
    }
  };

  const basePrice = activePlan ? activePlan.discountPrice : 0;
  const originalPrice = activePlan ? activePlan.originalPrice : 0;
  const promoDiscountAmount = appliedPromo ? appliedPromo.discountAmount : 0;
  const finalPrice = Math.max(0, basePrice - promoDiscountAmount);
  const totalSavings = Math.max(0, originalPrice - finalPrice);

  const isActivePaid = Boolean(
    activeSub &&
      !(activeSub.isExpired || activeSub.IsExpired) &&
      (activeSub.isPaid || activeSub.IsPaid || activeSub.isActive || activeSub.IsActive)
  );

  const handleBack = () => {
    if (typeof window !== 'undefined') {
      const last = sessionStorage.getItem('last_browse_page');
      if (last && last !== '/dashboard/membership') {
        router.push(last);
        return;
      }
      if (window.history.length > 1) {
        router.back();
        return;
      }
    }
    router.push('/dashboard/my-profile');
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans pb-28 lg:pb-8 lg:pt-20 relative selection:bg-[#E21E5B] selection:text-white">
      {/* TOAST */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: -30, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -15, scale: 0.96 }}
            className={`fixed top-5 left-1/2 -translate-x-1/2 z-[9999] px-5 py-3 rounded-2xl shadow-xl border flex items-center gap-2 text-xs font-bold ${
              toastMsg.type === 'success'
                ? 'bg-emerald-950 text-emerald-50 border-emerald-500/40'
                : 'bg-rose-950 text-rose-50 border-rose-500/40'
            }`}
          >
            {toastMsg.type === 'success' ? (
              <CheckCircle size={16} className="text-emerald-400" />
            ) : (
              <AlertCircle size={16} className="text-rose-400" />
            )}
            <span>{toastMsg.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SLIM STICKY TOP BAR */}
      <header className="sticky top-0 lg:top-20 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-5xl mx-auto px-4 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={handleBack}
              className="lg:hidden w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 active:scale-95 transition cursor-pointer shrink-0"
              aria-label="Go Back"
            >
              <ChevronLeft size={18} className="stroke-[2.4]" />
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <h1 className="text-[15px] sm:text-base font-extrabold tracking-tight text-slate-900 truncate">
                VIP Membership Plans
              </h1>
              {isActivePaid && (
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold shrink-0">
                  <Sparkles size={11} />
                  {activeSub.planName || activeSub.PlanName} &bull;{' '}
                  {activeSub.remainingContacts ?? activeSub.RemainingContacts ?? 0} contacts
                  {Number(activeSub.remainingAudioMinutes ?? activeSub.RemainingAudioMinutes ?? 0) > 0 && (
                    <> &bull; ðŸ“ž {activeSub.remainingAudioMinutes ?? activeSub.RemainingAudioMinutes}m</>
                  )}
                  {Number(activeSub.remainingVideoMinutes ?? activeSub.RemainingVideoMinutes ?? 0) > 0 && (
                    <> &bull; ðŸ“¹ {activeSub.remainingVideoMinutes ?? activeSub.RemainingVideoMinutes}m</>
                  )}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowHistoryModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
            >
              <History size={13} className="text-slate-500" />
              <span>Receipts</span>
              {historyList.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-slate-200 text-slate-800 text-[10px] font-extrabold">
                  {historyList.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowHelpModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFF2F6] hover:bg-[#FFE3EC] border border-rose-200/70 text-[#d91b5c] text-xs font-bold transition cursor-pointer"
            >
              <HelpCircle size={13} />
              <span className="hidden sm:inline">Need Help?</span>
              <span className="sm:hidden">Help</span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN ZERO-SCROLL CONTENT AREA */}
      <main className="max-w-5xl mx-auto px-4 pt-3.5 sm:pt-4 space-y-3.5">
        {/* MOBILE ACTIVE PLAN COMPACT PILL */}
        {isActivePaid && (
          <div className="sm:hidden flex flex-col gap-1.5 bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 rounded-xl text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-bold text-emerald-900 truncate">
                <Sparkles size={13} className="text-emerald-600 shrink-0" />
                <span className="truncate">Active: {activeSub.planName || activeSub.PlanName}</span>
              </div>
              <span className="text-[11px] font-extrabold text-emerald-700 shrink-0">
                {activeSub.remainingContacts ?? activeSub.RemainingContacts ?? 0} contacts left
              </span>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-bold text-emerald-800">
              <span>
                ðŸ“ž Audio: {Number(activeSub.remainingAudioMinutes ?? activeSub.RemainingAudioMinutes ?? 0) > 0
                  ? `${activeSub.remainingAudioMinutes ?? activeSub.RemainingAudioMinutes} mins left`
                  : 'Not in plan'}
              </span>
              <span>&bull;</span>
              <span>
                ðŸ“¹ Video: {Number(activeSub.remainingVideoMinutes ?? activeSub.RemainingVideoMinutes ?? 0) > 0
                  ? `${activeSub.remainingVideoMinutes ?? activeSub.RemainingVideoMinutes} mins left`
                  : 'Not in plan'}
              </span>
            </div>
          </div>
        )}

        {/* COMPACT DURATION PILL BAR + SUBTITLE ON SAME ROW (DESKTOP) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="inline-flex items-center p-1 rounded-full bg-slate-100 border border-slate-200/70 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {availableDurations.map((dur) => {
              const active = selectedDuration === dur;
              return (
                <button
                  key={dur}
                  type="button"
                  onClick={() => handleDurationChange(dur)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#E21E5B] text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {dur}
                </button>
              );
            })}
          </div>

          <p className="text-xs text-slate-500 font-medium hidden sm:flex items-center gap-1.5">
            <Crown size={13} className="text-amber-500 fill-amber-400" />
            <span>Select any plan to inspect its full benefits instantly</span>
          </p>
        </div>

        {/* 2-COLUMN ZERO-SCROLL WORKSPACE (Desktop) / COMPACT INLINE-EXPAND CARDS (Mobile) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start">
          {/* LEFT COLUMN: CRISP PLAN CARDS STACK */}
          <div className="lg:col-span-7 space-y-2.5">
            {currentPlans.length === 0 ? (
              <div className="space-y-2.5">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-24 rounded-2xl shimmer-luxury border border-slate-100"
                  />
                ))}
              </div>
            ) : (
              currentPlans.map((plan) => {
                const isSelected = plan.id === selectedPlanId;
                return (
                  <div
                    key={plan.id}
                    onClick={() => setSelectedPlanId(plan.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedPlanId(plan.id);
                      }
                    }}
                    className={`relative rounded-2xl transition-all cursor-pointer overflow-hidden border ${
                      isSelected
                        ? 'bg-[#FFF8FA] border-[#E21E5B] ring-1 ring-[#E21E5B]/25 shadow-[0_6px_22px_rgba(226,30,91,0.09)]'
                        : 'bg-white border-slate-200 hover:border-rose-200 hover:bg-slate-50/40'
                    }`}
                  >
                    {/* Unique Nikah Qubool Left Vertical Accent Rail */}
                    <div
                      className={`absolute inset-y-0 left-0 w-1.5 transition-colors ${
                        isSelected ? 'bg-gradient-to-b from-[#E21E5B] to-[#F43F5E]' : 'bg-transparent'
                      }`}
                    />

                    <div className="pl-4 pr-3.5 py-3 sm:pl-5 sm:pr-4 sm:py-3.5">
                      <div className="flex items-center justify-between gap-3">
                        {/* LEFT: Radio + Plan Title + Badges + Tagline */}
                        <div className="flex items-start gap-3 min-w-0">
                          <span
                            className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                              isSelected
                                ? 'border-[#E21E5B] bg-[#E21E5B]'
                                : 'border-slate-300 bg-white'
                            }`}
                          >
                            {isSelected && <Check size={11} className="text-white stroke-[3.5]" />}
                          </span>

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h3 className="text-[15px] font-extrabold text-slate-900 leading-tight">
                                {plan.name}
                              </h3>

                              {plan.badge && (
                                <span
                                  className={`text-[9.5px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                    isSelected
                                      ? 'bg-[#E21E5B] text-white'
                                      : 'bg-rose-50 text-[#d91b5c] border border-rose-200/70'
                                  }`}
                                >
                                  {plan.badge}
                                </span>
                              )}

                              <span className="inline-flex items-center gap-1 text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                                <PhoneCall size={10} className="text-[#d91b5c]" />
                                {plan.contacts > 0 ? `${plan.contacts} Contacts` : 'Chat Only'}
                              </span>
                            </div>

                            <p className="text-xs text-slate-500 font-medium mt-1 line-clamp-1">
                              {plan.summary}
                            </p>
                          </div>
                        </div>

                        {/* RIGHT: Price + Strikethrough + Monthly Rate + % Off */}
                        <div className="text-right shrink-0">
                          <div className="flex items-baseline justify-end gap-1.5">
                            {plan.originalPrice > plan.discountPrice && (
                              <span className="text-[11px] text-slate-400 line-through font-medium">
                                {formatMoney(plan.originalPrice, plan.originalPriceUsd)}
                              </span>
                            )}
                            <span className={`text-lg font-black leading-none ${plan.discountPrice <= 0 ? 'text-emerald-600' : 'text-slate-900'}`}>
                              {plan.discountPrice <= 0 ? 'FREE' : formatMoney(plan.discountPrice, plan.discountPriceUsd)}
                            </span>
                          </div>
                          <div className="flex items-center justify-end gap-1.5 mt-1">
                            <span className="text-[11px] text-slate-500 font-semibold">
                              {plan.discountPrice <= 0 ? `${formatMoney(0)}/mo` : `${formatMoney(plan.monthlyRate)}/mo`}
                            </span>
                            {plan.pctOff > 0 && (
                              <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-1.5 py-0.2 rounded">
                                {plan.pctOff}% OFF
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* MOBILE-ONLY AUTO-EXPANDED FEATURES INSIDE THE SELECTED CARD (NO EXTRA SCROLL) */}
                      <AnimatePresence initial={false}>
                        {isSelected && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.18 }}
                            className="lg:hidden overflow-hidden"
                          >
                            <div className="mt-3 pt-2.5 border-t border-rose-200/60 grid grid-cols-1 gap-1.5">
                              {plan.features.map((feat: string, idx: number) => (
                                <div
                                  key={idx}
                                  className="flex items-start gap-2 text-xs text-slate-700 font-medium"
                                >
                                  <Check
                                    size={14}
                                    className="text-[#E21E5B] stroke-[3] shrink-0 mt-0.5"
                                  />
                                  <span className="leading-snug">{feat}</span>
                                </div>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                );
              })
            )}

            {/* MOBILE-ONLY PROMO CODE STRIP (Compact right below cards) */}
            <div className="lg:hidden bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <button
                type="button"
                onClick={() => setIsPromoOpen(!isPromoOpen)}
                className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-slate-800 hover:bg-slate-50 transition cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Tag size={14} className="text-[#E21E5B]" />
                  <span>
                    {appliedPromo
                      ? `Promo Applied: ${appliedPromo.code} (-â‚¹${appliedPromo.discountAmount})`
                      : 'Have a promo or referral code?'}
                  </span>
                </div>
                {isPromoOpen ? (
                  <ChevronUp size={16} className="text-slate-400" />
                ) : (
                  <ChevronDown size={16} className="text-slate-400" />
                )}
              </button>

              <AnimatePresence>
                {isPromoOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden border-t border-slate-100 p-3 bg-slate-50/70"
                  >
                    {!appliedPromo ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={promoInput}
                          onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                          placeholder="Enter code (e.g. NIKAH20)"
                          className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold uppercase tracking-wider outline-none focus:border-[#E21E5B]"
                        />
                        <button
                          type="button"
                          onClick={handleApplyPromo}
                          disabled={validatingPromo || !promoInput.trim()}
                          className="px-4 py-2 bg-[#E21E5B] hover:bg-[#b8164d] text-white rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50"
                        >
                          {validatingPromo ? '...' : 'Apply'}
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 text-xs font-bold text-emerald-800">
                        <span>
                          {appliedPromo.code} applied â€” â‚¹{appliedPromo.discountAmount} off
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setAppliedPromo(null);
                            setPromoInput('');
                          }}
                          className="text-rose-600 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* RIGHT COLUMN (DESKTOP): LIVE PLAN DETAILS + INSTANT CHECKOUT â€” ZERO SCROLLING! */}
          {activePlan && (
            <aside className="hidden lg:block lg:col-span-5 sticky top-36">
              <div className="rounded-2xl bg-white border border-slate-200 shadow-[0_10px_35px_rgba(15,23,42,0.06)] overflow-hidden">
                {/* Top Summary Header */}
                <div className="bg-gradient-to-r from-[#FFF5F8] via-white to-[#FFF9F2] px-5 py-4 border-b border-slate-100">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#d91b5c] block">
                        Included In Selected Plan
                      </span>
                      <h2 className="text-lg font-black text-slate-900 leading-tight mt-0.5">
                        {activePlan.name}{' '}
                        <span className="text-sm font-bold text-slate-400">
                          &bull; {selectedDuration}
                        </span>
                      </h2>
                    </div>
                    {totalSavings > 0 && (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-extrabold shrink-0">
                        Save â‚¹{totalSavings.toLocaleString('en-IN')}
                      </span>
                    )}
                  </div>

                  {/* Quick Highlight Chips */}
                  <div className="flex items-center gap-2 mt-2.5 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-rose-100 text-[11px] font-bold text-slate-800 shadow-2xs">
                      <PhoneCall size={12} className="text-[#E21E5B]" />
                      {activePlan.contacts > 0
                        ? `${activePlan.contacts} Verified Contacts`
                        : 'Chat Messaging Only'}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200/80 text-[11px] font-bold text-slate-700 shadow-2xs">
                      <Crown size={12} className="text-amber-500 fill-amber-400" />
                      â‚¹{activePlan.monthlyRate.toLocaleString('en-IN')}/month
                    </span>
                  </div>
                </div>

                {/* Live Features Checklist */}
                <div className="px-5 py-4 space-y-2.5">
                  {activePlan.features.map((feat: string, idx: number) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2.5 text-[13px] text-slate-700 font-medium"
                    >
                      <span className="w-5 h-5 rounded-full bg-[#FFF1F5] text-[#E21E5B] flex items-center justify-center shrink-0 mt-0.5">
                        <Check size={12} className="stroke-[3]" />
                      </span>
                      <span className="leading-snug">{feat}</span>
                    </div>
                  ))}
                </div>

                {/* Compact Inline Promo Strip */}
                <div className="px-5 pb-3">
                  <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setIsPromoOpen(!isPromoOpen)}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold text-slate-700 hover:bg-slate-100/70 transition cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Tag size={13} className="text-[#E21E5B]" />
                        {appliedPromo
                          ? `Promo: ${appliedPromo.code} (-â‚¹${appliedPromo.discountAmount})`
                          : 'Apply Promo Code'}
                      </span>
                      {isPromoOpen ? (
                        <ChevronUp size={15} className="text-slate-400" />
                      ) : (
                        <ChevronDown size={15} className="text-slate-400" />
                      )}
                    </button>

                    <AnimatePresence>
                      {isPromoOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden border-t border-slate-200/70 p-2.5 bg-white"
                        >
                          {!appliedPromo ? (
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={promoInput}
                                onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                                placeholder="Enter code (e.g. NIKAH20)"
                                className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold uppercase tracking-wider outline-none focus:border-[#E21E5B] focus:bg-white"
                              />
                              <button
                                type="button"
                                onClick={handleApplyPromo}
                                disabled={validatingPromo || !promoInput.trim()}
                                className="px-3.5 py-1.5 bg-[#E21E5B] hover:bg-[#b8164d] text-white rounded-lg text-xs font-bold cursor-pointer disabled:opacity-50"
                              >
                                {validatingPromo ? '...' : 'Apply'}
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5 text-xs font-bold text-emerald-800">
                              <span>
                                {appliedPromo.code} (-â‚¹{appliedPromo.discountAmount})
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setAppliedPromo(null);
                                  setPromoInput('');
                                }}
                                className="text-rose-600 hover:underline cursor-pointer"
                              >
                                Remove
                              </button>
                            </div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Instant Checkout Footer inside Card */}
                <div className="px-5 py-4 bg-slate-50/70 border-t border-slate-100 space-y-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-bold text-slate-500">Total Payable</span>
                    <div className="flex items-baseline gap-2">
                      {originalPrice > finalPrice && (
                        <span className="text-xs text-slate-400 line-through font-medium">
                          {formatMoney(originalPrice, activePlan?.originalPriceUsd)}
                        </span>
                      )}
                      <span className={`text-2xl font-black ${finalPrice <= 0 ? 'text-emerald-600' : 'text-slate-900'}`}>
                        {finalPrice <= 0 ? 'FREE (â‚¹0)' : formatMoney(finalPrice, appliedPromo ? null : activePlan?.discountPriceUsd)}
                      </span>
                    </div>
                  </div>

                  {finalPrice > 0 && activeGateways.length > 1 && (
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-bold text-slate-500 block">
                        Choose Payment Gateway (Auto-Backup Enabled)
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {activeGateways.map((gw) => {
                          const sel = (selectedGateway || activeGateways[0].gatewayCode) === gw.gatewayCode;
                          return (
                            <button
                              key={gw.gatewayCode}
                              type="button"
                              onClick={() => setSelectedGateway(gw.gatewayCode)}
                              className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                                sel
                                  ? 'border-[#E21E5B] bg-rose-50 text-[#E21E5B]'
                                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                              }`}
                            >
                              {gw.displayName.split(' ')[0]}
                              {gw.isDefault ? ' â˜…' : ''}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handlePurchase}
                    disabled={purchasing || (finalPrice <= 0 && hasUsedFreePlan)}
                    className={`w-full py-3.5 px-5 ${
                      finalPrice <= 0 && !hasUsedFreePlan
                        ? 'bg-gradient-to-r from-emerald-600 to-teal-600'
                        : 'bg-gradient-to-r from-[#E21E5B] to-[#C2185B]'
                    } hover:brightness-105 text-white font-bold text-sm rounded-full shadow-md shadow-rose-900/15 active:scale-[0.99] transition cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed`}
                  >
                    {purchasing ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        <span>{finalPrice <= 0 ? 'Activating Free Plan...' : 'Processing Secure Checkout...'}</span>
                      </>
                    ) : finalPrice <= 0 && hasUsedFreePlan ? (
                      <span>Free Plan Already Used</span>
                    ) : finalPrice <= 0 ? (
                      <>
                        <span>Activate Free Plan ({formatMoney(0)})</span>
                        <ArrowRight size={16} />
                      </>
                    ) : activeGateways.length === 0 ? (
                      <span>Payment Gateway Coming Soon</span>
                    ) : (
                      <>
                        <span>Pay {formatMoney(finalPrice, appliedPromo ? null : activePlan?.discountPriceUsd)} &amp; Activate</span>
                        <ArrowRight size={16} />
                      </>
                    )}
                  </button>

                  <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 font-medium">
                    <ShieldCheck size={13} className="text-emerald-600 shrink-0" />
                    <span>Instant Activation &bull; 100% Secure &bull; Official Payment Receipt</span>
                  </div>
                </div>
              </div>
            </aside>
          )}
        </div>
      </main>

      {/* MOBILE-ONLY FIXED CHECKOUT BAR */}
      {activePlan && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-3 pb-[max(env(safe-area-inset-bottom,0px),12px)] shadow-[0_-6px_22px_rgba(15,23,42,0.06)]">
          <div className="max-w-xl mx-auto flex items-center justify-between gap-3">
            <div>
              <span className="text-[10.5px] font-bold text-slate-400 block leading-none">
                {activePlan.name} &bull; {selectedDuration}
              </span>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className={`text-xl font-black ${finalPrice <= 0 ? 'text-emerald-600' : 'text-slate-900'}`}>
                  {finalPrice <= 0 ? 'FREE' : formatMoney(finalPrice, appliedPromo ? null : activePlan?.discountPriceUsd)}
                </span>
                {originalPrice > finalPrice && (
                  <span className="text-xs text-slate-400 line-through">
                    {formatMoney(originalPrice, activePlan?.originalPriceUsd)}
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handlePurchase}
              disabled={purchasing || (finalPrice <= 0 && hasUsedFreePlan)}
              className={`flex-1 max-w-[230px] py-3 px-4 ${
                finalPrice <= 0 && !hasUsedFreePlan
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600'
                  : 'bg-gradient-to-r from-[#E21E5B] to-[#C2185B]'
              } text-white font-bold text-sm rounded-full shadow-md shadow-rose-900/15 active:scale-[0.99] transition cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed`}
            >
              {purchasing ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>{finalPrice <= 0 ? 'Activating...' : 'Processing...'}</span>
                </>
              ) : finalPrice <= 0 && hasUsedFreePlan ? (
                <span>Already Used</span>
              ) : finalPrice <= 0 ? (
                <>
                  <span>Activate Free</span>
                  <ArrowRight size={15} />
                </>
              ) : activeGateways.length === 0 ? (
                <span>Coming Soon</span>
              ) : (
                <>
                  <span>Pay {formatMoney(finalPrice, appliedPromo ? null : activePlan?.discountPriceUsd)}</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* PAST ORDERS & GST RECEIPTS MODAL */}
      <AnimatePresence>
        {showHistoryModal && (
          <div className="fixed inset-0 z-[9998] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-100 overflow-hidden max-h-[82vh] flex flex-col"
            >
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <History size={17} className="text-[#E21E5B]" />
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Past Orders &amp; Payment Receipts
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHistoryModal(false)}
                  className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-4 overflow-y-auto space-y-2.5">
                {loadingHistory ? (
                  <div className="py-10 text-center text-xs text-slate-400">
                    Loading your receipts...
                  </div>
                ) : historyList.length === 0 ? (
                  <div className="py-10 text-center space-y-1">
                    <FileText size={28} className="mx-auto text-slate-300" />
                    <p className="text-xs font-bold text-slate-600">No past orders yet</p>
                    <p className="text-[11px] text-slate-400">
                      Your official payment receipts will appear here after upgrading.
                    </p>
                  </div>
                ) : (
                  historyList.map((item, idx) => {
                    const subId =
                      item.subscriptionId ??
                      item.SubscriptionId ??
                      item.userSubId ??
                      item.UserSubId ??
                      idx + 1;
                    const pName = item.planName ?? item.PlanName ?? 'VIP Plan';
                    const pPrice = Number(
                      item.price ?? item.Price ?? item.amountPaid ?? item.AmountPaid ?? 0
                    );
                    const start = formatISTDate(
                      item.startDate ?? item.StartDate ?? item.paymentDate
                    );
                    const end = formatISTDate(
                      item.endDate ?? item.EndDate ?? item.expiryDate ?? item.ExpiryDate
                    );
                    const txn =
                      item.paymentId ??
                      item.PaymentId ??
                      item.transactionId ??
                      item.TransactionId ??
                      `TXN-${subId}`;
                    const isAct = Boolean(item.isCurrentlyActive ?? item.IsCurrentlyActive);

                    return (
                      <div
                        key={subId}
                        className="p-3.5 bg-slate-50/70 rounded-2xl border border-slate-200/80 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-extrabold text-slate-900 truncate">
                              {pName}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                                isAct
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-slate-200/70 text-slate-600'
                              }`}
                            >
                              {isAct ? 'Active' : 'Past'}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-500 font-medium block mt-0.5">
                            {start} &bull; â‚¹{pPrice.toLocaleString('en-IN')}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setShowHistoryModal(false);
                            setSelectedInvoice({
                              ...item,
                              pName,
                              pPrice,
                              start,
                              end,
                              txn,
                              isActive: isAct,
                            });
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#FFF1F5] hover:bg-[#FFE3EC] text-[#d91b5c] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <FileText size={12} />
                          <span>Invoice</span>
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ADVISOR HELP MODAL */}
      <AnimatePresence>
        {showHelpModal && (
          <div className="fixed inset-0 z-[10000] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-4 border border-slate-100 relative"
            >
              <button
                type="button"
                onClick={() => setShowHelpModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 cursor-pointer p-1"
              >
                <X size={19} />
              </button>

              <div className="text-center space-y-1.5 pt-1">
                <img
                  src="/nikah-qubool-logo-trimmed.png"
                  alt="Nikah Qubool"
                  className="h-8 w-auto mx-auto object-contain mb-2"
                />
                <h3 className="text-base font-bold text-slate-900">Need Help Picking a Plan?</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Speak with a Nikah Qubool relationship advisor on WhatsApp or phone.
                </p>
              </div>

              <div className="space-y-2.5">
                <a
                  href="https://wa.me/918679077002?text=Assalamu%20Alaikum%20Nikah%20Qubool%2C%20I%20need%20help%20choosing%20a%20VIP%20membership%20plan."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-2xl flex items-center justify-center gap-2 transition"
                >
                  <MessageSquare size={15} />
                  <span>WhatsApp Advisor</span>
                </a>
                <a
                  href="tel:+918679077002"
                  className="w-full py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-2xl flex items-center justify-center gap-2 transition"
                >
                  <Phone size={15} />
                  <span>Call +91 86790 77002</span>
                </a>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* OFFICIAL NIKAH QUBOOL BRANDED TAX INVOICE MODAL */}
      <AnimatePresence>
        {selectedInvoice && (
          <div className="fixed inset-0 z-[10000] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full border border-slate-200 overflow-hidden relative my-auto"
            >
              <div className="print:hidden bg-slate-900 text-white px-6 py-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText size={17} className="text-[#E21E5B]" />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Official Payment Receipt
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3.5 py-1.5 bg-[#E21E5B] hover:bg-[#b8164d] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <Printer size={14} />
                    <span>Print / PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedInvoice(null)}
                    className="p-1.5 rounded-full hover:bg-white/10 text-white/80 cursor-pointer"
                  >
                    <X size={19} />
                  </button>
                </div>
              </div>

              <div className="h-1.5 bg-gradient-to-r from-[#E21E5B] via-[#F43F5E] to-[#D97706]" />

              <div className="p-6 sm:p-9 space-y-6 text-slate-800">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                  <div className="space-y-1.5">
                    <img
                      src="/nikah-qubool-logo-trimmed.png"
                      alt="Nikah Qubool Logo"
                      className="h-12 w-auto object-contain"
                    />
                    <p className="text-[10.5px] text-slate-500 font-medium">
                      Nikah Qubool Matrimony Private Limited &bull; CIN: <span className="font-mono font-semibold text-slate-700">U96091UP2026PTC255730</span>
                    </p>
                    <p className="text-[10px] text-slate-400">
                      SA-15, Deen Dayal Puram, Bareilly, UP 243001 &bull; support@nikahqubool.in / info@nikahqubool.in
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <span className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[10px] font-extrabold uppercase tracking-wider inline-block mb-1">
                      Payment Receipt &bull; Paid
                    </span>
                    <div className="text-xs font-bold text-slate-900 font-mono">
                      #{selectedInvoice.txn}
                    </div>
                    <div className="text-[11px] font-medium text-slate-500 mt-0.5">
                      Date: {selectedInvoice.start}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#FAF8FA] p-4 rounded-2xl border border-slate-100 text-xs">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400 block tracking-wider">
                      Billed To
                    </span>
                    <strong className="text-slate-900 font-bold text-sm block mt-0.5">
                      {userDetails.fullName || userDetails.FullName || 'Valued Member'}
                    </strong>
                    <span className="text-slate-600 block">
                      {userDetails.mobileNumber || userDetails.MobileNumber || ''}
                    </span>
                    <span className="text-slate-500 block">
                      {userDetails.email || userDetails.Email || ''}
                    </span>
                  </div>
                  <div className="sm:text-right">
                    <span className="text-[10px] font-bold uppercase text-slate-400 block tracking-wider">
                      Membership Validity
                    </span>
                    <span className="text-slate-800 font-semibold block mt-0.5">
                      Activated: {selectedInvoice.start}
                    </span>
                    <span className="text-slate-800 font-semibold block">
                      Valid Until: {selectedInvoice.end}
                    </span>
                    <span className="text-emerald-600 font-bold block">
                      Status: {selectedInvoice.isActive ? 'Active' : 'Completed'}
                    </span>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-2xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold tracking-wider">
                      <tr>
                        <th className="py-3 px-4">Service Description</th>
                        <th className="py-3 px-4 text-center">Qty</th>
                        <th className="py-3 px-4 text-right">Amount (INR)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <tr>
                        <td className="py-4 px-4">
                          <span className="text-slate-900 font-bold block">
                            {selectedInvoice.pName} Membership
                          </span>
                          <span className="text-[11px] text-slate-500 block mt-0.5">
                            Direct Verified Contact Unlocks &bull; Unlimited Halal Chat &bull; VIP Privileges
                          </span>
                        </td>
                        <td className="py-4 px-4 text-center text-slate-500 font-medium">1</td>
                        <td className="py-4 px-4 text-right text-slate-900 font-bold">
                          â‚¹{selectedInvoice.pPrice}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="text-xs text-slate-500 space-y-1">
                    <p>
                      Payment Channel:{' '}
                      <strong className="text-slate-800">Online / UPI / Cards</strong>
                    </p>
                    <p>
                      Transaction Ref:{' '}
                      <strong className="font-mono text-slate-800">{selectedInvoice.txn}</strong>
                    </p>
                  </div>
                  <div className="w-full sm:w-64 bg-[#FFF6F9] p-4 rounded-2xl border border-rose-100 space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Plan Fee</span>
                      <span className="font-semibold">â‚¹{selectedInvoice.pPrice}</span>
                    </div>
                    <div className="flex justify-between text-slate-900 font-black text-sm pt-1.5 border-t border-rose-200">
                      <span>Total Paid</span>
                      <span className="text-[#d91b5c]">â‚¹{selectedInvoice.pPrice}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold text-emerald-700">
                    âœ“ Digitally Verified by Nikah Qubool Matrimony Pvt. Ltd.
                  </span>
                  <span>Computer-generated official payment receipt</span>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
