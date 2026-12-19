import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Copy,
  CornerDownRight,
  Edit3,
  ExternalLink,
  Folder,
  FolderOpen,
  GitBranch,
  Globe,
  Image as ImageIcon,
  Maximize2,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  StickyNote,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  DEFAULT_TRADING_VAULT_SITES,
  TRADING_CHAIN_PHASES,
  TRADING_COLOR_SWATCHES,
  createDefaultAiBridge,
  deriveSiteNameFromUrl,
  extractTradingDomain,
  getTradingFaviconUrl,
  hydrateTradingSite,
  inferCompanionKind,
  isRepositoryCompanion,
  loadTradingVaultLocal,
  saveTradingVaultLocal,
  type TradingAiBridgeProfile,
  type TradingAiCommandItem,
  type TradingAiRuleItem,
  type TradingAiRuleStatus,
  type TradingChainPhase,
  type TradingChecklistItem,
  type TradingCompanionKind,
  type TradingCompanionSite,
  type TradingGalleryImage,
  type TradingNoteTone,
  type TradingSectionHowToItem,
  type TradingSectionItem,
  type TradingSiteStatus,
  type TradingVaultEntryType,
  type TradingVaultSite,
} from '../data/tradingVaultData';

const SiteFaviconBadge: React.FC<{
  url: string;
  badge: string;
  name: string;
  color: string;
  size?: 'sm' | 'md' | 'hero';
}> = ({ url, badge, name, color, size = 'md' }) => {
  const [failed, setFailed] = useState(false);
  const src = getTradingFaviconUrl(url);

  useEffect(() => {
    setFailed(false);
  }, [url]);

  return (
    <span
      className={`tvw-site-badge is-${size}`}
      style={{
        background: `${color}22`,
        color,
        borderColor: `${color}77`,
      }}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        <span>{badge}</span>
      )}
    </span>
  );
};

type UploadTarget =
  | { kind: 'general' }
  | { kind: 'section'; sectionId: string }
  | { kind: 'task'; sectionId: string; taskId: string };

type SiteLinkTarget =
  | { kind: 'section'; sectionId: string; group?: 'website' | 'repo' }
  | { kind: 'task'; sectionId: string; taskId: string };

const WEBSITES_PILL_KEY = '__websites__';
const REPOS_PILL_KEY = '__repos__';
const IMAGES_PILL_KEY = '__images__';
const AI_BRIDGE_PILL_KEY = '__ai_bridge__';
const TASKS_PILL_KEY = '__tasks__';

export const TradingVaultView: React.FC = () => {
  const [sites, setSites] = useState<TradingVaultSite[]>(() => loadTradingVaultLocal());
  const [selectedSiteId, setSelectedSiteId] = useState<string>(
    () => loadTradingVaultLocal()[0]?.id || 'traderspy'
  );
  const [isEditMode, setIsEditMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [leftEntryView, setLeftEntryView] = useState<TradingVaultEntryType>('website');

  // Multi-select section filter pills:
  // Empty array [] = "Tutte" (show Generale + ALL sections)
  // Non-empty array = show ONLY the selected pill keys (1 single section OR 2+ chosen sections!)
  const [selectedPillKeys, setSelectedPillKeys] = useState<string[]>([]);

  // Inline new Website / Project bar (Top of right card)
  const [showNewSiteBar, setShowNewSiteBar] = useState(false);
  const [newEntryType, setNewEntryType] = useState<TradingVaultEntryType>('website');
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
  const pendingSitePillRef = useRef<string[] | null>(null);
  const pendingOpenNewSectionRef = useRef<{ parentId: string | null } | null>(null);

  // Collapse/expand states for sections & tasks
  const [collapsedSectionIds, setCollapsedSectionIds] = useState<Record<string, boolean>>({});
  const [expandedTaskIds, setExpandedTaskIds] = useState<Record<string, boolean>>({});

  // Inline "+ Step" inside a specific section
  const [addingTaskForSectionId, setAddingTaskForSectionId] = useState<string | null>(null);
  const [newTaskText, setNewTaskText] = useState('');

  // Per-section collapsible states & inline forms for Note, Immagini & Come Usarlo
  const [secNotesOpenMap, setSecNotesOpenMap] = useState<Record<string, boolean>>({});
  const [secImagesOpenMap, setSecImagesOpenMap] = useState<Record<string, boolean>>({});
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

  // Inline "+ Step" (sub-step) inside a specific task
  const [addingSubstepForKey, setAddingSubstepForKey] = useState<string | null>(null);
  const [newSubstepText, setNewSubstepText] = useState('');

  // Inline "+ Website" / "+ Sito" inside a section OR a task
  const [addingLinkTarget, setAddingLinkTarget] = useState<SiteLinkTarget | null>(null);
  const [linkMode, setLinkMode] = useState<'vault' | 'external'>('external');
  const [linkPickId, setLinkPickId] = useState('');
  const [linkExtName, setLinkExtName] = useState('');
  const [linkExtUrl, setLinkExtUrl] = useState('');
  const [linkExtStatus, setLinkExtStatus] = useState<TradingSiteStatus>('IN USO');
  const [linkExtKind, setLinkExtKind] = useState<TradingCompanionKind | 'auto'>('auto');
  const [linkExtDesc, setLinkExtDesc] = useState('');

  // Generale (Note & Siti) collapsible states & inputs
  const [ovWebsitesOpen, setOvWebsitesOpen] = useState(true);
  const [ovReposOpen, setOvReposOpen] = useState(true);
  const [ovImagesOpen, setOvImagesOpen] = useState(true);
  const [ovNotesOpen, setOvNotesOpen] = useState(true);
  const [showOverviewTaskForm, setShowOverviewTaskForm] = useState(false);
  const [overviewTaskSectionId, setOverviewTaskSectionId] = useState('');
  const [overviewTaskText, setOverviewTaskText] = useState('');
  const [overviewTaskEdit, setOverviewTaskEdit] = useState<{ sectionId: string; taskId: string; text: string } | null>(null);
  const [showAddNote, setShowAddNote] = useState(false);
  const [newNoteLabel, setNewNoteLabel] = useState('');
  const [newNoteTone, setNewNoteTone] = useState<TradingNoteTone>('default');
  const [newNoteSectionId, setNewNoteSectionId] = useState('');
  const [newNoteText, setNewNoteText] = useState('');

  const [addCompanionTarget, setAddCompanionTarget] = useState<'website' | 'repo' | null>(null);
  const [companionMode, setCompanionMode] = useState<'vault' | 'external'>('vault');
  const [companionPickId, setCompanionPickId] = useState('');
  const [companionExtName, setCompanionExtName] = useState('');
  const [companionExtUrl, setCompanionExtUrl] = useState('');
  const [companionExtStatus, setCompanionExtStatus] = useState<TradingSiteStatus>('IN USO');
  const [companionExtKind, setCompanionExtKind] = useState<TradingCompanionKind | 'auto'>('auto');
  const [companionExtDesc, setCompanionExtDesc] = useState('');

  // Inline editor for any linked site / repo / MCP card
  const [editingCompanionKey, setEditingCompanionKey] = useState<string | null>(null);
  const [editCompName, setEditCompName] = useState('');
  const [editCompUrl, setEditCompUrl] = useState('');
  const [editCompKind, setEditCompKind] = useState<TradingCompanionKind>('sito');
  const [editCompStatus, setEditCompStatus] = useState<TradingSiteStatus>('IN USO');
  const [editCompDesc, setEditCompDesc] = useState('');

  // Inline editor for subfolder cards
  const [editingSubfolderId, setEditingSubfolderId] = useState<string | null>(null);
  const [editSubTitle, setEditSubTitle] = useState('');
  const [editSubDesc, setEditSubDesc] = useState('');

  // Tag quick-add & edit draft
  const [tagsDraft, setTagsDraft] = useState('');
  const [showQuickTagInput, setShowQuickTagInput] = useState(false);
  const [quickTagText, setQuickTagText] = useState('');

  // Toast, confirm delete, uploads, lightbox
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [confirmDeleteSiteId, setConfirmDeleteSiteId] = useState<string | null>(null);
  const [uploadingShot, setUploadingShot] = useState(false);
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
    setSites(nextSites);
    saveTradingVaultLocal(nextSites);
    if (msg) flashSaved(msg);
    fetch('/api/orbit-777/trading-vault', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sites: nextSites }),
    }).catch(() => {});
  };

  const websitesCount = useMemo(
    () => sites.filter((s) => (s.entryType || 'website') === 'website').length,
    [sites]
  );
  const projectsCount = useMemo(
    () => sites.filter((s) => s.entryType === 'project').length,
    [sites]
  );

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

  const handleSwitchLeftEntryView = (nextView: TradingVaultEntryType) => {
    setLeftEntryView(nextView);
    const matching = sites.filter((s) => (s.entryType || 'website') === nextView);
    if (matching.length > 0 && !matching.some((s) => s.id === selectedSiteId)) {
      setSelectedSiteId(matching[0].id);
    }
  };

  const activeSite = useMemo(
    () => sites.find((s) => s.id === selectedSiteId) || sites[0] || null,
    [sites, selectedSiteId]
  );

  // Reset transient inputs & section filter pills when switching site
  useEffect(() => {
    if (!activeSite) return;
    setTagsDraft(activeSite.tags.join(', '));
    if (pendingSitePillRef.current !== null) {
      setSelectedPillKeys(pendingSitePillRef.current);
      pendingSitePillRef.current = null;
    } else {
      setSelectedPillKeys([]);
    }
    setExpandedLeftSiteIds((prev) =>
      prev[activeSite.id] ? prev : { ...prev, [activeSite.id]: true }
    );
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
    setConfirmDeleteSiteId(null);
    setShowAddAiRule(false);
    setShowAddAiCmd(false);
    setShowOverviewTaskForm(false);
    setOverviewTaskSectionId('');
    setOverviewTaskText('');
    setOverviewTaskEdit(null);
  }, [activeSite?.id]);

  // Keep selectedPillKeys valid if a section gets deleted
  useEffect(() => {
    if (!activeSite) return;
    const validIds = new Set<string>([
      WEBSITES_PILL_KEY,
      REPOS_PILL_KEY,
      IMAGES_PILL_KEY,
      TASKS_PILL_KEY,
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

  // Compute task progress across ALL sections
  const { activeStepsDone, activeStepsTotal, activeStepsPct } = useMemo(() => {
    if (!activeSite) {
      return { activeStepsDone: 0, activeStepsTotal: 0, activeStepsPct: 0 };
    }
    let done = 0;
    let total = 0;
    for (const sec of activeSite.sections || []) {
      for (const task of sec.tasks || []) {
        total += 1;
        if (task.done) done += 1;
      }
    }
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return { activeStepsDone: done, activeStepsTotal: total, activeStepsPct: pct };
  }, [activeSite]);

  // Navigation state:
  // In Overview (no left-tree folder selected), Note & Promemoria is always shown.
  // AI / MCP, Tasks, Repository, Website, and Immagini are independent multi-select toggles:
  // click to show, click again to hide, so the user sees only what they choose.
  const OVERVIEW_TOGGLE_KEYS = [
    AI_BRIDGE_PILL_KEY,
    TASKS_PILL_KEY,
    REPOS_PILL_KEY,
    WEBSITES_PILL_KEY,
    IMAGES_PILL_KEY,
  ];
  const isFolderSelected = selectedPillKeys.some(
    (k) => !OVERVIEW_TOGGLE_KEYS.includes(k)
  );
  const isOverviewSelected = !isFolderSelected;
  const isPillActive = (key: string) => selectedPillKeys.includes(key);

  const handleSelectOverviewTab = (key: string) => {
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

  type FolderPanel = 'notes' | 'howto' | 'tasks' | 'repo' | 'website' | 'images';
  const [activeFolderPanels, setActiveFolderPanels] = useState<FolderPanel[]>([]);

  const openFolderPanel = (panel: FolderPanel) => {
    setActiveFolderPanels((prev) => (prev.includes(panel) ? prev : [...prev, panel]));
  };

  const toggleFolderPanel = (panel: FolderPanel) => {
    setActiveFolderPanels((prev) =>
      prev.includes(panel) ? prev.filter((p) => p !== panel) : [...prev, panel]
    );
  };

  const activeFolderSummary = useMemo(() => {
    if (!activeSite || !isFolderSelected) return null;
    const sec = (activeSite.sections || []).find((s) =>
      selectedPillKeys.includes(s.id)
    );
    if (!sec) return null;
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
      notesCount: (activeSite.notes || []).filter((n) => n.sectionId === sec.id).length,
      howToCount: (sec.howTos || []).length,
      tasksCount: (sec.tasks || []).length,
      repoCount: websites.filter((w) => isRepositoryCompanion(w)).length,
      websiteCount: websites.filter((w) => !isRepositoryCompanion(w)).length,
      imagesCount,
    };
  }, [activeSite, isFolderSelected, selectedPillKeys]);

  // ── Create New Website or Project ──
  const handleOpenNewSiteInline = () => {
    setNewEntryType('website');
    setNewSiteName('');
    setNewSiteUrl('');
    setShowNewSiteBar(true);
  };

  const handleOpenNewProjectInline = () => {
    setNewEntryType('project');
    setNewSiteName('');
    setNewSiteUrl('');
    setShowNewSiteBar(true);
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
    setLeftEntryView(isProject ? 'project' : 'website');
    setSelectedSiteId(created.id);
    setExpandedLeftSiteIds((prev) => ({ ...prev, [created.id]: true }));
    setShowNewSiteBar(false);
    setNewSiteName('');
    setNewSiteUrl('');
  };

  const handleSelectLeftNode = (siteId: string, pillKey: string | null) => {
    setActiveFolderPanels([]);
    setExpandedLeftSiteIds((prev) => ({ ...prev, [siteId]: true }));
    if (
      pillKey &&
      pillKey !== WEBSITES_PILL_KEY &&
      pillKey !== REPOS_PILL_KEY &&
      pillKey !== IMAGES_PILL_KEY &&
      pillKey !== AI_BRIDGE_PILL_KEY
    ) {
      setCollapsedSectionIds((prev) => ({ ...prev, [pillKey]: false }));
    }
    if (activeSite?.id !== siteId) {
      pendingSitePillRef.current = pillKey ? [pillKey] : [];
      setSelectedSiteId(siteId);
    } else {
      setSelectedPillKeys(pillKey ? [pillKey] : []);
    }
  };

  const handleOpenNewFolderForSite = (siteId: string, parentId: string | null = null) => {
    setExpandedLeftSiteIds((prev) => ({ ...prev, [siteId]: true }));
    if (parentId) {
      setCollapsedLeftFolderIds((prev) => ({ ...prev, [parentId]: false }));
    }
    setNewSectionTitle('');
    setNewSectionDesc('');
    if (activeSite?.id !== siteId) {
      pendingOpenNewSectionRef.current = { parentId };
      pendingSitePillRef.current = parentId ? [parentId] : [];
      setSelectedSiteId(siteId);
    } else {
      setNewSectionParentId(parentId);
      setShowNewSectionBar(true);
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
    updateActiveSite(
      (site) => ({
        ...site,
        sections: (site.sections || [])
          .filter((sec) => sec.id !== sectionId)
          .map((sec) =>
            sec.parentId === sectionId ? { ...sec, parentId: undefined } : sec
          ),
      }),
      'Cartella eliminata'
    );
  };

  // Overview is a second view of the same section tasks, not a separate task store.
  const overviewSectionPath = (section: TradingSectionItem) => {
    const parts = [section.title];
    const seen = new Set([section.id]);
    let parentId = section.parentId;
    while (parentId && !seen.has(parentId)) {
      const parent = (activeSite?.sections || []).find((s) => s.id === parentId);
      if (!parent) break;
      seen.add(parent.id);
      parts.unshift(parent.title);
      parentId = parent.parentId;
    }
    return parts.join(' / ');
  };

  const openOverviewTaskForm = () => {
    const sections = activeSite?.sections || [];
    setOverviewTaskSectionId(sections.length === 1 ? sections[0].id : '');
    setOverviewTaskText('');
    setShowOverviewTaskForm(true);
  };

  const handleAddOverviewTask = (e: React.FormEvent) => {
    e.preventDefault();
    const text = overviewTaskText.trim();
    if (!activeSite || !text) return;
    const sections = activeSite.sections || [];
    if (sections.length && !sections.some((s) => s.id === overviewTaskSectionId)) return;
    const task: TradingChecklistItem = {
      id: `task-${Date.now()}`,
      text,
      done: false,
      substeps: [],
      images: [],
      websites: [],
    };
    updateActiveSite(
      (site) => ({
        ...site,
        sections: sections.length
          ? (site.sections || []).map((sec) =>
              sec.id === overviewTaskSectionId
                ? { ...sec, tasks: [...(sec.tasks || []), task] }
                : sec
            )
          : [{
              id: `sec-${Date.now()}`,
              title: 'TASKS',
              color: site.color,
              tasks: [task],
              howTos: [],
              images: [],
              websites: [],
            }],
      }),
      'Task aggiunta'
    );
    setShowOverviewTaskForm(false);
    setOverviewTaskText('');
    setOverviewTaskSectionId('');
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
      done: false,
      ...(resolvedHowToId ? { howToId: resolvedHowToId } : {}),
      substeps: [],
      images: [],
      websites: [],
    };
    updateActiveSite(
      (site) => ({
        ...site,
        sections: (site.sections || []).map((sec) =>
          sec.id === sectionId
            ? { ...sec, tasks: [...(sec.tasks || []), createdTask] }
            : sec
        ),
      }),
      resolvedHowToId ? 'Task aggiunta al Come Usarlo' : 'Task aggiunta'
    );
    if (isHowToForm) {
      setNewHowToTaskText('');
      setAddingTaskForHowToKey(null);
      if (resolvedHowToId) {
        setExpandedHowToIds((prev) => ({ ...prev, [resolvedHowToId]: true }));
      }
    } else {
      setNewTaskText('');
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
      (site) => ({
        ...site,
        sections: (site.sections || []).map((sec) =>
          sec.id === sectionId
            ? {
                ...sec,
                tasks: (sec.tasks || []).map((t) =>
                  t.id === taskId
                    ? { ...t, howToId: clean || undefined }
                    : t
                ),
              }
            : sec
        ),
      }),
      clean ? 'Task collegata al Come Usarlo' : 'Task spostata in Generali'
    );
    if (clean) {
      setExpandedHowToIds((prev) => ({ ...prev, [clean]: true }));
    }
  };

  const handleToggleTaskDone = (sectionId: string, taskId: string) => {
    updateActiveSite((site) => ({
      ...site,
      sections: (site.sections || []).map((sec) =>
        sec.id === sectionId
          ? {
              ...sec,
              tasks: (sec.tasks || []).map((t) =>
                t.id === taskId ? { ...t, done: !t.done } : t
              ),
            }
          : sec
      ),
    }));
  };

  const handleEditTaskText = (sectionId: string, taskId: string, text: string) => {
    updateActiveSite((site) => ({
      ...site,
      sections: (site.sections || []).map((sec) =>
        sec.id === sectionId
          ? {
              ...sec,
              tasks: (sec.tasks || []).map((t) =>
                t.id === taskId ? { ...t, text } : t
              ),
            }
          : sec
      ),
    }));
  };

  const handleDeleteTask = (sectionId: string, taskId: string) => {
    updateActiveSite(
      (site) => ({
        ...site,
        sections: (site.sections || []).map((sec) =>
          sec.id === sectionId
            ? { ...sec, tasks: (sec.tasks || []).filter((t) => t.id !== taskId) }
            : sec
        ),
      }),
      'Step eliminato'
    );
  };

  // ── Per-Section "Come Usarlo" / Multi-Step Quick Actions CRUD ──
  const handleAddHowTo = (e: React.FormEvent, sectionId: string) => {
    e.preventDefault();
    if (!activeSite) return;
    const title = newHowToTitle.trim();
    if (!title) return;
    const item: TradingSectionHowToItem = {
      id: `howto-${Date.now()}`,
      title,
      command: newHowToCommand.trim() || undefined,
      detail: newHowToDetail.trim() || undefined,
      steps: [],
    };
    updateActiveSite(
      (site) => ({
        ...site,
        sections: (site.sections || []).map((sec) =>
          sec.id === sectionId
            ? { ...sec, howTos: [...(sec.howTos || []), item] }
            : sec
        ),
      }),
      'Azione aggiunta'
    );
    setNewHowToTitle('');
    setNewHowToCommand('');
    setNewHowToDetail('');
    setAddingHowToForSectionId(null);
  };

  const handleEditHowTo = (
    sectionId: string,
    howToId: string,
    field: 'title' | 'command' | 'detail',
    value: string
  ) => {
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
    howToId: string
  ) => {
    e.preventDefault();
    const text = newHowToStepText.trim();
    if (!text) return;
    const cmd = newHowToStepCmd.trim() || undefined;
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
                        steps: [
                          ...(h.steps || []),
                          { id: `hstep-${Date.now()}`, text, command: cmd },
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

  const handleDeleteHowToStep = (
    sectionId: string,
    howToId: string,
    stepId: string
  ) => {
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

  // ── Sub-step CRUD inside a Task ──
  const handleAddSubstep = (e: React.FormEvent, sectionId: string, taskId: string) => {
    e.preventDefault();
    const text = newSubstepText.trim();
    if (!text) return;
    updateActiveSite(
      (site) => ({
        ...site,
        sections: (site.sections || []).map((sec) =>
          sec.id === sectionId
            ? {
                ...sec,
                tasks: (sec.tasks || []).map((t) =>
                  t.id === taskId
                    ? {
                        ...t,
                        substeps: [
                          ...(t.substeps || []),
                          { id: `sub-${Date.now()}`, text, done: false },
                        ],
                      }
                    : t
                ),
              }
            : sec
        ),
      }),
      'Sotto-step aggiunto'
    );
    setNewSubstepText('');
    setAddingSubstepForKey(null);
  };

  const handleToggleSubstep = (sectionId: string, taskId: string, subId: string) => {
    updateActiveSite((site) => ({
      ...site,
      sections: (site.sections || []).map((sec) =>
        sec.id === sectionId
          ? {
              ...sec,
              tasks: (sec.tasks || []).map((t) =>
                t.id === taskId
                  ? {
                      ...t,
                      substeps: (t.substeps || []).map((sb) =>
                        sb.id === subId ? { ...sb, done: !sb.done } : sb
                      ),
                    }
                  : t
              ),
            }
          : sec
      ),
    }));
  };

  const handleEditSubstepText = (
    sectionId: string,
    taskId: string,
    subId: string,
    text: string
  ) => {
    updateActiveSite((site) => ({
      ...site,
      sections: (site.sections || []).map((sec) =>
        sec.id === sectionId
          ? {
              ...sec,
              tasks: (sec.tasks || []).map((t) =>
                t.id === taskId
                  ? {
                      ...t,
                      substeps: (t.substeps || []).map((sb) =>
                        sb.id === subId ? { ...sb, text } : sb
                      ),
                    }
                  : t
              ),
            }
          : sec
      ),
    }));
  };

  const handleDeleteSubstep = (sectionId: string, taskId: string, subId: string) => {
    updateActiveSite(
      (site) => ({
        ...site,
        sections: (site.sections || []).map((sec) =>
          sec.id === sectionId
            ? {
                ...sec,
                tasks: (sec.tasks || []).map((t) =>
                  t.id === taskId
                    ? {
                        ...t,
                        substeps: (t.substeps || []).filter((sb) => sb.id !== subId),
                      }
                    : t
                ),
              }
            : sec
        ),
      }),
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
      (target.kind === 'section'
        ? addingLinkTarget.kind === 'section' &&
          (addingLinkTarget.group || 'website') === (target.group || 'website')
        : addingLinkTarget.kind === 'task' && addingLinkTarget.taskId === target.taskId);
    if (isSame) {
      setAddingLinkTarget(null);
      return;
    }
    const isRepoGroup = target.kind === 'section' && target.group === 'repo';
    setAddingLinkTarget(target);
    setLinkMode('external');
    setLinkPickId('');
    setLinkExtName('');
    setLinkExtUrl('');
    setLinkExtStatus('IN USO');
    setLinkExtKind(isRepoGroup ? 'repo' : 'auto');
    setLinkExtDesc('');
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
      if (
        (entry.description && !existing.description) ||
        (entry.kind && !existing.kind)
      ) {
        return companions.map((c, i) =>
          i === existingIdx
            ? {
                ...c,
                kind: c.kind || entry.kind,
                description: c.description || entry.description,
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

    const entry = buildCompanionFromForm(
      linkMode,
      linkPickId,
      linkExtName,
      linkExtUrl,
      linkExtStatus,
      existingCount,
      linkExtKind,
      linkExtDesc
    );
    if (!entry) return;

    if (addingLinkTarget.kind === 'section') {
      const secId = addingLinkTarget.sectionId;
      updateActiveSite(
        (site) => ({
          ...site,
          companions: mergeCompanionIfMissing(site.companions || [], entry),
          sections: (site.sections || []).map((s) =>
            s.id === secId
              ? { ...s, websites: [...(s.websites || []), entry] }
              : s
          ),
        }),
        'Website aggiunto alla sezione'
      );
    } else {
      const { sectionId, taskId } = addingLinkTarget;
      updateActiveSite(
        (site) => ({
          ...site,
          companions: mergeCompanionIfMissing(site.companions || [], entry),
          sections: (site.sections || []).map((s) =>
            s.id === sectionId
              ? {
                  ...s,
                  tasks: (s.tasks || []).map((t) =>
                    t.id === taskId
                      ? { ...t, websites: [...(t.websites || []), entry] }
                      : t
                  ),
                }
              : s
          ),
        }),
        'Website aggiunto allo step'
      );
    }
    setAddingLinkTarget(null);
    setLinkExtName('');
    setLinkExtUrl('');
    setLinkExtKind('auto');
    setLinkExtDesc('');
  };

  const handleRemoveSectionWebsite = (
    sectionId: string,
    target: TradingCompanionSite
  ) => {
    const key = normalizeWebsiteKey(target);
    updateActiveSite(
      (site) => ({
        ...site,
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
            : s
        ),
      }),
      'Website rimosso'
    );
  };

  const handleRemoveTaskWebsite = (sectionId: string, taskId: string, linkId: string) => {
    updateActiveSite(
      (site) => ({
        ...site,
        sections: (site.sections || []).map((s) =>
          s.id === sectionId
            ? {
                ...s,
                tasks: (s.tasks || []).map((t) =>
                  t.id === taskId
                    ? { ...t, websites: (t.websites || []).filter((w) => w.id !== linkId) }
                    : t
                ),
              }
            : s
        ),
      }),
      'Website rimosso'
    );
  };

  // ── Shared Photo Upload Handler (General, Section, or Task) ──
  const triggerPhotoUpload = (target: UploadTarget) => {
    uploadTargetRef.current = target;
    sharedPhotoInputRef.current?.click();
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
      };

      if (target.kind === 'general') {
        updateActiveSite(
          (site) => ({
            ...site,
            gallery: [...(site.gallery || []), newImg],
          }),
          'Foto aggiunta'
        );
        setOvNotesOpen(true);
      } else if (target.kind === 'section') {
        updateActiveSite(
          (site) => ({
            ...site,
            sections: (site.sections || []).map((s) =>
              s.id === target.sectionId
                ? { ...s, images: [...(s.images || []), newImg] }
                : s
            ),
          }),
          'Foto aggiunta alla sezione'
        );
        setCollapsedSectionIds((prev) => ({ ...prev, [target.sectionId]: false }));
        setSecNotesOpenMap((prev) => ({ ...prev, [target.sectionId]: true }));
      } else {
        updateActiveSite(
          (site) => ({
            ...site,
            sections: (site.sections || []).map((s) =>
              s.id === target.sectionId
                ? {
                    ...s,
                    tasks: (s.tasks || []).map((t) =>
                      t.id === target.taskId
                        ? { ...t, images: [...(t.images || []), newImg] }
                        : t
                    ),
                  }
                : s
            ),
          }),
          'Foto aggiunta allo step'
        );
        setCollapsedSectionIds((prev) => ({ ...prev, [target.sectionId]: false }));
        setExpandedTaskIds((prev) => ({ ...prev, [target.taskId]: true }));
      }
    } finally {
      setUploadingShot(false);
      if (sharedPhotoInputRef.current) sharedPhotoInputRef.current.value = '';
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
      (site) => ({
        ...site,
        sections: (site.sections || []).map((s) =>
          s.id === sectionId
            ? {
                ...s,
                tasks: (s.tasks || []).map((t) =>
                  t.id === taskId
                    ? { ...t, images: (t.images || []).filter((img) => img.id !== imgId) }
                    : t
                ),
              }
            : s
        ),
      }),
      'Foto rimossa'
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
    updateActiveSite(
      (site) => ({
        ...site,
        notes: [
          {
            id: `note-${Date.now()}`,
            dateLabel: label,
            text,
            tone: inferredTone,
            sectionId: targetSecId || undefined,
          },
          ...(site.notes || []),
        ],
      }),
      'Nota aggiunta'
    );
    setNewNoteText('');
    setNewNoteLabel('');
    setNewNoteTone('default');
    setNewNoteSectionId('');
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
  const allSiteWebsites = useMemo(() => {
    if (!activeSite) return [];
    const byKey = new Map<string, TradingCompanionSite>();
    const list: TradingCompanionSite[] = [];
    const pushUnique = (w: TradingCompanionSite) => {
      const key = normalizeWebsiteKey(w);
      const prev = byKey.get(key);
      if (prev) {
        if ((!prev.description && w.description) || (!prev.kind && w.kind)) {
          const merged: TradingCompanionSite = {
            ...prev,
            kind: prev.kind || w.kind,
            description: prev.description || w.description,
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
    for (const sec of activeSite.sections || []) {
      for (const w of sec.websites || []) pushUnique(w);
      for (const t of sec.tasks || []) {
        for (const w of t.websites || []) pushUnique(w);
      }
    }
    return list;
  }, [activeSite]);

  const allSiteOnlyWebsites = useMemo(
    () => allSiteWebsites.filter((w) => !isRepositoryCompanion(w)),
    [allSiteWebsites]
  );

  const allSiteRepositories = useMemo(
    () => allSiteWebsites.filter((w) => isRepositoryCompanion(w)),
    [allSiteWebsites]
  );

  // Unified deduplicated list of ALL images for this site (Generale + Sections + Tasks)
  type AggregatedImageEntry = {
    key: string;
    img: TradingGalleryImage;
    originKind: 'general' | 'section' | 'task';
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
    for (const sec of activeSite.sections || []) {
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
    return list;
  }, [activeSite]);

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
    if (entry.originKind === 'general') {
      handleRemoveGalleryImage(entry.img.id);
    } else if (entry.originKind === 'section' && entry.sectionId) {
      handleRemoveSectionImage(entry.sectionId, entry.img.id);
    } else if (entry.originKind === 'task' && entry.sectionId && entry.taskId) {
      handleRemoveTaskImage(entry.sectionId, entry.taskId, entry.img.id);
    }
  };

  const renderGalleryImageCard = (entry: AggregatedImageEntry) => (
    <div key={entry.key} className="tvw-film-card is-sm">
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
        <img src={entry.img.url} alt={entry.img.caption} />
        <span className="tvw-zoom-pill">
          <Maximize2 size={10} /> Zoom
        </span>
      </button>
      {entry.tagLabel && (
        <button
          type="button"
          className="tvw-img-origin-tag"
          style={{ '--tag-accent': entry.tagColor || '#a3ff12' } as React.CSSProperties}
          title={
            entry.originKind === 'task'
              ? `Task: ${entry.tagLabel} — clicca per aprire`
              : `Sezione: ${entry.tagLabel}`
          }
          onClick={(e) => {
            e.stopPropagation();
            handleJumpToImageOrigin(entry);
          }}
        >
          <span
            className="tvw-img-origin-dot"
            style={{ background: entry.tagColor || '#a3ff12' }}
          />
          <span className="tvw-img-origin-text">{entry.tagLabel}</span>
        </button>
      )}
      <button
        type="button"
        className="tvw-film-del"
        title="Elimina immagine"
        onClick={() => handleRemoveAggregatedImage(entry)}
      >
        <X size={11} />
      </button>
    </div>
  );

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
    setAddCompanionTarget(target);
  };

  const handleAddCompanion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSite) return;
    const entry = buildCompanionFromForm(
      companionMode,
      companionPickId || availableVaultCompanions[0]?.id || '',
      companionExtName,
      companionExtUrl,
      companionExtStatus,
      allSiteWebsites.length,
      companionExtKind,
      companionExtDesc
    );
    if (!entry) return;
    const isRepo = isRepositoryCompanion(entry);
    updateActiveSite(
      (site) => ({
        ...site,
        companions: mergeCompanionIfMissing(site.companions || [], entry),
      }),
      isRepo ? 'Repository collegato' : 'Sito collegato'
    );
    setCompanionPickId('');
    setCompanionExtName('');
    setCompanionExtUrl('');
    setCompanionExtKind('auto');
    setCompanionExtDesc('');
    setAddCompanionTarget(null);
  };

  const handleStartEditCompanion = (comp: TradingCompanionSite) => {
    const key = normalizeWebsiteKey(comp);
    setEditingCompanionKey(key);
    setEditCompName(comp.name);
    setEditCompUrl(comp.url);
    setEditCompKind(comp.kind || inferCompanionKind(comp.url, comp.name));
    setEditCompStatus(comp.status);
    setEditCompDesc(comp.description || '');
  };

  const handleSaveEditedCompanion = (e: React.FormEvent, original: TradingCompanionSite) => {
    e.preventDefault();
    const origKey = normalizeWebsiteKey(original);
    const rawUrl = editCompUrl.trim() || original.url;
    const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const cleanName = editCompName.trim() || original.name;
    const cleanDesc = editCompDesc.trim();

    const patchItem = (item: TradingCompanionSite): TradingCompanionSite =>
      normalizeWebsiteKey(item) === origKey
        ? {
            ...item,
            name: cleanName,
            url: normalizedUrl,
            kind: editCompKind,
            status: editCompStatus,
            description: cleanDesc,
          }
        : item;

    updateActiveSite(
      (site) => ({
        ...site,
        companions: (site.companions || []).map(patchItem),
        sections: (site.sections || []).map((s) => ({
          ...s,
          websites: (s.websites || []).map(patchItem),
          tasks: (s.tasks || []).map((t) => ({
            ...t,
            websites: (t.websites || []).map(patchItem),
          })),
        })),
      }),
      'Scheda link aggiornata'
    );
    setEditingCompanionKey(null);
  };

  const handleRemoveTopWebsite = (target: TradingCompanionSite) => {
    const key = normalizeWebsiteKey(target);
    updateActiveSite(
      (site) => ({
        ...site,
        companions: (site.companions || []).filter(
          (c) => normalizeWebsiteKey(c) !== key
        ),
        sections: (site.sections || []).map((s) => ({
          ...s,
          websites: (s.websites || []).filter((w) => normalizeWebsiteKey(w) !== key),
          tasks: (s.tasks || []).map((t) => ({
            ...t,
            websites: (t.websites || []).filter((w) => normalizeWebsiteKey(w) !== key),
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
    if (toAdd.length > 0) {
      const nextTags = [...activeSite.tags, ...toAdd];
      updateActiveSite((site) => ({ ...site, tags: nextTags }), 'Tag aggiunto');
      setTagsDraft(nextTags.join(', '));
    }
    setQuickTagText('');
  };

  const handleDeleteTag = (tagToRemove: string) => {
    if (!activeSite) return;
    const nextTags = activeSite.tags.filter((t) => t !== tagToRemove);
    updateActiveSite((site) => ({ ...site, tags: nextTags }), 'Tag eliminato');
    setTagsDraft(nextTags.join(', '));
  };

  // ── Delete / Restore Sites ──
  const handleDeleteSite = (id: string) => {
    const next = sites.filter((s) => s.id !== id);
    persistSites(next, 'Sito eliminato');
    if (selectedSiteId === id) {
      setSelectedSiteId(next[0]?.id || '');
    }
    setConfirmDeleteSiteId(null);
    setIsEditMode(false);
  };

  const handleRestoreDefaults = () => {
    persistSites(DEFAULT_TRADING_VAULT_SITES, 'Siti ripristinati');
    setSelectedSiteId(DEFAULT_TRADING_VAULT_SITES[0].id);
  };

  // ── Helper Renderers ──
  const renderStatusPill = (status: TradingSiteStatus) => {
    const cls =
      status === 'IN USO'
        ? 'is-inuso'
        : status === 'DA TESTARE'
          ? 'is-test'
          : 'is-evolved';
    const label =
      status === 'IN USO'
        ? 'In Uso'
        : status === 'DA TESTARE'
          ? 'Da Testare'
          : 'Evoluto / Ref';
    return <span className={`tvw-status-pill ${cls}`}>{label}</span>;
  };

  const renderEditableTagPills = () => {
    if (!activeSite) return null;
    return (
      <>
        <span className="tvw-phase-chip">{activeSite.phase}</span>
        {activeSite.tags.map((tag) => (
          <span key={tag} className="tvw-tag-chip is-removable">
            <span>{tag}</span>
            <button
              type="button"
              className="tvw-tag-del-x"
              title={`Elimina tag "${tag}"`}
              aria-label={`Elimina tag ${tag}`}
              onClick={() => handleDeleteTag(tag)}
            >
              <X size={11} />
            </button>
          </span>
        ))}
        {showQuickTagInput ? (
          <form className="tvw-quick-tag-form" onSubmit={handleAddQuickTags}>
            <input
              type="text"
              value={quickTagText}
              onChange={(e) => setQuickTagText(e.target.value)}
              placeholder="tag1, tag2..."
              autoFocus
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

  const renderAttachedWebsiteCard = (
    comp: TradingCompanionSite,
    onRemove: () => void,
    compact = false
  ) => {
    const linkedVaultSite = comp.linkedSiteId
      ? sites.find((s) => s.id === comp.linkedSiteId)
      : undefined;
    const displayName = linkedVaultSite?.name || comp.name;
    const displayUrl = linkedVaultSite?.url || comp.url;
    const displayColor = linkedVaultSite?.color || comp.color;
    const displayBadge = linkedVaultSite?.badge || comp.badge;
    const displayStatus = linkedVaultSite?.status || comp.status;
    const displayKind: TradingCompanionKind =
      comp.kind || inferCompanionKind(displayUrl, displayName);
    const displayDesc = comp.description?.trim() || linkedVaultSite?.howShort?.trim() || '';
    const compKey = normalizeWebsiteKey(comp);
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
            <select
              value={editCompStatus}
              onChange={(e) => setEditCompStatus(e.target.value as TradingSiteStatus)}
              aria-label="Stato"
            >
              <option value="IN USO">In Uso</option>
              <option value="DA TESTARE">Da Testare</option>
              <option value="EVOLUTO">Evoluto / Ref</option>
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
        className={`tvw-site-row tvw-companion-card ${compact ? 'is-step-link' : 'is-rich'}`}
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
                  {renderStatusPill(displayStatus)}
                </div>
              </div>
            </div>
          </div>
        )}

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
          onClick={() => setAddingLinkTarget(null)}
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
  const renderSectionsStack = () => {
    if (!activeSite) return null;
    const allSections = activeSite.sections || [];
    const visibleSections = allSections.filter((sec) =>
      selectedPillKeys.includes(sec.id)
    );

    if (visibleSections.length === 0) return null;

    return (
      <div className="tvw-sec-stack">
        {visibleSections.map((sec) => {
          const isSecOpen = !collapsedSectionIds[sec.id];
          const secTasks = sec.tasks || [];
          const secDone = secTasks.filter((t) => t.done).length;
          const secHowTos = sec.howTos || [];
          const secImages = sec.images || [];
          const secAllImages: AggregatedImageEntry[] = (() => {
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
            return list;
          })();
          const secWebsites = (() => {
            const seen = new Set<string>();
            const list: TradingCompanionSite[] = [];
            const push = (w: TradingCompanionSite) => {
              const k = normalizeWebsiteKey(w);
              if (seen.has(k)) return;
              seen.add(k);
              list.push(w);
            };
            for (const w of sec.websites || []) push(w);
            for (const t of secTasks) {
              for (const w of t.websites || []) push(w);
            }
            return list;
          })();
          const secNotes = (activeSite.notes || []).filter(
            (n) => n.sectionId === sec.id
          );
          const isAddingTaskHere = addingTaskForSectionId === sec.id;
          const isAddingNoteHere = addingNoteForSectionId === sec.id;
          const isAddingHowToHere = addingHowToForSectionId === sec.id;
          const isSecNotesOpen =
            sec.id in secNotesOpenMap ? secNotesOpenMap[sec.id] : true;
          const isSecImagesOpen =
            sec.id in secImagesOpenMap ? secImagesOpenMap[sec.id] : true;
          const isSecHowToOpen =
            sec.id in secHowToOpenMap
              ? secHowToOpenMap[sec.id]
              : secHowTos.length > 0 || isAddingHowToHere;
          const showNotesUnderSection = true;
          const isAddingLinkToSec =
            addingLinkTarget?.kind === 'section' &&
            addingLinkTarget.sectionId === sec.id;
          const isAddingWebsiteToSec =
            isAddingLinkToSec && (addingLinkTarget.group || 'website') === 'website';
          const isAddingRepoToSec =
            isAddingLinkToSec && addingLinkTarget.group === 'repo';
          const secSiteLinks = secWebsites.filter((w) => !isRepositoryCompanion(w));
          const secRepoLinks = secWebsites.filter((w) => isRepositoryCompanion(w));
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
          const childSubfolders = allSections.filter((c) => c.parentId === sec.id);

          const howToIdSet = new Set(secHowTos.map((h) => h.id));
          const unassignedTasks = secTasks.filter(
            (t) => !t.howToId || !howToIdSet.has(t.howToId)
          );

          const renderSectionTaskCard = (task: TradingChecklistItem) => {
                        const substeps = task.substeps || [];
                        const websites = task.websites || [];
                        const images = task.images || [];
                        const taskKey = `${sec.id}::${task.id}`;
                        const isAddingSubHere = addingSubstepForKey === taskKey;
                        const isAddingLinkHere =
                          addingLinkTarget?.kind === 'task' &&
                          addingLinkTarget.sectionId === sec.id &&
                          addingLinkTarget.taskId === task.id;
                        const expanded =
                          isTaskExpanded(task) || isAddingSubHere || isAddingLinkHere;

                        const totalItems =
                          substeps.length + websites.length + images.length;

                        return (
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
                                        websites.length > 0 ? 'has-items' : ''
                                      }`}
                                      title="Website collegati a questo step"
                                    >
                                      <Globe size={11} />
                                      {websites.length}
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
                                    <option value="">Generale</option>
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
                                    isAddingLinkHere ? 'is-open' : ''
                                  }`}
                                  title="Collega un website a questo step"
                                  onClick={() =>
                                    handleOpenLinkTarget({
                                      kind: 'task',
                                      sectionId: sec.id,
                                      taskId: task.id,
                                    })
                                  }
                                >
                                  <Plus size={11} /> Sito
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
                                  <div className="tvw-task-col-label">SOTTO-STEP</div>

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
                                      {substeps.map((sub) => (
                                        <div
                                          key={sub.id}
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
                                      ))}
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

                                {/* RIGHT COL: WEBSITE & IMMAGINI DI QUESTO STEP */}
                                <div className="tvw-task-col is-media">
                                  <div className="tvw-task-col-label is-cyan">
                                    WEBSITE &amp; IMMAGINI DI QUESTO STEP
                                  </div>

                                  {isAddingLinkHere &&
                                    renderInlineLinkAdderForm('COLLEGA WEBSITE A QUESTO STEP')}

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
                                            })
                                          }
                                        >
                                          + Sito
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
                                          {images.map((img) => (
                                            <div
                                              key={img.id}
                                              className="tvw-task-img-card"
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
                                                <img src={img.url} alt={img.caption} />
                                                <div className="tvw-task-img-overlay">
                                                  <span className="tvw-task-img-cap">
                                                    {img.caption}
                                                  </span>
                                                  <span className="tvw-zoom-pill">
                                                    <Maximize2 size={10} /> Zoom
                                                  </span>
                                                </div>
                                              </button>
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
                        );
          };

          return (
            <section
              key={sec.id}
              id={`tvw-sec-${sec.id}`}
              className={`tvw-sec-card tvw-sec-folder ${isSecOpen ? 'is-open' : ''} ${
                parentSec ? 'is-subfolder' : ''
              }`}
              style={{
                borderColor: isSecOpen ? `${sec.color}77` : `${sec.color}30`,
              }}
              aria-label={`Sezione ${sec.title}`}
            >
              {/* ── ORBIT FOLDER HEADER BAR ── */}
              <div className="tvw-sec-head tvw-sec-folder-head">
                <div className="tvw-sec-head-left">
                  {secPrimaryRepo ? (
                    <button
                      type="button"
                      className="tvw-sec-repo-ico-btn"
                      aria-expanded={isSecOpen}
                      onClick={() =>
                        setCollapsedSectionIds((prev) => ({
                          ...prev,
                          [sec.id]: isSecOpen,
                        }))
                      }
                      title={isSecOpen ? 'Chiudi cartella sezione' : 'Apri cartella sezione'}
                    >
                      <SiteFaviconBadge
                        url={secPrimaryRepo.url}
                        badge={secPrimaryRepo.badge || sec.title.slice(0, 2).toUpperCase()}
                        name={secPrimaryRepo.name || sec.title}
                        color={sec.color}
                        size="sm"
                      />
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="tvw-folder-ico tvw-sec-folder-ico"
                      style={{
                        background: `${sec.color}24`,
                        color: sec.color,
                        borderColor: `${sec.color}66`,
                      }}
                      aria-expanded={isSecOpen}
                      onClick={() =>
                        setCollapsedSectionIds((prev) => ({
                          ...prev,
                          [sec.id]: isSecOpen,
                        }))
                      }
                      title={isSecOpen ? 'Chiudi cartella sezione' : 'Apri cartella sezione'}
                    >
                      {isSecOpen ? <FolderOpen size={15} /> : <Folder size={15} />}
                    </button>
                  )}

                  {isEditMode ? (
                    <div className="tvw-sec-head-edit">
                      {parentSec && (
                        <button
                          type="button"
                          className="tvw-sec-parent-crumb"
                          title={`Torna alla cartella padre "${parentSec.title}"`}
                          onClick={() => handleSelectLeftNode(activeSite.id, parentSec.id)}
                        >
                          <Folder size={11} />
                          <span>{parentSec.title}</span>
                          <ChevronRight size={11} />
                        </button>
                      )}
                      <input
                        type="text"
                        className="tvw-direct-input tvw-sec-title-input"
                        value={sec.title}
                        onChange={(e) =>
                          handleUpdateSectionField(sec.id, 'title', e.target.value)
                        }
                        placeholder="Nome sezione..."
                      />
                      <input
                        type="text"
                        className="tvw-direct-input tvw-sec-desc-input"
                        value={sec.description || ''}
                        onChange={(e) =>
                          handleUpdateSectionField(sec.id, 'description', e.target.value)
                        }
                        placeholder="Descrizione breve (opzionale)..."
                      />
                    </div>
                  ) : secPrimaryRepo ? (
                    <div className="tvw-sec-repo-head-main">
                      <div className="tvw-sec-repo-head-row1">
                        {parentSec && (
                          <button
                            type="button"
                            className="tvw-sec-parent-crumb"
                            title={`Torna alla cartella padre "${parentSec.title}"`}
                            onClick={() => handleSelectLeftNode(activeSite.id, parentSec.id)}
                          >
                            <Folder size={11} />
                            <span>{parentSec.title}</span>
                            <ChevronRight size={11} />
                          </button>
                        )}
                        <span className="tvw-sec-title">{sec.title}</span>
                        <span className={`tvw-kind-badge is-${secPrimaryRepoKind}`}>
                          {secRepoKindLabelMap[secPrimaryRepoKind]}
                        </span>
                        {renderStatusPill(secPrimaryRepo.status)}
                        <a
                          href={secPrimaryRepo.url}
                          target="_blank"
                          rel="noreferrer"
                          className="tvw-row-edit-btn"
                          title={`Apri ${secPrimaryRepo.url}`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <ExternalLink size={12} />
                        </a>
                        {secNotes.length > 0 && (
                          <span
                            className="tvw-sec-note-pill"
                            title={`${secNotes.length} ${secNotes.length === 1 ? 'nota collegata' : 'note collegate'}`}
                          >
                            {secNotes.length} {secNotes.length === 1 ? 'nota' : 'note'}
                          </span>
                        )}
                      </div>
                      <div className="tvw-sec-repo-head-row2">
                        <a
                          href={secPrimaryRepo.url}
                          target="_blank"
                          rel="noreferrer"
                          className="tvw-sec-repo-domain-link"
                          title={`Apri ${secPrimaryRepo.url}`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {extractTradingDomain(secPrimaryRepo.url)}
                        </a>
                        {sec.description && (
                          <span className="tvw-sec-desc">— {sec.description}</span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <>
                      {parentSec && (
                        <button
                          type="button"
                          className="tvw-sec-parent-crumb"
                          title={`Torna alla cartella padre "${parentSec.title}"`}
                          onClick={() => handleSelectLeftNode(activeSite.id, parentSec.id)}
                        >
                          <Folder size={11} />
                          <span>{parentSec.title}</span>
                          <ChevronRight size={11} />
                        </button>
                      )}
                      <button
                        type="button"
                        className="tvw-sec-title-btn"
                        onClick={() =>
                          setCollapsedSectionIds((prev) => ({
                            ...prev,
                            [sec.id]: isSecOpen,
                          }))
                        }
                      >
                        <span className="tvw-sec-title">{sec.title}</span>
                        {sec.description && (
                          <span className="tvw-sec-desc">— {sec.description}</span>
                        )}
                        {secNotes.length > 0 && (
                          <span
                            className="tvw-sec-note-pill"
                            title={`${secNotes.length} ${secNotes.length === 1 ? 'nota collegata' : 'note collegate'}`}
                          >
                            {secNotes.length} {secNotes.length === 1 ? 'nota' : 'note'}
                          </span>
                        )}
                      </button>
                    </>
                  )}
                </div>

                <div className="tvw-sec-head-actions">
                  {!sec.parentId && (
                    <button
                      type="button"
                      className="tvw-sec-act-btn"
                      title={`Crea una sotto-cartella dentro "${sec.title}"`}
                      onClick={() => handleOpenNewFolderForSite(activeSite.id, sec.id)}
                    >
                      <Plus size={12} /> Sotto-cartella
                    </button>
                  )}
                  <button
                    type="button"
                    className="tvw-sec-act-btn"
                    disabled={uploadingShot}
                    title="Allega immagine a questa sezione"
                    onClick={() => {
                      setActiveFolderPanels((prev) =>
                        prev.includes('images') ? prev : [...prev, 'images']
                      );
                      setSecImagesOpenMap((prev) => ({ ...prev, [sec.id]: true }));
                      triggerPhotoUpload({ kind: 'section', sectionId: sec.id });
                    }}
                  >
                    <Plus size={12} /> Foto
                  </button>
                  <button
                    type="button"
                    className={`tvw-sec-act-btn ${isAddingLinkToSec ? 'is-open' : ''}`}
                    title="Collega un website a questa sezione"
                    onClick={() => {
                      setActiveFolderPanels((prev) =>
                        prev.includes('website') ? prev : [...prev, 'website']
                      );
                      handleOpenLinkTarget({ kind: 'section', sectionId: sec.id });
                    }}
                  >
                    <Plus size={12} /> Website
                  </button>
                  <button
                    type="button"
                    className={`tvw-sec-act-btn is-accent ${isAddingTaskHere ? 'is-open' : ''}`}
                    title="Aggiungi un nuovo step/task in questa sezione"
                    onClick={() => {
                      setCollapsedSectionIds((prev) => ({ ...prev, [sec.id]: false }));
                      openFolderPanel('tasks');
                      setAddingTaskForSectionId(isAddingTaskHere ? null : sec.id);
                      setNewTaskText('');
                    }}
                  >
                    <Plus size={12} /> Step
                  </button>
                  <button
                    type="button"
                    className="tvw-row-del-btn"
                    title={`Elimina sezione "${sec.title}"`}
                    onClick={() => handleDeleteSection(sec.id)}
                  >
                    <Trash2 size={13} />
                  </button>
                  <button
                    type="button"
                    className="tvw-folder-count"
                    style={{
                      background: `${sec.color}24`,
                      color: sec.color,
                      borderColor: `${sec.color}66`,
                    }}
                    aria-expanded={isSecOpen}
                    title={isSecOpen ? 'Chiudi cartella sezione' : 'Apri cartella sezione'}
                    onClick={() =>
                      setCollapsedSectionIds((prev) => ({
                        ...prev,
                        [sec.id]: isSecOpen,
                      }))
                    }
                  >
                    <span>
                      {secDone}/{secTasks.length}
                    </span>
                    {isSecOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                  </button>
                </div>
              </div>

              {isSecOpen && (
                <div className="tvw-sec-body">
                  {/* SUBFOLDERS STRIP (when a parent folder contains sub-folders) */}
                  {childSubfolders.length > 0 && (
                    <div className="tvw-sec-substrip tvw-subfolders-strip">
                      <div className="tvw-subfolders-head">
                        <span className="tvw-sec-mini-label">
                          <Folder size={12} /> SOTTO-CARTELLE ({childSubfolders.length})
                        </span>
                        <button
                          type="button"
                          className="tvw-sec-act-btn is-sm"
                          onClick={() => handleOpenNewFolderForSite(activeSite.id, sec.id)}
                        >
                          <Plus size={11} /> Nuova sotto-cartella
                        </button>
                      </div>
                      <div className="tvw-subfolders-grid">
                        {childSubfolders.map((sub) => {
                          const subDone = (sub.tasks || []).filter((t) => t.done).length;
                          const subTotal = (sub.tasks || []).length;
                          const subWebsites = sub.websites || [];
                          const subLinks = subWebsites.length;
                          const primaryLink =
                            subWebsites.find((w) => /github\.com/i.test(w.url || '')) ||
                            subWebsites[0];
                          const subKind: TradingCompanionKind | null = primaryLink
                            ? primaryLink.kind ||
                              inferCompanionKind(primaryLink.url, primaryLink.name)
                            : null;
                          const kindLabelMap: Record<TradingCompanionKind, string> = {
                            mcp: 'MCP',
                            repo: 'Repo',
                            skill: 'Skill',
                            sito: 'Sito',
                          };
                          const isEditingSub = editingSubfolderId === sub.id;

                          if (isEditingSub) {
                            return (
                              <form
                                key={sub.id}
                                className="tvw-companion-card tvw-companion-edit-card"
                                style={{ borderColor: `${sub.color}aa` }}
                                onClick={(e) => e.stopPropagation()}
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  const cleanTitle = editSubTitle.trim();
                                  if (!cleanTitle) return;
                                  updateActiveSite(
                                    (site) => ({
                                      ...site,
                                      sections: (site.sections || []).map((item) =>
                                        item.id === sub.id
                                          ? {
                                              ...item,
                                              title: cleanTitle,
                                              description: editSubDesc.trim(),
                                            }
                                          : item
                                      ),
                                    }),
                                    'Sotto-cartella aggiornata'
                                  );
                                  setEditingSubfolderId(null);
                                }}
                              >
                                <input
                                  required
                                  value={editSubTitle}
                                  onChange={(e) => setEditSubTitle(e.target.value)}
                                  placeholder="Nome sotto-cartella *"
                                  autoFocus
                                />
                                <textarea
                                  rows={2}
                                  value={editSubDesc}
                                  onChange={(e) => setEditSubDesc(e.target.value)}
                                  placeholder="Descrizione sotto-cartella..."
                                />
                                <div className="tvw-companion-edit-actions">
                                  <button
                                    type="button"
                                    className="tvw-btn-outline is-xs"
                                    onClick={() => setEditingSubfolderId(null)}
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
                              key={sub.id}
                              role="button"
                              tabIndex={0}
                              className="tvw-site-row tvw-companion-card is-rich tvw-subfolder-rich-card"
                              style={{ borderColor: `${sub.color}77` }}
                              title={`Apri sotto-cartella ${sub.title}`}
                              onClick={() => handleSelectLeftNode(activeSite.id, sub.id)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  handleSelectLeftNode(activeSite.id, sub.id);
                                }
                              }}
                            >
                              <div className="tvw-companion-card-top is-rich-head">
                                {primaryLink?.url ? (
                                  <SiteFaviconBadge
                                    url={primaryLink.url}
                                    badge={primaryLink.badge || sub.title.slice(0, 2).toUpperCase()}
                                    name={sub.title}
                                    color={sub.color}
                                    size="sm"
                                  />
                                ) : (
                                  <span
                                    className="tvw-subfolder-rich-ico"
                                    style={{
                                      borderColor: `${sub.color}88`,
                                      background: `${sub.color}1c`,
                                      color: sub.color,
                                    }}
                                  >
                                    <FolderOpen size={15} />
                                  </span>
                                )}

                                <div className="tvw-companion-head-main">
                                  <div className="tvw-companion-head-row1">
                                    <span className="tvw-site-row-name" title={sub.title}>
                                      {sub.title}
                                    </span>
                                    <div className="tvw-companion-actions">
                                      <button
                                        type="button"
                                        className="tvw-row-edit-btn"
                                        title="Modifica nome e descrizione"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setEditingSubfolderId(sub.id);
                                          setEditSubTitle(sub.title);
                                          setEditSubDesc(sub.description || '');
                                        }}
                                      >
                                        <Edit3 size={12} />
                                      </button>
                                      {primaryLink?.url ? (
                                        <a
                                          href={primaryLink.url}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="tvw-row-edit-btn"
                                          title={`Apri ${primaryLink.url}`}
                                          onClick={(e) => e.stopPropagation()}
                                        >
                                          <ExternalLink size={12} />
                                        </a>
                                      ) : (
                                        <button
                                          type="button"
                                          className="tvw-row-edit-btn"
                                          title={`Apri ${sub.title}`}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleSelectLeftNode(activeSite.id, sub.id);
                                          }}
                                        >
                                          <ExternalLink size={12} />
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        className="tvw-row-del-btn"
                                        title="Elimina sotto-cartella"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleDeleteSection(sub.id);
                                        }}
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    </div>
                                  </div>

                                  <div className="tvw-companion-head-row2">
                                    <span
                                      className="tvw-site-row-domain"
                                      title={primaryLink?.url || sub.title}
                                    >
                                      {primaryLink?.url
                                        ? extractTradingDomain(primaryLink.url)
                                        : subLinks > 0
                                          ? `${subLinks} link`
                                          : 'Sotto-cartella'}
                                    </span>
                                    <div className="tvw-companion-meta-pills">
                                      {subKind ? (
                                        <span className={`tvw-kind-badge is-${subKind}`}>
                                          {kindLabelMap[subKind]}
                                        </span>
                                      ) : (
                                        <span className="tvw-kind-badge">DIR</span>
                                      )}
                                      {primaryLink?.status ? (
                                        renderStatusPill(primaryLink.status)
                                      ) : subTotal > 0 ? (
                                        <span className="tvw-status-pill is-inuso">
                                          {subDone}/{subTotal}
                                        </span>
                                      ) : null}
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {sub.description ? (
                                <div className="tvw-companion-desc" title={sub.description}>
                                  {sub.description}
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  className="tvw-companion-desc-add"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingSubfolderId(sub.id);
                                    setEditSubTitle(sub.title);
                                    setEditSubDesc('');
                                  }}
                                >
                                  + Descrivi cosa ci puoi fare...
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* 1° · NOTE & PROMEMORIA DELLA SEZIONE (Full width) */}
                  {activeFolderPanels.includes('notes') && (
                    <div
                      className="tvw-sec-substrip"
                      aria-label={`Note per ${sec.title}`}
                    >
                      <div className="tvw-ni-col is-notes">
                        <div className="tvw-section-head">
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
                              NOTE &amp; PROMEMORIA ({secNotes.length})
                            </span>
                          </button>
                          <div className="tvw-step-row-actions">
                            <button
                              type="button"
                              className="tvw-inline-edit-trigger"
                              onClick={() =>
                                setSecNotesOpenMap((prev) => ({
                                  ...prev,
                                  [sec.id]: !isSecNotesOpen,
                                }))
                              }
                            >
                              {isSecNotesOpen ? (
                                <ChevronDown size={13} />
                              ) : (
                                <ChevronRight size={13} />
                              )}
                              <span>{isSecNotesOpen ? 'Chiudi' : 'Espandi'}</span>
                            </button>
                            <button
                              type="button"
                              className="tvw-inline-edit-trigger"
                              onClick={() => {
                                setSecNotesOpenMap((prev) => ({
                                  ...prev,
                                  [sec.id]: true,
                                }));
                                setAddingNoteForSectionId(
                                  isAddingNoteHere ? null : sec.id
                                );
                              }}
                            >
                              <Plus size={12} /> Aggiungi Nota
                            </button>
                          </div>
                        </div>

                        {isSecNotesOpen && (
                          <>
                            {isAddingNoteHere && (
                              <form
                                className="tvw-companion-add-box"
                                onSubmit={(e) => handleAddNote(e, sec.id)}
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

                            {secNotes.length > 0 && (
                              <div className="tvw-ov-notes-list">
                                {secNotes.map((note) => {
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
                                })}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {/* 0° · REPOSITORY, WEBSITE & IMMAGINI DELLA SEZIONE (Visibili solo se selezionati nella barra sotto Overview) */}
                  {(activeFolderPanels.includes('repo') ||
                    activeFolderPanels.includes('website') ||
                    activeFolderPanels.includes('images') ||
                    isAddingLinkToSec) && (
                    <div
                      className="tvw-sec-substrip tvw-resource-split-stack"
                      aria-label={`Risorse collegate a ${sec.title}`}
                    >
                      {(activeFolderPanels.includes('repo') || isAddingRepoToSec) && (
                        <div className="tvw-resource-subgroup is-repo">
                          <div className="tvw-resource-subhead">
                            <span className="tvw-ov-section-title is-sm is-cyan">
                              <GitBranch size={12} />
                              <span>REPOSITORY ({secRepoLinks.length})</span>
                            </span>
                            <button
                              type="button"
                              className="tvw-inline-edit-trigger"
                              onClick={() =>
                                handleOpenLinkTarget({
                                  kind: 'section',
                                  sectionId: sec.id,
                                  group: 'repo',
                                })
                              }
                            >
                              <Plus size={12} /> Repo
                            </button>
                          </div>
                          {secRepoLinks.length > 0 && (
                            <div className="tvw-top-websites-grid">
                              {secRepoLinks.map((w) =>
                                renderAttachedWebsiteCard(w, () =>
                                  handleRemoveSectionWebsite(sec.id, w)
                                )
                              )}
                            </div>
                          )}
                          {isAddingRepoToSec &&
                            renderInlineLinkAdderForm(`COLLEGA REPOSITORY A "${sec.title}"`)}
                        </div>
                      )}

                      {(activeFolderPanels.includes('website') || isAddingWebsiteToSec) && (
                        <div className="tvw-resource-subgroup is-website">
                          <div className="tvw-resource-subhead">
                            <span className="tvw-ov-section-title is-sm">
                              <Globe size={12} />
                              <span>WEBSITE ({secSiteLinks.length})</span>
                            </span>
                            <button
                              type="button"
                              className="tvw-inline-edit-trigger"
                              onClick={() =>
                                handleOpenLinkTarget({
                                  kind: 'section',
                                  sectionId: sec.id,
                                  group: 'website',
                                })
                              }
                            >
                              <Plus size={12} /> Sito
                            </button>
                          </div>
                          {secSiteLinks.length > 0 && (
                            <div className="tvw-top-websites-grid">
                              {secSiteLinks.map((w) =>
                                renderAttachedWebsiteCard(w, () =>
                                  handleRemoveSectionWebsite(sec.id, w)
                                )
                              )}
                            </div>
                          )}
                          {isAddingWebsiteToSec &&
                            renderInlineLinkAdderForm(`COLLEGA WEBSITE A "${sec.title}"`)}
                        </div>
                      )}

                      {activeFolderPanels.includes('images') && (
                        <div
                          className="tvw-resource-subgroup is-images"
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
                                <span>IMMAGINI ({secAllImages.length})</span>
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

                          {isSecImagesOpen && secAllImages.length > 0 && (
                            <div className="tvw-filmstrip is-compact">
                              {secAllImages.map(renderGalleryImageCard)}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* 2° · COME USARLO DI QUESTA SEZIONE (Subito sotto Note, con supporto Multi-Step!) */}
                  {activeFolderPanels.includes('howto') && (
                  <div
                    className="tvw-sec-substrip"
                    aria-label={`Come usarlo per ${sec.title}`}
                  >
                    <div className="tvw-section-head">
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
                          <Zap size={13} /> COME USARLO ({secHowTos.length})
                        </span>
                      </button>
                      <div className="tvw-step-row-actions">
                        <button
                          type="button"
                          className="tvw-inline-edit-trigger"
                          onClick={() =>
                            setSecHowToOpenMap((prev) => ({
                              ...prev,
                              [sec.id]: !isSecHowToOpen,
                            }))
                          }
                        >
                          {isSecHowToOpen ? (
                            <ChevronDown size={13} />
                          ) : (
                            <ChevronRight size={13} />
                          )}
                          <span>{isSecHowToOpen ? 'Chiudi' : 'Espandi'}</span>
                        </button>
                        <button
                          type="button"
                          className="tvw-inline-edit-trigger"
                          onClick={() => {
                            setSecHowToOpenMap((prev) => ({
                              ...prev,
                              [sec.id]: true,
                            }));
                            setAddingHowToForSectionId(
                              isAddingHowToHere ? null : sec.id
                            );
                            setNewHowToTitle('');
                            setNewHowToCommand('');
                            setNewHowToDetail('');
                          }}
                        >
                          <Plus size={12} /> Aggiungi Come Usarlo
                        </button>
                      </div>
                    </div>

                    {isSecHowToOpen && (
                      <>
                        {isAddingHowToHere && (
                          <form
                            className="tvw-companion-add-box"
                            onSubmit={(e) => handleAddHowTo(e, sec.id)}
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

                        {secHowTos.length > 0 && (
                          <div className="tvw-howto-list">
                            {secHowTos.map((item) => {
                              const steps = item.steps || [];
                              const howToTasks = secTasks.filter(
                                (t) => t.howToId === item.id
                              );
                              const howToDone = howToTasks.filter((t) => t.done).length;
                              const howToKey = `${sec.id}::${item.id}`;
                              const isAddingStepHere =
                                addingStepForHowToKey === howToKey;
                              const isAddingTaskToHowTo =
                                addingTaskForHowToKey === howToKey;
                              const hasExpandableBody =
                                steps.length > 0 ||
                                howToTasks.length > 0 ||
                                isAddingStepHere ||
                                isAddingTaskToHowTo;
                              const expanded =
                                isHowToExpanded(item, howToTasks.length) ||
                                isAddingStepHere ||
                                isAddingTaskToHowTo;

                              return (
                                <div
                                  key={item.id}
                                  className={`tvw-howto-card ${
                                    hasExpandableBody ? 'has-steps' : ''
                                  }`}
                                >
                                  <div className="tvw-howto-row">
                                    {hasExpandableBody ? (
                                      <button
                                        type="button"
                                        className="tvw-howto-toggle-btn"
                                        aria-expanded={expanded}
                                        onClick={() =>
                                          setExpandedHowToIds((prev) => ({
                                            ...prev,
                                            [item.id]: !expanded,
                                          }))
                                        }
                                        title={
                                          expanded
                                            ? 'Chiudi passaggi'
                                            : 'Espandi passaggi'
                                        }
                                      >
                                        {expanded ? (
                                          <ChevronDown size={13} />
                                        ) : (
                                          <ChevronRight size={13} />
                                        )}
                                      </button>
                                    ) : (
                                      <span
                                        className="tvw-howto-bullet"
                                        style={{ background: sec.color }}
                                        aria-hidden="true"
                                      />
                                    )}

                                    {isEditMode ? (
                                      <div className="tvw-howto-edit-row">
                                        <input
                                          type="text"
                                          className="tvw-direct-input"
                                          value={item.title}
                                          onChange={(e) =>
                                            handleEditHowTo(
                                              sec.id,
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
                                              sec.id,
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
                                              sec.id,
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
                                        {steps.length > 0 && (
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
                                        className={`tvw-sec-act-btn is-sm is-accent ${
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
                                        title="Aggiungi un passaggio (multi-step)"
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
                                          handleDeleteHowTo(sec.id, item.id)
                                        }
                                      >
                                        <Trash2 size={13} />
                                      </button>
                                    </div>
                                  </div>

                                  {expanded &&
                                    (steps.length > 0 || isAddingStepHere) && (
                                      <div className="tvw-howto-steps-wrap">
                                        {steps.map((st, sIdx) => (
                                          <div
                                            key={st.id}
                                            className="tvw-howto-step-row"
                                          >
                                            <span className="tvw-howto-step-num">
                                              {sIdx + 1}
                                            </span>
                                            {isEditMode ? (
                                              <div className="tvw-howto-step-edit">
                                                <input
                                                  type="text"
                                                  className="tvw-direct-input"
                                                  value={st.text}
                                                  onChange={(e) =>
                                                    handleEditHowToStep(
                                                      sec.id,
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
                                                      sec.id,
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
                                                    sec.id,
                                                    item.id,
                                                    st.id
                                                  )
                                                }
                                              >
                                                <Trash2 size={12} />
                                              </button>
                                            </div>
                                          </div>
                                        ))}

                                        {isAddingStepHere && (
                                          <form
                                            className="tvw-howto-step-add-form"
                                            onSubmit={(e) =>
                                              handleAddHowToStep(e, sec.id, item.id)
                                            }
                                          >
                                            <span className="tvw-howto-step-num is-new">
                                              {steps.length + 1}
                                            </span>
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
                                              handleAddTask(e, sec.id, item.id)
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
                                            {howToTasks.map(renderSectionTaskCard)}
                                          </div>
                                        )}
                                      </div>
                                    )}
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
                  {!showNotesUnderSection && secImages.length > 0 && (
                    <div className="tvw-sec-media-strip">
                      <div className="tvw-filmstrip is-compact">
                        {secImages.map((img) => (
                          <div key={img.id} className="tvw-film-card is-sm">
                            <button
                              type="button"
                              className="tvw-film-img-btn"
                              onClick={() =>
                                setLightbox({ url: img.url, title: img.caption })
                              }
                            >
                              <img src={img.url} alt={img.caption} />
                              <span className="tvw-zoom-pill">
                                <Maximize2 size={10} /> Zoom
                              </span>
                            </button>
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

                  {activeFolderPanels.includes('tasks') && (
                  <>
                  {/* Inline "+ Step" Form inside this Section */}
                  {isAddingTaskHere && (
                    <form
                      className="tvw-quick-bar"
                      onSubmit={(e) => handleAddTask(e, sec.id)}
                    >
                      <input
                        type="text"
                        value={newTaskText}
                        onChange={(e) => setNewTaskText(e.target.value)}
                        placeholder={`Nuovo step / task per ${sec.title}...`}
                        autoFocus
                      />
                      <button type="submit" className="tvw-btn-accent-solid">
                        <Plus size={13} /> Aggiungi Step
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

                  {/* ── TASKS LIST DELLA SEZIONE (Task generali + quelle personali dentro ogni Come Usarlo) ── */}
                  {unassignedTasks.length === 0 ? (
                    secTasks.length === 0 ? (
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
                      {unassignedTasks.map(renderSectionTaskCard)}
                    </div>
                  )}
                  </>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>
    );
  };

  const renderLeftSiteRow = (site: TradingVaultSite) => {
    const isSelected = activeSite?.id === site.id;
    const isProject = site.entryType === 'project';
    const domain = site.url ? extractTradingDomain(site.url) : isProject ? 'Progetto' : 'website';
    const siteSections = site.sections || [];
    const topFolders = siteSections.filter((s) => !s.parentId);
    const secCount = siteSections.length;
    const isExpanded =
      site.id in expandedLeftSiteIds ? expandedLeftSiteIds[site.id] : isSelected;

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
              <div className="tvw-site-row-domain">{domain}</div>
            </div>
          </div>

          <div className="tvw-site-row-right">
            {secCount > 0 && (
              <span className="tvw-left-sec-pill" title={`${secCount} cartelle/sotto-cartelle`}>
                {secCount}
              </span>
            )}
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
            {topFolders.map((folder) => {
              const children = siteSections.filter((c) => c.parentId === folder.id);
              const isFolderOpen = !collapsedLeftFolderIds[folder.id];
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
                      {isFolderActive || (children.length > 0 && isFolderOpen) ? (
                        <FolderOpen size={12} style={{ color: folder.color || '#a3ff12' }} />
                      ) : (
                        <Folder size={12} style={{ color: folder.color || '#a3ff12' }} />
                      )}
                      <span className="tvw-tree-node-label">{folder.title}</span>
                      {(children.length > 0 || folder.tasks.length > 0) && (
                        <span className="tvw-tree-node-cnt">
                          {children.length > 0 ? `${children.length}` : folder.tasks.length}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      className="tvw-tree-add-sub-btn"
                      title={`Aggiungi sotto-cartella dentro "${folder.title}"`}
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
                      {children.map((sub) => {
                        const isSubActive =
                          isSelected &&
                          selectedPillKeys.length === 1 &&
                          selectedPillKeys[0] === sub.id;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            className={`tvw-tree-node is-subfolder ${isSubActive ? 'is-active' : ''}`}
                            style={{ '--node-accent': sub.color || folder.color || '#38bdf8' } as React.CSSProperties}
                            onClick={() => handleSelectLeftNode(site.id, sub.id)}
                            title={sub.description || sub.title}
                          >
                            <CornerDownRight size={11} className="tvw-tree-sub-branch" />
                            <Folder size={11} style={{ color: sub.color || '#38bdf8' }} />
                            <span className="tvw-tree-node-label">{sub.title}</span>
                            {sub.tasks.length > 0 && (
                              <span className="tvw-tree-node-cnt">{sub.tasks.length}</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Add Folder inside this website */}
            <button
              type="button"
              className="tvw-tree-add-folder-btn"
              onClick={() => handleOpenNewFolderForSite(site.id, null)}
            >
              <Plus size={11} />
              <span>Nuova Cartella</span>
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

      <div className="tvw-split">
        {/* ════════════════════════════════════════════════════════
            LEFT CARD: CLEAN FLAT LIST OF WEBSITES (NO FOLDERS!)
        ════════════════════════════════════════════════════════ */}
        <article className="tvw-card tvw-left-card" aria-label="Elenco siti di trading">
          <header className="tvw-left-head">
            <div className="tvw-left-title">
              <span className="tvw-eyebrow">AI TRADING VAULT</span>
              <h2>Siti &amp; Agenti Trading</h2>
            </div>

            <div className="tvw-left-actions tvw-left-view-switch" role="tablist" aria-label="Filtra Website o Project">
              <button
                type="button"
                role="tab"
                aria-selected={leftEntryView === 'website'}
                className={`tvw-view-switch-pill is-website ${
                  leftEntryView === 'website' ? 'is-active' : ''
                }`}
                onClick={() => handleSwitchLeftEntryView('website')}
                title="Mostra solo Website"
              >
                <Globe size={13} />
                <span>Website</span>
                <span className="tvw-view-switch-cnt">{websitesCount}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={leftEntryView === 'project'}
                className={`tvw-view-switch-pill is-project ${
                  leftEntryView === 'project' ? 'is-active' : ''
                }`}
                onClick={() => handleSwitchLeftEntryView('project')}
                title="Mostra solo Projects"
              >
                <Folder size={13} />
                <span>Projects</span>
                <span className="tvw-view-switch-cnt">{projectsCount}</span>
              </button>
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
              <button
                type="button"
                className="tvw-left-add-tile is-accent"
                onClick={handleOpenNewSiteInline}
              >
                <Globe size={14} />
                <span>+ Website</span>
              </button>
              <button
                type="button"
                className="tvw-left-add-tile is-project"
                onClick={handleOpenNewProjectInline}
              >
                <Folder size={14} />
                <span>+ Project</span>
              </button>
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
                  <div className="tvw-companion-mode-row">
                    <button
                      type="button"
                      className={`tvw-filter-pill ${newEntryType === 'website' ? 'is-active' : ''}`}
                      onClick={() => setNewEntryType('website')}
                    >
                      Website
                    </button>
                    <button
                      type="button"
                      className={`tvw-filter-pill ${newEntryType === 'project' ? 'is-active' : ''}`}
                      onClick={() => setNewEntryType('project')}
                    >
                      Project
                    </button>
                  </div>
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
              {/* Unified Hero Header: Big Website Emblem on Top-Left spanning Row 1 (Name + Tags + Actions) & Row 2 (Section Pills)! */}
              <header className="tvw-wb-hero-header">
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
                  {/* Row 1 beside Big Emblem: Site Name + Domain + Status | Progress + Modifica + Apri Sito */}
                  <div className="tvw-hero-row-top">
                    <div className="tvw-hero-id-line">
                      <span className="tvw-hero-site-name">{activeSite.name}</span>
                      {activeSite.entryType === 'project' && (
                        <span className="tvw-project-pill-badge is-hero">Project</span>
                      )}
                      {activeSite.url ? (
                        <span className="tvw-our-id-domain">
                          {extractTradingDomain(activeSite.url)}
                        </span>
                      ) : null}
                      {renderStatusPill(activeSite.status)}
                    </div>

                    <div className="tvw-wb-top-actions">
                      <div className="tvw-our-progress-pill">
                        <span>
                          {activeStepsDone}/{activeStepsTotal} ({activeStepsPct}%)
                        </span>
                        <div className="tvw-mini-bar">
                          <div
                            className="tvw-mini-bar-fill"
                            style={{ width: `${activeStepsPct}%` }}
                          />
                        </div>
                      </div>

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
                            Conferma Elimina
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="tvw-btn-outline"
                            onClick={() => setConfirmDeleteSiteId(activeSite.id)}
                          >
                            <Trash2 size={14} />
                            <span>Elimina</span>
                          </button>
                        ))}

                      <button
                        type="button"
                        className={isEditMode ? 'tvw-btn-accent-solid' : 'tvw-btn-outline'}
                        onClick={() => {
                          if (isEditMode) {
                            handleCommitTagsDraft();
                            flashSaved('Modifiche salvate');
                          }
                          setIsEditMode((v) => !v);
                        }}
                      >
                        {isEditMode ? <Check size={14} /> : <Edit3 size={14} />}
                        <span>{isEditMode ? 'Fine Modifica' : 'Modifica'}</span>
                      </button>

                      {activeSite.url && (
                        <a
                          href={activeSite.url}
                          target="_blank"
                          rel="noreferrer"
                          className={isEditMode ? 'tvw-btn-outline' : 'tvw-btn-accent-solid'}
                        >
                          <span>Apri Sito</span>
                          <ExternalLink size={14} />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Row 2 beside Big Emblem: Full-Width Phase + Tags + "+ Tag" */}
                  <div className="tvw-hero-tags-line">{renderEditableTagPills()}</div>

                  {/* Row 3 beside Big Emblem: Overview · AI / MCP · Tasks · Repository · Website · Immagini */}
                  <div
                    className="tvw-sec-pill-bar is-global-row"
                    role="group"
                    aria-label="Viste e risorse principali del sito"
                  >
                    <button
                      type="button"
                      className={`tvw-sec-pill is-all ${isOverviewSelected ? 'is-active' : ''}`}
                      onClick={() => setSelectedPillKeys([])}
                      title="Overview: mostra solo Note & Promemoria (deseleziona gli altri pannelli)"
                    >
                      <Sparkles size={12} />
                      <span>Overview</span>
                    </button>

                    {activeSite.aiBridge && (
                      <button
                        type="button"
                        className={`tvw-sec-pill is-aibridge ${
                          isPillActive(AI_BRIDGE_PILL_KEY) ? 'is-active' : ''
                        }`}
                        onClick={() => handleSelectOverviewTab(AI_BRIDGE_PILL_KEY)}
                        title="Mostra o nascondi il pannello AI / MCP"
                      >
                        <Zap size={12} />
                        <span>AI / MCP</span>
                        <span className="tvw-sec-pill-cnt">
                          {activeSite.aiBridge.commands.length}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      className={`tvw-sec-pill ${isPillActive(TASKS_PILL_KEY) ? 'is-active' : ''}`}
                      aria-pressed={isPillActive(TASKS_PILL_KEY)}
                      onClick={() => handleSelectOverviewTab(TASKS_PILL_KEY)}
                      title="Mostra o nascondi tutti i task"
                    >
                      <CheckSquare size={12} />
                      <span>Tasks</span>
                      <span className="tvw-sec-pill-cnt">{activeStepsTotal}</span>
                    </button>

                    <button
                      type="button"
                      className={`tvw-sec-pill ${
                        isPillActive(REPOS_PILL_KEY) ? 'is-active' : ''
                      }`}
                      onClick={() => handleSelectOverviewTab(REPOS_PILL_KEY)}
                      title="Mostra la sezione Repository"
                    >
                      <GitBranch size={12} />
                      <span>Repository</span>
                      <span className="tvw-sec-pill-cnt">
                        {allSiteRepositories.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      className={`tvw-sec-pill ${
                        isPillActive(WEBSITES_PILL_KEY) ? 'is-active' : ''
                      }`}
                      onClick={() => handleSelectOverviewTab(WEBSITES_PILL_KEY)}
                      title="Mostra la sezione Website"
                    >
                      <Globe size={12} />
                      <span>Website</span>
                      <span className="tvw-sec-pill-cnt">
                        {allSiteOnlyWebsites.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      className={`tvw-sec-pill ${
                        isPillActive(IMAGES_PILL_KEY) ? 'is-active' : ''
                      }`}
                      onClick={() => handleSelectOverviewTab(IMAGES_PILL_KEY)}
                      title="Mostra la sezione Immagini"
                    >
                      <ImageIcon size={12} />
                      <span>Immagini</span>
                      <span className="tvw-sec-pill-cnt">{allSiteImages.length}</span>
                    </button>
                  </div>

                  {/* Row 4 beside Big Emblem: Active Folder / Subfolder Resource Toggles (Repository · Website · Immagini) */}
                  {activeFolderSummary && (
                    <div
                      className="tvw-sec-pill-bar is-sections-row"
                      role="group"
                      aria-label={`Risorse cartella ${activeFolderSummary.section.title}`}
                    >
                      <button
                        type="button"
                        className={`tvw-sec-pill is-section-tab ${
                          activeFolderPanels.includes('notes') ? 'is-active' : ''
                        }`}
                        style={{ '--sec-accent': '#facc15' } as React.CSSProperties}
                        onClick={() => toggleFolderPanel('notes')}
                        title={`Mostra o nascondi Note di "${activeFolderSummary.section.title}"`}
                      >
                        <span className="tvw-sec-tab-ico">
                          <StickyNote size={13} />
                        </span>
                        <span>Note</span>
                        <span className="tvw-sec-pill-cnt">
                          {activeFolderSummary.notesCount}
                        </span>
                      </button>

                      <button
                        type="button"
                        className={`tvw-sec-pill is-section-tab ${
                          activeFolderPanels.includes('howto') ? 'is-active' : ''
                        }`}
                        style={{ '--sec-accent': '#22d3ee' } as React.CSSProperties}
                        onClick={() => toggleFolderPanel('howto')}
                        title={`Mostra o nascondi Come farlo di "${activeFolderSummary.section.title}"`}
                      >
                        <span className="tvw-sec-tab-ico">
                          <Zap size={13} />
                        </span>
                        <span>Come farlo</span>
                        <span className="tvw-sec-pill-cnt">
                          {activeFolderSummary.howToCount}
                        </span>
                      </button>

                      <button
                        type="button"
                        className={`tvw-sec-pill is-section-tab ${
                          activeFolderPanels.includes('tasks') ? 'is-active' : ''
                        }`}
                        style={{ '--sec-accent': '#fb7185' } as React.CSSProperties}
                        onClick={() => toggleFolderPanel('tasks')}
                        title={`Mostra o nascondi Task di "${activeFolderSummary.section.title}"`}
                      >
                        <span className="tvw-sec-tab-ico">
                          <Check size={13} />
                        </span>
                        <span>Task</span>
                        <span className="tvw-sec-pill-cnt">
                          {activeFolderSummary.tasksCount}
                        </span>
                      </button>

                      <button
                        type="button"
                        className={`tvw-sec-pill is-section-tab ${
                          activeFolderPanels.includes('repo') ? 'is-active' : ''
                        }`}
                        style={{ '--sec-accent': '#38bdf8' } as React.CSSProperties}
                        onClick={() => toggleFolderPanel('repo')}
                        title={`Mostra o nascondi Repository di "${activeFolderSummary.section.title}"`}
                      >
                        <span className="tvw-sec-tab-ico">
                          <GitBranch size={13} />
                        </span>
                        <span>Repository</span>
                        <span className="tvw-sec-pill-cnt">
                          {activeFolderSummary.repoCount}
                        </span>
                      </button>

                      <button
                        type="button"
                        className={`tvw-sec-pill is-section-tab ${
                          activeFolderPanels.includes('website') ? 'is-active' : ''
                        }`}
                        style={{ '--sec-accent': '#a3ff12' } as React.CSSProperties}
                        onClick={() => toggleFolderPanel('website')}
                        title={`Mostra o nascondi Website di "${activeFolderSummary.section.title}"`}
                      >
                        <span className="tvw-sec-tab-ico">
                          <Globe size={13} />
                        </span>
                        <span>Website</span>
                        <span className="tvw-sec-pill-cnt">
                          {activeFolderSummary.websiteCount}
                        </span>
                      </button>

                      <button
                        type="button"
                        className={`tvw-sec-pill is-section-tab ${
                          activeFolderPanels.includes('images') ? 'is-active' : ''
                        }`}
                        style={{ '--sec-accent': '#c084fc' } as React.CSSProperties}
                        onClick={() => toggleFolderPanel('images')}
                        title={`Mostra o nascondi Immagini di "${activeFolderSummary.section.title}"`}
                      >
                        <span className="tvw-sec-tab-ico">
                          <ImageIcon size={13} />
                        </span>
                        <span>Immagini</span>
                        <span className="tvw-sec-pill-cnt">
                          {activeFolderSummary.imagesCount}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              </header>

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
                    <label className="tvw-inline-field">
                      <span>Stato</span>
                      <select
                        value={activeSite.status}
                        onChange={(e) =>
                          updateActiveSite((s) => ({
                            ...s,
                            status: e.target.value as TradingSiteStatus,
                          }))
                        }
                      >
                        <option value="IN USO">In Uso</option>
                        <option value="DA TESTARE">Da Testare</option>
                        <option value="EVOLUTO">Evoluto / Ref</option>
                      </select>
                    </label>
                    <label className="tvw-inline-field">
                      <span>Fase</span>
                      <select
                        value={activeSite.phase}
                        onChange={(e) =>
                          updateActiveSite((s) => ({
                            ...s,
                            phase: e.target.value as TradingChainPhase,
                          }))
                        }
                      >
                        {TRADING_CHAIN_PHASES.map((ph) => (
                          <option key={ph} value={ph}>
                            {ph}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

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

              {/* ── OVERVIEW UNICA (SCROLLABLE BODY) ── */}
              <div className="tvw-wb-pane is-overview">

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

                  {/* 2 · OVERVIEW DEFAULT: NOTE & PROMEMORIA (+ AI / MCP sotto) */}
                  {isOverviewSelected && (
                    <div className="tvw-ov-notes-block">
                      <section className="tvw-ni-col is-notes" aria-label="Note e promemoria">
                        <div className="tvw-section-head">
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
                              NOTE &amp; PROMEMORIA (
                              {(activeSite.notes || []).length +
                                (activeSite.ourRule.trim() ? 1 : 0)}
                              )
                            </span>
                          </button>
                          <div className="tvw-step-row-actions">
                            <button
                              type="button"
                              className="tvw-inline-edit-trigger"
                              onClick={() => setOvNotesOpen((v) => !v)}
                            >
                              {ovNotesOpen ? (
                                <ChevronDown size={13} />
                              ) : (
                                <ChevronRight size={13} />
                              )}
                              <span>{ovNotesOpen ? 'Chiudi' : 'Espandi'}</span>
                            </button>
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
                                          className="tvw-note-sec-tag"
                                          style={{
                                            background: `${linkedSec.color}1f`,
                                            borderColor: `${linkedSec.color}70`,
                                            color: '#ffffff',
                                          }}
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

                  {/* Overview tasks: grouped by their original folder, sharing existing CRUD. */}
                  {isOverviewSelected && isPillActive(TASKS_PILL_KEY) && (
                    <div className="tvw-ov-notes-block">
                      <section className="tvw-ni-col" aria-label="Tasks">
                        <div className="tvw-section-head">
                          <span className="tvw-ov-section-title">
                            <CheckSquare size={14} /> TASKS ({activeStepsTotal}) · {activeStepsDone} completati
                          </span>
                          <button
                            type="button"
                            className="tvw-inline-edit-trigger"
                            onClick={() => showOverviewTaskForm ? setShowOverviewTaskForm(false) : openOverviewTaskForm()}
                          >
                            <Plus size={12} /> Task
                          </button>
                        </div>
                        {showOverviewTaskForm && (
                          <form className="tvw-quick-bar" style={{ flexWrap: 'wrap' }} onSubmit={handleAddOverviewTask}>
                            {(activeSite.sections || []).length > 0 ? (
                              <select
                                required
                                className="tvw-new-sec-parent-select"
                                aria-label="Cartella del task"
                                value={overviewTaskSectionId}
                                onChange={(e) => setOverviewTaskSectionId(e.target.value)}
                              >
                                <option value="">Scegli cartella / sotto-cartella</option>
                                {(activeSite.sections || []).map((sec) => (
                                  <option key={sec.id} value={sec.id}>{overviewSectionPath(sec)}</option>
                                ))}
                              </select>
                            ) : (
                              <span className="tvw-task-badge">Nuova cartella: TASKS</span>
                            )}
                            <input
                              required
                              autoFocus
                              type="text"
                              aria-label="Titolo task"
                              placeholder="Nuovo task..."
                              value={overviewTaskText}
                              onChange={(e) => setOverviewTaskText(e.target.value)}
                            />
                            <button type="submit" className="tvw-btn-accent-solid">
                              <Plus size={13} /> Aggiungi Task
                            </button>
                            <button type="button" className="tvw-icon-btn" aria-label="Annulla" onClick={() => setShowOverviewTaskForm(false)}>
                              <X size={13} />
                            </button>
                          </form>
                        )}
                        {activeStepsTotal === 0 && (
                          <div className="tvw-empty-inline">Nessun task. Clicca + Task per iniziare.</div>
                        )}
                        {(activeSite.sections || []).filter((sec) => (sec.tasks || []).length > 0).map((sec) => (
                          <div key={sec.id} className="tvw-sec-tasks-list">
                            <button
                              type="button"
                              className="tvw-section-collapse-title"
                              onClick={() => {
                                handleJumpToSection(sec.id);
                                openFolderPanel('tasks');
                              }}
                              title="Apri la cartella originale"
                            >
                              <Folder size={13} style={{ color: sec.color }} />
                              <span>{overviewSectionPath(sec)}</span>
                              <span className="tvw-task-badge">{sec.tasks.length}</span>
                            </button>
                            {sec.tasks.map((task) => {
                              const editing = overviewTaskEdit?.sectionId === sec.id && overviewTaskEdit.taskId === task.id;
                              const howTo = (sec.howTos || []).find((h) => h.id === task.howToId);
                              return (
                                <div key={task.id} className={`tvw-sec-task-card ${task.done ? 'is-done' : ''}`}>
                                  <div className="tvw-sec-task-head">
                                    <button
                                      type="button"
                                      className="tvw-checkbox-btn"
                                      aria-label={task.done ? 'Segna da fare' : 'Segna completato'}
                                      aria-pressed={task.done}
                                      onClick={() => handleToggleTaskDone(sec.id, task.id)}
                                    >
                                      <span className={`tvw-checkbox ${task.done ? 'is-checked' : ''}`}>
                                        {task.done && <Check size={13} strokeWidth={3} />}
                                      </span>
                                    </button>
                                    {editing && overviewTaskEdit ? (
                                      <form
                                        className="tvw-quick-bar"
                                        style={{ flex: 1, flexWrap: 'wrap' }}
                                        onSubmit={(e) => {
                                          e.preventDefault();
                                          const text = overviewTaskEdit.text.trim();
                                          if (!text) return;
                                          handleEditTaskText(sec.id, task.id, text);
                                          setOverviewTaskEdit(null);
                                        }}
                                      >
                                        <input required autoFocus aria-label="Modifica titolo task" value={overviewTaskEdit.text}
                                          onChange={(e) => setOverviewTaskEdit({ sectionId: sec.id, taskId: task.id, text: e.target.value })} />
                                        <button type="submit" className="tvw-inline-edit-trigger" aria-label="Salva"><Check size={13} /></button>
                                        <button type="button" className="tvw-icon-btn" aria-label="Annulla modifica" onClick={() => setOverviewTaskEdit(null)}><X size={13} /></button>
                                      </form>
                                    ) : (
                                      <button
                                        type="button"
                                        className="tvw-sec-task-title-btn"
                                        title="Apri task nella cartella originale"
                                        onClick={() => {
                                          handleJumpToSection(sec.id);
                                          openFolderPanel('tasks');
                                          if (howTo) {
                                            openFolderPanel('howto');
                                            setExpandedHowToIds((prev) => ({ ...prev, [howTo.id]: true }));
                                          }
                                          setExpandedTaskIds((prev) => ({ ...prev, [task.id]: true }));
                                        }}
                                      >
                                        <span className="tvw-step-text">{task.text}</span>
                                        {howTo && <span className="tvw-task-badge">{howTo.title}</span>}
                                        <span className="tvw-task-badges">
                                          <span className="tvw-task-badge" title="Sotto-step"><CornerDownRight size={11} />{(task.substeps || []).length}</span>
                                          <span className="tvw-task-badge is-web" title="Website"><Globe size={11} />{(task.websites || []).length}</span>
                                          <span className="tvw-task-badge is-img" title="Immagini"><ImageIcon size={11} />{(task.images || []).length}</span>
                                        </span>
                                      </button>
                                    )}
                                    <button type="button" className="tvw-inline-edit-trigger" aria-label="Modifica task" title="Modifica task"
                                      onClick={() => setOverviewTaskEdit({ sectionId: sec.id, taskId: task.id, text: task.text })}>
                                      <Edit3 size={13} />
                                    </button>
                                    <button type="button" className="tvw-row-del-btn" aria-label="Elimina task" title="Elimina task"
                                      onClick={() => {
                                        if (!window.confirm('Eliminare questo task e i suoi sotto-step dalla cartella originale?')) return;
                                        handleDeleteTask(sec.id, task.id);
                                        if (editing) setOverviewTaskEdit(null);
                                      }}>
                                      <Trash2 size={13} />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ))}
                      </section>
                    </div>
                  )}

                  {/* 1 · SEZIONI RISORSE SELEZIONABILI SU OVERVIEW: WEBSITE · REPOSITORY · IMMAGINI */}
                  {(isPillActive(WEBSITES_PILL_KEY) ||
                    isPillActive(REPOS_PILL_KEY) ||
                    isPillActive(IMAGES_PILL_KEY)) && (() => {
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
                            onClick={() => setAddCompanionTarget(null)}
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
                              <select
                                value={companionExtStatus}
                                onChange={(e) =>
                                  setCompanionExtStatus(
                                    e.target.value as TradingSiteStatus
                                  )
                                }
                              >
                                <option value="IN USO">In Uso</option>
                                <option value="DA TESTARE">Da Testare</option>
                                <option value="EVOLUTO">Evoluto / Ref</option>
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
                      </form>
                    );

                    return (
                      <div className="tvw-resource-sections-stack">
                        {/* 1A · WEBSITE */}
                        {isPillActive(WEBSITES_PILL_KEY) && (
                        <section
                          className="tvw-top-websites-strip tvw-resource-section is-website"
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
                              <button
                                type="button"
                                className={`tvw-inline-edit-trigger ${
                                  addCompanionTarget === 'website' ? 'is-open' : ''
                                }`}
                                onClick={() => handleToggleAddCompanion('website')}
                              >
                                <Plus size={12} /> Aggiungi Sito
                              </button>
                            </div>
                          </div>

                          {ovWebsitesOpen && (
                            <>
                              {allSiteOnlyWebsites.length > 0 && (
                                <div className="tvw-top-websites-grid">
                                  {allSiteOnlyWebsites.map((comp) =>
                                    renderAttachedWebsiteCard(comp, () =>
                                      handleRemoveTopWebsite(comp)
                                    )
                                  )}
                                </div>
                              )}

                              {addCompanionTarget === 'website' &&
                                renderTopCompanionAddForm('website')}
                            </>
                          )}
                        </section>
                        )}

                        {/* 1B · REPOSITORY */}
                        {isPillActive(REPOS_PILL_KEY) && (
                        <section
                          className="tvw-top-websites-strip tvw-resource-section is-repo"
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
                              <button
                                type="button"
                                className={`tvw-inline-edit-trigger ${
                                  addCompanionTarget === 'repo' ? 'is-open' : ''
                                }`}
                                onClick={() => handleToggleAddCompanion('repo')}
                              >
                                <Plus size={12} /> Aggiungi Repo
                              </button>
                            </div>
                          </div>

                          {ovReposOpen && (
                            <>
                              {allSiteRepositories.length > 0 && (
                                <div className="tvw-top-websites-grid">
                                  {allSiteRepositories.map((comp) =>
                                    renderAttachedWebsiteCard(comp, () =>
                                      handleRemoveTopWebsite(comp)
                                    )
                                  )}
                                </div>
                              )}

                              {addCompanionTarget === 'repo' &&
                                renderTopCompanionAddForm('repo')}
                            </>
                          )}
                        </section>
                        )}

                        {/* 1C · IMMAGINI */}
                        {isPillActive(IMAGES_PILL_KEY) && (
                        <section
                          className="tvw-top-websites-strip tvw-resource-section is-images"
                          aria-label="Immagini generali"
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
                            <div className="tvw-step-row-actions">
                              <button
                                type="button"
                                className="tvw-inline-edit-trigger"
                                onClick={() => setOvImagesOpen((v) => !v)}
                              >
                                {ovImagesOpen ? (
                                  <ChevronDown size={13} />
                                ) : (
                                  <ChevronRight size={13} />
                                )}
                                <span>{ovImagesOpen ? 'Chiudi' : 'Espandi'}</span>
                              </button>
                              <button
                                type="button"
                                className="tvw-inline-edit-trigger"
                                disabled={uploadingShot}
                                onClick={() => {
                                  setOvImagesOpen(true);
                                  triggerPhotoUpload({ kind: 'general' });
                                }}
                              >
                                <Plus size={12} />{' '}
                                {uploadingShot ? 'Carico...' : 'Aggiungi Foto'}
                              </button>
                            </div>
                          </div>

                          {ovImagesOpen && allSiteImages.length > 0 && (
                            <div className="tvw-filmstrip is-compact">
                              {allSiteImages.map(renderGalleryImageCard)}
                            </div>
                          )}
                        </section>
                        )}
                      </div>
                    );
                  })()}

                  {/* ── AI / MCP CAPABILITIES & RULES BLOCK (Visibile solo quando clicchi AI / MCP) ── */}
                  {activeSite.aiBridge && isPillActive(AI_BRIDGE_PILL_KEY) && (
                    <section
                      className={`tvw-sec-card tvw-sec-folder tvw-ai-bridge-card ${
                        aiBridgeOpen ? 'is-open' : ''
                      }`}
                      aria-label="Capacità e regole AI / MCP"
                    >
                      <div className="tvw-sec-head tvw-sec-folder-head">
                        <div className="tvw-sec-head-left">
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
            </>
          ) : (
            <div className="tvw-empty-wb">
              <h3>Seleziona o aggiungi un sito trading</h3>
              <button
                type="button"
                className="tvw-btn-accent-solid"
                onClick={handleOpenNewSiteInline}
              >
                <Plus size={14} /> Aggiungi il primo sito
              </button>
            </div>
          )}
        </article>
      </div>

      {/* ── LIGHTBOX SCREENSHOT ── */}
      {lightbox && (
        <div
          className="tvw-modal-backdrop is-center"
          onClick={() => setLightbox(null)}
        >
          <div className="tvw-lightbox" onClick={(e) => e.stopPropagation()}>
            <div className="tvw-lightbox-head">
              <span>{lightbox.title}</span>
              <button
                type="button"
                className="tvw-btn-outline"
                onClick={() => setLightbox(null)}
              >
                <X size={14} /> Chiudi
              </button>
            </div>
            <img src={lightbox.url} alt={lightbox.title} />
          </div>
        </div>
      )}
    </div>
  );
};
