"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  CheckCircle2,
  Clock,
  Upload,
  Trash2,
  Loader2,
  ScanFace,
  CreditCard,
  Smartphone,
  RefreshCw,
  BadgeCheck,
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

type VerificationTab = "selfie" | "govid";

function markLocalProfileVerified() {
  if (typeof window === "undefined") return;
  try {
    ["user_details", "user_session", "cached_profile_details"].forEach((key) => {
      const raw = localStorage.getItem(key);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      parsed.isVerified = true;
      parsed.IsVerified = true;
      if (parsed.profile && typeof parsed.profile === "object") {
        parsed.profile.isVerified = true;
        parsed.profile.IsVerified = true;
      }
      if (parsed.data && typeof parsed.data === "object") {
        parsed.data.isVerified = true;
        if (parsed.data.profile) parsed.data.profile.isVerified = true;
      }
      localStorage.setItem(key, JSON.stringify(parsed));
    });
  } catch {}
}

export default function ProfileVerificationPage() {
  const router = useRouter();
  const { connection } = useSignalR();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [loading, setLoading] = useState(true);
  const [isVerified, setIsVerified] = useState(false);
  const [isSubmittedPending, setIsSubmittedPending] = useState(false);

  const [activeTab, setActiveTab] = useState<VerificationTab>("selfie");
  const [showQrMode, setShowQrMode] = useState(false);

  // Laptop -> Phone QR state
  const [qrLoading, setQrLoading] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [qrSessionToken, setQrSessionToken] = useState<string>("");
  const [qrSecondsLeft, setQrSecondsLeft] = useState<number>(300);

  // Simple Govt ID upload state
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
        if (verified) markLocalProfileVerified();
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

  useEffect(() => {
    if (!connection) return;
    const handler = (payload: any) => {
      if (payload?.verified) {
        markLocalProfileVerified();
        setIsVerified(true);
        setShowQrMode(false);
        setQrSessionToken("");
        toast.success("Profile Verified! Blue Badge activated.", { id: "nq-toast" });
        loadVerificationStatus();
      }
    };
    connection.on("VerificationCompleted", handler);
    return () => {
      connection.off("VerificationCompleted", handler);
    };
  }, [connection, loadVerificationStatus]);

  const startQrHandoff = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      router.push("/login");
      return;
    }
    setShowQrMode(true);
    setQrLoading(true);
    setQrDataUrl("");
    setQrSessionToken("");

    const res = await createSelfieQrSessionApi(token);
    if (!res.success || !res.sessionToken) {
      setQrLoading(false);
      toast.error(res.message || "Could not create QR session.", { id: "nq-toast" });
      return;
    }

    const origin = typeof window !== "undefined" ? window.location.origin : "https://nikahqubool.in";
    const mobileUrl = `${origin}/verify-selfie?session=${encodeURIComponent(res.sessionToken)}`;
    setQrDataUrl(
      `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=10&color=0f172a&bgcolor=ffffff&data=${encodeURIComponent(mobileUrl)}`
    );
    setQrSessionToken(res.sessionToken);
    setQrSecondsLeft(res.expiresInSeconds || 300);
    setQrLoading(false);
  }, [router]);

  useEffect(() => {
    if (!showQrMode || !qrSessionToken || isVerified) return;

    const countdown = window.setInterval(() => {
      setQrSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    const poller = window.setInterval(async () => {
      const token = getAuthToken();
      if (!token) return;
      const statusRes = await getSelfieQrStatusApi(qrSessionToken, token);
      if (statusRes.status === "verified") {
        markLocalProfileVerified();
        setIsVerified(true);
        setShowQrMode(false);
        toast.success("Profile Verified! Blue Badge activated.", { id: "nq-toast" });
        loadVerificationStatus();
      } else if (statusRes.status === "failed" && statusRes.message) {
        toast.error(statusRes.message, { id: "nq-toast" });
      }
    }, 3000);

    return () => {
      window.clearInterval(countdown);
      window.clearInterval(poller);
    };
  }, [showQrMode, qrSessionToken, isVerified, loadVerificationStatus]);

  const handleSelfieCaptured = async (selfieBase64: string) => {
    const token = getAuthToken();
    if (!token) {
      router.push("/login");
      return { success: false, message: "Please login again." };
    }
    const res = await verifySelfieFaceMatchApi(selfieBase64, token);
    if (res.success) {
      markLocalProfileVerified();
      toast.success("Profile Verified! Blue Badge activated.", { id: "nq-toast" });
      setTimeout(() => {
        setIsVerified(true);
        loadVerificationStatus();
      }, 900);
    } else {
      toast.error(res.message || "Face mismatch. Please try again.", { id: "nq-toast" });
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
      fd.append("DocumentType", "GovtID");

      const res = await uploadGovtDocumentApi(fd, token);
      if (res.success) {
        toast.success("Govt ID submitted for verification!", { id: "nq-toast" });
        setIsSubmittedPending(true);
        setSelectedFile(null);
        if (previewUrl) {
          URL.revokeObjectURL(previewUrl);
          setPreviewUrl(null);
        }
        await loadVerificationStatus();
      } else {
        toast.error(res.message || "Failed to upload document.", { id: "nq-toast" });
      }
    } catch {
      toast.error("Upload failed. Please try again.", { id: "nq-toast" });
    } finally {
      setSubmitting(false);
    }
  };

  const formatTimer = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;

  return (
    <DesktopAccountShell
      sectionTitle="Profile Verification"
      sectionSubtitle="Verify with Live Selfie or Govt ID to get the Verified Tick"
    >
      <div className="min-h-screen lg:min-h-0 bg-white font-sans text-slate-900 pb-24 lg:pb-0">
        <div className="w-full max-w-[480px] lg:max-w-none mx-auto bg-white lg:rounded-2xl lg:border lg:border-slate-200/80 lg:shadow-[0_4px_20px_rgba(15,23,42,0.04)] overflow-hidden">
          {/* Pure White Mobile Header */}
          <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-slate-100 px-3.5 py-3 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => router.back()}
              className="w-9 h-9 rounded-full flex items-center justify-center text-slate-800 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer"
              aria-label="Go Back"
            >
              <ChevronLeft size={22} className="stroke-[2.2]" />
            </button>
            <h1 className="text-[16px] font-extrabold text-slate-900 tracking-tight">
              Profile Verification
            </h1>
          </header>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-24 gap-3 text-slate-400">
              <Loader2 size={28} className="animate-spin text-[#d91b5c]" />
            </div>
          ) : isVerified ? (
            <div className="py-14 px-6 text-center space-y-4 bg-white">
              <div className="w-20 h-20 mx-auto rounded-full bg-emerald-50 border-2 border-emerald-200 flex items-center justify-center text-emerald-500">
                <BadgeCheck size={46} />
              </div>
              <div className="space-y-1">
                <h2 className="text-xl font-black text-slate-900">Verified Profile</h2>
                <p className="text-xs text-slate-500">
                  Your Verified Tick is now visible on your profile.
                </p>
              </div>
              <button
                type="button"
                onClick={() => router.push("/dashboard/my-profile")}
                className="px-7 py-3 rounded-full bg-[#d91b5c] hover:bg-[#be1650] text-white text-xs font-extrabold shadow-md shadow-rose-500/20 transition-all cursor-pointer"
              >
                View My Profile
              </button>
            </div>
          ) : (
            <div className="p-5 sm:p-7 space-y-6 bg-white">
              {/* Clean Minimal VIP Pill Switcher */}
              <div className="max-w-sm mx-auto grid grid-cols-2 p-1 rounded-full bg-slate-100 border border-slate-200/70">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("selfie");
                    setShowQrMode(false);
                  }}
                  className={`py-2.5 px-4 rounded-full text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    activeTab === "selfie"
                      ? "bg-white text-[#d91b5c] shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <ScanFace size={15} />
                  Live Selfie
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("govid");
                    setShowQrMode(false);
                  }}
                  className={`py-2.5 px-4 rounded-full text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    activeTab === "govid"
                      ? "bg-white text-[#d91b5c] shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <CreditCard size={15} />
                  Govt ID
                </button>
              </div>

              {/* TAB 1: DIRECT BIG RED->GREEN CIRCULAR SELFIE (OR CLEAN WHITE QR) */}
              {activeTab === "selfie" && (
                <>
                  {showQrMode ? (
                    <div className="py-4 flex flex-col items-center text-center space-y-5 bg-white">
                      <div className="space-y-1">
                        <h3 className="text-base font-extrabold text-slate-900">
                          Scan QR with Phone
                        </h3>
                        <p className="text-xs text-slate-500">
                          Complete blink selfie on phone — updates automatically
                        </p>
                      </div>

                      <div className="w-56 h-56 rounded-3xl bg-white border-2 border-slate-200 p-3 flex items-center justify-center shadow-sm">
                        {qrLoading ? (
                          <Loader2 size={28} className="animate-spin text-[#d91b5c]" />
                        ) : qrDataUrl && qrSecondsLeft > 0 ? (
                          <img src={qrDataUrl} alt="Scan QR" className="w-full h-full object-contain" />
                        ) : (
                          <button
                            type="button"
                            onClick={startQrHandoff}
                            className="px-4 py-2 rounded-full bg-[#d91b5c] text-white text-xs font-bold cursor-pointer"
                          >
                            Refresh QR
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                        <Loader2 size={14} className="animate-spin text-emerald-500" />
                        <span>Waiting... ({formatTimer(qrSecondsLeft)})</span>
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={startQrHandoff}
                          className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <RefreshCw size={13} /> Refresh
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowQrMode(false)}
                          className="px-4 py-2 rounded-full bg-rose-50 text-[#d91b5c] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Smartphone size={13} /> Use Camera
                        </button>
                      </div>
                    </div>
                  ) : (
                    <AutoBlinkSelfieScanner
                      onCaptured={handleSelfieCaptured}
                      onSwitchToQr={startQrHandoff}
                      showQrSwitch={true}
                    />
                  )}
                </>
              )}

              {/* TAB 2: SIMPLE GALLERY-STYLE GOVT ID UPLOAD (NO 4-BUTTON GRID, NO POPUP) */}
              {activeTab === "govid" && (
                <div className="max-w-md mx-auto space-y-5">
                  {isSubmittedPending ? (
                    <div className="py-10 px-6 rounded-3xl bg-amber-50/70 border border-amber-200 text-center space-y-3">
                      <Clock size={36} className="mx-auto text-amber-600" />
                      <h3 className="text-base font-extrabold text-slate-900">Under Review</h3>
                      <p className="text-xs text-slate-600">
                        Govt ID submitted. Usually verified within 24 hours.
                      </p>
                    </div>
                  ) : (
                    <>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,application/pdf"
                        onChange={handleFileChange}
                        className="hidden"
                      />

                      {previewUrl ? (
                        <div className="relative rounded-3xl border-2 border-slate-200 overflow-hidden bg-slate-50 p-3">
                          <img
                            src={previewUrl}
                            alt="Govt ID Preview"
                            className="w-full h-64 object-contain rounded-2xl"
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
                          className="w-full h-64 rounded-3xl border-2 border-dashed border-slate-300 hover:border-[#d91b5c] bg-slate-50/60 hover:bg-rose-50/30 flex flex-col items-center justify-center gap-3 px-6 text-center transition-all cursor-pointer"
                        >
                          <div className="w-16 h-16 rounded-full bg-rose-50 text-[#d91b5c] flex items-center justify-center">
                            <Upload size={28} />
                          </div>
                          <div className="space-y-1">
                            <p className="text-base font-extrabold text-slate-900">
                              Upload Govt ID
                            </p>
                            <p className="text-xs text-slate-500">
                              Aadhaar, PAN, Passport, Driving License etc.
                            </p>
                          </div>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={!selectedFile || submitting}
                        onClick={handleGovtSubmit}
                        className="w-full py-3.5 rounded-full bg-[#d91b5c] hover:bg-[#be1650] disabled:opacity-40 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-md shadow-rose-500/20 transition-all cursor-pointer"
                      >
                        {submitting ? (
                          <>
                            <Loader2 size={17} className="animate-spin" />
                            Uploading...
                          </>
                        ) : (
                          <>
                            <CheckCircle2 size={17} />
                            Submit for Verification
                          </>
                        )}
                      </button>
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
