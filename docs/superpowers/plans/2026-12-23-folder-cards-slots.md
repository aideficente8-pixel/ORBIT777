# Folder Card Count & Subfolder Card Slot Plan

**Goal:** Allow setting a target number of cards (`cardCount`, e.g. `4`) on Projects/Websites and Folders, and confirming any child Folder/Subfolder as a specific card slot (`cardSlot: 1..N`) during creation or editing, with live badges and a clickable slot strip.

**Spec:** [2026-12-23-folder-cards-slots-design.md](../specs/2026-12-23-folder-cards-slots-design.md)

## Tasks
1. **Data model (`src/data/tradingVaultData.ts`)**: add `cardCount?: number` on `TradingVaultSite` and `TradingSectionItem`, `cardSlot?: number` on `TradingSectionItem`, hydration preservation, and shared helpers `normalizeCardCount`, `normalizeCardSlot`, and `getCardSlotsSummary`.
2. **Creation modal (`src/components/CreateEntityFormModal.tsx`, `src/styles/create-entity-form.css`)**: add `cardCount` input in Identity block and interactive `Card 1..N` confirmation pills when the parent container has `cardCount > 0`.
3. **Workbench UI (`src/components/TradingVaultView.tsx`, `src/styles/trading-vault.css`)**: add `N° Card` and `Card 1..N` slot controls in `isEditMode` (both Project/Website and Folder/Subfolder), unique slot transfer on submit/edit, `CARD X/N` badges in sidebar & header, and clickable slot strip on parents (`+ Card N` opens modal pre-selected on slot `N`).
4. **Verification**: `npx tsc --noEmit && npm run build` and live UI verification on `http://127.0.0.1:5777/`.
