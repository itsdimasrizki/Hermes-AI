"use client";

import React, { useState } from "react";

type Props = {
  open: boolean;
  fileName: string;
  localContent: string;
  latestContent?: string;
  onReloadLatest: () => void;
  onForceOverwrite: () => void;
  onClose: () => void;
};

export function ConflictDialog({
  open,
  fileName,
  localContent,
  latestContent = "",
  onReloadLatest,
  onForceOverwrite,
  onClose,
}: Props) {
  const [showDiff, setShowDiff] = useState(false);
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Konflik Versi File"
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
      <div style={{ background: "#111827", border: "1px solid #b45309", borderRadius: 10, maxWidth: 640, width: "100%", padding: "1.25rem" }}>
        <h3 style={{ marginTop: 0, color: "#fbbf24" }}>Konflik Edit (409) — {fileName}</h3>
        <p style={{ color: "#d1d5db" }}>
          File ini sudah diubah oleh tab atau proses lain sejak terakhir kali dimuat.
        </p>

        {showDiff && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", marginBottom: "1rem" }}>
            <div>
              <div style={{ fontSize: "0.78rem", color: "#9ca3af", marginBottom: 4 }}>Versi Lokal Anda</div>
              <pre style={{ background: "#0b0f17", padding: "0.6rem", borderRadius: 6, maxHeight: 200, overflow: "auto", fontSize: "0.75rem" }}>
                {localContent}
              </pre>
            </div>
            <div>
              <div style={{ fontSize: "0.78rem", color: "#9ca3af", marginBottom: 4 }}>Versi Terbaru di Server</div>
              <pre style={{ background: "#0b0f17", padding: "0.6rem", borderRadius: 6, maxHeight: 200, overflow: "auto", fontSize: "0.75rem" }}>
                {latestContent || "(Klik Muat Ulang untuk mengambil versi server)"}
              </pre>
            </div>
          </div>
        )}

        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "flex-end", gap: "0.5rem" }}>
          <button
            type="button"
            onClick={onClose}
            style={{ padding: "0.45rem 0.85rem", borderRadius: 6, border: "1px solid #374151", background: "#1f2937", color: "#e5e7eb", cursor: "pointer" }}
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => setShowDiff((v) => !v)}
            style={{ padding: "0.45rem 0.85rem", borderRadius: 6, border: "1px solid #374151", background: "#1f2937", color: "#e5e7eb", cursor: "pointer" }}
          >
            {showDiff ? "Sembunyikan Selisih" : "Lihat Selisih"}
          </button>
          <button
            type="button"
            onClick={onReloadLatest}
            style={{ padding: "0.45rem 0.85rem", borderRadius: 6, border: "1px solid #1d4ed8", background: "#2563eb", color: "#fff", cursor: "pointer" }}
          >
            Muat Ulang Versi Terbaru
          </button>
          {!confirmOverwrite ? (
            <button
              type="button"
              onClick={() => setConfirmOverwrite(true)}
              style={{ padding: "0.45rem 0.85rem", borderRadius: 6, border: "1px solid #7f1d1d", background: "#991b1b", color: "#fff", cursor: "pointer" }}
            >
              Timpa...
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setConfirmOverwrite(false);
                onForceOverwrite();
              }}
              style={{ padding: "0.45rem 0.85rem", borderRadius: 6, border: "1px solid #ef4444", background: "#dc2626", color: "#fff", cursor: "pointer", fontWeight: 600 }}
            >
              Konfirmasi Timpa
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
