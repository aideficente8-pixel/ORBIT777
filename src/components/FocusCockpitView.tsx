import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  Cpu,
  ExternalLink,
  FileText,
  FolderGit2,
  GitBranch,
  Layers,
  Link2,
  MessageSquarePlus,
  Plus,
  ShieldCheck,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import type {
  CardDisplayMode,
  CatalogResource,
  RealProject,
  RealTask,
  StudioEntry,
  StudioProjectData,
} from '../types';
import {
  getAccentForProject,
  getDisplayBadgeForProject,
  getFolderColorByDepth,
  getTaskDepth,
} from '../data/orbitCatalog';

interface FocusCockpitViewProps {
  activeProject: RealProject;
  allProjects: RealProject[];
  allTasks: RealTask[];
  studioByProject: Record<string, StudioProjectData>;
  catalog: CatalogResource[];
  onSelectProject: (projectId: string) => void;
  onOpenTaskInStudio: (taskId: string, projectId?: string) => void;
  onOpenSpatialCanvas: () => void;
  onOpenBuilder: (parentTask: RealTask | null) => void;
  onToggleTaskDoneSandbox: (taskId: string) => void;
  onAddProjectNoteSandbox: (
    projectId: string,
    note: { text: string; kind: string; tags: string[]; url?: string }
  ) => void;
  onConfirmNoteToFormSandbox: (projectId: string, noteId: string) => void;
  onAddAiHandoffSandbox: (
    projectId: string,
    handoff: { title: string; aiModel: string; summary: string }
  ) => void;
}

export const FocusCockpitView: React.FC<FocusCockpitViewProps> = ({
  activeProject,
  allProjects,
  allTasks,
  studioByProject,
  catalog,
  onSelectProject,
  onOpenTaskInStudio,
  onOpenSpatialCanvas,
  onOpenBuilder,
  onToggleTaskDoneSandbox,
  onAddProjectNoteSandbox,
  onConfirmNoteToFormSandbox,
  onAddAiHandoffSandbox,
}) => {
  const [subMode, setSubMode] = useState<'cockpit' | 'bacheca-3col'>('cockpit');
  const [cardDisplayMode, setCardDisplayMode] = useState<CardDisplayMode>('stats');
  const [showMcpReminder, setShowMcpReminder] = useState(true);

  // Quick Note / Idea / URL form state
  const [noteText, setNoteText] = useState('');
  const [noteTag, setNoteTag] = useState('Architettura & UI');
  const [noteUrl, setNoteUrl] = useState('');

  // Quick AI Chat Handoff upload state
  const [aiTitle, setAiTitle] = useState('');
  const [aiModel, setAiModel] = useState('Antigravity / ChatGPT');
  const [aiSummary, setAiSummary] = useState('');

  const accent = getAccentForProject(activeProject);
  const projectTasks = useMemo(
    () => allTasks.filter((t) => t.projectId === activeProject.id),
    [allTasks, activeProject.id]
  );

  const childrenMap = useMemo(() => {
    const m = new Map<string, RealTask[]>();
    for (const t of projectTasks) {
      if (!t.parentId) continue;
      const list = m.get(t.parentId) || [];
      list.push(t);
      m.set(t.parentId, list);
    }
    return m;
  }, [projectTasks]);

  const rootBranches = useMemo(
    () => projectTasks.filter((t) => t.parentId === null),
    [projectTasks]
  );

  // Leaf tasks = Projects -> TASK (final executable tasks)
  const leafTasks = useMemo(
    () => projectTasks.filter((t) => !(childrenMap.get(t.id)?.length)),
    [projectTasks, childrenMap]
  );

  const doneLeaves = leafTasks.filter((t) => t.status === 'Completato');
  const activeLeaves = leafTasks.filter((t) => t.status !== 'Completato');

  const overallProgress = useMemo(() => {
    if (!rootBranches.length) return 0;
    const sum = rootBranches.reduce((acc, r) => acc + r.progressPercentage, 0);
    return Math.round(sum / rootBranches.length);
  }, [rootBranches]);

  const studio = studioByProject[activeProject.id] || {
    checkpoint: '',
    nextTaskId: '',
    lastTaskId: '',
    lastOpened: '',
    entries: [],
    prompts: [],
    resources: [],
  };

  const nextFocusTask = useMemo(() => {
    if (studio.nextTaskId) {
      const found = projectTasks.find((t) => t.id === studio.nextTaskId);
      if (found) return found;
    }
    return (
      activeLeaves.find((t) => t.status === 'In corso') ||
      activeLeaves[0] ||
      projectTasks[0] ||
      null
    );
  }, [studio.nextTaskId, projectTasks, activeLeaves]);

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    onAddProjectNoteSandbox(activeProject.id, {
      text: noteText.trim(),
      kind: 'Nota',
      tags: [noteTag],
      url: noteUrl.trim() || undefined,
    });
    setNoteText('');
    setNoteUrl('');
  };

  const handleAiHandoffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiTitle.trim() || !aiSummary.trim()) return;
    onAddAiHandoffSandbox(activeProject.id, {
      title: aiTitle.trim(),
      aiModel,
      summary: aiSummary.trim(),
    });
    setAiTitle('');
    setAiSummary('');
  };

  // Primary 4 projects + any others for the 3-column Bacheca Progetti
  const bachecaProjects = useMemo(() => {
    const order = ['ORBIT', 'FORMA', 'POSB', 'PROVAF'];
    return [...allProjects].sort((a, b) => {
      const ia = order.indexOf(a.code);
      const ib = order.indexOf(b.code);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [allProjects]);

  return (
    <div className="focus-view-container">
      {/* Sub-header inside Focus: Switch Cockpit vs Bacheca Progetti (same horizontal bar as project title, step 104!) */}
      <div className="focus-header-bar">
        <div className="focus-header-left">
          <span
            className="focus-project-badge"
            style={{ borderColor: accent, color: accent }}
          >
            {getDisplayBadgeForProject(activeProject)}
          </span>
          <div>
            <h1 className="focus-project-title">{activeProject.name}</h1>
            <p className="focus-project-sub">
              {activeProject.description || 'Cockpit esecutivo leggibile (Obsidian 15px · Ibrido Artone + MagicUI)'}
            </p>
          </div>
        </div>

        {/* Same horizontal bar selector: Cockpit · <Progetto> vs Bacheca Progetti (max 3 col) */}
        <div className="focus-header-center">
          <div className="segmented-control" role="tablist">
            <button
              type="button"
              className={`seg-btn ${subMode === 'cockpit' ? 'active' : ''}`}
              onClick={() => setSubMode('cockpit')}
            >
              <Target size={14} /> Cockpit · {activeProject.code === 'PROVAF' ? 'PROVA' : activeProject.name}
            </button>
            <button
              type="button"
              className={`seg-btn ${subMode === 'bacheca-3col' ? 'active' : ''}`}
              onClick={() => setSubMode('bacheca-3col')}
            >
              <Layers size={14} /> Bacheca Progetti (Max 3 Affiancati)
            </button>
          </div>
        </div>

        <div className="focus-header-right">
          <button
            type="button"
            className="btn-secondary-calm"
            onClick={onOpenSpatialCanvas}
          >
            <Sparkles size={14} style={{ color: accent }} /> Apri Canvas Spaziale
          </button>
          <button
            type="button"
            className="btn-primary-lime"
            onClick={() => onOpenBuilder(nextFocusTask)}
          >
            <Plus size={15} /> + Crea Task / Rami
          </button>
        </div>
      </div>

      {/* ========================================================
          SUB-MODE 1: COCKPIT DEL PROGETTO ATTIVO (PANORAMICA PULITA)
          ======================================================== */}
      {subMode === 'cockpit' && (
        <div className="focus-cockpit-grid">
          {/* Top KPI & Progress Row */}
          <div className="focus-top-kpis">
            {/* Widget 1: Avanzamento % & Gauge */}
            <div className="bento-card kpi-gauge-card">
              <div className="gauge-svg-wrap">
                <svg width="78" height="78" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="var(--border-subtle)"
                    strokeWidth="9"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke={accent}
                    strokeWidth="9"
                    strokeDasharray="251.2"
                    strokeDashoffset={251.2 - (251.2 * overallProgress) / 100}
                    strokeLinecap="round"
                    transform="rotate(-90 50 50)"
                  />
                </svg>
                <span className="gauge-pct-text">{overallProgress}%</span>
              </div>
              <div className="kpi-gauge-info">
                <span className="kpi-eyebrow">AVANZAMENTO REALE WBS</span>
                <div className="kpi-main-title">
                  {rootBranches.length} Sezioni · {projectTasks.length} Nodi Totali
                </div>
                <span className="kpi-sub-hint">
                  Calcolato su tutti i rami di {activeProject.name} in sola lettura
                </span>
              </div>
            </div>

            {/* Widget 2: Task Done vs Task To Do (Rami Finali) */}
            <div className="bento-card kpi-split-card">
              <div className="kpi-split-col">
                <span className="kpi-eyebrow">TASK DONE (RAMI FINALI)</span>
                <div className="kpi-big-num" style={{ color: 'var(--accent-success)' }}>
                  {doneLeaves.length}
                </div>
                <span className="kpi-sub-hint">su {leafTasks.length} task finali</span>
              </div>
              <div className="kpi-divider" />
              <div className="kpi-split-col">
                <span className="kpi-eyebrow">TASK TO DO / IN CORSO</span>
                <div className="kpi-big-num" style={{ color: accent }}>
                  {activeLeaves.length}
                </div>
                <span className="kpi-sub-hint">pronte in Projects → TASK</span>
              </div>
            </div>

            {/* Widget 3: Ecosystem, Storage & Checkpoint */}
            <div className="bento-card kpi-eco-card">
              <div className="kpi-eco-top">
                <span className="kpi-eyebrow">ECOSYSTEM & CHECKPOINT</span>
                <span className="eco-pill-live">
                  <ShieldCheck size={12} /> Sync Read-Only
                </span>
              </div>
              <p className="kpi-checkpoint-text">
                {studio.checkpoint ||
                  `Workspace condiviso attivo. Struttura WBS e collegamenti Resource Hub verificati per ${activeProject.name}.`}
              </p>
              <div className="kpi-eco-tags">
                <span className="eco-mini-tag">Storage: workspace.json</span>
                <span className="eco-mini-tag">Risorse: {studio.resources.length || 5} collegate</span>
                <span className="eco-mini-tag">Note: {studio.entries.length}</span>
              </div>
            </div>
          </div>

          {/* Pre-Task MCP & Step Reminder Box (from User Note in Step 1058/1062!) */}
          {nextFocusTask && (
            <div className="bento-card focus-next-action-card">
              <div className="next-action-main">
                <div className="next-action-badge-row">
                  <span className="next-pill-lime">
                    <Zap size={13} /> PROSSIMA TASK FINALE CONSIGLIATA
                  </span>
                  <span className="next-priority-chip">{nextFocusTask.priority}</span>
                </div>

                <h2 className="next-action-title">{nextFocusTask.title}</h2>
                <p className="next-action-desc">
                  {nextFocusTask.description ||
                    nextFocusTask.formContent?.purpose ||
                    'Apri questo nodo in Studio Rami per seguire i 4 passi del metodo FORM e collegare risorse da Ask Source.'}
                </p>

                <div className="next-action-buttons">
                  <button
                    type="button"
                    className="btn-primary-lime"
                    onClick={() => onOpenTaskInStudio(nextFocusTask.id)}
                  >
                    Avvia in Studio Rami (Metodo FORM) <ArrowRight size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn-secondary-calm"
                    onClick={() => setShowMcpReminder((v) => !v)}
                  >
                    <Cpu size={14} /> {showMcpReminder ? 'Nascondi Promemoria MCP & Step' : 'Mostra MCP & Step'}
                  </button>
                </div>
              </div>

              {/* Promemoria MCP + Step (saved note from step 1062) */}
              {showMcpReminder && (
                <div className="mcp-reminder-drawer">
                  <div className="mcp-reminder-head">
                    <Cpu size={15} style={{ color: accent }} />
                    <span>PROMEMORIA AVVIO TASK · MCP, SKILL & STEP DA SEGUIRE</span>
                  </div>
                  <div className="mcp-reminder-cols">
                    <div>
                      <span className="mcp-col-label">MCP & Skill Consigliati per questo ramo:</span>
                      <div className="mcp-chips-wrap">
                        <span className="mcp-chip">Skill · Archify (Mappe/Flussi)</span>
                        <span className="mcp-chip">Skill · COSS / Magic UI</span>
                        <span className="mcp-chip">Resource Hub · Personal Design HD</span>
                        <span className="mcp-chip">ORBIT › FORM · Guida 4 Step</span>
                      </div>
                    </div>
                    <div>
                      <span className="mcp-col-label">Procedura rapida (da ORBIT › FORM):</span>
                      <ol className="mcp-steps-list">
                        <li>Controlla <strong>A cosa serve</strong> e i riferimenti in <strong>Ask Source</strong></li>
                        <li>Esegui i sotto-passi sulla task finale ({nextFocusTask.wbsCode})</li>
                        <li>Verifica leggibilità <code>15px</code> e salva la decisione nel <strong>Form Progetto</strong></li>
                      </ol>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Main 2-Column Calm Operational Area */}
          <div className="focus-two-columns">
            {/* LEFT COLUMN: Avanzamento per Sezione (%) + Projects -> TASK (Rami Finali) */}
            <div className="focus-col-stack">
              {/* Grafici % Indicativi per Sezione / Ramo Radice */}
              <section className="bento-card calm-section-card">
                <div className="section-card-head">
                  <div>
                    <h3 className="section-card-title">
                      <GitBranch size={16} style={{ color: accent }} /> Svolgimento &amp; Grafici % per Ramo
                    </h3>
                    <p className="section-card-sub">
                      Stato di avanzamento reale dei rami principali di {activeProject.name}
                    </p>
                  </div>
                  <span className="section-count-pill">{rootBranches.length} Rami L1</span>
                </div>

                <div className="branch-bars-list">
                  {rootBranches.slice(0, 8).map((rb) => {
                    const color = getFolderColorByDepth(0, true);
                    return (
                      <div
                        key={rb.id}
                        className="branch-bar-item"
                        onClick={() => onOpenTaskInStudio(rb.id)}
                      >
                        <div className="branch-bar-top">
                          <span className="branch-bar-name">
                            <span
                              className="sp-l1-dot"
                              style={{ background: color, display: 'inline-block', marginRight: 6 }}
                            />
                            {rb.title}
                          </span>
                          <span className="branch-bar-status">
                            {rb.status} · <strong>{rb.progressPercentage}%</strong>
                          </span>
                        </div>
                        <div className="branch-bar-track">
                          <div
                            className="branch-bar-fill"
                            style={{
                              width: `${Math.max(4, rb.progressPercentage)}%`,
                              background:
                                rb.progressPercentage === 100
                                  ? 'var(--accent-success)'
                                  : accent,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* PROJECTS -> TASK: Solo Task dei Rami Finali (distinto da OS / Tasks globale!) */}
              <section className="bento-card calm-section-card">
                <div className="section-card-head">
                  <div>
                    <h3 className="section-card-title">
                      <CheckCircle2 size={16} style={{ color: 'var(--accent-success)' }} /> Projects → TASK (Rami Finali Eseguibili)
                    </h3>
                    <p className="section-card-sub">
                      Distinto da OS / Tasks globale: qui esegui i nodi foglia WBS del progetto e li salvi nel Form
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn-mini-outline"
                    onClick={() => onOpenBuilder(rootBranches[0] || null)}
                  >
                    <Plus size={13} /> + Ramo / Task
                  </button>
                </div>

                <div className="leaf-tasks-list">
                  {leafTasks.slice(0, 8).map((lt) => {
                    const isDone = lt.status === 'Completato';
                    const depth = getTaskDepth(lt.wbsCode);
                    const fColor = getFolderColorByDepth(depth, false);
                    return (
                      <div key={lt.id} className={`leaf-task-row ${isDone ? 'is-done' : ''}`}>
                        <button
                          type="button"
                          className={`leaf-check-btn ${isDone ? 'checked' : ''}`}
                          onClick={() => onToggleTaskDoneSandbox(lt.id)}
                          title="Segna completata in Sandbox 777"
                        >
                          {isDone && <Check size={12} strokeWidth={3} />}
                        </button>

                        <div
                          className="leaf-task-info"
                          onClick={() => onOpenTaskInStudio(lt.id)}
                        >
                          <div className="leaf-task-title-row">
                            <span
                              className="sp-l1-dot"
                              style={{ background: fColor, display: 'inline-block' }}
                            />
                            <span className="leaf-task-title">{lt.title}</span>
                          </div>
                          {lt.description && (
                            <p className="leaf-task-desc">{lt.description}</p>
                          )}
                        </div>

                        <button
                          type="button"
                          className="leaf-open-form-btn"
                          onClick={() => onOpenTaskInStudio(lt.id)}
                          title="Apri guida Come Farlo e salva nel Form Progetto"
                        >
                          Guida &amp; Form →
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* RIGHT COLUMN: Note con Tag (conferma manuale per entrare nel Form) + Chat AI Handoff */}
            <div className="focus-col-stack">
              {/* Sezione NOTE con Tag, URL/Pics e Conferma manuale verso Form Progetto */}
              <section className="bento-card calm-section-card">
                <div className="section-card-head">
                  <div>
                    <h3 className="section-card-title">
                      <FileText size={16} style={{ color: '#FACC15' }} /> Note, Idee &amp; Link del Progetto (con Tag)
                    </h3>
                    <p className="section-card-sub">
                      Appunti veloci con tag e URL/Pics: entrano nel Form Progetto <strong>solo se confermati da te</strong>
                    </p>
                  </div>
                  <span className="section-count-pill">{studio.entries.length} salvate</span>
                </div>

                <form className="quick-note-form" onSubmit={handleNoteSubmit}>
                  <div className="quick-note-row">
                    <input
                      type="text"
                      placeholder="Scrivi una nota, idea o cosa da controllare (es. promemoria MCP, modifica widget)..."
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      className="quick-note-input"
                    />
                  </div>
                  <div className="quick-note-meta-row">
                    <select
                      value={noteTag}
                      onChange={(e) => setNoteTag(e.target.value)}
                      className="quick-note-select"
                    >
                      <option value="Architettura & UI">🏷️ Architettura &amp; UI</option>
                      <option value="MCP & AI Workflow">🏷️ MCP &amp; AI Workflow</option>
                      <option value="Database & Storage">🏷️ Database &amp; Storage</option>
                      <option value="Widget & Pics">🏷️ Widget &amp; Pics</option>
                      <option value="Da Verificare">🏷️ Da Verificare</option>
                    </select>
                    <input
                      type="text"
                      placeholder="URL website o riferimento pic opzionale..."
                      value={noteUrl}
                      onChange={(e) => setNoteUrl(e.target.value)}
                      className="quick-note-url"
                    />
                    <button type="submit" className="btn-primary-lime">
                      <Plus size={14} /> Salva Nota
                    </button>
                  </div>
                </form>

                <div className="notes-entries-list">
                  {studio.entries.length === 0 ? (
                    <div className="empty-calm-box">
                      Nessuna nota ancora registrata per {activeProject.name}. Aggiungine una qui sopra!
                    </div>
                  ) : (
                    studio.entries.slice(0, 6).map((entry: StudioEntry) => (
                      <div key={entry.id} className="note-entry-card">
                        <div className="note-entry-top">
                          <span className="note-kind-badge">{entry.kind || 'Nota'}</span>
                          {(entry.tags || ['Progetto']).map((tg, i) => (
                            <span key={i} className="note-tag-pill">
                              #{tg}
                            </span>
                          ))}
                          <span className="note-date-text">
                            {entry.at ? new Date(entry.at).toLocaleDateString('it-IT') : 'Oggi'}
                          </span>
                        </div>
                        <p className="note-entry-text">{entry.text}</p>
                        {entry.url && (
                          <a
                            href={entry.url}
                            target="_blank"
                            rel="noreferrer"
                            className="note-entry-link"
                          >
                            <Link2 size={12} /> {entry.url}
                          </a>
                        )}
                        <div className="note-entry-actions">
                          {entry.confirmedToForm ? (
                            <span className="note-confirmed-chip">
                              <Check size={12} /> Confermata nel Form Progetto
                            </span>
                          ) : (
                            <button
                              type="button"
                              className="btn-confirm-to-form"
                              onClick={() => onConfirmNoteToFormSandbox(activeProject.id, entry.id)}
                            >
                              <CheckCircle2 size={12} /> Conferma e passa nel Form Progetto
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>

              {/* Sezione Upload / Riuso Riassunti Chat AI (Multi-AI Handoff, step 1042!) */}
              <section className="bento-card calm-section-card">
                <div className="section-card-head">
                  <div>
                    <h3 className="section-card-title">
                      <Bot size={16} style={{ color: '#A78BFA' }} /> Riassunti Chat AI &amp; Prompt Handoff
                    </h3>
                    <p className="section-card-sub">
                      Salva i riassunti delle chat lunghe per ricaricarli quando passi a un’altra AI sullo stesso progetto
                    </p>
                  </div>
                  <span className="section-count-pill">{studio.prompts.length} Handoff</span>
                </div>

                <form className="quick-note-form" onSubmit={handleAiHandoffSubmit}>
                  <div className="quick-note-meta-row">
                    <input
                      type="text"
                      placeholder="Titolo sessione (es. 'Decisioni architettura 777')..."
                      value={aiTitle}
                      onChange={(e) => setAiTitle(e.target.value)}
                      className="quick-note-url"
                    />
                    <select
                      value={aiModel}
                      onChange={(e) => setAiModel(e.target.value)}
                      className="quick-note-select"
                    >
                      <option value="Antigravity">🤖 Antigravity</option>
                      <option value="ChatGPT Plus">🤖 ChatGPT Plus</option>
                      <option value="Claude">🤖 Claude</option>
                      <option value="Gemini">🤖 Gemini</option>
                    </select>
                  </div>
                  <div className="quick-note-row">
                    <textarea
                      rows={2}
                      placeholder="Incolla il riassunto della chat o il prompt di ripresa da riutilizzare..."
                      value={aiSummary}
                      onChange={(e) => setAiSummary(e.target.value)}
                      className="quick-note-textarea"
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button type="submit" className="btn-secondary-calm">
                      <MessageSquarePlus size={14} /> Salva Riassunto Chat AI
                    </button>
                  </div>
                </form>

                <div className="handoff-list">
                  {/* Pre-populated Handoff Summary of Conversation 668bf612 */}
                  <div className="handoff-card">
                    <div className="handoff-top">
                      <span className="handoff-ai-tag">🤖 Antigravity · Chat 668bf612</span>
                      <span className="handoff-title">
                        Handoff Website OS Task Management Review → Progetto 777
                      </span>
                    </div>
                    <p className="handoff-text">
                      Radice Obsidian 15px · Ibrido Artone + MagicUI con aree di lettura calme. ORBIT › FORM usa direttamente PROVA (37 nodi). Distinzione tra Projects → TASK (rami finali WBS) e OS / Tasks globale. Prototipo spaziale con Albero Organico e finestre fluttuanti in 777.
                    </p>
                  </div>

                  {studio.prompts.map((pr, idx) => (
                    <div key={pr.id || idx} className="handoff-card">
                      <div className="handoff-top">
                        <span className="handoff-ai-tag">🤖 {pr.aiModel || 'AI Session'}</span>
                        <span className="handoff-title">{pr.title || 'Prompt / Riassunto'}</span>
                      </div>
                      <p className="handoff-text">{pr.text || pr.prompt}</p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          SUB-MODE 2: BACHECA PROGETTI (MAX 3 PROJECTS HORIZONTALLY + 4 VIEW MODES)
          ======================================================== */}
      {subMode === 'bacheca-3col' && (
        <div className="bacheca-3col-wrapper">
          <div className="bacheca-toolbar">
            <div>
              <h2 className="bacheca-title">
                Bacheca Progetti · Max 3 Card Affiancate
              </h2>
              <p className="bacheca-sub">
                Scegli cosa visualizzare dentro ogni card progetto (come richiesto: % &amp; Statistiche, Solo Task, Solo Note o Chat AI Handoff)
              </p>
            </div>

            <div className="segmented-control">
              <button
                type="button"
                className={`seg-btn ${cardDisplayMode === 'stats' ? 'active' : ''}`}
                onClick={() => setCardDisplayMode('stats')}
              >
                📊 % &amp; Statistiche
              </button>
              <button
                type="button"
                className={`seg-btn ${cardDisplayMode === 'tasks' ? 'active' : ''}`}
                onClick={() => setCardDisplayMode('tasks')}
              >
                ✅ Solo Task Finali
              </button>
              <button
                type="button"
                className={`seg-btn ${cardDisplayMode === 'notes' ? 'active' : ''}`}
                onClick={() => setCardDisplayMode('notes')}
              >
                📝 Solo Note
              </button>
              <button
                type="button"
                className={`seg-btn ${cardDisplayMode === 'ai-handoff' ? 'active' : ''}`}
                onClick={() => setCardDisplayMode('ai-handoff')}
              >
                🤖 Chat AI &amp; Prompt
              </button>
            </div>
          </div>

          {/* Strictly max 3 cards per row on desktop: repeat(3, minmax(0, 1fr)) */}
          <div className="bacheca-cards-grid-3">
            {bachecaProjects.map((proj) => {
              const pAccent = getAccentForProject(proj);
              const pTasks = allTasks.filter((t) => t.projectId === proj.id);
              const pRoots = pTasks.filter((t) => t.parentId === null);
              const pDone = pTasks.filter((t) => t.status === 'Completato');
              const pPct = pRoots.length
                ? Math.round(pRoots.reduce((s, r) => s + r.progressPercentage, 0) / pRoots.length)
                : 0;
              const pStudio = studioByProject[proj.id];

              return (
                <article
                  key={proj.id}
                  className={`bacheca-proj-card ${proj.id === activeProject.id ? 'active-proj' : ''}`}
                  style={{ borderTop: `3px solid ${pAccent}` }}
                >
                  <header className="bacheca-card-head">
                    <div>
                      <span
                        className="bacheca-code-pill"
                        style={{ color: pAccent, borderColor: pAccent }}
                      >
                        {getDisplayBadgeForProject(proj)}
                      </span>
                      <h3 className="bacheca-card-name">{proj.name}</h3>
                    </div>
                    <div className="bacheca-card-pct" style={{ color: pAccent }}>
                      {pPct}%
                    </div>
                  </header>

                  <div className="branch-bar-track" style={{ marginBottom: 14 }}>
                    <div
                      className="branch-bar-fill"
                      style={{ width: `${Math.max(5, pPct)}%`, background: pAccent }}
                    />
                  </div>

                  {/* Mode 1: % & Statistiche */}
                  {cardDisplayMode === 'stats' && (
                    <div className="bacheca-card-mode-body">
                      <div className="bacheca-mini-stats-row">
                        <div className="bacheca-mini-stat">
                          <span className="b-stat-num">{pRoots.length}</span>
                          <span className="b-stat-lbl">Sezioni L1</span>
                        </div>
                        <div className="bacheca-mini-stat">
                          <span className="b-stat-num">{pTasks.length}</span>
                          <span className="b-stat-lbl">Nodi WBS</span>
                        </div>
                        <div className="bacheca-mini-stat">
                          <span className="b-stat-num">{pDone.length}</span>
                          <span className="b-stat-lbl">Completati</span>
                        </div>
                      </div>
                      <div className="bacheca-branches-preview">
                        {pRoots.slice(0, 3).map((r) => (
                          <div key={r.id} className="bacheca-branch-row">
                            <span>{r.title}</span>
                            <span>{r.progressPercentage}%</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Mode 2: Solo Task */}
                  {cardDisplayMode === 'tasks' && (
                    <div className="bacheca-card-mode-body">
                      {pTasks.slice(0, 4).map((t) => (
                        <div
                          key={t.id}
                          className="bacheca-task-line"
                          onClick={() => {
                            onSelectProject(proj.id);
                            onOpenTaskInStudio(t.id, proj.id);
                          }}
                        >
                          <span>{t.title}</span>
                          <span className="bacheca-task-st">{t.status}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Mode 3: Solo Note */}
                  {cardDisplayMode === 'notes' && (
                    <div className="bacheca-card-mode-body">
                      {pStudio?.entries?.length ? (
                        pStudio.entries.slice(0, 3).map((e) => (
                          <div key={e.id} className="bacheca-note-line">
                            <span className="note-kind-badge">{e.kind}</span>
                            <p>{e.text}</p>
                          </div>
                        ))
                      ) : (
                        <p className="bacheca-empty-note">
                          {pStudio?.checkpoint || 'Nessuna nota rapida registrata.'}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Mode 4: Chat AI Handoff */}
                  {cardDisplayMode === 'ai-handoff' && (
                    <div className="bacheca-card-mode-body">
                      <div className="bacheca-note-line">
                        <span className="handoff-ai-tag">🤖 Checkpoint AI</span>
                        <p>
                          {pStudio?.checkpoint ||
                            `Pronto per esportare riassunto contesto di ${proj.name} (${pTasks.length} nodi).`}
                        </p>
                      </div>
                    </div>
                  )}

                  <footer className="bacheca-card-footer">
                    <button
                      type="button"
                      className="btn-secondary-calm"
                      onClick={() => {
                        onSelectProject(proj.id);
                        setSubMode('cockpit');
                      }}
                    >
                      Apri Cockpit
                    </button>
                    <button
                      type="button"
                      className="btn-primary-lime"
                      onClick={() => {
                        onSelectProject(proj.id);
                        onOpenTaskInStudio(pRoots[0]?.id || '', proj.id);
                      }}
                    >
                      Studio Rami →
                    </button>
                  </footer>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
