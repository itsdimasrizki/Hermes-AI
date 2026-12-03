/**
 * Page 5: System & MCP (MCP Integrations + OAuth Bridge + VPS Health & Services)
 * Matches Wireframe #5.
 */

import { state, addActivityLog } from '../state.js';
import { escapeHtml, showToast, openModal } from '../ui.js';

export function renderSystemPage(container) {
  const { system } = state;
  const ramPct = Math.round((system.vps.ramUsed / system.vps.ramTotal) * 100);
  const swapPct = Math.round((system.vps.swapUsed / system.vps.swapTotal) * 100);
  const diskPct = Math.round((system.vps.diskUsed / system.vps.diskTotal) * 100);

  container.innerHTML = `
    <div class="grid-2col grid-2col--equal">
      <!-- Left Column: MCP Integrations + OAuth Callback Bridge -->
      <div class="col-stack">
        <section class="panel" style="flex: 1;">
          <div class="panel-header">
            <h2 class="panel-title">MCP Integrations <span class="panel-subtitle">(Auto lazy: true)</span></h2>
            <button type="button" class="btn btn--sm" id="btn-add-mcp">[+ Add MCP]</button>
          </div>

          <div class="col-stack" style="gap: 10px;" id="mcp-list">
            ${system.mcpIntegrations
              .map(
                (mcp) => `
                <div class="mcp-card" data-mcp-id="${escapeHtml(mcp.id)}">
                  <div>
                    <div><strong>${escapeHtml(mcp.name)}</strong> <span class="text-sm text-muted">(${escapeHtml(mcp.transport)})</span></div>
                    <div class="text-xs text-muted" style="margin-top: 2px;">Status: ${escapeHtml(mcp.status)}</div>
                  </div>
                  <div class="flex-row">
                    <button
                      type="button"
                      class="btn btn--sm btn--toggle"
                      data-toggle-mcp="${escapeHtml(mcp.id)}"
                      aria-pressed="${mcp.enabled ? 'true' : 'false'}"
                    >
                      [${mcp.enabled ? 'ON' : 'OFF'}]
                    </button>
                    <button type="button" class="btn btn--sm" data-action-mcp="${escapeHtml(mcp.id)}">
                      [${escapeHtml(mcp.actionLabel)}]
                    </button>
                  </div>
                </div>
              `
              )
              .join('')}
          </div>
        </section>

        <section class="panel">
          <div class="panel-header">
            <h2 class="panel-title">OAuth Callback Bridge <span class="panel-subtitle">(Anti-Localhost)</span></h2>
          </div>

          <form id="oauth-bridge-form" class="col-stack" style="gap: 10px;">
            <input
              type="url"
              id="oauth-callback-input"
              class="input"
              placeholder="Paste localhost callback URL here..."
            />
            <div style="display: flex; justify-content: flex-end;">
              <button type="submit" class="btn btn--primary">[Submit Code]</button>
            </div>
          </form>
        </section>
      </div>

      <!-- Right Column: VPS Health + Active Services + Maintenance -->
      <div class="col-stack">
        <section class="panel" style="flex: 1;">
          <div class="panel-header">
            <h2 class="panel-title">VPS Health <span class="panel-subtitle">(${escapeHtml(system.vps.hostname)})</span></h2>
            <button type="button" class="btn btn--sm" id="btn-refresh-vps">Refresh</button>
          </div>

          <div class="col-stack" style="gap: 10px;">
            <div class="rate-limit-item">
              <div class="text-sm">RAM: <strong>${system.vps.ramUsed} / ${system.vps.ramTotal} MB</strong> (${ramPct}%)</div>
              <div class="progress-track">
                <div class="progress-fill" style="width: ${ramPct}%;"></div>
              </div>
            </div>

            <div class="rate-limit-item">
              <div class="text-sm">Swap: <strong>${system.vps.swapUsed} / ${system.vps.swapTotal} MB</strong> (${swapPct}%)</div>
              <div class="progress-track">
                <div class="progress-fill" style="width: ${swapPct}%;"></div>
              </div>
            </div>

            <div class="rate-limit-item">
              <div class="text-sm">Disk: <strong>${system.vps.diskUsed.toFixed(1)} / ${system.vps.diskTotal.toFixed(1)} GB</strong> (${diskPct}%)</div>
              <div class="progress-track">
                <div class="progress-fill" style="width: ${diskPct}%;"></div>
              </div>
            </div>
          </div>

          <div style="margin-top: 8px;">
            <h3 class="panel-title" style="font-size: var(--text-base); margin-bottom: 8px;">
              Active Services <span class="panel-subtitle">(systemd)</span>
            </h3>
            <div id="systemd-service-list">
              ${system.services
                .map(
                  (svc) => `
                  <div class="service-row">
                    <span class="mono">${escapeHtml(svc.name)}</span>
                    <span class="badge badge--ok">[${escapeHtml(svc.status)}]</span>
                    <button type="button" class="btn btn--sm" data-restart-service="${escapeHtml(svc.name)}">[Restart]</button>
                  </div>
                `
                )
                .join('')}
            </div>
          </div>
        </section>

        <section class="panel">
          <div class="flex-between" style="flex-wrap: wrap;">
            <h2 class="panel-title">Maintenance</h2>
            <div class="flex-row">
              <button type="button" class="btn btn--sm" id="btn-restart-all">[Restart All]</button>
              <button type="button" class="btn btn--sm" id="btn-clear-cache">[Clear Temp Cache]</button>
            </div>
          </div>
        </section>
      </div>
    </div>
  `;

  // Add MCP modal
  container.querySelector('#btn-add-mcp').addEventListener('click', () => {
    openModal({
      title: 'Add MCP Integration',
      bodyHtml: `
        <label class="field-group">
          <span class="field-label">MCP Name</span>
          <input type="text" id="mcp-name" class="input" placeholder="e.g. Notion MCP" />
        </label>
        <label class="field-group">
          <span class="field-label">Transport</span>
          <select id="mcp-transport" class="select">
            <option value="Stdio - lazy: true">Stdio - lazy: true</option>
            <option value="Remote HTTP">Remote HTTP</option>
            <option value="OAuth">OAuth</option>
          </select>
        </label>
      `,
      actions: [
        { label: 'Cancel' },
        {
          label: 'Add MCP',
          primary: true,
          onClick: (bodyEl) => {
            const name = bodyEl.querySelector('#mcp-name')?.value.trim();
            const transport = bodyEl.querySelector('#mcp-transport')?.value || 'Stdio - lazy: true';
            if (!name) {
              showToast('Nama MCP wajib diisi');
              return true;
            }
            system.mcpIntegrations.push({
              id: `mcp-${Date.now()}`,
              name,
              transport,
              status: transport.includes('lazy') ? 'Idle (0 MB RAM)' : 'Connected',
              enabled: true,
              actionLabel: 'Config',
            });
            addActivityLog(`[MCP] Added ${name} (${transport})`);
            showToast(`Added ${name}`);
            renderSystemPage(container);
          },
        },
      ],
    });
  });

  // MCP list toggles & actions
  container.querySelector('#mcp-list').addEventListener('click', (e) => {
    const toggleBtn = e.target.closest('[data-toggle-mcp]');
    if (toggleBtn) {
      const mcp = system.mcpIntegrations.find((m) => m.id === toggleBtn.dataset.toggleMcp);
      if (mcp) {
        mcp.enabled = !mcp.enabled;
        addActivityLog(`[MCP] ${mcp.name} -> ${mcp.enabled ? 'ON' : 'OFF'}`);
        renderSystemPage(container);
      }
      return;
    }

    const actionBtn = e.target.closest('[data-action-mcp]');
    if (actionBtn) {
      const mcp = system.mcpIntegrations.find((m) => m.id === actionBtn.dataset.actionMcp);
      if (mcp) {
        showToast(`${mcp.name}: ${mcp.actionLabel} triggered`);
        addActivityLog(`[MCP] Triggered "${mcp.actionLabel}" on ${mcp.name}`);
      }
    }
  });

  // OAuth Callback Bridge
  container.querySelector('#oauth-bridge-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = container.querySelector('#oauth-callback-input');
    const url = input.value.trim();
    if (!url) {
      showToast('Paste localhost callback URL terlebih dahulu');
      return;
    }
    const gw = system.mcpIntegrations.find((m) => m.id === 'gworkspace');
    if (gw) {
      gw.status = 'Connected';
      gw.enabled = true;
      gw.actionLabel = 'Re-Auth';
    }
    addActivityLog('[OAuth] Callback bridge exchanged token -> Google Workspace Connected');
    showToast('OAuth code submitted! Google Workspace connected.');
    renderSystemPage(container);
  });

  // Refresh VPS
  container.querySelector('#btn-refresh-vps').addEventListener('click', () => {
    const delta = Math.floor(Math.random() * 21) - 10;
    system.vps.ramUsed = Math.max(420, Math.min(780, system.vps.ramUsed + delta));
    addActivityLog(`[VPS] Refreshed metrics (${system.vps.ramUsed} MB RAM)`);
    showToast('VPS metrics refreshed');
    renderSystemPage(container);
  });

  // Restart single service
  container.querySelector('#systemd-service-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-restart-service]');
    if (!btn) return;
    const svcName = btn.dataset.restartService;
    addActivityLog(`[systemd] Restarted ${svcName}`);
    showToast(`Restarted ${svcName}`);
  });

  // Maintenance buttons
  container.querySelector('#btn-restart-all').addEventListener('click', () => {
    addActivityLog('[systemd] Restarted all 4 services');
    showToast('Restarted all systemd services');
  });

  container.querySelector('#btn-clear-cache').addEventListener('click', () => {
    system.vps.ramUsed = Math.max(450, system.vps.ramUsed - 32);
    addActivityLog('[Maintenance] Cleared temp cache (-32 MB RAM)');
    showToast('Temp cache cleared');
    renderSystemPage(container);
  });
}
