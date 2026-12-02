'use client';

import React, { useState } from 'react';
import { useWorkspace } from '@/context/WorkspaceContext';
import { Modal, SplitCtaButton } from '@/components/ui/Primitives';

function getMcpStatusColor(status: string) {
  const s = status.toLowerCase();
  if (s.includes('connected')) return { dot: 'status-dot--green', border: '#16a34a' };
  if (s.includes('expired') || s.includes('error')) return { dot: 'status-dot--coral', border: '#f44a32' };
  return { dot: 'status-dot--yellow', border: '#fee897' };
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
      showToast('Paste localhost callback URL terlebih dahulu');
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
    showToast('OAuth code submitted! Google Workspace connected.');
    setOauthUrl('');
  };

  return (
    <>
      <div className="grid-2col grid-2col--equal">
        {/* Left Column: MCP Integrations + OAuth Callback Bridge */}
        <div className="col-stack">
          <section className="panel" style={{ flex: 1 }}>
            <div className="panel-header">
              <h2 className="panel-title">
                MCP Integrations <span className="panel-subtitle">(Auto lazy: true)</span>
              </h2>
              <SplitCtaButton icon="+" label="Add MCP" onClick={() => setAddMcpOpen(true)} />
            </div>

            <div className="col-stack" style={{ gap: 10 }}>
              {system.mcpIntegrations.map((mcp) => {
                const colors = getMcpStatusColor(mcp.status);
                return (
                  <div
                    key={mcp.id}
                    className="mcp-card"
                    style={{ borderLeftColor: colors.border }}
                  >
                    <div>
                      <div className="flex-row">
                        <span className={`status-dot ${colors.dot}`} aria-hidden="true" />
                        <strong>{mcp.name}</strong>{' '}
                        <span className="text-sm text-muted">({mcp.transport})</span>
                      </div>
                      <div className="text-xs text-muted" style={{ marginTop: 3 }}>
                        Status: <strong>{mcp.status}</strong>
                      </div>
                    </div>

                    <div className="flex-row">
                      <button
                        type="button"
                        className="btn btn--sm btn--toggle"
                        aria-pressed={mcp.enabled}
                        onClick={() => {
                          const next = !mcp.enabled;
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
                      >
                        [{mcp.enabled ? 'ON' : 'OFF'}]
                      </button>

                      <button
                        type="button"
                        className="btn btn--sm"
                        onClick={() => {
                          showToast(`${mcp.name}: ${mcp.actionLabel} triggered`);
                          addActivityLog(`[MCP] Triggered "${mcp.actionLabel}" on ${mcp.name}`);
                        }}
                      >
                        [{mcp.actionLabel}]
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">
                OAuth Callback Bridge <span className="panel-subtitle">(Anti-Localhost)</span>
              </h2>
            </div>

            <form className="col-stack" style={{ gap: 10 }} onSubmit={handleOAuthSubmit}>
              <input
                type="url"
                className="input"
                placeholder="Paste localhost callback URL here..."
                value={oauthUrl}
                onChange={(e) => setOauthUrl(e.target.value)}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <SplitCtaButton type="submit" icon="→" label="Submit Code" />
              </div>
            </form>
          </section>
        </div>

        {/* Right Column: VPS Health + Active Services + Dark Maintenance Block */}
        <div className="col-stack">
          <section className="panel" style={{ flex: 1 }}>
            <div className="panel-header">
              <h2 className="panel-title">
                VPS Health <span className="panel-subtitle">({system.vps.hostname})</span>
              </h2>
              <button
                type="button"
                className="btn btn--sm"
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
                  showToast('VPS metrics refreshed');
                }}
              >
                ↻ Refresh
              </button>
            </div>

            <div className="col-stack" style={{ gap: 10 }}>
              <div className="rate-limit-item">
                <div className="flex-between text-sm">
                  <span>
                    RAM: <strong>{system.vps.ramUsed} / {system.vps.ramTotal} MB</strong>
                  </span>
                  <span className="mono">{ramPct}%</span>
                </div>
                <div className="progress-track">
                  <div
                    className={`progress-fill ${ramPct > 75 ? 'progress-fill--coral' : 'progress-fill--orange'}`}
                    style={{ width: `${ramPct}%` }}
                  />
                </div>
              </div>

              <div className="rate-limit-item">
                <div className="flex-between text-sm">
                  <span>
                    Swap: <strong>{system.vps.swapUsed} / {system.vps.swapTotal} MB</strong>
                  </span>
                  <span className="mono">{swapPct}%</span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill progress-fill--pink" style={{ width: `${swapPct}%` }} />
                </div>
              </div>

              <div className="rate-limit-item">
                <div className="flex-between text-sm">
                  <span>
                    Disk: <strong>{system.vps.diskUsed.toFixed(1)} / {system.vps.diskTotal.toFixed(1)} GB</strong>
                  </span>
                  <span className="mono">{diskPct}%</span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill progress-fill--striped-blue"
                    style={{ width: `${diskPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div style={{ marginTop: 8 }}>
              <h3 className="panel-title" style={{ fontSize: '0.88rem', marginBottom: 8 }}>
                Active Services <span className="panel-subtitle">(systemd)</span>
              </h3>
              <div>
                {system.services.map((svc) => (
                  <div key={svc.name} className="service-row">
                    <span className="mono">{svc.name}</span>
                    <span className="badge badge--ok">[{svc.status}]</span>
                    <button
                      type="button"
                      className="btn btn--sm"
                      onClick={() => {
                        addActivityLog(`[systemd] Restarted ${svc.name}`);
                        showToast(`Restarted ${svc.name}`);
                      }}
                    >
                      [Restart]
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Dark Theme Maintenance Bar (Extrafazant Dark Accent Block) */}
          <section className="panel theme-dark">
            <div className="flex-between" style={{ flexWrap: 'wrap' }}>
              <div className="flex-row">
                <span className="status-dot status-dot--pink" aria-hidden="true" />
                <h2 className="panel-title">Maintenance</h2>
              </div>
              <div className="flex-row">
                <SplitCtaButton
                  icon="↻"
                  label="Restart All"
                  onClick={() => {
                    addActivityLog('[systemd] Restarted all 4 services');
                    showToast('Restarted all systemd services');
                  }}
                />
                <button
                  type="button"
                  className="btn btn--sm"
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
                    showToast('Temp cache cleared');
                  }}
                >
                  [Clear Temp Cache]
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Add MCP Modal */}
      <Modal
        open={addMcpOpen}
        title="Add MCP Integration"
        onClose={() => setAddMcpOpen(false)}
        footer={
          <>
            <button type="button" className="btn" onClick={() => setAddMcpOpen(false)}>
              Cancel
            </button>
            <SplitCtaButton
              icon="+"
              label="Add MCP"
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
                showToast(`Added ${trimmed}`);
                setNewMcpName('');
                setAddMcpOpen(false);
              }}
            />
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
