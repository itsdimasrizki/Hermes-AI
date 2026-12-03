"use client";

import React, { useEffect, useState } from "react";

export type OfficeAgent = {
  id: string;
  name: string;
  handle: string;
  badge_color?: string;
};

type AgentState = {
  state: "working" | "resting";
  bubble_text?: string;
};

export function VirtualOffice({ agents }: { agents: OfficeAgent[] }) {
  const [states, setStates] = useState<Record<string, AgentState>>({});
  const [logsByAgent, setLogsByAgent] = useState<Record<string, string[]>>({});
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);

  useEffect(() => {
    const es = new EventSource("/api/office/stream");

    es.addEventListener("status", (ev) => {
      try {
        const data = JSON.parse((ev as MessageEvent).data);
        setStates((prev) => ({
          ...prev,
          [data.agent_id]: { state: data.state, bubble_text: data.bubble_text },
        }));
      } catch {
        // ignore malformed event
      }
    });

    es.addEventListener("log", (ev) => {
      try {
        const data = JSON.parse((ev as MessageEvent).data);
        setLogsByAgent((prev) => {
          const cur = prev[data.agent_id] || [];
          return { ...prev, [data.agent_id]: [...cur.slice(-49), data.line] };
        });
      } catch {
        // ignore malformed event
      }
    });

    return () => {
      es.close();
    };
  }, []);

  const workingAgents = agents.filter((a) => states[a.id]?.state === "working");
  const restingAgents = agents.filter((a) => states[a.id]?.state !== "working");
  const selectedAgent = agents.find((a) => a.id === selectedAgentId) || null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
      <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#9ca3af" }}>Virtual Office 2D</div>

      {/* Work Zone */}
      <div style={{ background: "#0b0f17", border: "1px solid #1f2937", borderRadius: 8, padding: "0.65rem" }}>
        <div style={{ fontSize: "0.75rem", color: "#34d399", marginBottom: "0.45rem", fontWeight: 600 }}>
          Work Zone ({workingAgents.length} Working)
        </div>
        {workingAgents.length === 0 ? (
          <div style={{ fontSize: "0.78rem", color: "#6b7280" }}>Semua agent sedang beristirahat.</div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.45rem" }}>
            {workingAgents.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setSelectedAgentId(a.id)}
                style={{
                  textAlign: "left",
                  padding: "0.45rem",
                  borderRadius: 6,
                  border: "1px solid #059669",
                  background: "#064e3b",
                  color: "#ecfdf5",
                  cursor: "pointer",
                }}
              >
                <div style={{ fontSize: "0.8rem", fontWeight: 600 }}>{a.name}</div>
                <div style={{ fontSize: "0.7rem", color: "#a7f3d0", marginTop: 2 }}>
                  💬 {states[a.id]?.bubble_text || "Memproses..."}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Lounge */}
      <div style={{ background: "#0b0f17", border: "1px solid #1f2937", borderRadius: 8, padding: "0.65rem" }}>
        <div style={{ fontSize: "0.75rem", color: "#9ca3af", marginBottom: "0.45rem", fontWeight: 600 }}>
          Lounge ({restingAgents.length} Resting)
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
          {restingAgents.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setSelectedAgentId(a.id)}
              style={{
                padding: "0.25rem 0.5rem",
                borderRadius: 999,
                border: "1px solid #374151",
                background: "#1f2937",
                color: "#d1d5db",
                fontSize: "0.72rem",
                cursor: "pointer",
              }}
            >
              {a.handle}
            </button>
          ))}
        </div>
      </div>

      {/* Live Activity Drawer */}
      {selectedAgent && (
        <div
          role="dialog"
          aria-label="Live Activity Drawer"
          style={{
            position: "fixed",
            top: 56,
            right: 0,
            bottom: 0,
            width: 380,
            maxWidth: "95vw",
            background: "#111827",
            borderLeft: "1px solid #374151",
            padding: "1rem",
            zIndex: 50,
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.65rem" }}>
            <div>
              <strong>Live Activity: {selectedAgent.name}</strong>
              <div style={{ fontSize: "0.75rem", color: "#9ca3af" }}>
                Status: {states[selectedAgent.id]?.state || "resting"} (log ter-redact)
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedAgentId(null)}
              style={{ background: "none", border: "none", color: "#9ca3af", cursor: "pointer", fontSize: "1rem" }}
            >
              ✕
            </button>
          </div>
          <div style={{ flex: 1, overflowY: "auto", background: "#0b0f17", borderRadius: 6, padding: "0.6rem", fontFamily: "monospace", fontSize: "0.75rem" }}>
            {(logsByAgent[selectedAgent.id] || []).length === 0 ? (
              <div style={{ color: "#6b7280" }}>Belum ada log eksekusi untuk agent ini.</div>
            ) : (
              (logsByAgent[selectedAgent.id] || []).map((line, i) => (
                <div key={i} style={{ borderBottom: "1px solid #1f2937", padding: "0.3rem 0", wordBreak: "break-word" }}>
                  {line}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
