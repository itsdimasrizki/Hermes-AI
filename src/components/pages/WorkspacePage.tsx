'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useWorkspace } from '@/context/WorkspaceContext';
import type { Employee, ChatMessage } from '@/types/hermes';
import { AgentAvatar, SplitCtaButton } from '@/components/ui/Primitives';

const HALLWAY_HUB = { x: 380, y: 290 };

const ROOMS: Record<
  string,
  {
    door: { x: number; y: number };
    entry: { x: number; y: number };
    slots: Array<{ x: number; y: number }>;
  }
> = {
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

function getSlotForEmployee(employees: Employee[], emp: Employee) {
  const roomKey = ROOMS[emp.room] ? emp.room : 'Lounge / Rest Area';
  const room = ROOMS[roomKey];
  const sameRoom = employees.filter(
    (e) => (ROOMS[e.room] ? e.room : 'Lounge / Rest Area') === roomKey
  );
  const localIdx = Math.max(0, sameRoom.findIndex((e) => e.id === emp.id));
  const slot = room.slots[localIdx % room.slots.length];
  const overflow = Math.floor(localIdx / room.slots.length);
  return { x: slot.x + overflow * 22, y: slot.y + overflow * 12 };
}

function DeskUnit({ x, y, screenTint = '#ffffff' }: { x: number; y: number; screenTint?: string }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect x="2" y="25" width="70" height="6" rx="2" fill="rgba(16,16,16,0.08)" />
      <rect x="0" y="18" width="72" height="7" fill="#d4d4d8" stroke="#101010" strokeWidth="1.1" />
      <rect x="0" y="0" width="72" height="19" fill="#ffffff" stroke="#101010" strokeWidth="1.2" />
      <rect x="20" y="-7" width="32" height="12" fill="#101010" />
      <rect x="22" y="-5" width="28" height="8" fill={screenTint} />
      <rect x="34" y="5" width="4" height="3" fill="#101010" />
      <rect x="24" y="11" width="24" height="4" fill="#f4f4f4" stroke="#606268" strokeWidth="0.8" />
    </g>
  );
}

export function WorkspacePage() {
  const { state, setState, addActivityLog, motionMapRef } = useWorkspace();
  const [chatInput, setChatInput] = useState('');
  const svgRef = useRef<SVGSVGElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);

  // Initialize motion positions for any new employee
  state.employees.forEach((emp) => {
    if (!motionMapRef.current[emp.id]) {
      const pos = getSlotForEmployee(state.employees, emp);
      motionMapRef.current[emp.id] = {
        x: pos.x,
        y: pos.y,
        currentRoom: ROOMS[emp.room] ? emp.room : 'Lounge / Rest Area',
        path: [],
        walkPhase: 0,
        isWalking: false,
      };
    }
  });

  const startWalkLoop = useCallback(() => {
    if (rafRef.current !== null) return;
    lastFrameRef.current = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;
      const svg = svgRef.current;

      if (!svg) {
        rafRef.current = null;
        return;
      }

      let anyMoving = false;
      const speed = 135;

      Object.entries(motionMapRef.current).forEach(([empId, motion]) => {
        if (!motion.isWalking || motion.path.length === 0) return;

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

        const group = svg.querySelector(`[data-agent-id="${CSS.escape(empId)}"]`);
        if (group) {
          const bob = motion.isWalking ? Math.abs(Math.sin(motion.walkPhase)) * -2.5 : 0;
          group.setAttribute(
            'transform',
            `translate(${motion.x.toFixed(1)}, ${(motion.y + bob).toFixed(1)})`
          );

          const swing = motion.isWalking ? Math.sin(motion.walkPhase) * 6 : 0;
          group.querySelector('.stick-leg-l')?.setAttribute('x2', (-5 + swing).toFixed(1));
          group.querySelector('.stick-leg-r')?.setAttribute('x2', (5 - swing).toFixed(1));
          group.querySelector('.stick-arm-l')?.setAttribute('x2', (-7 - swing * 0.7).toFixed(1));
          group.querySelector('.stick-arm-r')?.setAttribute('x2', (7 + swing * 0.7).toFixed(1));
        }
      });

      if (anyMoving) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(step);
  }, [motionMapRef]);

  useEffect(() => {
    if (Object.values(motionMapRef.current).some((m) => m.isWalking)) {
      startWalkLoop();
    }
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [motionMapRef, startWalkLoop]);

  const messages: ChatMessage[] =
    state.messagesBySession[state.activeSessionId]?.[state.activeChannel] || [];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, state.activeChannel, state.activeSessionId]);

  const commandAgentWalkToRoom = (emp: Employee, targetRoomName: string) => {
    if (!ROOMS[targetRoomName]) return;
    const motion = motionMapRef.current[emp.id];
    if (!motion) return;

    const fromRoom = ROOMS[motion.currentRoom] || ROOMS['Lounge / Rest Area'];
    const toRoom = ROOMS[targetRoomName];

    const updatedEmps = state.employees.map((e) =>
      e.id === emp.id ? { ...e, room: targetRoomName } : e
    );
    const updatedEmp = updatedEmps.find((e) => e.id === emp.id) || emp;
    const destSlot = getSlotForEmployee(updatedEmps, updatedEmp);

    const waypoints: Array<{ x: number; y: number }> = [];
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

    setState((prev) => ({
      ...prev,
      employees: prev.employees.map((e) =>
        e.id === emp.id
          ? {
              ...e,
              room: targetRoomName,
              status: targetRoomName === 'Lounge / Rest Area' ? 'Resting' : 'Working',
              currentActivity: `Berjalan menuju ${targetRoomName}...`,
            }
          : e
      ),
    }));

    startWalkLoop();
  };

  const selectedOfficeAgent = state.selectedOfficeAgentId
    ? state.employees.find((e) => e.id === state.selectedOfficeAgentId) || null
    : null;

  const activeSession = state.sessions.find((s) => s.id === state.activeSessionId);
  const activeChannelEmp = state.employees.find((e) => e.id === state.activeChannel);
  const channelTitle =
    state.activeChannel === 'group'
      ? activeSession && activeSession.id !== 'session-group-all'
        ? `Main Group — ${activeSession.title}`
        : 'Main Group'
      : activeChannelEmp
        ? `${activeChannelEmp.name} (${activeChannelEmp.handle})`
        : 'Direct Message';

  const findEmployeeBySender = (sender: string) => {
    const clean = sender.trim().toLowerCase();
    return state.employees.find(
      (e) =>
        e.handle.toLowerCase() === clean ||
        e.shortName.toLowerCase() === clean ||
        e.name.toLowerCase() === clean
    );
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;

    const responder =
      state.activeChannel === 'group'
        ? state.employees[0]
        : state.employees.find((emp) => emp.id === state.activeChannel) || state.employees[0];

    const replyText = `[${state.mode} Mode · ${responder.model}] Diterima: "${text}". Sedang memproses sesuai SOUL prompt ${responder.handle}.`;

    if (responder.room === 'Lounge / Rest Area') {
      const workRoom =
        responder.id === 'lead'
          ? 'Command Room'
          : responder.id === 'ops'
            ? 'Ops & Server Room'
            : 'Dev Workspace';
      commandAgentWalkToRoom(responder, workRoom);
    }

    setState((prev) => {
      const sessBucket = prev.messagesBySession[prev.activeSessionId] || {};
      const existing = sessBucket[prev.activeChannel] || [];
      return {
        ...prev,
        headerTokens: prev.headerTokens + 120,
        employees: prev.employees.map((emp) =>
          emp.id === responder.id
            ? { ...emp, currentActivity: `Memproses pesan: "${text.slice(0, 60)}"` }
            : emp
        ),
        messagesBySession: {
          ...prev.messagesBySession,
          [prev.activeSessionId]: {
            ...sessBucket,
            [prev.activeChannel]: [
              ...existing,
              { sender: 'You', role: 'user', text },
              { sender: responder.handle, role: 'agent', text: replyText },
            ],
          },
        },
      };
    });

    addActivityLog(`[Chat -> ${responder.handle}] "${text.slice(0, 42)}" (+120 tok)`);
    setChatInput('');
  };

  return (
    <div className="grid-2col grid-2col--workspace">
      {/* Left Column (40%): Full Virtual Office 2D + Dark Compact Live Activity Log */}
      <div className="col-stack workspace-left-col">
        <section className="panel office-panel">
          <div className="panel-header">
            <h2 className="panel-title">Virtual Office 2D</h2>
            <span className="text-xs text-muted">Klik agen untuk lihat aktivitas &amp; tes jalan</span>
          </div>

          <div className="office-stage">
            <svg
              ref={svgRef}
              className="office-svg"
              viewBox="0 0 760 580"
              preserveAspectRatio="xMidYMid meet"
              xmlns="http://www.w3.org/2000/svg"
              aria-label="Virtual Office 2.5D Floorplan"
            >
              <defs>
                <pattern id="floor-grid-next" width="26" height="26" patternUnits="userSpaceOnUse">
                  <path d="M 26 0 L 0 0 0 26" fill="none" stroke="#e2e2e2" strokeWidth="0.8" />
                </pattern>
              </defs>

              {/* Spacious Floor Base */}
              <rect x="0" y="0" width="760" height="580" fill="#f4f4f4" />
              <rect x="0" y="26" width="760" height="554" fill="url(#floor-grid-next)" />

              {/* Subtle Cheerful Room Floor Zone Tints */}
              <rect x="10" y="32" width="340" height="218" fill="rgba(192, 222, 238, 0.25)" />
              <rect x="410" y="32" width="340" height="218" fill="rgba(255, 95, 4, 0.06)" />
              <rect x="10" y="338" width="340" height="234" fill="rgba(255, 119, 205, 0.08)" />
              <rect x="410" y="338" width="340" height="234" fill="rgba(254, 232, 151, 0.26)" />

              {/* Central Hallway Corridor */}
              <rect x="16" y="274" width="728" height="34" fill="#ffffff" />
              <rect x="364" y="30" width="32" height="534" fill="#ffffff" />

              {/* TOP BACK WALL (2.5D extruded) */}
              <rect x="0" y="0" width="760" height="8" fill="#101010" />
              <rect x="0" y="8" width="760" height="22" fill="#ffffff" stroke="#101010" strokeWidth="1.5" />
              <rect x="38" y="12" width="90" height="12" fill="#c0deee" stroke="#101010" strokeWidth="1" />
              <line x1="83" y1="12" x2="83" y2="24" stroke="#101010" strokeWidth="0.9" />
              <rect x="440" y="12" width="120" height="12" fill="#c0deee" stroke="#101010" strokeWidth="1" />
              <line x1="500" y1="12" x2="500" y2="24" stroke="#101010" strokeWidth="0.9" />

              {/* Top Room Accent Labels */}
              <rect x="142" y="11" width="112" height="15" fill="#0038ff" />
              <text x="198" y="22" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#ffffff">
                COMMAND ROOM
              </text>
              <rect x="574" y="11" width="112" height="15" fill="#ff5f04" />
              <text x="630" y="22" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#ffffff">
                DEV WORKSPACE
              </text>

              {/* VERTICAL PARTITION WALLS */}
              <rect x="354" y="8" width="9" height="252" fill="#e2e2e2" stroke="#101010" strokeWidth="1.5" />
              <rect x="397" y="8" width="9" height="252" fill="#e2e2e2" stroke="#101010" strokeWidth="1.5" />
              <rect x="354" y="320" width="9" height="260" fill="#e2e2e2" stroke="#101010" strokeWidth="1.5" />
              <rect x="397" y="320" width="9" height="260" fill="#e2e2e2" stroke="#101010" strokeWidth="1.5" />

              {/* HORIZONTAL PARTITION WALLS (2.5D extruded) */}
              <rect x="0" y="252" width="215" height="6" fill="#101010" />
              <rect x="0" y="258" width="215" height="14" fill="#ffffff" stroke="#101010" strokeWidth="1.2" />
              <rect x="285" y="252" width="78" height="6" fill="#101010" />
              <rect x="285" y="258" width="78" height="14" fill="#ffffff" stroke="#101010" strokeWidth="1.2" />

              <rect x="397" y="252" width="78" height="6" fill="#101010" />
              <rect x="397" y="258" width="78" height="14" fill="#ffffff" stroke="#101010" strokeWidth="1.2" />
              <rect x="545" y="252" width="215" height="6" fill="#101010" />
              <rect x="545" y="258" width="215" height="14" fill="#ffffff" stroke="#101010" strokeWidth="1.2" />

              <rect x="0" y="312" width="215" height="6" fill="#101010" />
              <rect x="0" y="318" width="215" height="18" fill="#ffffff" stroke="#101010" strokeWidth="1.2" />
              <rect x="285" y="312" width="78" height="6" fill="#101010" />
              <rect x="285" y="318" width="78" height="18" fill="#ffffff" stroke="#101010" strokeWidth="1.2" />

              <rect x="397" y="312" width="78" height="6" fill="#101010" />
              <rect x="397" y="318" width="78" height="18" fill="#ffffff" stroke="#101010" strokeWidth="1.2" />
              <rect x="545" y="312" width="215" height="6" fill="#101010" />
              <rect x="545" y="318" width="215" height="18" fill="#ffffff" stroke="#101010" strokeWidth="1.2" />

              {/* Bottom Room Accent Labels */}
              <rect x="14" y="320" width="128" height="14" fill="#ff77cd" />
              <text x="78" y="330.5" textAnchor="middle" fontSize="9.2" fontWeight="800" fill="#101010">
                OPS &amp; SERVER ROOM
              </text>
              <rect x="558" y="320" width="132" height="14" fill="#fee897" stroke="#101010" strokeWidth="0.8" />
              <text x="624" y="330.5" textAnchor="middle" fontSize="9.2" fontWeight="800" fill="#101010">
                LOUNGE / REST AREA
              </text>

              {/* ROOM 1: Command Room Conference Table */}
              <rect x="92" y="156" width="176" height="12" fill="rgba(16,16,16,0.09)" />
              <rect x="90" y="144" width="180" height="13" fill="#c0deee" stroke="#101010" strokeWidth="1.3" />
              <rect x="90" y="106" width="180" height="40" fill="#ffffff" stroke="#101010" strokeWidth="1.4" />
              <rect x="132" y="116" width="96" height="20" fill="#e8eeff" stroke="#0038ff" strokeWidth="1" />

              {/* ROOM 2: Dev Workspace Desks */}
              <DeskUnit x={438} y={66} screenTint="#ffedd5" />
              <DeskUnit x={544} y={66} screenTint="#ffedd5" />
              <DeskUnit x={650} y={66} screenTint="#ffedd5" />
              <DeskUnit x={438} y={162} screenTint="#ffedd5" />
              <DeskUnit x={544} y={162} screenTint="#ffedd5" />
              <DeskUnit x={650} y={162} screenTint="#ffedd5" />

              {/* ROOM 3: Ops & Server Room */}
              <g transform="translate(18, 354)">
                <rect x="0" y="0" width="38" height="14" fill="#ff77cd" stroke="#101010" strokeWidth="1.2" />
                <rect x="0" y="14" width="38" height="72" fill="#101010" stroke="#101010" strokeWidth="1.3" />
                <line x1="6" y1="26" x2="32" y2="26" stroke="#ff77cd" strokeWidth="1.5" />
                <line x1="6" y1="38" x2="32" y2="38" stroke="#fee897" strokeWidth="1.5" />
                <line x1="6" y1="50" x2="32" y2="50" stroke="#c0deee" strokeWidth="1.5" />
                <line x1="6" y1="62" x2="32" y2="62" stroke="#16a34a" strokeWidth="1.5" />
              </g>
              <g transform="translate(18, 456)">
                <rect x="0" y="0" width="38" height="14" fill="#ff77cd" stroke="#101010" strokeWidth="1.2" />
                <rect x="0" y="14" width="38" height="72" fill="#101010" stroke="#101010" strokeWidth="1.3" />
                <line x1="6" y1="26" x2="32" y2="26" stroke="#16a34a" strokeWidth="1.5" />
                <line x1="6" y1="38" x2="32" y2="38" stroke="#ff77cd" strokeWidth="1.5" />
                <line x1="6" y1="50" x2="32" y2="50" stroke="#fee897" strokeWidth="1.5" />
              </g>
              <DeskUnit x={118} y={376} screenTint="#ffe4f5" />
              <DeskUnit x={228} y={376} screenTint="#ffe4f5" />
              <DeskUnit x={118} y={470} screenTint="#ffe4f5" />

              {/* ROOM 4: Lounge / Rest Area */}
              <g transform="translate(432, 368)">
                <rect x="4" y="42" width="142" height="8" fill="rgba(16,16,16,0.08)" />
                <rect x="0" y="0" width="150" height="16" fill="#fee897" stroke="#101010" strokeWidth="1.3" />
                <rect x="10" y="14" width="130" height="22" fill="#ffffff" stroke="#101010" strokeWidth="1.3" />
                <line x1="54" y1="14" x2="54" y2="36" stroke="#a1a1aa" strokeWidth="1" />
                <line x1="97" y1="14" x2="97" y2="36" stroke="#a1a1aa" strokeWidth="1" />
                <rect x="0" y="36" width="150" height="8" fill="#101010" />
              </g>
              <rect x="476" y="428" width="66" height="6" fill="#d4d4d8" stroke="#101010" strokeWidth="1" />
              <rect x="476" y="416" width="66" height="13" fill="#ffffff" stroke="#101010" strokeWidth="1.1" />
              <rect x="620" y="376" width="110" height="10" fill="#d4d4d8" stroke="#101010" strokeWidth="1.2" />
              <rect x="620" y="356" width="110" height="20" fill="#ffffff" stroke="#101010" strokeWidth="1.3" />
              <circle cx="646" cy="366" r="5" fill="#ff5f04" stroke="#101010" strokeWidth="1" />
              <rect x="688" y="361" width="22" height="10" fill="#fee897" stroke="#101010" strokeWidth="1" />
              <rect x="708" y="528" width="20" height="14" fill="#ff5f04" stroke="#101010" strokeWidth="1.1" />
              <circle cx="718" cy="521" r="11" fill="#16a34a" stroke="#101010" strokeWidth="1.2" />

              {/* Outer Border */}
              <rect x="0" y="0" width="760" height="580" fill="none" stroke="#101010" strokeWidth="3" />

              {/* Stick-Figure Agents (Assets to be upgraded in Phase 7) */}
              {state.employees.map((emp) => {
                const m = motionMapRef.current[emp.id];
                const isSelected = state.selectedOfficeAgentId === emp.id;
                const accent = emp.accentColor || '#0038ff';
                return (
                  <g
                    key={emp.id}
                    className={`office-agent ${isSelected ? 'is-active' : ''}`}
                    data-agent-id={emp.id}
                    transform={`translate(${m.x.toFixed(1)}, ${m.y.toFixed(1)})`}
                    role="button"
                    tabIndex={0}
                    aria-label={`${emp.shortName} - ${emp.role}`}
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        selectedOfficeAgentId:
                          prev.selectedOfficeAgentId === emp.id ? null : emp.id,
                      }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setState((prev) => ({
                          ...prev,
                          selectedOfficeAgentId:
                            prev.selectedOfficeAgentId === emp.id ? null : emp.id,
                        }));
                      }
                    }}
                  >
                    <rect className="agent-halo" x="-30" y="-36" width="60" height="62" />
                    <ellipse cx="0" cy="21" rx="9" ry="3.2" fill="rgba(16,16,16,0.16)" />
                    <text x="0" y="-24" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#101010">
                      {emp.shortName}
                    </text>
                    <text x="0" y="-14.5" textAnchor="middle" fontSize="8" fill="#606268">
                      {emp.role}
                    </text>
                    <circle cx="0" cy="-6" r="5" fill="#ffffff" stroke={accent} strokeWidth="2.2" />
                    <line x1="0" y1="-1" x2="0" y2="11" stroke="#101010" strokeWidth="1.9" strokeLinecap="round" />
                    <line className="stick-arm-l" x1="0" y1="3" x2="-7" y2="7" stroke="#101010" strokeWidth="1.8" strokeLinecap="round" />
                    <line className="stick-arm-r" x1="0" y1="3" x2="7" y2="7" stroke="#101010" strokeWidth="1.8" strokeLinecap="round" />
                    <line className="stick-leg-l" x1="0" y1="11" x2="-5" y2="20" stroke="#101010" strokeWidth="1.9" strokeLinecap="round" />
                    <line className="stick-leg-r" x1="0" y1="11" x2="5" y2="20" stroke="#101010" strokeWidth="1.9" strokeLinecap="round" />
                  </g>
                );
              })}
            </svg>

            {/* Agent Popover Status Card */}
            {selectedOfficeAgent && (
              <div
                className="agent-popover-card"
                style={{ borderTop: `5px solid ${selectedOfficeAgent.accentColor}` }}
                role="dialog"
                aria-label="Agent Status"
              >
                <div className="agent-popover-header">
                  <div className="flex-row">
                    <strong>{selectedOfficeAgent.name}</strong>
                    <span className="text-xs text-muted">{selectedOfficeAgent.handle}</span>
                    <span className="badge badge--ok">{selectedOfficeAgent.status || 'Active'}</span>
                  </div>
                  <button
                    type="button"
                    className="icon-btn icon-btn--sm"
                    aria-label="Close"
                    onClick={() =>
                      setState((prev) => ({ ...prev, selectedOfficeAgentId: null }))
                    }
                  >
                    ✕
                  </button>
                </div>
                <div className="text-xs text-muted">
                  Ruangan: <strong>{selectedOfficeAgent.room}</strong> · Model:{' '}
                  <span className="mono">{selectedOfficeAgent.model}</span>
                </div>
                <div
                  className="agent-popover-activity"
                  style={{ borderLeftColor: selectedOfficeAgent.accentColor }}
                >
                  <strong>Sedang dikerjakan:</strong> {selectedOfficeAgent.currentActivity}
                </div>
                <div className="flex-between" style={{ flexWrap: 'wrap', gap: 6 }}>
                  <div className="flex-row" style={{ flexWrap: 'wrap', gap: 4 }}>
                    <span className="text-xs text-muted">Pindah:</span>
                    {ROOM_NAMES.map((r) => (
                      <button
                        key={r}
                        type="button"
                        className={`btn btn--sm ${selectedOfficeAgent.room === r ? 'btn--primary' : ''}`}
                        onClick={() => commandAgentWalkToRoom(selectedOfficeAgent, r)}
                      >
                        {r.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="btn btn--sm"
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        activeChannel: selectedOfficeAgent.id,
                        selectedOfficeAgentId: null,
                      }))
                    }
                  >
                    Buka DM →
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Compact Dark Live Activity Log (Extrafazant Light/Dark Contrast Rhythm) */}
        <section className="panel panel--compact theme-dark">
          <div className="panel-header">
            <div className="flex-row">
              <span className="status-dot status-dot--pink" aria-hidden="true" />
              <h2 className="panel-title">Live Activity Log</h2>
            </div>
            <button
              type="button"
              className="btn btn--sm"
              onClick={() => setState((prev) => ({ ...prev, activityLog: [] }))}
            >
              Clear
            </button>
          </div>
          <div className="activity-log">
            {state.activityLog.length === 0 ? (
              <div className="text-xs text-muted">Log kosong.</div>
            ) : (
              state.activityLog.map((entry, idx) => (
                <div key={`${entry.time}-${idx}`} className="activity-log-entry">
                  <span className="activity-time">{entry.time}</span>
                  <span>{entry.text}</span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Right Column (60%): Chat Hub with Collapsible Sidebar */}
      <section className="panel chat-hub-panel">
        <div className="panel-header">
          <div className="flex-row">
            <button
              type="button"
              className="icon-btn icon-btn--sm"
              aria-label="Toggle Contacts & Groups"
              aria-expanded={state.chatSidebarOpen}
              title="Buka / Tutup Daftar Kontak & Grup"
              onClick={() =>
                setState((prev) => ({ ...prev, chatSidebarOpen: !prev.chatSidebarOpen }))
              }
            >
              <span className="hamburger-icon hamburger-icon--sm" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            </button>
            <h2 className="panel-title">Chat Hub</h2>
          </div>
          <span className="text-xs text-muted">
            {state.chatSidebarOpen ? 'Kontak terbuka' : 'Klik ☰ untuk pilih kontak/grup'}
          </span>
        </div>

        <div className={`chat-hub-layout ${state.chatSidebarOpen ? 'is-sidebar-open' : ''}`}>
          {/* Collapsible Contacts / Group List */}
          <div className="chat-channels">
            <button
              type="button"
              className={`channel-btn ${state.activeChannel === 'group' ? 'is-active' : ''}`}
              onClick={() => setState((prev) => ({ ...prev, activeChannel: 'group' }))}
            >
              <AgentAvatar initials="GR" accentColor="#0038ff" />
              <span className="channel-meta">
                <span className="channel-name">Main Group</span>
                <span className="channel-role">Semua Tim</span>
              </span>
            </button>

            {state.employees.map((emp) => (
              <button
                key={emp.id}
                type="button"
                className={`channel-btn ${state.activeChannel === emp.id ? 'is-active' : ''}`}
                onClick={() => setState((prev) => ({ ...prev, activeChannel: emp.id }))}
              >
                <AgentAvatar employee={emp} />
                <span className="channel-meta">
                  <span className="channel-name">{emp.name}</span>
                  <span className="channel-role">
                    {emp.handle} · {emp.role}
                  </span>
                </span>
              </button>
            ))}
          </div>

          {/* Chat Thread */}
          <div className="chat-thread">
            <div className="chat-thread-header">
              <span>{channelTitle}</span>
              <span className="badge badge--blue">{state.mode}</span>
            </div>

            <div className="chat-messages">
              {messages.length === 0 ? (
                <div className="text-sm text-muted">
                  Belum ada pesan di channel ini. Mulai percakapan di bawah.
                </div>
              ) : (
                messages.map((m, idx) => {
                  const senderEmp = m.role === 'agent' ? findEmployeeBySender(m.sender) : null;
                  return (
                    <div
                      key={idx}
                      className={`chat-row chat-row--${m.role === 'user' ? 'user' : 'agent'}`}
                    >
                      {m.role === 'user' ? (
                        <AgentAvatar initials="ME" accentColor="#101010" size="sm" title="You" />
                      ) : (
                        <AgentAvatar
                          employee={senderEmp}
                          initials={m.sender.replace(/^@/, '').slice(0, 2).toUpperCase()}
                          accentColor={senderEmp?.accentColor || '#0038ff'}
                          size="sm"
                          title={m.sender}
                        />
                      )}
                      <div
                        className={`chat-bubble chat-bubble--${m.role === 'user' ? 'user' : 'agent'}`}
                      >
                        <div className="chat-bubble-meta">{m.sender}</div>
                        <div>{m.text}</div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            <form className="chat-input-bar" onSubmit={handleChatSubmit}>
              <input
                type="text"
                className="input"
                placeholder="Type a message..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                autoComplete="off"
              />
              <SplitCtaButton type="submit" icon="→" label="Send" />
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
