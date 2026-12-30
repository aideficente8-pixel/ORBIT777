# Come Usarlo & Funzionamento Completed Gradient Plan

**Goal:** Add completion state (`done`) with direct checkboxes, automatic sync from linked tasks, and the exact Tasks `.is-done` gradient styling (both Neon and Cobalt themes) to inner cards and sub-rows in **Come usarlo** and **Funzionamento**.

**Spec:** [2026-12-23-howto-workings-done-state-design.md](../specs/2026-12-23-howto-workings-done-state-design.md)

## Tasks
1. **Data model & hydration (`src/data/tradingVaultData.ts`)**:
   - Add `done?: boolean` to `TradingHowToStep`, `TradingSectionHowToItem`, `TradingWorkingsItem`, and `TradingCompanionSite`.
   - Preserve `done` in `hydrateWorkings`, `hydrateSection`, and `hydrateTradingSite` (`overviewHowTos` + `sections[].howTos` + `workings.items` + `sources`).
2. **Completion state, auto-sync & handlers (`src/components/TradingVaultView.tsx`)**:
   - Add pure helper logic to gather all site tasks and evaluate effective completion:
     - `Come usarlo` card: `Boolean(item.done) || (howToTasks.length > 0 && howToTasks.every(t => t.done))`
     - `Come usarlo` step: `Boolean(step.done)`
     - `Funzionamento` source: `Boolean(src.done) || (srcTasks.length > 0 && srcTasks.every(t => t.done))`
     - `Funzionamento` card: `Boolean(wItem.done) || (itemLinkedTasks.length > 0 && itemLinkedTasks.every(t => t.done))`
   - Add toggle handlers (`handleToggleHowToDone`, `handleToggleHowToStepDone`, `handleToggleWorkingsItemDone`, `handleToggleWorkingsSourceDone`) that toggle `done` and, when unchecking a card/source that was auto-completed via linked tasks, also uncheck those linked tasks so toggling off always works cleanly.
   - Render `.tvw-checkbox` / `.tvw-checkbox.is-sm` and `.is-done` classes on:
     - `Come usarlo` cards & steps in Folder view, Overview view, and Tag filter view (plus `.is-done` on Overview how-to task/subtask rows).
     - `Funzionamento` item cards & source rows in `renderWorkingsItemCard` (used in both Overview and Folder view).
3. **Completed gradient CSS (`src/styles/trading-vault.css`, `src/styles/overview-builder.css`)**:
   - Apply the exact `.tvw-sec-task-card.is-done` gradient and border (default/Neon + Cobalt) to `.tvw-howto-card.is-done` and `.tvw-workings-item-card.is-done`.
   - Apply the exact `.tvw-substep-row.is-done` gradient and border (default/Neon + Cobalt) to `.tvw-howto-step-row.is-done` and `.tvw-workings-source-row.is-done`.
   - Keep text crisp without line-through on completed cards/steps to match Tasks.
4. **Verification**:
   - Run `npx tsc --noEmit && npm run build`.
   - Verify live on `http://127.0.0.1:5777/` (via browser subagent or build check) and confirm persistence & visual styling.
