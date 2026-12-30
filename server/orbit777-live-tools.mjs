import * as fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');
const TRADING_VAULT_FILE = path.join(PROJECT_ROOT, 'data', 'trading-vault.json');
const VAULT_BACKUP_DIR = path.join(PROJECT_ROOT, 'data', 'backups', 'trading-vault');
const BEST_REPOS_CACHE_FILE = path.join(PROJECT_ROOT, 'data', 'best-repos-cache.json');
const GITHUB_STARS_CACHE_FILE = path.join(PROJECT_ROOT, 'data', 'github-stars-cache.json');

const LOCAL_BASE_URL = (process.env.ORBIT777_BASE_URL || 'http://127.0.0.1:5777').replace(/\/+$/, '');

function normalizeUrlKey(url = '') {
  return String(url || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/[#?].*$/, '')
    .replace(/\/+$/, '');
}

function normalizeCompanionKey(c) {
  if (c?.linkedSiteId) return `id:${String(c.linkedSiteId).trim().toLowerCase()}`;
  return `url:${normalizeUrlKey(c?.url || '')}`;
}

function normalizeHttpUrl(raw = '') {
  const clean = String(raw || '').trim();
  if (!clean) return '';
  if (/^https?:\/\//i.test(clean)) return clean;
  return `https://${clean}`;
}

function deriveNameFromUrl(rawUrl = '') {
  const clean = normalizeHttpUrl(rawUrl);
  try {
    const u = new URL(clean);
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'github.com') {
      const parts = u.pathname.split('/').filter(Boolean);
      if (parts.length >= 2) return `Github · ${parts[1]}`;
    }
    const base = host.split('.')[0] || host;
    return base.charAt(0).toUpperCase() + base.slice(1);
  } catch {
    return rawUrl || 'Risorsa';
  }
}

function inferKind(url = '', name = '', explicitKind = '') {
  const k = String(explicitKind || '').trim().toLowerCase();
  if (['repo', 'mcp', 'skill', 'sito'].includes(k)) return k;
  const hay = `${url} ${name}`.toLowerCase();
  if (hay.includes('mcp')) return 'mcp';
  if (hay.includes('skill')) return 'skill';
  if (hay.includes('github.com') || hay.includes('gitlab.com')) return 'repo';
  return 'sito';
}

async function fetchJsonLocal(pathname, options = {}) {
  const res = await fetch(`${LOCAL_BASE_URL}${pathname}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(options.headers || {}),
    },
    signal: AbortSignal.timeout(options.timeoutMs || 20000),
  });
  const text = await res.text();
  let parsed = null;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(`HTTP ${res.status} non-JSON response from ${pathname}`);
  }
  if (!res.ok) {
    throw new Error(parsed?.error || `HTTP ${res.status} from ${pathname}`);
  }
  return parsed;
}

async function readVaultPayload() {
  try {
    const remote = await fetchJsonLocal('/api/orbit-777/trading-vault', { timeoutMs: 8000 });
    if (remote && Array.isArray(remote.sites)) {
      return remote;
    }
  } catch {
    // fallback to disk file if local server is restarting
  }
  const raw = await fs.readFile(TRADING_VAULT_FILE, 'utf8');
  const parsed = JSON.parse(raw);
  if (!parsed || !Array.isArray(parsed.sites)) {
    throw new Error('trading-vault.json non contiene un array sites valido');
  }
  return parsed;
}

async function writeVaultSites(sites) {
  // Prefer writing through the live server endpoint so atomic queue, layout preservation & rolling backups run
  try {
    const res = await fetchJsonLocal('/api/orbit-777/trading-vault', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sites }),
      timeoutMs: 10000,
    });
    if (res?.ok) {
      return { updatedAt: res.updatedAt || new Date().toISOString(), via: 'http' };
    }
  } catch {
    // fallback to atomic disk write with backup
  }

  await fs.mkdir(VAULT_BACKUP_DIR, { recursive: true });
  try {
    const prev = await fs.readFile(TRADING_VAULT_FILE, 'utf8');
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    await fs.writeFile(path.join(VAULT_BACKUP_DIR, `trading-vault-${stamp}.json`), prev, 'utf8');
  } catch {
    // ignore if first write
  }
  const updatedAt = new Date().toISOString();
  const payload = JSON.stringify({ updatedAt, sites }, null, 2);
  const tmp = `${TRADING_VAULT_FILE}.tmp.${process.pid}.${Date.now()}`;
  await fs.writeFile(tmp, payload, 'utf8');
  await fs.rename(tmp, TRADING_VAULT_FILE);
  return { updatedAt, via: 'disk' };
}

function findVaultSite(sites, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) throw new Error('Parametro "site" obbligatorio (es. ORBIT777, PERSONAL OS, FORMA, LUXALGO)');
  const exact = sites.find(
    (s) =>
      String(s.id || '').toLowerCase() === q ||
      String(s.name || '').toLowerCase() === q ||
      String(s.badge || '').toLowerCase() === q
  );
  if (exact) return exact;
  const partial = sites.find(
    (s) =>
      String(s.name || '').toLowerCase().includes(q) ||
      String(s.id || '').toLowerCase().includes(q)
  );
  if (!partial) {
    const available = sites.map((s) => s.name).join(', ');
    throw new Error(`Progetto/Website "${query}" non trovato. Disponibili: ${available}`);
  }
  return partial;
}

function resolveSectionTargets(site, targets = []) {
  const sections = site.sections || [];
  const resolved = [];
  const unresolved = [];

  for (const raw of targets) {
    const clean = String(raw || '').trim();
    if (!clean) continue;
    const lower = clean.toLowerCase();
    const match =
      sections.find((s) => String(s.id || '').toLowerCase() === lower) ||
      sections.find((s) => String(s.title || '').trim().toLowerCase() === lower) ||
      sections.find((s) => String(s.title || '').toLowerCase().includes(lower));
    if (match) {
      if (!resolved.some((s) => s.id === match.id)) resolved.push(match);
    } else {
      unresolved.push(clean);
    }
  }
  return { resolved, unresolved };
}

// ── 1. Sync / Query BestGitHubRepos (bestgithubrepositories.com) ──
export async function syncBestReposTool(args = {}) {
  const refresh = Boolean(args.refresh);
  const categoryFilter = String(args.category || '').trim().toLowerCase();
  const query = String(args.query || '').trim().toLowerCase();
  const minStars = Number.isFinite(Number(args.minStars)) ? Number(args.minStars) : 0;
  const limit = Math.min(Math.max(Number(args.limit) || 30, 1), 100);

  let payload;
  try {
    const qs = refresh ? '?refresh=1' : '';
    payload = await fetchJsonLocal(`/api/orbit-777/best-repos${qs}`, { timeoutMs: 25000 });
  } catch {
    const raw = await fs.readFile(BEST_REPOS_CACHE_FILE, 'utf8');
    payload = { ok: true, fromCache: true, ...JSON.parse(raw) };
  }

  let items = Array.isArray(payload?.resources) ? payload.resources : [];
  if (categoryFilter) {
    items = items.filter((r) => {
      const hay = `${r.bestRepoCategory || ''} ${(r.tags || []).join(' ')}`.toLowerCase();
      return hay.includes(categoryFilter);
    });
  }
  if (minStars > 0) {
    items = items.filter((r) => (Number(r.githubStars) || 0) >= minStars);
  }
  if (query) {
    items = items.filter((r) => {
      const hay = `${r.name || ''} ${r.description || ''} ${r.githubLanguage || ''} ${(r.tags || []).join(' ')}`.toLowerCase();
      return hay.includes(query);
    });
  }

  return {
    ok: true,
    source: payload.source || 'https://bestgithubrepositories.com/feed.xml',
    fetchedAt: payload.fetchedAt,
    fromCache: Boolean(payload.fromCache),
    totalAvailable: Array.isArray(payload?.resources) ? payload.resources.length : 0,
    matchedCount: items.length,
    repos: items.slice(0, limit).map((r) => ({
      name: r.name,
      url: r.url,
      githubStars: r.githubStars ?? null,
      githubLanguage: r.githubLanguage || null,
      category: r.bestRepoCategory || null,
      pickedAt: r.bestRepoPickedAt || null,
      description: r.description,
      bestReposUrl: r.bestReposUrl || null,
      tags: r.tags || [],
    })),
  };
}

// ── 2. Enrich single repo from bestgithubrepositories.com ──
export async function enrichBestRepoTool(args = {}) {
  const repo = String(args.repo || '').trim();
  if (!repo) throw new Error('Parametro "repo" obbligatorio (es. "sansan0/TrendRadar" o URL GitHub)');
  const desc = String(args.desc || '').trim();
  const params = new URLSearchParams({ repo });
  if (desc) params.set('desc', desc);
  return fetchJsonLocal(`/api/orbit-777/best-repos/enrich?${params.toString()}`, {
    timeoutMs: 15000,
  });
}

// ── 3. Sync / Query GitHub Stars (Italian) ──
export async function syncGithubStarsTool(args = {}) {
  const refresh = Boolean(args.refresh);
  const query = String(args.query || '').trim().toLowerCase();
  const language = String(args.language || '').trim().toLowerCase();
  const minStars = Number.isFinite(Number(args.minStars)) ? Number(args.minStars) : 0;
  const limit = Math.min(Math.max(Number(args.limit) || 40, 1), 200);

  let payload;
  try {
    const qs = refresh ? '?refresh=1' : '';
    payload = await fetchJsonLocal(`/api/orbit-777/github-stars${qs}`, { timeoutMs: 25000 });
  } catch {
    const raw = await fs.readFile(GITHUB_STARS_CACHE_FILE, 'utf8');
    payload = { ok: true, fromCache: true, ...JSON.parse(raw) };
  }

  let items = Array.isArray(payload?.resources) ? payload.resources : [];
  if (language) {
    items = items.filter((r) => String(r.githubLanguage || '').toLowerCase() === language);
  }
  if (minStars > 0) {
    items = items.filter((r) => (Number(r.githubStars) || 0) >= minStars);
  }
  if (query) {
    items = items.filter((r) => {
      const hay = `${r.name || ''} ${r.description || ''} ${r.githubLanguage || ''} ${(r.tags || []).join(' ')}`.toLowerCase();
      return hay.includes(query);
    });
  }

  return {
    ok: true,
    username: payload.username,
    fetchedAt: payload.fetchedAt,
    fromCache: Boolean(payload.fromCache),
    stale: Boolean(payload.stale),
    totalAvailable: Array.isArray(payload?.resources) ? payload.resources.length : 0,
    matchedCount: items.length,
    repos: items.slice(0, limit).map((r) => ({
      name: r.name,
      url: r.url,
      githubStars: r.githubStars ?? null,
      githubLanguage: r.githubLanguage || null,
      description: r.description,
      tags: (r.tags || []).filter((t) => t !== 'github-star'),
      starredAt: r.githubStarredAt || null,
    })),
  };
}

// ── 4. List Live Projects & Websites in ORBIT 777 Vault ──
export async function listVaultSitesTool(args = {}) {
  const entryTypeFilter = String(args.entryType || '').trim().toLowerCase();
  const payload = await readVaultPayload();
  let sites = payload.sites || [];
  if (entryTypeFilter === 'project' || entryTypeFilter === 'website') {
    sites = sites.filter((s) => (s.entryType || 'website') === entryTypeFilter);
  }

  return {
    ok: true,
    updatedAt: payload.updatedAt || null,
    totalCount: sites.length,
    sites: sites.map((s) => {
      const sections = s.sections || [];
      const allTasks = [
        ...(s.generalTasks || []),
        ...(s.overviewHowToTasks || []),
        ...sections.flatMap((sec) => sec.tasks || []),
      ];
      const howToCount =
        (s.overviewHowTos || []).length +
        sections.reduce((acc, sec) => acc + (sec.howTos || []).length, 0);
      return {
        id: s.id,
        name: s.name,
        entryType: s.entryType || 'website',
        url: s.url || '',
        progressStatus: s.progressStatus || 'auto',
        sectionsCount: sections.length,
        topSections: sections
          .filter((sec) => !sec.parentId)
          .map((sec) => ({ id: sec.id, title: sec.title, status: sec.progressStatus || 'auto' })),
        companionsCount: (s.companions || []).length,
        howToCount,
        tasksOpen: allTasks.filter((t) => !t.done).length,
        tasksDone: allTasks.filter((t) => t.done).length,
        notesCount: (s.notes || []).length,
      };
    }),
  };
}

// ── 5. Get Full Live Detail of a Vault Project / Website ──
export async function getVaultSiteTool(args = {}) {
  const payload = await readVaultPayload();
  const site = findVaultSite(payload.sites || [], args.site);
  const sections = site.sections || [];
  const includeTasks = args.includeTasks !== false;
  const includeNotes = args.includeNotes !== false;

  const byRepoKey = new Map();
  const registerComp = (w, secId) => {
    const key = normalizeCompanionKey(w);
    if (!key) return;
    const prev = byRepoKey.get(key);
    const linked = new Set([...(prev?.linkedSectionIds || []), ...(w.linkedSectionIds || [])]);
    if (secId) linked.add(secId);
    byRepoKey.set(key, {
      id: prev?.id || w.id,
      name: prev?.name || w.name,
      url: prev?.url || w.url,
      kind: prev?.kind || w.kind || inferKind(w.url, w.name),
      description: prev?.description || w.description || '',
      linkedSectionIds: Array.from(linked),
    });
  };
  for (const c of site.companions || []) registerComp(c, null);
  for (const sec of sections) {
    for (const w of sec.websites || []) registerComp(w, sec.id);
  }

  const howTos = [
    ...(site.overviewHowTos || []).map((h) => ({
      id: h.id,
      ownerScopeId: '__overview__',
      title: h.title,
      command: h.command || null,
      detail: h.detail || null,
      tag: h.tag || null,
      done: Boolean(h.done),
      linkedSectionIds: h.linkedSectionIds || [],
      stepsCount: (h.steps || []).length,
      steps: (h.steps || []).map((st) => ({
        id: st.id,
        text: st.text,
        command: st.command || null,
        sectionId: st.sectionId || null,
        done: Boolean(st.done),
      })),
    })),
    ...sections.flatMap((sec) =>
      (sec.howTos || []).map((h) => ({
        id: h.id,
        ownerScopeId: sec.id,
        title: h.title,
        command: h.command || null,
        detail: h.detail || null,
        tag: h.tag || null,
        done: Boolean(h.done),
        linkedSectionIds: Array.from(new Set([sec.id, ...(h.linkedSectionIds || [])])),
        stepsCount: (h.steps || []).length,
        steps: (h.steps || []).map((st) => ({
          id: st.id,
          text: st.text,
          command: st.command || null,
          sectionId: st.sectionId || null,
          done: Boolean(st.done),
        })),
      }))
    ),
  ];

  return {
    ok: true,
    updatedAt: payload.updatedAt || null,
    site: {
      id: site.id,
      name: site.name,
      entryType: site.entryType || 'website',
      url: site.url || '',
      description: site.howShort || '',
      sections: sections.map((sec) => ({
        id: sec.id,
        parentId: sec.parentId || null,
        title: sec.title,
        progressStatus: sec.progressStatus || 'auto',
        cardSlot: sec.cardSlot ?? null,
        cardCount: sec.cardCount ?? null,
        tasksCount: (sec.tasks || []).length,
        tasksDone: (sec.tasks || []).filter((t) => t.done).length,
      })),
      resources: Array.from(byRepoKey.values()),
      howTos,
      ...(includeTasks
        ? {
            tasks: [
              ...(site.generalTasks || []).map((t) => ({ ...t, sectionId: '__general__' })),
              ...sections.flatMap((sec) =>
                (sec.tasks || []).map((t) => ({
                  id: t.id,
                  sectionId: sec.id,
                  sectionTitle: sec.title,
                  text: t.text,
                  done: Boolean(t.done),
                  tag: t.tag || null,
                  howToId: t.howToId || null,
                }))
              ),
            ],
          }
        : {}),
      ...(includeNotes ? { notes: site.notes || [] } : {}),
    },
  };
}

// ── 6. Link 1 Shared Repo/Website to Multiple Sections / Cards / Options (N:1) ──
export async function linkVaultRepoTool(args = {}) {
  const url = normalizeHttpUrl(args.url);
  if (!url) throw new Error('Parametro "url" obbligatorio');

  const payload = await readVaultPayload();
  const sites = payload.sites || [];
  const targetSite = findVaultSite(sites, args.site);

  const sectionTargets = Array.isArray(args.sections)
    ? args.sections
    : args.section
      ? [args.section]
      : [];
  const { resolved: matchedSections, unresolved } = resolveSectionTargets(targetSite, sectionTargets);
  const linkedIdsToAdd = matchedSections.map((s) => s.id);

  const name = String(args.name || '').trim() || deriveNameFromUrl(url);
  const kind = inferKind(url, name, args.kind);
  const description = String(args.description || '').trim();
  const tagName = String(args.tag || '').trim();
  const tagColor = String(args.tagColor || '').trim() || (kind === 'repo' ? '#38bdf8' : '#a3ff12');
  const color = String(args.color || '').trim() || (kind === 'repo' ? '#38bdf8' : '#a3ff12');
  const key = `url:${normalizeUrlKey(url)}`;

  let savedComp;
  const nextSites = sites.map((s) => {
    if (s.id !== targetSite.id) return s;
    const companions = [...(s.companions || [])];
    const idx = companions.findIndex((c) => normalizeCompanionKey(c) === key);
    if (idx >= 0) {
      const prev = companions[idx];
      const mergedLinked = Array.from(
        new Set([...(prev.linkedSectionIds || []), ...linkedIdsToAdd])
      );
      const prevTags = Array.isArray(prev.tags) ? [...prev.tags] : [];
      if (tagName && !prevTags.some((t) => String(t.name || '').toLowerCase() === tagName.toLowerCase())) {
        prevTags.push({ name: tagName, color: tagColor });
      }
      savedComp = {
        ...prev,
        name: args.name ? name : prev.name,
        kind: args.kind ? kind : prev.kind || kind,
        description: description || prev.description,
        ...(prevTags.length > 0 ? { tags: prevTags } : {}),
        ...(mergedLinked.length > 0 ? { linkedSectionIds: mergedLinked } : {}),
      };
      companions[idx] = savedComp;
    } else {
      savedComp = {
        id: `comp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        url,
        badge: name.slice(0, 2).toUpperCase(),
        color,
        status: 'IN USO',
        kind,
        ...(description ? { description } : {}),
        ...(tagName ? { tag: tagName, tagColor, tags: [{ name: tagName, color: tagColor }] } : {}),
        ...(linkedIdsToAdd.length > 0 ? { linkedSectionIds: linkedIdsToAdd } : {}),
      };
      companions.push(savedComp);
    }

    const nextTaskTags = [...(s.taskTags || [])];
    if (tagName && !nextTaskTags.some((t) => String(t.name || '').toLowerCase() === tagName.toLowerCase())) {
      nextTaskTags.push({ name: tagName, color: tagColor });
    }

    return {
      ...s,
      companions,
      taskTags: nextTaskTags,
    };
  });

  const saveMeta = await writeVaultSites(nextSites);
  return {
    ok: true,
    siteId: targetSite.id,
    siteName: targetSite.name,
    resource: savedComp,
    linkedSections: matchedSections.map((s) => ({ id: s.id, title: s.title })),
    ...(unresolved.length > 0 ? { unresolvedSections: unresolved } : {}),
    updatedAt: saveMeta.updatedAt,
  };
}

// ── 7. Add Shared Multi-Section "Come usarlo" (Option A: common + section-specific steps) ──
export async function addVaultHowToTool(args = {}) {
  const title = String(args.title || '').trim();
  if (!title) throw new Error('Parametro "title" obbligatorio');

  const payload = await readVaultPayload();
  const sites = payload.sites || [];
  const targetSite = findVaultSite(sites, args.site);

  const sectionTargets = Array.isArray(args.sections)
    ? args.sections
    : args.section
      ? [args.section]
      : [];
  const { resolved: matchedSections, unresolved } = resolveSectionTargets(targetSite, sectionTargets);
  const linkedIds = matchedSections.map((s) => s.id);

  const command = String(args.command || '').trim() || undefined;
  const detail = String(args.detail || '').trim() || undefined;
  const tag = String(args.tag || '').trim() || undefined;
  const tagColor = String(args.tagColor || '').trim() || '#A3FF12';
  const linkedResourceKey = args.repoUrl ? normalizeUrlKey(args.repoUrl) : undefined;

  const rawSteps = Array.isArray(args.steps) ? args.steps : [];
  const steps = rawSteps
    .map((st, idx) => {
      if (typeof st === 'string') {
        const txt = st.trim();
        return txt ? { id: `hstep-${Date.now()}-${idx}`, text: txt } : null;
      }
      const txt = String(st?.text || '').trim();
      if (!txt) return null;
      let scopedSecId;
      if (st.section) {
        const m = resolveSectionTargets(targetSite, [st.section]).resolved[0];
        if (m) scopedSecId = m.id;
      }
      return {
        id: `hstep-${Date.now()}-${idx}`,
        text: txt,
        ...(st.command ? { command: String(st.command).trim() } : {}),
        ...(scopedSecId ? { sectionId: scopedSecId } : {}),
      };
    })
    .filter(Boolean);

  const created = {
    id: `howto-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    title,
    ...(command ? { command } : {}),
    ...(detail ? { detail } : {}),
    ...(tag ? { tag, tagColor } : {}),
    ...(linkedIds.length > 0 ? { linkedSectionIds: linkedIds } : {}),
    ...(linkedResourceKey ? { linkedResourceKey } : {}),
    steps,
  };

  const nextSites = sites.map((s) => {
    if (s.id !== targetSite.id) return s;
    const nextTaskTags = [...(s.taskTags || [])];
    if (tag && !nextTaskTags.some((t) => String(t.name || '').toLowerCase() === tag.toLowerCase())) {
      nextTaskTags.push({ name: tag, color: tagColor });
    }
    if (linkedIds.length === 1) {
      const singleId = linkedIds[0];
      return {
        ...s,
        taskTags: nextTaskTags,
        sections: (s.sections || []).map((sec) =>
          sec.id === singleId ? { ...sec, howTos: [...(sec.howTos || []), created] } : sec
        ),
      };
    }
    return {
      ...s,
      taskTags: nextTaskTags,
      overviewHowTos: [...(s.overviewHowTos || []), created],
    };
  });

  const saveMeta = await writeVaultSites(nextSites);
  return {
    ok: true,
    siteId: targetSite.id,
    siteName: targetSite.name,
    howTo: created,
    linkedSections: matchedSections.map((s) => ({ id: s.id, title: s.title })),
    ...(unresolved.length > 0 ? { unresolvedSections: unresolved } : {}),
    updatedAt: saveMeta.updatedAt,
  };
}

// ── 8. Add Task or Note directly in Live ORBIT 777 Vault ──
export async function addVaultTaskOrNoteTool(args = {}) {
  const kind = String(args.kind || 'task').trim().toLowerCase();
  if (kind !== 'task' && kind !== 'note') {
    throw new Error('Parametro "kind" deve essere "task" oppure "note"');
  }

  const payload = await readVaultPayload();
  const sites = payload.sites || [];
  const targetSite = findVaultSite(sites, args.site);
  const matchedSection = args.section
    ? resolveSectionTargets(targetSite, [args.section]).resolved[0]
    : null;

  const tag = String(args.tag || '').trim() || undefined;
  const tagColor = String(args.tagColor || '').trim() || '#A3FF12';

  let createdEntry;
  const nextSites = sites.map((s) => {
    if (s.id !== targetSite.id) return s;
    const nextTaskTags = [...(s.taskTags || [])];
    if (tag && !nextTaskTags.some((t) => String(t.name || '').toLowerCase() === tag.toLowerCase())) {
      nextTaskTags.push({ name: tag, color: tagColor });
    }

    if (kind === 'note') {
      const dateLabel =
        String(args.title || '').trim() ||
        new Date().toLocaleDateString('it-IT', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        });
      const text = String(args.text || args.content || '').trim();
      if (!text) throw new Error('Parametro "text" obbligatorio per creare una nota');
      const allowedTones = ['default', 'rose', 'gold', 'cyan', 'accent'];
      const tone = allowedTones.includes(String(args.tone || ''))
        ? String(args.tone)
        : 'cyan';
      createdEntry = {
        id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        dateLabel,
        text,
        tone,
        ...(matchedSection ? { sectionId: matchedSection.id } : {}),
        ...(tag ? { tag, tagColor } : {}),
      };
      return {
        ...s,
        taskTags: nextTaskTags,
        notes: [createdEntry, ...(s.notes || [])],
      };
    }

    const text = String(args.text || args.title || '').trim();
    if (!text) throw new Error('Parametro "text" obbligatorio per creare una task');
    const substeps = Array.isArray(args.substeps)
      ? args.substeps
          .map((st, idx) => {
            const t = typeof st === 'string' ? st.trim() : String(st?.text || '').trim();
            return t ? { id: `sub-${Date.now()}-${idx}`, text: t, done: false } : null;
          })
          .filter(Boolean)
      : [];

    createdEntry = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      text,
      done: false,
      ...(tag ? { tag, tagColor } : {}),
      ...(args.howToId ? { howToId: String(args.howToId) } : {}),
      ...(substeps.length > 0 ? { substeps } : {}),
    };

    if (matchedSection) {
      return {
        ...s,
        taskTags: nextTaskTags,
        sections: (s.sections || []).map((sec) =>
          sec.id === matchedSection.id
            ? { ...sec, tasks: [...(sec.tasks || []), createdEntry] }
            : sec
        ),
      };
    }
    return {
      ...s,
      taskTags: nextTaskTags,
      generalTasks: [...(s.generalTasks || []), createdEntry],
    };
  });

  const saveMeta = await writeVaultSites(nextSites);
  return {
    ok: true,
    kind,
    siteId: targetSite.id,
    siteName: targetSite.name,
    section: matchedSection ? { id: matchedSection.id, title: matchedSection.title } : null,
    entry: createdEntry,
    updatedAt: saveMeta.updatedAt,
  };
}

// ── 9. Update Vault Section / Card (description, status, cover screenshot, changelog note) ──
export async function updateVaultSectionTool(args = {}) {
  const payload = await readVaultPayload();
  const sites = payload.sites || [];
  const targetSite = findVaultSite(sites, args.site);
  const matchedSection = args.section
    ? resolveSectionTargets(targetSite, [args.section]).resolved[0]
    : null;
  if (args.section && !matchedSection) {
    throw new Error(`Sezione/Card "${args.section}" non trovata in ${targetSite.name}`);
  }

  let resolvedCoverUrl = typeof args.coverImageUrl === 'string' ? args.coverImageUrl.trim() : '';
  if (!resolvedCoverUrl && typeof args.coverImagePath === 'string' && args.coverImagePath.trim()) {
    const srcPath = path.resolve(args.coverImagePath.trim());
    const ext = (path.extname(srcPath) || '.png').toLowerCase();
    const safeExt = ['.png', '.jpg', '.jpeg', '.webp', '.gif'].includes(ext) ? ext : '.png';
    const baseSlug = path
      .basename(srcPath, path.extname(srcPath))
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'cover';
    const uploadsDir = path.join(PROJECT_ROOT, 'public', 'uploads');
    await fs.mkdir(uploadsDir, { recursive: true });
    const filename = `${Date.now()}_${baseSlug}${safeExt}`;
    const destPath = path.join(uploadsDir, filename);
    await fs.copyFile(srcPath, destPath);
    // Also mirror into dist/uploads if dist exists so live preview serves immediately
    const distUploadsDir = path.join(PROJECT_ROOT, 'dist', 'uploads');
    try {
      await fs.mkdir(distUploadsDir, { recursive: true });
      await fs.copyFile(srcPath, path.join(distUploadsDir, filename));
    } catch {
      // ignore if dist is absent
    }
    resolvedCoverUrl = `/uploads/${filename}`;
  }

  const allowedStatuses = ['not_started', 'in_progress', 'done'];
  const nextStatus = allowedStatuses.includes(String(args.progressStatus || ''))
    ? String(args.progressStatus)
    : undefined;
  const nextDescription =
    typeof args.description === 'string' ? args.description.trim() : undefined;
  const noteText = typeof args.note === 'string' ? args.note.trim() : '';
  const noteTag = String(args.noteTag || 'Sync AI').trim();
  const completedTaskText =
    typeof args.completedTaskText === 'string' ? args.completedTaskText.trim() : '';

  let createdNote = null;
  let updatedTask = null;

  const nextSites = sites.map((s) => {
    if (s.id !== targetSite.id) return s;

    let nextNotes = [...(s.notes || [])];
    if (noteText) {
      const dateLabel =
        String(args.noteTitle || '').trim() ||
        `${matchedSection ? matchedSection.title : s.name} · ${new Date().toLocaleDateString('it-IT', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })}`;
      createdNote = {
        id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        dateLabel,
        text: noteText,
        tone: 'cyan',
        ...(matchedSection ? { sectionId: matchedSection.id } : {}),
        tag: noteTag,
        tagColor: '#38bdf8',
      };
      nextNotes = [createdNote, ...nextNotes];
    }

    if (!matchedSection) {
      return {
        ...s,
        ...(nextDescription !== undefined ? { howShort: nextDescription } : {}),
        ...(nextStatus ? { progressStatus: nextStatus } : {}),
        ...(resolvedCoverUrl ? { coverImageUrl: resolvedCoverUrl } : {}),
        notes: nextNotes,
        updatedAt: new Date().toISOString(),
      };
    }

    const nextSections = (s.sections || []).map((sec) => {
      if (sec.id !== matchedSection.id) return sec;
      let nextTasks = [...(sec.tasks || [])];
      if (completedTaskText) {
        const idx = nextTasks.findIndex(
          (t) => String(t.text || '').trim().toLowerCase() === completedTaskText.toLowerCase()
        );
        if (idx >= 0) {
          nextTasks[idx] = { ...nextTasks[idx], done: true };
          updatedTask = nextTasks[idx];
        } else {
          updatedTask = {
            id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            text: completedTaskText,
            done: true,
            tag: noteTag,
            tagColor: '#A3FF12',
          };
          nextTasks.push(updatedTask);
        }
      }
      return {
        ...sec,
        ...(nextDescription !== undefined ? { description: nextDescription } : {}),
        ...(nextStatus ? { progressStatus: nextStatus } : {}),
        ...(resolvedCoverUrl ? { coverImageUrl: resolvedCoverUrl } : {}),
        tasks: nextTasks,
      };
    });

    return {
      ...s,
      sections: nextSections,
      notes: nextNotes,
      updatedAt: new Date().toISOString(),
    };
  });

  const saveMeta = await writeVaultSites(nextSites);
  return {
    ok: true,
    siteId: targetSite.id,
    siteName: targetSite.name,
    section: matchedSection ? { id: matchedSection.id, title: matchedSection.title } : null,
    updatedFields: {
      description: nextDescription !== undefined,
      progressStatus: nextStatus || null,
      coverImageUrl: resolvedCoverUrl || null,
      noteAdded: Boolean(createdNote),
      completedTask: updatedTask ? updatedTask.text : null,
    },
    updatedAt: saveMeta.updatedAt,
  };
}
