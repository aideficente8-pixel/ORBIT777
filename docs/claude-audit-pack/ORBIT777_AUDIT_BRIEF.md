# ORBIT 777 — Audit Brief per Review Prodotto, UX & Architettura

## 1. Cos'è ORBIT 777
**ORBIT 777** è un **Personal OS & Project Execution Workspace** locale costruito in React + TypeScript + Vite (`http://localhost:5777`, `strictPort`), pensato per gestire i miei progetti personali (attualmente 3 progetti reali: **ORBIT 777**, **PERSONAL OS / POSB**, **FORMA — Spazio Finanziario Personale GBP**), le loro WBS/task, la documentazione strutturata (metodo **ORBIT › FORM**), gli AI Handoff tra AI diverse e un archivio di risorse/bookmark (**Resource Hub**, 507 risorse).

- **Cartella progetto**: `/Users/tnfa1177/Documents/Codex/Orbit/files-pasted-by-the-user-agisci/outputs/orbit-777`
- **Stack**: React 18, TypeScript, Vite 6, Lucide Icons, custom CSS (`src/styles/orbit-777-bridge.css`, ~326 KB build), persistenza locale JSON (`data/workspace.json`) + `localStorage` overlay + upload locale immagini (`/api/orbit-777/upload`).
- **Identità visiva**: Dual-Theme (**Neon scuro / Obsidian** con accenti lime `#a3e635` e **Cobalto**), tipografia base 15px leggibile.

---

## 2. Mappa delle Sezioni Attuali (Sidebar Sinistra)
1. **Dashboard (`OverviewCardsView.tsx`)** — Panoramica multi-progetto, attività recenti, note/promemoria e accesso rapido.
2. **Projects (`ProjectsWorkspaceView.tsx`)** — Cuore dell'app, diviso in sub-tab:
   - **Panoramica (`ProjectPanoramicaRedesign.tsx`)**: Note e promemoria, gauge circolare `Avanzamento Reale`, card sinistra `Progresso per Sezioni & Aree` (cartelle WBS espandibili + salute per area), card destra **Dual-Column Workbench** (appena creato: selettore sezione, `Foto Website` con zoom lightbox + upload immagine/URL, `Salva Chat AI Handoff`, rename sezione, gestione task/sottocategorie in bozza + tasto `Conferma e Approva` che sincronizza il progetto).
   - **INFO / FORM (`ProjectInfoRedesign.tsx`)**: Scheda strutturata del nodo/progetto con 8 sub-tab (`Informazioni`, `Come farlo`, `Risorse`, `Pics & Website`, `Chat AI Handoff`, `Alternative`, `Note`, `Prompt`) + `Studio Rami`.
   - **Tasks**: Gestione operativa task del progetto.
   - **Canvas Spaziale (`SpatialCanvasView.tsx`)**: Albero organico WBS con curve Bézier SVG e card fluttuanti.
   - **Memoria**: Diario decisioni, note, AI Handoff e dati/servizi.
3. **Tasks Globali (`GlobalSidebarViews.tsx`)** — Vista globale cross-progetto (`Inbox`, `Oggi`, `Programmate`, `Completate`).
4. **Base Form (`BaseFormView.tsx`)** — Template strutturale del metodo ORBIT › FORM.
5. **Resource Hub (`ResourceHubRedesign.tsx`)** — Appena rifatto da zero in stile **Raindrop Pro 3-colonne**: albero cartelle espandibile stile Projects a sinistra + filtro progetti, galleria visiva con loghi website (favicon HD) + ricerca/griglia/lista al centro, Inspector risorsa a destra.
6. **AI Wizard / AI Guardian / MCP Hub** — Strumenti di supporto, verifiche deterministiche e catalogo MCP/Skills.

---

## 3. Aree su cui cerco un'opinione onesta e critica
1. **Semplicità vs Complessità**: ORBIT è cresciuto molto velocemente — quali schermate, tab o concetti si sovrappongono o creano attrito cognitivo? Cosa taglieresti o accorperesti?
2. **Coerenza visiva e gerarchia**: Dove l'interfaccia è ancora troppo densa, rumorosa o incoerente tra una sezione e l'altra (es. `Dashboard` vs `Projects › Panoramica` vs `INFO` vs `Resource Hub`)?
3. **Flusso quotidiano reale**: Se dovessi usare ORBIT ogni giorno per portare avanti 3 progetti reali (come FORMA e POSB) insieme ad agenti AI (Claude, Gemini, ChatGPT), cosa manca o cosa renderebbe il ciclo *pianifica → esegui → salva handoff → approva* 10× più fluido?
4. **Architettura & Debito Tecnico** (se hai accesso al codice): `App.tsx` (~1670 righe), `ProjectsWorkspaceView.tsx` (~2214 righe), `ProjectInfoRedesign.tsx` (~2452 righe) e `orbit-777-bridge.css` (~3150+ righe) sono molto grandi; quali refactor ad alto ritorno consiglieresti senza rompere nulla?

---

## 4. Regole per la tua risposta
- **Non proporre o scrivere ancora codice** in questa prima fase.
- Sii **diretto e critico** (evita complimenti generici).
- Struttura la tua opinione in:
  1. **Diagnosi a freddo** (cosa funziona bene vs cosa frena l'esperienza)
  2. **Cosa togliere / semplificare subito** (top 5 tagli ad alto impatto)
  3. **Miglioramenti UX / Prodotto** (ordinati per *Impatto vs Sforzo*)
  4. **Roadmap consigliata in 3 step** per portare ORBIT 777 a livello "prodotto finito"
