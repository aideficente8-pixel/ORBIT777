import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { NativeModalDialog } from './NativeModalDialog';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  CornerDownRight,
  Cpu,
  Edit3,
  Eye,
  EyeOff,
  ExternalLink,
  Folder,
  FolderOpen,
  GitBranch,
  Globe,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Link2,
  Lock,
  Maximize2,
  PanelsTopLeft,
  Pin,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  StickyNote,
  Trash2,
  Unlock,
  X,
  Zap,
} from 'lucide-react';
import {
  DEFAULT_TRADING_VAULT_SITES,
  FUNZIONAMENTO_TAG_COLOR,
  FUNZIONAMENTO_TAG_NAME,
  TRADING_COLOR_SWATCHES,
  collectWorkingsSources,
  createDefaultAiBridge,
  deriveSiteNameFromUrl,
  extractTradingDomain,
  getCardSlotsForParent,
  getDescendantSections,
  getResourceTags,
  getSectionAncestors,
  getSectionDepth,
  getSectionLevelLabel,
  getTradingFaviconUrl,
  getWorkingsItems,
  hydrateTradingSite,
  inferCompanionKind,
  isRepositoryCompanion,
  isTaskFromWorkings,
  loadTradingVaultLocal,
  normalizeBuilderLayout,
  normalizeCardCount,
  normalizeCardSlot,
  normalizeSitesSectionOrder,
  resolveSectionProgressStatus,
  resolveSiteProgressStatus,
  resolveTaskWorkingsOrigin,
  DEFAULT_PROJECT_FOLDER_BUILDER_LAYOUT,
  builderCardHorizontalCols,
  builderCardSpan,
  builderCardWidth,
  builderResourceOpen,
  saveTradingVaultLocal,
  toggleSectionDashboardPin,
  toggleSiteDashboardPin,
  type BuilderCardId,
  type OverviewBuilderLayout,
  type ProgressVisualStatus,
  type ResolvedProgressStatus,
  type TradingAiBridgeProfile,
  type TradingAiCommandItem,
  type TradingAiRuleItem,
  type TradingAiRuleStatus,
  type TradingChecklistItem,
  type TradingCompanionKind,
  type TradingCompanionSite,
  type TradingGalleryImage,
  type TradingHowToStep,
  type TradingResourceTag,
  type TradingNoteItem,
  type TradingNoteTone,
  type TradingSectionHowToItem,
  type TradingSectionItem,
  type TradingSiteStatus,
  type TradingVaultEntryType,
  type TradingVaultSite,
  type TradingWorkingsConfig,
  type TradingWorkingsItem,
} from '../data/tradingVaultData';
import { InlineBuilderCard } from './InlineBuilderCard';
import {
  OrbitBlueprintOptionCards,
  type OrbitDiagramViewMode,
} from './OrbitDiagramStudio';
import {
  COVERS_SIDE_PRESETS,
  OrbitCoversCornerControls,
  OrbitCoversFloatingDeck,
  detectCoversSidePreset,
  applyCoversSidePreset,
  type CoversSidePresetId,
  type OrbitTracePosition,
  type OrbitTraceStyle,
} from './OrbitCoversCard';
import {
  CreateEntityFormModal,
  type CreateEntityMode,
  type CreateEntityPayload,
} from './CreateEntityFormModal';
import type { OrbitLayoutId } from '../ui/visualPrefs';
import { OrbitPlanetMark, isOrbit777Site } from '../ui/OrbitLogo';

const SiteFaviconBadge: React.FC<{
  url: string;
  badge: string;
  name: string;
  color: string;
  size?: 'sm' | 'md' | 'hero';
}> = ({ url, badge, name, color, size = 'md' }) => {
  const [faviconIndex, setFaviconIndex] = useState(0);
  const sources = useMemo(() => {
    try {
      const parsed = new URL(url);
      if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
        return [`${parsed.origin}/favicon.ico`, `${parsed.origin}/favicon.svg`];
      }
    } catch { /* No valid website URL: show the project initials. */ }
    const external = getTradingFaviconUrl(url);
    return external ? [external] : [];
  }, [url]);
  const isOrbit = isOrbit777Site(url, name);
  const src = sources[faviconIndex];

  useEffect(() => {
    setFaviconIndex(0);
  }, [url]);

  return (
    <span
      className={`tvw-site-badge is-${size}`}
      style={{
        background: isOrbit ? 'radial-gradient(circle at 50% 50%, #1c1028 0%, #0b0714 100%)' : `${color}22`,
        color,
        borderColor: `${color}77`,
      }}
    >
      {isOrbit ? (
        <OrbitPlanetMark size={size === 'hero' ? 132 : size === 'md' ? 36 : 28} />
      ) : src ? (
        <img
          src={src}
          alt={name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFaviconIndex((index) => index + 1)}
        />
      ) : (
        <span>{badge}</span>
      )}
    </span>
  );
};

type UploadTarget =
  | { kind: 'general' }
  | { kind: 'folder-cover'; sectionId: string }
  | { kind: 'section'; sectionId: string }
  | { kind: 'task'; sectionId: string; taskId: string };

type SiteLinkTarget =
  | { kind: 'section'; sectionId: string; group?: 'website' | 'repo' }
  | { kind: 'task'; sectionId: string; taskId: string; group?: 'website' | 'repo' };

const WEBSITES_PILL_KEY = '__websites__';
const REPOS_PILL_KEY = '__repos__';
const IMAGES_PILL_KEY = '__images__';
const AI_BRIDGE_PILL_KEY = '__ai_bridge__';
const TASKS_PILL_KEY = '__tasks__';
const HOWTO_PILL_KEY = '__howto__';
const FUNZIONAMENTO_PILL_KEY = '__funzionamento__';
const RESOURCES_PILL_KEY = '__resources__';
const GENERAL_SECTION_ID = '__general__';

const updateTasksInScope = (
  site: TradingVaultSite,
  sectionId: string,
  updater: (tasks: TradingChecklistItem[]) => TradingChecklistItem[]
): TradingVaultSite => {
  if (sectionId === GENERAL_SECTION_ID) {
    return { ...site, generalTasks: updater(site.generalTasks || []) };
  }
  return {
    ...site,
    sections: (site.sections || []).map((sec) =>
      sec.id === sectionId ? { ...sec, tasks: updater(sec.tasks || []) } : sec
    ),
  };
};

const collectSectionTaskLinks = (tasks: TradingChecklistItem[] = []) =>
  tasks.flatMap((task) => [
    ...(task.websites || []),
    ...(task.substeps || []).flatMap((sub) => sub.websites || []),
  ]);

const getHowToLinkedSectionIds = (
  item: TradingSectionHowToItem,
  ownerScopeId: string,
  sections: TradingSectionItem[]
): string[] => {
  const validIds = new Set(sections.map((s) => s.id));
  const out: string[] = [];
  const push = (id?: string) => {
    if (!id || id === '__overview__' || !validIds.has(id) || out.includes(id)) return;
    out.push(id);
  };
  if (ownerScopeId && ownerScopeId !== '__overview__') push(ownerScopeId);
  for (const id of item.linkedSectionIds || []) push(id);
  return out;
};

const normalizeHowToMergeKey = (item: TradingSectionHowToItem): string => {
  const cmd = (item.command || '').trim().replace(/\s+/g, ' ').toLowerCase();
  if (cmd) return `cmd:${cmd}`;
  const resKey = (item.linkedResourceKey || '').trim().toLowerCase();
  if (resKey) return `res:${resKey}`;
  const rawTitle = (item.title || '').trim();
  const tag = (item.tag || '').trim().toLowerCase();
  const sepMatch = rawTitle.match(/^([^—–:\-]{3,}?)\s*(?:—|–|:|\s-\s)/);
  if (sepMatch && tag) {
    return `prefix:${sepMatch[1].trim().toLowerCase()}|tag:${tag}`;
  }
  return `title:${rawTitle.toLowerCase()}`;
};

const deriveMergedHowToTitle = (items: TradingSectionHowToItem[]): string => {
  const titles = items.map((i) => (i.title || '').trim()).filter(Boolean);
  if (titles.length === 0) return 'Come usarlo';
  const prefixes = titles.map((t) => {
    const m = t.match(/^([^—–:\-]{3,}?)\s*(?:—|–|:|\s-\s)/);
    return m ? m[1].trim() : t;
  });
  const firstPrefix = prefixes[0];
  if (
    firstPrefix &&
    prefixes.every((p) => p.toLocaleLowerCase() === firstPrefix.toLocaleLowerCase())
  ) {
    return firstPrefix;
  }
  return titles[0];
};

const collectFolderRepositories = (
  folder: TradingSectionItem,
  sections: TradingSectionItem[],
  companions: TradingCompanionSite[] = []
) => {
  const entries: { resource: TradingCompanionSite; sectionId: string }[] = [];
  const seen = new Set<string>();
  const sources = [folder, ...getDescendantSections(folder.id, sections)];
  const sourceIds = new Set(sources.map((s) => s.id));
  const push = (resource: TradingCompanionSite, sectionId: string) => {
    if (!isRepositoryCompanion(resource)) return;
    const key =
      resource.linkedSiteId ||
      (resource.url || resource.id || resource.name)
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/^www\./, '')
        .replace(/\/+$/, '');
    if (!key || seen.has(key)) return;
    seen.add(key);
    entries.push({ resource, sectionId });
  };
  for (const section of sources) {
    const allLinks = [
      ...(section.websites || []),
      ...collectWorkingsSources(section.workings),
      ...collectSectionTaskLinks(section.tasks || []),
    ];
    for (const resource of allLinks) {
      push(resource, section.id);
    }
  }
  for (const comp of companions) {
    if (!isRepositoryCompanion(comp)) continue;
    const matchedId = (comp.linkedSectionIds || []).find((sid) => sourceIds.has(sid));
    if (matchedId) push(comp, matchedId);
  }
  for (const otherSec of sections) {
    for (const w of otherSec.websites || []) {
      if (!isRepositoryCompanion(w)) continue;
      const matchedId = (w.linkedSectionIds || []).find((sid) => sourceIds.has(sid));
      if (matchedId) push(w, matchedId);
    }
  }
  return entries;
};

interface ResolvedHowToRecord {
  item: TradingSectionHowToItem;
  ownerScopeId: string; // '__overview__' or owning section ID
  section: TradingSectionItem; // primary section in current scope (for display/tasks fallback)
  linkedSectionIds: string[];
}

const collectFolderHowTos = (
  folder: TradingSectionItem,
  sections: TradingSectionItem[],
  overviewHowTos: TradingSectionHowToItem[] = []
): ResolvedHowToRecord[] => {
  const sources = [folder, ...getDescendantSections(folder.id, sections)];
  const sourceIds = new Set(sources.map((s) => s.id));
  const secById = new Map(sections.map((s) => [s.id, s]));
  const out: ResolvedHowToRecord[] = [];
  const seenIds = new Set<string>();

  const consider = (item: TradingSectionHowToItem, ownerScopeId: string) => {
    if (seenIds.has(item.id)) return;
    const linkedIds = getHowToLinkedSectionIds(item, ownerScopeId, sections);
    const inScopeIds = linkedIds.filter((id) => sourceIds.has(id));
    if (inScopeIds.length === 0) return;
    seenIds.add(item.id);
    const primarySection =
      (sourceIds.has(ownerScopeId) ? secById.get(ownerScopeId) : undefined) ||
      secById.get(inScopeIds[0]) ||
      folder;
    out.push({
      item,
      ownerScopeId,
      section: primarySection,
      linkedSectionIds: linkedIds,
    });
  };

  for (const item of overviewHowTos) {
    consider(item, '__overview__');
  }
  for (const sec of sections) {
    for (const item of sec.howTos || []) {
      consider(item, sec.id);
    }
  }
  return out;
};

const builderOverviewPills = (site?: TradingVaultSite): string[] => {
  const keys = [HOWTO_PILL_KEY, FUNZIONAMENTO_PILL_KEY, TASKS_PILL_KEY, RESOURCES_PILL_KEY];
  if (site?.aiBridge) keys.push(AI_BRIDGE_PILL_KEY);
  return keys;
};

const resultsFirstImages = (images: TradingGalleryImage[]) => images.toSorted((a, b) => Number(b.kind === 'result') - Number(a.kind === 'result'));
const taskTagColor = (color?: string) => /^#[0-9a-f]{6}$/i.test(color || '') ? color! : '#A3FF12';
const saveTaskTag = (site: TradingVaultSite, name: string, color: string): TradingVaultSite => {
  const clean = name.trim();
  if (!clean) return site;
  const existing = site.taskTags || [];
  const index = existing.findIndex((item) => item.name.toLocaleLowerCase() === clean.toLocaleLowerCase());
  const next = [...existing];
  if (index < 0) next.push({ name: clean, color: taskTagColor(color) });
  else next[index] = { name: next[index].name, color: taskTagColor(color) };
  return { ...site, taskTags: next };
};

const saveResourceTags = (site: TradingVaultSite, tags: TradingResourceTag[]): TradingVaultSite =>
  tags.reduce<TradingVaultSite>((current, tag) => saveTaskTag(current, tag.name, tag.color || '#A3FF12'), site);

const coverResourceImage = (owner: Pick<TradingSectionItem, 'id' | 'title' | 'color' | 'coverImageUrl'>): TradingGalleryImage | null =>
  owner.coverImageUrl ? {
    id: `cover-${owner.id}`,
    url: owner.coverImageUrl,
    caption: `Copertina · ${owner.title}`,
    tags: [{ name: `COPERTINA ${owner.title}`, color: owner.color }],
  } : null;

function ResourceTagComposer({ value, onChange, catalog }: {
  value: TradingResourceTag[];
  onChange: (tags: TradingResourceTag[]) => void;
  catalog: { name: string; color: string }[];
}) {
  const [name, setName] = useState('');
  const [color, setColor] = useState('#A3FF12');
  const add = (rawName: string, selectedColor: string) => {
    const clean = rawName.trim();
    if (!clean) return;
    const known = catalog.find((tag) => tag.name.toLocaleLowerCase() === clean.toLocaleLowerCase());
    const next = { name: known?.name || clean, color: taskTagColor(selectedColor) };
    const index = value.findIndex((tag) => tag.name.toLocaleLowerCase() === clean.toLocaleLowerCase());
    onChange(index < 0 ? [...value, next] : value.map((tag, i) => i === index ? next : tag));
    setName('');
  };
  return <div className="tvw-resource-tag-composer" aria-label="Tag della risorsa">
    <div className="tvw-resource-tag-fields">
      <input value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(name, color); } }} placeholder="Nuova tag" aria-label="Nome nuova tag" />
      <select value="" aria-label="Riusa tag salvata" onChange={(e) => { const tag = catalog.find((item) => item.name === e.target.value); if (tag) { add(tag.name, tag.color); setColor(tag.color); } }}><option value="">Tag salvate</option>{catalog.map((tag) => <option key={tag.name} value={tag.name}>{tag.name}</option>)}</select>
      <input type="color" value={color} onChange={(e) => setColor(e.target.value)} aria-label="Colore nuova tag" />
      <button type="button" onClick={() => add(name, color)} disabled={!name.trim()}><Plus size={12} /> Tag</button>
    </div>
    {value.length > 0 && <div className="tvw-resource-tag-draft-list">{value.map((tag) => <button type="button" key={tag.name.toLocaleLowerCase()} style={{ '--resource-tag-color': tag.color || '#A3FF12' } as React.CSSProperties} title={`Rimuovi ${tag.name}`} onClick={() => onChange(value.filter((item) => item !== tag))}>{tag.name} <X size={11} /></button>)}</div>}
  </div>;
}

export const TradingVaultView: React.FC<{
  entryMode?: TradingVaultEntryType;
  orbitLayout?: OrbitLayoutId;
}> = ({ entryMode = 'website', orbitLayout = 'forma-cosmos' }) => {
  const isFormaLayout = orbitLayout === 'forma-cosmos';
  const builderTarget = useRef<{ siteId: string; scope: string } | null>((() => { try { return JSON.parse(sessionStorage.getItem('orbit777-builder-open-target') || 'null'); } catch { return null; } })());
  const [sites, setSites] = useState<TradingVaultSite[]>(() => loadTradingVaultLocal());
  const [selectedSiteId, setSelectedSiteId] = useState<string>(
    () => builderTarget.current?.siteId || loadTradingVaultLocal().find((site) => (site.entryType || 'website') === entryMode)?.id || ''
  );
  const [isEditMode, setIsEditMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const leftEntryView = entryMode;
  const [isLeftCollapsed, setIsLeftCollapsed] = useState(() => localStorage.getItem('orbit777-vault-left-collapsed') === 'true');
  const toggleLeftPanel = () => setIsLeftCollapsed((current) => {
    if (current) {
      setExpandedLeftSiteIds({});
      setCollapsedLeftFolderIds({});
    }
    localStorage.setItem('orbit777-vault-left-collapsed', String(!current));
    return !current;
  });

  // Multi-select section filter pills:
  // Empty array [] = "Tutte" (show Generale + ALL sections)
  // Non-empty array = show ONLY the selected pill keys (1 single section OR 2+ chosen sections!)
  const [selectedPillKeys, setSelectedPillKeys] = useState<string[]>(() => {
    if (builderTarget.current?.scope && builderTarget.current.scope !== 'overview') return [builderTarget.current.scope];
    const savedSite = loadTradingVaultLocal().find((site) => site.id === builderTarget.current?.siteId)
      || loadTradingVaultLocal().find((site) => (site.entryType || 'website') === entryMode);
    return savedSite ? builderOverviewPills(savedSite) : [TASKS_PILL_KEY];
  });

  // Multi-select Card/Option filter when viewing a Card (depth 1) with its Card/Options (depth 2):
  // Empty array [] = Madre active (show ALL Card/Options' details)
  // Non-empty array = show ONLY the selected Card/Options' details (1, 2, or more; click again to deselect)
  const [selectedCardOptionIds, setSelectedCardOptionIds] = useState<string[]>([]);

  const toggleCardOptionFilter = (optionId: string) => {
    setSelectedCardOptionIds((prev) =>
      prev.includes(optionId) ? prev.filter((id) => id !== optionId) : [...prev, optionId]
    );
  };

  // Inline new Website / Project bar (Top of right card)
  const [showNewSiteBar, setShowNewSiteBar] = useState(false);
  const [newEntryType, setNewEntryType] = useState<TradingVaultEntryType>(entryMode);
  const [newSiteName, setNewSiteName] = useState('');
  const [newSiteUrl, setNewSiteUrl] = useState('');

  // Inline new Section / Subfolder creator (Right card, below multi-select pill bar)
  const [showNewSectionBar, setShowNewSectionBar] = useState(false);
  const [newSectionTitle, setNewSectionTitle] = useState('');
  const [newSectionDesc, setNewSectionDesc] = useState('');
  const [newSectionColor, setNewSectionColor] = useState<string>(TRADING_COLOR_SWATCHES[0]);
  const [newSectionParentId, setNewSectionParentId] = useState<string | null>(null);

  // Left sidebar folder/subfolder tree expand states
  const [expandedLeftSiteIds, setExpandedLeftSiteIds] = useState<Record<string, boolean>>({});
  const [collapsedLeftFolderIds, setCollapsedLeftFolderIds] = useState<Record<string, boolean>>({});
  const [collapsedRailOpenSiteId, setCollapsedRailOpenSiteId] = useState<string | null>(null);
  const [collapsedRailOpenFolderId, setCollapsedRailOpenFolderId] = useState<string | null>(null);
  const [collapsedRailOpenSubfolderId, setCollapsedRailOpenSubfolderId] = useState<string | null>(null);
  const [expandedHeaderFolderId, setExpandedHeaderFolderId] = useState<string | null>(null);
  const [folderOverviewMode, setFolderOverviewMode] = useState(false);
  const [coversDeckOpen, setCoversDeckOpen] = useState(true);
  const [coversTracePosition, setCoversTracePosition] = useState<OrbitTracePosition>(() => {
    const saved = localStorage.getItem('orbit777-covers-trace-pos');
    return saved === 'top' || saved === 'bottom' || saved === 'off' ? saved : 'both';
  });
  const [coversTraceStyle, setCoversTraceStyle] = useState<OrbitTraceStyle>(() => {
    const saved = localStorage.getItem('orbit777-covers-trace-style');
    return saved === 'dashed' || saved === 'packet' ? saved : 'circuit';
  });
  const [selectedDiagramResourceKey, setSelectedDiagramResourceKey] = useState<string | null>(null);
  useEffect(() => {
    setSelectedDiagramResourceKey(null);
  }, [selectedSiteId, selectedPillKeys]);
  const [diagramViewMode, setDiagramViewMode] = useState<OrbitDiagramViewMode>(() => {
    try {
      const saved = localStorage.getItem('orbit777-diagram-view-mode-v1');
      if (saved === 'split' || saved === 'covers' || saved === 'options' || saved === 'classic') {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'split';
  });
  const handleChangeDiagramViewMode = (next: OrbitDiagramViewMode) => {
    setDiagramViewMode(next);
    if (next === 'classic') {
      setActiveFolderPanels((prev) =>
        prev.length > 0 ? prev : ['howto', 'funzionamento', 'tasks', 'resources', 'notes']
      );
    }
    try {
      localStorage.setItem('orbit777-diagram-view-mode-v1', next);
    } catch {
      // ignore
    }
  };
  const [coversSizePrefs, setCoversSizePrefs] = useState<
    Record<string, { inner?: import('../data/tradingVaultData').BuilderCardWidth; parent?: import('../data/tradingVaultData').BuilderCardWidth }>
  >(() => {
    try {
      const raw = localStorage.getItem('orbit777-covers-card-sizes-v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [collapsedSectionWebsites, setCollapsedSectionWebsites] = useState<Record<string, boolean>>({});
  const [collapsedFolderTasks, setCollapsedFolderTasks] = useState<Record<string, boolean>>({});
  const [folderTaskFilters, setFolderTaskFilters] = useState<Record<string, 'in-corso' | 'fatte' | 'tutte'>>({});
  const pendingSitePillRef = useRef<string[] | null>(null);
  const pendingOpenNewSectionRef = useRef<{ parentId: string | null } | null>(null);

  // Collapse/expand states for sections & tasks
  const [collapsedSectionIds, setCollapsedSectionIds] = useState<Record<string, boolean>>({});
  const [expandedTaskIds, setExpandedTaskIds] = useState<Record<string, boolean>>({});

  // Inline "+ Step" inside a specific section
  const [addingTaskForSectionId, setAddingTaskForSectionId] = useState<string | null>(null);
  const [newTaskText, setNewTaskText] = useState('');
  const [newTaskTag, setNewTaskTag] = useState('');
  const [newTaskTagColor, setNewTaskTagColor] = useState('#A3FF12');
  const [overviewTaskSectionId, setOverviewTaskSectionId] = useState('');
  const [overviewTaskFilter, setOverviewTaskFilter] = useState<'in-corso' | 'fatte' | 'tutte'>('in-corso');
  const [overviewTasksOpen, setOverviewTasksOpen] = useState(true);
  const [overviewTaskAdding, setOverviewTaskAdding] = useState(false);
  const [overviewHowToOpen, setOverviewHowToOpen] = useState(true);
  const [overviewHowToSectionId, setOverviewHowToSectionId] = useState('');
  const [overviewHowToTargetIds, setOverviewHowToTargetIds] = useState<string[]>([]);
  const [overviewHowToAdding, setOverviewHowToAdding] = useState(false);
  const [linkingHowToKey, setLinkingHowToKey] = useState<string | null>(null);
  const [linkingCompanionKey, setLinkingCompanionKey] = useState<string | null>(null);
  const [newHowToStepSectionId, setNewHowToStepSectionId] = useState<string>('');
  const [showAllStepsHowToIds, setShowAllStepsHowToIds] = useState<Record<string, boolean>>({});

  // Per-section collapsible states & inline forms for Note, Immagini & Come Usarlo
  const [secNotesOpenMap, setSecNotesOpenMap] = useState<Record<string, boolean>>({});
  const [secImagesOpenMap, setSecImagesOpenMap] = useState<Record<string, boolean>>({});
  const [collapsedSectionRepos, setCollapsedSectionRepos] = useState<Record<string, boolean>>({});
  const [addingNoteForSectionId, setAddingNoteForSectionId] = useState<string | null>(
    null
  );
  const [secHowToOpenMap, setSecHowToOpenMap] = useState<Record<string, boolean>>({});
  const [addingHowToForSectionId, setAddingHowToForSectionId] = useState<string | null>(
    null
  );
  const [newHowToTitle, setNewHowToTitle] = useState('');
  const [newHowToCommand, setNewHowToCommand] = useState('');
  const [newHowToDetail, setNewHowToDetail] = useState('');
  const [copiedHowToId, setCopiedHowToId] = useState<string | null>(null);
  const [expandedHowToIds, setExpandedHowToIds] = useState<Record<string, boolean>>({});
  const [addingStepForHowToKey, setAddingStepForHowToKey] = useState<string | null>(null);
  const [newHowToStepText, setNewHowToStepText] = useState('');
  const [newHowToStepCmd, setNewHowToStepCmd] = useState('');
  const [addingTaskForHowToKey, setAddingTaskForHowToKey] = useState<string | null>(null);
  const [newHowToTaskText, setNewHowToTaskText] = useState('');
  const [newTaskHowToId, setNewTaskHowToId] = useState<string>('');

  // Inline "+ Step" (sub-step) inside a specific task + inline links on sub-steps
  const [addingSubstepForKey, setAddingSubstepForKey] = useState<string | null>(null);
  const [newSubstepText, setNewSubstepText] = useState('');
  const [addingSubstepLinkKey, setAddingSubstepLinkKey] = useState<string | null>(null);
  const [subLinkName, setSubLinkName] = useState('');
  const [subLinkUrl, setSubLinkUrl] = useState('');
  const [subLinkKind, setSubLinkKind] = useState<TradingCompanionKind | 'auto'>('auto');
  const [subLinkTagsDraft, setSubLinkTagsDraft] = useState<TradingResourceTag[]>([]);

  // Funzionamento (multi-item) & Description inline state
  const [overviewWorkingsOpen, setOverviewWorkingsOpen] = useState(true);
  const [collapsedFolderWorkings, setCollapsedFolderWorkings] = useState<Record<string, boolean>>({});
  const [collapsedWorkingsItemIds, setCollapsedWorkingsItemIds] = useState<Record<string, boolean>>({});
  const [addingWorkingsItemScope, setAddingWorkingsItemScope] = useState<string | null>(null);
  const [newWorkingsTitle, setNewWorkingsTitle] = useState('');
  const [newWorkingsDetail, setNewWorkingsDetail] = useState('');
  const [addingWorkingsSourceKey, setAddingWorkingsSourceKey] = useState<string | null>(null);
  const [workingsSrcMode, setWorkingsSrcMode] = useState<'vault' | 'external'>('vault');
  const [workingsSrcPickId, setWorkingsSrcPickId] = useState('');
  const [workingsSrcName, setWorkingsSrcName] = useState('');
  const [workingsSrcUrl, setWorkingsSrcUrl] = useState('');
  const [workingsSrcKind, setWorkingsSrcKind] = useState<TradingCompanionKind | 'auto'>('auto');
  const [workingsSrcTagsDraft, setWorkingsSrcTagsDraft] = useState<TradingResourceTag[]>([]);
  const [editingDescScope, setEditingDescScope] = useState<string | null>(null);

  // Inline "+ Website" / "+ Sito" inside a section OR a task
  const [addingLinkTarget, setAddingLinkTarget] = useState<SiteLinkTarget | null>(null);
  const [linkMode, setLinkMode] = useState<'vault' | 'external'>('external');
  const [linkPickId, setLinkPickId] = useState('');
  const [linkExtName, setLinkExtName] = useState('');
  const [linkExtUrl, setLinkExtUrl] = useState('');
  const [linkExtStatus, setLinkExtStatus] = useState<TradingSiteStatus>('IN USO');
  const [linkExtKind, setLinkExtKind] = useState<TradingCompanionKind | 'auto'>('auto');
  const [linkExtDesc, setLinkExtDesc] = useState('');
  const [linkLinkedSectionIds, setLinkLinkedSectionIds] = useState<string[]>([]);

  // Generale (Note & Siti) collapsible states & inputs
  const [ovWebsitesOpen, setOvWebsitesOpen] = useState(false);
  const [ovReposOpen, setOvReposOpen] = useState(false);
  const [ovImagesOpen, setOvImagesOpen] = useState(false);
  const [ovResourcesOpen, setOvResourcesOpen] = useState(true);
  const [collapsedFolderResources, setCollapsedFolderResources] = useState<Record<string, boolean>>({});
  const [ovNotesOpen, setOvNotesOpen] = useState(true);
  const [showAddNote, setShowAddNote] = useState(false);
  const [newNoteLabel, setNewNoteLabel] = useState('');
  const [newNoteTone, setNewNoteTone] = useState<TradingNoteTone>('default');
  const [newNoteSectionId, setNewNoteSectionId] = useState('');
  const [newNoteText, setNewNoteText] = useState('');
  const [newNoteTag, setNewNoteTag] = useState('');
  const [newNoteTagColor, setNewNoteTagColor] = useState('#A3FF12');
  const [newHowToTag, setNewHowToTag] = useState('');
  const [newHowToTagColor, setNewHowToTagColor] = useState('#A3FF12');

  const [addCompanionTarget, setAddCompanionTarget] = useState<'website' | 'repo' | null>(null);
  const [showGeneralPhotoForm, setShowGeneralPhotoForm] = useState(false);
  const [companionMode, setCompanionMode] = useState<'vault' | 'external'>('vault');
  const [companionPickId, setCompanionPickId] = useState('');
  const [companionExtName, setCompanionExtName] = useState('');
  const [companionExtUrl, setCompanionExtUrl] = useState('');
  const [companionExtKind, setCompanionExtKind] = useState<TradingCompanionKind | 'auto'>('auto');
  const [companionExtDesc, setCompanionExtDesc] = useState('');
  const [companionLinkedSectionIds, setCompanionLinkedSectionIds] = useState<string[]>([]);
  const [companionTagsDraft, setCompanionTagsDraft] = useState<TradingResourceTag[]>([]);
  const [linkTagsDraft, setLinkTagsDraft] = useState<TradingResourceTag[]>([]);
  const [photoTagsDraft, setPhotoTagsDraft] = useState<TradingResourceTag[]>([]);
  const [pendingPhotoTarget, setPendingPhotoTarget] = useState<UploadTarget | null>(null);

  // Inline editor for any linked site / repo / MCP card
  const [editingCompanionKey, setEditingCompanionKey] = useState<string | null>(null);
  const [editCompName, setEditCompName] = useState('');
  const [editCompUrl, setEditCompUrl] = useState('');
  const [editCompKind, setEditCompKind] = useState<TradingCompanionKind>('sito');
  const [editCompDesc, setEditCompDesc] = useState('');
  const [editCompTag, setEditCompTag] = useState('');
  const [editCompTagColor, setEditCompTagColor] = useState('#38bdf8');

  // Inline editor for subfolder cards

  // Tag quick-add, edit draft & clickable tag filter view
  const [tagsDraft, setTagsDraft] = useState('');
  const [showQuickTagInput, setShowQuickTagInput] = useState(false);
  const [quickTagText, setQuickTagText] = useState('');
  const [quickTagColor, setQuickTagColor] = useState('#A3FF12');
  const [selectedTagFilter, setSelectedTagFilter] = useState<string | null>(null);
  const [createFormState, setCreateFormState] = useState<{
    mode: CreateEntityMode;
    targetSiteId?: string;
    parentFolderId: string | null;
    initialCardSlot?: number | null;
  } | null>(null);
  const [editingTagName, setEditingTagName] = useState<string | null>(null);
  const [editingTagDraft, setEditingTagDraft] = useState('');
  const [tagQuickAddMode, setTagQuickAddMode] = useState<'task' | 'note' | null>(null);

  // Toast, confirm delete, uploads, lightbox
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [confirmDeleteSiteId, setConfirmDeleteSiteId] = useState<string | null>(null);
  const [confirmDeleteSectionId, setConfirmDeleteSectionId] = useState<string | null>(null);
  const [uploadingShot, setUploadingShot] = useState(false);
  const [coverEditorSectionId, setCoverEditorSectionId] = useState<string | null>(null);
  const [coverWebsiteUrl, setCoverWebsiteUrl] = useState('');
  const [coverError, setCoverError] = useState('');
  const [lightbox, setLightbox] = useState<{ url: string; title: string } | null>(null);

  // AI / MCP Bridge panel state
  const [aiBridgeOpen, setAiBridgeOpen] = useState(true);
  const [copiedCmdId, setCopiedCmdId] = useState<string | null>(null);
  const [showAddAiRule, setShowAddAiRule] = useState(false);
  const [newAiRuleTitle, setNewAiRuleTitle] = useState('');
  const [newAiRuleStatus, setNewAiRuleStatus] = useState<TradingAiRuleStatus>('manual');
  const [newAiRuleBadge, setNewAiRuleBadge] = useState('');
  const [newAiRuleDetail, setNewAiRuleDetail] = useState('');

  const [showAddAiCmd, setShowAddAiCmd] = useState(false);
  const [newAiCmdTitle, setNewAiCmdTitle] = useState('');
  const [newAiCmdTool, setNewAiCmdTool] = useState('');
  const [newAiCmdCost, setNewAiCmdCost] = useState('Gratuito');
  const [newAiCmdDetail, setNewAiCmdDetail] = useState('');

  const sharedPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetRef = useRef<UploadTarget>({ kind: 'general' });
  const uploadTagsRef = useRef<TradingResourceTag[]>([]);

  // Load disk-backed vault on mount if available
  useEffect(() => {
    let cancelled = false;
    fetch('/api/orbit-777/trading-vault', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (cancelled) return;
        if (payload && Array.isArray(payload.sites) && payload.sites.length > 0) {
          const hydrated = payload.sites.map((item: Partial<TradingVaultSite>, i: number) =>
            hydrateTradingSite(item, i)
          );
          setSites(hydrated);
          saveTradingVaultLocal(hydrated);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const flashSaved = (msg = 'Salvato') => {
    setSavedNotice(msg);
    window.setTimeout(() => {
      setSavedNotice((prev) => (prev === msg ? null : prev));
    }, 1800);
  };

  const persistSites = (nextSites: TradingVaultSite[], msg?: string) => {
    const orderedSites = normalizeSitesSectionOrder(nextSites);
    setSites(orderedSites);
    saveTradingVaultLocal(orderedSites);
    if (msg) flashSaved(msg);
    fetch('/api/orbit-777/trading-vault', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sites: orderedSites }),
    }).catch(() => {});
  };

  // Filter left list by active view (Website vs Project) + search query
  const filteredSites = useMemo(() => {
    const byType = sites.filter(
      (s) => (s.entryType || 'website') === leftEntryView
    );
    const q = searchQuery.trim().toLowerCase();
    if (!q) return byType;
    return byType.filter((s) => {
      const hay = [
        s.name,
        s.url,
        s.howShort,
        s.ourPlaybook,
        s.tags.join(' '),
        (s.companions || [])
          .map((c) => `${c.name} ${c.url} ${c.description || ''} ${c.kind || ''}`)
          .join(' '),
        (s.sections || [])
          .map(
            (sec) =>
              `${sec.title} ${sec.description || ''} ${(sec.websites || [])
                .map((w) => `${w.name} ${w.description || ''} ${w.kind || ''}`)
                .join(' ')} ${sec.tasks
                .map(
                  (t) =>
                    `${t.text} ${(t.substeps || []).map((sb) => sb.text).join(' ')} ${(
                      t.websites || []
                    )
                      .map((w) => `${w.name} ${w.description || ''}`)
                      .join(' ')}`
                )
                .join(' ')}`
          )
          .join(' '),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [sites, searchQuery, leftEntryView]);

  const activeSite = useMemo(
    () => sites.find((s) => s.id === selectedSiteId && (s.entryType || 'website') === entryMode) || sites.find((s) => (s.entryType || 'website') === entryMode) || null,
    [sites, selectedSiteId, entryMode]
  );
  const projectTaskTags = useMemo(() => {
    if (!activeSite) return [];
    const tags = new Map<string, { name: string; color: string }>();
    const add = (name?: string, color?: string) => {
      if (!name?.trim()) return;
      const key = name.trim().toLocaleLowerCase();
      if (!tags.has(key)) tags.set(key, { name: name.trim(), color: taskTagColor(color) });
      else if (color && /^#[0-9a-f]{6}$/i.test(color) && tags.get(key)!.color === '#A3FF12') {
        tags.set(key, { name: tags.get(key)!.name, color: taskTagColor(color) });
      }
    };
    (activeSite.taskTags || []).forEach((tag) => add(tag.name, tag.color));
    [
      ...(activeSite.generalTasks || []),
      ...(activeSite.overviewHowToTasks || []),
      ...(activeSite.sections || []).flatMap((section) => section.tasks || []),
    ].forEach((task) => {
      add(task.tag, task.tagColor);
      if (isTaskFromWorkings(task)) add(FUNZIONAMENTO_TAG_NAME, FUNZIONAMENTO_TAG_COLOR);
    });
    (activeSite.notes || []).forEach((note) => add(note.tag, note.tagColor));
    [
      ...(activeSite.overviewHowTos || []),
      ...(activeSite.sections || []).flatMap((section) => section.howTos || []),
    ].forEach((item) => add(item.tag, item.tagColor));
    [
      ...(activeSite.companions || []),
      ...collectWorkingsSources(activeSite.workings),
      ...collectSectionTaskLinks(activeSite.generalTasks || []),
      ...(activeSite.sections || []).flatMap((section) => [
        ...(section.websites || []),
        ...collectWorkingsSources(section.workings),
        ...collectSectionTaskLinks(section.tasks || []),
      ]),
    ].forEach((comp) => getResourceTags(comp).forEach((t) => add(t.name, t.color)));
    [
      ...(activeSite.gallery || []),
      ...(activeSite.sections || []).flatMap((section) => section.images || []),
    ].forEach((img) => getResourceTags(img).forEach((t) => add(t.name, t.color)));
    (activeSite.tags || []).forEach((tag) => add(tag, undefined));
    // Auto-generated COPERTINA tags intentionally omitted from header tag catalog
    return [...tags.values()];
  }, [activeSite]);

  const heroTagCatalog = useMemo(() => {
    if (!activeSite) return [];
    const savedColorByKey = new Map<string, string>();
    (activeSite.taskTags || []).forEach((t) => {
      if (t.name.trim()) savedColorByKey.set(t.name.trim().toLocaleLowerCase(), taskTagColor(t.color));
    });
    const map = new Map<string, { name: string; color?: string; count: number; isCreatedTag: boolean }>();
    const touch = (rawName?: string, color?: string, isCreated = false, increment = false) => {
      const clean = (rawName || '').trim();
      if (!clean) return;
      const key = clean.toLocaleLowerCase();
      const resolvedColor =
        (color && /^#[0-9a-f]{6}$/i.test(color) ? color : undefined) || savedColorByKey.get(key);
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          name: clean,
          color: resolvedColor || (isCreated ? '#A3FF12' : undefined),
          count: increment ? 1 : 0,
          isCreatedTag: isCreated || Boolean(resolvedColor),
        });
      } else {
        if (!existing.color && resolvedColor) existing.color = resolvedColor;
        if (isCreated) {
          existing.isCreatedTag = true;
          if (!existing.color) existing.color = '#A3FF12';
        }
        if (increment) existing.count += 1;
      }
    };

    (activeSite.tags || []).forEach((tag) => touch(tag, undefined, false, false));
    (activeSite.sections || []).forEach((section) => {
      // Auto-generated COPERTINA tags intentionally omitted from hero tag catalog
    });
    (activeSite.taskTags || []).forEach((tag) => touch(tag.name, tag.color, true, false));
    [
      ...(activeSite.generalTasks || []),
      ...(activeSite.overviewHowToTasks || []),
      ...(activeSite.sections || []).flatMap((section) => section.tasks || []),
    ].forEach((task) => {
      touch(task.tag, task.tagColor, true, true);
      if (
        isTaskFromWorkings(task) &&
        task.tag?.trim().toLocaleLowerCase() !== FUNZIONAMENTO_TAG_NAME.toLocaleLowerCase()
      ) {
        touch(FUNZIONAMENTO_TAG_NAME, FUNZIONAMENTO_TAG_COLOR, true, true);
      }
    });
    (activeSite.notes || []).forEach((note) => touch(note.tag, note.tagColor, true, true));
    [
      ...(activeSite.overviewHowTos || []),
      ...(activeSite.sections || []).flatMap((section) => section.howTos || []),
    ].forEach((item) => touch(item.tag, item.tagColor, true, true));
    [
      ...(activeSite.companions || []),
      ...collectWorkingsSources(activeSite.workings),
      ...collectSectionTaskLinks(activeSite.generalTasks || []),
      ...(activeSite.sections || []).flatMap((section) => [
        ...(section.websites || []),
        ...collectWorkingsSources(section.workings),
        ...collectSectionTaskLinks(section.tasks || []),
      ]),
    ].forEach((comp) => getResourceTags(comp).forEach((t) => touch(t.name, t.color, true, true)));
    [
      ...(activeSite.gallery || []),
      ...(activeSite.sections || []).flatMap((section) => section.images || []),
    ].forEach((img) => getResourceTags(img).forEach((t) => touch(t.name, t.color, true, true)));

    return [...map.values()];
  }, [activeSite]);

  const handleToggleTagFilter = (tagName: string) => {
    const clean = tagName.trim();
    if (!clean) return;
    setSelectedTagFilter((prev) =>
      prev && prev.toLocaleLowerCase() === clean.toLocaleLowerCase() ? null : clean
    );
    setTagQuickAddMode(null);
  };

  const renderNewTaskTag = () => <div className="tvw-task-tag-editor">
    <input className="tvw-new-task-tag" type="text" value={newTaskTag} onChange={(e) => {
      const name = e.target.value;
      setNewTaskTag(name);
      const known = projectTaskTags.find((tag) => tag.name.toLocaleLowerCase() === name.trim().toLocaleLowerCase());
      if (known) setNewTaskTagColor(known.color);
    }} placeholder="Tag (opzionale)" aria-label="Tag della nuova task" />
    <select aria-label="Tag già usate" value="" onChange={(e) => {
      const known = projectTaskTags.find((tag) => tag.name === e.target.value);
      if (known) { setNewTaskTag(known.name); setNewTaskTagColor(known.color); }
    }}><option value="">Tag salvate</option>{projectTaskTags.map((tag) => <option key={tag.name} value={tag.name}>{tag.name}</option>)}</select>
    <input type="color" value={taskTagColor(newTaskTagColor)} onChange={(e) => setNewTaskTagColor(e.target.value)} aria-label="Colore della tag" title="Scegli il colore della tag" />
  </div>;

  const renderCompactItemTagPicker = (
    value: string,
    color: string,
    onChangeName: (v: string) => void,
    onChangeColor: (c: string) => void,
    ariaLabel: string
  ) => (
    <div className="tvw-task-tag-editor is-compact">
      <input
        className="tvw-new-task-tag"
        type="text"
        value={value}
        onChange={(e) => {
          const name = e.target.value;
          onChangeName(name);
          const known = projectTaskTags.find(
            (tag) => tag.name.toLocaleLowerCase() === name.trim().toLocaleLowerCase()
          );
          if (known) onChangeColor(known.color);
        }}
        placeholder="Tag (opz.)"
        aria-label={ariaLabel}
      />
      {projectTaskTags.length > 0 && (
        <select
          aria-label="Scegli tag salvata"
          value=""
          onChange={(e) => {
            const known = projectTaskTags.find((tag) => tag.name === e.target.value);
            if (known) {
              onChangeName(known.name);
              onChangeColor(known.color);
            }
          }}
        >
          <option value="">Tag</option>
          {projectTaskTags.map((tag) => (
            <option key={tag.name} value={tag.name}>
              {tag.name}
            </option>
          ))}
        </select>
      )}
      <input
        type="color"
        value={taskTagColor(color)}
        onChange={(e) => onChangeColor(e.target.value)}
        aria-label="Colore tag"
        title="Colore tag"
      />
    </div>
  );
  const [inlineBuilderOpen, setInlineBuilderOpen] = useState(false);
  const [inlineBuilderDraft, setInlineBuilderDraft] = useState<OverviewBuilderLayout | null>(null);
  const [inlineBuilderSaving, setInlineBuilderSaving] = useState(false);
  const [inlineBuilderError, setInlineBuilderError] = useState('');
  const [inlineBuilderScopeOverride, setInlineBuilderScopeOverride] = useState<string | null>(null);

  const overviewBuilderLayout =
    inlineBuilderOpen && inlineBuilderDraft && inlineBuilderScopeOverride === 'overview'
      ? inlineBuilderDraft
      : normalizeBuilderLayout(activeSite?.builderLayouts?.overview);
  const resolveInheritedLayout = (
    site: TradingVaultSite | null | undefined,
    section: TradingSectionItem
  ) => {
    if (!site) return undefined;
    if (site.builderLayouts?.[section.id]) return site.builderLayouts[section.id];
    const ancestors = getSectionAncestors(section, site.sections).reverse();
    for (const anc of ancestors) {
      if (site.builderLayouts?.[anc.id]) return site.builderLayouts[anc.id];
    }
    return undefined;
  };
  const folderBuilderLayout = (section: TradingSectionItem): OverviewBuilderLayout | null => {
    if (inlineBuilderOpen && inlineBuilderDraft && inlineBuilderScopeOverride === section.id) {
      return inlineBuilderDraft;
    }
    const source = resolveInheritedLayout(activeSite, section);
    return normalizeBuilderLayout(source || (activeSite?.entryType === 'project' ? DEFAULT_PROJECT_FOLDER_BUILDER_LAYOUT : undefined));
  };
  const builderCardListCols = (layout: OverviewBuilderLayout | null, id: BuilderCardId): number =>
    layout ? builderCardHorizontalCols(layout, id) : 1;
  const builderCardStyle = (layout: OverviewBuilderLayout | null, id: BuilderCardId): React.CSSProperties | undefined => {
    if (!layout) return undefined;
    const cols = builderCardHorizontalCols(layout, id);
    return {
      order: layout.cards.indexOf(id),
      display: layout.hidden.includes(id) ? 'none' : undefined,
      gridColumn: `span ${builderCardSpan(layout, id)}`,
      ...(cols > 1 ? { '--card-list-cols': cols } as React.CSSProperties : {}),
    };
  };
  const applyResourceDefaults = (site: TradingVaultSite, sectionId?: string | null) => {
    const section = site.sections?.find((item) => item.id === sectionId);
    const layout = normalizeBuilderLayout(section
      ? resolveInheritedLayout(site, section) || (site.entryType === 'project' ? DEFAULT_PROJECT_FOLDER_BUILDER_LAYOUT : undefined)
      : site.builderLayouts?.overview);
    const defaults = builderResourceOpen(layout, section ? 'folder' : 'overview');
    if (section) {
      setCollapsedFolderResources((prev) => ({ ...prev, [section.id]: false }));
      setCollapsedSectionRepos((prev) => ({ ...prev, [section.id]: !defaults.repo }));
      setCollapsedSectionWebsites((prev) => ({ ...prev, [section.id]: !defaults.website }));
      setSecImagesOpenMap((prev) => ({ ...prev, [section.id]: defaults.images }));
    } else {
      setOvResourcesOpen(true);
      setOvReposOpen(defaults.repo);
      setOvWebsitesOpen(defaults.website);
      setOvImagesOpen(defaults.images);
    }
  };

  // Reset transient inputs & section filter pills when switching site
  useEffect(() => {
    if (!activeSite) return;
    setAllOptionsExpanded(false);
    setExpandedHeaderFolderId(null);
    setFolderOverviewMode(false);
    setTagsDraft(activeSite.tags.join(', '));
    setOvNotesOpen(true);
    setOverviewTasksOpen(true);
    setOverviewTaskAdding(false);
    setOverviewHowToOpen(true);
    setOverviewHowToAdding(false);
    if (pendingSitePillRef.current !== null) {
      applyResourceDefaults(activeSite, pendingSitePillRef.current.find((key) => activeSite.sections?.some((section) => section.id === key)));
      setSelectedPillKeys(pendingSitePillRef.current);
      pendingSitePillRef.current = null;
    } else {
      applyResourceDefaults(activeSite, builderTarget.current?.siteId === activeSite.id ? builderTarget.current.scope : null);
      setSelectedPillKeys(builderOverviewPills(activeSite));
    }
    if (builderTarget.current?.siteId === activeSite.id) {
      const target = builderTarget.current;
      setSelectedPillKeys(target.scope === 'overview' ? builderOverviewPills(activeSite) : [target.scope]);
      if (target.scope !== 'overview') setActiveFolderPanels(['howto', 'funzionamento', 'tasks', 'resources', 'notes']);
      builderTarget.current = null;
      sessionStorage.removeItem('orbit777-builder-open-target');
    }
    if (pendingOpenNewSectionRef.current) {
      setNewSectionParentId(pendingOpenNewSectionRef.current.parentId);
      setShowNewSectionBar(true);
      pendingOpenNewSectionRef.current = null;
    } else {
      setShowNewSectionBar(false);
      setNewSectionParentId(null);
    }
    setAddingTaskForSectionId(null);
    setAddingNoteForSectionId(null);
    setAddingHowToForSectionId(null);
    setAddingStepForHowToKey(null);
    setAddingSubstepForKey(null);
    setAddingLinkTarget(null);
    setShowAddNote(false);
    setNewNoteSectionId('');
    setAddCompanionTarget(null);
    setEditingCompanionKey(null);
    setShowQuickTagInput(false);
    setQuickTagText('');
    setSelectedTagFilter(null);
    setTagQuickAddMode(null);
    setConfirmDeleteSiteId(null);
    setConfirmDeleteSectionId(null);
    setShowAddAiRule(false);
    setShowAddAiCmd(false);
  }, [activeSite?.id]);

  // Keep selectedPillKeys valid if a section gets deleted
  useEffect(() => {
    if (!activeSite) return;
    const validIds = new Set<string>([
      WEBSITES_PILL_KEY,
      REPOS_PILL_KEY,
      IMAGES_PILL_KEY,
      TASKS_PILL_KEY,
      HOWTO_PILL_KEY,
      FUNZIONAMENTO_PILL_KEY,
      RESOURCES_PILL_KEY,
      ...(activeSite.aiBridge ? [AI_BRIDGE_PILL_KEY] : []),
      ...(activeSite.sections || []).map((sec) => sec.id),
    ]);
    setSelectedPillKeys((prev) => {
      const cleaned = prev.filter((k) => validIds.has(k));
      return cleaned.length === prev.length ? prev : cleaned;
    });
  }, [activeSite?.sections, activeSite?.aiBridge]);

  const updateActiveSite = (
    updater: (site: TradingVaultSite) => TradingVaultSite,
    msg?: string
  ) => {
    if (!activeSite) return;
    const next = sites.map((s) =>
      s.id === activeSite.id
        ? { ...updater(s), updatedAt: new Date().toISOString() }
        : s
    );
    persistSites(next, msg);
  };

  // Navigation state:
  // In Overview (no left-tree folder selected), Note & Promemoria is always shown.
  // AI / MCP, Repository, Website, and Immagini are independent multi-select toggles:
  // click to show, click again to hide, so the user sees only what they choose.
  const OVERVIEW_TOGGLE_KEYS = [
    AI_BRIDGE_PILL_KEY,
    REPOS_PILL_KEY,
    WEBSITES_PILL_KEY,
    IMAGES_PILL_KEY,
    TASKS_PILL_KEY,
    HOWTO_PILL_KEY,
    FUNZIONAMENTO_PILL_KEY,
    RESOURCES_PILL_KEY,
  ];
  const isFolderSelected = selectedPillKeys.some(
    (k) => !OVERVIEW_TOGGLE_KEYS.includes(k)
  );
  const isOverviewSelected = !isFolderSelected;
  const headerRootFolders = (activeSite?.sections || []).filter((section) => !section.parentId);
  const selectedHeaderSection = (activeSite?.sections || []).find((section) => selectedPillKeys.includes(section.id));
  const [topbarQuickAddHost, setTopbarQuickAddHost] = useState<HTMLElement | null>(null);

  type LockableCardId = 'covers' | 'notes' | 'resources' | 'howto' | 'funzionamento' | 'tasks';
  type CardLockMode = 'global' | 'subtree';
  type LockedCardEntry = {
    siteId: string;
    scope: 'overview' | string;
    cardId: LockableCardId;
    mode: CardLockMode;
  };
  const LOCKED_CARDS_STORAGE_KEY = 'orbit777_locked_cards_v1';
  const [lockedCards, setLockedCards] = useState<LockedCardEntry[]>(() => {
    try {
      const raw = localStorage.getItem(LOCKED_CARDS_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(
          (item): item is { siteId: string; scope: string; cardId: LockableCardId; mode?: string } =>
            Boolean(item) &&
            typeof item.siteId === 'string' &&
            typeof item.scope === 'string' &&
            ['notes', 'resources', 'howto', 'funzionamento', 'tasks'].includes(item.cardId)
        )
        .map((item) => ({
          siteId: item.siteId,
          scope: item.scope,
          cardId: item.cardId,
          mode: item.mode === 'subtree' ? 'subtree' : 'global',
        }));
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(LOCKED_CARDS_STORAGE_KEY, JSON.stringify(lockedCards));
    } catch {
      // ignore storage quota errors
    }
  }, [lockedCards]);

  const getCardLockMode = (
    scope: 'overview' | string,
    cardId: LockableCardId
  ): CardLockMode | null => {
    if (!activeSite) return null;
    const found = lockedCards.find(
      (entry) =>
        entry.siteId === activeSite.id && entry.scope === scope && entry.cardId === cardId
    );
    return found ? found.mode : null;
  };

  const isCardLocked = (scope: 'overview' | string, cardId: LockableCardId): boolean =>
    getCardLockMode(scope, cardId) !== null;

  const toggleLockCard = (
    scope: 'overview' | string,
    cardId: LockableCardId,
    sourceLabel: string,
    mode: CardLockMode
  ) => {
    if (!activeSite) return;
    const currentMode = getCardLockMode(scope, cardId);
    if (currentMode === mode) {
      setLockedCards((prev) =>
        prev.filter(
          (entry) =>
            !(entry.siteId === activeSite.id && entry.scope === scope && entry.cardId === cardId)
        )
      );
      flashSaved('Card sbloccata');
      return;
    }
    setLockedCards((prev) => [
      ...prev.filter(
        (entry) =>
          !(entry.siteId === activeSite.id && entry.scope === scope && entry.cardId === cardId)
      ),
      { siteId: activeSite.id, scope, cardId, mode },
    ]);
    flashSaved(
      mode === 'subtree'
        ? `Bloccata solo nei figli · ${sourceLabel}`
        : `Bloccata sempre su schermo · ${sourceLabel}`
    );
  };

  const renderCardLockButton = (
    scope: 'overview' | string,
    cardId: LockableCardId,
    sourceLabel: string
  ) => {
    const activeMode = getCardLockMode(scope, cardId);
    const isSubtreeLocked = activeMode === 'subtree';
    const isGlobalLocked = activeMode === 'global';
    return (
      <span className="tvw-card-lock-group" role="group" aria-label={`Blocco card ${sourceLabel}`}>
        <button
          type="button"
          className={`tvw-card-lock-btn is-subtree-lock ${isSubtreeLocked ? 'is-locked' : ''}`}
          aria-pressed={isSubtreeLocked}
          aria-label={
            isSubtreeLocked
              ? `Sblocca blocco figli (${sourceLabel})`
              : `Blocca solo su Sezioni/Card/Option sottostanti (${sourceLabel})`
          }
          title={
            isSubtreeLocked
              ? `Bloccata solo nei livelli sottostanti di "${sourceLabel}" — clicca per sbloccare`
              : `Blocca solo sui livelli sottostanti di "${sourceLabel}" (sparisce fuori da questo ramo)`
          }
          onClick={(e) => {
            e.stopPropagation();
            toggleLockCard(scope, cardId, sourceLabel, 'subtree');
          }}
        >
          {isSubtreeLocked ? <Lock size={12} /> : <Unlock size={12} />}
          <ArrowDown size={9} className="tvw-lock-sub-arrow" aria-hidden="true" />
        </button>
        <button
          type="button"
          className={`tvw-card-lock-btn is-global-lock ${isGlobalLocked ? 'is-locked' : ''}`}
          aria-pressed={isGlobalLocked}
          aria-label={
            isGlobalLocked
              ? `Sblocca card (${sourceLabel})`
              : `Blocca sempre questa card su schermo (${sourceLabel})`
          }
          title={
            isGlobalLocked
              ? `Bloccata sempre su schermo da "${sourceLabel}" — clicca per sbloccare`
              : `Blocca sempre questa card su schermo anche cambiando Sezione / Card / Option`
          }
          onClick={(e) => {
            e.stopPropagation();
            toggleLockCard(scope, cardId, sourceLabel, 'global');
          }}
        >
          {isGlobalLocked ? <Lock size={13} /> : <Unlock size={13} />}
        </button>
      </span>
    );
  };

  const renderPinnedOriginPill = (
    scope: 'overview' | string,
    title: string,
    accent?: string,
    mode?: CardLockMode | null
  ) => (
    <button
      type="button"
      className={`tvw-pinned-origin-pill ${mode === 'subtree' ? 'is-subtree' : ''}`}
      style={accent ? ({ '--pinned-accent': accent } as React.CSSProperties) : undefined}
      title={
        mode === 'subtree'
          ? `Bloccata solo nei livelli sottostanti di "${title}" — clicca per aprirla`
          : `Card bloccata da "${title}" — clicca per aprirla`
      }
      onClick={(e) => {
        e.stopPropagation();
        if (!activeSite) return;
        handleSelectLeftNode(activeSite.id, scope === 'overview' ? null : scope);
      }}
    >
      <Lock size={10} />
      {mode === 'subtree' && <ArrowDown size={9} aria-hidden="true" />}
      <span>{title}</span>
    </button>
  );

  const handleToggleSiteDashboardPin = (siteId: string) => {
    const res = toggleSiteDashboardPin(sites, siteId);
    persistSites(
      res.sites,
      res.pinned ? 'Pinnato nella Dashboard' : 'Rimosso dalla Dashboard'
    );
  };

  const handleToggleSectionDashboardPin = (siteId: string, sectionId: string) => {
    const res = toggleSectionDashboardPin(sites, siteId, sectionId);
    persistSites(
      res.sites,
      res.pinned ? 'Sezione pinnata nella Dashboard' : 'Sezione rimossa dalla Dashboard'
    );
  };

  const handleSetSiteProgressStatus = (
    siteId: string,
    nextStatus: ProgressVisualStatus | undefined
  ) => {
    const labelMap: Record<ProgressVisualStatus, string> = {
      not_started: 'Non iniziato',
      in_progress: 'In corso',
      done: 'Finito',
    };
    const next = sites.map((s) => {
      if (s.id !== siteId) return s;
      const updated: TradingVaultSite = {
        ...s,
        updatedAt: new Date().toISOString(),
      };
      if (nextStatus) {
        updated.progressStatus = nextStatus;
      } else {
        delete updated.progressStatus;
      }
      return updated;
    });
    persistSites(
      next,
      nextStatus ? `Stato: ${labelMap[nextStatus]}` : 'Stato ripristinato in automatico'
    );
  };

  const handleSetSectionProgressStatus = (
    siteId: string,
    sectionId: string,
    nextStatus: ProgressVisualStatus | undefined
  ) => {
    const labelMap: Record<ProgressVisualStatus, string> = {
      not_started: 'Non iniziato',
      in_progress: 'In corso',
      done: 'Finito',
    };
    const next = sites.map((s) => {
      if (s.id !== siteId) return s;
      return {
        ...s,
        updatedAt: new Date().toISOString(),
        sections: (s.sections || []).map((sec) => {
          if (sec.id !== sectionId) return sec;
          const updated: TradingSectionItem = { ...sec };
          if (nextStatus) {
            updated.progressStatus = nextStatus;
          } else {
            delete updated.progressStatus;
          }
          return updated;
        }),
      };
    });
    persistSites(
      next,
      nextStatus ? `Stato: ${labelMap[nextStatus]}` : 'Stato ripristinato in automatico'
    );
  };

  const getNextCycledProgressStatus = (
    resolved: ResolvedProgressStatus,
    hasChildren: boolean
  ): ProgressVisualStatus | undefined => {
    const order: ProgressVisualStatus[] = ['not_started', 'in_progress', 'done'];
    if (hasChildren && resolved.isManual && resolved.status === 'done') {
      return undefined; // Return to automatic roll-up
    }
    const idx = order.indexOf(resolved.status);
    return order[(idx + 1) % order.length];
  };

  const renderProgressStatusDot = (
    resolved: ResolvedProgressStatus,
    entityTitle: string,
    hasChildren: boolean,
    onChange: (next: ProgressVisualStatus | undefined) => void,
    variant: 'dot' | 'pill' = 'dot'
  ) => {
    const labelMap: Record<ProgressVisualStatus, string> = {
      not_started: 'Non iniziato',
      in_progress: 'In corso',
      done: 'Finito',
    };
    const statusLabel = labelMap[resolved.status];
    const modeLabel = resolved.isManual ? 'Manuale' : 'Auto';
    const nextHint =
      hasChildren && resolved.isManual && resolved.status === 'done'
        ? 'torna ad Automatico'
        : resolved.status === 'not_started'
          ? 'passa a In corso'
          : resolved.status === 'in_progress'
            ? 'passa a Finito'
            : 'passa a Non iniziato';
    const tooltip = `${entityTitle} · ${statusLabel} (${modeLabel}) — Click: ${nextHint}${
      resolved.isManual ? ' · Click destro: Auto' : ''
    }`;

    return (
      <button
        type="button"
        className={`${
          variant === 'pill' ? 'tvw-status-pill-btn' : 'tvw-status-dot-btn'
        } is-status-${resolved.status} ${resolved.isManual ? 'is-manual' : 'is-auto'}`}
        title={tooltip}
        aria-label={`Stato ${entityTitle}: ${statusLabel} (${modeLabel})`}
        onClick={(e) => {
          e.stopPropagation();
          onChange(getNextCycledProgressStatus(resolved, hasChildren));
        }}
        onContextMenu={(e) => {
          if (resolved.isManual) {
            e.preventDefault();
            e.stopPropagation();
            onChange(undefined);
          }
        }}
      >
        <span className="tvw-status-dot-circle" aria-hidden="true" />
        {variant === 'pill' && (
          <span className="tvw-status-pill-text">{statusLabel}</span>
        )}
      </button>
    );
  };

  useEffect(() => {
    setTopbarQuickAddHost(document.getElementById('orb-topbar-quickadd-slot'));
  }, []);
  const selectedHeaderRoot = (() => {
    if (!activeSite || !selectedHeaderSection || isOverviewSelected) return undefined;
    const byId = new Map((activeSite.sections || []).map((section) => [section.id, section]));
    const seen = new Set<string>();
    let cursor: TradingSectionItem | undefined = selectedHeaderSection;
    while (cursor?.parentId && !seen.has(cursor.id)) {
      seen.add(cursor.id);
      const parent = byId.get(cursor.parentId);
      if (!parent) break;
      cursor = parent;
    }
    return cursor;
  })();
  const activeBuilderScope = isOverviewSelected || !selectedHeaderSection ? 'overview' : selectedHeaderSection.id;
  const activeBuilderScopeLabel =
    activeBuilderScope === 'overview'
      ? `${activeSite?.name || ''} · Overview`
      : `${activeSite?.name || ''} · ${selectedHeaderSection?.title || ''}`;

  const loadSavedLayoutForScope = (scopeId: string): OverviewBuilderLayout => {
    if (!activeSite) return normalizeBuilderLayout();
    if (scopeId === 'overview') return normalizeBuilderLayout(activeSite.builderLayouts?.overview);
    const sec = (activeSite.sections || []).find((entry) => entry.id === scopeId);
    const source = activeSite.builderLayouts?.[scopeId] || (sec?.parentId ? activeSite.builderLayouts?.[sec.parentId] : undefined);
    return normalizeBuilderLayout(source || (activeSite.entryType === 'project' ? DEFAULT_PROJECT_FOLDER_BUILDER_LAYOUT : undefined));
  };

  useEffect(() => {
    if (!inlineBuilderOpen) return;
    setInlineBuilderScopeOverride(activeBuilderScope);
    setInlineBuilderDraft(loadSavedLayoutForScope(activeBuilderScope));
    setInlineBuilderError('');
  }, [activeSite?.id, activeBuilderScope]);

  const handleToggleInlineBuilder = () => {
    if (inlineBuilderOpen) {
      setInlineBuilderOpen(false);
      setInlineBuilderDraft(null);
      setInlineBuilderScopeOverride(null);
      setInlineBuilderError('');
    } else {
      setInlineBuilderScopeOverride(activeBuilderScope);
      setInlineBuilderDraft(loadSavedLayoutForScope(activeBuilderScope));
      setInlineBuilderError('');
      setInlineBuilderOpen(true);
    }
  };

  const handleSaveInlineBuilder = async () => {
    if (!activeSite || !inlineBuilderDraft || !inlineBuilderScopeOverride) return;
    setInlineBuilderSaving(true);
    setInlineBuilderError('');
    try {
      const result = await fetch('/api/orbit-777/trading-vault', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteId: activeSite.id,
          scope: inlineBuilderScopeOverride,
          layout: { ...inlineBuilderDraft, flowVersion: 2 },
        }),
      });
      if (!result.ok) throw new Error('Il server non ha salvato il layout');
      const payload = await result.json();
      if (!Array.isArray(payload.sites)) throw new Error('Risposta del server non valida');
      const next: TradingVaultSite[] = payload.sites;
      setSites(next);
      saveTradingVaultLocal(next);
      const updatedSite = next.find((entry) => entry.id === activeSite.id);
      if (updatedSite) {
        applyResourceDefaults(updatedSite, inlineBuilderScopeOverride === 'overview' ? null : inlineBuilderScopeOverride);
      }
      const savedScopeKey = `${activeSite.id}:${inlineBuilderScopeOverride}`;
      setCoversSizePrefs((prev) => {
        const nextPrefs = {
          ...prev,
          [savedScopeKey]: {
            ...prev[savedScopeKey],
            ...(inlineBuilderDraft.coversInnerSize ? { inner: inlineBuilderDraft.coversInnerSize } : {}),
            ...(inlineBuilderDraft.coversParentSize ? { parent: inlineBuilderDraft.coversParentSize } : {}),
          },
        };
        try {
          localStorage.setItem('orbit777-covers-card-sizes-v1', JSON.stringify(nextPrefs));
        } catch {
          // ignore
        }
        return nextPrefs;
      });
      setInlineBuilderOpen(false);
      setInlineBuilderDraft(null);
      setInlineBuilderScopeOverride(null);
      flashSaved('Layout salvato');
    } catch (error) {
      setInlineBuilderError(error instanceof Error ? error.message : 'Salvataggio non riuscito');
    } finally {
      setInlineBuilderSaving(false);
    }
  };
  const handleApplyCoversSidePreset = async (
    scope: string,
    baseLayout: OverviewBuilderLayout,
    presetId: CoversSidePresetId
  ) => {
    if (!activeSite) return;
    const nextLayout = applyCoversSidePreset(baseLayout, presetId);
    const nextSites = sites.map((site) =>
      site.id === activeSite.id
        ? {
            ...site,
            updatedAt: new Date().toISOString(),
            builderLayouts: {
              ...(site.builderLayouts || {}),
              [scope]: nextLayout,
            },
          }
        : site
    );
    setSites(nextSites);
    saveTradingVaultLocal(nextSites);
    if (inlineBuilderOpen && inlineBuilderScopeOverride === scope) {
      setInlineBuilderDraft(nextLayout);
    }
    flashSaved(presetId === 'none' ? 'Copertine a riga intera' : 'Affiancamento salvato');
    try {
      const result = await fetch('/api/orbit-777/trading-vault', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteId: activeSite.id,
          scope,
          layout: nextLayout,
        }),
      });
      if (result.ok) {
        const payload = await result.json();
        if (Array.isArray(payload.sites)) {
          setSites(payload.sites);
          saveTradingVaultLocal(payload.sites);
        }
      }
    } catch {
      // local optimistic state already saved
    }
  };

  const renderCoversFloatingDeckInGrid = (
    sectionForCovers: TradingSectionItem | null,
    activeCoversLayout: OverviewBuilderLayout | null
  ) => {
    if (!activeSite || !coversDeckOpen) return null;
    if (activeCoversLayout?.hidden.includes('covers')) return null;
    const activeScopeId = sectionForCovers ? sectionForCovers.id : 'overview';
    const scopeKey = `${activeSite.id}:${activeScopeId}`;
    const isEditingThisBuilderScope =
      inlineBuilderOpen && inlineBuilderDraft !== null && inlineBuilderScopeOverride === activeScopeId;
    const innerSize = isEditingThisBuilderScope
      ? (activeCoversLayout?.coversInnerSize ?? 2)
      : (coversSizePrefs[scopeKey]?.inner ?? activeCoversLayout?.coversInnerSize ?? 4);
    const parentSize = isEditingThisBuilderScope
      ? (activeCoversLayout?.coversParentSize ?? 2)
      : (coversSizePrefs[scopeKey]?.parent ?? activeCoversLayout?.coversParentSize ?? 2);
    const coversSpanWidth = activeCoversLayout ? builderCardWidth(activeCoversLayout, 'covers') : 4;
    const activeSidePresetId = detectCoversSidePreset(activeCoversLayout);
    const activeSidePresetDef = COVERS_SIDE_PRESETS.find((p) => p.id === activeSidePresetId);
    const sideCompanionIds =
      coversSpanWidth < 4 && activeSidePresetDef
        ? activeSidePresetDef.companions.map((c) => c.id)
        : [];
    const sectionDepth = sectionForCovers
      ? getSectionDepth(sectionForCovers, activeSite.sections || [])
      : -1;
    const isCardOptionDeck = Boolean(
      sectionForCovers &&
      (sectionDepth === 1 || (isFormaLayout && sectionDepth === 0)) &&
      (activeSite.sections || []).some((s) => s.parentId === sectionForCovers.id)
    );
    const activeDeckOptionIds = isCardOptionDeck
      ? selectedCardOptionIds.filter((id) =>
          (activeSite.sections || []).some((s) => s.id === id && s.parentId === sectionForCovers?.id)
        )
      : [];
    return (
      <OrbitCoversFloatingDeck
        site={activeSite}
        section={sectionForCovers}
        innerSize={innerSize}
        parentSize={parentSize}
        coversSpanWidth={coversSpanWidth}
        tracePosition={coversTracePosition}
        traceStyle={coversTraceStyle}
        diagramViewMode={diagramViewMode}
        onChangeDiagramViewMode={handleChangeDiagramViewMode}
        sideCompanionIds={sideCompanionIds}
        style={builderCardStyle(activeCoversLayout, 'covers')}
        optionMultiSelectMode={isCardOptionDeck}
        selectedOptionIds={activeDeckOptionIds}
        selectedResourceKey={selectedDiagramResourceKey}
        onSelectResourceKey={setSelectedDiagramResourceKey}
        onSelectMadre={() => setSelectedCardOptionIds([])}
        onToggleOption={toggleCardOptionFilter}
        onSelectSection={(targetId) => {
          setFolderOverviewMode(false);
          setSelectedCardOptionIds([]);
          setSelectedDiagramResourceKey(null);
          setSelectedPillKeys([targetId]);
          setActiveFolderPanels((prev) =>
            prev.length > 0 ? prev : ['howto', 'funzionamento', 'tasks', 'resources', 'notes']
          );
        }}
        onCycleSectionStatus={(targetSectionId, nextStatus) => {
          const labelMap: Record<ProgressVisualStatus, string> = {
            not_started: 'Non iniziato',
            in_progress: 'In corso',
            done: 'Finito',
          };
          persistSites(
            sites.map((s) =>
              s.id !== activeSite.id
                ? s
                : {
                    ...s,
                    updatedAt: new Date().toISOString(),
                    sections: (s.sections || []).map((secItem) =>
                      secItem.id === targetSectionId
                        ? { ...secItem, progressStatus: nextStatus }
                        : secItem
                    ),
                  }
            ),
            `Stato: ${labelMap[nextStatus]}`
          );
        }}
        onUpdateCoverImage={(target, dataUrl) => {
          persistSites(
            sites.map((s) => {
              if (s.id !== activeSite.id) return s;
              if (target.kind === 'site') return { ...s, coverImageUrl: dataUrl };
              return {
                ...s,
                sections: (s.sections || []).map((item) =>
                  item.id === target.sectionId ? { ...item, coverImageUrl: dataUrl } : item
                ),
              };
            }),
            'Copertina aggiornata'
          );
        }}
      />
    );
  };

  const renderOverviewFolderTagChips = (section: { id?: string; parentId?: string; title: string; color: string }) => {
    const ancestors = section.parentId
      ? getSectionAncestors({ id: section.id || '__tmp__', parentId: section.parentId }, activeSite?.sections)
      : [];
    const chip = (title: string, color: string, isRoot: boolean) => <span className={`tvw-overview-task-folder ${isRoot ? 'is-root-folder' : ''}`} style={{ '--folder-tag-accent': color } as React.CSSProperties}><span className="tvw-overview-task-folder-dot" style={{ background: color }} />{title}</span>;
    return <>{ancestors.map((anc, i) => <React.Fragment key={anc.id}>{chip(anc.title, anc.color, i === 0)}</React.Fragment>)}{chip(section.title, section.color, ancestors.length === 0)}</>;
  };
  const renderOverviewFolderTags = (section: { id?: string; parentId?: string; title: string; color: string }) => (
    <div className="tvw-overview-folder-tags">{renderOverviewFolderTagChips(section)}</div>
  );

  const handleSelectOverviewTab = (key: string) => {
    setFolderOverviewMode(false);
    setSelectedPillKeys((prev) => {
      const overviewOnly = prev.filter((k) => OVERVIEW_TOGGLE_KEYS.includes(k));
      const exists = overviewOnly.includes(key);
      return exists
        ? overviewOnly.filter((k) => k !== key)
        : [...overviewOnly, key];
    });
    if (key === AI_BRIDGE_PILL_KEY) {
      setAiBridgeOpen(true);
    }
  };

  type FolderPanel = 'notes' | 'howto' | 'funzionamento' | 'tasks' | 'resources' | 'repo' | 'website' | 'images';
  const [activeFolderPanels, setActiveFolderPanels] = useState<FolderPanel[]>([]);
  const [allOptionsExpanded, setAllOptionsExpanded] = useState(false);

  const toggleAllOptions = () => {
    if (!activeSite) return;
    const open = !allOptionsExpanded;
    setAllOptionsExpanded(open);
    const allWorkingsItemKeys = [
      ...getWorkingsItems(activeSite.workings).map((w) => `overview::${w.id}`),
      ...(activeSite.sections || []).flatMap((sec) =>
        getWorkingsItems(sec.workings).map((w) => `${sec.id}::${w.id}`)
      ),
    ];
    setCollapsedWorkingsItemIds(
      Object.fromEntries(allWorkingsItemKeys.map((k) => [k, !open]))
    );
    if (isOverviewSelected) {
      setSelectedPillKeys(open ? [...OVERVIEW_TOGGLE_KEYS] : []);
      setOvNotesOpen(open);
      setOverviewTasksOpen(open);
      setOverviewHowToOpen(open);
      setOverviewWorkingsOpen(open);
      setOvResourcesOpen(open);
      setOvReposOpen(open);
      setOvWebsitesOpen(open);
      setOvImagesOpen(open);
      setAiBridgeOpen(open);
    } else {
      const sections = activeSite.sections || [];
      const state = Object.fromEntries(sections.map((section) => [section.id, !open]));
      setActiveFolderPanels(['howto', 'funzionamento', 'tasks', 'resources', 'notes']);
      setCollapsedSectionIds(state);
      setCollapsedFolderWorkings(state);
      setCollapsedFolderTasks(state);
      setCollapsedFolderResources(state);
      setCollapsedSectionRepos(state);
      setCollapsedSectionWebsites(state);
      setSecNotesOpenMap(Object.fromEntries(sections.map((section) => [section.id, open])));
      setSecImagesOpenMap(Object.fromEntries(sections.map((section) => [section.id, open])));
      setSecHowToOpenMap(Object.fromEntries(sections.map((section) => [section.id, open])));
    }
  };

  const openFolderPanel = (panel: FolderPanel) => {
    setActiveFolderPanels((prev) => (prev.includes(panel) ? prev : [...prev, panel]));
  };

  const toggleFolderPanel = (panel: FolderPanel) => {
    setActiveFolderPanels((prev) =>
      prev.includes(panel) ? prev.filter((p) => p !== panel) : [...prev, panel]
    );
  };

  const activeFolderSummary = useMemo(() => {
    if (!activeSite || !isFolderSelected || folderOverviewMode || selectedPillKeys.length !== 1) return null;
    const sec = (activeSite.sections || []).find((s) =>
      selectedPillKeys.includes(s.id)
    );
    if (!sec) return null;
    const descendants = getDescendantSections(sec.id, activeSite.sections);
    const seenWeb = new Set<string>();
    const websites: TradingCompanionSite[] = [];
    const pushWeb = (w: TradingCompanionSite) => {
      const k = w.linkedSiteId
        ? `id:${w.linkedSiteId}`
        : `url:${(w.url || '')
            .trim()
            .toLowerCase()
            .replace(/^https?:\/\//, '')
            .replace(/^www\./, '')
            .replace(/\/+$/, '')}`;
      if (seenWeb.has(k)) return;
      seenWeb.add(k);
      websites.push(w);
    };
    for (const w of sec.websites || []) pushWeb(w);
    for (const t of sec.tasks || []) {
      for (const w of t.websites || []) pushWeb(w);
    }
    for (const c of activeSite.companions || []) {
      if (c.linkedSectionIds?.includes(sec.id)) pushWeb(c);
    }
    const seenImg = new Set<string>();
    let imagesCount = 0;
    const countImg = (img: { id?: string; url?: string }) => {
      const k = img.id || img.url;
      if (!k || seenImg.has(k)) return;
      seenImg.add(k);
      imagesCount += 1;
    };
    for (const img of sec.images || []) countImg(img);
    for (const t of sec.tasks || []) {
      for (const img of t.images || []) countImg(img);
    }
    return {
      section: sec,
      notesCount: (activeSite.notes || []).filter((n) => n.sectionId === sec.id || descendants.some((child) => child.id === n.sectionId)).length,
      howToCount: collectFolderHowTos(sec, activeSite.sections || [], activeSite.overviewHowTos || []).length,
      tasksCount: (sec.tasks || []).length + descendants.reduce((count, child) => count + (child.tasks || []).length, 0),
      repoCount: collectFolderRepositories(sec, activeSite.sections || [], activeSite.companions || []).length,
      websiteCount:
        websites.filter((w) => !isRepositoryCompanion(w)).length +
        descendants.reduce(
          (count, child) =>
            count +
            [
              ...(child.websites || []),
              ...(child.tasks || []).flatMap((task) => task.websites || []),
              ...(activeSite.companions || []).filter((c) => c.linkedSectionIds?.includes(child.id)),
            ].filter((w) => !isRepositoryCompanion(w)).length,
          0
        ),
      imagesCount: imagesCount + descendants.reduce((count, child) => count + (child.images || []).length + (child.tasks || []).reduce((total, task) => total + (task.images || []).length, 0), 0),
    };
  }, [activeSite, isFolderSelected, folderOverviewMode, selectedPillKeys]);

  // ── Create New Website or Project (opens full Creation Form) ──
  const handleOpenNewSiteInline = () => {
    setCreateFormState({
      mode: entryMode === 'project' ? 'project' : 'website',
      parentFolderId: null,
    });
  };

  const handleOpenNewProjectInline = () => {
    setCreateFormState({
      mode: 'project',
      parentFolderId: null,
    });
  };

  const handleSubmitCreateEntityForm = (payload: CreateEntityPayload) => {
    if (payload.mode === 'project' || payload.mode === 'website') {
      const isProject = payload.mode === 'project';
      const normalizedUrl = payload.url
        ? /^https?:\/\//i.test(payload.url)
          ? payload.url
          : `https://${payload.url}`
        : '';
      const finalName = payload.name || deriveSiteNameFromUrl(normalizedUrl);
      const short = finalName.split(/[·→\-]/)[0].trim() || finalName;
      const newId = `${isProject ? 'proj' : 'site'}-${Date.now()}`;
      const baseTagNames = isProject ? ['Project'] : ['AI Trading'];
      const mergedTagNames = Array.from(new Set([...baseTagNames, ...payload.tags.map((t) => t.name)]));
      const created: TradingVaultSite = hydrateTradingSite({
        id: newId,
        entryType: isProject ? 'project' : 'website',
        name: finalName,
        short,
        badge: short.slice(0, 2).toUpperCase(),
        url: normalizedUrl,
        status: 'IN USO',
        color: payload.color,
        ...(normalizeCardCount(payload.cardCount) ? { cardCount: normalizeCardCount(payload.cardCount) } : {}),
        tags: mergedTagNames,
        taskTags: payload.tags,
        howShort: payload.description,
        coverImageUrl: payload.coverImageUrl,
        coverSourceUrl: payload.coverSourceUrl,
        workings: payload.workings,
        sections: [],
        generalTasks: payload.tasks.filter((t) => !t.howToId),
        overviewHowToTasks: payload.tasks.filter((t) => Boolean(t.howToId)),
        overviewHowTos: payload.howTos,
        prompts: [],
        notes: payload.notes,
        gallery: payload.images,
        companions: payload.companions,
        aiBridge: createDefaultAiBridge(finalName),
      });
      const next = [...sites, created];
      persistSites(next, `${isProject ? 'Project' : 'Website'} "${finalName}" creato`);
      setCreateFormState(null);
      setSelectedSiteId(newId);
      setSelectedPillKeys(builderOverviewPills(created));
      return;
    }

    const targetSite = sites.find((s) => s.id === (payload.targetSiteId || activeSite?.id));
    if (!targetSite) {
      setCreateFormState(null);
      return;
    }
    const newSecId = `sec-${Date.now()}`;
    const parentSecForSlot = payload.parentFolderId
      ? (targetSite.sections || []).find((s) => s.id === payload.parentFolderId)
      : null;
    const parentCardMax = normalizeCardCount(
      parentSecForSlot ? parentSecForSlot.cardCount : targetSite.cardCount
    );
    const assignedCardSlot = parentCardMax
      ? normalizeCardSlot(payload.cardSlot, parentCardMax)
      : undefined;
    const secCardCount = normalizeCardCount(payload.cardCount);
    const newSec: TradingSectionItem = {
      id: newSecId,
      ...(payload.parentFolderId ? { parentId: payload.parentFolderId } : {}),
      title: payload.name,
      description: payload.description || undefined,
      color: payload.color,
      ...(secCardCount ? { cardCount: secCardCount } : {}),
      ...(assignedCardSlot ? { cardSlot: assignedCardSlot } : {}),
      coverImageUrl: payload.coverImageUrl,
      coverSourceUrl: payload.coverSourceUrl,
      ...(payload.workings ? { workings: payload.workings } : {}),
      tasks: payload.tasks,
      howTos: payload.howTos,
      images: payload.images,
      websites: payload.companions,
    };
    const sectionNotes: TradingNoteItem[] = payload.notes.map((n) => ({
      ...n,
      sectionId: newSecId,
    }));
    const existingTagMap = new Map<string, { name: string; color: string }>();
    (targetSite.taskTags || []).forEach((t) =>
      existingTagMap.set(t.name.trim().toLocaleLowerCase(), t)
    );
    payload.tags.forEach((t) => {
      const key = t.name.trim().toLocaleLowerCase();
      if (key && !existingTagMap.has(key)) existingTagMap.set(key, t);
    });
    const mergedTags = Array.from(
      new Set([...(targetSite.tags || []), ...payload.tags.map((t) => t.name)])
    );
    const nextSites = sites.map((s) =>
      s.id !== targetSite.id
        ? s
        : {
            ...s,
            tags: mergedTags,
            taskTags: [...existingTagMap.values()],
            notes: [...sectionNotes, ...(s.notes || [])],
            sections: [
              ...(s.sections || []).map((existing) =>
                assignedCardSlot &&
                (existing.parentId || null) === (payload.parentFolderId || null) &&
                existing.cardSlot === assignedCardSlot
                  ? { ...existing, cardSlot: undefined }
                  : existing
              ),
              newSec,
            ],
            builderLayouts: {
              ...(s.builderLayouts || {}),
              [newSecId]: DEFAULT_PROJECT_FOLDER_BUILDER_LAYOUT,
            },
          }
    );
    const createdParentSec = payload.parentFolderId
      ? (targetSite.sections || []).find((sec) => sec.id === payload.parentFolderId)
      : null;
    const createdDepth = createdParentSec
      ? Math.min(2, getSectionDepth(createdParentSec, targetSite.sections) + 1)
      : 0;
    const createdLabel = getSectionLevelLabel(createdDepth);
    persistSites(nextSites, `${createdLabel} "${payload.name}" creata`);
    setCreateFormState(null);
    setSelectedSiteId(targetSite.id);
    setSelectedPillKeys([newSecId]);
    setActiveFolderPanels(['howto', 'funzionamento', 'tasks', 'resources', 'notes']);
    setSecHowToOpenMap((prev) => ({ ...prev, [newSecId]: true }));
    setCollapsedFolderWorkings((prev) => ({ ...prev, [newSecId]: false }));
    setCollapsedFolderTasks((prev) => ({ ...prev, [newSecId]: false }));
    setExpandedLeftSiteIds({ [targetSite.id]: true });
    setCollapsedRailOpenSiteId(targetSite.id);
    if (createdParentSec) {
      const parentAncestors = getSectionAncestors(createdParentSec, targetSite.sections);
      const rootFolderId = parentAncestors[0]?.id || createdParentSec.id;
      setCollapsedLeftFolderIds((prev) => ({
        ...prev,
        [rootFolderId]: false,
        [createdParentSec.id]: false,
      }));
      setCollapsedRailOpenFolderId(rootFolderId);
      setCollapsedRailOpenSubfolderId(createdDepth >= 2 ? createdParentSec.id : null);
    } else {
      setCollapsedRailOpenFolderId(newSecId);
      setCollapsedRailOpenSubfolderId(null);
    }
  };

  const handleCreateNewSite = (e: React.FormEvent) => {
    e.preventDefault();
    const isProject = newEntryType === 'project';
    const rawUrl = newSiteUrl.trim();
    const rawName = newSiteName.trim();
    if (isProject) {
      if (!rawName) return;
    } else {
      if (!rawUrl) return;
    }
    const normalizedUrl = rawUrl
      ? /^https?:\/\//i.test(rawUrl)
        ? rawUrl
        : `https://${rawUrl}`
      : '';
    const name = rawName || deriveSiteNameFromUrl(normalizedUrl);
    const short = name.split(/[·→\-]/)[0].trim() || name;
    const badge =
      short
        .split(/\s+/)
        .map((w) => w[0] || '')
        .join('')
        .slice(0, 3)
        .toUpperCase() || (isProject ? 'PRJ' : 'AI');

    const created: TradingVaultSite = {
      id: `tv-${Date.now()}`,
      entryType: isProject ? 'project' : 'website',
      name,
      short,
      badge,
      url: normalizedUrl,
      color: TRADING_COLOR_SWATCHES[sites.length % TRADING_COLOR_SWATCHES.length],
      status: 'DA TESTARE',
      phase: '02 · Chart & Voce',
      folder: '',
      subfolder: '',
      tags: isProject ? ['Project', 'AI Trading'] : ['AI Trading'],
      howShort: '',
      howBullets: [],
      ourPlaybook: '',
      ourRule: '',
      prompts: [],
      checklist: [],
      sections: [],
      aiBridge: createDefaultAiBridge(short),
      notes: [],
      companions: [],
      gallery: [],
      flowIn: 'Contesto di mercato',
      flowOut: 'Output operativo',
      updatedAt: new Date().toISOString(),
    };

    persistSites([created, ...sites], isProject ? 'Progetto aggiunto' : 'Sito aggiunto');
    setSelectedSiteId(created.id);
    setExpandedLeftSiteIds((prev) => ({ ...prev, [created.id]: true }));
    setShowNewSiteBar(false);
    setNewSiteName('');
    setNewSiteUrl('');
  };

  const handleSelectLeftNode = (siteId: string, pillKey: string | null) => {
    setSelectedTagFilter(null);
    setTagQuickAddMode(null);
    requestAnimationFrame(() => { const pane = document.querySelector<HTMLElement>('.tvw-wb-pane'); if (pane) pane.scrollTop = 0; });
    const targetSite = sites.find((site) => site.id === siteId);
    const rawTargetSection = targetSite?.sections?.find((section) => section.id === pillKey);
    // When clicking a Card/Option (depth 2), stay on its Madre Card (depth 1) and filter to that Card/Option
    const isDepth2Option = Boolean(
      rawTargetSection &&
      targetSite &&
      getSectionDepth(rawTargetSection, targetSite.sections) === 2 &&
      rawTargetSection.parentId
    );
    const effectivePillKey = isDepth2Option && rawTargetSection?.parentId ? rawTargetSection.parentId : pillKey;
    const targetSection = targetSite?.sections?.find((section) => section.id === effectivePillKey);
    if (isDepth2Option && rawTargetSection) {
      const alreadyOnSameCard =
        activeSite?.id === siteId &&
        selectedHeaderSection?.id === rawTargetSection.parentId &&
        !isOverviewSelected;
      if (alreadyOnSameCard) {
        toggleCardOptionFilter(rawTargetSection.id);
        return;
      }
      setSelectedCardOptionIds([rawTargetSection.id]);
    } else {
      setSelectedCardOptionIds([]);
    }
    if (!effectivePillKey) {
      setCollapsedLeftFolderIds((prev) => ({
        ...prev,
        ...Object.fromEntries((targetSite?.sections || []).map((section) => [section.id, true])),
      }));
    } else if (targetSection && targetSite) {
      const ancestors = getSectionAncestors(targetSection, targetSite.sections);
      if (ancestors.length > 0) {
        setCollapsedLeftFolderIds((prev) => ({
          ...prev,
          ...Object.fromEntries(ancestors.map((a) => [a.id, false])),
        }));
      }
    }
    setFolderOverviewMode(false);
    const targetAncestors = targetSection && targetSite
      ? getSectionAncestors(targetSection, targetSite.sections)
      : [];
    const targetRootId = targetAncestors[0]?.id || targetSection?.id || null;
    const targetCardId = targetAncestors.length >= 2
      ? targetAncestors[1].id
      : targetAncestors.length === 1
        ? targetSection?.id || null
        : null;
    setExpandedHeaderFolderId(targetRootId);
    const defaultPills = builderOverviewPills(targetSite);
    const selectedFolder = targetSite?.sections?.some((sec) => sec.id === effectivePillKey);
    setActiveFolderPanels(selectedFolder ? ['howto', 'funzionamento', 'tasks', 'resources', 'notes'] : []);
    if (selectedFolder && effectivePillKey) {
      if (targetSite) applyResourceDefaults(targetSite, effectivePillKey);
      setSecNotesOpenMap((prev) => ({ ...prev, [effectivePillKey]: true }));
      setSecHowToOpenMap((prev) => ({ ...prev, [effectivePillKey]: true }));
      setCollapsedFolderWorkings((prev) => ({ ...prev, [effectivePillKey]: false }));
      setCollapsedFolderTasks((prev) => ({ ...prev, [effectivePillKey]: false }));
    }
    setExpandedLeftSiteIds({ [siteId]: true });
    setCollapsedRailOpenSiteId(siteId);
    setCollapsedRailOpenFolderId(targetRootId);
    setCollapsedRailOpenSubfolderId(targetCardId);
    if (
      effectivePillKey &&
      effectivePillKey !== WEBSITES_PILL_KEY &&
      effectivePillKey !== REPOS_PILL_KEY &&
      effectivePillKey !== IMAGES_PILL_KEY &&
      effectivePillKey !== TASKS_PILL_KEY &&
      effectivePillKey !== HOWTO_PILL_KEY &&
      effectivePillKey !== FUNZIONAMENTO_PILL_KEY &&
      effectivePillKey !== RESOURCES_PILL_KEY &&
      effectivePillKey !== AI_BRIDGE_PILL_KEY
    ) {
      setCollapsedSectionIds((prev) => ({ ...prev, [effectivePillKey]: false }));
    }
    if (activeSite?.id !== siteId) {
      pendingSitePillRef.current = effectivePillKey ? [effectivePillKey] : defaultPills;
      setSelectedSiteId(siteId);
    } else {
      setSelectedPillKeys(effectivePillKey ? [effectivePillKey] : defaultPills);
      if (!effectivePillKey) {
        if (targetSite) applyResourceDefaults(targetSite);
        setOvNotesOpen(true);
        setOverviewTasksOpen(true);
      }
    }
  };

  const handleOpenNewFolderForSite = (
    siteId: string,
    parentId: string | null = null,
    initialCardSlot: number | null = null
  ) => {
    const targetSite = sites.find((s) => s.id === siteId);
    const parentSec = parentId
      ? (targetSite?.sections || []).find((sec) => sec.id === parentId)
      : null;
    const parentDepth = parentSec ? getSectionDepth(parentSec, targetSite?.sections) : -1;
    setCreateFormState({
      mode: parentDepth >= 1 ? 'subsubfolder' : parentId ? 'subfolder' : 'folder',
      targetSiteId: siteId,
      parentFolderId: parentId,
      initialCardSlot,
    });
  };

  const handleUpdateSiteCardCount = (rawValue: string) => {
    const nextCount = normalizeCardCount(rawValue);
    updateActiveSite(
      (s) => ({
        ...s,
        cardCount: nextCount,
        sections: (s.sections || []).map((sec) =>
          !sec.parentId && sec.cardSlot && (!nextCount || sec.cardSlot > nextCount)
            ? { ...sec, cardSlot: undefined }
            : sec
        ),
      }),
      nextCount ? `Impostate ${nextCount} card` : 'Numero card rimosso'
    );
  };

  const handleUpdateSectionCardCount = (sectionId: string, rawValue: string) => {
    const nextCount = normalizeCardCount(rawValue);
    updateActiveSite(
      (s) => ({
        ...s,
        sections: (s.sections || []).map((sec) => {
          if (sec.id === sectionId) {
            return { ...sec, cardCount: nextCount };
          }
          if (sec.parentId === sectionId && sec.cardSlot && (!nextCount || sec.cardSlot > nextCount)) {
            return { ...sec, cardSlot: undefined };
          }
          return sec;
        }),
      }),
      nextCount ? `Impostate ${nextCount} card` : 'Numero card rimosso'
    );
  };

  const handleAssignSectionCardSlot = (sectionId: string, slot: number | null) => {
    updateActiveSite((s) => {
      const target = (s.sections || []).find((sec) => sec.id === sectionId);
      if (!target) return s;
      const parentId = target.parentId || null;
      const parentSec = parentId ? (s.sections || []).find((sec) => sec.id === parentId) : null;
      const maxCount = normalizeCardCount(parentSec ? parentSec.cardCount : s.cardCount);
      const nextSlot = slot && maxCount ? normalizeCardSlot(slot, maxCount) : undefined;
      return {
        ...s,
        sections: (s.sections || []).map((sec) => {
          if (sec.id === sectionId) {
            return { ...sec, cardSlot: nextSlot };
          }
          if (nextSlot && (sec.parentId || null) === parentId && sec.cardSlot === nextSlot) {
            return { ...sec, cardSlot: undefined };
          }
          return sec;
        }),
      };
    }, slot ? `Confermata come Card ${slot}` : 'Assegnazione Card rimossa');
  };

  const handleMoveSectionParent = (sectionId: string, nextParentId: string | null) => {
    updateActiveSite((s) => {
      const target = (s.sections || []).find((sec) => sec.id === sectionId);
      if (!target) return s;
      const cleanParentId = nextParentId && nextParentId !== sectionId ? nextParentId : undefined;
      if (cleanParentId) {
        const descendants = getDescendantSections(sectionId, s.sections);
        if (descendants.some((d) => d.id === cleanParentId)) return s;
        const nextParentSec = (s.sections || []).find((sec) => sec.id === cleanParentId);
        const nextParentDepth = nextParentSec ? getSectionDepth(nextParentSec, s.sections) : 0;
        const maxDescendantOffset = descendants.reduce(
          (max, d) =>
            Math.max(
              max,
              getSectionDepth(d, s.sections) - getSectionDepth(target, s.sections)
            ),
          0
        );
        if (nextParentDepth + 1 + maxDescendantOffset > 2) return s;
      }
      return {
        ...s,
        sections: (s.sections || []).map((sec) =>
          sec.id === sectionId
            ? { ...sec, parentId: cleanParentId, cardSlot: undefined }
            : sec
        ),
      };
    }, nextParentId ? 'Livello aggiornato' : 'Spostata come Sezione principale');
    if (nextParentId) {
      setCollapsedLeftFolderIds((prev) => ({ ...prev, [nextParentId]: false }));
    }
  };

  // ── Section / Subfolder CRUD ──
  const handleAddSection = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newSectionTitle.trim();
    if (!title || !activeSite) return;
    const parentId = newSectionParentId || undefined;
    const newSec: TradingSectionItem = {
      id: `sec-${Date.now()}`,
      ...(parentId ? { parentId } : {}),
      title: title.toUpperCase(),
      description: newSectionDesc.trim(),
      color: newSectionColor,
      tasks: [],
      howTos: [],
      images: [],
      websites: [],
    };
    updateActiveSite(
      (site) => ({
        ...site,
        sections: [...(site.sections || []), newSec],
      }),
      parentId ? 'Sotto-cartella creata' : 'Cartella creata'
    );
    if (parentId) {
      setCollapsedLeftFolderIds((prev) => ({ ...prev, [parentId]: false }));
    }
    setCollapsedSectionIds((prev) => ({ ...prev, [newSec.id]: false }));
    setSelectedPillKeys([newSec.id]);
    setNewSectionTitle('');
    setNewSectionDesc('');
    setNewSectionParentId(null);
    setNewSectionColor(
      TRADING_COLOR_SWATCHES[((activeSite.sections || []).length + 1) % TRADING_COLOR_SWATCHES.length]
    );
    setShowNewSectionBar(false);
  };

  const handleUpdateSectionField = (
    sectionId: string,
    field: 'title' | 'description' | 'color',
    value: string
  ) => {
    updateActiveSite((site) => ({
      ...site,
      sections: (site.sections || []).map((sec) =>
        sec.id === sectionId ? { ...sec, [field]: value } : sec
      ),
    }));
  };

  const handleDeleteSection = (sectionId: string) => {
    const targetSiteId = activeSite?.id;
    const targetSec = (activeSite?.sections || []).find((sec) => sec.id === sectionId);
    const targetDepth = getSectionDepth(targetSec, activeSite?.sections);
    const targetLabel = getSectionLevelLabel(targetDepth);
    const wasSelected = selectedPillKeys.includes(sectionId);
    updateActiveSite(
      (site) => ({
        ...site,
        sections: (site.sections || [])
          .filter((sec) => sec.id !== sectionId)
          .map((sec) =>
            sec.parentId === sectionId
              ? { ...sec, parentId: targetSec?.parentId || undefined }
              : sec
          ),
      }),
      `${targetLabel} eliminata`
    );
    setConfirmDeleteSectionId(null);
    if (wasSelected && targetSiteId) {
      handleSelectLeftNode(targetSiteId, targetSec?.parentId || null);
    }
  };

  const moveSiblingFolder = (siteId: string, sectionId: string, direction: -1 | 1) => {
    if (activeSite?.id !== siteId) return;
    updateActiveSite((site) => {
      const sections = [...(site.sections || [])];
      const current = sections.find((section) => section.id === sectionId);
      if (!current) return site;
      const siblingIds = sections.filter((section) => (section.parentId || null) === (current.parentId || null)).map((section) => section.id);
      const index = siblingIds.indexOf(sectionId);
      const adjacentId = siblingIds[index + direction];
      if (!adjacentId) return site;
      const from = sections.findIndex((section) => section.id === sectionId);
      const to = sections.findIndex((section) => section.id === adjacentId);
      [sections[from], sections[to]] = [sections[to], sections[from]];
      return { ...site, sections };
    }, 'Ordine cartelle aggiornato');
  };

  const moveSelectedEntry = (direction: -1 | 1) => {
    if (!activeSite || (activeSite.entryType || 'website') !== entryMode) return;
    const siblings = sites.filter((site) => (site.entryType || 'website') === entryMode);
    const index = siblings.findIndex((site) => site.id === activeSite.id);
    const adjacent = siblings[index + direction];
    if (index < 0 || !adjacent) return;
    const next = [...sites];
    const from = next.findIndex((site) => site.id === activeSite.id);
    const to = next.findIndex((site) => site.id === adjacent.id);
    [next[from], next[to]] = [next[to], next[from]];
    persistSites(next, 'Ordine aggiornato');
    setSearchQuery('');
  };

  // ── Task / Step CRUD inside a Section (optionally bound to a specific Come Usarlo) ──
  const handleAddTask = (
    e: React.FormEvent,
    sectionId: string,
    explicitHowToId?: string
  ) => {
    e.preventDefault();
    const isHowToForm = explicitHowToId !== undefined;
    const text = (isHowToForm ? newHowToTaskText : newTaskText).trim();
    if (!text) return;
    const resolvedHowToId = (isHowToForm ? explicitHowToId : newTaskHowToId).trim();
    const createdTask: TradingChecklistItem = {
      id: `task-${Date.now()}`,
      text,
      ...(newTaskTag.trim() ? { tag: newTaskTag.trim(), tagColor: newTaskTagColor } : {}),
      done: false,
      ...(resolvedHowToId ? { howToId: resolvedHowToId } : {}),
      substeps: [],
      images: [],
      websites: [],
    };
    updateActiveSite(
      (site) => saveTaskTag({
        ...site,
        ...(sectionId === '__overview__' ? { overviewHowToTasks: [...(site.overviewHowToTasks || []), createdTask] } : {}),
        sections: (site.sections || []).map((sec) =>
          sec.id === sectionId
            ? { ...sec, tasks: [...(sec.tasks || []), createdTask] }
            : sec
        ),
      }, createdTask.tag || '', newTaskTagColor),
      resolvedHowToId ? 'Task aggiunta al Come Usarlo' : 'Task aggiunta'
    );
    if (isHowToForm) {
      setNewHowToTaskText('');
      setNewTaskTag('');
      setNewTaskTagColor('#A3FF12');
      setAddingTaskForHowToKey(null);
      if (resolvedHowToId) {
        setExpandedHowToIds((prev) => ({ ...prev, [resolvedHowToId]: true }));
      }
    } else {
      setNewTaskText('');
      setNewTaskTag('');
      setNewTaskTagColor('#A3FF12');
      setNewTaskHowToId('');
      setAddingTaskForSectionId(null);
    }
  };

  const handleAssignTaskToHowTo = (
    sectionId: string,
    taskId: string,
    howToId: string
  ) => {
    const clean = howToId.trim();
    updateActiveSite(
      (site) =>
        updateTasksInScope(site, sectionId, (tasks) =>
          tasks.map((t) =>
            t.id === taskId ? { ...t, howToId: clean || undefined } : t
          )
        ),
      clean ? 'Task collegata al Come Usarlo' : 'Task spostata in Generali'
    );
    if (clean) {
      setExpandedHowToIds((prev) => ({ ...prev, [clean]: true }));
    }
  };

  const handleToggleTaskDone = (sectionId: string, taskId: string) => {
    updateActiveSite((site) =>
      updateTasksInScope(site, sectionId, (tasks) =>
        tasks.map((t) => {
          if (t.id !== taskId) return t;
          const nextDone = !t.done;
          return {
            ...t,
            done: nextDone,
            substeps: (t.substeps || []).map((sb) => ({ ...sb, done: nextDone })),
          };
        })
      )
    );
  };

  const handleEditTaskText = (sectionId: string, taskId: string, text: string) => {
    updateActiveSite((site) =>
      updateTasksInScope(site, sectionId, (tasks) =>
        tasks.map((t) => (t.id === taskId ? { ...t, text } : t))
      )
    );
  };

  const handleEditTaskTag = (sectionId: string, taskId: string, tag: string, color?: string, save = false) => {
    updateActiveSite((site) => {
      const updated = updateTasksInScope(site, sectionId, (tasks) =>
        tasks.map((task) =>
          task.id === taskId ? { ...task, tag, ...(color ? { tagColor: color } : {}) } : task
        )
      );
      const existingTaskColor =
        sectionId === GENERAL_SECTION_ID
          ? (site.generalTasks || []).find((task) => task.id === taskId)?.tagColor
          : site.sections.find((sec) => sec.id === sectionId)?.tasks.find((task) => task.id === taskId)?.tagColor;
      return {
        ...updated,
        ...(save && tag.trim()
          ? { taskTags: saveTaskTag(site, tag, color || existingTaskColor || '#A3FF12').taskTags }
          : {}),
      };
    });
  };

  const handleDeleteTask = (sectionId: string, taskId: string) => {
    updateActiveSite(
      (site) =>
        updateTasksInScope(site, sectionId, (tasks) =>
          tasks.filter((t) => t.id !== taskId)
        ),
      'Step eliminato'
    );
  };

  // ── Per-Section "Come Usarlo" / Multi-Step Quick Actions CRUD ──
  const handleAddHowTo = (e: React.FormEvent, sectionId: string) => {
    e.preventDefault();
    if (!activeSite) return;
    const title = newHowToTitle.trim();
    if (!title) return;
    const tagClean = newHowToTag.trim();
    const item: TradingSectionHowToItem = {
      id: `howto-${Date.now()}`,
      title,
      command: newHowToCommand.trim() || undefined,
      detail: newHowToDetail.trim() || undefined,
      ...(tagClean ? { tag: tagClean, tagColor: newHowToTagColor } : {}),
      steps: [],
    };
    updateActiveSite(
      (site) => saveTaskTag({
        ...site,
        sections: (site.sections || []).map((sec) =>
          sec.id === sectionId
            ? { ...sec, howTos: [...(sec.howTos || []), item] }
            : sec
        ),
      }, tagClean, newHowToTagColor),
      'Azione aggiunta'
    );
    setNewHowToTitle('');
    setNewHowToCommand('');
    setNewHowToDetail('');
    setNewHowToTag('');
    setNewHowToTagColor('#A3FF12');
    setAddingHowToForSectionId(null);
  };

  const handleAddOverviewHowTo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSite) return;
    const title = newHowToTitle.trim();
    if (!title) return;
    const validTargets = overviewHowToTargetIds.filter((id) =>
      activeSite.sections.some((sec) => sec.id === id)
    );
    const fallbackTarget =
      validTargets.length === 0 &&
      overviewHowToSectionId &&
      activeSite.sections.some((sec) => sec.id === overviewHowToSectionId)
        ? [overviewHowToSectionId]
        : validTargets;

    if (fallbackTarget.length === 1) {
      handleAddHowTo(e, fallbackTarget[0]);
      setOverviewHowToTargetIds([]);
      setOverviewHowToSectionId('');
      setOverviewHowToAdding(false);
      return;
    }

    const tagClean = newHowToTag.trim();
    const created: TradingSectionHowToItem = {
      id: `howto-${Date.now()}`,
      title,
      command: newHowToCommand.trim() || undefined,
      detail: newHowToDetail.trim() || undefined,
      ...(tagClean ? { tag: tagClean, tagColor: newHowToTagColor } : {}),
      ...(fallbackTarget.length > 0 ? { linkedSectionIds: fallbackTarget } : {}),
      steps: [],
    };
    updateActiveSite(
      (site) =>
        saveTaskTag(
          {
            ...site,
            overviewHowTos: [...(site.overviewHowTos || []), created],
          },
          tagClean,
          newHowToTagColor
        ),
      fallbackTarget.length > 1
        ? `Come usarlo condiviso su ${fallbackTarget.length} sezioni`
        : 'Come usarlo aggiunto'
    );
    setNewHowToTitle('');
    setNewHowToCommand('');
    setNewHowToDetail('');
    setNewHowToTag('');
    setNewHowToTagColor('#A3FF12');
    setOverviewHowToTargetIds([]);
    setOverviewHowToSectionId('');
    setOverviewHowToAdding(false);
  };

  const handleAddOverviewHowToStep = (
    e: React.FormEvent,
    howToId: string,
    stepSectionId?: string
  ) => {
    e.preventDefault();
    const text = newHowToStepText.trim();
    if (!text) return;
    const scopedSecId = (stepSectionId ?? newHowToStepSectionId).trim() || undefined;
    updateActiveSite(
      (site) => ({
        ...site,
        overviewHowTos: (site.overviewHowTos || []).map((item) =>
          item.id === howToId
            ? {
                ...item,
                done: false,
                steps: [
                  ...(item.steps || []),
                  {
                    id: `step-${Date.now()}`,
                    text,
                    command: newHowToStepCmd.trim() || undefined,
                    ...(scopedSecId ? { sectionId: scopedSecId } : {}),
                  },
                ],
              }
            : item
        ),
      }),
      'Passaggio aggiunto'
    );
    setNewHowToStepText('');
    setNewHowToStepCmd('');
    setNewHowToStepSectionId('');
    setAddingStepForHowToKey(null);
    setExpandedHowToIds((prev) => ({ ...prev, [howToId]: true }));
  };

  const handleEditHowTo = (
    sectionId: string,
    howToId: string,
    field: 'title' | 'command' | 'detail',
    value: string
  ) => {
    if (sectionId === '__overview__') {
      updateActiveSite((site) => ({ ...site,
        overviewHowTos: (site.overviewHowTos || []).map((item) => item.id === howToId ? { ...item, [field]: value } : item),
      }));
      return;
    }
    updateActiveSite((site) => ({
      ...site,
      sections: (site.sections || []).map((sec) =>
        sec.id === sectionId
          ? {
              ...sec,
              howTos: (sec.howTos || []).map((h) =>
                h.id === howToId ? { ...h, [field]: value } : h
              ),
            }
          : sec
      ),
    }));
  };

  const handleDeleteHowTo = (sectionId: string, howToId: string) => {
    if (sectionId === '__overview__') {
      updateActiveSite(
        (site) => ({
          ...site,
          overviewHowTos: (site.overviewHowTos || []).filter((h) => h.id !== howToId),
          overviewHowToTasks: (site.overviewHowToTasks || []).map((t) =>
            t.howToId === howToId ? { ...t, howToId: undefined } : t
          ),
          sections: (site.sections || []).map((sec) => ({
            ...sec,
            tasks: (sec.tasks || []).map((t) =>
              t.howToId === howToId ? { ...t, howToId: undefined } : t
            ),
          })),
        }),
        'Come usarlo eliminato'
      );
      return;
    }
    updateActiveSite(
      (site) => ({
        ...site,
        sections: (site.sections || []).map((sec) =>
          sec.id === sectionId
            ? {
                ...sec,
                howTos: (sec.howTos || []).filter((h) => h.id !== howToId),
                tasks: (sec.tasks || []).map((t) =>
                  t.howToId === howToId ? { ...t, howToId: undefined } : t
                ),
              }
            : sec
        ),
      }),
      'Azione rimossa'
    );
  };

  const handleAddHowToStep = (
    e: React.FormEvent,
    sectionId: string,
    howToId: string,
    stepSectionId?: string
  ) => {
    if (sectionId === '__overview__') {
      handleAddOverviewHowToStep(e, howToId, stepSectionId);
      return;
    }
    e.preventDefault();
    const text = newHowToStepText.trim();
    if (!text) return;
    const cmd = newHowToStepCmd.trim() || undefined;
    const scopedSecId = (stepSectionId ?? newHowToStepSectionId).trim() || undefined;
    updateActiveSite(
      (site) => ({
        ...site,
        sections: (site.sections || []).map((sec) =>
          sec.id === sectionId
            ? {
                ...sec,
                howTos: (sec.howTos || []).map((h) =>
                  h.id === howToId
                    ? {
                        ...h,
                        done: false,
                        steps: [
                          ...(h.steps || []),
                          {
                            id: `hstep-${Date.now()}`,
                            text,
                            command: cmd,
                            ...(scopedSecId ? { sectionId: scopedSecId } : {}),
                          },
                        ],
                      }
                    : h
                ),
              }
            : sec
        ),
      }),
      'Passaggio aggiunto'
    );
    setNewHowToStepText('');
    setNewHowToStepCmd('');
    setNewHowToStepSectionId('');
    setAddingStepForHowToKey(null);
    setExpandedHowToIds((prev) => ({ ...prev, [howToId]: true }));
  };

  const handleEditHowToStep = (
    sectionId: string,
    howToId: string,
    stepId: string,
    field: 'text' | 'command',
    value: string
  ) => {
    if (sectionId === '__overview__') {
      updateActiveSite((site) => ({ ...site,
        overviewHowTos: (site.overviewHowTos || []).map((item) => item.id === howToId
          ? { ...item, steps: (item.steps || []).map((step) => step.id === stepId ? { ...step, [field]: value } : step) }
          : item),
      }));
      return;
    }
    updateActiveSite((site) => ({
      ...site,
      sections: (site.sections || []).map((sec) =>
        sec.id === sectionId
          ? {
              ...sec,
              howTos: (sec.howTos || []).map((h) =>
                h.id === howToId
                  ? {
                      ...h,
                      steps: (h.steps || []).map((st) =>
                        st.id === stepId ? { ...st, [field]: value } : st
                      ),
                    }
                  : h
              ),
            }
          : sec
      ),
    }));
  };

  const allSiteTasks = useMemo(() => {
    if (!activeSite) return [] as TradingChecklistItem[];
    return [
      ...(activeSite.generalTasks || []),
      ...(activeSite.overviewHowToTasks || []),
      ...(activeSite.sections || []).flatMap((sec) => sec.tasks || []),
    ];
  }, [activeSite]);

  const isHowToItemDone = (
    item: TradingSectionHowToItem,
    howToTasks: TradingChecklistItem[]
  ) => {
    const steps = item.steps || [];
    const hasSteps = steps.length > 0;
    const hasTasks = howToTasks.length > 0;
    const allChildrenDone =
      (hasSteps || hasTasks) &&
      (!hasSteps || steps.every((s) => Boolean(s.done))) &&
      (!hasTasks || howToTasks.every((t) => t.done));
    return Boolean(item.done) || allChildrenDone;
  };

  const isWorkingsSourceDone = (src: TradingCompanionSite) => {
    const linked = allSiteTasks.filter((t) => t.sourceId === src.id);
    return Boolean(src.done) || (linked.length > 0 && linked.every((t) => t.done));
  };

  const isWorkingsItemDone = (wItem: TradingWorkingsItem) => {
    const sources = wItem.sources || [];
    const directTasks = allSiteTasks.filter((t) => t.sourceId === wItem.id);
    const allSourcesDone =
      sources.length > 0 && sources.every((src) => isWorkingsSourceDone(src));
    const directTasksDone =
      directTasks.length > 0 && directTasks.every((t) => t.done);
    const autoDone =
      sources.length > 0
        ? allSourcesDone && (directTasks.length === 0 || directTasksDone)
        : directTasksDone;
    return Boolean(wItem.done) || autoDone;
  };

  const handleToggleHowToDone = (
    sectionId: string,
    howToId: string,
    currentlyDone: boolean
  ) => {
    const nextDone = !currentlyDone;
    if (sectionId === '__overview__') {
      updateActiveSite(
        (site) => ({
          ...site,
          overviewHowTos: (site.overviewHowTos || []).map((item) =>
            item.id === howToId
              ? {
                  ...item,
                  done: nextDone,
                  steps: (item.steps || []).map((step) => ({ ...step, done: nextDone })),
                }
              : item
          ),
          overviewHowToTasks: !nextDone
            ? (site.overviewHowToTasks || []).map((t) =>
                t.howToId === howToId
                  ? { ...t, done: false, substeps: (t.substeps || []).map((sb) => ({ ...sb, done: false })) }
                  : t
              )
            : site.overviewHowToTasks,
        }),
        nextDone ? 'Come usarlo completato' : 'Come usarlo riaperto'
      );
      return;
    }
    updateActiveSite(
      (site) => ({
        ...site,
        sections: (site.sections || []).map((sec) =>
          sec.id === sectionId
            ? {
                ...sec,
                howTos: (sec.howTos || []).map((h) =>
                  h.id === howToId
                    ? {
                        ...h,
                        done: nextDone,
                        steps: (h.steps || []).map((st) => ({ ...st, done: nextDone })),
                      }
                    : h
                ),
                tasks: !nextDone
                  ? (sec.tasks || []).map((t) =>
                      t.howToId === howToId
                        ? { ...t, done: false, substeps: (t.substeps || []).map((sb) => ({ ...sb, done: false })) }
                        : t
                    )
                  : sec.tasks,
              }
            : sec
        ),
      }),
      nextDone ? 'Come usarlo completato' : 'Come usarlo riaperto'
    );
  };

  const handleToggleHowToStepDone = (
    sectionId: string,
    howToId: string,
    stepId: string
  ) => {
    if (sectionId === '__overview__') {
      updateActiveSite(
        (site) => {
          const linkedTasks = (site.overviewHowToTasks || []).filter(
            (t) => t.howToId === howToId
          );
          const allTasksDone =
            linkedTasks.length === 0 || linkedTasks.every((t) => t.done);
          return {
            ...site,
            overviewHowTos: (site.overviewHowTos || []).map((item) => {
              if (item.id !== howToId) return item;
              const nextSteps = (item.steps || []).map((step) =>
                step.id === stepId ? { ...step, done: !step.done } : step
              );
              const allStepsDone =
                nextSteps.length > 0 && nextSteps.every((step) => Boolean(step.done));
              return {
                ...item,
                steps: nextSteps,
                done: allStepsDone && allTasksDone,
              };
            }),
          };
        },
        'Passaggio aggiornato'
      );
      return;
    }
    updateActiveSite(
      (site) => ({
        ...site,
        sections: (site.sections || []).map((sec) => {
          if (sec.id !== sectionId) return sec;
          const linkedTasks = (sec.tasks || []).filter((t) => t.howToId === howToId);
          const allTasksDone =
            linkedTasks.length === 0 || linkedTasks.every((t) => t.done);
          return {
            ...sec,
            howTos: (sec.howTos || []).map((h) => {
              if (h.id !== howToId) return h;
              const nextSteps = (h.steps || []).map((st) =>
                st.id === stepId ? { ...st, done: !st.done } : st
              );
              const allStepsDone =
                nextSteps.length > 0 && nextSteps.every((st) => Boolean(st.done));
              return {
                ...h,
                steps: nextSteps,
                done: allStepsDone && allTasksDone,
              };
            }),
          };
        }),
      }),
      'Passaggio aggiornato'
    );
  };

  const handleDeleteHowToStep = (
    sectionId: string,
    howToId: string,
    stepId: string
  ) => {
    if (sectionId === '__overview__') {
      updateActiveSite(
        (site) => ({
          ...site,
          overviewHowTos: (site.overviewHowTos || []).map((h) =>
            h.id === howToId
              ? {
                  ...h,
                  steps: (h.steps || []).filter((st) => st.id !== stepId),
                }
              : h
          ),
        }),
        'Passaggio rimosso'
      );
      return;
    }
    updateActiveSite(
      (site) => ({
        ...site,
        sections: (site.sections || []).map((sec) =>
          sec.id === sectionId
            ? {
                ...sec,
                howTos: (sec.howTos || []).map((h) =>
                  h.id === howToId
                    ? {
                        ...h,
                        steps: (h.steps || []).filter((st) => st.id !== stepId),
                      }
                    : h
                ),
              }
            : sec
        ),
      }),
      'Passaggio rimosso'
    );
  };

  // ── Multi-section linking & Duplicate merging for shared "Come usarlo" (Option A) ──
  const allSiteHowToRecords = useMemo(() => {
    if (!activeSite) return [] as Array<{
      item: TradingSectionHowToItem;
      ownerScopeId: string;
      linkedSectionIds: string[];
    }>;
    const sections = activeSite.sections || [];
    const seen = new Set<string>();
    const out: Array<{
      item: TradingSectionHowToItem;
      ownerScopeId: string;
      linkedSectionIds: string[];
    }> = [];
    for (const item of activeSite.overviewHowTos || []) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      out.push({
        item,
        ownerScopeId: '__overview__',
        linkedSectionIds: getHowToLinkedSectionIds(item, '__overview__', sections),
      });
    }
    for (const sec of sections) {
      for (const item of sec.howTos || []) {
        if (seen.has(item.id)) continue;
        seen.add(item.id);
        out.push({
          item,
          ownerScopeId: sec.id,
          linkedSectionIds: getHowToLinkedSectionIds(item, sec.id, sections),
        });
      }
    }
    return out;
  }, [activeSite]);

  const howToDuplicateGroups = useMemo(() => {
    const byKey = new Map<
      string,
      Array<{ item: TradingSectionHowToItem; ownerScopeId: string; linkedSectionIds: string[] }>
    >();
    for (const rec of allSiteHowToRecords) {
      const key = normalizeHowToMergeKey(rec.item);
      if (!key) continue;
      const list = byKey.get(key) || [];
      list.push(rec);
      byKey.set(key, list);
    }
    return Array.from(byKey.values()).filter((group) => group.length >= 2);
  }, [allSiteHowToRecords]);

  const duplicateHowToExtraCount = useMemo(
    () => howToDuplicateGroups.reduce((sum, g) => sum + (g.length - 1), 0),
    [howToDuplicateGroups]
  );

  const handleToggleHowToLinkedSection = (
    ownerScopeId: string,
    howToId: string,
    targetSectionId: string
  ) => {
    updateActiveSite((site) => {
      const sections = site.sections || [];
      let sourceItem: TradingSectionHowToItem | undefined;
      if (ownerScopeId === '__overview__') {
        sourceItem = (site.overviewHowTos || []).find((h) => h.id === howToId);
      } else {
        sourceItem = sections
          .find((s) => s.id === ownerScopeId)
          ?.howTos?.find((h) => h.id === howToId);
      }
      if (!sourceItem) return site;

      const currentLinked = getHowToLinkedSectionIds(sourceItem, ownerScopeId, sections);
      const exists = currentLinked.includes(targetSectionId);
      const nextLinked = exists
        ? currentLinked.filter((id) => id !== targetSectionId)
        : [...currentLinked, targetSectionId];

      // Shared cards (0 or 2+ linked sections, or owner changed) live once in overviewHowTos
      const shouldLiveInOverview =
        ownerScopeId === '__overview__' ||
        nextLinked.length !== 1 ||
        nextLinked[0] !== ownerScopeId;

      if (shouldLiveInOverview) {
        const updatedItem: TradingSectionHowToItem = {
          ...sourceItem,
          linkedSectionIds: nextLinked.length > 0 ? nextLinked : undefined,
        };
        const nextOverviewHowTos =
          ownerScopeId === '__overview__'
            ? (site.overviewHowTos || []).map((h) => (h.id === howToId ? updatedItem : h))
            : [...(site.overviewHowTos || []).filter((h) => h.id !== howToId), updatedItem];
        const nextSections =
          ownerScopeId === '__overview__'
            ? sections
            : sections.map((sec) =>
                sec.id === ownerScopeId
                  ? { ...sec, howTos: (sec.howTos || []).filter((h) => h.id !== howToId) }
                  : sec
              );
        return {
          ...site,
          overviewHowTos: nextOverviewHowTos,
          sections: nextSections,
        };
      }

      return {
        ...site,
        sections: sections.map((sec) =>
          sec.id === ownerScopeId
            ? {
                ...sec,
                howTos: (sec.howTos || []).map((h) =>
                  h.id === howToId
                    ? { ...h, linkedSectionIds: nextLinked.length > 1 ? nextLinked : undefined }
                    : h
                ),
              }
            : sec
        ),
      };
    }, 'Collegamenti Come usarlo aggiornati');
  };

  const handleMergeDuplicateHowTos = () => {
    if (!activeSite || howToDuplicateGroups.length === 0) return;
    const groupsSnapshot = howToDuplicateGroups;
    let mergedGroupsCount = 0;
    let removedCount = 0;

    updateActiveSite((site) => {
      const sections = site.sections || [];
      const removedIds = new Set<string>();
      const idRemap = new Map<string, string>();
      const mergedItems: TradingSectionHowToItem[] = [];

      for (const group of groupsSnapshot) {
        if (group.length < 2) continue;
        mergedGroupsCount += 1;
        removedCount += group.length - 1;

        const primaryRec =
          group.find((r) => r.ownerScopeId === '__overview__') || group[0];
        const survivingId = primaryRec.item.id;

        const linkedSet = new Set<string>();
        for (const rec of group) {
          for (const sid of rec.linkedSectionIds) linkedSet.add(sid);
          if (rec.item.id !== survivingId) {
            removedIds.add(rec.item.id);
            idRemap.set(rec.item.id, survivingId);
          }
        }
        removedIds.add(survivingId);

        // Merge steps: identical (text + command) across multiple records -> 1 common step;
        // unique to 1 section -> keep with sectionId badge so nothing is lost.
        type StepBucket = {
          text: string;
          command?: string;
          sectionIds: Set<string>;
          hasCommon: boolean;
          doneValues: boolean[];
          firstId: string;
        };
        const stepOrder: string[] = [];
        const stepBuckets = new Map<string, StepBucket>();

        const addStepToBucket = (
          st: TradingHowToStep,
          fallbackSectionId?: string
        ) => {
          const normText = (st.text || '').trim();
          if (!normText) return;
          const normCmd = (st.command || '').trim();
          const key = `${normText.toLowerCase()}||${normCmd.toLowerCase()}`;
          const explicitSec = st.sectionId || fallbackSectionId;
          const existing = stepBuckets.get(key);
          if (existing) {
            if (explicitSec) existing.sectionIds.add(explicitSec);
            else existing.hasCommon = true;
            existing.doneValues.push(Boolean(st.done));
            if (!existing.command && normCmd) existing.command = normCmd;
            return;
          }
          stepOrder.push(key);
          stepBuckets.set(key, {
            text: normText,
            command: normCmd || undefined,
            sectionIds: explicitSec ? new Set([explicitSec]) : new Set(),
            hasCommon: !explicitSec,
            doneValues: [Boolean(st.done)],
            firstId: st.id || `hstep-${Date.now()}-${stepOrder.length}`,
          });
        };

        const uniqueDetails: Array<{ text: string; sectionId?: string }> = [];
        const seenDetailNorm = new Set<string>();

        for (const rec of group) {
          const singleSec =
            rec.ownerScopeId !== '__overview__'
              ? rec.ownerScopeId
              : rec.linkedSectionIds.length === 1
                ? rec.linkedSectionIds[0]
                : undefined;

          for (const st of rec.item.steps || []) {
            addStepToBucket(st, singleSec);
          }

          const det = (rec.item.detail || '').trim();
          if (det) {
            const detKey = det.toLowerCase();
            if (!seenDetailNorm.has(detKey)) {
              seenDetailNorm.add(detKey);
              uniqueDetails.push({ text: det, sectionId: singleSec });
            }
          }
        }

        // If duplicates had distinct section-specific details (e.g. different file paths per section),
        // preserve each unique section detail as a section-scoped step when not already covered.
        if (uniqueDetails.length > 1) {
          for (const ud of uniqueDetails) {
            if (ud.sectionId) {
              const alreadyCovered = Array.from(stepBuckets.values()).some(
                (b) =>
                  b.text.toLowerCase().includes(ud.text.toLowerCase().slice(0, 24)) ||
                  ud.text.toLowerCase().includes(b.text.toLowerCase().slice(0, 24))
              );
              if (!alreadyCovered) {
                addStepToBucket(
                  {
                    id: `hstep-det-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                    text: ud.text,
                    sectionId: ud.sectionId,
                  },
                  ud.sectionId
                );
              }
            }
          }
        }

        const mergedSteps: TradingHowToStep[] = stepOrder.map((k) => {
          const b = stepBuckets.get(k)!;
          const isCommon = b.hasCommon || b.sectionIds.size !== 1;
          const scopedSectionId = isCommon ? undefined : Array.from(b.sectionIds)[0];
          return {
            id: b.firstId,
            text: b.text,
            ...(b.command ? { command: b.command } : {}),
            ...(scopedSectionId ? { sectionId: scopedSectionId } : {}),
            ...(b.doneValues.length > 0 && b.doneValues.every(Boolean) ? { done: true } : {}),
          };
        });

        const firstTagItem = group.find((r) => r.item.tag?.trim())?.item;
        const firstCmd = group.find((r) => r.item.command?.trim())?.item.command?.trim();
        const mergedDetail =
          uniqueDetails.length === 1 ? uniqueDetails[0].text : undefined;

        mergedItems.push({
          id: survivingId,
          title: deriveMergedHowToTitle(group.map((r) => r.item)),
          ...(firstCmd ? { command: firstCmd } : {}),
          ...(mergedDetail ? { detail: mergedDetail } : {}),
          ...(firstTagItem?.tag
            ? { tag: firstTagItem.tag, tagColor: firstTagItem.tagColor }
            : {}),
          ...(linkedSet.size > 0 ? { linkedSectionIds: Array.from(linkedSet) } : {}),
          steps: mergedSteps,
          done: group.every((r) => Boolean(r.item.done)),
        });
      }

      const remapTask = (t: TradingChecklistItem): TradingChecklistItem =>
        t.howToId && idRemap.has(t.howToId)
          ? { ...t, howToId: idRemap.get(t.howToId) }
          : t;

      return {
        ...site,
        overviewHowTos: [
          ...(site.overviewHowTos || []).filter((h) => !removedIds.has(h.id)),
          ...mergedItems,
        ],
        overviewHowToTasks: (site.overviewHowToTasks || []).map(remapTask),
        sections: sections.map((sec) => ({
          ...sec,
          howTos: (sec.howTos || []).filter((h) => !removedIds.has(h.id)),
          tasks: (sec.tasks || []).map(remapTask),
        })),
      };
    }, `Uniti ${removedCount} duplicati in ${mergedGroupsCount} card condivise`);
  };

  const handleToggleCompanionLinkedSection = (
    comp: TradingCompanionSite,
    targetSectionId: string
  ) => {
    const key = normalizeWebsiteKey(comp);
    updateActiveSite((site) => {
      const sections = site.sections || [];
      const existingComp = (site.companions || []).find(
        (c) => normalizeWebsiteKey(c) === key
      );
      const targetSec = sections.find((s) => s.id === targetSectionId);
      const hasInSecWebsites = Boolean(
        targetSec?.websites?.some((w) => normalizeWebsiteKey(w) === key)
      );
      const hasInLinkedIds = Boolean(
        existingComp?.linkedSectionIds?.includes(targetSectionId) ||
          sections.some((s) =>
            (s.websites || []).some(
              (w) =>
                normalizeWebsiteKey(w) === key &&
                w.linkedSectionIds?.includes(targetSectionId)
            )
          )
      );
      const isCurrentlyLinked = hasInSecWebsites || hasInLinkedIds;

      if (isCurrentlyLinked) {
        return {
          ...site,
          companions: (site.companions || []).map((c) =>
            normalizeWebsiteKey(c) === key
              ? {
                  ...c,
                  linkedSectionIds: (c.linkedSectionIds || []).filter(
                    (id) => id !== targetSectionId
                  ),
                }
              : c
          ),
          sections: sections.map((s) => ({
            ...s,
            websites:
              s.id === targetSectionId
                ? (s.websites || []).filter((w) => normalizeWebsiteKey(w) !== key)
                : (s.websites || []).map((w) =>
                    normalizeWebsiteKey(w) === key && w.linkedSectionIds
                      ? {
                          ...w,
                          linkedSectionIds: w.linkedSectionIds.filter(
                            (id) => id !== targetSectionId
                          ),
                        }
                      : w
                  ),
          })),
        };
      }

      // Link targetSectionId onto the single canonical companion (no duplicate copies!)
      const nextCompanions = existingComp
        ? (site.companions || []).map((c) =>
            normalizeWebsiteKey(c) === key
              ? {
                  ...c,
                  linkedSectionIds: Array.from(
                    new Set([...(c.linkedSectionIds || []), targetSectionId])
                  ),
                }
              : c
          )
        : [
            ...(site.companions || []),
            {
              ...comp,
              id: comp.id || `comp-${Date.now()}`,
              linkedSectionIds: [targetSectionId],
            },
          ];

      return {
        ...site,
        companions: nextCompanions,
      };
    }, 'Collegamenti risorsa aggiornati');
  };

  const handleCopySnippet = (copyId: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedHowToId(copyId);
    flashSaved('Copiato negli appunti');
    window.setTimeout(() => {
      setCopiedHowToId((prev) => (prev === copyId ? null : prev));
    }, 1700);
  };

  const handleCopyHowTo = (item: TradingSectionHowToItem) => {
    const steps = item.steps || [];
    const text = item.command?.trim()
      ? item.command.trim()
      : steps.length > 0
        ? steps
            .map((st, idx) => `${idx + 1}. ${st.text}${st.command ? ` (${st.command})` : ''}`)
            .join('\n')
        : item.title;
    handleCopySnippet(item.id, text);
  };

  const isHowToExpanded = (item: TradingSectionHowToItem, personalTasksCount = 0) =>
    item.id in expandedHowToIds
      ? expandedHowToIds[item.id]
      : (item.steps || []).length > 0 || personalTasksCount > 0;

  const handleAddSubstepLink = (
    e: React.FormEvent,
    sectionId: string,
    taskId: string,
    subId: string
  ) => {
    e.preventDefault();
    const rawUrl = subLinkUrl.trim();
    if (!rawUrl) return;
    const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const cleanName = subLinkName.trim() || deriveSiteNameFromUrl(normalizedUrl);
    const kind: TradingCompanionKind =
      subLinkKind === 'auto' ? inferCompanionKind(normalizedUrl, cleanName) : subLinkKind;
    const created: TradingCompanionSite = {
      id: `sublink-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      url: normalizedUrl,
      badge: cleanName.slice(0, 2).toUpperCase(),
      color: kind === 'repo' ? '#38bdf8' : kind === 'mcp' ? '#f59e0b' : '#a3ff12',
      status: 'IN USO',
      kind,
      ...(subLinkTagsDraft.length ? { tags: subLinkTagsDraft.map((tag) => ({ ...tag })) } : {}),
    };
    updateActiveSite(
      (site) => saveResourceTags(
        updateTasksInScope(site, sectionId, (tasks) =>
          tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  substeps: (t.substeps || []).map((sb) =>
                    sb.id === subId
                      ? { ...sb, websites: [...(sb.websites || []), created] }
                      : sb
                  ),
                }
              : t
          )
        ), subLinkTagsDraft),
      'Link collegato al sotto-step (visibile anche in Risorse)'
    );
    setSubLinkName('');
    setSubLinkUrl('');
    setSubLinkKind('auto');
    setSubLinkTagsDraft([]);
    setAddingSubstepLinkKey(null);
  };

  const handleRemoveSubstepLink = (
    sectionId: string,
    taskId: string,
    subId: string,
    linkId: string
  ) => {
    updateActiveSite(
      (site) =>
        updateTasksInScope(site, sectionId, (tasks) =>
          tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  substeps: (t.substeps || []).map((sb) =>
                    sb.id === subId
                      ? { ...sb, websites: (sb.websites || []).filter((w) => w.id !== linkId) }
                      : sb
                  ),
                }
              : t
          )
        ),
      'Link rimosso dal sotto-step'
    );
  };

  const handleUpdateEntityDescription = (scope: 'overview' | string, text: string) => {
    updateActiveSite((site) => {
      if (scope === 'overview') return { ...site, howShort: text };
      return {
        ...site,
        sections: (site.sections || []).map((sec) =>
          sec.id === scope ? { ...sec, description: text } : sec
        ),
      };
    });
  };

  const mutateScopeWorkingsItems = (
    scope: 'overview' | string,
    updater: (items: TradingWorkingsItem[]) => TradingWorkingsItem[],
    msg?: string,
    resourceTags: TradingResourceTag[] = []
  ) => {
    updateActiveSite((site) => {
      if (scope === 'overview') {
        const nextItems = updater(getWorkingsItems(site.workings));
        return saveResourceTags({ ...site, workings: { summary: '', sources: [], items: nextItems } }, resourceTags);
      }
      return saveResourceTags({
        ...site,
        sections: (site.sections || []).map((sec) => {
          if (sec.id !== scope) return sec;
          const nextItems = updater(getWorkingsItems(sec.workings));
          return { ...sec, workings: { summary: '', sources: [], items: nextItems } };
        }),
      }, resourceTags);
    }, msg);
  };

  const handleAddWorkingsItem = (e: React.FormEvent, scope: 'overview' | string) => {
    e.preventDefault();
    const cleanTitle = newWorkingsTitle.trim();
    if (!cleanTitle) return;
    const newId = `wrk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newItem: TradingWorkingsItem = {
      id: newId,
      title: cleanTitle,
      detail: newWorkingsDetail.trim() || undefined,
      sources: [],
    };
    mutateScopeWorkingsItems(scope, (items) => [...items, newItem], 'Funzionamento aggiunto');
    setNewWorkingsTitle('');
    setNewWorkingsDetail('');
    setAddingWorkingsItemScope(null);
  };

  const handleEditWorkingsItem = (
    scope: 'overview' | string,
    itemId: string,
    field: 'title' | 'detail',
    value: string
  ) => {
    mutateScopeWorkingsItems(scope, (items) =>
      items.map((it) => (it.id === itemId ? { ...it, [field]: value } : it))
    );
  };

  const handleDeleteWorkingsItem = (scope: 'overview' | string, itemId: string) => {
    mutateScopeWorkingsItems(
      scope,
      (items) => items.filter((it) => it.id !== itemId),
      'Funzionamento rimosso'
    );
  };

  const handleToggleWorkingsItemDone = (
    scope: 'overview' | string,
    itemId: string,
    sourceIds: string[],
    currentlyDone: boolean
  ) => {
    const nextDone = !currentlyDone;
    const matchIds = new Set([itemId, ...sourceIds]);
    const uncheckMatchedTasks = (tasks?: TradingChecklistItem[]) =>
      (tasks || []).map((t) =>
        t.sourceId && matchIds.has(t.sourceId)
          ? { ...t, done: false, substeps: (t.substeps || []).map((sb) => ({ ...sb, done: false })) }
          : t
      );
    updateActiveSite(
      (site) => {
        const updateItems = (items: TradingWorkingsItem[]) =>
          items.map((it) =>
            it.id === itemId
              ? {
                  ...it,
                  done: nextDone,
                  sources: (it.sources || []).map((src) => ({ ...src, done: nextDone })),
                }
              : it
          );
        const nextSite: TradingVaultSite = {
          ...site,
          ...(scope === 'overview'
            ? {
                workings: {
                  summary: '',
                  sources: [],
                  items: updateItems(getWorkingsItems(site.workings)),
                },
              }
            : {}),
          sections: (site.sections || []).map((sec) => {
            const nextTasks = !nextDone ? uncheckMatchedTasks(sec.tasks) : sec.tasks;
            if (sec.id !== scope) {
              return !nextDone ? { ...sec, tasks: nextTasks } : sec;
            }
            return {
              ...sec,
              tasks: nextTasks,
              workings: {
                summary: '',
                sources: [],
                items: updateItems(getWorkingsItems(sec.workings)),
              },
            };
          }),
          ...(!nextDone
            ? {
                generalTasks: uncheckMatchedTasks(site.generalTasks),
                overviewHowToTasks: uncheckMatchedTasks(site.overviewHowToTasks),
              }
            : {}),
        };
        return nextSite;
      },
      nextDone ? 'Funzionamento completato' : 'Funzionamento riaperto'
    );
  };

  const handleToggleWorkingsSourceDone = (
    scope: 'overview' | string,
    workingsItemId: string,
    sourceId: string,
    currentlyDone: boolean
  ) => {
    const nextDone = !currentlyDone;
    const uncheckMatchedTasks = (tasks?: TradingChecklistItem[]) =>
      (tasks || []).map((t) =>
        t.sourceId === sourceId
          ? { ...t, done: false, substeps: (t.substeps || []).map((sb) => ({ ...sb, done: false })) }
          : t
      );
    updateActiveSite(
      (site) => {
        const nextSiteTasks = [
          ...(!nextDone ? uncheckMatchedTasks(site.generalTasks) : site.generalTasks || []),
          ...(!nextDone ? uncheckMatchedTasks(site.overviewHowToTasks) : site.overviewHowToTasks || []),
          ...(site.sections || []).flatMap((sec) =>
            !nextDone ? uncheckMatchedTasks(sec.tasks) : sec.tasks || []
          ),
        ];
        const isSrcDone = (src: TradingCompanionSite) => {
          const linked = nextSiteTasks.filter((t) => t.sourceId === src.id);
          return Boolean(src.done) || (linked.length > 0 && linked.every((t) => t.done));
        };
        const updateItems = (items: TradingWorkingsItem[]) =>
          items.map((it) => {
            if (it.id !== workingsItemId) return it;
            const nextSources = (it.sources || []).map((src) =>
              src.id === sourceId ? { ...src, done: nextDone } : src
            );
            const directTasks = nextSiteTasks.filter((t) => t.sourceId === it.id);
            const directTasksDone =
              directTasks.length === 0 || directTasks.every((t) => t.done);
            const allSourcesDone =
              nextSources.length > 0 && nextSources.every((src) => isSrcDone(src));
            return {
              ...it,
              sources: nextSources,
              done: allSourcesDone && directTasksDone,
            };
          });
        return {
          ...site,
          ...(scope === 'overview'
            ? {
                workings: {
                  summary: '',
                  sources: [],
                  items: updateItems(getWorkingsItems(site.workings)),
                },
              }
            : {}),
          sections: (site.sections || []).map((sec) => {
            const nextTasks = !nextDone ? uncheckMatchedTasks(sec.tasks) : sec.tasks;
            if (sec.id !== scope) {
              return !nextDone ? { ...sec, tasks: nextTasks } : sec;
            }
            return {
              ...sec,
              tasks: nextTasks,
              workings: {
                summary: '',
                sources: [],
                items: updateItems(getWorkingsItems(sec.workings)),
              },
            };
          }),
          ...(!nextDone
            ? {
                generalTasks: uncheckMatchedTasks(site.generalTasks),
                overviewHowToTasks: uncheckMatchedTasks(site.overviewHowToTasks),
              }
            : {}),
        };
      },
      nextDone ? 'Sorgente completata' : 'Sorgente riaperta'
    );
  };

  const handleAddWorkingsSource = (
    e: React.FormEvent,
    scope: 'overview' | string,
    workingsItemId: string
  ) => {
    e.preventDefault();
    let created: TradingCompanionSite | null = null;
    if (workingsSrcMode === 'vault') {
      const targetId = workingsSrcPickId || sites.find((s) => s.id !== activeSite?.id)?.id || sites[0]?.id;
      const chosen = sites.find((s) => s.id === targetId);
      if (!chosen) return;
      created = {
        id: `wsrc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        linkedSiteId: chosen.id,
        name: chosen.name,
        url: chosen.url || `https://${chosen.name.toLowerCase().replace(/\s+/g, '')}.local`,
        badge: chosen.badge || chosen.name.slice(0, 2).toUpperCase(),
        color: chosen.color || '#34d399',
        status: chosen.status || 'IN USO',
        kind: 'sito',
      };
    } else {
      const rawUrl = workingsSrcUrl.trim();
      if (!rawUrl) return;
      const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
      const cleanName = workingsSrcName.trim() || deriveSiteNameFromUrl(normalizedUrl);
      const kind: TradingCompanionKind =
        workingsSrcKind === 'auto' ? inferCompanionKind(normalizedUrl, cleanName) : workingsSrcKind;
      created = {
        id: `wsrc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName,
        url: normalizedUrl,
        badge: cleanName.slice(0, 2).toUpperCase(),
        color: kind === 'repo' ? '#38bdf8' : kind === 'mcp' ? '#f59e0b' : '#34d399',
        status: 'IN USO',
        kind,
      };
    }

    created = { ...created, ...(workingsSrcTagsDraft.length ? { tags: workingsSrcTagsDraft.map((tag) => ({ ...tag })) } : {}) };
    const newKey = normalizeWebsiteKey(created);
    mutateScopeWorkingsItems(
      scope,
      (items) =>
        items.map((it) => {
          if (it.id !== workingsItemId) return it;
          if ((it.sources || []).some((s) => normalizeWebsiteKey(s) === newKey)) return it;
          return { ...it, done: false, sources: [...(it.sources || []), created!] };
        }),
      'Sorgente aggiunta in Funzionamento (e in Risorse)',
      workingsSrcTagsDraft
    );

    setWorkingsSrcName('');
    setWorkingsSrcUrl('');
    setWorkingsSrcKind('auto');
    setWorkingsSrcTagsDraft([]);
    setAddingWorkingsSourceKey(null);
  };

  const handleRemoveWorkingsSource = (
    scope: 'overview' | string,
    workingsItemId: string,
    sourceId: string
  ) => {
    mutateScopeWorkingsItems(
      scope,
      (items) =>
        items.map((it) =>
          it.id === workingsItemId
            ? { ...it, sources: (it.sources || []).filter((s) => s.id !== sourceId) }
            : it
        ),
      'Sorgente rimossa'
    );
  };

  // Option A: create a connected Task directly from a Funzionamento item OR one of its sources
  const handleCreateTaskFromWorkingsItem = (
    scope: 'overview' | string,
    item: TradingWorkingsItem
  ) => {
    if (!activeSite) return;
    const tagName = item.tag?.trim() || undefined;
    const tagColorVal = taskTagColor(item.tagColor || '#34d399');
    const newTaskId = `task-${Date.now()}`;
    const newTask: TradingChecklistItem = {
      id: newTaskId,
      text: item.title,
      ...(tagName ? { tag: tagName, tagColor: tagColorVal } : {}),
      sourceId: item.id,
      done: false,
      substeps: [],
      images: [],
      websites: [],
    };
    if (scope === 'overview') {
      updateActiveSite(
        (site) => ({
          ...site,
          generalTasks: [...(site.generalTasks || []), newTask],
          taskTags: tagName ? saveTaskTag(site, tagName, tagColorVal).taskTags : site.taskTags,
        }),
        'Task creata da Funzionamento'
      );
      setOverviewTasksOpen(true);
    } else {
      updateActiveSite(
        (site) => ({
          ...site,
          taskTags: tagName ? saveTaskTag(site, tagName, tagColorVal).taskTags : site.taskTags,
          sections: (site.sections || []).map((entry) =>
            entry.id === scope ? { ...entry, tasks: [...(entry.tasks || []), newTask] } : entry
          ),
        }),
        'Task creata da Funzionamento'
      );
      setCollapsedFolderTasks((prev) => ({ ...prev, [scope]: false }));
      setExpandedTaskIds((prev) => ({ ...prev, [newTaskId]: true }));
      openFolderPanel('tasks');
    }
  };

  const handleCreateTaskFromWorkingsSource = (
    scope: 'overview' | string,
    source: TradingCompanionSite
  ) => {
    if (!activeSite) return;
    const tagColorVal = taskTagColor(source.color || '#34d399');
    const newTaskId = `task-${Date.now()}`;
    if (scope === 'overview') {
      const targetName = activeSite.name;
      const newTask: TradingChecklistItem = {
        id: newTaskId,
        text: `Collega ${source.name} a ${targetName}`,
        tag: source.name,
        tagColor: tagColorVal,
        sourceId: source.id,
        done: false,
        substeps: [],
        images: [],
        websites: [],
      };
      updateActiveSite(
        (site) => ({
          ...site,
          generalTasks: [...(site.generalTasks || []), newTask],
          taskTags: saveTaskTag(site, source.name, tagColorVal).taskTags,
        }),
        `Task creata per ${source.name}`
      );
      setOverviewTasksOpen(true);
    } else {
      const sec = (activeSite.sections || []).find((s) => s.id === scope);
      const targetName = sec?.title || activeSite.name;
      const newTask: TradingChecklistItem = {
        id: newTaskId,
        text: `Collega ${source.name} a ${targetName}`,
        tag: source.name,
        tagColor: tagColorVal,
        sourceId: source.id,
        done: false,
        substeps: [],
        images: [],
        websites: [],
      };
      updateActiveSite(
        (site) => ({
          ...site,
          taskTags: saveTaskTag(site, source.name, tagColorVal).taskTags,
          sections: (site.sections || []).map((entry) =>
            entry.id === scope ? { ...entry, tasks: [...(entry.tasks || []), newTask] } : entry
          ),
        }),
        `Task creata per ${source.name}`
      );
      setCollapsedFolderTasks((prev) => ({ ...prev, [scope]: false }));
      setExpandedTaskIds((prev) => ({ ...prev, [newTaskId]: true }));
      openFolderPanel('tasks');
    }
  };

  // ── Sub-step CRUD inside a Task ──
  const handleAddSubstep = (e: React.FormEvent, sectionId: string, taskId: string) => {
    e.preventDefault();
    const text = newSubstepText.trim();
    if (!text) return;
    updateActiveSite(
      (site) =>
        updateTasksInScope(site, sectionId, (tasks) =>
          tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  done: false,
                  substeps: [
                    ...(t.substeps || []),
                    { id: `sub-${Date.now()}`, text, done: false, websites: [], images: [] },
                  ],
                }
              : t
          )
        ),
      'Sotto-step aggiunto'
    );
    setNewSubstepText('');
    setAddingSubstepForKey(null);
  };

  const handleToggleSubstep = (sectionId: string, taskId: string, subId: string) => {
    updateActiveSite((site) =>
      updateTasksInScope(site, sectionId, (tasks) =>
        tasks.map((t) => {
          if (t.id !== taskId) return t;
          const nextSubsteps = (t.substeps || []).map((sb) =>
            sb.id === subId ? { ...sb, done: !sb.done } : sb
          );
          const allSubsDone =
            nextSubsteps.length > 0 && nextSubsteps.every((sb) => sb.done);
          return {
            ...t,
            done: allSubsDone,
            substeps: nextSubsteps,
          };
        })
      )
    );
  };

  const handleEditSubstepText = (
    sectionId: string,
    taskId: string,
    subId: string,
    text: string
  ) => {
    updateActiveSite((site) =>
      updateTasksInScope(site, sectionId, (tasks) =>
        tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                substeps: (t.substeps || []).map((sb) =>
                  sb.id === subId ? { ...sb, text } : sb
                ),
              }
            : t
        )
      )
    );
  };

  const handleDeleteSubstep = (sectionId: string, taskId: string, subId: string) => {
    updateActiveSite(
      (site) =>
        updateTasksInScope(site, sectionId, (tasks) =>
          tasks.map((t) => {
            if (t.id !== taskId) return t;
            const nextSubsteps = (t.substeps || []).filter((sb) => sb.id !== subId);
            const allSubsDone =
              nextSubsteps.length > 0 && nextSubsteps.every((sb) => sb.done);
            return {
              ...t,
              done: nextSubsteps.length > 0 ? allSubsDone : t.done,
              substeps: nextSubsteps,
            };
          })
        ),
      'Sotto-step rimosso'
    );
  };

  // ── Shared Website Attachment Adder (for Section OR Task) ──
  const buildCompanionFromForm = (
    mode: 'vault' | 'external',
    pickId: string,
    extName: string,
    extUrl: string,
    extStatus: TradingSiteStatus,
    existingCount: number,
    extKind: TradingCompanionKind | 'auto' = 'auto',
    extDesc = ''
  ): TradingCompanionSite | null => {
    const cleanDesc = extDesc.trim();
    if (mode === 'vault') {
      const otherSites = sites.filter((s) => s.id !== activeSite?.id);
      const targetId = pickId || otherSites[0]?.id;
      const target = sites.find((s) => s.id === targetId);
      if (!target) return null;
      return {
        id: `link-${Date.now()}`,
        linkedSiteId: target.id,
        name: target.name,
        url: target.url,
        badge: target.badge,
        color: target.color,
        status: target.status,
        kind: extKind === 'auto' ? inferCompanionKind(target.url, target.name) : extKind,
        ...(cleanDesc || target.howShort
          ? { description: cleanDesc || target.howShort }
          : {}),
      };
    }
    const rawUrl = extUrl.trim();
    if (!rawUrl) return null;
    const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const cleanName = extName.trim() || deriveSiteNameFromUrl(normalizedUrl);
    const badge =
      cleanName
        .split(/\s+/)
        .map((w) => w[0] || '')
        .join('')
        .slice(0, 3)
        .toUpperCase() || 'WEB';
    const resolvedKind =
      extKind === 'auto' ? inferCompanionKind(normalizedUrl, cleanName) : extKind;
    return {
      id: `link-${Date.now()}`,
      name: cleanName,
      url: normalizedUrl,
      badge,
      color: TRADING_COLOR_SWATCHES[(existingCount + 2) % TRADING_COLOR_SWATCHES.length],
      status: extStatus,
      kind: resolvedKind,
      ...(cleanDesc ? { description: cleanDesc } : {}),
    };
  };

  const handleOpenLinkTarget = (target: SiteLinkTarget) => {
    const isSame =
      addingLinkTarget &&
      addingLinkTarget.kind === target.kind &&
      addingLinkTarget.sectionId === target.sectionId &&
      (addingLinkTarget.group || 'website') === (target.group || 'website') &&
      (target.kind === 'section' ||
        (addingLinkTarget.kind === 'task' && addingLinkTarget.taskId === target.taskId));
    if (isSame) {
      setAddingLinkTarget(null);
      setLinkLinkedSectionIds([]);
      return;
    }
    const isRepoGroup = target.group === 'repo';
    setAddingLinkTarget(target);
    setLinkMode('external');
    setLinkPickId('');
    setLinkExtName('');
    setLinkExtUrl('');
    setLinkExtStatus('IN USO');
    setLinkExtKind(isRepoGroup ? 'repo' : 'auto');
    setLinkExtDesc('');
    setLinkLinkedSectionIds(target.kind === 'section' ? [target.sectionId] : []);
    setCollapsedSectionIds((prev) => ({ ...prev, [target.sectionId]: false }));
    if (target.kind === 'task') {
      setExpandedTaskIds((prev) => ({ ...prev, [target.taskId]: true }));
    }
  };

  const normalizeWebsiteKey = (
    w: Pick<TradingCompanionSite, 'linkedSiteId' | 'url'>
  ) =>
    w.linkedSiteId
      ? `id:${w.linkedSiteId}`
      : `url:${(w.url || '')
          .trim()
          .toLowerCase()
          .replace(/^https?:\/\//, '')
          .replace(/^www\./, '')
          .replace(/\/+$/, '')}`;

  const mergeCompanionIfMissing = (
    companions: TradingCompanionSite[],
    entry: TradingCompanionSite
  ): TradingCompanionSite[] => {
    const key = normalizeWebsiteKey(entry);
    const existingIdx = companions.findIndex((c) => normalizeWebsiteKey(c) === key);
    if (existingIdx >= 0) {
      const existing = companions[existingIdx];
      const mergedTags = [...getResourceTags(existing)];
      for (const tag of getResourceTags(entry)) {
        const idx = mergedTags.findIndex((item) => item.name.toLocaleLowerCase() === tag.name.toLocaleLowerCase());
        if (idx < 0) mergedTags.push(tag);
      }
      const existingLinked = existing.linkedSectionIds || [];
      const incomingLinked = entry.linkedSectionIds || [];
      const mergedLinked = Array.from(new Set([...existingLinked, ...incomingLinked]));
      if (
        (entry.description && !existing.description) ||
        (entry.kind && !existing.kind) ||
        mergedTags.length > getResourceTags(existing).length ||
        mergedLinked.length > existingLinked.length
      ) {
        return companions.map((c, i) =>
          i === existingIdx
            ? {
                ...c,
                kind: c.kind || entry.kind,
                description: c.description || entry.description,
                tags: mergedTags,
                ...(mergedLinked.length > 0 ? { linkedSectionIds: mergedLinked } : {}),
              }
            : c
        );
      }
      return companions;
    }
    return [...companions, { ...entry, id: `comp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}` }];
  };

  const handleCommitLinkTarget = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addingLinkTarget || !activeSite) return;
    const sec = (activeSite.sections || []).find((s) => s.id === addingLinkTarget.sectionId);
    const existingCount =
      addingLinkTarget.kind === 'section'
        ? (sec?.websites || []).length
        : (
            sec?.tasks.find((t) => t.id === addingLinkTarget.taskId)?.websites || []
          ).length;

    const rawEntry = buildCompanionFromForm(
      linkMode,
      linkPickId,
      linkExtName,
      linkExtUrl,
      linkExtStatus,
      existingCount,
      linkExtKind,
      linkExtDesc
    );
    if (!rawEntry) return;
    const entry: TradingCompanionSite = { ...rawEntry, ...(linkTagsDraft.length ? { tags: linkTagsDraft.map((tag) => ({ ...tag })) } : {}) };

    if (addingLinkTarget.kind === 'section') {
      const targetSectionIds =
        linkLinkedSectionIds.length > 0
          ? Array.from(new Set(linkLinkedSectionIds))
          : [addingLinkTarget.sectionId];
      const linkedEntry: TradingCompanionSite = {
        ...entry,
        linkedSectionIds: targetSectionIds,
      };
      const isRepo = isRepositoryCompanion(linkedEntry);
      updateActiveSite(
        (site) => saveResourceTags({
          ...site,
          companions: mergeCompanionIfMissing(site.companions || [], linkedEntry),
        }, linkTagsDraft),
        targetSectionIds.length > 1
          ? `${isRepo ? 'Repository' : 'Website'} collegato a ${targetSectionIds.length} sezioni`
          : isRepo
            ? 'Repository aggiunto alla sezione'
            : 'Website aggiunto alla sezione'
      );
    } else {
      const { sectionId, taskId } = addingLinkTarget;
      updateActiveSite(
        (site) => {
          const withCompanion = {
            ...site,
            companions: mergeCompanionIfMissing(site.companions || [], entry),
          };
          return saveResourceTags(updateTasksInScope(withCompanion, sectionId, (tasks) =>
            tasks.map((t) =>
              t.id === taskId ? { ...t, websites: [...(t.websites || []), entry] } : t
            )
          ), linkTagsDraft);
        },
        isRepositoryCompanion(entry)
          ? 'Repository aggiunto allo step'
          : 'Website aggiunto allo step'
      );
    }
    setAddingLinkTarget(null);
    setLinkExtName('');
    setLinkExtUrl('');
    setLinkExtKind('auto');
    setLinkExtDesc('');
    setLinkTagsDraft([]);
    setLinkLinkedSectionIds([]);
  };

  const handleRemoveSectionWebsite = (
    sectionId: string,
    target: TradingCompanionSite
  ) => {
    const key = normalizeWebsiteKey(target);
    updateActiveSite(
      (site) => ({
        ...site,
        companions: (site.companions || []).map((c) =>
          normalizeWebsiteKey(c) === key && c.linkedSectionIds?.includes(sectionId)
            ? {
                ...c,
                linkedSectionIds: c.linkedSectionIds.filter((id) => id !== sectionId),
              }
            : c
        ),
        sections: (site.sections || []).map((s) =>
          s.id === sectionId
            ? {
                ...s,
                websites: (s.websites || []).filter(
                  (w) => normalizeWebsiteKey(w) !== key
                ),
                tasks: (s.tasks || []).map((t) => ({
                  ...t,
                  websites: (t.websites || []).filter(
                    (w) => normalizeWebsiteKey(w) !== key
                  ),
                })),
              }
            : {
                ...s,
                websites: (s.websites || []).map((w) =>
                  normalizeWebsiteKey(w) === key && w.linkedSectionIds?.includes(sectionId)
                    ? {
                        ...w,
                        linkedSectionIds: w.linkedSectionIds.filter(
                          (id) => id !== sectionId
                        ),
                      }
                    : w
                ),
              }
        ),
      }),
      'Website rimosso'
    );
  };

  const handleRemoveTaskWebsite = (sectionId: string, taskId: string, linkId: string) => {
    updateActiveSite(
      (site) =>
        updateTasksInScope(site, sectionId, (tasks) =>
          tasks.map((t) =>
            t.id === taskId
              ? { ...t, websites: (t.websites || []).filter((w) => w.id !== linkId) }
              : t
          )
        ),
      'Website rimosso'
    );
  };

  // ── Shared Photo Upload Handler (General, Section, or Task) ──
  const triggerPhotoUpload = (target: UploadTarget) => {
    if (target.kind === 'folder-cover') {
      uploadTagsRef.current = [];
      uploadTargetRef.current = target;
      sharedPhotoInputRef.current?.click();
      return;
    }
    uploadTagsRef.current = [];
    setPhotoTagsDraft([]);
    setPendingPhotoTarget(target);
  };

  const openCoverEditor = (section: TradingSectionItem) => {
    setCoverEditorSectionId((current) => current === section.id ? null : section.id);
    setCoverWebsiteUrl(section.coverSourceUrl || '');
    setCoverError('');
  };

  const captureCoverWebsite = async (event: React.FormEvent, sectionId: string) => {
    event.preventDefault();
    const url = coverWebsiteUrl.trim();
    if (!url || uploadingShot) return;
    setCoverError('');
    setUploadingShot(true);
    try {
      const response = await fetch('/api/orbit-777/cover-screenshot', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }),
      });
      const result = await response.json();
      if (!response.ok || !result.url) throw new Error(result.error || 'Impossibile catturare la schermata');
      const normalizedUrl = new URL(url).toString();
      updateActiveSite((site) => ({ ...site, sections: (site.sections || []).map((section) => section.id === sectionId
        ? { ...section, coverImageUrl: result.url, coverSourceUrl: normalizedUrl } : section) }), 'Copertina del sito aggiornata');
      setCoverEditorSectionId(null);
    } catch (error) { setCoverError(error instanceof Error ? error.message : 'Cattura non riuscita'); }
    finally { setUploadingShot(false); }
  };

  const handleSharedPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeSite) return;
    const target = uploadTargetRef.current;
    setUploadingShot(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('File read error'));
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
          const uploaded = await res.json();
          if (uploaded?.url) finalUrl = uploaded.url;
        }
      } catch {
        // fallback to dataUrl
      }

      const newImg: TradingGalleryImage = {
        id: `img-${Date.now()}`,
        url: finalUrl,
        caption: file.name.replace(/\.[^.]+$/, ''),
        ...(uploadTagsRef.current.length ? { tags: uploadTagsRef.current.map((tag) => ({ ...tag })) } : {}),
      };

      if (target.kind === 'folder-cover') {
        updateActiveSite((site) => ({ ...site, sections: (site.sections || []).map((section) => section.id === target.sectionId ? { ...section, coverImageUrl: finalUrl, coverSourceUrl: undefined } : section) }), 'Copertina cartella aggiornata');
      } else if (target.kind === 'general') {
        updateActiveSite(
          (site) => saveResourceTags({
            ...site,
            gallery: [...(site.gallery || []), newImg],
          }, uploadTagsRef.current),
          'Foto aggiunta'
        );
        setOvNotesOpen(true);
        setShowGeneralPhotoForm(false);
      } else if (target.kind === 'section') {
        updateActiveSite(
          (site) => saveResourceTags({
            ...site,
            sections: (site.sections || []).map((s) =>
              s.id === target.sectionId
                ? { ...s, images: [...(s.images || []), newImg] }
                : s
            ),
          }, uploadTagsRef.current),
          'Foto aggiunta alla sezione'
        );
        setCollapsedSectionIds((prev) => ({ ...prev, [target.sectionId]: false }));
        setSecNotesOpenMap((prev) => ({ ...prev, [target.sectionId]: true }));
      } else {
        updateActiveSite(
          (site) => saveResourceTags(
            updateTasksInScope(site, target.sectionId, (tasks) =>
              tasks.map((t) =>
                t.id === target.taskId
                  ? { ...t, images: [...(t.images || []), newImg] }
                  : t
              )
            ), uploadTagsRef.current),
          'Foto aggiunta allo step'
        );
        setCollapsedSectionIds((prev) => ({ ...prev, [target.sectionId]: false }));
        setExpandedTaskIds((prev) => ({ ...prev, [target.taskId]: true }));
      }
    } finally {
      setUploadingShot(false);
      if (sharedPhotoInputRef.current) sharedPhotoInputRef.current.value = '';
      uploadTagsRef.current = [];
    }
  };

  const handleRemoveSectionImage = (sectionId: string, imgId: string) => {
    updateActiveSite(
      (site) => ({
        ...site,
        sections: (site.sections || []).map((s) =>
          s.id === sectionId
            ? { ...s, images: (s.images || []).filter((img) => img.id !== imgId) }
            : s
        ),
      }),
      'Foto rimossa'
    );
  };

  const handleRemoveTaskImage = (sectionId: string, taskId: string, imgId: string) => {
    updateActiveSite(
      (site) =>
        updateTasksInScope(site, sectionId, (tasks) =>
          tasks.map((t) =>
            t.id === taskId
              ? { ...t, images: (t.images || []).filter((img) => img.id !== imgId) }
              : t
          )
        ),
      'Foto rimossa'
    );
  };

  const handleToggleTaskImageResult = (sectionId: string, taskId: string, imgId: string) => {
    updateActiveSite(
      (site) =>
        updateTasksInScope(site, sectionId, (tasks) =>
          tasks.map((task) =>
            task.id === taskId
              ? {
                  ...task,
                  images: (task.images || []).map((img) =>
                    img.id === imgId ? { ...img, kind: img.kind === 'result' ? undefined : 'result' } : img
                  ),
                }
              : task
          )
        ),
      'Immagine aggiornata'
    );
  };

  const handleRemoveGalleryImage = (imgId: string) => {
    updateActiveSite(
      (site) => ({
        ...site,
        gallery: (site.gallery || []).filter((g) => g.id !== imgId),
      }),
      'Immagine rimossa'
    );
  };

  // ── Notes & General Companion Websites ──
  const handleAddNote = (e: React.FormEvent, forcedSectionId?: string) => {
    e.preventDefault();
    const text = newNoteText.trim();
    if (!text) return;
    const label = newNoteLabel.trim() || 'Oggi';
    const inferredTone: TradingNoteTone =
      newNoteTone !== 'default'
        ? newNoteTone
        : /^(occhio|attenzione|rischio|warning|stop|no\s)/i.test(label)
          ? 'rose'
          : 'default';
    const targetSecId = forcedSectionId ?? newNoteSectionId;
    const noteTagClean = newNoteTag.trim();
    updateActiveSite(
      (site) => saveTaskTag({
        ...site,
        notes: [
          {
            id: `note-${Date.now()}`,
            dateLabel: label,
            text,
            tone: inferredTone,
            sectionId: targetSecId || undefined,
            ...(noteTagClean ? { tag: noteTagClean, tagColor: newNoteTagColor } : {}),
          },
          ...(site.notes || []),
        ],
      }, noteTagClean, newNoteTagColor),
      'Nota aggiunta'
    );
    setNewNoteText('');
    setNewNoteLabel('');
    setNewNoteTone('default');
    setNewNoteSectionId('');
    setNewNoteTag('');
    setNewNoteTagColor('#A3FF12');
    setShowAddNote(false);
    setAddingNoteForSectionId(null);
  };

  const handleEditNote = (
    noteId: string,
    field: 'dateLabel' | 'text' | 'sectionId',
    value: string
  ) => {
    updateActiveSite((site) => ({
      ...site,
      notes: (site.notes || []).map((n) =>
        n.id === noteId
          ? { ...n, [field]: field === 'sectionId' ? value || undefined : value }
          : n
      ),
    }));
  };

  const handleJumpToSection = (sectionId: string) => {
    // Ensure section is open and isolated
    setCollapsedSectionIds((prev) => ({ ...prev, [sectionId]: false }));
    setSelectedPillKeys([sectionId]);
    window.setTimeout(() => {
      document
        .getElementById(`tvw-sec-${sectionId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 30);
  };

  // ── AI / MCP Bridge CRUD (Rules & Commands) ──
  const handleEnableAiBridge = () => {
    if (!activeSite) return;
    const blank: TradingAiBridgeProfile = {
      connectedTo: `Antigravity × ${activeSite.short} MCP`,
      statusBadges: ['MCP Connesso'],
      rulesHeading: 'Permessi & Regole operative',
      rules: [],
      commandsHeading: 'Cosa posso fare ora',
      commands: [],
    };
    updateActiveSite((site) => ({ ...site, aiBridge: blank }), 'Pannello AI / MCP attivato');
    setAiBridgeOpen(true);
  };

  const handleAddAiRule = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newAiRuleTitle.trim();
    const detail = newAiRuleDetail.trim();
    if (!title || !detail || !activeSite?.aiBridge) return;
    const badgeText =
      newAiRuleBadge.trim() ||
      (newAiRuleStatus === 'blocked'
        ? 'NO via MCP'
        : newAiRuleStatus === 'allowed'
          ? 'Consentito'
          : 'Solo conferma manuale');
    const rule: TradingAiRuleItem = {
      id: `airule-${Date.now()}`,
      title,
      status: newAiRuleStatus,
      badgeText,
      detail,
    };
    updateActiveSite(
      (site) =>
        site.aiBridge
          ? {
              ...site,
              aiBridge: {
                ...site.aiBridge,
                rules: [...site.aiBridge.rules, rule],
              },
            }
          : site,
      'Regola AI aggiunta'
    );
    setNewAiRuleTitle('');
    setNewAiRuleBadge('');
    setNewAiRuleDetail('');
    setShowAddAiRule(false);
  };

  const handleEditAiRule = (
    ruleId: string,
    field: 'title' | 'badgeText' | 'detail',
    value: string
  ) => {
    updateActiveSite((site) =>
      site.aiBridge
        ? {
            ...site,
            aiBridge: {
              ...site.aiBridge,
              rules: site.aiBridge.rules.map((r) =>
                r.id === ruleId ? { ...r, [field]: value } : r
              ),
            },
          }
        : site
    );
  };

  const handleDeleteAiRule = (ruleId: string) => {
    updateActiveSite(
      (site) =>
        site.aiBridge
          ? {
              ...site,
              aiBridge: {
                ...site.aiBridge,
                rules: site.aiBridge.rules.filter((r) => r.id !== ruleId),
              },
            }
          : site,
      'Regola AI rimossa'
    );
  };

  const handleAddAiCommand = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newAiCmdTitle.trim();
    const detail = newAiCmdDetail.trim();
    if (!title || !detail || !activeSite?.aiBridge) return;
    const costLabel = newAiCmdCost.trim() || 'Gratuito';
    const cmd: TradingAiCommandItem = {
      id: `aicmd-${Date.now()}`,
      title,
      toolName: newAiCmdTool.trim() || 'mcp_tool',
      costLabel,
      isFree: /gratuit|free/i.test(costLabel),
      detail,
      promptTemplate: `Usa ${activeSite.short} (${newAiCmdTool.trim() || title}): ${detail}`,
    };
    updateActiveSite(
      (site) =>
        site.aiBridge
          ? {
              ...site,
              aiBridge: {
                ...site.aiBridge,
                commands: [...site.aiBridge.commands, cmd],
              },
            }
          : site,
      'Comando AI aggiunto'
    );
    setNewAiCmdTitle('');
    setNewAiCmdTool('');
    setNewAiCmdCost('Gratuito');
    setNewAiCmdDetail('');
    setShowAddAiCmd(false);
  };

  const handleEditAiCommand = (
    cmdId: string,
    field: 'title' | 'toolName' | 'costLabel' | 'detail',
    value: string
  ) => {
    updateActiveSite((site) =>
      site.aiBridge
        ? {
            ...site,
            aiBridge: {
              ...site.aiBridge,
              commands: site.aiBridge.commands.map((c) =>
                c.id === cmdId
                  ? {
                      ...c,
                      [field]: value,
                      isFree:
                        field === 'costLabel'
                          ? /gratuit|free/i.test(value)
                          : c.isFree,
                    }
                  : c
              ),
            },
          }
        : site
    );
  };

  const handleDeleteAiCommand = (cmdId: string) => {
    updateActiveSite(
      (site) =>
        site.aiBridge
          ? {
              ...site,
              aiBridge: {
                ...site.aiBridge,
                commands: site.aiBridge.commands.filter((c) => c.id !== cmdId),
              },
            }
          : site,
      'Comando AI rimosso'
    );
  };

  const handleCopyCommandPrompt = (cmd: TradingAiCommandItem) => {
    const text =
      cmd.promptTemplate ||
      `Usa ${activeSite?.short || 'AI'} (${cmd.toolName}): ${cmd.title}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedCmdId(cmd.id);
    flashSaved('Prompt copiato per Antigravity');
    window.setTimeout(() => {
      setCopiedCmdId((prev) => (prev === cmd.id ? null : prev));
    }, 1800);
  };

  const handleDeleteNote = (noteId: string) => {
    updateActiveSite(
      (site) => ({
        ...site,
        notes: (site.notes || []).filter((n) => n.id !== noteId),
      }),
      'Nota eliminata'
    );
  };

  // Unified deduplicated list of ALL websites for this site (Generale + Sections + Tasks)
  const resourceImageKey = (img: TradingGalleryImage, scope = 'overview') => `${scope === 'overview' ? '' : `section:${scope}:`}image:${img.id || img.url}`;
  const resourceLinkKey = (link: TradingCompanionSite, scope = 'overview') => `${scope === 'overview' ? '' : `section:${scope}:`}link:${normalizeWebsiteKey(link)}`;
  const resourceDisplay = activeSite?.resourceDisplay || {};
  const resourceIsVisible = (key: string) => isEditMode || !resourceDisplay[key]?.hidden;
  const resourceIsStarred = (key: string, legacy = false) => resourceDisplay[key]?.starred ?? legacy;
  const sortResources = <T,>(items: T[], keyOf: (item: T) => string, legacy?: (item: T) => boolean) =>
    items.filter((item) => resourceIsVisible(keyOf(item)))
      .sort((a, b) => Number(resourceIsStarred(keyOf(b), legacy?.(b))) - Number(resourceIsStarred(keyOf(a), legacy?.(a))));
  const toggleResourceDisplay = (key: string, property: 'starred' | 'hidden', legacy = false) => {
    updateActiveSite((site) => {
      const previous = site.resourceDisplay?.[key] || {};
      return { ...site, resourceDisplay: { ...site.resourceDisplay, [key]: {
        ...previous, [property]: property === 'starred' ? !resourceIsStarred(key, legacy) : !previous.hidden,
      } } };
    }, property === 'starred' ? 'Stella risorsa aggiornata' : 'Visibilità risorsa aggiornata');
  };
  const resourceItemSize = (scope: string, kind: 'repo' | 'website' | 'images') =>
    activeSite?.resourceItemSizes?.[scope]?.[kind] || 2;
  const renderResourceSizeSelector = (scope: string, kind: 'repo' | 'website' | 'images') => (
    <label className="tvw-resource-size-control" title={`Dimensione ${kind === 'images' ? 'foto' : kind} dentro Risorse`}>
      <span className="sr-only">Dimensione {kind === 'images' ? 'foto' : kind}</span>
      <select aria-label={`Dimensione ${kind === 'images' ? 'foto' : kind} nelle Risorse`} value={resourceItemSize(scope, kind)} onChange={(event) => {
        const size = Number(event.target.value);
        updateActiveSite((site) => ({ ...site, resourceItemSizes: {
          ...site.resourceItemSizes,
          [scope]: { ...site.resourceItemSizes?.[scope], [kind]: size },
        } }), 'Dimensione risorse aggiornata');
      }}>
        {[1, 1.5, 2, 2.5, 3, 4].map((size) => <option key={size} value={size}>{size}</option>)}
      </select>
    </label>
  );

  const allSiteWebsites = useMemo(() => {
    if (!activeSite) return [];
    const byKey = new Map<string, TradingCompanionSite>();
    const list: TradingCompanionSite[] = [];
    const pushUnique = (w: TradingCompanionSite) => {
      const key = normalizeWebsiteKey(w);
      const prev = byKey.get(key);
      if (prev) {
        const mergedTags = [...getResourceTags(prev)];
        for (const tag of getResourceTags(w)) {
          if (!mergedTags.some((existing) => existing.name.toLocaleLowerCase() === tag.name.toLocaleLowerCase())) mergedTags.push(tag);
        }
        if ((!prev.description && w.description) || (!prev.kind && w.kind) || mergedTags.length > getResourceTags(prev).length) {
          const merged: TradingCompanionSite = {
            ...prev,
            kind: prev.kind || w.kind,
            description: prev.description || w.description,
            tags: mergedTags,
          };
          byKey.set(key, merged);
          const idx = list.indexOf(prev);
          if (idx >= 0) list[idx] = merged;
        }
        return;
      }
      byKey.set(key, w);
      list.push(w);
    };
    for (const c of activeSite.companions || []) pushUnique(c);
    for (const s of collectWorkingsSources(activeSite.workings)) pushUnique(s);
    for (const w of collectSectionTaskLinks(activeSite.generalTasks || [])) pushUnique(w);
    for (const sec of activeSite.sections || []) {
      for (const w of sec.websites || []) pushUnique(w);
      for (const s of collectWorkingsSources(sec.workings)) pushUnique(s);
      for (const w of collectSectionTaskLinks(sec.tasks || [])) pushUnique(w);
    }
    return list.filter((w) => isEditMode || !activeSite.resourceDisplay?.[resourceLinkKey(w)]?.hidden)
      .sort((a, b) => Number(Boolean(activeSite.resourceDisplay?.[resourceLinkKey(b)]?.starred)) - Number(Boolean(activeSite.resourceDisplay?.[resourceLinkKey(a)]?.starred)));
  }, [activeSite, isEditMode]);

  const allSiteOnlyWebsites = useMemo(
    () => allSiteWebsites.filter((w) => !isRepositoryCompanion(w)),
    [allSiteWebsites]
  );

  const allSiteRepositories = useMemo(
    () => allSiteWebsites.filter((w) => isRepositoryCompanion(w)),
    [allSiteWebsites]
  );

  type ResourceOriginBadge = {
    id: string;
    label: string;
    color: string;
    kind: 'section' | 'funzionamento' | 'task' | 'tag';
    sectionId?: string;
    taskId?: string;
    filterTag?: string;
    title: string;
  };

  const resourceOriginsByWebsiteKey = useMemo(() => {
    const map = new Map<string, ResourceOriginBadge[]>();
    if (!activeSite) return map;
    const addBadge = (w: TradingCompanionSite, badge: ResourceOriginBadge) => {
      const key = normalizeWebsiteKey(w);
      if (!key) return;
      const list = map.get(key) || [];
      const dupKey = `${badge.kind}:${badge.label.trim().toLocaleLowerCase()}`;
      if (list.some((b) => `${b.kind}:${b.label.trim().toLocaleLowerCase()}` === dupKey)) return;
      list.push(badge);
      map.set(key, list);
    };
    const addCustomTags = (w: TradingCompanionSite) => {
      for (const t of getResourceTags(w)) {
        addBadge(w, {
          id: `tag-${t.name}`,
          label: t.name,
          color: t.color || w.color || '#38bdf8',
          kind: 'tag',
          filterTag: t.name,
          title: `Filtra per tag "${t.name}"`,
        });
      }
    };
    const secById = new Map((activeSite.sections || []).map((s) => [s.id, s]));
    const addLinkedSectionBadges = (w: TradingCompanionSite) => {
      for (const sid of w.linkedSectionIds || []) {
        const linkedSec = secById.get(sid);
        if (!linkedSec) continue;
        addBadge(w, {
          id: `sec-${linkedSec.id}`,
          label: linkedSec.title,
          color: linkedSec.color || '#a3ff12',
          kind: 'section',
          sectionId: linkedSec.id,
          title: `Apri cartella ${linkedSec.title}`,
        });
      }
    };
    for (const c of activeSite.companions || []) {
      addLinkedSectionBadges(c);
      addCustomTags(c);
    }
    for (const wItem of getWorkingsItems(activeSite.workings)) {
      for (const src of wItem.sources || []) {
        addBadge(src, {
          id: `wrk-${wItem.id}`,
          label: FUNZIONAMENTO_TAG_NAME,
          color: FUNZIONAMENTO_TAG_COLOR,
          kind: 'funzionamento',
          filterTag: FUNZIONAMENTO_TAG_NAME,
          title: `Funzionamento: ${wItem.title}`,
        });
        if (wItem.tag?.trim()) {
          addBadge(src, {
            id: `wrktag-${wItem.tag}`,
            label: wItem.tag.trim(),
            color: taskTagColor(wItem.tagColor),
            kind: 'tag',
            filterTag: wItem.tag.trim(),
            title: `Tag "${wItem.tag.trim()}"`,
          });
        }
        addCustomTags(src);
      }
    }
    for (const t of activeSite.generalTasks || []) {
      const taskLinks = [
        ...(t.websites || []),
        ...(t.substeps || []).flatMap((sb) => sb.websites || []),
      ];
      for (const w of taskLinks) {
        addBadge(w, {
          id: `task-gen-${t.id}`,
          label: 'Tasks',
          color: '#e7c84d',
          kind: 'task',
          sectionId: GENERAL_SECTION_ID,
          taskId: t.id,
          title: `Task: ${t.text}`,
        });
        if (isTaskFromWorkings(t)) {
          addBadge(w, {
            id: `task-wrk-${t.id}`,
            label: FUNZIONAMENTO_TAG_NAME,
            color: FUNZIONAMENTO_TAG_COLOR,
            kind: 'funzionamento',
            filterTag: FUNZIONAMENTO_TAG_NAME,
            title: `Funzionamento · Task: ${t.text}`,
          });
        }
        if (t.tag?.trim()) {
          addBadge(w, {
            id: `tasktag-${t.tag}`,
            label: t.tag.trim(),
            color: taskTagColor(t.tagColor),
            kind: 'tag',
            filterTag: t.tag.trim(),
            title: `Tag "${t.tag.trim()}"`,
          });
        }
        addCustomTags(w);
      }
    }
    for (const sec of activeSite.sections || []) {
      const secBadge: ResourceOriginBadge = {
        id: `sec-${sec.id}`,
        label: sec.title,
        color: sec.color || '#a3ff12',
        kind: 'section',
        sectionId: sec.id,
        title: `Apri cartella ${sec.title}`,
      };
      for (const w of sec.websites || []) {
        addBadge(w, secBadge);
        addLinkedSectionBadges(w);
        addCustomTags(w);
      }
      for (const wItem of getWorkingsItems(sec.workings)) {
        for (const src of wItem.sources || []) {
          addBadge(src, secBadge);
          addBadge(src, {
            id: `wrk-${sec.id}-${wItem.id}`,
            label: FUNZIONAMENTO_TAG_NAME,
            color: FUNZIONAMENTO_TAG_COLOR,
            kind: 'funzionamento',
            filterTag: FUNZIONAMENTO_TAG_NAME,
            title: `Funzionamento (${sec.title}): ${wItem.title}`,
          });
          if (wItem.tag?.trim()) {
            addBadge(src, {
              id: `wrktag-${wItem.tag}`,
              label: wItem.tag.trim(),
              color: taskTagColor(wItem.tagColor),
              kind: 'tag',
              filterTag: wItem.tag.trim(),
              title: `Tag "${wItem.tag.trim()}"`,
            });
          }
          addCustomTags(src);
        }
      }
      for (const t of sec.tasks || []) {
        const taskLinks = [
          ...(t.websites || []),
          ...(t.substeps || []).flatMap((sb) => sb.websites || []),
        ];
        for (const w of taskLinks) {
          addBadge(w, secBadge);
          addBadge(w, {
            id: `task-${sec.id}-${t.id}`,
            label: 'Tasks',
            color: '#e7c84d',
            kind: 'task',
            sectionId: sec.id,
            taskId: t.id,
            title: `Task (${sec.title}): ${t.text}`,
          });
          if (isTaskFromWorkings(t)) {
            addBadge(w, {
              id: `task-wrk-${t.id}`,
              label: FUNZIONAMENTO_TAG_NAME,
              color: FUNZIONAMENTO_TAG_COLOR,
              kind: 'funzionamento',
              filterTag: FUNZIONAMENTO_TAG_NAME,
              title: `Funzionamento · Task: ${t.text}`,
            });
          }
          if (t.tag?.trim()) {
            addBadge(w, {
              id: `tasktag-${t.tag}`,
              label: t.tag.trim(),
              color: taskTagColor(t.tagColor),
              kind: 'tag',
              filterTag: t.tag.trim(),
              title: `Tag "${t.tag.trim()}"`,
            });
          }
          addCustomTags(w);
        }
      }
    }
    return map;
  }, [activeSite]);

  const resourceOriginsByImageKey = useMemo(() => {
    const map = new Map<string, ResourceOriginBadge[]>();
    if (!activeSite) return map;
    const addBadge = (img: TradingGalleryImage, badge: ResourceOriginBadge) => {
      const key = img.id || img.url;
      if (!key) return;
      const list = map.get(key) || [];
      const dupKey = `${badge.kind}:${badge.label.trim().toLocaleLowerCase()}`;
      if (list.some((b) => `${b.kind}:${b.label.trim().toLocaleLowerCase()}` === dupKey)) return;
      list.push(badge);
      map.set(key, list);
    };
    const addCustomTags = (img: TradingGalleryImage) => {
      for (const t of getResourceTags(img)) {
        addBadge(img, {
          id: `tag-${t.name}`,
          label: t.name,
          color: t.color || '#c084fc',
          kind: 'tag',
          filterTag: t.name,
          title: `Filtra per tag "${t.name}"`,
        });
      }
    };
    for (const img of activeSite.gallery || []) {
      addCustomTags(img);
    }
    for (const t of activeSite.generalTasks || []) {
      for (const img of t.images || []) {
        addBadge(img, {
          id: `task-gen-${t.id}`,
          label: 'Tasks',
          color: '#e7c84d',
          kind: 'task',
          sectionId: GENERAL_SECTION_ID,
          taskId: t.id,
          title: `Task: ${t.text}`,
        });
        if (isTaskFromWorkings(t)) {
          addBadge(img, {
            id: `task-wrk-${t.id}`,
            label: FUNZIONAMENTO_TAG_NAME,
            color: FUNZIONAMENTO_TAG_COLOR,
            kind: 'funzionamento',
            filterTag: FUNZIONAMENTO_TAG_NAME,
            title: `Funzionamento · Task: ${t.text}`,
          });
        }
        if (t.tag?.trim()) {
          addBadge(img, {
            id: `tasktag-${t.tag}`,
            label: t.tag.trim(),
            color: taskTagColor(t.tagColor),
            kind: 'tag',
            filterTag: t.tag.trim(),
            title: `Tag "${t.tag.trim()}"`,
          });
        }
        addCustomTags(img);
      }
    }
    for (const sec of activeSite.sections || []) {
      const secBadge: ResourceOriginBadge = {
        id: `sec-${sec.id}`,
        label: sec.title,
        color: sec.color || '#a3ff12',
        kind: 'section',
        sectionId: sec.id,
        title: `Apri cartella ${sec.title}`,
      };
      const cover = coverResourceImage(sec);
      if (cover) addCustomTags(cover);
      for (const img of sec.images || []) {
        addBadge(img, secBadge);
        addCustomTags(img);
      }
      for (const t of sec.tasks || []) {
        for (const img of t.images || []) {
          addBadge(img, secBadge);
          addBadge(img, {
            id: `task-${sec.id}-${t.id}`,
            label: 'Tasks',
            color: '#e7c84d',
            kind: 'task',
            sectionId: sec.id,
            taskId: t.id,
            title: `Task (${sec.title}): ${t.text}`,
          });
          if (isTaskFromWorkings(t)) {
            addBadge(img, {
              id: `task-wrk-${t.id}`,
              label: FUNZIONAMENTO_TAG_NAME,
              color: FUNZIONAMENTO_TAG_COLOR,
              kind: 'funzionamento',
              filterTag: FUNZIONAMENTO_TAG_NAME,
              title: `Funzionamento · Task: ${t.text}`,
            });
          }
          if (t.tag?.trim()) {
            addBadge(img, {
              id: `tasktag-${t.tag}`,
              label: t.tag.trim(),
              color: taskTagColor(t.tagColor),
              kind: 'tag',
              filterTag: t.tag.trim(),
              title: `Tag "${t.tag.trim()}"`,
            });
          }
          addCustomTags(img);
        }
      }
    }
    return map;
  }, [activeSite]);

  const renderResourceOriginBadges = (badges: ResourceOriginBadge[]) => {
    if (!badges.length) return null;
    return (
      <div className="tvw-resource-origin-tags">
        {badges.map((badge) => {
          const isFilterActive =
            Boolean(badge.filterTag) &&
            selectedTagFilter?.toLocaleLowerCase() === badge.filterTag?.trim().toLocaleLowerCase();
          return (
            <button
              key={badge.id}
              type="button"
              className={`tvw-child-origin-tag tvw-task-tag is-clickable ${badge.kind === 'funzionamento' ? 'tvw-funzionamento-tag' : ''} ${isFilterActive ? 'is-active-filter' : ''}`}
              style={{ '--child-accent': badge.color } as React.CSSProperties}
              title={badge.title}
              onClick={(e) => {
                e.stopPropagation();
                if (badge.kind === 'section' && badge.sectionId && activeSite) {
                  handleSelectLeftNode(activeSite.id, badge.sectionId);
                } else if (badge.kind === 'task' && badge.sectionId && activeSite) {
                  if (badge.sectionId !== GENERAL_SECTION_ID) {
                    handleSelectLeftNode(activeSite.id, badge.sectionId);
                  } else {
                    handleSelectLeftNode(activeSite.id, null);
                  }
                  if (badge.taskId) {
                    setExpandedTaskIds((prev) => ({ ...prev, [badge.taskId!]: true }));
                  }
                } else if (badge.filterTag) {
                  handleToggleTagFilter(badge.filterTag);
                }
              }}
            >
              {badge.kind === 'funzionamento' ? (
                <Cpu size={10} />
              ) : badge.kind === 'task' ? (
                <Check size={10} />
              ) : (
                <span className="tvw-child-origin-dot" />
              )}
              {badge.label}
            </button>
          );
        })}
      </div>
    );
  };

  // Unified deduplicated list of ALL images for this site (Generale + Sections + Tasks)
  type AggregatedImageEntry = {
    key: string;
    img: TradingGalleryImage;
    originKind: 'general' | 'section' | 'task' | 'cover';
    sectionId?: string;
    taskId?: string;
    tagLabel?: string;
    tagColor?: string;
  };

  const allSiteImages = useMemo<AggregatedImageEntry[]>(() => {
    if (!activeSite) return [];
    const seen = new Set<string>();
    const list: AggregatedImageEntry[] = [];
    const pushUnique = (entry: AggregatedImageEntry) => {
      const k = entry.img.id || entry.img.url;
      if (!k || seen.has(k)) return;
      seen.add(k);
      list.push(entry);
    };
    for (const img of activeSite.gallery || []) {
      pushUnique({ key: `gen-${img.id}`, img, originKind: 'general' });
    }
    for (const t of activeSite.generalTasks || []) {
      for (const img of t.images || []) {
        pushUnique({
          key: `task-${GENERAL_SECTION_ID}-${t.id}-${img.id}`,
          img,
          originKind: 'task',
          sectionId: GENERAL_SECTION_ID,
          taskId: t.id,
          tagLabel: t.text,
          tagColor: activeSite.color,
        });
      }
    }
    for (const sec of activeSite.sections || []) {
      const cover = coverResourceImage(sec);
      if (cover) pushUnique({ key: `cover-${sec.id}`, img: cover, originKind: 'cover', sectionId: sec.id, tagLabel: sec.title, tagColor: sec.color });
      for (const img of sec.images || []) {
        pushUnique({
          key: `sec-${sec.id}-${img.id}`,
          img,
          originKind: 'section',
          sectionId: sec.id,
          tagLabel: sec.title,
          tagColor: sec.color,
        });
      }
      for (const t of sec.tasks || []) {
        for (const img of t.images || []) {
          pushUnique({
            key: `task-${sec.id}-${t.id}-${img.id}`,
            img,
            originKind: 'task',
            sectionId: sec.id,
            taskId: t.id,
            tagLabel: t.text,
            tagColor: sec.color,
          });
        }
      }
    }
    return list.filter((entry) => isEditMode || !activeSite.resourceDisplay?.[resourceImageKey(entry.img)]?.hidden)
      .sort((a, b) => Number(activeSite.resourceDisplay?.[resourceImageKey(b.img)]?.starred ?? b.img.kind === 'result') - Number(activeSite.resourceDisplay?.[resourceImageKey(a.img)]?.starred ?? a.img.kind === 'result'));
  }, [activeSite, isEditMode]);

  const handleJumpToImageOrigin = (entry: AggregatedImageEntry) => {
    if (!entry.sectionId) return;
    const secId = entry.sectionId;
    setCollapsedSectionIds((prev) => ({ ...prev, [secId]: false }));
    if (entry.taskId) {
      setExpandedTaskIds((prev) => ({ ...prev, [entry.taskId!]: true }));
    }
    setSelectedPillKeys([secId]);
    window.setTimeout(() => {
      document
        .getElementById(`tvw-sec-${secId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 30);
  };

  const handleRemoveAggregatedImage = (entry: AggregatedImageEntry) => {
    if (entry.originKind === 'cover') {
      updateActiveSite((site) => entry.sectionId
        ? { ...site, sections: site.sections.map((section) => section.id === entry.sectionId ? { ...section, coverImageUrl: undefined, coverSourceUrl: undefined } : section) }
        : { ...site, coverImageUrl: undefined, coverSourceUrl: undefined }, 'Copertina rimossa');
    } else if (entry.originKind === 'general') {
      handleRemoveGalleryImage(entry.img.id);
    } else if (entry.originKind === 'section' && entry.sectionId) {
      handleRemoveSectionImage(entry.sectionId, entry.img.id);
    } else if (entry.originKind === 'task' && entry.sectionId && entry.taskId) {
      handleRemoveTaskImage(entry.sectionId, entry.taskId, entry.img.id);
    }
  };

  const renderGalleryImageCard = (entry: AggregatedImageEntry, scope = 'overview') => {
    const imgKey = entry.img.id || entry.img.url;
    const displayKey = resourceImageKey(entry.img, scope);
    const starred = resourceIsStarred(displayKey, scope === 'overview' && entry.img.kind === 'result');
    const hidden = Boolean(resourceDisplay[displayKey]?.hidden);
    const originBadges = resourceOriginsByImageKey.get(imgKey) || [];
    return (
    <div key={entry.key} className={`tvw-film-card is-sm tvw-resource-image-card ${starred ? 'is-result-image' : ''} ${hidden ? 'is-resource-hidden' : ''}`}>
      <button
        type="button"
        className="tvw-film-img-btn"
        onClick={() =>
          setLightbox({
            url: entry.img.url,
            title: entry.tagLabel
              ? `${entry.tagLabel} · ${entry.img.caption}`
              : entry.img.caption,
          })
        }
        title="Ingrandisci immagine"
      >
        <img src={entry.img.url} alt={entry.img.caption} loading="lazy" decoding="async" />
        <span className="tvw-zoom-pill">
          <Maximize2 size={10} /> Zoom
        </span>
      </button>
      {entry.img.caption && <div className="tvw-resource-image-caption" title={entry.img.caption}>{entry.img.caption}</div>}
      {originBadges.length > 0 && renderResourceOriginBadges(originBadges)}
      <span className="tvw-resource-kind-tag">FOTO</span>
      <div className="tvw-resource-display-actions">
        <button type="button" aria-pressed={starred} aria-label={starred ? 'Rimuovi stella' : 'Aggiungi stella'} title={starred ? 'Rimuovi stella' : 'Aggiungi stella'} className={starred ? 'is-starred' : ''} onClick={() => toggleResourceDisplay(displayKey, 'starred', scope === 'overview' && entry.img.kind === 'result')}><Star size={14} fill={starred ? 'currentColor' : 'none'} /></button>
        <button type="button" aria-pressed={hidden} aria-label={hidden ? 'Mostra risorsa' : 'Nascondi risorsa'} title={hidden ? 'Mostra' : 'Nascondi'} onClick={() => toggleResourceDisplay(displayKey, 'hidden')}>{hidden ? <Eye size={14} /> : <EyeOff size={14} />}</button>
      </div>
      <button
        type="button"
        className="tvw-film-del"
        title={entry.originKind === 'cover' ? 'Rimuovi copertina dalla card' : 'Elimina immagine'}
        aria-label={entry.originKind === 'cover' ? 'Rimuovi copertina dalla card' : 'Elimina immagine'}
        onClick={() => handleRemoveAggregatedImage(entry)}
      >
        <X size={11} />
      </button>
    </div>
    );
  };

  const availableVaultCompanions = useMemo(() => {
    if (!activeSite) return [];
    const existingIds = new Set(
      allSiteWebsites.map((c) => c.linkedSiteId).filter(Boolean)
    );
    return sites.filter((s) => s.id !== activeSite.id && !existingIds.has(s.id));
  }, [sites, activeSite, allSiteWebsites]);

  const otherVaultSites = useMemo(
    () => (activeSite ? sites.filter((s) => s.id !== activeSite.id) : sites),
    [sites, activeSite]
  );

  const handleToggleAddCompanion = (target: 'website' | 'repo') => {
    if (addCompanionTarget === target) {
      setAddCompanionTarget(null);
      setCompanionLinkedSectionIds([]);
      return;
    }
    if (target === 'repo') {
      setOvReposOpen(true);
      setCompanionMode('external');
      setCompanionExtKind('repo');
    } else {
      setOvWebsitesOpen(true);
      setCompanionMode(availableVaultCompanions.length > 0 ? 'vault' : 'external');
      setCompanionExtKind('auto');
    }
    setCompanionLinkedSectionIds([]);
    setAddCompanionTarget(target);
  };

  const handleAddCompanion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSite) return;
    const rawEntry = buildCompanionFromForm(
      companionMode,
      companionPickId || availableVaultCompanions[0]?.id || '',
      companionExtName,
      companionExtUrl,
      'IN USO',
      allSiteWebsites.length,
      companionExtKind,
      companionExtDesc
    );
    if (!rawEntry) return;
    const selectedLinkedIds = Array.from(new Set(companionLinkedSectionIds));
    const entry: TradingCompanionSite = {
      ...rawEntry,
      ...(companionTagsDraft.length ? { tags: companionTagsDraft.map((tag) => ({ ...tag })) } : {}),
      ...(selectedLinkedIds.length > 0 ? { linkedSectionIds: selectedLinkedIds } : {}),
    };
    const isRepo = isRepositoryCompanion(entry);
    updateActiveSite(
      (site) => saveResourceTags({
        ...site,
        companions: mergeCompanionIfMissing(site.companions || [], entry),
      }, companionTagsDraft),
      selectedLinkedIds.length > 0
        ? `${isRepo ? 'Repository' : 'Sito'} collegato (${selectedLinkedIds.length} ${selectedLinkedIds.length === 1 ? 'sezione' : 'sezioni'})`
        : isRepo
          ? 'Repository collegato'
          : 'Sito collegato'
    );
    setCompanionPickId('');
    setCompanionExtName('');
    setCompanionExtUrl('');
    setCompanionExtKind('auto');
    setCompanionExtDesc('');
    setCompanionTagsDraft([]);
    setCompanionLinkedSectionIds([]);
    setAddCompanionTarget(null);
  };

  const handleStartEditCompanion = (comp: TradingCompanionSite) => {
    const key = normalizeWebsiteKey(comp);
    const existingTags = getResourceTags(comp);
    setEditingCompanionKey(key);
    setEditCompName(comp.name);
    setEditCompUrl(comp.url);
    setEditCompKind(comp.kind || inferCompanionKind(comp.url, comp.name));
    setEditCompDesc(comp.description || '');
    setEditCompTag(existingTags.map((t) => t.name).join(', '));
    setEditCompTagColor(existingTags[0]?.color || comp.tagColor || (comp.kind === 'repo' ? '#38bdf8' : '#a3ff12'));
  };

  const handleSaveEditedCompanion = (e: React.FormEvent, original: TradingCompanionSite) => {
    e.preventDefault();
    const origKey = normalizeWebsiteKey(original);
    const rawUrl = editCompUrl.trim() || original.url;
    const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const cleanName = editCompName.trim() || original.name;
    const cleanDesc = editCompDesc.trim();
    const parsedTagNames = Array.from(
      new Map(
        editCompTag
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
          .map((t) => [t.toLocaleLowerCase(), t])
      ).values()
    );
    const existingColorMap = new Map(
      getResourceTags(original).map((t) => [t.name.toLocaleLowerCase(), t.color])
    );
    const fallbackColor = taskTagColor(editCompTagColor);
    const nextTagObjects = parsedTagNames.map((name, idx) => ({
      name,
      color:
        idx === 0
          ? fallbackColor
          : existingColorMap.get(name.toLocaleLowerCase()) ||
            projectTaskTags.find((pt) => pt.name.toLocaleLowerCase() === name.toLocaleLowerCase())?.color ||
            fallbackColor,
    }));

    const patchItem = (item: TradingCompanionSite): TradingCompanionSite =>
      normalizeWebsiteKey(item) === origKey
        ? {
            ...item,
            name: cleanName,
            url: normalizedUrl,
            kind: editCompKind,
            description: cleanDesc,
            tag: nextTagObjects[0]?.name,
            tagColor: nextTagObjects[0]?.color,
            tags: nextTagObjects.length > 0 ? nextTagObjects : undefined,
          }
        : item;

    updateActiveSite(
      (site) => {
        const mergedTaskTags = [...(site.taskTags || [])];
        for (const tagObj of nextTagObjects) {
          const idx = mergedTaskTags.findIndex(
            (t) => t.name.trim().toLocaleLowerCase() === tagObj.name.toLocaleLowerCase()
          );
          if (idx >= 0) mergedTaskTags[idx] = { name: tagObj.name, color: tagObj.color };
          else mergedTaskTags.push(tagObj);
        }
        const patchWorkings = (w?: TradingWorkingsConfig): TradingWorkingsConfig | undefined =>
          w
            ? {
                ...w,
                sources: (w.sources || []).map(patchItem),
                ...(Array.isArray(w.items)
                  ? { items: w.items.map((it) => ({ ...it, sources: (it.sources || []).map(patchItem) })) }
                  : {}),
              }
            : undefined;
        return {
          ...site,
          taskTags: mergedTaskTags,
          companions: (site.companions || []).map(patchItem),
          ...(site.workings ? { workings: patchWorkings(site.workings) } : {}),
          generalTasks: (site.generalTasks || []).map((t) => ({
            ...t,
            websites: (t.websites || []).map(patchItem),
            substeps: (t.substeps || []).map((sb) => ({
              ...sb,
              websites: (sb.websites || []).map(patchItem),
            })),
          })),
          sections: (site.sections || []).map((s) => ({
            ...s,
            ...(s.workings ? { workings: patchWorkings(s.workings) } : {}),
            websites: (s.websites || []).map(patchItem),
            tasks: (s.tasks || []).map((t) => ({
              ...t,
              websites: (t.websites || []).map(patchItem),
              substeps: (t.substeps || []).map((sb) => ({
                ...sb,
                websites: (sb.websites || []).map(patchItem),
              })),
            })),
          })),
        };
      },
      'Scheda link aggiornata'
    );
    setEditingCompanionKey(null);
  };

  const handleRemoveTopWebsite = (target: TradingCompanionSite) => {
    const key = normalizeWebsiteKey(target);
    const filterWorkings = (w?: TradingWorkingsConfig): TradingWorkingsConfig | undefined =>
      w
        ? {
            ...w,
            sources: (w.sources || []).filter((item) => normalizeWebsiteKey(item) !== key),
            ...(Array.isArray(w.items)
              ? {
                  items: w.items.map((it) => ({
                    ...it,
                    sources: (it.sources || []).filter((item) => normalizeWebsiteKey(item) !== key),
                  })),
                }
              : {}),
          }
        : undefined;
    updateActiveSite(
      (site) => ({
        ...site,
        companions: (site.companions || []).filter(
          (c) => normalizeWebsiteKey(c) !== key
        ),
        ...(site.workings ? { workings: filterWorkings(site.workings) } : {}),
        generalTasks: (site.generalTasks || []).map((t) => ({
          ...t,
          websites: (t.websites || []).filter((w) => normalizeWebsiteKey(w) !== key),
          substeps: (t.substeps || []).map((sb) => ({
            ...sb,
            websites: (sb.websites || []).filter((w) => normalizeWebsiteKey(w) !== key),
          })),
        })),
        sections: (site.sections || []).map((s) => ({
          ...s,
          ...(s.workings ? { workings: filterWorkings(s.workings) } : {}),
          websites: (s.websites || []).filter((w) => normalizeWebsiteKey(w) !== key),
          tasks: (s.tasks || []).map((t) => ({
            ...t,
            websites: (t.websites || []).filter((w) => normalizeWebsiteKey(w) !== key),
            substeps: (t.substeps || []).map((sb) => ({
              ...sb,
              websites: (sb.websites || []).filter((w) => normalizeWebsiteKey(w) !== key),
            })),
          })),
        })),
      }),
      'Sito rimosso'
    );
  };

  // ── Tags ──
  const handleCommitTagsDraft = () => {
    const parsed = tagsDraft
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    updateActiveSite((site) => ({ ...site, tags: parsed }), 'Tag aggiornati');
  };

  const handleAddQuickTags = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSite) return;
    const incoming = quickTagText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    if (incoming.length === 0) {
      setShowQuickTagInput(false);
      return;
    }
    const existingLower = new Set(activeSite.tags.map((t) => t.toLowerCase()));
    const toAdd = incoming.filter((t) => !existingLower.has(t.toLowerCase()));
    const nextTags = toAdd.length > 0 ? [...activeSite.tags, ...toAdd] : activeSite.tags;
    updateActiveSite((site) => {
      let updated: TradingVaultSite = { ...site, tags: nextTags };
      incoming.forEach((tagName) => {
        updated = saveTaskTag(updated, tagName, quickTagColor);
      });
      return updated;
    }, 'Tag aggiunto');
    setTagsDraft(nextTags.join(', '));
    setQuickTagText('');
  };

  const handleDeleteTag = (tagToRemove: string) => {
    if (!activeSite) return;
    const targetLower = tagToRemove.trim().toLocaleLowerCase();
    const nextTags = activeSite.tags.filter((t) => t.trim().toLocaleLowerCase() !== targetLower);
    const stripTaskTag = (task: TradingChecklistItem): TradingChecklistItem =>
      task.tag?.trim().toLocaleLowerCase() === targetLower
        ? { ...task, tag: undefined, tagColor: undefined }
        : task;
    updateActiveSite(
      (site) => ({
        ...site,
        tags: nextTags,
        taskTags: (site.taskTags || []).filter(
          (t) => t.name.trim().toLocaleLowerCase() !== targetLower
        ),
        generalTasks: (site.generalTasks || []).map(stripTaskTag),
        overviewHowToTasks: (site.overviewHowToTasks || []).map(stripTaskTag),
        notes: (site.notes || []).map((n) =>
          n.tag?.trim().toLocaleLowerCase() === targetLower
            ? { ...n, tag: undefined, tagColor: undefined }
            : n
        ),
        overviewHowTos: (site.overviewHowTos || []).map((h) =>
          h.tag?.trim().toLocaleLowerCase() === targetLower
            ? { ...h, tag: undefined, tagColor: undefined }
            : h
        ),
        companions: (site.companions || []).map((c) => {
          const remaining = getResourceTags(c).filter(
            (t) => t.name.trim().toLocaleLowerCase() !== targetLower
          );
          return {
            ...c,
            tag: remaining[0]?.name,
            tagColor: remaining[0]?.color,
            tags: remaining.length > 0 ? remaining : undefined,
          };
        }),
        gallery: (site.gallery || []).map((img) => {
          const remaining = getResourceTags(img).filter(
            (t) => t.name.trim().toLocaleLowerCase() !== targetLower
          );
          return {
            ...img,
            tag: remaining[0]?.name,
            tagColor: remaining[0]?.color,
            tags: remaining.length > 0 ? remaining : undefined,
          };
        }),
        sections: (site.sections || []).map((sec) => ({
          ...sec,
          tasks: (sec.tasks || []).map(stripTaskTag),
          howTos: (sec.howTos || []).map((h) =>
            h.tag?.trim().toLocaleLowerCase() === targetLower
              ? { ...h, tag: undefined, tagColor: undefined }
              : h
          ),
          websites: (sec.websites || []).map((c) => {
            const remaining = getResourceTags(c).filter(
              (t) => t.name.trim().toLocaleLowerCase() !== targetLower
            );
            return {
              ...c,
              tag: remaining[0]?.name,
              tagColor: remaining[0]?.color,
              tags: remaining.length > 0 ? remaining : undefined,
            };
          }),
          images: (sec.images || []).map((img) => {
            const remaining = getResourceTags(img).filter(
              (t) => t.name.trim().toLocaleLowerCase() !== targetLower
            );
            return {
              ...img,
              tag: remaining[0]?.name,
              tagColor: remaining[0]?.color,
              tags: remaining.length > 0 ? remaining : undefined,
            };
          }),
        })),
      }),
      'Tag eliminato'
    );
    setTagsDraft(nextTags.join(', '));
    if (selectedTagFilter?.toLocaleLowerCase() === targetLower) {
      setSelectedTagFilter(null);
    }
    if (editingTagName?.toLocaleLowerCase() === targetLower) {
      setEditingTagName(null);
      setEditingTagDraft('');
    }
  };

  const handleRenameTag = (oldName: string, rawNewName: string) => {
    if (!activeSite) return;
    const nextName = rawNewName.trim();
    setEditingTagName(null);
    setEditingTagDraft('');
    if (!nextName || nextName === oldName.trim()) return;
    const oldLower = oldName.trim().toLocaleLowerCase();
    const nextLower = nextName.toLocaleLowerCase();

    const dedupeTags = (list: string[]) => {
      const seen = new Set<string>();
      const out: string[] = [];
      for (const raw of list) {
        const replaced = raw.trim().toLocaleLowerCase() === oldLower ? nextName : raw.trim();
        const key = replaced.toLocaleLowerCase();
        if (!replaced || seen.has(key)) continue;
        seen.add(key);
        out.push(replaced);
      }
      return out;
    };

    const nextTags = dedupeTags(activeSite.tags || []);
    const renameTaskTag = (task: TradingChecklistItem): TradingChecklistItem =>
      task.tag?.trim().toLocaleLowerCase() === oldLower
        ? { ...task, tag: nextName }
        : task;

    updateActiveSite(
      (site) => {
        const mergedTaskTags: Array<{ name: string; color: string }> = [];
        const seenTaskTagKeys = new Set<string>();
        for (const entry of site.taskTags || []) {
          const renamed = entry.name.trim().toLocaleLowerCase() === oldLower ? nextName : entry.name.trim();
          const key = renamed.toLocaleLowerCase();
          if (!renamed || seenTaskTagKeys.has(key)) continue;
          seenTaskTagKeys.add(key);
          mergedTaskTags.push({ ...entry, name: renamed });
        }
        return {
          ...site,
          tags: dedupeTags(site.tags || []),
          taskTags: mergedTaskTags,
          generalTasks: (site.generalTasks || []).map(renameTaskTag),
          overviewHowToTasks: (site.overviewHowToTasks || []).map(renameTaskTag),
          notes: (site.notes || []).map((n) =>
            n.tag?.trim().toLocaleLowerCase() === oldLower ? { ...n, tag: nextName } : n
          ),
          overviewHowTos: (site.overviewHowTos || []).map((h) =>
            h.tag?.trim().toLocaleLowerCase() === oldLower ? { ...h, tag: nextName } : h
          ),
          companions: (site.companions || []).map((c) => {
            const renamed = getResourceTags(c).map((t) =>
              t.name.trim().toLocaleLowerCase() === oldLower ? { ...t, name: nextName } : t
            );
            return renamed.length > 0
              ? { ...c, tag: renamed[0].name, tagColor: renamed[0].color, tags: renamed }
              : c;
          }),
          gallery: (site.gallery || []).map((img) => {
            const renamed = getResourceTags(img).map((t) =>
              t.name.trim().toLocaleLowerCase() === oldLower ? { ...t, name: nextName } : t
            );
            return renamed.length > 0
              ? { ...img, tag: renamed[0].name, tagColor: renamed[0].color, tags: renamed }
              : img;
          }),
          sections: (site.sections || []).map((sec) => ({
            ...sec,
            tasks: (sec.tasks || []).map(renameTaskTag),
            howTos: (sec.howTos || []).map((h) =>
              h.tag?.trim().toLocaleLowerCase() === oldLower ? { ...h, tag: nextName } : h
            ),
            websites: (sec.websites || []).map((c) => {
              const renamed = getResourceTags(c).map((t) =>
                t.name.trim().toLocaleLowerCase() === oldLower ? { ...t, name: nextName } : t
              );
              return renamed.length > 0
                ? { ...c, tag: renamed[0].name, tagColor: renamed[0].color, tags: renamed }
                : c;
            }),
            images: (sec.images || []).map((img) => {
              const renamed = getResourceTags(img).map((t) =>
                t.name.trim().toLocaleLowerCase() === oldLower ? { ...t, name: nextName } : t
              );
              return renamed.length > 0
                ? { ...img, tag: renamed[0].name, tagColor: renamed[0].color, tags: renamed }
                : img;
            }),
          })),
        };
      },
      'Tag rinominato'
    );

    setTagsDraft(nextTags.join(', '));
    if (selectedTagFilter?.toLocaleLowerCase() === oldLower || selectedTagFilter?.toLocaleLowerCase() === nextLower) {
      setSelectedTagFilter(nextName);
    }
  };

  // ── Delete / Restore Sites ──
  const handleDeleteSite = (id: string) => {
    const next = sites.filter((s) => s.id !== id);
    persistSites(next, 'Sito eliminato');
    if (selectedSiteId === id) {
      setSelectedSiteId(next[0]?.id || '');
    }
    setConfirmDeleteSiteId(null);
    setConfirmDeleteSectionId(null);
    setIsEditMode(false);
  };

  const handleRestoreDefaults = () => {
    persistSites(DEFAULT_TRADING_VAULT_SITES, 'Siti ripristinati');
    setSelectedSiteId(DEFAULT_TRADING_VAULT_SITES[0].id);
  };

  const renderSelectedTagView = () => {
    if (!activeSite || !selectedTagFilter) return null;
    const targetKey = selectedTagFilter.trim().toLocaleLowerCase();
    const tagEntry = heroTagCatalog.find((t) => t.name.toLocaleLowerCase() === targetKey);
    const displayTag = tagEntry?.name || selectedTagFilter;
    const tagAccent = tagEntry?.color || activeSite.color || '#A3FF12';

    const matchTag = (raw?: string) => (raw || '').trim().toLocaleLowerCase() === targetKey;
    const isFunzionamentoFilter = targetKey === FUNZIONAMENTO_TAG_NAME.toLocaleLowerCase();
    const matchTaskTag = (t: TradingChecklistItem) =>
      matchTag(t.tag) || (isFunzionamentoFilter && isTaskFromWorkings(t));

    const matchingGeneralTasks = (activeSite.generalTasks || []).filter(matchTaskTag);
    const matchingOverviewHowToTasks = (activeSite.overviewHowToTasks || []).filter(matchTaskTag);
    const matchingSectionTasks = (activeSite.sections || []).flatMap((sec) =>
      (sec.tasks || []).filter(matchTaskTag).map((task) => ({ sec, task }))
    );
    const matchingNotes = (activeSite.notes || []).filter((n) => matchTag(n.tag));
    const matchingHowTos: Array<{ sec: TradingSectionItem | null; item: TradingSectionHowToItem }> = [
      ...(activeSite.overviewHowTos || []).filter((h) => matchTag(h.tag)).map((item) => ({ sec: null, item })),
      ...(activeSite.sections || []).flatMap((sec) =>
        (sec.howTos || []).filter((h) => matchTag(h.tag)).map((item) => ({ sec, item }))
      ),
    ];

    const allMatchedTasks: TradingChecklistItem[] = [
      ...matchingGeneralTasks,
      ...matchingOverviewHowToTasks,
      ...matchingSectionTasks.map((x) => x.task),
    ];
    const directMatchedCompanions = [
      ...(activeSite.companions || []),
      ...collectWorkingsSources(activeSite.workings),
      ...(activeSite.sections || []).flatMap((sec) => [
        ...(sec.websites || []),
        ...collectWorkingsSources(sec.workings),
        ...collectSectionTaskLinks(sec.tasks || []),
      ]),
    ].filter((c) => getResourceTags(c).some((t) => matchTag(t.name)));
    const attachedWebsites = (() => {
      const seen = new Set<string>();
      const out: TradingCompanionSite[] = [];
      for (const comp of [
        ...directMatchedCompanions,
        ...allMatchedTasks.flatMap((t) => [
          ...(t.websites || []),
          ...(t.substeps || []).flatMap((sb) => sb.websites || []),
        ]),
      ]) {
        const key = normalizeWebsiteKey(comp);
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(comp);
      }
      return sortResources(out, resourceLinkKey);
    })();
    const directMatchedImages = [
      ...(activeSite.gallery || []),
      ...(activeSite.sections || []).flatMap((sec) => sec.images || []),
      ...(activeSite.sections || []).flatMap((sec) => { const cover = coverResourceImage(sec); return cover ? [cover] : []; }),
    ].filter((img) => getResourceTags(img).some((t) => matchTag(t.name)));
    const attachedImages = (() => {
      const seen = new Set<string>();
      const out: TradingGalleryImage[] = [];
      for (const img of [...directMatchedImages, ...allMatchedTasks.flatMap((t) => t.images || [])]) {
        const key = img.id || img.url;
        if (!key || seen.has(key)) continue;
        seen.add(key);
        out.push(img);
      }
      return sortResources(out, resourceImageKey, (img) => img.kind === 'result');
    })();

    const matchingSectionsByName = (activeSite.sections || []).filter(
      (sec) => sec.title.trim().toLocaleLowerCase() === targetKey
    );

    const matchingOtherSites = sites.filter((s) => {
      if (s.id === activeSite.id) return false;
      if ((s.entryType || 'website') !== entryMode) return false;
      if ((s.tags || []).some((t) => matchTag(t))) return true;
      if ((s.taskTags || []).some((t) => matchTag(t.name))) return true;
      if ((s.generalTasks || []).some(matchTaskTag)) return true;
      if ((s.notes || []).some((n) => matchTag(n.tag))) return true;
      if ((s.sections || []).some((sec) => (sec.tasks || []).some(matchTaskTag))) return true;
      return false;
    });

    const totalTasksCount =
      matchingGeneralTasks.length + matchingOverviewHowToTasks.length + matchingSectionTasks.length;
    const totalResourcesCount = attachedWebsites.length + attachedImages.length;
    const totalLocalItems = totalTasksCount + matchingNotes.length + matchingHowTos.length + totalResourcesCount;

    return (
      <div className="tvw-tag-view-stack" style={{ '--tag-view-accent': tagAccent } as React.CSSProperties}>
        {/* 1. Tag Filter Header Card */}
        <section className="tvw-tag-view-card tvw-tag-view-head" aria-label={`Filtro tag ${displayTag}`}>
          <div className="tvw-tag-view-head-top">
            <div className="tvw-tag-view-title-group">
              <span
                className="tvw-child-origin-tag is-tag-view-badge"
                style={{ '--child-accent': tagAccent } as React.CSSProperties}
              >
                <span className="tvw-child-origin-dot" />
                {displayTag}
              </span>
              <span className="tvw-tag-view-stats">
                {totalLocalItems === 0
                  ? `Nessun elemento taggato in ${activeSite.name}`
                  : [
                      totalTasksCount > 0 ? `${totalTasksCount} ${totalTasksCount === 1 ? 'task' : 'tasks'}` : null,
                      matchingNotes.length > 0 ? `${matchingNotes.length} ${matchingNotes.length === 1 ? 'nota' : 'note'}` : null,
                      matchingHowTos.length > 0 ? `${matchingHowTos.length} come usarlo` : null,
                      totalResourcesCount > 0 ? `${totalResourcesCount} ${totalResourcesCount === 1 ? 'risorsa' : 'risorse'}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
              </span>
            </div>
            <div className="tvw-tag-view-actions">
              <button
                type="button"
                className={`tvw-sec-act-btn ${tagQuickAddMode === 'task' ? 'is-accent' : ''}`}
                onClick={() => {
                  setNewTaskTag(displayTag);
                  setNewTaskTagColor(taskTagColor(tagAccent));
                  setTagQuickAddMode((m) => (m === 'task' ? null : 'task'));
                }}
              >
                <Plus size={12} /> Task con tag
              </button>
              <button
                type="button"
                className={`tvw-sec-act-btn ${tagQuickAddMode === 'note' ? 'is-accent' : ''}`}
                onClick={() => {
                  setNewNoteTag(displayTag);
                  setNewNoteTagColor(taskTagColor(tagAccent));
                  setTagQuickAddMode((m) => (m === 'note' ? null : 'note'));
                }}
              >
                <Plus size={12} /> Nota con tag
              </button>
              <button
                type="button"
                className="tvw-btn-outline tvw-tag-view-close"
                onClick={() => {
                  setSelectedTagFilter(null);
                  setTagQuickAddMode(null);
                }}
              >
                <X size={13} /> Chiudi filtro
              </button>
            </div>
          </div>

          {tagQuickAddMode === 'task' && (
            <form
              className="tvw-quick-bar tvw-tag-view-quick-form"
              onSubmit={(e) => {
                e.preventDefault();
                const text = newTaskText.trim();
                if (!text) return;
                const resolvedColor = taskTagColor(tagAccent);
                if (overviewTaskSectionId === '__general__' || !activeSite.sections?.length) {
                  updateActiveSite(
                    (site) =>
                      saveTaskTag(
                        {
                          ...site,
                          generalTasks: [
                            ...(site.generalTasks || []),
                            {
                              id: `task-${Date.now()}`,
                              text,
                              tag: displayTag,
                              tagColor: resolvedColor,
                              done: false,
                              substeps: [],
                              images: [],
                              websites: [],
                            },
                          ],
                        },
                        displayTag,
                        resolvedColor
                      ),
                    `Task aggiunta con tag "${displayTag}"`
                  );
                } else {
                  const targetSecId = activeSite.sections.some((sec) => sec.id === overviewTaskSectionId)
                    ? overviewTaskSectionId
                    : activeSite.sections[0].id;
                  const created: TradingChecklistItem = {
                    id: `task-${Date.now()}`,
                    text,
                    tag: displayTag,
                    tagColor: resolvedColor,
                    done: false,
                    substeps: [],
                    images: [],
                    websites: [],
                  };
                  updateActiveSite(
                    (site) =>
                      saveTaskTag(
                        {
                          ...site,
                          sections: (site.sections || []).map((sec) =>
                            sec.id === targetSecId
                              ? { ...sec, tasks: [...(sec.tasks || []), created] }
                              : sec
                          ),
                        },
                        displayTag,
                        resolvedColor
                      ),
                    `Task aggiunta con tag "${displayTag}"`
                  );
                }
                setNewTaskText('');
                setTagQuickAddMode(null);
              }}
            >
              <select
                value={overviewTaskSectionId || (activeSite.sections.length ? activeSite.sections[0].id : '__general__')}
                onChange={(e) => setOverviewTaskSectionId(e.target.value)}
                aria-label="Cartella della task"
              >
                {(activeSite.sections || []).map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    {sec.title}
                  </option>
                ))}
                <option value="__general__">{activeSite.entryType === 'project' ? 'Project' : 'Website'}</option>
              </select>
              <input
                required
                type="text"
                className="tvw-overview-task-group-input"
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                placeholder={`Nuova task con tag "${displayTag}"...`}
                autoFocus
              />
              <button type="submit" className="tvw-btn-accent-solid">
                <Check size={13} /> Crea
              </button>
            </form>
          )}

          {tagQuickAddMode === 'note' && (
            <form
              className="tvw-companion-add-box tvw-tag-view-quick-form"
              onSubmit={(e) => {
                e.preventDefault();
                const text = newNoteText.trim();
                if (!text) return;
                const label = newNoteLabel.trim() || 'Oggi';
                const resolvedColor = taskTagColor(tagAccent);
                updateActiveSite(
                  (site) =>
                    saveTaskTag(
                      {
                        ...site,
                        notes: [
                          {
                            id: `note-${Date.now()}`,
                            dateLabel: label,
                            text,
                            tone: newNoteTone,
                            sectionId: newNoteSectionId || undefined,
                            tag: displayTag,
                            tagColor: resolvedColor,
                          },
                          ...(site.notes || []),
                        ],
                      },
                      displayTag,
                      resolvedColor
                    ),
                  `Nota aggiunta con tag "${displayTag}"`
                );
                setNewNoteText('');
                setNewNoteLabel('');
                setNewNoteSectionId('');
                setTagQuickAddMode(null);
              }}
            >
              <div className="tvw-ov-note-add">
                <input
                  type="text"
                  className={`tvw-ov-label-input is-tone-${newNoteTone}`}
                  value={newNoteLabel}
                  onChange={(e) => setNewNoteLabel(e.target.value)}
                  placeholder="Oggi / OCCHIO..."
                />
                {(activeSite.sections || []).length > 0 && (
                  <select
                    className="tvw-note-sec-select"
                    value={newNoteSectionId}
                    onChange={(e) => setNewNoteSectionId(e.target.value)}
                    aria-label="Sezione di riferimento"
                  >
                    <option value="">Sezione (opz.)</option>
                    {(activeSite.sections || []).map((sec) => (
                      <option key={sec.id} value={sec.id}>
                        ● {sec.title}
                      </option>
                    ))}
                  </select>
                )}
                <input
                  required
                  type="text"
                  className="tvw-ov-text-input"
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  placeholder={`Nuova nota con tag "${displayTag}"...`}
                  autoFocus
                />
                <button type="submit" className="tvw-btn-accent-solid">
                  <Check size={13} /> Salva
                </button>
              </div>
            </form>
          )}
        </section>

        {/* 2. Tagged Tasks Card */}
        {totalTasksCount > 0 && (
          <section className="tvw-tag-view-card is-tasks" aria-label={`Tasks con tag ${displayTag}`}>
            <div className="tvw-tag-view-section-head">
              <span className="orb-builder-card-icon"><Check size={15} /></span>
              <strong>Tasks ({totalTasksCount})</strong>
            </div>
            <div className="tvw-sec-tasks-list">
              {matchingGeneralTasks.map((task) => (
                <div key={task.id} className={`tvw-sec-task-card tvw-general-task-row ${task.done ? 'is-done' : ''}`}>
                  <button
                    type="button"
                    className="tvw-checkbox-btn"
                    aria-label={task.done ? 'Segna da fare' : 'Segna completato'}
                    onClick={() =>
                      updateActiveSite(
                        (site) => ({
                          ...site,
                          generalTasks: (site.generalTasks || []).map((entry) =>
                            entry.id === task.id ? { ...entry, done: !entry.done } : entry
                          ),
                        }),
                        'Task aggiornata'
                      )
                    }
                  >
                    <span className={`tvw-checkbox ${task.done ? 'is-checked' : ''}`}>
                      {task.done && <Check size={13} />}
                    </span>
                  </button>
                  <span className="tvw-general-pill-badge">{activeSite.entryType === 'project' ? 'Project' : 'Website'}</span>
                  {isTaskFromWorkings(task) && (
                    <span
                      className="tvw-child-origin-tag tvw-task-tag tvw-funzionamento-tag"
                      style={{ '--child-accent': FUNZIONAMENTO_TAG_COLOR } as React.CSSProperties}
                    >
                      <Cpu size={11} />{FUNZIONAMENTO_TAG_NAME}
                    </span>
                  )}
                  <span className="tvw-step-text">{task.text}</span>
                  <button
                    type="button"
                    className="tvw-row-del-btn"
                    title="Elimina task"
                    onClick={() =>
                      updateActiveSite(
                        (site) => ({
                          ...site,
                          generalTasks: (site.generalTasks || []).filter((entry) => entry.id !== task.id),
                        }),
                        'Task eliminata'
                      )
                    }
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
              {matchingOverviewHowToTasks.map((task) => (
                <div key={task.id} className={`tvw-sec-task-card tvw-general-task-row ${task.done ? 'is-done' : ''}`}>
                  <button
                    type="button"
                    className="tvw-checkbox-btn"
                    aria-label={task.done ? 'Segna da fare' : 'Segna completato'}
                    onClick={() =>
                      updateActiveSite(
                        (site) => ({
                          ...site,
                          overviewHowToTasks: (site.overviewHowToTasks || []).map((entry) =>
                            entry.id === task.id ? { ...entry, done: !entry.done } : entry
                          ),
                        }),
                        'Task aggiornata'
                      )
                    }
                  >
                    <span className={`tvw-checkbox ${task.done ? 'is-checked' : ''}`}>
                      {task.done && <Check size={13} />}
                    </span>
                  </button>
                  <span className="tvw-overview-task-folder">Come usarlo</span>
                  {isTaskFromWorkings(task) && (
                    <span
                      className="tvw-child-origin-tag tvw-task-tag tvw-funzionamento-tag"
                      style={{ '--child-accent': FUNZIONAMENTO_TAG_COLOR } as React.CSSProperties}
                    >
                      <Cpu size={11} />{FUNZIONAMENTO_TAG_NAME}
                    </span>
                  )}
                  <span className="tvw-step-text">{task.text}</span>
                </div>
              ))}
              {matchingSectionTasks.map(({ sec, task }) => (
                <div key={`${sec.id}-${task.id}`} className="tvw-tag-view-grouped-item">
                  {renderSectionTaskCard(
                    sec,
                    task,
                    <button
                      type="button"
                      className="tvw-note-sec-tag"
                      style={{ '--folder-tag-accent': sec.color } as React.CSSProperties}
                      title={`Apri cartella ${sec.title}`}
                      onClick={() => handleSelectLeftNode(activeSite.id, sec.id)}
                    >
                      <span className="tvw-note-sec-dot" style={{ background: sec.color }} />
                      <span>{sec.title}</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 3. Tagged Notes Card */}
        {matchingNotes.length > 0 && (
          <section className="tvw-tag-view-card is-notes" aria-label={`Note con tag ${displayTag}`}>
            <div className="tvw-tag-view-section-head">
              <span className="orb-builder-card-icon"><StickyNote size={15} /></span>
              <strong>Note ({matchingNotes.length})</strong>
            </div>
            <div className="tvw-ov-notes-list">
              {matchingNotes.map((note) => {
                const tone =
                  note.tone ||
                  (/^(occhio|attenzione|rischio|warning|stop)/i.test(note.dateLabel) ? 'rose' : 'default');
                const linkedSec = note.sectionId
                  ? (activeSite.sections || []).find((s) => s.id === note.sectionId)
                  : undefined;
                return (
                  <div key={note.id} className="tvw-ov-note-row">
                    <span className={`tvw-ov-note-date is-tone-${tone}`}>{note.dateLabel}</span>
                    {linkedSec && (
                      <button
                        type="button"
                        className="tvw-note-sec-tag"
                        style={{ '--folder-tag-accent': linkedSec.color } as React.CSSProperties}
                        onClick={() => handleSelectLeftNode(activeSite.id, linkedSec.id)}
                      >
                        <span className="tvw-note-sec-dot" style={{ background: linkedSec.color }} />
                        <span>{linkedSec.title}</span>
                      </button>
                    )}
                    <span className={`tvw-ov-note-text ${tone === 'rose' ? 'is-occhio-text' : ''}`}>
                      {note.text}
                    </span>
                    <button
                      type="button"
                      className="tvw-row-del-btn"
                      title="Elimina nota"
                      onClick={() => handleDeleteNote(note.id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 4. Tagged Come Usarlo Card */}
        {matchingHowTos.length > 0 && (
          <section className="tvw-tag-view-card is-howto" aria-label={`Come usarlo con tag ${displayTag}`}>
            <div className="tvw-tag-view-section-head">
              <span className="orb-builder-card-icon"><Zap size={15} /></span>
              <strong>Come usarlo ({matchingHowTos.length})</strong>
            </div>
            <div className="tvw-howto-list">
              {matchingHowTos.map(({ sec, item }) => {
                const secId = sec ? sec.id : '__overview__';
                const howToTasks = (sec
                  ? sec.tasks || []
                  : activeSite.overviewHowToTasks || []
                ).filter((t) => t.howToId === item.id);
                const itemDone = isHowToItemDone(item, howToTasks);
                return (
                <div key={item.id} className={`tvw-howto-card ${itemDone ? 'is-done' : ''}`}>
                  <div className="tvw-howto-row">
                    <button
                      type="button"
                      className="tvw-checkbox-btn"
                      aria-label={itemDone ? 'Segna da fare' : 'Segna completato'}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleHowToDone(secId, item.id, itemDone);
                      }}
                    >
                      <span className={`tvw-checkbox ${itemDone ? 'is-checked' : ''}`}>
                        {itemDone && <Check size={13} strokeWidth={3} />}
                      </span>
                    </button>
                    <div className="tvw-howto-content">
                      {sec && (
                        <button
                          type="button"
                          className="tvw-note-sec-tag"
                          style={{ '--folder-tag-accent': sec.color } as React.CSSProperties}
                          onClick={() => handleSelectLeftNode(activeSite.id, sec.id)}
                        >
                          <span className="tvw-note-sec-dot" style={{ background: sec.color }} />
                          <span>{sec.title}</span>
                        </button>
                      )}
                      <span className="tvw-howto-title">{item.title}</span>
                      {item.command && (
                        <button
                          type="button"
                          className="tvw-howto-cmd"
                          title="Copia comando"
                          onClick={() => handleCopyHowTo(item)}
                        >
                          <code>{item.command}</code>
                        </button>
                      )}
                      {item.detail && <span className="tvw-howto-detail">{item.detail}</span>}
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 5. Resources attached inside tagged tasks */}
        {(attachedWebsites.length > 0 || attachedImages.length > 0) && (
          <section className="tvw-tag-view-card is-resources" aria-label={`Risorse collegate a ${displayTag}`}>
            <div className="tvw-tag-view-section-head">
              <span className="orb-builder-card-icon"><Layers size={15} /></span>
              <strong>Risorse collegate ({attachedWebsites.length + attachedImages.length})</strong>
            </div>
            {attachedWebsites.length > 0 && (
              <div className="tvw-top-websites-grid">
                {attachedWebsites.map((comp) => (
                  <a
                    key={comp.id}
                    href={comp.url}
                    target="_blank"
                    rel="noreferrer"
                    className="tvw-companion-card tvw-tag-view-res-link"
                  >
                    <strong>{comp.name}</strong>
                    <span>{comp.url}</span>
                  </a>
                ))}
              </div>
            )}
            {attachedImages.length > 0 && (
              <div className="tvw-resource-image-grid">
                {attachedImages.map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    className="tvw-resource-image-card"
                    onClick={() => setLightbox({ url: img.url, title: img.caption || displayTag })}
                  >
                    <img src={img.url} alt={img.caption || displayTag} loading="lazy" decoding="async" />
                    {img.caption && <span>{img.caption}</span>}
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 6. Matching Folders with same name (quick jump) */}
        {matchingSectionsByName.length > 0 && (
          <section className="tvw-tag-view-card" aria-label="Cartelle corrispondenti">
            <div className="tvw-tag-view-section-head">
              <Folder size={15} />
              <strong>Cartella con lo stesso nome</strong>
            </div>
            <div className="tvw-tag-view-sites-row">
              {matchingSectionsByName.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  className="tvw-note-sec-tag"
                  style={{ '--folder-tag-accent': sec.color } as React.CSSProperties}
                  onClick={() => handleSelectLeftNode(activeSite.id, sec.id)}
                >
                  <span className="tvw-note-sec-dot" style={{ background: sec.color }} />
                  <span>Apri cartella {sec.title}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* 7. Other Projects / Websites sharing this tag */}
        {matchingOtherSites.length > 0 && (
          <section className="tvw-tag-view-card" aria-label={`Altri ${entryMode === 'project' ? 'Progetti' : 'Website'} con tag ${displayTag}`}>
            <div className="tvw-tag-view-section-head">
              <Globe size={15} />
              <strong>
                Altri {entryMode === 'project' ? 'Progetti' : 'Website'} con tag «{displayTag}» ({matchingOtherSites.length})
              </strong>
            </div>
            <div className="tvw-tag-view-sites-row">
              {matchingOtherSites.map((site) => (
                <button
                  key={site.id}
                  type="button"
                  className="tvw-tag-view-site-pill"
                  onClick={() => {
                    setSelectedSiteId(site.id);
                    setTimeout(() => setSelectedTagFilter(displayTag), 0);
                  }}
                >
                  <SiteFaviconBadge url={site.url} badge={site.badge} name={site.name} color={site.color} size="sm" />
                  <span>{site.name}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* 8. Helpful empty state when tag has 0 local items yet */}
        {totalLocalItems === 0 && (
          <section className="tvw-tag-view-card tvw-tag-view-empty">
            <p>
              Nessuna task, nota o guida è ancora taggata con <strong>{displayTag}</strong> in{' '}
              <strong>{activeSite.name}</strong>.
            </p>
            <div className="tvw-tag-view-actions">
              <button
                type="button"
                className="tvw-btn-accent-solid"
                onClick={() => {
                  setNewTaskTag(displayTag);
                  setNewTaskTagColor(taskTagColor(tagAccent));
                  setTagQuickAddMode('task');
                }}
              >
                <Plus size={13} /> Crea prima task con tag «{displayTag}»
              </button>
              <button
                type="button"
                className="tvw-btn-outline"
                onClick={() => {
                  setNewNoteTag(displayTag);
                  setNewNoteTagColor(taskTagColor(tagAccent));
                  setTagQuickAddMode('note');
                }}
              >
                <Plus size={13} /> Aggiungi nota con tag «{displayTag}»
              </button>
            </div>
          </section>
        )}
      </div>
    );
  };

  // ── Helper Renderers ──
  const renderEditableTagPills = () => {
    if (!activeSite) return null;
    return (
      <>
        {heroTagCatalog
          .filter((item) => !/^copertina\b/i.test(item.name.trim()))
          .map((item) => {
          const isActive =
            Boolean(selectedTagFilter) &&
            selectedTagFilter!.toLocaleLowerCase() === item.name.toLocaleLowerCase();
          const hasAccent = Boolean(item.color);
          const pillColor = item.color || activeSite.color || '#38bdf8';
          const isRenamingThisTag = isEditMode && editingTagName === item.name;
          return (
            <span
              key={item.name}
              className={`tvw-tag-chip is-removable is-filterable ${hasAccent ? 'is-colored-tag' : ''} ${isActive ? 'is-active-filter' : ''}`}
              style={hasAccent ? ({ '--hero-tag-accent': pillColor } as React.CSSProperties) : undefined}
            >
              {isRenamingThisTag ? (
                <form
                  className="tvw-tag-rename-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleRenameTag(item.name, editingTagDraft);
                  }}
                >
                  {hasAccent && <span className="tvw-hero-tag-dot" style={{ background: pillColor }} />}
                  <input
                    type="text"
                    className="tvw-tag-rename-input"
                    value={editingTagDraft}
                    onChange={(e) => setEditingTagDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setEditingTagName(null);
                        setEditingTagDraft('');
                      }
                    }}
                    onBlur={() => handleRenameTag(item.name, editingTagDraft)}
                    autoFocus
                    aria-label={`Rinomina tag ${item.name}`}
                  />
                  <button
                    type="submit"
                    className="tvw-tag-rename-ok"
                    title="Salva nome tag"
                    onMouseDown={(e) => e.preventDefault()}
                  >
                    <Check size={11} />
                  </button>
                </form>
              ) : (
                <>
                  <button
                    type="button"
                    className="tvw-tag-filter-btn"
                    aria-pressed={isActive}
                    title={
                      isEditMode
                        ? `Clicca per rinominare il tag "${item.name}"`
                        : isActive
                          ? `Rimuovi filtro tag "${item.name}"`
                          : `Mostra tutto quello taggato con "${item.name}"`
                    }
                    onClick={() => {
                      if (isEditMode) {
                        setEditingTagName(item.name);
                        setEditingTagDraft(item.name);
                      } else {
                        handleToggleTagFilter(item.name);
                      }
                    }}
                  >
                    {hasAccent && <span className="tvw-hero-tag-dot" style={{ background: pillColor }} />}
                    <span>{item.name}</span>
                    {item.count > 0 && <span className="tvw-tag-count-badge">{item.count}</span>}
                    {isEditMode && <Edit3 size={10} className="tvw-tag-edit-pencil" aria-hidden="true" />}
                  </button>
                  <button
                    type="button"
                    className="tvw-tag-del-x"
                    title={`Elimina tag "${item.name}"`}
                    aria-label={`Elimina tag ${item.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteTag(item.name);
                    }}
                  >
                    <X size={11} />
                  </button>
                </>
              )}
            </span>
          );
        })}
        {showQuickTagInput ? (
          <form className="tvw-quick-tag-form" onSubmit={handleAddQuickTags}>
            <input
              type="text"
              value={quickTagText}
              onChange={(e) => setQuickTagText(e.target.value)}
              placeholder="tag1, tag2..."
              autoFocus
            />
            <input
              type="color"
              className="tvw-quick-tag-color"
              value={taskTagColor(quickTagColor)}
              onChange={(e) => setQuickTagColor(e.target.value)}
              aria-label="Colore nuovo tag"
              title="Colore del tag"
            />
            <button type="submit" className="tvw-quick-tag-ok" title="Aggiungi tag">
              <Check size={12} />
            </button>
            <button
              type="button"
              className="tvw-quick-tag-cancel"
              title="Chiudi"
              onClick={() => {
                setShowQuickTagInput(false);
                setQuickTagText('');
              }}
            >
              <X size={12} />
            </button>
          </form>
        ) : (
          <button
            type="button"
            className="tvw-tag-add-btn"
            title="Aggiungi uno o più tag (separati da virgola)"
            onClick={() => setShowQuickTagInput(true)}
          >
            <Plus size={11} />
            <span>Tag</span>
          </button>
        )}
      </>
    );
  };

  const orderedSiteSectionsFlat = useMemo(() => {
    if (!activeSite) return [] as Array<{ sec: TradingSectionItem; depth: number }>;
    const sections = activeSite.sections || [];
    const out: Array<{ sec: TradingSectionItem; depth: number }> = [];
    const visited = new Set<string>();
    const walk = (parentId: string | undefined, depth: number) => {
      const children = sections.filter((s) => (parentId ? s.parentId === parentId : !s.parentId));
      for (const child of children) {
        if (visited.has(child.id)) continue;
        visited.add(child.id);
        out.push({ sec: child, depth });
        walk(child.id, depth + 1);
      }
    };
    walk(undefined, 0);
    for (const s of sections) {
      if (!visited.has(s.id)) out.push({ sec: s, depth: 0 });
    }
    return out;
  }, [activeSite]);

  const renderMultiSectionLinker = (
    selectedIds: string[],
    onToggle: (sectionId: string) => void,
    label: string,
    onClose?: () => void
  ) => (
    <div
      className="tvw-multi-linker-bar"
      onClick={(e) => e.stopPropagation()}
      role="group"
      aria-label={label}
    >
      <div className="tvw-multi-linker-head">
        <span className="tvw-multi-linker-label">
          <Link2 size={11} />
          <span>{label}</span>
          {selectedIds.length > 0 && <small>({selectedIds.length})</small>}
        </span>
        {onClose && (
          <button
            type="button"
            className="tvw-icon-btn"
            aria-label="Chiudi collegamenti"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
          >
            <X size={12} />
          </button>
        )}
      </div>
      <div className="tvw-multi-linker-chips">
        {orderedSiteSectionsFlat.map(({ sec: candidate, depth }) => {
          const isLinked = selectedIds.includes(candidate.id);
          const prefix = depth === 0 ? '' : depth === 1 ? '↳ ' : '↳↳ ';
          return (
            <button
              key={candidate.id}
              type="button"
              className={`tvw-multi-linker-chip ${isLinked ? 'is-selected' : ''} ${depth > 0 ? 'is-nested' : ''}`}
              style={{ '--chip-accent': candidate.color || '#38bdf8' } as React.CSSProperties}
              aria-pressed={isLinked}
              onClick={(e) => {
                e.stopPropagation();
                onToggle(candidate.id);
              }}
            >
              {isLinked ? <Check size={10} /> : <span className="tvw-multi-linker-dot" />}
              <span>
                {prefix}
                {candidate.title}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderAttachedWebsiteCard = (
    comp: TradingCompanionSite,
    onRemove: () => void,
    compact = false,
    repositoryOverview = false,
    resourceScope = 'overview'
  ) => {
    const linkedVaultSite = comp.linkedSiteId
      ? sites.find((s) => s.id === comp.linkedSiteId)
      : undefined;
    const displayName = repositoryOverview
      ? (linkedVaultSite?.name || comp.name).replace(/^Git(?:hub|lab)\s*[·:\-]\s*/i, '')
      : linkedVaultSite?.name || comp.name;
    const displayUrl = linkedVaultSite?.url || comp.url;
    const displayColor = linkedVaultSite?.color || comp.color;
    const displayBadge = linkedVaultSite?.badge || comp.badge;
    const displayKind: TradingCompanionKind =
      comp.kind || inferCompanionKind(displayUrl, displayName);
    const displayDesc = comp.description?.trim() || linkedVaultSite?.howShort?.trim() || '';
    const compKey = normalizeWebsiteKey(comp);
    const displayKey = resourceLinkKey(comp, resourceScope);
    const starred = resourceIsStarred(displayKey);
    const hidden = Boolean(resourceDisplay[displayKey]?.hidden);
    const isEditingThis = !compact && editingCompanionKey === compKey;

    const kindLabelMap: Record<TradingCompanionKind, string> = {
      mcp: 'MCP',
      repo: 'Repo',
      skill: 'Skill',
      sito: 'Sito',
    };

    if (isEditingThis) {
      return (
        <form
          key={comp.id}
          className="tvw-companion-card tvw-companion-edit-card"
          style={{ borderColor: `${displayColor}aa` }}
          onSubmit={(e) => handleSaveEditedCompanion(e, comp)}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="tvw-companion-edit-top">
            <input
              required
              value={editCompName}
              onChange={(e) => setEditCompName(e.target.value)}
              placeholder="Nome link / repo / MCP *"
              autoFocus
            />
            <select
              value={editCompKind}
              onChange={(e) => setEditCompKind(e.target.value as TradingCompanionKind)}
              aria-label="Tipo risorsa"
            >
              <option value="sito">Sito</option>
              <option value="repo">Repo</option>
              <option value="mcp">MCP</option>
              <option value="skill">Skill</option>
            </select>
          </div>
          {!linkedVaultSite && (
            <input
              value={editCompUrl}
              onChange={(e) => setEditCompUrl(e.target.value)}
              placeholder="URL *"
            />
          )}
          <textarea
            rows={2}
            value={editCompDesc}
            onChange={(e) => setEditCompDesc(e.target.value)}
            placeholder="Cosa ci puoi fare con questo sito / repository / MCP..."
          />
          {renderCompactItemTagPicker(
            editCompTag,
            editCompTagColor,
            setEditCompTag,
            setEditCompTagColor,
            'Tag risorsa'
          )}
          <div className="tvw-companion-edit-actions">
            <button
              type="button"
              className="tvw-btn-outline is-xs"
              onClick={() => setEditingCompanionKey(null)}
            >
              Annulla
            </button>
            <button type="submit" className="tvw-btn-accent-solid is-xs">
              <Check size={12} /> Salva
            </button>
          </div>
        </form>
      );
    }

    return (
      <div
        key={comp.id}
        role="button"
        tabIndex={0}
        className={`tvw-site-row tvw-companion-card ${compact ? 'is-step-link' : 'is-rich'} ${repositoryOverview ? 'tvw-overview-repo-card' : ''} ${starred ? 'is-resource-starred' : ''} ${hidden ? 'is-resource-hidden' : ''}`}
        style={{ borderColor: `${displayColor}77` }}
        title={
          linkedVaultSite
            ? `Vai alla scheda di ${displayName}`
            : `Apri ${displayUrl}`
        }
        onClick={() => {
          if (linkedVaultSite) {
            setSelectedSiteId(linkedVaultSite.id);
          } else {
            window.open(displayUrl, '_blank', 'noopener,noreferrer');
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (linkedVaultSite) {
              setSelectedSiteId(linkedVaultSite.id);
            } else {
              window.open(displayUrl, '_blank', 'noopener,noreferrer');
            }
          }
        }}
      >
        {compact ? (
          <div className="tvw-companion-card-top">
            <div className="tvw-site-row-left">
              <SiteFaviconBadge
                url={displayUrl}
                badge={displayBadge}
                name={displayName}
                color={displayColor}
                size="sm"
              />
              <div className="tvw-site-row-text">
                <div className="tvw-site-row-name-line">
                  <span className="tvw-site-row-name">{displayName}</span>
                </div>
                <div className="tvw-site-row-domain">{extractTradingDomain(displayUrl)}</div>
              </div>
            </div>

            <div className="tvw-site-row-right">
              <a
                href={displayUrl}
                target="_blank"
                rel="noreferrer"
                className="tvw-row-edit-btn"
                title={`Apri ${displayName}`}
                onClick={(e) => e.stopPropagation()}
              >
                <ExternalLink size={13} />
              </a>
              <button
                type="button"
                className="tvw-row-del-btn"
                title="Rimuovi collegamento"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove();
                }}
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>
        ) : (
          <div className="tvw-companion-card-top is-rich-head">
            <SiteFaviconBadge
              url={displayUrl}
              badge={displayBadge}
              name={displayName}
              color={displayColor}
              size="sm"
            />
            <div className="tvw-companion-head-main">
              <div className="tvw-companion-head-row1">
                <span className="tvw-site-row-name" title={displayName}>
                  {displayName}
                </span>
                <div className="tvw-companion-actions">
                  {!compact && <><button type="button" className={`tvw-row-edit-btn ${starred ? 'is-starred' : ''}`} aria-pressed={starred} title={starred ? 'Rimuovi stella' : 'Aggiungi stella'} aria-label={starred ? 'Rimuovi stella' : 'Aggiungi stella'} onClick={(e) => { e.stopPropagation(); toggleResourceDisplay(displayKey, 'starred'); }}><Star size={12} fill={starred ? 'currentColor' : 'none'} /></button><button type="button" className="tvw-row-edit-btn" aria-pressed={hidden} title={hidden ? 'Mostra' : 'Nascondi'} aria-label={hidden ? 'Mostra risorsa' : 'Nascondi risorsa'} onClick={(e) => { e.stopPropagation(); toggleResourceDisplay(displayKey, 'hidden'); }}>{hidden ? <Eye size={12} /> : <EyeOff size={12} />}</button></>}
                  <button
                    type="button"
                    className={`tvw-row-edit-btn ${linkingCompanionKey === compKey ? 'is-active' : ''}`}
                    title="Collega/scollega Sezioni, Card o Option (1 logo condiviso)"
                    aria-label="Collega a Sezioni, Card o Option"
                    onClick={(e) => {
                      e.stopPropagation();
                      setLinkingCompanionKey((prev) => (prev === compKey ? null : compKey));
                    }}
                  >
                    <Link2 size={12} />
                  </button>
                  <button
                    type="button"
                    className="tvw-row-edit-btn"
                    title="Modifica descrizione e dettagli"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleStartEditCompanion(comp);
                    }}
                  >
                    <Edit3 size={12} />
                  </button>
                  <a
                    href={displayUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="tvw-row-edit-btn"
                    title={`Apri ${displayName}`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <ExternalLink size={12} />
                  </a>
                  <button
                    type="button"
                    className="tvw-row-del-btn"
                    title="Rimuovi collegamento"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemove();
                    }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
              <div className="tvw-companion-head-row2">
                <span className="tvw-site-row-domain" title={displayUrl}>
                  {extractTradingDomain(displayUrl)}
                </span>
                <div className="tvw-companion-meta-pills">
                  <span className={`tvw-kind-badge is-${displayKind}`}>
                    {kindLabelMap[displayKind]}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {!compact && (() => {
          const originBadges = resourceOriginsByWebsiteKey.get(normalizeWebsiteKey(comp)) || [];
          const linkedSecIdsForComp = originBadges
            .filter((b) => b.kind === 'section' && b.sectionId)
            .map((b) => b.sectionId!);
          return (
            <>
              {renderResourceOriginBadges(originBadges)}
              {linkingCompanionKey === compKey &&
                renderMultiSectionLinker(
                  linkedSecIdsForComp,
                  (sid) => handleToggleCompanionLinkedSection(comp, sid),
                  'Collega questo logo a Sezioni / Card / Option',
                  () => setLinkingCompanionKey(null)
                )}
            </>
          );
        })()}

        {!compact && (
          displayDesc ? (
            <div
              className="tvw-companion-desc"
              title="Clicca la matita per modificare cosa ci puoi fare"
            >
              {displayDesc}
            </div>
          ) : (
            <button
              type="button"
              className="tvw-companion-desc-add"
              onClick={(e) => {
                e.stopPropagation();
                handleStartEditCompanion(comp);
              }}
            >
              + Descrivi cosa ci puoi fare...
            </button>
          )
        )}
      </div>
    );
  };

  const renderInlineLinkAdderForm = (titleLabel: string) => (
    <form className="tvw-sec-inline-form" onSubmit={handleCommitLinkTarget}>
      <div className="tvw-sec-inline-form-top">
        <span className="tvw-sec-mini-label">{titleLabel}</span>
        <div className="tvw-companion-mode-row">
          <button
            type="button"
            className={`tvw-filter-pill ${linkMode === 'external' ? 'is-active' : ''}`}
            onClick={() => setLinkMode('external')}
          >
            URL sito
          </button>
          <button
            type="button"
            className={`tvw-filter-pill ${linkMode === 'vault' ? 'is-active' : ''}`}
            onClick={() => setLinkMode('vault')}
          >
            Dai tuoi siti ({otherVaultSites.length})
          </button>
        </div>
        <button
          type="button"
          className="tvw-icon-btn"
          onClick={() => {
            setAddingLinkTarget(null);
            setLinkLinkedSectionIds([]);
          }}
          aria-label="Chiudi"
        >
          <X size={13} />
        </button>
      </div>

      {linkMode === 'vault' ? (
        <div className="tvw-quick-bar">
          {otherVaultSites.length > 0 ? (
            <>
              <select
                className="tvw-companion-select"
                value={linkPickId || otherVaultSites[0]?.id || ''}
                onChange={(e) => setLinkPickId(e.target.value)}
              >
                {otherVaultSites.map((cand) => (
                  <option key={cand.id} value={cand.id}>
                    {cand.name} ({extractTradingDomain(cand.url)})
                  </option>
                ))}
              </select>
              <button type="submit" className="tvw-btn-accent-solid">
                <Plus size={13} /> Collega
              </button>
            </>
          ) : (
            <span className="tvw-empty-inline" style={{ flex: 1 }}>
              Nessun altro sito nel Vault — usa "URL sito".
            </span>
          )}
        </div>
      ) : (
        <div className="tvw-sec-link-ext-stack">
          <div className="tvw-sec-link-ext-row">
            <input
              required
              value={linkExtUrl}
              onChange={(e) => setLinkExtUrl(e.target.value)}
              placeholder="URL (es. https://github.com/LuxAlgo/PineTS) *"
              autoFocus
            />
            <input
              value={linkExtName}
              onChange={(e) => setLinkExtName(e.target.value)}
              placeholder="Nome (opzionale · auto da URL)"
            />
            <select
              value={linkExtKind}
              onChange={(e) =>
                setLinkExtKind(e.target.value as TradingCompanionKind | 'auto')
              }
              aria-label="Tipo risorsa"
            >
              <option value="auto">Tipo: Auto</option>
              <option value="repo">Repo</option>
              <option value="mcp">MCP</option>
              <option value="skill">Skill</option>
              <option value="sito">Sito</option>
            </select>
            <button type="submit" className="tvw-btn-accent-solid">
              <Plus size={13} /> Aggiungi
            </button>
          </div>
          <input
            className="tvw-sec-link-desc-input"
            value={linkExtDesc}
            onChange={(e) => setLinkExtDesc(e.target.value)}
            placeholder="Cosa ci puoi fare con questo sito / repository / MCP (opzionale)..."
          />
        </div>
      )}
      {addingLinkTarget?.kind === 'section' &&
        orderedSiteSectionsFlat.length > 0 &&
        renderMultiSectionLinker(
          linkLinkedSectionIds,
          (sid) =>
            setLinkLinkedSectionIds((prev) =>
              prev.includes(sid) ? prev.filter((id) => id !== sid) : [...prev, sid]
            ),
          'Collega a sezioni / card / opzioni'
        )}
      <ResourceTagComposer value={linkTagsDraft} onChange={setLinkTagsDraft} catalog={projectTaskTags} />
    </form>
  );

  // Folder-style step drawer: CLOSED by default until clicked (or opened via +Foto/+Sito/+Step)
  const isTaskExpanded = (task: TradingChecklistItem) =>
    Boolean(expandedTaskIds[task.id]);

  const toggleTaskExpanded = (task: TradingChecklistItem) => {
    setExpandedTaskIds((prev) => ({
      ...prev,
      [task.id]: !prev[task.id],
    }));
  };

  // Render the Sections Stack when one or more custom folders are selected from the left sidebar
          const renderTaskCardContent = (
            sec: TradingSectionItem,
            task: TradingChecklistItem,
            secHowTos: TradingSectionHowToItem[],
            howToIdSet: Set<string>,
            leadingTags?: React.ReactNode
          ) => {
                        const substeps = task.substeps || [];
                        const websites = task.websites || [];
                        const taskReposCount = websites.filter((w) => isRepositoryCompanion(w)).length;
                        const taskSitesCount = websites.length - taskReposCount;
                        const images = task.images || [];
                        const taskKey = `${sec.id}::${task.id}`;
                        const isAddingSubHere = addingSubstepForKey === taskKey;
                        const isAddingLinkHere =
                          addingLinkTarget?.kind === 'task' &&
                          addingLinkTarget.sectionId === sec.id &&
                          addingLinkTarget.taskId === task.id;
                        const isAddingRepoHere =
                          isAddingLinkHere && addingLinkTarget.group === 'repo';
                        const isAddingWebsiteHere =
                          isAddingLinkHere && (addingLinkTarget.group || 'website') === 'website';
                        const expanded =
                          isTaskExpanded(task) || isAddingSubHere || isAddingLinkHere;

                        const totalItems =
                          substeps.length + websites.length + images.length;
                        const workingsOrigin = resolveTaskWorkingsOrigin(
                          task,
                          sec.workings,
                          activeSite?.workings,
                          activeSite?.sections
                        );
                        const hasFunzionamentoTag = Boolean(workingsOrigin);
                        const hasDistinctTaskTag =
                          Boolean(task.tag?.trim()) &&
                          (!hasFunzionamentoTag ||
                            task.tag?.trim().toLocaleLowerCase() !==
                              FUNZIONAMENTO_TAG_NAME.toLocaleLowerCase());
                        const funzionamentoTooltip = workingsOrigin?.item
                          ? `${FUNZIONAMENTO_TAG_NAME}: ${workingsOrigin.item.title}${workingsOrigin.source ? ` · ${workingsOrigin.source.name}` : ''} — clicca per filtrare`
                          : workingsOrigin?.source
                            ? `${FUNZIONAMENTO_TAG_NAME}: ${workingsOrigin.source.name} — clicca per filtrare`
                            : `Mostra tutto quello taggato con "${FUNZIONAMENTO_TAG_NAME}"`;

                        const taskCustomTagColor = hasDistinctTaskTag
                          ? taskTagColor(
                              task.tagColor ||
                                projectTaskTags.find(
                                  (tag) =>
                                    tag.name.toLocaleLowerCase() ===
                                    task.tag?.toLocaleLowerCase()
                                )?.color
                            )
                          : undefined;
                        const taskFolderTabAccent =
                          taskCustomTagColor ||
                          (hasFunzionamentoTag ? FUNZIONAMENTO_TAG_COLOR : undefined) ||
                          (leadingTags ? sec.color : undefined);

                        return (
                          <div
                            key={task.id}
                            className="tvw-tagged-task-wrap"
                            style={
                              taskFolderTabAccent
                                ? ({ '--folder-tab-accent': taskFolderTabAccent } as React.CSSProperties)
                                : undefined
                            }
                          >
                            {(leadingTags || hasFunzionamentoTag || task.tag || isEditMode) && (
                              <div className="tvw-task-tag-line">
                                {leadingTags}
                                {hasFunzionamentoTag && (
                                  <button
                                    type="button"
                                    className={`tvw-child-origin-tag tvw-task-tag tvw-funzionamento-tag is-clickable ${selectedTagFilter?.toLocaleLowerCase() === FUNZIONAMENTO_TAG_NAME.toLocaleLowerCase() ? 'is-active-filter' : ''}`}
                                    style={{ '--child-accent': FUNZIONAMENTO_TAG_COLOR } as React.CSSProperties}
                                    title={funzionamentoTooltip}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleToggleTagFilter(FUNZIONAMENTO_TAG_NAME);
                                    }}
                                  >
                                    <Cpu size={11} />{FUNZIONAMENTO_TAG_NAME}
                                  </button>
                                )}
                                {isEditMode ? <div className="tvw-task-tag-editor">
                                  <input className="tvw-direct-input tvw-task-tag-input" value={task.tag || ''}
                                    onChange={(e) => handleEditTaskTag(sec.id, task.id, e.target.value)}
                                    onBlur={() => handleEditTaskTag(sec.id, task.id, task.tag || '', task.tagColor || '#A3FF12', true)}
                                    aria-label={`Tag della task ${task.text}`} placeholder="Tag della task" />
                                  <select aria-label="Tag salvate" value="" onChange={(e) => { const known = projectTaskTags.find((tag) => tag.name === e.target.value); if (known) handleEditTaskTag(sec.id, task.id, known.name, known.color, true); }}><option value="">Tag salvate</option>{projectTaskTags.map((tag) => <option key={tag.name} value={tag.name}>{tag.name}</option>)}</select>
                                  <input type="color" value={taskTagColor(task.tagColor || projectTaskTags.find((tag) => tag.name.toLocaleLowerCase() === task.tag?.toLocaleLowerCase())?.color)} onChange={(e) => handleEditTaskTag(sec.id, task.id, task.tag || '', e.target.value, true)} aria-label={`Colore della tag ${task.text}`} />
                                </div>
                                  : hasDistinctTaskTag ? <button
                                      type="button"
                                      className={`tvw-child-origin-tag tvw-task-tag is-clickable ${selectedTagFilter?.toLocaleLowerCase() === task.tag?.trim().toLocaleLowerCase() ? 'is-active-filter' : ''}`}
                                      style={{ '--child-accent': taskTagColor(task.tagColor || projectTaskTags.find((tag) => tag.name.toLocaleLowerCase() === task.tag?.toLocaleLowerCase())?.color) } as React.CSSProperties}
                                      title={`Mostra tutto quello taggato con "${task.tag}"`}
                                      onClick={(e) => { e.stopPropagation(); if (task.tag) handleToggleTagFilter(task.tag); }}
                                    ><span className="tvw-child-origin-dot" />{task.tag}</button> : null}
                              </div>
                            )}
                          <div
                            key={task.id}
                            className={`tvw-sec-task-card tvw-sec-sub-folder ${
                              task.done ? 'is-done' : ''
                            } ${expanded ? 'is-expanded' : ''}`}
                            style={{
                              borderColor:
                                expanded && !task.done ? `${sec.color}66` : undefined,
                            }}
                          >
                            {/* Folder-style Task Header Row */}
                            <div className="tvw-sec-task-head">
                              <button
                                type="button"
                                className="tvw-checkbox-btn"
                                onClick={() => handleToggleTaskDone(sec.id, task.id)}
                                aria-label={
                                  task.done ? 'Segna da fare' : 'Segna completato'
                                }
                              >
                                <span
                                  className={`tvw-checkbox ${
                                    task.done ? 'is-checked' : ''
                                  }`}
                                >
                                  {task.done && <Check size={13} strokeWidth={3} />}
                                </span>
                              </button>

                              {isEditMode ? (
                                <input
                                  type="text"
                                  className="tvw-direct-input"
                                  value={task.text}
                                  onChange={(e) =>
                                    handleEditTaskText(sec.id, task.id, e.target.value)
                                  }
                                />
                              ) : (
                                <button
                                  type="button"
                                  className="tvw-sec-task-title-btn"
                                  onClick={() => toggleTaskExpanded(task)}
                                  title={
                                    expanded
                                      ? 'Clicca per chiudere lo step'
                                      : 'Clicca per aprire sotto-step, foto e website'
                                  }
                                >
                                  <span className="tvw-step-text">{task.text}</span>
                                  <span className="tvw-task-badges">
                                    <span
                                      className={`tvw-task-badge ${
                                        substeps.length > 0 ? 'has-items' : ''
                                      }`}
                                      title="Sotto-step"
                                    >
                                      <CornerDownRight size={11} />
                                      {substeps.length}
                                    </span>
                                    <span
                                      className={`tvw-task-badge is-web ${
                                        taskSitesCount > 0 ? 'has-items' : ''
                                      }`}
                                      title="Website collegati a questo step"
                                    >
                                      <Globe size={11} />
                                      {taskSitesCount}
                                    </span>
                                    <span
                                      className={`tvw-task-badge is-repo ${
                                        taskReposCount > 0 ? 'has-items' : ''
                                      }`}
                                      title="Repository collegati a questo step"
                                    >
                                      <GitBranch size={11} />
                                      {taskReposCount}
                                    </span>
                                    <span
                                      className={`tvw-task-badge is-img ${
                                        images.length > 0 ? 'has-items' : ''
                                      }`}
                                      title="Immagini allegate a questo step"
                                    >
                                      <ImageIcon size={11} />
                                      {images.length}
                                    </span>
                                  </span>
                                </button>
                              )}

                              <div className="tvw-sec-task-actions">
                                {secHowTos.length > 0 && (
                                  <select
                                    className="tvw-task-howto-select"
                                    value={task.howToId && howToIdSet.has(task.howToId) ? task.howToId : ''}
                                    title="Collega questa task a un Come Usarlo"
                                    aria-label="Collega task a Come Usarlo"
                                    onClick={(e) => e.stopPropagation()}
                                    onChange={(e) =>
                                      handleAssignTaskToHowTo(sec.id, task.id, e.target.value)
                                    }
                                  >
                                    <option value="">{activeSite?.entryType === 'project' ? 'Project' : 'Website'}</option>
                                    {secHowTos.map((h) => (
                                      <option key={h.id} value={h.id}>
                                        → {h.title.slice(0, 32)}
                                      </option>
                                    ))}
                                  </select>
                                )}
                                <button
                                  type="button"
                                  className="tvw-sec-act-btn is-sm"
                                  disabled={uploadingShot}
                                  title="Carica foto/screenshot per questo step"
                                  onClick={() =>
                                    triggerPhotoUpload({
                                      kind: 'task',
                                      sectionId: sec.id,
                                      taskId: task.id,
                                    })
                                  }
                                >
                                  <Plus size={11} /> Foto
                                </button>
                                <button
                                  type="button"
                                  className={`tvw-sec-act-btn is-sm ${
                                    isAddingWebsiteHere ? 'is-open' : ''
                                  }`}
                                  title="Collega un website a questo step"
                                  onClick={() =>
                                    handleOpenLinkTarget({
                                      kind: 'task',
                                      sectionId: sec.id,
                                      taskId: task.id,
                                      group: 'website',
                                    })
                                  }
                                >
                                  <Plus size={11} /> Sito
                                </button>
                                <button
                                  type="button"
                                  className={`tvw-sec-act-btn is-sm ${
                                    isAddingRepoHere ? 'is-open' : ''
                                  }`}
                                  title="Collega un repository GitHub / GitLab a questo step"
                                  onClick={() =>
                                    handleOpenLinkTarget({
                                      kind: 'task',
                                      sectionId: sec.id,
                                      taskId: task.id,
                                      group: 'repo',
                                    })
                                  }
                                >
                                  <Plus size={11} /> Repo
                                </button>
                                <button
                                  type="button"
                                  className={`tvw-sec-act-btn is-sm is-accent ${
                                    isAddingSubHere ? 'is-open' : ''
                                  }`}
                                  title="Aggiungi un sotto-step"
                                  onClick={() => {
                                    setExpandedTaskIds((prev) => ({
                                      ...prev,
                                      [task.id]: true,
                                    }));
                                    setAddingSubstepForKey(
                                      isAddingSubHere ? null : taskKey
                                    );
                                    setNewSubstepText('');
                                  }}
                                >
                                  <Plus size={11} /> Step
                                </button>
                                <button
                                  type="button"
                                  className="tvw-row-del-btn"
                                  title="Elimina questo step"
                                  onClick={() => handleDeleteTask(sec.id, task.id)}
                                >
                                  <Trash2 size={13} />
                                </button>
                                <button
                                  type="button"
                                  className={`tvw-task-folder-toggle ${
                                    expanded ? 'is-open' : ''
                                  }`}
                                  aria-expanded={expanded}
                                  title={
                                    expanded
                                      ? 'Chiudi cartella step'
                                      : 'Apri cartella step'
                                  }
                                  onClick={() => toggleTaskExpanded(task)}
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

                            {/* Task Expanded 2-Column Body (Image 1 Exact!) */}
                            {expanded && (
                              <div className="tvw-sec-task-body">
                                {/* LEFT COL: SOTTO-STEP */}
                                <div className="tvw-task-col is-substeps">

                                  {substeps.length === 0 && !isAddingSubHere ? (
                                    <div className="tvw-task-col-empty">
                                      <span>Nessun sotto-step</span>
                                      <button
                                        type="button"
                                        className="tvw-link-inline-btn"
                                        onClick={() => {
                                          setAddingSubstepForKey(taskKey);
                                          setNewSubstepText('');
                                        }}
                                      >
                                        + Aggiungi
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="tvw-task-substeps-list">
                                      {substeps.map((sub, subIdx) => {
                                        const subLinkKey = `${sec.id}::${task.id}::${sub.id}`;
                                        const isAddingSubLink = addingSubstepLinkKey === subLinkKey;
                                        const subLinks = sub.websites || [];
                                        return (
                                        <div key={sub.id} className="tvw-substep-item-wrap">
                                        <div
                                          className={`tvw-substep-row ${
                                            sub.done ? 'is-done' : ''
                                          }`}
                                        >
                                          <button
                                            type="button"
                                            className="tvw-checkbox-btn"
                                            onClick={() =>
                                              handleToggleSubstep(
                                                sec.id,
                                                task.id,
                                                sub.id
                                              )
                                            }
                                            aria-label={
                                              sub.done
                                                ? 'Segna da fare'
                                                : 'Segna completato'
                                            }
                                          >
                                            <span
                                              className={`tvw-checkbox is-sm ${
                                                sub.done ? 'is-checked' : ''
                                              }`}
                                            >
                                              {sub.done && (
                                                <Check size={11} strokeWidth={3} />
                                              )}
                                            </span>
                                          </button>

                                          <span className="tvw-substep-num-pill">
                                            {subIdx + 1}.
                                          </span>

                                          {isEditMode ? (
                                            <input
                                              type="text"
                                              className="tvw-direct-input"
                                              value={sub.text}
                                              onChange={(e) =>
                                                handleEditSubstepText(
                                                  sec.id,
                                                  task.id,
                                                  sub.id,
                                                  e.target.value
                                                )
                                              }
                                            />
                                          ) : (
                                            <button
                                              type="button"
                                              className="tvw-step-text-btn"
                                              onClick={() =>
                                                handleToggleSubstep(
                                                  sec.id,
                                                  task.id,
                                                  sub.id
                                                )
                                              }
                                            >
                                              <span className="tvw-substep-text">
                                                {sub.text}
                                              </span>
                                            </button>
                                          )}

                                          <button
                                            type="button"
                                            className="tvw-substep-link-trigger"
                                            title="Collega URL / Repo / MCP a questo sotto-step (visibile anche in Risorse)"
                                            onClick={() => {
                                              setAddingSubstepLinkKey(isAddingSubLink ? null : subLinkKey);
                                              setSubLinkName('');
                                              setSubLinkUrl('');
                                              setSubLinkKind('auto');
                                            }}
                                          >
                                            <Link2 size={10} /> + Link
                                          </button>

                                          <button
                                            type="button"
                                            className="tvw-step-del-btn is-compact"
                                            title="Elimina sotto-step"
                                            onClick={() =>
                                              handleDeleteSubstep(
                                                sec.id,
                                                task.id,
                                                sub.id
                                              )
                                            }
                                          >
                                            <Trash2 size={12} />
                                          </button>
                                        </div>

                                        {subLinks.length > 0 && (
                                          <div className="tvw-substep-links-row">
                                            {subLinks.map((lnk) => (
                                              <span key={lnk.id} className="tvw-substep-link-chip">
                                                <a href={lnk.url} target="_blank" rel="noreferrer" title={lnk.url}>
                                                  {isRepositoryCompanion(lnk) ? <GitBranch size={10} /> : <Globe size={10} />}
                                                  <span>{lnk.name}</span>
                                                  <ExternalLink size={9} />
                                                </a>
                                                <button
                                                  type="button"
                                                  title="Rimuovi link"
                                                  aria-label={`Rimuovi ${lnk.name}`}
                                                  onClick={() =>
                                                    handleRemoveSubstepLink(sec.id, task.id, sub.id, lnk.id)
                                                  }
                                                >
                                                  <X size={10} />
                                                </button>
                                              </span>
                                            ))}
                                          </div>
                                        )}

                                        {isAddingSubLink && (
                                          <form
                                            className="tvw-substep-inline-link-form"
                                            onSubmit={(e) => handleAddSubstepLink(e, sec.id, task.id, sub.id)}
                                          >
                                            <input
                                              type="text"
                                              value={subLinkName}
                                              onChange={(e) => setSubLinkName(e.target.value)}
                                              placeholder="Nome (opz.)"
                                            />
                                            <input
                                              required
                                              type="text"
                                              value={subLinkUrl}
                                              onChange={(e) => setSubLinkUrl(e.target.value)}
                                              placeholder="https://... (MCP, Repo GitHub, Website)"
                                              autoFocus
                                            />
                                            <select
                                              value={subLinkKind}
                                              onChange={(e) =>
                                                setSubLinkKind(e.target.value as TradingCompanionKind | 'auto')
                                              }
                                              aria-label="Tipo link"
                                            >
                                              <option value="auto">Auto</option>
                                              <option value="sito">Web</option>
                                              <option value="repo">Repo</option>
                                              <option value="mcp">MCP</option>
                                            </select>
                                            <ResourceTagComposer value={subLinkTagsDraft} onChange={setSubLinkTagsDraft} catalog={projectTaskTags} />
                                            <button type="submit" className="tvw-btn-accent-solid">
                                              <Check size={11} /> Salva
                                            </button>
                                            <button
                                              type="button"
                                              className="tvw-icon-btn"
                                              onClick={() => setAddingSubstepLinkKey(null)}
                                              aria-label="Chiudi"
                                            >
                                              <X size={11} />
                                            </button>
                                          </form>
                                        )}
                                        </div>
                                        );
                                      })}
                                    </div>
                                  )}

                                  {isAddingSubHere && (
                                    <form
                                      className="tvw-substep-add-form"
                                      onSubmit={(e) =>
                                        handleAddSubstep(e, sec.id, task.id)
                                      }
                                    >
                                      <input
                                        type="text"
                                        value={newSubstepText}
                                        onChange={(e) =>
                                          setNewSubstepText(e.target.value)
                                        }
                                        placeholder="Scrivi un sotto-step..."
                                        autoFocus
                                      />
                                      <button
                                        type="submit"
                                        className="tvw-btn-accent-solid"
                                      >
                                        <Plus size={12} /> Aggiungi
                                      </button>
                                      <button
                                        type="button"
                                        className="tvw-icon-btn"
                                        onClick={() => setAddingSubstepForKey(null)}
                                        aria-label="Chiudi"
                                      >
                                        <X size={12} />
                                      </button>
                                    </form>
                                  )}
                                </div>

                                {/* RIGHT COL: REPO, WEBSITE & IMMAGINI DI QUESTO STEP */}
                                <div className="tvw-task-col is-media">

                                  {isAddingLinkHere &&
                                    renderInlineLinkAdderForm(
                                      isAddingRepoHere
                                        ? 'COLLEGA REPOSITORY A QUESTO STEP'
                                        : 'COLLEGA WEBSITE A QUESTO STEP'
                                    )}

                                  {websites.length === 0 &&
                                  images.length === 0 &&
                                  !isAddingLinkHere ? (
                                    <div className="tvw-task-col-empty">
                                      <span>Nessun allegato</span>
                                      <div className="tvw-task-empty-btns">
                                        <button
                                          type="button"
                                          className="tvw-link-inline-btn"
                                          onClick={() =>
                                            triggerPhotoUpload({
                                              kind: 'task',
                                              sectionId: sec.id,
                                              taskId: task.id,
                                            })
                                          }
                                        >
                                          + Foto
                                        </button>
                                        <span>·</span>
                                        <button
                                          type="button"
                                          className="tvw-link-inline-btn"
                                          onClick={() =>
                                            handleOpenLinkTarget({
                                              kind: 'task',
                                              sectionId: sec.id,
                                              taskId: task.id,
                                              group: 'website',
                                            })
                                          }
                                        >
                                          + Sito
                                        </button>
                                        <span>·</span>
                                        <button
                                          type="button"
                                          className="tvw-link-inline-btn"
                                          onClick={() =>
                                            handleOpenLinkTarget({
                                              kind: 'task',
                                              sectionId: sec.id,
                                              taskId: task.id,
                                              group: 'repo',
                                            })
                                          }
                                        >
                                          + Repo
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="tvw-task-media-stack">
                                      {websites.length > 0 && (
                                        <div className="tvw-task-links-list">
                                          {websites.map((w) =>
                                            renderAttachedWebsiteCard(
                                              w,
                                              () =>
                                                handleRemoveTaskWebsite(
                                                  sec.id,
                                                  task.id,
                                                  w.id
                                                ),
                                              true
                                            )
                                          )}
                                        </div>
                                      )}

                                      {images.length > 0 && (
                                        <div className="tvw-task-images-grid">
                                          {resultsFirstImages(images).map((img) => (
                                            <div
                                              key={img.id}
                                              className={`tvw-task-img-card ${img.kind === 'result' ? 'is-result-image' : ''}`}
                                            >
                                              <button
                                                type="button"
                                                className="tvw-task-img-btn"
                                                onClick={() =>
                                                  setLightbox({
                                                    url: img.url,
                                                    title: img.caption || task.text,
                                                  })
                                                }
                                                title="Ingrandisci immagine"
                                              >
                                                <img src={img.url} alt={img.caption} loading="lazy" decoding="async" />
                                                <div className="tvw-task-img-overlay">
                                                  <span className="tvw-task-img-cap">
                                                    {img.caption}
                                                  </span>
                                                  <span className="tvw-zoom-pill">
                                                    <Maximize2 size={10} /> Zoom
                                                  </span>
                                                </div>
                                              </button>
                                              <div className="tvw-image-kind-actions">
                                                <button type="button" className={img.kind === 'result' ? 'is-result' : ''} aria-pressed={img.kind === 'result'} aria-label={img.kind === 'result' ? 'Rimuovi stella' : 'Aggiungi stella'} title="Risultato" onClick={() => handleToggleTaskImageResult(sec.id, task.id, img.id)}><Star size={13} fill={img.kind === 'result' ? 'currentColor' : 'none'} /></button>
                                              </div>
                                              <button
                                                type="button"
                                                className="tvw-film-del"
                                                title="Elimina immagine"
                                                onClick={() =>
                                                  handleRemoveTaskImage(
                                                    sec.id,
                                                    task.id,
                                                    img.id
                                                  )
                                                }
                                              >
                                                <X size={11} />
                                              </button>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                          </div>
                        );
          };

  const renderSectionTaskCard = (
    sec: TradingSectionItem,
    task: TradingChecklistItem,
    leadingTags?: React.ReactNode
  ) =>
    renderTaskCardContent(
      sec,
      task,
      sec.howTos || [],
      new Set((sec.howTos || []).map((h) => h.id)),
      leadingTags
    );

  const renderWorkingsItemCard = (
    scope: 'overview' | string,
    wItem: TradingWorkingsItem,
    index: number,
    allowDelete = true
  ) => {
    const sourceKey = `${scope}::${wItem.id}`;
    const isAddingSrcHere = addingWorkingsSourceKey === sourceKey;
    const sources = wItem.sources || [];
    const itemDone = isWorkingsItemDone(wItem);
    const hasExpandableBody = sources.length > 0 || isAddingSrcHere;
    const isExpanded = isAddingSrcHere || !collapsedWorkingsItemIds[sourceKey];
    const toggleItemExpanded = () => {
      if (!hasExpandableBody) return;
      setCollapsedWorkingsItemIds((prev) => ({
        ...prev,
        [sourceKey]: isExpanded,
      }));
    };
    return (
      <div key={`${scope}-${wItem.id}`} className={`tvw-workings-item-card ${itemDone ? 'is-done' : ''} ${hasExpandableBody && !isExpanded ? 'is-collapsed' : ''}`}>
        <div className="tvw-workings-item-head">
          <button
            type="button"
            className="tvw-checkbox-btn"
            aria-label={itemDone ? 'Segna da fare' : 'Segna completato'}
            onClick={(e) => {
              e.stopPropagation();
              handleToggleWorkingsItemDone(
                scope,
                wItem.id,
                sources.map((s) => s.id),
                itemDone
              );
            }}
          >
            <span className={`tvw-checkbox ${itemDone ? 'is-checked' : ''}`}>
              {itemDone && <Check size={13} strokeWidth={3} />}
            </span>
          </button>
          <span className="tvw-workings-item-num">{index + 1}</span>
          {isEditMode ? (
            <>
              <input
                type="text"
                className="tvw-direct-input"
                value={wItem.title}
                onChange={(e) => handleEditWorkingsItem(scope, wItem.id, 'title', e.target.value)}
                placeholder="Titolo funzionamento..."
              />
              <input
                type="text"
                className="tvw-direct-input"
                value={wItem.detail || ''}
                onChange={(e) => handleEditWorkingsItem(scope, wItem.id, 'detail', e.target.value)}
                placeholder="Dettaglio (opz.)"
              />
            </>
          ) : (
            <>
              <span
                className={`tvw-workings-item-title ${hasExpandableBody ? 'is-clickable' : ''}`}
                onClick={toggleItemExpanded}
                onDoubleClick={() => setIsEditMode(true)}
              >
                {wItem.title}
              </span>
              {wItem.detail && (
                <span
                  className={`tvw-workings-item-detail ${hasExpandableBody ? 'is-clickable' : ''}`}
                  onClick={toggleItemExpanded}
                  onDoubleClick={() => setIsEditMode(true)}
                >
                  {wItem.detail}
                </span>
              )}
            </>
          )}
          <div className="tvw-workings-item-actions">
            <button
              type="button"
              className="tvw-inline-edit-trigger"
              onClick={() => {
                if (!isAddingSrcHere) {
                  setCollapsedWorkingsItemIds((prev) => ({ ...prev, [sourceKey]: false }));
                }
                setAddingWorkingsSourceKey(isAddingSrcHere ? null : sourceKey);
              }}
              title="Collega un sito / repo / MCP a questo funzionamento"
            >
              <Plus size={11} /> Sorgente
            </button>
            <button
              type="button"
              className="tvw-workings-task-btn"
              onClick={() => handleCreateTaskFromWorkingsItem(scope, wItem)}
              title={`Crea una task per "${wItem.title}"`}
            >
              <Plus size={11} /> Crea Task
            </button>
            {allowDelete && (
              <button
                type="button"
                className="tvw-row-del-btn"
                title="Elimina funzionamento"
                onClick={() => handleDeleteWorkingsItem(scope, wItem.id)}
              >
                <Trash2 size={12} />
              </button>
            )}
            <button
              type="button"
              className={`tvw-task-folder-toggle ${hasExpandableBody && isExpanded ? 'is-open' : ''}`}
              aria-expanded={hasExpandableBody ? isExpanded : false}
              aria-label={isExpanded ? `Chiudi sorgenti di ${wItem.title}` : `Espandi sorgenti di ${wItem.title}`}
              title={isExpanded ? 'Chiudi sorgenti' : 'Espandi sorgenti'}
              onClick={toggleItemExpanded}
            >
              <span>{sources.length}</span>
              {hasExpandableBody && isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
            </button>
          </div>
        </div>

        {isAddingSrcHere && (
          <form
            className="tvw-companion-add-box"
            onSubmit={(e) => handleAddWorkingsSource(e, scope, wItem.id)}
          >
            <div className="tvw-companion-mode-row">
              <button
                type="button"
                className={`tvw-filter-pill ${workingsSrcMode === 'vault' ? 'is-active' : ''}`}
                onClick={() => setWorkingsSrcMode('vault')}
              >
                Dai tuoi siti ({sites.length})
              </button>
              <button
                type="button"
                className={`tvw-filter-pill ${workingsSrcMode === 'external' ? 'is-active' : ''}`}
                onClick={() => setWorkingsSrcMode('external')}
              >
                Nuovo link esterno
              </button>
            </div>
            {workingsSrcMode === 'vault' ? (
              <div className="tvw-quick-bar">
                <select
                  className="tvw-companion-select"
                  value={workingsSrcPickId || sites[0]?.id || ''}
                  onChange={(e) => setWorkingsSrcPickId(e.target.value)}
                >
                  {sites.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.entryType === 'project' ? 'Project' : 'Website'})
                    </option>
                  ))}
                </select>
                <button type="submit" className="tvw-btn-accent-solid">
                  <Plus size={13} /> Collega
                </button>
                <button
                  type="button"
                  className="tvw-icon-btn"
                  onClick={() => setAddingWorkingsSourceKey(null)}
                >
                  <X size={13} />
                </button>
              </div>
            ) : (
              <div className="tvw-companion-ext-grid">
                <input
                  value={workingsSrcName}
                  onChange={(e) => setWorkingsSrcName(e.target.value)}
                  placeholder="Nome sorgente (es. COINGPT)"
                />
                <input
                  required
                  value={workingsSrcUrl}
                  onChange={(e) => setWorkingsSrcUrl(e.target.value)}
                  placeholder="https://... (Website, Repo, MCP)"
                  autoFocus
                />
                <select
                  value={workingsSrcKind}
                  onChange={(e) =>
                    setWorkingsSrcKind(e.target.value as TradingCompanionKind | 'auto')
                  }
                >
                  <option value="auto">Auto</option>
                  <option value="sito">Sito</option>
                  <option value="repo">Repo</option>
                  <option value="mcp">MCP</option>
                </select>
                <button type="submit" className="tvw-btn-accent-solid">
                  <Plus size={13} /> Aggiungi
                </button>
              </div>
            )}
            <ResourceTagComposer value={workingsSrcTagsDraft} onChange={setWorkingsSrcTagsDraft} catalog={projectTaskTags} />
          </form>
        )}

        {isExpanded && sources.length > 0 && (
          <div className="tvw-workings-item-sources">
            {sources.map((src) => {
              const kindBadge = (src.kind || inferCompanionKind(src.url, src.name)).toUpperCase();
              const srcDone = isWorkingsSourceDone(src);
              return (
                <div key={src.id} className={`tvw-workings-source-row ${srcDone ? 'is-done' : ''}`}>
                  <button
                    type="button"
                    className="tvw-checkbox-btn"
                    aria-label={srcDone ? 'Segna da fare' : 'Segna completato'}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleWorkingsSourceDone(scope, wItem.id, src.id, srcDone);
                    }}
                  >
                    <span className={`tvw-checkbox is-sm ${srcDone ? 'is-checked' : ''}`}>
                      {srcDone && <Check size={11} strokeWidth={3} />}
                    </span>
                  </button>
                  <span className="tvw-workings-source-kind">{kindBadge}</span>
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
                  <button
                    type="button"
                    className="tvw-workings-task-btn"
                    onClick={() => handleCreateTaskFromWorkingsSource(scope, src)}
                    title={`Crea subito una task collegata per ${src.name}`}
                  >
                    <Plus size={11} /> Crea Task
                  </button>
                  {allowDelete && (
                    <button
                      type="button"
                      className="tvw-row-del-btn"
                      title="Rimuovi sorgente"
                      onClick={() => handleRemoveWorkingsSource(scope, wItem.id, src.id)}
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderAddWorkingsItemForm = (scope: 'overview' | string) => (
    <form className="tvw-companion-add-box" onSubmit={(e) => handleAddWorkingsItem(e, scope)}>
      <div className="tvw-quick-bar">
        <input
          required
          type="text"
          value={newWorkingsTitle}
          onChange={(e) => setNewWorkingsTitle(e.target.value)}
          placeholder="Titolo funzionamento (es. Riceve signals da..., Calcola punteggio...) *"
          autoFocus
        />
        <input
          type="text"
          value={newWorkingsDetail}
          onChange={(e) => setNewWorkingsDetail(e.target.value)}
          placeholder="Dettaglio / nota (opz.)"
        />
        <button type="submit" className="tvw-btn-accent-solid">
          <Plus size={13} /> Aggiungi
        </button>
        <button
          type="button"
          className="tvw-icon-btn"
          onClick={() => setAddingWorkingsItemScope(null)}
          aria-label="Chiudi"
        >
          <X size={13} />
        </button>
      </div>
    </form>
  );

  const renderSingleSectionView = (
    sec: TradingSectionItem,
    onlyCardId?: LockableCardId
  ) => {
    if (!activeSite) return null;
    const allSections = activeSite.sections || [];
    const isPinnedRender = Boolean(onlyCardId);
    const isBlueprintSectionMode =
      !isPinnedRender && (diagramViewMode === 'split' || diagramViewMode === 'options');
    const shouldRenderCard = (cardId: LockableCardId, normalCondition: boolean) => {
      if (isPinnedRender) return onlyCardId === cardId;
      if (isBlueprintSectionMode) return false;
      return normalCondition;
    };
          const childSections = getDescendantSections(sec.id, allSections);
          const secDepthInView = getSectionDepth(sec, allSections);
          const isOptionDeckView =
            !isPinnedRender &&
            sec.id === selectedHeaderSection?.id &&
            (secDepthInView === 1 || (isFormaLayout && secDepthInView === 0)) &&
            childSections.length > 0;
          const activeOptionIds = isOptionDeckView
            ? selectedCardOptionIds.filter((id) =>
                allSections.some((c) => c.id === id && c.parentId === sec.id)
              )
            : [];
          const isOptionFilterActive = activeOptionIds.length > 0;
          const activeOptionSubtreeIdSet = isOptionFilterActive
            ? new Set(
                activeOptionIds.flatMap((id) => [
                  id,
                  ...getDescendantSections(id, allSections).map((d) => d.id),
                ])
              )
            : null;
          const effectiveChildSections = activeOptionSubtreeIdSet
            ? childSections.filter((c) => activeOptionSubtreeIdSet.has(c.id))
            : childSections;
          const actionTargetSec =
            activeOptionIds.length === 1
              ? allSections.find((s) => s.id === activeOptionIds[0]) || sec
              : sec;
          const sectionLayout = folderBuilderLayout(sec);
          const renderChildOriginTag = (child: TradingSectionItem, count: number) => {
            const intermediateAncestors = getSectionAncestors(child, allSections).filter(
              (anc) => anc.id !== sec.id && anc.parentId === sec.id
            );
            return (
              <div className="tvw-child-origin-tags" key={`origin-${child.id}`}>
                {intermediateAncestors.map((anc) => (
                  <button
                    key={anc.id}
                    type="button"
                    className="tvw-child-origin-tag is-subfolder-tag"
                    style={{ '--child-accent': anc.color || '#a3e635' } as React.CSSProperties}
                    onClick={() => handleSelectLeftNode(activeSite.id, anc.id)}
                    title={`Apri Card ${anc.title}`}
                  >
                    <span className="tvw-child-origin-dot" />
                    {anc.title}
                  </button>
                ))}
                <button
                  type="button"
                  className={`tvw-child-origin-tag ${
                    intermediateAncestors.length > 0 ? 'is-subsubfolder-tag' : 'is-subfolder-tag'
                  }`}
                  style={{ '--child-accent': child.color || '#a3e635' } as React.CSSProperties}
                  onClick={() => handleSelectLeftNode(activeSite.id, child.id)}
                  title={`Apri ${child.title}`}
                >
                  <span className="tvw-child-origin-dot" />
                  {child.title}
                  <span>{count}</span>
                </button>
              </div>
            );
          };
          const isSecOpen = !collapsedSectionIds[sec.id];
          const secTasks = isOptionFilterActive ? [] : (sec.tasks || []);
          const secDone = secTasks.filter((t) => t.done).length;
          const secHowTos = isOptionFilterActive ? [] : (sec.howTos || []);
          const displayHowTos: ResolvedHowToRecord[] = isOptionFilterActive
            ? (() => {
                const effIds = new Set(effectiveChildSections.map((s) => s.id));
                const secById = new Map(allSections.map((s) => [s.id, s]));
                return allSiteHowToRecords
                  .filter((rec) => rec.linkedSectionIds.some((sid) => effIds.has(sid)))
                  .map((rec) => {
                    const primaryId =
                      rec.linkedSectionIds.find((sid) => effIds.has(sid)) ||
                      effectiveChildSections[0]?.id ||
                      sec.id;
                    return {
                      item: rec.item,
                      ownerScopeId: rec.ownerScopeId,
                      section: secById.get(primaryId) || sec,
                      linkedSectionIds: rec.linkedSectionIds,
                    };
                  });
              })()
            : collectFolderHowTos(sec, allSections, activeSite.overviewHowTos || []);
          const secImages = isOptionFilterActive ? [] : (sec.images || []);
          const secAllImages: AggregatedImageEntry[] = isOptionFilterActive ? [] : (() => {
            const seen = new Set<string>();
            const list: AggregatedImageEntry[] = [];
            const push = (entry: AggregatedImageEntry) => {
              const k = entry.img.id || entry.img.url;
              if (!k || seen.has(k)) return;
              seen.add(k);
              list.push(entry);
            };
            for (const img of secImages) {
              push({
                key: `sec-${sec.id}-${img.id}`,
                img,
                originKind: 'section',
                sectionId: sec.id,
              });
            }
            for (const t of secTasks) {
              for (const img of t.images || []) {
                push({
                  key: `task-${sec.id}-${t.id}-${img.id}`,
                  img,
                  originKind: 'task',
                  sectionId: sec.id,
                  taskId: t.id,
                  tagLabel: t.text,
                  tagColor: sec.color,
                });
              }
            }
            return sortResources(list, (entry) => resourceImageKey(entry.img, sec.id));
          })();
          const secWebsites = isOptionFilterActive ? [] : (() => {
            const seen = new Set<string>();
            const list: TradingCompanionSite[] = [];
            const push = (w: TradingCompanionSite) => {
              const k = normalizeWebsiteKey(w);
              if (seen.has(k)) return;
              seen.add(k);
              list.push(w);
            };
            for (const w of sec.websites || []) push(w);
            for (const w of collectWorkingsSources(sec.workings)) push(w);
            for (const w of collectSectionTaskLinks(sec.tasks || [])) push(w);
            for (const c of activeSite.companions || []) {
              if (c.linkedSectionIds?.includes(sec.id)) push(c);
            }
            for (const otherSec of allSections) {
              for (const w of otherSec.websites || []) {
                if (w.linkedSectionIds?.includes(sec.id)) push(w);
              }
            }
            return sortResources(list, (link) => resourceLinkKey(link, sec.id));
          })();
          const secNotes = isOptionFilterActive
            ? []
            : (activeSite.notes || []).filter((n) => n.sectionId === sec.id);
          const noteSources = isOptionFilterActive
            ? effectiveChildSections
            : [sec, ...effectiveChildSections];
          const noteGroups = noteSources.map((section) => ({ section, notes: (activeSite.notes || []).filter((note) => note.sectionId === section.id) })).filter((group) => group.notes.length > 0);
          const totalNotes = noteGroups.reduce((count, group) => count + group.notes.length, 0);
          const isAddingTaskHere = addingTaskForSectionId === actionTargetSec.id;
          const isAddingNoteHere = addingNoteForSectionId === actionTargetSec.id;
          const isAddingHowToHere = addingHowToForSectionId === actionTargetSec.id;
          const isSecNotesOpen =
            sec.id in secNotesOpenMap ? secNotesOpenMap[sec.id] : true;
          const isSecImagesOpen =
            sec.id in secImagesOpenMap ? secImagesOpenMap[sec.id] : true;
          const isSecHowToOpen =
            sec.id in secHowToOpenMap
              ? secHowToOpenMap[sec.id]
              : displayHowTos.length > 0 || isAddingHowToHere;
          const showNotesUnderSection = true;
          const isAddingLinkToSec =
            addingLinkTarget?.kind === 'section' &&
            addingLinkTarget.sectionId === actionTargetSec.id;
          const isAddingWebsiteToSec =
            isAddingLinkToSec && (addingLinkTarget.group || 'website') === 'website';
          const isAddingRepoToSec =
            isAddingLinkToSec && addingLinkTarget.group === 'repo';
          const secSiteLinks = secWebsites.filter((w) => !isRepositoryCompanion(w));
          const childWebsiteGroups = effectiveChildSections.map((section) => ({
            section,
            links: [
              ...(section.websites || []),
              ...collectWorkingsSources(section.workings),
              ...collectSectionTaskLinks(section.tasks || []),
              ...(activeSite.companions || []).filter((c) => c.linkedSectionIds?.includes(section.id)),
            ].filter((link) => !isRepositoryCompanion(link)),
          })).map((group) => ({ ...group, links: sortResources(group.links, (link) => resourceLinkKey(link, sec.id)) })).filter((group) => group.links.length > 0);
          const totalWebsites = secSiteLinks.length + childWebsiteGroups.reduce((count, group) => count + group.links.length, 0);
          const secRepoEntries = collectFolderRepositories(sec, allSections, activeSite.companions || []);
          const repoSources = isOptionFilterActive
            ? effectiveChildSections
            : [sec, ...effectiveChildSections];
          const repoGroups = repoSources.map((section) => ({ section, entries: sortResources(secRepoEntries.filter((entry) => entry.sectionId === section.id), (entry) => resourceLinkKey(entry.resource, sec.id)) })).filter((group) => group.entries.length > 0);
          const secRepoLinks = repoGroups.flatMap((group) => group.entries.map((entry) => entry.resource));
          const secPrimaryRepo =
            secRepoLinks.find((w) => /github\.com/i.test(w.url || '')) ||
            secRepoLinks[0] ||
            secWebsites.find((w) => /github\.com/i.test(w.url || ''));
          const secPrimaryRepoKind: TradingCompanionKind = secPrimaryRepo
            ? secPrimaryRepo.kind ||
              inferCompanionKind(secPrimaryRepo.url, secPrimaryRepo.name)
            : 'repo';
          const secRepoKindLabelMap: Record<TradingCompanionKind, string> = {
            mcp: 'MCP',
            repo: 'Repo',
            skill: 'Skill',
            sito: 'Sito',
          };

          const parentSec = sec.parentId
            ? allSections.find((p) => p.id === sec.parentId)
            : undefined;

          const howToIdSet = new Set(secHowTos.map((h) => h.id));
          const folderTaskFilter = folderTaskFilters[sec.id] || 'in-corso';
          const visibleFolderTask = (task: TradingChecklistItem) => folderTaskFilter === 'tutte' || (folderTaskFilter === 'fatte' ? task.done : !task.done);
          const visibleFolderTasks = secTasks.filter(visibleFolderTask);
          const childTaskGroups = effectiveChildSections.map((section) => ({ section, tasks: section.tasks || [] })).filter((group) => group.tasks.length > 0);
          const visibleChildTaskGroups = childTaskGroups.map((group) => ({ ...group, tasks: group.tasks.filter(visibleFolderTask) })).filter((group) => group.tasks.length > 0);
          const totalTasks = secTasks.length + childTaskGroups.reduce((count, group) => count + group.tasks.length, 0);
          const childImageGroups = effectiveChildSections.map((section) => ({ section, entries: sortResources([...(coverResourceImage(section) ? [{ key: `cover-${section.id}`, img: coverResourceImage(section)!, originKind: 'cover' as const, sectionId: section.id, tagLabel: section.title, tagColor: section.color }] : []), ...(section.images || []).map((img): AggregatedImageEntry => ({ key: `sec-${section.id}-${img.id}`, img, originKind: 'section', sectionId: section.id })), ...(section.tasks || []).flatMap((task) => (task.images || []).map((img): AggregatedImageEntry => ({ key: `task-${section.id}-${task.id}-${img.id}`, img, originKind: 'task', sectionId: section.id, taskId: task.id, tagLabel: task.text, tagColor: section.color })))], (entry) => resourceImageKey(entry.img, sec.id)) })).filter((group) => group.entries.length > 0);
          const totalImages = secAllImages.length + childImageGroups.reduce((count, group) => count + group.entries.length, 0);

          const renderSectionTaskCard = (task: TradingChecklistItem) => renderTaskCardContent(sec, task, secHowTos, howToIdSet);

          const cardsBody = (
            <>
                  {/* INDEPENDENT FLOATING COVER CARDS DECK (inside the 24-col Builder Grid so cards can sit to its right!) */}
                  {!isPinnedRender && sec.id === selectedHeaderSection?.id && renderCoversFloatingDeckInGrid(sec, sectionLayout)}

                  {/* VISIBLE DESCRIPTION BANNER (Always at top under Hero/Cover) */}
                  {!isPinnedRender && (sec.description?.trim() || isEditMode || editingDescScope === sec.id) && (
                    <div className={`tvw-entity-desc-banner ${!sec.description?.trim() ? 'is-empty' : ''}`}>
                      <div className="tvw-entity-desc-content">
                        <span className="tvw-entity-desc-label">Descrizione · {sec.title}</span>
                        {isEditMode || editingDescScope === sec.id ? (
                          <textarea
                            className="tvw-entity-desc-input"
                            rows={2}
                            value={sec.description || ''}
                            onChange={(e) => handleUpdateEntityDescription(sec.id, e.target.value)}
                            onBlur={() => setEditingDescScope(null)}
                            placeholder="Descrivi cosa fa questa cartella / sotto-cartella..."
                            autoFocus={editingDescScope === sec.id}
                          />
                        ) : (
                          <p
                            className="tvw-entity-desc-text"
                            onDoubleClick={() => setEditingDescScope(sec.id)}
                          >
                            {sec.description}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        className="tvw-inline-edit-trigger"
                        onClick={() =>
                          setEditingDescScope(editingDescScope === sec.id ? null : sec.id)
                        }
                        title="Modifica descrizione"
                      >
                        <Edit3 size={12} /> {editingDescScope === sec.id ? 'Fine' : 'Modifica'}
                      </button>
                    </div>
                  )}

                  {/* FUNZIONAMENTO CARD (Multiple Funzionamenti, each with Sources & Option A "+ Crea Task") */}
                  {shouldRenderCard('funzionamento', activeFolderPanels.includes('funzionamento')) && (() => {
                    const isWorkingsOpen = !collapsedFolderWorkings[sec.id];
                    const ownItems = isOptionFilterActive ? [] : getWorkingsItems(sec.workings);
                    const childWorkingsGroups = effectiveChildSections
                      .map((ch) => ({ section: ch, items: getWorkingsItems(ch.workings) }))
                      .filter((g) => g.items.length > 0);
                    const totalItemsCount =
                      ownItems.length +
                      childWorkingsGroups.reduce((acc, g) => acc + g.items.length, 0);
                    const isAddingItemHere = addingWorkingsItemScope === actionTargetSec.id;
                    return (
                      <section
                        className={`tvw-sec-card tvw-sec-folder ${isWorkingsOpen ? 'is-open' : ''} ${isCardLocked(sec.id, 'funzionamento') ? 'tvw-is-locked-card' : ''} ${isPinnedRender ? 'tvw-is-pinned-card' : ''}`}
                        data-builder-card="funzionamento"
                        data-list-cols={builderCardListCols(sectionLayout, 'funzionamento') > 1 ? String(builderCardListCols(sectionLayout, 'funzionamento')) : undefined}
                        style={isPinnedRender ? undefined : builderCardStyle(sectionLayout, 'funzionamento')}
                        aria-label={`Funzionamento di ${sec.title}`}
                      >
                        <div className="tvw-sec-head tvw-sec-folder-head">
                          <div className="tvw-sec-head-left">
                            <button
                              type="button"
                              className="tvw-section-collapse-title"
                              aria-expanded={isWorkingsOpen}
                              onClick={() =>
                                setCollapsedFolderWorkings((prev) => ({
                                  ...prev,
                                  [sec.id]: !prev[sec.id],
                                }))
                              }
                            >
                              {isWorkingsOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                              <span className="orb-builder-card-icon"><Cpu size={15} /></span>
                              <strong>Funzionamento</strong>
                              <span className="tvw-sec-pill-cnt">{totalItemsCount}</span>
                            </button>
                            {isPinnedRender && renderPinnedOriginPill(sec.id, sec.title, sec.color, getCardLockMode(sec.id, 'funzionamento'))}
                          </div>
                          <div className="tvw-step-row-actions">
                            <button
                              type="button"
                              className="tvw-inline-edit-trigger"
                              onClick={() => {
                                setCollapsedFolderWorkings((prev) => ({ ...prev, [sec.id]: false }));
                                setAddingWorkingsItemScope(isAddingItemHere ? null : actionTargetSec.id);
                                setNewWorkingsTitle('');
                                setNewWorkingsDetail('');
                              }}
                            >
                              <Plus size={12} /> Funzionamento
                            </button>
                            {renderCardLockButton(sec.id, 'funzionamento', sec.title)}
                          </div>
                        </div>

                        {isWorkingsOpen && (
                          <div className="tvw-workings-body">
                            {isAddingItemHere && renderAddWorkingsItemForm(actionTargetSec.id)}

                            {ownItems.length > 0 && (
                              <div className="tvw-workings-sources-list">
                                {ownItems.map((wItem, idx) =>
                                  renderWorkingsItemCard(sec.id, wItem, idx, true)
                                )}
                              </div>
                            )}

                            {childWorkingsGroups.map(({ section: ch, items: chItems }) => (
                              <div key={ch.id} className="tvw-workings-sources-list">
                                {chItems.map((wItem, idx) => (
                                  <div
                                    key={`${ch.id}-${wItem.id}`}
                                    className="tvw-workings-grid-cell"
                                    style={{ '--folder-tab-accent': ch.color || '#a3e635' } as React.CSSProperties}
                                  >
                                    {renderChildOriginTag(ch, chItems.length)}
                                    {renderWorkingsItemCard(ch.id, wItem, idx, true)}
                                  </div>
                                ))}
                              </div>
                            ))}

                            {ownItems.length === 0 &&
                              childWorkingsGroups.length === 0 &&
                              !isAddingItemHere && (
                                <div className="tvw-empty-inline">
                                  Nessun funzionamento ancora — clicca{' '}
                                  <button
                                    type="button"
                                    className="tvw-link-inline-btn"
                                    onClick={() => setAddingWorkingsItemScope(sec.id)}
                                  >
                                    + Funzionamento
                                  </button>{' '}
                                  per aggiungerne uno o più.
                                </div>
                              )}
                          </div>
                        )}
                      </section>
                    );
                  })()}

                  {/* 1° · NOTE & PROMEMORIA DELLA SEZIONE */}
                  {shouldRenderCard('notes', activeFolderPanels.includes('notes')) && (
                    <div
                      data-builder-card="notes"
                      data-list-cols={builderCardListCols(sectionLayout, 'notes') > 1 ? String(builderCardListCols(sectionLayout, 'notes')) : undefined}
                      style={isPinnedRender ? undefined : builderCardStyle(sectionLayout, 'notes')}
                      className={`tvw-folder-media-plain ${isCardLocked(sec.id, 'notes') ? 'tvw-is-locked-card' : ''} ${isPinnedRender ? 'tvw-is-pinned-card' : ''}`}
                    >
                      <div
                        className="tvw-sec-substrip"
                        aria-label={`Note per ${sec.title}`}
                      >
                      <div className="tvw-ni-col is-notes">

                        <div className="tvw-section-head">
                          <div className="tvw-card-head-title-group">
                            <button
                              type="button"
                              className="tvw-section-collapse-title"
                              aria-expanded={isSecNotesOpen}
                              onClick={() =>
                                setSecNotesOpenMap((prev) => ({
                                  ...prev,
                                  [sec.id]: !isSecNotesOpen,
                                }))
                              }
                            >
                              {isSecNotesOpen ? (
                                <ChevronDown size={14} />
                              ) : (
                                <ChevronRight size={14} />
                              )}
                              <span className="tvw-ov-section-title">
                                <span className="orb-builder-card-icon"><StickyNote size={15} /></span> Note
                              </span>
                            </button>
                            {isPinnedRender && renderPinnedOriginPill(sec.id, sec.title, sec.color, getCardLockMode(sec.id, 'notes'))}
                          </div>
                          <div className="tvw-step-row-actions">
                            <button
                              type="button"
                              className="tvw-inline-edit-trigger"
                              onClick={() => {
                                setSecNotesOpenMap((prev) => ({
                                  ...prev,
                                  [sec.id]: true,
                                }));
                                setAddingNoteForSectionId(
                                  isAddingNoteHere ? null : actionTargetSec.id
                                );
                              }}
                            >
                              <Plus size={12} /> Aggiungi Nota
                            </button>
                            {renderCardLockButton(sec.id, 'notes', sec.title)}
                          </div>
                        </div>

                        {isSecNotesOpen && (
                          <>
                            {isAddingNoteHere && (
                              <form
                                className="tvw-companion-add-box"
                                onSubmit={(e) => handleAddNote(e, actionTargetSec.id)}
                              >
                                <div className="tvw-ov-note-add">
                                  <input
                                    type="text"
                                    className={`tvw-ov-label-input is-tone-${newNoteTone}`}
                                    value={newNoteLabel}
                                    onChange={(e) => setNewNoteLabel(e.target.value)}
                                    placeholder="Oggi / OCCHIO..."
                                  />
                                  <div
                                    className="tvw-note-tone-dots"
                                    role="group"
                                    aria-label="Colore etichetta nota"
                                  >
                                    {(
                                      [
                                        { id: 'default', hex: '#cbd5e1', title: 'Standard' },
                                        { id: 'rose', hex: '#fb7185', title: 'Rosso (OCCHIO)' },
                                        { id: 'gold', hex: '#fde047', title: 'Giallo (IDEA)' },
                                        { id: 'cyan', hex: '#38bdf8', title: 'Ciano (INFO)' },
                                        { id: 'accent', hex: '#a3ff12', title: 'Verde (SETUP)' },
                                      ] as const
                                    ).map((t) => (
                                      <button
                                        key={t.id}
                                        type="button"
                                        className={`tvw-tone-dot ${
                                          newNoteTone === t.id ? 'is-selected' : ''
                                        }`}
                                        style={{ background: t.hex }}
                                        title={t.title}
                                        onClick={() => setNewNoteTone(t.id)}
                                      />
                                    ))}
                                  </div>
                                  <input
                                    type="text"
                                    className="tvw-ov-text-input"
                                    value={newNoteText}
                                    onChange={(e) => setNewNoteText(e.target.value)}
                                    placeholder={`Nota per ${sec.title}...`}
                                    autoFocus
                                  />
                                  {renderCompactItemTagPicker(
                                    newNoteTag,
                                    newNoteTagColor,
                                    setNewNoteTag,
                                    setNewNoteTagColor,
                                    'Tag della nota'
                                  )}
                                  <button type="submit" className="tvw-btn-outline">
                                    <Check size={13} /> Salva
                                  </button>
                                  <button
                                    type="button"
                                    className="tvw-icon-btn"
                                    onClick={() => setAddingNoteForSectionId(null)}
                                    aria-label="Chiudi"
                                  >
                                    <X size={13} />
                                  </button>
                                </div>
                              </form>
                            )}

                            {totalNotes > 0 && (
                              <div className="tvw-ov-notes-list">
                                {noteGroups.flatMap(({ section, notes }) => notes.map((note) => {
                                  const tone =
                                    note.tone ||
                                    (/^(occhio|attenzione|rischio|warning|stop|no\s)/i.test(
                                      note.dateLabel
                                    )
                                      ? 'rose'
                                      : 'default');
                                  return (
                                    <div key={note.id} className="tvw-ov-note-row">
                                      {isEditMode ? (
                                        <input
                                          type="text"
                                          className={`tvw-ov-label-edit is-tone-${tone}`}
                                          value={note.dateLabel}
                                          onChange={(e) =>
                                            handleEditNote(
                                              note.id,
                                              'dateLabel',
                                              e.target.value
                                            )
                                          }
                                          placeholder="Etichetta"
                                        />
                                      ) : (
                                        <span
                                          className={`tvw-ov-note-date is-tone-${tone}`}
                                          onDoubleClick={() => setIsEditMode(true)}
                                        >
                                          {note.dateLabel}
                                        </span>
                                      )}
                                      {section.id !== sec.id && (
                                        <button type="button" className={`tvw-note-sec-tag ${section.parentId ? 'is-subfolder-tag' : ''}`}
                                          style={{ '--folder-tag-accent': section.color } as React.CSSProperties}
                                          title={`Vai alla sezione ${section.title}`}
                                          onClick={() => handleJumpToSection(section.id)}>
                                          <span className="tvw-note-sec-dot" style={{ background: section.color }} />
                                          <span>{section.title}</span>
                                        </button>
                                      )}
                                      {note.tag && (
                                        <button
                                          type="button"
                                          className={`tvw-child-origin-tag tvw-task-tag is-clickable ${selectedTagFilter?.toLocaleLowerCase() === note.tag.trim().toLocaleLowerCase() ? 'is-active-filter' : ''}`}
                                          style={{ '--child-accent': taskTagColor(note.tagColor || projectTaskTags.find((t) => t.name.toLocaleLowerCase() === note.tag?.toLocaleLowerCase())?.color) } as React.CSSProperties}
                                          title={`Mostra tutto quello taggato con "${note.tag}"`}
                                          onClick={() => handleToggleTagFilter(note.tag!)}
                                        >
                                          <span className="tvw-child-origin-dot" />
                                          {note.tag}
                                        </button>
                                      )}
                                      {isEditMode ? (
                                        <input
                                          type="text"
                                          className="tvw-direct-input"
                                          value={note.text}
                                          onChange={(e) =>
                                            handleEditNote(
                                              note.id,
                                              'text',
                                              e.target.value
                                            )
                                          }
                                        />
                                      ) : (
                                        <span
                                          className={`tvw-ov-note-text ${
                                            tone === 'rose' ? 'is-occhio-text' : ''
                                          }`}
                                          onDoubleClick={() => setIsEditMode(true)}
                                        >
                                          {note.text}
                                        </span>
                                      )}
                                      <button
                                        type="button"
                                        className="tvw-row-del-btn"
                                        title="Elimina nota"
                                        onClick={() => handleDeleteNote(note.id)}
                                      >
                                        <Trash2 size={13} />
                                      </button>
                                    </div>
                                  );
                                }))}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                    </div>
                  )}

                  {/* 0° · REPOSITORY, WEBSITE & IMMAGINI DELLA SEZIONE (Visibili solo se selezionati nella barra sotto Overview) */}
                  {shouldRenderCard(
                    'resources',
                    activeFolderPanels.includes('resources') ||
                      activeFolderPanels.includes('repo') ||
                      activeFolderPanels.includes('website') ||
                      activeFolderPanels.includes('images') ||
                      isAddingLinkToSec
                  ) && (
                    <div
                      className={`tvw-sec-substrip tvw-resource-split-stack ${collapsedFolderResources[sec.id] ? 'is-collapsed' : ''} ${isCardLocked(sec.id, 'resources') ? 'tvw-is-locked-card' : ''} ${isPinnedRender ? 'tvw-is-pinned-card' : ''}`}
                      data-builder-card="resources"
                      style={isPinnedRender ? undefined : builderCardStyle(sectionLayout, 'resources')}
                      aria-label={`Risorse collegate a ${sec.title}`}
                    >
                      <div className="tvw-resources-group-title">
                        <button type="button" className="tvw-resources-collapse" aria-expanded={!collapsedFolderResources[sec.id]} aria-label={`${collapsedFolderResources[sec.id] ? 'Espandi' : 'Chiudi'} Risorse di ${sec.title}`} onClick={() => setCollapsedFolderResources((prev) => ({ ...prev, [sec.id]: !prev[sec.id] }))}>{collapsedFolderResources[sec.id] ? <ChevronRight size={14} /> : <ChevronDown size={14} />}<span className="orb-builder-card-icon"><Layers size={15} /></span><strong>Risorse</strong></button>
                        {isPinnedRender && renderPinnedOriginPill(sec.id, sec.title, sec.color, getCardLockMode(sec.id, 'resources'))}
                        <div className="tvw-resources-header-options">
                          <button type="button" className="tvw-resources-header-option is-cyan" title="Repository" aria-label={`Repository (${secRepoLinks.length})`} aria-expanded={!collapsedSectionRepos[sec.id]} onClick={() => { setCollapsedFolderResources((prev) => ({ ...prev, [sec.id]: false })); if (!activeFolderPanels.includes('resources') && !activeFolderPanels.includes('repo')) toggleFolderPanel('repo'); setCollapsedSectionRepos((prev) => ({ ...prev, [sec.id]: !prev[sec.id] })); }}>{collapsedSectionRepos[sec.id] ? <ChevronRight size={13} /> : <ChevronDown size={13} />}<GitBranch size={13} /> ({secRepoLinks.length})</button>
                          {renderResourceSizeSelector(sec.id, 'repo')}
                          <button type="button" className="tvw-resources-header-option" title="Website" aria-label={`Website (${totalWebsites})`} aria-expanded={!collapsedSectionWebsites[sec.id]} onClick={() => { setCollapsedFolderResources((prev) => ({ ...prev, [sec.id]: false })); if (!activeFolderPanels.includes('resources') && !activeFolderPanels.includes('website')) toggleFolderPanel('website'); setCollapsedSectionWebsites((prev) => ({ ...prev, [sec.id]: !prev[sec.id] })); }}>{collapsedSectionWebsites[sec.id] ? <ChevronRight size={13} /> : <ChevronDown size={13} />}<Globe size={13} /> ({totalWebsites})</button>
                          {renderResourceSizeSelector(sec.id, 'website')}
                          <button type="button" className="tvw-resources-header-option is-violet" title="Immagini" aria-label={`Immagini (${totalImages})`} aria-expanded={isSecImagesOpen} onClick={() => { setCollapsedFolderResources((prev) => ({ ...prev, [sec.id]: false })); if (!activeFolderPanels.includes('resources') && !activeFolderPanels.includes('images')) toggleFolderPanel('images'); setSecImagesOpenMap((prev) => ({ ...prev, [sec.id]: !isSecImagesOpen })); }}>{isSecImagesOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}<ImageIcon size={13} /> ({totalImages})</button>
                          {renderResourceSizeSelector(sec.id, 'images')}
                        </div>
                        <div className="tvw-resources-add-actions">
                          <button type="button" className="tvw-inline-edit-trigger" onClick={() => { setCollapsedFolderResources((prev) => ({ ...prev, [sec.id]: false })); setCollapsedSectionWebsites((prev) => ({ ...prev, [sec.id]: false })); handleOpenLinkTarget({ kind: 'section', sectionId: actionTargetSec.id, group: 'website' }); }}><Plus size={12} /> Sito</button>
                          <button type="button" className="tvw-inline-edit-trigger" onClick={() => { setCollapsedFolderResources((prev) => ({ ...prev, [sec.id]: false })); setCollapsedSectionRepos((prev) => ({ ...prev, [sec.id]: false })); handleOpenLinkTarget({ kind: 'section', sectionId: actionTargetSec.id, group: 'repo' }); }}><Plus size={12} /> Repo</button>
                          <button type="button" className="tvw-inline-edit-trigger" disabled={uploadingShot} onClick={() => { setCollapsedFolderResources((prev) => ({ ...prev, [sec.id]: false })); setSecImagesOpenMap((prev) => ({ ...prev, [sec.id]: true })); triggerPhotoUpload({ kind: 'section', sectionId: actionTargetSec.id }); }}><Plus size={12} /> Foto</button>
                          {renderCardLockButton(sec.id, 'resources', sec.title)}
                        </div>
                      </div>
                      {(isPinnedRender || activeFolderPanels.includes('resources') || activeFolderPanels.includes('repo') || isAddingRepoToSec) && (
                        <div className={`tvw-resource-subgroup is-repo ${collapsedSectionRepos[sec.id] ? 'is-closed' : ''}`} data-resource-size={resourceItemSize(sec.id, 'repo')}>

                          <div className="tvw-resource-subhead">
                            <button type="button" className="tvw-section-collapse-title"
                              aria-expanded={!collapsedSectionRepos[sec.id]}
                              onClick={() => setCollapsedSectionRepos((prev) => ({ ...prev, [sec.id]: !prev[sec.id] }))}>
                              {collapsedSectionRepos[sec.id] ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
                              <span className="tvw-ov-section-title is-sm is-cyan">
                                <GitBranch size={12} />
                                <span>REPOSITORY ({secRepoLinks.length})</span>
                              </span>
                            </button>
                            <button
                              type="button"
                              className="tvw-inline-edit-trigger"
                              onClick={() => {
                                setCollapsedSectionRepos((prev) => ({ ...prev, [sec.id]: false }));
                                handleOpenLinkTarget({
                                  kind: 'section',
                                  sectionId: sec.id,
                                  group: 'repo',
                                });
                              }}
                            >
                              <Plus size={12} /> Repo
                            </button>
                          </div>
                          {!collapsedSectionRepos[sec.id] && secRepoLinks.length > 0 && (
                            <div className="tvw-top-websites-grid tvw-resource-cards-grid">
                              {repoGroups.flatMap(({ section, entries }) => entries.map(({ resource, sectionId }, index) => <div className="tvw-resource-card-cell" key={`${sectionId}-${resource.id}`}>
                                {section.id !== sec.id && index === 0 && renderChildOriginTag(section, entries.length)}
                                {renderAttachedWebsiteCard(resource, () => handleRemoveSectionWebsite(sectionId, resource), false, false, sec.id)}
                              </div>))}
                            </div>
                          )}
                          {!collapsedSectionRepos[sec.id] && isAddingRepoToSec &&
                            renderInlineLinkAdderForm(`COLLEGA REPOSITORY A "${sec.title}"`)}
                        </div>
                      )}

                      {(isPinnedRender || activeFolderPanels.includes('resources') || activeFolderPanels.includes('website') || isAddingWebsiteToSec) && (
                        <div className={`tvw-resource-subgroup is-website ${collapsedSectionWebsites[sec.id] ? 'is-closed' : ''}`} data-resource-size={resourceItemSize(sec.id, 'website')}>

                          <div className="tvw-resource-subhead">
                            <button type="button" className="tvw-section-collapse-title"
                              aria-expanded={!collapsedSectionWebsites[sec.id]}
                              onClick={() => setCollapsedSectionWebsites((prev) => ({ ...prev, [sec.id]: !prev[sec.id] }))}>
                              {collapsedSectionWebsites[sec.id] ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
                              <span className="tvw-ov-section-title is-sm"><Globe size={12} /> WEBSITE ({totalWebsites})</span>
                            </button>
                            <button
                              type="button"
                              className="tvw-inline-edit-trigger"
                              onClick={() => {
                                setCollapsedSectionWebsites((prev) => ({ ...prev, [sec.id]: false }));
                                handleOpenLinkTarget({
                                  kind: 'section',
                                  sectionId: sec.id,
                                  group: 'website',
                                });
                              }}
                            >
                              <Plus size={12} /> Sito
                            </button>
                          </div>
                          {!collapsedSectionWebsites[sec.id] && totalWebsites > 0 && (
                            <div className="tvw-top-websites-grid tvw-resource-cards-grid">
                              {secSiteLinks.map((w) => <div className="tvw-resource-card-cell" key={w.id}>{renderAttachedWebsiteCard(w, () => handleRemoveSectionWebsite(sec.id, w), false, false, sec.id)}</div>)}
                              {childWebsiteGroups.flatMap(({ section, links }) => links.map((link, index) => <div className="tvw-resource-card-cell" key={`${section.id}-${link.id}`}>
                                {index === 0 && renderChildOriginTag(section, links.length)}
                                {renderAttachedWebsiteCard(link, () => handleRemoveSectionWebsite(section.id, link), false, false, sec.id)}
                              </div>))}
                            </div>
                          )}
                          {!collapsedSectionWebsites[sec.id] && isAddingWebsiteToSec &&
                            renderInlineLinkAdderForm(`COLLEGA WEBSITE A "${sec.title}"`)}
                        </div>
                      )}

                      {(isPinnedRender || activeFolderPanels.includes('resources') || activeFolderPanels.includes('images')) && (
                        <div
                          className={`tvw-resource-subgroup is-images ${isSecImagesOpen ? '' : 'is-closed'}`}
                          data-resource-size={resourceItemSize(sec.id, 'images')}
                          aria-label={`Immagini per ${sec.title}`}
                        >

                          <div className="tvw-resource-subhead">
                            <button
                              type="button"
                              className="tvw-section-collapse-title"
                              aria-expanded={isSecImagesOpen}
                              onClick={() =>
                                setSecImagesOpenMap((prev) => ({
                                  ...prev,
                                  [sec.id]: !isSecImagesOpen,
                                }))
                              }
                            >
                              {isSecImagesOpen ? (
                                <ChevronDown size={13} />
                              ) : (
                                <ChevronRight size={13} />
                              )}
                              <span className="tvw-ov-section-title is-sm is-violet">
                                <ImageIcon size={12} />
                                <span>IMMAGINI ({totalImages})</span>
                              </span>
                            </button>
                            <div className="tvw-step-row-actions">
                              <button
                                type="button"
                                className="tvw-inline-edit-trigger"
                                onClick={() =>
                                  setSecImagesOpenMap((prev) => ({
                                    ...prev,
                                    [sec.id]: !isSecImagesOpen,
                                  }))
                                }
                              >
                                {isSecImagesOpen ? (
                                  <ChevronDown size={13} />
                                ) : (
                                  <ChevronRight size={13} />
                                )}
                                <span>{isSecImagesOpen ? 'Chiudi' : 'Espandi'}</span>
                              </button>
                              <button
                                type="button"
                                className="tvw-inline-edit-trigger"
                                disabled={uploadingShot}
                                onClick={() => {
                                  setSecImagesOpenMap((prev) => ({
                                    ...prev,
                                    [sec.id]: true,
                                  }));
                                  triggerPhotoUpload({ kind: 'section', sectionId: sec.id });
                                }}
                              >
                                <Plus size={12} />{' '}
                                {uploadingShot ? 'Carico...' : 'Aggiungi Foto'}
                              </button>
                            </div>
                          </div>

                          {isSecImagesOpen && totalImages > 0 && (
                            <div className="tvw-filmstrip is-compact tvw-resource-image-grid">
                              {secAllImages.map((entry) => renderGalleryImageCard(entry, sec.id))}
                              {childImageGroups.flatMap(({ section, entries }) => entries.map((entry, index) => <div className="tvw-resource-card-cell" key={entry.key}>
                                {index === 0 && renderChildOriginTag(section, entries.length)}
                                {renderGalleryImageCard(entry, sec.id)}
                              </div>))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* 2° · COME USARLO DI QUESTA SEZIONE (Subito sotto Note, con supporto Multi-Step!) */}
                  {shouldRenderCard('howto', activeFolderPanels.includes('howto')) && (
                  <div
                    className={`tvw-sec-substrip tvw-folder-howto-panel ${isCardLocked(sec.id, 'howto') ? 'tvw-is-locked-card' : ''} ${isPinnedRender ? 'tvw-is-pinned-card' : ''}`}
                    data-builder-card="howto"
                    data-list-cols={builderCardListCols(sectionLayout, 'howto') > 1 ? String(builderCardListCols(sectionLayout, 'howto')) : undefined}
                    style={isPinnedRender ? undefined : builderCardStyle(sectionLayout, 'howto')}
                    aria-label={`Come usarlo per ${sec.title}`}
                  >

                    <div className="tvw-section-head">
                      <div className="tvw-card-head-title-group">
                        <button
                          type="button"
                          className="tvw-section-collapse-title"
                          aria-expanded={isSecHowToOpen}
                          onClick={() =>
                            setSecHowToOpenMap((prev) => ({
                              ...prev,
                              [sec.id]: !isSecHowToOpen,
                            }))
                          }
                        >
                          {isSecHowToOpen ? (
                            <ChevronDown size={14} />
                          ) : (
                            <ChevronRight size={14} />
                          )}
                          <span className="tvw-ov-section-title is-cyan">
                            <span className="orb-builder-card-icon"><Zap size={15} /></span> COME USARLO ({displayHowTos.length})
                          </span>
                        </button>
                        {isPinnedRender && renderPinnedOriginPill(sec.id, sec.title, sec.color, getCardLockMode(sec.id, 'howto'))}
                      </div>
                      <div className="tvw-step-row-actions">
                        {duplicateHowToExtraCount > 0 && (
                          <button
                            type="button"
                            className="tvw-merge-dups-btn"
                            title="Unisci automaticamente i Come usarlo duplicati in una sola card condivisa con step comuni e specifici per sezione"
                            onClick={handleMergeDuplicateHowTos}
                          >
                            <Layers size={12} /> Unisci duplicati ({duplicateHowToExtraCount})
                          </button>
                        )}
                        <button
                          type="button"
                          className="tvw-inline-edit-trigger"
                          onClick={() => {
                            setSecHowToOpenMap((prev) => ({
                              ...prev,
                              [sec.id]: true,
                            }));
                            setAddingHowToForSectionId(
                              isAddingHowToHere ? null : actionTargetSec.id
                            );
                            setNewHowToTitle('');
                            setNewHowToCommand('');
                            setNewHowToDetail('');
                          }}
                        >
                          <Plus size={12} /> Aggiungi Come Usarlo
                        </button>
                        {renderCardLockButton(sec.id, 'howto', sec.title)}
                      </div>
                    </div>

                    {isSecHowToOpen && (
                      <>
                        {isAddingHowToHere && (
                          <form
                            className="tvw-companion-add-box"
                            onSubmit={(e) => handleAddHowTo(e, actionTargetSec.id)}
                          >
                            <div className="tvw-howto-add-grid is-with-sec">
                              <input
                                required
                                value={newHowToTitle}
                                onChange={(e) => setNewHowToTitle(e.target.value)}
                                placeholder="Cosa fare (es. Open Antigravity and paste) *"
                                autoFocus
                              />
                              <input
                                value={newHowToCommand}
                                onChange={(e) => setNewHowToCommand(e.target.value)}
                                placeholder="Comando da copiare (es. scan_setups)"
                              />
                              <input
                                value={newHowToDetail}
                                onChange={(e) => setNewHowToDetail(e.target.value)}
                                placeholder="Note (es. to use scanner)"
                              />
                              {renderCompactItemTagPicker(
                                newHowToTag,
                                newHowToTagColor,
                                setNewHowToTag,
                                setNewHowToTagColor,
                                'Tag del Come usarlo'
                              )}
                              <div className="tvw-howto-form-btns">
                                <button type="submit" className="tvw-btn-outline">
                                  <Check size={13} /> Salva
                                </button>
                                <button
                                  type="button"
                                  className="tvw-icon-btn"
                                  onClick={() => setAddingHowToForSectionId(null)}
                                  aria-label="Chiudi"
                                >
                                  <X size={13} />
                                </button>
                              </div>
                            </div>
                          </form>
                        )}

                        {displayHowTos.length > 0 && (
                          <div className="tvw-howto-list">
                            {displayHowTos.map(({ item, ownerScopeId, section: howToSection, linkedSectionIds }) => {
                              const allSteps = item.steps || [];
                              const visibleScopeIds = new Set<string>([
                                ...(isOptionFilterActive ? [] : [sec.id]),
                                ...effectiveChildSections.map((s) => s.id),
                              ]);
                              const showAllStepsForItem = Boolean(showAllStepsHowToIds[item.id]);
                              const scopedSteps = allSteps.filter(
                                (st) => !st.sectionId || visibleScopeIds.has(st.sectionId)
                              );
                              const hiddenOtherStepsCount = allSteps.length - scopedSteps.length;
                              const steps = showAllStepsForItem ? allSteps : scopedSteps;
                              const howToTasks = allSiteTasks.filter((t) => t.howToId === item.id);
                              const howToDone = howToTasks.filter((t) => t.done).length;
                              const howToKey = `${ownerScopeId}::${item.id}`;
                              const isAddingStepHere =
                                addingStepForHowToKey === howToKey;
                              const isAddingTaskToHowTo =
                                addingTaskForHowToKey === howToKey;
                              const isLinkingThisHowTo = linkingHowToKey === howToKey;
                              const hasExpandableBody =
                                allSteps.length > 0 ||
                                howToTasks.length > 0 ||
                                isAddingStepHere ||
                                isAddingTaskToHowTo;
                              const expanded =
                                isHowToExpanded(item, howToTasks.length) ||
                                isAddingStepHere ||
                                isAddingTaskToHowTo;
                              const itemDone = isHowToItemDone(item, howToTasks);
                              const linkedSecObjects = linkedSectionIds
                                .map((id) => allSections.find((s) => s.id === id))
                                .filter((s): s is TradingSectionItem => Boolean(s));
                              const showSectionTabs =
                                linkedSecObjects.length > 1 ||
                                (linkedSecObjects.length === 1 && linkedSecObjects[0].id !== sec.id);

                              const howToTagAccent = item.tag
                                ? taskTagColor(
                                    item.tagColor ||
                                      projectTaskTags.find(
                                        (t) =>
                                          t.name.toLocaleLowerCase() ===
                                          item.tag?.toLocaleLowerCase()
                                      )?.color
                                  )
                                : linkedSecObjects[0]?.color ||
                                  (howToSection.id !== sec.id ? howToSection.color || '#a3e635' : undefined);

                              return (
                                <div
                                  key={howToKey}
                                  className="tvw-howto-grid-cell"
                                  style={
                                    howToTagAccent
                                      ? ({ '--folder-tab-accent': howToTagAccent } as React.CSSProperties)
                                      : undefined
                                  }
                                >
                                {(showSectionTabs || item.tag) && (
                                  <div className="tvw-task-tag-line">
                                    {showSectionTabs &&
                                      linkedSecObjects.map((linkedSec) => (
                                        <button
                                          key={linkedSec.id}
                                          type="button"
                                          className={`tvw-child-origin-tag is-subfolder-tag ${linkedSec.id === sec.id ? 'is-current-scope' : ''}`}
                                          style={{ '--child-accent': linkedSec.color || '#a3e635' } as React.CSSProperties}
                                          onClick={() => handleSelectLeftNode(activeSite.id, linkedSec.id)}
                                          title={`Apri ${linkedSec.title}`}
                                        >
                                          <span className="tvw-child-origin-dot" />
                                          {linkedSec.title}
                                        </button>
                                      ))}
                                    {item.tag && (
                                      <button
                                        type="button"
                                        className={`tvw-child-origin-tag tvw-task-tag is-clickable ${selectedTagFilter?.toLocaleLowerCase() === item.tag.trim().toLocaleLowerCase() ? 'is-active-filter' : ''}`}
                                        style={{ '--child-accent': taskTagColor(item.tagColor || projectTaskTags.find((t) => t.name.toLocaleLowerCase() === item.tag?.toLocaleLowerCase())?.color) } as React.CSSProperties}
                                        title={`Mostra tutto quello taggato con "${item.tag}"`}
                                        onClick={(e) => { e.stopPropagation(); handleToggleTagFilter(item.tag!); }}
                                      >
                                        <span className="tvw-child-origin-dot" />
                                        {item.tag}
                                      </button>
                                    )}
                                  </div>
                                )}
                                <div
                                  className={`tvw-howto-card ${
                                    itemDone ? 'is-done' : ''
                                  } ${
                                    hasExpandableBody ? 'has-steps' : ''
                                  }`}
                                >
                                  <div className="tvw-howto-row">
                                    <button
                                      type="button"
                                      className="tvw-checkbox-btn"
                                      aria-label={itemDone ? 'Segna da fare' : 'Segna completato'}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleToggleHowToDone(ownerScopeId, item.id, itemDone);
                                      }}
                                    >
                                      <span className={`tvw-checkbox ${itemDone ? 'is-checked' : ''}`}>
                                        {itemDone && <Check size={13} strokeWidth={3} />}
                                      </span>
                                    </button>

                                    {isEditMode ? (
                                      <div className="tvw-howto-edit-row">
                                        <input
                                          type="text"
                                          className="tvw-direct-input"
                                          value={item.title}
                                          onChange={(e) =>
                                            handleEditHowTo(
                                              ownerScopeId,
                                              item.id,
                                              'title',
                                              e.target.value
                                            )
                                          }
                                          placeholder="Cosa fare..."
                                        />
                                        <input
                                          type="text"
                                          className="tvw-direct-input"
                                          value={item.command || ''}
                                          onChange={(e) =>
                                            handleEditHowTo(
                                              ownerScopeId,
                                              item.id,
                                              'command',
                                              e.target.value
                                            )
                                          }
                                          placeholder="Comando da copiare..."
                                        />
                                        <input
                                          type="text"
                                          className="tvw-direct-input"
                                          value={item.detail || ''}
                                          onChange={(e) =>
                                            handleEditHowTo(
                                              ownerScopeId,
                                              item.id,
                                              'detail',
                                              e.target.value
                                            )
                                          }
                                          placeholder="Nota..."
                                        />
                                      </div>
                                    ) : (
                                      <div
                                        className="tvw-howto-content"
                                        onClick={() => {
                                          if (hasExpandableBody) {
                                            setExpandedHowToIds((prev) => ({
                                              ...prev,
                                              [item.id]: !expanded,
                                            }));
                                          }
                                        }}
                                        onDoubleClick={() => setIsEditMode(true)}
                                      >
                                        <span className="tvw-howto-title">
                                          {item.title}
                                        </span>
                                        {item.command && (
                                          <button
                                            type="button"
                                            className="tvw-howto-cmd"
                                            title="Clicca per copiare il comando"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleCopyHowTo(item);
                                            }}
                                          >
                                            <code>{item.command}</code>
                                          </button>
                                        )}
                                        {item.detail && (
                                          <span className="tvw-howto-detail">
                                            {item.detail}
                                          </span>
                                        )}
                                        {allSteps.length > 0 && (
                                          <span className="tvw-howto-step-cnt">
                                            {steps.length} step
                                          </span>
                                        )}
                                        {howToTasks.length > 0 && (
                                          <span
                                            className={`tvw-howto-task-pill ${
                                              howToDone === howToTasks.length
                                                ? 'is-all-done'
                                                : ''
                                            }`}
                                            title="Task personali di questo Come Usarlo"
                                          >
                                            {howToDone}/{howToTasks.length} task
                                          </span>
                                        )}
                                      </div>
                                    )}

                                    <div className="tvw-howto-actions">
                                      <button
                                        type="button"
                                        className={`tvw-sec-act-btn is-sm ${
                                          isLinkingThisHowTo ? 'is-open' : ''
                                        }`}
                                        title="Collega questo Come usarlo a più Sezioni, Card o Option"
                                        onClick={() =>
                                          setLinkingHowToKey(isLinkingThisHowTo ? null : howToKey)
                                        }
                                      >
                                        <Link2 size={11} />
                                        {linkedSectionIds.length > 1 && <span>{linkedSectionIds.length}</span>}
                                      </button>
                                      <button
                                        type="button"
                                        className={`tvw-sec-act-btn is-sm ${
                                          isAddingTaskToHowTo ? 'is-open' : ''
                                        }`}
                                        title="Aggiungi una task personale a questo Come Usarlo"
                                        onClick={() => {
                                          setExpandedHowToIds((prev) => ({
                                            ...prev,
                                            [item.id]: true,
                                          }));
                                          setAddingTaskForHowToKey(
                                            isAddingTaskToHowTo ? null : howToKey
                                          );
                                          setNewHowToTaskText('');
                                        }}
                                      >
                                        <Plus size={11} /> Task
                                      </button>
                                      <button
                                        type="button"
                                        className={`tvw-sec-act-btn is-sm ${
                                          isAddingStepHere ? 'is-open' : ''
                                        }`}
                                        title="Aggiungi un passaggio (comune o specifico per sezione)"
                                        onClick={() => {
                                          setExpandedHowToIds((prev) => ({
                                            ...prev,
                                            [item.id]: true,
                                          }));
                                          setAddingStepForHowToKey(
                                            isAddingStepHere ? null : howToKey
                                          );
                                          setNewHowToStepText('');
                                          setNewHowToStepCmd('');
                                          setNewHowToStepSectionId(linkedSectionIds.length > 1 ? sec.id : '');
                                        }}
                                      >
                                        <Plus size={11} /> Step
                                      </button>
                                      <button
                                        type="button"
                                        className={`tvw-ai-copy-btn ${
                                          copiedHowToId === item.id ? 'is-copied' : ''
                                        }`}
                                        title="Copia comando o sequenza"
                                        onClick={() => handleCopyHowTo(item)}
                                      >
                                        {copiedHowToId === item.id ? (
                                          <Check size={11} />
                                        ) : (
                                          <Copy size={11} />
                                        )}
                                        <span>
                                          {copiedHowToId === item.id
                                            ? 'Copiato'
                                            : 'Copia'}
                                        </span>
                                      </button>
                                      <button
                                        type="button"
                                        className="tvw-row-del-btn"
                                        title="Elimina azione"
                                        onClick={() =>
                                          handleDeleteHowTo(ownerScopeId, item.id)
                                        }
                                      >
                                        <Trash2 size={13} />
                                      </button>
                                      <button
                                        type="button"
                                        className={`tvw-task-folder-toggle ${hasExpandableBody && expanded ? 'is-open' : ''}`}
                                        aria-expanded={hasExpandableBody ? expanded : false}
                                        aria-label={expanded ? 'Chiudi passaggi' : 'Espandi passaggi'}
                                        title={expanded ? 'Chiudi passaggi' : 'Espandi passaggi'}
                                        onClick={() =>
                                          setExpandedHowToIds((prev) => ({
                                            ...prev,
                                            [item.id]: !expanded,
                                          }))
                                        }
                                      >
                                        <span>{steps.length + howToTasks.length}</span>
                                        {hasExpandableBody && expanded ? (
                                          <ChevronDown size={13} />
                                        ) : (
                                          <ChevronRight size={13} />
                                        )}
                                      </button>
                                    </div>
                                  </div>

                                  {isLinkingThisHowTo &&
                                    renderMultiSectionLinker(
                                      linkedSectionIds,
                                      (sid) =>
                                        handleToggleHowToLinkedSection(
                                          ownerScopeId,
                                          item.id,
                                          sid
                                        ),
                                      'Condividi questo Come usarlo su Sezioni / Card / Option',
                                      () => setLinkingHowToKey(null)
                                    )}

                                  {expanded &&
                                    (allSteps.length > 0 || isAddingStepHere) && (
                                      <div className="tvw-howto-steps-wrap">
                                        {steps.map((st, sIdx) => {
                                          const stepScopeSec = st.sectionId
                                            ? allSections.find((s) => s.id === st.sectionId)
                                            : undefined;
                                          return (
                                          <div
                                            key={st.id}
                                            className={`tvw-howto-step-row ${st.done ? 'is-done' : ''}`}
                                          >
                                            <button
                                              type="button"
                                              className="tvw-checkbox-btn"
                                              aria-label={st.done ? 'Segna passaggio da fare' : 'Segna passaggio completato'}
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleToggleHowToStepDone(ownerScopeId, item.id, st.id);
                                              }}
                                            >
                                              <span className={`tvw-checkbox is-sm ${st.done ? 'is-checked' : ''}`}>
                                                {st.done && <Check size={11} strokeWidth={3} />}
                                              </span>
                                            </button>
                                            <span className="tvw-howto-step-num">
                                              {sIdx + 1}
                                            </span>
                                            {stepScopeSec && (
                                              <button
                                                type="button"
                                                className="tvw-step-scope-pill"
                                                style={{ '--scope-accent': stepScopeSec.color || '#38bdf8' } as React.CSSProperties}
                                                title={`Passaggio specifico di ${stepScopeSec.title}`}
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  handleSelectLeftNode(activeSite.id, stepScopeSec.id);
                                                }}
                                              >
                                                <span className="tvw-step-scope-dot" />
                                                {stepScopeSec.title}
                                              </button>
                                            )}
                                            {isEditMode ? (
                                              <div className="tvw-howto-step-edit">
                                                <input
                                                  type="text"
                                                  className="tvw-direct-input"
                                                  value={st.text}
                                                  onChange={(e) =>
                                                    handleEditHowToStep(
                                                      ownerScopeId,
                                                      item.id,
                                                      st.id,
                                                      'text',
                                                      e.target.value
                                                    )
                                                  }
                                                />
                                                <input
                                                  type="text"
                                                  className="tvw-direct-input"
                                                  value={st.command || ''}
                                                  onChange={(e) =>
                                                    handleEditHowToStep(
                                                      ownerScopeId,
                                                      item.id,
                                                      st.id,
                                                      'command',
                                                      e.target.value
                                                    )
                                                  }
                                                  placeholder="Comando (opz.)"
                                                />
                                              </div>
                                            ) : (
                                              <div className="tvw-howto-step-content">
                                                <span className="tvw-howto-step-text">
                                                  {st.text}
                                                </span>
                                                {st.command && (
                                                  <button
                                                    type="button"
                                                    className="tvw-howto-cmd"
                                                    title="Clicca per copiare"
                                                    onClick={() =>
                                                      handleCopySnippet(
                                                        st.id,
                                                        st.command!
                                                      )
                                                    }
                                                  >
                                                    <code>{st.command}</code>
                                                  </button>
                                                )}
                                              </div>
                                            )}
                                            <div className="tvw-howto-actions">
                                              <button
                                                type="button"
                                                className={`tvw-ai-copy-btn ${
                                                  copiedHowToId === st.id
                                                    ? 'is-copied'
                                                    : ''
                                                }`}
                                                title={
                                                  st.command?.trim()
                                                    ? `Copia comando: ${st.command}`
                                                    : 'Copia questo passaggio'
                                                }
                                                onClick={() =>
                                                  handleCopySnippet(
                                                    st.id,
                                                    st.command?.trim() || st.text
                                                  )
                                                }
                                              >
                                                {copiedHowToId === st.id ? (
                                                  <Check size={11} />
                                                ) : (
                                                  <Copy size={11} />
                                                )}
                                                <span>
                                                  {copiedHowToId === st.id
                                                    ? 'Copiato'
                                                    : 'Copia'}
                                                </span>
                                              </button>
                                              <button
                                                type="button"
                                                className="tvw-row-del-btn"
                                                title="Elimina passaggio"
                                                onClick={() =>
                                                  handleDeleteHowToStep(
                                                    ownerScopeId,
                                                    item.id,
                                                    st.id
                                                  )
                                                }
                                              >
                                                <Trash2 size={12} />
                                              </button>
                                            </div>
                                          </div>
                                          );
                                        })}

                                        {hiddenOtherStepsCount > 0 && (
                                          <button
                                            type="button"
                                            className="tvw-step-other-toggle"
                                            onClick={() =>
                                              setShowAllStepsHowToIds((prev) => ({
                                                ...prev,
                                                [item.id]: !showAllStepsForItem,
                                              }))
                                            }
                                          >
                                            {showAllStepsForItem
                                              ? 'Nascondi step di altre sezioni'
                                              : `+ Mostra ${hiddenOtherStepsCount} step di altre sezioni collegate`}
                                          </button>
                                        )}

                                        {isAddingStepHere && (
                                          <form
                                            className="tvw-howto-step-add-form"
                                            onSubmit={(e) =>
                                              handleAddHowToStep(e, ownerScopeId, item.id)
                                            }
                                          >
                                            <span className="tvw-howto-step-num is-new">
                                              {steps.length + 1}
                                            </span>
                                            {linkedSecObjects.length > 1 && (
                                              <select
                                                className="tvw-step-scope-select"
                                                value={newHowToStepSectionId}
                                                onChange={(e) =>
                                                  setNewHowToStepSectionId(e.target.value)
                                                }
                                                aria-label="Visibilità passaggio"
                                              >
                                                <option value="">Comune (tutte)</option>
                                                {linkedSecObjects.map((ls) => (
                                                  <option key={ls.id} value={ls.id}>
                                                    Solo {ls.title}
                                                  </option>
                                                ))}
                                              </select>
                                            )}
                                            <input
                                              required
                                              type="text"
                                              value={newHowToStepText}
                                              onChange={(e) =>
                                                setNewHowToStepText(e.target.value)
                                              }
                                              placeholder="Descrivi questo passaggio..."
                                              autoFocus
                                            />
                                            <input
                                              type="text"
                                              value={newHowToStepCmd}
                                              onChange={(e) =>
                                                setNewHowToStepCmd(e.target.value)
                                              }
                                              placeholder="Comando da copiare (opz.)"
                                            />
                                            <button
                                              type="submit"
                                              className="tvw-btn-outline"
                                            >
                                              <Check size={12} /> Aggiungi
                                            </button>
                                            <button
                                              type="button"
                                              className="tvw-icon-btn"
                                              onClick={() =>
                                                setAddingStepForHowToKey(null)
                                              }
                                              aria-label="Chiudi"
                                            >
                                              <X size={12} />
                                            </button>
                                          </form>
                                        )}
                                      </div>
                                    )}

                                  {expanded &&
                                    (howToTasks.length > 0 || isAddingTaskToHowTo) && (
                                      <div className="tvw-howto-tasks-wrap">
                                        <div className="tvw-howto-tasks-head">
                                          <span className="tvw-howto-tasks-label">
                                            <Check size={11} /> TASK ({howToDone}/{howToTasks.length})
                                          </span>
                                          <button
                                            type="button"
                                            className="tvw-inline-edit-trigger"
                                            onClick={() => {
                                              setAddingTaskForHowToKey(
                                                isAddingTaskToHowTo ? null : howToKey
                                              );
                                              setNewHowToTaskText('');
                                            }}
                                          >
                                            <Plus size={11} /> Task
                                          </button>
                                        </div>

                                        {isAddingTaskToHowTo && (
                                          <form
                                            className="tvw-quick-bar"
                                            onSubmit={(e) =>
                                              handleAddTask(e, howToSection.id, item.id)
                                            }
                                          >
                                            <input
                                              type="text"
                                              value={newHowToTaskText}
                                              onChange={(e) =>
                                                setNewHowToTaskText(e.target.value)
                                              }
                                              placeholder={`Nuova task per "${item.title}"...`}
                                              autoFocus
                                            />
                                            {renderNewTaskTag()}
                                            <button
                                              type="submit"
                                              className="tvw-btn-accent-solid"
                                            >
                                              <Plus size={13} /> Aggiungi Task
                                            </button>
                                            <button
                                              type="button"
                                              className="tvw-icon-btn"
                                              onClick={() =>
                                                setAddingTaskForHowToKey(null)
                                              }
                                              aria-label="Chiudi"
                                            >
                                              <X size={13} />
                                            </button>
                                          </form>
                                        )}

                                        {howToTasks.length > 0 && (
                                          <div className="tvw-sec-tasks-list">
                                            {howToTasks.map((task) => renderTaskCardContent(howToSection, task, howToSection.howTos || [], new Set((howToSection.howTos || []).map((howTo) => howTo.id))))}
                                          </div>
                                        )}
                                      </div>
                                    )}
                                </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                  )}

                  {/* Section-level Images (only shown here when in Tutte view, since in Section view they live beside Notes!) */}
                  {!isPinnedRender && !showNotesUnderSection && secImages.length > 0 && (
                    <div className="tvw-sec-media-strip">
                      <div className="tvw-filmstrip is-compact tvw-resource-image-grid">
                        {sortResources(secImages, (img) => resourceImageKey(img, sec.id)).map((img) => (
                          <div key={img.id} className="tvw-film-card is-sm tvw-resource-image-card">
                            <button
                              type="button"
                              className="tvw-film-img-btn"
                              onClick={() =>
                                setLightbox({ url: img.url, title: img.caption })
                              }
                            >
                              <img src={img.url} alt={img.caption} loading="lazy" decoding="async" />
                              <span className="tvw-zoom-pill">
                                <Maximize2 size={10} /> Zoom
                              </span>
                            </button>
                            {img.caption && <div className="tvw-resource-image-caption" title={img.caption}>{img.caption}</div>}
                            <button
                              type="button"
                              className="tvw-film-del"
                              title="Elimina immagine"
                              onClick={() => handleRemoveSectionImage(sec.id, img.id)}
                            >
                              <X size={11} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {shouldRenderCard('tasks', activeFolderPanels.includes('tasks')) && (
                  <section className={`tvw-sec-card tvw-folder-tasks-panel ${collapsedFolderTasks[sec.id] ? '' : 'is-open'} ${isCardLocked(sec.id, 'tasks') ? 'tvw-is-locked-card' : ''} ${isPinnedRender ? 'tvw-is-pinned-card' : ''}`} data-builder-card="tasks" data-list-cols={builderCardListCols(sectionLayout, 'tasks') > 1 ? String(builderCardListCols(sectionLayout, 'tasks')) : undefined} style={isPinnedRender ? undefined : builderCardStyle(sectionLayout, 'tasks')} aria-label={`Tasks di ${sec.title}`}>
                    <div className="tvw-sec-head tvw-sec-folder-head">
                      <div className="tvw-sec-head-left"><button type="button" className="tvw-section-collapse-title"
                        aria-expanded={!collapsedFolderTasks[sec.id]}
                        onClick={() => setCollapsedFolderTasks((prev) => ({ ...prev, [sec.id]: !prev[sec.id] }))}>
                        {collapsedFolderTasks[sec.id] ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                        <span className="orb-builder-card-icon"><Check size={15} /></span><strong>Tasks</strong>
                        <span className="tvw-sec-pill-cnt">{totalTasks}</span>
                      </button>{isPinnedRender && renderPinnedOriginPill(sec.id, sec.title, sec.color, getCardLockMode(sec.id, 'tasks'))}</div>
                      {!collapsedFolderTasks[sec.id] && <div className="tvw-filter-pills" role="group" aria-label={`Filtra task di ${sec.title}`}>
                        {([['in-corso', 'In corso'], ['fatte', 'Fatte'], ['tutte', 'Tutte']] as const).map(([value, label]) =>
                          <button key={value} type="button" className={`tvw-filter-pill ${folderTaskFilter === value ? 'is-active' : ''}`}
                            aria-pressed={folderTaskFilter === value} onClick={() => setFolderTaskFilters((prev) => ({ ...prev, [sec.id]: value }))}>{label}</button>)}
                      </div>}
                      <div className="tvw-step-row-actions">
                        <button type="button" className="tvw-sec-act-btn is-sm tvw-overview-add-task-toggle" aria-expanded={isAddingTaskHere}
                          onClick={() => { setCollapsedFolderTasks((prev) => ({ ...prev, [sec.id]: false })); setAddingTaskForSectionId(isAddingTaskHere ? null : actionTargetSec.id); setNewTaskText(''); }}><Plus size={12} /> Crea task</button>
                        {renderCardLockButton(sec.id, 'tasks', sec.title)}
                      </div>
                    </div>
                    {!collapsedFolderTasks[sec.id] && <div className="tvw-sec-body">

                  {/* Inline "+ Step" Form inside this Section */}
                  {isAddingTaskHere && (
                    <form
                      className="tvw-quick-bar"
                      onSubmit={(e) => handleAddTask(e, actionTargetSec.id)}
                    >
                      <input
                        type="text"
                        value={newTaskText}
                        onChange={(e) => setNewTaskText(e.target.value)}
                        placeholder={`Nuovo step / task per ${actionTargetSec.title}...`}
                        autoFocus
                      />
                      {renderNewTaskTag()}
                      <button type="submit" className="tvw-btn-accent-solid">
                        <Plus size={13} /> Crea task
                      </button>
                      <button
                        type="button"
                        className="tvw-icon-btn"
                        onClick={() => setAddingTaskForSectionId(null)}
                        aria-label="Chiudi"
                      >
                        <X size={13} />
                      </button>
                    </form>
                  )}

                  {/* ── TASKS LIST DELLA SEZIONE ── */}
                  {visibleFolderTasks.length === 0 ? (
                    totalTasks === 0 ? (
                      <div className="tvw-empty-inline">
                        Nessuno step in questa sezione · clicca{' '}
                        <button
                          type="button"
                          className="tvw-link-inline-btn"
                          onClick={() => {
                            setAddingTaskForSectionId(sec.id);
                            setNewTaskText('');
                          }}
                        >
                          + Step
                        </button>{' '}
                        per iniziare.
                      </div>
                    ) : null
                  ) : (
                    <div className="tvw-sec-tasks-list">
                      {visibleFolderTasks.map(renderSectionTaskCard)}
                    </div>
                  )}
                  {visibleChildTaskGroups.map(({ section, tasks }) => <div key={section.id} className="tvw-sec-tasks-list">
                    {tasks.map((task) =>
                      renderTaskCardContent(
                        section,
                        task,
                        section.howTos || [],
                        new Set((section.howTos || []).map((howTo) => howTo.id)),
                        <button
                          type="button"
                          className="tvw-child-origin-tag is-subfolder-tag"
                          style={{ '--child-accent': section.color || '#a3e635' } as React.CSSProperties}
                          onClick={() => handleSelectLeftNode(activeSite.id, section.id)}
                          title={`Apri ${section.title}`}
                        >
                          <span className="tvw-child-origin-dot" />
                          {section.title}
                        </button>
                      )
                    )}
                  </div>)}
                    </div>}
                  </section>
                  )}
            </>
          );

          if (isPinnedRender) {
            return (
              <div
                key={`pinned-${sec.id}-${onlyCardId}`}
                className="tvw-locked-card-item"
              >
                {cardsBody}
              </div>
            );
          }

          return (
            <section
              key={sec.id}
              id={`tvw-sec-${sec.id}`}
              className={`tvw-sec-card tvw-sec-folder is-open ${
                parentSec ? 'is-subfolder' : ''
              }`}
              aria-label={`Sezione ${sec.title}`}
            >
              {coverEditorSectionId === sec.id && <div className="tvw-cover-editor">
                <div className="tvw-cover-editor-head"><strong>Copertina di {sec.title}</strong><button type="button" onClick={() => setCoverEditorSectionId(null)} aria-label="Chiudi copertina"><X size={15} /></button></div>
                <form onSubmit={(event) => void captureCoverWebsite(event, sec.id)}>
                  <label>Link del sito<input type="url" required placeholder="https://esempio.com" value={coverWebsiteUrl} onChange={(event) => setCoverWebsiteUrl(event.target.value)} /></label>
                  <button type="submit" disabled={uploadingShot}>{uploadingShot ? 'Cattura schermata…' : 'Usa schermata del sito'}</button>
                </form>
                <button type="button" disabled={uploadingShot} onClick={() => triggerPhotoUpload({ kind: 'folder-cover', sectionId: sec.id })}><ImageIcon size={14} /> Carica immagine</button>
                {coverError && <p role="alert">{coverError}</p>}
              </div>}
              <div className={`tvw-sec-body ${sectionLayout ? 'is-builder-layout' : ''}`}>
                {cardsBody}
                {isBlueprintSectionMode && (
                  <OrbitBlueprintOptionCards
                    site={activeSite}
                    section={sec}
                    layout={sectionLayout}
                    optionMultiSelectMode={isOptionDeckView}
                    selectedOptionIds={activeOptionIds}
                    selectedResourceKey={selectedDiagramResourceKey}
                    onSelectResourceKey={setSelectedDiagramResourceKey}
                    getCardStyle={(id) => builderCardStyle(sectionLayout, id)}
                    getListCols={(id) => builderCardListCols(sectionLayout, id)}
                    onMutateSite={updateActiveSite}
                  />
                )}
              </div>
            </section>
          );
  };

  const renderLockedSectionCards = () => {
    if (!activeSite) return null;
    const allSections = activeSite.sections || [];
    const sectionsById = new Map(allSections.map((s) => [s.id, s]));
    const pinnedSectionEntries = lockedCards.filter((entry) => {
      if (entry.siteId !== activeSite.id) return false;
      if (entry.scope === 'overview') return false;
      if (!sectionsById.has(entry.scope)) return false;
      if (!isOverviewSelected && selectedPillKeys.includes(entry.scope)) return false;
      if (entry.mode === 'subtree') {
        if (isOverviewSelected) return false;
        const descendantIds = new Set(
          getDescendantSections(entry.scope, allSections).map((s) => s.id)
        );
        return selectedPillKeys.some((key) => descendantIds.has(key));
      }
      return true;
    });
    if (pinnedSectionEntries.length === 0) return null;
    return (
      <div className="tvw-locked-cards-dock" aria-label="Card bloccate su schermo">
        {pinnedSectionEntries.map((entry) => {
          const sec = sectionsById.get(entry.scope);
          if (!sec) return null;
          return renderSingleSectionView(sec, entry.cardId);
        })}
      </div>
    );
  };

  const renderSectionsStack = () => {
    if (!activeSite) return null;
    const allSections = activeSite.sections || [];
    const visibleSections = allSections.filter((sec) =>
      selectedPillKeys.includes(sec.id)
    );

    if (visibleSections.length === 0) return null;

    return (
      <div className="tvw-sec-stack">
        {visibleSections.map((sec) => renderSingleSectionView(sec))}
      </div>
    );
  };

  const renderLeftSiteRow = (site: TradingVaultSite) => {
    const isSelected = activeSite?.id === site.id;
    const isProject = site.entryType === 'project';
    const domain = site.url ? extractTradingDomain(site.url) : 'website';
    const siteSections = site.sections || [];
    const topFolders = siteSections.filter((s) => !s.parentId);
    const secCount = siteSections.length;
    const isExpanded = expandedLeftSiteIds[site.id] === true;

    return (
      <div
        key={site.id}
        className={`tvw-left-site-tree ${isSelected ? 'is-site-active' : ''}`}
      >
        <div
          role="button"
          tabIndex={0}
          className={`tvw-site-row ${isSelected && isOverviewSelected ? 'is-selected' : isSelected ? 'is-selected-soft' : ''}`}
          style={{
            borderColor: isSelected ? `${site.color}aa` : undefined,
          }}
          onClick={() => {
            handleSelectLeftNode(site.id, null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleSelectLeftNode(site.id, null);
            }
          }}
        >
          <div className="tvw-site-row-left">
            <button
              type="button"
              className="tvw-tree-chevron-btn"
              aria-expanded={isExpanded}
              title={isExpanded ? 'Chiudi albero cartelle' : 'Espandi albero cartelle'}
              onClick={(e) => {
                e.stopPropagation();
                setExpandedLeftSiteIds((prev) => ({
                  ...prev,
                  [site.id]: !isExpanded,
                }));
              }}
            >
              {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
            </button>
            <SiteFaviconBadge
              url={site.url}
              badge={site.badge}
              name={site.name}
              color={site.color}
              size="sm"
            />
            <div className="tvw-site-row-text">
              <div className="tvw-site-row-name-line">
                <span className="tvw-site-row-name">{site.name}</span>
                {isProject && <span className="tvw-project-pill-badge">Project</span>}
              </div>
              {!isProject && <div className="tvw-site-row-domain">{domain}</div>}
            </div>
          </div>

          <div className="tvw-site-row-right">
            {renderProgressStatusDot(
              resolveSiteProgressStatus(site),
              site.name,
              siteSections.length > 0,
              (next) => handleSetSiteProgressStatus(site.id, next)
            )}
            {secCount > 0 && (
              <span className="tvw-left-sec-pill" title={`${secCount} cartelle/sotto-cartelle`}>
                {secCount}
              </span>
            )}
            <button
              type="button"
              className={`tvw-row-pin-btn ${site.dashboardPinned ? 'is-pinned' : ''}`}
              aria-pressed={Boolean(site.dashboardPinned)}
              aria-label={site.dashboardPinned ? `Rimuovi ${site.name} dalla Dashboard` : `Pinna ${site.name} nella Dashboard`}
              title={site.dashboardPinned ? 'Pinnato nella Dashboard (clicca per rimuovere)' : 'Pinna nella Dashboard'}
              onClick={(e) => {
                e.stopPropagation();
                handleToggleSiteDashboardPin(site.id);
              }}
            >
              <Pin size={12} />
            </button>
            <button
              type="button"
              className={`tvw-row-edit-btn ${isSelected && isEditMode ? 'is-editing' : ''}`}
              title="Modifica direttamente nel Workbench"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedSiteId(site.id);
                setIsEditMode((prev) => (isSelected ? !prev : true));
              }}
            >
              <Edit3 size={13} />
            </button>
          </div>
        </div>

        {isExpanded && (
          <div className="tvw-left-tree-children" role="group" aria-label={`Cartelle di ${site.name}`}>
            {/* Top-level Folders + nested Sub-folders */}
            {topFolders.map((folder, folderIndex) => {
              const children = siteSections.filter((c) => c.parentId === folder.id);
              const isFolderOpen = collapsedLeftFolderIds[folder.id] === false;
              const isFolderActive =
                isSelected &&
                selectedPillKeys.length === 1 &&
                selectedPillKeys[0] === folder.id;
              return (
                <div key={folder.id} className="tvw-tree-folder-group">
                  <div
                    className={`tvw-tree-node is-folder ${isFolderActive ? 'is-active' : ''}`}
                    style={{ '--node-accent': folder.color || '#38bdf8' } as React.CSSProperties}
                  >
                    {children.length > 0 ? (
                      <button
                        type="button"
                        className="tvw-tree-sub-chevron"
                        aria-expanded={isFolderOpen}
                        onClick={(e) => {
                          e.stopPropagation();
                          setCollapsedLeftFolderIds((prev) => ({
                            ...prev,
                            [folder.id]: isFolderOpen,
                          }));
                        }}
                        title={isFolderOpen ? 'Chiudi sotto-cartelle' : 'Espandi sotto-cartelle'}
                      >
                        {isFolderOpen ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
                      </button>
                    ) : (
                      <span className="tvw-tree-sub-spacer" />
                    )}

                    <button
                      type="button"
                      className="tvw-tree-node-main"
                      onClick={() => handleSelectLeftNode(site.id, folder.id)}
                      title={`Apri cartella "${folder.title}"`}
                    >
                      <span className="tvw-tree-folder-icon" style={{ color: folder.color || '#a3e635', borderColor: `${folder.color || '#a3e635'}66`, background: `${folder.color || '#a3e635'}18` }}>
                        {folder.coverImageUrl ? <img src={folder.coverImageUrl} alt="" loading="lazy" decoding="async" /> : isFolderActive || (children.length > 0 && isFolderOpen) ? <FolderOpen size={13} /> : <Folder size={13} />}
                      </span>
                      <span className="tvw-tree-node-label">{folder.title}</span>
                      {folder.cardSlot && (
                        <span
                          className="tvw-card-slot-badge is-tree"
                          title={`Confermata come Card ${folder.cardSlot}${site.cardCount ? ` di ${site.cardCount}` : ''}`}
                        >
                          C{folder.cardSlot}{site.cardCount ? `/${site.cardCount}` : ''}
                        </span>
                      )}
                      {folder.cardCount && (
                        <span
                          className="tvw-card-progress-badge is-tree"
                          title={`${children.filter((c) => Boolean(c.cardSlot)).length} di ${folder.cardCount} card confermate`}
                        >
                          {children.filter((c) => Boolean(c.cardSlot)).length}/{folder.cardCount}
                        </span>
                      )}
                      <span className="tvw-tree-node-cnt">{children.length || folder.tasks.length}</span>
                    </button>

                    {renderProgressStatusDot(
                      resolveSectionProgressStatus(folder, siteSections),
                      folder.title,
                      children.length > 0,
                      (next) => handleSetSectionProgressStatus(site.id, folder.id, next)
                    )}

                    {isSelected && isEditMode && <span className="tvw-tree-reorder" onClick={(event) => event.stopPropagation()}>
                      <button type="button" disabled={folderIndex === 0} title={`Sposta ${folder.title} su`} aria-label={`Sposta ${folder.title} su`} onClick={() => moveSiblingFolder(site.id, folder.id, -1)}>↑</button>
                      <button type="button" disabled={folderIndex === topFolders.length - 1} title={`Sposta ${folder.title} giù`} aria-label={`Sposta ${folder.title} giù`} onClick={() => moveSiblingFolder(site.id, folder.id, 1)}>↓</button>
                    </span>}
                    {isSelected && isEditMode && (
                      <button
                        type="button"
                        className="tvw-tree-subfolder-delete"
                        aria-label={`Elimina cartella ${folder.title}`}
                        title={`Elimina cartella ${folder.title}`}
                        onClick={(event) => {
                          event.stopPropagation();
                          handleDeleteSection(folder.id);
                        }}
                      >
                        <Trash2 size={12} />
                      </button>
                    )}

                    <button
                      type="button"
                      className={`tvw-tree-pin-btn ${folder.dashboardPinned ? 'is-pinned' : ''}`}
                      aria-pressed={Boolean(folder.dashboardPinned)}
                      title={folder.dashboardPinned ? `Sezione "${folder.title}" pinnata nella Dashboard (clicca per rimuovere)` : `Pinna sezione "${folder.title}" nella Dashboard`}
                      aria-label={`Pinna ${folder.title} nella Dashboard`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleSectionDashboardPin(site.id, folder.id);
                      }}
                    >
                      <Pin size={11} />
                    </button>

                    <button
                      type="button"
                      className="tvw-tree-add-sub-btn"
                      title={`Aggiungi Card dentro "${folder.title}"`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenNewFolderForSite(site.id, folder.id);
                      }}
                    >
                      <Plus size={11} />
                    </button>
                  </div>

                  {children.length > 0 && isFolderOpen && (
                    <div className="tvw-tree-subfolders">
                      {children.map((sub, subIndex) => {
                        const grandChildren = siteSections.filter((gc) => gc.parentId === sub.id);
                        const isSubOpen = collapsedLeftFolderIds[sub.id] === false;
                        const isSubActive =
                          isSelected &&
                          selectedPillKeys.length === 1 &&
                          selectedPillKeys[0] === sub.id;
                        return (
                          <div key={sub.id} className="tvw-tree-subfolder-group">
                            <div className={`tvw-tree-node is-subfolder ${isSubActive ? 'is-active' : ''}`} style={{ '--node-accent': sub.color || folder.color || '#38bdf8' } as React.CSSProperties}>
                              {grandChildren.length > 0 ? (
                                <button
                                  type="button"
                                  className="tvw-tree-sub-chevron"
                                  aria-expanded={isSubOpen}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setCollapsedLeftFolderIds((prev) => ({
                                      ...prev,
                                      [sub.id]: isSubOpen,
                                    }));
                                  }}
                                  title={isSubOpen ? 'Chiudi Card/Option' : 'Espandi Card/Option'}
                                >
                                  {isSubOpen ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
                                </button>
                              ) : (
                                <span className="tvw-tree-sub-spacer" />
                              )}
                              <button type="button" className="tvw-tree-node-main" onClick={() => handleSelectLeftNode(site.id, sub.id)} title={sub.description || sub.title}>
                                <span className="tvw-tree-folder-icon" style={{ color: sub.color || '#a3e635', borderColor: `${sub.color || '#a3e635'}66`, background: `${sub.color || '#a3e635'}18` }}>
                                  {sub.coverImageUrl ? <img src={sub.coverImageUrl} alt="" loading="lazy" decoding="async" /> : isSubActive || (grandChildren.length > 0 && isSubOpen) ? <FolderOpen size={13} /> : <Folder size={13} />}
                                </span>
                                <span className="tvw-tree-node-label">{sub.title}</span>
                                {sub.cardSlot && (
                                  <span
                                    className="tvw-card-slot-badge is-tree"
                                    title={`Confermata come Card ${sub.cardSlot}${folder.cardCount ? ` di ${folder.cardCount}` : ''}`}
                                  >
                                    C{sub.cardSlot}{folder.cardCount ? `/${folder.cardCount}` : ''}
                                  </span>
                                )}
                                {sub.cardCount && (
                                  <span
                                    className="tvw-card-progress-badge is-tree is-option"
                                    title={`${grandChildren.filter((c) => Boolean(c.cardSlot)).length} di ${sub.cardCount} Card/Option confermate`}
                                  >
                                    {grandChildren.filter((c) => Boolean(c.cardSlot)).length}/{sub.cardCount}
                                  </span>
                                )}
                                <span className="tvw-tree-node-cnt">{grandChildren.length || sub.tasks.length}</span>
                              </button>
                              {renderProgressStatusDot(
                                resolveSectionProgressStatus(sub, siteSections),
                                sub.title,
                                grandChildren.length > 0,
                                (next) => handleSetSectionProgressStatus(site.id, sub.id, next)
                              )}
                              {isSelected && isEditMode && <span className="tvw-tree-reorder" onClick={(event) => event.stopPropagation()}>
                                <button type="button" disabled={subIndex === 0} aria-label={`Sposta ${sub.title} su`} title={`Sposta ${sub.title} su`} onClick={() => moveSiblingFolder(site.id, sub.id, -1)}>↑</button>
                                <button type="button" disabled={subIndex === children.length - 1} aria-label={`Sposta ${sub.title} giù`} title={`Sposta ${sub.title} giù`} onClick={() => moveSiblingFolder(site.id, sub.id, 1)}>↓</button>
                              </span>}
                              {isSelected && isEditMode && <button type="button" className="tvw-tree-subfolder-delete" aria-label={`Elimina Card ${sub.title}`} title={`Elimina Card ${sub.title}`} onClick={(event) => { event.stopPropagation(); handleDeleteSection(sub.id); }}><Trash2 size={12} /></button>}
                              <button
                                type="button"
                                className={`tvw-tree-pin-btn ${sub.dashboardPinned ? 'is-pinned' : ''}`}
                                aria-pressed={Boolean(sub.dashboardPinned)}
                                title={sub.dashboardPinned ? `Card "${sub.title}" pinnata nella Dashboard` : `Pinna Card "${sub.title}" nella Dashboard`}
                                aria-label={`Pinna ${sub.title} nella Dashboard`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleToggleSectionDashboardPin(site.id, sub.id);
                                }}
                              >
                                <Pin size={10} />
                              </button>
                              <button
                                type="button"
                                className="tvw-tree-add-sub-btn is-option-add"
                                title={`Aggiungi Card/Option dentro "${sub.title}"`}
                                aria-label={`Aggiungi Card/Option dentro ${sub.title}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenNewFolderForSite(site.id, sub.id);
                                }}
                              >
                                <Plus size={11} />
                              </button>
                            </div>

                            {grandChildren.length > 0 && isSubOpen && (
                              <div className="tvw-tree-subsubfolders" role="group" aria-label={`Card/Option di ${sub.title}`}>
                                {grandChildren.map((opt, optIndex) => {
                                  const isOptActive =
                                    isSelected &&
                                    selectedPillKeys.length === 1 &&
                                    selectedPillKeys[0] === opt.id;
                                  return (
                                    <div key={opt.id} className={`tvw-tree-node is-subsubfolder ${isOptActive ? 'is-active' : ''}`} style={{ '--node-accent': opt.color || sub.color || '#38bdf8' } as React.CSSProperties}>
                                      <button type="button" className="tvw-tree-node-main" onClick={() => handleSelectLeftNode(site.id, opt.id)} title={opt.description || opt.title}>
                                        <span className="tvw-tree-folder-icon is-option" style={{ color: opt.color || '#38bdf8', borderColor: `${opt.color || '#38bdf8'}66`, background: `${opt.color || '#38bdf8'}18` }}>
                                          {opt.coverImageUrl ? <img src={opt.coverImageUrl} alt="" loading="lazy" decoding="async" /> : <Layers size={11} />}
                                        </span>
                                        <span className="tvw-tree-node-label">{opt.title}</span>
                                        {opt.cardSlot && (
                                          <span
                                            className="tvw-card-slot-badge is-tree is-option"
                                            title={`Confermata come Option ${opt.cardSlot}${sub.cardCount ? ` di ${sub.cardCount}` : ''}`}
                                          >
                                            O{opt.cardSlot}{sub.cardCount ? `/${sub.cardCount}` : ''}
                                          </span>
                                        )}
                                        <span className="tvw-tree-node-cnt">{opt.tasks.length}</span>
                                      </button>
                                      {renderProgressStatusDot(
                                        resolveSectionProgressStatus(opt, siteSections),
                                        opt.title,
                                        false,
                                        (next) => handleSetSectionProgressStatus(site.id, opt.id, next)
                                      )}
                                      <button
                                        type="button"
                                        className={`tvw-tree-pin-btn ${opt.dashboardPinned ? 'is-pinned' : ''}`}
                                        aria-pressed={Boolean(opt.dashboardPinned)}
                                        title={opt.dashboardPinned ? `"${opt.title}" pinnata nella Dashboard` : `Pinna "${opt.title}" nella Dashboard`}
                                        aria-label={`Pinna ${opt.title} nella Dashboard`}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleToggleSectionDashboardPin(site.id, opt.id);
                                        }}
                                      >
                                        <Pin size={10} />
                                      </button>
                                      {isSelected && isEditMode && <span className="tvw-tree-reorder" onClick={(event) => event.stopPropagation()}>
                                        <button type="button" disabled={optIndex === 0} aria-label={`Sposta ${opt.title} su`} title={`Sposta ${opt.title} su`} onClick={() => moveSiblingFolder(site.id, opt.id, -1)}>↑</button>
                                        <button type="button" disabled={optIndex === grandChildren.length - 1} aria-label={`Sposta ${opt.title} giù`} title={`Sposta ${opt.title} giù`} onClick={() => moveSiblingFolder(site.id, opt.id, 1)}>↓</button>
                                      </span>}
                                      {isSelected && isEditMode && <button type="button" className="tvw-tree-subfolder-delete" aria-label={`Elimina Card/Option ${opt.title}`} title={`Elimina Card/Option ${opt.title}`} onClick={(event) => { event.stopPropagation(); handleDeleteSection(opt.id); }}><Trash2 size={12} /></button>}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Add Sezione inside this website/project */}
            <button
              type="button"
              className="tvw-tree-add-folder-btn"
              onClick={() => handleOpenNewFolderForSite(site.id, null)}
            >
              <Plus size={11} />
              <span>Nuova Sezione</span>
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="tvw-root">
      {/* Hidden shared image uploader for Generale, Sections, and Tasks */}
      <input
        ref={sharedPhotoInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleSharedPhotoUpload}
      />
      {pendingPhotoTarget && <div className="tvw-resource-tag-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setPendingPhotoTarget(null); }}>
        <section className="tvw-resource-tag-dialog" role="dialog" aria-modal="true" aria-label="Tag della nuova immagine">
          <h3>Nuova immagine</h3>
          <p>Aggiungi una o più tag, oppure prosegui senza tag.</p>
          <ResourceTagComposer value={photoTagsDraft} onChange={setPhotoTagsDraft} catalog={projectTaskTags} />
          <div className="tvw-resource-tag-dialog-actions">
            <button type="button" onClick={() => setPendingPhotoTarget(null)}>Annulla</button>
            <button type="button" className="tvw-btn-accent-solid" onClick={() => {
              uploadTargetRef.current = pendingPhotoTarget;
              uploadTagsRef.current = photoTagsDraft.map((tag) => ({ ...tag }));
              setPendingPhotoTarget(null);
              sharedPhotoInputRef.current?.click();
            }}>Seleziona immagine</button>
          </div>
        </section>
      </div>}

      <div className={`tvw-split ${isLeftCollapsed ? 'is-left-collapsed' : ''}`}>
        {/* ════════════════════════════════════════════════════════
            LEFT CARD: CLEAN FLAT LIST OF WEBSITES (NO FOLDERS!)
        ════════════════════════════════════════════════════════ */}
        <article className={`tvw-card tvw-left-card ${isLeftCollapsed ? 'is-collapsed' : ''}`} aria-label="Elenco siti di trading">
          <button type="button" className="tvw-left-collapse-toggle" onClick={toggleLeftPanel}
            aria-label={isLeftCollapsed ? 'Espandi Siti e Agenti Trading' : 'Riduci Siti e Agenti Trading'}
            aria-expanded={!isLeftCollapsed} title={isLeftCollapsed ? 'Espandi navigazione' : 'Riduci navigazione'}>
            {isLeftCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
          {isLeftCollapsed && (
            <button type="button" className="tvw-collapsed-add-site" aria-label={`Aggiungi ${entryMode === 'project' ? 'Project' : 'Website'}`} title={`Aggiungi ${entryMode === 'project' ? 'Project' : 'Website'}`} onClick={entryMode === 'project' ? handleOpenNewProjectInline : handleOpenNewSiteInline}>
              <Plus size={18} />
            </button>
          )}
          {isLeftCollapsed && (
            <nav className="tvw-collapsed-sites" aria-label="Seleziona website o project">
              {sites.filter((site) => (site.entryType || 'website') === entryMode).map((site) => {
                const isSiteActive = activeSite?.id === site.id;
                const isSiteFoldersOpen = collapsedRailOpenSiteId === site.id;
                const siteSections = site.sections || [];
                const topFolders = siteSections.filter((sec) => !sec.parentId);
                return (
                  <div key={site.id} className={`tvw-collapsed-site-group ${isSiteFoldersOpen ? 'is-open' : ''}`}>
                    <button
                      type="button"
                      className={`tvw-collapsed-site ${isSiteActive ? 'is-active' : ''}`}
                      aria-label={`Apri ${site.entryType === 'project' ? 'project' : 'website'} ${site.name}`}
                      aria-current={isSiteActive ? 'page' : undefined}
                      aria-expanded={topFolders.length > 0 ? isSiteFoldersOpen : undefined}
                      title={site.name}
                      onClick={() => {
                        if (isSiteActive && isSiteFoldersOpen && isOverviewSelected) {
                          setCollapsedRailOpenSiteId(null);
                          setCollapsedRailOpenFolderId(null);
                        } else {
                          handleSelectLeftNode(site.id, null);
                        }
                      }}
                    >
                      <SiteFaviconBadge url={site.url} badge={site.badge} name={site.name} color={site.color} size="sm" />
                    </button>

                    {isSiteFoldersOpen && topFolders.length > 0 && (
                      <div className="tvw-collapsed-folders" role="group" aria-label={`Cartelle di ${site.name}`}>
                        {topFolders.map((folder) => {
                          const subFolders = siteSections.filter((sec) => sec.parentId === folder.id);
                          const isFolderActive = isSiteActive && selectedPillKeys.includes(folder.id);
                          const isFolderOpen = collapsedRailOpenFolderId === folder.id;
                          const folderColor = folder.color || '#a3e635';
                          return (
                            <div key={folder.id} className={`tvw-collapsed-folder-group ${isFolderOpen ? 'is-open' : ''}`}>
                              <button
                                type="button"
                                className={`tvw-collapsed-folder-btn ${isFolderActive ? 'is-active' : ''}`}
                                style={{ '--cf-accent': folderColor } as React.CSSProperties}
                                title={folder.title}
                                aria-label={`Cartella ${folder.title}`}
                                aria-current={isFolderActive ? 'page' : undefined}
                                aria-expanded={subFolders.length > 0 ? isFolderOpen : undefined}
                                onClick={() => {
                                  if (isFolderActive && isFolderOpen && subFolders.length > 0) {
                                    setCollapsedRailOpenFolderId(null);
                                  } else {
                                    handleSelectLeftNode(site.id, folder.id);
                                  }
                                }}
                              >
                                {site.entryType === 'project' && folder.coverImageUrl ? (
                                  <img src={folder.coverImageUrl} alt="" loading="lazy" decoding="async" />
                                ) : (
                                  <Folder size={14} />
                                )}
                                {subFolders.length > 0 && <span className="tvw-collapsed-folder-dot" aria-hidden="true" />}
                              </button>

                              {isFolderOpen && subFolders.length > 0 && (
                                <div className="tvw-collapsed-subfolders" role="group" aria-label={`Card di ${folder.title}`}>
                                  {subFolders.map((sub) => {
                                    const grandSubs = siteSections.filter((sec) => sec.parentId === sub.id);
                                    const isSubActive = isSiteActive && selectedPillKeys.includes(sub.id);
                                    const isSubOpen = collapsedRailOpenSubfolderId === sub.id;
                                    const subColor = sub.color || folderColor;
                                    return (
                                      <div key={sub.id} className={`tvw-collapsed-subfolder-group ${isSubOpen ? 'is-open' : ''}`}>
                                        <button
                                          type="button"
                                          className={`tvw-collapsed-subfolder-btn ${isSubActive ? 'is-active' : ''}`}
                                          style={{ '--cf-accent': subColor } as React.CSSProperties}
                                          title={sub.title}
                                          aria-label={`Card ${sub.title}`}
                                          aria-current={isSubActive ? 'page' : undefined}
                                          aria-expanded={grandSubs.length > 0 ? isSubOpen : undefined}
                                          onClick={() => {
                                            if (isSubActive && isSubOpen && grandSubs.length > 0) {
                                              setCollapsedRailOpenSubfolderId(null);
                                            } else {
                                              handleSelectLeftNode(site.id, sub.id);
                                            }
                                          }}
                                        >
                                          {site.entryType === 'project' && sub.coverImageUrl ? (
                                            <img src={sub.coverImageUrl} alt="" loading="lazy" decoding="async" />
                                          ) : (
                                            <Folder size={12} />
                                          )}
                                          {grandSubs.length > 0 && <span className="tvw-collapsed-folder-dot" aria-hidden="true" />}
                                        </button>
                                        {isSubOpen && grandSubs.length > 0 && (
                                          <div className="tvw-collapsed-subsubfolders" role="group" aria-label={`Card/Option di ${sub.title}`}>
                                            {grandSubs.map((opt) => {
                                              const isOptActive = isSiteActive && selectedPillKeys.includes(opt.id);
                                              const optColor = opt.color || subColor;
                                              return (
                                                <button
                                                  key={opt.id}
                                                  type="button"
                                                  className={`tvw-collapsed-subsubfolder-btn ${isOptActive ? 'is-active' : ''}`}
                                                  style={{ '--cf-accent': optColor } as React.CSSProperties}
                                                  title={opt.title}
                                                  aria-label={`Card/Option ${opt.title}`}
                                                  aria-current={isOptActive ? 'page' : undefined}
                                                  onClick={() => handleSelectLeftNode(site.id, opt.id)}
                                                >
                                                  {site.entryType === 'project' && opt.coverImageUrl ? (
                                                    <img src={opt.coverImageUrl} alt="" loading="lazy" decoding="async" />
                                                  ) : (
                                                    <Layers size={11} />
                                                  )}
                                                </button>
                                              );
                                            })}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          )}
          <header className="tvw-left-head">
            <div className="tvw-left-title">
              <span className="tvw-eyebrow">{entryMode === 'project' ? 'PROJECTS' : 'AI TRADING VAULT'}</span>
              <h2>{entryMode === 'project' ? 'Projects' : 'Siti & Agenti Trading'}</h2>
            </div>

          </header>

          {/* Clean Full-Width Search + Quick Create Row right below Search */}
          <div className="tvw-left-controls">
            <div className="tvw-search-box">
              <Search size={14} className="tvw-search-ico" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cerca sito, sezione o step..."
              />
              {searchQuery && (
                <button
                  type="button"
                  className="tvw-search-clear"
                  onClick={() => setSearchQuery('')}
                  aria-label="Pulisci filtro"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <div className="tvw-left-bottom-add is-top-under-search">
              <button type="button" className={`tvw-left-add-tile ${entryMode === 'project' ? 'is-project' : 'is-accent'}`} onClick={entryMode === 'project' ? handleOpenNewProjectInline : handleOpenNewSiteInline}>
                {entryMode === 'project' ? <Folder size={14} /> : <Globe size={14} />}
                <span>+ {entryMode === 'project' ? 'Project' : 'Website'}</span>
              </button>
              <button type="button" className="tvw-left-reorder-btn" onClick={() => moveSelectedEntry(-1)}
                disabled={!activeSite || (activeSite.entryType || 'website') !== entryMode || sites.filter((site) => (site.entryType || 'website') === entryMode)[0]?.id === activeSite.id}
                aria-label={`Sposta ${entryMode === 'project' ? 'project' : 'website'} selezionato su`} title="Sposta selezionato su"><ArrowUp size={16} /></button>
              <button type="button" className="tvw-left-reorder-btn" onClick={() => moveSelectedEntry(1)}
                disabled={!activeSite || (activeSite.entryType || 'website') !== entryMode || sites.filter((site) => (site.entryType || 'website') === entryMode).at(-1)?.id === activeSite.id}
                aria-label={`Sposta ${entryMode === 'project' ? 'project' : 'website'} selezionato giù`} title="Sposta selezionato giù"><ArrowDown size={16} /></button>
            </div>
          </div>

          {/* Direct Scrollable List of Websites / Projects */}
          <div className="tvw-tree-scroll">
            {filteredSites.length > 0 ? (
              <div className="tvw-flat-sites-list">
                {filteredSites.map((site) => renderLeftSiteRow(site))}
              </div>
            ) : searchQuery.trim() ? (
              <div className="tvw-empty-inline">
                Nessun {leftEntryView === 'project' ? 'progetto' : 'sito'} trovato per &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              <div className="tvw-empty-inline">
                {leftEntryView === 'project'
                  ? 'Nessun progetto ancora — clicca "+ Project" sopra per crearne uno.'
                  : 'Nessun website ancora — clicca "+ Website" sopra per aggiungerne uno.'}
              </div>
            )}

            {sites.length === 0 && (
              <div className="tvw-empty-tree">
                <p>Nessun sito salvato.</p>
                <button
                  type="button"
                  className="tvw-btn-accent-solid"
                  onClick={handleRestoreDefaults}
                >
                  Ripristina i 5 siti base
                </button>
              </div>
            )}
          </div>
        </article>

        {/* ════════════════════════════════════════════════════════
            RIGHT CARD: WORKBENCH (Overview Sezioni + Come Lo Usiamo + Come Funziona)
        ════════════════════════════════════════════════════════ */}
        <article
          className={`tvw-card tvw-right-card ${isEditMode ? 'is-edit-active' : ''}`}
          aria-label="Workbench sito selezionato"
        >
          {/* Inline New Website / Project Creator */}
          {showNewSiteBar && (
            <form className="tvw-inline-create-box" onSubmit={handleCreateNewSite}>
              <div className="tvw-inline-create-head">
                <div className="tvw-inline-create-head-left">
                  <span className="tvw-section-label is-accent">
                    <Plus size={14} />{' '}
                    {newEntryType === 'project'
                      ? 'AGGIUNGI NUOVO PROGETTO'
                      : 'AGGIUNGI NUOVO SITO TRADING'}
                  </span>

                </div>
                <button
                  type="button"
                  className="tvw-icon-btn"
                  onClick={() => setShowNewSiteBar(false)}
                  aria-label="Chiudi creazione"
                >
                  <X size={14} />
                </button>
              </div>
              <div className="tvw-inline-create-grid is-two-col">
                {newEntryType === 'project' ? (
                  <>
                    <input
                      required
                      value={newSiteName}
                      onChange={(e) => setNewSiteName(e.target.value)}
                      placeholder="Nome progetto (es. Scanner PineTS, Terminale Vela) *"
                      autoFocus
                    />
                    <input
                      value={newSiteUrl}
                      onChange={(e) => setNewSiteUrl(e.target.value)}
                      placeholder="URL o link repo (opzionale)"
                    />
                  </>
                ) : (
                  <>
                    <input
                      required
                      value={newSiteUrl}
                      onChange={(e) => setNewSiteUrl(e.target.value)}
                      placeholder="URL (es. https://app.coingpt.bot) *"
                      autoFocus
                    />
                    <input
                      value={newSiteName}
                      onChange={(e) => setNewSiteName(e.target.value)}
                      placeholder="Nome sito (opzionale · auto da URL)"
                    />
                  </>
                )}
              </div>
              <div className="tvw-inline-create-actions">
                <button
                  type="button"
                  className="tvw-btn-outline"
                  onClick={() => setShowNewSiteBar(false)}
                >
                  Annulla
                </button>
                <button type="submit" className="tvw-btn-accent-solid">
                  <Check size={14} /> Crea e Compila Qui
                </button>
              </div>
            </form>
          )}

          {activeSite ? (
            <>
              {/* Unified Hero Header: Emblem (far left) + Identity/Pills + Embedded Covers Strip below */}
              <header className="tvw-wb-hero-header has-embedded-covers">
                {activeSite.url ? (
                  <a
                    href={activeSite.url}
                    target="_blank"
                    rel="noreferrer"
                    className="tvw-hero-emblem-link"
                    title={`Apri ${activeSite.name}`}
                  >
                    <SiteFaviconBadge
                      url={activeSite.url}
                      badge={activeSite.badge}
                      name={activeSite.name}
                      color={activeSite.color}
                      size="hero"
                    />
                  </a>
                ) : (
                  <div className="tvw-hero-emblem-link" title={activeSite.name}>
                    <SiteFaviconBadge
                      url=""
                      badge={activeSite.badge}
                      name={activeSite.name}
                      color={activeSite.color}
                      size="hero"
                    />
                  </div>
                )}

                <div className="tvw-hero-right-col">
                  {/* Row 1: Project/Website Name + inline Tags/Badges (IMMAGINE 1 removed, IMMAGINE 2 inline) */}
                  <div className="tvw-hero-row-top">
                    <div className="tvw-hero-id-line">
                      <button
                        type="button"
                        className={`tvw-hero-site-name tvw-hero-crumb-root ${
                          isOverviewSelected || !selectedHeaderSection ? 'is-current' : 'is-ancestor'
                        }`}
                        title={activeSite.name}
                        onClick={() => handleSelectLeftNode(activeSite.id, null)}
                      >
                        {activeSite.name}
                      </button>

                      <div className="tvw-hero-tags-line">
                        {(() => {
                          const rootTagLabel = activeSite.entryType === 'project' ? 'Project' : 'Website';
                          const rootTotal = headerRootFolders.length;
                          const rootBadgeText = rootTotal > 0 ? String(rootTotal) : null;
                          return (
                            <button
                              type="button"
                              className={`tvw-project-pill-badge tvw-general-pill-badge is-hero is-project-root ${isOverviewSelected ? 'is-active' : ''}`}
                              title={`Apri ${rootTagLabel} (${activeSite.name})`}
                              onClick={() => handleSelectLeftNode(activeSite.id, null)}
                            >
                              <span>{rootTagLabel}</span>
                              {rootBadgeText && (
                                <span
                                  className="ocv-slot-pill"
                                  style={{ marginLeft: 5, padding: '1px 6px', fontSize: 10 }}
                                >
                                  {rootBadgeText}
                                </span>
                              )}
                            </button>
                          );
                        })()}
                        {(() => {
                          const siteSections = activeSite.sections || [];
                          if (!isOverviewSelected && selectedHeaderSection) {
                            const hasChildren = siteSections.some(
                              (s) => s.parentId === selectedHeaderSection.id
                            );
                            return renderProgressStatusDot(
                              resolveSectionProgressStatus(selectedHeaderSection, siteSections),
                              selectedHeaderSection.title,
                              hasChildren,
                              (next) =>
                                handleSetSectionProgressStatus(
                                  activeSite.id,
                                  selectedHeaderSection.id,
                                  next
                                ),
                              'pill'
                            );
                          }
                          return renderProgressStatusDot(
                            resolveSiteProgressStatus(activeSite),
                            activeSite.name,
                            siteSections.length > 0,
                            (next) => handleSetSiteProgressStatus(activeSite.id, next),
                            'pill'
                          );
                        })()}
                        {renderEditableTagPills()}
                      </div>
                    </div>
                  </div>

                    <div className="tvw-wb-top-actions">
                      {savedNotice && (
                        <span className="tvw-toast-pill">
                          <Check size={13} /> {savedNotice}
                        </span>
                      )}

                      {isEditMode &&
                        (confirmDeleteSiteId === activeSite.id ? (
                          <button
                            type="button"
                            className="tvw-btn-danger"
                            onClick={() => handleDeleteSite(activeSite.id)}
                          >
                            {activeSite.entryType === 'project'
                              ? 'Conferma Elimina Project'
                              : 'Conferma Elimina Sito'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="tvw-btn-outline"
                            title={
                              activeSite.entryType === 'project'
                                ? `Elimina l'intero project "${activeSite.name}"`
                                : `Elimina l'intero sito "${activeSite.name}"`
                            }
                            onClick={() => setConfirmDeleteSiteId(activeSite.id)}
                          >
                            <Trash2 size={14} />
                            <span>
                              {activeSite.entryType === 'project' ? 'Elimina Project' : 'Elimina Sito'}
                            </span>
                          </button>
                        ))}

                      {(() => {
                        const pinTargetSection = !isOverviewSelected && selectedHeaderSection ? selectedHeaderSection : null;
                        const isPinnedNow = pinTargetSection
                          ? Boolean(pinTargetSection.dashboardPinned)
                          : Boolean(activeSite.dashboardPinned);
                        const pinLabel = pinTargetSection
                          ? isPinnedNow
                            ? 'Sez. Pinnata'
                            : 'Pin Sezione'
                          : isPinnedNow
                            ? 'Pinnato'
                            : 'Pin Dashboard';
                        return (
                          <button
                            type="button"
                            className={`tvw-hero-pin-btn ${isPinnedNow ? 'is-pinned' : ''}`}
                            aria-pressed={isPinnedNow}
                            title={
                              pinTargetSection
                                ? isPinnedNow
                                  ? `Rimuovi sezione "${pinTargetSection.title}" dalla Dashboard`
                                  : `Pinna sezione "${pinTargetSection.title}" nella Dashboard`
                                : isPinnedNow
                                  ? `Rimuovi "${activeSite.name}" dalla Dashboard`
                                  : `Pinna "${activeSite.name}" nella Dashboard`
                            }
                            onClick={() =>
                              pinTargetSection
                                ? handleToggleSectionDashboardPin(activeSite.id, pinTargetSection.id)
                                : handleToggleSiteDashboardPin(activeSite.id)
                            }
                          >
                            <Pin size={14} />
                            <span>{pinLabel}</span>
                          </button>
                        );
                      })()}

                      <button
                        type="button"
                        className={`tvw-builder-inline-trigger ${inlineBuilderOpen ? 'is-active' : ''}`}
                        onClick={handleToggleInlineBuilder}
                        aria-expanded={inlineBuilderOpen}
                        aria-label="Apri Builder layout"
                        title="Modifica ordine e dimensione delle card (Builder)"
                      >
                        <PanelsTopLeft size={16} />
                      </button>

                      <button
                        type="button"
                        className="tvw-btn-accent-solid tvw-hero-action-lime"
                        onClick={() => {
                          if (isEditMode) {
                            if (editingTagName) {
                              handleRenameTag(editingTagName, editingTagDraft);
                            }
                            handleCommitTagsDraft();
                            flashSaved('Modifiche salvate');
                          }
                          setIsEditMode((v) => !v);
                        }}
                      >
                        {isEditMode ? <Check size={14} /> : <Edit3 size={14} />}
                        <span>{isEditMode ? 'Fine Modifica' : 'Modifica'}</span>
                      </button>

                      <button
                        type="button"
                        className="tvw-btn-accent-solid tvw-hero-action-lime tvw-expand-all-icon-btn"
                        onClick={toggleAllOptions}
                        title={allOptionsExpanded ? 'Chiudi tutto' : 'Espandi tutto'}
                        aria-label={allOptionsExpanded ? 'Chiudi tutte le opzioni' : 'Espandi tutte le opzioni'}
                      >
                        {allOptionsExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                      </button>
                    </div>

                  {/* Horizontal Sidebar-Style Folder System: Row 1 Sezioni -> Row 2 Cards -> Row 3 Card/Options */}
                  {(() => {
                    const siteSections = activeSite.sections || [];
                    const activeChain =
                      !isOverviewSelected && selectedHeaderSection
                        ? [...getSectionAncestors(selectedHeaderSection, siteSections), selectedHeaderSection]
                        : [];
                    const rootSezione = activeChain[0] || null;
                    const activeCardNode = activeChain[1] || null;
                    const rootCards = rootSezione
                      ? siteSections.filter((c) => c.parentId === rootSezione.id)
                      : [];
                    const cardOptions = activeCardNode
                      ? siteSections.filter((gc) => gc.parentId === activeCardNode.id)
                      : [];

                    return (
                      <div
                        className="tvw-hero-folder-tree"
                        role="navigation"
                        aria-label={`Cartelle di ${activeSite.name}`}
                      >
                        {/* Level 1: Sezioni (left -> right) */}
                        <div className="tvw-hero-tree-row is-level-sezioni" role="group" aria-label="Sezioni">
                          {headerRootFolders.map((folder) => {
                            const children = siteSections.filter((c) => c.parentId === folder.id);
                            const isFolderActive =
                              !isOverviewSelected && selectedHeaderSection?.id === folder.id;
                            const isFolderAncestor =
                              !isOverviewSelected &&
                              rootSezione?.id === folder.id &&
                              !isFolderActive;
                            return (
                              <div
                                key={folder.id}
                                className={`tvw-tree-node is-folder is-hero-node ${
                                  isFolderActive ? 'is-active' : ''
                                } ${isFolderAncestor ? 'is-ancestor-active' : ''}`}
                                style={{ '--node-accent': folder.color || '#a3e635' } as React.CSSProperties}
                              >
                                <button
                                  type="button"
                                  className="tvw-tree-node-main"
                                  aria-current={isFolderActive ? 'page' : undefined}
                                  onClick={() => handleSelectLeftNode(activeSite.id, folder.id)}
                                  title={`Apri sezione "${folder.title}"`}
                                >
                                  <span
                                    className="tvw-tree-folder-icon"
                                    style={{
                                      color: folder.color || '#a3e635',
                                      borderColor: `${folder.color || '#a3e635'}66`,
                                      background: `${folder.color || '#a3e635'}18`,
                                    }}
                                  >
                                    {folder.coverImageUrl ? (
                                      <img src={folder.coverImageUrl} alt="" loading="lazy" decoding="async" />
                                    ) : isFolderActive || isFolderAncestor ? (
                                      <FolderOpen size={12} />
                                    ) : (
                                      <Folder size={12} />
                                    )}
                                  </span>
                                  <span className="tvw-tree-node-label">{folder.title}</span>
                                  {folder.cardSlot && (
                                    <span
                                      className="tvw-card-slot-badge is-tree"
                                      title={`Confermata come Card ${folder.cardSlot}${activeSite.cardCount ? ` di ${activeSite.cardCount}` : ''}`}
                                    >
                                      C{folder.cardSlot}{activeSite.cardCount ? `/${activeSite.cardCount}` : ''}
                                    </span>
                                  )}
                                  {folder.cardCount && (
                                    <span
                                      className="tvw-card-progress-badge is-tree"
                                      title={`${children.filter((c) => Boolean(c.cardSlot)).length} di ${folder.cardCount} card confermate`}
                                    >
                                      {children.filter((c) => Boolean(c.cardSlot)).length}/{folder.cardCount}
                                    </span>
                                  )}
                                  <span className="tvw-tree-node-cnt">
                                    {children.length || folder.tasks.length}
                                  </span>
                                </button>
                                {renderProgressStatusDot(
                                  resolveSectionProgressStatus(folder, siteSections),
                                  folder.title,
                                  children.length > 0,
                                  (next) =>
                                    handleSetSectionProgressStatus(activeSite.id, folder.id, next)
                                )}
                                <button
                                  type="button"
                                  className="tvw-tree-add-sub-btn"
                                  title={`Aggiungi Card dentro "${folder.title}"`}
                                  aria-label={`Aggiungi Card dentro ${folder.title}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleOpenNewFolderForSite(activeSite.id, folder.id);
                                  }}
                                >
                                  <Plus size={11} />
                                </button>
                              </div>
                            );
                          })}
                          <button
                            type="button"
                            className="tvw-hero-tree-add-root"
                            title={`Crea una nuova Sezione dentro "${activeSite.name}"`}
                            aria-label="Nuova Sezione"
                            onClick={() => handleOpenNewFolderForSite(activeSite.id, null)}
                          >
                            <Plus size={11} />
                            {headerRootFolders.length === 0 && <span>Nuova Sezione</span>}
                          </button>
                        </div>

                        {/* Level 2: Cards of the selected Sezione (left -> right) */}
                        {rootSezione && rootCards.length > 0 && (
                          <div
                            className="tvw-hero-tree-row is-level-cards"
                            role="group"
                            aria-label={`Card di ${rootSezione.title}`}
                          >
                            {rootCards.map((sub) => {
                              const grandChildren = siteSections.filter((gc) => gc.parentId === sub.id);
                              const isSubActive =
                                !isOverviewSelected && selectedHeaderSection?.id === sub.id;
                              const isSubAncestor =
                                !isOverviewSelected &&
                                activeCardNode?.id === sub.id &&
                                !isSubActive;
                              return (
                                <div
                                  key={sub.id}
                                  className={`tvw-tree-node is-subfolder is-hero-node ${
                                    isSubActive ? 'is-active' : ''
                                  } ${isSubAncestor ? 'is-ancestor-active' : ''}`}
                                  style={{ '--node-accent': sub.color || rootSezione.color || '#38bdf8' } as React.CSSProperties}
                                >
                                  <button
                                    type="button"
                                    className="tvw-tree-node-main"
                                    aria-current={isSubActive ? 'page' : undefined}
                                    onClick={() => handleSelectLeftNode(activeSite.id, sub.id)}
                                    title={sub.description || sub.title}
                                  >
                                    <span
                                      className="tvw-tree-folder-icon"
                                      style={{
                                        color: sub.color || '#a3e635',
                                        borderColor: `${sub.color || '#a3e635'}66`,
                                        background: `${sub.color || '#a3e635'}18`,
                                      }}
                                    >
                                      {sub.coverImageUrl ? (
                                        <img src={sub.coverImageUrl} alt="" loading="lazy" decoding="async" />
                                      ) : isSubActive || isSubAncestor ? (
                                        <FolderOpen size={12} />
                                      ) : (
                                        <Folder size={12} />
                                      )}
                                    </span>
                                    <span className="tvw-tree-node-label">{sub.title}</span>
                                    {sub.cardSlot && (
                                      <span
                                        className="tvw-card-slot-badge is-tree"
                                        title={`Confermata come Card ${sub.cardSlot}${rootSezione.cardCount ? ` di ${rootSezione.cardCount}` : ''}`}
                                      >
                                        C{sub.cardSlot}{rootSezione.cardCount ? `/${rootSezione.cardCount}` : ''}
                                      </span>
                                    )}
                                    {sub.cardCount && (
                                      <span
                                        className="tvw-card-progress-badge is-tree is-option"
                                        title={`${grandChildren.filter((c) => Boolean(c.cardSlot)).length} di ${sub.cardCount} Card/Option confermate`}
                                      >
                                        {grandChildren.filter((c) => Boolean(c.cardSlot)).length}/{sub.cardCount}
                                      </span>
                                    )}
                                    <span className="tvw-tree-node-cnt">
                                      {grandChildren.length || sub.tasks.length}
                                    </span>
                                  </button>
                                  {renderProgressStatusDot(
                                    resolveSectionProgressStatus(sub, siteSections),
                                    sub.title,
                                    grandChildren.length > 0,
                                    (next) =>
                                      handleSetSectionProgressStatus(activeSite.id, sub.id, next)
                                  )}
                                  <button
                                    type="button"
                                    className="tvw-tree-add-sub-btn is-option-add"
                                    title={`Aggiungi Card/Option dentro "${sub.title}"`}
                                    aria-label={`Aggiungi Card/Option dentro ${sub.title}`}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleOpenNewFolderForSite(activeSite.id, sub.id);
                                    }}
                                  >
                                    <Plus size={11} />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Level 3: Card/Options of the selected Card (left -> right) */}
                        {activeCardNode && cardOptions.length > 0 && (
                          <div
                            className="tvw-hero-tree-row is-level-options"
                            role="group"
                            aria-label={`Card/Option di ${activeCardNode.title}`}
                          >
                            {cardOptions.map((opt) => {
                              const isOnActiveCard =
                                !isOverviewSelected && selectedHeaderSection?.id === activeCardNode.id;
                              const isOptActive = isOnActiveCard
                                ? selectedCardOptionIds.includes(opt.id)
                                : !isOverviewSelected && selectedHeaderSection?.id === opt.id;
                              return (
                                <div
                                  key={opt.id}
                                  className={`tvw-tree-node is-subsubfolder is-hero-node ${
                                    isOptActive ? 'is-active' : ''
                                  }`}
                                  style={{ '--node-accent': opt.color || activeCardNode.color || '#38bdf8' } as React.CSSProperties}
                                >
                                  <button
                                    type="button"
                                    className="tvw-tree-node-main"
                                    aria-pressed={isOnActiveCard ? isOptActive : undefined}
                                    aria-current={!isOnActiveCard && isOptActive ? 'page' : undefined}
                                    onClick={() => {
                                      if (isOnActiveCard) {
                                        toggleCardOptionFilter(opt.id);
                                      } else {
                                        handleSelectLeftNode(activeSite.id, opt.id);
                                      }
                                    }}
                                    title={
                                      isOnActiveCard
                                        ? isOptActive
                                          ? `Clicca per deselezionare ${opt.title}`
                                          : `Clicca per filtrare ${opt.title}`
                                        : opt.description || opt.title
                                    }
                                  >
                                    <span
                                      className="tvw-tree-folder-icon is-option"
                                      style={{
                                        color: opt.color || '#38bdf8',
                                        borderColor: `${opt.color || '#38bdf8'}66`,
                                        background: `${opt.color || '#38bdf8'}18`,
                                      }}
                                    >
                                      {opt.coverImageUrl ? (
                                        <img src={opt.coverImageUrl} alt="" loading="lazy" decoding="async" />
                                      ) : (
                                        <Layers size={11} />
                                      )}
                                    </span>
                                    <span className="tvw-tree-node-label">{opt.title}</span>
                                    {opt.cardSlot && (
                                      <span
                                        className="tvw-card-slot-badge is-tree is-option"
                                        title={`Confermata come Option ${opt.cardSlot}${activeCardNode.cardCount ? ` di ${activeCardNode.cardCount}` : ''}`}
                                      >
                                        O{opt.cardSlot}{activeCardNode.cardCount ? `/${activeCardNode.cardCount}` : ''}
                                      </span>
                                    )}
                                    <span className="tvw-tree-node-cnt">{opt.tasks.length}</span>
                                  </button>
                                  {renderProgressStatusDot(
                                    resolveSectionProgressStatus(opt, siteSections),
                                    opt.title,
                                    false,
                                    (next) =>
                                      handleSetSectionProgressStatus(activeSite.id, opt.id, next)
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                {/* Quick Add Bar: portaled into the top horizontal bar between (Projects/Website/...) and (Forma/Classico) */}
                {(() => {
                  const selectedHeaderDepth = selectedHeaderSection
                    ? getSectionDepth(selectedHeaderSection, activeSite.sections || [])
                    : -1;
                  const canFilterDirectChildrenInDeck =
                    selectedHeaderDepth === 1 || (isFormaLayout && selectedHeaderDepth === 0);
                  const activeSingleSelectedOption =
                    selectedHeaderSection &&
                    !isOverviewSelected &&
                    canFilterDirectChildrenInDeck &&
                    selectedCardOptionIds.length === 1
                      ? (activeSite.sections || []).find(
                          (s) => s.id === selectedCardOptionIds[0] && s.parentId === selectedHeaderSection.id
                        ) || null
                      : null;
                  const quickAddTargetSection = activeSingleSelectedOption || selectedHeaderSection;
                  const quickAddContent =
                    selectedHeaderSection && quickAddTargetSection && !isOverviewSelected ? (
                      <>
                        <button
                          type="button"
                          className="tvw-sec-act-btn"
                          disabled={uploadingShot}
                          onClick={() => openCoverEditor(quickAddTargetSection)}
                        >
                          <ImageIcon size={12} /> Copertina
                        </button>
                        {(() => {
                          const secDepth = getSectionDepth(selectedHeaderSection, activeSite.sections);
                          if (secDepth === 0) {
                            return (
                              <button
                                type="button"
                                className="tvw-sec-act-btn is-hierarchy-add"
                                title={`Crea una Card dentro "${selectedHeaderSection.title}"`}
                                onClick={() => handleOpenNewFolderForSite(activeSite.id, selectedHeaderSection.id)}
                              >
                                <Plus size={12} /> Card
                              </button>
                            );
                          }
                          if (secDepth === 1) {
                            return (
                              <button
                                type="button"
                                className="tvw-sec-act-btn is-hierarchy-add is-option-add"
                                title={`Crea una Card/Option dentro "${selectedHeaderSection.title}"`}
                                onClick={() => handleOpenNewFolderForSite(activeSite.id, selectedHeaderSection.id)}
                              >
                                <Plus size={12} /> Card/Option
                              </button>
                            );
                          }
                          return null;
                        })()}
                        <button
                          type="button"
                          className="tvw-sec-act-btn"
                          disabled={uploadingShot}
                          title={`Allega immagine a "${quickAddTargetSection.title}"`}
                          onClick={() => {
                            setActiveFolderPanels((prev) =>
                              prev.includes('images') ? prev : [...prev, 'images']
                            );
                            setSecImagesOpenMap((prev) => ({ ...prev, [selectedHeaderSection.id]: true }));
                            triggerPhotoUpload({ kind: 'section', sectionId: quickAddTargetSection.id });
                          }}
                        >
                          <Plus size={12} /> Foto
                        </button>
                        <button
                          type="button"
                          className={`tvw-sec-act-btn ${
                            addingLinkTarget?.kind === 'section' && addingLinkTarget.sectionId === quickAddTargetSection.id
                              ? 'is-open'
                              : ''
                          }`}
                          title={`Collega un website a "${quickAddTargetSection.title}"`}
                          onClick={() => {
                            setActiveFolderPanels((prev) =>
                              prev.includes('website') ? prev : [...prev, 'website']
                            );
                            handleOpenLinkTarget({ kind: 'section', sectionId: quickAddTargetSection.id });
                          }}
                        >
                          <Plus size={12} /> Website
                        </button>
                        <button
                          type="button"
                          className={`tvw-sec-act-btn is-accent ${
                            addingTaskForSectionId === quickAddTargetSection.id ? 'is-open' : ''
                          }`}
                          title={`Aggiungi un nuovo step/task in "${quickAddTargetSection.title}"`}
                          onClick={() => {
                            setCollapsedSectionIds((prev) => ({ ...prev, [selectedHeaderSection.id]: false }));
                            openFolderPanel('tasks');
                            setAddingTaskForSectionId(
                              addingTaskForSectionId === quickAddTargetSection.id ? null : quickAddTargetSection.id
                            );
                            setNewTaskText('');
                          }}
                        >
                          <Plus size={12} /> Step
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="tvw-sec-act-btn is-hierarchy-add"
                          title={`Crea una nuova Sezione dentro "${activeSite.name}"`}
                          onClick={() => {
                            handleOpenNewFolderForSite(activeSite.id);
                            requestAnimationFrame(() =>
                              document.querySelector('.tvw-new-section-box')?.scrollIntoView({ block: 'nearest' })
                            );
                          }}
                        >
                          <Plus size={12} /> Sezione
                        </button>
                        <button
                          type="button"
                          className="tvw-sec-act-btn"
                          disabled={uploadingShot}
                          onClick={() => triggerPhotoUpload({ kind: 'general' })}
                        >
                          <Plus size={12} /> Foto
                        </button>
                        <button
                          type="button"
                          className="tvw-sec-act-btn"
                          onClick={() => {
                            setOvResourcesOpen(true);
                            setOvWebsitesOpen(true);
                            handleToggleAddCompanion('website');
                            requestAnimationFrame(() =>
                              document.querySelector('[data-builder-card="resources"]')?.scrollIntoView({ block: 'start' })
                            );
                          }}
                        >
                          <Plus size={12} /> Website
                        </button>
                        <button
                          type="button"
                          className="tvw-sec-act-btn"
                          onClick={() => {
                            setOvNotesOpen(true);
                            setShowAddNote(true);
                            requestAnimationFrame(() =>
                              document.querySelector('[data-builder-card="notes"]')?.scrollIntoView({ block: 'start' })
                            );
                          }}
                        >
                          <Plus size={12} /> Nota
                        </button>
                        <button
                          type="button"
                          className="tvw-sec-act-btn is-accent"
                          onClick={() => {
                            setOverviewTasksOpen(true);
                            setOverviewTaskAdding(true);
                            requestAnimationFrame(() => {
                              const input = document.querySelector<HTMLInputElement>('.tvw-overview-task-group-input');
                              input?.scrollIntoView({ block: 'center' });
                              input?.focus();
                            });
                          }}
                        >
                          <Plus size={12} /> Step
                        </button>
                      </>
                    );

                  if (topbarQuickAddHost) {
                    return createPortal(
                      <div className="tvw-topbar-quickadd-dock" role="toolbar" aria-label="Aggiungi contenuti">
                        {quickAddContent}
                      </div>,
                      topbarQuickAddHost
                    );
                  }
                  return (
                    <div className="tvw-hero-quick-add-bar" aria-label="Aggiungi contenuti">
                      {quickAddContent}
                    </div>
                  );
                })()}
                </div>

                {/* Bottom-right Expand/Collapse Pill + Independent Madre/Card/Destra Size Controls */}
                {(() => {
                  const activeSectionForCovers = !isOverviewSelected ? selectedHeaderSection : null;
                  const activeCoversLayout = activeSectionForCovers
                    ? folderBuilderLayout(activeSectionForCovers)
                    : overviewBuilderLayout;
                  const activeScopeId = activeSectionForCovers ? activeSectionForCovers.id : 'overview';
                  const scopeKey = `${activeSite.id}:${activeScopeId}`;
                  const isEditingThisBuilderScope =
                    inlineBuilderOpen && inlineBuilderDraft !== null && inlineBuilderScopeOverride === activeScopeId;
                  const innerSize = isEditingThisBuilderScope
                    ? (activeCoversLayout?.coversInnerSize ?? 2)
                    : (coversSizePrefs[scopeKey]?.inner ?? activeCoversLayout?.coversInnerSize ?? 4);
                  const parentSize = isEditingThisBuilderScope
                    ? (activeCoversLayout?.coversParentSize ?? 2)
                    : (coversSizePrefs[scopeKey]?.parent ?? activeCoversLayout?.coversParentSize ?? 2);
                  const updatePref = (patch: {
                    inner?: import('../data/tradingVaultData').BuilderCardWidth;
                    parent?: import('../data/tradingVaultData').BuilderCardWidth;
                  }) => {
                    setCoversSizePrefs((prev) => {
                      const next = { ...prev, [scopeKey]: { ...prev[scopeKey], ...patch } };
                      try {
                        localStorage.setItem('orbit777-covers-card-sizes-v1', JSON.stringify(next));
                      } catch {
                        // ignore
                      }
                      return next;
                    });
                    if (isEditingThisBuilderScope) {
                      setInlineBuilderDraft((prev) =>
                        prev
                          ? {
                              ...prev,
                              ...(patch.inner ? { coversInnerSize: patch.inner } : {}),
                              ...(patch.parent ? { coversParentSize: patch.parent } : {}),
                            }
                          : prev
                      );
                    }
                  };
                  return (
                    <OrbitCoversCornerControls
                      site={activeSite}
                      section={activeSectionForCovers}
                      layout={activeCoversLayout}
                      isOpen={coversDeckOpen}
                      onToggleOpen={() => setCoversDeckOpen((v) => !v)}
                      innerSize={innerSize}
                      parentSize={parentSize}
                      tracePosition={coversTracePosition}
                      traceStyle={coversTraceStyle}
                      diagramViewMode={diagramViewMode}
                      onChangeDiagramViewMode={handleChangeDiagramViewMode}
                      onChangeInnerSize={(inner) => updatePref({ inner })}
                      onChangeParentSize={(parent) => updatePref({ parent })}
                      onChangeTracePosition={(pos) => {
                        setCoversTracePosition(pos);
                        try {
                          localStorage.setItem('orbit777-covers-trace-pos', pos);
                        } catch {
                          // ignore
                        }
                      }}
                      onChangeTraceStyle={(nextStyle) => {
                        setCoversTraceStyle(nextStyle);
                        try {
                          localStorage.setItem('orbit777-covers-trace-style', nextStyle);
                        } catch {
                          // ignore
                        }
                      }}
                      onApplySidePreset={
                        activeCoversLayout
                          ? (presetId) => void handleApplyCoversSidePreset(activeScopeId, activeCoversLayout, presetId)
                          : undefined
                      }
                      onSelectSection={(targetId) => {
                        setFolderOverviewMode(false);
                        setSelectedPillKeys([targetId]);
                      }}
                      onSelectOverview={() => {
                        setFolderOverviewMode(false);
                        setSelectedPillKeys(builderOverviewPills(activeSite));
                      }}
                    />
                  );
                })()}
              </header>

              {inlineBuilderOpen && inlineBuilderDraft && (
                <InlineBuilderCard
                  scope={inlineBuilderScopeOverride || activeBuilderScope}
                  scopeLabel={activeBuilderScopeLabel}
                  entryType={activeSite.entryType || 'website'}
                  draft={inlineBuilderDraft}
                  saving={inlineBuilderSaving}
                  error={inlineBuilderError}
                  onChange={(updater) => setInlineBuilderDraft((prev) => (prev ? updater(prev) : prev))}
                  onSave={() => void handleSaveInlineBuilder()}
                  onClose={handleToggleInlineBuilder}
                />
              )}


              {/* Direct Inline Settings Bar when Edit Mode is Active (no folder/subfolder!) */}
              {isEditMode && (
                <div className="tvw-edit-meta-bar">
                  <div className="tvw-edit-meta-grid is-four-col">
                    <label className="tvw-inline-field">
                      <span>Nome Sito</span>
                      <input
                        value={activeSite.name}
                        onChange={(e) =>
                          updateActiveSite((s) => ({
                            ...s,
                            name: e.target.value,
                            short:
                              e.target.value.split(/[·→\-]/)[0].trim() ||
                              e.target.value,
                          }))
                        }
                      />
                    </label>
                    <label className="tvw-inline-field">
                      <span>URL</span>
                      <input
                        value={activeSite.url}
                        onChange={(e) =>
                          updateActiveSite((s) => ({ ...s, url: e.target.value }))
                        }
                      />
                    </label>
                    <label className="tvw-inline-field tvw-inline-field-cards">
                      <span>N° Card</span>
                      <input
                        type="number"
                        min={0}
                        max={24}
                        placeholder="es. 4"
                        value={activeSite.cardCount ?? ''}
                        onChange={(e) => handleUpdateSiteCardCount(e.target.value)}
                      />
                    </label>
                  </div>

                  {selectedHeaderSection && !isOverviewSelected && (() => {
                    const secDepth = getSectionDepth(selectedHeaderSection, activeSite.sections);
                    const levelLabel = getSectionLevelLabel(secDepth);
                    const childLabel = secDepth === 0 ? 'Card' : 'Card/Option';
                    const slotPrefix = secDepth >= 2 ? 'Option' : 'Card';
                    const parentSec = selectedHeaderSection.parentId
                      ? (activeSite.sections || []).find((s) => s.id === selectedHeaderSection.parentId)
                      : null;
                    const parentCardCount = normalizeCardCount(
                      parentSec ? parentSec.cardCount : activeSite.cardCount
                    );
                    const parentSlots = parentCardCount
                      ? getCardSlotsForParent(
                          activeSite.sections,
                          selectedHeaderSection.parentId || null,
                          parentCardCount
                        )
                      : [];
                    const descendants = getDescendantSections(selectedHeaderSection.id, activeSite.sections);
                    const maxDescendantOffset = descendants.reduce(
                      (max, d) =>
                        Math.max(
                          max,
                          getSectionDepth(d, activeSite.sections) - secDepth
                        ),
                      0
                    );
                    const descendantIds = new Set(descendants.map((d) => d.id));
                    const eligibleParents = (activeSite.sections || []).filter((s) => {
                      if (s.id === selectedHeaderSection.id || descendantIds.has(s.id)) return false;
                      const d = getSectionDepth(s, activeSite.sections);
                      return d + 1 + maxDescendantOffset <= 2;
                    });
                    return (
                      <div className="tvw-edit-folder-cards-row">
                        <label className="tvw-inline-field tvw-inline-field-folder-name">
                          <span>Nome {levelLabel}</span>
                          <input
                            type="text"
                            value={selectedHeaderSection.title}
                            placeholder={`Nome ${levelLabel.toLowerCase()}...`}
                            onChange={(e) => {
                              const nextTitle = e.target.value;
                              updateActiveSite((s) => ({
                                ...s,
                                sections: (s.sections || []).map((sec) =>
                                  sec.id === selectedHeaderSection.id
                                    ? { ...sec, title: nextTitle }
                                    : sec
                                ),
                              }));
                            }}
                          />
                        </label>
                        {eligibleParents.length > 0 && (
                          <label className="tvw-inline-field">
                            <span>Contenitore padre</span>
                            <select
                              value={selectedHeaderSection.parentId || ''}
                              onChange={(e) =>
                                handleMoveSectionParent(
                                  selectedHeaderSection.id,
                                  e.target.value || null
                                )
                              }
                            >
                              <option value="">Sezione principale</option>
                              {eligibleParents.map((pf) => {
                                const pfDepth = getSectionDepth(pf, activeSite.sections);
                                return (
                                  <option key={pf.id} value={pf.id}>
                                    {pfDepth === 1 ? `Card: ↳ ${pf.title}` : `Sezione: ${pf.title}`}
                                  </option>
                                );
                              })}
                            </select>
                          </label>
                        )}
                        {secDepth < 2 && (
                          <label className="tvw-inline-field tvw-inline-field-cards">
                            <span>{childLabel} in «{selectedHeaderSection.title}»</span>
                            <input
                              type="number"
                              min={0}
                              max={24}
                              placeholder="es. 4"
                              value={selectedHeaderSection.cardCount ?? ''}
                              onChange={(e) =>
                                handleUpdateSectionCardCount(selectedHeaderSection.id, e.target.value)
                              }
                            />
                          </label>
                        )}
                        {parentCardCount && (
                          <div className="tvw-inline-field is-grow">
                            <span>
                              Conferma «{selectedHeaderSection.title}» come una delle {parentCardCount}{' '}
                              {secDepth >= 2 ? 'Card/Option' : 'Card'} di «{parentSec ? parentSec.title : activeSite.name}»
                            </span>
                            <div className="tvw-edit-slot-pills" role="group" aria-label="Assegna slot">
                              <button
                                type="button"
                                className={`tvw-edit-slot-pill ${!selectedHeaderSection.cardSlot ? 'is-active' : ''}`}
                                onClick={() =>
                                  handleAssignSectionCardSlot(selectedHeaderSection.id, null)
                                }
                              >
                                Nessuna
                              </button>
                              {parentSlots.map(({ slot, section }) => {
                                const isCurrent = selectedHeaderSection.cardSlot === slot;
                                const occupiedByOther = section && section.id !== selectedHeaderSection.id;
                                return (
                                  <button
                                    key={slot}
                                    type="button"
                                    className={`tvw-edit-slot-pill ${isCurrent ? 'is-active is-confirmed' : ''} ${occupiedByOther ? 'is-occupied' : ''}`}
                                    onClick={() =>
                                      handleAssignSectionCardSlot(
                                        selectedHeaderSection.id,
                                        isCurrent ? null : slot
                                      )
                                    }
                                    title={
                                      occupiedByOther
                                        ? `Occupata da "${section.title}" — clicca per spostare qui`
                                        : `Conferma come ${slotPrefix} ${slot} di ${parentCardCount}`
                                    }
                                  >
                                    {isCurrent && <Check size={11} />}
                                    <span>{slotPrefix} {slot}</span>
                                    {occupiedByOther && (
                                      <span className="tvw-edit-slot-owner">· {section.title}</span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                        <div className="tvw-edit-folder-delete-wrap">
                          {confirmDeleteSectionId === selectedHeaderSection.id ? (
                            <>
                              <button
                                type="button"
                                className="tvw-btn-danger"
                                onClick={() => handleDeleteSection(selectedHeaderSection.id)}
                              >
                                <Trash2 size={13} />
                                <span>Conferma Elimina {levelLabel}</span>
                              </button>
                              <button
                                type="button"
                                className="tvw-btn-outline"
                                onClick={() => setConfirmDeleteSectionId(null)}
                              >
                                Annulla
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              className="tvw-btn-outline is-folder-delete"
                              title={`Elimina solo ${levelLabel} "${selectedHeaderSection.title}"`}
                              onClick={() => setConfirmDeleteSectionId(selectedHeaderSection.id)}
                            >
                              <Trash2 size={13} />
                              <span>Elimina {levelLabel}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  <div className="tvw-edit-meta-row2">
                    <label className="tvw-inline-field is-grow">
                      <span>Tag (separati da virgola)</span>
                      <input
                        value={tagsDraft}
                        onChange={(e) => setTagsDraft(e.target.value)}
                        onBlur={handleCommitTagsDraft}
                        placeholder="MCP, Voice AI, Multi-Asset..."
                      />
                    </label>
                    <div className="tvw-inline-field">
                      <span>Colore</span>
                      <div className="tvw-swatch-row">
                        {TRADING_COLOR_SWATCHES.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            className={`tvw-swatch ${
                              activeSite.color === hex ? 'is-selected' : ''
                            }`}
                            style={{ background: hex }}
                            onClick={() =>
                              updateActiveSite((s) => ({ ...s, color: hex }))
                            }
                            aria-label={`Colore ${hex}`}
                          />
                        ))}
                      </div>
                    </div>
                    {activeSite.aiBridge && (
                      <>
                        <label className="tvw-inline-field">
                          <span>Titolo Pannello AI / MCP</span>
                          <input
                            value={activeSite.aiBridge.connectedTo}
                            onChange={(e) =>
                              updateActiveSite((s) =>
                                s.aiBridge
                                  ? {
                                      ...s,
                                      aiBridge: {
                                        ...s.aiBridge,
                                        connectedTo: e.target.value,
                                      },
                                    }
                                  : s
                              )
                            }
                          />
                        </label>
                        <label className="tvw-inline-field">
                          <span>Badge AI / MCP (separati da virgola)</span>
                          <input
                            value={(activeSite.aiBridge.statusBadges || []).join(', ')}
                            onChange={(e) =>
                              updateActiveSite((s) =>
                                s.aiBridge
                                  ? {
                                      ...s,
                                      aiBridge: {
                                        ...s.aiBridge,
                                        statusBadges: e.target.value
                                          .split(',')
                                          .map((b) => b.trim())
                                          .filter(Boolean),
                                      },
                                    }
                                  : s
                              )
                            }
                            placeholder="es. Piano Pro, API Attiva, MCP Connesso"
                          />
                        </label>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* ── OVERVIEW UNICA (SCROLLABLE BODY) O VISTA TAG CLICCATA ── */}
              {selectedTagFilter ? (
                <div className="tvw-wb-pane tvw-tag-view-pane">
                  {renderSelectedTagView()}
                </div>
              ) : (
              <div className={`tvw-wb-pane is-overview ${overviewBuilderLayout && isOverviewSelected ? 'is-builder-layout' : ''}`}>
                  {/* Locked/Pinned cards from other Sections, Cards, or Card/Options stay visible on top */}
                  {renderLockedSectionCards()}

                  {/* Inline "+ Nuova Cartella / Sotto-cartella" Form */}
                  {showNewSectionBar && (
                    <form className="tvw-new-section-box" onSubmit={handleAddSection}>
                      <div className="tvw-new-section-row">
                        <input
                          required
                          type="text"
                          value={newSectionTitle}
                          onChange={(e) => setNewSectionTitle(e.target.value)}
                          placeholder={
                            newSectionParentId
                              ? 'Nome sotto-cartella (es. PINETS, TRADE RELAY) *'
                              : 'Nome cartella (es. GITHUB REPOSITORY, BOT) *'
                          }
                          autoFocus
                        />
                        <select
                          className="tvw-new-sec-parent-select"
                          value={newSectionParentId || ''}
                          onChange={(e) =>
                            setNewSectionParentId(e.target.value || null)
                          }
                          aria-label="Cartella padre"
                          title="Scegli se creare una cartella principale o una sotto-cartella"
                        >
                          <option value="">Cartella principale</option>
                          {(activeSite.sections || [])
                            .filter((s) => !s.parentId)
                            .map((p) => (
                              <option key={p.id} value={p.id}>
                                Dentro: {p.title}
                              </option>
                            ))}
                        </select>
                        <input
                          type="text"
                          value={newSectionDesc}
                          onChange={(e) => setNewSectionDesc(e.target.value)}
                          placeholder="Cosa contiene / cosa ci puoi fare (opzionale)..."
                        />
                        <div className="tvw-swatch-row">
                          {TRADING_COLOR_SWATCHES.slice(0, 6).map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              className={`tvw-swatch ${
                                newSectionColor === hex ? 'is-selected' : ''
                              }`}
                              style={{ background: hex }}
                              onClick={() => setNewSectionColor(hex)}
                              aria-label={`Colore sezione ${hex}`}
                            />
                          ))}
                        </div>
                        <button type="submit" className="tvw-btn-accent-solid">
                          <Check size={13} /> Crea
                        </button>
                        <button
                          type="button"
                          className="tvw-icon-btn"
                          onClick={() => {
                            setShowNewSectionBar(false);
                            setNewSectionParentId(null);
                          }}
                          aria-label="Chiudi"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    </form>
                  )}

                  {/* INDEPENDENT FLOATING COVER CARDS DECK (inside the 24-col Overview Builder Grid) */}
                  {isOverviewSelected && renderCoversFloatingDeckInGrid(null, overviewBuilderLayout)}

                  {/* VISIBLE OVERVIEW DESCRIPTION BANNER */}
                  {isOverviewSelected && (activeSite.howShort?.trim() || isEditMode || editingDescScope === 'overview') && (
                    <div className={`tvw-entity-desc-banner ${!activeSite.howShort?.trim() ? 'is-empty' : ''}`}>
                      <div className="tvw-entity-desc-content">
                        <span className="tvw-entity-desc-label">Descrizione · {activeSite.name}</span>
                        {isEditMode || editingDescScope === 'overview' ? (
                          <textarea
                            className="tvw-entity-desc-input"
                            rows={2}
                            value={activeSite.howShort || ''}
                            onChange={(e) => handleUpdateEntityDescription('overview', e.target.value)}
                            onBlur={() => setEditingDescScope(null)}
                            placeholder="Descrivi a cosa serve questo Project / Website..."
                            autoFocus={editingDescScope === 'overview'}
                          />
                        ) : (
                          <p
                            className="tvw-entity-desc-text"
                            onDoubleClick={() => setEditingDescScope('overview')}
                          >
                            {activeSite.howShort}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        className="tvw-inline-edit-trigger"
                        onClick={() =>
                          setEditingDescScope(editingDescScope === 'overview' ? null : 'overview')
                        }
                        title="Modifica descrizione"
                      >
                        <Edit3 size={12} /> {editingDescScope === 'overview' ? 'Fine' : 'Modifica'}
                      </button>
                    </div>
                  )}

                  {/* BUILDER-CONNECTED BLUEPRINT OPTION CARDS (Overview: Tutto & Card Opzione) */}
                  {isOverviewSelected && (diagramViewMode === 'split' || diagramViewMode === 'options') && (
                    <OrbitBlueprintOptionCards
                      site={activeSite}
                      section={null}
                      layout={overviewBuilderLayout}
                      selectedResourceKey={selectedDiagramResourceKey}
                      onSelectResourceKey={setSelectedDiagramResourceKey}
                      getCardStyle={(id) => builderCardStyle(overviewBuilderLayout, id)}
                      getListCols={(id) => builderCardListCols(overviewBuilderLayout, id)}
                      onMutateSite={updateActiveSite}
                    />
                  )}

                  {/* OVERVIEW FUNZIONAMENTO CARD (Multiple Funzionamenti: Site-level + Aggregated Folders/Subfolders) */}
                  {((isOverviewSelected && diagramViewMode !== 'split' && diagramViewMode !== 'options') || isCardLocked('overview', 'funzionamento')) && (() => {
                    const isPinnedOverview = !isOverviewSelected;
                    const siteItems = getWorkingsItems(activeSite.workings);
                    const folderWorkingsList = (activeSite.sections || [])
                      .map((s) => ({ sec: s, items: getWorkingsItems(s.workings) }))
                      .filter((g) => g.items.length > 0);
                    const totalOverviewItems =
                      siteItems.length +
                      folderWorkingsList.reduce((acc, g) => acc + g.items.length, 0);
                    const isAddingOverviewItem = addingWorkingsItemScope === 'overview';
                    return (
                      <section
                        className={`tvw-sec-card tvw-sec-folder ${overviewWorkingsOpen ? 'is-open' : ''} ${isCardLocked('overview', 'funzionamento') ? 'tvw-is-locked-card' : ''} ${isPinnedOverview ? 'tvw-is-pinned-card' : ''}`}
                        data-builder-card="funzionamento"
                        data-list-cols={builderCardListCols(overviewBuilderLayout, 'funzionamento') > 1 ? String(builderCardListCols(overviewBuilderLayout, 'funzionamento')) : undefined}
                        style={isPinnedOverview ? undefined : builderCardStyle(overviewBuilderLayout, 'funzionamento')}
                        aria-label="Funzionamento e sorgenti"
                      >
                        <div className="tvw-sec-head tvw-sec-folder-head">
                          <div className="tvw-sec-head-left">
                            <button
                              type="button"
                              className="tvw-section-collapse-title"
                              aria-expanded={overviewWorkingsOpen}
                              onClick={() => setOverviewWorkingsOpen((v) => !v)}
                            >
                              {overviewWorkingsOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                              <span className="orb-builder-card-icon"><Cpu size={15} /></span>
                              <strong>Funzionamento</strong>
                              <span className="tvw-sec-pill-cnt">{totalOverviewItems}</span>
                            </button>
                            {isPinnedOverview &&
                              renderPinnedOriginPill('overview', activeSite.entryType === 'project' ? 'Project' : 'Website', activeSite.color, getCardLockMode('overview', 'funzionamento'))}
                          </div>
                          <div className="tvw-step-row-actions">
                            <button
                              type="button"
                              className="tvw-inline-edit-trigger"
                              onClick={() => {
                                setOverviewWorkingsOpen(true);
                                setAddingWorkingsItemScope(isAddingOverviewItem ? null : 'overview');
                                setNewWorkingsTitle('');
                                setNewWorkingsDetail('');
                              }}
                            >
                              <Plus size={12} /> Funzionamento
                            </button>
                            {renderCardLockButton('overview', 'funzionamento', activeSite.entryType === 'project' ? 'Project' : 'Website')}
                          </div>
                        </div>

                        {overviewWorkingsOpen && (
                          <div className="tvw-workings-body">
                            {isAddingOverviewItem && renderAddWorkingsItemForm('overview')}

                            {siteItems.length > 0 && (
                              <div className="tvw-workings-sources-list">
                                {siteItems.map((wItem, idx) =>
                                  renderWorkingsItemCard('overview', wItem, idx, true)
                                )}
                              </div>
                            )}

                            {folderWorkingsList.map(({ sec, items }) => (
                              <div key={sec.id} className="tvw-workings-sources-list">
                                {items.map((wItem, idx) => (
                                  <div
                                    key={`${sec.id}-${wItem.id}`}
                                    className="tvw-workings-grid-cell"
                                    style={{ '--folder-tab-accent': sec.color || '#a3e635' } as React.CSSProperties}
                                  >
                                    {renderOverviewFolderTags(sec)}
                                    {renderWorkingsItemCard(sec.id, wItem, idx, true)}
                                  </div>
                                ))}
                              </div>
                            ))}

                            {siteItems.length === 0 &&
                              folderWorkingsList.length === 0 &&
                              !isAddingOverviewItem && (
                                <div className="tvw-empty-inline">
                                  Nessun funzionamento ancora — clicca{' '}
                                  <button
                                    type="button"
                                    className="tvw-link-inline-btn"
                                    onClick={() => setAddingWorkingsItemScope('overview')}
                                  >
                                    + Funzionamento
                                  </button>{' '}
                                  per aggiungerne uno o più.
                                </div>
                              )}
                          </div>
                        )}
                      </section>
                    );
                  })()}

                  {/* 2 · OVERVIEW DEFAULT: NOTE & PROMEMORIA (+ AI / MCP sotto) */}
                  {((isOverviewSelected && diagramViewMode !== 'split' && diagramViewMode !== 'options') || isCardLocked('overview', 'notes')) && (
                    <div className={`tvw-ov-notes-block ${isCardLocked('overview', 'notes') ? 'tvw-is-locked-card' : ''} ${!isOverviewSelected ? 'tvw-is-pinned-card' : ''}`} data-builder-card="notes" data-list-cols={builderCardListCols(overviewBuilderLayout, 'notes') > 1 ? String(builderCardListCols(overviewBuilderLayout, 'notes')) : undefined} style={!isOverviewSelected ? undefined : builderCardStyle(overviewBuilderLayout, 'notes')}>
                      <section className="tvw-ni-col is-notes" aria-label="Note e promemoria">
                        <div className="tvw-section-head">
                          <div className="tvw-card-head-title-group">
                            <button
                              type="button"
                              className="tvw-section-collapse-title"
                              aria-expanded={ovNotesOpen}
                              onClick={() => setOvNotesOpen((v) => !v)}
                            >
                              {ovNotesOpen ? (
                                <ChevronDown size={14} />
                              ) : (
                                <ChevronRight size={14} />
                              )}
                              <span className="tvw-ov-section-title">
                                <span className="orb-builder-card-icon"><StickyNote size={15} /></span> Note
                              </span>
                            </button>
                            {!isOverviewSelected &&
                              renderPinnedOriginPill('overview', activeSite.entryType === 'project' ? 'Project' : 'Website', activeSite.color, getCardLockMode('overview', 'notes'))}
                          </div>
                          <div className="tvw-step-row-actions">
                            <button
                              type="button"
                              className="tvw-inline-edit-trigger"
                              onClick={() => {
                                setOvNotesOpen(true);
                                setShowAddNote((v) => !v);
                              }}
                            >
                              <Plus size={12} /> Aggiungi Nota
                            </button>
                            {renderCardLockButton('overview', 'notes', activeSite.entryType === 'project' ? 'Project' : 'Website')}
                          </div>
                        </div>

                        {ovNotesOpen && (
                          <>
                            {showAddNote && (
                              <form
                                className="tvw-companion-add-box"
                                onSubmit={handleAddNote}
                              >
                                <div className="tvw-ov-note-add">
                                  <input
                                    type="text"
                                    className={`tvw-ov-label-input is-tone-${newNoteTone}`}
                                    value={newNoteLabel}
                                    onChange={(e) => setNewNoteLabel(e.target.value)}
                                    placeholder="Oggi / OCCHIO..."
                                    title="Scritta principale a sinistra (es. Oggi, OCCHIO, SETUP, IDEA)"
                                  />
                                  <div
                                    className="tvw-note-tone-dots"
                                    role="group"
                                    aria-label="Colore etichetta nota"
                                  >
                                    {(
                                      [
                                        { id: 'default', hex: '#cbd5e1', title: 'Standard' },
                                        { id: 'rose', hex: '#fb7185', title: 'Rosso (OCCHIO)' },
                                        { id: 'gold', hex: '#fde047', title: 'Giallo (IDEA)' },
                                        { id: 'cyan', hex: '#38bdf8', title: 'Ciano (INFO)' },
                                        { id: 'accent', hex: '#a3ff12', title: 'Verde (SETUP)' },
                                      ] as const
                                    ).map((t) => (
                                      <button
                                        key={t.id}
                                        type="button"
                                        className={`tvw-tone-dot ${
                                          newNoteTone === t.id ? 'is-selected' : ''
                                        }`}
                                        style={{ background: t.hex }}
                                        title={t.title}
                                        onClick={() => setNewNoteTone(t.id)}
                                      />
                                    ))}
                                  </div>
                                  {(activeSite.sections || []).length > 0 && (
                                    <select
                                      className="tvw-note-sec-select"
                                      value={newNoteSectionId}
                                      onChange={(e) => setNewNoteSectionId(e.target.value)}
                                      title="Tag sezione a cui si riferisce la nota (opzionale)"
                                      aria-label="Sezione di riferimento"
                                    >
                                      <option value="">Sezione (opz.)</option>
                                      {(activeSite.sections || []).map((sec) => (
                                        <option key={sec.id} value={sec.id}>
                                          ● {sec.title}
                                        </option>
                                      ))}
                                    </select>
                                  )}
                                  <input
                                    type="text"
                                    className="tvw-ov-text-input"
                                    value={newNoteText}
                                    onChange={(e) => setNewNoteText(e.target.value)}
                                    placeholder="Scrivi una nota rapida e premi Invio..."
                                    autoFocus
                                  />
                                  {renderCompactItemTagPicker(
                                    newNoteTag,
                                    newNoteTagColor,
                                    setNewNoteTag,
                                    setNewNoteTagColor,
                                    'Tag della nota'
                                  )}
                                  <button type="submit" className="tvw-btn-outline">
                                    <Check size={13} /> Salva
                                  </button>
                                  <button
                                    type="button"
                                    className="tvw-icon-btn"
                                    onClick={() => setShowAddNote(false)}
                                    aria-label="Chiudi"
                                  >
                                    <X size={13} />
                                  </button>
                                </div>
                              </form>
                            )}

                            <div className="tvw-ov-notes-list">
                              {(activeSite.notes || []).length === 0 &&
                                activeSite.ourRule.trim().length === 0 &&
                                !showAddNote && (
                                  <div className="tvw-sec-empty">
                                    Nessuna nota ancora — clicca <strong>+ Aggiungi Nota</strong> per iniziare.
                                  </div>
                                )}
                              {(activeSite.notes || []).map((note) => {
                                const tone =
                                  note.tone ||
                                  (/^(occhio|attenzione|rischio|warning|stop)/i.test(
                                    note.dateLabel
                                  )
                                    ? 'rose'
                                    : 'default');
                                const linkedSec = note.sectionId
                                  ? (activeSite.sections || []).find(
                                      (sec) => sec.id === note.sectionId
                                    )
                                  : undefined;
                                return (
                                  <div key={note.id} className="tvw-ov-note-row">
                                    {isEditMode ? (
                                      <input
                                        type="text"
                                        className={`tvw-ov-label-edit is-tone-${tone}`}
                                        value={note.dateLabel}
                                        onChange={(e) =>
                                          handleEditNote(
                                            note.id,
                                            'dateLabel',
                                            e.target.value
                                          )
                                        }
                                        placeholder="Etichetta"
                                      />
                                    ) : (
                                      <span
                                        className={`tvw-ov-note-date is-tone-${tone}`}
                                        onDoubleClick={() => setIsEditMode(true)}
                                      >
                                        {note.dateLabel}
                                      </span>
                                    )}

                                    {isEditMode && (activeSite.sections || []).length > 0 ? (
                                      <select
                                        className="tvw-note-sec-select is-row"
                                        value={note.sectionId || ''}
                                        onChange={(e) =>
                                          handleEditNote(
                                            note.id,
                                            'sectionId',
                                            e.target.value
                                          )
                                        }
                                        aria-label="Tag sezione nota"
                                      >
                                        <option value="">Nessuna sez.</option>
                                        {(activeSite.sections || []).map((sec) => (
                                          <option key={sec.id} value={sec.id}>
                                            ● {sec.title}
                                          </option>
                                        ))}
                                      </select>
                                    ) : (
                                      linkedSec && (
                                        <button
                                          type="button"
                                          className={`tvw-note-sec-tag ${linkedSec.parentId ? 'is-subfolder-tag' : ''}`}
                                          style={{ '--folder-tag-accent': linkedSec.color } as React.CSSProperties}
                                          title={`Vai alla sezione ${linkedSec.title}`}
                                          onClick={() =>
                                            handleJumpToSection(linkedSec.id)
                                          }
                                        >
                                          <span
                                            className="tvw-note-sec-dot"
                                            style={{ background: linkedSec.color }}
                                          />
                                          <span>{linkedSec.title}</span>
                                        </button>
                                      )
                                    )}

                                    {note.tag && (
                                      <button
                                        type="button"
                                        className={`tvw-child-origin-tag tvw-task-tag is-clickable ${selectedTagFilter?.toLocaleLowerCase() === note.tag.trim().toLocaleLowerCase() ? 'is-active-filter' : ''}`}
                                        style={{ '--child-accent': taskTagColor(note.tagColor || projectTaskTags.find((t) => t.name.toLocaleLowerCase() === note.tag?.toLocaleLowerCase())?.color) } as React.CSSProperties}
                                        title={`Mostra tutto quello taggato con "${note.tag}"`}
                                        onClick={() => handleToggleTagFilter(note.tag!)}
                                      >
                                        <span className="tvw-child-origin-dot" />
                                        {note.tag}
                                      </button>
                                    )}

                                    {isEditMode ? (
                                      <input
                                        type="text"
                                        className="tvw-direct-input"
                                        value={note.text}
                                        onChange={(e) =>
                                          handleEditNote(note.id, 'text', e.target.value)
                                        }
                                      />
                                    ) : (
                                      <span
                                        className={`tvw-ov-note-text ${
                                          tone === 'rose' ? 'is-occhio-text' : ''
                                        }`}
                                        onDoubleClick={() => setIsEditMode(true)}
                                      >
                                        {note.text}
                                      </span>
                                    )}
                                    <button
                                      type="button"
                                      className="tvw-row-del-btn"
                                      title="Elimina nota"
                                      onClick={() => handleDeleteNote(note.id)}
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </div>
                                );
                              })}

                              {activeSite.ourRule.trim().length > 0 && (
                                <div className="tvw-ov-note-row is-caution">
                                  <span className="tvw-ov-note-date is-occhio">OCCHIO</span>
                                  {isEditMode ? (
                                    <input
                                      type="text"
                                      className="tvw-direct-input"
                                      value={activeSite.ourRule}
                                      onChange={(e) =>
                                        updateActiveSite((s) => ({
                                          ...s,
                                          ourRule: e.target.value,
                                        }))
                                      }
                                    />
                                  ) : (
                                    <span
                                      className="tvw-ov-note-text is-occhio-text"
                                      onDoubleClick={() => setIsEditMode(true)}
                                    >
                                      {activeSite.ourRule}
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    className="tvw-row-del-btn"
                                    title="Elimina OCCHIO"
                                    onClick={() =>
                                      updateActiveSite(
                                        (s) => ({ ...s, ourRule: '' }),
                                        'OCCHIO eliminato'
                                      )
                                    }
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              )}
                            </div>
                          </>
                        )}
                      </section>
                    </div>
                  )}

                  {((isOverviewSelected && diagramViewMode !== 'split' && diagramViewMode !== 'options') || isCardLocked('overview', 'tasks')) && (
                    <section className={`tvw-sec-card tvw-sec-folder ${overviewTasksOpen ? 'is-open' : ''} ${isCardLocked('overview', 'tasks') ? 'tvw-is-locked-card' : ''} ${!isOverviewSelected ? 'tvw-is-pinned-card' : ''}`} data-builder-card="tasks" data-list-cols={builderCardListCols(overviewBuilderLayout, 'tasks') > 1 ? String(builderCardListCols(overviewBuilderLayout, 'tasks')) : undefined} style={!isOverviewSelected ? undefined : builderCardStyle(overviewBuilderLayout, 'tasks')} aria-label="Tasks del website o project">
                      <div className="tvw-sec-head tvw-sec-folder-head">
                        <div className="tvw-sec-head-left">
                          <button type="button" className="tvw-section-collapse-title"
                            aria-expanded={overviewTasksOpen}
                            onClick={() => setOverviewTasksOpen((v) => !v)}>
                            {overviewTasksOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            <span className="orb-builder-card-icon"><Check size={15} /></span><strong>Tasks</strong>
                          </button>
                          {!isOverviewSelected &&
                            renderPinnedOriginPill('overview', activeSite.entryType === 'project' ? 'Project' : 'Website', activeSite.color, getCardLockMode('overview', 'tasks'))}
                        </div>
                        {overviewTasksOpen && <div className="tvw-filter-pills" role="group" aria-label="Filtra task">
                          {([['in-corso', 'In corso'], ['fatte', 'Fatte'], ['tutte', 'Tutte']] as const).map(([value, label]) => (
                            <button key={value} type="button"
                              className={`tvw-filter-pill ${overviewTaskFilter === value ? 'is-active' : ''}`}
                              aria-pressed={overviewTaskFilter === value}
                              onClick={() => setOverviewTaskFilter(value)}>{label}</button>
                          ))}
                        </div>}
                        <div className="tvw-step-row-actions">
                          <button type="button" className="tvw-sec-act-btn is-sm tvw-overview-add-task-toggle" aria-expanded={overviewTaskAdding} onClick={() => { setOverviewTasksOpen(true); setOverviewTaskAdding((open) => !open); }}><Plus size={12} /> Crea task</button>
                          {renderCardLockButton('overview', 'tasks', activeSite.entryType === 'project' ? 'Project' : 'Website')}
                        </div>
                      </div>
                      {overviewTasksOpen && <div className="tvw-sec-body">
                        {overviewTaskAdding && <form className="tvw-quick-bar" onSubmit={(e) => {
                            if (overviewTaskSectionId === '__general__' || !activeSite.sections?.length) {
                              e.preventDefault();
                              const text = newTaskText.trim();
                              if (!text) return;
                              updateActiveSite((site) => ({ ...site, generalTasks: [...(site.generalTasks || []), {
                                id: `task-${Date.now()}`, text, ...(newTaskTag.trim() ? { tag: newTaskTag.trim(), tagColor: newTaskTagColor } : {}), done: false, substeps: [], images: [], websites: [],
                              }] , taskTags: newTaskTag.trim() ? saveTaskTag(site, newTaskTag, newTaskTagColor).taskTags : site.taskTags }), 'Task generale aggiunta');
                              setNewTaskText('');
                              setNewTaskTag('');
                              setNewTaskTagColor('#A3FF12');
                              setOverviewTaskAdding(false);
                            } else if (activeSite.sections?.length) {
                              const sectionId = activeSite.sections.some((sec) => sec.id === overviewTaskSectionId)
                                ? overviewTaskSectionId : activeSite.sections[0].id;
                              handleAddTask(e, sectionId);
                              setOverviewTaskAdding(false);
                            }
                          }}>
                            <select value={overviewTaskSectionId || (activeSite.sections.length ? '' : '__general__')} onChange={(e) => setOverviewTaskSectionId(e.target.value)} aria-label="Cartella del task">
                              {!!activeSite.sections.length && <option value="">{activeSite.sections[0].title}</option>}
                              {activeSite.sections.slice(1).map((sec) => <option key={sec.id} value={sec.id}>{sec.title}</option>)}
                              <option value="__general__">{activeSite.entryType === 'project' ? 'Project' : 'Website'}</option>
                            </select>
                            <input required type="text" className="tvw-overview-task-group-input" value={newTaskText} onChange={(e) => setNewTaskText(e.target.value)} placeholder="Nome del nuovo task..." />
                            {renderNewTaskTag()}
                            <button type="submit" className="tvw-btn-accent-solid"><Plus size={13} /> Crea task</button>
                          </form>}
                        {(() => {
                          const visibleTasks = (activeSite.generalTasks || []).filter((task) => overviewTaskFilter === 'tutte' || (overviewTaskFilter === 'fatte' ? task.done : !task.done));
                          const generalSecStub: TradingSectionItem = {
                            id: GENERAL_SECTION_ID,
                            title: activeSite.entryType === 'project' ? 'Project' : 'Website',
                            color: activeSite.color || '#A3FF12',
                            tasks: activeSite.generalTasks || [],
                            howTos: activeSite.overviewHowTos || [],
                            images: [],
                            websites: [],
                          };
                          const overviewHowToIdSet = new Set((activeSite.overviewHowTos || []).map((h) => h.id));
                          return visibleTasks.length > 0 && <div className="tvw-sec-tasks-list tvw-overview-task-group">
                            {visibleTasks.map((task) =>
                              renderTaskCardContent(
                                generalSecStub,
                                task,
                                activeSite.overviewHowTos || [],
                                overviewHowToIdSet,
                                <span className="tvw-general-pill-badge">{activeSite.entryType === 'project' ? 'Project' : 'Website'}</span>
                              )
                            )}
                          </div>;
                        })()}
                        {(activeSite.sections || []).map((sec) => {
                          const visibleTasks = (sec.tasks || []).filter((task) =>
                            overviewTaskFilter === 'tutte' || (overviewTaskFilter === 'fatte' ? task.done : !task.done));
                          return visibleTasks.length > 0 && (
                          <div key={sec.id} className="tvw-sec-tasks-list tvw-overview-task-group">
                            {visibleTasks.map((task) =>
                              renderSectionTaskCard(sec, task, renderOverviewFolderTagChips(sec))
                            )}
                          </div>
                          );
                        })}
                      </div>}
                    </section>
                  )}

                  {((isOverviewSelected && diagramViewMode !== 'split' && diagramViewMode !== 'options') || isCardLocked('overview', 'howto')) && (
                    <section className={`tvw-sec-card tvw-sec-folder ${overviewHowToOpen ? 'is-open' : ''} ${isCardLocked('overview', 'howto') ? 'tvw-is-locked-card' : ''} ${!isOverviewSelected ? 'tvw-is-pinned-card' : ''}`} data-builder-card="howto" data-list-cols={builderCardListCols(overviewBuilderLayout, 'howto') > 1 ? String(builderCardListCols(overviewBuilderLayout, 'howto')) : undefined} style={!isOverviewSelected ? undefined : builderCardStyle(overviewBuilderLayout, 'howto')} aria-label="Come usarlo di cartelle e sotto-cartelle">
                      <div className="tvw-sec-head tvw-sec-folder-head">
                        <div className="tvw-card-head-title-group">
                          <button type="button" className="tvw-section-collapse-title"
                            aria-expanded={overviewHowToOpen} onClick={() => setOverviewHowToOpen((v) => !v)}>
                            {overviewHowToOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            <span className="orb-builder-card-icon"><Zap size={15} /></span><strong>Come usarlo</strong>
                          </button>
                          {!isOverviewSelected &&
                            renderPinnedOriginPill('overview', activeSite.entryType === 'project' ? 'Project' : 'Website', activeSite.color, getCardLockMode('overview', 'howto'))}
                        </div>
                        <div className="tvw-step-row-actions">
                          {duplicateHowToExtraCount > 0 && (
                            <button
                              type="button"
                              className="tvw-merge-dups-btn"
                              title="Unisci automaticamente i Come usarlo duplicati in una sola card condivisa con step comuni e specifici per sezione"
                              onClick={handleMergeDuplicateHowTos}
                            >
                              <Layers size={12} /> Unisci duplicati ({duplicateHowToExtraCount})
                            </button>
                          )}
                          <button type="button" className="tvw-sec-act-btn is-sm" onClick={() => {
                            setOverviewHowToOpen(true);
                            setOverviewHowToAdding((v) => !v);
                          }}><Plus size={12} /> Aggiungi Come usarlo</button>
                          {renderCardLockButton('overview', 'howto', activeSite.entryType === 'project' ? 'Project' : 'Website')}
                        </div>
                      </div>
                      {overviewHowToOpen && <div className="tvw-sec-body tvw-overview-howto-body">
                        {overviewHowToAdding && (
                          <form className="tvw-companion-add-box tvw-overview-howto-form" onSubmit={handleAddOverviewHowTo}>
                            <div className="tvw-howto-add-grid is-with-sec">
                            <input required value={newHowToTitle} onChange={(e) => setNewHowToTitle(e.target.value)} placeholder="Cosa fare (titolo) *" />
                            <input value={newHowToCommand} onChange={(e) => setNewHowToCommand(e.target.value)} placeholder="Comando (opzionale)" />
                            <input value={newHowToDetail} onChange={(e) => setNewHowToDetail(e.target.value)} placeholder="Note / descrizione (opzionale)" />
                            {renderCompactItemTagPicker(
                              newHowToTag,
                              newHowToTagColor,
                              setNewHowToTag,
                              setNewHowToTagColor,
                              'Tag del Come usarlo'
                            )}
                            <div className="tvw-howto-form-btns">
                              <button type="submit" className="tvw-btn-outline"><Check size={12} /> Salva</button>
                              <button type="button" className="tvw-icon-btn" aria-label="Annulla" onClick={() => { setOverviewHowToAdding(false); setOverviewHowToTargetIds([]); }}><X size={13} /></button>
                            </div>
                            </div>
                            {renderMultiSectionLinker(
                              overviewHowToTargetIds,
                              (sid) =>
                                setOverviewHowToTargetIds((prev) =>
                                  prev.includes(sid) ? prev.filter((id) => id !== sid) : [...prev, sid]
                                ),
                              'Collega a una o più Sezioni / Card / Option (vuoto = Overview)'
                            )}
                          </form>
                        )}
                        {allSiteHowToRecords.length > 0 && (
                          <div className="tvw-overview-howto-group">
                            {allSiteHowToRecords.map(({ item, ownerScopeId, linkedSectionIds }) => {
                              const steps = item.steps || [];
                              const howToKey = `${ownerScopeId}::${item.id}`;
                              const linkedSecObjects = linkedSectionIds
                                .map((id) => (activeSite.sections || []).find((s) => s.id === id))
                                .filter((s): s is TradingSectionItem => Boolean(s));
                              const primarySecStub =
                                linkedSecObjects[0] || {
                                  id: '__overview__',
                                  title: 'Website / Overview',
                                  color: activeSite.color,
                                };
                              const howToTasks = allSiteTasks.filter((task) => task.howToId === item.id);
                              const isAddingOverviewStep = addingStepForHowToKey === howToKey;
                              const isAddingOverviewTask = addingTaskForHowToKey === howToKey;
                              const isLinkingOverviewHowTo = linkingHowToKey === howToKey;
                              const expanded = isHowToExpanded(item, howToTasks.length) || isAddingOverviewStep || isAddingOverviewTask;
                              const itemDone = isHowToItemDone(item, howToTasks);
                              const overviewHowToTabAccent = item.tag
                                ? taskTagColor(
                                    item.tagColor ||
                                      projectTaskTags.find(
                                        (t) =>
                                          t.name.toLocaleLowerCase() ===
                                          item.tag?.toLocaleLowerCase()
                                      )?.color
                                  )
                                : primarySecStub.color || '#a3e635';
                              return (
                                <div
                                  key={howToKey}
                                  className="tvw-howto-grid-cell"
                                  style={{ '--folder-tab-accent': overviewHowToTabAccent } as React.CSSProperties}
                                >
                                <div className="tvw-task-tag-line">
                                  {linkedSecObjects.length > 0 ? (
                                    linkedSecObjects.map((linkedSec) => (
                                      <button
                                        key={linkedSec.id}
                                        type="button"
                                        className="tvw-child-origin-tag is-subfolder-tag"
                                        style={{ '--child-accent': linkedSec.color || '#a3e635' } as React.CSSProperties}
                                        onClick={() => handleSelectLeftNode(activeSite.id, linkedSec.id)}
                                        title={`Apri ${linkedSec.title}`}
                                      >
                                        <span className="tvw-child-origin-dot" />
                                        {linkedSec.title}
                                      </button>
                                    ))
                                  ) : (
                                    renderOverviewFolderTagChips({
                                      id: '__overview__',
                                      title: 'Website / Overview',
                                      color: activeSite.color,
                                    })
                                  )}
                                  {item.tag && (
                                    <button
                                      type="button"
                                      className={`tvw-child-origin-tag tvw-task-tag is-clickable ${selectedTagFilter?.toLocaleLowerCase() === item.tag.trim().toLocaleLowerCase() ? 'is-active-filter' : ''}`}
                                      style={{ '--child-accent': taskTagColor(item.tagColor || projectTaskTags.find((t) => t.name.toLocaleLowerCase() === item.tag?.toLocaleLowerCase())?.color) } as React.CSSProperties}
                                      title={`Mostra tutto quello taggato con "${item.tag}"`}
                                      onClick={(e) => { e.stopPropagation(); handleToggleTagFilter(item.tag!); }}
                                    >
                                      <span className="tvw-child-origin-dot" />
                                      {item.tag}
                                    </button>
                                  )}
                                </div>
                                <div className={`tvw-howto-card has-steps ${itemDone ? 'is-done' : ''}`}>
                                  <div className="tvw-howto-row">
                                    <button
                                      type="button"
                                      className="tvw-checkbox-btn"
                                      aria-label={itemDone ? 'Segna da fare' : 'Segna completato'}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleToggleHowToDone(ownerScopeId, item.id, itemDone);
                                      }}
                                    >
                                      <span className={`tvw-checkbox ${itemDone ? 'is-checked' : ''}`}>
                                        {itemDone && <Check size={13} strokeWidth={3} />}
                                      </span>
                                    </button>
                                    {isEditMode ? <div className="tvw-howto-edit-row">
                                      <input className="tvw-direct-input" value={item.title} onChange={(e) => handleEditHowTo(ownerScopeId, item.id, 'title', e.target.value)} aria-label="Titolo Come usarlo" />
                                      <input className="tvw-direct-input" value={item.command || ''} onChange={(e) => handleEditHowTo(ownerScopeId, item.id, 'command', e.target.value)} aria-label="Comando Come usarlo" placeholder="Comando" />
                                      <input className="tvw-direct-input" value={item.detail || ''} onChange={(e) => handleEditHowTo(ownerScopeId, item.id, 'detail', e.target.value)} aria-label="Note Come usarlo" placeholder="Note" />
                                    </div> : <div className="tvw-howto-content" onClick={() => setExpandedHowToIds((prev) => ({ ...prev, [item.id]: !expanded }))} onDoubleClick={() => setIsEditMode(true)}>
                                      <span className="tvw-howto-title">{item.title}</span>
                                      {item.command && <button type="button" className="tvw-howto-cmd" title="Copia comando"
                                        onClick={(e) => { e.stopPropagation(); handleCopyHowTo(item); }}><code>{item.command}</code></button>}
                                      {item.detail && <span className="tvw-howto-detail">{item.detail}</span>}
                                    </div>}
                                    <div className="tvw-howto-actions">
                                      <button
                                        type="button"
                                        className={`tvw-sec-act-btn is-sm ${isLinkingOverviewHowTo ? 'is-open' : ''}`}
                                        title="Collega questo Come usarlo a più Sezioni, Card o Option"
                                        onClick={() => setLinkingHowToKey(isLinkingOverviewHowTo ? null : howToKey)}
                                      >
                                        <Link2 size={11} />
                                        {linkedSectionIds.length > 1 && <span>{linkedSectionIds.length}</span>}
                                      </button>
                                      <button type="button" className="tvw-sec-act-btn is-sm" onClick={() => {
                                        setExpandedHowToIds((prev) => ({ ...prev, [item.id]: true }));
                                        setAddingTaskForHowToKey(isAddingOverviewTask ? null : howToKey);
                                        setNewHowToTaskText('');
                                      }}><Plus size={11} /> Task</button>
                                      <button type="button" className="tvw-sec-act-btn is-sm" onClick={() => {
                                        setExpandedHowToIds((prev) => ({ ...prev, [item.id]: true }));
                                        setAddingStepForHowToKey(isAddingOverviewStep ? null : howToKey);
                                        setNewHowToStepText('');
                                        setNewHowToStepCmd('');
                                        setNewHowToStepSectionId('');
                                      }}><Plus size={11} /> Step</button>
                                      <button type="button" className={`tvw-ai-copy-btn ${copiedHowToId === item.id ? 'is-copied' : ''}`}
                                        title="Copia comando o sequenza" onClick={() => handleCopyHowTo(item)}>
                                        {copiedHowToId === item.id ? <Check size={11} /> : <Copy size={11} />}
                                        <span>{copiedHowToId === item.id ? 'Copiato' : 'Copia'}</span>
                                      </button>
                                      <button type="button" className="tvw-row-del-btn" title="Elimina Come usarlo"
                                        onClick={() => handleDeleteHowTo(ownerScopeId, item.id)}>
                                        <Trash2 size={12} />
                                      </button>
                                      <button
                                        type="button"
                                        className={`tvw-task-folder-toggle ${(steps.length > 0 || howToTasks.length > 0 || isAddingOverviewStep || isAddingOverviewTask) && expanded ? 'is-open' : ''}`}
                                        aria-expanded={(steps.length > 0 || howToTasks.length > 0 || isAddingOverviewStep || isAddingOverviewTask) ? expanded : false}
                                        aria-label={expanded ? 'Chiudi passaggi' : 'Espandi passaggi'}
                                        title={expanded ? 'Chiudi passaggi' : 'Espandi passaggi'}
                                        onClick={() => setExpandedHowToIds((prev) => ({ ...prev, [item.id]: !expanded }))}
                                      >
                                        <span>{steps.length + howToTasks.length}</span>
                                        {(steps.length > 0 || howToTasks.length > 0 || isAddingOverviewStep || isAddingOverviewTask) && expanded ? (
                                          <ChevronDown size={13} />
                                        ) : (
                                          <ChevronRight size={13} />
                                        )}
                                      </button>
                                    </div>
                                  </div>
                                  {isLinkingOverviewHowTo &&
                                    renderMultiSectionLinker(
                                      linkedSectionIds,
                                      (sid) =>
                                        handleToggleHowToLinkedSection(
                                          ownerScopeId,
                                          item.id,
                                          sid
                                        ),
                                      'Condividi questo Come usarlo su Sezioni / Card / Option',
                                      () => setLinkingHowToKey(null)
                                    )}
                                  {expanded && (steps.length > 0 || isAddingOverviewStep) && <div className="tvw-howto-steps-wrap">
                                    {steps.map((step, index) => {
                                      const stepScopeSec = step.sectionId
                                        ? (activeSite.sections || []).find((s) => s.id === step.sectionId)
                                        : undefined;
                                      return (
                                      <div key={step.id} className={`tvw-howto-step-row ${step.done ? 'is-done' : ''}`}>
                                      <button
                                        type="button"
                                        className="tvw-checkbox-btn"
                                        aria-label={step.done ? 'Segna passaggio da fare' : 'Segna passaggio completato'}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleToggleHowToStepDone(ownerScopeId, item.id, step.id);
                                        }}
                                      >
                                        <span className={`tvw-checkbox is-sm ${step.done ? 'is-checked' : ''}`}>
                                          {step.done && <Check size={11} strokeWidth={3} />}
                                        </span>
                                      </button>
                                      <span className="tvw-howto-step-num">{index + 1}</span>
                                      {stepScopeSec && (
                                        <button
                                          type="button"
                                          className="tvw-step-scope-pill"
                                          style={{ '--scope-accent': stepScopeSec.color || '#38bdf8' } as React.CSSProperties}
                                          title={`Passaggio specifico di ${stepScopeSec.title}`}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleSelectLeftNode(activeSite.id, stepScopeSec.id);
                                          }}
                                        >
                                          <span className="tvw-step-scope-dot" />
                                          {stepScopeSec.title}
                                        </button>
                                      )}
                                      {isEditMode ? <div className="tvw-howto-step-edit">
                                        <input className="tvw-direct-input" value={step.text} onChange={(e) => handleEditHowToStep(ownerScopeId, item.id, step.id, 'text', e.target.value)} aria-label="Testo passaggio" />
                                        <input className="tvw-direct-input" value={step.command || ''} onChange={(e) => handleEditHowToStep(ownerScopeId, item.id, step.id, 'command', e.target.value)} aria-label="Comando passaggio" placeholder="Comando" />
                                      </div> : <div className="tvw-howto-step-content">
                                        <span className="tvw-howto-step-text">{step.text}</span>
                                        {step.command && <button type="button" className="tvw-howto-cmd" title="Copia comando"
                                          onClick={() => handleCopySnippet(step.id, step.command!)}><code>{step.command}</code></button>}
                                      </div>}
                                      <div className="tvw-howto-actions">
                                        <button type="button" className={`tvw-ai-copy-btn ${copiedHowToId === step.id ? 'is-copied' : ''}`}
                                          title={step.command?.trim() ? 'Copia comando' : 'Copia passaggio'}
                                          onClick={() => handleCopySnippet(step.id, step.command?.trim() || step.text)}>
                                          {copiedHowToId === step.id ? <Check size={11} /> : <Copy size={11} />}
                                          <span>{copiedHowToId === step.id ? 'Copiato' : 'Copia'}</span>
                                        </button>
                                        <button type="button" className="tvw-row-del-btn" title="Elimina passaggio"
                                          onClick={() => handleDeleteHowToStep(ownerScopeId, item.id, step.id)}>
                                          <Trash2 size={12} />
                                        </button>
                                      </div>
                                    </div>);
                                    })}
                                    {isAddingOverviewStep && <form className="tvw-howto-step-add-form" onSubmit={(e) => handleAddHowToStep(e, ownerScopeId, item.id)}>
                                      {linkedSecObjects.length > 1 && (
                                        <select
                                          className="tvw-step-scope-select"
                                          value={newHowToStepSectionId}
                                          onChange={(e) => setNewHowToStepSectionId(e.target.value)}
                                          aria-label="Visibilità passaggio"
                                        >
                                          <option value="">Comune (tutte)</option>
                                          {linkedSecObjects.map((ls) => (
                                            <option key={ls.id} value={ls.id}>
                                              Solo {ls.title}
                                            </option>
                                          ))}
                                        </select>
                                      )}
                                      <input required value={newHowToStepText} onChange={(e) => setNewHowToStepText(e.target.value)} placeholder="Descrivi il passaggio..." />
                                      <input value={newHowToStepCmd} onChange={(e) => setNewHowToStepCmd(e.target.value)} placeholder="Comando (opzionale)" />
                                      <button type="submit" className="tvw-btn-outline is-xs"><Check size={12} /> Salva</button>
                                    </form>}
                                  </div>}
                                  {expanded && (howToTasks.length > 0 || isAddingOverviewTask) && <div className="tvw-howto-tasks-wrap">
                                    {howToTasks.length > 0 && <div className="tvw-howto-tasks-head"><span className="tvw-howto-tasks-label"><Check size={11} /> TASK ({howToTasks.filter((task) => task.done).length}/{howToTasks.length})</span></div>}
                                    {isAddingOverviewTask && <form className="tvw-quick-bar" onSubmit={(e) => handleAddTask(e, ownerScopeId, item.id)}>
                                      <input required value={newHowToTaskText} onChange={(e) => setNewHowToTaskText(e.target.value)} placeholder={`Nuova task per "${item.title}"...`} />
                                      {renderNewTaskTag()}
                                      <button type="submit" className="tvw-btn-outline"><Plus size={12} /> Aggiungi Task</button>
                                      <button type="button" className="tvw-icon-btn" aria-label="Chiudi" onClick={() => setAddingTaskForHowToKey(null)}><X size={12} /></button>
                                    </form>}
                                    {howToTasks.map((task) => {
                                      const owningSec = (activeSite.sections || []).find((s) => (s.tasks || []).some((t) => t.id === task.id));
                                      return owningSec ? renderSectionTaskCard(owningSec, task) : <div key={task.id} className="tvw-overview-howto-task-block">
                                      <div className={`tvw-howto-step-row ${task.done ? 'is-done' : ''}`}>
                                        <button
                                          type="button"
                                          className="tvw-checkbox-btn"
                                          aria-label={`Completa ${task.text}`}
                                          onClick={() => updateActiveSite((site) => ({ ...site,
                                            overviewHowToTasks: (site.overviewHowToTasks || []).map((entry) => {
                                              if (entry.id !== task.id) return entry;
                                              const nextDone = !entry.done;
                                              return {
                                                ...entry,
                                                done: nextDone,
                                                substeps: (entry.substeps || []).map((st) => ({ ...st, done: nextDone })),
                                              };
                                            }),
                                          }), 'Task aggiornata')}
                                        >
                                          <span className={`tvw-checkbox is-sm ${task.done ? 'is-checked' : ''}`}>
                                            {task.done && <Check size={11} strokeWidth={3} />}
                                          </span>
                                        </button>
                                        {isTaskFromWorkings(task) && (
                                          <button
                                            type="button"
                                            className={`tvw-child-origin-tag tvw-task-tag tvw-funzionamento-tag is-clickable ${selectedTagFilter?.toLocaleLowerCase() === FUNZIONAMENTO_TAG_NAME.toLocaleLowerCase() ? 'is-active-filter' : ''}`}
                                            style={{ '--child-accent': FUNZIONAMENTO_TAG_COLOR } as React.CSSProperties}
                                            title={`Mostra tutto quello taggato con "${FUNZIONAMENTO_TAG_NAME}"`}
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleToggleTagFilter(FUNZIONAMENTO_TAG_NAME);
                                            }}
                                          >
                                            <Cpu size={11} />{FUNZIONAMENTO_TAG_NAME}
                                          </button>
                                        )}
                                        <span className={`tvw-howto-step-text ${task.done ? 'is-done' : ''}`}>{task.text}</span>
                                      </div>
                                      {(task.substeps || []).length > 0 && (
                                        <div className="tvw-overview-howto-substeps">
                                          {(task.substeps || []).map((sub, sIdx) => (
                                            <div key={sub.id} className={`tvw-howto-step-row is-substep ${sub.done ? 'is-done' : ''}`}>
                                              <button
                                                type="button"
                                                className="tvw-checkbox-btn"
                                                aria-label={`Completa sotto-task ${sub.text}`}
                                                onClick={() =>
                                                  updateActiveSite((site) => ({
                                                    ...site,
                                                    overviewHowToTasks: (site.overviewHowToTasks || []).map((entry) => {
                                                      if (entry.id !== task.id) return entry;
                                                      const nextSubsteps = (entry.substeps || []).map((st) =>
                                                        st.id === sub.id ? { ...st, done: !st.done } : st
                                                      );
                                                      return {
                                                        ...entry,
                                                        done: nextSubsteps.length > 0 && nextSubsteps.every((st) => st.done),
                                                        substeps: nextSubsteps,
                                                      };
                                                    }),
                                                  }), 'Sotto-task aggiornata')
                                                }
                                              >
                                                <span className={`tvw-checkbox is-sm ${sub.done ? 'is-checked' : ''}`}>
                                                  {sub.done && <Check size={11} strokeWidth={3} />}
                                                </span>
                                              </button>
                                              <span className="tvw-howto-step-num">{sIdx + 1}</span>
                                              <span className={`tvw-howto-step-text ${sub.done ? 'is-done' : ''}`}>{sub.text}</span>
                                              {(sub.websites || []).map((w) => (
                                                <a
                                                  key={w.id}
                                                  href={w.url}
                                                  target="_blank"
                                                  rel="noreferrer"
                                                  className="tvw-howto-cmd"
                                                >
                                                  <code>{w.name}</code>
                                                </a>
                                              ))}
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>; })}
                                  </div>}
                                </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>}
                    </section>
                  )}

                  {/* 1 · SEZIONI RISORSE SELEZIONABILI SU OVERVIEW: WEBSITE · REPOSITORY · IMMAGINI */}
                  {((isOverviewSelected && diagramViewMode !== 'split' && diagramViewMode !== 'options') || isCardLocked('overview', 'resources')) && (() => {
                    const renderTopCompanionAddForm = (target: 'website' | 'repo') => (
                      <form
                        className="tvw-companion-add-box"
                        onSubmit={handleAddCompanion}
                      >
                        <div className="tvw-sec-inline-form-top">
                          <div className="tvw-companion-mode-row">
                            {target === 'website' && (
                              <button
                                type="button"
                                className={`tvw-filter-pill ${
                                  companionMode === 'vault' ? 'is-active' : ''
                                }`}
                                onClick={() => setCompanionMode('vault')}
                              >
                                Scegli dai tuoi siti ({availableVaultCompanions.length})
                              </button>
                            )}
                            <button
                              type="button"
                              className={`tvw-filter-pill ${
                                companionMode === 'external' ? 'is-active' : ''
                              }`}
                              onClick={() => setCompanionMode('external')}
                            >
                              {target === 'repo'
                                ? 'Nuovo repository (GitHub / GitLab)'
                                : 'Nuovo sito esterno'}
                            </button>
                          </div>
                          <button
                            type="button"
                            className="tvw-icon-btn"
                            onClick={() => {
                              setAddCompanionTarget(null);
                              setCompanionLinkedSectionIds([]);
                            }}
                            aria-label="Chiudi"
                          >
                            <X size={13} />
                          </button>
                        </div>

                        {companionMode === 'vault' && target === 'website' ? (
                          <div className="tvw-quick-bar">
                            {availableVaultCompanions.length > 0 ? (
                              <>
                                <select
                                  className="tvw-companion-select"
                                  value={
                                    companionPickId ||
                                    availableVaultCompanions[0]?.id ||
                                    ''
                                  }
                                  onChange={(e) =>
                                    setCompanionPickId(e.target.value)
                                  }
                                >
                                  {availableVaultCompanions.map((cand) => (
                                    <option key={cand.id} value={cand.id}>
                                      {cand.name} ({extractTradingDomain(cand.url)})
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="submit"
                                  className="tvw-btn-accent-solid"
                                >
                                  <Plus size={14} /> Collega
                                </button>
                              </>
                            ) : (
                              <span
                                className="tvw-empty-inline"
                                style={{ flex: 1 }}
                              >
                                Tutti i tuoi siti sono già collegati — usa "Nuovo
                                sito esterno".
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="tvw-sec-link-ext-stack">
                            <div className="tvw-companion-ext-grid">
                              <input
                                value={companionExtName}
                                onChange={(e) => setCompanionExtName(e.target.value)}
                                placeholder={
                                  target === 'repo'
                                    ? 'Nome repo (opz. · es. Github · PineTS)'
                                    : 'Nome (opzionale · auto da URL)'
                                }
                              />
                              <input
                                required
                                value={companionExtUrl}
                                onChange={(e) => setCompanionExtUrl(e.target.value)}
                                placeholder={
                                  target === 'repo'
                                    ? 'URL GitHub / GitLab (es. https://github.com/org/repo) *'
                                    : 'URL sito (es. https://www.tradingview.com) *'
                                }
                                autoFocus
                              />
                              <select
                                value={companionExtKind}
                                onChange={(e) =>
                                  setCompanionExtKind(
                                    e.target.value as TradingCompanionKind | 'auto'
                                  )
                                }
                                aria-label="Tipo risorsa"
                              >
                                <option value="auto">Tipo: Auto</option>
                                <option value="sito">Sito</option>
                                <option value="repo">Repo</option>
                                <option value="mcp">MCP</option>
                                <option value="skill">Skill</option>
                              </select>
                              <button
                                type="submit"
                                className="tvw-btn-accent-solid"
                              >
                                <Plus size={14} /> Aggiungi
                              </button>
                            </div>
                            <input
                              className="tvw-sec-link-desc-input"
                              value={companionExtDesc}
                              onChange={(e) => setCompanionExtDesc(e.target.value)}
                              placeholder={
                                target === 'repo'
                                  ? 'Cosa fa questo repository e come lo usi...'
                                  : 'Cosa ci puoi fare con questo sito / MCP / skill...'
                              }
                            />
                          </div>
                        )}
                        {orderedSiteSectionsFlat.length > 0 &&
                          renderMultiSectionLinker(
                            companionLinkedSectionIds,
                            (sid) =>
                              setCompanionLinkedSectionIds((prev) =>
                                prev.includes(sid)
                                  ? prev.filter((id) => id !== sid)
                                  : [...prev, sid]
                              ),
                            'Collega subito a sezioni / card / opzioni'
                          )}
                        <ResourceTagComposer value={companionTagsDraft} onChange={setCompanionTagsDraft} catalog={projectTaskTags} />
                      </form>
                    );

                    return (
                      <div className={`tvw-resource-sections-stack tvw-resources-group ${ovResourcesOpen ? '' : 'is-collapsed'} ${isCardLocked('overview', 'resources') ? 'tvw-is-locked-card' : ''} ${!isOverviewSelected ? 'tvw-is-pinned-card' : ''}`} data-builder-card="resources" style={!isOverviewSelected ? undefined : builderCardStyle(overviewBuilderLayout, 'resources')}>
                        <div className="tvw-resources-group-title">
                          <button type="button" className="tvw-resources-collapse" aria-expanded={ovResourcesOpen} aria-label={`${ovResourcesOpen ? 'Chiudi' : 'Espandi'} Risorse`} onClick={() => setOvResourcesOpen((open) => !open)}>{ovResourcesOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}<span className="orb-builder-card-icon"><Layers size={15} /></span><strong>Risorse</strong></button>
                          {!isOverviewSelected &&
                            renderPinnedOriginPill('overview', activeSite.entryType === 'project' ? 'Project' : 'Website', activeSite.color, getCardLockMode('overview', 'resources'))}
                          <div className="tvw-resources-header-options">
                            <button type="button" className="tvw-resources-header-option is-cyan" title="Repository" aria-label={`Repository (${allSiteRepositories.length})`} aria-expanded={ovReposOpen} onClick={() => { setOvResourcesOpen(true); setOvReposOpen((open) => !open); }}>{ovReposOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}<GitBranch size={13} /> ({allSiteRepositories.length})</button>
                            {renderResourceSizeSelector('overview', 'repo')}
                            <button type="button" className="tvw-resources-header-option" title="Website" aria-label={`Website (${allSiteOnlyWebsites.length})`} aria-expanded={ovWebsitesOpen} onClick={() => { setOvResourcesOpen(true); setOvWebsitesOpen((open) => !open); }}>{ovWebsitesOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}<Globe size={13} /> ({allSiteOnlyWebsites.length})</button>
                            {renderResourceSizeSelector('overview', 'website')}
                            <button type="button" className="tvw-resources-header-option is-violet" title="Immagini" aria-label={`Immagini (${allSiteImages.length})`} aria-expanded={ovImagesOpen} onClick={() => { setOvResourcesOpen(true); setOvImagesOpen((open) => !open); }}>{ovImagesOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}<ImageIcon size={13} /> ({allSiteImages.length})</button>
                            {renderResourceSizeSelector('overview', 'images')}
                          </div>
                          <div className="tvw-resources-add-actions">
                            <button type="button" aria-label="Aggiungi Sito" title="Aggiungi Sito" className={`tvw-inline-edit-trigger ${addCompanionTarget === 'website' ? 'is-open' : ''}`} onClick={() => { setOvResourcesOpen(true); handleToggleAddCompanion('website'); }}><Plus size={12} /> Sito</button>
                            <button type="button" aria-label="Aggiungi Repo" title="Aggiungi Repo" className={`tvw-inline-edit-trigger ${addCompanionTarget === 'repo' ? 'is-open' : ''}`} onClick={() => { setOvResourcesOpen(true); handleToggleAddCompanion('repo'); }}><Plus size={12} /> Repo</button>
                            <button type="button" aria-label="Aggiungi Foto" title="Aggiungi Foto" className={`tvw-inline-edit-trigger ${showGeneralPhotoForm ? 'is-open' : ''}`} disabled={uploadingShot} onClick={() => { setOvResourcesOpen(true); setOvImagesOpen(true); setShowGeneralPhotoForm((open) => !open); }}><Plus size={12} /> {uploadingShot ? 'Carico...' : 'Foto'}</button>
                            {renderCardLockButton('overview', 'resources', activeSite.entryType === 'project' ? 'Project' : 'Website')}
                          </div>
                        </div>
                        {/* 1A · WEBSITE */}
                        {(
                        <section
                          className={`tvw-top-websites-strip tvw-resource-section is-website ${ovWebsitesOpen ? '' : 'is-closed'}`}
                          data-resource-size={resourceItemSize('overview', 'website')}
                          aria-label="Website collegati"
                        >
                          <div className="tvw-section-head">
                            <button
                              type="button"
                              className="tvw-section-collapse-title"
                              aria-expanded={ovWebsitesOpen}
                              onClick={() => setOvWebsitesOpen((v) => !v)}
                            >
                              {ovWebsitesOpen ? (
                                <ChevronDown size={14} />
                              ) : (
                                <ChevronRight size={14} />
                              )}
                              <span className="tvw-ov-section-title">
                                <Globe size={13} />
                                <span>WEBSITE ({allSiteOnlyWebsites.length})</span>
                              </span>
                            </button>
                            <div className="tvw-step-row-actions">
                              <button
                                type="button"
                                className="tvw-inline-edit-trigger"
                                onClick={() => setOvWebsitesOpen((v) => !v)}
                              >
                                {ovWebsitesOpen ? (
                                  <ChevronDown size={13} />
                                ) : (
                                  <ChevronRight size={13} />
                                )}
                                <span>{ovWebsitesOpen ? 'Chiudi' : 'Espandi'}</span>
                              </button>
                            </div>
                          </div>

                          {ovWebsitesOpen && (
                            <>
                              {addCompanionTarget === 'website' && renderTopCompanionAddForm('website')}
                              {allSiteOnlyWebsites.length > 0 && (
                                <div className="tvw-top-websites-grid tvw-resource-cards-grid">
                                  {allSiteOnlyWebsites.map((comp) =>
                                    renderAttachedWebsiteCard(comp, () =>
                                      handleRemoveTopWebsite(comp)
                                    )
                                  )}
                                </div>
                              )}

                            </>
                          )}
                        </section>
                        )}

                        {/* 1B · REPOSITORY */}
                        {(
                        <section
                          className={`tvw-top-websites-strip tvw-resource-section is-repo ${ovReposOpen ? '' : 'is-closed'}`}
                          data-resource-size={resourceItemSize('overview', 'repo')}
                          aria-label="Repository collegati"
                        >
                          <div className="tvw-section-head">
                            <button
                              type="button"
                              className="tvw-section-collapse-title"
                              aria-expanded={ovReposOpen}
                              onClick={() => setOvReposOpen((v) => !v)}
                            >
                              {ovReposOpen ? (
                                <ChevronDown size={14} />
                              ) : (
                                <ChevronRight size={14} />
                              )}
                              <span className="tvw-ov-section-title is-cyan">
                                <GitBranch size={13} />
                                <span>REPOSITORY ({allSiteRepositories.length})</span>
                              </span>
                            </button>
                            <div className="tvw-step-row-actions">
                              <button
                                type="button"
                                className="tvw-inline-edit-trigger"
                                onClick={() => setOvReposOpen((v) => !v)}
                              >
                                {ovReposOpen ? (
                                  <ChevronDown size={13} />
                                ) : (
                                  <ChevronRight size={13} />
                                )}
                                <span>{ovReposOpen ? 'Chiudi' : 'Espandi'}</span>
                              </button>
                            </div>
                          </div>

                          {ovReposOpen && (
                            <>
                              {addCompanionTarget === 'repo' && renderTopCompanionAddForm('repo')}
                              {allSiteRepositories.length > 0 && (
                                <div className="tvw-top-websites-grid tvw-overview-repos-grid">
                                  {allSiteRepositories.map((comp) =>
                                    renderAttachedWebsiteCard(
                                      comp,
                                      () => handleRemoveTopWebsite(comp),
                                      false,
                                      true
                                    )
                                  )}
                                </div>
                              )}

                            </>
                          )}
                        </section>
                        )}

                        {/* 1C · IMMAGINI */}
                        {(
                        <section
                          className={`tvw-top-websites-strip tvw-resource-section is-images ${ovImagesOpen ? '' : 'is-closed'}`}
                          aria-label="Immagini generali"
                          data-resource-size={resourceItemSize('overview', 'images')}
                        >
                          <div className="tvw-section-head">
                            <button
                              type="button"
                              className="tvw-section-collapse-title"
                              aria-expanded={ovImagesOpen}
                              onClick={() => setOvImagesOpen((v) => !v)}
                            >
                              {ovImagesOpen ? (
                                <ChevronDown size={14} />
                              ) : (
                                <ChevronRight size={14} />
                              )}
                              <span className="tvw-ov-section-title is-violet">
                                <ImageIcon size={13} />
                                <span>IMMAGINI ({allSiteImages.length})</span>
                              </span>
                            </button>
                          </div>

                          {ovImagesOpen && showGeneralPhotoForm && (
                            <div className="tvw-companion-add-box tvw-photo-add-box">
                              <span>Nuova foto</span>
                              <button type="button" className="tvw-btn-accent-solid" disabled={uploadingShot} onClick={() => triggerPhotoUpload({ kind: 'general' })}><Plus size={13} /> Seleziona foto</button>
                              <button type="button" className="tvw-icon-btn" aria-label="Annulla aggiunta foto" onClick={() => setShowGeneralPhotoForm(false)}><X size={13} /></button>
                            </div>
                          )}
                          {ovImagesOpen && allSiteImages.length > 0 && (
                            <div className="tvw-filmstrip is-compact tvw-resource-image-grid">
                              {allSiteImages.map((entry) => renderGalleryImageCard(entry))}
                            </div>
                          )}
                        </section>
                        )}
                      </div>
                    );
                  })()}

                  {/* ── AI / MCP CAPABILITIES & RULES BLOCK (Visibile solo quando clicchi AI / MCP) ── */}
                  {isOverviewSelected && diagramViewMode !== 'split' && diagramViewMode !== 'options' && activeSite.aiBridge && (
                    <section
                      className={`tvw-sec-card tvw-sec-folder tvw-ai-bridge-card ${
                        aiBridgeOpen ? 'is-open' : ''
                      }`}
                      data-builder-card="ai-mcp"
                      style={builderCardStyle(overviewBuilderLayout, 'ai-mcp')}
                      aria-label="Capacità e regole AI / MCP"
                    >
                      <div className="tvw-sec-head tvw-sec-folder-head">
                        <div className="tvw-sec-head-left">
                          <button type="button" className="tvw-section-collapse-title"
                            aria-expanded={aiBridgeOpen}
                            aria-label={aiBridgeOpen ? 'Chiudi AI / MCP' : 'Espandi AI / MCP'}
                            onClick={() => setAiBridgeOpen((v) => !v)}>
                            {aiBridgeOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                          </button>
                          <button
                            type="button"
                            className="tvw-folder-ico tvw-sec-folder-ico tvw-ai-zap-ico"
                            aria-expanded={aiBridgeOpen}
                            onClick={() => setAiBridgeOpen((v) => !v)}
                            title={
                              aiBridgeOpen
                                ? 'Chiudi pannello AI / MCP'
                                : 'Apri pannello AI / MCP'
                            }
                          >
                            <Zap size={15} />
                          </button>

                          <button
                            type="button"
                            className="tvw-sec-title-btn tvw-ai-head-btn"
                            onClick={() => setAiBridgeOpen((v) => !v)}
                          >
                            <span className="tvw-sec-title">
                              {activeSite.aiBridge.connectedTo}
                            </span>
                            <span className="tvw-ai-status-badges">
                              {activeSite.aiBridge.statusBadges.map((b, i) => (
                                <span key={i} className="tvw-ai-status-chip">
                                  {b}
                                </span>
                              ))}
                            </span>
                          </button>
                        </div>

                        <div className="tvw-sec-head-actions">
                          <button
                            type="button"
                            className={`tvw-sec-act-btn ${showAddAiRule ? 'is-open' : ''}`}
                            onClick={() => {
                              setAiBridgeOpen(true);
                              setShowAddAiRule((v) => !v);
                              setShowAddAiCmd(false);
                            }}
                          >
                            <Plus size={12} /> Regola
                          </button>
                          <button
                            type="button"
                            className={`tvw-sec-act-btn is-accent ${
                              showAddAiCmd ? 'is-open' : ''
                            }`}
                            onClick={() => {
                              setAiBridgeOpen(true);
                              setShowAddAiCmd((v) => !v);
                              setShowAddAiRule(false);
                            }}
                          >
                            <Plus size={12} /> Comando
                          </button>
                          <button
                            type="button"
                            className="tvw-folder-count tvw-ai-count-pill"
                            aria-expanded={aiBridgeOpen}
                            onClick={() => setAiBridgeOpen((v) => !v)}
                          >
                            <span>{activeSite.aiBridge.commands.length}</span>
                            {aiBridgeOpen ? (
                              <ChevronDown size={13} />
                            ) : (
                              <ChevronRight size={13} />
                            )}
                          </button>
                        </div>
                      </div>

                      {aiBridgeOpen && (
                        <div className="tvw-sec-body tvw-ai-bridge-body">
                          {/* Inline Add Rule Form */}
                          {showAddAiRule && (
                            <form
                              className="tvw-sec-inline-form"
                              onSubmit={handleAddAiRule}
                            >
                              <div className="tvw-sec-inline-form-top">
                                <span className="tvw-sec-mini-label">
                                  NUOVA REGOLA / PERMESSO AI
                                </span>
                                <button
                                  type="button"
                                  className="tvw-icon-btn"
                                  onClick={() => setShowAddAiRule(false)}
                                  aria-label="Chiudi"
                                >
                                  <X size={13} />
                                </button>
                              </div>
                              <div className="tvw-ai-add-grid">
                                <input
                                  required
                                  value={newAiRuleTitle}
                                  onChange={(e) => setNewAiRuleTitle(e.target.value)}
                                  placeholder="Titolo (es. Aprire trade) *"
                                  autoFocus
                                />
                                <select
                                  value={newAiRuleStatus}
                                  onChange={(e) =>
                                    setNewAiRuleStatus(
                                      e.target.value as TradingAiRuleStatus
                                    )
                                  }
                                >
                                  <option value="manual">Solo conferma manuale</option>
                                  <option value="allowed">Consentito</option>
                                  <option value="blocked">Bloccato / NO</option>
                                </select>
                                <input
                                  value={newAiRuleBadge}
                                  onChange={(e) => setNewAiRuleBadge(e.target.value)}
                                  placeholder="Badge (opzionale)"
                                />
                              </div>
                              <div className="tvw-quick-bar">
                                <input
                                  required
                                  value={newAiRuleDetail}
                                  onChange={(e) => setNewAiRuleDetail(e.target.value)}
                                  placeholder="Spiegazione completa della regola o limite... *"
                                />
                                <button type="submit" className="tvw-btn-accent-solid">
                                  <Check size={13} /> Salva Regola
                                </button>
                              </div>
                            </form>
                          )}

                          {/* Inline Add Command Form */}
                          {showAddAiCmd && (
                            <form
                              className="tvw-sec-inline-form"
                              onSubmit={handleAddAiCommand}
                            >
                              <div className="tvw-sec-inline-form-top">
                                <span className="tvw-sec-mini-label">
                                  NUOVO COMANDO / CAPACITÀ AI
                                </span>
                                <button
                                  type="button"
                                  className="tvw-icon-btn"
                                  onClick={() => setShowAddAiCmd(false)}
                                  aria-label="Chiudi"
                                >
                                  <X size={13} />
                                </button>
                              </div>
                              <div className="tvw-ai-add-grid">
                                <input
                                  required
                                  value={newAiCmdTitle}
                                  onChange={(e) => setNewAiCmdTitle(e.target.value)}
                                  placeholder="Titolo (es. Setup su un asset) *"
                                  autoFocus
                                />
                                <input
                                  value={newAiCmdTool}
                                  onChange={(e) => setNewAiCmdTool(e.target.value)}
                                  placeholder="Tool MCP (es. get_setup)"
                                />
                                <input
                                  value={newAiCmdCost}
                                  onChange={(e) => setNewAiCmdCost(e.target.value)}
                                  placeholder="Costo (Gratuito / 1 azione)"
                                />
                              </div>
                              <div className="tvw-quick-bar">
                                <input
                                  required
                                  value={newAiCmdDetail}
                                  onChange={(e) => setNewAiCmdDetail(e.target.value)}
                                  placeholder="Cosa fa questo comando e con quali limiti... *"
                                />
                                <button type="submit" className="tvw-btn-accent-solid">
                                  <Check size={13} /> Salva Comando
                                </button>
                              </div>
                            </form>
                          )}

                          {/* 1 · PUOI APRIRE O CHIUDERE TRADE? (Rules Cards) */}
                          {activeSite.aiBridge.rules.length === 0 &&
                            activeSite.aiBridge.commands.length === 0 &&
                            !showAddAiRule &&
                            !showAddAiCmd && (
                              <div className="tvw-sec-empty">
                                Nessuna regola o comando AI / MCP ancora — clicca{' '}
                                <strong>+ Regola</strong> o <strong>+ Comando</strong> per
                                aggiungerli.
                              </div>
                            )}

                          {activeSite.aiBridge.rules.length > 0 && (
                            <div className="tvw-ai-subblock">
                              <div className="tvw-ai-sublabel">
                                {activeSite.aiBridge.rulesHeading ||
                                  'Puoi aprire o chiudere trade?'}
                              </div>
                              <div className="tvw-ai-rules-grid">
                                {activeSite.aiBridge.rules.map((rule) => (
                                  <div
                                    key={rule.id}
                                    className={`tvw-ai-rule-card is-${rule.status}`}
                                  >
                                    <div className="tvw-ai-rule-top">
                                      <div className="tvw-ai-rule-head-left">
                                        {rule.status === 'blocked' ? (
                                          <ShieldAlert size={15} className="tvw-ai-ico-rose" />
                                        ) : (
                                          <ShieldCheck
                                            size={15}
                                            className="tvw-ai-ico-ok"
                                          />
                                        )}
                                        {isEditMode ? (
                                          <input
                                            className="tvw-direct-input"
                                            value={rule.title}
                                            onChange={(e) =>
                                              handleEditAiRule(
                                                rule.id,
                                                'title',
                                                e.target.value
                                              )
                                            }
                                          />
                                        ) : (
                                          <span className="tvw-ai-rule-title">
                                            {rule.title}
                                          </span>
                                        )}
                                        <span
                                          className={`tvw-ai-rule-badge is-${rule.status}`}
                                        >
                                          {rule.badgeText}
                                        </span>
                                      </div>
                                      <button
                                        type="button"
                                        className="tvw-row-del-btn"
                                        title="Elimina regola"
                                        onClick={() => handleDeleteAiRule(rule.id)}
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    </div>
                                    {isEditMode ? (
                                      <textarea
                                        className="tvw-direct-textarea"
                                        rows={3}
                                        value={rule.detail}
                                        onChange={(e) =>
                                          handleEditAiRule(
                                            rule.id,
                                            'detail',
                                            e.target.value
                                          )
                                        }
                                      />
                                    ) : (
                                      <p className="tvw-ai-rule-detail">{rule.detail}</p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* 2 · COSA POSSO FARE ORA (MCP Tool Cards Grid) */}
                          {activeSite.aiBridge.commands.length > 0 && (
                            <div className="tvw-ai-subblock">
                              <div className="tvw-ai-sublabel is-cyan">
                                {activeSite.aiBridge.commandsHeading ||
                                  'Cosa posso fare ora'}
                              </div>
                              <div className="tvw-ai-cmds-grid">
                                {activeSite.aiBridge.commands.map((cmd) => (
                                  <div key={cmd.id} className="tvw-ai-cmd-card">
                                    <div className="tvw-ai-cmd-top">
                                      <div className="tvw-ai-cmd-title-wrap">
                                        {isEditMode ? (
                                          <input
                                            className="tvw-direct-input"
                                            value={cmd.title}
                                            onChange={(e) =>
                                              handleEditAiCommand(
                                                cmd.id,
                                                'title',
                                                e.target.value
                                              )
                                            }
                                          />
                                        ) : (
                                          <span className="tvw-ai-cmd-title">
                                            {cmd.title}
                                          </span>
                                        )}
                                        <code className="tvw-ai-tool-code">
                                          {cmd.toolName}
                                        </code>
                                      </div>

                                      <div className="tvw-ai-cmd-right">
                                        <span
                                          className={`tvw-ai-cost-pill ${
                                            cmd.isFree ? 'is-free' : 'is-action'
                                          }`}
                                        >
                                          {cmd.costLabel}
                                        </span>
                                        <button
                                          type="button"
                                          className={`tvw-ai-copy-btn ${
                                            copiedCmdId === cmd.id ? 'is-copied' : ''
                                          }`}
                                          title="Copia prompt pronto per Antigravity"
                                          onClick={() => handleCopyCommandPrompt(cmd)}
                                        >
                                          {copiedCmdId === cmd.id ? (
                                            <Check size={11} />
                                          ) : (
                                            <Copy size={11} />
                                          )}
                                          <span>
                                            {copiedCmdId === cmd.id ? 'Copiato' : 'Usa'}
                                          </span>
                                        </button>
                                        {isEditMode && (
                                          <button
                                            type="button"
                                            className="tvw-row-del-btn"
                                            title="Elimina comando"
                                            onClick={() => handleDeleteAiCommand(cmd.id)}
                                          >
                                            <Trash2 size={12} />
                                          </button>
                                        )}
                                      </div>
                                    </div>

                                    {isEditMode ? (
                                      <textarea
                                        className="tvw-direct-textarea"
                                        rows={2}
                                        value={cmd.detail}
                                        onChange={(e) =>
                                          handleEditAiCommand(
                                            cmd.id,
                                            'detail',
                                            e.target.value
                                          )
                                        }
                                      />
                                    ) : (
                                      <p className="tvw-ai-cmd-detail">{cmd.detail}</p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </section>
                  )}

                  {/* ── SEZIONI A CARTELLE > TASK > SOTTO-STEP + WEBSITE & IMMAGINI ── */}
                  {renderSectionsStack()}
                </div>
              )}
            </>
          ) : (
            <div className="tvw-empty-wb">
              <h3>Seleziona o aggiungi un sito trading</h3>
              <button
                type="button"
                className="tvw-btn-accent-solid"
                onClick={entryMode === 'project' ? handleOpenNewProjectInline : handleOpenNewSiteInline}
              >
                <Plus size={14} /> Aggiungi il primo {entryMode === 'project' ? 'project' : 'sito'}
              </button>
            </div>
          )}
        </article>
      </div>

      {/* ── LIGHTBOX SCREENSHOT ── */}
      {createFormState && (
        <CreateEntityFormModal
          mode={createFormState.mode}
          targetSite={
            createFormState.targetSiteId
              ? sites.find((s) => s.id === createFormState.targetSiteId) || activeSite
              : activeSite
          }
          initialParentFolderId={createFormState.parentFolderId}
          initialCardSlot={createFormState.initialCardSlot ?? null}
          allSites={sites}
          onCancel={() => setCreateFormState(null)}
          onSubmit={handleSubmitCreateEntityForm}
        />
      )}

      {lightbox && (
        <NativeModalDialog
          className="orb-native-lightbox-dialog"
          ariaLabel={lightbox.title}
          onClose={() => setLightbox(null)}
        >
          <div className="tvw-lightbox">
            <div className="tvw-lightbox-head">
              <span>{lightbox.title}</span>
              <button
                type="button"
                className="tvw-btn-outline"
                autoFocus
                onClick={() => setLightbox(null)}
              >
                <X size={14} /> Chiudi
              </button>
            </div>
            <img src={lightbox.url} alt={lightbox.title} decoding="async" />
          </div>
        </NativeModalDialog>
      )}
    </div>
  );
};
