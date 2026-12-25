import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { NativeModalDialog } from './NativeModalDialog';
import {
  ChevronDown,
  ChevronRight,
  ImagePlus,
  Maximize2,
  X,
  Zap,
} from 'lucide-react';
import {
  getChildLevelLabel,
  getSectionAncestors,
  getSectionDepth,
  getSectionLevelLabel,
  resolveSectionProgressStatus,
  type BuilderCardId,
  type BuilderCardWidth,
  type OverviewBuilderLayout,
  type ProgressVisualStatus,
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

export interface OrbitCoversControlsProps {
  site: TradingVaultSite;
  section?: TradingSectionItem | null;
  layout?: OverviewBuilderLayout | null;
  isOpen: boolean;
  onToggleOpen: () => void;
  innerSize: BuilderCardWidth;
  parentSize: BuilderCardWidth;
  tracePosition: OrbitTracePosition;
  onChangeInnerSize: (sz: BuilderCardWidth) => void;
  onChangeParentSize: (sz: BuilderCardWidth) => void;
  onChangeTracePosition: (pos: OrbitTracePosition) => void;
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
  onChangeInnerSize,
  onChangeParentSize,
  onChangeTracePosition,
  onApplySidePreset,
  onSelectSection,
  onSelectOverview,
}) => {
  const allSections = site.sections || [];
  const depth = section ? getSectionDepth(section, allSections) + 1 : 0;
  const directChildrenCount = section
    ? allSections.filter((s) => s.parentId === section.id).length
    : allSections.filter((s) => !s.parentId).length;
  const childLevelLabel = getChildLevelLabel(depth - 1);
  const toggleCount = section ? directChildrenCount || 1 : directChildrenCount;
  const activeSidePreset = detectCoversSidePreset(layout);

  return (
    <div className="ocv-hero-corner-controls">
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
      {isOpen && section && directChildrenCount > 0 && (
        <div className="ocv-size-group" title="Collegamenti animati Archify tra Madre e Card">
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
  style?: React.CSSProperties;
  optionMultiSelectMode?: boolean;
  selectedOptionIds?: string[];
  onSelectMadre?: () => void;
  onToggleOption?: (optionId: string) => void;
  onSelectSection: (sectionId: string) => void;
  onCycleSectionStatus: (sectionId: string, nextStatus: ProgressVisualStatus) => void;
  onUpdateCoverImage: (
    target: { kind: 'site' } | { kind: 'section'; sectionId: string },
    dataUrl: string
  ) => void;
}

interface TracePathItem {
  id: string;
  d: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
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
  busY: number
): string {
  const r = 10;
  const dir = x2 >= x1 ? 1 : -1;
  const dy1 = busY >= y1 ? 1 : -1;
  const dy2 = y2 >= busY ? 1 : -1;
  const dx = Math.abs(x2 - x1);
  if (dx < r * 2.2) {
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
  style,
  optionMultiSelectMode = false,
  selectedOptionIds = [],
  onSelectMadre,
  onToggleOption,
  onSelectSection,
  onCycleSectionStatus,
  onUpdateCoverImage,
}) => {
  const [lightbox, setLightbox] = useState<{ url: string; title: string } | null>(null);
  const [hoveredChildId, setHoveredChildId] = useState<string | null>(null);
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

  const showTraces = Boolean(section && directChildren.length > 0 && tracePosition !== 'off');

  // Dynamically measure real card rects for pixel-perfect Archify orthogonal trace routing
  const recomputeTraces = () => {
    const deck = deckRef.current;
    if (!deck || !showTraces) {
      setTraces([]);
      return;
    }
    const madreEl = deck.querySelector<HTMLElement>('[data-ocv-role="madre"]');
    const childEls = Array.from(deck.querySelectorAll<HTMLElement>('[data-ocv-child-id]'));
    if (!madreEl || childEls.length === 0) {
      setTraces([]);
      return;
    }
    const deckRect = deck.getBoundingClientRect();
    const madreRect = madreEl.getBoundingClientRect();
    const madreTopY = madreRect.top - deckRect.top;
    const madreBottomY = madreRect.bottom - deckRect.top;

    // Compute clean top and bottom bus baselines across all cards
    let minTopY = madreTopY;
    let maxBottomY = madreBottomY;
    for (const el of childEls) {
      const r = el.getBoundingClientRect();
      minTopY = Math.min(minTopY, r.top - deckRect.top);
      maxBottomY = Math.max(maxBottomY, r.bottom - deckRect.top);
    }
    const topBusBase = Math.max(10, minTopY - 18);
    const bottomBusBase = maxBottomY + 18;

    // Distribute exit ports cleanly along Madre's top/bottom edge so lines don't overlap
    const topChildrenIndices: number[] = [];
    const bottomChildrenIndices: number[] = [];
    childEls.forEach((_, idx) => {
      const goesTop =
        tracePosition === 'top' || (tracePosition === 'both' && idx % 2 === 0);
      if (goesTop) topChildrenIndices.push(idx);
      else bottomChildrenIndices.push(idx);
    });

    const nextTraces: TracePathItem[] = childEls.map((el, index) => {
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

      // Distinct vertical lane offset per line in its corridor
      const laneOffset = posInGroup * (goesTop ? -4 : 4);
      const busY = (goesTop ? topBusBase : bottomBusBase) + laneOffset;
      const color = DISTINCT_TRACE_COLORS[index % DISTINCT_TRACE_COLORS.length];

      return {
        id: cid,
        d: buildOrthogonalBusPath(x1, y1, x2, y2, busY),
        x1,
        y1,
        x2,
        y2,
        color,
      };
    });
    setTraces(nextTraces);
  };

  useLayoutEffect(() => {
    recomputeTraces();
    const raf = requestAnimationFrame(recomputeTraces);
    return () => cancelAnimationFrame(raf);
  }, [showTraces, tracePosition, innerSize, parentSize, coversSpanWidth, section?.id, directChildren.length]);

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
  }, [showTraces, tracePosition, innerSize, parentSize, coversSpanWidth, section?.id, directChildren.length]);

  const deckTraceClass = !showTraces
    ? ''
    : tracePosition === 'both'
    ? 'has-trace-both'
    : tracePosition === 'top'
    ? 'has-trace-top'
    : 'has-trace-bottom';

  return (
    <div
      ref={deckRef}
      data-builder-card="covers"
      style={style}
      className={`ocv-floating-deck ${deckTraceClass}`}
      aria-label={`Copertine di ${section ? section.title : site.name}`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleFile}
      />

      {/* Archify Live Animated SVG Trace Overlay */}
      {showTraces && traces.length > 0 && (
        <svg className="ocv-trace-svg" aria-hidden="true">
          <defs>
            <filter id="ocv-trace-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {traces.map((tr) => {
            const hasOptionSelection = optionMultiSelectMode && selectedOptionIds.length > 0;
            const isSelectedTrace = hasOptionSelection && selectedOptionIds.includes(tr.id);
            const isFocused = hoveredChildId === tr.id || isSelectedTrace;
            const isDimmed = hasOptionSelection
              ? !isSelectedTrace && hoveredChildId !== tr.id
              : Boolean(hoveredChildId && hoveredChildId !== tr.id);
            return (
              <g
                key={tr.id}
                className={`ocv-trace-group ${isFocused ? 'is-focused' : ''} ${
                  isDimmed ? 'is-dimmed' : ''
                }`}
              >
                <path className="ocv-trace-base" d={tr.d} stroke={tr.color} />
                <path
                  className="ocv-trace-pulse"
                  d={tr.d}
                  stroke={tr.color}
                  filter="url(#ocv-trace-glow)"
                />
                <circle
                  className="ocv-trace-dot"
                  cx={tr.x1}
                  cy={tr.y1}
                  r={isFocused ? 4 : 3}
                  fill={tr.color}
                  opacity={isDimmed ? 0.25 : 0.92}
                />
                <circle
                  className="ocv-trace-dot"
                  cx={tr.x2}
                  cy={tr.y2}
                  r={isFocused ? 4.5 : 3}
                  fill={tr.color}
                  opacity={isDimmed ? 0.25 : 0.95}
                />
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
            className={`ocv-float-card ${innerSize >= 3 ? 'is-compact' : ''} ${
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
          </div>
        );
      })}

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
