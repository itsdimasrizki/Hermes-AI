'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Calendar,
  FolderTree,
  Network,
  Search,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Folder,
  FileText,
  Pencil,
  Eye,
  Save,
  Trash2,
  Plus,
  RefreshCw,
  Upload,
  Download,
  FolderPlus,
} from 'lucide-react';
import { useWorkspace } from '@/context/WorkspaceContext';
import { apiRequest, ETagConflictError } from '@/lib/apiClient';
import { ConflictDialog } from '@/components/ConflictDialog';

const BASE_FOLDERS = [
  { key: '00-Inbox', label: '00-Inbox' },
  { key: '01-Daily', label: '01-Daily (Notes)' },
  { key: '02-Projects', label: '02-Projects' },
  { key: '03-Knowledge', label: '03-Knowledge' },
];

const GRAPH_NODE_COLORS = ['#0ea5e9', '#ff6b4a', '#12b886', '#eab308', '#8b5cf6', '#ec4899'];

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function renderInlineFormatted(text: string): React.ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="mono"
          style={{
            background: 'var(--sky-tint)',
            color: 'var(--sky-ink)',
            padding: '2px 7px',
            borderRadius: 6,
            fontSize: '0.84em',
          }}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function MarkdownPreview({ content }: { content: string }) {
  const lines = content.split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyPrefix: string) => {
    if (listItems.length > 0) {
      blocks.push(
        <ul key={`ul-${keyPrefix}`}>
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInlineFormatted(item)}</li>
          ))}
        </ul>
      );
      listItems = [];
    }
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(String(idx));
      return;
    }
    if (line.startsWith('# ')) {
      flushList(String(idx));
      blocks.push(<h1 key={`h1-${idx}`}>{renderInlineFormatted(line.slice(2))}</h1>);
    } else if (line.startsWith('## ')) {
      flushList(String(idx));
      blocks.push(<h2 key={`h2-${idx}`}>{renderInlineFormatted(line.slice(3))}</h2>);
    } else if (line.startsWith('- ')) {
      listItems.push(line.slice(2));
    } else {
      flushList(String(idx));
      blocks.push(<p key={`p-${idx}`}>{renderInlineFormatted(line)}</p>);
    }
  });
  flushList('end');

  return <article className="md-viewer">{blocks}</article>;
}

export function MemoryPage() {
  const {
    state,
    setState,
    showToast,
    addActivityLog,
    vaultReadOnly,
    refreshMemory,
    openVaultFile,
  } = useWorkspace();

  const activePath = state.activeNotePath;
  const activeNote = activePath
    ? state.vaultNotes[activePath]
    : Object.values(state.vaultNotes)[0];

  const [draftContent, setDraftContent] = useState(activeNote?.content ?? '');
  const [saving, setSaving] = useState(false);
  const [loadingNote, setLoadingNote] = useState(false);
  const [newNotePath, setNewNotePath] = useState('');
  const [showNewInput, setShowNewInput] = useState(false);
  const [showFolderInput, setShowFolderInput] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [uploadingVault, setUploadingVault] = useState(false);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const [docPreview, setDocPreview] = useState<{
    path: string;
    loading: boolean;
    type: 'table' | 'document' | 'unsupported' | 'error';
    sheets?: Array<{ name: string; rows: string[][] }>;
    paragraphs?: string[];
    error?: string;
  } | null>(null);
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);

  const now = useMemo(() => new Date(), []);
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth()); // 0-indexed

  const [conflict, setConflict] = useState<{
    path: string;
    localContent: string;
    latestContent: string;
    latestEtag: string | null;
  } | null>(null);

  useEffect(() => {
    setDraftContent(activeNote?.content ?? '');
  }, [activePath, activeNote?.content]);

  // Lazy-load content when activeNote has not been fetched from bridge yet
  useEffect(() => {
    if (!activePath || !activeNote || activeNote.loaded) return;
    let cancelled = false;
    setLoadingNote(true);
    openVaultFile(activePath).finally(() => {
      if (!cancelled) setLoadingNote(false);
    });
    return () => {
      cancelled = true;
    };
  }, [activePath, activeNote, openVaultFile]);

  const selectNote = async (path: string) => {
    setState((prev) => ({ ...prev, activeNotePath: path }));
    const existing = state.vaultNotes[path];
    if (!existing || !existing.loaded) {
      setLoadingNote(true);
      await openVaultFile(path);
      setLoadingNote(false);
    }
  };

  const charCount = draftContent.length;
  const charLabel =
    charCount >= 1000 ? `${(charCount / 1000).toFixed(1)}k characters` : `${charCount} characters`;

  const query = state.memorySearch.trim().toLowerCase();

  // Merge standard folders + any dynamic top-level folders from actual vault files
  const allFolders = useMemo(() => {
    const map = new Map(BASE_FOLDERS.map((f) => [f.key, f.label]));
    (state.vaultFolders || []).forEach((folderPath) => {
      const top = folderPath.split('/')[0];
      if (top && !map.has(top)) {
        map.set(top, top);
      }
    });
    Object.values(state.vaultNotes).forEach((note) => {
      if (note.folder && !map.has(note.folder)) {
        map.set(note.folder, note.folder);
      }
    });
    return Array.from(map.entries()).map(([key, label]) => ({ key, label }));
  }, [state.vaultFolders, state.vaultNotes]);

  useEffect(() => {
    const lower = activePath.toLowerCase();
    if (!activePath || !/\.(csv|docx|xlsx|pptx)$/i.test(lower)) {
      setDocPreview(null);
      return;
    }
    let cancelled = false;
    setActiveSheetIdx(0);
    setDocPreview({ path: activePath, loading: true, type: 'unsupported' });
    apiRequest<{
      type: 'table' | 'document' | 'unsupported' | 'error';
      sheets?: Array<{ name: string; rows: string[][] }>;
      paragraphs?: string[];
      error?: string;
    }>(`/api/memory/preview?path=${encodeURIComponent(activePath)}`)
      .then((res) => {
        if (!cancelled) {
          setDocPreview({
            path: activePath,
            loading: false,
            type: res.data.type,
            sheets: res.data.sheets,
            paragraphs: res.data.paragraphs,
            error: res.data.error,
          });
        }
      })
      .catch(() => {
        if (!cancelled) setDocPreview({ path: activePath, loading: false, type: 'error', error: 'Gagal memuat preview' });
      });
    return () => {
      cancelled = true;
    };
  }, [activePath]);

  const handleSaveNote = async (overrideEtag?: string | null) => {
    if (!activePath || vaultReadOnly) return;
    setSaving(true);
    try {
      const headers: Record<string, string> = {};
      const ifMatch = overrideEtag !== undefined ? overrideEtag : activeNote?.etag;
      if (ifMatch) headers['If-Match'] = ifMatch;

      const res = await apiRequest<{ path: string; saved: boolean }>(
        `/api/memory/file?path=${encodeURIComponent(activePath)}`,
        {
          method: 'PUT',
          headers,
          body: { content: draftContent },
        }
      );

      const parts = activePath.split('/');
      const folder = parts.length > 1 ? parts[0] : '00-Inbox';
      const name = parts[parts.length - 1];

      setState((prev) => ({
        ...prev,
        vaultNotes: {
          ...prev.vaultNotes,
          [activePath]: {
            folder,
            name,
            lastSynced: 'just now',
            content: draftContent,
            loaded: true,
            etag: res.etag,
            isSyncConflict: name.includes('.sync-conflict-'),
          },
        },
      }));
      setConflict(null);
      addActivityLog(`[Memory] Saved & synced ${activePath}`);
      showToast(`Tersimpan: ${activePath}`);
    } catch (err: any) {
      if (err instanceof ETagConflictError) {
        try {
          const latest = await apiRequest<{ path: string; content: string }>(
            `/api/memory/file?path=${encodeURIComponent(activePath)}`
          );
          setConflict({
            path: activePath,
            localContent: draftContent,
            latestContent: latest.data.content,
            latestEtag: latest.etag,
          });
        } catch {
          setConflict({
            path: activePath,
            localContent: draftContent,
            latestContent: '',
            latestEtag: null,
          });
        }
      } else {
        showToast(err?.message || 'Gagal menyimpan catatan');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteNote = async () => {
    if (!activePath || !activeNote || vaultReadOnly) return;
    setSaving(true);
    try {
      // If unsaved local-only draft (no etag), just remove locally
      if (!activeNote.etag) {
        setState((prev) => {
          const next = { ...prev.vaultNotes };
          delete next[activePath];
          return {
            ...prev,
            vaultNotes: next,
            activeNotePath: Object.keys(next)[0] || '',
          };
        });
        showToast(`Draft dihapus: ${activePath}`);
        return;
      }

      await apiRequest(`/api/memory/file?path=${encodeURIComponent(activePath)}`, {
        method: 'DELETE',
        headers: { 'If-Match': activeNote.etag },
      });
      addActivityLog(`[Memory] Deleted ${activePath}`);
      showToast(`Dihapus: ${activePath}`);
      await refreshMemory();
    } catch (err: any) {
      if (err instanceof ETagConflictError) {
        showToast('Konflik ETag (409) saat hapus — memuat ulang versi terbaru.');
        await openVaultFile(activePath);
      } else {
        showToast(err?.message || 'Gagal menghapus catatan');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleUploadVaultFile = async (files: FileList | File[]) => {
    if (vaultReadOnly || uploadingVault) return;
    const list = Array.from(files);
    if (list.length === 0) return;
    setUploadingVault(true);
    try {
      let lastPath = '';
      for (const file of list) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('folder', '00-Inbox');
        const res = await fetch('/api/memory/upload', { method: 'POST', body: fd });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(body?.error?.message || `Gagal mengunggah ${file.name}`);
        }
        lastPath = body.path;
      }
      await refreshMemory();
      if (lastPath) {
        setState((prev) => ({
          ...prev,
          activeNotePath: lastPath,
          expandedFolders: { ...prev.expandedFolders, 'obsidian-vault': true, '00-Inbox': true },
        }));
        await openVaultFile(lastPath);
      }
      addActivityLog(`[Memory] Uploaded ${list.length} file ke 00-Inbox`);
      showToast(`${list.length} dokumen/gambar diunggah ke 00-Inbox`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Gagal mengunggah dokumen');
    } finally {
      setUploadingVault(false);
      if (uploadInputRef.current) uploadInputRef.current.value = '';
    }
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (vaultReadOnly) return;
    const raw = newFolderName.trim().replace(/^\/+|\/+$/g, '');
    if (!raw) return;
    try {
      const res = await apiRequest<{ path: string; created: boolean }>('/api/memory/folder', {
        method: 'POST',
        body: { path: raw },
      });
      const createdPath = res.data.path;
      const topFolder = createdPath.split('/')[0];
      setState((prev) => ({
        ...prev,
        memoryTab: 'tree',
        expandedFolders: {
          ...prev.expandedFolders,
          'obsidian-vault': true,
          [topFolder]: true,
        },
      }));
      await refreshMemory();
      setNewFolderName('');
      setShowFolderInput(false);
      addActivityLog(`[Memory] Created folder ${createdPath}`);
      showToast(`Folder dibuat: ${createdPath}`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Gagal membuat folder');
    }
  };

  const handleCreateNewNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (vaultReadOnly) return;
    let raw = newNotePath.trim().replace(/^\/+/, '');
    if (!raw) return;
    if (!raw.endsWith('.md')) raw += '.md';
    if (!raw.includes('/')) raw = `00-Inbox/${raw}`;
    const parts = raw.split('/');
    const folder = parts[0];
    const name = parts[parts.length - 1];
    const initialContent = `# ${name.replace(/\.md$/, '')}\n\n- `;

    setState((prev) => ({
      ...prev,
      activeNotePath: raw,
      memoryViewMode: 'edit',
      expandedFolders: { ...prev.expandedFolders, 'obsidian-vault': true, [folder]: true },
      vaultNotes: prev.vaultNotes[raw]
        ? prev.vaultNotes
        : {
            ...prev.vaultNotes,
            [raw]: {
              folder,
              name,
              lastSynced: 'belum disimpan',
              content: initialContent,
              loaded: true,
              etag: null,
              isSyncConflict: name.includes('.sync-conflict-'),
            },
          },
    }));
    setNewNotePath('');
    setShowNewInput(false);
    showToast(`Draft dibuat: ${raw} (klik Save & Sync untuk simpan ke vault)`);
  };

  const handleOpenCalendarDay = async (day: number) => {
    const mm = String(calMonth + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    const path = `01-Daily/${calYear}-${mm}-${dd}.md`;
    const exists = Boolean(state.vaultNotes[path]);

    if (exists) {
      await selectNote(path);
      return;
    }

    if (vaultReadOnly) {
      showToast('Vault dalam mode read-only.');
      return;
    }

    setState((prev) => ({
      ...prev,
      activeNotePath: path,
      memoryViewMode: 'edit',
      expandedFolders: { ...prev.expandedFolders, 'obsidian-vault': true, '01-Daily': true },
      vaultNotes: {
        ...prev.vaultNotes,
        [path]: {
          folder: '01-Daily',
          name: `${calYear}-${mm}-${dd}.md`,
          date: `${calYear}-${mm}-${dd}`,
          lastSynced: 'belum disimpan',
          content: `# Daily Distillation - ${MONTH_NAMES[calMonth]} ${day}, ${calYear}\nSynced via Syncthing to vm-hermes\n\n## Notes\n- `,
          loaded: true,
          etag: null,
          isSyncConflict: false,
        },
      },
    }));
    showToast(`Draft daily note dibuat: ${path}`);
  };

  // Calendar math
  const firstDayOfMonth = new Date(calYear, calMonth, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();

  const shiftMonth = (delta: number) => {
    const next = new Date(calYear, calMonth + delta, 1);
    setCalYear(next.getFullYear());
    setCalMonth(next.getMonth());
  };

  // Client-side graph layout from real state.vaultGraph (fallback to vaultNotes)
  const graphData = useMemo(() => {
    const rawNodes =
      state.vaultGraph.nodes.length > 0
        ? state.vaultGraph.nodes
        : Object.entries(state.vaultNotes).map(([id, n]) => ({
            id,
            title: n.name.replace(/\.md$/, ''),
            tags: [],
          }));
    const limited = rawNodes.slice(0, 24);
    const count = limited.length;
    const cx = 140;
    const cy = 110;
    const posMap = new Map<string, { x: number; y: number }>();

    limited.forEach((node, i) => {
      if (count === 1) {
        posMap.set(node.id, { x: cx, y: cy });
      } else if (i === 0 && count > 4) {
        posMap.set(node.id, { x: cx, y: cy });
      } else {
        const ringIdx = count > 4 ? i - 1 : i;
        const ringTotal = count > 4 ? count - 1 : count;
        const angle = (ringIdx / Math.max(1, ringTotal)) * Math.PI * 2 - Math.PI / 2;
        const rx = count > 10 ? 102 : 84;
        const ry = count > 10 ? 78 : 68;
        posMap.set(node.id, {
          x: cx + Math.cos(angle) * rx,
          y: cy + Math.sin(angle) * ry,
        });
      }
    });

    const edges = state.vaultGraph.links.filter(
      (l) => posMap.has(l.source) && posMap.has(l.target)
    );
    return { nodes: limited, posMap, edges };
  }, [state.vaultGraph, state.vaultNotes]);

  return (
    <div className="grid-2col grid-2col--memory">
      {/* Left Column: Explorer + Calendar */}
      <section className="fluid-sheet">
        <div className="sheet-head">
          <h2 className="sheet-title">Memory Explorer</h2>
          <div className="flex-row" style={{ gap: 6 }}>
            <button
              type="button"
              className="soft-btn soft-btn--sm"
              onClick={() => refreshMemory()}
              title="Refresh vault"
            >
              <RefreshCw size={12} strokeWidth={2} />
            </button>
            <button
              type="button"
              className="soft-btn soft-btn--sm soft-btn--coral"
              disabled={vaultReadOnly}
              onClick={() => setShowNewInput((v) => !v)}
              title="Buat catatan baru"
            >
              <Plus size={13} strokeWidth={2.2} />
              <span>Baru</span>
            </button>
            <button
              type="button"
              className="soft-btn soft-btn--sm"
              disabled={vaultReadOnly}
              onClick={() => {
                setShowFolderInput((v) => !v);
                setShowNewInput(false);
              }}
              title="Buat folder baru di bawah obsidian-vault"
            >
              <FolderPlus size={13} strokeWidth={2} />
              <span>Folder</span>
            </button>
            <input
              ref={uploadInputRef}
              type="file"
              multiple
              hidden
              accept="image/*,.pdf,.txt,.md,.csv,.json,.yaml,.yml,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
              disabled={vaultReadOnly || uploadingVault}
              onChange={(e) => {
                if (e.target.files) handleUploadVaultFile(e.target.files);
              }}
            />
            <button
              type="button"
              className="soft-btn soft-btn--sm soft-btn--ink"
              disabled={vaultReadOnly || uploadingVault}
              onClick={() => uploadInputRef.current?.click()}
              title="Upload dokumen atau gambar ke 00-Inbox"
            >
              <Upload size={13} strokeWidth={2} />
              <span>{uploadingVault ? 'Uploading...' : 'Upload'}</span>
            </button>
            <span className="tag tag--mint">Obsidian</span>
          </div>
        </div>

        <div className="sheet-body" style={{ flex: 1 }}>
          {showFolderInput && (
            <form onSubmit={handleCreateFolder} className="flex-row" style={{ gap: 6 }}>
              <input
                type="text"
                className="input mono"
                placeholder="Nama folder (mis. 04-Archive)"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                disabled={vaultReadOnly}
              />
              <button
                type="submit"
                className="soft-btn soft-btn--ink soft-btn--sm"
                disabled={vaultReadOnly || !newFolderName.trim()}
              >
                Buat Folder
              </button>
            </form>
          )}
          {showNewInput && (
            <form onSubmit={handleCreateNewNote} className="flex-row" style={{ gap: 6 }}>
              <input
                type="text"
                className="input mono"
                placeholder="00-Inbox/catatan.md"
                value={newNotePath}
                onChange={(e) => setNewNotePath(e.target.value)}
                disabled={vaultReadOnly}
              />
              <button
                type="submit"
                className="soft-btn soft-btn--ink soft-btn--sm"
                disabled={vaultReadOnly || !newNotePath.trim()}
              >
                Buat
              </button>
            </form>
          )}

          <div className="segmented segmented--full" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={state.memoryTab === 'calendar'}
              className={`segmented-item ${state.memoryTab === 'calendar' ? 'is-active' : ''}`}
              onClick={() => setState((prev) => ({ ...prev, memoryTab: 'calendar' }))}
            >
              <Calendar size={14} strokeWidth={1.9} />
              <span>Calendar</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={state.memoryTab === 'tree'}
              className={`segmented-item ${state.memoryTab === 'tree' ? 'is-active' : ''}`}
              onClick={() => setState((prev) => ({ ...prev, memoryTab: 'tree' }))}
            >
              <FolderTree size={14} strokeWidth={1.9} />
              <span>Tree</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={state.memoryTab === 'graph'}
              className={`segmented-item ${state.memoryTab === 'graph' ? 'is-active' : ''}`}
              onClick={() => setState((prev) => ({ ...prev, memoryTab: 'graph' }))}
            >
              <Network size={14} strokeWidth={1.9} />
              <span>Graph</span>
            </button>
          </div>

          <div className="input-with-icon">
            <Search size={15} strokeWidth={1.9} />
            <input
              type="search"
              className="input"
              placeholder="Search memory..."
              value={state.memorySearch}
              onChange={(e) => setState((prev) => ({ ...prev, memorySearch: e.target.value }))}
            />
          </div>

          <div style={{ flex: 1 }}>
            {state.memoryTab === 'tree' && (
              <div className="tree-container">
                <button
                  type="button"
                  className="tree-folder-btn"
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      expandedFolders: {
                        ...prev.expandedFolders,
                        'obsidian-vault': !prev.expandedFolders['obsidian-vault'],
                      },
                    }))
                  }
                >
                  <span className="flex-row">
                    {state.expandedFolders['obsidian-vault'] ? (
                      <ChevronDown size={14} strokeWidth={2} />
                    ) : (
                      <ChevronRight size={14} strokeWidth={2} />
                    )}
                    <Folder size={15} strokeWidth={1.9} color="var(--sky)" />
                    <strong style={{ color: 'var(--ink)' }}>obsidian-vault</strong>
                  </span>
                  <span className="text-xs text-muted tabular">
                    {Object.keys(state.vaultNotes).length}
                  </span>
                </button>

                {state.expandedFolders['obsidian-vault'] && (
                  <div className="tree-children">
                    {allFolders.map((folder) => {
                      const notes = Object.entries(state.vaultNotes).filter(([path, note]) => {
                        if (note.folder !== folder.key) return false;
                        if (!query) return true;
                        return (
                          path.toLowerCase().includes(query) ||
                          (note.content || '').toLowerCase().includes(query)
                        );
                      });
                      const isOpen = query
                        ? notes.length > 0
                        : Boolean(state.expandedFolders[folder.key]);

                      return (
                        <div key={folder.key}>
                          <button
                            type="button"
                            className="tree-folder-btn"
                            onClick={() =>
                              setState((prev) => ({
                                ...prev,
                                expandedFolders: {
                                  ...prev.expandedFolders,
                                  [folder.key]: !prev.expandedFolders[folder.key],
                                },
                              }))
                            }
                          >
                            <span className="flex-row">
                              {isOpen ? (
                                <ChevronDown size={13} strokeWidth={2} />
                              ) : (
                                <ChevronRight size={13} strokeWidth={2} />
                              )}
                              <Folder size={14} strokeWidth={1.8} />
                              <span>{folder.label}</span>
                            </span>
                            <span className="text-xs text-muted tabular">{notes.length}</span>
                          </button>

                          {isOpen && (
                            <div className="tree-children">
                              {notes.length === 0 ? (
                                <span
                                  className="text-xs text-muted"
                                  style={{ padding: '4px 8px' }}
                                >
                                  Kosong
                                </span>
                              ) : (
                                notes.map(([path, note]) => (
                                  <button
                                    key={path}
                                    type="button"
                                    className={`tree-file-btn ${path === activePath ? 'is-active' : ''}`}
                                    onClick={() => selectNote(path)}
                                  >
                                    <span className="flex-row" style={{ minWidth: 0 }}>
                                      <FileText size={13} strokeWidth={1.8} />
                                      <span
                                        style={{
                                          overflow: 'hidden',
                                          textOverflow: 'ellipsis',
                                          whiteSpace: 'nowrap',
                                        }}
                                      >
                                        {note.name}
                                      </span>
                                    </span>
                                    <span className="flex-row" style={{ gap: 4 }}>
                                      {note.isSyncConflict && (
                                        <span
                                          className="tag tag--coral"
                                          style={{ fontSize: '0.62rem', padding: '1px 5px' }}
                                        >
                                          CONFLICT
                                        </span>
                                      )}
                                      {path === activePath && <span className="dot dot--coral" />}
                                    </span>
                                  </button>
                                ))
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {state.memoryTab === 'graph' && (
              graphData.nodes.length === 0 ? (
                <p className="text-xs text-muted">Belum ada catatan di vault untuk graph.</p>
              ) : (
                <svg
                  className="graph-svg"
                  viewBox="0 0 280 220"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-label="Note Relationship Graph"
                >
                  {graphData.edges.map((edge, idx) => {
                    const pA = graphData.posMap.get(edge.source);
                    const pB = graphData.posMap.get(edge.target);
                    if (!pA || !pB) return null;
                    return (
                      <line
                        key={idx}
                        x1={pA.x}
                        y1={pA.y}
                        x2={pB.x}
                        y2={pB.y}
                        stroke="rgba(24, 26, 31, 0.16)"
                        strokeWidth="1.5"
                        strokeDasharray="4 3"
                      />
                    );
                  })}
                  {graphData.nodes.map((node, i) => {
                    const p = graphData.posMap.get(node.id);
                    if (!p) return null;
                    const active = node.id === activePath;
                    const label = (node.title || node.id.split('/').pop() || node.id)
                      .replace(/\.md$/, '')
                      .slice(0, 14);
                    const fill = GRAPH_NODE_COLORS[i % GRAPH_NODE_COLORS.length];
                    return (
                      <g
                        key={node.id}
                        style={{ cursor: 'pointer' }}
                        onClick={() => selectNote(node.id)}
                      >
                        <circle
                          cx={p.x}
                          cy={p.y}
                          r={active ? 10 : 7}
                          fill={fill}
                          stroke={active ? '#181a1f' : '#ffffff'}
                          strokeWidth={active ? 2.5 : 2}
                        />
                        <text
                          x={p.x}
                          y={p.y + 19}
                          textAnchor="middle"
                          fontSize="8.5"
                          fontWeight={active ? 700 : 600}
                          fill="#4b5262"
                        >
                          {label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              )
            )}

            {state.memoryTab === 'calendar' && (
              <p className="text-xs text-muted">
                Klik tanggal pada kalender di bawah untuk membuka atau membuat Daily Note baru.
              </p>
            )}
          </div>
        </div>

        {/* Calendar Section */}
        <div className="sheet-section">
          <div className="flex-between">
            <div className="flex-row" style={{ gap: 6 }}>
              <button
                type="button"
                className="soft-btn soft-btn--sm"
                style={{ padding: '2px 6px' }}
                onClick={() => shiftMonth(-1)}
                aria-label="Bulan sebelumnya"
              >
                <ChevronLeft size={13} />
              </button>
              <strong className="text-sm" style={{ fontFamily: 'var(--font-head)' }}>
                {MONTH_NAMES[calMonth]} {calYear}
              </strong>
              <button
                type="button"
                className="soft-btn soft-btn--sm"
                style={{ padding: '2px 6px' }}
                onClick={() => shiftMonth(1)}
                aria-label="Bulan berikutnya"
              >
                <ChevronRight size={13} />
              </button>
            </div>
            <span className="text-xs text-muted">Pilih tanggal</span>
          </div>
          <div className="calendar-grid">
            {Array.from({ length: firstDayOfMonth }, (_, i) => (
              <span key={`empty-${i}`} className="calendar-day calendar-day--empty" />
            ))}
            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
              const mm = String(calMonth + 1).padStart(2, '0');
              const dd = String(day).padStart(2, '0');
              const notePath = `01-Daily/${calYear}-${mm}-${dd}.md`;
              const hasNote = Boolean(state.vaultNotes[notePath]);
              const isActive = activePath === notePath;
              return (
                <button
                  key={day}
                  type="button"
                  className={`calendar-day ${hasNote ? 'has-note' : ''} ${isActive ? 'is-active' : ''}`}
                  onClick={() => handleOpenCalendarDay(day)}
                  title={hasNote ? `Open ${notePath}` : `Create ${notePath}`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Right Column: Markdown Viewer & Editor */}
      <section className="fluid-sheet">
        <div className="sheet-head">
          <div className="flex-row" style={{ minWidth: 0 }}>
            <FileText size={16} strokeWidth={1.9} color="var(--coral)" />
            <span
              className="mono text-sm"
              style={{
                fontWeight: 700,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {activePath || 'Belum ada catatan dipilih'}
            </span>
            {activeNote?.isSyncConflict && (
              <span className="tag tag--coral">SYNC CONFLICT</span>
            )}
          </div>

          <div className="flex-row">
            <div className="segmented" role="group" aria-label="Editor View">
              <button
                type="button"
                className={`segmented-item ${state.memoryViewMode === 'edit' ? 'is-active' : ''}`}
                disabled={!activeNote || vaultReadOnly}
                onClick={() => setState((prev) => ({ ...prev, memoryViewMode: 'edit' }))}
              >
                <Pencil size={13} strokeWidth={1.9} />
                <span>Edit</span>
              </button>
              <button
                type="button"
                className={`segmented-item ${state.memoryViewMode === 'preview' ? 'is-active' : ''}`}
                disabled={!activeNote}
                onClick={() => setState((prev) => ({ ...prev, memoryViewMode: 'preview' }))}
              >
                <Eye size={13} strokeWidth={1.9} />
                <span>Preview</span>
              </button>
            </div>

            {activeNote && (
              <button
                type="button"
                className="soft-btn soft-btn--danger soft-btn--sm"
                disabled={vaultReadOnly || saving}
                onClick={handleDeleteNote}
                title="Hapus catatan (tanpa konfirmasi per D-04)"
              >
                <Trash2 size={13} strokeWidth={1.9} />
              </button>
            )}

            <button
              type="button"
              className="soft-btn soft-btn--ink soft-btn--sm"
              disabled={!activeNote || vaultReadOnly || saving}
              onClick={() => handleSaveNote()}
            >
              <Save size={13} strokeWidth={2} />
              <span>{saving ? 'Saving...' : 'Save & Sync'}</span>
            </button>
          </div>
        </div>

        {!activeNote ? (
          <div className="sheet-body" style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <p className="text-sm text-muted">
              Pilih catatan dari explorer/kalender, atau klik <strong>+ Baru</strong> untuk membuat catatan.
            </p>
          </div>
        ) : loadingNote ? (
          <div className="sheet-body" style={{ flex: 1 }}>
            <p className="text-sm text-muted">Memuat isi catatan dari vault...</p>
          </div>
        ) : activeNote.isImage || /\.(png|jpe?g|webp|gif)$/i.test(activePath) ? (
          <div className="sheet-body" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
            <img
              src={`/api/memory/raw?path=${encodeURIComponent(activePath)}`}
              alt={activeNote.name}
              style={{ maxWidth: '100%', maxHeight: 440, borderRadius: 12, objectFit: 'contain', boxShadow: 'var(--shadow-sheet)' }}
            />
            <a
              href={`/api/memory/raw?path=${encodeURIComponent(activePath)}`}
              download={activeNote.name}
              className="soft-btn soft-btn--sm soft-btn--ink"
              style={{ textDecoration: 'none' }}
            >
              <Download size={13} />
              <span>Download {activeNote.name}</span>
            </a>
          </div>
        ) : activeNote.isBinary || /\.(pdf|docx?|xlsx?|pptx?|csv)$/i.test(activePath) ? (
          <div className="sheet-body" style={{ flex: 1, gap: 12, minHeight: 0, overflow: 'auto' }}>
            {activePath.toLowerCase().endsWith('.pdf') ? (
              <iframe
                src={`/api/memory/raw?path=${encodeURIComponent(activePath)}&inline=1`}
                title={activeNote.name}
                style={{ width: '100%', height: 480, border: '1px solid var(--hairline)', borderRadius: 10, background: '#fff' }}
              />
            ) : /\.(csv|docx|xlsx|pptx)$/i.test(activePath) ? (
              docPreview?.loading ? (
                <p className="text-sm text-muted">Memuat preview dokumen...</p>
              ) : docPreview?.type === 'table' && docPreview.sheets && docPreview.sheets.length > 0 ? (
                <div className="col-stack" style={{ gap: 8, minHeight: 0 }}>
                  {docPreview.sheets.length > 1 && (
                    <div className="flex-row" style={{ gap: 6, flexWrap: 'wrap' }}>
                      {docPreview.sheets.map((sh, idx) => (
                        <button
                          key={sh.name}
                          type="button"
                          className={`soft-btn soft-btn--sm ${activeSheetIdx === idx ? 'soft-btn--ink' : ''}`}
                          onClick={() => setActiveSheetIdx(idx)}
                        >
                          {sh.name}
                        </button>
                      ))}
                    </div>
                  )}
                  <div style={{ overflow: 'auto', maxHeight: 430, border: '1px solid var(--hairline)', borderRadius: 10, background: '#fff' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                      <tbody>
                        {(docPreview.sheets[activeSheetIdx]?.rows || []).map((row, rIdx) => (
                          <tr key={rIdx} style={{ borderBottom: '1px solid var(--hairline)', background: rIdx === 0 ? 'var(--canvas)' : undefined }}>
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                style={{
                                  padding: '6px 10px',
                                  fontWeight: rIdx === 0 ? 700 : 400,
                                  whiteSpace: 'nowrap',
                                  borderRight: '1px solid var(--hairline)',
                                }}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : docPreview?.type === 'document' && docPreview.paragraphs ? (
                <div
                  style={{
                    maxHeight: 440,
                    overflow: 'auto',
                    padding: 14,
                    border: '1px solid var(--hairline)',
                    borderRadius: 10,
                    background: '#fff',
                    lineHeight: 1.6,
                    fontSize: '0.86rem',
                  }}
                >
                  {docPreview.paragraphs.length === 0 ? (
                    <p className="text-sm text-muted">Dokumen kosong.</p>
                  ) : (
                    docPreview.paragraphs.map((para, idx) => (
                      <p key={idx} style={{ margin: '0 0 8px' }}>{para}</p>
                    ))
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted">
                  {docPreview?.error || `Preview tidak tersedia untuk ${activeNote.name}. Gunakan tombol Download di bawah.`}
                </p>
              )
            ) : (
              <p className="text-sm text-muted">
                File dokumen biner (<span className="mono">{activeNote.name}</span>). Klik tombol di bawah untuk mengunduh.
              </p>
            )}
            <div>
              <a
                href={`/api/memory/raw?path=${encodeURIComponent(activePath)}`}
                download={activeNote.name}
                className="soft-btn soft-btn--sm soft-btn--ink"
                style={{ textDecoration: 'none' }}
              >
                <Download size={13} />
                <span>Download {activeNote.name}</span>
              </a>
            </div>
          </div>
        ) : state.memoryViewMode === 'edit' && !vaultReadOnly ? (
          <textarea
            className="md-editor-textarea"
            value={draftContent}
            onChange={(e) => setDraftContent(e.target.value)}
            disabled={vaultReadOnly}
          />
        ) : (
          <MarkdownPreview content={draftContent} />
        )}

        <div
          className="flex-between text-xs text-muted"
          style={{
            padding: '12px 20px',
            borderTop: '1px solid var(--hairline)',
          }}
        >
          <span className="tabular">
            {activeNote
              ? `${charLabel}, synced ${activeNote.lastSynced}${vaultReadOnly ? ' (read-only)' : ''}`
              : 'Tidak ada catatan aktif'}
          </span>
          <span className="mono">~/obsidian-vault/</span>
        </div>
      </section>

      <ConflictDialog
        open={Boolean(conflict)}
        fileName={conflict?.path || ''}
        localContent={conflict?.localContent || ''}
        latestContent={conflict?.latestContent || ''}
        onClose={() => setConflict(null)}
        onReloadLatest={async () => {
          if (conflict) {
            await openVaultFile(conflict.path);
          }
          setConflict(null);
          showToast('Versi terbaru dari server dimuat ulang.');
        }}
        onForceOverwrite={async () => {
          if (conflict) {
            await handleSaveNote(conflict.latestEtag);
          }
        }}
      />
    </div>
  );
}
