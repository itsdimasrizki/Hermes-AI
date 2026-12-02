/**
 * Page 1: Workspace (Virtual Office 2D + Compact Live Activity Log + Chat Hub)
 * 40:60 split between Virtual Office column and Chat Hub.
 */

import { state, addActivityLog } from '../state.js';
import { escapeHtml } from '../ui.js';
import { updateHeaderStatus } from '../router.js';

function getActiveMessages() {
  if (!state.messagesBySession[state.activeSessionId]) {
    state.messagesBySession[state.activeSessionId] = { group: [] };
  }
  const sessionBucket = state.messagesBySession[state.activeSessionId];
  if (!sessionBucket[state.activeChannel]) {
    sessionBucket[state.activeChannel] = [];
  }
  return sessionBucket[state.activeChannel];
}

function getChannelTitle() {
  if (state.activeChannel === 'group') {
    const sess = state.sessions.find((s) => s.id === state.activeSessionId);
    return sess && sess.id !== 'session-group-all' ? `Main Group — ${sess.title}` : 'Main Group';
  }
  const emp = state.employees.find((e) => e.id === state.activeChannel);
  return emp ? `${emp.name} (${emp.handle})` : 'Direct Message';
}

function renderStickAgent(emp, x, y, isSelected) {
  const nameLabel = emp.shortName || emp.name;
  const roleLabel = emp.role || 'Agent';

  return `
    <g
      class="office-agent ${isSelected ? 'is-active' : ''}"
      data-agent-id="${escapeHtml(emp.id)}"
      transform="translate(${x}, ${y})"
      role="button"
      tabindex="0"
      aria-label="${escapeHtml(nameLabel)} - ${escapeHtml(roleLabel)}"
    >
      <!-- Clickable halo -->
      <rect class="agent-halo" x="-34" y="-44" width="68" height="78" rx="8" />

      <!-- Name & Role above head -->
      <text x="0" y="-31" text-anchor="middle" font-size="10.5" font-weight="800" fill="#18181b">${escapeHtml(nameLabel)}</text>
      <text x="0" y="-21" text-anchor="middle" font-size="8.2" fill="#52525b">${escapeHtml(roleLabel)}</text>

      <!-- Stick Figure (Orang Lidi) -->
      <!-- Head -->
      <circle cx="0" cy="-9" r="6" fill="#ffffff" stroke="#18181b" stroke-width="1.8" />
      <!-- Body -->
      <line x1="0" y1="-3" x2="0" y2="14" stroke="#18181b" stroke-width="1.8" stroke-linecap="round" />
      <!-- Arms -->
      <line x1="-10" y1="3" x2="10" y2="3" stroke="#18181b" stroke-width="1.8" stroke-linecap="round" />
      <!-- Legs -->
      <line x1="0" y1="14" x2="-7" y2="27" stroke="#18181b" stroke-width="1.8" stroke-linecap="round" />
      <line x1="0" y1="14" x2="7" y2="27" stroke="#18181b" stroke-width="1.8" stroke-linecap="round" />
    </g>
  `;
}

function renderOfficeSvg() {
  // Preset room spots for agents (Command Room, Dev Workspace, Ops Room, Lounge)
  const roomSpots = [
    { x: 105, y: 102 }, // Command Room (Lead)
    { x: 315, y: 102 }, // Dev Workspace (Dev)
    { x: 105, y: 266 }, // Ops & Server Room (Ops)
    { x: 290, y: 266 }, // Lounge (extra agent 4)
    { x: 355, y: 266 }, // Lounge (extra agent 5)
  ];

  const agentsMarkup = state.employees
    .slice(0, roomSpots.length)
    .map((emp, idx) => {
      const spot = roomSpots[idx];
      const isSelected = state.selectedOfficeAgentId === emp.id;
      return renderStickAgent(emp, spot.x, spot.y, isSelected);
    })
    .join('');

  return `
    <svg class="office-svg" viewBox="0 0 420 330" xmlns="http://www.w3.org/2000/svg" aria-label="Virtual Office 2D Top-Down Floorplan">
      <!-- Outer Office Boundary (Top-Down) -->
      <rect x="8" y="8" width="404" height="314" rx="6" fill="#ffffff" stroke="#27272a" stroke-width="2.2" />

      <!-- Interior Partition Walls with Doorway Gaps -->
      <!-- Vertical center wall (top & bottom segments with hallway gap) -->
      <line x1="210" y1="8" x2="210" y2="128" stroke="#27272a" stroke-width="2" />
      <line x1="210" y1="196" x2="210" y2="322" stroke="#27272a" stroke-width="2" />
      <!-- Horizontal middle wall (left & right segments with doorways) -->
      <line x1="8" y1="164" x2="84" y2="164" stroke="#27272a" stroke-width="2" />
      <line x1="126" y1="164" x2="292" y2="164" stroke="#27272a" stroke-width="2" />
      <line x1="334" y1="164" x2="412" y2="164" stroke="#27272a" stroke-width="2" />

      <!-- ROOM 1: Command Room (Top-Left) -->
      <text x="18" y="24" font-size="9.5" font-weight="700" fill="#52525b">COMMAND ROOM</text>
      <!-- Top-down meeting table -->
      <rect x="52" y="34" width="106" height="28" rx="5" fill="#fafaf9" stroke="#27272a" stroke-width="1.3" />
      <rect x="74" y="42" width="62" height="12" rx="2" fill="none" stroke="#a1a1aa" stroke-width="1" />

      <!-- ROOM 2: Dev Workspace (Top-Right) -->
      <text x="222" y="24" font-size="9.5" font-weight="700" fill="#52525b">DEV WORKSPACE</text>
      <!-- Top-down dual monitor desk -->
      <rect x="255" y="34" width="120" height="28" rx="3" fill="#fafaf9" stroke="#27272a" stroke-width="1.3" />
      <rect x="275" y="40" width="32" height="7" rx="1" fill="#ffffff" stroke="#27272a" stroke-width="1" />
      <rect x="320" y="40" width="32" height="7" rx="1" fill="#ffffff" stroke="#27272a" stroke-width="1" />

      <!-- ROOM 3: Ops & Server Room (Bottom-Left) -->
      <text x="18" y="182" font-size="9.5" font-weight="700" fill="#52525b">OPS &amp; SERVER</text>
      <!-- Top-down server racks -->
      <rect x="20" y="192" width="24" height="58" rx="2" fill="#efefed" stroke="#27272a" stroke-width="1.3" />
      <line x1="24" y1="204" x2="40" y2="204" stroke="#27272a" stroke-width="1" />
      <line x1="24" y1="216" x2="40" y2="216" stroke="#27272a" stroke-width="1" />
      <line x1="24" y1="228" x2="40" y2="228" stroke="#27272a" stroke-width="1" />
      <line x1="24" y1="240" x2="40" y2="240" stroke="#27272a" stroke-width="1" />
      <!-- Ops desk -->
      <rect x="70" y="192" width="90" height="24" rx="3" fill="#fafaf9" stroke="#27272a" stroke-width="1.3" />

      <!-- ROOM 4: Lounge / Rest Area (Bottom-Right) -->
      <text x="222" y="182" font-size="9.5" font-weight="700" fill="#52525b">LOUNGE / REST AREA</text>
      <!-- Top-down L-sofa -->
      <rect x="236" y="194" width="120" height="24" rx="4" fill="#fafaf9" stroke="#27272a" stroke-width="1.3" />
      <line x1="276" y1="194" x2="276" y2="218" stroke="#a1a1aa" stroke-width="1" />
      <line x1="316" y1="194" x2="316" y2="218" stroke="#a1a1aa" stroke-width="1" />
      <!-- Top-down coffee table -->
      <rect x="272" y="226" width="48" height="18" rx="3" fill="#ffffff" stroke="#71717a" stroke-width="1.2" />
      <!-- Potted plant (top-down circle) -->
      <circle cx="384" cy="206" r="10" fill="#fafaf9" stroke="#27272a" stroke-width="1.2" />
      <circle cx="384" cy="206" r="4" fill="none" stroke="#71717a" stroke-width="1" />

      <!-- Agents (Stick Figures) -->
      ${agentsMarkup}
    </svg>
  `;
}

function renderAgentPopoverCard() {
  if (!state.selectedOfficeAgentId) return '';
  const emp = state.employees.find((e) => e.id === state.selectedOfficeAgentId);
  if (!emp) return '';

  const activity =
    emp.currentActivity || `Standby di ${emp.room || 'Workspace'} (${emp.model}).`;

  return `
    <div class="agent-popover-card" id="agent-popover-card" role="dialog" aria-label="Agent Status">
      <div class="agent-popover-header">
        <div class="flex-row">
          <strong>${escapeHtml(emp.name)}</strong>
          <span class="text-xs text-muted">${escapeHtml(emp.handle)}</span>
          <span class="badge badge--ok">${escapeHtml(emp.status || 'Active')}</span>
        </div>
        <button type="button" class="icon-btn icon-btn--sm" id="btn-close-agent-card" aria-label="Close">✕</button>
      </div>
      <div class="text-xs text-muted">
        Ruangan: <strong>${escapeHtml(emp.room || 'Workspace')}</strong> · Model: <span class="mono">${escapeHtml(emp.model)}</span>
      </div>
      <div class="agent-popover-activity">
        <strong>Sedang dikerjakan:</strong> ${escapeHtml(activity)}
      </div>
      <div style="display: flex; justify-content: flex-end;">
        <button type="button" class="btn btn--sm" id="btn-card-dm" data-dm-agent="${escapeHtml(emp.id)}">Buka DM -></button>
      </div>
    </div>
  `;
}

function renderAvatar(emp) {
  if (emp.avatarUrl) {
    return `<span class="avatar-circle"><img src="${escapeHtml(emp.avatarUrl)}" alt="${escapeHtml(emp.shortName)}" /></span>`;
  }
  return `<span class="avatar-circle">${escapeHtml(emp.shortName.slice(0, 2).toUpperCase())}</span>`;
}

export function renderWorkspacePage(container) {
  const messages = getActiveMessages();

  container.innerHTML = `
    <div class="grid-2col grid-2col--workspace">
      <!-- Left Column (40%): Virtual Office 2D + Compact Live Activity Log -->
      <div class="col-stack">
        <section class="panel" style="flex: 1;">
          <div class="panel-header">
            <h2 class="panel-title">Virtual Office 2D</h2>
            <span class="text-xs text-muted">Klik agen untuk lihat aktivitas</span>
          </div>
          <div class="office-stage" id="office-stage">
            ${renderOfficeSvg()}
            ${renderAgentPopoverCard()}
          </div>
        </section>

        <section class="panel panel--compact">
          <div class="panel-header">
            <h2 class="panel-title">Live Activity Log</h2>
            <button type="button" class="btn btn--sm" id="btn-clear-log">Clear</button>
          </div>
          <div class="activity-log" id="activity-log-list">
            ${state.activityLog
              .map(
                (entry) => `
                <div class="activity-log-entry">
                  <span class="activity-time">${escapeHtml(entry.time)}</span>
                  <span>${escapeHtml(entry.text)}</span>
                </div>
              `
              )
              .join('')}
          </div>
        </section>
      </div>

      <!-- Right Column (60%): Chat Hub -->
      <section class="panel chat-hub-panel">
        <div class="panel-header">
          <h2 class="panel-title">Chat Hub</h2>
        </div>

        <div class="chat-hub-layout">
          <!-- Channel Selector -->
          <div class="chat-channels" id="chat-channel-list">
            <button
              type="button"
              class="channel-btn ${state.activeChannel === 'group' ? 'is-active' : ''}"
              data-channel="group"
            >
              <span class="avatar-circle">GR</span>
              <span>Group</span>
            </button>

            ${state.employees
              .map(
                (emp) => `
                <button
                  type="button"
                  class="channel-btn ${state.activeChannel === emp.id ? 'is-active' : ''}"
                  data-channel="${escapeHtml(emp.id)}"
                >
                  ${renderAvatar(emp)}
                  <span>${escapeHtml(emp.shortName)}</span>
                </button>
              `
              )
              .join('')}
          </div>

          <!-- Thread Panel -->
          <div class="chat-thread">
            <div class="chat-thread-header">
              <span>${escapeHtml(getChannelTitle())}</span>
              <span class="badge">${escapeHtml(state.mode)}</span>
            </div>

            <div class="chat-messages" id="chat-messages">
              ${
                messages.length === 0
                  ? `<div class="text-sm text-muted">Belum ada pesan di channel ini. Mulai percakapan di bawah.</div>`
                  : messages
                      .map(
                        (m) => `
                      <div class="chat-bubble chat-bubble--${m.role === 'user' ? 'user' : 'agent'}">
                        <div class="chat-bubble-meta">${escapeHtml(m.sender)}</div>
                        <div>${escapeHtml(m.text)}</div>
                      </div>
                    `
                      )
                      .join('')
              }
            </div>

            <form class="chat-input-bar" id="chat-form">
              <input
                type="text"
                id="chat-input"
                class="input"
                placeholder="Type a message..."
                autocomplete="off"
              />
              <button type="submit" class="btn btn--primary">Send</button>
            </form>
          </div>
        </div>
      </section>
    </div>
  `;

  // Scroll chat to bottom
  const msgList = container.querySelector('#chat-messages');
  if (msgList) msgList.scrollTop = msgList.scrollHeight;

  // Stick-figure agent click -> toggle mini status popover card (does NOT log to Live Activity Log)
  container.querySelectorAll('[data-agent-id]').forEach((agentEl) => {
    const toggleCard = () => {
      const id = agentEl.dataset.agentId;
      state.selectedOfficeAgentId = state.selectedOfficeAgentId === id ? null : id;
      renderWorkspacePage(container);
    };
    agentEl.addEventListener('click', toggleCard);
    agentEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleCard();
      }
    });
  });

  // Popover card close & quick DM button
  container.querySelector('#btn-close-agent-card')?.addEventListener('click', () => {
    state.selectedOfficeAgentId = null;
    renderWorkspacePage(container);
  });

  container.querySelector('#btn-card-dm')?.addEventListener('click', (e) => {
    state.activeChannel = e.currentTarget.dataset.dmAgent;
    state.selectedOfficeAgentId = null;
    renderWorkspacePage(container);
  });

  // Channel buttons click
  container.querySelector('#chat-channel-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-channel]');
    if (!btn) return;
    state.activeChannel = btn.dataset.channel;
    renderWorkspacePage(container);
  });

  // Clear log
  container.querySelector('#btn-clear-log').addEventListener('click', () => {
    state.activityLog = [];
    renderWorkspacePage(container);
  });

  // Chat submit
  container.querySelector('#chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = container.querySelector('#chat-input');
    const text = input.value.trim();
    if (!text) return;

    const bucket = getActiveMessages();
    bucket.push({ sender: 'You', role: 'user', text });

    const responder =
      state.activeChannel === 'group'
        ? state.employees[0]
        : state.employees.find((emp) => emp.id === state.activeChannel) || state.employees[0];

    responder.currentActivity = `Memproses pesan: "${text.slice(0, 60)}"`;

    const replyText = `[${state.mode} Mode · ${responder.model}] Diterima: "${text}". Sedang memproses sesuai SOUL prompt ${responder.handle}.`;
    bucket.push({ sender: responder.handle, role: 'agent', text: replyText });

    state.headerTokens += 120;
    updateHeaderStatus();
    addActivityLog(`[Chat -> ${responder.handle}] "${text.slice(0, 42)}" (+120 tok)`);

    renderWorkspacePage(container);
    container.querySelector('#chat-input')?.focus();
  });
}
