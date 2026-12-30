import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Controls,
  Handle,
  MarkerType,
  NodeToolbar,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { NativeModalDialog } from './NativeModalDialog';
import {
  ArrowDownRight,
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  Copy,
  ExternalLink,
  Folder,
  ImagePlus,
  Layers,
  LayoutGrid,
  Link2,
  Maximize2,
  RefreshCw,
  Sparkles,
  StickyNote,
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
  type BuilderCardWidth,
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
  tracePosition: OrbitTracePosition;
  traceStyle: OrbitTraceStyle;
  viewMode: OrbitDiagramViewMode;
  onChangeViewMode: (mode: OrbitDiagramViewMode) => void;
  optionMultiSelectMode?: boolean;
  selectedOptionIds?: string[];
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
  cardKey: OptionCategoryKey;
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

interface OptionsHubData extends Record<string, unknown> {
  scopeTitle: string;
  totalItems: number;
  activeCategories: number;
}

interface BlueprintOptionRow {
  id: string;
  label: string;
  meta?: string;
  done?: boolean;
  href?: string;
}

interface BlueprintOptionCardData extends Record<string, unknown> {
  cardKey: 'tasks' | 'notes' | 'howto' | 'resources' | 'funzionamento';
  cardWidth: number;
  scopeTitle: string;
  title: string;
  accent: string;
  countLabel: string;
  totalCount: number;
  summaryLine: string;
  rows: BlueprintOptionRow[];
  onJump: () => void;
}

const CoverSpatialNode = memo(({ data, selected }: NodeProps<Node<CoverNodeData>>) => {
  const [hovered, setHovered] = useState(false);
  const showTooltip = hovered || selected;

  return (
    <div
      className={`ods-cover-node ${data.isMadre ? 'is-madre' : 'is-child'} ${
        data.isSelected ? 'is-option-selected' : ''
      } ${data.isDimmed ? 'is-dimmed' : ''}`}
      style={
        {
          '--ods-accent': data.accent,
          width: `${data.cardWidth}px`,
        } as React.CSSProperties
      }
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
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
      <NodeToolbar isVisible={showTooltip} position={Position.Top} offset={10}>
        <div className="ods-node-tooltip" onClick={(e) => e.stopPropagation()}>
          <div className="ods-tooltip-head">
            <span className={`ods-tooltip-dot is-${data.status}`} />
            <strong>{data.title}</strong>
            <span className="ods-tooltip-status">{STATUS_LABELS[data.status]}</span>
          </div>
          <div className="ods-tooltip-metrics">
            <span>Tasks {data.tasksDone}/{data.tasksTotal}</span>
            <span>Note {data.notesCount}</span>
            {data.subCount > 0 && <span>Figli {data.subCount}</span>}
          </div>
          <div className="ods-tooltip-actions">
            {data.onZoomCover && (
              <button
                type="button"
                className="ods-tooltip-btn"
                onClick={data.onZoomCover}
                title="Ingrandisci copertina"
              >
                <Maximize2 size={11} /> Zoom
              </button>
            )}
            {data.onUploadCover && (
              <button
                type="button"
                className="ods-tooltip-btn"
                onClick={data.onUploadCover}
                title="Cambia copertina"
              >
                <ImagePlus size={11} /> Copertina
              </button>
            )}
          </div>
        </div>
      </NodeToolbar>

      <Handle id="top-target" type="target" position={Position.Top} className="ods-handle" />
      <Handle id="top-source" type="source" position={Position.Top} className="ods-handle" />
      <Handle id="right" type="source" position={Position.Right} className="ods-handle is-option-port" />

      <div className="ods-cover-accent-bar" aria-hidden="true" />

      <div className="ods-cover-head">
        <div className="ods-cover-title-wrap">
          <span className="ods-cover-kicker">{data.levelLabel}</span>
          <div className="ods-cover-title" title={data.title}>
            {data.title}
          </div>
        </div>
        <div className="ods-cover-head-right">
          {data.slotText && <span className="ods-pill-slot">{data.slotText}</span>}
          {data.countText && <span className="ods-pill-count">{data.countText}</span>}
          {data.onCycleStatus && (
            <button
              type="button"
              className={`ods-status-btn is-${data.status}`}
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
      </div>

      <div className="ods-cover-media" style={{ height: `${data.mediaHeight}px` }}>
        {data.coverUrl ? (
          <img src={data.coverUrl} alt={data.title} loading="lazy" decoding="async" />
        ) : (
          <div
            className="ods-cover-fallback"
            style={{
              background: `radial-gradient(circle at 20% 20%, ${data.accent}38, transparent 62%), linear-gradient(145deg, #0f172a, #060a12)`,
            }}
          >
            <span className="ods-fallback-badge">{data.levelLabel}</span>
            <span className="ods-fallback-name">{data.title}</span>
          </div>
        )}
      </div>

      <div className="ods-cover-foot">
        <span className="ods-cover-stat">
          <CheckCircle2 size={11} /> {data.tasksDone}/{data.tasksTotal}
        </span>
        <span className="ods-cover-stat">
          <StickyNote size={11} /> {data.notesCount}
        </span>
        {data.subCount > 0 && (
          <span className="ods-cover-stat">
            <Layers size={11} /> {data.subCount}
          </span>
        )}
      </div>

      <Handle id="bottom-source" type="source" position={Position.Bottom} className="ods-handle" />
      <Handle id="bottom-target" type="target" position={Position.Bottom} className="ods-handle" />
    </div>
  );
});

const ResourceLogoNode = memo(({ data }: NodeProps<Node<ResourceNodeData>>) => {
  const [failed, setFailed] = useState(false);
  const src = getLogoSrc(data.resource);
  const initial = (data.resource.name || data.domain || 'R').trim().charAt(0).toUpperCase();
  const href = (data.resource.url || '').trim();
  const safeHref = href ? (/^https?:\/\//i.test(href) ? href : `https://${href}`) : undefined;

  return (
    <div
      className={`ods-res-node ${data.ownersCount > 1 ? 'is-shared' : ''} ${
        data.isSelected ? 'is-res-selected' : ''
      } ${data.isDimmed ? 'is-dimmed' : ''}`}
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
            ? 'Clicca per chiudere le 3 schede'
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

const OptionsHubNode = memo(({ data }: NodeProps<Node<OptionsHubData>>) => (
  <div className="ods-bp-hub">
    <Handle type="target" position={Position.Left} className="ods-bp-handle is-hub" />
    <div className="ods-bp-hub-head">
      <span className="ods-bp-hub-ico">
        <Sparkles size={13} />
      </span>
      <strong className="ods-bp-hub-title">{data.scopeTitle}</strong>
      <span className="ods-bp-hub-badge">{data.activeCategories}/5</span>
    </div>
    <div className="ods-bp-hub-box">
      <span className="ods-bp-hub-tag">Card Opzione</span>
      <span className="ods-bp-hub-meta">{data.totalItems} elementi collegati</span>
    </div>
    <div className="ods-bp-hub-foot">
      <span>Flusso attivo</span>
      <Workflow size={11} />
    </div>
    <Handle type="source" position={Position.Right} className="ods-bp-handle is-hub" />
  </div>
));

const BlueprintOptionNode = memo(({ data, selected }: NodeProps<Node<BlueprintOptionCardData>>) => {
  const [hovered, setHovered] = useState(false);

  const renderIcon = () => {
    if (data.cardKey === 'tasks') return <CheckCircle2 size={14} />;
    if (data.cardKey === 'notes') return <StickyNote size={14} />;
    if (data.cardKey === 'howto') return <BookOpen size={14} />;
    if (data.cardKey === 'resources') return <Link2 size={14} />;
    return <Workflow size={14} />;
  };

  return (
    <div
      className={`ods-bp-card ${data.totalCount === 0 ? 'is-empty' : ''}`}
      style={
        {
          '--bp-accent': data.accent,
          width: `${data.cardWidth}px`,
        } as React.CSSProperties
      }
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={(e) => {
        e.stopPropagation();
        data.onJump();
      }}
      role="button"
      tabIndex={0}
      aria-label={`Apri ${data.title} (${data.countLabel})`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          data.onJump();
        }
      }}
    >
      <NodeToolbar isVisible={hovered || selected} position={Position.Top} offset={8}>
        <div className="ods-bp-tooltip" onClick={(e) => e.stopPropagation()}>
          <span className="ods-bp-tooltip-text">{data.summaryLine}</span>
          <button type="button" className="ods-bp-tooltip-btn" onClick={data.onJump}>
            Apri <ArrowDownRight size={12} />
          </button>
        </div>
      </NodeToolbar>

      <Handle type="target" position={Position.Left} className="ods-bp-handle" />
      <span className="ods-bp-peg is-top" aria-hidden="true" />
      <span className="ods-bp-peg is-bottom" aria-hidden="true" />
      <span className="ods-bp-peg is-right" aria-hidden="true" />

      <div className="ods-bp-card-head">
        <div className="ods-bp-card-title-row">
          <span className="ods-bp-icon">{renderIcon()}</span>
          <span className="ods-bp-title">{data.title}</span>
        </div>
        <span className="ods-bp-count-pill">{data.countLabel}</span>
      </div>

      <div className="ods-bp-meta-summary">{data.summaryLine}</div>

      <div className="ods-bp-table">
        {data.rows.length === 0 ? (
          <div className="ods-bp-empty-row">Nessun elemento in questo scope</div>
        ) : (
          data.rows.map((row) => (
            <div key={row.id} className="ods-bp-row">
              {typeof row.done === 'boolean' && (
                <span className={`ods-bp-check ${row.done ? 'is-done' : ''}`}>
                  {row.done ? <CheckCircle2 size={11} /> : <Circle size={11} />}
                </span>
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
                  <ExternalLink size={10} />
                </a>
              )}
            </div>
          ))
        )}
        {data.totalCount > data.rows.length && (
          <div className="ods-bp-more-row">+{data.totalCount - data.rows.length} altri →</div>
        )}
      </div>

      <div className="ods-bp-card-foot">
        <span className="ods-bp-foot-scope">
          {data.scopeTitle} · {data.countLabel}
        </span>
        <span className="ods-bp-foot-open" aria-hidden="true">
          <Maximize2 size={11} />
        </span>
      </div>
    </div>
  );
});

const UNIFIED_NODE_TYPES = {
  coverSpatial: CoverSpatialNode,
  resourceLogo: ResourceLogoNode,
  resourceDetail: ResourceDetailCardNode,
  resSectionBanner: ResourceSectionBannerNode,
  resLeafPill: ResourceLeafPillNode,
  optionsHub: OptionsHubNode,
  blueprintOption: BlueprintOptionNode,
};

function FitOnChange({ triggerKey }: { triggerKey: string }) {
  const { fitView } = useReactFlow();
  useEffect(() => {
    const id = window.setTimeout(() => {
      void fitView({ padding: 0.1, duration: 280 });
    }, 40);
    return () => window.clearTimeout(id);
  }, [triggerKey, fitView]);
  return null;
}

/* ==========================================================================
   SINGLE UNIFIED FREE-FLOATING DIAGRAM CANVAS
   ========================================================================== */

const UnifiedDiagramInner: React.FC<OrbitDiagramStudioProps> = ({
  site,
  section = null,
  innerSize = 4,
  parentSize = 2,
  tracePosition,
  traceStyle,
  viewMode,
  optionMultiSelectMode = false,
  selectedOptionIds = [],
  onSelectMadre,
  onToggleOption,
  onSelectSection,
  onCycleSectionStatus,
  onTriggerUpload,
  onOpenLightbox,
}) => {
  const [activeInspector, setActiveInspector] = useState<OptionInspectorPayload | null>(null);
  const [selectedResourceKey, setSelectedResourceKey] = useState<string | null>(null);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const [actionStatus, setActionStatus] = useState<Record<string, 'busy' | 'done'>>({});
  const allSections = site.sections || [];

  const handleCopyCommand = useCallback((cmd: string) => {
    void navigator.clipboard?.writeText(cmd);
    setCopiedCmd(cmd);
    window.setTimeout(() => setCopiedCmd((prev) => (prev === cmd ? null : prev)), 1500);
  }, []);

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

  const optionData = useMemo(() => {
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
  }, [site, section, allSections, optionMultiSelectMode, selectedOptionIds]);

  const { nodes, edges } = useMemo(() => {
    const builtNodes: Node[] = [];
    const builtEdges: Edge[] = [];

    const showCovers = viewMode === 'split' || viewMode === 'covers';
    const showOptions = viewMode === 'split' || viewMode === 'options';
    const hasOptionSelection = optionMultiSelectMode && selectedOptionIds.length > 0;

    const edgeType =
      traceStyle === 'curve' || traceStyle === 'glow'
        ? 'default'
        : traceStyle === 'step'
        ? 'step'
        : 'smoothstep';
    const isAnimated = traceStyle === 'circuit' || traceStyle === 'dashed';

    let coversRightEdgeX = 0;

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
          ? { w: 420, mediaH: 196, cols: 1, gapX: 28, gapY: 318 }
          : innerSize === 1.5
          ? { w: 336, mediaH: 160, cols: 2, gapX: 26, gapY: 280 }
          : innerSize === 2
          ? { w: 286, mediaH: 136, cols: 3, gapX: 24, gapY: 254 }
          : innerSize === 2.5
          ? { w: 252, mediaH: 118, cols: 4, gapX: 22, gapY: 236 }
          : innerSize === 3
          ? { w: 226, mediaH: 104, cols: 5, gapX: 20, gapY: 220 }
          : { w: 206, mediaH: 94, cols: 6, gapX: 18, gapY: 208 };

      const childW = childSizeSpec.w;
      const childGapX = childSizeSpec.gapX;
      const childGapY = childSizeSpec.gapY;
      const maxCols = Math.min(childSizeSpec.cols, Math.max(1, directChildren.length));
      const totalRowW = maxCols * childW + (maxCols - 1) * childGapX;
      const madreW = madreSizeSpec.w;
      coversRightEdgeX = Math.max(totalRowW, madreW);

      const madreX = Math.max(0, (totalRowW - madreW) / 2);
      const madreY = 0;

      const rootNodeId = '__madre__';
      const rootCoverUrl = section
        ? section.coverImageUrl || section.images?.[0]?.url
        : site.coverImageUrl || site.screenshotUrl || site.gallery?.[0]?.url;
      const rootTasks = section
        ? section.tasks || []
        : [...(site.generalTasks || []), ...(site.checklist || [])];
      const rootNotesCount = section
        ? (site.notes || []).filter((n) => n.sectionId === section.id).length
        : (site.notes || []).length;
      const rootStatus: ProgressVisualStatus = section
        ? resolveSectionProgressStatus(section, allSections).status
        : site.progressStatus || 'in_progress';

      builtNodes.push({
        id: rootNodeId,
        type: 'coverSpatial',
        position: { x: madreX, y: madreY },
        data: {
          isMadre: true,
          sectionId: section?.id,
          cardWidth: madreW,
          mediaHeight: madreSizeSpec.mediaH,
          title: section ? section.title : site.name,
          levelLabel: currentLevelLabel,
          coverUrl: rootCoverUrl,
          accent: section?.color || site.color || '#a3ff12',
          status: rootStatus,
          slotText: section?.cardSlot ? `${depth >= 3 ? 'O' : 'C'}${section.cardSlot}` : null,
          countText: section?.cardCount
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
          onCycleStatus: section
            ? () => onCycleSectionStatus(section.id, NEXT_STATUS[rootStatus])
            : undefined,
          onUploadCover: section ? () => onTriggerUpload(section.id) : undefined,
          onZoomCover: rootCoverUrl
            ? () => onOpenLightbox({ url: rootCoverUrl, title: section ? section.title : site.name })
            : undefined,
        } satisfies CoverNodeData,
      });

      const childStartY = madreSizeSpec.mediaH + 132;
      directChildren.forEach((child, idx) => {
        const row = Math.floor(idx / maxCols);
        const col = idx % maxCols;
        const itemsInRow = Math.min(maxCols, directChildren.length - row * maxCols);
        const rowWidth = itemsInRow * childW + (itemsInRow - 1) * childGapX;
        const rowStartX = (totalRowW - rowWidth) / 2;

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
            slotText: child.cardSlot ? `${depth >= 2 ? 'O' : 'C'}${child.cardSlot}` : null,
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

        if (tracePosition !== 'off') {
          const edgeColor = COVER_EDGE_PALETTE[idx % COVER_EDGE_PALETTE.length];
          const routeTop =
            tracePosition === 'top' || (tracePosition === 'both' && idx % 2 === 1);
          builtEdges.push({
            id: `cover-edge-${child.id}`,
            source: rootNodeId,
            sourceHandle: routeTop ? 'top-source' : 'bottom-source',
            target: child.id,
            targetHandle: routeTop ? 'bottom-target' : 'top-target',
            type: edgeType,
            animated: isAnimated && !isOptionDimmed,
            style: {
              stroke: edgeColor,
              strokeWidth: isOptionSelected ? 2.8 : 2,
              opacity: isOptionDimmed ? 0.2 : 0.88,
              strokeDasharray: traceStyle === 'dashed' ? '6 5' : undefined,
              filter: traceStyle === 'glow' ? `drop-shadow(0 0 6px ${edgeColor})` : undefined,
            },
            markerEnd: {
              type: MarkerType.ArrowClosed,
              color: edgeColor,
              width: 14,
              height: 14,
            },
          });
        }
      });

      if (diagramResources.length > 0) {
        const childRows = Math.max(1, Math.ceil(directChildren.length / maxCols));
        const resY =
          directChildren.length > 0 ? childStartY + childRows * childGapY + 26 : childStartY + 12;
        const resW = 224;
        const resGapX = 18;
        const resCols = Math.min(4, diagramResources.length);
        const resTotalW = resCols * resW + (resCols - 1) * resGapX;
        const resBaseX = (totalRowW - resTotalW) / 2;
        coversRightEdgeX = Math.max(coversRightEdgeX, resBaseX + resTotalW);

        diagramResources.forEach((node, idx) => {
          const rRow = Math.floor(idx / resCols);
          const rCol = idx % resCols;
          const x = resBaseX + rCol * (resW + resGapX);
          const y = resY + rRow * 84;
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
            for (const owner of node.owners) {
              const sourceId = owner.id === '__madre__' ? rootNodeId : owner.id;
              builtEdges.push({
                id: `res-edge-${node.key}-${sourceId}`,
                source: sourceId,
                sourceHandle: 'bottom-source',
                target: resNodeId,
                type: edgeType,
                animated: isAnimated && !isResDimmed,
                style: {
                  stroke: RESOURCE_RED,
                  strokeWidth: 1.75,
                  opacity: isResDimmed ? 0.18 : 0.85,
                  strokeDasharray: traceStyle === 'dashed' ? '5 4' : undefined,
                  filter: traceStyle === 'glow' ? `drop-shadow(0 0 6px ${RESOURCE_RED})` : undefined,
                },
                markerEnd: {
                  type: MarkerType.ArrowClosed,
                  color: RESOURCE_RED,
                  width: 13,
                  height: 13,
                },
              });
            }
          }
        });

        // ------------------------------------------------------------------
        // DYNAMIC 3-TABLE BRANCH WHEN A WEBSITE / REPO / MCP / SKILL IS CLICKED
        // ------------------------------------------------------------------
        const activeResNode = selectedResourceKey
          ? diagramResources.find((n) => n.key === selectedResourceKey)
          : null;
        if (activeResNode) {
          const resRows = Math.max(1, Math.ceil(diagramResources.length / resCols));
          const detailY = resY + resRows * 84 + 44;
          const cardW = 304;
          const cardGap = 20;
          const isProjectSite = (site.entryType || 'website') === 'project';
          const detailCardCount = isProjectSite ? 2 : 3;
          const totalDetailW = detailCardCount * cardW + (detailCardCount - 1) * cardGap;
          const detailStartX = (totalRowW - totalDetailW) / 2;
          coversRightEdgeX = Math.max(coversRightEdgeX, detailStartX + totalDetailW);

          const res = activeResNode.resource;
          const kind = getKindBadge(res);
          const cleanUrl = (res.url || '').trim();
          const nameLower = (res.name || '').toLowerCase();
          const urlLower = cleanUrl.toLowerCase();
          const ownersList = activeResNode.owners.map((o) => o.title);

          // Find matching HowTos and Workings in this site that reference this resource
          const resToken = nameLower.split(/[·(/]/)[0].trim();
          const urlNeedle = urlLower.replace(/^https?:\/\//, '').replace(/\/$/, '');
          const matchesResource = (hay: string) =>
            Boolean(
              (urlNeedle && hay.includes(urlNeedle)) ||
                (nameLower.length >= 4 && hay.includes(nameLower)) ||
                (resToken.length >= 4 && hay.includes(resToken))
            );

          const matchingHowTos = optionData.howTos.filter((h) => {
            const hay = `${h.title} ${h.detail || ''} ${h.command || ''}`.toLowerCase();
            return matchesResource(hay);
          });

          const matchingWorkings = optionData.workings.filter((w) => {
            const sourcesText = (w.sources || [])
              .map((s) => `${s.name || ''} ${s.url || ''}`)
              .join(' ');
            const hay = `${w.title} ${w.detail || ''} ${sourcesText}`.toLowerCase();
            return matchesResource(hay);
          });

          // Build Table 2:
          // - Inside a Project: "USATO PER" (concrete record of how the resource was used in this project)
          // - Outside a Project (Website / GitHub): "COME & QUANDO USARLO" (1·2·3 usage guide)
          const projectUsageSteps: Array<{ num: number; label: string; text: string }> = [];
          if (isProjectSite) {
            const seenUsage = new Set<string>();
            const pushUsage = (label: string, rawText?: string | null) => {
              const txt = (rawText || '').trim();
              if (!txt) return;
              const key = txt.toLowerCase();
              if (seenUsage.has(key)) return;
              seenUsage.add(key);
              projectUsageSteps.push({
                num: projectUsageSteps.length + 1,
                label,
                text: txt,
              });
            };

            const resDesc = (res.description || '').trim();
            if (resDesc) {
              pushUsage('USATO PER', resDesc);
            }

            for (const w of matchingWorkings) {
              if (projectUsageSteps.length >= 3) break;
              const text = w.detail?.trim()
                ? `${w.title}: ${w.detail.trim()}`
                : w.title;
              pushUsage(
                projectUsageSteps.length === 0 ? 'USATO PER' : 'COME È STATO USATO',
                text
              );
            }

            for (const h of matchingHowTos) {
              if (projectUsageSteps.length >= 3) break;
              if (h.steps && h.steps.length > 0) {
                for (const st of h.steps) {
                  if (projectUsageSteps.length >= 3) break;
                  pushUsage(
                    projectUsageSteps.length === 0 ? 'USATO PER' : 'DETTAGLIO USO',
                    st.text
                  );
                }
              } else if (h.detail?.trim() || h.title?.trim()) {
                pushUsage(
                  projectUsageSteps.length === 0 ? 'USATO PER' : 'DETTAGLIO USO',
                  h.detail?.trim() || h.title
                );
              }
            }

            if (projectUsageSteps.length === 0) {
              pushUsage(
                'USATO PER',
                ownersList.length > 0
                  ? `Utilizzato in ${site.name} nelle sezioni: ${ownersList.join(', ')}.`
                  : `Utilizzato nel progetto ${site.name}.`
              );
            }
          }

          const howToSteps = matchingHowTos
            .flatMap((h) => h.steps || [])
            .slice(0, 3)
            .map((st, idx) => ({
              num: idx + 1,
              label: idx === 0 ? 'Quando usarlo' : idx === 1 ? 'Processo' : 'Output',
              text: st.text,
            }));

          const fallbackSteps: Array<{ num: number; label: string; text: string }> = [
            {
              num: 1,
              label: 'Quando usarlo',
              text:
                kind === 'MCP'
                  ? `Attivalo in chat (Antigravity / Codex) quando devi leggere o aggiornare dati live tramite ${res.name}.`
                  : kind === 'SKILL'
                  ? `Richiamalo quando lavori su ${ownersList.join(', ')} per seguire pattern e comandi ufficiali senza errori.`
                  : kind === 'REPO'
                  ? `Usalo come riferimento o libreria da integrare nelle sezioni collegate (${ownersList.join(', ')}).`
                  : `Consultalo dal browser o in chat quando lavori su ${ownersList.join(', ')}.`,
            },
            {
              num: 2,
              label: 'Cosa fa qui',
              text:
                (res.description || '').trim() ||
                `Supporta il workflow operativo di ${site.name} nelle cartelle collegate.`,
            },
            {
              num: 3,
              label: 'Risultato',
              text:
                kind === 'MCP'
                  ? 'Esecuzione diretta e sincronizzata tra chat AI e workspace locale senza passaggi manuali.'
                  : kind === 'SKILL'
                  ? 'Generazione coerente di componenti, diagrammi o codice pronti al primo tentativo.'
                  : 'Risorsa sempre tracciata nel diagramma con accesso rapido, guida e comandi copiabili.',
            },
          ];

          // Build Table 3 (Comandi pronti da copiare)
          const readyCommands: Array<{ title: string; command: string }> = [];
          const seenCmds = new Set<string>();
          const pushCmd = (title: string, command?: string | null) => {
            const c = (command || '').trim();
            if (!c || seenCmds.has(c)) return;
            seenCmds.add(c);
            readyCommands.push({ title, command: c });
          };

          for (const h of matchingHowTos) {
            if (h.command) pushCmd(h.title, h.command);
            for (const st of h.steps || []) {
              if (st.command) pushCmd(st.text.slice(0, 48), st.command);
            }
          }

          if (readyCommands.length < 3) {
            pushCmd(
              'Usa questa risorsa in chat',
              `Usa ${res.name}${cleanUrl ? ` (${cleanUrl})` : ''} su ${site.name} (${ownersList.join(', ')}) e proponi l'azione migliore`
            );
          }
          if (readyCommands.length < 3) {
            pushCmd(
              'Verifica stato e integrazione',
              `Analizza ${res.name}${cleanUrl ? ` (${cleanUrl})` : ''} e dimmi cosa è già attivo e cosa conviene usare ora su ${site.name}`
            );
          }
          if (readyCommands.length < 3 && /github\.com\//i.test(cleanUrl)) {
            pushCmd('Clona repository in locale', `git clone ${cleanUrl}`);
          } else if (readyCommands.length < 3 && cleanUrl) {
            pushCmd('Endpoint / URL diretto', cleanUrl);
          }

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

          const usageCardId = `rdetail-usage-${activeResNode.key}`;
          const detailSpecs: Array<{
            id: string;
            data: ResourceDetailCardData;
            x: number;
          }> = isProjectSite
            ? [
                {
                  id: usageCardId,
                  x: detailStartX,
                  data: {
                    variant: 'usage',
                    indexStamp: '01',
                    title: 'USATO PER',
                    subtitle: `${kind} · STATO D'USO`,
                    accent: '#f59e0b',
                    resourceName: res.name,
                    resourceUrl: safeUrl,
                    statusLabel: res.status || 'IN USO',
                    steps: projectUsageSteps,
                    onCopyCommand: handleCopyCommand,
                    copiedCmd,
                  },
                },
                {
                  id: `rdetail-cmds-${activeResNode.key}`,
                  x: detailStartX + cardW + cardGap,
                  data: {
                    variant: 'commands',
                    indexStamp: '02',
                    title: 'COMANDI PRONTI',
                    subtitle: 'CLICCA PER COPIARE IN CHAT',
                    accent: '#38bdf8',
                    resourceName: res.name,
                    commands: readyCommands.slice(0, 3),
                    onCopyCommand: handleCopyCommand,
                    copiedCmd,
                    onClose: () => setSelectedResourceKey(null),
                  },
                },
              ]
            : [
                {
                  id: usageCardId,
                  x: detailStartX,
                  data: {
                    variant: 'usage',
                    indexStamp: '01',
                    title: 'DOVE & A COSA SERVE',
                    subtitle: `${kind} · STATO D'USO`,
                    accent: '#f59e0b',
                    resourceName: res.name,
                    resourceUrl: safeUrl,
                    statusLabel: res.status || 'IN USO',
                    description: res.description,
                    onCopyCommand: handleCopyCommand,
                    copiedCmd,
                  },
                },
                {
                  id: `rdetail-when-${activeResNode.key}`,
                  x: detailStartX + cardW + cardGap,
                  data: {
                    variant: 'when',
                    indexStamp: '02',
                    title: 'COME & QUANDO USARLO',
                    subtitle: 'PIPELINE 1 · 2 · 3',
                    accent: '#a3ff12',
                    resourceName: res.name,
                    steps: howToSteps.length > 0 ? howToSteps : fallbackSteps,
                  },
                },
                {
                  id: `rdetail-cmds-${activeResNode.key}`,
                  x: detailStartX + (cardW + cardGap) * 2,
                  data: {
                    variant: 'commands',
                    indexStamp: '03',
                    title: 'COMANDI PRONTI',
                    subtitle: 'CLICCA PER COPIARE IN CHAT',
                    accent: '#38bdf8',
                    resourceName: res.name,
                    commands: readyCommands.slice(0, 3),
                    onCopyCommand: handleCopyCommand,
                    copiedCmd,
                    onClose: () => setSelectedResourceKey(null),
                  },
                },
              ];

          const resSourceId = `res::${activeResNode.key}`;
          detailSpecs.forEach((spec) => {
            builtNodes.push({
              id: spec.id,
              type: 'resourceDetail',
              position: { x: spec.x, y: detailY },
              data: spec.data,
            });
            builtEdges.push({
              id: `rdetail-edge-${spec.id}`,
              source: resSourceId,
              sourceHandle: 'res-bottom',
              target: spec.id,
              type: edgeType,
              animated: true,
              style: {
                stroke: spec.data.accent,
                strokeWidth: 2,
                opacity: 0.92,
                strokeDasharray: traceStyle === 'dashed' ? '6 4' : undefined,
                filter:
                  traceStyle === 'glow'
                    ? `drop-shadow(0 0 6px ${spec.data.accent})`
                    : undefined,
              },
              markerEnd: {
                type: MarkerType.ArrowClosed,
                color: spec.data.accent,
                width: 14,
                height: 14,
              },
            });
          });

          // ------------------------------------------------------------------
          // DEDICATED CONNECTED SECTIONS BELOW:
          // 1) "DOVE È COLLEGATO" (Big Banner) -> Individual connected Section pills
          // 2) "SYNC & AZIONI"    (Big Banner) -> Individual connected Action pills
          // Compute tallest detail card height dynamically so banners never overlap cards.
          // ------------------------------------------------------------------
          const estimateDetailCardHeight = (specData: ResourceDetailCardData): number => {
            let h = 92; // header + vertical padding + borders
            if (specData.variant === 'usage') {
              if (specData.steps && specData.steps.length > 0) {
                for (const st of specData.steps) {
                  const chars = (st.label?.length || 0) + (st.text?.length || 0) + 4;
                  h += Math.max(2, Math.ceil(chars / 32)) * 20 + 14;
                }
              } else {
                const chars = (specData.description || specData.resourceName || '').length;
                h += Math.max(2, Math.ceil(chars / 34)) * 20 + 16;
              }
              if (specData.resourceUrl) h += 52;
            } else if (specData.variant === 'when' && specData.steps) {
              for (const st of specData.steps) {
                const chars = (st.label?.length || 0) + (st.text?.length || 0) + 4;
                h += Math.max(2, Math.ceil(chars / 32)) * 20 + 14;
              }
            } else if (specData.variant === 'commands' && specData.commands) {
              for (const c of specData.commands) {
                const lines = Math.max(1, Math.ceil((c.command?.length || 0) / 30));
                h += 18 + 26 + lines * 18 + 14;
              }
            }
            return Math.max(260, h);
          };

          const tallestDetailCardH = detailSpecs.reduce(
            (maxH, spec) => Math.max(maxH, estimateDetailCardHeight(spec.data)),
            260
          );
          const subBannerY = detailY + tallestDetailCardH + 72;
          const subLeafY = subBannerY + 94;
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
          const combinedSubW = Math.max(ownersRowW, 240) + groupGap + (actionsCount > 0 ? Math.max(actionsRowW, 220) : 0);
          const subStartX = detailStartX + (totalDetailW - combinedSubW) / 2;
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
              id: `edge-${usageCardId}-${ownerBannerId}`,
              source: usageCardId,
              sourceHandle: 'detail-bottom',
              target: ownerBannerId,
              type: edgeType,
              animated: true,
              style: {
                stroke: '#f59e0b',
                strokeWidth: 2.2,
                opacity: 0.94,
                strokeDasharray: traceStyle === 'dashed' ? '6 4' : undefined,
                filter: traceStyle === 'glow' ? 'drop-shadow(0 0 6px #f59e0b)' : undefined,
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
                  strokeDasharray: traceStyle === 'dashed' ? '5 4' : undefined,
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
              id: `edge-${usageCardId}-${actionBannerId}`,
              source: usageCardId,
              sourceHandle: 'detail-bottom',
              target: actionBannerId,
              type: edgeType,
              animated: true,
              style: {
                stroke: actionAccent,
                strokeWidth: 2.2,
                opacity: 0.94,
                strokeDasharray: traceStyle === 'dashed' ? '6 4' : undefined,
                filter: traceStyle === 'glow' ? `drop-shadow(0 0 6px ${actionAccent})` : undefined,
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
                  strokeDasharray: traceStyle === 'dashed' ? '5 4' : undefined,
                },
                markerEnd: { type: MarkerType.ArrowClosed, color: leafColor, width: 13, height: 13 },
              });
            });
          }
        }
      }
    }

    // ------------------------------------------------------------------
    // PART B — OPTION CARDS BRANCH (Distinct Technical Blueprint Aesthetic)
    // Lives freely in the SAME single diagram, branching cleanly to the right!
    // ------------------------------------------------------------------
    if (showOptions) {
      const { tasks, notes, howTos, resources, workings } = optionData;
      const tasksDone = tasks.filter((t) => t.done).length;

      const categories: Array<{
        cardKey: BlueprintOptionCardData['cardKey'];
        title: string;
        accent: string;
        countLabel: string;
        totalCount: number;
        summaryLine: string;
        rows: BlueprintOptionRow[];
      }> = [
        {
          cardKey: 'tasks',
          title: 'TASKS',
          accent: '#06b6d4',
          countLabel: `${tasksDone}/${tasks.length}`,
          totalCount: tasks.length,
          summaryLine: `${tasksDone} completate su ${tasks.length} tasks`,
          rows: tasks.slice(0, 4).map((t) => ({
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
          rows: notes.slice(0, 3).map((n) => ({
            id: n.id,
            label: n.text.replace(/\s+/g, ' ').slice(0, 58),
            meta: n.tag || n.dateLabel || undefined,
          })),
        },
        {
          cardKey: 'howto',
          title: 'COME USARLO',
          accent: '#a855f7',
          countLabel: `${howTos.length}`,
          totalCount: howTos.length,
          summaryLine: `${howTos.length} guide operative & comandi`,
          rows: howTos.slice(0, 3).map((h) => ({
            id: h.id,
            label: h.title,
            meta: h.steps?.length ? `${h.steps.length} step` : h.tag || undefined,
          })),
        },
        {
          cardKey: 'resources',
          title: 'RISORSE & REPO',
          accent: '#f43f5e',
          countLabel: `${resources.length}`,
          totalCount: resources.length,
          summaryLine: `${resources.length} repo, siti, MCP e skill`,
          rows: resources.slice(0, 4).map((r, i) => ({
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
          rows: workings.slice(0, 3).map((w) => ({
            id: w.id,
            label: w.title || w.detail?.slice(0, 54) || 'Workflow',
            meta: w.sources?.length ? `${w.sources.length} fonti` : undefined,
          })),
        },
      ];

      const activeCategories = categories.filter((c) => c.totalCount > 0).length;
      const totalItems =
        tasks.length + notes.length + howTos.length + resources.length + workings.length;

      // Anchor the Option Cards branch cleanly to the right of the Covers tree
      const hubX = showCovers ? coversRightEdgeX + 95 : 0;
      const hubY = 175;
      const hubId = 'bp-options-hub';

      builtNodes.push({
        id: hubId,
        type: 'optionsHub',
        position: { x: hubX, y: hubY },
        data: {
          scopeTitle: section ? section.title : site.name,
          totalItems,
          activeCategories,
        } satisfies OptionsHubData,
      });

      // Bridge edge from Madre cover's right port directly to the Options Hub
      if (showCovers && tracePosition !== 'off') {
        builtEdges.push({
          id: 'bridge-madre-options',
          source: '__madre__',
          sourceHandle: 'right',
          target: hubId,
          type: edgeType,
          animated: isAnimated,
          style: {
            stroke: '#38bdf8',
            strokeWidth: 2,
            strokeDasharray: traceStyle === 'dashed' ? '6 4' : undefined,
            filter: traceStyle === 'glow' ? 'drop-shadow(0 0 6px #38bdf8)' : undefined,
            opacity: 0.88,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: '#38bdf8',
            width: 14,
            height: 14,
          },
        });
      }

      const optCardW =
        innerSize === 1
          ? 360
          : innerSize === 1.5
          ? 330
          : innerSize === 2
          ? 304
          : innerSize === 2.5
          ? 282
          : innerSize === 3
          ? 262
          : 244;

      const col1X = hubX + 265;
      const col2X = col1X + optCardW + 52;
      const leftCol = categories.slice(0, 3);
      const rightCol = categories.slice(3);
      const scopeDisplay = section ? section.title : site.name;

      leftCol.forEach((cat, idx) => {
        const nodeId = `bp-${cat.cardKey}`;
        builtNodes.push({
          id: nodeId,
          type: 'blueprintOption',
          position: { x: col1X, y: idx * 268 },
          data: {
            ...cat,
            cardWidth: optCardW,
            scopeTitle: scopeDisplay,
            onJump: () =>
              setActiveInspector({
                cardKey: cat.cardKey,
                title: cat.title,
                accent: cat.accent,
                countLabel: cat.countLabel,
              }),
          } satisfies BlueprintOptionCardData,
        });
        if (tracePosition !== 'off') {
          builtEdges.push({
            id: `bp-edge-${cat.cardKey}`,
            source: hubId,
            target: nodeId,
            type: edgeType,
            animated: isAnimated && cat.totalCount > 0,
            label: `${scopeDisplay} >> ${cat.title}`,
            labelStyle: { fill: '#cbd5e1', fontSize: 10, fontWeight: 600 },
            labelBgStyle: { fill: '#121216', fillOpacity: 0.92, stroke: cat.accent, strokeWidth: 0.75 },
            labelBgPadding: [6, 3],
            labelBgBorderRadius: 5,
            style: {
              stroke: cat.accent,
              strokeWidth: cat.totalCount > 0 ? 2 : 1.25,
              opacity: cat.totalCount > 0 ? 0.92 : 0.28,
              strokeDasharray:
                traceStyle === 'dashed' || cat.totalCount === 0 ? '5 4' : undefined,
              filter:
                traceStyle === 'glow' && cat.totalCount > 0
                  ? `drop-shadow(0 0 6px ${cat.accent})`
                  : undefined,
            },
            markerEnd: {
              type: MarkerType.ArrowClosed,
              color: cat.accent,
              width: 13,
              height: 13,
            },
          });
        }
      });

      rightCol.forEach((cat, idx) => {
        const nodeId = `bp-${cat.cardKey}`;
        builtNodes.push({
          id: nodeId,
          type: 'blueprintOption',
          position: { x: col2X, y: 112 + idx * 276 },
          data: {
            ...cat,
            cardWidth: optCardW,
            scopeTitle: scopeDisplay,
            onJump: () =>
              setActiveInspector({
                cardKey: cat.cardKey,
                title: cat.title,
                accent: cat.accent,
                countLabel: cat.countLabel,
              }),
          } satisfies BlueprintOptionCardData,
        });
        if (tracePosition !== 'off') {
          builtEdges.push({
            id: `bp-edge-${cat.cardKey}`,
            source: hubId,
            target: nodeId,
            type: edgeType,
            animated: isAnimated && cat.totalCount > 0,
            label: `${scopeDisplay} >> ${cat.title}`,
            labelStyle: { fill: '#cbd5e1', fontSize: 10, fontWeight: 600 },
            labelBgStyle: { fill: '#121216', fillOpacity: 0.92, stroke: cat.accent, strokeWidth: 0.75 },
            labelBgPadding: [6, 3],
            labelBgBorderRadius: 5,
            style: {
              stroke: cat.accent,
              strokeWidth: cat.totalCount > 0 ? 2 : 1.25,
              opacity: cat.totalCount > 0 ? 0.92 : 0.28,
              strokeDasharray:
                traceStyle === 'dashed' || cat.totalCount === 0 ? '5 4' : undefined,
              filter:
                traceStyle === 'glow' && cat.totalCount > 0
                  ? `drop-shadow(0 0 6px ${cat.accent})`
                  : undefined,
            },
            markerEnd: {
              type: MarkerType.ArrowClosed,
              color: cat.accent,
              width: 13,
              height: 13,
            },
          });
        }
      });
    }

    return { nodes: builtNodes, edges: builtEdges };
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
    tracePosition,
    traceStyle,
    optionMultiSelectMode,
    selectedOptionIds,
    selectedResourceKey,
    copiedCmd,
    actionStatus,
    handleCopyCommand,
    runLiveEndpointAction,
    onSelectMadre,
    onToggleOption,
    onSelectSection,
    onCycleSectionStatus,
    onTriggerUpload,
    onOpenLightbox,
  ]);

  const fitTrigger = `${viewMode}:${innerSize}:${parentSize}:${site.id}:${section?.id || 'root'}:${directChildren.length}:${diagramResources.length}:${selectedOptionIds.join(',')}:${selectedResourceKey || ''}`;

  return (
    <div className="ods-free-canvas" aria-label="Diagramma unificato Copertine e Card Opzione">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={UNIFIED_NODE_TYPES}
        fitView
        fitViewOptions={{ padding: 0.1 }}
        minZoom={0.28}
        maxZoom={1.7}
        nodesDraggable
        nodesConnectable={false}
        elementsSelectable
        proOptions={{ hideAttribution: true }}
      >
        <Controls showInteractive={false} className="ods-rf-controls" />
        <FitOnChange triggerKey={fitTrigger} />
      </ReactFlow>

      {activeInspector && (
        <NativeModalDialog
          className="orb-native-lightbox-dialog ods-inspector-dialog"
          ariaLabel={`${activeInspector.title} — ${section ? section.title : site.name}`}
          onClose={() => setActiveInspector(null)}
        >
          <div
            className="ods-inspector-panel"
            style={{ '--bp-accent': activeInspector.accent } as React.CSSProperties}
          >
            <div className="ods-inspector-head">
              <div className="ods-inspector-title-row">
                <span className="ods-inspector-badge">{activeInspector.title}</span>
                <strong>{section ? section.title : site.name}</strong>
                <span className="ods-bp-count-pill">{activeInspector.countLabel}</span>
              </div>
              <button
                type="button"
                className="ods-inspector-close"
                autoFocus
                onClick={() => setActiveInspector(null)}
              >
                <X size={14} /> Chiudi
              </button>
            </div>

            <div className="ods-inspector-body">
              {activeInspector.cardKey === 'tasks' &&
                (optionData.tasks.length === 0 ? (
                  <p className="ods-inspector-empty">Nessuna task in questo scope.</p>
                ) : (
                  optionData.tasks.map((t) => (
                    <div key={t.id} className="ods-inspector-item">
                      <span className={`ods-bp-check ${t.done ? 'is-done' : ''}`}>
                        {t.done ? <CheckCircle2 size={14} /> : <Circle size={14} />}
                      </span>
                      <div className="ods-inspector-item-main">
                        <span className={t.done ? 'is-done' : ''}>{t.text}</span>
                        {t.tag && <span className="ods-bp-row-meta">{t.tag}</span>}
                      </div>
                    </div>
                  ))
                ))}

              {activeInspector.cardKey === 'notes' &&
                (optionData.notes.length === 0 ? (
                  <p className="ods-inspector-empty">Nessuna nota in questo scope.</p>
                ) : (
                  optionData.notes.map((n) => (
                    <div key={n.id} className="ods-inspector-item is-block">
                      <div className="ods-inspector-item-top">
                        <strong>{n.dateLabel || n.tag || 'Nota'}</strong>
                        {n.tag && <span className="ods-bp-row-meta">{n.tag}</span>}
                      </div>
                      <p className="ods-inspector-note-text">{n.text}</p>
                    </div>
                  ))
                ))}

              {activeInspector.cardKey === 'howto' &&
                (optionData.howTos.length === 0 ? (
                  <p className="ods-inspector-empty">Nessuna guida "Come usarlo" in questo scope.</p>
                ) : (
                  optionData.howTos.map((h) => (
                    <div key={h.id} className="ods-inspector-item is-block">
                      <div className="ods-inspector-item-top">
                        <strong>{h.title}</strong>
                        {h.tag && <span className="ods-bp-row-meta">{h.tag}</span>}
                      </div>
                      {h.detail && <p className="ods-inspector-note-text">{h.detail}</p>}
                      {h.command && (
                        <button
                          type="button"
                          className="ods-inspector-cmd"
                          onClick={() => handleCopyCommand(h.command!)}
                        >
                          <code>{h.command}</code>
                          {copiedCmd === h.command ? <Check size={12} /> : <Copy size={12} />}
                        </button>
                      )}
                      {h.steps && h.steps.length > 0 && (
                        <ol className="ods-inspector-steps">
                          {h.steps.map((st) => (
                            <li key={st.id}>
                              <span>{st.text}</span>
                              {st.command && (
                                <button
                                  type="button"
                                  className="ods-inspector-cmd is-mini"
                                  onClick={() => handleCopyCommand(st.command!)}
                                >
                                  <code>{st.command}</code>
                                  {copiedCmd === st.command ? <Check size={11} /> : <Copy size={11} />}
                                </button>
                              )}
                            </li>
                          ))}
                        </ol>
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
                        </div>
                        {r.description && <p className="ods-inspector-note-text">{r.description}</p>}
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
                      <div className="ods-inspector-item-top">
                        <strong>{w.title || 'Workflow'}</strong>
                        {w.tag && <span className="ods-bp-row-meta">{w.tag}</span>}
                      </div>
                      {w.detail && <p className="ods-inspector-note-text">{w.detail}</p>}
                    </div>
                  ))
                ))}
            </div>
          </div>
        </NativeModalDialog>
      )}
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
