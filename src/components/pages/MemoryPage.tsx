'use client';

import React, { useState, useEffect } from 'react';
import { useWorkspace } from '@/context/WorkspaceContext';
import { SplitCtaButton } from '@/components/ui/Primitives';

const FOLDERS = [
  { key: '00-Inbox', label: '00-Inbox' },
  { key: '01-Daily', label: '01-Daily (Notes)' },
  { key: '02-Projects', label: '02-Projects' },
  { key: '03-Knowledge', label: '03-Knowledge' },
];

const GRAPH_NODE_COLORS = ['#0038ff', '#ff5f04', '#ff77cd', '#fee897', '#c0deee', '#16a34a'];

function renderInlineFormatted(text: string): React.ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="mono"
          style={{
            background: '#fee897',
            padding: '1px 5px',
            fontSize: '0.82em',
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
    showToast(`Saved & synced ${state.activeNotePath}`);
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
    if (!exists) showToast(`Created daily note ${path}`);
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
      {/* Left Column: Memory Explorer */}
      <div className="col-stack">
        <section className="panel" style={{ flex: 1 }}>
          <div className="panel-header">
            <h2 className="panel-title">Memory Explorer</h2>
          </div>

          <div className="segmented-tabs" role="tablist">
            {(['calendar', 'tree', 'graph'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                className={`segmented-tab ${state.memoryTab === tab ? 'is-active' : ''}`}
                onClick={() => setState((prev) => ({ ...prev, memoryTab: tab }))}
              >
                {tab === 'calendar'
                  ? '[ Calendar ]'
                  : tab === 'tree'
                    ? '[ Folder Tree ]'
                    : '[ Visual Graph ]'}
              </button>
            ))}
          </div>

          <input
            type="search"
            className="input"
            placeholder="Search memory..."
            value={state.memorySearch}
            onChange={(e) => setState((prev) => ({ ...prev, memorySearch: e.target.value }))}
          />

          {/* Explorer Tab Content */}
          <div>
            {state.memoryTab === 'tree' && (
              <div className="tree-container">
                <div className="text-xs text-muted" style={{ padding: '2px 6px' }}>
                  Directory
                </div>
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
                  <span>
                    {state.expandedFolders['obsidian-vault'] ? '▾' : '▸'}{' '}
                    <strong>obsidian-vault</strong>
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
                            <span>
                              {isOpen ? '▾' : '▸'} {folder.label}
                            </span>
                            <span className="text-xs text-muted">{notes.length}</span>
                          </button>

                          {isOpen && (
                            <div className="tree-children">
                              {notes.length === 0 ? (
                                <span
                                  className="text-xs text-muted"
                                  style={{ padding: '4px 8px' }}
                                >
                                  (empty)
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
                                    <span>{note.name}</span>
                                    {path === state.activeNotePath && <span>●</span>}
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
                aria-label="Visual Note Graph"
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
                      stroke="#101010"
                      strokeWidth="1.4"
                      strokeDasharray="3 2"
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
                        r={active ? 11 : 8}
                        fill={fill}
                        stroke="#101010"
                        strokeWidth={active ? 2.4 : 1.5}
                      />
                      <text
                        x={p.x}
                        y={p.y + 22}
                        textAnchor="middle"
                        fontSize="9"
                        fontWeight={active ? 800 : 600}
                        fill="#101010"
                      >
                        {label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}

            {state.memoryTab === 'calendar' && (
              <p className="text-xs text-muted">
                Pilih tanggal pada kalender di bawah untuk membuka atau membuat Daily Note.
              </p>
            )}
          </div>

          {/* Calendar Widget (Dec 2026) */}
          <div className="subpanel">
            <div className="flex-between">
              <strong className="text-sm">Calendar (Dec 2026)</strong>
              <span className="text-xs text-muted">Click date</span>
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
      </div>

      {/* Right Column: Markdown Editor / Viewer */}
      <section className="panel" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="panel-header" style={{ padding: '14px 16px 0' }}>
          <h2 className="panel-title">Markdown Editor / Viewer</h2>
        </div>

        <div className="panel-header" style={{ padding: '8px 16px 12px' }}>
          <span className="mono text-sm">
            <strong>{state.activeNotePath}</strong>
          </span>
          <div className="flex-row">
            <button
              type="button"
              className={`btn btn--sm ${state.memoryViewMode === 'edit' ? 'btn--primary' : ''}`}
              onClick={() => setState((prev) => ({ ...prev, memoryViewMode: 'edit' }))}
            >
              Edit
            </button>
            <button
              type="button"
              className={`btn btn--sm ${state.memoryViewMode === 'preview' ? 'btn--primary' : ''}`}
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
              Preview
            </button>
            <SplitCtaButton icon="→" label="Save & Sync" onClick={handleSaveNote} />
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

        <div className="flex-between text-xs text-muted" style={{ padding: '10px 16px' }}>
          <span>
            {charLabel} | last synced {activeNote.lastSynced}
          </span>
          <span className="mono">~/obsidian-vault/</span>
        </div>
      </section>
    </div>
  );
}
