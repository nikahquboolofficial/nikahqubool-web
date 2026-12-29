"use client";

import React, { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft, X, Loader2, 
  ShieldCheck, Users, Heart, Sparkles, CheckCircle2, Lock, AlertCircle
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

interface UnifiedAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMobile?: string;
}

export default function UnifiedAuthModal({ isOpen, onClose, initialMobile = '' }: UnifiedAuthModalProps) {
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

  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const mobileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync initialMobile & auto-detect country when modal opens
  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setMobile(initialMobile.replace(/\D/g, '').slice(0, 15));
      setOtp(new Array(6).fill(''));
      setError('');
      setApiMessage('');
      setLoading(false);
      detectUserGeo().then((geo) => {
        if (geo.isBlocked) {
          setGeoBlocked(true);
          setError('Nikah Qubool is currently not available in your country/region.');
        } else {
          setSelectedCountry(geo.country);
        }
      });
      setTimeout(() => mobileInputRef.current?.focus(), 150);
    }
  }, [isOpen, initialMobile]);

  // Focus first OTP box + WebOTP SMS auto-capture on step 2
  useEffect(() => {
    if (!isOpen || step !== 2) return;
    const t = setTimeout(() => otpRefs.current[0]?.focus(), 200);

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
        .catch(() => {});
    }

    const firstInput = otpRefs.current[0];
    const onNativeInput = (ev: Event) => {
      const target = ev.target as HTMLInputElement | null;
      const digits = String(target?.value || '').replace(/\D/g, '');
      if (digits.length >= 6) {
        const six = digits.slice(0, 6);
        setOtp(six.split(''));
        setError('');
        setApiMessage('');
        handleVerifyOtp(six);
      }
    };
    firstInput?.addEventListener('input', onNativeInput);

    return () => {
      clearTimeout(t);
      firstInput?.removeEventListener('input', onNativeInput);
      if (ac) ac.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, step]);

  // Resend OTP Countdown timer
  useEffect(() => {
    let interval: any;
    if (isOpen && step === 2 && timer > 0) {
      interval = setInterval(() => setTimer(prev => prev - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [isOpen, step, timer]);

  if (!isOpen) return null;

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

    const res = await sendOtpApi(apiPhone, "null", "Both");

    if (res?.success === true || res?.success === 1) {
      setStep(2);
      setTimer(60);
      setOtp(new Array(6).fill(''));
      setError('');
    } else {
      setApiMessage(sanitizeErrorMessage(res?.message || 'Failed to send OTP. Please try again.'));
    }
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

    const res = await verifyOtpApi({
      action: "WEB_AUTH", // Automatically logs in if existing, or registers if new!
      fullName: "",
      mobileNumber: apiPhone,
      otpCode,
      email: null,
      gender: null,
      profileCreatedFor: 0
    });

    if (res && (res.success === true || res.success === "true" || res.success === 1 || res.status === 200)) {
      onClose();
      handleAuthSuccessRedirect(res, router);
    } else {
      setApiMessage(sanitizeErrorMessage(res?.message || 'Invalid OTP code. Please check and try again.'));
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
      for (let i = 0; i < 6; i++) newOtp[i] = pasted[i] || '';
      setOtp(newOtp);
      setError('');
      setApiMessage('');
      otpRefs.current[Math.min(pasted.length, 5)]?.focus();
      if (pasted.length === 6) handleVerifyOtp(pasted);
      return;
    }

    const newOtp = [...otp];
    newOtp[index] = digitsOnly.slice(-1);
    setOtp(newOtp);
    setError('');
    setApiMessage('');

    if (digitsOnly && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }

    const fullCode = newOtp.join('');
    if (fullCode.length === 6) {
      handleVerifyOtp(fullCode);
    }
  };

  const handleOtpKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === 'Enter' && otp.join('').length === 6) {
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
    <div className="fixed inset-0 z-[999999] flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-200">
      
      {/* 🌟 NIKAH FOREVER STYLE DUAL-COLUMN CARD */}
      <div className="w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row relative max-h-[92vh] border border-rose-100">
        
        {/* CLOSE BUTTON */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Close"
        >
          <X size={18} />
        </button>

        {/* 👰 LEFT COLUMN: HERO COUPLE IMAGE WITH LUXURY OVERLAY (NIKAH FOREVER STYLE) */}
        <div className="hidden md:flex md:w-[48%] relative flex-col justify-end p-8 text-white overflow-hidden bg-slate-900 min-h-[520px]">
          <div 
            className="absolute inset-0 bg-cover bg-center transition-transform duration-700 scale-105"
            style={{ 
              backgroundImage: `url('https://images.unsplash.com/photo-1583939003579-730e3918a45a?q=80&w=1200')`,
              filter: 'brightness(0.78)'
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/50 to-transparent" />

          {/* Top Brand Pill */}
          <div className="absolute top-6 left-6 z-10 flex items-center gap-2 bg-white/15 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/20 text-xs font-bold text-amber-300 uppercase tracking-widest">
            <Sparkles size={13} className="text-amber-300" />
            <span>Nikah Qubool</span>
          </div>

          {/* Bottom Captions */}
          <div className="relative z-10 space-y-3.5 text-left">
            <h2 className="text-2xl lg:text-3xl font-serif font-black tracking-tight leading-tight text-white drop-shadow-md">
              More than matches, <br />
              <span className="text-rose-300 italic font-medium">meaningful beginnings</span>
            </h2>

            <p className="text-xs text-slate-200 font-medium leading-relaxed max-w-xs drop-shadow">
              A trusted platform for Muslim singles and families, built on values, faith and a brighter tomorrow.
            </p>

            <div className="pt-2 flex flex-col gap-2 text-xs font-bold text-slate-200">
              <div className="flex items-center gap-2">
                <Users size={15} className="text-rose-300 shrink-0" />
                <span>Trusted Community</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck size={15} className="text-emerald-400 shrink-0" />
                <span>OTP & ID Verified Profiles</span>
              </div>
              <div className="flex items-center gap-2">
                <Heart size={15} className="text-amber-300 shrink-0" />
                <span>Values First & Sunnah Guided</span>
              </div>
            </div>
          </div>
        </div>

        {/* 📱 RIGHT COLUMN: MOBILE INPUT & 6-DIGIT OTP (100% FLUTTER APP LOGO-FREE MATCH) */}
        <div className="w-full md:w-[52%] p-6 sm:p-10 flex flex-col justify-center min-h-[460px] bg-white">
          
          {/* Subtle Top Security Tag (No Logo — matches Flutter App) */}
          <div className="mb-6 flex items-center justify-between pr-8">
            <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#94A3B8]">
              <Lock size={12.5} className="text-[#059669]" />
              <span>Private &amp; Secure</span>
            </span>
          </div>

          <AnimatePresence mode="wait">
            {step === 1 ? (
              <motion.div
                key="step-mobile"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                className="space-y-6"
              >
                <div className="space-y-1.5 text-left">
                  <h3 className="text-[26px] sm:text-3xl font-serif font-black text-[#0F172A] tracking-tight leading-tight">
                    Enter your mobile number
                  </h3>
                  <p className="text-[13.5px] text-[#64748B] font-medium">
                    We&apos;ll send you a 6-digit OTP to verify your number.
                  </p>
                </div>

                {/* Unified IN +91 + Mobile Input (Flutter Match) */}
                <div className="space-y-2.5 text-left">
                  <div className={`flex items-center h-[56px] rounded-[14px] overflow-hidden transition-all duration-150 ${
                    error || apiMessage
                      ? 'border-[1.4px] border-[#FB7185] bg-[#FFF1F2]/45'
                      : 'border-[1.2px] border-[#CBD5E1] bg-[#F8FAFC] focus-within:border-[1.8px] focus-within:border-[#d91b5c] focus-within:bg-white focus-within:shadow-[0_3px_12px_rgba(217,27,92,0.14)] focus-within:ring-[2px] focus-within:ring-[#d91b5c]/15'
                  }`}>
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
                        if (e.key === 'Enter' && isPhoneValid && !loading) {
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

                {/* 🎯 CONTINUE BUTTON: ACTIVE ONLY WHEN 10 DIGITS ARE ENTERED */}
                <div className="pt-2">
                  <button
                    type="button"
                    disabled={!isPhoneValid || loading}
                    onClick={handleSendOtp}
                    className={`w-full py-3.5 rounded-2xl text-xs sm:text-sm font-black uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-2 ${
                      isPhoneValid && !loading
                        ? 'bg-gradient-to-r from-[#d91b5c] via-[#e11d48] to-[#d91b5c] hover:brightness-110 text-white shadow-lg shadow-rose-950/20 active:scale-98 cursor-pointer'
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

                <div className="pt-4 border-t border-slate-100 text-center">
                  <p className="text-[11px] text-slate-400 font-medium">
                    By continuing, you agree to our{' '}
                    <a href="/terms-conditions" target="_blank" className="text-[#d91b5c] underline font-bold">Terms</a> &{' '}
                    <a href="/privacy-policy" target="_blank" className="text-[#d91b5c] underline font-bold">Privacy Policy</a>
                  </p>
                </div>
              </motion.div>
            ) : (
              /* ========================================================
                 SCREEN 2: ENTER OTP (IMAGE 3 MATCH)
                 ======================================================== */
              <motion.div
                key="step-otp"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                {/* Back Arrow Button */}
                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    setError('');
                    setApiMessage('');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-black text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                >
                  <ArrowLeft size={16} />
                  <span>Back</span>
                </button>

                <div className="space-y-1">
                  <h3 className="text-2xl sm:text-3xl font-serif font-black text-slate-900 tracking-tight">
                    Enter the OTP
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 font-medium">
                    Sent to {selectedCountry.flag} {selectedCountry.dialCode} {mobile}{' '}
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="text-[#d91b5c] font-black underline hover:text-rose-700 cursor-pointer ml-1"
                    >
                      Change
                    </button>
                  </p>
                </div>

                {/* 6-DIGIT OTP BOXES (Real Visible Inputs + Full 6-Digit Android Autofill Support) */}
                <form
                  autoComplete="on"
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleVerifyOtp();
                  }}
                  className="space-y-4"
                >
                  <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
                    {otp.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => { otpRefs.current[idx] = el; }}
                        type="tel"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        name={idx === 0 ? 'one-time-code' : `otp-${idx}`}
                        autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                        autoFocus={idx === 0}
                        maxLength={idx === 0 ? 6 : 1}
                        value={digit}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => handleOtpChange(e.target.value, idx)}
                        onInput={(e) => handleOtpChange((e.target as HTMLInputElement).value, idx)}
                        onKeyDown={(e) => handleOtpKeyDown(e, idx)}
                        onPaste={handleOtpPaste}
                        aria-label={`OTP digit ${idx + 1}`}
                        className={`w-full h-[52px] sm:h-[56px] text-center text-[22px] font-black rounded-[14px] transition-all duration-150 outline-none caret-[#d91b5c] ${
                          error || apiMessage
                            ? 'border-[1.4px] border-[#FB7185] bg-[#FFF1F2]/50 text-[#d91b5c]'
                            : digit 
                            ? 'border-[1.6px] border-[#d91b5c] bg-[#FFF1F2]/60 text-[#d91b5c]' 
                            : 'border-[1.2px] border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] focus:border-[2px] focus:border-[#d91b5c] focus:bg-white focus:shadow-[0_2px_10px_rgba(217,27,92,0.16)] focus:ring-[1.5px] focus:ring-[#d91b5c]/15'
                        }`}
                      />
                    ))}
                  </div>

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
                  <div className="flex items-center justify-between pt-1 text-xs">
                    {timer > 0 ? (
                      <span className="text-slate-400 font-bold">
                        Resend OTP in <strong className="text-slate-700">{timer}s</strong>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSendOtp}
                        className="text-[#d91b5c] font-black underline hover:text-rose-700 cursor-pointer"
                      >
                        Resend OTP
                      </button>
                    )}
                  </div>
                </form>

                {/* 🎯 CONTINUE BUTTON FOR OTP */}
                <div className="pt-2">
                  <button
                    type="button"
                    disabled={otp.join('').length !== 6 || loading}
                    onClick={() => handleVerifyOtp()}
                    className={`w-full py-3.5 rounded-2xl text-xs sm:text-sm font-black uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-2 ${
                      otp.join('').length === 6 && !loading
                        ? 'bg-gradient-to-r from-[#d91b5c] via-[#e11d48] to-[#d91b5c] hover:brightness-110 text-white shadow-lg shadow-rose-950/20 active:scale-98 cursor-pointer'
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
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>
    </div>
  );
}
