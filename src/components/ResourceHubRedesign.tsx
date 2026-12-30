import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlignLeft,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  Eye,
  Folder,
  FolderOpen,
  Globe,
  ListOrdered,
  Pencil,
  Pin,
  Plus,
  RefreshCw,
  RotateCcw,
  Rss,
  Search,
  Sparkles,
  Star,
  Terminal,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import type { CatalogResource, RealProject } from '../types';
import {
  GITHUB_AI_RANKINGS_BY_PROJECT,
  RESOURCE_FOLDERS,
} from '../data/orbitCatalog';
import {
  discoveryMatchesProject,
  discoveryNameKey,
  discoveryUrlKey,
  withDiscoveryResources,
} from '../data/discoveryCatalog';
import {
  DEFAULT_AI_TARGETS,
  DEFAULT_SHORTCUTS,
  DEFAULT_SHORTCUT_GROUPS,
  FOLDER_COLOR_SWATCHES,
  GITHUB_REPO_OTHER_CATEGORY,
  GITHUB_REPO_SMART_CATEGORIES,
  accentPairForFolder,
  buildDefaultChatCommands,
  buildDefaultPipeline,
  extractDomain,
  formatCommandsText,
  formatCompactStars,
  getFaviconUrl,
  getGithubRepoCategoryIds,
  getGithubRepoCategoryLabels,
  getHighResFaviconForDomain,
  getProjectMatchAliases,
  getRankingGroupIdForFilter,
  getResourceStableKey,
  getWebsiteCardTags,
  normalizeUrlKey,
  normalizeWebsiteUrl,
  parseCommandsText,
  prettifyWebsiteLabel,
  toDayIsoKey,
  toNumberedCardItems,
  type AiLinkState,
  type CardBodyMode,
  type CardCommandItem,
  type CardPipelineData,
  type CardTextOverride,
  type HubFolder,
  type ResourceShortcut,
  type ShortcutGroup,
  type VaultResourceEntry,
  type VaultSiteRecord,
  type WebsiteLogoFolder,
} from './resourceHub/resourceHubHelpers';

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
const WEBSITE_FOLDERS_STORAGE_KEY = 'orbit777_rh_website_folders_v1';
const WEBSITE_FOLDER_ITEMS_STORAGE_KEY = 'orbit777_rh_website_folder_items_v1';
const GITHUB_STARS_CACHE_KEY = 'orbit777_github_stars_cache_v1';
const KNOWN_GITHUB_STARS_STORAGE_KEY = 'orbit777_rh_known_github_stars_v1';
const REPO_STARS_TO_CHECK_STORAGE_KEY = 'orbit777_rh_repo_stars_to_check_v1';
const STARRED_RESOURCES_STORAGE_KEY = 'orbit777_rh_starred_resources_v1';
const PINNED_PROJECTS_STORAGE_KEY = 'orbit777_rh_pinned_projects_v1';
const FOLDERS_STORAGE_KEY = 'orbit777_rh_custom_folders_v1';
const FOLDER_OVERRIDES_STORAGE_KEY = 'orbit777_rh_folder_overrides_v1';
const HIDDEN_FOLDERS_STORAGE_KEY = 'orbit777_rh_hidden_folders_v1';
const FOLDER_ASSIGNMENTS_STORAGE_KEY = 'orbit777_rh_folder_assignments_v1';
const AI_TARGETS_STORAGE_KEY = 'orbit777_rh_ai_targets_v1';
const AI_LINKS_STORAGE_KEY = 'orbit777_rh_ai_links_v1';
const CARD_BODY_MODE_STORAGE_KEY = 'orbit777_rh_card_body_mode_v1';
const CARD_BODY_OVERRIDES_STORAGE_KEY = 'orbit777_rh_card_body_overrides_v1';
const CARD_TEXT_OVERRIDES_STORAGE_KEY = 'orbit777_rh_card_text_overrides_v1';
const BEST_REPOS_CACHE_KEY = 'orbit777_rh_best_repos_cache_v1';
const BEST_REPOS_TO_CHECK_STORAGE_KEY = 'orbit777_rh_best_repos_to_check_v1';
const KNOWN_BEST_REPOS_STORAGE_KEY = 'orbit777_rh_known_best_repos_v1';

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

const WebsiteTileLogo: React.FC<{ group: ShortcutGroup }> = ({ group }) => {
  const [failed, setFailed] = useState(false);
  const faviconUrl = getHighResFaviconForDomain(group.domain);

  useEffect(() => {
    setFailed(false);
  }, [group.domain, group.url]);

  if (group.id === 'ai-stars') {
    return (
      <span className="rhp-sc-group-logo">
        <Sparkles size={78} strokeWidth={1.4} />
      </span>
    );
  }

  if (group.id === 'github-group') {
    return (
      <span className="rhp-sc-group-logo">
        <GithubLogoIcon size={92} />
      </span>
    );
  }

  const initials = (group.label || group.domain || 'W')
    .replace(/^https?:\/\//i, '')
    .split(/[\s./-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('') || 'W';

  return (
    <span className={`rhp-sc-group-logo ${faviconUrl && !failed ? 'has-favicon' : 'is-monogram'}`}>
      {faviconUrl && !failed ? (
        <img
          src={faviconUrl}
          alt={group.label}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="rhp-sc-group-monogram" aria-hidden="true">
          <strong>{initials}</strong>
          <small>{group.domain || 'website'}</small>
        </span>
      )}
    </span>
  );
};

const WebsiteLogoBadge: React.FC<{
  url?: string;
  avatarUrl?: string;
  name: string;
  accent: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}> = ({ url, avatarUrl, name, accent, size = 'md' }) => {
  const [failed, setFailed] = useState(false);
  const src = avatarUrl || getFaviconUrl(url);
  const isAvatar = Boolean(avatarUrl);

  useEffect(() => {
    setFailed(false);
  }, [url, avatarUrl]);

  return (
    <span
      className={`rhp-site-logo is-${size}`}
      style={{
        borderColor: `${accent}55`,
        '--rhp-logo-accent': accent,
      } as React.CSSProperties}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={name}
          className={isAvatar ? 'is-avatar' : undefined}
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
  const [folderOverrides, setFolderOverrides] = useState<Record<string, { name?: string; color?: string }>>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(FOLDER_OVERRIDES_STORAGE_KEY) || '{}');
      return saved && typeof saved === 'object' ? saved : {};
    } catch {
      return {};
    }
  });
  const [editingFolder, setEditingFolder] = useState<{ id: string; name: string; color: string } | null>(null);
  const [creatingParentId, setCreatingParentId] = useState<string | null | undefined>(undefined);
  const [newFolderName, setNewFolderName] = useState('');
  const [confirmDeleteFolderId, setConfirmDeleteFolderId] = useState<string | null>(null);
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [kindFilter, setKindFilter] = useState<string>('all');
  const [compatibilityFilter, setCompatibilityFilter] = useState<string>('all');
  const [installationFilter, setInstallationFilter] = useState<string>('all');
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
  const [globalCardBodyMode, setGlobalCardBodyMode] = useState<CardBodyMode>(() => {
    try {
      const saved = localStorage.getItem(CARD_BODY_MODE_STORAGE_KEY);
      return saved === 'list' || saved === 'commands' ? saved : 'desc';
    } catch {
      return 'desc';
    }
  });
  const [copiedCmdKey, setCopiedCmdKey] = useState<string>('');
  const [showActivityHeatmap, setShowActivityHeatmap] = useState(false);
  const [selectedActivityDay, setSelectedActivityDay] = useState<string | null>(null);
  const [enrichingResourceId, setEnrichingResourceId] = useState<string | null>(null);
  const [enrichFeedback, setEnrichFeedback] = useState<{ id: string; msg: string } | null>(null);
  const [cardBodyOverrides, setCardBodyOverrides] = useState<Record<string, CardBodyMode>>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CARD_BODY_OVERRIDES_STORAGE_KEY) || '{}');
      return saved && typeof saved === 'object' ? saved : {};
    } catch {
      return {};
    }
  });
  const [cardTextOverrides, setCardTextOverrides] = useState<Record<string, CardTextOverride>>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CARD_TEXT_OVERRIDES_STORAGE_KEY) || '{}');
      return saved && typeof saved === 'object' ? saved : {};
    } catch {
      return {};
    }
  });
  const [inlineEditCard, setInlineEditCard] = useState<{
    id: string;
    mode: CardBodyMode;
    draft: string;
  } | null>(null);
  const [topbarQuickAddHost, setTopbarQuickAddHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    setTopbarQuickAddHost(document.getElementById('orb-topbar-quickadd-slot'));
  }, []);
  useEffect(() => { localStorage.setItem(AI_TARGETS_STORAGE_KEY, JSON.stringify(aiTargets)); }, [aiTargets]);
  useEffect(() => { localStorage.setItem(AI_LINKS_STORAGE_KEY, JSON.stringify(aiLinks)); }, [aiLinks]);
  useEffect(() => { localStorage.setItem(CARD_BODY_MODE_STORAGE_KEY, globalCardBodyMode); }, [globalCardBodyMode]);
  useEffect(() => { localStorage.setItem(CARD_BODY_OVERRIDES_STORAGE_KEY, JSON.stringify(cardBodyOverrides)); }, [cardBodyOverrides]);
  useEffect(() => { localStorage.setItem(CARD_TEXT_OVERRIDES_STORAGE_KEY, JSON.stringify(cardTextOverrides)); }, [cardTextOverrides]);

  const setCardBodyModeForOne = (resourceId: string, mode: CardBodyMode) => {
    setCardBodyOverrides((prev) => {
      const next = { ...prev };
      if (mode === globalCardBodyMode) {
        delete next[resourceId];
      } else {
        next[resourceId] = mode;
      }
      return next;
    });
  };

  const updateCardTextOverride = (
    resourceId: string,
    field: 'desc' | 'list' | 'commands',
    value: string
  ) => {
    setCardTextOverrides((prev) => ({
      ...prev,
      [resourceId]: {
        ...(prev[resourceId] || {}),
        [field]: value,
      },
    }));
  };

  const updateCardPipelineOverride = (
    resourceId: string,
    stage: keyof CardPipelineData,
    value: string,
    fallback: CardPipelineData
  ) => {
    setCardTextOverrides((prev) => ({
      ...prev,
      [resourceId]: {
        ...(prev[resourceId] || {}),
        pipeline: {
          ...(prev[resourceId]?.pipeline || fallback),
          [stage]: value,
        },
      },
    }));
  };

  const clearCardTextOverride = (resourceId: string) => {
    setCardTextOverrides((prev) => {
      const next = { ...prev };
      delete next[resourceId];
      return next;
    });
  };

  const getDefaultResourceBody = (res: CatalogResource) =>
    res.whenToUse || res.description || res.purpose || 'Aggiungi una descrizione...';

  const getResourceDescText = (res: CatalogResource) => {
    const customDesc = cardTextOverrides[res.id]?.desc;
    if (customDesc !== undefined) return customDesc;
    return getDefaultResourceBody(res).replace(/\r?\n+/g, ' ').trim();
  };

  const getResourceListItems = (res: CatalogResource) => {
    const customList = cardTextOverrides[res.id]?.list;
    const baseText = cardTextOverrides[res.id]?.desc ?? getDefaultResourceBody(res);
    return toNumberedCardItems(res, baseText, customList);
  };

  const getResourceCommands = (res: CatalogResource): CardCommandItem[] => {
    const customCmds = cardTextOverrides[res.id]?.commands;
    if (customCmds !== undefined) {
      return parseCommandsText(customCmds);
    }
    return buildDefaultChatCommands(res);
  };

  const getResourcePipeline = (res: CatalogResource): CardPipelineData => {
    const customPipe = cardTextOverrides[res.id]?.pipeline;
    if (customPipe) return customPipe;
    return buildDefaultPipeline(res, getResourceDescText(res));
  };

  const handleCopyChatCommand = (key: string, command: string) => {
    navigator.clipboard?.writeText(command).catch(() => {});
    setCopiedCmdKey(key);
    window.setTimeout(() => {
      setCopiedCmdKey((prev) => (prev === key ? '' : prev));
    }, 1500);
  };

  const handleEnrichFromBestRepos = async (res: CatalogResource) => {
    const repoArg =
      res.url && extractDomain(res.url) === 'github.com' ? res.url : res.name;
    if (!repoArg) return;
    setEnrichingResourceId(res.id);
    setEnrichFeedback(null);
    try {
      const params = new URLSearchParams({
        repo: repoArg,
        desc: getResourceDescText(res),
      });
      const resp = await fetch(`/api/orbit-777/best-repos/enrich?${params.toString()}`, {
        headers: { Accept: 'application/json' },
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      if (data?.ok) {
        setCardTextOverrides((prev) => ({
          ...prev,
          [res.id]: {
            ...(prev[res.id] || {}),
            ...(data.description ? { desc: data.description } : {}),
            ...(Array.isArray(data.steps) && data.steps.length > 0
              ? { list: data.steps.join('\n') }
              : {}),
            ...(Array.isArray(data.commands) && data.commands.length > 0
              ? { commands: formatCommandsText(data.commands) }
              : {}),
            ...(data.pipeline ? { pipeline: data.pipeline } : {}),
          },
        }));
        setEnrichFeedback({
          id: res.id,
          msg: data.foundOnBestRepos
            ? 'Arricchito da BestGitHubRepos (descrizione, passi, pipeline e comandi)'
            : 'Generati passi, pipeline e comandi pronti per la chat',
        });
      }
    } catch {
      setEnrichFeedback({
        id: res.id,
        msg: 'Impossibile contattare BestGitHubRepos al momento',
      });
    } finally {
      setEnrichingResourceId(null);
    }
  };

  const openInlineCardEdit = (res: CatalogResource, mode: CardBodyMode) => {
    const initialDraft =
      mode === 'list'
        ? (cardTextOverrides[res.id]?.list ?? getResourceListItems(res).join('\n'))
        : mode === 'commands'
          ? (cardTextOverrides[res.id]?.commands ?? formatCommandsText(getResourceCommands(res)))
          : getResourceDescText(res);
    setInlineEditCard({ id: res.id, mode, draft: initialDraft });
  };

  const saveInlineCardEdit = () => {
    if (!inlineEditCard) return;
    updateCardTextOverride(inlineEditCard.id, inlineEditCard.mode, inlineEditCard.draft);
    setInlineEditCard(null);
  };

  const customModeCount = Object.keys(cardBodyOverrides).length;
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
  useEffect(() => { localStorage.setItem(FOLDER_OVERRIDES_STORAGE_KEY, JSON.stringify(folderOverrides)); }, [folderOverrides]);
  useEffect(() => { localStorage.setItem(HIDDEN_FOLDERS_STORAGE_KEY, JSON.stringify(hiddenFolderIds)); }, [hiddenFolderIds]);
  useEffect(() => { localStorage.setItem(FOLDER_ASSIGNMENTS_STORAGE_KEY, JSON.stringify(folderAssignments)); }, [folderAssignments]);

  const allFolders = useMemo<HubFolder[]>(
    () =>
      [...RESOURCE_FOLDERS, ...customFolders]
        .filter((f) => !hiddenFolderIds.includes(f.id))
        .map((f) => {
          const ov = folderOverrides[f.id];
          if (!ov) return f;
          const nextName = ov.name?.trim() || f.name;
          return {
            ...f,
            name: nextName,
            shortName: nextName,
            color: ov.color || f.color,
          };
        }),
    [customFolders, hiddenFolderIds, folderOverrides]
  );

  // Left sidebar folders strictly exclude logo-scoped sub-folders (which live only under their Website Logo tile)
  const sidebarFolders = useMemo<HubFolder[]>(
    () => allFolders.filter((f) => !f.logoScoped),
    [allFolders]
  );

  const startEditingFolder = (folder: HubFolder) => {
    setConfirmDeleteFolderId(null);
    setEditingFolder({ id: folder.id, name: folder.name, color: folder.color || '#38BDF8' });
  };

  const handleSaveEditFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFolder) return;
    const cleanName = editingFolder.name.trim();
    if (!cleanName) return;
    setFolderOverrides((prev) => ({
      ...prev,
      [editingFolder.id]: { name: cleanName, color: editingFolder.color },
    }));
    setCustomFolders((prev) =>
      prev.map((f) =>
        f.id === editingFolder.id
          ? { ...f, name: cleanName, shortName: cleanName, color: editingFolder.color }
          : f
      )
    );
    setEditingFolder(null);
  };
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
    try {
      const value = JSON.parse(localStorage.getItem(SHORTCUT_GROUPS_STORAGE_KEY) || '[]');
      const savedGroups: ShortcutGroup[] = Array.isArray(value) ? value : [];
      // Migrate any legacy root customShortcuts (added via old "+ Website") into full Website Logo tiles
      const legacyShortcutsRaw = localStorage.getItem(CUSTOM_SHORTCUTS_STORAGE_KEY);
      const legacyShortcuts: ResourceShortcut[] = legacyShortcutsRaw ? JSON.parse(legacyShortcutsRaw) : [];
      const migrated: ShortcutGroup[] = [];
      const existingLabels = new Set(savedGroups.map((g) => g.label.toLowerCase()));
      for (const sc of legacyShortcuts) {
        if (sc.parentId) continue;
        const normalizedUrl = normalizeWebsiteUrl(sc.label.includes('://') ? sc.label : sc.domain || sc.match);
        const prettyLabel = sc.label.includes('://') ? prettifyWebsiteLabel(sc.label) : sc.label;
        const domain = sc.domain || (normalizedUrl ? extractDomain(normalizedUrl) : undefined);
        if (!existingLabels.has(prettyLabel.toLowerCase())) {
          existingLabels.add(prettyLabel.toLowerCase());
          migrated.push({
            id: `site-${sc.id}`,
            label: prettyLabel,
            url: normalizedUrl,
            domain,
          });
        }
      }
      return [...DEFAULT_SHORTCUT_GROUPS, ...savedGroups, ...migrated];
    } catch {
      return DEFAULT_SHORTCUT_GROUPS;
    }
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
  const [websiteFolders, setWebsiteFolders] = useState<WebsiteLogoFolder[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(WEBSITE_FOLDERS_STORAGE_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  const [websiteFolderItems, setWebsiteFolderItems] = useState<Record<string, string[]>>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(WEBSITE_FOLDER_ITEMS_STORAGE_KEY) || '{}');
      return saved && typeof saved === 'object' ? saved : {};
    } catch {
      return {};
    }
  });
  const [activeWebsiteFolderIds, setActiveWebsiteFolderIds] = useState<string[]>([]);
  const [githubRepoCatsOpen, setGithubRepoCatsOpen] = useState<boolean>(false);
  const [selectedGithubCatIds, setSelectedGithubCatIds] = useState<string[]>([]);
  const [githubRankingOpen, setGithubRankingOpen] = useState<boolean>(false);
  const [selectedRankingProjectIds, setSelectedRankingProjectIds] = useState<string[]>([]);
  const [activeWebsiteSiteFilterId, setActiveWebsiteSiteFilterId] = useState<string | null>(null);
  const [creatingSiteFolderFor, setCreatingSiteFolderFor] = useState<{
    websiteId: string;
    parentId?: string;
  } | null>(null);
  const [newSiteFolderName, setNewSiteFolderName] = useState('');
  const [openSiteFolderPath, setOpenSiteFolderPath] = useState<string[]>([]);
  const [siteFolderPickerId, setSiteFolderPickerId] = useState<string | null>(null);
  const [siteFolderPickerSearch, setSiteFolderPickerSearch] = useState('');
  const [targetWebsiteFolderForNewRes, setTargetWebsiteFolderForNewRes] = useState<string | null>(null);
  const [addingShortcutToGroup, setAddingShortcutToGroup] = useState<string | null>(null);

  useEffect(() => {
    // Strip migrated legacy root customShortcuts so no orphan pills remain
    setCustomShortcuts((prev) => {
      const onlyChildren = prev.filter((sc) => Boolean(sc.parentId));
      return onlyChildren.length === prev.length ? prev : onlyChildren;
    });
  }, []);
  useEffect(() => { localStorage.setItem(SHORTCUT_RESOURCE_LINKS_STORAGE_KEY, JSON.stringify(shortcutResourceLinks)); }, [shortcutResourceLinks]);
  useEffect(() => { localStorage.setItem(SHORTCUT_GROUPS_STORAGE_KEY, JSON.stringify(shortcutGroups.filter((group) => !group.builtin))); }, [shortcutGroups]);
  useEffect(() => { localStorage.setItem(WEBSITE_FOLDERS_STORAGE_KEY, JSON.stringify(websiteFolders)); }, [websiteFolders]);
  useEffect(() => { localStorage.setItem(WEBSITE_FOLDER_ITEMS_STORAGE_KEY, JSON.stringify(websiteFolderItems)); }, [websiteFolderItems]);

  const getWebsiteFolderDescendantIds = useCallback(
    (rootFolderId: string): string[] => {
      const result: string[] = [rootFolderId];
      const queue: string[] = [rootFolderId];
      while (queue.length > 0) {
        const current = queue.shift()!;
        for (const folder of websiteFolders) {
          if (folder.parentId === current && !result.includes(folder.id)) {
            result.push(folder.id);
            queue.push(folder.id);
          }
        }
      }
      return result;
    },
    [websiteFolders]
  );

  const getWebsiteFolderResourceIds = useCallback(
    (folderId: string): string[] => {
      const ids = getWebsiteFolderDescendantIds(folderId);
      const set = new Set<string>();
      for (const fid of ids) {
        for (const rid of websiteFolderItems[fid] || []) {
          set.add(rid);
        }
      }
      return Array.from(set);
    },
    [getWebsiteFolderDescendantIds, websiteFolderItems]
  );

  const handleCreateWebsiteFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!creatingSiteFolderFor) return;
    const name = newSiteFolderName.trim();
    if (!name) return;
    const id = `wf-${Date.now()}`;
    const created: WebsiteLogoFolder = {
      id,
      websiteId: creatingSiteFolderFor.websiteId,
      ...(creatingSiteFolderFor.parentId ? { parentId: creatingSiteFolderFor.parentId } : {}),
      name,
    };
    setWebsiteFolders((prev) => [...prev, created]);
    if (creatingSiteFolderFor.parentId) {
      // Build full ancestor path up to parentId so its horizontal sub-folder row stays open
      const chain: string[] = [];
      let cursor: string | undefined = creatingSiteFolderFor.parentId;
      const byId = new Map(websiteFolders.map((f) => [f.id, f]));
      while (cursor && !chain.includes(cursor)) {
        chain.unshift(cursor);
        cursor = byId.get(cursor)?.parentId;
      }
      setOpenSiteFolderPath(chain);
    } else {
      setOpenSiteFolderPath([id]);
    }
    setActiveWebsiteFolderIds([id]);
    setSelectedGithubCatIds([]);
    setActiveWebsiteSiteFilterId(null);
    setActiveShortcutId(null);
    setSelectedFolder('all');
    setNewSiteFolderName('');
    setCreatingSiteFolderFor(null);
  };

  const handleDeleteWebsiteFolder = (folderId: string) => {
    const toRemove = new Set(getWebsiteFolderDescendantIds(folderId));
    setWebsiteFolders((prev) => prev.filter((f) => !toRemove.has(f.id)));
    setWebsiteFolderItems((prev) => {
      const next = { ...prev };
      for (const id of toRemove) delete next[id];
      return next;
    });
    setActiveWebsiteFolderIds((prev) => prev.filter((id) => !toRemove.has(id)));
    setOpenSiteFolderPath((prev) => prev.filter((id) => !toRemove.has(id)));
    if (siteFolderPickerId && toRemove.has(siteFolderPickerId)) {
      setSiteFolderPickerId(null);
    }
  };

  const handleDeleteWebsiteTile = (groupId: string) => {
    const folderIdsToRemove = new Set(
      websiteFolders.filter((f) => f.websiteId === groupId).map((f) => f.id)
    );
    setShortcutGroups((prev) => prev.filter((g) => g.id !== groupId));
    setCustomShortcuts((prev) => prev.filter((sc) => sc.parentId !== groupId));
    setWebsiteFolders((prev) => prev.filter((f) => f.websiteId !== groupId));
    setWebsiteFolderItems((prev) => {
      const next = { ...prev };
      for (const fid of folderIdsToRemove) delete next[fid];
      return next;
    });
    if (expandedShortcutGroup === groupId) setExpandedShortcutGroup(null);
    if (activeWebsiteSiteFilterId === groupId) setActiveWebsiteSiteFilterId(null);
    setActiveWebsiteFolderIds((prev) => prev.filter((id) => !folderIdsToRemove.has(id)));
  };

  const toggleResourceInWebsiteFolder = (folderId: string, resourceId: string) => {
    setWebsiteFolderItems((prev) => {
      const current = prev[folderId] || [];
      const exists = current.includes(resourceId);
      return {
        ...prev,
        [folderId]: exists ? current.filter((id) => id !== resourceId) : [...current, resourceId],
      };
    });
  };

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
    setActiveWebsiteFolderIds([]);
    setActiveWebsiteSiteFilterId(null);
    setGithubRankingOpen(false);
    setSelectedRankingProjectIds([]);
    if (sc.isBuiltinGithubStars) {
      if (activeShortcutId === sc.id && githubRepoCatsOpen && selectedGithubCatIds.length === 0) {
        setActiveShortcutId(null);
        setGithubRepoCatsOpen(false);
        return;
      }
      setActiveShortcutId(sc.id);
      setGithubRepoCatsOpen(true);
      setSelectedFolder('all');
      return;
    }
    setSelectedGithubCatIds([]);
    setGithubRepoCatsOpen(false);
    if (activeShortcutId === sc.id) {
      setActiveShortcutId(null);
      return;
    }
    setActiveShortcutId(sc.id);
    setSelectedFolder('all');
  };

  const toggleGithubRepoCategory = (catId: string) => {
    setActiveWebsiteFolderIds([]);
    setActiveWebsiteSiteFilterId(null);
    setGithubRankingOpen(false);
    setSelectedRankingProjectIds([]);
    setSelectedFolder('all');
    setActiveShortcutId('github-stars');
    setGithubRepoCatsOpen(true);
    setSelectedGithubCatIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const toggleGithubRankingProject = (projId: string) => {
    setActiveWebsiteFolderIds([]);
    setActiveWebsiteSiteFilterId(null);
    setActiveShortcutId(null);
    setSelectedGithubCatIds([]);
    setGithubRepoCatsOpen(false);
    setSelectedFolder('github-ai-ranking');
    setGithubRankingOpen(true);
    setSelectedRankingProjectIds((prev) =>
      prev.includes(projId) ? prev.filter((id) => id !== projId) : [...prev, projId]
    );
  };

  const handleAddShortcut = (e: React.FormEvent) => {
    e.preventDefault();
    const rawUrl = newScUrl.trim();
    const rawLabel = newScLabel.trim();
    const resolvedUrl = normalizeWebsiteUrl(rawUrl || (rawLabel.includes('://') || rawLabel.includes('.') ? rawLabel : ''));
    const label = rawLabel
      ? (rawLabel.includes('://') ? prettifyWebsiteLabel(rawLabel) : rawLabel)
      : (resolvedUrl ? prettifyWebsiteLabel(resolvedUrl) : '');
    if (!label) return;

    // When creating a top-level "+ Website", add it as a full Logo + Name tile next to AI Stars & GitHub
    if (!shortcutCreateParent) {
      const domain = resolvedUrl ? extractDomain(resolvedUrl) : undefined;
      const newGroupId = `site-${Date.now()}`;
      setShortcutGroups((prev) => [
        ...prev,
        {
          id: newGroupId,
          label,
          url: resolvedUrl,
          domain,
        },
      ]);
      setExpandedShortcutGroup(newGroupId);
      setNewScLabel('');
      setNewScMatch('');
      setNewScUrl('');
      setShowAddShortcut(false);
      return;
    }

    const match = (newScMatch.trim() || rawUrl || label).toLowerCase();
    const domain = resolvedUrl ? extractDomain(resolvedUrl) : undefined;
    const created: ResourceShortcut = {
      id: 'sc-' + Date.now(),
      label,
      match,
      domain,
      parentId: shortcutCreateParent,
    };
    setCustomShortcuts((prev) => [...prev, created]);
    if (selectedId) setShortcutResourceLinks((prev) => ({ ...prev, [selectedId]: [...(prev[selectedId] || []), created.id] }));
    setNewScLabel('');
    setNewScMatch('');
    setNewScUrl('');
    setShowAddShortcut(false);
    setActiveShortcutId(created.id);
    setActiveWebsiteFolderIds([]);
    setSelectedGithubCatIds([]);
    setActiveWebsiteSiteFilterId(null);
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
  const [newFolder, setNewFolder] = useState<string>(
    RESOURCE_FOLDERS.find((f) => !f.logoScoped)?.id || 'estetica-ui'
  );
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

  // Live Best GitHub Repositories RSS sync (https://bestgithubrepositories.com/feed.xml)
  const [bestRepos, setBestRepos] = useState<CatalogResource[]>(() => {
    try {
      const raw = localStorage.getItem(BEST_REPOS_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed?.resources)) return parsed.resources;
      }
    } catch {
      // ignore
    }
    return [];
  });
  const [bestReposMeta, setBestReposMeta] = useState<{
    fetchedAt: string;
    totalCount: number;
    stale?: boolean;
    warning?: string;
  }>(() => {
    try {
      const raw = localStorage.getItem(BEST_REPOS_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          fetchedAt: parsed?.fetchedAt || '',
          totalCount: Array.isArray(parsed?.resources) ? parsed.resources.length : 0,
        };
      }
    } catch {
      // ignore
    }
    return { fetchedAt: '', totalCount: 0 };
  });
  const [isSyncingBestRepos, setIsSyncingBestRepos] = useState(false);
  const [bestReposToCheckKeys, setBestReposToCheckKeys] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(BEST_REPOS_TO_CHECK_STORAGE_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(BEST_REPOS_TO_CHECK_STORAGE_KEY, JSON.stringify(bestReposToCheckKeys));
    } catch {
      // ignore
    }
  }, [bestReposToCheckKeys]);
  const bestReposToCheckKeySet = useMemo(() => new Set(bestReposToCheckKeys), [bestReposToCheckKeys]);
  const markBestRepoChecked = (res: CatalogResource) => {
    const key = getResourceStableKey(res);
    setBestReposToCheckKeys((prev) => prev.filter((k) => k !== key));
  };

  const syncBestRepos = useCallback(async (forceRefresh = false) => {
    setIsSyncingBestRepos(true);
    try {
      const qs = forceRefresh ? '?refresh=1' : '';
      const res = await fetch(`/api/orbit-777/best-repos${qs}`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.ok && Array.isArray(data.resources)) {
        const incoming: CatalogResource[] = data.resources;
        const incomingKeys = incoming.map((item) => getResourceStableKey(item));
        try {
          const rawKnown = localStorage.getItem(KNOWN_BEST_REPOS_STORAGE_KEY);
          if (rawKnown === null) {
            // First sync: queue the latest batch into Best Repos To Check so user can triage them right away
            const initialKeys = incomingKeys.slice(0, 30);
            setBestReposToCheckKeys((prev) => Array.from(new Set([...initialKeys, ...prev])));
            localStorage.setItem(KNOWN_BEST_REPOS_STORAGE_KEY, JSON.stringify(Array.from(new Set(incomingKeys))));
          } else {
            const knownArr: string[] = JSON.parse(rawKnown);
            const knownSet = new Set(Array.isArray(knownArr) ? knownArr : []);
            const newlyAdded = incomingKeys.filter((k) => !knownSet.has(k));
            if (newlyAdded.length > 0) {
              for (const k of newlyAdded) knownSet.add(k);
              localStorage.setItem(KNOWN_BEST_REPOS_STORAGE_KEY, JSON.stringify(Array.from(knownSet)));
              setBestReposToCheckKeys((prev) => Array.from(new Set([...newlyAdded, ...prev])));
            }
          }
        } catch {
          // ignore
        }
        setBestRepos(incoming);
        setBestReposMeta({
          fetchedAt: data.fetchedAt || new Date().toISOString(),
          totalCount: incoming.length,
          stale: Boolean(data.stale),
          warning: data.warning,
        });
        try {
          localStorage.setItem(
            BEST_REPOS_CACHE_KEY,
            JSON.stringify({
              fetchedAt: data.fetchedAt || new Date().toISOString(),
              resources: incoming,
            })
          );
        } catch {
          // ignore
        }
      }
    } catch {
      // keep existing cache
    } finally {
      setIsSyncingBestRepos(false);
    }
  }, []);

  useEffect(() => {
    void syncBestRepos(false);
  }, [syncBestRepos]);

  const [vaultSites, setVaultSites] = useState<VaultSiteRecord[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/orbit-777/trading-vault', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (cancelled) return;
        if (payload && Array.isArray(payload.sites)) {
          setVaultSites(payload.sites as VaultSiteRecord[]);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Repo Stars To Check queue (populated automatically when Sync Stars discovers unseen repos; removed only when user marks checked)
  const [repoStarsToCheckKeys, setRepoStarsToCheckKeys] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(REPO_STARS_TO_CHECK_STORAGE_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(REPO_STARS_TO_CHECK_STORAGE_KEY, JSON.stringify(repoStarsToCheckKeys));
    } catch {
      // ignore
    }
  }, [repoStarsToCheckKeys]);

  const toCheckKeySet = useMemo(() => new Set(repoStarsToCheckKeys), [repoStarsToCheckKeys]);

  const markRepoStarChecked = (res: CatalogResource) => {
    const key = getResourceStableKey(res);
    setRepoStarsToCheckKeys((prev) => prev.filter((k) => k !== key));
  };

  const addRepoStarToCheck = (res: CatalogResource) => {
    const key = getResourceStableKey(res);
    setRepoStarsToCheckKeys((prev) => (prev.includes(key) ? prev : [key, ...prev]));
  };

  // Universal favorite/star toggle for ANY website across all Resource Hub views (always sorted first)
  const [starredResourceKeys, setStarredResourceKeys] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STARRED_RESOURCES_STORAGE_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(STARRED_RESOURCES_STORAGE_KEY, JSON.stringify(starredResourceKeys));
    } catch {
      // ignore
    }
  }, [starredResourceKeys]);

  const starredKeySet = useMemo(() => new Set(starredResourceKeys), [starredResourceKeys]);

  const toggleStarResource = (res: CatalogResource) => {
    const key = getResourceStableKey(res);
    setStarredResourceKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [key, ...prev]
    );
  };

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
        const incoming: CatalogResource[] = data.resources;
        const incomingKeys = incoming.map((item) => getResourceStableKey(item));

        try {
          const rawKnown = localStorage.getItem(KNOWN_GITHUB_STARS_STORAGE_KEY);
          if (rawKnown === null) {
            // First-time baseline: if we already had cached stars, detect any newly added ones; otherwise seed baseline cleanly
            const rawPrevCache = localStorage.getItem(GITHUB_STARS_CACHE_KEY);
            const prevCached: CatalogResource[] = rawPrevCache
              ? JSON.parse(rawPrevCache)?.resources || []
              : [];
            if (prevCached.length > 0) {
              const prevSet = new Set(prevCached.map((item) => getResourceStableKey(item)));
              const newlyFound = incomingKeys.filter((k) => !prevSet.has(k));
              if (newlyFound.length > 0) {
                setRepoStarsToCheckKeys((prev) => Array.from(new Set([...newlyFound, ...prev])));
              }
            }
            localStorage.setItem(KNOWN_GITHUB_STARS_STORAGE_KEY, JSON.stringify(Array.from(new Set(incomingKeys))));
          } else {
            const knownArr: string[] = JSON.parse(rawKnown);
            const knownSet = new Set(Array.isArray(knownArr) ? knownArr : []);
            const newlyAdded = incomingKeys.filter((k) => !knownSet.has(k));
            if (newlyAdded.length > 0) {
              for (const k of newlyAdded) knownSet.add(k);
              localStorage.setItem(KNOWN_GITHUB_STARS_STORAGE_KEY, JSON.stringify(Array.from(knownSet)));
              setRepoStarsToCheckKeys((prev) => Array.from(new Set([...newlyAdded, ...prev])));
            }
          }
        } catch {
          // ignore storage errors
        }

        setGithubStars(incoming);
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
              resources: incoming,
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
    const seenUrls = new Set<string>();
    const seenNames = new Set<string>();
    const addUnique = (items: CatalogResource[], out: CatalogResource[]) => {
      for (const r of items) {
        const urlKey = discoveryUrlKey(r.url) || normalizeUrlKey(r.url);
        const nameKey = discoveryNameKey(r.name);
        if (urlKey && seenUrls.has(urlKey)) continue;
        if (!urlKey && nameKey && seenNames.has(nameKey)) continue;
        if (urlKey) seenUrls.add(urlKey);
        if (nameKey) seenNames.add(nameKey);
        out.push(r);
      }
    };
    const merged: CatalogResource[] = [];
    addUnique(customResources, merged);
    addUnique(githubStars, merged);
    addUnique(bestRepos, merged);
    addUnique(catalog, merged);
    return withDiscoveryResources(merged);
  }, [customResources, githubStars, bestRepos, catalog]);

  const trashedSet = useMemo(() => new Set(trashedResourceIds), [trashedResourceIds]);

  const activeCatalog = useMemo(
    () => allCatalog.filter((r) => !trashedSet.has(r.id)),
    [allCatalog, trashedSet]
  );

  // Activity Heatmap data (last 70 days / 10 weeks of starred & discovered BestRepos)
  const activityHeatmapData = useMemo(() => {
    const countsByDay = new Map<string, number>();
    for (const res of activeCatalog) {
      const dayKey = toDayIsoKey(res.githubStarredAt || res.bestRepoPickedAt);
      if (dayKey) {
        countsByDay.set(dayKey, (countsByDay.get(dayKey) || 0) + 1);
      }
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days: Array<{ key: string; label: string; count: number; level: 0 | 1 | 2 | 3 | 4 }> = [];
    let maxCount = 0;
    let totalTracked = 0;
    let activeDays = 0;
    for (let i = 69; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = toDayIsoKey(d.toISOString()) || '';
      const count = countsByDay.get(key) || 0;
      if (count > maxCount) maxCount = count;
      if (count > 0) {
        activeDays += 1;
        totalTracked += count;
      }
      days.push({
        key,
        label: d.toLocaleDateString('it-IT', { day: '2-digit', month: 'short', year: 'numeric' }),
        count,
        level: 0,
      });
    }
    for (const cell of days) {
      if (cell.count === 0) cell.level = 0;
      else if (cell.count === 1) cell.level = 1;
      else if (cell.count <= 3) cell.level = 2;
      else if (cell.count <= 8) cell.level = 3;
      else cell.level = 4;
    }
    return { days, activeDays, totalTracked, maxCount };
  }, [activeCatalog]);

  const trashedCatalog = useMemo(
    () => allCatalog.filter((r) => trashedSet.has(r.id)),
    [allCatalog, trashedSet]
  );

  const getResourceProjects = (res: CatalogResource): string[] => {
    const base = Array.isArray(res.usedIn) ? res.usedIn : [];
    const extra = pinnedByResource[res.id] || [];
    return Array.from(new Set([...base, ...extra]));
  };

  const rankedGithubResources = useMemo(() => {
    const liveByRepo = new Map<string, CatalogResource>();
    for (const item of activeCatalog) {
      const n = (item.name || '').trim().toLowerCase();
      if (n) liveByRepo.set(n, item);
      const u = normalizeUrlKey(item.url);
      if (u) liveByRepo.set(u, item);
    }

    const out: Array<CatalogResource & { _rankScore: number; _rankProjectId: string }> = [];
    for (const group of GITHUB_AI_RANKINGS_BY_PROJECT) {
      for (const entry of group.entries) {
        const liveMatch =
          liveByRepo.get(entry.repo.toLowerCase()) ||
          liveByRepo.get(normalizeUrlKey(entry.url));
        const installedLabel = entry.installed
          ? entry.statusNote
            ? `✓ ${entry.statusNote}`
            : '✓ Installato'
          : 'Da valutare';
        const tags = Array.from(
          new Set(
            [
              `#${entry.rank} · ${entry.score}/100`,
              group.label,
              installedLabel,
              ...(liveMatch?.githubLanguage ? [liveMatch.githubLanguage] : []),
            ].filter(Boolean)
          )
        );
        out.push({
          id: `gh-rank:${group.id}:${entry.repo}`,
          name: entry.repo,
          description: `[${entry.score}/100 · ${group.label}${entry.installed ? ' · ✓ Installato' : ''}] ${entry.reason}`,
          purpose: `Punteggio ${entry.score}/100 per ${group.label} — ${entry.reason}`,
          whenToUse: entry.reason,
          url: entry.url,
          kind: 'github-star',
          tags,
          status: 'active',
          notes: `Classifica ${group.label} #${entry.rank} · Voto ${entry.score}/100 (${installedLabel})`,
          strengths: `Voto ${entry.score}/100 · ${group.label} · ${installedLabel}`,
          usedIn: [group.label],
          folderId: 'github-ai-ranking',
          isFreeOrOpenSource: true,
          isGithubStar: true,
          githubStars: liveMatch?.githubStars,
          githubForks: liveMatch?.githubForks,
          githubLanguage: liveMatch?.githubLanguage,
          githubOwnerAvatar: liveMatch?.githubOwnerAvatar,
          githubHomepage: liveMatch?.githubHomepage,
          _rankScore: entry.score,
          _rankProjectId: group.id,
        });
      }
    }
    return out;
  }, [activeCatalog]);

  const projectFilterOptions = useMemo(() => {
    const opts: Array<{
      key: string;
      label: string;
      name: string;
      aliases: string[];
      vaultSite?: VaultSiteRecord;
      rankingGroupId: 'orbit777' | 'forma' | 'personal-os' | null;
    }> = [];
    const matchedVaultIds = new Set<string>();

    for (const p of projects) {
      const aliases = getProjectMatchAliases(p.code, p.name);
      const matchedVault = vaultSites.find((vs) => {
        const vsAliases = getProjectMatchAliases(vs.name, vs.name);
        return vsAliases.some((a) => aliases.includes(a));
      });
      if (matchedVault) matchedVaultIds.add(matchedVault.id);
      opts.push({
        key: p.code,
        label: p.code,
        name: p.name,
        aliases,
        vaultSite: matchedVault,
        rankingGroupId: getRankingGroupIdForFilter(p.code, p.name),
      });
    }

    for (const vs of vaultSites) {
      if (matchedVaultIds.has(vs.id)) continue;
      const aliases = getProjectMatchAliases(vs.name, vs.name);
      opts.push({
        key: vs.name,
        label: vs.name,
        name: vs.name,
        aliases,
        vaultSite: vs,
        rankingGroupId: getRankingGroupIdForFilter(vs.name, vs.name),
      });
    }

    const extraDiscoveryProjects = ['SIGNALS trade', 'AI WIZARD', 'AI GUARDIAN'];
    for (const projName of extraDiscoveryProjects) {
      const aliases = getProjectMatchAliases(projName, projName);
      const alreadyPresent = opts.some((o) =>
        o.aliases.some((a) => aliases.includes(a))
      );
      if (!alreadyPresent) {
        opts.push({
          key: projName,
          label: projName,
          name: projName,
          aliases,
          rankingGroupId: null,
        });
      }
    }

    return opts;
  }, [projects, vaultSites]);

  const projectResourcesByKey = useMemo(() => {
    const liveByRepo = new Map<string, CatalogResource>();
    for (const item of activeCatalog) {
      const n = (item.name || '').trim().toLowerCase();
      if (n) liveByRepo.set(n, item);
      const u = normalizeUrlKey(item.url);
      if (u) liveByRepo.set(u, item);
    }

    const map = new Map<string, CatalogResource[]>();

    for (const opt of projectFilterOptions) {
      const items: CatalogResource[] = [];
      const seenKeys = new Set<string>();
      const rankForProject = opt.rankingGroupId
        ? rankedGithubResources.filter((r) => r._rankProjectId === opt.rankingGroupId)
        : [];
      const rankByUrl = new Map<string, (typeof rankedGithubResources)[number]>();
      for (const r of rankForProject) {
        const uk = normalizeUrlKey(r.url);
        if (uk) rankByUrl.set(uk, r);
      }

      const pushUnique = (res: CatalogResource) => {
        const k = normalizeUrlKey(res.url) || `name:${(res.name || '').trim().toLowerCase()}`;
        if (!k || seenKeys.has(k)) return;
        seenKeys.add(k);
        items.push(res);
      };

      // 1. Live resources saved inside this Project / Website in trading-vault.json
      if (opt.vaultSite) {
        const vs = opt.vaultSite;
        const collectEntry = (entry: VaultResourceEntry, originLabel: string) => {
          const url = (entry.url || '').trim();
          const name = (entry.name || '').trim();
          if (!url && !name) return;
          const urlKey = normalizeUrlKey(url);
          const liveMatch =
            (urlKey ? liveByRepo.get(urlKey) : undefined) ||
            liveByRepo.get(name.toLowerCase());
          const rankMatch = urlKey ? rankByUrl.get(urlKey) : undefined;
          const entryTags = (entry.tags || []).map((t) => (t?.name || '').trim()).filter(Boolean);
          const mergedTags = Array.from(
            new Set(
              [
                ...(rankMatch ? [rankMatch.tags[0]] : []),
                originLabel,
                ...(entry.status ? [entry.status] : []),
                ...(entry.tag ? [entry.tag] : []),
                ...entryTags,
              ].filter(Boolean)
            )
          );
          const mappedKind: CatalogResource['kind'] =
            entry.kind === 'mcp'
              ? 'mcp'
              : entry.kind === 'skill'
                ? 'skill'
                : entry.kind === 'repo' || url.includes('github.com')
                  ? 'github-star'
                  : 'website';
          pushUnique({
            id: `vault:${vs.id}:${entry.id || urlKey || name}`,
            name: name.replace(/^Github\s*[·:\-]\s*/i, '') || liveMatch?.name || url,
            description:
              (entry.description || '').trim() ||
              rankMatch?.description ||
              liveMatch?.description ||
              `Risorsa collegata a ${vs.name} (${originLabel}).`,
            purpose:
              (entry.description || '').trim() ||
              rankMatch?.purpose ||
              `Usato in ${vs.name} › ${originLabel}.`,
            whenToUse:
              (entry.description || '').trim() ||
              rankMatch?.whenToUse ||
              `Collegato a ${vs.name} (${originLabel}).`,
            url: url || liveMatch?.url || '',
            kind: mappedKind,
            tags: mergedTags,
            status: 'active',
            notes: `Salvato in ${vs.name} › ${originLabel}`,
            strengths: rankMatch ? rankMatch.strengths : `${vs.name} · ${originLabel}`,
            usedIn: [vs.name, opt.label],
            folderId: liveMatch?.folderId || 'github-stars',
            isFreeOrOpenSource: true,
            isGithubStar: url.includes('github.com') || Boolean(liveMatch?.isGithubStar),
            githubStars: liveMatch?.githubStars,
            githubForks: liveMatch?.githubForks,
            githubLanguage: liveMatch?.githubLanguage,
            githubOwnerAvatar: liveMatch?.githubOwnerAvatar,
            githubHomepage: liveMatch?.githubHomepage,
          });
        };

        for (const c of vs.companions || []) collectEntry(c, 'Overview');
        for (const t of vs.generalTasks || []) {
          for (const w of t.websites || []) collectEntry(w, 'Overview · Task');
          for (const sub of t.substeps || []) {
            for (const w of sub.websites || []) collectEntry(w, 'Overview · Task');
          }
        }
        for (const sec of vs.sections || []) {
          const secLabel = (sec.title || 'Sezione').trim();
          for (const w of sec.websites || []) collectEntry(w, secLabel);
          for (const s of sec.workings?.sources || []) collectEntry(s, `${secLabel} · Funzionamento`);
          for (const it of sec.workings?.items || []) {
            for (const s of it.sources || []) collectEntry(s, secLabel);
          }
          for (const t of sec.tasks || []) {
            for (const w of t.websites || []) collectEntry(w, secLabel);
            for (const sub of t.substeps || []) {
              for (const w of sub.websites || []) collectEntry(w, secLabel);
            }
          }
        }
      }

      // 2. Ranked Classifica AI (1–100) repositories for this project
      for (const r of [...rankForProject].sort((a, b) => b._rankScore - a._rankScore)) {
        pushUnique(r);
      }

      // 3. Active catalog items pinned/linked via usedIn, project aliases, or proposed discovery associations
      for (const res of activeCatalog) {
        const linked = getResourceProjects(res).join(' ').toLowerCase();
        const tagsHay = (res.tags || []).join(' ').toLowerCase();
        const matchesAlias = opt.aliases.some(
          (alias) =>
            alias.length >= 4 &&
            (linked.includes(alias) ||
              (opt.aliases.includes('crashscope') &&
                (tagsHay.includes('crash') || (res.name || '').toLowerCase().includes('crash'))))
        );
        if (matchesAlias || discoveryMatchesProject(res, opt.aliases)) {
          pushUnique(res);
        }
      }

      map.set(opt.key, items);
    }

    return map;
  }, [projectFilterOptions, activeCatalog, rankedGithubResources, pinnedByResource]);

  const discoveryFilterOptions = useMemo(() => {
    const categories = new Set<string>();
    const kinds = new Set<string>();
    const compatibilities = new Set<string>();
    const installations = new Set<string>();
    for (const res of activeCatalog) {
      if (res.discovery?.category) categories.add(res.discovery.category);
      if (res.kind) kinds.add(res.kind);
      const compat =
        res.discovery?.compatibility ||
        (res.status === 'active' || (res.usedIn && res.usedIn.length > 0)
          ? 'Verificata'
          : 'Da verificare');
      compatibilities.add(compat);
      const inst =
        res.discovery?.installation ||
        (res.status === 'active' || (res.usedIn && res.usedIn.length > 0)
          ? 'Verificato / In uso'
          : 'Da verificare');
      installations.add(inst);
    }
    return {
      categories: Array.from(categories).sort((a, b) => a.localeCompare(b, 'it')),
      kinds: Array.from(kinds).sort((a, b) => a.localeCompare(b, 'it')),
      compatibilities: Array.from(compatibilities).sort((a, b) => a.localeCompare(b, 'it')),
      installations: Array.from(installations).sort((a, b) => a.localeCompare(b, 'it')),
    };
  }, [activeCatalog]);

  const hasActiveDiscoveryFacet =
    categoryFilter !== 'all' ||
    kindFilter !== 'all' ||
    compatibilityFilter !== 'all' ||
    installationFilter !== 'all';

  const matchesDiscoveryFacets = useCallback(
    (res: CatalogResource) => {
      if (categoryFilter !== 'all') {
        const resCat = res.discovery?.category || '';
        if (resCat !== categoryFilter) return false;
      }
      if (kindFilter !== 'all') {
        if ((res.kind || '').toLowerCase() !== kindFilter.toLowerCase()) return false;
      }
      if (compatibilityFilter !== 'all') {
        const resCompat =
          res.discovery?.compatibility ||
          (res.status === 'active' || (res.usedIn && res.usedIn.length > 0)
            ? 'Verificata'
            : 'Da verificare');
        if (resCompat !== compatibilityFilter) return false;
      }
      if (installationFilter !== 'all') {
        const resInst =
          res.discovery?.installation ||
          (res.status === 'active' || (res.usedIn && res.usedIn.length > 0)
            ? 'Verificato / In uso'
            : 'Da verificare');
        if (resInst !== installationFilter) return false;
      }
      return true;
    },
    [categoryFilter, kindFilter, compatibilityFilter, installationFilter]
  );

  const buildSearchHaystack = (res: CatalogResource) => {
    const disc = res.discovery;
    const cmdText = Array.isArray(disc?.commands)
      ? disc.commands.map((c) => `${c.label} ${c.command}`).join(' ')
      : '';
    return `${res.name} ${res.description} ${res.purpose} ${res.whenToUse} ${res.url} ${(res.tags || []).join(' ')} ${res.kind} ${disc?.category || ''} ${(disc?.suggestedProjects || []).join(' ')} ${disc?.compatibility || ''} ${disc?.installation || ''} ${disc?.process || ''} ${disc?.output || ''} ${cmdText}`.toLowerCase();
  };

  const visibleResources = useMemo(() => {
    const activeProjectOpt =
      projectFilter !== 'all'
        ? projectFilterOptions.find((o) => o.key === projectFilter) || null
        : null;

    const isRankingView =
      selectedFolder === 'github-ai-ranking' || selectedRankingProjectIds.length > 0;
    if (isRankingView) {
      const q = search.trim().toLowerCase();
      const effectiveRankIds =
        selectedRankingProjectIds.length > 0
          ? selectedRankingProjectIds
          : activeProjectOpt?.rankingGroupId
            ? [activeProjectOpt.rankingGroupId]
            : [];
      const filteredRanked = rankedGithubResources
        .filter((res) => {
          if (
            effectiveRankIds.length > 0 &&
            !effectiveRankIds.includes(res._rankProjectId)
          ) {
            return false;
          }
          if (q) {
            const hay = `${res.name} ${res.description} ${res.purpose} ${res.whenToUse} ${res.url} ${(res.tags || []).join(' ')}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        })
        .sort((a, b) => b._rankScore - a._rankScore);

      if (starredKeySet.size === 0) return filteredRanked;
      const pinnedFirst: CatalogResource[] = [];
      const rest: CatalogResource[] = [];
      for (const item of filteredRanked) {
        if (starredKeySet.has(getResourceStableKey(item))) pinnedFirst.push(item);
        else rest.push(item);
      }
      return [...pinnedFirst, ...rest];
    }

    // Dedicated live list when a project/website chip is selected in "FILTRA PER PROGETTO"
    if (activeProjectOpt && selectedFolder === 'all' && !activeShortcutId && selectedGithubCatIds.length === 0 && activeWebsiteFolderIds.length === 0 && !activeWebsiteSiteFilterId) {
      const q = search.trim().toLowerCase();
      const projItems = (projectResourcesByKey.get(activeProjectOpt.key) || []).filter((res) => {
        if (freeOnly && !res.isFreeOrOpenSource) return false;
        if (!matchesDiscoveryFacets(res)) return false;
        if (q && !buildSearchHaystack(res).includes(q)) return false;
        return true;
      });
      if (starredKeySet.size === 0) return projItems;
      const pinnedFirst: CatalogResource[] = [];
      const rest: CatalogResource[] = [];
      for (const item of projItems) {
        if (starredKeySet.has(getResourceStableKey(item))) pinnedFirst.push(item);
        else rest.push(item);
      }
      return [...pinnedFirst, ...rest];
    }

    const base = selectedFolder === 'trash' ? trashedCatalog : activeCatalog;
    const visibleFolderIds = new Set([selectedFolder, ...allFolders.filter((folder) => folder.parentId === selectedFolder).map((folder) => folder.id)]);
    const activeSc = activeShortcutId
      ? allShortcuts.find((s) => s.id === activeShortcutId) || null
      : null;
    const activeWfResourceSet =
      activeWebsiteFolderIds.length > 0
        ? new Set(activeWebsiteFolderIds.flatMap((fid) => getWebsiteFolderResourceIds(fid)))
        : null;
    const activeSiteGroup = activeWebsiteSiteFilterId
      ? shortcutGroups.find((g) => g.id === activeWebsiteSiteFilterId) || null
      : null;

    const filtered = base.filter((res) => {
      if (selectedGithubCatIds.length > 0) {
        const isStarred = Boolean(res.isGithubStar) || res.folderId === 'github-stars';
        if (!isStarred) return false;
        const cats = getGithubRepoCategoryIds(res);
        if (!cats.some((cid) => selectedGithubCatIds.includes(cid))) return false;
      } else if (activeWfResourceSet) {
        if (!activeWfResourceSet.has(res.id)) return false;
      } else if (activeSiteGroup) {
        const needle = (activeSiteGroup.domain || activeSiteGroup.label || '').toLowerCase();
        const hay = `${res.name} ${res.url} ${res.description} ${(res.tags || []).join(' ')}`.toLowerCase();
        if (needle && !hay.includes(needle)) return false;
      } else if (activeSc && !matchesShortcut(res, activeSc)) {
        return false;
      } else if (!activeSc && selectedFolder === 'repo-stars-to-check') {
        if (!toCheckKeySet.has(getResourceStableKey(res))) return false;
      } else if (!activeSc && selectedFolder === 'best-repos-to-check') {
        if (!bestReposToCheckKeySet.has(getResourceStableKey(res)) && !res.isBestRepo) return false;
        if (bestReposToCheckKeySet.size > 0 && !bestReposToCheckKeySet.has(getResourceStableKey(res))) return false;
      } else if (!activeSc && selectedFolder !== 'all' && selectedFolder !== 'trash') {
        if (!visibleFolderIds.has(getFolderId(res))) return false;
      }
      if (selectedActivityDay) {
        const resDay = toDayIsoKey(res.githubStarredAt || res.bestRepoPickedAt);
        if (resDay !== selectedActivityDay) return false;
      }
      if (freeOnly && !res.isFreeOrOpenSource) return false;
      if (!matchesDiscoveryFacets(res)) return false;
      if (activeProjectOpt) {
        const linked = getResourceProjects(res).join(' ').toLowerCase();
        const urlKey = normalizeUrlKey(res.url);
        const projItems = projectResourcesByKey.get(activeProjectOpt.key) || [];
        const inProjList = projItems.some(
          (pi) => (urlKey && normalizeUrlKey(pi.url) === urlKey) || pi.id === res.id
        );
        const aliasMatch = activeProjectOpt.aliases.some(
          (alias) => alias.length >= 4 && linked.includes(alias)
        );
        if (!inProjList && !aliasMatch && !discoveryMatchesProject(res, activeProjectOpt.aliases)) {
          return false;
        }
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        if (!buildSearchHaystack(res).includes(q)) return false;
      }
      return true;
    });

    // Always surface user-starred websites first in every list (stable order)
    if (starredKeySet.size === 0) return filtered;
    const pinnedFirst: CatalogResource[] = [];
    const rest: CatalogResource[] = [];
    for (const item of filtered) {
      if (starredKeySet.has(getResourceStableKey(item))) {
        pinnedFirst.push(item);
      } else {
        rest.push(item);
      }
    }
    return [...pinnedFirst, ...rest];
  }, [
    selectedFolder,
    trashedCatalog,
    activeCatalog,
    activeShortcutId,
    activeWebsiteFolderIds,
    selectedGithubCatIds,
    selectedRankingProjectIds,
    rankedGithubResources,
    activeWebsiteSiteFilterId,
    getWebsiteFolderResourceIds,
    shortcutGroups,
    allShortcuts,
    toCheckKeySet,
    bestReposToCheckKeySet,
    selectedActivityDay,
    starredKeySet,
    freeOnly,
    matchesDiscoveryFacets,
    projectFilter,
    projectFilterOptions,
    projectResourcesByKey,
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

  const selectSidebarFolder = (folderId: string, expand = false) => {
    setActiveShortcutId(null);
    setActiveWebsiteFolderIds([]);
    setSelectedGithubCatIds([]);
    setActiveWebsiteSiteFilterId(null);
    setExpandedShortcutGroup(null);
    setGithubRepoCatsOpen(false);
    setGithubRankingOpen(folderId === 'github-ai-ranking');
    setSelectedRankingProjectIds([]);
    setOpenSiteFolderPath([]);
    setCreatingSiteFolderFor(null);
    setSiteFolderPickerId(null);
    setSelectedFolder(folderId);
    if (expand) {
      setExpandedFolders((prev) => ({ ...prev, [folderId]: true }));
    }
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
    if (targetWebsiteFolderForNewRes) {
      setWebsiteFolderItems((prev) => ({
        ...prev,
        [targetWebsiteFolderForNewRes]: [...(prev[targetWebsiteFolderForNewRes] || []), created.id],
      }));
      setActiveWebsiteFolderIds([targetWebsiteFolderForNewRes]);
      setSelectedGithubCatIds([]);
      setActiveWebsiteSiteFilterId(null);
      setActiveShortcutId(null);
      setSelectedFolder('all');
      setTargetWebsiteFolderForNewRes(null);
    } else {
      setSelectedFolder(newFolder);
    }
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
              {typeof res.githubStars === 'number' && res.githubStars > 0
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
            onClick={() => { setNewFolder(sidebarFolders.some((f) => f.id === selectedFolder) ? selectedFolder : sidebarFolders[0]?.id || 'all'); setShowAddForm((v) => !v); }}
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
            className={`rhp-folder-pill ${selectedFolder === 'all' && activeWebsiteFolderIds.length === 0 && selectedGithubCatIds.length === 0 && !activeWebsiteSiteFilterId && !activeShortcutId ? 'is-active' : ''}`}
            onClick={() => selectSidebarFolder('all')}
          >
            <span className="rhp-folder-ico is-lime">
              <Sparkles size={14} />
            </span>
            <span className="rhp-folder-name">Tutte le Risorse</span>
            <span className="rhp-folder-count">{activeCatalog.length}</span>
          </button>

          {sidebarFolders.filter((folder) => !folder.parentId).map((folder) => {
            const children = sidebarFolders.filter((child) => child.parentId === folder.id);
            const isActive =
              selectedFolder === folder.id &&
              activeWebsiteFolderIds.length === 0 &&
              selectedGithubCatIds.length === 0 &&
              !activeShortcutId;
            const isExpanded = Boolean(expandedFolders[folder.id]);
            const ownCount =
              folder.id === 'repo-stars-to-check'
                ? activeCatalog.filter((res) => toCheckKeySet.has(getResourceStableKey(res))).length
                : folder.id === 'github-ai-ranking'
                  ? rankedGithubResources.length
                  : activeCatalog.filter((res) => getFolderId(res) === folder.id).length;
            const childCount = activeCatalog.filter((res) => children.some((child) => child.id === getFolderId(res))).length;
            const displayCount = ownCount + childCount;
            const isEditingMain = editingFolder?.id === folder.id;
            return (
              <div key={folder.id} className="rhp-folder-group">
                {isEditingMain && editingFolder ? (
                  <form className="rhp-folder-edit-form" onSubmit={handleSaveEditFolder}>
                    <div className="rhp-folder-edit-row">
                      <input
                        type="text"
                        required
                        autoFocus
                        value={editingFolder.name}
                        onChange={(e) =>
                          setEditingFolder((prev) => (prev ? { ...prev, name: e.target.value } : null))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') setEditingFolder(null);
                        }}
                        placeholder="Nome cartella..."
                      />
                      <button type="submit" className="is-save" aria-label="Salva modifica">
                        <Check size={13} />
                      </button>
                      <button
                        type="button"
                        aria-label="Annulla modifica"
                        onClick={() => setEditingFolder(null)}
                      >
                        <X size={13} />
                      </button>
                    </div>
                    <div className="rhp-folder-color-swatches" role="group" aria-label="Colore cartella">
                      {FOLDER_COLOR_SWATCHES.map((swatch) => (
                        <button
                          key={swatch}
                          type="button"
                          className={`rhp-folder-swatch ${editingFolder.color.toLowerCase() === swatch.toLowerCase() ? 'is-active' : ''}`}
                          style={{ background: swatch }}
                          aria-label={`Colore ${swatch}`}
                          onClick={() =>
                            setEditingFolder((prev) => (prev ? { ...prev, color: swatch } : null))
                          }
                        />
                      ))}
                    </div>
                  </form>
                ) : (
                <div className={`rhp-folder-pill ${isActive ? 'is-active' : ''}`}>
                  <button
                    type="button"
                    className="rhp-folder-main"
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      startEditingFolder(folder);
                    }}
                    onClick={() => selectSidebarFolder(folder.id, true)}
                  >
                    <span className="rhp-folder-ico" style={{ color: folder.color, background: `${folder.color}1C`, borderColor: `${folder.color}4A` }}>
                      {folder.id === 'github-stars' ? (
                        <Star size={14} />
                      ) : folder.id === 'repo-stars-to-check' ? (
                        <Check size={14} />
                      ) : folder.id === 'github-ai-ranking' ? (
                        <Sparkles size={14} />
                      ) : isExpanded ? (
                        <FolderOpen size={14} />
                      ) : (
                        <Folder size={14} />
                      )}
                    </span>
                    <span className="rhp-folder-name" title={folder.name}>{folder.name}</span>
                    <span className="rhp-folder-count">{displayCount}</span>
                  </button>
                  <button type="button" className="rhp-folder-chev" aria-label={isExpanded ? 'Chiudi sotto-cartelle' : 'Apri sotto-cartelle'}
                    onClick={(e) => toggleFolderExpand(folder.id, e)}>{isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}</button>
                  <button type="button" className="rhp-folder-control" title="Modifica nome o colore cartella"
                    aria-label={`Modifica ${folder.name}`} onClick={() => startEditingFolder(folder)}><Pencil size={11} /></button>
                  <button type="button" className="rhp-folder-control" title="Nuova sotto-cartella"
                    aria-label={`Nuova sotto-cartella in ${folder.name}`} onClick={() => { setCreatingParentId(folder.id); setNewFolderName(''); }}><Plus size={12} /></button>
                  <button type="button" className={`rhp-folder-control ${confirmDeleteFolderId === folder.id ? 'is-confirm' : ''}`}
                    title={confirmDeleteFolderId === folder.id ? 'Conferma eliminazione cartella (le risorse restano in Tutte)' : 'Elimina cartella'}
                    aria-label={confirmDeleteFolderId === folder.id ? `Conferma eliminazione ${folder.name}` : `Elimina ${folder.name}`}
                    onClick={() => handleDeleteFolder(folder)}>{confirmDeleteFolderId === folder.id ? 'Conferma?' : <Trash2 size={12} />}</button>
                </div>
                )}
                {isExpanded && <div className="rhp-folder-children">
                  {children.map((child) => {
                    const count = activeCatalog.filter((res) => getFolderId(res) === child.id).length;
                    const isEditingChild = editingFolder?.id === child.id;
                    if (isEditingChild && editingFolder) {
                      return (
                        <form key={child.id} className="rhp-folder-edit-form is-sub" onSubmit={handleSaveEditFolder}>
                          <div className="rhp-folder-edit-row">
                            <input
                              type="text"
                              required
                              autoFocus
                              value={editingFolder.name}
                              onChange={(e) =>
                                setEditingFolder((prev) => (prev ? { ...prev, name: e.target.value } : null))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Escape') setEditingFolder(null);
                              }}
                              placeholder="Nome sotto-cartella..."
                            />
                            <button type="submit" className="is-save" aria-label="Salva modifica">
                              <Check size={13} />
                            </button>
                            <button
                              type="button"
                              aria-label="Annulla modifica"
                              onClick={() => setEditingFolder(null)}
                            >
                              <X size={13} />
                            </button>
                          </div>
                          <div className="rhp-folder-color-swatches" role="group" aria-label="Colore sotto-cartella">
                            {FOLDER_COLOR_SWATCHES.map((swatch) => (
                              <button
                                key={swatch}
                                type="button"
                                className={`rhp-folder-swatch ${editingFolder.color.toLowerCase() === swatch.toLowerCase() ? 'is-active' : ''}`}
                                style={{ background: swatch }}
                                aria-label={`Colore ${swatch}`}
                                onClick={() =>
                                  setEditingFolder((prev) => (prev ? { ...prev, color: swatch } : null))
                                }
                              />
                            ))}
                          </div>
                        </form>
                      );
                    }
                    return <div key={child.id} className={`rhp-folder-pill is-subfolder ${selectedFolder === child.id ? 'is-active' : ''}`}>
                      <button
                        type="button"
                        className="rhp-folder-main"
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          startEditingFolder(child);
                        }}
                        onClick={() => selectSidebarFolder(child.id)}
                      >
                        <span className="rhp-folder-ico" style={{ color: child.color, background: `${child.color}1C` }}><Folder size={13} /></span>
                        <span className="rhp-folder-name" title={child.name}>{child.name}</span>
                        <span className="rhp-folder-count">{count}</span>
                      </button>
                      <button type="button" className="rhp-folder-control" title="Modifica nome o colore sotto-cartella" aria-label={`Modifica ${child.name}`} onClick={() => startEditingFolder(child)}><Pencil size={11} /></button>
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
            onClick={() => selectSidebarFolder('trash')}
          >
            <span className="rhp-folder-ico">
              <Trash2 size={13} />
            </span>
            <span className="rhp-folder-name">Cestino</span>
            <span className="rhp-folder-count">{trashedCatalog.length}</span>
          </button>
        </div>

        {/* Linked Projects & Websites Filter Strip */}
        <div className="rhp-projects-strip">
          <div className="rhp-eyebrow">FILTRA PER PROGETTO / WEBSITE</div>
          <div className="rhp-proj-chips">
            <button
              type="button"
              className={`rhp-proj-chip ${projectFilter === 'all' ? 'is-active' : ''}`}
              onClick={() => {
                setProjectFilter('all');
                if (selectedFolder === 'github-ai-ranking') {
                  setSelectedRankingProjectIds([]);
                }
              }}
            >
              <span>Tutti</span>
            </button>
            {projectFilterOptions.map((opt) => {
              const count = (projectResourcesByKey.get(opt.key) || []).length;
              const isSelectedProj = projectFilter === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  className={`rhp-proj-chip ${isSelectedProj ? 'is-active' : ''}`}
                  title={`Mostra la lista risorse di ${opt.name} (${count})`}
                  onClick={() => {
                    if (isSelectedProj) {
                      setProjectFilter('all');
                      if (selectedFolder === 'github-ai-ranking') {
                        setSelectedRankingProjectIds([]);
                      }
                      return;
                    }
                    setProjectFilter(opt.key);
                    setActiveShortcutId(null);
                    setSelectedGithubCatIds([]);
                    setGithubRepoCatsOpen(false);
                    setActiveWebsiteFolderIds([]);
                    setActiveWebsiteSiteFilterId(null);
                    if (selectedFolder === 'github-ai-ranking' && opt.rankingGroupId) {
                      setSelectedRankingProjectIds([opt.rankingGroupId]);
                    } else {
                      setSelectedFolder('all');
                      setGithubRankingOpen(false);
                      setSelectedRankingProjectIds([]);
                    }
                  }}
                >
                  <span>{opt.label}</span>
                  <small>{count}</small>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* COLUMN 2: CENTER VISUAL GALLERY */}
      <section className="rhp-col-gallery" aria-label="Website salvati">
        {selectedFolder !== 'all' && selectedFolder !== 'trash' && sidebarFolders.some((folder) => folder.id === selectedFolder) && <div className="rhp-folder-add-actions">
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
        {/* Shortcuts Bar: AI Stars (unchanged) + GitHub + user-added Website Logo tiles + borderless horizontal folder rows below */}
        <div className="rhp-shortcuts-bar" aria-label="Website e cartelle rapide">
          <div className="rhp-sc-pills">
            {shortcutGroups.map((group) => {
              const isAiStars = group.id === 'ai-stars';
              const isGithub = group.id === 'github-group';
              const isOpen = !isAiStars && expandedShortcutGroup === group.id;
              const groupFolders = websiteFolders.filter((f) => f.websiteId === group.id);
              const isGroupFilterActive =
                activeWebsiteSiteFilterId === group.id ||
                (isGithub && (activeShortcutId === 'github-stars' || activeShortcutId === 'github' || selectedGithubCatIds.length > 0 || selectedFolder === 'repo-stars-to-check' || selectedFolder === 'github-ai-ranking' || selectedRankingProjectIds.length > 0)) ||
                groupFolders.some((f) => activeWebsiteFolderIds.includes(f.id));

              return (
                <div
                  className={`rhp-sc-group ${isGithub ? 'is-github' : ''} ${isOpen ? 'is-open' : ''}`}
                  key={group.id}
                >
                  <div className="rhp-sc-tile-wrap">
                    <button
                      type="button"
                      className={`rhp-sc-btn rhp-sc-group-trigger ${isOpen || isGroupFilterActive || (isAiStars && showAiMatrix) ? 'is-active' : ''}`}
                      onClick={() => {
                        if (isAiStars) {
                          setShowAiMatrix((v) => !v);
                          return;
                        }
                        setExpandedShortcutGroup((current) => {
                          const next = current === group.id ? null : group.id;
                          if (next !== current) {
                            setOpenSiteFolderPath([]);
                            setCreatingSiteFolderFor(null);
                          }
                          return next;
                        });
                      }}
                      title={
                        isAiStars
                          ? 'Apri matrice AI × Stars'
                          : isOpen
                            ? `Chiudi cartelle di ${group.label}`
                            : `Apri cartelle sotto ${group.label}`
                      }
                    >
                      <WebsiteTileLogo group={group} />
                      <span className="rhp-sc-group-name-row">
                        <span className="rhp-sc-group-name">{group.label}</span>
                        {!isAiStars && (
                          <span className="rhp-sc-folder-pill-mini" aria-hidden="true">
                            {isOpen ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
                            {groupFolders.length > 0 && <span>{groupFolders.length}</span>}
                          </span>
                        )}
                      </span>
                    </button>
                    {!group.builtin && (
                      <button
                        type="button"
                        className="rhp-sc-tile-remove"
                        title={`Rimuovi ${group.label}`}
                        aria-label={`Rimuovi ${group.label}`}
                        onClick={(event) => {
                          event.stopPropagation();
                          handleDeleteWebsiteTile(group.id);
                        }}
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {!topbarQuickAddHost && (
              <>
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
              </>
            )}
          </div>

          {/* Borderless horizontal folder rows directly below the logo tiles */}
          {(() => {
            const openGroup =
              expandedShortcutGroup && expandedShortcutGroup !== 'ai-stars'
                ? shortcutGroups.find((g) => g.id === expandedShortcutGroup) || null
                : null;
            if (!openGroup) return null;

            const isGithub = openGroup.id === 'github-group';
            const groupFolders = websiteFolders.filter((f) => f.websiteId === openGroup.id);
            const rootFolders = groupFolders.filter((f) => !f.parentId);
            const siteMatchCount =
              !isGithub && (openGroup.domain || openGroup.label)
                ? activeCatalog.filter((res) => {
                    const needle = (openGroup.domain || openGroup.label).toLowerCase();
                    return `${res.name} ${res.url} ${res.description} ${(res.tags || []).join(' ')}`
                      .toLowerCase()
                      .includes(needle);
                  }).length
                : 0;

            // Build cascading horizontal sub-folder rows based on openSiteFolderPath
            const subLevels: Array<{ parent: WebsiteLogoFolder; depth: number; children: WebsiteLogoFolder[] }> = [];
            for (let depth = 0; depth < openSiteFolderPath.length; depth += 1) {
              const parentId = openSiteFolderPath[depth];
              const parent = groupFolders.find((f) => f.id === parentId);
              if (!parent) break;
              const children = groupFolders.filter((f) => f.parentId === parent.id);
              const isCreatingHere =
                creatingSiteFolderFor?.websiteId === openGroup.id &&
                creatingSiteFolderFor?.parentId === parent.id;
              if (children.length > 0 || isCreatingHere) {
                subLevels.push({ parent, depth: depth + 1, children });
              }
            }

            const renderFolderPill = (folder: WebsiteLogoFolder, depth: number) => {
              const hasChildren = groupFolders.some((child) => child.parentId === folder.id);
              const isPathOpen = openSiteFolderPath[depth] === folder.id;
              const isSelected = activeWebsiteFolderIds.includes(folder.id);
              const folderCount = getWebsiteFolderResourceIds(folder.id).length;

              return (
                <div
                  key={folder.id}
                  className={`rhp-wf-row ${isSelected ? 'is-active' : ''} ${isPathOpen && hasChildren ? 'is-branch-open' : ''}`}
                >
                  <button
                    type="button"
                    className="rhp-wf-main"
                    onClick={() => {
                      setSelectedGithubCatIds([]);
                      setActiveWebsiteSiteFilterId(null);
                      setActiveShortcutId(null);
                      setSelectedFolder('all');
                      if (isSelected) {
                        setActiveWebsiteFolderIds((prev) => prev.filter((id) => id !== folder.id));
                        if (isPathOpen && !hasChildren) {
                          setOpenSiteFolderPath((prev) => prev.slice(0, depth));
                        }
                      } else {
                        setActiveWebsiteFolderIds((prev) => [...prev, folder.id]);
                        if (hasChildren) {
                          setOpenSiteFolderPath((prev) => [...prev.slice(0, depth), folder.id]);
                        }
                      }
                    }}
                  >
                    {isSelected ? (
                      <Check size={12} className="rhp-wf-check-ico" />
                    ) : isPathOpen ? (
                      <FolderOpen size={13} className="rhp-wf-ico" />
                    ) : (
                      <Folder size={13} className="rhp-wf-ico" />
                    )}
                    <span className="rhp-wf-name" title={folder.name}>
                      {folder.name}
                    </span>
                    <span className="rhp-wf-count">{folderCount}</span>
                    {hasChildren &&
                      (isPathOpen ? (
                        <ChevronDown size={11} className="rhp-wf-branch-ico" />
                      ) : (
                        <ChevronRight size={11} className="rhp-wf-branch-ico" />
                      ))}
                  </button>
                  <div className="rhp-wf-actions">
                    <button
                      type="button"
                      title="Nuova sotto-cartella"
                      aria-label={`Nuova sotto-cartella in ${folder.name}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        setOpenSiteFolderPath((prev) => [...prev.slice(0, depth), folder.id]);
                        setCreatingSiteFolderFor({ websiteId: openGroup.id, parentId: folder.id });
                        setNewSiteFolderName('');
                      }}
                    >
                      <Plus size={11} />
                    </button>
                    <button
                      type="button"
                      title="Aggiungi website a questa cartella"
                      aria-label={`Aggiungi website a ${folder.name}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        setSiteFolderPickerId(folder.id);
                        setSiteFolderPickerSearch('');
                        setActiveWebsiteFolderIds((prev) =>
                          prev.includes(folder.id) ? prev : [...prev, folder.id]
                        );
                        setSelectedGithubCatIds([]);
                        setActiveWebsiteSiteFilterId(null);
                        setActiveShortcutId(null);
                        setSelectedFolder('all');
                      }}
                    >
                      <Globe size={11} />
                    </button>
                    <button
                      type="button"
                      title="Elimina cartella"
                      aria-label={`Elimina ${folder.name}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        handleDeleteWebsiteFolder(folder.id);
                      }}
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                </div>
              );
            };

            const isCreatingRoot =
              creatingSiteFolderFor?.websiteId === openGroup.id && !creatingSiteFolderFor?.parentId;

            const starredPool = isGithub
              ? activeCatalog.filter((r) => Boolean(r.isGithubStar) || r.folderId === 'github-stars')
              : [];
            const smartCatCounts = isGithub
              ? (() => {
                  const counts: Record<string, number> = {};
                  for (const r of starredPool) {
                    for (const cid of getGithubRepoCategoryIds(r)) {
                      counts[cid] = (counts[cid] || 0) + 1;
                    }
                  }
                  return counts;
                })()
              : {};
            const otherCatCount = smartCatCounts[GITHUB_REPO_OTHER_CATEGORY.id] || 0;

            return (
              <div className="rhp-site-folder-strip" aria-label={`Cartelle di ${openGroup.label}`}>
                {/* Row 1: horizontal root folders + "+ Cartella" directly to the left of the first added folder */}
                <div className="rhp-wf-horiz-row">
                  {isGithub &&
                    DEFAULT_SHORTCUTS.map((sc) => {
                      const count = activeCatalog.filter((r) => matchesShortcut(r, sc)).length;
                      const isRepoChip = Boolean(sc.isBuiltinGithubStars);
                      const isChipActive = isRepoChip
                        ? activeShortcutId === sc.id || selectedGithubCatIds.length > 0
                        : activeShortcutId === sc.id;
                      return (
                        <button
                          key={sc.id}
                          type="button"
                          className={`rhp-wf-quick-chip ${isChipActive ? 'is-active' : ''}`}
                          onClick={() => handleClickShortcut(sc)}
                        >
                          {isRepoChip ? <Star size={12} /> : <Globe size={12} />}
                          <span>{sc.label}</span>
                          <small>{count}</small>
                          {isRepoChip &&
                            (githubRepoCatsOpen ? (
                              <ChevronDown size={11} className="rhp-wf-branch-ico" />
                            ) : (
                              <ChevronRight size={11} className="rhp-wf-branch-ico" />
                            ))}
                        </button>
                      );
                    })}

                  {isGithub && (
                    <button
                      type="button"
                      className={`rhp-wf-quick-chip is-tocheck ${selectedFolder === 'repo-stars-to-check' && !activeShortcutId && selectedGithubCatIds.length === 0 ? 'is-active' : ''}`}
                      onClick={() => {
                        setActiveShortcutId(null);
                        setSelectedGithubCatIds([]);
                        setGithubRepoCatsOpen(false);
                        setGithubRankingOpen(false);
                        setSelectedRankingProjectIds([]);
                        setActiveWebsiteFolderIds([]);
                        setActiveWebsiteSiteFilterId(null);
                        setSelectedFolder((prev) =>
                          prev === 'repo-stars-to-check' ? 'all' : 'repo-stars-to-check'
                        );
                      }}
                      title="Nuovi repo da Sync Stars in attesa di controllo"
                    >
                      <Check size={12} />
                      <span>Repo Stars To Check</span>
                      <small>
                        {activeCatalog.filter((r) => toCheckKeySet.has(getResourceStableKey(r))).length}
                      </small>
                    </button>
                  )}

                  {isGithub && (
                    <button
                      type="button"
                      className={`rhp-wf-quick-chip is-bestrepos ${selectedFolder === 'best-repos-to-check' && !activeShortcutId && selectedGithubCatIds.length === 0 ? 'is-active' : ''}`}
                      onClick={() => {
                        setActiveShortcutId(null);
                        setSelectedGithubCatIds([]);
                        setGithubRepoCatsOpen(false);
                        setGithubRankingOpen(false);
                        setSelectedRankingProjectIds([]);
                        setActiveWebsiteFolderIds([]);
                        setActiveWebsiteSiteFilterId(null);
                        setSelectedFolder((prev) =>
                          prev === 'best-repos-to-check' ? 'all' : 'best-repos-to-check'
                        );
                      }}
                      title="Nuovi repository dal feed giornaliero di bestgithubrepositories.com"
                    >
                      <Rss size={12} />
                      <span>Best Repos To Check</span>
                      <small>
                        {activeCatalog.filter((r) => bestReposToCheckKeySet.has(getResourceStableKey(r))).length}
                      </small>
                    </button>
                  )}

                  {isGithub && (
                    <button
                      type="button"
                      className={`rhp-wf-quick-chip is-ranking ${selectedFolder === 'github-ai-ranking' || selectedRankingProjectIds.length > 0 ? 'is-active' : ''}`}
                      onClick={() => {
                        setActiveShortcutId(null);
                        setSelectedGithubCatIds([]);
                        setGithubRepoCatsOpen(false);
                        setActiveWebsiteFolderIds([]);
                        setActiveWebsiteSiteFilterId(null);
                        if (
                          selectedFolder === 'github-ai-ranking' &&
                          githubRankingOpen &&
                          selectedRankingProjectIds.length === 0
                        ) {
                          setSelectedFolder('all');
                          setGithubRankingOpen(false);
                        } else {
                          setSelectedFolder('github-ai-ranking');
                          setGithubRankingOpen(true);
                          setSelectedRankingProjectIds([]);
                        }
                      }}
                      title="Classifica 1–100 dei migliori repo per ORBIT 777, FORMA e PERSONAL OS con motivo d’uso"
                    >
                      <Sparkles size={12} />
                      <span>Classifica AI (1–100)</span>
                      <small>{rankedGithubResources.length}</small>
                      {githubRankingOpen ? (
                        <ChevronDown size={11} className="rhp-wf-branch-ico" />
                      ) : (
                        <ChevronRight size={11} className="rhp-wf-branch-ico" />
                      )}
                    </button>
                  )}

                  {!isGithub && siteMatchCount > 0 && (
                    <button
                      type="button"
                      className={`rhp-wf-quick-chip ${activeWebsiteSiteFilterId === openGroup.id ? 'is-active' : ''}`}
                      onClick={() => {
                        if (activeWebsiteSiteFilterId === openGroup.id) {
                          setActiveWebsiteSiteFilterId(null);
                        } else {
                          setActiveWebsiteSiteFilterId(openGroup.id);
                          setActiveWebsiteFolderIds([]);
                          setSelectedGithubCatIds([]);
                          setActiveShortcutId(null);
                          setSelectedFolder('all');
                        }
                      }}
                    >
                      <Globe size={12} />
                      <span>Tutti di {openGroup.label}</span>
                      <small>{siteMatchCount}</small>
                    </button>
                  )}

                  {isCreatingRoot ? (
                    <form className="rhp-wf-create-form" onSubmit={handleCreateWebsiteFolder}>
                      <input
                        type="text"
                        required
                        autoFocus
                        value={newSiteFolderName}
                        onChange={(event) => setNewSiteFolderName(event.target.value)}
                        placeholder="Nome cartella..."
                      />
                      <button type="submit" aria-label="Salva cartella">
                        <Check size={12} />
                      </button>
                      <button
                        type="button"
                        aria-label="Annulla"
                        onClick={() => setCreatingSiteFolderFor(null)}
                      >
                        <X size={12} />
                      </button>
                    </form>
                  ) : (
                    <button
                      type="button"
                      className="rhp-wf-add-btn"
                      title={`Nuova cartella in ${openGroup.label}`}
                      onClick={() => {
                        setCreatingSiteFolderFor({ websiteId: openGroup.id });
                        setNewSiteFolderName('');
                      }}
                    >
                      <Plus size={12} />
                      <span>Cartella</span>
                    </button>
                  )}

                  {rootFolders.map((folder) => renderFolderPill(folder, 0))}

                  {openGroup.url && (
                    <a
                      href={openGroup.url}
                      target="_blank"
                      rel="noreferrer"
                      className="rhp-wf-open-link"
                      title={`Apri ${openGroup.label}`}
                      aria-label={`Apri ${openGroup.label}`}
                    >
                      <ExternalLink size={12} />
                    </a>
                  )}
                </div>

                {/* Project sub-folders for Classifica AI (1-100): ORBIT 777, FORMA, PERSONAL OS */}
                {isGithub && githubRankingOpen && (
                  <div
                    className="rhp-wf-horiz-row is-smart-cats"
                    role="group"
                    aria-label="Sotto-cartelle progetti Classifica AI (1–100)"
                  >
                    {GITHUB_AI_RANKINGS_BY_PROJECT.map((group) => {
                      const isProjSelected = selectedRankingProjectIds.includes(group.id);
                      return (
                        <button
                          key={group.id}
                          type="button"
                          className={`rhp-wf-smart-chip ${isProjSelected ? 'is-selected' : ''}`}
                          style={{ '--rhp-cat-color': group.color } as React.CSSProperties}
                          aria-pressed={isProjSelected}
                          title={`Filtra classifica 1–100 per ${group.label} (${group.entries.length} repo)`}
                          onClick={() => toggleGithubRankingProject(group.id)}
                        >
                          {isProjSelected ? (
                            <Check size={12} className="rhp-wf-smart-check" />
                          ) : (
                            <span className="rhp-wf-smart-dot" aria-hidden="true" />
                          )}
                          <span>{group.label}</span>
                          <small>{group.entries.length}</small>
                        </button>
                      );
                    })}
                    {selectedRankingProjectIds.length > 0 && (
                      <button
                        type="button"
                        className="rhp-wf-smart-clear"
                        onClick={() => setSelectedRankingProjectIds([])}
                      >
                        Tutti ({rankedGithubResources.length})
                      </button>
                    )}
                  </div>
                )}

                {/* Smart horizontal multi-select sub-folders for Github Repository */}
                {isGithub && githubRepoCatsOpen && (
                  <div
                    className="rhp-wf-horiz-row is-smart-cats"
                    role="group"
                    aria-label="Sotto-cartelle categorie Github Repository (selezione multipla)"
                  >
                    {GITHUB_REPO_SMART_CATEGORIES.map((cat) => {
                      const count = smartCatCounts[cat.id] || 0;
                      const isCatSelected = selectedGithubCatIds.includes(cat.id);
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          className={`rhp-wf-smart-chip ${isCatSelected ? 'is-selected' : ''}`}
                          style={{ '--rhp-cat-color': cat.color } as React.CSSProperties}
                          aria-pressed={isCatSelected}
                          title={
                            isCatSelected
                              ? `Deseleziona ${cat.label}`
                              : `Seleziona ${cat.label} (puoi selezionarne più di una)`
                          }
                          onClick={() => toggleGithubRepoCategory(cat.id)}
                        >
                          {isCatSelected ? (
                            <Check size={12} className="rhp-wf-smart-check" />
                          ) : (
                            <span className="rhp-wf-smart-dot" aria-hidden="true" />
                          )}
                          <span>{cat.label}</span>
                          <small>{count}</small>
                        </button>
                      );
                    })}
                    {otherCatCount > 0 && (
                      <button
                        type="button"
                        className={`rhp-wf-smart-chip ${selectedGithubCatIds.includes(GITHUB_REPO_OTHER_CATEGORY.id) ? 'is-selected' : ''}`}
                        style={{ '--rhp-cat-color': GITHUB_REPO_OTHER_CATEGORY.color } as React.CSSProperties}
                        aria-pressed={selectedGithubCatIds.includes(GITHUB_REPO_OTHER_CATEGORY.id)}
                        onClick={() => toggleGithubRepoCategory(GITHUB_REPO_OTHER_CATEGORY.id)}
                      >
                        {selectedGithubCatIds.includes(GITHUB_REPO_OTHER_CATEGORY.id) ? (
                          <Check size={12} className="rhp-wf-smart-check" />
                        ) : (
                          <span className="rhp-wf-smart-dot" aria-hidden="true" />
                        )}
                        <span>{GITHUB_REPO_OTHER_CATEGORY.label}</span>
                        <small>{otherCatCount}</small>
                      </button>
                    )}
                    {selectedGithubCatIds.length > 0 && (
                      <button
                        type="button"
                        className="rhp-wf-clear-multi"
                        onClick={() => setSelectedGithubCatIds([])}
                        title="Deseleziona tutte le categorie"
                      >
                        <X size={11} />
                        <span>Deseleziona ({selectedGithubCatIds.length})</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Row 2+: horizontal sub-folder lines below the parent folders */}
                {subLevels.map(({ parent, depth, children }) => {
                  const isCreatingHere =
                    creatingSiteFolderFor?.websiteId === openGroup.id &&
                    creatingSiteFolderFor?.parentId === parent.id;
                  return (
                    <div
                      key={parent.id}
                      className="rhp-wf-horiz-row is-sublevel"
                      aria-label={`Sotto-cartelle di ${parent.name}`}
                    >
                      {isCreatingHere ? (
                        <form className="rhp-wf-create-form" onSubmit={handleCreateWebsiteFolder}>
                          <input
                            type="text"
                            required
                            autoFocus
                            value={newSiteFolderName}
                            onChange={(event) => setNewSiteFolderName(event.target.value)}
                            placeholder={`Sotto-cartella in ${parent.name}...`}
                          />
                          <button type="submit" aria-label="Salva sotto-cartella">
                            <Check size={12} />
                          </button>
                          <button
                            type="button"
                            aria-label="Annulla"
                            onClick={() => setCreatingSiteFolderFor(null)}
                          >
                            <X size={12} />
                          </button>
                        </form>
                      ) : (
                        <button
                          type="button"
                          className="rhp-wf-add-btn"
                          title={`Nuova sotto-cartella in ${parent.name}`}
                          onClick={() => {
                            setCreatingSiteFolderFor({
                              websiteId: openGroup.id,
                              parentId: parent.id,
                            });
                            setNewSiteFolderName('');
                          }}
                        >
                          <Plus size={12} />
                          <span>Sotto-cartella</span>
                        </button>
                      )}
                      {children.map((child) => renderFolderPill(child, depth))}
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>

        {/* Active Website Folder filter & quick-add bar */}
        {(() => {
          const activeWfs = activeWebsiteFolderIds
            .map((id) => websiteFolders.find((f) => f.id === id))
            .filter((f): f is WebsiteLogoFolder => Boolean(f));
          const primaryWf = activeWfs[activeWfs.length - 1] || null;
          const primaryWfSite = primaryWf
            ? shortcutGroups.find((g) => g.id === primaryWf.websiteId) || null
            : null;
          const pickerWf = siteFolderPickerId
            ? websiteFolders.find((f) => f.id === siteFolderPickerId) || null
            : null;
          return (
            <>
              {activeWfs.length > 0 && primaryWf && (
                <div className="rhp-folder-add-actions is-site-folder">
                  <span>
                    <FolderOpen size={13} style={{ verticalAlign: '-2px', marginRight: 5 }} />
                    {primaryWfSite ? `${primaryWfSite.label} › ` : ''}
                    <strong>{activeWfs.map((f) => f.name).join(' + ')}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSiteFolderPickerId(primaryWf.id);
                      setSiteFolderPickerSearch('');
                    }}
                  >
                    <Plus size={13} /> Da lista
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTargetWebsiteFolderForNewRes(primaryWf.id);
                      setSiteFolderPickerId(null);
                      setShowAddForm(true);
                    }}
                  >
                    <Globe size={13} /> Nuovo URL
                  </button>
                  <button
                    type="button"
                    className="is-clear"
                    onClick={() => {
                      setActiveWebsiteFolderIds([]);
                      setSiteFolderPickerId(null);
                    }}
                  >
                    <X size={12} /> Deseleziona ({activeWfs.length})
                  </button>
                </div>
              )}

              {pickerWf && (
                <div className="rhp-folder-picker">
                  <div className="rhp-folder-picker-head">
                    <strong>Aggiungi card a &ldquo;{pickerWf.name}&rdquo;</strong>
                    <button
                      type="button"
                      aria-label="Chiudi lista"
                      onClick={() => setSiteFolderPickerId(null)}
                    >
                      <X size={15} />
                    </button>
                  </div>
                  <input
                    type="search"
                    value={siteFolderPickerSearch}
                    onChange={(event) => setSiteFolderPickerSearch(event.target.value)}
                    placeholder="Cerca risorsa per nome o URL..."
                    autoFocus
                  />
                  <div className="rhp-folder-picker-results">
                    {activeCatalog
                      .filter((res) =>
                        `${res.name} ${res.url}`
                          .toLowerCase()
                          .includes(siteFolderPickerSearch.trim().toLowerCase())
                      )
                      .slice(0, 80)
                      .map((res) => {
                        const alreadyIn = (websiteFolderItems[pickerWf.id] || []).includes(res.id);
                        return (
                          <button
                            type="button"
                            key={res.id}
                            className={alreadyIn ? 'is-added' : ''}
                            onClick={() => toggleResourceInWebsiteFolder(pickerWf.id, res.id)}
                          >
                            <span>{res.name}</span>
                            <small>{extractDomain(res.url)}</small>
                            {alreadyIn ? <Check size={13} /> : <Plus size={13} />}
                          </button>
                        );
                      })}
                  </div>
                  <button
                    type="button"
                    className="rhp-folder-picker-url"
                    onClick={() => {
                      setTargetWebsiteFolderForNewRes(pickerWf.id);
                      setSiteFolderPickerId(null);
                      setShowAddForm(true);
                    }}
                  >
                    <Globe size={13} /> Inserisci nuovo URL in &ldquo;{pickerWf.name}&rdquo;
                  </button>
                </div>
              )}
            </>
          );
        })()}

        {topbarQuickAddHost &&
          createPortal(
            <div className="rhp-topbar-dock" role="group" aria-label="Azioni Resource Hub">
              <button
                type="button"
                className={`rhp-sc-add-btn ${showAddShortcut ? 'is-open' : ''}`}
                onClick={() => {
                  setShortcutCreateParent(null);
                  setShowAddShortcut((v) => !v);
                }}
                title="Aggiungi website"
              >
                <Plus size={12} /> Website
              </button>
              <button
                type="button"
                className={`rhp-sc-add-btn ${showAddGroup ? 'is-open' : ''}`}
                onClick={() => setShowAddGroup((value) => !value)}
              >
                <Plus size={12} /> Gruppo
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
              <button
                type="button"
                className={`rhp-sync-btn ${showAiMatrix ? 'is-active' : ''}`}
                onClick={() => setShowAiMatrix((value) => !value)}
                aria-expanded={showAiMatrix}
              >
                <Sparkles size={12} /> <span>AI × Stars</span>
              </button>
            </div>,
            topbarQuickAddHost
          )}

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
              placeholder="URL website (es. https://figma.com)"
              value={newScUrl}
              onChange={(event) => {
                const val = event.target.value;
                setNewScUrl(val);
              }}
              onBlur={() => {
                if (!newScLabel.trim() && newScUrl.trim()) {
                  setNewScLabel(prettifyWebsiteLabel(newScUrl));
                }
              }}
              autoFocus
            />
            <input
              type="text"
              className="rhp-input"
              placeholder="Nome website (es. Figma, TradingView...)"
              value={newScLabel}
              onChange={(e) => setNewScLabel(e.target.value)}
            />
            <button
              type="submit"
              className="rhp-btn-lime-sm"
              disabled={!newScLabel.trim() && !newScUrl.trim()}
            >
              Aggiungi Website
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

            <div className="rhp-body-mode-switch" role="group" aria-label="Formato testo card per tutti i website">
              <button
                type="button"
                className={globalCardBodyMode === 'desc' ? 'is-active' : ''}
                onClick={() => setGlobalCardBodyMode('desc')}
                title="Mostra descrizione su tutti i website"
              >
                <AlignLeft size={12} />
                <span>Descrizione</span>
              </button>
              <button
                type="button"
                className={globalCardBodyMode === 'list' ? 'is-active' : ''}
                onClick={() => setGlobalCardBodyMode('list')}
                title="Mostra lista numerata 1. 2. 3. su tutti i website"
              >
                <ListOrdered size={12} />
                <span>Lista 1·2·3</span>
              </button>
              <button
                type="button"
                className={globalCardBodyMode === 'commands' ? 'is-active' : ''}
                onClick={() => setGlobalCardBodyMode('commands')}
                title="Mostra i comandi da scrivere in chat per ogni repo/website"
              >
                <Terminal size={12} />
                <span>Comandi</span>
              </button>
            </div>

            <button
              type="button"
              className={`rhp-filter-chip rhp-bestrepos-sync-btn ${isSyncingBestRepos ? 'is-syncing' : ''}`}
              onClick={() => void syncBestRepos(true)}
              disabled={isSyncingBestRepos}
              title={
                bestReposMeta.fetchedAt
                  ? `Aggiorna feed RSS da bestgithubrepositories.com · Ultimo sync ${new Date(
                      bestReposMeta.fetchedAt
                    ).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`
                  : 'Scarica i nuovi repository dal feed RSS di bestgithubrepositories.com'
              }
            >
              <Rss size={12} className={isSyncingBestRepos ? 'rhp-spin' : ''} />
              <span>{isSyncingBestRepos ? 'Sync RSS…' : 'Sync Best Repos'}</span>
            </button>

            <button
              type="button"
              className={`rhp-filter-chip ${showActivityHeatmap || selectedActivityDay ? 'is-active' : ''}`}
              onClick={() => setShowActivityHeatmap((v) => !v)}
              title="Mostra calendario heatmap dei repo salvati e scoperti giorno per giorno"
            >
              <Calendar size={12} />
              <span>Calendario</span>
            </button>

            {selectedActivityDay && (
              <button
                type="button"
                className="rhp-body-mode-reset"
                onClick={() => setSelectedActivityDay(null)}
                title="Rimuovi filtro giorno"
              >
                <span>Giorno: {selectedActivityDay}</span>
                <X size={11} />
              </button>
            )}

            {customModeCount > 0 && (
              <button
                type="button"
                className="rhp-body-mode-reset"
                onClick={() => setCardBodyOverrides({})}
                title="Ripristina la modalità globale su tutte le card personalizzate"
              >
                <RotateCcw size={11} />
                <span>Applica a tutte ({customModeCount})</span>
              </button>
            )}

            <span className="rhp-count-label">{visibleResources.length} risultati</span>
          </div>

          <div className="rhp-discovery-filters" role="group" aria-label="Filtri catalogo risorse">
            <select
              aria-label="Filtra per categoria"
              className={`rhp-discovery-select ${categoryFilter !== 'all' ? 'is-active' : ''}`}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">Categoria: Tutte</option>
              {discoveryFilterOptions.categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtra per tipologia"
              className={`rhp-discovery-select ${kindFilter !== 'all' ? 'is-active' : ''}`}
              value={kindFilter}
              onChange={(e) => setKindFilter(e.target.value)}
            >
              <option value="all">Tipologia: Tutte</option>
              {discoveryFilterOptions.kinds.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtra per compatibilità"
              className={`rhp-discovery-select ${compatibilityFilter !== 'all' ? 'is-active' : ''}`}
              value={compatibilityFilter}
              onChange={(e) => setCompatibilityFilter(e.target.value)}
            >
              <option value="all">Compatibilità: Tutte</option>
              {discoveryFilterOptions.compatibilities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtra per stato installazione"
              className={`rhp-discovery-select ${installationFilter !== 'all' ? 'is-active' : ''}`}
              value={installationFilter}
              onChange={(e) => setInstallationFilter(e.target.value)}
            >
              <option value="all">Installazione: Tutte</option>
              {discoveryFilterOptions.installations.map((inst) => (
                <option key={inst} value={inst}>
                  {inst}
                </option>
              ))}
            </select>

            {hasActiveDiscoveryFacet && (
              <button
                type="button"
                className="rhp-body-mode-reset"
                onClick={() => {
                  setCategoryFilter('all');
                  setKindFilter('all');
                  setCompatibilityFilter('all');
                  setInstallationFilter('all');
                }}
              >
                <RotateCcw size={11} />
                <span>Reset filtri</span>
              </button>
            )}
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
                {sidebarFolders.map((f) => (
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

        {/* Activity Heatmap (/days-style) */}
        {showActivityHeatmap && (
          <section className="rhp-heatmap-panel" aria-label="Calendario attività repository">
            <div className="rhp-heatmap-head">
              <div className="rhp-heatmap-title">
                <Calendar size={14} />
                <strong>Calendario Scoperte &amp; Stelle (ultimi 70 giorni)</strong>
                <span>
                  {activityHeatmapData.activeDays} giorni attivi · {activityHeatmapData.totalTracked} repo tracciati
                </span>
              </div>
              <div className="rhp-heatmap-legend">
                <span>Meno</span>
                <i className="lvl-0" />
                <i className="lvl-1" />
                <i className="lvl-2" />
                <i className="lvl-3" />
                <i className="lvl-4" />
                <span>Più</span>
                <button
                  type="button"
                  className="rhp-clear-btn"
                  onClick={() => setShowActivityHeatmap(false)}
                  aria-label="Chiudi calendario"
                >
                  <X size={13} />
                </button>
              </div>
            </div>
            <div className="rhp-heatmap-grid">
              {activityHeatmapData.days.map((day) => {
                const isSelectedDay = selectedActivityDay === day.key;
                return (
                  <button
                    key={day.key}
                    type="button"
                    className={`rhp-heatmap-cell lvl-${day.level} ${isSelectedDay ? 'is-selected' : ''}`}
                    title={`${day.label} · ${day.count} ${day.count === 1 ? 'repo' : 'repo'}`}
                    aria-label={`${day.label}: ${day.count} repository`}
                    onClick={() =>
                      setSelectedActivityDay((prev) => (prev === day.key ? null : day.key))
                    }
                  />
                );
              })}
            </div>
          </section>
        )}

        {/* Saved websites in vertical catalog cards (Variant B). */}
        {visibleResources.length > 0 ? (
          <div className="rhp-website-grid">
            {visibleResources.map((res) => {
              const isSelected = selectedResource?.id === res.id;
              const folderMeta = folderMetaMap.get(getFolderId(res));
              const isBestReposHub =
                extractDomain(res.url).includes('bestgithubrepositories.com') ||
                res.name.toLowerCase().includes('best repositories');
              const isBestRepoPick = Boolean(res.isBestRepo) || isBestReposHub;
              const cardAccent = isBestRepoPick ? '#f59e0b' : folderMeta?.color || '#38bdf8';
              const isInToCheck = toCheckKeySet.has(getResourceStableKey(res));
              const isInBestReposToCheck = bestReposToCheckKeySet.has(getResourceStableKey(res));
              const isUserStarred = starredKeySet.has(getResourceStableKey(res));
              const categoryFolderTags =
                isInToCheck ||
                isInBestReposToCheck ||
                selectedFolder === 'repo-stars-to-check' ||
                selectedFolder === 'best-repos-to-check'
                  ? getGithubRepoCategoryLabels(res)
                  : [];
              const extraHubTags = isBestReposHub
                ? ['RSS Live', 'Daily Picks', 'GitHub Curated', 'Enrich API']
                : [];
              const cardTags = getWebsiteCardTags(res, [...extraHubTags, ...categoryFolderTags]);
              const tagCol1 = cardTags.slice(0, 3);
              const tagCol2 = cardTags.slice(3, 6);
              const activeBodyMode: CardBodyMode = cardBodyOverrides[res.id] ?? globalCardBodyMode;
              const isModeOverridden = Boolean(cardBodyOverrides[res.id]);
              const descText = getResourceDescText(res);
              const numberedItems = activeBodyMode === 'list' ? getResourceListItems(res) : null;
              const chatCommands = activeBodyMode === 'commands' ? getResourceCommands(res) : null;
              const isEditingThis = inlineEditCard?.id === res.id;
              const isTrashed = trashedSet.has(res.id);
              const bestReposPendingCount = activeCatalog.filter((r) =>
                bestReposToCheckKeySet.has(getResourceStableKey(r))
              ).length;

              return (
                <article
                  key={res.id}
                  id={`rhp-res-${res.id}`}
                  className={`rhp-website-card ${isSelected && inspectorOpen ? 'is-selected' : ''} ${isEditingThis ? 'is-editing' : ''} ${isUserStarred ? 'is-user-starred' : ''} ${isBestRepoPick ? 'is-best-repos-featured' : ''} ${isBestReposHub ? 'is-best-repos-hub' : ''}`}
                  style={{ '--rhp-card-accent': cardAccent } as React.CSSProperties}
                  onClick={() => {
                    if (isEditingThis) return;
                    setSelectedId(res.id);
                    setInspectorOpen(true);
                  }}
                >
                  {isBestRepoPick && (
                    <div className="rhp-bestrepos-ribbon">
                      <span className="rhp-bestrepos-ribbon-badge">
                        <span className="rhp-bestrepos-pulse" aria-hidden="true" />
                        <Rss size={11} />
                        <strong>
                          {isBestReposHub
                            ? 'BEST GITHUB REPOS · SOURCE HUB'
                            : `BEST REPOS PICK${res.bestRepoCategory ? ` · ${res.bestRepoCategory.toUpperCase()}` : ''}`}
                        </strong>
                      </span>
                      {isBestReposHub ? (
                        <button
                          type="button"
                          className="rhp-bestrepos-ribbon-cta"
                          onClick={(event) => {
                            event.stopPropagation();
                            setActiveShortcutId(null);
                            setSelectedGithubCatIds([]);
                            setActiveWebsiteFolderIds([]);
                            setActiveWebsiteSiteFilterId(null);
                            setExpandedShortcutGroup('github-group');
                            setSelectedFolder('best-repos-to-check');
                          }}
                        >
                          <span>{bestReposPendingCount} da vedere</span>
                          <ChevronRight size={11} />
                        </button>
                      ) : res.bestReposUrl ? (
                        <a
                          href={res.bestReposUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="rhp-bestrepos-ribbon-cta"
                          onClick={(event) => event.stopPropagation()}
                          title="Apri scheda visuale su bestgithubrepositories.com"
                        >
                          <span>Scheda</span>
                          <ExternalLink size={10} />
                        </a>
                      ) : null}
                    </div>
                  )}

                  <div className="rhp-website-card-hero">
                    <WebsiteLogoBadge
                      url={res.url}
                      avatarUrl={res.githubOwnerAvatar}
                      name={res.name}
                      accent={cardAccent}
                      size="xl"
                    />
                    <div
                      className={`rhp-website-card-tags-cols ${tagCol2.length > 0 ? 'has-two-cols' : ''}`}
                      aria-label="Tag risorsa"
                    >
                      <div className="rhp-website-card-tags">
                        {tagCol1.map((tag) => (
                          <span
                            key={tag.label}
                            className={`rhp-website-tag is-${tag.tone}`}
                            title={tag.label}
                          >
                            {tag.label}
                          </span>
                        ))}
                      </div>
                      {tagCol2.length > 0 && (
                        <div className="rhp-website-card-tags">
                          {tagCol2.map((tag) => (
                            <span
                              key={tag.label}
                              className={`rhp-website-tag is-${tag.tone}`}
                              title={tag.label}
                            >
                              {tag.label}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="rhp-website-card-identity">
                    <strong title={res.name}>{res.name}</strong>
                    <span title={res.url}>{res.url ? extractDomain(res.url) : 'Nessun indirizzo'}</span>
                  </div>

                  {res.discovery && (() => {
                    const isVerified =
                      res.status === 'active' || (Array.isArray(res.usedIn) && res.usedIn.length > 0);
                    return (
                      <div className="rhp-discovery-status-row">
                        <span className={`rhp-discovery-badge ${isVerified ? 'is-verified' : 'is-candidate'}`}>
                          {isVerified ? 'Verificato · In uso' : 'Candidato · Da verificare'}
                        </span>
                        {res.discovery.utilityScore !== null && (
                          <span className="rhp-discovery-badge is-score">
                            Stima {res.discovery.utilityScore}/100
                          </span>
                        )}
                      </div>
                    );
                  })()}

                  {isBestReposHub && (
                    <div className="rhp-bestrepos-kpi-strip" onClick={(e) => e.stopPropagation()}>
                      <div className="rhp-bestrepos-kpi">
                        <strong>{bestRepos.length || 60}</strong>
                        <span>RSS Live</span>
                      </div>
                      <div className="rhp-bestrepos-kpi is-gold">
                        <strong>{bestReposPendingCount}</strong>
                        <span>To Check</span>
                      </div>
                      <div className="rhp-bestrepos-kpi is-lime">
                        <strong>14</strong>
                        <span>Categorie</span>
                      </div>
                    </div>
                  )}

                  <div
                    className="rhp-website-card-body"
                    onDoubleClick={(event) => {
                      event.stopPropagation();
                      openInlineCardEdit(res, activeBodyMode);
                    }}
                  >
                    {isEditingThis && inlineEditCard ? (
                      <div
                        className="rhp-card-inline-editor"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <textarea
                          className="rhp-card-inline-textarea"
                          rows={inlineEditCard.mode === 'list' || inlineEditCard.mode === 'commands' ? 5 : 4}
                          value={inlineEditCard.draft}
                          autoFocus
                          placeholder={
                            inlineEditCard.mode === 'list'
                              ? 'Scrivi un passo per riga (anche 4, 5, 6+ passi)...'
                              : inlineEditCard.mode === 'commands'
                                ? 'Formato: Descrizione :: comando da scrivere in chat (1 per riga)...'
                                : 'Scrivi la descrizione...'
                          }
                          onChange={(event) =>
                            setInlineEditCard((prev) =>
                              prev ? { ...prev, draft: event.target.value } : null
                            )
                          }
                          onKeyDown={(event) => {
                            if (event.key === 'Escape') {
                              event.stopPropagation();
                              setInlineEditCard(null);
                            } else if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                              event.preventDefault();
                              event.stopPropagation();
                              saveInlineCardEdit();
                            }
                          }}
                        />
                        <div className="rhp-card-inline-actions">
                          <span className="rhp-card-inline-hint">
                            {inlineEditCard.mode === 'list'
                              ? '1 riga = 1 passo'
                              : inlineEditCard.mode === 'commands'
                                ? 'Etichetta :: comando'
                                : 'Descrizione'}
                          </span>
                          <div className="rhp-card-inline-btns">
                            <button
                              type="button"
                              className="rhp-card-inline-cancel"
                              onClick={() => setInlineEditCard(null)}
                            >
                              Annulla
                            </button>
                            <button
                              type="button"
                              className="rhp-card-inline-save"
                              onClick={saveInlineCardEdit}
                            >
                              <Check size={12} />
                              <span>Salva</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : chatCommands && chatCommands.length > 0 ? (
                      <div
                        className="rhp-website-card-commands"
                        onClick={(event) => event.stopPropagation()}
                      >
                        {chatCommands.map((cmd, idx) => {
                          const cmdKey = `${res.id}:cmd:${idx}`;
                          const isCopied = copiedCmdKey === cmdKey;
                          return (
                            <div key={cmdKey} className="rhp-chat-cmd-item">
                              {cmd.label && (
                                <span className="rhp-chat-cmd-label">{cmd.label}</span>
                              )}
                              <button
                                type="button"
                                className={`rhp-chat-cmd-pill ${isCopied ? 'is-copied' : ''}`}
                                title="Clicca per copiare e incollare in chat"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  handleCopyChatCommand(cmdKey, cmd.command);
                                }}
                              >
                                <code>{cmd.command}</code>
                                <span className="rhp-chat-cmd-copy">
                                  {isCopied ? (
                                    <>
                                      <Check size={11} />
                                      <small>Copiato</small>
                                    </>
                                  ) : (
                                    <Copy size={11} />
                                  )}
                                </span>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ) : numberedItems && numberedItems.length > 0 ? (
                      <ol className="rhp-website-card-list">
                        {numberedItems.map((item, idx) => (
                          <li key={idx}>
                            <span className="rhp-website-card-num">{idx + 1}.</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="rhp-website-card-desc">
                        {descText || 'Aggiungi una descrizione...'}
                      </p>
                    )}
                  </div>

                  <div className="rhp-website-card-footer">
                    <div className="rhp-website-footer-left">
                      <div
                        className={`rhp-card-mode-pill ${isModeOverridden ? 'is-custom' : ''}`}
                        role="group"
                        aria-label={`Formato testo per ${res.name}`}
                        onClick={(event) => event.stopPropagation()}
                      >
                        <button
                          type="button"
                          className={activeBodyMode === 'desc' ? 'is-active' : ''}
                          title="Descrizione per questa card"
                          aria-label={`Descrizione per ${res.name}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            setCardBodyModeForOne(res.id, 'desc');
                            if (isEditingThis) openInlineCardEdit(res, 'desc');
                          }}
                        >
                          <AlignLeft size={12} />
                        </button>
                        <button
                          type="button"
                          className={activeBodyMode === 'list' ? 'is-active' : ''}
                          title="Lista numerata per questa card"
                          aria-label={`Lista numerata per ${res.name}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            setCardBodyModeForOne(res.id, 'list');
                            if (isEditingThis) openInlineCardEdit(res, 'list');
                          }}
                        >
                          <ListOrdered size={12} />
                        </button>
                        <button
                          type="button"
                          className={activeBodyMode === 'commands' ? 'is-active' : ''}
                          title="Comandi da scrivere in chat per questa card"
                          aria-label={`Comandi chat per ${res.name}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            setCardBodyModeForOne(res.id, 'commands');
                            if (isEditingThis) openInlineCardEdit(res, 'commands');
                          }}
                        >
                          <Terminal size={12} />
                        </button>
                      </div>
                      <button
                        type="button"
                        className={`rhp-website-action-icon ${isEditingThis ? 'is-active' : ''}`}
                        title={
                          activeBodyMode === 'list'
                            ? 'Modifica lista passi'
                            : activeBodyMode === 'commands'
                              ? 'Modifica comandi chat'
                              : 'Modifica descrizione'
                        }
                        aria-label={`Modifica ${activeBodyMode === 'list' ? 'lista' : activeBodyMode === 'commands' ? 'comandi' : 'descrizione'} di ${res.name}`}
                        onClick={(event) => {
                          event.stopPropagation();
                          if (isEditingThis) {
                            saveInlineCardEdit();
                          } else {
                            openInlineCardEdit(res, activeBodyMode);
                          }
                        }}
                      >
                        {isEditingThis ? <Check size={13} /> : <Pencil size={13} />}
                      </button>
                    </div>
                    <div className="rhp-website-footer-right">
                      {(isInToCheck || isInBestReposToCheck) && (
                        <button
                          type="button"
                          className="rhp-website-checked-btn"
                          title={
                            isInBestReposToCheck
                              ? 'Segna come controllato (rimuovi da Best Repos To Check)'
                              : 'Segna come controllato (rimuovi da Repo Stars To Check)'
                          }
                          aria-label={`Segna ${res.name} come controllato`}
                          onClick={(event) => {
                            event.stopPropagation();
                            if (isInToCheck) markRepoStarChecked(res);
                            if (isInBestReposToCheck) markBestRepoChecked(res);
                          }}
                        >
                          <Check size={12} />
                          <span>Controllato</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className={`rhp-website-action-icon rhp-website-star-btn ${isUserStarred ? 'is-starred' : ''}`}
                        title={
                          isUserStarred
                            ? 'Rimuovi dai preferiti (torna in posizione normale)'
                            : 'Metti stella per tenerlo sempre per primo nella lista'
                        }
                        aria-label={`${isUserStarred ? 'Rimuovi stella da' : 'Metti stella a'} ${res.name}`}
                        aria-pressed={isUserStarred}
                        onClick={(event) => {
                          event.stopPropagation();
                          toggleStarResource(res);
                        }}
                      >
                        <Star size={13} fill={isUserStarred ? 'currentColor' : 'none'} />
                      </button>
                      {res.url && (
                        <a
                          href={res.url}
                          target="_blank"
                          rel="noreferrer"
                          className="rhp-website-action-icon"
                          title="Apri website"
                          aria-label={`Apri ${res.name}`}
                          onClick={(event) => event.stopPropagation()}
                        >
                          <ExternalLink size={13} />
                        </a>
                      )}
                      <button
                        type="button"
                        className="rhp-website-action-icon"
                        title={isTrashed ? 'Ripristina' : 'Sposta nel cestino'}
                        aria-label={`${isTrashed ? 'Ripristina' : 'Sposta nel cestino'} ${res.name}`}
                        onClick={(event) => { event.stopPropagation(); onToggleTrashResourceSandbox(res.id); }}
                      >
                        {isTrashed ? <RotateCcw size={13} /> : <Trash2 size={13} />}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rhp-empty">
            {selectedFolder === 'repo-stars-to-check' ? (
              <>
                <Check size={24} />
                <strong>Nessun nuovo repo da controllare</strong>
                <span>
                  Quando metti una nuova stella su GitHub e clicchi Sync Stars, i nuovi repository
                  appariranno qui con il tag della loro categoria finché non li marchi come controllati.
                </span>
              </>
            ) : (
              <>
                <Folder size={24} />
                <strong>Nessuna risorsa trovata</strong>
                <span>Prova a cambiare cartella, rimuovere i filtri o aggiungere una nuova risorsa.</span>
              </>
            )}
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
                <div className="rhp-insp-head-actions">
                  <button
                    type="button"
                    className={`rhp-icon-btn rhp-website-star-btn ${starredKeySet.has(getResourceStableKey(selectedResource)) ? 'is-starred' : ''}`}
                    title={
                      starredKeySet.has(getResourceStableKey(selectedResource))
                        ? 'Rimuovi stella (preferito in cima)'
                        : 'Metti stella per tenerlo sempre primo in lista'
                    }
                    aria-pressed={starredKeySet.has(getResourceStableKey(selectedResource))}
                    onClick={() => toggleStarResource(selectedResource)}
                  >
                    <Star
                      size={13}
                      fill={
                        starredKeySet.has(getResourceStableKey(selectedResource))
                          ? 'currentColor'
                          : 'none'
                      }
                    />
                  </button>
                  {(selectedResource.isGithubStar ||
                    selectedResource.folderId === 'github-stars' ||
                    toCheckKeySet.has(getResourceStableKey(selectedResource))) && (
                    <button
                      type="button"
                      className={`rhp-insp-tocheck-btn ${toCheckKeySet.has(getResourceStableKey(selectedResource)) ? 'is-pending' : ''}`}
                      onClick={() => {
                        if (toCheckKeySet.has(getResourceStableKey(selectedResource))) {
                          markRepoStarChecked(selectedResource);
                        } else {
                          addRepoStarToCheck(selectedResource);
                        }
                      }}
                    >
                      <Check size={12} />
                      <span>
                        {toCheckKeySet.has(getResourceStableKey(selectedResource))
                          ? 'Segna controllato'
                          : 'Metti in To Check'}
                      </span>
                    </button>
                  )}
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

              {selectedResource.discovery && (() => {
                const isVerified =
                  selectedResource.status === 'active' ||
                  (Array.isArray(selectedResource.usedIn) && selectedResource.usedIn.length > 0);
                const d = selectedResource.discovery;
                return (
                  <div className="rhp-insp-box">
                    <div className="rhp-insp-box-head">
                      <span className="rhp-box-lbl">Classificazione &amp; Stato Discovery</span>
                      <span className={`rhp-discovery-badge ${isVerified ? 'is-verified' : 'is-candidate'}`}>
                        {isVerified ? 'Verificato · In uso' : 'Ipotesi · Da verificare'}
                      </span>
                    </div>
                    <div className="rhp-insp-discovery-grid">
                      <div className="rhp-insp-discovery-cell">
                        <span>Categoria</span>
                        <strong>{d.category}</strong>
                      </div>
                      <div className="rhp-insp-discovery-cell">
                        <span>Tipologia</span>
                        <strong>{selectedResource.kind || 'website'}</strong>
                      </div>
                      <div className="rhp-insp-discovery-cell">
                        <span>Utilità (stima)</span>
                        <strong>
                          {d.utilityScore === null ? 'Da stimare' : `${d.utilityScore}/100 (stima)`}
                        </strong>
                      </div>
                      <div className="rhp-insp-discovery-cell">
                        <span>Compatibilità</span>
                        <strong>{d.compatibility}</strong>
                      </div>
                      <div className="rhp-insp-discovery-cell">
                        <span>Installazione</span>
                        <strong>{d.installation}</strong>
                      </div>
                      <div className="rhp-insp-discovery-cell">
                        <span>Progetti proposti (ipotesi)</span>
                        <strong>{d.suggestedProjects.join(', ') || 'Nessuno'}</strong>
                      </div>
                    </div>
                    <p className="rhp-insp-discovery-note">
                      {isVerified
                        ? `Uso verificato nel workspace: ${(selectedResource.usedIn || []).join(', ') || 'risorsa attiva'}.`
                        : 'Risorsa candidata: nessun utilizzo effettivo o installazione automatica. Verificare licenza, URL e compatibilità prima di integrare.'}
                    </p>
                  </div>
                );
              })()}

              <div className="rhp-insp-enrich-row">
                <button
                  type="button"
                  className="rhp-insp-enrich-btn"
                  disabled={enrichingResourceId === selectedResource.id}
                  onClick={() => void handleEnrichFromBestRepos(selectedResource)}
                  title="Incrocia con bestgithubrepositories.com per generare descrizione, passi 1·2·3, pipeline Input→Processo→Output e comandi chat"
                >
                  <Wand2
                    size={13}
                    className={enrichingResourceId === selectedResource.id ? 'rhp-spin' : ''}
                  />
                  <span>
                    {enrichingResourceId === selectedResource.id
                      ? 'Arricchimento in corso…'
                      : 'Arricchisci da BestRepos'}
                  </span>
                </button>
                {enrichFeedback && enrichFeedback.id === selectedResource.id && (
                  <span className="rhp-insp-enrich-feedback">{enrichFeedback.msg}</span>
                )}
              </div>

              <div className="rhp-insp-box">
                <span className="rhp-box-lbl">Schema Input → Processo → Output</span>
                {(() => {
                  const pipe = getResourcePipeline(selectedResource);
                  return (
                    <div className="rhp-insp-pipeline">
                      <label className="rhp-pipe-stage is-input">
                        <span>INPUT</span>
                        <textarea
                          rows={2}
                          value={pipe.input}
                          onChange={(e) =>
                            updateCardPipelineOverride(
                              selectedResource.id,
                              'input',
                              e.target.value,
                              pipe
                            )
                          }
                        />
                      </label>
                      <label className="rhp-pipe-stage is-process">
                        <span>PROCESSO</span>
                        <textarea
                          rows={2}
                          value={pipe.process}
                          onChange={(e) =>
                            updateCardPipelineOverride(
                              selectedResource.id,
                              'process',
                              e.target.value,
                              pipe
                            )
                          }
                        />
                      </label>
                      <label className="rhp-pipe-stage is-output">
                        <span>OUTPUT</span>
                        <textarea
                          rows={2}
                          value={pipe.output}
                          onChange={(e) =>
                            updateCardPipelineOverride(
                              selectedResource.id,
                              'output',
                              e.target.value,
                              pipe
                            )
                          }
                        />
                      </label>
                    </div>
                  );
                })()}
              </div>

              <div className="rhp-insp-box">
                <div className="rhp-insp-box-head">
                  <label className="rhp-box-lbl" htmlFor="rhp-insp-desc-edit">Descrizione (modificabile)</label>
                  <div className="rhp-card-mode-pill" role="group" aria-label="Formato card">
                    <button
                      type="button"
                      className={(cardBodyOverrides[selectedResource.id] ?? globalCardBodyMode) === 'desc' ? 'is-active' : ''}
                      title="Mostra descrizione sulla card"
                      onClick={() => setCardBodyModeForOne(selectedResource.id, 'desc')}
                    >
                      <AlignLeft size={12} />
                    </button>
                    <button
                      type="button"
                      className={(cardBodyOverrides[selectedResource.id] ?? globalCardBodyMode) === 'list' ? 'is-active' : ''}
                      title="Mostra lista numerata sulla card"
                      onClick={() => setCardBodyModeForOne(selectedResource.id, 'list')}
                    >
                      <ListOrdered size={12} />
                    </button>
                    <button
                      type="button"
                      className={(cardBodyOverrides[selectedResource.id] ?? globalCardBodyMode) === 'commands' ? 'is-active' : ''}
                      title="Mostra comandi chat sulla card"
                      onClick={() => setCardBodyModeForOne(selectedResource.id, 'commands')}
                    >
                      <Terminal size={12} />
                    </button>
                  </div>
                </div>
                <textarea
                  id="rhp-insp-desc-edit"
                  className="rhp-insp-textarea"
                  rows={4}
                  value={getResourceDescText(selectedResource)}
                  placeholder="Scrivi una descrizione chiara..."
                  onChange={(event) =>
                    updateCardTextOverride(selectedResource.id, 'desc', event.target.value)
                  }
                />
              </div>

              <div className="rhp-insp-box">
                <div className="rhp-insp-box-head">
                  <label className="rhp-box-lbl" htmlFor="rhp-insp-cmd-edit">
                    Comandi chat (1 click per copiare · Etichetta :: comando)
                  </label>
                </div>
                <div className="rhp-website-card-commands is-inspector">
                  {getResourceCommands(selectedResource).map((cmd, idx) => {
                    const cmdKey = `insp:${selectedResource.id}:${idx}`;
                    const isCopied = copiedCmdKey === cmdKey;
                    return (
                      <div key={cmdKey} className="rhp-chat-cmd-item">
                        {cmd.label && <span className="rhp-chat-cmd-label">{cmd.label}</span>}
                        <button
                          type="button"
                          className={`rhp-chat-cmd-pill ${isCopied ? 'is-copied' : ''}`}
                          onClick={() => handleCopyChatCommand(cmdKey, cmd.command)}
                        >
                          <code>{cmd.command}</code>
                          <span className="rhp-chat-cmd-copy">
                            {isCopied ? (
                              <>
                                <Check size={11} />
                                <small>Copiato</small>
                              </>
                            ) : (
                              <Copy size={11} />
                            )}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
                <textarea
                  id="rhp-insp-cmd-edit"
                  className="rhp-insp-textarea"
                  rows={3}
                  style={{ marginTop: 8 }}
                  value={
                    cardTextOverrides[selectedResource.id]?.commands ??
                    formatCommandsText(getResourceCommands(selectedResource))
                  }
                  placeholder="Descrizione :: comando da scrivere in chat (1 per riga)..."
                  onChange={(event) =>
                    updateCardTextOverride(selectedResource.id, 'commands', event.target.value)
                  }
                />
              </div>

              <div className="rhp-insp-box">
                <div className="rhp-insp-box-head">
                  <label className="rhp-box-lbl" htmlFor="rhp-insp-list-edit">
                    Lista passi (1 riga = 1 passo · {getResourceListItems(selectedResource).length} passi)
                  </label>
                  {cardTextOverrides[selectedResource.id] && (
                    <button
                      type="button"
                      className="rhp-insp-reset-link"
                      onClick={() => clearCardTextOverride(selectedResource.id)}
                    >
                      Ripristina
                    </button>
                  )}
                </div>
                <textarea
                  id="rhp-insp-list-edit"
                  className="rhp-insp-textarea"
                  rows={5}
                  value={
                    cardTextOverrides[selectedResource.id]?.list ??
                    getResourceListItems(selectedResource).join('\n')
                  }
                  placeholder="1 passo per riga — puoi aggiungere 4, 5, 6+ passi..."
                  onChange={(event) =>
                    updateCardTextOverride(selectedResource.id, 'list', event.target.value)
                  }
                />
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

              {(selectedResource.isGithubStar ||
                selectedResource.isBestRepo ||
                typeof selectedResource.githubStars === 'number') &&
                ((selectedResource.tags && selectedResource.tags.length > 0) ||
                  typeof selectedResource.githubStars === 'number') && (
                  <div className="rhp-insp-box">
                    <span className="rhp-box-lbl">Stelle, Topic &amp; Linguaggio</span>
                    <div className="rhp-insp-tags">
                      {typeof selectedResource.githubStars === 'number' &&
                        selectedResource.githubStars > 0 && (
                          <span className="rhp-insp-tag is-star">
                            ★ {formatCompactStars(selectedResource.githubStars)}
                          </span>
                        )}
                      {selectedResource.githubLanguage && (
                        <span className="rhp-insp-tag">{selectedResource.githubLanguage}</span>
                      )}
                      {(selectedResource.tags || [])
                        .filter((t) => t !== 'github-star' && t !== selectedResource.githubLanguage)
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
                <select id="rhp-move-resource" className="rhp-input" value={sidebarFolders.some((f) => f.id === getFolderId(selectedResource)) ? getFolderId(selectedResource) : 'all'}
                  onChange={(e) => {
                    setFolderAssignments((prev) => ({ ...prev, [selectedResource.id]: e.target.value }));
                    setInspectorOpen(false);
                  }}>
                  <option value="all">Tutte le risorse (senza cartella)</option>
                  {sidebarFolders.map((folder) => <option key={folder.id} value={folder.id}>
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
                  {selectedResource.isGithubStar || selectedResource.isBestRepo
                    ? 'Apri su GitHub'
                    : 'Apri Sito'}{' '}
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
