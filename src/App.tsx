import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Bell,
  BookOpen,
  Box,
  Calendar,
  CheckSquare,
  FileText,
  Folder,
  FolderGit2,
  Info,
  Layers,
  LayoutGrid,
  Menu,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { OrbitPlanetMark } from './ui/OrbitLogo';
import {
  ORBIT_THEMES,
  applyOrbitTheme,
  loadOrbitTheme,
  type OrbitThemeId,
} from './ui/visualPrefs';
import { audioNotifier } from './services/audioNotificationService';
import type {
  CatalogResource,
  FontSizeMode,
  FormSectionKey,
  GalleryVisualItem,
  Priority,
  RealProject,
  RealTask,
  StudioProjectData,
  ThemeMode,
  WorkspaceSnapshotPayload,
} from './types';
import { REAL_WORKSPACE_FALLBACK } from './data/realSnapshotFallback';
import {
  generateOrbitSystemTasksForProject,
  getAccentForProject,
  mergeResourceCatalog,
} from './data/orbitCatalog';
import { OverviewCardsView } from './components/OverviewCardsView';
import { ProjectsWorkspaceView } from './components/ProjectsWorkspaceView';
import { GlobalSidebarViews } from './components/GlobalSidebarViews';
import { StudioRamiFormView } from './components/StudioRamiFormView';
import { BaseFormView } from './components/BaseFormView';
import { generateLean4TasksForProject } from './data/baseFormData';
import { AskSourceDrawer } from './components/AskSourceDrawer';
import { TaskBranchBuilderModal } from './components/TaskBranchBuilderModal';
import { TradingVaultView } from './components/TradingVaultView';
import { LivingCosmos } from './components/LivingCosmos';

export type SidebarSectionId =
  | 'overview'
  | 'projects'
  | 'tasks-global'
  | 'resource-hub'
  | 'trading-vault'
  | 'ai-wizard'
  | 'ai-guardian'
  | 'mcp-hub'
  | 'orbit-form';

const SANDBOX_STORAGE_KEY = 'orbit-777-sandbox-overlay-v1';

interface SandboxOverlayState {
  createdProjects: RealProject[];
  deletedProjectIds: string[];
  taskPatches: Record<string, Partial<RealTask>>;
  createdTasks: RealTask[];
  taskLanes: Record<string, 'inbox' | 'today' | 'upcoming' | 'completed'>;
  trashedResourceIds: string[];
  deletedNoteIds?: string[];
  confirmedNoteIds?: string[];
  extraNotesByProject: Record<
    string,
    {
      id: string;
      kind: string;
      text: string;
      at: string;
      tags: string[];
      url?: string;
      confirmedToForm?: boolean;
    }[]
  >;
  extraHandoffsByProject: Record<
    string,
    { id: string; title: string; aiModel: string; text: string; createdAt: string }[]
  >;
  customGalleryByNode?: Record<string, GalleryVisualItem[]>;
}

const EMPTY_OVERLAY: SandboxOverlayState = {
  createdProjects: [],
  deletedProjectIds: [],
  taskPatches: {},
  createdTasks: [],
  taskLanes: {},
  trashedResourceIds: [],
  deletedNoteIds: [],
  confirmedNoteIds: [],
  extraNotesByProject: {},
  extraHandoffsByProject: {},
  customGalleryByNode: {},
};

function loadSandboxOverlay(): SandboxOverlayState {
  try {
    const raw = localStorage.getItem(SANDBOX_STORAGE_KEY);
    if (!raw) return EMPTY_OVERLAY;
    const parsed: SandboxOverlayState = {
      ...EMPTY_OVERLAY,
      ...JSON.parse(raw),
      deletedNoteIds: JSON.parse(raw).deletedNoteIds || [],
      confirmedNoteIds: JSON.parse(raw).confirmedNoteIds || [],
    };
    // Purge outdated patch texts and fake personal-design resource IDs so refreshed authentic definitions take effect
    if (parsed.taskPatches) {
      for (const [taskId, patch] of Object.entries(parsed.taskPatches)) {
        if (taskId.startsWith('o777-')) {
          if (patch.formResourceIds) {
            patch.formResourceIds = patch.formResourceIds.filter(
              (id) => !id.startsWith('orbit:builtin:personal-design-')
            );
          }
          const fcStr = JSON.stringify(patch.formContent || {});
          if (
            fcStr.includes('stroke da 6px') ||
            fcStr.includes('Sky Blue') ||
            fcStr.includes('5 Temi') ||
            fcStr.includes('5 temi') ||
            fcStr.includes('Avorio') ||
            fcStr.includes('dfgh') ||
            fcStr.includes('das') ||
            fcStr.includes('Galleria Opzione B') ||
            fcStr.includes('Crimson 200M') ||
            fcStr.includes('Kanban')
          ) {
            delete patch.formContent;
          }
          if (patch.checklist?.some((c) => c.text === 'x x x' || c.text.includes('5 Temi') || c.text.includes('6 stili'))) {
            delete patch.checklist;
          }
        }
      }
    }
    if (parsed.extraNotesByProject?.['orbit-777-master-project']) {
      parsed.extraNotesByProject['orbit-777-master-project'] =
        parsed.extraNotesByProject['orbit-777-master-project'].filter(
          (n) => !['dfgh', 'das', 'fchghj'].includes((n.text || '').trim().toLowerCase())
        );
    }
    return parsed;
  } catch {
    return EMPTY_OVERLAY;
  }
}

export function App() {
  const params = new URLSearchParams(window.location.search);

  const [snapshot, setSnapshot] = useState<WorkspaceSnapshotPayload>(
    REAL_WORKSPACE_FALLBACK as WorkspaceSnapshotPayload
  );
  const [isSyncingLive, setIsSyncingLive] = useState(false);
  const [snapshotLoaded, setSnapshotLoaded] = useState(false);
  const [overlay, setOverlay] = useState<SandboxOverlayState>(loadSandboxOverlay);

  useEffect(() => {
    try {
      localStorage.setItem(SANDBOX_STORAGE_KEY, JSON.stringify(overlay));
    } catch {
      // ignore
    }
  }, [overlay]);

  const refreshReadOnlySnapshot = useCallback(async () => {
    setIsSyncingLive(true);
    try {
      const res = await fetch('/api/orbit-777/snapshot', {
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        const data = (await res.json()) as WorkspaceSnapshotPayload;
        if (Array.isArray(data.projects) && Array.isArray(data.tasks)) {
          setSnapshot(data);
          if (data.customGalleryByNode && Object.keys(data.customGalleryByNode).length > 0) {
            setOverlay((prev) => ({
              ...prev,
              customGalleryByNode: {
                ...data.customGalleryByNode,
                ...(prev.customGalleryByNode || {}),
              },
            }));
          }
        }
      }
    } catch {
      // fallback active
    } finally {
      setIsSyncingLive(false);
      setSnapshotLoaded(true);
    }
  }, []);

  useEffect(() => {
    refreshReadOnlySnapshot();
  }, [refreshReadOnlySnapshot]);

  // Unified Dual-Theme System: Cobalto | Neon scuro (persisted)
  const [orbitTheme, setOrbitTheme] = useState<OrbitThemeId>(() => loadOrbitTheme());
  const [audioEnabled, setAudioEnabled] = useState<boolean>(() => audioNotifier.isEnabled());
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const prefsRef = useRef<HTMLDivElement>(null);

  // Active Sidebar Section
  const initialSectionParam = params.get('section') as SidebarSectionId | null;
  const [sidebarSection, setSidebarSection] = useState<SidebarSectionId>(
    initialSectionParam || 'projects'
  );

  const [isAskSourceOpen, setIsAskSourceOpen] = useState<boolean>(
    params.get('ask') === '1'
  );

  // Builder Modal state
  const [builderParentTask, setBuilderParentTask] = useState<
    RealTask | null | undefined
  >(undefined);

  // New Project Modal state
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false);
  const [isCosmosZenOpen, setIsCosmosZenOpen] = useState(false);
  const [newProjName, setNewProjName] = useState('');
  const [newProjCode, setNewProjCode] = useState('');
  const [newProjDesc, setNewProjDesc] = useState('');
  const [newProjColor, setNewProjColor] = useState('#3b82f6');
  const [newProjTemplate, setNewProjTemplate] = useState<
    'form-full' | 'lean-4' | 'empty'
  >('form-full');

  useEffect(() => {
    applyOrbitTheme(orbitTheme);
  }, [orbitTheme]);

  useEffect(() => {
    if (!prefsOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (prefsRef.current && !prefsRef.current.contains(e.target as Node)) {
        setPrefsOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPrefsOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [prefsOpen]);

  const todayDisplay = useMemo(
    () =>
      new Date().toLocaleDateString('it-IT', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    []
  );

  const handleSectionChange = (nextSec: SidebarSectionId) => {
    setSidebarSection(nextSec);
    const url = new URL(window.location.href);
    url.searchParams.set('section', nextSec);
    window.history.replaceState(null, '', url.toString());
  };

  // Merge tasks
  const mergedTasks = useMemo<RealTask[]>(() => {
    const applyPatchAndStrip = (t: RealTask): RealTask => {
      const patch = overlay.taskPatches[t.id];
      const merged: RealTask = patch
        ? {
            ...t,
            ...patch,
            formContent: {
              ...(t.formContent || {}),
              ...(patch.formContent || {}),
            },
          }
        : t;
      return merged.formResourceIds?.some((id) =>
        id.startsWith('orbit:builtin:personal-design-')
      )
        ? {
            ...merged,
            formResourceIds: merged.formResourceIds.filter(
              (id) => !id.startsWith('orbit:builtin:personal-design-')
            ),
          }
        : merged;
    };
    return [
      ...snapshot.tasks.map(applyPatchAndStrip),
      ...overlay.createdTasks.map(applyPatchAndStrip),
    ];
  }, [snapshot.tasks, overlay.taskPatches, overlay.createdTasks]);

  // User projects (ORBIT 777 + PERSONAL OS + any created projects; PROVA reserved for BASE FORM)
  const userProjects = useMemo(() => {
    const deletedSet = new Set(overlay.deletedProjectIds || []);
    const baseProjects = snapshot.projects.filter(
      (p) => p.code !== 'PROVAF' && !deletedSet.has(p.id)
    );
    const baseIds = new Set(baseProjects.map((p) => p.id));
    const custom = (overlay.createdProjects || []).filter(
      (p) => !deletedSet.has(p.id) && !baseIds.has(p.id)
    );
    const combined = [...baseProjects, ...custom];
    return combined.length ? combined : snapshot.projects.slice(0, 1);
  }, [snapshot.projects, overlay.createdProjects, overlay.deletedProjectIds]);

  const provaProject = useMemo(
    () =>
      snapshot.projects.find((p) => p.code === 'PROVAF') ||
      snapshot.projects[snapshot.projects.length - 1] ||
      snapshot.projects[0],
    [snapshot.projects]
  );

  // Merge studio data
  const mergedStudioByProject = useMemo<Record<string, StudioProjectData>>(() => {
    const deletedNotesSet = new Set(overlay.deletedNoteIds || []);
    const confirmedNotesSet = new Set(overlay.confirmedNoteIds || []);
    const out: Record<string, StudioProjectData> = {};
    for (const p of [...userProjects, provaProject]) {
      if (!p) continue;
      const base = snapshot.studioProjects?.[p.id] || {
        checkpoint: '',
        nextTaskId: '',
        lastTaskId: '',
        lastOpened: '',
        entries: [],
        prompts: [],
        resources: [],
      };
      const extraNotes = (overlay.extraNotesByProject[p.id] || []).filter(
        (n) => !deletedNotesSet.has(n.id)
      );
      const baseNotes = (base.entries || []).filter(
        (n) => !deletedNotesSet.has(n.id)
      );
      const combinedNotes = [...extraNotes, ...baseNotes].map((n) =>
        confirmedNotesSet.has(n.id) ? { ...n, confirmedToForm: true } : n
      );
      const extraPrompts = overlay.extraHandoffsByProject[p.id] || [];
      out[p.id] = {
        ...base,
        entries: combinedNotes,
        prompts: [...extraPrompts, ...(base.prompts || [])],
      };
    }
    return out;
  }, [
    userProjects,
    provaProject,
    snapshot.studioProjects,
    overlay.extraNotesByProject,
    overlay.extraHandoffsByProject,
    overlay.deletedNoteIds,
    overlay.confirmedNoteIds,
  ]);

  // Auto-commit persistence directly to disk (outputs/orbit-777/data/workspace.json)
  const hasCommittedFirstTime = useRef(false);
  useEffect(() => {
    if (!snapshotLoaded) return;
    if (!hasCommittedFirstTime.current) {
      hasCommittedFirstTime.current = true;
      return;
    }
    const timer = setTimeout(() => {
      fetch('/api/orbit-777/storage/commit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projects: userProjects,
          tasks: mergedTasks,
          studioProjects: mergedStudioByProject,
          taskLanes: overlay.taskLanes,
          customGalleryByNode: overlay.customGalleryByNode || {},
        }),
      }).catch((e) => console.error('[Orbit 777] Commit error:', e));
    }, 400);
    return () => clearTimeout(timer);
  }, [
    snapshotLoaded,
    userProjects,
    mergedTasks,
    mergedStudioByProject,
    overlay.taskLanes,
    overlay.customGalleryByNode,
  ]);

  const catalog = useMemo<CatalogResource[]>(
    () => mergeResourceCatalog(snapshot.resourceHub?.resources || []),
    [snapshot.resourceHub]
  );

  const [activeProjectId, setActiveProjectId] = useState<string>(() => {
    const o777 = snapshot.projects.find((p) => p.code === 'ORBIT777');
    return o777?.id || snapshot.projects[0]?.id || 'orbit-777-master-project';
  });

  const activeProject = useMemo(
    () =>
      userProjects.find((p) => p.id === activeProjectId) ||
      userProjects[0] ||
      snapshot.projects[0],
    [userProjects, activeProjectId, snapshot.projects]
  );

  const allUserProjectTasks = useMemo(() => {
    const validIds = new Set(userProjects.map((p) => p.id));
    return mergedTasks.filter((t) => validIds.has(t.projectId));
  }, [mergedTasks, userProjects]);

  const [selectedTaskId, setSelectedTaskId] = useState<string>(() => {
    const first = mergedTasks.find((t) => t.projectId === activeProject?.id);
    return first?.id || '';
  });

  const effectiveSelectedTask = useMemo(() => {
    const scopeProject =
      sidebarSection === 'orbit-form' ? provaProject : activeProject;
    const scopeTasks = mergedTasks.filter(
      (t) => t.projectId === scopeProject?.id
    );
    return (
      scopeTasks.find((t) => t.id === selectedTaskId) ||
      scopeTasks.find((t) => t.wbsCode === '1.1.1') ||
      scopeTasks[0] ||
      null
    );
  }, [sidebarSection, provaProject, activeProject, mergedTasks, selectedTaskId]);

  // ========================================================
  // SANDBOX MUTATIONS
  // ========================================================

  const handleToggleTaskDoneSandbox = (taskId: string) => {
    const target = mergedTasks.find((t) => t.id === taskId);
    if (!target) return;
    const nextDone = target.status !== 'Completato';
    if (nextDone) {
      const isCritical =
        target.priority === 'Critica' ||
        target.priority === 'Alta' ||
        !target.parentId ||
        target.id.includes('root') ||
        target.wbsCode === '1' ||
        target.wbsCode === '2';
      audioNotifier.playMilestoneSound(isCritical);
    }
    setOverlay((prev) => ({
      ...prev,
      taskPatches: {
        ...prev.taskPatches,
        [taskId]: {
          ...(prev.taskPatches[taskId] || {}),
          status: nextDone ? 'Completato' : 'In corso',
          progressPercentage: nextDone ? 100 : 50,
        },
      },
    }));
  };

  const handleUpdateFormSectionSandbox = (
    taskId: string,
    key: FormSectionKey,
    value: string
  ) => {
    setOverlay((prev) => {
      const existingPatch = prev.taskPatches[taskId] || {};
      return {
        ...prev,
        taskPatches: {
          ...prev.taskPatches,
          [taskId]: {
            ...existingPatch,
            formContent: {
              ...(existingPatch.formContent || {}),
              [key]: value,
            },
          },
        },
      };
    });
  };

  const handleToggleApproveFormSandbox = (taskId: string) => {
    const target = mergedTasks.find((t) => t.id === taskId);
    if (!target) return;
    setOverlay((prev) => ({
      ...prev,
      taskPatches: {
        ...prev.taskPatches,
        [taskId]: {
          ...(prev.taskPatches[taskId] || {}),
          formApproved: !target.formApproved,
        },
      },
    }));
  };

  const handleToggleResourceLinkSandbox = (taskId: string, resourceId: string) => {
    const target = mergedTasks.find((t) => t.id === taskId);
    if (!target) return;
    const current = target.formResourceIds || [];
    const exists = current.includes(resourceId);
    const nextIds = exists
      ? current.filter((id) => id !== resourceId)
      : [...current, resourceId];
    setOverlay((prev) => ({
      ...prev,
      taskPatches: {
        ...prev.taskPatches,
        [taskId]: {
          ...(prev.taskPatches[taskId] || {}),
          formResourceIds: nextIds,
        },
      },
    }));
  };

  const handleToggleChecklistItemSandbox = (taskId: string, checkId: string) => {
    const target = mergedTasks.find((t) => t.id === taskId);
    if (!target) return;
    const nextList = target.checklist.map((c) =>
      c.id === checkId ? { ...c, done: !c.done } : c
    );
    const doneCount = nextList.filter((c) => c.done).length;
    const pct = nextList.length
      ? Math.round((doneCount / nextList.length) * 100)
      : target.progressPercentage;
    setOverlay((prev) => ({
      ...prev,
      taskPatches: {
        ...prev.taskPatches,
        [taskId]: {
          ...(prev.taskPatches[taskId] || {}),
          checklist: nextList,
          progressPercentage: pct,
          status:
            pct === 100 ? 'Completato' : pct > 0 ? 'In corso' : 'Da iniziare',
        },
      },
    }));
  };

  const handleAddChecklistItemSandbox = (taskId: string, text: string) => {
    const target = mergedTasks.find((t) => t.id === taskId);
    if (!target) return;
    const nextList = [
      ...target.checklist,
      { id: 'chk-' + Date.now(), text, done: false },
    ];
    setOverlay((prev) => ({
      ...prev,
      taskPatches: {
        ...prev.taskPatches,
        [taskId]: {
          ...(prev.taskPatches[taskId] || {}),
          checklist: nextList,
        },
      },
    }));
  };

  const handleSetTaskLaneSandbox = (
    taskId: string,
    lane: 'inbox' | 'today' | 'upcoming' | 'completed'
  ) => {
    setOverlay((prev) => ({
      ...prev,
      taskLanes: {
        ...prev.taskLanes,
        [taskId]: lane,
      },
    }));
  };

  const handleQuickAddTaskSandbox = (projectId: string, title: string) => {
    const pTasks = mergedTasks.filter((t) => t.projectId === projectId);
    const roots = pTasks.filter((t) => t.parentId === null);
    const newId = 'sandbox-tsk-' + Date.now();
    const newTask: RealTask = {
      id: newId,
      projectId,
      parentId: null,
      wbsCode: `${roots.length + 1}`,
      title,
      description: 'Creata in Sandbox 777 via Quick Capture',
      priority: 'Alta',
      status: 'In corso',
      progressPercentage: 20,
      owner: 'Tu',
      notes: '',
      checklist: [
        { id: 'c1-' + Date.now(), text: 'Definire scopo nel Form Progetto', done: true },
        { id: 'c2-' + Date.now(), text: 'Completare esecuzione e verifica', done: false },
      ],
      formResourceIds: [],
    };
    setOverlay((prev) => ({
      ...prev,
      createdTasks: [newTask, ...prev.createdTasks],
      taskLanes: {
        ...prev.taskLanes,
        [newId]: 'inbox',
      },
    }));
  };

  const handleCommitBuilderTasksSandbox = (
    projectId: string,
    parentTaskId: string | null,
    draftNodes: {
      tempId: string;
      parentTempId: string | null;
      title: string;
      priority: Priority;
      purpose: string;
      alternatives: string;
      procedure: string;
      dontForget: string;
      resourceIds: string[];
      checklist: { id: string; text: string; done: boolean }[];
      owner: string;
      dueDate: string;
    }[]
  ) => {
    const idMap = new Map<string, string>();
    draftNodes.forEach((d, idx) => {
      idMap.set(d.tempId, `sandbox-b-${Date.now()}-${idx}`);
    });

    const pTasks = mergedTasks.filter((t) => t.projectId === projectId);
    const parentNode = parentTaskId
      ? pTasks.find((t) => t.id === parentTaskId)
      : null;
    const basePrefix = parentNode
      ? `${parentNode.wbsCode}.${
          pTasks.filter((t) => t.parentId === parentNode.id).length + 1
        }`
      : `${pTasks.filter((t) => t.parentId === null).length + 1}`;

    const created: RealTask[] = draftNodes.map((d, idx) => {
      const realId = idMap.get(d.tempId)!;
      const realParentId = d.parentTempId
        ? idMap.get(d.parentTempId) || parentTaskId
        : parentTaskId;
      const wbsCode = idx === 0 ? basePrefix : `${basePrefix}.${idx}`;

      return {
        id: realId,
        projectId,
        parentId: realParentId,
        wbsCode,
        title: d.title || 'Nuovo Ramo Operativo',
        description: d.purpose,
        priority: d.priority,
        status: 'In corso',
        progressPercentage: 25,
        owner: d.owner || 'Tu',
        notes: '',
        dueDate: d.dueDate || undefined,
        checklist: d.checklist,
        formResourceIds: d.resourceIds,
        formContent: {
          purpose: d.purpose,
          alternatives: d.alternatives,
          procedure: d.procedure,
          dontForget: d.dontForget,
        },
      };
    });

    setOverlay((prev) => ({
      ...prev,
      createdTasks: [...prev.createdTasks, ...created],
    }));

    if (created[0]) {
      setActiveProjectId(projectId);
      setSelectedTaskId(created[0].id);
    }
  };

  const handleAddProjectNoteSandbox = (
    projectId: string,
    note: {
      title?: string;
      text: string;
      kind: string;
      tags: string[];
      url?: string;
      folderName?: string;
      urls?: Array<{ id: string; label: string; url: string }>;
      pics?: Array<{ id: string; name: string; dataUrl: string }>;
    }
  ) => {
    const entry = {
      id: 'note-' + Date.now(),
      title: note.title,
      kind: note.kind,
      text: note.text,
      at: new Date().toISOString(),
      tags: note.tags,
      url: note.url,
      folderName: note.folderName,
      urls: note.urls || (note.url ? [{ id: 'u-' + Date.now(), label: note.url, url: note.url }] : []),
      pics: note.pics || [],
      confirmedToForm: false,
    };
    setOverlay((prev) => ({
      ...prev,
      extraNotesByProject: {
        ...prev.extraNotesByProject,
        [projectId]: [entry, ...(prev.extraNotesByProject[projectId] || [])],
      },
    }));
  };

  const handleConfirmNoteToFormSandbox = (projectId: string, noteId: string) => {
    const projStudio = mergedStudioByProject[projectId];
    const targetNote = projStudio?.entries.find((e) => e.id === noteId);
    if (!targetNote) return;

    const firstRoot = mergedTasks.find(
      (t) => t.projectId === projectId && t.parentId === null
    );

    setOverlay((prev) => {
      const nextConfirmed = Array.from(new Set([...(prev.confirmedNoteIds || []), noteId]));
      const updatedNotes = (prev.extraNotesByProject[projectId] || []).map((n) =>
        n.id === noteId ? { ...n, confirmedToForm: true } : n
      );
      const nextPatches = { ...prev.taskPatches };
      if (firstRoot) {
        const existing =
          nextPatches[firstRoot.id]?.formContent?.ideas ||
          firstRoot.formContent?.ideas ||
          '';
        nextPatches[firstRoot.id] = {
          ...(nextPatches[firstRoot.id] || {}),
          formContent: {
            ...(nextPatches[firstRoot.id]?.formContent || {}),
            ideas: `${existing ? existing + '\n' : ''}• [Confermata da Note] ${
              targetNote.text
            }`,
          },
        };
      }
      return {
        ...prev,
        confirmedNoteIds: nextConfirmed,
        extraNotesByProject: {
          ...prev.extraNotesByProject,
          [projectId]: updatedNotes,
        },
        taskPatches: nextPatches,
      };
    });

    setSnapshot((prevSnap) => {
      if (!prevSnap.studioProjects?.[projectId]) return prevSnap;
      const curStudio = prevSnap.studioProjects[projectId];
      return {
        ...prevSnap,
        studioProjects: {
          ...prevSnap.studioProjects,
          [projectId]: {
            ...curStudio,
            entries: (curStudio.entries || []).map((e) =>
              e.id === noteId ? { ...e, confirmedToForm: true } : e
            ),
          },
        },
      };
    });
  };

  const handleDeleteNoteSandbox = (projectId: string, noteId: string) => {
    setOverlay((prev) => {
      const nextDeleted = Array.from(new Set([...(prev.deletedNoteIds || []), noteId]));
      const nextProjectNotes = (prev.extraNotesByProject[projectId] || []).filter(
        (n) => n.id !== noteId
      );
      return {
        ...prev,
        deletedNoteIds: nextDeleted,
        extraNotesByProject: {
          ...prev.extraNotesByProject,
          [projectId]: nextProjectNotes,
        },
      };
    });

    setSnapshot((prevSnap) => {
      if (!prevSnap.studioProjects?.[projectId]) return prevSnap;
      const curStudio = prevSnap.studioProjects[projectId];
      return {
        ...prevSnap,
        studioProjects: {
          ...prevSnap.studioProjects,
          [projectId]: {
            ...curStudio,
            entries: (curStudio.entries || []).filter((e) => e.id !== noteId),
          },
        },
      };
    });
  };

  const handleAddAiHandoffSandbox = (
    projectId: string,
    handoff: { title: string; aiModel: string; summary: string }
  ) => {
    const item = {
      id: 'ai-' + Date.now(),
      title: handoff.title,
      aiModel: handoff.aiModel,
      text: handoff.summary,
      createdAt: new Date().toISOString(),
    };
    setOverlay((prev) => ({
      ...prev,
      extraHandoffsByProject: {
        ...prev.extraHandoffsByProject,
        [projectId]: [item, ...(prev.extraHandoffsByProject[projectId] || [])],
      },
    }));
  };

  const handleToggleTrashResourceSandbox = (resourceId: string) => {
    setOverlay((prev) => {
      const exists = prev.trashedResourceIds.includes(resourceId);
      return {
        ...prev,
        trashedResourceIds: exists
          ? prev.trashedResourceIds.filter((id) => id !== resourceId)
          : [...prev.trashedResourceIds, resourceId],
      };
    });
  };

  const handleUpdateCustomGallery = (
    nodeKey: string,
    items: GalleryVisualItem[]
  ) => {
    setOverlay((prev) => ({
      ...prev,
      customGalleryByNode: {
        ...(prev.customGalleryByNode || {}),
        [nodeKey]: items,
      },
    }));
  };

  const handleCommitWorkbenchChanges = (
    payload: import('./types').WorkbenchCommitPayload
  ) => {
    const now = Date.now();
    const pTasks = mergedTasks.filter((t) => t.projectId === payload.projectId);
    const rootCount = pTasks.filter((t) => t.parentId === null).length;

    const createdNow: RealTask[] = [];

    if (payload.newSections && payload.newSections.length > 0) {
      payload.newSections.forEach((sec, idx) => {
        const clean = sec.title.trim();
        if (!clean) return;
        const wbsNum = rootCount + idx + 1;
        createdNow.push({
          id: `wb-sec-${now}-${idx}`,
          projectId: payload.projectId,
          parentId: null,
          wbsCode: String(wbsNum),
          title: clean,
          description: `Sezione creata dal Workbench di Panoramica`,
          priority: 'Alta',
          status: 'Da iniziare',
          progressPercentage: 0,
          owner: 'Tu',
          notes: '',
          formApproved: true,
          checklist: [],
          formResourceIds: [],
        });
      });
    }

    if (payload.newItems && payload.newItems.length > 0) {
      const siblingCountByParent: Record<string, number> = {};
      payload.newItems.forEach((item, idx) => {
        const clean = item.title.trim();
        if (!clean) return;
        const parentNode = pTasks.find((t) => t.id === item.parentId);
        const existingSiblings =
          siblingCountByParent[item.parentId] ??
          pTasks.filter((t) => t.parentId === item.parentId).length;
        siblingCountByParent[item.parentId] = existingSiblings + 1;
        const nextWbs = parentNode
          ? `${parentNode.wbsCode}.${existingSiblings + 1}`
          : `${rootCount + idx + 1}`;
        createdNow.push({
          id: `wb-item-${now}-${idx}`,
          projectId: payload.projectId,
          parentId: item.parentId,
          wbsCode: nextWbs,
          title: clean,
          description:
            item.kind === 'sub'
              ? 'Sottocategoria creata dal Workbench di Panoramica'
              : 'Task creata dal Workbench di Panoramica',
          category: item.kind === 'sub' ? 'Sottocategoria' : 'Task',
          priority: 'Media',
          status: 'Da iniziare',
          progressPercentage: 0,
          owner: 'Tu',
          notes: '',
          formApproved: true,
          checklist: [],
          formResourceIds: [],
        });
      });
    }

    setOverlay((prev) => {
      const nextTaskPatches = { ...prev.taskPatches };

      if (payload.renameSection && payload.renameSection.title.trim()) {
        const tid = payload.renameSection.taskId;
        nextTaskPatches[tid] = {
          ...(nextTaskPatches[tid] || {}),
          title: payload.renameSection.title.trim(),
        };
      }

      if (payload.approveSectionId) {
        const aid = payload.approveSectionId;
        nextTaskPatches[aid] = {
          ...(nextTaskPatches[aid] || {}),
          formApproved: true,
        };
      }

      if (payload.toggledTaskIds) {
        Object.entries(payload.toggledTaskIds).forEach(([tid, done]) => {
          nextTaskPatches[tid] = {
            ...(nextTaskPatches[tid] || {}),
            status: done ? 'Completato' : 'In corso',
            progressPercentage: done ? 100 : 40,
          };
        });
      }

      const nextCustomGallery = payload.galleryUpdate
        ? {
            ...(prev.customGalleryByNode || {}),
            [payload.galleryUpdate.nodeKey]: payload.galleryUpdate.items,
          }
        : prev.customGalleryByNode;

      const nextHandoffs =
        payload.aiHandoff && payload.aiHandoff.summary.trim()
          ? {
              ...prev.extraHandoffsByProject,
              [payload.projectId]: [
                {
                  id: 'ai-wb-' + now,
                  title:
                    payload.aiHandoff.title.trim() || 'Handoff · Workbench Panoramica',
                  aiModel: payload.aiHandoff.aiModel.trim() || 'Antigravity · Gemini',
                  text: payload.aiHandoff.summary.trim(),
                  createdAt: new Date(now).toISOString(),
                },
                ...(prev.extraHandoffsByProject[payload.projectId] || []),
              ],
            }
          : prev.extraHandoffsByProject;

      return {
        ...prev,
        taskPatches: nextTaskPatches,
        createdTasks:
          createdNow.length > 0
            ? [...prev.createdTasks, ...createdNow]
            : prev.createdTasks,
        customGalleryByNode: nextCustomGallery,
        extraHandoffsByProject: nextHandoffs,
      };
    });
  };

  const handleCreateNewProject = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newProjName.trim();
    if (!trimmedName) return;
    const code =
      (newProjCode.trim() || trimmedName)
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 6) || 'PRJ';
    const newId = 'proj-777-' + Date.now();
    const createdProj: RealProject = {
      id: newId,
      name: trimmedName,
      code,
      description:
        newProjDesc.trim() ||
        `Progetto ${trimmedName} strutturato con il metodo ORBIT › FORM`,
      priority: 'Alta',
      color: newProjColor,
      createdAt: new Date().toISOString(),
      active: true,
    };

    const generatedTasks: RealTask[] = [];
    if (newProjTemplate === 'form-full') {
      const systemTasks = generateOrbitSystemTasksForProject(
        newId,
        trimmedName,
        code,
        newProjDesc
      );
      generatedTasks.push(...systemTasks);
    } else if (newProjTemplate === 'lean-4') {
      const leanTasks = generateLean4TasksForProject(
        newId,
        trimmedName,
        code,
        newProjDesc
      );
      generatedTasks.push(...leanTasks);
    }

    const initialNotes = [
      {
        id: `${newId}-note-init`,
        kind: 'Decisione',
        text: `Avvio del progetto ${trimmedName} (${code}): architettura strutturata secondo il sistema ORBIT › FORM a 6 macro-pilastri (Core Shell, Dashboard Cockpit, Projects Workbench, Resource Hub, AI Agents/MCP, Test & Collaudo).`,
        at: new Date().toISOString(),
        tags: ['Avvio', 'Architettura', 'ORBIT FORM'],
        confirmedToForm: true,
      },
    ];

    const initialHandoffs = [
      {
        id: `${newId}-handoff-chatgpt`,
        title: `ChatGPT Plus · Bridge Connesso a ${trimmedName}`,
        aiModel: `ChatGPT Plus (${code})`,
        text: `Bridge ChatGPT Plus sincronizzato con il progetto ${trimmedName} (ID: ${newId}). Albero WBS e schede Form Progetto strutturati secondo il sistema a 6 pilastri ORBIT › FORM. Regola Obsidian 15px attiva.`,
        createdAt: new Date().toISOString(),
      },
    ];

    setOverlay((prev) => ({
      ...prev,
      createdProjects: [...(prev.createdProjects || []), createdProj],
      createdTasks: [...prev.createdTasks, ...generatedTasks],
      extraNotesByProject: {
        ...prev.extraNotesByProject,
        [newId]: initialNotes,
      },
      extraHandoffsByProject: {
        ...prev.extraHandoffsByProject,
        [newId]: initialHandoffs,
      },
    }));

    setActiveProjectId(newId);
    if (generatedTasks[0]) {
      setSelectedTaskId(generatedTasks[0].id);
    }
    setNewProjName('');
    setNewProjCode('');
    setNewProjDesc('');
    setIsNewProjectModalOpen(false);
    handleSectionChange('projects');
  };

  const hasSandboxChanges =
    (overlay.createdProjects?.length || 0) > 0 ||
    (overlay.deletedProjectIds?.length || 0) > 0 ||
    Object.keys(overlay.taskPatches).length > 0 ||
    overlay.createdTasks.length > 0 ||
    Object.keys(overlay.taskLanes).length > 0 ||
    overlay.trashedResourceIds.length > 0 ||
    Object.keys(overlay.extraNotesByProject).length > 0 ||
    Object.keys(overlay.extraHandoffsByProject).length > 0;

  const sectionHeaderMeta: Record<SidebarSectionId, { title: string; sub: string }> = {
    overview: {
      title: 'ORBIT GENERAL DASHBOARD',
      sub: 'Vista generale su tutti i progetti',
    },
    projects: {
      title: 'ORBIT – PROGETTI',
      sub: activeProject ? `Progetto: ${activeProject.name}` : 'Area progetti operativa',
    },
    'tasks-global': {
      title: 'ORBIT – TASKS',
      sub: `${allUserProjectTasks.length} attività operative`,
    },
    'resource-hub': {
      title: 'ORBIT – RESOURCE HUB',
      sub: `${catalog.length} risorse collegate`,
    },
    'trading-vault': {
      title: 'ORBIT – AI TRADING VAULT',
      sub: 'Playbook, prompt e catena operativa dei tuoi agenti AI',
    },
    'ai-wizard': {
      title: 'ORBIT – AI WIZARD',
      sub: 'Assistente e orchestrazione progetti',
    },
    'ai-guardian': {
      title: 'ORBIT – AI GUARDIAN',
      sub: 'Controllo qualità, rischi e coerenza',
    },
    'mcp-hub': {
      title: 'ORBIT – MCP HUB',
      sub: 'Connettori e integrazioni locali',
    },
    'orbit-form': {
      title: 'ORBIT – BASE FORM',
      sub: 'Guida e architettura base per avviare nuovi progetti',
    },
  };

  const currentHeader = sectionHeaderMeta[sidebarSection];
  const isFixedFitSection =
    sidebarSection === 'overview' ||
    sidebarSection === 'projects' ||
    sidebarSection === 'orbit-form' ||
    sidebarSection === 'trading-vault';

  // Temporarily hidden from left rail (kept fully intact for future re-enable)
  const hiddenSidebarSections = new Set<SidebarSectionId>([
    'overview',
    'tasks-global',
    'ai-wizard',
    'ai-guardian',
  ]);

  const allRailNavItems: Array<{
    id: SidebarSectionId;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }> = [
    { id: 'overview', label: 'Dashboard', icon: <LayoutGrid size={20} /> },
    { id: 'projects', label: 'Projects', icon: <Folder size={20} />, count: userProjects.length },
    { id: 'tasks-global', label: 'Tasks', icon: <CheckSquare size={20} />, count: allUserProjectTasks.length },
    { id: 'orbit-form', label: 'BASE FORM', icon: <FileText size={20} /> },
    { id: 'resource-hub', label: 'Resource Hub', icon: <Layers size={20} />, count: catalog.length },
    { id: 'trading-vault', label: 'Trading Vault', icon: <TrendingUp size={20} /> },
    { id: 'mcp-hub', label: 'MCP Hub', icon: <Box size={20} /> },
    { id: 'ai-wizard', label: 'AI Wizard', icon: <Sparkles size={20} /> },
    { id: 'ai-guardian', label: 'AI Guardian', icon: <ShieldCheck size={20} /> },
  ];
  const railNavItems = allRailNavItems.filter(
    (item) => !hiddenSidebarSections.has(item.id)
  );

  return (
    <div
      className={`orb-shell orb777-shell ${isCosmosZenOpen ? 'is-cosmos-zen' : ''}`}
      data-route={sidebarSection}
    >
      <LivingCosmos
        open={isCosmosZenOpen}
        onClose={() => setIsCosmosZenOpen(false)}
        summary={{
          label: 'ORBIT 777 · Stato Globale',
          value: `${allUserProjectTasks.filter((t) => t.status === 'Completato').length}/${allUserProjectTasks.length} task · ${userProjects.length} progetti`,
        }}
      />

      {mobileNavOpen && (
        <div
          className="orb-rail-backdrop"
          aria-hidden="true"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* ── NARROW VERTICAL FLOATING SIDEBAR (Unified ORBIT Rail) ── */}
      <aside
        className={`orb-rail ${mobileNavOpen ? 'is-open' : ''}`}
        aria-label="Navigazione principale ORBIT 777"
      >
        <div className="orb-rail-top">
          <button
            type="button"
            className="orb-rail-logo"
            onClick={() => {
              handleSectionChange('projects');
              setMobileNavOpen(false);
            }}
            title="ORBIT — Projects"
            aria-label="ORBIT — Torna a Projects"
          >
            <OrbitPlanetMark size={30} />
          </button>

          <button
            type="button"
            className="orb-rail-mobile-close"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Chiudi navigazione"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="orb-rail-nav" aria-label="Sezioni ORBIT">
          {railNavItems.map((item) => {
            const active = sidebarSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`orb-rail-item ${active ? 'is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
                aria-label={item.label}
                title={item.count !== undefined ? `${item.label} (${item.count})` : item.label}
                onClick={() => {
                  handleSectionChange(item.id);
                  setMobileNavOpen(false);
                }}
              >
                <span className="orb-rail-icon">{item.icon}</span>
                <span className="orb-rail-tooltip" aria-hidden="true">
                  {item.label}
                  {typeof item.count === 'number' && item.count > 0 ? ` (${item.count})` : ''}
                </span>
                <span className="orb-rail-mobile-label">{item.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            className="orb-rail-item"
            aria-label={`Sincronizza Shared r${snapshot.revision}`}
            title={`ORBIT › INFO · Shared r${snapshot.revision} (Clicca per sincronizzare)`}
            onClick={refreshReadOnlySnapshot}
          >
            <span className="orb-rail-icon">
              <Info size={20} />
            </span>
            <span className="orb-rail-tooltip" aria-hidden="true">
              Sync Shared r{snapshot.revision}
            </span>
            <span className="orb-rail-mobile-label">ORBIT › INFO</span>
          </button>
        </nav>

        <div className="orb-rail-bottom" ref={prefsRef}>
          <button
            type="button"
            className={`orb-rail-avatar ${prefsOpen ? 'is-open' : ''}`}
            aria-expanded={prefsOpen}
            aria-label="Preferenze tema e sincronizzazione"
            title={`ORBIT 777 · Shared r${snapshot.revision}`}
            onClick={() => setPrefsOpen((v) => !v)}
          >
            <span>G</span>
            <i
              className={`orb-rail-sync-indicator ${isSyncingLive ? 'is-warn' : 'is-ok'}`}
              aria-hidden="true"
            />
          </button>

          {prefsOpen && (
            <div className="orb-prefs-popover" role="menu" aria-label="Preferenze ORBIT 777">
              <div className="orb-pop-head">
                <strong>ORBIT 777</strong>
                <span className="orb-pop-sync">Shared · r{snapshot.revision}</span>
              </div>

              <div className="orb-pop-section">
                <span className="orb-pop-label">TEMA VISIVO</span>
                <div className="orb-pop-theme-grid">
                  {ORBIT_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`orb-pop-theme-btn ${orbitTheme === t.id ? 'is-active' : ''}`}
                      onClick={() => setOrbitTheme(t.id)}
                    >
                      <span
                        className="orb-pop-swatch"
                        style={{
                          background: `linear-gradient(135deg, ${t.swatch}, ${t.accentSwatch})`,
                        }}
                      />
                      <span>{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="orb-pop-actions">
                <button
                  type="button"
                  onClick={() => {
                    refreshReadOnlySnapshot();
                    setPrefsOpen(false);
                  }}
                >
                  <RefreshCw size={13} /> Sync r{snapshot.revision}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsNewProjectModalOpen(true);
                    setPrefsOpen(false);
                  }}
                >
                  <Plus size={13} /> Progetto
                </button>
              </div>

              {hasSandboxChanges && (
                <button
                  type="button"
                  className="orb-pop-undo"
                  onClick={() => {
                    setOverlay(EMPTY_OVERLAY);
                    setPrefsOpen(false);
                  }}
                >
                  <RotateCcw size={12} /> Reset Sandbox
                </button>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* ── MAIN WORKSPACE COLUMN ── */}
      <div className="orb-workspace-col orb777-workspace">
        <header className="orb-topbar" role="banner">
          <div className="orb-topbar-left">
            <button
              type="button"
              className="orb-mobile-menu-btn"
              aria-label="Apri menu navigazione"
              onClick={() => setMobileNavOpen(true)}
            >
              <Menu size={18} />
            </button>

            <button
              type="button"
              className="orb-topbar-brand"
              onClick={() => handleSectionChange('overview')}
              title="ORBIT 777 — Dashboard Generale"
            >
              <OrbitPlanetMark size={20} />
              <span className="orb-topbar-brand-word">ORBIT</span>
            </button>

            <span className="orb-topbar-sep" aria-hidden="true" />

            <div className="orb-topbar-context">
              <strong className="orb-topbar-title">{currentHeader.title}</strong>
              <span className="orb-topbar-sep orb-topbar-sep--sub" aria-hidden="true" />
              <span className="orb-topbar-subtitle">{currentHeader.sub}</span>
            </div>
          </div>

          <div className="orb-topbar-right">
            {hasSandboxChanges && (
              <button
                type="button"
                className="orb777-topbar-btn is-reset"
                onClick={() => setOverlay(EMPTY_OVERLAY)}
                title="Ripristina stato sandbox"
              >
                <RotateCcw size={12} /> Reset
              </button>
            )}

            <button
              type="button"
              className="orb777-topbar-btn"
              onClick={() => setBuilderParentTask(effectiveSelectedTask)}
              title="Crea nuova attività o ramo WBS"
            >
              <Plus size={13} /> Rami
            </button>

            <button
              type="button"
              className={`orb777-topbar-btn ${isAskSourceOpen ? 'is-active' : ''}`}
              onClick={() => setIsAskSourceOpen((v) => !v)}
              title="Apri pannello Ask Source (Resource Hub)"
            >
              <FolderGit2 size={13} /> Ask Source
            </button>

            <button
              type="button"
              className={`orb777-topbar-btn orb777-cosmos-trigger ${isCosmosZenOpen ? 'is-active' : ''}`}
              onClick={() => setIsCosmosZenOpen((v) => !v)}
              title="Apri Living Cosmos Zen Mode (controlli animazione, vortice, parallax e audio)"
            >
              <Sparkles size={13} /> Cosmos
            </button>

            {/* Global Dual-Theme Selector: Cobalto | Neon scuro */}
            <div
              className="orb-theme-switch"
              role="group"
              aria-label="Selettore tema ORBIT"
              title="Cambia tema visivo globale (salvato automaticamente)"
            >
              {ORBIT_THEMES.map((t) => {
                const active = orbitTheme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={active}
                    aria-label={`Tema: ${t.label}`}
                    className={`orb-theme-pill ${active ? 'is-active' : ''}`}
                    onClick={() => setOrbitTheme(t.id)}
                  >
                    <i
                      className="orb-theme-dot"
                      style={{ backgroundColor: t.swatch }}
                      aria-hidden="true"
                    />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            <span className="orb-topbar-date" title="Data odierna">
              <Calendar size={13} />
              <span>{todayDisplay}</span>
            </span>

            <span className="orb-topbar-sep orb-topbar-sep--right" aria-hidden="true" />

            {/* Audio Feedback Toggle for Milestone & Task completion */}
            <button
              type="button"
              className={`orb-topbar-icon-btn ${audioEnabled ? 'is-active' : 'is-muted'}`}
              title={
                audioEnabled
                  ? 'Notifiche audio milestone: Attive (clicca per disattivare)'
                  : 'Notifiche audio milestone: Disattivate (clicca per attivare)'
              }
              aria-label="Toggle Audio Notifiche Milestone"
              onClick={() => {
                const next = audioNotifier.toggleEnabled();
                setAudioEnabled(next);
              }}
            >
              {audioEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            </button>

            <button
              type="button"
              className="orb-topbar-icon-btn"
              title={`AI Guardian & Sync (Shared r${snapshot.revision})`}
              aria-label="Notifiche e Guardian"
              onClick={() => handleSectionChange('ai-guardian')}
            >
              <Bell size={15} />
              <span className="orb-topbar-bell-dot" />
            </button>

            <button
              type="button"
              className="orb-topbar-account"
              onClick={() => setIsNewProjectModalOpen(true)}
              title="Nuovo Progetto / Account"
              aria-label="OP - Account e Nuovo Progetto"
            >
              OP
            </button>
          </div>
        </header>

        <div className="orb777-stage-split">
          <div className={`orb777-primary-viewport ${isFixedFitSection ? 'is-fixed-fit' : ''}`}>
            {/* 1 · OVERVIEW (Unified 3-Band ORBIT General Dashboard) */}
            {sidebarSection === 'overview' && (
              <OverviewCardsView
                projects={userProjects}
                allTasks={allUserProjectTasks}
                studioByProject={mergedStudioByProject}
                catalogCount={catalog.length}
                onOpenProjectPanoramica={(pid) => {
                  setActiveProjectId(pid);
                  handleSectionChange('projects');
                }}
                onOpenBuilderForProject={(pid) => {
                  setActiveProjectId(pid);
                  setBuilderParentTask(null);
                }}
                onOpenNewProjectModal={() => setIsNewProjectModalOpen(true)}
                onToggleTaskDoneSandbox={handleToggleTaskDoneSandbox}
                onQuickAddTaskSandbox={handleQuickAddTaskSandbox}
                onAddProjectNoteSandbox={handleAddProjectNoteSandbox}
                onNavigateSection={handleSectionChange}
                onOpenTaskInProject={(tid, pid) => {
                  setActiveProjectId(pid);
                  setSelectedTaskId(tid);
                  handleSectionChange('projects');
                }}
              />
            )}

            {/* 2 · PROJECTS (Immagini 2..11: 2.1 Panoramica, 2.2 Form, 2.3 Tasks, 2.4 Note, 2.5 Canvas, 2.6 Memoria/Dati/Servizi) */}
            {sidebarSection === 'projects' && activeProject && provaProject && (
              <ProjectsWorkspaceView
                activeProject={activeProject}
                allProjects={userProjects}
                provaProject={provaProject}
                allTasks={allUserProjectTasks}
                studioByProject={mergedStudioByProject}
                catalog={catalog}
                selectedTaskId={effectiveSelectedTask?.id || ''}
                taskLaneOverrides={overlay.taskLanes}
                onSelectProject={(pid) => setActiveProjectId(pid)}
                onSelectTask={(tid) => setSelectedTaskId(tid)}
                onOpenNewProjectModal={() => setIsNewProjectModalOpen(true)}
                onOpenBuilder={(parent) => setBuilderParentTask(parent)}
                onOpenAskSourceDrawer={() => setIsAskSourceOpen(true)}
                onUpdateFormSectionSandbox={handleUpdateFormSectionSandbox}
                onToggleApproveFormSandbox={handleToggleApproveFormSandbox}
                onToggleResourceLinkSandbox={handleToggleResourceLinkSandbox}
                onToggleChecklistItemSandbox={handleToggleChecklistItemSandbox}
                onAddChecklistItemSandbox={handleAddChecklistItemSandbox}
                onToggleTaskDoneSandbox={handleToggleTaskDoneSandbox}
                onSetTaskLaneSandbox={handleSetTaskLaneSandbox}
                onQuickAddTaskSandbox={handleQuickAddTaskSandbox}
                onAddProjectNoteSandbox={handleAddProjectNoteSandbox}
                onConfirmNoteToFormSandbox={handleConfirmNoteToFormSandbox}
                onDeleteNoteSandbox={handleDeleteNoteSandbox}
                onAddAiHandoffSandbox={handleAddAiHandoffSandbox}
                customGalleryByNode={overlay.customGalleryByNode || snapshot.customGalleryByNode || {}}
                onUpdateCustomGallery={handleUpdateCustomGallery}
                onCommitWorkbenchChanges={handleCommitWorkbenchChanges}
              />
            )}

            {/* 3 · TASKS, 4 · RESOURCE HUB, 5 · AI WIZARD, 6 · AI GUARDIAN, 7 · MCP HUB */}
            {(sidebarSection === 'tasks-global' ||
              sidebarSection === 'resource-hub' ||
              sidebarSection === 'ai-wizard' ||
              sidebarSection === 'ai-guardian' ||
              sidebarSection === 'mcp-hub') && (
              <GlobalSidebarViews
                section={sidebarSection}
                projects={userProjects}
                allTasks={allUserProjectTasks}
                catalog={catalog}
                totalRawResourcesCount={
                  snapshot.resourceHub?.totalResources || 496
                }
                trashedResourceIds={overlay.trashedResourceIds}
                studioByProject={mergedStudioByProject}
                revision={snapshot.revision}
                updatedAt={snapshot.updatedAt}
                onNavigateSection={handleSectionChange}
                onToggleTaskDoneSandbox={handleToggleTaskDoneSandbox}
                onToggleChecklistItemSandbox={handleToggleChecklistItemSandbox}
                onAddChecklistItemSandbox={handleAddChecklistItemSandbox}
                onQuickAddTaskSandbox={handleQuickAddTaskSandbox}
                onOpenBuilder={(parent) => setBuilderParentTask(parent)}
                onOpenTaskInProject={(tid, pid) => {
                  setActiveProjectId(pid);
                  setSelectedTaskId(tid);
                  handleSectionChange('projects');
                }}
                onToggleTrashResourceSandbox={handleToggleTrashResourceSandbox}
              />
            )}

            {/* 8 · BASE FORM (Guida e struttura base per avviare nuovi progetti) */}
            {sidebarSection === 'orbit-form' && (
              <BaseFormView
                catalog={catalog}
                onOpenNewProjectModal={(template) => {
                  setNewProjTemplate(template);
                  setIsNewProjectModalOpen(true);
                }}
              />
            )}

            {/* 9 · AI TRADING VAULT (Flip-Card Playbook + Spotlight + Catena AI) */}
            {sidebarSection === 'trading-vault' && <TradingVaultView />}
          </div>

          <AskSourceDrawer
            isOpen={isAskSourceOpen}
            onClose={() => setIsAskSourceOpen(false)}
            catalog={catalog}
            totalRawResourcesCount={snapshot.resourceHub?.totalResources || 496}
            activeTask={effectiveSelectedTask}
            trashedResourceIds={overlay.trashedResourceIds}
            onToggleLinkToActiveTask={(rid) => {
              if (effectiveSelectedTask) {
                handleToggleResourceLinkSandbox(effectiveSelectedTask.id, rid);
              }
            }}
            onToggleTrashResourceSandbox={handleToggleTrashResourceSandbox}
          />
        </div>
      </div>

      {/* 4-Step FORM Builder Modal */}
      <TaskBranchBuilderModal
        isOpen={builderParentTask !== undefined}
        onClose={() => setBuilderParentTask(undefined)}
        projects={userProjects}
        allTasks={allUserProjectTasks}
        defaultProjectId={activeProject?.id || ''}
        defaultParentTask={builderParentTask || null}
        catalog={catalog}
        onCommitCreatedTasksSandbox={handleCommitBuilderTasksSandbox}
      />

      {/* + CREA NUOVO PROJECT MODAL */}
      {isNewProjectModalOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setIsNewProjectModalOpen(false)}
        >
          <div
            className="bento-card"
            style={{
              width: 'min(620px, 94vw)',
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              border: '1.5px solid var(--accent-primary)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <span className="builder-badge-lime">+ NUOVO PROJECT</span>
                <h2 style={{ fontSize: 19, fontWeight: 800, marginTop: 6 }}>
                  Crea un Nuovo Project in ORBIT 777
                </h2>
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  Il nuovo progetto si aprirà direttamente in 2 · PROJECTS › 2.1 Panoramica
                </p>
              </div>
              <button
                type="button"
                className="ask-close-btn"
                onClick={() => setIsNewProjectModalOpen(false)}
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={handleCreateNewProject}
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 140px',
                  gap: 12,
                }}
              >
                <label className="builder-field-label">
                  <span>Nome del Progetto *</span>
                  <input
                    type="text"
                    required
                    autoFocus
                    placeholder="Es. SERRA, FORMA 2, NUOVA APP..."
                    value={newProjName}
                    onChange={(e) => setNewProjName(e.target.value)}
                  />
                </label>

                <label className="builder-field-label">
                  <span>Sigla (max 5)</span>
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="Es. SERRA"
                    value={newProjCode}
                    onChange={(e) => setNewProjCode(e.target.value)}
                  />
                </label>
              </div>

              <label className="builder-field-label">
                <span>Descrizione / Obiettivo del Progetto</span>
                <input
                  type="text"
                  placeholder="Breve descrizione di cosa fa il progetto..."
                  value={newProjDesc}
                  onChange={(e) => setNewProjDesc(e.target.value)}
                />
              </label>

              <label className="builder-field-label">
                <span>Colore Identificativo</span>
                <div style={{ display: 'flex', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
                  {[
                    ['#D4FF33', 'Lime Elettrico'],
                    ['#38BDF8', 'Blu Cobalto'],
                    ['#34D399', 'Smeraldo'],
                    ['#A78BFA', 'Viola Cyber'],
                    ['#F59E0B', 'Oro Caldo'],
                    ['#FB7185', 'Corallo'],
                  ].map(([hex, label]) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setNewProjColor(hex)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: 8,
                        border:
                          newProjColor === hex
                            ? `2px solid ${hex}`
                            : '1px solid var(--border-subtle)',
                        background: 'var(--bg-surface)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      <span
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: '50%',
                          background: hex,
                        }}
                      />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </label>

              <label className="builder-field-label">
                <span>Struttura Iniziale dei Rami (Metodo ORBIT › FORM)</span>
                <select
                  value={newProjTemplate}
                  onChange={(e) =>
                    setNewProjTemplate(
                      e.target.value as 'form-full' | 'lean-4' | 'empty'
                    )
                  }
                >
                  <option value="form-full">
                    🏆 Sistema Ufficiale ORBIT › FORM (6 Pilastri, WBS Reale e Schede Form Complete)
                  </option>
                  <option value="lean-4">
                    ⚡ Struttura Snella a 4 Sezioni (UI, Architettura, AI &amp; MCP, Test)
                  </option>
                  <option value="empty">
                    📄 Progetto Vuoto (aggiungi tu i rami con + Task / Rami)
                  </option>
                </select>
              </label>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: 10,
                  marginTop: 8,
                }}
              >
                <button
                  type="button"
                  className="btn-secondary-calm"
                  onClick={() => setIsNewProjectModalOpen(false)}
                >
                  Annulla
                </button>
                <button type="submit" className="btn-primary-lime">
                  <Plus size={15} /> Crea Nuovo Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
