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
} from "lucide-react";
import { toast } from "sonner";
import { fetchProfileDetailsApi, uploadGovtDocumentApi } from "@/lib/api";
import { getAuthToken } from "@/lib/auth";
import DesktopAccountShell from "@/components/layout/dashboard/DesktopAccountShell";

export default function ProfileVerificationPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [loading, setLoading] = useState(true);
  const [isVerified, setIsVerified] = useState(false);
  const [isSubmittedPending, setIsSubmittedPending] = useState(false);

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

  return (
    <DesktopAccountShell
      sectionTitle="Profile Verification"
      sectionSubtitle="Upload a valid Govt ID to earn the Verified Tick on your profile"
    >
      <div className="min-h-screen lg:min-h-0 bg-white font-sans text-slate-900 pb-24 lg:pb-0">
        <div className="w-full max-w-[480px] lg:max-w-none mx-auto bg-white lg:rounded-2xl lg:border lg:border-slate-200/80 lg:shadow-[0_4px_20px_rgba(15,23,42,0.04)] overflow-hidden">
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
            <div className="flex flex-col items-center justify-center py-24 text-slate-400">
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
            <div className="p-5 sm:p-8 bg-white">
              <div className="max-w-md mx-auto space-y-5">
                {isSubmittedPending ? (
                  <div className="py-12 px-6 rounded-3xl bg-amber-50/70 border border-amber-200 text-center space-y-3">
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
            </div>
          )}
        </div>
      </div>
    </DesktopAccountShell>
  );
}
