"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type HealthData = {
  ram: { used_mb: number; total_mb: number };
  swap: { used_mb: number; total_mb: number };
  disk: { used_gb: number; total_gb: number };
  services: Record<string, string>;
  gateway_link: "ok" | "down";
  read_only: boolean;
};

export type SessionSummary = {
  session_id: string;
  title: string;
  kind: string;
  agent_id?: string | null;
  created_at: string;
};

type TelemetryContextValue = {
  health: HealthData | null;
  bridgeReachable: boolean;
  gatewayUp: boolean;
  syncthingUp: boolean;
  readOnly: boolean;
  vaultReadOnly: boolean;
  mode: "fast" | "deep";
  setMode: (m: "fast" | "deep") => void;
  sessionTokens: { input: number; output: number };
  addSessionTokens: (input: number, output: number) => void;
  sessions: SessionSummary[];
  activeSessionId: string | null;
  setActiveSessionId: (id: string | null) => void;
  refreshHealth: () => Promise<void>;
  refreshSessions: () => Promise<void>;
  createSession: (title?: string, kind?: string, agentId?: string) => Promise<SessionSummary | null>;
};

const TelemetryContext = createContext<TelemetryContextValue | null>(null);

export function TelemetryProvider({ children }: { children: React.ReactNode }) {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [bridgeReachable, setBridgeReachable] = useState(true);
  const [mode, setMode] = useState<"fast" | "deep">("fast");
  const [sessionTokens, setSessionTokens] = useState({ input: 0, output: 0 });
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  const refreshHealth = useCallback(async () => {
    try {
      const res = await fetch("/api/system/health", { cache: "no-store" });
      if (!res.ok) {
        setBridgeReachable(false);
        return;
      }
      const data: HealthData = await res.json();
      setHealth(data);
      setBridgeReachable(true);
    } catch {
      setBridgeReachable(false);
    }
  }, []);

  const refreshSessions = useCallback(async () => {
    try {
      const res = await fetch("/api/sessions", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setSessions(data.sessions || []);
    } catch {
      // ignore when offline
    }
  }, []);

  const gatewayUp = bridgeReachable && health?.gateway_link === "ok";
  const syncthingUp = bridgeReachable && health?.services?.syncthing === "ok";
  const readOnly = !bridgeReachable || !gatewayUp || Boolean(health?.read_only);
  const vaultReadOnly = readOnly || !syncthingUp;

  const createSession = useCallback(
    async (title = "Sesi Baru", kind = "group", agentId?: string) => {
      if (readOnly) return null;
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, kind, agent_id: agentId }),
      });
      if (!res.ok) return null;
      const created: SessionSummary = await res.json();
      setSessions((prev) => [created, ...prev]);
      setActiveSessionId(created.session_id);
      return created;
    },
    [readOnly],
  );

  const addSessionTokens = useCallback((input: number, output: number) => {
    setSessionTokens((prev) => ({ input: prev.input + input, output: prev.output + output }));
  }, []);

  useEffect(() => {
    refreshHealth();
    refreshSessions();
    const timer = setInterval(refreshHealth, 5000);
    return () => clearInterval(timer);
  }, [refreshHealth, refreshSessions]);

  return (
    <TelemetryContext.Provider
      value={{
        health,
        bridgeReachable,
        gatewayUp,
        syncthingUp,
        readOnly,
        vaultReadOnly,
        mode,
        setMode,
        sessionTokens,
        addSessionTokens,
        sessions,
        activeSessionId,
        setActiveSessionId,
        refreshHealth,
        refreshSessions,
        createSession,
      }}
    >
      {children}
    </TelemetryContext.Provider>
  );
}

export function useTelemetry() {
  const ctx = useContext(TelemetryContext);
  if (!ctx) throw new Error("useTelemetry must be used inside TelemetryProvider");
  return ctx;
}
