import React, { useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Ban,
  Bell,
  Box,
  Calendar,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  Database,
  FileText,
  Layers,
  Loader2,
  MoreHorizontal,
  Pin,
  Plug,
  Plus,
  Target,
  Users,
  Zap,
} from 'lucide-react';
import type { RealProject, RealTask, StudioProjectData } from '../types';
import type { SidebarSectionId } from '../App';
import { OrbitWaveDecor } from '../ui/OrbitWaveDecor';
import { isTaskUrgent, resolveCompletionState } from '../ui/semanticStatus';

interface OverviewCardsViewProps {
  projects: RealProject[];
  allTasks: RealTask[];
  studioByProject: Record<string, StudioProjectData>;
  catalogCount?: number;
  onOpenProjectPanoramica: (projectId: string) => void;
  onOpenBuilderForProject: (projectId: string) => void;
  onOpenNewProjectModal: () => void;
  onToggleTaskDoneSandbox: (taskId: string) => void;
  onQuickAddTaskSandbox: (projectId: string, title: string) => void;
  onAddProjectNoteSandbox?: (
    projectId: string,
    note: {
      title?: string;
      text: string;
      kind: string;
      tags: string[];
      folderName?: string;
      url?: string;
    }
  ) => void;
  onNavigateSection?: (section: SidebarSectionId) => void;
  onOpenTaskInProject: (taskId: string, projectId: string) => void;
}

const PRIO_WEIGHT: Record<string, number> = {
  Critica: 0,
  Alta: 1,
  Media: 2,
  Bassa: 3,
};

function shortDate(iso?: string): string {
  if (!iso) return 'Oggi';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recente';
  return d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
}

function deriveTag(task: RealTask, projectCode?: string): string {
  const hay = `${task.category || ''} ${task.title}`.toLowerCase();
  if (/test|collaud|verific|e2e|qa/.test(hay)) return 'Test';
  if (/doc|guida|readme|manuale/.test(hay)) return 'Docs';
  if (/ui|layout|style|tema|look|design|bento/.test(hay)) return 'UI';
  if (/svilupp|api|backend|modulo|integraz/.test(hay)) return 'Sviluppo';
  return projectCode || 'Task';
}

export const OverviewCardsView: React.FC<OverviewCardsViewProps> = ({
  projects,
  allTasks,
  studioByProject,
  catalogCount = 0,
  onOpenProjectPanoramica,
  onOpenNewProjectModal,
  onToggleTaskDoneSandbox,
  onAddProjectNoteSandbox,
  onNavigateSection,
  onOpenTaskInProject,
}) => {
  const [scopeProjectId, setScopeProjectId] = useState<'all' | string>('all');
  const [noteFilter, setNoteFilter] = useState<'all' | 'notes' | 'reminders'>('all');
  const [addingNote, setAddingNote] = useState(false);
  const [noteText, setNoteText] = useState('');
  const pillsRef = useRef<HTMLDivElement>(null);

  const projectById = useMemo(
    () => new Map(projects.map((p) => [p.id, p])),
    [projects]
  );

  const parentIds = useMemo(
    () => new Set(allTasks.map((t) => t.parentId).filter(Boolean) as string[]),
    [allTasks]
  );

  const scopedTasks = useMemo(() => {
    if (scopeProjectId === 'all') return allTasks;
    return allTasks.filter((t) => t.projectId === scopeProjectId);
  }, [allTasks, scopeProjectId]);

  const leafPool = useMemo(() => {
    const leaves = scopedTasks.filter((t) => !parentIds.has(t.id));
    return leaves.length > 0 ? leaves : scopedTasks;
  }, [scopedTasks, parentIds]);

  const currentScopeProject =
    scopeProjectId === 'all' ? projects[0] : projectById.get(scopeProjectId) || projects[0];

  const stats = useMemo(() => {
    const total = leafPool.length;
    const done = leafPool.filter((t) => t.status === 'Completato').length;
    const ongoing = leafPool.filter((t) => t.status === 'In corso').length;
    const todo = leafPool.filter((t) => t.status === 'Da iniziare').length;
    const blocked = 0;
    const open = Math.max(0, total - done);
    const pctExact = total > 0 ? (done / total) * 100 : 0;
    const pctText = Number.isInteger(Math.round(pctExact * 10) / 10)
      ? String(Math.round(pctExact))
      : pctExact.toFixed(1).replace('.', ',');
    return { total, done, ongoing, todo, blocked, open, pctNum: Math.round(pctExact), pctText };
  }, [leafPool]);

  const completionState = useMemo(
    () =>
      resolveCompletionState(stats.pctNum, {
        hasActivity: stats.done > 0 || stats.ongoing > 0,
        blocked: stats.blocked > 0,
      }),
    [stats]
  );

  const priorityRows = useMemo(() => {
    const openTasks = leafPool.filter((t) => t.status !== 'Completato');
    return [...openTasks]
      .sort((a, b) => {
        const ongoingDiff = (b.status === 'In corso' ? 1 : 0) - (a.status === 'In corso' ? 1 : 0);
        if (ongoingDiff !== 0) return ongoingDiff;
        const pDiff = (PRIO_WEIGHT[a.priority] ?? 2) - (PRIO_WEIGHT[b.priority] ?? 2);
        if (pDiff !== 0) return pDiff;
        return a.title.localeCompare(b.title);
      })
      .slice(0, 4);
  }, [leafPool]);

  const recentRows = useMemo(() => {
    const rows: Array<{
      id: string;
      title: string;
      projectId: string;
      projectName: string;
      at: string;
      tone: 'highlight' | 'green' | 'neutral';
    }> = [];

    const scopeProjects =
      scopeProjectId === 'all'
        ? projects
        : projects.filter((p) => p.id === scopeProjectId);

    for (const proj of scopeProjects) {
      const studio = studioByProject[proj.id];
      if (studio?.entries?.length) {
        for (const entry of studio.entries.slice(0, 4)) {
          rows.push({
            id: `entry-${proj.id}-${entry.id}`,
            title: entry.title || entry.text,
            projectId: proj.id,
            projectName: proj.name,
            at: entry.at,
            tone: 'neutral',
          });
        }
      }
    }

    if (rows.length < 4) {
      for (const task of scopedTasks.slice(0, 8)) {
        const proj = projectById.get(task.projectId);
        rows.push({
          id: `task-${task.id}`,
          title: task.title,
          projectId: task.projectId,
          projectName: proj?.name || 'ORBIT',
          at: proj?.createdAt || new Date().toISOString(),
          tone: task.status === 'Completato' ? 'green' : 'neutral',
        });
      }
    }

    rows.sort((a, b) => Date.parse(b.at || '') - Date.parse(a.at || ''));
    return rows.slice(0, 4).map((r, i) => ({
      ...r,
      tone: i === 0 ? ('highlight' as const) : r.tone,
    }));
  }, [projects, scopeProjectId, studioByProject, scopedTasks, projectById]);

  const pinnedNotes = useMemo(() => {
    const list: Array<{
      id: string;
      projectId: string;
      title: string;
      subtitle: string;
      date: string;
      tags?: string[];
    }> = [];
    const scopeProjects =
      scopeProjectId === 'all'
        ? projects
        : projects.filter((p) => p.id === scopeProjectId);

    for (const proj of scopeProjects) {
      const studio = studioByProject[proj.id];
      if (studio?.checkpoint?.trim()) {
        list.push({
          id: `cp-${proj.id}`,
          projectId: proj.id,
          title: `Checkpoint · ${proj.name}`,
          subtitle: studio.checkpoint.trim(),
          date: shortDate(studio.lastOpened || proj.createdAt),
        });
      }
      for (const entry of studio?.entries || []) {
        list.push({
          id: `${proj.id}-${entry.id}`,
          projectId: proj.id,
          title: entry.title || entry.text,
          subtitle: `${entry.kind || 'Nota'} · ${proj.name}`,
          date: shortDate(entry.at),
          tags: entry.tags,
        });
      }
    }
    return list;
  }, [projects, scopeProjectId, studioByProject]);

  const reminders = useMemo(() => {
    return leafPool
      .filter((t) => t.status !== 'Completato')
      .sort((a, b) => (PRIO_WEIGHT[a.priority] ?? 2) - (PRIO_WEIGHT[b.priority] ?? 2))
      .slice(0, 6)
      .map((task) => {
        const urgent = isTaskUrgent(task);
        const badge =
          task.dueDate
            ? shortDate(task.dueDate)
            : task.priority || 'Media';
        const tone =
          urgent || task.priority === 'Critica'
            ? 'urgent'
            : task.priority === 'Alta'
              ? 'warn'
              : 'neutral';
        return { task, badge, tone };
      });
  }, [leafPool]);

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    const targetPid = currentScopeProject?.id;
    if (!noteText.trim() || !targetPid || !onAddProjectNoteSandbox) return;
    onAddProjectNoteSandbox(targetPid, {
      title: noteText.trim().slice(0, 60),
      text: noteText.trim(),
      kind: 'Nota',
      tags: ['Dashboard'],
    });
    setNoteText('');
    setAddingNote(false);
  };

  const scrollPills = (dir: number) => {
    pillsRef.current?.scrollBy({ left: dir * 220, behavior: 'smooth' });
  };

  const navTo = (sec: SidebarSectionId) => {
    onNavigateSection?.(sec);
  };

  return (
    <div className="od-page" aria-label="ORBIT General Dashboard">
      {/* ── PROJECT SELECTOR BAR ── */}
      <div className="od-project-bar" role="region" aria-label="Filtro progetti">
        <span className="od-project-bar-label">Progetti</span>
        <div className="od-project-bar-arrows">
          <button
            type="button"
            className="od-arrow-btn"
            aria-label="Scorri progetti a sinistra"
            onClick={() => scrollPills(-1)}
          >
            <ChevronLeft size={14} />
          </button>
          <button
            type="button"
            className="od-arrow-btn"
            aria-label="Scorri progetti a destra"
            onClick={() => scrollPills(1)}
          >
            <ChevronRight size={14} />
          </button>
        </div>

        <div className="od-project-pills" ref={pillsRef} role="group" aria-label="Seleziona progetto">
          <button
            type="button"
            className={`od-proj-pill od-proj-pill--all ${scopeProjectId === 'all' ? 'is-active' : ''}`}
            aria-pressed={scopeProjectId === 'all'}
            onClick={() => setScopeProjectId('all')}
          >
            <Layers size={13} />
            <span>Tutti</span>
            <span className="od-proj-count">{projects.length}</span>
          </button>

          {projects.map((project) => {
            const selected = scopeProjectId === project.id;
            return (
              <button
                key={project.id}
                type="button"
                className={`od-proj-pill ${selected ? 'is-active' : ''}`}
                aria-pressed={selected}
                title={`Filtra Dashboard su ${project.name} (doppio click per aprire Panoramica)`}
                onClick={() => setScopeProjectId(project.id)}
                onDoubleClick={() => onOpenProjectPanoramica(project.id)}
              >
                <i className="od-proj-dot" aria-hidden="true" />
                <span>{project.name}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="od-more-proj-btn"
          title="Crea nuovo progetto"
          aria-label="Nuovo progetto"
          onClick={onOpenNewProjectModal}
        >
          <MoreHorizontal size={15} />
        </button>
      </div>

      {/* ── BAND 1: HERO PROGRESS CARD (LEFT) + HORIZONTAL 7-KPI BAR (RIGHT) ── */}
      <section className="od-band-1" aria-label="Avanzamento complessivo e metriche chiave">
        <article
          className="od-hero-card"
          onClick={() => currentScopeProject && onOpenProjectPanoramica(currentScopeProject.id)}
          title={
            currentScopeProject
              ? `Apri Panoramica di ${currentScopeProject.name}`
              : 'Apri Panoramica progetto'
          }
        >
          <OrbitWaveDecor variant="hero-right" />
          <div className="od-hero-content">
            <div className="od-hero-label">
              <strong>Avanzamento complessivo</strong>{' '}
              <span>
                ({scopeProjectId === 'all' ? 'tutti i progetti' : currentScopeProject?.name || 'progetto'})
              </span>
            </div>

            <div className="od-hero-numbers">
              <strong className="od-hero-big">{stats.done}</strong>
              <span className="od-hero-denom">/{stats.total} task</span>
            </div>

            <div className="od-hero-progress-row">
              <div
                className="od-hero-track"
                role="progressbar"
                aria-label="Avanzamento complessivo"
                aria-valuenow={stats.pctNum}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="od-hero-fill"
                  style={{ width: `${Math.max(stats.pctNum, stats.pctNum > 0 ? 4 : 0)}%` }}
                />
              </div>
              <span className="od-hero-pct">{stats.pctText}% completate</span>
            </div>
          </div>
        </article>

        <div className="od-kpi-strip" role="group" aria-label="Indicatori operativi">
          <button type="button" className="od-kpi-cell" onClick={() => navTo('projects')}>
            <span className="od-kpi-icon is-neutral"><Layers size={22} /></span>
            <strong className="od-kpi-val">{projects.length}</strong>
            <span className="od-kpi-lbl">progetti</span>
          </button>

          <button type="button" className="od-kpi-cell" onClick={() => navTo('tasks-global')}>
            <span className="od-kpi-icon is-neutral"><CheckSquare size={22} /></span>
            <strong className="od-kpi-val">{stats.total}</strong>
            <span className="od-kpi-lbl">task totali</span>
          </button>

          <button type="button" className="od-kpi-cell" onClick={() => navTo('tasks-global')}>
            <span className="od-kpi-icon is-green"><CheckCircle2 size={22} /></span>
            <strong className="od-kpi-val is-green">{stats.done}</strong>
            <span className="od-kpi-lbl">complete</span>
          </button>

          <button type="button" className="od-kpi-cell" onClick={() => navTo('tasks-global')}>
            <span className="od-kpi-icon is-blue"><Loader2 size={22} /></span>
            <strong className="od-kpi-val">{stats.ongoing}</strong>
            <span className="od-kpi-lbl">in corso</span>
          </button>

          <button type="button" className="od-kpi-cell" onClick={() => navTo('tasks-global')}>
            <span className="od-kpi-icon is-muted"><Circle size={22} /></span>
            <strong className="od-kpi-val">{stats.todo}</strong>
            <span className="od-kpi-lbl">aperte</span>
          </button>

          <button type="button" className="od-kpi-cell" onClick={() => navTo('ai-guardian')}>
            <span className="od-kpi-icon is-muted"><Ban size={22} /></span>
            <strong className="od-kpi-val">{stats.blocked}</strong>
            <span className="od-kpi-lbl">bloccate</span>
          </button>

          <button type="button" className="od-kpi-cell" onClick={() => navTo('tasks-global')}>
            <span className="od-kpi-icon is-cyan"><Activity size={22} /></span>
            <strong className="od-kpi-val">{stats.open}</strong>
            <span className="od-kpi-lbl">attività aperte</span>
          </button>
        </div>
      </section>

      {/* ── BAND 2: BRIEFING GIORNALIERO | PRIORITÀ OPERATIVE | ATTIVITÀ RECENTI ── */}
      <section className="od-band-2" aria-label="Briefing, priorità e cronologia">
        <article className="od-card od-briefing-card">
          <OrbitWaveDecor variant="corner-br" />
          <header className="od-card-head">
            <div className="od-card-title">
              <Calendar size={17} className="od-card-ico" />
              <h2>Briefing giornaliero</h2>
            </div>
            <span className="od-scope-pill">
              {scopeProjectId === 'all' ? 'Tutti i progetti' : currentScopeProject?.name || 'Progetto'}
            </span>
          </header>

          <div className="od-briefing-body">
            <p>
              Stato complessivo{' '}
              <strong>
                {completionState.band === 'not-started'
                  ? 'pronto per avvio'
                  : completionState.band === 'red'
                    ? 'in attenzione'
                    : completionState.band === 'yellow'
                      ? 'in linea'
                      : 'avanzato'}
              </strong>
              : {stats.done} di {stats.total} task completate ({stats.pctText}%),{' '}
              {stats.ongoing} in corso, {stats.todo} aperte e {stats.blocked} bloccate.
            </p>
            <p>
              {stats.open > 0
                ? `${stats.open} attività aperte richiedono attenzione o prossimo intervento.`
                : 'Tutte le attività risultano completate per la selezione attuale.'}
            </p>
          </div>

          <div className="od-briefing-pills">
            <div className={`od-mini-pill is-band-${completionState.band}`}>
              {completionState.isUrgent ? (
                <AlertTriangle size={15} className="is-red" />
              ) : (
                <CheckCircle2 size={15} style={{ color: completionState.color }} />
              )}
              <span>
                {completionState.band === 'not-started'
                  ? 'Non iniziato'
                  : completionState.band === 'yellow'
                    ? 'Avanzamento stabile'
                    : 'Avanzamento sano'}
              </span>
            </div>

            <div className="od-mini-pill">
              <Zap size={15} className="is-blue" />
              <span>{stats.ongoing} task in corso</span>
            </div>

            <div className="od-mini-pill">
              <Layers size={15} className="is-purple" />
              <span>{projects.length} progetti attivi</span>
            </div>
          </div>
        </article>

        <article className="od-card od-priorities-card">
          <header className="od-card-head">
            <div className="od-card-title">
              <Target size={17} className="od-card-ico" />
              <h2>Priorità operative</h2>
            </div>
            <button type="button" className="od-link-btn" onClick={() => navTo('tasks-global')}>
              Vedi tutte <ArrowRight size={13} />
            </button>
          </header>

          <div className="od-priority-list">
            {priorityRows.length > 0 ? (
              priorityRows.map((task, idx) => {
                const proj = projectById.get(task.projectId);
                const urgent = isTaskUrgent(task);
                const tag = deriveTag(task, proj?.code);
                return (
                  <div
                    key={task.id}
                    className={`od-priority-row ${idx === 0 ? 'is-featured' : ''} ${urgent ? 'is-urgent' : ''}`}
                    role="button"
                    tabIndex={0}
                    onClick={() => onOpenTaskInProject(task.id, task.projectId)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onOpenTaskInProject(task.id, task.projectId);
                      }
                    }}
                  >
                    <span className="od-priority-num">{idx + 1}</span>
                    <span className="od-priority-title" title={task.title}>
                      {task.title}
                    </span>
                    <span className={`od-priority-tag ${urgent ? 'is-urgent' : ''}`}>
                      {tag}
                    </span>
                    <button
                      type="button"
                      className="od-priority-more"
                      aria-label={`Apri ${task.title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenTaskInProject(task.id, task.projectId);
                      }}
                    >
                      <MoreHorizontal size={14} />
                    </button>
                  </div>
                );
              })
            ) : (
              <div className="od-empty-box">
                <Check size={16} className="is-green" />
                <span>Nessuna priorità aperta per questa selezione.</span>
              </div>
            )}
          </div>
        </article>

        <article className="od-card od-recent-card">
          <header className="od-card-head">
            <div className="od-card-title">
              <Clock size={16} className="od-card-ico" />
              <h2>Attività recenti</h2>
            </div>
            <span className="od-open-badge">{stats.open} aperte</span>
          </header>

          <div className="od-timeline">
            {recentRows.length > 0 ? (
              recentRows.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  className="od-timeline-row"
                  onClick={() => onOpenProjectPanoramica(ev.projectId)}
                >
                  <span className={`od-timeline-dot is-${ev.tone}`} aria-hidden="true" />
                  <div className="od-timeline-body">
                    <div className="od-timeline-top">
                      <span className="od-timeline-title">{ev.title}</span>
                      <time className="od-timeline-time">{shortDate(ev.at)}</time>
                    </div>
                    <span className="od-timeline-proj">{ev.projectName}</span>
                  </div>
                </button>
              ))
            ) : (
              <div className="od-empty-box">Nessun evento recente registrato.</div>
            )}
          </div>

          <button
            type="button"
            className="od-card-foot-btn"
            onClick={() =>
              currentScopeProject ? onOpenProjectPanoramica(currentScopeProject.id) : navTo('projects')
            }
          >
            <span>Vedi cronologia completa</span>
            <ArrowRight size={13} />
          </button>
        </article>
      </section>

      {/* ── BAND 3: NOTE E PROMEMORIA (COLS 1+2) | RISORSE E ECOSISTEMA (COL 3) ── */}
      <section className="od-band-3" aria-label="Note, promemoria ed ecosistema">
        <article className="od-card od-notes-card">
          <OrbitWaveDecor variant="bottom-edge" />
          <header className="od-card-head od-notes-head">
            <div className="od-card-title">
              <Pin size={16} className="od-card-ico" />
              <h2>Note e promemoria</h2>
            </div>

            <div className="od-notes-controls">
              <div className="od-seg-pills" role="tablist" aria-label="Filtra note e promemoria">
                <button
                  type="button"
                  role="tab"
                  aria-selected={noteFilter === 'all'}
                  className={noteFilter === 'all' ? 'is-active' : ''}
                  onClick={() => setNoteFilter('all')}
                >
                  Tutte
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={noteFilter === 'notes'}
                  className={noteFilter === 'notes' ? 'is-active' : ''}
                  onClick={() => setNoteFilter('notes')}
                >
                  Note
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={noteFilter === 'reminders'}
                  className={noteFilter === 'reminders' ? 'is-active' : ''}
                  onClick={() => setNoteFilter('reminders')}
                >
                  Promemoria
                </button>
              </div>

              <button
                type="button"
                className="od-add-note-btn"
                onClick={() => setAddingNote((v) => !v)}
              >
                <Plus size={13} /> Nota
              </button>
            </div>
          </header>

          {addingNote && (
            <form className="od-inline-note-form" onSubmit={handleSaveNote}>
              <input
                type="text"
                autoFocus
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder={`Scrivi una nota rapida per ${currentScopeProject?.name || 'ORBIT'}…`}
              />
              <button type="submit" disabled={!noteText.trim()}>
                Salva
              </button>
              <button type="button" className="is-cancel" onClick={() => setAddingNote(false)}>
                Annulla
              </button>
            </form>
          )}

          <div className={`od-notes-split ${noteFilter !== 'all' ? 'is-single' : ''}`}>
            {noteFilter !== 'reminders' && (
              <div className="od-notes-col">
                <div className="od-subhead">
                  <Pin size={13} />
                  <span>Note fissate ({pinnedNotes.length})</span>
                </div>
                <div className="od-notes-list">
                  {pinnedNotes.length > 0 ? (
                    pinnedNotes.slice(0, noteFilter === 'all' ? 3 : 5).map((note) => (
                      <button
                        key={note.id}
                        type="button"
                        className="od-note-item"
                        onClick={() => onOpenProjectPanoramica(note.projectId)}
                      >
                        <Pin size={13} className="od-note-pin" />
                        <div className="od-note-text">
                          <strong>{note.title}</strong>
                          <span>{note.subtitle}</span>
                          {note.tags && note.tags.length > 0 && (
                            <div className="od-note-tags">
                              {note.tags.map((tg, idx) => (
                                <span key={idx} className="od-note-tag">
                                  #{tg}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <small>{note.date}</small>
                      </button>
                    ))
                  ) : (
                    <div className="od-empty-box">Nessuna nota salvata. Usa “+ Nota” per aggiungerne una.</div>
                  )}
                </div>
              </div>
            )}

            {noteFilter !== 'notes' && (
              <div className="od-reminders-col">
                <div className="od-subhead">
                  <Bell size={13} />
                  <span>Promemoria in scadenza ({reminders.length})</span>
                </div>
                <div className="od-reminders-list">
                  {reminders.length > 0 ? (
                    reminders.slice(0, noteFilter === 'all' ? 3 : 5).map(({ task, badge, tone }) => (
                      <button
                        key={task.id}
                        type="button"
                        className="od-reminder-item"
                        onClick={() => onOpenTaskInProject(task.id, task.projectId)}
                        title={`Apri ${task.title} nel progetto`}
                      >
                        <span
                          className={`od-check-box ${tone === 'urgent' ? 'is-urgent' : ''}`}
                          aria-hidden="true"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleTaskDoneSandbox(task.id);
                          }}
                          title="Segna come completata"
                        />
                        <span className="od-reminder-title">{task.title}</span>
                        <span className={`od-due-pill is-${tone}`}>{badge}</span>
                      </button>
                    ))
                  ) : (
                    <div className="od-empty-box">Nessun promemoria imminente.</div>
                  )}
                </div>
              </div>
            )}
          </div>
        </article>

        <article className="od-card od-ecosystem-card">
          <header className="od-card-head od-eco-head">
            <div className="od-card-title">
              <Box size={16} className="od-card-ico" />
              <div>
                <h2>Risorse e ecosistema</h2>
                <small className="od-eco-sub">Persone · Strumenti · Dati · Integrazioni</small>
              </div>
            </div>
          </header>

          <div className="od-eco-diagram" role="navigation" aria-label="Ecosistema ORBIT">
            <div className="od-eco-ring" aria-hidden="true" />

            <button
              type="button"
              className="od-eco-node od-eco-node--top"
              onClick={() => navTo('ai-guardian')}
              title="Team & AI Guardian"
            >
              <Users size={20} />
              <span>Team</span>
            </button>

            <button
              type="button"
              className="od-eco-node od-eco-node--left"
              onClick={() => navTo('resource-hub')}
              title={`Strumenti e Resource Hub (${catalogCount} risorse)`}
            >
              <Layers size={20} />
              <span>Strumenti</span>
            </button>

            <button
              type="button"
              className="od-eco-center"
              onClick={() => navTo('projects')}
              title="ORBIT Core — Apri Progetti"
            >
              <strong>ORBIT</strong>
            </button>

            <button
              type="button"
              className="od-eco-node od-eco-node--right"
              onClick={() => navTo('orbit-form')}
              title="ORBIT · BASE FORM (Guida e architettura base per avviare nuovi progetti)"
            >
              <FileText size={20} />
              <span>Base Form</span>
            </button>

            <button
              type="button"
              className="od-eco-node od-eco-node--bl"
              onClick={() => navTo('mcp-hub')}
              title="Integrazioni MCP Hub"
            >
              <Plug size={20} />
              <span>Integrazioni</span>
            </button>

            <button
              type="button"
              className="od-eco-node od-eco-node--br"
              onClick={() => navTo('resource-hub')}
              title="Catalogo risorse del progetto"
            >
              <Layers size={20} />
              <span>Risorse</span>
            </button>
          </div>
        </article>
      </section>
    </div>
  );
};
