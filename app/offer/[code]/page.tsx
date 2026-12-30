"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Check,
  Clock,
  Gift,
  Lock,
  Loader2,
  ShieldCheck,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { API_BASE_URL, sendOtpApi, verifyOtpApi } from "@/lib/api";
import { getAuthToken, setAuthCookies } from "@/lib/auth";
import { launchGatewayCheckout } from "@/lib/paymentCheckout";
import { syncSubscriptionToStorage } from "@/lib/subscriptionUtils";

interface PersonalOfferData {
  offerCode: string;
  planId: number;
  planName: string;
  originalPrice: number;
  offerPrice: number;
  savings: number;
  baseMonths: number;
  bonusMonths: number;
  totalMonths: number;
  baseContactViews: number;
  bonusContactViews: number;
  totalContactViews: number;
  targetName: string;
  maskedTargetMobile: string;
  isMobileLocked: boolean;
  expiresAtUtc: string;
  isExpired: boolean;
  isUsed: boolean;
  status: string;
}

export default function PersonalOfferPage() {
  const params = useParams();
  const router = useRouter();
  const code = String(params?.code || "").trim();

  const [loading, setLoading] = useState(true);
  const [offer, setOffer] = useState<PersonalOfferData | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [remainingSecs, setRemainingSecs] = useState(0);
  const [paying, setPaying] = useState(false);
  const [paymentDone, setPaymentDone] = useState(false);

  // Inline Quick OTP Login Modal for logged-out users
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginStep, setLoginStep] = useState<1 | 2>(1);
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");

  const fetchOffer = useCallback(async () => {
    if (!code) {
      setErrorMsg("Invalid offer link.");
      setLoading(false);
      return;
    }
    try {
      const res = await fetch(`${API_BASE_URL}/Offer/${encodeURIComponent(code)}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (json?.success && json?.data) {
        setOffer(json.data);
        const expMs = new Date(json.data.expiresAtUtc).getTime();
        setRemainingSecs(Math.max(0, Math.floor((expMs - Date.now()) / 1000)));
      } else {
        setErrorMsg(json?.message || "This personal offer link is invalid or expired.");
      }
    } catch {
      setErrorMsg("Unable to load offer details. Please check your internet connection.");
    } finally {
      setLoading(false);
    }
  }, [code]);

  useEffect(() => {
    fetchOffer();
  }, [fetchOffer]);

  useEffect(() => {
    if (!offer || offer.isExpired || offer.isUsed || remainingSecs <= 0) return;
    const t = setInterval(() => {
      setRemainingSecs((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [offer, remainingSecs]);

  const formatTimer = (totalSec: number) => {
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const startPaymentWithToken = async (token: string) => {
    if (!offer || paying) return;
    setPaying(true);
    try {
      const res = await fetch(`${API_BASE_URL}/Offer/checkout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ offerCode: offer.offerCode }),
      });
      const orderRes = await res.json();
      if (!res.ok || !orderRes?.success) {
        toast.error(orderRes?.message || "Unable to initiate checkout.", { id: "nq-toast" });
        setPaying(false);
        return;
      }

      // Reuse exact same Razorpay / Cashfree / PayU checkout engine
      const checkoutResult = await launchGatewayCheckout({
        token,
        purpose: "SUBSCRIPTION",
        planId: offer.planId,
        costINR: offer.offerPrice,
        promoCode: `OFFER:${offer.offerCode}`,
      });

      if (checkoutResult.status === "SUCCESS") {
        // Apply extra FREE months + bonus contacts & mark offer USED
        await fetch(`${API_BASE_URL}/Offer/finalize`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            offerCode: offer.offerCode,
            orderRef: checkoutResult.orderRef || orderRes.orderRef || "",
            gatewayCode: orderRes.gatewayCode || "RAZORPAY",
          }),
        }).catch(() => {});

        syncSubscriptionToStorage({ isPaid: true, planName: offer.planName });
        setPaymentDone(true);
        toast.success("VIP Membership Activated! Official SMS & Invoice sent.", { id: "nq-toast" });
      } else if (checkoutResult.status !== "CANCELLED") {
        toast.error(checkoutResult.message || "Payment could not be completed.", { id: "nq-toast" });
      }
    } catch {
      toast.error("Payment failed. Please try again.", { id: "nq-toast" });
    } finally {
      setPaying(false);
    }
  };

  const handleClaimClick = () => {
    if (!offer || offer.isExpired || offer.isUsed || remainingSecs <= 0) return;
    const token = getAuthToken();
    if (!token) {
      setAuthError("");
      setLoginStep(1);
      setOtp("");
      setLoginModalOpen(true);
      return;
    }
    startPaymentWithToken(token);
  };

  const handleSendQuickOtp = async () => {
    const clean = mobile.replace(/\D/g, "");
    if (clean.length < 10) {
      setAuthError("Please enter a valid 10-digit mobile number.");
      return;
    }
    setAuthBusy(true);
    setAuthError("");
    try {
      const res: any = await sendOtpApi(clean, "null", "Both");
      if (res?.success === true || res?.success === 1) {
        setLoginStep(2);
      } else {
        setAuthError(res?.message || "Failed to send OTP.");
      }
    } catch {
      setAuthError("Unable to send OTP right now.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleVerifyQuickOtp = async () => {
    const cleanMob = mobile.replace(/\D/g, "");
    const cleanOtp = otp.replace(/\D/g, "");
    if (cleanOtp.length !== 6) {
      setAuthError("Please enter the 6-digit OTP.");
      return;
    }
    setAuthBusy(true);
    setAuthError("");
    try {
      const res: any = await verifyOtpApi({
        action: "WEB_AUTH",
        fullName: "",
        mobileNumber: cleanMob,
        otpCode: cleanOtp,
        email: null,
        gender: null,
        profileCreatedFor: 0,
      });
      const tok = res?.token || res?.Token || res?.data?.token || res?.data?.Token;
      if ((res?.success === true || res?.success === 1) && tok) {
        setAuthCookies(res);
        setLoginModalOpen(false);
        await startPaymentWithToken(tok);
      } else {
        setAuthError(res?.message || "Invalid or expired OTP.");
      }
    } catch {
      setAuthError("OTP verification failed. Please try again.");
    } finally {
      setAuthBusy(false);
    }
  };

  const isUnavailable = Boolean(offer && (offer.isExpired || offer.isUsed || remainingSecs <= 0));

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-4 sm:p-6 font-sans text-slate-900">
      <div className="w-full max-w-[420px] bg-white rounded-[28px] shadow-[0_20px_60px_rgba(15,23,42,0.12)] border border-slate-200/80 overflow-hidden">
        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center gap-3 text-slate-400">
            <Loader2 size={30} className="animate-spin text-[#d91b5c]" />
            <p className="text-xs font-semibold">Loading your personal offer...</p>
          </div>
        ) : errorMsg || !offer ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-rose-50 text-[#d91b5c] flex items-center justify-center">
              <AlertCircle size={28} />
            </div>
            <h1 className="text-lg font-black text-slate-900">Offer Not Available</h1>
            <p className="text-xs text-slate-500 leading-relaxed">{errorMsg}</p>
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="w-full py-3 rounded-xl bg-[#d91b5c] text-white text-sm font-extrabold cursor-pointer"
            >
              Go to Nikah Qubool
            </button>
          </div>
        ) : paymentDone ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 size={36} />
            </div>
            <h1 className="text-xl font-black text-slate-900">VIP Activated!</h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              Your <strong>{offer.planName}</strong>
              {offer.bonusMonths > 0 ? ` (+${offer.bonusMonths} Month Free)` : ""} is now active
              across both the Nikah Qubool App and Website.
            </p>
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="w-full py-3.5 rounded-xl bg-[#d91b5c] hover:bg-[#be1650] text-white text-sm font-extrabold cursor-pointer"
            >
              Start Exploring Matches →
            </button>
          </div>
        ) : (
          <>
            {/* Top Dark Live Countdown Strip (Design 1) */}
            <div className="bg-[#0F172A] text-white px-4 py-2.5 flex items-center justify-center gap-2 text-xs font-bold">
              <Clock size={14} className="text-rose-400" />
              {offer.isUsed ? (
                <span>This personal offer has already been claimed</span>
              ) : isUnavailable ? (
                <span>This personal offer has expired</span>
              ) : (
                <>
                  <span>Personal Offer expires in</span>
                  <span className="px-2 py-0.5 rounded-md bg-[#d91b5c] text-white font-black tabular-nums">
                    {formatTimer(remainingSecs)}
                  </span>
                </>
              )}
            </div>

            {/* Design 1 — Clean Rose Luxury Body */}
            <div className="p-5 sm:p-6 bg-gradient-to-b from-[#FFF9FB] via-white to-white space-y-4">
              <div className="text-center space-y-2">
                <div className="text-[16px] font-black tracking-tight text-slate-900">
                  Nikah <span className="text-[#d91b5c]">Qubool</span> Matrimony
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF1F2] border border-[#FECDD3] text-[#BE123C] text-[11px] font-extrabold">
                  <Gift size={13} />
                  <span>
                    {offer.targetName
                      ? `Exclusive Offer for ${offer.targetName}`
                      : "Exclusive Personal VIP Offer"}
                  </span>
                </div>
              </div>

              {/* Highlight Plan Card */}
              <div className="rounded-2xl bg-white border-[1.6px] border-[#d91b5c] p-4 shadow-[0_10px_28px_rgba(217,27,92,0.10)] space-y-3">
                {offer.bonusMonths > 0 && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 text-white text-[10.5px] font-black shadow-sm">
                    <Sparkles size={12} />
                    <span>
                      +{offer.bonusMonths} MONTH{offer.bonusMonths > 1 ? "S" : ""} FREE • TOTAL{" "}
                      {offer.totalMonths} MONTHS
                    </span>
                  </div>
                )}

                <div>
                  <h1 className="text-[18px] font-black text-slate-900 leading-tight">
                    {offer.planName}
                  </h1>
                  <p className="text-[12px] text-slate-500 mt-0.5">
                    {offer.baseMonths} Month{offer.baseMonths > 1 ? "s" : ""}
                    {offer.bonusMonths > 0 ? ` + ${offer.bonusMonths} Month Extra Free` : ""}
                    {offer.totalContactViews > 0 ? ` • ${offer.totalContactViews} Contacts` : ""}
                  </p>
                </div>

                <div className="flex items-baseline gap-2.5 pt-1">
                  {offer.originalPrice > offer.offerPrice && (
                    <span className="text-[16px] text-slate-400 line-through font-bold">
                      ₹{Math.round(offer.originalPrice).toLocaleString("en-IN")}
                    </span>
                  )}
                  <span className="text-[30px] font-black text-slate-900 tracking-tight">
                    ₹{Math.round(offer.offerPrice).toLocaleString("en-IN")}
                  </span>
                  {offer.savings > 0 && (
                    <span className="px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-700 text-[11px] font-extrabold">
                      Save ₹{Math.round(offer.savings).toLocaleString("en-IN")}
                    </span>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-2">
                  {offer.totalContactViews > 0 && (
                    <div className="flex items-center gap-2 text-[12.5px] text-slate-700 font-semibold">
                      <span className="w-4 h-4 rounded-full bg-rose-50 text-[#d91b5c] flex items-center justify-center shrink-0">
                        <Check size={11} strokeWidth={3} />
                      </span>
                      <span>
                        View <strong>{offer.totalContactViews} Verified Contact Numbers</strong>
                      </span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-[12.5px] text-slate-700 font-semibold">
                    <span className="w-4 h-4 rounded-full bg-rose-50 text-[#d91b5c] flex items-center justify-center shrink-0">
                      <Check size={11} strokeWidth={3} />
                    </span>
                    <span>
                      <strong>Unlimited Direct Chat</strong> with matches
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[12.5px] text-slate-700 font-semibold">
                    <span className="w-4 h-4 rounded-full bg-rose-50 text-[#d91b5c] flex items-center justify-center shrink-0">
                      <Check size={11} strokeWidth={3} />
                    </span>
                    <span>
                      Unlock all <strong>Premium Photos &amp; Full Names</strong>
                    </span>
                  </div>
                  {offer.bonusMonths > 0 && (
                    <div className="flex items-center gap-2 text-[12.5px] text-slate-700 font-semibold">
                      <span className="w-4 h-4 rounded-full bg-rose-50 text-[#d91b5c] flex items-center justify-center shrink-0">
                        <Check size={11} strokeWidth={3} />
                      </span>
                      <span>
                        <strong>+{offer.bonusMonths} Extra Month FREE</strong> added automatically
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {offer.isMobileLocked && (
                <div className="text-center text-[11px] font-semibold text-slate-500">
                  🔒 Reserved for registered mobile <strong>+91 {offer.maskedTargetMobile}</strong>
                </div>
              )}

              <button
                type="button"
                disabled={isUnavailable || paying}
                onClick={handleClaimClick}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#E21E5B] to-[#BE123C] hover:opacity-95 disabled:opacity-45 text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-[0_8px_22px_rgba(217,27,92,0.32)] transition-all cursor-pointer"
              >
                {paying ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Opening Secure Checkout...</span>
                  </>
                ) : offer.isUsed ? (
                  <span>Offer Already Claimed</span>
                ) : isUnavailable ? (
                  <span>Offer Expired</span>
                ) : (
                  <>
                    <span>Claim Offer &amp; Pay ₹{Math.round(offer.offerPrice).toLocaleString("en-IN")}</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>

              <div className="flex items-center justify-center gap-4 text-[11px] font-semibold text-slate-500 pt-1">
                <span className="inline-flex items-center gap-1">
                  <Lock size={12} className="text-emerald-600" /> 100% Secure UPI / Card
                </span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck size={12} className="text-[#d91b5c]" /> Instant App &amp; Web Unlock
                </span>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Inline Quick OTP Login Modal (for Logged-Out Users) */}
      {loginModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-[360px] bg-white rounded-3xl p-5 shadow-2xl space-y-4 relative">
            <button
              type="button"
              onClick={() => !authBusy && setLoginModalOpen(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer"
            >
              <X size={16} />
            </button>

            <div>
              <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#d91b5c]">
                Quick Verification
              </span>
              <h3 className="text-[17px] font-black text-slate-900 mt-0.5">
                {loginStep === 1 ? "Verify Mobile to Claim Offer" : "Enter 6-Digit OTP"}
              </h3>
              <p className="text-[12px] text-slate-500 mt-1">
                {loginStep === 1
                  ? "Verify your Nikah Qubool mobile number and proceed directly to payment."
                  : `OTP sent to +91 ${mobile}`}
              </p>
            </div>

            {loginStep === 1 ? (
              <div className="space-y-3">
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="Enter 10-digit mobile number"
                  value={mobile}
                  onChange={(e) => {
                    setMobile(e.target.value.replace(/\D/g, "").slice(0, 10));
                    setAuthError("");
                  }}
                  className="w-full h-12 px-4 rounded-xl border border-slate-300 focus:border-[#d91b5c] outline-none text-sm font-bold"
                />
                {authError && <p className="text-xs font-semibold text-rose-600">{authError}</p>}
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={handleSendQuickOtp}
                  className="w-full py-3 rounded-xl bg-[#d91b5c] text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                >
                  {authBusy ? <Loader2 size={16} className="animate-spin" /> : "Send OTP →"}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={6}
                  autoComplete="off"
                  placeholder="Enter 6-digit OTP"
                  value={otp}
                  onChange={(e) => {
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
                    setAuthError("");
                  }}
                  className="w-full h-12 px-4 text-center tracking-[0.4em] rounded-xl border border-slate-300 focus:border-[#d91b5c] outline-none text-lg font-black"
                />
                {authError && <p className="text-xs font-semibold text-rose-600">{authError}</p>}
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={handleVerifyQuickOtp}
                  className="w-full py-3 rounded-xl bg-[#d91b5c] text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                >
                  {authBusy ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    "Verify & Proceed to Pay →"
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
