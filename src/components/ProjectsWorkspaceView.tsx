import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Edit3,
  ExternalLink,
  FileText,
  Folder,
  GitBranch,
  Globe,
  Image,
  Info,
  Layers,
  ListChecks,
  Map as MapIcon,
  Maximize2,
  Play,
  Plus,
  RefreshCw,
  Search,
  Server,
  Sparkles,
  StickyNote,
  Target,
  Trash2,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import type {
  CatalogResource,
  FormSectionKey,
  GalleryVisualItem,
  RealProject,
  RealTask,
  StudioProjectData,
} from '../types';
import {
  getAccentForProject,
  getDisplayBadgeForProject,
  suggestResourcesForQuery,
} from '../data/orbitCatalog';
import { StudioRamiFormView } from './StudioRamiFormView';
import { SpatialCanvasView } from './SpatialCanvasView';
import { ProjectPanoramicaRedesign } from './ProjectPanoramicaRedesign';
import { ProjectInfoRedesign, type DetailTabId } from './ProjectInfoRedesign';
import { ProjectTreeCard } from './ProjectTreeCard';

export type ProjectInternalTab =
  | 'panoramica'
  | 'form-project'
  | 'tasks'
  | 'note'
  | 'canvas-spaziale'
  | 'memoria-dati-servizi';

export type FormProjectSubTab =
  | 'scheda-form'
  | 'pics-website-prompt'
  | 'chat-ai-handoff'
  | 'mappa-project';

interface ProjectsWorkspaceViewProps {
  activeProject: RealProject;
  allProjects: RealProject[];
  provaProject: RealProject;
  allTasks: RealTask[];
  studioByProject: Record<string, StudioProjectData>;
  catalog: CatalogResource[];
  selectedTaskId: string;
  taskLaneOverrides: Record<string, 'inbox' | 'today' | 'upcoming' | 'completed'>;
  onSelectProject: (projectId: string) => void;
  onSelectTask: (taskId: string) => void;
  onOpenNewProjectModal: () => void;
  onOpenBuilder: (parentTask: RealTask | null) => void;
  onOpenAskSourceDrawer: () => void;
  onUpdateFormSectionSandbox: (
    taskId: string,
    key: FormSectionKey,
    value: string
  ) => void;
  onToggleApproveFormSandbox: (taskId: string) => void;
  onToggleResourceLinkSandbox: (taskId: string, resourceId: string) => void;
  onToggleChecklistItemSandbox: (taskId: string, checkId: string) => void;
  onAddChecklistItemSandbox: (taskId: string, text: string) => void;
  onToggleTaskDoneSandbox: (taskId: string) => void;
  onSetTaskLaneSandbox: (
    taskId: string,
    lane: 'inbox' | 'today' | 'upcoming' | 'completed'
  ) => void;
  onQuickAddTaskSandbox: (projectId: string, title: string) => void;
  onAddProjectNoteSandbox: (
    projectId: string,
    note: {
      title?: string;
      text: string;
      kind: string;
      tags: string[];
      folderName?: string;
      url?: string;
      picName?: string;
      urls?: Array<{ id: string; label: string; url: string }>;
      pics?: Array<{ id: string; name: string; dataUrl: string }>;
    }
  ) => void;
  onConfirmNoteToFormSandbox: (projectId: string, noteId: string) => void;
  onDeleteNoteSandbox: (projectId: string, noteId: string) => void;
  onAddAiHandoffSandbox: (
    projectId: string,
    handoff: { title: string; aiModel: string; summary: string }
  ) => void;
  customGalleryByNode?: Record<string, GalleryVisualItem[]>;
  onUpdateCustomGallery?: (nodeKey: string, items: GalleryVisualItem[]) => void;
  onCommitWorkbenchChanges?: (
    payload: import('../types').WorkbenchCommitPayload
  ) => void;
}

const DATA_CONTRACTS_ENTITIES: {
  name: string;
  file: string;
  fields: { name: string; type: string; presence: string; rel: string }[];
}[] = [
  {
    name: 'Project',
    file: 'src/model.ts',
    fields: [
      { name: 'active', type: 'boolean', presence: 'Facoltativo', rel: '—' },
      { name: 'lifecycleStatus', type: 'ProjectLifecycleStatus', presence: 'Facoltativo', rel: '—' },
      { name: 'sourceDraftId', type: 'string', presence: 'Facoltativo', rel: 'WizardDraft.id' },
      { name: 'approvedAt', type: 'string', presence: 'Facoltativo', rel: '—' },
      { name: 'approvedPlanHash', type: 'string', presence: 'Facoltativo', rel: '—' },
      { name: 'id', type: 'string', presence: 'Obbligatorio', rel: 'PK logica' },
      { name: 'name', type: 'string', presence: 'Obbligatorio', rel: '—' },
      { name: 'code', type: 'string', presence: 'Obbligatorio', rel: '—' },
      { name: 'description', type: 'string', presence: 'Obbligatorio', rel: '—' },
      { name: 'priority', type: 'Priority', presence: 'Obbligatorio', rel: '—' },
      { name: 'color', type: 'string', presence: 'Obbligatorio', rel: '—' },
      { name: 'createdAt', type: 'string', presence: 'Obbligatorio', rel: '—' },
      { name: 'aiAgent', type: '{name:string;url:string}', presence: 'Facoltativo', rel: '—' },
    ],
  },
  {
    name: 'Task',
    file: 'src/model.ts',
    fields: [
      { name: 'id', type: 'string', presence: 'Obbligatorio', rel: 'PK logica' },
      { name: 'projectId', type: 'string', presence: 'Obbligatorio', rel: 'Project.id' },
      { name: 'parentId', type: 'string | null', presence: 'Obbligatorio', rel: 'Task.id' },
      { name: 'wbsCode', type: 'string', presence: 'Obbligatorio', rel: 'Calcolato da rollup()' },
      { name: 'title', type: 'string', presence: 'Obbligatorio', rel: '—' },
      { name: 'description', type: 'string', presence: 'Obbligatorio', rel: '—' },
      { name: 'priority', type: 'Priority', presence: 'Obbligatorio', rel: '—' },
      { name: 'status', type: 'Status', presence: 'Obbligatorio', rel: '—' },
      { name: 'progressPercentage', type: 'number', presence: 'Obbligatorio', rel: '0..100' },
      { name: 'checklist', type: 'ChecklistItem[]', presence: 'Obbligatorio', rel: 'Sottopassaggi' },
      { name: 'formContent', type: 'Record<FormSectionKey, string>', presence: 'Facoltativo', rel: '8 blocchi FORM' },
      { name: 'formResourceIds', type: 'string[]', presence: 'Facoltativo', rel: 'Resource.id[]' },
      { name: 'formApproved', type: 'boolean', presence: 'Facoltativo', rel: 'Lucchetto scheda' },
    ],
  },
  {
    name: 'WorkspaceSnapshot',
    file: 'src/model.ts',
    fields: [
      { name: 'version', type: '1', presence: 'Obbligatorio', rel: '—' },
      { name: 'revision', type: 'number', presence: 'Obbligatorio', rel: 'Contatore atomico' },
      { name: 'updatedAt', type: 'string', presence: 'Obbligatorio', rel: 'ISO 8601' },
      { name: 'workspace', type: 'Workspace', presence: 'Obbligatorio', rel: 'Payload completo' },
      { name: 'audit', type: 'AuditEntry[]', presence: 'Obbligatorio', rel: 'Log Guardian' },
    ],
  },
  {
    name: 'Resource',
    file: 'src/resourceHubModel.ts',
    fields: [
      { name: 'id', type: 'string', presence: 'Obbligatorio', rel: 'PK logica' },
      { name: 'name', type: 'string', presence: 'Obbligatorio', rel: '—' },
      { name: 'url', type: 'string', presence: 'Obbligatorio', rel: '—' },
      { name: 'kind', type: 'ResourceKind', presence: 'Obbligatorio', rel: 'website | personal-design | mcp' },
      { name: 'tags', type: 'string[]', presence: 'Obbligatorio', rel: 'Categoria + Cosa fa' },
      { name: 'usedIn', type: 'string[]', presence: 'Facoltativo', rel: 'Sezioni Orbit collegate' },
      { name: 'status', type: 'string', presence: 'Obbligatorio', rel: 'active | explore | trash' },
    ],
  },
  {
    name: 'FunctionalMap',
    file: 'src/functionalMapModel.ts',
    fields: [
      { name: 'version', type: 'number', presence: 'Obbligatorio', rel: '—' },
      { name: 'blocks', type: 'FunctionalBlock[]', presence: 'Obbligatorio', rel: 'Nodi mappa progetto' },
      { name: 'connections', type: 'FunctionalConnection[]', presence: 'Obbligatorio', rel: 'Archi PATH / LENS' },
    ],
  },
  {
    name: 'ProjectMemory',
    file: 'src/mission.ts',
    fields: [
      { name: 'checkpoint', type: 'string', presence: 'Obbligatorio', rel: 'Dove ero rimasto' },
      { name: 'nextTaskId', type: 'string', presence: 'Facoltativo', rel: 'Task.id' },
      { name: 'entries', type: 'MemoryEntry[]', presence: 'Obbligatorio', rel: 'Diario Note/Idee' },
      { name: 'prompts', type: 'SavedPrompt[]', presence: 'Obbligatorio', rel: 'Chat AI Handoff' },
      { name: 'resources', type: 'ProjectResource[]', presence: 'Obbligatorio', rel: 'Pics & Website' },
    ],
  },
];

export const ProjectsWorkspaceView: React.FC<ProjectsWorkspaceViewProps> = ({
  activeProject,
  allProjects,
  provaProject,
  allTasks,
  studioByProject,
  catalog,
  selectedTaskId,
  taskLaneOverrides,
  onSelectProject,
  onSelectTask,
  onOpenNewProjectModal,
  onOpenBuilder,
  onOpenAskSourceDrawer,
  onUpdateFormSectionSandbox,
  onToggleApproveFormSandbox,
  onToggleResourceLinkSandbox,
  onToggleChecklistItemSandbox,
  onAddChecklistItemSandbox,
  onToggleTaskDoneSandbox,
  onSetTaskLaneSandbox,
  onQuickAddTaskSandbox,
  onAddProjectNoteSandbox,
  onConfirmNoteToFormSandbox,
  onDeleteNoteSandbox,
  onAddAiHandoffSandbox,
  customGalleryByNode,
  onUpdateCustomGallery,
  onCommitWorkbenchChanges,
}) => {
  const initialTabParam =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('tab') : null;
  const [activeTab, setActiveTab] = useState<ProjectInternalTab>(
    initialTabParam === 'info' || initialTabParam === 'form-project' || initialTabParam === 'note'
      ? 'form-project'
      : initialTabParam === 'tasks'
        ? 'tasks'
          : initialTabParam === 'canvas' || initialTabParam === 'canvas-spaziale'
            ? 'canvas-spaziale'
            : initialTabParam === 'memoria' || initialTabParam === 'memoria-dati-servizi'
              ? 'memoria-dati-servizi'
              : 'panoramica'
  );
  const [formSubTab, setFormSubTab] = useState<FormProjectSubTab>('scheda-form');
  const [infoSubTab, setInfoSubTab] = useState<DetailTabId>(initialTabParam === 'note' ? 'ideas' : 'overview');
  const [studioEditorMode, setStudioEditorMode] = useState(false);
  const [tasksViewMode, setTasksViewMode] = useState<'wbs-vertical' | 'rami-finali'>('wbs-vertical');
  const [tasksSelectedNodeId, setTasksSelectedNodeId] = useState<string>('');
  const [memoriaSubTab, setMemoriaSubTab] = useState<'memoria' | 'modello-dati' | 'servizi'>('memoria');

  // Panoramica Task Finali filter
  const [panoramicaLeafFilter, setPanoramicaLeafFilter] = useState<'todo' | 'done'>('todo');

  // Hero switcher (Note vs Immagine vs Obiettivo) matching user instructions
  const [heroViewMode, setHeroViewMode] = useState<'notes' | 'image' | 'desc'>('notes');
  const [heroNoteIndex, setHeroNoteIndex] = useState(0);
  const [heroPicIndex, setHeroPicIndex] = useState(0);
  const [activeLightboxItem, setActiveLightboxItem] = useState<{
    title: string;
    urlOrText: string;
    path?: string;
  } | null>(null);
  const [copiedHandoffId, setCopiedHandoffId] = useState<string | null>(null);

  // 2.2.2.1 Pics, Website & Prompt state
  const [picTitle, setPicTitle] = useState('');
  const [picUrl, setPicUrl] = useState('');
  const [picWidgetPath, setPicWidgetPath] = useState('orbit/dashboard/project/pic-widget');
  const [picFolder, setPicFolder] = useState('LOOK INTERFACCIA');
  const [savedPicsAndSites, setSavedPicsAndSites] = useState<
    { id: string; kind: 'pic' | 'website' | 'prompt'; title: string; urlOrText: string; path: string; folder: string; tags: string[] }[]
  >([
    {
      id: 'pw-2',
      kind: 'website',
      title: 'Raindrop.io — Modello Albero Cartelle Colorate',
      urlOrText: 'https://app.raindrop.io',
      path: 'orbit/resource-hub/folder-tree + orbit/projects/tasks',
      folder: 'DISPOSIZIONI & COLORI CARTELLE',
      tags: ['Resource Hub', 'Projects › TASK', 'Cartelle'],
    },
    {
      id: 'pw-4',
      kind: 'prompt',
      title: 'Prompt Radice Visiva Obsidian 15px + Ibrido Artone/MagicUI',
      urlOrText:
        'Usa font Atkinson Hyperlegible + Plus Jakarta Sans a 15px (-webkit-font-smoothing: auto), contrasto netto, mini-widget vivi nelle card panoramiche e aree di lettura calme.',
      path: 'orbit/design-root/prompt',
      folder: 'LOOK INTERFACCIA',
      tags: ['Prompt', 'Design Root'],
    },
  ]);

  // 2.2.2.2 Chat AI Handoff state
  const [aiTitle, setAiTitle] = useState('');
  const [aiModel, setAiModel] = useState('Antigravity · Gemini');
  const [aiSummary, setAiSummary] = useState('');

  // 2.2.2.3 Mappa Project state (Immagine 8)
  const [mapMode, setMapMode] = useState<'PATH' | 'LENS'>('PATH');
  const [selectedMapBlockId, setSelectedMapBlockId] = useState<string>('blk-2');

  // 2.3 Tasks state
  const [quickTaskInput, setQuickTaskInput] = useState('');
  const [inspectedTaskId, setInspectedTaskId] = useState<string>('');
  const [newSubtaskText, setNewSubtaskText] = useState('');
  const [inlineSubtaskByTask, setInlineSubtaskByTask] = useState<Record<string, string>>({});

  // 2.4 Note state (Immagine 6 verbatim)
  const [noteFilter, setNoteFilter] = useState<'draft' | 'all'>('draft');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [noteDestFolder, setNoteDestFolder] = useState(`Generale · ${activeProject.name}`);
  const [noteTagsInput, setNoteTagsInput] = useState('Dashboard, Widgets');
  const [noteSiteName, setNoteSiteName] = useState('');
  const [noteSiteUrl, setNoteSiteUrl] = useState('');
  const [noteAttachedUrls, setNoteAttachedUrls] = useState<Array<{ id: string; label: string; url: string }>>([]);
  const [noteAttachedPics, setNoteAttachedPics] = useState<Array<{ id: string; name: string; dataUrl: string }>>([]);
  const notePicInputRef = useRef<HTMLInputElement>(null);
  const [noteToast, setNoteToast] = useState('');

  useEffect(() => {
    if (!noteToast) return;
    const t = setTimeout(() => setNoteToast(''), 3000);
    return () => clearTimeout(t);
  }, [noteToast]);

  // 2.6 Memoria / Modello Dati / Servizi state
  const [checkpointDraft, setCheckpointDraft] = useState(
    studioByProject[activeProject.id]?.checkpoint || ''
  );
  const [diaryKind, setDiaryKind] = useState('Idea');
  const [diaryText, setDiaryText] = useState('');
  const [selectedEntityName, setSelectedEntityName] = useState('Project');
  const [contractTab, setContractTab] = useState<'fields' | 'ts' | 'json'>('fields');
  const [servicePingTime, setServicePingTime] = useState('21/11/2026, 00:35:00');

  const accent = getAccentForProject(activeProject);
  const projectTasks = useMemo(
    () => allTasks.filter((t) => t.projectId === activeProject.id),
    [allTasks, activeProject.id]
  );

  const childrenByParent = useMemo(() => {
    const map = new Map<string, RealTask[]>();
    for (const t of projectTasks) {
      if (!t.parentId) continue;
      const arr = map.get(t.parentId) || [];
      arr.push(t);
      map.set(t.parentId, arr);
    }
    return map;
  }, [projectTasks]);

  const rootSections = useMemo(
    () => projectTasks.filter((t) => t.parentId === null),
    [projectTasks]
  );

  const leafTasks = useMemo(
    () => projectTasks.filter((t) => !(childrenByParent.get(t.id)?.length)),
    [projectTasks, childrenByParent]
  );

  const doneLeafTasks = useMemo(
    () => leafTasks.filter((t) => t.status === 'Completato'),
    [leafTasks]
  );
  const todoLeafTasks = useMemo(
    () => leafTasks.filter((t) => t.status !== 'Completato'),
    [leafTasks]
  );

  const overallPct = useMemo(() => {
    if (!leafTasks.length) return 100;
    return Math.round((doneLeafTasks.length / leafTasks.length) * 100);
  }, [leafTasks.length, doneLeafTasks.length]);

  const nextActionTask = useMemo(
    () =>
      todoLeafTasks[0] ||
      leafTasks[0] ||
      projectTasks[0] ||
      null,
    [todoLeafTasks, leafTasks, projectTasks]
  );

  const studio = studioByProject[activeProject.id] || {
    checkpoint: '',
    nextTaskId: '',
    lastTaskId: '',
    lastOpened: '',
    entries: [],
    prompts: [],
    resources: [],
  };

  const projectNotes = useMemo(() => {
    return studio.entries || [];
  }, [studio.entries]);

  const draftNotes = useMemo(() => {
    return projectNotes.filter((n) => !n.confirmedToForm);
  }, [projectNotes]);

  const projectPics = useMemo(() => {
    return savedPicsAndSites.filter((p) => p.kind === 'pic');
  }, [savedPicsAndSites]);

  const projectHandoffs = useMemo(() => {
    return studio.prompts || [];
  }, [studio.prompts]);

  const latestHandoff = useMemo(() => {
    return projectHandoffs[0] || null;
  }, [projectHandoffs]);

  const linkedResourceCount = useMemo(() => {
    return catalog.length;
  }, [catalog.length]);

  const currentHeroNote = useMemo(() => {
    if (!projectNotes.length) return null;
    return projectNotes[heroNoteIndex] || projectNotes[0];
  }, [projectNotes, heroNoteIndex]);

  const currentHeroPic = useMemo(() => {
    if (!projectPics.length) return null;
    return projectPics[heroPicIndex] || projectPics[0];
  }, [projectPics, heroPicIndex]);

  // Group leaf tasks by parent folder for 2.3 Rami Finali (Immagine 5)
  const leafGroupsByParent = useMemo(() => {
    const byId = new Map(projectTasks.map((t) => [t.id, t]));
    const groups = new Map<
      string,
      { parentId: string; parentTask: RealTask | null; parentTitle: string; leaves: RealTask[] }
    >();

    for (const lf of leafTasks) {
      const parent = lf.parentId ? byId.get(lf.parentId) : null;
      const key = parent ? parent.id : '__root__';
      const title = parent ? parent.title : activeProject.name;
      const g = groups.get(key) || { parentId: key, parentTask: parent || null, parentTitle: title, leaves: [] };
      g.leaves.push(lf);
      groups.set(key, g);
    }
    return Array.from(groups.values());
  }, [projectTasks, leafTasks, activeProject.name]);

  const tasksSelectedNode = useMemo(() => {
    if (!tasksSelectedNodeId) return null;
    return projectTasks.find((t) => t.id === tasksSelectedNodeId) || null;
  }, [tasksSelectedNodeId, projectTasks]);

  const tasksFilteredLeafGroups = useMemo(() => {
    if (!tasksSelectedNodeId) return leafGroupsByParent;

    const target = projectTasks.find((t) => t.id === tasksSelectedNodeId);
    if (!target) return leafGroupsByParent;

    const childrenMap = new Map<string, string[]>();
    for (const t of projectTasks) {
      if (t.parentId) {
        const arr = childrenMap.get(t.parentId) || [];
        arr.push(t.id);
        childrenMap.set(t.parentId, arr);
      }
    }

    const descendantIds = new Set<string>([target.id]);
    const queue = [target.id];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      for (const ch of childrenMap.get(cur) || []) {
        if (!descendantIds.has(ch)) {
          descendantIds.add(ch);
          queue.push(ch);
        }
      }
    }

    const filtered: typeof leafGroupsByParent = [];
    for (const grp of leafGroupsByParent) {
      const matchingLeaves = grp.leaves.filter(
        (l) => descendantIds.has(l.id) || descendantIds.has(l.parentId || '')
      );
      if (matchingLeaves.length > 0) {
        filtered.push({
          parentId: grp.parentId,
          parentTask: grp.parentTask,
          parentTitle: grp.parentTitle,
          leaves: matchingLeaves,
        });
      }
    }
    return filtered.length > 0 ? filtered : leafGroupsByParent;
  }, [tasksSelectedNodeId, leafGroupsByParent, projectTasks]);

  const tasksFilteredPool = useMemo(() => {
    if (!tasksSelectedNodeId) return projectTasks;
    const target = projectTasks.find((t) => t.id === tasksSelectedNodeId);
    if (!target) return projectTasks;

    const childrenMap = new Map<string, string[]>();
    for (const t of projectTasks) {
      if (t.parentId) {
        const arr = childrenMap.get(t.parentId) || [];
        arr.push(t.id);
        childrenMap.set(t.parentId, arr);
      }
    }
    const descendantIds = new Set<string>([target.id]);
    const queue = [target.id];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      for (const ch of childrenMap.get(cur) || []) {
        if (!descendantIds.has(ch)) {
          descendantIds.add(ch);
          queue.push(ch);
        }
      }
    }
    const filtered = projectTasks.filter((t) => descendantIds.has(t.id));
    return filtered.length > 0 ? filtered : projectTasks;
  }, [tasksSelectedNodeId, projectTasks]);

  // 2.3 WBS Vertical columns distribution
  const getTaskLane = (t: RealTask, idx: number): 'inbox' | 'today' | 'upcoming' | 'completed' => {
    if (taskLaneOverrides[t.id]) return taskLaneOverrides[t.id];
    if (idx % 3 === 0) return 'inbox';
    if (idx % 3 === 1) return 'today';
    return 'upcoming';
  };

  const wbsInbox = useMemo(
    () => tasksFilteredPool.filter((t, i) => getTaskLane(t, i) === 'inbox'),
    [tasksFilteredPool, taskLaneOverrides]
  );
  const wbsToday = useMemo(
    () => tasksFilteredPool.filter((t, i) => getTaskLane(t, i) === 'today'),
    [tasksFilteredPool, taskLaneOverrides]
  );
  const wbsUpcoming = useMemo(
    () => tasksFilteredPool.filter((t, i) => getTaskLane(t, i) === 'upcoming'),
    [tasksFilteredPool, taskLaneOverrides]
  );

  const inspectedTask = useMemo(
    () =>
      projectTasks.find((t) => t.id === inspectedTaskId) ||
      wbsToday[0] ||
      wbsInbox[0] ||
      projectTasks[0] ||
      null,
    [projectTasks, inspectedTaskId, wbsToday, wbsInbox]
  );

  const inspectedTaskResources = useMemo(() => {
    if (!inspectedTask) return [];
    const byId = new Map(catalog.map((r) => [r.id, r]));
    const linked = (inspectedTask.formResourceIds || [])
      .map((id) => byId.get(id))
      .filter((r): r is CatalogResource => Boolean(r));
    return linked.length ? linked : suggestResourcesForQuery(inspectedTask.title, catalog).slice(0, 4);
  }, [inspectedTask, catalog]);

  return (
    <div className="orb777-projects-wrap">
      {/* ── COMPACT SINGLE-ROW PROJECTS SUB-BAR (Exact orbit-redesign-isolated geometry) ── */}
      <div className="orb777-proj-subbar">
        <div className="orb777-proj-subbar-left">
          <span className="orb777-proj-select-label">Progetti</span>
          <select
            className="orb777-proj-select"
            aria-label="Seleziona progetto"
            value={activeProject.id}
            onChange={(e) => onSelectProject(e.target.value)}
          >
            {allProjects.map((p) => {
              const pT = allTasks.filter((t) => t.projectId === p.id);
              const pParents = new Set(pT.map((t) => t.parentId).filter(Boolean));
              const pLeaves = pT.filter((t) => !pParents.has(t.id));
              const pool = pLeaves.length ? pLeaves : pT;
              const pDone = pool.filter((t) => t.status === 'Completato').length;
              const pPct = pool.length ? Math.round((pDone / pool.length) * 100) : 0;
              return (
                <option key={p.id} value={p.id}>
                  {p.name} ({pPct}%)
                </option>
              );
            })}
          </select>
        </div>

        <div className="orb777-proj-subbar-tabs" role="tablist" aria-label="Sezioni progetto">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'panoramica'}
            className={`orb777-proj-tab-btn ${activeTab === 'panoramica' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('panoramica')}
          >
            <Layers size={13} /> Panoramica
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'form-project'}
            className={`orb777-proj-tab-btn ${activeTab === 'form-project' ? 'is-info-active' : ''}`}
            onClick={() => {
              setActiveTab('form-project');
              setFormSubTab('scheda-form');
              setStudioEditorMode(false);
              setInfoSubTab('overview');
            }}
          >
            <Info size={13} /> INFO
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'tasks'}
            className={`orb777-proj-tab-btn ${activeTab === 'tasks' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('tasks')}
          >
            <ListChecks size={13} /> Tasks
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'canvas-spaziale'}
            className={`orb777-proj-tab-btn ${activeTab === 'canvas-spaziale' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('canvas-spaziale')}
          >
            <Sparkles size={13} /> Canvas spaziale
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'memoria-dati-servizi'}
            className={`orb777-proj-tab-btn ${activeTab === 'memoria-dati-servizi' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('memoria-dati-servizi')}
          >
            <Database size={13} /> Memoria
          </button>
        </div>

        <div className="orb777-proj-subbar-right">
          <button
            type="button"
            className="orb777-proj-new-btn"
            onClick={onOpenNewProjectModal}
          >
            <Plus size={13} /> Progetto
          </button>
        </div>
      </div>

      {/* 2.1 · PANORAMICA (Unified 1440×820 Redesign Layout) */}
      {activeTab === 'panoramica' && (
        <ProjectPanoramicaRedesign
          project={activeProject}
          allProjects={allProjects}
          projectTasks={projectTasks}
          studio={studio}
          catalog={catalog}
          onSelectProject={onSelectProject}
          onSelectTask={onSelectTask}
          onNavigateTab={(tab) => {
            if (tab === 'note') {
              setActiveTab('form-project');
              setFormSubTab('scheda-form');
              setStudioEditorMode(false);
              setInfoSubTab('ideas');
              return;
            }
            setActiveTab(tab);
            if (tab === 'form-project') {
              setFormSubTab('scheda-form');
              setStudioEditorMode(false);
              setInfoSubTab('overview');
            }
          }}
          onToggleTaskDone={onToggleTaskDoneSandbox}
          onToggleChecklistItem={onToggleChecklistItemSandbox}
          onAddNote={(text, tags) =>
            onAddProjectNoteSandbox(activeProject.id, {
              title: text.slice(0, 64),
              text,
              kind: 'Nota',
              tags: tags && tags.length ? tags : ['Dashboard', 'Widgets'],
            })
          }
          onOpenAskSource={onOpenAskSourceDrawer}
          customGalleryByNode={customGalleryByNode}
          onCommitWorkbenchChanges={onCommitWorkbenchChanges}
        />
      )}

      {/* 2.2 · INFO / FORM PROJECT (Authentic 8 Sub-Tabs: Overview, Procedure, Resources, Visuals, Handoff, Alternatives, Ideas, Prompts) */}
      {activeTab === 'form-project' && !studioEditorMode && (
        <ProjectInfoRedesign
          project={activeProject}
          projectTasks={projectTasks}
          studio={studio}
          catalog={catalog}
          selectedTaskId={selectedTaskId}
          initialSubTab={infoSubTab}
          onAddProjectNote={onAddProjectNoteSandbox}
          onConfirmNoteToForm={onConfirmNoteToFormSandbox}
          onSelectTask={onSelectTask}
          onToggleTaskDone={onToggleTaskDoneSandbox}
          onToggleChecklistItem={onToggleChecklistItemSandbox}
          onOpenStudioEditor={() => setStudioEditorMode(true)}
          onOpenVisualsTab={() => {}}
          onOpenHandoffTab={() => {}}
          onOpenAskSource={onOpenAskSourceDrawer}
          customGalleryByNode={customGalleryByNode}
          onUpdateCustomGallery={onUpdateCustomGallery}
          onUpdateFormSection={onUpdateFormSectionSandbox}
          onToggleApproveForm={onToggleApproveFormSandbox}
          onToggleResourceLink={onToggleResourceLinkSandbox}
          onAddChecklistItem={onAddChecklistItemSandbox}
          onAddAiHandoff={onAddAiHandoffSandbox}
          onAddNote={(text) =>
            onAddProjectNoteSandbox(activeProject.id, {
              title: text.slice(0, 64),
              text,
              kind: 'Nota',
              tags: ['INFO', 'Idee'],
            })
          }
          onDeleteNote={(noteId) => onDeleteNoteSandbox(activeProject.id, noteId)}
        />
      )}

      {activeTab === 'form-project' && studioEditorMode && (
        <div className="prj2-form-container orb777-scroll-panel" style={{ padding: 0 }}>
          <StudioRamiFormView
            isGlobalOrbitFormMode={false}
            activeProject={activeProject}
            provaProject={provaProject}
            allTasks={allTasks}
            catalog={catalog}
            selectedTaskId={selectedTaskId}
            onSelectTask={onSelectTask}
            onSwitchFormScope={() => {}}
            onUpdateFormSectionSandbox={onUpdateFormSectionSandbox}
            onToggleApproveFormSandbox={onToggleApproveFormSandbox}
            onToggleResourceLinkSandbox={onToggleResourceLinkSandbox}
            onToggleChecklistItemSandbox={onToggleChecklistItemSandbox}
            onAddChecklistItemSandbox={onAddChecklistItemSandbox}
            onToggleTaskDoneSandbox={onToggleTaskDoneSandbox}
            onOpenBuilder={onOpenBuilder}
            onOpenAskSourceDrawer={onOpenAskSourceDrawer}
            onCloseStudioEditor={() => setStudioEditorMode(false)}
          />

        </div>
      )}

      {/* ========================================================
          2.3 · TASKS (Mappa Cartelle a sinistra + WBS / Rami Finali a destra)
          ======================================================== */}
      {activeTab === 'tasks' && (
        <div className="prj2-tasks-stage of4-tasks-split-layout">
          {/* Left Tree: Cartelle progetto */}
          <ProjectTreeCard
            project={activeProject}
            projectTasks={projectTasks}
            selectedNodeId={tasksSelectedNodeId}
            onSelectNode={(nodeId) => setTasksSelectedNodeId(nodeId)}
            className="of4-tasks-tree-card"
          />

          {/* Right Area: Switcher bar + Tasks view */}
          <div className="of4-tasks-content-pane">
            <div className="prj2-tasks-switcher-bar">
              <div>
                <span
                  className="kpi-eyebrow"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  2.3 · ESECUZIONE TASKS DEL PROGETTO ({activeProject.name})
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
                  <strong>
                    {tasksSelectedNode
                      ? `Cartella: WBS ${tasksSelectedNode.wbsCode || '—'} · ${tasksSelectedNode.title}`
                      : 'Tutte le cartelle del progetto'}
                  </strong>
                  {tasksSelectedNode && (
                    <button
                      type="button"
                      className="of4-clear-filter-pill"
                      onClick={() => setTasksSelectedNodeId('')}
                      title="Mostra tutte le cartelle"
                    >
                      <X size={11} /> Mostra tutte
                    </button>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button
                  type="button"
                  className="btn-primary-lime"
                  style={{
                    height: 28,
                    padding: '0 12px',
                    fontSize: 11.5,
                    borderRadius: 8,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    cursor: 'pointer',
                  }}
                  onClick={() => onOpenBuilder(tasksSelectedNode || null)}
                  title={
                    tasksSelectedNode
                      ? `Crea nuova task dentro "${tasksSelectedNode.title}"`
                      : `Crea nuova task nel progetto ${activeProject.name}`
                  }
                >
                  <Plus size={12} /> + Nuova Task
                </button>

                <div className="segmented-control">
                  <button
                    type="button"
                    className={`seg-btn ${
                      tasksViewMode === 'wbs-vertical' ? 'active' : ''
                    }`}
                    onClick={() => setTasksViewMode('wbs-vertical')}
                  >
                    📋 WBS a File Verticali (Immagine 4)
                  </button>
                  <button
                    type="button"
                    className={`seg-btn ${
                      tasksViewMode === 'rami-finali' ? 'active' : ''
                    }`}
                    onClick={() => setTasksViewMode('rami-finali')}
                  >
                    🌿 Rami Finali &amp; Sottopassaggi (Immagine 5)
                  </button>
                </div>
              </div>
            </div>

          {/* MODE A: WBS A FILE VERTICALI (Immagine 4) */}
          {tasksViewMode === 'wbs-vertical' && (
            <div className="os-tasks-view" style={{ flex: 1 }}>
              <form
                className="os-quick-capture-bar"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!quickTaskInput.trim()) return;
                  onQuickAddTaskSandbox(activeProject.id, quickTaskInput.trim());
                  setQuickTaskInput('');
                }}
              >
                <Zap size={16} style={{ color: 'var(--accent-primary)' }} />
                <input
                  type="text"
                  placeholder={`Aggiungi task rapida in ${activeProject.name}... [Invio]`}
                  value={quickTaskInput}
                  onChange={(e) => setQuickTaskInput(e.target.value)}
                />
                <button type="submit" className="btn-primary-lime">
                  <Plus size={14} /> + Aggiungi
                </button>
              </form>

              <div className="os-board-stage">
                <div className="os-3columns-grid">
                  {/* Col 1: Inbox */}
                  <div className="os-task-col">
                    <header className="os-col-head">
                      <span>📥 Inbox &amp; Raccolta</span>
                      <span className="os-col-count">{wbsInbox.length}</span>
                    </header>
                    <div className="os-col-scroll">
                      {wbsInbox.map((t) => (
                        <article
                          key={t.id}
                          className={`os-task-card ${
                            inspectedTask?.id === t.id ? 'selected' : ''
                          }`}
                          onClick={() => setInspectedTaskId(t.id)}
                        >
                          <div className="os-card-top">
                            <span
                              className="os-proj-tag"
                              style={{ color: accent, borderColor: `${accent}44` }}
                            >
                              {getDisplayBadgeForProject(activeProject)}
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
                      ))}
                    </div>
                  </div>

                  {/* Col 2: Oggi */}
                  <div className="os-task-col col-today">
                    <header className="os-col-head">
                      <span>⚡ Oggi · Focus Immediato</span>
                      <span className="os-col-count count-today">
                        {wbsToday.length}
                      </span>
                    </header>
                    <div className="os-col-scroll">
                      {wbsToday.map((t) => (
                        <article
                          key={t.id}
                          className={`os-task-card ${
                            inspectedTask?.id === t.id ? 'selected' : ''
                          }`}
                          onClick={() => setInspectedTaskId(t.id)}
                        >
                          <div className="os-card-top">
                            <span
                              className="os-proj-tag"
                              style={{ color: accent, borderColor: `${accent}44` }}
                            >
                              {getDisplayBadgeForProject(activeProject)}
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
                              }}
                            >
                              <Check size={11} /> Completa
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>

                  {/* Col 3: Programmate */}
                  <div className="os-task-col">
                    <header className="os-col-head">
                      <span>📅 Programmate (7 Giorni)</span>
                      <span className="os-col-count">{wbsUpcoming.length}</span>
                    </header>
                    <div className="os-col-scroll">
                      {wbsUpcoming.map((t) => (
                        <article
                          key={t.id}
                          className={`os-task-card ${
                            inspectedTask?.id === t.id ? 'selected' : ''
                          }`}
                          onClick={() => setInspectedTaskId(t.id)}
                        >
                          <div className="os-card-top">
                            <span
                              className="os-proj-tag"
                              style={{ color: accent, borderColor: `${accent}44` }}
                            >
                              {getDisplayBadgeForProject(activeProject)}
                            </span>
                            <span className="os-prio-tag">Pronti</span>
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
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Inspector with Subtask Checkboxes */}
                {inspectedTask && (
                  <aside className="os-task-inspector">
                    <div className="os-insp-head">
                      <span
                        className="os-proj-tag"
                        style={{ color: accent, borderColor: `${accent}44` }}
                      >
                        {activeProject.name}
                      </span>
                      <span className="os-prio-tag">{inspectedTask.priority}</span>
                    </div>
                    <h3 className="os-insp-title">{inspectedTask.title}</h3>
                    <p className="os-insp-desc">
                      {inspectedTask.description || inspectedTask.formContent?.purpose}
                    </p>

                    <div className="os-insp-progress-box">
                      <div className="os-insp-prog-row">
                        <span>Avanzamento Reale</span>
                        <strong>{inspectedTask.progressPercentage}%</strong>
                      </div>
                      <div className="branch-bar-track">
                        <div
                          className="branch-bar-fill"
                          style={{ width: `${inspectedTask.progressPercentage}%` }}
                        />
                      </div>
                    </div>

                    <div className="os-insp-actions">
                      <button
                        type="button"
                        className="btn-primary-lime"
                        onClick={() =>
                          onSetTaskLaneSandbox(inspectedTask.id, 'today')
                        }
                      >
                        <Zap size={13} /> Sposta in Oggi
                      </button>
                      <button
                        type="button"
                        className="btn-secondary-calm"
                        onClick={() => {
                          onSelectTask(inspectedTask.id);
                          setFormSubTab('scheda-form');
                          setActiveTab('form-project');
                        }}
                      >
                        <GitBranch size={13} /> Form Progetto →
                      </button>
                    </div>

                    <div className="os-insp-checklist-sec">
                      <span className="os-insp-sec-title">
                        CHECKLIST SOTTOPASSAGGI (
                        {inspectedTask.checklist.filter((c) => c.done).length}/
                        {inspectedTask.checklist.length})
                      </span>
                      <div className="form-checklist-items">
                        {inspectedTask.checklist.map((chk) => (
                          <div
                            key={chk.id}
                            className={`form-chk-row ${chk.done ? 'done' : ''}`}
                            onClick={() =>
                              onToggleChecklistItemSandbox(
                                inspectedTask.id,
                                chk.id
                              )
                            }
                          >
                            <div
                              className={`leaf-check-btn ${
                                chk.done ? 'checked' : ''
                              }`}
                            >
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
                          if (!newSubtaskText.trim()) return;
                          onAddChecklistItemSandbox(
                            inspectedTask.id,
                            newSubtaskText.trim()
                          );
                          setNewSubtaskText('');
                        }}
                      >
                        <input
                          type="text"
                          placeholder="+ Aggiungi sottopassaggio..."
                          value={newSubtaskText}
                          onChange={(e) => setNewSubtaskText(e.target.value)}
                        />
                        <button type="submit" className="btn-secondary-calm">
                          <Plus size={12} />
                        </button>
                      </form>
                    </div>

                    <div className="os-insp-sources-sec">
                      <span className="os-insp-sec-title">
                        FONTI &amp; RESOURCE HUB COLLEGATE (
                        {inspectedTaskResources.length})
                      </span>
                      <div className="os-insp-sources-list">
                        {inspectedTaskResources.map((res) => (
                          <div key={res.id} className="os-source-item">
                            <span>{res.name}</span>
                            {res.url && res.url.startsWith('http') && (
                              <a
                                href={res.url}
                                target="_blank"
                                rel="noreferrer"
                              >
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
            </div>
          )}

          {/* MODE B: RAMI FINALI CON GUIDA "COME FARLA" & SOTTOPASSAGGI SPUNTABILI (Immagine 5!) */}
          {tasksViewMode === 'rami-finali' && (
            <div className="prj2-ramifinali-scroll">
              {tasksFilteredLeafGroups.map((grp, gIdx) => {
                const doneInGroup = grp.leaves.filter(
                  (l) => l.status === 'Completato'
                ).length;
                return (
                  <section key={gIdx} className="rf5-folder-group">
                    <header className="rf5-folder-head">
                      <div className="rf5-folder-title">
                        <Folder
                          size={16}
                          style={{ color: 'var(--accent-primary)' }}
                        />
                        <strong>{grp.parentTitle}</strong>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <button
                          type="button"
                          className="of4-add-pill"
                          style={{
                            height: 24,
                            padding: '0 8px',
                            fontSize: 11,
                            borderRadius: 6,
                            background: 'rgba(57, 255, 20, 0.08)',
                            border: '1px solid rgba(57, 255, 20, 0.25)',
                            color: 'var(--accent-primary)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            cursor: 'pointer',
                          }}
                          onClick={() => onOpenBuilder(grp.parentTask || null)}
                          title={`Aggiungi nuova task dentro ${grp.parentTitle}`}
                        >
                          <Plus size={11} /> + Task in questa cartella
                        </button>
                        <span className="rf5-folder-count">
                          {doneInGroup}/{grp.leaves.length} completate
                        </span>
                      </div>
                    </header>

                    <div className="rf5-tasks-stack">
                      {grp.leaves.map((lf) => {
                        const isDone = lf.status === 'Completato';
                        const procedureLines = (
                          lf.formContent?.procedure ||
                          '1. Definisci input dati e comportamento del modulo.\n2. Disegna la struttura minima (titolo, valore/lista, azione).\n3. Collega l’aggiornamento in tempo reale con gli altri widget impattati.\n4. Esegui la verifica finale con casi limite (titoli lunghi, 0 elementi, tanti elementi).'
                        )
                          .split('\n')
                          .filter(Boolean);

                        const inlineVal = inlineSubtaskByTask[lf.id] || '';

                        return (
                          <article key={lf.id} className="rf5-task-card">
                            <div className="rf5-task-top">
                              <button
                                type="button"
                                className={`rf5-main-check ${
                                  isDone ? 'checked' : ''
                                }`}
                                onClick={() => onToggleTaskDoneSandbox(lf.id)}
                                title="Marca/Smarca intera Task Finale"
                              >
                                {isDone && <Check size={14} strokeWidth={3} />}
                              </button>

                              <div className="rf5-task-meta">
                                <div className="rf5-meta-tags">
                                  <span className="rf5-prio">{lf.priority}</span>
                                  <span className="rf5-pct">
                                    {lf.progressPercentage}%
                                  </span>
                                </div>
                                <h4 className="rf5-task-title">{lf.title}</h4>
                              </div>

                              <button
                                type="button"
                                className="rf5-edit-btn"
                                onClick={() => {
                                  onSelectTask(lf.id);
                                  setFormSubTab('scheda-form');
                                  setActiveTab('form-project');
                                }}
                              >
                                <Edit3 size={12} /> Modifica nel Form
                              </button>
                            </div>

                            {/* Green-left-bordered COME FARLA box (Immagine 5) */}
                            <div className="rf5-comefarla-box">
                              <div className="rf5-comefarla-label">
                                📖 COME FARLA
                              </div>
                              <div className="rf5-comefarla-steps">
                                {procedureLines.map((line, lIdx) => (
                                  <div key={lIdx}>{line}</div>
                                ))}
                              </div>
                            </div>

                            {/* Sottopassaggi della Task con box da marcare (richiesto dall'utente!) */}
                            <div className="rf5-subtasks-box">
                              <div className="rf5-subtasks-label">
                                SOTTOPASSAGGI DA MARCARE (
                                {lf.checklist.filter((c) => c.done).length}/
                                {lf.checklist.length})
                              </div>

                              <div className="rf5-subtasks-list">
                                {lf.checklist.map((chk) => (
                                  <div
                                    key={chk.id}
                                    className={`rf5-subtask-row ${
                                      chk.done ? 'done' : ''
                                    }`}
                                    onClick={() =>
                                      onToggleChecklistItemSandbox(
                                        lf.id,
                                        chk.id
                                      )
                                    }
                                  >
                                    <span
                                      className={`leaf-check-btn ${
                                        chk.done ? 'checked' : ''
                                      }`}
                                    >
                                      {chk.done && (
                                        <Check size={11} strokeWidth={3} />
                                      )}
                                    </span>
                                    <span>{chk.text}</span>
                                  </div>
                                ))}
                              </div>

                              <form
                                className="rf5-subtask-add"
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  if (!inlineVal.trim()) return;
                                  onAddChecklistItemSandbox(
                                    lf.id,
                                    inlineVal.trim()
                                  );
                                  setInlineSubtaskByTask((prev) => ({
                                    ...prev,
                                    [lf.id]: '',
                                  }));
                                }}
                              >
                                <input
                                  type="text"
                                  placeholder="+ Aggiungi nuovo sottopassaggio da marcare..."
                                  value={inlineVal}
                                  onChange={(e) =>
                                    setInlineSubtaskByTask((prev) => ({
                                      ...prev,
                                      [lf.id]: e.target.value,
                                    }))
                                  }
                                />
                                <button
                                  type="submit"
                                  className="btn-secondary-calm"
                                >
                                  + Aggiungi passo
                                </button>
                              </form>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
          </div>
        </div>
      )}

      {/* ========================================================
          2.4 · NOTE (Immagine 6 verbatim!)
          ======================================================== */}
      {activeTab === 'note' && (
        <div className="prj2-note-stage">
          {/* Top Banner Card */}
          <div className="note6-banner-card">
            <div>
              <span
                className="kpi-eyebrow"
                style={{ color: 'var(--accent-primary)' }}
              >
                AREA BOZZE &amp; IDEE · ZERO AUTOMATISMI
              </span>
              <h2 className="note6-banner-title">Note di {activeProject.name}</h2>
              <p className="note6-banner-desc">
                Scrivi appunti, salva link di website e carica screenshot qui.{' '}
                <strong>
                  Nulla entra nel Form Progetto finché non clicchi tu "Conferma nel Form Progetto"
                </strong>{' '}
                — se domani cambi idea, clicchi Elimina e resta tutto pulito!
              </p>
            </div>

            <div className="note6-banner-actions">
              <div className="segmented-control">
                <button
                  type="button"
                  className={`seg-btn ${noteFilter === 'draft' ? 'active' : ''}`}
                  onClick={() => setNoteFilter('draft')}
                >
                  In bozza (
                  {
                    studio.entries.filter((e) => !e.confirmedToForm).length
                  }
                  )
                </button>
                <button
                  type="button"
                  className={`seg-btn ${noteFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setNoteFilter('all')}
                >
                  Tutte ({studio.entries.length})
                </button>
              </div>
              <button
                type="button"
                className="btn-secondary-calm"
                onClick={() => {
                  setFormSubTab('scheda-form');
                  setActiveTab('form-project');
                }}
              >
                Apri Form Progetto
              </button>
            </div>
          </div>

          {/* 2-Column Layout: Left NUOVA NOTA RAPIDA | Right Bozze in attesa di conferma */}
          <div className="note6-2col-grid">
            {/* Left Form */}
            <form
              className="note6-form-card"
              onSubmit={(e) => {
                e.preventDefault();
                if (!noteTitle.trim() && !noteBody.trim() && noteAttachedUrls.length === 0 && noteAttachedPics.length === 0) return;
                const tags = noteTagsInput
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean);
                const fullText = noteBody.trim() || noteTitle.trim();
                onAddProjectNoteSandbox(activeProject.id, {
                  title: noteTitle.trim() || 'Appunto rapido',
                  text: fullText,
                  kind: 'Bozza',
                  tags: tags.length ? tags : ['Projects'],
                  folderName: noteDestFolder,
                  urls: noteAttachedUrls,
                  pics: noteAttachedPics,
                });
                setNoteTitle('');
                setNoteBody('');
                setNoteAttachedUrls([]);
                setNoteAttachedPics([]);
                setNoteToast('Nota salvata in bozza.');
              }}
            >
              <span
                className="kpi-eyebrow"
                style={{ color: 'var(--accent-primary)' }}
              >
                NUOVA NOTA RAPIDA
              </span>

              <input
                type="text"
                placeholder="Titolo idea / appunto (es. Idea widget calendario)..."
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
              />

              <textarea
                rows={4}
                placeholder="Scrivi liberamente cosa ti viene in mente..."
                value={noteBody}
                onChange={(e) => setNoteBody(e.target.value)}
              />

              <div className="note6-2fields">
                <label className="builder-field-label">
                  <span>Cartella destinazione (opzionale)</span>
                  <select
                    value={noteDestFolder}
                    onChange={(e) => setNoteDestFolder(e.target.value)}
                  >
                    <option value={`Generale · ${activeProject.name}`}>
                      Generale · {activeProject.name}
                    </option>
                    {projectTasks.slice(0, 20).map((t) => (
                      <option key={t.id} value={`${activeProject.name} › ${t.title}`}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="builder-field-label">
                  <span>Tag (separati da virgola)</span>
                  <input
                    type="text"
                    placeholder="Dashboard, Widgets, Idea"
                    value={noteTagsInput}
                    onChange={(e) => setNoteTagsInput(e.target.value)}
                  />
                </label>
              </div>

              {/* Quick Tag Pills */}
              <div className="note6-quick-tags">
                {[
                  'Dashboard',
                  'Widgets',
                  'Projects',
                  'Tasks',
                  'Resource Hub',
                  'Form',
                  'Note',
                ].map((tg) => (
                  <button
                    key={tg}
                    type="button"
                    className="note6-tag-chip"
                    onClick={() =>
                      setNoteTagsInput((prev) =>
                        prev ? `${prev}, ${tg}` : tg
                      )
                    }
                  >
                    + {tg}
                  </button>
                ))}
              </div>

              {/* Allega Website / URL */}
              <div className="note6-attach-box">
                <span className="note6-attach-lbl">
                  <Globe size={12} /> ALLEGA WEBSITE / URL
                </span>
                <div className="note6-url-row">
                  <input
                    type="text"
                    placeholder="Nome sito"
                    value={noteSiteName}
                    onChange={(e) => setNoteSiteName(e.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="https://..."
                    value={noteSiteUrl}
                    onChange={(e) => setNoteSiteUrl(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn-secondary-calm"
                    onClick={() => {
                      if (!noteSiteUrl.trim()) return;
                      const safeUrl = /^https?:\/\//i.test(noteSiteUrl.trim())
                        ? noteSiteUrl.trim()
                        : `https://${noteSiteUrl.trim()}`;
                      const label = noteSiteName.trim() || safeUrl.replace(/^https?:\/\//, '').slice(0, 32);
                      setNoteAttachedUrls((prev) => [
                        ...prev,
                        { id: 'u-' + Date.now(), label, url: safeUrl },
                      ]);
                      setNoteSiteName('');
                      setNoteSiteUrl('');
                    }}
                  >
                    +
                  </button>
                </div>
                {noteAttachedUrls.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                    {noteAttachedUrls.map((u) => (
                      <span
                        key={u.id}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '3px 8px',
                          borderRadius: 6,
                          background: 'rgba(57, 255, 20, 0.08)',
                          border: '1px solid rgba(57, 255, 20, 0.25)',
                          color: '#39ff14',
                          fontSize: 12,
                        }}
                      >
                        <Globe size={11} /> {u.label}
                        <button
                          type="button"
                          onClick={() => setNoteAttachedUrls((prev) => prev.filter((x) => x.id !== u.id))}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#ef4444',
                            cursor: 'pointer',
                            padding: '0 2px',
                            fontWeight: 800,
                          }}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Allega Pics / Screenshot */}
              <div className="note6-attach-box">
                <span className="note6-attach-lbl">
                  <Image size={12} /> ALLEGA PICS / SCREENSHOT
                </span>
                <input
                  ref={notePicInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    if (e.target.files) {
                      for (const file of Array.from(e.target.files)) {
                        const reader = new FileReader();
                        reader.onload = () => {
                          setNoteAttachedPics((prev) => [
                            ...prev,
                            {
                              id: 'p-' + Date.now() + Math.random().toString(36).slice(2, 6),
                              name: file.name,
                              dataUrl: reader.result as string,
                            },
                          ]);
                        };
                        reader.readAsDataURL(file);
                      }
                      e.target.value = '';
                    }
                  }}
                />
                <button
                  type="button"
                  className="note6-upload-btn"
                  onClick={() => notePicInputRef.current?.click()}
                >
                  <Upload size={13} /> ↑ Carica immagini ({noteAttachedPics.length})
                </button>
                {noteAttachedPics.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                    {noteAttachedPics.map((p) => (
                      <div
                        key={p.id}
                        style={{
                          position: 'relative',
                          width: 54,
                          height: 38,
                          borderRadius: 6,
                          overflow: 'hidden',
                          border: '1px solid rgba(255, 255, 255, 0.2)',
                          background: '#000',
                        }}
                      >
                        <img
                          src={p.dataUrl}
                          alt={p.name}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        <button
                          type="button"
                          onClick={() => setNoteAttachedPics((prev) => prev.filter((x) => x.id !== p.id))}
                          style={{
                            position: 'absolute',
                            top: 1,
                            right: 1,
                            width: 14,
                            height: 14,
                            borderRadius: '50%',
                            background: 'rgba(0,0,0,0.7)',
                            color: '#ff4d4f',
                            border: 'none',
                            fontSize: 10,
                            lineHeight: '12px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button type="submit" className="note6-submit-lime">
                <FileText size={14} /> Salva Nota in Bozza
              </button>
            </form>

            {/* Right List of Draft / Saved Notes */}
            <div className="note6-list-col">
              {(noteFilter === 'draft'
                ? studio.entries.filter((e) => !e.confirmedToForm)
                : studio.entries
              ).length === 0 ? (
                <div className="note-empty-state">
                  <StickyNote size={28} className="note-empty-ico" />
                  <h4>Nessuna bozza in attesa</h4>
                  <p>Compila il modulo a sinistra e premi "Salva Nota in Bozza" per registrare un nuovo appunto.</p>
                </div>
              ) : (
                (noteFilter === 'draft'
                  ? studio.entries.filter((e) => !e.confirmedToForm)
                  : studio.entries
                ).map((entry) => (
                  <article key={entry.id} className="note6-item-card">
                    <span className="note6-draft-eyebrow">
                      {entry.confirmedToForm
                        ? '✓ Confermata nel Form Progetto'
                        : 'Bozza in attesa di conferma'}
                    </span>
                    <h3 className="note6-item-title">
                      {entry.title || entry.text.split(' — ')[0].slice(0, 48)}
                    </h3>
                    <div className="note6-item-dest">
                      📁 Destinazione: {entry.folderName || `${activeProject.name} › Generale`}
                    </div>
                    <p className="note6-item-desc">{entry.text}</p>

                    {/* Attached URLs */}
                    {entry.urls && entry.urls.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '6px 0' }}>
                        {entry.urls.map((u) => (
                          <a
                            key={u.id}
                            href={u.url}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              padding: '3px 8px',
                              borderRadius: 6,
                              background: 'rgba(57, 255, 20, 0.08)',
                              border: '1px solid rgba(57, 255, 20, 0.25)',
                              color: '#39ff14',
                              fontSize: 11.5,
                              textDecoration: 'none',
                            }}
                          >
                            <Globe size={11} /> {u.label} <ExternalLink size={10} />
                          </a>
                        ))}
                      </div>
                    )}

                    {/* Attached Pics */}
                    {entry.pics && entry.pics.length > 0 && (
                      <div style={{ display: 'flex', gap: 8, margin: '6px 0', overflowX: 'auto' }}>
                        {entry.pics.map((p) => (
                          <div
                            key={p.id}
                            style={{
                              width: 72,
                              height: 48,
                              borderRadius: 6,
                              overflow: 'hidden',
                              background: '#000',
                              border: '1px solid rgba(255, 255, 255, 0.1)',
                              flexShrink: 0,
                            }}
                          >
                            <img
                              src={p.dataUrl}
                              alt={p.name}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="note6-item-tags">
                      {(entry.tags || ['Projects']).map((tg, idx) => (
                        <span key={idx} className="note6-green-tag">
                          #{tg}
                        </span>
                      ))}
                    </div>
                    <div className="note6-item-actions">
                      {!entry.confirmedToForm && (
                        <button
                          type="button"
                          className="btn-primary-lime"
                          onClick={() => {
                            onConfirmNoteToFormSandbox(
                              activeProject.id,
                              entry.id
                            );
                            setNoteToast('✓ Nota confermata nel Form Progetto!');
                          }}
                        >
                          <Check size={13} /> Conferma nel Form Progetto
                        </button>
                      )}
                      <button
                        type="button"
                        className="note6-delete-btn"
                        onClick={() => {
                          onDeleteNoteSandbox(activeProject.id, entry.id);
                          setNoteToast('Nota eliminata.');
                        }}
                      >
                        <Trash2 size={13} /> Elimina
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          2.5 · CANVAS SPAZIALE (Immagine 7)
          ======================================================== */}
      {activeTab === 'canvas-spaziale' && (
        <SpatialCanvasView
          project={activeProject}
          projectTasks={projectTasks}
          catalog={catalog}
          selectedTaskId={selectedTaskId}
          onSelectTask={onSelectTask}
          onOpenInStudioRami={(tid) => {
            if (tid) onSelectTask(tid);
            setFormSubTab('scheda-form');
            setActiveTab('form-project');
          }}
          onOpenBuilder={onOpenBuilder}
          onToggleTaskDoneSandbox={onToggleTaskDoneSandbox}
        />
      )}

      {/* ========================================================
          2.6 · MEMORIA + MODELLO DATI + SERVIZI E CONFIGURAZIONE (Immagini 9, 10, 11)
          ======================================================== */}
      {activeTab === 'memoria-dati-servizi' && (
        <div className="prj2-mds-stage">
          <div className="prj2-form-subbar">
            <div className="prj2-form-pill-group">
              <button
                type="button"
                className={`prj2-form-subpill ${
                  memoriaSubTab === 'memoria' ? 'active' : ''
                }`}
                onClick={() => setMemoriaSubTab('memoria')}
              >
                🧠 Memoria &amp; Diario Progetto (Immagine 11)
              </button>
              <button
                type="button"
                className={`prj2-form-subpill ${
                  memoriaSubTab === 'modello-dati' ? 'active' : ''
                }`}
                onClick={() => setMemoriaSubTab('modello-dati')}
              >
                🗄️ Modello Dati e Contratti (Immagine 10)
              </button>
              <button
                type="button"
                className={`prj2-form-subpill ${
                  memoriaSubTab === 'servizi' ? 'active' : ''
                }`}
                onClick={() => setMemoriaSubTab('servizi')}
              >
                ⚙️ Servizi e Configurazione (Immagine 9)
              </button>
            </div>
          </div>

          {/* 2.6.A: MEMORIA (Immagine 11) */}
          {memoriaSubTab === 'memoria' && (
            <div className="prj2-subview-pad">
              <section className="bento-card calm-section-card" style={{ marginBottom: 16 }}>
                <span
                  className="kpi-eyebrow"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  PRIMA DI CHIUDERE
                </span>
                <h3 className="section-card-title">
                  Checkpoint &amp; Prossima azione
                </h3>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <span>Dove ero rimasto</span>
                  <textarea
                    rows={2}
                    style={{ width: 280 }}
                    value={checkpointDraft}
                    onChange={(e) => setCheckpointDraft(e.target.value)}
                  />
                  <span>Una sola prossima azione</span>
                  <select style={{ minWidth: 260 }}>
                    {projectTasks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>
                <span className="kpi-sub-hint">
                  Salvato automaticamente. La nota compare in "Sei qui" e nella Dashboard.
                </span>
              </section>

              <section className="bento-card calm-section-card">
                <span
                  className="kpi-eyebrow"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  DIARIO PROGETTO
                </span>
                <h3 className="section-card-title">Note, decisioni e idee</h3>

                <form
                  style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!diaryText.trim()) return;
                    onAddProjectNoteSandbox(activeProject.id, {
                      text: diaryText.trim(),
                      kind: diaryKind,
                      tags: ['Diario'],
                    });
                    setDiaryText('');
                  }}
                >
                  <select
                    value={diaryKind}
                    onChange={(e) => setDiaryKind(e.target.value)}
                  >
                    <option value="Nota">Nota</option>
                    <option value="Idea">Idea</option>
                    <option value="Decisione">Decisione</option>
                  </select>
                  <input
                    type="text"
                    style={{ flex: 1 }}
                    placeholder="Una cosa da ricordare..."
                    value={diaryText}
                    onChange={(e) => setDiaryText(e.target.value)}
                  />
                  <button type="submit" className="btn-primary-lime">
                    Salva appunto
                  </button>
                </form>

                <div className="notes-entries-list" style={{ marginTop: 12 }}>
                  {studio.entries.map((e) => (
                    <div key={e.id} className="note-entry-card">
                      <div className="note-entry-top">
                        <strong>{e.kind}</strong>
                        <span className="note-date-text">
                          {e.at ? new Date(e.at).toLocaleString('it-IT') : '20 nov'}
                        </span>
                      </div>
                      <p className="note-entry-text">{e.text}</p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* 2.6.B: MODELLO DATI E CONTRATTI (Immagine 10) */}
          {memoriaSubTab === 'modello-dati' && (
            <div className="prj2-subview-pad">
              <section className="bento-card calm-section-card">
                <div>
                  <h2 style={{ fontSize: 19, fontWeight: 800 }}>
                    Modello dati e contratti
                  </h2>
                  <p className="kpi-sub-hint">
                    18 entità estratte dalle interfacce TypeScript dell’app ·{' '}
                    <strong>TypeScript · JSON locale</strong>
                  </p>
                  <p className="kpi-sub-hint" style={{ marginTop: 4 }}>
                    Queste sono strutture applicative, non tabelle PostgreSQL. Le relazioni sono riferimenti logici: non vincoli FK di un database.
                  </p>
                </div>

                <div className="mds10-entities-bar">
                  {DATA_CONTRACTS_ENTITIES.map((ent) => (
                    <button
                      key={ent.name}
                      type="button"
                      className={`mds10-entity-pill ${
                        selectedEntityName === ent.name ? 'active' : ''
                      }`}
                      onClick={() => setSelectedEntityName(ent.name)}
                    >
                      <strong>{ent.name}</strong>{' '}
                      <span>{ent.fields.length} campi</span>
                    </button>
                  ))}
                  {[
                    ['OrbitFaq', 6],
                    ['FunctionalBlock', 9],
                    ['FunctionalConnection', 4],
                    ['Workspace', 6],
                    ['StudioData', 5],
                    ['ChecklistItem', 3],
                    ['SavedPrompt', 6],
                    ['MemoryEntry', 5],
                    ['ActivityEvent', 5],
                    ['ProjectService', 11],
                    ['EnvRequirement', 6],
                    ['ServicesConfiguration', 3],
                  ].map(([name, cnt]) => (
                    <button
                      key={String(name)}
                      type="button"
                      className={`mds10-entity-pill ${
                        selectedEntityName === name ? 'active' : ''
                      }`}
                      onClick={() => setSelectedEntityName('Project')}
                    >
                      <strong>{name}</strong> <span>{cnt} campi</span>
                    </button>
                  ))}
                </div>

                {(() => {
                  const activeEnt =
                    DATA_CONTRACTS_ENTITIES.find(
                      (e) => e.name === selectedEntityName
                    ) || DATA_CONTRACTS_ENTITIES[0];
                  return (
                    <div style={{ marginTop: 10 }}>
                      <h3 style={{ fontSize: 16, fontWeight: 800 }}>
                        {activeEnt.name}
                      </h3>
                      <span className="kpi-sub-hint">
                        {activeEnt.file} · Contratto reale
                      </span>

                      <div
                        className="segmented-control"
                        style={{ display: 'inline-flex', margin: '10px 0' }}
                      >
                        <button
                          type="button"
                          className={`seg-btn ${
                            contractTab === 'fields' ? 'active' : ''
                          }`}
                          onClick={() => setContractTab('fields')}
                        >
                          Campi e relazioni
                        </button>
                        <button
                          type="button"
                          className={`seg-btn ${
                            contractTab === 'ts' ? 'active' : ''
                          }`}
                          onClick={() => setContractTab('ts')}
                        >
                          TypeScript
                        </button>
                        <button
                          type="button"
                          className={`seg-btn ${
                            contractTab === 'json' ? 'active' : ''
                          }`}
                          onClick={() => setContractTab('json')}
                        >
                          JSON di esempio
                        </button>
                      </div>

                      <table className="work-table">
                        <thead>
                          <tr>
                            <th>Campo</th>
                            <th>Tipo TypeScript</th>
                            <th>Presenza</th>
                            <th>Relazione logica</th>
                          </tr>
                        </thead>
                        <tbody>
                          {activeEnt.fields.map((f) => (
                            <tr key={f.name}>
                              <td style={{ fontFamily: 'IBM Plex Mono, monospace' }}>
                                {f.name}
                              </td>
                              <td style={{ fontFamily: 'IBM Plex Mono, monospace' }}>
                                {f.type}
                              </td>
                              <td>{f.presence}</td>
                              <td>{f.rel}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </section>
            </div>
          )}

          {/* 2.6.C: SERVIZI E CONFIGURAZIONE (Immagine 9) */}
          {memoriaSubTab === 'servizi' && (
            <div className="prj2-subview-pad">
              <section className="bento-card calm-section-card">
                <span className="kpi-eyebrow">
                  SERVIZI / CONFIGURAZIONE DEL PROGETTO
                </span>
                <h2 style={{ fontSize: 20, fontWeight: 800 }}>
                  Servizi e configurazione
                </h2>
                <p className="kpi-sub-hint">
                  {activeProject.name} · metadati e risultati dei controlli, senza valori segreti.
                </p>

                <div className="notes-entries-list" style={{ marginTop: 12 }}>
                  <div className="note-entry-card">
                    <div className="note-entry-top">
                      <Server size={16} style={{ color: 'var(--accent-success)' }} />
                      <strong>Server locale Orbit 777</strong>
                      <span className="eco-pill-live">Connessione riuscita</span>
                    </div>
                    <p className="note-entry-text">
                      Vite / Node.js · Interfaccia e API Read-Only locali
                    </p>
                    <div style={{ fontSize: 13 }}>
                      <strong>Endpoint / host:</strong>{' '}
                      <code>http://127.0.0.1:5777</code> ·{' '}
                      <strong>Autenticazione:</strong> Nessuna · accesso locale
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        fontSize: 12.5,
                        color: 'var(--text-muted)',
                      }}
                    >
                      <span>Ultimo test: {servicePingTime}</span>
                      <button
                        type="button"
                        className="btn-mini-outline"
                        onClick={() =>
                          setServicePingTime(new Date().toLocaleString('it-IT'))
                        }
                      >
                        <RefreshCw size={11} /> Test connessione
                      </button>
                    </div>
                  </div>

                  <div className="note-entry-card">
                    <div className="note-entry-top">
                      <Database
                        size={16}
                        style={{ color: 'var(--accent-success)' }}
                      />
                      <strong>Workspace nel browser</strong>
                      <span className="eco-pill-live">Connessione riuscita</span>
                    </div>
                    <p className="note-entry-text">
                      Web Storage / localStorage · Persistenza nel profilo corrente (chiave isolata <code>orbit-777-sandbox-overlay-v1</code>)
                    </p>
                    <div style={{ fontSize: 13 }}>
                      <strong>Endpoint / host:</strong> <code>localStorage</code> ·{' '}
                      <strong>Autenticazione:</strong> Profilo del browser
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}
        </div>
      )}

      {/* Lightbox Modal for Hero/Pics Previews */}
      {activeLightboxItem && (
        <div
          className="prj2-lightbox-overlay"
          onClick={() => setActiveLightboxItem(null)}
        >
          <div
            className="prj2-lightbox-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="prj2-lightbox-header">
              <div>
                <h3>{activeLightboxItem.title}</h3>
                {activeLightboxItem.path && <small>{activeLightboxItem.path}</small>}
              </div>
              <button
                type="button"
                className="btn-icon-close"
                onClick={() => setActiveLightboxItem(null)}
                title="Chiudi anteprima"
              >
                <X size={18} />
              </button>
            </div>
            <div className="prj2-lightbox-content">
              {activeLightboxItem.urlOrText.endsWith('.html') ? (
                <iframe
                  src={activeLightboxItem.urlOrText}
                  title={activeLightboxItem.title}
                  className="prj2-lightbox-iframe"
                />
              ) : (
                <img
                  src={activeLightboxItem.urlOrText}
                  alt={activeLightboxItem.title}
                  className="prj2-lightbox-img"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
