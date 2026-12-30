import * as fs from 'node:fs/promises';
import path from 'node:path';

const TRANSLATIONS_CACHE_FILE = path.resolve(__dirname, '../data/translations-it-cache.json');

const CATEGORY_IT_MAP: Record<string, string> = {
  ai: 'AI',
  'artificial intelligence': 'Intelligenza Artificiale',
  'machine learning': 'Machine Learning',
  security: 'Sicurezza',
  'developer tools': 'Strumenti Dev',
  'dev tools': 'Strumenti Dev',
  devops: 'DevOps',
  frontend: 'Frontend',
  backend: 'Backend',
  mobile: 'Mobile',
  experimental: 'Sperimentale',
  database: 'Database',
  databases: 'Database',
  networking: 'Reti',
  productivity: 'Produttività',
  data: 'Dati',
  'data science': 'Data Science',
  cloud: 'Cloud',
  infrastructure: 'Infrastruttura',
  testing: 'Testing',
  monitoring: 'Monitoraggio',
  design: 'Design',
  utilities: 'Utilità',
  cli: 'CLI',
  web: 'Web',
  analytics: 'Analisi',
  automation: 'Automazione',
  education: 'Formazione',
  gaming: 'Gaming',
  media: 'Media',
  finance: 'Finanza',
  privacy: 'Privacy',
  'self-hosted': 'Self-hosted',
  'open source': 'Open Source',
  tools: 'Strumenti',
  systems: 'Sistemi',
  graphics: 'Grafica',
  audio: 'Audio',
  video: 'Video',
  hardware: 'Hardware',
  robotics: 'Robotica',
  blockchain: 'Blockchain',
  crypto: 'Crypto',
};

export function translateCategoryToItalian(raw?: string): string {
  const clean = (raw || '').trim();
  if (!clean) return '';
  return CATEGORY_IT_MAP[clean.toLowerCase()] || clean;
}

let memoryCache: Record<string, string> | null = null;

async function loadCache(): Promise<Record<string, string>> {
  if (memoryCache) return memoryCache;
  try {
    const raw = await fs.readFile(TRANSLATIONS_CACHE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      memoryCache = parsed as Record<string, string>;
      return memoryCache;
    }
  } catch {
    // no cache yet
  }
  memoryCache = {};
  return memoryCache;
}

async function saveCache(cache: Record<string, string>): Promise<void> {
  try {
    await fs.mkdir(path.dirname(TRANSLATIONS_CACHE_FILE), { recursive: true });
    const tmp = `${TRANSLATIONS_CACHE_FILE}.tmp.${process.pid}.${Date.now()}`;
    await fs.writeFile(tmp, JSON.stringify(cache, null, 2), 'utf8');
    await fs.rename(tmp, TRANSLATIONS_CACHE_FILE);
  } catch {
    // non-fatal
  }
}

function looksAlreadyItalian(text: string): boolean {
  const clean = text.trim();
  if (clean.length < 4) return true;
  // Pure URL or repo slug
  if (/^https?:\/\/\S+$/i.test(clean) || /^[a-z0-9_.-]+\/[a-z0-9_.-]+$/i.test(clean)) return true;

  const lower = ` ${clean.toLowerCase()} `;
  const hasEnglishSignals =
    /\b(the|and|with|for|from|that|this|your|into|using|built|written|open-source|solution|provides|offering|modern|powerful|easy-to-use|lightweight|fast|simple|tool|tools|framework|library|engine|server|platform|monitor|driven|scratch|pure|other|against|malicious|define|performant|efficiently|workflow|workflows|agents|browser)\b/.test(
      lower
    );
  if (hasEnglishSignals) return false;

  const hasItalianSignals =
    /[àèéìòù]/.test(lower) ||
    /\b(per|con|dalla|della|delle|degli|nella|sulla|questo|questa|questi|oppure|anche|senza|tutti|tutte|salvato|selezionato|repository github salvato)\b/.test(
      lower
    );
  return hasItalianSignals;
}

async function translateSingleRemote(text: string): Promise<string | null> {
  const clean = text.trim();
  if (!clean) return null;

  // 1. Primary: Google Translate lightweight JSON endpoint
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=it&dt=t&q=${encodeURIComponent(
      clean
    )}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'ORBIT-777-ResourceHub' },
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const data = (await res.json()) as unknown;
      if (Array.isArray(data) && Array.isArray(data[0])) {
        const joined = (data[0] as unknown[])
          .map((chunk) => (Array.isArray(chunk) && typeof chunk[0] === 'string' ? chunk[0] : ''))
          .join('')
          .trim();
        if (joined) return joined;
      }
    }
  } catch {
    // fall through to backup
  }

  // 2. Fallback: MyMemory API
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      clean.slice(0, 480)
    )}&langpair=en|it`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'ORBIT-777-ResourceHub' },
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const data = (await res.json()) as any;
      const translated = typeof data?.responseData?.translatedText === 'string'
        ? data.responseData.translatedText.trim()
        : '';
      if (translated && !translated.toUpperCase().includes('MYMEMORY WARNING')) {
        return translated;
      }
    }
  } catch {
    // ignore fallback failure
  }

  return null;
}

export async function translateTextToItalian(text: string): Promise<string> {
  const clean = (text || '').trim();
  if (!clean || looksAlreadyItalian(clean)) return clean;

  const cache = await loadCache();
  if (cache[clean]) return cache[clean];

  const translated = await translateSingleRemote(clean);
  if (translated) {
    cache[clean] = translated;
    await saveCache(cache);
    return translated;
  }
  return clean;
}

export async function translateBatchToItalian(texts: string[]): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  const cache = await loadCache();
  const toFetch: string[] = [];
  const seen = new Set<string>();

  for (const raw of texts) {
    const clean = (raw || '').trim();
    if (!clean) continue;
    if (looksAlreadyItalian(clean)) {
      result.set(clean, clean);
      continue;
    }
    if (cache[clean]) {
      result.set(clean, cache[clean]);
      continue;
    }
    if (!seen.has(clean)) {
      seen.add(clean);
      toFetch.push(clean);
    }
  }

  if (toFetch.length > 0) {
    let dirty = false;
    let cursor = 0;
    const concurrency = 6;
    const worker = async () => {
      while (cursor < toFetch.length) {
        const idx = cursor++;
        const src = toFetch[idx];
        const translated = await translateSingleRemote(src);
        if (translated) {
          cache[src] = translated;
          result.set(src, translated);
          dirty = true;
        } else {
          result.set(src, src);
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(concurrency, toFetch.length) }, () => worker()));
    if (dirty) {
      await saveCache(cache);
    }
  }

  return result;
}
