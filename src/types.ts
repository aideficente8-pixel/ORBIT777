export type Priority = 'Critica' | 'Alta' | 'Media' | 'Bassa';
export type TaskStatus = 'Da iniziare' | 'In corso' | 'Completato';

export type ThemeMode = 'personal-os' | 'obsidian' | 'cobalt' | 'ivory' | 'graphite';
export type FontSizeMode = '15' | '16' | '18';

export type TopViewMode =
  | 'focus'
  | 'studio-rami'
  | 'canvas-spaziale'
  | 'orbit-form'
  | 'os-tasks'
  | 'os-work';

export type CardDisplayMode = 'stats' | 'tasks' | 'notes' | 'ai-handoff';

export type FormSectionKey =
  | 'purpose'
  | 'features'
  | 'procedure'
  | 'dontForget'
  | 'resources'
  | 'alternatives'
  | 'visuals'
  | 'ideas';

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface RealProject {
  id: string;
  name: string;
  code: string;
  description: string;
  priority: Priority;
  color: string;
  createdAt: string;
  active?: boolean;
  desiredOutcome?: string;
}

export interface RealTask {
  id: string;
  projectId: string;
  parentId: string | null;
  wbsCode: string;
  title: string;
  description: string;
  priority: Priority;
  status: TaskStatus;
  progressPercentage: number;
  owner: string;
  notes: string;
  checklist: ChecklistItem[];
  category?: string;
  dueDate?: string;
  formApproved?: boolean;
  formResourceIds?: string[];
  formContent?: Partial<Record<FormSectionKey, string>>;
}

export interface StudioEntry {
  id: string;
  title?: string;
  kind: string;
  text: string;
  at: string;
  tags?: string[];
  folderName?: string;
  url?: string;
  urls?: Array<{ id: string; label: string; url: string }>;
  pics?: Array<{ id: string; name: string; dataUrl: string }>;
  confirmedToForm?: boolean;
}

export interface StudioPrompt {
  id: string;
  title?: string;
  text?: string;
  prompt?: string;
  aiModel?: string;
  createdAt?: string;
}

export interface StudioProjectData {
  checkpoint: string;
  nextTaskId: string;
  lastTaskId: string;
  lastOpened: string;
  entries: StudioEntry[];
  prompts: StudioPrompt[];
  resources: {
    id: string;
    name: string;
    description: string;
    url: string;
    kind: string;
  }[];
}

export interface ResourceDiscoveryCommand {
  label: string;
  command: string;
}

export interface ResourceDiscoveryMeta {
  category: string;
  suggestedProjects: string[];
  utilityScore: number | null;
  compatibility: string;
  installation: string;
  process: string;
  output: string;
  commands?: ResourceDiscoveryCommand[];
}

export interface CatalogResource {
  discovery?: ResourceDiscoveryMeta;
  id: string;
  name: string;
  description: string;
  purpose: string;
  whenToUse: string;
  url: string;
  kind: string;
  tags: string[];
  status: string;
  notes: string;
  strengths: string;
  usedIn: string[];
  folderId?: string;
  isFreeOrOpenSource?: boolean;
  livePreviewUrl?: string;
  isGithubStar?: boolean;
  githubStars?: number;
  githubForks?: number;
  githubLanguage?: string;
  githubStarredAt?: string;
  githubUpdatedAt?: string;
  githubOwnerAvatar?: string;
  githubHomepage?: string;
  isBestRepo?: boolean;
  bestRepoCategory?: string;
  bestRepoPickedAt?: string;
  bestReposUrl?: string;
}

export interface GalleryVisualItem {
  id?: string;
  url: string;
  name: string;
  tag?: string;
}

export interface WorkbenchCommitPayload {
  projectId: string;
  sectionId: string;
  renameSection?: { taskId: string; title: string };
  newSections?: { title: string }[];
  newItems?: { parentId: string; title: string; kind: 'task' | 'sub' }[];
  toggledTaskIds?: Record<string, boolean>;
  approveSectionId?: string;
  galleryUpdate?: { nodeKey: string; items: GalleryVisualItem[] };
  aiHandoff?: { title: string; aiModel: string; summary: string };
}

export interface WorkspaceSnapshotPayload {
  mode: string;
  sourceFile: string;
  revision: number;
  updatedAt: string;
  projects: RealProject[];
  tasks: RealTask[];
  studioProjects: Record<string, StudioProjectData>;
  customGalleryByNode?: Record<string, GalleryVisualItem[]>;
  resourceHub: {
    totalResources: number;
    collections: { id: string; name: string; kind: string; parentId?: string }[];
    collectionLinks: any[];
    projectLinks: any[];
    resources: CatalogResource[];
  };
}

export interface OsGlobalTaskItem {
  id: string;
  sourceTaskId?: string;
  projectId: string;
  projectCode: string;
  projectName: string;
  projectColor: string;
  wbsCode: string;
  title: string;
  description: string;
  lane: 'inbox' | 'today' | 'upcoming' | 'completed';
  priority: Priority;
  timeEstimate: string;
  dueDate: string;
  checklist: ChecklistItem[];
  connectedResources: CatalogResource[];
  isLeafTask: boolean;
}
