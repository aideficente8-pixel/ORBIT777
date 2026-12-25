import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  Eye,
  Folder,
  FolderOpen,
  Globe,
  Pin,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { CatalogResource, RealProject } from '../types';
import { RESOURCE_FOLDERS, type ResourceFolderCategory } from '../data/orbitCatalog';

interface ResourceHubRedesignProps {
  projects: RealProject[];
  catalog: CatalogResource[];
  totalRawResourcesCount: number;
  trashedResourceIds: string[];
  onToggleTrashResourceSandbox: (resourceId: string) => void;
}

const CUSTOM_RES_STORAGE_KEY = 'orbit777_custom_resources_v1';
const CUSTOM_SHORTCUTS_STORAGE_KEY = 'orbit777_rh_shortcuts_v1';
const SHORTCUT_GROUPS_STORAGE_KEY = 'orbit777_rh_shortcut_groups_v1';
const SHORTCUT_RESOURCE_LINKS_STORAGE_KEY = 'orbit777_rh_shortcut_resource_links_v1';
const GITHUB_STARS_CACHE_KEY = 'orbit777_github_stars_cache_v1';
const PINNED_PROJECTS_STORAGE_KEY = 'orbit777_rh_pinned_projects_v1';
const FOLDERS_STORAGE_KEY = 'orbit777_rh_custom_folders_v1';
const HIDDEN_FOLDERS_STORAGE_KEY = 'orbit777_rh_hidden_folders_v1';
const FOLDER_ASSIGNMENTS_STORAGE_KEY = 'orbit777_rh_folder_assignments_v1';
const AI_TARGETS_STORAGE_KEY = 'orbit777_rh_ai_targets_v1';
const AI_LINKS_STORAGE_KEY = 'orbit777_rh_ai_links_v1';
type AiLinkState = 'planned' | 'configured' | 'verified';
const DEFAULT_AI_TARGETS = ['ChatGPT', 'Codex', 'Antigravity', 'Claude', 'Gemini'];

type HubFolder = ResourceFolderCategory & { parentId?: string; custom?: boolean };

interface ResourceShortcut {
  id: string;
  label: string;
  match: string;
  domain?: string;
  isBuiltinGithub?: boolean;
  isBuiltinGithubStars?: boolean;
  isBuiltinWebsite?: boolean;
  parentId?: string;
}

interface ShortcutGroup { id: string; label: string; domain?: string; builtin?: boolean }
const DEFAULT_SHORTCUT_GROUPS: ShortcutGroup[] = [
  { id: 'ai-stars', label: 'AI Stars', builtin: true },
  { id: 'github-group', label: 'GitHub', domain: 'github.com', builtin: true },
];

const DEFAULT_SHORTCUTS: ResourceShortcut[] = [
  {
    id: 'github-stars',
    label: 'GitHub Stars',
    match: 'github-stars',
    domain: 'github.com',
    isBuiltinGithubStars: true,
    parentId: 'github-group',
  },
  {
    id: 'github',
    label: 'GitHub',
    match: 'github.com',
    domain: 'github.com',
    isBuiltinGithub: true,
    parentId: 'github-group',
  },
  { id: 'website-shortcut', label: 'Website', match: 'website', isBuiltinWebsite: true, parentId: 'github-group' },
];

function formatCompactStars(n?: number): string {
  if (typeof n !== 'number' || Number.isNaN(n)) return '';
  if (n >= 1000) {
    return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k`;
  }
  return String(n);
}

function normalizeUrlKey(url?: string): string {
  return String(url || '')
    .trim()
    .replace(/\/+$/, '')
    .toLowerCase();
}

const GithubLogoIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M12 0.5C5.37 0.5 0 5.87 0 12.5c0 5.3 3.44 9.8 8.21 11.39.6.11.82-.26.82-.58 0-.29-.01-1.05-.02-2.06-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.33-1.76-1.33-1.76-1.09-.74.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.49 1 .11-.78.42-1.3.76-1.6-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6.01 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.24 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.62-5.48 5.92.43.37.81 1.1.81 2.22 0 1.6-.01 2.9-.01 3.29 0 .32.22.7.83.58C20.56 22.3 24 17.8 24 12.5 24 5.87 18.63 0.5 12 0.5Z" />
  </svg>
);

function extractDomain(url?: string): string {
  if (!url) return 'risorsa locale';
  try {
    const u = new URL(url);
    return u.hostname.replace(/^www\./, '');
  } catch {
    return url.slice(0, 32);
  }
}

function getFaviconUrl(url?: string): string | null {
  if (!url || !url.startsWith('http')) return null;
  try {
    const u = new URL(url);
    if (!u.hostname || u.hostname === 'localhost' || u.hostname === '127.0.0.1') {
      return null;
    }
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(u.hostname)}&sz=128`;
  } catch {
    return null;
  }
}

const WebsiteLogoBadge: React.FC<{
  url?: string;
  avatarUrl?: string;
  name: string;
  accent: string;
  size?: 'sm' | 'md' | 'lg';
}> = ({ url, avatarUrl, name, accent, size = 'md' }) => {
  const [failed, setFailed] = useState(false);
  const src = avatarUrl || getFaviconUrl(url);

  useEffect(() => {
    setFailed(false);
  }, [url, avatarUrl]);

  return (
    <span className={`rhp-site-logo is-${size}`} style={{ borderColor: `${accent}55` }}>
      {src && !failed ? (
        <img
          src={src}
          alt={name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="rhp-site-logo-fallback" style={{ color: accent }}>
          {(name || '?').trim().charAt(0).toUpperCase()}
        </span>
      )}
    </span>
  );
};

function accentPairForFolder(folderId?: string): [string, string] {
  switch (folderId) {
    case 'github-stars':
      return ['#facc15', '#34d399'];
    case 'estetica-ui':
      return ['#a3e635', '#38bdf8'];
    case 'ai-agents-mcp':
      return ['#facc15', '#a855f7'];
    case 'github-repo':
      return ['#34d399', '#22d3ee'];
    case 'organizzazione':
      return ['#fb7185', '#f59e0b'];
    default:
      return ['#60a5fa', '#a3e635'];
  }
}

export const ResourceHubRedesign: React.FC<ResourceHubRedesignProps> = ({
  projects,
  catalog,
  trashedResourceIds,
  onToggleTrashResourceSandbox,
}) => {
  const [selectedFolder, setSelectedFolder] = useState<string>('all');
  const [customFolders, setCustomFolders] = useState<HubFolder[]>(() => {
    try { return JSON.parse(localStorage.getItem(FOLDERS_STORAGE_KEY) || '[]'); } catch { return []; }
  });
  const [hiddenFolderIds, setHiddenFolderIds] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(HIDDEN_FOLDERS_STORAGE_KEY) || '[]'); } catch { return []; }
  });
  const [folderAssignments, setFolderAssignments] = useState<Record<string, string>>(() => {
    try { return JSON.parse(localStorage.getItem(FOLDER_ASSIGNMENTS_STORAGE_KEY) || '{}'); } catch { return {}; }
  });
  const [creatingParentId, setCreatingParentId] = useState<string | null | undefined>(undefined);
  const [newFolderName, setNewFolderName] = useState('');
  const [confirmDeleteFolderId, setConfirmDeleteFolderId] = useState<string | null>(null);
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [freeOnly, setFreeOnly] = useState(false);
  const [foldersCollapsed, setFoldersCollapsed] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string>('');
  const [livePreviewRes, setLivePreviewRes] = useState<CatalogResource | null>(null);
  const [copiedId, setCopiedId] = useState<string>('');
  const [showAiMatrix, setShowAiMatrix] = useState(false);
  const [aiTargets, setAiTargets] = useState<string[]>(() => {
    try { const saved = JSON.parse(localStorage.getItem(AI_TARGETS_STORAGE_KEY) || 'null'); return Array.isArray(saved) ? saved : DEFAULT_AI_TARGETS; } catch { return DEFAULT_AI_TARGETS; }
  });
  const [newAiTarget, setNewAiTarget] = useState('');
  const [aiLinks, setAiLinks] = useState<Record<string, Record<string, AiLinkState>>>(() => {
    try { return JSON.parse(localStorage.getItem(AI_LINKS_STORAGE_KEY) || '{}'); } catch { return {}; }
  });
  useEffect(() => { localStorage.setItem(AI_TARGETS_STORAGE_KEY, JSON.stringify(aiTargets)); }, [aiTargets]);
  useEffect(() => { localStorage.setItem(AI_LINKS_STORAGE_KEY, JSON.stringify(aiLinks)); }, [aiLinks]);
  const cycleAiLink = (resourceKey: string, target: string) => {
    setAiLinks((prev) => {
      const next = { ...prev, [resourceKey]: { ...prev[resourceKey] } };
      const current = next[resourceKey][target];
      if (current === 'verified') delete next[resourceKey][target];
      else next[resourceKey][target] = current === 'configured' ? 'verified' : current === 'planned' ? 'configured' : 'planned';
      return next;
    });
  };

  useEffect(() => { localStorage.setItem(FOLDERS_STORAGE_KEY, JSON.stringify(customFolders)); }, [customFolders]);
  useEffect(() => { localStorage.setItem(HIDDEN_FOLDERS_STORAGE_KEY, JSON.stringify(hiddenFolderIds)); }, [hiddenFolderIds]);
  useEffect(() => { localStorage.setItem(FOLDER_ASSIGNMENTS_STORAGE_KEY, JSON.stringify(folderAssignments)); }, [folderAssignments]);

  const allFolders = useMemo<HubFolder[]>(() => [...RESOURCE_FOLDERS, ...customFolders].filter((f) => !hiddenFolderIds.includes(f.id)), [customFolders, hiddenFolderIds]);
  const getFolderId = (res: CatalogResource) => folderAssignments[res.id] || res.folderId || 'all';

  useEffect(() => {
    if (!inspectorOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setInspectorOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [inspectorOpen]);

  // Quick Shortcuts (GitHub first + custom user shortcuts)
  const [activeShortcutId, setActiveShortcutId] = useState<string | null>(null);
  const [customShortcuts, setCustomShortcuts] = useState<ResourceShortcut[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_SHORTCUTS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [showAddShortcut, setShowAddShortcut] = useState(false);
  const [newScLabel, setNewScLabel] = useState('');
  const [newScMatch, setNewScMatch] = useState('');
  const [shortcutGroups, setShortcutGroups] = useState<ShortcutGroup[]>(() => {
    try { const value = JSON.parse(localStorage.getItem(SHORTCUT_GROUPS_STORAGE_KEY) || '[]'); return [...DEFAULT_SHORTCUT_GROUPS, ...(Array.isArray(value) ? value : [])]; } catch { return DEFAULT_SHORTCUT_GROUPS; }
  });
  const [expandedShortcutGroup, setExpandedShortcutGroup] = useState<string | null>(null);
  const [shortcutCreateParent, setShortcutCreateParent] = useState<string | null>(null);
  const [newScUrl, setNewScUrl] = useState('');
  const [showAddGroup, setShowAddGroup] = useState(false);
  const [newGroupLabel, setNewGroupLabel] = useState('');
  const [newGroupUrl, setNewGroupUrl] = useState('');
  const [shortcutResourceLinks, setShortcutResourceLinks] = useState<Record<string, string[]>>(() => {
    try { return JSON.parse(localStorage.getItem(SHORTCUT_RESOURCE_LINKS_STORAGE_KEY) || '{}'); } catch { return {}; }
  });
  const [addingShortcutToGroup, setAddingShortcutToGroup] = useState<string | null>(null);
  useEffect(() => { localStorage.setItem(SHORTCUT_RESOURCE_LINKS_STORAGE_KEY, JSON.stringify(shortcutResourceLinks)); }, [shortcutResourceLinks]);
  useEffect(() => { localStorage.setItem(SHORTCUT_GROUPS_STORAGE_KEY, JSON.stringify(shortcutGroups.filter((group) => !group.builtin))); }, [shortcutGroups]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_SHORTCUTS_STORAGE_KEY, JSON.stringify(customShortcuts));
    } catch {
      // ignore
    }
  }, [customShortcuts]);

  const allShortcuts = useMemo(
    () => [...DEFAULT_SHORTCUTS, ...customShortcuts],
    [customShortcuts]
  );

  const matchesShortcut = (res: CatalogResource, sc: ResourceShortcut): boolean => {
    if (sc.isBuiltinWebsite) return Boolean(res.url) && (res.kind || '').toLowerCase().includes('website');
    if (sc.isBuiltinGithubStars) {
      return Boolean(res.isGithubStar) || res.folderId === 'github-stars';
    }
    if (sc.isBuiltinGithub) {
      return (
        Boolean(res.isGithubStar) ||
        res.folderId === 'github-stars' ||
        (res.url || '').toLowerCase().includes('github.com') ||
        res.folderId === 'github-repo' ||
        (res.kind || '').toLowerCase().includes('repo')
      );
    }
    const q = sc.match.toLowerCase();
    return `${res.name} ${res.url} ${res.description} ${(res.tags || []).join(' ')}`
      .toLowerCase()
      .includes(q);
  };

  const handleClickShortcut = (sc: ResourceShortcut) => {
    if (activeShortcutId === sc.id) {
      setActiveShortcutId(null);
      return;
    }
    setActiveShortcutId(sc.id);
    setSelectedFolder('all');
  };

  const handleAddShortcut = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newScLabel.trim();
    const match = (newScMatch.trim() || newScUrl.trim() || label).toLowerCase();
    if (!label) return;
    const domain = (newScUrl.trim() || match).includes('.') ? (newScUrl.trim() || match).replace(/^https?:\/\//, '').split('/')[0] : undefined;
    const created: ResourceShortcut = {
      id: 'sc-' + Date.now(),
      label,
      match,
      domain,
      parentId: shortcutCreateParent || undefined,
    };
    setCustomShortcuts((prev) => [...prev, created]);
    if (selectedId) setShortcutResourceLinks((prev) => ({ ...prev, [selectedId]: [...(prev[selectedId] || []), created.id] }));
    setNewScLabel('');
    setNewScMatch('');
    setNewScUrl('');
    setShowAddShortcut(false);
    setActiveShortcutId(created.id);
    setSelectedFolder('all');
  };

  // Quick-add custom resource (persisted in localStorage)
  const [showAddForm, setShowAddForm] = useState(false);
  const [customResources, setCustomResources] = useState<CatalogResource[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_RES_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [newName, setNewName] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newWhen, setNewWhen] = useState('');
  const [newFolder, setNewFolder] = useState<string>(RESOURCE_FOLDERS[0]?.id || 'estetica-ui');
  const [newKind, setNewKind] = useState<string>('website');
  const [showFolderPicker, setShowFolderPicker] = useState(false);
  const [folderPickerSearch, setFolderPickerSearch] = useState('');
  const [folderPickerId, setFolderPickerId] = useState<string | null>(null);

  // Live GitHub Starred Repositories sync (with warm localStorage cache + auto-refresh)
  const [githubStars, setGithubStars] = useState<CatalogResource[]>(() => {
    try {
      const raw = localStorage.getItem(GITHUB_STARS_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed?.resources)) return parsed.resources;
      }
    } catch {
      // ignore
    }
    return [];
  });
  const [githubStarsMeta, setGithubStarsMeta] = useState<{
    username: string;
    fetchedAt: string;
    stale?: boolean;
    warning?: string;
  }>(() => {
    try {
      const raw = localStorage.getItem(GITHUB_STARS_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.username) {
          return {
            username: parsed.username,
            fetchedAt: parsed.fetchedAt || '',
          };
        }
      }
    } catch {
      // ignore
    }
    return { username: 'aideficente8-pixel', fetchedAt: '' };
  });
  const [isSyncingStars, setIsSyncingStars] = useState(false);
  const lastStarsFetchAtRef = useRef<number>(0);

  const syncGithubStars = useCallback(async (forceRefresh = false) => {
    setIsSyncingStars(true);
    try {
      const qs = forceRefresh ? '?refresh=1' : '';
      const res = await fetch(`/api/orbit-777/github-stars${qs}`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.ok && Array.isArray(data.resources)) {
        setGithubStars(data.resources);
        setGithubStarsMeta({
          username: data.username || 'aideficente8-pixel',
          fetchedAt: data.fetchedAt || new Date().toISOString(),
          stale: Boolean(data.stale),
          warning: data.warning,
        });
        lastStarsFetchAtRef.current = Date.now();
        try {
          localStorage.setItem(
            GITHUB_STARS_CACHE_KEY,
            JSON.stringify({
              username: data.username || 'aideficente8-pixel',
              fetchedAt: data.fetchedAt || new Date().toISOString(),
              resources: data.resources,
            })
          );
        } catch {
          // ignore storage quota
        }
      }
    } catch {
      // keep existing cached stars
    } finally {
      setIsSyncingStars(false);
    }
  }, []);

  useEffect(() => {
    void syncGithubStars(false);
    const interval = window.setInterval(() => {
      void syncGithubStars(false);
    }, 5 * 60 * 1000);
    const onFocus = () => {
      if (Date.now() - lastStarsFetchAtRef.current > 90 * 1000) {
        void syncGithubStars(false);
      }
    };
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [syncGithubStars]);

  // Local project-pin overrides so user can link resources to projects in 1 click (persisted)
  const [pinnedByResource, setPinnedByResource] = useState<Record<string, string[]>>(() => {
    try {
      const raw = localStorage.getItem(PINNED_PROJECTS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(PINNED_PROJECTS_STORAGE_KEY, JSON.stringify(pinnedByResource));
    } catch {
      // ignore
    }
  }, [pinnedByResource]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_RES_STORAGE_KEY, JSON.stringify(customResources));
    } catch {
      // ignore storage quota errors
    }
  }, [customResources]);

  const allCatalog = useMemo(() => {
    const starredUrls = new Set(
      githubStars.map((r) => normalizeUrlKey(r.url)).filter(Boolean)
    );
    const dedupedCatalog = catalog.filter((r) => {
      const key = normalizeUrlKey(r.url);
      return !key || !starredUrls.has(key);
    });
    return [...customResources, ...githubStars, ...dedupedCatalog];
  }, [customResources, githubStars, catalog]);

  const trashedSet = useMemo(() => new Set(trashedResourceIds), [trashedResourceIds]);

  const activeCatalog = useMemo(
    () => allCatalog.filter((r) => !trashedSet.has(r.id)),
    [allCatalog, trashedSet]
  );

  const trashedCatalog = useMemo(
    () => allCatalog.filter((r) => trashedSet.has(r.id)),
    [allCatalog, trashedSet]
  );

  const getResourceProjects = (res: CatalogResource): string[] => {
    const base = Array.isArray(res.usedIn) ? res.usedIn : [];
    const extra = pinnedByResource[res.id] || [];
    return Array.from(new Set([...base, ...extra]));
  };

  const visibleResources = useMemo(() => {
    const base = selectedFolder === 'trash' ? trashedCatalog : activeCatalog;
    const visibleFolderIds = new Set([selectedFolder, ...allFolders.filter((folder) => folder.parentId === selectedFolder).map((folder) => folder.id)]);
    const activeSc = activeShortcutId
      ? allShortcuts.find((s) => s.id === activeShortcutId) || null
      : null;

    return base.filter((res) => {
      if (activeSc && !matchesShortcut(res, activeSc)) return false;
      if (!activeSc && selectedFolder !== 'all' && selectedFolder !== 'trash') {
        if (!visibleFolderIds.has(getFolderId(res))) return false;
      }
      if (freeOnly && !res.isFreeOrOpenSource) return false;
      if (projectFilter !== 'all') {
        const linked = getResourceProjects(res).join(' ').toLowerCase();
        if (!linked.includes(projectFilter.toLowerCase())) return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${res.name} ${res.description} ${res.purpose} ${res.whenToUse} ${res.url} ${(res.tags || []).join(' ')} ${res.kind}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    selectedFolder,
    trashedCatalog,
    activeCatalog,
    activeShortcutId,
    allShortcuts,
    freeOnly,
    projectFilter,
    search,
    pinnedByResource,
    folderAssignments,
    allFolders,
  ]);

  const selectedResource = useMemo(() => {
    if (visibleResources.length === 0) return null;
    return visibleResources.find((r) => r.id === selectedId) || visibleResources[0];
  }, [visibleResources, selectedId]);

  const folderMetaMap = useMemo(() => {
    const m = new Map<string, HubFolder>();
    for (const f of allFolders) m.set(f.id, f);
    return m;
  }, [allFolders]);

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newFolderName.trim();
    if (!name) return;
    const id = `rh-folder-${Date.now()}`;
    const parent = allFolders.find((folder) => folder.id === creatingParentId);
    setCustomFolders((prev) => [...prev, {
      id, name, shortName: name, description: '', color: parent?.color || '#38bdf8',
      ...(parent ? { parentId: parent.id } : {}), custom: true,
    }]);
    if (parent) setExpandedFolders((prev) => ({ ...prev, [parent.id]: true }));
    setSelectedFolder(id);
    setActiveShortcutId(null);
    setNewFolderName('');
    setCreatingParentId(undefined);
  };

  const handleDeleteFolder = (folder: HubFolder) => {
    if (confirmDeleteFolderId !== folder.id) { setConfirmDeleteFolderId(folder.id); return; }
    const fallbackId = folder.parentId || 'all';
    setFolderAssignments((prev) => {
      const next = { ...prev };
      for (const res of allCatalog) if (getFolderId(res) === folder.id) next[res.id] = fallbackId;
      return next;
    });
    setCustomFolders((prev) => prev.filter((f) => f.id !== folder.id).map((f) => f.parentId === folder.id ? { ...f, parentId: folder.parentId } : f));
    if (!folder.custom) setHiddenFolderIds((prev) => [...prev, folder.id]);
    if (selectedFolder === folder.id) setSelectedFolder(fallbackId);
    setConfirmDeleteFolderId(null);
  };

  const toggleFolderExpand = (fid: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedFolders((prev) => ({ ...prev, [fid]: !prev[fid] }));
  };

  const handleCreateResource = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created: CatalogResource = {
      id: 'custom-res-' + Date.now(),
      name: newName.trim(),
      description: newWhen.trim() || 'Risorsa aggiunta dal Resource Hub.',
      purpose: newWhen.trim() || 'Risorsa salvata per consultazione rapida.',
      whenToUse: newWhen.trim() || 'Quando serve un riferimento rapido in questo spazio.',
      url: newUrl.trim(),
      kind: newKind,
      tags: [newKind],
      status: 'active',
      notes: '',
      strengths: 'Aggiunta manualmente nel Resource Hub.',
      usedIn: projectFilter !== 'all' ? [projectFilter] : [],
      folderId: newFolder,
      isFreeOrOpenSource: true,
    };
    setCustomResources((prev) => [created, ...prev]);
    setSelectedFolder(newFolder);
    setSelectedId(created.id);
    setNewName('');
    setNewUrl('');
    setNewWhen('');
    setShowAddForm(false);
  };

  const openFolderPicker = (folderId: string) => {
    setActiveShortcutId(null);
    setSelectedFolder(folderId);
    setFolderPickerId(folderId);
    setFolderPickerSearch('');
    setShowFolderPicker(true);
    setShowAddForm(false);
  };

  const openFolderUrlForm = (folderId: string) => {
    setActiveShortcutId(null);
    setSelectedFolder(folderId);
    setNewFolder(folderId);
    setNewKind('website');
    setShowFolderPicker(false);
    setShowAddForm(true);
  };

  const handleCopyUrl = async (res: CatalogResource) => {
    const val = res.url || res.name;
    try {
      await navigator.clipboard.writeText(val);
    } catch {
      // ignore clipboard errors
    }
    setCopiedId(res.id);
    setTimeout(() => setCopiedId(''), 1800);
  };

  const handleTogglePinProject = (resId: string, projCode: string) => {
    setPinnedByResource((prev) => {
      const cur = prev[resId] || [];
      const exists = cur.includes(projCode);
      return {
        ...prev,
        [resId]: exists ? cur.filter((p) => p !== projCode) : [...cur, projCode],
      };
    });
  };

  const renderCoverGraphic = (res: CatalogResource, tall = false) => {
    const [c1, c2] = accentPairForFolder(res.folderId);
    const domain = extractDomain(res.url);
    return (
      <div
        className={`rhp-cover ${tall ? 'is-tall' : ''}`}
        style={{
          background: `radial-gradient(circle at 18% 20%, ${c1}2b 0%, transparent 58%), radial-gradient(circle at 86% 85%, ${c2}22 0%, transparent 60%), #070b12`,
        }}
      >
        <div className="rhp-cover-inner">
          <div className="rhp-cover-top-row">
            <WebsiteLogoBadge
              url={res.url}
              avatarUrl={res.githubOwnerAvatar}
              name={res.name}
              accent={c1}
              size={tall ? 'lg' : 'md'}
            />
            <span
              className="rhp-cover-kind"
              style={{ borderColor: `${c1}66`, color: '#f8fafc' }}
            >
              {res.isGithubStar && typeof res.githubStars === 'number'
                ? `★ ${formatCompactStars(res.githubStars)}`
                : res.kind.toUpperCase().slice(0, 10)}
            </span>
          </div>
          <div className="rhp-cover-domain-row">
            <span className="rhp-cover-domain">{domain}</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={`rhp-shell rhp-vault-layout ${foldersCollapsed ? 'is-folders-collapsed' : ''}`} aria-label="Resource Hub">
      {/* COLUMN 1: LEFT FOLDER TREE (Project Panoramica Folder Schema) */}
      <aside className="rhp-col-folders" aria-label="Cartelle Resource Hub">
        <button type="button" className="rhp-folders-collapse" onClick={() => setFoldersCollapsed((v) => !v)}
          aria-label={foldersCollapsed ? 'Espandi cartelle' : 'Chiudi cartelle'}
          aria-expanded={!foldersCollapsed} title={foldersCollapsed ? 'Espandi cartelle' : 'Chiudi cartelle'}>
          {foldersCollapsed ? <ChevronRight size={17} /> : <ChevronRight size={17} style={{ transform: 'rotate(180deg)' }} />}
        </button>
        <div className="rhp-folders-head">
          <div>
            <span className="rhp-eyebrow">RESOURCE HUB · CARTELLE</span>
            <h2 className="rhp-folders-title">Spazi &amp; Archivio</h2>
          </div>
          <button
            type="button"
            className="rhp-btn-lime-sm"
            onClick={() => { setNewFolder(allFolders.some((f) => f.id === selectedFolder) ? selectedFolder : allFolders[0]?.id || 'all'); setShowAddForm((v) => !v); }}
          >
            <Plus size={12} /> Risorsa
          </button>
        </div>

          <div className="rhp-search-box">
            <Search size={14} />
            <input
              type="text"
              placeholder="Cerca risorse, tag, dominio o 'quando usarla'..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                className="rhp-clear-btn"
                onClick={() => setSearch('')}
                aria-label="Pulisci ricerca"
              >
                <X size={12} />
              </button>
            )}
          </div>

        {/* Project-style Folder Pill Rows */}
        <div className="rhp-folder-list">
          <button
            type="button"
            className={`rhp-folder-pill ${selectedFolder === 'all' ? 'is-active' : ''}`}
            onClick={() => {
              setActiveShortcutId(null);
              setSelectedFolder('all');
            }}
          >
            <span className="rhp-folder-ico is-lime">
              <Sparkles size={14} />
            </span>
            <span className="rhp-folder-name">Tutte le Risorse</span>
            <span className="rhp-folder-count">{activeCatalog.length}</span>
          </button>

          {allFolders.filter((folder) => !folder.parentId).map((folder) => {
            const children = allFolders.filter((child) => child.parentId === folder.id);
            const isActive = selectedFolder === folder.id;
            const isExpanded = Boolean(expandedFolders[folder.id]);
            const ownCount = activeCatalog.filter((res) => getFolderId(res) === folder.id).length;
            const childCount = activeCatalog.filter((res) => children.some((child) => child.id === getFolderId(res))).length;
            const displayCount = ownCount + childCount;
            return (
              <div key={folder.id} className="rhp-folder-group">
                <div className={`rhp-folder-pill ${isActive ? 'is-active' : ''}`}>
                  <button type="button" className="rhp-folder-main" onClick={() => {
                    setActiveShortcutId(null); setSelectedFolder(folder.id);
                    setExpandedFolders((prev) => ({ ...prev, [folder.id]: true }));
                  }}>
                    <span className="rhp-folder-ico" style={{ color: folder.color, background: `${folder.color}1C`, borderColor: `${folder.color}4A` }}>
                      {folder.id === 'github-stars' ? <Star size={14} /> : isExpanded ? <FolderOpen size={14} /> : <Folder size={14} />}
                    </span>
                    <span className="rhp-folder-name" title={folder.name}>{folder.name}</span>
                    <span className="rhp-folder-count">{displayCount}</span>
                  </button>
                  <button type="button" className="rhp-folder-chev" aria-label={isExpanded ? 'Chiudi sotto-cartelle' : 'Apri sotto-cartelle'}
                    onClick={(e) => toggleFolderExpand(folder.id, e)}>{isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}</button>
                  <button type="button" className="rhp-folder-control" title="Nuova sotto-cartella"
                    aria-label={`Nuova sotto-cartella in ${folder.name}`} onClick={() => { setCreatingParentId(folder.id); setNewFolderName(''); }}><Plus size={12} /></button>
                  <button type="button" className={`rhp-folder-control ${confirmDeleteFolderId === folder.id ? 'is-confirm' : ''}`}
                    title={confirmDeleteFolderId === folder.id ? 'Conferma eliminazione cartella (le risorse restano in Tutte)' : 'Elimina cartella'}
                    aria-label={confirmDeleteFolderId === folder.id ? `Conferma eliminazione ${folder.name}` : `Elimina ${folder.name}`}
                    onClick={() => handleDeleteFolder(folder)}>{confirmDeleteFolderId === folder.id ? 'Conferma?' : <Trash2 size={12} />}</button>
                </div>
                {isExpanded && <div className="rhp-folder-children">
                  {children.map((child) => {
                    const count = activeCatalog.filter((res) => getFolderId(res) === child.id).length;
                    return <div key={child.id} className={`rhp-folder-pill is-subfolder ${selectedFolder === child.id ? 'is-active' : ''}`}>
                      <button type="button" className="rhp-folder-main" onClick={() => { setActiveShortcutId(null); setSelectedFolder(child.id); }}>
                        <span className="rhp-folder-ico" style={{ color: child.color, background: `${child.color}1C` }}><Folder size={13} /></span>
                        <span className="rhp-folder-name" title={child.name}>{child.name}</span>
                        <span className="rhp-folder-count">{count}</span>
                      </button>
                      <button type="button" className="rhp-folder-control" title="Aggiungi website da lista o URL" aria-label={`Aggiungi website a ${child.name}`} onClick={() => openFolderPicker(child.id)}><Plus size={13} /></button>
                      <button type="button" className={`rhp-folder-control ${confirmDeleteFolderId === child.id ? 'is-confirm' : ''}`}
                        title={confirmDeleteFolderId === child.id ? 'Conferma eliminazione sotto-cartella' : 'Elimina sotto-cartella'}
                        aria-label={confirmDeleteFolderId === child.id ? `Conferma eliminazione ${child.name}` : `Elimina ${child.name}`}
                        onClick={() => handleDeleteFolder(child)}>{confirmDeleteFolderId === child.id ? 'Conferma?' : <Trash2 size={12} />}</button>
                    </div>;
                  })}
                  <button type="button" className="rhp-new-subfolder" onClick={() => { setCreatingParentId(folder.id); setNewFolderName(''); }}>
                    <Plus size={12} /> Nuova sotto-cartella
                  </button>
                </div>}
              </div>
            );
          })}
          {creatingParentId !== undefined && <form className="rhp-create-folder-form" onSubmit={handleCreateFolder}>
            <input required autoFocus value={newFolderName} onChange={(e) => setNewFolderName(e.target.value)}
              placeholder={creatingParentId ? 'Nome sotto-cartella...' : 'Nome cartella...'} />
            <button type="submit" aria-label="Salva cartella"><Check size={14} /></button>
            <button type="button" aria-label="Annulla" onClick={() => setCreatingParentId(undefined)}><X size={14} /></button>
          </form>}
          <button type="button" className="rhp-new-subfolder is-root" onClick={() => { setCreatingParentId(null); setNewFolderName(''); }}>
            <Plus size={12} /> Nuova cartella
          </button>

          <button
            type="button"
            className={`rhp-folder-pill is-trash ${selectedFolder === 'trash' ? 'is-active' : ''}`}
            onClick={() => {
              setActiveShortcutId(null);
              setSelectedFolder('trash');
            }}
          >
            <span className="rhp-folder-ico">
              <Trash2 size={13} />
            </span>
            <span className="rhp-folder-name">Cestino</span>
            <span className="rhp-folder-count">{trashedCatalog.length}</span>
          </button>
        </div>

        {/* Linked Projects Filter Strip */}
        <div className="rhp-projects-strip">
          <div className="rhp-eyebrow">FILTRA PER PROGETTO</div>
          <div className="rhp-proj-chips">
            <button
              type="button"
              className={`rhp-proj-chip ${projectFilter === 'all' ? 'is-active' : ''}`}
              onClick={() => setProjectFilter('all')}
            >
              Tutti
            </button>
            {projects.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`rhp-proj-chip ${projectFilter === p.code ? 'is-active' : ''}`}
                onClick={() => setProjectFilter(projectFilter === p.code ? 'all' : p.code)}
              >
                {p.code}
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* COLUMN 2: CENTER VISUAL GALLERY */}
      <section className="rhp-col-gallery" aria-label="Website salvati">
        {selectedFolder !== 'all' && selectedFolder !== 'trash' && allFolders.some((folder) => folder.id === selectedFolder) && <div className="rhp-folder-add-actions">
          <span>Aggiungi a questa cartella</span>
          <button type="button" onClick={() => openFolderPicker(selectedFolder)}><Plus size={13} /> Da lista</button>
          <button type="button" onClick={() => openFolderUrlForm(selectedFolder)}><Globe size={13} /> Da URL</button>
        </div>}
        {showFolderPicker && folderPickerId && <div className="rhp-folder-picker">
          <div className="rhp-folder-picker-head"><strong>Aggiungi website da lista</strong><button type="button" aria-label="Chiudi lista" onClick={() => setShowFolderPicker(false)}><X size={15} /></button></div>
          <input type="search" value={folderPickerSearch} onChange={(event) => setFolderPickerSearch(event.target.value)} placeholder="Cerca per nome o URL..." autoFocus />
          <div className="rhp-folder-picker-results">{activeCatalog.filter((res) => getFolderId(res) !== folderPickerId && `${res.name} ${res.url}`.toLowerCase().includes(folderPickerSearch.trim().toLowerCase())).slice(0, 100).map((res) => <button type="button" key={res.id} onClick={() => { setFolderAssignments((prev) => ({ ...prev, [res.id]: folderPickerId })); setShowFolderPicker(false); setSelectedFolder(folderPickerId); setActiveShortcutId(null); setFreeOnly(false); setSearch(''); setProjectFilter('all'); }}><span>{res.name}</span><small>{extractDomain(res.url)}</small><Plus size={13} /></button>)}</div>
          <button type="button" className="rhp-folder-picker-url" onClick={() => openFolderUrlForm(folderPickerId)}><Globe size={13} /> Inserisci nuovo URL</button>
        </div>}
        {/* Shortcuts Bar (GitHub first + custom shortcuts) */}
        <div className="rhp-shortcuts-bar" aria-label="Shortcut rapidi">
          <div className="rhp-sc-pills">
            {shortcutGroups.map((group) => <div className={`rhp-sc-group ${group.id === 'github-group' ? 'is-github' : ''}`} key={group.id}>
              <button type="button" className={`rhp-sc-btn rhp-sc-group-trigger ${expandedShortcutGroup === group.id ? 'is-active' : ''}`} onClick={() => { setExpandedShortcutGroup(group.id); if (group.id === 'ai-stars') setShowAiMatrix(true); }}>
                <span className="rhp-sc-group-logo">{group.id === 'github-group' ? <GithubLogoIcon size={92} /> : group.domain ? <img src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(group.domain)}&sz=256`} alt="" loading="lazy" decoding="async" /> : <Sparkles size={78} strokeWidth={1.4} />}</span>
                <span className="rhp-sc-group-name">{group.label}</span>
              </button>
              <div className="rhp-sc-group-children">
                {selectedId && allShortcuts.filter((item) => item.parentId === group.id && (shortcutResourceLinks[selectedId] || []).includes(item.id)).map((item) => <div className="rhp-sc-linked" key={item.id}>
                  <button type="button" className={`rhp-sc-btn ${activeShortcutId === item.id ? 'is-active' : ''}`} onClick={() => handleClickShortcut(item)}>{item.isBuiltinGithubStars ? <Star size={13} /> : item.domain ? <img src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(item.domain)}&sz=64`} alt="" className="rhp-sc-favicon" loading="lazy" decoding="async" /> : <Globe size={13} />}<span>{item.label}</span></button>
                  <button type="button" className="rhp-sc-unlink" aria-label={`Rimuovi ${item.label} dal website`} onClick={() => setShortcutResourceLinks((prev) => ({ ...prev, [selectedId]: (prev[selectedId] || []).filter((id) => id !== item.id) }))}><X size={11} /></button>
                </div>)}
                {selectedId && <button type="button" className="rhp-sc-add-btn" onClick={() => setAddingShortcutToGroup((current) => current === group.id ? null : group.id)}><Plus size={12} /> Aggiungi</button>}
                {selectedId && addingShortcutToGroup === group.id && <div className="rhp-sc-link-picker">{allShortcuts.filter((item) => item.parentId === group.id && !(shortcutResourceLinks[selectedId] || []).includes(item.id)).map((item) => <button type="button" key={item.id} onClick={() => { setShortcutResourceLinks((prev) => ({ ...prev, [selectedId]: [...(prev[selectedId] || []), item.id] })); setAddingShortcutToGroup(null); }}>{item.label}</button>)}<button type="button" onClick={() => { setShortcutCreateParent(group.id); setShowAddShortcut(true); setAddingShortcutToGroup(null); }}>+ Nuova sotto-opzione</button></div>}
                {!group.builtin && <button type="button" className="rhp-sc-add-btn" onClick={() => { setShortcutGroups((prev) => prev.filter((item) => item.id !== group.id)); setCustomShortcuts((prev) => prev.filter((item) => item.parentId !== group.id)); setExpandedShortcutGroup(null); }}>Elimina {group.label}</button>}
              </div>
            </div>)}
            {allShortcuts.filter((sc) => !sc.parentId).map((sc) => {
              const count = activeCatalog.filter((r) => matchesShortcut(r, sc)).length;
              const isActive = activeShortcutId === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  className={`rhp-sc-btn ${sc.isBuiltinGithubStars ? 'is-stars' : ''} ${
                    isActive ? 'is-active' : ''
                  }`}
                  onClick={() => handleClickShortcut(sc)}
                  title={`Apri lista ${sc.label} (${count})`}
                >
                  {sc.isBuiltinGithubStars ? (
                    <Star size={14} />
                  ) : sc.isBuiltinGithub ? (
                    <GithubLogoIcon size={15} />
                  ) : sc.domain ? (
                    <img
                      src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(sc.domain)}&sz=64`}
                      alt={sc.label}
                      className="rhp-sc-favicon"
                    />
                  ) : (
                    <Globe size={13} />
                  )}
                  <span>{sc.label}</span>
                  <span className="rhp-sc-count">{count}</span>
                  {!sc.isBuiltinGithub && !sc.isBuiltinGithubStars && (
                    <span
                      role="button"
                      tabIndex={0}
                      className="rhp-sc-del"
                      title="Rimuovi shortcut"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCustomShortcuts((prev) => prev.filter((x) => x.id !== sc.id));
                        if (activeShortcutId === sc.id) setActiveShortcutId(null);
                      }}
                    >
                      <X size={10} />
                    </span>
                  )}
                </button>
              );
            })}

            <button
              type="button"
              className={`rhp-sc-add-btn ${showAddShortcut ? 'is-open' : ''}`}
              onClick={() => { setShortcutCreateParent(null); setShowAddShortcut((v) => !v); }}
              title="Aggiungi website"
            >
              <Plus size={12} /> Website
            </button>
            <button type="button" className="rhp-sc-add-btn" onClick={() => setShowAddGroup((value) => !value)}><Plus size={12} /> Gruppo</button>

            <button
              type="button"
              className="rhp-sync-btn"
              onClick={() => void syncGithubStars(true)}
              disabled={isSyncingStars}
              title={
                githubStarsMeta.fetchedAt
                  ? `Sincronizza GitHub Stars di @${githubStarsMeta.username} · Ultimo sync ${new Date(
                      githubStarsMeta.fetchedAt
                    ).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`
                  : `Sincronizza GitHub Stars di @${githubStarsMeta.username}`
              }
            >
              <RefreshCw size={12} className={isSyncingStars ? 'rhp-spin' : ''} />
              <span>{isSyncingStars ? 'Sync…' : 'Sync Stars'}</span>
            </button>
            <button type="button" className={`rhp-sync-btn ${showAiMatrix ? 'is-active' : ''}`} onClick={() => setShowAiMatrix((value) => !value)} aria-expanded={showAiMatrix}>
              <Sparkles size={12} /> <span>AI × Stars</span>
            </button>
          </div>
        </div>

        {showAddGroup && <form className="rhp-sc-form" onSubmit={(event) => { event.preventDefault(); const label = newGroupLabel.trim(); if (!label) return; const id = `sc-group-${Date.now()}`; setShortcutGroups((prev) => [...prev, { id, label, domain: newGroupUrl.trim() ? extractDomain(newGroupUrl.trim()) : undefined }]); setExpandedShortcutGroup(id); setNewGroupLabel(''); setNewGroupUrl(''); setShowAddGroup(false); }}>
          <input className="rhp-input" required placeholder="Nome gruppo" value={newGroupLabel} onChange={(event) => setNewGroupLabel(event.target.value)} />
          <input className="rhp-input" type="url" placeholder="URL del logo (opzionale)" value={newGroupUrl} onChange={(event) => setNewGroupUrl(event.target.value)} />
          <button type="submit" className="rhp-btn-lime-sm">Crea gruppo</button>
          <button type="button" className="rhp-clear-btn" onClick={() => setShowAddGroup(false)}><X size={13} /></button>
        </form>}

        {showAiMatrix && <section className="rhp-ai-matrix" aria-label="Compatibilità GitHub Stars e AI">
          <div className="rhp-ai-matrix-heading">
            <div><strong>GitHub Stars × AI</strong><p>Stato per ogni repository e AI. La sincronizzazione aggiorna le stelle, non installa MCP, plugin o skill.</p></div>
            <button type="button" onClick={() => setShowAiMatrix(false)} aria-label="Chiudi matrice"><X size={16} /></button>
          </div>
          <form className="rhp-ai-target-form" onSubmit={(event) => { event.preventDefault(); const name = newAiTarget.trim(); if (name && !aiTargets.some((target) => target.toLowerCase() === name.toLowerCase())) setAiTargets((prev) => [...prev, name]); setNewAiTarget(''); }}>
            <label htmlFor="rhp-ai-target">AI da mostrare</label>
            <input id="rhp-ai-target" value={newAiTarget} onChange={(event) => setNewAiTarget(event.target.value)} placeholder="Aggiungi AI..." />
            <button type="submit" disabled={!newAiTarget.trim()}><Plus size={13} /> Aggiungi</button>
          </form>
          <div className="rhp-ai-legend"><span>○ Non assegnato</span><span className="is-planned">● Da valutare</span><span className="is-configured">● Configurato</span><span className="is-verified">● Verificato</span><small>Clicca una cella per cambiare stato</small></div>
          <div className="rhp-ai-matrix-scroll"><table><thead><tr><th scope="col">GitHub Star</th>{aiTargets.map((target) => <th scope="col" key={target}><div className="rhp-ai-column"><span>{target}</span><button type="button" title={`Rimuovi ${target} dalla matrice`} aria-label={`Rimuovi ${target}`} onClick={() => setAiTargets((prev) => prev.filter((item) => item !== target))}><X size={12} /></button></div></th>)}</tr></thead>
          <tbody>{githubStars.map((res) => { const key = normalizeUrlKey(res.url) || res.id; return <tr key={res.id}><th scope="row"><span title={res.name}>{res.name}</span><small>{res.githubLanguage || extractDomain(res.url)}</small></th>{aiTargets.map((target) => { const state = aiLinks[key]?.[target]; return <td key={target}><button type="button" className={`rhp-ai-cell ${state ? `is-${state}` : ''}`} onClick={() => cycleAiLink(key, target)} aria-label={`${res.name} con ${target}: ${state === 'planned' ? 'da valutare' : state === 'configured' ? 'configurato' : state === 'verified' ? 'verificato' : 'non assegnato'}. Clicca per cambiare stato`} title={state === 'planned' ? 'Da valutare' : state === 'configured' ? 'Configurato' : state === 'verified' ? 'Verificato' : 'Non assegnato'}>{state === 'verified' ? '✓' : state ? '●' : '○'}</button></td>; })}</tr>; })}</tbody></table></div>
        </section>}

        {showAddShortcut && (
          <form className="rhp-sc-form" onSubmit={handleAddShortcut}>
            <input
              type="text"
              className="rhp-input"
              placeholder="Nome website o sotto-opzione"
              value={newScLabel}
              onChange={(e) => setNewScLabel(e.target.value)}
              required
              autoFocus
            />
            <input
              type="text"
              className="rhp-input"
              placeholder="Filtro (opzionale)"
              value={newScMatch}
              onChange={(e) => setNewScMatch(e.target.value)}
            />
            <input type="url" className="rhp-input" placeholder="URL per logo e filtro (https://...)" value={newScUrl} onChange={(event) => setNewScUrl(event.target.value)} />
            <button type="submit" className="rhp-btn-lime-sm">
              Aggiungi
            </button>
            <button
              type="button"
              className="rhp-clear-btn"
              onClick={() => setShowAddShortcut(false)}
            >
              <X size={13} />
            </button>
          </form>
        )}

        {/* Clean Single Top Bar */}
        <div className="rhp-toolbar">


          <div className="rhp-toolbar-actions">
            <button
              type="button"
              className={`rhp-filter-chip ${freeOnly ? 'is-active' : ''}`}
              onClick={() => setFreeOnly((v) => !v)}
            >
              Gratis / OS
            </button>
            <span className="rhp-count-label">{visibleResources.length} risultati</span>
          </div>
        </div>

        {/* Inline Quick-Add Resource Form */}
        {showAddForm && (
          <form className="rhp-add-form" onSubmit={handleCreateResource}>
            <div className="rhp-add-head">
              <strong>+ Nuova Risorsa nel Resource Hub</strong>
              <button
                type="button"
                className="rhp-clear-btn"
                onClick={() => setShowAddForm(false)}
              >
                <X size={13} />
              </button>
            </div>
            <div className="rhp-add-grid">
              <input
                type="text"
                className="rhp-input"
                placeholder="Nome risorsa (es. Tailwind UI, Figma Kit...)"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                required
                autoFocus
              />
              <input
                type="url"
                className="rhp-input"
                placeholder="URL (https://...)"
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                onBlur={() => { if (!newName.trim() && newUrl.trim()) setNewName(extractDomain(newUrl) || newUrl.trim()); }}
                required
              />
              <select
                className="rhp-input"
                value={newFolder}
                onChange={(e) => setNewFolder(e.target.value)}
              >
                {allFolders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
              <select
                className="rhp-input"
                value={newKind}
                onChange={(e) => setNewKind(e.target.value)}
              >
                <option value="website">Website</option>
                <option value="library">Library</option>
                <option value="ai-agent">AI Agent</option>
                <option value="mcp">MCP</option>
                <option value="repo">GitHub Repo</option>
              </select>
            </div>
            <div className="rhp-add-bottom">
              <input
                type="text"
                className="rhp-input"
                placeholder="Quando usarla (es. Per dashboard dark e componenti accessibili)..."
                value={newWhen}
                onChange={(e) => setNewWhen(e.target.value)}
              />
              <button type="submit" className="rhp-btn-lime-sm">
                Salva Risorsa
              </button>
            </div>
          </form>
        )}

        {/* Saved websites in compact cards, matching Trading Vault. */}
        {visibleResources.length > 0 ? (
          <div className="rhp-website-grid">
            {visibleResources.map((res) => {
              const isSelected = selectedResource?.id === res.id;
              const folderMeta = folderMetaMap.get(getFolderId(res));
              return (
                <article
                  key={res.id}
                  id={`rhp-res-${res.id}`}
                  className={`rhp-website-card ${isSelected && inspectorOpen ? 'is-selected' : ''}`}
                  style={{ '--rhp-card-accent': folderMeta?.color || '#38bdf8' } as React.CSSProperties}
                  onClick={() => { setSelectedId(res.id); setInspectorOpen(true); }}
                >
                  <div className="rhp-website-card-header">
                    <WebsiteLogoBadge url={res.url} avatarUrl={res.githubOwnerAvatar} name={res.name} accent={folderMeta?.color || '#38bdf8'} size="md" />
                    <div className="rhp-website-card-identity">
                      <strong title={res.name}>{res.name}</strong>
                      <span title={res.url}>{res.url ? extractDomain(res.url) : 'Nessun indirizzo'}</span>
                    </div>
                    <div className="rhp-website-card-controls">
                      <div className="rhp-website-card-buttons">
                        <button type="button" title="Modifica dettagli" aria-label={`Modifica ${res.name}`} onClick={(event) => { event.stopPropagation(); setSelectedId(res.id); setInspectorOpen(true); }}><Eye size={14} /></button>
                        {res.url && <a href={res.url} target="_blank" rel="noreferrer" title="Apri website" aria-label={`Apri ${res.name}`} onClick={(event) => event.stopPropagation()}><ExternalLink size={14} /></a>}
                        <button type="button" title={trashedSet.has(res.id) ? 'Ripristina' : 'Sposta nel cestino'} aria-label={`${trashedSet.has(res.id) ? 'Ripristina' : 'Sposta nel cestino'} ${res.name}`} onClick={(event) => { event.stopPropagation(); onToggleTrashResourceSandbox(res.id); }}><Trash2 size={13} /></button>
                      </div>
                      <div className="rhp-website-card-badges"><span>{res.kind || 'SITO'}</span>{res.isGithubStar && res.githubStars ? <span>★ {formatCompactStars(res.githubStars)}</span> : null}</div>
                    </div>
                  </div>
                  <p>{res.whenToUse || res.description || res.purpose || 'Aggiungi una descrizione...'}</p>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rhp-empty">
            <Folder size={24} />
            <strong>Nessuna risorsa trovata</strong>
            <span>Prova a cambiare cartella, rimuovere i filtri o aggiungere una nuova risorsa.</span>
          </div>
        )}
      </section>

      {/* COLUMN 3: RIGHT RESOURCE INSPECTOR */}
      {inspectorOpen && <button type="button" className="rhp-inspector-backdrop" aria-label="Chiudi dettagli risorsa" onClick={() => setInspectorOpen(false)} />}
      {inspectorOpen && <aside className="rhp-col-inspector" aria-label="Dettagli risorsa">
        <button type="button" className="rhp-inspector-close" aria-label="Chiudi dettagli" onClick={() => setInspectorOpen(false)}><X size={17} /></button>
        {selectedResource ? (
          <>
            <div className="rhp-insp-top">
              <div className="rhp-insp-head">
                <span className="rhp-eyebrow">INSPECTOR RISORSA</span>
                <button
                  type="button"
                  className="rhp-icon-btn"
                  title={
                    trashedSet.has(selectedResource.id)
                      ? 'Ripristina dal Cestino'
                      : 'Sposta nel Cestino'
                  }
                  onClick={() => onToggleTrashResourceSandbox(selectedResource.id)}
                >
                  {trashedSet.has(selectedResource.id) ? (
                    <RotateCcw size={13} />
                  ) : (
                    <Trash2 size={13} />
                  )}
                </button>
              </div>

              <div className="rhp-inspector-logo-hero"><WebsiteLogoBadge url={selectedResource.url} avatarUrl={selectedResource.githubOwnerAvatar} name={selectedResource.name} accent={folderMetaMap.get(getFolderId(selectedResource))?.color || '#a3e635'} size="lg" /></div>

              <div className="rhp-insp-title-block">
                <h3>{selectedResource.name}</h3>
                {selectedResource.url && (
                  <a
                    href={selectedResource.url}
                    target="_blank"
                    rel="noreferrer"
                    className="rhp-insp-url"
                  >
                    <Globe size={11} />
                    <span>{extractDomain(selectedResource.url)}</span>
                    <ExternalLink size={10} />
                  </a>
                )}
              </div>

              <div className="rhp-insp-box">
                <span className="rhp-box-lbl">Quando usarla</span>
                <p>
                  {selectedResource.whenToUse ||
                    selectedResource.purpose ||
                    selectedResource.description ||
                    'Riferimento salvato nel Resource Hub.'}
                </p>
              </div>

              {(selectedResource.strengths || selectedResource.description) && (
                <div className="rhp-insp-box">
                  <span className="rhp-box-lbl">Dettagli &amp; Punti di forza</span>
                  <p>{selectedResource.strengths || selectedResource.description}</p>
                  {selectedResource.notes && (
                    <p style={{ marginTop: 6, opacity: 0.78, fontSize: 12 }}>
                      {selectedResource.notes}
                    </p>
                  )}
                </div>
              )}

              {selectedResource.isGithubStar &&
                selectedResource.tags &&
                selectedResource.tags.length > 0 && (
                  <div className="rhp-insp-box">
                    <span className="rhp-box-lbl">Topic &amp; Linguaggio</span>
                    <div className="rhp-insp-tags">
                      {selectedResource.tags
                        .filter((t) => t !== 'github-star')
                        .slice(0, 8)
                        .map((tag) => (
                          <span key={tag} className="rhp-insp-tag">
                            {tag}
                          </span>
                        ))}
                    </div>
                  </div>
                )}

              <div className="rhp-insp-box">
                <label className="rhp-box-lbl" htmlFor="rhp-move-resource">Cartella</label>
                <select id="rhp-move-resource" className="rhp-input" value={getFolderId(selectedResource)}
                  onChange={(e) => {
                    setFolderAssignments((prev) => ({ ...prev, [selectedResource.id]: e.target.value }));
                    setInspectorOpen(false);
                  }}>
                  <option value="all">Tutte le risorse (senza cartella)</option>
                  {allFolders.map((folder) => <option key={folder.id} value={folder.id}>
                    {folder.parentId ? '↳ ' : ''}{folder.name}
                  </option>)}
                </select>
              </div>

              <div className="rhp-insp-box">
                <span className="rhp-box-lbl">
                  <Pin size={10} /> Collega ai Progetti
                </span>
                <div className="rhp-pin-row">
                  {projects.map((p) => {
                    const linked = getResourceProjects(selectedResource).some((u) =>
                      u.toLowerCase().includes(p.code.toLowerCase())
                    );
                    return (
                      <button
                        key={p.id}
                        type="button"
                        className={`rhp-pin-chip ${linked ? 'is-linked' : ''}`}
                        onClick={() => handleTogglePinProject(selectedResource.id, p.code)}
                      >
                        {linked && <Check size={10} />} {p.code}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="rhp-insp-actions">
              {selectedResource.url && selectedResource.url.startsWith('http') && (
                <a
                  href={selectedResource.url}
                  target="_blank"
                  rel="noreferrer"
                  className="rhp-btn-lime-full"
                >
                  {selectedResource.isGithubStar ? 'Apri su GitHub' : 'Apri Sito'}{' '}
                  <ExternalLink size={12} />
                </a>
              )}
              {selectedResource.githubHomepage && (
                <a
                  href={selectedResource.githubHomepage}
                  target="_blank"
                  rel="noreferrer"
                  className="rhp-btn-ghost-full"
                  style={{ textDecoration: 'none', justifyContent: 'center' }}
                >
                  <Globe size={12} /> Sito / Docs <ExternalLink size={11} />
                </a>
              )}
              <div className="rhp-insp-btn-row">
                <button
                  type="button"
                  className="rhp-btn-ghost-full"
                  onClick={() => handleCopyUrl(selectedResource)}
                >
                  {copiedId === selectedResource.id ? (
                    <>
                      <Check size={12} /> Copiato
                    </>
                  ) : (
                    <>
                      <Copy size={12} /> Copia URL
                    </>
                  )}
                </button>
                {selectedResource.livePreviewUrl && (
                  <button
                    type="button"
                    className="rhp-btn-ghost-full"
                    onClick={() => setLivePreviewRes(selectedResource)}
                  >
                    <Eye size={12} /> Anteprima
                  </button>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="rhp-empty">
            <Sparkles size={20} />
            <span>Seleziona una risorsa per vedere i dettagli.</span>
          </div>
        )}
      </aside>}

      {/* Live Preview Modal */}
      {livePreviewRes && livePreviewRes.livePreviewUrl && (
        <div className="modal-backdrop" onClick={() => setLivePreviewRes(null)}>
          <div className="live-preview-modal" onClick={(e) => e.stopPropagation()}>
            <header className="live-preview-header">
              <div>
                <h4>{livePreviewRes.name}</h4>
                <span>{livePreviewRes.description}</span>
              </div>
              <button
                type="button"
                className="btn-secondary-calm"
                onClick={() => setLivePreviewRes(null)}
              >
                <X size={15} /> Chiudi
              </button>
            </header>
            <iframe
              src={livePreviewRes.livePreviewUrl}
              title={livePreviewRes.name}
              style={{ width: '100%', height: '72vh', border: 'none', borderRadius: 10 }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
