"use client";

import * as React from "react";
import { Lock, CheckCircle2, ShieldAlert } from "lucide-react";

import { useAuth } from "@/providers/AuthProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";

function computeClaimPreview(todayEarnings: number) {
  const estimatedIncomeLoss = Math.round(todayEarnings * 0.35 + 250);
  const compensationAmount = Math.round(estimatedIncomeLoss * 0.62);
  return { estimatedIncomeLoss, compensationAmount };
}

export default function CompensationPage() {
  const {
    isVerified,
    online,
    activeWorkProof,
    eligibleForCompensation,
    multiSessionSuspected,
    trustScore,
    todayEarnings,
    autoClaimProcessed
  } = useAuth();

  const { estimatedIncomeLoss, compensationAmount } = computeClaimPreview(todayEarnings);

  const status =
    eligibleForCompensation ? "Eligible" : "Not Eligible";

  const statusVariant = eligibleForCompensation ? "success" : "warning";

  const lockReason = !isVerified
    ? "Compensation is locked until you complete OTP verification."
    : !online
      ? "You are OFFLINE → Not eligible for compensation."
      : multiSessionSuspected
        ? "Multiple sessions suspected → Not eligible."
        : !activeWorkProof
          ? "You must be active to be eligible for protection."
          : "Eligibility not met.";

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Compensation Panel</CardTitle>
            <div className="mt-1 text-sm text-white/60">
              Auto-claim is processed only when you are ACTIVE + VERIFIED.
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={statusVariant} className="gap-1 rounded-full">
              {eligibleForCompensation ? <CheckCircle2 className="h-3.5 w-3.5" /> : <ShieldAlert className="h-3.5 w-3.5" />}
              {status}
            </Badge>
            <Badge variant="default" className="bg-white/10">Trust: {trustScore}/100</Badge>
          </div>
        </CardHeader>

        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 md:col-span-2">
              {!eligibleForCompensation ? (
                <div className="space-y-3">
                  <Alert variant="warning">
                    <AlertTitle className="flex items-center gap-2">
                      <Lock className="h-4 w-4" />
                      Locked
                    </AlertTitle>
                    <AlertDescription>{lockReason}</AlertDescription>
                  </Alert>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <div className="text-xs text-white/60">Estimated income loss</div>
                      <Skeleton className="mt-2 h-10 w-full rounded-xl" />
                    </div>
                    <div>
                      <div className="text-xs text-white/60">Compensation amount</div>
                      <Skeleton className="mt-2 h-10 w-full rounded-xl" />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <div className="text-xs text-white/60">Estimated income loss</div>
                    <div className="mt-2 text-3xl font-semibold">₹{estimatedIncomeLoss}</div>
                  </div>
                  <div>
                    <div className="text-xs text-white/60">Compensation amount</div>
                    <div className="mt-2 text-3xl font-semibold">₹{compensationAmount}</div>
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="text-sm text-white/60">Auto Claim</div>
              <div className="mt-2 text-sm">
                {eligibleForCompensation ? "Safe to process now." : "Not available until active proof is valid."}
              </div>
              <Button
                className="mt-4 w-full"
                onClick={autoClaimProcessed}
                disabled={!eligibleForCompensation}
              >
                Auto Claim Processed
              </Button>
              <div className="mt-3 text-xs text-white/60 leading-relaxed">
                This button records a demo claim in your History page. It will not process when you are OFFLINE or when activity proof is missing.
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

