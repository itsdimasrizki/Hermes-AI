"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ConfirmModal } from "@/components/ConfirmModal";
import { ConflictDialog } from "@/components/ConflictDialog";
import { useTelemetry } from "@/context/TelemetryContext";
import { apiRequest, ETagConflictError, PendingActionInfo } from "@/lib/apiClient";

type AgentTotals = {
  input_tokens: number;
  output_tokens: number;
  estimated_cost_usd: number;
  api_calls: number;
  turns: number;
};

type UsageSummary = {
  date: string;
  totals_by_agent: Record<string, AgentTotals>;
  rate_limit_snapshot: Record<string, any>;
  provider_balances?: Record<string, any>;
  budget_blocked: boolean;
};

type EnvKeyRow = {
  key: string;
  masked_value: string;
  is_set: boolean;
};

export default function UsagePage() {
  const { readOnly } = useTelemetry();

  const [summary, setSummary] = useState<UsageSummary | null>(null);
  const [envKeys, setEnvKeys] = useState<EnvKeyRow[]>([]);
  const [envEtag, setEnvEtag] = useState<string | null>(null);
  const [selectedKey, setSelectedKey] = useState<string>("");
  const [newValue, setNewValue] = useState<string>("");

  const [pendingAction, setPendingAction] = useState<PendingActionInfo | null>(null);
  const [conflict, setConflict] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (refresh = 0) => {
    setError(null);
    try {
      const [sRes, eRes] = await Promise.all([
        apiRequest<UsageSummary>(`/api/usage/summary?refresh=${refresh}`),
        apiRequest<{ keys: EnvKeyRow[] }>("/api/usage/env"),
      ]);
      setSummary(sRes.data);
      setEnvKeys(eRes.data.keys || []);
      setEnvEtag(eRes.etag);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gagal memuat data usage");
    }
  }, []);

  useEffect(() => {
    loadData(0);
  }, [loadData]);

  const handleSaveKey = async (overrideEtag?: string | null) => {
    const keyName = selectedKey.trim().toUpperCase();
    if (!keyName || !newValue.trim()) {
      setError("Nama key dan nilai baru wajib diisi.");
      return;
    }
    setError(null);
    setNotice(null);
    try {
      const res = await apiRequest("/api/usage/env", {
        method: "PUT",
        ifMatch: overrideEtag ?? envEtag,
        body: { [keyName]: newValue.trim() },
      });
      if (res.pendingAction) {
        setPendingAction(res.pendingAction);
      }
    } catch (err: unknown) {
      if (err instanceof ETagConflictError) {
        setConflict(true);
      } else {
        setError(err instanceof Error ? err.message : "Gagal menyimpan key");
      }
    }
  };

  const agents = Object.entries(summary?.totals_by_agent || {});
  const rlEntries = Object.entries(summary?.rate_limit_snapshot || {});

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", maxWidth: 1000 }}>
      {notice && <div style={{ background: "#064e3b", color: "#a7f3d0", padding: "0.6rem 0.9rem", borderRadius: 6 }}>{notice}</div>}
      {error && <div style={{ background: "#7f1d1d", color: "#fecaca", padding: "0.6rem 0.9rem", borderRadius: 6 }}>{error}</div>}

      {/* Header & Refresh All */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h2 style={{ margin: 0 }}>API &amp; Usage (Pemantauan)</h2>
          <p style={{ margin: "0.25rem 0 0", fontSize: "0.82rem", color: "#9ca3af" }}>
            Tanggal: {summary?.date || "-"} · Tanpa pembatasan kuota/budget (D-07)
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadData(1)}
          style={{ padding: "0.45rem 0.9rem", borderRadius: 6, border: "1px solid #374151", background: "#1f2937", color: "#f9fafb", cursor: "pointer" }}
        >
          Refresh All
        </button>
      </div>

      {/* Rate Limit Snapshot */}
      <section style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 8, padding: "1rem" }}>
        <h3 style={{ marginTop: 0, fontSize: "1rem" }}>Snapshot Rate Limit Provider</h3>
        {rlEntries.length === 0 ? (
          <p style={{ color: "#9ca3af", fontSize: "0.85rem", margin: 0 }}>Belum ada snapshot header rate-limit hari ini.</p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.6rem" }}>
            {rlEntries.map(([k, v]) => (
              <div key={k} style={{ background: "#0b0f17", border: "1px solid #1f2937", borderRadius: 6, padding: "0.6rem" }}>
                <div style={{ fontSize: "0.78rem", color: "#9ca3af" }}>{k}</div>
                <div style={{ fontWeight: 600 }}>{typeof v === "object" ? JSON.stringify(v) : String(v)}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Token Burn per Agent */}
      <section style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 8, padding: "1rem" }}>
        <h3 style={{ marginTop: 0, fontSize: "1rem" }}>Token Burn per Agent Hari Ini</h3>
        {agents.length === 0 ? (
          <p style={{ color: "#9ca3af", fontSize: "0.85rem", margin: 0 }}>Belum ada penggunaan token tercatat hari ini.</p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.86rem" }}>
            <thead>
              <tr style={{ textAlign: "left", borderBottom: "1px solid #374151", color: "#9ca3af" }}>
                <th style={{ padding: "0.45rem" }}>Agent</th>
                <th style={{ padding: "0.45rem" }}>Input</th>
                <th style={{ padding: "0.45rem" }}>Output</th>
                <th style={{ padding: "0.45rem" }}>Calls</th>
                <th style={{ padding: "0.45rem" }}>Estimasi Biaya (USD)</th>
              </tr>
            </thead>
            <tbody>
              {agents.map(([aid, t]) => (
                <tr key={aid} style={{ borderBottom: "1px solid #1f2937" }}>
                  <td style={{ padding: "0.45rem" }}><code>{aid}</code></td>
                  <td style={{ padding: "0.45rem" }}>{t.input_tokens}</td>
                  <td style={{ padding: "0.45rem" }}>{t.output_tokens}</td>
                  <td style={{ padding: "0.45rem" }}>{t.api_calls}</td>
                  <td style={{ padding: "0.45rem" }}>${Number(t.estimated_cost_usd || 0).toFixed(4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* API Key Vault (Always Masked, Confirm Required) */}
      <section style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 8, padding: "1rem" }}>
        <h3 style={{ marginTop: 0, fontSize: "1rem" }}>API Key Vault (.env, selalu ter-mask)</h3>
        <div style={{ display: "grid", gap: "0.4rem", marginBottom: "1rem" }}>
          {envKeys.map((row) => (
            <div
              key={row.key}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "#0b0f17",
                border: "1px solid #1f2937",
                borderRadius: 6,
                padding: "0.45rem 0.7rem",
                fontSize: "0.84rem",
              }}
            >
              <div>
                <strong>{row.key}</strong>{" "}
                <span style={{ color: row.is_set ? "#34d399" : "#9ca3af", marginLeft: 8 }}>
                  {row.is_set ? row.masked_value : "(kosong)"}
                </span>
              </div>
              <button
                type="button"
                disabled={readOnly}
                onClick={() => {
                  setSelectedKey(row.key);
                  setNewValue("");
                }}
                style={{
                  padding: "0.3rem 0.65rem",
                  borderRadius: 6,
                  border: "1px solid #374151",
                  background: readOnly ? "#1f2937" : "#374151",
                  color: readOnly ? "#6b7280" : "#f9fafb",
                  cursor: readOnly ? "not-allowed" : "pointer",
                  fontSize: "0.78rem",
                }}
              >
                Ubah
              </button>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <input
            type="text"
            placeholder="NAMA_KEY (mis. OPENAI_API_KEY)"
            value={selectedKey}
            onChange={(e) => setSelectedKey(e.target.value)}
            style={{ flex: 1, minWidth: 180, padding: "0.45rem", background: "#0b0f17", color: "#e5e7eb", border: "1px solid #374151", borderRadius: 6 }}
          />
          <input
            type="password"
            placeholder="Nilai baru (tidak ditampilkan)"
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            style={{ flex: 2, minWidth: 220, padding: "0.45rem", background: "#0b0f17", color: "#e5e7eb", border: "1px solid #374151", borderRadius: 6 }}
          />
          <button
            type="button"
            disabled={readOnly || !selectedKey.trim() || !newValue.trim()}
            onClick={() => handleSaveKey()}
            style={{
              padding: "0.45rem 0.9rem",
              borderRadius: 6,
              border: "1px solid #374151",
              background: readOnly ? "#1f2937" : "#2563eb",
              color: readOnly ? "#6b7280" : "#ffffff",
              cursor: readOnly ? "not-allowed" : "pointer",
            }}
          >
            Simpan Key ⚠
          </button>
        </div>
      </section>

      <ConfirmModal
        action={pendingAction}
        onClose={() => setPendingAction(null)}
        onResolved={({ decision }) => {
          setNewValue("");
          setNotice(decision === "approved" ? "Perubahan .env disimpan (mode 600). Reload Config di System agar berlaku." : "Perubahan key ditolak.");
          loadData(0);
        }}
      />

      <ConflictDialog
        open={conflict}
        fileName=".env"
        localContent={`Update key: ${selectedKey}`}
        onClose={() => setConflict(false)}
        onReloadLatest={async () => {
          setConflict(false);
          await loadData(0);
        }}
        onForceOverwrite={async () => {
          setConflict(false);
          const latest = await apiRequest<{ keys: EnvKeyRow[] }>("/api/usage/env");
          setEnvEtag(latest.etag);
          await handleSaveKey(latest.etag);
        }}
      />
    </div>
  );
}
