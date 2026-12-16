const fs = require('fs');
const path = require('path');

const compiledJsonPath = path.resolve(__dirname, '../src/data/orbit777CompiledProject.json');
const fallbackTsPath = path.resolve(__dirname, '../src/data/realSnapshotFallback.ts');

const PROVA_TASKS = [
  // =========================================================================
  // MACRO 1: 1 SIDEBAR & RAIL DI SINISTRA
  // =========================================================================
  {
    id: "d0fe0e25-9d2e-4d9e-95bd-eabf542924db",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: null,
    wbsCode: "1",
    title: "SIDEBAR & RAIL DI SINISTRA",
    description: "Mappa mentale permanente e navigazione dell'applicazione: rail compatto a sinistra con sezioni raggruppate, icone e controlli globali.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Fondamento di orientamento dell'interfaccia: accesso istantaneo con 1 solo click a qualsiasi area.",
    checklist: [
      { id: "3ac4cb25-960b-4a08-af40-845b6c6fb4e4", text: "Massimo 3 gruppi di navigazione chiari (Operativo, AI & Controllo, Sistema)", done: true },
      { id: "8c8ad894-60c0-4142-b57a-f2fc23a9597f", text: "Stato attivo evidente e leggibile a 15px con accento neon", done: true },
      { id: "b9ece38c-db86-4cfd-bf0d-b665a8af093e", text: "Comportamento compresso e mobile verificato senza overlay invasivi", done: true }
    ],
    formApproved: true,
    formResourceIds: ["orbit:builtin:lucide-icons", "orbit:builtin:coss-primitives"],
    formContent: {
      purpose: "Fornire la mappa mentale permanente dell’intera applicazione: permette di orientarsi subito e raggiungere ogni area operativa con 1 solo click.",
      features: "• Gruppi chiari (Operativo / AI & Controllo / Sistema) con etichette brevi e icone riconoscibili.\n• Stato attivo evidente, badge numerici reali e possibilità di comprimere la sidebar.\n• Footer compatto con controlli globali (Vista & Testo, stato sincronizzazione, backup).",
      procedure: "1. Elenca tutte le schermate necessarie e raggruppale al massimo in 3 famiglie logiche.\n2. Ordina le voci per frequenza d’uso quotidiana (le più usate in alto).\n3. Mantieni ogni voce sotto le 2-3 parole con icona chiara e stato attivo ad alto contrasto.\n4. Verifica che su schermi piccoli la sidebar si comprima o diventi rail compatto senza coprire i contenuti.",
      dontForget: "• Non mettere 20 voci allo stesso livello senza gruppi: genera confusione immediata.\n• Ogni voce deve avere uno scopo distinto e non duplicare un’altra sezione.\n• Verificare il contrasto del testo attivo e inattivo sia su tema scuro che chiaro.",
      resources: "Lucide Icons, Tailwind CSS Navigation Rail, Modern SaaS layouts.",
      alternatives: "• Sidebar fissa comprimibile (migliore per app operative dense come Orbit).\n• Top Navigation Bar (indicata solo per siti vetrina con 3-5 pagine semplici).\n• Command Palette (Cmd+K) in aggiunta alla sidebar per salti rapidi da tastiera.",
      visuals: "Rail verticale compatto da 74px con icone nitide, pill attiva con bordo neon e badge numerici in evidenza.",
      ideas: "Aggiungere tooltip fluttuanti con anteprima rapida della schermata al passaggio del mouse."
    }
  },
  {
    id: "b93a91e5-87c8-4a43-9a4e-ccf69399724a",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "d0fe0e25-9d2e-4d9e-95bd-eabf542924db",
    wbsCode: "1.1",
    title: "DASHBOARD & SHELL MULTIMODALE",
    description: "Cabina di regia esecutiva per avere il polso della situazione in meno di 5 secondi tramite metriche chiare e widget azionabili.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Risponde a 3 domande fondamentali: a che punto siamo, cosa richiede attenzione e dove cliccare per agire.",
    checklist: [
      { id: "3915f470-3281-43d0-b3fc-d565a451148f", text: "Definite le 3-5 metriche davvero utili senza rumore informativo", done: true },
      { id: "ff88c4ab-eb8f-4402-b33b-db7a8f5b3af0", text: "Ogni widget è collegato a dati reali calcolati", done: true },
      { id: "d07c39e2-fd3f-4161-a547-e97cd9c7f62a", text: "Verificato stato vuoto per progetti nuovi", done: true }
    ],
    formApproved: true,
    formResourceIds: ["orbit:builtin:coss-primitives"],
    formContent: {
      purpose: "Offrire una cabina di regia sintetica che risponde subito a 3 domande: a che punto siamo, cosa richiede attenzione ora e dove cliccare per agire.",
      features: "• KPI reali calcolati dai dati veri (mai numeri finti cablati nel codice).\n• Widget azionabili: il click su un dato porta direttamente alla sezione o al filtro corrispondente.\n• Zero sovraccarico: pochi blocchi bento ad alto valore invece di tabelle infinite.",
      procedure: "1. Definisci le 3-5 domande chiave che ti poni appena apri l’applicazione.\n2. Associa un widget chiaro a ciascuna domanda (KPI, Kanban sintetico, grafici di flusso).\n3. Progetta l’estetica in 1.1.1 Look Interfaccia e i collegamenti in 1.1.2 Integrazione.\n4. Verifica tempi di caricamento e stato vuoto per progetti appena creati.",
      dontForget: "• Ogni numero mostrato deve avere una fonte reale e verificabile.\n• Non trasformare la Dashboard in una copia identica della pagina Tasks.",
      resources: "BentoGrids Gallery, Dashboard UX patterns, Recharts / Chart.js.",
      alternatives: "• Cruscotto a card modulari Bento (adottato per gerarchia visiva ottimale).\n• Tabella monolitica stile Excel: rapida ma poco leggibile al colpo d'occhio.",
      visuals: "Griglia Bento compatta con gauge circolare di completamento e 4 quadranti operativi adiacenti.",
      ideas: "Consentire all'utente di riordinare i widget tramite drag-and-drop persistente."
    }
  },
  {
    id: "2c4fb3e1-b9c7-4f78-bedd-58f12c117da3",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "b93a91e5-87c8-4a43-9a4e-ccf69399724a",
    wbsCode: "1.1.1",
    title: "LOOK INTERFACCIA",
    description: "Definizione dell'identità visiva, della gerarchia delle informazioni e del design system prima di scrivere codice.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Garantisce coerenza visiva totale, tipografia rilassante a 15px+ e zero affaticamento visivo.",
    checklist: [
      { id: "b9bad845-d3a7-4c3c-a5db-1212ee87a3f0", text: "Funzionalità della Dashboard definite con ChatGPT/AI prima dell’estetica", done: true },
      { id: "d8881a64-5f18-4b6e-8f8f-1ab2bdbc749b", text: "Elenco chiuso delle informazioni da mostrare (e di ciò che resta fuori)", done: true },
      { id: "0e9f20e4-3b83-4c64-ab46-d96ee019ba5f", text: "Screenshot di widget e riferimenti UI raccolti dal Resource Hub", done: true },
      { id: "ea0684ed-55a5-480c-93a4-3002fa44595f", text: "Bozza layout composta (Excel o Figma) con proporzioni dei widget", done: true },
      { id: "18aaecd2-0b6d-4d5e-9a56-6933e115a9ef", text: "Palette, font 15px+, contrasto e animazioni verificati senza affaticamento visivo", done: true },
      { id: "b9e199ad-356a-4dcf-a4ec-5d7cef214aa8", text: "Interazioni dei widget e collegamenti con le altre sezioni verificati", done: true }
    ],
    formApproved: true,
    formResourceIds: ["orbit:builtin:personal-design-11", "orbit:builtin:personal-design-10"],
    formContent: {
      purpose: "Definire prima di scrivere codice l’identità visiva, la gerarchia delle informazioni e lo stile grafico della Dashboard, così l’interfaccia risulta chiara, coerente, leggibile senza affaticare gli occhi e non sempre uguale a se stessa.",
      features: "• Gerarchia visiva immediata: in 3 secondi capisci stato, priorità e prossima azione.\n• Sistema di token unico (colori, contrasti, tipografia 15px+, raggi e spaziature) senza CSS conflittuali.\n• Widget compatti ma ariosi con interazioni chiare (hover, click, filtri, stati vuoti).\n• Coerenza totale con Sidebar, Topbar e le altre sezioni del progetto.",
      procedure: "1. Discutere con ChatGPT / AI le funzionalità reali della Dashboard prima di pensare all’estetica.\n2. Stabilire con precisione quali informazioni visualizzare (e cosa invece NON mettere per evitare rumore).\n3. Cercare riferimenti visivi di alto livello (es. BentoGrids, Linear, Mobbin, Awwwards, SaaS dashboard).\n4. Consultare website specializzati in UI Design e librerie componenti nel proprio Resource Hub.\n5. Raccogliere screenshot di widget interessanti (KPI, grafici, liste task, barre shortcut, card stato).\n6. Comporre una bozza concreta del layout, anche ritagliando e combinando le immagini affiancate in Excel o Figma.\n7. Scegliere una sola radice estetica: palette colori (sfondo/card/testo/1 accento), disposizioni, animazioni leggere e stile grafico.\n8. Valutare le risorse tecniche necessarie (librerie UI gratuite/open source, icone SVG, grafici, animazioni CSS/Canvas).\n9. Definire le interazioni di ogni singolo widget (click, filtri, apertura dettaglio, stati caricamento/vuoto).\n10. Verificare tutti i collegamenti bidirezionali con le altre sezioni (Projects, Tasks, Resource Hub, Analytics).",
      dontForget: "• Mai scrivere 3-4 fogli CSS sovrapposti con !important: fissare 1 sola radice di stile (es. Obsidian · 15px).\n• Mai testo grigio spento sotto i 14px: verificare sempre contrasto alto e leggibilità reale sugli occhi.\n• Controllare sempre il comportamento con dati reali (0 elementi, 1 elemento, 100 elementi) e su schermi più stretti.\n• Non copiare animazioni pesanti che distraggono dalla lettura: animare solo micro-interazioni o 1 punto focale.\n• Salvare gli esperimenti visivi riusciti in Resource Hub → Personal Design per riutilizzarli nei progetti futuri.",
      resources: "Linear Design, BentoGrids Gallery, Atkinson Hyperlegible, Supabase Calm Guidelines.",
      alternatives: "• Design generico template Bootstrap: scartato per mancanza di carattere e gerarchia visiva moderna.\n• Approccio Bento Card Dark con accenti neon controllati (adottato).",
      visuals: "Composizione a blocchi con palette scura, card con riflesso leggero e font a 15px ad alto contrasto.",
      ideas: "Fornire selettore rapido di temi per passare da modalità scura ad alto contrasto a modalità luminosa."
    }
  },
  {
    id: "54ee7160-daac-4a0a-92a9-a37e97354517",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "2c4fb3e1-b9c7-4f78-bedd-58f12c117da3",
    wbsCode: "1.1.1.1",
    title: "COME DEVE APPARIRE (Canvas Spaziale)",
    description: "Estetica spaziale, profondità visiva, superfici satinate e resa dei contenitori fluttuanti su tela infinita.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Definizione dell'esperienza tridimensionale ed esplorativa dell'albero del progetto.",
    checklist: [
      { id: "chk-papp-1", text: "Definita profondità visiva e trasparenza delle superfici in vetro satinato", done: true },
      { id: "chk-papp-2", text: "Studiata la curvatura e il glow delle linee di connessione SVG", done: true },
      { id: "chk-papp-3", text: "Verificato contrasto testo su aree di sovrapposizione finestre", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Definire l'estetica spaziale, la profondità visiva e la resa dei contenitori fluttuanti su tela infinita prima di scrivere la logica di navigazione.",
      features: "• Sfondo cosmico scuro opaco (#06040D) con bagliori di luce diffusa viola/lime.\n• Finestre in vetro satinato (glassmorphism con backdrop-filter: blur(16px)) con bordi sottili semi-trasparenti.\n• Curve di connessione Bézier SVG morbide ed elastiche tra i nodi dell'albero.\n• Controlli di zoom e pan reattivi a 60fps senza scatti.",
      procedure: "1. Impostare la palette cromatica scura con contrasto elevato per i testi informativi.\n2. Creare il layer SVG per le curve di connessione tra finestre con coordinate dinamiche.\n3. Calibrare i livelli di sfocatura e trasparenza per garantire la leggibilità anche su sfondi complessi.\n4. Testare il frame rate durante il trascinamento contemporaneo di più finestre.",
      dontForget: "• Non sacrificare mai la leggibilità del testo per inseguire effetti grafici troppo trasparenti.\n• Limitare l'uso di ombre pesanti che rallentano il rendering hardware del browser.",
      resources: "CSS Backdrop Filter spec, SVG Path Bézier curves documentation, Glassmorphism generators.",
      alternatives: "• Canvas 3D WebGL (Three.js): visivamente spettacolare ma troppo pesante per un'app di produttività quotidiana.\n• Canvas 2D SVG/HTML (adottato): leggero, scalabile, perfettamente integrabile con il DOM e accessibile.",
      visuals: "Tela infinita scura con nodi orbitali connessi da fili luminosi e finestre fluttuanti in vetro satinato.",
      ideas: "Aggiungere modalità minimappa con radar in tempo reale nell'angolo in basso a destra."
    }
  },
  {
    id: "9fab0d6b-16bd-4c46-b74c-9e0e96671cb3",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "2c4fb3e1-b9c7-4f78-bedd-58f12c117da3",
    wbsCode: "1.1.1.2",
    title: "DISPOSIZIONI & COLORI CARTELLE",
    description: "Codifica cromatica per livello di profondità e sistema di icone per orientarsi immediatamente nella gerarchia WBS.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Identificazione visiva istantanea del livello di profondità senza dover contare i punti nel codice WBS.",
    checklist: [
      { id: "chk-pcol-1", text: "Palette per profondità: L1 Oro, L2 Fucsia/Ramo, L3 Smeraldo, L4+ Foglia", done: true },
      { id: "chk-pcol-2", text: "Icone cartella SVG differenziate per stato aperto/chiuso", done: true },
      { id: "chk-pcol-3", text: "Verificato contrasto e leggibilità su utenti daltonici", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Stabilire una codifica cromatica chiara e intuitiva per identificare all'istante il livello gerarchico e lo stato di ogni cartella o ramo.",
      features: "• Codice colore per livello di profondità: L1 Oro (#FACC15), L2 Fucsia/Ramo (#D946EF), L3 Smeraldo (#22C55E), L4+ Foglia (#F43F5E).\n• Indicatori grafici di stato ricorsivo: completato (✓), in corso (◐), da iniziare (○).\n• Spaziatura gerarchica a cascata con indentazione proporzionale e linee guida verticali.",
      procedure: "1. Creare la funzione getFolderColorByDepth per mappare il livello alla palette ufficiale.\n2. Disegnare le icone cartella SVG con contorno e riempimento differenziati per stato aperto/chiuso.\n3. Calcolare lo stato ricorsivo dei nodi padri aggregando il completamento dei nodi figli.\n4. Verificare la distinzione cromatica per utenti con problemi di percezione del colore.",
      dontForget: "• Non affidarsi solo al colore: accompagnare sempre la tinta con il codice WBS e l'indicatore di stato testuale.\n• Mantenere l'indentazione compatta (12-16px per livello) per evitare overflow orizzontale.",
      resources: "Hierarchical Tree UI patterns, Color Accessibility Guidelines (WCAG 2.1).",
      alternatives: "• Cartelle tutte dello stesso colore grigio: causa disorientamento immediato su alberi profondi.\n• Colori casuali per ogni cartella: genera caos visivo senza significato semantico.",
      visuals: "Albero gerarchico elegante con cartelle dorate al vertice, rami fucsia e foglie verdi con spunte luminose.",
      ideas: "Possibilità di personalizzare il colore di un ramo strategico tramite color picker dedicato."
    }
  },
  {
    id: "0e47fe73-61d5-455b-bf42-a65c92c8a77a",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "2c4fb3e1-b9c7-4f78-bedd-58f12c117da3",
    wbsCode: "1.1.1.3",
    title: "WIDGETS OPERATIVI",
    description: "Architettura e standard per i singoli blocchi informativi della dashboard (To Do, Done, Grafici, Note).",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Ogni blocco ha uno scopo preciso, un'azione associata e 4 stati visivi definiti.",
    checklist: [
      { id: "chk-pwid-1", text: "Definiti i 4 stati per ogni widget (normale, hover, loading, empty)", done: true },
      { id: "chk-pwid-2", text: "Testata compatta con metrica chiave e azione rapida", done: true },
      { id: "chk-pwid-3", text: "Verificato isolamento degli eventi di click", done: true }
    ],
    formApproved: true,
    formResourceIds: ["orbit:builtin:coss-primitives"],
    formContent: {
      purpose: "Definire la filosofia architetturale dei widget: ogni singolo blocco deve risolvere un bisogno specifico, essere autonomo e integrabile nel cruscotto.",
      features: "• 1 obiettivo chiaro e misurabile per ciascun widget.\n• 4 stati obbligatori: normale, hover, caricamento e stato vuoto con guida.\n• Header compatto con titolo, metrica chiave e azione rapida (apri / filtra).",
      procedure: "1. Censire i widget necessari (Task To Do, Task Done, Gauge Avanzamento, Note, Risorse).\n2. Creare il container modulare comune con padding 12-16px e bordo 1px.\n3. Progettare prima lo stato vuoto (quando non ci sono dati) per guidare l'utente.\n4. Connettere il widget ai dati reali e verificare la reattività agli eventi.",
      dontForget: "• Evitare widget puramente decorativi senza dati azionabili.\n• Non inserire più di 2 azioni primarie all'interno dello stesso widget.",
      resources: "Component-Driven Development, Bento UI specifications.",
      alternatives: "• Widget configurabili con drag & drop libero vs Griglia modulare a slot fissi (più ordinata e prevedibile).",
      visuals: "Card bento rettangolare con testata scura, indicatore di stato e corpo dati ad alta densità.",
      ideas: "Consentire il toggle tra visualizzazione compatta e visualizzazione estesa per ciascun widget."
    }
  },
  {
    id: "66d542ca-3ea4-4a46-8804-d5c4856fdbba",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "0e47fe73-61d5-455b-bf42-a65c92c8a77a",
    wbsCode: "1.1.1.3.1",
    title: "Widget · Task To Do",
    description: "Modulo delle attività da completare con ordinamento prioritario, spunta rapida e contatore elementi pendenti.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Focalizza l'attenzione sulle azioni da svolgere oggi senza distrazioni.",
    checklist: [
      { id: "chk-ptodo-1", text: "Filtro automatico sulle sole task Da iniziare o In corso", done: true },
      { id: "chk-ptodo-2", text: "Spunta rapida a click singolo con feedback ottimistico", done: true },
      { id: "chk-ptodo-3", text: "Pill di priorità colorate e codici WBS visibili", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Fornire la vista operativa delle attività pendenti e prioritarie, consentendo l'avanzamento dei lavori con il minimo attrito.",
      features: "• Elenco scorrevole delle task in stato 'Da iniziare' e 'In corso'.\n• Spunta rapida a click singolo per segnare il task come completato.\n• Pill di priorità colorata (Critica, Alta, Media, Bassa) e codice WBS di appartenenza.\n• Filtri rapidi per data di scadenza o owner.",
      procedure: "1. Filtrare l'array di task estraendo solo quelle non completate.\n2. Ordinare per gravità decrescente e codice WBS.\n3. Implementare la checkbox interattiva che chiama onToggleTaskDone con feedback visivo immediato.\n4. Aggiungere il contatore delle task residue nell'header del widget.",
      dontForget: "• Lo spuntamento di una task deve aggiornare all'istante l'indicatore di progresso globale senza ricaricare la pagina.\n• Gestire lo stato vuoto con un messaggio gratificante ('Tutte le task completate!').",
      resources: "Checklist UI patterns, Optimistic UI updates.",
      alternatives: "• Modalità kanban a colonne vs Lista verticale compatta (migliore per spazi ristretti in dashboard).",
      visuals: "Lista compatta con righe scure, checkbox quadrate con bordo illuminato e pill di priorità arancioni/rosse.",
      ideas: "Aggiungere raggruppamento automatico per macro-ramo del Form Progetto."
    }
  },
  {
    id: "272b1d5c-fba2-4a0b-93ff-d9df20108ff4",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "66d542ca-3ea4-4a46-8804-d5c4856fdbba",
    wbsCode: "1.1.1.3.1.1",
    title: "Come funziona il widget",
    description: "Ciclo di vita, gestione degli eventi di completamento e flusso dati reattivo all'interno del widget Task To Do.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Documentazione del comportamento reattivo e delle transizioni di stato del componente.",
    checklist: [
      { id: "chk-phow-1", text: "Definite props e interfacce TypeScript del widget", done: true },
      { id: "chk-phow-2", text: "Ottimizzato il rendering con useMemo per prevenire lag", done: true },
      { id: "chk-phow-3", text: "Transizione fluida di uscita alla spunta della task", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Descrivere il ciclo di vita, la gestione degli eventi e il flusso dei dati all'interno del widget Task To Do.",
      features: "• Ricezione props: tasks, onToggleDone, onSelectTask, activeFilter.\n• Gestione stato locale per filtri di ricerca e ordinamento.\n• Transizione animata quando un elemento viene completato (uscita fluida verso l'alto o dissolvenza).",
      procedure: "1. Definire l'interfaccia TypeScript delle props del componente.\n2. Utilizzare useMemo per calcolare la lista filtrata e ordinata senza ricalcoli inutili.\n3. Gestire l'evento onClick sulla singola riga per aprire la scheda di dettaglio WBS.",
      dontForget: "• Mantenere le funzioni pure per consentire memoization efficace del rendering.",
      resources: "React performance optimization, React useMemo/useCallback documentation.",
      alternatives: "• Fetch dei dati interno al widget vs Ricezione centralizzata dallo snapshot (adottata per coerenza dati).",
      visuals: "Diagramma di flusso eventi: Click checkbox → Aggiornamento Sandbox → Re-render lista e gauge.",
      ideas: "Supporto gesture di swipe su dispositivi touch per completare o posticipare."
    }
  },
  {
    id: "b4ba91d1-671c-40f9-a292-b430d4370db0",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "272b1d5c-fba2-4a0b-93ff-d9df20108ff4",
    wbsCode: "1.1.1.3.1.1.1",
    title: "Definire struttura e filtri rapidi",
    description: "Architettura dell'interfaccia del widget: testata, barra di ricerca testuale, pill filtri e lista scrollabile.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Accessibilità e immediatezza operativa nei filtri a click singolo.",
    checklist: [
      { id: "chk-pstr-1", text: "Layout a 3 sezioni (header filtri, lista scrollabile, footer)", done: true },
      { id: "chk-pstr-2", text: "Filtro testuale con debounce a 150ms", done: true },
      { id: "chk-pstr-3", text: "Pill filtri per priorità con contatori dinamici", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Stabilire lo scheletro HTML/CSS del widget e i controlli di filtraggio per trovare subito le attività su cui lavorare.",
      features: "• Barra superiore con campo di ricerca testuale e chip filtri: Tutte, Critiche, Assegnate a me, In Scadenza.\n• Corpo del widget a scorrimento verticale con barra di scorrimento sottile (4px).\n• Footer con scorciatoia '+ Nuova Task' per aggiungere task direttamente nel contesto attivo.",
      procedure: "1. Creare il layout a 3 sezioni (Header filtri, Lista scrollabile, Footer aggiunta rapida).\n2. Applicare stili CSS con flexbox e max-height calibrata per evitare sfasamenti del layout.\n3. Connettere il campo di ricerca all'input state con debounce a 150ms.",
      dontForget: "• Il campo di ricerca deve filtrare sia sul titolo che sul codice WBS (es. digitando '2.1' o 'hero').\n• Nessun layout shift quando i filtri riducono gli elementi visibili.",
      resources: "Search input UX best practices, Debounce patterns in React.",
      alternatives: "• Dropdown menu per filtri: scartato a favore di pill visibili a click singolo.",
      visuals: "Barra filtri con pill sagomate a sfondo semitrasparente e contatore numerico accanto a ogni filtro.",
      ideas: "Memorizzazione dell'ultimo filtro selezionato nel localStorage per la sessione successiva."
    }
  },
  {
    id: "275fc804-9457-4b71-b016-0dfec47ae230",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "272b1d5c-fba2-4a0b-93ff-d9df20108ff4",
    wbsCode: "1.1.1.3.1.1.2",
    title: "Collegare spunta rapida e progresso",
    description: "Sincronizzazione in tempo reale tra la checkbox di spunta e il calcolo della percentuale nel gauge della dashboard.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Aggiornamento ottimistico istantaneo senza attesa di conferme di rete.",
    checklist: [
      { id: "chk-pprog-1", text: "Collegata checkbox ad handler onToggleTaskDone", done: true },
      { id: "chk-pprog-2", text: "Ricalcolo dinamico della percentuale di completamento", done: true },
      { id: "chk-pprog-3", text: "Possibilità di annullare la spunta (Undo) in caso di errore", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Assicurare che la spunta di un'attività nel widget aggiorni in tempo reale la percentuale di completamento dell'intero progetto.",
      features: "• Checkbox SVG animata con transizione al check (colore verde/lime con effetto glow).\n• Calcolo istantaneo del delta di completamento ponderato.\n• Propagazione dell'evento allo stato sandbox di ORBIT senza attendere chiamate di rete.",
      procedure: "1. Collegare l'evento onChange della checkbox alla funzione onToggleTaskDone Sandbox.\n2. Applicare classe CSS .task-row-checked con strikethrough morbido prima della rimozione dalla lista To Do.\n3. Ricalcolare la percentuale sul totale delle task foglia e aggiornare il gauge SVG.",
      dontForget: "• Consentire l'annullamento immediato (Undo) in caso di click accidentale prima di rimuovere la task.",
      resources: "Optimistic UI patterns, React State Lifting.",
      alternatives: "• Aggiornamento sincrono con blocco UI: pessima esperienza utente. Scelta adottata: optimistic update istantaneo.",
      visuals: "Animazione di completamento con spunta luminosa verde neon e incremento simultaneo del contatore percentuale.",
      ideas: "Micro-animazione di particelle o feedback sonoro leggero alla spunta."
    }
  },
  {
    id: "2aa87841-f761-469b-8919-ddfb4cbb79a1",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "272b1d5c-fba2-4a0b-93ff-d9df20108ff4",
    wbsCode: "1.1.1.3.1.1.3",
    title: "Verificare leggibilità e contrasto",
    description: "Controllo dei requisiti di accessibilità WCAG AAA, dimensione minima font 15px e contrasto elevato su temi scuri e chiari.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Zero affaticamento visivo durante sessioni di lavoro prolungate.",
    checklist: [
      { id: "chk-plegg-1", text: "Dimensione font minima 15px verificata su tutti i testi", done: true },
      { id: "chk-plegg-2", text: "Rapporto di contrasto superiore a 7:1 (WCAG AAA)", done: true },
      { id: "chk-plegg-3", text: "Font monospaziato per codici WBS e identificatori", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Certificare che i titoli delle task, i codici WBS e le pill di priorità siano perfettamente leggibili su qualsiasi schermo e tema senza affaticare la vista.",
      features: "• Dimensione font minima 15px per i titoli delle task (Atkinson Hyperlegible).\n• Contrasto minimo 7:1 (WCAG AAA) tra testo e sfondo della riga.\n• Codici WBS in font monospaziato (JetBrains Mono) per scansione rapida a colpo d'occhio.",
      procedure: "1. Verificare i valori esadecimali dei colori di testo con lo strumento WebAIM Contrast Checker.\n2. Testare la lettura con luminosità schermo al 50% in ambiente con luce diurna e serale.\n3. Controllare che la spaziatura tra righe (line-height) sia almeno 1.45 per evitare sovrapposizioni visive.",
      dontForget: "• Mai usare grigi a basso contrasto (#555 su #222) che costringono l'utente a sforzare la vista.\n• Mantenere leggibilità impeccabile sia sul tema Cosmic Lime che su Obsidian, Cobalto e Avorio.",
      resources: "WebAIM Color Contrast Checker, WCAG 2.1 AAA Contrast Guidelines.",
      alternatives: "• Testo a 12px denso: affatica gli occhi dopo 20 minuti di lavoro. Scelta adottata: 15px con gerarchia chiara.",
      visuals: "Test di confronto con campioni di colore e calcolo automatico del ratio di contrasto superato a 8.4:1.",
      ideas: "Modalità ad alto contrasto dedicata per utenti con disabilità visive."
    }
  },
  {
    id: "8a7fa950-ec40-41fa-8ecb-014457e51c6c",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "66d542ca-3ea4-4a46-8804-d5c4856fdbba",
    wbsCode: "1.1.1.3.1.2",
    title: "Collegamenti con altri widget",
    description: "Interconnessione tra il widget To Do e gli altri componenti: click sul WBS per saltare al Form, click su risorsa per Ask Source.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Flusso operativo continuo senza dover cercare manualmente le task nelle altre viste.",
    checklist: [
      { id: "chk-plink-1", text: "Click su codice WBS apre la scheda corrispondente nel Form", done: true },
      { id: "chk-plink-2", text: "Click su risorsa apre il cassetto Ask Source contestuale", done: true },
      { id: "chk-plink-3", text: "Evidenziazione della riga corrispondente nel Kanban adiacente", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Rendere il widget Task To Do interconnesso con gli altri moduli della Dashboard (Kanban, Grafici, Note e Resource Hub).",
      features: "• Click sul codice WBS di una task evidenzia il nodo corrispondente nell'albero della Mappa Progetto.\n• Click sull'icona risorsa apre il cassetto Ask Source contestuale pre-filtrato per quella task.\n• Selezione multipla per spostare più task nel widget Task Done o riassegnarle.",
      procedure: "1. Implementare event emitter o context per comunicare tra widget adiacenti.\n2. Sincronizzare la task selezionata con lo stato globale selectedTaskId.\n3. Mostrare indicatori visivi di correlazione quando un widget correlato riceve focus.",
      dontForget: "• Evitare cicli infiniti di ri-render tra widget correlati.",
      resources: "Component communication in React, Mediator pattern.",
      alternatives: "• Widget completamente isolati a silos: costringe l'utente a navigare avanti e indietro continuamente.",
      visuals: "Linea di collegamento evidenziata o lampo di colore comune tra il task cliccato e il grafico di avanzamento.",
      ideas: "Drag-and-drop di una task dal widget To Do verso il widget Note per creare subito una bozza collegata."
    }
  },
  {
    id: "2269a9fa-9ea5-412f-9ee2-4b7b25203fa1",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "66d542ca-3ea4-4a46-8804-d5c4856fdbba",
    wbsCode: "1.1.1.3.1.3",
    title: "Verifica funzionamento widget",
    description: "Collaudo formale del widget Task To Do con test di carico su 100+ task, stati vuoti e persistenza al reload.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Certificazione di robustezza e fluidità a 60fps.",
    checklist: [
      { id: "chk-pver-1", text: "Stato vuoto gratificante quando non ci sono task", done: true },
      { id: "chk-pver-2", text: "Scorrimento fluido testato su 100+ task", done: true },
      { id: "chk-pver-3", text: "Verificata persistenza dello stato dopo F5", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Collaudare formalmente il widget Task To Do con test di carico, edge case e verifica di persistenza.",
      features: "• Test con 0 task (stato vuoto pulito e invitante).\n• Test con 100+ task (scorrimento fluido virtualizzato senza cali di frame rate).\n• Test con titoli molto lunghi (troncamento intelligente con tooltip o a capo naturale).\n• Test di persistenza dopo refresh della pagina (F5).",
      procedure: "1. Creare fixture di test con array di dati limite.\n2. Testare interazioni di click rapido ripetuto (anti-debounce).\n3. Verificare nella DevTools Application tab che i dati siano correttamente scritti in localStorage.",
      dontForget: "• Testare il comportamento su schermi piccoli (tablet e mobile).",
      resources: "React Testing Library, Cypress / Playwright component testing.",
      alternatives: "• Test manuale superficiale: lascia sfuggire bug su liste lunghe o stati vuoti.",
      visuals: "Report di collaudo con checklist verde su tutti i casi limite verificati.",
      ideas: "Aggiungere test automatici di regressione visiva con snapshot testing."
    }
  },
  {
    id: "eaeb9473-b3c9-42b7-a068-d083bc566d5d",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "0e47fe73-61d5-455b-bf42-a65c92c8a77a",
    wbsCode: "1.1.1.3.2",
    title: "Widget · Task Done",
    description: "Archivio visuale delle attività completate: storico milestone, timestamp di chiusura e azione di riapertura rapida.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Gratificazione per il lavoro svolto e tracciabilità storica di ciò che è stato chiuso.",
    checklist: [
      { id: "chk-pdone-1", text: "Elenco cronologico delle task completate", done: true },
      { id: "chk-pdone-2", text: "Pulsante di riapertura rapida con 1 click", done: true },
      { id: "chk-pdone-3", text: "Statistiche task completate oggi rispetto al totale", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Fornire lo storico visivo delle milestone completate, trasmettere gratificazione per i progressi fatti e consentire la riapertura rapida di task chiuse per errore.",
      features: "• Elenco ordinato cronologicamente delle attività completate di recente con timestamp di chiusura.\n• Spunta verde smeraldo / Atomic Lime fissa e testo con strikethrough discreto.\n• Pulsante di riapertura ('Riapri task') a click singolo per annullare il completamento.\n• Statistiche rapide: task completate oggi vs totale progetto.",
      procedure: "1. Filtrare le task con status 'Completato' ordinate per data di chiusura decrescente.\n2. Renderizzare le righe con stile satinato e opacità leggermente ridotta per distinguere dal lavoro aperto.\n3. Collegare l'azione di riapertura per riportare la task in stato 'In corso' o 'Da iniziare'.\n4. Aggiornare i contatori di completamento giornaliero.",
      dontForget: "• Non nascondere per sempre le task completate: l'utente deve poter verificare cosa è stato fatto.\n• La riapertura deve ricalcolare all'indietro il gauge percentuale globale.",
      resources: "History log patterns, Milestone tracking UX.",
      alternatives: "• Cancellazione delle task completate: gravissimo errore che distrugge la memoria storica del progetto.",
      visuals: "Lista compatta con icone di spunta verde neon brillante, badge completato e pulsante di riapertura sobrio.",
      ideas: "Aggiungere filtro per data ('Completate oggi', 'Questa settimana', 'Mese scorso')."
    }
  },
  {
    id: "170da6d8-8ec0-410a-8c4d-93f4439062a4",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "0e47fe73-61d5-455b-bf42-a65c92c8a77a",
    wbsCode: "1.1.1.3.3",
    title: "Widget · Grafici & Avanzamento",
    description: "Componente visuale di telemetria: gauge circolare ad alta precisione, indicatori a barre per macro-area e badge salute progetto.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Trasforma numeri aridi in percezione immediata dell'avanzamento esecutivo.",
    checklist: [
      { id: "chk-pchart-1", text: "Gauge circolare SVG reattivo con percentuale numerica centrale", done: true },
      { id: "chk-pchart-2", text: "Micro-barre a gradiente per i macro-pilastri del progetto", done: true },
      { id: "chk-pchart-3", text: "Gestito il caso 0 task evitando divisioni per zero (NaN%)", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Tradurre l'avanzamento numerico in grafici visuali ad alto impatto (gauge circolare, barre di progressione per macro-area e trend temporale).",
      features: "• Gauge circolare SVG 100% centrale con gradiente neon (Atomic Lime / Cosmic Violet).\n• Mini-grafici a barre verticali per visualizzare lo stato di avanzamento per macro-pilastro.\n• Badge di salute del progetto calcolato su task completate rispetto a task bloccate.\n• Tooltip esplicativo con la formula di calcolo ponderata.",
      procedure: "1. Scrivere il componente SVG per l'indicatore circolare con strokeDashoffset animato.\n2. Calcolare la ripartizione percentuale delle task per ciascuno dei pilastri WBS.\n3. Implementare le micro-barre a gradiente cromatico con CSS custom properties (--h: X%).\n4. Collegare le animazioni di transizione fluida (cubic-bezier) al montaggio del componente.",
      dontForget: "• Evitare grafici generici con librerie pesanti che appesantiscono il caricamento: usare SVG puro o Canvas leggero.\n• Gestire il caso limite di progetto vuoto (0 task) mostrando 0% senza NaN.",
      resources: "SVG Gauge calculations, CSS Houdini and custom properties for charts.",
      alternatives: "• Grafici a torta tradizionali: difficili da leggere con molti rami e visivamente superati.",
      visuals: "Cerchio luminescente ad alta risoluzione con percentuale grande 40px al centro e barre verticali bento.",
      ideas: "Permettere il click su una barra per filtrare istantaneamente la dashboard sulle sole task di quel pilastro."
    }
  },
  {
    id: "97f90919-61e8-4660-8452-f472bc6ce4f5",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "b93a91e5-87c8-4a43-9a4e-ccf69399724a",
    wbsCode: "1.1.2",
    title: "INTEGRAZIONE CON ALTRE SEZIONI",
    description: "Sincronizzazione coerente tra Dashboard, Studio Rami, Tasks Matrix e Resource Hub per un'esperienza a organismo unico.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Nessuna informazione isolata in silos: ogni dato modificato si riflette ovunque.",
    checklist: [
      { id: "chk-pint-1", text: "Sincronizzazione bidirezionale dello stato dei rami", done: true },
      { id: "chk-pint-2", text: "Supporto deep linking con query parameters URL", done: true },
      { id: "chk-pint-3", text: "Verificato ripristino contesto con tasto 'Indietro' del browser", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Garantire che la Dashboard, lo Studio Rami, la gestione Task e il Resource Hub comunichino fluidamente senza duplicazioni o disallineamenti di stato.",
      features: "• Sincronizzazione bidirezionale: una task modificata in WBS si riflette istantaneamente nella Dashboard e nel Form Progetto.\n• Deep linking con query parameters (es. ?section=projects&tab=panoramica&taskId=X).\n• Navigazione fluida con mantenimento del contesto tra sezioni diverse.",
      procedure: "1. Definire il modello di stato centralizzato in App.tsx (snapshot reale + sandbox overlay).\n2. Sincronizzare gli handler di navigazione handleSectionChange con i query params URL.\n3. Verificare che il tasto 'Indietro' del browser preservi la sezione e il tab attivo.",
      dontForget: "• Nessuna sezione deve mantenere dati duplicati o copie disallineate dello stato globale.",
      resources: "State management architectures, URL-driven state patterns.",
      alternatives: "• Stato isolato per pagina con ricaricamento totale: lento e causa perdita dei dati non salvati.",
      visuals: "Diagramma di flusso che mostra il modello dati unico che alimenta Dashboard, Projects e WBS.",
      ideas: "Aggiungere breadcrumb globale persistente nella barra superiore per orientamento istantaneo."
    }
  },
  {
    id: "576569aa-8b5d-4f05-877a-2dff8b049618",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "97f90919-61e8-4660-8452-f472bc6ce4f5",
    wbsCode: "1.1.2.1",
    title: "Sezioni collegate e interazioni",
    description: "Mappa delle relazioni operative e delle scorciatoie contestuali per saltare tra le 8 sezioni principali.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Collegamenti contestuali diretti che riducono i click dell'utente.",
    checklist: [
      { id: "chk-pxsec-1", text: "Mappa input/output tra sezioni documentata", done: true },
      { id: "chk-pxsec-2", text: "Pulsanti di salto rapido contestuali implementati", done: true },
      { id: "chk-pxsec-3", text: "Notifiche di contesto quando una risorsa viene agganciata", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Mappando con precisione tutti i flussi di navigazione e scambio dati tra le 8 sezioni operative di ORBIT.",
      features: "• Mappa input/output: chi produce i dati (Form, Note, AI Wizard) e chi li consuma (Dashboard, WBS, Resource Hub).\n• Pulsanti di salto rapido (es. 'Apri nel Form', 'Vedi in WBS', 'Mostra nel Canvas').\n• Notifiche di contesto quando una risorsa viene agganciata a una task da un'altra vista.",
      procedure: "1. Censire le 8 sezioni principali e documentare le interazioni reciproche.\n2. Implementare i pulsanti di salto con passaggio di taskId contestuale.\n3. Verificare che l'apertura contestuale selezioni ed evidenzi l'elemento target.",
      dontForget: "• Se un elemento viene eliminato, aggiornare tutti i collegamenti pendenti nelle altre sezioni.",
      resources: "Information Architecture, Cross-functional UI navigation.",
      alternatives: "• Navigazione solo tramite menu laterale: richiede 4 click in più rispetto ai link contestuali diretti.",
      visuals: "Tabella a matrice delle interazioni: riga sorgente, colonna destinazione, tipo di transizione.",
      ideas: "Evidenziazione con bagliore a impulso (pulse) sull'elemento target all'arrivo da un'altra sezione."
    }
  },
  {
    id: "fc7c13ad-ad81-424b-9721-ec2e3135cb17",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "576569aa-8b5d-4f05-877a-2dff8b049618",
    wbsCode: "1.1.2.1.1",
    title: "Test e verifica flussi",
    description: "Collaudo dei percorsi utente inter-sezione per garantire assenza di crash, freeze o perdite di stato.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Verifica che il passaggio rapido tra viste preservi intatto il lavoro dell'utente.",
    checklist: [
      { id: "chk-ptflx-1", text: "Test dello scenario end-to-end Creazione → Form → WBS → Dashboard", done: true },
      { id: "chk-ptflx-2", text: "Zero errori di rendering nella console browser durante i salti", done: true },
      { id: "chk-ptflx-3", text: "Persistenza del contesto al reload di pagina su qualsiasi rotta", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Verificare sistematicamente l'integrità dei percorsi utente tra una sezione e l'altra senza crash, freeze o perdite di stato.",
      features: "• Test di navigazione completa: Creazione task in Wizard → Compilazione scheda nel Form → Verifica avanzamento in Dashboard → Spunta in WBS.\n• Controllo integrità URL e ripristino stato al reload con parametri in query string.\n• Monitoraggio della console browser per zero warning di chiavi React duplicate o state leak.",
      procedure: "1. Scrivere uno script di scenario end-to-end con i passaggi tipici dell'utente.\n2. Eseguire la sequenza verificando che ogni passaggio conservi i dati inseriti.\n3. Simulare refresh di pagina su ciascuna schermata e verificare la corretta ricostruzione del contesto.",
      dontForget: "• Testare cosa succede quando si naviga rapidamente cliccando più sezioni in sequenza prima del termine delle animazioni.",
      resources: "End-to-end testing guidelines, User journey mapping.",
      alternatives: "• Test manuale casuale: non garantisce la copertura di tutti i percorsi critici.",
      visuals: "Matrice di test con spunta verde su tutti i 12 flussi di navigazione inter-sezione.",
      ideas: "Automazione con test headless via Playwright per esecuzione pre-commit."
    }
  },
  {
    id: "1df0e80e-b8a9-4673-a630-f213426e1c6b",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "d0fe0e25-9d2e-4d9e-95bd-eabf542924db",
    wbsCode: "1.2",
    title: "PROJECTS & STUDIO RAMI",
    description: "Ambiente operativo di progettazione gerarchica ad albero e compilazione calma delle schede FORM a 8 sezioni.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Il cuore del metodo ORBIT › FORM: qui si documenta ogni ramo prima e durante lo sviluppo.",
    checklist: [
      { id: "chk-pprj-1", text: "Albero Mappa Progetto con cartelle colorate per livello gerarchico", done: true },
      { id: "chk-pprj-2", text: "Scheda calma a 8 sezioni con salvataggio automatico continuo", done: true },
      { id: "chk-pprj-3", text: "Supporto doppio ambito (Progetto Attivo vs Master PROVA)", done: true }
    ],
    formApproved: true,
    formResourceIds: ["orbit:builtin:coss-primitives"],
    formContent: {
      purpose: "Costituire l'ambiente operativo centrale dove i progetti prendono vita attraverso l'albero gerarchico dei rami e la compilazione delle schede FORM.",
      features: "• Mappa gerarchica ad albero con cartelle espandibili, colori di livello e indicatori di completamento.\n• Scheda di compilazione calma a 8 sezioni (A cosa serve, Funzionalità, Come farlo, Risorse, Alternative, Visivi, Non dimenticare, Note).\n• Supporto doppio ambito: Progetto Utente attivo vs Libreria Master (ORBIT › FORM PROVA).\n• Persistenza istantanea delle modifiche con salvataggio automatico continuo.",
      procedure: "1. Integrare il componente ProjectsWorkspaceView.tsx con selettore a 6 tab operative.\n2. Connettere StudioRamiFormView.tsx come vista di compilazione delle schede.\n3. Implementare il sistema di filtri per stato (Tutte, Da iniziare, In corso, Completate) e ricerca testuale.\n4. Garantire la netta separazione tra i dati del progetto attivo e il template master di riferimento.",
      dontForget: "• Il Form Progetto non deve essere una noiosa lista di input, ma un'area di lettura calma e piacevole (regola Supabase).\n• Proteggere i contenuti contrassegnati come 'Approvati' da modifiche involontarie.",
      resources: "StudioRamiFormView source code, 4-Step FORM Methodology, Supabase Design Guidelines.",
      alternatives: "• Editor markdown piatto stile Obsidian: ottimo per note personali, ma privo della rigida struttura a 4 step necessaria per lo sviluppo guidato.\n• Form a step sequenziali bloccanti: frustrante per chi vuole saltare liberamente tra le sezioni.",
      visuals: "Schermata split-screen: albero cartelle a colori semantici a sinistra e scheda di lettura su sfondo scuro a destra.",
      ideas: "Aggiungere generazione automatica con intelligenza artificiale per completare le sezioni mancanti di un nuovo ramo con 1 click."
    }
  },
  {
    id: "7223b9d0-1c32-4752-9dfd-b4b1df8fbb98",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "d0fe0e25-9d2e-4d9e-95bd-eabf542924db",
    wbsCode: "1.3",
    title: "AI WIZARD & CHAT HANDOFF",
    description: "Co-pilota di intelligenza artificiale per decomporre requisiti in rami WBS e modulo di esportazione contesto per LLM esterni.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Consente di lavorare in sinergia con ChatGPT Plus, Claude o Gemini senza mai perdere il filo.",
    checklist: [
      { id: "chk-pwiz-1", text: "AI Wizard con prompt di decomposizione gerarchica strutturata", done: true },
      { id: "chk-pwiz-2", text: "Bridge Chat Handoff con copia in 1 click negli appunti", done: true },
      { id: "chk-pwiz-3", text: "Verificato rispetto delle regole Obsidian 15px nelle risposte", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Integrare l'intelligenza artificiale come co-pilota di progettazione per decomporre requisiti in rami WBS e scambiare contesto con LLM esterni.",
      features: "• AI Wizard per generazione guidata di nuovi rami con compilazione assistita delle 8 sezioni FORM.\n• Modalità Chat Handoff per esportare in 1 click il contesto completo del progetto verso ChatGPT Plus, Claude o Gemini.\n• Preservazione del ruolo umano: l'AI propone, l'utente revisiona e approva.",
      procedure: "1. Implementare il generatore di prompt strutturato con schema JSON rigido per le risposte.\n2. Connettere il pulsante 'Copia Handoff per Nuova AI' alla Clipboard API del browser con feedback immediato.\n3. Configurare i prompt di sistema per rispettare fedelmente le regole di ORBIT (Obsidian 15px, metodo 4-Step).",
      dontForget: "• Non inserire token segreti, credenziali o dati personali nei prompt esportati.\n• Verificare sempre la correttezza dei rami proposti prima di promuoverli a documentazione ufficiale.",
      resources: "AI Prompt Engineering guide, Clipboard API specifications, Antigravity AI protocols.",
      alternatives: "• Copia-incolla manuale di frammenti di codice: disperde il contesto architetturale complessivo.\n• Integrazione solo via API chiuse: limita la libertà dell'utente di scegliere il modello AI preferito.",
      visuals: "Card AI Wizard con campo prompt in evidenza, selettore modello e modale di handoff con codice formattato.",
      ideas: "Supporto streaming per visualizzare l'albero WBS che si genera in tempo reale durante la risposta dell'AI."
    }
  },

  // =========================================================================
  // MACRO 2: 2 ARCHITETTURA & RISORSE
  // =========================================================================
  {
    id: "eafe5aa2-7104-4530-ab08-5f9e25d2218b",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: null,
    wbsCode: "2",
    title: "ARCHITETTURA & RISORSE",
    description: "Fondamenta tecniche, infrastruttura di persistenza, dipendenze esterne e catalogo delle risorse operative collegate.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Garantisce che il software poggi su modelli dati solidi, isolamento deterministico e zero dipendenze inutili.",
    checklist: [
      { id: "chk-parc-1", text: "Mappati i 5 pilastri tecnici (DB, API, Sicurezza, Struttura, MCP)", done: true },
      { id: "chk-parc-2", text: "Definiti schemi TypeScript rigorosi e contratti dati", done: true },
      { id: "chk-parc-3", text: "Catalogo risorse agganciato e indicizzato senza duplicati", done: true }
    ],
    formApproved: true,
    formResourceIds: ["orbit:builtin:coss-primitives"],
    formContent: {
      purpose: "Definire le fondamenta tecniche, l'infrastruttura di persistenza, le dipendenze esterne e i protocolli di sicurezza dell'intero sistema.",
      features: "• Mappa dei 5 pilastri tecnici: Database/Storage, API/Servizi, Sicurezza, Struttura Codice, Dipendenze MCP.\n• Schemi contrattuali validati (TypeScript interfaces, JSON Schema, SQL DDL).\n• Gestione unificata delle risorse collegate tramite il Resource Hub (zero duplicati).",
      procedure: "1. Identificare i requisiti di archiviazione dati e scegliere la tecnologia di persistenza idonea.\n2. Definire i contratti di interfaccia tra frontend, backend e servizi esterni.\n3. Stabilire le regole di isolamento delle porte (es. 5777) e protezione dei segreti.\n4. Centralizzare tutte le librerie e gli asset utilizzati nel catalogo risorse.",
      dontForget: "• Documentare le scelte architetturali prima di procedere con la stesura del codice applicativo.\n• Verificare la sostenibilità delle dipendenze esterne (licenze open source, manutenzione attiva).",
      resources: "Software Architecture Patterns, Clean Architecture guidelines, 12-Factor App methodology.",
      alternatives: "• Sviluppo non documentato (ad-hoc): genera debito tecnico immediato e impossibilità di manutenzione a distanza di settimane.",
      visuals: "Diagramma architetturale a blocchi con flussi dati tra storage, runtime, API esterne e client UI.",
      ideas: "Generazione automatica del diagramma architetturale in formato Mermaid a partire dallo stato WBS."
    }
  },
  {
    id: "13c9e6bb-8e3b-4c55-905e-f00e004a75be",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "eafe5aa2-7104-4530-ab08-5f9e25d2218b",
    wbsCode: "2.1",
    title: "DATABASE E STORAGE",
    description: "Modellazione dello storage dati: snapshot read-only, layer di overlay sandbox reattivo e predisposizione a PostgreSQL.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Persistenza sicura senza perdite accidentali di dati al reload.",
    checklist: [
      { id: "chk-pdb-1", text: "Definiti schemi RealProject, RealTask, StudioProjectData", done: true },
      { id: "chk-pdb-2", text: "Separazione netta tra dati read-only e modifiche sandbox utente", done: true },
      { id: "chk-pdb-3", text: "Esportazione e backup snapshot in formato JSON", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Capire dove vivono i dati del progetto, come vengono salvati in modo sicuro, come si fa un backup e come evitare perdite accidentali durante lo sviluppo.",
      features: "• Persistenza affidabile senza perdita silenziosa di dati al refresh.\n• Validazione degli schemi dei dati (TypeScript + JSON Schema) per prevenire corruzioni.\n• Strategia di backup/export chiara (es. snapshot JSON o dump SQL) prima di modifiche strutturali.",
      procedure: "1. Identifica le entità chiave del progetto e le loro relazioni (es. Progetti, Task, Note, Risorse).\n2. Scegli lo storage più adatto alla fase attuale (localStorage per prototipo sandbox, SQLite/PostgreSQL per produzione).\n3. Definisci i tipi TypeScript rigorosi per ogni entità.\n4. Implementa il sistema di overlay/salvataggio con fallback sui dati predefiniti in sola lettura.\n5. Crea una funzione di export JSON per scaricare lo stato completo in qualsiasi momento.",
      dontForget: "• Non salvare mai credenziali o chiavi API nel database locale o in chiaro nel browser.\n• Gestire sempre la migrazione dei dati quando si modificano i campi di una tabella o di un JSON.",
      resources: "TypeScript Handbook, PostgreSQL Docs, LocalStorage API MDN.",
      alternatives: "• Database cloud remoto obbligatorio: scartato per la fase locale per consentire lavoro 100% offline.\n• File JSON + LocalStorage (adottato): reattività istantanea, zero configurazione e portabilità totale.",
      visuals: "Visualizzatore tabelle con schemi DDL PostgreSQL formattati e contatori record in tempo reale.",
      ideas: "Aggiungere sincronizzazione automatica crittografata su cloud opzionale per lavoro multi-dispositivo."
    }
  },
  {
    id: "97f26d36-e0f0-4a8d-b0ee-6c39a34bc6ad",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "eafe5aa2-7104-4530-ab08-5f9e25d2218b",
    wbsCode: "2.2",
    title: "API E SERVIZI",
    description: "Progettazione dei contratti REST e OpenAPI per esportazione snapshot, webhook e comunicazione con server locali ed esterni.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Contratti di interfaccia chiari e disaccoppiati.",
    checklist: [
      { id: "chk-papi-1", text: "Definiti endpoint /api/orbit-777/snapshot e /api/chatgpt/stage", done: true },
      { id: "chk-papi-2", text: "Specifica OpenAPI 3.0 documentata per integrazioni esterne", done: true },
      { id: "chk-papi-3", text: "Gestione rigorosa degli errori con codici HTTP semantici", done: true }
    ],
    formApproved: true,
    formResourceIds: ["orbit:builtin:contracts-docs"],
    formContent: {
      purpose: "Progettare integrazioni pulite, affidabili e sostituibili con servizi locali o esterni, evitando blocchi quando un endpoint è irraggiungibile.",
      features: "• Contratti input/output chiari e validati con specifiche OpenAPI.\n• Gestione esplicita di timeout, errori di rete e fallback offline.\n• Endpoint documentati per dialogare con agenti AI e runtime di sviluppo.",
      procedure: "1. Elenca i servizi esterni necessari e definisci i contratti di payload in formato JSON.\n2. Implementa i mock locali per testare la UI anche senza connessione internet attiva.\n3. Aggiungi middleware di gestione errori globale per catturare risposte non conformi.\n4. Verifica i tempi di risposta con strumenti di benchmark (curl o Postman).",
      dontForget: "• Non bloccare l'interfaccia utente durante le chiamate di rete: usare sempre stati di caricamento asincroni.\n• Isolare le chiamate alle API dietro un layer di servizio dedicato per facilitare il testing.",
      resources: "OpenAPI Specification, REST API Design Rulebook, Fetch API MDN.",
      alternatives: "• Chiamate fetch dirette sparse nei componenti React: scartate perché creano codice caotico e ingestibile.\n• Client API tipizzato centralizzato (adottato): garantisce type-safety e manutenibilità.",
      visuals: "Documentazione interattiva Swagger/OpenAPI con elenco endpoint e pulsanti di test esecuzione.",
      ideas: "Aggiungere supporto per WebSocket per notifiche push in tempo reale tra agenti concorrenti."
    }
  },
  {
    id: "4a971d88-75c6-48ec-b1fb-46a29eb4901f",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "eafe5aa2-7104-4530-ab08-5f9e25d2218b",
    wbsCode: "2.3",
    title: "SICUREZZA & ISOLAMENTO",
    description: "Protocolli di sicurezza: isolamento porta 5777, sanitizzazione input utente, blocco schede approvate e protezione credenziali.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Protezione preventiva di dati e operazioni irreversibili fin dalla progettazione.",
    checklist: [
      { id: "chk-psec-1", text: "Porta 5777 vincolata su localhost con strictPort attivo", done: true },
      { id: "chk-psec-2", text: "Sanitizzazione stringhe HTML/Markdown per prevenire XSS", done: true },
      { id: "chk-psec-3", text: "Meccanismo di blocco (Lock) sulle schede FORM approvate", done: true }
    ],
    formApproved: true,
    formResourceIds: ["orbit:builtin:contracts-docs"],
    formContent: {
      purpose: "Proteggere dati, credenziali e operazioni irreversibili fin dalla progettazione, evitando falle comuni su localhost, API e integrazioni AI.",
      features: "• Controllo rigoroso degli input (validazione + sanitizzazione URL/HTML).\n• Meccanismo di blocco (Form Approved Lock) per impedire modifiche involontarie a schede validate.\n• Segreti e chiavi API isolati in variabili d'ambiente locali, mai inclusi nei backup o nei log.",
      procedure: "1. Verificare dove transitano token, chiavi API e dati personali nel flusso applicativo.\n2. Controllare che il server locale accetti solo richieste autorizzate da localhost.\n3. Valida tutti i payload in ingresso con schema strict per rigettare campi non previsti.\n4. Proteggi ogni azione distruttiva con finestre di conferma o cestino ripristinabile.",
      dontForget: "• Controllare il file .gitignore prima di ogni commit su repository pubblici.\n• Non fidarsi mai di stringhe HTML o prompt esterni senza sanitizzazione preventiva.",
      resources: "OWASP Top 10 Guidelines, Content Security Policy docs.",
      alternatives: "• Nessuna protezione in locale con l'idea di pensarci dopo: porta a leak di credenziali e perdite di dati disastrose.",
      visuals: "Lucchetto verde di protezione su schede approvate e modale di allerta rossa su azioni distruttive.",
      ideas: "Integrazione con scanner SAST automatico per rilevare segreti hardcodati prima della build."
    }
  },
  {
    id: "8a6ea2ce-3f74-4b53-b0eb-9b48c66e5f1b",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "eafe5aa2-7104-4530-ab08-5f9e25d2218b",
    wbsCode: "2.4",
    title: "STRUTTURA DEL SISTEMA",
    description: "Organizzazione modulare del codice sorgente: separazione netta tra componenti UI, servizi logici, contratti dati e stili.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Codice ordinato e prevedibile: chiunque apre il progetto trova subito il file responsabile.",
    checklist: [
      { id: "chk-pstr-sys-1", text: "Cartelle organizzate per dominio (components, data, types, styles)", done: true },
      { id: "chk-pstr-sys-2", text: "Componenti modulari sotto le 500 righe per massima leggibilità", done: true },
      { id: "chk-pstr-sys-3", text: "Zero dipendenze circolari tra moduli TypeScript", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Tenere il codice ordinato, modulare e facile da modificare mesi dopo: sapere sempre con esattezza in quale file mettere le mani senza rompere il resto.",
      features: "• Separazione netta tra Modello dati (types.ts), Dati statici (data/), Viste UI (components/) e Stili (styles.css).\n• Architettura a componenti indipendenti e riutilizzabili con responsabilità singola (Single Responsibility).\n• Gestione trasparente del routing SPA senza dipendenze router esterne pesanti.",
      procedure: "1. Organizzare la directory src/ secondo lo schema ufficiale ORBIT 777.\n2. Raggruppare i componenti per vista funzionale (Overview, Projects, StudioRami, GlobalSidebar).\n3. Isolare i tipi condivisi in types.ts ed esportarli esplicitamente con keyword 'type'.\n4. Verificare tramite build l'assenza di dipendenze circolari o import ridondanti.",
      dontForget: "• Non creare file 'monolite' da 2000 righe: estrarre sottomoduli quando una sezione cresce troppo.\n• Mantenere i nomi dei file identici ai nomi dei componenti esportati.",
      resources: "Clean Architecture by Robert C. Martin, React File Structure Best Practices.",
      alternatives: "• Tutti i componenti in un'unica cartella piatta: ingestibile appena l'app supera i 10 componenti.",
      visuals: "Albero directory sorgente pulito con gerarchia src/components, src/data, src/types chiaramente evidenziata.",
      ideas: "Aggiungere file index.ts barrel per esportazioni pulite a livello di modulo."
    }
  },
  {
    id: "d4e56598-be58-45fa-b4aa-7aa6965ecaa3",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "eafe5aa2-7104-4530-ab08-5f9e25d2218b",
    wbsCode: "2.5",
    title: "DIPENDENZE MCP & LIBRERIE UI",
    description: "Gestione delle librerie esterne open source, delle icone e dei server Model Context Protocol per estendere le capacità del software.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Selezione rigorosa delle sole dipendenze essenziali: zero pacchetti non utilizzati o pesanti.",
    checklist: [
      { id: "chk-pmcp-1", text: "Icone unificate con lucide-react (nessuna libreria duplicata)", done: true },
      { id: "chk-pmcp-2", text: "Primitive UI leggere (COSS UI) per componenti complessi", done: true },
      { id: "chk-pmcp-3", text: "Server MCP configurati e testati per interazione AI", done: true }
    ],
    formApproved: true,
    formResourceIds: ["orbit:builtin:lucide-icons", "orbit:builtin:coss-primitives"],
    formContent: {
      purpose: "Governare le librerie esterne, i pacchetti npm e i server Model Context Protocol (MCP) per estendere le funzionalità senza appesantire il bundle.",
      features: "• Selezione rigorosa di componenti UI open source (Lucide Icons, COSS UI, Radix primitives).\n• Connessione e monitoraggio server MCP (Postgres, GitHub, Filesystem, Memory).\n• Controllo licenze e verifica dimensioni bundle (zero pacchetti non utilizzati).",
      procedure: "1. Censire tutte le dipendenze nel file package.json.\n2. Configurare i connettori MCP in mcp.json con percorsi ed endpoint validati.\n3. Eseguire audit periodico delle vulnerabilità tramite npm audit.\n4. Verificare l'impatto sul bundle con visualizzatore di chunk Rollup/Vite.",
      dontForget: "• Preferire sempre primitive leggere e componibili rispetto a suite UI monolitiche pesanti.\n• Non committare mai token di accesso MCP o credenziali nei file di configurazione pubblici.",
      resources: "Model Context Protocol documentation, Bundlephobia, NPM Registry.",
      alternatives: "• Sviluppo da zero di tutti i componenti: richiede mesi di lavoro inutile. Scelta adottata: librerie aperte e standardizzate.",
      visuals: "Tabella riepilogativa delle dipendenze con versione, dimensione, licenza e stato di integrazione MCP.",
      ideas: "Aggiungere health check automatico all'avvio per verificare la risposta dei server MCP configurati."
    }
  },

  // =========================================================================
  // MACRO 3: 3 AUTOMAZIONI & WORKFLOW
  // =========================================================================
  {
    id: "41ec2912-8822-4a0b-80fb-40cfa9c2a6e9",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: null,
    wbsCode: "3",
    title: "AUTOMAZIONI & WORKFLOW",
    description: "Orchestrazione delle pipeline operative secondo il metodo 4-Step FORM: Struttura, Risorse, Automazioni ed Esecuzione controllata.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Automatizzare i passaggi ripetitivi garantendo sempre la supervisione e l'approvazione umana.",
    checklist: [
      { id: "chk-pauto-1", text: "Definito il flusso 4-Step FORM per ogni sviluppo", done: true },
      { id: "chk-pauto-2", text: "Meccanismo di blocco (Approval Lock) attivo prima dell'esecuzione", done: true },
      { id: "chk-pauto-3", text: "Tracciabilità delle azioni eseguite dagli agenti AI", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Automatizzare i passaggi ripetitivi e sfruttare l’AI giusta per ogni fase, mantenendo il controllo umano con il metodo 4-Step FORM (Proposta → Revisione → Approvazione → Esecuzione → Verifica).",
      features: "• Pipeline trasparente a 4 stadi senza salti nel buio.\n• Task Builder interattivo per creare rami strutturati in meno di 10 secondi.\n• Registro delle decisioni architetturali confermate.",
      procedure: "1. Identifica le attività manuali ripetitive nello sviluppo del progetto.\n2. Definisci il flusso logico del workflow dal trigger alla verifica finale.\n3. Configura le regole di validazione umana obbligatorie prima della scrittura del codice.\n4. Testa l'automazione su un caso reale a basso rischio prima di estenderla a tutto il sistema.",
      dontForget: "• L'AI deve essere un acceleratore e mai un decisore solitario sulle scelte architetturali.\n• Registrare sempre gli esiti dei workflow per retrospettive e miglioramento continuo.",
      resources: "Workflow Automation Patterns, Human-in-the-Loop AI Architecture.",
      alternatives: "• Automazione totale senza supervisione: causa allucinazioni del codice e distruzione di file funzionanti.\n• Sviluppo 100% manuale senza automazioni: lento e incline a dimenticanze.",
      visuals: "Schema del flusso operativo a 4 step con icone di approvazione verde neon e log di avanzamento.",
      ideas: "Aggiungere trigger schedulati per eseguire audit di qualità del codice ogni notte."
    }
  },
  {
    id: "1df0e80e-b8a9-4673-a630-f213426e1c6c",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "41ec2912-8822-4a0b-80fb-40cfa9c2a6e9",
    wbsCode: "3.1",
    title: "WORKFLOW (AI WIZARD & BUILDER)",
    description: "Flusso di creazione e raffinamento guidato dei rami WBS tramite il modale interattivo e il motore di generazione assistita.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Creazione rapida di nuovi rami con compilazione guidata delle 8 sezioni FORM.",
    checklist: [
      { id: "chk-pwbld-1", text: "Modale TaskBranchBuilderModal integrato e accessibile", done: true },
      { id: "chk-pwbld-2", text: "Validazione codice WBS per prevenire duplicati", done: true },
      { id: "chk-pwbld-3", text: "Precompilazione assistita delle sezioni Purpose e Features", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Consentire la nascita di nuovi rami di progetto attraverso un processo guidato che impedisce la creazione di cartelle vuote o prive di scopo.",
      features: "• Modale a 4 step con selezione nodo genitore, codice WBS automatico, titolo e priorità.\n• Generazione automatica di schede FORM con bozza delle sezioni fondamentali.\n• Inserimento istantaneo nell'albero attivo senza ricaricare la pagina.",
      procedure: "1. Cliccare '+ Crea Task / Rami' dalla topbar o dall'albero Studio Rami.\n2. Selezionare il nodo padre o inserire un nuovo macro-ramo L1/L2.\n3. Compilare Titolo, Scopo e Priorità.\n4. Cliccare 'Crea Ramo' per salvare la nuova entità nel sandbox overlay.",
      dontForget: "• Non creare task foglia senza associare un ramo genitore logico.\n• Mantenere titoli brevi e orientati all'azione concreta (es. 'Configurare X' invece di 'X').",
      resources: "TaskBranchBuilderModal source, Modal UX Patterns.",
      alternatives: "• Creazione rapida con solo titolo: comoda ma produce cartelle dimenticate prive di documentazione.",
      visuals: "Modale elegante con tema scuro, bordo neon verde e campo di testo per l'obiettivo.",
      ideas: "Pulsante 'Genera con AI' per compilare automaticamente tutti i campi partendo da una singola frase dell'utente."
    }
  },
  {
    id: "70fa6721-3950-42fe-b56e-81e5927ad159",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "1df0e80e-b8a9-4673-a630-f213426e1c6c",
    wbsCode: "3.1.1",
    title: "Workflow Modifica Dashboard",
    description: "Procedura standardizzata per modificare, aggiungere o riordinare widget nella dashboard senza rischiare regressioni visive.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Zero layout shift e preservazione delle proporzioni Bento su monitor desktop.",
    checklist: [
      { id: "chk-pvdash-1", text: "Documentata la modifica nel Form prima di toccare il CSS", done: true },
      { id: "chk-pvdash-2", text: "Verificato adattamento su griglia bento a 3 colonne", done: true },
      { id: "chk-pvdash-3", text: "Collaudato lo stato vuoto e il caricamento dei nuovi dati", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Guidare l'evoluzione della Dashboard assicurando che ogni modifica ai widget rispetti la gerarchia visiva, i contrasti a 15px e la densità compatta.",
      features: "• Checklist pre-modifica: scopo del widget, dati sorgente, proporzioni griglia.\n• Test isolato del componente nel Design Lab prima dell'integrazione nel cruscotto principale.\n• Verifica di non rottura dell'occupazione 100vh a pieno schermo.",
      procedure: "1. Aprire la scheda WBS del widget da modificare in Studio Rami.\n2. Definire cosa cambia nelle sezioni Funzionalità e Come farlo.\n3. Implementare la modifica nel componente React isolato.\n4. Verificare nel browser a 1440x900 e 1920x1080 la perfetta aderenza alla griglia Bento.",
      dontForget: "• Non allargare un widget a discapito della leggibilità di quelli adiacenti.\n• Verificare sempre il comportamento con testi lunghi o numeri a più cifre.",
      resources: "CSS Grid layout guide, BentoGrids responsive patterns.",
      alternatives: "• Modifica diretta sul codice in produzione: altissimo rischio di rompere la griglia per tutti i componenti.",
      visuals: "Schema a griglia con le coordinate dei widget e il calcolo delle proporzioni (span 1, span 2).",
      ideas: "Pannello di configurazione live per attivare/disattivare widget tramite switch."
    }
  },
  {
    id: "b4ba91d1-671c-40f9-a292-b430d4370db1",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "70fa6721-3950-42fe-b56e-81e5927ad159",
    wbsCode: "3.1.1.1",
    title: "Gestione Aggiornamenti & Layout",
    description: "Protocollo per applicare modifiche di impaginazione, calibrare i gap (8px/12px) e prevenire sfasamenti o spazi morti.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Regola ferrea: 100% altezza schermo occupata senza bande nere o scrollbar esterne.",
    checklist: [
      { id: "chk-pupd-1", text: "Mantenuti i gap compatti a 8px o 12px", done: true },
      { id: "chk-pupd-2", text: "Verificato flex: 1 su contenitori scrollabili interni", done: true },
      { id: "chk-pupd-3", text: "Zero overflow-x orizzontale imprevisto", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Mantenere l'integrità geometrica del layout Bento durante l'aggiunta o la rimozione di elementi informativi.",
      features: "• Regola 100vh senza scrolling accidentale dell'intero body.\n• Gap compatti a 8px/12px tra i blocchi per massimizzare lo spazio utile.\n• Scrollbar interne personalizzate ultra-sottili (4px) visibili solo al passaggio del mouse.",
      procedure: "1. Impostare height: 100vh e overflow: hidden sul contenitore radice.\n2. Assegnare flex: 1 e overflow-y: auto ai pannelli che contengono liste di dati.\n3. Calibrare i media query per tablet e laptop senza spezzare le proporzioni delle card.",
      dontForget: "• Mai usare margini inferiori fissi che spingono il contenuto fuori dallo schermo.\n• Verificare il layout sia con finestra massimizzata che a finestra ridotta.",
      resources: "CSS Flexible Box Layout, Modern Responsive Viewports.",
      alternatives: "• Pagine a scorrimento infinito verticale: adatte a blog, sconsigliate per cruscotti operativi desktop.",
      visuals: "Screenshot a 1440x900 con 100% dell'area occupata e bordi allineati al millimetro.",
      ideas: "Aggiungere uno zoom visuale per adattare l'interfaccia a display molto piccoli (13 pollici)."
    }
  },
  {
    id: "170da6d8-8ec0-410a-8c4d-93f4439062a5",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "41ec2912-8822-4a0b-80fb-40cfa9c2a6e9",
    wbsCode: "3.2",
    title: "APPROVAZIONE & BLOCCO SCHEDE",
    description: "Meccanismo di protezione (Approval Lock) per contrassegnare come definitive le schede validate e prevenire sovrascritture accidentali.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Punto di passaggio fondamentale prima di passare all'esecuzione del codice con le AI.",
    checklist: [
      { id: "chk-pappr-1", text: "Pulsante 'Segna Approvato' con lucchetto verde e disabilitazione textarea", done: true },
      { id: "chk-pappr-2", text: "Possibilità di sblocco esplicito con click su 'Approvato (Protetto)'", done: true },
      { id: "chk-pappr-3", text: "Persistenza dello stato formApproved nel sandbox overlay", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Formalizzare la decisione umana: una volta che lo scopo, le funzionalità e la procedura di un ramo sono chiariti, la scheda viene sigillata per guidare lo sviluppo.",
      features: "• Toggle 'Segna Approvato' / 'Approvato (Protetto)' con icona a lucchetto.\n• Disabilitazione automatica dei campi di modifica del testo quando la scheda è protetta.\n• Indicatore visivo di approvazione nella mappa dell'albero per identificare i rami pronti all'azione.",
      procedure: "1. Rivedere le 8 sezioni della scheda FORM per verificare completezza e coerenza.\n2. Cliccare il pulsante 'Segna Approvato' nella testata della scheda.\n3. Verificare che l'attributo formApproved: true sia salvato nello stato sandbox.\n4. In caso di modifiche successive, sbloccare esplicitamente prima di editare i testi.",
      dontForget: "• Non avviare la stesura del codice prima che la scheda sia stata approvata.\n• Non lasciare schede a metà con campi vuoti o testi clonati generici.",
      resources: "Governance and Quality Gates in Software Engineering.",
      alternatives: "• Schede sempre aperte a modifica libera: causa continue modifiche volanti e perdita dei requisiti concordati.",
      visuals: "Pulsante con lucchetto verde smeraldo/lime e badge 'Approvato (Protetto)' in cima alla scheda.",
      ideas: "Aggiungere firma digitale o timestamp dell'utente che ha effettuato l'approvazione."
    }
  },
  {
    id: "576569aa-8b5d-4f05-877a-2dff8b049619",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "41ec2912-8822-4a0b-80fb-40cfa9c2a6e9",
    wbsCode: "3.3",
    title: "AI AGENT · Assegnazione ed esecuzione",
    description: "Delega controllata di compiti di sviluppo a modelli AI (Antigravity, Codex, ChatGPT) con input briefs precisi e criteri di successo.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "L'AI riceve la scheda FORM approvata come specifica e produce il codice corrispondente.",
    checklist: [
      { id: "chk-pagent-1", text: "Brief di assegnazione generato direttamente dalla scheda FORM", done: true },
      { id: "chk-pagent-2", text: "Definiti i criteri di completamento oggettivi (es. 0 errori build)", done: true },
      { id: "chk-pagent-3", text: "Revisione umana obbligatoria prima del merge o della chiusura", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Delegare in modo sicuro ed efficiente l'implementazione del codice ad agenti AI autonomi, fornendo loro il contesto esatto senza ambiguità.",
      features: "• Generazione prompt operativa: unione di Scopo, Funzionalità, File target e Vincoli di stile.\n• Assegnazione del ruolo (Architect, Frontend Developer, DevOps) in base al tipo di task.\n• Verifica automatizzata dell'output dell'agente prima di dichiarare chiusa l'attività.",
      procedure: "1. Selezionare la task approvata da assegnare all'agente.\n2. Generare il brief contestualizzato utilizzando i dati delle 8 sezioni FORM.\n3. Lanciare l'agente o incollare il prompt nella sessione dedicata.\n4. Revisionare i diff di codice prodotti e verificare la compilazione con npm run build.",
      dontForget: "• Mai delegare compiti all'AI con istruzioni vaghe di 1 riga: la scheda FORM è il contratto di lavoro.\n• Verificare sempre il rendering reale nel browser dopo che l'agente ha terminato.",
      resources: "Autonomous Agent Delegation patterns, Prompt Engineering for Code Generation.",
      alternatives: "• Richieste informali in chat libera: generano codice incoerente e regressioni continue.",
      visuals: "Pannello di assegnazione con badge dell'agente prescelto e visualizzatore del brief inviato.",
      ideas: "Integrazione con subagent background di Antigravity per esecuzione asincrona e notifica al completamento."
    }
  },

  // =========================================================================
  // MACRO 4: 4 TEST & VERIFICHE
  // =========================================================================
  {
    id: "c7343e4f-3351-4e98-8978-b2d260cc9b16",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: null,
    wbsCode: "4",
    title: "TEST & VERIFICHE",
    description: "Strategia di controllo qualità complessiva: validazione funzionale, test di integrazione, sicurezza del codice e collaudo finale.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Avere la certezza matematica e visiva che il sistema funzioni prima di considerare chiuso il lavoro.",
    checklist: [
      { id: "chk-ptst-1", text: "Type check TypeScript e build di produzione con 0 errori", done: true },
      { id: "chk-ptst-2", text: "Verifica visiva dal vivo nel browser su monitor reale", done: true },
      { id: "chk-ptst-3", text: "Controllo persistenza dati e assenza di regressioni sui temi", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Avere la certezza matematica e visiva che il sistema funzioni davvero prima di chiudere un lavoro, evitando regressioni su ciò che già funzionava.",
      features: "• Pipeline di verifica multilivello: type check, test automatici, verifica visiva e controllo sicurezza.\n• Controllo visivo reale nel browser (desktop + ridimensionamento + 5 temi).\n• Verifica rigorosa della persistenza dopo reload forzato della pagina.",
      procedure: "1. Esegui build TypeScript/production (npm run build) e assicurati 0 errori.\n2. Lancia la suite di test verificando 0 fallimenti.\n3. Apri la schermata reale nel browser e testa click, salvataggi, reload e stati vuoti.\n4. Controlla la console del browser (0 errori runtime) e la leggibilità del testo a 15px.",
      dontForget: "• Un codice che compila NON basta: controllare sempre l'interfaccia dal vivo nel browser.\n• Verificare che i dati salvati sopravvivano al refresh della pagina.",
      resources: "Software Testing Best Practices, Continuous Integration Guidelines.",
      alternatives: "• Test manuali occasionali e non documentati: lasciano passare bug silenti fino all'utente finale.",
      visuals: "Console terminale pulita con build completata con successo e 0 errori di runtime.",
      ideas: "Configurare GitHub Actions o hook pre-commit per bloccare i commit se la build fallisce."
    }
  },
  {
    id: "520836a6-58c4-426b-9d2b-7e4b0ff6b214",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "c7343e4f-3351-4e98-8978-b2d260cc9b16",
    wbsCode: "4.1",
    title: "TEST FUNZIONALI",
    description: "Collaudo unitario dei singoli componenti: pulsanti, switcher, calcolo percentuali, filtri e interazioni utente.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Verifica puntuale che ogni controllo interattivo risponda come previsto dalle specifiche.",
    checklist: [
      { id: "085bdc52-74d6-4352-bc87-ce56067230b4", text: "Verificato funzionamento di tutti i bottoni e checkbox", done: true },
      { id: "3b76079c-a8f9-4832-94f9-132f3970c171", text: "Formula calcolo percentuale validata su casi limite (0 task, 100% task)", done: true },
      { id: "b4624bba-6cbf-4b6e-9587-2a9bf91dd4d6", text: "Switcher di vista e selettori tema operativi", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Garantire che ogni singolo elemento interattivo dell'interfaccia (pulsanti, input, switch, checkbox) risponda in modo immediato e corretto.",
      features: "• Test isolato di componenti UI (bottoni, pill, modal, selettori di tema e font).\n• Validazione delle formule matematiche di calcolo avanzamento e conteggio elementi.\n• Gestione corretta degli stati disabilitati quando le schede sono protette da lock.",
      procedure: "1. Identificare tutti i bottoni e controlli attivi nella schermata.\n2. Cliccare su ciascun controllo e verificare che lo stato si aggiorni visivamente.\n3. Testare le combinazioni estreme (es. deselezionare tutte le task o selezionarle tutte).\n4. Controllare che non ci siano warning o errori sollevati nella console sviluppatore.",
      dontForget: "• Non dare per scontato che un pulsante funzioni solo perché ha uno stile CSS accattivante.\n• Verificare sempre gli stati di hover e focus con la tastiera (accessibilità).",
      resources: "React Component Testing, Unit Testing best practices.",
      alternatives: "• Nessun test funzionale: porta a rilasciare pulsanti morti o funzioni incomplete.",
      visuals: "Report di test con spunta verde su ciascun componente interattivo testato.",
      ideas: "Aggiungere test unitari automatizzati con Vitest per tutte le funzioni helper di calcolo."
    }
  },
  {
    id: "b62df5a1-8a14-49a9-85f6-a0aa351475fc",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "c7343e4f-3351-4e98-8978-b2d260cc9b16",
    wbsCode: "4.2",
    title: "TEST INTEGRAZIONE",
    description: "Verifica della comunicazione fluida tra moduli diversi: aggiornamento simultaneo di WBS, Dashboard, Form e LocalStorage.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Certificazione che il sistema si comporti come un organismo unico e coerente.",
    checklist: [
      { id: "8588acca-bdff-4ef7-9017-678f5472e8ae", text: "Modifica di una task nel Form aggiorna istantaneamente la Dashboard", done: true },
      { id: "697c8185-6ac7-4f68-b446-00c707f60db1", text: "Sincronizzazione bidirezionale tra albero cartelle e schede lettura", done: true },
      { id: "3215498e-0326-4075-abf4-ba7b00039801", text: "Persistenza delle patch verificata dopo chiusura e riapertura browser", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Accertare che l'interazione tra componenti indipendenti non crei conflitti di stato, dati disallineati o problemi di sincronizzazione.",
      features: "• Verifica del flusso dati: Azione Utente → Modifica Sandbox → Aggiornamento Store → Re-render sincrono di tutte le viste collegate.\n• Controllo della coerenza tra albero WBS, scheda FORM attiva e diagramma radiale dell'ecosistema.\n• Test di persistenza della cache locale tramite LocalStorage API.",
      procedure: "1. Modificare il titolo o una sezione di una task in Studio Rami.\n2. Passare alla vista Overview e verificare che la metrica o la card mostri subito il dato aggiornato.\n3. Aprire gli strumenti di sviluppo (Application tab) e verificare il JSON memorizzato in localStorage.\n4. Ricaricare la pagina (Cmd+R / F5) e confermare che tutti i dati persistano esattamente.",
      dontForget: "• Verificare che l'aggiornamento di una task figlia aggiorni la percentuale del ramo padre.\n• Verificare che lo switch di tema non resetti i dati non salvati nella sessione attiva.",
      resources: "Integration Testing Patterns, Browser Storage debugging.",
      alternatives: "• Test solo sui singoli pezzi: non scopre mai i bug di comunicazione tra viste diverse.",
      visuals: "Schermate affiancate prima e dopo la modifica che attestano la sincronizzazione perfetta.",
      ideas: "Aggiungere un indicatore visivo discreto 'Salvataggio completato' in tempo reale."
    }
  },
  {
    id: "2953e1f4-2bd6-4f19-9d40-94dae599636c",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "c7343e4f-3351-4e98-8978-b2d260cc9b16",
    wbsCode: "4.3",
    title: "TEST SICUREZZA",
    description: "Verifica dei protocolli di protezione: sanitizzazione degli input, isolamento di rete e prevenzione fughe di segreti.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Blindatura preventiva contro vulnerabilità e modifiche distruttive accidentali.",
    checklist: [
      { id: "7b414dc8-5a66-480c-bde8-544e560d3c85", text: "Nessun segreto, token API o credenziale memorizzato nei file pubblici", done: true },
      { id: "91fa5016-91d0-4e8b-8706-a3fd663598b1", text: "Input di testo e URL sanitizzati contro iniezioni XSS", done: true },
      { id: "b707ee2d-f105-404f-9510-98ea4315566d", text: "Azioni distruttive protette da conferma esplicita", done: true }
    ],
    formApproved: true,
    formResourceIds: ["orbit:builtin:contracts-docs"],
    formContent: {
      purpose: "Proteggere dati, credenziali e operazioni irreversibili fin dalla progettazione, evitando falle comuni su localhost, API e integrazioni AI.",
      features: "• Controllo rigoroso degli input (validazione + sanitizzazione URL/HTML).\n• Conferma esplicita prima di eliminazioni definitive o azioni distruttive.\n• Segreti isolati e mai scritti nei log o nei backup.",
      procedure: "1. Verifica dove transitano token, chiavi API e dati personali nel codice.\n2. Controlla che il server locale accetti solo richieste autorizzate da localhost/sessione valida.\n3. Valida tutti i payload in ingresso con schema strict per prevenire iniezioni.\n4. Proteggi ogni azione distruttiva con finestre di conferma o cestino ripristinabile.",
      dontForget: "• Controllare il file .gitignore prima di ogni commit su repository pubblici.\n• Non fidarsi mai di URL o HTML esterni senza validazione preventiva.",
      resources: "OWASP Top 10 Guidelines, Secure Coding Practices.",
      alternatives: "• Sicurezza ignorata in fase locale: causa furti di chiavi API e distruzione accidentale di archivi.",
      visuals: "Report di audit sicurezza con zero vulnerabilità rilevate e segreti protetti.",
      ideas: "Configurare script di controllo pre-commit per scansionare chiavi API nel codice."
    }
  },
  {
    id: "7845f228-03bf-4929-a23f-cf8fed5c0d84",
    projectId: "cb1ff930-b3a8-41a8-9313-ac56ba261fb6",
    parentId: "c7343e4f-3351-4e98-8978-b2d260cc9b16",
    wbsCode: "4.4",
    title: "COLLAUDO FINALE",
    description: "Verifica finale prima del rilascio: certificazione 0 errori di build, piena occupazione 100vh dello schermo e coerenza stilistica.",
    priority: "Media",
    status: "Completato",
    progressPercentage: 100,
    owner: "ORBIT FORM Master",
    notes: "Firma ufficiale di completamento: il sistema rispetta ogni vincolo architetturale e visivo.",
    checklist: [
      { id: "dc13576b-dbfa-4c43-8254-e5ebae345391", text: "Build di produzione completata con successo (0 errori)", done: true },
      { id: "b6a55c3d-c3d7-4478-b799-9f2ff0761236", text: "Verificato layout 100vh a tutto schermo senza spazi morti", done: true },
      { id: "a8dbc605-6f38-46dd-b00e-b38d22a1ca57", text: "Verifica visiva su tutti i 5 temi operativi (incluso Cosmic Lime)", done: true }
    ],
    formApproved: true,
    formResourceIds: [],
    formContent: {
      purpose: "Certificare in modo definitivo che il sistema software risponda pienamente a tutte le specifiche di progetto, funzioni senza difetti e sia pronto all'uso quotidiano.",
      features: "• Compilazione di produzione rapida (sotto a 1 secondo) con rollup e vite.\n• Verifica dell'occupazione al 100% dell'altezza dello schermo (100vh) senza dead spaces o vuoti neri.\n• Collaudo incrociato su tutti i 5 temi con verifica del contrasto e della leggibilità.",
      procedure: "1. Lanciare npm run build e verificare che l'esito sia 0 errori e bundle ottimizzato.\n2. Aprire l'applicazione a pieno schermo (1440x900 e 1920x1080) su browser reale.\n3. Navigare attraverso tutte le sezioni verificando l'assenza di salti o scroll accidentali.\n4. Provare lo switcher dei temi e confermare l'armonia cromatico-visiva su ciascuno.",
      dontForget: "• Non rilasciare mai senza aver provato l'interfaccia nel browser reale su display desktop.\n• Controllare che la versione di release corrisponda a quanto dichiarato in package.json.",
      resources: "Software Release Checklist, Production Readiness Standards.",
      alternatives: "• Rilascio frettoloso senza collaudo finale: espone subito l'utente a difetti di gioventù e frustrazione.",
      visuals: "Terminale con build superata in 829ms e screenshot a pieno schermo verificato.",
      ideas: "Aggiungere badge di stato 'Release Certificata' nella finestra delle informazioni di sistema."
    }
  }
];

// Read compiled JSON
let compiledData = {};
if (fs.existsSync(compiledJsonPath)) {
  compiledData = JSON.parse(fs.readFileSync(compiledJsonPath, 'utf8'));
}

compiledData.provaTasks = PROVA_TASKS;
fs.writeFileSync(compiledJsonPath, JSON.stringify(compiledData, null, 2), 'utf8');
console.log('Successfully updated provaTasks in compiled JSON!');

// Read fallback
let fallbackRaw = fs.readFileSync(fallbackTsPath, 'utf8');
const firstBrace = fallbackRaw.indexOf('{');
const lastBrace = fallbackRaw.lastIndexOf('}');
const jsonString = fallbackRaw.substring(firstBrace, lastBrace + 1);
const fallbackObj = JSON.parse(jsonString);

// Separate non-prova tasks from prova tasks
const nonProvaTasks = fallbackObj.tasks.filter(t => t.projectId !== 'cb1ff930-b3a8-41a8-9313-ac56ba261fb6');
fallbackObj.tasks = [...nonProvaTasks, ...PROVA_TASKS];

const newFileContent = `// ORBIT 777 EXCLUSIVE WORKSPACE SNAPSHOT (Only ORBIT 777 project + PROVA for ORBIT > FORM)
export const REAL_WORKSPACE_FALLBACK: any = ${JSON.stringify(fallbackObj, null, 2)};
`;

fs.writeFileSync(fallbackTsPath, newFileContent, 'utf8');
console.log('Successfully updated provaTasks in realSnapshotFallback.ts!');
console.log('Total PROVA tasks written with 100% full quality:', PROVA_TASKS.length);
