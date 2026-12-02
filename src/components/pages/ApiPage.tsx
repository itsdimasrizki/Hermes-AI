'use client';

import React, { useState } from 'react';
import { RefreshCw, Plus, Eye, EyeOff, Lock, Save } from 'lucide-react';
import { useWorkspace, maskSecret } from '@/context/WorkspaceContext';
import { Modal } from '@/components/ui/Primitives';

function formatIdr(amount: number) {
  return `Rp${Math.round(amount).toLocaleString('id-ID')}`;
}

function getGaugeClass(rawClass: string) {
  if (rawClass.includes('orange')) return 'gauge--copper';
  if (rawClass.includes('pink')) return 'gauge--jade';
  return 'gauge--brass';
}

export function ApiPage() {
  const { state, setState, showToast, addActivityLog } = useWorkspace();
  const { apiUsage } = state;

  const [topUpOpen, setTopUpOpen] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState(50000);

  const dsIdr = apiUsage.deepseekBalance * 16000;
  const orIdr = apiUsage.openrouterBalance * 16000;
  const extraUsd = (apiUsage.extraCreditIdr / 16000).toFixed(2);
  const costIdr = apiUsage.estimatedCostUsd * 16000;

  const handleSaveEnv = (e: React.FormEvent) => {
    e.preventDefault();
    setState((prev) => ({
      ...prev,
      apiUsage: {
        ...prev.apiUsage,
        envKeys: prev.apiUsage.envKeys.map((k) => ({ ...k, visible: false })),
      },
    }));
    addActivityLog('[API] Saved & synced ~/.env (lock auto-released)');
    showToast('~/.env tersimpan dan disinkronkan');
  };

  return (
    <>
      <div className="grid-2col grid-2col--equal">
        {/* Left Column: Treasury Balances & Rate Limits */}
        <section className="vellum-folio">
          <div className="vellum-head">
            <h2 className="vellum-title">Credit &amp; Rate Limits</h2>
            <button
              type="button"
              className="guild-btn guild-btn--sm"
              onClick={() => {
                addActivityLog('[API] Refreshed balances & rate-limits');
                showToast('Saldo dan rate-limit diperbarui');
              }}
            >
              <RefreshCw size={13} strokeWidth={1.8} />
              <span>Refresh All</span>
            </button>
          </div>

          <div className="vellum-body">
            <div className="balance-grid">
              <div className="treasury-plaque treasury-plaque--sanctum">
                <div className="flex-between">
                  <span className="text-xs" style={{ fontWeight: 700, color: 'var(--brass-bright)' }}>
                    DeepSeek API
                  </span>
                  <span className="flex-row text-xs" style={{ color: '#34d399', gap: 5 }}>
                    <span className="jewel jewel--jade" /> Active
                  </span>
                </div>
                <div className="balance-amount" style={{ color: 'var(--sanctum-ink)' }}>
                  ${apiUsage.deepseekBalance.toFixed(2)}{' '}
                  <span className="text-sm" style={{ fontWeight: 600, color: 'var(--sanctum-muted)' }}>
                    / ${apiUsage.deepseekCap.toFixed(2)}
                  </span>
                </div>
                <div className="text-xs tabular" style={{ color: '#c8d6dd' }}>
                  {formatIdr(dsIdr)}
                </div>
              </div>

              <div className="treasury-plaque">
                <div className="flex-between">
                  <span className="text-xs" style={{ fontWeight: 700, color: 'var(--ink-secondary)' }}>
                    OpenRouter API
                  </span>
                  <span className="seal-tag seal-tag--jade">Active</span>
                </div>
                <div className="balance-amount">${apiUsage.openrouterBalance.toFixed(2)}</div>
                <div className="text-xs text-secondary tabular">{formatIdr(orIdr)}</div>
              </div>
            </div>
          </div>

          <div className="vellum-section">
            <h3 className="vellum-title" style={{ fontSize: '0.92rem' }}>
              Live Rate-Limits (Remaining)
            </h3>

            {apiUsage.rateLimits.map((rl) => (
              <div key={rl.id} className="rate-limit-item">
                <div className="flex-between text-xs">
                  <span style={{ fontWeight: 700 }}>{rl.label}</span>
                  <span className="mono text-muted">{rl.metric}</span>
                </div>
                {rl.noLimit ? (
                  <div className="flex-between text-xs" style={{ paddingTop: 2 }}>
                    <div className="brass-gauge">
                      <div className="brass-gauge-fill gauge--jade" style={{ width: '100%', opacity: 0.35 }} />
                    </div>
                    <span className="seal-tag seal-tag--jade" style={{ marginLeft: 8 }}>
                      No active limit
                    </span>
                  </div>
                ) : (
                  <div className="flex-row">
                    <div className="brass-gauge">
                      <div
                        className={`brass-gauge-fill ${getGaugeClass(rl.colorClass)}`}
                        style={{ width: `${rl.percent}%` }}
                      />
                    </div>
                    <span className="text-xs mono text-secondary" style={{ width: 34, textAlign: 'right' }}>
                      {rl.percent}%
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div
            className="vellum-section"
            style={{ background: 'var(--amber-tint)', marginTop: 'auto' }}
          >
            <div className="flex-between">
              <div>
                <div className="text-xs" style={{ fontWeight: 700, color: 'var(--amber-ink)' }}>
                  Kredit Tambahan / Token
                </div>
                <div className="text-sm tabular" style={{ marginTop: 2, color: 'var(--ink)' }}>
                  Sisa Saldo: <strong>{formatIdr(apiUsage.extraCreditIdr)}</strong>{' '}
                  <span style={{ color: 'var(--amber-ink)' }}>(~${extraUsd})</span>
                </div>
              </div>
              <button
                type="button"
                className="guild-btn guild-btn--copper guild-btn--sm"
                onClick={() => setTopUpOpen(true)}
              >
                <Plus size={14} strokeWidth={2.2} />
                <span>Top Up Now</span>
              </button>
            </div>
          </div>
        </section>

        {/* Right Column: Token Burn & Sealed Cipher Vault */}
        <section className="vellum-folio">
          <div className="vellum-head">
            <h2 className="vellum-title">Token Analytics &amp; Key Vault</h2>
            <span className="seal-tag seal-tag--vellum tabular">
              Today ${apiUsage.estimatedCostUsd.toFixed(2)} (~{formatIdr(costIdr)})
            </span>
          </div>

          <div className="vellum-body">
            <h3 className="vellum-title" style={{ fontSize: '0.92rem' }}>
              Token Burn by Employee
            </h3>

            {apiUsage.tokenBurn.map((row) => (
              <div key={row.handle} className="burn-row">
                <strong className="mono">{row.handle}</strong>
                <div className="brass-gauge">
                  <div
                    className={`brass-gauge-fill ${getGaugeClass(row.colorClass)}`}
                    style={{ width: `${row.percent}%` }}
                  />
                </div>
                <span className="text-xs mono text-secondary">{row.percent}%</span>
                <span className="text-xs mono text-muted burn-tokens" style={{ textAlign: 'right' }}>
                  {row.tokens.toLocaleString('en-US')} tok
                </span>
              </div>
            ))}
          </div>

          <form className="vellum-section" onSubmit={handleSaveEnv} style={{ flex: 1 }}>
            <div className="flex-between">
              <h3 className="vellum-title" style={{ fontSize: '0.92rem' }}>
                <Lock size={14} strokeWidth={1.8} color="var(--copper)" />
                <span>API Key Vault (~/.env)</span>
              </h3>
              <span className="text-xs text-muted">Write-protected (auto-release lock)</span>
            </div>

            <div className="col-stack" style={{ gap: 8 }}>
              {apiUsage.envKeys.map((item, idx) => (
                <div key={item.key} className="key-row">
                  <div className="key-row-input-wrap">
                    <span className="key-row-label">{item.key}</span>
                    <input
                      type="text"
                      className="key-row-input"
                      value={item.visible ? item.value : maskSecret(item.value)}
                      readOnly={!item.visible}
                      onChange={(e) => {
                        const val = e.target.value;
                        setState((prev) => ({
                          ...prev,
                          apiUsage: {
                            ...prev.apiUsage,
                            envKeys: prev.apiUsage.envKeys.map((k, i) =>
                              i === idx ? { ...k, value: val } : k
                            ),
                          },
                        }));
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    className="guild-btn guild-btn--sm guild-btn--ghost"
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        apiUsage: {
                          ...prev.apiUsage,
                          envKeys: prev.apiUsage.envKeys.map((k, i) =>
                            i === idx ? { ...k, visible: !k.visible } : k
                          ),
                        },
                      }))
                    }
                  >
                    {item.visible ? (
                      <>
                        <EyeOff size={13} strokeWidth={1.8} />
                        <span>Hide</span>
                      </>
                    ) : (
                      <>
                        <Eye size={13} strokeWidth={1.8} />
                        <span>Show</span>
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>

            <div className="flex-between" style={{ marginTop: 'auto', paddingTop: 10 }}>
              <button
                type="button"
                className="guild-btn guild-btn--sm guild-btn--ghost"
                onClick={() => {
                  setState((prev) => ({
                    ...prev,
                    apiUsage: {
                      ...prev.apiUsage,
                      envKeys: prev.apiUsage.envKeys.map((k) => ({ ...k, visible: false })),
                    },
                  }));
                  showToast('Perubahan .env dibatalkan');
                }}
              >
                Cancel
              </button>
              <button type="submit" className="guild-btn guild-btn--copper">
                <Save size={14} strokeWidth={1.9} />
                <span>Save &amp; Sync .env</span>
              </button>
            </div>
          </form>
        </section>
      </div>

      <Modal
        open={topUpOpen}
        title="Top Up Kredit Tambahan"
        onClose={() => setTopUpOpen(false)}
        footer={
          <>
            <button type="button" className="guild-btn" onClick={() => setTopUpOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="guild-btn guild-btn--copper"
              onClick={() => {
                if (topUpAmount > 0) {
                  setState((prev) => ({
                    ...prev,
                    apiUsage: {
                      ...prev.apiUsage,
                      extraCreditIdr: prev.apiUsage.extraCreditIdr + topUpAmount,
                    },
                  }));
                  addActivityLog(`[API] Topped up ${formatIdr(topUpAmount)}`);
                  showToast(`Top up ${formatIdr(topUpAmount)} berhasil`);
                  setTopUpOpen(false);
                }
              }}
            >
              <Plus size={14} strokeWidth={2.2} />
              <span>Confirm Top Up</span>
            </button>
          </>
        }
      >
        <label className="field-group">
          <span className="field-label">Nominal Top Up (IDR)</span>
          <input
            type="number"
            className="input"
            value={topUpAmount}
            min={10000}
            step={10000}
            onChange={(e) => setTopUpAmount(Number(e.target.value))}
          />
        </label>
      </Modal>
    </>
  );
}
