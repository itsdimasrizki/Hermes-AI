'use client';

import React, { useState } from 'react';
import { useWorkspace, maskSecret } from '@/context/WorkspaceContext';
import { Modal, SplitCtaButton } from '@/components/ui/Primitives';

function formatIdr(amount: number) {
  return `Rp${Math.round(amount).toLocaleString('id-ID')}`;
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
    showToast('Saved & synced ~/.env');
  };

  return (
    <>
      <div className="grid-2col grid-2col--equal">
        {/* Left Column: Credit & Rate Limits */}
        <div className="col-stack">
          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">Credit &amp; Rate Limits</h2>
              <button
                type="button"
                className="btn btn--sm"
                onClick={() => {
                  addActivityLog('[API] Refreshed balances & rate-limits');
                  showToast('Refreshed API balances and rate limits');
                }}
              >
                ↻ Refresh All
              </button>
            </div>

            <div className="balance-grid">
              <div className="balance-card balance-card--blue">
                <div className="text-xs">
                  <strong>Credit Balance:</strong>
                </div>
                <div className="text-sm text-muted">DeepSeek API</div>
                <div className="balance-amount">
                  ${apiUsage.deepseekBalance.toFixed(2)}{' '}
                  <span className="text-sm text-muted">/ ${apiUsage.deepseekCap.toFixed(2)}</span>
                </div>
                <div className="text-xs text-muted">
                  Status: <strong style={{ color: '#16a34a' }}>Active</strong> ({formatIdr(dsIdr)})
                </div>
              </div>

              <div className="balance-card balance-card--pink">
                <div className="text-xs">
                  <strong>Credit Balance:</strong>
                </div>
                <div className="text-sm text-muted">OpenRouter API</div>
                <div className="balance-amount">${apiUsage.openrouterBalance.toFixed(2)}</div>
                <div className="text-xs text-muted">
                  Status: <strong style={{ color: '#16a34a' }}>Active</strong> ({formatIdr(orIdr)})
                </div>
              </div>
            </div>

            <div className="subpanel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <strong className="text-sm">Live Rate-Limits (Remaining)</strong>

              {apiUsage.rateLimits.map((rl) => (
                <div key={rl.id} className="rate-limit-item">
                  <div className="flex-between text-xs">
                    <span>{rl.label}</span>
                    <span className="mono">{rl.metric}</span>
                  </div>
                  {rl.noLimit ? (
                    <div
                      className="progress-track"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-end',
                        paddingRight: 8,
                        background: '#e8eeff',
                      }}
                    >
                      <span className="text-xs" style={{ color: '#0038ff', fontWeight: 700 }}>
                        No active limit
                      </span>
                    </div>
                  ) : (
                    <div className="flex-row">
                      <div className="progress-track">
                        <div
                          className={`progress-fill ${rl.colorClass}`}
                          style={{ width: `${rl.percent}%` }}
                        />
                      </div>
                      <span className="text-xs mono" style={{ width: 34, textAlign: 'right' }}>
                        {rl.percent}%
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div>
              <h3 className="panel-title" style={{ marginBottom: 8, fontSize: '0.88rem' }}>
                Kredit Tambahan / Token
              </h3>
              <div
                className="subpanel flex-between"
                style={{ background: '#fffbeb', borderLeft: '5px solid #fee897' }}
              >
                <span className="text-sm">
                  Sisa Saldo: <strong>{formatIdr(apiUsage.extraCreditIdr)}</strong> (~${extraUsd})
                </span>
                <SplitCtaButton
                  icon="+"
                  label="Top Up Now"
                  onClick={() => setTopUpOpen(true)}
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Token Analytics & Key Vault */}
        <div className="col-stack">
          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">Token Analytics &amp; Key Vault</h2>
            </div>

            <div className="subpanel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <strong className="text-sm">Token Burn by Employee (Today)</strong>

              {apiUsage.tokenBurn.map((row) => (
                <div key={row.handle} className="burn-row">
                  <strong className="mono">{row.handle}</strong>
                  <div className="progress-track" style={{ height: 12 }}>
                    <div
                      className={`progress-fill ${row.colorClass}`}
                      style={{ width: `${row.percent}%` }}
                    />
                  </div>
                  <span className="text-xs mono">{row.percent}%</span>
                  <span className="text-xs mono burn-tokens" style={{ textAlign: 'right' }}>
                    {row.tokens.toLocaleString('en-US')} token
                  </span>
                </div>
              ))}

              <div className="text-xs text-muted" style={{ marginTop: 4 }}>
                Estimated Cost Today: <strong>${apiUsage.estimatedCostUsd.toFixed(2)}</strong> (~
                {formatIdr(costIdr)})
              </div>
            </div>

            <form
              className="subpanel"
              onSubmit={handleSaveEnv}
              style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
            >
              <div>
                <strong className="text-sm">API Key Vault (~/.env)</strong>
                <p className="text-xs text-muted" style={{ marginTop: 2 }}>
                  ⚠ Files are write-protected; updates will auto-release lock
                </p>
              </div>

              {apiUsage.envKeys.map((item, idx) => (
                <div key={item.key} className="key-row">
                  <div className="key-row-input-wrap">
                    <span className="key-row-label">{item.key}:</span>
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
                    className="btn btn--sm"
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
                    {item.visible ? 'Hide' : 'Show'}
                  </button>
                </div>
              ))}

              <div className="flex-between" style={{ marginTop: 6 }}>
                <button
                  type="button"
                  className="btn btn--sm"
                  onClick={() => {
                    setState((prev) => ({
                      ...prev,
                      apiUsage: {
                        ...prev.apiUsage,
                        envKeys: prev.apiUsage.envKeys.map((k) => ({ ...k, visible: false })),
                      },
                    }));
                    showToast('Cancelled .env changes');
                  }}
                >
                  Cancel
                </button>
                <SplitCtaButton type="submit" icon="→" label="Save & Sync .env" />
              </div>
            </form>
          </section>
        </div>
      </div>

      {/* Top Up Modal */}
      <Modal
        open={topUpOpen}
        title="Top Up Kredit Tambahan"
        onClose={() => setTopUpOpen(false)}
        footer={
          <>
            <button type="button" className="btn" onClick={() => setTopUpOpen(false)}>
              Cancel
            </button>
            <SplitCtaButton
              icon="+"
              label="Confirm Top Up"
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
            />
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
