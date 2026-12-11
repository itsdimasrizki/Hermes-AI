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
  ExternalLink,
  Terminal,
  Power,
  Play,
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

  const EMPTY_STDIO_JSON = '{\n  "command": "",\n  "args": [],\n  "lazy": true,\n  "idle_timeout_seconds": 300\n}';

  const MCP_PRESETS: Array<{ label: string; name: string; config: Record<string, any> }> = [
    {
      label: 'Filesystem',
      name: 'filesystem',
      config: { command: 'npx', args: ['-y', '@modelcontextprotocol/server-filesystem', '/home/wortellemez/obsidian-vault'], lazy: true, idle_timeout_seconds: 300 },
    },
    {
      label: 'Fetch (Web)',
      name: 'fetch',
      config: { command: 'uvx', args: ['mcp-server-fetch'], lazy: true, idle_timeout_seconds: 300 },
    },
    {
      label: 'Playwright',
      name: 'playwright',
      config: { command: 'npx', args: ['-y', '@playwright/mcp@latest'], lazy: true, idle_timeout_seconds: 300 },
    },
    {
      label: 'GitHub',
      name: 'github',
      config: { command: 'npx', args: ['-y', '@modelcontextprotocol/server-github'], env: { GITHUB_PERSONAL_ACCESS_TOKEN: '' }, lazy: true, idle_timeout_seconds: 300 },
    },
    {
      label: 'Brave Search',
      name: 'brave-search',
      config: { command: 'npx', args: ['-y', '@modelcontextprotocol/server-brave-search'], env: { BRAVE_API_KEY: '' }, lazy: true, idle_timeout_seconds: 300 },
    },
  ];

  const handleMcpJsonChange = (raw: string) => {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.mcpServers && typeof parsed.mcpServers === 'object') {
        const entries = Object.entries(parsed.mcpServers);
        if (entries.length > 0) {
          const [firstName, firstCfg] = entries[0] as [string, any];
          if (!editingMcpName && !newMcpName.trim()) {
            setNewMcpName(firstName);
          }
          if (firstCfg && typeof firstCfg === 'object') {
            const normalized = { ...firstCfg, lazy: firstCfg.lazy ?? true, idle_timeout_seconds: firstCfg.idle_timeout_seconds ?? 300 };
            setNewMcpJson(JSON.stringify(normalized, null, 2));
            showToast(`Config "${firstName}" otomatis diekstrak dari mcpServers`);
            return;
          }
        }
      }
    } catch {
      // keep raw text while user is typing
    }
    setNewMcpJson(raw);
  };
  const [oauthUrl, setOauthUrl] = useState('');
  const [addMcpOpen, setAddMcpOpen] = useState(false);
  const [editingMcpName, setEditingMcpName] = useState<string | null>(null);
  const [newMcpType, setNewMcpType] = useState<'stdio' | 'oauth'>('stdio');
  const [newMcpName, setNewMcpName] = useState('');
  const [newMcpJson, setNewMcpJson] = useState(EMPTY_STDIO_JSON);
  const [newMcpRemoteUrl, setNewMcpRemoteUrl] = useState('');
  const [newMcpAuthUrl, setNewMcpAuthUrl] = useState('');
  const [newMcpClientId, setNewMcpClientId] = useState('');
  const [reauthNote, setReauthNote] = useState<{ text: string; authUrl?: string } | null>(null);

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

  const openAddMcpModal = () => {
    setEditingMcpName(null);
    setNewMcpName('');
    setNewMcpType('stdio');
    setNewMcpJson(EMPTY_STDIO_JSON);
    setNewMcpRemoteUrl('');
    setNewMcpAuthUrl('');
    setNewMcpClientId('');
    setAddMcpOpen(true);
  };

  const triggerOAuthConnect = async (mcpName: string) => {
    const r = await apiRequest<{ state: string; expires_at: string; auth_url?: string }>(
      `/api/mcp/${encodeURIComponent(mcpName)}/reauth`,
      { method: 'POST' }
    );
    if (r.data.auth_url) {
      window.open(r.data.auth_url, '_blank', 'noopener,noreferrer');
      setReauthNote({
        text: `OAuth ${mcpName} dibuka (exp ${r.data.expires_at}). Jika popup diblokir, klik link di samping atau tempel URL localhost di OAuth Callback Bridge.`,
        authUrl: r.data.auth_url,
      });
      showToast(`Mengarahkan ke halaman login ${mcpName}...`);
    } else {
      setReauthNote({
        text: `Re-Auth ${mcpName}: state=${r.data.state} (exp ${r.data.expires_at}). Tempel callback URL atau atur Auth URL pada MCP ini.`,
      });
      showToast(`State OAuth ${mcpName} dibuat`);
    }
  };

  const handleSaveMcp = async (connectAfterSave = false) => {
    const trimmed = newMcpName.trim();
    if (!trimmed) {
      showToast('Nama MCP wajib diisi');
      return;
    }
    let parsedCfg: Record<string, unknown>;
    if (newMcpType === 'oauth') {
      const remoteUrl = newMcpRemoteUrl.trim();
      const authUrl = newMcpAuthUrl.trim();
      if (!remoteUrl && !authUrl) {
        showToast('Remote MCP URL atau OAuth Authorize URL wajib diisi');
        return;
      }
      parsedCfg = {
        transport: 'http',
        url: remoteUrl || authUrl,
        ...(authUrl ? { auth_url: authUrl } : {}),
        ...(newMcpClientId.trim() ? { client_id: newMcpClientId.trim() } : {}),
        lazy: true,
        enabled: true,
      };
    } else {
      try {
        parsedCfg = JSON.parse(newMcpJson);
      } catch {
        showToast('Format JSON config MCP tidak valid');
        return;
      }
      if (!parsedCfg || typeof parsedCfg !== 'object' || !String((parsedCfg as any).command || '').trim()) {
        showToast('Field "command" wajib diisi untuk MCP stdio');
        return;
      }
    }
    try {
      const res = await apiRequest(`/api/mcp/${encodeURIComponent(trimmed)}/config`, {
        method: 'PUT',
        ifMatch: etags.mcp || etags.config || '*',
        body: { config: parsedCfg },
      });
      setAddMcpOpen(false);
      if (res.pendingAction) {
        openConfirmModal(res.pendingAction, async () => {
          await refreshMcp();
          if (connectAfterSave && newMcpType === 'oauth') {
            await triggerOAuthConnect(trimmed);
          }
        });
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan MCP');
    }
  };

  const handleDeleteMcp = async (mcpName: string) => {
    try {
      const res = await apiRequest(`/api/mcp/${encodeURIComponent(mcpName)}`, {
        method: 'DELETE',
        ifMatch: etags.mcp || etags.config || '*',
      });
      setAddMcpOpen(false);
      if (res.pendingAction) {
        openConfirmModal(res.pendingAction, async () => {
          await Promise.all([refreshMcp(), refreshConfigFiles()]);
        });
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus MCP');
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
                onClick={openAddMcpModal}
              >
                <Plus size={14} strokeWidth={2.2} />
                <span>Add MCP</span>
              </button>
            </div>

            <div className="sheet-body">
              {reauthNote && (
                <div className="tag tag--sky" style={{ marginBottom: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                  <span>{reauthNote.text}</span>
                  {reauthNote.authUrl && (
                    <a
                      href={reauthNote.authUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="soft-btn soft-btn--sm soft-btn--ink"
                      style={{ textDecoration: 'none' }}
                    >
                      <ExternalLink size={12} />
                      <span>Buka Login Provider</span>
                    </a>
                  )}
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
                      {mcp.actionLabel === 'CLI' ? (
                        <span className="pill" style={{ background: 'rgba(16,185,129,0.12)', color: '#10b981' }}>
                          Active (CLI)
                        </span>
                      ) : (
                      <button
                        type="button"
                        className="soft-btn soft-btn--sm"
                        disabled={readOnly}
                        onClick={async () => {
                          try {
                            if (mcp.actionLabel === 'Re-Auth') {
                              await triggerOAuthConnect(mcp.name);
                            } else {
                              const r = await apiRequest<{ config: Record<string, any> }>(
                                `/api/mcp/${encodeURIComponent(mcp.name)}/config`
                              );
                              const cfg = r.data.config || {};
                              setEditingMcpName(mcp.name);
                              setNewMcpName(mcp.name);
                              if (cfg.url || cfg.auth_url || cfg.transport === 'http') {
                                setNewMcpType('oauth');
                                setNewMcpRemoteUrl(String(cfg.url || ''));
                                setNewMcpAuthUrl(String(cfg.auth_url || cfg.oauth_url || ''));
                                setNewMcpClientId(String(cfg.client_id || ''));
                                setNewMcpJson(EMPTY_STDIO_JSON);
                              } else {
                                setNewMcpType('stdio');
                                setNewMcpJson(JSON.stringify(cfg, null, 2));
                              }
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
                        <span>{mcp.actionLabel === 'Re-Auth' ? 'Connect / Re-Auth' : 'Config'}</span>
                      </button>
                      )}
                      {mcp.actionLabel === 'Re-Auth' && (
                        <button
                          type="button"
                          className="soft-btn soft-btn--sm"
                          disabled={readOnly}
                          title="Edit URL / OAuth config"
                          onClick={async () => {
                            try {
                              const r = await apiRequest<{ config: Record<string, any> }>(
                                `/api/mcp/${encodeURIComponent(mcp.name)}/config`
                              );
                              const cfg = r.data.config || {};
                              setEditingMcpName(mcp.name);
                              setNewMcpName(mcp.name);
                              setNewMcpType('oauth');
                              setNewMcpRemoteUrl(String(cfg.url || ''));
                              setNewMcpAuthUrl(String(cfg.auth_url || cfg.oauth_url || ''));
                              setNewMcpClientId(String(cfg.client_id || ''));
                              setAddMcpOpen(true);
                            } catch (err: unknown) {
                              showToast(err instanceof Error ? err.message : 'Gagal memuat config MCP');
                            }
                          }}
                        >
                          <Settings size={13} strokeWidth={1.9} />
                        </button>
                      )}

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
                      <button
                        type="button"
                        className="soft-btn soft-btn--danger soft-btn--sm"
                        disabled={readOnly}
                        title={`Hapus MCP ${mcp.name}`}
                        aria-label={`Hapus MCP ${mcp.name}`}
                        onClick={() => handleDeleteMcp(mcp.name)}
                      >
                        <Trash2 size={13} strokeWidth={1.9} />
                      </button>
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
                      <span className={`tag ${svc.status === 'Active' ? 'tag--mint' : 'tag--coral'}`} style={{ fontSize: '0.65rem', padding: '1px 6px' }}>
                        {svc.status === 'Active' ? 'Active' : 'Stopped'}
                      </span>
                    </div>
                    <div className="flex-row" style={{ gap: 6 }}>
                      {svc.status === 'Active' ? (
                        <>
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
                          <button
                            type="button"
                            className="soft-btn soft-btn--sm soft-btn--danger"
                            disabled={readOnly}
                            title={`Matikan ${svc.name}`}
                            onClick={async () => {
                              try {
                                const res = await apiRequest(`/api/system/stop/${encodeURIComponent(svc.id)}`, { method: 'POST' });
                                if (res.pendingAction) openConfirmModal(res.pendingAction, () => refreshHealth());
                              } catch (err: unknown) {
                                showToast(err instanceof Error ? err.message : 'Gagal mematikan service');
                              }
                            }}
                          >
                            <Power size={12} strokeWidth={2} />
                            <span>Stop</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="soft-btn soft-btn--sm soft-btn--ink"
                          disabled={readOnly}
                          title={`Nyalakan ${svc.name}`}
                          onClick={async () => {
                            try {
                              const res = await apiRequest(`/api/system/start/${encodeURIComponent(svc.id)}`, { method: 'POST' });
                              if (res.pendingAction) openConfirmModal(res.pendingAction, () => refreshHealth());
                            } catch (err: unknown) {
                              showToast(err instanceof Error ? err.message : 'Gagal menyalakan service');
                            }
                          }}
                        >
                          <Play size={12} strokeWidth={2} />
                          <span>Start</span>
                        </button>
                      )}
                    </div>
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
                  className="soft-btn soft-btn--sm soft-btn--danger"
                  disabled={readOnly}
                  onClick={async () => {
                    try {
                      const res = await apiRequest('/api/system/shutdown', { method: 'POST' });
                      if (res.pendingAction) openConfirmModal(res.pendingAction, () => refreshHealth());
                    } catch (err: unknown) {
                      showToast(err instanceof Error ? err.message : 'Gagal mematikan sistem');
                    }
                  }}
                >
                  <Power size={13} strokeWidth={2.1} />
                  <span>Matikan Sistem</span>
                </button>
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
        title={editingMcpName ? `Edit MCP Integration (${editingMcpName})` : 'Add MCP Integration'}
        onClose={() => setAddMcpOpen(false)}
        footer={
          <>
            {editingMcpName && (
              <button
                type="button"
                className="soft-btn soft-btn--danger"
                disabled={readOnly}
                onClick={() => handleDeleteMcp(editingMcpName)}
              >
                <Trash2 size={14} strokeWidth={1.9} />
                <span>Delete ⚠</span>
              </button>
            )}
            <button type="button" className="soft-btn" onClick={() => setAddMcpOpen(false)}>Cancel</button>
            {newMcpType === 'oauth' ? (
              <>
                <button type="button" className="soft-btn" disabled={readOnly} onClick={() => handleSaveMcp(false)}>
                  <Save size={14} strokeWidth={2} />
                  <span>Save Config ⚠</span>
                </button>
                <button type="button" className="soft-btn soft-btn--ink" disabled={readOnly} onClick={() => handleSaveMcp(true)}>
                  <ExternalLink size={14} strokeWidth={2} />
                  <span>Save &amp; Connect OAuth ⚠</span>
                </button>
              </>
            ) : (
              <button type="button" className="soft-btn soft-btn--ink" disabled={readOnly} onClick={() => handleSaveMcp(false)}>
                <Plus size={14} strokeWidth={2.2} />
                <span>Save MCP ⚠</span>
              </button>
            )}
          </>
        }
      >
        {!editingMcpName && newMcpType === 'stdio' && (
          <div className="field-group">
            <span className="field-label">Preset Cepat 1-Klik</span>
            <div className="flex-row" style={{ flexWrap: 'wrap', gap: 6 }}>
              {MCP_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  className="soft-btn soft-btn--sm"
                  onClick={() => {
                    setNewMcpName(preset.name);
                    setNewMcpJson(JSON.stringify(preset.config, null, 2));
                    showToast(`Preset ${preset.label} diisi`);
                  }}
                >
                  <span>+ {preset.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="field-group">
          <span className="field-label">Tipe Integrasi MCP</span>
          <div className="segmented segmented--full" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={newMcpType === 'stdio'}
              className={`segmented-item ${newMcpType === 'stdio' ? 'is-active' : ''}`}
              onClick={() => setNewMcpType('stdio')}
            >
              <Terminal size={13} strokeWidth={1.9} />
              <span>Local (stdio)</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={newMcpType === 'oauth'}
              className={`segmented-item ${newMcpType === 'oauth' ? 'is-active' : ''}`}
              onClick={() => setNewMcpType('oauth')}
            >
              <KeyRound size={13} strokeWidth={1.9} />
              <span>Remote (OAuth)</span>
            </button>
          </div>
        </div>

        <label className="field-group">
          <span className="field-label">MCP Name</span>
          <input
            type="text"
            className="input"
            placeholder={newMcpType === 'oauth' ? 'e.g. google-calendar / sanity / github-oauth' : 'e.g. github / filesystem / fetch'}
            value={newMcpName}
            disabled={Boolean(editingMcpName)}
            onChange={(e) => setNewMcpName(e.target.value)}
          />
        </label>

        {newMcpType === 'stdio' ? (
          <label className="field-group">
            <span className="field-label">JSON Config stdio (otomatis lazy: true &amp; idle 300s)</span>
            <textarea
              className="textarea mono"
              rows={7}
              placeholder={'Paste config stdio atau blok { "mcpServers": { ... } } dari GitHub...'}
              value={newMcpJson}
              onChange={(e) => handleMcpJsonChange(e.target.value)}
            />
          </label>
        ) : (
          <div className="col-stack" style={{ gap: 10 }}>
            <label className="field-group">
              <span className="field-label">Remote MCP URL (HTTP / SSE)</span>
              <input
                type="url"
                className="input mono"
                placeholder="https://mcp.example.com/sse"
                value={newMcpRemoteUrl}
                onChange={(e) => setNewMcpRemoteUrl(e.target.value)}
              />
            </label>
            <label className="field-group">
              <span className="field-label">OAuth Authorize URL (halaman login provider)</span>
              <input
                type="url"
                className="input mono"
                placeholder="https://github.com/login/oauth/authorize"
                value={newMcpAuthUrl}
                onChange={(e) => setNewMcpAuthUrl(e.target.value)}
              />
            </label>
            <label className="field-group">
              <span className="field-label">Client ID (opsional)</span>
              <input
                type="text"
                className="input mono"
                placeholder="client_id..."
                value={newMcpClientId}
                onChange={(e) => setNewMcpClientId(e.target.value)}
              />
            </label>
            <p className="text-xs text-muted">
              Redirect otomatis ke <span className="mono">/api/mcp/oauth/callback</span>. Tidak perlu menulis JSON manual.
            </p>
          </div>
        )}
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
