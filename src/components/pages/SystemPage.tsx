'use client';

import React, { useState } from 'react';
import {
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  Link2,
  Send,
  Settings,
  KeyRound,
} from 'lucide-react';
import { useWorkspace } from '@/context/WorkspaceContext';
import { Modal, Switch } from '@/components/ui/Primitives';

function getMcpStatusStyle(status: string) {
  const s = status.toLowerCase();
  if (s.includes('connected')) return { jewel: 'jewel--jade', seal: 'seal-tag--jade' };
  if (s.includes('expired') || s.includes('error')) return { jewel: 'jewel--crimson', seal: 'seal-tag--crimson' };
  return { jewel: 'jewel--brass', seal: 'seal-tag--sanctum' };
}

export function SystemPage() {
  const { state, setState, showToast, addActivityLog } = useWorkspace();
  const { system } = state;

  const [oauthUrl, setOauthUrl] = useState('');
  const [addMcpOpen, setAddMcpOpen] = useState(false);
  const [newMcpName, setNewMcpName] = useState('');
  const [newMcpTransport, setNewMcpTransport] = useState('Stdio - lazy: true');

  const ramPct = Math.round((system.vps.ramUsed / system.vps.ramTotal) * 100);
  const swapPct = Math.round((system.vps.swapUsed / system.vps.swapTotal) * 100);
  const diskPct = Math.round((system.vps.diskUsed / system.vps.diskTotal) * 100);

  const handleOAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!oauthUrl.trim()) {
      showToast('Tempel URL callback localhost terlebih dahulu');
      return;
    }
    setState((prev) => ({
      ...prev,
      system: {
        ...prev.system,
        mcpIntegrations: prev.system.mcpIntegrations.map((m) =>
          m.id === 'gworkspace'
            ? { ...m, status: 'Connected', enabled: true, actionLabel: 'Re-Auth' }
            : m
        ),
      },
    }));
    addActivityLog('[OAuth] Callback bridge exchanged token -> Google Workspace Connected');
    showToast('OAuth selesai: Google Workspace terhubung');
    setOauthUrl('');
  };

  return (
    <>
      <div className="grid-2col grid-2col--equal">
        {/* Left Column: Sanctum MCP Relays + Vellum OAuth Bridge */}
        <div className="col-stack">
          <section className="astrolabe-plate" style={{ flex: 1 }}>
            <div className="astrolabe-head">
              <div className="flex-row">
                <h2 className="astrolabe-title">MCP Integrations</h2>
                <span className="seal-tag seal-tag--sanctum">lazy: true</span>
              </div>
              <button
                type="button"
                className="guild-btn guild-btn--brass guild-btn--sm"
                onClick={() => setAddMcpOpen(true)}
              >
                <Plus size={14} strokeWidth={2.2} />
                <span>Add MCP</span>
              </button>
            </div>

            <div className="vellum-body" style={{ gap: 0 }}>
              {system.mcpIntegrations.map((mcp) => {
                const badge = getMcpStatusStyle(mcp.status);
                return (
                  <div key={mcp.id} className="mcp-row">
                    <div>
                      <div className="flex-row">
                        <span className={`jewel ${badge.jewel}`} aria-hidden="true" />
                        <strong style={{ fontSize: '0.9rem' }}>{mcp.name}</strong>
                        <span className="text-xs text-sanctum-muted">{mcp.transport}</span>
                      </div>
                      <div style={{ marginTop: 6 }}>
                        <span className={`seal-tag ${badge.seal}`}>{mcp.status}</span>
                      </div>
                    </div>

                    <div className="flex-row">
                      <button
                        type="button"
                        className="guild-btn guild-btn--sanctum guild-btn--sm"
                        onClick={() => {
                          showToast(`${mcp.name}: ${mcp.actionLabel}`);
                          addActivityLog(`[MCP] Triggered "${mcp.actionLabel}" on ${mcp.name}`);
                        }}
                      >
                        {mcp.actionLabel === 'Config' ? (
                          <Settings size={13} strokeWidth={1.8} />
                        ) : (
                          <KeyRound size={13} strokeWidth={1.8} />
                        )}
                        <span>{mcp.actionLabel}</span>
                      </button>

                      <Switch
                        checked={mcp.enabled}
                        label={`Toggle MCP ${mcp.name}`}
                        onChange={(next) => {
                          setState((prev) => ({
                            ...prev,
                            system: {
                              ...prev.system,
                              mcpIntegrations: prev.system.mcpIntegrations.map((m) =>
                                m.id === mcp.id ? { ...m, enabled: next } : m
                              ),
                            },
                          }));
                          addActivityLog(`[MCP] ${mcp.name} -> ${next ? 'ON' : 'OFF'}`);
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="vellum-folio">
            <div className="vellum-head">
              <h2 className="vellum-title">
                <Link2 size={15} strokeWidth={1.8} color="var(--copper)" />
                <span>OAuth Callback Bridge</span>
              </h2>
              <span className="seal-tag seal-tag--vellum">Anti-Localhost</span>
            </div>

            <form className="vellum-body" onSubmit={handleOAuthSubmit}>
              <input
                type="url"
                className="input mono"
                placeholder="Paste localhost callback URL here..."
                value={oauthUrl}
                onChange={(e) => setOauthUrl(e.target.value)}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="guild-btn guild-btn--copper guild-btn--sm">
                  <Send size={13} strokeWidth={1.9} />
                  <span>Submit Code</span>
                </button>
              </div>
            </form>
          </section>
        </div>

        {/* Right Column: Vellum VPS Health + Telegraph Maintenance Console */}
        <div className="col-stack">
          <section className="vellum-folio" style={{ flex: 1 }}>
            <div className="vellum-head">
              <div className="flex-row">
                <h2 className="vellum-title">VPS Health</h2>
                <span className="seal-tag seal-tag--jade mono">{system.vps.hostname}</span>
              </div>
              <button
                type="button"
                className="guild-btn guild-btn--sm"
                onClick={() => {
                  const delta = Math.floor(Math.random() * 21) - 10;
                  const nextRam = Math.max(420, Math.min(780, system.vps.ramUsed + delta));
                  setState((prev) => ({
                    ...prev,
                    system: {
                      ...prev.system,
                      vps: { ...prev.system.vps, ramUsed: nextRam },
                    },
                  }));
                  addActivityLog(`[VPS] Refreshed metrics (${nextRam} MB RAM)`);
                  showToast('Metrik VPS diperbarui');
                }}
              >
                <RefreshCw size={13} strokeWidth={1.8} />
                <span>Refresh</span>
              </button>
            </div>

            <div className="vellum-body">
              <div className="rate-limit-item">
                <div className="flex-between text-xs">
                  <span>
                    RAM{' '}
                    <strong className="mono">
                      {system.vps.ramUsed} / {system.vps.ramTotal} MB
                    </strong>
                  </span>
                  <span className="mono text-secondary">{ramPct}%</span>
                </div>
                <div className="brass-gauge">
                  <div
                    className={`brass-gauge-fill ${ramPct > 75 ? 'gauge--crimson' : 'gauge--copper'}`}
                    style={{ width: `${ramPct}%` }}
                  />
                </div>
              </div>

              <div className="rate-limit-item">
                <div className="flex-between text-xs">
                  <span>
                    Swap{' '}
                    <strong className="mono">
                      {system.vps.swapUsed} / {system.vps.swapTotal} MB
                    </strong>
                  </span>
                  <span className="mono text-secondary">{swapPct}%</span>
                </div>
                <div className="brass-gauge">
                  <div className="brass-gauge-fill gauge--brass" style={{ width: `${swapPct}%` }} />
                </div>
              </div>

              <div className="rate-limit-item">
                <div className="flex-between text-xs">
                  <span>
                    Disk{' '}
                    <strong className="mono">
                      {system.vps.diskUsed.toFixed(1)} / {system.vps.diskTotal.toFixed(1)} GB
                    </strong>
                  </span>
                  <span className="mono text-secondary">{diskPct}%</span>
                </div>
                <div className="brass-gauge">
                  <div className="brass-gauge-fill gauge--aegean" style={{ width: `${diskPct}%` }} />
                </div>
              </div>
            </div>

            <div className="vellum-section">
              <div className="flex-between">
                <h3 className="vellum-title" style={{ fontSize: '0.92rem' }}>
                  Active Services
                </h3>
                <span className="text-xs text-muted mono">systemd</span>
              </div>

              <div>
                {system.services.map((svc) => (
                  <div key={svc.name} className="service-row">
                    <span className="mono text-xs" style={{ fontWeight: 600 }}>
                      {svc.name}
                    </span>
                    <span className="seal-tag seal-tag--jade">{svc.status}</span>
                    <button
                      type="button"
                      className="guild-btn guild-btn--sm guild-btn--ghost"
                      onClick={() => {
                        addActivityLog(`[systemd] Restarted ${svc.name}`);
                        showToast(`Restarted ${svc.name}`);
                      }}
                    >
                      <RotateCcw size={12} strokeWidth={1.8} />
                      <span>Restart</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Telegraph Maintenance Console */}
          <section className="telegraph-console">
            <div className="flex-between" style={{ flexWrap: 'wrap', gap: 10 }}>
              <div className="telegraph-title">
                <span className="jewel jewel--brass" aria-hidden="true" />
                <span>Maintenance</span>
              </div>
              <div className="flex-row">
                <button
                  type="button"
                  className="guild-btn guild-btn--sm guild-btn--brass"
                  onClick={() => {
                    addActivityLog('[systemd] Restarted all 4 services');
                    showToast('Semua service systemd di-restart');
                  }}
                >
                  <RotateCcw size={13} strokeWidth={2} />
                  <span>Restart All</span>
                </button>
                <button
                  type="button"
                  className="guild-btn guild-btn--sm guild-btn--sanctum"
                  onClick={() => {
                    const nextRam = Math.max(450, system.vps.ramUsed - 32);
                    setState((prev) => ({
                      ...prev,
                      system: {
                        ...prev.system,
                        vps: { ...prev.system.vps, ramUsed: nextRam },
                      },
                    }));
                    addActivityLog('[Maintenance] Cleared temp cache (-32 MB RAM)');
                    showToast('Temp cache dibersihkan');
                  }}
                >
                  <Trash2 size={13} strokeWidth={1.8} />
                  <span>Clear Temp Cache</span>
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>

      <Modal
        open={addMcpOpen}
        title="Add MCP Integration"
        onClose={() => setAddMcpOpen(false)}
        footer={
          <>
            <button type="button" className="guild-btn" onClick={() => setAddMcpOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="guild-btn guild-btn--copper"
              onClick={() => {
                const trimmed = newMcpName.trim();
                if (!trimmed) {
                  showToast('Nama MCP wajib diisi');
                  return;
                }
                setState((prev) => ({
                  ...prev,
                  system: {
                    ...prev.system,
                    mcpIntegrations: [
                      ...prev.system.mcpIntegrations,
                      {
                        id: `mcp-${Date.now()}`,
                        name: trimmed,
                        transport: newMcpTransport,
                        status: newMcpTransport.includes('lazy') ? 'Idle (0 MB RAM)' : 'Connected',
                        enabled: true,
                        actionLabel: 'Config',
                      },
                    ],
                  },
                }));
                addActivityLog(`[MCP] Added ${trimmed} (${newMcpTransport})`);
                showToast(`Ditambahkan: ${trimmed}`);
                setNewMcpName('');
                setAddMcpOpen(false);
              }}
            >
              <Plus size={14} strokeWidth={2.2} />
              <span>Add MCP</span>
            </button>
          </>
        }
      >
        <label className="field-group">
          <span className="field-label">MCP Name</span>
          <input
            type="text"
            className="input"
            placeholder="e.g. Notion MCP"
            value={newMcpName}
            onChange={(e) => setNewMcpName(e.target.value)}
          />
        </label>
        <label className="field-group">
          <span className="field-label">Transport</span>
          <select
            className="select"
            value={newMcpTransport}
            onChange={(e) => setNewMcpTransport(e.target.value)}
          >
            <option value="Stdio - lazy: true">Stdio - lazy: true</option>
            <option value="Remote HTTP">Remote HTTP</option>
            <option value="OAuth">OAuth</option>
          </select>
        </label>
      </Modal>
    </>
  );
}
