"use client";

import React, { useEffect } from "react";
import {
  isChunkLoadError,
  triggerSilentChunkReload,
} from "@/components/ChunkRecoveryGuard";

export default function GlobalRootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (isChunkLoadError(error)) {
      triggerSilentChunkReload();
    }
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-screen bg-[#FAF9FB] flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-7 text-center space-y-4 shadow-lg">
          <h2 className="text-lg font-extrabold text-slate-900">
            Updating Nikah Qubool…
          </h2>
          <p className="text-xs text-slate-500">
            Please tap below to reload the latest version.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-6 py-3 rounded-2xl bg-[#E11D48] text-white font-bold text-xs cursor-pointer"
          >
            Reload Now
          </button>
        </div>
      </body>
    </html>
  );
}
