/**
 * ORBIT Semantic Status & Completion Progress Scale
 *
 * Separates visual theme (Cobalto vs Neon scuro) from semantic state meaning:
 * - Green  (#22C55E): completed, verified, healthy
 * - Yellow (#FACC15): intermediate progress, in-progress attention, moderate warning
 * - Red    (#EF4444): error, real blocker, severe criticality, urgent/overdue action
 * - Blue   (#3B82F6): navigation, selected elements, active actions / ongoing work
 * - Gray   (#64748B): to-do, waiting, not started, neutral
 *
 * Completion thresholds (configurable):
 * - notStarted: progress === 0 && !urgent && !blocked && !started => Gray ("Non iniziato")
 * - low:        0..30%  (when started or critical/overdue)       => Red
 * - mid:        31..69%                                          => Yellow
 * - high:       70..100%                                         => Green
 */

export interface CompletionThresholds {
  lowMax: number;
  midMax: number;
}

export const DEFAULT_COMPLETION_THRESHOLDS: CompletionThresholds = {
  lowMax: 30,
  midMax: 69,
};

export type SemanticBand = 'not-started' | 'red' | 'yellow' | 'green';

export interface CompletionState {
  band: SemanticBand;
  color: string;
  barGradient: string;
  label: string;
  shortLabel: string;
  isUrgent: boolean;
}

export interface CompletionContext {
  /** Number of tasks actively in progress or completed */
  hasActivity?: boolean;
  /** Real blocker or overdue/critical issue independent of percentage */
  blocked?: boolean;
  overdue?: boolean;
  critical?: boolean;
  thresholds?: CompletionThresholds;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function lerp(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t);
}

/**
 * Computes a continuous red -> yellow -> green RGB color for a completion percentage.
 * 0-30%: Red (#EF4444 -> #F97316)
 * 31-69%: Yellow/Amber (#F59E0B -> #FACC15 -> #A3E635)
 * 70-100%: Green (#4ADE80 -> #22C55E)
 */
export function continuousCompletionColor(
  rawPct: number,
  ctx: CompletionContext = {},
): string {
  const pct = clamp(Math.round(rawPct), 0, 100);
  const {hasActivity = pct > 0, blocked = false, overdue = false, critical = false} = ctx;

  if (pct === 0 && !hasActivity && !blocked && !overdue && !critical) {
    return '#64748B'; // Neutral gray: "Non iniziato", NOT error!
  }

  const thresholds = ctx.thresholds || DEFAULT_COMPLETION_THRESHOLDS;

  if (pct <= thresholds.lowMax) {
    const t = thresholds.lowMax > 0 ? pct / thresholds.lowMax : 0;
    // #EF4444 (239,68,68) -> #F97316 (249,115,22)
    return `rgb(${lerp(239, 249, t)}, ${lerp(68, 115, t)}, ${lerp(68, 22, t)})`;
  }

  if (pct <= thresholds.midMax) {
    const span = Math.max(1, thresholds.midMax - thresholds.lowMax);
    const t = (pct - thresholds.lowMax) / span;
    // #F59E0B (245,158,11) -> #FACC15 (250,204,21) -> #84CC16 (132,204,22)
    if (t < 0.65) {
      const k = t / 0.65;
      return `rgb(${lerp(245, 250, k)}, ${lerp(158, 204, k)}, ${lerp(11, 21, k)})`;
    }
    const k = (t - 0.65) / 0.35;
    return `rgb(${lerp(250, 163, k)}, ${lerp(204, 230, k)}, ${lerp(21, 53, k)})`;
  }

  const span = Math.max(1, 100 - thresholds.midMax);
  const t = (pct - thresholds.midMax) / span;
  // #4ADE80 (74,222,128) -> #22C55E (34,197,94)
  return `rgb(${lerp(74, 34, t)}, ${lerp(222, 197, t)}, ${lerp(128, 94, t)})`;
}

export function resolveCompletionState(
  rawPct: number,
  ctx: CompletionContext = {},
): CompletionState {
  const pct = clamp(Math.round(rawPct), 0, 100);
  const thresholds = ctx.thresholds || DEFAULT_COMPLETION_THRESHOLDS;
  const isUrgent = Boolean(ctx.blocked || ctx.overdue || ctx.critical);
  const hasActivity = ctx.hasActivity ?? pct > 0;

  if (pct === 0 && !hasActivity && !isUrgent) {
    return {
      band: 'not-started',
      color: '#94A3B8',
      barGradient: 'linear-gradient(90deg, #475569 0%, #64748B 100%)',
      label: 'Non iniziato',
      shortLabel: 'Da avviare',
      isUrgent: false,
    };
  }

  const color = continuousCompletionColor(pct, ctx);

  if (pct <= thresholds.lowMax) {
    return {
      band: 'red',
      color,
      barGradient: `linear-gradient(90deg, #EF4444 0%, ${color} 100%)`,
      label: isUrgent ? 'Critico / In ritardo' : 'Avanzamento iniziale',
      shortLabel: isUrgent ? 'Critico' : 'Basso',
      isUrgent,
    };
  }

  if (pct <= thresholds.midMax) {
    return {
      band: 'yellow',
      color,
      barGradient: `linear-gradient(90deg, #F59E0B 0%, #FACC15 62%, ${color} 100%)`,
      label: 'In avanzamento',
      shortLabel: 'Intermedio',
      isUrgent,
    };
  }

  return {
    band: 'green',
    color,
    barGradient:
      pct >= 100
        ? 'linear-gradient(90deg, #22C55E 0%, #4ADE80 100%)'
        : `linear-gradient(90deg, #4ADE80 0%, #22C55E 100%)`,
    label: pct >= 100 ? 'Completato' : 'In linea / Avanzato',
    shortLabel: pct >= 100 ? 'Completato' : 'Sano',
    isUrgent,
  };
}

export function isTaskUrgent(task: {
  status: string;
  priority: string;
  blocked?: boolean;
  dueDate?: string;
}): boolean {
  if (task.status === 'Completato') return false;
  if (task.blocked) return true;
  if (task.priority === 'Critica') return true;
  if (task.dueDate) {
    const dueMs = Date.parse(task.dueDate);
    if (Number.isFinite(dueMs)) {
      const endOfToday = new Date();
      endOfToday.setHours(23, 59, 59, 999);
      if (dueMs <= endOfToday.getTime()) return true;
    }
  }
  return false;
}
