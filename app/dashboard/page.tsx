"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  CheckCircle2,
  MapPin,
  ShieldAlert,
  Timer,
  Zap,
  CloudRain,
  ThermometerSun
} from "lucide-react";
import Link from "next/link";

import { useAuth } from "@/providers/AuthProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const DISRUPTION = {
  rain: { label: "Heavy Rain", emoji: "🌧️", area: "Pune - Hadapsar", durationHours: 3 },
  heatwave: {
    label: "Heatwave",
    emoji: "🌡️",
    area: "Hyderabad - Kukatpally",
    durationHours: 2
  }
};

export default function DashboardPage() {
  const {
    isVerified,
    online,
    toggleOnline,
    todayEarnings,
    ordersCompleted,
    activeHoursTodayLabel,
    activeHoursTodayMs,
    ordersAccepted,
    lastMovementAt,
    simulateMovement,
    acceptOrder,
    movementActive,
    activeWorkProof,
    eligibleForCompensation,
    multiSessionSuspected,
    trustScore,
    trustReasons
  } = useAuth();

  const [toastedOnce, setToastedOnce] = React.useState(false);

  React.useEffect(() => {
    if (!isVerified) return;
    if (toastedOnce) return;
    toast.message("AI detected disruption in your working area", { duration: 4200 });
    setToastedOnce(true);
  }, [isVerified, toastedOnce]);

  const inactivityWarning =
    online && isVerified && !multiSessionSuspected && !activeWorkProof;

  const lowActivity = isVerified && online && (ordersAccepted === 0 || !movementActive);

  React.useEffect(() => {
    if (!lowActivity) return;
    toast.warning("Low activity detected. Stay active to remain eligible.", { duration: 3600 });
  }, [lowActivity]);

  return (
    <div className="space-y-4">
      {!isVerified ? (
        <Alert variant="warning">
          <AlertTitle>Login required</AlertTitle>
          <AlertDescription>
            Your dashboard is available after OTP verification.{" "}
            <Link className="underline" href="/login">
              Go to login
            </Link>
          </AlertDescription>
        </Alert>
      ) : null}

      {/* Worker Dashboard */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-4 w-4" />
                Worker Dashboard
              </CardTitle>
              <div className="mt-1 text-sm text-white/60">
                Keep your activity proof active to prevent fraud claims.
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Badge
                variant={online ? "success" : "warning"}
                className="gap-1 rounded-full"
              >
                {online ? "Online" : "Offline"}
              </Badge>
              <Button
                variant={online ? "secondary" : "default"}
                onClick={() => toggleOnline(!online)}
              >
                {online ? "Go Offline" : "Go Online"}
              </Button>
            </div>
          </CardHeader>

          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="text-sm text-white/60">Today’s Earnings</div>
                <div className="mt-2 text-3xl font-semibold">₹{todayEarnings}</div>
                <div className="mt-2 text-xs text-white/60">Auto-computed from demo orders + active hours</div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="text-sm text-white/60">Orders Completed</div>
                <div className="mt-2 text-3xl font-semibold">{ordersCompleted}</div>
                <div className="mt-2 text-xs text-white/60">Keep orders + movement active for eligibility</div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 sm:col-span-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm text-white/60">Active Hours Tracker</div>
                    <div className="mt-2 flex items-center gap-2">
                      <Timer className="h-4 w-4 text-white/70" />
                      <div className="text-3xl font-semibold">{activeHoursTodayLabel}</div>
                    </div>
                    <div className="mt-1 text-xs text-white/60">Live timer updates when you go online</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-white/60">Work Proof</div>
                    <div className="mt-2 flex items-center gap-2 justify-end">
                      {activeWorkProof ? (
                        <Badge variant="success" className="gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Active
                        </Badge>
                      ) : (
                        <Badge variant="warning" className="gap-1">
                          <ShieldAlert className="h-3.5 w-3.5" />
                          Inactive
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <Button variant="outline" onClick={acceptOrder}>
                    Simulate Order Accepted
                  </Button>
                  <Button variant="outline" onClick={simulateMovement}>
                    Simulate GPS Movement
                  </Button>
                  <Button
                    variant={eligibleForCompensation ? "default" : "secondary"}
                    onClick={() => toast.message("Tip: Active proof requires orders + GPS movement.")}
                  >
                    Eligibility Rule
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4" />
              Fraud Prevention
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {multiSessionSuspected ? (
              <Alert variant="warning">
                <AlertTitle>Multiple accounts suspected</AlertTitle>
                <AlertDescription>One active session only. Eligibility is reduced.</AlertDescription>
              </Alert>
            ) : null}

            {lowActivity ? (
              <Alert variant="warning">
                <AlertTitle>Low activity detected</AlertTitle>
                <AlertDescription>
                  Add active work proof (orders accepted + recent GPS movement) to raise eligibility.
                </AlertDescription>
              </Alert>
            ) : null}

            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="text-sm text-white/60">Trust Score</div>
              <div className="mt-2 flex items-baseline gap-2">
                <div className="text-4xl font-semibold">{trustScore}</div>
                <div className="text-sm text-white/60">/ 100</div>
              </div>
              <div className="mt-2 text-xs text-white/60">Reasons impacting your score</div>
              <div className="mt-3 space-y-2">
                {trustReasons.length ? (
                  <ul className="space-y-1 text-sm text-white/80">
                    {trustReasons.map((r) => (
                      <li key={r} className="flex gap-2">
                        <span className="mt-0.5 h-1.5 w-1.5 rounded-full bg-white/60" />
                        {r}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-sm text-white/60">No negative factors detected.</div>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="text-sm text-white/60">Active Work Proof</div>
              <div className="mt-2 flex items-center gap-2">
                <Badge
                  variant={ordersAccepted > 0 ? "success" : "warning"}
                  className="gap-1"
                >
                  {ordersAccepted > 0 ? `Orders: ${ordersAccepted}` : "Orders missing"}
                </Badge>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <Badge
                  variant={movementActive ? "success" : "warning"}
                  className="gap-1"
                >
                  <MapPin className={movementActive ? "h-3.5 w-3.5" : "h-3.5 w-3.5 opacity-80"} />
                  {movementActive ? "GPS movement detected" : "GPS movement missing"}
                </Badge>
              </div>
              {!eligibleForCompensation && inactivityWarning ? (
                <Alert variant="warning" className="mt-3">
                  <AlertTitle>You must be active to be eligible for protection</AlertTitle>
                </Alert>
              ) : null}
              {!eligibleForCompensation && !online ? (
                <Alert variant="warning" className="mt-3">
                  <AlertTitle>You are OFFLINE. Compensation not eligible.</AlertTitle>
                </Alert>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Activity + Disruption */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Timer className="h-4 w-4" />
              Activity Tracking (Fraud Prevention)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm text-white/60">Live working hours timer</div>
                  <div className="mt-2 text-2xl font-semibold">{activeHoursTodayLabel}</div>
                </div>
                <Badge variant={activeWorkProof ? "success" : "warning"} className="gap-1">
                  {activeWorkProof ? "Active Work Proof" : "Proof Incomplete"}
                </Badge>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="text-sm text-white/60">Orders accepted</div>
                  <div className="mt-2 text-2xl font-semibold">{ordersAccepted}</div>
                  <div className="mt-1 text-xs text-white/60">Proof improves eligibility score</div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="text-sm text-white/60">Location movement (mock GPS)</div>
                  <div className="mt-2 flex items-center gap-2">
                    <MapPin className={movementActive ? "h-6 w-6 text-emerald-300" : "h-6 w-6 text-amber-200"} />
                    <div className="text-2xl font-semibold">{movementActive ? "Detected" : "Missing"}</div>
                  </div>
                  <div className="mt-1 text-xs text-white/60">
                    {lastMovementAt ? `Last movement: ${new Date(lastMovementAt).toLocaleTimeString()}` : "No GPS movement yet"}
                  </div>
                </div>
              </div>

              {online && isVerified && !activeWorkProof ? (
                <Alert variant="warning" className="mt-4">
                  <AlertTitle>You must be active to be eligible for protection</AlertTitle>
                  <AlertDescription>
                    Accept an order and simulate GPS movement to generate active work proof.
                  </AlertDescription>
                </Alert>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">Disruption Detection</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Alert variant="warning">
              <AlertTitle>AI detected disruption in your working area</AlertTitle>
              <AlertDescription>Protection eligibility may depend on how active you remain during disruptions.</AlertDescription>
            </Alert>

            <div className="space-y-3">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="flex items-center gap-2">
                  <CloudRain className="h-4 w-4 text-sky-200" />
                  <div className="text-sm font-semibold">{DISRUPTION.rain.emoji} {DISRUPTION.rain.label}</div>
                </div>
                <div className="mt-2 text-xs text-white/60">Area affected</div>
                <div className="mt-1 text-sm">{DISRUPTION.rain.area}</div>
                <div className="mt-2 text-xs text-white/60">Duration</div>
                <div className="mt-1 text-sm">{DISRUPTION.rain.durationHours} hrs</div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="flex items-center gap-2">
                  <ThermometerSun className="h-4 w-4 text-amber-200" />
                  <div className="text-sm font-semibold">{DISRUPTION.heatwave.emoji} {DISRUPTION.heatwave.label}</div>
                </div>
                <div className="mt-2 text-xs text-white/60">Area affected</div>
                <div className="mt-1 text-sm">{DISRUPTION.heatwave.area}</div>
                <div className="mt-2 text-xs text-white/60">Duration</div>
                <div className="mt-1 text-sm">{DISRUPTION.heatwave.durationHours} hrs</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

