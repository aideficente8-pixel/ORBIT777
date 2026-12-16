import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  Clock,
  Clock3,
  ExternalLink,
  FolderTree,
  GitBranch,
  HeartPulse,
  Plus,
  Target,
  Zap,
} from 'lucide-react';
import type {
  CatalogResource,
  RealProject,
  RealTask,
} from '../types';
import {
  getAccentForProject,
  getDisplayBadgeForProject,
  suggestResourcesForQuery,
} from '../data/orbitCatalog';

interface OsComparisonViewsProps {
  mode: 'os-tasks' | 'os-work';
  projects: RealProject[];
  allTasks: RealTask[];
  catalog: CatalogResource[];
  activeProjectId: string;
  taskLaneOverrides: Record<string, 'inbox' | 'today' | 'upcoming' | 'completed'>;
  onSetTaskLaneSandbox: (
    taskId: string,
    lane: 'inbox' | 'today' | 'upcoming' | 'completed'
  ) => void;
  onToggleTaskDoneSandbox: (taskId: string) => void;
  onToggleChecklistItemSandbox: (taskId: string, checkId: string) => void;
  onAddChecklistItemSandbox: (taskId: string, text: string) => void;
  onQuickAddTaskSandbox: (projectId: string, title: string) => void;
  onOpenTaskInStudio: (taskId: string, projectId: string) => void;
}

interface DayPipelineItem {
  date: string;
  dayShort: string;
  dayNum: string;
  isToday: boolean;
  projectCode: string;
  projectColor: string;
  activity: string;
  hours: number;
  status: 'Confermato' | 'In corso' | 'Programmato' | 'Buffer';
}

export const OsComparisonViews: React.FC<OsComparisonViewsProps> = ({
  mode,
  projects,
  allTasks,
  catalog,
  activeProjectId,
  taskLaneOverrides,
  onSetTaskLaneSandbox,
  onToggleTaskDoneSandbox,
  onToggleChecklistItemSandbox,
  onAddChecklistItemSandbox,
  onQuickAddTaskSandbox,
  onOpenTaskInStudio,
}) => {
  // Primary projects first
  const orderedProjects = useMemo(() => {
    const order = ['ORBIT', 'FORMA', 'POSB', 'PROVAF'];
    return [...projects].sort((a, b) => {
      const ia = order.indexOf(a.code);
      const ib = order.indexOf(b.code);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [projects]);

  const projectById = useMemo(
    () => new Map(projects.map((p) => [p.id, p])),
    [projects]
  );

  // Leaf tasks or actionable branches for OS / Tasks
  const actionableTasks = useMemo(() => {
    const parentIds = new Set(allTasks.map((t) => t.parentId).filter(Boolean));
    // Prefer leaf tasks or tasks with descriptions/checklists
    return allTasks.filter(
      (t) => !parentIds.has(t.id) || t.checklist.length > 0 || t.status === 'In corso'
    );
  }, [allTasks]);

  const getLaneForTask = (
    task: RealTask,
    idx: number
  ): 'inbox' | 'today' | 'upcoming' | 'completed' => {
    if (taskLaneOverrides[task.id]) return taskLaneOverrides[task.id];
    // Distribute across Inbox, Today, Upcoming, and Completed so the 3-column board is always rich
    if (idx % 4 === 0) return 'today';
    if (idx % 4 === 1) return 'inbox';
    if (idx % 4 === 2) return 'upcoming';
    return 'completed';
  };

  // OS / Tasks state
  const [selectedQuadrant, setSelectedQuadrant] = useState<string>('all');
  const [tasksSubView, setTasksSubView] = useState<'board' | 'quadrant' | 'archive'>('board');
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');
  const [quickInput, setQuickInput] = useState('');
  const [quickProjectId, setQuickProjectId] = useState<string>(activeProjectId);
  const [newSubtaskInput, setNewSubtaskInput] = useState('');

  const filteredTasks = useMemo(() => {
    if (selectedQuadrant === 'all') return actionableTasks;
    return actionableTasks.filter((t) => t.projectId === selectedQuadrant);
  }, [actionableTasks, selectedQuadrant]);

  const inboxTasks = useMemo(
    () => filteredTasks.filter((t, i) => getLaneForTask(t, i) === 'inbox').slice(0, 14),
    [filteredTasks, taskLaneOverrides]
  );
  const todayTasks = useMemo(
    () => filteredTasks.filter((t, i) => getLaneForTask(t, i) === 'today').slice(0, 14),
    [filteredTasks, taskLaneOverrides]
  );
  const upcomingTasks = useMemo(
    () => filteredTasks.filter((t, i) => getLaneForTask(t, i) === 'upcoming').slice(0, 14),
    [filteredTasks, taskLaneOverrides]
  );
  const completedTasks = useMemo(
    () => filteredTasks.filter((t, i) => getLaneForTask(t, i) === 'completed'),
    [filteredTasks, taskLaneOverrides]
  );

  const selectedTask = useMemo(() => {
    const found = filteredTasks.find((t) => t.id === selectedTaskId);
    return found || todayTasks[0] || inboxTasks[0] || filteredTasks[0] || null;
  }, [filteredTasks, selectedTaskId, todayTasks, inboxTasks]);

  const selectedTaskResources = useMemo(() => {
    if (!selectedTask) return [];
    const byId = new Map(catalog.map((r) => [r.id, r]));
    const explicit = (selectedTask.formResourceIds || [])
      .map((id) => byId.get(id))
      .filter((r): r is CatalogResource => Boolean(r));
    if (explicit.length > 0) return explicit;
    return suggestResourcesForQuery(selectedTask.title, catalog).slice(0, 3);
  }, [selectedTask, catalog]);

  // OS / Work state (derived from real root branches across ORBIT, FORMA, POSB, PROVA!)
  const [workSection, setWorkSection] = useState<'phases' | 'hours' | 'milestones' | 'stats'>('phases');
  const [selectedPhaseId, setSelectedPhaseId] = useState<string>('');
  const [selectedDayDate, setSelectedDayDate] = useState<string>('2026-11-20');

  const workPhases = useMemo(() => {
    const primaryOrder = ['ORBIT', 'FORMA', 'POSB', 'PROVAF'];
    const roots = allTasks
      .filter((t) => t.parentId === null)
      .sort((a, b) => {
        if (a.projectId === activeProjectId && b.projectId !== activeProjectId) return -1;
        if (b.projectId === activeProjectId && a.projectId !== activeProjectId) return 1;
        const pa = projectById.get(a.projectId)?.code || '';
        const pb = projectById.get(b.projectId)?.code || '';
        const ia = primaryOrder.indexOf(pa);
        const ib = primaryOrder.indexOf(pb);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return 0;
      });
    return roots.slice(0, 12).map((r, idx) => {
      const proj = projectById.get(r.projectId) || orderedProjects[0];
      const childCount = allTasks.filter((t) => t.parentId === r.id).length || 1;
      const plannedHours = Math.max(8, childCount * 6);
      const loggedHours = Math.round((plannedHours * r.progressPercentage) / 100);
      const milestoneDay = 20 + (idx % 9);
      return {
        task: r,
        project: proj,
        plannedHours,
        loggedHours,
        childCount,
        milestoneDate: `${milestoneDay} Nov`,
      };
    });
  }, [allTasks, projectById, orderedProjects]);

  const selectedPhase = useMemo(
    () =>
      workPhases.find((p) => p.task.id === selectedPhaseId) ||
      workPhases.find((p) => p.task.status === 'In corso') ||
      workPhases[0],
    [workPhases, selectedPhaseId]
  );

  const next7Days: DayPipelineItem[] = useMemo(
    () => [
      {
        date: '2026-11-18',
        dayShort: 'MER',
        dayNum: '18',
        isToday: false,
        projectCode: 'ORBIT',
        projectColor: '#38BDF8',
        activity: 'Radice Obsidian 15px & ORBIT › FORM su PROVA',
        hours: 6,
        status: 'Confermato',
      },
      {
        date: '2026-11-19',
        dayShort: 'GIO',
        dayNum: '19',
        isToday: false,
        projectCode: 'POSB',
        projectColor: '#A78BFA',
        activity: 'Confronto Layouts OS / Tasks & OS / Work',
        hours: 6,
        status: 'Confermato',
      },
      {
        date: '2026-11-20',
        dayShort: 'VEN',
        dayNum: '20',
        isToday: true,
        projectCode: 'ORBIT',
        projectColor: '#38BDF8',
        activity: 'Progetto 777 · Slice Spaziale + Studio Rami Read-Only',
        hours: 7,
        status: 'In corso',
      },
      {
        date: '2026-11-21',
        dayShort: 'SAB',
        dayNum: '21',
        isToday: false,
        projectCode: 'FORMA',
        projectColor: '#D4FF33',
        activity: 'Collaudo finale in Opera con dati reali',
        hours: 5,
        status: 'Programmato',
      },
      {
        date: '2026-11-22',
        dayShort: 'DOM',
        dayNum: '22',
        isToday: false,
        projectCode: 'PROVA',
        projectColor: '#34D399',
        activity: 'Arricchimento Guide 2.1 Storage & 3 Automazioni',
        hours: 4,
        status: 'Programmato',
      },
      {
        date: '2026-11-23',
        dayShort: 'LUN',
        dayNum: '23',
        isToday: false,
        projectCode: 'ORBIT',
        projectColor: '#38BDF8',
        activity: 'Verifica Architettura & Bridge Scrittura Guardian',
        hours: 6,
        status: 'Programmato',
      },
      {
        date: '2026-11-24',
        dayShort: 'MAR',
        dayNum: '24',
        isToday: false,
        projectCode: 'POSB',
        projectColor: '#A78BFA',
        activity: 'Buffer Settimanale & Suite Test E2E',
        hours: 3,
        status: 'Buffer',
      },
    ],
    []
  );

  const totalPlannedHours = workPhases.reduce((s, p) => s + p.plannedHours, 0);
  const totalLoggedHours = workPhases.reduce((s, p) => s + p.loggedHours, 0);
  const globalAvgPct = workPhases.length
    ? Math.round(
        workPhases.reduce((s, p) => s + p.task.progressPercentage, 0) / workPhases.length
      )
    : 0;

  // ========================================================
  // RENDER 1: OS / TASKS (GLOBALE)
  // ========================================================
  if (mode === 'os-tasks') {
    return (
      <div className="os-tasks-view">
        {/* Architectural Distinction Banner (Projects -> TASK vs Global OS / Tasks) */}
        <div className="os-distinction-strip">
          <div className="distinction-left">
            <span className="distinction-badge">VISTA GLOBALE · OS / TASKS</span>
            <span>
              Qui gestisci il flusso operativo trasversale (<strong>Inbox → Oggi → Programmate</strong>) su tutti i progetti, distinto da <strong>Projects → TASK</strong> che lavora sui rami finali WBS dentro il singolo progetto.
            </span>
          </div>
        </div>

        {/* Top Project Quadrant Pills Bar */}
        <div className="os-q-pills-bar">
          <button
            type="button"
            className={`os-q-pill ${selectedQuadrant === 'all' ? 'active' : ''}`}
            onClick={() => setSelectedQuadrant('all')}
          >
            <span>Tutti i Progetti</span>
            <span className="os-q-badge">
              {completedTasks.length}/{actionableTasks.length}
            </span>
          </button>

          {orderedProjects.slice(0, 6).map((proj) => {
            const pTasks = actionableTasks.filter((t) => t.projectId === proj.id);
            const pDone = pTasks.filter(
              (t, i) => getLaneForTask(t, i) === 'completed'
            ).length;
            const pColor = getAccentForProject(proj);
            const isSelected = selectedQuadrant === proj.id;

            return (
              <button
                key={proj.id}
                type="button"
                className={`os-q-pill ${isSelected ? 'active' : ''}`}
                style={{ borderColor: isSelected ? pColor : undefined }}
                onClick={() => setSelectedQuadrant(proj.id)}
              >
                <span className="os-q-dot" style={{ background: pColor }} />
                <span>{getDisplayBadgeForProject(proj)}</span>
                <span className="os-q-badge">
                  {pDone}/{pTasks.length}
                </span>
              </button>
            );
          })}

          <div className="os-subview-tabs">
            <button
              type="button"
              className={`os-sub-btn ${tasksSubView === 'board' ? 'active' : ''}`}
              onClick={() => setTasksSubView('board')}
            >
              📋 Board 3 Colonne
            </button>
            <button
              type="button"
              className={`os-sub-btn ${tasksSubView === 'quadrant' ? 'active' : ''}`}
              onClick={() => setTasksSubView('quadrant')}
            >
              🗂️ Per Progetto
            </button>
            <button
              type="button"
              className={`os-sub-btn ${tasksSubView === 'archive' ? 'active' : ''}`}
              onClick={() => setTasksSubView('archive')}
            >
              ✅ Completati ({completedTasks.length})
            </button>
          </div>
        </div>

        {/* Quick Capture Bar */}
        <form
          className="os-quick-capture-bar"
          onSubmit={(e) => {
            e.preventDefault();
            if (!quickInput.trim()) return;
            onQuickAddTaskSandbox(quickProjectId, quickInput.trim());
            setQuickInput('');
          }}
        >
          <Zap size={16} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />
          <input
            type="text"
            placeholder="Quick Capture globale: aggiungi una task al volo in Inbox (es. 'Verificare layout card', 'Collegare Raindrop')... [Invio]"
            value={quickInput}
            onChange={(e) => setQuickInput(e.target.value)}
          />
          <select
            value={quickProjectId}
            onChange={(e) => setQuickProjectId(e.target.value)}
          >
            {orderedProjects.map((p) => (
              <option key={p.id} value={p.id}>
                {getDisplayBadgeForProject(p)} — {p.name}
              </option>
            ))}
          </select>
          <button type="submit" className="btn-primary-lime">
            <Plus size={14} /> + Aggiungi
          </button>
        </form>

        {/* Sub-view 1: Widescreen 3-Column Board + Right Fixed Inspector */}
        {tasksSubView === 'board' && (
          <div className="os-board-stage">
            <div className="os-3columns-grid">
              {/* Column 1: INBOX */}
              <div className="os-task-col">
                <header className="os-col-head">
                  <span>📥 Inbox &amp; Raccolta</span>
                  <span className="os-col-count">{inboxTasks.length}</span>
                </header>
                <div className="os-col-scroll">
                  {inboxTasks.map((t) => {
                    const proj = projectById.get(t.projectId) || orderedProjects[0];
                    const pColor = getAccentForProject(proj);
                    const isSelected = selectedTask?.id === t.id;
                    return (
                      <article
                        key={t.id}
                        className={`os-task-card ${isSelected ? 'selected' : ''}`}
                        onClick={() => setSelectedTaskId(t.id)}
                      >
                        <div className="os-card-top">
                          <span
                            className="os-proj-tag"
                            style={{ color: pColor, borderColor: `${pColor}44` }}
                          >
                            {getDisplayBadgeForProject(proj)}
                          </span>
                          <span className="os-prio-tag">{t.priority}</span>
                        </div>
                        <h4 className="os-card-title">{t.title}</h4>
                        <div className="os-card-footer">
                          <span>{t.progressPercentage}%</span>
                          <button
                            type="button"
                            className="os-move-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSetTaskLaneSandbox(t.id, 'today');
                            }}
                          >
                            <Zap size={11} /> Sposta in Oggi
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>

              {/* Column 2: OGGI (TODAY FOCUS) */}
              <div className="os-task-col col-today">
                <header className="os-col-head head-today">
                  <span>⚡ Oggi · Focus Immediato</span>
                  <span className="os-col-count count-today">{todayTasks.length}</span>
                </header>
                <div className="os-col-scroll">
                  {todayTasks.map((t) => {
                    const proj = projectById.get(t.projectId) || orderedProjects[0];
                    const pColor = getAccentForProject(proj);
                    const isSelected = selectedTask?.id === t.id;
                    return (
                      <article
                        key={t.id}
                        className={`os-task-card ${isSelected ? 'selected' : ''}`}
                        onClick={() => setSelectedTaskId(t.id)}
                      >
                        <div className="os-card-top">
                          <span
                            className="os-proj-tag"
                            style={{ color: pColor, borderColor: `${pColor}44` }}
                          >
                            {getDisplayBadgeForProject(proj)}
                          </span>
                          <span className="os-prio-tag">{t.priority}</span>
                        </div>
                        <h4 className="os-card-title">{t.title}</h4>
                        <div className="os-card-footer">
                          <span>{t.progressPercentage}%</span>
                          <button
                            type="button"
                            className="os-move-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleTaskDoneSandbox(t.id);
                              onSetTaskLaneSandbox(t.id, 'completed');
                            }}
                          >
                            <Check size={11} /> Completa
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>

              {/* Column 3: PROGRAMMATE (7 GIORNI) */}
              <div className="os-task-col">
                <header className="os-col-head">
                  <span>📅 Programmate (7 Giorni)</span>
                  <span className="os-col-count">{upcomingTasks.length}</span>
                </header>
                <div className="os-col-scroll">
                  {upcomingTasks.map((t) => {
                    const proj = projectById.get(t.projectId) || orderedProjects[0];
                    const pColor = getAccentForProject(proj);
                    const isSelected = selectedTask?.id === t.id;
                    return (
                      <article
                        key={t.id}
                        className={`os-task-card ${isSelected ? 'selected' : ''}`}
                        onClick={() => setSelectedTaskId(t.id)}
                      >
                        <div className="os-card-top">
                          <span
                            className="os-proj-tag"
                            style={{ color: pColor, borderColor: `${pColor}44` }}
                          >
                            {getDisplayBadgeForProject(proj)}
                          </span>
                          <span className="os-prio-tag">{t.dueDate || 'Pronti'}</span>
                        </div>
                        <h4 className="os-card-title">{t.title}</h4>
                        <div className="os-card-footer">
                          <span>{t.progressPercentage}%</span>
                          <button
                            type="button"
                            className="os-move-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSetTaskLaneSandbox(t.id, 'today');
                            }}
                          >
                            <Zap size={11} /> Anticipa in Oggi
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Fixed Task Inspector */}
            {selectedTask && (
              <aside className="os-task-inspector">
                <div className="os-insp-head">
                  {(() => {
                    const proj = projectById.get(selectedTask.projectId) || orderedProjects[0];
                    const pColor = getAccentForProject(proj);
                    return (
                      <span
                        className="os-proj-tag"
                        style={{ color: pColor, borderColor: `${pColor}44` }}
                      >
                        {proj.name}
                      </span>
                    );
                  })()}
                  <span className="os-prio-tag">{selectedTask.priority}</span>
                </div>

                <h3 className="os-insp-title">{selectedTask.title}</h3>
                <p className="os-insp-desc">
                  {selectedTask.description ||
                    selectedTask.formContent?.purpose ||
                    'Nodo reale del workspace ORBIT. Usa la checklist o aprilo in Studio Rami per compilare il Form.'}
                </p>

                <div className="os-insp-progress-box">
                  <div className="os-insp-prog-row">
                    <span>Avanzamento Reale</span>
                    <strong>{selectedTask.progressPercentage}%</strong>
                  </div>
                  <div className="branch-bar-track">
                    <div
                      className="branch-bar-fill"
                      style={{ width: `${selectedTask.progressPercentage}%` }}
                    />
                  </div>
                </div>

                <div className="os-insp-actions">
                  <button
                    type="button"
                    className="btn-primary-lime"
                    onClick={() => onSetTaskLaneSandbox(selectedTask.id, 'today')}
                  >
                    <Zap size={13} /> Sposta in Oggi
                  </button>
                  <button
                    type="button"
                    className="btn-secondary-calm"
                    onClick={() =>
                      onOpenTaskInStudio(selectedTask.id, selectedTask.projectId)
                    }
                  >
                    <GitBranch size={13} /> Studio Rami →
                  </button>
                </div>

                {/* Checklist inside Inspector */}
                <div className="os-insp-checklist-sec">
                  <span className="os-insp-sec-title">
                    CHECKLIST PASSAGGI ({selectedTask.checklist.filter((c) => c.done).length}/
                    {selectedTask.checklist.length})
                  </span>
                  <div className="form-checklist-items">
                    {selectedTask.checklist.map((chk) => (
                      <div
                        key={chk.id}
                        className={`form-chk-row ${chk.done ? 'done' : ''}`}
                        onClick={() =>
                          onToggleChecklistItemSandbox(selectedTask.id, chk.id)
                        }
                      >
                        <div className={`leaf-check-btn ${chk.done ? 'checked' : ''}`}>
                          {chk.done && <Check size={11} strokeWidth={3} />}
                        </div>
                        <span>{chk.text}</span>
                      </div>
                    ))}
                  </div>
                  <form
                    className="form-chk-add"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!newSubtaskInput.trim()) return;
                      onAddChecklistItemSandbox(selectedTask.id, newSubtaskInput.trim());
                      setNewSubtaskInput('');
                    }}
                  >
                    <input
                      type="text"
                      placeholder="+ Aggiungi sotto-passo..."
                      value={newSubtaskInput}
                      onChange={(e) => setNewSubtaskInput(e.target.value)}
                    />
                    <button type="submit" className="btn-secondary-calm">
                      <Plus size={12} />
                    </button>
                  </form>
                </div>

                {/* Connected Resources */}
                <div className="os-insp-sources-sec">
                  <span className="os-insp-sec-title">
                    FONTI &amp; RESOURCE HUB COLLEGATE ({selectedTaskResources.length})
                  </span>
                  <div className="os-insp-sources-list">
                    {selectedTaskResources.map((res) => (
                      <div key={res.id} className="os-source-item">
                        <span>{res.name}</span>
                        {res.url && res.url.startsWith('http') && (
                          <a href={res.url} target="_blank" rel="noreferrer">
                            <ExternalLink size={12} />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </aside>
            )}
          </div>
        )}

        {/* Sub-view 2: Per Progetto / Quadrante */}
        {tasksSubView === 'quadrant' && (
          <div className="bacheca-cards-grid-3" style={{ padding: '18px 24px', overflowY: 'auto' }}>
            {orderedProjects.map((proj) => {
              const pColor = getAccentForProject(proj);
              const pTasks = actionableTasks.filter((t) => t.projectId === proj.id);
              const pDone = pTasks.filter((t) => t.status === 'Completato').length;
              const pPct = pTasks.length ? Math.round((pDone / pTasks.length) * 100) : 0;

              return (
                <div
                  key={proj.id}
                  className="bacheca-proj-card"
                  style={{ borderTop: `3px solid ${pColor}` }}
                >
                  <header className="bacheca-card-head">
                    <div>
                      <span
                        className="bacheca-code-pill"
                        style={{ color: pColor, borderColor: pColor }}
                      >
                        {getDisplayBadgeForProject(proj)}
                      </span>
                      <h3 className="bacheca-card-name">{proj.name}</h3>
                    </div>
                    <strong style={{ color: pColor }}>
                      {pDone}/{pTasks.length} ({pPct}%)
                    </strong>
                  </header>

                  <div className="bacheca-card-mode-body">
                    {pTasks.slice(0, 5).map((t) => (
                      <div
                        key={t.id}
                        className="bacheca-task-line"
                        onClick={() => {
                          setSelectedQuadrant(proj.id);
                          setSelectedTaskId(t.id);
                          setTasksSubView('board');
                        }}
                      >
                        <span>{t.title}</span>
                        <span className="bacheca-task-st">{t.status}</span>
                      </div>
                    ))}
                  </div>

                  <footer className="bacheca-card-footer">
                    <button
                      type="button"
                      className="btn-secondary-calm"
                      onClick={() => {
                        setSelectedQuadrant(proj.id);
                        setTasksSubView('board');
                      }}
                    >
                      Filtra Board su {getDisplayBadgeForProject(proj)} →
                    </button>
                  </footer>
                </div>
              );
            })}
          </div>
        )}

        {/* Sub-view 3: Completati */}
        {tasksSubView === 'archive' && (
          <div className="os-archive-scroll">
            <h3>Task Completate ({completedTasks.length})</h3>
            <div className="os-archive-list">
              {completedTasks.map((t) => {
                const proj = projectById.get(t.projectId) || orderedProjects[0];
                const pColor = getAccentForProject(proj);
                return (
                  <div key={t.id} className="os-archive-row">
                    <div className="leaf-check-btn checked">
                      <Check size={11} strokeWidth={3} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <strong>{t.title}</strong>
                      {t.description && <p>{t.description}</p>}
                    </div>
                    <span
                      className="os-proj-tag"
                      style={{ color: pColor, borderColor: `${pColor}44` }}
                    >
                      {getDisplayBadgeForProject(proj)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ========================================================
  // RENDER 2: OS / WORK (GLOBALE)
  // ========================================================
  return (
    <div className="os-work-view">
      {/* Work Top Operational Header */}
      <div className="work-top-banner">
        <div className="work-icon-box">
          <Clock3 size={24} />
        </div>
        <div className="work-banner-text">
          <span className="kpi-eyebrow">SISTEMA ORBIT 777 · CENTRO DI CONTROLLO OPERATIVO</span>
          <h2>Gestione Fasi, Rami, Ore &amp; Milestones (Dati Reali Workspace)</h2>
        </div>
        <span className="eco-pill-live">ORBIT 777 · WORK ENGINE</span>
      </div>

      {/* 4-Section Command Bar */}
      <div className="work-cmd-bar">
        <button
          type="button"
          className={`work-cmd-btn ${workSection === 'phases' ? 'active' : ''}`}
          onClick={() => setWorkSection('phases')}
        >
          <FolderTree size={14} /> Fasi &amp; Rami ({workPhases.length})
        </button>
        <button
          type="button"
          className={`work-cmd-btn ${workSection === 'hours' ? 'active' : ''}`}
          onClick={() => setWorkSection('hours')}
        >
          <Clock size={14} /> Ore &amp; Tempo ({totalPlannedHours}h)
        </button>
        <button
          type="button"
          className={`work-cmd-btn ${workSection === 'milestones' ? 'active' : ''}`}
          onClick={() => setWorkSection('milestones')}
        >
          <Target size={14} /> Milestones Prossimi 7 Giorni
        </button>
        <button
          type="button"
          className={`work-cmd-btn ${workSection === 'stats' ? 'active' : ''}`}
          onClick={() => setWorkSection('stats')}
        >
          <BarChart3 size={14} /> Statistiche &amp; Distribuzione
        </button>
      </div>

      {/* 4-KPI Horizontal Metric Strip */}
      <div className="work-kpis-row">
        <div className="bento-card work-kpi-card">
          <Clock3 size={22} style={{ color: '#38BDF8' }} />
          <div>
            <span className="kpi-eyebrow">ORE TOTALI STIMATE</span>
            <div className="kpi-big-num">{totalPlannedHours}h</div>
            <span className="kpi-sub-hint">{totalLoggedHours}h completate sui rami</span>
          </div>
        </div>

        <div className="bento-card work-kpi-card">
          <FolderTree size={22} style={{ color: 'var(--accent-primary)' }} />
          <div>
            <span className="kpi-eyebrow">RAMI &amp; NODI WBS REALI</span>
            <div className="kpi-big-num">{allTasks.length}</div>
            <span className="kpi-sub-hint">su {projects.length} progetti nel workspace</span>
          </div>
        </div>

        <div className="bento-card work-kpi-card">
          <Target size={22} style={{ color: '#FACC15' }} />
          <div>
            <span className="kpi-eyebrow">PROSSIMA MILESTONE</span>
            <div className="kpi-big-num">7gg</div>
            <span className="kpi-sub-hint">Consolidamento architettura 777</span>
          </div>
        </div>

        <div className="bento-card work-kpi-card">
          <HeartPulse size={22} style={{ color: 'var(--accent-success)' }} />
          <div>
            <span className="kpi-eyebrow">AVANZAMENTO MEDIO FASI</span>
            <div className="kpi-big-num">{globalAvgPct}%</div>
            <span className="kpi-sub-hint">Dati reali shared-workspace-v1</span>
          </div>
        </div>
      </div>

      {/* 7-Day Horizontal Pipeline Strip */}
      <div className="bento-card work-pipeline-strip">
        <div className="work-pipeline-head">
          <span>PIANIFICAZIONE SETTIMANALE · PIPELINE A 7 GIORNI</span>
          <span className="work-today-tag">Oggi: Venerdì 20 Novembre · Progetto 777</span>
        </div>
        <div className="work-7days-grid">
          {next7Days.map((d) => {
            const isSelected = selectedDayDate === d.date;
            return (
              <button
                key={d.date}
                type="button"
                className={`work-day-tile ${isSelected ? 'selected' : ''} ${
                  d.isToday ? 'is-today' : ''
                }`}
                onClick={() => setSelectedDayDate(d.date)}
              >
                <span className="w-day-short">{d.dayShort}</span>
                <span className="w-day-num">{d.dayNum}</span>
                <span className="w-day-status">{d.isToday ? 'OGGI' : d.status}</span>
                <span className="w-day-proj" style={{ color: d.projectColor }}>
                  {d.projectCode} ({d.hours}h)
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Matrix Content + Right Contextual Operational Card */}
      <div className="work-main-split">
        <div className="work-left-content">
          {workSection === 'phases' && (
            <div className="work-phases-matrix">
              {workPhases.map((ph) => {
                const pColor = getAccentForProject(ph.project);
                const isSelected = selectedPhase?.task.id === ph.task.id;
                return (
                  <article
                    key={ph.task.id}
                    className={`bento-card work-phase-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedPhaseId(ph.task.id)}
                  >
                    <div className="os-card-top">
                      <span
                        className="os-proj-tag"
                        style={{ color: pColor, borderColor: `${pColor}44` }}
                      >
                        {getDisplayBadgeForProject(ph.project)}
                      </span>
                      <span className="os-prio-tag">
                        {ph.task.status} · {ph.task.progressPercentage}%
                      </span>
                    </div>
                    <h4 className="work-phase-title">{ph.task.title}</h4>
                    <p className="work-phase-desc">
                      {ph.task.description ||
                        ph.task.formContent?.purpose ||
                        `Fase principale di ${ph.project.name} con ${ph.childCount} sotto-nodi WBS.`}
                    </p>
                    <div className="branch-bar-track">
                      <div
                        className="branch-bar-fill"
                        style={{
                          width: `${Math.max(5, ph.task.progressPercentage)}%`,
                          background: pColor,
                        }}
                      />
                    </div>
                    <div className="work-phase-meta">
                      <span>⏱️ {ph.loggedHours}h / {ph.plannedHours}h</span>
                      <span>📋 {ph.childCount} sotto-rami</span>
                      <span>🚩 {ph.milestoneDate}</span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {workSection === 'hours' && (
            <div className="bento-card calm-section-card">
              <h3 className="section-card-title" style={{ marginBottom: 12 }}>
                Timesheet Operativo &amp; Ripartizione Ore per Fase Reale
              </h3>
              <table className="work-table">
                <thead>
                  <tr>
                    <th>Progetto / Fase WBS</th>
                    <th>Sotto-nodi</th>
                    <th>Pianificate</th>
                    <th>Loggate</th>
                    <th>Avanzamento</th>
                  </tr>
                </thead>
                <tbody>
                  {workPhases.map((ph) => {
                    const pColor = getAccentForProject(ph.project);
                    return (
                      <tr key={ph.task.id}>
                        <td>
                          <strong>{ph.task.title}</strong>
                          <div style={{ fontSize: 12, color: pColor }}>
                            {ph.project.name}
                          </div>
                        </td>
                        <td>{ph.childCount}</td>
                        <td>{ph.plannedHours}h</td>
                        <td>
                          <strong>{ph.loggedHours}h</strong>
                        </td>
                        <td>{ph.task.progressPercentage}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {workSection === 'milestones' && (
            <div className="bento-card calm-section-card">
              <h3 className="section-card-title" style={{ marginBottom: 12 }}>
                Timeline Milestones &amp; Traguardi WBS
              </h3>
              <div className="work-milestones-list">
                {workPhases.map((ph) => {
                  const pColor = getAccentForProject(ph.project);
                  return (
                    <div key={ph.task.id} className="work-milestone-row">
                      <span
                        className="milestone-date-box"
                        style={{ color: pColor, borderColor: `${pColor}44` }}
                      >
                        {ph.milestoneDate}
                      </span>
                      <div style={{ flex: 1 }}>
                        <strong>
                          {getDisplayBadgeForProject(ph.project)} · {ph.task.title}
                        </strong>
                        <p>
                          {ph.childCount} sotto-nodi · {ph.loggedHours}h / {ph.plannedHours}h
                        </p>
                      </div>
                      <span className="os-prio-tag">{ph.task.progressPercentage}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {workSection === 'stats' && (
            <div className="bento-card calm-section-card">
              <h3 className="section-card-title" style={{ marginBottom: 12 }}>
                Statistiche &amp; Distribuzione Nodi per Progetto Reale
              </h3>
              <div className="branch-bars-list">
                {orderedProjects.map((pr) => {
                  const pColor = getAccentForProject(pr);
                  const pTasks = allTasks.filter((t) => t.projectId === pr.id);
                  const pDone = pTasks.filter((t) => t.status === 'Completato').length;
                  const pct = pTasks.length
                    ? Math.round((pDone / pTasks.length) * 100)
                    : 0;
                  return (
                    <div key={pr.id} className="branch-bar-item">
                      <div className="branch-bar-top">
                        <span className="branch-bar-name">
                          <strong style={{ color: pColor }}>
                            {getDisplayBadgeForProject(pr)}
                          </strong>{' '}
                          · {pr.name}
                        </span>
                        <span>
                          {pDone}/{pTasks.length} nodi completati ({pct}%)
                        </span>
                      </div>
                      <div className="branch-bar-track">
                        <div
                          className="branch-bar-fill"
                          style={{
                            width: `${Math.max(6, pct)}%`,
                            background: pColor,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Contextual Work Detail Card */}
        {selectedPhase && (
          <aside className="bento-card work-context-card">
            <div className="os-card-top">
              <span className="kpi-eyebrow">DETTAGLIO FASE OPERATIVA</span>
              <span className="eco-pill-live">Live WBS</span>
            </div>

            <h3 className="os-insp-title">{selectedPhase.task.title}</h3>
            <p className="os-insp-desc">
              {selectedPhase.task.description ||
                selectedPhase.task.formContent?.purpose ||
                `Ramo principale del progetto ${selectedPhase.project.name}.`}
            </p>

            <div className="kpi-gauge-card" style={{ padding: 12 }}>
              <div className="gauge-svg-wrap">
                <svg width="64" height="64" viewBox="0 0 100 100">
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
                    stroke={getAccentForProject(selectedPhase.project)}
                    strokeWidth="9"
                    strokeDasharray="251.2"
                    strokeDashoffset={
                      251.2 - (251.2 * selectedPhase.task.progressPercentage) / 100
                    }
                    strokeLinecap="round"
                    transform="rotate(-90 50 50)"
                  />
                </svg>
                <span className="gauge-pct-text" style={{ fontSize: 13 }}>
                  {selectedPhase.task.progressPercentage}%
                </span>
              </div>
              <div>
                <div style={{ fontWeight: 700 }}>
                  {selectedPhase.loggedHours}h / {selectedPhase.plannedHours}h
                </div>
                <span className="kpi-sub-hint">
                  {selectedPhase.childCount} sotto-nodi collegati
                </span>
              </div>
            </div>

            <button
              type="button"
              className="btn-primary-lime"
              style={{ width: '100%', justifyContent: 'center', marginTop: 12 }}
              onClick={() =>
                onOpenTaskInStudio(selectedPhase.task.id, selectedPhase.project.id)
              }
            >
              <GitBranch size={14} /> Apri Fase in Studio Rami →
            </button>
          </aside>
        )}
      </div>
    </div>
  );
};
