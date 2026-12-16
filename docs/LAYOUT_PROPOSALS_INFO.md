# ORBIT 777 · 5 Proposte di Design per la Scheda INFO

Analisi dettagliata per risolvere l'ingombro sproporzionato del box **Screenshot / Riferimenti Visivi** e riallinearlo dimensionalmente alla card **Procedura**.

---

### Explorer Interattivo Standalone
Puoi aprire e testare dal vivo l'interfaccia interattiva cliccabile con i selettori di tema e layout:
- [layout_proposals_explorer.html](file:///Users/tnfa1177/.gemini/antigravity/brain/49dcb9ed-26fa-4a5e-893e-c415bf3fb033/layout_proposals_explorer.html)

---

## Panoramica delle 5 Soluzioni

````carousel
![Opzione 1: Triade Superiore Paritetica](/Users/tnfa1177/.gemini/antigravity/brain/49dcb9ed-26fa-4a5e-893e-c415bf3fb033/proposal_concept_1.png)
<!-- slide -->
![Opzione 2: Visual Media Dock Laterale](/Users/tnfa1177/.gemini/antigravity/brain/49dcb9ed-26fa-4a5e-893e-c415bf3fb033/proposal_concept_2.png)
<!-- slide -->
![Opzione 3: Bento Grid 4-Cards Quadrate](/Users/tnfa1177/.gemini/antigravity/brain/49dcb9ed-26fa-4a5e-893e-c415bf3fb033/proposal_concept_3.png)
<!-- slide -->
![Opzione 4: Executive Cockpit & PiP Preview](/Users/tnfa1177/.gemini/antigravity/brain/49dcb9ed-26fa-4a5e-893e-c415bf3fb033/proposal_concept_4.png)
<!-- slide -->
![Opzione 5: Studio Duo Gemellato](/Users/tnfa1177/.gemini/antigravity/brain/49dcb9ed-26fa-4a5e-893e-c415bf3fb033/proposal_concept_5.png)
````

---

### 1. Opzione 1 · Triade Superiore Paritetica (Scopo · Procedura · Screenshot)
> [!TIP]
> **Consigliata**: È la soluzione che risponde più fedelmente alla tua richiesta (*"poco più grande di quella di procedura, tipo quella"*).

* **Schema di Layout:**
  ```text
  ┌──────────────────┬─────────────────────────┬─────────────────────────┐
  │   🎯 SCOPO       │ 📖 PROCEDURA (Ref)      │ 🖼️ SCREENSHOT / MOCKUP  │
  │   (33% width)    │ (33% width, ~200px H)   │ (33% width, ~200px H)   │
  ├──────────────────┴─────────────────────────┴─────────────────────────┤
  │   🔗 RISORSE HUB COLLEGATE (3 colonne asset & link)                  │
  ├──────────────────┬─────────────────────────┬─────────────────────────┤
  │   📝 NOTE / IDEE │ ⚖️ ALTERNATIVE          │ 🤖 AI HANDOFF           │
  └──────────────────┴─────────────────────────┴─────────────────────────┘
  ```
* **Dimensioni card:** Altezza fissa identica a Procedura (~190-200px), larghezza pari a 1/3 della zona destra (~360px).
* **Comportamento 0 immagini:** Dropzone compatta con icona SVG neon e testo di caricamento rapido, senza voragini nere.
* **Comportamento con immagini:** Preview 16:9 proporzionata con badge categoria e click per Lightbox a tutto schermo.

---

### 2. Opzione 2 · Visual Media Dock Laterale (Split 65% / 35%)
> [!NOTE]
> Separa i contenuti testuali a sinistra dagli asset visivi e chat a destra.

* **Schema di Layout:**
  ```text
  ┌───────────────────────────────────────┬──────────────────────────────┐
  │ 🎯 SCOPO         │ 📖 PROCEDURA       │ 🖼️ GALLERY & SCREENSHOT     │
  │ (32.5% width)    │ (32.5% width)      │ (35% width, altezza 240px)   │
  ├──────────────────┴────────────────────┤                              │
  │ 🔗 RISORSE HUB COLLEGATE              ├──────────────────────────────┤
  ├──────────────────┬────────────────────┤ 🤖 AI HANDOFF DOCK           │
  │ 📝 NOTE / IDEE   │ ⚖️ ALTERNATIVE     │ (Chat bridge e note veloci)  │
  └──────────────────┴────────────────────┴──────────────────────────────┘
  ```
* **Dimensioni card:** Colonna destra verticale (35% larghezza viewport), con la card screenshot in alto alta circa 220px.
* **Vantaggio chiave:** I testi operativi di Scopo, Procedura e Risorse guadagnano una larghezza molto più confortevole per la lettura di checklist lunghe.

---

### 3. Opzione 3 · Bento Grid 4-Cards Quadrate (Simmetria Totale)
> [!NOTE]
> Estetica rigorosa Bento / Artone basata su moduli identici da 25%.

* **Schema di Layout:**
  ```text
  ┌───────────────┬───────────────────┬───────────────┬──────────────────┐
  │ 🎯 SCOPO      │ 📖 PROCEDURA      │ 🔗 RISORSE    │ 🖼️ SCREENSHOT    │
  │ (25% width)   │ (25% width)       │ (25% width)   │ (25% width)      │
  ├───────────────┴───────────────────┴───────────────┴──────────────────┤
  │ 📝 NOTE & IDEE    │ ⚖️ ALTERNATIVE      │ 🤖 AI HANDOFF DOCK        │
  └───────────────────┴─────────────────────┴───────────────────────────┘
  ```
* **Dimensioni card:** Tutte e 4 le card superiori hanno esattamente la stessa dimensione (~270px x 210px).
* **Vantaggio chiave:** Perfetta armonia geometrica. Nessun elemento è sovradimensionato.

---

### 4. Opzione 4 · Executive Cockpit & Smart Picture-in-Picture (PiP)
> [!NOTE]
> Massima densità dati: l'immagine non ruba alcuno spazio verticale alla griglia di testo.

* **Schema di Layout:**
  ```text
  ┌────────────────────────────────────────────────────────┬─────────────┐
  │ ⚡ WBS 3.6 · Memoria · Dati · Servizi (Titolo + Scope) │ [PiP 120x68]│
  ├────────────────────────────────────┬───────────────────┴─────────────┤
  │ 🎯 SCOPO DEL RAMO                  │ 📖 PROCEDURA ESECUTIVA          │
  ├────────────────────────────────────┼─────────────────────────────────┤
  │ 🔗 RISORSE HUB COLLEGATE           │ 🤖 AI HANDOFF & NOTE            │
  └────────────────────────────────────┴─────────────────────────────────┘
  ```
* **Dimensioni card:** Miniatura Picture-in-Picture integrata nella toolbar di testata (120x68px, con preview fluttuante al passaggio del mouse ed espansione a pieno schermo al click).
* **Vantaggio chiave:** Risparmio massimo di spazio verticale, ideale per chi lavora principalmente con testo, checklist e codice.

---

### 5. Opzione 5 · Studio Duo Gemellato (Procedura & Screenshot Fianco a Fianco)
> [!NOTE]
> Mette la procedura e il mockup in relazione visiva diretta 1:1.

* **Schema di Layout:**
  ```text
  ┌──────────────────────────────────────────────────────────────────────┐
  │ 🎯 SCOPO STRATEGICO DEL NODO (Barra superiore panoramica a piena riga)│
  ├───────────────────────────────────┬──────────────────────────────────┤
  │ 📖 PROCEDURA OPERATIVA            │ 🖼️ RIFERIMENTO VISIVO / MOCKUP   │
  │ (~50% width, ~220px H)            │ (~50% width, ~220px H)           │
  ├───────────────────────────────────┴───┬──────────────────────────────┤
  │ 🔗 RISORSE HUB COLLEGATE (66% width)  │ 🤖 AI HANDOFF (33% width)    │
  └───────────────────────────────────────┴──────────────────────────────┘
  ```
* **Dimensioni card:** Procedura e Screenshot sono disposte al centro come "gemelle" (50% di larghezza ciascuna, altezza identica di ~220px).
* **Vantaggio chiave:** Mentre l'operatore legge lo step 1-2-3 a sinistra, ha a destra l'anteprima esatta del mockup di riferimento senza doversi spostare o scrollare.

---

## Matrice di Confronto

| Criterio | Opzione 1 (Triade) | Opzione 2 (Dock) | Opzione 3 (4-Cards) | Opzione 4 (PiP) | Opzione 5 (Duo) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Somiglianza a "Procedura"** | ⭐⭐⭐⭐⭐ (Identica) | ⭐⭐⭐⭐ (Simile) | ⭐⭐⭐⭐ (Simile) | ⭐⭐ (Micro) | ⭐⭐⭐⭐⭐ (Gemella) |
| **Densità Full-Viewport** | 100% (No scroll) | 100% | 100% | 100% (Spazio max) | 100% |
| **Resa con 0 immagini** | Ottima (Box pulito) | Ottima | Ottima | Invisibile | Ottima |
| **Resa con 1-3 screenshot**| Bilanciata | Verticale | Compatta | On-demand | Immediata |
| **Spazio per Checklist** | Standard | Molto ampio | Compatto | Massimo | Ampio |
