import type { CatalogResource, ResourceDiscoveryMeta } from '../types';

type Seed = readonly [
  name: string, url: string, kind: string, category: string,
  projects: readonly string[], score: number | null,
  description: string, process: string, output: string, openSource?: boolean
];

const T = ['SIGNALS trade'] as const;
const D = ['ORBIT777', 'FORMA', 'PERSONAL OS'] as const;
const O = ['ORBIT777'] as const;
const A = ['ORBIT777', 'AI WIZARD', 'AI GUARDIAN'] as const;
const P = ['PERSONAL OS'] as const;
const I = ['ORBIT777', 'FORMA', 'PERSONAL OS', 'CRASHSCOPE'] as const;

// Public resource references only. Proposed project associations are not
// evidence of installation, approval, or actual use in a project.
const SEEDS: readonly Seed[] = [
  ['Freqtrade','https://github.com/freqtrade/freqtrade','repo','Trading quantitativo',T,95,'Bot crypto con backtesting, dry-run e FreqAI.','Confrontare strategie su dati storici, separando training e test; simulare ordini.','Report di rendimento, drawdown e costi in simulazione.',true],
  ['CCXT','https://github.com/ccxt/ccxt','library','Trading quantitativo',T,95,'Libreria di API unificate per exchange crypto.','Verificare mercati supportati, rate limit e accesso a dati pubblici; usare sandbox se disponibile.','Adattatore dati e ordini simulati.',true],
  ['TradingAgents','https://github.com/TauricResearch/TradingAgents','repo','Trading quantitativo',T,90,'Framework di ricerca finanziaria multi-agente.','Eseguire analisi su dati di prova e confrontarle con baseline deterministiche.','Report di analisi tracciabile, non un ordine automatico.',true],
  ['NautilusTrader','https://github.com/nautechsystems/nautilus_trader','repo','Trading quantitativo',T,90,'Motore event-driven per backtest ed esecuzione.','Valutare replay, costi, slippage e compatibilità dei feed.','Confronto riproducibile delle strategie.',true],
  ['Microsoft RD-Agent','https://github.com/microsoft/RD-Agent','repo','Trading quantitativo',T,90,'Framework per ricerca e sperimentazione AI.','Verificare il workflow quantitativo, i dataset e la separazione tra ricerca e test.','Esperimenti documentati con metriche verificabili.',true],
  ['Alpaca MCP','https://github.com/alpacahq/alpaca-mcp-server','mcp','Trading quantitativo',T,90,'Server MCP per l’accesso alle API Alpaca.','Verificare disponibilità, permessi e account paper; impedire ordini reali durante il test.','Connessione e ordini esclusivamente simulati.'],
  ['OpenBB / OpenBQ','https://github.com/openbq-org/OpenBB','repo','Trading quantitativo',T,85,'Piattaforma di ricerca e accesso a dati finanziari.','Verificare repository attuale, licenza e provider dati prima di integrare.','Catalogo di fonti e adattatori dati.'],
  ['Qlib','https://github.com/microsoft/qlib','repo','Trading quantitativo',T,85,'Piattaforma di ricerca quantitativa e machine learning.','Preparare dati senza leakage e valutare modelli out-of-sample.','Metriche di ricerca e confronto con baseline.',true],
  ['TA-Lib Python','https://github.com/TA-Lib/ta-lib-python','library','Trading quantitativo',T,85,'Indicatori tecnici per serie storiche.','Verificare dipendenze native e confrontare risultati con dati di riferimento.','Indicatori riproducibili.',true],
  ['AI Hedge Fund','https://github.com/virattt/ai-hedge-fund','repo','Trading quantitativo',T,80,'Esempio educativo di analisi azionaria con agenti AI.','Studiare architettura e testare le ipotesi senza denaro reale.','Analisi confrontabile con una baseline.',true],
  ['LEAN','https://github.com/QuantConnect/Lean','repo','Trading quantitativo',T,80,'Motore di trading algoritmico multi-asset.','Valutare dati, runtime e costi realistici dei backtest.','Report multi-asset in ambiente simulato.',true],
  ['Hummingbot','https://github.com/hummingbot/hummingbot','repo','Trading quantitativo',T,75,'Framework crypto per strategie tra cui market making.','Studiare connettori, rischio inventario e simulazione prima dell’uso.','Valutazione dei rischi operativi.',true],
  ['PyPortfolioOpt','https://github.com/PyPortfolio/PyPortfolioOpt','library','Trading quantitativo',T,75,'Libreria di ottimizzazione del portafoglio.','Confrontare vincoli, stime di rischio e stabilità out-of-sample.','Allocazioni teoriche e analisi di sensibilità.',true],
  ['yfinance','https://github.com/ranaroussi/yfinance','library','Trading quantitativo',T,70,'Libreria per dati finanziari Yahoo Finance.','Verificare limiti e termini d’uso, qualità e copertura dei dati.','Dataset di ricerca, non feed operativo garantito.',true],
  ['Machine Learning for Trading','https://github.com/stefan-jansen/machine-learning-for-trading','repo','Trading quantitativo',T,70,'Esempi educativi di machine learning quantitativo.','Studiare notebook e replicare gli esperimenti con dati controllati.','Notebook riproducibili e checklist di validazione.'],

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

  ['AppFlowy','https://github.com/AppFlowy-IO/AppFlowy','repo','Produttività',O,null,'Workspace open source come riferimento organizzativo.','Studiare struttura delle note e portabilità dati.','Pattern riutilizzabili senza migrare il workspace.'],
  ['OpenWhispr','https://github.com/OpenWhispr/openwhispr','repo','Produttività',P,null,'Riferimento per dettatura e trascrizione vocale.','Verificare privacy, runtime e accuratezza.','Prova di dettatura locale.'],
  ['OpenProject','https://github.com/opf/openproject','repo','Produttività',O,null,'Piattaforma di gestione progetti.','Studiare dipendenze, ricorrenze e viste senza sostituire il prodotto.','Pattern organizzativi confrontati.'],
  ['Cal.com','https://github.com/calcom/cal.com','repo','Produttività',P,null,'Pianificazione e prenotazione appuntamenti.','Verificare licenza, calendario e hosting.','Prototipo di integrazione calendario.'],
  ['Chatwoot','https://github.com/chatwoot/chatwoot','repo','Automazioni',O,null,'Piattaforma di comunicazione e assistenza.','Valutare hosting, canali e protezione dati.','Schema di inbox multi-canale.'],
  ['Cap','https://github.com/CapSoftware/Cap','repo','Media',O,null,'Registrazione dello schermo.','Verificare formato, licenza e protezione dei contenuti registrati.','Registrazione dimostrativa.'],

  ['Cursor','https://cursor.com','ai-agent','Agenti e QA',A,null,'Editor con assistenza AI.','Confrontare workflow con gli agenti esistenti e i vincoli Git.','Valutazione di produttività.'],
  ['GitHub','https://github.com','service','Infrastruttura',I,null,'Hosting e collaborazione su repository.','Verificare visibilità, branch e protezioni.','Flusso di versione controllato.'],
  ['Next.js','https://nextjs.org','library','Infrastruttura',I,null,'Framework React per applicazioni web.','Valutare necessità reali prima di migrare un frontend Vite.','Confronto architetturale.'],
  ['MongoDB','https://www.mongodb.com','service','Infrastruttura',I,null,'Database documentale.','Confrontare persistenza, costi e migrazione con il database esistente.','Decisione architetturale documentata.'],
  ['Prisma','https://www.prisma.io','library','Infrastruttura',I,null,'Toolkit per accesso a database e migrazioni.','Verificare database supportati e rischi di migrazione.','Prova su schema isolato.'],
  ['Google Cloud','https://cloud.google.com','service','Infrastruttura',I,null,'Servizi cloud e autenticazione.','Valutare IAM, costi e gestione dei segreti.','Piano di integrazione controllato.'],
  ['Cloudflare','https://www.cloudflare.com','service','Infrastruttura',I,null,'Rete, DNS e servizi edge.','Valutare necessità, DNS e sicurezza senza cambiare configurazioni.','Schema di hosting.'],
  ['Railway','https://railway.com','service','Infrastruttura',I,null,'Hosting di applicazioni e database.','Confrontare costi, regioni e persistenza.','Valutazione di hosting.'],
  ['Resend','https://resend.com','service','Infrastruttura',I,null,'API email transazionali.','Verificare domini, limiti e consenso prima di inviare.','Flusso email di test.'],
  ['Paddle','https://www.paddle.com','service','Infrastruttura',I,null,'Piattaforma di pagamenti per software.','Valutare condizioni, costi e flusso sandbox.','Piano di fatturazione.'],
  ['Umami','https://github.com/umami-software/umami','repo','Infrastruttura',I,null,'Analisi web orientata alla privacy.','Verificare dati raccolti e necessità di consenso.','Dashboard analitica di prova.'],
  ['Google Search Console','https://search.google.com/search-console','service','Infrastruttura',I,null,'Monitoraggio indicizzazione e ricerca organica.','Usare solo su siti pubblici autorizzati.','Report di indicizzazione.'],
  ['Sentry','https://sentry.io','service','Infrastruttura',I,null,'Monitoraggio errori applicativi.','Configurare redazione dati e ambiente di prova.','Report errori senza dati personali.'],
  ['PostHog','https://posthog.com','service','Infrastruttura',I,null,'Analisi di utilizzo e session replay.','Verificare privacy, consenso e disabilitare cattura di dati sensibili.','Piano di analisi prodotto.'],
  ['Mobbin','https://mobbin.com','website','Design UI',D,null,'Galleria di interfacce reali.','Studiare pattern, senza copiare asset proprietari.','Riferimenti visivi selezionati.'],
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

export const DISCOVERY_RESOURCES: readonly CatalogResource[] = SEEDS.map(([name, url, kind, category, projects, score, description, process, output, openSource]) => {
  const discovery: ResourceDiscoveryMeta = {
    category,
    suggestedProjects: [...projects],
    utilityScore: score,
    compatibility: 'Da verificare',
    installation: 'Da verificare',
    process,
    output,
  };
  return {
    id: 'orbit:discovery:' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, ''),
    name, url, kind, description,
    purpose: output,
    whenToUse: description + ' ' + process + ' ' + output,
    tags: [category, score === null ? 'Utilità da stimare' : 'Utilità ' + score + '/100', 'Da valutare', ...projects.map(p => 'Proposto: ' + p)],
    status: 'candidate',
    notes: 'Risorsa candidata: compatibilità, licenza, disponibilità e installazione da verificare. Nessun utilizzo effettivo dichiarato.',
    strengths: score === null ? 'Utilità da stimare' : 'Utilità stimata: ' + score + '/100',
    usedIn: [],
    folderId: 'resource-discovery',
    isFreeOrOpenSource: openSource === true,
    discovery,
  };
});

const byUrl = new Map(DISCOVERY_RESOURCES.map(res => [discoveryUrlKey(res.url), res] as const));

/** Preserve existing IDs, usage, status and descriptions; attach candidate
 * metadata to matching URLs, or append the new candidate exactly once.
 * Existing unrelated resources are never deleted or rewritten. */
export function withDiscoveryResources(resources: readonly CatalogResource[]): CatalogResource[] {
  const seen = new Set<string>();
  const result = resources.map(res => {
    const key = discoveryUrlKey(res.url);
    const seed = byUrl.get(key);
    if (!seed) return res;
    seen.add(key);
    return {
      ...res,
      discovery: res.discovery ?? seed.discovery,
      tags: Array.from(new Set([...(res.tags || []), ...seed.tags.filter(tag => tag !== 'Da valutare')])),
    };
  });
  for (const seed of DISCOVERY_RESOURCES) {
    const key = discoveryUrlKey(seed.url);
    if (!seen.has(key)) {
      result.push(seed);
      seen.add(key);
    }
  }
  return result;
}

/** Project suggestions are separate from actual linked/used-in projects. */
export function discoveryMatchesProject(res: CatalogResource, aliases: readonly string[]): boolean {
  const normalized = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');
  const keys = new Set(aliases.map(normalized).filter(key => key.length >= 4));
  return Boolean(res.discovery?.suggestedProjects.some(project => keys.has(normalized(project))));
}
