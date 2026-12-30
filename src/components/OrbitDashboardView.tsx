import React, { useEffect, useMemo, useState } from 'react';
import { OrbitPlanetMark, isOrbit777Site } from '../ui/OrbitLogo';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Folder,
  FolderOpen,
  Globe,
  Layers,
  Pin,
  PinOff,
  Plus,
  Search,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import {
  getDashboardPinnedEntries,
  getSectionDepth,
  getSectionLevelLabel,
  getTradingFaviconUrl,
  hydrateTradingSite,
  loadTradingVaultLocal,
  normalizeSitesSectionOrder,
  reorderDashboardPins,
  resolveSectionProgressStatus,
  resolveSiteProgressStatus,
  saveTradingVaultLocal,
  toggleSectionDashboardPin,
  toggleSiteDashboardPin,
  type DashboardPinEntry,
  type ProgressVisualStatus,
  type ResolvedProgressStatus,
  type TradingChecklistItem,
  type TradingNoteItem,
  type TradingNoteTone,
  type TradingSectionItem,
  type TradingVaultEntryType,
  type TradingVaultSite,
} from '../data/tradingVaultData';
import '../styles/orbit-dashboard.css';

type DashboardFilter = 'all' | 'project' | 'website' | 'section';
type QuickAddKind = 'note' | 'task';

interface OrbitDashboardViewProps {
  onOpenTarget: (
    entryType: TradingVaultEntryType,
    siteId: string,
    sectionId?: string | null
  ) => void;
}

const NOTE_TONES: ReadonlyArray<{ id: TradingNoteTone; label: string; color: string }> = [
  { id: 'default', label: 'Neutra', color: '#94a3b8' },
  { id: 'accent', label: 'Accent', color: '#a3ff12' },
  { id: 'cyan', label: 'Ciano', color: '#38bdf8' },
  { id: 'gold', label: 'Oro', color: '#facc15' },
  { id: 'rose', label: 'Rosa', color: '#fb7185' },
];

function formatShortDate(): string {
  const now = new Date();
  return now.toLocaleDateString('it-IT', { day: '2-digit', month: 'short' });
}

function normalizeHttpUrl(raw?: string): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed || trimmed === 'https://' || trimmed === 'http://') return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

const DashboardSiteLogo: React.FC<{
  url: string;
  badge: string;
  name: string;
  color: string;
  sectionCoverUrl?: string;
}> = ({ url, badge, name, color, sectionCoverUrl }) => {
  const [faviconIndex, setFaviconIndex] = useState(0);
  const sources = useMemo(() => {
    if (sectionCoverUrl) return [sectionCoverUrl];
    try {
      const parsed = new URL(url);
      if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
        return [`${parsed.origin}/favicon.ico`, `${parsed.origin}/favicon.svg`];
      }
    } catch {
      /* No valid website URL: show initials badge */
    }
    const external = getTradingFaviconUrl(url);
    return external ? [external] : [];
  }, [url, sectionCoverUrl]);
  const isOrbit = !sectionCoverUrl && isOrbit777Site(url, name);
  const src = sources[faviconIndex];

  useEffect(() => {
    setFaviconIndex(0);
  }, [url, sectionCoverUrl]);

  return (
    <span
      className="odb-card-emblem"
      style={{
        background: isOrbit ? 'radial-gradient(circle at 50% 50%, #1c1028 0%, #0b0714 100%)' : `${color}22`,
        color,
        borderColor: `${color}77`,
      }}
    >
      {isOrbit ? (
        <OrbitPlanetMark size={42} />
      ) : src ? (
        <img
          src={src}
          alt={name}
          loading="lazy"
          referrerPolicy="no-referrer"
          className={sectionCoverUrl ? 'is-cover' : 'is-favicon'}
          onError={() => setFaviconIndex((idx) => idx + 1)}
        />
      ) : (
        <span>{badge || name.slice(0, 2).toUpperCase()}</span>
      )}
    </span>
  );
};

function statusDisplayMeta(status: ProgressVisualStatus) {
  if (status === 'done') {
    return { label: 'Completato', cls: 'is-done' };
  }
  if (status === 'in_progress') {
    return { label: 'In corso', cls: 'is-in-progress' };
  }
  return { label: 'Da iniziare', cls: 'is-not-started' };
}

function getNextCycledStatus(
  resolved: ResolvedProgressStatus
): ProgressVisualStatus | undefined {
  if (!resolved.isManual) {
    if (resolved.status === 'not_started') return 'in_progress';
    if (resolved.status === 'in_progress') return 'done';
    return 'not_started';
  }
  if (resolved.status === 'not_started') return 'in_progress';
  if (resolved.status === 'in_progress') return 'done';
  return undefined; // back to Auto
}

interface FlattenedSectionOption {
  id: string;
  label: string;
  depth: number;
}

function buildFlattenedSectionOptions(
  sections: TradingSectionItem[],
  rootParentId?: string
): FlattenedSectionOption[] {
  const out: FlattenedSectionOption[] = [];
  const visited = new Set<string>();

  const walk = (parentId: string | undefined, depth: number) => {
    const children = sections.filter((s) => (parentId ? s.parentId === parentId : !s.parentId));
    for (const child of children) {
      if (visited.has(child.id)) continue;
      visited.add(child.id);
      const prefix = depth === 0 ? '' : depth === 1 ? '↳ ' : '↳↳ ';
      out.push({ id: child.id, label: `${prefix}${child.title}`, depth });
      walk(child.id, depth + 1);
    }
  };

  if (rootParentId) {
    const rootSec = sections.find((s) => s.id === rootParentId);
    if (rootSec) {
      visited.add(rootSec.id);
      out.push({ id: rootSec.id, label: `${rootSec.title} (questa sezione)`, depth: 0 });
      walk(rootSec.id, 1);
    }
  } else {
    walk(undefined, 0);
  }
  return out;
}

function getDescendantIdSet(sectionId: string, sections: TradingSectionItem[]): Set<string> {
  const set = new Set<string>([sectionId]);
  const queue = [sectionId];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const s of sections) {
      if (s.parentId === curr && !set.has(s.id)) {
        set.add(s.id);
        queue.push(s.id);
      }
    }
  }
  return set;
}

export const OrbitDashboardView: React.FC<OrbitDashboardViewProps> = ({ onOpenTarget }) => {
  const [sites, setSites] = useState<TradingVaultSite[]>(() => loadTradingVaultLocal());
  const [filter, setFilter] = useState<DashboardFilter>('all');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Expanded tree nodes keyed by `${entry.key}::${sectionId}`
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({});
  // Inline note composer open per card key
  const [noteComposerByCard, setNoteComposerByCard] = useState<
    Record<string, { open: boolean; text: string; sectionId: string; tone: TradingNoteTone }>
  >({});
  // Inline notes drawer open per card key
  const [notesDrawerOpen, setNotesDrawerOpen] = useState<Record<string, boolean>>({});

  // Global Quick-Add state
  const [qaKind, setQaKind] = useState<QuickAddKind>('note');
  const [qaEntryKey, setQaEntryKey] = useState<string>('');
  const [qaSectionId, setQaSectionId] = useState<string>('');
  const [qaText, setQaText] = useState<string>('');

  // Drag & drop reorder state
  const [draggedKey, setDraggedKey] = useState<string | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);

  // Hydrate from live disk-backed trading-vault API on mount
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

  const persistSites = (nextSites: TradingVaultSite[], notice?: string) => {
    const orderedSites = normalizeSitesSectionOrder(nextSites);
    setSites(orderedSites);
    saveTradingVaultLocal(orderedSites);
    if (notice) {
      setSavedNotice(notice);
      window.setTimeout(() => {
        setSavedNotice((prev) => (prev === notice ? null : prev));
      }, 2000);
    }
    fetch('/api/orbit-777/trading-vault', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sites: orderedSites }),
    }).catch(() => {});
  };

  const allPinnedEntries = useMemo(() => getDashboardPinnedEntries(sites), [sites]);

  const visibleEntries = useMemo(() => {
    return allPinnedEntries.filter((entry) => {
      if (filter === 'all') return true;
      if (filter === 'section') return entry.kind === 'section';
      return (entry.site.entryType || 'website') === filter;
    });
  }, [allPinnedEntries, filter]);

  // Keep Global Quick-Add target valid
  useEffect(() => {
    if (allPinnedEntries.length === 0) {
      if (qaEntryKey) setQaEntryKey('');
      return;
    }
    if (!allPinnedEntries.some((e) => e.key === qaEntryKey)) {
      const first = allPinnedEntries[0];
      setQaEntryKey(first.key);
      setQaSectionId(first.kind === 'section' && first.section ? first.section.id : '');
    }
  }, [allPinnedEntries, qaEntryKey]);

  const qaActiveEntry = useMemo(
    () => allPinnedEntries.find((e) => e.key === qaEntryKey) || allPinnedEntries[0] || null,
    [allPinnedEntries, qaEntryKey]
  );

  const qaSectionOptions = useMemo(() => {
    if (!qaActiveEntry) return [];
    return buildFlattenedSectionOptions(
      qaActiveEntry.site.sections || [],
      qaActiveEntry.kind === 'section' ? qaActiveEntry.section?.id : undefined
    );
  }, [qaActiveEntry]);

  // Global stats for pinned items
  const stats = useMemo(() => {
    let projects = 0;
    let websites = 0;
    let sections = 0;
    let inProgress = 0;
    let done = 0;
    let notesCount = 0;

    for (const entry of allPinnedEntries) {
      if (entry.kind === 'section') {
        sections += 1;
        const st = resolveSectionProgressStatus(entry.section!, entry.site.sections).status;
        if (st === 'in_progress') inProgress += 1;
        if (st === 'done') done += 1;
        const scopeIds = getDescendantIdSet(entry.section!.id, entry.site.sections || []);
        notesCount += (entry.site.notes || []).filter(
          (n) => n.sectionId && scopeIds.has(n.sectionId)
        ).length;
      } else {
        if ((entry.site.entryType || 'website') === 'project') projects += 1;
        else websites += 1;
        const st = resolveSiteProgressStatus(entry.site).status;
        if (st === 'in_progress') inProgress += 1;
        if (st === 'done') done += 1;
        notesCount += (entry.site.notes || []).length;
      }
    }
    return {
      total: allPinnedEntries.length,
      projects,
      websites,
      sections,
      inProgress,
      done,
      notesCount,
    };
  }, [allPinnedEntries]);

  const handleToggleSitePin = (siteId: string) => {
    const res = toggleSiteDashboardPin(sites, siteId);
    persistSites(res.sites, res.pinned ? 'Pinnato nella Dashboard' : 'Rimosso dalla Dashboard');
  };

  const handleToggleSectionPin = (siteId: string, sectionId: string) => {
    const res = toggleSectionDashboardPin(sites, siteId, sectionId);
    persistSites(
      res.sites,
      res.pinned ? 'Sezione pinnata nella Dashboard' : 'Sezione rimossa dalla Dashboard'
    );
  };

  const handleMovePin = (key: string, delta: -1 | 1) => {
    const orderedKeys = allPinnedEntries.map((e) => e.key);
    const idx = orderedKeys.indexOf(key);
    if (idx === -1) return;
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= orderedKeys.length) return;
    const copy = [...orderedKeys];
    [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
    persistSites(reorderDashboardPins(sites, copy), 'Ordine aggiornato');
  };

  const handleDropReorder = (sourceKey: string, targetKey: string) => {
    if (!sourceKey || !targetKey || sourceKey === targetKey) return;
    const orderedKeys = allPinnedEntries.map((e) => e.key);
    const fromIdx = orderedKeys.indexOf(sourceKey);
    const toIdx = orderedKeys.indexOf(targetKey);
    if (fromIdx === -1 || toIdx === -1) return;
    const copy = [...orderedKeys];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    persistSites(reorderDashboardPins(sites, copy), 'Ordine aggiornato');
  };

  const handleCycleSectionStatus = (site: TradingVaultSite, section: TradingSectionItem) => {
    const resolved = resolveSectionProgressStatus(section, site.sections);
    const nextStatus = getNextCycledStatus(resolved);
    const nextSites = sites.map((s) => {
      if (s.id !== site.id) return s;
      return {
        ...s,
        updatedAt: new Date().toISOString(),
        sections: (s.sections || []).map((sec) => {
          if (sec.id !== section.id) return sec;
          const updated: TradingSectionItem = { ...sec };
          if (nextStatus) updated.progressStatus = nextStatus;
          else delete updated.progressStatus;
          return updated;
        }),
      };
    });
    persistSites(
      nextSites,
      nextStatus ? `Stato: ${statusDisplayMeta(nextStatus).label}` : 'Stato: Automatico'
    );
  };

  const addNoteToSite = (
    siteId: string,
    text: string,
    sectionId?: string,
    tone: TradingNoteTone = 'default'
  ) => {
    const clean = text.trim();
    if (!clean) return;
    const newNote: TradingNoteItem = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text: clean,
      dateLabel: formatShortDate(),
      tone,
      ...(sectionId ? { sectionId } : {}),
    };
    const nextSites = sites.map((s) =>
      s.id === siteId
        ? {
            ...s,
            updatedAt: new Date().toISOString(),
            notes: [newNote, ...(s.notes || [])],
          }
        : s
    );
    persistSites(nextSites, sectionId ? 'Nota aggiunta e collegata' : 'Nota aggiunta');
  };

  const deleteNoteFromSite = (siteId: string, noteId: string) => {
    const nextSites = sites.map((s) =>
      s.id === siteId
        ? {
            ...s,
            updatedAt: new Date().toISOString(),
            notes: (s.notes || []).filter((n) => n.id !== noteId),
          }
        : s
    );
    persistSites(nextSites, 'Nota eliminata');
  };

  const addTaskToSite = (siteId: string, text: string, sectionId?: string) => {
    const clean = text.trim();
    if (!clean) return;
    const newTask: TradingChecklistItem = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text: clean,
      done: false,
      tag: 'Dashboard',
    };
    const nextSites = sites.map((s) => {
      if (s.id !== siteId) return s;
      if (sectionId) {
        return {
          ...s,
          updatedAt: new Date().toISOString(),
          sections: (s.sections || []).map((sec) =>
            sec.id === sectionId
              ? { ...sec, tasks: [newTask, ...(sec.tasks || [])] }
              : sec
          ),
        };
      }
      return {
        ...s,
        updatedAt: new Date().toISOString(),
        generalTasks: [newTask, ...(s.generalTasks || [])],
      };
    });
    persistSites(nextSites, sectionId ? 'Task aggiunta nella sezione' : 'Task aggiunta');
  };

  const handleGlobalQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qaActiveEntry || !qaText.trim()) return;
    const targetSecId = qaSectionId || undefined;
    if (qaKind === 'note') {
      addNoteToSite(qaActiveEntry.site.id, qaText, targetSecId, 'accent');
    } else {
      addTaskToSite(qaActiveEntry.site.id, qaText, targetSecId);
    }
    setQaText('');
  };

  const openNoteComposerForCard = (cardKey: string, presetSectionId = '') => {
    setNoteComposerByCard((prev) => {
      const existing = prev[cardKey];
      const shouldKeepOpen = existing?.open && existing.sectionId === presetSectionId;
      return {
        ...prev,
        [cardKey]: {
          open: !shouldKeepOpen,
          text: existing?.text || '',
          sectionId: presetSectionId,
          tone: existing?.tone || 'default',
        },
      };
    });
  };

  const toggleTreeExpand = (cardKey: string, sectionId: string) => {
    const k = `${cardKey}::${sectionId}`;
    setExpandedNodes((prev) => ({ ...prev, [k]: !prev[k] }));
  };

  // Recursive 3-level renderer: Sezioni -> Card -> Card/Option
  const renderSectionBranch = (
    entry: DashboardPinEntry,
    section: TradingSectionItem,
    level: number,
    ownerCardCount?: number
  ): React.ReactNode => {
    const site = entry.site;
    const allSections = site.sections || [];
    const children = allSections.filter((s) => s.parentId === section.id);
    const hasChildren = children.length > 0;
    const expandKey = `${entry.key}::${section.id}`;
    const isExpanded = Boolean(expandedNodes[expandKey]);

    const resolved = resolveSectionProgressStatus(section, allSections);
    const stMeta = statusDisplayMeta(resolved.status);

    const slotPrefix = level >= 2 ? 'O' : 'C';
    const confirmedChildren = children.filter((c) => Boolean(c.cardSlot)).length;
    const noteCountHere = (site.notes || []).filter((n) => n.sectionId === section.id).length;
    const tasksTotal = (section.tasks || []).length;
    const tasksDone = (section.tasks || []).filter((t) => t.done).length;

    const entryType: TradingVaultEntryType = (site.entryType || 'website') as TradingVaultEntryType;

    return (
      <div key={section.id} className={`odb-tree-branch is-level-${Math.min(level, 2)}`}>
        <div
          className={`odb-tree-row ${stMeta.cls} ${hasChildren ? 'has-children' : ''}`}
          style={{ '--odb-row-accent': section.color || site.color } as React.CSSProperties}
        >
          <button
            type="button"
            className="odb-tree-row-main"
            onClick={() => {
              if (hasChildren) {
                toggleTreeExpand(entry.key, section.id);
              } else {
                onOpenTarget(entryType, site.id, section.id);
              }
            }}
            title={
              hasChildren
                ? isExpanded
                  ? `Comprimi ${section.title}`
                  : `Espandi ${section.title} (${children.length})`
                : `Apri ${section.title}`
            }
          >
            <span className="odb-tree-chevron" aria-hidden="true">
              {hasChildren ? (
                isExpanded ? (
                  <ChevronDown size={13} />
                ) : (
                  <ChevronRight size={13} />
                )
              ) : (
                <span className="odb-tree-chevron-dot" />
              )}
            </span>

            <span
              className="odb-tree-thumb"
              style={{
                borderColor: `${section.color || site.color || '#38bdf8'}66`,
                color: section.color || site.color || '#38bdf8',
              }}
            >
              {section.coverImageUrl ? (
                <img src={section.coverImageUrl} alt="" loading="lazy" decoding="async" />
              ) : isExpanded ? (
                <FolderOpen size={13} />
              ) : (
                <Folder size={13} />
              )}
            </span>

            <span className="odb-tree-title">{section.title}</span>
          </button>

          <div className="odb-tree-row-meta">
            {section.cardSlot && (
              <span
                className="odb-pill-slot"
                title={`Slot ${slotPrefix}${section.cardSlot}${ownerCardCount ? `/${ownerCardCount}` : ''}`}
              >
                {slotPrefix}
                {section.cardSlot}
                {ownerCardCount ? `/${ownerCardCount}` : ''}
              </span>
            )}

            {section.cardCount ? (
              <span
                className="odb-pill-ratio"
                title={`${confirmedChildren} di ${section.cardCount} confermate`}
              >
                {confirmedChildren}/{section.cardCount}
              </span>
            ) : hasChildren ? (
              <span className="odb-pill-count" title={`${children.length} elementi interni`}>
                {children.length}
              </span>
            ) : tasksTotal > 0 ? (
              <span className="odb-pill-count" title={`${tasksDone}/${tasksTotal} task completate`}>
                {tasksDone}/{tasksTotal}
              </span>
            ) : null}

            {noteCountHere > 0 && (
              <button
                type="button"
                className="odb-pill-note-mini"
                title={`${noteCountHere} note collegate a ${section.title}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setNotesDrawerOpen((prev) => ({ ...prev, [entry.key]: true }));
                }}
              >
                <StickyNote size={10} />
                <span>{noteCountHere}</span>
              </button>
            )}

            <button
              type="button"
              className={`odb-status-dot-btn ${stMeta.cls}`}
              title={`${stMeta.label} (${resolved.isManual ? 'Manuale' : 'Auto'}) · Clicca per cambiare`}
              aria-label={`Stato ${section.title}: ${stMeta.label}`}
              onClick={(e) => {
                e.stopPropagation();
                handleCycleSectionStatus(site, section);
              }}
            >
              <span className="odb-status-dot-core" />
            </button>

            <button
              type="button"
              className="odb-row-mini-btn"
              title={`Aggiungi nota collegata a "${section.title}"`}
              aria-label={`Aggiungi nota collegata a ${section.title}`}
              onClick={(e) => {
                e.stopPropagation();
                openNoteComposerForCard(entry.key, section.id);
              }}
            >
              <Plus size={12} />
            </button>

            <button
              type="button"
              className="odb-row-mini-btn"
              title={`Apri "${section.title}" in ORBIT`}
              aria-label={`Apri ${section.title}`}
              onClick={(e) => {
                e.stopPropagation();
                onOpenTarget(entryType, site.id, section.id);
              }}
            >
              <ArrowUpRight size={12} />
            </button>
          </div>
        </div>

        {hasChildren && isExpanded && (
          <div className="odb-tree-children" role="group" aria-label={`Contenuto di ${section.title}`}>
            {children.map((child) =>
              renderSectionBranch(entry, child, level + 1, section.cardCount)
            )}
          </div>
        )}
      </div>
    );
  };

  // Picker filtering
  const pickerNormalized = pickerSearch.trim().toLowerCase();
  const pickerProjects = useMemo(
    () =>
      sites.filter(
        (s) =>
          (s.entryType || 'website') === 'project' &&
          (!pickerNormalized || s.name.toLowerCase().includes(pickerNormalized))
      ),
    [sites, pickerNormalized]
  );
  const pickerWebsites = useMemo(
    () =>
      sites.filter(
        (s) =>
          (s.entryType || 'website') === 'website' &&
          (!pickerNormalized || s.name.toLowerCase().includes(pickerNormalized))
      ),
    [sites, pickerNormalized]
  );
  const pickerSections = useMemo(() => {
    const rows: Array<{ site: TradingVaultSite; section: TradingSectionItem; levelLabel: string }> =
      [];
    for (const site of sites) {
      for (const sec of site.sections || []) {
        const hay = `${site.name} ${sec.title}`.toLowerCase();
        if (pickerNormalized && !hay.includes(pickerNormalized)) continue;
        const depth = getSectionDepth(sec, site.sections);
        rows.push({
          site,
          section: sec,
          levelLabel: getSectionLevelLabel(depth),
        });
      }
    }
    return rows;
  }, [sites, pickerNormalized]);

  return (
    <div className="odb-root">
      {/* TOP BAR: KPI + FILTERS + PIN PICKER BUTTON */}
      <div className="odb-topbar">
        <div className="odb-topbar-left">
          <div className="odb-title-block">
            <span className="odb-eyebrow">ORBIT 777 · DASHBOARD 3×3</span>
            <h1>Projects &amp; Website Pinnati</h1>
          </div>
          <div className="odb-kpi-strip" aria-label="Riepilogo pinnati">
            <span className="odb-kpi-chip">
              <Pin size={12} />
              <strong>{stats.total}</strong> pinnati
            </span>
            <span className="odb-kpi-chip">
              <strong>{stats.projects}</strong> Projects · <strong>{stats.websites}</strong> Website
              {stats.sections > 0 ? ` · ${stats.sections} Sezioni` : ''}
            </span>
            <span className="odb-kpi-chip is-progress">
              <span className="odb-kpi-dot is-in-progress" />
              <strong>{stats.inProgress}</strong> in corso
            </span>
            <span className="odb-kpi-chip is-done">
              <span className="odb-kpi-dot is-done" />
              <strong>{stats.done}</strong> completati
            </span>
            <span className="odb-kpi-chip">
              <StickyNote size={12} />
              <strong>{stats.notesCount}</strong> note
            </span>
          </div>
        </div>

        <div className="odb-topbar-right">
          {savedNotice && (
            <span className="odb-saved-pill">
              <Check size={12} />
              {savedNotice}
            </span>
          )}
          <div className="odb-filter-group" role="group" aria-label="Filtra pinnati">
            {(
              [
                { id: 'all', label: 'Tutti' },
                { id: 'project', label: 'Projects' },
                { id: 'website', label: 'Website' },
                { id: 'section', label: 'Sezioni' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                className={`odb-filter-pill ${filter === f.id ? 'is-active' : ''}`}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className={`odb-picker-trigger ${pickerOpen ? 'is-open' : ''}`}
            onClick={() => setPickerOpen((v) => !v)}
          >
            <Pin size={14} />
            <span>Scegli pinnati</span>
          </button>
        </div>
      </div>

      {/* GLOBAL QUICK-ADD BAR */}
      {allPinnedEntries.length > 0 && (
        <form className="odb-quickadd-bar" onSubmit={handleGlobalQuickAdd}>
          <span className="odb-quickadd-badge">Quick-Add</span>
          <select
            className="odb-select is-compact"
            aria-label="Tipo elemento"
            value={qaKind}
            onChange={(e) => setQaKind(e.target.value as QuickAddKind)}
          >
            <option value="note">+ Nota</option>
            <option value="task">+ Task</option>
          </select>

          <select
            className="odb-select"
            aria-label="Project o Website pinnato"
            value={qaEntryKey}
            onChange={(e) => {
              const nextKey = e.target.value;
              setQaEntryKey(nextKey);
              const hit = allPinnedEntries.find((en) => en.key === nextKey);
              setQaSectionId(hit?.kind === 'section' && hit.section ? hit.section.id : '');
            }}
          >
            {allPinnedEntries.map((entry) => (
              <option key={entry.key} value={entry.key}>
                {entry.kind === 'section' && entry.section
                  ? `Sez: ${entry.section.title} (${entry.site.name})`
                  : `${entry.site.name} (${(entry.site.entryType || 'website') === 'project' ? 'Project' : 'Website'})`}
              </option>
            ))}
          </select>

          <select
            className="odb-select"
            aria-label="Collega a sezione, card o generale"
            value={qaSectionId}
            onChange={(e) => setQaSectionId(e.target.value)}
          >
            {qaActiveEntry?.kind !== 'section' && (
              <option value="">Generale (non collegata)</option>
            )}
            {qaSectionOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>

          <input
            type="text"
            className="odb-input"
            value={qaText}
            onChange={(e) => setQaText(e.target.value)}
            placeholder={
              qaKind === 'note'
                ? 'Scrivi una nota veloce (collegata o generale) e premi Invio...'
                : 'Scrivi una task veloce e premi Invio...'
            }
          />

          <button type="submit" className="odb-submit-btn" disabled={!qaText.trim()}>
            <Plus size={14} />
            <span>Aggiungi</span>
          </button>
        </form>
      )}

      {/* PIN PICKER PANEL (2 LEVELS: PROJECTS, WEBSITES, AND SECTIONS) */}
      {pickerOpen && (
        <section className="odb-picker-panel" aria-label="Selettore elementi pinnati">
          <div className="odb-picker-head">
            <div>
              <h2>Scegli cosa mostrare nella Dashboard 3×3</h2>
              <p>
                Livello 1: interi Projects o Website · Livello 2: singole Sezioni o Card specifiche.
              </p>
            </div>
            <div className="odb-picker-head-actions">
              <label className="odb-picker-search">
                <Search size={13} />
                <input
                  type="text"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="Cerca project, website o sezione..."
                />
              </label>
              <button
                type="button"
                className="odb-picker-close"
                onClick={() => setPickerOpen(false)}
              >
                <X size={14} />
                <span>Chiudi</span>
              </button>
            </div>
          </div>

          <div className="odb-picker-cols">
            {/* Projects column */}
            <div className="odb-picker-col">
              <div className="odb-picker-col-title">
                <Folder size={13} />
                <span>Projects ({pickerProjects.length})</span>
              </div>
              <div className="odb-picker-list">
                {pickerProjects.length === 0 ? (
                  <div className="odb-picker-empty">Nessun Project trovato.</div>
                ) : (
                  pickerProjects.map((site) => {
                    const isPinned = Boolean(site.dashboardPinned);
                    return (
                      <button
                        key={site.id}
                        type="button"
                        className={`odb-picker-item ${isPinned ? 'is-pinned' : ''}`}
                        onClick={() => handleToggleSitePin(site.id)}
                      >
                        <span
                          className="odb-picker-swatch"
                          style={{ background: site.color || '#38bdf8' }}
                        />
                        <span className="odb-picker-item-name">{site.name}</span>
                        <span className="odb-picker-item-state">
                          {isPinned ? 'Pinnato' : '+ Pin'}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Websites column */}
            <div className="odb-picker-col">
              <div className="odb-picker-col-title">
                <Globe size={13} />
                <span>Website ({pickerWebsites.length})</span>
              </div>
              <div className="odb-picker-list">
                {pickerWebsites.length === 0 ? (
                  <div className="odb-picker-empty">Nessun Website trovato.</div>
                ) : (
                  pickerWebsites.map((site) => {
                    const isPinned = Boolean(site.dashboardPinned);
                    return (
                      <button
                        key={site.id}
                        type="button"
                        className={`odb-picker-item ${isPinned ? 'is-pinned' : ''}`}
                        onClick={() => handleToggleSitePin(site.id)}
                      >
                        <span
                          className="odb-picker-swatch"
                          style={{ background: site.color || '#a3ff12' }}
                        />
                        <span className="odb-picker-item-name">{site.name}</span>
                        <span className="odb-picker-item-state">
                          {isPinned ? 'Pinnato' : '+ Pin'}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Sections Level-2 column */}
            <div className="odb-picker-col">
              <div className="odb-picker-col-title">
                <Layers size={13} />
                <span>Singole Sezioni / Card ({pickerSections.length})</span>
              </div>
              <div className="odb-picker-list">
                {pickerSections.length === 0 ? (
                  <div className="odb-picker-empty">Nessuna sezione disponibile.</div>
                ) : (
                  pickerSections.slice(0, 60).map(({ site, section, levelLabel }) => {
                    const isPinned = Boolean(section.dashboardPinned);
                    return (
                      <button
                        key={`${site.id}:${section.id}`}
                        type="button"
                        className={`odb-picker-item ${isPinned ? 'is-pinned' : ''}`}
                        onClick={() => handleToggleSectionPin(site.id, section.id)}
                      >
                        <span
                          className="odb-picker-swatch"
                          style={{ background: section.color || site.color || '#c084fc' }}
                        />
                        <span className="odb-picker-item-stack">
                          <span className="odb-picker-item-name">{section.title}</span>
                          <span className="odb-picker-item-sub">
                            {site.name} · {levelLabel}
                          </span>
                        </span>
                        <span className="odb-picker-item-state">
                          {isPinned ? 'Pinnata' : '+ Pin'}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SMART EMPTY STATE OR 3×3 GRID */}
      {allPinnedEntries.length === 0 ? (
        <section className="odb-empty-state" aria-label="Scegli i tuoi primi pinnati">
          <div className="odb-empty-head">
            <div className="odb-empty-icon">
              <Pin size={22} />
            </div>
            <div>
              <h2>Nessun Project o Website pinnato</h2>
              <p>
                Scegli qui sotto quali <strong>Projects</strong>, <strong>Website</strong> o{' '}
                <strong>singole Sezioni</strong> fissare nella tua griglia 3×3 — oppure usa il tasto
                Pin nella pagina principale.
              </p>
            </div>
          </div>

          <div className="odb-empty-quickgrid">
            {sites.slice(0, 9).map((site) => {
              const isProj = (site.entryType || 'website') === 'project';
              return (
                <button
                  key={site.id}
                  type="button"
                  className="odb-empty-quickcard"
                  style={{ '--odb-card-accent': site.color || '#38bdf8' } as React.CSSProperties}
                  onClick={() => handleToggleSitePin(site.id)}
                >
                  <div className="odb-empty-quickcard-top">
                    <span className="odb-empty-quickbadge">
                      {isProj ? 'PROJECT' : 'WEBSITE'}
                    </span>
                    <span className="odb-empty-quickpin">
                      <Pin size={12} /> Pinna
                    </span>
                  </div>
                  <div className="odb-empty-quickname">{site.name}</div>
                  <div className="odb-empty-quicksub">
                    {(site.sections || []).filter((s) => !s.parentId).length} sezioni ·{' '}
                    {(site.notes || []).length} note
                  </div>
                </button>
              );
            })}
          </div>

          <div className="odb-empty-footer">
            <button
              type="button"
              className="odb-picker-trigger"
              onClick={() => setPickerOpen(true)}
            >
              <Layers size={14} />
              <span>Apri selettore completo (anche singole Sezioni)</span>
            </button>
          </div>
        </section>
      ) : visibleEntries.length === 0 ? (
        <div className="odb-filtered-empty">
          Nessun elemento pinnato corrisponde al filtro selezionato.{' '}
          <button type="button" onClick={() => setFilter('all')}>
            Mostra tutti
          </button>
        </div>
      ) : (
        <div className="odb-grid-3x3" role="list" aria-label="Griglia 3x3 elementi pinnati">
          {visibleEntries.map((entry) => {
            const site = entry.site;
            const isSectionPin = entry.kind === 'section' && Boolean(entry.section);
            const rootSection = isSectionPin ? entry.section! : null;
            const entryType: TradingVaultEntryType = (site.entryType ||
              'website') as TradingVaultEntryType;
            const isProject = entryType === 'project';
            const cardAccent = (isSectionPin ? rootSection?.color : site.color) || '#38bdf8';

            const allSections = site.sections || [];
            const topLevelRows = isSectionPin
              ? allSections.filter((s) => s.parentId === rootSection!.id)
              : allSections.filter((s) => !s.parentId);

            const resolvedStatus = isSectionPin
              ? resolveSectionProgressStatus(rootSection!, allSections)
              : resolveSiteProgressStatus(site);
            const stMeta = statusDisplayMeta(resolvedStatus.status);

            const globalIdx = allPinnedEntries.findIndex((e) => e.key === entry.key);
            const isFirst = globalIdx <= 0;
            const isLast = globalIdx === allPinnedEntries.length - 1;

            // Notes scoped to this card (all notes for site pin, or notes linked to section/descendants for section pin)
            const cardNotes = (() => {
              const allNotes = site.notes || [];
              if (!isSectionPin || !rootSection) return allNotes;
              const scopeSet = getDescendantIdSet(rootSection.id, allSections);
              return allNotes.filter((n) => n.sectionId && scopeSet.has(n.sectionId));
            })();

            const composer = noteComposerByCard[entry.key];
            const isNotesOpen = Boolean(notesDrawerOpen[entry.key]);
            const linkOptions = buildFlattenedSectionOptions(
              allSections,
              isSectionPin ? rootSection?.id : undefined
            );
            const sectionTitleById = new Map(allSections.map((s) => [s.id, s.title]));
            const liveUrl = !isProject ? normalizeHttpUrl(site.url) : null;

            return (
              <article
                key={entry.key}
                role="listitem"
                draggable
                onDragStart={() => setDraggedKey(entry.key)}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (draggedKey && draggedKey !== entry.key) {
                    setDragOverKey(entry.key);
                  }
                }}
                onDragLeave={() => {
                  if (dragOverKey === entry.key) setDragOverKey(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggedKey && draggedKey !== entry.key) {
                    handleDropReorder(draggedKey, entry.key);
                  }
                  setDraggedKey(null);
                  setDragOverKey(null);
                }}
                onDragEnd={() => {
                  setDraggedKey(null);
                  setDragOverKey(null);
                }}
                className={`odb-card ${stMeta.cls} ${draggedKey === entry.key ? 'is-dragging' : ''} ${dragOverKey === entry.key ? 'is-drag-over' : ''}`}
                style={{ '--odb-card-accent': cardAccent } as React.CSSProperties}
              >
                {/* CLEAN DARK CARD HEADER */}
                <header className="odb-card-hero">
                  <div className="odb-card-hero-main">
                    <button
                      type="button"
                      className="odb-card-title-btn"
                      onClick={() =>
                        onOpenTarget(entryType, site.id, isSectionPin ? rootSection?.id : null)
                      }
                      title="Apri nel workspace"
                    >
                      <DashboardSiteLogo
                        url={site.url || ''}
                        badge={site.badge}
                        name={isSectionPin ? rootSection!.title : site.name}
                        color={cardAccent}
                        sectionCoverUrl={isSectionPin ? rootSection?.coverImageUrl : undefined}
                      />
                      <span className="odb-card-title-text">
                        <span className="odb-card-name-line">
                          <span className="odb-card-name">
                            {isSectionPin ? rootSection!.title : site.name}
                          </span>
                          <span className="odb-type-pill">
                            {isSectionPin
                              ? `SEZIONE · ${site.name}`
                              : isProject
                                ? 'PROJECT'
                                : 'WEBSITE'}
                          </span>
                        </span>
                        <span className="odb-card-sub">
                          {topLevelRows.length}{' '}
                          {isSectionPin ? 'card interne' : 'sezioni'} · {allSections.length} tot
                        </span>
                      </span>
                    </button>

                    <div className="odb-card-hero-right">
                      <div className="odb-card-controls">
                        <button
                          type="button"
                          className="odb-icon-btn"
                          disabled={isFirst}
                          title="Sposta prima"
                          aria-label="Sposta prima"
                          onClick={() => handleMovePin(entry.key, -1)}
                        >
                          <ArrowLeft size={12} />
                        </button>
                        <button
                          type="button"
                          className="odb-icon-btn"
                          disabled={isLast}
                          title="Sposta dopo"
                          aria-label="Sposta dopo"
                          onClick={() => handleMovePin(entry.key, 1)}
                        >
                          <ArrowRight size={12} />
                        </button>
                        <button
                          type="button"
                          className="odb-icon-btn is-unpin"
                          title="Rimuovi pin dalla Dashboard"
                          aria-label="Rimuovi pin"
                          onClick={() =>
                            isSectionPin && rootSection
                              ? handleToggleSectionPin(site.id, rootSection.id)
                              : handleToggleSitePin(site.id)
                          }
                        >
                          <PinOff size={12} />
                        </button>
                      </div>

                      <div className="odb-card-quick-actions">
                        <button
                          type="button"
                          className={`odb-note-add-btn ${composer?.open ? 'is-active' : ''}`}
                          title="Aggiungi nota (generale o collegata a una parte)"
                          onClick={() =>
                            openNoteComposerForCard(
                              entry.key,
                              isSectionPin && rootSection ? rootSection.id : ''
                            )
                          }
                        >
                          <Plus size={12} />
                          <span>Nota</span>
                        </button>

                        <button
                          type="button"
                          className={`odb-note-count-btn ${isNotesOpen ? 'is-active' : ''}`}
                          title="Mostra/nascondi note"
                          onClick={() =>
                            setNotesDrawerOpen((prev) => ({
                              ...prev,
                              [entry.key]: !prev[entry.key],
                            }))
                          }
                        >
                          <StickyNote size={12} />
                          <span>{cardNotes.length}</span>
                        </button>

                        {liveUrl && (
                          <a
                            href={liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="odb-icon-btn"
                            title={`Apri ${liveUrl}`}
                            aria-label={`Apri sito esterno ${site.name}`}
                          >
                            <ExternalLink size={12} />
                          </a>
                        )}

                        <button
                          type="button"
                          className="odb-icon-btn is-open"
                          title="Apri in ORBIT"
                          aria-label={`Apri ${site.name} in ORBIT`}
                          onClick={() =>
                            onOpenTarget(entryType, site.id, isSectionPin ? rootSection?.id : null)
                          }
                        >
                          <ArrowUpRight size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                </header>

                {/* INLINE NOTE COMPOSER (OPTIONAL LINK TO ANY PART OF PROJECT/WEBSITE) */}
                {composer?.open && (
                  <form
                    className="odb-note-composer"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!composer.text.trim()) return;
                      addNoteToSite(
                        site.id,
                        composer.text,
                        composer.sectionId || undefined,
                        composer.tone
                      );
                      setNoteComposerByCard((prev) => ({
                        ...prev,
                        [entry.key]: { ...composer, open: false, text: '' },
                      }));
                      setNotesDrawerOpen((prev) => ({ ...prev, [entry.key]: true }));
                    }}
                  >
                    <textarea
                      rows={2}
                      className="odb-note-textarea"
                      placeholder="Scrivi una nota veloce..."
                      value={composer.text}
                      onChange={(e) =>
                        setNoteComposerByCard((prev) => ({
                          ...prev,
                          [entry.key]: { ...composer, text: e.target.value },
                        }))
                      }
                      autoFocus
                    />
                    <div className="odb-note-composer-row">
                      <select
                        className="odb-note-link-select"
                        aria-label="Collega nota a una sezione o card"
                        value={composer.sectionId}
                        onChange={(e) =>
                          setNoteComposerByCard((prev) => ({
                            ...prev,
                            [entry.key]: { ...composer, sectionId: e.target.value },
                          }))
                        }
                      >
                        <option value="">Senza collegamento (Generale)</option>
                        {linkOptions.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            Collega: {opt.label}
                          </option>
                        ))}
                      </select>

                      <div className="odb-tone-dots" role="group" aria-label="Colore nota">
                        {NOTE_TONES.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            className={`odb-tone-dot ${composer.tone === t.id ? 'is-selected' : ''}`}
                            style={{ background: t.color }}
                            title={t.label}
                            onClick={() =>
                              setNoteComposerByCard((prev) => ({
                                ...prev,
                                [entry.key]: { ...composer, tone: t.id },
                              }))
                            }
                          />
                        ))}
                      </div>

                      <div className="odb-note-composer-btns">
                        <button
                          type="button"
                          className="odb-btn-ghost"
                          onClick={() =>
                            setNoteComposerByCard((prev) => ({
                              ...prev,
                              [entry.key]: { ...composer, open: false },
                            }))
                          }
                        >
                          Annulla
                        </button>
                        <button
                          type="submit"
                          className="odb-btn-save"
                          disabled={!composer.text.trim()}
                        >
                          Salva
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                {/* INLINE NOTES LIST (WHEN TOGGLED OPEN) */}
                {isNotesOpen && (
                  <div className="odb-notes-drawer">
                    <div className="odb-notes-drawer-head">
                      <span>Note ({cardNotes.length})</span>
                      <button
                        type="button"
                        onClick={() =>
                          openNoteComposerForCard(
                            entry.key,
                            isSectionPin && rootSection ? rootSection.id : ''
                          )
                        }
                      >
                        + Aggiungi
                      </button>
                    </div>
                    {cardNotes.length === 0 ? (
                      <div className="odb-notes-empty">
                        Nessuna nota ancora. Clicca <strong>+ Nota</strong> per aggiungerne una!
                      </div>
                    ) : (
                      <div className="odb-notes-list">
                        {cardNotes.map((note) => {
                          const linkedName = note.sectionId
                            ? sectionTitleById.get(note.sectionId)
                            : null;
                          return (
                            <div
                              key={note.id}
                              className={`odb-note-item is-tone-${note.tone || 'default'}`}
                            >
                              <div className="odb-note-item-body">
                                <p>{note.text}</p>
                                <div className="odb-note-item-meta">
                                  {linkedName ? (
                                    <button
                                      type="button"
                                      className="odb-note-link-chip"
                                      onClick={() =>
                                        onOpenTarget(entryType, site.id, note.sectionId!)
                                      }
                                      title={`Apri ${linkedName}`}
                                    >
                                      ↳ {linkedName}
                                    </button>
                                  ) : (
                                    <span className="odb-note-gen-chip">Generale</span>
                                  )}
                                  <span className="odb-note-date">{note.dateLabel}</span>
                                </div>
                              </div>
                              <button
                                type="button"
                                className="odb-note-del-btn"
                                title="Elimina nota"
                                aria-label="Elimina nota"
                                onClick={() => deleteNoteFromSite(site.id, note.id)}
                              >
                                <Trash2 size={11} />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* 3-LEVEL EXPANDABLE TREE: SEZIONI -> CARD -> CARD/OPTION */}
                <div className="odb-card-tree">
                  {topLevelRows.length === 0 ? (
                    <div className="odb-tree-empty">
                      <span>
                        Nessuna {isSectionPin ? 'Card' : 'Sezione'} creata ancora.
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenTarget(entryType, site.id, isSectionPin ? rootSection?.id : null)
                        }
                      >
                        Apri per aggiungere →
                      </button>
                    </div>
                  ) : (
                    topLevelRows.map((sec) =>
                      renderSectionBranch(
                        entry,
                        sec,
                        isSectionPin ? 1 : 0,
                        isSectionPin ? rootSection?.cardCount : site.cardCount
                      )
                    )
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
