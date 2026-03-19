"use client";

import * as React from "react";
import { Clock3, ShieldAlert, Receipt, MapPin } from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

function fmtDateTime(ts: number) {
  try {
    return new Date(ts).toLocaleString();
  } catch {
    return String(ts);
  }
}

function typeToBadge(type: "rain" | "heatwave") {
  if (type === "rain") return { label: "Heavy Rain", variant: "warning" as const };
  return { label: "Heatwave", variant: "destructive" as const };
}

export default function HistoryPage() {
  const { isVerified, isHydrated, historyDisruptions, compensationClaims, activityLogs } =
    useAuth();

  const disruptions = React.useMemo(() => {
    return [...historyDisruptions].sort((a, b) => b.startedAt - a.startedAt);
  }, [historyDisruptions]);

  const claims = React.useMemo(() => {
    return [...compensationClaims].sort((a, b) => b.createdAt - a.createdAt);
  }, [compensationClaims]);

  const logs = React.useMemo(() => {
    return [...activityLogs].sort((a, b) => b.createdAt - a.createdAt).slice(0, 20);
  }, [activityLogs]);

  if (!isHydrated) {
    return null;
  }

  return (
    <div className="space-y-4">
      {!isVerified ? (
        <Alert variant="warning">
          <AlertTitle>Login required</AlertTitle>
          <AlertDescription>Your history is locked until OTP verification is complete.</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock3 className="h-4 w-4" />
              Past Disruptions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {disruptions.length ? (
              disruptions.slice(0, 6).map((d) => {
                const b = typeToBadge(d.type);
                return (
                  <div key={d.id} className="rounded-2xl border border-white/10 bg-white/5 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <Badge variant={b.variant} className="rounded-full">
                        {b.label}
                      </Badge>
                      <Badge variant="default" className="rounded-full">
                        {d.durationHours}h
                      </Badge>
                    </div>
                    <div className="mt-2 text-sm text-white/80">{d.area}</div>
                    <div className="mt-2 text-xs text-white/60">{fmtDateTime(d.startedAt)}</div>
                    <div className="mt-1 text-xs text-white/60">
                      Status: {d.resolved ? "Resolved" : "Ongoing"}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-sm text-white/60">No disruptions recorded yet.</div>
            )}
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Receipt className="h-4 w-4" />
              Compensation Received + Activity Logs
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-3">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                <div className="text-sm font-semibold">Compensation Received</div>
              </div>
              {claims.length ? (
                <div className="space-y-3">
                  {claims.slice(0, 5).map((c) => (
                    <div key={c.id} className="flex flex-col gap-1 rounded-2xl border border-white/10 bg-white/5 p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="success" className="rounded-full">
                          Claim processed
                        </Badge>
                        <Badge variant="default" className="rounded-full">
                          ₹{c.compensationAmount}
                        </Badge>
                      </div>
                      <div className="text-xs text-white/60">Loss estimate: ₹{c.estimatedIncomeLoss}</div>
                      <div className="text-xs text-white/60">{fmtDateTime(c.createdAt)}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-white/60">
                  No compensation claims yet. Go to <span className="text-white font-semibold">Compensation</span> and click <span className="text-white font-semibold">Auto Claim Processed</span> while eligible.
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4" />
                <div className="text-sm font-semibold">Activity Logs</div>
              </div>
              {logs.length ? (
                <div className="space-y-2">
                  {logs.map((l) => (
                    <div
                      key={l.id}
                      className="rounded-xl border border-white/10 bg-white/5 p-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="text-sm text-white/80">{l.message}</div>
                        <Badge variant={l.kind === "fraud" ? "warning" : l.kind === "compensation" ? "success" : "default"} className="rounded-full">
                          {l.kind}
                        </Badge>
                      </div>
                      <div className="mt-1 text-xs text-white/60">{fmtDateTime(l.createdAt)}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-white/60">No logs yet.</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

