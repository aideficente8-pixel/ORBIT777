# Design: Numero di Card su Cartelle/Progetti e Conferma Slot sulle Sotto-cartelle

**Data:** 2026-12-23
**Dimensione:** Piccola modifica mirata (modello dati + modale creazione + barra Modifica + badge/slot nella UI)

## Obiettivo
Permettere all'utente di dichiarare quante card (es. `4`) appartengono a un **Project/Website** o a una **Cartella**, e poi — quando crea o modifica una cartella/sotto-cartella figlia — confermare con un click a quale delle `N` card corrisponde (`Card 1`, `Card 2`, ..., `Card N`).

## Approcci considerati
1. **Selezione slot specifico `Card 1..N` (scelto)** — Ogni contenitore ha `cardCount?: number` e ogni figlio può confermare uno slot `cardSlot?: number` (`1..N`). Mostra quali slot sono occupati e quali mancano.
2. **Solo toggle booleano `isCard`** — Più semplice, ma non permette di distinguere `Card 1` da `Card 4` né vedere quali card mancano. Scartato dall'utente.

## Design
### 1. Modello dati (`src/data/tradingVaultData.ts`)
- `TradingVaultSite`: aggiunge `cardCount?: number`.
- `TradingSectionItem`: aggiunge `cardCount?: number` (quante card contiene per le sue sotto-cartelle) e `cardSlot?: number` (slot `1..N` confermato nel contenitore padre).
- `hydrateTradingSite` e `hydrateSection` preservano entrambi i campi (interi positivi).

### 2. Form di creazione (`src/components/CreateEntityFormModal.tsx`)
- In **01 · Identità**:
  - Campo numerico **`N° Card (opz.)`** (es. `4`) disponibile su Project/Website, Cartella e Sotto-cartella.
  - Se il contenitore padre (Project/Website per una Cartella, oppure Cartella padre per una Sotto-cartella) ha `cardCount > 0`, compare la barra cliccabile **`Conferma come Card (1..N)`**:
    - Pulsanti `[Nessuna]` `[Card 1]` `[Card 2]` ... `[Card N]`.
    - Gli slot già assegnati a un'altra cartella sorella mostrano il nome occupato; il primo slot libero è evidenziato e selezionabile con un click.
- Supporta `initialCardSlot?: number | null` per pre-selezionare lo slot quando si clicca uno slot vuoto dal padre.

### 3. Modifica inline & visualizzazione (`src/components/TradingVaultView.tsx` + CSS)
- **Barra Modifica (`isEditMode`)**:
  - Su Project/Website (Overview): campo **`N° Card`** nella prima riga accanto a Nome e URL.
  - Su Cartella / Sotto-cartella: controlli compatti per impostare **`N° Card`** e per cliccare/cambiare lo slot **`Card 1..N`** rispetto al padre (utile anche per assegnare cartelle già esistenti come `card 1 - SIGNALS`).
- **Feedback visivo**:
  - Badge compatto **`CARD 1/4`** su ogni cartella/sotto-cartella confermata (sidebar + header).
  - Contatore **`1/4 CARD`** sul padre + mini-striscia slot cliccabile (`[✓ Card 1 · nome]` apre la cartella, `[+ Card 2]` apre la creazione già pre-selezionata su `Card 2`).

## Criteri di verifica
- `npx tsc --noEmit && npm run build` senza errori.
- Test manuale/visivo su `http://127.0.0.1:5777/`: impostare `4` card, creare una sotto-cartella confermando `Card 2`, verificare persistenza dopo reload, badge `CARD 2/4`, contatore `1/4` → `2/4`, e modifica inline.
