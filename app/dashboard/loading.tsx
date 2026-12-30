"use client";

import React from 'react';
import RosePulseLoader from '@/components/common/RosePulseLoader';

export default function DashboardLoading() {
  return (
    <RosePulseLoader
      title="Finding your best matches…"
      subtitle="Curating verified profiles for you"
      minHeightClass="min-h-[60vh]"
    />
  );
}
