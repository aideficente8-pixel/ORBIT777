export type OrbitThemeId = 'cobalt' | 'neon';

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

function normalizeTheme(raw: unknown): OrbitThemeId {
  if (raw === 'neon' || raw === 'neon-dark' || raw === 'obsidian') return 'neon';
  return 'cobalt';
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
