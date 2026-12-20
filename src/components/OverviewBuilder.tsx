import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Eye, EyeOff, GripVertical, LayoutGrid, RotateCcw, Save } from 'lucide-react';
import {
  BUILDER_CARDS, DEFAULT_BUILDER_LAYOUT, builderCardSpan, loadTradingVaultLocal, normalizeBuilderLayout,
  saveTradingVaultLocal, type BuilderCardId, type BuilderGridPreset,
  type OverviewBuilderLayout, type TradingVaultEntryType, type TradingVaultSite,
} from '../data/tradingVaultData';
import '../styles/overview-builder.css';

const PRESETS: { id: BuilderGridPreset; label: string; columns: number }[] = [
  { id: '1x1', label: '1 × 1', columns: 1 },
  { id: '2x2', label: '2 × 2', columns: 2 },
  { id: '3x1', label: '3 × 1', columns: 3 },
  { id: '3x2', label: '3 × 2', columns: 3 },
  { id: '4x4', label: '4 × 4', columns: 4 },
];

export const OverviewBuilder: React.FC<{ onUse: (type: TradingVaultEntryType) => void }> = ({ onUse }) => {
  const [sites, setSites] = useState<TradingVaultSite[]>(loadTradingVaultLocal);
  const [type, setType] = useState<TradingVaultEntryType>('website');
  const [siteId, setSiteId] = useState('');
  const [scope, setScope] = useState('overview');
  const [draft, setDraft] = useState<OverviewBuilderLayout>(DEFAULT_BUILDER_LAYOUT);
  const [saved, setSaved] = useState<OverviewBuilderLayout>(DEFAULT_BUILDER_LAYOUT);
  const [status, setStatus] = useState('');
  const [dragged, setDragged] = useState<BuilderCardId | null>(null);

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
  const cardsForScope = selectedScope === 'overview' ? draft.cards : draft.cards.filter((id) => id !== 'ai-mcp');
  const layoutKey = `${selectedId}:${selectedScope}`;

  useEffect(() => {
    const next = normalizeBuilderLayout(site?.builderLayouts?.[selectedScope]);
    setDraft(next);
    setSaved(next);
    setStatus('');
  }, [layoutKey, site?.builderLayouts]);

  const move = (id: BuilderCardId, to: number) => {
    setDraft((prev) => {
      const cards = prev.cards.filter((card) => card !== id && (selectedScope === 'overview' || card !== 'ai-mcp'));
      cards.splice(Math.max(0, Math.min(to, cards.length)), 0, id);
      return { ...prev, cards: selectedScope === 'overview' ? cards : [...cards, 'ai-mcp'] };
    });
  };
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const save = async (use: boolean) => {
    if (!site) return;
    setStatus('Salvataggio…');
    try {
      const response = await fetch('/api/orbit-777/trading-vault', { cache: 'no-store' });
      const remote = response.ok ? await response.json() : null;
      const base: TradingVaultSite[] = Array.isArray(remote?.sites) ? remote.sites : sites;
      const next = base.map((entry) => entry.id === site.id
        ? { ...entry, builderLayouts: { ...(entry.builderLayouts || {}), [selectedScope]: draft } }
        : entry);
      const result = await fetch('/api/orbit-777/trading-vault', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sites: next }),
      });
      if (!result.ok) throw new Error('Il server non ha salvato la configurazione');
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
    <header className="orb-builder-hero"><div><span className="orb-builder-kicker">ORBIT 777 · WORKSPACE</span><h1>Builder</h1><p>Componi la schermata di Overview o di una cartella principale. Trascina le card, scegli la griglia e salva il risultato.</p></div><LayoutGrid size={40} /></header>
    <div className="orb-builder-toolbar">
      <div className="orb-builder-field"><span>Tipo</span><div className="orb-builder-segment" role="group" aria-label="Tipo di contenuto">{(['website', 'project'] as const).map((value) => <button key={value} type="button" className={type === value ? 'is-active' : ''} onClick={() => { setType(value); setSiteId(''); setScope('overview'); }}>{value === 'website' ? 'Website' : 'Project'}</button>)}</div></div>
      <label className="orb-builder-field"><span>{type === 'website' ? 'Website' : 'Project'}</span><select value={selectedId} onChange={(event) => { setSiteId(event.target.value); setScope('overview'); }}>{choices.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label>
      <label className="orb-builder-field"><span>Schermata</span><select value={selectedScope} onChange={(event) => setScope(event.target.value)}><option value="overview">Overview</option>{folders.map((folder) => <option key={folder.id} value={folder.id}>{folder.title}</option>)}</select></label>
    </div>
    {!site ? <div className="orb-builder-empty">Nessun elemento disponibile. Crea prima un {type === 'website' ? 'Website' : 'Project'}.</div> : <>
      <div className="orb-builder-main">
        <aside className="orb-builder-controls">
          <div className="orb-builder-control-head"><h2>Griglia</h2><span>Si adatta alla larghezza dello schermo</span></div>
          <div className="orb-builder-presets">{PRESETS.map((preset) => <button key={preset.id} type="button" className={draft.preset === preset.id ? 'is-active' : ''} onClick={() => setDraft((prev) => ({ ...prev, preset: preset.id, widths: {}, wide: [] }))}>{preset.label}</button>)}</div>
          <div className="orb-builder-control-head"><h2>Card e ordine</h2><span>1 = ¼ · 2 = ½ · 3 = riga intera</span></div>
          <div className="orb-builder-list">{cardsForScope.map((id, index) => <div key={id} className={`orb-builder-list-row ${draft.hidden.includes(id) ? 'is-hidden' : ''}`} draggable onDragStart={() => setDragged(id)} onDragEnd={() => setDragged(null)} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); if (dragged) move(dragged, index); setDragged(null); }}>
            <GripVertical size={16} /><strong>{BUILDER_CARDS.find((card) => card.id === id)?.label}</strong>
            <button type="button" aria-label={`Sposta ${id} su`} disabled={index === 0} onClick={() => move(id, index - 1)}><ArrowUp size={15} /></button>
            <button type="button" aria-label={`Sposta ${id} giù`} disabled={index === cardsForScope.length - 1} onClick={() => move(id, index + 1)}><ArrowDown size={15} /></button>
            <div className="orb-builder-widths" role="group" aria-label={`Larghezza ${BUILDER_CARDS.find((card) => card.id === id)?.label}`}>
              {([1, 2, 3] as const).map((width) => <button key={width} type="button" title={width === 1 ? 'Un quarto di riga' : width === 2 ? 'Metà riga' : 'Riga intera'} aria-label={`${id}: larghezza ${width}`} aria-pressed={builderCardSpan(draft, id) === ({ 1: 3, 2: 6, 3: 12 } as const)[width]} className={builderCardSpan(draft, id) === ({ 1: 3, 2: 6, 3: 12 } as const)[width] ? 'is-active' : ''} onClick={() => setDraft((prev) => ({ ...prev, widths: { ...prev.widths, [id]: width } }))}>{width}</button>)}
            </div>
            <button type="button" aria-label={`${draft.hidden.includes(id) ? 'Mostra' : 'Nascondi'} ${id}`} onClick={() => setDraft((prev) => ({ ...prev, hidden: prev.hidden.includes(id) ? prev.hidden.filter((entry) => entry !== id) : [...prev.hidden, id] }))}>{draft.hidden.includes(id) ? <EyeOff size={16} /> : <Eye size={16} />}</button>
          </div>)}</div>
          <button type="button" className="orb-builder-reset" onClick={() => setDraft(normalizeBuilderLayout())}><RotateCcw size={15} /> Ripristina layout standard</button>
        </aside>
        <section className="orb-builder-preview" aria-label="Anteprima schermata"><div className="orb-builder-preview-head"><div><span>ANTEPRIMA</span><h2>{site.name} / {selectedScope === 'overview' ? 'Overview' : folders.find((folder) => folder.id === selectedScope)?.title}</h2></div><small>{PRESETS.find((preset) => preset.id === draft.preset)?.label}</small></div>
          <div className="orb-builder-preview-grid">{cardsForScope.filter((id) => !draft.hidden.includes(id)).map((id, index) => <div key={id} className="orb-builder-preview-card" style={{ gridColumn: `span ${builderCardSpan(draft, id)}` }}><span>{String(index + 1).padStart(2, '0')}</span><strong>{BUILDER_CARDS.find((card) => card.id === id)?.label}</strong><small>{id === 'resources' ? 'Repository · Website · Immagini' : id === 'ai-mcp' ? 'Regole · Comandi · Integrazioni' : 'Contenuto esistente'}</small></div>)}</div>
          {cardsForScope.every((id) => draft.hidden.includes(id)) && <p>Nessuna card visibile. Riattivane almeno una.</p>}
        </section>
      </div>
      <footer className="orb-builder-footer"><span>{status || (dirty ? 'Modifiche da salvare' : 'Configurazione pronta')}</span><button type="button" onClick={() => save(false)}><Save size={16} /> Salva</button><button type="button" className="is-primary" disabled={cardsForScope.every((id) => draft.hidden.includes(id))} onClick={() => save(true)}><Check size={16} /> Salva e usa schermata</button></footer>
    </>}
  </main>;
};
