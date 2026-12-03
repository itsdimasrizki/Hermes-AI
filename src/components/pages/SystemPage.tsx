'use client';

import React, { useEffect, useState } from 'react';
import {
  Plus,
  Settings,
  KeyRound,
  Link2,
  Send,
  RefreshCw,
  RotateCcw,
  Trash2,
  FileCode2,
  Save,
} from 'lucide-react';
import { useWorkspace } from '@/context/WorkspaceContext';
import { Switch, Modal } from '@/components/ui/Primitives';
import { ConflictDialog } from '@/components/ConflictDialog';
import { apiRequest, ETagConflictError } from '@/lib/apiClient';

export function SystemPage() {
  const {
    state,
    showToast,
    readOnly,
    etags,
    openConfirmModal,
    refreshHealth,
    refreshMcp,
    refreshConfigFiles,
  } = useWorkspace();
  const { system } = state;

  const [oauthUrl, setOauthUrl] = useState('');
  const [addMcpOpen, setAddMcpOpen] = useState(false);
  const [newMcpName, setNewMcpName] = useState('');
  const [newMcpJson, setNewMcpJson] = useState(
    '{\n  "command": "npx",\n  "args": ["-y", "@modelcontextprotocol/server-filesystem", "/home/wortellemez/obsidian-vault"],\n  "lazy": true,\n  "idle_timeout_seconds": 300\n}'
  );
  const [reauthNote, setReauthNote] = useState<string | null>(null);

  const [soulDraft, setSoulDraft] = useState(system.soulManual);
  const [configDraft, setConfigDraft] = useState(system.configYaml);
  const [conflict, setConflict] = useState<{
    target: 'soul' | 'config';
    local: string;
    latest: string;
    latestEtag: string | null;
  } | null>(null);

  useEffect(() => {
    setSoulDraft(system.soulManual);
  }, [system.soulManual]);

  useEffect(() => {
    setConfigDraft(system.configYaml);
  }, [system.configYaml]);

  const ramPct = Math.min(100, Math.round((system.vps.ramUsed / Math.max(1, system.vps.ramTotal)) * 100));
  const swapPct = Math.min(100, Math.round((system.vps.swapUsed / Math.max(1, system.vps.swapTotal)) * 100));
  const diskPct = Math.min(100, Math.round((system.vps.diskUsed / Math.max(1, system.vps.diskTotal)) * 100));

  const handleOAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = oauthUrl.trim();
    if (!url) return;
    try {
      await apiRequest('/api/mcp/oauth/callback', { method: 'POST', body: { url } });
      setOauthUrl('');
      showToast('OAuth callback berhasil diproses');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'OAuth callback gagal');
    }
  };

  const handleSaveMcp = async () => {
    const trimmed = newMcpName.trim();
    if (!trimmed) {
      showToast('Nama MCP wajib diisi');
      return;
    }
    let parsedCfg: Record<string, unknown>;
    try {
      parsedCfg = JSON.parse(newMcpJson);
    } catch {
      showToast('Format JSON config MCP tidak valid');
      return;
    }
    try {
      const res = await apiRequest(`/api/mcp/${encodeURIComponent(trimmed)}/config`, {
        method: 'PUT',
        ifMatch: etags.mcp || etags.config || '*',
        body: { config: parsedCfg },
      });
      setAddMcpOpen(false);
      if (res.pendingAction) {
        openConfirmModal(res.pendingAction, () => refreshMcp());
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan MCP');
    }
  };

  const handleSaveSoul = async (overrideEtag?: string | null) => {
    try {
      await apiRequest('/api/files/soul', {
        method: 'PUT',
        ifMatch: overrideEtag ?? etags.soul,
        body: { manual: soulDraft },
      });
      await refreshConfigFiles();
      showToast('SOUL.md (blok MANUAL) tersimpan');
    } catch (err: unknown) {
      if (err instanceof ETagConflictError) {
        const latest = await apiRequest<{ manual: string }>('/api/files/soul').catch(() => null);
        setConflict({
          target: 'soul',
          local: soulDraft,
          latest: latest?.data.manual || '',
          latestEtag: latest?.etag || null,
        });
      } else {
        showToast(err instanceof Error ? err.message : 'Gagal menyimpan SOUL.md');
      }
    }
  };

  const handleSaveConfig = async (overrideEtag?: string | null) => {
    try {
      const res = await apiRequest('/api/files/config', {
        method: 'PUT',
        ifMatch: overrideEtag ?? etags.config,
        body: { content: configDraft },
      });
      if (res.pendingAction) {
        openConfirmModal(res.pendingAction, () => refreshConfigFiles());
      }
    } catch (err: unknown) {
      if (err instanceof ETagConflictError) {
        const latest = await apiRequest<{ content: string }>('/api/files/config').catch(() => null);
        setConflict({
          target: 'config',
          local: configDraft,
          latest: latest?.data.content || '',
          latestEtag: latest?.etag || null,
        });
      } else {
        showToast(err instanceof Error ? err.message : 'Gagal menyimpan config.yaml');
      }
    }
  };

  return (
    <>
      <div className="grid-2col grid-2col--equal">
        {/* Left Column: MCP Integrations + OAuth Callback Bridge */}
        <div className="col-stack">
          <section className="fluid-sheet">
            <div className="sheet-head">
              <h2 className="sheet-title">MCP Integrations</h2>
              <button
                type="button"
                className="soft-btn soft-btn--ink soft-btn--sm"
                disabled={readOnly}
                onClick={() => {
                  setNewMcpName('');
                  setAddMcpOpen(true);
                }}
              >
                <Plus size={14} strokeWidth={2.2} />
                <span>Add MCP</span>
              </button>
            </div>

            <div className="sheet-body">
              {reauthNote && (
                <div className="tag tag--sky" style={{ marginBottom: 8, display: 'block' }}>
                  {reauthNote}
                </div>
              )}
              {system.mcpIntegrations.length === 0 ? (
                <div className="text-xs text-muted">Belum ada MCP server di config.yaml. Klik Add MCP untuk menambah.</div>
              ) : (
                system.mcpIntegrations.map((mcp) => (
                  <div key={mcp.id} className="mcp-row">
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{mcp.name}</div>
                      <div className="text-xs text-muted">
                        {mcp.transport} · {mcp.status}
                      </div>
                    </div>

                    <div className="flex-row" style={{ gap: 8 }}>
                      <button
                        type="button"
                        className="soft-btn soft-btn--sm"
                        disabled={readOnly}
                        onClick={async () => {
                          try {
                            if (mcp.actionLabel === 'Re-Auth') {
                              const r = await apiRequest<{ state: string; expires_at: string }>(
                                `/api/mcp/${encodeURIComponent(mcp.name)}/reauth`,
                                { method: 'POST' }
                              );
                              setReauthNote(`Re-Auth ${mcp.name}: state=${r.data.state} (exp ${r.data.expires_at})`);
                              showToast(`State OAuth ${mcp.name} dibuat`);
                            } else {
                              const r = await apiRequest<{ config: unknown }>(
                                `/api/mcp/${encodeURIComponent(mcp.name)}/config`
                              );
                              setNewMcpName(mcp.name);
                              setNewMcpJson(JSON.stringify(r.data.config, null, 2));
                              setAddMcpOpen(true);
                            }
                          } catch (err: unknown) {
                            showToast(err instanceof Error ? err.message : 'Gagal membuka MCP');
                          }
                        }}
                      >
                        {mcp.actionLabel === 'Config' ? (
                          <Settings size={13} strokeWidth={1.9} />
                        ) : (
                          <KeyRound size={13} strokeWidth={1.9} />
                        )}
                        <span>{mcp.actionLabel}</span>
                      </button>

                      <Switch
                        checked={mcp.enabled}
                        disabled={readOnly}
                        label={`Toggle MCP ${mcp.name}`}
                        onChange={async (next) => {
                          try {
                            const res = await apiRequest('/api/mcp/toggle', {
                              method: 'POST',
                              body: { name: mcp.name, enabled: next },
                            });
                            if (res.pendingAction) {
                              openConfirmModal(res.pendingAction, () => refreshMcp());
                            }
                          } catch (err: unknown) {
                            showToast(err instanceof Error ? err.message : 'Gagal toggle MCP');
                          }
                        }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="fluid-sheet">
            <div className="sheet-head">
              <h2 className="sheet-title">
                <Link2 size={15} strokeWidth={2} color="var(--coral)" />
                <span>OAuth Callback Bridge</span>
              </h2>
              <span className="tag tag--soft">Anti-Localhost</span>
            </div>

            <form className="sheet-body" onSubmit={handleOAuthSubmit}>
              <input
                type="url"
                className="input mono"
                disabled={readOnly}
                placeholder="Paste localhost callback URL here..."
                value={oauthUrl}
                onChange={(e) => setOauthUrl(e.target.value)}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="soft-btn soft-btn--coral soft-btn--sm" disabled={readOnly || !oauthUrl.trim()}>
                  <Send size={13} strokeWidth={2.1} />
                  <span>Submit Code</span>
                </button>
              </div>
            </form>
          </section>
        </div>

        {/* Right Column: VPS Health + Services + Maintenance Strip */}
        <div className="col-stack">
          <section className="fluid-sheet" style={{ flex: 1 }}>
            <div className="sheet-head">
              <div className="flex-row">
                <h2 className="sheet-title">VPS Health</h2>
                <span className="tag tag--mint mono">{system.vps.hostname}</span>
              </div>
              <button
                type="button"
                className="soft-btn soft-btn--sm"
                onClick={async () => {
                  await refreshHealth();
                  showToast('Metrik VPS diperbarui');
                }}
              >
                <RefreshCw size={13} strokeWidth={2} />
                <span>Refresh</span>
              </button>
            </div>

            <div className="sheet-body">
              <div className="rate-limit-item">
                <div className="flex-between text-xs">
                  <span>
                    RAM <strong className="mono">{system.vps.ramUsed} / {system.vps.ramTotal} MB</strong>
                  </span>
                  <span className="mono text-secondary">{ramPct}%</span>
                </div>
                <div className="bar-track">
                  <div className={`bar-fill ${ramPct > 75 ? 'bar--danger' : 'bar--coral'}`} style={{ width: `${ramPct}%` }} />
                </div>
              </div>

              <div className="rate-limit-item">
                <div className="flex-between text-xs">
                  <span>
                    Swap <strong className="mono">{system.vps.swapUsed} / {system.vps.swapTotal} MB</strong>
                  </span>
                  <span className="mono text-secondary">{swapPct}%</span>
                </div>
                <div className="bar-track">
                  <div className="bar-fill bar--sky" style={{ width: `${swapPct}%` }} />
                </div>
              </div>

              <div className="rate-limit-item">
                <div className="flex-between text-xs">
                  <span>
                    Disk <strong className="mono">{system.vps.diskUsed} / {system.vps.diskTotal} GB</strong>
                  </span>
                  <span className="mono text-secondary">{diskPct}%</span>
                </div>
                <div className="bar-track">
                  <div className="bar-fill bar--mint" style={{ width: `${diskPct}%` }} />
                </div>
              </div>

              <div className="col-stack" style={{ gap: 8, marginTop: 14 }}>
                {system.services.map((svc) => (
                  <div key={svc.id} className="service-row">
                    <div className="flex-row" style={{ gap: 8 }}>
                      <span className={`dot ${svc.status === 'Active' ? 'dot--mint' : 'dot--coral'}`} />
                      <span className="mono text-xs" style={{ fontWeight: 700 }}>{svc.name}</span>
                    </div>
                    <button
                      type="button"
                      className="soft-btn soft-btn--sm"
                      disabled={readOnly}
                      style={{ background: 'var(--sheet)' }}
                      onClick={async () => {
                        try {
                          const res = await apiRequest(`/api/system/restart/${encodeURIComponent(svc.id)}`, { method: 'POST' });
                          if (res.pendingAction) openConfirmModal(res.pendingAction, () => refreshHealth());
                        } catch (err: unknown) {
                          showToast(err instanceof Error ? err.message : 'Gagal restart service');
                        }
                      }}
                    >
                      <RotateCcw size={12} strokeWidth={2} />
                      <span>Restart</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Maintenance Strip */}
          <section className="charcoal-strip">
            <div className="flex-between" style={{ flexWrap: 'wrap', gap: 10 }}>
              <div className="charcoal-title">
                <span className="dot dot--sun" aria-hidden="true" />
                <span>Maintenance</span>
              </div>
              <div className="flex-row" style={{ flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="soft-btn soft-btn--sm soft-btn--coral"
                  disabled={readOnly}
                  onClick={async () => {
                    try {
                      const res = await apiRequest('/api/system/restart-all', { method: 'POST' });
                      if (res.pendingAction) openConfirmModal(res.pendingAction, () => refreshHealth());
                    } catch (err: unknown) {
                      showToast(err instanceof Error ? err.message : 'Gagal restart-all');
                    }
                  }}
                >
                  <RotateCcw size={13} strokeWidth={2.1} />
                  <span>Restart All</span>
                </button>
                <button
                  type="button"
                  className="soft-btn soft-btn--sm soft-btn--ticker"
                  disabled={readOnly}
                  onClick={async () => {
                    try {
                      await apiRequest('/api/system/reload-config', { method: 'POST' });
                      showToast('Config & .env di-reload di gateway');
                    } catch (err: unknown) {
                      showToast(err instanceof Error ? err.message : 'Gagal reload config');
                    }
                  }}
                >
                  <RefreshCw size={13} strokeWidth={1.9} />
                  <span>Reload Config</span>
                </button>
                <button
                  type="button"
                  className="soft-btn soft-btn--sm soft-btn--ticker"
                  disabled={readOnly}
                  onClick={async () => {
                    try {
                      const res = await apiRequest<{ cleared_files: number }>('/api/system/clear-cache', { method: 'POST' });
                      showToast(`Temp cache dibersihkan (${res.data.cleared_files} file)`);
                    } catch (err: unknown) {
                      showToast(err instanceof Error ? err.message : 'Gagal clear cache');
                    }
                  }}
                >
                  <Trash2 size={13} strokeWidth={1.9} />
                  <span>Clear Temp Cache</span>
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Config Files Sheet (SOUL.md MANUAL + config.yaml) */}
      <section className="fluid-sheet" style={{ marginTop: 18 }}>
        <div className="sheet-head">
          <h2 className="sheet-title">
            <FileCode2 size={15} strokeWidth={2} />
            <span>Config Files (SOUL.md &amp; config.yaml)</span>
          </h2>
          <span className="tag tag--soft">ETag Protected</span>
        </div>
        <div className="sheet-body">
          <div className="grid-2col grid-2col--equal">
            <div className="col-stack" style={{ gap: 8 }}>
              <label className="field-group">
                <span className="field-label">SOUL.md — Blok MANUAL (editable)</span>
                <textarea
                  className="textarea mono"
                  rows={8}
                  disabled={readOnly}
                  value={soulDraft}
                  onChange={(e) => setSoulDraft(e.target.value)}
                />
              </label>
              <div className="text-xs text-muted">Blok ROSTER (read-only, digenerate dari ui-teams.json):</div>
              <pre className="mono text-xs" style={{ background: 'var(--canvas)', padding: 8, borderRadius: 8, maxHeight: 110, overflow: 'auto' }}>
                {system.soulRoster || '(kosong)'}
              </pre>
              <div>
                <button type="button" className="soft-btn soft-btn--ink soft-btn--sm" disabled={readOnly} onClick={() => handleSaveSoul()}>
                  <Save size={13} strokeWidth={2} />
                  <span>Simpan SOUL.md</span>
                </button>
              </div>
            </div>

            <div className="col-stack" style={{ gap: 8 }}>
              <label className="field-group">
                <span className="field-label">config.yaml (wajib konfirmasi saat simpan)</span>
                <textarea
                  className="textarea mono"
                  rows={12}
                  disabled={readOnly}
                  value={configDraft}
                  onChange={(e) => setConfigDraft(e.target.value)}
                />
              </label>
              <div>
                <button type="button" className="soft-btn soft-btn--coral soft-btn--sm" disabled={readOnly} onClick={() => handleSaveConfig()}>
                  <Save size={13} strokeWidth={2} />
                  <span>Simpan config.yaml ⚠</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Modal
        open={addMcpOpen}
        title="Add / Edit MCP Integration"
        onClose={() => setAddMcpOpen(false)}
        footer={
          <>
            <button type="button" className="soft-btn" onClick={() => setAddMcpOpen(false)}>Cancel</button>
            <button type="button" className="soft-btn soft-btn--ink" disabled={readOnly} onClick={handleSaveMcp}>
              <Plus size={14} strokeWidth={2.2} />
              <span>Save MCP ⚠</span>
            </button>
          </>
        }
      >
        <label className="field-group">
          <span className="field-label">MCP Name</span>
          <input
            type="text"
            className="input"
            placeholder="e.g. github / filesystem / sanity"
            value={newMcpName}
            onChange={(e) => setNewMcpName(e.target.value)}
          />
        </label>
        <label className="field-group">
          <span className="field-label">JSON Config (otomatis lazy: true &amp; idle 300s)</span>
          <textarea
            className="textarea mono"
            rows={7}
            value={newMcpJson}
            onChange={(e) => setNewMcpJson(e.target.value)}
          />
        </label>
      </Modal>

      <ConflictDialog
        open={Boolean(conflict)}
        fileName={conflict?.target === 'soul' ? 'SOUL.md' : 'config.yaml'}
        localContent={conflict?.local || ''}
        latestContent={conflict?.latest || ''}
        onClose={() => setConflict(null)}
        onReloadLatest={() => {
          if (!conflict) return;
          if (conflict.target === 'soul') setSoulDraft(conflict.latest);
          else setConfigDraft(conflict.latest);
          setConflict(null);
          refreshConfigFiles();
        }}
        onForceOverwrite={() => {
          if (!conflict) return;
          const { target, latestEtag } = conflict;
          setConflict(null);
          if (target === 'soul') handleSaveSoul(latestEtag);
          else handleSaveConfig(latestEtag);
        }}
      />
    </>
  );
}
