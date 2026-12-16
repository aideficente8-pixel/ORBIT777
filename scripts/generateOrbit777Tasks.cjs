// Script to generate authentic ORBIT 777 tasks reflecting the real architecture of ORBIT 777 website
const fs = require('fs');
const path = require('path');

const ORBIT777_TASKS = [
  // =========================================================================
  // 1 · CORE ARCHITECTURE & SYSTEM SHELL (ORBIT 777)
  // =========================================================================
  {
    id: "o777-core-root",
    projectId: "orbit-777-master-project",
    parentId: null,
    wbsCode: "1",
    title: "CORE ARCHITECTURE & SYSTEM SHELL",
    description: "Infrastruttura di base, shell dell'applicazione e runtime isolato su porta 5777 per il sistema operativo ORBIT 777.",
    priority: "Critica",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 Core",
    notes: "La fondazione di ORBIT 777 garantisce isolamento deterministico della porta 5777, tipografia Atkinson 15px e zero affaticamento visivo.",
    checklist: [
      { id: "chk-core-1", text: "Isolamento rigoroso porta 5777 e strictPort attivo", done: true },
      { id: "chk-core-2", text: "Design system Obsidian Dark con tipografia base a 15px", done: true },
      { id: "chk-core-3", text: "Navigation Rail compatto 74px e topbar con switcher", done: true },
      { id: "chk-core-4", text: "Motore di stato Sandbox Overlay con persistenza localStorage", done: true }
    ],
    formApproved: true,
    formResourceIds: ["orbit:builtin:coss-primitives", "orbit:builtin:lucide-icons"],
    formContent: {
      purpose: "Fornire una shell applicativa robusta, reattiva e completamente isolata per eseguire ORBIT 777 senza interferenze con ambienti preesistenti.",
      features: "• Server Vite su porta 5777 (--strictPort).\n• CSS variables unificate per 5 temi dinamici (Cosmic Lime, Obsidian, Cobalto, Avorio, Grafite).\n• Navigation rail laterale da 74px e topbar orizzontale con badge di stato e font scaler.\n• Sandbox overlay reattivo con fallback su snapshot reale.",
      procedure: "1. Configurare vite.config.ts con host 0.0.0.0, port 5777 e strictPort: true.\n2. Integrare stili globali con token semantici per 5 temi (Cosmic Lime, Obsidian, Cobalto, Avorio, Grafite).\n3. Sviluppare la shell perimetrale con Navigation Rail fisso e topbar con quick actions.\n4. Configurare il layer di overlay localStorage per memorizzare task, note e patch senza alterare lo snapshot read-only.",
      dontForget: "• Mai consentire a Vite di cambiare porta automaticamente (strictPort obbligatorio).\n• Mantenere contrasto WCAG AAA su tutte le superfici a 15px.",
      resources: "Vite Docs, Tailwind CSS, Lucide Icons, COSS UI Primitives.",
      alternatives: "• Shell con sidebar espansa a 240px: scartata perché sottrae il 20% della larghezza utile per il canvas.\n• Architettura a multi-finestra con dock inferiore: integrata come opzione nel Spatial Canvas.",
      visuals: "Rail 74px a sinistra con badge 777 smeraldo e topbar con font switcher (14px, 15px, 16px).",
      ideas: "Aggiungere scorciatoie da tastiera (Cmd+K / Ctrl+K) per la navigazione rapida tra le 8 sezioni della shell."
    }
  },
  {
    id: "o777-core-port",
    projectId: "orbit-777-master-project",
    parentId: "o777-core-root",
    wbsCode: "1.1",
    title: "Isolamento Porta Unica (:5777) & Runtime Vite",
    description: "Configurazione deterministica della porta 5777, reverse proxy e prevenzione di sovrapposizioni con server v1 (:5178).",
    priority: "Critica",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 DevOps",
    notes: "La porta 5777 è dedicata in via esclusiva ad ORBIT 777. Ogni avvio fallisce esplicitamente se occupata.",
    checklist: [
      { id: "chk-port-1", text: "Flag strictPort e host configurati nello script package.json", done: true },
      { id: "chk-port-2", text: "Kill automatico di processi residui su porta 5777 prima del bind", done: true },
      { id: "chk-port-3", text: "Verifica compatibilità reverse proxy e routing SPA", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Garantire che l'istanza ORBIT 777 sia sempre raggiungibile all'URL http://localhost:5777/ senza collisioni con porte 3000, 5173 o 5178.",
      features: "• Script 'npm run dev' con flag --host --port 5777 --strictPort.\n• Prevenzione port-hopping silenzioso.\n• Supporto hot module replacement (HMR) su WebSocket dedicato.",
      procedure: "1. Modificare package.json per forzare porta 5777 sia in dev che in preview.\n2. Verificare tramite lsof -ti :5777 la pulizia dei socket prima di lanciare il server.\n3. Testare hot reload su modifiche a componenti React e stili CSS.",
      dontForget: "• Se la porta è occupata, il processo deve bloccarsi invece di aprire 5778 o 5779.",
      resources: "Vite Configuration Guide, Node.js net module docs.",
      alternatives: "• Selezione dinamica porta con scansione incrementale: scartata per evitare confusione nell'utente.",
      visuals: "Console Vite che conferma: Network: http://localhost:5777/ | Local: http://127.0.0.1:5777/",
      ideas: "Aggiungere uno script pre-dev npm run clean:port nel caso di processi non terminati correttamente."
    }
  },
  {
    id: "o777-core-vite-cfg",
    projectId: "orbit-777-master-project",
    parentId: "o777-core-port",
    wbsCode: "1.1.1",
    title: "Configurazione Server Vite & StrictPort",
    description: "Impostazione parametri vite.config.ts (--host --port 5777 --strictPort) per garantire porta deterministica.",
    priority: "Alta",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 DevOps",
    notes: "Configurazione applicata e testata con avvii multipli.",
    checklist: [
      { id: "chk-vite-1", text: "vite.config.ts configurato con strictPort: true", done: true },
      { id: "chk-vite-2", text: "Base path configurato come relative './' per compatibilità sandbox", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Configurare vite.config.ts per rendere immutabili porta e host durante lo sviluppo continuo.",
      features: "• Server options: host: true, port: 5777, strictPort: true.\n• Build output directory dist/ ottimizzata con split chunks.",
      procedure: "1. Aprire vite.config.ts.\n2. Inserire blocco server: { port: 5777, strictPort: true, host: true }.\n3. Verificare build con npm run build.",
      dontForget: "• Non rimuovere strictPort.",
      resources: "Vite Config Reference.",
      alternatives: "• Variabili d'ambiente VITE_PORT: utili ma strictPort in config assicura zero errori.",
      visuals: "Screenshot del terminale Vite con binding su 5777.",
      ideas: "Ottimizzare compressione Brotli in produzione."
    }
  },
  {
    id: "o777-core-leakage",
    projectId: "orbit-777-master-project",
    parentId: "o777-core-port",
    wbsCode: "1.1.2",
    title: "Prevenzione Process-Leakage & Health Check",
    description: "Script di monitoraggio attivo dei socket e dei daemon su porta 5777 per evitare processi fantasma o bind concorrenti.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 DevOps",
    notes: "Nessun leakage di socket o processi duplicati rilevato.",
    checklist: [
      { id: "chk-leak-1", text: "Script diagnostico di porta per verificare processi attivi", done: true },
      { id: "chk-leak-2", text: "Graceful shutdown implementato su segnali SIGINT e SIGTERM", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Evitare che crash anomali del browser o interruzioni forzate lascino daemon orfani in ascolto su porta 5777.",
      features: "• Chiusura automatica dei socket su disconnessione.\n• Controllo periodico dello stato del server tramite ping HTTP.",
      procedure: "1. Implementare trap per segnali di chiusura nel runner di sviluppo.\n2. Verificare tramite curl -I http://localhost:5777/ la salute del server.",
      dontForget: "• Evitare comandi kill -9 indiscriminati su range di porte non pertinenti.",
      resources: "Unix Process Management, POSIX signal handling.",
      alternatives: "• Container Docker: isolamento perfetto ma rallenta il feedback loop di sviluppo locale rapido.",
      visuals: "Risposta HTTP 200 OK da curl con header Vite-HMR.",
      ideas: "Integrare un health indicator visivo nella status pill in basso a sinistra nel rail."
    }
  },
  {
    id: "o777-core-obsidian",
    projectId: "orbit-777-master-project",
    parentId: "o777-core-root",
    wbsCode: "1.2",
    title: "Obsidian Visual System (15px) & 5 Temi (Cosmic Lime)",
    description: "Fondazione estetica del sito: tipografia Atkinson Hyperlegible 15px+, contrasto WCAG AAA e 5 temi commutabili in tempo reale (Cosmic Lime predefinito).",
    priority: "Critica",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 UI Team",
    notes: "Superata completamente l'esperienza grigia e stancante della v1. Aree di lettura calme con contrasto perfetto.",
    checklist: [
      { id: "chk-obs-1", text: "Token Atkinson Hyperlegible e font-smoothing auto configurati", done: true },
      { id: "chk-obs-2", text: "5 Temi operativi (Cosmic Lime, Obsidian, Cobalto, Avorio, Grafite) con selettore live", done: true },
      { id: "chk-obs-3", text: "Regola 100% viewport fill e gap compatti a 8px applicati a tutte le viste", done: true }
    ],
    formApproved: true,
    formResourceIds: ["orbit:builtin:coss-primitives"],
    formContent: {
      purpose: "Risolvere alla radice il problema dei testi piccoli, grigi e illeggibili della v1, creando un'esperienza visiva ad alta leggibilità e zero affaticamento visivo.",
      features: "• Tipografia base a 15px (scalabile a 14px e 16px con un click).\n• Tema Ammiraglia Cosmic Lime (#06040D + Atomic Lime #D4FF33 + Cosmic Violet #8B5CF6).\n• Palette scura Obsidian (#07090D + Electric Lime #D4FF33).\n• Tema Cobalto (#0B101B + Sky Blue #38BDF8).\n• Tema chiaro Avorio (#F5F2EB + Deep Royal Blue #2563EB).\n• Tema Grafite (#111216 + Warm Amber #F59E0B).",
      procedure: "1. Definire le custom properties CSS per i 5 temi nel file styles.css.\n2. Applicare font-family con Atkinson Hyperlegible come primo font per corpo testo e Plus Jakarta Sans per titoli.\n3. Rimuovere ogni foglio di stile legacy o regola !important.\n4. Verificare contrasto cromatico su contrast-ratio.com con standard WCAG AAA.",
      dontForget: "• Mai usare grigi con meno di 4.5:1 di contrasto su testo informativo.\n• Mai font sotto i 14px per etichette o testi operativi.",
      resources: "Atkinson Hyperlegible Spec, WCAG 2.1 AAA Guidelines, Personal Design · Confronto 4 Stili.",
      alternatives: "• Tema unico dark con neon rosa: scartato perché causa affaticamento rapido dopo 30 minuti.\n• Scelta adottata: ibrido Obsidian con accenti neon controllati e superfici di lettura opache calme.",
      visuals: "Screenshot del tema Obsidian con pill verde lime (#D4FF33) e sfondi scuri graduati a #07090D.",
      ideas: "Aggiungere memorizzazione automatica dell'ultimo tema scelto nel sandbox overlay."
    }
  },
  {
    id: "o777-core-typo",
    projectId: "orbit-777-master-project",
    parentId: "o777-core-obsidian",
    wbsCode: "1.2.1",
    title: "Tipografia Atkinson 15px & Aree di Lettura Calme",
    description: "Adozione del testo base a 15px (con font-smoothing auto) ed eliminazione dell'affaticamento visivo della v1.",
    priority: "Alta",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 UI Team",
    notes: "Ottima resa su schermi Retina e display standard.",
    checklist: [
      { id: "chk-typo-1", text: "Import font Atkinson Hyperlegible da Google Fonts / locale", done: true },
      { id: "chk-typo-2", text: "Regole CSS font-smoothing e altezza linea 1.55 applicate a tutti i paragrafi", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Garantire leggibilità perfetta per lunghe sessioni di lavoro senza sforzare la vista.",
      features: "• Dimensione base 15px con line-height 1.55.\n• Lettere distinte per numeri e caratteri ambigui (0 vs O, 1 vs l vs I).\n• Supporto monospace per codici WBS e identificatori.",
      procedure: "1. Integrare il font Atkinson in index.html.\n2. Settare var(--font-base-size: 15px) nel root CSS.\n3. Configurare selettore per commutare dinamicamente 14px / 15px / 16px.",
      dontForget: "• Non usare font decorativi per descrizioni o checklist.",
      resources: "Braille Institute Atkinson Hyperlegible repository.",
      alternatives: "• Inter font standard: comune ma Atkinson offre leggibilità superiore su testi densi.",
      visuals: "Paragrafo dimostrativo di Atkinson a 15px con contrasto elevato su sfondo nero ossidiana.",
      ideas: "Aggiungere toggle per spaziatura lettere extra per utenti ipovedenti."
    }
  },
  {
    id: "o777-core-themes",
    projectId: "orbit-777-master-project",
    parentId: "o777-core-obsidian",
    wbsCode: "1.2.2",
    title: "Palette 5 Temi (Cosmic Lime, Obsidian, Cobalto, Avorio, Grafite)",
    description: "Definizione token CSS custom properties per modalità dark (Cosmic Lime, Obsidian, Cobalto, Grafite) e light (Avorio).",
    priority: "Alta",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 UI Team",
    notes: "Tutti i 5 temi sono operativi e testati con il tema Cosmic Lime come flagship.",
    checklist: [
      { id: "chk-thm-1", text: "Token di colore --bg-canvas, --text-primary, --accent-main definiti per ogni tema", done: true },
      { id: "chk-thm-2", text: "Attributo data-theme collegato al tag HTML radice con Cosmic Lime predefinito", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Offrire 5 ambienti cromatici distinti per adattarsi a condizioni di luce naturale, serale e preferenze utente.",
      features: "• Switch istantaneo tramite data-theme='cosmic-lime | obsidian | cobalt | ivory | graphite'.\n• Transizioni fluide su sfondi e bordi (0.2s ease).\n• Bordi sottili a 1px con opacità controllata e bagliori atomici.",
      procedure: "1. Inserire classi tema in styles.css.\n2. Creare pulsante a 4 stati nella topbar.\n3. Verificare coerenza su grafici SVG e diagrammi spaziali.",
      dontForget: "• Nel tema Avorio (chiaro) i codici WBS devono usare pill ad alto contrasto.",
      resources: "Color Contrast Analyzers, Tailwind color scales.",
      alternatives: "• Due soli temi (Light / Dark): meno versatile dei 4 temi mirati.",
      visuals: "Confronto visivo delle 4 varianti colore in un'unica griglia comparativa.",
      ideas: "Sincronizzare il tema con le preferenze di sistema tramite prefers-color-scheme."
    }
  },
  {
    id: "o777-core-density",
    projectId: "orbit-777-master-project",
    parentId: "o777-core-obsidian",
    wbsCode: "1.2.3",
    title: "Regola 100% Viewport Fill & Densità Compatta 8px",
    description: "Occupazione totale dell'altezza dello schermo (100vh), zero dead-space o vuoti inutili e gap compatti a 8px per massima densità informativa.",
    priority: "Alta",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 UI Team",
    notes: "Nessuno spazio nero vuoto in nessuna schermata.",
    checklist: [
      { id: "chk-dens-1", text: "Layout flex / grid calibrato a 100vh senza scrolling accidentale del body", done: true },
      { id: "chk-dens-2", text: "Gap fissati a 8px o 12px tra card e moduli operativi", done: true },
      { id: "chk-dens-3", text: "Scrollbar personalizzate ultrasottili (4px) a scomparsa per contenitori interni", done: true }
    ],
    formApproved: true,
    formResourceIds: ["orbit:builtin:coss-primitives"],
    formContent: {
      purpose: "Sfruttare ogni singolo pixel dello schermo desktop senza lasciare aree nere vuote o dispersioni spaziali.",
      features: "• Layout Bento a piena viewport con altezza calc(100vh - 64px).\n• Griglie modulari con auto-fill e gap compatti a 8px.\n• Pannelli di contenuto con overflow-y auto e barre di scorrimento discrete.",
      procedure: "1. Rimuovere margini inferiori fissi e wrapper ridondanti.\n2. Calibrare i container principali con flex: 1 e min-height: 0.\n3. Verificare con screenshot a piena risoluzione 1440x900 e 1920x1080.",
      dontForget: "• Mai lasciare fasce nere non occupate in fondo alla finestra.",
      resources: "CSS Grid Specification, Modern Layout Best Practices.",
      alternatives: "• Layout centrato con max-width 1200px: scartato perché lascia fino al 40% di schermo vuoto sui monitor moderni.",
      visuals: "Schermata completa a 1440x900 con 100% dello spazio occupato da card e tabelle attive.",
      ideas: "Aggiungere modalità ultra-dense per utenti con schermi piccoli da 13 pollici."
    }
  },
  {
    id: "o777-core-shell",
    projectId: "orbit-777-master-project",
    parentId: "o777-core-root",
    wbsCode: "1.3",
    title: "Navigation Rail 74px & Topbar Shell",
    description: "Interfaccia perimetrale globale: rail sinistro ultra-compatto da 74px e topbar orizzontale con indicatori di stato e switcher.",
    priority: "Alta",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 UI Team",
    notes: "Interfaccia minimalista e veloce: solo 74px di larghezza per la navigazione principale.",
    checklist: [
      { id: "chk-shell-1", text: "Rail da 74px con icone Lucide e tooltip al passaggio del mouse", done: true },
      { id: "chk-shell-2", text: "Topbar con badge di progetto ORBIT 777, contatori e pulsante + Builder", done: true }
    ],
    formApproved: true,
    formResourceIds: ["orbit:builtin:lucide-icons", "orbit:builtin:coss-primitives"],
    formContent: {
      purpose: "Consentire la navigazione immediata tra le sezioni del sistema operativo senza rubare spazio orizzontale.",
      features: "• 8 sezioni primarie: Dashboard, Projects, Tasks Globali, Resource Hub, AI Wizard, AI Guardian, MCP Hub, ORBIT › FORM.\n• Badge visivo con contatore nodi completati.\n• Selettore rapido font e tema nella topbar.",
      procedure: "1. Implementare componente GlobalNavigationRail con larghezza fissa 74px.\n2. Collegare gli handler di routing interno alle sezioni.\n3. Creare la topbar con pulsante + per il modale di creazione rami.",
      dontForget: "• Mantenere l'icona della sezione corrente evidenziata con accento del tema attivo.",
      resources: "Lucide React Icons, Navigation Rail Design Pattern.",
      alternatives: "• Sidebar ad albero espandibile a 280px: scartata per massimizzare la vista orizzontale.",
      visuals: "Rail 74px su sfondo Obsidian scuro con icone SVG nitide a 18px.",
      ideas: "Aggiungere badge numerici con notifiche su task in scadenza nel rail."
    }
  },
  {
    id: "o777-core-rail",
    projectId: "orbit-777-master-project",
    parentId: "o777-core-shell",
    wbsCode: "1.3.1",
    title: "Rail Sinistro 74px & Badge Progetto ORBIT 777",
    description: "Menu verticale a 8 icone con badge Atomic Lime di stato attivo per ORBIT 777 e accesso istantaneo al Builder e al Resource Hub.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 UI Team",
    notes: "Completamente integrato e fluido.",
    checklist: [
      { id: "chk-rail-1", text: "8 icone collegate alle sezioni corrette con feedback hover", done: true },
      { id: "chk-rail-2", text: "Pulsante Ask Source (HUB) nel blocco inferiore per apertura drawer", done: true }
    ],
    formApproved: true,
    formResourceIds: ["orbit:builtin:lucide-icons"],
    formContent: {
      purpose: "Offrire un punto di accesso ergonomico e permanente a tutte le macro-aree del sistema operativo.",
      features: "• Sezioni: Overview, Projects, Tasks, Resource Hub, AI Wizard, Guardian, MCP Hub, FORM.\n• Stato attivo con bordo sinistro luminescente a 3px.",
      procedure: "1. Creare mapping delle sezioni con icone e path.\n2. Applicare stili per stato hover e active.",
      dontForget: "• Non inserire etichette di testo lunghe nel rail per evitare overflow orizzontale.",
      resources: "Figma design system components.",
      alternatives: "• Barra orizzontale in alto: scartata perché ruba altezza verticale preziosa.",
      visuals: "Screenshot del rail verticale 74px.",
      ideas: "Supporto drag & drop per riordinare le icone nel rail."
    }
  },
  {
    id: "o777-core-topbar",
    projectId: "orbit-777-master-project",
    parentId: "o777-core-shell",
    wbsCode: "1.3.2",
    title: "Topbar Globale con Quick Stats & Switcher",
    description: "Barra superiore con contatori in tempo reale, selettore dimensione font (14/15/16px), cambio tema e trigger del modal + Nuovo Ramo.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 UI Team",
    notes: "Operativa su tutte le pagine.",
    checklist: [
      { id: "chk-top-1", text: "Contatori task e nodi aggiornati reattivamente", done: true },
      { id: "chk-top-2", text: "Pulsante + Nuovo Ramo con apertura modale 4-Step Builder", done: true }
    ],
    formApproved: true,
    formResourceIds: ["orbit:builtin:coss-primitives"],
    formContent: {
      purpose: "Rendere visibile in ogni momento lo stato di salute del progetto e offrire strumenti rapidi di personalizzazione.",
      features: "• Visualizzazione nome progetto attivo e codice identificativo (ORBIT777).\n• Switcher dimensione testo (A- / A / A+).\n• Pulsante di reset sandbox overlay con icona di ripristino.",
      procedure: "1. Integrare il componente Topbar in App.tsx.\n2. Connettere i callback di mutazione font e tema.\n3. Aggiungere badge di stato per la modalità offline/sandbox.",
      dontForget: "• Assicurarsi che i pulsanti abbiano aria-label per accessibilità.",
      resources: "WCAG Accessibility guidelines.",
      alternatives: "• Topbar a scomparsa automatica: scartata per garantire stabilità visiva continua.",
      visuals: "Topbar scura con contatore verde e pulsante lime + Nuovo Ramo.",
      ideas: "Aggiungere indicatore di connettività WebSocket in tempo reale."
    }
  },
  {
    id: "o777-core-storage",
    projectId: "orbit-777-master-project",
    parentId: "o777-core-root",
    wbsCode: "1.4",
    title: "Sandbox Overlay Engine & Storage Layer",
    description: "Architettura di persistenza ibrida: snapshot read-only di sicurezza + overlay reattivo su localStorage per modifiche live senza perdita dati.",
    priority: "Critica",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 Data Team",
    notes: "Sicurezza totale: i dati sorgente sono protetti in sola lettura, mentre l'utente può apportare modifiche in sandbox.",
    checklist: [
      { id: "chk-stor-1", text: "Interfaccia SandboxOverlayState definita con tipi TypeScript", done: true },
      { id: "chk-stor-2", text: "Salvataggio automatico su chiave orbit-777-sandbox-overlay-v1 in localStorage", done: true },
      { id: "chk-stor-3", text: "Funzione di ripristino istantaneo snapshot originale implementata", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Permettere modifiche, creazione di task, aggiunta note e compilazione schede senza rischiare di corrompere lo snapshot reale del progetto.",
      features: "• Merge automatico in memoria tra dati di fallback e delta salvato in localStorage.\n• Gestione di taskPatches, createdTasks, extraNotesByProject ed extraHandoffs.\n• Pulsante 'Ripristina' per resettare lo stato all'originale in un click.",
      procedure: "1. Creare reducer/state hook per SandboxOverlayState in App.tsx.\n2. Sincronizzare con useEffect su localStorage.\n3. Fornire callback per mutazioni immutabili alle viste figlie.",
      dontForget: "• Gestire eventuali eccezioni di quota limitata su localStorage tramite try/catch.",
      resources: "MDN Web Storage API documentation.",
      alternatives: "• Scrittura diretta su file JSON del filesystem: troppo rischiosa durante sessioni di sviluppo e testing intensivo.",
      visuals: "Stato salvato in JSON con delta delle task modificate visualizzabile in DevTools.",
      ideas: "Aggiungere esportazione del delta in formato file .json scaricabile dall'utente."
    }
  },

  // =========================================================================
  // 2 · DASHBOARD & COCKPIT ESECUTIVO (OVERVIEW)
  // =========================================================================
  {
    id: "o777-dash-root",
    projectId: "orbit-777-master-project",
    parentId: null,
    wbsCode: "2",
    title: "DASHBOARD & COCKPIT ESECUTIVO (OVERVIEW)",
    description: "Cockpit principale di monitoraggio esecutivo di ORBIT 777, metriche in tempo reale, stato dei rami e lab visivo Bento.",
    priority: "Alta",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 Product Lead",
    notes: "Cockpit esecutivo completo con metrica di progresso reale, kanban operativo e switcher per i 6 stili di dashboard.",
    checklist: [
      { id: "chk-dash-1", text: "Hero stage con calcolo matematico ponderato dell'avanzamento", done: true },
      { id: "chk-dash-2", text: "Kanban a 4 quadranti con conteggi dinamici per stato", done: true },
      { id: "chk-dash-3", text: "Lab interattivo con i 6 stili di dashboard Bento", done: true }
    ],
    formApproved: true,
    formResourceIds: ["orbit:builtin:personal-design-11", "orbit:builtin:personal-design-10"],
    formContent: {
      purpose: "Fornire una visione d'insieme istantanea dello stato del progetto ORBIT 777 e consentire decisioni operative in meno di 5 secondi.",
      features: "• Hero card con gauge circolare di avanzamento al 100%.\n• 4 quadranti operativi: In corso, Da iniziare, Bloccate, Completate.\n• Selettore dei 6 stili visivi Bento (Cyan Neon, Crimson, Wrapped, Teal, Lime, Cosmic Violet).",
      procedure: "1. Sviluppare il componente OverviewCardsView con layout a griglia Bento.\n2. Collegare il calcolo di avanzamento alle task reali del progetto ORBIT 777.\n3. Implementare il componente di preview per i 6 stili visivi con occupazione a pieno schermo.",
      dontForget: "• L'avanzamento deve riflettere le task reali e non essere un numero fisso cablato nel codice.",
      resources: "BentoGrids Gallery, Raycast Wrapped references, Personal Design 4 Stili Lab.",
      alternatives: "• Dashboard classica con tabelle dense e grafici a torta generici: scartata per mancanza di gerarchia visiva immediata.",
      visuals: "Hero Bento card con gauge circolare verde neon e griglia kanban a 4 quadranti adiacente.",
      ideas: "Integrare notifiche audio discrete al completamento di una milestone critica."
    }
  },
  {
    id: "o777-dash-hero",
    projectId: "orbit-777-master-project",
    parentId: "o777-dash-root",
    wbsCode: "2.1",
    title: "Hero Stage & Progress Gauge 100%",
    description: "Card hero principale con avanzamento dinamico, contatore nodi completati e metriche di copertura guida del progetto ORBIT 777.",
    priority: "Alta",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 UI Team",
    notes: "Visualizzazione perfetta sia a 100% che a valori intermedi.",
    checklist: [
      { id: "chk-hero-1", text: "Calcolo percentuale dinamico su completamento task", done: true },
      { id: "chk-hero-2", text: "Animazione fluida SVG stroke-dashoffset per il cerchio di progresso", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Rappresentare in modo chiaro e gratificante il livello di completamento dell'intero sistema operativo.",
      features: "• Cerchio SVG reattivo con gradiente cromatico.\n• Percentuale numerica in evidenza con font monospaziato.\n• Pill informativa con numero di task completate su totale.",
      procedure: "1. Scrivere funzione di calcolo avanzamento ponderato su array tasks.\n2. Creare componente circolare SVG con raggio e circonferenza dinamici.\n3. Collegare lo stato di hover per mostrare il dettaglio delle task residue.",
      dontForget: "• Gestire il caso limite di 0 task per evitare divisioni per zero (NaN%).",
      resources: "SVG Animations specification, Framer Motion guides.",
      alternatives: "• Barra di avanzamento orizzontale classica: meno visibile rispetto al cerchio concentrico.",
      visuals: "Cerchio al 100% illuminato con bagliore Atomic Lime e Cosmic Violet su sfondo scuro.",
      ideas: "Aggiungere confetti o effetto particellare al raggiungimento del 100%."
    }
  },
  {
    id: "o777-dash-gauge",
    projectId: "orbit-777-master-project",
    parentId: "o777-dash-hero",
    wbsCode: "2.1.1",
    title: "Card Progetto Attivo con Indicatore Circolare Reale",
    description: "Widget SVG circolare ad alta precisione che calcola e riflette all'istante la percentuale ponderata di completamento delle task.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 UI Team",
    notes: "Precisione al centesimo di percentuale.",
    checklist: [
      { id: "chk-gauge-1", text: "Formula di calcolo validata su tutte le task del progetto", done: true },
      { id: "chk-gauge-2", text: "Resa grafica nitida su tutti i dispositivi", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Fornire l'indicatore visuale centrale dell'avanzamento esecutivo del progetto attivo e l'accesso rapido alle risorse della card.",
      features: "• Calcolo e rendering reattivo in tempo reale dell'avanzamento complessivo sulle task reali del progetto.\n• Indicatore circolare SVG (viewBox 0 0 100 100, raggio 40, strokeWidth 9) con animazione fluida (cubic-bezier 0.8s) ad ogni aggiornamento di stato.\n• Sincronizzazione dinamica con l'accento del progetto e del tema attivo (Atomic Lime #D4FF33 / Cosmic Violet).\n• Hero Stage integrato: metadati del progetto attivo, switcher a schede Note/Obiettivo e link rapidi alle viste operative.",
      procedure: "1. Calcolare strokeDashoffset = circumference - (percent / 100) * circumference (circonferenza 251.2px su raggio 40).\n2. Applicare transition: stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1) per riempimento progressivo.\n3. Sincronizzare il colore dell'arco con var(--accent-primary) e bagliore atomico.\n4. Collegare lo stato di hover per mostrare il dettaglio delle task residue e milestone.",
      dontForget: "• Assicurarsi che il viewBox SVG sia quadrato (0 0 100 100) e strokeWidth a 9 per evitare distorsioni.",
      resources: "SVG viewBox and stroke properties documentation, Framer Motion transitions.",
      alternatives: "• Barra di avanzamento orizzontale classica: meno visibile rispetto al cerchio concentrico radiale.",
      visuals: "Hero Bento card con gauge circolare in Atomic Lime su sfondo cosmico scuro e percentuale numerica ad alto contrasto al centro.",
      ideas: "Permettere click sull'indicatore per filtrare istantaneamente la lista delle task non completate."
    }
  },
  {
    id: "o777-dash-stats",
    projectId: "orbit-777-master-project",
    parentId: "o777-dash-hero",
    wbsCode: "2.1.2",
    title: "Badge Metriche Chiave & Indicatori Operativi",
    description: "Pill e badge compatti con conteggio task da fare, task completate, risorse agganciate e note bozza sincronizzate.",
    priority: "Bassa",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 UI Team",
    notes: "Aggiornamento reattivo ad ogni spunta o modifica.",
    checklist: [
      { id: "chk-stats-1", text: "Badge compatti con icone e numeri allineati", done: true },
      { id: "chk-stats-2", text: "Tooltip esplicativi per ogni metrica visualizzata", done: true }
    ],
    formApproved: true,
    formResourceIds: ["orbit:builtin:coss-primitives"],
    formContent: {
      purpose: "Offrire un riepilogo quantitativo immediato di tutte le entità del progetto in corso.",
      features: "• Badge Task Totali, In Corso, Completate, Risorse collegate e Note in bozza.\n• Colori semantici sincronizzati con il design system (Atomic Lime per completate, Ambra per in corso, Cosmic Violet / Cyan per risorse e note).",
      procedure: "1. Creare micro-componente StatBadge.\n2. Distribuire i badge in una riga orizzontale con flex-wrap.\n3. Connettere il conteggio alle relative collezioni di dati.",
      dontForget: "• Evitare overflow di testo su schermi più stretti.",
      resources: "Design system badges documentation.",
      alternatives: "• Elenco testuale: occupa troppo spazio verticale.",
      visuals: "Fila di 4 badge colorati con bordi leggeri e numeri in grassetto.",
      ideas: "Aggiungere indicatore di tendenza (+X completate oggi)."
    }
  },
  {
    id: "o777-dash-kanban",
    projectId: "orbit-777-master-project",
    parentId: "o777-dash-root",
    wbsCode: "2.2",
    title: "Kanban Esecutivo a 4 Quadranti",
    description: "Lavagna operativa divisa per stato di avanzamento per supervisionare le attività del team o degli agenti autonomi.",
    priority: "Alta",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 Engineering",
    notes: "Visualizzazione pulita e senza dispersione.",
    checklist: [
      { id: "chk-kan-1", text: "4 colonne con filtri per stato (In corso, Da iniziare, Bloccate, Completate)", done: true },
      { id: "chk-kan-2", text: "Card compatte con codice WBS, titolo, priorità e spunta rapida", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Permettere il monitoraggio granulare del flusso di lavoro e l'identificazione immediata di eventuali blocchi.",
      features: "• 4 colonne con intestazione e contatore elementi.\n• Card compatte con altezza ottimizzata per visualizzare 6+ task senza scorrere.\n• Azione diretta di cambio stato in sandbox.",
      procedure: "1. Suddividere le task in 4 array per status.\n2. Renderizzare ogni colonna con intestazione e lista scorrevole.\n3. Aggiungere pulsanti per avanzare lo stato della task con un click.",
      dontForget: "• Mantenere le card compatte con padding massimo di 8-10px.",
      resources: "Kanban methodology guides, Agile board best practices.",
      alternatives: "• Vista a tabella semplice: meno intuitiva per comprendere il flusso dello stato.",
      visuals: "4 colonne parallele con card scure a bordi colorati in base alla priorità.",
      ideas: "Supporto drag-and-drop completo tra colonne con HTML5 Drag API."
    }
  },
  {
    id: "o777-dash-k-todo",
    projectId: "orbit-777-master-project",
    parentId: "o777-dash-kanban",
    wbsCode: "2.2.1",
    title: "Quadrante In Corso & Da Iniziare",
    description: "Colonne per il triage immediato delle attività prioritarie con stima ore, owner e tag di componente del sito.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 Engineering",
    notes: "Triage rapido ed efficace.",
    checklist: [
      { id: "chk-todo-1", text: "Ordinamento per priorità decrescente (Critica > Alta > Media)", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Focalizzare l'attenzione dell'utente e degli agenti sulle attività da svolgere per prime.",
      features: "• Sezione In Corso evidenziata con accento ambra/ciano.\n• Lista delle prossime task pronte all'esecuzione.",
      procedure: "1. Filtrare le task con status 'In corso' o 'Da iniziare'.\n2. Ordinare per priorità e WBS.\n3. Renderizzare con indicatore visivo dello stato.",
      dontForget: "• Non nascondere task critiche sotto fold lunghi.",
      resources: "Task prioritization techniques (Eisenhower matrix).",
      alternatives: "• Lista non ordinata: genera disorientamento su progetti grandi.",
      visuals: "Colonna con le task prioritarie contrassegnate da etichette rosse e arancioni.",
      ideas: "Filtro rapido 'Assegnate a me'."
    }
  },
  {
    id: "o777-dash-k-done",
    projectId: "orbit-777-master-project",
    parentId: "o777-dash-kanban",
    wbsCode: "2.2.2",
    title: "Quadrante Bloccate & Completate",
    description: "Monitoraggio dei colli di bottiglia e storico delle milestone raggiunte con timestamp e log di validazione.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 Engineering",
    notes: "Trasparenza totale su blocchi e traguardi.",
    checklist: [
      { id: "chk-done-1", text: "Contatore task completate con percentuale di successo", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Evidenziare i problemi che richiedono intervento e archiviare i successi per reporting.",
      features: "• Colonna Bloccate con motivo del blocco visibile.\n• Colonna Completate con spunta verde e data di chiusura.",
      procedure: "1. Filtrare le task con status 'Bloccato' e 'Completato'.\n2. Aggiungere badge di alert per task bloccate da più di 48 ore.\n3. Permettere riapertura immediata con click sulla spunta.",
      dontForget: "• Dare massima visibilità alle task bloccate rispetto a quelle chiuse.",
      resources: "Incident management patterns.",
      alternatives: "• Cancellazione delle task completate: inaccettabile perché distrugge la tracciabilità WBS.",
      visuals: "Colonna verde con task spuntate e colonna rossa per eventuali intoppi.",
      ideas: "Esportazione report di fine sprint in PDF o Markdown."
    }
  },
  {
    id: "o777-dash-styles",
    projectId: "orbit-777-master-project",
    parentId: "o777-dash-root",
    wbsCode: "2.3",
    title: "Lab Selettore 6 Stili Visivi Bento",
    description: "Laboratorio interattivo a tutta altezza per testare i 6 stili di dashboard Bento direttamente nell'applicazione.",
    priority: "Alta",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 UI Team",
    notes: "Tutti i 6 stili occupano il 100% dell'altezza dello schermo con 0px di spazio vuoto.",
    checklist: [
      { id: "chk-sty-1", text: "Barra selettore con pill dei 6 stili (Cyan, Crimson, Wrapped, Teal, Lime, Cosmic)", done: true },
      { id: "chk-sty-2", text: "Template Bento ricchi con grafici, card e metriche per ogni stile", done: true },
      { id: "chk-sty-3", text: "Occupazione al 100% dell'altezza dello schermo verificata con browser subagent", done: true }
    ],
    formApproved: true,
    formResourceIds: ["orbit:builtin:personal-design-11", "orbit:builtin:personal-design-10", "orbit:builtin:personal-design-6"],
    formContent: {
      purpose: "Permettere all'utente di scegliere la propria estetica di cockpit preferita confrontando 6 stili professionali vivi.",
      features: "• Tema Ammiraglia: Cosmic × Atomic · Lime (sfondo cosmico profondo con riflessi viola/nebula, AI Nebula Orb rotante, accenti e pulsanti laser lime atomico #d4ff33).\n• Stile 1 Cyan Neon (Cyber Dark con accenti ciano e grafici a barre).\n• Stile 2 Crimson 200M Recap (Stile Raycast con sfumature rosso rubino).\n• Stile 3 macOS Wrapped (Card con bordi finestra stile macOS e avatar 3D).\n• Stile 4 Teal Coder (Stile tecnico scuro con accenti verde petrolio e grafici ad onda).\n• Stile 5 Lime Agency (Alto impatto con pulsanti verde lime e metriche di crescita).\n• Stile 6 Cosmic Violet (Globo centrale al neon viola con statistiche PromptPal).",
      procedure: "1. Integrare il selettore di stili all'interno di OverviewCardsView.tsx.\n2. Implementare i 6 renderer Bento con dati e grafici dedicati.\n3. Calibrare i container CSS per garantire 100% viewport fill senza bande nere in fondo.",
      dontForget: "• Tutte le 6 viste devono occupare l'intera altezza senza spazi vuoti.",
      resources: "BentoGrids Inspiration, Raycast Wrapped 2022/2023, Dribbble Dark UI trends.",
      alternatives: "• Un solo stile fisso: meno versatile rispetto a un lab interattivo a 6 varianti.",
      visuals: "Preview dei 6 stili affiancati con screenshot verificati via subagent browser.",
      ideas: "Consentire all'utente di salvare il proprio stile Bento preferito come default della dashboard."
    }
  },
  {
    id: "o777-dash-s12",
    projectId: "orbit-777-master-project",
    parentId: "o777-dash-styles",
    wbsCode: "2.3.1",
    title: "Stile 1 Cyan Neon & Stile 2 Crimson 200M Recap",
    description: "Implementazione dello stile Cyber Dark con accenti Cyan e dello stile Crimson Glass con metriche commemorative.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 UI Team",
    notes: "Ispirato direttamente alle immagini di riferimento dell'utente.",
    checklist: [
      { id: "chk-s12-1", text: "Stile 1: grafico a barre cyan + grafico ad onda con punto luce", done: true },
      { id: "chk-s12-2", text: "Stile 2: card 200 million actions con contorno rosso rubino e badge 99.9%", done: true }
    ],
    formApproved: true,
    formResourceIds: ["orbit:builtin:personal-design-10"],
    formContent: {
      purpose: "Rendere omaggio all'estetica Raycast Dark e Raycast Recap per cruscotti ad alto valore simbolico.",
      features: "• Grafici ad onda generati in SVG inline.\n• Effetto vetro fumé con saturazione e blur controllati.\n• Indicatori numerici ad alta densità.",
      procedure: "1. Creare i layout Bento per Stile 1 e Stile 2.\n2. Applicare le palette ciano (#38BDF8) e rubino (#F43F5E).\n3. Verificare leggibilità dei numeri grandi.",
      dontForget: "• Mantenere i contrasti sui testi di supporto sopra 4.5:1.",
      resources: "Raycast Wrapped UI references.",
      alternatives: "• Grafici basati su canvas: scartati in favore di SVG per nitidezza Retina assoluta.",
      visuals: "Screenshot del bento rosso rubino con pill '19 Releases' e '200 million actions'.",
      ideas: "Aggiungere tooltip interattivo sui punti del grafico ad onda."
    }
  },
  {
    id: "o777-dash-s34",
    projectId: "orbit-777-master-project",
    parentId: "o777-dash-styles",
    wbsCode: "2.3.2",
    title: "Stile 3 macOS Wrapped & Stile 4 Teal Coder",
    description: "Layout con finestre stile macOS e layout tecnico ad alta densità con accenti verde petrolio e grafici a linee.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 UI Team",
    notes: "Stile pulito per sviluppatori e power user.",
    checklist: [
      { id: "chk-s34-1", text: "Stile 3: card fluttuanti con controlli finestra macOS e avatar 3D astronauta", done: true },
      { id: "chk-s34-2", text: "Stile 4: card tecniche con metriche di deploy, latenza e grafici teal", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Fornire un cruscotto dall'aspetto nativo macOS o di pura dashboard per ingegneri del software.",
      features: "• Finestre con i 3 cerchietti semaforo tipici di macOS (rosso, giallo, verde).\n• Grafici lineari con griglia millimetrata a sfondo teal.\n• Indicatori di codice ed estensioni pubblicate.",
      procedure: "1. Costruire i container card con header stile finestra macOS.\n2. Integrare gli accenti petrolio e blu zaffiro.\n3. Testare il ridimensionamento responsivo.",
      dontForget: "• Non eccedere con le ombre esterne per non appesantire la GPU.",
      resources: "macOS Human Interface Guidelines.",
      alternatives: "• Finestre classiche piatte: meno accattivanti.",
      visuals: "Card stile macOS con astronauta 3D illuminato e statistiche di utilizzo app.",
      ideas: "Possibilità di trascinare le card all'interno della griglia."
    }
  },
  {
    id: "o777-dash-s56",
    projectId: "orbit-777-master-project",
    parentId: "o777-dash-styles",
    wbsCode: "2.3.3",
    title: "Stile 5 Lime Agency & Stile 6 Cosmic Violet",
    description: "Design ad alto impatto con bottoni Electric Lime e stile futuristico Cosmic Violet con globo centrale e token viola.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 UI Team",
    notes: "Stili ultra-moderni per agenzie creative e progetti AI-native.",
    checklist: [
      { id: "chk-s56-1", text: "Stile 5: bottoni arrotondati verde lime, grafici di crescita e avatar team", done: true },
      { id: "chk-s56-2", text: "Stile 6: globo cosmico centrale con bagliore viola e statistiche PromptPal", done: true }
    ],
    formApproved: true,
    formResourceIds: ["orbit:builtin:personal-design-6"],
    formContent: {
      purpose: "Rappresentare progetti digitali d'avanguardia con un'estetica ispirata ai migliori template bento del web.",
      features: "• Stile Lime con contrasto nero profondo e accento fluorescente (#D4FF33).\n• Stile Cosmic con gradiente radiale viola intenso (#8B5CF6 / #7C3AED) e card orbe centrale.\n• Statistiche 25M created prompts e badge 12K happy users.",
      procedure: "1. Costruire il layout con card centrale di primo piano per il globo cosmico.\n2. Applicare le pill circolari Lime con pallini di stato.\n3. Verificare contrasto e brillantezza su monitor OLED.",
      dontForget: "• I testi su sfondo verde lime devono essere rigorosamente neri (#000000) per rispettare il contrasto AAA.",
      resources: "BentoGrids Free Templates, PromptPal references.",
      alternatives: "• Layout convenzionale a singola colonna: piatto e privo di dinamismo visivo.",
      visuals: "Screenshot del globo viola centrale circondato da card sagomate con micro-badge.",
      ideas: "Aggiungere animazione rotante lenta al globo cosmico tramite CSS transform."
    }
  },

  // =========================================================================
  // 3 · PROJECTS WORKBENCH & STUDIO RAMI
  // =========================================================================
  {
    id: "o777-proj-root",
    projectId: "orbit-777-master-project",
    parentId: null,
    wbsCode: "3",
    title: "PROJECTS WORKBENCH & STUDIO RAMI",
    description: "Ambiente di lavoro principale per la progettazione e l'esecuzione di ORBIT 777: Panoramica, Form Progetto, Task WBS, Note, Canvas e Dati.",
    priority: "Critica",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 Lead Architect",
    notes: "Il cuore operativo di ORBIT 777: qui si progetta e si costruisce il sito stesso seguendo il metodo 4-Step FORM.",
    checklist: [
      { id: "chk-proj-1", text: "6 tab operative integrate: Panoramica, Form Progetto, Tasks, Note, Canvas Spaziale, Dati", done: true },
      { id: "chk-proj-2", text: "Studio Rami con albero cartelle colorate per profondità e scheda calma a 8 sezioni", done: true },
      { id: "chk-proj-3", text: "Ecosistema radiale del progetto e bridge ChatGPT Plus handoff", done: true }
    ],
    formApproved: true,
    formResourceIds: ["orbit:builtin:coss-primitives", "orbit:builtin:lucide-icons"],
    formContent: {
      purpose: "Rappresentare, documentare e governare la struttura completa del software ORBIT 777 attraverso una suite di viste specializzate.",
      features: "• Tab 1: Panoramica con statistiche, Ecosistema del Progetto radiale e bridge ChatGPT Plus.\n• Tab 2: Form Progetto con albero Mappa del Progetto e schede calm reading.\n• Tab 3: WBS Matrix con 24 task foglia operative e griglia densa a 8px.\n• Tab 4: Note & Bozza buffer con promozione a Form.\n• Tab 5: Canvas Spaziale multi-finestra con albero organico 2D/3D.\n• Tab 6: Memoria · Dati · Servizi per schemi JSON, database e connettori.",
      procedure: "1. Sviluppare il workbench ProjectsWorkspaceView.tsx con selettore a 6 tab.\n2. Integrare StudioRamiFormView.tsx per il Form Progetto.\n3. Connettere i dati di ORBIT 777 garantendo sincronizzazione bidirezionale tra rami, note e task.",
      dontForget: "• Mantenere la netta separazione tra il progetto ORBIT 777 e il template generico PROVA.",
      resources: "ProjectsWorkspaceView source, StudioRamiFormView source, ORBIT FORM handbook.",
      alternatives: "• Un'unica vista monolitica a scorrimento verticale: impraticabile per progetti software complessi.",
      visuals: "Barra delle 6 tab in cima al workbench con tab attiva evidenziata in Atomic Lime.",
      ideas: "Aggiungere esportazione dell'intero progetto in un singolo file PDF strutturato."
    }
  },
  {
    id: "o777-proj-panoramica",
    projectId: "orbit-777-master-project",
    parentId: "o777-proj-root",
    wbsCode: "3.1",
    title: "Panoramica & Ecosistema del Progetto",
    description: "Schermata di sintesi del progetto ORBIT 777 con diagramma radiale dell'ecosistema, metriche e note in bozza.",
    priority: "Alta",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 Product Lead",
    notes: "Fornisce una sintesi esecutiva perfetta dell'ecosistema di ORBIT 777.",
    checklist: [
      { id: "chk-pan-1", text: "Diagramma radiale Ecosistema del Progetto con 6 macro-aree", done: true },
      { id: "chk-pan-2", text: "Barra note in bozza sincronizzata e pulsante ChatGPT Plus Handoff", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Visualizzare la visione strategica e l'architettura dei collegamenti di ORBIT 777 in un unico colpo d'occhio.",
      features: "• Diagramma Ecosistema con nodo centrale ORBIT 777 e 6 raggi.\n• Sezione statistiche con contatori task WBS, risorse collegate e note.\n• Bridge ChatGPT Plus per esportazione istantanea del prompt di sincronizzazione.",
      procedure: "1. Creare la schermata Panoramica dentro ProjectsWorkspaceView.tsx.\n2. Renderizzare il componente Ecosistema del Progetto con nodi e connettori SVG.\n3. Aggiungere la barra per ChatGPT Plus con modal di visualizzazione prompt.",
      dontForget: "• Aggiornare i numeri delle metriche in tempo reale al variare dei rami.",
      resources: "Architecture visualization patterns, System thinking diagrams.",
      alternatives: "• Grafico a torta delle ore lavorate: meno utile dell'ecosistema delle componenti di sistema.",
      visuals: "Diagramma radiale nero e oro con le 6 bolle architetturali connesse da raggi luminosi.",
      ideas: "Rendere cliccabili i raggi dell'ecosistema per filtrare i rami WBS corrispondenti."
    }
  },
  {
    id: "o777-proj-ecosystem",
    projectId: "orbit-777-master-project",
    parentId: "o777-proj-panoramica",
    wbsCode: "3.1.1",
    title: "Diagramma Radiale Ecosistema (AI, Web, Risorse, DB, API, MCP)",
    description: "Mappa delle connessioni architetturali del sito: AI Agents, Website, Resource Hub, Postgres DB, API esterne e MCP Tools.",
    priority: "Alta",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 Lead Architect",
    notes: "Riproduce fedelmente la mappa concettuale dell'ecosistema ORBIT 777.",
    checklist: [
      { id: "chk-eco-1", text: "6 nodi satellitari definiti con icone e sottotitoli specifici", done: true },
      { id: "chk-eco-2", text: "Linee di connessione SVG con effetto glow e bagliore Atomic Lime / Cosmic Violet", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Chiarire i 6 pilastri fondamentali su cui poggia l'intera architettura tecnica di ORBIT 777.",
      features: "• Nodo 1: AI Agents (Wizard / Guardian).\n• Nodo 2: Website (Web App + Mobile).\n• Nodo 3: Risorse (Resource Hub con 496+ asset).\n• Nodo 4: Database (Postgres & JSON Schema).\n• Nodo 5: API & Integrazioni (Banking, Export, Webhooks).\n• Nodo 6: MCP & Strumenti (Zapier, Jina, GitHub, Filesystem).",
      procedure: "1. Disegnare la topologia dei nodi in SVG.\n2. Posizionare le card dei nodi con CSS absolute/flex.\n3. Applicare micro-animazioni di respiro visivo al nodo centrale.",
      dontForget: "• Mantenere le etichette leggibili anche su schermi con risoluzione standard.",
      resources: "Mermaid / SVG graph standards.",
      alternatives: "• Diagramma statico PNG: scartato per garantire reattività e interattività con il DOM.",
      visuals: "Card 'Ecosistema del progetto' con logo centrale a 3 strati e raggi direzionali verso i 6 satelliti.",
      ideas: "Aggiungere tooltip sullo stato di connessione reale di ciascun satellite."
    }
  },
  {
    id: "o777-proj-handoff",
    projectId: "orbit-777-master-project",
    parentId: "o777-proj-panoramica",
    wbsCode: "3.1.2",
    title: "Note in Bozza & Bridge ChatGPT Plus Handoff",
    description: "Barra operativa per sincronizzare note rapide con un click e generare handoff strutturati per ChatGPT Plus.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 AI Engineer",
    notes: "Permette di passare il contesto esatto del progetto ad altri LLM in meno di 2 secondi.",
    checklist: [
      { id: "chk-hand-1", text: "Generazione automatica testo di handoff con stato rami e regole Obsidian 15px", done: true },
      { id: "chk-hand-2", text: "Pulsante 'Copia per Nuova AI' con feedback di copia negli appunti", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Risolvere il problema della perdita di contesto quando si lavora in sinergia con ChatGPT Plus o altri assistenti esterni.",
      features: "• Barra con stato di connessione ('ChatGPT Plus · Bridge Connesso').\n• Contatore note in bozza pronte per la promozione a scheda.\n• Modale con prompt di handoff generato dinamicamente con WBS e decisioni architetturali.",
      procedure: "1. Creare generatore di prompt in TypeScript che serializza lo stato del progetto.\n2. Collegare il bottone 'Copia per Nuova AI' alla Clipboard API del browser.\n3. Mostrare toast di conferma 'Prompt copiato con successo'.",
      dontForget: "• Non includere chiavi API o informazioni confidenziali nel testo di handoff.",
      resources: "Prompt engineering best practices, Clipboard API MDN.",
      alternatives: "• Copia manuale di file di testo: incline a errori e dimenticanze di requisiti critici.",
      visuals: "Barra nera sottile con logo ChatGPT colorato, pulsante '+ Nuova Task' verde lime e 'Copia per Nuova AI'.",
      ideas: "Aggiungere integrazione diretta via webhook API oltre al copia-incolla."
    }
  },
  {
    id: "o777-proj-form",
    projectId: "orbit-777-master-project",
    parentId: "o777-proj-root",
    wbsCode: "3.2",
    title: "Form Progetto & Metodo 4-Step FORM",
    description: "Modulo interattivo di compilazione e documentazione delle cartelle secondo il metodo ORBIT › FORM.",
    priority: "Critica",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 Lead Architect",
    notes: "La vera enciclopedia tecnica del sito: ogni cartella contiene istruzioni, alternative e codice.",
    checklist: [
      { id: "chk-form-1", text: "Albero cartelle colorate per livello (L1 Oro, L2 Ramo, L3 Smeraldo, L4+ Foglia)", done: true },
      { id: "chk-form-2", text: "Scheda calm reading a 8 sezioni con tab orizzontali", done: true },
      { id: "chk-form-3", text: "Contatore copertura guida al 100% per il progetto ORBIT 777", done: true }
    ],
    formApproved: true,
    formResourceIds: ["orbit:builtin:coss-primitives"],
    formContent: {
      purpose: "Fornire la documentazione tecnica viva e interattiva di ogni singola componente di ORBIT 777 prima e durante lo sviluppo.",
      features: "• Metodo 4-Step: 1. Struttura, 2. Risorse, 3. Automazioni, 4. Verifiche.\n• 8 sezioni di scheda: A cosa serve, Funzionalità principali, Come farlo step-by-step, Risorse e collegamenti, Alternative, Riferimenti visivi, Note e idee.\n• Traccia guida attiva e precaricata su tutti i nodi.",
      procedure: "1. Integrare StudioRamiFormView.tsx come vista predefinita del Form Progetto.\n2. Connettere il salvataggio dei campi di testo nel sandbox overlay.\n3. Verificare che ogni cartella dell'albero mostri i contenuti corrispondenti alla parte reale del sito.",
      dontForget: "• Mai mostrare rami generici di esempio (tipo PROVA) quando si visualizza il progetto ORBIT 777.",
      resources: "StudioRamiFormView component, orbitCatalog metadata.",
      alternatives: "• Documentazione statica su file markdown esterni (es. README.md): scollegata dall'applicazione e ignorata dal team.",
      visuals: "Pannello split-screen con albero cartelle a sinistra e scheda 8 sezioni su sfondo scuro calmo a destra.",
      ideas: "Aggiungere generazione automatica di schede tramite AI Wizard per nuovi rami creati dall'utente."
    }
  },
  {
    id: "o777-proj-tree",
    projectId: "orbit-777-master-project",
    parentId: "o777-proj-form",
    wbsCode: "3.2.1",
    title: "Mappa del Form Progetto & Cartelle Colorate per Livello",
    description: "Albero di navigazione con colori distinti per profondità: L1 Oro, L2 Fucsia/Ramo, L3 Smeraldo, L4+ Foglia con indicatori ✓/◐/○.",
    priority: "Alta",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 UI Team",
    notes: "Gerarchia visiva chiarissima con codici WBS e colori dedicati.",
    checklist: [
      { id: "chk-ptree-1", text: "Colori per profondità: L1 Oro (#FACC15), L2 Fucsia (#D946EF), L3 Smeraldo (#22C55E), L4+ Foglia (#F43F5E)", done: true },
      { id: "chk-ptree-2", text: "Indicatori di stato ricorsivi ✓ completato, ◐ in corso, ○ da iniziare su ogni cartella", done: true },
      { id: "chk-ptree-3", text: "Filtro di ricerca in tempo reale per titolo e WBS", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Consentire la navigazione gerarchica istantanea tra i rami e le cartelle di ORBIT 777 con chiara identificazione visiva della profondità.",
      features: "• Cartelle espandibili e comprimibili con chevron SVG.\n• Icone cartella colorate e bordate con tinta di livello.\n• Simbolo di completamento Atomic Lime ✓ su cartelle con 100% di completamento.",
      procedure: "1. Implementare funzione getFolderColorByDepth(depth, hasChildren).\n2. Creare renderTreeNodes ricorsivo con indentazione paddingLeft calcolata.\n3. Gestire lo stato di selezione della cartella attiva.",
      dontForget: "• L'albero deve mostrare i nodi reali di ORBIT 777 (1 Core, 2 Dashboard, 3 Projects, 4 Hub, 5 AI, 6 Test).",
      resources: "Hierarchical Tree UI patterns, Lucide folder icons.",
      alternatives: "• Elenco lineare piatto: perde completamente la nozione di gerarchia WBS e raggruppamento logico.",
      visuals: "Albero 'Mappa del Form Progetto' con cartelle dorate L1 e sottocartelle fucsia L2.",
      ideas: "Aggiungere drag-and-drop per spostare rami o riorganizzare la gerarchia."
    }
  },
  {
    id: "o777-proj-cards",
    projectId: "orbit-777-master-project",
    parentId: "o777-proj-form",
    wbsCode: "3.2.2",
    title: "Scheda 8 Sezioni (A cosa serve, Step, Risorse, Alternative, Note)",
    description: "Superficie di lettura calma con tab informativi, procedura step-by-step, alternative pro/contro e note operative.",
    priority: "Alta",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 Lead Architect",
    notes: "Layout da calm reading che non affatica la vista.",
    checklist: [
      { id: "chk-pcards-1", text: "Tab Informazioni, Come farlo, Risorse, Riferimenti visivi, Alternative, Note e idee", done: true },
      { id: "chk-pcards-2", text: "Blocchi A cosa serve e Funzionalità principali con icone dedicate", done: true },
      { id: "chk-pcards-3", text: "Tabella comparativa Alternative con colonne Soluzione, Pro e Contro", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Raccogliere in un'unica scheda esauriente tutte le informazioni necessarie per realizzare o manutenere la cartella selezionata.",
      features: "• Breadcrumb di navigazione in cima con salto diretto ai nodi genitori.\n• Procedura numerata passo-passo (1..6) con cerchietti numerici.\n• Tabella delle alternative con pro e contro evidenziati con icone verdi e rosse.\n• Sezione risorse con chip cliccabili che aprono il Resource Hub.",
      procedure: "1. Organizzare i dati in sezioni FORM_SECTIONS_META.\n2. Applicare stili per i blocchi informativi con bordi sottili e sfondi scuri opachi.\n3. Connettere i pulsanti di modifica per consentire la personalizzazione dei testi.",
      dontForget: "• Evitare testi troncati: utilizzare line-height generoso e spaziatura rilassante.",
      resources: "Supabase calm design reference, Clean documentation layouts.",
      alternatives: "• Modulo con 20 campi di input tutti aperti contemporaneamente: genera ansia e disordine visivo.",
      visuals: "Scheda 'LOOK INTERFACCIA' con badge Guida, lista numerata verde e chip risorse collegati.",
      ideas: "Aggiungere pulsante per generare automaticamente il codice TypeScript della componente descritta."
    }
  },
  {
    id: "o777-proj-wbs",
    projectId: "orbit-777-master-project",
    parentId: "o777-proj-root",
    wbsCode: "3.3",
    title: "WBS Matrix & Task Foglia Operative",
    description: "Tabella densa a 8px delle 24 task operative finali per lo sviluppo di ORBIT 777 con spunta rapida e filtro To Do vs Done.",
    priority: "Alta",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 Engineering",
    notes: "Dedicata all'esecuzione rapida: ogni riga è un'azione concreta.",
    checklist: [
      { id: "chk-wbs-1", text: "Tabella densa con codice WBS, titolo, priorità, status e spunta diretta", done: true },
      { id: "chk-wbs-2", text: "Filtro immediato To Do vs Done per focalizzarsi sui task aperti", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Fornire una vista esecutiva focalizzata esclusivamente sulle task foglia da completare nel codice.",
      features: "• Griglia compatta ad altissima densità informativa (8px).\n• Spunta rapida che aggiorna contemporaneamente percentuale, WBS e dashboard.\n• Pannello laterale di dettaglio task per vedere checklist e note.",
      procedure: "1. Estrarre le foglie dell'albero dei task di ORBIT 777.\n2. Renderizzare la tabella WBS Matrix.\n3. Collegare l'handler di toggle task per salvare il progresso.",
      dontForget: "• Solo le task foglia (senza figli) devono essere spuntabili direttamente.",
      resources: "WBS Matrix execution standards.",
      alternatives: "• Lista non strutturata: perde l'associazione con il ramo del Form Progetto.",
      visuals: "Tabella compatta con righe scure alternate e spunte verdi luminescenti.",
      ideas: "Aggiungere scorciatoia da tastiera (spazio) per spuntare la task evidenziata."
    }
  },
  {
    id: "o777-proj-notes",
    projectId: "orbit-777-master-project",
    parentId: "o777-proj-root",
    wbsCode: "3.4",
    title: "Note & Bozza Buffer con Promozione a Form",
    description: "Buffer di cattura rapida per decisioni architetturali, frammenti di codice e idee con promozione 1-click a scheda Form Progetto.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 Product Lead",
    notes: "Nessuna idea persa: cattura immediata e promozione strutturata.",
    checklist: [
      { id: "chk-pnotes-1", text: "Area di quick capture con supporto tag (#Architettura, #UI, #Bug)", done: true },
      { id: "chk-pnotes-2", text: "Pulsante 'Conferma al Form' per promuovere la bozza a documentazione ufficiale", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Raccogliere appunti e decisioni al volo durante la codifica prima di formalizzarle nelle schede del Form Progetto.",
      features: "• Elenco note divise tra Bozze e Decisioni confermate.\n• Filtro per tag tematici.\n• Trasferimento automatico del testo all'interno della sezione Note e idee del ramo target.",
      procedure: "1. Creare la tab Note dentro ProjectsWorkspaceView.tsx.\n2. Connettere il salvataggio in extraNotesByProject.\n3. Implementare il flusso di promozione nota.",
      dontForget: "• Mantenere data e ora di creazione per ogni appunto.",
      resources: "Zettelkasten method, Quick capture note-taking patterns.",
      alternatives: "• Blocco note esterno: scollegato dal codice e dispersivo.",
      visuals: "Elenco card di note con badge verde 'Decisione' e pulsante di promozione.",
      ideas: "Integrazione con trascrizione vocale per catturare note parlando."
    }
  },
  {
    id: "o777-proj-canvas",
    projectId: "orbit-777-master-project",
    parentId: "o777-proj-root",
    wbsCode: "3.5",
    title: "Canvas Spaziale Multi-Finestra 2D/3D",
    description: "Ambiente di navigazione nodale infinita con finestre fluttuanti in vetro satinato, curve Bézier SVG e zoom interattivo.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 UI Team",
    notes: "L'innovazione spaziale di ORBIT 777: esplorazione organica dell'albero del progetto.",
    checklist: [
      { id: "chk-canv-1", text: "Canvas infinito con pan e zoom fluido", done: true },
      { id: "chk-canv-2", text: "Finestre fluttuanti in vetro satinato trascinabili", done: true },
      { id: "chk-canv-3", text: "Curve Bézier SVG che collegano i rami genitori ai figli", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Sperimentare una modalità di interazione spaziale avanzata per visualizzare la topologia di ORBIT 777 senza i limiti della vista a griglia.",
      features: "• Albero organico a rami curvi con gradiente luminescente.\n• Finestre fluttuanti: Project Dashboard, WBS Tasks, Task Overview con card visive.\n• Controlli di zoom (+ / - / reset) e minimappa di navigazione.",
      procedure: "1. Integrare SpatialCanvasView.tsx nella tab canvas-spaziale.\n2. Calcolare le posizioni dei nodi con algoritmo di layout ad albero radiale.\n3. Renderizzare le curve Bézier SVG tra i nodi interconnessi.",
      dontForget: "• Mantenere le prestazioni del canvas a 60fps evitando ricalcoli DOM pesanti durante il pan.",
      resources: "Canvas and SVG performance guides, D3-hierarchy layouts.",
      alternatives: "• Vista grafica 3D WebGL pesante: scartata per garantire reattività istantanea con standard SVG.",
      visuals: "Tela scura infinita con nodi blu e viola collegati da curve luminose e finestre fluttuanti in vetro.",
      ideas: "Aggiungere modalità VR/Spatial per visori come Apple Vision Pro."
    }
  },
  {
    id: "o777-proj-data",
    projectId: "orbit-777-master-project",
    parentId: "o777-proj-root",
    wbsCode: "3.6",
    title: "Memoria · Dati · Servizi",
    description: "Definizione degli schemi JSON di configurazione, connettori PostgreSQL e interfacce API di esportazione per ORBIT 777.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 Data Team",
    notes: "Solidità dei modelli dati e predisposizione a database relazionali.",
    checklist: [
      { id: "chk-data-1", text: "Validazione schema JSON per Project, Task e Resource", done: true },
      { id: "chk-data-2", text: "Visualizzatore tabelle PostgreSQL del backend", done: true },
      { id: "chk-data-3", text: "Connettori API per esportazione snapshot e webhook", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Garantire l'integrità strutturale dei dati, la persistenza e l'interoperabilità con sistemi esterni.",
      features: "• Definizione tipi TypeScript rigorosi (RealProject, RealTask, CatalogResource).\n• Mockup schema PostgreSQL per tabelle projects, tasks, resources, audit_log.\n• Sezione export con download snapshot in formato JSON o CSV.",
      procedure: "1. Sviluppare la tab memoria-dati-servizi dentro ProjectsWorkspaceView.tsx.\n2. Mostrare gli schemi e i connettori attivi.\n3. Fornire pulsanti di test connessione e validazione payload.",
      dontForget: "• Assicurarsi che i tipi TypeScript corrispondano esattamente ai vincoli del database.",
      resources: "JSON Schema specification, PostgreSQL schema best practices.",
      alternatives: "• Modelli dati non tipizzati: generano bug a catena e corruzione dello stato.",
      visuals: "Schede informative con codice SQL DDL formattato e indicatori di stato API verdi.",
      ideas: "Aggiungere migrazioni automatiche dello schema con Prisma o Drizzle ORM."
    }
  },

  // =========================================================================
  // 4 · RESOURCE HUB & ASK SOURCE DRAWER
  // =========================================================================
  {
    id: "o777-hub-root",
    projectId: "orbit-777-master-project",
    parentId: null,
    wbsCode: "4",
    title: "RESOURCE HUB & ASK SOURCE DRAWER",
    description: "Catalogo centrale della conoscenza e cassetto contestuale Ask Source per agganciare documentazione e tool al codice.",
    priority: "Alta",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 Knowledge Lead",
    notes: "Oltre 496 risorse indicizzate: documentazione, template, siti di riferimento e skill.",
    checklist: [
      { id: "chk-hub-1", text: "Catalogo unificato con oltre 496 risorse indicizzate per categoria", done: true },
      { id: "chk-hub-2", text: "Ask Source Drawer laterale per collegamento contestuale rapido alle task", done: true }
    ],
    formApproved: true,
    formResourceIds: ["orbit:builtin:personal-design-11"],
    formContent: {
      purpose: "Fornire a programmatori e agenti AI una libreria completa di componenti UI, linee guida e strumenti per non dover reinventare la ruota.",
      features: "• Catalogo completo suddiviso in 6 categorie: UI Libraries, Design Systems, Best Websites, MCP Tools, Skills, Prompts.\n• Drawer laterale richiamabile con un click da qualsiasi scheda di task.\n• Ricerca semantica rapida con evidenziazione risultati.",
      procedure: "1. Integrare il catalogo orbitCatalog.ts con le collezioni reali.\n2. Sviluppare il cassetto AskSourceDrawer.tsx.\n3. Collegare l'azione di toggle risorsa per memorizzare i link nel formResourceIds della task.",
      dontForget: "• Non duplicare le risorse e mantenere URL validi.",
      resources: "Tailwind UI, Shadcn, Magic UI, Lucide Icons, BentoGrids.",
      alternatives: "• Ricerca manuale su Google ogni volta: fa perdere ore di lavoro e disperde la concentrazione.",
      visuals: "Cassetto laterale destro con elenco risorse suddiviso per tag e pulsante 'Collega alla task'.",
      ideas: "Integrazione con web scraper per importare automaticamente nuovi screenshot dal web."
    }
  },
  {
    id: "o777-hub-catalog",
    projectId: "orbit-777-master-project",
    parentId: "o777-hub-root",
    wbsCode: "4.1",
    title: "Catalogo Unificato della Conoscenza (496+ Risorse)",
    description: "Repository indicizzato di librerie UI, design system, template, best websites e documentazione ufficiale.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 Knowledge Lead",
    notes: "Ricchezza enciclopedica di riferimenti.",
    checklist: [
      { id: "chk-cat-1", text: "496+ voci unificate con metadati, tag, URL e descrizioni", done: true },
      { id: "chk-cat-2", text: "Filtri rapidi per categoria e badge cromatici", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Raccogliere in un'unica banca dati tutte le librerie e gli esempi utilizzati per creare ORBIT 777.",
      features: "• Schede risorsa con titolo, descrizione, categoria e link esterno.\n• Badge visivi distinti per tipo di risorsa.\n• Modalità preview per visualizzare screenshot direttamente nell'app.",
      procedure: "1. Popolare la lista CATALOG_RESOURCES in orbitCatalog.ts.\n2. Creare la vista Resource Hub in GlobalSidebarViews.tsx.\n3. Aggiungere la barra di ricerca rapida.",
      dontForget: "• Verificare periodicamente che i link esterni non siano rotti.",
      resources: "Digital asset management best practices.",
      alternatives: "• File di bookmark del browser: inaccessibile per gli agenti AI.",
      visuals: "Griglia a schede scure con icone colorate e badge di categoria.",
      ideas: "Aggiungere sistema di voto (stelle) per le risorse più utilizzate."
    }
  },
  {
    id: "o777-hub-drawer",
    projectId: "orbit-777-master-project",
    parentId: "o777-hub-root",
    wbsCode: "4.2",
    title: "Ask Source Split Drawer Contestuale",
    description: "Cassetto laterale a comparsa che suggerisce e collega automaticamente risorse e skill alla cartella o task selezionata.",
    priority: "Alta",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 UI Team",
    notes: "Integrazione contestuale eccezionale.",
    checklist: [
      { id: "chk-draw-1", text: "Apertura animata dal bordo destro senza disancorare il contesto", done: true },
      { id: "chk-draw-2", text: "Suggerimenti automatici basati sul codice WBS e parole chiave del titolo", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Permettere l'associazione istantanea tra una task operativa e le risorse tecniche necessarie per svolgerla.",
      features: "• Algoritmo di matching suggestResourcesForQuery basato su WBS e parole chiave.\n• Visualizzazione risorse già collegate con spunta verde.\n• Possibilità di aggiungere nuove risorse personalizzate al volo.",
      procedure: "1. Integrare il componente AskSourceDrawer in App.tsx.\n2. Implementare la logica di filtering per la task selezionata.\n3. Gestire apertura e chiusura con transizione CSS a 300ms.",
      dontForget: "• Chiudere il drawer con tasto Esc o click esterno sull'overlay trasparente.",
      resources: "Drawer component UX patterns, Tailwind transition classes.",
      alternatives: "• Modale centrale a pieno schermo: copre la scheda di lettura e distrae l'utente.",
      visuals: "Pannello laterale a scorrimento con lista di suggerimenti ordinati per rilevanza.",
      ideas: "Supporto drag-and-drop per trascinare la risorsa direttamente sulla scheda della task."
    }
  },

  // =========================================================================
  // 5 · AI AGENTS, MCP & INTEGRAZIONI ESTERNE
  // =========================================================================
  {
    id: "o777-ai-root",
    projectId: "orbit-777-master-project",
    parentId: null,
    wbsCode: "5",
    title: "AI AGENTS, MCP & INTEGRAZIONI ESTERNE",
    description: "Sottosistema di automazione intelligente con AI Wizard, AI Guardian e suite di protocolli MCP per lo sviluppo di ORBIT 777.",
    priority: "Alta",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 AI Lead",
    notes: "Integrazione profonda con agenti intelligenti e Model Context Protocol.",
    checklist: [
      { id: "chk-ai-1", text: "AI Wizard per decomposizione automatica requisiti in rami WBS", done: true },
      { id: "chk-ai-2", text: "AI Guardian per audit integrità e controllo conformità del codice", done: true },
      { id: "chk-ai-3", text: "MCP Hub con suite connettori attivi (Postgres, GitHub, Jina, Zapier)", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Potenziare le capacità di sviluppo umano attraverso agenti AI autonomi capaci di generare rami, verificare il codice e dialogare con strumenti esterni via MCP.",
      features: "• AI Wizard: generatore di alberi WBS strutturati e schede Form complete partendo da un obiettivo informale.\n• AI Guardian: sistema di audit continuo su codice, tipi TypeScript e conformità al design system.\n• MCP Hub: pannello di controllo dei server Model Context Protocol connessi.",
      procedure: "1. Creare le viste dedicate in GlobalSidebarViews.tsx per AI Wizard, AI Guardian e MCP Hub.\n2. Connettere i protocolli di comunicazione con i bridge AI.\n3. Verificare la validità degli endpoint MCP.",
      dontForget: "• L'AI deve sempre rispettare la regola Obsidian 15px e la struttura 4-Step FORM.",
      resources: "Model Context Protocol specification, Anthropic MCP SDK, Google Gemini Docs.",
      alternatives: "• Script bash artigianali: fragili e privi di comprensione semantica del contesto applicativo.",
      visuals: "Pannello AI Wizard con campo prompt 'Descrivi il nuovo ramo' e visualizzazione anteprima WBS generata.",
      ideas: "Aggiungere esecuzione in background di subagent autonomi per la stesura del codice delle task."
    }
  },
  {
    id: "o777-ai-wizard",
    projectId: "orbit-777-master-project",
    parentId: "o777-ai-root",
    wbsCode: "5.1",
    title: "AI Wizard (Generatore Task & Rami)",
    description: "Motore di intelligenza artificiale per decomporre requisiti ad alto livello in rami WBS con schede Form precompilate.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 AI Engineer",
    notes: "Generazione istantanea di architetture coerenti.",
    checklist: [
      { id: "chk-wiz-1", text: "Prompt strutturato con schema JSON rigoroso per la risposta", done: true },
      { id: "chk-wiz-2", text: "Integrazione con il TaskBranchBuilderModal per creazione guidata", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Accelerare la fase di analisi e progettazione trasformando idee informali in architetture software ordinate.",
      features: "• Decomposizione in 3-5 sotto-rami logici per ogni macro-obiettivo.\n• Compilazione automatica di Purpose, Features e Step per ogni nuovo nodo.\n• Anteprima interattiva prima del salvataggio nel progetto.",
      procedure: "1. Integrare il modale TaskBranchBuilderModal.tsx.\n2. Scrivere la logica di generazione assistita.\n3. Salvare i nodi generati direttamente nell'albero WBS attivo.",
      dontForget: "• Verificare che i codici WBS generati non collidano con quelli esistenti.",
      resources: "Few-shot prompting for hierarchical decomposition.",
      alternatives: "• Creazione manuale nodo per nodo: lenta e noiosa per grandi funzionalità.",
      visuals: "Modale a 4 step con barra di avanzamento e pulsante 'Genera con AI Wizard'.",
      ideas: "Permettere la modifica in anteprima delle task generate prima della conferma."
    }
  },
  {
    id: "o777-ai-guardian",
    projectId: "orbit-777-master-project",
    parentId: "o777-ai-root",
    wbsCode: "5.2",
    title: "AI Guardian (Audit & Integrità del Sistema)",
    description: "Agente di sicurezza e controllo qualità per verificare la coerenza dei rami, la salute dei file e la conformità al design system.",
    priority: "Alta",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 QA Lead",
    notes: "Garantisce zero regressioni e conformità alle linee guida.",
    checklist: [
      { id: "chk-guard-1", text: "Scansione nodi orfani o con codici WBS non validi", done: true },
      { id: "chk-guard-2", text: "Verifica rispetto dei font 15px e assenza di regole CSS proibite", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Mantenere pulito e privo di errori l'intero sistema operativo prevenendo il degrado del codice nel tempo.",
      features: "• Report di audit con badge di stato verde/giallo/rosso.\n• Identificazione automatica di task senza descrizione o checklist.\n• Controllo integrità riferimenti risorse nel catalogo.",
      procedure: "1. Sviluppare algoritmo di validazione albero WBS in TypeScript.\n2. Mostrare i risultati nella sezione AI Guardian della sidebar.\n3. Offrire pulsante 'Risolvi automaticamente anomalie'.",
      dontForget: "• Segnalare immediatamente eventuali discrepanze nei dati.",
      resources: "Static analysis and architectural linter rules.",
      alternatives: "• Nessun controllo automatico: accumulo rapido di debito tecnico e incoerenze.",
      visuals: "Cruscotto di sicurezza con lista di controlli passati e badge 'Sistema 100% Sano'.",
      ideas: "Inviare alert visivi nel rail se viene rilevata una violazione critica del design system."
    }
  },
  {
    id: "o777-ai-mcp",
    projectId: "orbit-777-master-project",
    parentId: "o777-ai-root",
    wbsCode: "5.3",
    title: "MCP Hub & Suite Strumenti (Postgres, GitHub, Jina, Zapier)",
    description: "Configurazione e monitoraggio dei server Model Context Protocol per estendere le capacità operative dell'assistente.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 Integrations Lead",
    notes: "Protocollo unificato per connettere qualsiasi strumento esterno.",
    checklist: [
      { id: "chk-mcp-1", text: "Server Postgres MCP per interrogazione database", done: true },
      { id: "chk-mcp-2", text: "Server GitHub MCP per automazione issue e pull request", done: true },
      { id: "chk-mcp-3", text: "Server Jina Reader per estrazione pulita di contenuti web", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Fornire un ponte standardizzato tra ORBIT 777 e il vasto ecosistema di tool esterni supportati da Model Context Protocol.",
      features: "• Monitor stato server MCP (Connesso / Disconnesso / Errore).\n• Elenco strumenti disponibili con parametri e descrizioni.\n• Log delle chiamate effettuate con tempi di risposta.",
      procedure: "1. Integrare il pannello MCP Hub in GlobalSidebarViews.tsx.\n2. Mappare gli endpoint dei server locali e remoti.\n3. Testare le chiamate di prova tramite l'interfaccia.",
      dontForget: "• Proteggere i token di autenticazione e non salvarli in chiaro nel frontend.",
      resources: "Model Context Protocol Documentation, GitHub MCP server repository.",
      alternatives: "• API REST custom separate per ogni tool: costi di manutenzione 10 volte superiori.",
      visuals: "Griglia delle card dei server MCP con pallini di stato verdi pulsanti.",
      ideas: "Aggiungere installatore 1-click di nuovi server MCP dal Marketplace."
    }
  },

  // =========================================================================
  // 6 · TEST, COLLAUDO & OTTIMIZZAZIONE
  // =========================================================================
  {
    id: "o777-test-root",
    projectId: "orbit-777-master-project",
    parentId: null,
    wbsCode: "6",
    title: "TEST, COLLAUDO & OTTIMIZZAZIONE",
    description: "Suite di collaudo, verifica visiva e controllo delle prestazioni per garantire zero errori e conformità alle specifiche.",
    priority: "Critica",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 QA Lead",
    notes: "Build a 0 errori e conformità totale su desktop 1440x900.",
    checklist: [
      { id: "chk-tst-1", text: "Compilazione npm run build completata con 0 errori TypeScript", done: true },
      { id: "chk-tst-2", text: "Verifica assenza di bande nere o spazi vuoti a 1440x900 con subagent browser", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Validare la stabilità, le prestazioni e la perfezione visiva di ORBIT 777 prima della consegna o del rilascio.",
      features: "• Pipeline di build rapida (meno di 1 secondo) con Vite e Rollup.\n• Controllo visivo su browser subagent headless per certificare zero regressioni.\n• Verifica accessibilità e contrasto cromatico su tutti i 5 temi (incluso Cosmic Lime).",
      procedure: "1. Eseguire npm run build per testare la compilazione TypeScript.\n2. Avviare il subagent browser su http://localhost:5777/ e catturare screenshot a pieno schermo.\n3. Ispezionare il layout per verificare che l'altezza sia occupata al 100% da card e contenuti utili.",
      dontForget: "• Non considerare concluso un task prima di aver verificato la compilazione e il rendering reale.",
      resources: "Vite build benchmarks, Playwright / Puppeteer screenshot verification.",
      alternatives: "• Test manuali improvvisati: lasciano passare bug di impaginazione e regressioni sui temi.",
      visuals: "Screenshot del terminale con build completata in 826ms e report di audit visivo positivo.",
      ideas: "Configurare GitHub Actions per eseguire automaticamente l'audit visivo ad ogni commit."
    }
  },
  {
    id: "o777-test-build",
    projectId: "orbit-777-master-project",
    parentId: "o777-test-root",
    wbsCode: "6.1",
    title: "Pipeline di Build & Type Check TypeScript",
    description: "Verifica rigorosa con vite build (tsc + bundling) con esito 0 errori in meno di 1 secondo.",
    priority: "Alta",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 DevOps",
    notes: "Zero errori di tipi e bundling ultra-veloce.",
    checklist: [
      { id: "chk-tbuild-1", text: "Type check superato senza flag ts-ignore ingiustificati", done: true },
      { id: "chk-tbuild-2", text: "Bundle size contenuto entro i limiti di performance", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Assicurare che il codice sorgente rispetti pienamente i contratti di tipo e sia pronto per il deployment.",
      features: "• Compilazione con strict: true in tsconfig.json.\n• Minificazione automatica del codice e tree-shaking dei moduli non utilizzati.",
      procedure: "1. Eseguire npx tsc --noEmit.\n2. Lanciare npm run build.\n3. Controllare i log di compilazione per escludere avvisi o errori.",
      dontForget: "• Correggere alla radice gli errori di tipo invece di usare cast 'as any'.",
      resources: "TypeScript Handbook, Rollup optimization techniques.",
      alternatives: "• Saltare il type check per velocizzare: porta a crash a runtime imprevisti.",
      visuals: "Output console: ✓ built in 826ms, dist/assets generati con successo.",
      ideas: "Abilitare source maps in produzione per facilitare il debugging di telemetria."
    }
  },
  {
    id: "o777-test-viewport",
    projectId: "orbit-777-master-project",
    parentId: "o777-test-root",
    wbsCode: "6.2",
    title: "Collaudo Viewport 100% Full-Screen & Zero Dead-Space",
    description: "Audit visivo su display desktop (1440x900+) per confermare la totale occupazione dello schermo e l'assenza di bande nere vuote.",
    priority: "Alta",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT 777 QA Lead",
    notes: "Schermate verificate e convalidate su browser reale.",
    checklist: [
      { id: "chk-tview-1", text: "Verifica assenza di vuoti nella parte inferiore dello schermo su tutte le pagine", done: true },
      { id: "chk-tview-2", text: "Verifica scrolling interno indipendente per albero cartelle e schede form", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Rispettare scrupolosamente la richiesta dell'utente di occupare interamente la schermata senza dispersioni spaziali.",
      features: "• Layout reattivo calcolato su 100vh.\n• Scrolling interno fluido nei pannelli dedicati con scorrimento indipendente.\n• Nessun overflow orizzontale imprevisto.",
      procedure: "1. Navigare su tutte le schermate tramite subagent browser.\n2. Scattare screenshot ad alta risoluzione 1440x900.\n3. Verificare che l'ultimo elemento sia a contatto visivo con il bordo inferiore.",
      dontForget: "• Verificare il comportamento sia con finestra massimizzata che a dimensioni standard.",
      resources: "Responsive design guidelines, Viewport units specification.",
      alternatives: "• Layout a lunghezza pagina infinita con footer generico: dispersivo e stancante per l'uso quotidiano.",
      visuals: "Screenshot certificato fullscreen_occupied_verified.png.",
      ideas: "Aggiungere test automatici di screenshot regression via PixelMatch."
    }
  }
];

// Read existing files to preserve PROVA tasks and other metadata
const basePath = path.resolve(__dirname, '..');
const compiledJsonPath = path.join(basePath, 'src/data/orbit777CompiledProject.json');
const fallbackTsPath = path.join(basePath, 'src/data/realSnapshotFallback.ts');

console.log('Generating ORBIT 777 authentic tasks...');
console.log('Total ORBIT 777 tasks to write:', ORBIT777_TASKS.length);

// Read compiled JSON
let compiledData = {};
if (fs.existsSync(compiledJsonPath)) {
  compiledData = JSON.parse(fs.readFileSync(compiledJsonPath, 'utf8'));
}

// Preserve provaProject and provaTasks
const provaProject = compiledData.provaProject || {
  active: false,
  id: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
  name: "PROVA : form for a new project",
  code: "PROVAF",
  description: "Template originale e libreria permanente per la compilazione di nuovi progetti secondo il metodo ORBIT › FORM.",
  priority: "Media",
  color: "#c2a5ff",
  createdAt: "2026-11-16T04:10:22.208Z",
  lifecycleStatus: "BOZZA"
};

const provaTasks = compiledData.provaTasks || [];

// Update compiled project
compiledData.project = {
  id: "orbit-777-master-project",
  name: "ORBIT 777 — Nuovo Spatial & Execution OS",
  code: "ORBIT777",
  description: "Progetto ufficiale ORBIT 777 costruito e documentato seguendo integralmente il metodo ORBIT › FORM (Radice Obsidian 15px, Ibrido Artone + MagicUI con aree di lettura calme, Canvas Spaziale a finestre fluttuanti, Studio Rami, Ask Source Resource Hub e viste OS Tasks/Work).",
  priority: "Critica",
  color: "#38BDF8",
  createdAt: "2026-11-20T08:45:00.000Z",
  active: true
};
compiledData.tasks = ORBIT777_TASKS;
compiledData.provaProject = provaProject;
compiledData.provaTasks = provaTasks;

fs.writeFileSync(compiledJsonPath, JSON.stringify(compiledData, null, 2), 'utf8');
console.log('Successfully updated:', compiledJsonPath);

// Now update realSnapshotFallback.ts
let fallbackRaw = fs.readFileSync(fallbackTsPath, 'utf8');

// Parse the JSON inside realSnapshotFallback.ts
const firstBrace = fallbackRaw.indexOf('{');
const lastBrace = fallbackRaw.lastIndexOf('}');
const jsonString = fallbackRaw.substring(firstBrace, lastBrace + 1);
const fallbackObj = JSON.parse(jsonString);

// Update projects
fallbackObj.projects = [
  compiledData.project,
  provaProject
];

// Combine ORBIT777 tasks with PROVA tasks
fallbackObj.tasks = [
  ...ORBIT777_TASKS,
  ...provaTasks
];

// Update studioProjects['orbit-777-master-project']
fallbackObj.studioProjects["orbit-777-master-project"] = {
  checkpoint: "21 Novembre 2026 — Progetto ORBIT 777 compilato e strutturato sulla reale architettura del sito ORBIT 777 (Shell, Dashboard Bento 6 stili, Projects Workbench, Resource Hub, AI Agents/MCP, Test & Collaudo).",
  nextTaskId: "o777-core-root",
  lastTaskId: "o777-test-viewport",
  lastOpened: new Date().toISOString(),
  entries: [
    {
      id: "note-777-arch-real",
      kind: "Decisione",
      text: "Architettura Ufficiale del Sito ORBIT 777: Form Progetto strutturato su 6 pilastri operativi reali (1 Core Shell & Isolamento 5777, 2 Dashboard Cockpit con 6 stili Bento, 3 Projects Workbench & Studio Rami, 4 Resource Hub & Ask Source, 5 AI Agents & MCP Hub, 6 Test & Collaudo).",
      at: "2026-11-21T03:30:00.000Z",
      tags: ["Architettura & UI", "ORBIT 777", "Form Progetto"],
      folderName: "1 · CORE ARCHITECTURE & SYSTEM SHELL",
      confirmedToForm: true
    },
    {
      id: "note-777-1",
      kind: "Decisione",
      text: "Radice Visiva Ufficiale: Obsidian 15px (Atkinson Hyperlegible + Plus Jakarta Sans, -webkit-font-smoothing: auto), direzione B · Ibrido Artone + MagicUI con aree di lettura calme (regola Supabase) e 5 temi (Cosmic Lime, Obsidian, Cobalto, Avorio, Grafite).",
      at: "2026-11-20T09:00:00.000Z",
      tags: ["Architettura & UI", "Look Interfaccia"],
      confirmedToForm: true
    },
    {
      id: "note-777-2",
      kind: "Decisione",
      text: "Concept Spaziale 777: Albero Organico dei Rami con curve Bézier SVG morbide, finestre fluttuanti in vetro satinato implementato in Canvas Spaziale senza imporlo alle viste di lettura.",
      at: "2026-11-20T09:10:00.000Z",
      tags: ["Widget & Pics", "Canvas Spaziale"],
      confirmedToForm: true
    }
  ],
  prompts: [
    {
      id: "handoff-777-chatgpt",
      title: "ChatGPT Plus · Bridge Connesso ad ORBIT 777",
      aiModel: "ChatGPT Plus (Orbit 777)",
      text: "Bridge ChatGPT Plus connesso ad ORBIT 777 (ID: orbit-777-master-project). Endpoint /api/chatgpt/stage e /api/chatgpt/openapi.json attivi su porta 5777. Albero WBS riflette l'esatta architettura tecnica del sito web ORBIT 777.",
      createdAt: "2026-11-21T03:30:00.000Z"
    },
    {
      id: "handoff-777-main",
      title: "Handoff Completo — Architettura Reale del Sito ORBIT 777",
      aiModel: "Antigravity · Gemini",
      text: "ORBIT 777 (:5777) è configurato con l'albero di progetto reale che descrive il funzionamento del sito stesso: 1 Core Shell, 2 Dashboard Cockpit, 3 Projects Workbench & Studio Rami, 4 Resource Hub, 5 AI Agents & MCP Hub, 6 Test & Collaudo."
    }
  ],
  resources: []
};

// Rebuild fallback TypeScript file
const newFileContent = `// ORBIT 777 EXCLUSIVE WORKSPACE SNAPSHOT (Only ORBIT 777 project + PROVA for ORBIT > FORM)
export const REAL_WORKSPACE_FALLBACK: any = ${JSON.stringify(fallbackObj, null, 2)};
`;

fs.writeFileSync(fallbackTsPath, newFileContent, 'utf8');
console.log('Successfully updated:', fallbackTsPath);
console.log('All files synchronized successfully!');
