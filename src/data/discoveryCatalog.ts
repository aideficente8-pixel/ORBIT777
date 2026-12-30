import type { CatalogResource, ResourceDiscoveryCommand, ResourceDiscoveryMeta } from '../types';

type Seed = readonly [
  name: string,
  url: string,
  kind: string,
  category: string,
  projects: readonly string[],
  score: number | null,
  description: string,
  process: string,
  output: string,
  openSource?: boolean
];

const T = ['SIGNALS trade'] as const;
const D = ['ORBIT777', 'FORMA', 'PERSONAL OS'] as const;
const O = ['ORBIT777'] as const;
const A = ['ORBIT777', 'AI WIZARD', 'AI GUARDIAN'] as const;
const P = ['PERSONAL OS'] as const;
const I = ['ORBIT777', 'FORMA', 'PERSONAL OS', 'CRASHSCOPE'] as const;

// Public resource references only. Proposed project associations are not
// evidence of installation, approval, or actual use in a project.
// Includes all 89 canonical seeds plus unique public additions verified from
// the shared screenshot/video discovery archive (zero personal data).
const SEEDS: readonly Seed[] = [
  // ── 01 · Trading quantitativo (15 canoniche + 6 da archivio Drive) ────────
  ['Freqtrade','https://github.com/freqtrade/freqtrade','repo','Trading quantitativo',T,95,'Bot crypto con backtesting, dry-run e FreqAI.','Confrontare strategie su dati storici, separando training e test; simulare ordini.','Report di rendimento, drawdown e costi in simulazione.',true],
  ['CCXT','https://github.com/ccxt/ccxt','library','Trading quantitativo',T,95,'Libreria di API unificate per exchange crypto.','Verificare mercati supportati, rate limit e accesso a dati pubblici; usare sandbox se disponibile.','Adattatore dati e ordini simulati.',true],
  ['TradingAgents','https://github.com/TauricResearch/TradingAgents','repo','Trading quantitativo',T,90,'Framework di ricerca finanziaria multi-agente.','Eseguire analisi su dati di prova e confrontarle con baseline deterministiche.','Report di analisi tracciabile, non un ordine automatico.',true],
  ['NautilusTrader','https://github.com/nautechsystems/nautilus_trader','repo','Trading quantitativo',T,90,'Motore event-driven per backtest ed esecuzione.','Valutare replay, costi, slippage e compatibilità dei feed.','Confronto riproducibile delle strategie.',true],
  ['Microsoft RD-Agent','https://github.com/microsoft/RD-Agent','repo','Trading quantitativo',T,90,'Framework per ricerca e sperimentazione AI.','Verificare il workflow quantitativo, i dataset e la separazione tra ricerca e test.','Esperimenti documentati con metriche verificabili.',true],
  ['Alpaca MCP','https://github.com/alpacahq/alpaca-mcp-server','mcp','Trading quantitativo',T,90,'Server MCP per l’accesso alle API Alpaca.','Verificare disponibilità, permessi e account paper; impedire ordini reali durante il test.','Connessione e ordini esclusivamente simulati.'],
  ['OpenBB / OpenBQ','https://github.com/openbq-org/OpenBB','repo','Trading quantitativo',T,85,'Piattaforma di ricerca e accesso a dati finanziari (URL/org openbq-org/OpenBB da verificare rispetto al repo ufficiale OpenBB).','Verificare repository ufficiale, org GitHub, licenza e provider dati prima di qualsiasi integrazione.','Catalogo di fonti e adattatori dati (da verificare).'],
  ['Qlib','https://github.com/microsoft/qlib','repo','Trading quantitativo',T,85,'Piattaforma di ricerca quantitativa e machine learning.','Preparare dati senza leakage e valutare modelli out-of-sample.','Metriche di ricerca e confronto con baseline.',true],
  ['TA-Lib Python','https://github.com/TA-Lib/ta-lib-python','library','Trading quantitativo',T,85,'Indicatori tecnici per serie storiche.','Verificare dipendenze native e confrontare risultati con dati di riferimento.','Indicatori riproducibili.',true],
  ['AI Hedge Fund','https://github.com/virattt/ai-hedge-fund','repo','Trading quantitativo',T,80,'Esempio educativo di analisi azionaria con agenti AI.','Studiare architettura e testare le ipotesi senza denaro reale.','Analisi confrontabile con una baseline.',true],
  ['LEAN','https://github.com/QuantConnect/Lean','repo','Trading quantitativo',T,80,'Motore di trading algoritmico multi-asset.','Valutare dati, runtime e costi realistici dei backtest.','Report multi-asset in ambiente simulato.',true],
  ['Hummingbot','https://github.com/hummingbot/hummingbot','repo','Trading quantitativo',T,75,'Framework crypto per strategie tra cui market making.','Studiare connettori, rischio inventario e simulazione prima dell’uso.','Valutazione dei rischi operativi.',true],
  ['PyPortfolioOpt','https://github.com/PyPortfolio/PyPortfolioOpt','library','Trading quantitativo',T,75,'Libreria di ottimizzazione del portafoglio.','Confrontare vincoli, stime di rischio e stabilità out-of-sample.','Allocazioni teoriche e analisi di sensibilità.',true],
  ['yfinance','https://github.com/ranaroussi/yfinance','library','Trading quantitativo',T,70,'Libreria per dati finanziari Yahoo Finance.','Verificare limiti e termini d’uso, qualità e copertura dei dati.','Dataset di ricerca, non feed operativo garantito.',true],
  ['Machine Learning for Trading','https://github.com/stefan-jansen/machine-learning-for-trading','repo','Trading quantitativo',T,70,'Esempi educativi di machine learning quantitativo.','Studiare notebook e replicare gli esperimenti con dati controllati.','Notebook riproducibili e checklist di validazione.'],
  ['NostalgiaForInfinity','https://github.com/iterativv/NostalgiaForInfinity','repo','Trading quantitativo',T,85,'Strategia plug-in open source per Freqtrade.','Verificare compatibilità con la versione Freqtrade e testare in dry-run su dati out-of-sample.','Benchmark di strategia in simulazione.',true],
  ['Finviz','https://finviz.com','website','Trading quantitativo',T,85,'Screener finanziario intraday, heatmap settoriali e segnali di mercato.','Usare come riferimento per filtri di liquidità, volume insolito e struttura screener.','Shortlist titoli e parametri di screening.'],
  ['Binance Trade Bot','https://github.com/ccxt/binance-trade-bot','repo','Trading quantitativo',T,80,'Bot crypto open source eseguibile via Docker per Binance.','Ispezionare logica di rotazione, commissioni e limiti API esclusivamente in modalità simulata.','Valutazione architetturale e rischi.',true],
  ['OpenTrader','https://github.com/Open-Trader/opentrader','repo','Trading quantitativo',T,80,'Bot crypto self-hosted con interfaccia grafica per strategie DCA e Grid.','Verificare requisiti Docker, connettori exchange e simulazione paper prima di qualsiasi test.','Prototipo locale di gestione DCA/Grid.',true],
  ['CloddsBot','https://github.com/alsk1992/CloddsBot','repo','Trading quantitativo',T,75,'Agente AI open source sperimentale orientato al trading.','Audire codice, dipendenze e gestione rischio senza chiavi API reali.','Report di fattibilità e sicurezza.',true],
  ['PyCryptoBot','https://github.com/whittlem/pycryptobot','repo','Trading quantitativo',T,75,'Bot crypto open source in Python con configurazione modulare.','Analizzare indicatori integrati e simulare su storico prima di considerare l’uso.','Confronto baseline su strategie semplici.',true],

  // ── 02 · Design UI & Animazioni (15 canoniche + 10 da archivio Drive) ─────
  ['Unslop','https://github.com/heydamir/unslop','skill','Design UI',D,95,'Riferimento per ridurre il look generico delle interfacce AI.','Verificare istruzioni e applicare una revisione su una copia visiva.','Diff estetico con gerarchia, contrasto e densità migliorati.'],
  ['Diagram Design','https://github.com/cathrynlavery/diagram-design','skill','Design UI',O,95,'Riferimento per progettare diagrammi HTML e SVG.','Valutare pattern di nodi e connettori senza sostituire la navigazione esistente.','Prototipo di diagramma leggibile.'],
  ['UI/UX Pro Max','https://github.com/nextlevelbuilder/ui-ux-pro-max-skill','skill','Design UI',D,95,'Skill di ricerca e progettazione UI/UX.','Confrontare i pattern con il design system e testare accessibilità.','Proposta di UI coerente con i vincoli del prodotto.'],
  ['Archify','https://github.com/tt-a1i/archify','repo','Design UI',O,90,'Riferimento per diagrammi architetturali.','Verificare formato, interattività e integrazione con il motore dei nodi esistente.','Schema di architettura utilizzabile.'],
  ['Hallmark','https://github.com/Nutlope/hallmark','skill','Design UI',D,90,'Skill per revisione e miglioramento estetico.','Verificare le istruzioni e confrontare schermate prima e dopo.','Audit visivo con controllo delle regressioni.'],
  ['Interface Skills','https://github.com/jakubkrehel/skills','skill','Design UI',D,90,'Riferimenti per tipografia e rifinitura UI.','Applicare regole di allineamento e leggibilità su un componente isolato.','Checklist di tipografia e dettaglio UI.'],
  ['Impeccable','https://github.com/pbakaus/impeccable','skill','Design UI',D,90,'Skill di rifinitura e audit di interfacce.','Verificare sovrapposizioni con le skill esistenti e provare un audit mirato.','Proposta di correzioni misurabili.'],
  ['Emil Kowalski Skills','https://github.com/emilkowalski/skills','skill','Design UI',D,90,'Pattern di design engineering e interazione.','Valutare micro-interazioni, reduced motion e prestazioni.','Animazioni accessibili e controllate.'],
  ['OpenUI','https://github.com/thesysdev/openui','repo','Design UI',D,85,'Interfacce generative tramite AI.','Provare una card generativa con dati dimostrativi e schema validato.','Prototipo di risposta visiva, senza accesso in scrittura.'],
  ['Taste Skill','https://github.com/Leonxlnx/taste-skill','skill','Design UI',D,85,'Riferimenti per direzione estetica delle interfacce.','Confrontare output con contrasto e densità del design system.','Linee guida visive mirate.'],
  ['Logo Design','https://github.com/kaankiziltug/logo-design-skill','skill','Design UI',D,85,'Riferimenti e workflow per identità visiva.','Verificare licenze degli asset e creare varianti originali.','Logo e favicon candidati.'],
  ['Website Cloner','https://github.com/JCodesMore/ai-website-cloner-template','repo','Design UI',D,80,'Template per studiare e riprodurre layout.','Usare solo riferimenti autorizzati e dati dimostrativi.','Prototipo di layout senza copiare dati o marchi.'],
  ['Stitch Skills','https://github.com/google-labs-code/stitch-skills','skill','Design UI',D,80,'Workflow di design con Google Stitch.','Verificare integrazione e formati di esportazione.','Bozza di design pronta per revisione.'],
  ['Frontend Slides','https://github.com/zarazhangrui/frontend-slides','skill','Design UI',O,70,'Riferimento per presentazioni HTML.','Valutare portabilità e accessibilità delle slide.','Presentazione tecnica riproducibile.'],
  ['Scroll World','https://github.com/oso95/scroll-world','repo','Design UI',O,70,'Riferimento per esperienze animate durante lo scroll.','Verificare prestazioni e reduced motion prima dell’uso.','Demo separata di un’interazione.'],
  ['GSAP','https://gsap.com','library','Design UI',D,90,'Libreria JavaScript professionale per animazioni UI, timeline e scroll.','Valutare licenza, peso bundle e supporto prefers-reduced-motion su un componente isolato.','Micro-animazioni fluide e controllate.'],
  ['Motion (Framer Motion)','https://motion.dev','library','Design UI',D,90,'Libreria di animazioni per React e web con supporto motion-ai.','Verificare compatibilità con React 19 e prestazioni su liste/card prima di adottare.','Transizioni di layout e componenti animati.',true],
  ['Anatomy','https://github.com/wheresryan22/anatomy','skill','Design UI',O,85,'Skill per illustrazioni isometriche SVG/WebGL interattive di sistemi e macchine.','Verificare compatibilità browser e peso shader su una scheda dimostrativa.','Diagramma isometrico interattivo.',true],
  ['Anime.js','https://animejs.com','library','Design UI',D,85,'Motore leggero e flessibile per animazioni JavaScript su DOM e SVG.','Confrontare con Motion/CSS nativo su un prototipo isolato.','Animazione leggera a basso overhead.',true],
  ['Lenis','https://lenis.darkroom.engineering','library','Design UI',D,85,'Libreria open source per smooth scrolling fluido nel browser.','Testare compatibilità con contenitori scrollabili annidati e accessibilità tastiera.','Scorrimento fluido controllato.',true],
  ['React Bits','https://reactbits.dev','library','Design UI',D,85,'Raccolta di componenti React creativi e animati pronti da adattare.','Verificare dipendenze CSS/Tailwind e adattare i token cromatici al tema attivo.','Componenti UI riutilizzabili.',true],
  ['Bklit','https://bklit.com','website','Design UI',D,80,'Componenti grafici minimali per dashboard (linee, barre, donut).','Esaminare leggibilità, contrasto dark-mode e accessibilità dei grafici.','Riferimento per widget metriche e KPI.'],
  ['Scrolltide','https://scrolltide.co','website','Design UI',D,80,'Raccolta di 5 template scroll-driven (Parrot, Scowlby, Helix, Verdant, Naiade) con prompt front-end.','Studiare struttura dei prompt e tempistiche scroll-driven su una pagina demo isolata.','Prototipo di landing page animata.'],
  ['Theatre.js','https://github.com/theatre-js/theatre','library','Design UI',D,80,'Strumento di motion design per web con timeline visuale per Three.js e HTML/SVG.','Valutare integrazione con Vite e impatto sul bundle prima di introdurlo.','Sequenza animata controllata da timeline.',true],
  ['SVG.js','https://github.com/svgdotjs/svg.js','library','Design UI',D,75,'Libreria JavaScript leggera (MIT, zero dipendenze) per creare e animare SVG.','Testare su un widget vettoriale o diagramma leggero.','Grafica SVG programmatica.',true],
  ['Userlytics','https://www.userlytics.com','service','Design UI',D,70,'Piattaforma di UX testing e ricerca con panel di partecipanti.','Valutare costi e scenari di usabilità quando un prodotto è pronto per test esterni.','Report di usabilità con insight utenti.'],

  // ── 03 · Agenti e QA, Ricerca, Media, Automazioni, Produttività (canoniche + Drive)
  ['Superpowers','https://github.com/obra/superpowers','skill','Agenti e QA',A,null,'Workflow strutturato per agenti di sviluppo.','Confrontare pianificazione, test e regole del repository.','Procedura di lavoro con verifiche.'],
  ['gstack','https://github.com/garrytan/gstack','skill','Agenti e QA',A,null,'Workflow e ruoli per agenti di sviluppo.','Verificare compatibilità con gli agenti e isolare le fasi utili.','Checklist di sviluppo e revisione.'],
  ['Graphify','https://github.com/Graphify-Labs/graphify','mcp','Agenti e QA',A,null,'Mappa di codice e knowledge graph.','Verificare configurazione locale e interrogare un grafo di esempio.','Mappa delle dipendenze documentata.'],
  ['GitHub CLI','https://cli.github.com','service','Agenti e QA',I,null,'Interfaccia da terminale per repository, branch e PR.','Verificare autenticazione e permessi minimi.','Flusso Git con review.'],
  ['Vercel','https://vercel.com','service','Infrastruttura',I,null,'Piattaforma di build e deploy web.','Valutare costi, ambiente preview e segreti; non pubblicare senza approvazione.','Piano di hosting verificato.'],
  ['Playwright','https://github.com/microsoft/playwright','library','Agenti e QA',I,null,'Automazione e test end-to-end nel browser.','Eseguire test isolati su pagine e flussi critici.','Report E2E e screenshot di regressione.',true],
  ['Codex','https://openai.com/codex/','ai-agent','Agenti e QA',A,null,'Agente di sviluppo e revisione codice.','Definire branch, autorizzazioni, test e handoff.','Modifica verificabile tramite PR.'],
  ['Claude HUD','https://github.com/jarrodwatts/claude-hud','repo','Agenti e QA',A,null,'Riferimento per osservabilità della sessione di un agente.','Verificare compatibilità con il runtime e dati mostrati.','Telemetria locale utile alla revisione.'],
  ['Figma','https://www.figma.com','service','Design UI',D,null,'Progettazione, prototipi e design system.','Definire componenti e prototipi prima del codice.','Design verificabile.'],
  ['HyperFrames','https://github.com/heygen-com/hyperframes','repo','Media',O,null,'Riferimento per generazione video da HTML.','Verificare rendering, licenza e runtime.','Video dimostrativo.'],
  ['Remotion','https://www.remotion.dev','library','Media',O,null,'Video programmabili con React.','Verificare condizioni di licenza e render di un esempio.','Video di demo o documentazione.'],
  ['FFmpeg','https://ffmpeg.org','service','Media',O,null,'Elaborazione e conversione audio/video.','Verificare build e codec necessari.','File multimediale convertito.',true],
  ['Higgsfield','https://higgsfield.ai','service','Media',O,null,'Generazione di contenuti visivi e video AI.','Verificare costi e condizioni d’uso degli output.','Media dimostrativi.'],
  ['Perplexity','https://www.perplexity.ai','service','Ricerca',A,null,'Ricerca assistita da AI con fonti.','Verificare fonti primarie e distinguere fatti da ipotesi.','Brief di ricerca citato.'],
  ['Claude in Chrome','https://claude.com/chrome','ai-agent','Agenti e QA',A,null,'Automazione assistita nel browser.','Verificare disponibilità, permessi e limiti di azione.','Flusso browser controllato.'],
  ['Firecrawl','https://github.com/firecrawl/firecrawl','service','Ricerca',A,null,'Estrazione di contenuto web strutturato.','Verificare termini delle fonti, costi e qualità del parsing.','Dati web verificabili.'],
  ['Apify','https://apify.com','service','Automazioni',A,null,'Piattaforma di estrazione e automazione web.','Valutare attori, costi, rate limit e autorizzazioni.','Workflow di raccolta dati controllato.'],
  ['last30days','https://github.com/mvanhorn/last30days-skill','skill','Ricerca',A,null,'Skill di ricerca di tendenze recenti.','Verificare copertura temporale e fonti originali.','Riepilogo di trend con limiti espliciti.'],
  ['Gemini','https://gemini.google.com','ai-agent','Ricerca',A,null,'Modelli AI multimodali e ricerca.','Confrontare output e costi su un campione.','Risultati confrontabili.'],
  ['Humanizer','https://github.com/blader/humanizer','skill','Ricerca',O,null,'Riferimento per revisione e naturalezza dei testi.','Verificare istruzioni e preservare significato e fonti.','Testo revisionato.'],
  ['Metricool','https://metricool.com','service','Media',O,null,'Pianificazione e analisi dei social.','Verificare account, costi e permessi prima di collegare canali.','Piano editoriale.'],
  ['GPT Image','https://platform.openai.com/docs/guides/image-generation','service','Media',D,null,'Generazione di immagini mediante AI.','Valutare licenze, costi e risoluzione con contenuti di prova.','Asset visivi dimostrativi.'],
  ['Nano Banana','https://ai.google.dev/gemini-api/docs/image-generation','service','Media',D,null,'Generazione e modifica immagini Gemini.','Verificare modello disponibile, costi e condizioni.','Varianti visive di prova.'],
  ['ElevenLabs','https://elevenlabs.io','service','Media',P,null,'Generazione e sintesi vocale.','Valutare costi, licenze e consenso per eventuali voci.','Audio dimostrativo.'],
  ['Puppeteer','https://github.com/puppeteer/puppeteer','library','Agenti e QA',I,null,'Automazione e rendering browser.','Confrontare con Playwright su un caso riproducibile.','Screenshot o test di navigazione.',true],
  ['Google Drive','https://drive.google.com','service','Produttività',I,null,'Archivio e condivisione documenti.','Definire permessi e separare file pubblici da privati.','Archivio organizzato.'],
  ['Granola','https://www.granola.ai','service','Produttività',P,null,'Assistente per note di riunione.','Verificare consenso, gestione dati e integrazioni.','Note strutturate.'],
  ['Whisper','https://github.com/openai/whisper','repo','Media',P,null,'Modello di trascrizione audio.','Valutare accuratezza, lingue e runtime locale.','Trascrizione verificabile.',true],
  ['Python','https://www.python.org','library','Infrastruttura',I,null,'Runtime per automazioni, ricerca e analisi.','Isolare ambienti e dipendenze.','Script riproducibili.',true],
  ['Notion','https://www.notion.so','service','Produttività',['ORBIT777','PERSONAL OS'],null,'Gestione della conoscenza e task.','Confrontare API e modello dati con il workspace esistente.','Flusso documentale senza duplicare fonti di verità.'],
  ['Gmail','https://mail.google.com','service','Automazioni',P,null,'Gestione email e workflow di inbox.','Definire autorizzazioni e filtri di lettura, senza invii automatici.','Flusso inbox controllato.'],
  ['Google Calendar','https://calendar.google.com','service','Automazioni',P,null,'Calendari e pianificazione.','Verificare sincronizzazione e conferma delle modifiche.','Agenda integrata.'],
  ['Slack','https://slack.com','service','Automazioni',O,null,'Comunicazione e notifiche di team.','Verificare canali, permessi e frequenza delle notifiche.','Flusso di aggiornamento.'],
  ['Zapier','https://zapier.com','service','Automazioni',['ORBIT777','PERSONAL OS'],null,'Automazioni tra servizi.','Definire trigger, limiti e conferme prima delle azioni.','Workflow con log e controlli.'],
  ['Caveman','https://github.com/JuliusBrussee/caveman','skill','Agenti e QA',A,null,'Riferimento per output sintetici degli agenti.','Valutare chiarezza e perdita di contesto sui report tecnici.','Stile conciso senza perdere decisioni.'],
  ['find-skills','https://skills.sh','skill','Agenti e QA',A,null,'Catalogo di skill per agenti.','Verificare autore, codice e provenienza prima di installare.','Shortlist di skill.'],
  ['Node.js','https://nodejs.org','library','Infrastruttura',I,null,'Runtime JavaScript per strumenti e applicazioni.','Verificare versione richiesta e lockfile.','Ambiente di esecuzione coerente.',true],
  ['Ollama','https://github.com/ollama/ollama','repo','Agenti e QA',A,null,'Runtime di modelli AI locali.','Valutare hardware, licenze dei modelli e latenza.','Inferenza locale di prova.',true],

  // ── Nuove risorse AI / Agent / MCP / Produttività dall'archivio 121 file ──
  ['Ponytail','https://github.com/DietrichGebert/ponytail','skill','Agenti e QA',A,90,'Ruleset per agenti di coding orientato a scrivere solo il codice strettamente necessario riducendo token e complessità.','Esaminare le 7 regole di controllo prima di applicarle su un task pilota.','Diff più compatti e minor consumo di token.',true],
  ['Everything Claude Code (ECC)','https://github.com/affaan-m/ECC','skill','Agenti e QA',A,90,'Agent harness completo con skill, memoria, sicurezza e comandi di review (/plan, /code-review, /security-scan).','Verificare sovrapposizioni con AGENTS.md e isolare solo i moduli utili.','Checklist operativa per agenti di sviluppo.',true],
  ['Chrome DevTools MCP','https://github.com/ChromeDevTools/chrome-devtools-mcp','mcp','Agenti e QA',I,90,'Server MCP ufficiale di Chrome DevTools per debug UI, performance, network e accessibility audit.','Verificare stato del plugin locale e permessi browser prima di usarlo nei test.','Audit DOM, rete, LCP e accessibilità riproducibile.',true],
  ['NVIDIA SkillSpector','https://docs.nvidia.com/skills/','service','Agenti e QA',A,90,'Scanner di sicurezza per ispezionare skill di agenti AI (istruzioni nascoste, permessi eccessivi, codice non dichiarato) prima dell’installazione.','Eseguire la scansione su ogni nuova skill esterna prima di approvarla.','Report di sicurezza pre-installazione.'],
  ['FreeLLMAPI','https://github.com/tashfeenahmed/freellmapi','repo','Agenti e QA',A,85,'Aggregatore open source di provider LLM gratuiti dietro un unico endpoint /v1 compatibile OpenAI con routing e failover.','Verificare termini d’uso dei provider, privacy dei dati e limiti di quota prima di testare.','Gateway locale per test non sensibili.',true],
  ['oh-my-claudecode (OMC)','https://github.com/Yeachan-Heo/oh-my-claudecode','skill','Agenti e QA',A,85,'Estensione modulare di comandi e workflow per Claude Code.','Leggere il repository e confrontare con le regole locali prima di adottare moduli.','Shortlist di comandi compatibili.',true],
  ['Anydoc (Firecrawl)','https://github.com/firecrawl/anydoc','library','Ricerca',A,85,'Libreria Rust ad alta velocità (Node.js, Python, WASM) per convertire Word, PPT, Excel, EPUB, CSV e PDF in Markdown.','Testare conversione su documenti di prova non sensibili e verificare accuratezza tabelle.','Pipeline affidabile Documenti → Markdown.',true],
  ['Agent Reach','https://github.com/Panniantong/Agent-Reach','skill','Ricerca',A,85,'Strumento per consentire agli agenti AI di leggere fonti esterne (X, Reddit, YouTube, pagine protette) in formato pulito.','Verificare permessi, termini delle piattaforme e limiti di rate prima di testare.','Raccolta fonti strutturate per la ricerca.',true],
  ['Karpathy Skills','https://github.com/multica-ai/andrej-karpathy-skills','skill','Agenti e QA',A,85,'Raccolta sintetica di regole di coding ispirate a Karpathy per ridurre errori degli agenti.','Confrontare con le linee guida del progetto e valutare l’adozione selettiva.','Regole di qualità codice per agenti.',true],
  ['Agent Skills (Addy Osmani)','https://github.com/addyosmani/agent-skills','skill','Agenti e QA',A,85,'Set di skill strutturate (/spec, /plan) per guidare agenti di coding dalla specifica al rilascio.','Testare il flusso /spec → /plan su una feature isolata senza modificare main.','Specifiche e piani verificabili.',true],
  ['Paperclip','https://github.com/paperclipai/paperclip','repo','Agenti e QA',A,85,'App self-hosted MIT per coordinare team di agenti AI (Claude Code, Codex, Cursor) con ruoli, budget e coda ticket.','Confrontare con Artemis e ORBIT777 per valutare pattern utili senza duplicare orchestratori.','Analisi comparativa di orchestrazione.',true],
  ['Unlimited-OCR (Baidu)','https://github.com/baidu/Unlimited-OCR','repo','Ricerca',A,80,'Repository open source di Baidu per riconoscimento ottico del testo ad alta copertura.','Valutare requisiti hardware, licenza e qualità OCR su documenti di prova.','Pipeline OCR locale verificata.',true],
  ['Task Observer','https://github.com/rebelytics/one-skill-to-rule-them-all','skill','Agenti e QA',A,80,'Skill che osserva i workflow ricorrenti dell’utente per generare bozze di file SKILL.md.','Verificare privacy dei log osservati e revisionare sempre le skill generate prima di salvarle.','Bozze di skill riutilizzabili.',true],
  ['Lemo-Opuscar','https://lemomo-ai.github.io/lemo-opuscar','website','Media',O,75,'Vetrina di 66 stili/prompt cinematografici riutilizzabili in 11 categorie generati via codice.','Esplorare gli stili come riferimento per direzione artistica e prompt strutturati.','Libreria di riferimenti stilistici.'],
  ['AITmpl','https://aitmpl.com','website','Agenti e QA',A,75,'Raccolta di template e configurazioni pronte per agenti AI e Claude Code.','Ispezionare i template in sola lettura e adattarli alle regole di AGENTS.md.','Modelli di configurazione verificati.'],

  // ── 04 · Alternative Open Source & Produttività (6 canoniche + 5 Drive) ───
  ['AppFlowy','https://github.com/AppFlowy-IO/AppFlowy','repo','Produttività',O,null,'Workspace open source come riferimento organizzativo.','Studiare struttura delle note e portabilità dati.','Pattern riutilizzabili senza migrare il workspace.',true],
  ['OpenWhispr','https://github.com/OpenWhispr/openwhispr','repo','Produttività',P,null,'Riferimento per dettatura e trascrizione vocale offline con Whisper/Parakeet.','Verificare privacy, runtime e accuratezza.','Prova di dettatura locale.',true],
  ['OpenProject','https://github.com/opf/openproject','repo','Produttività',O,null,'Piattaforma di gestione progetti.','Studiare dipendenze, ricorrenze e viste senza sostituire il prodotto.','Pattern organizzativi confrontati.',true],
  ['Cal.com','https://github.com/calcom/cal.com','repo','Produttività',P,null,'Pianificazione e prenotazione appuntamenti.','Verificare licenza, calendario e hosting.','Prototipo di integrazione calendario.',true],
  ['Chatwoot','https://github.com/chatwoot/chatwoot','repo','Automazioni',O,null,'Piattaforma di comunicazione e assistenza multi-canale.','Valutare hosting, canali e protezione dati.','Schema di inbox multi-canale.',true],
  ['Cap','https://github.com/CapSoftware/Cap','repo','Media',O,null,'Registrazione dello schermo open source.','Verificare formato, licenza e protezione dei contenuti registrati.','Registrazione dimostrativa.',true],
  ['VoiceStudio','https://github.com/debpalash/VoiceStudio','repo','Media',P,85,'Alternativa open source locale (AGPL-3.0) a ElevenLabs per clonazione vocale, doppiaggio e trascrizione offline.','Verificare requisiti GPU/CPU, licenza AGPL e qualità audio su campioni di prova.','Sintesi vocale locale senza crediti cloud.',true],
  ['Open Generative AI','https://github.com/Anil-matcha/Open-Generative-AI','repo','Media',O,85,'Studio creativo open source self-hosted (MIT) con oltre 400 modelli per immagini, video, audio e 3D.','Verificare requisiti hardware e licenze dei singoli modelli prima del deployment locale.','Ambiente creativo locale di prova.',true],
  ['OpenSEO','https://github.com/every-app/open-seo','repo','Ricerca',O,80,'Alternativa open source (MIT) a Semrush/Ahrefs per rank tracking, backlink e audit SEO.','Valutare configurazione locale e fonti dati su un sito pubblico autorizzato.','Report SEO senza abbonamento SaaS.',true],
  ['F*CKSIGNUPS','https://fucksignups.com','website','Produttività',O,80,'Directory di 198 strumenti open source utilizzabili direttamente nel browser senza registrazione (Excalidraw, drawDB, Graphite).','Consultare la directory quando serve una utility web immediata e senza account.','Tool rapido privo di lock-in.',true],
  ['Effekseer','https://github.com/effekseer/Effekseer','repo','Media',O,70,'Tool open source multipiattaforma per effetti particellari 2D e 3D con export sprite sheet.','Verificare export WebGL/sprite per eventuali asset grafici o animazioni.','Asset particellari esportabili.',true],
  ['Natron','https://github.com/NatronGitHub/Natron','repo','Media',O,70,'Compositor VFX open source a nodi con plugin OpenFX e scripting Python.','Valutare solo per compositing video avanzato o automazioni VFX locali.','Pipeline compositing open source.',true],

  // ── 05 · Infrastruttura & Stack Web (15 canoniche + 5 da archivio Drive) ──
  ['Cursor','https://cursor.com','ai-agent','Agenti e QA',A,null,'Editor con assistenza AI.','Confrontare workflow con gli agenti esistenti e i vincoli Git.','Valutazione di produttività.'],
  ['GitHub','https://github.com','service','Infrastruttura',I,null,'Hosting e collaborazione su repository.','Verificare visibilità, branch e protezioni.','Flusso di versione controllato.'],
  ['Next.js','https://nextjs.org','library','Infrastruttura',I,null,'Framework React per applicazioni web.','Valutare necessità reali prima di migrare un frontend Vite.','Confronto architetturale.'],
  ['MongoDB','https://www.mongodb.com','service','Infrastruttura',I,null,'Database documentale.','Confrontare persistenza, costi e migrazione con il database esistente.','Decisione architetturale documentata.'],
  ['Prisma','https://www.prisma.io','library','Infrastruttura',I,null,'Toolkit per accesso a database e migrazioni.','Verificare database supportati e rischi di migrazione.','Prova su schema isolato.'],
  ['Google Cloud','https://cloud.google.com','service','Infrastruttura',I,null,'Servizi cloud e autenticazione.','Valutare IAM, costi e gestione dei segreti.','Piano di integrazione controllato.'],
  ['Cloudflare','https://www.cloudflare.com','service','Infrastruttura',I,null,'Rete, DNS e servizi edge (Workers, R2, KV).','Valutare necessità, DNS e sicurezza senza cambiare configurazioni.','Schema di hosting.'],
  ['Railway','https://railway.com','service','Infrastruttura',I,null,'Hosting di applicazioni e database.','Confrontare costi, regioni e persistenza.','Valutazione di hosting.'],
  ['Resend','https://resend.com','service','Infrastruttura',I,null,'API email transazionali.','Verificare domini, limiti e consenso prima di inviare.','Flusso email di test.'],
  ['Paddle','https://www.paddle.com','service','Infrastruttura',I,null,'Piattaforma di pagamenti per software.','Valutare condizioni, costi e flusso sandbox.','Piano di fatturazione.'],
  ['Umami','https://github.com/umami-software/umami','repo','Infrastruttura',I,null,'Analisi web orientata alla privacy.','Verificare dati raccolti e necessità di consenso.','Dashboard analitica di prova.',true],
  ['Google Search Console','https://search.google.com/search-console','service','Infrastruttura',I,null,'Monitoraggio indicizzazione e ricerca organica.','Usare solo su siti pubblici autorizzati.','Report di indicizzazione.'],
  ['Sentry','https://sentry.io','service','Infrastruttura',I,null,'Monitoraggio errori applicativi.','Configurare redazione dati e ambiente di prova.','Report errori senza dati personali.'],
  ['PostHog','https://posthog.com','service','Infrastruttura',I,null,'Analisi di utilizzo e session replay.','Verificare privacy, consenso e disabilitare cattura di dati sensibili.','Piano di analisi prodotto.'],
  ['Mobbin','https://mobbin.com','website','Design UI',D,null,'Galleria di interfacce reali.','Studiare pattern, senza copiare asset proprietari.','Riferimenti visivi selezionati.'],
  ['Supabase','https://supabase.com','service','Infrastruttura',I,90,'Backend open source con PostgreSQL, Auth, Storage e server MCP dedicato.','Verificare RLS, migrazioni e separazione tra ambienti dev e prod prima di collegare.','Schema DB e autenticazione verificati.',true],
  ['Stripe','https://stripe.com','service','Infrastruttura',I,85,'Piattaforma pagamenti, abbonamenti e webhook per SaaS.','Usare esclusivamente chiavi di test in sandbox durante lo sviluppo.','Flusso pagamenti verificato in sandbox.'],
  ['Linear','https://linear.app','service','Produttività',I,80,'Gestione issue, cicli e roadmap per team di sviluppo.','Valutare solo se serve sync esterno rispetto ai task di ORBIT777.','Confronto workflow task.'],
  ['Wispr Flow','https://wisprflow.ai','service','Produttività',P,75,'Dettatura vocale AI talk-to-code cross-app.','Confrontare privacy e costi con l’alternativa offline OpenWhispr.','Valutazione dettatura vocale.'],
  ['TrustMRR','https://trustmrr.com','service','Infrastruttura',I,70,'Verifica trasparente dei ricavi ricorrenti (MRR) per progetti SaaS.','Valutare solo per prodotti pubblici con metrica condivisibile.','Badge/report MRR verificato.'],
];

// Repository roots and service URLs are used as stable identifiers.
// Normalize only for discovery matching; leave canonical stored URLs intact.
export function discoveryUrlKey(raw: string): string {
  try {
    const url = new URL(raw);
    if (!['https:', 'http:'].includes(url.protocol)) return '';
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    let path = url.pathname.replace(/\/+$/, '');
    if (host === 'github.com') path = path.replace(/\.git$/i, '').toLowerCase();
    return host + path + url.search;
  } catch {
    return '';
  }
}

export function discoveryNameKey(raw: string): string {
  return String(raw || '')
    .toLowerCase()
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/[^a-z0-9]+/g, '')
    .trim();
}

function buildDiscoveryCommands(
  name: string,
  url: string,
  kind: string,
  projects: readonly string[]
): ResourceDiscoveryCommand[] {
  const projectList = projects.join(', ');
  const commands: ResourceDiscoveryCommand[] = [
    {
      label: 'Audit compatibilità e sicurezza (senza installare)',
      command: `Analizza ${name} (${url}) per ${projectList}: verifica licenza, compatibilità reale, pro/contro e rischi prima di qualsiasi installazione.`,
    },
  ];

  if (kind === 'mcp') {
    commands.push({
      label: 'Verifica configurazione MCP in sola lettura',
      command: `Verifica i prerequisiti e gli scope minimi del server MCP ${name} (${url}) prima di collegarlo al workspace.`,
    });
  } else if (kind === 'skill') {
    commands.push({
      label: 'Controlla istruzioni della skill prima dell’adozione',
      command: `Ispeziona il codice e le regole della skill ${name} (${url}) per verificare che rispetti AGENTS.md e non introduca conflitti.`,
    });
  } else if (kind === 'repo' || kind === 'library') {
    commands.push({
      label: 'Piano di prova isolata / dry-run',
      command: `Proponi un piano di prova isolata (branch o sandbox) per valutare ${name} (${url}) su ${projectList} senza modificare main.`,
    });
  } else {
    commands.push({
      label: 'Estrai pattern applicabili al progetto',
      command: `Esamina ${name} (${url}) e suggerisci quali pattern o componenti possiamo applicare in ${projectList} rispettando lo stile attuale.`,
    });
  }

  return commands;
}

export const DISCOVERY_RESOURCES: readonly CatalogResource[] = SEEDS.map(
  ([name, url, kind, category, projects, score, description, process, output, openSource]) => {
    const commands = buildDiscoveryCommands(name, url, kind, projects);
    const discovery: ResourceDiscoveryMeta = {
      category,
      suggestedProjects: [...projects],
      utilityScore: score,
      compatibility: 'Da verificare',
      installation: 'Da verificare',
      process,
      output,
      commands,
    };
    return {
      id: 'orbit:discovery:' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      name,
      url,
      kind,
      description,
      purpose: output,
      whenToUse: description + ' ' + process + ' ' + output,
      tags: [
        category,
        score === null ? 'Utilità da stimare' : 'Utilità ' + score + '/100',
        'Da valutare',
        ...projects.map((p) => 'Proposto: ' + p),
      ],
      status: 'candidate',
      notes:
        'Risorsa candidata (ipotesi): compatibilità, licenza, disponibilità e installazione da verificare. Nessun utilizzo effettivo dichiarato.',
      strengths: score === null ? 'Utilità da stimare' : 'Utilità stimata: ' + score + '/100',
      usedIn: [],
      folderId: 'resource-discovery',
      isFreeOrOpenSource: openSource === true,
      discovery,
    };
  }
);

const byUrl = new Map<string, CatalogResource>();
const byId = new Map<string, CatalogResource>();
for (const res of DISCOVERY_RESOURCES) {
  const uk = discoveryUrlKey(res.url);
  if (uk && !byUrl.has(uk)) byUrl.set(uk, res);
  byId.set(res.id, res);
}

/** A label is not an identity. Distinct local resources may have the same name. */
export function catalogResourceKey(res: Pick<CatalogResource, 'id' | 'url'>): string {
  const url = discoveryUrlKey(res.url) || String(res.url || '').trim().replace(/\/+$/, '').toLowerCase();
  return url ? 'url:' + url : 'id:' + res.id;
}

/** First source wins for a known URL or ID; keep same-name resources distinct. */
export function dedupeCatalogResources(resources: readonly CatalogResource[]): CatalogResource[] {
  const seenKeys = new Set<string>();
  const seenIds = new Set<string>();
  return resources.filter((res) => {
    const key = catalogResourceKey(res);
    if (seenKeys.has(key) || seenIds.has(res.id)) return false;
    seenKeys.add(key);
    seenIds.add(res.id);
    return true;
  });
}

/** A GitHub star or discovered repository isn't evidence that it is installed. */
function hasVerifiedUsage(res: CatalogResource): boolean {
  return Boolean(res.usedIn?.length) ||
    (res.status === 'active' && !res.isGithubStar && !res.isBestRepo && res.kind !== 'github-star');
}

/** Match discovery metadata by canonical URL or exact identity, never by name.
 * Preserve existing IDs, usage, status and descriptions. */
export function withDiscoveryResources(resources: readonly CatalogResource[]): CatalogResource[] {
  const seenKeys = new Set<string>();
  const seenIds = new Set<string>();

  const result = resources.map((res) => {
    const seed = byUrl.get(discoveryUrlKey(res.url)) || byId.get(res.id);
    seenKeys.add(catalogResourceKey(res));
    seenIds.add(res.id);
    if (!seed) return res;

    seenKeys.add(catalogResourceKey(seed));
    seenIds.add(seed.id);
    const verified = hasVerifiedUsage(res);
    const mergedDiscovery: ResourceDiscoveryMeta = res.discovery ?? {
      ...seed.discovery!,
      installation: verified ? 'Verificato / In uso' : seed.discovery!.installation,
      compatibility: verified ? 'Verificata' : seed.discovery!.compatibility,
    };
    return {
      ...res,
      discovery: mergedDiscovery,
      tags: Array.from(new Set([...(res.tags || []), ...seed.tags.filter((tag) => tag !== 'Da valutare')])),
    };
  });

  for (const seed of DISCOVERY_RESOURCES) {
    const key = catalogResourceKey(seed);
    if (seenKeys.has(key) || seenIds.has(seed.id)) continue;
    result.push(seed);
    seenKeys.add(key);
    seenIds.add(seed.id);
  }

  return result;
}

export interface ResourceDiscoveryFacets {
  category: string;
  kind: string;
  compatibility: string;
  installation: string;
}

export function getResourceDiscoveryFacets(res: CatalogResource): ResourceDiscoveryFacets {
  const verified = hasVerifiedUsage(res);
  return {
    category: res.discovery?.category || 'Non classificata',
    kind: res.kind || 'Non classificata',
    compatibility: res.discovery?.compatibility || (verified ? 'Verificata' : 'Da verificare'),
    installation: res.discovery?.installation || (verified ? 'Verificato / In uso' : 'Da verificare'),
  };
}

export function matchesResourceDiscoveryFacets(res: CatalogResource, filters: ResourceDiscoveryFacets): boolean {
  const values = getResourceDiscoveryFacets(res);
  return (filters.category === 'all' || filters.category === values.category) &&
    (filters.kind === 'all' || filters.kind.toLowerCase() === values.kind.toLowerCase()) &&
    (filters.compatibility === 'all' || filters.compatibility === values.compatibility) &&
    (filters.installation === 'all' || filters.installation === values.installation);
}

export function buildResourceSearchHaystack(res: CatalogResource): string {
  const disc = res.discovery;
  const commands = Array.isArray(disc?.commands) ? disc.commands.map(c => c.label + ' ' + c.command).join(' ') : '';
  const facets = getResourceDiscoveryFacets(res);
  return [
    res.name, res.description, res.purpose, res.whenToUse, res.url, ...(res.tags || []),
    ...Object.values(facets), ...(Array.isArray(disc?.suggestedProjects) ? disc.suggestedProjects : []), disc?.process || '',
    disc?.output || '', commands,
  ].join(' ').toLowerCase();
}

/** Ranking entries are recommendations, not proof of installation. */
export function rankedDiscoveryMeta(
  live: CatalogResource | undefined, installed: boolean, project: string, score: number,
  reason: string
): ResourceDiscoveryMeta {
  const existing = live?.discovery;
  return {
    category: existing?.category || 'Non classificata',
    suggestedProjects: Array.from(new Set([...(existing?.suggestedProjects || []), project])),
    utilityScore: existing?.utilityScore ?? score,
    compatibility: installed ? 'Verificata' : 'Da verificare',
    installation: installed ? 'Verificato / In uso' : 'Da verificare',
    process: existing?.process || reason,
    output: existing?.output || reason,
    commands: existing?.commands,
  };
}

export function filterRankedResources<T extends CatalogResource & { _rankScore: number; _rankProjectId: string }>(
  resources: readonly T[], options: { projectIds: readonly string[]; filters: ResourceDiscoveryFacets; search: string; freeOnly: boolean }
): T[] {
  const q = options.search.trim().toLowerCase();
  return resources.filter(res =>
    (!options.projectIds.length || options.projectIds.includes(res._rankProjectId)) &&
    (!options.freeOnly || res.isFreeOrOpenSource === true) &&
    matchesResourceDiscoveryFacets(res, options.filters) &&
    (!q || buildResourceSearchHaystack(res).includes(q))
  ).sort((a, b) => b._rankScore - a._rankScore);
}

/** Project suggestions are separate from actual linked/used-in projects. */
export function discoveryMatchesProject(res: CatalogResource, aliases: readonly string[]): boolean {
  const normalized = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');
  const keys = new Set(aliases.map(normalized).filter((key) => key.length >= 4));
  return Boolean(res.discovery?.suggestedProjects.some((project) => keys.has(normalized(project))));
}
