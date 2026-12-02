'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import type { Employee } from '@/types/hermes';

export function Switch({
  checked,
  onChange,
  disabled = false,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className="switch"
      onClick={() => onChange(!checked)}
    >
      <span className="switch-thumb" aria-hidden="true" />
    </button>
  );
}

export function AgentAvatar({
  employee,
  initials,
  accentColor,
  size = 'md',
  title,
}: {
  employee?: Employee | null;
  initials?: string;
  accentColor?: string;
  size?: 'sm' | 'md' | 'lg';
  title?: string;
}) {
  const sizeClass =
    size === 'sm' ? 'avatar--sm' : size === 'lg' ? 'avatar--lg' : '';
  const bgColor = employee?.accentColor || accentColor || '#181a1f';
  const darkText = ['#facc15', '#eab308', '#fde047'].includes(bgColor.toLowerCase());
  const label =
    initials ||
    (employee?.shortName ? employee.shortName.slice(0, 2).toUpperCase() : '--');

  return (
    <span
      className={`avatar ${sizeClass}`}
      style={{
        background: employee?.avatarUrl ? '#ffffff' : bgColor,
        color: darkText ? '#181a1f' : '#ffffff',
      }}
      title={title || employee?.name}
    >
      {employee?.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={employee.avatarUrl} alt={employee.shortName} />
      ) : (
        label
      )}
    </span>
  );
}

/**
 * Modern Minimalist Hermes Wing-Spark Badge
 */
export function HermesLogoMark() {
  return (
    <span className="brand-badge" aria-hidden="true">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
        <path
          d="M4 13.5C7.2 7.5 13.2 4.5 20 5C18.5 9.2 15.6 12.2 11.4 13.5H17.5C15.8 17 12.2 19.2 7.2 19.5C8.4 17.1 8.8 15.2 8.4 13.5H4Z"
          fill="#ffffff"
        />
        <circle cx="18.5" cy="17.5" r="2.2" fill="#ff6b4a" />
      </svg>
    </span>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
  footer,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-dialog" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-header">
          <h3 className="modal-title">{title}</h3>
          <button
            type="button"
            className="circle-btn circle-btn--sm circle-btn--ghost"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={16} strokeWidth={1.9} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
