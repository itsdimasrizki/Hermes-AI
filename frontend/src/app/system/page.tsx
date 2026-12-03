"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ConfirmModal } from "@/components/ConfirmModal";
import { ConflictDialog } from "@/components/ConflictDialog";
import { useTelemetry } from "@/context/TelemetryContext";
import { apiRequest, ETagConflictError, PendingActionInfo } from "@/lib/apiClient";

type McpServer = {
  name: string;
  enabled: boolean;
  lazy: boolean;
  idle_timeout_seconds: number;
  transport: string;
};

const SERVICE_LIST = ["hermes-gateway", "hermes-bridge", "moodle-bot", "syncthing", "tailscaled"];

export default function SystemAndMcpPage() {
  const { health, readOnly, refreshHealth } = useTelemetry();

  const [pendingAction, setPendingAction] = useState<PendingActionInfo | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // MCP state
  const [mcps, setMcps] = useState<McpServer[]>([]);
  const [mcpEtag, setMcpEtag] = useState<string | null>(null);
  const [editingMcp, setEditingMcp] = useState<string>("");
  const [editingMcpJson, setEditingMcpJson] = useState<string>("{\n  \"command\": \"npx\",\n  \"args\": [\"-y\", \"@modelcontextprotocol/server-filesystem\", \"/home/wortellemez/obsidian-vault\"],\n  \"lazy\": true,\n  \"idle_timeout_seconds\": 300\n}");
  const [reauthInfo, setReauthInfo] = useState<{ name: string; state: string; expires_at: string } | null>(null);
  const [oauthUrl, setOauthUrl] = useState("");

  // Files state: SOUL.md & config.yaml
  const [soulManual, setSoulManual] = useState("");
  const [soulRoster, setSoulRoster] = useState("");
  const [soulEtag, setSoulEtag] = useState<string | null>(null);
  const [configText, setConfigText] = useState("");
  const [configEtag, setConfigEtag] = useState<string | null>(null);

  // Conflict state
  const [conflict, setConflict] = useState<{
    target: "soul" | "config";
    localContent: string;
    latestContent: string;
    latestEtag: string | null;
  } | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [mRes, sRes, cRes] = await Promise.all([
        apiRequest<{ servers: McpServer[] }>("/api/mcp").catch(() => null),
        apiRequest<{ manual: string; roster: string }>("/api/files/soul").catch(() => null),
        apiRequest<{ content: string }>("/api/files/config").catch(() => null),
      ]);
      if (mRes) {
        setMcps(mRes.data.servers || []);
        setMcpEtag(mRes.etag);
      }
      if (sRes) {
        setSoulManual(sRes.data.manual);
        setSoulRoster(sRes.data.roster);
        setSoulEtag(sRes.etag);
      }
      if (cRes) {
        setConfigText(cRes.data.content);
        setConfigEtag(cRes.etag);
      }
    } catch {
      // handled per request
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const runAction = async (fn: () => Promise<{ pendingAction: PendingActionInfo | null; data?: any }>, okMsg?: string) => {
    setError(null);
    setNotice(null);
    try {
      const res = await fn();
      if (res.pendingAction) {
        setPendingAction(res.pendingAction);
      } else if (okMsg) {
        setNotice(okMsg);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
    }
  };

  const handleSaveSoul = async (overrideEtag?: string | null) => {
    setError(null);
    setNotice(null);
    try {
      const res = await apiRequest<{ manual: string; roster: string }>("/api/files/soul", {
        method: "PUT",
        ifMatch: overrideEtag ?? soulEtag,
        body: { manual: soulManual },
      });
      setSoulEtag(res.etag);
      setSoulManual(res.data.manual);
      setNotice("SOUL.md (blok MANUAL) tersimpan.");
    } catch (err: unknown) {
      if (err instanceof ETagConflictError) {
        const latest = await apiRequest<{ manual: string }>("/api/files/soul").catch(() => null);
        setConflict({
          target: "soul",
          localContent: soulManual,
          latestContent: latest?.data.manual || "",
          latestEtag: latest?.etag || null,
        });
      } else {
        setError(err instanceof Error ? err.message : "Gagal menyimpan SOUL.md");
      }
    }
  };

  const handleSaveConfig = async (overrideEtag?: string | null) => {
    setError(null);
    setNotice(null);
    try {
      const res = await apiRequest("/api/files/config", {
        method: "PUT",
        ifMatch: overrideEtag ?? configEtag,
        body: { content: configText },
      });
      if (res.pendingAction) setPendingAction(res.pendingAction);
    } catch (err: unknown) {
      if (err instanceof ETagConflictError) {
        const latest = await apiRequest<{ content: string }>("/api/files/config").catch(() => null);
        setConflict({
          target: "config",
          localContent: configText,
          latestContent: latest?.data.content || "",
          latestEtag: latest?.etag || null,
        });
      } else {
        setError(err instanceof Error ? err.message : "Gagal menyimpan config.yaml");
      }
    }
  };

  const btnStyle = (disabled: boolean, bg = "#2563eb"): React.CSSProperties => ({
    padding: "0.4rem 0.75rem",
    borderRadius: 6,
    border: "1px solid #374151",
    background: disabled ? "#1f2937" : bg,
    color: disabled ? "#6b7280" : "#ffffff",
    cursor: disabled ? "not-allowed" : "pointer",
    fontSize: "0.82rem",
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", maxWidth: 1000 }}>
      {notice && <div style={{ background: "#064e3b", color: "#a7f3d0", padding: "0.6rem 0.9rem", borderRadius: 6 }}>{notice}</div>}
      {error && <div style={{ background: "#7f1d1d", color: "#fecaca", padding: "0.6rem 0.9rem", borderRadius: 6 }}>{error}</div>}

      {/* 1. VPS Health */}
      <section style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 8, padding: "1rem" }}>
        <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>VPS Health</h2>
        {health ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "0.75rem", fontSize: "0.88rem" }}>
            <div>RAM: <strong>{health.ram.used_mb} / {health.ram.total_mb} MB</strong></div>
            <div>Swap: <strong>{health.swap.used_mb} / {health.swap.total_mb} MB</strong></div>
            <div>Disk: <strong>{health.disk.used_gb} / {health.disk.total_gb} GB</strong></div>
            <div>Gateway Link: <strong>{health.gateway_link}</strong></div>
          </div>
        ) : (
          <p style={{ color: "#9ca3af" }}>Memuat health...</p>
        )}
      </section>

      {/* 2. Service Control */}
      <section style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 8, padding: "1rem" }}>
        <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Kontrol Service</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.75rem" }}>
          {SERVICE_LIST.map((svc) => (
            <button
              key={svc}
              type="button"
              disabled={readOnly}
              onClick={() => runAction(() => apiRequest(`/api/system/restart/${svc}`, { method: "POST" }))}
              style={btnStyle(readOnly, "#1f2937")}
            >
              Restart {svc} ({health?.services?.[svc] || "?"})
            </button>
          ))}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
          <button
            type="button"
            disabled={readOnly}
            onClick={() => runAction(() => apiRequest("/api/system/restart-all", { method: "POST" }))}
            style={btnStyle(readOnly, "#991b1b")}
          >
            Restart All ⚠
          </button>
          <button
            type="button"
            disabled={readOnly}
            onClick={() => runAction(() => apiRequest("/api/system/clear-cache", { method: "POST" }), "Cache sementara dibersihkan.")}
            style={btnStyle(readOnly, "#374151")}
          >
            Clear Temp Cache
          </button>
          <button
            type="button"
            disabled={readOnly}
            onClick={() => runAction(() => apiRequest("/api/system/reload-config", { method: "POST" }), "Config & .env di-reload.")}
            style={btnStyle(readOnly, "#059669")}
          >
            Reload Config
          </button>
        </div>
      </section>

      {/* 3. MCP Cards & Dynamic Config */}
      <section style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 8, padding: "1rem" }}>
        <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>MCP Servers</h2>
        {mcps.length === 0 ? (
          <p style={{ color: "#9ca3af", fontSize: "0.88rem" }}>Belum ada MCP server di config.yaml. Tambahkan lewat editor di bawah.</p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "0.75rem", marginBottom: "1rem" }}>
            {mcps.map((m) => (
              <div key={m.name} style={{ border: "1px solid #374151", borderRadius: 8, padding: "0.75rem" }}>
                <div style={{ fontWeight: 600 }}>{m.name}</div>
                <div style={{ fontSize: "0.78rem", color: "#9ca3af", margin: "0.25rem 0 0.6rem" }}>
                  {m.transport} · lazy={String(m.lazy)} · idle={m.idle_timeout_seconds}s · {m.enabled ? "ON" : "OFF"}
                </div>
                <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() => runAction(() => apiRequest("/api/mcp/toggle", { method: "POST", body: { name: m.name, enabled: !m.enabled } }))}
                    style={btnStyle(readOnly, m.enabled ? "#b45309" : "#059669")}
                  >
                    {m.enabled ? "Matikan" : "Aktifkan"} ⚠
                  </button>
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={async () => {
                      const res = await apiRequest<{ config: unknown }>(`/api/mcp/${encodeURIComponent(m.name)}/config`);
                      setEditingMcp(m.name);
                      setEditingMcpJson(JSON.stringify(res.data.config, null, 2));
                      setMcpEtag(res.etag);
                    }}
                    style={btnStyle(readOnly, "#374151")}
                  >
                    Config
                  </button>
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={async () => {
                      const res = await apiRequest<{ name: string; state: string; expires_at: string }>(`/api/mcp/${encodeURIComponent(m.name)}/reauth`, { method: "POST" });
                      setReauthInfo(res.data);
                    }}
                    style={btnStyle(readOnly, "#1d4ed8")}
                  >
                    Re-Auth
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {reauthInfo && (
          <div style={{ background: "#1e3a8a", padding: "0.6rem 0.8rem", borderRadius: 6, marginBottom: "0.75rem", fontSize: "0.82rem" }}>
            Re-Auth <strong>{reauthInfo.name}</strong> siap (state: <code>{reauthInfo.state}</code>, exp: {reauthInfo.expires_at}).
          </div>
        )}

        <div style={{ borderTop: "1px solid #1f2937", paddingTop: "0.75rem" }}>
          <div style={{ fontSize: "0.85rem", marginBottom: "0.4rem", color: "#d1d5db" }}>Tambah / Edit Config MCP (otomatis lazy + idle 300s)</div>
          <input
            type="text"
            placeholder="Nama MCP (mis. github)"
            value={editingMcp}
            onChange={(e) => setEditingMcp(e.target.value)}
            style={{ width: "100%", marginBottom: "0.5rem", padding: "0.45rem", background: "#0b0f17", color: "#e5e7eb", border: "1px solid #374151", borderRadius: 6 }}
          />
          <textarea
            rows={5}
            value={editingMcpJson}
            onChange={(e) => setEditingMcpJson(e.target.value)}
            style={{ width: "100%", marginBottom: "0.5rem", padding: "0.45rem", background: "#0b0f17", color: "#e5e7eb", border: "1px solid #374151", borderRadius: 6, fontFamily: "monospace", fontSize: "0.8rem" }}
          />
          <button
            type="button"
            disabled={readOnly || !editingMcp.trim()}
            onClick={() => {
              let parsedCfg: unknown;
              try {
                parsedCfg = JSON.parse(editingMcpJson);
              } catch {
                setError("JSON config MCP tidak valid");
                return;
              }
              runAction(() =>
                apiRequest(`/api/mcp/${encodeURIComponent(editingMcp.trim())}/config`, {
                  method: "PUT",
                  ifMatch: mcpEtag,
                  body: { config: parsedCfg },
                }),
              );
            }}
            style={btnStyle(readOnly || !editingMcp.trim())}
          >
            Simpan Config MCP ⚠
          </button>
        </div>
      </section>

      {/* 4. OAuth Callback Bridge */}
      <section style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 8, padding: "1rem" }}>
        <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>OAuth Callback Bridge</h2>
        <p style={{ fontSize: "0.82rem", color: "#9ca3af", marginTop: 0 }}>Tempel URL redirect localhost dari provider OAuth (tidak disimpan ke log).</p>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <input
            type="url"
            placeholder="http://localhost:.../callback?code=...&state=..."
            value={oauthUrl}
            onChange={(e) => setOauthUrl(e.target.value)}
            style={{ flex: 1, padding: "0.45rem", background: "#0b0f17", color: "#e5e7eb", border: "1px solid #374151", borderRadius: 6 }}
          />
          <button
            type="button"
            disabled={readOnly || !oauthUrl.trim()}
            onClick={() =>
              runAction(async () => {
                const res = await apiRequest("/api/mcp/oauth/callback", { method: "POST", body: { url: oauthUrl } });
                setOauthUrl("");
                return res;
              }, "OAuth callback diproses.")
            }
            style={btnStyle(readOnly || !oauthUrl.trim())}
          >
            Kirim URL
          </button>
        </div>
      </section>

      {/* 5. Config Files (SOUL.md + config.yaml) */}
      <section style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 8, padding: "1rem" }}>
        <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Config Files</h2>
        <div style={{ marginBottom: "1rem" }}>
          <div style={{ fontSize: "0.85rem", marginBottom: 4 }}>SOUL.md — Blok MANUAL (editable)</div>
          <textarea
            rows={6}
            value={soulManual}
            onChange={(e) => setSoulManual(e.target.value)}
            style={{ width: "100%", padding: "0.5rem", background: "#0b0f17", color: "#e5e7eb", border: "1px solid #374151", borderRadius: 6, fontFamily: "monospace", fontSize: "0.8rem" }}
          />
          <div style={{ fontSize: "0.8rem", color: "#9ca3af", margin: "0.5rem 0 4px" }}>Blok ROSTER (read-only, digenerate dari ui-teams.json)</div>
          <pre style={{ background: "#0b0f17", padding: "0.5rem", borderRadius: 6, fontSize: "0.75rem", maxHeight: 140, overflow: "auto", color: "#9ca3af" }}>
            {soulRoster}
          </pre>
          <button type="button" disabled={readOnly} onClick={() => handleSaveSoul()} style={btnStyle(readOnly)}>
            Simpan SOUL.md (MANUAL)
          </button>
        </div>

        <div style={{ borderTop: "1px solid #1f2937", paddingTop: "0.75rem" }}>
          <div style={{ fontSize: "0.85rem", marginBottom: 4 }}>config.yaml (wajib konfirmasi saat simpan)</div>
          <textarea
            rows={8}
            value={configText}
            onChange={(e) => setConfigText(e.target.value)}
            style={{ width: "100%", padding: "0.5rem", background: "#0b0f17", color: "#e5e7eb", border: "1px solid #374151", borderRadius: 6, fontFamily: "monospace", fontSize: "0.8rem" }}
          />
          <button type="button" disabled={readOnly} onClick={() => handleSaveConfig()} style={{ ...btnStyle(readOnly), marginTop: "0.5rem" }}>
            Simpan config.yaml ⚠
          </button>
        </div>
      </section>

      <ConfirmModal
        action={pendingAction}
        onClose={() => setPendingAction(null)}
        onResolved={({ decision }) => {
          setNotice(decision === "approved" ? "Aksi disetujui dan dijalankan." : "Aksi ditolak.");
          loadAll();
          refreshHealth();
        }}
      />

      <ConflictDialog
        open={Boolean(conflict)}
        fileName={conflict?.target === "soul" ? "SOUL.md" : "config.yaml"}
        localContent={conflict?.localContent || ""}
        latestContent={conflict?.latestContent || ""}
        onClose={() => setConflict(null)}
        onReloadLatest={() => {
          if (!conflict) return;
          if (conflict.target === "soul") {
            setSoulManual(conflict.latestContent);
            setSoulEtag(conflict.latestEtag);
          } else {
            setConfigText(conflict.latestContent);
            setConfigEtag(conflict.latestEtag);
          }
          setConflict(null);
        }}
        onForceOverwrite={() => {
          if (!conflict) return;
          const { target, latestEtag } = conflict;
          setConflict(null);
          if (target === "soul") handleSaveSoul(latestEtag);
          else handleSaveConfig(latestEtag);
        }}
      />
    </div>
  );
}
