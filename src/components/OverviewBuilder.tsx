import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Columns2, Edit3, Eye, EyeOff, GripVertical, Plus, RotateCcw, Rows3, Save, Trash2 } from 'lucide-react';
import {
  BUILDER_CARDS, DEFAULT_BUILDER_LAYOUT, DEFAULT_PROJECT_FOLDER_BUILDER_LAYOUT, builderCardHorizontalCols, builderCardMaxHorizontalCols, builderCardMinHorizontalWidth, builderCardSpan, builderCardSupportsHorizontal, builderCardWidth, builderResourceOpen, loadTradingVaultLocal, normalizeBuilderLayout,
  saveTradingVaultLocal, type BuilderCardId, type BuilderCardWidth,
  type OverviewBuilderLayout, type TradingVaultEntryType, type TradingVaultSite,
} from '../data/tradingVaultData';
import '../styles/overview-builder.css';

type BuilderTemplate = { id: string; name: string; layout: OverviewBuilderLayout; createdAt: string };
const CARD_ABBREVIATIONS: Record<BuilderCardId, string> = { covers: 'Cop', 'usato-per': 'Uso', howto: 'Cmd', funzionamento: 'Fun', tasks: 'Tsk', resources: 'Ris', notes: 'Not', 'ai-mcp': 'MCP' };
const isCardVisibleInScope = (id: BuilderCardId, scope: string, _entryType: TradingVaultEntryType) => {
  if (id === 'ai-mcp') return scope === 'overview';
  return true;
};
const resourceSuffix = (layout: OverviewBuilderLayout, scope: string) => {
  const open = builderResourceOpen(layout, scope === 'overview' ? 'overview' : 'folder');
  return (['repo', 'website', 'images'] as const).map((key) => open[key] ? 'O' : 'X').join('');
};
const WIDTH_OPTIONS_WITH_HALF: readonly BuilderCardWidth[] = [1, 1.5, 2, 2.5, 3, 4];
const WIDTH_OPTIONS_AI_MCP: readonly BuilderCardWidth[] = [1, 1.5, 2, 3, 4];
const WIDTH_LABELS: Record<BuilderCardWidth, string> = {
  1: 'Un quarto di riga',
  1.5: 'Tre ottavi di riga',
  2: 'Metà riga',
  2.5: 'Cinque ottavi di riga',
  3: 'Tre quarti di riga',
  4: 'Riga intera',
};
const widthOptionsForCard = (id: BuilderCardId): readonly BuilderCardWidth[] => {
  if (id === 'ai-mcp') return WIDTH_OPTIONS_AI_MCP;
  return WIDTH_OPTIONS_WITH_HALF;
};
const layoutName = (layout: OverviewBuilderLayout, scope: string, entryType: TradingVaultEntryType) =>
  layout.cards.filter((id) => !layout.hidden.includes(id) && isCardVisibleInScope(id, scope, entryType))
    .map((id) => `${CARD_ABBREVIATIONS[id]} ${builderCardWidth(layout, id)}${id === 'resources' ? ` ${resourceSuffix(layout, scope)}` : ''}`).join(' - ') || 'Layout vuoto';
const displayedLayoutName = (name: string, layout: OverviewBuilderLayout, scope: string) =>
  name.split(' - ').every((part) => /^(?:Cop|Not|Ris|Tsk|C U|Fun|MCP) (?:[12]\.5|[1-4])(?: ?[OX]{1,3})?$/.test(part))
    ? name.replace(/\bRis ([12]\.5|[1-4])(?: ?[OX]{1,3})?\b/, `Ris $1 ${resourceSuffix(layout, scope)}`)
    : name;

export const OverviewBuilder: React.FC<{ onUse: (type: TradingVaultEntryType) => void }> = ({ onUse }) => {
  const [sites, setSites] = useState<TradingVaultSite[]>(loadTradingVaultLocal);
  const [type, setType] = useState<TradingVaultEntryType>('website');
  const [siteId, setSiteId] = useState('');
  const [scope, setScope] = useState('overview');
  const [draft, setDraft] = useState<OverviewBuilderLayout>(DEFAULT_BUILDER_LAYOUT);
  const [saved, setSaved] = useState<OverviewBuilderLayout>(DEFAULT_BUILDER_LAYOUT);
  const [status, setStatus] = useState('');
  const [dragged, setDragged] = useState<BuilderCardId | null>(null);
  const [templates, setTemplates] = useState<BuilderTemplate[]>([]);
  const [templateId, setTemplateId] = useState('');
  const [editingTemplateId, setEditingTemplateId] = useState('');
  const [editingTemplateName, setEditingTemplateName] = useState('');
  const [manualTemplateName, setManualTemplateName] = useState(false);

  useEffect(() => {
    fetch('/api/orbit-777/builder-templates', { cache: 'no-store' })
      .then((response) => response.ok ? response.json() : { templates: [] })
      .then((data) => setTemplates(Array.isArray(data.templates) ? data.templates : []))
      .catch(() => setStatus('Impossibile caricare i layout salvati'));
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/orbit-777/trading-vault', { cache: 'no-store' }).then((r) => r.ok ? r.json() : null)
      .then((data) => {
        if (active && Array.isArray(data?.sites)) {
          const local = loadTradingVaultLocal();
          const updated = data.sites.map((site: TradingVaultSite) => ({
            ...site, builderLayouts: site.builderLayouts || local.find((entry) => entry.id === site.id)?.builderLayouts || {},
          }));
          setSites(updated);
        }
      }).catch(() => {});
    return () => { active = false; };
  }, []);

  const choices = useMemo(() => sites.filter((site) => (site.entryType || 'website') === type), [sites, type]);
  const selectedId = choices.some((site) => site.id === siteId) ? siteId : choices[0]?.id || '';
  const site = choices.find((entry) => entry.id === selectedId);
  const folders = (site?.sections || []).filter((section) => !section.parentId);
  const selectedScope = scope === 'overview' || folders.some((folder) => folder.id === scope) ? scope : 'overview';
  const cardsForScope = draft.cards.filter((id) => isCardVisibleInScope(id, selectedScope, type));
  const layoutKey = `${selectedId}:${selectedScope}`;

  useEffect(() => {
    const fallback = type === 'project' && selectedScope !== 'overview' ? DEFAULT_PROJECT_FOLDER_BUILDER_LAYOUT : undefined;
    const next = normalizeBuilderLayout(site?.builderLayouts?.[selectedScope] || fallback);
    setDraft(next);
    setSaved(next);
    setStatus('');
  }, [layoutKey, site?.builderLayouts, type, selectedScope]);

  const move = (id: BuilderCardId, to: number) => {
    setDraft((prev) => {
      const visible = prev.cards.filter((card) => card !== id && isCardVisibleInScope(card, selectedScope, type));
      const excluded = prev.cards.filter((card) => !isCardVisibleInScope(card, selectedScope, type));
      visible.splice(Math.max(0, Math.min(to, visible.length)), 0, id);
      return { ...prev, cards: [...visible, ...excluded] };
    });
  };
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const standardTemplate = templates.find((item) => item.id === 'standard');
  const selectedTemplate = templates.find((item) => item.id === templateId);
  const updateTemplates = async (change: (current: BuilderTemplate[]) => BuilderTemplate[]) => {
    const response = await fetch('/api/orbit-777/builder-templates', { cache: 'no-store' });
    if (!response.ok) throw new Error('Impossibile leggere i layout salvati');
    const remote = await response.json();
    const next = change(Array.isArray(remote.templates) ? remote.templates : []);
    const result = await fetch('/api/orbit-777/builder-templates', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ templates: next }),
    });
    if (!result.ok) throw new Error('Il layout non è stato salvato');
    setTemplates(next);
    return next;
  };
  const saveTemplate = async () => {
    const name = layoutName(draft, selectedScope, type);
    const template: BuilderTemplate = { id: crypto.randomUUID(), name, layout: normalizeBuilderLayout(draft), createdAt: new Date().toISOString() };
    try {
      await updateTemplates((current) => [...current, template]);
      setTemplateId(template.id);
      setStatus(`Layout “${name}” salvato`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Salvataggio del modello non riuscito');
    }
  };
  const editTemplate = (id: string) => {
    const template = id === 'standard' ? standardTemplate : templates.find((item) => item.id === id);
    const layout = normalizeBuilderLayout(template?.layout || DEFAULT_BUILDER_LAYOUT);
    setTemplateId(id);
    setDraft(layout);
    setEditingTemplateId(id);
    setEditingTemplateName(layoutName(layout, selectedScope, type));
    setManualTemplateName(false);
    setStatus(`Modifica “${template?.name || 'Standard'}” nelle Card e ordine, poi salva il layout`);
  };
  const saveEditedTemplate = async () => {
    const name = (manualTemplateName ? editingTemplateName : layoutName(draft, selectedScope, type)).trim();
    if (!name || !editingTemplateId) return;
    try {
      await updateTemplates((current) => {
        const existing = current.find((item) => item.id === editingTemplateId);
        const updated = { id: editingTemplateId, name, layout: normalizeBuilderLayout(draft), createdAt: existing?.createdAt || new Date().toISOString() };
        return existing ? current.map((item) => item.id === editingTemplateId ? updated : item) : [...current, updated];
      });
      setTemplateId(editingTemplateId);
      setEditingTemplateId('');
      setStatus(`Layout “${name}” aggiornato. Usa Applica per assegnarlo alla schermata.`);
    } catch (error) { setStatus(error instanceof Error ? error.message : 'Aggiornamento non riuscito'); }
  };
  const deleteTemplate = async (id: string) => {
    const template = templates.find((item) => item.id === id);
    if (!template || !window.confirm(id === 'standard' ? 'Ripristinare il layout Standard originale? Le schermate già salvate restano invariate.' : `Eliminare il layout “${template.name}”? Le schermate già salvate restano invariate.`)) return;
    try {
      await updateTemplates((current) => current.filter((item) => item.id !== id));
      if (editingTemplateId === id) setEditingTemplateId('');
      setTemplateId('');
      setStatus(id === 'standard' ? 'Layout Standard ripristinato' : `Layout “${template.name}” eliminato`);
    } catch (error) { setStatus(error instanceof Error ? error.message : 'Eliminazione non riuscita'); }
  };
  const applyTemplate = () => {
    const layout = templateId === 'standard' ? standardTemplate?.layout || DEFAULT_BUILDER_LAYOUT : selectedTemplate?.layout;
    if (!layout) return;
    setDraft(normalizeBuilderLayout(layout));
    setTemplateId('');
    setEditingTemplateId('');
    setStatus('Layout pronto: salva per applicarlo alla schermata');
  };
  const previewLayout = editingTemplateId ? draft : templateId === 'standard' ? standardTemplate?.layout || DEFAULT_BUILDER_LAYOUT : selectedTemplate?.layout || draft;
  const previewCards = previewLayout.cards.filter((id) => isCardVisibleInScope(id, selectedScope, type));
  const save = async (use: boolean) => {
    if (!site) return;
    setStatus('Salvataggio…');
    try {
      const result = await fetch('/api/orbit-777/trading-vault', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ siteId: site.id, scope: selectedScope, layout: { ...draft, flowVersion: 2 } }),
      });
      if (!result.ok) throw new Error('Il server non ha salvato la configurazione');
      const payload = await result.json();
      if (!Array.isArray(payload.sites)) throw new Error('Risposta del server non valida');
      const next: TradingVaultSite[] = payload.sites;
      setSites(next);
      saveTradingVaultLocal(next);
      setSaved(draft);
      setStatus('Schermata salvata');
      if (use) {
        sessionStorage.setItem('orbit777-builder-open-target', JSON.stringify({ siteId: site.id, scope: selectedScope }));
        onUse(type);
      }
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Salvataggio non riuscito');
    }
  };

  return <main className="orb-builder">
    <div className="orb-builder-toolbar">
      <div className="orb-builder-field"><span>Tipo</span><div className="orb-builder-segment" role="group" aria-label="Tipo di contenuto">{(['website', 'project'] as const).map((value) => <button key={value} type="button" className={type === value ? 'is-active' : ''} onClick={() => { setType(value); setSiteId(''); setScope('overview'); }}>{value === 'website' ? 'Website' : 'Project'}</button>)}</div></div>
      <label className="orb-builder-field"><span>{type === 'website' ? 'Website' : 'Project'}</span><select value={selectedId} onChange={(event) => { setSiteId(event.target.value); setScope('overview'); }}>{choices.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label>
      <label className="orb-builder-field"><span>Schermata</span><select value={selectedScope} onChange={(event) => setScope(event.target.value)}><option value="overview">Overview</option>{folders.map((folder) => <option key={folder.id} value={folder.id}>{folder.title}</option>)}</select></label>
    </div>
    {!site ? <div className="orb-builder-empty">Nessun elemento disponibile. Crea prima un {type === 'website' ? 'Website' : 'Project'}.</div> : <>
      <div className="orb-builder-main">
        <aside className="orb-builder-controls">
          <div className="orb-builder-control-head"><h2>Card e ordine</h2><span>1 = ¼ · 1.5 = ⅜ · 2 = ½ · 2.5 = ⅝ · 3 = ¾ · 4 = intera</span></div>
          <div className="orb-builder-list">{cardsForScope.map((id, index) => <React.Fragment key={id}><div className={`orb-builder-list-row ${draft.hidden.includes(id) ? 'is-hidden' : ''}`} draggable onDragStart={() => setDragged(id)} onDragEnd={() => setDragged(null)} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); if (dragged) move(dragged, index); setDragged(null); }}>
            <GripVertical size={16} /><strong>{BUILDER_CARDS.find((card) => card.id === id)?.label}</strong>
            <button type="button" aria-label={`Sposta ${id} su`} disabled={index === 0} onClick={() => move(id, index - 1)}><ArrowUp size={15} /></button>
            <button type="button" aria-label={`Sposta ${id} giù`} disabled={index === cardsForScope.length - 1} onClick={() => move(id, index + 1)}><ArrowDown size={15} /></button>
            <div className="orb-builder-widths" role="group" aria-label={`Larghezza ${BUILDER_CARDS.find((card) => card.id === id)?.label}`}>
              {widthOptionsForCard(id).map((width) => <button key={width} type="button" title={WIDTH_LABELS[width]} aria-label={`${id}: larghezza ${width}`} aria-pressed={builderCardWidth(draft, id) === width} className={builderCardWidth(draft, id) === width ? 'is-active' : ''} onClick={() => setDraft((prev) => {
                const maxCols = builderCardMaxHorizontalCols(id, width);
                const nextListLayout = maxCols < 2 && prev.listLayout?.[id] === 'horizontal'
                  ? { ...prev.listLayout, [id]: 'vertical' as const }
                  : prev.listLayout;
                return { ...prev, widths: { ...prev.widths, [id]: width }, listLayout: nextListLayout };
              })}>{width}</button>)}
            </div>
            <button type="button" aria-label={`${draft.hidden.includes(id) ? 'Mostra' : 'Nascondi'} ${id}`} onClick={() => setDraft((prev) => ({ ...prev, hidden: prev.hidden.includes(id) ? prev.hidden.filter((entry) => entry !== id) : [...prev.hidden, id] }))}>{draft.hidden.includes(id) ? <EyeOff size={16} /> : <Eye size={16} />}</button>
          </div>{builderCardSupportsHorizontal(id) && (() => {
            const currentWidth = builderCardWidth(draft, id);
            const maxCols = builderCardMaxHorizontalCols(id, currentWidth);
            const minWidth = builderCardMinHorizontalWidth(id);
            const isHorizontal = builderCardHorizontalCols(draft, id) > 1;
            return <div className="orb-builder-orientation-options" role="group" aria-label={`Disposizione elenco ${BUILDER_CARDS.find((card) => card.id === id)?.label}`}>
              <span>Elenco</span>
              <button type="button" aria-pressed={!isHorizontal} onClick={() => setDraft((prev) => ({ ...prev, listLayout: { ...prev.listLayout, [id]: 'vertical' } }))}><Rows3 size={12} /> Verticale</button>
              <button type="button" disabled={maxCols < 2} aria-pressed={isHorizontal} title={maxCols < 2 ? `Per la vista orizzontale scegli dimensione almeno ${minWidth}` : `Affianca fino a ${maxCols} elementi per riga`} onClick={() => setDraft((prev) => ({ ...prev, listLayout: { ...prev.listLayout, [id]: 'horizontal' } }))}><Columns2 size={12} /> Orizzontale {maxCols >= 2 ? `(max ${maxCols})` : `(dim. ≥ ${minWidth})`}</button>
            </div>;
          })()}{id === 'covers' && <div className="orb-builder-resource-options" role="group" aria-label="Dimensioni interne copertine">
            <span>Dim. card interne</span>
            {([1, 1.5, 2, 2.5, 3, 4] as const).map((sz) => (
              <button key={sz} type="button" aria-pressed={(draft.coversInnerSize ?? 2) === sz} onClick={() => setDraft((prev) => ({ ...prev, coversInnerSize: sz }))}>
                {sz}
              </button>
            ))}
            <span>Madre</span>
            {([1.5, 2, 2.5, 3] as const).map((sz) => (
              <button key={`p-${sz}`} type="button" aria-pressed={(draft.coversParentSize ?? 2) === sz} onClick={() => setDraft((prev) => ({ ...prev, coversParentSize: sz }))}>
                {sz}
              </button>
            ))}
          </div>}{id === 'resources' && <div className="orb-builder-resource-options" role="group" aria-label="Stato iniziale delle risorse">
            <span>All’apertura della schermata</span>
            {(['repo', 'website', 'images'] as const).map((key) => {
              const open = builderResourceOpen(draft, selectedScope === 'overview' ? 'overview' : 'folder')[key];
              return <button key={key} type="button" aria-pressed={open} onClick={() => setDraft((prev) => ({ ...prev, resourceOpen: { ...prev.resourceOpen, [key]: !open } }))}>
                {key === 'repo' ? 'Repository' : key === 'website' ? 'Website' : 'Immagini'}: {open ? 'Aperto' : 'Chiuso'}
              </button>;
            })}
          </div>}</React.Fragment>)}</div>
          <button type="button" className="orb-builder-reset" onClick={() => { setTemplateId(''); setEditingTemplateId(''); setDraft(normalizeBuilderLayout(standardTemplate?.layout || DEFAULT_BUILDER_LAYOUT)); }}><RotateCcw size={15} /> Ripristina layout standard</button>
          <div className="orb-builder-saved-layouts"><div className="orb-builder-saved-heading"><h2>LAYOUT</h2><button type="button" onClick={() => void saveTemplate()}><Plus size={14} /> Salva layout</button></div>
            <div className="orb-builder-saved-list">{[{ id: 'standard', name: standardTemplate?.name || 'Standard', layout: standardTemplate?.layout || DEFAULT_BUILDER_LAYOUT }, ...templates.filter((item) => item.id !== 'standard')].map((item) => {
              const name = displayedLayoutName(item.name, item.layout, selectedScope);
              return <div key={item.id} className={`orb-builder-saved-row ${templateId === item.id ? 'is-selected' : ''}`}>
                <button type="button" className="orb-builder-saved-select" onClick={() => { setTemplateId(item.id); setEditingTemplateId(''); }}>{name}</button>
                <button type="button" className="orb-builder-saved-icon" title={`Modifica ${name}`} aria-label={`Modifica ${name}`} onClick={() => editTemplate(item.id)}><Edit3 size={15} /></button>
                {item.id !== 'standard' || standardTemplate ? <button type="button" className="orb-builder-saved-icon" title={item.id === 'standard' ? 'Ripristina Standard' : `Elimina ${name}`} aria-label={item.id === 'standard' ? 'Ripristina Standard' : `Elimina ${name}`} onClick={() => void deleteTemplate(item.id)}><Trash2 size={15} /></button> : null}
              </div>;
            })}</div>
            {templateId && !editingTemplateId && <div className="orb-builder-saved-actions"><button type="button" onClick={applyTemplate}>Applica layout selezionato</button></div>}
            {editingTemplateId && <div className="orb-builder-edit-template"><label>Nome layout<input value={manualTemplateName ? editingTemplateName : layoutName(draft, selectedScope, type)} maxLength={60} onChange={(event) => { setManualTemplateName(true); setEditingTemplateName(event.target.value); }} /></label><button type="button" disabled={manualTemplateName && !editingTemplateName.trim()} onClick={() => void saveEditedTemplate()}>Salva modifiche al layout</button><button type="button" onClick={() => setEditingTemplateId('')}>Annulla</button></div>}
          </div>
        </aside>
        <section className="orb-builder-preview" aria-label="Anteprima schermata"><div className="orb-builder-preview-head"><div><span>ANTEPRIMA</span><h2>{site.name} / {selectedScope === 'overview' ? 'Overview' : folders.find((folder) => folder.id === selectedScope)?.title}</h2></div></div>
          <div className="orb-builder-preview-grid">{previewCards.filter((id) => !previewLayout.hidden.includes(id)).map((id, index) => {
            const span = builderCardSpan(previewLayout, id);
            const width = builderCardWidth(previewLayout, id);
            const listCols = builderCardHorizontalCols(previewLayout, id);
            const listLabel = builderCardSupportsHorizontal(id)
              ? (listCols > 1 ? `Orizzontale · max ${listCols} affiancati` : 'Verticale')
              : null;
            return <div key={id} className="orb-builder-preview-card" data-builder-card={id} data-builder-width={width} style={{ gridColumn: `span ${span}` }}><span>{String(index + 1).padStart(2, '0')}</span><strong>{BUILDER_CARDS.find((card) => card.id === id)?.label}</strong><small>{id === 'resources' ? (['repo', 'website', 'images'] as const).map((key) => `${key === 'repo' ? 'Repository' : key === 'website' ? 'Website' : 'Immagini'} ${builderResourceOpen(previewLayout, selectedScope === 'overview' ? 'overview' : 'folder')[key] ? 'aperto' : 'chiuso'}`).join(' · ') : id === 'funzionamento' ? `Flusso dati · Sorgenti · ${listLabel}` : id === 'ai-mcp' ? 'Regole · Comandi · Integrazioni' : listLabel || 'Contenuto esistente'}</small></div>;
          })}</div>
          {previewCards.every((id) => previewLayout.hidden.includes(id)) && <p>Nessuna card visibile. Riattivane almeno una.</p>}
        </section>
      </div>
      <footer className="orb-builder-footer"><span>{templateId && !editingTemplateId ? 'Anteprima del layout selezionato: premi Applica per modificarlo o salvarlo sulla schermata' : status || (dirty ? 'Modifiche da salvare' : 'Configurazione pronta')}</span><button type="button" disabled={!!templateId && !editingTemplateId} onClick={() => save(false)}><Save size={16} /> Salva</button><button type="button" className="is-primary" disabled={(!!templateId && !editingTemplateId) || cardsForScope.every((id) => draft.hidden.includes(id))} onClick={() => save(true)}><Check size={16} /> Salva e usa schermata</button></footer>
    </>}
  </main>;
};
