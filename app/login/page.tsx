"use client";

import React, { useState, useRef, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Loader2,
  ShieldCheck,
  Heart,
  Sparkles,
  Lock,
  CheckCircle2,
  X,
  AlertCircle,
} from 'lucide-react';
import { sendOtpApi, verifyOtpApi, sanitizeErrorMessage } from '@/lib/api';
import { handleAuthSuccessRedirect } from '@/lib/auth';
import CountryCodePicker from '@/components/common/CountryCodePicker';
import {
  CountryOption,
  DEFAULT_INDIA_COUNTRY,
  buildApiPhoneNumber,
  validatePhoneForCountry,
} from '@/lib/countriesData';
import { detectUserGeo } from '@/lib/geoService';

function LoginContent() {
  const router = useRouter();

  const [step, setStep] = useState<1 | 2>(1); // 1 = Mobile, 2 = OTP
  const [selectedCountry, setSelectedCountry] = useState<CountryOption>(DEFAULT_INDIA_COUNTRY);
  const [geoBlocked, setGeoBlocked] = useState(false);
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState<string[]>(new Array(6).fill(''));
  const [timer, setTimer] = useState(60);
  const [error, setError] = useState('');
  const [apiMessage, setApiMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingAction, setLoadingAction] = useState('');
  const [agreedLegal, setAgreedLegal] = useState(true);

  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const mobileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    mobileInputRef.current?.focus();
    detectUserGeo().then((geo) => {
      if (geo.isBlocked) {
        setGeoBlocked(true);
        setError('Nikah Qubool is currently not available in your country/region.');
      } else {
        setSelectedCountry(geo.country);
      }
    });
    try {
      const logoutReason = sessionStorage.getItem('nq_logout_reason');
      if (logoutReason) {
        setError(logoutReason);
        sessionStorage.removeItem('nq_logout_reason');
      }
    } catch {}
  }, []);

  // Auto-focus first OTP box + WebOTP SMS auto-capture on Step 2
  useEffect(() => {
    if (step !== 2) return;
    otpRefs.current[0]?.focus();
    const t1 = setTimeout(() => otpRefs.current[0]?.focus(), 40);
    const t2 = setTimeout(() => otpRefs.current[0]?.focus(), 150);

    // WebOTP API (Android Chrome / supported mobile browsers auto-capture SMS OTP & auto-verify)
    let ac: AbortController | null = null;
    if (typeof window !== 'undefined' && 'OTPCredential' in window && typeof (navigator as any)?.credentials?.get === 'function') {
      ac = new AbortController();
      (navigator.credentials as any)
        .get({ otp: { transport: ['sms'] }, signal: ac.signal })
        .then((cred: any) => {
          const digits = String(cred?.code || '').replace(/\D/g, '').slice(0, 6);
          if (digits.length === 6) {
            setOtp(digits.split(''));
            handleVerifyOtp(digits);
          }
        })
        .catch(() => {
          // User dismissed or browser aborted — fall back cleanly to keyboard autofill / manual entry
        });
    }

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      if (ac) ac.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // Resend OTP Countdown timer
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (step === 2 && timer > 0) {
      interval = setInterval(() => setTimer((prev) => prev - 1), 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [step, timer]);

  const handleMobileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, selectedCountry.maxDigits);
    setMobile(raw);
    setError('');
    setApiMessage('');
  };

  const phoneCheck = validatePhoneForCountry(selectedCountry, mobile);
  const isPhoneValid = !geoBlocked && phoneCheck.valid;

  const handleSendOtp = async () => {
    if (geoBlocked) {
      setError('Nikah Qubool is currently not available in your country/region.');
      return;
    }
    const check = validatePhoneForCountry(selectedCountry, mobile);
    if (!check.valid) {
      setError(check.error || 'Please enter a valid mobile number');
      return;
    }

    const apiPhone = buildApiPhoneNumber(selectedCountry, mobile);

    setLoading(true);
    setLoadingAction('Sending OTP...');
    setError('');
    setApiMessage('');

    try {
      const res: any = await sendOtpApi(apiPhone, 'null', 'Both');
      if (!res || res.success === false || res.success === 0) {
        const msg = sanitizeErrorMessage(res?.message || 'Failed to send OTP. Please try again.');
        setError(msg);
        setLoading(false);
        setLoadingAction('');
        return;
      }
    } catch {
      setError('Unable to send OTP right now. Please check your internet and try again.');
      setLoading(false);
      setLoadingAction('');
      return;
    }

    setStep(2);
    setTimer(60);
    setOtp(new Array(6).fill(''));
    setError('');
    setApiMessage('');
    setLoading(false);
    setLoadingAction('');
  };

  const handleVerifyOtp = async (codeToVerify?: string) => {
    const otpCode = codeToVerify || otp.join('');
    if (otpCode.length < 6) {
      setError('Please enter complete 6-digit OTP');
      return;
    }

    setLoading(true);
    setLoadingAction('Verifying...');
    setError('');
    setApiMessage('');

    const apiPhone = buildApiPhoneNumber(selectedCountry, mobile);
    let res: any = null;
    try {
      res = await verifyOtpApi({
        action: 'WEB_AUTH',
        fullName: '',
        mobileNumber: apiPhone,
        otpCode,
        email: null,
        gender: null,
        profileCreatedFor: 0,
      });
    } catch {
      res = null;
    }

    if (res && (res.success === true || res.success === 'true' || res.success === 1 || res.status === 200) && (res.token || res.Token || res.data?.token || res.data?.Token)) {
      handleAuthSuccessRedirect(res, router);
    } else {
      setApiMessage(sanitizeErrorMessage(res?.message || 'Invalid or expired OTP. Please try again.'));
      setLoading(false);
      setLoadingAction('');
    }
  };

  const handleOtpChange = (val: string, index: number) => {
    const digitsOnly = val.replace(/\D/g, '');

    if (!digitsOnly) {
      const newOtp = [...otp];
      newOtp[index] = '';
      setOtp(newOtp);
      return;
    }

    if (digitsOnly.length > 1) {
      const pasted = digitsOnly.slice(0, 6);
      const newOtp = [...otp];
      for (let i = 0; i < 6; i++) {
        newOtp[i] = pasted[i] || '';
      }
      setOtp(newOtp);
      const targetIdx = Math.min(pasted.length, 5);
      otpRefs.current[targetIdx]?.focus();
      if (pasted.length === 6) {
        handleVerifyOtp(pasted);
      }
      return;
    }

    const singleDigit = digitsOnly.slice(-1);
    const newOtp = [...otp];
    newOtp[index] = singleDigit;
    setOtp(newOtp);
    setError('');
    setApiMessage('');

    if (index < 5 && singleDigit) {
      otpRefs.current[index + 1]?.focus();
    }

    const fullCode = newOtp.join('');
    if (fullCode.length === 6) {
      handleVerifyOtp(fullCode);
    }
  };

  const handleOtpKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === 'Backspace') {
      if (!otp[index] && index > 0) {
        e.preventDefault();
        const newOtp = [...otp];
        newOtp[index - 1] = '';
        setOtp(newOtp);
        otpRefs.current[index - 1]?.focus();
      } else if (otp[index]) {
        const newOtp = [...otp];
        newOtp[index] = '';
        setOtp(newOtp);
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      otpRefs.current[index + 1]?.focus();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      handleVerifyOtp();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length > 0) {
      const newOtp = [...otp];
      for (let i = 0; i < 6; i++) {
        newOtp[i] = pasted[i] || '';
      }
      setOtp(newOtp);
      const nextIndex = Math.min(pasted.length, 5);
      otpRefs.current[nextIndex]?.focus();
      if (pasted.length === 6) {
        handleVerifyOtp(pasted);
      }
    }
  };

  return (
    <div className="min-h-[100dvh] w-full flex bg-white font-sans selection:bg-[#d91b5c] selection:text-white">
      {/* LEFT COLUMN: ORIGINAL ROYAL MUSLIM NIKAH COUPLE HERO (DESKTOP) */}
      <div className="hidden md:flex md:w-1/2 lg:w-[54%] relative flex-col justify-between p-10 lg:p-14 text-white overflow-hidden bg-slate-950 min-h-screen select-none">
        <div
          className="absolute inset-0 bg-cover bg-[center_20%] transition-transform duration-1000 scale-[1.02]"
          style={{
            backgroundImage: "url('/login-hero-couple.jpg')",
            filter: 'brightness(0.88) contrast(1.03)',
          }}
        />
        {/* Luxury Scrim: Keeps couple luminous above & typography ultra-crisp below */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#12070c] via-[#12070c]/55 to-[#12070c]/20" />
        <div className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-[#12070c]/95 via-[#12070c]/50 to-transparent" />

        {/* Top Header Brand Pill + Back to Home */}
        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="bg-black/35 backdrop-blur-md px-4 py-2 rounded-full border border-amber-200/30 text-[11px] font-bold text-amber-200 uppercase tracking-[0.18em] flex items-center gap-2 group-hover:bg-black/50 transition-all">
              <Sparkles size={13} className="text-amber-300" />
              <span>Nikah Qubool™ Matrimony</span>
            </div>
          </Link>

          <Link
            href="/"
            className="text-xs text-white/85 hover:text-white bg-black/25 hover:bg-black/45 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/15 font-semibold transition-all"
          >
            Back to Home
          </Link>
        </div>

        {/* Bottom Ownable Brand Copy (Nikah Qubool Matrimony Private Limited) */}
        <div className="relative z-10 space-y-4 max-w-lg text-left">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-400/15 backdrop-blur-md border border-amber-300/35 text-amber-200 text-[11px] font-bold uppercase tracking-[0.14em]">
            <Sparkles size={12} className="text-amber-300" />
            <span>Dignified Indian Muslim Matrimony</span>
          </div>

          <h2 className="text-3xl lg:text-[46px] font-serif font-black tracking-tight leading-[1.14] text-white drop-shadow-md">
            Where Families Trust,
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-rose-200 to-amber-300 italic font-normal">
              And Destined Hearts Unite.
            </span>
          </h2>

          <p className="text-xs sm:text-sm text-slate-100/90 font-medium leading-relaxed drop-shadow max-w-md">
            Built exclusively for serious Muslim families seeking compatible, respectful Nikah proposals — with privacy-first photo controls, verified identities, and dignified conversations from the very first salam.
          </p>

          <div className="pt-2 flex flex-wrap gap-2.5 text-xs font-bold text-slate-100">
            <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/15">
              <Heart size={13} className="text-rose-300 shrink-0" />
              <span>Family-First Nikah</span>
            </div>
            <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/15">
              <ShieldCheck size={13} className="text-emerald-400 shrink-0" />
              <span>Selfie &amp; ID Screened</span>
            </div>
            <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/15">
              <Lock size={13} className="text-amber-300 shrink-0" />
              <span>Encrypted Private Chat</span>
            </div>
          </div>

          <p className="pt-2 text-[11px] text-white/60 font-medium tracking-wide">
            Nikah Qubool Matrimony Private Limited · Trusted Family Matrimony Across India
          </p>
        </div>
      </div>

      {/* RIGHT COLUMN: CLEAN LOGO-FREE FORM PANEL (100% PARITY WITH FLUTTER APP) */}
      <div className="w-full md:w-1/2 lg:w-[46%] min-h-[100dvh] flex flex-col justify-between p-6 sm:p-10 lg:p-14 bg-white">
        {/* 1. TOP SECTION: SUBTLE TOP BAR + FORM INPUTS (NO LOGO) */}
        <div className="w-full max-w-md mx-auto flex-1 flex flex-col pt-1 sm:pt-3">
          {/* Subtle Top Bar (Back + Private & Secure) matching Flutter App */}
          <div className="flex items-center justify-between pb-8 sm:pb-10">
            {step === 2 ? (
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setError('');
                  setApiMessage('');
                }}
                className="inline-flex items-center gap-1 text-[12.5px] font-bold text-[#64748B] hover:text-[#d91b5c] transition-colors cursor-pointer"
              >
                <ArrowLeft size={16} />
                <span>Back</span>
              </button>
            ) : (
              <Link
                href="/"
                className="inline-flex items-center gap-1 text-[12.5px] font-bold text-[#64748B] hover:text-[#d91b5c] transition-colors"
              >
                <ArrowLeft size={16} />
                <span>Back</span>
              </Link>
            )}
            <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#94A3B8]">
              <Lock size={12.5} className="text-[#059669]" />
              <span>Private &amp; Secure</span>
            </span>
          </div>

          {/* Form Content */}
          <AnimatePresence mode="wait">
            {step === 1 ? (
              /* SCREEN 1: ENTER MOBILE NUMBER (Flutter MobileLoginScreen Match) */
              <motion.div
                key="step-mobile"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                className="space-y-7"
              >
                <div className="space-y-1.5 text-left">
                  <h1 className="text-[27px] sm:text-3xl font-serif font-black text-[#0F172A] tracking-tight leading-tight">
                    Enter your mobile number
                  </h1>
                  <p className="text-[13.5px] text-[#64748B] font-medium leading-relaxed">
                    We&apos;ll send you a 6-digit OTP to verify your number.
                  </p>
                </div>

                {/* Unified Country Code + Mobile Input (Flutter Match) */}
                <div className="space-y-2.5 text-left">
                  <div
                    className={`flex items-center h-[58px] rounded-[14px] overflow-hidden transition-all duration-150 ${
                      error || apiMessage
                        ? 'border-[1.4px] border-[#FB7185] bg-[#FFF1F2]/45'
                        : 'border-[1.2px] border-[#CBD5E1] bg-[#F8FAFC] shadow-[0_2px_6px_rgba(15,23,42,0.03)] focus-within:border-[1.8px] focus-within:border-[#d91b5c] focus-within:bg-white focus-within:shadow-[0_3px_12px_rgba(217,27,92,0.14)] focus-within:ring-[2px] focus-within:ring-[#d91b5c]/15'
                    }`}
                  >
                    <CountryCodePicker
                      selected={selectedCountry}
                      disabled={geoBlocked}
                      onSelect={(c) => {
                        setSelectedCountry(c);
                        setMobile((prev) => prev.slice(0, c.maxDigits));
                        setError('');
                        setApiMessage('');
                      }}
                    />

                    <input
                      ref={mobileInputRef}
                      type="tel"
                      inputMode="numeric"
                      value={mobile}
                      onChange={handleMobileChange}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && isPhoneValid && agreedLegal && !loading) {
                          handleSendOtp();
                        }
                      }}
                      placeholder={selectedCountry.minDigits === selectedCountry.maxDigits ? `${selectedCountry.minDigits}-digit mobile number` : 'Enter mobile number'}
                      maxLength={selectedCountry.maxDigits}
                      autoComplete="tel-national"
                      className="w-full h-full px-3.5 text-[18px] font-bold text-[#0F172A] tracking-[0.07em] outline-none bg-transparent placeholder:text-[15px] placeholder:font-medium placeholder:text-[#94A3B8] placeholder:tracking-normal caret-[#d91b5c]"
                    />

                    {mobile.length > 0 && (
                      <div className="flex items-center pr-2 gap-0.5 shrink-0">
                        {isPhoneValid && (
                          <CheckCircle2 size={18} className="text-[#059669] mr-0.5" />
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setMobile('');
                            setError('');
                            setApiMessage('');
                            mobileInputRef.current?.focus();
                          }}
                          className="p-1.5 rounded-full text-[#94A3B8] hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                          aria-label="Clear mobile number"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    )}
                  </div>

                  {(error || apiMessage) && (
                    <div className="flex items-start gap-2 px-3 py-2.5 rounded-[10px] bg-[#FFF1F2] border border-[#FECDD3]">
                      <AlertCircle size={15} className="text-[#E11D48] shrink-0 mt-0.5" />
                      <p className="text-[12.5px] font-semibold text-[#BE123C] leading-snug">
                        {error || apiMessage}
                      </p>
                    </div>
                  )}
                </div>
              </motion.div>
            ) : (
              /* SCREEN 2: ENTER OTP (Flutter OtpVerificationScreen Match) */
              <motion.div
                key="step-otp"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                className="space-y-7"
              >
                <div className="space-y-1.5 text-left">
                  <h1 className="text-[27px] sm:text-3xl font-serif font-black text-[#0F172A] tracking-tight leading-tight">
                    Enter the OTP
                  </h1>
                  <p className="text-[13.5px] text-[#64748B] font-medium">
                    Sent to {selectedCountry.flag} {selectedCountry.dialCode} {mobile}{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setStep(1);
                        setError('');
                        setApiMessage('');
                      }}
                      className="text-[#d91b5c] font-extrabold underline decoration-[#d91b5c] hover:text-rose-700 cursor-pointer ml-0.5"
                    >
                      Change
                    </button>
                  </p>
                </div>

                {/* 6 Smooth Animated Rounded OTP Boxes + Single Unified `one-time-code` Input (100% Reliable Autofill) */}
                <div className="space-y-4">
                  <div
                    className="relative grid grid-cols-6 gap-2 sm:gap-2.5 cursor-text"
                    onClick={() => otpRefs.current[0]?.focus()}
                  >
                    {/* Single Real Input spanning all 6 boxes — guarantees 100% Android/iOS keyboard & WebOTP autofill */}
                    <input
                      ref={(el) => {
                        otpRefs.current[0] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete="one-time-code"
                      autoFocus
                      maxLength={6}
                      value={otp.join('')}
                      onChange={(e) => {
                        const clean = e.target.value.replace(/\D/g, '').slice(0, 6);
                        const next = Array.from({ length: 6 }, (_, i) => clean[i] || '');
                        setOtp(next);
                        setError('');
                        setApiMessage('');
                        if (clean.length === 6) {
                          handleVerifyOtp(clean);
                        }
                      }}
                      onPaste={handleOtpPaste}
                      aria-label="Enter 6-digit OTP"
                      className="absolute inset-0 w-full h-full opacity-[0.01] z-10 cursor-text caret-transparent"
                    />

                    {otp.map((digit, idx) => {
                      const filledLen = otp.join('').length;
                      const isActiveBox = idx === Math.min(filledLen, 5);
                      return (
                        <div
                          key={idx}
                          className={`w-full h-[54px] sm:h-[58px] flex items-center justify-center text-[22px] font-black rounded-[14px] transition-all duration-150 select-none ${
                            error || apiMessage
                              ? 'border-[1.4px] border-[#FB7185] bg-[#FFF1F2]/50 text-[#d91b5c]'
                              : digit
                              ? 'border-[1.6px] border-[#d91b5c] bg-[#FFF1F2]/60 text-[#d91b5c] shadow-[0_1px_4px_rgba(15,23,42,0.03)]'
                              : isActiveBox
                              ? 'border-[2px] border-[#d91b5c] bg-white text-[#0F172A] shadow-[0_2px_10px_rgba(217,27,92,0.16)] ring-[1.5px] ring-[#d91b5c]/15'
                              : 'border-[1.2px] border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] shadow-[0_1px_4px_rgba(15,23,42,0.025)]'
                          }`}
                        >
                          {digit || (isActiveBox ? (
                            <span className="w-[2px] h-6 bg-[#d91b5c] rounded-full animate-pulse" />
                          ) : null)}
                        </div>
                      );
                    })}
                  </div>

                  {/* Polished Inline Verifying Loader Pill */}
                  {loading && (
                    <div className="inline-flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#FFF1F2]/75 border border-[#FECDD3]">
                      <Loader2 size={15} className="animate-spin text-[#d91b5c]" />
                      <span className="text-[12.5px] font-bold text-[#d91b5c]">
                        Verifying your OTP securely...
                      </span>
                    </div>
                  )}

                  {(error || apiMessage) && !loading && (
                    <div className="flex items-start gap-2 px-3 py-2.5 rounded-[10px] bg-[#FFF1F2] border border-[#FECDD3] text-left">
                      <AlertCircle size={15} className="text-[#E11D48] shrink-0 mt-0.5" />
                      <p className="text-[12.5px] font-semibold text-[#BE123C] leading-snug">
                        {error || apiMessage}
                      </p>
                    </div>
                  )}

                  {/* Resend OTP Timer Row */}
                  <div className="flex items-center justify-between pt-0.5">
                    {timer > 0 ? (
                      <span className="text-[12.5px] text-[#94A3B8] font-bold">
                        Resend OTP in <strong className="text-[#334155] font-extrabold">{timer}s</strong>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSendOtp}
                        className="text-[13px] text-[#d91b5c] font-extrabold underline decoration-[#d91b5c] hover:text-rose-700 cursor-pointer"
                      >
                        Resend OTP
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* 2. BOTTOM SECTION: EXPLICIT LEGAL CONSENT + CONTINUE BUTTON */}
        <div className="w-full max-w-md mx-auto pt-5 pb-4 sm:pb-8 space-y-3.5">
          {step === 1 && (
            <label className="flex items-start gap-2.5 text-left cursor-pointer select-none p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <input
                type="checkbox"
                checked={agreedLegal}
                onChange={(e) => setAgreedLegal(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#d91b5c] rounded shrink-0 cursor-pointer"
              />
              <span className="text-[11px] text-slate-600 leading-relaxed font-medium">
                I confirm legal marriage age (<strong className="text-slate-800">18+ Female / 21+ Male</strong>), genuine Nikah intent (no dating/dowry), and agree to the{' '}
                <Link href="/terms-conditions" className="text-[#d91b5c] underline font-bold">
                  Terms
                </Link>{' '}
                &amp;{' '}
                <Link href="/privacy-policy" className="text-[#d91b5c] underline font-bold">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
          )}

          <button
            type="button"
            disabled={
              step === 1
                ? !isPhoneValid || !agreedLegal || loading
                : otp.join('').length !== 6 || loading
            }
            onClick={() => {
              if (step === 1) {
                if (!agreedLegal) {
                  setError('Please accept the Terms, Privacy Policy & legal age confirmation to continue.');
                  return;
                }
                handleSendOtp();
              } else {
                handleVerifyOtp();
              }
            }}
            className={`w-full py-3.5 sm:py-4 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-2 ${
              (step === 1 ? isPhoneValid && agreedLegal : otp.join('').length === 6) && !loading
                ? 'bg-gradient-to-r from-[#d91b5c] via-[#e11d48] to-[#d91b5c] hover:brightness-110 text-white shadow-md active:scale-[0.99] cursor-pointer'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin text-white" />
                <span>{loadingAction}</span>
              </>
            ) : (
              <span>Continue</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full flex items-center justify-center bg-white">
          <Loader2 className="animate-spin text-[#d91b5c]" size={32} />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
