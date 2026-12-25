import type { Plugin } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import * as fs from 'node:fs/promises';
import path from 'node:path';
import { homedir } from 'node:os';
import { tmpdir } from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mutateWorkspace, restoreWorkspaceBackup, ORBIT777_BACKUP_DIR } from './orbit777-core.mjs';

const execFileAsync = promisify(execFile);

const WORKSPACE_FILE = path.join(
  homedir(),
  'Library',
  'Application Support',
  'Orbit',
  'shared-workspace-v1',
  'workspace.json'
);

const LOCAL_DATA_FILE = path.resolve(
  __dirname,
  '../data/workspace.json'
);

const TRADING_VAULT_FILE = path.resolve(
  __dirname,
  '../data/trading-vault.json'
);
const VAULT_BACKUP_DIR = path.resolve(__dirname, '../data/backups/trading-vault');
const MAX_VAULT_BACKUPS = 40;
const backupVault = async () => {
  let current: string;
  try { current = await fs.readFile(TRADING_VAULT_FILE, 'utf8'); } catch { return; }
  JSON.parse(current);
  await fs.mkdir(VAULT_BACKUP_DIR, { recursive: true });
  const name = `vault.${new Date().toISOString().replace(/[:.]/g, '-')}.${Math.random().toString(36).slice(2, 8)}.json`;
  await fs.writeFile(path.join(VAULT_BACKUP_DIR, name), current, { encoding: 'utf8', mode: 0o600 });
  const entries = (await fs.readdir(VAULT_BACKUP_DIR)).filter((item) => /^vault\.[\w.-]+\.json$/.test(item)).sort();
  for (const old of entries.slice(0, -MAX_VAULT_BACKUPS)) await fs.unlink(path.join(VAULT_BACKUP_DIR, old));
};
let tradingVaultWriteQueue: Promise<void> = Promise.resolve();
const queueTradingVaultWrite = (write: () => Promise<void>) => {
  const pending = tradingVaultWriteQueue.catch(() => {}).then(write);
  tradingVaultWriteQueue = pending;
  return pending;
};
const writeTradingVault = async (sites: unknown[]) => {
  const out = { updatedAt: new Date().toISOString(), sites };
  await backupVault();
  await fs.mkdir(path.dirname(TRADING_VAULT_FILE), { recursive: true });
  const tmpPath = `${TRADING_VAULT_FILE}.tmp.${Date.now()}.${Math.random().toString(36).slice(2)}`;
  await fs.writeFile(tmpPath, JSON.stringify(out, null, 2), 'utf8');
  await fs.rename(tmpPath, TRADING_VAULT_FILE);
  return out;
};
const BUILDER_TEMPLATES_FILE = path.resolve(__dirname, '../data/builder-templates.json');
const QNA_HUB_FILE = path.resolve(__dirname, '../data/qna-hub.json');
let qnaWriteQueue: Promise<void> = Promise.resolve();

const COMPILED_777_FILE = path.resolve(
  __dirname,
  '../src/data/orbit777CompiledProject.json'
);

const CLASSIC_PUBLIC_DIR = path.resolve(
  __dirname,
  '../../orbit-black-agnello-snello/public'
);

function mimeForExt(ext: string): string {
  switch (ext.toLowerCase()) {
    case '.html':
      return 'text/html; charset=utf-8';
    case '.css':
      return 'text/css; charset=utf-8';
    case '.js':
      return 'application/javascript; charset=utf-8';
    case '.json':
      return 'application/json; charset=utf-8';
    case '.png':
      return 'image/png';
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.svg':
      return 'image/svg+xml';
    case '.webp':
      return 'image/webp';
    default:
      return 'application/octet-stream';
  }
}

export function readonlyWorkspacePlugin(): Plugin {
  const middleware = async (
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void
  ) => {
    const rawUrl = req.url?.split('?')[0] || '';

    if (rawUrl.startsWith('/api/orbit-777/')) {
      if (rawUrl === '/api/orbit-777/backups') {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        if (req.method === 'GET') {
          try {
            await tradingVaultWriteQueue.catch(() => {});
            const list = async (dir: string, type: string, pattern: RegExp) => {
              const names = await fs.readdir(dir).catch(() => [] as string[]);
              return Promise.all(names.filter((name) => pattern.test(name)).map(async (name) => {
                const stat = await fs.stat(path.join(dir, name));
                return { id: name, type, date: stat.mtime.toISOString(), bytes: stat.size };
              }));
            };
            const [workspace, vault, live, currentVault] = await Promise.all([
              list(ORBIT777_BACKUP_DIR, 'workspace', /^workspace\.rev\d+\.[\dT-]+Z\.json$/),
              list(VAULT_BACKUP_DIR, 'vault', /^vault\.[\w.-]+\.json$/),
              fs.readFile(LOCAL_DATA_FILE, 'utf8').then(JSON.parse),
              fs.readFile(TRADING_VAULT_FILE, 'utf8').then(JSON.parse).catch(() => ({})),
            ]);
            res.end(JSON.stringify({ backups: [...workspace, ...vault].sort((a, b) => b.date.localeCompare(a.date)), revision: live.revision || 0, vaultUpdatedAt: currentVault.updatedAt || null }));
          } catch (error) { res.statusCode = 500; res.end(JSON.stringify({ error: String(error) })); }
          return;
        }
        if (req.method === 'POST') {
          let body = '';
          req.on('data', (chunk) => { body += chunk; if (body.length > 4096) req.destroy(); });
          req.on('end', async () => {
            try {
              const { id, type, expectedRevision, expectedVaultUpdatedAt } = JSON.parse(body);
              if (type === 'workspace') {
                if (!Number.isInteger(expectedRevision)) throw new Error('Revisione corrente richiesta');
                await restoreWorkspaceBackup(id, expectedRevision);
              } else if (type === 'vault') {
                if (typeof id !== 'string' || !/^vault\.[\w.-]+\.json$/.test(id)) throw new Error('Backup non valido');
                await queueTradingVaultWrite(async () => {
                  const current = JSON.parse(await fs.readFile(TRADING_VAULT_FILE, 'utf8'));
                  if (current.updatedAt !== expectedVaultUpdatedAt) throw new Error('Dati modificati: aggiorna la lista');
                  const saved = JSON.parse(await fs.readFile(path.join(VAULT_BACKUP_DIR, id), 'utf8'));
                  if (!Array.isArray(saved.sites)) throw new Error('Backup incompleto');
                  await writeTradingVault(saved.sites);
                });
              } else throw new Error('Tipo di backup non valido');
              res.end(JSON.stringify({ ok: true }));
            } catch (error) { res.statusCode = 409; res.end(JSON.stringify({ ok: false, error: error instanceof Error ? error.message : 'Ripristino non riuscito' })); }
          });
          return;
        }
        res.statusCode = 405; res.end(JSON.stringify({ error: 'Metodo non consentito' }));
        return;
      }
      if (rawUrl === '/api/orbit-777/cover-screenshot' && req.method === 'POST') {
        let body = '';
        req.on('data', (chunk) => { body += chunk; if (body.length > 4096) req.destroy(); });
        req.on('end', async () => {
          let tempDir = '';
          try {
            const input = JSON.parse(body);
            const parsed = new URL(input.url);
            if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) throw new Error('Inserisci un URL http o https valido');
            const browser = '/Applications/Opera GX.app/Contents/MacOS/Opera';
            await fs.access(browser);
            tempDir = await fs.mkdtemp(path.join(tmpdir(), 'orbit777-cover-'));
            const screenshot = path.join(tempDir, 'cover.png');
            await execFileAsync(browser, [
              '--headless=new', '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
              '--disable-extensions', '--disable-background-networking',
              `--user-data-dir=${path.join(tempDir, 'profile')}`, '--window-size=1440,900',
              '--virtual-time-budget=5000', `--screenshot=${screenshot}`, parsed.toString(),
            ], { timeout: 25000, maxBuffer: 1024 * 1024 });
            const image = await fs.readFile(screenshot);
            if (image.length < 1000) throw new Error('Schermata non disponibile');
            const uploadsDir = path.resolve(__dirname, '../public/uploads');
            await fs.mkdir(uploadsDir, { recursive: true });
            const filename = `cover_${Date.now()}_${Math.random().toString(36).slice(2)}.png`;
            await fs.writeFile(path.join(uploadsDir, filename), image);
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ ok: true, url: `/uploads/${filename}` }));
          } catch (error) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ ok: false, error: error instanceof Error ? error.message : 'Cattura non riuscita' }));
          } finally { if (tempDir) await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {}); }
        });
        return;
      }
      if (rawUrl === '/api/orbit-777/qna-hub') {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        if (req.method === 'GET') {
          await qnaWriteQueue.catch(() => {});
          try { res.end(await fs.readFile(QNA_HUB_FILE, 'utf8')); }
          catch { res.end(JSON.stringify({ revision: 0, folders: [], tags: [], entries: [] })); }
          return;
        }
        if (req.method === 'POST') {
          let body = '';
          req.on('data', (chunk) => { body += chunk; if (body.length > 2_000_000) req.destroy(); });
          req.on('end', async () => {
            try {
              const incoming = JSON.parse(body);
              if (!Number.isInteger(incoming.revision) || !Array.isArray(incoming.folders) || !Array.isArray(incoming.tags) || !Array.isArray(incoming.entries) ||
                incoming.folders.length > 500 || incoming.tags.length > 1000 || incoming.entries.length > 5000 ||
                incoming.folders.some((f: any) => typeof f.id !== 'string' || typeof f.name !== 'string' || f.name.length > 100) ||
                incoming.tags.some((tag: unknown) => typeof tag !== 'string' || tag.length > 80) ||
                incoming.entries.some((e: any) => typeof e.id !== 'string' || typeof e.question !== 'string' || !e.question.trim() || e.question.length > 1000 ||
                  typeof e.answer !== 'string' || !e.answer.trim() || e.answer.length > 50000 || typeof e.folderId !== 'string' ||
                  !Array.isArray(e.tags) || e.tags.some((tag: unknown) => typeof tag !== 'string') || typeof e.updatedAt !== 'string')) throw new Error('Catalogo non valido');
              let result: unknown;
              const pending = qnaWriteQueue.catch(() => {}).then(async () => {
                let current = { revision: 0 };
                try { current = JSON.parse(await fs.readFile(QNA_HUB_FILE, 'utf8')); } catch {}
                if (incoming.revision !== current.revision) throw new Error('Catalogo aggiornato altrove. Ricarica la pagina prima di salvare.');
                result = { revision: current.revision + 1, folders: incoming.folders, tags: incoming.tags, entries: incoming.entries };
                await fs.mkdir(path.dirname(QNA_HUB_FILE), { recursive: true });
                const tmp = `${QNA_HUB_FILE}.tmp.${Date.now()}.${Math.random().toString(36).slice(2)}`;
                await fs.writeFile(tmp, JSON.stringify(result, null, 2), 'utf8');
                await fs.rename(tmp, QNA_HUB_FILE);
              });
              qnaWriteQueue = pending;
              await pending;
              res.end(JSON.stringify(result));
            } catch (error) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: error instanceof Error ? error.message : 'Errore catalogo' }));
            }
          });
          return;
        }
      }
      if (req.method === 'POST' && (rawUrl === '/api/orbit-777/storage/commit' || rawUrl === '/api/orbit-777/workspace')) {
        let bodyStr = '';
        req.on('data', (chunk) => {
          bodyStr += chunk;
        });
        req.on('end', async () => {
          try {
            const payload = JSON.parse(bodyStr);
            const incoming = payload.workspace || payload;
            if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) throw new Error('Workspace non valido');
            const result = await mutateWorkspace((ws: Record<string, unknown>) => {
              Object.assign(ws, incoming);
            });
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ ok: true, revision: result.revision, updatedAt: result.updatedAt }));
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ ok: false, error: err instanceof Error ? err.message : 'Commit error' }));
          }
        });
        return;
      }

      if (req.method === 'POST' && rawUrl === '/api/orbit-777/upload') {
        let bodyStr = '';
        req.on('data', (chunk) => {
          bodyStr += chunk;
        });
        req.on('end', async () => {
          try {
            const { filename, dataUrl } = JSON.parse(bodyStr);
            const uploadsDir = path.resolve(__dirname, '../public/uploads');
            await fs.mkdir(uploadsDir, { recursive: true });
            const cleanName = `${Date.now()}_${(filename || 'image.png').replace(/[^a-zA-Z0-9._-]/g, '_')}`;
            const targetPath = path.join(uploadsDir, cleanName);
            const base64Data = (dataUrl || '').replace(/^data:image\/\w+;base64,/, '');
            await fs.writeFile(targetPath, Buffer.from(base64Data, 'base64'));
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ ok: true, url: `/uploads/${cleanName}`, name: filename }));
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ ok: false, error: err instanceof Error ? err.message : 'Upload error' }));
          }
        });
        return;
      }

      if (req.method === 'DELETE' && rawUrl === '/api/orbit-777/upload') {
        let bodyStr = '';
        req.on('data', (chunk) => {
          bodyStr += chunk;
        });
        req.on('end', async () => {
          try {
            const { url } = JSON.parse(bodyStr);
            if (url && typeof url === 'string' && url.startsWith('/uploads/')) {
              const uploadsDir = path.resolve(__dirname, '../public/uploads');
              const targetPath = path.join(uploadsDir, path.basename(url));
              await fs.unlink(targetPath).catch(() => {});
            }
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ ok: true }));
          } catch {
            res.statusCode = 200;
            res.end(JSON.stringify({ ok: true }));
          }
        });
        return;
      }

      if (rawUrl === '/api/orbit-777/builder-templates') {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        if (req.method === 'GET') {
          try {
            res.end(await fs.readFile(BUILDER_TEMPLATES_FILE, 'utf8'));
          } catch {
            res.end(JSON.stringify({ templates: [] }));
          }
          return;
        }
        if (req.method === 'POST') {
          let bodyStr = '';
          req.on('data', (chunk) => { bodyStr += chunk; });
          req.on('end', async () => {
            try {
              const payload = JSON.parse(bodyStr);
              if (!Array.isArray(payload.templates) || payload.templates.length > 100 ||
                payload.templates.some((item: unknown) => !item || typeof item !== 'object' ||
                  typeof (item as { name?: unknown }).name !== 'string' ||
                  typeof (item as { id?: unknown }).id !== 'string' ||
                  typeof (item as { layout?: unknown }).layout !== 'object')) throw new Error('Modelli non validi');
              await fs.mkdir(path.dirname(BUILDER_TEMPLATES_FILE), { recursive: true });
              const tmpPath = `${BUILDER_TEMPLATES_FILE}.tmp.${Date.now()}`;
              await fs.writeFile(tmpPath, JSON.stringify({ templates: payload.templates }, null, 2), 'utf8');
              await fs.rename(tmpPath, BUILDER_TEMPLATES_FILE);
              res.end(JSON.stringify({ ok: true }));
            } catch (error) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: error instanceof Error ? error.message : 'Errore modelli' }));
            }
          });
          return;
        }
      }

      if (rawUrl === '/api/orbit-777/trading-vault') {
        if (req.method === 'GET') {
          try {
            await tradingVaultWriteQueue.catch(() => {});
            const raw = await fs.readFile(TRADING_VAULT_FILE, 'utf8');
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(raw);
          } catch {
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ sites: null }));
          }
          return;
        }
        if (req.method === 'PATCH') {
          let bodyStr = '';
          req.on('data', (chunk) => { bodyStr += chunk; });
          req.on('end', async () => {
            try {
              const { siteId, scope, layout } = JSON.parse(bodyStr);
              if (typeof siteId !== 'string' || typeof scope !== 'string' || !layout || typeof layout !== 'object' || Array.isArray(layout)) throw new Error('Layout non valido');
              let out: { updatedAt: string; sites: unknown[] } | undefined;
              await queueTradingVaultWrite(async () => {
                const current = JSON.parse(await fs.readFile(TRADING_VAULT_FILE, 'utf8'));
                if (!Array.isArray(current.sites) || !current.sites.some((site: { id?: string }) => site.id === siteId)) throw new Error('Website o Project non trovato');
                out = await writeTradingVault(current.sites.map((site: { id: string; builderLayouts?: Record<string, unknown> }) => site.id === siteId
                  ? { ...site, builderLayouts: { ...(site.builderLayouts || {}), [scope]: layout } } : site));
              });
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.end(JSON.stringify(out));
            } catch (error) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: error instanceof Error ? error.message : 'Errore layout' }));
            }
          });
          return;
        }
        if (req.method === 'POST') {
          let bodyStr = '';
          req.on('data', (chunk) => {
            bodyStr += chunk;
          });
          req.on('end', async () => {
            try {
              const payload = JSON.parse(bodyStr);
              if (!Array.isArray(payload.sites)) throw new Error('Dati non validi');
              let out: { updatedAt: string; sites: unknown[] } | undefined;
              await queueTradingVaultWrite(async () => {
                let current: { sites?: Array<{ id: string; builderLayouts?: Record<string, unknown> }> } = {};
                try { current = JSON.parse(await fs.readFile(TRADING_VAULT_FILE, 'utf8')); } catch {}
                const layouts = new Map((current.sites || []).map((site) => [site.id, site.builderLayouts]));
                out = await writeTradingVault(payload.sites.map((site: { id: string; builderLayouts?: Record<string, unknown> }) => ({
                  ...site, builderLayouts: layouts.get(site.id) || site.builderLayouts || {},
                })));
              });
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.end(JSON.stringify({ ok: true, updatedAt: out?.updatedAt }));
            } catch (err) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.end(
                JSON.stringify({
                  ok: false,
                  error: err instanceof Error ? err.message : 'Trading vault save error',
                })
              );
            }
          });
          return;
        }
      }

      if (req.method !== 'GET') {
        res.statusCode = 405;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(
          JSON.stringify({
            code: 'METHOD_NOT_ALLOWED',
            error: 'Metodo non consentito',
          })
        );
        return;
      }

      if (rawUrl === '/api/orbit-777/snapshot') {
        try {
          let localWs: any = null;
          try {
            localWs = JSON.parse(await fs.readFile(LOCAL_DATA_FILE, 'utf8'));
          } catch {}

          const [text, compText] = await Promise.all([
            fs.readFile(WORKSPACE_FILE, 'utf8'),
            fs.readFile(COMPILED_777_FILE, 'utf8'),
          ]);
          const snap = JSON.parse(text);
          const comp = JSON.parse(compText);
          const w = snap.workspace || {};

          const orbit777Proj = localWs?.projects?.[0] || comp.project;
          const posbProj = comp.posbProject;
          const provaProj = comp.provaProject;
          const provaTasks = comp.provaTasks || [];

          const rawProjects: any[] = Array.isArray(localWs?.projects) && localWs.projects.length > 0
            ? [...localWs.projects]
            : [orbit777Proj];
          if (posbProj && !rawProjects.some((p) => p?.id === posbProj.id || p?.code === 'POSB')) {
            rawProjects.splice(1, 0, posbProj);
          }
          if (provaProj && !rawProjects.some((p) => p?.id === provaProj.id || p?.code === 'PROVAF')) {
            rawProjects.push(provaProj);
          }

          const rawTasks: any[] = Array.isArray(localWs?.tasks) && localWs.tasks.length > 0
            ? [...localWs.tasks]
            : [...(comp.tasks || []), ...provaTasks];
          if (Array.isArray(comp.posbTasks) && !rawTasks.some((t) => t?.projectId === posbProj?.id)) {
            rawTasks.push(...comp.posbTasks);
          }

          const studioProjects: Record<string, unknown> = localWs?.studioProjects || {
            [orbit777Proj.id]: {
              checkpoint: '',
              nextTaskId: 'o777-proj-notes',
              lastTaskId: rawTasks[rawTasks.length - 1]?.id || '',
              lastOpened: new Date().toISOString(),
              entries: [
                {
                  id: 'note-777-1',
                  kind: 'Decisione',
                  text: 'Radice Visiva Ufficiale: Obsidian 15px (Atkinson Hyperlegible + Plus Jakarta Sans, -webkit-font-smoothing: auto), direzione B · Ibrido Artone + MagicUI con aree di lettura calme (regola Supabase) e 4 temi (Obsidian, Cobalto, Avorio, Grafite).',
                  at: '2026-11-20T09:00:00.000Z',
                  tags: ['Architettura & UI', 'Look Interfaccia'],
                  confirmedToForm: true,
                },
                {
                  id: 'note-777-2',
                  kind: 'Decisione',
                  text: 'Concept Spaziale 777: Albero Organico dei Rami con curve Bézier SVG morbide, finestre fluttuanti in vetro satinato (Project Dashboard + Projects → TASK + Task Overview con card visive) implementato in Canvas Spaziale senza imporlo alle viste di lettura.',
                  at: '2026-11-20T09:10:00.000Z',
                  tags: ['Widget & Pics', 'Canvas Spaziale'],
                  confirmedToForm: true,
                },
                {
                  id: 'note-777-3',
                  kind: 'Nota',
                  text: 'Promemoria Avvio Task: mostrare sempre quali MCP/Skill (Archify, COSS, Magic UI, Resource Hub Personal Design) possono servire e gli step del Form prima di iniziare una task.',
                  at: '2026-11-20T09:15:00.000Z',
                  tags: ['MCP & AI Workflow'],
                  confirmedToForm: true,
                },
                {
                  id: 'note-777-4',
                  kind: 'Decisione',
                  text: 'Distinzione architetturale preservata: Projects → TASK lavora sui rami finali WBS dentro il progetto e salva nel Form; OS / Tasks globale gestisce Inbox, Oggi, Programmate 7 Giorni e Quick Capture.',
                  at: '2026-11-20T09:20:00.000Z',
                  tags: ['Architettura & UI'],
                  confirmedToForm: true,
                },
              ],
              prompts: [
                {
                  id: 'handoff-777-chatgpt',
                  title: 'ChatGPT Plus · Bridge Connesso ad ORBIT 777',
                  aiModel: 'ChatGPT Plus (Orbit 777)',
                  text: 'Bridge ChatGPT Plus connesso ad ORBIT 777 (ID: orbit-777-master-project). Endpoint /api/chatgpt/stage e /api/chatgpt/openapi.json attivi su porta 5777. Regola Obsidian 15px e albero rami sincronizzato.',
                  createdAt: '2026-11-21T01:20:00.000Z',
                },
                {
                  id: 'handoff-777-main',
                  title:
                    'Handoff Completo — Costruzione ORBIT 777 secondo ORBIT › FORM',
                  aiModel: 'Antigravity · Gemini',
                  text: 'Tutti i vecchi progetti sono stati rimossi da ORBIT 777 (:5777). ORBIT 777 è l’unico progetto attivo, strutturato sui 6 pilastri del metodo ORBIT › FORM (avanzamento reale 77% · 23/30 task completate).',
                },
              ],
              resources: [],
            },
          };

          const rawResources = Array.isArray(w.resourceHub?.resources)
            ? w.resourceHub.resources.filter((r: any) => {
                const c = r?.content || {};
                const url = String(c.url || '');
                const id = String(r?.id || '');
                return (
                  !id.startsWith('orbit:builtin:personal-design-') &&
                  c.kind !== 'personal-design' &&
                  !url.includes('/personal-design/') &&
                  !url.includes('orbit-bento-4-stili-lab.html')
                );
              })
            : [];
          const resources = rawResources.map((r: any) => {
            const c = r.content || {};
            const isRaindrop =
              String(c.url || '').includes('raindrop.io') ||
              String(c.name || '').toLowerCase().includes('raindrop');
            const usedIn = isRaindrop
              ? [
                  'Resource Hub (Albero Cartelle)',
                  'Projects › TASK (Mappa Cartelle)',
                ]
              : [];
            return {
              id: r.id,
              name: c.name || 'Risorsa senza titolo',
              description: c.description || c.purpose || '',
              purpose: c.purpose || c.description || '',
              whenToUse: c.whenToUse || c.websiteDetails?.usage || '',
              url: c.url || '',
              kind: c.kind || 'website',
              tags: Array.isArray(c.tags) ? c.tags : [],
              status: c.status || 'explore',
              notes: c.notes || '',
              strengths: c.websiteDetails?.strengths || '',
              usedIn,
            };
          });

          const payload = {
            mode: 'ORBIT_777_LIVE',
            sourceFile: LOCAL_DATA_FILE,
            revision: localWs?.revision || 777,
            updatedAt: localWs?.updatedAt || new Date().toISOString(),
            projects: rawProjects,
            tasks: rawTasks,
            studioProjects,
            taskLanes: localWs?.taskLanes || {},
            customGalleryByNode: localWs?.customGalleryByNode || {},
            resourceHub: {
              totalResources: resources.length,
              collections: w.resourceHub?.collections || [],
              collectionLinks: w.resourceHub?.collectionLinks || [],
              projectLinks: w.resourceHub?.projectLinks || [],
              resources,
            },
          };

          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify(payload));
          return;
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(
            JSON.stringify({
              code: 'READ_ERROR',
              error:
                err instanceof Error ? err.message : 'Errore lettura workspace',
            })
          );
          return;
        }
      }
    }

    if (
      req.method === 'GET' &&
      (rawUrl.startsWith('/personal-design/') ||
        rawUrl.startsWith('/assets/') ||
        rawUrl.startsWith('/uploads/'))
    ) {
      const safeRel = path.normalize(rawUrl).replace(/^(\.\.(\/|\\|$))+/, '');
      const localCandidate = path.join(path.resolve(__dirname, '../public'), safeRel);
      const classicCandidate = path.join(CLASSIC_PUBLIC_DIR, safeRel);
      for (const candidate of [localCandidate, classicCandidate]) {
        try {
          const stat = await fs.stat(candidate);
          if (stat.isFile()) {
            const buf = await fs.readFile(candidate);
            res.statusCode = 200;
            res.setHeader(
              'Content-Type',
              mimeForExt(path.extname(candidate))
            );
            res.end(buf);
            return;
          }
        } catch {
          // try next
        }
      }
    }

    next();
  };

  return {
    name: 'orbit-777-readonly-workspace',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}
