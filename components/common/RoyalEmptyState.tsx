"use client";

import React from "react";
import { LucideIcon } from "lucide-react";

interface RoyalEmptyStateProps {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  actionLabel?: string;
  onAction?: () => void;
}

/**
 * Design 1 — Royal Pearl Halo Empty State (100% matched to Flutter `RoyalEmptyState`).
 */
export default function RoyalEmptyState({
  icon: Icon,
  title,
  subtitle,
  actionLabel,
  onAction,
}: RoyalEmptyStateProps) {
  return (
    <div className="w-full py-14 px-6 flex flex-col items-center justify-center text-center">
      <div className="relative flex items-center justify-center mb-5">
        <div className="absolute w-24 h-24 rounded-full bg-[#FFF1F2]/70 blur-md pointer-events-none" />
        <div className="relative w-[76px] h-[76px] rounded-full bg-gradient-to-br from-[#FFF1F2] to-white border border-[#FECDD3] shadow-[0_10px_28px_rgba(225,29,72,0.09)] flex items-center justify-center text-[#E11D48]">
          <Icon size={30} strokeWidth={2} />
        </div>
      </div>

      <h3 className="text-[17px] font-extrabold text-[#0F172A] tracking-tight">
        {title}
      </h3>
      <p className="text-[12.5px] font-medium text-slate-500 max-w-xs mt-1.5 leading-relaxed">
        {subtitle}
      </p>

      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#E11D48] to-[#BE123C] text-white text-xs font-extrabold tracking-wide shadow-[0_8px_20px_rgba(225,29,72,0.25)] hover:brightness-105 active:scale-95 transition-all cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
