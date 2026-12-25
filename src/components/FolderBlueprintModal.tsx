import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  CornerDownRight,
  Cpu,
  ExternalLink,
  GitBranch,
  Globe,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  StickyNote,
  X,
  Zap,
} from 'lucide-react';
import {
  BLUEPRINT_OVERVIEW_SECTION_ID,
  FOLDER_BLUEPRINT_SNAPSHOT,
} from '../data/folderBlueprintSnapshot';
import {
  FUNZIONAMENTO_TAG_COLOR,
  FUNZIONAMENTO_TAG_NAME,
  extractTradingDomain,
  getCardSlotsForParent,
  getWorkingsItems,
  isRepositoryCompanion,
  isTaskFromWorkings,
  type TradingChecklistItem,
  type TradingCompanionSite,
  type TradingGalleryImage,
  type TradingSectionHowToItem,
  type TradingSectionItem,
  type TradingWorkingsItem,
} from '../data/tradingVaultData';

type TaskFilterMode = 'in-corso' | 'fatte' | 'tutte';

interface FolderBlueprintModalProps {
  onClose: () => void;
}

export function FolderBlueprintModal({ onClose }: FolderBlueprintModalProps) {
  const site = FOLDER_BLUEPRINT_SNAPSHOT;
  const sections = site.sections || [];
  const overviewSec =
    sections.find((s) => s.id === BLUEPRINT_OVERVIEW_SECTION_ID) || sections[0];

  const [activeSectionId, setActiveSectionId] = useState<string>(
    overviewSec?.id || BLUEPRINT_OVERVIEW_SECTION_ID
  );

  // Outer card collapse state (matches screenshot: Note, Come usarlo, Tasks, Funzionamento open; Risorse closed)
  const [notesOpen, setNotesOpen] = useState(true);
  const [howToOpen, setHowToOpen] = useState(true);
  const [tasksOpen, setTasksOpen] = useState(true);
  const [workingsOpen, setWorkingsOpen] = useState(true);
  const [resourcesOpen, setResourcesOpen] = useState(false);

  // Resource subgroup toggles
  const [resRepoOpen, setResRepoOpen] = useState(true);
  const [resWebOpen, setResWebOpen] = useState(true);
  const [resImgOpen, setResImgOpen] = useState(true);

  // Tasks filter (defaults to Tutte like the screenshot)
  const [taskFilter, setTaskFilter] = useState<TaskFilterMode>('tutte');

  // Inner card expand state (all start collapsed like the screenshot, interactive to open/close!)
  const [expandedHowToIds, setExpandedHowToIds] = useState<Record<string, boolean>>({});
  const [expandedTaskIds, setExpandedTaskIds] = useState<Record<string, boolean>>({});
  const [expandedWorkingsIds, setExpandedWorkingsIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const activeSec =
    sections.find((s) => s.id === activeSectionId) || overviewSec;

  const parentFolder: TradingSectionItem = useMemo(() => {
    if (!activeSec) return overviewSec;
    if (!activeSec.parentId) return activeSec;
    return sections.find((s) => s.id === activeSec.parentId) || overviewSec;
  }, [activeSec, overviewSec, sections]);

  const scopeSections = useMemo(() => {
    if (!activeSec) return [] as TradingSectionItem[];
    const children = sections.filter((s) => s.parentId === activeSec.id);
    return [activeSec, ...children];
  }, [activeSec, sections]);

  const scopeSectionIdSet = useMemo(
    () => new Set(scopeSections.map((s) => s.id)),
    [scopeSections]
  );

  const visibleNotes = useMemo(
    () => (site.notes || []).filter((n) => n.sectionId && scopeSectionIdSet.has(n.sectionId)),
    [site.notes, scopeSectionIdSet]
  );

  const visibleHowTos = useMemo(() => {
    const out: Array<{ section: TradingSectionItem; item: TradingSectionHowToItem }> = [];
    for (const sec of scopeSections) {
      for (const item of sec.howTos || []) {
        out.push({ section: sec, item });
      }
    }
    return out;
  }, [scopeSections]);

  const visibleTasks = useMemo(() => {
    const out: Array<{ section: TradingSectionItem; task: TradingChecklistItem }> = [];
    for (const sec of scopeSections) {
      for (const task of sec.tasks || []) {
        if (
          taskFilter === 'tutte' ||
          (taskFilter === 'fatte' ? task.done : !task.done)
        ) {
          out.push({ section: sec, task });
        }
      }
    }
    return out;
  }, [scopeSections, taskFilter]);

  const allScopeTasksCount = useMemo(
    () => scopeSections.reduce((acc, s) => acc + (s.tasks || []).length, 0),
    [scopeSections]
  );

  const visibleWorkings = useMemo(() => {
    const out: Array<{
      section: TradingSectionItem;
      item: TradingWorkingsItem;
      idx: number;
      sectionCount: number;
    }> = [];
    for (const sec of scopeSections) {
      const items = getWorkingsItems(sec.workings);
      items.forEach((item, idx) => {
        out.push({ section: sec, item, idx, sectionCount: items.length });
      });
    }
    return out;
  }, [scopeSections]);

  const collectedResources = useMemo(() => {
    const repos: TradingCompanionSite[] = [];
    const websites: TradingCompanionSite[] = [];
    const images: TradingGalleryImage[] = [];
    const seenWeb = new Set<string>();
    const seenImg = new Set<string>();

    const pushWeb = (w: TradingCompanionSite) => {
      const key = (w.url || w.id).trim().toLowerCase();
      if (!key || seenWeb.has(key)) return;
      seenWeb.add(key);
      if (isRepositoryCompanion(w)) repos.push(w);
      else websites.push(w);
    };

    const pushImg = (img: TradingGalleryImage) => {
      const key = img.url || img.id;
      if (!key || seenImg.has(key)) return;
      seenImg.add(key);
      images.push(img);
    };

    for (const sec of scopeSections) {
      for (const w of sec.websites || []) pushWeb(w);
      for (const img of sec.images || []) pushImg(img);
      for (const wItem of getWorkingsItems(sec.workings)) {
        for (const src of wItem.sources || []) pushWeb(src);
      }
      for (const task of sec.tasks || []) {
        for (const w of task.websites || []) pushWeb(w);
        for (const img of task.images || []) pushImg(img);
        for (const sub of task.substeps || []) {
          for (const w of sub.websites || []) pushWeb(w);
          for (const img of sub.images || []) pushImg(img);
        }
      }
    }

    return { repos, websites, images };
  }, [scopeSections]);

  const parentSlots = useMemo(() => {
    const count = parentFolder?.cardCount || 2;
    return getCardSlotsForParent(sections, parentFolder?.id || null, count);
  }, [parentFolder, sections]);

  const allInnerExpanded = useMemo(() => {
    const expandableHowTo = visibleHowTos.filter(({ item }) => (item.steps || []).length > 0);
    const expandableTask = visibleTasks.filter(
      ({ task }) =>
        (task.substeps || []).length > 0 ||
        (task.websites || []).length > 0 ||
        (task.images || []).length > 0
    );
    const expandableWorkings = visibleWorkings.filter(
      ({ item }) => (item.sources || []).length > 0
    );
    const total = expandableHowTo.length + expandableTask.length + expandableWorkings.length;
    if (total === 0) return false;
    return (
      expandableHowTo.every(({ item }) => Boolean(expandedHowToIds[item.id])) &&
      expandableTask.every(({ task }) => Boolean(expandedTaskIds[task.id])) &&
      expandableWorkings.every(({ item }) => Boolean(expandedWorkingsIds[item.id]))
    );
  }, [
    visibleHowTos,
    visibleTasks,
    visibleWorkings,
    expandedHowToIds,
    expandedTaskIds,
    expandedWorkingsIds,
  ]);

  const handleToggleAllInner = () => {
    const next = !allInnerExpanded;
    const nextHowTo: Record<string, boolean> = {};
    const nextTask: Record<string, boolean> = {};
    const nextWork: Record<string, boolean> = {};
    for (const { item } of visibleHowTos) nextHowTo[item.id] = next;
    for (const { task } of visibleTasks) nextTask[task.id] = next;
    for (const { item } of visibleWorkings) nextWork[item.id] = next;
    setExpandedHowToIds(nextHowTo);
    setExpandedTaskIds(nextTask);
    setExpandedWorkingsIds(nextWork);
    if (next) {
      setNotesOpen(true);
      setHowToOpen(true);
      setTasksOpen(true);
      setWorkingsOpen(true);
      setResourcesOpen(true);
    }
  };

  const renderOriginChip = (sec: TradingSectionItem, count?: number) => {
    if (sec.id === activeSec?.id) return null;
    return (
      <button
        type="button"
        className="tvw-child-origin-tag is-subfolder-tag"
        style={{ '--child-accent': sec.color || '#a3e635' } as React.CSSProperties}
        title={`Visualizza ${sec.title.trim()}`}
        onClick={() => setActiveSectionId(sec.id)}
      >
        <span className="tvw-child-origin-dot" />
        {sec.title.trim()}
        {typeof count === 'number' && <span>{count}</span>}
      </button>
    );
  };

  const isViewingCard = Boolean(activeSec?.parentId);

  return (
    <div
      className="orb-blueprint-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="orb-blueprint-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Modello di riferimento cartelle e card"
      >
        <div className="orb-blueprint-modal-bar">
          <div className="orb-blueprint-modal-title">
            <span className="orb-blueprint-modal-icon" aria-hidden="true">
              <LayoutTemplate size={15} />
            </span>
            <strong>Modello di riferimento · Cartelle &amp; Card</strong>
            <span className="orb-blueprint-readonly-pill">
              Riferimento fisso · Apri/chiudi card e sotto-card
            </span>
          </div>
          <div className="orb-blueprint-modal-actions">
            <button
              type="button"
              className="tvw-sec-act-btn is-sm"
              onClick={handleToggleAllInner}
            >
              {allInnerExpanded ? 'Chiudi tutte le sotto-card' : 'Apri tutte le sotto-card'}
            </button>
            <button
              type="button"
              className="orb-blueprint-close-btn"
              aria-label="Chiudi modello di riferimento"
              title="Chiudi (Esc)"
              onClick={onClose}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="orb-blueprint-scroll">
          <div className="orb-blueprint-workbench">
            {/* HERO HEADER (Exact reference layout) */}
            <header className="tvw-wb-hero-header has-hero-cover orb-blueprint-hero">
              <div className="tvw-hero-folder-cover">
                {activeSec?.coverImageUrl ? (
                  <img
                    src={activeSec.coverImageUrl}
                    alt={`Copertina ${activeSec.title}`}
                    className="orb-blueprint-cover-img"
                  />
                ) : (
                  <div className="tvw-hero-cover-empty is-static">
                    <ImageIcon size={20} />
                    <span>Aggiungi copertina</span>
                  </div>
                )}
              </div>

              <div className="tvw-hero-emblem-link orb-blueprint-emblem" aria-hidden="true">
                <span className="orb-blueprint-emblem-mark">TV</span>
              </div>

              <div className="tvw-hero-right-col">
                <div className="tvw-hero-row-top">
                  <div className="tvw-hero-id-line">
                    <button
                      type="button"
                      className="tvw-hero-site-name tvw-hero-crumb-root is-ancestor"
                      onClick={() => setActiveSectionId(overviewSec.id)}
                    >
                      {site.name}
                    </button>
                    <span className="tvw-hero-crumb-sep" aria-hidden="true">/</span>
                    <div className="tvw-hero-crumb-roots-list" role="navigation" aria-label="Cartelle principali">
                      <button
                        type="button"
                        className="tvw-hero-crumb-current is-clickable"
                        aria-current={!isViewingCard ? 'page' : undefined}
                        onClick={() => setActiveSectionId(overviewSec.id)}
                      >
                        {overviewSec.title}
                      </button>
                    </div>
                  </div>

                  <div className="tvw-hero-tags-line">
                    <span className="tvw-project-pill-badge is-hero">Project</span>
                    {isViewingCard && activeSec?.cardSlot && (
                      <span className="tvw-card-slot-badge is-hero">
                        <Layers size={11} />
                        Card {activeSec.cardSlot}/{parentFolder.cardCount || 2}
                      </span>
                    )}
                    <span className="tvw-hero-tag-pill is-accent-cyan">
                      <span className="tvw-hero-tag-dot" style={{ background: '#38bdf8' }} />
                      live signals <span className="tvw-hero-tag-cnt">1</span>
                    </span>
                    <span className="tvw-hero-tag-pill">
                      <span className="tvw-hero-tag-dot" style={{ background: '#a3ff12' }} />
                      live singlas, scanner, open trade <span className="tvw-hero-tag-cnt">1</span>
                    </span>
                    <span className="tvw-hero-tag-pill">
                      <span className="tvw-hero-tag-dot" style={{ background: '#a3ff12' }} />
                      Coingpt <span className="tvw-hero-tag-cnt">1</span>
                    </span>
                    <span className="tvw-hero-tag-pill is-accent-green">
                      <span className="tvw-hero-tag-dot" style={{ background: '#34d399' }} />
                      Funzionamento <span className="tvw-hero-tag-cnt">2</span>
                    </span>
                  </div>

                  <div
                    className="tvw-card-slots-strip"
                    role="navigation"
                    aria-label="Cards della cartella modello"
                  >
                    <button
                      type="button"
                      className={`tvw-card-slots-counter ${isViewingCard ? 'is-clickable' : ''}`}
                      title="Torna a OVERVIEW"
                      onClick={() => setActiveSectionId(overviewSec.id)}
                    >
                      <Layers size={11} />
                      Cards {parentSlots.filter((s) => Boolean(s.section)).length}/{parentSlots.length}
                    </button>
                    {parentSlots.map(({ slot, section }) =>
                      section ? (
                        <button
                          key={slot}
                          type="button"
                          className={`tvw-card-slot-chip is-filled ${
                            activeSec?.id === section.id ? 'is-active' : ''
                          }`}
                          aria-current={activeSec?.id === section.id ? 'page' : undefined}
                          style={{ '--slot-accent': section.color || '#a3ff12' } as React.CSSProperties}
                          onClick={() => setActiveSectionId(section.id)}
                        >
                          <Check size={10} />
                          <span>Card {slot}</span>
                          <span className="tvw-card-slot-chip-name">· {section.title.trim()}</span>
                        </button>
                      ) : null
                    )}
                  </div>
                </div>
              </div>
            </header>

            {/* MAIN BUILDER GRID (Exact visual match to screenshot) */}
            <div className="tvw-sec-body is-builder-layout orb-blueprint-grid">
              {/* 1 · NOTE */}
              <div
                data-builder-card="notes"
                style={{ '--builder-span': 3 } as React.CSSProperties}
                className="tvw-folder-media-plain"
              >
                <div className="tvw-sec-substrip">
                  <section className="tvw-ni-col is-notes" aria-label="Note modello">
                    <div className="tvw-section-head">
                      <button
                        type="button"
                        className="tvw-section-collapse-title"
                        aria-expanded={notesOpen}
                        onClick={() => setNotesOpen((v) => !v)}
                      >
                        {notesOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        <span className="orb-builder-card-icon">
                          <StickyNote size={15} />
                        </span>
                        <strong>Note</strong>
                      </button>
                    </div>
                    {notesOpen && (
                      <div className="tvw-ov-notes-list">
                        {visibleNotes.map((note) => {
                          const linkedSec = sections.find((s) => s.id === note.sectionId);
                          return (
                            <div key={note.id} className="tvw-ov-note-row">
                              <span className={`tvw-ov-note-date is-tone-${note.tone || 'default'}`}>
                                {note.dateLabel}
                              </span>
                              {linkedSec && linkedSec.id !== activeSec?.id && (
                                <button
                                  type="button"
                                  className="tvw-note-sec-tag"
                                  style={{ '--folder-tag-accent': linkedSec.color } as React.CSSProperties}
                                  onClick={() => setActiveSectionId(linkedSec.id)}
                                >
                                  <span
                                    className="tvw-note-sec-dot"
                                    style={{ background: linkedSec.color }}
                                  />
                                  <span>{linkedSec.title.trim()}</span>
                                </button>
                              )}
                              {note.tag && (
                                <span
                                  className="tvw-child-origin-tag tvw-task-tag"
                                  style={{ '--child-accent': note.tagColor || '#a3ff12' } as React.CSSProperties}
                                >
                                  <span className="tvw-child-origin-dot" />
                                  {note.tag}
                                </span>
                              )}
                              <span className="tvw-ov-note-text">{note.text}</span>
                            </div>
                          );
                        })}
                        {visibleNotes.length === 0 && (
                          <div className="tvw-empty-inline">Nessuna nota in questa card.</div>
                        )}
                      </div>
                    )}
                  </section>
                </div>
              </div>

              {/* 2 · COME USARLO */}
              <div
                data-builder-card="howto"
                data-list-cols={!isViewingCard ? '2' : undefined}
                style={{ '--builder-span': 5, '--card-list-cols': 2 } as React.CSSProperties}
                className="tvw-sec-substrip tvw-folder-howto-panel"
              >
                <div className="tvw-section-head">
                  <button
                    type="button"
                    className="tvw-section-collapse-title"
                    aria-expanded={howToOpen}
                    onClick={() => setHowToOpen((v) => !v)}
                  >
                    {howToOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    <span className="orb-builder-card-icon">
                      <Zap size={15} />
                    </span>
                    <strong>COME USARLO ({visibleHowTos.length})</strong>
                  </button>
                </div>
                {howToOpen && (
                  <div className="tvw-howto-list">
                    {visibleHowTos.map(({ section, item }) => {
                      const steps = item.steps || [];
                      const expanded = Boolean(expandedHowToIds[item.id]);
                      const hasSteps = steps.length > 0;
                      const sectionHowToCount = visibleHowTos.filter(
                        (entry) => entry.section.id === section.id
                      ).length;
                      return (
                        <div key={item.id} className="tvw-howto-grid-cell">
                          {(section.id !== activeSec?.id || item.tag) && (
                            <div className="tvw-task-tag-line">
                              {renderOriginChip(section, sectionHowToCount)}
                              {item.tag && (
                                <span
                                  className="tvw-child-origin-tag tvw-task-tag"
                                  style={{ '--child-accent': item.tagColor || '#38bdf8' } as React.CSSProperties}
                                >
                                  <span className="tvw-child-origin-dot" />
                                  {item.tag}
                                </span>
                              )}
                            </div>
                          )}
                          <div className={`tvw-howto-card ${item.done ? 'is-done' : ''} ${hasSteps ? 'has-steps' : ''}`}>
                            <div className="tvw-howto-row">
                              <span className="tvw-checkbox-btn" aria-hidden="true">
                                <span className={`tvw-checkbox ${item.done ? 'is-checked' : ''}`}>
                                  {item.done && <Check size={13} strokeWidth={3} />}
                                </span>
                              </span>
                              <div
                                className="tvw-howto-content"
                                onClick={() =>
                                  hasSteps &&
                                  setExpandedHowToIds((prev) => ({
                                    ...prev,
                                    [item.id]: !expanded,
                                  }))
                                }
                              >
                                <span className="tvw-howto-title">{item.title}</span>
                                {steps.length > 0 && (
                                  <span className="tvw-howto-step-cnt">{steps.length} step</span>
                                )}
                              </div>
                              <div className="tvw-howto-actions">
                                <button
                                  type="button"
                                  className={`tvw-task-folder-toggle ${hasSteps && expanded ? 'is-open' : ''}`}
                                  aria-expanded={hasSteps ? expanded : false}
                                  title={expanded ? 'Chiudi passaggi' : 'Espandi passaggi'}
                                  onClick={() =>
                                    setExpandedHowToIds((prev) => ({
                                      ...prev,
                                      [item.id]: !expanded,
                                    }))
                                  }
                                >
                                  <span>{steps.length}</span>
                                  {hasSteps && expanded ? (
                                    <ChevronDown size={13} />
                                  ) : (
                                    <ChevronRight size={13} />
                                  )}
                                </button>
                              </div>
                            </div>
                            {expanded && hasSteps && (
                              <div className="tvw-howto-steps-wrap">
                                {steps.map((st, idx) => (
                                  <div
                                    key={st.id}
                                    className={`tvw-howto-step-row ${st.done ? 'is-done' : ''}`}
                                  >
                                    <span className="tvw-checkbox-btn" aria-hidden="true">
                                      <span className={`tvw-checkbox is-sm ${st.done ? 'is-checked' : ''}`}>
                                        {st.done && <Check size={11} strokeWidth={3} />}
                                      </span>
                                    </span>
                                    <span className="tvw-howto-step-num">{idx + 1}</span>
                                    <div className="tvw-howto-step-content">
                                      <span className="tvw-howto-step-text">{st.text}</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 3 · TASKS */}
              <div
                data-builder-card="tasks"
                style={{ '--builder-span': 6 } as React.CSSProperties}
                className={`tvw-folder-tasks-panel ${tasksOpen ? 'is-open' : ''}`}
              >
                <div className="tvw-sec-head tvw-sec-folder-head">
                  <div className="tvw-sec-head-left">
                    <button
                      type="button"
                      className="tvw-section-collapse-title"
                      aria-expanded={tasksOpen}
                      onClick={() => setTasksOpen((v) => !v)}
                    >
                      {tasksOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      <span className="orb-builder-card-icon">
                        <Check size={15} />
                      </span>
                      <strong>Tasks</strong>
                      <span className="tvw-sec-pill-cnt">{allScopeTasksCount}</span>
                    </button>
                  </div>
                  {tasksOpen && (
                    <div className="tvw-filter-pills" role="group" aria-label="Filtra task modello">
                      {(
                        [
                          ['in-corso', 'In corso'],
                          ['fatte', 'Fatte'],
                          ['tutte', 'Tutte'],
                        ] as const
                      ).map(([val, label]) => (
                        <button
                          key={val}
                          type="button"
                          className={`tvw-filter-pill ${taskFilter === val ? 'is-active' : ''}`}
                          aria-pressed={taskFilter === val}
                          onClick={() => setTaskFilter(val)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {tasksOpen && (
                  <div className="tvw-sec-body">
                    <div className="tvw-sec-tasks-list">
                      {visibleTasks.map(({ section, task }) => {
                        const substeps = task.substeps || [];
                        const websites = task.websites || [];
                        const images = task.images || [];
                        const reposCount = websites.filter((w) => isRepositoryCompanion(w)).length;
                        const sitesCount = websites.length - reposCount;
                        const totalItems = substeps.length + websites.length + images.length;
                        const expanded = Boolean(expandedTaskIds[task.id]);
                        const fromWorkings = isTaskFromWorkings(task);

                        return (
                          <div key={task.id} className="tvw-tagged-task-wrap">
                            {(section.id !== activeSec?.id || fromWorkings || task.tag) && (
                              <div className="tvw-task-tag-line">
                                {renderOriginChip(section)}
                                {fromWorkings && (
                                  <span
                                    className="tvw-child-origin-tag tvw-task-tag tvw-funzionamento-tag"
                                    style={{ '--child-accent': FUNZIONAMENTO_TAG_COLOR } as React.CSSProperties}
                                  >
                                    <Cpu size={11} />
                                    {FUNZIONAMENTO_TAG_NAME}
                                  </span>
                                )}
                                {task.tag && (
                                  <span
                                    className="tvw-child-origin-tag tvw-task-tag"
                                    style={{ '--child-accent': task.tagColor || '#a3ff12' } as React.CSSProperties}
                                  >
                                    <span className="tvw-child-origin-dot" />
                                    {task.tag}
                                  </span>
                                )}
                              </div>
                            )}

                            <div
                              className={`tvw-sec-task-card tvw-sec-sub-folder ${
                                task.done ? 'is-done' : ''
                              } ${expanded ? 'is-expanded' : ''}`}
                            >
                              <div className="tvw-sec-task-head">
                                <span className="tvw-checkbox-btn" aria-hidden="true">
                                  <span className={`tvw-checkbox ${task.done ? 'is-checked' : ''}`}>
                                    {task.done && <Check size={13} strokeWidth={3} />}
                                  </span>
                                </span>
                                <button
                                  type="button"
                                  className="tvw-sec-task-title-btn"
                                  onClick={() =>
                                    setExpandedTaskIds((prev) => ({
                                      ...prev,
                                      [task.id]: !expanded,
                                    }))
                                  }
                                >
                                  <span className="tvw-step-text">{task.text}</span>
                                  <span className="tvw-task-badges">
                                    <span
                                      className={`tvw-task-badge ${substeps.length > 0 ? 'has-items' : ''}`}
                                      title="Sotto-step"
                                    >
                                      <CornerDownRight size={11} /> {substeps.length}
                                    </span>
                                    <span
                                      className={`tvw-task-badge ${sitesCount > 0 ? 'has-items' : ''}`}
                                      title="Website"
                                    >
                                      <Globe size={11} /> {sitesCount}
                                    </span>
                                    <span
                                      className={`tvw-task-badge ${reposCount > 0 ? 'has-items' : ''}`}
                                      title="Repository"
                                    >
                                      <GitBranch size={11} /> {reposCount}
                                    </span>
                                    <span
                                      className={`tvw-task-badge ${images.length > 0 ? 'has-items is-img' : ''}`}
                                      title="Immagini"
                                    >
                                      <ImageIcon size={11} /> {images.length}
                                    </span>
                                  </span>
                                </button>
                                <div className="tvw-step-row-actions">
                                  <button
                                    type="button"
                                    className={`tvw-task-folder-toggle ${expanded ? 'is-open' : ''}`}
                                    aria-expanded={expanded}
                                    title={expanded ? 'Chiudi task' : 'Apri task'}
                                    onClick={() =>
                                      setExpandedTaskIds((prev) => ({
                                        ...prev,
                                        [task.id]: !expanded,
                                      }))
                                    }
                                  >
                                    <span>{totalItems}</span>
                                    {expanded ? (
                                      <ChevronDown size={13} />
                                    ) : (
                                      <ChevronRight size={13} />
                                    )}
                                  </button>
                                </div>
                              </div>

                              {expanded && (
                                <div className="tvw-sec-task-body">
                                  <div className="tvw-task-col is-substeps">
                                    {substeps.length === 0 ? (
                                      <div className="tvw-task-col-empty">Nessun sotto-step</div>
                                    ) : (
                                      <div className="tvw-task-substeps-list">
                                        {substeps.map((sub, subIdx) => (
                                          <div key={sub.id} className="tvw-substep-item-wrap">
                                            <div
                                              className={`tvw-substep-row ${sub.done ? 'is-done' : ''}`}
                                            >
                                              <span className="tvw-checkbox-btn" aria-hidden="true">
                                                <span
                                                  className={`tvw-checkbox is-sm ${
                                                    sub.done ? 'is-checked' : ''
                                                  }`}
                                                >
                                                  {sub.done && <Check size={11} strokeWidth={3} />}
                                                </span>
                                              </span>
                                              <span className="tvw-substep-num-pill">
                                                {subIdx + 1}.
                                              </span>
                                              <span className="tvw-substep-text">{sub.text}</span>
                                            </div>
                                            {(sub.websites || []).length > 0 && (
                                              <div className="tvw-substep-links-row">
                                                {(sub.websites || []).map((link) => (
                                                  <a
                                                    key={link.id}
                                                    href={link.url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="tvw-substep-link-chip"
                                                  >
                                                    <Globe size={11} />
                                                    <span>{link.name}</span>
                                                    <ExternalLink size={10} />
                                                  </a>
                                                ))}
                                              </div>
                                            )}
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>

                                  <div className="tvw-task-col is-media">
                                    {websites.length === 0 && images.length === 0 ? (
                                      <div className="tvw-task-col-empty">Nessun allegato</div>
                                    ) : (
                                      <>
                                        {images.length > 0 && (
                                          <div className="tvw-task-gallery-grid">
                                            {images.map((img) => (
                                              <div
                                                key={img.id}
                                                className={`tvw-task-img-card ${
                                                  img.kind === 'result' ? 'is-result' : ''
                                                }`}
                                              >
                                                <img src={img.url} alt={img.caption} loading="lazy" decoding="async" />
                                                <span className="tvw-task-img-caption">
                                                  {img.caption}
                                                </span>
                                              </div>
                                            ))}
                                          </div>
                                        )}
                                      </>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                      {visibleTasks.length === 0 && (
                        <div className="tvw-empty-inline">
                          Nessuna task con il filtro selezionato.
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* 4 · FUNZIONAMENTO */}
              <section
                data-builder-card="funzionamento"
                style={{ '--builder-span': 2 } as React.CSSProperties}
                className={`tvw-sec-card tvw-sec-folder ${workingsOpen ? 'is-open' : ''}`}
                aria-label="Funzionamento modello"
              >
                <div className="tvw-sec-head tvw-sec-folder-head">
                  <div className="tvw-sec-head-left">
                    <button
                      type="button"
                      className="tvw-section-collapse-title"
                      aria-expanded={workingsOpen}
                      onClick={() => setWorkingsOpen((v) => !v)}
                    >
                      {workingsOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      <span className="orb-builder-card-icon">
                        <Cpu size={15} />
                      </span>
                      <strong>Funzionamento</strong>
                      <span className="tvw-sec-pill-cnt">{visibleWorkings.length}</span>
                    </button>
                  </div>
                </div>
                {workingsOpen && (
                  <div className="tvw-workings-body">
                    <div className="tvw-workings-sources-list">
                      {visibleWorkings.map(({ section, item, idx, sectionCount }) => {
                        const sources = item.sources || [];
                        const hasSources = sources.length > 0;
                        const expanded = Boolean(expandedWorkingsIds[item.id]);
                        return (
                          <div key={item.id} className="tvw-workings-grid-cell">
                            {section.id !== activeSec?.id && (
                              <div className="tvw-task-tag-line">
                                {renderOriginChip(section, sectionCount)}
                              </div>
                            )}
                            <div
                              className={`tvw-workings-item-card ${item.done ? 'is-done' : ''} ${
                                hasSources && !expanded ? 'is-collapsed' : ''
                              }`}
                            >
                              <div className="tvw-workings-item-head">
                                <span className="tvw-checkbox-btn" aria-hidden="true">
                                  <span
                                    className={`tvw-checkbox ${item.done ? 'is-checked' : ''}`}
                                  >
                                    {item.done && <Check size={13} strokeWidth={3} />}
                                  </span>
                                </span>
                                <span className="tvw-workings-item-num">{idx + 1}</span>
                                <span
                                  className={`tvw-workings-item-title ${
                                    hasSources ? 'is-clickable' : ''
                                  }`}
                                  onClick={() =>
                                    hasSources &&
                                    setExpandedWorkingsIds((prev) => ({
                                      ...prev,
                                      [item.id]: !expanded,
                                    }))
                                  }
                                >
                                  {item.title}
                                </span>
                                {item.detail && (
                                  <span className="tvw-workings-item-detail">{item.detail}</span>
                                )}
                                <div className="tvw-workings-item-actions">
                                  <button
                                    type="button"
                                    className={`tvw-task-folder-toggle ${
                                      hasSources && expanded ? 'is-open' : ''
                                    }`}
                                    aria-expanded={hasSources ? expanded : false}
                                    title={expanded ? 'Chiudi sorgenti' : 'Espandi sorgenti'}
                                    onClick={() =>
                                      setExpandedWorkingsIds((prev) => ({
                                        ...prev,
                                        [item.id]: !expanded,
                                      }))
                                    }
                                  >
                                    <span>{sources.length}</span>
                                    {hasSources && expanded ? (
                                      <ChevronDown size={13} />
                                    ) : (
                                      <ChevronRight size={13} />
                                    )}
                                  </button>
                                </div>
                              </div>

                              {expanded && hasSources && (
                                <div className="tvw-workings-item-sources">
                                  {sources.map((src) => (
                                    <div
                                      key={src.id}
                                      className={`tvw-workings-source-row ${
                                        src.done ? 'is-done' : ''
                                      }`}
                                    >
                                      <span className="tvw-checkbox-btn" aria-hidden="true">
                                        <span
                                          className={`tvw-checkbox is-sm ${
                                            src.done ? 'is-checked' : ''
                                          }`}
                                        >
                                          {src.done && <Check size={11} strokeWidth={3} />}
                                        </span>
                                      </span>
                                      <span className="tvw-workings-source-kind">
                                        {(src.kind || 'sito').toUpperCase()}
                                      </span>
                                      <a
                                        href={src.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="tvw-workings-source-link"
                                      >
                                        <span>{src.name}</span>
                                        <ExternalLink size={11} />
                                      </a>
                                      <span className="tvw-workings-source-domain">
                                        {extractTradingDomain(src.url)}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>

              {/* 5 · RISORSE */}
              <div
                data-builder-card="resources"
                style={{ '--builder-span': 8 } as React.CSSProperties}
                className={`tvw-sec-substrip tvw-resource-split-stack ${
                  resourcesOpen ? '' : 'is-collapsed'
                }`}
              >
                <div className="tvw-resources-group-title">
                  <button
                    type="button"
                    className="tvw-section-collapse-title"
                    aria-expanded={resourcesOpen}
                    onClick={() => setResourcesOpen((v) => !v)}
                  >
                    {resourcesOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    <span className="orb-builder-card-icon">
                      <Layers size={15} />
                    </span>
                    <strong>Risorse</strong>
                  </button>
                  <div className="tvw-resources-inline-toggles">
                    <button
                      type="button"
                      className="tvw-res-inline-pill"
                      onClick={() => {
                        setResourcesOpen(true);
                        setResRepoOpen((v) => !v);
                      }}
                    >
                      <GitBranch size={12} /> ({collectedResources.repos.length})
                    </button>
                    <button
                      type="button"
                      className="tvw-res-inline-pill"
                      onClick={() => {
                        setResourcesOpen(true);
                        setResWebOpen((v) => !v);
                      }}
                    >
                      <Globe size={12} /> ({collectedResources.websites.length})
                    </button>
                    <button
                      type="button"
                      className="tvw-res-inline-pill"
                      onClick={() => {
                        setResourcesOpen(true);
                        setResImgOpen((v) => !v);
                      }}
                    >
                      <ImageIcon size={12} /> ({collectedResources.images.length})
                    </button>
                  </div>
                </div>

                {resourcesOpen && (
                  <div className="orb-blueprint-resources-body">
                    {resWebOpen && collectedResources.websites.length > 0 && (
                      <div className="orb-blueprint-res-group">
                        <span className="orb-blueprint-res-label">
                          <Globe size={12} /> Website ({collectedResources.websites.length})
                        </span>
                        <div className="orb-blueprint-res-chips">
                          {collectedResources.websites.map((w) => (
                            <a
                              key={w.id}
                              href={w.url}
                              target="_blank"
                              rel="noreferrer"
                              className="orb-blueprint-res-chip"
                            >
                              <strong>{w.name}</strong>
                              <span>{extractTradingDomain(w.url)}</span>
                              <ExternalLink size={11} />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                    {resImgOpen && collectedResources.images.length > 0 && (
                      <div className="orb-blueprint-res-group">
                        <span className="orb-blueprint-res-label">
                          <ImageIcon size={12} /> Immagini ({collectedResources.images.length})
                        </span>
                        <div className="orb-blueprint-res-imgs">
                          {collectedResources.images.map((img) => (
                            <div key={img.id} className="orb-blueprint-res-img-card">
                              <img src={img.url} alt={img.caption} loading="lazy" decoding="async" />
                              <span>{img.caption}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {resRepoOpen && collectedResources.repos.length === 0 && (
                      <div className="orb-blueprint-res-empty">
                        Repository (0) · Website ({collectedResources.websites.length}) · Immagini (
                        {collectedResources.images.length})
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
