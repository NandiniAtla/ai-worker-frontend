"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import * as React from "react";
import {
  Activity,
  LogIn,
  ShieldCheck,
  ShieldAlert,
  Wifi,
  WifiOff,
  BadgeCheck,
  Percent,
  History,
  Receipt
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";

type NavItem = {
  href: string;
  label: string;
  icon: React.ReactNode;
};

const navItems: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: <Activity className="h-4 w-4" /> },
  { href: "/compensation", label: "Compensation", icon: <Receipt className="h-4 w-4" /> },
  { href: "/premium", label: "Premium", icon: <Percent className="h-4 w-4" /> },
  { href: "/history", label: "History", icon: <History className="h-4 w-4" /> }
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    isHydrated,
    isVerified,
    multiSessionSuspected,
    deviceId,
    online,
    logout
  } = useAuth();

  if (!isHydrated) {
    return (
      <div className="min-h-screen bg-slate-950 p-6">
        <div className="mx-auto w-full max-w-5xl rounded-2xl border border-white/10 bg-white/5 p-6 shadow-soft">
          Loading secure session…
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <header className="sticky top-0 z-10 border-b border-white/10 bg-slate-950/70 backdrop-blur">
        <div className="mx-auto w-full max-w-6xl px-4 py-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/5 shadow-soft">
                  <ShieldCheck className="h-5 w-5 text-white" />
                </div>
                <div className="leading-tight">
                  <div className="text-sm font-semibold">Parametric Protection</div>
                  <div className="text-xs text-white/60">AI + fraud-resistant claims</div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isVerified ? (
                <Badge variant="success" className="rounded-full gap-1">
                  <BadgeCheck className="h-3.5 w-3.5" />
                  Verified User
                </Badge>
              ) : (
                <Link href="/login">
                  <Button variant="default" size="sm" className="h-9">
                    <LogIn className="h-4 w-4" />
                    Login
                  </Button>
                </Link>
              )}

              {deviceId ? (
                <Badge variant="default" className="bg-white/10">
                  Device Linked
                </Badge>
              ) : null}

              {isVerified ? (
                <Badge
                  variant="default"
                  className={cn(
                    "gap-1 rounded-full bg-white/10",
                    online ? "border-emerald-500/30" : "border-amber-500/30"
                  )}
                >
                  {online ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
                  {online ? "Online" : "Offline"}
                </Badge>
              ) : null}

              {isVerified ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9"
                  onClick={() => {
                    logout();
                    router.replace("/login");
                  }}
                >
                  Logout
                </Button>
              ) : null}
            </div>
          </div>

          {isVerified && multiSessionSuspected ? (
            <div className="mt-3">
              <Alert variant="warning" className="border-amber-500/35 bg-amber-500/10">
                <AlertTitle className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4" />
                  Multiple logins detected
                </AlertTitle>
                <AlertDescription>
                  Eligibility is reduced until only one active session remains.
                </AlertDescription>
              </Alert>
            </div>
          ) : null}
        </div>
      </header>

      <div className="mx-auto w-full max-w-6xl px-4 py-6">
        {isVerified ? (
          <nav className="mb-6 flex flex-wrap gap-2">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link key={item.href} href={item.href}>
                  <Button
                    variant={active ? "default" : "outline"}
                    size="sm"
                    className={cn(
                      "h-9",
                      active ? "bg-white text-slate-950 hover:bg-white/90" : "bg-transparent"
                    )}
                  >
                    {item.icon}
                    {item.label}
                  </Button>
                </Link>
              );
            })}
          </nav>
        ) : null}

        {children}
      </div>
    </div>
  );
}

