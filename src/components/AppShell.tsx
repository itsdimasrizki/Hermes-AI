'use client';

import React, { useState, useEffect } from 'react';
import {
  Menu,
  X,
  Plus,
  LayoutGrid,
  Users,
  BookOpen,
  Coins,
  Cpu,
  ScrollText,
  MessageSquare,
  PanelRight,
  Check,
} from 'lucide-react';
import { useWorkspace, formatTokenCount } from '@/context/WorkspaceContext';
import type { PageKey } from '@/types/hermes';
import { HermesLogoMark } from '@/components/ui/Primitives';
import { WorkspacePage } from '@/components/pages/WorkspacePage';
import { TeamPage } from '@/components/pages/TeamPage';
import { MemoryPage } from '@/components/pages/MemoryPage';
import { ApiPage } from '@/components/pages/ApiPage';
import { SystemPage } from '@/components/pages/SystemPage';
import { LogsPage } from '@/components/pages/LogsPage';
import { ConfirmModal } from '@/components/ConfirmModal';

const NAV_ITEMS: Array<{
  key: PageKey;
  label: string;
  accent: string;
  Icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
}> = [
  { key: 'workspace', label: 'Workspace', accent: '#0ea5e9', Icon: LayoutGrid },
  { key: 'team', label: 'Team & Skills', accent: '#ff6b4a', Icon: Users },
  { key: 'memory', label: 'Memory', accent: '#12b886', Icon: BookOpen },
  { key: 'api', label: 'API & Usage', accent: '#facc15', Icon: Coins },
  { key: 'system', label: 'System & MCP', accent: '#38bdf8', Icon: Cpu },
  { key: 'logs', label: 'Logs', accent: '#a78bfa', Icon: ScrollText },
];

export function AppShell() {
  const {
    state,
    setState,
    toasts,
    showToast,
    addActivityLog,
    navigateTo,
    bridgeReachable,
    gatewayUp,
    syncthingUp,
    readOnly,
    pendingAction,
    closeConfirmModal,
    onConfirmResolved,
    createNewSession,
    loadSessionHistory,
  } = useWorkspace();
  const [openDrawer, setOpenDrawer] = useState<'none' | 'nav' | 'sessions'>('none');

  const currentMeta = NAV_ITEMS.find((n) => n.key === state.currentPage) || NAV_ITEMS[0];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenDrawer('none');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleNavClick = (key: PageKey) => {
    navigateTo(key);
    setOpenDrawer('none');
  };

  const handleSetMode = (mode: 'Fast' | 'Deep') => {
    if (state.mode === mode) return;
    setState((prev) => ({ ...prev, mode }));
    addActivityLog(`[Mode] Switched inference mode to ${mode}`);
    showToast(`Mode aktif: ${mode}`);
  };

  const handleSelectSession = (sessionId: string) => {
    const sess = state.sessions.find((s) => s.id === sessionId);
    setState((prev) => ({
      ...prev,
      activeSessionId: sessionId,
      currentPage: 'workspace',
    }));
    loadSessionHistory(sessionId, state.activeChannel || 'group');
    showToast(`Sesi aktif: ${sess?.title || sessionId}`);
    setOpenDrawer('none');
  };

  const handleCreateSession = async () => {
    const num = state.sessions.length + 1;
    const title = `New Session #${num}`;
    const id = await createNewSession(title);
    if (id) {
      setState((prev) => ({ ...prev, currentPage: 'workspace' }));
      showToast(`Dibuat: ${title}`);
      setOpenDrawer('none');
    }
  };

  return (
    <div className="app-shell" data-mode={state.mode}>
      {/* Floating Pill Command Bar */}
      <header className="app-header">
        <div className="header-left">
          <button
            type="button"
            className="circle-btn"
            aria-label="Open Navigation Menu"
            aria-expanded={openDrawer === 'nav'}
            onClick={() => setOpenDrawer((d) => (d === 'nav' ? 'none' : 'nav'))}
          >
            <Menu size={17} strokeWidth={2} />
          </button>

          <div className="brand-breadcrumb">
            <button
              type="button"
              className="brand-btn"
              onClick={() => handleNavClick('workspace')}
            >
              <HermesLogoMark />
              <span>Hermes</span>
            </button>

            {state.currentPage !== 'workspace' && (
              <>
                <span className="breadcrumb-slash" aria-hidden="true">
                  /
                </span>
                <span className="breadcrumb-current">{currentMeta.label}</span>
              </>
            )}

            <span
              className={`tag ${!readOnly ? 'tag--mint' : 'tag--coral'} hide-mobile`}
              title="Status koneksi realtime ke vm-hermes bridge"
            >
              {!bridgeReachable ? 'Offline' : !gatewayUp ? 'Degraded' : 'Live'}
            </span>
          </div>
        </div>

        <div className="header-right">
          <div className="mode-pill-switch" role="group" aria-label="Inference mode">
            <button
              type="button"
              className={`mode-pill-btn ${state.mode === 'Fast' ? 'is-active' : ''}`}
              onClick={() => handleSetMode('Fast')}
            >
              Fast
            </button>
            <button
              type="button"
              className={`mode-pill-btn ${state.mode === 'Deep' ? 'is-active' : ''}`}
              onClick={() => handleSetMode('Deep')}
            >
              Deep
            </button>
          </div>

          <button
            type="button"
            className="top-pill hide-mobile mono"
            onClick={() => handleNavClick('api')}
            title="Lihat API & Usage"
          >
            <span className="dot dot--coral" aria-hidden="true" />
            <span>{formatTokenCount(state.headerTokens)} tok</span>
          </button>

          <button
            type="button"
            className="top-pill hide-mobile"
            onClick={() => handleNavClick('system')}
            title="Lihat VPS Health"
          >
            <span className="dot dot--mint" aria-hidden="true" />
            <span>VPS {state.vpsStatus}</span>
          </button>

          <button
            type="button"
            className={`top-pill top-pill--sesi ${openDrawer === 'sessions' ? 'is-active' : ''}`}
            aria-label="Open Sessions & New Chat"
            aria-expanded={openDrawer === 'sessions'}
            onClick={() => setOpenDrawer((d) => (d === 'sessions' ? 'none' : 'sessions'))}
          >
            <PanelRight size={14} strokeWidth={2} />
            <span>Sesi</span>
          </button>
        </div>
      </header>

      {/* StatusBanner (D-05) */}
      {!bridgeReachable && (
        <div
          role="alert"
          style={{
            background: '#fee2e2',
            color: '#991b1b',
            padding: '8px 18px',
            fontSize: '0.84rem',
            fontWeight: 600,
            textAlign: 'center',
            borderBottom: '1px solid rgba(153,27,27,0.18)',
          }}
        >
          Bridge tidak terjangkau — semua tombol tulis dinonaktifkan (mode read-only).
        </div>
      )}
      {bridgeReachable && !gatewayUp && (
        <div
          role="alert"
          style={{
            background: '#fef3c7',
            color: '#92400e',
            padding: '8px 18px',
            fontSize: '0.84rem',
            fontWeight: 600,
            textAlign: 'center',
            borderBottom: '1px solid rgba(146,64,14,0.18)',
          }}
        >
          Gateway down — chat dan tombol tulis dinonaktifkan; halaman baca tetap berjalan.
        </div>
      )}
      {bridgeReachable && gatewayUp && !syncthingUp && state.currentPage === 'memory' && (
        <div
          role="alert"
          style={{
            background: '#fef3c7',
            color: '#92400e',
            padding: '8px 18px',
            fontSize: '0.84rem',
            fontWeight: 600,
            textAlign: 'center',
            borderBottom: '1px solid rgba(146,64,14,0.18)',
          }}
        >
          Syncthing down — editor vault dalam mode read-only.
        </div>
      )}

      {/* Main Viewport */}
      <div className="app-viewport">
        {openDrawer !== 'none' && (
          <div className="overlay-backdrop" onClick={() => setOpenDrawer('none')} />
        )}

        {/* Left Overlay: Navigation Menu */}
        {openDrawer === 'nav' && (
          <aside className="drawer drawer--left" aria-label="Navigation Menu">
            <div className="drawer-header">
              <span className="drawer-title">Workspace</span>
              <button
                type="button"
                className="circle-btn circle-btn--sm circle-btn--ghost"
                aria-label="Close Navigation Menu"
                onClick={() => setOpenDrawer('none')}
              >
                <X size={16} strokeWidth={2} />
              </button>
            </div>
            <nav className="drawer-body">
              <ul className="nav-list">
                {NAV_ITEMS.map((item) => {
                  const active = state.currentPage === item.key;
                  const Icon = item.Icon;
                  return (
                    <li key={item.key}>
                      <button
                        type="button"
                        className={`nav-item ${active ? 'is-active' : ''}`}
                        onClick={() => handleNavClick(item.key)}
                      >
                        <Icon size={17} strokeWidth={1.9} />
                        <span>{item.label}</span>
                        <span
                          className="nav-active-pill"
                          style={{
                            background: active ? item.accent : 'transparent',
                          }}
                          aria-hidden="true"
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </aside>
        )}

        {/* Right Overlay: Sessions & New Chat */}
        {openDrawer === 'sessions' && (
          <aside className="drawer drawer--right" aria-label="Sessions and New Chat">
            <div className="drawer-header">
              <span className="drawer-title">Sessions</span>
              <button
                type="button"
                className="circle-btn circle-btn--sm circle-btn--ghost"
                aria-label="Close Sessions"
                onClick={() => setOpenDrawer('none')}
              >
                <X size={16} strokeWidth={2} />
              </button>
            </div>
            <div className="drawer-body">
              <button
                type="button"
                className="soft-btn soft-btn--ink soft-btn--block"
                disabled={readOnly}
                onClick={handleCreateSession}
              >
                <Plus size={15} strokeWidth={2.2} />
                <span>New Session</span>
              </button>

              <div className="drawer-section-label">Recent Threads</div>
              <ul className="session-list">
                {state.sessions.map((s) => {
                  const active = s.id === state.activeSessionId;
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        className={`session-item ${active ? 'is-active' : ''}`}
                        onClick={() => handleSelectSession(s.id)}
                      >
                        <MessageSquare size={15} strokeWidth={1.8} />
                        <span style={{ flex: 1 }}>{s.title}</span>
                        {active && <Check size={14} strokeWidth={2.2} />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </aside>
        )}

        {/* Active Page Container */}
        <main className="page-container" tabIndex={-1}>
          {state.currentPage === 'workspace' && <WorkspacePage />}
          {state.currentPage === 'team' && <TeamPage />}
          {state.currentPage === 'memory' && <MemoryPage />}
          {state.currentPage === 'api' && <ApiPage />}
          {state.currentPage === 'system' && <SystemPage />}
          {state.currentPage === 'logs' && <LogsPage />}
        </main>
      </div>

      <ConfirmModal
        action={pendingAction}
        onClose={closeConfirmModal}
        onResolved={onConfirmResolved}
      />

      {/* Toast Notifications */}
      <div className="toast-container" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            <span className="dot dot--mint" aria-hidden="true" />
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
