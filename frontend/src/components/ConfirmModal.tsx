"use client";

import React, { useEffect, useState } from "react";
import { confirmAction, PendingActionInfo, rejectAction } from "@/lib/apiClient";

type Props = {
  action: PendingActionInfo | null;
  onClose: () => void;
  onResolved?: (result: { decision: "approved" | "rejected"; data?: unknown }) => void;
};

export function ConfirmModal({ action, onClose, onResolved }: Props) {
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!action) return;
    setError(null);
    const update = () => {
      const diff = Math.max(0, Math.floor((new Date(action.expires_at).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [action]);

  if (!action) return null;

  const isWebOrigin = action.surface === "web";
  const expired = secondsLeft <= 0;

  const handleDecision = async (decision: "approve" | "reject") => {
    setBusy(true);
    setError(null);
    try {
      const res = decision === "approve"
        ? await confirmAction(action.action_id)
        : await rejectAction(action.action_id);
      onResolved?.({ decision: decision === "approve" ? "approved" : "rejected", data: res.data });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gagal memproses konfirmasi");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Konfirmasi Aksi"
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.65)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 60,
        padding: "1rem",
      }}
    >
      <div style={{ background: "#111827", border: "1px solid #374151", borderRadius: 10, maxWidth: 460, width: "100%", padding: "1.25rem" }}>
        <h3 style={{ marginTop: 0 }}>Konfirmasi Aksi ({action.kind})</h3>
        <p style={{ color: "#d1d5db", lineHeight: 1.5 }}>{action.summary}</p>
        <p style={{ fontSize: "0.85rem", color: expired ? "#f87171" : "#9ca3af" }}>
          {expired ? "Kedaluwarsa — aksi dibatalkan otomatis." : `Kedaluwarsa dalam ${secondsLeft} detik`}
        </p>
        {!isWebOrigin && (
          <p style={{ fontSize: "0.85rem", color: "#fbbf24" }}>
            Aksi ini berasal dari {action.surface} dan hanya bisa dikonfirmasi di permukaan asal.
          </p>
        )}
        {error && <p style={{ fontSize: "0.85rem", color: "#f87171" }}>{error}</p>}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem", marginTop: "1rem" }}>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            style={{ padding: "0.45rem 0.9rem", borderRadius: 6, border: "1px solid #374151", background: "#1f2937", color: "#e5e7eb", cursor: "pointer" }}
          >
            Tutup
          </button>
          <button
            type="button"
            disabled={busy || !isWebOrigin || expired}
            onClick={() => handleDecision("reject")}
            style={{ padding: "0.45rem 0.9rem", borderRadius: 6, border: "1px solid #7f1d1d", background: "#991b1b", color: "#fff", cursor: "pointer" }}
          >
            Tolak
          </button>
          <button
            type="button"
            disabled={busy || !isWebOrigin || expired}
            onClick={() => handleDecision("approve")}
            style={{ padding: "0.45rem 0.9rem", borderRadius: 6, border: "1px solid #065f46", background: "#059669", color: "#fff", cursor: "pointer" }}
          >
            Setujui
          </button>
        </div>
      </div>
    </div>
  );
}
