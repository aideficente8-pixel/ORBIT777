import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NativeModalDialog } from './NativeModalDialog';
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  ImagePlus,
  Maximize2,
  Pin,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  TRADING_COLOR_SWATCHES,
  getChildLevelLabel,
  getSectionAncestors,
  getSectionLevelLabel,
  getWorkingsItems,
  hydrateTradingSite,
  loadTradingVaultLocal,
  normalizeSitesSectionOrder,
  saveTradingVaultLocal,
  toggleSectionDashboardPin,
  toggleSiteDashboardPin,
  type BuilderCardWidth,
  type TradingChecklistItem,
  type TradingCompanionSite,
  type TradingGalleryImage,
  type TradingNoteItem,
  type TradingSectionHowToItem,
  type TradingSectionItem,
  type TradingVaultEntryType,
  type TradingVaultSite,
  type TradingWorkingsItem,
} from '../data/tradingVaultData';
import '../styles/orbit-covers.css';

type DetailTab = 'tasks' | 'notes' | 'resources' | 'howto' | 'workings';

const INNER_SIZE_OPTIONS: readonly BuilderCardWidth[] = [1, 1.5, 2, 2.5, 3, 4];
const PARENT_SIZE_OPTIONS: readonly BuilderCardWidth[] = [1.5, 2, 2.5, 3];
const COVERS_SIZES_STORAGE_KEY = 'orbit777-covers-sizes-v1';

interface ScopeSizePrefs {
  inner?: BuilderCardWidth;
  parent?: BuilderCardWidth;
  gallery?: BuilderCardWidth;
}

function loadSizePrefs(): Record<string, ScopeSizePrefs> {
  try {
    const raw = localStorage.getItem(COVERS_SIZES_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function getChildGridVars(size: BuilderCardWidth, fullWidth: boolean): React.CSSProperties {
  if (fullWidth) {
    if (size === 1) return { '--ocv-child-cols': 1, '--ocv-child-h': '320px' } as React.CSSProperties;
    if (size === 1.5) return { '--ocv-child-cols': 2, '--ocv-child-h': '240px' } as React.CSSProperties;
    if (size === 2) return { '--ocv-child-cols': 3, '--ocv-child-h': '185px' } as React.CSSProperties;
    if (size === 2.5) return { '--ocv-child-cols': 4, '--ocv-child-h': '155px' } as React.CSSProperties;
    if (size === 3) return { '--ocv-child-cols': 5, '--ocv-child-h': '132px' } as React.CSSProperties;
    return { '--ocv-child-cols': 6, '--ocv-child-h': '112px' } as React.CSSProperties;
  }
  if (size === 1) return { '--ocv-child-cols': 1, '--ocv-child-h': '300px' } as React.CSSProperties;
  if (size === 1.5) return { '--ocv-child-cols': 2, '--ocv-child-h': '235px' } as React.CSSProperties;
  if (size === 2) return { '--ocv-child-cols': 2, '--ocv-child-h': '185px' } as React.CSSProperties;
  if (size === 2.5) return { '--ocv-child-cols': 3, '--ocv-child-h': '145px' } as React.CSSProperties;
  if (size === 3) return { '--ocv-child-cols': 3, '--ocv-child-h': '132px' } as React.CSSProperties;
  return { '--ocv-child-cols': 4, '--ocv-child-h': '114px' } as React.CSSProperties;
}

function getParentSplitVars(size: BuilderCardWidth): React.CSSProperties {
  if (size === 1.5) return { '--ocv-parent-fr': '4fr', '--ocv-children-fr': '8fr', '--ocv-parent-h': '280px' } as React.CSSProperties;
  if (size === 2) return { '--ocv-parent-fr': '5.5fr', '--ocv-children-fr': '6.5fr', '--ocv-parent-h': '360px' } as React.CSSProperties;
  if (size === 2.5) return { '--ocv-parent-fr': '6.5fr', '--ocv-children-fr': '5.5fr', '--ocv-parent-h': '410px' } as React.CSSProperties;
  return { '--ocv-parent-fr': '7.5fr', '--ocv-children-fr': '4.5fr', '--ocv-parent-h': '460px' } as React.CSSProperties;
}

function getGalleryGridVars(size: BuilderCardWidth): React.CSSProperties {
  if (size === 1) return { '--ocv-gal-cols': 1, '--ocv-gal-h': '320px' } as React.CSSProperties;
  if (size === 1.5) return { '--ocv-gal-cols': 2, '--ocv-gal-h': '230px' } as React.CSSProperties;
  if (size === 2) return { '--ocv-gal-cols': 3, '--ocv-gal-h': '170px' } as React.CSSProperties;
  if (size === 2.5) return { '--ocv-gal-cols': 3, '--ocv-gal-h': '135px' } as React.CSSProperties;
  if (size === 3) return { '--ocv-gal-cols': 4, '--ocv-gal-h': '125px' } as React.CSSProperties;
  return { '--ocv-gal-cols': 5, '--ocv-gal-h': '105px' } as React.CSSProperties;
}

interface CoverTarget {
  kind: 'site' | 'section';
  siteId: string;
  sectionId?: string;
}

function resolveCoverUrl(
  node: TradingVaultSite | TradingSectionItem,
  isSite: boolean
): string | undefined {
  if (isSite) {
    const site = node as TradingVaultSite;
    return site.coverImageUrl || site.screenshotUrl || site.gallery?.[0]?.url;
  }
  const sec = node as TradingSectionItem;
  return sec.coverImageUrl || sec.images?.[0]?.url;
}

export const OrbitCoversView: React.FC<{ entryMode?: TradingVaultEntryType }> = ({
  entryMode = 'project',
}) => {
  const [sites, setSites] = useState<TradingVaultSite[]>(() => loadTradingVaultLocal());
  const initialDeepTarget = useRef<{ siteId: string; scope: string } | null>((() => {
    try {
      const raw = sessionStorage.getItem('orbit777-builder-open-target');
      if (!raw) return null;
      sessionStorage.removeItem('orbit777-builder-open-target');
      return JSON.parse(raw);
    } catch {
      return null;
    }
  })());
  const [selectedSiteId, setSelectedSiteId] = useState<string>(
    () =>
      initialDeepTarget.current?.siteId ||
      loadTradingVaultLocal().find((s) => (s.entryType || 'website') === entryMode)?.id ||
      ''
  );
  // Navigation stack of TradingSectionItem IDs inside the active project:
  // [] = Project level, [secId] = Sezione, [secId, cardId] = Card, ...
  const [folderPath, setFolderPath] = useState<string[]>(() => {
    const t = initialDeepTarget.current;
    if (!t || !t.scope || t.scope === 'overview') return [];
    const hitSite = loadTradingVaultLocal().find((s) => s.id === t.siteId);
    const hitSec = hitSite?.sections?.find((sec) => sec.id === t.scope);
    if (!hitSite || !hitSec) return [];
    const ancestors = getSectionAncestors(hitSec, hitSite.sections);
    return [...ancestors.map((a) => a.id), hitSec.id];
  });
  // '__current__' means the left parent card is selected; otherwise a child section ID
  const [selectedChildId, setSelectedChildId] = useState<string>('__current__');
  const [detailTab, setDetailTab] = useState<DetailTab>('tasks');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<{ url: string; title: string } | null>(null);

  // Inline quick-add states
  const [newTaskText, setNewTaskText] = useState('');
  const [newNoteText, setNewNoteText] = useState('');
  const [showNewChildForm, setShowNewChildForm] = useState(false);
  const [newChildTitle, setNewChildTitle] = useState('');
  const [sizePrefsMap, setSizePrefsMap] = useState<Record<string, ScopeSizePrefs>>(() =>
    loadSizePrefs()
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetRef = useRef<{ target: CoverTarget; mode: 'cover' | 'gallery' } | null>(
    null
  );

  // Sync with live disk-backed vault on mount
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

  const visibleSites = useMemo(
    () => sites.filter((s) => (s.entryType || 'website') === entryMode),
    [sites, entryMode]
  );

  useEffect(() => {
    if (!visibleSites.some((s) => s.id === selectedSiteId)) {
      setSelectedSiteId(visibleSites[0]?.id || '');
      setFolderPath([]);
      setSelectedChildId('__current__');
    }
  }, [visibleSites, selectedSiteId]);

  const activeSite = useMemo(
    () => visibleSites.find((s) => s.id === selectedSiteId) || visibleSites[0] || null,
    [visibleSites, selectedSiteId]
  );

  const persistSites = (nextSites: TradingVaultSite[], notice?: string) => {
    const orderedSites = normalizeSitesSectionOrder(nextSites);
    setSites(orderedSites);
    saveTradingVaultLocal(orderedSites);
    if (notice) {
      setSavedNotice(notice);
      window.setTimeout(() => {
        setSavedNotice((prev) => (prev === notice ? null : prev));
      }, 1800);
    }
    fetch('/api/orbit-777/trading-vault', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sites: orderedSites }),
    }).catch(() => {});
  };

  const updateActiveSite = (
    updater: (site: TradingVaultSite) => TradingVaultSite,
    notice?: string
  ) => {
    if (!activeSite) return;
    const next = sites.map((s) => (s.id === activeSite.id ? updater(s) : s));
    persistSites(next, notice);
  };

  // Resolve folder chain from folderPath
  const folderChain = useMemo(() => {
    if (!activeSite) return [];
    const byId = new Map((activeSite.sections || []).map((s) => [s.id, s]));
    const chain: TradingSectionItem[] = [];
    for (const id of folderPath) {
      const hit = byId.get(id);
      if (!hit) break;
      chain.push(hit);
    }
    return chain;
  }, [activeSite, folderPath]);

  const depth = folderChain.length; // 0 = Project, 1 = Sezione, 2 = Card, 3+ = Card/Option
  const currentParentSection = depth > 0 ? folderChain[depth - 1] : null;
  const directChildren = useMemo(() => {
    if (!activeSite) return [];
    const all = activeSite.sections || [];
    if (!currentParentSection) {
      return all.filter((s) => !s.parentId);
    }
    return all.filter((s) => s.parentId === currentParentSection.id);
  }, [activeSite, currentParentSection]);

  const selectedSection: TradingSectionItem | null = useMemo(() => {
    if (selectedChildId === '__current__') return currentParentSection;
    return directChildren.find((c) => c.id === selectedChildId) || currentParentSection;
  }, [selectedChildId, currentParentSection, directChildren]);

  const currentLevelLabel =
    depth === 0
      ? entryMode === 'project'
        ? 'Project'
        : 'Website'
      : getSectionLevelLabel(depth - 1);
  const childLevelLabel = getChildLevelLabel(depth - 1);

  // Data for the currently selected node (either activeSite or selectedSection)
  const detailData = useMemo(() => {
    if (!activeSite) {
      return {
        title: '',
        tasks: [] as TradingChecklistItem[],
        notes: [] as TradingNoteItem[],
        images: [] as TradingGalleryImage[],
        links: [] as TradingCompanionSite[],
        howTos: [] as TradingSectionHowToItem[],
        workings: [] as TradingWorkingsItem[],
      };
    }
    if (!selectedSection) {
      return {
        title: activeSite.name,
        tasks: activeSite.generalTasks || activeSite.checklist || [],
        notes: (activeSite.notes || []).filter((n) => !n.sectionId),
        images: activeSite.gallery || [],
        links: activeSite.companions || [],
        howTos: activeSite.overviewHowTos || [],
        workings: getWorkingsItems(activeSite.workings),
      };
    }
    return {
      title: selectedSection.title,
      tasks: selectedSection.tasks || [],
      notes: (activeSite.notes || []).filter((n) => n.sectionId === selectedSection.id),
      images: selectedSection.images || [],
      links: selectedSection.websites || [],
      howTos: selectedSection.howTos || [],
      workings: getWorkingsItems(selectedSection.workings),
    };
  }, [activeSite, selectedSection]);

  // Handlers
  const handleSelectProject = (siteId: string) => {
    setSelectedSiteId(siteId);
    setFolderPath([]);
    setSelectedChildId('__current__');
    setShowNewChildForm(false);
  };

  const handleEnterSection = (sectionId: string) => {
    setFolderPath((prev) => [...prev, sectionId]);
    setSelectedChildId('__current__');
    setShowNewChildForm(false);
  };

  const handleToggleTask = (taskId: string) => {
    updateActiveSite((site) => {
      if (!selectedSection) {
        const list = site.generalTasks || site.checklist || [];
        const updated = list.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t));
        return site.generalTasks
          ? { ...site, generalTasks: updated }
          : { ...site, checklist: updated };
      }
      return {
        ...site,
        sections: (site.sections || []).map((sec) =>
          sec.id === selectedSection.id
            ? {
                ...sec,
                tasks: (sec.tasks || []).map((t) =>
                  t.id === taskId ? { ...t, done: !t.done } : t
                ),
              }
            : sec
        ),
      };
    }, 'Task aggiornato');
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTaskText.trim();
    if (!clean) return;
    const item: TradingChecklistItem = {
      id: `task-${Date.now()}`,
      text: clean,
      done: false,
    };
    updateActiveSite((site) => {
      if (!selectedSection) {
        return { ...site, generalTasks: [...(site.generalTasks || []), item] };
      }
      return {
        ...site,
        sections: (site.sections || []).map((sec) =>
          sec.id === selectedSection.id
            ? { ...sec, tasks: [...(sec.tasks || []), item] }
            : sec
        ),
      };
    }, 'Task aggiunto');
    setNewTaskText('');
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newNoteText.trim();
    if (!clean) return;
    const note: TradingNoteItem = {
      id: `note-${Date.now()}`,
      text: clean,
      dateLabel: new Date().toLocaleDateString('it-IT', { day: '2-digit', month: 'short' }),
      sectionId: selectedSection ? selectedSection.id : undefined,
    };
    updateActiveSite(
      (site) => ({ ...site, notes: [note, ...(site.notes || [])] }),
      'Nota salvata'
    );
    setNewNoteText('');
  };

  const handleDeleteNote = (noteId: string) => {
    updateActiveSite(
      (site) => ({ ...site, notes: (site.notes || []).filter((n) => n.id !== noteId) }),
      'Nota rimossa'
    );
  };

  const handleCreateChild = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newChildTitle.trim();
    if (!clean || !activeSite) return;
    const color =
      TRADING_COLOR_SWATCHES[(activeSite.sections || []).length % TRADING_COLOR_SWATCHES.length];
    const nextSec: TradingSectionItem = {
      id: `sec-${Date.now()}`,
      parentId: currentParentSection ? currentParentSection.id : undefined,
      title: clean,
      color,
      tasks: [],
      howTos: [],
      images: [],
      websites: [],
    };
    updateActiveSite(
      (site) => ({ ...site, sections: [...(site.sections || []), nextSec] }),
      `${childLevelLabel} creata`
    );
    setNewChildTitle('');
    setShowNewChildForm(false);
    setSelectedChildId(nextSec.id);
  };

  const triggerImageUpload = (target: CoverTarget, mode: 'cover' | 'gallery') => {
    uploadTargetRef.current = { target, mode };
    fileInputRef.current?.click();
  };

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const req = uploadTargetRef.current;
    e.target.value = '';
    if (!file || !req) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      updateActiveSite((site) => {
        if (req.target.kind === 'site') {
          if (req.mode === 'cover') {
            return { ...site, coverImageUrl: dataUrl };
          }
          const img: TradingGalleryImage = {
            id: `img-${Date.now()}`,
            url: dataUrl,
            caption: file.name,
          };
          return { ...site, gallery: [img, ...(site.gallery || [])] };
        }
        return {
          ...site,
          sections: (site.sections || []).map((sec) => {
            if (sec.id !== req.target.sectionId) return sec;
            if (req.mode === 'cover') {
              return { ...sec, coverImageUrl: dataUrl };
            }
            const img: TradingGalleryImage = {
              id: `img-${Date.now()}`,
              url: dataUrl,
              caption: file.name,
            };
            return { ...sec, images: [img, ...(sec.images || [])] };
          }),
        };
      }, req.mode === 'cover' ? 'Copertina aggiornata' : 'Foto aggiunta');
    };
    reader.readAsDataURL(file);
  };

  if (!activeSite) {
    return (
      <div className="ocv-shell">
        <div className="ocv-empty">Nessun progetto trovato in questo workspace.</div>
      </div>
    );
  }

  const parentNode: TradingVaultSite | TradingSectionItem = currentParentSection || activeSite;
  const parentCoverUrl = resolveCoverUrl(parentNode, !currentParentSection);
  const parentTitle = currentParentSection ? currentParentSection.title : activeSite.name;
  const parentDesc = currentParentSection
    ? currentParentSection.description || ''
    : activeSite.howShort || '';

  const parentCardCount = currentParentSection
    ? currentParentSection.cardCount
    : activeSite.cardCount;
  const parentConfirmedChildren = directChildren.filter((c) => Boolean(c.cardSlot)).length;
  const parentOwnerCardCount =
    depth >= 2
      ? folderChain[depth - 2]?.cardCount
      : depth === 1
      ? activeSite.cardCount
      : undefined;
  const parentSlotPrefix = depth >= 3 ? 'O' : 'C';
  const parentSlotText =
    currentParentSection?.cardSlot
      ? `${parentSlotPrefix}${currentParentSection.cardSlot}${
          parentOwnerCardCount ? `/${parentOwnerCardCount}` : ''
        }`
      : null;
  const parentCountText = parentCardCount
    ? `${parentConfirmedChildren}/${parentCardCount}`
    : null;

  const scopeKey = `${activeSite.id}:${currentParentSection ? currentParentSection.id : 'overview'}`;
  const builderScopeLayout =
    activeSite.builderLayouts?.[currentParentSection ? currentParentSection.id : 'overview'];
  const activeInnerSize: BuilderCardWidth =
    sizePrefsMap[scopeKey]?.inner ?? builderScopeLayout?.coversInnerSize ?? 2;
  const activeParentSize: BuilderCardWidth =
    sizePrefsMap[scopeKey]?.parent ?? builderScopeLayout?.coversParentSize ?? 2;
  const activeGallerySize: BuilderCardWidth = sizePrefsMap[scopeKey]?.gallery ?? 2;

  const updateSizePref = (patch: Partial<ScopeSizePrefs>) => {
    setSizePrefsMap((prev) => {
      const next = {
        ...prev,
        [scopeKey]: { ...prev[scopeKey], ...patch },
      };
      try {
        localStorage.setItem(COVERS_SIZES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  return (
    <div className="ocv-shell">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleFileSelected}
      />

      {/* Left Project Rail */}
      <aside className="ocv-rail" aria-label="Progetti">
        <div className="ocv-rail-label">
          {entryMode === 'project' ? 'Progetti' : 'Website'} ({visibleSites.length})
        </div>
        <div className="ocv-rail-list">
          {visibleSites.map((site) => {
            const active = site.id === activeSite.id;
            return (
              <div key={site.id} className={`ocv-rail-row ${active ? 'is-active' : ''}`}>
                <button
                  type="button"
                  className={`ocv-rail-item ${active ? 'is-active' : ''}`}
                  onClick={() => handleSelectProject(site.id)}
                >
                  <span
                    className="ocv-rail-badge"
                    style={{
                      background: `${site.color || '#bef264'}24`,
                      color: site.color || '#bef264',
                      border: `1px solid ${site.color || '#bef264'}55`,
                    }}
                  >
                    {(site.badge || site.name.slice(0, 2)).slice(0, 2).toUpperCase()}
                  </span>
                  <span className="ocv-rail-name">{site.name}</span>
                </button>
                <button
                  type="button"
                  className={`ocv-rail-pin-btn ${site.dashboardPinned ? 'is-pinned' : ''}`}
                  aria-pressed={Boolean(site.dashboardPinned)}
                  title={site.dashboardPinned ? 'Rimuovi dalla Dashboard' : 'Pinna nella Dashboard'}
                  onClick={() => {
                    const res = toggleSiteDashboardPin(sites, site.id);
                    persistSites(res.sites, res.pinned ? 'Pinnato nella Dashboard' : 'Rimosso dalla Dashboard');
                  }}
                >
                  <Pin size={12} />
                </button>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Main Content */}
      <div className="ocv-main">
        {/* 4-Level Breadcrumb Bar */}
        <header className="ocv-header">
          <nav className="ocv-breadcrumbs" aria-label="Percorso cartelle">
            <button
              type="button"
              className={`ocv-crumb ${depth === 0 ? 'is-current' : ''}`}
              onClick={() => {
                setFolderPath([]);
                setSelectedChildId('__current__');
              }}
            >
              <span className="ocv-crumb-level">
                {entryMode === 'project' ? 'Project' : 'Website'}
              </span>
              <span>{activeSite.name}</span>
            </button>

            {folderChain.map((sec, idx) => {
              const ownerCount = idx === 0 ? activeSite.cardCount : folderChain[idx - 1]?.cardCount;
              const prefix = idx >= 2 ? 'O' : 'C';
              const secChildren = (activeSite.sections || []).filter((s) => s.parentId === sec.id);
              const secConfirmed = secChildren.filter((s) => Boolean(s.cardSlot)).length;
              return (
                <React.Fragment key={sec.id}>
                  <span className="ocv-crumb-sep">/</span>
                  <button
                    type="button"
                    className={`ocv-crumb ${idx === depth - 1 ? 'is-current' : ''}`}
                    onClick={() => {
                      setFolderPath(folderPath.slice(0, idx + 1));
                      setSelectedChildId('__current__');
                    }}
                  >
                    <span className="ocv-crumb-level">{getSectionLevelLabel(idx)}</span>
                    <span>{sec.title}</span>
                    {sec.cardSlot && (
                      <span className="ocv-slot-pill">
                        {prefix}
                        {sec.cardSlot}
                        {ownerCount ? `/${ownerCount}` : ''}
                      </span>
                    )}
                    {sec.cardCount && (
                      <span className="ocv-count-pill">
                        {secConfirmed}/{sec.cardCount}
                      </span>
                    )}
                  </button>
                </React.Fragment>
              );
            })}
          </nav>

          <div className="ocv-header-actions">
            {savedNotice && <span className="ocv-saved-pill">{savedNotice}</span>}
            {(() => {
              const targetSec = currentParentSection;
              const isPinnedNow = targetSec
                ? Boolean(targetSec.dashboardPinned)
                : Boolean(activeSite.dashboardPinned);
              return (
                <button
                  type="button"
                  className={`ocv-btn ocv-pin-btn ${isPinnedNow ? 'is-pinned' : ''}`}
                  aria-pressed={isPinnedNow}
                  title={
                    targetSec
                      ? isPinnedNow
                        ? `Rimuovi "${targetSec.title}" dalla Dashboard`
                        : `Pinna "${targetSec.title}" nella Dashboard`
                      : isPinnedNow
                        ? `Rimuovi "${activeSite.name}" dalla Dashboard`
                        : `Pinna "${activeSite.name}" nella Dashboard`
                  }
                  onClick={() => {
                    const res = targetSec
                      ? toggleSectionDashboardPin(sites, activeSite.id, targetSec.id)
                      : toggleSiteDashboardPin(sites, activeSite.id);
                    persistSites(res.sites, res.pinned ? 'Pinnato nella Dashboard' : 'Rimosso dalla Dashboard');
                  }}
                >
                  <Pin size={13} /> {targetSec ? (isPinnedNow ? 'Sez. Pinnata' : 'Pin Sezione') : (isPinnedNow ? 'Pinnato' : 'Pin Dashboard')}
                </button>
              );
            })()}
            {depth > 0 && (
              <button
                type="button"
                className="ocv-btn"
                onClick={() => {
                  setFolderPath((prev) => prev.slice(0, -1));
                  setSelectedChildId('__current__');
                }}
              >
                <ArrowLeft size={13} /> Indietro
              </button>
            )}
            <button
              type="button"
              className="ocv-btn is-primary"
              onClick={() => setShowNewChildForm((v) => !v)}
            >
              <Plus size={13} /> {childLevelLabel}
            </button>
          </div>
        </header>

        {/* Side-by-Side Split: Cartella Madre (LEFT, solo dentro Sezioni/Card) + Gruppo Figli (RIGHT) */}
        <section
          className="ocv-split"
          style={
            currentParentSection
              ? getParentSplitVars(activeParentSize)
              : ({ gridTemplateColumns: '1fr' } as React.CSSProperties)
          }
        >
          {/* LEFT: Cartella Madre (nascosta sulla pagina principale del Project) */}
          {currentParentSection && (
          <div
            className={`ocv-parent-card ${
              selectedChildId === '__current__' ? 'is-selected' : ''
            }`}
            onClick={() => setSelectedChildId('__current__')}
          >
            <div className="ocv-parent-media">
              {parentCoverUrl ? (
                <img src={parentCoverUrl} alt={parentTitle} loading="lazy" decoding="async" />
              ) : (
                <div className="ocv-fallback-cover">
                  <span className="ocv-fallback-kicker">{currentLevelLabel}</span>
                  <div className="ocv-fallback-title">{parentTitle}</div>
                  <span className="ocv-kicker">Nessuna copertina · passa sopra per caricarla</span>
                </div>
              )}

              <div className="ocv-hover-bar">
                {parentCoverUrl && (
                  <button
                    type="button"
                    className="ocv-media-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      setLightbox({ url: parentCoverUrl, title: parentTitle });
                    }}
                  >
                    <Maximize2 size={12} /> Ingrandisci
                  </button>
                )}
                <button
                  type="button"
                  className="ocv-media-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerImageUpload(
                      currentParentSection
                        ? { kind: 'section', siteId: activeSite.id, sectionId: currentParentSection.id }
                        : { kind: 'site', siteId: activeSite.id },
                      'cover'
                    );
                  }}
                >
                  <ImagePlus size={12} /> Copertina
                </button>
              </div>
            </div>

            <div className="ocv-parent-footer">
              <div className="ocv-parent-meta">
                <span className="ocv-kicker">{currentLevelLabel} · Cartella madre</span>
                <div className="ocv-size-group" onClick={(e) => e.stopPropagation()}>
                  <select
                    className="ocv-size-select"
                    aria-label="Dimensione cartella madre"
                    title="Dimensione copertina principale"
                    value={activeParentSize}
                    onChange={(e) =>
                      updateSizePref({ parent: Number(e.target.value) as BuilderCardWidth })
                    }
                  >
                    {PARENT_SIZE_OPTIONS.map((sz) => (
                      <option key={sz} value={sz}>
                        {sz}
                      </option>
                    ))}
                  </select>
                  <span className="ocv-kicker">
                    {directChildren.length} {childLevelLabel}
                  </span>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h2 className="ocv-parent-title">{parentTitle}</h2>
                {(parentSlotText || parentCountText) && (
                  <span className="ocv-badge-row">
                    {parentSlotText && (
                      <span
                        className="ocv-slot-pill"
                        title={`Confermata come ${parentSlotText}`}
                      >
                        {parentSlotText}
                      </span>
                    )}
                    {parentCountText && (
                      <span
                        className="ocv-count-pill"
                        title={`${parentConfirmedChildren} di ${parentCardCount} card confermate`}
                      >
                        {parentCountText}
                      </span>
                    )}
                  </span>
                )}
              </div>
              {parentDesc && <p className="ocv-parent-desc">{parentDesc}</p>}
            </div>
          </div>
          )}

          {/* RIGHT: Gruppo card dei figli */}
          <div className="ocv-children-box">
            <div className="ocv-children-head">
              <span className="ocv-kicker">
                {childLevelLabel} di {parentTitle}
              </span>
              <div className="ocv-size-group">
                <select
                  className="ocv-size-select"
                  aria-label="Dimensione card interne"
                  title="Dimensione card interne"
                  value={activeInnerSize}
                  onChange={(e) =>
                    updateSizePref({ inner: Number(e.target.value) as BuilderCardWidth })
                  }
                >
                  {INNER_SIZE_OPTIONS.map((sz) => (
                    <option key={sz} value={sz}>
                      {sz}
                    </option>
                  ))}
                </select>
                <span className="ocv-kicker">{directChildren.length}</span>
              </div>
            </div>

            {showNewChildForm && (
              <form className="ocv-inline-form" onSubmit={handleCreateChild}>
                <input
                  className="ocv-input"
                  value={newChildTitle}
                  onChange={(e) => setNewChildTitle(e.target.value)}
                  placeholder={`Nome nuova ${childLevelLabel}...`}
                  autoFocus
                />
                <button type="submit" className="ocv-btn is-primary">
                  Crea
                </button>
                <button
                  type="button"
                  className="ocv-btn"
                  onClick={() => setShowNewChildForm(false)}
                >
                  <X size={13} />
                </button>
              </form>
            )}

            {directChildren.length > 0 ? (
              <div
                className={`ocv-children-grid ${!currentParentSection && activeInnerSize >= 3 ? 'is-compact' : ''}`}
                style={getChildGridVars(activeInnerSize, !currentParentSection)}
              >
                {directChildren.map((child) => {
                  const childCover = resolveCoverUrl(child, false);
                  const childSubList = (activeSite.sections || []).filter(
                    (s) => s.parentId === child.id
                  );
                  const subCount = childSubList.length;
                  const childConfirmedSubs = childSubList.filter((s) => Boolean(s.cardSlot)).length;
                  const childSlotPrefix = depth >= 2 ? 'O' : 'C';
                  const childSlotText = child.cardSlot
                    ? `${childSlotPrefix}${child.cardSlot}${
                        parentCardCount ? `/${parentCardCount}` : ''
                      }`
                    : null;
                  const childCountText = child.cardCount
                    ? `${childConfirmedSubs}/${child.cardCount}`
                    : null;
                  const openTasks = (child.tasks || []).filter((t) => !t.done).length;
                  const isSelected = selectedChildId === child.id;

                  return (
                    <div
                      key={child.id}
                      className={`ocv-child-card ${isSelected ? 'is-selected' : ''}`}
                      onClick={() => setSelectedChildId(child.id)}
                      onDoubleClick={() => handleEnterSection(child.id)}
                    >
                      <div className="ocv-child-media">
                        {childCover ? (
                          <img src={childCover} alt={child.title} loading="lazy" decoding="async" />
                        ) : (
                          <div
                            className="ocv-fallback-cover"
                            style={{
                              background: `linear-gradient(135deg, ${child.color || '#334155'}33, #0f172a)`,
                            }}
                          >
                            <span className="ocv-fallback-kicker">{childLevelLabel}</span>
                            <div
                              className="ocv-fallback-title"
                              style={{ fontSize: 15 }}
                            >
                              {child.title}
                            </div>
                          </div>
                        )}

                        <div className="ocv-hover-bar">
                          {childCover && (
                            <button
                              type="button"
                              className="ocv-media-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                setLightbox({ url: childCover, title: child.title });
                              }}
                              title="Ingrandisci immagine"
                            >
                              <Maximize2 size={11} />
                            </button>
                          )}
                          <button
                            type="button"
                            className="ocv-media-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              triggerImageUpload(
                                { kind: 'section', siteId: activeSite.id, sectionId: child.id },
                                'cover'
                              );
                            }}
                            title="Cambia copertina"
                          >
                            <ImagePlus size={11} />
                          </button>
                        </div>
                      </div>

                      <div className="ocv-child-footer">
                        <div className="ocv-child-info">
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <div className="ocv-child-title">{child.title}</div>
                            {(childSlotText || childCountText) && (
                              <span className="ocv-badge-row">
                                {childSlotText && (
                                  <span
                                    className="ocv-slot-pill"
                                    title={`Confermata come ${childSlotText}`}
                                  >
                                    {childSlotText}
                                  </span>
                                )}
                                {childCountText && (
                                  <span
                                    className="ocv-count-pill"
                                    title={`${childConfirmedSubs} di ${child.cardCount} card confermate`}
                                  >
                                    {childCountText}
                                  </span>
                                )}
                              </span>
                            )}
                          </div>
                          <div className="ocv-child-sub">
                            {subCount > 0
                              ? `${subCount} ${getChildLevelLabel(depth)}`
                              : `${openTasks} task aperti`}
                          </div>
                        </div>

                        <button
                          type="button"
                          className="ocv-enter-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEnterSection(child.id);
                          }}
                        >
                          Entra <ArrowRight size={11} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="ocv-empty">
                Nessuna {childLevelLabel} dentro <strong>{parentTitle}</strong>. Clicca{' '}
                <strong>+ {childLevelLabel}</strong> in alto per aggiungerne una.
              </div>
            )}
          </div>
        </section>

        {/* Bottom Single Clean Tabbed Detail Panel */}
        <section className="ocv-detail">
          <div className="ocv-detail-head">
            <div className="ocv-detail-title-wrap">
              <span className="ocv-dot" />
              <strong style={{ fontSize: 14 }}>{detailData.title}</strong>
            </div>

            <div className="ocv-tabs" role="tablist">
              {(
                [
                  ['tasks', `Tasks (${detailData.tasks.length})`],
                  ['notes', `Note (${detailData.notes.length})`],
                  [
                    'resources',
                    `Risorse (${detailData.images.length + detailData.links.length})`,
                  ],
                  ['howto', `Come usarlo (${detailData.howTos.length})`],
                  ['workings', `Funzionamento (${detailData.workings.length})`],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={detailTab === id}
                  className={`ocv-tab ${detailTab === id ? 'is-active' : ''}`}
                  onClick={() => setDetailTab(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="ocv-detail-body">
            {detailTab === 'tasks' && (
              <>
                {detailData.tasks.length > 0 ? (
                  detailData.tasks.map((task) => (
                    <div key={task.id} className="ocv-row">
                      <label className="ocv-task-label">
                        <input
                          type="checkbox"
                          checked={Boolean(task.done)}
                          onChange={() => handleToggleTask(task.id)}
                        />
                        <span className={task.done ? 'ocv-task-done' : ''}>{task.text}</span>
                      </label>
                    </div>
                  ))
                ) : (
                  <div className="ocv-empty">Nessun task in {detailData.title}.</div>
                )}

                <form className="ocv-inline-form" onSubmit={handleAddTask}>
                  <input
                    className="ocv-input"
                    value={newTaskText}
                    onChange={(e) => setNewTaskText(e.target.value)}
                    placeholder={`Aggiungi task in ${detailData.title}...`}
                  />
                  <button type="submit" className="ocv-btn is-primary">
                    <Plus size={13} /> Aggiungi
                  </button>
                </form>
              </>
            )}

            {detailTab === 'notes' && (
              <>
                {detailData.notes.length > 0 ? (
                  detailData.notes.map((note) => (
                    <div key={note.id} className="ocv-row">
                      <div style={{ flex: 1 }}>
                        <div>{note.text}</div>
                        <div style={{ fontSize: 11, color: '#8894a7', marginTop: 3 }}>
                          {note.dateLabel}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="ocv-btn"
                        onClick={() => handleDeleteNote(note.id)}
                        title="Elimina nota"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="ocv-empty">Nessuna nota in {detailData.title}.</div>
                )}

                <form className="ocv-inline-form" onSubmit={handleAddNote}>
                  <input
                    className="ocv-input"
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                    placeholder={`Scrivi una nota per ${detailData.title}...`}
                  />
                  <button type="submit" className="ocv-btn is-primary">
                    <Plus size={13} /> Salva
                  </button>
                </form>
              </>
            )}

            {detailTab === 'resources' && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div className="ocv-size-group">
                    <span className="ocv-kicker">Dimensione foto</span>
                    <select
                      className="ocv-size-select"
                      aria-label="Dimensione foto risorse"
                      value={activeGallerySize}
                      onChange={(e) =>
                        updateSizePref({ gallery: Number(e.target.value) as BuilderCardWidth })
                      }
                    >
                      {INNER_SIZE_OPTIONS.map((sz) => (
                        <option key={sz} value={sz}>
                          {sz}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    className="ocv-btn"
                    onClick={() =>
                      triggerImageUpload(
                        selectedSection
                          ? { kind: 'section', siteId: activeSite.id, sectionId: selectedSection.id }
                          : { kind: 'site', siteId: activeSite.id },
                        'gallery'
                      )
                    }
                  >
                    <ImagePlus size={13} /> Aggiungi foto
                  </button>
                </div>

                {detailData.images.length > 0 && (
                  <div className="ocv-gallery-grid" style={getGalleryGridVars(activeGallerySize)}>
                    {detailData.images.map((img) => (
                      <div
                        key={img.id}
                        className="ocv-gallery-item"
                        onClick={() =>
                          setLightbox({ url: img.url, title: img.caption || detailData.title })
                        }
                      >
                        <img src={img.url} alt={img.caption || detailData.title} loading="lazy" decoding="async" />
                        <div className="ocv-gallery-cap">{img.caption || 'Foto'}</div>
                      </div>
                    ))}
                  </div>
                )}

                {detailData.links.length > 0 &&
                  detailData.links.map((link) => (
                    <a
                      key={link.id}
                      href={link.url}
                      target="_blank"
                      rel="noreferrer"
                      className="ocv-row"
                      style={{ textDecoration: 'none', color: 'inherit' }}
                    >
                      <span>{link.name || link.url}</span>
                      <ExternalLink size={13} style={{ color: '#8894a7' }} />
                    </a>
                  ))}

                {detailData.images.length === 0 && detailData.links.length === 0 && (
                  <div className="ocv-empty">Nessuna risorsa collegata a {detailData.title}.</div>
                )}
              </>
            )}

            {detailTab === 'howto' &&
              (detailData.howTos.length > 0 ? (
                detailData.howTos.map((item) => (
                  <div key={item.id} className="ocv-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                    <strong>{item.title}</strong>
                    {item.detail && (
                      <div style={{ fontSize: 12, color: '#9aa6ba', marginTop: 4 }}>
                        {item.detail}
                      </div>
                    )}
                    {item.command && (
                      <code
                        style={{
                          marginTop: 6,
                          padding: '6px 8px',
                          borderRadius: 6,
                          background: 'rgba(0,0,0,0.35)',
                          fontSize: 12,
                        }}
                      >
                        {item.command}
                      </code>
                    )}
                  </div>
                ))
              ) : (
                <div className="ocv-empty">Nessuna guida "Come usarlo" in {detailData.title}.</div>
              ))}

            {detailTab === 'workings' &&
              (detailData.workings.length > 0 ? (
                detailData.workings.map((item) => (
                  <div key={item.id} className="ocv-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                    <strong>{item.title}</strong>
                    {item.detail && (
                      <div style={{ fontSize: 12, color: '#9aa6ba', marginTop: 4 }}>
                        {item.detail}
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="ocv-empty">
                  Nessun funzionamento registrato in {detailData.title}.
                </div>
              ))}
          </div>
        </section>
      </div>

      {/* Fullscreen Lightbox */}
      {lightbox && (
        <NativeModalDialog
          className="orb-native-lightbox-dialog"
          ariaLabel={lightbox.title}
          onClose={() => setLightbox(null)}
        >
          <div className="ocv-lightbox-inner">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 14 }}>{lightbox.title}</strong>
              <button type="button" className="ocv-btn" autoFocus onClick={() => setLightbox(null)}>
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
