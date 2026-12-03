"use client";

import Link from "next/link";
import React, { useCallback, useEffect, useState } from "react";
import { ConflictDialog } from "@/components/ConflictDialog";
import { useTelemetry } from "@/context/TelemetryContext";
import { apiRequest, ETagConflictError } from "@/lib/apiClient";

type McpPerm = { name: string; mode: "ro" | "rw" };

type Agent = {
  id: string;
  is_lead: boolean;
  name: string;
  handle: string;
  role: string;
  avatar_url?: string;
  model: string;
  thinking_mode: boolean;
  persona_prompt: string;
  allowed_tools: string[];
  allowed_mcps: McpPerm[];
  routing_keywords: string[];
  invoked_by: string[];
  dm_allowed: boolean;
};

type SkillItem = { slug: string; enabled: boolean };

export default function TeamAndSkillsPage() {
  const { readOnly } = useTelemetry();

  const [agents, setAgents] = useState<Agent[]>([]);
  const [agentsEtag, setAgentsEtag] = useState<string | null>(null);
  const [skills, setSkills] = useState<SkillItem[]>([]);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState("");
  const [formHandle, setFormHandle] = useState("");
  const [formRole, setFormRole] = useState("");
  const [formModel, setFormModel] = useState("default");
  const [formThinking, setFormThinking] = useState(false);
  const [formPersona, setFormPersona] = useState("");
  const [formTools, setFormTools] = useState("");
  const [formMcps, setFormMcps] = useState("");
  const [formKeywords, setFormKeywords] = useState("");
  const [formInvoked, setFormInvoked] = useState<string[]>(["lead", "user"]);
  const [formDm, setFormDm] = useState(true);

  const [conflict, setConflict] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [aRes, sRes] = await Promise.all([
        apiRequest<{ agents: Agent[] }>("/api/agents"),
        apiRequest<{ skills: SkillItem[] }>("/api/skills"),
      ]);
      setAgents(aRes.data.agents || []);
      setAgentsEtag(aRes.etag);
      setSkills(sRes.data.skills || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gagal memuat data team & skills");
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const resetForm = () => {
    setEditingId(null);
    setFormName("");
    setFormHandle("");
    setFormRole("");
    setFormModel("default");
    setFormThinking(false);
    setFormPersona("");
    setFormTools("");
    setFormMcps("");
    setFormKeywords("");
    setFormInvoked(["lead", "user"]);
    setFormDm(true);
  };

  const startEdit = (a: Agent) => {
    setEditingId(a.id);
    setFormName(a.name);
    setFormHandle(a.handle);
    setFormRole(a.role);
    setFormModel(a.model || "default");
    setFormThinking(Boolean(a.thinking_mode));
    setFormPersona(a.persona_prompt || "");
    setFormTools((a.allowed_tools || []).join(", "));
    setFormMcps((a.allowed_mcps || []).map((m) => `${m.name}:${m.mode}`).join(", "));
    setFormKeywords((a.routing_keywords || []).join(", "));
    setFormInvoked(a.invoked_by || ["lead", "user"]);
    setFormDm(Boolean(a.dm_allowed));
  };

  const parseMcps = (raw: string): McpPerm[] =>
    raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((item) => {
        const [name, mode] = item.split(":").map((x) => x.trim());
        return { name, mode: mode === "ro" ? "ro" : "rw" };
      });

  const handleSaveAgent = async (overrideEtag?: string | null) => {
    if (!formName.trim()) {
      setError("Nama agent wajib diisi.");
      return;
    }
    setError(null);
    setNotice(null);
    const payload = {
      name: formName.trim(),
      handle: formHandle.trim() || undefined,
      role: formRole.trim() || "Custom Agent",
      model: formModel.trim() || "default",
      thinking_mode: formThinking,
      persona_prompt: formPersona,
      allowed_tools: formTools.split(",").map((s) => s.trim()).filter(Boolean),
      allowed_mcps: parseMcps(formMcps),
      routing_keywords: formKeywords.split(",").map((s) => s.trim()).filter(Boolean),
      invoked_by: formInvoked,
      dm_allowed: formDm,
    };

    try {
      if (editingId) {
        const res = await apiRequest(`/api/agents/${encodeURIComponent(editingId)}`, {
          method: "PUT",
          ifMatch: overrideEtag ?? agentsEtag,
          body: payload,
        });
        setAgentsEtag(res.etag);
        setNotice("Agent diperbarui & blok ROSTER SOUL.md disinkronkan.");
      } else {
        const res = await apiRequest("/api/agents", { method: "POST", body: payload });
        setAgentsEtag(res.etag);
        setNotice("Agent baru ditambahkan & blok ROSTER SOUL.md disinkronkan.");
      }
      resetForm();
      await loadAll();
    } catch (err: unknown) {
      if (err instanceof ETagConflictError) {
        setConflict(true);
      } else {
        setError(err instanceof Error ? err.message : "Gagal menyimpan agent");
      }
    }
  };

  const handleDeleteAgent = async (a: Agent) => {
    if (a.is_lead || readOnly) return;
    setError(null);
    setNotice(null);
    try {
      const res = await apiRequest(`/api/agents/${encodeURIComponent(a.id)}`, {
        method: "DELETE",
        ifMatch: agentsEtag,
      });
      setAgentsEtag(res.etag);
      setNotice(`Agent ${a.name} dihapus.`);
      await loadAll();
    } catch (err: unknown) {
      if (err instanceof ETagConflictError) setConflict(true);
      else setError(err instanceof Error ? err.message : "Gagal menghapus agent");
    }
  };

  const handleAvatarUpload = async (agentId: string, file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    try {
      await apiRequest(`/api/agents/${encodeURIComponent(agentId)}/avatar`, { method: "POST", body: fd });
      setNotice("Foto profil diupload.");
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gagal upload avatar");
    }
  };

  const handleImportSkill = async (file: File) => {
    setError(null);
    setNotice(null);
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await apiRequest<{ slug: string; enabled: boolean }>("/api/skills/import", { method: "POST", body: fd });
      setNotice(`Skill ${res.data.slug} diimpor (default OFF).`);
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gagal import skill");
    }
  };

  const handleToggleSkill = async (slug: string) => {
    try {
      await apiRequest(`/api/skills/${encodeURIComponent(slug)}/toggle`, { method: "POST" });
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gagal toggle skill");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem", maxWidth: 1050 }}>
      {notice && <div style={{ background: "#064e3b", color: "#a7f3d0", padding: "0.6rem 0.9rem", borderRadius: 6 }}>{notice}</div>}
      {error && <div style={{ background: "#7f1d1d", color: "#fecaca", padding: "0.6rem 0.9rem", borderRadius: 6 }}>{error}</div>}

      {/* Employee Studio */}
      <section style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 8, padding: "1rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
          <h2 style={{ margin: 0, fontSize: "1.1rem" }}>Employee Studio</h2>
          <button
            type="button"
            disabled={readOnly}
            onClick={resetForm}
            style={{ padding: "0.4rem 0.75rem", borderRadius: 6, border: "1px solid #374151", background: "#2563eb", color: "#fff", cursor: "pointer" }}
          >
            + New
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "0.75rem", marginBottom: "1rem" }}>
          {agents.map((a) => (
            <div key={a.id} style={{ border: "1px solid #374151", borderRadius: 8, padding: "0.75rem", background: "#0b0f17" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong>{a.name}</strong>
                <span style={{ fontSize: "0.75rem", color: "#9ca3af" }}>{a.handle}</span>
              </div>
              <div style={{ fontSize: "0.8rem", color: "#9ca3af", margin: "0.25rem 0" }}>
                {a.role} · model: <code>{a.model}</code>
              </div>
              <div style={{ fontSize: "0.76rem", color: "#9ca3af", marginBottom: "0.5rem" }}>
                Keywords: {(a.routing_keywords || []).join(", ") || "-"}
              </div>
              <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", alignItems: "center" }}>
                <button
                  type="button"
                  disabled={readOnly}
                  onClick={() => startEdit(a)}
                  style={{ padding: "0.25rem 0.6rem", borderRadius: 5, border: "1px solid #374151", background: "#1f2937", color: "#e5e7eb", cursor: "pointer", fontSize: "0.78rem" }}
                >
                  Edit
                </button>
                {a.dm_allowed && (
                  <Link
                    href={`/?dm=${encodeURIComponent(a.id)}`}
                    style={{ padding: "0.25rem 0.6rem", borderRadius: 5, border: "1px solid #1d4ed8", color: "#93c5fd", textDecoration: "none", fontSize: "0.78rem" }}
                  >
                    DM →
                  </Link>
                )}
                <label style={{ fontSize: "0.75rem", color: "#9ca3af", cursor: readOnly ? "not-allowed" : "pointer" }}>
                  PP
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={readOnly}
                    style={{ display: "none" }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleAvatarUpload(a.id, f);
                    }}
                  />
                </label>
                {!a.is_lead && (
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() => handleDeleteAgent(a)}
                    style={{ padding: "0.25rem 0.6rem", borderRadius: 5, border: "1px solid #7f1d1d", background: "#991b1b", color: "#fff", cursor: "pointer", fontSize: "0.78rem" }}
                  >
                    Hapus
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Agent Editor Form */}
        <div style={{ borderTop: "1px solid #1f2937", paddingTop: "0.9rem", display: "grid", gap: "0.5rem" }}>
          <h3 style={{ margin: 0, fontSize: "0.95rem" }}>{editingId ? `Edit Agent (${editingId})` : "Tambah Agent Baru"}</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.5rem" }}>
            <input placeholder="Nama" value={formName} onChange={(e) => setFormName(e.target.value)} style={{ padding: "0.45rem", background: "#0b0f17", color: "#e5e7eb", border: "1px solid #374151", borderRadius: 6 }} />
            <input placeholder="@Handle" value={formHandle} onChange={(e) => setFormHandle(e.target.value)} style={{ padding: "0.45rem", background: "#0b0f17", color: "#e5e7eb", border: "1px solid #374151", borderRadius: 6 }} />
            <input placeholder="Role" value={formRole} onChange={(e) => setFormRole(e.target.value)} style={{ padding: "0.45rem", background: "#0b0f17", color: "#e5e7eb", border: "1px solid #374151", borderRadius: 6 }} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.5rem" }}>
            <input placeholder="Model alias (default/escalation)" value={formModel} onChange={(e) => setFormModel(e.target.value)} style={{ padding: "0.45rem", background: "#0b0f17", color: "#e5e7eb", border: "1px solid #374151", borderRadius: 6 }} />
            <input placeholder="Tools (koma)" value={formTools} onChange={(e) => setFormTools(e.target.value)} style={{ padding: "0.45rem", background: "#0b0f17", color: "#e5e7eb", border: "1px solid #374151", borderRadius: 6 }} />
            <input placeholder="MCPs (mis. github:rw, fetch:ro)" value={formMcps} onChange={(e) => setFormMcps(e.target.value)} style={{ padding: "0.45rem", background: "#0b0f17", color: "#e5e7eb", border: "1px solid #374151", borderRadius: 6 }} />
          </div>
          <input placeholder="routing_keywords (pisahkan koma, mis: riset, jurnal)" value={formKeywords} onChange={(e) => setFormKeywords(e.target.value)} style={{ padding: "0.45rem", background: "#0b0f17", color: "#e5e7eb", border: "1px solid #374151", borderRadius: 6 }} />
          <textarea rows={3} placeholder="Persona prompt" value={formPersona} onChange={(e) => setFormPersona(e.target.value)} style={{ padding: "0.45rem", background: "#0b0f17", color: "#e5e7eb", border: "1px solid #374151", borderRadius: 6 }} />
          <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", fontSize: "0.85rem" }}>
            <label><input type="checkbox" checked={formThinking} onChange={(e) => setFormThinking(e.target.checked)} /> Thinking</label>
            <label><input type="checkbox" checked={formDm} onChange={(e) => setFormDm(e.target.checked)} /> DM Allowed</label>
            {(["user", "lead", "scheduler"] as const).map((src) => (
              <label key={src}>
                <input
                  type="checkbox"
                  checked={formInvoked.includes(src)}
                  onChange={(e) =>
                    setFormInvoked((prev) =>
                      e.target.checked ? [...new Set([...prev, src])] : prev.filter((x) => x !== src),
                    )
                  }
                />{" "}
                invoked_by: {src}
              </label>
            ))}
          </div>
          <div>
            <button
              type="button"
              disabled={readOnly}
              onClick={() => handleSaveAgent()}
              style={{
                padding: "0.5rem 1rem",
                borderRadius: 6,
                border: "1px solid #374151",
                background: readOnly ? "#1f2937" : "#059669",
                color: readOnly ? "#6b7280" : "#ffffff",
                cursor: readOnly ? "not-allowed" : "pointer",
              }}
            >
              Save &amp; Sync
            </button>
          </div>
        </div>
      </section>

      {/* Skill Manager */}
      <section style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 8, padding: "1rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
          <h2 style={{ margin: 0, fontSize: "1.1rem" }}>Skill Manager</h2>
          <a
            href="/api/skills/export-all"
            style={{ padding: "0.35rem 0.75rem", borderRadius: 6, border: "1px solid #374151", background: "#1f2937", color: "#e5e7eb", textDecoration: "none", fontSize: "0.82rem" }}
          >
            Export All .zip
          </a>
        </div>

        <div style={{ marginBottom: "0.9rem" }}>
          <label style={{ display: "inline-block", padding: "0.45rem 0.85rem", borderRadius: 6, border: "1px dashed #4b5563", cursor: readOnly ? "not-allowed" : "pointer", fontSize: "0.84rem" }}>
            Import Skill (.zip)
            <input
              type="file"
              accept=".zip"
              disabled={readOnly}
              style={{ display: "none" }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImportSkill(f);
              }}
            />
          </label>
        </div>

        <div style={{ display: "grid", gap: "0.45rem" }}>
          {skills.map((s) => (
            <div key={s.slug} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.45rem 0.75rem", background: "#0b0f17", border: "1px solid #1f2937", borderRadius: 6 }}>
              <span><code>{s.slug}</code> — {s.enabled ? "ON" : "OFF"}</span>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button
                  type="button"
                  disabled={readOnly}
                  onClick={() => handleToggleSkill(s.slug)}
                  style={{ padding: "0.25rem 0.6rem", borderRadius: 5, border: "1px solid #374151", background: s.enabled ? "#059669" : "#374151", color: "#fff", cursor: "pointer", fontSize: "0.78rem" }}
                >
                  {s.enabled ? "ON" : "OFF"}
                </button>
                <a
                  href={`/api/skills/${encodeURIComponent(s.slug)}/export`}
                  style={{ padding: "0.25rem 0.6rem", borderRadius: 5, border: "1px solid #374151", background: "#1f2937", color: "#e5e7eb", textDecoration: "none", fontSize: "0.78rem" }}
                >
                  Export .zip
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      <ConflictDialog
        open={conflict}
        fileName="ui-teams.json"
        localContent={`Agent: ${formName}`}
        onClose={() => setConflict(false)}
        onReloadLatest={async () => {
          setConflict(false);
          await loadAll();
        }}
        onForceOverwrite={async () => {
          setConflict(false);
          const latest = await apiRequest("/api/agents");
          setAgentsEtag(latest.etag);
          await handleSaveAgent(latest.etag);
        }}
      />
    </div>
  );
}
