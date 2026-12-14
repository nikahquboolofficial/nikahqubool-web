"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { BadgeCheck, ArrowLeft } from "lucide-react";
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
        toast.success("Verified! Computer screen updated.", { id: "nq-toast" });
        setCompletedViaQr(true);
      } else {
        toast.error(res.message || "Face mismatch. Please retry.", { id: "nq-toast" });
      }
      return res;
    }

    const token = getAuthToken();
    if (!token) {
      router.push("/login");
      return { success: false, message: "Please login first." };
    }

    const res = await verifySelfieFaceMatchApi(selfieBase64, token);
    if (res.success) {
      toast.success("Verified! Blue Badge activated.", { id: "nq-toast" });
      setTimeout(() => router.push("/dashboard/my-profile"), 1100);
    } else {
      toast.error(res.message || "Face mismatch. Please retry.", { id: "nq-toast" });
    }
    return res;
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col items-center justify-center p-5">
      <Toaster position="top-center" richColors visibleToasts={1} duration={2200} />

      <div className="w-full max-w-sm space-y-4">
        <div className="flex items-center justify-between">
          {!qrSessionToken ? (
            <button
              type="button"
              onClick={() => router.back()}
              className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-800 cursor-pointer"
            >
              <ArrowLeft size={18} />
            </button>
          ) : (
            <div className="w-9" />
          )}
          <span className="font-black text-base text-slate-900 tracking-tight">Live Selfie Verify</span>
          <div className="w-9" />
        </div>

        {completedViaQr ? (
          <div className="py-12 text-center space-y-4">
            <div className="w-20 h-20 mx-auto rounded-full bg-emerald-50 border-2 border-emerald-200 text-emerald-500 flex items-center justify-center">
              <BadgeCheck size={46} />
            </div>
            <h1 className="text-xl font-black text-slate-900">Verified!</h1>
            <p className="text-xs text-slate-500">
              You can now return to your computer screen.
            </p>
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
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <VerifySelfieContent />
    </Suspense>
  );
}
