import * as fs from 'node:fs/promises';
import * as fsSync from 'node:fs';
import path from 'node:path';
import { homedir } from 'node:os';

export const GITHUB_STARS_CACHE_FILE = path.resolve(__dirname, '../data/github-stars-cache.json');
export const BEST_REPOS_CACHE_FILE = path.resolve(__dirname, '../data/best-repos-cache.json');
export const BRIDGE_ENV_FILE = path.join(homedir(), '.config', 'orbit777', 'bridge.env');

export function loadOptionalGithubToken(): string {
  if (process.env.GITHUB_PERSONAL_ACCESS_TOKEN?.trim()) {
    return process.env.GITHUB_PERSONAL_ACCESS_TOKEN.trim();
  }
  if (process.env.GITHUB_TOKEN?.trim()) {
    return process.env.GITHUB_TOKEN.trim();
  }
  if (process.env.ORBIT777_GITHUB_TOKEN?.trim()) {
    return process.env.ORBIT777_GITHUB_TOKEN.trim();
  }
  try {
    const raw = fsSync.readFileSync(BRIDGE_ENV_FILE, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq <= 0) continue;
      const k = trimmed.slice(0, eq).trim();
      const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
      if (
        (k === 'GITHUB_PERSONAL_ACCESS_TOKEN' ||
          k === 'GITHUB_TOKEN' ||
          k === 'ORBIT777_GITHUB_TOKEN') &&
        v
      ) {
        return v;
      }
    }
  } catch {
    // optional token not set
  }
  return '';
}

export function formatCompactStars(n: number): string {
  if (n >= 1000) {
    return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k`;
  }
  return String(n);
}

export function formatShortDate(iso?: string): string {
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

export async function readJsonDiskCache<T extends { resources: unknown[] }>(
  cacheFile: string
): Promise<T | null> {
  try {
    const raw = await fs.readFile(cacheFile, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.resources)) {
      return parsed as T;
    }
  } catch {
    // no cache yet
  }
  return null;
}

export async function writeJsonDiskCache<T>(cacheFile: string, payload: T): Promise<void> {
  try {
    await fs.mkdir(path.dirname(cacheFile), { recursive: true });
    const tmp = `${cacheFile}.tmp.${process.pid}.${Date.now()}`;
    await fs.writeFile(tmp, JSON.stringify(payload, null, 2), 'utf8');
    await fs.rename(tmp, cacheFile);
  } catch {
    // non-fatal cache write failure
  }
}
