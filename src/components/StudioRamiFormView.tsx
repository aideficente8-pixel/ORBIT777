import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Edit3,
  ExternalLink,
  FileText,
  Folder,
  FolderOpen,
  GitBranch,
  Layers,
  Link2,
  ListChecks,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  Unlock,
  X,
  Zap,
} from 'lucide-react';
import type {
  CatalogResource,
  FormSectionKey,
  RealProject,
  RealTask,
} from '../types';
import {
  getFolderColorByDepth,
  getStarterFormForTopic,
  getTaskDepth,
  suggestResourcesForQuery,
} from '../data/orbitCatalog';

export interface StudioRamiFormViewProps {
  isGlobalOrbitFormMode?: boolean;
  activeProject: RealProject;
  provaProject?: RealProject;
  allTasks: RealTask[];
  catalog: CatalogResource[];
  selectedTaskId: string;
  onSelectTask: (taskId: string) => void;
  onSwitchFormScope?: (useProvaGlobalForm: boolean) => void;
  onUpdateFormSectionSandbox: (
    taskId: string,
    key: FormSectionKey,
    value: string
  ) => void;
  onToggleApproveFormSandbox: (taskId: string) => void;
  onToggleResourceLinkSandbox: (taskId: string, resourceId: string) => void;
  onToggleChecklistItemSandbox: (taskId: string, checkId: string) => void;
  onAddChecklistItemSandbox: (taskId: string, text: string) => void;
  onToggleTaskDoneSandbox: (taskId: string) => void;
  onOpenBuilder: (parentTask: RealTask | null) => void;
  onOpenAskSourceDrawer: () => void;
  onCloseStudioEditor?: () => void;
}

type StudioTabId = 'overview' | 'procedure' | 'resources' | 'checklist' | 'subnodes';

const STUDIO_TABS: Array<{ id: StudioTabId; label: string; icon: React.ReactNode }> = [
  { id: 'overview', label: 'Panoramica & Scopo', icon: <Target size={14} /> },
  { id: 'procedure', label: 'Come farlo Step-by-Step', icon: <BookOpen size={14} /> },
  { id: 'resources', label: 'Risorse Collegate', icon: <Link2 size={14} /> },
  { id: 'checklist', label: 'Checklist Operativa', icon: <ListChecks size={14} /> },
  { id: 'subnodes', label: 'Verifiche & Sotto-Rami', icon: <ShieldCheck size={14} /> },
];

export const StudioRamiFormView: React.FC<StudioRamiFormViewProps> = ({
  isGlobalOrbitFormMode,
  activeProject,
  allTasks,
  catalog,
  selectedTaskId,
  onSelectTask,
  onUpdateFormSectionSandbox,
  onToggleApproveFormSandbox,
  onToggleResourceLinkSandbox,
  onToggleChecklistItemSandbox,
  onAddChecklistItemSandbox,
  onToggleTaskDoneSandbox,
  onOpenBuilder,
  onOpenAskSourceDrawer,
  onCloseStudioEditor,
}) => {
  const targetProject = activeProject;
  const projectTasks = useMemo(
    () => allTasks.filter((t) => t.projectId === targetProject.id),
    [allTasks, targetProject.id]
  );

  const [treeSearch, setTreeSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Da iniziare' | 'In corso' | 'Completato'>('all');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [activeTab, setActiveTab] = useState<StudioTabId>('overview');
  const [editingField, setEditingField] = useState<FormSectionKey | null>(null);
  const [editValue, setEditValue] = useState('');
  const [newCheckText, setNewCheckText] = useState('');
  const [toast, setToast] = useState('');

  // Reset expanded state on project change
  useEffect(() => {
    setExpandedIds({});
  }, [targetProject.id]);

  const childrenByParent = useMemo(() => {
    const map = new Map<string, RealTask[]>();
    for (const t of projectTasks) {
      const pid = t.parentId || '__root__';
      const list = map.get(pid) || [];
      list.push(t);
      map.set(pid, list);
    }
    return map;
  }, [projectTasks]);

  const selectedTask = useMemo(() => {
    const found = projectTasks.find((t) => t.id === selectedTaskId);
    if (found) return found;
    return projectTasks[0] || null;
  }, [projectTasks, selectedTaskId]);

  // Starter guide fallback merged with saved content
  const effectiveFormContent = useMemo<Record<FormSectionKey, string>>(() => {
    if (!selectedTask) {
      return {
        purpose: '',
        features: '',
        procedure: '',
        dontForget: '',
        resources: '',
        alternatives: '',
        visuals: '',
        ideas: '',
      };
    }
    const starter = getStarterFormForTopic(selectedTask.title, selectedTask.wbsCode);
    const saved = selectedTask.formContent || {};
    return {
      purpose: saved.purpose || selectedTask.description || starter.purpose || '',
      features: saved.features || starter.features || '',
      procedure: saved.procedure || starter.procedure || '',
      dontForget: saved.dontForget || starter.dontForget || '',
      resources: saved.resources || starter.resources || '',
      alternatives: saved.alternatives || starter.alternatives || '',
      visuals: saved.visuals || starter.visuals || '',
      ideas: saved.ideas || selectedTask.notes || starter.ideas || '',
    };
  }, [selectedTask]);

  const catalogById = useMemo(
    () => new Map(catalog.map((r) => [r.id, r])),
    [catalog]
  );

  const linkedResources = useMemo(() => {
    if (!selectedTask) return [];
    const ids = selectedTask.formResourceIds || [];
    return ids
      .map((id) => catalogById.get(id))
      .filter((r): r is CatalogResource => Boolean(r));
  }, [selectedTask, catalogById]);

  const suggestedResources = useMemo(() => {
    if (!selectedTask) return [];
    const linkedSet = new Set(selectedTask.formResourceIds || []);
    return suggestResourcesForQuery(
      `${selectedTask.wbsCode} ${selectedTask.title} ${selectedTask.description}`,
      catalog,
      selectedTask.formResourceIds || []
    )
      .filter(
        (r) =>
          !linkedSet.has(r.id) &&
          !r.id.startsWith('orbit:builtin:personal-design-') &&
          r.kind !== 'personal-design'
      )
      .slice(0, 4);
  }, [selectedTask, catalog]);

  // Breadcrumb path for selectedTask
  const breadcrumbNodes = useMemo(() => {
    if (!selectedTask) return [];
    const byId = new Map(projectTasks.map((t) => [t.id, t]));
    const chain: RealTask[] = [];
    let cur: RealTask | undefined = selectedTask;
    const seen = new Set<string>();
    while (cur && !seen.has(cur.id)) {
      seen.add(cur.id);
      chain.unshift(cur);
      cur = cur.parentId ? byId.get(cur.parentId) : undefined;
    }
    return chain;
  }, [selectedTask, projectTasks]);

  // Auto-expand ancestor folders of the selected task so it is always visible in the left tree
  useEffect(() => {
    if (!breadcrumbNodes.length) return;
    setExpandedIds((prev) => {
      const next = { ...prev };
      let changed = false;
      for (const node of breadcrumbNodes) {
        if ((childrenByParent.get(node.id) || []).length > 0 && !next[node.id]) {
          next[node.id] = true;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [breadcrumbNodes, childrenByParent]);

  const directSubTasks = useMemo(
    () => (selectedTask ? childrenByParent.get(selectedTask.id) || [] : []),
    [selectedTask, childrenByParent]
  );

  // Toggle single folder
  const toggleNodeExpand = (nodeId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setExpandedIds((prev) => {
      const isCurrentlyOpen = Boolean(prev[nodeId]);
      if (isCurrentlyOpen) {
        const next = { ...prev };
        delete next[nodeId];
        return next;
      }
      return { ...prev, [nodeId]: true };
    });
  };

  const collapseAllFolders = () => setExpandedIds({});

  const expandAllFolders = () => {
    const allFolderIds: Record<string, boolean> = {};
    for (const t of projectTasks) {
      const children = childrenByParent.get(t.id) || [];
      if (children.length > 0) {
        allFolderIds[t.id] = true;
      }
    }
    setExpandedIds(allFolderIds);
  };

  const startEditField = (field: FormSectionKey) => {
    setEditingField(field);
    setEditValue(effectiveFormContent[field] || '');
  };

  const saveEditField = () => {
    if (!selectedTask || !editingField) return;
    onUpdateFormSectionSandbox(selectedTask.id, editingField, editValue);
    setEditingField(null);
    setToast(`Campo aggiornato nel form!`);
    setTimeout(() => setToast(''), 2000);
  };

  const handleAddCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask || !newCheckText.trim()) return;
    onAddChecklistItemSandbox(selectedTask.id, newCheckText.trim());
    setNewCheckText('');
    setToast('Sotto-passaggio aggiunto!');
    setTimeout(() => setToast(''), 2000);
  };

  // Completion stats
  const completedTasksCount = useMemo(
    () => projectTasks.filter((t) => t.status === 'Completato').length,
    [projectTasks]
  );

  // Parse feature bullet points
  const featureList = useMemo(() => {
    const raw = effectiveFormContent.features;
    if (!raw) return [];
    return raw
      .split('\n')
      .map((s) => s.replace(/^[•\-\*]\s*/, '').trim())
      .filter(Boolean);
  }, [effectiveFormContent.features]);

  // Parse procedure steps
  const procedureSteps = useMemo(() => {
    const raw = effectiveFormContent.procedure;
    if (!raw) return [];
    return raw
      .split('\n')
      .map((s) => s.replace(/^\d+[\.\)]\s*/, '').trim())
      .filter(Boolean);
  }, [effectiveFormContent.procedure]);

  // Render tree nodes recursively
  const renderTreeNodes = (parentId: string | null, depth: number): React.ReactNode => {
    const key = parentId || '__root__';
    const nodes = childrenByParent.get(key) || [];
    if (!nodes.length) return null;

    return nodes.map((node) => {
      const children = childrenByParent.get(node.id) || [];
      const hasChildren = children.length > 0;
      const isExpanded = Boolean(expandedIds[node.id]);
      const isSelected = selectedTask?.id === node.id;
      const folderColor = getFolderColorByDepth(depth, hasChildren);

      // Search filter
      if (treeSearch.trim()) {
        const q = treeSearch.toLowerCase();
        const matches =
          node.title.toLowerCase().includes(q) ||
          node.wbsCode.toLowerCase().includes(q) ||
          Boolean(node.description && node.description.toLowerCase().includes(q));
        if (!matches && !hasChildren) return null;
      }

      // Status filter
      if (statusFilter !== 'all' && node.status !== statusFilter && !hasChildren) {
        return null;
      }

      return (
        <div key={node.id} className="tree-node-group">
          <div
            className={`bf-tree-item ${isSelected ? 'is-selected' : ''}`}
            style={{ paddingLeft: `${8 + depth * 14}px` }}
            onClick={() => {
              onSelectTask(node.id);
              if (hasChildren && !isExpanded) {
                setExpandedIds((prev) => ({ ...prev, [node.id]: true }));
              }
            }}
          >
            {hasChildren ? (
              <button
                type="button"
                className="bf-quick-btn"
                style={{ padding: 0 }}
                onClick={(e) => toggleNodeExpand(node.id, e)}
              >
                {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              </button>
            ) : (
              <span style={{ width: 13 }} />
            )}

            <span
              style={{
                color: folderColor,
                display: 'inline-flex',
                alignItems: 'center',
                flexShrink: 0,
              }}
            >
              {hasChildren ? (
                isExpanded ? <FolderOpen size={13} /> : <Folder size={13} />
              ) : (
                <GitBranch size={12} />
              )}
            </span>

            <span
              className="bf-tree-wbs"
              style={{
                color: folderColor,
                borderColor: `${folderColor}44`,
              }}
            >
              {node.wbsCode}
            </span>

            <span className="bf-tree-title">{node.title}</span>

            {node.status === 'Completato' ? (
              <span style={{ color: '#39ff14', fontSize: 11, fontWeight: 800 }}>✓</span>
            ) : node.status === 'In corso' || (node.checklist && node.checklist.some((c) => c.done)) ? (
              <span style={{ color: '#22d3ee', fontSize: 10 }}>◐</span>
            ) : (
              <span style={{ color: '#64748b', fontSize: 9 }}>○</span>
            )}
          </div>

          {hasChildren && isExpanded && renderTreeNodes(node.id, depth + 1)}
        </div>
      );
    });
  };

  return (
    <div className="bf-shell">
      {/* Toast Notifica */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            right: 28,
            zIndex: 9999,
            background: 'rgba(57, 255, 20, 0.95)',
            color: '#050811',
            padding: '9px 18px',
            borderRadius: 8,
            fontWeight: 700,
            fontSize: 13,
            boxShadow: '0 4px 20px rgba(57, 255, 20, 0.4)',
          }}
        >
          ✓ {toast}
        </div>
      )}

      {/* ── PANNELLO SINISTRO: ALBERO WBS PROGETTO ── */}
      <aside className="bf-tree-aside">
        <header className="bf-tree-head">
          <div className="bf-tree-header-top">
            <span className="bf-tree-badge-title" style={{ whiteSpace: 'nowrap' }}>
              <Sparkles size={13} /> Studio Rami · {targetProject.code}
            </span>
            <span className="bf-tree-count-pill" style={{ whiteSpace: 'nowrap' }}>
              {completedTasksCount}/{projectTasks.length} nodi
            </span>
          </div>

          <div style={{ fontSize: 13, fontWeight: 700, color: '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {targetProject.name}
          </div>

          {/* Filtro Stato Rapido */}
          <div className="bf-status-filter-group">
            {(['all', 'Da iniziare', 'In corso', 'Completato'] as const).map((st) => (
              <button
                key={st}
                type="button"
                className={`bf-status-filter-btn ${statusFilter === st ? 'is-active' : ''}`}
                onClick={() => setStatusFilter(st)}
              >
                {st === 'all' ? 'Tutte' : st}
              </button>
            ))}
          </div>
        </header>

        {/* Ricerca e Azioni Rapide */}
        <div className="bf-tree-controls">
          <div className="bf-search-box">
            <Search size={14} color="#64748b" />
            <input
              type="text"
              placeholder="Cerca cartella, WBS o task..."
              value={treeSearch}
              onChange={(e) => setTreeSearch(e.target.value)}
            />
          </div>

          <div className="bf-tree-quick-tools">
            <button type="button" className="bf-quick-btn" onClick={collapseAllFolders}>
              <Folder size={11} /> Chiudi tutto
            </button>
            <button type="button" className="bf-quick-btn" onClick={expandAllFolders}>
              <FolderOpen size={11} /> Espandi tutto
            </button>
          </div>
        </div>

        {/* Legenda Livelli Cartella */}
        <div className="bf-tree-legend">
          <span><i style={{ background: '#FACC15' }} /> L1 Oro</span>
          <span><i style={{ background: '#D946EF' }} /> L2 Ramo</span>
          <span><i style={{ background: '#22C55E' }} /> L3 Smeraldo</span>
          <span><i style={{ background: '#F43F5E' }} /> L4+ Foglia</span>
        </div>

        {/* Scroll Nodi Albero Reale */}
        <div className="bf-tree-scroll">
          {renderTreeNodes(null, 0)}
        </div>

        {/* Footer Albero: Nuovo Ramo */}
        <footer className="bf-tree-footer">
          <button
            type="button"
            className="bf-create-btn"
            onClick={() => onOpenBuilder(selectedTask)}
          >
            <Plus size={15} /> + Nuovo Ramo / Task Finale
          </button>
        </footer>
      </aside>

      {/* ── PANNELLO DESTRO: WORKBENCH SCHEDA & BENTO CARDS ── */}
      <main className="bf-content-main">
        {selectedTask ? (
          <>
            {/* Header del Nodo Selezionato */}
            <header className="bf-node-hero">
              <div className="bf-hero-left">
                <div className="bf-hero-crumb">
                  <span>{targetProject.name}</span>
                  {breadcrumbNodes.map((b) => (
                    <React.Fragment key={b.id}>
                      <span>›</span>
                      <span
                        className={b.id === selectedTask.id ? 'active' : ''}
                        onClick={() => onSelectTask(b.id)}
                        style={{ cursor: 'pointer' }}
                        title={`Vai a WBS ${b.wbsCode} · ${b.title}`}
                      >
                        {b.wbsCode} {b.title}
                      </span>
                    </React.Fragment>
                  ))}
                </div>

                <div className="bf-hero-title-row">
                  <span
                    className="bf-wbs-hero-badge"
                    style={{
                      color: getFolderColorByDepth(getTaskDepth(selectedTask.wbsCode), directSubTasks.length > 0),
                      borderColor: `${getFolderColorByDepth(getTaskDepth(selectedTask.wbsCode), directSubTasks.length > 0)}55`,
                      background: `${getFolderColorByDepth(getTaskDepth(selectedTask.wbsCode), directSubTasks.length > 0)}1A`,
                    }}
                  >
                    WBS {selectedTask.wbsCode}
                  </span>
                  <h1 className="bf-hero-h1">{selectedTask.title}</h1>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: 6,
                      background: selectedTask.status === 'Completato' ? 'rgba(57, 255, 20, 0.15)' : 'rgba(255, 255, 255, 0.06)',
                      color: selectedTask.status === 'Completato' ? '#39ff14' : '#cbd5e1',
                    }}
                  >
                    {selectedTask.status} · {selectedTask.progressPercentage}%
                  </span>
                </div>
              </div>

              <div className="bf-hero-actions">
                <button
                  type="button"
                  className={`bf-hero-action-btn ${selectedTask.formApproved ? 'is-primary' : ''}`}
                  onClick={() => onToggleApproveFormSandbox(selectedTask.id)}
                  title="Approva e proteggi i contenuti di questa scheda da modifiche accidentali"
                >
                  {selectedTask.formApproved ? <Lock size={12} /> : <Unlock size={12} />}
                  {selectedTask.formApproved ? 'Approvata (Protetta)' : 'Segna Approvata'}
                </button>

                <button
                  type="button"
                  className="bf-hero-action-btn"
                  onClick={() => onToggleTaskDoneSandbox(selectedTask.id)}
                >
                  <Check size={12} />
                  {selectedTask.status === 'Completato' ? 'Riapri Nodo' : 'Completa Nodo'}
                </button>

                <button
                  type="button"
                  className="bf-hero-action-btn"
                  onClick={() => onOpenBuilder(selectedTask)}
                  title="Aggiungi una sotto-attività o cartella figlia sotto questo nodo"
                >
                  <Plus size={13} /> Sotto-Ramo
                </button>

                {onCloseStudioEditor && (
                  <button
                    type="button"
                    className="bf-hero-action-btn"
                    onClick={onCloseStudioEditor}
                    title="Chiudi Studio Rami e torna alla vista INFO del progetto"
                    style={{ borderColor: 'rgba(57, 255, 20, 0.4)', color: '#39ff14' }}
                  >
                    <ArrowLeft size={13} /> Torna a INFO
                  </button>
                )}
              </div>
            </header>

            {/* Sub-Tabs Orizzontali a Pillola (Esatto stile Base Form e INFO) */}
            <nav className="bf-subtabs" aria-label="Tab scheda studio rami">
              {STUDIO_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    className={`bf-tab-btn ${isActive ? 'is-active' : ''}`}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* ── BENTO GRID ORDINATA (Identica a Base Form) ── */}
            <div className="bf-bento-grid">
              {/* TAB 1: PANORAMICA & SCOPO */}
              {activeTab === 'overview' && (
                <>
                  <div className="bf-two-cols">
                    {/* Card A Cosa Serve */}
                    <article className="bf-bento-card">
                      <header className="bf-bento-card-head">
                        <div className="bf-bento-card-head-left">
                          <Target size={16} color="#39ff14" />
                          <h3>A cosa serve · Scopo del Modulo</h3>
                        </div>
                        {editingField !== 'purpose' ? (
                          <button
                            type="button"
                            className="bf-quick-btn"
                            onClick={() => startEditField('purpose')}
                            title="Modifica scopo"
                          >
                            <Edit3 size={11} /> Modifica
                          </button>
                        ) : null}
                      </header>

                      {editingField === 'purpose' ? (
                        <div>
                          <textarea
                            className="bf-inline-edit-area"
                            rows={4}
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                          />
                          <div className="bf-inline-actions">
                            <button type="button" className="bf-btn-mini cancel" onClick={() => setEditingField(null)}>
                              Annulla
                            </button>
                            <button type="button" className="bf-btn-mini save" onClick={saveEditField}>
                              Salva
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="bf-purpose-text">{effectiveFormContent.purpose || 'Nessuna descrizione impostata per questo nodo.'}</p>
                      )}
                    </article>

                    {/* Card Funzionalità Principali */}
                    <article className="bf-bento-card">
                      <header className="bf-bento-card-head">
                        <div className="bf-bento-card-head-left">
                          <CheckCircle2 size={16} color="#22d3ee" />
                          <h3>Funzionalità Principali</h3>
                        </div>
                        {editingField !== 'features' ? (
                          <button
                            type="button"
                            className="bf-quick-btn"
                            onClick={() => startEditField('features')}
                            title="Modifica funzionalità"
                          >
                            <Edit3 size={11} /> Modifica
                          </button>
                        ) : null}
                      </header>

                      {editingField === 'features' ? (
                        <div>
                          <textarea
                            className="bf-inline-edit-area"
                            rows={4}
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                          />
                          <div className="bf-inline-actions">
                            <button type="button" className="bf-btn-mini cancel" onClick={() => setEditingField(null)}>
                              Annulla
                            </button>
                            <button type="button" className="bf-btn-mini save" onClick={saveEditField}>
                              Salva
                            </button>
                          </div>
                        </div>
                      ) : (
                        <ul className="bf-features-list">
                          {featureList.length > 0 ? (
                            featureList.map((feat, idx) => (
                              <li key={idx} className="bf-feature-item">
                                <Check size={14} />
                                <span>{feat}</span>
                              </li>
                            ))
                          ) : (
                            <li className="bf-feature-item">
                              <Check size={14} />
                              <span>Funzionalità operative da definire per questo modulo.</span>
                            </li>
                          )}
                        </ul>
                      )}
                    </article>
                  </div>

                  <div className="bf-two-cols">
                    {/* Card Procedura Operativa (Lime frame) */}
                    <article className="bf-bento-card is-lime-frame">
                      <header className="bf-bento-card-head">
                        <div className="bf-bento-card-head-left">
                          <BookOpen size={16} color="#39ff14" />
                          <h3>Come farlo · Procedura Operativa</h3>
                        </div>
                        <button
                          type="button"
                          className="bf-quick-btn"
                          style={{ color: '#39ff14' }}
                          onClick={() => setActiveTab('procedure')}
                        >
                          Vedi tutti i passaggi →
                        </button>
                      </header>
                      <ul className="bf-steps-list">
                        {procedureSteps.slice(0, 3).map((step, idx) => (
                          <li key={idx} className="bf-step-row">
                            <span className="bf-step-number">{idx + 1}</span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ul>
                    </article>

                    {/* Card Risorse Collegate */}
                    <article className="bf-bento-card">
                      <header className="bf-bento-card-head">
                        <div className="bf-bento-card-head-left">
                          <Link2 size={16} color="#facc15" />
                          <h3>Risorse Collegate ({linkedResources.length})</h3>
                        </div>
                        <button
                          type="button"
                          className="bf-quick-btn"
                          style={{ color: '#39ff14' }}
                          onClick={onOpenAskSourceDrawer}
                        >
                          + Apri Ask Source
                        </button>
                      </header>

                      {linkedResources.length > 0 ? (
                        <div className="bf-resources-grid">
                          {linkedResources.map((res) => (
                            <div key={res.id} className="bf-resource-card">
                              <div className="bf-res-top">
                                <span className="bf-res-name">{res.name}</span>
                                <button
                                  type="button"
                                  className="bf-quick-btn"
                                  onClick={() => onToggleResourceLinkSandbox(selectedTask.id, res.id)}
                                  title="Scollega risorsa"
                                  style={{ padding: 0 }}
                                >
                                  <X size={12} />
                                </button>
                              </div>
                              <span style={{ fontSize: 11, color: '#94a3b8' }}>{res.kind}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p style={{ margin: 0, fontSize: 13, color: '#94a3b8' }}>
                          Nessuna risorsa ancora collegata. Clicca <strong>+ Apri Ask Source</strong> per collegare framework, documentazione o librerie dal catalogo.
                        </p>
                      )}
                    </article>
                  </div>

                  <div className="bf-two-cols">
                    {/* Card Checklist Operativa Rapida */}
                    <article className="bf-bento-card">
                      <header className="bf-bento-card-head">
                        <div className="bf-bento-card-head-left">
                          <ListChecks size={16} color="#39ff14" />
                          <h3>Sotto-Passaggi da Marcare ({selectedTask.checklist?.filter((c) => c.done).length || 0}/{selectedTask.checklist?.length || 0})</h3>
                        </div>
                        <button
                          type="button"
                          className="bf-quick-btn"
                          onClick={() => setActiveTab('checklist')}
                        >
                          Tutti i check →
                        </button>
                      </header>

                      <div className="bf-checklist-list">
                        {(selectedTask.checklist || []).slice(0, 4).map((check) => (
                          <div
                            key={check.id}
                            className={`bf-check-row ${check.done ? 'is-checked' : ''}`}
                            onClick={() => onToggleChecklistItemSandbox(selectedTask.id, check.id)}
                          >
                            <div className="bf-check-box">
                              {check.done && <Check size={12} strokeWidth={3} />}
                            </div>
                            <span className="bf-check-text">{check.text}</span>
                          </div>
                        ))}
                      </div>

                      <form onSubmit={handleAddCheck} className="bf-add-check-row">
                        <input
                          type="text"
                          className="bf-add-check-input"
                          placeholder="+ Aggiungi sotto-passaggio da marcare..."
                          value={newCheckText}
                          onChange={(e) => setNewCheckText(e.target.value)}
                        />
                        <button type="submit" className="bf-add-check-btn">
                          Aggiungi
                        </button>
                      </form>
                    </article>

                    {/* Card Sotto-Rami Diretti */}
                    <article className="bf-bento-card">
                      <header className="bf-bento-card-head">
                        <div className="bf-bento-card-head-left">
                          <Layers size={16} color="#a78bfa" />
                          <h3>Sotto-Rami &amp; Task Finali di {selectedTask.wbsCode} ({directSubTasks.length})</h3>
                        </div>
                        <button
                          type="button"
                          className="bf-quick-btn"
                          onClick={() => onOpenBuilder(selectedTask)}
                        >
                          + Aggiungi
                        </button>
                      </header>

                      {directSubTasks.length > 0 ? (
                        <div className="bf-subtask-grid">
                          {directSubTasks.map((sub) => (
                            <button
                              key={sub.id}
                              type="button"
                              className="bf-subtask-chip"
                              onClick={() => onSelectTask(sub.id)}
                              title={`Apri scheda di ${sub.title}`}
                            >
                              <span className="bf-subtask-wbs">{sub.wbsCode}</span>
                              <span>{sub.title}</span>
                              <span style={{ fontSize: 11, color: '#94a3b8' }}>({sub.progressPercentage}%)</span>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p style={{ margin: 0, fontSize: 13, color: '#94a3b8' }}>
                          Questo nodo non ha sotto-rami o è una task finale. Clicca <strong>+ Sotto-Ramo</strong> per aggiungerne uno.
                        </p>
                      )}
                    </article>
                  </div>
                </>
              )}

              {/* TAB 2: PROCEDURA STEP-BY-STEP */}
              {activeTab === 'procedure' && (
                <div className="bf-two-cols">
                  <article className="bf-bento-card is-lime-frame">
                    <header className="bf-bento-card-head">
                      <div className="bf-bento-card-head-left">
                        <BookOpen size={16} color="#39ff14" />
                        <h3>Procedura Operativa Completa Step-by-Step</h3>
                      </div>
                      {editingField !== 'procedure' ? (
                        <button
                          type="button"
                          className="bf-quick-btn"
                          onClick={() => startEditField('procedure')}
                        >
                          <Edit3 size={11} /> Modifica
                        </button>
                      ) : null}
                    </header>

                    {editingField === 'procedure' ? (
                      <div>
                        <textarea
                          className="bf-inline-edit-area"
                          rows={8}
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                        />
                        <div className="bf-inline-actions">
                          <button type="button" className="bf-btn-mini cancel" onClick={() => setEditingField(null)}>
                            Annulla
                          </button>
                          <button type="button" className="bf-btn-mini save" onClick={saveEditField}>
                            Salva
                          </button>
                        </div>
                      </div>
                    ) : (
                      <ul className="bf-steps-list">
                        {procedureSteps.map((step, idx) => (
                          <li key={idx} className="bf-step-row">
                            <span className="bf-step-number">{idx + 1}</span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </article>

                  <article className="bf-bento-card">
                    <header className="bf-bento-card-head">
                      <div className="bf-bento-card-head-left">
                        <ShieldCheck size={16} color="#facc15" />
                        <h3>Cosa Non Dimenticare &amp; Verifiche</h3>
                      </div>
                      {editingField !== 'dontForget' ? (
                        <button
                          type="button"
                          className="bf-quick-btn"
                          onClick={() => startEditField('dontForget')}
                        >
                          <Edit3 size={11} /> Modifica
                        </button>
                      ) : null}
                    </header>

                    {editingField === 'dontForget' ? (
                      <div>
                        <textarea
                          className="bf-inline-edit-area"
                          rows={6}
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                        />
                        <div className="bf-inline-actions">
                          <button type="button" className="bf-btn-mini cancel" onClick={() => setEditingField(null)}>
                            Annulla
                          </button>
                          <button type="button" className="bf-btn-mini save" onClick={saveEditField}>
                            Salva
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="bf-rules-list">
                        {(effectiveFormContent.dontForget || 'Nessuna avvertenza specifica.')
                          .split('\n')
                          .filter(Boolean)
                          .map((note, idx) => (
                            <div key={idx} className="bf-rule-item">
                              <span>⚠</span>
                              <span>{note.replace(/^[•\-\*]\s*/, '')}</span>
                            </div>
                          ))}
                      </div>
                    )}
                  </article>
                </div>
              )}

              {/* TAB 3: RISORSE COLLEGATE */}
              {activeTab === 'resources' && (
                <article className="bf-bento-card">
                  <header className="bf-bento-card-head">
                    <div className="bf-bento-card-head-left">
                      <Link2 size={16} color="#39ff14" />
                      <h3>Risorse Collegate dal Resource Hub ({linkedResources.length})</h3>
                    </div>
                    <button type="button" className="bf-hero-action-btn is-primary" onClick={onOpenAskSourceDrawer}>
                      <Plus size={13} /> Apri Ask Source Drawer
                    </button>
                  </header>

                  {linkedResources.length > 0 ? (
                    <div className="bf-resources-grid">
                      {linkedResources.map((res) => (
                        <div key={res.id} className="bf-resource-card">
                          <div className="bf-res-top">
                            <span className="bf-res-name">{res.name}</span>
                            <button
                              type="button"
                              className="bf-quick-btn"
                              onClick={() => onToggleResourceLinkSandbox(selectedTask.id, res.id)}
                              title="Scollega risorsa"
                            >
                              <X size={12} />
                            </button>
                          </div>
                          <span style={{ fontSize: 11, color: '#22d3ee', fontWeight: 600 }}>{res.kind}</span>
                          <p className="bf-res-desc">{res.description}</p>
                          {res.url && (
                            <a
                              href={res.url}
                              target="_blank"
                              rel="noreferrer"
                              style={{ fontSize: 11, color: '#39ff14', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 4 }}
                            >
                              Documentazione <ExternalLink size={10} />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ margin: 0, fontSize: 13, color: '#94a3b8' }}>
                      Nessuna risorsa collegata a questo ramo. Usa il pulsante in alto a destra per collegare librerie e reference.
                    </p>
                  )}

                  {suggestedResources.length > 0 && (
                    <div style={{ marginTop: 16 }}>
                      <h4 style={{ fontSize: 13, color: '#facc15', margin: '0 0 8px' }}>
                        💡 Risorse suggerite per questo ramo dal catalogo:
                      </h4>
                      <div className="bf-resources-grid">
                        {suggestedResources.map((res) => (
                          <div key={res.id} className="bf-resource-card" style={{ borderColor: 'rgba(250, 204, 21, 0.2)' }}>
                            <div className="bf-res-top">
                              <span className="bf-res-name">{res.name}</span>
                              <button
                                type="button"
                                className="bf-quick-btn"
                                style={{ color: '#39ff14' }}
                                onClick={() => onToggleResourceLinkSandbox(selectedTask.id, res.id)}
                              >
                                + Collega
                              </button>
                            </div>
                            <p className="bf-res-desc">{res.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              )}

              {/* TAB 4: CHECKLIST OPERATIVA */}
              {activeTab === 'checklist' && (
                <article className="bf-bento-card">
                  <header className="bf-bento-card-head">
                    <div className="bf-bento-card-head-left">
                      <ListChecks size={16} color="#39ff14" />
                      <h3>Checklist Operativa &amp; Sotto-Task da Marcare</h3>
                    </div>
                    <span className="bf-bento-card-badge">
                      {selectedTask.checklist?.filter((c) => c.done).length || 0}/
                      {selectedTask.checklist?.length || 0} Completati
                    </span>
                  </header>

                  <div className="bf-checklist-list">
                    {(selectedTask.checklist || []).map((check) => (
                      <div
                        key={check.id}
                        className={`bf-check-row ${check.done ? 'is-checked' : ''}`}
                        onClick={() => onToggleChecklistItemSandbox(selectedTask.id, check.id)}
                      >
                        <div className="bf-check-box">
                          {check.done && <Check size={12} strokeWidth={3} />}
                        </div>
                        <span className="bf-check-text">{check.text}</span>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleAddCheck} className="bf-add-check-row">
                    <input
                      type="text"
                      className="bf-add-check-input"
                      placeholder="+ Aggiungi sotto-passaggio o criterio di verifica..."
                      value={newCheckText}
                      onChange={(e) => setNewCheckText(e.target.value)}
                    />
                    <button type="submit" className="bf-add-check-btn">
                      Aggiungi
                    </button>
                  </form>
                </article>
              )}

              {/* TAB 5: VERIFICHE & SOTTO-RAMI */}
              {activeTab === 'subnodes' && (
                <div className="bf-two-cols">
                  <article className="bf-bento-card">
                    <header className="bf-bento-card-head">
                      <div className="bf-bento-card-head-left">
                        <Layers size={16} color="#39ff14" />
                        <h3>Albero dei Sotto-Rami Diretti ({directSubTasks.length})</h3>
                      </div>
                    </header>
                    {directSubTasks.length > 0 ? (
                      <div className="bf-checklist-list">
                        {directSubTasks.map((sub) => (
                          <div
                            key={sub.id}
                            className="bf-check-row"
                            onClick={() => onSelectTask(sub.id)}
                            style={{ cursor: 'pointer' }}
                          >
                            <span style={{ color: '#39ff14', fontWeight: 800, fontSize: 12 }}>{sub.wbsCode}</span>
                            <span className="bf-check-text" style={{ flex: 1 }}>{sub.title}</span>
                            <span style={{ fontSize: 11, color: '#94a3b8' }}>{sub.status} · {sub.progressPercentage}%</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p style={{ margin: 0, fontSize: 13, color: '#94a3b8' }}>
                        Nessun sotto-ramo per questo nodo.
                      </p>
                    )}
                  </article>

                  <article className="bf-bento-card">
                    <header className="bf-bento-card-head">
                      <div className="bf-bento-card-head-left">
                        <ShieldCheck size={16} color="#facc15" />
                        <h3>Alternative &amp; Scelte Architetturali</h3>
                      </div>
                      {editingField !== 'alternatives' ? (
                        <button
                          type="button"
                          className="bf-quick-btn"
                          onClick={() => startEditField('alternatives')}
                        >
                          <Edit3 size={11} /> Modifica
                        </button>
                      ) : null}
                    </header>
                    {editingField === 'alternatives' ? (
                      <div>
                        <textarea
                          className="bf-inline-edit-area"
                          rows={5}
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                        />
                        <div className="bf-inline-actions">
                          <button type="button" className="bf-btn-mini cancel" onClick={() => setEditingField(null)}>
                            Annulla
                          </button>
                          <button type="button" className="bf-btn-mini save" onClick={saveEditField}>
                            Salva
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="bf-rules-list">
                        {(effectiveFormContent.alternatives || 'Nessuna alternativa specificata.')
                          .split('\n')
                          .filter(Boolean)
                          .map((altLine, idx) => (
                            <div key={idx} className="bf-rule-item">
                              <span>⇄</span>
                              <span>{altLine.replace(/^[•\-\*]\s*/, '')}</span>
                            </div>
                          ))}
                      </div>
                    )}
                  </article>
                </div>
              )}
            </div>
          </>
        ) : (
          <div style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>
            Nessuna task o cartella selezionata in questo progetto.
          </div>
        )}
      </main>
    </div>
  );
};
