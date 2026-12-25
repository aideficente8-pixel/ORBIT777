export type OrbitThemeId = 'cobalt' | 'neon';
export type OrbitLayoutId = 'forma-cosmos' | 'classic' | 'covers';

export const ORBIT_LAYOUTS: ReadonlyArray<{
  id: OrbitLayoutId;
  label: string;
  desc: string;
}> = [
  {
    id: 'covers',
    label: 'Copertine',
    desc: 'Vista pulita a 4 livelli (Project → Sezione → Card → Option) con cartella madre a sinistra e gruppo 2×2 a destra',
  },
  {
    id: 'forma-cosmos',
    label: 'Forma',
    desc: 'Layout Forma Cosmos: card autonome e scroll pagina intera su sfondo Cosmos',
  },
  {
    id: 'classic',
    label: 'Classico',
    desc: 'Copia originale di ORBIT 777 (layout bloccato a schermo intero)',
  },
];

export const ORBIT_THEMES: ReadonlyArray<{
  id: OrbitThemeId;
  label: string;
  swatch: string;
  accentSwatch: string;
  desc: string;
}> = [
  {
    id: 'cobalt',
    label: 'Cobalto',
    swatch: '#2563EB',
    accentSwatch: '#38BDF8',
    desc: 'Nero profondo, bordi blu elettrico, onde blu/ciano e card avanzamento bianca',
  },
  {
    id: 'neon',
    label: 'Neon scuro',
    swatch: '#A3FF12',
    accentSwatch: '#8B5CF6',
    desc: 'Nero profondo, verde lime neon, onde verde/ciano/viola e navigazione blu',
  },
];

const STORAGE_KEY = 'orbit-777-redesign-theme-v1';
const LAYOUT_STORAGE_KEY = 'orbit-777-layout-mode-v2';

function normalizeTheme(raw: unknown): OrbitThemeId {
  if (raw === 'neon' || raw === 'neon-dark' || raw === 'obsidian') return 'neon';
  return 'cobalt';
}

function normalizeLayout(raw: unknown): OrbitLayoutId {
  if (raw === 'classic' || raw === 'originale') return 'classic';
  if (raw === 'covers' || raw === 'copertine') return 'covers';
  return 'forma-cosmos';
}

export function loadOrbitLayout(): OrbitLayoutId {
  try {
    if (typeof window !== 'undefined') {
      const urlLayout = new URLSearchParams(window.location.search).get('layout');
      if (
        urlLayout === 'classic' ||
        urlLayout === 'originale' ||
        urlLayout === 'forma-cosmos' ||
        urlLayout === 'forma' ||
        urlLayout === 'covers' ||
        urlLayout === 'copertine'
      ) {
        return normalizeLayout(urlLayout);
      }
    }
    const raw = localStorage.getItem(LAYOUT_STORAGE_KEY);
    if (!raw) return 'forma-cosmos';
    return normalizeLayout(raw);
  } catch {
    return 'forma-cosmos';
  }
}

export function applyOrbitLayout(layout: OrbitLayoutId, syncUrl = false): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.orbitLayout = layout;
  if (syncUrl) {
    try {
      localStorage.setItem(LAYOUT_STORAGE_KEY, layout);
    } catch {
      // ignore storage errors
    }
    if (typeof window !== 'undefined') {
      try {
        const url = new URL(window.location.href);
        if (layout === 'forma-cosmos') {
          url.searchParams.delete('layout');
        } else {
          url.searchParams.set('layout', layout);
        }
        window.history.replaceState(null, '', url.toString());
      } catch {
        // ignore URL update errors
      }
    }
  }
}

export function loadOrbitTheme(): OrbitThemeId {
  try {
    if (typeof window !== 'undefined') {
      const urlTheme = new URLSearchParams(window.location.search).get('theme');
      if (urlTheme === 'cobalt' || urlTheme === 'neon' || urlTheme === 'neon-dark') {
        return normalizeTheme(urlTheme);
      }
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return 'cobalt';
    return normalizeTheme(raw);
  } catch {
    return 'cobalt';
  }
}

export function applyOrbitTheme(theme: OrbitThemeId): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.orbitTheme = theme;
  document.body.dataset.theme = theme === 'neon' ? 'personal-os' : 'cobalt';
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // ignore storage errors
  }
}
