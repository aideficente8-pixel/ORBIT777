import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  FileCode2,
  FileText,
  Folder,
  FolderOpen,
  GitBranch,
  Globe,
  Image,
  ImagePlus,
  Info,
  Layers,
  Lightbulb,
  Link2,
  ListChecks,
  Loader2,
  Lock,
  Maximize2,
  MoreHorizontal,
  Plus,
  Scale,
  ShieldCheck,
  Sparkles,
  StickyNote,
  Target,
  Trash2,
  Unlock,
  Upload,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import type {
  CatalogResource,
  FormSectionKey,
  GalleryVisualItem,
  RealProject,
  RealTask,
  StudioProjectData,
} from '../types';
import { getFolderColorByDepth } from '../data/orbitCatalog';
import { OrbitWaveDecor } from '../ui/OrbitWaveDecor';
import { audioNotifier } from '../services/audioNotificationService';

export type DetailTabId =
  | 'overview'
  | 'procedure'
  | 'resources'
  | 'visuals'
  | 'handoff'
  | 'alternatives'
  | 'ideas'
  | 'prompts';

interface ProjectInfoRedesignProps {
  project: RealProject;
  projectTasks: RealTask[];
  studio: StudioProjectData;
  catalog: CatalogResource[];
  selectedTaskId: string;
  onSelectTask: (taskId: string) => void;
  onToggleTaskDone: (taskId: string) => void;
  onToggleChecklistItem: (taskId: string, checkId: string) => void;
  onOpenStudioEditor?: () => void;
  onOpenVisualsTab?: () => void;
  onOpenHandoffTab?: () => void;
  onOpenAskSource?: () => void;
  customGalleryByNode?: Record<string, GalleryVisualItem[]>;
  onUpdateCustomGallery?: (nodeKey: string, items: GalleryVisualItem[]) => void;
  onUpdateFormSection?: (taskId: string, key: FormSectionKey, value: string) => void;
  onToggleApproveForm?: (taskId: string) => void;
  onToggleResourceLink?: (taskId: string, resourceId: string) => void;
  onAddChecklistItem?: (taskId: string, text: string) => void;
  onAddAiHandoff?: (projectId: string, handoff: { title: string; aiModel: string; summary: string }) => void;
  onDeleteAiHandoff?: (projectId: string, handoffId: string) => void;
  onAddNote?: (text: string) => void;
  onDeleteNote?: (noteId: string) => void;
  initialSubTab?: DetailTabId;
  onAddProjectNote?: (
    projectId: string,
    note: {
      title?: string;
      text: string;
      kind: string;
      tags: string[];
      folderName?: string;
      url?: string;
      picName?: string;
      urls?: Array<{ id: string; label: string; url: string }>;
      pics?: Array<{ id: string; name: string; dataUrl: string }>;
    }
  ) => void;
  onConfirmNoteToForm?: (projectId: string, noteId: string) => void;
}

function shortDate(iso?: string): string {
  if (!iso) return 'Recente';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recente';
  return d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' });
}

interface NodeWebsitePhotoResult {
  imageUrl: string;
  imageName: string;
  websiteUrl: string;
  websiteLabel: string;
  websiteDesc: string;
}

function getNodeWebsitePhoto(task: RealTask | null): NodeWebsitePhotoResult {
  if (!task) {
    return {
      imageUrl: '/personal-design/screenshots/live_preview/real_orbit777_panoramica.jpg',
      imageName: 'ORBIT 777 · Panoramica Progetto & Avanzamento Reale',
      websiteUrl: 'http://localhost:5777/?section=projects',
      websiteLabel: 'ORBIT 777 · Projects › Panoramica',
      websiteDesc: 'Realtà attuale dell’applicazione: Panoramica con Note e promemoria, Avanzamento Reale 83% e 6 Sezioni Form.',
    };
  }

  const code = task.wbsCode || '';
  const title = (task.title || '').toLowerCase();

  // Progetto PERSONAL OS BUILDER (POSB) — Screenshot reali dei 9 moduli di Personal OS
  if (task.projectId === 'posb-personal-os-project') {
    if (code === '1' || code.startsWith('1.')) {
      return {
        imageUrl: '/personal-design/screenshots/personal-os/overview-desktop.png',
        imageName: 'Personal OS · Core Architecture, AppShell & Backup JSON',
        websiteUrl: 'file:///Users/tnfa1177/Documents/ChatGPT/OS/personal-os-builder',
        websiteLabel: 'Personal OS · Core & AppShell',
        websiteDesc: 'Realtà attuale di Personal OS: AppShell con sidebar comprimibile, ModuleRegistry a 9 moduli e backup/restore locale.',
      };
    }
    if (code === '2' || code === '2.1') {
      return {
        imageUrl: '/personal-design/screenshots/personal-os/home-desktop.png',
        imageName: 'Personal OS · Home Multi-Dashboard Configurabile',
        websiteUrl: 'file:///Users/tnfa1177/Documents/ChatGPT/OS/personal-os-builder/src/pages/Home.tsx',
        websiteLabel: 'Personal OS · Route / (Home)',
        websiteDesc: 'Realtà attuale di Personal OS: Multi-dashboard con sezioni riordinabili, ridimensionabili e collegate agli store live.',
      };
    }
    if (code === '2.2') {
      return {
        imageUrl: '/personal-design/screenshots/personal-os/schemas-desktop.png',
        imageName: 'Personal OS · Module Builder › Schemas & Views',
        websiteUrl: 'file:///Users/tnfa1177/Documents/ChatGPT/OS/personal-os-builder/src/pages/Builder.tsx',
        websiteLabel: 'Personal OS · Route /builder (Schemas & Views)',
        websiteDesc: 'Realtà attuale di Personal OS: Schemi con 6 tipi di campo, CRUD record validato e viste Tabella/Card.',
      };
    }
    if (code === '2.3') {
      return {
        imageUrl: '/personal-design/screenshots/personal-os/widgets-desktop.png',
        imageName: 'Personal OS · Module Builder › Widgets, Automations & Templates',
        websiteUrl: 'file:///Users/tnfa1177/Documents/ChatGPT/OS/personal-os-builder/src/pages/Builder.tsx',
        websiteLabel: 'Personal OS · Route /builder (Widgets & Automations)',
        websiteDesc: 'Realtà attuale di Personal OS: Widget Conteggio/Somma/Recenti, automazioni locali al salvataggio e 5 template pronti.',
      };
    }
    if (code === '3' || code.startsWith('3.')) {
      return {
        imageUrl: '/personal-design/screenshots/personal-os/work-desktop.png',
        imageName: 'Personal OS · Work Schedule, Payroll (£ Netto/Lordo) & ToT Hours Monthly',
        websiteUrl: 'file:///Users/tnfa1177/Documents/ChatGPT/OS/personal-os-builder/src/modules/work/WorkFoundation.tsx',
        websiteLabel: 'Personal OS · Route /work',
        websiteDesc: 'Realtà attuale di Personal OS: Calendario stabilizzato, pillole Work/Sick/Holiday/Off, badge PAYDAY e sync Payroll (£ netto/lordo).',
      };
    }
    if (code === '4' || code.startsWith('4.')) {
      return {
        imageUrl: '/personal-design/screenshots/personal-os/tasks-desktop.png',
        imageName: 'Personal OS · Tasks Operational Deck, Quick Actions CRUD & Vault',
        websiteUrl: 'file:///Users/tnfa1177/Documents/ChatGPT/OS/personal-os-builder/src/modules/tasks/TasksPage.tsx',
        websiteLabel: 'Personal OS · Route /tasks',
        websiteDesc: 'Realtà attuale di Personal OS: KPI counter isolato, widget Telemetria + Quick Actions, Task Widgets colorati con checklist inline e Vault.',
      };
    }
    if (code === '5' || code.startsWith('5.')) {
      return {
        imageUrl: '/personal-design/screenshots/personal-os/daily-desktop.png',
        imageName: 'Personal OS · Planning Suite (Daily, Weekly & Monthly Calendar)',
        websiteUrl: 'file:///Users/tnfa1177/Documents/ChatGPT/OS/personal-os-builder/src/modules/planning/PlanningLayout.tsx',
        websiteLabel: 'Personal OS · Route /planning/daily',
        websiteDesc: 'Realtà attuale di Personal OS: Time-blocking giornaliero, vista settimanale, calendario mensile e lettura turni Work.',
      };
    }
    if (code === '6' || code === '6.1') {
      return {
        imageUrl: '/personal-design/screenshots/personal-os/routines-desktop.png',
        imageName: 'Personal OS · Personal 4-Quadranti, Routines, Habits, Meals & Supplements',
        websiteUrl: 'file:///Users/tnfa1177/Documents/ChatGPT/OS/personal-os-builder/src/modules/personal/PersonalPage.tsx',
        websiteLabel: 'Personal OS · Route /personal',
        websiteDesc: 'Realtà attuale di Personal OS: Card visuale a 4 quadranti, tracker routine/abitudini e catalogo/diario integratori.',
      };
    }
    if (code === '6.2') {
      return {
        imageUrl: '/personal-design/screenshots/personal-os/lists-desktop.png',
        imageName: 'Personal OS · Modulo Lists & Resource Hub Contestuale',
        websiteUrl: 'file:///Users/tnfa1177/Documents/ChatGPT/OS/personal-os-builder/src/modules/lists/ListsPage.tsx',
        websiteLabel: 'Personal OS · Route /lists & /:area/resources',
        websiteDesc: 'Realtà attuale di Personal OS: Raccolte liste strutturate v1 e Resource Hub per area.',
      };
    }
    if (code === '6.3') {
      return {
        imageUrl: '/personal-design/screenshots/personal-os/analytics-desktop.png',
        imageName: 'Personal OS · Analytics & Metriche Cross-Module',
        websiteUrl: 'file:///Users/tnfa1177/Documents/ChatGPT/OS/personal-os-builder/src/modules/analytics/AnalyticsPage.tsx',
        websiteLabel: 'Personal OS · Route /analytics',
        websiteDesc: 'Realtà attuale di Personal OS: Metriche aggregate da Work, Tasks, Planning e Personal.',
      };
    }
    return {
      imageUrl: '/personal-design/screenshots/personal-os/automations-desktop.png',
      imageName: 'Personal OS · Suite QA (687/687 Unit + 94/94 E2E), Persistenza & Deploy',
      websiteUrl: 'file:///Users/tnfa1177/Documents/ChatGPT/OS/personal-os-builder/docs/COMPLETION-REPORT.md',
      websiteLabel: 'Personal OS · QA & Release Report',
      websiteDesc: 'Realtà attuale di Personal OS: 687 unit test e 94 browser E2E superati al 100%, roadmap Cloud/Account e Deploy.',
    };
  }

  // WBS 2: Dashboard & Cockpit
  if (code === '2' || code.startsWith('2.') || title.includes('dashboard') || title.includes('cockpit') || title.includes('fascia')) {
    return {
      imageUrl: '/personal-design/screenshots/live_preview/real_orbit777_panoramica.jpg',
      imageName: 'Dashboard Generale & Cockpit Esecutivo (3 Fasce Bento)',
      websiteUrl: 'http://localhost:5777/?section=overview',
      websiteLabel: 'ORBIT 777 · Dashboard Generale',
      websiteDesc: 'Realtà attuale dell’applicazione: Avanzamento Complessivo, 7 KPI, Briefing, Priorità, Note/Promemoria ed Ecosistema.',
    };
  }

  // WBS 3: Projects Workbench & Studio Rami
  if (code === '3' || code.startsWith('3.') || title.includes('project') || title.includes('workbench') || title.includes('rami') || title.includes('tab ')) {
    if (code === '3.1' || code.startsWith('3.1.') || title.includes('panoramica')) {
      return {
        imageUrl: '/personal-design/screenshots/live_preview/real_orbit777_panoramica.jpg',
        imageName: 'Projects › Panoramica (Note, Avanzamento Reale 83% & Sezioni Form)',
        websiteUrl: 'http://localhost:5777/?section=projects',
        websiteLabel: 'ORBIT 777 · Tab Panoramica',
        websiteDesc: 'Realtà attuale dell’applicazione: Note e promemoria, Gauge Pianeta 83% e le 6 cartelle WBS espandibili.',
      };
    }
    if (code === '3.2' || code.startsWith('3.2.') || title.includes('form') || title.includes('info') || title.includes('studio rami')) {
      return {
        imageUrl: '/personal-design/screenshots/live_preview/real_orbit777_studio_rami.jpg',
        imageName: 'Projects › INFO & Studio Rami (Bento Workbench)',
        websiteUrl: 'http://localhost:5777/?section=projects',
        websiteLabel: 'ORBIT 777 · INFO & Studio Rami',
        websiteDesc: 'Realtà attuale dell’applicazione: Barra orizzontale INFO a 9 pillole e Studio Rami Bento sui 44 nodi reali.',
      };
    }
    if (code === '3.4' || title.includes('note') || title.includes('bozze')) {
      return {
        imageUrl: '/personal-design/screenshots/live_preview/real_orbit777_notes.png',
        imageName: 'INFO › Note & Bozze con Tag Personalizzati',
        websiteUrl: 'http://localhost:5777/?section=projects',
        websiteLabel: 'ORBIT 777 · INFO › Note',
        websiteDesc: 'Realtà attuale dell’applicazione: Creazione rapida note con tag (#Dashboard, #Widgets, #Tasks) e conferma nel Form.',
      };
    }
    return {
      imageUrl: '/personal-design/screenshots/live_preview/real_orbit777_info.jpg',
      imageName: 'Projects Workbench · INFO, Studio Rami, Tasks, Canvas & Memoria',
      websiteUrl: 'http://localhost:5777/?section=projects',
      websiteLabel: 'ORBIT 777 · Projects Workbench',
      websiteDesc: 'Realtà attuale dell’applicazione: Albero cartelle progetto, 8 sub-tab INFO e Studio Rami.',
    };
  }

  // WBS 4: Base Form & Resource Hub
  if (code === '4' || code.startsWith('4.') || title.includes('resource') || title.includes('hub') || title.includes('drawer') || title.includes('base form')) {
    if (code === '4.2' || title.includes('resource hub')) {
      return {
        imageUrl: '/personal-design/screenshots/live_preview/real_orbit777_info.jpg',
        imageName: 'Resource Hub · Catalogo Centrale & Spazi Tematici (5ª icona Sidebar)',
        websiteUrl: 'http://localhost:5777/?section=resource-hub',
        websiteLabel: 'ORBIT 777 · Apri Resource Hub (?section=resource-hub)',
        websiteDesc: 'Realtà attuale dell’applicazione: 5ª icona nella sidebar sinistra — catalogo centrale con cartelle tematiche colorate, ricerca e cestino.',
      };
    }
    if (code === '4.3' || title.includes('drawer') || title.includes('ask source')) {
      return {
        imageUrl: '/personal-design/screenshots/live_preview/real_orbit777_studio_rami.jpg',
        imageName: 'Ask Source Split Drawer Contestuale (Pulsante Topbar "Ask Source")',
        websiteUrl: 'http://localhost:5777/?section=projects&ask=1',
        websiteLabel: 'ORBIT 777 · Apri Ask Source Drawer',
        websiteDesc: 'Realtà attuale dell’applicazione: Cassetto laterale richiamabile da Topbar ("Ask Source"), INFO e Studio Rami per collegare risorse ai nodi.',
      };
    }
    return {
      imageUrl: '/personal-design/screenshots/live_preview/real_orbit777_studio_rami.jpg',
      imageName: 'BASE FORM (4ª icona Sidebar) & Resource Hub (5ª icona Sidebar)',
      websiteUrl: 'http://localhost:5777/?section=resource-hub',
      websiteLabel: 'ORBIT 777 · Resource Hub (?section=resource-hub)',
      websiteDesc: 'Realtà attuale dell’applicazione: 4ª icona sidebar = BASE FORM (?section=orbit-form) · 5ª icona sidebar = Resource Hub (?section=resource-hub).',
    };
  }

  // WBS 5: AI Agents & MCP
  if (code === '5.2' || title.includes('guardian') || title.includes('audit') || title.includes('telemetr')) {
    return {
      imageUrl: '/personal-design/screenshots/guardian/ai_guardian_checks.png',
      imageName: 'AI Guardian · Verifiche Deterministiche & Telemetria Live',
      websiteUrl: 'http://localhost:5777/?section=ai-guardian',
      websiteLabel: 'ORBIT 777 · AI Guardian Telemetria',
      websiteDesc: 'Realtà attuale dell’applicazione: 10 verifiche deterministiche in tempo reale su rami, task e storage.',
    };
  }
  if (code === '5' || code.startsWith('5.') || title.includes('ai') || title.includes('mcp') || title.includes('tasks global')) {
    return {
      imageUrl: '/personal-design/screenshots/mcp_hub_live.png',
      imageName: 'Tasks Globali, AI Agents & MCP Hub (:5777)',
      websiteUrl: 'http://localhost:5777/?section=mcp-hub',
      websiteLabel: 'ORBIT 777 · MCP Hub & Tasks Globali',
      websiteDesc: 'Realtà attuale dell’applicazione: Operational Deck Tasks, AI Guardian e stato connessioni MCP Hub.',
    };
  }

  // WBS 6: Test & Collaudo
  if (code === '6' || code.startsWith('6.') || title.includes('test') || title.includes('collaudo') || title.includes('ottimizz')) {
    return {
      imageUrl: '/personal-design/screenshots/guardian/ai_guardian_audit.png',
      imageName: 'Test Suite, Build Vite (<1s) & Collaudo Dual-Theme',
      websiteUrl: 'http://localhost:5777/?section=ai-guardian',
      websiteLabel: 'ORBIT 777 · Test & Audit Suite',
      websiteDesc: 'Realtà attuale dell’applicazione: Compilazione TypeScript a 0 errori e verifica sui temi Cobalto e Neon scuro.',
    };
  }

  // WBS 1: Core Architecture
  return {
    imageUrl: '/personal-design/screenshots/live_preview/real_orbit777_studio_rami.jpg',
    imageName: 'Core Architecture · Shell (:5777), Rail 8 Sezioni & Dual-Theme (Cobalto / Neon scuro)',
    websiteUrl: 'http://localhost:5777/?section=projects',
    websiteLabel: 'ORBIT 777 · Core Architecture & Shell',
    websiteDesc: 'Realtà attuale dell’applicazione: Porta 5777, Rail 8 sezioni, Topbar con switch Cobalto / Neon scuro e Studio Rami Bento.',
  };
}

function getUserGalleryForNode(
  selectedTask: RealTask | null,
  customGalleryByNode?: Record<string, GalleryVisualItem[]>
): GalleryVisualItem[] {
  const nodeKey = selectedTask ? selectedTask.id : '__root__';
  if (!customGalleryByNode) return [];
  return customGalleryByNode[nodeKey] || [];
}

export const ProjectInfoRedesign: React.FC<ProjectInfoRedesignProps> = ({
  project,
  projectTasks,
  studio,
  catalog,
  selectedTaskId,
  onSelectTask,
  onToggleTaskDone,
  onToggleChecklistItem,
  onOpenStudioEditor,
  onOpenVisualsTab,
  onOpenHandoffTab,
  onOpenAskSource,
  customGalleryByNode,
  onUpdateCustomGallery,
  onUpdateFormSection,
  onToggleApproveForm,
  onToggleResourceLink,
  onAddChecklistItem,
  onAddAiHandoff,
  onDeleteAiHandoff,
  onAddNote,
  onDeleteNote,
  initialSubTab,
  onAddProjectNote,
  onConfirmNoteToForm,
}) => {
  // Navigation: The 8 sub-tabs matching port 5178 and user screenshot!
  const [activeTab, setActiveTab] = useState<DetailTabId>(initialSubTab || 'overview');

  useEffect(() => {
    if (initialSubTab) {
      setActiveTab(initialSubTab);
    }
  }, [initialSubTab]);

  // Note Studio state (inside INFO)
  const [noteFilter, setNoteFilter] = useState<'draft' | 'all'>('draft');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [noteDestFolder, setNoteDestFolder] = useState('');
  const [noteTagsInput, setNoteTagsInput] = useState('Dashboard, Widgets');
  const [noteSiteName, setNoteSiteName] = useState('');
  const [noteSiteUrl, setNoteSiteUrl] = useState('');
  const [noteAttachedUrls, setNoteAttachedUrls] = useState<Array<{ id: string; label: string; url: string }>>([]);
  const [noteAttachedPics, setNoteAttachedPics] = useState<Array<{ id: string; name: string; dataUrl: string }>>([]);
  const notePicInputRef = useRef<HTMLInputElement>(null);



  // Node selection state in left tree
  const [selectedNodeId, setSelectedNodeId] = useState<string>(() => selectedTaskId || '');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [previewImageModal, setPreviewImageModal] = useState<{ url: string; name: string } | null>(null);
  const [toast, setToast] = useState('');
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [audioToast, setAudioToast] = useState('');

  // Form states for the 8 panels
  const [procDraft, setProcDraft] = useState('');
  const [dontForgetDraft, setDontForgetDraft] = useState('');
  const [newCheckText, setNewCheckText] = useState('');

  const [resSearch, setResSearch] = useState('');
  const [extResName, setExtResName] = useState('');
  const [extResUrl, setExtResUrl] = useState('');

  const [formWebTitle, setFormWebTitle] = useState('');
  const [formWebUrl, setFormWebUrl] = useState('');
  const [formWebTags, setFormWebTags] = useState('');

  const [handoffTitle, setHandoffTitle] = useState('');
  const [handoffAi, setHandoffAi] = useState('ChatGPT');
  const [handoffSummary, setHandoffSummary] = useState('');
  const [handoffTags, setHandoffTags] = useState('');
  const [handoffFileName, setHandoffFileName] = useState('');
  const handoffFileRef = useRef<HTMLInputElement>(null);

  const [altName, setAltName] = useState('');
  const [altPro, setAltPro] = useState('');
  const [altContra, setAltContra] = useState('');
  const [altNotesDraft, setAltNotesDraft] = useState('');

  const [promptTitle, setPromptTitle] = useState('');
  const [promptAi, setPromptAi] = useState('ChatGPT');
  const [promptText, setPromptText] = useState('');
  const [promptTags, setPromptTags] = useState('');
  const [localPrompts, setLocalPrompts] = useState<Array<{ id: string; title: string; ai: string; text: string; tags: string[] }>>([]);

  const [newIdeaText, setNewIdeaText] = useState('');
  const [copiedId, setCopiedId] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  // Sync selected task with props
  useEffect(() => {
    if (selectedTaskId && selectedTaskId !== selectedNodeId) {
      setSelectedNodeId(selectedTaskId);
    }
  }, [selectedTaskId]);

  const selectedTask = useMemo(() => {
    if (!selectedNodeId) return null;
    return projectTasks.find((t) => t.id === selectedNodeId) || null;
  }, [selectedNodeId, projectTasks]);

  useEffect(() => {
    if (selectedTask) {
      setNoteDestFolder(`${project.name} › ${selectedTask.title}`);
    } else {
      setNoteDestFolder(`Generale · ${project.name}`);
    }
  }, [selectedTask, project.name]);

  // 1. FOTO WEBSITE: Realtà reale attuale dell'applicazione Orbit collegata alla cartella selezionata
  const websitePhoto = useMemo(() => {
    return getNodeWebsitePhoto(selectedTask);
  }, [selectedTask]);

  // 2. PICS & WEBSITE: Immagini e website caricati su projects/info/pics&website per questa cartella
  const nodeKey = selectedTask ? selectedTask.id : '__root__';

  const userGallery = useMemo<GalleryVisualItem[]>(() => {
    return getUserGalleryForNode(selectedTask, customGalleryByNode);
  }, [selectedTask, customGalleryByNode]);

  const userImages = useMemo(() => {
    return userGallery.filter((item) => {
      const isWeb =
        (item.id && item.id.startsWith('web-')) ||
        item.tag?.toLowerCase() === 'website' ||
        (!item.url.startsWith('/uploads/') &&
          !item.url.startsWith('data:') &&
          !/\.(png|jpg|jpeg|webp|gif|svg)$/i.test(item.url));
      return !isWeb;
    });
  }, [userGallery]);

  const userWebsites = useMemo(() => {
    return userGallery.filter((item) => {
      const isWeb =
        (item.id && item.id.startsWith('web-')) ||
        item.tag?.toLowerCase() === 'website' ||
        (!item.url.startsWith('/uploads/') &&
          !item.url.startsWith('data:') &&
          !/\.(png|jpg|jpeg|webp|gif|svg)$/i.test(item.url));
      return isWeb;
    });
  }, [userGallery]);

  // Keep drafts in sync when selectedTask changes
  useEffect(() => {
    if (selectedTask) {
      setProcDraft(selectedTask.formContent?.procedure || '');
      setDontForgetDraft(selectedTask.formContent?.dontForget || '');
      setAltNotesDraft(selectedTask.formContent?.alternatives || '');
    } else {
      setProcDraft('');
      setDontForgetDraft('');
      setAltNotesDraft('');
    }
  }, [selectedTask?.id]);

  const childrenByParent = useMemo(() => {
    const map = new Map<string, RealTask[]>();
    for (const t of projectTasks) {
      if (!t.parentId) continue;
      const arr = map.get(t.parentId) || [];
      arr.push(t);
      map.set(t.parentId, arr);
    }
    return map;
  }, [projectTasks]);

  const rootFolders = useMemo(
    () => projectTasks.filter((t) => t.parentId === null),
    [projectTasks]
  );

  const handleUploadFiles = async (files: FileList | File[]) => {
    if (!files || files.length === 0) return;
    setIsUploading(true);
    const currentList = [...userGallery];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file.type.startsWith('image/')) continue;

      try {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });

        const res = await fetch('/api/orbit-777/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: file.name, dataUrl }),
        });

        if (res.ok) {
          const json = await res.json();
          if (json.ok && json.url) {
            currentList.push({
              id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              url: json.url,
              name: file.name.replace(/\.[^/.]+$/, ''),
              tag: selectedTask ? `WBS ${selectedTask.wbsCode || 'Nodo'}` : 'Progetto',
            });
          }
        }
      } catch (err) {
        console.error('[Orbit 777] Upload error:', err);
      }
    }

    setIsUploading(false);
    if (onUpdateCustomGallery) {
      onUpdateCustomGallery(nodeKey, currentList);
    }
    setToast('Immagini caricate in Pics & Website!');
  };

  const handleDeleteVisualItem = async (itemId: string) => {
    const item = userGallery.find((x) => x.id === itemId);
    if (!item) return;

    if (item.url && item.url.startsWith('/uploads/')) {
      try {
        await fetch('/api/orbit-777/upload', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: item.url }),
        });
      } catch (err) {
        console.error('[Orbit 777] Delete error:', err);
      }
    }

    const nextList = userGallery.filter((x) => x.id !== itemId);
    if (onUpdateCustomGallery) {
      onUpdateCustomGallery(nodeKey, nextList);
    }
    if (previewImageModal && previewImageModal.url === item.url) {
      setPreviewImageModal(null);
    }
    setToast('Elemento rimosso da Pics & Website.');
  };

  const handleAddWebsiteLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formWebUrl.trim()) return;
    const safeUrl = /^https?:\/\//i.test(formWebUrl.trim()) ? formWebUrl.trim() : `https://${formWebUrl.trim()}`;
    const name = formWebTitle.trim() || safeUrl.replace(/^https?:\/\//, '').slice(0, 32);
    const currentList = [...userGallery];
    currentList.push({
      id: `web-${Date.now()}`,
      url: safeUrl,
      name,
      tag: formWebTags.trim() || 'Website',
    });
    if (onUpdateCustomGallery) {
      onUpdateCustomGallery(nodeKey, currentList);
    }
    setFormWebTitle('');
    setFormWebUrl('');
    setFormWebTags('');
    setToast(`Sito “${name}” collegato a Pics & Website.`);
  };

  const handleSaveProcedure = () => {
    if (!selectedTask || !onUpdateFormSection) return;
    onUpdateFormSection(selectedTask.id, 'procedure', procDraft);
    setToast('Procedura salvata.');
  };

  const handleSaveDontForget = () => {
    if (!selectedTask || !onUpdateFormSection) return;
    onUpdateFormSection(selectedTask.id, 'dontForget', dontForgetDraft);
    setToast('Note salvate.');
  };

  const handleAddChecklist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCheckText.trim() || !selectedTask || !onAddChecklistItem) return;
    onAddChecklistItem(selectedTask.id, newCheckText.trim());
    setNewCheckText('');
    setToast('Passo aggiunto alla checklist.');
  };

  const handleSaveAlternativesNotes = () => {
    if (!selectedTask || !onUpdateFormSection) return;
    onUpdateFormSection(selectedTask.id, 'alternatives', altNotesDraft);
    setToast('Alternative salvate.');
  };

  const handleAddAlternativeRow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!altName.trim() || !selectedTask || !onUpdateFormSection) return;
    const row = `${altName.trim()} | ${altPro.trim() || '—'} | ${altContra.trim() || '—'}`;
    const next = altNotesDraft ? `${altNotesDraft}\n${row}` : row;
    setAltNotesDraft(next);
    onUpdateFormSection(selectedTask.id, 'alternatives', next);
    setAltName('');
    setAltPro('');
    setAltContra('');
    setToast('Alternativa aggiunta.');
  };

  const handleSaveHandoff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!handoffTitle.trim() || !handoffSummary.trim()) return;
    if (onAddAiHandoff) {
      onAddAiHandoff(project.id, {
        title: handoffTitle.trim(),
        aiModel: handoffAi,
        summary: handoffSummary.trim(),
      });
    }
    setHandoffTitle('');
    setHandoffSummary('');
    setHandoffTags('');
    setHandoffFileName('');
    setToast('Riassunto Chat AI salvato.');
  };

  const handleAddPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptTitle.trim() || !promptText.trim()) return;
    setLocalPrompts((prev) => [
      {
        id: `prm-${Date.now()}`,
        title: promptTitle.trim(),
        ai: promptAi,
        text: promptText.trim(),
        tags: promptTags.split(',').map((s) => s.trim()).filter(Boolean),
      },
      ...prev,
    ]);
    setPromptTitle('');
    setPromptText('');
    setPromptTags('');
    setToast('Prompt salvato nella libreria.');
  };

  const toggleFolder = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const collapseAllFolders = () => setExpandedIds({});
  const expandAllFolders = () => {
    const next: Record<string, boolean> = {};
    for (const t of projectTasks) {
      if ((childrenByParent.get(t.id) || []).length > 0) next[t.id] = true;
    }
    setExpandedIds(next);
  };

  const handoffs = studio.prompts || [];

  const DETAIL_TABS: Array<{ id: DetailTabId; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Informazioni', icon: <Info size={14} /> },
    { id: 'resources', label: 'Risorse', icon: <Link2 size={14} /> },
    { id: 'visuals', label: 'Pics & Website', icon: <Image size={14} /> },
    { id: 'handoff', label: `Chat AI Handoff (${handoffs.length})`, icon: <Bot size={14} /> },
    { id: 'alternatives', label: 'Alternative', icon: <ArrowLeftRight size={14} /> },
    { id: 'ideas', label: 'Note', icon: <Edit3 size={14} /> },
    { id: 'prompts', label: 'Prompt', icon: <FileText size={14} /> },
  ];

  const parsedAlternatives = useMemo(() => {
    const raw = altNotesDraft || selectedTask?.formContent?.alternatives || '';
    const lines = raw.split('\n').map((l) => l.trim()).filter(Boolean);
    const rows: Array<{ name: string; pro: string; contra: string; raw: string }> = [];
    for (const line of lines) {
      if (line.includes('|')) {
        const parts = line.split('|').map((p) => p.trim());
        rows.push({
          name: parts[0] || 'Soluzione',
          pro: parts[1] || '—',
          contra: parts[2] || '—',
          raw: line,
        });
      } else {
        rows.push({
          name: line.slice(0, 32),
          pro: line.slice(32, 80) || 'Approccio flessibile',
          contra: 'Da valutare',
          raw: line,
        });
      }
    }
    return rows;
  }, [altNotesDraft, selectedTask?.formContent?.alternatives]);

  const nodeNotes = useMemo(() => {
    const list = studio.entries || [];
    if (!selectedTask) return list.slice(0, 3);
    const taskTitle = (selectedTask.title || '').toLowerCase();
    const taskWbs = selectedTask.wbsCode || '';
    const filtered = list.filter((n) => {
      const folder = (n.folderName || '').toLowerCase();
      const title = (n.title || '').toLowerCase();
      const tags = (n.tags || []).join(' ').toLowerCase();
      return (
        folder.includes(taskTitle) ||
        folder.includes(taskWbs) ||
        title.includes(taskTitle) ||
        title.includes(taskWbs) ||
        tags.includes(taskWbs)
      );
    });
    return filtered.length > 0 ? filtered : list.slice(0, 3);
  }, [studio.entries, selectedTask]);

  const featureItems = useMemo(() => {
    const raw = selectedTask?.formContent?.features || selectedTask?.description || '';
    if (!raw) {
      return [
        'Pipeline trasparente: Proposta → Revisione → Approvazione → Esecuzione → Verifica.',
        'Scelta mirata dell’agente AI in base al compito (coding, design, ricerca, audit).',
        'Nessuna modifica silenziosa a decisioni o contenuti già approvati.',
      ];
    }
    const lines = raw
      .split('\n')
      .map((s) => s.replace(/^[•*-]\s*/, '').trim())
      .filter(Boolean);
    return lines.length > 0
      ? lines
      : [
          'Pipeline trasparente: Proposta → Revisione → Approvazione → Esecuzione → Verifica.',
          'Scelta mirata dell’agente AI in base al compito (coding, design, ricerca, audit).',
          'Nessuna modifica silenziosa a decisioni o contenuti già approvati.',
        ];
  }, [selectedTask]);

  const procedureSteps = useMemo(() => {
    const raw = procDraft || selectedTask?.formContent?.procedure || '';
    if (!raw) {
      return [
        'Mappa il flusso manuale attuale passo per passo prima di automatizzarlo.',
        'Individua quali step possono essere assistiti da AI/MCP e quali richiedono approvazione umana.',
        'Scegli lo strumento AI più adatto dal Resource Hub → AI Agents.',
        'Registra sempre esito e verifiche reali (mai dare per buono un output senza test).',
      ];
    }
    const lines = raw
      .split('\n')
      .map((s) => s.replace(/^\d+[\.\)]\s*/, '').replace(/^[•*-]\s*/, '').trim())
      .filter(Boolean);
    return lines.length > 0
      ? lines
      : [
          'Mappa il flusso manuale attuale passo per passo prima di automatizzarlo.',
          'Individua quali step possono essere assistiti da AI/MCP e quali richiedono approvazione umana.',
          'Scegli lo strumento AI più adatto dal Resource Hub → AI Agents.',
          'Registra sempre esito e verifiche reali (mai dare per buono un output senza test).',
        ];
  }, [procDraft, selectedTask]);

  const linkedResources = useMemo(() => {
    if (!selectedTask || !selectedTask.formResourceIds || selectedTask.formResourceIds.length === 0) {
      return catalog.slice(0, 3);
    }
    const matched = catalog.filter((c) => selectedTask.formResourceIds?.includes(c.id));
    return matched.length > 0 ? matched : catalog.slice(0, 3);
  }, [selectedTask, catalog]);

  const handoffList = useMemo(() => {
    const list = studio.prompts || [];
    if (list.length > 0) return list;
    return [
      {
        id: 'h-1',
        title: 'github obsidian',
        aiModel: 'ChatGPT',
        text: 'Prompt Bridge ChatGPT Plus ad ORBIT 777 con setup iniziale e sincronizzazione.',
      },
    ];
  }, [studio.prompts]);

  const renderTreeNode = (node: RealTask, depth = 0): React.ReactNode => {
    const children = childrenByParent.get(node.id) || [];
    const hasChildren = children.length > 0;
    const isOpen = Boolean(expandedIds[node.id]);
    const isSelected = selectedNodeId === node.id;
    const nodeColor = getFolderColorByDepth(depth, hasChildren);

    return (
      <li key={node.id} className={`of4-tree-li depth-${depth}`}>
        <div
          id={`tree-node-${node.id}`}
          className={`of4-tree-row ${isSelected ? 'is-selected' : ''}`}
          style={isSelected ? { borderColor: nodeColor, boxShadow: `0 0 0 1px ${nodeColor}55` } : undefined}
        >
          {hasChildren ? (
            <button
              type="button"
              className="of4-tree-caret"
              aria-label={isOpen ? `Chiudi ${node.title}` : `Apri ${node.title}`}
              aria-expanded={isOpen}
              onClick={(e) => {
                e.stopPropagation();
                toggleFolder(node.id);
              }}
            >
              {isOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            </button>
          ) : (
            <span className="of4-tree-caret-spacer" />
          )}

          <button
            type="button"
            className="of4-tree-select"
            onClick={() => {
              setSelectedNodeId(node.id);
              onSelectTask(node.id);
              if (hasChildren) toggleFolder(node.id);
            }}
            title={`${node.wbsCode ? `${node.wbsCode} · ` : ''}${node.title}`}
          >
            <span
              className={`of4-tree-badge ${hasChildren ? 'is-folder' : 'is-leaf'}`}
              style={{
                color: nodeColor,
                borderColor: `${nodeColor}88`,
                backgroundColor: `${nodeColor}22`,
              }}
              aria-hidden="true"
            >
              {hasChildren ? (
                depth === 0 || isOpen ? <FolderOpen size={12} strokeWidth={2.2} /> : <Folder size={12} strokeWidth={2.2} />
              ) : (
                <GitBranch size={12} strokeWidth={2.2} />
              )}
            </span>

            {node.wbsCode && (
              <span className="of4-tree-wbs" style={{ color: nodeColor }}>
                {node.wbsCode}
              </span>
            )}

            <span className="of4-tree-label">{node.title}</span>
          </button>

          {node.status === 'Completato' ? (
            <span className="of4-tree-status is-done" title="Completato">
              <Check size={10} strokeWidth={3} />
            </span>
          ) : (
            <span className="of4-tree-status is-progress" title={`Avanzamento: ${node.progressPercentage}%`}>
              ◐
            </span>
          )}
        </div>

        {hasChildren && isOpen && (
          <ul className="of4-tree-children">
            {children.map((ch) => renderTreeNode(ch, depth + 1))}
          </ul>
        )}
      </li>
    );
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(''), 2000);
  };

  return (
    <div className="of2 of4-shell of2--project-info of4-visual-first">
      {/* Toast banner */}
      {toast && (
        <div className="panoramica-toast" style={{ position: 'fixed', bottom: 20, right: 24, zIndex: 9999 }}>
          {toast}
        </div>
      )}

      {/* ── UPPER SPLIT: Left Project Tree + Right Content Stack (Side-by-side) ── */}
      <div className="of4-upper-split" style={{ display: 'grid', gridTemplateColumns: '270px minmax(0, 1fr)', gap: 12, alignItems: 'start', width: '100%' }}>
        {/* Left Tree: Cartelle progetto */}
        <aside className="of4-card of4-tree-card" aria-label="Cartelle progetto" style={{ position: 'sticky', top: 12, maxHeight: 'calc(100vh - 120px)', display: 'flex', flexDirection: 'column' }}>
          <OrbitWaveDecor variant="tree-corner" />
          <header className="of4-card-head of4-tree-head">
            <div className="of4-card-title">
              <Folder size={15} className="of4-ico" />
              <h3>Cartelle progetto</h3>
            </div>
            <div className="of4-tree-tools">
              <button type="button" onClick={collapseAllFolders} title="Chiudi tutte le cartelle">
                Chiudi
              </button>
              <button type="button" onClick={expandAllFolders} title="Espandi tutte le cartelle">
                Espandi
              </button>
            </div>
          </header>

          <div className="of4-tree-legend" aria-label="Legenda livelli cartelle">
            <span><i style={{ background: '#FACC15' }} />L1 Oro</span>
            <span><i style={{ background: '#D946EF' }} />L2 Ramo</span>
            <span><i style={{ background: '#22D3EE' }} />Foglia</span>
            <span><i style={{ background: '#22C55E' }} />L3</span>
            <span><i style={{ background: '#F43F5E' }} />L4+</span>
          </div>

          <button
            type="button"
            className={`of4-tree-root-btn ${!selectedNodeId ? 'is-active' : ''}`}
            onClick={() => setSelectedNodeId('')}
          >
            <FolderOpen size={14} />
            <span>{project.name}</span>
            <ChevronDown size={13} style={{ marginLeft: 'auto' }} />
          </button>

          <ul className="of4-tree-root-children" style={{ maxHeight: 'calc(100vh - 260px)', flex: 1, overflowY: 'auto' }}>
            {rootFolders.map((folder) => renderTreeNode(folder, 0))}
          </ul>
        </aside>

        {/* Right Stack: Hero Header + 8 Pill Tabs + Active Sub-panel */}
        <div className="of4-right-stack" style={{ gap: 10, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          {/* Node Scope Header - Compact & Sleek */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '7px 14px', background: 'rgba(13, 18, 29, 0.65)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: 10, flexShrink: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: '#39ff14', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                {selectedTask ? `WBS ${selectedTask.wbsCode || '—'} · ${selectedTask.title}` : `PROGETTO ROOT · ${project.name}`}
              </span>
              {selectedTask && (
                <span className={`of2-hero-badge ${selectedTask.formApproved ? 'is-approved' : ''}`} style={{ height: 20, fontSize: 10.5, padding: '0 8px' }}>
                  {selectedTask.formApproved ? 'Approvata e protetta' : 'Bozza'}
                </span>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {selectedTask && (
                <button
                  type="button"
                  className="of4-add-pill"
                  onClick={() => onToggleApproveForm && onToggleApproveForm(selectedTask.id)}
                  title={selectedTask.formApproved ? 'Sblocca modifiche' : 'Approva e proteggi scheda'}
                >
                  {selectedTask.formApproved ? <Lock size={11} color="#39ff14" /> : <Unlock size={11} />}
                  {selectedTask.formApproved ? 'Approvata' : 'Approva'}
                </button>
              )}
            </div>
          </div>

          {/* ── THE HORIZONTAL SUB-TABS (of2-tabs) ── */}
          <nav className="of2-tabs" aria-label="Opzioni della scheda">
            {DETAIL_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={`of2-tab ${isActive ? 'is-active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}

            {onOpenStudioEditor && (
              <button
                type="button"
                className="of2-tab of2-tab--studio-rami"
                onClick={onOpenStudioEditor}
                title="Apri lo Studio Rami completo del progetto"
              >
                <Edit3 size={13} />
                <span>Studio Rami</span>
              </button>
            )}
          </nav>

          {/* ═════════════════════════════════════════════════════════════
              TAB 1: INFORMAZIONI (overview) — Exact Image 4 Bento Grid
              ═════════════════════════════════════════════════════════════ */}
          {activeTab === 'overview' && (
            <div className="of3-overview">
              {/* Status Strip */}
              <div className="of3-status-strip">
                <div>
                  <Target size={17} />
                  <strong>Priorità</strong>
                  <span>{selectedTask?.priority || project.priority || 'Bassa'}</span>
                </div>
                <div>
                  <Zap size={17} />
                  <strong>Stato</strong>
                  <span>{selectedTask?.status || 'Da iniziare'}</span>
                </div>
                <div>
                  <Layers size={17} />
                  <strong>Avanzamento</strong>
                  <progress value={selectedTask?.progressPercentage || 0} max={100} />
                  <span>{selectedTask?.progressPercentage || 0}%</span>
                </div>
              </div>

              {/* ROW 1: Note e idee (left) + Website Photo Card (right - replaces Prossima azione!) */}
              <div className="of3-top-row">
                {/* Note */}
                <article className="of2-card">
                  <header className="of2-card-head of2-card-head-between">
                    <div className="of2-card-head-left">
                      <Edit3 size={16} />
                      <h3>Note</h3>
                    </div>
                    <button className="of2-inline-link" type="button" onClick={() => setActiveTab('ideas')}>
                      Apri <ArrowRight size={12} />
                    </button>
                  </header>
                  {nodeNotes.length > 0 ? (
                    <ul className="of3-compact-list">
                      {nodeNotes.slice(0, 3).map((note) => (
                        <li key={note.id}>
                          <span>{note.confirmedToForm ? '✓' : '○'}</span>
                          <span>{note.title}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div>
                      <p style={{ margin: 0, fontSize: 13, color: '#94a3b8' }}>
                        {selectedTask?.formContent?.ideas || 'Nessuna nota per questo nodo.'}
                      </p>
                      {selectedTask?.formContent?.ideas?.toLowerCase().includes('notifiche audio') && (
                        <div
                          style={{
                            marginTop: 10,
                            display: 'flex',
                            gap: 8,
                            alignItems: 'center',
                            flexWrap: 'wrap',
                          }}
                        >
                          <button
                            type="button"
                            className="bento-audio-test-btn is-crit"
                            style={{ fontSize: 11, padding: '4px 10px' }}
                            onClick={() => {
                              audioNotifier.playMilestoneSound(true);
                              setAudioToast('Arpeggio milestone critica riprodotto ✨');
                              setTimeout(() => setAudioToast(''), 2200);
                            }}
                          >
                            <Sparkles size={11} /> Test Suono Milestone
                          </button>
                          <button
                            type="button"
                            className="bento-audio-test-btn"
                            style={{ fontSize: 11, padding: '4px 10px' }}
                            onClick={() => {
                              audioNotifier.playMilestoneSound(false);
                              setAudioToast('Rintocco standard riprodotto 🎵');
                              setTimeout(() => setAudioToast(''), 2000);
                            }}
                          >
                            <Volume2 size={11} /> Test Standard
                          </button>
                          {audioToast && (
                            <span style={{ fontSize: 11, color: '#39ff14', fontWeight: 600 }}>
                              {audioToast}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </article>

                {/* Website Photo Card (REPLACES Prossima Azione! Realtà reale attuale dell'applicazione) */}
                <article className="of2-card is-lime-frame">
                  <header className="of2-card-head of2-card-head-between">
                    <div className="of2-card-head-left">
                      <Globe size={16} />
                      <h3>Foto Website · {selectedTask ? selectedTask.title : 'Root Progetto'}</h3>
                    </div>
                    <button className="of2-inline-link" type="button" onClick={() => setActiveTab('visuals')}>
                      Gestisci <ArrowRight size={12} />
                    </button>
                  </header>

                  <div className="of-website-photo-box">
                    <div
                      className="of-website-thumb-preview"
                      onClick={() => {
                        if (websitePhoto.imageUrl) {
                          setPreviewImageModal({ url: websitePhoto.imageUrl, name: websitePhoto.imageName });
                        }
                      }}
                      title="Clicca per ingrandire lo screenshot del sito"
                    >
                      <img src={websitePhoto.imageUrl} alt={websitePhoto.imageName} />
                      <span className="of-website-thumb-badge"><Maximize2 size={10} /> Ingrandisci</span>
                    </div>
                    <div className="of-website-photo-meta">
                      <strong>{websitePhoto.imageName}</strong>
                      <a
                        href={websitePhoto.websiteUrl}
                        target={websitePhoto.websiteUrl.startsWith('http') ? '_blank' : undefined}
                        rel="noreferrer"
                        className="of3-asset-link"
                        style={{ padding: 0 }}
                      >
                        <span>{websitePhoto.websiteLabel}</span>
                        <ArrowUpRight size={12} />
                      </a>
                      <p>{websitePhoto.websiteDesc}</p>
                    </div>
                  </div>
                </article>
              </div>

              {/* ROW 2: A cosa serve + Come farlo (lime frame) + Risorse */}
              <div className="of3-main-grid">
                {/* A cosa serve */}
                <article className="of2-card">
                  <header className="of2-card-head">
                    <div className="of2-card-head-left">
                      <Target size={16} />
                      <h3>A cosa serve</h3>
                    </div>
                  </header>
                  <p style={{ margin: 0, fontSize: 13, color: '#cbd5e1', lineHeight: 1.45 }}>
                    {selectedTask?.formContent?.purpose || selectedTask?.description || project.description || 'Definisce lo scopo operativo e architetturale di questo modulo.'}
                  </p>
                  <h4>Funzionalità principali</h4>
                  <ul className="of3-compact-list">
                    {featureItems.length > 0 ? (
                      featureItems.map((item, idx) => (
                        <li key={idx}>
                          <Check size={13} />
                          <span>{item}</span>
                        </li>
                      ))
                    ) : (
                      <li><Check size={13} /> <span>Pipeline trasparente con isolamento su porta 5777</span></li>
                    )}
                  </ul>
                </article>

                {/* Come farlo */}
                <article className="of2-card is-lime-frame">
                  <header className="of2-card-head of2-card-head-between">
                    <div className="of2-card-head-left">
                      <BookOpen size={16} />
                      <h3>Come farlo</h3>
                    </div>
                    {onOpenStudioEditor && (
                      <button className="of2-inline-link" type="button" onClick={onOpenStudioEditor}>
                        Studio Rami <ArrowRight size={12} />
                      </button>
                    )}
                  </header>
                  <ol className="of2-steps">
                    {procedureSteps.length > 0 ? (
                      procedureSteps.map((step, idx) => (
                        <li key={idx}>
                          <span className="of2-step-num">{idx + 1}</span>
                          <span>{step}</span>
                        </li>
                      ))
                    ) : (
                      <li><span className="of2-step-num">1</span> <span>Procedura operativa da definire.</span></li>
                    )}
                  </ol>
                </article>

                {/* Risorse */}
                <article className="of2-card">
                  <header className="of2-card-head of2-card-head-between">
                    <div className="of2-card-head-left">
                      <Link2 size={16} />
                      <h3>Risorse</h3>
                    </div>
                    <button className="of2-inline-link" type="button" onClick={() => setActiveTab('resources')}>
                      Gestisci <ArrowRight size={12} />
                    </button>
                  </header>
                  {linkedResources.length === 0 ? (
                    <p className="of-neutral-note" style={{ margin: '4px 0 0' }}>Nessuna risorsa collegata.</p>
                  ) : (
                    <ul className="of3-resource-list">
                      {linkedResources.slice(0, 4).map((entry) => (
                        <li key={entry.id}>
                          <span>{entry.name}</span>
                          <small>Resource Hub</small>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              </div>

              {/* ROW 3: Pics & Website (x) + Alternative (x) + AI Handoff (x) (lime frame) */}
              <div className="of3-bottom-grid">
                {/* Pics & Website (Mostra SOLO immagini e website caricati su projects/info/pics&website) */}
                <article className="of2-card">
                  <header className="of2-card-head of2-card-head-between">
                    <div className="of2-card-head-left">
                      <Image size={16} />
                      <h3>Pics &amp; Website ({userGallery.length})</h3>
                    </div>
                    <button className="of2-inline-link" type="button" onClick={() => setActiveTab('visuals')}>
                      Gestisci <ArrowRight size={12} />
                    </button>
                  </header>
                  {userGallery.length === 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '4px 0' }}>
                      <p className="of-neutral-note" style={{ margin: 0, fontSize: 12.5 }}>
                        Nessuna immagine o website caricato in <strong>Pics &amp; Website</strong> per questa cartella.
                      </p>
                      <button
                        type="button"
                        className="of2-inline-link"
                        style={{ alignSelf: 'flex-start', marginTop: 4, color: '#39ff14', fontSize: 12, cursor: 'pointer', background: 'none', border: 'none', padding: 0 }}
                        onClick={() => setActiveTab('visuals')}
                      >
                        + Carica immagini o aggiungi sito in Pics &amp; Website →
                      </button>
                    </div>
                  ) : (
                    <>
                      {userImages.length > 0 && (
                        <div className="of2-thumbs-grid">
                          {userImages.slice(0, 3).map((img, i) => (
                            <button
                              key={img.id || i}
                              type="button"
                              className="of2-thumb-item"
                              onClick={() => setPreviewImageModal({ url: img.url, name: img.name })}
                              title={img.name}
                            >
                              <img src={img.url} alt={img.name} />
                            </button>
                          ))}
                        </div>
                      )}
                      {userWebsites.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: userImages.length > 0 ? 6 : 0 }}>
                          {userWebsites.slice(0, 2).map((site) => (
                            <a
                              key={site.id}
                              href={site.url}
                              target="_blank"
                              rel="noreferrer"
                              className="of3-asset-link"
                            >
                              <span>{site.name}</span>
                              <ExternalLink size={12} />
                            </a>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </article>

                {/* Alternative */}
                <article className="of2-card">
                  <header className="of2-card-head of2-card-head-between">
                    <div className="of2-card-head-left">
                      <ArrowLeftRight size={16} />
                      <h3>Alternative ({parsedAlternatives.length})</h3>
                    </div>
                    <button className="of2-inline-link" type="button" onClick={() => setActiveTab('alternatives')}>
                      Apri <ArrowRight size={12} />
                    </button>
                  </header>
                  {parsedAlternatives.length > 0 ? (
                    <ul className="of3-compact-list">
                      {parsedAlternatives.slice(0, 3).map((alt, i) => (
                        <li key={i}>
                          <span>○</span>
                          <span>{alt.name}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="of-neutral-note" style={{ margin: '4px 0 0' }}>Nessuna alternativa salvata.</p>
                  )}
                </article>

                {/* AI Handoff */}
                <article className="of2-card is-lime-frame">
                  <header className="of2-card-head of2-card-head-between">
                    <div className="of2-card-head-left">
                      <Bot size={16} />
                      <h3>AI Handoff ({handoffList.length})</h3>
                    </div>
                    <button className="of2-inline-link" type="button" onClick={() => setActiveTab('handoff')}>
                      Apri <ArrowRight size={12} />
                    </button>
                  </header>
                  <small style={{ color: '#94a3b8', fontSize: 11.5 }}>
                    Chat del progetto da riprendere in un'altra AI.
                  </small>
                  {handoffList.length > 0 ? (
                    <div className="of3-handoff-list" style={{ marginTop: 4 }}>
                      {handoffList.slice(0, 2).map((h) => (
                        <div key={h.id}>
                          <span>
                            <strong>{h.title}</strong>
                            <small>{h.aiModel || 'ChatGPT'}</small>
                          </span>
                          <button
                            type="button"
                            className="pf-btn-ghost-sm"
                            style={{
                              background: 'rgba(255,255,255,0.06)',
                              border: '1px solid rgba(255,255,255,0.1)',
                              color: '#ffffff',
                              borderRadius: 6,
                              padding: '3px 8px',
                              fontSize: 11,
                              cursor: 'pointer',
                            }}
                            onClick={() => copyToClipboard(h.text || h.title || '', h.id)}
                          >
                            {copiedId === h.id ? 'Copiato' : 'Copia contesto'}
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="of-neutral-note" style={{ margin: '4px 0 0' }}>Nessuna chat salvata per questo progetto.</p>
                  )}
                </article>
              </div>
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════
              TAB 3: RISORSE (resources)
              ═════════════════════════════════════════════════════════════ */}
          {activeTab === 'resources' && (
            <div className="of2-focus-panel">
              <article className="of2-card">
                <header className="of2-card-head">
                  <div className="of2-card-head-left">
                    <Link2 size={16} className="of2-card-ico" />
                    <h3>Risorse e collegamenti del Resource Hub</h3>
                  </div>
                </header>

                <div style={{ display: 'flex', gap: 10 }}>
                  <input
                    type="text"
                    className="of-check-add"
                    style={{ flex: 1, padding: '8px 12px', borderRadius: 8, background: 'rgba(8,12,22,0.85)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
                    placeholder="Cerca risorse nel catalogo..."
                    value={resSearch}
                    onChange={(e) => setResSearch(e.target.value)}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, marginTop: 8 }}>
                  {catalog
                    .filter((c) => !resSearch.trim() || c.name.toLowerCase().includes(resSearch.toLowerCase()))
                    .slice(0, 8)
                    .map((item) => {
                      const isLinked = selectedTask?.formResourceIds?.includes(item.id);
                      return (
                        <div
                          key={item.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '9px 12px',
                            borderRadius: 8,
                            background: isLinked ? 'rgba(57,255,20,0.06)' : 'rgba(255,255,255,0.02)',
                            border: `1px solid ${isLinked ? 'rgba(57,255,20,0.3)' : 'rgba(255,255,255,0.06)'}`,
                          }}
                        >
                          <div>
                            <strong style={{ display: 'block', fontSize: 13, color: '#ffffff' }}>{item.name}</strong>
                            <small style={{ fontSize: 11, color: '#94a3b8' }}>{item.kind || 'Strumento'}</small>
                          </div>
                          {selectedTask && (
                            <button
                              type="button"
                              className="of4-add-pill"
                              style={{ borderColor: isLinked ? '#39ff14' : undefined }}
                              onClick={() => onToggleResourceLink && onToggleResourceLink(selectedTask.id, item.id)}
                            >
                              {isLinked ? 'Collegata ✓' : '+ Collega'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                </div>
              </article>
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════
              TAB 4: PICS & WEBSITE (visuals) — Caricamenti Personali
              ═════════════════════════════════════════════════════════════ */}
          {activeTab === 'visuals' && (
            <div className="of2-focus-panel">
              <article className="of2-card">
                <header className="of2-card-head">
                  <div className="of2-card-head-left">
                    <Image size={16} className="of2-card-ico" />
                    <h3>Pics &amp; Website · Caricamenti per {selectedTask ? selectedTask.title : project.name}</h3>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 12, color: '#94a3b8' }}>
                      {userImages.length} immagini · {userWebsites.length} website
                    </span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        if (e.target.files) {
                          handleUploadFiles(e.target.files);
                          e.target.value = '';
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="of4-add-pill"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploading}
                    >
                      {isUploading ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                      Carica Immagini
                    </button>
                  </div>
                </header>

                {/* Upload & Drag Zone */}
                <div
                  className={`of4-visual-empty-dropzone ${isDragOver ? 'is-dragover' : ''}`}
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                  onDragLeave={() => setIsDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragOver(false);
                    if (e.dataTransfer.files) handleUploadFiles(e.dataTransfer.files);
                  }}
                  style={{ padding: '24px 16px', minHeight: 110, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer', border: '1.5px dashed rgba(57,255,20,0.3)', borderRadius: 10, background: 'rgba(57,255,20,0.02)' }}
                >
                  <ImagePlus size={24} color="#39ff14" />
                  <span style={{ fontSize: 13, color: '#cbd5e1' }}>
                    Trascina qui nuovi screenshot / immagini o clicca per caricarle dal disco
                  </span>
                </div>

                {/* Section 1: Immagini e Screenshot caricati */}
                <div style={{ marginTop: 14 }}>
                  <h4 style={{ margin: '0 0 10px', fontSize: 13, fontWeight: 700, color: '#39ff14', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Screenshot &amp; Immagini Caricate ({userImages.length})
                  </h4>
                  {userImages.length > 0 ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12 }}>
                      {userImages.map((img) => (
                        <div
                          key={img.id}
                          style={{
                            position: 'relative',
                            borderRadius: 10,
                            overflow: 'hidden',
                            background: '#0a0e17',
                            border: '1px solid rgba(255,255,255,0.08)',
                          }}
                        >
                          <div style={{ aspectRatio: '16/10', cursor: 'pointer' }} onClick={() => setPreviewImageModal({ url: img.url, name: img.name })}>
                            <img src={img.url} alt={img.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 10px' }}>
                            <span style={{ fontSize: 12, color: '#e2e8f0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {img.name}
                            </span>
                            <button
                              type="button"
                              onClick={() => img.id && handleDeleteVisualItem(img.id)}
                              style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', padding: 2 }}
                              title="Elimina immagine"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="of-neutral-note" style={{ margin: 0 }}>
                      Nessun screenshot o immagine caricata per questa cartella. Carica dal disco o trascina nel box sopra.
                    </p>
                  )}
                </div>

                {/* Section 2: Siti Web & URL collegati */}
                <div style={{ marginTop: 20 }}>
                  <h4 style={{ margin: '0 0 10px', fontSize: 13, fontWeight: 700, color: '#39ff14', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Siti Web &amp; Risorse Collegate ({userWebsites.length})
                  </h4>

                  {/* Add website form */}
                  <form onSubmit={handleAddWebsiteLink} style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                    <input
                      type="text"
                      placeholder="Titolo sito (es. Documentazione API)"
                      value={formWebTitle}
                      onChange={(e) => setFormWebTitle(e.target.value)}
                      style={{ flex: 1, padding: '8px 12px', borderRadius: 8, background: 'rgba(8,12,22,0.85)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
                    />
                    <input
                      type="text"
                      placeholder="https://..."
                      value={formWebUrl}
                      onChange={(e) => setFormWebUrl(e.target.value)}
                      style={{ flex: 1.5, padding: '8px 12px', borderRadius: 8, background: 'rgba(8,12,22,0.85)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
                    />
                    <input
                      type="text"
                      placeholder="Tag (opzionale)"
                      value={formWebTags}
                      onChange={(e) => setFormWebTags(e.target.value)}
                      style={{ width: 140, padding: '8px 12px', borderRadius: 8, background: 'rgba(8,12,22,0.85)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
                    />
                    <button type="submit" className="of4-add-pill" style={{ height: 36, borderColor: '#39ff14' }} disabled={!formWebUrl.trim()}>
                      <Plus size={13} /> Salva Website
                    </button>
                  </form>

                  {userWebsites.length > 0 ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 8 }}>
                      {userWebsites.map((site) => (
                        <div
                          key={site.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '8px 12px',
                            borderRadius: 8,
                            background: 'rgba(255,255,255,0.03)',
                            border: '1px solid rgba(255,255,255,0.08)',
                          }}
                        >
                          <div style={{ minWidth: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Globe size={14} color="#39ff14" style={{ flexShrink: 0 }} />
                            <div style={{ minWidth: 0 }}>
                              <strong style={{ display: 'block', fontSize: 13, color: '#ffffff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {site.name}
                              </strong>
                              <a
                                href={site.url}
                                target="_blank"
                                rel="noreferrer"
                                style={{ fontSize: 11, color: '#38bdf8', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 3 }}
                              >
                                <span>{site.url.replace(/^https?:\/\//, '').slice(0, 28)}</span>
                                <ExternalLink size={10} />
                              </a>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => site.id && handleDeleteVisualItem(site.id)}
                            style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', padding: 4, flexShrink: 0 }}
                            title="Rimuovi website"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="of-neutral-note" style={{ margin: 0 }}>
                      Nessun sito web collegato per questa cartella. Usa il form sopra per collegarne uno.
                    </p>
                  )}
                </div>
              </article>
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════
              TAB 5: CHAT AI HANDOFF (handoff)
              ═════════════════════════════════════════════════════════════ */}
          {activeTab === 'handoff' && (
            <div className="of2-focus-panel">
              <div className="of-handoff-banner">
                <Bot size={20} />
                <div>
                  <strong>Chat AI Handoff — Continua lo stesso progetto su qualsiasi AI</strong>
                  <p>Incolla qui i riassunti delle sessioni di lavoro svolte con ChatGPT, Claude, Gemini o Codex per passarli all'altra AI con un click.</p>
                </div>
              </div>

              {/* Handoff Creator */}
              <article className="of2-card">
                <form onSubmit={handleSaveHandoff} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <input
                      type="text"
                      required
                      placeholder="Titolo sessione (es. Implementazione Sub-Tabs INFO)"
                      value={handoffTitle}
                      onChange={(e) => setHandoffTitle(e.target.value)}
                      style={{ flex: 2, padding: '8px 12px', borderRadius: 8, background: 'rgba(8,12,22,0.85)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
                    />
                    <select
                      value={handoffAi}
                      onChange={(e) => setHandoffAi(e.target.value)}
                      style={{ flex: 1, padding: '8px 12px', borderRadius: 8, background: 'rgba(8,12,22,0.85)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
                    >
                      <option value="ChatGPT">AI: ChatGPT</option>
                      <option value="Claude">AI: Claude</option>
                      <option value="Gemini">AI: Gemini</option>
                      <option value="Antigravity">AI: Antigravity</option>
                      <option value="Codex">AI: Codex</option>
                    </select>
                  </div>

                  <textarea
                    required
                    rows={4}
                    className="of-sec-textarea"
                    placeholder="Incolla il riassunto della chat AI (file toccati, decisioni architetturali, prossimi passi)..."
                    value={handoffSummary}
                    onChange={(e) => setHandoffSummary(e.target.value)}
                  />

                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button type="submit" className="of4-add-pill" style={{ background: '#39ff14', color: '#0b0f19', borderColor: '#39ff14' }}>
                      <Check size={13} /> Salva Riassunto Chat AI
                    </button>
                  </div>
                </form>
              </article>

              {/* Handoffs List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {handoffs.map((h) => (
                  <article key={h.id} className="of-handoff-card">
                    <div className="of-handoff-head">
                      <div className="of-handoff-meta">
                        <span className="of-handoff-badge">{h.aiModel || 'ChatGPT'}</span>
                        <strong style={{ fontSize: 14, color: '#ffffff' }}>{h.title || 'Sessione AI'}</strong>
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          className="of4-add-pill"
                          onClick={() => copyToClipboard(h.text || h.prompt || '', h.id)}
                        >
                          {copiedId === h.id ? <Check size={12} color="#39ff14" /> : <Copy size={12} />}
                          {copiedId === h.id ? 'Copiato!' : 'Copia per nuova AI'}
                        </button>
                        {onDeleteAiHandoff && (
                          <button
                            type="button"
                            onClick={() => onDeleteAiHandoff(project.id, h.id)}
                            style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer' }}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                    <pre className="of-handoff-code">{h.text || h.prompt}</pre>
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════
              TAB 6: ALTERNATIVE (alternatives)
              ═════════════════════════════════════════════════════════════ */}
          {activeTab === 'alternatives' && (
            <div className="of2-focus-panel">
              <article className="of2-card">
                <header className="of2-card-head">
                  <div className="of2-card-head-left">
                    <ArrowLeftRight size={16} className="of2-card-ico" />
                    <h3>Alternative per {selectedTask ? selectedTask.title : project.name}</h3>
                  </div>
                  <button type="button" className="of4-add-pill" onClick={handleSaveAlternativesNotes}>
                    <Check size={12} /> Salva modifiche
                  </button>
                </header>

                {/* Add new alternative form */}
                <form onSubmit={handleAddAlternativeRow} className="of-alt-form-row">
                  <div>
                    <label style={{ display: 'block', fontSize: 11, color: '#94a3b8', marginBottom: 3 }}>Soluzione</label>
                    <input
                      type="text"
                      required
                      placeholder="Es. Layout Bento"
                      value={altName}
                      onChange={(e) => setAltName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 11, color: '#94a3b8', marginBottom: 3 }}>Pro</label>
                    <input
                      type="text"
                      placeholder="Vantaggio principale"
                      value={altPro}
                      onChange={(e) => setAltPro(e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 11, color: '#94a3b8', marginBottom: 3 }}>Contro</label>
                    <input
                      type="text"
                      placeholder="Svantaggio o limite"
                      value={altContra}
                      onChange={(e) => setAltContra(e.target.value)}
                    />
                  </div>
                  <button type="submit">
                    <Plus size={13} /> Aggiungi
                  </button>
                </form>

                {/* Table */}
                <div className="of2-alt-table-wrap">
                  <table className="of2-alt-table">
                    <thead>
                      <tr>
                        <th>Soluzione</th>
                        <th>Pro</th>
                        <th>Contro</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parsedAlternatives.map((alt, i) => (
                        <tr key={i}>
                          <td><strong>{alt.name}</strong></td>
                          <td style={{ color: '#4ade80' }}>✓ {alt.pro}</td>
                          <td style={{ color: '#f87171' }}>✗ {alt.contra}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#94a3b8', marginTop: 12 }}>
                  Note e confronto libero
                </label>
                <textarea
                  className="of-sec-textarea"
                  rows={4}
                  value={altNotesDraft}
                  onChange={(e) => setAltNotesDraft(e.target.value)}
                  placeholder="Scrivi qui considerazioni, criteri di scelta o trade-off..."
                />
              </article>
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════
              TAB 7: NOTE (ideas) — Full Note Studio in INFO
              ═════════════════════════════════════════════════════════════ */}
          {activeTab === 'ideas' && (
            <div className="prj2-note-stage" style={{ padding: '0 4px 20px', minHeight: 0 }}>
              {/* Top Banner Card */}
              <div className="note6-banner-card">
                <div>
                  <span
                    className="kpi-eyebrow"
                    style={{ color: 'var(--accent-primary, #39ff14)' }}
                  >
                    AREA BOZZE &amp; IDEE · ZERO AUTOMATISMI
                  </span>
                  <h2 className="note6-banner-title">
                    Note di {selectedTask ? `${project.name} › ${selectedTask.title}` : project.name}
                  </h2>
                  <p className="note6-banner-desc">
                    Scrivi appunti, salva link di website e carica screenshot qui.{' '}
                    <strong>
                      Nulla entra nel Form Progetto finché non clicchi tu "Conferma nel Form Progetto"
                    </strong>{' '}
                    — se domani cambi idea, clicchi Elimina e resta tutto pulito!
                  </p>
                </div>

                <div className="note6-banner-actions">
                  <div className="segmented-control">
                    <button
                      type="button"
                      className={`seg-btn ${noteFilter === 'draft' ? 'active' : ''}`}
                      onClick={() => setNoteFilter('draft')}
                    >
                      In bozza (
                      {
                        (studio.entries || []).filter((e) => !e.confirmedToForm).length
                      }
                      )
                    </button>
                    <button
                      type="button"
                      className={`seg-btn ${noteFilter === 'all' ? 'active' : ''}`}
                      onClick={() => setNoteFilter('all')}
                    >
                      Tutte ({(studio.entries || []).length})
                    </button>
                  </div>
                </div>
              </div>

              {/* 2-Column Layout: Left NUOVA NOTA RAPIDA | Right Bozze in attesa di conferma */}
              <div className="note6-2col-grid">
                {/* Left Form */}
                <form
                  className="note6-form-card"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!noteTitle.trim() && !noteBody.trim() && noteAttachedUrls.length === 0 && noteAttachedPics.length === 0) return;
                    const tags = noteTagsInput
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean);
                    const fullText = noteBody.trim() || noteTitle.trim();
                    const folder = noteDestFolder || (selectedTask ? `${project.name} › ${selectedTask.title}` : `Generale · ${project.name}`);

                    if (onAddProjectNote) {
                      onAddProjectNote(project.id, {
                        title: noteTitle.trim() || 'Appunto rapido',
                        text: fullText,
                        kind: 'Bozza',
                        tags: tags.length ? tags : ['Note'],
                        folderName: folder,
                        urls: noteAttachedUrls,
                        pics: noteAttachedPics,
                      });
                    } else if (onAddNote) {
                      onAddNote(fullText);
                    }
                    setNoteTitle('');
                    setNoteBody('');
                    setNoteAttachedUrls([]);
                    setNoteAttachedPics([]);
                    setToast('Nota salvata in bozza.');
                  }}
                >
                  <span
                    className="kpi-eyebrow"
                    style={{ color: 'var(--accent-primary, #39ff14)' }}
                  >
                    NUOVA NOTA RAPIDA
                  </span>

                  <input
                    type="text"
                    placeholder="Titolo idea / appunto (es. Idea widget calendario)..."
                    value={noteTitle}
                    onChange={(e) => setNoteTitle(e.target.value)}
                  />

                  <textarea
                    rows={4}
                    placeholder="Scrivi liberamente cosa ti viene in mente..."
                    value={noteBody}
                    onChange={(e) => setNoteBody(e.target.value)}
                  />

                  <div className="note6-2fields">
                    <label className="builder-field-label">
                      <span>Cartella destinazione (opzionale)</span>
                      <select
                        value={noteDestFolder}
                        onChange={(e) => setNoteDestFolder(e.target.value)}
                      >
                        <option value={`Generale · ${project.name}`}>
                          Generale · {project.name}
                        </option>
                        {projectTasks.map((t) => (
                          <option key={t.id} value={`${project.name} › ${t.title}`}>
                            {t.title}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="builder-field-label">
                      <span>Tag (separati da virgola)</span>
                      <input
                        type="text"
                        placeholder="Dashboard, Widgets, Idea"
                        value={noteTagsInput}
                        onChange={(e) => setNoteTagsInput(e.target.value)}
                      />
                    </label>
                  </div>

                  {/* Quick Tag Pills */}
                  <div className="note6-quick-tags">
                    {[
                      'Dashboard',
                      'Widgets',
                      'Projects',
                      'Tasks',
                      'Resource Hub',
                      'Form',
                      'Note',
                    ].map((tg) => (
                      <button
                        key={tg}
                        type="button"
                        className="note6-tag-chip"
                        onClick={() =>
                          setNoteTagsInput((prev) =>
                            prev ? `${prev}, ${tg}` : tg
                          )
                        }
                      >
                        + {tg}
                      </button>
                    ))}
                  </div>

                  {/* Allega Website / URL */}
                  <div className="note6-attach-box">
                    <span className="note6-attach-lbl">
                      <Globe size={12} /> ALLEGA WEBSITE / URL
                    </span>
                    <div className="note6-url-row">
                      <input
                        type="text"
                        placeholder="Nome sito"
                        value={noteSiteName}
                        onChange={(e) => setNoteSiteName(e.target.value)}
                      />
                      <input
                        type="text"
                        placeholder="https://..."
                        value={noteSiteUrl}
                        onChange={(e) => setNoteSiteUrl(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn-secondary-calm"
                        onClick={() => {
                          if (!noteSiteUrl.trim()) return;
                          const safeUrl = /^https?:\/\//i.test(noteSiteUrl.trim())
                            ? noteSiteUrl.trim()
                            : `https://${noteSiteUrl.trim()}`;
                          const label = noteSiteName.trim() || safeUrl.replace(/^https?:\/\//, '').slice(0, 32);
                          setNoteAttachedUrls((prev) => [
                            ...prev,
                            { id: 'u-' + Date.now(), label, url: safeUrl },
                          ]);
                          setNoteSiteName('');
                          setNoteSiteUrl('');
                        }}
                      >
                        +
                      </button>
                    </div>
                    {noteAttachedUrls.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                        {noteAttachedUrls.map((u) => (
                          <span
                            key={u.id}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                              padding: '3px 8px',
                              borderRadius: 6,
                              background: 'rgba(57, 255, 20, 0.08)',
                              border: '1px solid rgba(57, 255, 20, 0.25)',
                              color: '#39ff14',
                              fontSize: 12,
                            }}
                          >
                            <Globe size={11} /> {u.label}
                            <button
                              type="button"
                              onClick={() => setNoteAttachedUrls((prev) => prev.filter((x) => x.id !== u.id))}
                              style={{
                                background: 'none',
                                border: 'none',
                                color: '#ef4444',
                                cursor: 'pointer',
                                padding: '0 2px',
                                fontWeight: 800,
                              }}
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Allega Pics / Screenshot */}
                  <div className="note6-attach-box">
                    <span className="note6-attach-lbl">
                      <Image size={12} /> ALLEGA PICS / SCREENSHOT
                    </span>
                    <input
                      ref={notePicInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        if (e.target.files) {
                          for (const file of Array.from(e.target.files)) {
                            const reader = new FileReader();
                            reader.onload = () => {
                              setNoteAttachedPics((prev) => [
                                ...prev,
                                {
                                  id: 'p-' + Date.now() + Math.random().toString(36).slice(2, 6),
                                  name: file.name,
                                  dataUrl: reader.result as string,
                                },
                              ]);
                            };
                            reader.readAsDataURL(file);
                          }
                          e.target.value = '';
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="note6-upload-btn"
                      onClick={() => notePicInputRef.current?.click()}
                    >
                      <Upload size={13} /> ↑ Carica immagini ({noteAttachedPics.length})
                    </button>
                    {noteAttachedPics.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                        {noteAttachedPics.map((p) => (
                          <div
                            key={p.id}
                            style={{
                              position: 'relative',
                              width: 54,
                              height: 38,
                              borderRadius: 6,
                              overflow: 'hidden',
                              border: '1px solid rgba(255, 255, 255, 0.2)',
                              background: '#000',
                            }}
                          >
                            <img
                              src={p.dataUrl}
                              alt={p.name}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                            <button
                              type="button"
                              onClick={() => setNoteAttachedPics((prev) => prev.filter((x) => x.id !== p.id))}
                              style={{
                                position: 'absolute',
                                top: 1,
                                right: 1,
                                width: 14,
                                height: 14,
                                borderRadius: '50%',
                                background: 'rgba(0,0,0,0.7)',
                                color: '#ff4d4f',
                                border: 'none',
                                fontSize: 10,
                                lineHeight: '12px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <button type="submit" className="note6-submit-lime">
                    <FileText size={14} /> Salva Nota in Bozza
                  </button>
                </form>

                {/* Right List of Draft / Saved Notes */}
                <div className="note6-list-col">
                  {((noteFilter === 'draft'
                    ? (studio.entries || []).filter((e) => !e.confirmedToForm)
                    : studio.entries || []
                  ).length === 0) ? (
                    <div className="note-empty-state">
                      <StickyNote size={28} className="note-empty-ico" />
                      <h4>Nessuna bozza in attesa</h4>
                      <p>Compila il modulo a sinistra e premi "Salva Nota in Bozza" per registrare un nuovo appunto.</p>
                    </div>
                  ) : (
                    (noteFilter === 'draft'
                      ? (studio.entries || []).filter((e) => !e.confirmedToForm)
                      : studio.entries || []
                    ).map((entry) => (
                      <article key={entry.id} className="note6-item-card">
                        <span className="note6-draft-eyebrow">
                          {entry.confirmedToForm
                            ? '✓ Confermata nel Form Progetto'
                            : 'Bozza in attesa di conferma'}
                        </span>
                        <h3 className="note6-item-title">
                          {entry.title || entry.text.split(' — ')[0].slice(0, 48)}
                        </h3>
                        <div className="note6-item-dest">
                          📁 Destinazione: {entry.folderName || `${project.name} › Generale`}
                        </div>
                        <p className="note6-item-desc">{entry.text}</p>

                        {/* Attached URLs */}
                        {entry.urls && entry.urls.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '6px 0' }}>
                            {entry.urls.map((u) => (
                              <a
                                key={u.id}
                                href={u.url}
                                target="_blank"
                                rel="noreferrer"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  padding: '3px 8px',
                                  borderRadius: 6,
                                  background: 'rgba(57, 255, 20, 0.08)',
                                  border: '1px solid rgba(57, 255, 20, 0.25)',
                                  color: '#39ff14',
                                  fontSize: 11.5,
                                  textDecoration: 'none',
                                }}
                              >
                                <Globe size={11} /> {u.label} <ExternalLink size={10} />
                              </a>
                            ))}
                          </div>
                        )}

                        {/* Attached Pics */}
                        {entry.pics && entry.pics.length > 0 && (
                          <div style={{ display: 'flex', gap: 8, margin: '6px 0', overflowX: 'auto' }}>
                            {entry.pics.map((p) => (
                              <div
                                key={p.id}
                                style={{
                                  width: 72,
                                  height: 48,
                                  borderRadius: 6,
                                  overflow: 'hidden',
                                  background: '#000',
                                  border: '1px solid rgba(255, 255, 255, 0.1)',
                                  flexShrink: 0,
                                }}
                              >
                                <img
                                  src={p.dataUrl}
                                  alt={p.name}
                                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                />
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="note6-item-tags">
                          {(entry.tags || ['Projects']).map((tg, idx) => (
                            <span key={idx} className="note6-green-tag">
                              #{tg}
                            </span>
                          ))}
                        </div>
                        <div className="note6-item-actions">
                          {!entry.confirmedToForm && onConfirmNoteToForm && (
                            <button
                              type="button"
                              className="btn-primary-lime"
                              onClick={() => {
                                onConfirmNoteToForm(
                                  project.id,
                                  entry.id
                                );
                                setToast('✓ Nota confermata nel Form Progetto!');
                              }}
                            >
                              <Check size={13} /> Conferma nel Form Progetto
                            </button>
                          )}
                          {onDeleteNote && (
                            <button
                              type="button"
                              className="btn-delete-ghost"
                              onClick={() => {
                                onDeleteNote(entry.id);
                                setToast('Nota eliminata.');
                              }}
                            >
                              <Trash2 size={13} /> Elimina
                            </button>
                          )}
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════
              TAB 8: PROMPT (prompts)
              ═════════════════════════════════════════════════════════════ */}
          {activeTab === 'prompts' && (
            <div className="of2-focus-panel">
              <article className="of2-card">
                <header className="of2-card-head">
                  <div className="of2-card-head-left">
                    <FileText size={16} className="of2-card-ico" />
                    <h3>Prompt usati con le AI per questo ramo</h3>
                  </div>
                </header>

                <form onSubmit={handleAddPrompt} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <input
                      type="text"
                      required
                      placeholder="Titolo prompt (es. System prompt per WBS validator)"
                      value={promptTitle}
                      onChange={(e) => setPromptTitle(e.target.value)}
                      style={{ flex: 2, padding: '8px 12px', borderRadius: 8, background: 'rgba(8,12,22,0.85)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
                    />
                    <select
                      value={promptAi}
                      onChange={(e) => setPromptAi(e.target.value)}
                      style={{ flex: 1, padding: '8px 12px', borderRadius: 8, background: 'rgba(8,12,22,0.85)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
                    >
                      <option value="ChatGPT">ChatGPT</option>
                      <option value="Claude">Claude</option>
                      <option value="Gemini">Gemini</option>
                      <option value="Codex">Codex</option>
                      <option value="Antigravity">Antigravity</option>
                    </select>
                  </div>

                  <textarea
                    required
                    rows={4}
                    className="of-sec-textarea"
                    placeholder="Incolla il prompt esatto da conservare..."
                    value={promptText}
                    onChange={(e) => setPromptText(e.target.value)}
                  />

                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button type="submit" className="of4-add-pill" style={{ background: '#39ff14', color: '#0b0f19', borderColor: '#39ff14' }}>
                      <Plus size={13} /> Salva Prompt
                    </button>
                  </div>
                </form>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
                  {localPrompts.map((p) => (
                    <div
                      key={p.id}
                      style={{
                        padding: '10px 14px',
                        borderRadius: 8,
                        background: 'rgba(255,255,255,0.025)',
                        border: '1px solid rgba(255,255,255,0.06)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: '#39ff14' }}>[{p.ai}] {p.title}</span>
                        <button
                          type="button"
                          className="of4-add-pill"
                          onClick={() => copyToClipboard(p.text, p.id)}
                        >
                          {copiedId === p.id ? 'Copiato!' : 'Copia'}
                        </button>
                      </div>
                      <pre className="of-handoff-code" style={{ maxHeight: 90 }}>{p.text}</pre>
                    </div>
                  ))}
                </div>
              </article>
            </div>
          )}
        </div>
      </div>

      {/* Universal Lightbox Modal for Any Screenshot / Image */}
      {previewImageModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.88)',
            backdropFilter: 'blur(8px)',
            zIndex: 10000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
          }}
          onClick={() => setPreviewImageModal(null)}
        >
          <div
            style={{ maxWidth: '92vw', maxHeight: '92vh', position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewImageModal(null)}
              style={{
                position: 'absolute',
                top: -14,
                right: -14,
                width: 32,
                height: 32,
                borderRadius: '50%',
                background: '#ef4444',
                color: '#fff',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 10px rgba(0,0,0,0.5)',
              }}
              title="Chiudi anteprima"
            >
              <X size={16} />
            </button>
            <img
              src={previewImageModal.url}
              alt={previewImageModal.name}
              style={{ maxWidth: '100%', maxHeight: '82vh', objectFit: 'contain', borderRadius: 10, border: '1px solid rgba(255,255,255,0.15)' }}
            />
            <div style={{ textAlign: 'center', marginTop: 12, color: '#ffffff', fontSize: 14, fontWeight: 600 }}>
              {previewImageModal.name}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
