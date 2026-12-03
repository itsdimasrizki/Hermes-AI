/**
 * Page 2: Team & Skills (Employee Studio + Skill Manager)
 * Supports Card & List view, on-click Edit Profile, and Character Asset selector.
 */

import { state, addActivityLog } from '../state.js';
import { escapeHtml, showToast } from '../ui.js';
import { navigateTo } from '../router.js';

const CHARACTER_ASSETS = [
  { id: 'stick-default', label: 'Stick Figure (Default Base)' },
  { id: 'pixel-lead', label: 'Pixel Art — Lead / Manager' },
  { id: 'pixel-dev-a', label: 'Pixel Art — Dev Style A' },
  { id: 'pixel-dev-b', label: 'Pixel Art — Dev Style B' },
  { id: 'pixel-ops', label: 'Pixel Art — Ops / SysAdmin' },
  { id: 'chibi-vector', label: 'Flat Vector — Chibi Avatar' },
  { id: 'custom-sprite', label: 'Custom Asset (Upload Later)' },
];

function getSelectedEmployee() {
  if (!state.selectedEmployeeId) return null;
  return state.employees.find((e) => e.id === state.selectedEmployeeId) || null;
}

function addNewEmployee(container) {
  const idx = state.employees.length + 1;
  const id = `agent-${Date.now()}`;
  const shortName = `Agent${idx}`;
  state.employees.push({
    id,
    shortName,
    name: `New Agent ${idx}`,
    handle: `@${shortName}`,
    role: 'Generalist',
    model: 'deepseek-flash',
    thinking: false,
    characterAsset: 'stick-default',
    soulPrompt: 'Bantu menyelesaikan tugas workspace secara ringkas...',
    tools: { terminal: false, read_file: true, playwright: false },
    status: 'Idle',
    room: 'Lounge / Rest Area',
    currentActivity: 'Menunggu penugasan baru di Lounge.',
    avatarUrl: '',
  });
  state.selectedEmployeeId = id;
  addActivityLog(`[Team] Added employee @${shortName}`);
  showToast(`Added employee @${shortName}`);
  renderTeamPage(container);
}

function renderAvatar(emp, sizeClass = 'avatar-circle--lg') {
  return `
    <span class="avatar-circle ${sizeClass}">
      ${
        emp.avatarUrl
          ? `<img src="${escapeHtml(emp.avatarUrl)}" alt="${escapeHtml(emp.shortName)}" />`
          : escapeHtml(emp.shortName.slice(0, 2).toUpperCase())
      }
    </span>
  `;
}

function renderRosterItems(selected) {
  if (state.rosterViewMode === 'list') {
    return `
      <div class="roster-list" id="roster-container">
        ${state.employees
          .map(
            (emp) => `
            <div
              class="roster-list-row ${selected && emp.id === selected.id ? 'is-selected' : ''}"
              data-emp-id="${escapeHtml(emp.id)}"
            >
              ${renderAvatar(emp, 'avatar-circle--sm')}
              <div style="min-width: 0;">
                <div><strong>${escapeHtml(emp.name)}</strong> <span class="text-xs text-muted">${escapeHtml(emp.handle)}</span></div>
                <div class="text-xs text-muted">${escapeHtml(emp.role)}</div>
              </div>
              <span class="mono text-xs text-muted">${escapeHtml(emp.model)}</span>
              <span class="badge">${escapeHtml(emp.characterAsset || 'stick-default')}</span>
              <button type="button" class="btn btn--sm" data-dm-id="${escapeHtml(emp.id)}">[DM ->]</button>
            </div>
          `
          )
          .join('')}
      </div>
    `;
  }

  return `
    <div class="roster-grid" id="roster-container">
      ${state.employees
        .map(
          (emp) => `
          <div
            class="roster-card ${selected && emp.id === selected.id ? 'is-selected' : ''}"
            data-emp-id="${escapeHtml(emp.id)}"
          >
            ${renderAvatar(emp, 'avatar-circle--lg')}
            <strong>${escapeHtml(emp.shortName)} (${escapeHtml(emp.handle)})</strong>
            <span class="text-xs text-muted">${escapeHtml(emp.role)}</span>
            <button type="button" class="btn btn--sm" data-dm-id="${escapeHtml(emp.id)}">[DM ->]</button>
          </div>
        `
        )
        .join('')}
    </div>
  `;
}

export function renderTeamPage(container) {
  const selected = getSelectedEmployee();

  container.innerHTML = `
    <div class="grid-2col grid-2col--team">
      <!-- Left Column: Employee Studio -->
      <section class="panel">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Employee Studio <span class="panel-subtitle">(Dynamic Roster · ${state.employees.length})</span></h2>
          </div>
          <div class="flex-row">
            <div class="roster-view-toggle" role="group" aria-label="Roster View Mode">
              <button
                type="button"
                class="roster-view-btn ${state.rosterViewMode === 'card' ? 'is-active' : ''}"
                data-roster-view="card"
              >
                Card
              </button>
              <button
                type="button"
                class="roster-view-btn ${state.rosterViewMode === 'list' ? 'is-active' : ''}"
                data-roster-view="list"
              >
                List
              </button>
            </div>
            <button type="button" class="btn" id="btn-add-employee">[+ Add Employee]</button>
          </div>
        </div>

        <!-- Roster Items (Card or List View, no extra +New box) -->
        ${renderRosterItems(selected)}

        <!-- Edit Profile Subpanel: always visible, grayed-out/disabled when no agent selected -->
        <form class="subpanel ${selected ? '' : 'profile-panel--disabled'}" id="edit-profile-form">
          <div class="panel-header" style="margin-bottom: 12px;">
            <h3 class="panel-title">
              ${
                selected
                  ? `Edit Profile: ${escapeHtml(selected.shortName)} (${escapeHtml(selected.handle)})`
                  : `Edit Profile <span class="panel-subtitle">(Pilih agen untuk mengedit)</span>`
              }
            </h3>
            ${
              selected
                ? `<button type="button" class="icon-btn icon-btn--sm" id="btn-close-profile" aria-label="Deselect Agent">✕</button>`
                : ''
            }
          </div>

          <div class="profile-editor-grid">
            <div class="profile-avatar-col">
              <span class="avatar-circle avatar-circle--lg" id="profile-avatar-preview">
                ${
                  selected
                    ? selected.avatarUrl
                      ? `<img src="${escapeHtml(selected.avatarUrl)}" alt="${escapeHtml(selected.shortName)}" />`
                      : escapeHtml(selected.shortName.slice(0, 2).toUpperCase())
                    : '--'
                }
              </span>
              <input type="file" id="input-upload-pp" accept="image/*" hidden ${selected ? '' : 'disabled'} />
              <button type="button" class="btn btn--sm" id="btn-upload-pp" ${selected ? '' : 'disabled'}>[Upload PP]</button>
            </div>

            <div class="profile-fields-grid">
              <label class="field-group">
                <span class="field-label">Name:</span>
                <input
                  type="text"
                  class="input"
                  name="name"
                  placeholder="Pilih agen..."
                  value="${selected ? escapeHtml(selected.name) : ''}"
                  ${selected ? '' : 'disabled'}
                />
              </label>

              <label class="field-group">
                <span class="field-label">Handle:</span>
                <input
                  type="text"
                  class="input"
                  name="handle"
                  placeholder="@Agent"
                  value="${selected ? escapeHtml(selected.handle) : ''}"
                  ${selected ? '' : 'disabled'}
                />
              </label>

              <label class="field-group">
                <span class="field-label">Model:</span>
                <input
                  type="text"
                  class="input"
                  name="model"
                  placeholder="deepseek-flash"
                  value="${selected ? escapeHtml(selected.model) : ''}"
                  ${selected ? '' : 'disabled'}
                />
              </label>

              <div class="field-group">
                <span class="field-label">Thinking:</span>
                <button
                  type="button"
                  class="btn btn--toggle"
                  id="btn-thinking-toggle"
                  aria-pressed="${selected && selected.thinking ? 'true' : 'false'}"
                  ${selected ? '' : 'disabled'}
                >
                  [${selected && selected.thinking ? 'ON' : 'OFF'}]
                </button>
              </div>

              <label class="field-group" style="grid-column: 1 / -1;">
                <span class="field-label">Character Asset (Virtual Office 2D):</span>
                <select class="select" name="characterAsset" ${selected ? '' : 'disabled'}>
                  ${CHARACTER_ASSETS.map(
                    (asset) => `
                      <option value="${escapeHtml(asset.id)}" ${(selected?.characterAsset || 'stick-default') === asset.id ? 'selected' : ''}>
                        ${escapeHtml(asset.label)}
                      </option>
                    `
                  ).join('')}
                </select>
              </label>
            </div>
          </div>

          <div class="field-group" style="margin-top: 12px;">
            <label class="field-label" for="soul-prompt">Persona / SOUL Prompt:</label>
            <textarea
              id="soul-prompt"
              class="textarea"
              name="soulPrompt"
              placeholder="Pilih agen di atas untuk mengedit Persona / SOUL Prompt..."
              ${selected ? '' : 'disabled'}
            >${selected ? escapeHtml(selected.soulPrompt) : ''}</textarea>
          </div>

          <div class="flex-row" style="margin-top: 12px; flex-wrap: wrap;">
            <label class="checkbox-label">
              <input type="checkbox" name="tool_terminal" ${selected?.tools.terminal ? 'checked' : ''} ${selected ? '' : 'disabled'} />
              <span>terminal</span>
            </label>
            <label class="checkbox-label">
              <input type="checkbox" name="tool_read_file" ${selected?.tools.read_file ? 'checked' : ''} ${selected ? '' : 'disabled'} />
              <span>read_file</span>
            </label>
            <label class="checkbox-label">
              <input type="checkbox" name="tool_playwright" ${selected?.tools.playwright ? 'checked' : ''} ${selected ? '' : 'disabled'} />
              <span>playwright</span>
            </label>
          </div>

          <div class="flex-between" style="margin-top: 14px;">
            <button type="button" class="btn btn--danger" id="btn-delete-employee" ${selected ? '' : 'disabled'}>[Delete]</button>
            <button type="submit" class="btn btn--primary" ${selected ? '' : 'disabled'}>Save &amp; Sync SOUL.md</button>
          </div>
        </form>
      </section>

      <!-- Right Column: Skill Manager -->
      <section class="panel">
        <div class="panel-header">
          <h2 class="panel-title">Skill Manager</h2>
          <button type="button" class="btn btn--sm" id="btn-export-all-skills">Export All .zip</button>
        </div>

        <div class="dropzone" id="skill-dropzone">
          <p class="text-sm">Drag &amp; Drop .zip or SKILL.md here</p>
          <input type="file" id="input-skill-file" accept=".zip,.md" hidden />
          <button type="button" class="btn btn--sm" id="btn-browse-skill">[Browse File]</button>
        </div>

        <div>
          <h3 class="panel-title" style="margin-bottom: 10px;">Installed Skills</h3>
          <div class="skill-list" id="skill-list">
            ${state.skills
              .map(
                (skill) => `
                <div class="skill-row" data-skill-id="${escapeHtml(skill.id)}">
                  <span class="skill-name">${escapeHtml(skill.name)}</span>
                  <div class="flex-row">
                    <button type="button" class="btn btn--sm" data-export-skill="${escapeHtml(skill.name)}">[Export .zip]</button>
                    <button
                      type="button"
                      class="btn btn--sm btn--toggle"
                      data-toggle-skill="${escapeHtml(skill.id)}"
                      aria-pressed="${skill.enabled ? 'true' : 'false'}"
                    >
                      [${skill.enabled ? 'ON' : 'OFF'}]
                    </button>
                  </div>
                </div>
              `
              )
              .join('')}
          </div>
        </div>
      </section>
    </div>
  `;

  // View Mode Switcher (Card / List)
  container.querySelectorAll('[data-roster-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.rosterViewMode = btn.dataset.rosterView;
      renderTeamPage(container);
    });
  });

  // Add Employee button
  container.querySelector('#btn-add-employee').addEventListener('click', () => addNewEmployee(container));

  // Roster item select (toggle open/close) & DM jump
  container.querySelector('#roster-container').addEventListener('click', (e) => {
    const dmBtn = e.target.closest('[data-dm-id]');
    if (dmBtn) {
      e.stopPropagation();
      state.activeChannel = dmBtn.dataset.dmId;
      navigateTo('workspace');
      return;
    }
    const item = e.target.closest('[data-emp-id]');
    if (item) {
      const clickedId = item.dataset.empId;
      state.selectedEmployeeId = state.selectedEmployeeId === clickedId ? null : clickedId;
      renderTeamPage(container);
    }
  });

  // Profile editor handlers (when open)
  if (selected) {
    const form = container.querySelector('#edit-profile-form');
    const thinkingBtn = container.querySelector('#btn-thinking-toggle');
    let thinkingDraft = selected.thinking;

    container.querySelector('#btn-close-profile').addEventListener('click', () => {
      state.selectedEmployeeId = null;
      renderTeamPage(container);
    });

    thinkingBtn.addEventListener('click', () => {
      thinkingDraft = !thinkingDraft;
      thinkingBtn.setAttribute('aria-pressed', String(thinkingDraft));
      thinkingBtn.textContent = `[${thinkingDraft ? 'ON' : 'OFF'}]`;
    });

    // Upload PP preview
    const fileInput = container.querySelector('#input-upload-pp');
    container.querySelector('#btn-upload-pp').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        selected.avatarUrl = String(reader.result || '');
        showToast('Avatar updated');
        renderTeamPage(container);
      };
      reader.readAsDataURL(file);
    });

    // Save & Sync SOUL.md
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const rawHandle = String(fd.get('handle') || '').trim();
      selected.name = String(fd.get('name') || selected.name).trim();
      selected.handle = rawHandle.startsWith('@') ? rawHandle : `@${rawHandle || selected.shortName}`;
      selected.shortName = selected.handle.replace(/^@/, '') || selected.shortName;
      selected.model = String(fd.get('model') || selected.model).trim();
      selected.characterAsset = String(fd.get('characterAsset') || 'stick-default');
      selected.thinking = thinkingDraft;
      selected.soulPrompt = String(fd.get('soulPrompt') || '');
      selected.tools = {
        terminal: fd.get('tool_terminal') === 'on',
        read_file: fd.get('tool_read_file') === 'on',
        playwright: fd.get('tool_playwright') === 'on',
      };

      addActivityLog(`[Team] Saved & synced SOUL.md for ${selected.handle}`);
      showToast(`Saved & Synced SOUL.md (${selected.handle})`);
      renderTeamPage(container);
    });

    // Delete employee
    container.querySelector('#btn-delete-employee').addEventListener('click', () => {
      if (state.employees.length <= 1) {
        showToast('Minimal harus ada 1 employee.');
        return;
      }
      const removed = selected.handle;
      state.employees = state.employees.filter((e) => e.id !== selected.id);
      state.selectedEmployeeId = null;
      addActivityLog(`[Team] Deleted employee ${removed}`);
      showToast(`Deleted ${removed}`);
      renderTeamPage(container);
    });
  }

  // Skill upload / drag & drop
  const installSkillFile = (fileName) => {
    const cleanName = fileName.replace(/\.(zip|md)$/i, '').toLowerCase().replace(/\s+/g, '-') || 'custom-skill';
    state.skills.unshift({ id: `skill-${Date.now()}`, name: cleanName, enabled: true });
    addActivityLog(`[Skills] Installed "${cleanName}"`);
    showToast(`Installed skill: ${cleanName}`);
    renderTeamPage(container);
  };

  const skillFileInput = container.querySelector('#input-skill-file');
  container.querySelector('#btn-browse-skill').addEventListener('click', () => skillFileInput.click());
  skillFileInput.addEventListener('change', () => {
    const file = skillFileInput.files?.[0];
    if (file) installSkillFile(file.name);
  });

  const dropzone = container.querySelector('#skill-dropzone');
  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('is-dragover');
  });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('is-dragover');
    const file = e.dataTransfer?.files?.[0];
    if (file) installSkillFile(file.name);
  });

  // Export All skills
  container.querySelector('#btn-export-all-skills').addEventListener('click', () => {
    showToast(`Exporting ${state.skills.length} skills as hermes-skills.zip`);
  });

  // Skill list actions
  container.querySelector('#skill-list').addEventListener('click', (e) => {
    const toggleBtn = e.target.closest('[data-toggle-skill]');
    if (toggleBtn) {
      const skill = state.skills.find((s) => s.id === toggleBtn.dataset.toggleSkill);
      if (skill) {
        skill.enabled = !skill.enabled;
        addActivityLog(`[Skills] ${skill.name} -> ${skill.enabled ? 'ON' : 'OFF'}`);
        renderTeamPage(container);
      }
      return;
    }

    const exportBtn = e.target.closest('[data-export-skill]');
    if (exportBtn) {
      showToast(`Exporting ${exportBtn.dataset.exportSkill}.zip`);
    }
  });
}
