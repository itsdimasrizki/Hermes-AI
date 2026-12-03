'use client';

import React, { useEffect, useState } from 'react';
import { ShieldAlert, Check, X } from 'lucide-react';
import { Modal } from '@/components/ui/Primitives';
import { confirmAction, PendingActionInfo, rejectAction } from '@/lib/apiClient';

export function ConfirmModal({
  action,
  onClose,
  onResolved,
}: {
  action: PendingActionInfo | null;
  onClose: () => void;
  onResolved?: (res: { decision: 'approved' | 'rejected'; data?: unknown }) => void;
}) {
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!action) return;
    setError(null);
    const tick = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(action.expires_at).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(diff);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [action]);

  const isWebOrigin = action?.surface === 'web';
  const expired = secondsLeft <= 0;

  const handleDecision = async (decision: 'approve' | 'reject') => {
    if (!action) return;
    setBusy(true);
    setError(null);
    try {
      const res =
        decision === 'approve'
          ? await confirmAction(action.action_id)
          : await rejectAction(action.action_id);
      onResolved?.({
        decision: decision === 'approve' ? 'approved' : 'rejected',
        data: res.data,
      });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal memproses konfirmasi');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={Boolean(action)}
      title={`Konfirmasi Aksi (${action?.kind || ''})`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="soft-btn" disabled={busy} onClick={onClose}>
            Tutup
          </button>
          <button
            type="button"
            className="soft-btn soft-btn--coral"
            disabled={busy || !isWebOrigin || expired}
            onClick={() => handleDecision('reject')}
          >
            <X size={14} strokeWidth={2.2} />
            <span>Tolak</span>
          </button>
          <button
            type="button"
            className="soft-btn soft-btn--ink"
            disabled={busy || !isWebOrigin || expired}
            onClick={() => handleDecision('approve')}
          >
            <Check size={14} strokeWidth={2.2} />
            <span>Setujui</span>
          </button>
        </>
      }
    >
      <div className="col-stack" style={{ gap: 10 }}>
        <div className="flex-row" style={{ gap: 8, alignItems: 'flex-start' }}>
          <ShieldAlert size={18} strokeWidth={2} color="var(--coral)" style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ fontWeight: 600 }}>{action?.summary}</div>
        </div>
        <div className="text-xs text-muted">
          {expired
            ? 'Kedaluwarsa — aksi dibatalkan otomatis.'
            : `Kedaluwarsa dalam ${secondsLeft} detik · Permukaan asal: ${action?.surface}`}
        </div>
        {!isWebOrigin && action && (
          <div className="tag tag--coral">
            Hanya bisa dikonfirmasi dari permukaan asal ({action.surface})
          </div>
        )}
        {error && <div className="text-xs" style={{ color: 'var(--coral)' }}>{error}</div>}
      </div>
    </Modal>
  );
}
