/**
 * Page 1: Workspace (Spacious 2.5D Virtual Office with Walking Engine + Compact Log + Chat Hub)
 * 40:60 split between Virtual Office column and Chat Hub.
 */

import { state, addActivityLog } from '../state.js';
import { escapeHtml } from '../ui.js';
import { updateHeaderStatus } from '../router.js';

// Spacious 760x580 2.5D Floorplan Room Definitions & Waypoints
const HALLWAY_HUB = { x: 380, y: 290 };

const ROOMS = {
  'Command Room': {
    door: { x: 250, y: 290 },
    entry: { x: 250, y: 235 },
    slots: [
      { x: 115, y: 180 },
      { x: 185, y: 180 },
      { x: 255, y: 180 },
      { x: 115, y: 100 },
      { x: 255, y: 100 },
      { x: 65, y: 145 },
    ],
  },
  'Dev Workspace': {
    door: { x: 510, y: 290 },
    entry: { x: 510, y: 235 },
    slots: [
      { x: 475, y: 115 },
      { x: 580, y: 115 },
      { x: 685, y: 115 },
      { x: 475, y: 210 },
      { x: 580, y: 210 },
      { x: 685, y: 210 },
    ],
  },
  'Ops & Server Room': {
    door: { x: 250, y: 290 },
    entry: { x: 250, y: 350 },
    slots: [
      { x: 155, y: 425 },
      { x: 265, y: 425 },
      { x: 155, y: 515 },
      { x: 265, y: 515 },
      { x: 95, y: 475 },
    ],
  },
  'Lounge / Rest Area': {
    door: { x: 510, y: 290 },
    entry: { x: 510, y: 350 },
    slots: [
      { x: 475, y: 455 },
      { x: 565, y: 455 },
      { x: 655, y: 455 },
      { x: 485, y: 525 },
      { x: 605, y: 525 },
      { x: 695, y: 515 },
    ],
  },
};

const ROOM_NAMES = Object.keys(ROOMS);
let walkRafId = null;
let lastFrameTime = 0;

function getSlotForEmployee(emp, empIndex) {
  const roomKey = ROOMS[emp.room] ? emp.room : 'Lounge / Rest Area';
  const room = ROOMS[roomKey];
  const sameRoomEmps = state.employees.filter((e) => (ROOMS[e.room] ? e.room : 'Lounge / Rest Area') === roomKey);
  const localIdx = Math.max(0, sameRoomEmps.findIndex((e) => e.id === emp.id));
  const slot = room.slots[localIdx % room.slots.length];
  // Slight offset if more agents than slots
  const overflow = Math.floor(localIdx / room.slots.length);
  return {
    x: slot.x + overflow * 22,
    y: slot.y + overflow * 12,
  };
}

function ensureAgentMotionInitialized() {
  state.employees.forEach((emp, idx) => {
    if (!state.officeAgentMotion[emp.id]) {
      const pos = getSlotForEmployee(emp, idx);
      state.officeAgentMotion[emp.id] = {
        x: pos.x,
        y: pos.y,
        currentRoom: ROOMS[emp.room] ? emp.room : 'Lounge / Rest Area',
        path: [],
        walkPhase: 0,
        isWalking: false,
      };
    }
  });
}

function commandAgentWalkToRoom(emp, targetRoomName) {
  if (!ROOMS[targetRoomName]) return;
  ensureAgentMotionInitialized();

  const motion = state.officeAgentMotion[emp.id];
  const fromRoom = ROOMS[motion.currentRoom] || ROOMS['Lounge / Rest Area'];
  const toRoom = ROOMS[targetRoomName];

  emp.room = targetRoomName;
  const destSlot = getSlotForEmployee(emp, state.employees.indexOf(emp));

  const waypoints = [];
  if (motion.currentRoom !== targetRoomName) {
    waypoints.push({ ...fromRoom.entry });
    waypoints.push({ ...fromRoom.door });
    if (fromRoom.door.x !== toRoom.door.x || fromRoom.door.y !== toRoom.door.y) {
      waypoints.push({ ...HALLWAY_HUB });
      waypoints.push({ ...toRoom.door });
    }
    waypoints.push({ ...toRoom.entry });
  }
  waypoints.push(destSlot);

  motion.path = waypoints;
  motion.currentRoom = targetRoomName;
  motion.isWalking = true;
  emp.status = targetRoomName === 'Lounge / Rest Area' ? 'Resting' : 'Working';

  startWalkLoop();
}

function startWalkLoop() {
  if (walkRafId !== null) return;
  lastFrameTime = performance.now();

  const step = (now) => {
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    const svg = document.getElementById('virtual-office-svg');
    if (!svg) {
      walkRafId = null;
      return;
    }

    let anyMoving = false;
    const speed = 135; // px per second

    state.employees.forEach((emp) => {
      const motion = state.officeAgentMotion[emp.id];
      if (!motion || !motion.isWalking || motion.path.length === 0) return;

      anyMoving = true;
      const target = motion.path[0];
      const dx = target.x - motion.x;
      const dy = target.y - motion.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= speed * dt) {
        motion.x = target.x;
        motion.y = target.y;
        motion.path.shift();
        if (motion.path.length === 0) {
          motion.isWalking = false;
          motion.walkPhase = 0;
        }
      } else {
        motion.x += (dx / dist) * speed * dt;
        motion.y += (dy / dist) * speed * dt;
        motion.walkPhase += dt * 13;
      }

      // Direct DOM update on the agent's SVG group for smooth 60fps animation
      const group = svg.querySelector(`[data-agent-id="${CSS.escape(emp.id)}"]`);
      if (group) {
        const bob = motion.isWalking ? Math.abs(Math.sin(motion.walkPhase)) * -2.5 : 0;
        group.setAttribute('transform', `translate(${motion.x.toFixed(1)}, ${(motion.y + bob).toFixed(1)})`);

        const swing = motion.isWalking ? Math.sin(motion.walkPhase) * 6 : 0;
        const leftLeg = group.querySelector('.stick-leg-l');
        const rightLeg = group.querySelector('.stick-leg-r');
        const leftArm = group.querySelector('.stick-arm-l');
        const rightArm = group.querySelector('.stick-arm-r');
        if (leftLeg) leftLeg.setAttribute('x2', String((-5 + swing).toFixed(1)));
        if (rightLeg) rightLeg.setAttribute('x2', String((5 - swing).toFixed(1)));
        if (leftArm) leftArm.setAttribute('x2', String((-7 - swing * 0.7).toFixed(1)));
        if (rightArm) rightArm.setAttribute('x2', String((7 + swing * 0.7).toFixed(1)));
      }
    });

    if (anyMoving) {
      walkRafId = requestAnimationFrame(step);
    } else {
      walkRafId = null;
    }
  };

  walkRafId = requestAnimationFrame(step);
}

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

function findEmployeeBySender(sender) {
  if (!sender) return null;
  const clean = sender.trim().toLowerCase();
  return state.employees.find(
    (e) =>
      e.handle.toLowerCase() === clean ||
      e.shortName.toLowerCase() === clean ||
      e.name.toLowerCase() === clean
  );
}

function renderMessageAvatar(msg) {
  if (msg.role === 'user') {
    return `<span class="avatar-circle avatar-circle--sm" title="You">ME</span>`;
  }
  const emp = findEmployeeBySender(msg.sender);
  if (emp?.avatarUrl) {
    return `<span class="avatar-circle avatar-circle--sm" title="${escapeHtml(emp.name)}"><img src="${escapeHtml(emp.avatarUrl)}" alt="${escapeHtml(emp.shortName)}" /></span>`;
  }
  const initials = (emp?.shortName || msg.sender.replace(/^@/, '') || 'AI').slice(0, 2).toUpperCase();
  return `<span class="avatar-circle avatar-circle--sm" title="${escapeHtml(msg.sender)}">${escapeHtml(initials)}</span>`;
}

function renderStickAgent(emp, x, y, isSelected) {
  const nameLabel = emp.shortName || emp.name;
  const roleLabel = emp.role || 'Agent';

  return `
    <g
      class="office-agent ${isSelected ? 'is-active' : ''}"
      data-agent-id="${escapeHtml(emp.id)}"
      transform="translate(${x.toFixed(1)}, ${y.toFixed(1)})"
      role="button"
      tabindex="0"
      aria-label="${escapeHtml(nameLabel)} - ${escapeHtml(roleLabel)}"
    >
      <!-- Clickable halo -->
      <rect class="agent-halo" x="-30" y="-36" width="60" height="62" rx="7" />

      <!-- Ground shadow (2.5D depth) -->
      <ellipse cx="0" cy="21" rx="9" ry="3.2" fill="rgba(24,24,27,0.16)" />

      <!-- Compact Name & Role Tag above head -->
      <text x="0" y="-24" text-anchor="middle" font-size="10.5" font-weight="800" fill="#18181b">${escapeHtml(nameLabel)}</text>
      <text x="0" y="-14.5" text-anchor="middle" font-size="8" fill="#52525b">${escapeHtml(roleLabel)}</text>

      <!-- Compact Stick Figure (Orang Lidi) -->
      <circle cx="0" cy="-6" r="4.8" fill="#ffffff" stroke="#18181b" stroke-width="1.8" />
      <line x1="0" y1="-1" x2="0" y2="11" stroke="#18181b" stroke-width="1.8" stroke-linecap="round" />
      <line class="stick-arm-l" x1="0" y1="3" x2="-7" y2="7" stroke="#18181b" stroke-width="1.7" stroke-linecap="round" />
      <line class="stick-arm-r" x1="0" y1="3" x2="7" y2="7" stroke="#18181b" stroke-width="1.7" stroke-linecap="round" />
      <line class="stick-leg-l" x1="0" y1="11" x2="-5" y2="20" stroke="#18181b" stroke-width="1.8" stroke-linecap="round" />
      <line class="stick-leg-r" x1="0" y1="11" x2="5" y2="20" stroke="#18181b" stroke-width="1.8" stroke-linecap="round" />
    </g>
  `;
}

function renderDeskUnit(x, y) {
  return `
    <g transform="translate(${x}, ${y})">
      <rect x="2" y="25" width="70" height="6" rx="2" fill="rgba(24,24,27,0.08)" />
      <rect x="0" y="18" width="72" height="7" fill="#d4d4d8" stroke="#27272a" stroke-width="1.1" />
      <rect x="0" y="0" width="72" height="19" rx="2" fill="#ffffff" stroke="#27272a" stroke-width="1.2" />
      <!-- Upright mini monitor -->
      <rect x="20" y="-7" width="32" height="12" rx="1.5" fill="#27272a" />
      <rect x="22" y="-5" width="28" height="8" fill="#ffffff" />
      <rect x="34" y="5" width="4" height="3" fill="#27272a" />
      <!-- Keyboard -->
      <rect x="24" y="11" width="24" height="4" rx="1" fill="#efefed" stroke="#71717a" stroke-width="0.8" />
    </g>
  `;
}

function renderOfficeSvg() {
  ensureAgentMotionInitialized();

  const agentsMarkup = state.employees
    .map((emp) => {
      const m = state.officeAgentMotion[emp.id];
      const isSelected = state.selectedOfficeAgentId === emp.id;
      return renderStickAgent(emp, m.x, m.y, isSelected);
    })
    .join('');

  return `
    <svg
      id="virtual-office-svg"
      class="office-svg"
      viewBox="0 0 760 580"
      preserveAspectRatio="xMidYMid meet"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Virtual Office 2.5D Floorplan"
    >
      <defs>
        <pattern id="floor-grid" width="26" height="26" patternUnits="userSpaceOnUse">
          <path d="M 26 0 L 0 0 0 26" fill="none" stroke="#e4e4e7" stroke-width="0.8" />
        </pattern>
      </defs>

      <!-- Spacious Floor Base -->
      <rect x="0" y="0" width="760" height="580" fill="#fafaf9" />
      <rect x="0" y="26" width="760" height="554" fill="url(#floor-grid)" />

      <!-- Central Hallway Carpet Strip (visual walking path) -->
      <rect x="16" y="274" width="728" height="34" fill="#f4f4f5" />
      <rect x="364" y="30" width="32" height="534" fill="#f4f4f5" />

      <!-- ===== TOP BACK WALL (2.5D tilted wall face) ===== -->
      <rect x="0" y="0" width="760" height="8" fill="#27272a" />
      <rect x="0" y="8" width="760" height="22" fill="#e4e4e7" stroke="#27272a" stroke-width="1.5" />
      <!-- Back wall windows -->
      <rect x="38" y="12" width="90" height="12" rx="1" fill="#ffffff" stroke="#71717a" stroke-width="1" />
      <line x1="83" y1="12" x2="83" y2="24" stroke="#71717a" stroke-width="0.9" />
      <rect x="440" y="12" width="120" height="12" rx="1" fill="#ffffff" stroke="#71717a" stroke-width="1" />
      <line x1="500" y1="12" x2="500" y2="24" stroke="#71717a" stroke-width="0.9" />

      <!-- Top Room Labels -->
      <text x="148" y="23" font-size="10.5" font-weight="800" fill="#27272a">COMMAND ROOM</text>
      <text x="580" y="23" font-size="10.5" font-weight="800" fill="#27272a">DEV WORKSPACE</text>

      <!-- ===== VERTICAL PARTITION WALLS (with central corridor gap) ===== -->
      <rect x="354" y="8" width="9" height="252" fill="#d4d4d8" stroke="#27272a" stroke-width="1.5" />
      <rect x="397" y="8" width="9" height="252" fill="#d4d4d8" stroke="#27272a" stroke-width="1.5" />
      <rect x="354" y="320" width="9" height="260" fill="#d4d4d8" stroke="#27272a" stroke-width="1.5" />
      <rect x="397" y="320" width="9" height="260" fill="#d4d4d8" stroke="#27272a" stroke-width="1.5" />

      <!-- ===== HORIZONTAL PARTITION WALLS (2.5D extruded walls + wide doorways) ===== -->
      <!-- Top-half bottom walls (y=252) -->
      <rect x="0" y="252" width="215" height="6" fill="#27272a" />
      <rect x="0" y="258" width="215" height="14" fill="#e4e4e7" stroke="#27272a" stroke-width="1.2" />
      <rect x="285" y="252" width="78" height="6" fill="#27272a" />
      <rect x="285" y="258" width="78" height="14" fill="#e4e4e7" stroke="#27272a" stroke-width="1.2" />

      <rect x="397" y="252" width="78" height="6" fill="#27272a" />
      <rect x="397" y="258" width="78" height="14" fill="#e4e4e7" stroke="#27272a" stroke-width="1.2" />
      <rect x="545" y="252" width="215" height="6" fill="#27272a" />
      <rect x="545" y="258" width="215" height="14" fill="#e4e4e7" stroke="#27272a" stroke-width="1.2" />

      <!-- Bottom-half top walls (y=312) -->
      <rect x="0" y="312" width="215" height="6" fill="#27272a" />
      <rect x="0" y="318" width="215" height="18" fill="#e4e4e7" stroke="#27272a" stroke-width="1.2" />
      <rect x="285" y="312" width="78" height="6" fill="#27272a" />
      <rect x="285" y="318" width="78" height="18" fill="#e4e4e7" stroke="#27272a" stroke-width="1.2" />

      <rect x="397" y="312" width="78" height="6" fill="#27272a" />
      <rect x="397" y="318" width="78" height="18" fill="#e4e4e7" stroke="#27272a" stroke-width="1.2" />
      <rect x="545" y="312" width="215" height="6" fill="#27272a" />
      <rect x="545" y="318" width="215" height="18" fill="#e4e4e7" stroke="#27272a" stroke-width="1.2" />

      <!-- Bottom Room Labels -->
      <text x="16" y="331" font-size="10.5" font-weight="800" fill="#27272a">OPS &amp; SERVER ROOM</text>
      <text x="562" y="331" font-size="10.5" font-weight="800" fill="#27272a">LOUNGE / REST AREA</text>

      <!-- ===== ROOM 1: Command Room (Large 2.5D Conference Table) ===== -->
      <rect x="92" y="156" width="176" height="12" rx="4" fill="rgba(24,24,27,0.09)" />
      <rect x="90" y="144" width="180" height="13" rx="3" fill="#d4d4d8" stroke="#27272a" stroke-width="1.3" />
      <rect x="90" y="106" width="180" height="40" rx="6" fill="#ffffff" stroke="#27272a" stroke-width="1.4" />
      <rect x="132" y="116" width="96" height="20" rx="2" fill="#fafaf9" stroke="#a1a1aa" stroke-width="1" />

      <!-- ===== ROOM 2: Dev Workspace (6 Spacious Desk Workstations) ===== -->
      ${renderDeskUnit(438, 66)}
      ${renderDeskUnit(544, 66)}
      ${renderDeskUnit(650, 66)}
      ${renderDeskUnit(438, 162)}
      ${renderDeskUnit(544, 162)}
      ${renderDeskUnit(650, 162)}

      <!-- ===== ROOM 3: Ops & Server Room (Server Racks + Ops Desks) ===== -->
      <!-- Server Rack Bank -->
      <g transform="translate(18, 354)">
        <rect x="0" y="0" width="38" height="14" fill="#d4d4d8" stroke="#27272a" stroke-width="1.2" />
        <rect x="0" y="14" width="38" height="72" fill="#ffffff" stroke="#27272a" stroke-width="1.3" />
        <line x1="6" y1="26" x2="32" y2="26" stroke="#27272a" stroke-width="1.1" />
        <line x1="6" y1="38" x2="32" y2="38" stroke="#27272a" stroke-width="1.1" />
        <line x1="6" y1="50" x2="32" y2="50" stroke="#27272a" stroke-width="1.1" />
        <line x1="6" y1="62" x2="32" y2="62" stroke="#27272a" stroke-width="1.1" />
        <line x1="6" y1="74" x2="32" y2="74" stroke="#27272a" stroke-width="1.1" />
      </g>
      <g transform="translate(18, 456)">
        <rect x="0" y="0" width="38" height="14" fill="#d4d4d8" stroke="#27272a" stroke-width="1.2" />
        <rect x="0" y="14" width="38" height="72" fill="#ffffff" stroke="#27272a" stroke-width="1.3" />
        <line x1="6" y1="26" x2="32" y2="26" stroke="#27272a" stroke-width="1.1" />
        <line x1="6" y1="38" x2="32" y2="38" stroke="#27272a" stroke-width="1.1" />
        <line x1="6" y1="50" x2="32" y2="50" stroke="#27272a" stroke-width="1.1" />
        <line x1="6" y1="62" x2="32" y2="62" stroke="#27272a" stroke-width="1.1" />
      </g>
      <!-- Ops Consoles -->
      ${renderDeskUnit(118, 376)}
      ${renderDeskUnit(228, 376)}
      ${renderDeskUnit(118, 470)}

      <!-- ===== ROOM 4: Lounge / Rest Area (Sofas, Coffee Table, Pantry) ===== -->
      <!-- Sofa 1 -->
      <g transform="translate(432, 368)">
        <rect x="4" y="42" width="142" height="8" rx="3" fill="rgba(24,24,27,0.08)" />
        <rect x="0" y="0" width="150" height="16" rx="4" fill="#e4e4e7" stroke="#27272a" stroke-width="1.3" />
        <rect x="10" y="14" width="130" height="22" rx="3" fill="#ffffff" stroke="#27272a" stroke-width="1.3" />
        <line x1="54" y1="14" x2="54" y2="36" stroke="#a1a1aa" stroke-width="1" />
        <line x1="97" y1="14" x2="97" y2="36" stroke="#a1a1aa" stroke-width="1" />
        <rect x="0" y="36" width="150" height="8" rx="2" fill="#d4d4d8" stroke="#27272a" stroke-width="1.2" />
      </g>
      <!-- Coffee Table -->
      <rect x="476" y="428" width="66" height="6" fill="#d4d4d8" stroke="#71717a" stroke-width="1" />
      <rect x="476" y="416" width="66" height="13" rx="2" fill="#ffffff" stroke="#71717a" stroke-width="1.1" />
      <!-- Pantry / Coffee Counter -->
      <rect x="620" y="376" width="110" height="10" fill="#d4d4d8" stroke="#27272a" stroke-width="1.2" />
      <rect x="620" y="356" width="110" height="20" rx="2" fill="#ffffff" stroke="#27272a" stroke-width="1.3" />
      <circle cx="646" cy="366" r="5" fill="#fafaf9" stroke="#71717a" stroke-width="1" />
      <rect x="688" y="361" width="22" height="10" rx="1" fill="#efefed" stroke="#71717a" stroke-width="1" />
      <!-- Plants -->
      <rect x="708" y="528" width="20" height="14" rx="2" fill="#d4d4d8" stroke="#27272a" stroke-width="1.1" />
      <circle cx="718" cy="521" r="11" fill="#ffffff" stroke="#27272a" stroke-width="1.2" />

      <!-- Outer Frame -->
      <rect x="0" y="0" width="760" height="580" fill="none" stroke="#27272a" stroke-width="3" />

      <!-- Agents (Stick Figures with Walking Animation) -->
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
      <div class="flex-between" style="flex-wrap: wrap; gap: 6px;">
        <div class="flex-row" style="flex-wrap: wrap; gap: 4px;">
          <span class="text-xs text-muted">Pindah:</span>
          ${ROOM_NAMES.map(
            (r) => `
              <button
                type="button"
                class="btn btn--sm ${emp.room === r ? 'btn--primary' : ''}"
                data-move-room="${escapeHtml(r)}"
              >
                ${escapeHtml(r.split(' ')[0])}
              </button>
            `
          ).join('')}
        </div>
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
      <!-- Left Column (40%): Full Virtual Office 2D + Compact Live Activity Log -->
      <div class="col-stack workspace-left-col">
        <section class="panel office-panel">
          <div class="panel-header">
            <h2 class="panel-title">Virtual Office 2D</h2>
            <span class="text-xs text-muted">Klik agen untuk lihat aktivitas &amp; tes jalan</span>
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

      <!-- Right Column (60%): Chat Hub with Collapsible Contacts Sidebar -->
      <section class="panel chat-hub-panel">
        <div class="panel-header">
          <div class="flex-row">
            <button
              type="button"
              id="btn-chat-sidebar-toggle"
              class="icon-btn icon-btn--sm"
              aria-label="Toggle Contacts & Groups"
              aria-expanded="${state.chatSidebarOpen ? 'true' : 'false'}"
              title="Buka / Tutup Daftar Kontak & Grup"
            >
              <span class="hamburger-icon hamburger-icon--sm" aria-hidden="true">
                <span></span><span></span><span></span>
              </span>
            </button>
            <h2 class="panel-title">Chat Hub</h2>
          </div>
          <span class="text-xs text-muted">${state.chatSidebarOpen ? 'Kontak terbuka' : 'Klik ☰ untuk pilih kontak/grup'}</span>
        </div>

        <div class="chat-hub-layout ${state.chatSidebarOpen ? 'is-sidebar-open' : ''}" id="chat-hub-layout">
          <!-- Collapsible Channel Selector -->
          <div class="chat-channels" id="chat-channel-list">
            <button
              type="button"
              class="channel-btn ${state.activeChannel === 'group' ? 'is-active' : ''}"
              data-channel="group"
            >
              <span class="avatar-circle">GR</span>
              <span class="channel-meta">
                <span class="channel-name">Main Group</span>
                <span class="channel-role">Semua Tim</span>
              </span>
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
                  <span class="channel-meta">
                    <span class="channel-name">${escapeHtml(emp.name)}</span>
                    <span class="channel-role">${escapeHtml(emp.handle)} · ${escapeHtml(emp.role)}</span>
                  </span>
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
                      <div class="chat-row chat-row--${m.role === 'user' ? 'user' : 'agent'}">
                        ${renderMessageAvatar(m)}
                        <div class="chat-bubble chat-bubble--${m.role === 'user' ? 'user' : 'agent'}">
                          <div class="chat-bubble-meta">${escapeHtml(m.sender)}</div>
                          <div>${escapeHtml(m.text)}</div>
                        </div>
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

  // Resume animation loop if any agent is currently walking
  if (Object.values(state.officeAgentMotion).some((m) => m.isWalking)) {
    startWalkLoop();
  }

  // Scroll chat to bottom
  const msgList = container.querySelector('#chat-messages');
  if (msgList) msgList.scrollTop = msgList.scrollHeight;

  // Toggle Chat Hub contacts/groups sidebar
  container.querySelector('#btn-chat-sidebar-toggle').addEventListener('click', () => {
    state.chatSidebarOpen = !state.chatSidebarOpen;
    renderWorkspacePage(container);
  });

  // Stick-figure agent click -> toggle mini status popover card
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

  // Popover card controls (close, move room with walking animation, open DM)
  container.querySelector('#btn-close-agent-card')?.addEventListener('click', () => {
    state.selectedOfficeAgentId = null;
    renderWorkspacePage(container);
  });

  container.querySelectorAll('[data-move-room]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const emp = state.employees.find((e) => e.id === state.selectedOfficeAgentId);
      const targetRoom = btn.dataset.moveRoom;
      if (emp && targetRoom) {
        emp.currentActivity = `Berjalan menuju ${targetRoom}...`;
        commandAgentWalkToRoom(emp, targetRoom);
        renderWorkspacePage(container);
      }
    });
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

  // Chat submit -> agent also walks to their work room if resting in Lounge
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
    if (responder.room === 'Lounge / Rest Area') {
      const workRoom =
        responder.id === 'lead'
          ? 'Command Room'
          : responder.id === 'ops'
            ? 'Ops & Server Room'
            : 'Dev Workspace';
      commandAgentWalkToRoom(responder, workRoom);
    }

    const replyText = `[${state.mode} Mode · ${responder.model}] Diterima: "${text}". Sedang memproses sesuai SOUL prompt ${responder.handle}.`;
    bucket.push({ sender: responder.handle, role: 'agent', text: replyText });

    state.headerTokens += 120;
    updateHeaderStatus();
    addActivityLog(`[Chat -> ${responder.handle}] "${text.slice(0, 42)}" (+120 tok)`);

    renderWorkspacePage(container);
    container.querySelector('#chat-input')?.focus();
  });
}
