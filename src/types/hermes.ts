export type PageKey = 'workspace' | 'team' | 'memory' | 'api' | 'system';
export type InferenceMode = 'Fast' | 'Deep';
export type RosterViewMode = 'card' | 'list';
export type MemoryTab = 'calendar' | 'tree' | 'graph';
export type MemoryViewMode = 'preview' | 'edit';

export interface ChatSession {
  id: string;
  title: string;
}

export interface ChatMessage {
  sender: string;
  role: 'user' | 'agent';
  text: string;
}

export interface ActivityLogEntry {
  time: string;
  text: string;
}

export interface EmployeeTools {
  terminal: boolean;
  read_file: boolean;
  playwright: boolean;
}

export interface Employee {
  id: string;
  shortName: string;
  name: string;
  handle: string;
  role: string;
  model: string;
  thinking: boolean;
  characterAsset: string;
  accentColor: string;
  soulPrompt: string;
  tools: EmployeeTools;
  status: string;
  room: string;
  currentActivity: string;
  avatarUrl: string;
}

export interface SkillItem {
  id: string;
  name: string;
  enabled: boolean;
}

export interface VaultNote {
  folder: string;
  name: string;
  date?: string;
  lastSynced: string;
  content: string;
}

export interface RateLimitItem {
  id: string;
  label: string;
  metric: string;
  percent: number;
  noLimit: boolean;
  colorClass: string;
}

export interface TokenBurnRow {
  handle: string;
  percent: number;
  tokens: number;
  colorClass: string;
}

export interface EnvKeyItem {
  key: string;
  value: string;
  visible: boolean;
}

export interface McpIntegration {
  id: string;
  name: string;
  transport: string;
  status: string;
  enabled: boolean;
  actionLabel: string;
}

export interface SystemService {
  name: string;
  status: string;
}

export interface VpsMetrics {
  hostname: string;
  ramUsed: number;
  ramTotal: number;
  swapUsed: number;
  swapTotal: number;
  diskUsed: number;
  diskTotal: number;
}

export interface ToastItem {
  id: number;
  message: string;
}

export interface AgentMotion {
  x: number;
  y: number;
  currentRoom: string;
  path: Array<{ x: number; y: number }>;
  walkPhase: number;
  isWalking: boolean;
}

export interface HermesState {
  currentPage: PageKey;
  mode: InferenceMode;
  headerTokens: number;
  vpsStatus: string;

  activeSessionId: string;
  activeChannel: string;
  chatSidebarOpen: boolean;
  selectedOfficeAgentId: string | null;

  sessions: ChatSession[];
  messagesBySession: Record<string, Record<string, ChatMessage[]>>;
  activityLog: ActivityLogEntry[];

  selectedEmployeeId: string | null;
  rosterViewMode: RosterViewMode;
  employees: Employee[];
  skills: SkillItem[];

  memoryTab: MemoryTab;
  memoryViewMode: MemoryViewMode;
  memorySearch: string;
  activeNotePath: string;
  expandedFolders: Record<string, boolean>;
  vaultNotes: Record<string, VaultNote>;

  apiUsage: {
    deepseekBalance: number;
    deepseekCap: number;
    openrouterBalance: number;
    extraCreditIdr: number;
    rateLimits: RateLimitItem[];
    tokenBurn: TokenBurnRow[];
    estimatedCostUsd: number;
    envKeys: EnvKeyItem[];
  };

  system: {
    mcpIntegrations: McpIntegration[];
    vps: VpsMetrics;
    services: SystemService[];
  };
}
