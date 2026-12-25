import { useCallback, useEffect, useState } from 'react';
import { RotateCcw, ShieldCheck, X } from 'lucide-react';
import { NativeModalDialog } from './NativeModalDialog';

type Backup = { id: string; type: 'workspace' | 'vault'; date: string; bytes: number };
type Catalog = { backups: Backup[]; revision: number; vaultUpdatedAt: string | null };

export function BackupHistory({ onClose }: { onClose: () => void }) {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(async () => {
    setError('');
    try {
      const response = await fetch('/api/orbit-777/backups', { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Elenco non disponibile');
      setCatalog(data);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Elenco non disponibile'); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  const restore = async (backup: Backup) => {
    if (!catalog || !window.confirm(`Ripristinare la copia di ${backup.type === 'vault' ? 'Website e Projects' : 'Workspace'} del ${new Date(backup.date).toLocaleString('it-IT')}? La versione attuale verrà salvata prima del ripristino.`)) return;
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/orbit-777/backups', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: backup.id, type: backup.type, expectedRevision: catalog.revision, expectedVaultUpdatedAt: catalog.vaultUpdatedAt }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Ripristino non riuscito');
      window.location.reload();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Ripristino non riuscito'); setBusy(false); void refresh(); }
  };

  return <NativeModalDialog className="orb-backup-dialog" ariaLabel="Backup automatici" onClose={onClose}>
    <header><h2><ShieldCheck size={22} /> Backup automatici</h2><button type="button" aria-label="Chiudi" onClick={onClose} autoFocus><X size={20} /></button></header>
    <p>Copie locali sul Mac prima delle modifiche. Workspace: ultime 10 versioni. Website e Projects: ultime 40 versioni.</p>
    <button type="button" className="orb-backup-refresh" onClick={() => void refresh()} disabled={busy}><RotateCcw size={15} /> Aggiorna</button>
    {error && <p role="alert" className="orb-backup-error">{error}</p>}
    <div className="orb-backup-list">
      {catalog?.backups.length === 0 && <p>Non ci sono ancora copie disponibili.</p>}
      {!catalog && !error && <p>Caricamento…</p>}
      {catalog?.backups.map((backup) => <div className="orb-backup-row" key={`${backup.type}:${backup.id}`}>
        <div><strong>{new Date(backup.date).toLocaleString('it-IT')}</strong><small>{backup.type === 'vault' ? 'Website e Projects' : 'Workspace e task'} · {(backup.bytes / 1024).toFixed(0)} KB</small></div>
        <button type="button" disabled={busy} onClick={() => void restore(backup)}>Ripristina →</button>
      </div>)}
    </div>
  </NativeModalDialog>;
}
