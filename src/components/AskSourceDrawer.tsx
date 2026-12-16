import React, { useMemo, useState } from 'react';
import {
  Check,
  ExternalLink,
  Eye,
  Folder,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { CatalogResource, RealTask } from '../types';
import { RESOURCE_FOLDERS } from '../data/orbitCatalog';

interface AskSourceDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  catalog: CatalogResource[];
  totalRawResourcesCount: number;
  activeTask: RealTask | null;
  trashedResourceIds: string[];
  onToggleLinkToActiveTask: (resourceId: string) => void;
  onToggleTrashResourceSandbox: (resourceId: string) => void;
}

export const AskSourceDrawer: React.FC<AskSourceDrawerProps> = ({
  isOpen,
  onClose,
  catalog,
  totalRawResourcesCount,
  activeTask,
  trashedResourceIds,
  onToggleLinkToActiveTask,
  onToggleTrashResourceSandbox,
}) => {
  const [selectedFolderId, setSelectedFolderId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyFreeOpenSource, setOnlyFreeOpenSource] = useState(false);
  const [livePreviewRes, setLivePreviewRes] = useState<CatalogResource | null>(null);

  const trashedSet = useMemo(() => new Set(trashedResourceIds), [trashedResourceIds]);

  const activeCatalog = useMemo(
    () => catalog.filter((r) => !trashedSet.has(r.id)),
    [catalog, trashedSet]
  );

  const trashedCatalog = useMemo(
    () => catalog.filter((r) => trashedSet.has(r.id)),
    [catalog, trashedSet]
  );

  // Sticky Shortcut pinned resources (BentoGrids, COSS UI, Lucide Icons, Raindrop)
  const shortcutResources = useMemo(
    () =>
      activeCatalog.filter(
        (r) =>
          r.id === 'orbit:builtin:bento-grids' ||
          r.id === 'orbit:builtin:coss-primitives' ||
          r.id === 'orbit:builtin:ui-primitives' ||
          r.id === 'orbit:builtin:lucide-icons' ||
          r.url.toLowerCase().includes('raindrop.io')
      ).slice(0, 6),
    [activeCatalog]
  );

  const filteredResources = useMemo(() => {
    if (selectedFolderId === 'trash') {
      return trashedCatalog;
    }
    let list = activeCatalog;
    if (selectedFolderId !== 'all') {
      list = list.filter((r) => r.folderId === selectedFolderId);
    }
    if (onlyFreeOpenSource) {
      list = list.filter((r) => r.isFreeOrOpenSource);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.purpose.toLowerCase().includes(q) ||
          r.url.toLowerCase().includes(q) ||
          r.tags.some((t) => t.toLowerCase().includes(q)) ||
          r.usedIn.some((u) => u.toLowerCase().includes(q))
      );
    }
    return list;
  }, [
    selectedFolderId,
    trashedCatalog,
    activeCatalog,
    onlyFreeOpenSource,
    searchQuery,
  ]);

  if (!isOpen) return null;

  const linkedIds = new Set(activeTask?.formResourceIds || []);

  return (
    <aside className="ask-source-drawer" aria-label="Ask Source · Resource Hub Companion">
      {/* Header */}
      <header className="ask-drawer-header">
        <div className="ask-drawer-title-group">
          <div className="ask-title-row">
            <Sparkles size={16} style={{ color: 'var(--accent-primary)' }} />
            <h3>ASK SOURCE · RESOURCE HUB</h3>
          </div>
          <span className="ask-subtitle">
            {totalRawResourcesCount} risorse reali indicizzate · Albero a cartelle + Shortcut
          </span>
        </div>

        <button
          type="button"
          className="ask-close-btn"
          onClick={onClose}
          title="Chiudi pannello Ask Source (lavora a tutto schermo)"
        >
          <X size={16} />
        </button>
      </header>

      {/* Active Target Node Indicator */}
      {activeTask && (
        <div className="ask-active-target">
          <span>Collega in 1 click al ramo attivo:</span>
          <strong>{activeTask.title}</strong>
        </div>
      )}

      {/* STICKY 📌 SHORTCUT BAR (Always in view as requested in step 864!) */}
      <div className="ask-shortcuts-sticky">
        <div className="ask-shortcut-label">
          <Pin size={12} /> <span>📌 SHORTCUT RAPIDE</span>
        </div>
        <div className="ask-shortcut-pills">
          {shortcutResources.map((sc) => (
            <button
              key={sc.id}
              type="button"
              className="ask-shortcut-pill"
              onClick={() => {
                if (sc.livePreviewUrl) {
                  setLivePreviewRes(sc);
                } else if (sc.url && sc.url.startsWith('http')) {
                  window.open(sc.url, '_blank', 'noopener,noreferrer');
                } else {
                  setSelectedFolderId(sc.folderId || 'all');
                  setSearchQuery(sc.name.split('·')[0].trim());
                }
              }}
              title={`${sc.name} — ${sc.description}`}
            >
              <span>{sc.name.replace('Personal Design · ', '✨ ').slice(0, 26)}</span>
            </button>
          ))}
        </div>
      </div>

      {/* COLORED FOLDER TREE (Raindrop-inspired folder hierarchy, step 864!) */}
      <div className="ask-folders-tree">
        <div className="ask-folders-head">
          <span>RESOURCE HUB · CARTELLE COLORATE</span>
          <button
            type="button"
            className={`ask-trash-pill ${selectedFolderId === 'trash' ? 'active' : ''}`}
            onClick={() =>
              setSelectedFolderId(selectedFolderId === 'trash' ? 'all' : 'trash')
            }
          >
            <Trash2 size={12} /> Cestino ({trashedCatalog.length})
          </button>
        </div>

        <div className="ask-folders-list">
          <button
            type="button"
            className={`ask-folder-row ${selectedFolderId === 'all' ? 'active' : ''}`}
            onClick={() => setSelectedFolderId('all')}
          >
            <span className="ask-folder-dot" style={{ background: 'var(--accent-primary)' }} />
            <span className="ask-folder-name">Tutte le Cartelle &amp; Spazi</span>
            <span className="ask-folder-count">{activeCatalog.length}</span>
          </button>

          {RESOURCE_FOLDERS.map((folder) => {
            const count = activeCatalog.filter((r) => r.folderId === folder.id).length;
            const isSelected = selectedFolderId === folder.id;
            return (
              <button
                key={folder.id}
                type="button"
                className={`ask-folder-row ${isSelected ? 'active' : ''}`}
                onClick={() => setSelectedFolderId(folder.id)}
              >
                <span
                  className="ask-folder-icon-circle"
                  style={{
                    color: folder.color,
                    background: `${folder.color}1F`,
                    borderColor: `${folder.color}4D`,
                  }}
                >
                  <Folder size={12} />
                </span>
                <span className="ask-folder-name">{folder.name}</span>
                <span className="ask-folder-count">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Search & Free/Open-Source Filter */}
      <div className="ask-search-bar">
        <div className="ask-search-input-wrap">
          <Search size={14} />
          <input
            type="text"
            placeholder="Cerca website, libreria, AI agent, tag o 'Raindrop'..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button type="button" onClick={() => setSearchQuery('')}>
              <X size={12} />
            </button>
          )}
        </div>

        <button
          type="button"
          className={`ask-free-toggle ${onlyFreeOpenSource ? 'active' : ''}`}
          onClick={() => setOnlyFreeOpenSource((v) => !v)}
        >
          ★ Solo Gratis / Open Source
        </button>
      </div>

      {/* Resource Cards List (Calm high-contrast cards with "Cosa fa" + "Usata in..." + Trash) */}
      <div className="ask-resources-scroll">
        {filteredResources.length === 0 ? (
          <div className="empty-calm-box">
            {selectedFolderId === 'trash'
              ? 'Il Cestino del Resource Hub è vuoto.'
              : 'Nessuna risorsa corrisponde ai filtri selezionati.'}
          </div>
        ) : (
          filteredResources.map((res) => {
            const isLinked = linkedIds.has(res.id);
            const isTrashed = trashedSet.has(res.id);
            const folderMeta = RESOURCE_FOLDERS.find((f) => f.id === res.folderId);

            return (
              <article
                key={res.id}
                className={`ask-res-card ${isLinked ? 'is-linked' : ''}`}
              >
                <div className="ask-res-top">
                  <span
                    className="ask-res-folder-tag"
                    style={{
                      color: folderMeta?.color || 'var(--accent-primary)',
                      borderColor: `${folderMeta?.color || '#38bdf8'}44`,
                    }}
                  >
                    {folderMeta?.shortName || res.kind}
                  </span>

                  <div className="ask-res-top-right">
                    {res.isFreeOrOpenSource && (
                      <span className="res-free-badge">Gratis / OS</span>
                    )}
                    <button
                      type="button"
                      className="ask-trash-icon-btn"
                      onClick={() => onToggleTrashResourceSandbox(res.id)}
                      title={isTrashed ? 'Ripristina dal Cestino' : 'Sposta nel Cestino'}
                    >
                      {isTrashed ? <RotateCcw size={13} /> : <Trash2 size={13} />}
                    </button>
                  </div>
                </div>

                <h4 className="ask-res-title">{res.name}</h4>

                {/* "Cosa fa" description */}
                {(res.description || res.purpose) && (
                  <p className="ask-res-desc">
                    <strong>Cosa fa:</strong> {res.description || res.purpose}
                  </p>
                )}

                {/* Explicit "Usata in..." badges (including Raindrop -> Resource Hub + Projects › TASK!) */}
                {res.usedIn && res.usedIn.length > 0 && (
                  <div className="res-usedin-row">
                    {res.usedIn.map((u, idx) => (
                      <span key={idx} className="res-usedin-chip">
                        📌 Usata in: {u}
                      </span>
                    ))}
                  </div>
                )}

                {/* Actions Footer */}
                <div className="ask-res-footer">
                  <div className="ask-res-links">
                    {res.livePreviewUrl && (
                      <button
                        type="button"
                        className="ask-preview-btn"
                        onClick={() => setLivePreviewRes(res)}
                      >
                        <Eye size={12} /> Anteprima HD Live
                      </button>
                    )}
                    {res.url && res.url.startsWith('http') && (
                      <a
                        href={res.url}
                        target="_blank"
                        rel="noreferrer"
                        className="res-open-link"
                      >
                        Apri Sito <ExternalLink size={11} />
                      </a>
                    )}
                  </div>

                  {activeTask && !isTrashed && (
                    <button
                      type="button"
                      className={`ask-connect-btn ${isLinked ? 'connected' : ''}`}
                      onClick={() => onToggleLinkToActiveTask(res.id)}
                    >
                      {isLinked ? (
                        <>
                          <Check size={12} /> Collegata
                        </>
                      ) : (
                        <>
                          <Plus size={12} /> Collega al Ramo
                        </>
                      )}
                    </button>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Live Preview Modal for Personal Design Studio HD Assets */}
      {livePreviewRes && livePreviewRes.livePreviewUrl && (
        <div
          className="modal-backdrop"
          onClick={() => setLivePreviewRes(null)}
        >
          <div
            className="live-preview-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="live-preview-header">
              <div>
                <h4>{livePreviewRes.name}</h4>
                <span>{livePreviewRes.description}</span>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <a
                  href={livePreviewRes.livePreviewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary-calm"
                >
                  Apri a tutto schermo <ExternalLink size={13} />
                </a>
                <button
                  type="button"
                  className="btn-secondary-calm"
                  onClick={() => setLivePreviewRes(null)}
                >
                  <X size={15} /> Chiudi
                </button>
              </div>
            </header>
            <iframe
              src={livePreviewRes.livePreviewUrl}
              title={livePreviewRes.name}
              className="live-preview-iframe"
            />
          </div>
        </div>
      )}
    </aside>
  );
};
