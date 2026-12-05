export type SpellPhase =
  | 'idle'
  | 'phase1_detection'
  | 'phase2_charging'
  | 'phase3_explosion'
  | 'phase4_reveal'
  | 'phase5_final';

export interface SpellTimelineState {
  active: boolean;
  phase: SpellPhase;
  elapsedMs: number;
  totalDurationMs: number;
  progress: number; // 0..1 overall
  phaseProgress: number; // 0..1 within current phase
  shakeIntensity: number;
  flashAlpha: number;
}

// Total spell duration: 5.2 seconds (within 4–6 seconds requirement)
export const SPELL_DURATION_MS = 5200;

export const PHASE_WINDOWS = {
  phase1: { start: 0, end: 700 },       // Hand Detection & aura ignition
  phase2: { start: 700, end: 2000 },    // Energy Charging & rotating magic circle
  phase3: { start: 2000, end: 2700 },   // Magic Explosion, shockwave, flash, shake
  phase4: { start: 2700, end: 4000 },   // Text Reveal: MAGANGHUB BATCH 3
  phase5: { start: 4000, end: 5200 },   // Final Effect: floating text, slow particles, fade out
} as const;

export const MAGIC_COLORS = {
  cyan: '#22d3ee',
  blue: '#3b82f6',
  purple: '#a855f7',
  violet: '#7c3aed',
  white: '#f8fafc',
  electric: '#67e8f9',
} as const;

export const HAND_CONNECTIONS: ReadonlyArray<readonly [number, number]> = [
  // Thumb
  [0, 1], [1, 2], [2, 3], [3, 4],
  // Index
  [0, 5], [5, 6], [6, 7], [7, 8],
  // Middle
  [0, 9], [9, 10], [10, 11], [11, 12],
  // Ring
  [0, 13], [13, 14], [14, 15], [15, 16],
  // Pinky
  [0, 17], [17, 18], [18, 19], [19, 20],
  // Palm bridge
  [5, 9], [9, 13], [13, 17],
];

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - clamp(t, 0, 1), 3);
}

export function easeInOutQuad(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

export function easeOutBack(t: number): number {
  const x = clamp(t, 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

/**
 * Computes the current spell phase, normalized phase progress, screen shake, and flash alpha.
 */
export function evaluateSpellTimeline(elapsedMs: number): SpellTimelineState {
  if (elapsedMs < 0 || elapsedMs >= SPELL_DURATION_MS) {
    return {
      active: false,
      phase: 'idle',
      elapsedMs: 0,
      totalDurationMs: SPELL_DURATION_MS,
      progress: 0,
      phaseProgress: 0,
      shakeIntensity: 0,
      flashAlpha: 0,
    };
  }

  const progress = elapsedMs / SPELL_DURATION_MS;
  let phase: SpellPhase = 'phase1_detection';
  let phaseProgress = 0;
  let shakeIntensity = 0;
  let flashAlpha = 0;

  if (elapsedMs < PHASE_WINDOWS.phase1.end) {
    phase = 'phase1_detection';
    phaseProgress = elapsedMs / PHASE_WINDOWS.phase1.end;
    shakeIntensity = 0.5 * phaseProgress;
  } else if (elapsedMs < PHASE_WINDOWS.phase2.end) {
    phase = 'phase2_charging';
    phaseProgress =
      (elapsedMs - PHASE_WINDOWS.phase2.start) /
      (PHASE_WINDOWS.phase2.end - PHASE_WINDOWS.phase2.start);
    // Gentle escalating vibration during energy charging
    shakeIntensity = 1.5 + phaseProgress * 4.5;
  } else if (elapsedMs < PHASE_WINDOWS.phase3.end) {
    phase = 'phase3_explosion';
    phaseProgress =
      (elapsedMs - PHASE_WINDOWS.phase3.start) /
      (PHASE_WINDOWS.phase3.end - PHASE_WINDOWS.phase3.start);
    // Sharp initial explosion shockwave & flash that decays smoothly
    shakeIntensity = 14 * (1 - easeOutCubic(phaseProgress));
    flashAlpha = phaseProgress < 0.25 ? (1 - phaseProgress / 0.25) * 0.72 : 0;
  } else if (elapsedMs < PHASE_WINDOWS.phase4.end) {
    phase = 'phase4_reveal';
    phaseProgress =
      (elapsedMs - PHASE_WINDOWS.phase4.start) /
      (PHASE_WINDOWS.phase4.end - PHASE_WINDOWS.phase4.start);
    shakeIntensity = phaseProgress < 0.35 ? 3 * (1 - phaseProgress / 0.35) : 0;
  } else {
    phase = 'phase5_final';
    phaseProgress =
      (elapsedMs - PHASE_WINDOWS.phase5.start) /
      (PHASE_WINDOWS.phase5.end - PHASE_WINDOWS.phase5.start);
    shakeIntensity = 0;
  }

  return {
    active: true,
    phase,
    elapsedMs,
    totalDurationMs: SPELL_DURATION_MS,
    progress,
    phaseProgress,
    shakeIntensity,
    flashAlpha,
  };
}

/**
 * Generates jagged lightning bolt polyline points between two coordinates.
 */
export function generateLightningPoints(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  segments = 8,
  displacement = 24
): Array<{ x: number; y: number }> {
  const points: Array<{ x: number; y: number }> = [{ x: x1, y: y1 }];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const envelope = Math.sin(t * Math.PI);
    const offset = (Math.random() - 0.5) * 2 * displacement * envelope;
    points.push({
      x: x1 + dx * t + nx * offset,
      y: y1 + dy * t + ny * offset,
    });
  }
  points.push({ x: x2, y: y2 });
  return points;
}
