import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Eye,
  EyeOff,
  MessageCircleQuestion,
  Folder,
  Layers,
  LayoutTemplate,
  PanelsTopLeft,
  RotateCcw,
  Sparkles,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  ORBIT_LAYOUTS,
  ORBIT_THEMES,
  applyOrbitLayout,
  applyOrbitTheme,
  loadOrbitLayout,
  loadOrbitTheme,
  type OrbitLayoutId,
  type OrbitThemeId,
} from './ui/visualPrefs';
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
  getAccentForProject,
  mergeResourceCatalog,
} from './data/orbitCatalog';
import { GlobalSidebarViews } from './components/GlobalSidebarViews';
import { StudioRamiFormView } from './components/StudioRamiFormView';
import { TradingVaultView } from './components/TradingVaultView';
import { OrbitCoversView } from './components/OrbitCoversView';
import { OrbitDashboardView } from './components/OrbitDashboardView';
import { OverviewBuilder } from './components/OverviewBuilder';
import { QnaHub } from './components/QnaHub';
import { LivingCosmos } from './components/LivingCosmos';
import { OrbitPlanetMark } from './ui/OrbitLogo';
import { BackupHistory } from './components/BackupHistory';
import { FolderBlueprintModal } from './components/FolderBlueprintModal';
import './styles/backup-history.css';
import './styles/folder-blueprint-modal.css';

export type SidebarSectionId =
  | 'dashboard'
  | 'overview'
  | 'projects'
  | 'tasks-global'
  | 'resource-hub'
  | 'trading-vault'
  | 'builder'
  | 'ai-wizard'
  | 'ai-guardian'
  | 'mcp-hub'
  | 'qna-hub'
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
  const [backupOpen, setBackupOpen] = useState(false);
  const [blueprintOpen, setBlueprintOpen] = useState(false);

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
  // Reversible Layout Mode: Originale | Forma Clean | Forma Cosmos
  const [orbitLayout, setOrbitLayout] = useState<OrbitLayoutId>(() => loadOrbitLayout());

  // Active Sidebar Section
  const requestedSection = params.get('section');
  const initialSectionParam = (requestedSection === 'orbit-form' || requestedSection === 'overview' ? 'projects' : requestedSection) as SidebarSectionId | null;
  const [sidebarSection, setSidebarSection] = useState<SidebarSectionId>(
    initialSectionParam || 'projects'
  );
  useEffect(() => {
    if (requestedSection === 'overview') {
      const url = new URL(window.location.href);
      url.searchParams.set('section', 'projects');
      window.history.replaceState(null, '', url.toString());
    }
  }, []);

  const [isCosmosZenOpen, setIsCosmosZenOpen] = useState(false);
  const [cosmosVisible, setCosmosVisible] = useState(() => {
    try { return localStorage.getItem('orbit777-cosmos-visible') !== 'false'; } catch { return true; }
  });
  const toggleCosmosVisible = () => setCosmosVisible((visible) => {
    try { localStorage.setItem('orbit777-cosmos-visible', String(!visible)); } catch { /* storage unavailable */ }
    return !visible;
  });

  useEffect(() => {
    applyOrbitTheme(orbitTheme);
  }, [orbitTheme]);

  useEffect(() => {
    applyOrbitLayout(orbitLayout);
  }, [orbitLayout]);

  const handleLayoutChange = (nextLayout: OrbitLayoutId) => {
    setOrbitLayout(nextLayout);
    applyOrbitLayout(nextLayout, true);
  };

  const handleSectionChange = (nextSec: SidebarSectionId) => {
    const destination = nextSec === 'overview' ? 'projects' : nextSec;
    setSidebarSection(destination);
    const url = new URL(window.location.href);
    url.searchParams.set('section', destination);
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

  const hasSandboxChanges =
    (overlay.createdProjects?.length || 0) > 0 ||
    (overlay.deletedProjectIds?.length || 0) > 0 ||
    Object.keys(overlay.taskPatches).length > 0 ||
    overlay.createdTasks.length > 0 ||
    Object.keys(overlay.taskLanes).length > 0 ||
    overlay.trashedResourceIds.length > 0 ||
    Object.keys(overlay.extraNotesByProject).length > 0 ||
    Object.keys(overlay.extraHandoffsByProject).length > 0;

  const isFixedFitSection =
    orbitLayout === 'classic' &&
    (sidebarSection === 'projects' ||
      sidebarSection === 'orbit-form' ||
      sidebarSection === 'trading-vault');

  const topNavItems: Array<{
    id: SidebarSectionId;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'projects', label: 'Projects', icon: <Folder size={14} /> },
    { id: 'trading-vault', label: 'Website', icon: <TrendingUp size={14} /> },
    { id: 'resource-hub', label: 'Resource Hub', icon: <Layers size={14} /> },
    { id: 'builder', label: 'Builder', icon: <PanelsTopLeft size={14} /> },
    { id: 'mcp-hub', label: 'MCP Hub', icon: <Box size={14} /> },
    { id: 'qna-hub', label: 'Q&A Hub', icon: <MessageCircleQuestion size={14} /> },
  ];

  return (
    <div
      className={`orb-shell orb777-shell ${isCosmosZenOpen ? 'is-cosmos-zen' : ''} ${cosmosVisible ? '' : 'is-cosmos-hidden'}`}
      data-route={sidebarSection}
    >
      <LivingCosmos
        open={isCosmosZenOpen}
        onClose={() => setIsCosmosZenOpen(false)}
        visible={cosmosVisible}
        onToggleVisible={toggleCosmosVisible}
        summary={{
          label: 'ORBIT 777 · Stato Globale',
          value: `${allUserProjectTasks.filter((t) => t.status === 'Completato').length}/${allUserProjectTasks.length} task · ${userProjects.length} progetti`,
        }}
      />
      {backupOpen && <BackupHistory onClose={() => setBackupOpen(false)} />}
      {blueprintOpen && <FolderBlueprintModal onClose={() => setBlueprintOpen(false)} />}

      {/* ── MAIN WORKSPACE COLUMN ── */}
      <div className="orb-workspace-col orb777-workspace">
        <header className="orb-topbar" role="banner">
          <div className="orb-topbar-left">
            <button
              type="button"
              className={`orb-topbar-logo-btn ${sidebarSection === 'dashboard' ? 'is-active' : ''}`}
              aria-label="ORBIT · Dashboard Projects e Website pinnati"
              aria-current={sidebarSection === 'dashboard' ? 'page' : undefined}
              title="ORBIT · Dashboard 3×3 (Projects & Website pinnati)"
              onClick={() => handleSectionChange('dashboard')}
            >
              <OrbitPlanetMark size={34} />
            </button>
            <nav className="orb-topnav-dock" aria-label="Sezioni ORBIT">
              {topNavItems.map((item) => {
                const active = sidebarSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`orb-topnav-item ${active ? 'is-active' : ''}`}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => handleSectionChange(item.id)}
                  >
                    <span className="orb-topnav-icon" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span className="orb-topnav-label">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Portal slot for Projects/Website quick-add buttons between nav dock and Forma/Classico */}
          <div id="orb-topbar-quickadd-slot" className="orb-topbar-quickadd-slot" />

          <div className="orb-topbar-right">
            {/* Compact Layout Switcher: Forma Cosmos (default) | Classico (original backup) */}
            <div
              className="orb-layout-switch"
              role="group"
              aria-label="Selettore layout ORBIT"
              title="Passa tra Forma Cosmos e il layout Classico originale"
            >
              {ORBIT_LAYOUTS.map((item) => {
                const active = orbitLayout === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    title={item.desc}
                    className={`orb-layout-pill ${active ? 'is-active' : ''}`}
                    onClick={() => handleLayoutChange(item.id)}
                  >
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <button type="button" className="orb777-topbar-btn" aria-label="Backup automatici" title="Backup automatici" onClick={() => setBackupOpen(true)}><ShieldCheck size={16} /></button>
            <button
              type="button"
              className={`orb777-topbar-btn ${blueprintOpen ? 'is-active' : ''}`}
              aria-label="Modello di riferimento cartelle"
              title="Modello di riferimento cartelle e card (guida interattiva)"
              onClick={() => setBlueprintOpen((v) => !v)}
            >
              <LayoutTemplate size={16} />
            </button>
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

            <div className="orb777-cosmos-group" role="group" aria-label="Controlli Cosmos">
              <button
                type="button"
                className={`orb777-cosmos-group-btn orb777-cosmos-trigger ${isCosmosZenOpen ? 'is-active' : ''}`}
                onClick={() => setIsCosmosZenOpen((v) => !v)}
                aria-label="Living Cosmos Zen Mode"
                title="Apri Living Cosmos Zen Mode (controlli animazione, vortice, parallax e audio)"
              >
                <Sparkles size={14} />
              </button>
              <button
                type="button"
                className={`orb777-cosmos-group-btn ${cosmosVisible ? 'is-active' : ''}`}
                onClick={toggleCosmosVisible}
                aria-pressed={cosmosVisible}
                aria-label={cosmosVisible ? 'Nascondi sfondo Cosmos' : 'Mostra sfondo Cosmos'}
                title={cosmosVisible ? 'Nascondi sfondo Cosmos: nero uniforme' : 'Mostra sfondo Cosmos'}
              >
                {cosmosVisible ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>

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
                    title={t.label}
                    className={`orb-theme-pill ${active ? 'is-active' : ''}`}
                    onClick={() => setOrbitTheme(t.id)}
                  >
                    <i
                      className="orb-theme-dot"
                      style={{ backgroundColor: t.swatch }}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        <div className="orb777-stage-split">
          <div className={`orb777-primary-viewport ${isFixedFitSection ? 'is-fixed-fit' : ''}`}>
            {sidebarSection === 'dashboard' && (
              <OrbitDashboardView
                onOpenTarget={(entryType, siteId, sectionId) => {
                  try {
                    sessionStorage.setItem(
                      'orbit777-builder-open-target',
                      JSON.stringify({ siteId, scope: sectionId || 'overview' })
                    );
                  } catch {
                    // ignore storage errors
                  }
                  handleSectionChange(entryType === 'project' ? 'projects' : 'trading-vault');
                }}
              />
            )}

            {/* Projects uses the project entries stored by Trading Vault. */}
            {sidebarSection === 'projects' &&
              (orbitLayout === 'covers' ? (
                <OrbitCoversView entryMode="project" />
              ) : (
                <TradingVaultView entryMode="project" orbitLayout={orbitLayout} />
              ))}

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
                onOpenTaskInProject={(tid, pid) => {
                  setActiveProjectId(pid);
                  setSelectedTaskId(tid);
                  handleSectionChange('projects');
                }}
                onToggleTrashResourceSandbox={handleToggleTrashResourceSandbox}
              />
            )}

            {/* 9 · AI TRADING VAULT (Flip-Card Playbook + Spotlight + Catena AI) */}
            {sidebarSection === 'trading-vault' &&
              (orbitLayout === 'covers' ? (
                <OrbitCoversView entryMode="website" />
              ) : (
                <TradingVaultView entryMode="website" orbitLayout={orbitLayout} />
              ))}
            {sidebarSection === 'builder' && <OverviewBuilder onUse={(type) => handleSectionChange(type === 'project' ? 'projects' : 'trading-vault')} />}
            {sidebarSection === 'qna-hub' && <QnaHub />}
          </div>
        </div>
      </div>
    </div>
  );
}
