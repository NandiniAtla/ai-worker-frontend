"use client";

import * as React from "react";
import { toast } from "sonner";

type VerifiedState = {
  verified: boolean;
  displayName: string;
  verifiedAt: number | null;
  otpPhoneMasked?: string;
};

type ActiveSession = {
  sessionId: string;
  deviceId: string;
  linkedAt: number;
};

type WorkerState = {
  // Transport / work status
  online: boolean;

  // Proof signals (demo)
  ordersAccepted: number;
  ordersCompleted: number;
  lastMovementAt: number | null; // mock GPS movement proof timestamp

  // Active hours tracking (demo)
  activeAccumulatedMs: number; // accumulated offline+online intervals
  activeStartedAtMs: number | null; // timestamp when current online interval started

  // Fraud prevention / history (persistent)
  history: {
    disruptions: Array<{
      id: string;
      type: "rain" | "heatwave";
      area: string;
      durationHours: number;
      startedAt: number;
      resolved: boolean;
    }>;
    compensationClaims: Array<{
      id: string;
      createdAt: number;
      estimatedIncomeLoss: number;
      compensationAmount: number;
      eligibleAtClaim: boolean;
    }>;
    activityLogs: Array<{
      id: string;
      createdAt: number;
      message: string;
      kind:
        | "auth"
        | "session"
        | "work"
        | "fraud"
        | "disruption"
        | "compensation";
    }>;
  };
};

export type AuthContextValue = {
  isHydrated: boolean;
  isVerified: boolean;
  displayName: string;

  deviceId: string;
  activeSession: ActiveSession | null;
  sessionId: string;
  multiSessionSuspected: boolean;

  online: boolean;
  toggleOnline: (nextOnline: boolean) => void;

  // Activity proof
  ordersAccepted: number;
  ordersCompleted: number;
  lastMovementAt: number | null;
  acceptOrder: () => void;
  completeOrder: () => void;
  simulateMovement: () => void;
  resetTodayDemo: () => void;

  // Derived metrics
  movementActive: boolean;
  activeHoursTodayMs: number;
  activeHoursTodayLabel: string;
  todayEarnings: number;
  activeWorkProof: boolean;
  eligibleForProtection: boolean;
  eligibleForCompensation: boolean;

  trustScore: number;
  trustReasons: string[];

  historyDisruptions: WorkerState["history"]["disruptions"];
  compensationClaims: WorkerState["history"]["compensationClaims"];
  activityLogs: WorkerState["history"]["activityLogs"];

  // UI actions
  sendOtp: (phone: string) => Promise<void>;
  verifyOtp: (otp: string) => Promise<void>;
  autoClaimProcessed: () => void;
  logout: () => void;
};

const LS_VERIFIED_KEY = "gw_demo_verified_v1";
const LS_DEVICE_KEY = "gw_demo_device_id_v1";
const LS_ACTIVE_SESSION_KEY = "gw_demo_active_session_v1";
const LS_WORKER_KEY = "gw_demo_worker_v1";

const SESSION_ID_KEY = "gw_demo_session_id_v1";
const OTP_DEMO_CODE = "123456";

function safeJsonParse<T>(value: string | null): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

function now() {
  return Date.now();
}

function newId(prefix: string) {
  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Math.random().toString(16).slice(2)}${Math.random().toString(16).slice(2)}`;
  return `${prefix}_${id}`;
}

function formatHours(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  return `${hours}h ${minutes}m`;
}

function fmtTime(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const mm = `${minutes}`.padStart(2, "0");
  // Keep it compact for low-tech users
  return `${hours}:${mm}`;
}

function movementWindowMs() {
  // Demo: movement proof expires quickly so users can see eligibility change.
  return 10 * 60 * 1000;
}

function getDefaultWorkerState(): WorkerState["history"] {
  const ts = now();
  // Seed “past disruptions” so the History page is meaningful on first run.
  return {
    disruptions: [
      {
        id: newId("disr"),
        type: "rain",
        area: "Pune - Hadapsar",
        durationHours: 2,
        startedAt: ts - 3 * 24 * 60 * 60 * 1000,
        resolved: true
      },
      {
        id: newId("disr"),
        type: "heatwave",
        area: "Hyderabad - Kukatpally",
        durationHours: 3,
        startedAt: ts - 1 * 24 * 60 * 60 * 1000,
        resolved: true
      }
    ],
    compensationClaims: [],
    activityLogs: [
      {
        id: newId("log"),
        createdAt: ts - 24 * 60 * 60 * 1000,
        message: "Demo initialized. Track activity to remain eligible.",
        kind: "fraud"
      }
    ]
  };
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isHydrated, setIsHydrated] = React.useState(false);

  // Forces recalculation every second for “live timer” UI.
  const [tick, setTick] = React.useState(0);

  const [deviceId, setDeviceId] = React.useState<string>("");
  const [sessionId, setSessionId] = React.useState<string>("");
  const [activeSession, setActiveSession] = React.useState<ActiveSession | null>(
    null
  );

  const [verifiedState, setVerifiedState] = React.useState<VerifiedState>({
    verified: false,
    displayName: "Gig Worker",
    verifiedAt: null
  });

  const [worker, setWorker] = React.useState<WorkerState>({
    online: false,
    ordersAccepted: 0,
    ordersCompleted: 0,
    lastMovementAt: null,
    activeAccumulatedMs: 0,
    activeStartedAtMs: null,
    history: getDefaultWorkerState()
  });

  const otpSendRef = React.useRef<{ phone: string; sentAt: number } | null>(null);
  const bcRef = React.useRef<BroadcastChannel | null>(null);

  // ---------- Hydration & initialization ----------
  React.useEffect(() => {
    const d = safeJsonParse<string>(localStorage.getItem(LS_DEVICE_KEY));
    const device =
      d ||
      newId("device");
    if (!d) localStorage.setItem(LS_DEVICE_KEY, JSON.stringify(device));
    setDeviceId(device);

    let sid = sessionStorage.getItem(SESSION_ID_KEY);
    if (!sid) {
      sid = newId("sess");
      sessionStorage.setItem(SESSION_ID_KEY, sid);
    }
    setSessionId(sid);

    const v = safeJsonParse<VerifiedState>(localStorage.getItem(LS_VERIFIED_KEY));
    if (v) setVerifiedState(v);

    const as = safeJsonParse<ActiveSession>(
      localStorage.getItem(LS_ACTIVE_SESSION_KEY)
    );
    if (as) setActiveSession(as);

    const w = safeJsonParse<WorkerState>(localStorage.getItem(LS_WORKER_KEY));
    if (w) setWorker(w);

    setIsHydrated(true);
  }, []);

  React.useEffect(() => {
    // Keep a lightweight interval to update derived “live” values.
    const id = window.setInterval(() => setTick((x) => x + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Persist worker updates (throttle by relying on action-based updates)
  React.useEffect(() => {
    if (!isHydrated) return;
    localStorage.setItem(LS_WORKER_KEY, JSON.stringify(worker));
  }, [worker, isHydrated]);

  // ---------- Multi-session detection ----------
  React.useEffect(() => {
    if (!isHydrated) return;

    // Cross-tab signal for “one active session”.
    bcRef.current = new BroadcastChannel("gw_demo_auth_channel");
    const bc = bcRef.current;

    bc.onmessage = (ev) => {
      const msg = ev.data as { type?: string; activeSession?: ActiveSession };
      if (msg?.type === "ACTIVE_SESSION_UPDATED" && msg.activeSession) {
        setActiveSession(msg.activeSession);
      }
    };

    const onStorage = (e: StorageEvent) => {
      if (e.key !== LS_ACTIVE_SESSION_KEY) return;
      const as = safeJsonParse<ActiveSession>(localStorage.getItem(LS_ACTIVE_SESSION_KEY));
      if (as) setActiveSession(as);
    };

    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      bc.close();
    };
  }, [isHydrated]);

  const multiSessionSuspected = React.useMemo(() => {
    if (!activeSession) return false;
    return activeSession.sessionId !== sessionId;
  }, [activeSession, sessionId]);

  // ---------- Worker derived metrics ----------
  const movementActive = React.useMemo(() => {
    if (!worker.lastMovementAt) return false;
    return now() - worker.lastMovementAt <= movementWindowMs();
  }, [worker.lastMovementAt, tick]);

  const activeHoursTodayMs = React.useMemo(() => {
    // Simple demo: we don’t reset by calendar day to avoid complex date handling.
    // The UI still demonstrates the “live timer” + eligibility logic clearly.
    if (!worker.online || !worker.activeStartedAtMs) return worker.activeAccumulatedMs;
    return worker.activeAccumulatedMs + (now() - worker.activeStartedAtMs);
  }, [worker.activeAccumulatedMs, worker.activeStartedAtMs, worker.online, tick]);

  const activeHoursTodayLabel = React.useMemo(() => fmtTime(activeHoursTodayMs), [activeHoursTodayMs]);

  const todayEarnings = React.useMemo(() => {
    const orderEarning = worker.ordersCompleted * 160; // demo ₹/order
    const hourEarning = (activeHoursTodayMs / (60 * 60 * 1000)) * 55; // demo ₹/hour
    return Math.max(0, Math.round(orderEarning + hourEarning));
  }, [worker.ordersCompleted, activeHoursTodayMs]);

  const activeWorkProof = React.useMemo(() => {
    // Active work proof is the conjunction requested: orders accepted + location movement proof.
    return worker.ordersAccepted > 0 && movementActive;
  }, [movementActive, worker.ordersAccepted]);

  const eligibleForProtection = React.useMemo(() => {
    return verifiedState.verified && worker.online && !multiSessionSuspected;
  }, [multiSessionSuspected, verifiedState.verified, worker.online]);

  const eligibleForCompensation = React.useMemo(() => {
    // Important logic (frontend simulation):
    // - OFFLINE => Not eligible
    // - No activity (orders + movement) => Not eligible
    // - Multiple sessions => fraud warning (not eligible)
    // - Only ACTIVE + VERIFIED users can see compensation
    return (
      verifiedState.verified &&
      worker.online &&
      !multiSessionSuspected &&
      activeWorkProof
    );
  }, [activeWorkProof, multiSessionSuspected, verifiedState.verified, worker.online]);

  // Trust score + reasons for Fraud Detection UI indicators.
  const trustScoreData = React.useMemo(() => {
    let score = 100;
    const reasons: string[] = [];

    if (!verifiedState.verified) {
      score -= 40;
      reasons.push("User not verified (OTP not completed)");
    }

    if (!worker.online) {
      score -= 30;
      reasons.push("Work status is OFFLINE");
    }

    if (multiSessionSuspected) {
      score -= 35;
      reasons.push("Multiple accounts suspected (active session mismatch)");
    }

    if (!activeWorkProof) {
      score -= 25;
      reasons.push("Active work proof missing (orders accepted + location movement required)");
    }

    // “Low activity detected” style signal.
    const lowActivity = worker.ordersAccepted === 0 || !movementActive;
    if (lowActivity) {
      score -= 10;
      reasons.push("Low activity detected");
    }

    // Small positive for good behavior.
    if (verifiedState.verified && worker.online && activeWorkProof) {
      score += 5;
    }

    score = Math.max(0, Math.min(100, score));
    return { trustScore: score, trustReasons: reasons };
  }, [activeWorkProof, multiSessionSuspected, movementActive, verifiedState.verified, worker.online, worker.ordersAccepted]);

  const trustScore = trustScoreData.trustScore;
  const trustReasons = trustScoreData.trustReasons.slice(0, 4);

  // ---------- Actions (OTP simulation) ----------
  async function sendOtp(phone: string) {
    otpSendRef.current = { phone, sentAt: now() };
    toast.message("OTP sent (demo). Use 123456.", { duration: 3500 });
  }

  async function verifyOtp(otp: string) {
    if (!otpSendRef.current) {
      toast.error("Send OTP first.");
      return;
    }

    if (otp.trim() !== OTP_DEMO_CODE) {
      toast.error("Invalid OTP. (demo code: 123456)");
      return;
    }

    const displayName = "Verified Gig Worker";
    const verified: VerifiedState = {
      verified: true,
      displayName,
      verifiedAt: now(),
      otpPhoneMasked: otpSendRef.current.phone.replace(/.(?=.{2})/g, "*")
    };

    const session: ActiveSession = {
      sessionId,
      deviceId,
      linkedAt: now()
    };

    // Persist verified + session so other tabs can detect multi-login.
    localStorage.setItem(LS_VERIFIED_KEY, JSON.stringify(verified));
    localStorage.setItem(LS_ACTIVE_SESSION_KEY, JSON.stringify(session));

    setVerifiedState(verified);
    setActiveSession(session);

    bcRef.current?.postMessage({
      type: "ACTIVE_SESSION_UPDATED",
      activeSession: session
    });

    setWorker((prev) => {
      // Keep existing demo activity but mark as “just verified”
      const activityLogs = [
        {
          id: newId("log"),
          createdAt: now(),
          message: "OTP verified. Access granted.",
          kind: "auth" as const
        },
        ...prev.history.activityLogs
      ];
      return { ...prev, history: { ...prev.history, activityLogs } };
    });

    toast.success("Login verified. Device linked successfully.", { duration: 3500 });
  }

  function logout() {
    localStorage.setItem(LS_VERIFIED_KEY, JSON.stringify({ verified: false, displayName: "Gig Worker", verifiedAt: null }));
    setVerifiedState({ verified: false, displayName: "Gig Worker", verifiedAt: null });

    // Do not clear active session immediately, but set offline to reduce eligibility.
    setWorker((prev) => ({ ...prev, online: false, activeStartedAtMs: null }));
    toast.message("Logged out for this device/session.");
  }

  // ---------- Actions (work activity demo + history) ----------
  const logActivity = React.useCallback(
    (
      message: string,
      kind: WorkerState["history"]["activityLogs"][number]["kind"]
    ) => {
      setWorker((prev) => ({
        ...prev,
        history: {
          ...prev.history,
          activityLogs: [
            { id: newId("log"), createdAt: now(), message, kind },
            ...prev.history.activityLogs
          ]
        }
      }));
    },
    []
  );

  function toggleOnline(nextOnline: boolean) {
    const ts = now();
    setWorker((prev) => {
      if (nextOnline) {
        return {
          ...prev,
          online: true,
          activeStartedAtMs: ts,
          history: {
            ...prev.history,
            activityLogs: [
              {
                id: newId("log"),
                createdAt: ts,
                message: "Worker set to ONLINE.",
                kind: "work"
              },
              ...prev.history.activityLogs
            ]
          }
        };
      }

      const accumulatedMs =
        prev.activeStartedAtMs ? prev.activeAccumulatedMs + (ts - prev.activeStartedAtMs) : prev.activeAccumulatedMs;

      return {
        ...prev,
        online: false,
        activeAccumulatedMs: accumulatedMs,
        activeStartedAtMs: null,
        history: {
          ...prev.history,
          activityLogs: [
            {
              id: newId("log"),
              createdAt: ts,
              message: "Worker set to OFFLINE.",
              kind: "work"
            },
            ...prev.history.activityLogs
          ]
        }
      };
    });
    toast.message(nextOnline ? "Go Online enabled." : "Go Offline enabled.");
  }

  function acceptOrder() {
    setWorker((prev) => {
      const next = { ...prev };
      next.ordersAccepted += 1;
      next.ordersCompleted += 1;
      return next;
    });
    logActivity("Orders accepted (active work proof increased).", "work");
    toast.message("Order accepted. Active work proof updated.");
  }

  function completeOrder() {
    setWorker((prev) => ({ ...prev, ordersCompleted: prev.ordersCompleted + 1 }));
    logActivity("Order completed.", "work");
    toast.success("Order completed.");
  }

  function simulateMovement() {
    setWorker((prev) => ({ ...prev, lastMovementAt: now() }));
    logActivity("GPS movement proof simulated.", "work");
    toast.message("Location movement detected (demo).");
  }

  function resetTodayDemo() {
    setWorker((prev) => ({
      ...prev,
      ordersAccepted: 0,
      ordersCompleted: 0,
      lastMovementAt: null,
      activeAccumulatedMs: 0,
      activeStartedAtMs: prev.online ? now() : null,
      history: {
        ...prev.history,
        activityLogs: [
          { id: newId("log"), createdAt: now(), message: "Demo reset: today’s activity cleared.", kind: "work" },
          ...prev.history.activityLogs
        ]
      }
    }));
    toast.message("Today’s demo activity cleared.");
  }

  function autoClaimProcessed() {
    const eligibleAtClaim = eligibleForCompensation;
    if (!eligibleAtClaim) {
      toast.error("Not eligible for compensation yet.");
      if (!worker.online) toast.message("You are OFFLINE. Compensation not eligible.");
      else if (!activeWorkProof) toast.message("You must be active to be eligible for protection.");
      return;
    }

    const estimatedIncomeLoss = Math.round(todayEarnings * 0.35 + 250);
    const compensationAmount = Math.round(estimatedIncomeLoss * 0.62);
    const ts = now();

    setWorker((prev) => ({
      ...prev,
      history: {
        ...prev.history,
        compensationClaims: [
          {
            id: newId("claim"),
            createdAt: ts,
            estimatedIncomeLoss,
            compensationAmount,
            eligibleAtClaim
          },
          ...prev.history.compensationClaims
        ],
        activityLogs: [
          {
            id: newId("log"),
            createdAt: ts,
            message: `Auto claim processed: ₹${compensationAmount} compensation.`,
            kind: "compensation"
          },
          ...prev.history.activityLogs
        ]
      }
    }));

    toast.success("Auto Claim Processed.", { duration: 4000 });
  }

  // ---------- Fraud warning toasts ----------
  const prevMultiSessionRef = React.useRef<boolean>(false);
  React.useEffect(() => {
    if (!isHydrated) return;
    if (prevMultiSessionRef.current === multiSessionSuspected) return;
    prevMultiSessionRef.current = multiSessionSuspected;

    if (multiSessionSuspected) {
      toast.warning("Multiple logins detected. Eligibility reduced.", { duration: 4500 });
      logActivity("Fraud warning: multiple sessions suspected.", "fraud");
    }
  }, [isHydrated, logActivity, multiSessionSuspected]);

  // Warn for inactivity eligibility rules (offline/inactive).
  const prevEligibilityRef = React.useRef<boolean | null>(null);
  React.useEffect(() => {
    if (!isHydrated) return;
    const eligible = eligibleForCompensation;
    if (prevEligibilityRef.current === eligible) return;
    prevEligibilityRef.current = eligible;

    if (!eligible) {
      // Keep it specific to the requested UI behavior.
      if (!worker.online) {
        toast.message("You are OFFLINE. Compensation not eligible.", { duration: 4200 });
      } else if (!activeWorkProof) {
        toast.message("You must be active to be eligible for protection.", { duration: 4200 });
      }
    }
  }, [activeWorkProof, eligibleForCompensation, isHydrated, worker.online]);

  const value: AuthContextValue = {
    isHydrated,
    isVerified: verifiedState.verified,
    displayName: verifiedState.displayName,

    deviceId,
    activeSession,
    sessionId,
    multiSessionSuspected,

    online: worker.online,
    toggleOnline,

    ordersAccepted: worker.ordersAccepted,
    ordersCompleted: worker.ordersCompleted,
    lastMovementAt: worker.lastMovementAt,
    acceptOrder,
    completeOrder,
    simulateMovement,
    resetTodayDemo,

    movementActive,
    activeHoursTodayMs,
    activeHoursTodayLabel,
    todayEarnings,
    activeWorkProof,
    eligibleForProtection,
    eligibleForCompensation,

    trustScore,
    trustReasons,

    historyDisruptions: worker.history.disruptions,
    compensationClaims: worker.history.compensationClaims,
    activityLogs: worker.history.activityLogs,

    sendOtp,
    verifyOtp,
    autoClaimProcessed,
    logout
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

