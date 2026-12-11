"use client";

import React from 'react';

export default function DashboardLoading() {
  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-6 space-y-5 animate-pulse">
      <div className="h-8 w-52 bg-slate-200/80 rounded-xl" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm space-y-3"
          >
            <div className="h-44 w-full bg-slate-200/70 rounded-xl" />
            <div className="h-4 w-3/4 bg-slate-200/80 rounded-md" />
            <div className="h-3 w-1/2 bg-slate-200/60 rounded-md" />
            <div className="flex gap-2 pt-2">
              <div className="h-9 flex-1 bg-slate-200/70 rounded-xl" />
              <div className="h-9 flex-1 bg-rose-100/70 rounded-xl" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
