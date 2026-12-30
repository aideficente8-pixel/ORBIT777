import React, { createContext, memo, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  Controls,
  EdgeLabelRenderer,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type EdgeProps,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { NativeModalDialog } from './NativeModalDialog';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  Copy,
  Cpu,
  ExternalLink,
  Folder,
  ImagePlus,
  Layers,
  Link2,
  Maximize2,
  Pencil,
  Plus,
  RefreshCw,
  StickyNote,
  Trash2,
  Workflow,
  X,
} from 'lucide-react';
import {
  collectWorkingsSources,
  getChildLevelLabel,
  getSectionDepth,
  getSectionLevelLabel,
  getWorkingsItems,
  resolveSectionProgressStatus,
  type BuilderCardId,
  type BuilderCardWidth,
  type OverviewBuilderLayout,
  type ProgressVisualStatus,
  type TradingChecklistItem,
  type TradingCompanionSite,
  type TradingNoteItem,
  type TradingSectionHowToItem,
  type TradingSectionItem,
  type TradingVaultSite,
  type TradingWorkingsItem,
} from '../data/tradingVaultData';
import type { OrbitTracePosition, OrbitTraceStyle } from './OrbitCoversCard';
import '../styles/orbit-diagram-studio.css';

export type OrbitDiagramViewMode = 'split' | 'covers' | 'options' | 'classic';

export interface OrbitDiagramStudioProps {
  site: TradingVaultSite;
  section?: TradingSectionItem | null;
  innerSize?: BuilderCardWidth;
  parentSize?: BuilderCardWidth;
  coversSpanWidth?: BuilderCardWidth;
  tracePosition: OrbitTracePosition;
  traceStyle: OrbitTraceStyle;
  viewMode: OrbitDiagramViewMode;
  onChangeViewMode: (mode: OrbitDiagramViewMode) => void;
  optionMultiSelectMode?: boolean;
  selectedOptionIds?: string[];
  selectedResourceKey?: string | null;
  onSelectResourceKey?: (key: string | null) => void;
  onSelectMadre?: () => void;
  onToggleOption?: (optionSectionId: string) => void;
  onSelectSection: (sectionId: string) => void;
  onCycleSectionStatus: (sectionId: string, nextStatus: ProgressVisualStatus) => void;
  onTriggerUpload: (sectionId: string) => void;
  onOpenLightbox: (payload: { url: string; title: string }) => void;
}

const COVER_EDGE_PALETTE = [
  '#38bdf8',
  '#a3ff12',
  '#c084fc',
  '#fb923c',
  '#34d399',
  '#f472b6',
  '#facc15',
];

const RESOURCE_RED = '#ef4444';

const NEXT_STATUS: Record<ProgressVisualStatus, ProgressVisualStatus> = {
  not_started: 'in_progress',
  in_progress: 'done',
  done: 'not_started',
};

const STATUS_LABELS: Record<ProgressVisualStatus, string> = {
  not_started: 'Non iniziato',
  in_progress: 'In corso',
  done: 'Finito',
};

/* ==========================================================================
   Shared Helpers
   ========================================================================== */

function collectDescendants(rootId: string, all: TradingSectionItem[]): TradingSectionItem[] {
  const out: TradingSectionItem[] = [];
  const queue = [rootId];
  const seen = new Set<string>([rootId]);
  while (queue.length > 0) {
    const id = queue.shift()!;
    for (const s of all) {
      if (s.parentId === id && !seen.has(s.id)) {
        seen.add(s.id);
        out.push(s);
        queue.push(s.id);
      }
    }
  }
  return out;
}

function normalizeResKey(item?: TradingCompanionSite | null): string {
  if (!item) return '';
  if (item.linkedSiteId) return `site:${item.linkedSiteId.trim().toLowerCase()}`;
  const raw = (item.url || '').trim().toLowerCase();
  if (raw) {
    const stripped = raw
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .replace(/[#?].*$/, '')
      .replace(/\/+$/, '');
    if (stripped) return `url:${stripped}`;
  }
  const cleanName = (item.name || item.id || '').trim().toLowerCase();
  return cleanName ? `name:${cleanName}` : '';
}

function collectDirectResources(sec?: TradingSectionItem | null): TradingCompanionSite[] {
  if (!sec) return [];
  const out: TradingCompanionSite[] = [];
  const seen = new Set<string>();
  const push = (item?: TradingCompanionSite | null) => {
    if (!item) return;
    const key = normalizeResKey(item);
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

function getLogoSrc(res: TradingCompanionSite): string | null {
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

function getKindBadge(res: TradingCompanionSite): string {
  if (res.kind === 'repo') return 'REPO';
  if (res.kind === 'mcp') return 'MCP';
  if (res.kind === 'skill') return 'SKILL';
  if ((res.url || '').toLowerCase().includes('github.com')) return 'REPO';
  return 'SITO';
}

function getDomainLabel(url?: string): string {
  const raw = (url || '').trim();
  if (!raw) return '';
  try {
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    return new URL(normalized).hostname.replace(/^www\./, '');
  } catch {
    return raw.slice(0, 24);
  }
}

type OptionCategoryKey = 'tasks' | 'notes' | 'howto' | 'resources' | 'funzionamento';

interface OptionInspectorPayload {
  cardKey: BlueprintOptionCardKey;
  title: string;
  accent: string;
  countLabel: string;
}

/* ==========================================================================
   NODE TYPES — 2 DISTINCT AESTHETICS INSIDE ONE SINGLE FREE DIAGRAM
   1. CoverSpatialNode & ResourceLogoNode: Rounded Spatial Glass + Photography
   2. OptionsHubNode & BlueprintOptionNode: Sharp CAD Blueprint / JSON-Crack
   ========================================================================== */

interface CoverNodeData extends Record<string, unknown> {
  isMadre: boolean;
  sectionId?: string;
  cardWidth: number;
  mediaHeight: number;
  title: string;
  levelLabel: string;
  coverUrl?: string;
  accent: string;
  status: ProgressVisualStatus;
  slotText: string | null;
  countText: string | null;
  tasksDone: number;
  tasksTotal: number;
  notesCount: number;
  subCount: number;
  isSelected: boolean;
  isDimmed: boolean;
  isHoverFocus?: boolean;
  onClickCard: () => void;
  onCycleStatus?: () => void;
  onUploadCover?: () => void;
  onZoomCover?: () => void;
}

interface ResourceNodeData extends Record<string, unknown> {
  resourceKey: string;
  resource: TradingCompanionSite;
  ownersSummary: string;
  ownersCount: number;
  kindLabel: string;
  domain: string;
  isSelected: boolean;
  isDimmed: boolean;
  isHoverFocus?: boolean;
  onToggleSelect: () => void;
}

interface ResourceSectionBannerData extends Record<string, unknown> {
  variant: 'owners' | 'actions';
  title: string;
  count: number;
  accent: string;
}

interface ResourceLeafPillData extends Record<string, unknown> {
  variant: 'owner' | 'action';
  label: string;
  accent: string;
  status?: ProgressVisualStatus;
  coverUrl?: string;
  countText?: string | null;
  tone?: 'gold' | 'cyan';
  href?: string;
  busy?: boolean;
  doneLabel?: string;
  onClick?: () => void;
}

interface ResourceDetailCardData extends Record<string, unknown> {
  variant: 'usage' | 'when' | 'commands';
  indexStamp?: string;
  title: string;
  subtitle: string;
  accent: string;
  resourceName: string;
  resourceUrl?: string;
  statusLabel?: string;
  description?: string;
  steps?: Array<{ num: number; label: string; text: string }>;
  commands?: Array<{ title: string; command: string }>;
  onCopyCommand?: (cmd: string) => void;
  copiedCmd?: string | null;
  onClose?: () => void;
}

interface BlueprintOptionRow {
  id: string;
  label: string;
  meta?: string;
  done?: boolean;
  href?: string;
}

type BlueprintOptionCardKey =
  | 'usato-per'
  | 'tasks'
  | 'notes'
  | 'howto'
  | 'resources'
  | 'funzionamento'
  | 'ai-mcp';

function computeScopeOptionData(
  site: TradingVaultSite,
  section: TradingSectionItem | null,
  optionMultiSelectMode = false,
  selectedOptionIds: string[] = []
) {
  const allSections = site.sections || [];
  const isFiltered = optionMultiSelectMode && selectedOptionIds.length > 0;
  let scopeSections: TradingSectionItem[] = [];
  if (section) {
    if (isFiltered) {
      const picked = allSections.filter((s) => selectedOptionIds.includes(s.id));
      scopeSections = [
        ...picked,
        ...picked.flatMap((p) => collectDescendants(p.id, allSections)),
      ];
    } else {
      scopeSections = [section, ...collectDescendants(section.id, allSections)];
    }
  } else {
    scopeSections = allSections;
  }

  const scopeIds = new Set(scopeSections.map((s) => s.id));

  const tasks: TradingChecklistItem[] = section
    ? scopeSections.flatMap((s) => s.tasks || [])
    : [
        ...(site.generalTasks || []),
        ...(site.checklist || []),
        ...allSections.flatMap((s) => s.tasks || []),
      ];

  const notes: TradingNoteItem[] = section
    ? (site.notes || []).filter((n) => n.sectionId && scopeIds.has(n.sectionId))
    : site.notes || [];

  const howToSeen = new Set<string>();
  const howTos: TradingSectionHowToItem[] = [];
  const pushHowTo = (h: TradingSectionHowToItem) => {
    if (!h || howToSeen.has(h.id)) return;
    howToSeen.add(h.id);
    howTos.push(h);
  };
  if (section) {
    for (const s of scopeSections) {
      for (const h of s.howTos || []) pushHowTo(h);
    }
    for (const h of site.overviewHowTos || []) {
      if (h.linkedSectionIds?.some((sid) => scopeIds.has(sid))) pushHowTo(h);
    }
  } else {
    for (const h of site.overviewHowTos || []) pushHowTo(h);
    for (const s of allSections) {
      for (const h of s.howTos || []) pushHowTo(h);
    }
  }

  const resSeen = new Set<string>();
  const resources: TradingCompanionSite[] = [];
  const pushRes = (r?: TradingCompanionSite | null) => {
    if (!r) return;
    const key = normalizeResKey(r);
    if (!key || resSeen.has(key)) return;
    resSeen.add(key);
    resources.push(r);
  };
  if (section) {
    for (const s of scopeSections) {
      for (const r of collectDirectResources(s)) pushRes(r);
    }
    for (const r of site.companions || []) {
      if (r.linkedSectionIds?.some((sid) => scopeIds.has(sid))) pushRes(r);
    }
  } else {
    for (const r of site.companions || []) pushRes(r);
    for (const s of allSections) {
      for (const r of collectDirectResources(s)) pushRes(r);
    }
  }

  const workings: TradingWorkingsItem[] = section
    ? scopeSections.flatMap((s) => getWorkingsItems(s.workings))
    : [...getWorkingsItems(site.workings), ...allSections.flatMap((s) => getWorkingsItems(s.workings))];

  return { tasks, notes, howTos, resources, workings };
}

interface DiagramHoverContextValue {
  hoveredNodeId: string | null;
  connectedNodeIds: Set<string>;
  onHoverEnter: (id: string) => void;
  onHoverLeave: (id: string) => void;
}

const EMPTY_HOVER_SET = new Set<string>();
const DiagramHoverContext = createContext<DiagramHoverContextValue>({
  hoveredNodeId: null,
  connectedNodeIds: EMPTY_HOVER_SET,
  onHoverEnter: () => {},
  onHoverLeave: () => {},
});

const CoverSpatialNode = memo(({ id, data }: NodeProps<Node<CoverNodeData>>) => {
  const hoverCtx = useContext(DiagramHoverContext);
  const isHoverActive = Boolean(hoverCtx.hoveredNodeId);
  const isHoverSelf = hoverCtx.hoveredNodeId === id;
  const isHoverConnected = isHoverActive && hoverCtx.connectedNodeIds.has(id);
  const isHoverFocus = isHoverConnected && !isHoverSelf;
  const isHoverDimmed = isHoverActive && !isHoverConnected;

  return (
    <div
      className={`ocv-float-card ods-cover-node ${data.isMadre ? 'is-madre' : 'is-child'} ${
        data.cardWidth <= 226 ? 'is-compact' : ''
      } ${data.isSelected ? 'is-option-selected' : ''} ${
        isHoverSelf ? 'is-hover-self' : ''
      } ${isHoverFocus || data.isHoverFocus ? 'is-hover-focus' : ''} ${
        data.isDimmed || isHoverDimmed ? 'is-dimmed is-option-dimmed' : ''
      }`}
      style={
        {
          '--ods-accent': data.accent,
          '--ocv-card-accent': data.accent,
          width: `${data.cardWidth}px`,
        } as React.CSSProperties
      }
      onMouseEnter={() => hoverCtx.onHoverEnter(id)}
      onMouseLeave={() => hoverCtx.onHoverLeave(id)}
      onClick={(e) => {
        e.stopPropagation();
        data.onClickCard();
      }}
      role="button"
      tabIndex={0}
      aria-label={`${data.title} (${STATUS_LABELS[data.status]})`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          data.onClickCard();
        }
      }}
    >
      <Handle id="top-target" type="target" position={Position.Top} className="ods-handle" />
      <Handle id="top-source" type="source" position={Position.Top} className="ods-handle" />
      <Handle id="right" type="source" position={Position.Right} className="ods-handle is-option-port" />

      <div className="ocv-child-header">
        <div className="ocv-child-info">
          <div className="ods-classic-cover-title-row">
            <div className="ocv-child-title" title={data.title}>
              {data.title}
            </div>
            {(data.slotText || data.countText) && (
              <span className="ocv-badge-row">
                {data.slotText && <span className="ocv-slot-pill">{data.slotText}</span>}
                {data.countText && <span className="ocv-count-pill">{data.countText}</span>}
              </span>
            )}
          </div>
        </div>
        {data.onCycleStatus && (
          <button
            type="button"
            className={`ocv-status-dot-btn is-${data.status}`}
            title={`Stato: ${STATUS_LABELS[data.status]} (clicca per cambiare)`}
            aria-label={`Cambia stato di ${data.title}`}
            onClick={(e) => {
              e.stopPropagation();
              data.onCycleStatus?.();
            }}
          >
            <i aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="ocv-float-media ods-classic-cover-media" style={{ height: `${data.mediaHeight}px` }}>
        {data.coverUrl ? (
          <img src={data.coverUrl} alt={data.title} loading="lazy" decoding="async" />
        ) : (
          <div
            className="ocv-float-fallback ods-classic-cover-fallback"
            style={{
              background: `linear-gradient(135deg, ${data.accent}33, #0f172a)`,
            }}
          >
            <span className="ocv-fallback-kicker">{data.levelLabel}</span>
            <div className="ocv-fallback-title" style={{ fontSize: data.isMadre ? 15 : 14 }}>
              {data.title}
            </div>
          </div>
        )}

        <div className="ocv-hover-bar">
          {data.onZoomCover && (
            <button
              type="button"
              className="ocv-media-btn"
              title="Ingrandisci copertina"
              onClick={(e) => {
                e.stopPropagation();
                data.onZoomCover?.();
              }}
            >
              <Maximize2 size={12} />
            </button>
          )}
          {data.onUploadCover && (
            <button
              type="button"
              className="ocv-media-btn"
              title="Cambia copertina"
              onClick={(e) => {
                e.stopPropagation();
                data.onUploadCover?.();
              }}
            >
              <ImagePlus size={12} />
            </button>
          )}
        </div>
      </div>

      <Handle id="bottom-source" type="source" position={Position.Bottom} className="ods-handle" />
      <Handle id="bottom-target" type="target" position={Position.Bottom} className="ods-handle" />
    </div>
  );
});

const ResourceLogoNode = memo(({ id, data }: NodeProps<Node<ResourceNodeData>>) => {
  const hoverCtx = useContext(DiagramHoverContext);
  const isHoverActive = Boolean(hoverCtx.hoveredNodeId);
  const isHoverSelf = hoverCtx.hoveredNodeId === id;
  const isHoverConnected = isHoverActive && hoverCtx.connectedNodeIds.has(id);
  const isHoverFocus = isHoverConnected && !isHoverSelf;
  const isHoverDimmed = isHoverActive && !isHoverConnected;

  const [failed, setFailed] = useState(false);
  const src = getLogoSrc(data.resource);
  const initial = (data.resource.name || data.domain || 'R').trim().charAt(0).toUpperCase();
  const href = (data.resource.url || '').trim();
  const safeHref = href ? (/^https?:\/\//i.test(href) ? href : `https://${href}`) : undefined;

  return (
    <div
      className={`ods-res-node ${data.ownersCount > 1 ? 'is-shared' : ''} ${
        data.isSelected ? 'is-res-selected' : ''
      } ${isHoverSelf ? 'is-hover-self' : ''} ${
        isHoverFocus || data.isHoverFocus ? 'is-hover-focus' : ''
      } ${data.isDimmed || isHoverDimmed ? 'is-dimmed' : ''}`}
      onMouseEnter={() => hoverCtx.onHoverEnter(id)}
      onMouseLeave={() => hoverCtx.onHoverLeave(id)}
      onClick={(e) => {
        e.stopPropagation();
        data.onToggleSelect();
      }}
      role="button"
      tabIndex={0}
      aria-expanded={data.isSelected}
      aria-label={`Espandi dettagli e comandi di ${data.resource.name}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          data.onToggleSelect();
        }
      }}
    >
      <Handle type="target" position={Position.Top} className="ods-handle is-red" />
      <span className="ods-res-logo">
        {src && !failed ? (
          <img
            src={src}
            alt={data.resource.name}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
          />
        ) : (
          <span>{initial}</span>
        )}
      </span>
      <div className="ods-res-body">
        <div className="ods-res-top">
          <strong title={data.resource.name}>{data.resource.name}</strong>
          <span className="ods-res-kind">{data.kindLabel}</span>
          {data.ownersCount > 1 && <span className="ods-res-multi">×{data.ownersCount}</span>}
        </div>
        <span className="ods-res-sub" title={data.ownersSummary}>
          {data.isSelected
            ? 'Selezionato · clicca per deselezionare'
            : data.ownersCount > 1
            ? data.ownersSummary
            : data.domain || data.ownersSummary}
        </span>
      </div>
      {safeHref && (
        <a
          href={safeHref}
          target="_blank"
          rel="noreferrer"
          className="ods-res-ext"
          title={`Apri ${data.resource.name}`}
          onClick={(e) => e.stopPropagation()}
        >
          <ExternalLink size={12} />
        </a>
      )}
      <Handle id="res-bottom" type="source" position={Position.Bottom} className="ods-handle is-red" />
    </div>
  );
});

const ResourceDetailCardNode = memo(({ data }: NodeProps<Node<ResourceDetailCardData>>) => {
  const indexStamp =
    data.indexStamp || (data.variant === 'usage' ? '01' : data.variant === 'when' ? '02' : '03');
  return (
    <div
      className={`ods-rdetail-card is-${data.variant}`}
      style={{ '--rd-accent': data.accent } as React.CSSProperties}
      onClick={(e) => e.stopPropagation()}
    >
      <Handle type="target" position={Position.Top} className="ods-handle is-detail" />

      <div className="ods-rdetail-head">
        <span className="ods-rdetail-stamp" aria-hidden="true">{indexStamp}</span>
        <div className="ods-rdetail-head-text">
          <span className="ods-rdetail-kicker">{data.subtitle}</span>
          <strong className="ods-rdetail-title">{data.title}</strong>
        </div>
        {data.statusLabel && <span className="ods-rdetail-status">{data.statusLabel}</span>}
        {data.onClose && (
          <button
            type="button"
            className="ods-rdetail-close"
            title="Chiudi schede risorsa"
            aria-label="Chiudi schede risorsa"
            onClick={data.onClose}
          >
            <X size={12} />
          </button>
        )}
      </div>

      <div className="ods-rdetail-body">
        {data.variant === 'usage' && (
          <>
            {data.steps && data.steps.length > 0 ? (
              <ol className="ods-rdetail-steps">
                {data.steps.map((st) => (
                  <li key={st.num}>
                    <span className="ods-rdetail-step-num">{st.num}.</span>
                    <div className="ods-rdetail-step-body">
                      <strong>{st.label}:</strong> {st.text}
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="ods-rdetail-desc">
                {data.description ||
                  `${data.resourceName} è collegato al progetto per supportare il flusso operativo delle sezioni indicate.`}
              </p>
            )}

            {data.resourceUrl && (
              <div className="ods-rdetail-url-row">
                <a
                  href={data.resourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="ods-rdetail-url-pill"
                  title={data.resourceUrl}
                >
                  <Link2 size={11} />
                  <span>{data.resourceUrl.replace(/^https?:\/\//i, '')}</span>
                  <ExternalLink size={10} />
                </a>
                <button
                  type="button"
                  className={`ods-rdetail-mini-copy ${data.copiedCmd === data.resourceUrl ? 'is-copied' : ''}`}
                  title="Copia URL diretto"
                  onClick={() => data.onCopyCommand?.(data.resourceUrl!)}
                >
                  {data.copiedCmd === data.resourceUrl ? <Check size={11} /> : <Copy size={11} />}
                </button>
              </div>
            )}
          </>
        )}

        {data.variant === 'when' && data.steps && (
          <ol className="ods-rdetail-steps">
            {data.steps.map((st) => (
              <li key={st.num}>
                <span className="ods-rdetail-step-num">{st.num}.</span>
                <div className="ods-rdetail-step-body">
                  <strong>{st.label}:</strong> {st.text}
                </div>
              </li>
            ))}
          </ol>
        )}

        {data.variant === 'commands' && data.commands && (
          <div className="ods-rdetail-cmds">
            {data.commands.map((item, idx) => {
              const isCopied = data.copiedCmd === item.command;
              return (
                <div key={idx} className="ods-rdetail-cmd-block">
                  <span className="ods-rdetail-cmd-label">{item.title}</span>
                  <button
                    type="button"
                    className={`ods-rdetail-cmd-box ${isCopied ? 'is-copied' : ''}`}
                    title="Clicca per copiare e incollare in chat"
                    onClick={() => data.onCopyCommand?.(item.command)}
                  >
                    <code>{item.command}</code>
                    <span className="ods-rdetail-copy-ico">
                      {isCopied ? <Check size={12} /> : <Copy size={12} />}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <Handle id="detail-bottom" type="source" position={Position.Bottom} className="ods-handle is-detail" />
    </div>
  );
});

const ResourceSectionBannerNode = memo(({ data }: NodeProps<Node<ResourceSectionBannerData>>) => (
  <div
    className={`ods-rsec-banner is-${data.variant}`}
    style={{ '--rsec-accent': data.accent } as React.CSSProperties}
  >
    <Handle type="target" position={Position.Top} className="ods-handle is-rsec" />
    <span className="ods-rsec-dot" aria-hidden="true" />
    <strong className="ods-rsec-title">{data.title}</strong>
    <span className="ods-rsec-count">{data.count}</span>
    <Handle id="rsec-bottom" type="source" position={Position.Bottom} className="ods-handle is-rsec" />
  </div>
));

const ResourceLeafPillNode = memo(({ data }: NodeProps<Node<ResourceLeafPillData>>) => {
  if (data.variant === 'action' && data.href) {
    return (
      <a
        href={data.href}
        target="_blank"
        rel="noreferrer"
        className={`ods-rleaf-node is-action is-${data.tone || 'cyan'}`}
        style={{ '--rleaf-accent': data.accent } as React.CSSProperties}
        onClick={(e) => e.stopPropagation()}
      >
        <Handle type="target" position={Position.Top} className="ods-handle is-rleaf" />
        <ExternalLink size={13} />
        <span>{data.label}</span>
      </a>
    );
  }

  if (data.variant === 'owner') {
    const statusClass = `is-status-${data.status || 'in_progress'}`;
    return (
      <button
        type="button"
        className={`ods-rleaf-node is-owner-real ${statusClass}`}
        style={{ '--rleaf-accent': data.accent } as React.CSSProperties}
        onClick={(e) => {
          e.stopPropagation();
          data.onClick?.();
        }}
      >
        <Handle type="target" position={Position.Top} className="ods-handle is-rleaf" />
        <span className="ods-rleaf-thumb" style={{ borderColor: data.accent }}>
          {data.coverUrl ? (
            <img src={data.coverUrl} alt={data.label} loading="lazy" decoding="async" />
          ) : (
            <Folder size={13} style={{ color: data.accent }} />
          )}
        </span>
        <span className="ods-rleaf-owner-label">{data.label}</span>
        {data.countText && <span className="ods-rleaf-owner-count">{data.countText}</span>}
      </button>
    );
  }

  return (
    <button
      type="button"
      disabled={data.busy}
      className={`ods-rleaf-node is-action-real ${data.tone ? `is-${data.tone}` : ''} ${
        data.doneLabel && !data.busy ? 'is-done' : ''
      }`}
      style={{ '--rleaf-accent': data.accent } as React.CSSProperties}
      onClick={(e) => {
        e.stopPropagation();
        data.onClick?.();
      }}
    >
      <Handle type="target" position={Position.Top} className="ods-handle is-rleaf" />
      <RefreshCw size={13} className={data.busy ? 'ods-spin' : ''} />
      <span>{data.doneLabel || data.label}</span>
    </button>
  );
});

const NETSANDBOX_EDGE_PALETTE: readonly string[] = [
  '#a3e635', // lime (vela_* live)
  '#fb923c', // amber (library_800+)
  '#a78bfa', // violet (quant_v6)
  '#34d399', // emerald (MCP / order_safe)
  '#38bdf8', // cyan
  '#fb7185', // coral (webhook)
];

interface CircuitTraceEdgeData {
  color: string;
  pulseColor?: string;
  traceStyle: OrbitTraceStyle;
  isResource?: boolean;
  isDimmed?: boolean;
  isSelected?: boolean;
  sourceOffsetX?: number;
  targetOffsetX?: number;
  laneFrac?: number;
  showTargetDot?: boolean;
  packetLabel?: string;
  alwaysShowPacketBadge?: boolean;
  [key: string]: unknown;
}

function buildCircuitBusPath(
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

function buildStudioCircuitPath(
  style: OrbitTraceStyle,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  laneFrac: number
): { path: string; labelX: number; labelY: number } {
  if (style === 'packet') {
    const span = Math.max(36, Math.abs(y2 - y1));
    const dirY = y2 >= y1 ? 1 : -1;
    const c1y = y1 + dirY * span * 0.55;
    const c2y = y2 - dirY * span * 0.55;
    // Cubic Bezier midpoint at t = 0.5
    const labelX = 0.5 * (x1 + x2);
    const labelY = 0.125 * y1 + 0.375 * c1y + 0.375 * c2y + 0.125 * y2;
    return {
      path: `M ${x1} ${y1} C ${x1} ${c1y}, ${x2} ${c2y}, ${x2} ${y2}`,
      labelX,
      labelY,
    };
  }

  const corridorTop = y1 + 14;
  const corridorBottom = Math.max(corridorTop + 6, y2 - 14);
  const busY =
    y2 >= y1
      ? corridorTop + (corridorBottom - corridorTop) * laneFrac
      : (y1 + y2) * 0.5;

  const radius = style === 'dashed' ? 12 : 10;
  return {
    path: buildCircuitBusPath(x1, y1, x2, y2, busY, radius),
    labelX: (x1 + x2) * 0.5,
    labelY: busY,
  };
}

const CircuitTraceEdge = memo(
  ({
    source,
    target,
    sourceX,
    sourceY,
    targetX,
    targetY,
    markerEnd,
    data,
  }: EdgeProps<Edge<CircuitTraceEdgeData>>) => {
    const hoverCtx = useContext(DiagramHoverContext);
    const isHoverActive = Boolean(hoverCtx.hoveredNodeId);
    const isHoverConnected =
      isHoverActive &&
      (hoverCtx.hoveredNodeId === source || hoverCtx.hoveredNodeId === target);
    const isHoverDimmed = isHoverActive && !isHoverConnected;

    const color = data?.color || RESOURCE_RED;
    const pulseColor = data?.pulseColor || (data?.isResource ? '#ff5c6c' : color);
    const traceStyle = data?.traceStyle || 'circuit';
    const isResource = Boolean(data?.isResource);
    const isDimmed = Boolean(data?.isDimmed) || isHoverDimmed;
    const isFocused = isHoverConnected || Boolean(data?.isSelected);

    const x1 = sourceX + (data?.sourceOffsetX || 0);
    const y1 = sourceY;
    const x2 = targetX + (data?.targetOffsetX || 0);
    const y2 = targetY;
    const laneFrac = data?.laneFrac ?? 0.5;

    const { path: d, labelX, labelY } = buildStudioCircuitPath(
      traceStyle,
      x1,
      y1,
      x2,
      y2,
      laneFrac
    );

    const isPacket = traceStyle === 'packet';
    const showBadge =
      isPacket &&
      Boolean(data?.packetLabel) &&
      !isDimmed &&
      (isFocused || Boolean(data?.alwaysShowPacketBadge));

    return (
      <>
        <g
          className={`ods-circuit-group is-style-${traceStyle} ${
            isResource ? 'is-resource-trace' : 'is-cover-trace'
          } ${isFocused ? 'is-focused' : ''} ${isDimmed ? 'is-dimmed' : ''}`}
        >
          <path
            className="ods-circuit-base"
            d={d}
            stroke={color}
            markerEnd={isPacket ? undefined : markerEnd}
          />
          {isPacket ? (
            <circle
              className="ods-circuit-packet-dot"
              r={isFocused ? 4.8 : 3.9}
              fill={pulseColor}
              style={{ filter: `drop-shadow(0 0 7px ${pulseColor})` }}
              opacity={isDimmed ? 0.12 : 0.98}
            >
              <animateMotion
                dur={isFocused ? '1.65s' : '2.55s'}
                repeatCount="indefinite"
                path={d}
              />
            </circle>
          ) : (
            <path
              className="ods-circuit-pulse"
              d={d}
              stroke={pulseColor}
              style={{ filter: `drop-shadow(0 0 6px ${pulseColor})` }}
            />
          )}
          <circle
            className="ods-circuit-dot"
            cx={x1}
            cy={y1}
            r={isFocused ? 4.2 : 3.2}
            fill={color}
            opacity={isDimmed ? 0.18 : 0.96}
          />
          {(data?.showTargetDot || isPacket) && (
            <circle
              className="ods-circuit-dot"
              cx={x2}
              cy={y2}
              r={isFocused ? 4.2 : 3.2}
              fill={color}
              opacity={isDimmed ? 0.18 : 0.95}
            />
          )}
        </g>
        {showBadge && (
          <EdgeLabelRenderer>
            <div
              className={`ods-packet-badge ${isFocused ? 'is-focused' : ''}`}
              style={
                {
                  transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
                  '--pkt-color': color,
                } as React.CSSProperties
              }
            >
              {data?.packetLabel}
            </div>
          </EdgeLabelRenderer>
        )}
      </>
    );
  }
);

const UNIFIED_NODE_TYPES = {
  coverSpatial: CoverSpatialNode,
  resourceLogo: ResourceLogoNode,
  resourceDetail: ResourceDetailCardNode,
  resSectionBanner: ResourceSectionBannerNode,
  resLeafPill: ResourceLeafPillNode,
};

const UNIFIED_EDGE_TYPES = {
  circuitTrace: CircuitTraceEdge,
};

function FitOnChange({
  triggerKey,
  containerRef,
}: {
  triggerKey: string;
  containerRef: React.RefObject<HTMLDivElement | null>;
}) {
  const { fitView } = useReactFlow();
  useEffect(() => {
    const id = window.setTimeout(() => {
      void fitView({ padding: 0.03, duration: 220 });
    }, 40);
    return () => window.clearTimeout(id);
  }, [triggerKey, fitView]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let rafId: number | null = null;
    const ro = new ResizeObserver(() => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        void fitView({ padding: 0.03, duration: 150 });
      });
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [containerRef, fitView]);

  return null;
}

/* ==========================================================================
   SINGLE UNIFIED FREE-FLOATING DIAGRAM CANVAS (Covers + Resources)
   ========================================================================== */

const UnifiedDiagramInner: React.FC<OrbitDiagramStudioProps> = ({
  site,
  section = null,
  innerSize = 4,
  parentSize = 2,
  coversSpanWidth = 4,
  tracePosition,
  traceStyle,
  viewMode,
  optionMultiSelectMode = false,
  selectedOptionIds = [],
  selectedResourceKey: controlledSelectedResourceKey,
  onSelectResourceKey: controlledOnSelectResourceKey,
  onSelectMadre,
  onToggleOption,
  onSelectSection,
  onCycleSectionStatus,
  onTriggerUpload,
  onOpenLightbox,
}) => {
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [internalSelectedResourceKey, setInternalSelectedResourceKey] = useState<string | null>(null);
  const selectedResourceKey =
    controlledSelectedResourceKey !== undefined
      ? controlledSelectedResourceKey
      : internalSelectedResourceKey;
  const setSelectedResourceKey = useCallback(
    (next: string | null | ((prev: string | null) => string | null)) => {
      const resolved = typeof next === 'function' ? next(selectedResourceKey) : next;
      if (controlledOnSelectResourceKey) controlledOnSelectResourceKey(resolved);
      else setInternalSelectedResourceKey(resolved);
    },
    [controlledOnSelectResourceKey, selectedResourceKey]
  );
  const [actionStatus, setActionStatus] = useState<Record<string, 'busy' | 'done'>>({});
  const allSections = site.sections || [];

  const runLiveEndpointAction = useCallback(async (actionId: string, endpoint: string) => {
    setActionStatus((prev) => ({ ...prev, [actionId]: 'busy' }));
    try {
      await fetch(endpoint);
      setActionStatus((prev) => ({ ...prev, [actionId]: 'done' }));
    } catch {
      setActionStatus((prev) => ({ ...prev, [actionId]: 'done' }));
    } finally {
      window.setTimeout(() => {
        setActionStatus((prev) => {
          const next = { ...prev };
          delete next[actionId];
          return next;
        });
      }, 2200);
    }
  }, []);
  const depth = section ? getSectionDepth(section, allSections) + 1 : 0;

  const directChildren = useMemo(
    () =>
      section
        ? allSections.filter((s) => s.parentId === section.id)
        : allSections.filter((s) => !s.parentId),
    [allSections, section]
  );

  const diagramResources = useMemo(() => {
    const byKey = new Map<
      string,
      { key: string; owners: Array<{ id: string; title: string }>; resource: TradingCompanionSite }
    >();
    const ordered: Array<{
      key: string;
      owners: Array<{ id: string; title: string }>;
      resource: TradingCompanionSite;
    }> = [];

    const linkedPool: TradingCompanionSite[] = [
      ...(site.companions || []),
      ...allSections.flatMap((s) => s.websites || []),
    ].filter((r) => Array.isArray(r.linkedSectionIds) && r.linkedSectionIds.length > 0);

    const attach = (res: TradingCompanionSite, owner: { id: string; title: string }) => {
      const key = normalizeResKey(res);
      if (!key) return;
      const existing = byKey.get(key);
      if (existing) {
        if (!existing.owners.some((o) => o.id === owner.id)) existing.owners.push(owner);
        return;
      }
      const entry = { key, owners: [owner], resource: res };
      byKey.set(key, entry);
      ordered.push(entry);
    };

    if (section) {
      const madreOwner = { id: '__madre__', title: section.title };
      for (const r of collectDirectResources(section)) attach(r, madreOwner);
      for (const r of linkedPool) {
        if (r.linkedSectionIds?.includes(section.id)) attach(r, madreOwner);
      }
    }

    for (const child of directChildren) {
      const childOwner = { id: child.id, title: child.title };
      const subtree = [child, ...collectDescendants(child.id, allSections)];
      const subtreeIds = new Set(subtree.map((s) => s.id));
      for (const node of subtree) {
        for (const r of collectDirectResources(node)) attach(r, childOwner);
      }
      for (const r of linkedPool) {
        if (r.linkedSectionIds?.some((sid) => subtreeIds.has(sid))) attach(r, childOwner);
      }
    }

    return ordered;
  }, [site.companions, allSections, section, directChildren]);

  const optionData = useMemo(
    () => computeScopeOptionData(site, section, optionMultiSelectMode, selectedOptionIds),
    [site, section, optionMultiSelectMode, selectedOptionIds]
  );

  const { nodes, edges, estimatedHeight, hasOpenResourceDetail } = useMemo(() => {
    const builtNodes: Node[] = [];
    const builtEdges: Edge[] = [];

    const showCovers = viewMode === 'split' || viewMode === 'covers';
    const showMadreNode = Boolean(section);
    const hasOptionSelection = optionMultiSelectMode && selectedOptionIds.length > 0;

    const edgeType = traceStyle === 'packet' ? 'default' : 'smoothstep';

    let coversRightEdgeX = 0;
    let maxBottomY = 260;
    let resourceDetailOpen = false;

    // ------------------------------------------------------------------
    // PART A — COVERS TREE (Spatial Obsidian Glass Photography Cards)
    // ------------------------------------------------------------------
    if (showCovers) {
      const currentLevelLabel =
        depth === 0
          ? (site.entryType || 'website') === 'project'
            ? 'Project'
            : 'Website'
          : getSectionLevelLabel(depth - 1);
      const childLevelLabel = getChildLevelLabel(depth - 1);

      const madreSizeSpec =
        parentSize === 1.5
          ? { w: 236, mediaH: 108 }
          : parentSize === 2
          ? { w: 286, mediaH: 136 }
          : parentSize === 2.5
          ? { w: 344, mediaH: 168 }
          : { w: 406, mediaH: 202 };

      const childSizeSpec =
        innerSize === 1
          ? { w: 420, mediaH: 196, cols: 1, gapX: 16, gapY: 252 }
          : innerSize === 1.5
          ? { w: 336, mediaH: 162, cols: 2, gapX: 14, gapY: 218 }
          : innerSize === 2
          ? { w: 286, mediaH: 142, cols: 3, gapX: 14, gapY: 198 }
          : innerSize === 2.5
          ? { w: 256, mediaH: 130, cols: 4, gapX: 12, gapY: 186 }
          : innerSize === 3
          ? { w: 232, mediaH: 120, cols: 5, gapX: 12, gapY: 176 }
          : { w: 216, mediaH: 112, cols: 6, gapX: 12, gapY: 168 };

      // Obey Builder width (1, 1.5, 2, 2.5, 3, 4) 1-to-1 with Classico so Covers & Resource icons
      // change sequence/rows identically when resizing in Builder!
      const maxSpanCoverCols =
        coversSpanWidth <= 1
          ? 1
          : coversSpanWidth <= 1.5
          ? 2
          : coversSpanWidth <= 2
          ? innerSize >= 3
            ? 3
            : 2
          : coversSpanWidth <= 2.5
          ? 3
          : coversSpanWidth <= 3
          ? 4
          : 6;

      const maxSpanResCols =
        coversSpanWidth <= 1
          ? 1
          : coversSpanWidth <= 1.5
          ? 2
          : coversSpanWidth <= 2
          ? 3
          : coversSpanWidth <= 2.5
          ? 4
          : coversSpanWidth <= 3
          ? 4
          : 5;

      const childW = childSizeSpec.w;
      const childGapX = childSizeSpec.gapX;
      const childGapY = childSizeSpec.gapY;
      const maxCols = Math.min(childSizeSpec.cols, maxSpanCoverCols, Math.max(1, directChildren.length));
      const totalRowW =
        directChildren.length > 0 ? maxCols * childW + (maxCols - 1) * childGapX : 0;
      const madreW = madreSizeSpec.w;
      const stageCenterRefW = Math.max(totalRowW, showMadreNode ? madreW : 0);
      coversRightEdgeX = stageCenterRefW;

      const rootNodeId = '__madre__';
      if (showMadreNode && section) {
        const madreX = Math.max(0, (stageCenterRefW - madreW) / 2);
        const madreY = 0;
        const rootCoverUrl = section.coverImageUrl || section.images?.[0]?.url;
        const rootTasks = section.tasks || [];
        const rootNotesCount = (site.notes || []).filter((n) => n.sectionId === section.id).length;
        const rootStatus: ProgressVisualStatus = resolveSectionProgressStatus(
          section,
          allSections
        ).status;

        builtNodes.push({
          id: rootNodeId,
          type: 'coverSpatial',
          position: { x: madreX, y: madreY },
          data: {
            isMadre: true,
            sectionId: section.id,
            cardWidth: madreW,
            mediaHeight: madreSizeSpec.mediaH,
            title: section.title,
            levelLabel: currentLevelLabel,
            coverUrl: rootCoverUrl,
            accent: section.color || site.color || '#a3ff12',
            status: rootStatus,
            slotText: section.cardSlot ? `${depth >= 3 ? 'O' : 'C'}${section.cardSlot}` : null,
            countText: section.cardCount
              ? `${directChildren.filter((c) => Boolean(c.cardSlot)).length}/${section.cardCount}`
              : directChildren.length > 0
              ? `${directChildren.length} cartelle`
              : null,
            tasksDone: rootTasks.filter((t) => t.done).length,
            tasksTotal: rootTasks.length,
            notesCount: rootNotesCount,
            subCount: directChildren.length,
            isSelected: optionMultiSelectMode && selectedOptionIds.length === 0,
            isDimmed: false,
            onClickCard: () => {
              if (optionMultiSelectMode) onSelectMadre?.();
            },
            onCycleStatus: () => onCycleSectionStatus(section.id, NEXT_STATUS[rootStatus]),
            onUploadCover: () => onTriggerUpload(section.id),
            onZoomCover: rootCoverUrl
              ? () => onOpenLightbox({ url: rootCoverUrl, title: section.title })
              : undefined,
          } satisfies CoverNodeData,
        });
      }

      const childStartY = showMadreNode ? madreSizeSpec.mediaH + 92 : 0;
      const isMultiRowCovers = directChildren.length > maxCols;
      directChildren.forEach((child, idx) => {
        const row = Math.floor(idx / maxCols);
        const col = idx % maxCols;
        const itemsInRow = Math.min(maxCols, directChildren.length - row * maxCols);
        const rowWidth = itemsInRow * childW + (itemsInRow - 1) * childGapX;
        // Left-align rows when wrapping into multiple rows (exact Classico grid sequence); center single-row trees
        const rowStartX = isMultiRowCovers ? 0 : (totalRowW - rowWidth) / 2;

        const x = rowStartX + col * (childW + childGapX);
        const y = childStartY + row * childGapY;

        const childCover = child.coverImageUrl || child.images?.[0]?.url;
        const childSubs = allSections.filter((s) => s.parentId === child.id);
        const childStatus = resolveSectionProgressStatus(child, allSections).status;
        const subtree = [child, ...collectDescendants(child.id, allSections)];
        const subtreeIds = new Set(subtree.map((s) => s.id));
        const allChildTasks = subtree.flatMap((s) => s.tasks || []);
        const childNotesCount = (site.notes || []).filter(
          (n) => n.sectionId && subtreeIds.has(n.sectionId)
        ).length;

        const isOptionSelected = hasOptionSelection && selectedOptionIds.includes(child.id);
        const isOptionDimmed = hasOptionSelection && !isOptionSelected;

        builtNodes.push({
          id: child.id,
          type: 'coverSpatial',
          position: { x, y },
          data: {
            isMadre: false,
            sectionId: child.id,
            cardWidth: childW,
            mediaHeight: childSizeSpec.mediaH,
            title: child.title,
            levelLabel: childLevelLabel,
            coverUrl: childCover,
            accent: child.color || COVER_EDGE_PALETTE[idx % COVER_EDGE_PALETTE.length],
            status: childStatus,
            slotText: child.cardSlot
              ? `${depth >= 2 ? 'O' : 'C'}${child.cardSlot}${section?.cardCount ? `/${section.cardCount}` : ''}`
              : null,
            countText: child.cardCount
              ? `${childSubs.filter((s) => Boolean(s.cardSlot)).length}/${child.cardCount}`
              : null,
            tasksDone: allChildTasks.filter((t) => t.done).length,
            tasksTotal: allChildTasks.length,
            notesCount: childNotesCount,
            subCount: childSubs.length,
            isSelected: isOptionSelected,
            isDimmed: isOptionDimmed,
            onClickCard: () => {
              if (optionMultiSelectMode && onToggleOption) onToggleOption(child.id);
              else onSelectSection(child.id);
            },
            onCycleStatus: () => onCycleSectionStatus(child.id, NEXT_STATUS[childStatus]),
            onUploadCover: () => onTriggerUpload(child.id),
            onZoomCover: childCover
              ? () => onOpenLightbox({ url: childCover, title: child.title })
              : undefined,
          } satisfies CoverNodeData,
        });

        if (showMadreNode && tracePosition !== 'off') {
          const edgeColor = COVER_EDGE_PALETTE[idx % COVER_EDGE_PALETTE.length];
          const routeTop =
            tracePosition === 'top' || (tracePosition === 'both' && idx % 2 === 1);
          const totalChildren = Math.max(1, directChildren.length);
          const spreadFrac =
            totalChildren <= 1 ? 0 : (idx / (totalChildren - 1) - 0.5) * Math.min(120, madreW * 0.55);
          const laneFrac =
            totalChildren <= 1 ? 0.5 : 0.2 + (0.6 * (idx % Math.min(totalChildren, 5))) / Math.max(1, Math.min(totalChildren, 5) - 1);
          builtEdges.push({
            id: `cover-edge-${child.id}`,
            source: rootNodeId,
            sourceHandle: routeTop ? 'top-source' : 'bottom-source',
            target: child.id,
            targetHandle: routeTop ? 'bottom-target' : 'top-target',
            type: 'circuitTrace',
            interactionWidth: 0,
            data: {
              color: edgeColor,
              pulseColor: edgeColor,
              traceStyle,
              isResource: false,
              isDimmed: isOptionDimmed,
              isSelected: isOptionSelected,
              sourceOffsetX: spreadFrac,
              targetOffsetX: 0,
              laneFrac,
              showTargetDot: true,
              packetLabel: child.cardSlot ? `C${child.cardSlot}` : child.title.slice(0, 12),
              alwaysShowPacketBadge: directChildren.length <= 6,
            } satisfies CircuitTraceEdgeData,
          });
        }
      });

      const childRowsCount =
        directChildren.length > 0 ? Math.ceil(directChildren.length / maxCols) : 0;
      const coversBottom =
        childRowsCount > 0
          ? childStartY + (childRowsCount - 1) * childGapY + childSizeSpec.mediaH + 44
          : showMadreNode
          ? madreSizeSpec.mediaH + 50
          : 0;
      maxBottomY = Math.max(maxBottomY, coversBottom);

      if (diagramResources.length > 0) {
        const resY = coversBottom + 36;
        const resW = 216;
        const resGapX = 10;
        const resRowH = 60;
        const resCols = Math.min(maxSpanResCols, diagramResources.length);
        const resTotalW = resCols * resW + (resCols - 1) * resGapX;
        const isMultiRowRes = diagramResources.length > resCols;
        const resBaseX =
          isMultiRowCovers || isMultiRowRes
            ? 0
            : stageCenterRefW > 0
            ? (stageCenterRefW - resTotalW) / 2
            : 0;
        coversRightEdgeX = Math.max(coversRightEdgeX, resBaseX + resTotalW);
        const resRowsTotal = Math.ceil(diagramResources.length / resCols);
        maxBottomY = Math.max(maxBottomY, resY + (resRowsTotal - 1) * resRowH + 58);

        // Precompute outgoing resource slots per Cover owner so parallel PCB traces exit cleanly side-by-side
        const resKeysByOwner = new Map<string, string[]>();
        const ownerCenterXById = new Map<string, number>();
        for (const bn of builtNodes) {
          if (bn.type === 'coverSpatial') {
            const cw = (bn.data as CoverNodeData).cardWidth || childW;
            ownerCenterXById.set(bn.id, bn.position.x + cw * 0.5);
          }
        }
        let totalResourceEdges = 0;
        for (const node of diagramResources) {
          for (const owner of node.owners) {
            if (owner.id === '__madre__' && !showMadreNode) continue;
            const sourceId = owner.id === '__madre__' ? rootNodeId : owner.id;
            const arr = resKeysByOwner.get(sourceId) || [];
            arr.push(node.key);
            resKeysByOwner.set(sourceId, arr);
            totalResourceEdges += 1;
          }
        }
        const laneBuckets = Math.max(1, Math.min(totalResourceEdges, 7));
        let resEdgeSeq = 0;

        diagramResources.forEach((node, idx) => {
          const rRow = Math.floor(idx / resCols);
          const rCol = idx % resCols;
          const x = resBaseX + rCol * (resW + resGapX);
          const y = resY + rRow * resRowH;
          const resNodeId = `res::${node.key}`;

          const isOwnerSelected =
            hasOptionSelection &&
            node.owners.some((o) => o.id === '__madre__' || selectedOptionIds.includes(o.id));
          const isResSelected = selectedResourceKey === node.key;
          const isResDimmed =
            (hasOptionSelection && !isOwnerSelected) ||
            (Boolean(selectedResourceKey) && !isResSelected);

          builtNodes.push({
            id: resNodeId,
            type: 'resourceLogo',
            position: { x, y },
            data: {
              resourceKey: node.key,
              resource: node.resource,
              ownersSummary: node.owners.map((o) => o.title).join(' · '),
              ownersCount: node.owners.length,
              kindLabel: getKindBadge(node.resource),
              domain: getDomainLabel(node.resource.url),
              isSelected: isResSelected,
              isDimmed: isResDimmed,
              onToggleSelect: () =>
                setSelectedResourceKey((prev) => (prev === node.key ? null : node.key)),
            } satisfies ResourceNodeData,
          });

          if (tracePosition !== 'off') {
            // Sort connected owners left-to-right so incoming arrows on a shared resource pill never cross awkwardly
            const validOwners = node.owners
              .filter((o) => !(o.id === '__madre__' && !showMadreNode))
              .map((owner) => {
                const sourceId = owner.id === '__madre__' ? rootNodeId : owner.id;
                return { owner, sourceId, cx: ownerCenterXById.get(sourceId) ?? 0 };
              })
              .sort((a, b) => a.cx - b.cx);

            validOwners.forEach(({ sourceId }, ownerIdx) => {
              const siblings = resKeysByOwner.get(sourceId) || [node.key];
              const sibIdx = Math.max(0, siblings.indexOf(node.key));
              const exitSpan = Math.min(110, (siblings.length - 1) * 18);
              const sourceOffsetX =
                siblings.length <= 1
                  ? 0
                  : -exitSpan * 0.5 + (exitSpan * sibIdx) / (siblings.length - 1);

              const entrySpan = Math.min(116, (validOwners.length - 1) * 26);
              const targetOffsetX =
                validOwners.length <= 1
                  ? 0
                  : -entrySpan * 0.5 + (entrySpan * ownerIdx) / (validOwners.length - 1);

              const laneFrac =
                laneBuckets <= 1
                  ? 0.5
                  : 0.14 + (0.72 * (resEdgeSeq % laneBuckets)) / (laneBuckets - 1);
              const packetColor =
                traceStyle === 'packet'
                  ? NETSANDBOX_EDGE_PALETTE[resEdgeSeq % NETSANDBOX_EDGE_PALETTE.length]
                  : RESOURCE_RED;
              const packetKind = getKindBadge(node.resource);
              resEdgeSeq += 1;

              builtEdges.push({
                id: `res-edge-${node.key}-${sourceId}`,
                source: sourceId,
                sourceHandle: 'bottom-source',
                target: resNodeId,
                type: 'circuitTrace',
                interactionWidth: 0,
                data: {
                  color: packetColor,
                  pulseColor: traceStyle === 'packet' ? packetColor : '#ff5c6c',
                  traceStyle,
                  isResource: true,
                  isDimmed: isResDimmed,
                  isSelected: isResSelected || isOwnerSelected,
                  sourceOffsetX,
                  targetOffsetX,
                  laneFrac,
                  showTargetDot: false,
                  packetLabel: packetKind,
                  alwaysShowPacketBadge: totalResourceEdges <= 6,
                } satisfies CircuitTraceEdgeData,
                markerEnd: {
                  type: MarkerType.ArrowClosed,
                  color: packetColor,
                  width: 14,
                  height: 14,
                },
              });
            });
          }
        });

        // ------------------------------------------------------------------
        // COMPACT CONNECTED BRANCH WHEN A WEBSITE / REPO / MCP / SKILL IS CLICKED:
        // Shows ONLY "DOVE È COLLEGATO" + "SYNC & AZIONI" inside the diagram (Image 4),
        // while the main USATO PER & COMANDI PRONTI Option Cards sync live!
        // ------------------------------------------------------------------
        const activeResNode = selectedResourceKey
          ? diagramResources.find((n) => n.key === selectedResourceKey)
          : null;
        if (activeResNode) {
          resourceDetailOpen = true;
          const resRows = Math.max(1, Math.ceil(diagramResources.length / resCols));
          const res = activeResNode.resource;
          const cleanUrl = (res.url || '').trim();
          const safeUrl = cleanUrl
            ? /^https?:\/\//i.test(cleanUrl)
              ? cleanUrl
              : `https://${cleanUrl}`
            : undefined;

          const quickActions: Array<{
            id: string;
            label: string;
            tone: 'gold' | 'cyan';
            href?: string;
            busy?: boolean;
            doneLabel?: string;
            onRun?: () => void;
          }> = [];
          const isOrbit777Site = /orbit\s*777/i.test(site.name || '');
          const resSearchText = `${res.name} ${cleanUrl}`;
          if (
            isOrbit777Site &&
            /github[-_\s]*stars|sync[-_\s]*stars|github[-_\s]*mcp|orbit777.*mcp/i.test(resSearchText)
          ) {
            const st = actionStatus['sync-stars'];
            quickActions.push({
              id: 'sync-stars',
              label: 'Sync Stars',
              tone: 'gold',
              busy: st === 'busy',
              doneLabel: st === 'busy' ? 'Sync...' : st === 'done' ? 'Stars aggiornate ✓' : undefined,
              onRun: () => void runLiveEndpointAction('sync-stars', '/api/orbit-777/github-stars?refresh=1'),
            });
          }
          if (
            isOrbit777Site &&
            /bestgithub|best[-_\s]*repos|orbit777.*mcp/i.test(resSearchText)
          ) {
            const st = actionStatus['sync-best'];
            quickActions.push({
              id: 'sync-best',
              label: 'Sync Best Repos',
              tone: 'gold',
              busy: st === 'busy',
              doneLabel: st === 'busy' ? 'Sync...' : st === 'done' ? 'Best Repos ✓' : undefined,
              onRun: () => void runLiveEndpointAction('sync-best', '/api/orbit-777/best-repos?refresh=1'),
            });
          }
          if (safeUrl && quickActions.length === 0) {
            quickActions.push({
              id: 'open-url',
              label: /github\.com/i.test(safeUrl) ? 'Apri su GitHub' : 'Apri risorsa',
              tone: 'cyan',
              href: safeUrl,
            });
          }

          const resSourceId = `res::${activeResNode.key}`;
          const subBannerY = resY + resRows * resRowH + 54;
          const subLeafY = subBannerY + 90;
          maxBottomY = Math.max(maxBottomY, subLeafY + 72);

          const ownerLeafW = 192;
          const ownerLeafGap = 16;
          const ownersCount = activeResNode.owners.length;
          const ownersRowW =
            ownersCount > 0 ? ownersCount * ownerLeafW + (ownersCount - 1) * ownerLeafGap : 0;

          const actionLeafW = 182;
          const actionLeafGap = 16;
          const actionsCount = quickActions.length;
          const actionsRowW =
            actionsCount > 0 ? actionsCount * actionLeafW + (actionsCount - 1) * actionLeafGap : 0;

          const groupGap = ownersCount > 0 && actionsCount > 0 ? 54 : 0;
          const combinedSubW =
            (ownersCount > 0 ? Math.max(ownersRowW, 240) : 0) +
            groupGap +
            (actionsCount > 0 ? Math.max(actionsRowW, 220) : 0);
          const anchorCenter = Math.max(stageCenterRefW, resTotalW) / 2;
          const subStartX = anchorCenter - combinedSubW / 2;
          coversRightEdgeX = Math.max(coversRightEdgeX, subStartX + combinedSubW);

          if (ownersCount > 0) {
            const ownerBlockW = Math.max(ownersRowW, 240);
            const ownerBannerW = 240;
            const ownerBannerX = subStartX + (ownerBlockW - ownerBannerW) / 2;
            const ownerBannerId = `rsec-owners-${activeResNode.key}`;

            builtNodes.push({
              id: ownerBannerId,
              type: 'resSectionBanner',
              position: { x: ownerBannerX, y: subBannerY },
              data: {
                variant: 'owners',
                title: 'DOVE È COLLEGATO',
                count: ownersCount,
                accent: '#f59e0b',
              } satisfies ResourceSectionBannerData,
            });
            builtEdges.push({
              id: `edge-${resSourceId}-${ownerBannerId}`,
              source: resSourceId,
              sourceHandle: 'res-bottom',
              target: ownerBannerId,
              type: edgeType,
              animated: true,
              style: {
                stroke: '#f59e0b',
                strokeWidth: 2.2,
                opacity: 0.94,
                strokeDasharray: traceStyle === 'dashed' || traceStyle === 'packet' ? '6 5' : undefined,
              },
              markerEnd: { type: MarkerType.ArrowClosed, color: '#f59e0b', width: 14, height: 14 },
            });

            const leavesStartX = subStartX + (ownerBlockW - ownersRowW) / 2;
            activeResNode.owners.forEach((owner, idx) => {
              const leafId = `rleaf-owner-${activeResNode.key}-${owner.id}`;
              const ownerSec =
                owner.id === '__madre__'
                  ? section
                  : allSections.find((s) => s.id === owner.id) || null;
              const ownerStatus: ProgressVisualStatus = ownerSec
                ? resolveSectionProgressStatus(ownerSec, allSections).status
                : site.progressStatus || 'in_progress';
              const ownerCoverUrl = ownerSec
                ? ownerSec.coverImageUrl || ownerSec.images?.[0]?.url
                : site.coverImageUrl || site.screenshotUrl;
              const ownerSubs = ownerSec
                ? allSections.filter((s) => s.parentId === ownerSec.id)
                : [];
              const ownerCountText = ownerSec?.cardCount
                ? `${ownerSubs.filter((c) => Boolean(c.cardSlot)).length}/${ownerSec.cardCount}`
                : null;
              const ownerColor = ownerSec?.color || site.color || '#a3ff12';

              builtNodes.push({
                id: leafId,
                type: 'resLeafPill',
                position: { x: leavesStartX + idx * (ownerLeafW + ownerLeafGap), y: subLeafY },
                data: {
                  variant: 'owner',
                  label: owner.title,
                  accent: ownerColor,
                  status: ownerStatus,
                  coverUrl: ownerCoverUrl,
                  countText: ownerCountText,
                  onClick: () => {
                    if (owner.id === '__madre__') onSelectMadre?.();
                    else onSelectSection(owner.id);
                  },
                } satisfies ResourceLeafPillData,
              });
              builtEdges.push({
                id: `edge-${ownerBannerId}-${leafId}`,
                source: ownerBannerId,
                sourceHandle: 'rsec-bottom',
                target: leafId,
                type: edgeType,
                animated: true,
                style: {
                  stroke: '#fbbf24',
                  strokeWidth: 2,
                  opacity: 0.92,
                  strokeDasharray: traceStyle === 'dashed' || traceStyle === 'packet' ? '5 4' : undefined,
                },
                markerEnd: { type: MarkerType.ArrowClosed, color: '#fbbf24', width: 13, height: 13 },
              });
            });
          }

          if (actionsCount > 0) {
            const ownerBlockW = ownersCount > 0 ? Math.max(ownersRowW, 240) : 0;
            const actionBlockStartX = subStartX + ownerBlockW + groupGap;
            const actionBlockW = Math.max(actionsRowW, 220);
            const actionBannerW = 220;
            const actionBannerX = actionBlockStartX + (actionBlockW - actionBannerW) / 2;
            const actionBannerId = `rsec-actions-${activeResNode.key}`;
            const actionAccent = quickActions[0].tone === 'gold' ? '#eab308' : '#38bdf8';

            builtNodes.push({
              id: actionBannerId,
              type: 'resSectionBanner',
              position: { x: actionBannerX, y: subBannerY },
              data: {
                variant: 'actions',
                title: 'SYNC & AZIONI',
                count: actionsCount,
                accent: actionAccent,
              } satisfies ResourceSectionBannerData,
            });
            builtEdges.push({
              id: `edge-${resSourceId}-${actionBannerId}`,
              source: resSourceId,
              sourceHandle: 'res-bottom',
              target: actionBannerId,
              type: edgeType,
              animated: true,
              style: {
                stroke: actionAccent,
                strokeWidth: 2.2,
                opacity: 0.94,
                strokeDasharray: traceStyle === 'dashed' || traceStyle === 'packet' ? '6 5' : undefined,
              },
              markerEnd: { type: MarkerType.ArrowClosed, color: actionAccent, width: 14, height: 14 },
            });

            const actLeavesStartX = actionBlockStartX + (actionBlockW - actionsRowW) / 2;
            quickActions.forEach((act, idx) => {
              const leafId = `rleaf-act-${activeResNode.key}-${act.id}`;
              const leafColor = act.tone === 'gold' ? '#facc15' : '#38bdf8';
              builtNodes.push({
                id: leafId,
                type: 'resLeafPill',
                position: { x: actLeavesStartX + idx * (actionLeafW + actionLeafGap), y: subLeafY },
                data: {
                  variant: 'action',
                  label: act.label,
                  accent: leafColor,
                  tone: act.tone,
                  href: act.href,
                  busy: act.busy,
                  doneLabel: act.doneLabel,
                  onClick: act.onRun,
                } satisfies ResourceLeafPillData,
              });
              builtEdges.push({
                id: `edge-${actionBannerId}-${leafId}`,
                source: actionBannerId,
                sourceHandle: 'rsec-bottom',
                target: leafId,
                type: edgeType,
                animated: true,
                style: {
                  stroke: leafColor,
                  strokeWidth: 2,
                  opacity: 0.94,
                  strokeDasharray: traceStyle === 'dashed' || traceStyle === 'packet' ? '5 4' : undefined,
                },
                markerEnd: { type: MarkerType.ArrowClosed, color: leafColor, width: 13, height: 13 },
              });
            });
          }
        }
      }
    }

    return {
      nodes: builtNodes,
      edges: builtEdges,
      estimatedHeight: maxBottomY,
      hasOpenResourceDetail: resourceDetailOpen,
    };
  }, [
    site,
    section,
    allSections,
    depth,
    directChildren,
    diagramResources,
    optionData,
    viewMode,
    innerSize,
    parentSize,
    coversSpanWidth,
    tracePosition,
    traceStyle,
    optionMultiSelectMode,
    selectedOptionIds,
    selectedResourceKey,
    actionStatus,
    setSelectedResourceKey,
    runLiveEndpointAction,
    onSelectMadre,
    onToggleOption,
    onSelectSection,
    onCycleSectionStatus,
    onTriggerUpload,
    onOpenLightbox,
  ]);

  const handleHoverEnter = useCallback((id: string) => {
    setHoveredNodeId((prev) => (prev === id ? prev : id));
  }, []);

  const handleHoverLeave = useCallback((id: string) => {
    setHoveredNodeId((prev) => (prev === id ? null : prev));
  }, []);

  // Bidirectional hover highlight (matching Classico, zero-flicker):
  // BOTH nodes AND edges stay 100% referentially stable in <ReactFlow>,
  // while CoverSpatialNode, ResourceLogoNode, and CircuitTraceEdge read DiagramHoverContext!
  const connectedNodeIds = useMemo(() => {
    if (!hoveredNodeId) return EMPTY_HOVER_SET;
    const connectedNodes = new Set<string>([hoveredNodeId]);
    for (const edge of edges) {
      if (edge.source === hoveredNodeId || edge.target === hoveredNodeId) {
        connectedNodes.add(edge.source);
        connectedNodes.add(edge.target);
      }
    }
    return connectedNodes;
  }, [edges, hoveredNodeId]);

  const hoverContextValue = useMemo<DiagramHoverContextValue>(
    () => ({
      hoveredNodeId,
      connectedNodeIds,
      onHoverEnter: handleHoverEnter,
      onHoverLeave: handleHoverLeave,
    }),
    [hoveredNodeId, connectedNodeIds, handleHoverEnter, handleHoverLeave]
  );

  const fitTrigger = `${viewMode}:${innerSize}:${parentSize}:${coversSpanWidth}:${site.id}:${section?.id || 'root'}:${directChildren.length}:${diagramResources.length}:${selectedOptionIds.join(',')}:${selectedResourceKey || ''}`;
  const canvasHeight = hasOpenResourceDetail
    ? Math.max(440, Math.min(1080, Math.round(estimatedHeight + 30)))
    : Math.max(260, Math.min(960, Math.round(estimatedHeight + 22)));

  return (
    <div
      ref={canvasRef}
      className={`ods-free-canvas ${viewMode === 'covers' ? 'is-covers-only' : 'is-split-covers'}`}
      style={{ height: `${canvasHeight}px` }}
      aria-label="Diagramma Copertine e Risorse"
      onMouseLeave={() => setHoveredNodeId(null)}
    >
      <DiagramHoverContext.Provider value={hoverContextValue}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={UNIFIED_NODE_TYPES}
          edgeTypes={UNIFIED_EDGE_TYPES}
          fitView
          fitViewOptions={{ padding: 0.03 }}
          minZoom={0.28}
          maxZoom={1.7}
          zoomOnScroll={false}
          zoomOnPinch={false}
          zoomOnDoubleClick={false}
          panOnScroll={false}
          panOnDrag={false}
          preventScrolling={false}
          nodesDraggable
          nodesConnectable={false}
          elementsSelectable
          proOptions={{ hideAttribution: true }}
        >
          <Controls showInteractive={false} className="ods-rf-controls" />
          <FitOnChange triggerKey={fitTrigger} containerRef={canvasRef} />
        </ReactFlow>
      </DiagramHoverContext.Provider>
    </div>
  );
};

/* ==========================================================================
   MAIN EXPORT — OrbitDiagramStudio (Zero Container Box, Free Over Background)
   ========================================================================== */

export const OrbitDiagramStudio: React.FC<OrbitDiagramStudioProps> = (props) => {
  return (
    <div className="ods-free-root">
      <ReactFlowProvider>
        <UnifiedDiagramInner {...props} />
      </ReactFlowProvider>
    </div>
  );
};

/* ==========================================================================
   BUILDER-CONNECTED BLUEPRINT OPTION CARDS
   - USATO PER & COMANDI PRONTI: Warm Alabaster / Porcelain tactile style (Image 2-5)
   - TASKS, NOTE, FUNZIONAMENTO, RISORSE & REPO, AI / MCP: Dark Neon Tutto style (Image 1)
   All cards are 100% operational (inline +, check tasks, copy, edit & delete persisted live).
   ========================================================================== */

export interface OrbitBlueprintOptionCardsProps {
  site: TradingVaultSite;
  section?: TradingSectionItem | null;
  layout: OverviewBuilderLayout | null;
  optionMultiSelectMode?: boolean;
  selectedOptionIds?: string[];
  selectedResourceKey?: string | null;
  onSelectResourceKey?: (key: string | null) => void;
  getCardStyle: (cardId: BuilderCardId) => React.CSSProperties | undefined;
  getListCols: (cardId: BuilderCardId) => number;
  onMutateSite?: (updater: (site: TradingVaultSite) => TradingVaultSite, msg?: string) => void;
}

interface ReadyCommandEntry {
  id: string;
  howToId: string;
  stepId?: string;
  title: string;
  command: string;
  isSuggested?: boolean;
}

export const OrbitBlueprintOptionCards: React.FC<OrbitBlueprintOptionCardsProps> = ({
  site,
  section = null,
  layout,
  optionMultiSelectMode = false,
  selectedOptionIds = [],
  selectedResourceKey = null,
  onSelectResourceKey,
  getCardStyle,
  getListCols,
  onMutateSite,
}) => {
  const [activeInspector, setActiveInspector] = useState<OptionInspectorPayload | null>(null);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const [addingCard, setAddingCard] = useState<BlueprintOptionCardKey | null>(null);
  const [draftPrimary, setDraftPrimary] = useState('');
  const [draftSecondary, setDraftSecondary] = useState('');
  const [draftMeta, setDraftMeta] = useState('');
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editFieldA, setEditFieldA] = useState('');
  const [editFieldB, setEditFieldB] = useState('');

  const handleCopyCommand = useCallback((cmd: string) => {
    void navigator.clipboard?.writeText(cmd);
    setCopiedCmd(cmd);
    window.setTimeout(() => setCopiedCmd((prev) => (prev === cmd ? null : prev)), 1500);
  }, []);

  const openInlineAdd = (key: BlueprintOptionCardKey) => {
    setAddingCard((prev) => (prev === key ? null : key));
    setDraftPrimary('');
    setDraftSecondary('');
    setDraftMeta('');
  };

  const optionData = useMemo(
    () => computeScopeOptionData(site, section, optionMultiSelectMode, selectedOptionIds),
    [site, section, optionMultiSelectMode, selectedOptionIds]
  );

  // Resolve the currently clicked resource icon from the diagram (if any)
  const selectedResource = useMemo(() => {
    if (!selectedResourceKey) return null;
    const fromScope = optionData.resources.find((r) => normalizeResKey(r) === selectedResourceKey);
    if (fromScope) return fromScope;
    const allPool: TradingCompanionSite[] = [
      ...(site.companions || []),
      ...(site.sections || []).flatMap((s) => collectDirectResources(s)),
    ];
    return allPool.find((r) => normalizeResKey(r) === selectedResourceKey) || null;
  }, [selectedResourceKey, optionData.resources, site.companions, site.sections]);

  // Match helper shared by USATO PER and COMANDI PRONTI when a resource icon is clicked
  const matchesSelectedResource = useCallback(
    (haystack: string, linkedResKey?: string | null) => {
      if (!selectedResource) return true;
      if (linkedResKey && selectedResourceKey && linkedResKey === selectedResourceKey) return true;
      const hay = haystack.toLowerCase();
      const nameLower = (selectedResource.name || '').toLowerCase();
      const resToken = nameLower.split(/[·(/]/)[0].trim();
      const urlNeedle = (selectedResource.url || '')
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/\/$/, '');
      return Boolean(
        (urlNeedle && hay.includes(urlNeedle)) ||
          (nameLower.length >= 4 && hay.includes(nameLower)) ||
          (resToken.length >= 4 && hay.includes(resToken))
      );
    },
    [selectedResource, selectedResourceKey]
  );

  // Flatten all copyable commands from howTos (filtered live when a resource icon is clicked!)
  const readyCommands = useMemo<ReadyCommandEntry[]>(() => {
    const out: ReadyCommandEntry[] = [];
    const seen = new Set<string>();
    const sourceHowTos = selectedResource
      ? optionData.howTos.filter((h) => {
          const hay = `${h.title} ${h.detail || ''} ${h.command || ''} ${(h.steps || [])
            .map((st) => `${st.text} ${st.command || ''}`)
            .join(' ')}`;
          return matchesSelectedResource(hay, h.linkedResourceKey);
        })
      : optionData.howTos;

    for (const h of sourceHowTos) {
      let pushedAny = false;
      const mainCmd = (h.command || '').trim();
      if (mainCmd && !seen.has(mainCmd)) {
        seen.add(mainCmd);
        out.push({ id: `${h.id}::main`, howToId: h.id, title: h.title, command: mainCmd });
        pushedAny = true;
      }
      for (const st of h.steps || []) {
        const sc = (st.command || '').trim();
        if (sc && !seen.has(sc)) {
          seen.add(sc);
          out.push({
            id: `${h.id}::${st.id}`,
            howToId: h.id,
            stepId: st.id,
            title: st.text || h.title,
            command: sc,
          });
          pushedAny = true;
        }
      }
      if (!pushedAny && (h.detail || h.title)) {
        const fallbackText = (h.detail || h.title).trim();
        if (fallbackText && !seen.has(fallbackText)) {
          seen.add(fallbackText);
          out.push({ id: `${h.id}::body`, howToId: h.id, title: h.title, command: fallbackText });
        }
      }
    }

    // When a specific resource icon is selected, mirror Image 3's ready fallback prompts if < 3 commands
    if (selectedResource) {
      const cleanUrl = (selectedResource.url || '').trim();
      const pushSuggested = (idSuffix: string, title: string, command: string) => {
        const c = command.trim();
        if (!c || seen.has(c)) return;
        seen.add(c);
        out.push({
          id: `suggested::${selectedResourceKey}::${idSuffix}`,
          howToId: '',
          title,
          command: c,
          isSuggested: true,
        });
      };
      const targetLabel = section ? `${site.name} (${section.title})` : site.name;
      if (out.length < 3) {
        pushSuggested(
          'use',
          'Usa questa risorsa in chat',
          `Usa ${selectedResource.name}${cleanUrl ? ` (${cleanUrl})` : ''} su ${targetLabel} e proponi l'azione migliore`
        );
      }
      if (out.length < 3) {
        pushSuggested(
          'check',
          'Verifica stato e integrazione',
          `Analizza ${selectedResource.name}${cleanUrl ? ` (${cleanUrl})` : ''} e dimmi cosa è già attivo e cosa conviene usare ora su ${site.name}`
        );
      }
      if (out.length < 3 && /github\.com\//i.test(cleanUrl)) {
        pushSuggested('clone', 'Clona repository in locale', `git clone ${cleanUrl}`);
      } else if (out.length < 3 && cleanUrl) {
        pushSuggested('url', 'Endpoint / URL diretto', cleanUrl);
      }
    }

    return out;
  }, [optionData.howTos, selectedResource, selectedResourceKey, matchesSelectedResource, section, site.name]);

  // Build USATO PER items (filtered live to the selected resource like Image 3 when clicked!)
  const usageEntries = useMemo(() => {
    if (selectedResource) {
      const cleanUrl = (selectedResource.url || '').trim();
      const safeUrl = cleanUrl
        ? /^https?:\/\//i.test(cleanUrl)
          ? cleanUrl
          : `https://${cleanUrl}`
        : undefined;
      const entries: Array<{
        id: string;
        resourceId?: string;
        title: string;
        description: string;
        kind: string;
        status: string;
        url?: string;
      }> = [];
      const seen = new Set<string>();
      const pushEntry = (id: string, title: string, description: string, url?: string, resId?: string) => {
        const txt = description.trim();
        if (!txt) return;
        const k = txt.toLowerCase();
        if (seen.has(k)) return;
        seen.add(k);
        entries.push({
          id,
          resourceId: resId,
          title,
          description: txt,
          kind: getKindBadge(selectedResource),
          status: selectedResource.status || 'IN USO',
          url,
        });
      };

      const resDesc = (selectedResource.description || '').trim();
      if (resDesc) {
        pushEntry(`${selectedResource.id || selectedResource.name}::desc`, 'USATO PER', resDesc, safeUrl, selectedResource.id);
      }
      for (const w of optionData.workings) {
        if (entries.length >= 3) break;
        const srcTxt = (w.sources || []).map((s) => `${s.name || ''} ${s.url || ''}`).join(' ');
        if (matchesSelectedResource(`${w.title} ${w.detail || ''} ${srcTxt}`)) {
          pushEntry(
            `${w.id}::w`,
            entries.length === 0 ? 'USATO PER' : 'COME È STATO USATO',
            w.detail?.trim() ? `${w.title}: ${w.detail.trim()}` : w.title,
            entries.length === 0 ? safeUrl : undefined
          );
        }
      }
      for (const h of optionData.howTos) {
        if (entries.length >= 3) break;
        const hay = `${h.title} ${h.detail || ''} ${h.command || ''}`;
        if (!matchesSelectedResource(hay, h.linkedResourceKey)) continue;
        if (h.steps && h.steps.length > 0) {
          for (const st of h.steps) {
            if (entries.length >= 3) break;
            pushEntry(
              `${h.id}::${st.id}`,
              entries.length === 0 ? 'USATO PER' : 'DETTAGLIO USO',
              st.text,
              entries.length === 0 ? safeUrl : undefined
            );
          }
        } else if (h.detail?.trim() || h.title?.trim()) {
          pushEntry(
            `${h.id}::h`,
            entries.length === 0 ? 'USATO PER' : 'DETTAGLIO USO',
            h.detail?.trim() || h.title,
            entries.length === 0 ? safeUrl : undefined
          );
        }
      }
      if (entries.length === 0) {
        pushEntry(
          `${selectedResource.id || selectedResource.name}::fallback`,
          'USATO PER',
          `Utilizzato in ${section ? section.title : site.name} (${getKindBadge(selectedResource)}).`,
          safeUrl,
          selectedResource.id
        );
      }
      return entries;
    }

    const list: Array<{
      id: string;
      resourceId?: string;
      title: string;
      description: string;
      kind: string;
      status: string;
      url?: string;
    }> = [];
    for (const r of optionData.resources) {
      const safeUrl = (r.url || '').trim()
        ? /^https?:\/\//i.test(r.url.trim())
          ? r.url.trim()
          : `https://${r.url.trim()}`
        : undefined;
      list.push({
        id: r.id || r.name,
        resourceId: r.id,
        title: r.name,
        description:
          (r.description || '').trim() ||
          `Collegato a ${section ? section.title : site.name} (${getKindBadge(r)}).`,
        kind: getKindBadge(r),
        status: r.status || 'IN USO',
        url: safeUrl,
      });
    }
    return list;
  }, [selectedResource, optionData.resources, optionData.workings, optionData.howTos, matchesSelectedResource, section, site.name]);

  const scopeTitle = section ? section.title : site.name;
  const hiddenSet = new Set(layout?.hidden || []);

  // ── Live Mutations (persist via updateActiveSite) ────────────────────────
  const handleToggleTask = (taskId: string) => {
    if (!onMutateSite) return;
    onMutateSite((prev) => {
      const flip = (items?: TradingChecklistItem[]) =>
        (items || []).map((t) => (t.id === taskId ? { ...t, done: !t.done } : t));
      return {
        ...prev,
        generalTasks: flip(prev.generalTasks),
        checklist: flip(prev.checklist),
        sections: (prev.sections || []).map((s) => ({
          ...s,
          tasks: flip(s.tasks),
        })),
      };
    }, 'Task aggiornato');
  };

  const handleDeleteTask = (taskId: string) => {
    if (!onMutateSite) return;
    onMutateSite((prev) => {
      const drop = (items?: TradingChecklistItem[]) => (items || []).filter((t) => t.id !== taskId);
      return {
        ...prev,
        generalTasks: drop(prev.generalTasks),
        checklist: drop(prev.checklist),
        sections: (prev.sections || []).map((s) => ({ ...s, tasks: drop(s.tasks) })),
      };
    }, 'Task eliminato');
  };

  const handleUpdateTask = (taskId: string, nextText: string, nextTag?: string) => {
    const clean = nextText.trim();
    if (!onMutateSite || !clean) return;
    onMutateSite((prev) => {
      const patch = (items?: TradingChecklistItem[]) =>
        (items || []).map((t) =>
          t.id === taskId ? { ...t, text: clean, tag: nextTag?.trim() || undefined } : t
        );
      return {
        ...prev,
        generalTasks: patch(prev.generalTasks),
        checklist: patch(prev.checklist),
        sections: (prev.sections || []).map((s) => ({ ...s, tasks: patch(s.tasks) })),
      };
    }, 'Task modificato');
    setEditingItemId(null);
  };

  const handleDeleteNote = (noteId: string) => {
    if (!onMutateSite) return;
    onMutateSite(
      (prev) => ({ ...prev, notes: (prev.notes || []).filter((n) => n.id !== noteId) }),
      'Nota eliminata'
    );
  };

  const handleUpdateNote = (noteId: string, nextText: string, nextTag?: string) => {
    const clean = nextText.trim();
    if (!onMutateSite || !clean) return;
    onMutateSite(
      (prev) => ({
        ...prev,
        notes: (prev.notes || []).map((n) =>
          n.id === noteId ? { ...n, text: clean, tag: nextTag?.trim() || undefined } : n
        ),
      }),
      'Nota aggiornata'
    );
    setEditingItemId(null);
  };

  const handleDeleteCommand = (entry: ReadyCommandEntry) => {
    if (!onMutateSite) return;
    onMutateSite((prev) => {
      const patchHowTos = (list?: TradingSectionHowToItem[]) =>
        (list || [])
          .map((h) => {
            if (h.id !== entry.howToId) return h;
            if (entry.stepId) {
              return { ...h, steps: (h.steps || []).filter((st) => st.id !== entry.stepId) };
            }
            if ((h.steps || []).length > 0) {
              return { ...h, command: undefined };
            }
            return null;
          })
          .filter((item): item is TradingSectionHowToItem => Boolean(item));
      return {
        ...prev,
        overviewHowTos: patchHowTos(prev.overviewHowTos),
        sections: (prev.sections || []).map((s) => ({ ...s, howTos: patchHowTos(s.howTos) })),
      };
    }, 'Comando eliminato');
  };

  const handleUpdateCommand = (entry: ReadyCommandEntry, nextTitle: string, nextCmd: string) => {
    const cleanCmd = nextCmd.trim();
    if (!onMutateSite || !cleanCmd) return;
    const cleanTitle = nextTitle.trim() || entry.title;
    onMutateSite((prev) => {
      const patchHowTos = (list?: TradingSectionHowToItem[]) =>
        (list || []).map((h) => {
          if (h.id !== entry.howToId) return h;
          if (entry.stepId) {
            return {
              ...h,
              steps: (h.steps || []).map((st) =>
                st.id === entry.stepId ? { ...st, text: cleanTitle, command: cleanCmd } : st
              ),
            };
          }
          return { ...h, title: cleanTitle, command: cleanCmd };
        });
      return {
        ...prev,
        overviewHowTos: patchHowTos(prev.overviewHowTos),
        sections: (prev.sections || []).map((s) => ({ ...s, howTos: patchHowTos(s.howTos) })),
      };
    }, 'Comando aggiornato');
    setEditingItemId(null);
  };

  const handleDeleteResource = (resId?: string, resName?: string) => {
    if (!onMutateSite) return;
    onMutateSite((prev) => {
      const keep = (r: TradingCompanionSite) =>
        resId ? r.id !== resId : r.name !== resName;
      return {
        ...prev,
        companions: (prev.companions || []).filter(keep),
        sections: (prev.sections || []).map((s) => ({
          ...s,
          websites: (s.websites || []).filter(keep),
        })),
      };
    }, 'Risorsa rimossa');
  };

  const handleUpdateResource = (resId: string, nextName: string, nextDesc: string) => {
    const cleanName = nextName.trim();
    if (!onMutateSite || !cleanName) return;
    onMutateSite((prev) => {
      const patch = (list?: TradingCompanionSite[]) =>
        (list || []).map((r) =>
          r.id === resId ? { ...r, name: cleanName, description: nextDesc.trim() } : r
        );
      return {
        ...prev,
        companions: patch(prev.companions),
        sections: (prev.sections || []).map((s) => ({ ...s, websites: patch(s.websites) })),
      };
    }, 'Risorsa aggiornata');
    setEditingItemId(null);
  };

  const handleDeleteWorking = (workId: string) => {
    if (!onMutateSite) return;
    onMutateSite((prev) => {
      const dropW = (w?: TradingVaultSite['workings']) =>
        w ? { ...w, items: (w.items || []).filter((it) => it.id !== workId) } : w;
      return {
        ...prev,
        workings: dropW(prev.workings),
        sections: (prev.sections || []).map((s) => ({ ...s, workings: dropW(s.workings) })),
      };
    }, 'Blocco funzionamento eliminato');
  };

  const handleUpdateWorking = (workId: string, nextTitle: string, nextDetail: string) => {
    const clean = nextTitle.trim();
    if (!onMutateSite || !clean) return;
    onMutateSite((prev) => {
      const patchW = (w?: TradingVaultSite['workings']) =>
        w
          ? {
              ...w,
              items: (w.items || []).map((it) =>
                it.id === workId ? { ...it, title: clean, detail: nextDetail.trim() } : it
              ),
            }
          : w;
      return {
        ...prev,
        workings: patchW(prev.workings),
        sections: (prev.sections || []).map((s) => ({ ...s, workings: patchW(s.workings) })),
      };
    }, 'Funzionamento aggiornato');
    setEditingItemId(null);
  };

  const handleSubmitInlineAdd = (cardKey: BlueprintOptionCardKey, e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!onMutateSite) return;
    const p = draftPrimary.trim();
    const s = draftSecondary.trim();
    const m = draftMeta.trim();
    if (!p) return;
    const uid = `${cardKey}-${Date.now().toString(36)}`;

    if (cardKey === 'tasks') {
      const newTask: TradingChecklistItem = { id: uid, text: p, tag: s || undefined, done: false };
      onMutateSite((prev) => {
        if (section) {
          return {
            ...prev,
            sections: (prev.sections || []).map((sec) =>
              sec.id === section.id ? { ...sec, tasks: [...(sec.tasks || []), newTask] } : sec
            ),
          };
        }
        return { ...prev, generalTasks: [...(prev.generalTasks || []), newTask] };
      }, 'Task aggiunto');
    } else if (cardKey === 'notes') {
      const newNote: TradingNoteItem = {
        id: uid,
        text: p,
        tag: s || undefined,
        dateLabel: new Date().toLocaleDateString('it-IT', { day: '2-digit', month: 'short' }),
        sectionId: section?.id,
      };
      onMutateSite((prev) => ({ ...prev, notes: [newNote, ...(prev.notes || [])] }), 'Nota aggiunta');
    } else if (cardKey === 'howto') {
      const newHowTo: TradingSectionHowToItem = {
        id: uid,
        title: s ? p : p.slice(0, 46),
        command: s || p,
        steps: [],
        linkedResourceKey: selectedResourceKey || undefined,
      };
      onMutateSite((prev) => {
        if (section) {
          return {
            ...prev,
            sections: (prev.sections || []).map((sec) =>
              sec.id === section.id ? { ...sec, howTos: [newHowTo, ...(sec.howTos || [])] } : sec
            ),
          };
        }
        return { ...prev, overviewHowTos: [newHowTo, ...(prev.overviewHowTos || [])] };
      }, 'Comando pronto salvato');
    } else if (cardKey === 'usato-per' || cardKey === 'resources') {
      const rawUrl = cardKey === 'usato-per' ? m : s;
      const desc = cardKey === 'usato-per' ? s : m;
      const inferredKind = /github\.com/i.test(rawUrl)
        ? 'repo'
        : /mcp/i.test(`${p} ${rawUrl}`)
        ? 'mcp'
        : /skill/i.test(p)
        ? 'skill'
        : 'sito';
      const newRes: TradingCompanionSite = {
        id: uid,
        name: p,
        url: rawUrl || '',
        badge: p.slice(0, 2).toUpperCase(),
        color: inferredKind === 'mcp' ? '#38bdf8' : inferredKind === 'repo' ? '#a3e635' : '#f59e0b',
        status: 'IN USO',
        kind: inferredKind,
        description: desc || undefined,
        linkedSectionIds: section ? [section.id] : undefined,
      };
      onMutateSite((prev) => {
        if (section) {
          return {
            ...prev,
            sections: (prev.sections || []).map((sec) =>
              sec.id === section.id ? { ...sec, websites: [...(sec.websites || []), newRes] } : sec
            ),
          };
        }
        return { ...prev, companions: [...(prev.companions || []), newRes] };
      }, cardKey === 'usato-per' ? 'Uso salvato' : 'Risorsa aggiunta');
    } else if (cardKey === 'funzionamento') {
      const newWork: TradingWorkingsItem = {
        id: uid,
        title: p,
        detail: s || undefined,
        sources: [],
      };
      onMutateSite((prev) => {
        const appendW = (w?: TradingVaultSite['workings']) => ({
          summary: w?.summary || '',
          sources: w?.sources || [],
          items: [...getWorkingsItems(w), newWork],
        });
        if (section) {
          return {
            ...prev,
            sections: (prev.sections || []).map((sec) =>
              sec.id === section.id ? { ...sec, workings: appendW(sec.workings) } : sec
            ),
          };
        }
        return { ...prev, workings: appendW(prev.workings) };
      }, 'Funzionamento aggiunto');
    } else if (cardKey === 'ai-mcp') {
      onMutateSite((prev) => {
        if (!prev.aiBridge) return prev;
        return {
          ...prev,
          aiBridge: {
            ...prev.aiBridge,
            commands: [
              ...prev.aiBridge.commands,
              { id: uid, title: p, toolName: m || 'mcp', promptTemplate: s || p, detail: '', costLabel: 'Locale' },
            ],
          },
        };
      }, 'Comando AI / MCP aggiunto');
    }

    setDraftPrimary('');
    setDraftSecondary('');
    setDraftMeta('');
    setAddingCard(null);
  };

  const cards = useMemo(() => {
    const { tasks, notes, resources, workings } = optionData;
    const tasksDone = tasks.filter((t) => t.done).length;
    const list: Array<{
      cardKey: BlueprintOptionCardKey;
      title: string;
      accent: string;
      countLabel: string;
      totalCount: number;
      summaryLine: string;
      rows: BlueprintOptionRow[];
    }> = [
      {
        cardKey: 'usato-per',
        title: 'USATO PER',
        accent: '#f59e0b',
        countLabel: `${usageEntries.length}`,
        totalCount: usageEntries.length,
        summaryLine: `${usageEntries.length} risorse in uso`,
        rows: [],
      },
      {
        cardKey: 'howto',
        title: 'COMANDI PRONTI',
        accent: '#38bdf8',
        countLabel: `${readyCommands.length}`,
        totalCount: readyCommands.length,
        summaryLine: `${readyCommands.length} comandi copiabili in chat`,
        rows: [],
      },
      {
        cardKey: 'tasks',
        title: 'TASKS',
        accent: '#06b6d4',
        countLabel: `${tasksDone}/${tasks.length}`,
        totalCount: tasks.length,
        summaryLine: `${tasksDone} completate su ${tasks.length} tasks`,
        rows: tasks.map((t) => ({
          id: t.id,
          label: t.text,
          meta: t.tag || undefined,
          done: t.done,
        })),
      },
      {
        cardKey: 'notes',
        title: 'NOTE',
        accent: '#f59e0b',
        countLabel: `${notes.length}`,
        totalCount: notes.length,
        summaryLine: `${notes.length} note e promemoria`,
        rows: notes.map((n) => ({
          id: n.id,
          label: n.text.replace(/\s+/g, ' '),
          meta: n.tag || n.dateLabel || undefined,
        })),
      },
      {
        cardKey: 'resources',
        title: 'RISORSE & REPO',
        accent: '#f43f5e',
        countLabel: `${resources.length}`,
        totalCount: resources.length,
        summaryLine: `${resources.length} repo, siti, MCP e skill`,
        rows: resources.map((r, i) => ({
          id: `${r.id || r.name}-${i}`,
          label: r.name,
          meta: getKindBadge(r),
          href: r.url
            ? /^https?:\/\//i.test(r.url)
              ? r.url
              : `https://${r.url}`
            : undefined,
        })),
      },
      {
        cardKey: 'funzionamento',
        title: 'FUNZIONAMENTO',
        accent: '#10b981',
        countLabel: `${workings.length}`,
        totalCount: workings.length,
        summaryLine: `${workings.length} blocchi di flusso e sorgenti`,
        rows: workings.map((w) => ({
          id: w.id,
          label: w.title || w.detail || 'Workflow',
          meta: w.sources?.length ? `${w.sources.length} fonti` : undefined,
        })),
      },
    ];

    if (!section && site.aiBridge) {
      list.push({
        cardKey: 'ai-mcp',
        title: 'AI / MCP',
        accent: '#38bdf8',
        countLabel: `${site.aiBridge.commands.length}`,
        totalCount: site.aiBridge.commands.length,
        summaryLine: `${site.aiBridge.commands.length} comandi · ${site.aiBridge.rules.length} regole`,
        rows: site.aiBridge.commands.map((c) => ({
          id: c.id,
          label: c.title,
          meta: c.toolName,
        })),
      });
    }

    return list;
  }, [optionData, readyCommands.length, usageEntries.length, section, site.aiBridge]);

  const renderCardIcon = (cardKey: BlueprintOptionCardKey) => {
    if (cardKey === 'tasks') return <CheckCircle2 size={16} />;
    if (cardKey === 'notes') return <StickyNote size={16} />;
    if (cardKey === 'howto') return <BookOpen size={16} />;
    if (cardKey === 'resources') return <Link2 size={16} />;
    if (cardKey === 'ai-mcp') return <Cpu size={16} />;
    return <Workflow size={16} />;
  };

  const renderInlineAddForm = (cardKey: BlueprintOptionCardKey, isPorcelain = false) => {
    if (addingCard !== cardKey) return null;
    const pPlaceholder =
      cardKey === 'tasks'
        ? 'Nuovo task...'
        : cardKey === 'notes'
        ? 'Nuova nota...'
        : cardKey === 'howto'
        ? 'Titolo comando (es. Vela Markup BTC 1H)...'
        : cardKey === 'usato-per'
        ? 'Nome risorsa / tool...'
        : cardKey === 'resources'
        ? 'Nome repo / sito / MCP...'
        : cardKey === 'ai-mcp'
        ? 'Titolo comando AI / MCP...'
        : 'Titolo blocco funzionamento...';
    const sPlaceholder =
      cardKey === 'tasks' || cardKey === 'notes'
        ? 'Tag (opzionale)'
        : cardKey === 'howto'
        ? 'Testo comando pronto da copiare in chat...'
        : cardKey === 'usato-per'
        ? 'Come viene usato in questo progetto...'
        : cardKey === 'resources'
        ? 'https://... (opzionale)'
        : cardKey === 'ai-mcp'
        ? 'Prompt o comando da copiare...'
        : 'Dettaglio workflow (opzionale)';

    return (
      <form
        className={`ods-inline-add-form ${isPorcelain ? 'is-porcelain' : ''}`}
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => handleSubmitInlineAdd(cardKey, e)}
      >
        <input
          type="text"
          value={draftPrimary}
          onChange={(e) => setDraftPrimary(e.target.value)}
          placeholder={pPlaceholder}
          autoFocus
        />
        <input
          type="text"
          value={draftSecondary}
          onChange={(e) => setDraftSecondary(e.target.value)}
          placeholder={sPlaceholder}
        />
        {cardKey === 'usato-per' && (
          <input
            type="text"
            value={draftMeta}
            onChange={(e) => setDraftMeta(e.target.value)}
            placeholder="URL diretto (opzionale)"
          />
        )}
        <div className="ods-inline-add-actions">
          <button type="submit" className="ods-inline-save-btn">
            <Check size={12} /> Salva
          </button>
          <button
            type="button"
            className="ods-inline-cancel-btn"
            onClick={() => setAddingCard(null)}
          >
            Annulla
          </button>
        </div>
      </form>
    );
  };

  return (
    <>
      {cards.map((cat) => {
        if (hiddenSet.has(cat.cardKey)) return null;
        const listCols = getListCols(cat.cardKey);
        const builderStyle = getCardStyle(cat.cardKey);

        // ── PORCELAIN CARD 01: USATO PER (Image 2 & 3 warm alabaster style) ──
        if (cat.cardKey === 'usato-per') {
          const previewUsage = usageEntries.slice(0, listCols >= 2 ? 8 : 5);
          return (
            <section
              key={cat.cardKey}
              data-builder-card={cat.cardKey}
              data-blueprint-card="true"
              data-list-cols={listCols > 1 ? String(listCols) : undefined}
              className={`ods-porcelain-opt-card is-usage ${usageEntries.length === 0 ? 'is-empty' : ''} ${
                selectedResource ? 'is-resource-filtered' : ''
              }`}
              style={{ ...builderStyle, '--rd-accent': '#f59e0b' } as React.CSSProperties}
              onClick={() =>
                setActiveInspector({
                  cardKey: cat.cardKey,
                  title: selectedResource ? `USATO PER · ${selectedResource.name}` : cat.title,
                  accent: cat.accent,
                  countLabel: cat.countLabel,
                })
              }
            >
              <div className="ods-rdetail-head">
                <span className="ods-rdetail-stamp" aria-hidden="true">01</span>
                <div className="ods-rdetail-head-text">
                  <span className="ods-rdetail-kicker">
                    {selectedResource
                      ? `${getKindBadge(selectedResource)} · ${selectedResource.name.toUpperCase()}`
                      : "STATO D'USO · RISORSE"}
                  </span>
                  <strong className="ods-rdetail-title">USATO PER</strong>
                </div>
                <span className="ods-rdetail-status">
                  {selectedResource?.status || 'IN USO'}
                </span>
                {onMutateSite && (
                  <button
                    type="button"
                    className="ods-porcelain-add-btn"
                    title="Aggiungi utilizzo risorsa"
                    aria-label="Aggiungi utilizzo risorsa"
                    onClick={(e) => {
                      e.stopPropagation();
                      openInlineAdd('usato-per');
                    }}
                  >
                    <Plus size={13} />
                  </button>
                )}
                {selectedResource && onSelectResourceKey && (
                  <button
                    type="button"
                    className="ods-rdetail-close"
                    title="Mostra tutte le risorse"
                    aria-label="Deseleziona risorsa"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectResourceKey(null);
                    }}
                  >
                    <X size={12} />
                  </button>
                )}
              </div>

              <div className="ods-rdetail-body">
                {renderInlineAddForm('usato-per', true)}
                {previewUsage.length === 0 ? (
                  <p className="ods-porcelain-empty">
                    Nessuna risorsa collegata. Premi + per aggiungere dove e come la usi.
                  </p>
                ) : (
                  <ol className="ods-rdetail-steps ods-porcelain-grid">
                    {previewUsage.map((item, idx) => (
                      <li key={item.id}>
                        <span className="ods-rdetail-step-num">{idx + 1}.</span>
                        <div className="ods-rdetail-step-body">
                          <strong>{item.title}:</strong> {item.description}
                          {item.url && (
                            <div
                              className="ods-rdetail-url-row ods-porcelain-url-inline"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <a
                                href={item.url}
                                target="_blank"
                                rel="noreferrer"
                                className="ods-rdetail-url-pill"
                                title={item.url}
                              >
                                <Link2 size={11} />
                                <span>{item.url.replace(/^https?:\/\//i, '')}</span>
                                <ExternalLink size={10} />
                              </a>
                              <button
                                type="button"
                                className={`ods-rdetail-mini-copy ${copiedCmd === item.url ? 'is-copied' : ''}`}
                                title="Copia URL"
                                aria-label={`Copia URL di ${item.title}`}
                                onClick={() => handleCopyCommand(item.url!)}
                              >
                                {copiedCmd === item.url ? <Check size={11} /> : <Copy size={11} />}
                              </button>
                            </div>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
                {usageEntries.length > previewUsage.length && (
                  <div className="ods-porcelain-more">+{usageEntries.length - previewUsage.length} altri →</div>
                )}
              </div>

              <div className="ods-porcelain-foot">
                <span>{scopeTitle} · {usageEntries.length}</span>
                <span className="ods-porcelain-open">Apri <Maximize2 size={11} /></span>
              </div>
            </section>
          );
        }

        // ── PORCELAIN CARD 02: COMANDI PRONTI (Images 2, 3, 4, 5 exact look) ─
        if (cat.cardKey === 'howto') {
          const previewCmds = readyCommands.slice(0, listCols >= 2 ? 12 : 6);
          return (
            <section
              key={cat.cardKey}
              data-builder-card={cat.cardKey}
              data-blueprint-card="true"
              data-list-cols={listCols > 1 ? String(listCols) : undefined}
              className={`ods-porcelain-opt-card is-commands ${readyCommands.length === 0 ? 'is-empty' : ''} ${
                selectedResource ? 'is-resource-filtered' : ''
              }`}
              style={{ ...builderStyle, '--rd-accent': '#38bdf8' } as React.CSSProperties}
              onClick={() =>
                setActiveInspector({
                  cardKey: cat.cardKey,
                  title: selectedResource ? `COMANDI · ${selectedResource.name}` : cat.title,
                  accent: cat.accent,
                  countLabel: cat.countLabel,
                })
              }
            >
              <div className="ods-rdetail-head">
                <span className="ods-rdetail-stamp" aria-hidden="true">02</span>
                <div className="ods-rdetail-head-text">
                  <span className="ods-rdetail-kicker">
                    {selectedResource
                      ? `${selectedResource.name.toUpperCase()} · COPIA IN CHAT`
                      : 'CLICCA PER COPIARE IN CHAT'}
                  </span>
                  <strong className="ods-rdetail-title">COMANDI PRONTI</strong>
                </div>
                <span className="ods-rdetail-status">{readyCommands.length}</span>
                {onMutateSite && (
                  <button
                    type="button"
                    className="ods-porcelain-add-btn"
                    title="Aggiungi comando pronto"
                    aria-label="Aggiungi comando pronto"
                    onClick={(e) => {
                      e.stopPropagation();
                      openInlineAdd('howto');
                    }}
                  >
                    <Plus size={13} />
                  </button>
                )}
                {selectedResource && onSelectResourceKey && (
                  <button
                    type="button"
                    className="ods-rdetail-close"
                    title="Mostra tutti i comandi"
                    aria-label="Deseleziona risorsa"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectResourceKey(null);
                    }}
                  >
                    <X size={12} />
                  </button>
                )}
              </div>

              <div className="ods-rdetail-body">
                {renderInlineAddForm('howto', true)}
                {previewCmds.length === 0 ? (
                  <p className="ods-porcelain-empty">
                    Nessun comando pronto. Premi + per crearne uno da copiare in chat.
                  </p>
                ) : (
                  <div className="ods-rdetail-cmds ods-porcelain-grid">
                    {previewCmds.map((item) => {
                      const isCopied = copiedCmd === item.command;
                      return (
                        <div key={item.id} className="ods-rdetail-cmd-block">
                          <span className="ods-rdetail-cmd-label">{item.title}</span>
                          <button
                            type="button"
                            className={`ods-rdetail-cmd-box ${isCopied ? 'is-copied' : ''}`}
                            title="Clicca per copiare in chat"
                            aria-label={`Copia comando: ${item.title}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopyCommand(item.command);
                            }}
                          >
                            <code>{item.command}</code>
                            <span className="ods-rdetail-copy-ico">
                              {isCopied ? <Check size={13} /> : <Copy size={13} />}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
                {readyCommands.length > previewCmds.length && (
                  <div className="ods-porcelain-more">+{readyCommands.length - previewCmds.length} altri comandi →</div>
                )}
              </div>

              <div className="ods-porcelain-foot">
                <span>{scopeTitle} · {readyCommands.length}</span>
                <span className="ods-porcelain-open">Apri <Maximize2 size={11} /></span>
              </div>
            </section>
          );
        }

        // ── DARK NEON OPTION CARDS (Exact Image 1 Tutto Style + Live Actions) ─
        const maxPreviewRows = listCols >= 2 ? 12 : 8;
        const previewRows = cat.rows.slice(0, maxPreviewRows);

        return (
          <section
            key={cat.cardKey}
            data-builder-card={cat.cardKey}
            data-blueprint-card="true"
            data-list-cols={listCols > 1 ? String(listCols) : undefined}
            className={`ods-bp-card is-builder-native ${cat.totalCount === 0 ? 'is-empty' : ''}`}
            style={
              {
                ...builderStyle,
                '--bp-accent': cat.accent,
              } as React.CSSProperties
            }
            onClick={() =>
              setActiveInspector({
                cardKey: cat.cardKey,
                title: cat.title,
                accent: cat.accent,
                countLabel: cat.countLabel,
              })
            }
            role="button"
            tabIndex={0}
            aria-label={`Apri ${cat.title} (${cat.countLabel})`}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setActiveInspector({
                  cardKey: cat.cardKey,
                  title: cat.title,
                  accent: cat.accent,
                  countLabel: cat.countLabel,
                });
              }
            }}
          >
            <span className="ods-bp-peg is-top" aria-hidden="true" />
            <span className="ods-bp-peg is-bottom" aria-hidden="true" />
            <span className="ods-bp-peg is-left" aria-hidden="true" />
            <span className="ods-bp-peg is-right" aria-hidden="true" />

            <div className="ods-bp-card-head">
              <div className="ods-bp-card-title-row">
                <span className="ods-bp-icon">{renderCardIcon(cat.cardKey)}</span>
                <span className="ods-bp-title">{cat.title}</span>
              </div>
              <div className="ods-bp-head-actions">
                {onMutateSite && (
                  <button
                    type="button"
                    className="ods-bp-add-btn"
                    title={`Aggiungi in ${cat.title}`}
                    aria-label={`Aggiungi in ${cat.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      openInlineAdd(cat.cardKey);
                    }}
                  >
                    <Plus size={12} />
                  </button>
                )}
                <span className="ods-bp-count-pill">{cat.countLabel}</span>
              </div>
            </div>

            <div className="ods-bp-meta-summary">{cat.summaryLine}</div>

            {renderInlineAddForm(cat.cardKey, false)}

            <div className="ods-bp-table">
              {previewRows.length === 0 ? (
                <div className="ods-bp-empty-row">Nessun elemento in questo scope</div>
              ) : (
                previewRows.map((row) => (
                  <div key={row.id} className="ods-bp-row">
                    {typeof row.done === 'boolean' && (
                      <button
                        type="button"
                        className={`ods-bp-check ods-bp-check-btn ${row.done ? 'is-done' : ''}`}
                        title={row.done ? 'Segna come da fare' : 'Segna come completato'}
                        aria-label={`Cambia stato task: ${row.label}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleTask(row.id);
                        }}
                      >
                        {row.done ? <CheckCircle2 size={14} /> : <Circle size={14} />}
                      </button>
                    )}
                    <span className={`ods-bp-row-label ${row.done ? 'is-done' : ''}`} title={row.label}>
                      {row.label}
                    </span>
                    {row.meta && <span className="ods-bp-row-meta">{row.meta}</span>}
                    {row.href && (
                      <a
                        href={row.href}
                        target="_blank"
                        rel="noreferrer"
                        className="ods-bp-row-link"
                        onClick={(e) => e.stopPropagation()}
                        title="Apri link"
                      >
                        <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                ))
              )}
              {cat.totalCount > previewRows.length && (
                <div className="ods-bp-more-row">+{cat.totalCount - previewRows.length} altri →</div>
              )}
            </div>

            <div className="ods-bp-card-foot">
              <span className="ods-bp-foot-scope">
                {scopeTitle} · {cat.countLabel}
              </span>
              <span className="ods-bp-foot-open" aria-hidden="true">
                Apri <Maximize2 size={12} />
              </span>
            </div>
          </section>
        );
      })}

      {activeInspector && (
        <NativeModalDialog
          className="orb-native-lightbox-dialog ods-inspector-dialog"
          ariaLabel={`${activeInspector.title} — ${scopeTitle}`}
          onClose={() => {
            setActiveInspector(null);
            setEditingItemId(null);
          }}
        >
          <div
            className={`ods-inspector-panel ${
              activeInspector.cardKey === 'howto' || activeInspector.cardKey === 'usato-per'
                ? 'is-porcelain-modal'
                : ''
            }`}
            style={{ '--bp-accent': activeInspector.accent } as React.CSSProperties}
          >
            <div className="ods-inspector-head">
              <div className="ods-inspector-title-row">
                <span className="ods-inspector-badge">{activeInspector.title}</span>
                <strong>{scopeTitle}</strong>
                <span className="ods-bp-count-pill">{activeInspector.countLabel}</span>
              </div>
              <div className="ods-inspector-head-btns">
                {onMutateSite && (
                  <button
                    type="button"
                    className="ods-inspector-add-btn"
                    onClick={() => openInlineAdd(activeInspector.cardKey)}
                  >
                    <Plus size={13} /> Nuovo
                  </button>
                )}
                <button
                  type="button"
                  className="ods-inspector-close"
                  autoFocus
                  onClick={() => {
                    setActiveInspector(null);
                    setEditingItemId(null);
                  }}
                >
                  <X size={14} /> Chiudi
                </button>
              </div>
            </div>

            <div className="ods-inspector-body">
              {renderInlineAddForm(
                activeInspector.cardKey,
                activeInspector.cardKey === 'howto' || activeInspector.cardKey === 'usato-per'
              )}

              {activeInspector.cardKey === 'usato-per' &&
                (usageEntries.length === 0 ? (
                  <p className="ods-inspector-empty">Nessuna risorsa in uso in questo scope.</p>
                ) : (
                  usageEntries.map((item, idx) => (
                    <div key={item.id} className="ods-inspector-item is-block is-porcelain-row">
                      {editingItemId === item.id && item.resourceId ? (
                        <div className="ods-inline-edit-stack">
                          <input
                            type="text"
                            value={editFieldA}
                            onChange={(e) => setEditFieldA(e.target.value)}
                            placeholder="Nome risorsa"
                          />
                          <textarea
                            rows={2}
                            value={editFieldB}
                            onChange={(e) => setEditFieldB(e.target.value)}
                            placeholder="Usato per..."
                          />
                          <div className="ods-inline-add-actions">
                            <button
                              type="button"
                              className="ods-inline-save-btn"
                              onClick={() => handleUpdateResource(item.resourceId!, editFieldA, editFieldB)}
                            >
                              <Check size={12} /> Salva
                            </button>
                            <button
                              type="button"
                              className="ods-inline-cancel-btn"
                              onClick={() => setEditingItemId(null)}
                            >
                              Annulla
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="ods-inspector-item-top">
                            <span className="ods-rdetail-step-num">{idx + 1}.</span>
                            <strong>{item.title}</strong>
                            <span className="ods-rdetail-status">{item.status}</span>
                            <div className="ods-inspector-row-actions">
                              {onMutateSite && item.resourceId && (
                                <button
                                  type="button"
                                  className="ods-row-ico-btn"
                                  title="Modifica"
                                  onClick={() => {
                                    setEditingItemId(item.id);
                                    setEditFieldA(item.title);
                                    setEditFieldB(item.description);
                                  }}
                                >
                                  <Pencil size={12} />
                                </button>
                              )}
                              {onMutateSite && (
                                <button
                                  type="button"
                                  className="ods-row-ico-btn is-danger"
                                  title="Elimina"
                                  onClick={() => handleDeleteResource(item.resourceId, item.title)}
                                >
                                  <Trash2 size={12} />
                                </button>
                              )}
                            </div>
                          </div>
                          <p className="ods-porcelain-modal-desc">{item.description}</p>
                          {item.url && (
                            <div className="ods-rdetail-url-row">
                              <a
                                href={item.url}
                                target="_blank"
                                rel="noreferrer"
                                className="ods-rdetail-url-pill"
                              >
                                <Link2 size={11} />
                                <span>{item.url.replace(/^https?:\/\//i, '')}</span>
                                <ExternalLink size={10} />
                              </a>
                              <button
                                type="button"
                                className={`ods-rdetail-mini-copy ${copiedCmd === item.url ? 'is-copied' : ''}`}
                                onClick={() => handleCopyCommand(item.url!)}
                                title="Copia URL"
                              >
                                {copiedCmd === item.url ? <Check size={11} /> : <Copy size={11} />}
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  ))
                ))}

              {activeInspector.cardKey === 'howto' &&
                (readyCommands.length === 0 ? (
                  <p className="ods-inspector-empty">Nessun comando pronto in questo scope.</p>
                ) : (
                  readyCommands.map((item) => {
                    const isCopied = copiedCmd === item.command;
                    return (
                      <div key={item.id} className="ods-rdetail-cmd-block ods-porcelain-modal-cmd">
                        {editingItemId === item.id ? (
                          <div className="ods-inline-edit-stack">
                            <input
                              type="text"
                              value={editFieldA}
                              onChange={(e) => setEditFieldA(e.target.value)}
                              placeholder="Titolo comando"
                            />
                            <textarea
                              rows={3}
                              value={editFieldB}
                              onChange={(e) => setEditFieldB(e.target.value)}
                              placeholder="Testo comando pronto..."
                            />
                            <div className="ods-inline-add-actions">
                              <button
                                type="button"
                                className="ods-inline-save-btn"
                                onClick={() => handleUpdateCommand(item, editFieldA, editFieldB)}
                              >
                                <Check size={12} /> Salva
                              </button>
                              <button
                                type="button"
                                className="ods-inline-cancel-btn"
                                onClick={() => setEditingItemId(null)}
                              >
                                Annulla
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="ods-porcelain-cmd-top">
                              <span className="ods-rdetail-cmd-label">{item.title}</span>
                              {onMutateSite && !item.isSuggested && (
                                <div className="ods-inspector-row-actions">
                                  <button
                                    type="button"
                                    className="ods-row-ico-btn is-porcelain"
                                    title="Modifica comando"
                                    onClick={() => {
                                      setEditingItemId(item.id);
                                      setEditFieldA(item.title);
                                      setEditFieldB(item.command);
                                    }}
                                  >
                                    <Pencil size={12} />
                                  </button>
                                  <button
                                    type="button"
                                    className="ods-row-ico-btn is-porcelain is-danger"
                                    title="Elimina comando"
                                    onClick={() => handleDeleteCommand(item)}
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </div>
                              )}
                            </div>
                            <button
                              type="button"
                              className={`ods-rdetail-cmd-box ${isCopied ? 'is-copied' : ''}`}
                              onClick={() => handleCopyCommand(item.command)}
                              title="Clicca per copiare in chat"
                            >
                              <code>{item.command}</code>
                              <span className="ods-rdetail-copy-ico">
                                {isCopied ? <Check size={13} /> : <Copy size={13} />}
                              </span>
                            </button>
                          </>
                        )}
                      </div>
                    );
                  })
                ))}

              {activeInspector.cardKey === 'tasks' &&
                (optionData.tasks.length === 0 ? (
                  <p className="ods-inspector-empty">Nessuna task in questo scope.</p>
                ) : (
                  optionData.tasks.map((t) => (
                    <div key={t.id} className="ods-inspector-item">
                      {editingItemId === t.id ? (
                        <div className="ods-inline-edit-stack" style={{ flex: 1 }}>
                          <input
                            type="text"
                            value={editFieldA}
                            onChange={(e) => setEditFieldA(e.target.value)}
                            placeholder="Testo task"
                          />
                          <input
                            type="text"
                            value={editFieldB}
                            onChange={(e) => setEditFieldB(e.target.value)}
                            placeholder="Tag (opzionale)"
                          />
                          <div className="ods-inline-add-actions">
                            <button
                              type="button"
                              className="ods-inline-save-btn"
                              onClick={() => handleUpdateTask(t.id, editFieldA, editFieldB)}
                            >
                              <Check size={12} /> Salva
                            </button>
                            <button
                              type="button"
                              className="ods-inline-cancel-btn"
                              onClick={() => setEditingItemId(null)}
                            >
                              Annulla
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            className={`ods-bp-check ods-bp-check-btn ${t.done ? 'is-done' : ''}`}
                            onClick={() => handleToggleTask(t.id)}
                            title={t.done ? 'Segna da fare' : 'Segna completato'}
                          >
                            {t.done ? <CheckCircle2 size={15} /> : <Circle size={15} />}
                          </button>
                          <div className="ods-inspector-item-main">
                            <span className={t.done ? 'is-done' : ''}>{t.text}</span>
                            {t.tag && <span className="ods-bp-row-meta">{t.tag}</span>}
                          </div>
                          {onMutateSite && (
                            <div className="ods-inspector-row-actions">
                              <button
                                type="button"
                                className="ods-row-ico-btn"
                                title="Modifica"
                                onClick={() => {
                                  setEditingItemId(t.id);
                                  setEditFieldA(t.text);
                                  setEditFieldB(t.tag || '');
                                }}
                              >
                                <Pencil size={12} />
                              </button>
                              <button
                                type="button"
                                className="ods-row-ico-btn is-danger"
                                title="Elimina"
                                onClick={() => handleDeleteTask(t.id)}
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  ))
                ))}

              {activeInspector.cardKey === 'notes' &&
                (optionData.notes.length === 0 ? (
                  <p className="ods-inspector-empty">Nessuna nota in questo scope.</p>
                ) : (
                  optionData.notes.map((n) => (
                    <div key={n.id} className="ods-inspector-item is-block">
                      {editingItemId === n.id ? (
                        <div className="ods-inline-edit-stack">
                          <textarea
                            rows={3}
                            value={editFieldA}
                            onChange={(e) => setEditFieldA(e.target.value)}
                          />
                          <input
                            type="text"
                            value={editFieldB}
                            onChange={(e) => setEditFieldB(e.target.value)}
                            placeholder="Tag (opzionale)"
                          />
                          <div className="ods-inline-add-actions">
                            <button
                              type="button"
                              className="ods-inline-save-btn"
                              onClick={() => handleUpdateNote(n.id, editFieldA, editFieldB)}
                            >
                              <Check size={12} /> Salva
                            </button>
                            <button
                              type="button"
                              className="ods-inline-cancel-btn"
                              onClick={() => setEditingItemId(null)}
                            >
                              Annulla
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="ods-inspector-item-top">
                            <strong>{n.dateLabel || n.tag || 'Nota'}</strong>
                            {n.tag && <span className="ods-bp-row-meta">{n.tag}</span>}
                            {onMutateSite && (
                              <div className="ods-inspector-row-actions">
                                <button
                                  type="button"
                                  className="ods-row-ico-btn"
                                  title="Modifica"
                                  onClick={() => {
                                    setEditingItemId(n.id);
                                    setEditFieldA(n.text);
                                    setEditFieldB(n.tag || '');
                                  }}
                                >
                                  <Pencil size={12} />
                                </button>
                                <button
                                  type="button"
                                  className="ods-row-ico-btn is-danger"
                                  title="Elimina"
                                  onClick={() => handleDeleteNote(n.id)}
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            )}
                          </div>
                          <p className="ods-inspector-note-text">{n.text}</p>
                        </>
                      )}
                    </div>
                  ))
                ))}

              {activeInspector.cardKey === 'resources' &&
                (optionData.resources.length === 0 ? (
                  <p className="ods-inspector-empty">Nessuna risorsa o repository collegato.</p>
                ) : (
                  optionData.resources.map((r, i) => {
                    const href = r.url
                      ? /^https?:\/\//i.test(r.url)
                        ? r.url
                        : `https://${r.url}`
                      : undefined;
                    return (
                      <div key={`${r.id || r.name}-${i}`} className="ods-inspector-item is-block">
                        {editingItemId === r.id ? (
                          <div className="ods-inline-edit-stack">
                            <input
                              type="text"
                              value={editFieldA}
                              onChange={(e) => setEditFieldA(e.target.value)}
                            />
                            <textarea
                              rows={2}
                              value={editFieldB}
                              onChange={(e) => setEditFieldB(e.target.value)}
                              placeholder="Descrizione..."
                            />
                            <div className="ods-inline-add-actions">
                              <button
                                type="button"
                                className="ods-inline-save-btn"
                                onClick={() => handleUpdateResource(r.id, editFieldA, editFieldB)}
                              >
                                <Check size={12} /> Salva
                              </button>
                              <button
                                type="button"
                                className="ods-inline-cancel-btn"
                                onClick={() => setEditingItemId(null)}
                              >
                                Annulla
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="ods-inspector-item-top">
                              <strong>{r.name}</strong>
                              <span className="ods-bp-row-meta">{getKindBadge(r)}</span>
                              {href && (
                                <a
                                  href={href}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="ods-inspector-ext"
                                >
                                  Apri <ExternalLink size={11} />
                                </a>
                              )}
                              {onMutateSite && (
                                <div className="ods-inspector-row-actions">
                                  {r.id && (
                                    <button
                                      type="button"
                                      className="ods-row-ico-btn"
                                      title="Modifica"
                                      onClick={() => {
                                        setEditingItemId(r.id);
                                        setEditFieldA(r.name);
                                        setEditFieldB(r.description || '');
                                      }}
                                    >
                                      <Pencil size={12} />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    className="ods-row-ico-btn is-danger"
                                    title="Elimina"
                                    onClick={() => handleDeleteResource(r.id, r.name)}
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </div>
                              )}
                            </div>
                            {r.description && <p className="ods-inspector-note-text">{r.description}</p>}
                          </>
                        )}
                      </div>
                    );
                  })
                ))}

              {activeInspector.cardKey === 'funzionamento' &&
                (optionData.workings.length === 0 ? (
                  <p className="ods-inspector-empty">Nessun funzionamento registrato.</p>
                ) : (
                  optionData.workings.map((w) => (
                    <div key={w.id} className="ods-inspector-item is-block">
                      {editingItemId === w.id ? (
                        <div className="ods-inline-edit-stack">
                          <input
                            type="text"
                            value={editFieldA}
                            onChange={(e) => setEditFieldA(e.target.value)}
                          />
                          <textarea
                            rows={2}
                            value={editFieldB}
                            onChange={(e) => setEditFieldB(e.target.value)}
                          />
                          <div className="ods-inline-add-actions">
                            <button
                              type="button"
                              className="ods-inline-save-btn"
                              onClick={() => handleUpdateWorking(w.id, editFieldA, editFieldB)}
                            >
                              <Check size={12} /> Salva
                            </button>
                            <button
                              type="button"
                              className="ods-inline-cancel-btn"
                              onClick={() => setEditingItemId(null)}
                            >
                              Annulla
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="ods-inspector-item-top">
                            <strong>{w.title || 'Workflow'}</strong>
                            {w.tag && <span className="ods-bp-row-meta">{w.tag}</span>}
                            {onMutateSite && (
                              <div className="ods-inspector-row-actions">
                                <button
                                  type="button"
                                  className="ods-row-ico-btn"
                                  title="Modifica"
                                  onClick={() => {
                                    setEditingItemId(w.id);
                                    setEditFieldA(w.title || '');
                                    setEditFieldB(w.detail || '');
                                  }}
                                >
                                  <Pencil size={12} />
                                </button>
                                <button
                                  type="button"
                                  className="ods-row-ico-btn is-danger"
                                  title="Elimina"
                                  onClick={() => handleDeleteWorking(w.id)}
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            )}
                          </div>
                          {w.detail && <p className="ods-inspector-note-text">{w.detail}</p>}
                        </>
                      )}
                    </div>
                  ))
                ))}

              {activeInspector.cardKey === 'ai-mcp' && site.aiBridge && (
                site.aiBridge.commands.length === 0 ? (
                  <p className="ods-inspector-empty">Nessun comando AI / MCP configurato.</p>
                ) : (
                  site.aiBridge.commands.map((cmd) => {
                    const copyable = cmd.promptTemplate || cmd.toolName;
                    return (
                      <div key={cmd.id} className="ods-inspector-item is-block">
                        <div className="ods-inspector-item-top">
                          <strong>{cmd.title}</strong>
                          <span className="ods-bp-row-meta">{cmd.toolName}</span>
                        </div>
                        {cmd.detail && <p className="ods-inspector-note-text">{cmd.detail}</p>}
                        {copyable && (
                          <button
                            type="button"
                            className="ods-inspector-cmd"
                            onClick={() => handleCopyCommand(copyable)}
                          >
                            <code>{copyable}</code>
                            {copiedCmd === copyable ? <Check size={12} /> : <Copy size={12} />}
                          </button>
                        )}
                      </div>
                    );
                  })
                )
              )}
            </div>
          </div>
        </NativeModalDialog>
      )}
    </>
  );
};
