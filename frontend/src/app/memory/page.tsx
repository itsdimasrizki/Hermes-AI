"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ConflictDialog } from "@/components/ConflictDialog";
import { useTelemetry } from "@/context/TelemetryContext";
import { apiRequest, ETagConflictError } from "@/lib/apiClient";

type TreeNode = {
  name: string;
  path: string;
  type: "dir" | "file";
  is_sync_conflict?: boolean;
  children?: TreeNode[];
};

type CalendarDay = {
  date: string;
  name: string;
  path: string;
  is_sync_conflict?: boolean;
};

type GraphData = {
  nodes: { id: string; title: string; tags: string[] }[];
  links: { source: string; target: string }[];
};

export default function MemoryPage() {
  const { vaultReadOnly } = useTelemetry();

  const [mode, setMode] = useState<"calendar" | "tree" | "graph">("tree");
  const [search, setSearch] = useState("");
  const [tree, setTree] = useState<TreeNode[]>([]);
  const [days, setDays] = useState<CalendarDay[]>([]);
  const [graph, setGraph] = useState<GraphData>({ nodes: [], links: [] });

  const [activePath, setActivePath] = useState<string>("");
  const [content, setContent] = useState<string>("");
  const [etag, setEtag] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const [newPath, setNewPath] = useState("");

  const [conflict, setConflict] = useState<{ local: string; latest: string; latestEtag: string | null } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadModeData = useCallback(async (m: "calendar" | "tree" | "graph") => {
    try {
      if (m === "tree") {
        const res = await apiRequest<{ items: TreeNode[] }>("/api/memory?mode=tree");
        setTree(res.data.items || []);
      } else if (m === "calendar") {
        const res = await apiRequest<{ days: CalendarDay[] }>("/api/memory?mode=calendar");
        setDays(res.data.days || []);
      } else {
        const res = await apiRequest<GraphData>("/api/memory?mode=graph");
        setGraph(res.data || { nodes: [], links: [] });
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gagal memuat data vault");
    }
  }, []);

  useEffect(() => {
    loadModeData(mode);
  }, [mode, loadModeData]);

  const openFile = async (relPath: string) => {
    setError(null);
    setNotice(null);
    try {
      const res = await apiRequest<{ path: string; content: string }>(`/api/memory/file?path=${encodeURIComponent(relPath)}`);
      setActivePath(res.data.path);
      setContent(res.data.content);
      setEtag(res.etag);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gagal membuka catatan");
    }
  };

  const handleSave = async (overrideEtag?: string | null) => {
    const target = activePath || newPath.trim();
    if (!target) {
      setError("Pilih atau masukkan path catatan terlebih dahulu.");
      return;
    }
    setError(null);
    setNotice(null);
    try {
      const res = await apiRequest<{ path: string }>(`/api/memory/file?path=${encodeURIComponent(target)}`, {
        method: "PUT",
        ifMatch: overrideEtag ?? etag,
        body: { content },
      });
      setActivePath(res.data.path);
      setEtag(res.etag);
      setNotice(`Catatan ${res.data.path} tersimpan.`);
      await loadModeData(mode);
    } catch (err: unknown) {
      if (err instanceof ETagConflictError) {
        const latest = await apiRequest<{ content: string }>(`/api/memory/file?path=${encodeURIComponent(target)}`).catch(() => null);
        setConflict({
          local: content,
          latest: latest?.data.content || "",
          latestEtag: latest?.etag || null,
        });
      } else {
        setError(err instanceof Error ? err.message : "Gagal menyimpan catatan");
      }
    }
  };

  const handleDelete = async () => {
    if (!activePath || vaultReadOnly) return;
    setError(null);
    setNotice(null);
    try {
      await apiRequest(`/api/memory/file?path=${encodeURIComponent(activePath)}`, {
        method: "DELETE",
        ifMatch: etag,
      });
      setNotice(`Catatan ${activePath} dihapus.`);
      setActivePath("");
      setContent("");
      setEtag(null);
      await loadModeData(mode);
    } catch (err: unknown) {
      if (err instanceof ETagConflictError) {
        const latest = await apiRequest<{ content: string }>(`/api/memory/file?path=${encodeURIComponent(activePath)}`).catch(() => null);
        setConflict({ local: content, latest: latest?.data.content || "", latestEtag: latest?.etag || null });
      } else {
        setError(err instanceof Error ? err.message : "Gagal menghapus catatan");
      }
    }
  };

  // Client-side graph layout calculation (U-08: not computed on VPS)
  const graphLayout = useMemo(() => {
    const n = graph.nodes.length;
    const cx = 180;
    const cy = 150;
    const r = 110;
    const pos = new Map<string, { x: number; y: number }>();
    graph.nodes.forEach((node, i) => {
      const angle = (2 * Math.PI * i) / Math.max(1, n);
      pos.set(node.id, {
        x: cx + r * Math.cos(angle),
        y: cy + r * Math.sin(angle),
      });
    });
    return pos;
  }, [graph.nodes]);

  const renderTree = (nodes: TreeNode[], depth = 0): React.ReactNode =>
    nodes.map((node) => {
      if (node.type === "dir") {
        return (
          <div key={node.path} style={{ paddingLeft: depth * 12 }}>
            <div style={{ fontSize: "0.82rem", color: "#9ca3af", padding: "0.2rem 0" }}>📁 {node.name}</div>
            {node.children && renderTree(node.children, depth + 1)}
          </div>
        );
      }
      if (search && !node.path.toLowerCase().includes(search.toLowerCase())) {
        return null;
      }
      return (
        <div key={node.path} style={{ paddingLeft: depth * 12 }}>
          <button
            type="button"
            onClick={() => openFile(node.path)}
            style={{
              width: "100%",
              textAlign: "left",
              padding: "0.25rem 0.4rem",
              borderRadius: 4,
              border: "none",
              background: activePath === node.path ? "#1f2937" : "transparent",
              color: node.is_sync_conflict ? "#fbbf24" : "#e5e7eb",
              cursor: "pointer",
              fontSize: "0.82rem",
            }}
          >
            📄 {node.name}{" "}
            {node.is_sync_conflict && (
              <span style={{ background: "#78350f", color: "#fde68a", padding: "0.05rem 0.35rem", borderRadius: 4, fontSize: "0.7rem", fontWeight: 600 }}>
                CONFLICT
              </span>
            )}
          </button>
        </div>
      );
    });

  return (
    <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: "1rem", alignItems: "start" }}>
      {/* Left Panel */}
      <aside style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 8, padding: "0.9rem" }}>
        <div style={{ display: "flex", gap: "0.35rem", marginBottom: "0.75rem" }}>
          {(["calendar", "tree", "graph"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              style={{
                flex: 1,
                padding: "0.35rem",
                borderRadius: 6,
                border: "1px solid #374151",
                background: mode === m ? "#2563eb" : "#1f2937",
                color: "#fff",
                cursor: "pointer",
                fontSize: "0.78rem",
                textTransform: "capitalize",
              }}
            >
              {m}
            </button>
          ))}
        </div>

        {mode === "tree" && (
          <>
            <input
              type="text"
              placeholder="Cari catatan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: "100%", marginBottom: "0.6rem", padding: "0.4rem", background: "#0b0f17", color: "#e5e7eb", border: "1px solid #374151", borderRadius: 6, boxSizing: "border-box" }}
            />
            <div style={{ maxHeight: 420, overflowY: "auto" }}>{renderTree(tree)}</div>
          </>
        )}

        {mode === "calendar" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
            {days.length === 0 ? (
              <p style={{ color: "#9ca3af", fontSize: "0.82rem" }}>Belum ada catatan harian di 01-Daily.</p>
            ) : (
              days.map((d) => (
                <button
                  key={d.path}
                  type="button"
                  onClick={() => openFile(d.path)}
                  style={{ textAlign: "left", padding: "0.4rem 0.5rem", borderRadius: 6, border: "1px solid #1f2937", background: activePath === d.path ? "#1f2937" : "#0b0f17", color: "#e5e7eb", cursor: "pointer", fontSize: "0.82rem" }}
                >
                  {d.date} — {d.name} {d.is_sync_conflict && "[CONFLICT]"}
                </button>
              ))
            )}
          </div>
        )}

        {mode === "graph" && (
          <div>
            <div style={{ fontSize: "0.75rem", color: "#9ca3af", marginBottom: 4 }}>
              Client-side Graph ({graph.nodes.length} nodes, {graph.links.length} links)
            </div>
            <svg width="100%" viewBox="0 0 360 300" style={{ background: "#0b0f17", borderRadius: 6, border: "1px solid #1f2937" }}>
              {graph.links.map((lk, idx) => {
                const s = graphLayout.get(lk.source);
                const t = graphLayout.get(lk.target);
                if (!s || !t) return null;
                return <line key={idx} x1={s.x} y1={s.y} x2={t.x} y2={t.y} stroke="#4b5563" strokeWidth={1.2} />;
              })}
              {graph.nodes.map((nd) => {
                const p = graphLayout.get(nd.id);
                if (!p) return null;
                return (
                  <g key={nd.id} style={{ cursor: "pointer" }} onClick={() => openFile(nd.id)}>
                    <circle cx={p.x} cy={p.y} r={8} fill={activePath === nd.id ? "#3b82f6" : "#10b981"} />
                    <text x={p.x + 11} y={p.y + 4} fill="#e5e7eb" fontSize="10">{nd.title}</text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </aside>

      {/* Right Editor */}
      <section style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 8, padding: "1rem" }}>
        {notice && <div style={{ background: "#064e3b", color: "#a7f3d0", padding: "0.5rem 0.75rem", borderRadius: 6, marginBottom: "0.75rem" }}>{notice}</div>}
        {error && <div style={{ background: "#7f1d1d", color: "#fecaca", padding: "0.5rem 0.75rem", borderRadius: 6, marginBottom: "0.75rem" }}>{error}</div>}

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem", flexWrap: "wrap" }}>
          {activePath ? (
            <strong>{activePath}</strong>
          ) : (
            <input
              type="text"
              placeholder="Path catatan baru (mis. 00-Inbox/catatan.md)"
              value={newPath}
              onChange={(e) => setNewPath(e.target.value)}
              style={{ flex: 1, padding: "0.4rem", background: "#0b0f17", color: "#e5e7eb", border: "1px solid #374151", borderRadius: 6 }}
            />
          )}
          <div style={{ display: "flex", gap: "0.4rem" }}>
            <button
              type="button"
              onClick={() => setPreview((v) => !v)}
              style={{ padding: "0.35rem 0.75rem", borderRadius: 6, border: "1px solid #374151", background: "#1f2937", color: "#e5e7eb", cursor: "pointer", fontSize: "0.82rem" }}
            >
              {preview ? "Edit" : "Preview"}
            </button>
            <button
              type="button"
              disabled={vaultReadOnly}
              onClick={() => handleSave()}
              style={{ padding: "0.35rem 0.75rem", borderRadius: 6, border: "1px solid #374151", background: vaultReadOnly ? "#1f2937" : "#059669", color: vaultReadOnly ? "#6b7280" : "#fff", cursor: vaultReadOnly ? "not-allowed" : "pointer", fontSize: "0.82rem" }}
            >
              Save &amp; Sync
            </button>
            {activePath && (
              <button
                type="button"
                disabled={vaultReadOnly}
                onClick={handleDelete}
                style={{ padding: "0.35rem 0.75rem", borderRadius: 6, border: "1px solid #7f1d1d", background: vaultReadOnly ? "#1f2937" : "#991b1b", color: vaultReadOnly ? "#6b7280" : "#fff", cursor: vaultReadOnly ? "not-allowed" : "pointer", fontSize: "0.82rem" }}
              >
                Hapus
              </button>
            )}
          </div>
        </div>

        {preview ? (
          <pre style={{ background: "#0b0f17", padding: "0.9rem", borderRadius: 6, minHeight: 340, whiteSpace: "pre-wrap", fontFamily: "inherit" }}>
            {content}
          </pre>
        ) : (
          <textarea
            rows={16}
            value={content}
            disabled={vaultReadOnly}
            onChange={(e) => setContent(e.target.value)}
            style={{ width: "100%", padding: "0.6rem", background: "#0b0f17", color: "#e5e7eb", border: "1px solid #374151", borderRadius: 6, fontFamily: "monospace", fontSize: "0.84rem", boxSizing: "border-box" }}
          />
        )}
      </section>

      <ConflictDialog
        open={Boolean(conflict)}
        fileName={activePath || newPath}
        localContent={conflict?.local || ""}
        latestContent={conflict?.latest || ""}
        onClose={() => setConflict(null)}
        onReloadLatest={() => {
          if (!conflict) return;
          setContent(conflict.latest);
          setEtag(conflict.latestEtag);
          setConflict(null);
        }}
        onForceOverwrite={() => {
          if (!conflict) return;
          const latestEtag = conflict.latestEtag;
          setConflict(null);
          handleSave(latestEtag);
        }}
      />
    </div>
  );
}
