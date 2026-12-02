'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useWorkspace, AGENT_ACCENTS } from '@/context/WorkspaceContext';
import { AgentAvatar, SplitCtaButton } from '@/components/ui/Primitives';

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

  // Local draft form state synced whenever selected employee changes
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
      showToast('Avatar updated');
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
    showToast(`Saved & Synced SOUL.md (${formattedHandle})`);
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
    showToast(`Deleted ${removed}`);
  };

  const installSkillFile = (fileName: string) => {
    const cleanName =
      fileName.replace(/\.(zip|md)$/i, '').toLowerCase().replace(/\s+/g, '-') || 'custom-skill';
    setState((prev) => ({
      ...prev,
      skills: [{ id: `skill-${Date.now()}`, name: cleanName, enabled: true }, ...prev.skills],
    }));
    addActivityLog(`[Skills] Installed "${cleanName}"`);
    showToast(`Installed skill: ${cleanName}`);
  };

  return (
    <div className="grid-2col grid-2col--team">
      {/* Left Column: Employee Studio */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              Employee Studio{' '}
              <span className="panel-subtitle">(Dynamic Roster · {state.employees.length})</span>
            </h2>
          </div>

          <div className="flex-row">
            <div className="roster-view-toggle" role="group" aria-label="Roster View Mode">
              <button
                type="button"
                className={`roster-view-btn ${state.rosterViewMode === 'card' ? 'is-active' : ''}`}
                onClick={() => setState((prev) => ({ ...prev, rosterViewMode: 'card' }))}
              >
                Card
              </button>
              <button
                type="button"
                className={`roster-view-btn ${state.rosterViewMode === 'list' ? 'is-active' : ''}`}
                onClick={() => setState((prev) => ({ ...prev, rosterViewMode: 'list' }))}
              >
                List
              </button>
            </div>

            <SplitCtaButton icon="+" label="Add Employee" onClick={handleAddEmployee} />
          </div>
        </div>

        {/* Roster Items (Card or List View — no +New placeholder box) */}
        {state.rosterViewMode === 'list' ? (
          <div className="roster-list">
            {state.employees.map((emp) => {
              const isSelected = selected?.id === emp.id;
              return (
                <div
                  key={emp.id}
                  className={`roster-list-row ${isSelected ? 'is-selected' : ''}`}
                  style={{ borderLeftColor: emp.accentColor }}
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      selectedEmployeeId: prev.selectedEmployeeId === emp.id ? null : emp.id,
                    }))
                  }
                >
                  <AgentAvatar employee={emp} size="sm" />
                  <div style={{ minWidth: 0 }}>
                    <div>
                      <strong>{emp.name}</strong>{' '}
                      <span className="text-xs text-muted">{emp.handle}</span>
                    </div>
                    <div className="text-xs text-muted">{emp.role}</div>
                  </div>
                  <span className="mono text-xs text-muted">{emp.model}</span>
                  <span className="badge badge--yellow">{emp.characterAsset || 'stick-default'}</span>
                  <button
                    type="button"
                    className="btn btn--sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      setState((prev) => ({
                        ...prev,
                        activeChannel: emp.id,
                        currentPage: 'workspace',
                      }));
                    }}
                  >
                    [DM →]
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
                  className={`roster-card ${isSelected ? 'is-selected' : ''}`}
                  style={{ borderTopColor: emp.accentColor }}
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      selectedEmployeeId: prev.selectedEmployeeId === emp.id ? null : emp.id,
                    }))
                  }
                >
                  <AgentAvatar employee={emp} size="lg" />
                  <strong>
                    {emp.shortName} ({emp.handle})
                  </strong>
                  <span className="text-xs text-muted">{emp.role}</span>
                  <button
                    type="button"
                    className="btn btn--sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      setState((prev) => ({
                        ...prev,
                        activeChannel: emp.id,
                        currentPage: 'workspace',
                      }));
                    }}
                  >
                    [DM →]
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Always-visible Edit Profile Panel (grayed-out/disabled when no agent selected) */}
        <form
          className={`subpanel ${selected ? '' : 'profile-panel--disabled'}`}
          style={selected ? { borderTop: `5px solid ${selected.accentColor}` } : undefined}
          onSubmit={handleSaveProfile}
        >
          <div className="panel-header" style={{ marginBottom: 12 }}>
            <h3 className="panel-title">
              {selected ? (
                <>
                  Edit Profile: {selected.shortName} ({selected.handle})
                </>
              ) : (
                <>
                  Edit Profile <span className="panel-subtitle">(Pilih agen untuk mengedit)</span>
                </>
              )}
            </h3>
            {selected && (
              <button
                type="button"
                className="icon-btn icon-btn--sm"
                aria-label="Deselect Agent"
                onClick={() => setState((prev) => ({ ...prev, selectedEmployeeId: null }))}
              >
                ✕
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
                className="btn btn--sm"
                disabled={!selected}
                onClick={() => ppInputRef.current?.click()}
              >
                [Upload PP]
              </button>
            </div>

            <div className="profile-fields-grid">
              <label className="field-group">
                <span className="field-label">Name:</span>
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
                <span className="field-label">Handle:</span>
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
                <span className="field-label">Model:</span>
                <input
                  type="text"
                  className="input"
                  placeholder="deepseek-flash"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  disabled={!selected}
                />
              </label>

              <div className="field-group">
                <span className="field-label">Thinking:</span>
                <button
                  type="button"
                  className="btn btn--toggle"
                  aria-pressed={thinking}
                  disabled={!selected}
                  onClick={() => setThinking((t) => !t)}
                >
                  [{thinking ? 'ON' : 'OFF'}]
                </button>
              </div>

              <label className="field-group" style={{ gridColumn: '1 / -1' }}>
                <span className="field-label">Character Asset (Virtual Office 2D):</span>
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

          <div className="field-group" style={{ marginTop: 12 }}>
            <label className="field-label" htmlFor="soul-prompt">
              Persona / SOUL Prompt:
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

          <div className="flex-row" style={{ marginTop: 12, flexWrap: 'wrap' }}>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={tools.terminal}
                onChange={(e) => setTools((t) => ({ ...t, terminal: e.target.checked }))}
                disabled={!selected}
              />
              <span>terminal</span>
            </label>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={tools.read_file}
                onChange={(e) => setTools((t) => ({ ...t, read_file: e.target.checked }))}
                disabled={!selected}
              />
              <span>read_file</span>
            </label>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={tools.playwright}
                onChange={(e) => setTools((t) => ({ ...t, playwright: e.target.checked }))}
                disabled={!selected}
              />
              <span>playwright</span>
            </label>
          </div>

          <div className="flex-between" style={{ marginTop: 14 }}>
            <button
              type="button"
              className="btn btn--danger"
              disabled={!selected}
              onClick={handleDeleteEmployee}
            >
              [Delete]
            </button>
            <SplitCtaButton
              type="submit"
              icon="→"
              label="Save & Sync SOUL.md"
              disabled={!selected}
            />
          </div>
        </form>
      </section>

      {/* Right Column: Skill Manager */}
      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Skill Manager</h2>
          <button
            type="button"
            className="btn btn--sm"
            onClick={() => showToast(`Exporting ${state.skills.length} skills as hermes-skills.zip`)}
          >
            Export All .zip
          </button>
        </div>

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
          <p className="text-sm">
            Drag &amp; Drop <strong>.zip</strong> or <strong>SKILL.md</strong> here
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
            className="btn btn--sm"
            onClick={() => skillInputRef.current?.click()}
          >
            [Browse File]
          </button>
        </div>

        <div>
          <h3 className="panel-title" style={{ marginBottom: 10 }}>
            Installed Skills
          </h3>
          <div className="skill-list">
            {state.skills.map((skill) => (
              <div key={skill.id} className="skill-row">
                <div className="flex-row">
                  <span
                    className={`status-dot ${skill.enabled ? 'status-dot--green' : 'status-dot--coral'}`}
                    aria-hidden="true"
                  />
                  <span className="skill-name">{skill.name}</span>
                </div>
                <div className="flex-row">
                  <button
                    type="button"
                    className="btn btn--sm"
                    onClick={() => showToast(`Exporting ${skill.name}.zip`)}
                  >
                    [Export .zip]
                  </button>
                  <button
                    type="button"
                    className="btn btn--sm btn--toggle"
                    aria-pressed={skill.enabled}
                    onClick={() => {
                      const next = !skill.enabled;
                      setState((prev) => ({
                        ...prev,
                        skills: prev.skills.map((s) =>
                          s.id === skill.id ? { ...s, enabled: next } : s
                        ),
                      }));
                      addActivityLog(`[Skills] ${skill.name} -> ${next ? 'ON' : 'OFF'}`);
                    }}
                  >
                    [{skill.enabled ? 'ON' : 'OFF'}]
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
