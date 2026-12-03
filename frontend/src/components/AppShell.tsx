"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import React, { useState } from "react";
import { useTelemetry } from "@/context/TelemetryContext";

const NAV_ITEMS = [
  { href: "/", label: "Workspace" },
  { href: "/team", label: "Team & Skills" },
  { href: "/memory", label: "Memory" },
  { href: "/usage", label: "API & Usage" },
  { href: "/system", label: "System & MCP" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    health,
    bridgeReachable,
    gatewayUp,
    syncthingUp,
    readOnly,
    mode,
    setMode,
    sessionTokens,
    sessions,
    activeSessionId,
    setActiveSessionId,
    createSession,
  } = useTelemetry();

  const [leftOpen, setLeftOpen] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);

  const pageTitle = NAV_ITEMS.find((n) => n.href === pathname)?.label || "Workspace";

  const statusBadge = !bridgeReachable
    ? { text: "Bridge Offline", bg: "#7f1d1d", fg: "#fecaca" }
    : !gatewayUp
      ? { text: "Gateway Down", bg: "#78350f", fg: "#fde68a" }
      : {
          text: health ? `VPS OK · ${health.ram.used_mb}/${health.ram.total_mb} MB` : "VPS OK",
          bg: "#064e3b",
          fg: "#a7f3d0",
        };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", background: "#0b0f17", color: "#e5e7eb" }}>
      {/* Top Telemetry Bar */}
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0.75rem 1rem",
          borderBottom: "1px solid #1f2937",
          background: "#111827",
          position: "sticky",
          top: 0,
          zIndex: 30,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <button
            type="button"
            aria-label="Buka menu navigasi"
            onClick={() => setLeftOpen((v) => !v)}
            style={{ background: "#1f2937", color: "#f9fafb", border: "1px solid #374151", borderRadius: 6, padding: "0.35rem 0.65rem", cursor: "pointer" }}
          >
            ☰
          </button>
          <strong style={{ fontSize: "1rem" }}>{pageTitle}</strong>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setMode(mode === "fast" ? "deep" : "fast")}
            style={{
              background: mode === "deep" ? "#312e81" : "#1f2937",
              color: "#e0e7ff",
              border: "1px solid #4338ca",
              borderRadius: 999,
              padding: "0.25rem 0.7rem",
              fontSize: "0.8rem",
              cursor: "pointer",
            }}
          >
            Mode: {mode === "fast" ? "Fast" : "Deep"}
          </button>

          <span style={{ fontSize: "0.8rem", color: "#9ca3af" }}>
            Token Sesi: {sessionTokens.input} / {sessionTokens.output}
          </span>

          <span
            style={{
              background: statusBadge.bg,
              color: statusBadge.fg,
              padding: "0.25rem 0.65rem",
              borderRadius: 999,
              fontSize: "0.8rem",
              fontWeight: 600,
            }}
          >
            {statusBadge.text}
          </span>

          <button
            type="button"
            aria-label="Buka daftar sesi"
            onClick={() => setRightOpen((v) => !v)}
            style={{ background: "#1f2937", color: "#f9fafb", border: "1px solid #374151", borderRadius: 6, padding: "0.35rem 0.65rem", cursor: "pointer" }}
          >
            Sesi ☰
          </button>
        </div>
      </header>

      {/* StatusBanner (D-05) */}
      {!bridgeReachable && (
        <div role="alert" style={{ background: "#7f1d1d", color: "#fee2e2", padding: "0.6rem 1rem", fontWeight: 500 }}>
          Bridge tidak terjangkau — semua tombol tulis dinonaktifkan (mode read-only).
        </div>
      )}
      {bridgeReachable && !gatewayUp && (
        <div role="alert" style={{ background: "#78350f", color: "#fef3c7", padding: "0.6rem 1rem", fontWeight: 500 }}>
          Gateway down — chat dan tombol tulis dinonaktifkan; halaman baca tetap jalan.
        </div>
      )}
      {bridgeReachable && gatewayUp && !syncthingUp && pathname === "/memory" && (
        <div role="alert" style={{ background: "#78350f", color: "#fef3c7", padding: "0.6rem 1rem", fontWeight: 500 }}>
          Syncthing down — editor vault dalam mode read-only.
        </div>
      )}

      {/* Left Navigation Overlay */}
      {leftOpen && (
        <aside
          style={{
            position: "fixed",
            top: 54,
            left: 0,
            bottom: 0,
            width: 240,
            background: "#111827",
            borderRight: "1px solid #1f2937",
            padding: "1rem",
            zIndex: 40,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.75rem" }}>
            <span style={{ fontSize: "0.85rem", color: "#9ca3af" }}>Navigasi</span>
            <button type="button" onClick={() => setLeftOpen(false)} style={{ background: "none", border: "none", color: "#9ca3af", cursor: "pointer" }}>✕</button>
          </div>
          <nav style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setLeftOpen(false)}
                style={{
                  padding: "0.5rem 0.75rem",
                  borderRadius: 6,
                  textDecoration: "none",
                  background: pathname === item.href ? "#1f2937" : "transparent",
                  color: pathname === item.href ? "#f9fafb" : "#d1d5db",
                }}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </aside>
      )}

      {/* Right Sessions Overlay */}
      {rightOpen && (
        <aside
          style={{
            position: "fixed",
            top: 54,
            right: 0,
            bottom: 0,
            width: 280,
            background: "#111827",
            borderLeft: "1px solid #1f2937",
            padding: "1rem",
            zIndex: 40,
            overflowY: "auto",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
            <span style={{ fontSize: "0.85rem", color: "#9ca3af" }}>Sesi Chat</span>
            <button type="button" onClick={() => setRightOpen(false)} style={{ background: "none", border: "none", color: "#9ca3af", cursor: "pointer" }}>✕</button>
          </div>
          <button
            type="button"
            disabled={readOnly}
            onClick={() => createSession("Sesi Baru")}
            style={{
              width: "100%",
              padding: "0.5rem",
              marginBottom: "0.75rem",
              borderRadius: 6,
              border: "1px solid #374151",
              background: readOnly ? "#1f2937" : "#2563eb",
              color: readOnly ? "#6b7280" : "#ffffff",
              cursor: readOnly ? "not-allowed" : "pointer",
            }}
          >
            + New Session
          </button>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
            {sessions.map((s) => (
              <button
                key={s.session_id}
                type="button"
                onClick={() => {
                  setActiveSessionId(s.session_id);
                  setRightOpen(false);
                }}
                style={{
                  textAlign: "left",
                  padding: "0.5rem 0.65rem",
                  borderRadius: 6,
                  border: "1px solid #1f2937",
                  background: activeSessionId === s.session_id ? "#1f2937" : "transparent",
                  color: "#e5e7eb",
                  cursor: "pointer",
                }}
              >
                <div style={{ fontSize: "0.85rem", fontWeight: 500 }}>{s.title}</div>
                <div style={{ fontSize: "0.72rem", color: "#9ca3af" }}>{s.session_id}</div>
              </button>
            ))}
          </div>
        </aside>
      )}

      <main style={{ flex: 1, padding: "1.25rem" }}>{children}</main>
    </div>
  );
}
