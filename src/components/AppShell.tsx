'use client';

import React, { useState, useEffect } from 'react';
import { useWorkspace, formatTokenCount } from '@/context/WorkspaceContext';
import type { PageKey } from '@/types/hermes';
import { CobaltSquiggle, SplitCtaButton } from '@/components/ui/Primitives';
import { WorkspacePage } from '@/components/pages/WorkspacePage';
import { TeamPage } from '@/components/pages/TeamPage';
import { MemoryPage } from '@/components/pages/MemoryPage';
import { ApiPage } from '@/components/pages/ApiPage';
import { SystemPage } from '@/components/pages/SystemPage';

const NAV_ITEMS: Array<{ key: PageKey; label: string; breadcrumb: string }> = [
  { key: 'workspace', label: 'Workspace', breadcrumb: '' },
  { key: 'team', label: 'Team & Skills', breadcrumb: '/ Team & Skills' },
  { key: 'memory', label: 'Memory', breadcrumb: '/ Memory' },
  { key: 'api', label: 'API & Usage', breadcrumb: '/ API & Usage' },
  { key: 'system', label: 'System & MCP', breadcrumb: '/ System & MCP' },
];

export function AppShell() {
  const { state, setState, toasts, showToast, addActivityLog, navigateTo } = useWorkspace();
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

  const handleToggleMode = () => {
    const nextMode = state.mode === 'Fast' ? 'Deep' : 'Fast';
    setState((prev) => ({ ...prev, mode: nextMode }));
    addActivityLog(`[Mode] Switched inference mode to ${nextMode}`);
    showToast(`Mode switched to ${nextMode}`);
  };

  const handleSelectSession = (sessionId: string) => {
    const sess = state.sessions.find((s) => s.id === sessionId);
    setState((prev) => ({
      ...prev,
      activeSessionId: sessionId,
      currentPage: 'workspace',
    }));
    addActivityLog(`[Session] Switched to "${sess?.title || sessionId}"`);
    showToast(`Active session: ${sess?.title || sessionId}`);
    setOpenDrawer('none');
  };

  const handleCreateSession = () => {
    const num = state.sessions.length + 1;
    const id = `session-${Date.now()}`;
    const title = `New Session #${num}`;
    setState((prev) => ({
      ...prev,
      sessions: [{ id, title }, ...prev.sessions],
      messagesBySession: {
        ...prev.messagesBySession,
        [id]: {
          group: [
            {
              sender: '@Lead',
              role: 'agent',
              text: `Sesi baru "${title}" dimulai. Apa fokus kita sekarang?`,
            },
          ],
        },
      },
      activeSessionId: id,
      activeChannel: 'group',
      currentPage: 'workspace',
    }));
    addActivityLog(`[Session] Created "${title}"`);
    showToast(`Created ${title}`);
    setOpenDrawer('none');
  };

  return (
    <div className="app-shell">
      {/* Persistent Top Header Bar */}
      <header className="app-header">
        <div className="header-left">
          <button
            type="button"
            className="icon-btn"
            aria-label="Open Navigation Menu"
            aria-expanded={openDrawer === 'nav'}
            onClick={() => setOpenDrawer((d) => (d === 'nav' ? 'none' : 'nav'))}
          >
            <span className="hamburger-icon" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          </button>

          <div className="brand-breadcrumb">
            <button
              type="button"
              className="brand-title"
              onClick={() => handleNavClick('workspace')}
            >
              <span className="brand-dot" aria-hidden="true" />
              <span>HERMES WORKSPACE</span>
            </button>
            {currentMeta.breadcrumb && (
              <span className="breadcrumb-sep">{currentMeta.breadcrumb}</span>
            )}
          </div>
        </div>

        <div className="header-right">
          <button
            type="button"
            className="header-chip"
            onClick={handleToggleMode}
            title="Toggle Fast / Deep Mode"
          >
            <span className="status-dot status-dot--blue" aria-hidden="true" />
            <span>
              Mode: <strong>{state.mode === 'Fast' ? 'Fast/Deep' : 'Deep'}</strong>
            </span>
          </button>

          <button
            type="button"
            className="header-chip hide-mobile"
            onClick={() => handleNavClick('api')}
            title="View API & Usage"
          >
            <span className="status-dot status-dot--orange" aria-hidden="true" />
            <span className="mono">{formatTokenCount(state.headerTokens)} tok</span>
          </button>

          <button
            type="button"
            className="header-chip hide-mobile"
            onClick={() => handleNavClick('system')}
            title="View VPS Health"
          >
            <span className="status-dot status-dot--green" aria-hidden="true" />
            <span>
              VPS: <strong>{state.vpsStatus}</strong>
            </span>
          </button>

          <button
            type="button"
            className={`header-chip header-chip--session ${openDrawer === 'sessions' ? 'is-active' : ''}`}
            aria-label="Open Sessions & New Chat"
            aria-expanded={openDrawer === 'sessions'}
            onClick={() => setOpenDrawer((d) => (d === 'sessions' ? 'none' : 'sessions'))}
          >
            <span className="status-dot status-dot--pink" aria-hidden="true" />
            <span>Sesi</span>
            <span className="hamburger-icon hamburger-icon--sm" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          </button>
        </div>
      </header>

      {/* Main Viewport */}
      <div className="app-viewport">
        {openDrawer !== 'none' && (
          <div className="overlay-backdrop" onClick={() => setOpenDrawer('none')} />
        )}

        {/* Left Overlay: NAVIGATION MENU */}
        {openDrawer === 'nav' && (
          <aside className="drawer drawer--left" aria-label="Navigation Menu">
            <div className="drawer-header">
              <span className="drawer-title">NAVIGATION MENU</span>
              <button
                type="button"
                className="icon-btn icon-btn--sm"
                aria-label="Close Navigation Menu"
                onClick={() => setOpenDrawer('none')}
              >
                ✕
              </button>
            </div>
            <nav className="drawer-body">
              <ul className="nav-list">
                {NAV_ITEMS.map((item) => {
                  const active = state.currentPage === item.key;
                  return (
                    <li key={item.key}>
                      <button
                        type="button"
                        className={`nav-item ${active ? 'is-active' : ''}`}
                        onClick={() => handleNavClick(item.key)}
                      >
                        <span className="nav-radio" aria-hidden="true" />
                        <span className="nav-item-label">
                          <span>{item.label}</span>
                          {active && <CobaltSquiggle />}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </aside>
        )}

        {/* Right Overlay: SESSIONS & NEW CHAT */}
        {openDrawer === 'sessions' && (
          <aside className="drawer drawer--right" aria-label="Sessions and New Chat">
            <div className="drawer-header">
              <span className="drawer-title">SESSIONS &amp; NEW CHAT</span>
              <button
                type="button"
                className="icon-btn icon-btn--sm"
                aria-label="Close Sessions"
                onClick={() => setOpenDrawer('none')}
              >
                ✕
              </button>
            </div>
            <div className="drawer-body">
              <SplitCtaButton
                icon="+"
                label="New Session"
                block
                onClick={handleCreateSession}
              />
              <div className="drawer-section-label">CHAT SESSIONS</div>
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
                        <span className="session-checkbox" aria-hidden="true" />
                        <span>{s.title}</span>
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
        </main>
      </div>

      {/* Toast Notifications */}
      <div className="toast-container" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}
