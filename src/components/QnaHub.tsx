import React, { useEffect, useMemo, useState } from 'react';
import { Folder, Plus, Search, Tags, Trash2 } from 'lucide-react';
import '../styles/qna-hub.css';

type Entry = { id: string; question: string; answer: string; folderId: string; tags: string[]; updatedAt: string };
type FolderItem = { id: string; name: string };
type Catalog = { revision: number; folders: FolderItem[]; tags: string[]; entries: Entry[] };
const empty: Catalog = { revision: 0, folders: [], tags: [], entries: [] };
const key = (value: string) => value.trim().toLocaleLowerCase();
const tokens = (value: string) => key(value).split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 2);

export function QnaHub() {
  const [catalog, setCatalog] = useState<Catalog>(empty);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [folderFilter, setFolderFilter] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [editingId, setEditingId] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [folderId, setFolderId] = useState('');
  const [entryTags, setEntryTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState('');
  const [newFolder, setNewFolder] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/orbit-777/qna-hub').then(async (response) => {
      if (!response.ok) throw new Error('Catalogo non disponibile');
      return response.json();
    }).then((data: Catalog) => setCatalog(data)).catch((cause) => setError(String(cause))).finally(() => setReady(true));
  }, []);

  async function persist(next: Catalog) {
    setSaving(true);
    setError('');
    try {
      const response = await fetch('/api/orbit-777/qna-hub', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(next),
      });
      const saved = await response.json();
      if (!response.ok) throw new Error(saved.error || 'Salvataggio non riuscito');
      setCatalog(saved);
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Salvataggio non riuscito');
      return false;
    } finally { setSaving(false); }
  }

  const matches = useMemo(() => {
    const words = tokens(query);
    return catalog.entries.filter((entry) =>
      (!folderFilter || entry.folderId === folderFilter) &&
      (!tagFilter || entry.tags.includes(tagFilter))
    ).map((entry) => {
      const questionText = key(entry.question);
      const answerText = key(entry.answer);
      const tagsText = key(entry.tags.join(' '));
      const score = words.reduce((sum, word) => sum + (questionText.includes(word) ? 4 : 0) +
        (tagsText.includes(word) ? 3 : 0) + (answerText.includes(word) ? 1 : 0), 0);
      return { entry, score };
    }).filter((item) => !words.length || item.score > 0)
      .sort((a, b) => b.score - a.score || b.entry.updatedAt.localeCompare(a.entry.updatedAt));
  }, [catalog, query, folderFilter, tagFilter]);

  function resetForm() { setEditingId(''); setQuestion(''); setAnswer(''); setFolderId(''); setEntryTags([]); }
  function edit(entry: Entry) {
    setEditingId(entry.id); setQuestion(entry.question); setAnswer(entry.answer);
    setFolderId(entry.folderId); setEntryTags(entry.tags);
    document.getElementById('qna-editor')?.scrollIntoView({ behavior: 'smooth' });
  }
  async function saveEntry(event: React.FormEvent) {
    event.preventDefault();
    if (!question.trim() || !answer.trim() || saving) return;
    const entry: Entry = { id: editingId || crypto.randomUUID(), question: question.trim(), answer: answer.trim(),
      folderId, tags: entryTags, updatedAt: new Date().toISOString() };
    if (await persist({ ...catalog, entries: editingId ? catalog.entries.map((old) => old.id === editingId ? entry : old) : [entry, ...catalog.entries] })) resetForm();
  }
  async function addFolder(event: React.FormEvent) {
    event.preventDefault(); const name = newFolder.trim();
    if (!name || catalog.folders.some((folder) => key(folder.name) === key(name)) || saving) return;
    if (await persist({ ...catalog, folders: [...catalog.folders, { id: crypto.randomUUID(), name }] })) setNewFolder('');
  }
  async function addTag(event: React.FormEvent) {
    event.preventDefault(); const name = newTag.trim();
    if (!name || catalog.tags.some((tag) => key(tag) === key(name)) || saving) return;
    if (await persist({ ...catalog, tags: [...catalog.tags, name] })) setNewTag('');
  }

  return <main className="qna-hub">
    <header className="qna-head"><div><span className="qna-eyebrow">CATALOGO DI SOLUZIONI</span><h1>Q&A Hub</h1>
      <p>Salva domande e soluzioni operative. Cerca nelle risposte già registrate.</p></div>
      <span className="qna-count">{catalog.entries.length} risposte salvate</span></header>
    {error && <p className="qna-error" role="alert">{error}</p>}
    {!ready ? <p>Caricamento catalogo…</p> : <div className="qna-grid">
      <aside className="qna-panel qna-catalog"><h2>Catalogo</h2>
        <button className={!folderFilter ? 'selected' : ''} onClick={() => setFolderFilter('')}>Tutte le cartelle <span>{catalog.entries.length}</span></button>
        {catalog.folders.map((folder) => <button key={folder.id} className={folderFilter === folder.id ? 'selected' : ''} onClick={() => setFolderFilter(folder.id)}>
          <Folder size={15} /> {folder.name} <span>{catalog.entries.filter((item) => item.folderId === folder.id).length}</span></button>)}
        <form onSubmit={addFolder} className="qna-add"><input aria-label="Nome nuova cartella" placeholder="Nuova cartella" value={newFolder} onChange={(e) => setNewFolder(e.target.value)} /><button disabled={saving || !newFolder.trim()} title="Aggiungi cartella"><Plus size={16} /></button></form>
        <h2><Tags size={16} /> Tag</h2><div className="qna-tags"><button className={!tagFilter ? 'selected' : ''} onClick={() => setTagFilter('')}>Tutti</button>
          {catalog.tags.map((tag) => <button key={tag} className={tagFilter === tag ? 'selected' : ''} onClick={() => setTagFilter(tag)}>#{tag}</button>)}</div>
        <form onSubmit={addTag} className="qna-add"><input aria-label="Nome nuovo tag" placeholder="Nuovo tag" value={newTag} onChange={(e) => setNewTag(e.target.value)} /><button disabled={saving || !newTag.trim()} title="Aggiungi tag"><Plus size={16} /></button></form>
      </aside>
      <section className="qna-main"><div className="qna-panel qna-search"><label htmlFor="qna-query">Quale problema vuoi risolvere?</label>
        <div className="qna-search-field"><Search size={19} /><input id="qna-query" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Es. Come modifico solo l'estetica di un sito?" /></div>
        <small>Risultati dal catalogo salvato · corrispondenza per domanda, tag e risposta</small></div>
        <div className="qna-results"><div className="qna-result-heading"><h2>Soluzioni {query && `· ${matches.length} risultati`}</h2><button onClick={() => { resetForm(); document.getElementById('qna-editor')?.scrollIntoView({ behavior: 'smooth' }); }}><Plus size={16} /> Domanda e risposta</button></div>
          {matches.length ? matches.map(({ entry }) => <article className="qna-panel qna-entry" key={entry.id}>
            <div className="qna-entry-top"><span>{catalog.folders.find((folder) => folder.id === entry.folderId)?.name || 'Senza cartella'}</span><div><button onClick={() => edit(entry)}>Modifica</button><button aria-label={`Elimina ${entry.question}`} disabled={saving} onClick={() => { if (window.confirm('Eliminare questa domanda e risposta?')) void persist({ ...catalog, entries: catalog.entries.filter((item) => item.id !== entry.id) }); }}><Trash2 size={15} /></button></div></div>
            <h3>{entry.question}</h3><p>{entry.answer}</p><div className="qna-tags">{entry.tags.map((tag) => <button key={tag} onClick={() => setTagFilter(tag)}>#{tag}</button>)}</div></article>)
            : <div className="qna-panel qna-empty">{catalog.entries.length ? 'Nessuna soluzione corrisponde alla ricerca e ai filtri.' : 'Il catalogo è vuoto. Aggiungi la prima domanda e risposta.'}</div>}
        </div>
        <form id="qna-editor" className="qna-panel qna-editor" onSubmit={saveEntry}><h2>{editingId ? 'Modifica soluzione' : 'Nuova domanda e risposta'}</h2>
          <label>Domanda<input required value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Come faccio a…?" /></label>
          <label>Risposta / soluzione<textarea required rows={7} value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Scrivi i passaggi concreti per risolvere il problema…" /></label>
          <label>Cartella<select value={folderId} onChange={(e) => setFolderId(e.target.value)}><option value="">Senza cartella</option>{catalog.folders.map((folder) => <option key={folder.id} value={folder.id}>{folder.name}</option>)}</select></label>
          <fieldset><legend>Tag del catalogo</legend><div className="qna-tags">{catalog.tags.map((tag) => <label key={tag} className={entryTags.includes(tag) ? 'selected' : ''}><input type="checkbox" checked={entryTags.includes(tag)} onChange={(e) => setEntryTags(e.target.checked ? [...entryTags, tag] : entryTags.filter((item) => item !== tag))} />#{tag}</label>)}</div></fieldset>
          <div className="qna-actions"><button type="submit" disabled={saving || !question.trim() || !answer.trim()}>{saving ? 'Salvataggio…' : editingId ? 'Salva modifiche' : 'Salva soluzione'}</button>{editingId && <button type="button" onClick={resetForm}>Annulla</button>}</div>
        </form>
      </section></div>}
  </main>;
}
