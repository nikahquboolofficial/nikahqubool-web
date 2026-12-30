"use client";

import React from 'react';
import RosePulseLoader from '@/components/common/RosePulseLoader';

export default function DashboardLoading() {
  return (
    <div className="fixed inset-0 z-[9999] bg-white flex items-center justify-center">
      <RosePulseLoader
        title="Finding your best matches…"
        subtitle="Curating verified profiles for you"
        minHeightClass="min-h-screen"
      />
    </div>
  );
}
