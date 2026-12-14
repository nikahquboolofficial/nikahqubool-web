"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { ShieldCheck, CheckCircle2, ArrowLeft, Laptop } from "lucide-react";
import { Toaster, toast } from "sonner";
import { verifySelfieFaceMatchApi, verifySelfieWithQrSessionApi } from "@/lib/api";
import { getAuthToken } from "@/lib/auth";
import AutoBlinkSelfieScanner from "@/components/verification/AutoBlinkSelfieScanner";

function VerifySelfieContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const qrSessionToken = searchParams.get("session");
  const [completedViaQr, setCompletedViaQr] = useState(false);

  const handleCaptured = async (selfieBase64: string) => {
    if (qrSessionToken) {
      const res = await verifySelfieWithQrSessionApi(qrSessionToken, selfieBase64);
      if (res.success) {
        toast.success("Verified! Your computer screen has been updated.", { id: "nq-toast" });
        setCompletedViaQr(true);
      } else {
        toast.error(res.message || "Face did not match your profile photo.", { id: "nq-toast" });
      }
      return res;
    }

    const token = getAuthToken();
    if (!token) {
      toast.error("Please login to verify your profile.", { id: "nq-toast" });
      router.push("/login");
      return { success: false, message: "Please login first." };
    }

    const res = await verifySelfieFaceMatchApi(selfieBase64, token);
    if (res.success) {
      toast.success(res.message || "Selfie verified! Blue badge activated.", { id: "nq-toast" });
      setTimeout(() => router.push("/dashboard/verification"), 1500);
    } else {
      toast.error(res.message || "Face verification failed.", { id: "nq-toast" });
    }
    return res;
  };

  return (
    <div className="min-h-screen bg-[#050814] text-white flex flex-col items-center justify-center p-4">
      <Toaster position="top-center" richColors visibleToasts={1} duration={2500} />

      <div className="w-full max-w-md space-y-5">
        <div className="flex items-center justify-between">
          {!qrSessionToken ? (
            <button
              type="button"
              onClick={() => router.back()}
              className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-slate-200 cursor-pointer"
            >
              <ArrowLeft size={18} />
            </button>
          ) : (
            <div className="w-9" />
          )}

          <div className="flex items-center gap-2">
            <ShieldCheck size={22} className="text-emerald-400" />
            <span className="font-black text-base tracking-tight text-white">Nikah Qubool Verify</span>
          </div>
          <div className="w-9" />
        </div>

        {completedViaQr ? (
          <div className="rounded-3xl bg-gradient-to-b from-emerald-950/90 to-slate-950 border border-emerald-500/40 p-8 text-center space-y-4 shadow-2xl">
            <div className="w-20 h-20 mx-auto rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-[0_0_40px_rgba(16,185,129,0.5)]">
              <CheckCircle2 size={44} />
            </div>
            <h1 className="text-2xl font-black text-white">Profile Verified!</h1>
            <p className="text-sm text-emerald-200/90 leading-relaxed">
              Your live selfie matched your profile photo. Your Verified Blue Badge is now active!
            </p>
            <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 flex items-center justify-center gap-2 text-xs text-slate-300 font-semibold">
              <Laptop size={16} className="text-emerald-400" />
              <span>You can now close this tab and return to your computer.</span>
            </div>
          </div>
        ) : (
          <AutoBlinkSelfieScanner onCaptured={handleCaptured} />
        )}
      </div>
    </div>
  );
}

export default function VerifySelfiePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#050814] flex items-center justify-center text-white text-sm font-bold">
          Loading AI Selfie Verification...
        </div>
      }
    >
      <VerifySelfieContent />
    </Suspense>
  );
}
