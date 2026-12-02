/**
 * Page Router, Header Breadcrumb & Left/Right Overlay Drawers
 */

import { state, addActivityLog, formatTokenCount } from './state.js';
import { escapeHtml, showToast } from './ui.js';

const PAGE_META = {
  workspace: { label: 'Workspace', breadcrumb: '' },
  team: { label: 'Team & Skills', breadcrumb: '/ Team & Skills' },
  memory: { label: 'Memory', breadcrumb: '/ Memory' },
  api: { label: 'API & Usage', breadcrumb: '/ API & Usage' },
  system: { label: 'System & MCP', breadcrumb: '/ System & MCP' },
};

let pageRenderers = {};

export function registerPages(renderers) {
  pageRenderers = renderers;
}

export function updateHeaderStatus() {
  const modeLabel = document.getElementById('mode-label');
  const tokenEl = document.getElementById('header-token-count');
  const vpsEl = document.getElementById('header-vps-status');

  if (modeLabel) modeLabel.textContent = state.mode === 'Fast' ? 'Fast/Deep' : 'Deep';
  if (tokenEl) tokenEl.textContent = formatTokenCount(state.headerTokens);
  if (vpsEl) vpsEl.textContent = state.vpsStatus;
}

export function closeDrawers() {
  const navDrawer = document.getElementById('drawer-nav');
  const sessionDrawer = document.getElementById('drawer-sessions');
  const backdrop = document.getElementById('overlay-backdrop');
  const navBtn = document.getElementById('btn-nav-toggle');
  const sessionBtn = document.getElementById('btn-session-toggle');

  navDrawer.hidden = true;
  sessionDrawer.hidden = true;
  backdrop.hidden = true;
  navBtn.setAttribute('aria-expanded', 'false');
  sessionBtn.setAttribute('aria-expanded', 'false');
  sessionBtn.classList.remove('is-active');
}

export function toggleDrawer(which) {
  const navDrawer = document.getElementById('drawer-nav');
  const sessionDrawer = document.getElementById('drawer-sessions');
  const backdrop = document.getElementById('overlay-backdrop');
  const navBtn = document.getElementById('btn-nav-toggle');
  const sessionBtn = document.getElementById('btn-session-toggle');

  const isNav = which === 'nav';
  const target = isNav ? navDrawer : sessionDrawer;
  const shouldOpen = target.hidden;

  closeDrawers();

  if (shouldOpen) {
    target.hidden = false;
    backdrop.hidden = false;
    if (isNav) {
      navBtn.setAttribute('aria-expanded', 'true');
    } else {
      sessionBtn.setAttribute('aria-expanded', 'true');
      sessionBtn.classList.add('is-active');
      renderSessionsDrawer();
    }
  }
}

export function renderSessionsDrawer() {
  const list = document.getElementById('session-list');
  if (!list) return;

  list.innerHTML = state.sessions
    .map(
      (s) => `
      <li>
        <button
          type="button"
          class="session-item ${s.id === state.activeSessionId ? 'is-active' : ''}"
          data-session-id="${escapeHtml(s.id)}"
        >
          <span class="session-checkbox" aria-hidden="true"></span>
          <span>${escapeHtml(s.title)}</span>
        </button>
      </li>
    `
    )
    .join('');
}

export function navigateTo(pageKey) {
  if (!PAGE_META[pageKey]) pageKey = 'workspace';
  state.currentPage = pageKey;

  // Update breadcrumb
  const breadcrumb = document.getElementById('header-breadcrumb');
  const meta = PAGE_META[pageKey];
  if (meta.breadcrumb) {
    breadcrumb.textContent = meta.breadcrumb;
    breadcrumb.hidden = false;
  } else {
    breadcrumb.textContent = '';
    breadcrumb.hidden = true;
  }

  // Update nav active states
  document.querySelectorAll('#nav-menu-list .nav-item').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.nav === pageKey);
  });

  // Render active page
  const container = document.getElementById('page-container');
  const renderer = pageRenderers[pageKey];
  if (renderer && container) {
    renderer(container);
  }

  closeDrawers();
}

export function initNavigationEvents() {
  document.getElementById('btn-nav-toggle').addEventListener('click', () => toggleDrawer('nav'));
  document.getElementById('btn-nav-close').addEventListener('click', closeDrawers);
  document.getElementById('btn-session-toggle').addEventListener('click', () => toggleDrawer('sessions'));
  document.getElementById('btn-session-close').addEventListener('click', closeDrawers);
  document.getElementById('overlay-backdrop').addEventListener('click', closeDrawers);

  // Navigation buttons (Left drawer + header links)
  document.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', () => {
      navigateTo(el.dataset.nav);
    });
  });

  // Mode toggle pill
  document.getElementById('btn-mode-toggle').addEventListener('click', () => {
    state.mode = state.mode === 'Fast' ? 'Deep' : 'Fast';
    updateHeaderStatus();
    addActivityLog(`[Mode] Switched inference mode to ${state.mode}`);
    showToast(`Mode switched to ${state.mode}`);
    if (state.currentPage === 'workspace') {
      navigateTo('workspace');
    }
  });

  // Sessions list click
  document.getElementById('session-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-session-id]');
    if (!btn) return;
    state.activeSessionId = btn.dataset.sessionId;
    const session = state.sessions.find((s) => s.id === state.activeSessionId);
    addActivityLog(`[Session] Switched to "${session?.title || state.activeSessionId}"`);
    showToast(`Active session: ${session?.title}`);
    navigateTo('workspace');
  });

  // + New Session button
  document.getElementById('btn-new-session').addEventListener('click', () => {
    const num = state.sessions.length + 1;
    const id = `session-${Date.now()}`;
    const title = `New Session #${num}`;
    state.sessions.unshift({ id, title });
    state.messagesBySession[id] = {
      group: [{ sender: '@Lead', role: 'agent', text: `Sesi baru "${title}" dimulai. Apa fokus kita sekarang?` }],
    };
    state.activeSessionId = id;
    state.activeChannel = 'group';
    addActivityLog(`[Session] Created "${title}"`);
    showToast(`Created ${title}`);
    navigateTo('workspace');
  });

  // Escape key closes overlays and modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeDrawers();
      const modal = document.getElementById('modal-root');
      if (modal) modal.hidden = true;
    }
  });

  renderSessionsDrawer();
  updateHeaderStatus();
}
