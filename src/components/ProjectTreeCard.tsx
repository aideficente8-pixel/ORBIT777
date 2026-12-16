import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  GitBranch,
  Check,
} from 'lucide-react';
import type { RealProject, RealTask } from '../types';
import { getFolderColorByDepth } from '../data/orbitCatalog';
import { OrbitWaveDecor } from '../ui/OrbitWaveDecor';

export interface ProjectTreeCardProps {
  project: RealProject;
  projectTasks: RealTask[];
  selectedNodeId: string;
  onSelectNode: (nodeId: string) => void;
  className?: string;
  title?: string;
  showWave?: boolean;
}

export const ProjectTreeCard: React.FC<ProjectTreeCardProps> = ({
  project,
  projectTasks,
  selectedNodeId,
  onSelectNode,
  className = '',
  title = 'Cartelle progetto',
  showWave = true,
}) => {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  // Reset when project changes
  useEffect(() => {
    setExpandedIds({});
  }, [project.id]);

  // Expand ancestors when a selected node is passed
  useEffect(() => {
    if (selectedNodeId && projectTasks.some((t) => t.id === selectedNodeId)) {
      const parentMap = new Map<string, string>();
      for (const t of projectTasks) {
        if (t.parentId) parentMap.set(t.id, t.parentId);
      }
      const ancestors: Record<string, boolean> = {};
      let curr = parentMap.get(selectedNodeId);
      while (curr && curr !== '__root__') {
        ancestors[curr] = true;
        curr = parentMap.get(curr);
      }
      setExpandedIds((prev) => ({ ...prev, ...ancestors }));

      setTimeout(() => {
        const el = document.getElementById(`tree-node-${selectedNodeId}`);
        el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }, 60);
    }
  }, [selectedNodeId, projectTasks]);

  const childrenByParent = useMemo(() => {
    const map = new Map<string, RealTask[]>();
    for (const t of projectTasks) {
      const pid = t.parentId || '__root__';
      const arr = map.get(pid) || [];
      arr.push(t);
      map.set(pid, arr);
    }
    return map;
  }, [projectTasks]);

  const rootFolders = useMemo(() => childrenByParent.get('__root__') || [], [childrenByParent]);

  const toggleFolder = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const collapseAllFolders = () => setExpandedIds({});

  const expandAllFolders = () => {
    const next: Record<string, boolean> = {};
    for (const t of projectTasks) {
      if ((childrenByParent.get(t.id) || []).length > 0) {
        next[t.id] = true;
      }
    }
    setExpandedIds(next);
  };

  const renderNodeStatusBadge = (node: RealTask) => {
    if (node.status === 'Completato' || node.progressPercentage === 100) {
      return (
        <span className="of4-tree-status is-done" title="Completato (100%)">
          <Check size={10} strokeWidth={3} />
        </span>
      );
    }
    if (node.status === 'In corso' || node.progressPercentage > 0) {
      return (
        <span className="of4-tree-status is-progress" title={`In corso (${node.progressPercentage}%)`}>
          ◐
        </span>
      );
    }
    return (
      <span className="of4-tree-status is-todo" title="Da iniziare">
        ○
      </span>
    );
  };

  const renderTreeNode = (node: RealTask, depth = 0): React.ReactNode => {
    const children = childrenByParent.get(node.id) || [];
    const hasChildren = children.length > 0;
    const isOpen = Boolean(expandedIds[node.id]);
    const isSelected = selectedNodeId === node.id;
    const nodeColor = getFolderColorByDepth(depth, hasChildren);

    return (
      <li key={node.id} className={`of4-tree-li depth-${depth}`}>
        <div
          id={`tree-node-${node.id}`}
          className={`of4-tree-row ${isSelected ? 'is-selected' : ''}`}
          style={
            isSelected
              ? { borderColor: nodeColor, boxShadow: `0 0 0 1px ${nodeColor}55` }
              : undefined
          }
        >
          {hasChildren ? (
            <button
              type="button"
              className="of4-tree-caret"
              aria-label={isOpen ? `Chiudi ${node.title}` : `Apri ${node.title}`}
              aria-expanded={isOpen}
              onClick={(e) => {
                e.stopPropagation();
                toggleFolder(node.id);
              }}
            >
              {isOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            </button>
          ) : (
            <span className="of4-tree-caret-spacer" />
          )}

          <button
            type="button"
            className="of4-tree-select"
            onClick={() => {
              onSelectNode(node.id);
              if (hasChildren) toggleFolder(node.id);
            }}
          >
            <span className="of4-tree-ico" style={{ color: nodeColor }}>
              {hasChildren ? (
                isOpen ? (
                  <FolderOpen size={13} />
                ) : (
                  <Folder size={13} />
                )
              ) : (
                <GitBranch size={13} />
              )}
            </span>
            {node.wbsCode && (
              <strong className="of4-tree-wbs" style={{ color: nodeColor }}>
                {node.wbsCode}
              </strong>
            )}
            <span className="of4-tree-title" title={node.title}>
              {node.title}
            </span>
            {renderNodeStatusBadge(node)}
          </button>
        </div>

        {hasChildren && isOpen && (
          <ul className="of4-tree-children">
            {children.map((ch) => renderTreeNode(ch, depth + 1))}
          </ul>
        )}
      </li>
    );
  };

  return (
    <aside className={`of4-card of4-tree-card ${className}`} aria-label={title}>
      {showWave && <OrbitWaveDecor variant="tree-corner" />}
      <header className="of4-card-head of4-tree-head">
        <div className="of4-card-title">
          <Folder size={15} className="of4-ico" />
          <h3>{title}</h3>
        </div>
        <div className="of4-tree-tools">
          <button type="button" onClick={collapseAllFolders} title="Chiudi tutte le cartelle">
            Chiudi
          </button>
          <button type="button" onClick={expandAllFolders} title="Espandi tutte le cartelle">
            Espandi
          </button>
        </div>
      </header>

      <div className="of4-tree-legend" aria-label="Legenda livelli cartelle">
        <span>
          <i style={{ background: '#FACC15' }} />
          L1 Oro
        </span>
        <span>
          <i style={{ background: '#D946EF' }} />
          L2 Ramo
        </span>
        <span>
          <i style={{ background: '#22D3EE' }} />
          Foglia
        </span>
        <span>
          <i style={{ background: '#22C55E' }} />
          L3
        </span>
        <span>
          <i style={{ background: '#F43F5E' }} />
          L4+
        </span>
      </div>

      <button
        type="button"
        className={`of4-tree-root-btn ${!selectedNodeId ? 'is-active' : ''}`}
        onClick={() => onSelectNode('')}
      >
        <FolderOpen size={14} />
        <span>{project.name}</span>
        <ChevronDown size={13} style={{ marginLeft: 'auto' }} />
      </button>

      <ul className="of4-tree-root-children">
        {rootFolders.map((folder) => renderTreeNode(folder, 0))}
      </ul>
    </aside>
  );
};
