"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function VerifySelfieRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/dashboard/verification");
  }, [router]);
  return <div className="min-h-screen bg-white" />;
}
