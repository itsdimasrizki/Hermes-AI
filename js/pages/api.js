/**
 * Page 4: API & Usage (Credit & Rate Limits + Token Analytics & Key Vault)
 * Matches Wireframe #4.
 */

import { state, addActivityLog, maskSecret } from '../state.js';
import { escapeHtml, showToast, openModal } from '../ui.js';

function formatIdr(amount) {
  return `Rp${Math.round(amount).toLocaleString('id-ID')}`;
}

export function renderApiPage(container) {
  const { apiUsage } = state;
  const dsIdr = apiUsage.deepseekBalance * 16000;
  const orIdr = apiUsage.openrouterBalance * 16000;
  const extraUsd = (apiUsage.extraCreditIdr / 16000).toFixed(2);
  const costIdr = apiUsage.estimatedCostUsd * 16000;

  container.innerHTML = `
    <div class="grid-2col grid-2col--equal">
      <!-- Left Column: Credit & Rate Limits -->
      <div class="col-stack">
        <section class="panel">
          <div class="panel-header">
            <h2 class="panel-title">Credit &amp; Rate Limits</h2>
            <button type="button" class="btn btn--sm" id="btn-refresh-api">↻ Refresh All</button>
          </div>

          <div class="balance-grid">
            <div class="subpanel">
              <div class="text-xs"><strong>Credit Balance:</strong></div>
              <div class="text-sm text-muted">DeepSeek API</div>
              <div class="balance-amount">$${apiUsage.deepseekBalance.toFixed(2)} <span class="text-sm text-muted">/ $${apiUsage.deepseekCap.toFixed(2)}</span></div>
              <div class="text-xs text-muted">Status: Active (${formatIdr(dsIdr)})</div>
            </div>

            <div class="subpanel">
              <div class="text-xs"><strong>Credit Balance:</strong></div>
              <div class="text-sm text-muted">OpenRouter API</div>
              <div class="balance-amount">$${apiUsage.openrouterBalance.toFixed(2)}</div>
              <div class="text-xs text-muted">Status: Active (${formatIdr(orIdr)})</div>
            </div>
          </div>

          <div class="subpanel" style="display: flex; flex-direction: column; gap: 12px;">
            <strong class="text-sm">Live Rate-Limits (Remaining)</strong>

            ${apiUsage.rateLimits
              .map(
                (rl) => `
                <div class="rate-limit-item">
                  <div class="flex-between text-xs">
                    <span>${escapeHtml(rl.label)}</span>
                    <span class="mono">${escapeHtml(rl.metric)}</span>
                  </div>
                  ${
                    rl.noLimit
                      ? `<div class="progress-track" style="display:flex;align-items:center;justify-content:flex-end;padding-right:8px;">
                           <span class="text-xs text-muted">No active limit</span>
                         </div>`
                      : `<div class="flex-row">
                           <div class="progress-track">
                             <div class="progress-fill" style="width: ${rl.percent}%;"></div>
                           </div>
                           <span class="text-xs mono" style="width: 34px; text-align: right;">${rl.percent}%</span>
                         </div>`
                  }
                </div>
              `
              )
              .join('')}
          </div>

          <div>
            <h3 class="panel-title" style="margin-bottom: 8px; font-size: var(--text-base);">Kredit Tambahan / Token</h3>
            <div class="subpanel flex-between">
              <span class="text-sm">Sisa Saldo: <strong>${formatIdr(apiUsage.extraCreditIdr)}</strong> (~$${extraUsd})</span>
              <button type="button" class="btn btn--sm" id="btn-topup-now">+ Top Up Now</button>
            </div>
          </div>
        </section>
      </div>

      <!-- Right Column: Token Analytics & Key Vault -->
      <div class="col-stack">
        <section class="panel">
          <div class="panel-header">
            <h2 class="panel-title">Token Analytics &amp; Key Vault</h2>
          </div>

          <div class="subpanel" style="display: flex; flex-direction: column; gap: 10px;">
            <strong class="text-sm">Token Burn by Employee (Today)</strong>

            ${apiUsage.tokenBurn
              .map(
                (row) => `
                <div class="burn-row">
                  <strong class="mono">${escapeHtml(row.handle)}</strong>
                  <div class="progress-track" style="height: 12px;">
                    <div class="progress-fill" style="width: ${row.percent}%;"></div>
                  </div>
                  <span class="text-xs mono">${row.percent}%</span>
                  <span class="text-xs mono burn-tokens" style="text-align: right;">${row.tokens.toLocaleString('en-US')} token</span>
                </div>
              `
              )
              .join('')}

            <div class="text-xs text-muted" style="margin-top: 4px;">
              Estimated Cost Today: <strong>$${apiUsage.estimatedCostUsd.toFixed(2)}</strong> (~${formatIdr(costIdr)})
            </div>
          </div>

          <form class="subpanel" id="env-vault-form" style="display: flex; flex-direction: column; gap: 10px;">
            <div>
              <strong class="text-sm">API Key Vault (~/.env)</strong>
              <p class="text-xs text-muted" style="margin-top: 2px;">
                ⚠ Files are write-protected; updates will auto-release lock
              </p>
            </div>

            ${apiUsage.envKeys
              .map(
                (item, idx) => `
                <div class="key-row">
                  <div class="key-row-input-wrap">
                    <span class="key-row-label">${escapeHtml(item.key)}:</span>
                    <input
                      type="text"
                      class="key-row-input"
                      data-env-index="${idx}"
                      value="${escapeHtml(item.visible ? item.value : maskSecret(item.value))}"
                      ${item.visible ? '' : 'readonly'}
                    />
                  </div>
                  <button type="button" class="btn btn--sm" data-toggle-key="${idx}">
                    ${item.visible ? 'Hide' : 'Show'}
                  </button>
                </div>
              `
              )
              .join('')}

            <div class="flex-between" style="margin-top: 6px;">
              <button type="button" class="btn btn--sm" id="btn-env-cancel">Cancel</button>
              <button type="submit" class="btn btn--primary">Save &amp; Sync .env</button>
            </div>
          </form>
        </section>
      </div>
    </div>
  `;

  // Refresh All
  container.querySelector('#btn-refresh-api').addEventListener('click', () => {
    addActivityLog('[API] Refreshed balances & rate-limits');
    showToast('Refreshed API balances and rate limits');
    renderApiPage(container);
  });

  // Top Up Modal
  container.querySelector('#btn-topup-now').addEventListener('click', () => {
    openModal({
      title: 'Top Up Kredit Tambahan',
      bodyHtml: `
        <label class="field-group">
          <span class="field-label">Nominal Top Up (IDR)</span>
          <input type="number" id="topup-amount" class="input" value="50000" min="10000" step="10000" />
        </label>
      `,
      actions: [
        { label: 'Cancel' },
        {
          label: 'Confirm Top Up',
          primary: true,
          onClick: (bodyEl) => {
            const val = Number(bodyEl.querySelector('#topup-amount')?.value || 0);
            if (val > 0) {
              apiUsage.extraCreditIdr += val;
              addActivityLog(`[API] Topped up ${formatIdr(val)}`);
              showToast(`Top up ${formatIdr(val)} berhasil`);
              renderApiPage(container);
            }
          },
        },
      ],
    });
  });

  // Show / Hide key
  container.querySelectorAll('[data-toggle-key]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.toggleKey);
      const input = container.querySelector(`[data-env-index="${idx}"]`);
      if (apiUsage.envKeys[idx].visible && input) {
        apiUsage.envKeys[idx].value = input.value.trim() || apiUsage.envKeys[idx].value;
      }
      apiUsage.envKeys[idx].visible = !apiUsage.envKeys[idx].visible;
      renderApiPage(container);
    });
  });

  // Cancel env edits
  container.querySelector('#btn-env-cancel').addEventListener('click', () => {
    apiUsage.envKeys.forEach((k) => {
      k.visible = false;
    });
    showToast('Cancelled .env changes');
    renderApiPage(container);
  });

  // Save & Sync .env
  container.querySelector('#env-vault-form').addEventListener('submit', (e) => {
    e.preventDefault();
    apiUsage.envKeys.forEach((item, idx) => {
      if (item.visible) {
        const input = container.querySelector(`[data-env-index="${idx}"]`);
        if (input && input.value.trim()) {
          item.value = input.value.trim();
        }
        item.visible = false;
      }
    });
    addActivityLog('[API] Saved & synced ~/.env (lock auto-released)');
    showToast('Saved & synced ~/.env');
    renderApiPage(container);
  });
}
