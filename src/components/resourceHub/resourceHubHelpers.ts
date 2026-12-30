import type { CatalogResource } from '../../types';
import type { ResourceFolderCategory } from '../../data/orbitCatalog';

export interface VaultResourceEntry {
  id?: string;
  name?: string;
  url?: string;
  kind?: string;
  description?: string;
  status?: string;
  color?: string;
  tag?: string;
  tags?: Array<{ name?: string; color?: string }>;
}

export interface VaultSiteRecord {
  id: string;
  entryType?: 'website' | 'project';
  name: string;
  url?: string;
  color?: string;
  companions?: VaultResourceEntry[];
  generalTasks?: Array<{
    websites?: VaultResourceEntry[];
    substeps?: Array<{ websites?: VaultResourceEntry[] }>;
  }>;
  sections?: Array<{
    id?: string;
    title?: string;
    websites?: VaultResourceEntry[];
    workings?: {
      sources?: VaultResourceEntry[];
      items?: Array<{ title?: string; sources?: VaultResourceEntry[] }>;
    };
    tasks?: Array<{
      websites?: VaultResourceEntry[];
      substeps?: Array<{ websites?: VaultResourceEntry[] }>;
    }>;
  }>;
}

export type CardBodyMode = 'desc' | 'list' | 'commands';

export interface CardCommandItem {
  label: string;
  command: string;
}

export interface CardPipelineData {
  input: string;
  process: string;
  output: string;
}

export interface CardTextOverride {
  desc?: string;
  list?: string;
  commands?: string;
  pipeline?: CardPipelineData;
}

export type AiLinkState = 'planned' | 'configured' | 'verified';

export type HubFolder = ResourceFolderCategory & { parentId?: string; custom?: boolean };

export interface ResourceShortcut {
  id: string;
  label: string;
  match: string;
  domain?: string;
  isBuiltinGithub?: boolean;
  isBuiltinGithubStars?: boolean;
  isBuiltinWebsite?: boolean;
  parentId?: string;
}

export interface ShortcutGroup {
  id: string;
  label: string;
  url?: string;
  domain?: string;
  builtin?: boolean;
}

export interface WebsiteLogoFolder {
  id: string;
  websiteId: string;
  parentId?: string;
  name: string;
}

export interface SmartRepoCategory {
  id: string;
  label: string;
  color: string;
  pattern: RegExp;
}

export interface CardTagItem {
  label: string;
  tone: 'default' | 'star' | 'accent' | 'folder';
}

export const FOLDER_COLOR_SWATCHES = [
  '#FACC15',
  '#34D399',
  '#D4FF33',
  '#38BDF8',
  '#A78BFA',
  '#FB7185',
  '#F97316',
];

export const DEFAULT_AI_TARGETS = ['ChatGPT', 'Codex', 'Antigravity', 'Claude', 'Gemini'];

export const DEFAULT_SHORTCUT_GROUPS: ShortcutGroup[] = [
  { id: 'ai-stars', label: 'AI Stars', builtin: true },
  { id: 'github-group', label: 'GitHub', url: 'https://github.com', domain: 'github.com', builtin: true },
];

export const DEFAULT_SHORTCUTS: ResourceShortcut[] = [
  {
    id: 'github-stars',
    label: 'Github Repository',
    match: 'github-stars',
    domain: 'github.com',
    isBuiltinGithubStars: true,
    parentId: 'github-group',
  },
  {
    id: 'github',
    label: 'GitHub',
    match: 'github.com',
    domain: 'github.com',
    isBuiltinGithub: true,
    parentId: 'github-group',
  },
];

export const GITHUB_REPO_SMART_CATEGORIES: SmartRepoCategory[] = [
  {
    id: 'gh-cat-ai-agents',
    label: 'AI Agents & Skills',
    color: '#a3e635',
    pattern:
      /\b(ai-agents?|agent-skills?|agentskills|agent-ide|agent-orchestration|agentic-os|aios|claude-code|codex|antigravity|llm-agent|stateful agents|openmemory|letta|superpowers|graphify|archify|deepseek-harness|db-gpt|grok-1|hyperframes|ai-video|reverse engineer|everything-claude-code|orca|artemis|impeccable|ai-skills)\b/,
  },
  {
    id: 'gh-cat-mcp-browser',
    label: 'MCP & Browser',
    color: '#38bdf8',
    pattern:
      /\b(mcp|mcp-server|mcpc|model-context-protocol|browseros|agentic browser|browser-automation|chrome-devtools|firecrawl|ai-crawler|ai-scraping|playwright|puppeteer)\b/,
  },
  {
    id: 'gh-cat-trading',
    label: 'Trading & Finance',
    color: '#f59e0b',
    pattern:
      /\b(trading|tradingview|pinescript|pine-script|pinets|luxalgo|vela|broker|brokerage|fintech|financial|finbert|algotrading|backtest|backtesting|quant|fastquant|pnl|trade-alert|trade-relay|trade-journal|ibkr|alpaca|binance)\b/,
  },
  {
    id: 'gh-cat-ui-frontend',
    label: 'UI & Frontend',
    color: '#e879f9',
    pattern:
      /\b(shadcn|radix-ui|base-ui|magicui|scrollx|flowbite|uiable|lucide|icons|iconset|tailwindcss|framer-motion|auto-animate|design-system|design-patterns|ai-ux|ui\/ux|ui-ux|modern-ui|ui library|ui component|frontend|nuxt|vite|vitejs|nextjs|animation|anti-slop)\b/,
  },
  {
    id: 'gh-cat-obsidian',
    label: 'Obsidian & Note',
    color: '#a78bfa',
    pattern:
      /\b(obsidian|obsidian-md|obsidian-plugin|second-brain|note-taking|raindrop|raindropio|openproject|jsoncanvas)\b/,
  },
  {
    id: 'gh-cat-crash-bot',
    label: 'Crash & Bot',
    color: '#fb7185',
    pattern: /(bcgame|\bcrashpredict|\bcrashpredictor|\bduelbits|\bbombcrypto|\bbcbot|\bbetting\b)/,
  },
  {
    id: 'gh-cat-dev-ml',
    label: 'Dev, ML & Studio',
    color: '#34d399',
    pattern:
      /\b(orbit777|tensorflow|machine-learning|deep-learning|matplotlib|data-visualization|build-your-own-x|system-design|git-grok|stacked prs|tutorial-code)\b/,
  },
];

export const GITHUB_REPO_OTHER_CATEGORY = {
  id: 'gh-cat-other',
  label: 'Altri / Nuovi',
  color: '#94a3b8',
};

export function getProjectMatchAliases(code: string, name?: string): string[] {
  const raw = [code, name || ''].map((s) => s.trim().toLowerCase()).filter(Boolean);
  const out = new Set<string>(raw);
  const joined = raw.join(' ');
  if (joined.includes('orbit777') || joined.includes('orbit 777') || joined.includes('orbit-777')) {
    out.add('orbit777');
    out.add('orbit 777');
    out.add('orbit-777');
  }
  if (joined.includes('posb') || joined.includes('personal os') || joined.includes('personal-os')) {
    out.add('posb');
    out.add('personal os');
    out.add('personal-os');
    out.add('personalos');
  }
  if (joined.includes('forma')) {
    out.add('forma');
  }
  if (joined.includes('crashscope')) {
    out.add('crashscope');
    out.add('crash scope');
  }
  if (joined.includes('signals')) {
    out.add('signals trade');
    out.add('signalstrade');
  }
  if (joined.includes('ai wizard') || joined.includes('ai-wizard')) {
    out.add('ai wizard');
    out.add('aiwizard');
  }
  if (joined.includes('ai guardian') || joined.includes('ai-guardian')) {
    out.add('ai guardian');
    out.add('aiguardian');
  }
  return Array.from(out);
}

export function getRankingGroupIdForFilter(
  code: string,
  name?: string
): 'orbit777' | 'forma' | 'personal-os' | null {
  const aliases = getProjectMatchAliases(code, name);
  if (aliases.includes('orbit777')) return 'orbit777';
  if (aliases.includes('forma')) return 'forma';
  if (aliases.includes('posb')) return 'personal-os';
  return null;
}

export function getGithubRepoCategoryIds(res: CatalogResource): string[] {
  const hay = `${res.name} ${res.url} ${res.description} ${res.purpose} ${res.whenToUse} ${(res.tags || []).join(' ')} ${res.githubLanguage || ''}`.toLowerCase();
  const matched: string[] = [];
  for (const cat of GITHUB_REPO_SMART_CATEGORIES) {
    if (cat.pattern.test(hay)) {
      matched.push(cat.id);
    }
  }
  return matched.length > 0 ? matched : [GITHUB_REPO_OTHER_CATEGORY.id];
}

export function getGithubRepoCategoryLabels(res: CatalogResource): string[] {
  const ids = getGithubRepoCategoryIds(res);
  return ids.map((id) => {
    const found = GITHUB_REPO_SMART_CATEGORIES.find((c) => c.id === id);
    return found ? found.label : GITHUB_REPO_OTHER_CATEGORY.label;
  });
}

export function normalizeUrlKey(url?: string): string {
  return String(url || '')
    .trim()
    .replace(/\/+$/, '')
    .toLowerCase();
}

export function getResourceStableKey(res: CatalogResource): string {
  return normalizeUrlKey(res.url) || res.id;
}

export function formatCompactStars(n?: number): string {
  if (typeof n !== 'number' || Number.isNaN(n)) return '';
  if (n >= 1000) {
    return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k`;
  }
  return String(n);
}

export function extractDomain(url?: string): string {
  if (!url) return 'risorsa locale';
  try {
    const u = new URL(url.startsWith('http') ? url : `https://${url}`);
    return u.hostname.replace(/^www\./, '');
  } catch {
    return url.slice(0, 32);
  }
}

export function prettifyWebsiteLabel(rawInput: string): string {
  const clean = rawInput.trim();
  if (!clean) return '';
  try {
    const u = new URL(clean.startsWith('http') ? clean : `https://${clean}`);
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'localhost' || host === '127.0.0.1') {
      const section = u.searchParams.get('section');
      if (section) {
        return section
          .split('-')
          .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
          .join(' ');
      }
      return u.port ? `${host}:${u.port}` : host;
    }
    const base = host.split('.')[0] || host;
    return base.charAt(0).toUpperCase() + base.slice(1);
  } catch {
    return clean;
  }
}

export function normalizeWebsiteUrl(rawUrl: string): string | undefined {
  const clean = rawUrl.trim();
  if (!clean) return undefined;
  if (/^https?:\/\//i.test(clean)) return clean;
  if (clean.includes('.') || clean.startsWith('localhost')) return `https://${clean}`;
  return undefined;
}

export function getHighResFaviconForDomain(domain?: string): string | null {
  if (!domain) return null;
  const host = domain.replace(/^www\./, '').split(':')[0].toLowerCase();
  if (!host || host === 'localhost' || host === '127.0.0.1' || !host.includes('.')) return null;
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=256`;
}

export function getFaviconUrl(url?: string): string | null {
  if (!url || !url.startsWith('http')) return null;
  try {
    const u = new URL(url);
    if (!u.hostname || u.hostname === 'localhost' || u.hostname === '127.0.0.1') {
      return null;
    }
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(u.hostname)}&sz=128`;
  } catch {
    return null;
  }
}

export function getWebsiteCardTags(res: CatalogResource, extraFolderTags: string[] = []): CardTagItem[] {
  const result: CardTagItem[] = [];
  const seen = new Set<string>();
  const pushTag = (raw: string, tone: CardTagItem['tone']) => {
    const clean = raw
      .replace(/^(?:uso|categoria|category|topic)\s*:\s*/i, '')
      .trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    result.push({ label: clean, tone });
  };

  for (const folderLabel of extraFolderTags) {
    if (result.length >= 6) break;
    pushTag(`📁 ${folderLabel}`, 'folder');
  }

  pushTag(res.kind || 'website', 'default');

  if (typeof res.githubStars === 'number' && res.githubStars > 0) {
    pushTag(`★ ${formatCompactStars(res.githubStars)}`, 'star');
  }

  if (res.githubLanguage) {
    pushTag(res.githubLanguage, 'accent');
  }

  if (Array.isArray(res.tags)) {
    for (const tag of res.tags) {
      if (result.length >= 6) break;
      if (!tag) continue;
      const lower = tag.trim().toLowerCase();
      if (lower === 'github-star' || lower === 'website') continue;
      pushTag(tag, 'accent');
    }
  }

  if (result.length < 6 && res.isFreeOrOpenSource) {
    pushTag('Gratis / OS', 'default');
  }

  if (result.length < 6 && Array.isArray(res.usedIn)) {
    for (const proj of res.usedIn) {
      if (result.length >= 6) break;
      if (proj) pushTag(proj, 'default');
    }
  }

  return result.slice(0, 6);
}

export function toNumberedCardItems(
  res: CatalogResource,
  primaryText: string,
  customListText?: string
): string[] {
  const cleanItem = (raw: string) =>
    raw
      .replace(/^\s*(?:\d+[.)]|[-•*])\s*/, '')
      .replace(/\s+/g, ' ')
      .trim();

  if (customListText !== undefined) {
    return customListText
      .split(/\r?\n+/)
      .map(cleanItem)
      .filter(Boolean);
  }

  const items: string[] = [];
  const seen = new Set<string>();
  const pushItem = (raw: string) => {
    const cleaned = cleanItem(raw);
    if (!cleaned) return;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    items.push(cleaned);
  };

  const trimmed = primaryText.trim();
  const explicitLines = trimmed
    .split(/\r?\n+/)
    .map(cleanItem)
    .filter(Boolean);

  if (explicitLines.length >= 2) {
    explicitLines.forEach(pushItem);
    return items;
  }

  if (trimmed) {
    const sentenceSplit = trimmed
      .split(/(?<=[.!?])\s+|\s*[;•|—–]\s*/)
      .map(cleanItem)
      .filter((part) => part.length >= 4);

    if (sentenceSplit.length >= 2) {
      sentenceSplit.forEach(pushItem);
    } else {
      const commaSplit = trimmed
        .split(/,\s+/)
        .map(cleanItem)
        .filter((part) => part.length >= 4);
      if (commaSplit.length >= 2 && commaSplit.length <= 8) {
        commaSplit.forEach(pushItem);
      } else {
        pushItem(trimmed);
      }
    }
  }

  const extras = [res.strengths, res.purpose, res.description].filter(
    (field): field is string => Boolean(field && field.trim())
  );
  for (const extra of extras) {
    if (items.length >= 8) break;
    const extraClean = cleanItem(extra);
    if (
      extraClean &&
      !items.some(
        (existing) =>
          existing.toLowerCase().includes(extraClean.toLowerCase()) ||
          extraClean.toLowerCase().includes(existing.toLowerCase())
      )
    ) {
      pushItem(extraClean);
    }
  }

  return items;
}

export function parseCommandsText(raw: string): CardCommandItem[] {
  return raw
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const sepIdx = line.indexOf('::');
      if (sepIdx > 0) {
        const label = line.slice(0, sepIdx).trim();
        const command = line.slice(sepIdx + 2).trim();
        if (command) return { label, command };
      }
      return { label: '', command: line };
    })
    .filter((item) => Boolean(item.command));
}

export function formatCommandsText(items: CardCommandItem[]): string {
  return items
    .map((item) => (item.label ? `${item.label} :: ${item.command}` : item.command))
    .join('\n');
}

export function buildDefaultChatCommands(res: CatalogResource): CardCommandItem[] {
  const hay = `${res.name} ${res.url} ${res.description} ${(res.tags || []).join(' ')}`.toLowerCase();
  const domain = extractDomain(res.url);
  const isRepo =
    Boolean(res.isGithubStar) ||
    Boolean(res.isBestRepo) ||
    res.kind === 'repo' ||
    res.kind === 'github-star' ||
    res.kind === 'best-repo' ||
    domain === 'github.com';

  const items: CardCommandItem[] = [];

  if (Array.isArray(res.discovery?.commands) && res.discovery.commands.length > 0) {
    for (const cmd of res.discovery.commands) {
      if (cmd?.command) {
        items.push({ label: cmd.label || '', command: cmd.command });
      }
    }
  }

  if (hay.includes('archify')) {
    items.push({
      label: 'Genera un diagramma interattivo in chat',
      command: `Usa /archify per creare il diagramma di architettura di questo progetto`,
    });
  } else if (hay.includes('graphify')) {
    items.push({
      label: 'Interroga la knowledge graph del codice',
      command: `Usa /graphify per analizzare dipendenze e architettura del repo`,
    });
  } else if (hay.includes('auto-animate') || hay.includes('autoanimate')) {
    items.push({
      label: 'Collega il ref alla lista della checklist o alle card task',
      command: `const [listRef] = useAutoAnimate<HTMLDivElement>();`,
    });
  } else if (hay.includes('vela')) {
    items.push({
      label: 'Crea o aggiorna un grafico Vela nel progetto',
      command: `Usa @luxalgo/vela per aggiungere questo grafico con indicatori`,
    });
  } else if (hay.includes('coss')) {
    items.push({
      label: 'Usa componenti e particles di Coss UI',
      command: `Usa i componenti di ${res.name} (${res.url}) per costruire questa UI`,
    });
  } else if (hay.includes('mcp')) {
    items.push({
      label: 'Collega e testa questo server MCP',
      command: `Configura il server MCP ${res.name} (${res.url}) e verifica i tool disponibili`,
    });
  }

  if (isRepo) {
    items.push({
      label: 'Analizza e valuta in chat prima di integrare',
      command: `Analizza ${res.name} (${res.url}) e dimmi pro/contro e come usarlo in ORBIT 777`,
    });
    items.push({
      label: 'Integra nel progetto corrente',
      command: `Integra ${res.name} nel progetto seguendo la sua documentazione`,
    });
  } else {
    items.push({
      label: 'Usa questo website come riferimento in chat',
      command: `Fatti un giro su ${res.url || res.name} e dimmi cosa possiamo applicare su ORBIT 777`,
    });
    items.push({
      label: 'Applica pattern o risorse dal sito',
      command: `Usa ${res.name} (${domain}) come riferimento per questo componente`,
    });
  }

  const seen = new Set<string>();
  return items.filter((item) => {
    const key = item.command.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function buildDefaultPipeline(res: CatalogResource, descText: string): CardPipelineData {
  if (res.discovery?.process && res.discovery?.output) {
    return {
      input: res.description || descText || `Richiesta o contesto verso ${res.name}`,
      process: res.discovery.process,
      output: res.discovery.output,
    };
  }
  const clean = descText.replace(/\s+/g, ' ').trim();
  const sentences = clean
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 10);
  const isRepo =
    Boolean(res.isGithubStar) ||
    Boolean(res.isBestRepo) ||
    extractDomain(res.url) === 'github.com';
  if (sentences.length >= 3) {
    return {
      input: sentences[0],
      process: sentences[1],
      output: sentences[2],
    };
  }
  return {
    input: isRepo
      ? `Prompt, codebase o configurazione verso ${res.name}`
      : `Contesto o richiesta su ${res.name}`,
    process:
      sentences[0] ||
      (res.strengths ? res.strengths : `Logica core e strumenti offerti da ${res.name}`),
    output:
      sentences[1] ||
      (res.strengths && res.strengths !== sentences[0]
        ? res.strengths
        : `Risultato pronto da integrare nel tuo progetto`),
  };
}

export function toDayIsoKey(iso?: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function accentPairForFolder(folderId?: string): [string, string] {
  switch (folderId) {
    case 'resource-discovery':
      return ['#22d3ee', '#a3e635'];
    case 'github-stars':
      return ['#facc15', '#34d399'];
    case 'estetica-ui':
      return ['#a3e635', '#38bdf8'];
    case 'ai-agents-mcp':
      return ['#facc15', '#a855f7'];
    case 'github-repo':
      return ['#34d399', '#22d3ee'];
    case 'organizzazione':
      return ['#fb7185', '#f59e0b'];
    default:
      return ['#60a5fa', '#a3e635'];
  }
}
