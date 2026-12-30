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
  BadgeCheck,
  Camera,
  CreditCard,
  AlertTriangle,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import {
  fetchProfileDetailsApi,
  uploadGovtDocumentApi,
  verifySelfieFaceMatchApi,
} from "@/lib/api";
import { getAuthToken } from "@/lib/auth";
import DesktopAccountShell from "@/components/layout/dashboard/DesktopAccountShell";
import { LiveOvalSelfieScannerModal } from "@/components/profile/PhotoVerificationModals";

export default function ProfileVerificationPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [loading, setLoading] = useState(true);
  const [isVerified, setIsVerified] = useState(false);
  const [isSubmittedPending, setIsSubmittedPending] = useState(false);
  const [photoCount, setPhotoCount] = useState(0);

  // Instant Live Selfie state (exact same Blink Liveness + 512-dim ArcFace algorithm)
  const [selfieScannerOpen, setSelfieScannerOpen] = useState(false);
  const [selfieVerifying, setSelfieVerifying] = useState(false);

  // Govt ID state
  const [showGovtUpload, setShowGovtUpload] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const syncVerifiedToStorage = (verified: boolean) => {
    try {
      for (const key of ["user_details", "user_session"]) {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          parsed.isVerified = verified;
          parsed.IsVerified = verified;
          localStorage.setItem(key, JSON.stringify(parsed));
        }
      }
      window.dispatchEvent(new Event("nq_profile_verified_updated"));
    } catch {}
  };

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
        const photosArr = Array.isArray(res.data.photos || res.data.Photos || p.photos)
          ? (res.data.photos || res.data.Photos || p.photos)
          : [];
        const mainPhoto = String(p.mainPhotoUrl || p.MainPhotoUrl || p.photoUrl || "").trim();
        const count = photosArr.length > 0 ? photosArr.length : mainPhoto ? 1 : 0;

        setIsVerified(verified);
        setPhotoCount(count);
        setIsSubmittedPending(
          !verified &&
            (docUrl.length > 0 ||
              status === "pending" ||
              status === "submitted" ||
              status === "pending_admin_review")
        );
        syncVerifiedToStorage(verified);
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

  const handleSelfieCaptured = async (selfieDataUrl: string) => {
    const token = getAuthToken();
    if (!token) {
      setSelfieScannerOpen(false);
      router.push("/login");
      return;
    }

    setSelfieVerifying(true);
    try {
      const res = await verifySelfieFaceMatchApi(selfieDataUrl, token);
      if (res.success) {
        setSelfieVerifying(false);
        setSelfieScannerOpen(false);
        setIsVerified(true);
        setIsSubmittedPending(false);
        syncVerifiedToStorage(true);
        toast.success(res.message || "Profile verified! Your Blue Tick is now live.", {
          id: "nq-toast",
        });
        await loadVerificationStatus();
      } else {
        setSelfieVerifying(false);
        setSelfieScannerOpen(false);
        toast.error(
          res.message || "Selfie did not match your profile photos. Please check your Gallery photos.",
          { id: "nq-toast" }
        );
      }
    } catch {
      setSelfieVerifying(false);
      setSelfieScannerOpen(false);
      toast.error("Selfie verification failed. Please try again.", { id: "nq-toast" });
    }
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
    if (photoCount === 0) {
      toast.error("Please upload at least 1 profile photo first.", { id: "nq-toast" });
      return;
    }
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
        toast.success("Govt ID submitted for Admin review!", { id: "nq-toast" });
        setIsSubmittedPending(true);
        setShowGovtUpload(false);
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

  const hasPhotos = photoCount > 0;

  return (
    <DesktopAccountShell
      sectionTitle="Verify Your Profile"
      sectionSubtitle="Earn the Verified Blue Tick via Instant Live Selfie or Government ID"
    >
      <div className="min-h-screen lg:min-h-0 bg-white font-sans text-slate-900 pb-24 lg:pb-0">
        <div className="w-full max-w-[480px] lg:max-w-none mx-auto bg-white lg:rounded-2xl lg:border lg:border-slate-200/80 lg:shadow-[0_4px_20px_rgba(15,23,42,0.04)] overflow-hidden">
          {/* Mobile Sticky App Bar */}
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
              Verify Your Profile
            </h1>
          </header>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-24 text-slate-400">
              <Loader2 size={28} className="animate-spin text-[#d91b5c]" />
            </div>
          ) : isVerified ? (
            /* 🔒 PERMANENTLY VERIFIED STATE — NO RE-VERIFICATION ALLOWED */
            <div className="py-12 px-6 text-center space-y-4 bg-white max-w-md mx-auto">
              <div className="rounded-2xl bg-sky-50/90 border border-sky-200 p-6 space-y-3">
                <div className="w-16 h-16 mx-auto rounded-full bg-[#0284C7] text-white flex items-center justify-center shadow-lg shadow-sky-500/25">
                  <BadgeCheck size={36} />
                </div>
                <h2 className="text-xl font-black text-[#0369A1]">Profile Verified!</h2>
                <p className="text-[13px] text-[#0C4A6E] leading-relaxed">
                  Your Blue Tick is live across Matches, Search &amp; Chat. Your face profile is
                  securely locked against unauthorized photo changes.
                </p>
              </div>
              <button
                type="button"
                onClick={() => router.push("/dashboard/my-profile")}
                className="w-full py-3.5 rounded-xl bg-[#d91b5c] hover:bg-[#be1650] text-white text-sm font-extrabold shadow-md shadow-rose-500/20 transition-all cursor-pointer"
              >
                Back to My Profile
              </button>
            </div>
          ) : isSubmittedPending ? (
            /* ⏳ GOVT ID UNDER ADMIN REVIEW — NO DUPLICATE SUBMIT */
            <div className="p-5 sm:p-8 bg-white max-w-md mx-auto space-y-4">
              <div className="py-8 px-6 rounded-2xl bg-amber-50/90 border border-amber-200 text-center space-y-3">
                <div className="w-14 h-14 mx-auto rounded-full bg-amber-100 text-amber-600 flex items-center justify-center">
                  <Clock size={30} />
                </div>
                <h3 className="text-lg font-black text-amber-900">Govt ID Under Review</h3>
                <p className="text-[13px] text-amber-800 leading-relaxed">
                  Our team is verifying your Govt ID against your profile photo. Usually approved
                  within a few hours.
                </p>
                <div className="mt-2 pt-3 border-t border-amber-200/80 text-[12px] text-amber-900 font-semibold">
                  Note: Your last profile photo cannot be deleted while verification is in review.
                </div>
              </div>
              <button
                type="button"
                onClick={() => router.push("/dashboard")}
                className="w-full py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-extrabold transition-all cursor-pointer"
              >
                Explore Matches
              </button>
            </div>
          ) : (
            /* ✨ DESIGN 1 — CLEAN CARD STACK (SELFIE AUTO + GOVT ID ADMIN) */
            <div className="p-5 sm:p-7 bg-white max-w-md mx-auto space-y-4">
              {/* Hero */}
              <div className="text-center pt-1 pb-2">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-[#0284C7] to-[#0EA5E9] text-white flex items-center justify-center shadow-lg shadow-sky-500/25 mb-3">
                  <BadgeCheck size={30} />
                </div>
                <h2 className="text-[20px] font-black text-slate-900 tracking-tight">
                  Earn Your Blue Tick
                </h2>
                <p className="text-[12.5px] text-slate-500 mt-1 leading-relaxed">
                  Choose either method below. Your selfie &amp; ID stay 100% private and are never
                  shown to anyone.
                </p>
              </div>

              {/* 0-Photo Guard Banner */}
              {!hasPhotos && (
                <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-amber-900 font-extrabold text-[13px]">
                    <AlertTriangle size={16} className="text-amber-600 shrink-0" />
                    <span>At least 1 profile photo required</span>
                  </div>
                  <p className="text-[12px] text-amber-800 leading-relaxed">
                    Upload at least 1 clear solo photo to your Gallery first so we can verify your
                    identity accurately.
                  </p>
                  <button
                    type="button"
                    onClick={() => router.push("/dashboard/gallery")}
                    className="w-full py-2.5 rounded-xl bg-[#d91b5c] hover:bg-[#be1650] text-white text-[12.5px] font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <Camera size={15} />
                    <span>Upload Photo in Gallery</span>
                  </button>
                </div>
              )}

              {/* Option 1: Instant Live Selfie (Recommended) */}
              <div
                className={`rounded-2xl border-[1.5px] p-4 transition-all ${
                  hasPhotos
                    ? "border-[#d91b5c] bg-[#FFF9FB] shadow-[0_6px_20px_rgba(217,27,92,0.08)]"
                    : "border-slate-200 bg-slate-50/70 opacity-55 pointer-events-none"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-xl bg-rose-100 text-[#d91b5c] flex items-center justify-center shrink-0">
                    <Camera size={21} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="inline-block px-2 py-0.5 rounded-full bg-[#d91b5c] text-white text-[10px] font-extrabold tracking-wide mb-1">
                      INSTANT • 5 SECONDS
                    </span>
                    <h3 className="text-[15px] font-extrabold text-slate-900">
                      Verify with Live Selfie
                    </h3>
                    <p className="text-[12px] text-slate-500 mt-0.5 leading-snug">
                      Quick blink selfie matched with your profile photos by AI. Instant automatic
                      Blue Tick!
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!hasPhotos || selfieVerifying}
                  onClick={() => setSelfieScannerOpen(true)}
                  className="mt-3.5 w-full py-2.5 rounded-xl bg-[#d91b5c] hover:bg-[#be1650] text-white text-[13px] font-extrabold flex items-center justify-center gap-1.5 shadow-sm shadow-rose-500/20 transition-all cursor-pointer"
                >
                  <span>Start Instant Selfie</span>
                  <ArrowRight size={15} />
                </button>
              </div>

              {/* Option 2: Government ID (Admin Review) */}
              <div
                className={`rounded-2xl border-[1.5px] p-4 transition-all ${
                  hasPhotos
                    ? "border-slate-200 bg-white"
                    : "border-slate-200 bg-slate-50/70 opacity-55 pointer-events-none"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                    <CreditCard size={21} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="inline-block px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-extrabold tracking-wide mb-1">
                      ADMIN REVIEW
                    </span>
                    <h3 className="text-[15px] font-extrabold text-slate-900">
                      Verify with Govt ID
                    </h3>
                    <p className="text-[12px] text-slate-500 mt-0.5 leading-snug">
                      Upload Aadhaar, PAN, Passport or Driving License. Great for family-managed
                      profiles.
                    </p>
                  </div>
                </div>

                {!showGovtUpload ? (
                  <button
                    type="button"
                    disabled={!hasPhotos}
                    onClick={() => setShowGovtUpload(true)}
                    className="mt-3.5 w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[13px] font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <span>Upload Govt ID</span>
                    <ArrowRight size={15} />
                  </button>
                ) : (
                  <div className="mt-3.5 space-y-3 pt-3 border-t border-slate-100">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      onChange={handleFileChange}
                      className="hidden"
                    />

                    {previewUrl ? (
                      <div className="relative rounded-2xl border border-slate-200 overflow-hidden bg-slate-50 p-2">
                        <img
                          src={previewUrl}
                          alt="Govt ID Preview"
                          className="w-full h-48 object-contain rounded-xl"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedFile(null);
                            if (previewUrl) URL.revokeObjectURL(previewUrl);
                            setPreviewUrl(null);
                          }}
                          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-slate-900/80 text-white flex items-center justify-center hover:bg-rose-600 transition-colors cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full py-7 rounded-2xl border-2 border-dashed border-slate-300 hover:border-[#d91b5c] bg-slate-50/70 hover:bg-rose-50/30 flex flex-col items-center justify-center gap-2 px-4 text-center transition-all cursor-pointer"
                      >
                        <Upload size={24} className="text-[#d91b5c]" />
                        <p className="text-[13px] font-extrabold text-slate-800">
                          Tap to select Govt ID photo
                        </p>
                        <p className="text-[11px] text-slate-500">JPG, PNG, WEBP or PDF (Max 5MB)</p>
                      </button>
                    )}

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowGovtUpload(false);
                          setSelectedFile(null);
                          if (previewUrl) URL.revokeObjectURL(previewUrl);
                          setPreviewUrl(null);
                        }}
                        className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[12.5px] font-bold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={!selectedFile || submitting}
                        onClick={handleGovtSubmit}
                        className="flex-1 py-2.5 rounded-xl bg-[#d91b5c] hover:bg-[#be1650] disabled:opacity-40 text-white text-[13px] font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {submitting ? (
                          <>
                            <Loader2 size={15} className="animate-spin" />
                            <span>Submitting...</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 size={15} />
                            <span>Submit Govt ID</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Privacy Trust Footer */}
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 flex items-start gap-2.5 text-[11.5px] text-slate-500 leading-relaxed">
                <ShieldCheck size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-700">100% Private:</strong> Your selfie &amp; Govt
                  ID are encrypted and never displayed on your profile.
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Exact same Live Blink Selfie Scanner + QR Mobile fallback */}
      <LiveOvalSelfieScannerModal
        open={selfieScannerOpen}
        verifying={selfieVerifying}
        statusText="Matching live selfie with your profile photos..."
        onCaptureSelfie={handleSelfieCaptured}
        onClose={() => !selfieVerifying && setSelfieScannerOpen(false)}
      />
    </DesktopAccountShell>
  );
}
