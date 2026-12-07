'use client';

import React, { useEffect, useState } from 'react';
import { RefreshCw, Lock, Save, KeyRound, Cpu, Route } from 'lucide-react';
import { useWorkspace, maskSecret } from '@/context/WorkspaceContext';
import { ConflictDialog } from '@/components/ConflictDialog';
import { apiRequest, ETagConflictError } from '@/lib/apiClient';

function formatIdr(amount: number) {
  return `Rp${Math.round(amount).toLocaleString('id-ID')}`;
}

function getBarClass(rawClass: string) {
  if (rawClass.includes('orange')) return 'bar--coral';
  if (rawClass.includes('pink')) return 'bar--mint';
  return 'bar--sky';
}

export function ApiPage() {
  const {
    state,
    showToast,
    readOnly,
    etags,
    openConfirmModal,
    refreshUsage,
    refreshModels,
  } = useWorkspace();
  const { apiUsage } = state;

  const [selectedKey, setSelectedKey] = useState('');
  const [newVal, setNewVal] = useState('');
  const [conflictOpen, setConflictOpen] = useState(false);

  const [llmProvider, setLlmProvider] = useState('');
  const [modelDefault, setModelDefault] = useState('');
  const [modelEscalation, setModelEscalation] = useState('');
  const [openaiBaseUrl, setOpenaiBaseUrl] = useState('');
  const [modelInputMode, setModelInputMode] = useState<'dropdown' | 'manual'>('dropdown');
  const [refreshingModels, setRefreshingModels] = useState(false);
  const [nineRouter, setNineRouter] = useState<{ online: boolean; baseUrl: string; models: string[] }>({
    online: false,
    baseUrl: 'http://127.0.0.1:20128/v1',
    models: [],
  });

  const loadNineRouter = async () => {
    try {
      const res = await apiRequest<{ online: boolean; base_url: string; models: string[] }>('/api/usage/9router');
      setNineRouter({
        online: Boolean(res.data.online),
        baseUrl: res.data.base_url || 'http://127.0.0.1:20128/v1',
        models: res.data.models || [],
      });
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadNineRouter();
  }, []);

  const costIdr = apiUsage.estimatedCostUsd * 16000;
  const totalTokensToday = apiUsage.tokenBurn.reduce((sum, r) => sum + r.tokens, 0);

  const submitKeyChange = async (overrideEtag?: string | null) => {
    const keyName = selectedKey.trim().toUpperCase();
    const val = newVal.trim();
    if (!keyName || !val) {
      showToast('Nama key dan nilai baru wajib diisi');
      return;
    }
    try {
      const res = await apiRequest('/api/usage/env', {
        method: 'PUT',
        ifMatch: overrideEtag ?? etags.env,
        body: { [keyName]: val },
      });
      if (res.pendingAction) {
        openConfirmModal(res.pendingAction, () => {
          setNewVal('');
          refreshUsage(0);
        });
      }
    } catch (err: unknown) {
      if (err instanceof ETagConflictError) {
        setConflictOpen(true);
      } else {
        showToast(err instanceof Error ? err.message : 'Gagal menyimpan key');
      }
    }
  };

  const handleSaveEnv = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitKeyChange();
  };

  const handleSaveModels = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: Record<string, string> = {};
    if (llmProvider.trim()) payload.HERMES_LLM_PROVIDER = llmProvider.trim();
    if (modelDefault.trim()) payload.HERMES_MODEL_DEFAULT = modelDefault.trim();
    if (modelEscalation.trim()) payload.HERMES_MODEL_ESCALATION = modelEscalation.trim();
    if (openaiBaseUrl.trim()) payload.OPENAI_BASE_URL = openaiBaseUrl.trim();
    if (Object.keys(payload).length === 0) {
      showToast('Isi minimal satu field model/provider sebelum menyimpan');
      return;
    }
    try {
      const res = await apiRequest('/api/usage/env', {
        method: 'PUT',
        ifMatch: etags.env,
        body: payload,
      });
      if (res.pendingAction) {
        openConfirmModal(res.pendingAction, () => {
          setLlmProvider('');
          setModelDefault('');
          setModelEscalation('');
          setOpenaiBaseUrl('');
          refreshUsage(0);
        });
      }
    } catch (err: unknown) {
      if (err instanceof ETagConflictError) {
        setConflictOpen(true);
      } else {
        showToast(err instanceof Error ? err.message : 'Gagal menyimpan model default');
      }
    }
  };

  const envMap = new Map(apiUsage.envKeys.map((k) => [k.key, k]));
  const dropdownModels =
    openaiBaseUrl.trim() === nineRouter.baseUrl && nineRouter.models.length > 0
      ? nineRouter.models
      : apiUsage.liveModels;

  return (
    <>
      <div className="grid-2col grid-2col--equal">
        {/* Left Column: Usage Monitoring & Rate Limits (D-07: no budget/limit controls) */}
        <section className="fluid-sheet">
          <div className="sheet-head">
            <h2 className="sheet-title">Usage &amp; Rate Limits</h2>
            <button
              type="button"
              className="soft-btn soft-btn--sm"
              onClick={async () => {
                await refreshUsage(1);
                showToast('Data usage dan rate-limit diperbarui');
              }}
            >
              <RefreshCw size={13} strokeWidth={2} />
              <span>Refresh All</span>
            </button>
          </div>

          <div className="sheet-body">
            <div className="balance-grid">
              <div className="soft-stat-card soft-stat-card--dark">
                <div className="flex-between">
                  <span className="text-xs" style={{ fontWeight: 700, color: 'rgba(255,255,255,0.72)' }}>
                    Estimasi Biaya Hari Ini
                  </span>
                  <span className="flex-row text-xs" style={{ color: '#6ee7b7', gap: 5 }}>
                    <span className="dot dot--mint" /> Monitor Only
                  </span>
                </div>
                <div className="balance-amount" style={{ color: '#ffffff' }}>
                  ${apiUsage.estimatedCostUsd.toFixed(4)}
                </div>
                <div className="text-xs tabular" style={{ color: 'rgba(255,255,255,0.72)' }}>
                  {formatIdr(costIdr)} · {apiUsage.date || 'hari ini'}
                </div>
              </div>

              <div className="soft-stat-card">
                <div className="flex-between">
                  <span className="text-xs" style={{ fontWeight: 700, color: 'var(--ink-secondary)' }}>
                    Total Token Hari Ini
                  </span>
                  <span className="tag tag--mint">D-07</span>
                </div>
                <div className="balance-amount">{totalTokensToday.toLocaleString('id-ID')}</div>
                <div className="text-xs text-secondary">Tanpa pemblokiran kuota harian</div>
              </div>
            </div>
          </div>

          <div className="sheet-section">
            <h3 className="sheet-title" style={{ fontSize: '0.94rem' }}>
              Live Rate-Limits (Snapshot Pasif)
            </h3>

            {apiUsage.rateLimits.length === 0 ? (
              <div className="text-xs text-muted">Belum ada snapshot header rate-limit hari ini.</div>
            ) : (
              apiUsage.rateLimits.map((rl) => (
                <div key={rl.id} className="rate-limit-item">
                  <div className="flex-between text-xs">
                    <span style={{ fontWeight: 700 }}>{rl.label}</span>
                    <span className="mono text-muted">{rl.metric}</span>
                  </div>
                  <div className="bar-track">
                    <div className={`bar-fill ${getBarClass(rl.colorClass)}`} style={{ width: `${rl.percent}%` }} />
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Right Column: Token Burn + API Key Vault */}
        <div className="col-stack">
          <section className="fluid-sheet">
            <div className="sheet-head">
              <h2 className="sheet-title">Token Burn per Agent</h2>
              <span className="tag tag--soft">{apiUsage.tokenBurn.length} agen</span>
            </div>
            <div className="sheet-body">
              {apiUsage.tokenBurn.length === 0 ? (
                <div className="text-xs text-muted">Belum ada pemakaian token tercatat hari ini.</div>
              ) : (
                apiUsage.tokenBurn.map((row) => (
                  <div key={row.handle} className="rate-limit-item">
                    <div className="flex-between text-xs">
                      <span className="mono" style={{ fontWeight: 700 }}>{row.handle}</span>
                      <span className="mono text-secondary">
                        {row.tokens.toLocaleString('id-ID')} tok · {row.calls} calls · ${row.costUsd.toFixed(4)}
                      </span>
                    </div>
                    <div className="bar-track">
                      <div className={`bar-fill ${getBarClass(row.colorClass)}`} style={{ width: `${row.percent}%` }} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="fluid-sheet" style={{ flexShrink: 0 }}>
            <div className="sheet-head">
              <h2 className="sheet-title">
                <Cpu size={15} strokeWidth={2} color="var(--sky)" />
                <span>Model &amp; Provider Defaults</span>
              </h2>
              <div className="flex-row" style={{ gap: 6 }}>
                <div className="segmented" role="group" aria-label="Mode pilih model">
                  <button
                    type="button"
                    className={`segmented-item ${modelInputMode === 'dropdown' ? 'is-active' : ''}`}
                    onClick={() => setModelInputMode('dropdown')}
                  >
                    <span>Dropdown</span>
                  </button>
                  <button
                    type="button"
                    className={`segmented-item ${modelInputMode === 'manual' ? 'is-active' : ''}`}
                    onClick={() => setModelInputMode('manual')}
                  >
                    <span>Manual</span>
                  </button>
                </div>
                <button
                  type="button"
                  className="soft-btn soft-btn--sm"
                  disabled={refreshingModels}
                  title="Ambil daftar model aktif terbaru dari provider"
                  onClick={async () => {
                    setRefreshingModels(true);
                    await refreshModels(1);
                    setRefreshingModels(false);
                    showToast('Daftar model aktif diperbarui');
                  }}
                >
                  <RefreshCw size={12} className={refreshingModels ? 'spin' : undefined} />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveModels} className="sheet-body" style={{ flex: 'none' }}>
              <div
                className="flex-between"
                style={{
                  padding: '8px 10px',
                  borderRadius: 8,
                  background: 'var(--canvas)',
                  marginBottom: 10,
                  flexWrap: 'wrap',
                  gap: 8,
                }}
              >
                <div className="flex-row" style={{ gap: 8 }}>
                  <Route size={14} strokeWidth={2} color="var(--sky)" />
                  <span className={`dot ${nineRouter.online ? 'dot--mint' : 'dot--coral'}`} />
                  <span className="text-xs" style={{ fontWeight: 700 }}>
                    9Router ({nineRouter.online ? `${nineRouter.models.length} model` : 'Offline'})
                  </span>
                  <span className="mono text-xs text-muted">{nineRouter.baseUrl}</span>
                </div>
                <button
                  type="button"
                  className="soft-btn soft-btn--sm"
                  disabled={readOnly || !nineRouter.online}
                  onClick={() => {
                    setLlmProvider('openai');
                    setOpenaiBaseUrl(nineRouter.baseUrl);
                    if (nineRouter.models.length > 0 && !modelDefault) {
                      setModelDefault(nineRouter.models[0]);
                    }
                    setModelInputMode('dropdown');
                    showToast('Preset 9Router diisi — klik Simpan Model Defaults untuk menerapkan');
                  }}
                >
                  <span>Gunakan 9Router</span>
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
                <label className="field-group">
                  <span className="field-label">
                    LLM Provider {envMap.get('HERMES_LLM_PROVIDER')?.isSet ? `(${envMap.get('HERMES_LLM_PROVIDER')?.maskedValue})` : '(belum diisi)'}
                  </span>
                  <input
                    type="text"
                    className="input mono"
                    disabled={readOnly}
                    placeholder="openai / openrouter / anthropic"
                    value={llmProvider}
                    onChange={(e) => setLlmProvider(e.target.value)}
                  />
                </label>

                <label className="field-group">
                  <span className="field-label">
                    Model Default {envMap.get('HERMES_MODEL_DEFAULT')?.isSet ? `(${envMap.get('HERMES_MODEL_DEFAULT')?.maskedValue})` : '(belum diisi)'}
                  </span>
                  {modelInputMode === 'dropdown' && dropdownModels.length > 0 ? (
                    <select
                      className="select mono"
                      disabled={readOnly}
                      value={modelDefault}
                      onChange={(e) => {
                        if (e.target.value === '__manual__') {
                          setModelInputMode('manual');
                          setModelDefault('');
                        } else {
                          setModelDefault(e.target.value);
                        }
                      }}
                    >
                      <option value="">-- Pilih model aktif ({dropdownModels.length}) --</option>
                      {dropdownModels.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                      <option value="__manual__">Ketik manual...</option>
                    </select>
                  ) : (
                    <input
                      type="text"
                      className="input mono"
                      disabled={readOnly}
                      placeholder={modelInputMode === 'dropdown' && apiUsage.liveModels.length === 0 ? 'Provider belum mengembalikan daftar model — ketik manual' : 'mis. deepseek-chat / gpt-4o-mini'}
                      value={modelDefault}
                      onChange={(e) => setModelDefault(e.target.value)}
                    />
                  )}
                </label>

                <label className="field-group">
                  <span className="field-label">
                    Model Escalation {envMap.get('HERMES_MODEL_ESCALATION')?.isSet ? `(${envMap.get('HERMES_MODEL_ESCALATION')?.maskedValue})` : '(belum diisi)'}
                  </span>
                  {modelInputMode === 'dropdown' && dropdownModels.length > 0 ? (
                    <select
                      className="select mono"
                      disabled={readOnly}
                      value={modelEscalation}
                      onChange={(e) => {
                        if (e.target.value === '__manual__') {
                          setModelInputMode('manual');
                          setModelEscalation('');
                        } else {
                          setModelEscalation(e.target.value);
                        }
                      }}
                    >
                      <option value="">-- Pilih model aktif ({dropdownModels.length}) --</option>
                      {dropdownModels.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                      <option value="__manual__">Ketik manual...</option>
                    </select>
                  ) : (
                    <input
                      type="text"
                      className="input mono"
                      disabled={readOnly}
                      placeholder={modelInputMode === 'dropdown' && apiUsage.liveModels.length === 0 ? 'Provider belum mengembalikan daftar model — ketik manual' : 'mis. deepseek-reasoner / gpt-4o'}
                      value={modelEscalation}
                      onChange={(e) => setModelEscalation(e.target.value)}
                    />
                  )}
                </label>

                <label className="field-group">
                  <span className="field-label">
                    OpenAI Base URL {envMap.get('OPENAI_BASE_URL')?.isSet ? `(${envMap.get('OPENAI_BASE_URL')?.maskedValue})` : '(opsional)'}
                  </span>
                  <input
                    type="url"
                    className="input mono"
                    disabled={readOnly}
                    placeholder="https://openrouter.ai/api/v1"
                    value={openaiBaseUrl}
                    onChange={(e) => setOpenaiBaseUrl(e.target.value)}
                  />
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="submit"
                  className="soft-btn soft-btn--ink soft-btn--sm"
                  disabled={readOnly || (!llmProvider.trim() && !modelDefault.trim() && !modelEscalation.trim() && !openaiBaseUrl.trim())}
                >
                  <Save size={13} strokeWidth={2} />
                  <span>Simpan Model Defaults ⚠</span>
                </button>
              </div>
            </form>
          </section>

          <section className="fluid-sheet" style={{ flexShrink: 0 }}>
            <div className="sheet-head">
              <h2 className="sheet-title">
                <Lock size={15} strokeWidth={2} color="var(--coral)" />
                <span>API Key Vault (~/.hermes/.env)</span>
              </h2>
              <span className="tag tag--soft">Mode 600 · Masked</span>
            </div>

            <div className="sheet-body">
              <div className="col-stack" style={{ gap: 8, marginBottom: 12 }}>
                {apiUsage.envKeys.map((item) => (
                  <div key={item.key} className="flex-between" style={{ padding: '6px 10px', background: 'var(--canvas)', borderRadius: 8 }}>
                    <div style={{ minWidth: 0 }}>
                      <div className="mono text-xs" style={{ fontWeight: 700 }}>{item.key}</div>
                      <div className="mono text-xs text-muted">
                        {item.isSet ? maskSecret(item.maskedValue) : '(belum diisi)'}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="soft-btn soft-btn--sm"
                      disabled={readOnly}
                      onClick={() => {
                        setSelectedKey(item.key);
                        setNewVal('');
                      }}
                    >
                      <KeyRound size={12} strokeWidth={2} />
                      <span>Ubah</span>
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSaveEnv} className="col-stack" style={{ gap: 8 }}>
                <label className="field-group">
                  <span className="field-label">Key Name</span>
                  <input
                    type="text"
                    className="input mono"
                    placeholder="mis. OPENAI_API_KEY / API_SERVER_KEY"
                    value={selectedKey}
                    onChange={(e) => setSelectedKey(e.target.value)}
                  />
                </label>
                <label className="field-group">
                  <span className="field-label">New Secret Value (tidak ditampilkan ulang)</span>
                  <input
                    type="password"
                    className="input mono"
                    placeholder="Masukkan nilai key baru..."
                    value={newVal}
                    onChange={(e) => setNewVal(e.target.value)}
                  />
                </label>
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="submit"
                    className="soft-btn soft-btn--ink"
                    disabled={readOnly || !selectedKey.trim() || !newVal.trim()}
                  >
                    <Save size={14} strokeWidth={2} />
                    <span>Save &amp; Sync (.env) ⚠</span>
                  </button>
                </div>
              </form>
            </div>
          </section>
        </div>
      </div>

      <ConflictDialog
        open={conflictOpen}
        fileName=".env"
        localContent={`Update key: ${selectedKey}`}
        onClose={() => setConflictOpen(false)}
        onReloadLatest={async () => {
          setConflictOpen(false);
          await refreshUsage(0);
        }}
        onForceOverwrite={async () => {
          setConflictOpen(false);
          const latest = await apiRequest('/api/usage/env');
          await submitKeyChange(latest.etag);
        }}
      />
    </>
  );
}
