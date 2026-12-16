import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  FileText,
  Folder,
  FolderOpen,
  Layers,
  Link2,
  ListChecks,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import {
  BASE_FORM_EXPANDED_6,
  BASE_FORM_LEAN_4,
  type BaseFormNode,
  type BaseFormTemplateMode,
} from '../data/baseFormData';
import type { CatalogResource } from '../types';

interface BaseFormViewProps {
  onOpenNewProjectModal: (template: 'lean-4' | 'form-full') => void;
  catalog?: CatalogResource[];
}

type BaseFormTabId = 'overview' | 'procedure' | 'resources' | 'checklist' | 'standards';

const TABS: Array<{ id: BaseFormTabId; label: string; icon: React.ReactNode }> = [
  { id: 'overview', label: 'Panoramica & Scopo', icon: <Target size={14} /> },
  { id: 'procedure', label: 'Come farlo Step-by-Step', icon: <BookOpen size={14} /> },
  { id: 'resources', label: 'Risorse Consigliate', icon: <Link2 size={14} /> },
  { id: 'checklist', label: 'Checklist di Verifica', icon: <ListChecks size={14} /> },
  { id: 'standards', label: 'Standard Obsidian 15px', icon: <ShieldCheck size={14} /> },
];

export const BaseFormView: React.FC<BaseFormViewProps> = ({
  onOpenNewProjectModal,
  catalog = [],
}) => {
  const [mode, setMode] = useState<BaseFormTemplateMode>('lean-4');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<BaseFormTabId>('overview');
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState('');

  // Active nodes based on chosen mode
  const currentNodes = useMemo(() => {
    return mode === 'lean-4' ? BASE_FORM_LEAN_4 : BASE_FORM_EXPANDED_6;
  }, [mode]);

  const [selectedNodeId, setSelectedNodeId] = useState<string>(() => {
    return currentNodes[0]?.id || 'bf-lean-1';
  });

  // Switch node if mode changed and selectedNodeId is not found
  const selectedNode = useMemo(() => {
    const found = currentNodes.find((n) => n.id === selectedNodeId);
    if (found) return found;
    return currentNodes[0] || null;
  }, [currentNodes, selectedNodeId]);

  // Filtered nodes
  const filteredNodes = useMemo(() => {
    if (!searchQuery.trim()) return currentNodes;
    const q = searchQuery.toLowerCase();
    return currentNodes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.wbsCode.toLowerCase().includes(q) ||
        n.subtitle.toLowerCase().includes(q) ||
        n.purpose.toLowerCase().includes(q)
    );
  }, [currentNodes, searchQuery]);

  const toggleCheck = (checkId: string) => {
    setCheckedMap((prev) => ({
      ...prev,
      [checkId]: !prev[checkId],
    }));
  };

  const copyMarkdown = () => {
    if (!selectedNode) return;
    const md = `# BASE FORM — ${selectedNode.wbsCode} ${selectedNode.title}
${selectedNode.subtitle}

## A COSA SERVE
${selectedNode.purpose}

## FUNZIONALITÀ BASE DA IMPLEMENTARE
${selectedNode.features.map((f) => `- ${f}`).join('\n')}

## COME FARLO STEP-BY-STEP
${selectedNode.procedure.join('\n')}

## RISORSE CONSIGLIATE
${selectedNode.resources.map((r) => `- **${r.name}** (${r.category}): ${r.description}`).join('\n')}

## CHECKLIST DI VERIFICA
${selectedNode.checklists.map((c) => `- [ ] ${c.text}`).join('\n')}

## REGOLE OBSIDIAN 15PX
${selectedNode.obsidianStandards.map((s) => `- ${s}`).join('\n')}
`;

    navigator.clipboard?.writeText(md).then(() => {
      setToast('Traccia Guida copiata negli appunti!');
      setTimeout(() => setToast(''), 2200);
    });
  };

  // Node color helper
  const getNodeColor = (wbs: string) => {
    if (wbs === '1' || wbs.startsWith('1.')) return '#facc15'; // Oro
    if (wbs === '2' || wbs.startsWith('2.')) return '#d946ef'; // Magenta
    if (wbs === '3' || wbs.startsWith('3.')) return '#22d3ee'; // Ciano
    if (wbs === '4' || wbs.startsWith('4.')) return '#22c55e'; // Smeraldo
    if (wbs === '5' || wbs.startsWith('5.')) return '#fb923c'; // Arancio
    return '#a78bfa'; // Viola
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

      {/* ── PANNELLO SINISTRO: ALBERO BASE FORM & SELETTORE ── */}
      <aside className="bf-tree-aside">
        <header className="bf-tree-head">
          <div className="bf-tree-header-top">
            <span className="bf-tree-badge-title">
              <Sparkles size={13} /> Base Form · Starter
            </span>
            <span className="bf-tree-count-pill">
              {mode === 'lean-4' ? '4 Sezioni Core' : '6 Pilastri Full'}
            </span>
          </div>

          {/* Selettore 4 Sezioni Base vs 6 Pilastri Espansi */}
          <div className="bf-mode-switcher">
            <button
              type="button"
              className={`bf-mode-btn ${mode === 'lean-4' ? 'is-active' : ''}`}
              onClick={() => {
                setMode('lean-4');
                setSelectedNodeId('bf-lean-1');
              }}
              title="Struttura essenziale snella a 4 sezioni (Consigliata per avviare nuovi progetti)"
            >
              <Zap size={13} /> 4 Sezioni Base
            </button>
            <button
              type="button"
              className={`bf-mode-btn ${mode === 'expanded-6' ? 'is-active' : ''}`}
              onClick={() => {
                setMode('expanded-6');
                setSelectedNodeId('bf-full-1');
              }}
              title="Struttura espansa a 6 pilastri architetturali completi"
            >
              <Layers size={13} /> 6 Pilastri
            </button>
          </div>
        </header>

        {/* Ricerca e Filtri */}
        <div className="bf-tree-controls">
          <div className="bf-search-box">
            <Search size={14} color="#64748b" />
            <input
              type="text"
              placeholder="Cerca sezione, WBS o guida..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Elenco Nodi dell'Albero */}
        <div className="bf-tree-scroll">
          {filteredNodes.map((node) => {
            const isSelected = selectedNode?.id === node.id;
            const isRoot = !node.parentId;
            const nodeColor = getNodeColor(node.wbsCode);

            return (
              <div
                key={node.id}
                className={`bf-tree-item ${isSelected ? 'is-selected' : ''}`}
                style={{ paddingLeft: isRoot ? 10 : 26 }}
                onClick={() => setSelectedNodeId(node.id)}
              >
                {isRoot ? (
                  <Folder
                    size={14}
                    color={nodeColor}
                    strokeWidth={2.2}
                    style={{ flexShrink: 0 }}
                  />
                ) : (
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: nodeColor,
                      flexShrink: 0,
                    }}
                  />
                )}
                <span
                  className="bf-tree-wbs"
                  style={{
                    color: nodeColor,
                    borderColor: `${nodeColor}44`,
                  }}
                >
                  {node.wbsCode}
                </span>
                <span className="bf-tree-title">{node.title}</span>
                <span className="bf-tree-status-dot">●</span>
              </div>
            );
          })}
        </div>

        {/* Footer Albero: Pulsante Crea Nuovo Progetto da questa Base */}
        <footer className="bf-tree-footer">
          <button
            type="button"
            className="bf-create-btn"
            onClick={() => onOpenNewProjectModal(mode === 'lean-4' ? 'lean-4' : 'form-full')}
          >
            <Plus size={15} /> Crea Project da questa Base
          </button>
        </footer>
      </aside>

      {/* ── PANNELLO DESTRO: CONTENUTO GUIDA & BENTO CARDS ── */}
      <main className="bf-content-main">
        {selectedNode ? (
          <>
            {/* Header della Sezione Selezionata */}
            <header className="bf-node-hero">
              <div className="bf-hero-left">
                <div className="bf-hero-crumb">
                  <span>BASE FORM</span>
                  <span>›</span>
                  <span>{mode === 'lean-4' ? '4 SEZIONI BASE' : '6 PILASTRI'}</span>
                  <span>›</span>
                  <span className="active">WBS {selectedNode.wbsCode}</span>
                </div>
                <div className="bf-hero-title-row">
                  <span
                    className="bf-wbs-hero-badge"
                    style={{
                      color: getNodeColor(selectedNode.wbsCode),
                      borderColor: `${getNodeColor(selectedNode.wbsCode)}55`,
                      background: `${getNodeColor(selectedNode.wbsCode)}1A`,
                    }}
                  >
                    WBS {selectedNode.wbsCode}
                  </span>
                  <h1 className="bf-hero-h1">{selectedNode.title}</h1>
                  <span className="bf-hero-guide-badge">
                    <Sparkles size={11} /> Traccia Guida Attiva
                  </span>
                </div>
              </div>

              <div className="bf-hero-actions">
                <button
                  type="button"
                  className="bf-hero-action-btn"
                  onClick={copyMarkdown}
                  title="Copia l'intera traccia guida in formato Markdown per ChatGPT, Claude o documentazione"
                >
                  <Copy size={13} /> Copia Guida
                </button>
                <button
                  type="button"
                  className="bf-hero-action-btn is-primary"
                  onClick={() => onOpenNewProjectModal(mode === 'lean-4' ? 'lean-4' : 'form-full')}
                  title="Apri modale per creare un nuovo progetto inizializzato con questa struttura"
                >
                  <Plus size={14} /> Usa questa Base
                </button>
              </div>
            </header>

            {/* Sub-Tabs Orizzontali a Pillola (Esatto stile INFO) */}
            <nav className="bf-subtabs" aria-label="Tab guida base">
              {TABS.map((tab) => {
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

            {/* Bento Grid Ordinata (Zero dispersione, Calm-Reading) */}
            <div className="bf-bento-grid">
              <p className="bf-neutral-note">
                💡 <strong>Base Form è la guida di riferimento da usare quando inizi un progetto.</strong>{' '}
                Definisce i componenti fondamentali, i requisiti da implementare e i controlli per evitare dispersioni.
              </p>

              {/* TAB 1: PANORAMICA & SCOPO */}
              {activeTab === 'overview' && (
                <>
                  {/* Top Row: A Cosa Serve & Funzionalità Chiave */}
                  <div className="bf-two-cols">
                    {/* Card A Cosa Serve */}
                    <article className="bf-bento-card">
                      <header className="bf-bento-card-head">
                        <div className="bf-bento-card-head-left">
                          <Target size={16} color="#39ff14" />
                          <h3>A cosa serve · Scopo del Modulo</h3>
                        </div>
                        <span className="bf-bento-card-badge">{selectedNode.status}</span>
                      </header>
                      <p className="bf-purpose-text">{selectedNode.purpose}</p>
                    </article>

                    {/* Card Funzionalità Base da Implementare */}
                    <article className="bf-bento-card">
                      <header className="bf-bento-card-head">
                        <div className="bf-bento-card-head-left">
                          <CheckCircle2 size={16} color="#22d3ee" />
                          <h3>Funzionalità base da implementare</h3>
                        </div>
                        <span className="bf-bento-card-badge">Requisiti ({selectedNode.features.length})</span>
                      </header>
                      <ul className="bf-features-list">
                        {selectedNode.features.map((feat, idx) => (
                          <li key={idx} className="bf-feature-item">
                            <Check size={14} />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </article>
                  </div>

                  {/* Bottom Row: Procedura Rapida (Lime Frame) + Risorse Consigliate */}
                  <div className="bf-two-cols">
                    {/* Card Procedura Operativa */}
                    <article className="bf-bento-card is-lime-frame">
                      <header className="bf-bento-card-head">
                        <div className="bf-bento-card-head-left">
                          <BookOpen size={16} color="#39ff14" />
                          <h3>Come farlo · Sintesi Operativa</h3>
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
                        {selectedNode.procedure.slice(0, 3).map((step, idx) => (
                          <li key={idx} className="bf-step-row">
                            <span className="bf-step-number">{idx + 1}</span>
                            <span>{step.replace(/^\d+\.\s*/, '')}</span>
                          </li>
                        ))}
                      </ul>
                    </article>

                    {/* Card Risorse Consigliate */}
                    <article className="bf-bento-card">
                      <header className="bf-bento-card-head">
                        <div className="bf-bento-card-head-left">
                          <Link2 size={16} color="#facc15" />
                          <h3>Risorse &amp; Strumenti Consigliati</h3>
                        </div>
                        <button
                          type="button"
                          className="bf-quick-btn"
                          onClick={() => setActiveTab('resources')}
                        >
                          Tutte le risorse →
                        </button>
                      </header>
                      <div className="bf-resources-grid">
                        {selectedNode.resources.slice(0, 2).map((res, idx) => (
                          <div key={idx} className="bf-resource-card">
                            <div className="bf-res-top">
                              <span className="bf-res-name">{res.name}</span>
                              {res.badge && <span className="bf-res-badge">{res.badge}</span>}
                            </div>
                            <p className="bf-res-desc">{res.description}</p>
                          </div>
                        ))}
                      </div>
                    </article>
                  </div>
                </>
              )}

              {/* TAB 2: PROCEDURA DETTAGLIATA STEP-BY-STEP */}
              {activeTab === 'procedure' && (
                <div className="bf-two-cols">
                  <article className="bf-bento-card is-lime-frame">
                    <header className="bf-bento-card-head">
                      <div className="bf-bento-card-head-left">
                        <BookOpen size={16} color="#39ff14" />
                        <h3>Procedura Operativa Completa Step-by-Step</h3>
                      </div>
                      <span className="bf-bento-card-badge">{selectedNode.procedure.length} Passaggi</span>
                    </header>
                    <ul className="bf-steps-list">
                      {selectedNode.procedure.map((step, idx) => (
                        <li key={idx} className="bf-step-row">
                          <span className="bf-step-number">{idx + 1}</span>
                          <span>{step.replace(/^\d+\.\s*/, '')}</span>
                        </li>
                      ))}
                    </ul>
                  </article>

                  <article className="bf-bento-card">
                    <header className="bf-bento-card-head">
                      <div className="bf-bento-card-head-left">
                        <ShieldCheck size={16} color="#facc15" />
                        <h3>Cosa Non Dimenticare &amp; Errori Comuni</h3>
                      </div>
                    </header>
                    <ul className="bf-features-list">
                      {selectedNode.dontForget.map((note, idx) => (
                        <li key={idx} className="bf-feature-item">
                          <span style={{ color: '#facc15', fontWeight: 800 }}>⚠</span>
                          <span>{note}</span>
                        </li>
                      ))}
                    </ul>
                  </article>
                </div>
              )}

              {/* TAB 3: RISORSE CONSIGLIATE */}
              {activeTab === 'resources' && (
                <article className="bf-bento-card">
                  <header className="bf-bento-card-head">
                    <div className="bf-bento-card-head-left">
                      <Link2 size={16} color="#39ff14" />
                      <h3>Librerie, Icone, Framework e Riferimenti Consigliati</h3>
                    </div>
                  </header>
                  <div className="bf-resources-grid">
                    {selectedNode.resources.map((res, idx) => (
                      <div key={idx} className="bf-resource-card">
                        <div className="bf-res-top">
                          <span className="bf-res-name">{res.name}</span>
                          {res.badge && <span className="bf-res-badge">{res.badge}</span>}
                        </div>
                        <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600 }}>{res.category}</span>
                        <p className="bf-res-desc">{res.description}</p>
                      </div>
                    ))}
                  </div>
                </article>
              )}

              {/* TAB 4: CHECKLIST DI VERIFICA */}
              {activeTab === 'checklist' && (
                <article className="bf-bento-card">
                  <header className="bf-bento-card-head">
                    <div className="bf-bento-card-head-left">
                      <ListChecks size={16} color="#39ff14" />
                      <h3>Checklist di Collaudo &amp; Requisiti Minimi</h3>
                    </div>
                    <span className="bf-bento-card-badge">
                      {selectedNode.checklists.filter((c) => checkedMap[c.id]).length}/
                      {selectedNode.checklists.length} Verificati
                    </span>
                  </header>
                  <div className="bf-checklist-list">
                    {selectedNode.checklists.map((check) => {
                      const isChecked = Boolean(checkedMap[check.id]);
                      return (
                        <div
                          key={check.id}
                          className={`bf-check-row ${isChecked ? 'is-checked' : ''}`}
                          onClick={() => toggleCheck(check.id)}
                        >
                          <div className="bf-check-box">
                            {isChecked && <Check size={12} strokeWidth={3} />}
                          </div>
                          <span className="bf-check-text">{check.text}</span>
                        </div>
                      );
                    })}
                  </div>
                </article>
              )}

              {/* TAB 5: STANDARD OBSIDIAN 15PX */}
              {activeTab === 'standards' && (
                <article className="bf-bento-card">
                  <header className="bf-bento-card-head">
                    <div className="bf-bento-card-head-left">
                      <ShieldCheck size={16} color="#39ff14" />
                      <h3>Linee Guida Architetturali &amp; Obsidian Visual System</h3>
                    </div>
                    <span className="bf-bento-card-badge">Zero Dispersione</span>
                  </header>
                  <div className="bf-rules-list">
                    {selectedNode.obsidianStandards.map((rule, idx) => (
                      <div key={idx} className="bf-rule-item">
                        <span>🛡️</span>
                        <span>{rule}</span>
                      </div>
                    ))}
                  </div>
                </article>
              )}
            </div>
          </>
        ) : (
          <div style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>
            Nessuna sezione selezionata.
          </div>
        )}
      </main>
    </div>
  );
};
