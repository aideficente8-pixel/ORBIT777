import type { Plugin } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import * as fs from 'node:fs/promises';
import {
  translateBatchToItalian,
  translateCategoryToItalian,
  translateTextToItalian,
} from './translate-it';
import {
  BEST_REPOS_CACHE_FILE,
  GITHUB_STARS_CACHE_FILE,
  formatShortDate,
  loadOptionalGithubToken,
  readJsonDiskCache,
  writeJsonDiskCache,
} from './github-shared';

const FEED_URL = 'https://bestgithubrepositories.com/feed.xml';
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

function parseCompactStarCount(raw: string): number | undefined {
  const clean = raw.trim().toLowerCase().replace(/,/g, '');
  const kMatch = clean.match(/^(\d+(?:\.\d+)?)k$/);
  if (kMatch) {
    const num = Math.round(parseFloat(kMatch[1]) * 1000);
    return Number.isFinite(num) && num > 0 ? num : undefined;
  }
  const intNum = parseInt(clean, 10);
  return Number.isFinite(intNum) && intNum > 0 ? intNum : undefined;
}

interface RepoGithubMetrics {
  githubStars?: number;
  githubForks?: number;
  githubLanguage?: string;
  githubOwnerAvatar?: string;
}

async function fetchRepoGithubMetrics(
  repoFullName: string,
  token: string,
  bestReposUrl?: string
): Promise<RepoGithubMetrics> {
  const safeRepo = repoFullName
    .replace(/^https?:\/\/(?:www\.)?github\.com\//i, '')
    .replace(/\/+$/, '');
  if (!/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(safeRepo)) {
    return {};
  }

  // 1. Primary: GitHub REST API (exact live stargazers_count, forks, language)
  try {
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'ORBIT-777-ResourceHub',
      'X-GitHub-Api-Version': '2022-11-28',
    };
    if (token) headers.Authorization = `Bearer ${token}`;

    const ghRes = await fetch(`https://api.github.com/repos/${safeRepo}`, {
      headers,
      signal: AbortSignal.timeout(6000),
    });
    if (ghRes.ok) {
      const d = (await ghRes.json()) as Record<string, any>;
      if (typeof d?.stargazers_count === 'number') {
        return {
          githubStars: d.stargazers_count,
          githubForks: typeof d.forks_count === 'number' ? d.forks_count : undefined,
          githubLanguage: typeof d.language === 'string' && d.language ? d.language : undefined,
          githubOwnerAvatar:
            typeof d.owner?.avatar_url === 'string' && d.owner.avatar_url
              ? d.owner.avatar_url
              : undefined,
        };
      }
    }
  } catch {
    // fall through to BestGitHubRepos page fallback
  }

  // 2. Fallback: BestGitHubRepos repo page meta description ("42,150 stars, written in Python")
  const pageUrl = bestReposUrl || `https://bestgithubrepositories.com/${safeRepo}`;
  try {
    const pageRes = await fetch(pageUrl, {
      headers: {
        Accept: 'text/html',
        'User-Agent': 'ORBIT-777-ResourceHub',
      },
      signal: AbortSignal.timeout(6000),
    });
    if (pageRes.ok) {
      const html = await pageRes.text();
      const metaMatch =
        html.match(/<meta\s+name="description"\s+content="([^"]+)"/i) ||
        html.match(/<meta\s+property="og:description"\s+content="([^"]+)"/i);
      const searchText = metaMatch?.[1] ? decodeXmlEntities(metaMatch[1]) : html.slice(0, 6000);
      const starsMatch = searchText.match(/([\d,.]+k?)\s+stars?\b/i);
      const langMatch = searchText.match(/written in\s+([A-Za-z0-9+#.\- ]{1,28}?)(?:[.,;]|$)/i);
      const githubStars = starsMatch?.[1] ? parseCompactStarCount(starsMatch[1]) : undefined;
      const githubLanguage = langMatch?.[1]?.trim() || undefined;
      if (githubStars || githubLanguage) {
        return { githubStars, githubLanguage };
      }
    }
  } catch {
    // ignore fallback error
  }

  return {};
}

async function readLocalGithubStarsMetricsMap(): Promise<Map<string, RepoGithubMetrics>> {
  const map = new Map<string, RepoGithubMetrics>();
  try {
    const raw = await fs.readFile(GITHUB_STARS_CACHE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.resources)) {
      for (const r of parsed.resources) {
        const key = String(r?.name || '').trim().toLowerCase();
        if (key && typeof r?.githubStars === 'number') {
          map.set(key, {
            githubStars: r.githubStars,
            githubForks: typeof r.githubForks === 'number' ? r.githubForks : undefined,
            githubLanguage: r.githubLanguage || undefined,
            githubOwnerAvatar: r.githubOwnerAvatar || undefined,
          });
        }
      }
    }
  } catch {
    // optional local stars cache
  }
  return map;
}

async function enrichBestReposWithGithubStars(
  resources: any[],
  cached: CachedBestReposPayload | null,
  forceRefresh: boolean
): Promise<any[]> {
  const token = loadOptionalGithubToken();
  const prevByRepo = new Map<string, any>();
  for (const prev of cached?.resources || []) {
    const key = String(prev?.name || '').trim().toLowerCase();
    if (key) prevByRepo.set(key, prev);
  }
  const localStarsMap = await readLocalGithubStarsMetricsMap();

  const out = [...resources];
  const concurrency = 6;
  let cursor = 0;

  const worker = async () => {
    while (cursor < out.length) {
      const idx = cursor++;
      const item = out[idx];
      const repoKey = String(item?.name || '').trim().toLowerCase();
      if (!repoKey || !repoKey.includes('/')) continue;

      const prev = prevByRepo.get(repoKey);
      const localMatch = localStarsMap.get(repoKey);

      if (!forceRefresh && typeof prev?.githubStars === 'number' && prev.githubStars > 0) {
        out[idx] = {
          ...item,
          githubStars: prev.githubStars,
          githubForks: prev.githubForks ?? item.githubForks,
          githubLanguage: prev.githubLanguage || item.githubLanguage,
          githubOwnerAvatar: prev.githubOwnerAvatar || item.githubOwnerAvatar,
        };
        continue;
      }

      if (!forceRefresh && typeof localMatch?.githubStars === 'number' && localMatch.githubStars > 0) {
        out[idx] = {
          ...item,
          githubStars: localMatch.githubStars,
          githubForks: localMatch.githubForks ?? item.githubForks,
          githubLanguage: localMatch.githubLanguage || item.githubLanguage,
          githubOwnerAvatar: localMatch.githubOwnerAvatar || item.githubOwnerAvatar,
        };
        continue;
      }

      const live = await fetchRepoGithubMetrics(item.name, token, item.bestReposUrl);
      const mergedStars =
        live.githubStars ??
        (typeof prev?.githubStars === 'number' ? prev.githubStars : undefined) ??
        localMatch?.githubStars;
      const mergedForks = live.githubForks ?? prev?.githubForks ?? localMatch?.githubForks;
      const mergedLang = live.githubLanguage || prev?.githubLanguage || localMatch?.githubLanguage;
      const mergedAvatar = live.githubOwnerAvatar || prev?.githubOwnerAvatar || item.githubOwnerAvatar;

      out[idx] = {
        ...item,
        ...(typeof mergedStars === 'number' ? { githubStars: mergedStars } : {}),
        ...(typeof mergedForks === 'number' ? { githubForks: mergedForks } : {}),
        ...(mergedLang ? { githubLanguage: mergedLang } : {}),
        ...(mergedAvatar ? { githubOwnerAvatar: mergedAvatar } : {}),
      };
    }
  };

  await Promise.all(Array.from({ length: Math.min(concurrency, out.length) }, () => worker()));
  return out;
}

interface CachedBestReposPayload {
  source: string;
  fetchedAt: string;
  lang?: string;
  totalCount: number;
  resources: any[];
}

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&#39;|&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
    .trim();
}

function stripHtml(raw: string): string {
  return decodeXmlEntities(raw.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = block.match(re);
  return m ? decodeXmlEntities(m[1]) : '';
}

function parseRssFeed(xml: string): any[] {
  const items: any[] = [];
  const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];

  for (const block of itemMatches) {
    const rawTitle = extractTag(block, 'title');
    const link = extractTag(block, 'link');
    const pubDate = extractTag(block, 'pubDate');
    const category = extractTag(block, 'category');
    const rawDesc = extractTag(block, 'description');

    const colonIdx = rawTitle.indexOf(':');
    let repoFullName = colonIdx > 0 ? rawTitle.slice(0, colonIdx).trim() : rawTitle.trim();
    const titleSummary = colonIdx > 0 ? rawTitle.slice(colonIdx + 1).trim() : '';

    // Fallback to extracting owner/repo from link if title didn't contain a slash
    if (!repoFullName.includes('/') && link) {
      try {
        const u = new URL(link);
        const parts = u.pathname.split('/').filter(Boolean);
        if (parts.length >= 2) {
          repoFullName = `${parts[0]}/${parts[1]}`;
        }
      } catch {
        // ignore
      }
    }

    const description = (rawDesc || titleSummary || `Repository selezionato su Best GitHub Repos (${repoFullName}).`).trim();
    let pickedIso = '';
    if (pubDate) {
      const parsed = new Date(pubDate);
      if (!Number.isNaN(parsed.getTime())) {
        pickedIso = parsed.toISOString();
      }
    }

    const githubUrl = repoFullName.includes('/')
      ? `https://github.com/${repoFullName}`
      : link || 'https://bestgithubrepositories.com';
    const owner = repoFullName.includes('/') ? repoFullName.split('/')[0] : '';

    const categoryIt = translateCategoryToItalian(category);

    const tags = Array.from(
      new Set(
        [
          'best-repo',
          ...(categoryIt ? [categoryIt] : []),
        ].filter(Boolean)
      )
    );

    items.push({
      id: `best-repo:${repoFullName.toLowerCase()}`,
      name: repoFullName,
      description,
      purpose: description,
      whenToUse: description,
      url: githubUrl,
      kind: 'best-repo',
      tags,
      status: 'active',
      notes: [
        pickedIso ? `Selezionato su BestGitHubRepos il ${formatShortDate(pickedIso)}` : 'Selezionato su BestGitHubRepos',
        categoryIt ? `Categoria: ${categoryIt}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
      strengths: [categoryIt, pickedIso ? `Scelto il ${formatShortDate(pickedIso)}` : '']
        .filter(Boolean)
        .join(' · '),
      usedIn: [],
      folderId: 'best-repos-to-check',
      isFreeOrOpenSource: true,
      isBestRepo: true,
      bestRepoCategory: categoryIt || undefined,
      bestRepoPickedAt: pickedIso || undefined,
      bestReposUrl: link || undefined,
      githubHomepage: link || undefined,
      githubOwnerAvatar: owner ? `https://github.com/${encodeURIComponent(owner)}.png?size=128` : undefined,
    });
  }

  return items;
}

async function readDiskCache(): Promise<CachedBestReposPayload | null> {
  return readJsonDiskCache<CachedBestReposPayload>(BEST_REPOS_CACHE_FILE);
}

async function writeDiskCache(payload: CachedBestReposPayload): Promise<void> {
  return writeJsonDiskCache(BEST_REPOS_CACHE_FILE, payload);
}

async function fetchBestReposLive(
  cached: CachedBestReposPayload | null,
  forceRefresh: boolean
): Promise<{ payload: CachedBestReposPayload; fromCache: boolean; stale: boolean; warning?: string }> {
  const cacheAge = cached
    ? Date.now() - new Date(cached.fetchedAt).getTime()
    : Number.POSITIVE_INFINITY;

  const cacheHasStars =
    Boolean(cached?.resources?.length) &&
    cached!.resources.some((r) => typeof r?.githubStars === 'number' && r.githubStars > 0);
  const cacheIsItalian = cached?.lang === 'it';

  if (!forceRefresh && cached && cacheAge < CACHE_TTL_MS && cacheHasStars && cacheIsItalian) {
    return { payload: cached, fromCache: true, stale: false };
  }

  try {
    const res = await fetch(FEED_URL, {
      headers: {
        Accept: 'application/rss+xml, application/xml, text/xml',
        'User-Agent': 'ORBIT-777-ResourceHub',
      },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      throw new Error(`BestGitHubRepos RSS HTTP ${res.status}`);
    }
    const xml = await res.text();
    const parsedResources = parseRssFeed(xml);
    const enrichedResources = await enrichBestReposWithGithubStars(parsedResources, cached, forceRefresh);
    const translations = await translateBatchToItalian(
      enrichedResources.map((r) => String(r.description || ''))
    );
    const resources = enrichedResources.map((r) => {
      const origDesc = String(r.description || '').trim();
      const itDesc = translations.get(origDesc) || origDesc;
      return {
        ...r,
        description: itDesc,
        purpose: itDesc,
        whenToUse: itDesc,
      };
    });
    const payload: CachedBestReposPayload = {
      source: FEED_URL,
      fetchedAt: new Date().toISOString(),
      lang: 'it',
      totalCount: resources.length,
      resources,
    };
    await writeDiskCache(payload);
    return { payload, fromCache: false, stale: false };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Errore sync BestGitHubRepos';
    if (cached) {
      return { payload: cached, fromCache: true, stale: true, warning: msg };
    }
    return {
      payload: {
        source: FEED_URL,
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

function buildFallbackPipeline(repoName: string, summary: string) {
  const clean = summary.replace(/\s+/g, ' ').trim();
  const sentences = clean
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 10);
  if (sentences.length >= 3) {
    return {
      input: sentences[0],
      process: sentences[1],
      output: sentences[2],
    };
  }
  return {
    input: `Prompt, repository o configurazione iniziale verso ${repoName}`,
    process: sentences[0] || `Elaborazione core gestita da ${repoName}`,
    output: sentences[1] || `Risultato pronto da integrare o testare nel progetto`,
  };
}

async function enrichFromBestRepos(repoFullName: string, fallbackDesc = '') {
  const safeRepo = repoFullName.replace(/^https?:\/\/(?:www\.)?github\.com\//i, '').replace(/\/+$/, '');
  const isOwnerRepo = /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(safeRepo);
  const pageUrl = isOwnerRepo ? `https://bestgithubrepositories.com/${safeRepo}` : '';

  let foundOnBestRepos = false;
  let description = fallbackDesc.trim();
  let tryCommand = '';
  let category = '';
  let pipeline = buildFallbackPipeline(safeRepo || repoFullName, description);
  const extraSteps: string[] = [];

  if (pageUrl) {
    try {
      const res = await fetch(pageUrl, {
        headers: {
          Accept: 'text/html',
          'User-Agent': 'ORBIT-777-ResourceHub',
        },
        signal: AbortSignal.timeout(10000),
      });
      if (res.ok) {
        const html = await res.text();
        foundOnBestRepos = true;

        const metaDescMatch =
          html.match(/<meta\s+name="description"\s+content="([^"]+)"/i) ||
          html.match(/<meta\s+property="og:description"\s+content="([^"]+)"/i);
        if (metaDescMatch?.[1]) {
          description = decodeXmlEntities(metaDescMatch[1])
            .replace(/\s*\d[\d,.]*\s+stars?,\s+written in [^.]+\.?\s*Browse.*$/i, '')
            .replace(/\s*Browse the.*$/i, '')
            .trim();
        }

        // Extract category pill link (/categories/<slug>)
        const catMatch = html.match(/href="\/categories\/[^"]+"\s*[^>]*>([^<]+)</i);
        if (catMatch?.[1]) {
          category = stripHtml(catMatch[1]);
        }

        // Strip chrome before scanning main content for commands and bullets
        const mainHtml = html
          .replace(/<header[\s\S]*?<\/header>/gi, ' ')
          .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
          .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
          .replace(/<script[\s\S]*?<\/script>/gi, ' ')
          .replace(/<style[\s\S]*?<\/style>/gi, ' ');

        // Extract "Try it" code command if present
        const codeMatches = mainHtml.match(/<code[^>]*>([\s\S]*?)<\/code>/gi) || [];
        for (const c of codeMatches) {
          const txt = stripHtml(c);
          if (
            /^(git clone|docker |npx |npm |pnpm |pip |uv |brew |curl )/i.test(txt) &&
            txt.length < 180
          ) {
            tryCommand = txt;
            break;
          }
        }

        // Extract Input / Inside / Output pipeline blocks if present
        const inputMatch = mainHtml.match(/>Input<\/[^>]+>[\s\S]{0,240}?<p[^>]*>([\s\S]*?)<\/p>/i);
        const insideMatch = mainHtml.match(/>Inside<\/[^>]+>[\s\S]{0,240}?<p[^>]*>([\s\S]*?)<\/p>/i);
        const outputMatch = mainHtml.match(/>Output<\/[^>]+>[\s\S]{0,240}?<p[^>]*>([\s\S]*?)<\/p>/i);
        if (inputMatch?.[1] || insideMatch?.[1] || outputMatch?.[1]) {
          pipeline = {
            input: inputMatch?.[1] ? stripHtml(inputMatch[1]) : pipeline.input,
            process: insideMatch?.[1] ? stripHtml(insideMatch[1]) : pipeline.process,
            output: outputMatch?.[1] ? stripHtml(outputMatch[1]) : pipeline.output,
          };
        } else {
          pipeline = buildFallbackPipeline(safeRepo, description);
        }

        // Extract feature bullets ("Why it was picked") from main content only
        const liMatches = mainHtml.match(/<li[^>]*>([\s\S]*?)<\/li>/gi) || [];
        for (const li of liMatches) {
          const clean = stripHtml(li);
          if (
            clean.length >= 24 &&
            clean.length <= 160 &&
            !/^(Home|Categories|Languages|Trending|About|Newsletter|Sign|Privacy|This week|This month|All repositories|Browse|Picked)/i.test(clean)
          ) {
            extraSteps.push(clean);
            if (extraSteps.length >= 3) break;
          }
        }
      }
    } catch {
      // fallback cleanly
    }
  }

  const [itDesc, itInput, itProcess, itOutput, ...itExtraSteps] = await Promise.all([
    translateTextToItalian(description),
    translateTextToItalian(pipeline.input),
    translateTextToItalian(pipeline.process),
    translateTextToItalian(pipeline.output),
    ...extraSteps.slice(0, 2).map((s) => translateTextToItalian(s)),
  ]);
  const localizedPipeline = {
    input: itInput,
    process: itProcess,
    output: itOutput,
  };
  const localizedCategory = translateCategoryToItalian(category);

  const steps = [
    `Input: ${localizedPipeline.input}`,
    `Processo: ${localizedPipeline.process}`,
    `Output: ${localizedPipeline.output}`,
    ...itExtraSteps,
  ];

  const commands: Array<{ label: string; command: string }> = [
    {
      label: 'Analizza e valuta integrazione in chat',
      command: `Analizza ${safeRepo || repoFullName} (${isOwnerRepo ? `https://github.com/${safeRepo}` : repoFullName}) e dimmi pro/contro e se conviene integrarlo in ORBIT 777`,
    },
    {
      label: 'Integra nel progetto corrente',
      command: `Integra ${safeRepo || repoFullName} nel progetto corrente preparando setup, file e verifica`,
    },
  ];
  if (tryCommand) {
    commands.push({
      label: 'Comando rapido (Prova subito)',
      command: tryCommand,
    });
  } else if (isOwnerRepo) {
    commands.push({
      label: 'Clona repository in locale',
      command: `git clone https://github.com/${safeRepo}.git`,
    });
  }

  return {
    ok: true,
    foundOnBestRepos,
    bestReposUrl: foundOnBestRepos ? pageUrl : undefined,
    description: itDesc,
    category: localizedCategory || undefined,
    steps,
    pipeline: localizedPipeline,
    commands,
  };
}

export function bestReposPlugin(): Plugin {
  let inflight: Promise<any> | null = null;

  const middleware = async (
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void
  ) => {
    const parsedUrl = new URL(req.url || '/', 'http://127.0.0.1:5777');

    if (req.method === 'GET' && parsedUrl.pathname === '/api/orbit-777/best-repos') {
      const forceRefresh =
        parsedUrl.searchParams.get('refresh') === '1' ||
        parsedUrl.searchParams.get('refresh') === 'true';
      try {
        const cached = await readDiskCache();
        if (!inflight || forceRefresh) {
          inflight = fetchBestReposLive(cached, forceRefresh).finally(() => {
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
            source: result.payload.source,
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
            error: err instanceof Error ? err.message : 'BestRepos sync failed',
          })
        );
      }
      return;
    }

    if (req.method === 'GET' && parsedUrl.pathname === '/api/orbit-777/best-repos/enrich') {
      const repo = parsedUrl.searchParams.get('repo')?.trim() || '';
      const desc = parsedUrl.searchParams.get('desc')?.trim() || '';
      if (!repo) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ ok: false, error: 'Missing repo parameter' }));
        return;
      }
      try {
        const enriched = await enrichFromBestRepos(repo, desc);
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.end(JSON.stringify(enriched));
      } catch (err) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(
          JSON.stringify({
            ok: false,
            error: err instanceof Error ? err.message : 'Enrich failed',
          })
        );
      }
      return;
    }

    next();
  };

  return {
    name: 'orbit-777-best-repos',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}
