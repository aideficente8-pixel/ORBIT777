import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Cpu,
  Folder,
  GitBranch,
  Globe,
  Image as ImageIcon,
  Layers,
  Link2,
  Plus,
  StickyNote,
  Tag,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  TRADING_COLOR_SWATCHES,
  getCardSlotsForParent,
  getResourceTags,
  getSectionDepth,
  inferCompanionKind,
  isRepositoryCompanion,
  normalizeCardCount,
  normalizeCardSlot,
  type TradingChecklistItem,
  type TradingCompanionKind,
  type TradingCompanionSite,
  type TradingGalleryImage,
  type TradingNoteItem,
  type TradingNoteTone,
  type TradingSectionHowToItem,
  type TradingVaultSite,
  type TradingWorkingsConfig,
  type TradingWorkingsItem,
} from '../data/tradingVaultData';
import '../styles/create-entity-form.css';

export type CreateEntityMode = 'project' | 'website' | 'folder' | 'subfolder' | 'subsubfolder';

export interface CreateEntityPayload {
  mode: CreateEntityMode;
  targetSiteId?: string;
  parentFolderId: string | null;
  name: string;
  url: string;
  description: string;
  color: string;
  cardCount?: number;
  cardSlot?: number;
  coverImageUrl?: string;
  coverSourceUrl?: string;
  tags: Array<{ name: string; color: string }>;
  howTos: TradingSectionHowToItem[];
  workings?: TradingWorkingsConfig;
  tasks: TradingChecklistItem[];
  companions: TradingCompanionSite[];
  images: TradingGalleryImage[];
  notes: TradingNoteItem[];
}

interface CreateEntityFormModalProps {
  mode: CreateEntityMode;
  targetSite?: TradingVaultSite | null;
  initialParentFolderId?: string | null;
  initialCardSlot?: number | null;
  allSites: TradingVaultSite[];
  onCancel: () => void;
  onSubmit: (payload: CreateEntityPayload) => void;
}

type OptionalSectionKey = 'howto' | 'funzionamento' | 'tasks' | 'resources' | 'notes';

const NOTE_TONES: Array<{ id: TradingNoteTone; color: string; label: string }> = [
  { id: 'default', color: '#e2e8f0', label: 'Neutro' },
  { id: 'rose', color: '#fb7185', label: 'Occhio' },
  { id: 'gold', color: '#facc15', label: 'Attenzione' },
  { id: 'cyan', color: '#38bdf8', label: 'Info' },
  { id: 'accent', color: '#a3ff12', label: 'Priorità' },
];

function normalizeUrlInput(raw: string): string {
  const clean = raw.trim();
  if (!clean) return '';
  return /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
}

function normalizeResourceKey(item: Pick<TradingCompanionSite, 'linkedSiteId' | 'url' | 'name' | 'id'>): string {
  if (item.linkedSiteId) return `site:${item.linkedSiteId}`;
  const cleanUrl = (item.url || '').trim().toLowerCase().replace(/\/+$/, '');
  if (cleanUrl) return `url:${cleanUrl}`;
  return `id:${item.id || item.name.trim().toLowerCase()}`;
}

function deriveLabelFromUrl(rawUrl: string): string {
  const clean = rawUrl.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '');
  if (!clean) return 'Link';
  const parts = clean.split('/').filter(Boolean);
  if (/github\.com|gitlab\.com/i.test(parts[0] || '') && parts.length >= 3) {
    return `${parts[1]}/${parts[2]}`;
  }
  return parts[0] || clean;
}

async function uploadImageFile(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Errore lettura immagine'));
    reader.readAsDataURL(file);
  });
  try {
    const res = await fetch('/api/orbit-777/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename: file.name, dataUrl }),
    });
    if (res.ok) {
      const uploaded = await res.json();
      if (uploaded?.url) return uploaded.url;
    }
  } catch {
    // Fallback to inline data URL if upload server is unavailable
  }
  return dataUrl;
}

export const CreateEntityFormModal: React.FC<CreateEntityFormModalProps> = ({
  mode,
  targetSite,
  initialParentFolderId = null,
  initialCardSlot = null,
  allSites,
  onCancel,
  onSubmit,
}) => {
  const isSiteMode = mode === 'project' || mode === 'website';
  const allFolders = useMemo(() => {
    const sections = targetSite?.sections || [];
    const roots = sections.filter((s) => !s.parentId);
    const out: Array<{ id: string; title: string; isChild: boolean }> = [];
    for (const root of roots) {
      out.push({ id: root.id, title: root.title, isChild: false });
      sections
        .filter((s) => s.parentId === root.id)
        .forEach((child) => out.push({ id: child.id, title: `↳ ${child.title}`, isChild: true }));
    }
    return out;
  }, [targetSite]);

  // Modular optional blocks — user can toggle whichever sections they want to fill right now
  const [openSections, setOpenSections] = useState<Record<OptionalSectionKey, boolean>>({
    howto: true,
    funzionamento: true,
    tasks: true,
    resources: true,
    notes: false,
  });

  const toggleSection = (key: OptionalSectionKey) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const openAndFocusSection = (key: OptionalSectionKey) => {
    setOpenSections((prev) => ({ ...prev, [key]: true }));
    requestAnimationFrame(() => {
      document.getElementById(`cef-sec-${key}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  };

  // 01 · Identity, Description, Cover (Upload OR URL) & Tags
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [parentFolderId, setParentFolderId] = useState<string | null>(initialParentFolderId);
  const [color, setColor] = useState<string>(TRADING_COLOR_SWATCHES[0]);
  const [cardCountDraft, setCardCountDraft] = useState<string>('');
  const [cardSlot, setCardSlot] = useState<number | null>(initialCardSlot);

  const parentCardContext = useMemo(() => {
    if (isSiteMode || !targetSite) return null;
    const parentSec = parentFolderId
      ? (targetSite.sections || []).find((s) => s.id === parentFolderId)
      : null;
    const count = normalizeCardCount(parentSec ? parentSec.cardCount : targetSite.cardCount);
    if (!count) return null;
    const parentDepth = parentSec ? getSectionDepth(parentSec, targetSite.sections) : -1;
    const slotPrefix = parentDepth >= 1 ? 'Option' : 'Card';
    return {
      parentName: parentSec ? parentSec.title : targetSite.name,
      cardCount: count,
      slotPrefix,
      slots: getCardSlotsForParent(targetSite.sections, parentFolderId, count),
    };
  }, [isSiteMode, targetSite, parentFolderId]);

  const effectiveFolderDepth = useMemo(() => {
    if (isSiteMode) return -1;
    if (!parentFolderId || !targetSite) return 0;
    const parentSec = (targetSite.sections || []).find((s) => s.id === parentFolderId);
    if (!parentSec) return 0;
    return Math.min(2, getSectionDepth(parentSec, targetSite.sections) + 1);
  }, [isSiteMode, parentFolderId, targetSite]);

  const [coverMode, setCoverMode] = useState<'upload' | 'url'>('upload');
  const [coverImageUrl, setCoverImageUrl] = useState<string>('');
  const [coverSourceUrl, setCoverSourceUrl] = useState<string>('');
  const [coverUrlDraft, setCoverUrlDraft] = useState<string>('');
  const [uploadingCover, setUploadingCover] = useState(false);
  const [coverError, setCoverError] = useState('');
  const coverInputRef = useRef<HTMLInputElement>(null);

  const [tags, setTags] = useState<Array<{ name: string; color: string }>>([]);
  const [tagDraftName, setTagDraftName] = useState('');
  const [tagDraftColor, setTagDraftColor] = useState('#a3ff12');

  const availableTags = useMemo(() => {
    const map = new Map<string, { name: string; color: string }>();
    (targetSite?.taskTags || []).forEach((t) => {
      const key = t.name.trim().toLocaleLowerCase();
      if (key) map.set(key, { name: t.name.trim(), color: t.color || '#a3ff12' });
    });
    (targetSite?.tags || []).forEach((t) => {
      const key = t.trim().toLocaleLowerCase();
      if (key && !map.has(key)) map.set(key, { name: t.trim(), color: '#38bdf8' });
    });
    tags.forEach((t) => {
      const key = t.name.trim().toLocaleLowerCase();
      if (key) map.set(key, { name: t.name.trim(), color: t.color });
    });
    return [...map.values()];
  }, [targetSite, tags]);

  const registerTagIfNew = (rawName: string, rawColor: string): { tag?: string; tagColor?: string } => {
    const clean = rawName.trim();
    if (!clean) return {};
    const key = clean.toLocaleLowerCase();
    const existing = availableTags.find((t) => t.name.toLocaleLowerCase() === key);
    if (existing) return { tag: existing.name, tagColor: existing.color };
    setTags((prev) => [...prev, { name: clean, color: rawColor }]);
    return { tag: clean, tagColor: rawColor };
  };

  const handleAddTag = () => {
    const clean = tagDraftName.trim();
    if (!clean) return;
    registerTagIfNew(clean, tagDraftColor);
    setTagDraftName('');
  };

  const handleUploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    setCoverError('');
    try {
      const uploadedUrl = await uploadImageFile(file);
      setCoverImageUrl(uploadedUrl);
      setCoverSourceUrl('');
    } catch {
      setCoverError('Impossibile caricare la copertina.');
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const handleApplyCoverUrl = async (captureScreenshot: boolean) => {
    const normalized = normalizeUrlInput(coverUrlDraft);
    if (!normalized) return;
    setCoverError('');
    const isDirectImage = /\.(png|jpe?g|webp|gif|svg|avif)(\?.*)?$/i.test(normalized);
    if (!captureScreenshot || isDirectImage) {
      setCoverImageUrl(normalized);
      setCoverSourceUrl(normalized);
      return;
    }
    setUploadingCover(true);
    try {
      const response = await fetch('/api/orbit-777/cover-screenshot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: normalized }),
      });
      const result = await response.json();
      if (!response.ok || !result?.url) {
        throw new Error(result?.error || 'Cattura non riuscita');
      }
      setCoverImageUrl(result.url);
      setCoverSourceUrl(normalized);
    } catch (err) {
      setCoverError(err instanceof Error ? err.message : 'Cattura schermata non riuscita');
    } finally {
      setUploadingCover(false);
    }
  };

  // 02 · Come usarlo (Motivo d'uso, steps e task collegati)
  const [howTos, setHowTos] = useState<TradingSectionHowToItem[]>([]);
  const [howToTitle, setHowToTitle] = useState('');
  const [howToCommand, setHowToCommand] = useState('');
  const [howToDetail, setHowToDetail] = useState('');
  const [howToTag, setHowToTag] = useState('');
  const [howToTagColor, setHowToTagColor] = useState('#50a9ee');
  const [autoCreateLinkedTask, setAutoCreateLinkedTask] = useState(false);
  const [openHowToStepAdder, setOpenHowToStepAdder] = useState<Record<string, boolean>>({});
  const [openHowToTaskAdder, setOpenHowToTaskAdder] = useState<Record<string, boolean>>({});
  const [howToStepTextDraft, setHowToStepTextDraft] = useState<Record<string, string>>({});
  const [howToStepCmdDraft, setHowToStepCmdDraft] = useState<Record<string, string>>({});
  const [howToTaskTextDraft, setHowToTaskTextDraft] = useState<Record<string, string>>({});
  const [openHowToSubstepInput, setOpenHowToSubstepInput] = useState<Record<string, boolean>>({});

  // 03 · Funzionamento (Multiple Funzionamenti, each with its own sources & "+ Crea Task")
  const [workingsItems, setWorkingsItems] = useState<TradingWorkingsItem[]>([]);
  const [workingsTitleDraft, setWorkingsTitleDraft] = useState('');
  const [workingsDetailDraft, setWorkingsDetailDraft] = useState('');
  const [workingsTagDraft, setWorkingsTagDraft] = useState('');
  const [workingsTagColor, setWorkingsTagColor] = useState('#34d399');
  const [addingSourceForWorkingsId, setAddingSourceForWorkingsId] = useState<string | null>(null);
  const [sourceMode, setSourceMode] = useState<'existing' | 'external'>(allSites.length > 0 ? 'existing' : 'external');
  const [selectedSourceSiteId, setSelectedSourceSiteId] = useState(allSites[0]?.id || '');
  const [extSourceName, setExtSourceName] = useState('');
  const [extSourceUrl, setExtSourceUrl] = useState('');
  const [extSourceKind, setExtSourceKind] = useState<TradingCompanionKind | 'auto'>('auto');
  const [extSourceDesc, setExtSourceDesc] = useState('');
  const [sourceTag, setSourceTag] = useState('');
  const [sourceTagColor, setSourceTagColor] = useState('#34d399');

  const allWorkingsSources = useMemo(
    () => workingsItems.flatMap((it) => it.sources || []),
    [workingsItems]
  );

  // 04 · Tasks & Sotto-step (with inline links/repos/MCPs on tasks & substeps!)
  const [tasks, setTasks] = useState<TradingChecklistItem[]>([]);
  const [taskText, setTaskText] = useState('');
  const [taskTag, setTaskTag] = useState('');
  const [taskTagColor, setTaskTagColor] = useState('#e7c84d');
  const [taskLinkedSourceId, setTaskLinkedSourceId] = useState('');
  const [taskLinkedHowToId, setTaskLinkedHowToId] = useState('');
  const [substepDraftByTask, setSubstepDraftByTask] = useState<Record<string, string>>({});
  const [substepUrlDraftByTask, setSubstepUrlDraftByTask] = useState<Record<string, string>>({});
  const [substepKindDraftByTask, setSubstepKindDraftByTask] = useState<Record<string, TradingCompanionKind | 'auto'>>({});
  const [attachingLinkTarget, setAttachingLinkTarget] = useState<
    { kind: 'task'; taskId: string } | { kind: 'substep'; taskId: string; substepId: string } | null
  >(null);
  const [attachMode, setAttachMode] = useState<'external' | 'existing'>('external');
  const [attachExistingSiteId, setAttachExistingSiteId] = useState(allSites[0]?.id || '');
  const [attachName, setAttachName] = useState('');
  const [attachUrl, setAttachUrl] = useState('');
  const [attachKind, setAttachKind] = useState<TradingCompanionKind | 'auto'>('auto');

  // 05 · Risorse (Manual additions + Live auto-collected resources from Funzionamento & Tasks)
  const [resourceTab, setResourceTab] = useState<'website' | 'repo' | 'photo'>('website');
  const [manualCompanions, setManualCompanions] = useState<TradingCompanionSite[]>([]);
  const [repoName, setRepoName] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [repoDesc, setRepoDesc] = useState('');
  const [repoTag, setRepoTag] = useState('');
  const [repoTagColor, setRepoTagColor] = useState('#38bdf8');
  const [repoTags, setRepoTags] = useState<Array<{ name: string; color: string }>>([]);

  const [webMode, setWebMode] = useState<'existing' | 'external'>(allSites.length > 0 ? 'existing' : 'external');
  const [selectedExistingSiteId, setSelectedExistingSiteId] = useState(allSites[0]?.id || '');
  const [extWebName, setExtWebName] = useState('');
  const [extWebUrl, setExtWebUrl] = useState('');
  const [extWebDesc, setExtWebDesc] = useState('');
  const [webTag, setWebTag] = useState('');
  const [webTagColor, setWebTagColor] = useState('#a3ff12');
  const [webTags, setWebTags] = useState<Array<{ name: string; color: string }>>([]);

  const [images, setImages] = useState<TradingGalleryImage[]>([]);
  const [photoCaption, setPhotoCaption] = useState('');
  const [photoTag, setPhotoTag] = useState('');
  const [photoTagColor, setPhotoTagColor] = useState('#c084fc');
  const [photoTags, setPhotoTags] = useState<Array<{ name: string; color: string }>>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const [itemTagDrafts, setItemTagDrafts] = useState<Record<string, string>>({});
  // Tag overrides for auto-collected resources (keyed by normalizeResourceKey)
  const [autoResourceTagOverrides, setAutoResourceTagOverrides] = useState<
    Record<string, Array<{ name: string; color: string }>>
  >({});

  // 06 · Note
  const [notes, setNotes] = useState<TradingNoteItem[]>([]);
  const [noteLabel, setNoteLabel] = useState('Oggi');
  const [noteTone, setNoteTone] = useState<TradingNoteTone>('default');
  const [noteText, setNoteText] = useState('');
  const [noteTag, setNoteTag] = useState('');
  const [noteTagColor, setNoteTagColor] = useState('#a3ff12');

  // Shared tag helpers
  const mergeResourceTagList = (
    baseList: Array<{ name: string; color: string }>,
    rawDraft: string,
    fallbackColor: string
  ): Array<{ name: string; color: string }> => {
    const out: Array<{ name: string; color: string }> = [];
    const seen = new Set<string>();
    const pushOne = (rawName: string, rawColor: string) => {
      const resolved = registerTagIfNew(rawName, rawColor);
      if (!resolved.tag) return;
      const key = resolved.tag.toLocaleLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      out.push({ name: resolved.tag, color: resolved.tagColor || rawColor });
    };
    baseList.forEach((t) => pushOne(t.name, t.color));
    rawDraft
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .forEach((part) => pushOne(part, fallbackColor));
    return out;
  };

  const toResourceTagFields = (list: Array<{ name: string; color: string }>) =>
    list.length > 0
      ? { tag: list[0].name, tagColor: list[0].color, tags: list }
      : { tag: undefined, tagColor: undefined, tags: undefined };

  const handleAppendPendingTag = (
    rawDraft: string,
    colorVal: string,
    setterList: React.Dispatch<React.SetStateAction<Array<{ name: string; color: string }>>>,
    setterDraft?: React.Dispatch<React.SetStateAction<string>>
  ) => {
    const parts = rawDraft.split(',').map((p) => p.trim()).filter(Boolean);
    if (parts.length === 0) return;
    const resolvedEntries = parts
      .map((p) => registerTagIfNew(p, colorVal))
      .filter((r): r is { tag: string; tagColor?: string } => Boolean(r.tag))
      .map((r) => ({ name: r.tag, color: r.tagColor || colorVal }));
    if (resolvedEntries.length > 0) {
      setterList((prev) => {
        const seen = new Set(prev.map((x) => x.name.toLocaleLowerCase()));
        const next = [...prev];
        for (const entry of resolvedEntries) {
          const key = entry.name.toLocaleLowerCase();
          if (!seen.has(key)) {
            seen.add(key);
            next.push(entry);
          }
        }
        return next;
      });
    }
    if (setterDraft) setterDraft('');
  };

  // ── 02 · Come usarlo handlers ──
  const handleAddHowTo = () => {
    const cleanTitle = howToTitle.trim();
    if (!cleanTitle) return;
    const resolvedTag = registerTagIfNew(howToTag, howToTagColor);
    const newHowToId = `howto-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setHowTos((prev) => [
      ...prev,
      {
        id: newHowToId,
        title: cleanTitle,
        command: howToCommand.trim() || undefined,
        detail: howToDetail.trim() || undefined,
        steps: [],
        ...resolvedTag,
      },
    ]);
    setOpenHowToStepAdder((prev) => ({ ...prev, [newHowToId]: true }));
    setOpenHowToTaskAdder((prev) => ({ ...prev, [newHowToId]: true }));
    if (autoCreateLinkedTask) {
      const newTaskId = `tsk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setTasks((prev) => [
        ...prev,
        {
          id: newTaskId,
          text: cleanTitle,
          done: false,
          howToId: newHowToId,
          substeps: [],
          websites: [],
          images: [],
          ...resolvedTag,
        },
      ]);
      setOpenHowToSubstepInput((prev) => ({ ...prev, [newTaskId]: true }));
    }
    setHowToTitle('');
    setHowToCommand('');
    setHowToDetail('');
    setHowToTag('');
  };

  const handleAddHowToStep = (howToId: string) => {
    const cleanText = (howToStepTextDraft[howToId] || '').trim();
    if (!cleanText) return;
    const cleanCmd = (howToStepCmdDraft[howToId] || '').trim();
    const newStepId = `hst-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setHowTos((prev) =>
      prev.map((h) =>
        h.id === howToId
          ? {
              ...h,
              steps: [
                ...(h.steps || []),
                {
                  id: newStepId,
                  text: cleanText,
                  ...(cleanCmd ? { command: cleanCmd } : {}),
                },
              ],
            }
          : h
      )
    );
    setHowToStepTextDraft((prev) => ({ ...prev, [howToId]: '' }));
    setHowToStepCmdDraft((prev) => ({ ...prev, [howToId]: '' }));
  };

  const handleDeleteHowToStep = (howToId: string, stepId: string) => {
    setHowTos((prev) =>
      prev.map((h) =>
        h.id === howToId ? { ...h, steps: (h.steps || []).filter((st) => st.id !== stepId) } : h
      )
    );
  };

  const handleAddTaskForHowTo = (howTo: TradingSectionHowToItem) => {
    const cleanText = (howToTaskTextDraft[howTo.id] || '').trim();
    if (!cleanText) return;
    const resolvedTag = howTo.tag
      ? registerTagIfNew(howTo.tag, howTo.tagColor || '#50a9ee')
      : {};
    const newTaskId = `tsk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setTasks((prev) => [
      ...prev,
      {
        id: newTaskId,
        text: cleanText,
        done: false,
        howToId: howTo.id,
        substeps: [],
        websites: [],
        images: [],
        ...resolvedTag,
      },
    ]);
    setHowToTaskTextDraft((prev) => ({ ...prev, [howTo.id]: '' }));
    setOpenHowToSubstepInput((prev) => ({ ...prev, [newTaskId]: true }));
  };

  // ── 03 · Funzionamento handlers ──
  const buildCompanionFromExistingSite = (
    chosen: TradingVaultSite,
    tagList: Array<{ name: string; color: string }>
  ): TradingCompanionSite => ({
    id: `comp-site-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    linkedSiteId: chosen.id,
    name: chosen.name,
    url: chosen.url || `https://${chosen.name.toLowerCase().replace(/\s+/g, '')}.local`,
    badge: chosen.badge || chosen.name.slice(0, 2).toUpperCase(),
    color: chosen.color || '#34d399',
    status: chosen.status || 'IN USO',
    kind: 'sito',
    ...toResourceTagFields(tagList),
  });

  const buildCompanionFromExternal = (
    rawUrl: string,
    rawName: string,
    kindOpt: TradingCompanionKind | 'auto',
    desc: string,
    tagList: Array<{ name: string; color: string }>
  ): TradingCompanionSite | null => {
    const finalUrl = normalizeUrlInput(rawUrl);
    if (!finalUrl) return null;
    const cleanName = rawName.trim() || deriveLabelFromUrl(finalUrl);
    const kind = kindOpt === 'auto' ? inferCompanionKind(finalUrl, cleanName) : kindOpt;
    return {
      id: `comp-ext-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      url: finalUrl,
      badge: cleanName.slice(0, 2).toUpperCase(),
      color: kind === 'repo' ? '#38bdf8' : kind === 'mcp' ? '#f59e0b' : '#34d399',
      status: 'IN USO',
      kind,
      description: desc.trim() || undefined,
      ...toResourceTagFields(tagList),
    };
  };

  const handleAddWorkingsItem = () => {
    const cleanTitle = workingsTitleDraft.trim();
    if (!cleanTitle) return;
    const resolvedTag = registerTagIfNew(workingsTagDraft, workingsTagColor);
    const newId = `wrk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setWorkingsItems((prev) => [
      ...prev,
      {
        id: newId,
        title: cleanTitle,
        detail: workingsDetailDraft.trim() || undefined,
        sources: [],
        ...resolvedTag,
      },
    ]);
    setWorkingsTitleDraft('');
    setWorkingsDetailDraft('');
    setWorkingsTagDraft('');
    setAddingSourceForWorkingsId(newId);
  };

  const handleAddWorkingsSource = (workingsId: string) => {
    const finalTags = mergeResourceTagList([], sourceTag, sourceTagColor);
    let created: TradingCompanionSite | null = null;
    if (sourceMode === 'existing') {
      const chosen = allSites.find((s) => s.id === selectedSourceSiteId);
      if (!chosen) return;
      created = buildCompanionFromExistingSite(chosen, finalTags);
    } else {
      created = buildCompanionFromExternal(extSourceUrl, extSourceName, extSourceKind, extSourceDesc, finalTags);
      if (!created) return;
      setExtSourceName('');
      setExtSourceUrl('');
      setExtSourceDesc('');
      setExtSourceKind('auto');
    }
    const newKey = normalizeResourceKey(created);
    setWorkingsItems((prev) =>
      prev.map((item) => {
        if (item.id !== workingsId) return item;
        if (item.sources.some((s) => normalizeResourceKey(s) === newKey)) return item;
        return { ...item, sources: [...item.sources, created!] };
      })
    );
    setSourceTag('');
  };

  // Option A: "+ Crea Task" directly from a Funzionamento item OR one of its sources
  const handleCreateTaskFromWorkingsItem = (item: TradingWorkingsItem) => {
    const resolvedTag = registerTagIfNew(item.tag || '', item.tagColor || '#34d399');
    const newTaskId = `tsk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setTasks((prev) => [
      ...prev,
      {
        id: newTaskId,
        text: item.title,
        done: false,
        sourceId: item.id,
        substeps: [],
        websites: [],
        images: [],
        ...resolvedTag,
      },
    ]);
    openAndFocusSection('tasks');
  };

  const handleCreateTaskFromSource = (source: TradingCompanionSite) => {
    const targetName = name.trim() || 'questo modulo';
    const resolvedTag = registerTagIfNew(source.name, source.color || '#34d399');
    const newTaskId = `tsk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setTasks((prev) => [
      ...prev,
      {
        id: newTaskId,
        text: `Collega ${source.name} a ${targetName}`,
        done: false,
        sourceId: source.id,
        substeps: [],
        websites: [],
        images: [],
        ...resolvedTag,
      },
    ]);
    openAndFocusSection('tasks');
  };

  // ── 04 · Tasks & Sotto-step handlers ──
  const handleAddTask = () => {
    const cleanText = taskText.trim();
    if (!cleanText) return;
    const linkedSource = allWorkingsSources.find((s) => s.id === taskLinkedSourceId);
    const linkedWorkingsItem = workingsItems.find((w) => w.id === taskLinkedSourceId);
    const resolvedTag = registerTagIfNew(
      taskTag || linkedSource?.name || linkedWorkingsItem?.tag || '',
      taskTag ? taskTagColor : linkedSource?.color || linkedWorkingsItem?.tagColor || taskTagColor
    );
    setTasks((prev) => [
      ...prev,
      {
        id: `tsk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text: cleanText,
        done: false,
        sourceId: taskLinkedSourceId || undefined,
        howToId: taskLinkedHowToId || undefined,
        substeps: [],
        websites: [],
        images: [],
        ...resolvedTag,
      },
    ]);
    setTaskText('');
    setTaskTag('');
    setTaskLinkedSourceId('');
    setTaskLinkedHowToId('');
  };

  const handleAddSubstep = (taskId: string) => {
    const clean = (substepDraftByTask[taskId] || '').trim();
    const rawLink = (substepUrlDraftByTask[taskId] || '').trim();
    if (!clean && !rawLink) return;

    const taskRef = tasks.find((t) => t.id === taskId);
    const attachedList: TradingCompanionSite[] = [];
    if (rawLink) {
      const kindOpt = substepKindDraftByTask[taskId] || 'auto';
      const autoTags = taskRef?.tag ? [{ name: taskRef.tag, color: taskRef.tagColor || '#e7c84d' }] : [];
      const built = buildCompanionFromExternal(rawLink, deriveLabelFromUrl(rawLink), kindOpt, '', autoTags);
      if (built) attachedList.push(built);
    }

    const subText = clean || (attachedList[0] ? `Collega ${attachedList[0].name}` : '');
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              substeps: [
                ...(t.substeps || []),
                {
                  id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  text: subText,
                  done: false,
                  websites: attachedList,
                  images: [],
                },
              ],
            }
          : t
      )
    );
    setSubstepDraftByTask((prev) => ({ ...prev, [taskId]: '' }));
    setSubstepUrlDraftByTask((prev) => ({ ...prev, [taskId]: '' }));
    setSubstepKindDraftByTask((prev) => ({ ...prev, [taskId]: 'auto' }));
  };

  const handleAttachInlineLink = () => {
    if (!attachingLinkTarget) return;
    const parentTask = tasks.find((t) => t.id === attachingLinkTarget.taskId);
    const autoTags = parentTask?.tag ? [{ name: parentTask.tag, color: parentTask.tagColor || '#e7c84d' }] : [];
    let created: TradingCompanionSite | null = null;
    if (attachMode === 'existing') {
      const chosen = allSites.find((s) => s.id === attachExistingSiteId);
      if (!chosen) return;
      created = buildCompanionFromExistingSite(chosen, autoTags);
    } else {
      created = buildCompanionFromExternal(attachUrl, attachName, attachKind, '', autoTags);
      if (!created) return;
    }

    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== attachingLinkTarget.taskId) return t;
        if (attachingLinkTarget.kind === 'task') {
          return { ...t, websites: [...(t.websites || []), created!] };
        }
        return {
          ...t,
          substeps: (t.substeps || []).map((sb) =>
            sb.id === attachingLinkTarget.substepId
              ? { ...sb, websites: [...(sb.websites || []), created!] }
              : sb
          ),
        };
      })
    );
    setAttachName('');
    setAttachUrl('');
    setAttachKind('auto');
    setAttachingLinkTarget(null);
  };

  const handleRemoveTaskInlineLink = (taskId: string, linkId: string, substepId?: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        if (!substepId) {
          return { ...t, websites: (t.websites || []).filter((w) => w.id !== linkId) };
        }
        return {
          ...t,
          substeps: (t.substeps || []).map((sb) =>
            sb.id === substepId
              ? { ...sb, websites: (sb.websites || []).filter((w) => w.id !== linkId) }
              : sb
          ),
        };
      })
    );
  };

  // ── 05 · Risorse: Auto-aggregated from Funzionamento + Tasks/Substeps + Manual ──
  const aggregatedResources = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        item: TradingCompanionSite;
        origins: string[];
        manualId?: string;
      }
    >();

    const upsert = (item: TradingCompanionSite, origin: string, manualId?: string) => {
      const key = normalizeResourceKey(item);
      const overrideTags = autoResourceTagOverrides[key];
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          key,
          item: overrideTags ? { ...item, ...toResourceTagFields(overrideTags) } : item,
          origins: [origin],
          manualId,
        });
      } else {
        if (!existing.origins.includes(origin)) existing.origins.push(origin);
        if (manualId && !existing.manualId) existing.manualId = manualId;
        const mergedTags = overrideTags
          ? overrideTags
          : Array.from(
              new Map(
                [...getResourceTags(existing.item), ...getResourceTags(item)].map((t) => [
                  t.name.toLocaleLowerCase(),
                  { name: t.name, color: t.color || '#a3ff12' },
                ])
              ).values()
            );
        existing.item = {
          ...existing.item,
          description: existing.item.description || item.description,
          ...toResourceTagFields(mergedTags),
        };
      }
    };

    workingsItems.forEach((item, wIdx) => {
      (item.sources || []).forEach((src) => upsert(src, `Funzionamento ${wIdx + 1}`));
    });
    tasks.forEach((task, tIdx) => {
      (task.websites || []).forEach((w) => upsert(w, `Task ${tIdx + 1}`));
      (task.substeps || []).forEach((sub, sIdx) => {
        (sub.websites || []).forEach((w) => upsert(w, `Task ${tIdx + 1}.${sIdx + 1}`));
      });
    });
    manualCompanions.forEach((c) => upsert(c, 'Risorse', c.id));

    return [...map.values()];
  }, [workingsItems, tasks, manualCompanions, autoResourceTagOverrides]);

  const handleAddTagToAggregatedResource = (resKey: string, currentItem: TradingCompanionSite, rawTag: string, colorVal: string) => {
    const parts = rawTag.split(',').map((p) => p.trim()).filter(Boolean);
    if (parts.length === 0) return;
    const resolved = parts
      .map((p) => registerTagIfNew(p, colorVal))
      .filter((r): r is { tag: string; tagColor?: string } => Boolean(r.tag))
      .map((r) => ({ name: r.tag, color: r.tagColor || colorVal }));
    if (resolved.length === 0) return;

    const current = getResourceTags(currentItem).map((t) => ({
      name: t.name,
      color: t.color || (isRepositoryCompanion(currentItem) ? '#38bdf8' : '#a3ff12'),
    }));
    const seen = new Set(current.map((t) => t.name.toLocaleLowerCase()));
    const merged = [...current];
    for (const entry of resolved) {
      if (!seen.has(entry.name.toLocaleLowerCase())) {
        seen.add(entry.name.toLocaleLowerCase());
        merged.push(entry);
      }
    }
    setAutoResourceTagOverrides((prev) => ({ ...prev, [resKey]: merged }));
    setManualCompanions((prev) =>
      prev.map((c) => (normalizeResourceKey(c) === resKey ? { ...c, ...toResourceTagFields(merged) } : c))
    );
    setItemTagDrafts((prev) => ({ ...prev, [resKey]: '' }));
  };

  const handleRemoveTagFromAggregatedResource = (resKey: string, currentItem: TradingCompanionSite, tagName: string) => {
    const targetLower = tagName.trim().toLocaleLowerCase();
    const next = getResourceTags(currentItem)
      .filter((t) => t.name.trim().toLocaleLowerCase() !== targetLower)
      .map((t) => ({
        name: t.name,
        color: t.color || (isRepositoryCompanion(currentItem) ? '#38bdf8' : '#a3ff12'),
      }));
    setAutoResourceTagOverrides((prev) => ({ ...prev, [resKey]: next }));
    setManualCompanions((prev) =>
      prev.map((c) => (normalizeResourceKey(c) === resKey ? { ...c, ...toResourceTagFields(next) } : c))
    );
  };

  const handleAddRepo = () => {
    const finalTags = mergeResourceTagList(repoTags, repoTag, repoTagColor);
    const created = buildCompanionFromExternal(repoUrl, repoName, 'repo', repoDesc, finalTags);
    if (!created) return;
    setManualCompanions((prev) => [...prev, created]);
    setRepoName('');
    setRepoUrl('');
    setRepoDesc('');
    setRepoTag('');
    setRepoTags([]);
  };

  const handleAddWebsite = () => {
    const finalTags = mergeResourceTagList(webTags, webTag, webTagColor);
    if (webMode === 'existing') {
      const chosen = allSites.find((s) => s.id === selectedExistingSiteId);
      if (!chosen) return;
      setManualCompanions((prev) => [...prev, buildCompanionFromExistingSite(chosen, finalTags)]);
      setWebTag('');
      setWebTags([]);
    } else {
      const created = buildCompanionFromExternal(extWebUrl, extWebName, 'auto', extWebDesc, finalTags);
      if (!created) return;
      setManualCompanions((prev) => [...prev, created]);
      setExtWebName('');
      setExtWebUrl('');
      setExtWebDesc('');
      setWebTag('');
      setWebTags([]);
    }
  };

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const uploadedUrl = await uploadImageFile(file);
      const finalTags = mergeResourceTagList(photoTags, photoTag, photoTagColor);
      setImages((prev) => [
        ...prev,
        {
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          url: uploadedUrl,
          caption: photoCaption.trim() || file.name.replace(/\.[^.]+$/, ''),
          ...toResourceTagFields(finalTags),
        },
      ]);
      setPhotoCaption('');
      setPhotoTag('');
      setPhotoTags([]);
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleAddTagToExistingPhoto = (imgId: string, rawTag: string, colorVal: string) => {
    const parts = rawTag.split(',').map((p) => p.trim()).filter(Boolean);
    if (parts.length === 0) return;
    const resolved = parts
      .map((p) => registerTagIfNew(p, colorVal))
      .filter((r): r is { tag: string; tagColor?: string } => Boolean(r.tag))
      .map((r) => ({ name: r.tag, color: r.tagColor || colorVal }));
    if (resolved.length === 0) return;
    setImages((prev) =>
      prev.map((img) => {
        if (img.id !== imgId) return img;
        const current = getResourceTags(img).map((t) => ({ name: t.name, color: t.color || '#c084fc' }));
        const seen = new Set(current.map((t) => t.name.toLocaleLowerCase()));
        const merged = [...current];
        for (const entry of resolved) {
          if (!seen.has(entry.name.toLocaleLowerCase())) {
            seen.add(entry.name.toLocaleLowerCase());
            merged.push(entry);
          }
        }
        return { ...img, ...toResourceTagFields(merged) };
      })
    );
    setItemTagDrafts((prev) => ({ ...prev, [imgId]: '' }));
  };

  const handleRemoveTagFromExistingPhoto = (imgId: string, tagName: string) => {
    const targetLower = tagName.trim().toLocaleLowerCase();
    setImages((prev) =>
      prev.map((img) => {
        if (img.id !== imgId) return img;
        const next = getResourceTags(img)
          .filter((t) => t.name.trim().toLocaleLowerCase() !== targetLower)
          .map((t) => ({ name: t.name, color: t.color || '#c084fc' }));
        return { ...img, ...toResourceTagFields(next) };
      })
    );
  };

  // ── 06 · Note handlers ──
  const handleAddNote = () => {
    const clean = noteText.trim();
    if (!clean) return;
    const resolvedTag = registerTagIfNew(noteTag, noteTagColor);
    setNotes((prev) => [
      ...prev,
      {
        id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        dateLabel: noteLabel.trim() || 'Oggi',
        tone: noteTone,
        text: clean,
        ...resolvedTag,
      },
    ]);
    setNoteText('');
    setNoteTag('');
  };

  const canSubmit = name.trim().length > 0 && (mode !== 'website' || url.trim().length > 0);

  const handleFinalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    // Apply any tag overrides cleanly back into workingsSources, tasks/substeps, and final companions
    const applyOverride = (item: TradingCompanionSite): TradingCompanionSite => {
      const ov = autoResourceTagOverrides[normalizeResourceKey(item)];
      return ov ? { ...item, ...toResourceTagFields(ov) } : item;
    };

    const finalHowTos: TradingSectionHowToItem[] = howTos.map((h) => {
      const pendingStepText = (howToStepTextDraft[h.id] || '').trim();
      const pendingStepCmd = (howToStepCmdDraft[h.id] || '').trim();
      if (!pendingStepText) return h;
      return {
        ...h,
        steps: [
          ...(h.steps || []),
          {
            id: `hst-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            text: pendingStepText,
            ...(pendingStepCmd ? { command: pendingStepCmd } : {}),
          },
        ],
      };
    });
    const pendingHowToTitle = howToTitle.trim();
    if (pendingHowToTitle) {
      const resolvedPendingTag = registerTagIfNew(howToTag, howToTagColor);
      finalHowTos.push({
        id: `howto-${Date.now()}-pending`,
        title: pendingHowToTitle,
        command: howToCommand.trim() || undefined,
        detail: howToDetail.trim() || undefined,
        steps: [],
        ...resolvedPendingTag,
      });
    }

    const finalWorkingsItems: TradingWorkingsItem[] = workingsItems.map((item) => ({
      ...item,
      sources: (item.sources || []).map(applyOverride),
    }));
    const pendingTitle = workingsTitleDraft.trim();
    if (pendingTitle) {
      finalWorkingsItems.push({
        id: `wrk-${Date.now()}-pending`,
        title: pendingTitle,
        detail: workingsDetailDraft.trim() || undefined,
        sources: [],
      });
    }
    const pendingHowToTasks: TradingChecklistItem[] = [];
    finalHowTos.forEach((h) => {
      const draftTask = (howToTaskTextDraft[h.id] || '').trim();
      if (!draftTask) return;
      pendingHowToTasks.push({
        id: `tsk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text: draftTask,
        done: false,
        howToId: h.id,
        substeps: [],
        websites: [],
        images: [],
        ...(h.tag ? { tag: h.tag, tagColor: h.tagColor || '#50a9ee' } : {}),
      });
    });
    const finalTasks = [...tasks, ...pendingHowToTasks].map((t) => ({
      ...t,
      websites: (t.websites || []).map(applyOverride),
      substeps: (t.substeps || []).map((sb) => ({
        ...sb,
        websites: (sb.websites || []).map(applyOverride),
      })),
    }));

    const finalCompanions = aggregatedResources.map((entry) => entry.item);
    const workings: TradingWorkingsConfig | undefined =
      finalWorkingsItems.length > 0
        ? { summary: '', sources: [], items: finalWorkingsItems }
        : undefined;

    onSubmit({
      mode,
      targetSiteId: targetSite?.id,
      parentFolderId: !isSiteMode ? parentFolderId : null,
      name: name.trim(),
      url: url.trim(),
      description: description.trim(),
      color,
      cardCount: normalizeCardCount(cardCountDraft),
      cardSlot:
        !isSiteMode && parentCardContext
          ? normalizeCardSlot(cardSlot, parentCardContext.cardCount)
          : undefined,
      coverImageUrl: coverImageUrl || undefined,
      coverSourceUrl: coverSourceUrl || undefined,
      tags,
      howTos: finalHowTos,
      workings,
      tasks: finalTasks,
      companions: finalCompanions,
      images,
      notes,
    });
  };

  const modeTitle =
    mode === 'project'
      ? 'Nuovo Project'
      : mode === 'website'
        ? 'Nuovo Website'
        : effectiveFolderDepth >= 2
          ? 'Nuova Card/Option'
          : effectiveFolderDepth === 1
            ? 'Nuova Card'
            : 'Nuova Sezione';

  const modeSubtitle = isSiteMode
    ? 'Identità & Copertina → Come usarlo → Funzionamento → Tasks → Risorse (auto) → Note'
    : `Dentro ${targetSite?.name || 'Project'} · Attiva e compila solo i blocchi che ti servono`;

  const totalAutoResources = aggregatedResources.length;
  const totalReposCount = aggregatedResources.filter((r) => isRepositoryCompanion(r.item)).length;
  const totalWebsitesCount = aggregatedResources.filter((r) => !isRepositoryCompanion(r.item)).length;

  return (
    <div className="cef-backdrop" role="dialog" aria-modal="true" aria-label={modeTitle}>
      <form
        className="cef-shell"
        onSubmit={handleFinalSubmit}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.target as HTMLElement)?.tagName === 'INPUT') {
            e.preventDefault();
          }
        }}
      >
        {/* Top Sticky Header */}
        <header className="cef-topbar">
          <div className="cef-topbar-left">
            <span className="cef-mode-pill">
              <Plus size={13} /> {modeTitle}
            </span>
            <span className="cef-topbar-sub">{modeSubtitle}</span>
          </div>
          <button type="button" className="cef-close-btn" onClick={onCancel} aria-label="Chiudi form">
            <X size={16} />
          </button>
        </header>

        {/* Modular Quick-Toggle Bar */}
        <nav className="cef-module-bar" aria-label="Sezioni opzionali del form">
          <span className="cef-module-bar-label">Moduli opzionali:</span>
          {(
            [
              { key: 'howto', num: '02', label: 'Come usarlo', count: howTos.length, cls: 'is-howto' },
              {
                key: 'funzionamento',
                num: '03',
                label: 'Funzionamento',
                count: workingsItems.length,
                cls: 'is-funzionamento',
              },
              { key: 'tasks', num: '04', label: 'Tasks', count: tasks.length, cls: 'is-tasks' },
              {
                key: 'resources',
                num: '05',
                label: 'Risorse',
                count: totalAutoResources + images.length,
                cls: 'is-resources',
              },
              { key: 'notes', num: '06', label: 'Note', count: notes.length, cls: 'is-notes' },
            ] as const
          ).map((mod) => {
            const active = openSections[mod.key];
            return (
              <button
                key={mod.key}
                type="button"
                className={`cef-module-chip ${mod.cls} ${active ? 'is-active' : ''}`}
                aria-pressed={active}
                onClick={() => {
                  if (!active) openAndFocusSection(mod.key);
                  else toggleSection(mod.key);
                }}
              >
                <span className="cef-module-num">{mod.num}</span>
                <span>{mod.label}</span>
                {mod.count > 0 && <span className="cef-module-cnt">{mod.count}</span>}
              </button>
            );
          })}
        </nav>

        {/* Scrollable Ordered Form Body */}
        <div className="cef-scroll">
          {/* 01 · IDENTITÀ, DESCRIZIONE, COPERTINA & TAG */}
          <section className="cef-card is-identity">
            <div className="cef-card-head">
              <div className="cef-card-title">
                <span className="cef-step-num">01</span>
                <Folder size={15} />
                <h3>Identità, Descrizione &amp; Copertina</h3>
              </div>
            </div>
            <div className="cef-card-body">
              <div className="cef-row">
                <input
                  type="text"
                  className="cef-input is-grow"
                  required
                  autoFocus
                  placeholder={
                    mode === 'project'
                      ? 'Nome del Project (es. SIGNALS trade, ORBIT777...) *'
                      : mode === 'website'
                        ? 'Nome del Website (es. LuxAlgo, CoinGPT...) *'
                        : effectiveFolderDepth >= 2
                          ? 'Nome della Card/Option (es. Weather LIVE, Filtro RSI...) *'
                          : effectiveFolderDepth === 1
                            ? 'Nome della Card (es. Top 4 cards, Signals list...) *'
                            : 'Nome della Sezione (es. Planning, Dashboard, Scanner...) *'
                  }
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                {mode === 'website' && (
                  <input
                    type="text"
                    className="cef-input is-grow"
                    required
                    placeholder="URL del sito (es. https://app.luxalgo.com) *"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                  />
                )}
                {!isSiteMode && allFolders.length > 0 && (
                  <select
                    className="cef-select"
                    value={parentFolderId || ''}
                    onChange={(e) => {
                      const nextParentId = e.target.value || null;
                      setParentFolderId(nextParentId);
                      setCardSlot(null);
                    }}
                    aria-label="Contenitore padre"
                  >
                    <option value="">Sezione principale (livello 1)</option>
                    {allFolders.map((rf) => (
                      <option key={rf.id} value={rf.id}>
                        {rf.isChild ? `Card: ${rf.title}` : `Sezione: ${rf.title}`}
                      </option>
                    ))}
                  </select>
                )}
                <div className="cef-swatches" role="group" aria-label="Colore identificativo">
                  {TRADING_COLOR_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      className={`cef-swatch ${color === hex ? 'is-active' : ''}`}
                      style={{ background: hex }}
                      onClick={() => setColor(hex)}
                      aria-label={`Colore ${hex}`}
                    />
                  ))}
                </div>
              </div>

              <textarea
                className="cef-textarea"
                rows={2}
                placeholder="Descrizione: cosa fa, cosa riceve, che output produce (es. riceve signals da website e app, crea una lista con dati, punteggio finale e classifica trade consigliati)..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />

              {/* Card / Option Count (for Project/Website/Sezione/Card) & Parent Slot Confirmation */}
              {(effectiveFolderDepth < 2 || parentCardContext) && (
              <div className="cef-cards-config-box">
                {effectiveFolderDepth < 2 && (
                <div className="cef-row cef-cards-count-row">
                  <span className="cef-inline-label">
                    <Layers size={13} />{' '}
                    {effectiveFolderDepth === 1
                      ? 'Quante Card/Option contiene (opzionale):'
                      : 'Quante Card contiene (opzionale):'}
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={24}
                    className="cef-input cef-card-count-input"
                    placeholder="es. 4"
                    value={cardCountDraft}
                    onChange={(e) => setCardCountDraft(e.target.value)}
                    aria-label={
                      effectiveFolderDepth === 1
                        ? 'Numero di Card/Option previste'
                        : 'Numero di card previste'
                    }
                  />
                  <div className="cef-card-quick-nums" role="group" aria-label="Scelta rapida numero">
                    {[2, 3, 4, 6].map((n) => {
                      const isActive = normalizeCardCount(cardCountDraft) === n;
                      return (
                        <button
                          key={n}
                          type="button"
                          className={`cef-pill-toggle ${isActive ? 'is-active' : ''}`}
                          onClick={() => setCardCountDraft(isActive ? '' : String(n))}
                        >
                          {n} {effectiveFolderDepth === 1 ? 'opt' : 'card'}
                        </button>
                      );
                    })}
                    {cardCountDraft && (
                      <button
                        type="button"
                        className="cef-pill-toggle"
                        onClick={() => setCardCountDraft('')}
                        title="Rimuovi numero"
                      >
                        Nessuna
                      </button>
                    )}
                  </div>
                </div>
                )}

                {parentCardContext && (
                  <div className="cef-card-slot-picker">
                    <div className="cef-card-slot-head">
                      <span className="cef-inline-label">
                        <Check size={13} /> Conferma se è una delle {parentCardContext.cardCount}{' '}
                        {parentCardContext.slotPrefix === 'Option' ? 'Card/Option' : 'Card'} di «{parentCardContext.parentName}»:
                      </span>
                      {cardSlot && (
                        <span className="cef-card-slot-confirmed">
                          ✓ {parentCardContext.slotPrefix} {cardSlot}/{parentCardContext.cardCount} confermata
                        </span>
                      )}
                    </div>
                    <div className="cef-card-slot-pills" role="group" aria-label="Seleziona slot">
                      <button
                        type="button"
                        className={`cef-slot-pill ${cardSlot === null ? 'is-active' : ''}`}
                        onClick={() => setCardSlot(null)}
                      >
                        Nessuna
                      </button>
                      {parentCardContext.slots.map(({ slot, section }) => {
                        const isSelected = cardSlot === slot;
                        const isOccupied = Boolean(section);
                        return (
                          <button
                            key={slot}
                            type="button"
                            className={`cef-slot-pill ${isSelected ? 'is-active is-confirmed' : ''} ${isOccupied ? 'is-occupied' : ''}`}
                            onClick={() => setCardSlot(isSelected ? null : slot)}
                            title={
                              section
                                ? `Attualmente assegnata a "${section.title}" — clicca per assegnare qui`
                                : `Conferma come ${parentCardContext.slotPrefix} ${slot} di ${parentCardContext.cardCount}`
                            }
                          >
                            {isSelected && <Check size={11} />}
                            <span>{parentCardContext.slotPrefix} {slot}</span>
                            {section && <span className="cef-slot-owner">· {section.title}</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
              )}

              {/* Cover: Upload Image OR URL / Website Screenshot */}
              <div className="cef-cover-box">
                <div className="cef-row">
                  <span className="cef-inline-label">
                    <ImageIcon size={13} /> Copertina (opzionale):
                  </span>
                  <button
                    type="button"
                    className={`cef-pill-toggle ${coverMode === 'upload' ? 'is-active' : ''}`}
                    onClick={() => setCoverMode('upload')}
                  >
                    Carica immagine
                  </button>
                  <button
                    type="button"
                    className={`cef-pill-toggle ${coverMode === 'url' ? 'is-active' : ''}`}
                    onClick={() => setCoverMode('url')}
                  >
                    URL / Link sito
                  </button>
                </div>

                {coverMode === 'upload' ? (
                  <div key="cover-upload-pane" className="cef-cover-row">
                    <input
                      key="cover-file-input"
                      ref={coverInputRef}
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => void handleUploadCover(e)}
                    />
                    <button
                      type="button"
                      className="cef-btn-outline"
                      disabled={uploadingCover}
                      onClick={() => coverInputRef.current?.click()}
                    >
                      <ImageIcon size={14} /> {uploadingCover ? 'Caricamento…' : '+ Carica file immagine'}
                    </button>
                  </div>
                ) : (
                  <div key="cover-url-pane" className="cef-row">
                    <input
                      key="cover-url-input"
                      type="text"
                      className="cef-input is-grow"
                      placeholder="Incolla URL immagine diretta (.png/.jpg) oppure link di un sito (https://...)"
                      value={coverUrlDraft}
                      onChange={(e) => setCoverUrlDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleApplyCoverUrl(true);
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="cef-btn-outline"
                      disabled={uploadingCover || !coverUrlDraft.trim()}
                      onClick={() => void handleApplyCoverUrl(false)}
                      title="Usa direttamente questo URL come immagine"
                    >
                      <Link2 size={13} /> Usa URL
                    </button>
                    <button
                      type="button"
                      className="cef-btn-primary-sm"
                      disabled={uploadingCover || !coverUrlDraft.trim()}
                      onClick={() => void handleApplyCoverUrl(true)}
                      title="Cattura screenshot automatico del sito"
                    >
                      <Camera size={13} /> {uploadingCover ? 'Cattura…' : 'Cattura sito'}
                    </button>
                  </div>
                )}

                {coverError && <p className="cef-error-msg">{coverError}</p>}

                {coverImageUrl && (
                  <div className="cef-cover-preview">
                    <img src={coverImageUrl} alt="Anteprima copertina" loading="lazy" decoding="async" />
                    {coverSourceUrl && <span className="cef-cover-source-pill">{deriveLabelFromUrl(coverSourceUrl)}</span>}
                    <button
                      type="button"
                      className="cef-mini-del"
                      onClick={() => {
                        setCoverImageUrl('');
                        setCoverSourceUrl('');
                      }}
                      title="Rimuovi copertina"
                    >
                      <X size={12} />
                    </button>
                  </div>
                )}
              </div>

              {/* Tags creator */}
              <div className="cef-tags-box">
                <div className="cef-row">
                  <span className="cef-inline-label">
                    <Tag size={13} /> Tag:
                  </span>
                  <input
                    type="text"
                    className="cef-input cef-input-sm"
                    placeholder="Nuovo tag (es. Signals, MCP)..."
                    value={tagDraftName}
                    onChange={(e) => setTagDraftName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTag();
                      }
                    }}
                  />
                  <input
                    type="color"
                    className="cef-color-input"
                    value={tagDraftColor}
                    onChange={(e) => setTagDraftColor(e.target.value)}
                    title="Colore tag"
                  />
                  <button type="button" className="cef-btn-outline" onClick={handleAddTag}>
                    <Plus size={12} /> Aggiungi Tag
                  </button>
                </div>
                {availableTags.length > 0 && (
                  <div className="cef-tags-list">
                    {availableTags.map((t) => (
                      <span
                        key={t.name}
                        className="cef-tag-pill"
                        style={{ '--cef-tag': t.color } as React.CSSProperties}
                      >
                        <span className="cef-tag-dot" />
                        {t.name}
                        {tags.some((nt) => nt.name.toLocaleLowerCase() === t.name.toLocaleLowerCase()) && (
                          <button
                            type="button"
                            onClick={() =>
                              setTags((prev) =>
                                prev.filter((nt) => nt.name.toLocaleLowerCase() !== t.name.toLocaleLowerCase())
                              )
                            }
                            aria-label={`Rimuovi tag ${t.name}`}
                          >
                            <X size={10} />
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* 02 · COME USARLO */}
          <section id="cef-sec-howto" className={`cef-card is-howto ${openSections.howto ? '' : 'is-collapsed'}`}>
            <div className="cef-card-head">
              <button type="button" className="cef-card-toggle" onClick={() => toggleSection('howto')}>
                {openSections.howto ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                <span className="cef-step-num">02</span>
                <Zap size={15} />
                <h3>Come usarlo ({howTos.length})</h3>
                <span className="cef-card-hint">Motivo d&apos;uso, steps e task collegati</span>
              </button>
              {openSections.howto && (
                <label className="cef-checkbox-pill">
                  <input
                    type="checkbox"
                    checked={autoCreateLinkedTask}
                    onChange={(e) => setAutoCreateLinkedTask(e.target.checked)}
                  />
                  <span>Crea anche Task collegata</span>
                </label>
              )}
            </div>
            {openSections.howto && (
              <div className="cef-card-body">
                <div className="cef-row">
                  <input
                    type="text"
                    className="cef-input is-grow"
                    placeholder="Motivo / a cosa lo usi (es. Open a trade) *"
                    value={howToTitle}
                    onChange={(e) => setHowToTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddHowTo();
                      }
                    }}
                  />
                  <input
                    type="text"
                    className="cef-input"
                    placeholder="Comando / filtro (opz.)"
                    value={howToCommand}
                    onChange={(e) => setHowToCommand(e.target.value)}
                  />
                  <input
                    type="text"
                    className="cef-input is-grow"
                    placeholder="Dettaglio / nota (opz.)"
                    value={howToDetail}
                    onChange={(e) => setHowToDetail(e.target.value)}
                  />
                  <input
                    type="text"
                    className="cef-input cef-input-xs"
                    placeholder="Tag (opz.)"
                    value={howToTag}
                    onChange={(e) => setHowToTag(e.target.value)}
                  />
                  {availableTags.length > 0 && (
                    <select
                      className="cef-select cef-select-sm"
                      value=""
                      onChange={(e) => {
                        const picked = availableTags.find((t) => t.name === e.target.value);
                        if (picked) {
                          setHowToTag(picked.name);
                          setHowToTagColor(picked.color);
                        }
                      }}
                    >
                      <option value="">Tag</option>
                      {availableTags.map((t) => (
                        <option key={t.name} value={t.name}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <input
                    type="color"
                    className="cef-color-input"
                    value={howToTagColor}
                    onChange={(e) => setHowToTagColor(e.target.value)}
                  />
                  <button type="button" className="cef-btn-primary-sm" onClick={handleAddHowTo}>
                    <Plus size={12} /> Aggiungi
                  </button>
                </div>
                {howTos.length > 0 && (
                  <div className="cef-items-list">
                    {howTos.map((h, idx) => {
                      const steps = h.steps || [];
                      const linkedTasks = tasks.filter((t) => t.howToId === h.id);
                      const showStepsPanel = Boolean(openHowToStepAdder[h.id]) || steps.length > 0;
                      const showTasksPanel = Boolean(openHowToTaskAdder[h.id]) || linkedTasks.length > 0;
                      return (
                        <div key={h.id} className="cef-howto-card-item">
                          <div className="cef-item-row">
                            <span className="cef-order-badge">#{idx + 1}</span>
                            <strong className="cef-item-title">{h.title}</strong>
                            {h.command && <code className="cef-code-pill">{h.command}</code>}
                            {h.detail && <span className="cef-item-muted">{h.detail}</span>}
                            {h.tag && (
                              <span
                                className="cef-tag-pill"
                                style={{ '--cef-tag': h.tagColor || '#50a9ee' } as React.CSSProperties}
                              >
                                <span className="cef-tag-dot" />
                                {h.tag}
                              </span>
                            )}
                            {steps.length > 0 && (
                              <span className="cef-origin-pill is-blue">{steps.length} step</span>
                            )}
                            {linkedTasks.length > 0 && (
                              <span className="cef-link-badge">
                                <CheckSquare size={11} /> {linkedTasks.length} task
                              </span>
                            )}
                            <button
                              type="button"
                              className="cef-mini-link-btn"
                              onClick={() =>
                                setOpenHowToStepAdder((prev) => ({ ...prev, [h.id]: !prev[h.id] }))
                              }
                              title="Aggiungi o gestisci gli steps di questo motivo"
                            >
                              <Plus size={11} /> Step
                            </button>
                            <button
                              type="button"
                              className="cef-source-task-btn"
                              onClick={() =>
                                setOpenHowToTaskAdder((prev) => ({ ...prev, [h.id]: !prev[h.id] }))
                              }
                              title={`Crea task con sotto-task per "${h.title}"`}
                            >
                              <Plus size={11} /> Task
                            </button>
                            <button
                              type="button"
                              className="cef-mini-del"
                              onClick={() => {
                                setHowTos((prev) => prev.filter((x) => x.id !== h.id));
                                setTasks((prev) =>
                                  prev.map((t) => (t.howToId === h.id ? { ...t, howToId: undefined } : t))
                                );
                              }}
                              title="Rimuovi motivo"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>

                          {/* STEPS del motivo */}
                          {showStepsPanel && (
                            <div className="cef-howto-subpanel is-steps">
                              <div className="cef-howto-subpanel-head">
                                <span className="cef-howto-subpanel-label">STEPS</span>
                              </div>
                              {steps.length > 0 && (
                                <div className="cef-howto-steps-list">
                                  {steps.map((st, sIdx) => (
                                    <div key={st.id} className="cef-howto-step-row">
                                      <span className="cef-howto-step-num">{sIdx + 1}.</span>
                                      <span className="cef-howto-step-text">{st.text}</span>
                                      {st.command && <code className="cef-code-pill">{st.command}</code>}
                                      <button
                                        type="button"
                                        className="cef-mini-del"
                                        onClick={() => handleDeleteHowToStep(h.id, st.id)}
                                        aria-label={`Rimuovi step ${sIdx + 1}`}
                                      >
                                        <X size={11} />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                              {openHowToStepAdder[h.id] && (
                                <div className="cef-row">
                                  <input
                                    type="text"
                                    className="cef-input cef-input-xs is-grow"
                                    placeholder="Aggiungi step (es. Apri grafico e verifica trend)..."
                                    value={howToStepTextDraft[h.id] || ''}
                                    onChange={(e) =>
                                      setHowToStepTextDraft((prev) => ({ ...prev, [h.id]: e.target.value }))
                                    }
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleAddHowToStep(h.id);
                                      }
                                    }}
                                  />
                                  <input
                                    type="text"
                                    className="cef-input cef-input-xs"
                                    placeholder="Comando (opz.)"
                                    value={howToStepCmdDraft[h.id] || ''}
                                    onChange={(e) =>
                                      setHowToStepCmdDraft((prev) => ({ ...prev, [h.id]: e.target.value }))
                                    }
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleAddHowToStep(h.id);
                                      }
                                    }}
                                  />
                                  <button
                                    type="button"
                                    className="cef-btn-outline"
                                    onClick={() => handleAddHowToStep(h.id)}
                                  >
                                    <Plus size={11} /> Step
                                  </button>
                                </div>
                              )}
                            </div>
                          )}

                          {/* TASK COLLEGATE con SOTTO-TASK (sincronizzate con 04 · Tasks) */}
                          {showTasksPanel && (
                            <div className="cef-howto-subpanel is-tasks">
                              <div className="cef-howto-subpanel-head">
                                <span className="cef-howto-subpanel-label is-gold">
                                  TASK COLLEGATE (sincronizzate anche in 04 · Tasks)
                                </span>
                              </div>
                              {linkedTasks.length > 0 && (
                                <div className="cef-howto-tasks-list">
                                  {linkedTasks.map((task, ltIdx) => {
                                    const substeps = task.substeps || [];
                                    const showSubInput = Boolean(openHowToSubstepInput[task.id]);
                                    return (
                                      <div key={task.id} className="cef-howto-task-block">
                                        <div className="cef-howto-task-row">
                                          <span className="cef-order-badge is-gold">{ltIdx + 1}</span>
                                          <strong className="cef-item-title">{task.text}</strong>
                                          {substeps.length > 0 && (
                                            <span className="cef-origin-pill">{substeps.length} sotto-task</span>
                                          )}
                                          <button
                                            type="button"
                                            className="cef-mini-link-btn"
                                            onClick={() =>
                                              setOpenHowToSubstepInput((prev) => ({
                                                ...prev,
                                                [task.id]: !prev[task.id],
                                              }))
                                            }
                                            title="Aggiungi sotto-task a questa task"
                                          >
                                            <Plus size={10} /> Sotto-task
                                          </button>
                                          <button
                                            type="button"
                                            className="cef-mini-del"
                                            onClick={() =>
                                              setTasks((prev) => prev.filter((x) => x.id !== task.id))
                                            }
                                            aria-label={`Elimina task ${task.text}`}
                                          >
                                            <Trash2 size={11} />
                                          </button>
                                        </div>

                                        {(substeps.length > 0 || showSubInput) && (
                                          <div className="cef-substeps">
                                            {substeps.map((sub, sIdx) => (
                                              <div key={sub.id} className="cef-substep-row">
                                                <span className="cef-substep-num">
                                                  {ltIdx + 1}.{sIdx + 1}
                                                </span>
                                                <span className="cef-substep-label">{sub.text}</span>
                                                {(sub.websites || []).map((w) => (
                                                  <span key={w.id} className="cef-inline-link-pill">
                                                    {isRepositoryCompanion(w) ? (
                                                      <GitBranch size={10} />
                                                    ) : (
                                                      <Globe size={10} />
                                                    )}
                                                    <span>{w.name}</span>
                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        handleRemoveTaskInlineLink(task.id, w.id, sub.id)
                                                      }
                                                      aria-label={`Rimuovi ${w.name}`}
                                                    >
                                                      <X size={9} />
                                                    </button>
                                                  </span>
                                                ))}
                                                <button
                                                  type="button"
                                                  className="cef-mini-del"
                                                  onClick={() =>
                                                    setTasks((prev) =>
                                                      prev.map((x) =>
                                                        x.id === task.id
                                                          ? {
                                                              ...x,
                                                              substeps: (x.substeps || []).filter(
                                                                (s) => s.id !== sub.id
                                                              ),
                                                            }
                                                          : x
                                                      )
                                                    )
                                                  }
                                                  aria-label={`Rimuovi sotto-task ${sub.text}`}
                                                >
                                                  <X size={11} />
                                                </button>
                                              </div>
                                            ))}

                                            {showSubInput && (
                                              <div className="cef-substep-add">
                                                <span className="cef-substep-num is-muted">
                                                  {ltIdx + 1}.{substeps.length + 1}
                                                </span>
                                                <input
                                                  type="text"
                                                  className="cef-input cef-input-xs is-grow"
                                                  placeholder="Nuovo sotto-task (es. Collega webhook)..."
                                                  value={substepDraftByTask[task.id] || ''}
                                                  onChange={(e) =>
                                                    setSubstepDraftByTask((prev) => ({
                                                      ...prev,
                                                      [task.id]: e.target.value,
                                                    }))
                                                  }
                                                  onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                      e.preventDefault();
                                                      handleAddSubstep(task.id);
                                                    }
                                                  }}
                                                />
                                                <input
                                                  type="text"
                                                  className="cef-input cef-input-xs"
                                                  placeholder="URL opz."
                                                  value={substepUrlDraftByTask[task.id] || ''}
                                                  onChange={(e) =>
                                                    setSubstepUrlDraftByTask((prev) => ({
                                                      ...prev,
                                                      [task.id]: e.target.value,
                                                    }))
                                                  }
                                                  onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                      e.preventDefault();
                                                      handleAddSubstep(task.id);
                                                    }
                                                  }}
                                                />
                                                <button
                                                  type="button"
                                                  className="cef-btn-outline"
                                                  onClick={() => handleAddSubstep(task.id)}
                                                >
                                                  <Plus size={11} /> Sotto-task
                                                </button>
                                              </div>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                              {openHowToTaskAdder[h.id] && (
                                <div className="cef-row">
                                  <input
                                    type="text"
                                    className="cef-input cef-input-xs is-grow"
                                    placeholder={`Nuova task per "${h.title}"...`}
                                    value={howToTaskTextDraft[h.id] || ''}
                                    onChange={(e) =>
                                      setHowToTaskTextDraft((prev) => ({ ...prev, [h.id]: e.target.value }))
                                    }
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleAddTaskForHowTo(h);
                                      }
                                    }}
                                  />
                                  <button
                                    type="button"
                                    className="cef-source-task-btn cef-btn-h30"
                                    onClick={() => handleAddTaskForHowTo(h)}
                                  >
                                    <Plus size={11} /> Task
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 03 · FUNZIONAMENTO (Multipli funzionamenti, ciascuno con le sue sorgenti e "+ Crea Task") */}
          <section
            id="cef-sec-funzionamento"
            className={`cef-card is-funzionamento ${openSections.funzionamento ? '' : 'is-collapsed'}`}
          >
            <div className="cef-card-head">
              <button type="button" className="cef-card-toggle" onClick={() => toggleSection('funzionamento')}>
                {openSections.funzionamento ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                <span className="cef-step-num">03</span>
                <Cpu size={15} />
                <h3>Funzionamento ({workingsItems.length})</h3>
                <span className="cef-card-hint">Puoi aggiungere più funzionamenti · ogni sorgente va in Risorse</span>
              </button>
            </div>
            {openSections.funzionamento && (
              <div className="cef-card-body">
                {/* Add new Funzionamento row */}
                <div className="cef-row">
                  <input
                    type="text"
                    className="cef-input is-grow"
                    placeholder="Nuovo funzionamento (es. Riceve signals da..., Calcola punteggio, Invia alert...) *"
                    value={workingsTitleDraft}
                    onChange={(e) => setWorkingsTitleDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddWorkingsItem();
                      }
                    }}
                  />
                  <input
                    type="text"
                    className="cef-input is-grow"
                    placeholder="Dettaglio / nota (opz.)"
                    value={workingsDetailDraft}
                    onChange={(e) => setWorkingsDetailDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddWorkingsItem();
                      }
                    }}
                  />
                  <input
                    type="text"
                    className="cef-input cef-input-xs"
                    placeholder="Tag (opz.)"
                    value={workingsTagDraft}
                    onChange={(e) => setWorkingsTagDraft(e.target.value)}
                  />
                  <input
                    type="color"
                    className="cef-color-input"
                    value={workingsTagColor}
                    onChange={(e) => setWorkingsTagColor(e.target.value)}
                  />
                  <button type="button" className="cef-btn-primary-sm" onClick={handleAddWorkingsItem}>
                    <Plus size={12} /> Aggiungi Funzionamento
                  </button>
                </div>

                {/* List of Funzionamenti */}
                {workingsItems.length > 0 && (
                  <div className="cef-items-list">
                    {workingsItems.map((wItem, wIdx) => {
                      const isAddingSrcHere = addingSourceForWorkingsId === wItem.id;
                      const itemTasksCount = tasks.filter((t) => t.sourceId === wItem.id).length;
                      return (
                        <div key={wItem.id} className="cef-workings-card-item">
                          <div className="cef-item-row">
                            <span className="cef-order-badge is-emerald">{wIdx + 1}</span>
                            <strong className="cef-item-title">{wItem.title}</strong>
                            {wItem.detail && <span className="cef-item-muted">{wItem.detail}</span>}
                            {wItem.tag && (
                              <span
                                className="cef-tag-pill"
                                style={{ '--cef-tag': wItem.tagColor || '#34d399' } as React.CSSProperties}
                              >
                                <span className="cef-tag-dot" />
                                {wItem.tag}
                              </span>
                            )}
                            {itemTasksCount > 0 && (
                              <span className="cef-link-badge">
                                <CheckSquare size={11} /> {itemTasksCount} task
                              </span>
                            )}
                            <button
                              type="button"
                              className="cef-mini-link-btn"
                              onClick={() =>
                                setAddingSourceForWorkingsId(isAddingSrcHere ? null : wItem.id)
                              }
                            >
                              <Plus size={11} /> Sorgente ({wItem.sources.length})
                            </button>
                            <button
                              type="button"
                              className="cef-source-task-btn"
                              onClick={() => handleCreateTaskFromWorkingsItem(wItem)}
                              title={`Crea subito una task per "${wItem.title}"`}
                            >
                              <Plus size={11} /> Crea Task
                            </button>
                            <button
                              type="button"
                              className="cef-mini-del"
                              onClick={() =>
                                setWorkingsItems((prev) => prev.filter((x) => x.id !== wItem.id))
                              }
                              title="Rimuovi funzionamento"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>

                          {/* Sources attached to THIS funzionamento */}
                          {wItem.sources.length > 0 && (
                            <div className="cef-workings-sources-nested">
                              {wItem.sources.map((src) => {
                                const linkedTasksCount = tasks.filter((t) => t.sourceId === src.id).length;
                                const kindBadge = (src.kind || inferCompanionKind(src.url, src.name)).toUpperCase();
                                return (
                                  <div key={src.id} className="cef-item-row is-source-row">
                                    <span className="cef-item-label is-emerald">{kindBadge}</span>
                                    <strong className="cef-item-title">{src.name}</strong>
                                    <span className="cef-item-muted">{src.url}</span>
                                    {linkedTasksCount > 0 && (
                                      <span className="cef-link-badge">
                                        <CheckSquare size={11} /> {linkedTasksCount} task
                                      </span>
                                    )}
                                    <button
                                      type="button"
                                      className="cef-source-task-btn"
                                      onClick={() => handleCreateTaskFromSource(src)}
                                      title={`Crea subito una task di integrazione per ${src.name}`}
                                    >
                                      <Plus size={11} /> Crea Task
                                    </button>
                                    <button
                                      type="button"
                                      className="cef-mini-del"
                                      onClick={() =>
                                        setWorkingsItems((prev) =>
                                          prev.map((x) =>
                                            x.id === wItem.id
                                              ? { ...x, sources: x.sources.filter((s) => s.id !== src.id) }
                                              : x
                                          )
                                        )
                                      }
                                      title="Rimuovi sorgente"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Inline Source adder for THIS funzionamento */}
                          {isAddingSrcHere && (
                            <div className="cef-workings-source-adder">
                              <div className="cef-row">
                                <span className="cef-inline-label">Collega sorgente a #{wIdx + 1}:</span>
                                {allSites.length > 0 && (
                                  <button
                                    type="button"
                                    className={`cef-pill-toggle ${sourceMode === 'existing' ? 'is-active' : ''}`}
                                    onClick={() => setSourceMode('existing')}
                                  >
                                    Dai tuoi siti ({allSites.length})
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className={`cef-pill-toggle ${sourceMode === 'external' ? 'is-active' : ''}`}
                                  onClick={() => setSourceMode('external')}
                                >
                                  Nuovo sito / link esterno
                                </button>
                              </div>

                              {sourceMode === 'existing' && allSites.length > 0 ? (
                                <div key="source-existing-pane" className="cef-row">
                                  <select
                                    className="cef-select is-grow"
                                    value={selectedSourceSiteId}
                                    onChange={(e) => setSelectedSourceSiteId(e.target.value)}
                                  >
                                    {allSites.map((s) => (
                                      <option key={s.id} value={s.id}>
                                        {s.name} ({s.entryType === 'project' ? 'Project' : 'Website'})
                                      </option>
                                    ))}
                                  </select>
                                  <input
                                    type="text"
                                    className="cef-input cef-input-xs"
                                    placeholder="Tag (opz.)"
                                    value={sourceTag}
                                    onChange={(e) => setSourceTag(e.target.value)}
                                  />
                                  <button
                                    type="button"
                                    className="cef-btn-primary-sm"
                                    onClick={() => handleAddWorkingsSource(wItem.id)}
                                  >
                                    <Plus size={12} /> Aggiungi sorgente
                                  </button>
                                </div>
                              ) : (
                                <div key="source-external-pane" className="cef-row">
                                  <input
                                    type="text"
                                    className="cef-input"
                                    placeholder="Nome (es. COINGPT, LUXALGO BTC)"
                                    value={extSourceName}
                                    onChange={(e) => setExtSourceName(e.target.value)}
                                  />
                                  <input
                                    type="text"
                                    className="cef-input is-grow"
                                    placeholder="URL (es. https://signals.com, MCP o GitHub) *"
                                    value={extSourceUrl}
                                    onChange={(e) => setExtSourceUrl(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleAddWorkingsSource(wItem.id);
                                      }
                                    }}
                                  />
                                  <select
                                    className="cef-select cef-select-sm"
                                    value={extSourceKind}
                                    onChange={(e) => setExtSourceKind(e.target.value as TradingCompanionKind | 'auto')}
                                    aria-label="Tipo sorgente"
                                  >
                                    <option value="auto">Auto</option>
                                    <option value="sito">Sito</option>
                                    <option value="repo">Repo</option>
                                    <option value="mcp">MCP</option>
                                    <option value="skill">Skill</option>
                                  </select>
                                  <input
                                    type="text"
                                    className="cef-input cef-input-xs"
                                    placeholder="Tag (opz.)"
                                    value={sourceTag}
                                    onChange={(e) => setSourceTag(e.target.value)}
                                  />
                                  <button
                                    type="button"
                                    className="cef-btn-primary-sm"
                                    onClick={() => handleAddWorkingsSource(wItem.id)}
                                  >
                                    <Plus size={12} /> Sorgente
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 04 · TASKS & SOTTO-STEP (con link Web / Repo / MCP inline) */}
          <section id="cef-sec-tasks" className={`cef-card is-tasks ${openSections.tasks ? '' : 'is-collapsed'}`}>
            <div className="cef-card-head">
              <button type="button" className="cef-card-toggle" onClick={() => toggleSection('tasks')}>
                {openSections.tasks ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                <span className="cef-step-num">04</span>
                <CheckSquare size={15} />
                <h3>Tasks &amp; Sotto-step ({tasks.length})</h3>
                <span className="cef-card-hint">I link nei sotto-step vanno in automatico in Risorse</span>
              </button>
            </div>
            {openSections.tasks && (
              <div className="cef-card-body">
                <div className="cef-row">
                  <input
                    type="text"
                    className="cef-input is-grow"
                    placeholder="Nome della task (es. Connect CoinGPT to signals list)..."
                    value={taskText}
                    onChange={(e) => setTaskText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTask();
                      }
                    }}
                  />
                  {(workingsItems.length > 0 || allWorkingsSources.length > 0) && (
                    <select
                      className="cef-select cef-select-sm"
                      value={taskLinkedSourceId}
                      onChange={(e) => setTaskLinkedSourceId(e.target.value)}
                      aria-label="Collega a Funzionamento o Sorgente"
                    >
                      <option value="">Funzionamento / Sorgente (opz.)</option>
                      {workingsItems.map((wItem, idx) => (
                        <option key={wItem.id} value={wItem.id}>
                          ⚙ #{idx + 1} {wItem.title}
                        </option>
                      ))}
                      {allWorkingsSources.map((src) => (
                        <option key={src.id} value={src.id}>
                          ⚡ {src.name}
                        </option>
                      ))}
                    </select>
                  )}
                  {howTos.length > 0 && (
                    <select
                      className="cef-select cef-select-sm"
                      value={taskLinkedHowToId}
                      onChange={(e) => setTaskLinkedHowToId(e.target.value)}
                      aria-label="Collega a Come usarlo"
                    >
                      <option value="">Come usarlo (opz.)</option>
                      {howTos.map((h) => (
                        <option key={h.id} value={h.id}>
                          ↳ {h.title}
                        </option>
                      ))}
                    </select>
                  )}
                  <input
                    type="text"
                    className="cef-input cef-input-xs"
                    placeholder="Tag (opz.)"
                    value={taskTag}
                    onChange={(e) => setTaskTag(e.target.value)}
                  />
                  <input
                    type="color"
                    className="cef-color-input"
                    value={taskTagColor}
                    onChange={(e) => setTaskTagColor(e.target.value)}
                  />
                  <button type="button" className="cef-btn-primary-sm" onClick={handleAddTask}>
                    <Plus size={12} /> Crea task
                  </button>
                </div>

                {tasks.length > 0 && (
                  <div className="cef-items-list">
                    {tasks.map((t, tIdx) => {
                      const linkedSource = t.sourceId
                        ? allWorkingsSources.find((s) => s.id === t.sourceId)
                        : undefined;
                      const linkedWorkingsItem = t.sourceId
                        ? workingsItems.find((w) => w.id === t.sourceId)
                        : undefined;
                      const linkedHowTo = t.howToId
                        ? howTos.find((h) => h.id === t.howToId)
                        : undefined;
                      const linkedBadgeLabel = linkedSource?.name || linkedWorkingsItem?.title;
                      const isAttachingToTask =
                        attachingLinkTarget?.kind === 'task' && attachingLinkTarget.taskId === t.id;
                      return (
                        <div key={t.id} className="cef-task-item">
                          <div className="cef-item-row">
                            <span className="cef-order-badge is-gold">{tIdx + 1}</span>
                            <strong className="cef-item-title">{t.text}</strong>
                            {linkedHowTo && (
                              <span className="cef-origin-pill is-blue">⚡ {linkedHowTo.title}</span>
                            )}
                            {t.sourceId && (
                              <span className="cef-origin-pill is-emerald">
                                ⚙ Funzionamento{linkedBadgeLabel ? ` · ${linkedBadgeLabel}` : ''}
                              </span>
                            )}
                            {t.tag && (
                              <span
                                className="cef-tag-pill"
                                style={{ '--cef-tag': t.tagColor || '#e7c84d' } as React.CSSProperties}
                              >
                                <span className="cef-tag-dot" />
                                {t.tag}
                              </span>
                            )}
                            <button
                              type="button"
                              className="cef-mini-link-btn"
                              onClick={() => {
                                if (isAttachingToTask && attachKind !== 'repo') {
                                  setAttachingLinkTarget(null);
                                } else {
                                  setAttachKind('auto');
                                  setAttachingLinkTarget({ kind: 'task', taskId: t.id });
                                }
                              }}
                              title="Allega sito / link a questa task"
                            >
                              <Link2 size={11} /> + Sito
                            </button>
                            <button
                              type="button"
                              className="cef-mini-link-btn"
                              onClick={() => {
                                if (isAttachingToTask && attachKind === 'repo') {
                                  setAttachingLinkTarget(null);
                                } else {
                                  setAttachMode('external');
                                  setAttachKind('repo');
                                  setAttachingLinkTarget({ kind: 'task', taskId: t.id });
                                }
                              }}
                              title="Allega repository GitHub / GitLab a questa task"
                            >
                              <GitBranch size={11} /> + Repo
                            </button>
                            <button
                              type="button"
                              className="cef-mini-del"
                              onClick={() => setTasks((prev) => prev.filter((x) => x.id !== t.id))}
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>

                          {/* Task-level attached links */}
                          {(t.websites || []).length > 0 && (
                            <div className="cef-inline-links-strip">
                              {(t.websites || []).map((w) => (
                                <span key={w.id} className="cef-inline-link-pill">
                                  {isRepositoryCompanion(w) ? <GitBranch size={11} /> : <Globe size={11} />}
                                  <span>{w.name}</span>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveTaskInlineLink(t.id, w.id)}
                                    aria-label={`Rimuovi ${w.name}`}
                                  >
                                    <X size={10} />
                                  </button>
                                </span>
                              ))}
                            </div>
                          )}

                          {isAttachingToTask && (
                            <div className="cef-inline-link-box">
                              <div className="cef-row">
                                {allSites.length > 0 && (
                                  <button
                                    type="button"
                                    className={`cef-pill-toggle ${attachMode === 'existing' ? 'is-active' : ''}`}
                                    onClick={() => setAttachMode('existing')}
                                  >
                                    Dai tuoi siti
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className={`cef-pill-toggle ${attachMode === 'external' ? 'is-active' : ''}`}
                                  onClick={() => setAttachMode('external')}
                                >
                                  URL / Repo / MCP
                                </button>
                              </div>
                              {attachMode === 'existing' && allSites.length > 0 ? (
                                <div className="cef-row">
                                  <select
                                    className="cef-select cef-select-sm is-grow"
                                    value={attachExistingSiteId}
                                    onChange={(e) => setAttachExistingSiteId(e.target.value)}
                                  >
                                    {allSites.map((s) => (
                                      <option key={s.id} value={s.id}>
                                        {s.name}
                                      </option>
                                    ))}
                                  </select>
                                  <button type="button" className="cef-btn-primary-sm" onClick={handleAttachInlineLink}>
                                    <Check size={12} /> Allega
                                  </button>
                                </div>
                              ) : (
                                <div className="cef-row">
                                  <input
                                    type="text"
                                    className="cef-input cef-input-xs"
                                    placeholder="Nome (opz.)"
                                    value={attachName}
                                    onChange={(e) => setAttachName(e.target.value)}
                                  />
                                  <input
                                    type="text"
                                    className="cef-input cef-input-xs is-grow"
                                    placeholder="https://... (MCP, Repo GitHub, Website)"
                                    value={attachUrl}
                                    onChange={(e) => setAttachUrl(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleAttachInlineLink();
                                      }
                                    }}
                                  />
                                  <select
                                    className="cef-select cef-select-sm"
                                    value={attachKind}
                                    onChange={(e) => setAttachKind(e.target.value as TradingCompanionKind | 'auto')}
                                  >
                                    <option value="auto">Auto</option>
                                    <option value="sito">Sito</option>
                                    <option value="repo">Repo</option>
                                    <option value="mcp">MCP</option>
                                  </select>
                                  <button type="button" className="cef-btn-primary-sm" onClick={handleAttachInlineLink}>
                                    <Check size={12} /> Allega
                                  </button>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Numbered Sub-steps (1.1, 1.2...) with inline links */}
                          <div className="cef-substeps">
                            {(t.substeps || []).map((sub, sIdx) => {
                              const isAttachingToSub =
                                attachingLinkTarget?.kind === 'substep' &&
                                attachingLinkTarget.taskId === t.id &&
                                attachingLinkTarget.substepId === sub.id;
                              return (
                                <div key={sub.id} className="cef-substep-block">
                                  <div className="cef-substep-row">
                                    <span className="cef-substep-num">
                                      {tIdx + 1}.{sIdx + 1}
                                    </span>
                                    <span className="cef-substep-label">{sub.text}</span>
                                    {(sub.websites || []).map((w) => (
                                      <span key={w.id} className="cef-inline-link-pill">
                                        {isRepositoryCompanion(w) ? <GitBranch size={10} /> : <Globe size={10} />}
                                        <span>{w.name}</span>
                                        <button
                                          type="button"
                                          onClick={() => handleRemoveTaskInlineLink(t.id, w.id, sub.id)}
                                          aria-label={`Rimuovi ${w.name}`}
                                        >
                                          <X size={9} />
                                        </button>
                                      </span>
                                    ))}
                                    <button
                                      type="button"
                                      className="cef-mini-link-btn"
                                      onClick={() =>
                                        setAttachingLinkTarget(
                                          isAttachingToSub
                                            ? null
                                            : { kind: 'substep', taskId: t.id, substepId: sub.id }
                                        )
                                      }
                                      title="Allega link Web / Repo / MCP a questo sotto-step"
                                    >
                                      <Link2 size={10} /> + Link
                                    </button>
                                    <button
                                      type="button"
                                      className="cef-mini-del"
                                      onClick={() =>
                                        setTasks((prev) =>
                                          prev.map((x) =>
                                            x.id === t.id
                                              ? { ...x, substeps: (x.substeps || []).filter((s) => s.id !== sub.id) }
                                              : x
                                          )
                                        )
                                      }
                                    >
                                      <X size={11} />
                                    </button>
                                  </div>

                                  {isAttachingToSub && (
                                    <div className="cef-inline-link-box">
                                      <div className="cef-row">
                                        {allSites.length > 0 && (
                                          <button
                                            type="button"
                                            className={`cef-pill-toggle ${attachMode === 'existing' ? 'is-active' : ''}`}
                                            onClick={() => setAttachMode('existing')}
                                          >
                                            Dai tuoi siti
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          className={`cef-pill-toggle ${attachMode === 'external' ? 'is-active' : ''}`}
                                          onClick={() => setAttachMode('external')}
                                        >
                                          URL / Repo / MCP
                                        </button>
                                      </div>
                                      {attachMode === 'existing' && allSites.length > 0 ? (
                                        <div className="cef-row">
                                          <select
                                            className="cef-select cef-select-sm is-grow"
                                            value={attachExistingSiteId}
                                            onChange={(e) => setAttachExistingSiteId(e.target.value)}
                                          >
                                            {allSites.map((s) => (
                                              <option key={s.id} value={s.id}>
                                                {s.name}
                                              </option>
                                            ))}
                                          </select>
                                          <button type="button" className="cef-btn-primary-sm" onClick={handleAttachInlineLink}>
                                            <Check size={12} /> Allega
                                          </button>
                                        </div>
                                      ) : (
                                        <div className="cef-row">
                                          <input
                                            type="text"
                                            className="cef-input cef-input-xs"
                                            placeholder="Nome (opz.)"
                                            value={attachName}
                                            onChange={(e) => setAttachName(e.target.value)}
                                          />
                                          <input
                                            type="text"
                                            className="cef-input cef-input-xs is-grow"
                                            placeholder="https://... (MCP, Repo GitHub, Website)"
                                            value={attachUrl}
                                            onChange={(e) => setAttachUrl(e.target.value)}
                                            onKeyDown={(e) => {
                                              if (e.key === 'Enter') {
                                                e.preventDefault();
                                                handleAttachInlineLink();
                                              }
                                            }}
                                          />
                                          <select
                                            className="cef-select cef-select-sm"
                                            value={attachKind}
                                            onChange={(e) => setAttachKind(e.target.value as TradingCompanionKind | 'auto')}
                                          >
                                            <option value="auto">Auto</option>
                                            <option value="sito">Sito</option>
                                            <option value="repo">Repo</option>
                                            <option value="mcp">MCP</option>
                                          </select>
                                          <button type="button" className="cef-btn-primary-sm" onClick={handleAttachInlineLink}>
                                            <Check size={12} /> Allega
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })}

                            {/* Fast Add Sub-step + Optional Link in 1 step */}
                            <div className="cef-substep-add">
                              <span className="cef-substep-num is-muted">
                                {tIdx + 1}.{(t.substeps || []).length + 1}
                              </span>
                              <input
                                type="text"
                                className="cef-input cef-input-xs is-grow"
                                placeholder="Sotto-step (es. link url coingpt MCP, connect AI...)"
                                value={substepDraftByTask[t.id] || ''}
                                onChange={(e) =>
                                  setSubstepDraftByTask((prev) => ({ ...prev, [t.id]: e.target.value }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleAddSubstep(t.id);
                                  }
                                }}
                              />
                              <input
                                type="text"
                                className="cef-input cef-input-xs is-grow"
                                placeholder="URL Web / Repo / MCP (opz.)"
                                value={substepUrlDraftByTask[t.id] || ''}
                                onChange={(e) =>
                                  setSubstepUrlDraftByTask((prev) => ({ ...prev, [t.id]: e.target.value }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleAddSubstep(t.id);
                                  }
                                }}
                              />
                              <select
                                className="cef-select cef-select-sm"
                                value={substepKindDraftByTask[t.id] || 'auto'}
                                onChange={(e) =>
                                  setSubstepKindDraftByTask((prev) => ({
                                    ...prev,
                                    [t.id]: e.target.value as TradingCompanionKind | 'auto',
                                  }))
                                }
                                aria-label="Tipo link sotto-step"
                              >
                                <option value="auto">Auto</option>
                                <option value="sito">Web</option>
                                <option value="repo">Repo</option>
                                <option value="mcp">MCP</option>
                              </select>
                              <button
                                type="button"
                                className="cef-btn-outline"
                                onClick={() => handleAddSubstep(t.id)}
                              >
                                <Plus size={11} /> Step
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 05 · RISORSE (Web · Repo · Foto + raccolta automatica dal form) */}
          <section
            id="cef-sec-resources"
            className={`cef-card is-resources ${openSections.resources ? '' : 'is-collapsed'}`}
          >
            <div className="cef-card-head">
              <button type="button" className="cef-card-toggle" onClick={() => toggleSection('resources')}>
                {openSections.resources ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                <span className="cef-step-num">05</span>
                <Layers size={15} />
                <h3>Risorse ({totalAutoResources + images.length})</h3>
                <span className="cef-card-hint">Include in automatico i link di Funzionamento e Tasks</span>
              </button>
              {openSections.resources && (
                <div className="cef-res-tabs">
                  <button
                    type="button"
                    className={`cef-res-tab ${resourceTab === 'website' ? 'is-active' : ''}`}
                    onClick={() => setResourceTab('website')}
                  >
                    <Globe size={12} /> Website ({totalWebsitesCount})
                  </button>
                  <button
                    type="button"
                    className={`cef-res-tab ${resourceTab === 'repo' ? 'is-active' : ''}`}
                    onClick={() => setResourceTab('repo')}
                  >
                    <GitBranch size={12} /> Repo ({totalReposCount})
                  </button>
                  <button
                    type="button"
                    className={`cef-res-tab ${resourceTab === 'photo' ? 'is-active' : ''}`}
                    onClick={() => setResourceTab('photo')}
                  >
                    <ImageIcon size={12} /> Foto ({images.length})
                  </button>
                </div>
              )}
            </div>
            {openSections.resources && (
              <div className="cef-card-body">
                {resourceTab === 'website' && (
                  <div className="cef-stack">
                    <div className="cef-row">
                      {allSites.length > 0 && (
                        <button
                          type="button"
                          className={`cef-pill-toggle ${webMode === 'existing' ? 'is-active' : ''}`}
                          onClick={() => setWebMode('existing')}
                        >
                          Scegli dai tuoi siti ({allSites.length})
                        </button>
                      )}
                      <button
                        type="button"
                        className={`cef-pill-toggle ${webMode === 'external' ? 'is-active' : ''}`}
                        onClick={() => setWebMode('external')}
                      >
                        Nuovo sito esterno
                      </button>
                    </div>
                    {webMode === 'existing' && allSites.length > 0 ? (
                      <div className="cef-row">
                        <select
                          className="cef-select is-grow"
                          value={selectedExistingSiteId}
                          onChange={(e) => setSelectedExistingSiteId(e.target.value)}
                        >
                          {allSites.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name} ({s.entryType === 'project' ? 'Project' : 'Website'})
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div className="cef-row">
                        <input
                          type="text"
                          className="cef-input"
                          placeholder="Nome sito"
                          value={extWebName}
                          onChange={(e) => setExtWebName(e.target.value)}
                        />
                        <input
                          type="text"
                          className="cef-input is-grow"
                          placeholder="URL sito (https://...) *"
                          value={extWebUrl}
                          onChange={(e) => setExtWebUrl(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddWebsite();
                            }
                          }}
                        />
                        <input
                          type="text"
                          className="cef-input"
                          placeholder="Descrizione (opz.)"
                          value={extWebDesc}
                          onChange={(e) => setExtWebDesc(e.target.value)}
                        />
                      </div>
                    )}
                    <div className="cef-res-tags-bar">
                      <div className="cef-row">
                        <span className="cef-inline-label">
                          <Tag size={12} /> Tag:
                        </span>
                        <input
                          type="text"
                          className="cef-input cef-input-sm"
                          placeholder="Aggiungi tag (Invio)..."
                          value={webTag}
                          onChange={(e) => setWebTag(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAppendPendingTag(webTag, webTagColor, setWebTags, setWebTag);
                            }
                          }}
                        />
                        {availableTags.length > 0 && (
                          <select
                            className="cef-select cef-select-sm"
                            value=""
                            onChange={(e) => {
                              const picked = availableTags.find((t) => t.name === e.target.value);
                              if (picked) handleAppendPendingTag(picked.name, picked.color, setWebTags);
                            }}
                          >
                            <option value="">+ Tag salvati</option>
                            {availableTags.map((t) => (
                              <option key={t.name} value={t.name}>
                                {t.name}
                              </option>
                            ))}
                          </select>
                        )}
                        <input
                          type="color"
                          className="cef-color-input"
                          value={webTagColor}
                          onChange={(e) => setWebTagColor(e.target.value)}
                        />
                        <button
                          type="button"
                          className="cef-btn-outline"
                          onClick={() => handleAppendPendingTag(webTag, webTagColor, setWebTags, setWebTag)}
                        >
                          <Plus size={11} /> Tag
                        </button>
                        <button type="button" className="cef-btn-primary-sm cef-push-right" onClick={handleAddWebsite}>
                          <Plus size={12} /> {webMode === 'existing' ? 'Collega' : 'Aggiungi'}
                        </button>
                      </div>
                      {webTags.length > 0 && (
                        <div className="cef-tags-list">
                          {webTags.map((t) => (
                            <span
                              key={t.name}
                              className="cef-tag-pill"
                              style={{ '--cef-tag': t.color } as React.CSSProperties}
                            >
                              <span className="cef-tag-dot" />
                              {t.name}
                              <button
                                type="button"
                                onClick={() =>
                                  setWebTags((prev) =>
                                    prev.filter((x) => x.name.toLocaleLowerCase() !== t.name.toLocaleLowerCase())
                                  )
                                }
                              >
                                <X size={10} />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {resourceTab === 'repo' && (
                  <div className="cef-stack">
                    <div className="cef-row">
                      <input
                        type="text"
                        className="cef-input"
                        placeholder="Nome repository (opz.)"
                        value={repoName}
                        onChange={(e) => setRepoName(e.target.value)}
                      />
                      <input
                        type="text"
                        className="cef-input is-grow"
                        placeholder="URL GitHub / Repo (es. https://github.com/...) *"
                        value={repoUrl}
                        onChange={(e) => setRepoUrl(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddRepo();
                          }
                        }}
                      />
                      <input
                        type="text"
                        className="cef-input"
                        placeholder="Note (opz.)"
                        value={repoDesc}
                        onChange={(e) => setRepoDesc(e.target.value)}
                      />
                    </div>
                    <div className="cef-res-tags-bar">
                      <div className="cef-row">
                        <span className="cef-inline-label">
                          <Tag size={12} /> Tag:
                        </span>
                        <input
                          type="text"
                          className="cef-input cef-input-sm"
                          placeholder="Aggiungi tag (Invio)..."
                          value={repoTag}
                          onChange={(e) => setRepoTag(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAppendPendingTag(repoTag, repoTagColor, setRepoTags, setRepoTag);
                            }
                          }}
                        />
                        {availableTags.length > 0 && (
                          <select
                            className="cef-select cef-select-sm"
                            value=""
                            onChange={(e) => {
                              const picked = availableTags.find((t) => t.name === e.target.value);
                              if (picked) handleAppendPendingTag(picked.name, picked.color, setRepoTags);
                            }}
                          >
                            <option value="">+ Tag salvati</option>
                            {availableTags.map((t) => (
                              <option key={t.name} value={t.name}>
                                {t.name}
                              </option>
                            ))}
                          </select>
                        )}
                        <input
                          type="color"
                          className="cef-color-input"
                          value={repoTagColor}
                          onChange={(e) => setRepoTagColor(e.target.value)}
                        />
                        <button
                          type="button"
                          className="cef-btn-outline"
                          onClick={() => handleAppendPendingTag(repoTag, repoTagColor, setRepoTags, setRepoTag)}
                        >
                          <Plus size={11} /> Tag
                        </button>
                        <button type="button" className="cef-btn-primary-sm cef-push-right" onClick={handleAddRepo}>
                          <Plus size={12} /> Repo
                        </button>
                      </div>
                      {repoTags.length > 0 && (
                        <div className="cef-tags-list">
                          {repoTags.map((t) => (
                            <span
                              key={t.name}
                              className="cef-tag-pill"
                              style={{ '--cef-tag': t.color } as React.CSSProperties}
                            >
                              <span className="cef-tag-dot" />
                              {t.name}
                              <button
                                type="button"
                                onClick={() =>
                                  setRepoTags((prev) =>
                                    prev.filter((x) => x.name.toLocaleLowerCase() !== t.name.toLocaleLowerCase())
                                  )
                                }
                              >
                                <X size={10} />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {resourceTab === 'photo' && (
                  <div className="cef-stack">
                    <div className="cef-row">
                      <input
                        ref={photoInputRef}
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={(e) => void handleUploadPhoto(e)}
                      />
                      <input
                        type="text"
                        className="cef-input is-grow"
                        placeholder="Didascalia foto (opzionale)..."
                        value={photoCaption}
                        onChange={(e) => setPhotoCaption(e.target.value)}
                      />
                    </div>
                    <div className="cef-res-tags-bar">
                      <div className="cef-row">
                        <span className="cef-inline-label">
                          <Tag size={12} /> Tag:
                        </span>
                        <input
                          type="text"
                          className="cef-input cef-input-sm"
                          placeholder="Aggiungi tag (Invio)..."
                          value={photoTag}
                          onChange={(e) => setPhotoTag(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAppendPendingTag(photoTag, photoTagColor, setPhotoTags, setPhotoTag);
                            }
                          }}
                        />
                        {availableTags.length > 0 && (
                          <select
                            className="cef-select cef-select-sm"
                            value=""
                            onChange={(e) => {
                              const picked = availableTags.find((t) => t.name === e.target.value);
                              if (picked) handleAppendPendingTag(picked.name, picked.color, setPhotoTags);
                            }}
                          >
                            <option value="">+ Tag salvati</option>
                            {availableTags.map((t) => (
                              <option key={t.name} value={t.name}>
                                {t.name}
                              </option>
                            ))}
                          </select>
                        )}
                        <input
                          type="color"
                          className="cef-color-input"
                          value={photoTagColor}
                          onChange={(e) => setPhotoTagColor(e.target.value)}
                        />
                        <button
                          type="button"
                          className="cef-btn-outline"
                          onClick={() => handleAppendPendingTag(photoTag, photoTagColor, setPhotoTags, setPhotoTag)}
                        >
                          <Plus size={11} /> Tag
                        </button>
                        <button
                          type="button"
                          className="cef-btn-primary-sm cef-push-right"
                          disabled={uploadingPhoto}
                          onClick={() => photoInputRef.current?.click()}
                        >
                          <ImageIcon size={13} /> {uploadingPhoto ? 'Caricamento…' : '+ Seleziona foto'}
                        </button>
                      </div>
                      {photoTags.length > 0 && (
                        <div className="cef-tags-list">
                          {photoTags.map((t) => (
                            <span
                              key={t.name}
                              className="cef-tag-pill"
                              style={{ '--cef-tag': t.color } as React.CSSProperties}
                            >
                              <span className="cef-tag-dot" />
                              {t.name}
                              <button
                                type="button"
                                onClick={() =>
                                  setPhotoTags((prev) =>
                                    prev.filter((x) => x.name.toLocaleLowerCase() !== t.name.toLocaleLowerCase())
                                  )
                                }
                              >
                                <X size={10} />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Unified Live Resources List (Auto-collected from Funzionamento + Tasks + Manual) */}
                {aggregatedResources.length > 0 && (
                  <div className="cef-items-list">
                    {aggregatedResources.map(({ key, item: c, origins, manualId }) => {
                      const cTags = getResourceTags(c);
                      const isRepo = isRepositoryCompanion(c);
                      const defaultColor = isRepo ? repoTagColor : webTagColor;
                      const kindLabel = (c.kind || inferCompanionKind(c.url, c.name)).toUpperCase();
                      return (
                        <div key={key} className="cef-item-row">
                          <span className={`cef-item-label ${isRepo ? 'is-cyan' : ''}`}>{kindLabel}</span>
                          <strong className="cef-item-title">{c.name}</strong>
                          <span className="cef-item-muted">{c.url}</span>
                          {origins.map((orig) => (
                            <span key={orig} className="cef-origin-pill">
                              da {orig}
                            </span>
                          ))}
                          {cTags.map((t) => (
                            <span
                              key={t.name}
                              className="cef-tag-pill"
                              style={{ '--cef-tag': t.color || defaultColor } as React.CSSProperties}
                            >
                              <span className="cef-tag-dot" />
                              {t.name}
                              <button
                                type="button"
                                aria-label={`Rimuovi tag ${t.name}`}
                                onClick={() => handleRemoveTagFromAggregatedResource(key, c, t.name)}
                              >
                                <X size={10} />
                              </button>
                            </span>
                          ))}
                          <div className="cef-inline-tag-add">
                            <input
                              type="text"
                              className="cef-inline-tag-input"
                              placeholder="+ Tag..."
                              value={itemTagDrafts[key] || ''}
                              onChange={(e) => setItemTagDrafts((prev) => ({ ...prev, [key]: e.target.value }))}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleAddTagToAggregatedResource(key, c, itemTagDrafts[key] || '', defaultColor);
                                }
                              }}
                            />
                            {availableTags.length > 0 && (
                              <select
                                className="cef-inline-tag-select"
                                value=""
                                onChange={(e) => {
                                  const picked = availableTags.find((t) => t.name === e.target.value);
                                  if (picked) handleAddTagToAggregatedResource(key, c, picked.name, picked.color);
                                }}
                              >
                                <option value="">Tag</option>
                                {availableTags.map((t) => (
                                  <option key={t.name} value={t.name}>
                                    {t.name}
                                  </option>
                                ))}
                              </select>
                            )}
                            <button
                              type="button"
                              className="cef-inline-tag-btn"
                              onClick={() =>
                                handleAddTagToAggregatedResource(key, c, itemTagDrafts[key] || '', defaultColor)
                              }
                            >
                              <Plus size={11} />
                            </button>
                          </div>
                          {manualId && (
                            <button
                              type="button"
                              className="cef-mini-del"
                              onClick={() => setManualCompanions((prev) => prev.filter((x) => x.id !== manualId))}
                              title="Rimuovi risorsa manuale"
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {images.length > 0 && (
                  <div className="cef-photo-grid">
                    {images.map((img) => {
                      const imgTags = getResourceTags(img);
                      return (
                        <div key={img.id} className="cef-photo-card">
                          <img src={img.url} alt={img.caption} loading="lazy" decoding="async" />
                          <div className="cef-photo-meta">
                            <span>{img.caption}</span>
                            {imgTags.length > 0 && (
                              <div className="cef-photo-tags-wrap">
                                {imgTags.map((t) => (
                                  <span
                                    key={t.name}
                                    className="cef-tag-pill"
                                    style={{ '--cef-tag': t.color || photoTagColor } as React.CSSProperties}
                                  >
                                    <span className="cef-tag-dot" />
                                    {t.name}
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveTagFromExistingPhoto(img.id, t.name)}
                                    >
                                      <X size={10} />
                                    </button>
                                  </span>
                                ))}
                              </div>
                            )}
                            <div className="cef-inline-tag-add is-card">
                              <input
                                type="text"
                                className="cef-inline-tag-input"
                                placeholder="+ Tag..."
                                value={itemTagDrafts[img.id] || ''}
                                onChange={(e) => setItemTagDrafts((prev) => ({ ...prev, [img.id]: e.target.value }))}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleAddTagToExistingPhoto(img.id, itemTagDrafts[img.id] || '', photoTagColor);
                                  }
                                }}
                              />
                              <button
                                type="button"
                                className="cef-inline-tag-btn"
                                onClick={() =>
                                  handleAddTagToExistingPhoto(img.id, itemTagDrafts[img.id] || '', photoTagColor)
                                }
                              >
                                <Plus size={11} />
                              </button>
                            </div>
                          </div>
                          <button
                            type="button"
                            className="cef-photo-del"
                            onClick={() => setImages((prev) => prev.filter((x) => x.id !== img.id))}
                          >
                            <X size={11} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 06 · NOTE */}
          <section id="cef-sec-notes" className={`cef-card is-notes ${openSections.notes ? '' : 'is-collapsed'}`}>
            <div className="cef-card-head">
              <button type="button" className="cef-card-toggle" onClick={() => toggleSection('notes')}>
                {openSections.notes ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                <span className="cef-step-num">06</span>
                <StickyNote size={15} />
                <h3>Note ({notes.length})</h3>
                <span className="cef-card-hint">Appunti, promemoria e tag</span>
              </button>
            </div>
            {openSections.notes && (
              <div className="cef-card-body">
                <div className="cef-row">
                  <input
                    type="text"
                    className="cef-input cef-input-xs"
                    placeholder="Oggi / OCCHIO..."
                    value={noteLabel}
                    onChange={(e) => setNoteLabel(e.target.value)}
                  />
                  <div className="cef-tones">
                    {NOTE_TONES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        className={`cef-tone-dot ${noteTone === t.id ? 'is-active' : ''}`}
                        style={{ background: t.color }}
                        title={t.label}
                        onClick={() => setNoteTone(t.id)}
                      />
                    ))}
                  </div>
                  <input
                    type="text"
                    className="cef-input is-grow"
                    placeholder="Scrivi una nota rapida..."
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddNote();
                      }
                    }}
                  />
                  <input
                    type="text"
                    className="cef-input cef-input-xs"
                    placeholder="Tag (opz.)"
                    value={noteTag}
                    onChange={(e) => setNoteTag(e.target.value)}
                  />
                  {availableTags.length > 0 && (
                    <select
                      className="cef-select cef-select-sm"
                      value=""
                      onChange={(e) => {
                        const picked = availableTags.find((t) => t.name === e.target.value);
                        if (picked) {
                          setNoteTag(picked.name);
                          setNoteTagColor(picked.color);
                        }
                      }}
                    >
                      <option value="">Tag salvati</option>
                      {availableTags.map((t) => (
                        <option key={t.name} value={t.name}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <input
                    type="color"
                    className="cef-color-input"
                    value={noteTagColor}
                    onChange={(e) => setNoteTagColor(e.target.value)}
                  />
                  <button type="button" className="cef-btn-primary-sm" onClick={handleAddNote}>
                    <Plus size={12} /> Aggiungi
                  </button>
                </div>
                {notes.length > 0 && (
                  <div className="cef-items-list">
                    {notes.map((n) => (
                      <div key={n.id} className="cef-item-row">
                        <span className="cef-item-label">{n.dateLabel}</span>
                        {n.tag && (
                          <span
                            className="cef-tag-pill"
                            style={{ '--cef-tag': n.tagColor || '#a3ff12' } as React.CSSProperties}
                          >
                            <span className="cef-tag-dot" />
                            {n.tag}
                          </span>
                        )}
                        <span className="cef-item-text">{n.text}</span>
                        <button
                          type="button"
                          className="cef-mini-del"
                          onClick={() => setNotes((prev) => prev.filter((x) => x.id !== n.id))}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Sticky Bottom Footer */}
        <footer className="cef-footer">
          <span className="cef-footer-summary">
            {howTos.length} Come usarlo · {workingsItems.length} Funzionamenti ({allWorkingsSources.length} sorgenti) · {tasks.length} Tasks ·{' '}
            {totalAutoResources + images.length} Risorse · {notes.length} Note
          </span>
          <div className="cef-footer-actions">
            <button type="button" className="cef-btn-cancel" onClick={onCancel}>
              Annulla
            </button>
            <button type="submit" className="cef-btn-submit" disabled={!canSubmit}>
              <Check size={15} /> Crea e Apri
            </button>
          </div>
        </footer>
      </form>
    </div>
  );
};
