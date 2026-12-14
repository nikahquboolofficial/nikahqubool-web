"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Upload,
  CreditCard,
  BookOpen,
  Car,
  FileCheck2,
  Lock,
  Trash2,
  Loader2,
  Shield,
  ScanFace,
  Smartphone,
  Sparkles,
  RefreshCw,
  Eye,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import {
  fetchProfileDetailsApi,
  uploadGovtDocumentApi,
  verifySelfieFaceMatchApi,
  createSelfieQrSessionApi,
  getSelfieQrStatusApi,
} from "@/lib/api";
import { getAuthToken } from "@/lib/auth";
import { useSignalR } from "@/context/SignalRContext";
import DesktopAccountShell from "@/components/layout/dashboard/DesktopAccountShell";
import AutoBlinkSelfieScanner from "@/components/verification/AutoBlinkSelfieScanner";

const DOC_TYPES = [
  { id: "Masked Aadhaar", apiVal: "Aadhaar", icon: CreditCard, hint: "Hide first 8 digits" },
  { id: "Passport", apiVal: "Passport", icon: BookOpen, hint: "Front photo page" },
  { id: "Driving License", apiVal: "DrivingLicense", icon: Car, hint: "Clear front photo" },
  { id: "Voter ID", apiVal: "VoterID", icon: FileCheck2, hint: "Clear front photo" },
];

type VerificationTab = "selfie" | "govid";
type SelfieMode = "intro" | "camera" | "qr";

export default function ProfileVerificationPage() {
  const router = useRouter();
  const { connection } = useSignalR();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [loading, setLoading] = useState(true);
  const [isVerified, setIsVerified] = useState(false);
  const [isSubmittedPending, setIsSubmittedPending] = useState(false);

  const [activeTab, setActiveTab] = useState<VerificationTab>("selfie");
  const [selfieMode, setSelfieMode] = useState<SelfieMode>("intro");

  // Laptop -> Phone QR Handoff state
  const [qrLoading, setQrLoading] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [qrSessionToken, setQrSessionToken] = useState<string>("");
  const [qrSecondsLeft, setQrSecondsLeft] = useState<number>(300);

  // Govt ID state
  const [selectedDocType, setSelectedDocType] = useState("Masked Aadhaar");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadVerificationStatus = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      router.push("/login");
      return;
    }

    let userId = 0;
    try {
      const stored = localStorage.getItem("user_details") || localStorage.getItem("user_session");
      if (stored) {
        const parsed = JSON.parse(stored);
        userId = Number(parsed.userId || parsed.UserId || parsed.id || 0);
      }
    } catch {}

    try {
      const res = await fetchProfileDetailsApi(userId, token);
      if (res.success && res.data) {
        const p = res.data.profile || res.data.Profile || res.data;
        const verified = Boolean(
          p.isVerified === true || p.isVerified === 1 || p.IsVerified === true
        );
        const docUrl = String(
          p.govtIdDocUrl || p.govtIdDocumentUrl || p.GovtIdDocumentUrl || p.idDocumentUrl || ""
        ).trim();
        const status = String(p.idVerificationStatus || p.verificationStatus || "")
          .trim()
          .toLowerCase();
        setIsVerified(verified);
        setIsSubmittedPending(
          !verified && (docUrl.length > 0 || status === "pending" || status === "submitted")
        );
      }
    } catch {}
    setLoading(false);
  }, [router]);

  useEffect(() => {
    loadVerificationStatus();
  }, [loadVerificationStatus]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  // Listen for instant SignalR VerificationCompleted event when user finishes selfie on phone
  useEffect(() => {
    if (!connection) return;
    const handler = (payload: any) => {
      if (payload?.verified) {
        setIsVerified(true);
        setSelfieMode("intro");
        setQrSessionToken("");
        toast.success("Selfie verified on phone! Blue Badge activated.", { id: "nq-toast" });
        loadVerificationStatus();
      }
    };
    connection.on("VerificationCompleted", handler);
    return () => {
      connection.off("VerificationCompleted", handler);
    };
  }, [connection, loadVerificationStatus]);

  // Start Laptop -> Phone QR Session
  const startQrHandoff = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      router.push("/login");
      return;
    }
    setSelfieMode("qr");
    setQrLoading(true);
    setQrDataUrl("");
    setQrSessionToken("");

    const res = await createSelfieQrSessionApi(token);
    if (!res.success || !res.sessionToken) {
      setQrLoading(false);
      toast.error(res.message || "Could not create QR session. Please retry.", { id: "nq-toast" });
      return;
    }

    const origin = typeof window !== "undefined" ? window.location.origin : "https://nikahqubool.in";
    const mobileUrl = `${origin}/verify-selfie?session=${encodeURIComponent(res.sessionToken)}`;
    const qrImgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=12&color=0f172a&bgcolor=ffffff&data=${encodeURIComponent(mobileUrl)}`;
    setQrDataUrl(qrImgUrl);
    setQrSessionToken(res.sessionToken);
    setQrSecondsLeft(res.expiresInSeconds || 300);
    setQrLoading(false);
  }, [router]);

  // Poll QR session status every 3s (backup alongside SignalR) + countdown timer
  useEffect(() => {
    if (selfieMode !== "qr" || !qrSessionToken || isVerified) return;

    const countdown = window.setInterval(() => {
      setQrSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    const poller = window.setInterval(async () => {
      const token = getAuthToken();
      if (!token) return;
      const statusRes = await getSelfieQrStatusApi(qrSessionToken, token);
      if (statusRes.status === "verified") {
        setIsVerified(true);
        setSelfieMode("intro");
        toast.success("Selfie verified on phone! Blue Badge activated.", { id: "nq-toast" });
        loadVerificationStatus();
      } else if (statusRes.status === "failed" && statusRes.message) {
        toast.error(statusRes.message, { id: "nq-toast" });
      }
    }, 3000);

    return () => {
      window.clearInterval(countdown);
      window.clearInterval(poller);
    };
  }, [selfieMode, qrSessionToken, isVerified, loadVerificationStatus]);

  const handleSelfieCaptured = async (selfieBase64: string) => {
    const token = getAuthToken();
    if (!token) {
      router.push("/login");
      return { success: false, message: "Please login again." };
    }
    const res = await verifySelfieFaceMatchApi(selfieBase64, token);
    if (res.success) {
      toast.success(res.message || "Selfie verified! Blue badge activated.", { id: "nq-toast" });
      setTimeout(() => {
        setIsVerified(true);
        setSelfieMode("intro");
        loadVerificationStatus();
      }, 1200);
    } else {
      toast.error(res.message || "Face verification failed. Please retry.", { id: "nq-toast" });
    }
    return res;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File size must be under 5MB.", { id: "nq-toast" });
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleGovtSubmit = async () => {
    if (!selectedFile || submitting) return;
    const token = getAuthToken();
    if (!token) {
      router.push("/login");
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("Document", selectedFile);
      const docMeta = DOC_TYPES.find((d) => d.id === selectedDocType) || DOC_TYPES[0];
      fd.append("DocumentType", docMeta.apiVal);

      const res = await uploadGovtDocumentApi(fd, token);
      if (res.success) {
        toast.success("Document submitted! Our Trust team will review it within 24 hours.", {
          id: "nq-toast",
        });
        setIsSubmittedPending(true);
        setSelectedFile(null);
        if (previewUrl) {
          URL.revokeObjectURL(previewUrl);
          setPreviewUrl(null);
        }
        await loadVerificationStatus();
      } else {
        toast.error(res.message || "Failed to upload document. Please try again.", {
          id: "nq-toast",
        });
      }
    } catch {
      toast.error("Failed to upload document. Please try again.", { id: "nq-toast" });
    } finally {
      setSubmitting(false);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  return (
    <DesktopAccountShell
      sectionTitle="Identity & Trust Verification"
      sectionSubtitle="Verify instantly with AI Auto-Blink Selfie or upload a Govt ID to unlock the Blue Verified Badge"
    >
      <div className="min-h-screen lg:min-h-0 bg-white sm:bg-[#F7F5F8] lg:bg-transparent font-sans text-slate-900 pb-24 lg:pb-0 selection:bg-[#d91b5c] selection:text-white">
        <div className="w-full max-w-[540px] lg:max-w-none mx-auto min-h-screen sm:min-h-[78vh] lg:min-h-0 bg-white sm:my-6 lg:my-0 sm:rounded-[26px] lg:rounded-2xl sm:border sm:border-slate-200/70 sm:shadow-[0_12px_40px_rgba(15,23,42,0.06)] overflow-hidden flex flex-col">
          {/* Mobile Header */}
          <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-100 px-3.5 py-3 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => router.back()}
              className="w-9 h-9 rounded-full flex items-center justify-center text-slate-800 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer shrink-0"
              aria-label="Go Back"
            >
              <ChevronLeft size={22} className="stroke-[2.2]" />
            </button>
            <div className="min-w-0">
              <h1 className="text-[16px] font-extrabold text-slate-900 tracking-tight truncate">
                Identity Verification
              </h1>
              <p className="text-[11px] font-medium text-slate-500">
                Earn the Verified Blue Badge
              </p>
            </div>
          </header>

          {loading ? (
            <div className="flex-1 flex flex-col items-center justify-center py-20 gap-3 text-slate-500">
              <Loader2 size={28} className="animate-spin text-[#d91b5c]" />
              <p className="text-xs font-semibold">Checking verification status...</p>
            </div>
          ) : isVerified ? (
            <div className="p-6 sm:p-10 text-center space-y-5">
              <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-[0_14px_35px_rgba(16,185,129,0.35)]">
                <ShieldCheck size={42} />
              </div>
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-extrabold uppercase tracking-wider">
                  <CheckCircle2 size={13} /> Verified Member
                </span>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                  Your Profile is Verified!
                </h2>
                <p className="text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
                  Your identity has been verified. Your profile now displays the trusted Verified Badge and receives up to 3x more genuine family responses.
                </p>
              </div>
              <button
                type="button"
                onClick={() => router.push("/dashboard")}
                className="px-7 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold transition-all cursor-pointer"
              >
                Explore Verified Matches
              </button>
            </div>
          ) : (
            <div className="p-4 sm:p-6 space-y-5">
              {/* Premium Mode Switcher (AI Selfie vs Govt ID) */}
              <div className="grid grid-cols-2 gap-2.5 p-1.5 rounded-2xl bg-slate-100/90 border border-slate-200/70">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("selfie");
                    setSelfieMode("intro");
                  }}
                  className={`relative py-3 px-3 rounded-xl text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                    activeTab === "selfie"
                      ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/80"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      activeTab === "selfie"
                        ? "bg-gradient-to-br from-[#d91b5c] to-[#f43f5e] text-white"
                        : "bg-slate-200/80 text-slate-600"
                    }`}
                  >
                    <ScanFace size={19} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs sm:text-[13px] font-extrabold truncate">Live Selfie</span>
                      <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[9px] font-black uppercase">
                        Instant
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 font-medium truncate">Auto-blink • 10 sec</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("govid");
                    setSelfieMode("intro");
                  }}
                  className={`py-3 px-3 rounded-xl text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                    activeTab === "govid"
                      ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/80"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      activeTab === "govid"
                        ? "bg-slate-900 text-white"
                        : "bg-slate-200/80 text-slate-600"
                    }`}
                  >
                    <CreditCard size={18} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs sm:text-[13px] font-extrabold block truncate">Govt ID</span>
                    <p className="text-[10px] text-slate-500 font-medium truncate">Aadhaar / DL / Passport</p>
                  </div>
                </button>
              </div>

              {/* TAB 1: AI LIVE SELFIE (NIC-STYLE BLINK AUTO-CAPTURE + LAPTOP QR HANDOFF) */}
              {activeTab === "selfie" && (
                <div className="space-y-4">
                  {selfieMode === "intro" && (
                    <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-[#140B1A] to-slate-950 text-white p-6 sm:p-7 border border-slate-800 shadow-xl space-y-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1.5">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[10px] font-extrabold uppercase tracking-wider">
                            <Zap size={11} /> Instant AI Verification
                          </span>
                          <h2 className="text-xl font-black tracking-tight">
                            Auto-Blink Selfie Verification
                          </h2>
                          <p className="text-xs text-slate-300 leading-relaxed max-w-md">
                            Center your face in the oval until it turns green, then simply blink your eyes — our AI auto-captures & matches with your profile photo in seconds!
                          </p>
                        </div>
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#d91b5c] to-rose-500 flex items-center justify-center shrink-0 shadow-lg shadow-rose-500/30">
                          <ScanFace size={25} />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2.5 text-center">
                        <div className="rounded-2xl bg-white/5 border border-white/10 p-3 space-y-1">
                          <Sparkles size={16} className="mx-auto text-emerald-400" />
                          <p className="text-[11px] font-bold text-white">Green Oval</p>
                          <p className="text-[10px] text-slate-400">Face centered</p>
                        </div>
                        <div className="rounded-2xl bg-white/5 border border-white/10 p-3 space-y-1">
                          <Eye size={16} className="mx-auto text-sky-400" />
                          <p className="text-[11px] font-bold text-white">Blink Eyes</p>
                          <p className="text-[10px] text-slate-400">Auto captures</p>
                        </div>
                        <div className="rounded-2xl bg-white/5 border border-white/10 p-3 space-y-1">
                          <ShieldCheck size={16} className="mx-auto text-rose-400" />
                          <p className="text-[11px] font-bold text-white">Blue Badge</p>
                          <p className="text-[10px] text-slate-400">Instant unlock</p>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => setSelfieMode("camera")}
                          className="flex-1 py-3.5 px-5 rounded-2xl bg-gradient-to-r from-[#d91b5c] to-[#f43f5e] hover:opacity-95 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-rose-500/25 active:scale-[0.99] transition-all cursor-pointer"
                        >
                          <ScanFace size={18} />
                          Start Auto-Blink Selfie
                        </button>
                        <button
                          type="button"
                          onClick={startQrHandoff}
                          className="sm:w-auto py-3.5 px-5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                        >
                          <Smartphone size={17} />
                          Scan QR on Phone
                        </button>
                      </div>
                    </div>
                  )}

                  {selfieMode === "camera" && (
                    <AutoBlinkSelfieScanner
                      onCaptured={handleSelfieCaptured}
                      onSwitchToQr={startQrHandoff}
                      showQrSwitch={true}
                    />
                  )}

                  {selfieMode === "qr" && (
                    <div className="rounded-3xl bg-slate-950 text-white p-6 sm:p-8 border border-slate-800 shadow-2xl text-center space-y-5">
                      <div className="space-y-1.5">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-400/30 text-rose-300 text-[10px] font-extrabold uppercase tracking-wider">
                          <Smartphone size={12} /> Laptop → Phone Handoff
                        </span>
                        <h3 className="text-xl font-black tracking-tight">
                          Scan QR Code With Your Phone
                        </h3>
                        <p className="text-xs text-slate-400 max-w-sm mx-auto">
                          Open your phone camera and scan this QR code. Complete the blink selfie on your phone — this screen will automatically update!
                        </p>
                      </div>

                      <div className="w-56 h-56 mx-auto rounded-3xl bg-white p-3 flex items-center justify-center shadow-[0_0_40px_rgba(217,27,92,0.22)]">
                        {qrLoading ? (
                          <Loader2 size={32} className="animate-spin text-[#d91b5c]" />
                        ) : qrDataUrl && qrSecondsLeft > 0 ? (
                          <img src={qrDataUrl} alt="Scan with phone" className="w-full h-full object-contain" />
                        ) : (
                          <div className="text-slate-700 text-xs font-bold space-y-2">
                            <p>QR Code Expired</p>
                            <button
                              type="button"
                              onClick={startQrHandoff}
                              className="px-4 py-2 rounded-xl bg-[#d91b5c] text-white text-xs font-bold cursor-pointer"
                            >
                              Generate New QR
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-center gap-2 text-xs text-slate-300 font-semibold">
                        <Loader2 size={14} className="animate-spin text-emerald-400" />
                        <span>
                          Waiting for mobile selfie... ({formatTimer(qrSecondsLeft)})
                        </span>
                      </div>

                      <div className="flex items-center justify-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={startQrHandoff}
                          className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <RefreshCw size={13} /> Refresh QR
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelfieMode("camera")}
                          className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-300 cursor-pointer"
                        >
                          Use This Device Camera
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Privacy Note */}
                  <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3.5 flex items-start gap-2.5">
                    <Lock size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      <strong className="text-slate-800">100% Private:</strong> Your live selfie is strictly used for AI verification and never shown on your public profile.
                    </p>
                  </div>
                </div>
              )}

              {/* TAB 2: GOVERNMENT ID VERIFICATION */}
              {activeTab === "govid" && (
                <div className="space-y-4">
                  {isSubmittedPending ? (
                    <div className="rounded-3xl bg-amber-50 border border-amber-200 p-6 text-center space-y-3">
                      <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
                        <Clock size={28} />
                      </div>
                      <h3 className="text-lg font-extrabold text-slate-900">
                        Document Under Review
                      </h3>
                      <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
                        Your Govt ID has been securely submitted. Our Trust team verifies documents within 24 hours — or switch to <strong>Live Selfie</strong> for instant verification!
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab("selfie")}
                        className="px-5 py-2.5 rounded-xl bg-[#d91b5c] text-white text-xs font-bold cursor-pointer"
                      >
                        Verify Instantly with Live Selfie
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-2.5">
                        <label className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                          1. Select Government ID Type
                        </label>
                        <div className="grid grid-cols-2 gap-2.5">
                          {DOC_TYPES.map((doc) => {
                            const Icon = doc.icon;
                            const active = selectedDocType === doc.id;
                            return (
                              <button
                                key={doc.id}
                                type="button"
                                onClick={() => setSelectedDocType(doc.id)}
                                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                                  active
                                    ? "bg-rose-50/70 border-[#d91b5c] ring-2 ring-[#d91b5c]/15"
                                    : "bg-white border-slate-200 hover:border-slate-300"
                                }`}
                              >
                                <div
                                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                    active
                                      ? "bg-[#d91b5c] text-white"
                                      : "bg-slate-100 text-slate-600"
                                  }`}
                                >
                                  <Icon size={17} />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-extrabold text-slate-900 truncate">
                                    {doc.id}
                                  </p>
                                  <p className="text-[10px] text-slate-500 font-medium">
                                    {doc.hint}
                                  </p>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-2.5">
                        <label className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                          2. Upload Clear Photo of {selectedDocType}
                        </label>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp,application/pdf"
                          onChange={handleFileChange}
                          className="hidden"
                        />

                        {previewUrl ? (
                          <div className="relative rounded-2xl border border-slate-200 overflow-hidden bg-slate-50 p-3">
                            <img
                              src={previewUrl}
                              alt="Selected ID"
                              className="w-full max-h-56 object-contain rounded-xl"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedFile(null);
                                if (previewUrl) URL.revokeObjectURL(previewUrl);
                                setPreviewUrl(null);
                              }}
                              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-900/80 text-white flex items-center justify-center hover:bg-rose-600 transition-colors cursor-pointer"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="w-full rounded-2xl border-2 border-dashed border-slate-300 hover:border-[#d91b5c] bg-slate-50/70 hover:bg-rose-50/30 py-8 px-4 flex flex-col items-center justify-center gap-2 transition-all cursor-pointer"
                          >
                            <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-[#d91b5c] shadow-xs">
                              <Upload size={22} />
                            </div>
                            <p className="text-sm font-extrabold text-slate-800">
                              Tap to Upload {selectedDocType}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              JPG, PNG, WEBP or PDF • Max 5MB
                            </p>
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={!selectedFile || submitting}
                        onClick={handleGovtSubmit}
                        className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 disabled:opacity-45 text-white font-extrabold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                      >
                        {submitting ? (
                          <>
                            <Loader2 size={17} className="animate-spin" />
                            Uploading Securely...
                          </>
                        ) : (
                          <>
                            <Shield size={17} />
                            Submit {selectedDocType} for Verification
                          </>
                        )}
                      </button>

                      <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/70 p-3.5 flex items-start gap-2.5">
                        <Lock size={16} className="text-emerald-700 shrink-0 mt-0.5" />
                        <p className="text-[11px] text-emerald-900/80 leading-relaxed">
                          <strong>UIDAI & DPDP Compliant:</strong> Your ID is encrypted, never shown to any member, and deleted after verification.
                        </p>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </DesktopAccountShell>
  );
}
