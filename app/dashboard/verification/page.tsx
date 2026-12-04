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
import DesktopAccountShell from '@/components/layout/dashboard/DesktopAccountShell';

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
        const verified = Boolean(
          p.isVerified === true || p.isVerified === 1 || p.IsVerified === true
        );
        const docUrl = String(
          p.govtIdDocUrl || p.govtIdDocumentUrl || p.GovtIdDocumentUrl || p.idDocumentUrl || ''
        ).trim();
        const status = String(p.idVerificationStatus || p.verificationStatus || '')
          .trim()
          .toLowerCase();
        setIsVerified(verified);
        setIsSubmittedPending(
          !verified && (docUrl.length > 0 || status === 'pending' || status === 'submitted')
        );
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
        toast.success('Document submitted! Our Trust team will review it within 24 hours.', {
          id: 'nq-toast',
        });
        setIsSubmittedPending(true);
        setSelectedFile(null);
        if (previewUrl) {
          URL.revokeObjectURL(previewUrl);
          setPreviewUrl(null);
        }
        await loadVerificationStatus();
      } else {
        toast.error(res.message || 'Failed to upload document. Please try again.', {
          id: 'nq-toast',
        });
      }
    } catch {
      toast.error('Failed to upload document. Please try again.', { id: 'nq-toast' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DesktopAccountShell
      sectionTitle="Identity & Trust Badge"
      sectionSubtitle="Submit a valid government ID once to earn the verified badge on your profile"
    >
      <div className="min-h-screen lg:min-h-0 bg-white sm:bg-[#F7F5F8] lg:bg-transparent font-sans text-slate-900 pb-24 lg:pb-0 lg:pt-0 selection:bg-[#d91b5c] selection:text-white">
        <div className="w-full max-w-[480px] lg:max-w-none mx-auto min-h-screen sm:min-h-[78vh] lg:min-h-0 bg-white sm:my-6 lg:my-0 sm:rounded-[26px] lg:rounded-2xl sm:border sm:border-slate-200/70 lg:border-slate-200/80 sm:shadow-[0_12px_40px_rgba(15,23,42,0.06)] lg:shadow-[0_4px_20px_rgba(15,23,42,0.04)] overflow-hidden flex flex-col">
          {/* PURE WHITE HEADER (Mobile Only) */}
          <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-100 px-3.5 py-3 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-9 h-9 rounded-full flex items-center justify-center text-slate-800 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer shrink-0"
            aria-label="Go Back"
          >
            <ChevronLeft size={22} className="stroke-[2.2]" />
          </button>
          <h1 className="text-[16px] font-bold tracking-tight text-slate-900">
            Identity &amp; Trust Badge
          </h1>
        </header>

        <div className="p-4 sm:p-5 flex-1 space-y-4">
          {loading ? (
            <div className="py-24 flex justify-center">
              <Loader2 size={26} className="animate-spin text-[#d91b5c]" />
            </div>
          ) : (
            <>
              {/* PURE WHITE STATUS CARD */}
              <div className="rounded-2xl bg-white border border-slate-200/80 p-4 flex items-center gap-3.5">
                <div
                  className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                    isVerified
                      ? 'bg-emerald-50 text-emerald-600'
                      : isSubmittedPending
                        ? 'bg-amber-50 text-amber-600'
                        : 'bg-sky-50 text-sky-600'
                  }`}
                >
                  {isVerified ? (
                    <CheckCircle2 size={22} />
                  ) : isSubmittedPending ? (
                    <Clock size={22} />
                  ) : (
                    <ShieldCheck size={22} />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-[14px] font-bold text-slate-900">
                      {isVerified
                        ? 'Identity Verified'
                        : isSubmittedPending
                          ? 'Verification Under Review'
                          : 'Earn Your Verified Badge'}
                    </h2>
                    {isVerified && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-[11.5px] text-slate-500 mt-0.5 leading-relaxed">
                    {isVerified
                      ? 'Your Blue Trust Checkmark is live on your profile for genuine families.'
                      : isSubmittedPending
                        ? 'Your ID has been received and is being reviewed privately within 2–24 hours.'
                        : 'Verify your identity privately to build immediate trust and get 3x more responses.'}
                  </p>
                </div>
              </div>

              {/* CLEAN 3-PILLAR TRUST STRIP */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="bg-white border border-slate-200/80 rounded-2xl p-3 text-center">
                  <Heart size={16} className="text-[#d91b5c] mx-auto mb-1" />
                  <p className="text-[11.5px] font-bold text-slate-900">3x Interest</p>
                  <p className="text-[10px] text-slate-400">Family trust</p>
                </div>
                <div className="bg-white border border-slate-200/80 rounded-2xl p-3 text-center">
                  <CheckCircle2 size={16} className="text-sky-600 mx-auto mb-1" />
                  <p className="text-[11.5px] font-bold text-slate-900">Blue Badge</p>
                  <p className="text-[10px] text-slate-400">On profile</p>
                </div>
                <div className="bg-white border border-slate-200/80 rounded-2xl p-3 text-center">
                  <Lock size={16} className="text-emerald-600 mx-auto mb-1" />
                  <p className="text-[11.5px] font-bold text-slate-900">100% Private</p>
                  <p className="text-[10px] text-slate-400">Never shared</p>
                </div>
              </div>

              {/* DOCUMENT UPLOAD CARD */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-4">
                <div className="space-y-1">
                  <h3 className="text-[14.5px] font-bold text-slate-900">
                    Submit Government Photo ID
                  </h3>
                  <p className="text-[11.5px] text-slate-500 leading-relaxed">
                    Choose an accepted document to confirm your name and age.
                  </p>
                </div>

                {/* Document Type Pills */}
                <div className="flex flex-wrap gap-2">
                  {DOC_TYPES.map((doc) => {
                    const Icon = doc.icon;
                    const active = selectedDocType === doc.id;
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => setSelectedDocType(doc.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                          active
                            ? 'bg-[#FFF1F5] border-[#d91b5c] text-[#d91b5c]'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <Icon size={13} />
                        <span>{doc.id}</span>
                      </button>
                    );
                  })}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />

                {selectedFile && previewUrl ? (
                  <div className="p-3 rounded-2xl bg-slate-50 border border-rose-200 space-y-3">
                    <img
                      src={previewUrl}
                      alt="Document Preview"
                      className="w-full h-44 object-cover rounded-xl"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                        <span className="text-xs font-bold text-slate-900 truncate">
                          {selectedFile.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="px-2.5 py-1 text-xs font-bold text-[#d91b5c] hover:underline cursor-pointer"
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
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-7 px-4 rounded-2xl bg-rose-50/25 hover:bg-rose-50/55 border border-dashed border-rose-300 flex flex-col items-center justify-center text-center gap-2 transition cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-full bg-[#FFF1F5] text-[#d91b5c] flex items-center justify-center">
                      <Upload size={20} />
                    </div>
                    <span className="text-[13px] font-bold text-[#d91b5c]">
                      Upload {selectedDocType}
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium">
                      JPG, PNG or WEBP &bull; Max 5MB
                    </span>
                  </button>
                )}

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-start gap-2.5">
                  <Shield size={15} className="text-slate-500 shrink-0 mt-0.5" />
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    <strong>Privacy Guarantee:</strong> Please upload a Masked Aadhaar (first 8 digits hidden) or Passport / Driving License / Voter ID. Your document is encrypted and never shown publicly.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!selectedFile || submitting}
                  onClick={handleSubmit}
                  className={`w-full py-3.5 rounded-full text-sm font-bold flex items-center justify-center gap-2 transition ${
                    selectedFile && !submitting
                      ? 'bg-gradient-to-r from-[#E21E5B] to-[#C2185B] text-white shadow-sm cursor-pointer active:scale-[0.99]'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {submitting ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <span>Submit for Verification</span>
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
      </div>
    </DesktopAccountShell>
  );
}
