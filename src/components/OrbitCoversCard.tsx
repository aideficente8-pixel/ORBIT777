import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { NativeModalDialog } from './NativeModalDialog';
import {
  OrbitDiagramStudio,
  type OrbitDiagramViewMode,
} from './OrbitDiagramStudio';
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  GitBranch,
  ImagePlus,
  Layers,
  LayoutGrid,
  Maximize2,
  Sparkles,
  Workflow,
  X,
  Zap,
} from 'lucide-react';
import {
  collectWorkingsSources,
  getChildLevelLabel,
  getSectionAncestors,
  getSectionDepth,
  getSectionLevelLabel,
  resolveSectionProgressStatus,
  type BuilderCardId,
  type BuilderCardWidth,
  type OverviewBuilderLayout,
  type ProgressVisualStatus,
  type TradingCompanionSite,
  type TradingSectionItem,
  type TradingVaultSite,
  builderCardWidth,
} from '../data/tradingVaultData';
import '../styles/orbit-covers.css';

const INNER_SIZE_OPTIONS: readonly BuilderCardWidth[] = [1, 1.5, 2, 2.5, 3, 4];
const PARENT_SIZE_OPTIONS: readonly BuilderCardWidth[] = [1.5, 2, 2.5, 3];
const STORAGE_KEY = 'orbit777-covers-card-sizes-v1';

interface SizeEntry {
  inner?: BuilderCardWidth;
  parent?: BuilderCardWidth;
}

function loadSizes(): Record<string, SizeEntry> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

// Completely independent card width (never affected by Madre size OR covers grid span!)
// Size 4 = exact 6-cards-per-row width; 3 = 5; 2.5 = 4; 2 = 3; 1.5 = 2; 1 = 1 full width
function childCardVars(
  size: BuilderCardWidth,
  coversSpanWidth: BuilderCardWidth = 4
): React.CSSProperties {
  const fullRowExpr = coversSpanWidth === 4 ? '100%' : `${(4 / coversSpanWidth) * 100}%`;
  if (size === 1) return { '--ocv-card-w': '100%', '--ocv-media-max-h': '380px' } as React.CSSProperties;
  if (size === 1.5) return { '--ocv-card-w': `min(100%, calc((${fullRowExpr} - 12px) / 2))`, '--ocv-media-max-h': '290px' } as React.CSSProperties;
  if (size === 2) return { '--ocv-card-w': `min(100%, calc((${fullRowExpr} - 24px) / 3))`, '--ocv-media-max-h': '230px' } as React.CSSProperties;
  if (size === 2.5) return { '--ocv-card-w': `min(100%, calc((${fullRowExpr} - 36px) / 4))`, '--ocv-media-max-h': '195px' } as React.CSSProperties;
  if (size === 3) return { '--ocv-card-w': `min(100%, calc((${fullRowExpr} - 48px) / 5))`, '--ocv-media-max-h': '170px' } as React.CSSProperties;
  return { '--ocv-card-w': `min(100%, calc((${fullRowExpr} - 60px) / 6))`, '--ocv-media-max-h': '155px' } as React.CSSProperties;
}

export type CoversSidePresetId =
  | 'none'
  | 'notes-1.5'
  | 'notes-2'
  | 'tasks-notes-1'
  | 'tasks-1.5'
  | 'tasks-2'
  | 'howto-1.5'
  | 'howto-2'
  | 'howto-notes-1'
  | 'howto-tasks-1'
  | 'resources-1.5'
  | 'resources-2';

export interface CoversSidePresetDef {
  id: CoversSidePresetId;
  label: string;
  coversWidth: BuilderCardWidth;
  companions: Array<{ id: BuilderCardId; width: BuilderCardWidth }>;
}

export const COVERS_SIDE_PRESETS: readonly CoversSidePresetDef[] = [
  { id: 'none', label: '—', coversWidth: 4, companions: [] },
  { id: 'notes-1.5', label: 'Note (1.5)', coversWidth: 2.5, companions: [{ id: 'notes', width: 1.5 }] },
  { id: 'notes-2', label: 'Note (2)', coversWidth: 2, companions: [{ id: 'notes', width: 2 }] },
  {
    id: 'tasks-notes-1',
    label: 'Tasks + Note (1+1)',
    coversWidth: 2,
    companions: [
      { id: 'tasks', width: 1 },
      { id: 'notes', width: 1 },
    ],
  },
  { id: 'tasks-1.5', label: 'Tasks (1.5)', coversWidth: 2.5, companions: [{ id: 'tasks', width: 1.5 }] },
  { id: 'tasks-2', label: 'Tasks (2)', coversWidth: 2, companions: [{ id: 'tasks', width: 2 }] },
  { id: 'howto-1.5', label: 'Come usarlo (1.5)', coversWidth: 2.5, companions: [{ id: 'howto', width: 1.5 }] },
  { id: 'howto-2', label: 'Come usarlo (2)', coversWidth: 2, companions: [{ id: 'howto', width: 2 }] },
  {
    id: 'howto-notes-1',
    label: 'Come usarlo + Note (1+1)',
    coversWidth: 2,
    companions: [
      { id: 'howto', width: 1 },
      { id: 'notes', width: 1 },
    ],
  },
  {
    id: 'howto-tasks-1',
    label: 'Come usarlo + Tasks (1+1)',
    coversWidth: 2,
    companions: [
      { id: 'howto', width: 1 },
      { id: 'tasks', width: 1 },
    ],
  },
  { id: 'resources-1.5', label: 'Risorse (1.5)', coversWidth: 2.5, companions: [{ id: 'resources', width: 1.5 }] },
  { id: 'resources-2', label: 'Risorse (2)', coversWidth: 2, companions: [{ id: 'resources', width: 2 }] },
];

export function detectCoversSidePreset(
  layout?: OverviewBuilderLayout | null
): CoversSidePresetId | 'custom' {
  if (!layout) return 'none';
  const coversW = builderCardWidth(layout, 'covers');
  if (coversW >= 4) return 'none';

  const visibleOrder = layout.cards.filter((id) => !layout.hidden.includes(id));
  const coversIdx = visibleOrder.indexOf('covers');
  if (coversIdx === -1) return 'custom';

  for (const preset of COVERS_SIDE_PRESETS) {
    if (preset.id === 'none') continue;
    if (preset.coversWidth !== coversW) continue;
    const matchesAll = preset.companions.every((comp, idx) => {
      const nextId = visibleOrder[coversIdx + 1 + idx];
      return nextId === comp.id && builderCardWidth(layout, comp.id) === comp.width;
    });
    if (matchesAll) return preset.id;
  }
  return 'custom';
}

export function applyCoversSidePreset(
  layout: OverviewBuilderLayout,
  presetId: CoversSidePresetId
): OverviewBuilderLayout {
  const preset = COVERS_SIDE_PRESETS.find((p) => p.id === presetId) || COVERS_SIDE_PRESETS[0];
  if (preset.id === 'none') {
    return {
      ...layout,
      widths: { ...layout.widths, covers: 4 },
      flowVersion: 2,
    };
  }
  const companionIds = preset.companions.map((c) => c.id);
  const nextWidths: Partial<Record<BuilderCardId, BuilderCardWidth>> = {
    ...layout.widths,
    covers: preset.coversWidth,
  };
  for (const comp of preset.companions) {
    nextWidths[comp.id] = comp.width;
  }
  const pinnedFront: BuilderCardId[] = ['covers', ...companionIds];
  const remainingCards = layout.cards.filter((id) => !pinnedFront.includes(id));
  const nextHidden = layout.hidden.filter((id) => !pinnedFront.includes(id));
  const nextWide = layout.wide.filter((id) => !pinnedFront.includes(id));
  return {
    ...layout,
    cards: [...pinnedFront, ...remainingCards],
    hidden: nextHidden,
    wide: nextWide,
    widths: nextWidths,
    flowVersion: 2,
  };
}

// Completely independent Madre card width (never compresses or stretches child cards!)
function madreCardVars(size: BuilderCardWidth): React.CSSProperties {
  if (size === 1.5) return { '--ocv-card-w': '270px', '--ocv-media-max-h': '240px' } as React.CSSProperties;
  if (size === 2) return { '--ocv-card-w': '360px', '--ocv-media-max-h': '300px' } as React.CSSProperties;
  if (size === 2.5) return { '--ocv-card-w': '460px', '--ocv-media-max-h': '360px' } as React.CSSProperties;
  return { '--ocv-card-w': '580px', '--ocv-media-max-h': '430px' } as React.CSSProperties;
}

export type OrbitTracePosition = 'both' | 'bottom' | 'top' | 'off';
export type OrbitTraceStyle = 'circuit' | 'dashed' | 'packet';

const RESOURCE_TRACE_COLOR = '#ef4444';

function normalizeDiagramResourceKey(item?: TradingCompanionSite | null): string {
  if (!item) return '';
  if (item.linkedSiteId) return `site:${item.linkedSiteId.trim().toLowerCase()}`;
  const rawUrl = (item.url || '').trim().toLowerCase();
  if (rawUrl) {
    const stripped = rawUrl
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .replace(/[#?].*$/, '')
      .replace(/\/+$/, '');
    if (stripped) return `url:${stripped}`;
  }
  const cleanName = (item.name || item.id || '').trim().toLowerCase();
  return cleanName ? `name:${cleanName}` : '';
}

function collectSectionDirectResources(sec?: TradingSectionItem | null): TradingCompanionSite[] {
  if (!sec) return [];
  const out: TradingCompanionSite[] = [];
  const seen = new Set<string>();
  const push = (item?: TradingCompanionSite | null) => {
    if (!item) return;
    const key = normalizeDiagramResourceKey(item);
    if (!key || seen.has(key)) return;
    seen.add(key);
    out.push(item);
  };
  for (const w of sec.websites || []) push(w);
  for (const t of sec.tasks || []) {
    for (const w of t.websites || []) push(w);
    for (const sub of t.substeps || []) {
      for (const w of sub.websites || []) push(w);
    }
  }
  for (const w of collectWorkingsSources(sec.workings)) push(w);
  return out;
}

function collectDescendantSections(
  rootId: string,
  allSections: TradingSectionItem[]
): TradingSectionItem[] {
  const out: TradingSectionItem[] = [];
  const queue = [rootId];
  const visited = new Set<string>([rootId]);
  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const sec of allSections) {
      if (sec.parentId === current && !visited.has(sec.id)) {
        visited.add(sec.id);
        out.push(sec);
        queue.push(sec.id);
      }
    }
  }
  return out;
}

function getResourceLogoSrc(res: TradingCompanionSite): string | null {
  const raw = (res.url || '').trim();
  if (!raw) return null;
  try {
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    const u = new URL(normalized);
    const host = u.hostname.replace(/^www\./, '').toLowerCase();
    if (!host || host === 'localhost' || host === '127.0.0.1') return null;
    if (host === 'github.com') {
      const owner = u.pathname.split('/').filter(Boolean)[0];
      if (owner && !['topics', 'explore', 'search', 'features'].includes(owner.toLowerCase())) {
        return `https://github.com/${encodeURIComponent(owner)}.png?size=96`;
      }
    }
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`;
  } catch {
    return null;
  }
}

function getResourceDomainLabel(url?: string): string {
  const raw = (url || '').trim();
  if (!raw) return '';
  try {
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    return new URL(normalized).hostname.replace(/^www\./, '');
  } catch {
    return raw.slice(0, 24);
  }
}

function getResourceKindLabel(res: TradingCompanionSite): string {
  if (res.kind === 'repo') return 'REPO';
  if (res.kind === 'mcp') return 'MCP';
  if (res.kind === 'skill') return 'SKILL';
  if ((res.url || '').toLowerCase().includes('github.com')) return 'REPO';
  return 'SITO';
}

const ResourceNodeLogo: React.FC<{ resource: TradingCompanionSite }> = ({ resource }) => {
  const [failed, setFailed] = useState(false);
  const src = getResourceLogoSrc(resource);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const initial = (resource.name || getResourceDomainLabel(resource.url) || 'R')
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <span className="ocv-res-logo-box">
      {src && !failed ? (
        <img
          src={src}
          alt={resource.name}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="ocv-res-logo-fallback">{initial}</span>
      )}
    </span>
  );
};

export interface OrbitCoversControlsProps {
  site: TradingVaultSite;
  section?: TradingSectionItem | null;
  layout?: OverviewBuilderLayout | null;
  isOpen: boolean;
  onToggleOpen: () => void;
  innerSize: BuilderCardWidth;
  parentSize: BuilderCardWidth;
  tracePosition: OrbitTracePosition;
  traceStyle?: OrbitTraceStyle;
  diagramViewMode?: OrbitDiagramViewMode;
  onChangeDiagramViewMode?: (mode: OrbitDiagramViewMode) => void;
  onChangeInnerSize: (sz: BuilderCardWidth) => void;
  onChangeParentSize: (sz: BuilderCardWidth) => void;
  onChangeTracePosition: (pos: OrbitTracePosition) => void;
  onChangeTraceStyle?: (style: OrbitTraceStyle) => void;
  onApplySidePreset?: (presetId: CoversSidePresetId) => void;
  onSelectSection: (sectionId: string) => void;
  onSelectOverview: () => void;
}

export const OrbitCoversCornerControls: React.FC<OrbitCoversControlsProps> = ({
  site,
  section = null,
  layout = null,
  isOpen,
  onToggleOpen,
  innerSize,
  parentSize,
  tracePosition,
  traceStyle = 'circuit',
  diagramViewMode = 'split',
  onChangeDiagramViewMode,
  onChangeInnerSize,
  onChangeParentSize,
  onChangeTracePosition,
  onChangeTraceStyle,
  onApplySidePreset,
  onSelectSection,
  onSelectOverview,
}) => {
  const allSections = site.sections || [];
  const depth = section ? getSectionDepth(section, allSections) + 1 : 0;
  const directChildrenList = section
    ? allSections.filter((s) => s.parentId === section.id)
    : allSections.filter((s) => !s.parentId);
  const directChildrenCount = directChildrenList.length;
  const hasVisibleResources = useMemo(() => {
    const visibleScopeIds = new Set<string>([
      ...(section ? [section.id] : []),
      ...directChildrenList.flatMap((c) => [c.id, ...collectDescendantSections(c.id, allSections).map((d) => d.id)]),
    ]);
    if (section && collectSectionDirectResources(section).length > 0) return true;
    if (
      directChildrenList.some((c) =>
        [c, ...collectDescendantSections(c.id, allSections)].some(
          (node) => collectSectionDirectResources(node).length > 0
        )
      )
    ) {
      return true;
    }
    return (site.companions || []).some((comp) =>
      comp.linkedSectionIds?.some((sid) => visibleScopeIds.has(sid))
    );
  }, [section, directChildrenList, allSections, site.companions]);
  const childLevelLabel = getChildLevelLabel(depth - 1);
  const toggleCount = section ? directChildrenCount || 1 : directChildrenCount;
  const activeSidePreset = detectCoversSidePreset(layout);
  const showTraceControls = isOpen && ((section && directChildrenCount > 0) || hasVisibleResources);

  return (
    <div className="ocv-hero-corner-controls">
      {isOpen && onChangeDiagramViewMode && (
        <div className="ods-corner-mode-pills" role="group" aria-label="Modalità diagramma">
          <button
            type="button"
            className={`ods-mode-pill ${diagramViewMode === 'split' ? 'is-active' : ''}`}
            onClick={() => onChangeDiagramViewMode('split')}
          >
            <Sparkles size={11} /> Tutto
          </button>
          <button
            type="button"
            className={`ods-mode-pill ${diagramViewMode === 'covers' ? 'is-active' : ''}`}
            onClick={() => onChangeDiagramViewMode('covers')}
          >
            <Layers size={11} /> Copertine
          </button>
          <button
            type="button"
            className={`ods-mode-pill is-bp ${diagramViewMode === 'options' ? 'is-active' : ''}`}
            onClick={() => onChangeDiagramViewMode('options')}
          >
            <Workflow size={11} /> Card Opzione
          </button>
          <button
            type="button"
            className={`ods-mode-pill is-classic ${diagramViewMode === 'classic' ? 'is-active' : ''}`}
            onClick={() => onChangeDiagramViewMode('classic')}
            title="Torna alla griglia Archify classica"
          >
            <LayoutGrid size={11} /> Classico
          </button>
        </div>
      )}
      {isOpen && section && (
        <div className="ocv-size-group">
          <span className="ocv-kicker">Madre</span>
          <select
            className="ocv-size-select"
            aria-label="Dimensione copertina madre"
            value={parentSize}
            onChange={(e) => onChangeParentSize(Number(e.target.value) as BuilderCardWidth)}
          >
            {PARENT_SIZE_OPTIONS.map((sz) => (
              <option key={sz} value={sz}>
                {sz}
              </option>
            ))}
          </select>
        </div>
      )}
      {showTraceControls && (
        <div className="ocv-size-group" title="Collegamenti Archify tra Copertine e Risorse">
          <Zap size={12} style={{ color: tracePosition === 'off' ? '#64748b' : 'var(--orb-accent-bright, #a3ff12)' }} />
          <select
            className="ocv-size-select"
            aria-label="Posizione collegamenti Archify"
            value={tracePosition}
            onChange={(e) => onChangeTracePosition(e.target.value as OrbitTracePosition)}
          >
            <option value="both">Both</option>
            <option value="bottom">Sotto</option>
            <option value="top">Sopra</option>
            <option value="off">Off</option>
          </select>
          {tracePosition !== 'off' && onChangeTraceStyle && (
            <select
              className="ocv-size-select"
              aria-label="Stile linea di connessione Archify"
              title="Stile linee di connessione (Circuito, Tratteggio, Flusso)"
              value={traceStyle}
              onChange={(e) => onChangeTraceStyle(e.target.value as OrbitTraceStyle)}
            >
              <option value="circuit">Circuito</option>
              <option value="dashed">Tratteggio</option>
              <option value="packet">Flusso</option>
            </select>
          )}
        </div>
      )}
      {isOpen && directChildrenCount > 0 && (
        <div className="ocv-size-group">
          <span className="ocv-kicker">Card</span>
          <select
            className="ocv-size-select"
            aria-label="Dimensione card interne"
            value={innerSize}
            onChange={(e) => onChangeInnerSize(Number(e.target.value) as BuilderCardWidth)}
          >
            {INNER_SIZE_OPTIONS.map((sz) => (
              <option key={sz} value={sz}>
                {sz}
              </option>
            ))}
          </select>
        </div>
      )}
      {isOpen && onApplySidePreset && (
        <div
          className="ocv-size-group"
          title="Affianca una o due card a destra delle copertine (es. Note 1.5/2 oppure Tasks + Note 1+1)"
        >
          <span className="ocv-kicker">Destra</span>
          <select
            className={`ocv-size-select ${activeSidePreset !== 'none' ? 'is-side-active' : ''}`}
            aria-label="Affianca card a destra delle copertine"
            value={activeSidePreset}
            onChange={(e) => {
              const val = e.target.value;
              if (val !== 'custom') onApplySidePreset(val as CoversSidePresetId);
            }}
          >
            {COVERS_SIDE_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
            {activeSidePreset === 'custom' && (
              <option value="custom" disabled>
                Custom ({layout ? builderCardWidth(layout, 'covers') : ''})
              </option>
            )}
          </select>
        </div>
      )}
      <button
        type="button"
        className={`ocv-embedded-toggle ${isOpen ? 'is-open' : ''}`}
        aria-expanded={isOpen}
        title={isOpen ? `Chiudi ${childLevelLabel}` : `Espandi ${childLevelLabel}`}
        onClick={onToggleOpen}
      >
        <span>{toggleCount}</span>
        {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
      </button>
    </div>
  );
};

interface OrbitCoversDeckProps {
  site: TradingVaultSite;
  section?: TradingSectionItem | null;
  innerSize: BuilderCardWidth;
  parentSize: BuilderCardWidth;
  coversSpanWidth?: BuilderCardWidth;
  tracePosition: OrbitTracePosition;
  traceStyle?: OrbitTraceStyle;
  style?: React.CSSProperties;
  optionMultiSelectMode?: boolean;
  selectedOptionIds?: string[];
  selectedResourceKey?: string | null;
  onSelectResourceKey?: (key: string | null) => void;
  onSelectMadre?: () => void;
  onToggleOption?: (optionId: string) => void;
  onSelectSection: (sectionId: string) => void;
  diagramViewMode?: OrbitDiagramViewMode;
  onChangeDiagramViewMode?: (mode: OrbitDiagramViewMode) => void;
  sideCompanionIds?: BuilderCardId[];
  onCycleSectionStatus: (sectionId: string, nextStatus: ProgressVisualStatus) => void;
  onUpdateCoverImage: (
    target: { kind: 'site' } | { kind: 'section'; sectionId: string },
    dataUrl: string
  ) => void;
}

interface TracePathItem {
  id: string;
  ownerId: string;
  resourceKey?: string;
  kind: 'cover' | 'resource';
  d: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
}

interface DiagramResourceOwner {
  id: string; // '__madre__' or child section ID
  title: string;
}

interface DiagramResourceNode {
  key: string; // canonical normalized resource key
  owners: DiagramResourceOwner[];
  resource: TradingCompanionSite;
}

// Distinct high-contrast color per trace line (every connection has its own color)
const DISTINCT_TRACE_COLORS: readonly string[] = [
  '#a3ff12', // neon lime
  '#38bdf8', // electric cyan
  '#f472b6', // hot pink
  '#fbbf24', // amber gold
  '#a78bfa', // vivid violet
  '#34d399', // emerald
  '#fb7185', // coral red
  '#22d3ee', // aqua
  '#fb923c', // bright orange
  '#60a5fa', // sky blue
];

function buildOrthogonalBusPath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  busY: number,
  radius = 10
): string {
  const r = radius;
  const dir = x2 >= x1 ? 1 : -1;
  const dy1 = busY >= y1 ? 1 : -1;
  const dy2 = y2 >= busY ? 1 : -1;
  const dx = Math.abs(x2 - x1);
  if (r <= 0 || dx < r * 2.2) {
    return `M ${x1} ${y1} L ${x1} ${busY} L ${x2} ${busY} L ${x2} ${y2}`;
  }
  const r1 = Math.min(r, Math.abs(busY - y1) * 0.5);
  const r2 = Math.min(r, Math.abs(y2 - busY) * 0.5);
  return [
    `M ${x1} ${y1}`,
    `L ${x1} ${busY - dy1 * r1}`,
    `Q ${x1} ${busY} ${x1 + dir * r1} ${busY}`,
    `L ${x2 - dir * r2} ${busY}`,
    `Q ${x2} ${busY} ${x2} ${busY + dy2 * r2}`,
    `L ${x2} ${y2}`,
  ].join(' ');
}

function buildConnectorPath(
  style: OrbitTraceStyle,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  busY: number,
  isVerticalFlow = false
): string {
  if (style === 'packet') {
    if (isVerticalFlow) {
      const span = Math.max(28, Math.abs(y2 - y1));
      const c1y = y1 + span * 0.54;
      const c2y = y2 - span * 0.54;
      return `M ${x1} ${y1} C ${x1} ${c1y}, ${x2} ${c2y}, ${x2} ${y2}`;
    }
    const pullY = busY + (busY - y1) * 0.48;
    const pullY2 = busY + (busY - y2) * 0.48;
    return `M ${x1} ${y1} C ${x1} ${pullY}, ${x2} ${pullY2}, ${x2} ${y2}`;
  }
  if (style === 'dashed') {
    return buildOrthogonalBusPath(x1, y1, x2, y2, busY, 12);
  }
  return buildOrthogonalBusPath(x1, y1, x2, y2, busY, 10);
}

const NEXT_STATUS: Record<ProgressVisualStatus, ProgressVisualStatus> = {
  not_started: 'in_progress',
  in_progress: 'done',
  done: 'not_started',
};

const STATUS_LABELS: Record<ProgressVisualStatus, string> = {
  not_started: 'Non iniziato (clicca per In corso)',
  in_progress: 'In corso (clicca per Finito)',
  done: 'Finito (clicca per Non iniziato)',
};

export const OrbitCoversFloatingDeck: React.FC<OrbitCoversDeckProps> = ({
  site,
  section = null,
  innerSize,
  parentSize,
  coversSpanWidth = 4,
  tracePosition,
  traceStyle = 'circuit',
  style,
  optionMultiSelectMode = false,
  selectedOptionIds = [],
  selectedResourceKey,
  onSelectResourceKey,
  onSelectMadre,
  onToggleOption,
  onSelectSection,
  diagramViewMode: controlledDiagramViewMode,
  onChangeDiagramViewMode: controlledOnChangeDiagramViewMode,
  sideCompanionIds = [],
  onCycleSectionStatus,
  onUpdateCoverImage,
}) => {
  const [lightbox, setLightbox] = useState<{ url: string; title: string } | null>(null);
  const [internalDiagramViewMode, setInternalDiagramViewMode] = useState<OrbitDiagramViewMode>(() => {
    try {
      const saved = localStorage.getItem('orbit777-diagram-view-mode-v1');
      if (saved === 'split' || saved === 'covers' || saved === 'options' || saved === 'classic') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'split';
  });
  const diagramViewMode = controlledDiagramViewMode ?? internalDiagramViewMode;
  const handleChangeDiagramViewMode = (next: OrbitDiagramViewMode) => {
    if (controlledOnChangeDiagramViewMode) {
      controlledOnChangeDiagramViewMode(next);
    } else {
      setInternalDiagramViewMode(next);
      try {
        localStorage.setItem('orbit777-diagram-view-mode-v1', next);
      } catch {
        // ignore storage errors
      }
    }
  };
  const [hoveredChildId, setHoveredChildId] = useState<string | null>(null);
  const [hoveredResourceKey, setHoveredResourceKey] = useState<string | null>(null);
  const [traces, setTraces] = useState<TracePathItem[]>([]);
  const deckRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetRef = useRef<{ kind: 'section'; sectionId: string } | null>(null);

  const allSections = site.sections || [];
  const depth = section ? getSectionDepth(section, allSections) + 1 : 0;
  const ancestors = useMemo(
    () => (section ? getSectionAncestors(section, allSections) : []),
    [section, allSections]
  );
  const directChildren = useMemo(
    () =>
      section
        ? allSections.filter((s) => s.parentId === section.id)
        : allSections.filter((s) => !s.parentId),
    [allSections, section]
  );

  // Collect & deduplicate all websites/repos across Madre and every visible Child cover (N:1 shared logo nodes)
  const diagramResources = useMemo<DiagramResourceNode[]>(() => {
    const byKey = new Map<string, DiagramResourceNode>();
    const ordered: DiagramResourceNode[] = [];

    // Pool of all resources that declare explicit linkedSectionIds
    const linkedPool: TradingCompanionSite[] = [
      ...(site.companions || []),
      ...allSections.flatMap((s) => s.websites || []),
    ].filter((r) => Array.isArray(r.linkedSectionIds) && r.linkedSectionIds.length > 0);

    const attachToOwner = (res: TradingCompanionSite, owner: DiagramResourceOwner) => {
      const key = normalizeDiagramResourceKey(res);
      if (!key) return;
      const existing = byKey.get(key);
      if (existing) {
        if (!existing.owners.some((o) => o.id === owner.id)) {
          existing.owners.push(owner);
        }
        if ((!existing.resource.url && res.url) || (!existing.resource.description && res.description)) {
          existing.resource = {
            ...existing.resource,
            url: existing.resource.url || res.url,
            description: existing.resource.description || res.description,
          };
        }
        return;
      }
      const created: DiagramResourceNode = {
        key,
        owners: [owner],
        resource: res,
      };
      byKey.set(key, created);
      ordered.push(created);
    };

    if (section) {
      const madreOwner: DiagramResourceOwner = { id: '__madre__', title: section.title };
      for (const res of collectSectionDirectResources(section)) {
        attachToOwner(res, madreOwner);
      }
      for (const res of linkedPool) {
        if (res.linkedSectionIds?.includes(section.id)) {
          attachToOwner(res, madreOwner);
        }
      }
    }

    for (const child of directChildren) {
      const childOwner: DiagramResourceOwner = { id: child.id, title: child.title };
      const subtree = [child, ...collectDescendantSections(child.id, allSections)];
      const subtreeIds = new Set(subtree.map((s) => s.id));
      for (const secNode of subtree) {
        for (const res of collectSectionDirectResources(secNode)) {
          attachToOwner(res, childOwner);
        }
      }
      for (const res of linkedPool) {
        if (res.linkedSectionIds?.some((sid) => subtreeIds.has(sid))) {
          attachToOwner(res, childOwner);
        }
      }
    }

    return ordered;
  }, [site.companions, allSections, section, directChildren]);
  const resourceSignature = diagramResources
    .map((n) => `${n.key}:${n.owners.map((o) => o.id).join(',')}`)
    .join('|');

  const currentLevelLabel =
    depth === 0
      ? (site.entryType || 'website') === 'project'
        ? 'Project'
        : 'Website'
      : getSectionLevelLabel(depth - 1);
  const childLevelLabel = getChildLevelLabel(depth - 1);
  const parentCardCount = section ? section.cardCount : site.cardCount;
  const parentCoverUrl = section ? section.coverImageUrl || section.images?.[0]?.url : undefined;
  const ownerCardCount =
    depth >= 2
      ? ancestors[ancestors.length - 1]?.cardCount
      : depth === 1
      ? site.cardCount
      : undefined;
  const parentSlotPrefix = depth >= 3 ? 'O' : 'C';
  const parentSlotText = section?.cardSlot
    ? `${parentSlotPrefix}${section.cardSlot}${ownerCardCount ? `/${ownerCardCount}` : ''}`
    : null;
  const parentConfirmedCount = directChildren.filter((c) => Boolean(c.cardSlot)).length;
  const parentCountText = section?.cardCount
    ? `${parentConfirmedCount}/${section.cardCount}`
    : null;

  const triggerUpload = (sectionId: string) => {
    uploadTargetRef.current = { kind: 'section', sectionId };
    fileInputRef.current?.click();
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const target = uploadTargetRef.current;
    e.target.value = '';
    if (!file || !target) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result) {
        onUpdateCoverImage(target, reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const hasCoverToCoverTraces = Boolean(section && directChildren.length > 0);
  const hasResourceTraces = diagramResources.length > 0;
  const showTraces = Boolean((hasCoverToCoverTraces || hasResourceTraces) && tracePosition !== 'off');

  // Dynamically measure real card rects & resource nodes for pixel-perfect Archify SVG routing
  const recomputeTraces = () => {
    const deck = deckRef.current;
    if (!deck || !showTraces) {
      setTraces([]);
      return;
    }
    const deckRect = deck.getBoundingClientRect();
    const madreEl = deck.querySelector<HTMLElement>('[data-ocv-role="madre"]');
    const childEls = Array.from(deck.querySelectorAll<HTMLElement>('[data-ocv-child-id]'));
    const resEls = Array.from(deck.querySelectorAll<HTMLElement>('[data-ocv-res-id]'));

    const nextTraces: TracePathItem[] = [];
    let maxCoverBottomY = 0;

    if (madreEl) {
      maxCoverBottomY = Math.max(maxCoverBottomY, madreEl.getBoundingClientRect().bottom - deckRect.top);
    }
    for (const el of childEls) {
      maxCoverBottomY = Math.max(maxCoverBottomY, el.getBoundingClientRect().bottom - deckRect.top);
    }

    let bottomBusDeepestY = maxCoverBottomY + 14;

    // 1. Cover-to-cover traces (Madre -> Children)
    if (madreEl && childEls.length > 0) {
      const madreRect = madreEl.getBoundingClientRect();
      const madreTopY = madreRect.top - deckRect.top;
      const madreBottomY = madreRect.bottom - deckRect.top;

      let minTopY = madreTopY;
      for (const el of childEls) {
        minTopY = Math.min(minTopY, el.getBoundingClientRect().top - deckRect.top);
      }
      const topBusBase = Math.max(10, minTopY - 18);
      const bottomBusBase = maxCoverBottomY + 18;

      const topChildrenIndices: number[] = [];
      const bottomChildrenIndices: number[] = [];
      childEls.forEach((_, idx) => {
        const goesTop =
          tracePosition === 'top' || (tracePosition === 'both' && idx % 2 === 0);
        if (goesTop) topChildrenIndices.push(idx);
        else bottomChildrenIndices.push(idx);
      });

      childEls.forEach((el, index) => {
        const cid = el.dataset.ocvChildId || `c-${index}`;
        const r = el.getBoundingClientRect();
        const goesTop =
          tracePosition === 'top' || (tracePosition === 'both' && index % 2 === 0);

        const groupList = goesTop ? topChildrenIndices : bottomChildrenIndices;
        const posInGroup = groupList.indexOf(index);
        const spreadFrac =
          groupList.length <= 1 ? 0.5 : 0.25 + (0.5 * posInGroup) / (groupList.length - 1);
        const x1 = madreRect.left - deckRect.left + madreRect.width * spreadFrac;
        const y1 = goesTop ? madreTopY : madreBottomY;

        const x2 = r.left - deckRect.left + r.width / 2;
        const y2 = goesTop ? r.top - deckRect.top : r.bottom - deckRect.top;

        const laneOffset = posInGroup * (goesTop ? -4 : 4);
        const busY = (goesTop ? topBusBase : bottomBusBase) + laneOffset;
        if (!goesTop) {
          bottomBusDeepestY = Math.max(bottomBusDeepestY, busY);
        }
        const color = DISTINCT_TRACE_COLORS[index % DISTINCT_TRACE_COLORS.length];

        nextTraces.push({
          id: cid,
          ownerId: cid,
          kind: 'cover',
          d: buildConnectorPath(traceStyle, x1, y1, x2, y2, busY, false),
          x1,
          y1,
          x2,
          y2,
          color,
        });
      });
    }

    // 2. Red Resource traces (N Owner Covers -> 1 Shared Website/Repo Logo Node)
    if (resEls.length > 0) {
      const ownerMap = new Map<string, HTMLElement>();
      if (madreEl) ownerMap.set('__madre__', madreEl);
      for (const el of childEls) {
        if (el.dataset.ocvChildId) ownerMap.set(el.dataset.ocvChildId, el);
      }

      const resElByKey = new Map<string, HTMLElement>();
      for (const rel of resEls) {
        if (rel.dataset.ocvResId) resElByKey.set(rel.dataset.ocvResId, rel);
      }

      // Count outgoing resource links per owner so multiple distinct resources from one cover spread neatly
      const resKeysByOwner = new Map<string, string[]>();
      for (const node of diagramResources) {
        if (!resElByKey.has(node.key)) continue;
        for (const owner of node.owners) {
          if (!ownerMap.has(owner.id)) continue;
          const arr = resKeysByOwner.get(owner.id) || [];
          arr.push(node.key);
          resKeysByOwner.set(owner.id, arr);
        }
      }

      const totalResourceEdges = diagramResources.reduce(
        (sum, n) => sum + (resElByKey.has(n.key) ? n.owners.filter((o) => ownerMap.has(o.id)).length : 0),
        0
      );
      let edgeIdx = 0;

      diagramResources.forEach((node) => {
        const resEl = resElByKey.get(node.key);
        if (!resEl) return;
        const resRect = resEl.getBoundingClientRect();

        // Sort connected owners left-to-right so incoming ports on the shared logo never cross awkwardly
        const validOwners = node.owners
          .map((owner) => {
            const ownerEl = ownerMap.get(owner.id);
            return ownerEl ? { owner, ownerEl, ownerRect: ownerEl.getBoundingClientRect() } : null;
          })
          .filter((item): item is { owner: DiagramResourceOwner; ownerEl: HTMLElement; ownerRect: DOMRect } => Boolean(item))
          .sort((a, b) => a.ownerRect.left - b.ownerRect.left);

        validOwners.forEach(({ owner, ownerRect }, ownerIdx) => {
          const siblings = resKeysByOwner.get(owner.id) || [node.key];
          const sibIdx = Math.max(0, siblings.indexOf(node.key));
          const exitFrac =
            siblings.length <= 1 ? 0.54 : 0.32 + (0.4 * sibIdx) / (siblings.length - 1);
          const x1 = ownerRect.left - deckRect.left + ownerRect.width * exitFrac;
          const y1 = ownerRect.bottom - deckRect.top;

          const entryFrac =
            validOwners.length <= 1
              ? 0.5
              : 0.26 + (0.48 * ownerIdx) / (validOwners.length - 1);
          const x2 = resRect.left - deckRect.left + resRect.width * entryFrac;
          const y2 = resRect.top - deckRect.top;

          const corridorTop = Math.max(y1 + 14, bottomBusDeepestY + 10);
          const corridorBottom = Math.max(corridorTop + 6, y2 - 12);
          const laneSpan = Math.max(0, corridorBottom - corridorTop);
          const laneBuckets = Math.max(1, Math.min(totalResourceEdges, 6));
          const laneFrac =
            laneBuckets <= 1 ? 0.5 : (edgeIdx % laneBuckets) / (laneBuckets - 1);
          const busY = corridorTop + laneSpan * laneFrac;

          nextTraces.push({
            id: `${node.key}::${owner.id}`,
            resourceKey: node.key,
            ownerId: owner.id,
            kind: 'resource',
            d: buildConnectorPath(traceStyle, x1, y1, x2, y2, busY, true),
            x1,
            y1,
            x2,
            y2,
            color: RESOURCE_TRACE_COLOR,
          });
          edgeIdx += 1;
        });
      });
    }

    setTraces(nextTraces);
  };

  useLayoutEffect(() => {
    recomputeTraces();
    const raf = requestAnimationFrame(recomputeTraces);
    return () => cancelAnimationFrame(raf);
  }, [
    showTraces,
    tracePosition,
    traceStyle,
    innerSize,
    parentSize,
    coversSpanWidth,
    section?.id,
    directChildren.length,
    resourceSignature,
  ]);

  useEffect(() => {
    const deck = deckRef.current;
    if (!deck || !showTraces) return;
    const ro = new ResizeObserver(() => recomputeTraces());
    ro.observe(deck);
    deck.querySelectorAll('img').forEach((img) => {
      if (!img.complete) img.addEventListener('load', recomputeTraces, { once: true });
    });
    window.addEventListener('resize', recomputeTraces);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', recomputeTraces);
    };
  }, [
    showTraces,
    tracePosition,
    traceStyle,
    innerSize,
    parentSize,
    coversSpanWidth,
    section?.id,
    directChildren.length,
    resourceSignature,
  ]);

  const deckTraceClass = !showTraces
    ? ''
    : tracePosition === 'both'
    ? 'has-trace-both'
    : tracePosition === 'top'
    ? 'has-trace-top'
    : 'has-trace-bottom';

  if (diagramViewMode === 'options') {
    return null;
  }

  if (diagramViewMode !== 'classic') {
    const sideCardClasses = sideCompanionIds.map((id) => `ods-allow-side-${id}`).join(' ');
    return (
      <div
        data-builder-card="covers"
        style={style}
        className={`ocv-floating-deck is-xyflow-studio ${sideCardClasses}`}
        aria-label={`Diagramma di ${section ? section.title : site.name}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={handleFile}
        />

        <OrbitDiagramStudio
          site={site}
          section={section}
          innerSize={innerSize}
          parentSize={parentSize}
          coversSpanWidth={coversSpanWidth}
          tracePosition={tracePosition}
          traceStyle={traceStyle}
          viewMode={diagramViewMode}
          onChangeViewMode={handleChangeDiagramViewMode}
          optionMultiSelectMode={optionMultiSelectMode}
          selectedOptionIds={selectedOptionIds}
          selectedResourceKey={selectedResourceKey}
          onSelectResourceKey={onSelectResourceKey}
          onSelectMadre={onSelectMadre}
          onToggleOption={onToggleOption}
          onSelectSection={onSelectSection}
          onCycleSectionStatus={onCycleSectionStatus}
          onTriggerUpload={triggerUpload}
          onOpenLightbox={setLightbox}
        />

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
  }

  return (
    <div
      ref={deckRef}
      data-builder-card="covers"
      style={style}
      className={`ocv-floating-deck ${deckTraceClass} ${hasResourceTraces ? 'has-resource-nodes' : ''} ${optionMultiSelectMode ? 'is-option-map' : 'is-cover-map'}`}
      aria-label={`Copertine di ${section ? section.title : site.name}`}
    >
      <div className="ods-classic-return-bar">
        <button
          type="button"
          className="ods-mode-pill is-active"
          onClick={() => handleChangeDiagramViewMode('split')}
          title="Torna al nuovo Diagramma Studio (Copertine + Card Opzione)"
        >
          <GitBranch size={12} /> Apri Nuovo Diagramma
        </button>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleFile}
      />

      {/* Archify Live Animated SVG Trace Overlay (Cover connectors + Red Resource connectors) */}
      {showTraces && traces.length > 0 && (
        <svg className={`ocv-trace-svg is-style-${traceStyle}`} aria-hidden="true">
          <defs>
            <filter id="ocv-trace-glow" x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="2.4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <marker
              id="ocv-res-arrow"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill={RESOURCE_TRACE_COLOR} />
            </marker>
          </defs>
          {traces.map((tr) => {
            const hasOptionSelection = optionMultiSelectMode && selectedOptionIds.length > 0;
            const isResourceTrace = tr.kind === 'resource';
            const isSelectedOwner =
              hasOptionSelection &&
              (tr.ownerId === '__madre__' || selectedOptionIds.includes(tr.ownerId));
            const isHovered =
              (isResourceTrace && hoveredResourceKey === tr.resourceKey) ||
              (!isResourceTrace && hoveredChildId === tr.id) ||
              (isResourceTrace && hoveredChildId === tr.ownerId);
            const isFocused = isHovered || isSelectedOwner;
            const isDimmed = hoveredResourceKey
              ? !(isResourceTrace && hoveredResourceKey === tr.resourceKey)
              : hasOptionSelection
              ? !isSelectedOwner && !isHovered
              : Boolean(hoveredChildId && tr.ownerId !== hoveredChildId && tr.id !== hoveredChildId);

            return (
              <g
                key={tr.id}
                className={`ocv-trace-group ${isResourceTrace ? 'is-resource-trace' : ''} ${
                  isFocused ? 'is-focused' : ''
                } ${isDimmed ? 'is-dimmed' : ''}`}
              >
                <path
                  className="ocv-trace-base"
                  d={tr.d}
                  stroke={tr.color}
                  markerEnd={isResourceTrace ? 'url(#ocv-res-arrow)' : undefined}
                />
                {traceStyle === 'packet' ? (
                  <circle
                    className="ocv-trace-packet"
                    r={isFocused ? 4.4 : 3.6}
                    fill={isResourceTrace ? '#ff5c6c' : tr.color}
                    filter="url(#ocv-trace-glow)"
                    opacity={isDimmed ? 0.14 : 0.98}
                  >
                    <animateMotion
                      dur={isFocused ? '1.65s' : '2.5s'}
                      repeatCount="indefinite"
                      path={tr.d}
                    />
                  </circle>
                ) : (
                  <path
                    className="ocv-trace-pulse"
                    d={tr.d}
                    stroke={isResourceTrace ? '#ff5c6c' : tr.color}
                    filter="url(#ocv-trace-glow)"
                  />
                )}
                <circle
                  className="ocv-trace-dot"
                  cx={tr.x1}
                  cy={tr.y1}
                  r={isFocused ? 4.2 : 3.2}
                  fill={tr.color}
                  opacity={isDimmed ? 0.22 : 0.96}
                />
                {!isResourceTrace && (
                  <circle
                    className="ocv-trace-dot"
                    cx={tr.x2}
                    cy={tr.y2}
                    r={isFocused ? 4.5 : 3}
                    fill={tr.color}
                    opacity={isDimmed ? 0.25 : 0.95}
                  />
                )}
              </g>
            );
          })}
        </svg>
      )}

      {/* 1. Independent Floating MADRE Card (only when inside a Sezione / Card / Card-Option) */}
      {section && (() => {
        const madreStatus = resolveSectionProgressStatus(section, allSections).status;
        const isMadreShowingAll = optionMultiSelectMode && selectedOptionIds.length === 0;
        const isMadreResettable = optionMultiSelectMode && selectedOptionIds.length > 0;
        const childGroupLabel = depth === 1 ? 'Card' : 'Card/Option';
        return (
        <div
          data-ocv-role="madre"
          className={`ocv-float-card is-madre ${
            isMadreShowingAll ? 'is-option-selected' : ''
          } ${isMadreResettable ? 'is-filter-resettable' : ''}`}
          style={{
            ...madreCardVars(parentSize),
            ['--ocv-card-accent' as string]: section.color || '#a3ff12',
          }}
          title={
            optionMultiSelectMode
              ? isMadreResettable
                ? `Clicca per mostrare tutte le ${childGroupLabel}`
                : `Tutte le ${childGroupLabel} sono visibili`
              : undefined
          }
          onClick={optionMultiSelectMode ? () => onSelectMadre?.() : undefined}
        >
          <div className="ocv-child-header">
            <div className="ocv-child-info">
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <div className="ocv-child-title">{section.title}</div>
                {(parentSlotText || parentCountText) && (
                  <span className="ocv-badge-row">
                    {parentSlotText && <span className="ocv-slot-pill">{parentSlotText}</span>}
                    {parentCountText && <span className="ocv-count-pill">{parentCountText}</span>}
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              className={`ocv-status-dot-btn is-${madreStatus}`}
              title={STATUS_LABELS[madreStatus]}
              aria-label={`Stato ${section.title}: ${STATUS_LABELS[madreStatus]}`}
              onClick={(e) => {
                e.stopPropagation();
                onCycleSectionStatus(section.id, NEXT_STATUS[madreStatus]);
              }}
            >
              <i aria-hidden="true" />
            </button>
          </div>

          <div className="ocv-float-media">
            {parentCoverUrl ? (
              <img src={parentCoverUrl} alt={section.title} loading="lazy" decoding="async" />
            ) : (
              <div
                className="ocv-float-fallback"
                style={{
                  background: `linear-gradient(135deg, ${section.color || '#334155'}33, #0f172a)`,
                }}
              >
                <span className="ocv-fallback-kicker">{currentLevelLabel}</span>
                <div className="ocv-fallback-title" style={{ fontSize: 15 }}>
                  {section.title}
                </div>
              </div>
            )}

            <div className="ocv-hover-bar">
              {parentCoverUrl && (
                <button
                  type="button"
                  className="ocv-media-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightbox({ url: parentCoverUrl, title: section.title });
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
                  triggerUpload(section.id);
                }}
              >
                <ImagePlus size={12} /> Copertina
              </button>
            </div>
          </div>
        </div>
        );
      })()}

      {/* 2. Independent Floating CHILD Cards (Sezioni / Card / Card-Option) — own independent width! */}
      {directChildren.map((child) => {
        const childCover = child.coverImageUrl || child.images?.[0]?.url;
        const childSubs = allSections.filter((s) => s.parentId === child.id);
        const childConfirmedSubs = childSubs.filter((s) => Boolean(s.cardSlot)).length;
        const slotPrefix = depth >= 2 ? 'O' : 'C';
        const slotText = child.cardSlot
          ? `${slotPrefix}${child.cardSlot}${parentCardCount ? `/${parentCardCount}` : ''}`
          : null;
        const countText = child.cardCount ? `${childConfirmedSubs}/${child.cardCount}` : null;
        const childStatus = resolveSectionProgressStatus(child, allSections).status;
        const hasOptionSelection = optionMultiSelectMode && selectedOptionIds.length > 0;
        const isOptionSelected = hasOptionSelection && selectedOptionIds.includes(child.id);
        const isOptionDimmed = hasOptionSelection && !isOptionSelected;

        return (
          <div
            key={child.id}
            data-ocv-child-id={child.id}
            data-ocv-status={childStatus}
            aria-pressed={optionMultiSelectMode ? isOptionSelected : undefined}
            title={
              optionMultiSelectMode
                ? isOptionSelected
                  ? `Clicca per deselezionare ${child.title}`
                  : `Clicca per mostrare solo ${child.title}`
                : undefined
            }
            className={`ocv-float-card ${optionMultiSelectMode ? 'is-option-node' : ''} ${innerSize >= 3 ? 'is-compact' : ''} ${
              isOptionSelected ? 'is-option-selected' : ''
            } ${isOptionDimmed ? 'is-option-dimmed' : ''}`}
            style={{
              ...childCardVars(innerSize, coversSpanWidth),
              ['--ocv-card-accent' as string]: child.color || '#38bdf8',
            }}
            onMouseEnter={() => setHoveredChildId(child.id)}
            onMouseLeave={() => setHoveredChildId(null)}
            onClick={() => {
              if (optionMultiSelectMode && onToggleOption) {
                onToggleOption(child.id);
              } else {
                onSelectSection(child.id);
              }
            }}
          >
            {/* NAME + TAGS + STATUS DOT ABOVE THE IMAGE */}
            <div className="ocv-child-header">
              <div className="ocv-child-info">
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <div className="ocv-child-title">{child.title}</div>
                  {(slotText || countText) && (
                    <span className="ocv-badge-row">
                      {slotText && <span className="ocv-slot-pill">{slotText}</span>}
                      {countText && <span className="ocv-count-pill">{countText}</span>}
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                className={`ocv-status-dot-btn is-${childStatus}`}
                title={STATUS_LABELS[childStatus]}
                aria-label={`Stato ${child.title}: ${STATUS_LABELS[childStatus]}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onCycleSectionStatus(child.id, NEXT_STATUS[childStatus]);
                }}
              >
                <i aria-hidden="true" />
              </button>
            </div>

            {/* TIGHT COVER IMAGE — ZERO DEAD SPACE */}
            <div className="ocv-float-media">
              {childCover ? (
                <img src={childCover} alt={child.title} loading="lazy" decoding="async" />
              ) : (
                <div
                  className="ocv-float-fallback"
                  style={{
                    background: `linear-gradient(135deg, ${child.color || '#334155'}33, #0f172a)`,
                  }}
                >
                  <span className="ocv-fallback-kicker">{childLevelLabel}</span>
                  <div className="ocv-fallback-title" style={{ fontSize: 14 }}>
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
                    title="Ingrandisci"
                  >
                    <Maximize2 size={11} />
                  </button>
                )}
                <button
                  type="button"
                  className="ocv-media-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerUpload(child.id);
                  }}
                  title="Cambia copertina"
                >
                  <ImagePlus size={11} />
                </button>
              </div>
            </div>
            {optionMultiSelectMode && (
              <div className="ocv-option-contents" aria-label={`Contenuti di ${child.title}`}>
                <span className="ocv-option-port" aria-hidden="true" />
                <span className="ocv-option-chip is-note">Note</span>
                <span className="ocv-option-chip is-task">Tasks <b>{child.tasks?.length || 0}</b></span>
                <span className="ocv-option-chip is-guide">Come usarlo <b>{child.howTos?.length || 0}</b></span>
                <span className="ocv-option-chip is-resource">Risorse <b>{child.websites?.length || 0}</b></span>
              </div>
            )}
          </div>
        );
      })}

      {/* 3. Connected Website / Repo Logo Nodes (1 shared node per repo, N RED Archify lines from all connected covers) */}
      {diagramResources.length > 0 && (
        <div className="ocv-resource-strip" aria-label="Risorse collegate nel diagramma">
          {diagramResources.map((node) => {
            const hasOptionSelection = optionMultiSelectMode && selectedOptionIds.length > 0;
            const isOwnerSelected =
              hasOptionSelection &&
              node.owners.some((o) => o.id === '__madre__' || selectedOptionIds.includes(o.id));
            const isHoveredByOwner = Boolean(
              hoveredChildId && node.owners.some((o) => o.id === hoveredChildId)
            );
            const isFocused =
              hoveredResourceKey === node.key ||
              isHoveredByOwner ||
              isOwnerSelected;
            const isDimmed =
              (hoveredResourceKey && hoveredResourceKey !== node.key) ||
              (Boolean(hoveredChildId) && !isHoveredByOwner && hoveredResourceKey !== node.key) ||
              (hasOptionSelection && !isOwnerSelected && hoveredResourceKey !== node.key);
            const domain = getResourceDomainLabel(node.resource.url);
            const kindLabel = getResourceKindLabel(node.resource);
            const ownersSummary = node.owners.map((o) => o.title).join(' · ');
            const href = (node.resource.url || '').trim();
            const safeHref = href
              ? /^https?:\/\//i.test(href)
                ? href
                : `https://${href}`
              : undefined;

            const innerContent = (
              <>
                <span className="ocv-res-top-port" aria-hidden="true" />
                <ResourceNodeLogo resource={node.resource} />
                <div className="ocv-res-meta">
                  <div className="ocv-res-name-row">
                    <strong title={node.resource.name}>{node.resource.name}</strong>
                    <span className="ocv-res-kind-pill">{kindLabel}</span>
                    {node.owners.length > 1 && (
                      <span
                        className="ocv-res-links-pill"
                        title={`Collegato a ${node.owners.length} sezioni/card: ${ownersSummary}`}
                      >
                        ×{node.owners.length}
                      </span>
                    )}
                  </div>
                  <span className="ocv-res-sub" title={`${ownersSummary}${domain ? ` · ${domain}` : ''}`}>
                    {node.owners.length > 1 ? ownersSummary : domain || ownersSummary}
                  </span>
                </div>
                {safeHref && <ExternalLink size={11} className="ocv-res-ext-ico" aria-hidden="true" />}
              </>
            );

            const sharedClass = `ocv-resource-node ${node.owners.length > 1 ? 'is-shared' : ''} ${
              isFocused ? 'is-focused' : ''
            } ${isDimmed ? 'is-dimmed' : ''}`;

            return safeHref ? (
              <a
                key={node.key}
                href={safeHref}
                target="_blank"
                rel="noreferrer"
                data-ocv-res-id={node.key}
                className={sharedClass}
                title={`${node.resource.name} (${kindLabel}) · collegato a: ${ownersSummary}`}
                onMouseEnter={() => setHoveredResourceKey(node.key)}
                onMouseLeave={() => setHoveredResourceKey(null)}
                onClick={(e) => e.stopPropagation()}
              >
                {innerContent}
              </a>
            ) : (
              <div
                key={node.key}
                data-ocv-res-id={node.key}
                className={sharedClass}
                title={`${node.resource.name} (${kindLabel}) · collegato a: ${ownersSummary}`}
                onMouseEnter={() => setHoveredResourceKey(node.key)}
                onMouseLeave={() => setHoveredResourceKey(null)}
              >
                {innerContent}
              </div>
            );
          })}
        </div>
      )}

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

// Hook helper to manage open state + persisted independent sizes per scope
export function useOrbitCoversState(
  siteId: string,
  scopeId: string,
  layout?: OverviewBuilderLayout | null
) {
  const [isOpen, setIsOpen] = useState(true);
  const [sizesMap, setSizesMap] = useState<Record<string, SizeEntry>>(() => loadSizes());
  const scopeKey = `${siteId}:${scopeId}`;
  const innerSize: BuilderCardWidth = sizesMap[scopeKey]?.inner ?? layout?.coversInnerSize ?? 4;
  const parentSize: BuilderCardWidth = sizesMap[scopeKey]?.parent ?? layout?.coversParentSize ?? 2;

  const updatePref = (patch: Partial<SizeEntry>) => {
    setSizesMap((prev) => {
      const next = { ...prev, [scopeKey]: { ...prev[scopeKey], ...patch } };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  return {
    isOpen,
    toggleOpen: () => setIsOpen((v) => !v),
    innerSize,
    parentSize,
    setInnerSize: (inner: BuilderCardWidth) => updatePref({ inner }),
    setParentSize: (parent: BuilderCardWidth) => updatePref({ parent }),
  };
}
