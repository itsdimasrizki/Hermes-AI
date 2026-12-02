/**
 * Page 3: Memory (Obsidian Explorer + Markdown Editor / Viewer)
 * Matches Wireframe #3.
 */

import { state, addActivityLog } from '../state.js';
import { escapeHtml, showToast } from '../ui.js';

const FOLDERS = [
  { key: '00-Inbox', label: '00-Inbox' },
  { key: '01-Daily', label: '01-Daily (Notes)' },
  { key: '02-Projects', label: '02-Projects' },
  { key: '03-Knowledge', label: '03-Knowledge' },
];

function renderSimpleMarkdown(md) {
  const lines = md.split('\n');
  let html = '';
  let inList = false;

  const closeList = () => {
    if (inList) {
      html += '</ul>';
      inList = false;
    }
  };

  const formatInline = (text) =>
    escapeHtml(text)
      .replace(/`([^`]+)`/g, '<code class="mono">$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeList();
      continue;
    }
    if (line.startsWith('# ')) {
      closeList();
      html += `<h1>${formatInline(line.slice(2))}</h1>`;
    } else if (line.startsWith('## ')) {
      closeList();
      html += `<h2>${formatInline(line.slice(3))}</h2>`;
    } else if (line.startsWith('- ')) {
      if (!inList) {
        html += '<ul>';
        inList = true;
      }
      html += `<li>${formatInline(line.slice(2))}</li>`;
    } else {
      closeList();
      html += `<p>${formatInline(line)}</p>`;
    }
  }
  closeList();
  return html;
}

function renderFolderTree() {
  const query = state.memorySearch.trim().toLowerCase();
  const vaultOpen = state.expandedFolders['obsidian-vault'];

  const folderItemsHtml = FOLDERS.map((folder) => {
    const notes = Object.entries(state.vaultNotes).filter(([path, note]) => {
      if (note.folder !== folder.key) return false;
      if (!query) return true;
      return (
        path.toLowerCase().includes(query) ||
        note.content.toLowerCase().includes(query)
      );
    });

    const isOpen = query ? notes.length > 0 : !!state.expandedFolders[folder.key];
    return `
      <div>
        <button type="button" class="tree-folder-btn" data-toggle-folder="${escapeHtml(folder.key)}">
          <span>${isOpen ? '▾' : '▸'} 📁 ${escapeHtml(folder.label)}</span>
          <span class="text-xs text-muted">${notes.length}</span>
        </button>
        ${
          isOpen
            ? `<div class="tree-children">
                ${
                  notes.length === 0
                    ? `<span class="text-xs text-muted" style="padding: 4px 8px;">(empty)</span>`
                    : notes
                        .map(
                          ([path, note]) => `
                        <button
                          type="button"
                          class="tree-file-btn ${path === state.activeNotePath ? 'is-active' : ''}"
                          data-open-note="${escapeHtml(path)}"
                        >
                          <span>📄 ${escapeHtml(note.name)}</span>
                          ${path === state.activeNotePath ? '<span>•</span>' : ''}
                        </button>
                      `
                        )
                        .join('')
                }
              </div>`
            : ''
        }
      </div>
    `;
  }).join('');

  return `
    <div class="tree-container">
      <div class="text-xs text-muted" style="padding: 2px 6px;">📁 Directory</div>
      <button type="button" class="tree-folder-btn" data-toggle-folder="obsidian-vault">
        <span>${vaultOpen ? '▾' : '▸'} <strong>📁 obsidian-vault</strong></span>
      </button>
      ${vaultOpen ? `<div class="tree-children">${folderItemsHtml}</div>` : ''}
    </div>
  `;
}

function renderVisualGraph() {
  const entries = Object.keys(state.vaultNotes);
  const positions = [
    { x: 140, y: 45 },
    { x: 140, y: 110 },
    { x: 60, y: 175 },
    { x: 220, y: 175 },
    { x: 55, y: 75 },
    { x: 225, y: 75 },
  ];

  const edges = [
    [0, 1],
    [1, 2],
    [1, 3],
    [1, 4],
    [1, 5],
  ];

  const linesHtml = edges
    .filter(([a, b]) => entries[a] && entries[b])
    .map(([a, b]) => {
      const p1 = positions[a];
      const p2 = positions[b];
      return `<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="#71717a" stroke-width="1.4" />`;
    })
    .join('');

  const nodesHtml = entries
    .slice(0, positions.length)
    .map((path, i) => {
      const p = positions[i];
      const active = path === state.activeNotePath;
      const label = state.vaultNotes[path].name.replace('.md', '');
      return `
        <g style="cursor: pointer;" data-open-note="${escapeHtml(path)}">
          <circle cx="${p.x}" cy="${p.y}" r="${active ? 10 : 7}" fill="${active ? '#18181b' : '#ffffff'}" stroke="#18181b" stroke-width="1.6" />
          <text x="${p.x}" y="${p.y + 21}" text-anchor="middle" font-size="9" fill="#18181b">${escapeHtml(label)}</text>
        </g>
      `;
    })
    .join('');

  return `
    <svg class="graph-svg" viewBox="0 0 280 220" xmlns="http://www.w3.org/2000/svg" aria-label="Visual Note Graph">
      ${linesHtml}
      ${nodesHtml}
    </svg>
  `;
}

function renderCalendarWidget() {
  // Dec 2026: Dec 1 is Tuesday -> 2 empty leading cells (Sun, Mon)
  const cells = [];
  for (let i = 0; i < 2; i++) {
    cells.push(`<span class="calendar-day calendar-day--empty"></span>`);
  }

  for (let day = 1; day <= 31; day++) {
    const padded = String(day).padStart(2, '0');
    const notePath = `01-Daily/2026-12-${padded}.md`;
    const hasNote = Boolean(state.vaultNotes[notePath]);
    const isActive = state.activeNotePath === notePath;

    cells.push(`
      <button
        type="button"
        class="calendar-day ${hasNote ? 'has-note' : ''} ${isActive ? 'is-active' : ''}"
        data-calendar-day="${padded}"
        title="${hasNote ? `Open ${notePath}` : `Create/View 2026-12-${padded}.md`}"
      >
        ${day}
      </button>
    `);
  }

  return `
    <div class="subpanel">
      <div class="flex-between">
        <strong class="text-sm">Calendar (Dec 2026)</strong>
        <span class="text-xs text-muted">Click date</span>
      </div>
      <div class="calendar-grid">${cells.join('')}</div>
    </div>
  `;
}

export function renderMemoryPage(container) {
  const activeNote =
    state.vaultNotes[state.activeNotePath] || Object.values(state.vaultNotes)[0];
  const charCount = activeNote.content.length;
  const charLabel =
    charCount >= 1000 ? `${(charCount / 1000).toFixed(1)}k characters` : `${charCount} characters`;

  let explorerMainHtml = '';
  if (state.memoryTab === 'tree') {
    explorerMainHtml = renderFolderTree();
  } else if (state.memoryTab === 'graph') {
    explorerMainHtml = renderVisualGraph();
  } else {
    explorerMainHtml = `<p class="text-xs text-muted">Pilih tanggal pada kalender di bawah untuk membuka atau membuat Daily Note.</p>`;
  }

  container.innerHTML = `
    <div class="grid-2col grid-2col--memory">
      <!-- Left Column: Memory Explorer -->
      <div class="col-stack">
        <section class="panel" style="flex: 1;">
          <div class="panel-header">
            <h2 class="panel-title">Memory Explorer</h2>
          </div>

          <div class="segmented-tabs" role="tablist">
            <button type="button" class="segmented-tab ${state.memoryTab === 'calendar' ? 'is-active' : ''}" data-mem-tab="calendar">[ Calendar ]</button>
            <button type="button" class="segmented-tab ${state.memoryTab === 'tree' ? 'is-active' : ''}" data-mem-tab="tree">[ Folder Tree ]</button>
            <button type="button" class="segmented-tab ${state.memoryTab === 'graph' ? 'is-active' : ''}" data-mem-tab="graph">[ Visual Graph ]</button>
          </div>

          <input
            type="search"
            id="memory-search-input"
            class="input"
            placeholder="Search memory..."
            value="${escapeHtml(state.memorySearch)}"
          />

          <div id="memory-explorer-body">
            ${explorerMainHtml}
          </div>

          ${renderCalendarWidget()}
        </section>
      </div>

      <!-- Right Column: Markdown Editor / Viewer -->
      <section class="panel" style="padding: 0; overflow: hidden;">
        <div class="panel-header" style="padding: 14px 16px 0;">
          <h2 class="panel-title">Markdown Editor / Viewer</h2>
        </div>

        <div class="panel-header" style="padding: 8px 16px 12px;">
          <span class="mono text-sm"><strong>${escapeHtml(state.activeNotePath)}</strong></span>
          <div class="flex-row">
            <button
              type="button"
              class="btn btn--sm ${state.memoryViewMode === 'edit' ? 'btn--primary' : ''}"
              id="btn-md-edit"
            >
              Edit
            </button>
            <button
              type="button"
              class="btn btn--sm ${state.memoryViewMode === 'preview' ? 'btn--primary' : ''}"
              id="btn-md-preview"
            >
              Preview
            </button>
            <button type="button" class="btn btn--sm" id="btn-md-save">Save &amp; Sync</button>
          </div>
        </div>

        ${
          state.memoryViewMode === 'edit'
            ? `<textarea id="md-editor-textarea" class="md-editor-textarea">${escapeHtml(activeNote.content)}</textarea>`
            : `<article class="md-viewer" id="md-viewer">${renderSimpleMarkdown(activeNote.content)}</article>`
        }

        <div class="flex-between text-xs text-muted" style="padding: 10px 16px;">
          <span id="md-char-status">${escapeHtml(charLabel)} | last synced ${escapeHtml(activeNote.lastSynced)}</span>
          <span class="mono">~/obsidian-vault/</span>
        </div>
      </section>
    </div>
  `;

  // Tab switchers
  container.querySelectorAll('[data-mem-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.memoryTab = btn.dataset.memTab;
      renderMemoryPage(container);
    });
  });

  // Search input
  const searchInput = container.querySelector('#memory-search-input');
  searchInput.addEventListener('input', () => {
    state.memorySearch = searchInput.value;
    const body = container.querySelector('#memory-explorer-body');
    if (state.memoryTab === 'tree' && body) {
      body.innerHTML = renderFolderTree();
      bindTreeEvents(container);
    }
  });

  bindTreeEvents(container);

  // Calendar day click
  container.querySelectorAll('[data-calendar-day]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const day = btn.dataset.calendarDay;
      const path = `01-Daily/2026-12-${day}.md`;
      if (!state.vaultNotes[path]) {
        state.vaultNotes[path] = {
          folder: '01-Daily',
          name: `2026-12-${day}.md`,
          date: `2026-12-${day}`,
          lastSynced: 'just now',
          content: `# Daily Distillation - Dec ${Number(day)}, 2026\nSynced via Syncthing to vm-hermes\n\n## Notes\n- `,
        };
        showToast(`Created daily note ${path}`);
      }
      state.activeNotePath = path;
      state.expandedFolders['01-Daily'] = true;
      renderMemoryPage(container);
    });
  });

  // Edit / Preview / Save
  const syncEditorBuffer = () => {
    const ta = container.querySelector('#md-editor-textarea');
    if (ta) {
      activeNote.content = ta.value;
    }
  };

  container.querySelector('#btn-md-edit').addEventListener('click', () => {
    state.memoryViewMode = 'edit';
    renderMemoryPage(container);
  });

  container.querySelector('#btn-md-preview').addEventListener('click', () => {
    syncEditorBuffer();
    state.memoryViewMode = 'preview';
    renderMemoryPage(container);
  });

  container.querySelector('#btn-md-save').addEventListener('click', () => {
    syncEditorBuffer();
    activeNote.lastSynced = 'just now';
    addActivityLog(`[Memory] Saved & synced ${state.activeNotePath}`);
    showToast(`Saved & synced ${state.activeNotePath}`);
    renderMemoryPage(container);
  });
}

function bindTreeEvents(container) {
  container.querySelectorAll('[data-toggle-folder]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.toggleFolder;
      state.expandedFolders[key] = !state.expandedFolders[key];
      renderMemoryPage(container);
    });
  });

  container.querySelectorAll('[data-open-note]').forEach((el) => {
    el.addEventListener('click', () => {
      state.activeNotePath = el.dataset.openNote;
      renderMemoryPage(container);
    });
  });
}
