"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { VirtualOffice } from "@/components/VirtualOffice";
import { useTelemetry } from "@/context/TelemetryContext";
import { apiRequest, confirmAction, rejectAction } from "@/lib/apiClient";

type AgentInfo = {
  id: string;
  is_lead: boolean;
  name: string;
  handle: string;
  role: string;
  avatar_url?: string;
  dm_allowed: boolean;
  invoked_by?: string[];
};

type ThreadItem =
  | { kind: "user"; id: string; text: string }
  | { kind: "delegation"; id: string; fromId: string; toId: string }
  | { kind: "assistant"; id: string; agentId: string; text: string }
  | {
      kind: "pending_action";
      id: string;
      actionId: string;
      actionKind: string;
      summary: string;
      expiresAt: string;
      resolved?: "approved" | "rejected";
    }
  | { kind: "error"; id: string; text: string };

export default function WorkspacePage() {
  const {
    readOnly,
    mode,
    activeSessionId,
    setActiveSessionId,
    createSession,
    addSessionTokens,
  } = useTelemetry();

  const [agents, setAgents] = useState<AgentInfo[]>([]);
  const [targetMode, setTargetMode] = useState<"group" | string>("group");
  const [thread, setThread] = useState<ThreadItem[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    apiRequest<{ agents: AgentInfo[] }>("/api/agents")
      .then((res) => setAgents(res.data.agents || []))
      .catch(() => {});
    if (typeof window !== "undefined") {
      const dm = new URLSearchParams(window.location.search).get("dm");
      if (dm) setTargetMode(dm);
    }
  }, []);

  // Load session history when switching sessions
  useEffect(() => {
    if (!activeSessionId) return;
    apiRequest<{ messages: { role: string; agent_id?: string; content: string }[] }>(
      `/api/sessions/${encodeURIComponent(activeSessionId)}`,
    )
      .then((res) => {
        const msgs = (res.data.messages || []).map((m, idx): ThreadItem =>
          m.role === "user"
            ? { kind: "user", id: `hist-${idx}`, text: m.content }
            : { kind: "assistant", id: `hist-${idx}`, agentId: m.agent_id || "agent-lead-01", text: m.content },
        );
        setThread(msgs);
      })
      .catch(() => {});
  }, [activeSessionId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [thread]);

  const agentName = useCallback(
    (id: string) => agents.find((a) => a.id === id)?.name || id,
    [agents],
  );

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const msg = input.trim();
    if (!msg || streaming || readOnly) return;

    let sid = activeSessionId;
    if (!sid) {
      const created = await createSession(
        targetMode === "group" ? "Group Chat" : `DM ${agentName(targetMode)}`,
        targetMode === "group" ? "group" : "dm",
        targetMode === "group" ? undefined : targetMode,
      );
      if (!created) return;
      sid = created.session_id;
      setActiveSessionId(sid);
    }

    setInput("");
    setStreaming(true);
    const userItemId = `u-${Date.now()}`;
    const assistantId = `a-${Date.now()}`;
    setThread((prev) => [...prev, { kind: "user", id: userItemId, text: msg }]);

    const endpoint =
      targetMode === "group" ? "/api/chat/group" : `/api/chat/dm/${encodeURIComponent(targetMode)}`;

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: sid, message: msg, mode }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setThread((prev) => [
          ...prev,
          { kind: "error", id: `err-${Date.now()}`, text: errData?.error?.message || `HTTP ${res.status}` },
        ]);
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) return;
      const decoder = new TextDecoder();
      let buffer = "";
      let currentEvent = "message";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const rawLine of lines) {
          const line = rawLine.trimEnd();
          if (line.startsWith("event:")) {
            currentEvent = line.slice(6).trim();
          } else if (line.startsWith("data:")) {
            const payloadStr = line.slice(5).trim();
            if (!payloadStr) continue;
            let data: any;
            try {
              data = JSON.parse(payloadStr);
            } catch {
              continue;
            }

            if (currentEvent === "delegation") {
              setThread((prev) => [
                ...prev,
                { kind: "delegation", id: `del-${Date.now()}`, fromId: data.from_agent_id, toId: data.to_agent_id },
              ]);
            } else if (currentEvent === "message") {
              setThread((prev) => {
                const existing = prev.find((it) => it.id === assistantId);
                if (existing && existing.kind === "assistant") {
                  return prev.map((it) =>
                    it.id === assistantId && it.kind === "assistant"
                      ? { ...it, text: it.text + (data.text_delta || "") }
                      : it,
                  );
                }
                return [
                  ...prev,
                  {
                    kind: "assistant",
                    id: assistantId,
                    agentId: data.agent_id || (targetMode === "group" ? "agent-lead-01" : targetMode),
                    text: data.text_delta || "",
                  },
                ];
              });
            } else if (currentEvent === "pending_action") {
              setThread((prev) => [
                ...prev,
                {
                  kind: "pending_action",
                  id: `pa-${data.action_id}`,
                  actionId: data.action_id,
                  actionKind: data.kind,
                  summary: data.summary,
                  expiresAt: data.expires_at,
                },
              ]);
            } else if (currentEvent === "error") {
              setThread((prev) => [
                ...prev,
                { kind: "error", id: `err-${Date.now()}`, text: data.message || "Gateway error" },
              ]);
            } else if (currentEvent === "done" && data.usage) {
              addSessionTokens(Number(data.usage.input_tokens || 0), Number(data.usage.output_tokens || 0));
            }
          }
        }
      }
    } catch (err: unknown) {
      setThread((prev) => [
        ...prev,
        { kind: "error", id: `err-${Date.now()}`, text: err instanceof Error ? err.message : "Stream gagal" },
      ]);
    } finally {
      setStreaming(false);
    }
  };

  const resolveInlineAction = async (itemId: string, actionId: string, decision: "approve" | "reject") => {
    try {
      if (decision === "approve") await confirmAction(actionId);
      else await rejectAction(actionId);
      setThread((prev) =>
        prev.map((it) =>
          it.id === itemId && it.kind === "pending_action"
            ? { ...it, resolved: decision === "approve" ? "approved" : "rejected" }
            : it,
        ),
      );
    } catch (err: unknown) {
      setThread((prev) => [
        ...prev,
        { kind: "error", id: `err-${Date.now()}`, text: err instanceof Error ? err.message : "Konfirmasi gagal" },
      ]);
    }
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "340px 1fr", gap: "1rem", alignItems: "stretch", minHeight: "75vh" }}>
      {/* Left Panel: Virtual Office slot (T-058) + Contact Rail */}
      <aside style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 8, padding: "0.9rem", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
        <VirtualOffice agents={agents} />
        <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#9ca3af", borderTop: "1px solid #1f2937", paddingTop: "0.75rem" }}>Kontak Chat Hub</div>
        <button
          type="button"
          onClick={() => setTargetMode("group")}
          style={{
            textAlign: "left",
            padding: "0.55rem 0.7rem",
            borderRadius: 6,
            border: "1px solid #374151",
            background: targetMode === "group" ? "#2563eb" : "#0b0f17",
            color: "#fff",
            cursor: "pointer",
            fontWeight: 600,
          }}
        >
          Group Chat (via Lead)
        </button>

        <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", overflowY: "auto" }}>
          {agents.map((a) => {
            const canDm = a.dm_allowed && (a.invoked_by || []).includes("user");
            return (
              <div
                key={a.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "0.45rem 0.6rem",
                  borderRadius: 6,
                  border: "1px solid #1f2937",
                  background: targetMode === a.id ? "#1e3a8a" : "#0b0f17",
                }}
              >
                <div>
                  <div style={{ fontSize: "0.84rem", fontWeight: 500 }}>{a.name}</div>
                  <div style={{ fontSize: "0.72rem", color: "#9ca3af" }}>{a.handle}</div>
                </div>
                {canDm ? (
                  <button
                    type="button"
                    onClick={() => setTargetMode(a.id)}
                    style={{ padding: "0.25rem 0.55rem", borderRadius: 5, border: "1px solid #374151", background: "#1f2937", color: "#93c5fd", cursor: "pointer", fontSize: "0.75rem" }}
                  >
                    DM
                  </button>
                ) : (
                  <span style={{ fontSize: "0.7rem", color: "#6b7280" }}>No DM</span>
                )}
              </div>
            );
          })}
        </div>
      </aside>

      {/* Right Panel: Chat Thread */}
      <section style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 8, padding: "1rem", display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #1f2937", paddingBottom: "0.6rem", marginBottom: "0.75rem" }}>
          <div>
            <strong>{targetMode === "group" ? "Group Chat (via Lead)" : `DM: ${agentName(targetMode)}`}</strong>
            <span style={{ marginLeft: 10, fontSize: "0.78rem", color: "#9ca3af" }}>
              {activeSessionId || "Sesi baru otomatis dibuat saat kirim"}
            </span>
          </div>
          <button
            type="button"
            disabled={readOnly}
            onClick={async () => {
              setThread([]);
              await createSession(targetMode === "group" ? "Group Chat" : `DM ${agentName(targetMode)}`);
            }}
            style={{ padding: "0.3rem 0.65rem", borderRadius: 6, border: "1px solid #374151", background: readOnly ? "#1f2937" : "#374151", color: "#e5e7eb", cursor: readOnly ? "not-allowed" : "pointer", fontSize: "0.78rem" }}
          >
            + Sesi Baru
          </button>
        </div>

        <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.65rem", marginBottom: "0.75rem", maxHeight: "58vh" }}>
          {thread.length === 0 && (
            <p style={{ color: "#6b7280", fontSize: "0.86rem" }}>Mulai obrolan dengan mengirim pesan di bawah.</p>
          )}
          {thread.map((item) => {
            if (item.kind === "user") {
              return (
                <div key={item.id} style={{ alignSelf: "flex-end", background: "#1d4ed8", color: "#fff", padding: "0.55rem 0.8rem", borderRadius: 8, maxWidth: "78%" }}>
                  {item.text}
                </div>
              );
            }
            if (item.kind === "delegation") {
              return (
                <div key={item.id} style={{ alignSelf: "flex-start", fontSize: "0.78rem", color: "#93c5fd", background: "#172554", padding: "0.3rem 0.6rem", borderRadius: 999 }}>
                  Delegasi: {agentName(item.fromId)} → {agentName(item.toId)}
                </div>
              );
            }
            if (item.kind === "assistant") {
              return (
                <div key={item.id} style={{ alignSelf: "flex-start", background: "#0b0f17", border: "1px solid #374151", padding: "0.55rem 0.8rem", borderRadius: 8, maxWidth: "82%" }}>
                  <div style={{ fontSize: "0.75rem", color: "#34d399", fontWeight: 600, marginBottom: 4 }}>
                    {agentName(item.agentId)}
                  </div>
                  <div style={{ whiteSpace: "pre-wrap" }}>{item.text}</div>
                </div>
              );
            }
            if (item.kind === "pending_action") {
              return (
                <div key={item.id} style={{ alignSelf: "flex-start", background: "#1f2937", border: "1px solid #d97706", borderRadius: 8, padding: "0.75rem", maxWidth: "82%" }}>
                  <div style={{ fontWeight: 600, color: "#fbbf24", fontSize: "0.85rem" }}>
                    Menunggu Konfirmasi ({item.actionKind})
                  </div>
                  <p style={{ margin: "0.35rem 0", fontSize: "0.85rem" }}>{item.summary}</p>
                  {item.resolved ? (
                    <span style={{ fontSize: "0.8rem", color: item.resolved === "approved" ? "#34d399" : "#f87171" }}>
                      Status: {item.resolved}
                    </span>
                  ) : (
                    <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.4rem" }}>
                      <button
                        type="button"
                        onClick={() => resolveInlineAction(item.id, item.actionId, "approve")}
                        style={{ padding: "0.3rem 0.7rem", borderRadius: 5, border: "none", background: "#059669", color: "#fff", cursor: "pointer", fontSize: "0.8rem" }}
                      >
                        Setujui
                      </button>
                      <button
                        type="button"
                        onClick={() => resolveInlineAction(item.id, item.actionId, "reject")}
                        style={{ padding: "0.3rem 0.7rem", borderRadius: 5, border: "none", background: "#991b1b", color: "#fff", cursor: "pointer", fontSize: "0.8rem" }}
                      >
                        Tolak
                      </button>
                    </div>
                  )}
                </div>
              );
            }
            return (
              <div key={item.id} style={{ alignSelf: "flex-start", background: "#7f1d1d", color: "#fecaca", padding: "0.45rem 0.75rem", borderRadius: 6, fontSize: "0.84rem" }}>
                Error: {item.text}
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={handleSend} style={{ display: "flex", gap: "0.5rem" }}>
          <input
            type="text"
            disabled={readOnly || streaming}
            placeholder={readOnly ? "Mode read-only (gateway/bridge down)" : "Tulis pesan ke Hermes..."}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            style={{ flex: 1, padding: "0.55rem", background: "#0b0f17", color: "#e5e7eb", border: "1px solid #374151", borderRadius: 6 }}
          />
          <button
            type="submit"
            disabled={readOnly || streaming || !input.trim()}
            style={{
              padding: "0.55rem 1rem",
              borderRadius: 6,
              border: "1px solid #374151",
              background: readOnly || streaming ? "#1f2937" : "#2563eb",
              color: readOnly || streaming ? "#6b7280" : "#fff",
              cursor: readOnly || streaming ? "not-allowed" : "pointer",
            }}
          >
            {streaming ? "Mengirim..." : "Kirim"}
          </button>
        </form>
      </section>
    </div>
  );
}
