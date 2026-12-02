'use client';

import React, { useState, useEffect } from 'react';
import {
  Menu,
  X,
  Plus,
  Compass,
  Users,
  BookOpen,
  Coins,
  Cpu,
  MessageSquare,
  PanelRight,
  Check,
} from 'lucide-react';
import { useWorkspace, formatTokenCount } from '@/context/WorkspaceContext';
import type { PageKey } from '@/types/hermes';
import { HermesWingedSeal, CelestialAstrolabe } from '@/components/ui/Primitives';
import { WorkspacePage } from '@/components/pages/WorkspacePage';
import { TeamPage } from '@/components/pages/TeamPage';
import { MemoryPage } from '@/components/pages/MemoryPage';
import { ApiPage } from '@/components/pages/ApiPage';
import { SystemPage } from '@/components/pages/SystemPage';

const NAV_ITEMS: Array<{
  key: PageKey;
  label: string;
  accent: string;
  Icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
}> = [
  { key: 'workspace', label: 'Workspace', accent: '#e8bd72', Icon: Compass },
  { key: 'team', label: 'Team & Skills', accent: '#c85332', Icon: Users },
  { key: 'memory', label: 'Memory', accent: '#34d399', Icon: BookOpen },
  { key: 'api', label: 'API & Usage', accent: '#e8bd72', Icon: Coins },
  { key: 'system', label: 'System & MCP', accent: '#38bdf8', Icon: Cpu },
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
    addActivityLog(`[Session] Switched to "${sess?.title || sessionId}"`);
    showToast(`Sesi aktif: ${sess?.title || sessionId}`);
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
    showToast(`Dibuat: ${title}`);
    setOpenDrawer('none');
  };

  return (
    <div className="app-shell">
      <CelestialAstrolabe />

      {/* Guild Masthead */}
      <header className="app-header">
        <div className="header-left">
          <button
            type="button"
            className="icon-crest-btn"
            aria-label="Open Navigation Menu"
            aria-expanded={openDrawer === 'nav'}
            onClick={() => setOpenDrawer((d) => (d === 'nav' ? 'none' : 'nav'))}
          >
            <Menu size={17} strokeWidth={1.8} />
          </button>

          <div className="brand-breadcrumb">
            <button
              type="button"
              className="brand-btn"
              onClick={() => handleNavClick('workspace')}
            >
              <HermesWingedSeal />
              <span className="brand-wordmark">
                <span className="brand-name">HERMES</span>
                <span className="brand-sub">Automata Sanctum</span>
              </span>
            </button>

            {state.currentPage !== 'workspace' && (
              <>
                <span className="breadcrumb-ornament" aria-hidden="true">
                  ◆
                </span>
                <span className="breadcrumb-current">{currentMeta.label}</span>
              </>
            )}

            <span
              className="seal-tag seal-tag--sanctum hide-mobile"
              title="Data simulasi client-side sebelum terhubung ke backend FastAPI"
            >
              Demo
            </span>
          </div>
        </div>

        <div className="header-right">
          {/* Brass 2-Position Mode Rocker */}
          <div className="guild-rocker" role="group" aria-label="Inference mode">
            <button
              type="button"
              className={`guild-rocker-btn ${state.mode === 'Fast' ? 'is-active' : ''}`}
              onClick={() => handleSetMode('Fast')}
            >
              Fast
            </button>
            <button
              type="button"
              className={`guild-rocker-btn ${state.mode === 'Deep' ? 'is-active' : ''}`}
              onClick={() => handleSetMode('Deep')}
            >
              Deep
            </button>
          </div>

          {/* Brass-Bezel Telemetry Dials */}
          <div className="guild-dials hide-mobile">
            <button
              type="button"
              className="guild-dial-btn"
              onClick={() => handleNavClick('api')}
              title="Lihat API & Usage"
            >
              <span className="jewel jewel--brass" aria-hidden="true" />
              <span>{formatTokenCount(state.headerTokens)} tok</span>
            </button>
            <span className="guild-dial-sep" aria-hidden="true" />
            <button
              type="button"
              className="guild-dial-btn"
              onClick={() => handleNavClick('system')}
              title="Lihat VPS Health"
            >
              <span className="jewel jewel--jade" aria-hidden="true" />
              <span>VPS {state.vpsStatus}</span>
            </button>
          </div>

          {/* Sesi Drawer Trigger */}
          <button
            type="button"
            className={`guild-btn guild-btn--sanctum ${openDrawer === 'sessions' ? 'is-active' : ''}`}
            aria-label="Open Sessions & New Chat"
            aria-expanded={openDrawer === 'sessions'}
            onClick={() => setOpenDrawer((d) => (d === 'sessions' ? 'none' : 'sessions'))}
          >
            <PanelRight size={14} strokeWidth={1.9} />
            <span>Sesi</span>
          </button>
        </div>
      </header>

      {/* Main Viewport */}
      <div className="app-viewport">
        {openDrawer !== 'none' && (
          <div className="overlay-backdrop" onClick={() => setOpenDrawer('none')} />
        )}

        {/* Left Overlay: Navigation Menu */}
        {openDrawer === 'nav' && (
          <aside className="drawer drawer--left" aria-label="Navigation Menu">
            <div className="drawer-header">
              <span className="drawer-title">Sanctum Chambers</span>
              <button
                type="button"
                className="icon-crest-btn icon-crest-btn--sm icon-crest-btn--flat"
                aria-label="Close Navigation Menu"
                onClick={() => setOpenDrawer('none')}
              >
                <X size={16} strokeWidth={1.8} />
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
                        <Icon size={17} strokeWidth={1.8} />
                        <span>{item.label}</span>
                        <span
                          className="nav-active-diamond"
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
              <span className="drawer-title">Sessions &amp; New Chat</span>
              <button
                type="button"
                className="icon-crest-btn icon-crest-btn--sm icon-crest-btn--flat"
                aria-label="Close Sessions"
                onClick={() => setOpenDrawer('none')}
              >
                <X size={16} strokeWidth={1.8} />
              </button>
            </div>
            <div className="drawer-body">
              <button
                type="button"
                className="guild-btn guild-btn--brass guild-btn--block"
                onClick={handleCreateSession}
              >
                <Plus size={15} strokeWidth={2.2} />
                <span>New Session</span>
              </button>

              <div className="drawer-section-label">Chat Ledgers</div>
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
                        <MessageSquare size={15} strokeWidth={1.75} />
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
        </main>
      </div>

      {/* Toast Notifications */}
      <div className="toast-container" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            <span className="jewel jewel--brass" aria-hidden="true" />
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
