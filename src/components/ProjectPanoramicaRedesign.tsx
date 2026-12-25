import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NativeModalDialog } from './NativeModalDialog';
import {
  ArrowUpRight,
  Bell,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Edit3,
  Folder,
  FolderOpen,
  Globe,
  ImagePlus,
  Layers,
  ListChecks,
  Loader2,
  Maximize2,
  MessageSquarePlus,
  MoreHorizontal,
  Pin,
  Plus,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import type {
  CatalogResource,
  GalleryVisualItem,
  RealProject,
  RealTask,
  StudioProjectData,
  WorkbenchCommitPayload,
} from '../types';
import { OrbitPlanetMark } from '../ui/OrbitLogo';
import { OrbitWaveDecor } from '../ui/OrbitWaveDecor';
import { isTaskUrgent } from '../ui/semanticStatus';

interface ProjectPanoramicaRedesignProps {
  project: RealProject;
  allProjects: RealProject[];
  projectTasks: RealTask[];
  studio: StudioProjectData;
  catalog: CatalogResource[];
  onSelectProject: (projectId: string) => void;
  onSelectTask: (taskId: string) => void;
  onNavigateTab: (tab: 'form-project' | 'tasks' | 'note' | 'canvas-spaziale' | 'memoria-dati-servizi') => void;
  onToggleTaskDone: (taskId: string) => void;
  onToggleChecklistItem: (taskId: string, checkId: string) => void;
  onAddNote: (text: string, tags?: string[]) => void;
  customGalleryByNode?: Record<string, GalleryVisualItem[]>;
  onCommitWorkbenchChanges?: (payload: WorkbenchCommitPayload) => void;
}

const HEALTH_AREAS: ReadonlyArray<{ id: string; label: string; pattern: RegExp }> = [
  {
    id: 'ui',
    label: 'Funzionalità & UI',
    pattern: /ui|dashboard|cockpit|look|layout|bento|design|widget|visual|style|canvas|rail|topbar|overview|tema|tipograf/i,
  },
  {
    id: 'arch',
    label: 'Architettura & Dati',
    pattern: /architett|core|shell|storage|dati|data|modello|sandbox|vite|port|memoria|wbs|form|albero|struttur/i,
  },
  {
    id: 'api',
    label: 'Integrazioni & API',
    pattern: /api|mcp|ai|agent|integraz|bridge|handoff|hub|source|resource|sync|wizard|catalogo/i,
  },
  {
    id: 'sec',
    label: 'Sicurezza & Privacy',
    pattern: /sicurezz|privacy|isolament|permess|auth|backup|guardian|strict|leakage|health|sandbox/i,
  },
  {
    id: 'qa',
    label: 'Test & Collaudo',
    pattern: /test|collaud|verific|qa|ottimizz|build|e2e|produzion|viewport|type/i,
  },
];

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

function parseHowToLines(task: RealTask): string[] {
  const raw = task.formContent?.procedure?.trim() || task.description?.trim() || '';
  if (!raw) {
    return [
      `Completare l’attività “${task.title}” verificando coerenza con la sezione di appartenenza.`,
      'Controllare dipendenze, stile e responsività nel viewport target.',
      'Validare il risultato finale e marcare i sottopassaggi completati.',
    ];
  }
  const lines = raw
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return lines.length > 0 ? lines : [raw];
}

export const ProjectPanoramicaRedesign: React.FC<ProjectPanoramicaRedesignProps> = ({
  project,
  projectTasks,
  studio,
  onSelectTask,
  onNavigateTab,
  onToggleTaskDone,
  onToggleChecklistItem,
  onAddNote,
  customGalleryByNode,
  onCommitWorkbenchChanges,
}) => {
  // Note & Promemoria state (identical to Dashboard)
  const [noteFilter, setNoteFilter] = useState<'all' | 'notes' | 'reminders'>('all');
  const [addingNote, setAddingNote] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [noteTags, setNoteTags] = useState('Dashboard, Widgets, Tasks');

  // Section -> Tasks interactive filter and accordion state
  const [taskStatusFilter, setTaskStatusFilter] = useState<'all' | 'todo' | 'done'>('all');
  const [expandedSectionIds, setExpandedSectionIds] = useState<Record<string, boolean>>({});
  const [expandedTaskIds, setExpandedTaskIds] = useState<Record<string, boolean>>({});

  // Dual-Column Workbench (Right Card) state
  const [workbenchSectionId, setWorkbenchSectionId] = useState<string>('');
  const [draftTitle, setDraftTitle] = useState<string>('');
  const [draftToggledTasks, setDraftToggledTasks] = useState<Record<string, boolean>>({});
  const [draftNewItems, setDraftNewItems] = useState<Array<{ id: string; title: string; kind: 'task' | 'sub' }>>([]);
  const [draftNewSections, setDraftNewSections] = useState<string[]>([]);
  const [quickItemTitle, setQuickItemTitle] = useState('');
  const [quickItemKind, setQuickItemKind] = useState<'task' | 'sub'>('task');
  const [showNewSectionInput, setShowNewSectionInput] = useState(false);
  const [newSectionTitle, setNewSectionTitle] = useState('');

  // Foto Website + Upload/Website + AI Handoff inside Workbench
  const [showMediaPanel, setShowMediaPanel] = useState(false);
  const [mediaUrlInput, setMediaUrlInput] = useState('');
  const [mediaNameInput, setMediaNameInput] = useState('');
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [draftGalleryItems, setDraftGalleryItems] = useState<GalleryVisualItem[] | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; name: string } | null>(null);

  const [showHandoffPanel, setShowHandoffPanel] = useState(false);
  const [handoffTitle, setHandoffTitle] = useState('');
  const [handoffModel, setHandoffModel] = useState('Antigravity · Gemini');
  const [handoffSummary, setHandoffSummary] = useState('');
  const [draftHandoffSaved, setDraftHandoffSaved] = useState(false);

  const [approveToast, setApproveToast] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Reset filters when switching project
  useEffect(() => {
    setExpandedTaskIds({});
    setWorkbenchSectionId('');
    setDraftToggledTasks({});
    setDraftNewItems([]);
    setDraftNewSections([]);
    setDraftGalleryItems(null);
    setDraftHandoffSaved(false);
    setHandoffSummary('');
    setShowMediaPanel(false);
    setShowHandoffPanel(false);
  }, [project.id]);

  const childrenByParent = useMemo(() => {
    const map = new Map<string, RealTask[]>();
    for (const t of projectTasks) {
      const pid = t.parentId || '__root__';
      const arr = map.get(pid) || [];
      arr.push(t);
      map.set(pid, arr);
    }
    return map;
  }, [projectTasks]);

  const parentIds = useMemo(
    () => new Set(projectTasks.map((t) => t.parentId).filter(Boolean) as string[]),
    [projectTasks]
  );

  const allLeaves = useMemo(() => {
    const l = projectTasks.filter((t) => !parentIds.has(t.id));
    return l.length > 0 ? l : projectTasks;
  }, [projectTasks, parentIds]);

  const doneLeaves = useMemo(() => allLeaves.filter((t) => t.status === 'Completato'), [allLeaves]);
  const ongoingCount = useMemo(() => allLeaves.filter((t) => t.status === 'In corso').length, [allLeaves]);
  const openCount = useMemo(() => allLeaves.filter((t) => t.status !== 'Completato').length, [allLeaves]);
  const progress = allLeaves.length > 0 ? Math.round((doneLeaves.length / allLeaves.length) * 100) : 0;



  // All L1 root sections with their exact descendant leaf pool
  const sections = useMemo(() => {
    const roots = childrenByParent.get('__root__') || [];
    const collectLeaves = (id: string): RealTask[] => {
      const ch = childrenByParent.get(id) || [];
      if (ch.length === 0) {
        const self = projectTasks.find((t) => t.id === id);
        return self ? [self] : [];
      }
      return ch.flatMap((c) => collectLeaves(c.id));
    };
    return roots.map((root) => {
      const subLeaves = collectLeaves(root.id);
      const subDone = subLeaves.filter((t) => t.status === 'Completato').length;
      const pct = subLeaves.length > 0 ? Math.round((subDone / subLeaves.length) * 100) : root.progressPercentage;
      return {
        task: root,
        leaves: subLeaves,
        done: subDone,
        total: subLeaves.length,
        progress: pct,
      };
    });
  }, [childrenByParent, projectTasks]);

  const toggleSection = (id: string) => {
    setExpandedSectionIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const areAllSectionsExpanded = sections.length > 0 && sections.every((s) => expandedSectionIds[s.task.id]);

  const toggleExpandAllSections = () => {
    if (areAllSectionsExpanded) {
      setExpandedSectionIds({});
    } else {
      const allExp: Record<string, boolean> = {};
      sections.forEach((s) => {
        allExp[s.task.id] = true;
      });
      setExpandedSectionIds(allExp);
    }
  };



  // Open first section by default so user sees accordion immediately
  useEffect(() => {
    if (sections.length > 0) {
      setExpandedSectionIds((prev) => {
        if (Object.keys(prev).length > 0) return prev;
        return { [sections[0].task.id]: true };
      });
    }
  }, [sections]);

  // Indicative health by area computed live from real project tasks
  const healthAreas = useMemo(() => {
    return HEALTH_AREAS.map((area) => {
      const matched = allLeaves.filter((t) =>
        area.pattern.test(`${t.title} ${t.description || ''} ${t.category || ''}`)
      );
      const pool = matched.length > 0 ? matched : allLeaves;
      const done = pool.filter((t) => t.status === 'Completato').length;
      const pct = pool.length > 0 ? Math.round((done / pool.length) * 100) : progress;
      return { id: area.id, label: area.label, pct };
    });
  }, [allLeaves, progress]);

  // Notes & Reminders scoped to active project (identical data formatting to Dashboard)
  const pinnedNotes = useMemo(() => {
    const list: Array<{ id: string; title: string; subtitle: string; date: string; tags?: string[] }> = [];
    if (studio.checkpoint?.trim()) {
      list.push({
        id: `cp-${project.id}`,
        title: `Checkpoint · ${project.name}`,
        subtitle: studio.checkpoint.trim(),
        date: shortDate(studio.lastOpened || project.createdAt),
      });
    }
    for (const entry of studio.entries || []) {
      list.push({
        id: `${project.id}-${entry.id}`,
        title: entry.title || entry.text,
        subtitle: `${entry.kind || 'Nota'} · ${project.name}`,
        date: shortDate(entry.at),
        tags: entry.tags,
      });
    }
    return list;
  }, [project, studio]);

  const reminders = useMemo(() => {
    const pool = allLeaves.filter((t) => t.status !== 'Completato');
    const source = pool.length > 0 ? pool : allLeaves;
    return source
      .toSorted((a, b) => (PRIO_WEIGHT[a.priority] ?? 2) - (PRIO_WEIGHT[b.priority] ?? 2))
      .slice(0, 6)
      .map((task) => {
        const urgent = isTaskUrgent(task);
        const badge = task.dueDate ? shortDate(task.dueDate) : task.priority || 'Media';
        const tone =
          urgent || task.priority === 'Critica'
            ? 'urgent'
            : task.priority === 'Alta'
              ? 'warn'
              : 'neutral';
        return { task, badge, tone };
      });
  }, [allLeaves]);

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    const tags = noteTags
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    onAddNote(noteText.trim(), tags.length > 0 ? tags : ['Dashboard', 'Widgets']);
    setNoteText('');
    setAddingNote(false);
  };

  const toggleTaskExpand = (taskId: string) => {
    setExpandedTaskIds((prev) => ({ ...prev, [taskId]: !prev[taskId] }));
  };

  const openTaskInForm = (task: RealTask) => {
    onSelectTask(task.id);
    onNavigateTab('form-project');
  };

  // Workbench active section (defaults to first section, syncs with left card click or dropdown)
  const activeWorkbenchSection = useMemo(() => {
    if (sections.length === 0) return null;
    return sections.find((s) => s.task.id === workbenchSectionId) || sections[0];
  }, [sections, workbenchSectionId]);

  // Keep draftTitle & handoffTitle synced when switching active section
  useEffect(() => {
    if (!activeWorkbenchSection) return;
    setDraftTitle(activeWorkbenchSection.task.title);
    setHandoffTitle(`Handoff · ${activeWorkbenchSection.task.title}`);
    setDraftToggledTasks({});
    setDraftNewItems([]);
    setDraftGalleryItems(null);
    setDraftHandoffSaved(false);
    setHandoffSummary('');
    setShowMediaPanel(false);
    setShowHandoffPanel(false);
  }, [activeWorkbenchSection?.task.id, activeWorkbenchSection?.task.title]);

  const selectWorkbenchSection = (sectionId: string) => {
    setWorkbenchSectionId(sectionId);
  };

  // Resolve Foto Website for the selected section (same source as projects/info/informazioni: customGalleryByNode[nodeId])
  const activeSectionGallery = useMemo(() => {
    if (!activeWorkbenchSection) return [];
    if (draftGalleryItems !== null) return draftGalleryItems;
    return customGalleryByNode?.[activeWorkbenchSection.task.id] || [];
  }, [activeWorkbenchSection, draftGalleryItems, customGalleryByNode]);

  const activePhotoItem = useMemo(() => {
    if (!activeWorkbenchSection) return null;
    if (activeSectionGallery.length > 0) {
      return {
        url: activeSectionGallery[0].url,
        name: activeSectionGallery[0].name || activeWorkbenchSection.task.title,
      };
    }
    const fallbackUrl =
      project.code === 'ORBIT777'
        ? '/personal-design/screenshots/live_preview/real_orbit777_studio_rami.jpg'
        : '';
    return {
      url: fallbackUrl,
      name: `${project.code} · ${activeWorkbenchSection.task.title}`,
    };
  }, [activeWorkbenchSection, activeSectionGallery, project.code]);

  // Live progress inside Workbench (including staged draft toggles and newly added items)
  const wbStats = useMemo(() => {
    if (!activeWorkbenchSection) return { done: 0, total: 0, pct: 0 };
    const existing = activeWorkbenchSection.leaves;
    let done = 0;
    for (const t of existing) {
      const isDone =
        t.id in draftToggledTasks ? draftToggledTasks[t.id] : t.status === 'Completato';
      if (isDone) done += 1;
    }
    const total = existing.length + draftNewItems.length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return { done, total, pct };
  }, [activeWorkbenchSection, draftToggledTasks, draftNewItems]);

  const pendingDraftCount = useMemo(() => {
    if (!activeWorkbenchSection) return 0;
    let count = 0;
    if (draftTitle.trim() && draftTitle.trim() !== activeWorkbenchSection.task.title) count += 1;
    count += Object.keys(draftToggledTasks).length;
    count += draftNewItems.length;
    count += draftNewSections.length;
    if (draftGalleryItems !== null) count += 1;
    if (draftHandoffSaved && handoffSummary.trim()) count += 1;
    return count;
  }, [
    activeWorkbenchSection,
    draftTitle,
    draftToggledTasks,
    draftNewItems,
    draftNewSections,
    draftGalleryItems,
    draftHandoffSaved,
    handoffSummary,
  ]);

  const handleUploadPhotoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeWorkbenchSection) return;
    setIsUploadingPhoto(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Errore lettura file'));
        reader.readAsDataURL(file);
      });
      let finalUrl = dataUrl;
      try {
        const res = await fetch('/api/orbit-777/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: file.name, dataUrl }),
        });
        if (res.ok) {
          const json = await res.json();
          if (json?.url) finalUrl = json.url;
        }
      } catch {
        // Fallback to dataUrl if upload endpoint unavailable
      }
      const nextItem: GalleryVisualItem = {
        id: 'wb-pic-' + Date.now(),
        url: finalUrl,
        name: mediaNameInput.trim() || file.name.replace(/\.[^.]+$/, ''),
        tag: 'Foto Website',
      };
      const base = draftGalleryItems ?? (customGalleryByNode?.[activeWorkbenchSection.task.id] || []);
      setDraftGalleryItems([nextItem, ...base]);
      setMediaNameInput('');
      setShowMediaPanel(false);
    } finally {
      setIsUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddMediaUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkbenchSection || !mediaUrlInput.trim()) return;
    const cleanUrl = mediaUrlInput.trim();
    const nextItem: GalleryVisualItem = {
      id: 'wb-url-' + Date.now(),
      url: cleanUrl,
      name: mediaNameInput.trim() || `${project.code} · ${activeWorkbenchSection.task.title}`,
      tag: 'Website',
    };
    const base = draftGalleryItems ?? (customGalleryByNode?.[activeWorkbenchSection.task.id] || []);
    setDraftGalleryItems([nextItem, ...base]);
    setMediaUrlInput('');
    setMediaNameInput('');
    setShowMediaPanel(false);
  };

  const handleQuickAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const title = quickItemTitle.trim();
    if (!title) return;
    setDraftNewItems((prev) => [
      ...prev,
      { id: 'draft-item-' + Date.now(), title, kind: quickItemKind },
    ]);
    setQuickItemTitle('');
  };

  const handleAddDraftSection = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newSectionTitle.trim();
    if (!title) return;
    setDraftNewSections((prev) => [...prev, title]);
    setNewSectionTitle('');
    setShowNewSectionInput(false);
  };

  const handleDiscardDrafts = () => {
    if (!activeWorkbenchSection) return;
    setDraftTitle(activeWorkbenchSection.task.title);
    setDraftToggledTasks({});
    setDraftNewItems([]);
    setDraftNewSections([]);
    setDraftGalleryItems(null);
    setDraftHandoffSaved(false);
    setHandoffSummary('');
    setShowMediaPanel(false);
    setShowHandoffPanel(false);
  };

  const handleApproveAndSync = () => {
    if (!activeWorkbenchSection || !onCommitWorkbenchChanges) return;
    const payload: WorkbenchCommitPayload = {
      projectId: project.id,
      sectionId: activeWorkbenchSection.task.id,
      approveSectionId: activeWorkbenchSection.task.id,
    };
    if (draftTitle.trim() && draftTitle.trim() !== activeWorkbenchSection.task.title) {
      payload.renameSection = {
        taskId: activeWorkbenchSection.task.id,
        title: draftTitle.trim(),
      };
    }
    if (Object.keys(draftToggledTasks).length > 0) {
      payload.toggledTaskIds = draftToggledTasks;
    }
    if (draftNewItems.length > 0) {
      payload.newItems = draftNewItems.map((it) => ({
        parentId: activeWorkbenchSection.task.id,
        title: it.title,
        kind: it.kind,
      }));
    }
    if (draftNewSections.length > 0) {
      payload.newSections = draftNewSections.map((title) => ({ title }));
    }
    if (draftGalleryItems !== null) {
      payload.galleryUpdate = {
        nodeKey: activeWorkbenchSection.task.id,
        items: draftGalleryItems,
      };
    }
    if (draftHandoffSaved && handoffSummary.trim()) {
      payload.aiHandoff = {
        title: handoffTitle.trim() || `Handoff · ${activeWorkbenchSection.task.title}`,
        aiModel: handoffModel.trim() || 'Antigravity · Gemini',
        summary: handoffSummary.trim(),
      };
    }

    onCommitWorkbenchChanges(payload);
    setDraftToggledTasks({});
    setDraftNewItems([]);
    setDraftNewSections([]);
    setDraftGalleryItems(null);
    setDraftHandoffSaved(false);
    setHandoffSummary('');
    setShowMediaPanel(false);
    setShowHandoffPanel(false);
    setApproveToast('✓ Approvato e aggiornato sul progetto');
    setTimeout(() => setApproveToast(''), 2800);
  };

  // Planet circular progress gauge math
  const ringR = 46;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc * (1 - progress / 100);

  return (
    <div className="op2-page" aria-label={`Panoramica di ${project.name}`}>
      {/* ── TOP ZONE: LEFT (Note e promemoria + Fase del progetto) | RIGHT (Avanzamento reale + 3 KPI) ── */}
      <section className="op2-top-zone">
        {/* LEFT STACK */}
        <div className="op2-top-left">
          {/* 1. Note e promemoria — IDENTICAL to Dashboard card */}
          <article className="od-card od-notes-card op2-notes-card">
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
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                  <input
                    type="text"
                    autoFocus
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder={`Scrivi una nota rapida per ${project.name}…`}
                  />
                  <input
                    type="text"
                    value={noteTags}
                    onChange={(e) => setNoteTags(e.target.value)}
                    placeholder="Tag separati da virgola (es. Dashboard, Widgets, Tasks)…"
                    style={{ fontSize: 11.5, opacity: 0.9 }}
                  />
                </div>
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
                      pinnedNotes.slice(0, noteFilter === 'all' ? 4 : 6).map((note) => (
                        <button
                          key={note.id}
                          type="button"
                          className="od-note-item"
                          onClick={() => onNavigateTab('note')}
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
                      reminders.slice(0, noteFilter === 'all' ? 4 : 6).map(({ task, badge, tone }) => (
                        <button
                          key={task.id}
                          type="button"
                          className="od-reminder-item"
                          onClick={() => openTaskInForm(task)}
                          title={`Apri ${task.title} nella scheda INFO (Studio Rami)`}
                        >
                          <span
                            className={`od-check-box ${tone === 'urgent' ? 'is-urgent' : ''}`}
                            aria-hidden="true"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleTaskDone(task.id);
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
        </div>

        {/* RIGHT STACK: Avanzamento reale (Planet + Ring %) + 3 KPIs */}
        <div className="op2-top-right">
          <article className="op-card op2-planet-hero" aria-label="Avanzamento reale del progetto">
            <OrbitWaveDecor variant="corner-br" />
            <div className="op2-planet-gauge-wrap">
              <svg viewBox="0 0 112 112" className="op2-planet-ring-svg" aria-hidden="true">
                <defs>
                  <linearGradient id="op2RingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="var(--orb-wave-1)" />
                    <stop offset="55%" stopColor="var(--orb-wave-2)" />
                    <stop offset="100%" stopColor="var(--orb-wave-3)" />
                  </linearGradient>
                </defs>
                <circle
                  cx="56"
                  cy="56"
                  r={ringR}
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.18)"
                  strokeWidth="8"
                />
                <circle
                  cx="56"
                  cy="56"
                  r={ringR}
                  fill="none"
                  stroke="url(#op2RingGrad)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringOffset}
                  transform="rotate(-90 56 56)"
                />
              </svg>
              <div className="op2-planet-center">
                <OrbitPlanetMark size={38} />
                <strong className="op2-planet-pct">{progress}%</strong>
              </div>
            </div>

            <div className="op2-planet-stats">
              <span className="op2-eyebrow">AVANZAMENTO REALE</span>
              <div className="op2-fraction">
                <strong>{doneLeaves.length}</strong>
                <span>/ {allLeaves.length}</span>
              </div>
              <small>task finali completate</small>
            </div>
          </article>

          <div className="op-kpi-bar op2-kpi-mini" role="group" aria-label="Conteggi attività progetto">
            <button type="button" className="op-kpi-cell" onClick={() => setTaskStatusFilter('done')}>
              <span className="op-kpi-ico is-green"><CheckCircle2 size={20} /></span>
              <div className="op-kpi-meta">
                <strong>{doneLeaves.length}</strong>
                <span>completate</span>
              </div>
            </button>

            <button type="button" className="op-kpi-cell" onClick={() => setTaskStatusFilter('todo')}>
              <span className="op-kpi-ico is-blue"><Loader2 size={20} /></span>
              <div className="op-kpi-meta">
                <strong>{ongoingCount}</strong>
                <span>in corso</span>
              </div>
            </button>

            <button type="button" className="op-kpi-cell" onClick={() => setTaskStatusFilter('todo')}>
              <span className="op-kpi-ico is-muted"><Circle size={20} /></span>
              <div className="op-kpi-meta">
                <strong>{Math.max(0, allLeaves.length - doneLeaves.length - ongoingCount)}</strong>
                <span>da fare</span>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* ── BOTTOM ZONE: 2 CARDS (LEFT: Accordion Sezioni & Task | RIGHT: Seconda Card Vuota) ── */}
      <section className="op2-bottom-zone" aria-label="Sezioni e task operative del progetto">
        {/* Left Card: Progresso per Sezioni & Aree (Card della stessa dimensione di prima, con accordion) */}
        <article className="op-card op2-sections-card">
          <header className="op-card-head">
            <div className="op-card-title">
              <Layers size={16} className="op-card-ico" />
              <div>
                <span className="op2-mini-eyebrow">STATO AVANZAMENTO · SEZIONI FORM</span>
                <h2>Progresso per Sezioni &amp; Aree</h2>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <div className="op-seg-pills" role="tablist" aria-label="Filtro stato task">
                <button
                  type="button"
                  role="tab"
                  aria-selected={taskStatusFilter === 'all'}
                  className={taskStatusFilter === 'all' ? 'is-active' : ''}
                  onClick={() => setTaskStatusFilter('all')}
                >
                  Tutte ({allLeaves.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={taskStatusFilter === 'todo'}
                  className={taskStatusFilter === 'todo' ? 'is-active' : ''}
                  onClick={() => setTaskStatusFilter('todo')}
                >
                  Da fare ({openCount})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={taskStatusFilter === 'done'}
                  className={taskStatusFilter === 'done' ? 'is-active' : ''}
                  onClick={() => setTaskStatusFilter('done')}
                >
                  Completate ({doneLeaves.length})
                </button>
              </div>

              <button
                type="button"
                className="op2-filter-reset-pill"
                onClick={toggleExpandAllSections}
                title={areAllSectionsExpanded ? 'Chiudi tutte le sezioni' : 'Espandi tutte le sezioni'}
              >
                {areAllSectionsExpanded ? 'Chiudi tutte' : 'Espandi tutte'} ({sections.length})
              </button>
            </div>
          </header>

          <div className="op2-sections-scroll">
            {sections.length > 0 ? (
              sections.map((sec) => {
                const isExpanded = Boolean(expandedSectionIds[sec.task.id]);
                const pctTier =
                  sec.progress <= 33 ? 'low' : sec.progress <= 69 ? 'avg' : 'high';

                const secTasks = sec.leaves.filter((t) => {
                  if (taskStatusFilter === 'todo') return t.status !== 'Completato';
                  if (taskStatusFilter === 'done') return t.status === 'Completato';
                  return true;
                });

                return (
                  <div key={sec.task.id} className="op2-sec-group">
                    <button
                      type="button"
                      className={`op2-sec-pill-row is-tier-${pctTier} ${isExpanded ? 'is-expanded' : ''} ${activeWorkbenchSection?.task.id === sec.task.id ? 'is-wb-selected' : ''}`}
                      aria-expanded={isExpanded}
                      onClick={() => {
                        toggleSection(sec.task.id);
                        selectWorkbenchSection(sec.task.id);
                      }}
                    >
                      <span className="op2-sec-folder-badge" aria-hidden="true">
                        {isExpanded ? <FolderOpen size={15} /> : <Folder size={15} />}
                      </span>

                      <span className="op2-sec-pill-title" title={sec.task.title}>
                        {sec.task.title}
                      </span>

                      <span className="op2-sec-right">
                        <span className="op2-sec-pct-pill">
                          <span>{sec.done}/{sec.total}</span>
                          <strong>{sec.progress}%</strong>
                        </span>
                        <span className="op2-sec-chevron" aria-hidden="true">
                          {isExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                        </span>
                      </span>
                    </button>

                    {/* Accordion Tasks Container (Indented below section, like Image 2 & 3!) */}
                    {isExpanded && (
                      <div className="op2-sec-tasks-container">
                        {secTasks.length > 0 ? (
                          secTasks.map((task) => {
                            const isDone = task.status === 'Completato';
                            const isOpen = Boolean(expandedTaskIds[task.id]);
                            const howToLines = parseHowToLines(task);
                            const checklist = task.checklist || [];
                            const checkDone = checklist.filter((c) => c.done).length;

                            return (
                              <div
                                key={task.id}
                                className={`op2-task-card ${isOpen ? 'is-open' : ''} ${isDone ? 'is-done' : ''}`}
                              >
                                <div className="op2-task-head">
                                  <button
                                    type="button"
                                    className={`op2-task-check ${isDone ? 'is-checked' : ''}`}
                                    aria-label={isDone ? `Riapri ${task.title}` : `Completa ${task.title}`}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onToggleTaskDone(task.id);
                                    }}
                                  >
                                    {isDone && <Check size={12} strokeWidth={3} />}
                                  </button>

                                  <button
                                    type="button"
                                    className="op2-task-summary"
                                    aria-expanded={isOpen}
                                    onClick={() => toggleTaskExpand(task.id)}
                                  >
                                    <div className="op2-task-meta">
                                      <span className={`op2-prio-txt is-${(task.priority || 'Media').toLowerCase()}`}>
                                        {task.priority || 'Media'}
                                      </span>
                                      <span className="op2-pct-txt">{isDone ? '100%' : `${task.progressPercentage}%`}</span>
                                      {task.wbsCode && <span className="op2-wbs-chip">WBS {task.wbsCode}</span>}
                                    </div>
                                    <strong className="op2-task-title" title={task.title}>
                                      {task.title}
                                    </strong>
                                  </button>

                                  <div className="op2-task-actions">
                                    <button
                                      type="button"
                                      className="op2-edit-form-btn"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        openTaskInForm(task);
                                      }}
                                    >
                                      <Edit3 size={11} /> Modifica nel Form
                                    </button>
                                    <button
                                      type="button"
                                      className="op2-expand-arrow-btn"
                                      aria-expanded={isOpen}
                                      aria-label={isOpen ? 'Nascondi Come farla' : 'Mostra Come farla'}
                                      title={isOpen ? 'Nascondi Come farla' : 'Mostra Come farla'}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        toggleTaskExpand(task.id);
                                      }}
                                    >
                                      {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                                    </button>
                                  </div>
                                </div>

                                {isOpen && (
                                  <div className="op2-task-body">
                                    <div className="op2-howto-block">
                                      <div className="op2-howto-label">
                                        <BookOpen size={12} />
                                        <span>COME FARLA</span>
                                      </div>
                                      <div className="op2-howto-lines">
                                        {howToLines.map((line, i) => (
                                          <p key={i}>{line}</p>
                                        ))}
                                      </div>
                                    </div>

                                    {checklist.length > 0 && (
                                      <div className="op2-substeps-box">
                                        <span className="op2-substeps-head">
                                          SOTTOPASSAGGI DA MARCARE ({checkDone}/{checklist.length})
                                        </span>
                                        <ul className="op2-substeps-list">
                                          {checklist.map((item) => (
                                            <li key={item.id} className={item.done ? 'is-done' : ''}>
                                              <button
                                                type="button"
                                                className="op2-substep-btn"
                                                onClick={() => onToggleChecklistItem(task.id, item.id)}
                                              >
                                                <span className={`op2-substep-box ${item.done ? 'is-checked' : ''}`}>
                                                  {item.done && <Check size={10} strokeWidth={3} />}
                                                </span>
                                                <span>{item.text}</span>
                                              </button>
                                            </li>
                                          ))}
                                        </ul>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })
                        ) : (
                          <div className="op-empty" style={{ padding: '8px 12px', fontSize: '12px' }}>
                            {taskStatusFilter === 'todo'
                              ? 'Tutte le task di questa sezione sono completate! ✓'
                              : 'Nessuna task in questa sezione per il filtro selezionato.'}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="op-empty">Nessuna sezione trovata nel progetto.</div>
            )}
          </div>

          {/* Indicative health by area strip */}
          <div className="op2-health-wrap" aria-label="Salute indicativa per area di sviluppo">
            <div className="op2-health-title">Salute Indicativa per Area</div>
            <div className="op2-health-grid">
              {healthAreas.map((area) => (
                <div key={area.id} className="op2-health-tile">
                  <div className="op2-health-top">
                    <span className="op2-health-lbl" title={area.label}>
                      {area.label}
                    </span>
                    <span className="op2-health-pct">{area.pct}%</span>
                  </div>
                  <div className="op2-health-track">
                    <div className="op2-health-fill" style={{ width: `${area.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </article>

        {/* Right Card: Dual-Column Workbench (Proposta C) */}
        <article className="op-card op2-tasks-card op2-wb-card" aria-label="Workbench Sezione">
          {activeWorkbenchSection ? (
            <>
              {/* Top Strip */}
              <div className="op2-wb-top">
                <div className="op2-wb-top-left">
                  <span className="op2-wb-eyebrow">WORKBENCH</span>
                  <select
                    className="op2-wb-select"
                    value={activeWorkbenchSection.task.id}
                    onChange={(e) => selectWorkbenchSection(e.target.value)}
                    aria-label="Seleziona sezione"
                  >
                    {sections.map((s, idx) => (
                      <option key={s.task.id} value={s.task.id}>
                        {s.task.wbsCode || idx + 1} · {s.task.title}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  className="op2-wb-newsec-btn"
                  onClick={() => setShowNewSectionInput((v) => !v)}
                >
                  <Plus size={12} /> Nuova Sezione
                </button>
              </div>

              {showNewSectionInput && (
                <form className="op2-wb-newsec-bar" onSubmit={handleAddDraftSection}>
                  <input
                    type="text"
                    className="op2-wb-input"
                    placeholder="Nome della nuova sezione / cartella..."
                    value={newSectionTitle}
                    onChange={(e) => setNewSectionTitle(e.target.value)}
                    autoFocus
                  />
                  <button type="submit" className="op2-wb-btn-lime">Aggiungi</button>
                  <button
                    type="button"
                    className="op2-wb-btn-ghost"
                    onClick={() => setShowNewSectionInput(false)}
                  >
                    <X size={13} />
                  </button>
                </form>
              )}

              {/* 2-Column Split */}
              <div className="op2-wb-grid">
                {/* INNER LEFT: Foto Website (solo titolo bianco sotto) + Carica Immagini/Website + Salva AI Handoff + Avanzamento */}
                <div className="op2-wb-col-left">
                  <div className="op2-wb-photo-head">
                    <span className="op2-wb-photo-label">
                      <Globe size={13} /> Foto Website
                    </span>
                    <button
                      type="button"
                      className="op2-wb-link-lime"
                      onClick={() => setShowMediaPanel((v) => !v)}
                    >
                      {showMediaPanel ? 'Chiudi' : 'Carica'}
                    </button>
                  </div>

                  {/* Thumbnail preview (same behavior as Foto Website in INFO) */}
                  <div
                    className="op2-wb-thumb"
                    role="button"
                    tabIndex={0}
                    title="Clicca per ingrandire lo screenshot"
                    onClick={() => {
                      if (activePhotoItem?.url) {
                        setLightboxImage({ url: activePhotoItem.url, name: activePhotoItem.name });
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && activePhotoItem?.url) {
                        setLightboxImage({ url: activePhotoItem.url, name: activePhotoItem.name });
                      }
                    }}
                  >
                    {activePhotoItem?.url ? (
                      <>
                        <img src={activePhotoItem.url} alt={activePhotoItem.name} loading="lazy" decoding="async" />
                        <span className="op2-wb-zoom-badge">
                          <Maximize2 size={10} /> Zoom
                        </span>
                      </>
                    ) : (
                      <div className="op2-wb-thumb-empty">
                        <ImagePlus size={20} />
                        <span>Nessuno screenshot caricato</span>
                      </div>
                    )}
                  </div>

                  {/* ONLY white title below image (as requested) */}
                  <div className="op2-wb-photo-title" title={activePhotoItem?.name || ''}>
                    {activePhotoItem?.name}
                  </div>

                  {/* Action 1: Carica immagini / website */}
                  <div className="op2-wb-action-group">
                    <button
                      type="button"
                      className={`op2-wb-action-toggle ${showMediaPanel ? 'is-open' : ''}`}
                      onClick={() => {
                        setShowMediaPanel((v) => !v);
                        setShowHandoffPanel(false);
                      }}
                    >
                      <Upload size={13} />
                      <span>Carica immagine / Website</span>
                      {draftGalleryItems !== null && <span className="op2-wb-draft-dot">Bozza</span>}
                    </button>

                    {showMediaPanel && (
                      <div className="op2-wb-inline-box">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={handleUploadPhotoFile}
                        />
                        <button
                          type="button"
                          className="op2-wb-upload-btn"
                          disabled={isUploadingPhoto}
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <ImagePlus size={13} />
                          <span>{isUploadingPhoto ? 'Caricamento...' : 'Scegli screenshot dal Mac'}</span>
                        </button>
                        <form className="op2-wb-mini-form" onSubmit={handleAddMediaUrl}>
                          <input
                            type="text"
                            className="op2-wb-input"
                            placeholder="Titolo (es. Forma · Carte)"
                            value={mediaNameInput}
                            onChange={(e) => setMediaNameInput(e.target.value)}
                          />
                          <div className="op2-wb-mini-row">
                            <input
                              type="url"
                              className="op2-wb-input"
                              placeholder="URL immagine o website..."
                              value={mediaUrlInput}
                              onChange={(e) => setMediaUrlInput(e.target.value)}
                            />
                            <button type="submit" className="op2-wb-btn-lime">OK</button>
                          </div>
                        </form>
                      </div>
                    )}

                    {/* Action 2: Salva AI Handoff chat */}
                    <button
                      type="button"
                      className={`op2-wb-action-toggle ${showHandoffPanel ? 'is-open' : ''}`}
                      onClick={() => {
                        setShowHandoffPanel((v) => !v);
                        setShowMediaPanel(false);
                      }}
                    >
                      <MessageSquarePlus size={13} />
                      <span>Salva Chat AI Handoff</span>
                      {draftHandoffSaved && handoffSummary.trim() && (
                        <span className="op2-wb-draft-dot">Pronto</span>
                      )}
                    </button>

                    {showHandoffPanel && (
                      <div className="op2-wb-inline-box">
                        <input
                          type="text"
                          className="op2-wb-input"
                          placeholder="Titolo chat handoff..."
                          value={handoffTitle}
                          onChange={(e) => setHandoffTitle(e.target.value)}
                        />
                        <input
                          type="text"
                          className="op2-wb-input"
                          placeholder="Modello AI (es. Antigravity · Gemini)"
                          value={handoffModel}
                          onChange={(e) => setHandoffModel(e.target.value)}
                        />
                        <textarea
                          className="op2-wb-textarea"
                          rows={3}
                          placeholder="Incolla o riassumi il lavoro fatto nella chat AI..."
                          value={handoffSummary}
                          onChange={(e) => setHandoffSummary(e.target.value)}
                        />
                        <button
                          type="button"
                          className="op2-wb-btn-lime"
                          style={{ width: '100%' }}
                          disabled={!handoffSummary.trim()}
                          onClick={() => {
                            if (!handoffSummary.trim()) return;
                            setDraftHandoffSaved(true);
                            setShowHandoffPanel(false);
                          }}
                        >
                          Allega Handoff alla bozza
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Progress footer */}
                  <div className="op2-wb-progress">
                    <div className="op2-wb-progress-row">
                      <span>Avanzamento</span>
                      <strong>
                        {wbStats.done}/{wbStats.total} ({wbStats.pct}%)
                      </strong>
                    </div>
                    <div className="op2-wb-progress-track">
                      <div className="op2-wb-progress-fill" style={{ width: `${wbStats.pct}%` }} />
                    </div>
                  </div>
                </div>

                {/* INNER RIGHT: Rename Section + Tasks/Subcategories + Quick Add + Conferma e Approva */}
                <div className="op2-wb-col-right">
                  <div className="op2-wb-right-top">
                    <div className="op2-wb-rename-row">
                      <input
                        type="text"
                        className="op2-wb-input op2-wb-rename-input"
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        aria-label="Rinomina sezione"
                      />
                      <button
                        type="button"
                        className="op2-wb-btn-ghost"
                        title="Apri scheda completa in INFO"
                        onClick={() => openTaskInForm(activeWorkbenchSection.task)}
                      >
                        <ArrowUpRight size={13} />
                      </button>
                    </div>

                    <div className="op2-wb-list-head">
                      <span>ELEMENTI ({activeWorkbenchSection.leaves.length + draftNewItems.length})</span>
                      {draftNewSections.length > 0 && (
                        <span className="op2-wb-draft-dot">+{draftNewSections.length} sez.</span>
                      )}
                    </div>

                    <div className="op2-wb-items-scroll">
                      {activeWorkbenchSection.leaves.map((task) => {
                        const isDone =
                          task.id in draftToggledTasks
                            ? draftToggledTasks[task.id]
                            : task.status === 'Completato';
                        const isSub = task.category === 'Sottocategoria';
                        return (
                          <div key={task.id} className={`op2-wb-item ${isDone ? 'is-done' : ''}`}>
                            <label className="op2-wb-item-check">
                              <input
                                type="checkbox"
                                checked={isDone}
                                onChange={(e) =>
                                  setDraftToggledTasks((prev) => ({
                                    ...prev,
                                    [task.id]: e.target.checked,
                                  }))
                                }
                              />
                              <span title={task.title}>{task.title}</span>
                            </label>
                            <div className="op2-wb-item-meta">
                              <span className={`op2-wb-kind ${isSub ? 'is-sub' : ''}`}>
                                {isSub ? 'Sub' : 'Task'}
                              </span>
                              <button
                                type="button"
                                className="op2-wb-item-open"
                                title="Apri in INFO"
                                onClick={() => openTaskInForm(task)}
                              >
                                <ArrowUpRight size={11} />
                              </button>
                            </div>
                          </div>
                        );
                      })}

                      {draftNewItems.map((it) => (
                        <div key={it.id} className="op2-wb-item is-draft">
                          <span className="op2-wb-draft-title" title={it.title}>
                            + {it.title}
                          </span>
                          <div className="op2-wb-item-meta">
                            <span className={`op2-wb-kind ${it.kind === 'sub' ? 'is-sub' : ''}`}>
                              {it.kind === 'sub' ? 'Sub' : 'Task'}
                            </span>
                            <button
                              type="button"
                              className="op2-wb-item-open"
                              title="Rimuovi dalla bozza"
                              onClick={() =>
                                setDraftNewItems((prev) => prev.filter((x) => x.id !== it.id))
                              }
                            >
                              <X size={11} />
                            </button>
                          </div>
                        </div>
                      ))}

                      {activeWorkbenchSection.leaves.length === 0 && draftNewItems.length === 0 && (
                        <div className="op-empty" style={{ padding: '10px', fontSize: '12px' }}>
                          Nessuna task ancora. Aggiungine una qui sotto.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Bottom: Quick Add + Approve & Sync */}
                  <div className="op2-wb-right-bottom">
                    <form className="op2-wb-add-row" onSubmit={handleQuickAddItem}>
                      <select
                        className="op2-wb-kind-select"
                        value={quickItemKind}
                        onChange={(e) => setQuickItemKind(e.target.value as 'task' | 'sub')}
                        aria-label="Tipo elemento"
                      >
                        <option value="task">Task</option>
                        <option value="sub">Sub</option>
                      </select>
                      <input
                        type="text"
                        className="op2-wb-input"
                        placeholder="Aggiungi task o sottocategoria..."
                        value={quickItemTitle}
                        onChange={(e) => setQuickItemTitle(e.target.value)}
                      />
                      <button type="submit" className="op2-wb-btn-add" title="Aggiungi alla bozza">
                        <Plus size={14} />
                      </button>
                    </form>

                    <div className="op2-wb-approve-bar">
                      <div className="op2-wb-approve-status">
                        {approveToast ? (
                          <span className="op2-wb-toast">{approveToast}</span>
                        ) : pendingDraftCount > 0 ? (
                          <span className="op2-wb-draft-count">
                            {pendingDraftCount} {pendingDraftCount === 1 ? 'modifica' : 'modifiche'} in bozza
                          </span>
                        ) : (
                          <span className="op2-wb-synced-label">Pronto per approvazione</span>
                        )}
                      </div>
                      <div className="op2-wb-approve-actions">
                        {pendingDraftCount > 0 && (
                          <button
                            type="button"
                            className="op2-wb-btn-ghost"
                            title="Annulla bozze"
                            onClick={handleDiscardDrafts}
                          >
                            <RotateCcw size={12} />
                          </button>
                        )}
                        <button
                          type="button"
                          className="op2-wb-btn-approve"
                          onClick={handleApproveAndSync}
                        >
                          <Check size={13} strokeWidth={2.8} />
                          <span>Conferma e Approva</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="op2-empty-placeholder">
              <span className="op2-empty-ghost-tag">NESSUNA SEZIONE NEL PROGETTO</span>
            </div>
          )}
        </article>
      </section>

      {/* Lightbox Modal for Foto Website */}
      {lightboxImage && (
        <NativeModalDialog
          className="orb-native-lightbox-dialog"
          ariaLabel={lightboxImage.name}
          onClose={() => setLightboxImage(null)}
        >
          <div className="op2-wb-lightbox-card">
            <div className="op2-wb-lightbox-head">
              <strong>{lightboxImage.name}</strong>
              <button
                type="button"
                className="op2-wb-btn-ghost"
                aria-label="Chiudi"
                autoFocus
                onClick={() => setLightboxImage(null)}
              >
                <X size={14} />
              </button>
            </div>
            <img src={lightboxImage.url} alt={lightboxImage.name} className="op2-wb-lightbox-img" decoding="async" />
          </div>
        </NativeModalDialog>
      )}
    </div>
  );
};
