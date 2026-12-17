import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { LiveTrackingRefData } from '../../hooks/useHandTracking';
import {
  MAGIC_COLORS,
  easeOutCubic,
  evaluateSpellTimeline,
  generateLightningPoints,
  type SpellPhase,
} from '../../utils/animationUtils';
import type { LiveEffectType, Point3D, SpellType } from '../../utils/gestureDetection';
import { SPELL_BY_ID } from '../../utils/spellRegistry';
import { drawHandLandmarksOverlay } from '../Gesture/HandTracker';
import { drawMagicCircle } from './MagicCircle';
import { ParticleSystemEngine } from './ParticleSystem';

export interface ActiveLatchedEffect {
  effect: LiveEffectType;
  origin: Point3D;
  startTime: number;
}

export const LATCHED_EFFECT_DURATION_MS = 7000;

interface EnergyEffectProps {
  liveDataRef: React.MutableRefObject<LiveTrackingRefData>;
  spellStartTimeRef: React.MutableRefObject<number | null>;
  fadeStartTimeRef: React.MutableRefObject<number | null>;
  activeLatchedEffectRef: React.MutableRefObject<ActiveLatchedEffect | null>;
  spellOriginRef: React.MutableRefObject<Point3D>;
  isSpellActiveRef: React.MutableRefObject<boolean>;
  activeSpellType: SpellType;
  onPhaseChange?: (phase: SpellPhase) => void;
  onSpellComplete?: () => void;
  onAudioCue?: (cue: 'charging' | 'explosion' | 'lightning' | 'chord') => void;
}

function drawLightningBolt(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width = 2.2
) {
  const pts = generateLightningPoints(x1, y1, x2, y2, 7, 20);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((pt, idx) => {
    if (idx === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  });
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1, width * 0.45);
  ctx.stroke();
  ctx.restore();
}

const DISCO_COLORS = [
  'rgba(236, 72, 153, 0.32)',  // pink
  'rgba(34, 211, 238, 0.32)',  // cyan
  'rgba(168, 85, 247, 0.32)',  // purple
  'rgba(250, 204, 21, 0.28)',  // gold
  'rgba(52, 211, 153, 0.28)',  // emerald
];

function drawDiscoBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number
) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Pulsing club ambient wash
  const beat = 0.5 + 0.5 * Math.sin(timeSec * 12);
  const bgHue = DISCO_COLORS[Math.floor(timeSec * 5.5) % DISCO_COLORS.length];
  ctx.fillStyle = bgHue;
  ctx.globalAlpha = 0.32 + beat * 0.24;
  ctx.fillRect(0, 0, width, height);

  // 7 sweeping laser / spotlight cones from top & corners
  const sources = [
    { x: 0, y: 0, speed: 2.6, offset: 0.2 },
    { x: width * 0.18, y: -20, speed: -2.4, offset: 0.8 },
    { x: width * 0.36, y: -20, speed: 3.1, offset: 1.5 },
    { x: width * 0.5, y: -20, speed: -2.9, offset: 2.1 },
    { x: width * 0.64, y: -20, speed: 2.7, offset: 2.9 },
    { x: width * 0.82, y: -20, speed: -2.5, offset: 3.6 },
    { x: width, y: 0, speed: 2.8, offset: 4.2 },
  ];

  sources.forEach((src, idx) => {
    const angle = Math.PI / 2 + Math.sin(timeSec * src.speed + src.offset) * 0.58;
    const len = Math.max(width, height) * 1.3;
    const spread = 0.16;

    const grad = ctx.createLinearGradient(
      src.x,
      src.y,
      src.x + Math.cos(angle) * len,
      src.y + Math.sin(angle) * len
    );
    const col = DISCO_COLORS[(idx + Math.floor(timeSec * 2.5)) % DISCO_COLORS.length];
    grad.addColorStop(0, col);
    grad.addColorStop(1, 'rgba(0,0,0,0)');

    ctx.globalAlpha = 0.85;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(src.x, src.y);
    ctx.lineTo(
      src.x + Math.cos(angle - spread) * len,
      src.y + Math.sin(angle - spread) * len
    );
    ctx.lineTo(
      src.x + Math.cos(angle + spread) * len,
      src.y + Math.sin(angle + spread) * len
    );
    ctx.closePath();
    ctx.fill();
  });

  // Spinning disco ball at top center
  const bx = width * 0.5;
  const by = 56;
  const br = 30;
  ctx.globalAlpha = 0.95;
  const ballGrad = ctx.createRadialGradient(bx - 8, by - 8, 4, bx, by, br);
  ballGrad.addColorStop(0, '#f8fafc');
  ballGrad.addColorStop(0.5, '#94a3b8');
  ballGrad.addColorStop(1, '#334155');
  ctx.fillStyle = ballGrad;
  ctx.beginPath();
  ctx.arc(bx, by, br, 0, Math.PI * 2);
  ctx.fill();

  // Facet sparkles on the disco ball
  for (let i = 0; i < 10; i++) {
    const fa = timeSec * 3 + i * 0.65;
    const fx = bx + Math.cos(fa) * (br * 0.62);
    const fy = by + Math.sin(fa * 1.3) * (br * 0.55);
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#67e8f9';
    ctx.fillRect(fx - 2, fy - 2, 4, 4);
  }

  ctx.restore();
}

function drawRainClouds(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number,
  alpha = 1
) {
  ctx.save();

  // Overcast ("mendung") atmospheric darkening across the scene
  const overcast = ctx.createLinearGradient(0, 0, 0, height);
  overcast.addColorStop(0, `rgba(15, 23, 42, ${(0.56 * alpha).toFixed(3)})`);
  overcast.addColorStop(0.55, `rgba(30, 41, 59, ${(0.38 * alpha).toFixed(3)})`);
  overcast.addColorStop(1, `rgba(15, 23, 42, ${(0.28 * alpha).toFixed(3)})`);
  ctx.fillStyle = overcast;
  ctx.fillRect(0, 0, width, height);

  // Single large storm cloud centered at top
  const drift = Math.sin(timeSec * 0.8) * 8;
  const cx = width * 0.5 + drift;
  const cy = 72;
  const scale = Math.min(width / 520, 1.35);

  const puffs = [
    { dx: -115, dy: 14, r: 54 },
    { dx: -60, dy: -6, r: 68 },
    { dx: 0, dy: -16, r: 78 },
    { dx: 64, dy: -4, r: 66 },
    { dx: 118, dy: 14, r: 52 },
  ];

  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  for (const puff of puffs) {
    const px = cx + puff.dx * scale;
    const py = cy + puff.dy * scale;
    const pr = puff.r * scale;

    const grad = ctx.createRadialGradient(px, py - pr * 0.25, pr * 0.15, px, py, pr);
    grad.addColorStop(0, 'rgba(100, 116, 139, 0.95)');
    grad.addColorStop(0.55, 'rgba(51, 65, 85, 0.92)');
    grad.addColorStop(1, 'rgba(30, 41, 59, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawMonkeyFace(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number,
  alpha = 1
) {
  const cx = width * 0.5;
  const cy = height * 0.37 + Math.sin(timeSec * 6) * 8;
  const size = Math.min(width, height) * 0.34;
  const wobble = Math.sin(timeSec * 5) * 0.08;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(cx, cy);
  ctx.rotate(wobble);

  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(side * size * 0.48, -size * 0.05, size * 0.17, 0, Math.PI * 2);
    ctx.fillStyle = '#78350f';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(side * size * 0.48, -size * 0.05, size * 0.1, 0, Math.PI * 2);
    ctx.fillStyle = '#fcd34d';
    ctx.fill();
  }

  ctx.beginPath();
  ctx.arc(0, 0, size * 0.46, 0, Math.PI * 2);
  ctx.fillStyle = '#92400e';
  ctx.fill();

  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(side * size * 0.15, -size * 0.1, size * 0.17, 0, Math.PI * 2);
    ctx.fillStyle = '#fde68a';
    ctx.fill();
  }

  ctx.beginPath();
  ctx.ellipse(0, size * 0.16, size * 0.32, size * 0.22, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#fde68a';
  ctx.fill();

  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(side * size * 0.15, -size * 0.1, size * 0.06, 0, Math.PI * 2);
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(side * size * 0.15 - size * 0.02, -size * 0.12, size * 0.02, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }

  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(side * size * 0.06, size * 0.09, size * 0.025, 0, Math.PI * 2);
    ctx.fillStyle = '#78350f';
    ctx.fill();
  }

  ctx.beginPath();
  ctx.arc(0, size * 0.14, size * 0.17, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = Math.max(3, size * 0.03);
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.restore();
}

export const EnergyEffect: React.FC<EnergyEffectProps> = ({
  liveDataRef,
  spellStartTimeRef,
  fadeStartTimeRef,
  activeLatchedEffectRef,
  spellOriginRef,
  isSpellActiveRef,
  activeSpellType,
  onPhaseChange,
  onSpellComplete,
  onAudioCue,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const particleEngineRef = useRef(new ParticleSystemEngine());

  const [textRevealState, setTextRevealState] = useState<'hidden' | 'reveal' | 'fading'>(
    'hidden'
  );

  const callbacksRef = useRef({ onPhaseChange, onSpellComplete, onAudioCue });
  callbacksRef.current = { onPhaseChange, onSpellComplete, onAudioCue };

  // Lightweight 60fps 2D Canvas animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastFrameTime = performance.now();
    let lastStartTime: number | null = null;
    let lastPhase: SpellPhase = 'idle';
    let lastTextState: 'hidden' | 'reveal' | 'fading' = 'hidden';
    let explosionTriggered = false;
    let chargingAudioTriggered = false;
    let chordAudioTriggered = false;

    const resizeCanvas = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const renderLoop = (now: number) => {
      resizeCanvas();

      const dtSec = (now - lastFrameTime) / 1000;
      lastFrameTime = now;
      const timeSec = now / 1000;

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = canvas.width / dpr;
      const height = canvas.height / dpr;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const tracking = liveDataRef.current;
      const engine = particleEngineRef.current;

      const startTime = spellStartTimeRef.current;
      const fadeStart = fadeStartTimeRef.current;

      // Reset per-cast trigger flags whenever a new spell starts or spell is cleared externally
      if (startTime !== lastStartTime) {
        lastStartTime = startTime;
        explosionTriggered = false;
        chargingAudioTriggered = false;
        chordAudioTriggered = false;
        if (startTime === null) {
          lastPhase = 'idle';
        }
      }

      const fadeElapsed = fadeStart !== null ? Math.max(0, now - fadeStart) : -1;
      const spell =
        startTime !== null
          ? evaluateSpellTimeline(Math.max(0, now - startTime), fadeElapsed)
          : evaluateSpellTimeline(-1);

      if (startTime !== null && !spell.active) {
        spellStartTimeRef.current = null;
        fadeStartTimeRef.current = null;
        lastStartTime = null;
        isSpellActiveRef.current = false;
        explosionTriggered = false;
        chargingAudioTriggered = false;
        chordAudioTriggered = false;
        if (lastPhase !== 'idle') {
          lastPhase = 'idle';
          callbacksRef.current.onPhaseChange?.('idle');
        }
        if (lastTextState !== 'hidden') {
          lastTextState = 'hidden';
          setTextRevealState('hidden');
        }
        if (stageRef.current) {
          stageRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
        }
        callbacksRef.current.onSpellComplete?.();
      }

      if (spell.active && spell.phase !== lastPhase) {
        lastPhase = spell.phase;
        callbacksRef.current.onPhaseChange?.(spell.phase);
      }

      // Subtle screen shake only on explosion
      if (stageRef.current) {
        if (spell.phase === 'phase3_explosion' && spell.shakeIntensity > 0.5) {
          const sx = (Math.random() - 0.5) * spell.shakeIntensity;
          const sy = (Math.random() - 0.5) * spell.shakeIntensity;
          stageRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
        } else {
          stageRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
        }
      }

      const activePalm = tracking.landmarks
        ? tracking.recognition.handInfo.palmCenter
        : spellOriginRef.current;
      if (tracking.landmarks) {
        spellOriginRef.current = activePalm;
      }
      const originX = (1 - activePalm.x) * width;
      const originY = activePalm.y * height;

      // Subtle fingertip sparks when a password gesture or spell is active
      if (tracking.matchedSpell !== null || spell.active) {
        const handsForSparks =
          tracking.allLandmarks.length > 0
            ? tracking.allLandmarks
            : tracking.landmarks
            ? [tracking.landmarks]
            : [];
        const tips = [4, 8, 12, 16, 20];
        for (const lmList of handsForSparks) {
          if (!lmList || lmList.length < 21) continue;
          for (const tipIdx of tips) {
            const lm = lmList[tipIdx];
            if (Math.random() < 0.18) {
              engine.spawnFingertipSparks((1 - lm.x) * width, lm.y * height, 1);
            }
          }
        }
      }

      // Latched 10-second effects unlocked by gesture codes (Disco, Rain Cloud, Love Spam, Monkey Face)
      const latched = activeLatchedEffectRef.current;
      if (!spell.active && latched) {
        const latchedElapsed = now - latched.startTime;
        if (latchedElapsed >= LATCHED_EFFECT_DURATION_MS) {
          activeLatchedEffectRef.current = null;
        } else {
          const fadeAlpha =
            latchedElapsed > LATCHED_EFFECT_DURATION_MS - 800
              ? (LATCHED_EFFECT_DURATION_MS - latchedElapsed) / 800
              : 1;

          if (latched.effect === 'disco') {
            drawDiscoBackdrop(ctx, width, height, timeSec);
            engine.spawnDiscoSparkles(width, height, 8);
          } else if (latched.effect === 'rain_cloud') {
            drawRainClouds(ctx, width, height, timeSec, fadeAlpha);
            engine.spawnRain(width, 16);
          } else if (latched.effect === 'love_spam') {
            const hx = (1 - latched.origin.x) * width;
            const hy = latched.origin.y * height;
            engine.spawnHearts(hx, hy, 14);
          } else if (latched.effect === 'monkey_face') {
            drawMonkeyFace(ctx, width, height, timeSec, fadeAlpha);
          }
        }
      }

      const spellBoost = spell.active ? 1 : 0;
      drawHandLandmarksOverlay(ctx, width, height, tracking, timeSec, spellBoost);

      if (spell.active) {
        if (spell.phase === 'phase1_detection') {
          const r = 40 + spell.phaseProgress * 40;
          drawMagicCircle(ctx, {
            x: originX,
            y: originY,
            radius: r,
            rotation: timeSec * 1.4,
            alpha: 0.45 + spell.phaseProgress * 0.4,
          });
        } else if (spell.phase === 'phase2_charging') {
          if (!chargingAudioTriggered) {
            chargingAudioTriggered = true;
            callbacksRef.current.onAudioCue?.('charging');
          }

          const eased = easeOutCubic(spell.phaseProgress);
          const radius = 80 + eased * 75;

          drawMagicCircle(ctx, {
            x: originX,
            y: originY,
            radius,
            rotation: timeSec * (2.0 + spell.phaseProgress * 2.5),
            alpha: 0.85,
          });

          engine.spawnConvergingTrails(originX, originY, 2);

          if (Math.random() < 0.2) {
            const a = Math.random() * Math.PI * 2;
            drawLightningBolt(
              ctx,
              originX,
              originY,
              originX + Math.cos(a) * radius * 1.15,
              originY + Math.sin(a) * radius * 1.15,
              MAGIC_COLORS.electric,
              1.8
            );
          }
        } else if (spell.phase === 'phase3_explosion') {
          if (!explosionTriggered) {
            explosionTriggered = true;
            callbacksRef.current.onAudioCue?.('explosion');
            callbacksRef.current.onAudioCue?.('lightning');
            engine.spawnExplosionBurst(originX, originY, 48);
            engine.spawnShockwave(
              originX,
              originY,
              Math.max(width, height) * 0.65,
              MAGIC_COLORS.cyan,
              8
            );
            engine.spawnShockwave(
              originX,
              originY,
              Math.max(width, height) * 0.45,
              MAGIC_COLORS.purple,
              6
            );
          }

          if (Math.random() < 0.35) {
            const angle = Math.random() * Math.PI * 2;
            const dist = 140 + Math.random() * 240;
            drawLightningBolt(
              ctx,
              originX,
              originY,
              originX + Math.cos(angle) * dist,
              originY + Math.sin(angle) * dist,
              Math.random() > 0.5 ? MAGIC_COLORS.cyan : MAGIC_COLORS.purple,
              2.2
            );
          }
        } else if (spell.phase === 'phase4_reveal' || spell.phase === 'phase5_final') {
          const cx = width / 2;
          const cy = height / 2;

          if (spell.phase === 'phase4_reveal') {
            if (!chordAudioTriggered) {
              chordAudioTriggered = true;
              callbacksRef.current.onAudioCue?.('chord');
              engine.spawnExplosionBurst(cx, cy, 32);
            }
            if (lastTextState !== 'reveal') {
              lastTextState = 'reveal';
              setTextRevealState('reveal');
            }
          } else {
            if (lastTextState !== 'fading') {
              lastTextState = 'fading';
              setTextRevealState('fading');
            }
          }

          if (Math.random() < 0.3) {
            engine.spawnAmbientEmbers(width, height, 1);
          }
        }
      } else if (lastTextState !== 'hidden') {
        lastTextState = 'hidden';
        setTextRevealState('hidden');
      }

      engine.update(dtSec);
      engine.render(ctx);

      if (spell.flashAlpha > 0.01) {
        ctx.fillStyle = `rgba(224, 242, 254, ${(spell.flashAlpha * 0.55).toFixed(3)})`;
        ctx.fillRect(0, 0, width, height);
      }

      ctx.restore();
      rafId = requestAnimationFrame(renderLoop);
    };

    rafId = requestAnimationFrame(renderLoop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resizeCanvas);
      particleEngineRef.current.clear();
    };
  }, [
    liveDataRef,
    spellStartTimeRef,
    fadeStartTimeRef,
    activeLatchedEffectRef,
    spellOriginRef,
    isSpellActiveRef,
  ]);

  return (
    <div ref={stageRef} className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {/* Lightweight 60fps HTML5 Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Phase 4 & 5: Cinematic Text Reveal */}
      <AnimatePresence>
        {textRevealState !== 'hidden' && (
          <motion.div
            key="maganghub-reveal"
            initial={{ opacity: 0, scale: 0.75 }}
            animate={
              textRevealState === 'fading'
                ? { opacity: 0, scale: 1.03 }
                : { opacity: 1, scale: 1 }
            }
            exit={{ opacity: 0, scale: 1.05 }}
            transition={{
              duration: textRevealState === 'fading' ? 0.8 : 0.45,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
          >
            {/* Logo MagangHub di belakang tulisan */}
            <img
              src="/maganghub-logo.png"
              alt="MagangHub Emblem"
              className="pointer-events-none absolute h-64 w-64 object-contain opacity-85 sm:h-80 sm:w-80 md:h-96 md:w-96"
              style={{
                filter:
                  'drop-shadow(0 0 28px rgba(34, 211, 238, 0.75)) drop-shadow(0 0 60px rgba(59, 130, 246, 0.55))',
              }}
            />

            <div className="animate-float-arcane relative max-w-4xl px-6 py-6 sm:px-10">
              <div className="animate-energy-sweep pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-transparent via-white/40 to-transparent blur-sm" />

              <h1
                className="font-display relative text-2xl leading-tight font-extrabold tracking-wide text-white sm:text-4xl md:text-5xl"
                style={{
                  textShadow:
                    '0 0 14px rgba(34, 211, 238, 0.9), 0 0 32px rgba(168, 85, 247, 0.75)',
                }}
              >
                {SPELL_BY_ID[activeSpellType].headline}
              </h1>

              <div className="mt-4 flex items-center justify-center gap-3">
                <span className="h-[2px] w-10 bg-gradient-to-r from-transparent to-cyan-400 sm:w-20" />
                <p
                  className="font-display bg-gradient-to-r from-cyan-300 via-white to-purple-300 bg-clip-text text-lg font-bold tracking-[0.16em] text-transparent sm:text-2xl md:text-3xl"
                  style={{
                    filter: 'drop-shadow(0 0 12px rgba(34, 211, 238, 0.8))',
                  }}
                >
                  {SPELL_BY_ID[activeSpellType].subline}
                </p>
                <span className="h-[2px] w-10 bg-gradient-to-l from-transparent to-purple-400 sm:w-20" />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
