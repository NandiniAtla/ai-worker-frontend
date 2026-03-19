"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/providers/AuthProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";

function MaskDevice({ deviceId }: { deviceId: string }) {
  if (!deviceId) return null;
  const head = deviceId.slice(0, 6);
  const tail = deviceId.slice(-4);
  return (
    <span className="text-white/80">
      {head}...{tail}
    </span>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { isHydrated, isVerified, sendOtp, verifyOtp, deviceId, multiSessionSuspected, sessionId } =
    useAuth();

  const [phone, setPhone] = React.useState("9999999999");
  const [otp, setOtp] = React.useState("");
  const [otpSent, setOtpSent] = React.useState(false);
  const [busy, setBusy] = React.useState<"send" | "verify" | null>(null);

  React.useEffect(() => {
    if (!isHydrated) return;
    if (isVerified) router.replace("/dashboard");
  }, [isHydrated, isVerified, router]);

  return (
    <main className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between gap-3">
              <span>OTP Login (Demo)</span>
              <Badge variant="default">India - Gig Workers</Badge>
            </CardTitle>
          </CardHeader>

          <CardContent>
            <div className="space-y-4">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="text-sm text-white/70">Device Link</div>
                <div className="mt-1 flex items-center justify-between gap-3">
                  <div className="text-sm font-semibold">
                    Device Linked
                  </div>
                  <div className="text-xs">
                    <MaskDevice deviceId={deviceId} />
                  </div>
                </div>
                <div className="mt-2 text-xs text-white/60">
                  Session: {sessionId ? sessionId.slice(0, 10) + "…" : "—"}
                </div>
              </div>

              {multiSessionSuspected ? (
                <Alert variant="warning">
                  <AlertTitle>Multiple logins detected</AlertTitle>
                  <AlertDescription>
                    Fraud protection will reduce eligibility until only one active session remains.
                  </AlertDescription>
                </Alert>
              ) : null}

              <div className="space-y-2">
                <label className="text-sm text-white/70" htmlFor="phone">
                  Phone Number
                </label>
                <Input
                  id="phone"
                  inputMode="numeric"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g., 9876543210"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm text-white/70" htmlFor="otp">
                  OTP Code
                </label>
                <Input
                  id="otp"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="Enter 123456 for demo"
                  disabled={busy !== null}
                />
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <Button
                    type="button"
                    variant="secondary"
                    className="sm:flex-1"
                    onClick={async () => {
                      setBusy("send");
                      try {
                        await sendOtp(phone);
                        setOtpSent(true);
                      } finally {
                        setBusy(null);
                      }
                    }}
                    disabled={busy !== null || otpSent}
                  >
                    {busy === "send" ? "Sending…" : otpSent ? "OTP Sent" : "Send OTP"}
                  </Button>
                  <Button
                    type="button"
                    className="sm:flex-1"
                    onClick={async () => {
                      setBusy("verify");
                      try {
                        await verifyOtp(otp);
                      } finally {
                        setBusy(null);
                      }
                    }}
                    disabled={busy !== null || !otpSent || otp.trim().length < 4}
                  >
                    {busy === "verify" ? "Verifying…" : "Verify & Continue"}
                  </Button>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  disabled={busy !== null}
                  onClick={async () => {
                    setBusy("verify");
                    try {
                      const demoOtp = "123456";
                      setOtp(demoOtp);
                      await sendOtp(phone);
                      setOtpSent(true);
                      await verifyOtp(demoOtp);
                    } finally {
                      setBusy(null);
                    }
                  }}
                >
                  Demo Login (Instant Verify)
                </Button>
              </div>

              <div className="text-xs text-white/60 leading-relaxed">
                This is a UI-only simulation (no backend). Fraud prevention logic is handled in the demo state stored on your device.
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}

