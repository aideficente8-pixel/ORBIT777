import React, { useMemo, useState } from 'react';
import {
  Check,
  ExternalLink,
  FolderGit2,
  GitBranch,
  Layers,
  Maximize2,
  Minimize2,
  Plus,
  Search,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import type { CatalogResource, RealProject, RealTask } from '../types';
import {
  getAccentForProject,
  getFolderColorByDepth,
  getTaskDepth,
} from '../data/orbitCatalog';

interface SpatialCanvasViewProps {
  project: RealProject;
  projectTasks: RealTask[];
  catalog: CatalogResource[];
  selectedTaskId: string;
  onSelectTask: (taskId: string) => void;
  onOpenInStudioRami: (taskId: string) => void;
  onOpenBuilder: (parentTask: RealTask | null) => void;
  onToggleTaskDoneSandbox: (taskId: string) => void;
}

function renderCardIllustration(task: RealTask, accent: string, index: number) {
  const hay = `${task.wbsCode} ${task.title} ${task.description}`.toLowerCase();
  const variant =
    hay.includes('look') || hay.includes('overview') || hay.includes('ui') || hay.includes('layout') || hay.includes('dashboard')
      ? 'wireframe'
      : hay.includes('api') || hay.includes('database') || hay.includes('storage') || hay.includes('guardian') || hay.includes('mcp')
        ? 'code'
        : index % 3 === 0
          ? 'wireframe'
          : index % 3 === 1
            ? 'code'
            : 'analytics';

  if (variant === 'wireframe') {
    return (
      <svg viewBox="0 0 280 110" className="sp-card-art-svg">
        <defs>
          <linearGradient id={`grad-w-${task.id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity="0.32" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0.9" />
          </linearGradient>
        </defs>
        <rect width="280" height="110" rx="10" fill={`url(#grad-w-${task.id})`} />
        {/* 3 Floating mini UI panels like UX Wireframes in reference */}
        <rect x="14" y="16" width="76" height="78" rx="7" fill="rgba(15,23,42,0.78)" stroke={accent} strokeOpacity="0.55" strokeWidth="1.2" />
        <rect x="22" y="26" width="44" height="7" rx="3.5" fill={accent} fillOpacity="0.85" />
        <rect x="22" y="40" width="58" height="24" rx="4" fill="rgba(255,255,255,0.12)" />
        <rect x="22" y="72" width="36" height="6" rx="3" fill="rgba(255,255,255,0.28)" />

        <rect x="102" y="16" width="76" height="78" rx="7" fill="rgba(15,23,42,0.78)" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
        <rect x="110" y="26" width="60" height="14" rx="3" fill="rgba(255,255,255,0.16)" />
        <rect x="110" y="46" width="28" height="28" rx="4" fill={accent} fillOpacity="0.35" />
        <rect x="142" y="46" width="28" height="28" rx="4" fill="rgba(255,255,255,0.12)" />

        <rect x="190" y="16" width="76" height="78" rx="7" fill="rgba(15,23,42,0.78)" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
        <circle cx="228" cy="48" r="18" fill="none" stroke={accent} strokeWidth="4" strokeDasharray="78 110" />
        <rect x="206" y="75" width="44" height="7" rx="3.5" fill="rgba(255,255,255,0.3)" />
      </svg>
    );
  }

  if (variant === 'code') {
    return (
      <svg viewBox="0 0 280 110" className="sp-card-art-svg">
        <defs>
          <linearGradient id={`grad-c-${task.id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1e293b" stopOpacity="0.95" />
            <stop offset="100%" stopColor={accent} stopOpacity="0.28" />
          </linearGradient>
        </defs>
        <rect width="280" height="110" rx="10" fill={`url(#grad-c-${task.id})`} />
        <polygon points="145,14 258,34 218,96 108,76" fill="rgba(15,23,42,0.78)" stroke={accent} strokeOpacity="0.5" strokeWidth="1.2" />
        <rect x="34" y="22" width="118" height="66" rx="8" fill="rgba(255,255,255,0.92)" />
        <text x="54" y="59" fill="#0f172a" fontSize="22" fontWeight="800" fontFamily="IBM Plex Mono, monospace">
          {'<'}
          {'/>'}
        </text>
        <rect x="172" y="34" width="66" height="8" rx="4" fill={accent} />
        <rect x="172" y="50" width="48" height="7" rx="3.5" fill="rgba(255,255,255,0.35)" />
        <rect x="172" y="64" width="56" height="7" rx="3.5" fill="rgba(255,255,255,0.2)" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 280 110" className="sp-card-art-svg">
      <defs>
        <linearGradient id={`grad-a-${task.id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#312e81" stopOpacity="0.75" />
          <stop offset="100%" stopColor={accent} stopOpacity="0.35" />
        </linearGradient>
      </defs>
      <rect width="280" height="110" rx="10" fill={`url(#grad-a-${task.id})`} />
      {/* 3D Isometric / Spatial blocks */}
      <polygon points="60,88 110,44 156,88" fill={accent} fillOpacity="0.45" />
      <polygon points="116,92 172,30 226,92" fill="rgba(255,255,255,0.22)" stroke={accent} strokeOpacity="0.6" />
      <circle cx="225" cy="36" r="14" fill={accent} fillOpacity="0.7" />
      <rect x="22" y="20" width="84" height="22" rx="6" fill="rgba(15,23,42,0.7)" />
      <text x="32" y="35" fill="#fff" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
        ORBIT 777
      </text>
    </svg>
  );
}

export const SpatialCanvasView: React.FC<SpatialCanvasViewProps> = ({
  project,
  projectTasks,
  catalog,
  selectedTaskId,
  onSelectTask,
  onOpenInStudioRami,
  onOpenBuilder,
  onToggleTaskDoneSandbox,
}) => {
  const accent = getAccentForProject(project);

  // Root branches (Level 1)
  const rootBranches = useMemo(
    () => projectTasks.filter((t) => t.parentId === null),
    [projectTasks]
  );

  // Children map
  const childrenByParent = useMemo(() => {
    const map = new Map<string, RealTask[]>();
    for (const t of projectTasks) {
      if (!t.parentId) continue;
      const arr = map.get(t.parentId) || [];
      arr.push(t);
      map.set(t.parentId, arr);
    }
    return map;
  }, [projectTasks]);

  // Leaf tasks (Projects -> TASK distinction!)
  const leafTasks = useMemo(
    () => projectTasks.filter((t) => !(childrenByParent.get(t.id)?.length)),
    [projectTasks, childrenByParent]
  );

  // Active focused root branch in the organic mindmap
  const [focusedRootId, setFocusedRootId] = useState<string | null>(null);
  const [taskFilterMode, setTaskFilterMode] = useState<'all' | 'branch' | 'active' | 'done'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [layoutPreset, setLayoutPreset] = useState<'full-spatial' | 'mindmap-focus' | 'cards-focus'>('full-spatial');
  const [dashboardTab, setDashboardTab] = useState<'active' | 'branches' | 'leaves'>('active');

  const activeRootBranch = useMemo(() => {
    if (focusedRootId) {
      const found = rootBranches.find((r) => r.id === focusedRootId);
      if (found) return found;
    }
    // Check if selectedTaskId belongs to a root branch
    const byId = new Map(projectTasks.map((t) => [t.id, t]));
    let cur = byId.get(selectedTaskId);
    const seen = new Set<string>();
    while (cur?.parentId && !seen.has(cur.id)) {
      seen.add(cur.id);
      cur = byId.get(cur.parentId);
    }
    return cur || rootBranches[0] || null;
  }, [focusedRootId, rootBranches, projectTasks, selectedTaskId]);

  // Collect all descendant IDs of activeRootBranch
  const activeBranchTaskIds = useMemo(() => {
    const ids = new Set<string>();
    if (!activeRootBranch) return ids;
    const walk = (id: string) => {
      ids.add(id);
      for (const c of childrenByParent.get(id) || []) {
        walk(c.id);
      }
    };
    walk(activeRootBranch.id);
    return ids;
  }, [activeRootBranch, childrenByParent]);

  // Tasks displayed in the floating TASK OVERVIEW window
  const overviewCards = useMemo(() => {
    let pool = projectTasks;
    if (taskFilterMode === 'branch' && activeRootBranch) {
      pool = pool.filter((t) => activeBranchTaskIds.has(t.id));
    } else if (taskFilterMode === 'active') {
      pool = pool.filter((t) => t.status !== 'Completato');
    } else if (taskFilterMode === 'done') {
      pool = pool.filter((t) => t.status === 'Completato');
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      pool = pool.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.wbsCode.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q)
      );
    }
    return pool.slice(0, 12);
  }, [projectTasks, taskFilterMode, activeRootBranch, activeBranchTaskIds, searchQuery]);

  // Visible roots in the organic mindmap (up to 5 roots at a time, with selector if more)
  const [rootPage, setRootPage] = useState(0);
  const rootsPerPage = 5;
  const totalRootPages = Math.max(1, Math.ceil(rootBranches.length / rootsPerPage));
  const visibleRoots = useMemo(() => {
    const start = rootPage * rootsPerPage;
    return rootBranches.slice(start, start + rootsPerPage);
  }, [rootBranches, rootPage]);

  // Compute organic tree coordinates for SVG cubic Bézier curves
  const mindmapLayout = useMemo(() => {
    const rootNode = { x: 74, y: 245 };
    const l1Nodes: {
      task: RealTask;
      x: number;
      y: number;
      color: string;
      children: { task: RealTask; x: number; y: number; color: string }[];
    }[] = [];

    const allSubSlots: { l1Index: number; child: RealTask }[] = [];
    visibleRoots.forEach((r, idx) => {
      const directChildren = (childrenByParent.get(r.id) || []).slice(0, 3);
      if (directChildren.length === 0) {
        allSubSlots.push({ l1Index: idx, child: r });
      } else {
        directChildren.forEach((c) => allSubSlots.push({ l1Index: idx, child: c }));
      }
    });

    const totalRows = Math.max(visibleRoots.length, allSubSlots.length, 1);
    const canvasHeight = Math.max(490, totalRows * 56 + 60);
    rootNode.y = Math.round(canvasHeight / 2);

    let currentRow = 0;
    visibleRoots.forEach((r, idx) => {
      const directChildren = (childrenByParent.get(r.id) || []).slice(0, 3);
      const count = Math.max(1, directChildren.length);
      const startRow = currentRow;
      const endRow = currentRow + count - 1;
      const centerRow = (startRow + endRow) / 2;
      const y = Math.round(48 + centerRow * 54);
      const color = getFolderColorByDepth(0, directChildren.length > 0);

      const childNodes = directChildren.map((c, cIdx) => {
        const cy = Math.round(48 + (startRow + cIdx) * 54);
        const hasGrand = (childrenByParent.get(c.id) || []).length > 0;
        return {
          task: c,
          x: 410,
          y: cy,
          color: getFolderColorByDepth(1, hasGrand),
        };
      });

      l1Nodes.push({
        task: r,
        x: 222,
        y,
        color,
        children: childNodes,
      });

      currentRow += count;
    });

    return { rootNode, l1Nodes, canvasHeight };
  }, [visibleRoots, childrenByParent]);

  const completedCount = projectTasks.filter((t) => t.status === 'Completato').length;
  const inProgressCount = projectTasks.filter((t) => t.status === 'In corso').length;
  const todoCount = projectTasks.filter((t) => t.status === 'Da iniziare').length;

  return (
    <div className="spatial-stage">
      {/* Ambient Spatial Wallpaper Orbs */}
      <div className="spatial-wallpaper" aria-hidden="true">
        <div className="spatial-orb orb-1" style={{ background: accent }} />
        <div className="spatial-orb orb-2" />
        <div className="spatial-orb orb-3" />
      </div>

      {/* Spatial Top Control Strip */}
      <div className="spatial-hud-bar">
        <div className="spatial-hud-left">
          <span className="spatial-hud-pill">
            <Sparkles size={14} style={{ color: accent }} />
            <span>PROTOTIPO SPAZIALE 777 · {project.name}</span>
          </span>
          <span className="spatial-hud-hint">
            Albero Organico dei Rami + Finestre Fluttuanti Frosted Glass + Task Overview Visiva (Dati reali: {projectTasks.length} nodi)
          </span>
        </div>

        <div className="spatial-hud-actions">
          <div className="spatial-preset-group" role="group" aria-label="Layout Finestre Spaziali">
            <button
              className={`spatial-preset-btn ${layoutPreset === 'full-spatial' ? 'active' : ''}`}
              onClick={() => setLayoutPreset('full-spatial')}
            >
              <Layers size={13} /> 3 Finestre Fluttuanti
            </button>
            <button
              className={`spatial-preset-btn ${layoutPreset === 'mindmap-focus' ? 'active' : ''}`}
              onClick={() => setLayoutPreset('mindmap-focus')}
            >
              <GitBranch size={13} /> Focus Albero Organico
            </button>
            <button
              className={`spatial-preset-btn ${layoutPreset === 'cards-focus' ? 'active' : ''}`}
              onClick={() => setLayoutPreset('cards-focus')}
            >
              <Maximize2 size={13} /> Focus Task Overview
            </button>
          </div>

          <button
            className="spatial-cta-btn"
            onClick={() => onOpenBuilder(activeRootBranch)}
          >
            <Plus size={14} /> + Crea Task / Rami (FORM)
          </button>
        </div>
      </div>

      {/* Floating Windows Desktop Grid */}
      <div className={`spatial-desktop-grid preset-${layoutPreset}`}>
        {/* ====================================================
            LEFT COLUMN: 2 FLOATING WINDOWS (DASHBOARD + CODA TASK)
            ==================================================== */}
        {layoutPreset !== 'cards-focus' && (
          <div className="spatial-left-stack">
            {/* Floating Window 1: PROJECT DASHBOARD */}
            <section className="glass-window sp-dashboard-win" aria-label="Project Dashboard">
              <header className="glass-win-header">
                <div className="glass-win-title">
                  <span className="win-dot" style={{ background: accent }} />
                  <span>PROJECT DASHBOARD</span>
                </div>
                <div className="glass-win-controls">
                  <span className="win-code-tag">{project.code}</span>
                </div>
              </header>

              {/* Top Filter Pills like reference: Active [5] | Milestones [3] | Tasks [12] */}
              <div className="sp-dash-pills">
                <button
                  className={`sp-dash-pill ${dashboardTab === 'active' ? 'active' : ''}`}
                  onClick={() => setDashboardTab('active')}
                >
                  Attivi [{inProgressCount || rootBranches.length}]
                </button>
                <button
                  className={`sp-dash-pill ${dashboardTab === 'branches' ? 'active' : ''}`}
                  onClick={() => setDashboardTab('branches')}
                >
                  Rami [{rootBranches.length}]
                </button>
                <button
                  className={`sp-dash-pill ${dashboardTab === 'leaves' ? 'active' : ''}`}
                  onClick={() => setDashboardTab('leaves')}
                >
                  Task Finali [{leafTasks.length}]
                </button>
              </div>

              {/* Badges Bar */}
              <div className="sp-badges-strip">
                <div className="sp-badges-label">
                  <Check size={13} className="sp-badge-check" />
                  <span>Stato Nodi</span>
                </div>
                <div className="sp-badges-chips">
                  <span className="sp-chip chip-coral">#{todoCount}</span>
                  <span className="sp-chip chip-amber">#{inProgressCount}</span>
                  <span className="sp-chip chip-mint">{completedCount} ✓</span>
                </div>
              </div>

              {/* Real Root Branch Progress Bars */}
              <div className="sp-progress-list">
                {(dashboardTab === 'leaves' ? leafTasks.slice(0, 3) : rootBranches.slice(0, 3)).map(
                  (item, idx) => (
                    <div
                      key={item.id}
                      className="sp-progress-card"
                      onClick={() => {
                        onSelectTask(item.id);
                        if (!item.parentId) setFocusedRootId(item.id);
                      }}
                    >
                      <div className="sp-progress-row">
                        <span className="sp-progress-name">
                          {item.title}
                        </span>
                        <span className="sp-progress-pct">{item.progressPercentage}%</span>
                      </div>
                      <div className="sp-progress-track">
                        <div
                          className="sp-progress-fill"
                          style={{
                            width: `${Math.max(8, item.progressPercentage)}%`,
                            background: idx === 0 ? accent : idx === 1 ? '#34D399' : '#A78BFA',
                          }}
                        />
                      </div>
                    </div>
                  )
                )}
              </div>

              {/* Two Mini Visual Charts (Gantt Chart + Branch Activity) */}
              <div className="sp-mini-charts-row">
                <div className="sp-mini-chart-card">
                  <svg viewBox="0 0 120 62" className="sp-mini-svg">
                    <line x1="20" y1="6" x2="20" y2="54" stroke="currentColor" strokeOpacity="0.15" />
                    <line x1="55" y1="6" x2="55" y2="54" stroke="currentColor" strokeOpacity="0.15" />
                    <line x1="90" y1="6" x2="90" y2="54" stroke="currentColor" strokeOpacity="0.15" />
                    <rect x="14" y="10" width="38" height="8" rx="4" fill="#38BDF8" />
                    <rect x="34" y="23" width="44" height="8" rx="4" fill="#34D399" />
                    <rect x="52" y="36" width="48" height="8" rx="4" fill="#818CF8" />
                  </svg>
                  <span className="sp-mini-chart-label">Timeline Rami</span>
                </div>

                <div className="sp-mini-chart-card">
                  <svg viewBox="0 0 120 62" className="sp-mini-svg">
                    <rect x="16" y="30" width="10" height="24" rx="3" fill="#38BDF8" fillOpacity="0.7" />
                    <rect x="32" y="16" width="10" height="38" rx="3" fill="#38BDF8" />
                    <rect x="48" y="24" width="10" height="30" rx="3" fill="#34D399" />
                    <rect x="64" y="10" width="10" height="44" rx="3" fill={accent} />
                    <rect x="80" y="20" width="10" height="34" rx="3" fill="#818CF8" />
                    <rect x="96" y="28" width="10" height="26" rx="3" fill="#38BDF8" fillOpacity="0.6" />
                  </svg>
                  <span className="sp-mini-chart-label">Densità WBS</span>
                </div>
              </div>
            </section>

            {/* Floating Window 2: CODA ESECUTIVA (Projects -> TASK) */}
            <section className="glass-window sp-collab-win" aria-label="Projects Task Queue">
              <header className="glass-win-header">
                <div className="glass-win-title">
                  <span>PROJECTS → TASK (RAMI FINALI)</span>
                </div>
                <span className="sp-status-dropdown-pill">
                  <span className="dot-live" /> {leafTasks.length} foglie
                </span>
              </header>

              <div className="sp-task-table-head">
                <span>Task Finale (WBS)</span>
                <span>Stato</span>
              </div>

              <div className="sp-task-table-body">
                {leafTasks.slice(0, 6).map((lt, i) => {
                  const isDone = lt.status === 'Completato';
                  const barColor = isDone
                    ? '#34D399'
                    : lt.status === 'In corso'
                      ? accent
                      : '#818CF8';
                  return (
                    <div
                      key={lt.id}
                      className={`sp-task-table-row ${selectedTaskId === lt.id ? 'selected' : ''}`}
                      onClick={() => onSelectTask(lt.id)}
                    >
                      <button
                        type="button"
                        className={`sp-row-check ${isDone ? 'checked' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleTaskDoneSandbox(lt.id);
                        }}
                        title="Spunta in Sandbox 777 (sola lettura su v1)"
                      >
                        {isDone && <Check size={11} strokeWidth={3} />}
                      </button>
                      <span className={`sp-row-title ${isDone ? 'done' : ''}`}>
                        {lt.title}
                      </span>
                      <div className="sp-row-bar-track">
                        <div
                          className="sp-row-bar-fill"
                          style={{
                            width: `${isDone ? 100 : Math.max(25, lt.progressPercentage || ((i % 3) + 1) * 25)}%`,
                            background: barColor,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* ====================================================
            CENTER FLOATING WINDOW: ORGANIC MINDMAP TREE
            ==================================================== */}
        <section className="glass-window sp-mindmap-win" aria-label="Albero Organico dei Rami">
          <header className="glass-win-header">
            <div className="glass-win-title">
              <FolderGit2 size={16} style={{ color: accent }} />
              <span>{project.name} · ALBERO ORGANICO DEI RAMI</span>
              {activeRootBranch && (
                <span className="sp-focused-branch-chip">
                  Focus: {activeRootBranch.title}
                </span>
              )}
            </div>

            <div className="glass-win-controls">
              {totalRootPages > 1 && (
                <div className="sp-page-switcher">
                  <button
                    type="button"
                    className="sp-page-btn"
                    onClick={() => setRootPage((p) => (p - 1 + totalRootPages) % totalRootPages)}
                  >
                    ‹
                  </button>
                  <span>
                    Rami {rootPage * rootsPerPage + 1}–
                    {Math.min(rootBranches.length, (rootPage + 1) * rootsPerPage)} / {rootBranches.length}
                  </span>
                  <button
                    type="button"
                    className="sp-page-btn"
                    onClick={() => setRootPage((p) => (p + 1) % totalRootPages)}
                  >
                    ›
                  </button>
                </div>
              )}
              <button
                type="button"
                className="sp-win-action-btn"
                onClick={() => onOpenInStudioRami(selectedTaskId || activeRootBranch?.id || '')}
                title="Apri nodo selezionato in Studio Rami (Lettura calma + Form 4 Step)"
              >
                Apri Studio Rami →
              </button>
            </div>
          </header>

          <div className="sp-mindmap-viewport">
            <div
              className="sp-mindmap-stage"
              style={{ height: mindmapLayout.canvasHeight }}
            >
              {/* Curved Organic SVG Bézier Connectors */}
              <svg
                className="sp-mindmap-svg"
                viewBox={`0 0 640 ${mindmapLayout.canvasHeight}`}
                preserveAspectRatio="none"
              >
                {mindmapLayout.l1Nodes.map((l1) => {
                  const isRootFocused = activeRootBranch?.id === l1.task.id;
                  const startX = mindmapLayout.rootNode.x + 58;
                  const startY = mindmapLayout.rootNode.y;
                  const endX = l1.x - 52;
                  const endY = l1.y;
                  const c1X = startX + (endX - startX) * 0.48;
                  const c2X = startX + (endX - startX) * 0.52;
                  const d = `M ${startX} ${startY} C ${c1X} ${startY}, ${c2X} ${endY}, ${endX} ${endY}`;

                  return (
                    <g key={`path-${l1.task.id}`}>
                      <path
                        d={d}
                        fill="none"
                        stroke={isRootFocused ? accent : l1.color}
                        strokeWidth={isRootFocused ? 2.6 : 1.7}
                        strokeOpacity={isRootFocused ? 0.95 : 0.45}
                      />
                      {l1.children.map((ch) => {
                        const csX = l1.x + 56;
                        const csY = l1.y;
                        const ceX = ch.x - 74;
                        const ceY = ch.y;
                        const cc1X = csX + (ceX - csX) * 0.45;
                        const cc2X = csX + (ceX - csX) * 0.55;
                        const cd = `M ${csX} ${csY} C ${cc1X} ${csY}, ${cc2X} ${ceY}, ${ceX} ${ceY}`;
                        const isChildSelected = selectedTaskId === ch.task.id;
                        return (
                          <path
                            key={`cpath-${ch.task.id}`}
                            d={cd}
                            fill="none"
                            stroke={isChildSelected || isRootFocused ? ch.color : 'currentColor'}
                            strokeWidth={isChildSelected || isRootFocused ? 2.2 : 1.4}
                            strokeOpacity={isChildSelected || isRootFocused ? 0.88 : 0.3}
                          />
                        );
                      })}
                    </g>
                  );
                })}
              </svg>

              {/* Root Project Pill Node */}
              <button
                type="button"
                className="sp-node-root"
                style={{
                  left: mindmapLayout.rootNode.x,
                  top: mindmapLayout.rootNode.y,
                  borderColor: accent,
                }}
                onClick={() => {
                  setFocusedRootId(null);
                  setTaskFilterMode('all');
                }}
              >
                <span className="sp-node-root-code">{project.code}</span>
                <span className="sp-node-root-name">{project.name}</span>
              </button>

              {/* Level 1 Macro-Branch Pills */}
              {mindmapLayout.l1Nodes.map((l1) => {
                const isFocused = activeRootBranch?.id === l1.task.id;
                return (
                  <React.Fragment key={l1.task.id}>
                    <button
                      type="button"
                      className={`sp-node-l1 ${isFocused ? 'focused' : ''}`}
                      style={{
                        left: l1.x,
                        top: l1.y,
                        borderColor: isFocused ? accent : l1.color,
                      }}
                      onClick={() => {
                        setFocusedRootId(l1.task.id);
                        onSelectTask(l1.task.id);
                        setTaskFilterMode('branch');
                      }}
                      title={`${l1.task.wbsCode} · ${l1.task.title} (${l1.task.progressPercentage}%)`}
                    >
                      <span className="sp-l1-dot" style={{ background: l1.color }} />
                      <span className="sp-l1-title">{l1.task.title}</span>
                    </button>

                    {/* Level 2 Sub-Branch Cards with Mini Progress Bar */}
                    {l1.children.map((ch) => {
                      const isSelected = selectedTaskId === ch.task.id;
                      const pct = ch.task.progressPercentage;
                      return (
                        <button
                          key={ch.task.id}
                          type="button"
                          className={`sp-node-l2 ${isSelected ? 'selected' : ''}`}
                          style={{
                            left: ch.x,
                            top: ch.y,
                            borderColor: isSelected ? accent : undefined,
                          }}
                          onClick={() => {
                            setFocusedRootId(l1.task.id);
                            onSelectTask(ch.task.id);
                          }}
                          title={`${ch.task.wbsCode} · ${ch.task.title}`}
                        >
                          <div className="sp-node-l2-top">
                            <span
                              className="sp-l1-dot"
                              style={{ background: ch.color }}
                            />
                            <span className="sp-node-l2-label">{ch.task.title}</span>
                          </div>
                          <div className="sp-node-l2-track">
                            <div
                              className="sp-node-l2-fill"
                              style={{
                                width: `${Math.max(14, pct)}%`,
                                background: ch.color,
                              }}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        </section>

        {/* ====================================================
            RIGHT FOREGROUND FLOATING WINDOW: TASK OVERVIEW
            ==================================================== */}
        {layoutPreset !== 'mindmap-focus' && (
          <section className="glass-window sp-overview-win" aria-label="Task Overview">
            <header className="glass-win-header">
              <div className="glass-win-title">
                <Target size={16} style={{ color: accent }} />
                <span>TASK OVERVIEW</span>
              </div>
              <div className="glass-win-controls">
                <button
                  type="button"
                  className="sp-win-icon-btn"
                  onClick={() =>
                    setLayoutPreset(layoutPreset === 'cards-focus' ? 'full-spatial' : 'cards-focus')
                  }
                  title="Espandi / Ripristina finestra Task Overview"
                >
                  {layoutPreset === 'cards-focus' ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                </button>
              </div>
            </header>

            {/* Filter Pills + Search Bar like reference image */}
            <div className="sp-overview-toolbar">
              <div className="sp-overview-pills">
                <button
                  type="button"
                  className={`sp-ov-pill ${taskFilterMode === 'all' ? 'active' : ''}`}
                  onClick={() => setTaskFilterMode('all')}
                >
                  Tutti [{projectTasks.length}]
                </button>
                {activeRootBranch && (
                  <button
                    type="button"
                    className={`sp-ov-pill ${taskFilterMode === 'branch' ? 'active' : ''}`}
                    onClick={() => setTaskFilterMode('branch')}
                  >
                    Ramo Attivo [{activeBranchTaskIds.size}]
                  </button>
                )}
                <button
                  type="button"
                  className={`sp-ov-pill ${taskFilterMode === 'active' ? 'active' : ''}`}
                  onClick={() => setTaskFilterMode('active')}
                >
                  In Corso / Da Fare [{projectTasks.length - completedCount}]
                </button>
                <button
                  type="button"
                  className={`sp-ov-pill ${taskFilterMode === 'done' ? 'active' : ''}`}
                  onClick={() => setTaskFilterMode('done')}
                >
                  Completati [{completedCount}]
                </button>
              </div>

              <div className="sp-overview-search">
                <Search size={13} />
                <input
                  type="text"
                  placeholder="Filtra task, WBS..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            {/* Visual Cards Grid */}
            <div className="sp-overview-cards-grid">
              {overviewCards.map((task, idx) => {
                const isSelected = selectedTaskId === task.id;
                const depth = getTaskDepth(task.wbsCode);
                const hasChildren = (childrenByParent.get(task.id) || []).length > 0;
                const folderColor = getFolderColorByDepth(depth, hasChildren);
                const linkedResCount = task.formResourceIds?.length || 0;
                const formSectionsCount = task.formContent
                  ? Object.values(task.formContent).filter(Boolean).length
                  : 0;

                return (
                  <article
                    key={task.id}
                    className={`sp-visual-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => onSelectTask(task.id)}
                  >
                    {/* Visual Graphic Preview Header */}
                    <div className="sp-visual-card-media">
                      {renderCardIllustration(task, folderColor, idx)}
                      <div className="sp-visual-card-badges">
                        <span
                          className={`sp-status-pill status-${
                            task.status === 'Completato'
                              ? 'done'
                              : task.status === 'In corso'
                                ? 'progress'
                                : 'todo'
                          }`}
                        >
                          {task.status}
                        </span>
                        <span className="sp-wbs-pill">
                          {hasChildren ? 'Ramo' : 'Task'}
                        </span>
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="sp-visual-card-body">
                      <h4 className="sp-visual-card-title">{task.title}</h4>
                      <p className="sp-visual-card-desc">
                        {task.description ||
                          task.formContent?.purpose ||
                          `Nodo operativo ${task.wbsCode} del progetto ${project.name}. Clicca per aprire i 4 passi del metodo FORM.`}
                      </p>

                      {/* Metadata Tags */}
                      <div className="sp-visual-card-tags">
                        <span className="sp-mini-tag">
                          {hasChildren ? 'Cartella / Ramo' : 'Task Finale'}
                        </span>
                        {formSectionsCount > 0 && (
                          <span className="sp-mini-tag tag-accent">
                            FORM {formSectionsCount}/8
                          </span>
                        )}
                        {linkedResCount > 0 && (
                          <span className="sp-mini-tag">
                            {linkedResCount} Risorse Hub
                          </span>
                        )}
                      </div>

                      {/* Progress Bar + Footer */}
                      <div className="sp-visual-card-footer">
                        <div className="sp-visual-track">
                          <div
                            className="sp-visual-fill"
                            style={{
                              width: `${task.progressPercentage}%`,
                              background: folderColor,
                            }}
                          />
                        </div>
                        <div className="sp-visual-footer-row">
                          <button
                            type="button"
                            className="sp-card-jump-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenInStudioRami(task.id);
                            }}
                          >
                            Studio Rami <ExternalLink size={11} />
                          </button>
                          <span className="sp-visual-pct">{task.progressPercentage}%</span>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}

              {/* Quick + Add Visual Slot Card (like bottom middle card in reference image) */}
              <button
                type="button"
                className="sp-visual-card sp-visual-card-add"
                onClick={() => onOpenBuilder(activeRootBranch)}
              >
                <div className="sp-add-badge">Metodo FORM · 4 Step</div>
                <div className="sp-add-circle">
                  <Plus size={22} />
                </div>
                <span className="sp-add-label">
                  + Nuovo Ramo o Task in {activeRootBranch ? activeRootBranch.wbsCode : project.name}
                </span>
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
