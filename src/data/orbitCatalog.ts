import type { CatalogResource, FormSectionKey, RealProject, RealTask } from '../types';
import { withDiscoveryResources } from './discoveryCatalog';

export interface FormSectionMeta {
  key: FormSectionKey;
  stepGroup: 1 | 2 | 3 | 4;
  title: string;
  shortTitle: string;
  hint: string;
  accent: string;
}

export const FORM_SECTIONS_META: readonly FormSectionMeta[] = [
  {
    key: 'purpose',
    stepGroup: 1,
    title: 'A COSA SERVE',
    shortTitle: 'A cosa serve',
    hint: 'Scopo, problema risolto e importanza strategica del blocco o ramo.',
    accent: '#D4FF33',
  },
  {
    key: 'features',
    stepGroup: 1,
    title: 'FUNZIONALITÀ',
    shortTitle: 'Funzionalità',
    hint: 'Cosa deve fare nel concreto, stati, interazioni e comportamento atteso.',
    accent: '#38BDF8',
  },
  {
    key: 'resources',
    stepGroup: 2,
    title: 'RISORSE (RESOURCE HUB)',
    shortTitle: 'Risorse',
    hint: 'Website, librerie UI, Skills, MCP, AI Agents e asset Personal Design collegati (zero duplicati).',
    accent: '#22D3EE',
  },
  {
    key: 'alternatives',
    stepGroup: 2,
    title: 'ALTERNATIVE (PRO / CONTRO)',
    shortTitle: 'Alternative',
    hint: 'Confronto neutro tra soluzioni possibili (vantaggi, svantaggi, costi, quando conviene) senza scelte automatiche.',
    accent: '#A78BFA',
  },
  {
    key: 'procedure',
    stepGroup: 3,
    title: 'COME FARLO (PROCEDURA)',
    shortTitle: 'Come farlo',
    hint: 'Procedura operativa sequenziale per eseguire il ramo e completare le task finali.',
    accent: '#FACC15',
  },
  {
    key: 'visuals',
    stepGroup: 3,
    title: 'RIFERIMENTI VISIVI & PICS',
    shortTitle: 'Visivi & Pics',
    hint: 'Mockup, animazioni Personal Design, URL riferimenti visivi e percorso widget nel progetto.',
    accent: '#EC4899',
  },
  {
    key: 'dontForget',
    stepGroup: 4,
    title: 'COSA NON DIMENTICARE & CHECKLIST',
    shortTitle: 'Non dimenticare',
    hint: 'Errori già commessi da evitare, vincoli di leggibilità (Obsidian 15px) e checklist di verifica.',
    accent: '#FB7185',
  },
  {
    key: 'ideas',
    stepGroup: 4,
    title: 'NOTE, PROMPT & AI HANDOFF',
    shortTitle: 'Note & Prompt',
    hint: 'Esperienze personali, prompt salvati e riassunti Chat AI per riprendere il lavoro tra AI diverse.',
    accent: '#FB923C',
  },
];

export const FORM_4_STEPS = [
  {
    step: 1 as const,
    code: 'STEP 01',
    title: 'Scopo & Funzionalità',
    subtitle: 'A cosa serve · Cosa deve fare',
    color: '#D4FF33',
  },
  {
    step: 2 as const,
    code: 'STEP 02',
    title: 'Risorse & Alternative',
    subtitle: 'Ask Source Hub · Confronto Pro/Contro',
    color: '#38BDF8',
  },
  {
    step: 3 as const,
    code: 'STEP 03',
    title: 'Come Farlo & Riferimenti Visivi',
    subtitle: 'Procedura passo-passo · Task finali & Pics',
    color: '#FACC15',
  },
  {
    step: 4 as const,
    code: 'STEP 04',
    title: 'Cosa Non Dimenticare & Verifica',
    subtitle: 'Errori da evitare · Checklist · Prompt & Note',
    color: '#34D399',
  },
];

export interface ResourceFolderCategory {
  id: string;
  name: string;
  shortName: string;
  color: string;
  description: string;
  shortcutPinned?: boolean;
  /** True for folders that belong exclusively under a Website Logo tile and must never be mirrored in the left sidebar. */
  logoScoped?: boolean;
}

export const RESOURCE_FOLDERS: readonly ResourceFolderCategory[] = [
  {
    id: 'github-stars',
    name: 'Github Repository (Live)',
    shortName: 'Github Repository',
    color: '#FACC15',
    description: 'Tutti i repository GitHub a cui hai dato la stella, sincronizzati automaticamente.',
    shortcutPinned: true,
    logoScoped: true,
  },
  {
    id: 'repo-stars-to-check',
    name: 'Repo Stars To Check',
    shortName: 'Stars To Check',
    color: '#34D399',
    description: 'Nuovi repository aggiunti da Sync Stars in attesa del tuo controllo manuale.',
    shortcutPinned: true,
    logoScoped: true,
  },
  {
    id: 'best-repos-to-check',
    name: 'Best Repos To Check',
    shortName: 'Best Repos',
    color: '#F59E0B',
    description: 'Nuovi repository scoperti dal feed giornaliero di bestgithubrepositories.com in attesa di triage.',
    shortcutPinned: true,
    logoScoped: true,
  },
  {
    id: 'github-ai-ranking',
    name: 'Classifica AI (1–100)',
    shortName: 'Classifica 1–100',
    color: '#38BDF8',
    description: 'Classifica con punteggio 1–100 e motivo d’uso dei migliori repository GitHub per ORBIT 777, FORMA e PERSONAL OS.',
    shortcutPinned: true,
    logoScoped: true,
  },
  {
    id: 'resource-discovery',
    name: 'Discovery Catalog (Da Valutare)',
    shortName: 'Discovery',
    color: '#22D3EE',
    description: 'Catalogo unificato di risorse candidate classificate per progetto, categoria, tipologia, utilità, compatibilità e stato di installazione (da verificare prima di installare).',
    shortcutPinned: true,
  },
  {
    id: 'estetica-ui',
    name: 'Estetica, Bento & UI Design',
    shortName: 'Estetica & UI',
    color: '#D4FF33',
    description: 'Librerie componenti, Bento Grids, layout SaaS e riferimenti visivi per progettare interfacce.',
    shortcutPinned: true,
  },
  {
    id: 'ai-agents-mcp',
    name: 'AI Agents, Skills & MCP',
    shortName: 'AI & MCP',
    color: '#A78BFA',
    description: 'Quale AI/Skill/MCP usare a seconda della situazione, automazioni workflow e handoff tra chat.',
    shortcutPinned: true,
  },
  {
    id: 'github-repo',
    name: 'GitHub, Storage & Architettura',
    shortName: 'GitHub & Repo',
    color: '#34D399',
    description: 'Repository GitHub, Archify, database/storage (LocalStorage, JSON, SQLite, Supabase) e testing.',
    shortcutPinned: true,
  },
  {
    id: 'organizzazione',
    name: 'Sistemi a Cartelle & Produttività',
    shortName: 'Cartelle & Flussi',
    color: '#F59E0B',
    description: 'Modelli organizzativi a cartelle (es. Raindrop usato per Resource Hub e Projects › TASK).',
    shortcutPinned: true,
  },
  {
    id: 'archivio-workspace',
    name: 'Archivio Bookmark Workspace',
    shortName: 'Archivio',
    color: '#FB7185',
    description: 'Catalogo completo dei bookmark reali importati nel workspace ORBIT.',
    shortcutPinned: false,
  },
];

export interface GithubAiRankingEntry {
  rank: number;
  repo: string;
  url: string;
  score: number;
  reason: string;
  installed?: boolean;
  statusNote?: string;
}

export interface GithubAiRankingProject {
  id: 'orbit777' | 'forma' | 'personal-os';
  label: string;
  color: string;
  entries: readonly GithubAiRankingEntry[];
}

export const GITHUB_AI_RANKINGS_BY_PROJECT: readonly GithubAiRankingProject[] = [
  {
    id: 'orbit777',
    label: 'ORBIT 777',
    color: '#38BDF8',
    entries: [
      { rank: 1, repo: 'vectorize-io/hindsight', url: 'https://github.com/vectorize-io/hindsight', score: 95, installed: true, statusNote: 'MCP :8888 attivo', reason: 'Memoria long-term che impara nel tempo (retain/recall/reflect) condivisa tra Antigravity e Codex su bank orbit777.' },
      { rank: 2, repo: 'Graphify-Labs/graphify', url: 'https://github.com/Graphify-Labs/graphify', score: 94, installed: true, reason: 'Potenzia subito Ask Source e la memoria codebase cross-progetto via knowledge graph MCP/AST.' },
      { rank: 2, repo: 'AIAydin/Artemis', url: 'https://github.com/AIAydin/Artemis', score: 90, installed: true, reason: 'Riferimento diretto e canvas spaziale local-first per agenti paralleli in git worktree + approval gates.' },
      { rank: 3, repo: 'letta-ai/letta', url: 'https://github.com/letta-ai/letta', score: 86, reason: 'Fa evolvere i tuoi AI Handoff da log statici a vera memoria stateful continua.' },
      { rank: 4, repo: 'github/github-mcp-server', url: 'https://github.com/github/github-mcp-server', score: 84, installed: true, reason: 'Chiude il cerchio su PR, branch, commit e issue nel flusso condiviso Antigravity × Codex.' },
      { rank: 5, repo: 'apify/mcpc', url: 'https://github.com/apify/mcpc', score: 82, reason: 'Strumento migliore per testare, ispezionare ed estendere il server MCP su :5777.' },
      { rank: 6, repo: 'pbakaus/impeccable', url: 'https://github.com/pbakaus/impeccable', score: 80, reason: 'Protegge Dual-Theme e aree di lettura calme durante iterazioni rapide fatte da agenti.' },
      { rank: 7, repo: 'slb2248/ai-ux-patterns', url: 'https://github.com/slb2248/ai-ux-patterns', score: 78, reason: 'Pattern UX pronti per Ask Source, proposte staged e conferme umane.' },
      { rank: 8, repo: 'AgriciDaniel/claude-obsidian', url: 'https://github.com/AgriciDaniel/claude-obsidian', score: 76, reason: 'Modello LLM Wiki ottimo per collegare Studio Rami e Resource Hub.' },
      { rank: 9, repo: 'obsidianmd/obsidian-skills', url: 'https://github.com/obsidianmd/obsidian-skills', score: 74, reason: 'Utile per interoperabilità con formati aperti (JSON Canvas, Bases, Markdown).' },
      { rank: 10, repo: 'mem0ai/openmemory', url: 'https://github.com/mem0ai/openmemory', score: 72, reason: 'Comodo per portare sessioni tra Codex, Claude e OpenCode.' },
      { rank: 11, repo: 'tt-a1i/archify', url: 'https://github.com/tt-a1i/archify', score: 70, reason: 'Diagrammi architetturali interattivi dalla codebase per mappare WBS e flussi.' },
      { rank: 12, repo: 'stablyai/orca', url: 'https://github.com/stablyai/orca', score: 65, reason: 'Buona ispirazione per runtime remoto/mobile multi-agente, non urgente ora.' },
      { rank: 13, repo: 'obra/superpowers', url: 'https://github.com/obra/superpowers', score: 62, reason: 'Migliora il processo di sviluppo con subagent, ma non entra nel prodotto.' },
    ],
  },
  {
    id: 'forma',
    label: 'FORMA',
    color: '#c8f135',
    entries: [
      { rank: 1, repo: 'cosscom/ui', url: 'https://github.com/cosscom/ui', score: 93, installed: true, reason: 'React 19 + Tailwind v4 + Base UI + TanStack Table: ideale per movimenti, DEBs Manager e scadenze.' },
      { rank: 2, repo: 'formkit/auto-animate', url: 'https://github.com/formkit/auto-animate', score: 88, installed: true, reason: 'Micro-transizioni zero-config per filtri, liste, scadenze e tab modali (leggero anche su Capacitor).' },
      { rank: 3, repo: 'pbakaus/impeccable', url: 'https://github.com/pbakaus/impeccable', score: 85, reason: 'Mantiene alta la coerenza di Velvet Glass mentre aggiungi viste e pannelli.' },
      { rank: 4, repo: 'shadcn-ui/ui', url: 'https://github.com/shadcn-ui/ui', score: 82, reason: 'Primitive accessibili e personalizzabili per form, date picker, popover e modali.' },
      { rank: 5, repo: 'slb2248/ai-ux-patterns', url: 'https://github.com/slb2248/ai-ux-patterns', score: 79, reason: 'Raffina Spazio AI Gemini (anteprime azioni, conferme, undo a 5 livelli).' },
      { rank: 6, repo: 'LuxAlgo/trade-journal', url: 'https://github.com/LuxAlgo/trade-journal', score: 74, reason: 'Ottimo riferimento local-first per calendario P&L, analisi annuali e AI reflection.' },
      { rank: 7, repo: 'codedthemes/uiable', url: 'https://github.com/codedthemes/uiable', score: 71, reason: 'Extra componenti React 19 + Tailwind v4, ma secondario se adotti cosscom/ui.' },
      { rank: 8, repo: 'LuxAlgo/Vela', url: 'https://github.com/LuxAlgo/Vela', score: 64, reason: 'Grafici Canvas eccellenti, ma sovradimensionati se resti su budget/risparmi senza trading.' },
      { rank: 9, repo: 'nextlevelbuilder/ui-ux-pro-max-skill', url: 'https://github.com/nextlevelbuilder/ui-ux-pro-max-skill', score: 60, reason: 'Aiuto per rifinitura mobile/Capacitor, in parte sovrapposto a impeccable.' },
      { rank: 10, repo: 'LuxAlgo/broker-sdk', url: 'https://github.com/LuxAlgo/broker-sdk', score: 48, reason: 'Utile solo se in futuro colleghi broker/exchange/portafogli live.' },
      { rank: 11, repo: 'virattt/ai-financial-agent', url: 'https://github.com/virattt/ai-financial-agent', score: 40, reason: 'Rilevante solo se espandi Forma alla ricerca investimenti.' },
    ],
  },
  {
    id: 'personal-os',
    label: 'PERSONAL OS',
    color: '#a855f7',
    entries: [
      { rank: 1, repo: 'cosscom/ui', url: 'https://github.com/cosscom/ui', score: 95, installed: true, reason: 'Valore massimo per completare Module Builder (Schemas, Views Tabella/Card, Widgets e CRUD).' },
      { rank: 2, repo: 'shadcn-ui/ui', url: 'https://github.com/shadcn-ui/ui', score: 91, installed: true, statusNote: 'Pronto (components.json)', reason: 'Base componibile perfetta per uniformare tutti i 9 moduli e i dialog/drawer.' },
      { rank: 3, repo: 'formkit/auto-animate', url: 'https://github.com/formkit/auto-animate', score: 89, installed: true, reason: 'Impatto immediato su Tasks Operational Deck (checklist inline, Vault) e Lists.' },
      { rank: 4, repo: 'ChromeDevTools/chrome-devtools-mcp', url: 'https://github.com/ChromeDevTools/chrome-devtools-mcp', score: 85, installed: true, statusNote: 'Attivo', reason: 'Fondamentale per mantenere ed estendere la suite QA (94 E2E) e il debug UI.' },
      { rank: 5, repo: 'magicuidesign/magicui', url: 'https://github.com/magicuidesign/magicui', score: 81, installed: true, statusNote: 'Registro @magicui', reason: 'Eleva Home Multi-Dashboard e Top KPI Telemetry Card senza appesantire il codice.' },
      { rank: 6, repo: 'raindropio/developer-site', url: 'https://github.com/raindropio/developer-site', score: 78, reason: 'API/modello pronto per portare Resource Hub su sync cloud multi-dispositivo.' },
      { rank: 7, repo: 'lucide-icons/lucide', url: 'https://github.com/lucide-icons/lucide', score: 76, installed: true, statusNote: 'Già in uso', reason: 'Set icone pulito e coerente per tutti i 9 moduli e le Quick Actions.' },
      { rank: 8, repo: 'pbakaus/impeccable', url: 'https://github.com/pbakaus/impeccable', score: 74, reason: 'Utile per l’audit finale di coerenza Aurora/V2 prima del deploy in produzione.' },
      { rank: 9, repo: 'obsidianmd/obsidian-skills', url: 'https://github.com/obsidianmd/obsidian-skills', score: 71, reason: 'Pattern Bases utile per evolvere viste, schemi e template del Builder.' },
      { rank: 10, repo: 'kepano/kepano-obsidian', url: 'https://github.com/kepano/kepano-obsidian', score: 66, reason: 'Buona ispirazione bottom-up per Personal 4-Quadranti, habit e cataloghi.' },
      { rank: 11, repo: 'Adityakishore0/ScrollX-UI', url: 'https://github.com/Adityakishore0/ScrollX-UI', score: 58, reason: 'Extra animazioni UI, ridondante se usi già Magic UI.' },
      { rank: 12, repo: 'opf/openproject', url: 'https://github.com/opf/openproject', score: 45, reason: 'Troppo enterprise; utile solo come spunto per motore ricorrenze/planning.' },
    ],
  },
];

export const BUILTIN_CURATED_RESOURCES: readonly CatalogResource[] = [
  {
    id: 'orbit:builtin:coss-primitives',
    name: 'COSS UI & Radix/Base UI Primitives',
    description: 'Componenti accessibili per dialog, tabs, drawer, popover, select e controlli segmentati usati in ORBIT 777.',
    purpose: 'Costruire shell, barre a pillole, modali e pannelli Bento solidi e accessibili.',
    whenToUse: 'Quando implementi nuovi pannelli, filtri, sub-tab o form in React.',
    url: 'https://coss.com/ui',
    kind: 'library',
    tags: ['ui-library', 'react', 'tailwind', 'open-source'],
    status: 'active',
    notes: 'Skill coss e coss-particles disponibili in Antigravity.',
    strengths: 'Open Source · Copy-paste ready',
    usedIn: ['ORBIT 777 Shell', 'INFO & Studio Rami', 'Base Form'],
    folderId: 'estetica-ui',
    isFreeOrOpenSource: true,
  },
  {
    id: 'orbit:builtin:bento-grids',
    name: 'BentoGrids.com — Curated Bento Grid & UI Reference',
    description: 'Galleria curata di layout Bento modulari ad alto contrasto per dashboard e pannelli operativi.',
    purpose: 'Riferimento strutturale per griglie compatte, gerarchia tipografica 15px e card ordinate.',
    whenToUse: 'Fase di design interfaccia per Dashboard, Panoramica, INFO e Studio Rami.',
    url: 'https://bentogrids.com',
    kind: 'website',
    tags: ['estetica', 'bento', 'ui-design', 'layout'],
    status: 'active',
    notes: 'Riferimento per il layout Bento a 2 e 3 colonne di ORBIT 777.',
    strengths: 'Gratis · Esempi reali ad alto contrasto',
    usedIn: ['Dashboard Generale', 'Projects › INFO & Studio Rami', 'Base Form'],
    folderId: 'estetica-ui',
    isFreeOrOpenSource: true,
  },
  {
    id: 'orbit:builtin:ui-primitives',
    name: 'React 18 + TypeScript + Vite 6 Runtime (:5777)',
    description: 'Stack frontend principale di ORBIT 777 con compilazione istantanea, HMR e strictPort su porta 5777.',
    purpose: 'Eseguire l’applicazione web con tipizzazione rigorosa e zero conflitti di porta.',
    whenToUse: 'Core architecture, componenti React, hook di stato e pipeline di build.',
    url: 'https://vite.dev',
    kind: 'library',
    tags: ['react', 'typescript', 'vite', 'runtime'],
    status: 'active',
    notes: 'Configurato in vite.config.ts con strictPort: true su 5777.',
    strengths: 'Build < 1s · Type safety completa',
    usedIn: ['Core Architecture & Shell (:5777)', 'Build Pipeline'],
    folderId: 'github-repo',
    isFreeOrOpenSource: true,
  },
  {
    id: 'orbit:builtin:lucide-icons',
    name: 'Lucide Icons — Clean Vector Icon Set',
    description: 'Libreria di icone vettoriali coerenti usata in tutta la shell ORBIT.',
    purpose: 'Iconografia nitida per cartelle, stati, KPI e azioni rapide.',
    whenToUse: 'In ogni vista per distinguere visivamente rami, priorità e strumenti.',
    url: 'https://lucide.dev',
    kind: 'library',
    tags: ['icons', 'svg', 'open-source'],
    status: 'active',
    notes: 'Installata nel workspace.',
    strengths: 'MIT Open Source · Leggera',
    usedIn: ['Shell 777', 'Albero Cartelle Colorate', 'OS / Tasks & Work'],
    folderId: 'estetica-ui',
    isFreeOrOpenSource: true,
  },
  {
    id: 'orbit:builtin:xyflow',
    name: 'XYFlow / SVG Cubic Bézier Organic Tree Engine',
    description: 'Motore per grafi nodali, alberi organici curvi e mappe WBS interattive con illuminazione percorso.',
    purpose: 'Visualizzare i rami del progetto come mappa spaziale o mindmap organica.',
    whenToUse: 'In Canvas Spaziale e nella Mappa WBS dei rami.',
    url: 'https://reactflow.dev',
    kind: 'library',
    tags: ['canvas', 'mindmap', 'graph', 'open-source'],
    status: 'active',
    notes: 'Usato per il prototipo spaziale 777.',
    strengths: 'Open Source · Zoom & Pan fluidi',
    usedIn: ['Canvas Spaziale 777', 'Albero Organico dei Rami'],
    folderId: 'github-repo',
    isFreeOrOpenSource: true,
  },
  {
    id: 'orbit:builtin:shared-storage',
    name: 'ORBIT Shared Workspace Storage (JSON + Atomic Snapshot & Backup)',
    description: 'Archivio locale shared-workspace-v1/workspace.json con revisioni atomiche, backup e lettura sicura.',
    purpose: 'Preservare tutti i progetti (ORBIT, FORMA, POSB, PROVA), task, formContent e Resource Hub.',
    whenToUse: 'Connesso in sola lettura in ORBIT 777 per proteggere al 100% i dati reali.',
    url: 'file:///Users/tnfa1177/Library/Application Support/Orbit/shared-workspace-v1/workspace.json',
    kind: 'storage',
    tags: ['storage', 'json', 'backup', 'read-only'],
    status: 'active',
    notes: 'Guida completa in ORBIT › FORM › 2.1 DATABASE E STORAGE.',
    strengths: 'Locale · Zero latenza · Backup per ogni revisione',
    usedIn: ['ORBIT › FORM (2.1 Database e Storage)', 'ORBIT 777 Read-Only Bridge'],
    folderId: 'github-repo',
    isFreeOrOpenSource: true,
  },
  {
    id: 'orbit:builtin:ai-wizard-agent',
    name: 'ORBIT AI Wizard & Multi-AI Chat Handoff',
    description: 'Flusso per salvare prompt e riassunti di chat lunghe da ricaricare quando passi da un’AI all’altra (ChatGPT, Claude, Gemini, Antigravity).',
    purpose: 'Non perdere mai il contesto tra sessioni o tra AI diverse sullo stesso progetto.',
    whenToUse: 'Quando una chat diventa lunga o cambi agente AI.',
    url: '#studio-rami',
    kind: 'ai-agent',
    tags: ['ai-agent', 'handoff', 'prompts', 'workflow'],
    status: 'active',
    notes: 'Integrato con Form Progetto e Note.',
    strengths: 'Continuità totale tra AI diverse',
    usedIn: ['Form Progetto › Chat AI Handoff', 'AI Wizard'],
    folderId: 'ai-agents-mcp',
    isFreeOrOpenSource: true,
  },
  {
    id: 'orbit:builtin:guardian-agent',
    name: 'ORBIT Project Guardian & Pre-Task MCP Reminder',
    description: 'Controllo integrità dati, audit modifiche e promemoria automatico di quali MCP/Skill e step usare quando inizi una task.',
    purpose: 'Evitare regressioni, perdita dati o dimenticanze sugli strumenti disponibili.',
    whenToUse: 'Prima di avviare una task o modificare lo storage.',
    url: '#focus',
    kind: 'ai-agent',
    tags: ['guardian', 'mcp', 'audit', 'verifica'],
    status: 'active',
    notes: 'Include la nota salvata dall’utente sul promemoria MCP ad avvio task.',
    strengths: 'Zero perdita dati · Checklist pre-esecuzione',
    usedIn: ['ORBIT › FORM (4 Test & Verifiche)', 'Studio Rami › Step 04'],
    folderId: 'ai-agents-mcp',
    isFreeOrOpenSource: true,
  },
  {
    id: 'orbit:builtin:mcp-server',
    name: 'MCP Hub & Antigravity Skills Catalog',
    description: 'Connessioni verificate a MCP server e skill specializzate (Archify, Magic UI, COSS, Gemini API, Docs).',
    purpose: 'Sapere subito quali MCP e skill attivare per ogni ramo del progetto.',
    whenToUse: 'Durante la compilazione del Form e l’avvio di una task.',
    url: '#studio-rami',
    kind: 'mcp',
    tags: ['mcp', 'skills', 'antigravity'],
    status: 'active',
    notes: 'Catalogo strumenti operativi per gli agenti.',
    strengths: 'Integrazione diretta nell’ambiente di lavoro',
    usedIn: ['ORBIT › FORM (2.2 API & MCP)', 'Builder Task/Rami'],
    folderId: 'ai-agents-mcp',
    isFreeOrOpenSource: true,
  },
  {
    id: 'github:official:mcp-server',
    name: 'GitHub Official MCP Server (github-mcp-server)',
    description: 'Server MCP ufficiale di GitHub installato in locale (stdio via ~/.local/bin/orbit777-github-mcp) per PR, branch, commit, issue, Actions e repo di ORBIT 777.',
    purpose: 'Gestire direttamente repository, branch, PR e issue di aideficente8-pixel/ORBIT777 da Antigravity e Codex.',
    whenToUse: 'Per aprire/revisionare PR, controllare commit/branch o sincronizzare issue e workflow GitHub.',
    url: 'https://github.com/github/github-mcp-server',
    kind: 'mcp',
    tags: ['github', 'mcp', 'pr', 'git', 'antigravity', 'codex'],
    status: 'active',
    notes: 'Configurato in ~/.gemini/config/mcp_config.json e ~/.codex/config.toml (OAuth PKCE nativo o PAT opzionale in ~/.config/orbit777/bridge.env).',
    strengths: 'Binario nativo macOS arm64 · Zero Docker · Condiviso Antigravity × Codex',
    usedIn: ['ORBIT777 (Multi-Agent GitHub Workflow)', 'ORBIT › FORM (2.2 API & MCP)'],
    folderId: 'ai-agents-mcp',
    isFreeOrOpenSource: true,
  },
  {
    id: 'graphify:local:knowledge-graph',
    name: 'Graphify — Knowledge Graph & AST Codebase Map',
    description: 'Knowledge graph locale deterministico (AST via tree-sitter) e MCP remoto collegato a aideficente8-pixel/ORBIT777: genera graphify-out/graph.html, GRAPH_REPORT.md e graph.json a 0 token.',
    purpose: 'Esplorare dipendenze, hub architetturali, chiamanti e impatto modifiche di ORBIT 777 risparmiando contesto AI.',
    whenToUse: 'Dopo refactor importanti (npm run graphify:update), per mappare i file centrali o interrogare l’architettura via /graphify.',
    url: 'https://github.com/Graphify-Labs/graphify',
    kind: 'mcp',
    tags: ['graphify', 'knowledge-graph', 'ast', 'mcp', 'antigravity', 'codex'],
    status: 'active',
    notes: 'Skill /graphify installata su Antigravity e Codex; indice cloud pronto (ORBIT777 + FORMA) e grafo locale in graphify-out/.',
    strengths: '1.097 nodi · 2.645 archi · 0 token · Aggiornamento locale istantaneo',
    usedIn: ['ORBIT777 (Ask Source & Architecture)', 'ORBIT › FORM (2.2 API & MCP)'],
    folderId: 'ai-agents-mcp',
    isFreeOrOpenSource: true,
  },
  {
    id: 'artemis:local:spatial-canvas',
    name: 'Artemis — Local-First Multi-Agent Spatial Canvas',
    description: 'Canvas spaziale desktop local-first (installato in ~/.local/share/artemis, comando npm run artemis) per orchestrare Codex, Claude Code, Gemini CLI e OpenCode in Git worktree isolati con approval gates.',
    purpose: 'Eseguire sessioni multi-agente in parallelo su ORBIT 777 senza toccare il checkout principale finché non approvi il diff.',
    whenToUse: 'Quando vuoi lanciare più agenti in parallelo su feature/refactor di ORBIT 777 con review umana obbligatoria.',
    url: 'https://github.com/AIAydin/Artemis',
    kind: 'ai-agent',
    tags: ['artemis', 'canvas', 'multi-agent', 'git-worktree', 'local-first'],
    status: 'active',
    notes: 'Installato da sorgente con Node 22.14 + pnpm in ~/.local/share/artemis; avvio rapido via ~/.local/bin/orbit777-artemis.',
    strengths: 'Zero telemetria · Git worktree isolati · Human approval gates',
    usedIn: ['ORBIT777 (Multi-Agent Spatial Execution)', 'Studio Rami'],
    folderId: 'ai-agents-mcp',
    isFreeOrOpenSource: true,
  },
  {
    id: 'chatgpt:skill:/figma-generate-design',
    name: 'Skill · Figma & Visual Layout Drafting',
    description: 'Composizione bozze layout (Figma / Excel collage) prima della scrittura del codice.',
    purpose: 'Validare proporzioni e gerarchia dei widget prima di implementare.',
    whenToUse: 'Step 01-03 su Look Interfaccia e Dashboard.',
    url: 'https://www.figma.com',
    kind: 'skill',
    tags: ['figma', 'design', 'layout', 'skill'],
    status: 'active',
    notes: 'Collegata ai nodi Look Interfaccia di PROVA.',
    strengths: 'Piano Free disponibile',
    usedIn: ['ORBIT › FORM (1.1.1 Look Interfaccia)'],
    folderId: 'estetica-ui',
    isFreeOrOpenSource: true,
  },
  {
    id: 'chatgpt:plugin:Supabase',
    name: 'Supabase — Open Source Postgres & Auth Backend',
    description: 'Alternativa cloud open-source con database PostgreSQL, autenticazione, storage e realtime.',
    purpose: 'Quando serve sincronizzazione multi-dispositivo o database cloud relazionale.',
    whenToUse: 'Confrontato in ORBIT › FORM › 2.1 Database e Storage.',
    url: 'https://supabase.com',
    kind: 'service',
    tags: ['database', 'supabase', 'postgres', 'open-source'],
    status: 'active',
    notes: 'Usato anche come riferimento per le aree di lettura calme.',
    strengths: 'Open Source · Free Tier generoso',
    usedIn: ['ORBIT › FORM (2.1 Database e Storage)', 'TNcrashFA Fase 1'],
    folderId: 'github-repo',
    isFreeOrOpenSource: true,
  },
];

export function classifyResourceFolder(res: CatalogResource): string {
  if (res.folderId) return res.folderId;
  const hay = `${res.id} ${res.name} ${res.description} ${res.url} ${res.tags.join(' ')}`.toLowerCase();
  if (hay.includes('personal-design') || hay.includes('personal design') || hay.includes('hexagon') || hay.includes('meteor') || hay.includes('ripple-sonar') || hay.includes('flickering-grid')) {
    return 'personal-design';
  }
  if (hay.includes('raindrop') || hay.includes('bookmark') || hay.includes('trello') || hay.includes('notion')) {
    return 'organizzazione';
  }
  if (
    hay.includes('magicui') ||
    hay.includes('magic ui') ||
    hay.includes('shadcn') ||
    hay.includes('21st.dev') ||
    hay.includes('coss') ||
    hay.includes('aceternity') ||
    hay.includes('bento') ||
    hay.includes('saaspo') ||
    hay.includes('nicelydone') ||
    hay.includes('uigarage') ||
    hay.includes('preline') ||
    hay.includes('tremor') ||
    hay.includes('cult-ui') ||
    hay.includes('mui') ||
    hay.includes('figma') ||
    hay.includes('ui ')
  ) {
    return 'estetica-ui';
  }
  if (
    hay.includes('agent') ||
    hay.includes('chatgpt') ||
    hay.includes('llamaindex') ||
    hay.includes('n8n') ||
    hay.includes('skill') ||
    hay.includes('mcp') ||
    hay.includes('prompt') ||
    hay.includes('gemini') ||
    hay.includes('openai')
  ) {
    return 'ai-agents-mcp';
  }
  if (
    hay.includes('github') ||
    hay.includes('archify') ||
    hay.includes('supabase') ||
    hay.includes('playwright') ||
    hay.includes('expo') ||
    hay.includes('storage') ||
    hay.includes('xyflow')
  ) {
    return 'github-repo';
  }
  return 'archivio-workspace';
}

export function mergeResourceCatalog(workspaceResources: CatalogResource[]): CatalogResource[] {
  const byId = new Map<string, CatalogResource>();

  for (const b of BUILTIN_CURATED_RESOURCES) {
    byId.set(b.id, { ...b, folderId: classifyResourceFolder(b) });
  }

  for (const r of workspaceResources) {
    if (
      r.id.startsWith('orbit:builtin:personal-design-') ||
      r.kind === 'personal-design' ||
      String(r.url || '').includes('/personal-design/') ||
      String(r.livePreviewUrl || '').includes('/personal-design/') ||
      String(r.url || '').includes('orbit-bento-4-stili-lab.html') ||
      String(r.livePreviewUrl || '').includes('orbit-bento-4-stili-lab.html')
    ) {
      continue;
    }
    const isRaindrop =
      r.url.toLowerCase().includes('raindrop.io') ||
      r.name.toLowerCase().includes('raindrop');
    const usedIn = isRaindrop
      ? ['Resource Hub (Albero Cartelle)', 'Projects › TASK (Mappa Cartelle)']
      : r.usedIn?.length
        ? r.usedIn
        : [];
    const enriched: CatalogResource = {
      ...r,
      name: isRaindrop && r.name === 'All bookmarks' ? 'Raindrop.io — Sistema Cartelle (Resource Hub & Tasks)' : r.name,
      description:
        isRaindrop && !r.description
          ? 'Sistema di organizzazione a cartelle annidate preso a modello sia per il Resource Hub sia per la Mappa di Projects › TASK.'
          : r.description,
      usedIn,
      isFreeOrOpenSource:
        r.isFreeOrOpenSource ??
        /open.?source|free|gratis|shadcn|coss|lucide|magicui|21st|playwright|archify|supabase|raindrop/i.test(
          `${r.name} ${r.url} ${r.description}`
        ),
    };
    enriched.folderId = classifyResourceFolder(enriched);
    byId.set(enriched.id, enriched);
  }

  return withDiscoveryResources(Array.from(byId.values()));
}

/**
 * Folder color by WBS depth (confirmed by user in step 155):
 * L1: Gold (#FACC15)
 * L2: Cyan (#22D3EE) or Magenta (#D946EF) if it has children
 * L3: Emerald (#22C55E)
 * L4: Coral (#F43F5E)
 * L5+: Violet (#A855F7)
 */
export function getFolderColorByDepth(depth: number, hasChildren: boolean): string {
  if (depth <= 0) return '#FACC15'; // L1 Gold
  if (depth === 1) return hasChildren ? '#D946EF' : '#22D3EE'; // L2 Magenta / Cyan
  if (depth === 2) return '#22C55E'; // L3 Emerald
  if (depth === 3) return '#F43F5E'; // L4 Coral
  return '#A855F7'; // L5+ Violet
}

export function getTaskDepth(wbsCode: string): number {
  if (!wbsCode) return 0;
  return Math.max(0, wbsCode.split('.').length - 1);
}

/**
 * Primary 4 rail projects confirmed in architecture proposal:
 * ORBIT, FORMA, POSB, PROVA (plus secondary projects accessible via drawer/dropdown).
 */
export const PRIMARY_RAIL_CODES = ['ORBIT777'] as const;

export function getDisplayBadgeForProject(p: RealProject): string {
  if (p.code === 'ORBIT777') return '777';
  if (p.code === 'POSB') return 'POSB';
  if (p.code === 'PROVAF') return 'FORM';
  return p.code.slice(0, 5).toUpperCase();
}

export function getAccentForProject(p: RealProject): string {
  switch (p.code) {
    case 'ORBIT777':
    case 'ORBIT':
      return '#38BDF8';
    case 'POSB':
      return '#A855F7';
    case 'PROVAF':
      return '#34D399';
    default:
      return p.color || '#38BDF8';
  }
}

export function suggestResourcesForQuery(
  queryText: string,
  catalog: CatalogResource[],
  linkedIds: string[] = []
): CatalogResource[] {
  const q = queryText.toLowerCase().trim();
  const linkedSet = new Set(linkedIds);

  const scored = catalog
    .filter(
      (res) =>
        !linkedSet.has(res.id) &&
        !res.id.startsWith('orbit:builtin:personal-design-') &&
        res.kind !== 'personal-design'
    )
    .map((res) => {
      let score = 0;
      if (res.folderId !== 'archivio-workspace') score += 15;
      if (res.isFreeOrOpenSource) score += 8;

    const hay = `${res.name} ${res.description} ${res.purpose} ${res.tags.join(' ')} ${res.usedIn.join(' ')}`.toLowerCase();
    if (q) {
      const tokens = q.split(/\s+/).filter((t) => t.length > 2);
      for (const tok of tokens) {
        if (hay.includes(tok)) score += 20;
      }
      if (
        (q.includes('look') || q.includes('ui') || q.includes('dashboard') || q.includes('widget') || q.includes('bento') || q.includes('card') || q.includes('estetica')) &&
        (res.folderId === 'estetica-ui' || res.folderId === 'personal-design')
      ) {
        score += 25;
      }
      if (
        (q.includes('database') || q.includes('storage') || q.includes('architettura') || q.includes('json') || q.includes('backup')) &&
        res.folderId === 'github-repo'
      ) {
        score += 25;
      }
      if (
        (q.includes('ai') || q.includes('agent') || q.includes('wizard') || q.includes('mcp') || q.includes('guardian') || q.includes('automazioni')) &&
        res.folderId === 'ai-agents-mcp'
      ) {
        score += 25;
      }
      if (
        (q.includes('cartell') || q.includes('resource') || q.includes('task') || q.includes('mappa')) &&
        res.folderId === 'organizzazione'
      ) {
        score += 30;
      }
    }
    return { res, score };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 14)
    .map((s) => s.res);
}

export function getStarterFormForTopic(title: string, wbsCode = ''): Partial<Record<FormSectionKey, string>> {
  const hay = `${wbsCode} ${title}`.toLowerCase();
  if (hay.includes('1.1.1') || hay.includes('look') || hay.includes('interfaccia') || hay.includes('dashboard') || hay.includes('estetica')) {
    return {
      purpose:
        'Definire prima di scrivere codice l’identità visiva, la gerarchia delle informazioni e la leggibilità (Obsidian · 15px, alto contrasto, ibrido Artone + MagicUI con aree di lettura calme).',
      features:
        '• Gerarchia visiva in 3 secondi: stato, priorità e prossima azione chiari.\n• Token unici senza fogli CSS sovrapposti.\n• Card con mini-widget vivi in Panoramica/Canvas e superfici calme in lettura/scrittura.',
      procedure:
        '1. Allineare le funzioni reali prima dell’estetica.\n2. Stabilire l’elenco chiuso delle informazioni da mostrare.\n3. Scegliere riferimenti dal Resource Hub (BentoGrids, Magic UI, Personal Design).\n4. Comporre una bozza layout e verificare contrasto e font 15px+.\n5. Collegare le interazioni tra Focus, Studio Rami, Canvas e Tasks.',
      dontForget:
        '• Mai impilare fogli CSS legacy con !important.\n• Mai testo grigio spento sotto i 14-15px (-webkit-font-smoothing: auto).\n• Non imporre effetti vetro pesanti sulle schermate di lettura prolungata.',
      resources:
        'BentoGrids Animation, Magic UI, COSS UI, Lucide Icons.',
      alternatives:
        '• Bozza rapida in Excel/Figma prima del codice (15 min, €0).\n• Prototipo live in sandbox isolata (Progetto 777 su :5777) su dati reali in sola lettura.',
      visuals:
        '• Prototipo Spatial OS Canvas 777 (Albero Organico + Finestre Fluttuanti + Task Overview).',
      ideas:
        'Tenere separata la sperimentazione spaziale (Canvas 777) dalle viste di lettura calma (Studio Rami / Form).',
    };
  }
  if (hay.includes('2.1') || hay.includes('database') || hay.includes('storage') || hay.includes('dati')) {
    return {
      purpose:
        'Garantire persistenza affidabile, backup automatici e isolamento tra versioni (v1 protetta su :5178, 777 in sola lettura).',
      features:
        '• Lettura non distruttiva da shared-workspace-v1/workspace.json.\n• Overlay sandbox locale isolato (orbit-777-*) con reset istantaneo.\n• Zero perdita di gerarchia WBS o risorse.',
      procedure:
        '1. Verificare il contratto dati (Project, Task, formContent, ResourceHub).\n2. Esporre endpoint GET di sola lettura (/api/orbit-777/snapshot).\n3. Isolare le prove UI nel sandbox locale.\n4. Collegare la scrittura solo dopo approvazione finale.',
      dontForget:
        '• Non sovrascrivere mai workspace.json da una sandbox sperimentale.\n• Non duplicare PROVA : form for a new project né le risorse del Resource Hub.',
      alternatives:
        '• LocalStorage: immediato ma limitato a ~5MB.\n• File JSON atomico con backup per revisione (attuale ORBIT): ideale in locale.\n• SQLite / IndexedDB: ottimo per query locali pesanti.\n• Supabase / Postgres: ideale quando serve sync cloud multi-device.',
    };
  }
  return {
    purpose: `Definire obiettivo, impatto e ruolo operativo di "${title}" all’interno dell’architettura del progetto.`,
    features: `• Funzioni principali attese per ${title}\n• Input, output e stato di completamento verificabile.`,
    procedure: `1. Analizzare i prerequisiti e le risorse collegate nel Resource Hub.\n2. Scomporre il ramo in task finali eseguibili.\n3. Eseguire e verificare il risultato prima di salvarlo nel Form Progetto.`,
    dontForget: `• Controllare se esistono già componenti o siti utili in Ask Source.\n• Verificare leggibilità 15px e assenza di regressioni.`,
  };
}

/**
 * Standard Generator: Generates the authentic 6-Pillar Architecture and WBS Task Tree
 * for ANY new project according to the ORBIT › FORM system requested by the user.
 */
export function generateOrbitSystemTasksForProject(
  projectId: string,
  projectName: string,
  projectCode: string,
  projectDesc: string
): RealTask[] {
  const pName = projectName.trim() || 'Nuovo Progetto';
  const pCode = projectCode.trim() || 'PRJ';
  const pDesc = projectDesc.trim() || `Progetto ${pName} strutturato con il sistema ORBIT › FORM a 6 pilastri architetturali.`;

  return [
    // 1 · CORE ARCHITECTURE & SYSTEM SHELL
    {
      id: `${projectId}-node-1`,
      projectId,
      parentId: null,
      wbsCode: '1',
      title: 'CORE ARCHITECTURE & SYSTEM SHELL',
      description: `Infrastruttura di base, architettura runtime, shell applicativa e storage per ${pName}.`,
      priority: 'Critica',
      status: 'Da iniziare',
      progressPercentage: 0,
      owner: 'System Architect',
      notes: `Fondazione solida per ${pName}: ambiente, tipografia 15px e isolamento dati.`,
      checklist: [
        { id: `${projectId}-chk-1-1`, text: `Configurazione ambiente di sviluppo e runtime dedicato per ${pName}`, done: false },
        { id: `${projectId}-chk-1-2`, text: 'Setup token visivi, tipografia Obsidian 15px e contrasto AAA', done: false },
        { id: `${projectId}-chk-1-3`, text: 'Navigation shell perimetrale e topbar con indicatori di stato', done: false },
        { id: `${projectId}-chk-1-4`, text: 'Storage layer e persistenza stato con salvataggio sicuro', done: false },
      ],
      formApproved: false,
      formResourceIds: ['orbit:builtin:coss-primitives'],
      formContent: {
        purpose: `Fornire la shell architetturale e il runtime per ${pName}, garantendo alte prestazioni e stabilità.`,
        features: `• Runtime dedicato e isolato.\n• Design system Obsidian 15px.\n• Navigation rail e topbar operativa.\n• Storage layer sicuro.`,
        procedure: `1. Definire le dipendenze e i moduli core di ${pName}.\n2. Applicare le convenzioni di stile e il layout 100% viewport fill.\n3. Implementare la shell di navigazione.\n4. Configurare il layer di persistenza dati.`,
        dontForget: `• Mai font sotto i 14-15px.\n• Mantenere isolamento totale per evitare contaminazioni tra ambienti.`,
        resources: 'Personal Design · 4 Stili Bento Lab, COSS UI Primitives, Lucide Icons.',
        alternatives: `• Architettura monolitica disordinata vs architettura a moduli separati con contratti chiari (scelta adottata).`,
        visuals: `Layout perimetrale con navigation rail e area centrale calcolata a 100vh.`,
        ideas: `Predisporre supporto multi-tenant o configurazioni modulari scalabili per ${pName}.`,
      },
    },
    {
      id: `${projectId}-node-1_1`,
      projectId,
      parentId: `${projectId}-node-1`,
      wbsCode: '1.1',
      title: `Ambiente Runtime & Isolamento (${pCode})`,
      description: `Configurazione dell'ambiente di esecuzione, porte dedicate e sicurezza per ${pName}.`,
      priority: 'Alta',
      status: 'Da iniziare',
      progressPercentage: 0,
      owner: 'DevOps / Lead',
      notes: `Zero conflitti di porta e isolamento dei processi.`,
      checklist: [
        { id: `${projectId}-chk-11-1`, text: 'Impostazione configurazione server e variabili d\'ambiente', done: false },
        { id: `${projectId}-chk-11-2`, text: 'Health check di runtime e verifica socket', done: false },
      ],
      formApproved: false,
      formResourceIds: [],
      formContent: {
        purpose: `Garantire un'esecuzione deterministica senza collisioni per ${pName}.`,
        features: `• Script di bootstrap con porte dedicate.\n• Gestione graceful shutdown e monitoraggio socket.`,
        procedure: `1. Definire le porte e gli endpoint di ${pName}.\n2. Configurare gli script di build e dev.\n3. Verificare l'assenza di memory leak o porte bloccate.`,
        dontForget: `• Se la porta è occupata, sollevare errore esplicito.`,
        resources: 'Node.js runtime, Vite / Webpack config guides.',
        alternatives: `• Porte dinamiche vs porte deterministiche fisse.`,
        visuals: `Log di avvio pulito del runtime.`,
        ideas: `Automatizzare l'health check all'interno della status pill.`,
      },
    },
    {
      id: `${projectId}-node-1_2`,
      projectId,
      parentId: `${projectId}-node-1`,
      wbsCode: '1.2',
      title: 'Design System Obsidian 15px & Tipografia Calma',
      description: `Sistema visivo ufficiale per ${pName}: font Atkinson 15px, 4 temi ad alto contrasto e gap 8px.`,
      priority: 'Alta',
      status: 'Da iniziare',
      progressPercentage: 0,
      owner: 'UI Lead',
      notes: `Comfort visivo e assenza totale di spazi vuoti.`,
      checklist: [
        { id: `${projectId}-chk-12-1`, text: 'Applicazione tipografia Atkinson Hyperlegible a 15px base', done: false },
        { id: `${projectId}-chk-12-2`, text: 'Palette temi (Obsidian scuro, Cobalto, Avorio chiaro, Grafite)', done: false },
        { id: `${projectId}-chk-12-3`, text: 'Regola 100% viewport fill e densità compatta a 8px', done: false },
      ],
      formApproved: false,
      formResourceIds: [],
      formContent: {
        purpose: `Garantire leggibilità impeccabile e coerenza estetica su tutte le schermate di ${pName}.`,
        features: `• Testo 15px con contrasto WCAG AAA.\n• 4 temi commutabili in tempo reale.\n• Zero spazi neri vuoti e layout 100% full-screen.`,
        procedure: `1. Importare i token tipografici.\n2. Verificare il contrasto su sfondi scuri e chiari.\n3. Adattare i container CSS per occupare il 100% dell'altezza schermo.`,
        dontForget: `• Nessun testo grigio a basso contrasto sotto i 14px.`,
        resources: 'Atkinson Hyperlegible, WCAG AAA Specs.',
        alternatives: `• Inter standard vs Atkinson Hyperlegible.`,
        visuals: `Schermata di test a 1440x900 con 100% occupazione schermo.`,
        ideas: `Possibilità di personalizzare i colori d'accento per singolo utente.`,
      },
    },
    {
      id: `${projectId}-node-1_3`,
      projectId,
      parentId: `${projectId}-node-1`,
      wbsCode: '1.3',
      title: 'Navigation Shell & Struttura Utente',
      description: `Layout perimetrale, barra di navigazione e accesso rapido alle sezioni di ${pName}.`,
      priority: 'Media',
      status: 'Da iniziare',
      progressPercentage: 0,
      owner: 'Frontend Dev',
      notes: `Ergonomia e accesso rapido in un click.`,
      checklist: [
        { id: `${projectId}-chk-13-1`, text: 'Creazione menu di navigazione compatto con indicatori di stato', done: false },
        { id: `${projectId}-chk-13-2`, text: 'Topbar con switcher rapido e pulsanti d\'azione', done: false },
      ],
      formApproved: false,
      formResourceIds: ['orbit:builtin:lucide-icons'],
      formContent: {
        purpose: `Permettere all'utente di muoversi agilmente tra le diverse viste di ${pName}.`,
        features: `• Rail verticale / topbar con icone chiare e badge di notifica.\n• Transizioni veloci e stato attivo sempre evidente.`,
        procedure: `1. Mappare le sezioni dell'applicazione.\n2. Integrare le icone SVG ad alta nitidezza.\n3. Gestire lo stato della navigazione.`,
        dontForget: `• Non rubare spazio orizzontale prezioso per il contenuto centrale.`,
        resources: 'Lucide Icons, Navigation Patterns.',
        alternatives: `• Sidebar larga da 240px vs Rail compatto 74px.`,
        visuals: `Barra laterale sottile con icone attive contornate di luce.`,
        ideas: `Aggiungere scorciatoie rapide da tastiera.`,
      },
    },
    {
      id: `${projectId}-node-1_4`,
      projectId,
      parentId: `${projectId}-node-1`,
      wbsCode: '1.4',
      title: 'Storage Layer & Gestione Stato',
      description: `Persistenza affidabile dei dati di ${pName}, backup automatici e gestione overlay sicuro.`,
      priority: 'Alta',
      status: 'Da iniziare',
      progressPercentage: 0,
      owner: 'Data Engineer',
      notes: `Integrità assoluta dei dati e prevenzione perdite accidentali.`,
      checklist: [
        { id: `${projectId}-chk-14-1`, text: 'Schema dati validato con TypeScript interfaces', done: false },
        { id: `${projectId}-chk-14-2`, text: 'Meccanismo di persistenza e backup con ripristino', done: false },
      ],
      formApproved: false,
      formResourceIds: [],
      formContent: {
        purpose: `Assicurare che ogni modifica, task o appunto di ${pName} sia salvato in modo sicuro.`,
        features: `• Persistenza asincrona con fallback automatico.\n• Gestione mutazioni immutabili e storico modifiche.`,
        procedure: `1. Definire i modelli dati.\n2. Connettere il driver di archiviazione.\n3. Testare scenari di salvataggio e recupero dati.`,
        dontForget: `• Proteggere i dati da sovrascritture accidentali.`,
        resources: 'Web Storage API, JSON Schema standards.',
        alternatives: `• Scrittura sincrona bloccante vs overlay asincrono reattivo.`,
        visuals: `Dati serializzati con controllo di integrità.`,
        ideas: `Aggiungere sincronizzazione opzionale su cloud o database remoto.`,
      },
    },

    // 2 · DASHBOARD & COCKPIT ESECUTIVO (OVERVIEW)
    {
      id: `${projectId}-node-2`,
      projectId,
      parentId: null,
      wbsCode: '2',
      title: 'DASHBOARD & COCKPIT ESECUTIVO (OVERVIEW)',
      description: `Cockpit di monitoraggio e controllo esecutivo per ${pName}: avanzamento reale, Kanban e metriche.`,
      priority: 'Alta',
      status: 'Da iniziare',
      progressPercentage: 0,
      owner: 'Product Manager',
      notes: `Tutte le informazioni chiave di ${pName} visibili in meno di 5 secondi.`,
      checklist: [
        { id: `${projectId}-chk-2-1`, text: 'Hero Stage con calcolo matematico ponderato dell\'avanzamento', done: false },
        { id: `${projectId}-chk-2-2`, text: 'Kanban a 4 quadranti (In corso, Da iniziare, Bloccate, Completate)', done: false },
        { id: `${projectId}-chk-2-3`, text: 'Layout Bento modulare a 100% viewport fill', done: false },
      ],
      formApproved: false,
      formResourceIds: ['orbit:builtin:lucide-icons', 'orbit:builtin:coss-primitives'],
      formContent: {
        purpose: `Fornire il cruscotto esecutivo per monitorare l'evoluzione di ${pName} in tempo reale.`,
        features: `• Hero Card con indicatore circolare reale al 100%.\n• Kanban a 4 stati operativi.\n• Card Bento con statistiche chiave e grafici di andamento.`,
        procedure: `1. Definire le metriche primarie di ${pName}.\n2. Disporre i componenti nella griglia Bento.\n3. Collegare l'avanzamento al completamento reale dei rami WBS.`,
        dontForget: `• Le percentuali devono rispecchiare i task reali senza valori finti.`,
        resources: 'BentoGrids Gallery, Raycast Wrapped references.',
        alternatives: `• Tabelle piatte senza gerarchia vs Bento Grid moderna ad alto contrasto.`,
        visuals: `Hero Bento card con gauge circolare e quadranti kanban.`,
        ideas: `Notifiche visive al completamento di milestone strategiche di ${pName}.`,
      },
    },
    {
      id: `${projectId}-node-2_1`,
      projectId,
      parentId: `${projectId}-node-2`,
      wbsCode: '2.1',
      title: 'Hero Stage & Indicatore di Avanzamento',
      description: `Widget principale con calcolo matematico dello stato di avanzamento di ${pName}.`,
      priority: 'Media',
      status: 'Da iniziare',
      progressPercentage: 0,
      owner: 'Frontend Dev',
      notes: `Indicatore SVG dinamico e badge numerici.`,
      checklist: [
        { id: `${projectId}-chk-21-1`, text: 'Calcolo percentuale dinamica su completamento task WBS', done: false },
        { id: `${projectId}-chk-21-2`, text: 'Animazione fluida SVG stroke per il cerchio di progresso', done: false },
      ],
      formApproved: false,
      formResourceIds: [],
      formContent: {
        purpose: `Mostrare visivamente il progresso complessivo di ${pName}.`,
        features: `• Gauge circolare ad alta risoluzione con gradiente cromatico.\n• Contatore task completate su totale.`,
        procedure: `1. Calcolare la media ponderata delle task.\n2. Applicare stroke-dashoffset dinamico all'SVG.\n3. Verificare reattività ad ogni modifica.`,
        dontForget: `• Evitare divisioni per zero se il progetto non ha ancora task.`,
        resources: 'SVG animations, CSS stroke properties.',
        alternatives: `• Barra rettangolare vs indicatore circolare a impatto elevato.`,
        visuals: `Cerchio luminoso di progresso con valore numerico al centro.`,
        ideas: `Colorazione dinamica del cerchio (ambra sotto il 50%, verde sopra l'80%).`,
      },
    },
    {
      id: `${projectId}-node-2_2`,
      projectId,
      parentId: `${projectId}-node-2`,
      wbsCode: '2.2',
      title: 'Kanban Esecutivo a 4 Quadranti',
      description: `Lavagna operativa per la gestione dei flussi e monitoraggio colli di bottiglia di ${pName}.`,
      priority: 'Media',
      status: 'Da iniziare',
      progressPercentage: 0,
      owner: 'Scrum Lead',
      notes: `Tracciamento limpido dello stato di ogni attività.`,
      checklist: [
        { id: `${projectId}-chk-22-1`, text: 'Colonne In corso, Da iniziare, Bloccate, Completate', done: false },
        { id: `${projectId}-chk-22-2`, text: 'Card compatte con priorità e spunta rapida di avanzamento', done: false },
      ],
      formApproved: false,
      formResourceIds: [],
      formContent: {
        purpose: `Supervisionare le attività aperte ed evidenziare i blocchi operativi in ${pName}.`,
        features: `• 4 colonne con contatori e scroll indipendente.\n• Card compatte a 8px con indicatori di priorità.`,
        procedure: `1. Suddividere le task per status.\n2. Abilitare cambio stato con un click.\n3. Evidenziare task bloccate con badge di attenzione.`,
        dontForget: `• Mantenere l'altezza delle card compatta per vedere molteplici elementi senza scroll.`,
        resources: 'Kanban board best practices.',
        alternatives: `• Elenco testuale sequenziale vs board a 4 colonne con stati chiari.`,
        visuals: `4 colonne affiancate con tonalità coordinate al tema.`,
        ideas: `Drag and drop nativo per spostamento rapido delle card tra colonne.`,
      },
    },

    // 3 · PROJECTS WORKBENCH & STUDIO RAMI
    {
      id: `${projectId}-node-3`,
      projectId,
      parentId: null,
      wbsCode: '3',
      title: 'PROJECTS WORKBENCH & STUDIO RAMI',
      description: `Workbench operativo principale di ${pName}: Panoramica, Form Progetto a cartelle colorate, WBS Matrix, Note, Canvas e Dati.`,
      priority: 'Critica',
      status: 'Da iniziare',
      progressPercentage: 0,
      owner: 'Lead Engineer',
      notes: `Il laboratorio dove ${pName} viene specificato, documentato ed eseguito nodo per nodo.`,
      checklist: [
        { id: `${projectId}-chk-3-1`, text: 'Panoramica con Ecosistema Radiale e Bridge ChatGPT Plus Handoff', done: false },
        { id: `${projectId}-chk-3-2`, text: 'Form Progetto con albero cartelle colorate per livello L1..L4 e schede 8 sezioni', done: false },
        { id: `${projectId}-chk-3-3`, text: 'WBS Matrix con task foglia dense a 8px e filtro To Do vs Done', done: false },
        { id: `${projectId}-chk-3-4`, text: 'Note & Bozza buffer con promozione istantanea a scheda Form', done: false },
        { id: `${projectId}-chk-3-5`, text: 'Canvas Spaziale con nodi fluttuanti e curve Bézier', done: false },
        { id: `${projectId}-chk-3-6`, text: 'Memoria · Dati · API per schemi JSON e connettori', done: false },
      ],
      formApproved: false,
      formResourceIds: ['orbit:builtin:coss-primitives'],
      formContent: {
        purpose: `Costituire l'ambiente integrato di progettazione ed esecuzione per ${pName}.`,
        features: `• 6 tab specializzate: Panoramica, Form Progetto, Tasks, Note, Canvas Spaziale, Dati.\n• Mappa del Form Progetto con cartelle colorate per profondità.\n• Schede calm reading a 8 sezioni con procedure dettagliate e checklist.\n• Handoff automatico per ChatGPT Plus.`,
        procedure: `1. Inizializzare le 6 tab per ${pName}.\n2. Compilare le schede delle cartelle secondo il metodo 4-Step FORM.\n3. Eseguire le task foglia attraverso la WBS Matrix.\n4. Promuovere note e decisioni dal buffer alla documentazione ufficiale.`,
        dontForget: `• Ogni cartella deve avere la propria scheda con scopo, procedura e alternative.`,
        resources: 'StudioRamiFormView, ProjectsWorkspaceView, ORBIT FORM handbook.',
        alternatives: `• Documentazione dispersa in file sparsi vs workbench integrato a 6 tab.`,
        visuals: `Workbench con tab orizzontali e albero cartelle colorato a sinistra.`,
        ideas: `Esportazione dell'intero Form Progetto di ${pName} in formato Open Knowledge (OKF).`,
      },
    },
    {
      id: `${projectId}-node-3_1`,
      projectId,
      parentId: `${projectId}-node-3`,
      wbsCode: '3.1',
      title: `Panoramica & Ecosistema del Progetto (${pCode})`,
      description: `Mappa radiale dei collegamenti dell'ecosistema tecnico di ${pName}, statistiche e handoff AI.`,
      priority: 'Alta',
      status: 'Da iniziare',
      progressPercentage: 0,
      owner: 'Product Lead',
      notes: `Visione sistemica di come ${pName} si connette con AI, Web, DB, Risorse, API e MCP.`,
      checklist: [
        { id: `${projectId}-chk-31-1`, text: `Configurazione del diagramma radiale dell'ecosistema per ${pName}`, done: false },
        { id: `${projectId}-chk-31-2`, text: 'Barra note in bozza e pulsante Copia per Nuova AI (ChatGPT Plus)', done: false },
      ],
      formApproved: false,
      formResourceIds: [],
      formContent: {
        purpose: `Chiarire a colpo d'occhio le componenti chiave dell'ecosistema di ${pName}.`,
        features: `• Diagramma Ecosistema con 6 satelliti (AI, Web, Risorse, Database, API, MCP).\n• Statistiche riassuntive e barra sincronizzata per ChatGPT Plus.`,
        procedure: `1. Mappare le connessioni esterne di ${pName}.\n2. Renderizzare il diagramma SVG radiale.\n3. Generare il prompt di handoff strutturato.`,
        dontForget: `• Mantenere i collegamenti aggiornati man mano che ${pName} evolve.`,
        resources: 'System Architecture Diagrams, Mermaid specs.',
        alternatives: `• Schema testuale statico vs diagramma radiale interattivo.`,
        visuals: `Card Ecosistema del progetto con nodo centrale ${pCode} e 6 satelliti luminosi.`,
        ideas: `Cliccando su un satellite, filtrare automaticamente le task WBS collegate.`,
      },
    },
    {
      id: `${projectId}-node-3_2`,
      projectId,
      parentId: `${projectId}-node-3`,
      wbsCode: '3.2',
      title: 'Form Progetto & Albero Cartelle Colorate',
      description: `Documentazione strutturata e interattiva di ${pName} con cartelle colorate per profondità (L1..L4) e schede 8 sezioni.`,
      priority: 'Critica',
      status: 'Da iniziare',
      progressPercentage: 0,
      owner: 'Lead Architect',
      notes: `La mappa della conoscenza tecnica di ${pName}.`,
      checklist: [
        { id: `${projectId}-chk-32-1`, text: 'Mappa albero con cartelle L1 Oro, L2 Ramo, L3 Smeraldo, L4+ Foglia', done: false },
        { id: `${projectId}-chk-32-2`, text: 'Schede calm reading a 8 sezioni con procedure passo-passo e alternative', done: false },
        { id: `${projectId}-chk-32-3`, text: 'Galleria Riferimenti Visivi (Opzione B) con screenshot reali e Lightbox HD', done: false },
        { id: `${projectId}-chk-32-4`, text: 'Indicatori di stato ✓ completato, ◐ in corso, ○ da iniziare su ogni cartella', done: false },
      ],
      formApproved: false,
      formResourceIds: [],
      formContent: {
        purpose: `Documentare ogni aspetto architetturale e funzionale di ${pName} prima e durante lo sviluppo.`,
        features: `• Albero gerarchico Mappa del Form Progetto con codici WBS e colori di profondità.\n• Scheda calm reading con A cosa serve, Funzionalità, Procedura step-by-step, Risorse, Alternative, Riferimenti visivi (Galleria Opzione B + Lightbox), Note e idee.\n• Traccia guida sempre attiva.`,
        procedure: `1. Navigare nell'albero cartelle di ${pName}.\n2. Selezionare una cartella per visualizzare la scheda tecnica.\n3. Esaminare gli screenshot nella galleria Riferimenti Visivi.\n4. Modificare o integrare istruzioni, risorse e checklist.`,
        dontForget: `• Nessuna cartella deve essere priva di descrizione e procedura step-by-step.\n• La galleria screenshot vive nello Step 03 mantenendo la parte alta del Form libera e ordinata.`,
        resources: 'StudioRamiFormView, ORBIT FORM method, Lightbox Modal.',
        alternatives: `• Wiki esterna separata dal codice vs Form Progetto integrato nel sistema operativo.\n• Banner ingombrante in cima vs Galleria Opzione B pulita.`,
        visuals: `Albero cartelle colorate a sinistra, scheda tecnica al centro e Galleria Riferimenti Visivi a schede con miniature e tasto Ingrandisci.`,
        ideas: `Generazione automatica di diagrammi di flusso direttamente dalla procedura step-by-step.`,
      },
    },
    {
      id: `${projectId}-node-3_3`,
      projectId,
      parentId: `${projectId}-node-3`,
      wbsCode: '3.3',
      title: `WBS Matrix & Task Foglia (${pCode})`,
      description: `Tabella ad alta densità (8px) per l'esecuzione diretta delle task operative di ${pName}.`,
      priority: 'Alta',
      status: 'Da iniziare',
      progressPercentage: 0,
      owner: 'Dev Team',
      notes: `Focus puro sull'azione e chiusura rapida delle attività.`,
      checklist: [
        { id: `${projectId}-chk-33-1`, text: 'Filtro rapido To Do vs Done e ricerca per codice WBS', done: false },
        { id: `${projectId}-chk-33-2`, text: 'Spunta diretta con aggiornamento immediato delle metriche', done: false },
      ],
      formApproved: false,
      formResourceIds: [],
      formContent: {
        purpose: `Permettere agli sviluppatori di lavorare sulle task finali di ${pName} con massima rapidità.`,
        features: `• Griglia densa a 8px con righe alternate.\n• Spunta rapida che aggiorna automaticamente Form, WBS e Dashboard.`,
        procedure: `1. Aprire la tab Tasks.\n2. Filtrare per 'To Do' per vedere solo le cose da fare.\n3. Spuntare la task una volta completato il codice.`,
        dontForget: `• Mantenere solo task atomiche ed eseguibili come foglie WBS.`,
        resources: 'WBS execution patterns.',
        alternatives: `• Liste disordinate senza WBS vs matrice strutturata con gerarchia chiara.`,
        visuals: `Tabella compatta con checkbox verdi e codici WBS colorati.`,
        ideas: `Assegnazione rapida ad agenti AI o programmatori del team.`,
      },
    },
    {
      id: `${projectId}-node-3_4`,
      projectId,
      parentId: `${projectId}-node-3`,
      wbsCode: '3.4',
      title: 'Buffer Note & Bozza con Promozione a Form',
      description: `Spazio di cattura veloce per appunti, snippet e decisioni con promozione 1-click a scheda Form di ${pName}.`,
      priority: 'Media',
      status: 'Da iniziare',
      progressPercentage: 0,
      owner: 'Product Lead',
      notes: `Cattura immediata senza interruzioni di flusso.`,
      checklist: [
        { id: `${projectId}-chk-34-1`, text: 'Quick capture note con tag e ricerca istantanea', done: false },
        { id: `${projectId}-chk-34-2`, text: 'Pulsante Conferma al Form per integrare le note nella documentazione ufficiale', done: false },
      ],
      formApproved: false,
      formResourceIds: [],
      formContent: {
        purpose: `Registrare idee e decisioni tecniche su ${pName} senza perdere tempo a formattarle subito.`,
        features: `• Elenco note con tag e timestamp.\n• Pulsante di promozione che trasferisce il testo direttamente nella cartella Form corrispondente.`,
        procedure: `1. Scrivere un appunto nel campo di cattura rapida.\n2. Assegnare i tag (#Architettura, #UI, ecc.).\n3. Cliccare su 'Conferma al Form' quando la decisione è consolidata.`,
        dontForget: `• Non lasciare note orfane: promuoverle a Form periodicamente.`,
        resources: 'Quick capture patterns.',
        alternatives: `• Appunti su fogli volanti vs buffer note centralizzato per progetto.`,
        visuals: `Card di appunti con tag colorati e pulsante di promozione verde.`,
        ideas: `Supporto per snippet di codice formattati con syntax highlighting.`,
      },
    },
    {
      id: `${projectId}-node-3_5`,
      projectId,
      parentId: `${projectId}-node-3`,
      wbsCode: '3.5',
      title: 'Canvas Spaziale Multi-Finestra 2D/3D',
      description: `Esplorazione visiva nodale di ${pName} con curve Bézier e finestre fluttuanti su tela infinita.`,
      priority: 'Media',
      status: 'Da iniziare',
      progressPercentage: 0,
      owner: 'UI Team',
      notes: `Visione d'insieme spaziale e organica dei rami del progetto.`,
      checklist: [
        { id: `${projectId}-chk-35-1`, text: 'Canvas infinito con pan e zoom fluido per i nodi del progetto', done: false },
        { id: `${projectId}-chk-35-2`, text: 'Finestre fluttuanti in vetro satinato trascinabili', done: false },
      ],
      formApproved: false,
      formResourceIds: [],
      formContent: {
        purpose: `Fornire una vista visuale avanzata dell'albero delle componenti di ${pName}.`,
        features: `• Tela infinita con curve Bézier tra cartelle madri e figlie.\n• Finestre fluttuanti per ispezionare codice e metriche.`,
        procedure: `1. Accedere alla tab Canvas Spaziale.\n2. Navigare l'albero tramite trascinamento e rotella del mouse.\n3. Aprire le finestre fluttuanti per consultare i dettagli.`,
        dontForget: `• Mantenere prestazioni fluide anche con molti nodi visibili.`,
        resources: 'SVG graph rendering, Spatial UI patterns.',
        alternatives: `• Solo viste tabellari vs combinazione di tabelle dense e canvas spaziale.`,
        visuals: `Albero organico luminoso con finestre traslucide su sfondo nero.`,
        ideas: `Salvataggio dei layout personalizzati delle finestre fluttuanti per ogni utente.`,
      },
    },
    {
      id: `${projectId}-node-3_6`,
      projectId,
      parentId: `${projectId}-node-3`,
      wbsCode: '3.6',
      title: `Memoria · Dati · API (${pCode})`,
      description: `Modelli dati, schemi relazionali e connettori API per ${pName}.`,
      priority: 'Media',
      status: 'Da iniziare',
      progressPercentage: 0,
      owner: 'Backend Lead',
      notes: `Definizione formale degli schemi e contratti API.`,
      checklist: [
        { id: `${projectId}-chk-36-1`, text: `Definizione schemi JSON e tabelle database per ${pName}`, done: false },
        { id: `${projectId}-chk-36-2`, text: 'Configurazione endpoint API ed esportazione snapshot', done: false },
      ],
      formApproved: false,
      formResourceIds: [],
      formContent: {
        purpose: `Governare la struttura dei dati e l'interoperabilità di ${pName} con sistemi esterni.`,
        features: `• Schemi JSON validati con tipi TypeScript.\n• Specifiche endpoint REST / GraphQL e opzioni di esportazione dati.`,
        procedure: `1. Definire le entità e le relazioni di ${pName}.\n2. Documentare le chiamate API.\n3. Testare le procedure di backup ed export.`,
        dontForget: `• Validare sempre i payload in ingresso per garantire robustezza.`,
        resources: 'JSON Schema, PostgreSQL best practices.',
        alternatives: `• Schemi non documentati vs contratti espliciti verificabili.`,
        visuals: `Visualizzatore schema dati con syntax highlighting e indicatori API attivi.`,
        ideas: `Generatore automatico di client SDK per le API di ${pName}.`,
      },
    },

    // 4 · RESOURCE HUB & ASSET CATALOG
    {
      id: `${projectId}-node-4`,
      projectId,
      parentId: null,
      wbsCode: '4',
      title: 'RESOURCE HUB & ASSET DEDICATI',
      description: `Catalogo risorse, librerie UI, template e documentazione collegati a ${pName}.`,
      priority: 'Media',
      status: 'Da iniziare',
      progressPercentage: 0,
      owner: 'Knowledge Lead',
      notes: `Accesso istantaneo a tutti gli asset necessari per realizzare ${pName}.`,
      checklist: [
        { id: `${projectId}-chk-4-1`, text: `Indicizzazione risorse e librerie specifiche per ${pName}`, done: false },
        { id: `${projectId}-chk-4-2`, text: 'Collegamento contestuale delle risorse alle cartelle del Form Progetto', done: false },
      ],
      formApproved: false,
      formResourceIds: [],
      formContent: {
        purpose: `Mettere a disposizione del team e degli agenti AI tutti i componenti e i riferimenti utili per ${pName}.`,
        features: `• Catalogo con 496+ risorse indicizzate (UI, Design Systems, MCP, Best Websites).\n• Drawer Ask Source contestuale richiamabile con un click.`,
        procedure: `1. Ricercare componenti o documentazione nel Resource Hub.\n2. Collegarli alla task attiva tramite Ask Source Drawer.\n3. Utilizzare i link diretti durante lo sviluppo.`,
        dontForget: `• Non perdere tempo a reinventare componenti già disponibili nel catalogo.`,
        resources: 'Tailwind UI, Magic UI, Lucide Icons, BentoGrids.',
        alternatives: `• Ricerche web dispersive vs catalogo unificato integrato nel progetto.`,
        visuals: `Cassetto laterale destro con anteprima risorse e pulsante di collegamento.`,
        ideas: `Suggerimenti intelligenti automatici durante la stesura delle schede.`,
      },
    },

    // 5 · AI AGENTS, AUTOMAZIONI & MCP
    {
      id: `${projectId}-node-5`,
      projectId,
      parentId: null,
      wbsCode: '5',
      title: 'AI AGENTS, AUTOMAZIONI & MCP',
      description: `Sottosistema di intelligenza artificiale, AI Wizard, AI Guardian e tool MCP per ${pName}.`,
      priority: 'Alta',
      status: 'Da iniziare',
      progressPercentage: 0,
      owner: 'AI Lead',
      notes: `Sviluppo accelerato con agenti autonomi e protocolli standard MCP.`,
      checklist: [
        { id: `${projectId}-chk-5-1`, text: `Configurazione prompt structured per AI Wizard per ${pName}`, done: false },
        { id: `${projectId}-chk-5-2`, text: 'Audit automatico AI Guardian per coerenza WBS e conformità codice', done: false },
        { id: `${projectId}-chk-5-3`, text: 'Abilitazione server MCP pertinenti (Postgres, GitHub, Filesystem)', done: false },
      ],
      formApproved: false,
      formResourceIds: [],
      formContent: {
        purpose: `Sfruttare l'intelligenza artificiale per automatizzare la generazione di rami, verifiche e collegamenti per ${pName}.`,
        features: `• AI Wizard per decomposizione automatica requisiti.\n• AI Guardian per controllo qualità continuo.\n• Suite di connettori MCP per interagire con database e repository.`,
        procedure: `1. Fornire l'obiettivo ad alto livello all'AI Wizard.\n2. Verificare l'albero WBS generato.\n3. Eseguire l'audit di conformità con AI Guardian.`,
        dontForget: `• L'AI deve sempre rispettare la gerarchia 4-Step FORM e i font 15px.`,
        resources: 'Model Context Protocol, Anthropic MCP, Google Gemini SDK.',
        alternatives: `• Operazioni manuali lente vs automazione controllata tramite agenti.`,
        visuals: `Pannello AI Wizard con prompt e anteprima nodi generati.`,
        ideas: `Subagent che scrivono ed eseguono i test unitari in background.`,
      },
    },

    // 6 · TEST, COLLAUDO & PRODUZIONE
    {
      id: `${projectId}-node-6`,
      projectId,
      parentId: null,
      wbsCode: '6',
      title: 'TEST, COLLAUDO & PRODUZIONE',
      description: `Pipeline di validazione, controllo tipi TypeScript a 0 errori e collaudo layout 100% full-screen per ${pName}.`,
      priority: 'Critica',
      status: 'Da iniziare',
      progressPercentage: 0,
      owner: 'QA Lead',
      notes: `Certificazione di conformità prima della consegna o del rilascio.`,
      checklist: [
        { id: `${projectId}-chk-6-1`, text: 'Verifica compilazione TypeScript e bundling a 0 errori', done: false },
        { id: `${projectId}-chk-6-2`, text: 'Audit visivo 100% viewport fill su display desktop senza spazi vuoti', done: false },
        { id: `${projectId}-chk-6-3`, text: 'Test funzionali end-to-end su tutti i flussi operativi', done: false },
      ],
      formApproved: false,
      formResourceIds: [],
      formContent: {
        purpose: `Garantire che ${pName} sia privo di bug, performante e visivamente perfetto.`,
        features: `• Type check rigoroso con TypeScript.\n• Verifica assenza di spazi morti (zero dead space) a 1440x900.\n• Test delle interazioni e transizioni su tutti i 4 temi.`,
        procedure: `1. Eseguire la pipeline di build.\n2. Effettuare verifica visiva su browser reale.\n3. Validare la coerenza dei salvataggi e delle spunte.`,
        dontForget: `• Nessun task è finito senza aver verificato la compilazione e la visualizzazione reale.`,
        resources: 'Vite build, Playwright testing, WCAG contrast tools.',
        alternatives: `• Rilascio senza collaudo vs certificazione di conformità a zero errori.`,
        visuals: `Report di build con esito positivo e screenshot di verifica a pieno schermo.`,
        ideas: `Integrazione di test di regressione visuale automatizzati in CI/CD.`,
      },
    },
  ];
}

