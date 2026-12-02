'use client';

import React, { useState, useEffect } from 'react';
import {
  Calendar,
  FolderTree,
  Network,
  Search,
  ChevronDown,
  ChevronRight,
  Folder,
  FileText,
  Pencil,
  Eye,
  Save,
} from 'lucide-react';
import { useWorkspace } from '@/context/WorkspaceContext';

const FOLDERS = [
  { key: '00-Inbox', label: '00-Inbox' },
  { key: '01-Daily', label: '01-Daily (Notes)' },
  { key: '02-Projects', label: '02-Projects' },
  { key: '03-Knowledge', label: '03-Knowledge' },
];

const GRAPH_NODE_COLORS = ['#e8bd72', '#c85332', '#34d399', '#818cf8', '#38bdf8', '#f59e0b'];

function renderInlineFormatted(text: string): React.ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="mono"
          style={{
            background: 'var(--amber-tint)',
            color: 'var(--amber-ink)',
            padding: '1px 6px',
            borderRadius: 3,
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
  const { state, setState, showToast, addActivityLog } = useWorkspace();
  const activeNote =
    state.vaultNotes[state.activeNotePath] || Object.values(state.vaultNotes)[0];

  const [draftContent, setDraftContent] = useState(activeNote.content);

  useEffect(() => {
    setDraftContent(activeNote.content);
  }, [state.activeNotePath, activeNote.content]);

  const charCount = draftContent.length;
  const charLabel =
    charCount >= 1000 ? `${(charCount / 1000).toFixed(1)}k characters` : `${charCount} characters`;

  const query = state.memorySearch.trim().toLowerCase();
  const noteEntries = Object.keys(state.vaultNotes);

  const handleSaveNote = () => {
    setState((prev) => ({
      ...prev,
      vaultNotes: {
        ...prev.vaultNotes,
        [prev.activeNotePath]: {
          ...prev.vaultNotes[prev.activeNotePath],
          content: draftContent,
          lastSynced: 'just now',
        },
      },
    }));
    addActivityLog(`[Memory] Saved & synced ${state.activeNotePath}`);
    showToast(`Tersimpan: ${state.activeNotePath}`);
  };

  const handleOpenCalendarDay = (day: number) => {
    const padded = String(day).padStart(2, '0');
    const path = `01-Daily/2026-12-${padded}.md`;
    const exists = Boolean(state.vaultNotes[path]);

    setState((prev) => ({
      ...prev,
      activeNotePath: path,
      expandedFolders: { ...prev.expandedFolders, '01-Daily': true },
      vaultNotes: exists
        ? prev.vaultNotes
        : {
            ...prev.vaultNotes,
            [path]: {
              folder: '01-Daily',
              name: `2026-12-${padded}.md`,
              date: `2026-12-${padded}`,
              lastSynced: 'just now',
              content: `# Daily Distillation - Dec ${day}, 2026\nSynced via Syncthing to vm-hermes\n\n## Notes\n- `,
            },
          },
    }));
    if (!exists) showToast(`Daily note dibuat: ${path}`);
  };

  const graphPositions = [
    { x: 140, y: 42 },
    { x: 140, y: 112 },
    { x: 58, y: 176 },
    { x: 222, y: 176 },
    { x: 55, y: 76 },
    { x: 225, y: 76 },
  ];
  const graphEdges = [
    [0, 1],
    [1, 2],
    [1, 3],
    [1, 4],
    [1, 5],
  ];

  return (
    <div className="grid-2col grid-2col--memory">
      {/* Left Column: Dark Sanctum Astrolabe Explorer & Constellation Graph */}
      <section className="astrolabe-plate">
        <div className="astrolabe-head">
          <h2 className="astrolabe-title">Memory Explorer</h2>
          <span className="seal-tag seal-tag--sanctum">Obsidian</span>
        </div>

        <div className="vellum-body" style={{ flex: 1 }}>
          <div className="segmented segmented--sanctum segmented--full" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={state.memoryTab === 'calendar'}
              className={`segmented-item ${state.memoryTab === 'calendar' ? 'is-active' : ''}`}
              onClick={() => setState((prev) => ({ ...prev, memoryTab: 'calendar' }))}
            >
              <Calendar size={14} strokeWidth={1.8} />
              <span>Calendar</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={state.memoryTab === 'tree'}
              className={`segmented-item ${state.memoryTab === 'tree' ? 'is-active' : ''}`}
              onClick={() => setState((prev) => ({ ...prev, memoryTab: 'tree' }))}
            >
              <FolderTree size={14} strokeWidth={1.8} />
              <span>Tree</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={state.memoryTab === 'graph'}
              className={`segmented-item ${state.memoryTab === 'graph' ? 'is-active' : ''}`}
              onClick={() => setState((prev) => ({ ...prev, memoryTab: 'graph' }))}
            >
              <Network size={14} strokeWidth={1.8} />
              <span>Graph</span>
            </button>
          </div>

          <div className="input-with-icon">
            <Search size={15} strokeWidth={1.8} />
            <input
              type="search"
              className="input input--sanctum"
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
                    <Folder size={15} strokeWidth={1.8} color="var(--brass-bright)" />
                    <strong style={{ color: 'var(--sanctum-ink)' }}>obsidian-vault</strong>
                  </span>
                </button>

                {state.expandedFolders['obsidian-vault'] && (
                  <div className="tree-children">
                    {FOLDERS.map((folder) => {
                      const notes = Object.entries(state.vaultNotes).filter(([path, note]) => {
                        if (note.folder !== folder.key) return false;
                        if (!query) return true;
                        return (
                          path.toLowerCase().includes(query) ||
                          note.content.toLowerCase().includes(query)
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
                            <span className="text-xs text-sanctum-muted tabular">{notes.length}</span>
                          </button>

                          {isOpen && (
                            <div className="tree-children">
                              {notes.length === 0 ? (
                                <span
                                  className="text-xs text-sanctum-muted"
                                  style={{ padding: '4px 8px' }}
                                >
                                  Kosong
                                </span>
                              ) : (
                                notes.map(([path, note]) => (
                                  <button
                                    key={path}
                                    type="button"
                                    className={`tree-file-btn ${path === state.activeNotePath ? 'is-active' : ''}`}
                                    onClick={() =>
                                      setState((prev) => ({ ...prev, activeNotePath: path }))
                                    }
                                  >
                                    <span className="flex-row">
                                      <FileText size={13} strokeWidth={1.8} />
                                      <span>{note.name}</span>
                                    </span>
                                    {path === state.activeNotePath && (
                                      <span className="jewel jewel--brass" />
                                    )}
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
              <svg
                className="graph-svg"
                viewBox="0 0 280 220"
                xmlns="http://www.w3.org/2000/svg"
                aria-label="Constellation Note Graph"
              >
                {graphEdges
                  .filter(([a, b]) => noteEntries[a] && noteEntries[b])
                  .map(([a, b], idx) => (
                    <line
                      key={idx}
                      x1={graphPositions[a].x}
                      y1={graphPositions[a].y}
                      x2={graphPositions[b].x}
                      y2={graphPositions[b].y}
                      stroke="rgba(212, 162, 83, 0.45)"
                      strokeWidth="1.2"
                      strokeDasharray="3 3"
                    />
                  ))}
                {noteEntries.slice(0, graphPositions.length).map((path, i) => {
                  const p = graphPositions[i];
                  const active = path === state.activeNotePath;
                  const label = state.vaultNotes[path].name.replace('.md', '');
                  const fill = GRAPH_NODE_COLORS[i % GRAPH_NODE_COLORS.length];
                  return (
                    <g
                      key={path}
                      style={{ cursor: 'pointer' }}
                      onClick={() => setState((prev) => ({ ...prev, activeNotePath: path }))}
                    >
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={active ? 11 : 7.5}
                        fill={fill}
                        stroke={active ? '#ffffff' : '#091318'}
                        strokeWidth={active ? 2.2 : 1.5}
                      />
                      <text
                        x={p.x}
                        y={p.y + 22}
                        textAnchor="middle"
                        fontSize="9"
                        fontWeight={active ? 700 : 500}
                        fill="#f3ede0"
                      >
                        {label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}

            {state.memoryTab === 'calendar' && (
              <p className="text-xs text-sanctum-muted">
                Klik tanggal pada kalender di bawah untuk membuka atau membuat Daily Note baru.
              </p>
            )}
          </div>
        </div>

        {/* Calendar Section */}
        <div
          style={{
            padding: '14px 18px',
            borderTop: '1px solid var(--brass-line)',
          }}
        >
          <div className="flex-between">
            <strong className="text-sm" style={{ fontFamily: 'var(--font-crest)', color: 'var(--brass-bright)' }}>
              December 2026
            </strong>
            <span className="text-xs text-sanctum-muted">Pilih tanggal</span>
          </div>
          <div className="calendar-grid">
            <span className="calendar-day calendar-day--empty" />
            <span className="calendar-day calendar-day--empty" />
            {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => {
              const padded = String(day).padStart(2, '0');
              const notePath = `01-Daily/2026-12-${padded}.md`;
              const hasNote = Boolean(state.vaultNotes[notePath]);
              const isActive = state.activeNotePath === notePath;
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

      {/* Right Column: Warm Vellum Manuscript Folio */}
      <section className="vellum-folio">
        <div className="vellum-head">
          <div className="flex-row">
            <FileText size={16} strokeWidth={1.8} color="var(--copper)" />
            <span className="mono text-sm" style={{ fontWeight: 700 }}>
              {state.activeNotePath}
            </span>
          </div>

          <div className="flex-row">
            <div className="segmented" role="group" aria-label="Editor View">
              <button
                type="button"
                className={`segmented-item ${state.memoryViewMode === 'edit' ? 'is-active' : ''}`}
                onClick={() => setState((prev) => ({ ...prev, memoryViewMode: 'edit' }))}
              >
                <Pencil size={13} strokeWidth={1.8} />
                <span>Edit</span>
              </button>
              <button
                type="button"
                className={`segmented-item ${state.memoryViewMode === 'preview' ? 'is-active' : ''}`}
                onClick={() => {
                  setState((prev) => ({
                    ...prev,
                    memoryViewMode: 'preview',
                    vaultNotes: {
                      ...prev.vaultNotes,
                      [prev.activeNotePath]: {
                        ...prev.vaultNotes[prev.activeNotePath],
                        content: draftContent,
                      },
                    },
                  }));
                }}
              >
                <Eye size={13} strokeWidth={1.8} />
                <span>Preview</span>
              </button>
            </div>

            <button
              type="button"
              className="guild-btn guild-btn--copper guild-btn--sm"
              onClick={handleSaveNote}
            >
              <Save size={13} strokeWidth={1.9} />
              <span>Save &amp; Sync</span>
            </button>
          </div>
        </div>

        {state.memoryViewMode === 'edit' ? (
          <textarea
            className="md-editor-textarea"
            value={draftContent}
            onChange={(e) => setDraftContent(e.target.value)}
          />
        ) : (
          <MarkdownPreview content={draftContent} />
        )}

        <div
          className="flex-between text-xs text-muted"
          style={{
            padding: '10px 18px',
            borderTop: '1px solid var(--vellum-line)',
            background: 'var(--vellum-well)',
          }}
        >
          <span className="tabular">
            {charLabel}, synced {activeNote.lastSynced}
          </span>
          <span className="mono">~/obsidian-vault/</span>
        </div>
      </section>
    </div>
  );
}
