import type { Plugin } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import * as fs from 'node:fs/promises';
import path from 'node:path';
import { homedir } from 'node:os';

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
      if (req.method === 'POST' && (rawUrl === '/api/orbit-777/storage/commit' || rawUrl === '/api/orbit-777/workspace')) {
        let bodyStr = '';
        req.on('data', (chunk) => {
          bodyStr += chunk;
        });
        req.on('end', async () => {
          try {
            const payload = JSON.parse(bodyStr);
            const incoming = payload.workspace || payload;
            let existing: any = {};
            try {
              existing = JSON.parse(await fs.readFile(LOCAL_DATA_FILE, 'utf8'));
            } catch {}
            const nextRev = (Number(existing.revision) || 0) + 1;
            const merged = {
              ...existing,
              ...incoming,
              revision: nextRev,
              updatedAt: new Date().toISOString(),
            };
            const tmpPath = `${LOCAL_DATA_FILE}.tmp.${Date.now()}`;
            await fs.writeFile(tmpPath, JSON.stringify(merged, null, 2), 'utf8');
            await fs.rename(tmpPath, LOCAL_DATA_FILE);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ ok: true, revision: nextRev, updatedAt: merged.updatedAt }));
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

      if (rawUrl === '/api/orbit-777/trading-vault') {
        if (req.method === 'GET') {
          try {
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
        if (req.method === 'POST') {
          let bodyStr = '';
          req.on('data', (chunk) => {
            bodyStr += chunk;
          });
          req.on('end', async () => {
            try {
              const payload = JSON.parse(bodyStr);
              const out = {
                updatedAt: new Date().toISOString(),
                sites: Array.isArray(payload.sites) ? payload.sites : [],
              };
              await fs.mkdir(path.dirname(TRADING_VAULT_FILE), { recursive: true });
              const tmpPath = `${TRADING_VAULT_FILE}.tmp.${Date.now()}`;
              await fs.writeFile(tmpPath, JSON.stringify(out, null, 2), 'utf8');
              await fs.rename(tmpPath, TRADING_VAULT_FILE);
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.end(JSON.stringify({ ok: true, updatedAt: out.updatedAt }));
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
