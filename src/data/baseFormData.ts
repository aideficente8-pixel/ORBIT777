import type { RealTask } from '../types';

export type BaseFormTemplateMode = 'lean-4' | 'expanded-6';

export interface BaseFormResourceItem {
  name: string;
  category: string;
  description: string;
  badge?: string;
  url?: string;
}

export interface BaseFormNode {
  id: string;
  wbsCode: string;
  title: string;
  subtitle: string;
  parentId: string | null;
  priority: 'Critica' | 'Alta' | 'Media';
  status: 'Fondamentale' | 'Iniziale' | 'Pronto per sviluppo';
  purpose: string;
  features: string[];
  procedure: string[];
  resources: BaseFormResourceItem[];
  dontForget: string[];
  checklists: Array<{ id: string; text: string; done?: boolean }>;
  obsidianStandards: string[];
}

export const BASE_FORM_LEAN_4: BaseFormNode[] = [
  // ── SEZIONE 1: CORE INTERFACCIA & SYSTEM SHELL ──
  {
    id: 'bf-lean-1',
    wbsCode: '1',
    title: 'CORE INTERFACCIA & SYSTEM SHELL',
    subtitle: 'Layout perimetrale, Navigation Rail 74px, Topbar e Obsidian Visual System a 15px',
    parentId: null,
    priority: 'Critica',
    status: 'Fondamentale',
    purpose:
      'Fornire la shell architetturale e visiva completa per il nuovo software: un contenitore full-screen a 100vh senza barre di scorrimento orizzontali, con contrasto elevato, tipografia calibrata e navigazione perimetrale ergonomica.',
    features: [
      'Navigation Rail compatto (larghezza fissa 74px) con icone SVG ad alto contrasto e indicatori di stato attivi.',
      'Topbar globale unificata con breadcrumb di navigazione, titolo vista corrente e indicatori di stato.',
      'Design System Obsidian 15px: font Atkinson Hyperlegible, contrasto WCAG AAA e densità compatta a 8px.',
      'Shell a 100% viewport fill: layout calcolato per eliminare spazi neri vuoti o disconnessioni visive.',
      'Supporto a 4 varianti cromatiche (Obsidian scuro, Cobalto notte, Grafite tecnica, Avorio chiaro).',
    ],
    procedure: [
      '1. Definire la griglia shell in index.html e App.tsx con altezza fissa 100vh e overflow controllato.',
      '2. Implementare il navigation rail sinistro con pulsanti quadrati 48x48px e icone Lucide 20px.',
      '3. Configurare la topbar con breadcrumbs dinamici e pillole di stato per i processi attivi.',
      '4. Importare i token CSS globali per font 15px, raggi di curvatura 10-14px e bordi rgba(255,255,255,0.08).',
      '5. Verificare che su qualsiasi risoluzione desktop (1440x900 o 1920x1080) il layout rimanga saldo.',
    ],
    resources: [
      {
        name: 'Lucide React Icons',
        category: 'UI Icons',
        description: 'Set di icone SVG coerenti, nitide e ultra-leggibili.',
        badge: 'Open Source',
      },
      {
        name: 'Atkinson Hyperlegible Font',
        category: 'Tipografia',
        description: 'Font progettato dal Braille Institute per massimizzare la leggibilità a 15px.',
        badge: 'WCAG AAA',
      },
      {
        name: 'Obsidian Theme Tokens',
        category: 'CSS Design System',
        description: 'Palette scura calm-reading, bordi sottili e accenti neon lime e cyan.',
        badge: 'ORBIT Standard',
      },
    ],
    dontForget: [
      'Nessun testo critico deve scendere sotto i 14px.',
      'I bordi delle card non devono mai essere bianchi puri o troppo accesi: usare rgba(255,255,255,0.08).',
      'Le animazioni di hover devono essere veloci e discrete (150-200ms cubic-bezier).',
    ],
    checklists: [
      { id: 'bf-c-1-1', text: 'Impostare layout perimetrale a 100vh con Navigation Rail e Topbar', done: false },
      { id: 'bf-c-1-2', text: 'Configurare font Atkinson Hyperlegible a 15px e contrasti WCAG AAA', done: false },
      { id: 'bf-c-1-3', text: 'Verificare assenza totale di spazi vuoti e barre di scorrimento doppie', done: false },
      { id: 'bf-c-1-4', text: 'Predisporre breadcrumb e pulsanti d\'azione rapida nella topbar', done: false },
    ],
    obsidianStandards: [
      'Regola 15px: Tutti i testi descrittivi e le liste adottano la dimensione base di 15px.',
      'Griglia Bento: I contenuti sono raggruppati in card con raggio 12px e padding interno 16px.',
      'Colori funzionali: Verde neon (#39FF14) per successi/completati, Ciano (#22D3EE) per focus operativo.',
    ],
  },
  {
    id: 'bf-lean-1-1',
    wbsCode: '1.1',
    title: 'Navigation Rail (74px) & Topbar Globale',
    subtitle: 'Barra laterale ergonomica a icone e testata con breadcrumb e selettore di stato',
    parentId: 'bf-lean-1',
    priority: 'Alta',
    status: 'Pronto per sviluppo',
    purpose:
      'Garantire che l’utente possa passare istantaneamente tra le sezioni principali del software senza perdersi e mantenendo sempre visibile il contesto di dove si trova.',
    features: [
      'Icone chiare con badge numerici per indicare task attive o conteggio elementi.',
      'Tooltip informativi e stato selezionato con bordo luminescente e sfondo in rilievo.',
      'Topbar con breadcrumb gerarchico cliccabile per risalire ai nodi padre.',
    ],
    procedure: [
      '1. Mappare la lista delle route nell’array railNavItems.',
      '2. Assegnare un’icona univoca Lucide a ciascuna sezione.',
      '3. Sincronizzare la topbar con lo stato della navigazione attiva.',
    ],
    resources: [
      { name: 'Lucide Navigation Icons', category: 'Icons', description: 'LayoutGrid, Folder, CheckSquare, Layers, Box, FileText.' },
    ],
    dontForget: [
      'Non allargare il rail oltre 74px per non sottrarre spazio al viewport operativo centrale.',
    ],
    checklists: [
      { id: 'bf-c-11-1', text: 'Definire gli id univoci per tutte le sezioni del menu laterale', done: false },
      { id: 'bf-c-11-2', text: 'Aggiungere transizioni hover su ogni pulsante di navigazione', done: false },
    ],
    obsidianStandards: ['Larghezza fissa 74px, bordo destro 1px solid rgba(255,255,255,0.07)'],
  },
  {
    id: 'bf-lean-1-2',
    wbsCode: '1.2',
    title: 'Design System Obsidian 15px & Tipografia Calma',
    subtitle: 'Scale tipografiche Atkinson, 4 temi ad alto contrasto e densità compatta a 8px',
    parentId: 'bf-lean-1',
    priority: 'Alta',
    status: 'Pronto per sviluppo',
    purpose:
      'Offrire un’esperienza di lettura riposante per lunghe sessioni di lavoro, eliminando l’affaticamento visivo grazie a contrasti calibrati e font studiato per la massima leggibilità.',
    features: [
      'Dimensione testo standard a 15px con line-height 1.5 per una lettura chiara.',
      'Palette a 4 temi: Obsidian profondo, Cobalto Notte, Grafite opaca, Avorio chiaro.',
      'Indicatori cromatici semantici per priorità (Critica rosso, Alta arancio, Media blu, Bassa grigio).',
    ],
    procedure: [
      '1. Includere il foglio di stile con le definizioni dei temi in styles.css.',
      '2. Applicare data-theme sul tag radice per permettere il cambio tema in tempo reale.',
      '3. Sostituire font generici con Atkinson Hyperlegible.',
    ],
    resources: [
      { name: 'Atkinson Hyperlegible Webfont', category: 'Font', description: 'Font distribuito con licenza SIL Open Font License.' },
    ],
    dontForget: [
      'Mai usare testo grigio troppo tenue (#666) su fondo scuro: usare almeno #94a3b8 o #cbd5e1.',
    ],
    checklists: [
      { id: 'bf-c-12-1', text: 'Verificare tutti i blocchi testo con dimensione 15px', done: false },
      { id: 'bf-c-12-2', text: 'Testare il contrasto con il selettore temi attivo', done: false },
    ],
    obsidianStandards: ['Line-height 1.5, contrasto minimo 4.5:1 (WCAG AA/AAA)'],
  },

  // ── SEZIONE 2: ARCHITETTURA & STORAGE DATI ──
  {
    id: 'bf-lean-2',
    wbsCode: '2',
    title: 'ARCHITETTURA & STORAGE DATI',
    subtitle: 'Schema dati TypeScript, persistenza locale/JSON, backup automatici e API isolate',
    parentId: null,
    priority: 'Critica',
    status: 'Fondamentale',
    purpose:
      'Garantire che ogni elemento del progetto (task, note, allegati, stati, priorità) sia strutturato secondo un modello dati rigoroso e persistito in modo sicuro senza rischio di cancellazioni accidentali.',
    features: [
      'Interfacce TypeScript formali per RealProject, RealTask, StudioEntry e ChecklistItem.',
      'Storage layer con salvataggio asincrono debounced su disco locale (data/workspace.json) o LocalStorage.',
      'Meccanismo di fallback deterministico con ripristino istantaneo dei dati predefiniti se vuoti.',
      'Validazione delle mutazioni con immutabilità React per prevenire memory leak o race condition.',
      'Gestione tag, allegati e collegamenti tra nodi con ID univoci.',
    ],
    procedure: [
      '1. Definire in src/types.ts tutti i tipi e i contratti dei dati del software.',
      '2. Configurare in App.tsx o nel servizio dedicato il caricamento iniziale e l’overlay mutazioni.',
      '3. Implementare la funzione auto-save con debounce (1000ms) verso l’endpoint di salvataggio.',
      '4. Implementare pulsante di esportazione / backup per scaricare il file JSON completo.',
    ],
    resources: [
      {
        name: 'TypeScript Strict Mode',
        category: 'Type Safety',
        description: 'Tipizzazione rigorosa a compile-time per zero errori di runtime in produzione.',
        badge: 'Core Tool',
      },
      {
        name: 'JSON Storage Engine',
        category: 'Persistenza',
        description: 'Archiviazione leggibile e sicura su file workspace.json locale.',
        badge: 'Zero Conflitti',
      },
    ],
    dontForget: [
      'Ogni volta che si aggiorna un task, clonare l’oggetto e non mutare mai lo stato originale in-place.',
      'Testare il ricaricamento della pagina (F5): tutti i dati devono rimanere intatti.',
    ],
    checklists: [
      { id: 'bf-c-2-1', text: 'Creare le interfacce TypeScript in types.ts', done: false },
      { id: 'bf-c-2-2', text: 'Configurare il caricamento e il salvataggio persistente con auto-commit', done: false },
      { id: 'bf-c-2-3', text: 'Verificare che le note e le task mantengano i tag e gli stati corretti', done: false },
      { id: 'bf-c-2-4', text: 'Aggiungere snapshot di ripristino per prevenire perdite accidentali', done: false },
    ],
    obsidianStandards: [
      'Dati immutabili: Ogni mutazione passa per setState funzionale con spread operator.',
      'ID deterministici: Generati con pattern `${projectId}-node-${timestamp}` per evitare collisioni.',
    ],
  },
  {
    id: 'bf-lean-2-1',
    wbsCode: '2.1',
    title: 'Modello Dati & Schemi TypeScript',
    subtitle: 'Definizione rigorosa delle entità Progetto, Task, Note, Risorse e Checklist',
    parentId: 'bf-lean-2',
    priority: 'Alta',
    status: 'Pronto per sviluppo',
    purpose:
      'Avere un contratto dati chiaro e comprensibile che serva da guida sia per gli sviluppatori che per gli assistenti AI.',
    features: [
      'Definizione esaustiva di campi obbligatori e opzionali.',
      'Enumerazioni formali per Priority (Critica, Alta, Media, Bassa) e Status.',
    ],
    procedure: [
      '1. Creare i file di interfaccia in src/types.ts.',
      '2. Condividere i tipi in tutta l’applicazione.',
    ],
    resources: [
      { name: 'TypeScript Handbook', category: 'Docs', description: 'Best practices per interfacce e unioni discriminate.' },
    ],
    dontForget: ['Mantenere i tipi snelli e senza duplicazioni inutili.'],
    checklists: [
      { id: 'bf-c-21-1', text: 'Dichiarare tutti i tipi in src/types.ts', done: false },
    ],
    obsidianStandards: ['Zero tipi `any` non documentati'],
  },
  {
    id: 'bf-lean-2-2',
    wbsCode: '2.2',
    title: 'Persistenza Locale, JSON & Auto-Save Reattivo',
    subtitle: 'Motore di archiviazione con debounce e sincronizzazione silenziosa',
    parentId: 'bf-lean-2',
    priority: 'Alta',
    status: 'Pronto per sviluppo',
    purpose:
      'Garantire che qualsiasi modifica apportata nel browser venga registrata istantaneamente su disco locale senza interruzioni.',
    features: [
      'Salvataggio con debounce a 1 secondo dopo ogni digitazione.',
      'Indicatore visivo discreto di salvataggio avvenuto con successo.',
    ],
    procedure: [
      '1. Implementare useEffect con timer di debounce per chiamare l’endpoint di salvataggio.',
      '2. Gestire i casi di fallback con LocalStorage se il server backend non risponde.',
    ],
    resources: [
      { name: 'Vite Dev Server API Middleware', category: 'Backend', description: 'Route Express/Connect per scrivere su file locale.' },
    ],
    dontForget: ['Prevenire sovrascritture di file vuoti durante il primo mount.'],
    checklists: [
      { id: 'bf-c-22-1', text: 'Verificare auto-save su modifica note e spunta task', done: false },
    ],
    obsidianStandards: ['Debounce 1000ms per evitare bottleneck di I/O su disco'],
  },

  // ── SEZIONE 3: WORKBENCH OPERATIVO & AUTOMAZIONI ──
  {
    id: 'bf-lean-3',
    wbsCode: '3',
    title: 'WORKBENCH OPERATIVO & AUTOMAZIONI',
    subtitle: 'Panoramica a due card, hub informativo (INFO), note contestuali e bridge AI / MCP',
    parentId: null,
    priority: 'Alta',
    status: 'Fondamentale',
    purpose:
      'Creare il vero cuore produttivo del software: una vista Panoramica divisa in due card chiare (stato avanzamento sezioni a sinistra, task esecutive a destra) e una scheda INFO che raccoglie in modo ordinato tutti i dati, note e riferimenti.',
    features: [
      'Vista Panoramica a 2 Card affiancate: Card 1 con progresso per cartelle WBS e accordion, Card 2 per le task operative da fare e completate.',
      'Scheda INFO (Informazioni) con griglia Bento per consultare contemporaneamente: Scopo (A cosa serve), Funzionalità, Come farlo, Risorse collegate, Pics & Website, Note e Prompt.',
      'Studio Note integrato: creazione rapida di appunti con tag (#Dashboard, #Task, #Architettura), allegati immagini e conferma nella scheda.',
      'Bridge Chat AI Handoff: generazione di prompt precisi e contestualizzati da copiare per ChatGPT o Claude con un click.',
      'Hub Risorse con ricerca e associazione rapida di link esterni e librerie.',
    ],
    procedure: [
      '1. Costruire la vista Panoramica con le due card responsive al 50% di larghezza ciascuna.',
      '2. Integrare il componente INFO con tab orizzontali e Bento Card riassuntive.',
      '3. Collegare lo studio note direttamente dentro la tab Note di INFO per eliminare passaggi superflui.',
      '4. Implementare la copia rapida dei template di prompt per gli agenti AI.',
    ],
    resources: [
      {
        name: 'Bento Grid Layout System',
        category: 'UI Pattern',
        description: 'Organizzazione dei contenuti in moduli chiari e auto-contenuti ad alta leggibilità.',
        badge: 'Calm UX',
      },
      {
        name: 'AI Handoff Protocol',
        category: 'AI Workflow',
        description: 'Schema standard per passare codice, regole e contesto agli assistenti AI.',
        badge: 'Zero Allucinazioni',
      },
    ],
    dontForget: [
      'La panoramica non deve essere dispersiva: le note e le task operative devono essere immediatamente visibili.',
      'La scheda INFO deve raccogliere TUTTI i dati inseriti nelle altre viste in un unico colpo d\'occhio.',
    ],
    checklists: [
      { id: 'bf-c-3-1', text: 'Configurare la vista Panoramica a due card affiancate (Sezioni e Task)', done: false },
      { id: 'bf-c-3-2', text: 'Impostare la scheda INFO con Bento grid riassuntiva di tutti i dati', done: false },
      { id: 'bf-c-3-3', text: 'Integrare il modulo Note con tag e allegati dentro INFO', done: false },
      { id: 'bf-c-3-4', text: 'Configurare il bridge di esportazione prompt per AI', done: false },
    ],
    obsidianStandards: [
      'Due card allineate al 50% con altezza sincronizzata e scroll interno.',
      'Note con tag evidenziati a pillola (#Tag) per categorizzazione istantanea.',
    ],
  },
  {
    id: 'bf-lean-3-1',
    wbsCode: '3.1',
    title: 'Panoramica Operativa & Task WBS',
    subtitle: 'Cockpit esecutivo con sezioni a fisarmonica e lista task da fare / completate',
    parentId: 'bf-lean-3',
    priority: 'Alta',
    status: 'Pronto per sviluppo',
    purpose:
      'Offrire una visuale immediata su cosa è già stato completato e quali sono le prossime azioni esecutive da compiere.',
    features: [
      'Card sinistra: cartelle sezioni con percentuali ponderate e conteggio task.',
      'Card destra: elenco compatto delle task con checkbox di completamento e pulsanti di modifica.',
    ],
    procedure: [
      '1. Calcolare le metriche di completamento per cartella.',
      '2. Renderizzare l’elenco a due card mantenendo la regola 50/50.',
    ],
    resources: [
      { name: 'Accordion UI Primitives', category: 'Components', description: 'Espansione/chiusura fluida delle sottocartelle.' },
    ],
    dontForget: ['Consentire l’apertura di più sezioni contemporaneamente per una visione d’insieme.'],
    checklists: [
      { id: 'bf-c-31-1', text: 'Verificare il toggle di completamento task con aggiornamento percentuale istantaneo', done: false },
    ],
    obsidianStandards: ['Zero ricaricamenti di pagina: interazioni 100% reattive in memoria'],
  },
  {
    id: 'bf-lean-3-2',
    wbsCode: '3.2',
    title: 'INFO Progetto & Raccoglitore Dati Unificato',
    subtitle: 'Scheda centrale che raggruppa A cosa serve, Procedura, Risorse e Note',
    parentId: 'bf-lean-3',
    priority: 'Alta',
    status: 'Pronto per sviluppo',
    purpose:
      'Fornire il punto unico di consultazione approfondita per ogni cartella e task del progetto.',
    features: [
      'Tab orizzontali: Informazioni, Come farlo, Risorse, Pics & Website, Note, Prompt.',
      'Anteprima foto reale del sito collegata a ciascuna cartella.',
    ],
    procedure: [
      '1. Creare la barra a pillole per la navigazione interna di INFO.',
      '2. Raccogliere i metadati della task selezionata e mostrarli nei relativi blocchi Bento.',
    ],
    resources: [
      { name: 'ProjectInfoRedesign.tsx', category: 'Source Code', description: 'Componente collaudato per la scheda INFO.' },
    ],
    dontForget: ['Mantenere lo stesso stile pulito e scuro delle altre schermate.'],
    checklists: [
      { id: 'bf-c-32-1', text: 'Verificare che ogni tab mostri i contenuti corrispondenti', done: false },
    ],
    obsidianStandards: ['Bento Grid a 3 colonne ordinate con distanze costanti a 12px'],
  },

  // ── SEZIONE 4: TEST, COLLAUDO & QUALITÀ FINALE ──
  {
    id: 'bf-lean-4',
    wbsCode: '4',
    title: 'TEST, COLLAUDO & QUALITÀ FINALE',
    subtitle: 'Checklist funzionale, zero regressioni, build di produzione a 0 errori e rilascio',
    parentId: null,
    priority: 'Critica',
    status: 'Fondamentale',
    purpose:
      'Garantire che il software costruito sia solido, deterministico e pronto all’uso reale: collaudare ogni funzionalità, eliminare bug e verificare che la build di produzione compili senza warning.',
    features: [
      'Checklist di collaudo funzionale interattiva con salvataggio delle verifiche superate.',
      'Controllo di compilazione TypeScript strict con zero errori di tipo (`npx tsc --noEmit`).',
      'Build di produzione ottimizzata (`npm run build`) con tempi di bundling inferiori a 1 secondo.',
      'Verifica assenza di errori o warning nella console degli sviluppatori del browser.',
      'Test di isolamento porta (:5777) e prevenzione collisioni di processi locali.',
      'Documentazione pulita con istruzioni di avvio, configurazione e deploy.',
    ],
    procedure: [
      '1. Compilare la checklist di collaudo segnando ogni funzionalità testata a mano.',
      '2. Eseguire nel terminale `npm run build` e verificare l’esito positivo.',
      '3. Aprire l’Inspector del browser (F12) e accertarsi che non vi siano errori JS o 404.',
      '4. Testare il ridimensionamento della finestra per validare il comportamento responsive.',
      '5. Archiviare la versione o committare il rilascio.',
    ],
    resources: [
      {
        name: 'Vite Production Bundler',
        category: 'Build Tool',
        description: 'Compilazione ultra-rapida con tree-shaking e minificazione del bundle.',
        badge: '0 Errori',
      },
      {
        name: 'Chrome DevTools & Console Audit',
        category: 'Diagnostic',
        description: 'Strumenti per ispezionare rete, performance e conformità accessibilità.',
        badge: 'Determinismo',
      },
    ],
    dontForget: [
      'Non rilasciare mai con errori o warning in console.',
      'Verificare che le immagini e le icone carichino istantaneamente.',
    ],
    checklists: [
      { id: 'bf-c-4-1', text: 'Eseguire build di produzione e confermare 0 errori TypeScript', done: false },
      { id: 'bf-c-4-2', text: 'Verificare assenza totale di warning in console browser', done: false },
      { id: 'bf-c-4-3', text: 'Testare tutte le interazioni (creazione note, spunta task, navigazione)', done: false },
      { id: 'bf-c-4-4', text: 'Validare isolamento runtime e corretto salvataggio su file', done: false },
    ],
    obsidianStandards: [
      'Build deterministica: Nessun warning accettato in ambiente di produzione.',
      'Zero Dead-Space: Lo schermo a 1440px deve mostrare i contenuti perfettamente proporzionati.',
    ],
  },
  {
    id: 'bf-lean-4-1',
    wbsCode: '4.1',
    title: 'Checklist di Collaudo Funzionale per Modulo',
    subtitle: 'Protocollo di verifica passo-passo per certificare ogni pulsante e schermata',
    parentId: 'bf-lean-4',
    priority: 'Alta',
    status: 'Pronto per sviluppo',
    purpose:
      'Evitare regressioni prima di ogni aggiornamento testando sistematicamente le funzionalità critiche.',
    features: [
      'Checklist modulari spuntabili direttamente dall’interfaccia utente.',
      'Persistenza automatica dello stato di verifica.',
    ],
    procedure: [
      '1. Selezionare ciascun modulo principale.',
      '2. Provare le interazioni utente fondamentali.',
      '3. Segnare come verificato.',
    ],
    resources: [
      { name: 'Testing Checklist Template', category: 'QA', description: 'Protocollo standard di verifica pre-rilascio.' },
    ],
    dontForget: ['Testare anche gli stati vuoti (nessuna nota, nessuna task) per evitare crash.'],
    checklists: [
      { id: 'bf-c-41-1', text: 'Eseguire audit completo di tutti i pulsanti della topbar e del rail', done: false },
    ],
    obsidianStandards: ['Verifiche tracciabili e registrate nello storico delle modifiche'],
  },
  {
    id: 'bf-lean-4-2',
    wbsCode: '4.2',
    title: 'Build di Produzione (0 Errori) & Performance',
    subtitle: 'Verifica del bundler Vite, minificazione e collaudo viewport a 60 FPS',
    parentId: 'bf-lean-4',
    priority: 'Critica',
    status: 'Pronto per sviluppo',
    purpose:
      'Garantire che il bundle finale sia compatto, veloce e privo di dipendenze inutilizzate.',
    features: [
      'Verifica dimensione pacchetto finale e tempi di caricamento istantanei (<500ms).',
      'Assenza di cali di frame durante transizioni o animazioni SVG.',
    ],
    procedure: [
      '1. Lanciare npm run build nel terminale.',
      '2. Ispezionare la cartella dist.',
      '3. Avviare la preview locale con npm run preview.',
    ],
    resources: [
      { name: 'Vite Build Analyzer', category: 'Performance', description: 'Mappatura delle dimensioni dei bundle JS/CSS.' },
    ],
    dontForget: ['Verificare che i font e le immagini locali siano inclusi negli asset pubblici.'],
    checklists: [
      { id: 'bf-c-42-1', text: 'Verificare bundle dist e assenza di bundle sovradimensionati', done: false },
    ],
    obsidianStandards: ['Tempo di build < 2 secondi, caricamento iniziale < 400ms'],
  },
];

export const BASE_FORM_EXPANDED_6: BaseFormNode[] = [
  // 1: Core Architecture & System Shell
  {
    ...BASE_FORM_LEAN_4[0],
    id: 'bf-full-1',
    wbsCode: '1',
    title: 'CORE ARCHITECTURE & SYSTEM SHELL',
    subtitle: 'Shell applicativa perimetrale, navigazione fissa, isolamento porta e Obsidian 15px',
  },
  // 2: Dashboard & Cockpit Esecutivo
  {
    id: 'bf-full-2',
    wbsCode: '2',
    title: 'DASHBOARD & COCKPIT ESECUTIVO (OVERVIEW)',
    subtitle: 'Hero Stage con avanzamento ponderato, statistiche chiave e Kanban a 4 quadranti',
    parentId: null,
    priority: 'Alta',
    status: 'Fondamentale',
    purpose:
      'Fornire la vista panoramica esecutiva dell\'intero progetto: monitorare lo stato di salute generale, il progresso delle attività e le priorità strategiche in un solo sguardo.',
    features: [
      'Hero Card con indicatore circolare matematico basato sull\'avanzamento reale delle task.',
      'Statistiche aggregate: task completate, aperte, critiche e tempo stimato.',
      'Kanban board esecutivo a 4 quadranti per visualizzare i flussi di lavoro attivi.',
      'Layout Bento compatto che occupa il 100% dell\'area centrale senza barre orizzontali.',
    ],
    procedure: [
      '1. Costruire il layout Bento con griglia proporzionata.',
      '2. Connettere il calcolo dell\'avanzamento ai task reali di tutti i rami WBS.',
      '3. Aggiungere indicatori cromatici per la salute delle aree funzionali.',
    ],
    resources: [
      { name: 'Bento Grid System', category: 'UI', description: 'Griglie modulari per cruscotti esecutivi ad alto impatto.' },
    ],
    dontForget: ['I valori percentuali devono essere sempre deterministici e reali.'],
    checklists: [
      { id: 'bf-c-f2-1', text: 'Configurare la hero card con gauge di progresso circolare', done: false },
      { id: 'bf-c-f2-2', text: 'Implementare i 4 quadranti per la classificazione delle task', done: false },
    ],
    obsidianStandards: ['Card con raggio 12px, sfondo semitrasparente e bordi calibrati.'],
  },
  // 3: Projects Workbench & Studio Rami
  {
    ...BASE_FORM_LEAN_4[4],
    id: 'bf-full-3',
    wbsCode: '3',
    title: 'PROJECTS WORKBENCH & STUDIO RAMI',
    subtitle: 'Albero gerarchico WBS, schede Form Progetto, Studio Note e Canvas Spaziale',
  },
  // 4: Resource Hub & Asset Drawer
  {
    id: 'bf-full-4',
    wbsCode: '4',
    title: 'RESOURCE HUB & ASSET DRAWER',
    subtitle: 'Catalogo centralizzato di librerie, documentazione, snippet e collegamenti a risorse',
    parentId: null,
    priority: 'Media',
    status: 'Fondamentale',
    purpose:
      'Centralizzare tutte le risorse di supporto al progetto (librerie di icone, framework, guide, API e credenziali) per collegarle direttamente alle task senza duplicazioni.',
    features: [
      'Catalogo risorse indicizzato per categoria (UI, Tipografia, Backend, Tool AI).',
      'Drawer laterale "Ask Source" per cercare e collegare risorse a qualsiasi nodo del form.',
      'Filtri per tipologia di risorsa e anteprima rapida della documentazione.',
    ],
    procedure: [
      '1. Definire il catalogo risorse in orbitCatalog.ts con metadati chiari.',
      '2. Creare il pannello a comparsa Ask Source per la consultazione rapida.',
      '3. Collegare gli ID delle risorse selezionate ai campi formResourceIds dei nodi.',
    ],
    resources: [
      { name: 'Ask Source Drawer', category: 'Architecture', description: 'Cassetto laterale a comparsa per accesso immediato alle fonti.' },
    ],
    dontForget: ['Mantenere il catalogo snello: aggiungere solo risorse verificate e pertinenti.'],
    checklists: [
      { id: 'bf-c-f4-1', text: 'Configurare il catalogo risorse con ricerca per tag', done: false },
      { id: 'bf-c-f4-2', text: 'Verificare il collegamento delle risorse alle schede di dettaglio', done: false },
    ],
    obsidianStandards: ['Chip risorsa con badge di categoria e link a documentazione ufficiale'],
  },
  // 5: AI Agents, MCP & Integrazioni Esterne
  {
    id: 'bf-full-5',
    wbsCode: '5',
    title: 'AI AGENTS, MCP & INTEGRAZIONI ESTERNE',
    subtitle: 'Integrazione con server Model Context Protocol, assistenti AI e automazioni di flusso',
    parentId: null,
    priority: 'Alta',
    status: 'Fondamentale',
    purpose:
      'Espandere le capacità dell\'applicazione connettendola a server MCP locali (filesystem, GitHub, database) e assistenti LLM con prompt handoff strutturati.',
    features: [
      'Connessione e monitoraggio stato dei server MCP attivi nel sistema.',
      'Template di prompt per ChatGPT, Claude o Gemini con pre-caricamento del contesto di progetto.',
      'Guardian di conformità per verificare che l\'AI rispetti le linee guida e le regole Obsidian 15px.',
    ],
    procedure: [
      '1. Mappare i server MCP supportati e verificare la connettività di porta.',
      '2. Creare lo strumento di handoff per esportare le task selezionate in formato prompt.',
      '3. Implementare controlli deterministici di integrità del codice generato dall\'AI.',
    ],
    resources: [
      { name: 'Model Context Protocol (MCP)', category: 'Protocol', description: 'Standard universale per connettere LLM a tool e dati locali.' },
    ],
    dontForget: ['L\'AI deve sempre rispettare la struttura del progetto e la regola del font a 15px.'],
    checklists: [
      { id: 'bf-c-f5-1', text: 'Predisporre i connettori MCP per l\'ambiente locale', done: false },
      { id: 'bf-c-f5-2', text: 'Configurare la generazione di prompt puliti senza allucinazioni', done: false },
    ],
    obsidianStandards: ['Prompt standardizzati con vincoli espliciti su layout, colori e conformità'],
  },
  // 6: Test, Collaudo & Ottimizzazione
  {
    ...BASE_FORM_LEAN_4[7],
    id: 'bf-full-6',
    wbsCode: '6',
    title: 'TEST, COLLAUDO & OTTIMIZZAZIONE',
    subtitle: 'Suite di verifica deterministica, benchmark di velocità e sigillo di conformità pre-deploy',
  },
];

/**
 * Genera la lista di task operative complete quando si crea un nuovo progetto
 * a partire dalla struttura Lean a 4 sezioni del Base Form.
 */
export function generateLean4TasksForProject(
  projectId: string,
  projectName: string,
  projectCode: string,
  projectDesc: string
): RealTask[] {
  const pName = projectName.trim() || 'Nuovo Progetto';
  const pCode = projectCode.trim() || 'PRJ';
  const tasks: RealTask[] = [];

  const mainSections = [
    {
      wbs: '1',
      title: 'CORE INTERFACCIA & SYSTEM SHELL',
      desc: `Layout, sidebar rail 74px, topbar e Obsidian Visual System a 15px per ${pName}.`,
      sub: [
        { wbs: '1.1', title: 'Navigation Rail & Topbar Shell', desc: 'Menu laterale a icone con indicatori di stato e breadcrumb gerarchico.' },
        { wbs: '1.2', title: 'Design System Obsidian 15px', desc: 'Tipografia Atkinson Hyperlegible, palette temi ad alto contrasto e densità 8px.' },
        { wbs: '1.3', title: 'Componenti Card & Griglia Bento', desc: 'Container modulari con bordi rgba(255,255,255,0.08) e zero spazi vuoti.' },
      ],
    },
    {
      wbs: '2',
      title: 'ARCHITETTURA & STORAGE DATI',
      desc: `Modello dati TypeScript, persistenza sicura e auto-save per ${pName}.`,
      sub: [
        { wbs: '2.1', title: 'Modello Dati & Schemi TypeScript', desc: 'Interfacce formali per entità di business, task, note e impostazioni.' },
        { wbs: '2.2', title: 'Persistenza Locale, JSON & Auto-Save', desc: 'Salvataggio reattivo su disco con debounce 1000ms e fallback automatico.' },
        { wbs: '2.3', title: 'Backup Snapshot & Integrità Dati', desc: 'Esportazione snapshot JSON e ripristino istantaneo in caso di emergenza.' },
      ],
    },
    {
      wbs: '3',
      title: 'WORKBENCH OPERATIVO & AUTOMAZIONI',
      desc: `Cockpit a 2 card, hub INFO unificato, note contestuali e bridge AI / MCP per ${pName}.`,
      sub: [
        { wbs: '3.1', title: 'Panoramica Operativa a Due Card', desc: 'Avanzamento sezioni a fisarmonica e lista compatta task da fare e completate.' },
        { wbs: '3.2', title: 'INFO Progetto & Raccoglitore Dati', desc: 'Scheda unificata Bento con scopo, come farlo, risorse e note contestuali.' },
        { wbs: '3.3', title: 'AI Handoff & Connettori MCP', desc: 'Template prompt pronti per ChatGPT/Claude e connettori a strumenti esterni.' },
      ],
    },
    {
      wbs: '4',
      title: 'TEST, COLLAUDO & QUALITÀ FINALE',
      desc: `Collaudo funzionale, zero regressioni, build a 0 errori e rilascio per ${pName}.`,
      sub: [
        { wbs: '4.1', title: 'Checklist di Collaudo Funzionale', desc: 'Verifiche sistematiche di tutti i pulsanti e le schermate prima del rilascio.' },
        { wbs: '4.2', title: 'Build di Produzione a 0 Errori', desc: 'Compilazione TypeScript pulita e tempo di caricamento inferiore a 1 secondo.' },
        { wbs: '4.3', title: 'Documentazione & Rilascio', desc: 'Istruzioni operative, README e configurazione ambiente verificata.' },
      ],
    },
  ];

  for (const sec of mainSections) {
    const parentId = `${projectId}-sec-${sec.wbs}`;
    tasks.push({
      id: parentId,
      projectId,
      parentId: null,
      wbsCode: sec.wbs,
      title: sec.title,
      description: sec.desc,
      priority: sec.wbs === '1' || sec.wbs === '2' ? 'Critica' : 'Alta',
      status: 'Da iniziare',
      progressPercentage: 0,
      owner: 'Tu',
      notes: `Modulo fondamentale del progetto ${pName} (${pCode}).`,
      checklist: [
        { id: `${parentId}-chk-1`, text: 'Configurare la struttura base del modulo', done: false },
        { id: `${parentId}-chk-2`, text: 'Compilare la scheda Form e collegare le risorse da Ask Source', done: false },
        { id: `${parentId}-chk-3`, text: 'Verificare conformità con le linee guida Obsidian', done: false },
      ],
      formApproved: false,
      formResourceIds: [],
      formContent: {
        purpose: sec.desc,
        features: `• Architettura chiara e modulare.\n• Zero debiti tecnici.\n• Conformità agli standard del progetto ${pName}.`,
        procedure: `1. Implementare i requisiti di base del modulo ${sec.wbs}.\n2. Verificare l'integrazione con gli altri componenti.\n3. Eseguire la checklist di collaudo.`,
        dontForget: 'Mantenere sempre il font standard a 15px e layout 100% full-screen.',
        resources: 'Base Form Handbook, Obsidian Design System, Lucide Icons.',
        alternatives: 'Sviluppo rapido non strutturato vs Metodo Base ordinato a sezioni (scelta consigliata).',
      },
    });

    for (const sub of sec.sub) {
      const subId = `${projectId}-node-${sub.wbs.replace('.', '_')}`;
      tasks.push({
        id: subId,
        projectId,
        parentId,
        wbsCode: sub.wbs,
        title: sub.title,
        description: sub.desc,
        priority: 'Alta',
        status: 'Da iniziare',
        progressPercentage: 0,
        owner: 'Tu',
        notes: `Sotto-attività operativa per ${sub.title}.`,
        checklist: [
          { id: `${subId}-chk-1`, text: `Implementare ${sub.title} seguendo la procedura della guida`, done: false },
          { id: `${subId}-chk-2`, text: 'Testare il funzionamento sul browser', done: false },
        ],
        formApproved: false,
        formResourceIds: [],
        formContent: {
          purpose: sub.desc,
          features: `• Implementazione focalizzata di ${sub.title}.\n• Interfaccia fluida e reattiva.`,
          procedure: `1. Seguire la traccia guida di Base Form.\n2. Verificare il rendering nel viewport.\n3. Salvare lo stato nel progetto.`,
          dontForget: 'Controllare che non vi siano warning o errori in console.',
          resources: 'Lucide Icons, Base Form Starter Guide.',
        },
      });
    }
  }

  return tasks;
}
