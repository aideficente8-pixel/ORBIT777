import type { Plugin } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { execSync } from 'node:child_process';
import { translateBatchToItalian } from './translate-it';
import {
  GITHUB_STARS_CACHE_FILE,
  formatCompactStars,
  formatShortDate,
  loadOptionalGithubToken,
  readJsonDiskCache,
  writeJsonDiskCache,
} from './github-shared';

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes automatic revalidation
const MAX_PAGES = 10; // up to 1,000 starred repositories

interface CachedStarsPayload {
  username: string;
  fetchedAt: string;
  lang?: string;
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
  return readJsonDiskCache<CachedStarsPayload>(GITHUB_STARS_CACHE_FILE);
}

async function writeDiskCache(payload: CachedStarsPayload): Promise<void> {
  return writeJsonDiskCache(GITHUB_STARS_CACHE_FILE, payload);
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
  const cacheIsItalian = cached?.lang === 'it';

  if (!forceRefresh && cacheMatchesUser && cacheAge < CACHE_TTL_MS && cacheIsItalian) {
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
      let resources = cached.resources;
      if (!cacheIsItalian) {
        const translations = await translateBatchToItalian(
          resources.map((r) => String(r.description || ''))
        );
        resources = resources.map((r) => {
          const orig = String(r.description || '').trim();
          const it = translations.get(orig) || orig;
          return { ...r, description: it, purpose: it, whenToUse: it };
        });
      }
      const refreshed: CachedStarsPayload = {
        ...cached,
        lang: 'it',
        fetchedAt: new Date().toISOString(),
        resources,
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

    const rawResources = allItems.map(mapRepoToCatalogResource);
    const translations = await translateBatchToItalian(
      rawResources.map((r) => String(r.description || ''))
    );
    const resources = rawResources.map((r) => {
      const orig = String(r.description || '').trim();
      const it = translations.get(orig) || orig;
      return { ...r, description: it, purpose: it, whenToUse: it };
    });
    const payload: CachedStarsPayload = {
      username,
      fetchedAt: new Date().toISOString(),
      lang: 'it',
      etag: firstEtag,
      totalCount: resources.length,
      resources,
    };
    await writeDiskCache(payload);
    return { payload, fromCache: false, stale: false };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Errore sincronizzazione GitHub';
    if (cacheMatchesUser) {
      if (!cacheIsItalian && Array.isArray(cached.resources) && cached.resources.length > 0) {
        const translations = await translateBatchToItalian(
          cached.resources.map((r) => String(r.description || ''))
        );
        const translatedResources = cached.resources.map((r) => {
          const orig = String(r.description || '').trim();
          const it = translations.get(orig) || orig;
          return { ...r, description: it, purpose: it, whenToUse: it };
        });
        const updatedCache: CachedStarsPayload = {
          ...cached,
          lang: 'it',
          resources: translatedResources,
        };
        await writeDiskCache(updatedCache);
        return { payload: updatedCache, fromCache: true, stale: true, warning: msg };
      }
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
