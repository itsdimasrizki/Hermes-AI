'use client';

import React, { useEffect } from 'react';
import type { Employee } from '@/types/hermes';

export function SplitCtaButton({
  icon = '→',
  label,
  onClick,
  type = 'button',
  disabled = false,
  block = false,
}: {
  icon?: string;
  label: string;
  onClick?: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  block?: boolean;
}) {
  return (
    <button
      type={type}
      className={`btn-split ${block ? 'btn-split--block' : ''}`}
      onClick={onClick}
      disabled={disabled}
    >
      <span className="btn-split__icon" aria-hidden="true">
        {icon}
      </span>
      <span className="btn-split__label">{label}</span>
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
    size === 'sm' ? 'avatar-circle--sm' : size === 'lg' ? 'avatar-circle--lg' : '';
  const ringColor = employee?.accentColor || accentColor || '#101010';
  const label =
    initials ||
    (employee?.shortName ? employee.shortName.slice(0, 2).toUpperCase() : '--');

  return (
    <span
      className={`avatar-circle ${sizeClass}`}
      style={{ borderColor: ringColor }}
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
            className="icon-btn icon-btn--sm"
            onClick={onClose}
            aria-label="Close"
          >
            ✕
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export function CobaltSquiggle() {
  return (
    <svg
      className="nav-squiggle"
      viewBox="0 0 80 8"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M1 5.5C9 1.5 17 1.5 25 5C33 8.5 41 1.5 49 5C57 8.5 65 1.5 79 4.5"
        stroke="#0038ff"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
