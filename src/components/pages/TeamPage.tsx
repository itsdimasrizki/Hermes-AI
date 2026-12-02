'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Plus,
  LayoutGrid,
  List,
  MessageSquare,
  Upload,
  Download,
  Trash2,
  Save,
  X,
  FolderUp,
} from 'lucide-react';
import { useWorkspace, AGENT_ACCENTS } from '@/context/WorkspaceContext';
import { AgentAvatar, Switch } from '@/components/ui/Primitives';

const CHARACTER_ASSETS = [
  { id: 'stick-default', label: 'Stick Figure (Default Base)' },
  { id: 'pixel-lead', label: 'Pixel Art — Lead / Manager' },
  { id: 'pixel-dev-a', label: 'Pixel Art — Dev Style A' },
  { id: 'pixel-dev-b', label: 'Pixel Art — Dev Style B' },
  { id: 'pixel-ops', label: 'Pixel Art — Ops / SysAdmin' },
  { id: 'chibi-vector', label: 'Flat Vector — Chibi Avatar' },
  { id: 'custom-sprite', label: 'Custom Asset (Upload Later)' },
];

export function TeamPage() {
  const { state, setState, showToast, addActivityLog } = useWorkspace();
  const ppInputRef = useRef<HTMLInputElement | null>(null);
  const skillInputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const selected = state.selectedEmployeeId
    ? state.employees.find((e) => e.id === state.selectedEmployeeId) || null
    : null;

  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [model, setModel] = useState('');
  const [thinking, setThinking] = useState(false);
  const [characterAsset, setCharacterAsset] = useState('stick-default');
  const [soulPrompt, setSoulPrompt] = useState('');
  const [tools, setTools] = useState({ terminal: false, read_file: false, playwright: false });

  useEffect(() => {
    if (selected) {
      setName(selected.name);
      setHandle(selected.handle);
      setModel(selected.model);
      setThinking(selected.thinking);
      setCharacterAsset(selected.characterAsset || 'stick-default');
      setSoulPrompt(selected.soulPrompt);
      setTools({ ...selected.tools });
    } else {
      setName('');
      setHandle('');
      setModel('');
      setThinking(false);
      setCharacterAsset('stick-default');
      setSoulPrompt('');
      setTools({ terminal: false, read_file: false, playwright: false });
    }
  }, [selected]);

  const handleAddEmployee = () => {
    const idx = state.employees.length + 1;
    const id = `agent-${Date.now()}`;
    const shortName = `Agent${idx}`;
    const accentColor = AGENT_ACCENTS[state.employees.length % AGENT_ACCENTS.length];
    setState((prev) => ({
      ...prev,
      selectedEmployeeId: id,
      employees: [
        ...prev.employees,
        {
          id,
          shortName,
          name: `New Agent ${idx}`,
          handle: `@${shortName}`,
          role: 'Generalist',
          model: 'deepseek-flash',
          thinking: false,
          characterAsset: 'stick-default',
          accentColor,
          soulPrompt: 'Bantu menyelesaikan tugas workspace secara ringkas...',
          tools: { terminal: false, read_file: true, playwright: false },
          status: 'Idle',
          room: 'Lounge / Rest Area',
          currentActivity: 'Menunggu penugasan baru di Lounge.',
          avatarUrl: '',
        },
      ],
    }));
    addActivityLog(`[Team] Added employee @${shortName}`);
    showToast(`Added employee @${shortName}`);
  };

  const handleUploadPp = (file: File) => {
    if (!selected) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setState((prev) => ({
        ...prev,
        employees: prev.employees.map((e) =>
          e.id === selected.id ? { ...e, avatarUrl: dataUrl } : e
        ),
      }));
      showToast('Avatar diperbarui');
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const rawHandle = handle.trim();
    const formattedHandle = rawHandle.startsWith('@')
      ? rawHandle
      : `@${rawHandle || selected.shortName}`;
    const shortName = formattedHandle.replace(/^@/, '') || selected.shortName;

    setState((prev) => ({
      ...prev,
      employees: prev.employees.map((emp) =>
        emp.id === selected.id
          ? {
              ...emp,
              name: name.trim() || emp.name,
              handle: formattedHandle,
              shortName,
              model: model.trim() || emp.model,
              thinking,
              characterAsset,
              soulPrompt,
              tools: { ...tools },
            }
          : emp
      ),
    }));
    addActivityLog(`[Team] Saved & synced SOUL.md for ${formattedHandle}`);
    showToast(`SOUL.md disimpan (${formattedHandle})`);
  };

  const handleDeleteEmployee = () => {
    if (!selected) return;
    if (state.employees.length <= 1) {
      showToast('Minimal harus ada 1 employee.');
      return;
    }
    const removed = selected.handle;
    setState((prev) => ({
      ...prev,
      selectedEmployeeId: null,
      employees: prev.employees.filter((e) => e.id !== selected.id),
    }));
    addActivityLog(`[Team] Deleted employee ${removed}`);
    showToast(`Dihapus: ${removed}`);
  };

  const installSkillFile = (fileName: string) => {
    const cleanName =
      fileName.replace(/\.(zip|md)$/i, '').toLowerCase().replace(/\s+/g, '-') || 'custom-skill';
    setState((prev) => ({
      ...prev,
      skills: [{ id: `skill-${Date.now()}`, name: cleanName, enabled: true }, ...prev.skills],
    }));
    addActivityLog(`[Skills] Installed "${cleanName}"`);
    showToast(`Skill terpasang: ${cleanName}`);
  };

  return (
    <div className="grid-2col grid-2col--team">
      {/* Left Column: Employee Studio & Edit Profile */}
      <section className="fluid-sheet">
        <div className="sheet-head">
          <div className="flex-row">
            <h2 className="sheet-title">Employee Studio</h2>
            <span className="tag tag--soft tabular">{state.employees.length}</span>
          </div>

          <div className="flex-row">
            <div className="segmented" role="group" aria-label="Roster View Mode">
              <button
                type="button"
                className={`segmented-item ${state.rosterViewMode === 'card' ? 'is-active' : ''}`}
                onClick={() => setState((prev) => ({ ...prev, rosterViewMode: 'card' }))}
              >
                <LayoutGrid size={14} strokeWidth={1.9} />
                <span>Card</span>
              </button>
              <button
                type="button"
                className={`segmented-item ${state.rosterViewMode === 'list' ? 'is-active' : ''}`}
                onClick={() => setState((prev) => ({ ...prev, rosterViewMode: 'list' }))}
              >
                <List size={14} strokeWidth={1.9} />
                <span>List</span>
              </button>
            </div>

            <button
              type="button"
              className="soft-btn soft-btn--coral soft-btn--sm"
              onClick={handleAddEmployee}
            >
              <Plus size={14} strokeWidth={2.2} />
              <span>Add Employee</span>
            </button>
          </div>
        </div>

        {/* Roster Body (Card or List View — no empty +New card) */}
        <div className="sheet-body">
          {state.rosterViewMode === 'list' ? (
            <div className="roster-list">
              {state.employees.map((emp) => {
                const isSelected = selected?.id === emp.id;
                return (
                  <div
                    key={emp.id}
                    className={`roster-list-row ${isSelected ? 'is-selected' : ''}`}
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        selectedEmployeeId: prev.selectedEmployeeId === emp.id ? null : emp.id,
                      }))
                    }
                  >
                    <AgentAvatar employee={emp} size="sm" />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                        {emp.name}{' '}
                        <span className="text-xs text-muted" style={{ fontWeight: 500 }}>
                          {emp.handle}
                        </span>
                      </div>
                      <div className="text-xs text-muted">{emp.role}</div>
                    </div>
                    <span className="mono text-xs text-muted">{emp.model}</span>
                    <span className="tag tag--sky">
                      {emp.characterAsset || 'stick-default'}
                    </span>
                    <button
                      type="button"
                      className="soft-btn soft-btn--sm soft-btn--ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        setState((prev) => ({
                          ...prev,
                          activeChannel: emp.id,
                          currentPage: 'workspace',
                        }));
                      }}
                    >
                      <MessageSquare size={13} strokeWidth={1.9} />
                      <span>DM</span>
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="roster-grid">
              {state.employees.map((emp) => {
                const isSelected = selected?.id === emp.id;
                return (
                  <div
                    key={emp.id}
                    className={`roster-tile ${isSelected ? 'is-selected' : ''}`}
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        selectedEmployeeId: prev.selectedEmployeeId === emp.id ? null : emp.id,
                      }))
                    }
                  >
                    <AgentAvatar employee={emp} size="lg" />
                    <div
                      style={{
                        fontFamily: 'var(--font-head)',
                        fontWeight: 700,
                        fontSize: '0.96rem',
                        marginTop: 2,
                      }}
                    >
                      {emp.shortName}
                    </div>
                    <div className="text-xs text-muted">
                      {emp.handle} ({emp.role})
                    </div>
                    <button
                      type="button"
                      className="soft-btn soft-btn--sm"
                      style={{ marginTop: 4, background: 'var(--sheet)' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setState((prev) => ({
                          ...prev,
                          activeChannel: emp.id,
                          currentPage: 'workspace',
                        }));
                      }}
                    >
                      <MessageSquare size={13} strokeWidth={1.9} />
                      <span>Chat DM</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Always-Visible Edit Profile Bench (muted when no agent selected) */}
        <form
          className={`profile-bench ${selected ? '' : 'is-disabled'}`}
          onSubmit={handleSaveProfile}
        >
          <div className="flex-between">
            <h3 className="sheet-title" style={{ fontSize: '0.95rem' }}>
              {selected ? (
                <>
                  <span>Edit Profile</span>
                  <span className="tag tag--coral">{selected.handle}</span>
                </>
              ) : (
                <>
                  <span>Edit Profile</span>
                  <span className="sheet-sub">Pilih agen di atas untuk mengedit</span>
                </>
              )}
            </h3>
            {selected && (
              <button
                type="button"
                className="circle-btn circle-btn--sm circle-btn--ghost"
                aria-label="Deselect Agent"
                onClick={() => setState((prev) => ({ ...prev, selectedEmployeeId: null }))}
              >
                <X size={15} strokeWidth={2} />
              </button>
            )}
          </div>

          <div className="profile-editor-grid">
            <div className="profile-avatar-col">
              <AgentAvatar employee={selected} size="lg" />
              <input
                ref={ppInputRef}
                type="file"
                accept="image/*"
                hidden
                disabled={!selected}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleUploadPp(file);
                }}
              />
              <button
                type="button"
                className="soft-btn soft-btn--sm"
                style={{ background: selected ? 'var(--sheet)' : undefined }}
                disabled={!selected}
                onClick={() => ppInputRef.current?.click()}
              >
                <Upload size={13} strokeWidth={1.9} />
                <span>Upload PP</span>
              </button>
            </div>

            <div className="profile-fields-grid">
              <label className="field-group">
                <span className="field-label">Name</span>
                <input
                  type="text"
                  className="input"
                  placeholder="Pilih agen..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={!selected}
                />
              </label>

              <label className="field-group">
                <span className="field-label">Handle</span>
                <input
                  type="text"
                  className="input"
                  placeholder="@Agent"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  disabled={!selected}
                />
              </label>

              <label className="field-group">
                <span className="field-label">Model</span>
                <input
                  type="text"
                  className="input mono"
                  placeholder="deepseek-flash"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  disabled={!selected}
                />
              </label>

              <div className="field-group">
                <span className="field-label">Thinking Mode</span>
                <div className="flex-row" style={{ height: 36 }}>
                  <Switch
                    checked={thinking}
                    onChange={setThinking}
                    disabled={!selected}
                    label="Toggle Thinking Mode"
                  />
                  <span className="text-xs text-muted">{thinking ? 'Aktif' : 'Nonaktif'}</span>
                </div>
              </div>

              <label className="field-group" style={{ gridColumn: '1 / -1' }}>
                <span className="field-label">Character Asset (Virtual Office 2D)</span>
                <select
                  className="select"
                  value={characterAsset}
                  onChange={(e) => setCharacterAsset(e.target.value)}
                  disabled={!selected}
                >
                  {CHARACTER_ASSETS.map((asset) => (
                    <option key={asset.id} value={asset.id}>
                      {asset.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="soul-prompt">
              Persona / SOUL Prompt
            </label>
            <textarea
              id="soul-prompt"
              className="textarea"
              placeholder="Pilih agen di atas untuk mengedit Persona / SOUL Prompt..."
              value={soulPrompt}
              onChange={(e) => setSoulPrompt(e.target.value)}
              disabled={!selected}
            />
          </div>

          <div className="flex-row" style={{ flexWrap: 'wrap', gap: 16 }}>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={tools.terminal}
                onChange={(e) => setTools((t) => ({ ...t, terminal: e.target.checked }))}
                disabled={!selected}
              />
              <span className="mono text-xs">terminal</span>
            </label>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={tools.read_file}
                onChange={(e) => setTools((t) => ({ ...t, read_file: e.target.checked }))}
                disabled={!selected}
              />
              <span className="mono text-xs">read_file</span>
            </label>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={tools.playwright}
                onChange={(e) => setTools((t) => ({ ...t, playwright: e.target.checked }))}
                disabled={!selected}
              />
              <span className="mono text-xs">playwright</span>
            </label>
          </div>

          <div className="flex-between" style={{ paddingTop: 4 }}>
            <button
              type="button"
              className="soft-btn soft-btn--danger soft-btn--sm"
              disabled={!selected}
              onClick={handleDeleteEmployee}
            >
              <Trash2 size={14} strokeWidth={1.9} />
              <span>Delete</span>
            </button>
            <button type="submit" className="soft-btn soft-btn--ink" disabled={!selected}>
              <Save size={15} strokeWidth={2} />
              <span>Save &amp; Sync SOUL.md</span>
            </button>
          </div>
        </form>
      </section>

      {/* Right Column: Skill Manager */}
      <section className="fluid-sheet">
        <div className="sheet-head">
          <h2 className="sheet-title">Skill Manager</h2>
          <button
            type="button"
            className="soft-btn soft-btn--sm"
            onClick={() => showToast(`Mengekspor ${state.skills.length} skills ke hermes-skills.zip`)}
          >
            <Download size={13} strokeWidth={2} />
            <span>Export All</span>
          </button>
        </div>

        <div className="sheet-body">
          <div
            className={`dropzone ${dragOver ? 'is-dragover' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              const file = e.dataTransfer?.files?.[0];
              if (file) installSkillFile(file.name);
            }}
          >
            <FolderUp size={22} strokeWidth={1.8} color="var(--sky)" />
            <p className="text-sm" style={{ fontWeight: 600 }}>
              Tarik dan lepas <span className="mono">.zip</span> atau{' '}
              <span className="mono">SKILL.md</span>
            </p>
            <input
              ref={skillInputRef}
              type="file"
              accept=".zip,.md"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) installSkillFile(file.name);
              }}
            />
            <button
              type="button"
              className="soft-btn soft-btn--ink soft-btn--sm"
              onClick={() => skillInputRef.current?.click()}
            >
              Browse File
            </button>
          </div>

          <div>
            <div className="flex-between" style={{ marginBottom: 8 }}>
              <h3 className="sheet-title" style={{ fontSize: '0.92rem' }}>
                Installed Skills
              </h3>
              <span className="text-xs text-muted tabular">
                {state.skills.filter((s) => s.enabled).length}/{state.skills.length} aktif
              </span>
            </div>

            <div className="skill-list">
              {state.skills.map((skill) => (
                <div key={skill.id} className="skill-row">
                  <div className="flex-row">
                    <span
                      className={`dot ${skill.enabled ? 'dot--mint' : 'dot--danger'}`}
                      aria-hidden="true"
                    />
                    <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>{skill.name}</span>
                  </div>
                  <div className="flex-row">
                    <button
                      type="button"
                      className="soft-btn soft-btn--sm"
                      style={{ background: 'var(--sheet)' }}
                      onClick={() => showToast(`Mengekspor ${skill.name}.zip`)}
                      title={`Export ${skill.name}.zip`}
                    >
                      <Download size={13} strokeWidth={1.9} />
                      <span>.zip</span>
                    </button>
                    <Switch
                      checked={skill.enabled}
                      label={`Toggle skill ${skill.name}`}
                      onChange={(next) => {
                        setState((prev) => ({
                          ...prev,
                          skills: prev.skills.map((s) =>
                            s.id === skill.id ? { ...s, enabled: next } : s
                          ),
                        }));
                        addActivityLog(`[Skills] ${skill.name} -> ${next ? 'ON' : 'OFF'}`);
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
