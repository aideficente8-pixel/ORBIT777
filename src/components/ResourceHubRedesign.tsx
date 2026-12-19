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
  LayoutGrid,
  List,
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
import { RESOURCE_FOLDERS } from '../data/orbitCatalog';

interface ResourceHubRedesignProps {
  projects: RealProject[];
  catalog: CatalogResource[];
  totalRawResourcesCount: number;
  trashedResourceIds: string[];
  onToggleTrashResourceSandbox: (resourceId: string) => void;
}

const CUSTOM_RES_STORAGE_KEY = 'orbit777_custom_resources_v1';
const CUSTOM_SHORTCUTS_STORAGE_KEY = 'orbit777_rh_shortcuts_v1';
const GITHUB_STARS_CACHE_KEY = 'orbit777_github_stars_cache_v1';
const PINNED_PROJECTS_STORAGE_KEY = 'orbit777_rh_pinned_projects_v1';

interface ResourceShortcut {
  id: string;
  label: string;
  match: string;
  domain?: string;
  isBuiltinGithub?: boolean;
  isBuiltinGithubStars?: boolean;
}

const DEFAULT_SHORTCUTS: ResourceShortcut[] = [
  {
    id: 'github-stars',
    label: 'GitHub Stars',
    match: 'github-stars',
    domain: 'github.com',
    isBuiltinGithubStars: true,
  },
  {
    id: 'github',
    label: 'GitHub',
    match: 'github.com',
    domain: 'github.com',
    isBuiltinGithub: true,
  },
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
  totalRawResourcesCount,
  trashedResourceIds,
  onToggleTrashResourceSandbox,
}) => {
  const [selectedFolder, setSelectedFolder] = useState<string>('all');
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [freeOnly, setFreeOnly] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedId, setSelectedId] = useState<string>('');
  const [livePreviewRes, setLivePreviewRes] = useState<CatalogResource | null>(null);
  const [copiedId, setCopiedId] = useState<string>('');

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
    setViewMode('list');
  };

  const handleAddShortcut = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newScLabel.trim();
    const match = (newScMatch.trim() || label).toLowerCase();
    if (!label) return;
    const domain = match.includes('.') ? match.replace(/^https?:\/\//, '').split('/')[0] : undefined;
    const created: ResourceShortcut = {
      id: 'sc-' + Date.now(),
      label,
      match,
      domain,
    };
    setCustomShortcuts((prev) => [...prev, created]);
    setNewScLabel('');
    setNewScMatch('');
    setShowAddShortcut(false);
    setActiveShortcutId(created.id);
    setSelectedFolder('all');
    setViewMode('list');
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
    const activeSc = activeShortcutId
      ? allShortcuts.find((s) => s.id === activeShortcutId) || null
      : null;

    return base.filter((res) => {
      if (activeSc && !matchesShortcut(res, activeSc)) return false;
      if (!activeSc && selectedFolder !== 'all' && selectedFolder !== 'trash') {
        if (res.folderId !== selectedFolder) return false;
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
  ]);

  const selectedResource = useMemo(() => {
    if (visibleResources.length === 0) return null;
    return visibleResources.find((r) => r.id === selectedId) || visibleResources[0];
  }, [visibleResources, selectedId]);

  const folderMetaMap = useMemo(() => {
    const m = new Map<string, (typeof RESOURCE_FOLDERS)[number]>();
    for (const f of RESOURCE_FOLDERS) m.set(f.id, f);
    return m;
  }, []);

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
    <div className="rhp-shell" aria-label="Resource Hub Raindrop Pro">
      {/* COLUMN 1: LEFT FOLDER TREE (Project Panoramica Folder Schema) */}
      <aside className="rhp-col-folders" aria-label="Cartelle Resource Hub">
        <div className="rhp-folders-head">
          <div>
            <span className="rhp-eyebrow">RESOURCE HUB · CARTELLE</span>
            <h2 className="rhp-folders-title">Spazi &amp; Archivio</h2>
          </div>
          <button
            type="button"
            className="rhp-btn-lime-sm"
            onClick={() => setShowAddForm((v) => !v)}
          >
            <Plus size={12} /> Risorsa
          </button>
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

          {RESOURCE_FOLDERS.map((folder) => {
            const itemsInFolder = activeCatalog.filter((r) => r.folderId === folder.id);
            const isActive = selectedFolder === folder.id;
            const isExpanded = Boolean(expandedFolders[folder.id]);
            const displayCount =
              folder.id === 'archivio-workspace' && totalRawResourcesCount > itemsInFolder.length
                ? totalRawResourcesCount
                : itemsInFolder.length;

            return (
              <div key={folder.id} className="rhp-folder-group">
                <div
                  role="button"
                  tabIndex={0}
                  className={`rhp-folder-pill ${isActive ? 'is-active' : ''}`}
                  onClick={() => {
                    setActiveShortcutId(null);
                    setSelectedFolder(folder.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setSelectedFolder(folder.id);
                  }}
                >
                  <span
                    className="rhp-folder-ico"
                    style={{
                      color: folder.color,
                      background: `${folder.color}1C`,
                      borderColor: `${folder.color}4A`,
                    }}
                  >
                    {folder.id === 'github-stars' ? (
                      <Star size={14} />
                    ) : isActive || isExpanded ? (
                      <FolderOpen size={14} />
                    ) : (
                      <Folder size={14} />
                    )}
                  </span>
                  <span className="rhp-folder-name" title={folder.name}>
                    {folder.name}
                  </span>
                  <span className="rhp-folder-right">
                    <span className="rhp-folder-count">{displayCount}</span>
                    {itemsInFolder.length > 0 && (
                      <button
                        type="button"
                        className="rhp-folder-chev"
                        aria-label={isExpanded ? 'Comprimi cartella' : 'Espandi cartella'}
                        onClick={(e) => toggleFolderExpand(folder.id, e)}
                      >
                        {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                      </button>
                    )}
                  </span>
                </div>

                {/* Project-style indented child items when expanded */}
                {isExpanded && itemsInFolder.length > 0 && (
                  <div className="rhp-folder-children">
                    {itemsInFolder.slice(0, 8).map((child) => (
                      <button
                        key={child.id}
                        type="button"
                        className={`rhp-folder-child ${selectedResource?.id === child.id ? 'is-active' : ''}`}
                        onClick={() => {
                          setSelectedFolder(folder.id);
                          setSelectedId(child.id);
                        }}
                      >
                        <span className="rhp-child-dot" style={{ background: folder.color }} />
                        <span className="rhp-child-title" title={child.name}>
                          {child.name}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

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
      <section className="rhp-col-gallery" aria-label="Galleria Risorse">
        {/* Shortcuts Bar (GitHub first + custom shortcuts) */}
        <div className="rhp-shortcuts-bar" aria-label="Shortcut rapidi">
          <span className="rhp-sc-label">SHORTCUT</span>
          <div className="rhp-sc-pills">
            {allShortcuts.map((sc) => {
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
              onClick={() => setShowAddShortcut((v) => !v)}
              title="Aggiungi nuovo shortcut"
            >
              <Plus size={12} /> Shortcut
            </button>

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
          </div>
        </div>

        {showAddShortcut && (
          <form className="rhp-sc-form" onSubmit={handleAddShortcut}>
            <input
              type="text"
              className="rhp-input"
              placeholder="Nome (es. Figma, YouTube, Vercel...)"
              value={newScLabel}
              onChange={(e) => setNewScLabel(e.target.value)}
              required
              autoFocus
            />
            <input
              type="text"
              className="rhp-input"
              placeholder="Dominio o filtro (es. figma.com)"
              value={newScMatch}
              onChange={(e) => setNewScMatch(e.target.value)}
            />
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

          <div className="rhp-toolbar-actions">
            <button
              type="button"
              className={`rhp-filter-chip ${freeOnly ? 'is-active' : ''}`}
              onClick={() => setFreeOnly((v) => !v)}
            >
              Gratis / OS
            </button>
            <div className="rhp-view-toggle" role="group" aria-label="Vista">
              <button
                type="button"
                className={viewMode === 'grid' ? 'is-active' : ''}
                onClick={() => setViewMode('grid')}
                title="Vista Griglia"
              >
                <LayoutGrid size={13} />
              </button>
              <button
                type="button"
                className={viewMode === 'list' ? 'is-active' : ''}
                onClick={() => setViewMode('list')}
                title="Vista Lista"
              >
                <List size={13} />
              </button>
            </div>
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
              />
              <select
                className="rhp-input"
                value={newFolder}
                onChange={(e) => setNewFolder(e.target.value)}
              >
                {RESOURCE_FOLDERS.map((f) => (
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

        {/* Cards Grid or Compact List */}
        {visibleResources.length > 0 ? (
          <div className={viewMode === 'grid' ? 'rhp-grid' : 'rhp-list'}>
            {visibleResources.map((res) => {
              const isSelected = selectedResource?.id === res.id;
              const linked = getResourceProjects(res);
              const folderMeta = res.folderId ? folderMetaMap.get(res.folderId) : undefined;

              if (viewMode === 'list') {
                return (
                  <button
                    key={res.id}
                    type="button"
                    className={`rhp-list-row ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => setSelectedId(res.id)}
                  >
                    <WebsiteLogoBadge
                      url={res.url}
                      avatarUrl={res.githubOwnerAvatar}
                      name={res.name}
                      accent={folderMeta?.color || '#a3e635'}
                      size="sm"
                    />
                    <div className="rhp-list-main">
                      <strong>{res.name}</strong>
                      <span>{res.whenToUse || res.description}</span>
                    </div>
                    {res.isGithubStar ? (
                      <>
                        {res.githubLanguage && (
                          <span className="rhp-lang-pill">{res.githubLanguage}</span>
                        )}
                        <span className="rhp-star-pill">
                          <Star size={11} /> {formatCompactStars(res.githubStars)}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="rhp-kind-pill">{res.kind}</span>
                        {res.isFreeOrOpenSource && <span className="rhp-free-pill">Gratis</span>}
                      </>
                    )}
                  </button>
                );
              }

              return (
                <article
                  key={res.id}
                  role="button"
                  tabIndex={0}
                  className={`rhp-card ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => setSelectedId(res.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setSelectedId(res.id);
                  }}
                >
                  {renderCoverGraphic(res, false)}
                  <div className="rhp-card-body">
                    <div className="rhp-card-top">
                      <h3 className="rhp-card-title" title={res.name}>
                        {res.name}
                      </h3>
                      {res.isGithubStar && res.githubLanguage ? (
                        <span className="rhp-lang-pill">{res.githubLanguage}</span>
                      ) : (
                        res.isFreeOrOpenSource && <span className="rhp-free-pill">Gratis</span>
                      )}
                    </div>
                    <p className="rhp-card-desc">
                      {res.whenToUse || res.description || res.purpose}
                    </p>
                    <div className="rhp-card-foot">
                      {folderMeta && (
                        <span className="rhp-mini-tag" style={{ color: folderMeta.color }}>
                          {folderMeta.shortName}
                        </span>
                      )}
                      {linked.slice(0, 2).map((u, idx) => (
                        <span key={idx} className="rhp-used-chip">
                          {u}
                        </span>
                      ))}
                    </div>
                  </div>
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
      <aside className="rhp-col-inspector" aria-label="Inspector Risorsa">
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

              {renderCoverGraphic(selectedResource, true)}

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
      </aside>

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
