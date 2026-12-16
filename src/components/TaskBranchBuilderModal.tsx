import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FolderPlus,
  GitBranch,
  Layers,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import type {
  CatalogResource,
  ChecklistItem,
  Priority,
  RealProject,
  RealTask,
} from '../types';
import {
  FORM_4_STEPS,
  getFolderColorByDepth,
  getStarterFormForTopic,
  suggestResourcesForQuery,
} from '../data/orbitCatalog';

interface DraftNode {
  tempId: string;
  parentTempId: string | null;
  title: string;
  priority: Priority;
  purpose: string;
  alternatives: string;
  procedure: string;
  dontForget: string;
  resourceIds: string[];
  checklist: ChecklistItem[];
  owner: string;
  dueDate: string;
}

interface TaskBranchBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects: RealProject[];
  allTasks: RealTask[];
  defaultProjectId: string;
  defaultParentTask: RealTask | null;
  catalog: CatalogResource[];
  onCommitCreatedTasksSandbox: (
    projectId: string,
    parentTaskId: string | null,
    draftNodes: DraftNode[]
  ) => void;
}

function makeDraftNode(
  parentTempId: string | null,
  title = '',
  priority: Priority = 'Alta'
): DraftNode {
  const starter = getStarterFormForTopic(title || 'Nuovo Ramo');
  return {
    tempId: 'draft-' + Math.random().toString(36).slice(2, 10),
    parentTempId,
    title,
    priority,
    purpose: starter.purpose || '',
    alternatives: starter.alternatives || '',
    procedure: starter.procedure || '',
    dontForget: starter.dontForget || '',
    resourceIds: [],
    checklist: [
      { id: 'chk-1', text: 'Verificare scopo e risorse in Ask Source', done: false },
      { id: 'chk-2', text: 'Completare esecuzione e salvare nel Form Progetto', done: false },
    ],
    owner: 'Tu',
    dueDate: '',
  };
}

export const TaskBranchBuilderModal: React.FC<TaskBranchBuilderModalProps> = ({
  isOpen,
  onClose,
  projects,
  allTasks,
  defaultProjectId,
  defaultParentTask,
  catalog,
  onCommitCreatedTasksSandbox,
}) => {
  const [builderMode, setBuilderMode] = useState<'tree' | 'single'>('tree');
  const [targetProjectId, setTargetProjectId] = useState<string>(
    defaultParentTask?.projectId || defaultProjectId
  );
  const [attachParentId, setAttachParentId] = useState<string>(
    defaultParentTask?.id || ''
  );

  const [nodes, setNodes] = useState<DraftNode[]>(() => {
    const root = makeDraftNode(null, 'Nuova Sezione · Look & Componenti UI', 'Alta');
    const child1 = makeDraftNode(root.tempId, 'Ramo 1 · Struttura & Layout Widget', 'Alta');
    const leaf1 = makeDraftNode(child1.tempId, 'Task Finale · Verifica contrasto 15px e interazioni', 'Media');
    return [root, child1, leaf1];
  });

  const [selectedTempId, setSelectedTempId] = useState<string>(() => nodes[0].tempId);
  const [activeStep, setActiveStep] = useState<1 | 2 | 3 | 4>(1);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [askSearch, setAskSearch] = useState('');
  const [newCheckInput, setNewCheckInput] = useState('');

  const selectedNode = useMemo(
    () => nodes.find((n) => n.tempId === selectedTempId) || nodes[0],
    [nodes, selectedTempId]
  );

  const projectTasks = useMemo(
    () => allTasks.filter((t) => t.projectId === targetProjectId),
    [allTasks, targetProjectId]
  );

  const updateSelectedNode = (patch: Partial<DraftNode>) => {
    setNodes((prev) =>
      prev.map((n) => (n.tempId === selectedNode.tempId ? { ...n, ...patch } : n))
    );
  };

  // Auto-load guide from ORBIT › FORM (PROVA) based on title
  const handleAutoLoadFormGuide = () => {
    const guide = getStarterFormForTopic(selectedNode.title);
    updateSelectedNode({
      purpose: guide.purpose || selectedNode.purpose,
      alternatives: guide.alternatives || selectedNode.alternatives,
      procedure: guide.procedure || selectedNode.procedure,
      dontForget: guide.dontForget || selectedNode.dontForget,
    });
  };

  const addChildDraftNode = (parentTempId: string | null, defaultLabel: string) => {
    const created = makeDraftNode(parentTempId, defaultLabel, 'Alta');
    setNodes((prev) => [...prev, created]);
    setSelectedTempId(created.tempId);
  };

  const removeDraftNode = (tempId: string) => {
    if (nodes.length <= 1) return;
    const toRemove = new Set<string>([tempId]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const n of nodes) {
        if (n.parentTempId && toRemove.has(n.parentTempId) && !toRemove.has(n.tempId)) {
          toRemove.add(n.tempId);
          changed = true;
        }
      }
    }
    const remaining = nodes.filter((n) => !toRemove.has(n.tempId));
    setNodes(remaining.length ? remaining : [makeDraftNode(null, 'Nuova Task', 'Alta')]);
    if (toRemove.has(selectedTempId) && remaining[0]) {
      setSelectedTempId(remaining[0].tempId);
    }
  };

  const loadTemplateTree = (kind: 'ui-feature' | 'data-storage' | 'ai-workflow') => {
    if (kind === 'ui-feature') {
      const r = makeDraftNode(null, 'Sezione · Look Interfaccia & Widget Dashboard', 'Alta');
      const b1 = makeDraftNode(r.tempId, 'Ramo 1 · Riferimenti Visivi & Bozza Layout', 'Alta');
      const l1 = makeDraftNode(b1.tempId, 'Task Finale · Selezione componenti Bento & Magic UI', 'Alta');
      const l2 = makeDraftNode(b1.tempId, 'Task Finale · Test leggibilità Obsidian 15px', 'Media');
      setNodes([r, b1, l1, l2]);
      setSelectedTempId(r.tempId);
    } else if (kind === 'data-storage') {
      const r = makeDraftNode(null, 'Sezione · Architettura Database & Storage', 'Alta');
      const b1 = makeDraftNode(r.tempId, 'Ramo 1 · Contratto Dati & Isolamento Read-Only', 'Alta');
      const l1 = makeDraftNode(b1.tempId, 'Task Finale · Verifica backup e integrità JSON', 'Critica');
      setNodes([r, b1, l1]);
      setSelectedTempId(r.tempId);
    } else {
      const r = makeDraftNode(null, 'Sezione · Automazione AI Agent & MCP', 'Alta');
      const b1 = makeDraftNode(r.tempId, 'Ramo 1 · Configurazione Skill & Prompt Handoff', 'Alta');
      const l1 = makeDraftNode(b1.tempId, 'Task Finale · Test esecuzione e Guardian check', 'Media');
      setNodes([r, b1, l1]);
      setSelectedTempId(r.tempId);
    }
  };

  // Live Ask Source suggestions reacting in real time to what the user types!
  const liveSuggestedResources = useMemo(() => {
    const query =
      askSearch.trim() ||
      `${selectedNode.title} ${selectedNode.purpose} ${selectedNode.procedure}`;
    return suggestResourcesForQuery(query, catalog, selectedNode.resourceIds);
  }, [askSearch, selectedNode, catalog]);

  const toggleLinkResourceToDraft = (resourceId: string) => {
    const exists = selectedNode.resourceIds.includes(resourceId);
    const updated = exists
      ? selectedNode.resourceIds.filter((id) => id !== resourceId)
      : [...selectedNode.resourceIds, resourceId];
    updateSelectedNode({ resourceIds: updated });
  };

  const getDepth = (tempId: string): number => {
    const map = new Map(nodes.map((n) => [n.tempId, n]));
    let d = 0;
    let cur = map.get(tempId);
    while (cur?.parentTempId) {
      d++;
      cur = map.get(cur.parentTempId);
    }
    return d;
  };

  const getRoleBadge = (tempId: string): string => {
    const hasChild = nodes.some((n) => n.parentTempId === tempId);
    const d = getDepth(tempId);
    if (!hasChild && d >= 1) return 'TASK FINALE';
    if (d === 0) return 'SEZIONE L1';
    if (d === 1) return 'RAMO L2';
    return 'SOTTORAMO';
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="builder-studio-modal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <header className="builder-modal-header">
          <div className="builder-head-left">
            <span className="builder-badge-lime">
              <Zap size={14} /> BUILDER STUDIO 777
            </span>
            <div>
              <h2>+ Crea Task / Rami · Procedimento Guidato ORBIT › FORM</h2>
              <p>
                Costruisci Sezione → Rami → Sottorami → Task Finali in 4 passi con suggerimenti Ask Source in tempo reale
              </p>
            </div>
          </div>

          <div className="builder-head-right">
            <div className="segmented-control">
              <button
                type="button"
                className={`seg-btn ${builderMode === 'tree' ? 'active' : ''}`}
                onClick={() => setBuilderMode('tree')}
              >
                <Layers size={13} /> Albero Sezione → Rami → Task
              </button>
              <button
                type="button"
                className={`seg-btn ${builderMode === 'single' ? 'active' : ''}`}
                onClick={() => {
                  setBuilderMode('single');
                  if (nodes.length > 1) {
                    setNodes([nodes[0]]);
                    setSelectedTempId(nodes[0].tempId);
                  }
                }}
              >
                <GitBranch size={13} /> Task Singola Rapida
              </button>
            </div>

            <button
              type="button"
              className="ask-close-btn"
              onClick={onClose}
              title="Chiudi Builder"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        {/* 3-Column Dedicated Builder Layout */}
        <div className="builder-3col-body">
          {/* ====================================================
              COL 1: STRUTTURA ALBERO (SEZIONE -> RAMI -> TASK FINALI)
              ==================================================== */}
          <aside className="builder-col-tree">
            <div className="builder-col-head">
              <span>1. DESTINAZIONE &amp; STRUTTURA</span>
            </div>

            <div className="builder-target-selectors">
              <label className="builder-field-label">
                <span>Progetto di destinazione</span>
                <select
                  value={targetProjectId}
                  onChange={(e) => {
                    setTargetProjectId(e.target.value);
                    setAttachParentId('');
                  }}
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} — {p.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="builder-field-label">
                <span>Collega sotto un ramo esistente (opzionale)</span>
                <select
                  value={attachParentId}
                  onChange={(e) => setAttachParentId(e.target.value)}
                >
                  <option value="">— Nuova Sezione Radice (L1) —</option>
                  {projectTasks.slice(0, 35).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {builderMode === 'tree' && (
              <>
                <div className="builder-templates-bar">
                  <span className="tpl-label">Modelli rapidi da ORBIT › FORM:</span>
                  <div className="tpl-btns">
                    <button
                      type="button"
                      className="tpl-chip"
                      onClick={() => loadTemplateTree('ui-feature')}
                    >
                      🎨 Look &amp; UI
                    </button>
                    <button
                      type="button"
                      className="tpl-chip"
                      onClick={() => loadTemplateTree('data-storage')}
                    >
                      🗄️ Database &amp; Storage
                    </button>
                    <button
                      type="button"
                      className="tpl-chip"
                      onClick={() => loadTemplateTree('ai-workflow')}
                    >
                      🤖 AI &amp; MCP
                    </button>
                  </div>
                </div>

                <div className="builder-draft-tree">
                  {nodes.map((n) => {
                    const depth = getDepth(n.tempId);
                    const hasChild = nodes.some((c) => c.parentTempId === n.tempId);
                    const color = getFolderColorByDepth(depth, hasChild);
                    const isSelected = n.tempId === selectedNode.tempId;
                    const role = getRoleBadge(n.tempId);

                    return (
                      <div
                        key={n.tempId}
                        className={`builder-tree-item ${isSelected ? 'selected' : ''}`}
                        style={{ marginLeft: `${depth * 14}px`, borderLeft: `3px solid ${color}` }}
                        onClick={() => setSelectedTempId(n.tempId)}
                      >
                        <div className="b-tree-item-top">
                          <span className="b-tree-role" style={{ color }}>
                            {role}
                          </span>
                          <div className="b-tree-actions">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                addChildDraftNode(
                                  n.tempId,
                                  depth === 0 ? 'Nuovo Ramo' : 'Nuova Task Finale'
                                );
                              }}
                              title="+ Aggiungi figlio sotto questo nodo"
                            >
                              <Plus size={12} />
                            </button>
                            {nodes.length > 1 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removeDraftNode(n.tempId);
                                }}
                                title="Rimuovi nodo"
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="b-tree-title">
                          {n.title || '(Senza titolo)'}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="builder-tree-add-bar">
                  <button
                    type="button"
                    className="btn-secondary-calm"
                    onClick={() => addChildDraftNode(null, 'Nuova Sezione Principale')}
                  >
                    <FolderPlus size={13} /> + Sezione
                  </button>
                  <button
                    type="button"
                    className="btn-secondary-calm"
                    onClick={() =>
                      addChildDraftNode(selectedNode.tempId, 'Nuova Task Finale Eseguibile')
                    }
                  >
                    <Plus size={13} /> + Sotto-ramo / Task Finale
                  </button>
                </div>
              </>
            )}
          </aside>

          {/* ====================================================
              COL 2: PROCEDIMENTO GUIDATO FORM IN 4 PASSI
              ==================================================== */}
          <main className="builder-col-form">
            {/* 4-Step Tabs */}
            <div className="builder-steps-tabs">
              {FORM_4_STEPS.map((st) => (
                <button
                  key={st.step}
                  type="button"
                  className={`builder-step-tab ${activeStep === st.step ? 'active' : ''}`}
                  onClick={() => setActiveStep(st.step)}
                >
                  <span className="step-num-dot" style={{ background: st.color }}>
                    0{st.step}
                  </span>
                  <span>{st.title}</span>
                </button>
              ))}
            </div>

            <div className="builder-form-scroll">
              {/* Essential Header Fields (Always visible, clean & simplified as requested in step 1082!) */}
              <div className="builder-essentials-box">
                <div className="builder-title-priority-row">
                  <label className="builder-field-label" style={{ flex: 1 }}>
                    <span>
                      Titolo {getRoleBadge(selectedNode.tempId)} (scrivi per attivare Ask Source a destra)
                    </span>
                    <input
                      type="text"
                      value={selectedNode.title}
                      onChange={(e) => updateSelectedNode({ title: e.target.value })}
                      placeholder="Es. '1.1.1 Look Interfaccia', 'Integrazione Supabase', 'Widget Grafico %'..."
                      className="builder-big-input"
                    />
                  </label>

                  <label className="builder-field-label" style={{ width: 140 }}>
                    <span>Priorità</span>
                    <select
                      value={selectedNode.priority}
                      onChange={(e) =>
                        updateSelectedNode({ priority: e.target.value as Priority })
                      }
                    >
                      <option value="Critica">🔥 Critica</option>
                      <option value="Alta">⚡ Alta</option>
                      <option value="Media">📌 Media</option>
                      <option value="Bassa">🌱 Bassa</option>
                    </select>
                  </label>
                </div>

                <div className="builder-guide-bar">
                  <span>
                    Metodo ORBIT › FORM: compila i 4 passi o carica una traccia pronta
                  </span>
                  <button
                    type="button"
                    className="btn-auto-guide"
                    onClick={handleAutoLoadFormGuide}
                  >
                    <Sparkles size={13} /> ✨ Carica Traccia da ORBIT › FORM
                  </button>
                </div>
              </div>

              {/* STEP 1: SCOPO & FUNZIONALITÀ */}
              {activeStep === 1 && (
                <div className="builder-step-panel">
                  <label className="builder-field-label">
                    <span>Passo 01 · A cosa serve &amp; Funzionalità attese</span>
                    <textarea
                      rows={5}
                      value={selectedNode.purpose}
                      onChange={(e) => updateSelectedNode({ purpose: e.target.value })}
                      placeholder="Spiega perché creiamo questo ramo/task, quale problema risolve e come deve comportarsi..."
                    />
                  </label>
                </div>
              )}

              {/* STEP 2: RISORSE & ALTERNATIVE */}
              {activeStep === 2 && (
                <div className="builder-step-panel">
                  <div className="builder-linked-rh-box">
                    <span className="builder-sub-title">
                      Risorse collegate da Ask Source ({selectedNode.resourceIds.length}):
                    </span>
                    {selectedNode.resourceIds.length === 0 ? (
                      <p className="builder-hint-text">
                        Clicca su <strong>+ Collega</strong> nella colonna <strong>Ask Source Live</strong> a destra per associare website, librerie UI o asset Personal Design a questo nodo.
                      </p>
                    ) : (
                      <div className="suggested-rh-chips">
                        {selectedNode.resourceIds.map((rid) => {
                          const found = catalog.find((r) => r.id === rid);
                          return (
                            <button
                              key={rid}
                              type="button"
                              className="sug-rh-chip linked"
                              onClick={() => toggleLinkResourceToDraft(rid)}
                            >
                              <Check size={12} />
                              <span>{found?.name || rid}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <label className="builder-field-label">
                    <span>Passo 02 · Alternative possibili (Pro / Contro / Quando conviene)</span>
                    <textarea
                      rows={4}
                      value={selectedNode.alternatives}
                      onChange={(e) => updateSelectedNode({ alternatives: e.target.value })}
                      placeholder="Confronta le opzioni tecniche o di design senza scelte forzate..."
                    />
                  </label>
                </div>
              )}

              {/* STEP 3: COME FARLO (PROCEDURA PASSO-PASSO) */}
              {activeStep === 3 && (
                <div className="builder-step-panel">
                  <label className="builder-field-label">
                    <span>Passo 03 · Come Farlo (Procedura Operativa Passo-Passo)</span>
                    <textarea
                      rows={6}
                      value={selectedNode.procedure}
                      onChange={(e) => updateSelectedNode({ procedure: e.target.value })}
                      placeholder="1. Primo passo operativo...\n2. Secondo passo...\n3. Verifica e salvataggio nel Form Progetto..."
                    />
                  </label>
                </div>
              )}

              {/* STEP 4: COSA NON DIMENTICARE, CHECKLIST & OPZIONI AVANZATE SEMPLIFICATE */}
              {activeStep === 4 && (
                <div className="builder-step-panel">
                  <label className="builder-field-label">
                    <span>Passo 04 · Cosa Non Dimenticare (Errori da evitare &amp; Prerequisiti)</span>
                    <textarea
                      rows={3}
                      value={selectedNode.dontForget}
                      onChange={(e) => updateSelectedNode({ dontForget: e.target.value })}
                      placeholder="Vincoli di leggibilità 15px, backup, errori già fatti in passato..."
                    />
                  </label>

                  <div className="form-checklist-box">
                    <span className="builder-sub-title">
                      Checklist di Verifica ({selectedNode.checklist.length} voci)
                    </span>
                    <div className="form-checklist-items">
                      {selectedNode.checklist.map((c) => (
                        <div
                          key={c.id}
                          className="form-chk-row"
                          onClick={() =>
                            updateSelectedNode({
                              checklist: selectedNode.checklist.map((item) =>
                                item.id === c.id ? { ...item, done: !item.done } : item
                              ),
                            })
                          }
                        >
                          <div className={`leaf-check-btn ${c.done ? 'checked' : ''}`}>
                            {c.done && <Check size={11} strokeWidth={3} />}
                          </div>
                          <span>{c.text}</span>
                        </div>
                      ))}
                    </div>
                    <div className="form-chk-add">
                      <input
                        type="text"
                        placeholder="+ Aggiungi voce di controllo..."
                        value={newCheckInput}
                        onChange={(e) => setNewCheckInput(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn-secondary-calm"
                        onClick={() => {
                          if (!newCheckInput.trim()) return;
                          updateSelectedNode({
                            checklist: [
                              ...selectedNode.checklist,
                              {
                                id: 'chk-' + Date.now(),
                                text: newCheckInput.trim(),
                                done: false,
                              },
                            ],
                          });
                          setNewCheckInput('');
                        }}
                      >
                        Aggiungi
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Simplified Collapsible Advanced Options (Step 1082: hidden unless needed!) */}
              <div className="builder-advanced-accordion">
                <button
                  type="button"
                  className="builder-adv-toggle"
                  onClick={() => setShowAdvanced((v) => !v)}
                >
                  {showAdvanced ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  <span>Opzioni Avanzate Semplificate (Owner, Scadenza)</span>
                </button>
                {showAdvanced && (
                  <div className="builder-adv-body">
                    <label className="builder-field-label">
                      <span>Owner / Responsabile</span>
                      <input
                        type="text"
                        value={selectedNode.owner}
                        onChange={(e) => updateSelectedNode({ owner: e.target.value })}
                      />
                    </label>
                    <label className="builder-field-label">
                      <span>Scadenza (Opzionale)</span>
                      <input
                        type="date"
                        value={selectedNode.dueDate}
                        onChange={(e) => updateSelectedNode({ dueDate: e.target.value })}
                      />
                    </label>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Step Navigation + Final Commit CTA */}
            <footer className="builder-form-footer">
              <div className="builder-step-nav">
                {activeStep > 1 && (
                  <button
                    type="button"
                    className="btn-secondary-calm"
                    onClick={() => setActiveStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
                  >
                    ← Passo Precedente
                  </button>
                )}
                {activeStep < 4 && (
                  <button
                    type="button"
                    className="btn-secondary-calm"
                    onClick={() => setActiveStep((s) => (s + 1) as 1 | 2 | 3 | 4)}
                  >
                    Passo Successivo (0{activeStep + 1}) →
                  </button>
                )}
              </div>

              <button
                type="button"
                className="btn-primary-lime"
                onClick={() => {
                  onCommitCreatedTasksSandbox(
                    targetProjectId,
                    attachParentId || null,
                    nodes
                  );
                  onClose();
                }}
              >
                <Check size={15} /> Crea {nodes.length}{' '}
                {nodes.length === 1 ? 'Nodo' : 'Nodi'} in Sandbox 777
              </button>
            </footer>
          </main>

          {/* ====================================================
              COL 3: ASK SOURCE LIVE (REAL-TIME RESOURCE HUB SUGGESTIONS)
              ==================================================== */}
          <aside className="builder-col-asksource">
            <div className="builder-col-head">
              <Sparkles size={14} style={{ color: 'var(--accent-primary)' }} />
              <span>3. ASK SOURCE LIVE · RESOURCE HUB</span>
            </div>

            <p className="builder-ask-hint">
              Suggerimenti vivi dal tuo Resource Hub in base a ciò che stai scrivendo in{' '}
              <strong>"{selectedNode.title || 'Nuovo Ramo'}"</strong>:
            </p>

            <div className="ask-search-input-wrap" style={{ marginBottom: 10 }}>
              <Search size={13} />
              <input
                type="text"
                placeholder="Cerca altri website, AI agent, componenti..."
                value={askSearch}
                onChange={(e) => setAskSearch(e.target.value)}
              />
            </div>

            <div className="builder-ask-list">
              {liveSuggestedResources.map((res) => {
                const isLinked = selectedNode.resourceIds.includes(res.id);
                return (
                  <div
                    key={res.id}
                    className={`builder-ask-card ${isLinked ? 'linked' : ''}`}
                  >
                    <div className="builder-ask-top">
                      <span className="builder-ask-name">{res.name}</span>
                      {res.isFreeOrOpenSource && (
                        <span className="res-free-badge">Gratis / OS</span>
                      )}
                    </div>
                    {res.description && (
                      <p className="builder-ask-desc">{res.description}</p>
                    )}
                    <div className="builder-ask-actions">
                      {res.url && res.url.startsWith('http') && (
                        <a
                          href={res.url}
                          target="_blank"
                          rel="noreferrer"
                          className="res-open-link"
                        >
                          Sito <ExternalLink size={11} />
                        </a>
                      )}
                      <button
                        type="button"
                        className={`ask-connect-btn ${isLinked ? 'connected' : ''}`}
                        onClick={() => toggleLinkResourceToDraft(res.id)}
                      >
                        {isLinked ? (
                          <>
                            <Check size={12} /> Collegata
                          </>
                        ) : (
                          <>
                            <Plus size={12} /> Collega al Nodo
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
