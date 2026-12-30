export type TradingSiteStatus = 'IN USO' | 'DA TESTARE' | 'EVOLUTO';

export type ProgressVisualStatus = 'not_started' | 'in_progress' | 'done';

export function normalizeProgressStatus(value: unknown): ProgressVisualStatus | undefined {
  if (value === 'not_started' || value === 'in_progress' || value === 'done') {
    return value;
  }
  return undefined;
}

export interface ResolvedProgressStatus {
  status: ProgressVisualStatus;
  isManual: boolean;
}

function resolveOwnWorkItemsStatus(
  tasks?: TradingChecklistItem[],
  howTos?: TradingSectionHowToItem[],
  workings?: TradingWorkingsConfig
): ProgressVisualStatus {
  const taskList = Array.isArray(tasks) ? tasks : [];
  if (taskList.length > 0) {
    let doneCount = 0;
    let anyStarted = false;
    for (const t of taskList) {
      if (t.done) {
        doneCount += 1;
        anyStarted = true;
      } else if (Array.isArray(t.substeps) && t.substeps.some((sb) => sb.done)) {
        anyStarted = true;
      }
    }
    if (doneCount === taskList.length) return 'done';
    if (anyStarted) return 'in_progress';
    return 'not_started';
  }

  const howToList = Array.isArray(howTos) ? howTos : [];
  const workingsList = getWorkingsItems(workings);
  const trackableDoneFlags: boolean[] = [];
  let anySecondaryStarted = false;

  for (const h of howToList) {
    const steps = Array.isArray(h.steps) ? h.steps : [];
    const isDone = Boolean(h.done) || (steps.length > 0 && steps.every((s) => Boolean(s.done)));
    trackableDoneFlags.push(isDone);
    if (isDone || steps.some((s) => Boolean(s.done))) anySecondaryStarted = true;
  }
  for (const w of workingsList) {
    const sources = Array.isArray(w.sources) ? w.sources : [];
    const isDone = Boolean(w.done) || (sources.length > 0 && sources.every((s) => Boolean(s.done)));
    trackableDoneFlags.push(isDone);
    if (isDone || sources.some((s) => Boolean(s.done))) anySecondaryStarted = true;
  }

  if (trackableDoneFlags.length > 0) {
    if (trackableDoneFlags.every(Boolean)) return 'done';
    if (anySecondaryStarted) return 'in_progress';
  }

  return 'not_started';
}

export function resolveSectionProgressStatus(
  section: TradingSectionItem,
  allSections: TradingSectionItem[] | undefined,
  visited = new Set<string>()
): ResolvedProgressStatus {
  const manual = normalizeProgressStatus(section.progressStatus);
  if (manual) {
    return { status: manual, isManual: true };
  }
  if (visited.has(section.id)) {
    return { status: 'not_started', isManual: false };
  }
  const nextVisited = new Set(visited);
  nextVisited.add(section.id);

  const list = Array.isArray(allSections) ? allSections : [];
  const directChildren = list.filter((s) => s.parentId === section.id);

  if (directChildren.length > 0) {
    const childStatuses = directChildren.map(
      (child) => resolveSectionProgressStatus(child, list, nextVisited).status
    );
    const ownTasks = Array.isArray(section.tasks) ? section.tasks : [];
    const ownTasksAllDone = ownTasks.length === 0 || ownTasks.every((t) => Boolean(t.done));
    const ownTasksAnyStarted = ownTasks.some(
      (t) => Boolean(t.done) || (Array.isArray(t.substeps) && t.substeps.some((sb) => sb.done))
    );

    if (childStatuses.every((st) => st === 'done') && ownTasksAllDone) {
      return { status: 'done', isManual: false };
    }
    if (
      childStatuses.some((st) => st === 'done' || st === 'in_progress') ||
      ownTasksAnyStarted
    ) {
      return { status: 'in_progress', isManual: false };
    }
    return { status: 'not_started', isManual: false };
  }

  return {
    status: resolveOwnWorkItemsStatus(section.tasks, section.howTos, section.workings),
    isManual: false,
  };
}

export function resolveSiteProgressStatus(site: TradingVaultSite): ResolvedProgressStatus {
  const manual = normalizeProgressStatus(site.progressStatus);
  if (manual) {
    return { status: manual, isManual: true };
  }

  const allSections = Array.isArray(site.sections) ? site.sections : [];
  const topFolders = allSections.filter((s) => !s.parentId);
  const generalTasks = Array.isArray(site.generalTasks) ? site.generalTasks : [];

  if (topFolders.length > 0) {
    const folderStatuses = topFolders.map(
      (folder) => resolveSectionProgressStatus(folder, allSections).status
    );
    const generalAllDone = generalTasks.length === 0 || generalTasks.every((t) => Boolean(t.done));
    const generalAnyStarted = generalTasks.some(
      (t) => Boolean(t.done) || (Array.isArray(t.substeps) && t.substeps.some((sb) => sb.done))
    );

    if (folderStatuses.every((st) => st === 'done') && generalAllDone) {
      return { status: 'done', isManual: false };
    }
    if (
      folderStatuses.some((st) => st === 'done' || st === 'in_progress') ||
      generalAnyStarted
    ) {
      return { status: 'in_progress', isManual: false };
    }
    return { status: 'not_started', isManual: false };
  }

  return {
    status: resolveOwnWorkItemsStatus(
      [...generalTasks, ...(site.checklist || [])],
      site.overviewHowTos,
      site.workings
    ),
    isManual: false,
  };
}

export type TradingChainPhase =
  | '01 · Smart Money'
  | '02 · Chart & Voce'
  | '03 · Scanner & Check'
  | '04 · Esecuzione AI';

export interface TradingPromptItem {
  id: string;
  label: string;
  text: string;
}

export interface TradingChecklistItem {
  id: string;
  text: string;
  tag?: string;
  tagColor?: string;
  done: boolean;
  howToId?: string;
  sourceId?: string;
  description?: string;
  notes?: TradingNoteItem[];
  substeps?: TradingChecklistItem[];
  images?: TradingGalleryImage[];
  websites?: TradingCompanionSite[];
}

export type TradingNoteTone = 'default' | 'rose' | 'gold' | 'cyan' | 'accent';

export interface TradingNoteItem {
  id: string;
  text: string;
  dateLabel: string;
  tone?: TradingNoteTone;
  sectionId?: string;
  tag?: string;
  tagColor?: string;
}

export type TradingCompanionKind = 'sito' | 'repo' | 'mcp' | 'skill';

export interface TradingResourceTag {
  name: string;
  color?: string;
}

export interface TradingCompanionSite {
  id: string;
  linkedSiteId?: string;
  name: string;
  url: string;
  badge: string;
  color: string;
  status: TradingSiteStatus;
  kind?: TradingCompanionKind;
  description?: string;
  tag?: string;
  tagColor?: string;
  tags?: TradingResourceTag[];
  done?: boolean;
  /** Additional sections / cards / card-options linked to this same resource (N:1 without duplicating cards) */
  linkedSectionIds?: string[];
}

export interface TradingGalleryImage {
  id: string;
  url: string;
  caption: string;
  kind?: 'result';
  tag?: string;
  tagColor?: string;
  tags?: TradingResourceTag[];
}

export function getResourceTags(item: {
  tag?: string;
  tagColor?: string;
  tags?: TradingResourceTag[];
}): Array<{ name: string; color?: string }> {
  const seen = new Set<string>();
  const out: Array<{ name: string; color?: string }> = [];
  const push = (name?: string, color?: string) => {
    const clean = (name || '').trim();
    if (!clean) return;
    const key = clean.toLocaleLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ name: clean, color });
  };
  if (Array.isArray(item.tags)) {
    for (const t of item.tags) push(t?.name, t?.color);
  }
  push(item.tag, item.tagColor);
  return out;
}

export interface TradingHowToStep {
  id: string;
  text: string;
  command?: string;
  done?: boolean;
  /** Optional section / card / card-option ID when this step is specific to a single linked scope (omit for common steps) */
  sectionId?: string;
}

export interface TradingSectionHowToItem {
  id: string;
  title: string;
  command?: string;
  detail?: string;
  steps?: TradingHowToStep[];
  tag?: string;
  tagColor?: string;
  done?: boolean;
  /** Additional sections / cards / card-options linked to this shared Come usarlo card */
  linkedSectionIds?: string[];
  /** Optional normalized resource key (e.g. github.com/formkit/auto-animate) linking this guide to its repo */
  linkedResourceKey?: string;
}

export interface TradingWorkingsItem {
  id: string;
  title: string;
  detail?: string;
  sources: TradingCompanionSite[];
  tag?: string;
  tagColor?: string;
  done?: boolean;
}

export interface TradingWorkingsConfig {
  summary: string;
  sources: TradingCompanionSite[];
  items?: TradingWorkingsItem[];
}

export function getWorkingsItems(workings?: TradingWorkingsConfig): TradingWorkingsItem[] {
  if (!workings) return [];
  if (Array.isArray(workings.items) && workings.items.length > 0) {
    return workings.items;
  }
  const summary = (workings.summary || '').trim();
  const sources = Array.isArray(workings.sources) ? workings.sources : [];
  if (!summary && sources.length === 0) return [];
  return [
    {
      id: 'workings-legacy-1',
      title: summary || 'Funzionamento principale',
      sources,
    },
  ];
}

export const FUNZIONAMENTO_TAG_NAME = 'Funzionamento';
export const FUNZIONAMENTO_TAG_COLOR = '#34d399';

export function isTaskFromWorkings(task: Pick<TradingChecklistItem, 'sourceId'>): boolean {
  return Boolean(task.sourceId && task.sourceId.trim());
}

export function resolveTaskWorkingsOrigin(
  task: Pick<TradingChecklistItem, 'sourceId'>,
  sectionWorkings?: TradingWorkingsConfig,
  siteWorkings?: TradingWorkingsConfig,
  allSections?: TradingSectionItem[]
): { item?: TradingWorkingsItem; source?: TradingCompanionSite } | null {
  const sid = task.sourceId?.trim();
  if (!sid) return null;

  const configs: Array<TradingWorkingsConfig | undefined> = [
    sectionWorkings,
    siteWorkings,
    ...(allSections || []).map((s) => s.workings),
  ];

  for (const cfg of configs) {
    if (!cfg) continue;
    for (const item of getWorkingsItems(cfg)) {
      if (item.id === sid) return { item };
      const matchedSource = (item.sources || []).find((src) => src.id === sid);
      if (matchedSource) return { item, source: matchedSource };
    }
    const legacySource = (cfg.sources || []).find((src) => src.id === sid);
    if (legacySource) return { source: legacySource };
  }

  return {};
}

export function collectWorkingsSources(workings?: TradingWorkingsConfig): TradingCompanionSite[] {
  if (!workings) return [];
  const items = getWorkingsItems(workings);
  const out: TradingCompanionSite[] = [];
  const seen = new Set<string>();
  const push = (src: TradingCompanionSite) => {
    const key = src.linkedSiteId || (src.url || src.id || src.name).trim().toLowerCase().replace(/\/+$/, '');
    if (!key || seen.has(key)) return;
    seen.add(key);
    out.push(src);
  };
  for (const item of items) {
    for (const src of item.sources || []) push(src);
  }
  for (const src of workings.sources || []) push(src);
  return out;
}

export interface TradingSectionItem {
  id: string;
  coverImageUrl?: string;
  coverSourceUrl?: string;
  parentId?: string;
  title: string;
  description?: string;
  color: string;
  progressStatus?: ProgressVisualStatus;
  dashboardPinned?: boolean;
  dashboardPinOrder?: number;
  cardCount?: number;
  cardSlot?: number;
  workings?: TradingWorkingsConfig;
  tasks: TradingChecklistItem[];
  howTos?: TradingSectionHowToItem[];
  images?: TradingGalleryImage[];
  websites?: TradingCompanionSite[];
}

export function normalizeCardCount(value: unknown): number | undefined {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return undefined;
  const rounded = Math.floor(num);
  if (rounded < 1) return undefined;
  return Math.min(24, rounded);
}

export function normalizeCardSlot(value: unknown, maxCount?: number): number | undefined {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return undefined;
  const rounded = Math.floor(num);
  if (rounded < 1) return undefined;
  if (maxCount && rounded > maxCount) return undefined;
  return Math.min(24, rounded);
}

/**
 * Ensures every sibling group (Sezioni, Card, Card/Option) is always ordered
 * numerically by assigned `cardSlot` (1, 2, 3, ...), followed by any unslotted
 * siblings in their original relative order.
 */
export function normalizeSectionsOrderBySlot(
  sections: TradingSectionItem[] | undefined
): TradingSectionItem[] {
  if (!Array.isArray(sections) || sections.length <= 1) {
    return Array.isArray(sections) ? sections : [];
  }
  const indicesByParent = new Map<string, number[]>();
  sections.forEach((sec, idx) => {
    const key = sec.parentId || '__root__';
    const list = indicesByParent.get(key);
    if (list) list.push(idx);
    else indicesByParent.set(key, [idx]);
  });

  const out = [...sections];
  for (const indices of indicesByParent.values()) {
    if (indices.length <= 1) continue;
    const hasAnySlot = indices.some(
      (idx) => typeof sections[idx].cardSlot === 'number' && sections[idx].cardSlot! > 0
    );
    if (!hasAnySlot) continue;

    const sorted = indices
      .map((idx, pos) => ({ item: sections[idx], pos }))
      .sort((a, b) => {
        const slotA =
          typeof a.item.cardSlot === 'number' && a.item.cardSlot > 0
            ? a.item.cardSlot
            : Number.POSITIVE_INFINITY;
        const slotB =
          typeof b.item.cardSlot === 'number' && b.item.cardSlot > 0
            ? b.item.cardSlot
            : Number.POSITIVE_INFINITY;
        if (slotA !== slotB) return slotA - slotB;
        return a.pos - b.pos;
      })
      .map((entry) => entry.item);

    indices.forEach((targetIdx, sortedPos) => {
      out[targetIdx] = sorted[sortedPos];
    });
  }
  return out;
}

export function normalizeSitesSectionOrder(sites: TradingVaultSite[]): TradingVaultSite[] {
  return sites.map((site) => {
    if (!Array.isArray(site.sections) || site.sections.length <= 1) return site;
    const nextSections = normalizeSectionsOrderBySlot(site.sections);
    const unchanged = nextSections.every((sec, i) => sec === site.sections[i]);
    return unchanged ? site : { ...site, sections: nextSections };
  });
}

export interface CardSlotEntry {
  slot: number;
  section?: TradingSectionItem;
}

export function getCardSlotsForParent(
  sections: TradingSectionItem[] | undefined,
  parentId: string | null,
  cardCount?: number
): CardSlotEntry[] {
  const count = normalizeCardCount(cardCount);
  if (!count) return [];
  const siblings = (sections || []).filter((sec) =>
    parentId ? sec.parentId === parentId : !sec.parentId
  );
  const bySlot = new Map<number, TradingSectionItem>();
  for (const sib of siblings) {
    if (sib.cardSlot && sib.cardSlot >= 1 && sib.cardSlot <= count && !bySlot.has(sib.cardSlot)) {
      bySlot.set(sib.cardSlot, sib);
    }
  }
  return Array.from({ length: count }, (_, idx) => ({
    slot: idx + 1,
    section: bySlot.get(idx + 1),
  }));
}

/**
 * Folder depth inside a Website / Project:
 * - 0 = Sezione (direct child of Website/Project, !parentId)
 * - 1 = Card (child of a Sezione)
 * - 2 = Card/Option (child of a Card)
 */
export function getSectionDepth(
  section: Pick<TradingSectionItem, 'id' | 'parentId'> | undefined | null,
  sections: TradingSectionItem[] | undefined
): number {
  if (!section?.parentId || !sections?.length) return 0;
  const byId = new Map(sections.map((s) => [s.id, s]));
  const seen = new Set<string>([section.id]);
  let depth = 0;
  let parentId: string | undefined = section.parentId;
  while (parentId && !seen.has(parentId) && depth < 4) {
    seen.add(parentId);
    const parent = byId.get(parentId);
    if (!parent) break;
    depth += 1;
    parentId = parent.parentId;
  }
  return depth;
}

export function getSectionAncestors(
  section: Pick<TradingSectionItem, 'id' | 'parentId'> | undefined | null,
  sections: TradingSectionItem[] | undefined
): TradingSectionItem[] {
  if (!section?.parentId || !sections?.length) return [];
  const byId = new Map(sections.map((s) => [s.id, s]));
  const seen = new Set<string>([section.id]);
  const chain: TradingSectionItem[] = [];
  let parentId: string | undefined = section.parentId;
  while (parentId && !seen.has(parentId)) {
    seen.add(parentId);
    const parent = byId.get(parentId);
    if (!parent) break;
    chain.unshift(parent);
    parentId = parent.parentId;
  }
  return chain;
}

export function getDescendantSections(
  sectionId: string,
  sections: TradingSectionItem[] | undefined
): TradingSectionItem[] {
  if (!sections?.length) return [];
  const out: TradingSectionItem[] = [];
  const seen = new Set<string>([sectionId]);
  const queue: string[] = [sectionId];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const s of sections) {
      if (s.parentId === curr && !seen.has(s.id)) {
        seen.add(s.id);
        out.push(s);
        queue.push(s.id);
      }
    }
  }
  return out;
}

export function getSectionLevelLabel(depth: number): 'Sezione' | 'Card' | 'Card/Option' {
  if (depth <= 0) return 'Sezione';
  if (depth === 1) return 'Card';
  return 'Card/Option';
}

export function getChildLevelLabel(parentDepth: number): 'Sezione' | 'Card' | 'Card/Option' {
  if (parentDepth < 0) return 'Sezione';
  if (parentDepth === 0) return 'Card';
  return 'Card/Option';
}

export type TradingAiRuleStatus = 'manual' | 'allowed' | 'blocked';

export interface TradingAiRuleItem {
  id: string;
  title: string;
  status: TradingAiRuleStatus;
  badgeText: string;
  detail: string;
}

export interface TradingAiCommandItem {
  id: string;
  title: string;
  toolName: string;
  costLabel: string;
  isFree?: boolean;
  detail: string;
  promptTemplate?: string;
}

export interface TradingAiBridgeProfile {
  connectedTo: string;
  statusBadges: string[];
  rulesHeading?: string;
  rules: TradingAiRuleItem[];
  commandsHeading?: string;
  commands: TradingAiCommandItem[];
}

export type TradingVaultEntryType = 'website' | 'project';

export type BuilderCardId = 'covers' | 'usato-per' | 'howto' | 'funzionamento' | 'tasks' | 'resources' | 'notes' | 'ai-mcp';
export type BuilderCardWidth = 1 | 1.5 | 2 | 2.5 | 3 | 4;
export type BuilderGridPreset = '1x1' | '2x2' | '3x1' | '3x2' | '4x4';
export type BuilderListOrientation = 'vertical' | 'horizontal';
export interface OverviewBuilderLayout {
  preset: BuilderGridPreset;
  cards: BuilderCardId[];
  hidden: BuilderCardId[];
  wide: BuilderCardId[];
  widths?: Partial<Record<BuilderCardId, BuilderCardWidth>>;
  listLayout?: Partial<Record<BuilderCardId, BuilderListOrientation>>;
  resourceOpen?: Partial<Record<'repo' | 'website' | 'images', boolean>>;
  coversInnerSize?: BuilderCardWidth;
  coversParentSize?: BuilderCardWidth;
  flowVersion?: number;
}
export const BUILDER_CARDS: { id: BuilderCardId; label: string }[] = [
  { id: 'covers', label: 'Copertine & Card' },
  { id: 'usato-per', label: 'Usato Per' },
  { id: 'howto', label: 'Comandi Pronti' },
  { id: 'funzionamento', label: 'Funzionamento' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'resources', label: 'Risorse' },
  { id: 'notes', label: 'Note e promemoria' },
  { id: 'ai-mcp', label: 'AI / MCP' },
];
export const DEFAULT_BUILDER_LAYOUT: OverviewBuilderLayout = {
  preset: '1x1',
  cards: ['covers', 'usato-per', 'howto', 'funzionamento', 'tasks', 'resources', 'notes', 'ai-mcp'],
  hidden: ['ai-mcp'],
  wide: [],
  widths: { covers: 4, 'usato-per': 2, howto: 2, funzionamento: 2, tasks: 2, resources: 4, notes: 4 },
  coversInnerSize: 2,
  coversParentSize: 2,
  flowVersion: 2,
};
export const DEFAULT_PROJECT_FOLDER_BUILDER_LAYOUT: OverviewBuilderLayout = {
  preset: '1x1',
  cards: ['covers', 'usato-per', 'howto', 'funzionamento', 'tasks', 'resources', 'notes', 'ai-mcp'],
  hidden: ['ai-mcp'],
  wide: [],
  widths: { covers: 4, 'usato-per': 2, howto: 2, funzionamento: 2, tasks: 2, resources: 4, notes: 4 },
  resourceOpen: { repo: false, website: false, images: false },
  coversInnerSize: 2,
  coversParentSize: 2,
  flowVersion: 2,
};
export function builderCardWidth(layout: OverviewBuilderLayout, id: BuilderCardId): BuilderCardWidth {
  const width = layout.widths?.[id];
  if (width === 1 || width === 1.5 || width === 2 || width === 2.5 || width === 3 || width === 4) return width;
  if (layout.wide.includes(id)) return 4;
  return ({ '1x1': 4, '2x2': 2, '3x1': 1, '3x2': 1, '4x4': 1 } as const)[layout.preset];
}
export function builderCardSpan(layout: OverviewBuilderLayout, id: BuilderCardId): number {
  const width = layout.widths?.[id];
  if (width === 1) return 6;
  if (width === 1.5) return 9;
  if (width === 2) return 12;
  if (width === 2.5) return 15;
  if (width === 3) return 18;
  if (width === 4 || layout.wide.includes(id)) return 24;
  return ({ '1x1': 24, '2x2': 12, '3x1': 8, '3x2': 8, '4x4': 6 } as const)[layout.preset];
}
export function builderCardSupportsHorizontal(id: BuilderCardId): boolean {
  return id === 'usato-per' || id === 'howto' || id === 'funzionamento' || id === 'tasks' || id === 'notes';
}
export function builderCardMinHorizontalWidth(id: BuilderCardId): BuilderCardWidth {
  if (id === 'usato-per' || id === 'howto' || id === 'funzionamento') return 2;
  if (id === 'tasks' || id === 'notes') return 3;
  return 4;
}
export function builderCardMaxHorizontalCols(id: BuilderCardId, width: BuilderCardWidth): number {
  if (id === 'usato-per' || id === 'howto' || id === 'funzionamento') {
    if (width >= 4) return 4;
    if (width >= 3) return 3;
    if (width >= 2) return 2;
    return 1;
  }
  if (id === 'tasks' || id === 'notes') {
    if (width >= 3) return 2;
    return 1;
  }
  return 1;
}
export function builderCardHorizontalCols(layout: OverviewBuilderLayout, id: BuilderCardId): number {
  if (!builderCardSupportsHorizontal(id)) return 1;
  if (layout.listLayout?.[id] !== 'horizontal') return 1;
  return builderCardMaxHorizontalCols(id, builderCardWidth(layout, id));
}
export function builderResourceOpen(layout: OverviewBuilderLayout, scope: 'overview' | 'folder') {
  return {
    repo: layout.resourceOpen?.repo ?? (scope === 'folder'),
    website: layout.resourceOpen?.website ?? (scope === 'folder'),
    images: layout.resourceOpen?.images ?? false,
  };
}
export function normalizeBuilderLayout(value?: Partial<OverviewBuilderLayout>): OverviewBuilderLayout {
  const ids = BUILDER_CARDS.map((card) => card.id);
  const allowed = (list: unknown): BuilderCardId[] => Array.isArray(list) ? list.filter((id): id is BuilderCardId => ids.includes(id)) : [];
  const presets: BuilderGridPreset[] = ['1x1', '2x2', '3x1', '3x2', '4x4'];
  const resourceOpen = Object.fromEntries((['repo', 'website', 'images'] as const)
    .filter((key) => typeof value?.resourceOpen?.[key] === 'boolean')
    .map((key) => [key, value!.resourceOpen![key]])) as OverviewBuilderLayout['resourceOpen'];
  const listLayout = Object.fromEntries(ids
    .filter((id) => builderCardSupportsHorizontal(id) && (value?.listLayout?.[id] === 'vertical' || value?.listLayout?.[id] === 'horizontal'))
    .map((id) => [id, value!.listLayout![id]])) as OverviewBuilderLayout['listLayout'];
  const validWidths: readonly BuilderCardWidth[] = [1, 1.5, 2, 2.5, 3, 4];
  const coversInnerSize = validWidths.includes(value?.coversInnerSize as BuilderCardWidth)
    ? value!.coversInnerSize
    : 2;
  const coversParentSize = validWidths.includes(value?.coversParentSize as BuilderCardWidth)
    ? value!.coversParentSize
    : 2;
  const isV2 = value?.flowVersion === 2 && allowed(value?.cards).includes('funzionamento');
  if (!value || !isV2) {
    const legacyHidden = value
      ? allowed(value.hidden).filter((id) => id !== 'funzionamento')
      : [...DEFAULT_BUILDER_LAYOUT.hidden];
    if (value?.cards && !allowed(value.cards).includes('ai-mcp') && !legacyHidden.includes('ai-mcp')) {
      legacyHidden.push('ai-mcp');
    }
    return {
      preset: '1x1',
      cards: [...DEFAULT_BUILDER_LAYOUT.cards],
      hidden: legacyHidden,
      wide: [],
      widths: { ...DEFAULT_BUILDER_LAYOUT.widths },
      listLayout,
      resourceOpen,
      coversInnerSize,
      coversParentSize,
      flowVersion: 2,
    };
  }
  return {
    preset: presets.includes(value.preset as BuilderGridPreset) ? value.preset! : '1x1',
    cards: [...new Set([...allowed(value.cards), ...DEFAULT_BUILDER_LAYOUT.cards])],
    hidden: value.cards && !allowed(value.cards).includes('ai-mcp')
      ? [...allowed(value.hidden), 'ai-mcp'] : allowed(value.hidden),
    wide: allowed(value.wide),
    widths: Object.fromEntries(ids.filter((id) => [1, 1.5, 2, 2.5, 3, 4].includes(value.widths?.[id] as number)).map((id) => [id, value.widths![id]])) as OverviewBuilderLayout['widths'],
    listLayout,
    resourceOpen,
    coversInnerSize,
    coversParentSize,
    flowVersion: 2,
  };
}

export interface TradingVaultSite {
  id: string;
  entryType?: TradingVaultEntryType;
  name: string;
  short: string;
  badge: string;
  url: string;
  color: string;
  status: TradingSiteStatus;
  progressStatus?: ProgressVisualStatus;
  dashboardPinned?: boolean;
  dashboardPinOrder?: number;
  phase: TradingChainPhase;
  folder: string;
  subfolder: string;
  tags: string[];
  howShort: string;
  howBullets: string[];
  ourPlaybook: string;
  ourRule: string;
  prompts: TradingPromptItem[];
  checklist: TradingChecklistItem[];
  sections: TradingSectionItem[];
  cardCount?: number;
  builderLayouts?: Record<string, OverviewBuilderLayout>;
  overviewHowTos?: TradingSectionHowToItem[];
  overviewHowToTasks?: TradingChecklistItem[];
  generalTasks?: TradingChecklistItem[];
  taskTags?: { name: string; color: string }[];
  aiBridge?: TradingAiBridgeProfile | null;
  notes: TradingNoteItem[];
  companions: TradingCompanionSite[];
  gallery: TradingGalleryImage[];
  resourceDisplay?: Record<string, { starred?: boolean; hidden?: boolean }>;
  resourceItemSizes?: Record<string, Partial<Record<'repo' | 'website' | 'images', number>>>;
  flowIn: string;
  flowOut: string;
  workings?: TradingWorkingsConfig;
  coverImageUrl?: string;
  coverSourceUrl?: string;
  screenshotUrl?: string;
  updatedAt?: string;
}

export const TRADING_VAULT_STORAGE_KEY = 'orbit777_trading_vault_v1';
export const TRADING_VAULT_CUSTOM_FOLDERS_KEY = 'orbit777_trading_vault_folders_v1';
export const TRADING_VAULT_CUSTOM_SUBFOLDERS_KEY = 'orbit777_trading_vault_subfolders_v1';

export const TRADING_CHAIN_PHASES: TradingChainPhase[] = [
  '01 · Smart Money',
  '02 · Chart & Voce',
  '03 · Scanner & Check',
  '04 · Esecuzione AI',
];

export const TRADING_COLOR_SWATCHES: string[] = [
  '#A3FF12',
  '#38BDF8',
  '#34D399',
  '#FACC15',
  '#FB923C',
  '#C084FC',
  '#FB7185',
];

export const DEFAULT_TRADING_FOLDERS: string[] = [
  'AI TRADING AGENTS & ESECUZIONE',
  'TRADINGVIEW AI & VOICE COPILOTS',
];

export function createDefaultAiBridge(siteName: string): TradingAiBridgeProfile {
  const clean = (siteName || 'Sito').trim();
  return {
    connectedTo: `Antigravity × ${clean} MCP`,
    statusBadges: ['AI / MCP'],
    rulesHeading: 'Regole & Permessi operativi',
    rules: [],
    commandsHeading: 'Cosa posso fare ora',
    commands: [],
  };
}

export const COINGPT_DEFAULT_AI_BRIDGE: TradingAiBridgeProfile = {
  connectedTo: 'Antigravity × CoinGPT MCP',
  statusBadges: [
    'Piano Discover',
    'BloFin collegato',
    'Trade from your AI: Attivo',
    '5 azioni/giorno · reset 00:00 UTC',
  ],
  rulesHeading: 'Puoi aprire o chiudere trade?',
  rules: [
    {
      id: 'cg-rule-open',
      title: 'Aprire trade',
      status: 'manual',
      badgeText: 'Solo con conferma manuale',
      detail:
        'Non piazza ordini in autonomia. Con draft_trade prepara la bozza del trade (asset, long/short, entry, stop loss, take profit) e genera la scheda/link di CoinGPT per il tuo exchange BloFin (rischio 1–5% del saldo, 2% di default): verifichi leva e liquidazione e confermi tu l’invio. BloFin è già collegato e "Trade from your AI" risulta attivo.',
    },
    {
      id: 'cg-rule-close',
      title: 'Chiudere o modificare trade',
      status: 'blocked',
      badgeText: 'NO via MCP',
      detail:
        'L’integrazione MCP di CoinGPT non espone strumenti per chiudere posizioni o modificare/cancellare ordini. Può solo leggere le posizioni aperte; per chiuderle devi farlo direttamente da CoinGPT o da BloFin.',
    },
  ],
  commandsHeading: 'Cosa posso fare ora',
  commands: [
    {
      id: 'cg-cmd-setup',
      title: 'Setup su un asset',
      toolName: 'get_setup',
      costLabel: '1 azione',
      isFree: false,
      detail:
        'Genera un setup completo del Trade Agent (direzione, entry, stop loss, take profit, R/R, livelli chiave e analisi) su crypto, azioni USA, ETF, oro, petrolio o FX (sul piano Discover: timeframe 1h e superiori).',
      promptTemplate:
        'Usa CoinGPT (get_setup) e dammi un setup completo su BTC 4h con direzione, entry, stop loss, take profit, R/R e livelli chiave.',
    },
    {
      id: 'cg-cmd-scan',
      title: 'Scanner di mercato',
      toolName: 'scan_setups',
      costLabel: '1 azione',
      isFree: false,
      detail:
        'Trova le crypto (o titoli S&P 500) con i segnali più forti in questo momento.',
      promptTemplate:
        'Usa CoinGPT (scan_setups) e trova le crypto con i segnali più forti in questo momento.',
    },
    {
      id: 'cg-cmd-draft',
      title: 'Bozza d’ordine',
      toolName: 'draft_trade',
      costLabel: 'Gratuito',
      isFree: true,
      detail:
        'Prepara la scheda/link di conferma per eseguire un setup su BloFin (scegli rischio 1–5%, default 2%).',
      promptTemplate:
        'Usa CoinGPT (draft_trade) per preparare la scheda/link di conferma su BloFin per questo setup con rischio 2%.',
    },
    {
      id: 'cg-cmd-pos',
      title: 'Posizioni aperte',
      toolName: 'list_positions',
      costLabel: 'Gratuito',
      isFree: true,
      detail:
        'Controlla le posizioni attive su BloFin con entry, stop, target, PnL e liquidazione.',
      promptTemplate:
        'Usa CoinGPT (list_positions) e controlla le mie posizioni aperte su BloFin con entry, stop, target, PnL e liquidazione.',
    },
    {
      id: 'cg-cmd-strat',
      title: 'Strategie AI',
      toolName: 'list_strategies',
      costLabel: 'Gratuito',
      isFree: true,
      detail:
        'Consulta le strategie pubbliche dello Strategy Hub con rischio, asset e backtest storici.',
      promptTemplate:
        'Usa CoinGPT (list_strategies) e mostrami le strategie pubbliche dello Strategy Hub con rischio, asset e backtest storici.',
    },
    {
      id: 'cg-cmd-status',
      title: 'Stato account',
      toolName: 'get_account_status',
      costLabel: 'Gratuito',
      isFree: true,
      detail:
        'Controlla piano Discover, BloFin collegato, trading da AI attivo e azioni rimaste oggi (5/5 · reset alle 00:00 UTC).',
      promptTemplate:
        'Usa CoinGPT (get_account_status) e dimmi lo stato del mio account, BloFin e quante azioni mi restano oggi.',
    },
  ],
};

export const DEFAULT_TRADING_VAULT_SITES: TradingVaultSite[] = [
  {
    id: 'traderspy',
    name: 'TraderSpy Agent',
    short: 'TraderSpy',
    badge: 'TS',
    url: 'https://traderspy.app/login?returnTo=%2Fagent',
    color: '#38BDF8',
    status: 'IN USO',
    phase: '01 · Smart Money',
    folder: 'AI TRADING AGENTS & ESECUZIONE',
    subfolder: 'Smart Money & Segnali Futures',
    tags: ['Smart Money', 'Futures', 'MCP', 'Alert'],
    howShort:
      'Agente crypto futures che legge il posizionamento dei top trader sugli exchange e trasforma testo in alert backtestati.',
    howBullets: [
      'Mostra accumulo/distribuzione Smart Money multi-exchange in tempo reale.',
      'Brief automatici schedulati + connettore MCP per portarlo in Claude/Orbit.',
    ],
    ourPlaybook:
      'Primo check del mattino: lo usiamo come filtro direzionale per capire dove si posizionano le balene prima ancora di aprire i grafici.',
    ourRule:
      'Mai entrare a mercato solo per seguire un wallet o un top trader senza conferma strutturale sul grafico.',
    prompts: [
      {
        id: 'ts-p1',
        label: 'P1 · Morning Brief',
        text: 'Dammi le 3 coin futures con maggiore accumulo Smart Money nelle ultime 12h e funding ancora neutro.',
      },
      {
        id: 'ts-p2',
        label: 'P2 · Alert Backtest',
        text: 'Crea e backtesta su 90 giorni un alert su ETH quando lo Smart Money aumenta long >15% su pullback.',
      },
    ],
    checklist: [
      { id: 'ts-c1', text: 'Apri il brief mattutino su BTC, ETH e top 5 altcoin', done: true },
      { id: 'ts-c2', text: 'Confronta posizionamento Smart Money vs retail crowding', done: true },
      { id: 'ts-c3', text: 'Crea alert testuale backtestato se c’è divergenza forte', done: false },
    ],
    sections: [
      {
        id: 'ts-sec-1',
        title: 'MORNING SCAN SMART MONEY',
        description: 'Routine mattutina per filtrare 2–3 coin con accumulo top trader.',
        color: '#38BDF8',
        tasks: [
          {
            id: 'ts-c1',
            text: 'Apri il brief mattutino su BTC, ETH e top 5 altcoin',
            done: true,
            substeps: [],
            images: [],
            websites: [],
          },
          {
            id: 'ts-c2',
            text: 'Confronta posizionamento Smart Money vs retail crowding',
            done: true,
            substeps: [],
            images: [],
            websites: [],
          },
          {
            id: 'ts-c3',
            text: 'Crea alert testuale backtestato se c’è divergenza forte',
            done: false,
            substeps: [],
            images: [],
            websites: [],
          },
        ],
        images: [],
        websites: [],
      },
    ],
    notes: [
      {
        id: 'ts-n1',
        dateLabel: 'Oggi',
        text: 'Controllare sempre se il funding è ancora neutro prima di seguire il bias Smart Money.',
      },
    ],
    companions: [
      {
        id: 'ts-comp-1',
        linkedSiteId: 'tradepilot',
        name: 'TradePilot · Voice AI',
        url: 'https://tradepilot.co.in/blog/talk-to-your-tradingview-chart-voice-ai-2026',
        badge: 'TP',
        color: '#FB923C',
        status: 'DA TESTARE',
      },
      {
        id: 'ts-comp-2',
        linkedSiteId: 'liquid',
        name: 'Liquid · Co-Invest Agents',
        url: 'https://www.liquid.trade/coinvest-agents',
        badge: 'LQ',
        color: '#34D399',
        status: 'IN USO',
      },
    ],
    gallery: [],
    flowIn: 'Apertura giornata / Watchlist',
    flowOut: '2–3 coin con bias direzionale',
  },
  {
    id: 'coingpt',
    name: 'CoinGPT Bot · Agent',
    short: 'CoinGPT',
    badge: 'CG',
    url: 'https://app.coingpt.bot/agent',
    color: '#FACC15',
    status: 'DA TESTARE',
    phase: '03 · Scanner & Check',
    folder: 'AI TRADING AGENTS & ESECUZIONE',
    subfolder: 'Scanner & Strategy Bot',
    tags: ['Scanner', 'Backtest', 'API Non-Custodial'],
    howShort:
      'Agente crypto + scanner real-time breakout/RSI + strategy backtester non-custodial con workflow "Draft → Review → Execute".',
    howBullets: [
      'Scansiona crypto in tempo reale su breakout, momentum ed estremi RSI.',
      'Non-custodial: si collega al tuo exchange tramite API key senza depositare fondi.',
    ],
    ourPlaybook:
      'Il nostro "secondo cervello" per scovare altcoin in breakout e fare un sanity-check critico sui livelli SL/TP prima di rischiare capitale.',
    ourRule:
      'Se colleghi API Key del tuo exchange: DISABILITA sempre i prelievi (solo Read + Trade). Mai pilota automatico cieco.',
    prompts: [
      {
        id: 'cg-p1',
        label: 'P1 · Scan Breakout',
        text: 'Scansiona top 50 crypto su 1H/4H: trova breakout con RSI 55-70 e proponi bozza entry, SL e TP.',
      },
      {
        id: 'cg-p2',
        label: 'P2 · Second Opinion',
        text: 'Critica il mio setup SHORT su SOL a 188 con SL 192: che rischi tecnici vedi su 4H e Daily?',
      },
    ],
    checklist: [
      { id: 'cg-c1', text: 'Lancia scanner breakout + volume su top 50', done: true },
      { id: 'cg-c2', text: 'Chiedi bozza setup con SL/TP e R:R minimo 1:2.5', done: false },
      { id: 'cg-c3', text: 'Verifica backtest nello Strategy Hub prima di usarlo live', done: false },
    ],
    sections: [
      {
        id: 'cg-sec-1',
        title: 'SCANNER & BACKTEST',
        description: 'Ricerca breakout e validazione setup prima dell’esecuzione.',
        color: '#FACC15',
        tasks: [
          {
            id: 'cg-c1',
            text: 'Lancia scanner breakout + volume su top 50',
            done: true,
            substeps: [],
            images: [],
            websites: [],
          },
          {
            id: 'cg-c2',
            text: 'Chiedi bozza setup con SL/TP e R:R minimo 1:2.5',
            done: false,
            substeps: [],
            images: [],
            websites: [],
          },
          {
            id: 'cg-c3',
            text: 'Verifica backtest nello Strategy Hub prima di usarlo live',
            done: false,
            substeps: [],
            images: [],
            websites: [],
          },
        ],
        images: [],
        websites: [],
      },
    ],
    notes: [
      {
        id: 'cg-n1',
        dateLabel: 'Oggi',
        text: 'Ottimo per fare second-opinion sui livelli prima di inviare la Confirmation Card su Liquid.',
      },
    ],
    companions: [
      {
        id: 'cg-comp-1',
        linkedSiteId: 'liquid',
        name: 'Liquid · Co-Invest Agents',
        url: 'https://www.liquid.trade/coinvest-agents',
        badge: 'LQ',
        color: '#34D399',
        status: 'IN USO',
      },
    ],
    gallery: [],
    flowIn: 'Idea di trade o caccia breakout',
    flowOut: 'Setup validato e stress-testato',
  },
  {
    id: 'liquid',
    name: 'Liquid · Co-Invest Agents',
    short: 'Liquid',
    badge: 'LQ',
    url: 'https://www.liquid.trade/coinvest-agents',
    color: '#34D399',
    status: 'IN USO',
    phase: '04 · Esecuzione AI',
    folder: 'AI TRADING AGENTS & ESECUZIONE',
    subfolder: 'Esecuzione & Co-Invest',
    tags: ['Multi-Asset', 'MCP', 'Confirmation Cards'],
    howShort:
      'Piattaforma non-custodial multi-asset dove prepari ordini reali via chat AI/MCP, sempre protetti da Confirmation Card manuale.',
    howBullets: [
      'Copre crypto perp, azioni, materie prime, FX e prediction markets.',
      'Routine schedulate + blocco sicurezza: l’AI non esegue mai senza la tua conferma.',
    ],
    ourPlaybook:
      'Il nostro ultimo miglio: quando il setup è già validato, chiediamo a Liquid di calcolare la size esatta col rischio 1% e generare la Confirmation Card.',
    ourRule:
      'Fissa sempre leva e rischio massimo nelle regole dell’agente. Disattiva routine durante news CPI/FOMC.',
    prompts: [
      {
        id: 'lq-p1',
        label: 'P1 · Card Ordine',
        text: 'Controlla funding e OI su BTC-PERP e prepara Confirmation Card LONG da 95.400, SL 94.600, rischio max 1%.',
      },
      {
        id: 'lq-p2',
        label: 'P2 · Routine 4H',
        text: 'Monitora ogni 4h se SOL rompe 185 con funding <0.02% e inviami alert con proposta di ingresso.',
      },
    ],
    checklist: [
      { id: 'lq-c1', text: 'Invia ticker + livello di invalidazione (SL) all’agente', done: true },
      { id: 'lq-c2', text: 'Controlla funding rate e liquidità prima della size', done: true },
      { id: 'lq-c3', text: 'Approva Confirmation Card solo con rischio max 1%', done: false },
    ],
    sections: [
      {
        id: 'lq-sec-1',
        title: 'ESECUZIONE CONFIRMATION CARD',
        description: 'Calcolo size con rischio 1% e conferma manuale.',
        color: '#34D399',
        tasks: [
          {
            id: 'lq-c1',
            text: 'Invia ticker + livello di invalidazione (SL) all’agente',
            done: true,
            substeps: [],
            images: [],
            websites: [],
          },
          {
            id: 'lq-c2',
            text: 'Controlla funding rate e liquidità prima della size',
            done: true,
            substeps: [],
            images: [],
            websites: [],
          },
          {
            id: 'lq-c3',
            text: 'Approva Confirmation Card solo con rischio max 1%',
            done: false,
            substeps: [],
            images: [],
            websites: [],
          },
        ],
        images: [],
        websites: [],
      },
    ],
    notes: [
      {
        id: 'lq-n1',
        dateLabel: 'Oggi',
        text: 'Funziona benissimo se gli incollo prima i livelli presi da TradingView.',
      },
      {
        id: 'lq-n2',
        dateLabel: 'Ieri',
        text: 'Testare la routine 4H su SOL con alert quando funding scende sotto 0.02%.',
      },
    ],
    companions: [
      {
        id: 'lq-comp-1',
        linkedSiteId: 'traderspy',
        name: 'TraderSpy Agent',
        url: 'https://traderspy.app/login?returnTo=%2Fagent',
        badge: 'TS',
        color: '#38BDF8',
        status: 'IN USO',
      },
      {
        id: 'lq-comp-2',
        linkedSiteId: 'tvremix',
        name: 'TV Remix → TV AI Copilot',
        url: 'https://tvremix.xyz',
        badge: 'TVR',
        color: '#C084FC',
        status: 'EVOLUTO',
      },
    ],
    gallery: [],
    flowIn: 'Setup confermato + SL definito',
    flowOut: 'Ordine eseguito con rischio 1%',
  },
  {
    id: 'tradepilot',
    name: 'TradePilot · Voice AI',
    short: 'TradePilot',
    badge: 'TP',
    url: 'https://tradepilot.co.in/blog/talk-to-your-tradingview-chart-voice-ai-2026',
    color: '#FB923C',
    status: 'DA TESTARE',
    phase: '02 · Chart & Voce',
    folder: 'TRADINGVIEW AI & VOICE COPILOTS',
    subfolder: 'Parla col Grafico & Pine Script',
    tags: ['Voice AI', 'TradingView', 'Pine Script'],
    howShort:
      'Copilota AI vocale e testuale dentro TradingView: parli al grafico per leggere struttura, tracciare livelli e generare Pine Script.',
    howBullets: [
      'Disegna supporti, resistenze, Fibonacci e imposta alert con comandi vocali.',
      'Genera indicatori e strategie Pine Script custom direttamente dai tuoi prompt.',
    ],
    ourPlaybook:
      'Lo usiamo nella review della watchlist per marcare i livelli chiave a voce in pochi secondi e prototipare al volo nuovi script Pine.',
    ourRule:
      'Verifica sempre a occhio i livelli disegnati dall’AI prima di impostare ordini o alert operativi.',
    prompts: [
      {
        id: 'tp-p1',
        label: 'P1 · Voce Livelli',
        text: 'Segna massimi/minimi sessione asiatica, evidenzia i 2 livelli di liquidità vicini e metti alert al tocco.',
      },
      {
        id: 'tp-p2',
        label: 'P2 · Pine Script',
        text: 'Scrivi Pine Script v6 che colora lo sfondo quando il volume supera 2x media 20 su rottura di struttura.',
      },
    ],
    checklist: [
      { id: 'tp-c1', text: 'Salva i comandi vocali migliori dalla guida 2026', done: true },
      { id: 'tp-c2', text: 'Testa tracciamento struttura Daily/4H su BTC', done: false },
      { id: 'tp-c3', text: 'Genera 1 indicatore Pine v6 per alert di sessione', done: false },
    ],
    sections: [
      {
        id: 'tp-sec-1',
        title: 'VOICE CHART & PINE SCRIPT',
        description: 'Livelli tracciati a voce e bozze Pine v6 su TradingView.',
        color: '#FB923C',
        tasks: [
          {
            id: 'tp-c1',
            text: 'Salva i comandi vocali migliori dalla guida 2026',
            done: true,
            substeps: [],
            images: [],
            websites: [],
          },
          {
            id: 'tp-c2',
            text: 'Testa tracciamento struttura Daily/4H su BTC',
            done: false,
            substeps: [],
            images: [],
            websites: [],
          },
          {
            id: 'tp-c3',
            text: 'Genera 1 indicatore Pine v6 per alert di sessione',
            done: false,
            substeps: [],
            images: [],
            websites: [],
          },
        ],
        images: [],
        websites: [],
      },
    ],
    notes: [
      {
        id: 'tp-n1',
        dateLabel: 'Oggi',
        text: 'Ottimo per generare bozze Pine Script v6 a voce da rifinire poi su Supercharts.',
      },
    ],
    companions: [
      {
        id: 'tp-comp-1',
        linkedSiteId: 'tvremix',
        name: 'TV Remix → TV AI Copilot',
        url: 'https://tvremix.xyz',
        badge: 'TVR',
        color: '#C084FC',
        status: 'EVOLUTO',
      },
    ],
    gallery: [],
    flowIn: 'Coin filtrate da TraderSpy',
    flowOut: 'Livelli tracciati + Alert + Pine Script',
  },
  {
    id: 'tvremix',
    name: 'TV Remix → TV AI Copilot',
    short: 'TV Remix',
    badge: 'TVR',
    url: 'https://tvremix.xyz',
    color: '#C084FC',
    status: 'EVOLUTO',
    phase: '02 · Chart & Voce',
    folder: 'TRADINGVIEW AI & VOICE COPILOTS',
    subfolder: 'Parla col Grafico & Pine Script',
    tags: ['TV Native Copilot', 'MCP', 'Supercharts'],
    howShort:
      'Ex estensione AI side-panel per TradingView: oggi è confluita nel nativo TradingView AI Copilot su Supercharts e nei server MCP ufficiali.',
    howBullets: [
      'Promemoria chiave: la vecchia estensione beta standalone tvremix.xyz è conclusa.',
      'Sfrutta le funzioni native Supercharts + MCP ufficiale TradingView.',
    ],
    ourPlaybook:
      'Scheda-ponte per usare il Copilot nativo di TradingView sui Supercharts e collegare i nostri grafici via MCP dentro Orbit.',
    ourRule:
      'Non perdere tempo a cercare vecchie estensioni beta: usa solo TradingView AI Copilot nativo e MCP.',
    prompts: [
      {
        id: 'tvr-p1',
        label: 'P1 · Supercharts',
        text: 'Aggiungi EMA 50/200, individua le ultime 3 divergenze RSI su 4H e riassumi il trend.',
      },
      {
        id: 'tvr-p2',
        label: 'P2 · MCP Sync',
        text: 'Estrai tramite server MCP di TradingView i livelli chiave della watchlist per il report serale.',
      },
    ],
    checklist: [
      { id: 'tvr-c1', text: 'Verifica accesso TradingView AI Copilot su Supercharts', done: true },
      { id: 'tvr-c2', text: 'Collega server MCP ufficiale TradingView al workflow', done: false },
    ],
    sections: [
      {
        id: 'tvr-sec-1',
        title: 'SUPERCHARTS & MCP',
        description: 'Setup Copilot nativo TradingView + server MCP.',
        color: '#C084FC',
        tasks: [
          {
            id: 'tvr-c1',
            text: 'Verifica accesso TradingView AI Copilot su Supercharts',
            done: true,
            substeps: [],
            images: [],
            websites: [],
          },
          {
            id: 'tvr-c2',
            text: 'Collega server MCP ufficiale TradingView al workflow',
            done: false,
            substeps: [],
            images: [],
            websites: [],
          },
        ],
        images: [],
        websites: [],
      },
    ],
    notes: [
      {
        id: 'tvr-n1',
        dateLabel: 'Oggi',
        text: 'Usare direttamente il Copilot nativo di TradingView + server MCP ufficiale.',
      },
    ],
    companions: [
      {
        id: 'tvr-comp-1',
        linkedSiteId: 'tradepilot',
        name: 'TradePilot · Voice AI',
        url: 'https://tradepilot.co.in/blog/talk-to-your-tradingview-chart-voice-ai-2026',
        badge: 'TP',
        color: '#FB923C',
        status: 'DA TESTARE',
      },
      {
        id: 'tvr-comp-2',
        linkedSiteId: 'liquid',
        name: 'Liquid · Co-Invest Agents',
        url: 'https://www.liquid.trade/coinvest-agents',
        badge: 'LQ',
        color: '#34D399',
        status: 'IN USO',
      },
    ],
    gallery: [],
    flowIn: 'Supercharts su asset principali',
    flowOut: 'Conferma indicatori + dati via MCP',
  },
];

const DEFAULT_BY_ID = new Map(DEFAULT_TRADING_VAULT_SITES.map((s) => [s.id, s]));

function hydrateWorkings(raw?: Partial<TradingWorkingsConfig>): TradingWorkingsConfig | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const summary = typeof raw.summary === 'string' ? raw.summary : '';
  const sources = Array.isArray(raw.sources) ? raw.sources : [];
  const rawItems = Array.isArray(raw.items)
    ? raw.items
        .filter((it): it is TradingWorkingsItem => Boolean(it && typeof it === 'object'))
        .map((it, i) => ({
          id: it.id || `wrk-${Date.now()}-${i}`,
          title: typeof it.title === 'string' ? it.title : '',
          ...(typeof it.detail === 'string' && it.detail.trim() ? { detail: it.detail } : {}),
          sources: Array.isArray(it.sources) ? it.sources : [],
          ...(typeof it.tag === 'string' && it.tag.trim() ? { tag: it.tag } : {}),
          ...(typeof it.tagColor === 'string' && it.tagColor.trim() ? { tagColor: it.tagColor } : {}),
          ...(it.done ? { done: true } : {}),
        }))
        .filter((it) => it.title.trim().length > 0 || it.sources.length > 0)
    : [];

  if (rawItems.length > 0) {
    return { summary: '', sources: [], items: rawItems };
  }
  if (!summary.trim() && sources.length === 0) return undefined;
  return {
    summary: '',
    sources: [],
    items: [
      {
        id: 'wrk-migrated-1',
        title: summary.trim() || 'Funzionamento principale',
        sources,
      },
    ],
  };
}

function hydrateChecklistTask(raw: TradingChecklistItem): TradingChecklistItem {
  const substeps = Array.isArray(raw.substeps)
    ? raw.substeps.map((sb) => ({
        id: sb.id || `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text: sb.text || '',
        done: Boolean(sb.done),
        ...(typeof sb.tag === 'string' ? { tag: sb.tag } : {}),
        ...(typeof sb.tagColor === 'string' ? { tagColor: sb.tagColor } : {}),
        ...(typeof sb.sourceId === 'string' && sb.sourceId.trim() ? { sourceId: sb.sourceId } : {}),
        ...(typeof sb.description === 'string' ? { description: sb.description } : {}),
        images: Array.isArray(sb.images) ? sb.images : [],
        websites: Array.isArray(sb.websites) ? sb.websites : [],
      }))
    : [];
  const allSubstepsDone = substeps.length > 0 && substeps.every((sb) => sb.done);
  return {
    id: raw.id || `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    text: raw.text || '',
    tag: typeof raw.tag === 'string' ? raw.tag : undefined,
    tagColor: typeof raw.tagColor === 'string' ? raw.tagColor : undefined,
    howToId: typeof raw.howToId === 'string' && raw.howToId.trim() ? raw.howToId : undefined,
    sourceId: typeof raw.sourceId === 'string' && raw.sourceId.trim() ? raw.sourceId : undefined,
    done: Boolean(raw.done) || allSubstepsDone,
    description: typeof raw.description === 'string' ? raw.description : undefined,
    notes: Array.isArray(raw.notes) ? raw.notes : undefined,
    substeps,
    images: Array.isArray(raw.images) ? raw.images : [],
    websites: Array.isArray(raw.websites) ? raw.websites : [],
  };
}

function hydrateSection(
  raw: Partial<TradingSectionItem>,
  idx: number
): TradingSectionItem {
  const workings = hydrateWorkings(raw.workings);
  const cardCount = normalizeCardCount(raw.cardCount);
  const cardSlot = normalizeCardSlot(raw.cardSlot);
  const progressStatus = normalizeProgressStatus(raw.progressStatus);
  return {
    id: raw.id || `sec-${Date.now()}-${idx}`,
    ...(raw.coverImageUrl ? { coverImageUrl: raw.coverImageUrl } : {}),
    ...(raw.coverSourceUrl ? { coverSourceUrl: raw.coverSourceUrl } : {}),
    ...(raw.parentId ? { parentId: raw.parentId } : {}),
    title: raw.title || `SEZIONE ${idx + 1}`,
    description: typeof raw.description === 'string' ? raw.description : '',
    color: raw.color || TRADING_COLOR_SWATCHES[idx % TRADING_COLOR_SWATCHES.length],
    ...(progressStatus ? { progressStatus } : {}),
    ...(raw.dashboardPinned ? { dashboardPinned: true } : {}),
    ...(typeof raw.dashboardPinOrder === 'number' && Number.isFinite(raw.dashboardPinOrder)
      ? { dashboardPinOrder: raw.dashboardPinOrder }
      : {}),
    ...(cardCount ? { cardCount } : {}),
    ...(cardSlot ? { cardSlot } : {}),
    ...(workings ? { workings } : {}),
    tasks: Array.isArray(raw.tasks) ? raw.tasks.map(hydrateChecklistTask) : [],
    howTos: Array.isArray(raw.howTos)
      ? raw.howTos.map((h) => ({
          ...h,
          steps: Array.isArray(h.steps) ? h.steps : [],
        }))
      : [],
    images: Array.isArray(raw.images) ? raw.images : [],
    websites: Array.isArray(raw.websites) ? raw.websites : [],
  };
}

export function inferCompanionKind(url: string, name = ''): TradingCompanionKind {
  const hay = `${url} ${name}`.toLowerCase();
  if (/\bmcp\b|\/mcp\b/.test(hay)) return 'mcp';
  if (/skill|velacharts\.dev/.test(hay)) return 'skill';
  if (/github\.com|gitlab\.com|bitbucket\.org|codeberg\.org|\brepo\b/.test(hay)) return 'repo';
  return 'sito';
}

export function isRepositoryCompanion(
  item: Pick<TradingCompanionSite, 'url' | 'name' | 'kind'>
): boolean {
  if (item.kind === 'repo') return true;
  if (item.kind === 'sito') return false;
  const url = (item.url || '').toLowerCase();
  if (
    /(?:^https?:\/\/)?(?:www\.)?(github\.com|gitlab\.com|bitbucket\.org|codeberg\.org)\//i.test(
      url
    )
  ) {
    return true;
  }
  return inferCompanionKind(item.url || '', item.name || '') === 'repo';
}

export function hydrateTradingSite(raw: Partial<TradingVaultSite>, idx = 0): TradingVaultSite {
  const def = raw.id ? DEFAULT_BY_ID.get(raw.id) : undefined;
  const fallbackFolder =
    raw.phase === '02 · Chart & Voce'
      ? 'TRADINGVIEW AI & VOICE COPILOTS'
      : 'AI TRADING AGENTS & ESECUZIONE';
  const fallbackSubfolder = raw.phase
    ? raw.phase.replace(/^0\d\s*·\s*/, '')
    : 'Generale';

  const resolvedChecklist: TradingChecklistItem[] = Array.isArray(raw.checklist)
    ? raw.checklist.map(hydrateChecklistTask)
    : def?.checklist
      ? def.checklist.map(hydrateChecklistTask)
      : [];

  let resolvedSections: TradingSectionItem[];
  if (Array.isArray(raw.sections)) {
    resolvedSections = raw.sections.map((sec, sIdx) => hydrateSection(sec, sIdx));
  } else if (def?.sections && (!raw.checklist || raw.checklist.length === 0)) {
    resolvedSections = def.sections.map((sec, sIdx) => hydrateSection(sec, sIdx));
  } else if (resolvedChecklist.length > 0) {
    // Seamless migration of existing user steps into a clean default Section
    resolvedSections = [
      {
        id: `sec-migrated-${raw.id || idx}`,
        title: 'WORKFLOW OPERATIVO',
        description: '',
        color: raw.color || def?.color || TRADING_COLOR_SWATCHES[idx % TRADING_COLOR_SWATCHES.length],
        tasks: resolvedChecklist,
        images: [],
        websites: [],
      },
    ];
  } else {
    resolvedSections = [];
  }
  resolvedSections = normalizeSectionsOrderBySlot(resolvedSections);

  const resolvedName = raw.name || def?.name || 'Nuovo Sito Trading';
  const resolvedShort =
    raw.short || def?.short || resolvedName.split(/[·→\-]/)[0].trim();

  const isCoingptSite =
    raw.id === 'coingpt' ||
    /coingpt/i.test(resolvedName) ||
    /coingpt/i.test(raw.url || '');

  const resolvedAiBridge: TradingAiBridgeProfile =
    raw.aiBridge
      ? raw.aiBridge
      : def?.aiBridge
        ? def.aiBridge
        : isCoingptSite
          ? COINGPT_DEFAULT_AI_BRIDGE
          : createDefaultAiBridge(resolvedShort || resolvedName);

  return {
    id: raw.id || def?.id || `tv-${Date.now()}-${idx}`,
    ...(raw.entryType ? { entryType: raw.entryType } : {}),
    name: resolvedName,
    short: resolvedShort,
    badge: raw.badge || def?.badge || 'AI',
    url:
      typeof raw.url === 'string'
        ? raw.url
        : def?.url || (raw.entryType === 'project' ? '' : 'https://'),
    color: raw.color || def?.color || TRADING_COLOR_SWATCHES[idx % TRADING_COLOR_SWATCHES.length],
    status: raw.status || def?.status || 'DA TESTARE',
    ...(normalizeProgressStatus(raw.progressStatus)
      ? { progressStatus: normalizeProgressStatus(raw.progressStatus) }
      : {}),
    ...(raw.dashboardPinned ? { dashboardPinned: true } : {}),
    ...(typeof raw.dashboardPinOrder === 'number' && Number.isFinite(raw.dashboardPinOrder)
      ? { dashboardPinOrder: raw.dashboardPinOrder }
      : {}),
    phase: raw.phase || def?.phase || '02 · Chart & Voce',
    folder:
      typeof raw.folder === 'string'
        ? raw.folder
        : def?.folder ?? fallbackFolder,
    subfolder:
      typeof raw.subfolder === 'string'
        ? raw.subfolder
        : def?.subfolder ?? fallbackSubfolder,
    tags: Array.isArray(raw.tags) ? raw.tags : def?.tags || ['AI Trading'],
    howShort: raw.howShort || def?.howShort || '',
    howBullets:
      Array.isArray(raw.howBullets) && raw.howBullets.length > 0
        ? raw.howBullets
        : def?.howBullets || [],
    ourPlaybook: raw.ourPlaybook || def?.ourPlaybook || '',
    ourRule:
      typeof raw.ourRule === 'string'
        ? raw.ourRule
        : def?.ourRule || 'Verifica sempre livelli e rischio prima di eseguire.',
    prompts: Array.isArray(raw.prompts) ? raw.prompts : def?.prompts || [],
    checklist: resolvedChecklist,
    sections: resolvedSections,
    ...(normalizeCardCount(raw.cardCount) ? { cardCount: normalizeCardCount(raw.cardCount) } : {}),
    builderLayouts: raw.builderLayouts && typeof raw.builderLayouts === 'object' ? raw.builderLayouts : {},
    overviewHowTos: Array.isArray(raw.overviewHowTos)
      ? raw.overviewHowTos.map((item) => ({ ...item, steps: Array.isArray(item.steps) ? item.steps : [] }))
      : [],
    overviewHowToTasks: Array.isArray(raw.overviewHowToTasks) ? raw.overviewHowToTasks.map(hydrateChecklistTask) : [],
    generalTasks: Array.isArray(raw.generalTasks) ? raw.generalTasks.map(hydrateChecklistTask) : [],
    taskTags: Array.isArray(raw.taskTags) ? raw.taskTags.filter((tag) => typeof tag?.name === 'string' && /^#[0-9a-f]{6}$/i.test(tag.color)) : [],
    aiBridge: resolvedAiBridge,
    notes: Array.isArray(raw.notes) ? raw.notes : def?.notes || [],
    companions: Array.isArray(raw.companions) ? raw.companions : def?.companions || [],
    gallery: Array.isArray(raw.gallery) ? raw.gallery : def?.gallery || [],
    resourceDisplay: raw.resourceDisplay && typeof raw.resourceDisplay === 'object' ? raw.resourceDisplay : {},
    resourceItemSizes: raw.resourceItemSizes && typeof raw.resourceItemSizes === 'object' ? raw.resourceItemSizes : {},
    flowIn: raw.flowIn || def?.flowIn || 'Contesto di mercato',
    flowOut: raw.flowOut || def?.flowOut || 'Output operativo',
    ...(hydrateWorkings(raw.workings) ? { workings: hydrateWorkings(raw.workings) } : {}),
    ...(raw.coverImageUrl ? { coverImageUrl: raw.coverImageUrl } : {}),
    ...(raw.coverSourceUrl ? { coverSourceUrl: raw.coverSourceUrl } : {}),
    screenshotUrl: raw.screenshotUrl || def?.screenshotUrl,
    updatedAt: raw.updatedAt,
  };
}

export function extractTradingDomain(url: string): string {
  if (!url) return 'website';
  try {
    const parsed = new URL(url.startsWith('http') ? url : `https://${url}`);
    const pathPart = parsed.pathname && parsed.pathname !== '/' ? parsed.pathname : '';
    const host = parsed.hostname.replace(/^www\./, '');
    const full = `${host}${pathPart}`;
    return full.length > 36 ? `${full.slice(0, 34)}…` : full;
  } catch {
    return url.slice(0, 34);
  }
}

export function deriveSiteNameFromUrl(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return 'Nuovo Sito';
  try {
    const parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    const parts = parsed.hostname
      .toLowerCase()
      .split('.')
      .filter(Boolean);
    const ignorePrefixes = new Set([
      'www',
      'app',
      'trade',
      'pro',
      'beta',
      'my',
      'dashboard',
      'portal',
      'web',
      'm',
    ]);
    let core = parts[0] || '';
    if (parts.length >= 3 && ignorePrefixes.has(parts[0])) {
      core = parts[1];
    } else if (parts.length >= 2) {
      core = parts[0];
    }
    const words = core
      .split(/[-_]+/)
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1));
    return words.join(' ') || parsed.hostname;
  } catch {
    const cleaned = trimmed
      .replace(/^https?:\/\//i, '')
      .replace(/^www\./i, '')
      .split(/[/?#.]/)[0];
    return cleaned ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1) : 'Nuovo Sito';
  }
}

export function getTradingFaviconUrl(url: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.startsWith('http') ? url : `https://${url}`);
    if (
      !parsed.hostname ||
      !parsed.hostname.includes('.') ||
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1'
    ) {
      return null;
    }
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(parsed.hostname)}&sz=256`;
  } catch {
    return null;
  }
}

export function loadTradingVaultLocal(): TradingVaultSite[] {
  try {
    const raw = localStorage.getItem(TRADING_VAULT_STORAGE_KEY);
    if (!raw) return DEFAULT_TRADING_VAULT_SITES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((item, idx) => hydrateTradingSite(item, idx));
    }
    return DEFAULT_TRADING_VAULT_SITES;
  } catch {
    return DEFAULT_TRADING_VAULT_SITES;
  }
}

export function saveTradingVaultLocal(sites: TradingVaultSite[]): void {
  try {
    localStorage.setItem(TRADING_VAULT_STORAGE_KEY, JSON.stringify(sites));
  } catch {
    // ignore quota errors
  }
}

export function loadCustomFoldersLocal(): string[] {
  try {
    const raw = localStorage.getItem(TRADING_VAULT_CUSTOM_FOLDERS_KEY);
    if (!raw) return DEFAULT_TRADING_FOLDERS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_TRADING_FOLDERS;
  } catch {
    return DEFAULT_TRADING_FOLDERS;
  }
}

export function saveCustomFoldersLocal(folders: string[]): void {
  try {
    localStorage.setItem(TRADING_VAULT_CUSTOM_FOLDERS_KEY, JSON.stringify(folders));
  } catch {
    // ignore
  }
}

export function loadCustomSubfoldersLocal(): Record<string, string[]> {
  try {
    const raw = localStorage.getItem(TRADING_VAULT_CUSTOM_SUBFOLDERS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveCustomSubfoldersLocal(map: Record<string, string[]>): void {
  try {
    localStorage.setItem(TRADING_VAULT_CUSTOM_SUBFOLDERS_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

/* ============================================================================
   ORBIT DASHBOARD — 2-Level Pinned Projects, Websites & Sections Helpers
   ============================================================================ */

export interface DashboardPinEntry {
  key: string;
  kind: 'site' | 'section';
  site: TradingVaultSite;
  section?: TradingSectionItem;
  order: number;
}

export function makeSitePinKey(siteId: string): string {
  return `site:${siteId}`;
}

export function makeSectionPinKey(siteId: string, sectionId: string): string {
  return `section:${siteId}:${sectionId}`;
}

export function getNextDashboardPinOrder(sites: TradingVaultSite[]): number {
  let maxOrder = -1;
  for (const site of sites) {
    if (site.dashboardPinned && typeof site.dashboardPinOrder === 'number') {
      maxOrder = Math.max(maxOrder, site.dashboardPinOrder);
    }
    for (const sec of site.sections || []) {
      if (sec.dashboardPinned && typeof sec.dashboardPinOrder === 'number') {
        maxOrder = Math.max(maxOrder, sec.dashboardPinOrder);
      }
    }
  }
  return maxOrder + 1;
}

export function getDashboardPinnedEntries(sites: TradingVaultSite[]): DashboardPinEntry[] {
  const entries: Array<DashboardPinEntry & { fallbackIdx: number }> = [];
  let seq = 0;
  for (const site of sites) {
    if (site.dashboardPinned) {
      entries.push({
        key: makeSitePinKey(site.id),
        kind: 'site',
        site,
        order:
          typeof site.dashboardPinOrder === 'number' && Number.isFinite(site.dashboardPinOrder)
            ? site.dashboardPinOrder
            : 100000 + seq,
        fallbackIdx: seq,
      });
      seq += 1;
    }
    for (const sec of site.sections || []) {
      if (sec.dashboardPinned) {
        entries.push({
          key: makeSectionPinKey(site.id, sec.id),
          kind: 'section',
          site,
          section: sec,
          order:
            typeof sec.dashboardPinOrder === 'number' && Number.isFinite(sec.dashboardPinOrder)
              ? sec.dashboardPinOrder
              : 100000 + seq,
          fallbackIdx: seq,
        });
        seq += 1;
      }
    }
  }
  entries.sort((a, b) => (a.order !== b.order ? a.order - b.order : a.fallbackIdx - b.fallbackIdx));
  return entries.map(({ fallbackIdx: _ignored, ...rest }) => rest);
}

export function toggleSiteDashboardPin(
  sites: TradingVaultSite[],
  siteId: string
): { sites: TradingVaultSite[]; pinned: boolean } {
  const nextOrder = getNextDashboardPinOrder(sites);
  let nextPinned = false;
  const nextSites = sites.map((site) => {
    if (site.id !== siteId) return site;
    nextPinned = !site.dashboardPinned;
    const updated: TradingVaultSite = {
      ...site,
      updatedAt: new Date().toISOString(),
    };
    if (nextPinned) {
      updated.dashboardPinned = true;
      updated.dashboardPinOrder = nextOrder;
    } else {
      delete updated.dashboardPinned;
      delete updated.dashboardPinOrder;
    }
    return updated;
  });
  return { sites: nextSites, pinned: nextPinned };
}

export function toggleSectionDashboardPin(
  sites: TradingVaultSite[],
  siteId: string,
  sectionId: string
): { sites: TradingVaultSite[]; pinned: boolean } {
  const nextOrder = getNextDashboardPinOrder(sites);
  let nextPinned = false;
  const nextSites = sites.map((site) => {
    if (site.id !== siteId) return site;
    return {
      ...site,
      updatedAt: new Date().toISOString(),
      sections: (site.sections || []).map((sec) => {
        if (sec.id !== sectionId) return sec;
        nextPinned = !sec.dashboardPinned;
        const updated: TradingSectionItem = { ...sec };
        if (nextPinned) {
          updated.dashboardPinned = true;
          updated.dashboardPinOrder = nextOrder;
        } else {
          delete updated.dashboardPinned;
          delete updated.dashboardPinOrder;
        }
        return updated;
      }),
    };
  });
  return { sites: nextSites, pinned: nextPinned };
}

export function reorderDashboardPins(
  sites: TradingVaultSite[],
  orderedKeys: string[]
): TradingVaultSite[] {
  const orderMap = new Map<string, number>();
  orderedKeys.forEach((key, index) => orderMap.set(key, index));
  return sites.map((site) => {
    let changed = false;
    const siteKey = makeSitePinKey(site.id);
    const nextSiteOrder = orderMap.get(siteKey);
    const updatedSite: TradingVaultSite = { ...site };
    if (site.dashboardPinned && typeof nextSiteOrder === 'number' && site.dashboardPinOrder !== nextSiteOrder) {
      updatedSite.dashboardPinOrder = nextSiteOrder;
      changed = true;
    }
    const nextSections = (site.sections || []).map((sec) => {
      const secKey = makeSectionPinKey(site.id, sec.id);
      const nextSecOrder = orderMap.get(secKey);
      if (sec.dashboardPinned && typeof nextSecOrder === 'number' && sec.dashboardPinOrder !== nextSecOrder) {
        changed = true;
        return { ...sec, dashboardPinOrder: nextSecOrder };
      }
      return sec;
    });
    if (!changed) return site;
    return {
      ...updatedSite,
      sections: nextSections,
      updatedAt: new Date().toISOString(),
    };
  });
}
