'use client';

import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import type { HermesState, ToastItem, AgentMotion, PageKey } from '@/types/hermes';

export const AGENT_ACCENTS = ['#0ea5e9', '#ff6b4a', '#12b886', '#eab308', '#8b5cf6'];

/**
 * Synthetic client-side demonstration seed data until FastAPI + vm-hermes backend is wired.
 */
export const IS_SYNTHETIC_DEMO_DATA = true;

const INITIAL_STATE: HermesState = {
  currentPage: 'workspace',
  mode: 'Fast',
  headerTokens: 4200,
  vpsStatus: 'OK',

  activeSessionId: 'session-group-all',
  activeChannel: 'group',
  chatSidebarOpen: false,
  selectedOfficeAgentId: null,

  sessions: [
    { id: 'session-group-all', title: 'Group All Teams' },
    { id: 'session-debug-yaml', title: 'Debug config.yaml' },
    { id: 'session-daily-obsidian', title: 'Daily Obsidian' },
    { id: 'session-test-attendance', title: 'Test Attendance' },
  ],

  messagesBySession: {
    'session-group-all': {
      group: [
        {
          sender: 'You',
          role: 'user',
          text: 'Status terbaru workspace dan sinkronisasi Obsidian hari ini?',
        },
        {
          sender: '@Lead',
          role: 'agent',
          text: 'Semua layanan systemd aktif. @Dev baru saja menyelesaikan debug config.yaml.',
        },
        {
          sender: 'You',
          role: 'user',
          text: 'Oke, pastikan mode hemat token tetap aktif ya.',
        },
        {
          sender: '@Dev',
          role: 'agent',
          text: 'Siap! Mode lazy: true sudah aktif di MCP dan deepseek-flash siap dipakai.',
        },
      ],
      lead: [
        {
          sender: '@Lead',
          role: 'agent',
          text: 'Halo! Saya Lead Coordinator. Ada tugas yang perlu dibagi ke tim?',
        },
      ],
      dev: [
        {
          sender: '@Dev',
          role: 'agent',
          text: 'Siap coding. Kirim error log atau repo yang ingin dicek.',
        },
      ],
      ops: [
        {
          sender: '@Ops',
          role: 'agent',
          text: 'Obsidian vault & Syncthing terpantau normal. Backup terakhir 10:15 WIB.',
        },
      ],
    },
    'session-debug-yaml': {
      group: [
        { sender: 'You', role: 'user', text: 'Cek error indentation di config.yaml.' },
        {
          sender: '@Dev',
          role: 'agent',
          text: 'Ditemukan tab di baris 14. Sudah diganti 2 spasi dan set lazy: true.',
        },
      ],
    },
    'session-daily-obsidian': {
      group: [
        {
          sender: '@Ops',
          role: 'agent',
          text: 'Daily Distillation 2026-12-02.md sudah disinkronkan ke vm-hermes.',
        },
      ],
    },
    'session-test-attendance': {
      group: [
        {
          sender: '@Ops',
          role: 'agent',
          text: 'Moodle Bot: Presensi otomatis matkul Jaringan Komputer pukul 09:00 WIB berhasil.',
        },
      ],
    },
  },

  activityLog: [
    { time: '16:35:12', text: '[System] hermes-gateway.service heartbeat OK' },
    { time: '16:32:04', text: '[@Dev] Updated config.yaml -> lazy: true' },
    { time: '16:28:40', text: '[@Ops] Syncthing synced 01-Daily/2026-12-02.md to vm-hermes' },
    { time: '16:20:15', text: '[@Lead] Delegated token optimization check to @Dev' },
  ],

  selectedEmployeeId: null,
  rosterViewMode: 'card',
  employees: [
    {
      id: 'lead',
      shortName: 'Lead',
      name: 'Lead Coordinator',
      handle: '@Lead',
      role: 'Coordinator',
      model: 'deepseek-reasoner',
      thinking: true,
      characterAsset: 'stick-default',
      accentColor: '#0ea5e9',
      soulPrompt: 'Koordinasikan tugas antar agen secara ringkas dan terstruktur...',
      tools: { terminal: false, read_file: true, playwright: false },
      status: 'Working',
      room: 'Command Room',
      currentActivity: 'Menyusun pembagian task tim dan memantau heartbeat gateway.',
      avatarUrl: '',
    },
    {
      id: 'dev',
      shortName: 'Dev',
      name: 'Dev Engineer',
      handle: '@Dev',
      role: 'Code & Git',
      model: 'deepseek-flash',
      thinking: true,
      characterAsset: 'stick-default',
      accentColor: '#ff6b4a',
      soulPrompt: 'Jawab langsung ke kode...',
      tools: { terminal: true, read_file: true, playwright: false },
      status: 'Working',
      room: 'Dev Workspace',
      currentActivity: 'Debugging config.yaml dan mengoptimalkan mode lazy: true.',
      avatarUrl: '',
    },
    {
      id: 'ops',
      shortName: 'Ops',
      name: 'Ops Specialist',
      handle: '@Ops',
      role: 'Obsidian',
      model: 'deepseek-flash',
      thinking: false,
      characterAsset: 'stick-default',
      accentColor: '#12b886',
      soulPrompt: 'Kelola vault Obsidian, catatan harian, dan automasi backup...',
      tools: { terminal: true, read_file: true, playwright: true },
      status: 'Syncing',
      room: 'Ops & Server Room',
      currentActivity: 'Menyinkronkan 01-Daily/2026-12-02.md via Syncthing ke vm-hermes.',
      avatarUrl: '',
    },
  ],

  skills: [
    { id: 'caveman', name: 'caveman', enabled: true },
    { id: 'obsidian-distill', name: 'obsidian-distill', enabled: true },
    { id: 'sanity-cms', name: 'sanity-cms', enabled: false },
  ],

  memoryTab: 'tree',
  memoryViewMode: 'preview',
  memorySearch: '',
  activeNotePath: '01-Daily/2026-12-02.md',
  expandedFolders: {
    'obsidian-vault': true,
    '00-Inbox': false,
    '01-Daily': true,
    '02-Projects': false,
    '03-Knowledge': false,
  },
  vaultNotes: {
    '00-Inbox/quick-capture.md': {
      folder: '00-Inbox',
      name: 'quick-capture.md',
      lastSynced: '15 mins ago',
      content: `# Quick Capture\n\n- Ide integrasi webhook Telegram untuk notifikasi rate limit.\n- Review struktur template web Hermes Workspace.`,
    },
    '01-Daily/2026-12-02.md': {
      folder: '01-Daily',
      name: '2026-12-02.md',
      date: '2026-12-02',
      lastSynced: '2 mins ago',
      content: `# Daily Distillation - Wednesday, Dec 2, 2026
Synced via Syncthing to vm-hermes

## AI Agent Logs & Workspace Updates
- Berhasil debug error di config.yaml dan atur mode "lazy: true".
- Tim @Dev dan @Lead berhasil bypass chat hemat token.
- Moodle Bot: Selesai presensi otomatis matkul Jaringan Komputer Pukul 09:00 WIB.

## Obsidian Progress
- Backup selesai jam 10:15 WIB ke ~/obsidian-vault/.
- Mengatur blueprint web custom dengan Next.js dan FastAPI.`,
    },
    '01-Daily/2026-12-01.md': {
      folder: '01-Daily',
      name: '2026-12-01.md',
      date: '2026-12-01',
      lastSynced: '1 day ago',
      content: `# Daily Distillation - Tuesday, Dec 1, 2026
Synced via Syncthing to vm-hermes

## AI Agent Logs & Workspace Updates
- Setup awal MCP GitHub dengan mode stdio lazy.
- Evaluasi biaya token harian DeepSeek-Flash.`,
    },
    '01-Daily/2026-11-30.md': {
      folder: '01-Daily',
      name: '2026-11-30.md',
      date: '2026-11-30',
      lastSynced: '2 days ago',
      content: `# Daily Distillation - Monday, Nov 30, 2026
Synced via Syncthing to vm-hermes

## Summary
- Inisialisasi repositori Hermes-AI dan struktur wireframe UI.`,
    },
    '02-Projects/hermes-workspace.md': {
      folder: '02-Projects',
      name: 'hermes-workspace.md',
      lastSynced: '1 hour ago',
      content: `# Project: Hermes Workspace\n\n## Modules\n- Virtual Office 2D & Chat Hub\n- Employee Studio & Skill Manager\n- Memory Explorer (Obsidian Vault)\n- API & Usage Analytics\n- System & MCP Control`,
    },
    '03-Knowledge/mcp-lazy-mode.md': {
      folder: '03-Knowledge',
      name: 'mcp-lazy-mode.md',
      lastSynced: '3 hours ago',
      content: `# MCP Auto Lazy Mode\n\nMengaktifkan \`lazy: true\` menjaga konsumsi RAM MCP tetap 0 MB saat idle pada VPS 836 MB.`,
    },
  },

  apiUsage: {
    deepseekBalance: 4.21,
    deepseekCap: 5.0,
    openrouterBalance: 12.45,
    extraCreditIdr: 20000,
    rateLimits: [
      {
        id: 'ds-qwen',
        label: 'DeepSeek API (Qwen-3B/7B)',
        metric: 'RPM: 940 / 1000',
        percent: 94,
        noLimit: false,
        colorClass: 'progress-fill--striped-blue',
      },
      {
        id: 'ds-flash',
        label: 'DeepSeek API (DeepSeek-Flash)',
        metric: 'TPM: 140K / 150K',
        percent: 93,
        noLimit: false,
        colorClass: 'progress-fill--orange',
      },
      {
        id: 'or-claude',
        label: 'OpenRouter API (Haiku/Sonnet)',
        metric: 'RPM: 50 / 50',
        percent: 0,
        noLimit: true,
        colorClass: 'progress-fill--pink',
      },
    ],
    tokenBurn: [
      { handle: '@Dev', percent: 62, tokens: 124500, colorClass: 'progress-fill--orange' },
      { handle: '@Lead', percent: 39, tokens: 78200, colorClass: 'progress-fill--striped-blue' },
      { handle: '@Ops', percent: 12, tokens: 24100, colorClass: 'progress-fill--pink' },
    ],
    estimatedCostUsd: 0.13,
    envKeys: [
      { key: 'DEEPSEEK_API_KEY', value: 'sk-9f8e7d6c5b4a3210987654325a2d', visible: false },
      { key: 'OPENROUTER_API_KEY', value: 'sk-or-v1-1234567890abcdef8f4b', visible: false },
      { key: 'TELEGRAM_BOT_TOKEN', value: '7412889900:AAF-sampletoken-df88', visible: false },
    ],
  },

  system: {
    mcpIntegrations: [
      {
        id: 'sanity',
        name: 'Sanity CMS',
        transport: 'Remote HTTP',
        status: 'Connected',
        enabled: true,
        actionLabel: 'Re-Auth',
      },
      {
        id: 'github',
        name: 'GitHub MCP',
        transport: 'Stdio - lazy: true',
        status: 'Idle (0 MB RAM)',
        enabled: true,
        actionLabel: 'Config',
      },
      {
        id: 'gworkspace',
        name: 'Google Workspace',
        transport: 'OAuth',
        status: 'Token Expired',
        enabled: false,
        actionLabel: 'Login via Tunnel',
      },
    ],
    vps: {
      hostname: 'vm-hermes',
      ramUsed: 580,
      ramTotal: 836,
      swapUsed: 640,
      swapTotal: 4096,
      diskUsed: 24.5,
      diskTotal: 61.0,
    },
    services: [
      { name: 'hermes-gateway.service', status: 'Active' },
      { name: 'hermes-bridge.service', status: 'Active' },
      { name: 'moodle-bot.service', status: 'Active' },
      { name: 'syncthing.service', status: 'Active' },
    ],
  },
};

export function formatTokenCount(count: number): string {
  if (count >= 1000) return `${(count / 1000).toFixed(1)}k`;
  return String(count);
}

export function maskSecret(value: string): string {
  if (!value || value.length <= 8) return '********';
  return `${value.slice(0, 4)}${'*'.repeat(Math.max(8, value.length - 8))}${value.slice(-4)}`;
}

interface WorkspaceContextValue {
  state: HermesState;
  setState: React.Dispatch<React.SetStateAction<HermesState>>;
  toasts: ToastItem[];
  showToast: (message: string) => void;
  addActivityLog: (text: string) => void;
  navigateTo: (page: PageKey) => void;
  motionMapRef: React.MutableRefObject<Record<string, AgentMotion>>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<HermesState>(INITIAL_STATE);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastIdRef = useRef(1);
  const motionMapRef = useRef<Record<string, AgentMotion>>({});

  const showToast = useCallback((message: string) => {
    const id = toastIdRef.current++;
    setToasts((prev) => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }, []);

  const addActivityLog = useCallback((text: string) => {
    const time = new Date().toTimeString().slice(0, 8);
    setState((prev) => ({
      ...prev,
      activityLog: [{ time, text }, ...prev.activityLog].slice(0, 40),
    }));
  }, []);

  const navigateTo = useCallback((page: PageKey) => {
    setState((prev) => ({ ...prev, currentPage: page }));
  }, []);

  return (
    <WorkspaceContext.Provider
      value={{ state, setState, toasts, showToast, addActivityLog, navigateTo, motionMapRef }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
