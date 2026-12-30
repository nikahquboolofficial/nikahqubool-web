"use client";

import React, { useEffect, useState } from "react";
import { User } from "lucide-react";
import { getOptimizedImageUrl } from "@/lib/imageUtils";

interface RosePulseLoaderProps {
  title?: string;
  subtitle?: string;
  minHeightClass?: string;
}

/**
 * Loader 1 — Rose Pulse Zoom (Nikah Forever Classic Style, 100% Parity with Flutter)
 * Shows the logged-in user's circular DP (or default rose silhouette if none)
 * smoothly zooming in & out with 3 expanding rose radar ripples.
 */
export default function RosePulseLoader({
  title = "Finding your best matches…",
  subtitle = "Curating verified profiles for you",
  minHeightClass = "min-h-[360px]",
}: RosePulseLoaderProps) {
  const [photoUrl, setPhotoUrl] = useState<string>("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      let raw = (localStorage.getItem("profile_photo") || "").trim();
      if (!raw || raw.toLowerCase() === "null") {
        const detailsRaw = localStorage.getItem("user_details");
        if (detailsRaw) {
          const parsed = JSON.parse(detailsRaw);
          raw = String(
            parsed?.mainPhotoUrl ||
              parsed?.MainPhotoUrl ||
              parsed?.photoUrl ||
              parsed?.PhotoUrl ||
              parsed?.profilePhoto ||
              parsed?.ProfilePhoto ||
              ""
          ).trim();
        }
      }
      if (raw && raw.toLowerCase() !== "null") {
        setPhotoUrl(getOptimizedImageUrl(raw));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  return (
    <div className={`w-full ${minHeightClass} flex flex-col items-center justify-center py-12 px-4 select-none`}>
      <style jsx>{`
        @keyframes nqRoseRipple {
          0% {
            transform: scale(1);
            opacity: 0.75;
          }
          100% {
            transform: scale(2.1);
            opacity: 0;
          }
        }
        @keyframes nqRoseZoom {
          0%, 100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.1);
          }
        }
        .nq-ripple-1 {
          animation: nqRoseRipple 2.1s cubic-bezier(0.22, 0.61, 0.36, 1) infinite;
        }
        .nq-ripple-2 {
          animation: nqRoseRipple 2.1s cubic-bezier(0.22, 0.61, 0.36, 1) 0.7s infinite;
        }
        .nq-ripple-3 {
          animation: nqRoseRipple 2.1s cubic-bezier(0.22, 0.61, 0.36, 1) 1.4s infinite;
        }
        .nq-zoom-av {
          animation: nqRoseZoom 2.1s ease-in-out infinite;
        }
      `}</style>

      <div className="relative w-40 h-40 flex items-center justify-center">
        <span className="nq-ripple-1 absolute w-22 h-22 rounded-full border-2 border-[#D91B5C]/45 bg-[#D91B5C]/8" />
        <span className="nq-ripple-2 absolute w-22 h-22 rounded-full border-2 border-[#D91B5C]/45 bg-[#D91B5C]/8" />
        <span className="nq-ripple-3 absolute w-22 h-22 rounded-full border-2 border-[#D91B5C]/45 bg-[#D91B5C]/8" />

        <div className="nq-zoom-av relative z-10 w-20 h-20 rounded-full overflow-hidden border-[3.5px] border-white bg-gradient-to-br from-[#D91B5C] to-[#FB7185] shadow-[0_10px_28px_rgba(217,27,92,0.28)] flex items-center justify-center">
          {photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoUrl}
              alt="Loading"
              onError={() => setPhotoUrl("")}
              className="w-full h-full object-cover"
            />
          ) : (
            <User className="w-10 h-10 text-white" strokeWidth={2.2} />
          )}
        </div>
      </div>

      <p className="mt-4 text-[15px] font-extrabold text-slate-900 tracking-tight text-center">
        {title}
      </p>
      {subtitle && (
        <p className="mt-1 text-xs font-medium text-slate-500 text-center">
          {subtitle}
        </p>
      )}
    </div>
  );
}
