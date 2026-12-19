import type { Plugin } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import * as fs from 'node:fs/promises';
import * as fsSync from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { homedir } from 'node:os';

const CACHE_FILE = path.resolve(__dirname, '../data/github-stars-cache.json');
const BRIDGE_ENV_FILE = path.join(homedir(), '.config', 'orbit777', 'bridge.env');
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes automatic revalidation
const MAX_PAGES = 10; // up to 1,000 starred repositories

interface CachedStarsPayload {
  username: string;
  fetchedAt: string;
  etag?: string;
  totalCount: number;
  resources: any[];
}

function detectGithubUsername(): string {
  if (process.env.ORBIT777_GITHUB_USER?.trim()) {
    return process.env.ORBIT777_GITHUB_USER.trim();
  }
  try {
    const out = execSync('git config --get user.name', {
      encoding: 'utf8',
      timeout: 1500,
    }).trim();
    if (out && /^[a-zA-Z0-9-]+$/.test(out)) return out;
  } catch {
    // fallback below
  }
  return 'aideficente8-pixel';
}

function loadOptionalGithubToken(): string {
  if (process.env.GITHUB_TOKEN?.trim()) return process.env.GITHUB_TOKEN.trim();
  if (process.env.ORBIT777_GITHUB_TOKEN?.trim()) return process.env.ORBIT777_GITHUB_TOKEN.trim();
  try {
    const raw = fsSync.readFileSync(BRIDGE_ENV_FILE, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq <= 0) continue;
      const k = trimmed.slice(0, eq).trim();
      const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
      if ((k === 'GITHUB_TOKEN' || k === 'ORBIT777_GITHUB_TOKEN') && v) {
        return v;
      }
    }
  } catch {
    // optional token not set
  }
  return '';
}

function formatCompactStars(n: number): string {
  if (n >= 1000) {
    return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k`;
  }
  return String(n);
}

function formatShortDate(iso?: string): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('it-IT', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

function mapRepoToCatalogResource(item: any) {
  const starredAt: string | undefined = item?.starred_at;
  const repo = item?.repo || item;
  const fullName = String(repo?.full_name || repo?.name || 'repository');
  const description = String(repo?.description || '').trim();
  const language = repo?.language ? String(repo.language) : '';
  const topics: string[] = Array.isArray(repo?.topics)
    ? repo.topics.map((t: unknown) => String(t).trim()).filter(Boolean)
    : [];
  const starsCount = Number(repo?.stargazers_count) || 0;
  const forksCount = Number(repo?.forks_count) || 0;
  const homepage =
    typeof repo?.homepage === 'string' && repo.homepage.trim().startsWith('http')
      ? repo.homepage.trim()
      : '';
  const updatedAt = repo?.pushed_at || repo?.updated_at || '';

  const tags = Array.from(
    new Set(
      [
        'github-star',
        ...(language ? [language] : []),
        ...topics.slice(0, 6),
      ].filter(Boolean)
    )
  );

  const metaBits: string[] = [
    `★ ${formatCompactStars(starsCount)} stelle`,
    ...(forksCount > 0 ? [`${formatCompactStars(forksCount)} fork`] : []),
    ...(language ? [language] : []),
    ...(updatedAt ? [`Agg. ${formatShortDate(updatedAt)}`] : []),
  ];

  const whenToUse =
    description ||
    (topics.length > 0
      ? `Repository GitHub (${topics.slice(0, 4).join(', ')}).`
      : `Repository GitHub salvato tra le tue stelle (${fullName}).`);

  return {
    id: `gh-star:${repo?.id || fullName}`,
    name: fullName,
    description: description || `Repository GitHub salvato tra le tue stelle (${fullName}).`,
    purpose: description || `Repository open-source / GitHub: ${fullName}`,
    whenToUse,
    url: String(repo?.html_url || `https://github.com/${fullName}`),
    kind: 'github-star',
    tags,
    status: 'active',
    notes: starredAt ? `Stella aggiunta il ${formatShortDate(starredAt)}` : '',
    strengths: metaBits.join(' · '),
    usedIn: [],
    folderId: 'github-stars',
    isFreeOrOpenSource: true,
    isGithubStar: true,
    githubStars: starsCount,
    githubForks: forksCount,
    githubLanguage: language || undefined,
    githubStarredAt: starredAt || undefined,
    githubUpdatedAt: updatedAt || undefined,
    githubOwnerAvatar:
      typeof repo?.owner?.avatar_url === 'string' ? repo.owner.avatar_url : undefined,
    githubHomepage: homepage || undefined,
  };
}

async function readDiskCache(): Promise<CachedStarsPayload | null> {
  try {
    const raw = await fs.readFile(CACHE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.resources)) {
      return parsed as CachedStarsPayload;
    }
  } catch {
    // no cache yet
  }
  return null;
}

async function writeDiskCache(payload: CachedStarsPayload): Promise<void> {
  try {
    await fs.mkdir(path.dirname(CACHE_FILE), { recursive: true });
    const tmp = `${CACHE_FILE}.tmp.${process.pid}.${Date.now()}`;
    await fs.writeFile(tmp, JSON.stringify(payload, null, 2), 'utf8');
    await fs.rename(tmp, CACHE_FILE);
  } catch {
    // non-fatal cache write failure
  }
}

function hasNextLink(linkHeader: string | null): boolean {
  if (!linkHeader) return false;
  return /rel="next"/i.test(linkHeader);
}

async function fetchGithubStarsLive(
  username: string,
  cached: CachedStarsPayload | null,
  forceRefresh: boolean
): Promise<{ payload: CachedStarsPayload; fromCache: boolean; stale: boolean; warning?: string }> {
  const cacheMatchesUser = cached && cached.username.toLowerCase() === username.toLowerCase();
  const cacheAge = cacheMatchesUser
    ? Date.now() - new Date(cached.fetchedAt).getTime()
    : Number.POSITIVE_INFINITY;

  if (!forceRefresh && cacheMatchesUser && cacheAge < CACHE_TTL_MS) {
    return { payload: cached, fromCache: true, stale: false };
  }

  const token = loadOptionalGithubToken();
  const baseHeaders: Record<string, string> = {
    Accept: 'application/vnd.github.star+json',
    'User-Agent': 'ORBIT-777-ResourceHub',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) {
    baseHeaders.Authorization = `Bearer ${token}`;
  }

  try {
    const page1Headers = { ...baseHeaders };
    if (cacheMatchesUser && cached.etag) {
      page1Headers['If-None-Match'] = cached.etag;
    }

    const firstUrl = `https://api.github.com/users/${encodeURIComponent(
      username
    )}/starred?per_page=100&page=1&sort=created&direction=desc`;
    const firstRes = await fetch(firstUrl, {
      headers: page1Headers,
      signal: AbortSignal.timeout(10000),
    });

    if (firstRes.status === 304 && cacheMatchesUser) {
      const refreshed: CachedStarsPayload = {
        ...cached,
        fetchedAt: new Date().toISOString(),
      };
      await writeDiskCache(refreshed);
      return { payload: refreshed, fromCache: true, stale: false };
    }

    if (!firstRes.ok) {
      throw new Error(`GitHub API HTTP ${firstRes.status}`);
    }

    const firstEtag = firstRes.headers.get('etag') || undefined;
    const allItems: any[] = [];
    const page1Json = await firstRes.json();
    if (Array.isArray(page1Json)) {
      allItems.push(...page1Json);
    }

    let morePages = hasNextLink(firstRes.headers.get('link'));
    let page = 2;
    while (morePages && page <= MAX_PAGES) {
      const nextUrl = `https://api.github.com/users/${encodeURIComponent(
        username
      )}/starred?per_page=100&page=${page}&sort=created&direction=desc`;
      const res = await fetch(nextUrl, {
        headers: baseHeaders,
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) break;
      const pageItems = await res.json();
      if (!Array.isArray(pageItems) || pageItems.length === 0) break;
      allItems.push(...pageItems);
      morePages = hasNextLink(res.headers.get('link'));
      page += 1;
    }

    const resources = allItems.map(mapRepoToCatalogResource);
    const payload: CachedStarsPayload = {
      username,
      fetchedAt: new Date().toISOString(),
      etag: firstEtag,
      totalCount: resources.length,
      resources,
    };
    await writeDiskCache(payload);
    return { payload, fromCache: false, stale: false };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Errore sincronizzazione GitHub';
    if (cacheMatchesUser) {
      return { payload: cached, fromCache: true, stale: true, warning: msg };
    }
    return {
      payload: {
        username,
        fetchedAt: new Date().toISOString(),
        totalCount: 0,
        resources: [],
      },
      fromCache: false,
      stale: true,
      warning: msg,
    };
  }
}

export function githubStarsPlugin(): Plugin {
  let inflight: Promise<any> | null = null;

  const middleware = async (
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void
  ) => {
    const parsedUrl = new URL(req.url || '/', 'http://127.0.0.1:5777');
    if (req.method !== 'GET' || parsedUrl.pathname !== '/api/orbit-777/github-stars') {
      next();
      return;
    }

    const forceRefresh =
      parsedUrl.searchParams.get('refresh') === '1' ||
      parsedUrl.searchParams.get('refresh') === 'true';
    const requestedUser = parsedUrl.searchParams.get('user')?.trim();
    const username =
      requestedUser && /^[a-zA-Z0-9-]+$/.test(requestedUser)
        ? requestedUser
        : detectGithubUsername();

    try {
      const cached = await readDiskCache();
      if (!inflight || forceRefresh) {
        inflight = fetchGithubStarsLive(username, cached, forceRefresh).finally(() => {
          inflight = null;
        });
      }
      const result = await inflight;

      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.end(
        JSON.stringify({
          ok: true,
          username: result.payload.username,
          fetchedAt: result.payload.fetchedAt,
          totalCount: result.payload.totalCount,
          fromCache: result.fromCache,
          stale: result.stale,
          ...(result.warning ? { warning: result.warning } : {}),
          resources: result.payload.resources,
        })
      );
    } catch (err) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          ok: false,
          error: err instanceof Error ? err.message : 'GitHub Stars sync failed',
        })
      );
    }
  };

  return {
    name: 'orbit-777-github-stars',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}
