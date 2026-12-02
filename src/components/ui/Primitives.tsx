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
  const bgColor = employee?.accentColor || accentColor || '#152329';
  const darkText = ['#d4a253', '#e8bd72', '#c48b31'].includes(bgColor.toLowerCase());
  const label =
    initials ||
    (employee?.shortName ? employee.shortName.slice(0, 2).toUpperCase() : '--');

  return (
    <span
      className={`avatar ${sizeClass}`}
      style={{
        background: employee?.avatarUrl ? '#fbf8f1' : bgColor,
        color: darkText ? '#0c181e' : '#fbf8f1',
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
 * Custom Winged Caduceus / Talaria Seal of Hermes
 */
export function HermesWingedSeal() {
  return (
    <span className="hermes-seal" aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        {/* Left & Right Wings */}
        <path
          d="M11 9.5C8.2 6.4 4.2 5.8 2 7.2C4.2 8.4 6.2 9.8 8.5 11.2C6 11.3 4.2 12 3.2 13.2C5.8 13.5 8.6 13.1 11 11.6"
          stroke="#e8bd72"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M13 9.5C15.8 6.4 19.8 5.8 22 7.2C19.8 8.4 17.8 9.8 15.5 11.2C18 11.3 19.8 12 20.8 13.2C18.2 13.5 15.4 13.1 13 11.6"
          stroke="#e8bd72"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Staff & Apex Orb */}
        <line x1="12" y1="4.5" x2="12" y2="20.5" stroke="#e8bd72" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="12" cy="3.8" r="1.6" fill="#e8bd72" />
        <path
          d="M9.5 15.2C10.8 16.5 13.2 16.5 14.5 15.2M10.2 18.2C11.2 19.1 12.8 19.1 13.8 18.2"
          stroke="#d4a253"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

/**
 * Subtle Celestial Astrolabe Ornament in Sanctum Background
 */
export function CelestialAstrolabe() {
  return (
    <svg
      className="celestial-watermark"
      viewBox="0 0 400 400"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle cx="200" cy="200" r="186" stroke="#d4a253" strokeWidth="1.2" />
      <circle cx="200" cy="200" r="168" stroke="#d4a253" strokeWidth="0.8" strokeDasharray="4 6" />
      <circle cx="200" cy="200" r="126" stroke="#d4a253" strokeWidth="1" />
      <circle cx="200" cy="200" r="72" stroke="#d4a253" strokeWidth="0.9" />
      <ellipse cx="200" cy="200" rx="168" ry="68" transform="rotate(-28 200 200)" stroke="#d4a253" strokeWidth="0.9" />
      <ellipse cx="200" cy="200" rx="168" ry="68" transform="rotate(32 200 200)" stroke="#d4a253" strokeWidth="0.9" />
      <line x1="200" y1="4" x2="200" y2="396" stroke="#d4a253" strokeWidth="0.8" />
      <line x1="4" y1="200" x2="396" y2="200" stroke="#d4a253" strokeWidth="0.8" />
      <polygon points="200,12 205,28 195,28" fill="#d4a253" />
    </svg>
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
            className="icon-crest-btn icon-crest-btn--sm icon-crest-btn--flat"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={16} strokeWidth={1.8} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
