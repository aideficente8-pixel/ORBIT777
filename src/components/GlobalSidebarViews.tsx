import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  Cpu,
  Edit3,
  ExternalLink,
  Eye,
  Folder,
  LayoutGrid,
  List,
  Palette,
  Pin,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import type {
  CatalogResource,
  RealProject,
  RealTask,
  StudioProjectData,
} from '../types';
import { GuardianView777 } from './GuardianView777';
import { ResourceHubRedesign } from './ResourceHubRedesign';
import {
  getAccentForProject,
  getDisplayBadgeForProject,
  RESOURCE_FOLDERS,
} from '../data/orbitCatalog';

type PosCardColor =
  | 'lime'
  | 'violet'
  | 'amber'
  | 'cyan'
  | 'rose'
  | 'emerald'
  | 'blue';

const POS_WIDGET_COLORS: { id: PosCardColor; label: string; hex: string }[] = [
  { id: 'lime', label: 'Lime', hex: '#a3e635' },
  { id: 'violet', label: 'Viola', hex: '#a855f7' },
  { id: 'amber', label: 'Ambra', hex: '#f59e0b' },
  { id: 'cyan', label: 'Ciano', hex: '#38bdf8' },
  { id: 'rose', label: 'Rosa', hex: '#f43f5e' },
  { id: 'emerald', label: 'Smeraldo', hex: '#10b981' },
  { id: 'blue', label: 'Indaco', hex: '#6366f1' },
];

const POS_COLOR_CYCLE: PosCardColor[] = [
  'lime',
  'violet',
  'amber',
  'amber',
  'cyan',
  'rose',
  'emerald',
];

const POS_PILL_TONES = ['violet', 'rose', 'cyan', 'emerald', 'amber'] as const;

interface GlobalSidebarViewsProps {
  section: 'tasks-global' | 'resource-hub' | 'ai-wizard' | 'ai-guardian' | 'mcp-hub';
  projects: RealProject[];
  allTasks: RealTask[];
  catalog: CatalogResource[];
  totalRawResourcesCount: number;
  trashedResourceIds: string[];
  studioByProject?: Record<string, StudioProjectData>;
  revision?: number;
  updatedAt?: string;
  onNavigateSection?: (section: any) => void;
  onToggleTaskDoneSandbox: (taskId: string) => void;
  onToggleChecklistItemSandbox?: (taskId: string, checkId: string) => void;
  onAddChecklistItemSandbox?: (taskId: string, text: string) => void;
  onQuickAddTaskSandbox?: (projectId: string, title: string) => void;
  onOpenBuilder: (parentTask: RealTask | null) => void;
  onOpenTaskInProject: (taskId: string, projectId: string) => void;
  onToggleTrashResourceSandbox: (resourceId: string) => void;
}

export const GlobalSidebarViews: React.FC<GlobalSidebarViewsProps> = ({
  section,
  projects,
  allTasks,
  catalog,
  totalRawResourcesCount,
  trashedResourceIds,
  studioByProject,
  revision,
  updatedAt,
  onNavigateSection,
  onToggleTaskDoneSandbox,
  onToggleChecklistItemSandbox,
  onAddChecklistItemSandbox,
  onQuickAddTaskSandbox,
  onOpenBuilder,
  onOpenTaskInProject,
  onToggleTrashResourceSandbox,
}) => {
  // 3. Global Tasks state (Personal OS / Tasks Operational Deck)
  const [selectedProjFilter, setSelectedProjFilter] = useState<string>('all');
  const [statusTab, setStatusTab] = useState<'all' | 'inbox' | 'progress' | 'done'>('all');
  const [tasksLayoutMode, setTasksLayoutMode] = useState<'bento' | 'lista'>('bento');
  const [taskSearch, setTaskSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<'all' | 'leaves' | 'roots'>('leaves');
  const [taskColors, setTaskColors] = useState<Record<string, PosCardColor>>({});
  const [openColorId, setOpenColorId] = useState<string | null>(null);
  const [checkDraftByTask, setCheckDraftByTask] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!openColorId) return;
    const onDocClick = () => setOpenColorId(null);
    window.addEventListener('click', onDocClick);
    return () => window.removeEventListener('click', onDocClick);
  }, [openColorId]);

  // 4. Resource Hub state
  const [rhSpace, setRhSpace] = useState<string>('bento-home');
  const [rhSearch, setRhSearch] = useState('');
  const [aiAgentSearch, setAiAgentSearch] = useState('');
  const [livePreviewRes, setLivePreviewRes] = useState<CatalogResource | null>(null);

  const projectById = useMemo(
    () => new Map(projects.map((p) => [p.id, p])),
    [projects]
  );

  const parentIds = useMemo(
    () => new Set(allTasks.map((t) => t.parentId).filter(Boolean)),
    [allTasks]
  );

  const filteredGlobalTasks = useMemo(() => {
    let list = allTasks;
    if (selectedProjFilter !== 'all') {
      list = list.filter((t) => t.projectId === selectedProjFilter);
    }
    if (levelFilter === 'leaves') {
      list = list.filter((t) => !parentIds.has(t.id));
    } else if (levelFilter === 'roots') {
      list = list.filter((t) => t.parentId === null);
    }
    if (statusTab === 'done') {
      list = list.filter((t) => t.status === 'Completato');
    } else if (statusTab === 'progress') {
      list = list.filter((t) => t.status === 'In corso');
    } else if (statusTab === 'inbox') {
      list = list.filter((t) => t.status === 'Da iniziare');
    }
    if (taskSearch.trim()) {
      const q = taskSearch.toLowerCase();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.wbsCode.toLowerCase().includes(q)
      );
    }
    return list;
  }, [allTasks, selectedProjFilter, levelFilter, parentIds, statusTab, taskSearch]);

  const todoCount = allTasks.filter((t) => t.status === 'Da iniziare').length;
  const inProgressCount = allTasks.filter((t) => t.status === 'In corso').length;
  const doneCount = allTasks.filter((t) => t.status === 'Completato').length;
  const globalPct = allTasks.length
    ? Math.round((doneCount / allTasks.length) * 100)
    : 0;

  const trashedSet = useMemo(() => new Set(trashedResourceIds), [trashedResourceIds]);
  const activeCatalog = useMemo(
    () => catalog.filter((r) => !trashedSet.has(r.id)),
    [catalog, trashedSet]
  );
  const trashedCatalog = useMemo(
    () => catalog.filter((r) => trashedSet.has(r.id)),
    [catalog, trashedSet]
  );

  const personalDesignItems = useMemo(
    () => activeCatalog.filter((r) => r.folderId === 'personal-design'),
    [activeCatalog]
  );
  const esteticaItems = useMemo(
    () => activeCatalog.filter((r) => r.folderId === 'estetica-ui'),
    [activeCatalog]
  );
  const aiItems = useMemo(
    () => activeCatalog.filter((r) => r.folderId === 'ai-agents-mcp'),
    [activeCatalog]
  );
  const githubItems = useMemo(
    () => activeCatalog.filter((r) => r.folderId === 'github-repo'),
    [activeCatalog]
  );

  // ========================================================
  // 3 · TASKS GLOBALE (Personal OS / Tasks Operational Deck)
  // ========================================================
  if (section === 'tasks-global') {
    const gaugeRadius = 40;
    const gaugeCirc = 2 * Math.PI * gaugeRadius;
    const gaugeOffset = gaugeCirc * (1 - globalPct / 100);
    const codaTasks = allTasks.filter((t) => t.status !== 'Completato').slice(0, 4);
    const codaList = codaTasks.length ? codaTasks : allTasks.slice(0, 4);

    return (
      <div className="pos-page-scroll">
        <div className="pos-bento-page">
          {/* 1. TOP UNIFIED COMPACT COMMAND BAR */}
          <header className="pos-page-head">
            <div className="pos-head-title-wrap">
              <span className="pos-bento-eyebrow lime">
                OPERATIONAL DECK · TASK HUB
              </span>
              <h1 className="pos-page-title">INBOX &amp; TODOS</h1>
            </div>

            <div className="pos-head-search-wrap">
              <input
                type="search"
                value={taskSearch}
                onChange={(e) => setTaskSearch(e.target.value)}
                placeholder="Cerca attività o note..."
                className="pos-search-input"
              />
            </div>

            <div
              className="pos-filter-pills"
              role="tablist"
              aria-label="Filtro per stato"
            >
              <button
                type="button"
                className={`pos-filter-pill ${statusTab === 'all' ? 'is-active' : ''}`}
                onClick={() => setStatusTab('all')}
              >
                Tutte ({allTasks.length})
              </button>
              <button
                type="button"
                className={`pos-filter-pill ${statusTab === 'inbox' ? 'is-active' : ''}`}
                onClick={() => setStatusTab('inbox')}
              >
                Inbox ({todoCount})
              </button>
              <button
                type="button"
                className={`pos-filter-pill ${statusTab === 'progress' ? 'is-active' : ''}`}
                onClick={() => setStatusTab('progress')}
              >
                In corso ({inProgressCount})
              </button>
              <button
                type="button"
                className={`pos-filter-pill ${statusTab === 'done' ? 'is-active' : ''}`}
                onClick={() => setStatusTab('done')}
              >
                Fatte ({doneCount})
              </button>
            </div>

            <div className="pos-page-head-actions">
              <div className="pos-mini-toggle-group">
                <button
                  type="button"
                  className={`pos-filter-pill ${tasksLayoutMode === 'bento' ? 'is-active' : ''}`}
                  onClick={() => setTasksLayoutMode('bento')}
                  title="Vista Bento Card (Personal OS)"
                >
                  <LayoutGrid size={12} /> Card
                </button>
                <button
                  type="button"
                  className={`pos-filter-pill ${tasksLayoutMode === 'lista' ? 'is-active' : ''}`}
                  onClick={() => setTasksLayoutMode('lista')}
                  title="Vista Tabella Lista"
                >
                  <List size={12} /> Lista
                </button>
              </div>
              <button
                type="button"
                className="pos-new-task-btn"
                onClick={() => onOpenBuilder(null)}
              >
                <Plus size={13} /> Nuova Attività
              </button>
            </div>
          </header>

          {/* Compact Secondary Filter Bar (Project & Level) */}
          <div className="pos-subfilter-strip">
            <div className="pos-subfilter-group">
              <span className="pos-bento-eyebrow muted">PROGETTO</span>
              <button
                type="button"
                className={`pos-filter-pill ${selectedProjFilter === 'all' ? 'is-active' : ''}`}
                onClick={() => setSelectedProjFilter('all')}
              >
                Tutti ({projects.length})
              </button>
              {projects.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`pos-filter-pill ${selectedProjFilter === p.id ? 'is-active' : ''}`}
                  onClick={() => setSelectedProjFilter(p.id)}
                >
                  {p.name}
                </button>
              ))}
            </div>

            <div className="pos-subfilter-group">
              <span className="pos-bento-eyebrow muted">LIVELLO</span>
              {(
                [
                  ['leaves', 'Task Finali'],
                  ['roots', 'Sezioni'],
                  ['all', 'Tutti i Nodi'],
                ] as const
              ).map(([lvl, label]) => (
                <button
                  key={lvl}
                  type="button"
                  className={`pos-filter-pill ${levelFilter === lvl ? 'is-active' : ''}`}
                  onClick={() => setLevelFilter(lvl)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* 2. 2-COLUMN SPLIT LAYOUT (Bento Task Grid + Sticky Panoramica & Focus) */}
          <div className="pos-split-layout">
            <main className="pos-split-main">
              {filteredGlobalTasks.length === 0 ? (
                <div className="pos-empty-board">
                  <CheckCircle2 size={26} style={{ color: '#10b981' }} />
                  <strong>Nessuna attività in questa vista</strong>
                  <p>
                    Cambia filtro oppure clicca su <strong>+ Nuova Attività</strong> per aggiungere un ramo operativo.
                  </p>
                </div>
              ) : tasksLayoutMode === 'bento' ? (
                <div className="pos-widget-grid">
                  {filteredGlobalTasks.slice(0, 24).map((t, idx) => {
                    const proj = projectById.get(t.projectId) || projects[0];
                    const isDone = t.status === 'Completato';
                    const cardColor =
                      taskColors[t.id] ||
                      POS_COLOR_CYCLE[idx % POS_COLOR_CYCLE.length];
                    const colorMeta =
                      POS_WIDGET_COLORS.find((c) => c.id === cardColor) ||
                      POS_WIDGET_COLORS[0];
                    const chkDone = t.checklist.filter((c) => c.done).length;
                    const chkTotal = t.checklist.length;
                    const draft = checkDraftByTask[t.id] || '';
                    const pillTone =
                      POS_PILL_TONES[idx % POS_PILL_TONES.length];

                    return (
                      <article
                        key={t.id}
                        className={`pos-task-widget color-${cardColor} ${
                          isDone ? 'is-done' : ''
                        }`}
                      >
                        <div className="pos-widget-head">
                          <button
                            type="button"
                            className="pos-widget-check-btn"
                            onClick={() => onToggleTaskDoneSandbox(t.id)}
                            title={isDone ? 'Riapri attività' : 'Segna completata'}
                          >
                            <span
                              className={`pos-custom-box ${
                                isDone ? 'is-checked' : ''
                              }`}
                            >
                              {isDone && <Check size={10} strokeWidth={3} />}
                            </span>
                          </button>

                          <div className="pos-widget-badges">
                            <span
                              className={`pos-badge ${
                                t.priority === 'Alta' || t.priority === 'Critica'
                                  ? 'priority-high'
                                  : 'priority-medium'
                              }`}
                            >
                              {t.priority}
                            </span>
                            <button
                              type="button"
                              className={`pos-badge ${
                                isDone
                                  ? 'status-completed'
                                  : t.status === 'In corso'
                                  ? 'status-today'
                                  : 'status-scheduled'
                              } is-clickable`}
                              onClick={() => onToggleTaskDoneSandbox(t.id)}
                            >
                              {isDone ? 'Completato' : t.status}
                            </button>
                          </div>

                          <div className="pos-widget-head-actions">
                            <div className="pos-color-picker-wrap">
                              <button
                                type="button"
                                className="pos-color-trigger-btn"
                                title={`Colore: ${colorMeta.label}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenColorId(
                                    openColorId === t.id ? null : t.id
                                  );
                                }}
                              >
                                <span
                                  className="pos-color-dot-indicator"
                                  style={{ background: colorMeta.hex }}
                                />
                                <Palette size={10} />
                              </button>
                              {openColorId === t.id && (
                                <div
                                  className="pos-color-popover"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {POS_WIDGET_COLORS.map((c) => (
                                    <button
                                      key={c.id}
                                      type="button"
                                      className={`pos-color-choice-btn ${
                                        cardColor === c.id ? 'is-selected' : ''
                                      }`}
                                      style={{ background: c.hex }}
                                      title={c.label}
                                      onClick={() => {
                                        setTaskColors((prev) => ({
                                          ...prev,
                                          [t.id]: c.id,
                                        }));
                                        setOpenColorId(null);
                                      }}
                                    />
                                  ))}
                                </div>
                              )}
                            </div>
                            <button
                              type="button"
                              title="Apri nel progetto"
                              onClick={() =>
                                onOpenTaskInProject(t.id, t.projectId)
                              }
                            >
                              <Edit3 size={11} />
                            </button>
                          </div>
                        </div>

                        <div className="pos-widget-body">
                          <span className="pos-quadrant-tag">
                            {proj ? getDisplayBadgeForProject(proj) : 'ORBIT'} · WBS{' '}
                            {t.wbsCode}
                          </span>
                          <h3
                            className="pos-widget-title"
                            onClick={() =>
                              onOpenTaskInProject(t.id, t.projectId)
                            }
                          >
                            {t.title}
                          </h3>
                          {t.dueDate && (
                            <div className="pos-widget-meta-row">
                              <span className="pos-badge date">
                                <Calendar size={10} /> {t.dueDate}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="pos-quadrant-catalog">
                          <div className="pos-q-pills-bar">
                            <div className="pos-q-pills-list">
                              <span
                                className={`pos-q-pill-btn tone-${pillTone} is-active`}
                              >
                                <span>{t.category || 'CHECKLIST'}</span>
                                <span className="pos-q-pill-badge">
                                  {chkDone}/{chkTotal}
                                </span>
                              </span>
                              <span className="pos-q-pill-btn tone-cyan">
                                <span>{t.progressPercentage}%</span>
                              </span>
                            </div>
                            <span className="pos-q-total-badge">
                              {chkDone}/{chkTotal}
                            </span>
                          </div>

                          <div className="pos-q-items-panel">
                            <div className="pos-q-category-header">
                              <span className="pos-q-cat-label">
                                ELEMENTI: <strong>Sottopassaggi</strong>
                              </span>
                              <span className="pos-q-cat-count">
                                {chkDone}/{chkTotal} completati
                              </span>
                            </div>

                            {t.checklist.length > 0 ? (
                              <div className="pos-q-items-stack">
                                {t.checklist.slice(0, 4).map((chk) => (
                                  <div
                                    key={chk.id}
                                    className={`pos-q-item-card ${
                                      chk.done ? 'is-done' : ''
                                    }`}
                                  >
                                    <div className="pos-q-item-left">
                                      <button
                                        type="button"
                                        className="pos-q-check-btn"
                                        onClick={() =>
                                          onToggleChecklistItemSandbox?.(
                                            t.id,
                                            chk.id
                                          )
                                        }
                                      >
                                        <span
                                          className={`pos-q-custom-box ${
                                            chk.done ? 'is-checked' : ''
                                          }`}
                                        >
                                          {chk.done && (
                                            <Check size={9} strokeWidth={3} />
                                          )}
                                        </span>
                                      </button>
                                      <span
                                        className="pos-q-item-text"
                                        title={chk.text}
                                      >
                                        {chk.text}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="pos-q-items-empty">
                                Nessun sottopassaggio. Aggiungi una voce qui sotto.
                              </div>
                            )}

                            {onAddChecklistItemSandbox && (
                              <form
                                className="pos-q-add-main-row"
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  const trimmed = draft.trim();
                                  if (!trimmed) return;
                                  onAddChecklistItemSandbox(t.id, trimmed);
                                  setCheckDraftByTask((prev) => ({
                                    ...prev,
                                    [t.id]: '',
                                  }));
                                }}
                              >
                                <input
                                  type="text"
                                  className="pos-q-item-input"
                                  placeholder="+ Voce checklist..."
                                  value={draft}
                                  onChange={(e) =>
                                    setCheckDraftByTask((prev) => ({
                                      ...prev,
                                      [t.id]: e.target.value,
                                    }))
                                  }
                                />
                                <button
                                  type="submit"
                                  className="pos-q-item-submit-btn"
                                  disabled={!draft.trim()}
                                >
                                  + Aggiungi
                                </button>
                              </form>
                            )}
                          </div>
                        </div>

                        <footer className="pos-widget-footer">
                          <button
                            type="button"
                            className="pos-widget-step-btn"
                            onClick={() => onToggleTaskDoneSandbox(t.id)}
                          >
                            <Zap size={11} />
                            {isDone ? 'Riapri' : 'Completa'}
                          </button>
                          <button
                            type="button"
                            className="pos-widget-step-btn is-open"
                            onClick={() =>
                              onOpenTaskInProject(t.id, t.projectId)
                            }
                          >
                            Apri ↗
                          </button>
                        </footer>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="bento-card calm-section-card">
                  <table className="work-table">
                    <thead>
                      <tr>
                        <th>Attività</th>
                        <th>Progetto</th>
                        <th>Priorità</th>
                        <th>Stato</th>
                        <th>Checklist</th>
                        <th>%</th>
                        <th>Azioni</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredGlobalTasks.map((t) => {
                        const proj = projectById.get(t.projectId) || projects[0];
                        const isDone = t.status === 'Completato';
                        return (
                          <tr key={t.id}>
                            <td>
                              <div style={{ fontWeight: 700 }}>{t.title}</div>
                              {t.description && (
                                <div
                                  style={{
                                    fontSize: 12,
                                    color: 'var(--text-muted)',
                                    maxWidth: 420,
                                  }}
                                >
                                  {t.description}
                                </div>
                              )}
                            </td>
                            <td>
                              <span className="win-code-tag">
                                {getDisplayBadgeForProject(proj)}
                              </span>
                            </td>
                            <td>
                              <span className="os-prio-tag">{t.priority}</span>
                            </td>
                            <td>
                              <button
                                type="button"
                                className="btn-mini-outline"
                                onClick={() => onToggleTaskDoneSandbox(t.id)}
                              >
                                {isDone ? '✓ Completato' : t.status}
                              </button>
                            </td>
                            <td style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                              {t.checklist.filter((c) => c.done).length}/
                              {t.checklist.length}
                            </td>
                            <td>
                              <strong>{t.progressPercentage}%</strong>
                            </td>
                            <td>
                              <button
                                type="button"
                                className="btn-mini-outline"
                                onClick={() => onOpenTaskInProject(t.id, t.projectId)}
                              >
                                <Edit3 size={12} /> Apri
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </main>

            {/* RIGHT STICKY SIDEBAR: PANORAMICA & FOCUS */}
            <aside className="pos-split-sidebar" aria-label="Panoramica e Focus">
              <div className="pos-focus-card">
                <div className="pos-focus-head">
                  <h3>PANORAMICA &amp; FOCUS</h3>
                </div>

                <div className="pos-gauge-wrap">
                  <svg className="pos-gauge-svg" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r={gaugeRadius}
                      className="pos-gauge-bg"
                      strokeWidth="8"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r={gaugeRadius}
                      className="pos-gauge-fill"
                      strokeWidth="8"
                      strokeDasharray={gaugeCirc}
                      strokeDashoffset={gaugeOffset}
                      strokeLinecap="round"
                      transform="rotate(-90 50 50)"
                    />
                  </svg>
                  <div className="pos-gauge-center">
                    <span className="pos-gauge-num">{globalPct}%</span>
                    <span className="pos-gauge-sub">COMPLETATO</span>
                  </div>
                </div>

                <div className="pos-focus-counts">
                  <button
                    type="button"
                    className={`pos-count-btn ${
                      statusTab === 'inbox' ? 'is-active' : ''
                    }`}
                    onClick={() =>
                      setStatusTab((s) => (s === 'inbox' ? 'all' : 'inbox'))
                    }
                  >
                    <strong>{todoCount}</strong>
                    <span>Inbox</span>
                  </button>
                  <button
                    type="button"
                    className={`pos-count-btn ${
                      statusTab === 'progress' ? 'is-active' : ''
                    }`}
                    onClick={() =>
                      setStatusTab((s) =>
                        s === 'progress' ? 'all' : 'progress'
                      )
                    }
                  >
                    <strong>{inProgressCount}</strong>
                    <span>In Corso</span>
                  </button>
                  <button
                    type="button"
                    className={`pos-count-btn ${
                      statusTab === 'done' ? 'is-active' : ''
                    }`}
                    onClick={() =>
                      setStatusTab((s) => (s === 'done' ? 'all' : 'done'))
                    }
                  >
                    <strong>{doneCount}</strong>
                    <span>Fatte</span>
                  </button>
                </div>

                <div className="pos-focus-coda">
                  <div className="pos-focus-coda-head">
                    <h4>Coda Operativa</h4>
                    <div className="pos-coda-head-actions">
                      <button
                        type="button"
                        className="pos-coda-tool-btn"
                        onClick={() => setStatusTab('all')}
                        title="Mostra tutte"
                      >
                        <RotateCcw size={10} />
                      </button>
                      <button
                        type="button"
                        className="pos-coda-tool-btn is-add"
                        onClick={() => {
                          if (onQuickAddTaskSandbox && projects[0]) {
                            onOpenBuilder(null);
                          } else {
                            onOpenBuilder(null);
                          }
                        }}
                        title="Nuova attività"
                      >
                        <Plus size={10} />
                      </button>
                    </div>
                  </div>

                  <div className="pos-coda-actions-list">
                    {codaList.map((task, idx) => (
                      <div
                        key={task.id}
                        className={`pos-coda-action-row ${
                          idx === 0 ? 'pill-primary' : ''
                        }`}
                      >
                        <button
                          type="button"
                          className="pos-coda-action-pill"
                          onClick={() =>
                            onOpenTaskInProject(task.id, task.projectId)
                          }
                          title={task.title}
                        >
                          <span className="pos-coda-plus">+</span>
                          <span className="pos-coda-title">{task.title}</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="pos-sidebar-add-btn"
                onClick={() => onOpenBuilder(null)}
              >
                <Plus size={15} /> Nuova Attività
              </button>
            </aside>
          </div>
        </div>
      </div>
    );
  }

  // ========================================================
  // 4 · RESOURCE HUB (Raindrop Pro Gallery + Project Folder Schema)
  // ========================================================
  if (section === 'resource-hub') {
    return (
      <ResourceHubRedesign
        projects={projects}
        catalog={catalog}
        totalRawResourcesCount={totalRawResourcesCount}
        trashedResourceIds={trashedResourceIds}
        onToggleTrashResourceSandbox={onToggleTrashResourceSandbox}
      />
    );
  }

  // ========================================================
  // 5 · AI WIZARD (Voce aggiunta, in attesa di decisioni)
  // ========================================================
  if (section === 'ai-wizard') {
    return (
      <div className="gview-scroll">
        <div className="bento-card calm-section-card" style={{ maxWidth: 760, margin: '40px auto', textAlign: 'center', padding: 36 }}>
          <Sparkles size={34} style={{ color: 'var(--accent-primary)', margin: '0 auto' }} />
          <span className="kpi-eyebrow" style={{ color: 'var(--accent-primary)' }}>
            5 · AI WIZARD
          </span>
          <h2 style={{ fontSize: 22, fontWeight: 800 }}>
            AI Wizard — Sezione Predisposta nella Sidebar
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 15 }}>
            Come richiesto, la voce <strong>AI Wizard</strong> è stata inserita al punto 5 della Sidebar di ORBIT 777 senza implementazioni forzate: il funzionamento e l’interfaccia definitiva verranno decisi insieme.
          </p>
        </div>
      </div>
    );
  }

  // ========================================================
  // 6 · AI GUARDIAN (Real Deterministic Telemetry Engine & Audit)
  // ========================================================
  if (section === 'ai-guardian') {
    return (
      <GuardianView777
        projects={projects}
        tasks={allTasks}
        catalog={catalog}
        studioByProject={studioByProject || {}}
        revision={revision || 10}
        updatedAt={updatedAt}
        onSelectProject={(pid) => onOpenTaskInProject('', pid)}
        onNavigateSection={onNavigateSection}
      />
    );
  }

  // ========================================================
  // 7 · MCP HUB (Immagine 15 — Riferimento visivo Orbit normale)
  // ========================================================
  return (
    <div className="gview-scroll">
      <div className="os-distinction-strip" style={{ borderRadius: 12 }}>
        <span className="distinction-badge">7 · MCP HUB</span>
        <span style={{ marginLeft: 10 }}>
          Funzionamento come su Orbit normale — vista di riferimento visiva (design definitivo ancora da decidere).
        </span>
      </div>

      <div className="work-kpis-row">
        <div className="bento-card">
          <span className="kpi-eyebrow">Connessioni verificate</span>
          <div className="kpi-big-num">6 su 17 censite</div>
          <span className="eco-pill-live">● HTTP Locale OK</span>
        </div>
        <div className="bento-card">
          <span className="kpi-eyebrow">Server MCP Locale</span>
          <div className="kpi-big-num">15 tool stdio</div>
          <span className="eco-pill-live">● orbit-mcp v1.0.0</span>
        </div>
        <div className="bento-card">
          <span className="kpi-eyebrow">Esterni &amp; Catalogo</span>
          <div className="kpi-big-num">316 voci</div>
          <span className="kpi-sub-hint">9 MCP · 183 Skill</span>
        </div>
        <div className="bento-card">
          <span className="kpi-eyebrow">Bridge ORBIT 777</span>
          <div className="kpi-big-num">:5777</div>
          <span className="eco-pill-live">● Read-Only Attivo</span>
        </div>
      </div>

      <div className="work-main-split">
        <div className="bento-card calm-section-card">
          <span className="kpi-eyebrow" style={{ color: 'var(--accent-primary)' }}>
            SEPARAZIONE REALE STATI CONNESSIONE
          </span>
          <h3 className="section-card-title">Server, Bridge &amp; Stati di connessione</h3>
          <table className="work-table">
            <thead>
              <tr>
                <th>Stato</th>
                <th>Server / Connessione</th>
                <th>Trasporto / Endpoint</th>
                <th>Stato Rilevato</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><span className="eco-pill-live">● Connesso</span></td>
                <td><strong>ORBIT 777 Read-Only Bridge</strong></td>
                <td><code>/api/orbit-777/snapshot</code></td>
                <td>Lettura sicura da shared-workspace-v1</td>
              </tr>
              <tr>
                <td><span className="eco-pill-live">● Connesso</span></td>
                <td><strong>Personal Design Static Bridge</strong></td>
                <td><code>/personal-design/*</code></td>
                <td>Componenti HD standalone attivi</td>
              </tr>
              <tr>
                <td><span className="eco-pill-live">● Disponibile</span></td>
                <td><strong>Skill Archify / COSS / Magic UI</strong></td>
                <td>Antigravity Skills</td>
                <td>Pronte nel promemoria avvio task</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="bento-card calm-section-card">
          <span className="kpi-eyebrow" style={{ color: 'var(--accent-primary)' }}>
            SERVER MCP STDIO
          </span>
          <h3 className="section-card-title">Orbit Local MCP Server (orbit-mcp)</h3>
          <pre
            style={{
              background: 'var(--bg-input)',
              padding: 12,
              borderRadius: 10,
              fontSize: 12,
              overflowX: 'auto',
              fontFamily: 'IBM Plex Mono, monospace',
            }}
          >
{`{
  "mcpServers": {
    "orbit-777": {
      "endpoint": "http://127.0.0.1:5777/api/orbit-777/snapshot",
      "mode": "read-only"
    }
  }
}`}
          </pre>
        </div>
      </div>
    </div>
  );
};
