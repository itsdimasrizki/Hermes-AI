'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { PanelLeft, Send, X, MessageSquare, Trash2 } from 'lucide-react';
import { useWorkspace } from '@/context/WorkspaceContext';
import type { Employee, ChatMessage } from '@/types/hermes';
import { AgentAvatar } from '@/components/ui/Primitives';

const HALLWAY_HUB = { x: 320, y: 290 };

const ROOMS: Record<
  string,
  {
    door: { x: number; y: number };
    entry: { x: number; y: number };
    slots: Array<{ x: number; y: number }>;
  }
> = {
  'Command Room': {
    door: { x: 205, y: 290 },
    entry: { x: 205, y: 240 },
    slots: [
      { x: 105, y: 208 },
      { x: 205, y: 208 },
      { x: 64, y: 145 },
      { x: 256, y: 145 },
      { x: 155, y: 80 },
    ],
  },
  'Dev Workspace': {
    door: { x: 435, y: 290 },
    entry: { x: 435, y: 240 },
    slots: [
      { x: 410, y: 148 },
      { x: 505, y: 148 },
      { x: 585, y: 148 },
      { x: 410, y: 232 },
      { x: 505, y: 232 },
      { x: 585, y: 232 },
    ],
  },
  'Ops & Server Room': {
    door: { x: 205, y: 290 },
    entry: { x: 205, y: 356 },
    slots: [
      { x: 148, y: 460 },
      { x: 246, y: 460 },
      { x: 148, y: 536 },
      { x: 246, y: 536 },
    ],
  },
  'Lounge / Rest Area': {
    door: { x: 435, y: 290 },
    entry: { x: 435, y: 356 },
    slots: [
      { x: 415, y: 472 },
      { x: 505, y: 472 },
      { x: 585, y: 472 },
      { x: 455, y: 536 },
      { x: 550, y: 536 },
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
  return { x: slot.x + overflow * 20, y: slot.y + overflow * 10 };
}

function BlueprintDesk({ x, y, glow = '#e8bd72' }: { x: number; y: number; glow?: string }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect x="2" y="23" width="66" height="5" rx="2" fill="rgba(0,0,0,0.35)" />
      <rect x="0" y="17" width="68" height="6" rx="1.5" fill="#17303b" stroke="#8a6c37" strokeWidth="1" />
      <rect x="0" y="0" width="68" height="18" rx="2" fill="#1d3a47" stroke="#c89b54" strokeWidth="1" />
      <rect x="18" y="-7" width="32" height="11" rx="1.5" fill="#091318" stroke="#c89b54" strokeWidth="0.9" />
      <rect x="20" y="-5" width="28" height="7" rx="1" fill={glow} fillOpacity="0.45" />
      <rect x="32" y="4" width="4" height="3" fill="#c89b54" />
    </g>
  );
}

export function WorkspacePage() {
  const { state, setState, addActivityLog, motionMapRef } = useWorkspace();
  const [chatInput, setChatInput] = useState('');
  const svgRef = useRef<SVGSVGElement | null>(null);
  const chatMessagesRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);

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
    const el = chatMessagesRef.current;
    if (el) el.scrollTop = el.scrollHeight;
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
        ? activeSession.title
        : 'Main Group'
      : activeChannelEmp
        ? activeChannelEmp.name
        : 'Direct Message';

  const channelSub =
    state.activeChannel === 'group'
      ? `${state.employees.length} agen aktif dalam sesi ${activeSession?.title || 'Group All Teams'}`
      : activeChannelEmp
        ? `${activeChannelEmp.handle} (${activeChannelEmp.role})`
        : '';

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

    const replyText = `[${state.mode} / ${responder.model}] Diterima: "${text}". Sedang memproses sesuai SOUL prompt ${responder.handle}.`;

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
      {/* Left Column (40%): Aegean Blueprint Virtual Office 2D + Chronometer Telegraph Log */}
      <div className="col-stack workspace-left-col">
        <section className="astrolabe-plate office-plate">
          <div className="astrolabe-head">
            <h2 className="astrolabe-title">Virtual Office 2D</h2>
            <span className="seal-tag seal-tag--sanctum">{state.employees.length} agen aktif</span>
          </div>

          <div className="office-stage">
            <div className="office-svg-wrap">
              <svg
                ref={svgRef}
                className="office-svg"
                viewBox="0 0 640 580"
                preserveAspectRatio="xMidYMid meet"
                xmlns="http://www.w3.org/2000/svg"
                aria-label="Virtual Office 2.5D Blueprint"
              >
                <defs>
                  <pattern id="blueprint-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                    <path
                      d="M 24 0 L 0 0 0 24"
                      fill="none"
                      stroke="rgba(212, 162, 83, 0.08)"
                      strokeWidth="1"
                    />
                  </pattern>
                </defs>

                {/* Deep Aegean Blueprint Field */}
                <rect x="0" y="0" width="640" height="580" fill="#0d1d24" />
                <rect x="0" y="34" width="640" height="546" fill="url(#blueprint-grid)" />

                {/* 4 Illuminated Guild Chambers */}
                <rect x="10" y="40" width="286" height="214" rx="4" fill="rgba(212, 162, 83, 0.07)" stroke="rgba(212, 162, 83, 0.2)" strokeWidth="1" />
                <rect x="344" y="40" width="286" height="214" rx="4" fill="rgba(200, 83, 50, 0.09)" stroke="rgba(200, 83, 50, 0.24)" strokeWidth="1" />
                <rect x="10" y="346" width="286" height="224" rx="4" fill="rgba(30, 122, 104, 0.11)" stroke="rgba(52, 211, 153, 0.2)" strokeWidth="1" />
                <rect x="344" y="346" width="286" height="224" rx="4" fill="rgba(90, 79, 207, 0.09)" stroke="rgba(165, 180, 252, 0.18)" strokeWidth="1" />

                {/* Crossroads Hallway + Hermes Compass Rose Medallion */}
                <rect x="12" y="274" width="616" height="36" fill="#122630" />
                <rect x="304" y="38" width="32" height="532" fill="#122630" />
                <g transform="translate(320, 292)" opacity="0.55">
                  <circle cx="0" cy="0" r="15" fill="none" stroke="#d4a253" strokeWidth="1" />
                  <circle cx="0" cy="0" r="9" fill="none" stroke="#d4a253" strokeWidth="0.8" strokeDasharray="2 2" />
                  <polygon points="0,-14 3,-3 14,0 3,3 0,14 -3,3 -14,0 -3,-3" fill="rgba(212,162,83,0.35)" stroke="#d4a253" strokeWidth="0.8" />
                </g>

                {/* Top Back Wall (Etched Brass & Slate 2.5D) */}
                <rect x="0" y="0" width="640" height="7" fill="#071014" />
                <rect x="0" y="7" width="640" height="28" fill="#152b36" stroke="#8a6c37" strokeWidth="1" />

                {/* Top Brass-Trimmed Room Cartouches */}
                <rect x="18" y="10" width="138" height="22" rx="3" fill="#091318" stroke="#d4a253" strokeWidth="1" />
                <circle cx="30" cy="21" r="3.5" fill="#e8bd72" />
                <text x="41" y="25" fontSize="11.5" fontWeight="700" fill="#f3ede0">
                  Command Room
                </text>

                <rect x="352" y="10" width="136" height="22" rx="3" fill="#091318" stroke="#c85332" strokeWidth="1" />
                <circle cx="364" cy="21" r="3.5" fill="#f97316" />
                <text x="375" y="25" fontSize="11.5" fontWeight="700" fill="#f3ede0">
                  Dev Workspace
                </text>

                {/* Etched Brass Partition Walls */}
                <rect x="296" y="8" width="8" height="252" fill="#17303b" stroke="#8a6c37" strokeWidth="1" />
                <rect x="336" y="8" width="8" height="252" fill="#17303b" stroke="#8a6c37" strokeWidth="1" />
                <rect x="296" y="320" width="8" height="260" fill="#17303b" stroke="#8a6c37" strokeWidth="1" />
                <rect x="336" y="320" width="8" height="260" fill="#17303b" stroke="#8a6c37" strokeWidth="1" />

                <rect x="0" y="256" width="172" height="5" fill="#8a6c37" />
                <rect x="0" y="261" width="172" height="12" fill="#152b36" stroke="#6f562a" strokeWidth="1" />
                <rect x="238" y="256" width="66" height="5" fill="#8a6c37" />
                <rect x="238" y="261" width="66" height="12" fill="#152b36" stroke="#6f562a" strokeWidth="1" />

                <rect x="336" y="256" width="66" height="5" fill="#8a6c37" />
                <rect x="336" y="261" width="66" height="12" fill="#152b36" stroke="#6f562a" strokeWidth="1" />
                <rect x="468" y="256" width="172" height="5" fill="#8a6c37" />
                <rect x="468" y="261" width="172" height="12" fill="#152b36" stroke="#6f562a" strokeWidth="1" />

                <rect x="0" y="312" width="172" height="5" fill="#8a6c37" />
                <rect x="0" y="317" width="172" height="24" fill="#152b36" stroke="#6f562a" strokeWidth="1" />
                <rect x="238" y="312" width="66" height="5" fill="#8a6c37" />
                <rect x="238" y="317" width="66" height="24" fill="#152b36" stroke="#6f562a" strokeWidth="1" />

                <rect x="336" y="312" width="66" height="5" fill="#8a6c37" />
                <rect x="336" y="317" width="66" height="24" fill="#152b36" stroke="#6f562a" strokeWidth="1" />
                <rect x="468" y="312" width="172" height="5" fill="#8a6c37" />
                <rect x="468" y="317" width="172" height="24" fill="#152b36" stroke="#6f562a" strokeWidth="1" />

                {/* Bottom Room Cartouches */}
                <rect x="18" y="318" width="126" height="21" rx="3" fill="#091318" stroke="#1e7a68" strokeWidth="1" />
                <circle cx="30" cy="328.5" r="3.5" fill="#34d399" />
                <text x="41" y="332.5" fontSize="11.5" fontWeight="700" fill="#f3ede0">
                  Ops &amp; Server
                </text>

                <rect x="486" y="318" width="124" height="21" rx="3" fill="#091318" stroke="#818cf8" strokeWidth="1" />
                <circle cx="498" cy="328.5" r="3.5" fill="#a5b4fc" />
                <text x="509" y="332.5" fontSize="11.5" fontWeight="700" fill="#f3ede0">
                  Lounge Area
                </text>

                {/* ROOM 1: Command Room Strategy Table */}
                <rect x="78" y="142" width="154" height="9" rx="3" fill="rgba(0,0,0,0.4)" />
                <rect x="76" y="132" width="158" height="11" rx="3" fill="#17303b" stroke="#8a6c37" strokeWidth="1" />
                <rect x="76" y="96" width="158" height="38" rx="4" fill="#1d3a47" stroke="#d4a253" strokeWidth="1.2" />
                <rect x="112" y="106" width="86" height="17" rx="2" fill="rgba(212,162,83,0.18)" stroke="rgba(212,162,83,0.5)" strokeWidth="0.9" />

                {/* ROOM 2: Dev Workspace Desks */}
                <BlueprintDesk x={368} y={60} glow="#f97316" />
                <BlueprintDesk x={456} y={60} glow="#f97316" />
                <BlueprintDesk x={544} y={60} glow="#f97316" />
                <BlueprintDesk x={368} y={184} glow="#f97316" />
                <BlueprintDesk x={456} y={184} glow="#f97316" />
                <BlueprintDesk x={544} y={184} glow="#f97316" />

                {/* ROOM 3: Ops & Server Monoliths */}
                <g transform="translate(20, 362)">
                  <rect x="0" y="0" width="38" height="12" rx="2" fill="#1e3c48" stroke="#8a6c37" strokeWidth="0.9" />
                  <rect x="0" y="12" width="38" height="72" rx="2" fill="#081217" stroke="#8a6c37" strokeWidth="1" />
                  <line x1="7" y1="25" x2="31" y2="25" stroke="#34d399" strokeWidth="1.8" strokeLinecap="round" />
                  <line x1="7" y1="37" x2="31" y2="37" stroke="#e8bd72" strokeWidth="1.8" strokeLinecap="round" />
                  <line x1="7" y1="49" x2="31" y2="49" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" />
                  <line x1="7" y1="61" x2="31" y2="61" stroke="#34d399" strokeWidth="1.8" strokeLinecap="round" />
                </g>
                <g transform="translate(20, 464)">
                  <rect x="0" y="0" width="38" height="12" rx="2" fill="#1e3c48" stroke="#8a6c37" strokeWidth="0.9" />
                  <rect x="0" y="12" width="38" height="72" rx="2" fill="#081217" stroke="#8a6c37" strokeWidth="1" />
                  <line x1="7" y1="25" x2="31" y2="25" stroke="#34d399" strokeWidth="1.8" strokeLinecap="round" />
                  <line x1="7" y1="37" x2="31" y2="37" stroke="#f97316" strokeWidth="1.8" strokeLinecap="round" />
                  <line x1="7" y1="49" x2="31" y2="49" stroke="#e8bd72" strokeWidth="1.8" strokeLinecap="round" />
                </g>
                <BlueprintDesk x={96} y={376} glow="#34d399" />
                <BlueprintDesk x={196} y={376} glow="#34d399" />

                {/* ROOM 4: Lounge Divan & Tea Table */}
                <g transform="translate(364, 368)">
                  <rect x="4" y="42" width="132" height="8" rx="3" fill="rgba(0,0,0,0.35)" />
                  <rect x="0" y="0" width="140" height="16" rx="4" fill="#9c6f27" stroke="#e8bd72" strokeWidth="1" />
                  <rect x="10" y="14" width="120" height="22" rx="3" fill="#203b48" stroke="#c89b54" strokeWidth="1" />
                  <rect x="0" y="36" width="140" height="7" rx="2" fill="#091318" />
                </g>
                <rect x="404" y="415" width="60" height="14" rx="3" fill="#17303b" stroke="#c89b54" strokeWidth="1" />
                <rect x="524" y="364" width="90" height="24" rx="3" fill="#17303b" stroke="#c89b54" strokeWidth="1" />
                <circle cx="546" cy="376" r="5" fill="#e8bd72" />
                <rect x="578" y="371" width="22" height="10" rx="2" fill="#c85332" />
                <rect x="588" y="528" width="20" height="14" rx="3" fill="#9c6f27" />
                <circle cx="598" cy="521" r="11" fill="#1e7a68" stroke="#34d399" strokeWidth="1" />

                {/* Corner Brass Filigree Brackets */}
                <path d="M 4 22 V 4 H 22 M 618 4 H 636 V 22 M 4 558 V 576 H 22 M 618 576 H 636 V 558" stroke="#d4a253" strokeWidth="2" fill="none" />
                <rect x="0.75" y="0.75" width="638.5" height="578.5" fill="none" stroke="rgba(212,162,83,0.45)" strokeWidth="1.5" />

                {/* Illuminated Stick-Figure Automata (with Vellum Name Scrolls) */}
                {state.employees.map((emp) => {
                  const m = motionMapRef.current[emp.id];
                  const isSelected = state.selectedOfficeAgentId === emp.id;
                  const accent = emp.accentColor || '#d4a253';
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
                      <rect className="agent-halo" x="-38" y="-44" width="76" height="72" rx="6" />
                      <ellipse cx="0" cy="21" rx="10" ry="3.5" fill="rgba(0,0,0,0.45)" />
                      <rect
                        x="-36"
                        y="-42"
                        width="72"
                        height="26"
                        rx="3"
                        fill="#f5efe2"
                        stroke="#d4a253"
                        strokeWidth="1.1"
                      />
                      <text x="0" y="-29" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#152329">
                        {emp.shortName}
                      </text>
                      <text x="0" y="-19" textAnchor="middle" fontSize="9.2" fontWeight="600" fill="#4a5d66">
                        {emp.role}
                      </text>
                      <circle cx="0" cy="-6" r="5.2" fill="#091318" stroke={accent} strokeWidth="2.6" />
                      <line x1="0" y1="-0.8" x2="0" y2="11" stroke="#f3ede0" strokeWidth="2" strokeLinecap="round" />
                      <line className="stick-arm-l" x1="0" y1="3" x2="-7" y2="7" stroke="#f3ede0" strokeWidth="1.9" strokeLinecap="round" />
                      <line className="stick-arm-r" x1="0" y1="3" x2="7" y2="7" stroke="#f3ede0" strokeWidth="1.9" strokeLinecap="round" />
                      <line className="stick-leg-l" x1="0" y1="11" x2="-5" y2="20" stroke="#f3ede0" strokeWidth="2" strokeLinecap="round" />
                      <line className="stick-leg-r" x1="0" y1="11" x2="5" y2="20" stroke="#f3ede0" strokeWidth="2" strokeLinecap="round" />
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Brass Medallion Agent Dock */}
            <div className="office-dock">
              <div className="office-dock-agents">
                {state.employees.map((emp) => {
                  const active = state.selectedOfficeAgentId === emp.id;
                  return (
                    <button
                      key={emp.id}
                      type="button"
                      className={`office-dock-token ${active ? 'is-active' : ''}`}
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          selectedOfficeAgentId:
                            prev.selectedOfficeAgentId === emp.id ? null : emp.id,
                        }))
                      }
                    >
                      <AgentAvatar employee={emp} size="sm" />
                      <span>{emp.shortName}</span>
                      <span className="dock-room-tag">{emp.room.split(' ')[0]}</span>
                    </button>
                  );
                })}
              </div>
              <span className="text-xs text-sanctum-muted hide-mobile">Pilih agen</span>
            </div>

            {/* Vellum Agent Status Card */}
            {selectedOfficeAgent && (
              <div className="agent-popover" role="dialog" aria-label="Agent Status">
                <div className="flex-between">
                  <div className="flex-row">
                    <AgentAvatar employee={selectedOfficeAgent} size="sm" />
                    <div>
                      <div style={{ fontSize: '0.9rem', fontWeight: 700, lineHeight: 1.2 }}>
                        {selectedOfficeAgent.name}{' '}
                        <span className="text-xs text-muted">{selectedOfficeAgent.handle}</span>
                      </div>
                      <div className="text-xs text-muted">
                        {selectedOfficeAgent.room} ({selectedOfficeAgent.model})
                      </div>
                    </div>
                  </div>
                  <div className="flex-row">
                    <span className="seal-tag seal-tag--jade">
                      {selectedOfficeAgent.status || 'Active'}
                    </span>
                    <button
                      type="button"
                      className="icon-crest-btn icon-crest-btn--vellum icon-crest-btn--sm"
                      aria-label="Close"
                      onClick={() =>
                        setState((prev) => ({ ...prev, selectedOfficeAgentId: null }))
                      }
                    >
                      <X size={15} strokeWidth={1.8} />
                    </button>
                  </div>
                </div>

                <div className="agent-popover-activity">
                  <span className="text-muted">Aktivitas:</span>{' '}
                  <strong>{selectedOfficeAgent.currentActivity}</strong>
                </div>

                <div className="flex-between" style={{ flexWrap: 'wrap', gap: 6 }}>
                  <div className="flex-row" style={{ flexWrap: 'wrap', gap: 4 }}>
                    <span className="text-xs text-muted">Pindah:</span>
                    {ROOM_NAMES.map((r) => (
                      <button
                        key={r}
                        type="button"
                        className={`guild-btn guild-btn--sm ${selectedOfficeAgent.room === r ? 'guild-btn--brass' : ''}`}
                        onClick={() => commandAgentWalkToRoom(selectedOfficeAgent, r)}
                      >
                        {r.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="guild-btn guild-btn--sm guild-btn--copper"
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        activeChannel: selectedOfficeAgent.id,
                        selectedOfficeAgentId: null,
                      }))
                    }
                  >
                    <MessageSquare size={13} strokeWidth={2} />
                    <span>Buka DM</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Chronometer Telegraph Log */}
        <section className="telegraph-console">
          <div className="telegraph-head">
            <h2 className="telegraph-title">
              <span className="jewel jewel--jade" aria-hidden="true" />
              <span>Live Activity Log</span>
            </h2>
            <button
              type="button"
              className="guild-btn guild-btn--sm guild-btn--sanctum"
              onClick={() => setState((prev) => ({ ...prev, activityLog: [] }))}
            >
              <Trash2 size={12} strokeWidth={1.8} />
              <span>Clear</span>
            </button>
          </div>
          <div className="activity-log">
            {state.activityLog.length === 0 ? (
              <div className="text-xs text-sanctum-muted">Log aktivitas kosong.</div>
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

      {/* Right Column (60%): Warm Vellum Grand Dispatch Chat Hub */}
      <section className="vellum-folio chat-folio">
        <div className="vellum-head">
          <div className="flex-row">
            <button
              type="button"
              className="icon-crest-btn icon-crest-btn--vellum icon-crest-btn--sm"
              aria-label="Toggle Contacts & Groups"
              aria-expanded={state.chatSidebarOpen}
              title="Buka atau tutup daftar kontak dan grup"
              onClick={() =>
                setState((prev) => ({ ...prev, chatSidebarOpen: !prev.chatSidebarOpen }))
              }
            >
              <PanelLeft size={16} strokeWidth={1.8} />
            </button>
            <div>
              <h2 className="vellum-title" style={{ lineHeight: 1.15 }}>
                {channelTitle}
              </h2>
              <div className="vellum-sub">{channelSub}</div>
            </div>
          </div>

          <span className="seal-tag seal-tag--amber">{state.mode} Mode</span>
        </div>

        <div className={`chat-hub-layout ${state.chatSidebarOpen ? 'is-sidebar-open' : ''}`}>
          {/* Collapsible Contacts Rail */}
          <div className="chat-channels">
            <button
              type="button"
              className={`channel-btn ${state.activeChannel === 'group' ? 'is-active' : ''}`}
              onClick={() => setState((prev) => ({ ...prev, activeChannel: 'group' }))}
            >
              <AgentAvatar initials="GR" accentColor="#152329" size="sm" />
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
                <AgentAvatar employee={emp} size="sm" />
                <span className="channel-meta">
                  <span className="channel-name">{emp.name}</span>
                  <span className="channel-role">
                    {emp.handle} ({emp.role})
                  </span>
                </span>
              </button>
            ))}
          </div>

          {/* Ruled Vellum Chat Thread */}
          <div className="chat-thread">
            <div className="chat-messages" ref={chatMessagesRef}>
              {messages.length === 0 ? (
                <div className="text-sm text-muted" style={{ margin: 'auto', textAlign: 'center' }}>
                  Belum ada korespondensi di kanal ini. Tulis pesan pertama di bawah.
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
                        <AgentAvatar initials="ME" accentColor="#152329" size="sm" title="You" />
                      ) : (
                        <AgentAvatar
                          employee={senderEmp}
                          initials={m.sender.replace(/^@/, '').slice(0, 2).toUpperCase()}
                          accentColor={senderEmp?.accentColor || '#c48b31'}
                          size="sm"
                          title={m.sender}
                        />
                      )}
                      <div
                        className={`dispatch-note dispatch-note--${m.role === 'user' ? 'user' : 'agent'}`}
                      >
                        <div className="dispatch-sender">{m.sender}</div>
                        <div>{m.text}</div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form className="chat-composer" onSubmit={handleChatSubmit}>
              <input
                type="text"
                className="input"
                placeholder={`Kirim instruksi ke ${channelTitle}...`}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                autoComplete="off"
              />
              <button type="submit" className="guild-btn guild-btn--copper">
                <span>Kirim</span>
                <Send size={14} strokeWidth={2} />
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
