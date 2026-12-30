# Design: Stato completato con sfumatura Tasks su card interne di Come usarlo e Funzionamento

**Data:** 2026-12-23
**Dimensione:** Piccola modifica mirata (modello dati + stato/handler + UI card + CSS dual-theme)

## Obiettivo
Applicare sulle card interne di **Come usarlo** (`.tvw-howto-card` e relativi step `.tvw-howto-step-row`) e di **Funzionamento** (`.tvw-workings-item-card` e relative sorgenti `.tvw-workings-source-row`) la stessa funzione visiva di stato completato delle **Tasks**: passaggio dalla sfumatura blu scuro alla sfumatura giallo-lime/verde (`.is-done`, coerente sia in tema Neon che in tema Cobalto), in Overview, nelle singole cartelle/card e nella vista filtrata per tag.

## Approcci considerati
1. **Checkbox diretta + sincronizzazione automatica dalle Task collegate (scelto)** — Ogni card interna (e i suoi step/sorgenti) ha una checkbox manuale (`done?: boolean`) e in più si attiva automaticamente come completata quando tutte le sue task collegate (`howToId` per Come usarlo, `sourceId` per Funzionamento/sorgenti) sono completate.
2. **Solo checkbox manuale** — Più semplice ma disallineata rispetto alle task già create da Funzionamento (`+ Crea Task`) o da Come usarlo (`+ Task`). Scartato.
3. **Solo automatico dalle Task collegate** — Non funziona per card che non hanno task collegate. Scartato.

## Design
### 1. Modello dati e idratazione (`src/data/tradingVaultData.ts`)
- Aggiungere `done?: boolean` a:
  - `TradingSectionHowToItem` (card *Come usarlo*)
  - `TradingHowToStep` (step dentro *Come usarlo*)
  - `TradingWorkingsItem` (card *Funzionamento*)
  - `TradingCompanionSite` (sorgente dentro *Funzionamento*)
- Preservare `done` in `hydrateWorkings`, `hydrateSection` e `hydrateTradingSite` (per `overviewHowTos`, `sections[].howTos`, `workings.items` e `sources`).

### 2. Logica di completamento (`src/components/TradingVaultView.tsx`)
- **Come usarlo**:
  - Una card è completata se `Boolean(item.done) || (howToTasks.length > 0 && howToTasks.every((t) => t.done))`.
  - Checkbox `.tvw-checkbox` nell'header della card (Folder, Overview e vista Tag): cliccando imposta `item.done = !isDone`; se era completata solo tramite task collegate e l'utente la deseleziona, rimette `done: false` anche sulle relative task collegate così il toggle resta coerente e non "bloccato".
  - Checkbox `.tvw-checkbox.is-sm` sui singoli step (`TradingHowToStep`) con classe `.is-done` sulla riga `.tvw-howto-step-row` (e `.is-done` anche sulle righe task/sotto-task di Overview Come usarlo).
- **Funzionamento**:
  - Per ogni sorgente `src`, le task collegate sono tutte le task del sito con `task.sourceId === src.id`. La sorgente è completata se `Boolean(src.done) || (srcTasks.length > 0 && srcTasks.every((t) => t.done))`.
  - Per ogni card `wItem`, le task collegate sono tutte le task del sito con `task.sourceId === wItem.id` oppure collegate a una delle sue sorgenti (`src.id`). La card è completata se `Boolean(wItem.done) || (linkedTasks.length > 0 && linkedTasks.every((t) => t.done))`.
  - Checkbox `.tvw-checkbox` sull'header della card e `.tvw-checkbox.is-sm` su ogni sorgente, con lo stesso comportamento coerente di toggle.

### 3. Stili (`.is-done`) (`src/styles/trading-vault.css`, `src/styles/overview-builder.css`)
- Applicare esattamente lo stesso gradiente e bordo di `.tvw-sec-task-card.is-done` (sia base/Neon che `html[data-orbit-theme='cobalt']`) a:
  - `.tvw-howto-card.is-done`
  - `.tvw-workings-item-card.is-done`
- Applicare esattamente lo stesso gradiente e bordo di `.tvw-substep-row.is-done` (base/Neon + Cobalto) a:
  - `.tvw-howto-step-row.is-done`
  - `.tvw-workings-source-row.is-done`
- Transizione fluida (`border-color`, `background`) e testo nitido senza barrature forzate sui titoli delle card, identico alle Tasks.

## Criteri di verifica
- `npx tsc --noEmit && npm run build` senza errori.
- Verifica live su `http://127.0.0.1:5777/`:
  - Spuntare una card *Come usarlo* e un suo step → applica la sfumatura completata e persiste dopo reload.
  - Spuntare una card *Funzionamento* o una sua sorgente → applica la sfumatura completata e persiste dopo reload.
  - Completare una Task creata da *Funzionamento* (es. `Collega Coingpt...`) o da *Come usarlo* → la card corrispondente cambia sfumatura automaticamente.
