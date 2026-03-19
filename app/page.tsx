"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";

export default function HomePage() {
  const router = useRouter();
  const { isVerified, isHydrated } = useAuth();

  useEffect(() => {
    if (!isHydrated) return;
    router.replace(isVerified ? "/dashboard" : "/login");
  }, [isHydrated, isVerified, router]);

  return (
    <main className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/5 p-6 shadow-soft">
        <div className="text-sm text-white/70">Loading your secure access…</div>
        <div className="mt-3 text-2xl font-semibold">Preparing dashboard</div>
      </div>
    </main>
  );
}

