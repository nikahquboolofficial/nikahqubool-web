"use client";

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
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
  Heart,
  Trash2,
  Loader2,
  Shield,
} from 'lucide-react';
import { toast } from 'sonner';
import { fetchProfileDetailsApi, uploadGovtDocumentApi } from '@/lib/api';
import { getAuthToken } from '@/lib/auth';

const DOC_TYPES = [
  { id: 'Masked Aadhaar', apiVal: 'Aadhaar', icon: CreditCard },
  { id: 'Passport', apiVal: 'Passport', icon: BookOpen },
  { id: 'Driving License', apiVal: 'DrivingLicense', icon: Car },
  { id: 'Voter ID', apiVal: 'VoterID', icon: FileCheck2 },
];

export default function ProfileVerificationPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [loading, setLoading] = useState(true);
  const [isVerified, setIsVerified] = useState(false);
  const [isSubmittedPending, setIsSubmittedPending] = useState(false);
  const [selectedDocType, setSelectedDocType] = useState('Masked Aadhaar');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadVerificationStatus = async () => {
    const token = getAuthToken();
    if (!token) {
      router.push('/login');
      return;
    }

    let userId = 0;
    try {
      const stored = localStorage.getItem('user_details') || localStorage.getItem('user_session');
      if (stored) {
        const parsed = JSON.parse(stored);
        userId = Number(parsed.userId || parsed.UserId || parsed.id || 0);
      }
    } catch {}

    try {
      const res = await fetchProfileDetailsApi(userId, token);
      if (res.success && res.data) {
        const p = res.data.profile || res.data.Profile || res.data;
        const verified = Boolean(p.isVerified === true || p.isVerified === 1 || p.IsVerified === true);
        const docUrl = String(p.govtIdDocumentUrl || p.GovtIdDocumentUrl || p.idDocumentUrl || '').trim();
        const status = String(p.idVerificationStatus || p.verificationStatus || '').trim().toLowerCase();
        setIsVerified(verified);
        setIsSubmittedPending(!verified && (docUrl.length > 0 || status === 'pending' || status === 'submitted'));
      }
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    loadVerificationStatus();
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be under 5MB.', { id: 'nq-toast' });
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async () => {
    if (!selectedFile || submitting) return;
    const token = getAuthToken();
    if (!token) {
      router.push('/login');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('Document', selectedFile);
      const docMeta = DOC_TYPES.find((d) => d.id === selectedDocType) || DOC_TYPES[0];
      fd.append('DocumentType', docMeta.apiVal);

      const res = await uploadGovtDocumentApi(fd, token);
      if (res.success) {
        toast.success('Document submitted! Our Trust & Safety team will review it within 24 hours.', { id: 'nq-toast' });
        setIsSubmittedPending(true);
        setSelectedFile(null);
        if (previewUrl) {
          URL.revokeObjectURL(previewUrl);
          setPreviewUrl(null);
        }
        await loadVerificationStatus();
      } else {
        toast.error(res.message || 'Failed to upload document. Please try again.', { id: 'nq-toast' });
      }
    } catch {
      toast.error('Failed to upload document. Please try again.', { id: 'nq-toast' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white font-sans text-slate-900 pb-28 pt-0 selection:bg-[#E21E5B] selection:text-white">
      {/* FIXED APP-STYLE HEADER BAR */}
      <div className="fixed top-0 lg:top-20 inset-x-0 z-40 bg-white py-3 px-4 sm:px-6 border-b border-slate-100 shadow-[0_1px_3px_rgba(0,0,0,0.02)]">
        <div className="max-w-xl mx-auto flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-9 h-9 rounded-full bg-white border border-slate-200/80 flex items-center justify-center text-slate-700 hover:bg-slate-50 active:scale-95 transition cursor-pointer shrink-0"
            aria-label="Back"
          >
            <ChevronLeft size={20} className="stroke-[2.5]" />
          </button>
          <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900">
            Profile Verification
          </h1>
        </div>
      </div>

      <div className="max-w-xl mx-auto px-4 sm:px-6 pt-16 lg:pt-20 space-y-5">
        {loading ? (
          <div className="py-24 flex justify-center">
            <Loader2 size={28} className="animate-spin text-[#E21E5B]" />
          </div>
        ) : (
          <>
            {/* 1. HERO STATUS BANNER */}
            {isVerified ? (
              <div className="p-5 rounded-3xl bg-gradient-to-br from-emerald-800 to-emerald-600 text-white flex items-center gap-4 shadow-sm">
                <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                  <CheckCircle2 size={26} className="text-white" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold">Your Profile is Verified</h2>
                  <p className="text-xs text-emerald-100 mt-0.5 leading-relaxed">
                    Your Verified Blue Badge is live! Families see your profile with higher trust and priority.
                  </p>
                </div>
              </div>
            ) : isSubmittedPending ? (
              <div className="p-5 rounded-3xl bg-amber-50 border border-amber-200 flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
                  <Clock size={24} className="text-amber-600" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-amber-900">Document Under Review</h2>
                  <p className="text-xs text-amber-700 mt-0.5 leading-relaxed">
                    We received your Govt ID. Our Trust &amp; Safety team approves genuine profiles within 2–24 hours.
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-5 rounded-3xl bg-gradient-to-br from-[#1E1B4B] to-[#4C0519] text-white flex items-center gap-4 shadow-sm">
                <div className="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                  <ShieldCheck size={26} className="text-sky-400" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold">Get Your Verified Badge</h2>
                  <p className="text-xs text-rose-100/90 mt-0.5 leading-relaxed">
                    Complete quick Govt ID verification to build instant confidence with genuine Muslim families.
                  </p>
                </div>
              </div>
            )}

            {/* 2. TRUST BENEFITS STRIP */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="bg-white border border-slate-100 rounded-2xl p-3 text-center">
                <div className="w-9 h-9 rounded-full bg-rose-50 text-[#E21E5B] flex items-center justify-center mx-auto mb-1.5">
                  <Heart size={17} />
                </div>
                <p className="text-xs font-extrabold text-slate-900">3x Proposals</p>
                <p className="text-[10px] text-slate-400 font-medium">Higher trust</p>
              </div>
              <div className="bg-white border border-slate-100 rounded-2xl p-3 text-center">
                <div className="w-9 h-9 rounded-full bg-sky-50 text-sky-600 flex items-center justify-center mx-auto mb-1.5">
                  <CheckCircle2 size={17} />
                </div>
                <p className="text-xs font-extrabold text-slate-900">Blue Badge</p>
                <p className="text-[10px] text-slate-400 font-medium">On your profile</p>
              </div>
              <div className="bg-white border border-slate-100 rounded-2xl p-3 text-center">
                <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-1.5">
                  <Lock size={17} />
                </div>
                <p className="text-xs font-extrabold text-slate-900">100% Private</p>
                <p className="text-[10px] text-slate-400 font-medium">Never public</p>
              </div>
            </div>

            {/* 3. GOVERNMENT ID UPLOAD CARD */}
            <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-[0_4px_16px_rgba(0,0,0,0.03)]">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-full bg-rose-50 text-[#E21E5B] text-[10px] font-black tracking-wider uppercase">
                  GOVT ID VERIFICATION
                </span>
                {isVerified ? (
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10.5px] font-bold">
                    ✓ Verified
                  </span>
                ) : isSubmittedPending ? (
                  <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-[10.5px] font-bold">
                    Under Review
                  </span>
                ) : null}
              </div>

              <div>
                <h3 className="text-base font-extrabold text-slate-900">Upload Government Issued ID</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Verify your real name &amp; age to earn the official Nikah Qubool Verified Trust Badge.
                </p>
              </div>

              {/* Document Type Pills */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-700">Select Document Type</p>
                <div className="flex flex-wrap gap-2">
                  {DOC_TYPES.map((doc) => {
                    const Icon = doc.icon;
                    const active = selectedDocType === doc.id;
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => setSelectedDocType(doc.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                          active
                            ? 'bg-rose-50 border-[#E21E5B] text-[#E21E5B]'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <Icon size={14} />
                        <span>{doc.id}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Hidden File Input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />

              {/* Interactive Upload Dropzone / Preview */}
              {selectedFile && previewUrl ? (
                <div className="p-3 rounded-2xl bg-slate-50 border border-rose-200 space-y-3">
                  <img
                    src={previewUrl}
                    alt="Document Preview"
                    className="w-full h-48 object-cover rounded-xl"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle2 size={17} className="text-emerald-600 shrink-0" />
                      <span className="text-xs font-bold text-slate-900 truncate">{selectedFile.name}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-2.5 py-1 text-xs font-bold text-[#E21E5B] hover:underline cursor-pointer"
                      >
                        Change
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFile(null);
                          if (previewUrl) URL.revokeObjectURL(previewUrl);
                          setPreviewUrl(null);
                        }}
                        className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                        aria-label="Remove file"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-7 px-4 rounded-2xl bg-rose-50/40 hover:bg-rose-50/70 border border-dashed border-rose-300 flex flex-col items-center justify-center text-center gap-2 transition cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-full bg-rose-100 text-[#E21E5B] flex items-center justify-center">
                    <Upload size={22} />
                  </div>
                  <span className="text-sm font-extrabold text-[#E21E5B]">
                    Tap to Upload {selectedDocType}
                  </span>
                  <span className="text-[11px] text-slate-500 font-medium">
                    Supports JPG, PNG, WEBP (Max 5MB)
                  </span>
                </button>
              )}

              {/* UIDAI Privacy Notice */}
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-2.5">
                <Shield size={17} className="text-amber-600 shrink-0 mt-0.5" />
                <p className="text-[11.5px] text-amber-900 leading-relaxed">
                  <strong>UIDAI Privacy Notice:</strong> Please upload only a Masked Aadhaar (first 8 digits hidden) or Passport / Driving License / Voter ID. Documents are encrypted, reviewed privately, and never displayed to other members.
                </p>
              </div>

              {/* Submit Button */}
              <button
                type="button"
                disabled={!selectedFile || submitting}
                onClick={handleSubmit}
                className={`w-full py-3.5 rounded-full text-sm font-extrabold flex items-center justify-center gap-2 transition ${
                  selectedFile && !submitting
                    ? 'bg-[#E21E5B] hover:bg-[#c81850] text-white shadow-sm cursor-pointer active:scale-[0.99]'
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                {submitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Submitting Document...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck size={17} />
                    <span>Submit for Admin Verification</span>
                  </>
                )}
              </button>
            </div>

            {/* 4. PRIVACY GUARANTEE FOOTER */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-3">
              <Lock size={16} className="text-slate-500 shrink-0" />
              <p className="text-[11.5px] text-slate-600 leading-relaxed">
                Nikah Qubool™ uses bank-grade encryption. Verification files are strictly confidential and deleted after audit.
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
