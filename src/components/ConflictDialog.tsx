'use client';

import React, { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from '@/components/ui/Primitives';

export function ConflictDialog({
  open,
  fileName,
  localContent,
  latestContent = '',
  onReloadLatest,
  onForceOverwrite,
  onClose,
}: {
  open: boolean;
  fileName: string;
  localContent: string;
  latestContent?: string;
  onReloadLatest: () => void;
  onForceOverwrite: () => void;
  onClose: () => void;
}) {
  const [showDiff, setShowDiff] = useState(false);
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);

  return (
    <Modal
      open={open}
      title={`Konflik Versi (409) — ${fileName}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="soft-btn soft-btn--sm" onClick={() => setShowDiff((v) => !v)}>
            {showDiff ? 'Tutup Selisih' : 'Lihat Selisih'}
          </button>
          <button type="button" className="soft-btn soft-btn--sm soft-btn--ink" onClick={onReloadLatest}>
            Muat Ulang Terbaru
          </button>
          {!confirmOverwrite ? (
            <button
              type="button"
              className="soft-btn soft-btn--sm soft-btn--coral"
              onClick={() => setConfirmOverwrite(true)}
            >
              Timpa...
            </button>
          ) : (
            <button
              type="button"
              className="soft-btn soft-btn--sm soft-btn--coral"
              onClick={() => {
                setConfirmOverwrite(false);
                onForceOverwrite();
              }}
            >
              Konfirmasi Timpa
            </button>
          )}
        </>
      }
    >
      <div className="col-stack" style={{ gap: 10 }}>
        <div className="flex-row" style={{ gap: 8 }}>
          <AlertTriangle size={18} color="var(--coral)" />
          <span className="text-sm">
            File ini sudah berubah di tab/proses lain sejak terakhir dimuat.
          </span>
        </div>
        {showDiff && (
          <div className="grid-2col grid-2col--equal" style={{ gap: 10 }}>
            <div>
              <div className="text-xs text-muted" style={{ marginBottom: 4 }}>Versi Lokal Anda</div>
              <pre className="mono text-xs" style={{ background: 'var(--canvas)', padding: 8, borderRadius: 8, maxHeight: 180, overflow: 'auto' }}>
                {localContent}
              </pre>
            </div>
            <div>
              <div className="text-xs text-muted" style={{ marginBottom: 4 }}>Versi Server Terbaru</div>
              <pre className="mono text-xs" style={{ background: 'var(--canvas)', padding: 8, borderRadius: 8, maxHeight: 180, overflow: 'auto' }}>
                {latestContent || '(Klik Muat Ulang untuk mengambil versi server)'}
              </pre>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
