"use client";

import * as React from "react";
import { Shield, ShieldCheck, MapPin, Activity } from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function riskToLevel(score: number) {
  if (score < 40) return { label: "Low" as const, variant: "success" as const };
  if (score < 70) return { label: "Medium" as const, variant: "warning" as const };
  return { label: "High" as const, variant: "destructive" as const };
}

export default function PremiumPage() {
  const {
    isVerified,
    online,
    ordersCompleted,
    activeHoursTodayMs,
    movementActive,
    trustScore
  } = useAuth();

  const locationRisk = 78; // demo: heavy rain + heatwave in the working area

  const workConsistency = React.useMemo(() => {
    const hoursTarget = 4 * 60 * 60 * 1000; // 4 hours
    const hoursPart = clamp(activeHoursTodayMs / hoursTarget, 0, 1);
    const ordersPart = clamp(ordersCompleted / 10, 0, 1);
    const gpsPart = movementActive ? 1 : 0;
    // Weighted: consistency from time + orders + recent movement.
    const score = hoursPart * 0.45 + ordersPart * 0.35 + gpsPart * 0.2;
    return clamp(score, 0, 1);
  }, [activeHoursTodayMs, movementActive, ordersCompleted]);

  const riskScore = React.useMemo(() => {
    const riskFromConsistency = (1 - workConsistency) * 55;
    const trustAdjustment = (100 - trustScore) * 0.25; // trust reduces risk
    const base = (locationRisk * 0.55 + riskFromConsistency + trustAdjustment);
    return clamp(Math.round(base / 1.2), 0, 100);
  }, [locationRisk, trustScore, workConsistency]);

  const level = riskToLevel(riskScore);

  const weeklyPremium = React.useMemo(() => {
    // Higher risk => higher premium; trust also impacts.
    const premium = 420 + riskScore * 3.8 + (100 - trustScore) * 0.9;
    return Math.round(clamp(premium, 280, 2200));
  }, [riskScore, trustScore]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex items-start justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Premium Calculation
            </CardTitle>
            <div className="mt-1 text-sm text-white/60">
              Weekly premium based on disruption risk + work consistency.
            </div>
          </div>
          <Badge variant={level.variant} className="rounded-full">
            Risk Level: {level.label}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          {!isVerified ? (
            <Alert variant="warning">
              <AlertTitle>Verify to see your premium</AlertTitle>
              <AlertDescription>OTP login is simulated in the UI. Premium details unlock after verification.</AlertDescription>
            </Alert>
          ) : null}

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 md:col-span-2">
              <div className="text-sm text-white/60">Weekly Premium</div>
              <div className="mt-2 text-4xl font-semibold">₹{weeklyPremium}</div>
              <div className="mt-2 text-xs text-white/60">
                Risk score: {riskScore}/100 (demo)
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="text-sm text-white/60">Your Trust</div>
              <div className="mt-2 flex items-baseline gap-2">
                <div className="text-3xl font-semibold">{trustScore}</div>
                <div className="text-sm text-white/60">/ 100</div>
              </div>
              <div className="mt-2 flex items-center gap-2 text-xs text-white/60">
                <ShieldCheck className="h-4 w-4" />
                Fraud signals adjust the premium.
              </div>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-sky-200" />
                <div className="text-sm text-white/60">Location Risk</div>
              </div>
              <div className="mt-2 text-sm font-semibold">{locationRisk}/100</div>
              <div className="mt-2 h-2 w-full rounded-full bg-white/10">
                <div className="h-2 rounded-full bg-sky-400" style={{ width: `${locationRisk}%` }} />
              </div>
              <div className="mt-2 text-xs text-white/60">
                Heavy rain + heatwave detected in your working area.
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-emerald-200" />
                <div className="text-sm text-white/60">Work Consistency</div>
              </div>
              <div className="mt-2 text-sm font-semibold">{Math.round(workConsistency * 100)}/100</div>
              <div className="mt-2 h-2 w-full rounded-full bg-white/10">
                <div
                  className="h-2 rounded-full bg-emerald-400"
                  style={{ width: `${Math.round(workConsistency * 100)}%` }}
                />
              </div>
              <div className="mt-2 text-xs text-white/60">
                Based on time online, orders completed, and recent movement proof.
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="text-sm text-white/60">Eligibility Status</div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge
                variant={online ? "success" : "warning"}
                className="rounded-full gap-1"
              >
                {online ? "Online" : "Offline"}
              </Badge>
              <Badge variant="default" className="rounded-full">
                Movement proof: {movementActive ? "Detected" : "Missing"}
              </Badge>
              <Button variant="secondary" size="sm" className="rounded-full" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
                Review factors
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

