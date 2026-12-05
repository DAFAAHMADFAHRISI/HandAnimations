import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import * as THREE from 'three';
import type { LiveTrackingRefData } from '../../hooks/useHandTracking';
import {
  MAGIC_COLORS,
  easeOutCubic,
  evaluateSpellTimeline,
  generateLightningPoints,
  type SpellPhase,
} from '../../utils/animationUtils';
import type { Point3D } from '../../utils/gestureDetection';
import { drawHandLandmarksOverlay } from '../Gesture/HandTracker';
import { drawMagicCircle } from './MagicCircle';
import { ParticleSystemEngine } from './ParticleSystem';

interface EnergyEffectProps {
  liveDataRef: React.MutableRefObject<LiveTrackingRefData>;
  spellStartTimeRef: React.MutableRefObject<number | null>;
  spellOriginRef: React.MutableRefObject<Point3D>;
  isSpellActiveRef: React.MutableRefObject<boolean>;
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
  width = 2.5
) {
  const pts = generateLightningPoints(x1, y1, x2, y2, 9, 26);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((pt, idx) => {
    if (idx === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  });
  ctx.stroke();

  // Bright white inner core
  ctx.strokeStyle = '#ffffff';
  ctx.shadowBlur = 6;
  ctx.lineWidth = Math.max(1, width * 0.45);
  ctx.stroke();
  ctx.restore();
}

export const EnergyEffect: React.FC<EnergyEffectProps> = ({
  liveDataRef,
  spellStartTimeRef,
  spellOriginRef,
  isSpellActiveRef,
  onPhaseChange,
  onSpellComplete,
  onAudioCue,
}) => {
  const threeContainerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const particleEngineRef = useRef(new ParticleSystemEngine());

  const [textRevealState, setTextRevealState] = useState<'hidden' | 'reveal' | 'fading'>(
    'hidden'
  );

  const callbacksRef = useRef({ onPhaseChange, onSpellComplete, onAudioCue });
  callbacksRef.current = { onPhaseChange, onSpellComplete, onAudioCue };

  // Lightweight Three.js 3D arcane starfield backdrop
  useEffect(() => {
    const container = threeContainerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let rafId = 0;

    try {
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(
        60,
        container.clientWidth / Math.max(1, container.clientHeight),
        0.1,
        1000
      );
      camera.position.z = 5;

      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      renderer.setSize(container.clientWidth, container.clientHeight);
      container.appendChild(renderer.domElement);

      const starCount = 260;
      const positions = new Float32Array(starCount * 3);
      const colors = new Float32Array(starCount * 3);
      const colorCyan = new THREE.Color('#22d3ee');
      const colorPurple = new THREE.Color('#a855f7');
      const colorBlue = new THREE.Color('#3b82f6');

      for (let i = 0; i < starCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 18;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 12;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 10;

        const c = i % 3 === 0 ? colorCyan : i % 3 === 1 ? colorPurple : colorBlue;
        colors[i * 3] = c.r;
        colors[i * 3 + 1] = c.g;
        colors[i * 3 + 2] = c.b;
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      const material = new THREE.PointsMaterial({
        size: 0.06,
        vertexColors: true,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
      });

      const points = new THREE.Points(geometry, material);
      scene.add(points);

      const handleResize = () => {
        if (!container || !renderer) return;
        const w = container.clientWidth;
        const h = Math.max(1, container.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };

      window.addEventListener('resize', handleResize);

      const animate3D = () => {
        const speedBoost = isSpellActiveRef.current ? 0.0045 : 0.0008;
        points.rotation.z += speedBoost;
        points.rotation.y += speedBoost * 0.6;
        renderer?.render(scene, camera);
        rafId = requestAnimationFrame(animate3D);
      };
      rafId = requestAnimationFrame(animate3D);

      return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener('resize', handleResize);
        geometry.dispose();
        material.dispose();
        renderer?.dispose();
        if (renderer?.domElement && renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    } catch {
      // Gracefully skip 3D backdrop if WebGL context cannot be created
      return;
    }
  }, [isSpellActiveRef]);

  // Main 60fps 2D Canvas animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastFrameTime = performance.now();
    let lastPhase: SpellPhase = 'idle';
    let lastTextState: 'hidden' | 'reveal' | 'fading' = 'hidden';
    let explosionTriggered = false;
    let chargingAudioTriggered = false;
    let chordAudioTriggered = false;

    const resizeCanvas = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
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

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.width / dpr;
      const height = canvas.height / dpr;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const tracking = liveDataRef.current;
      const engine = particleEngineRef.current;

      // Evaluate spell timeline if active
      const startTime = spellStartTimeRef.current;
      const spell =
        startTime !== null
          ? evaluateSpellTimeline(now - startTime)
          : evaluateSpellTimeline(-1);

      if (startTime !== null && !spell.active) {
        // Spell just finished
        spellStartTimeRef.current = null;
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

      // Apply screen shake via direct DOM transform (no React re-render)
      if (stageRef.current) {
        if (spell.shakeIntensity > 0.2) {
          const sx = (Math.random() - 0.5) * 2 * spell.shakeIntensity;
          const sy = (Math.random() - 0.5) * 2 * spell.shakeIntensity;
          stageRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
        } else {
          stageRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
        }
      }

      // Determine spell origin in screen space (tracks hand if visible, otherwise last known palm)
      const activePalm = tracking.landmarks
        ? tracking.recognition.handInfo.palmCenter
        : spellOriginRef.current;
      if (tracking.landmarks) {
        spellOriginRef.current = activePalm;
      }
      const originX = (1 - activePalm.x) * width;
      const originY = activePalm.y * height;

      // Spawn subtle fingertip particles whenever a hand is detected
      if (tracking.landmarks && tracking.landmarks.length >= 21) {
        if (tracking.recognition.isThreeFingerGesture || spell.active) {
          const tips = [8, 12, 16];
          for (const tipIdx of tips) {
            const lm = tracking.landmarks[tipIdx];
            if (Math.random() < 0.45) {
              engine.spawnFingertipSparks((1 - lm.x) * width, lm.y * height, 1);
            }
          }
        }
      }

      // Draw hand skeleton & energy outline
      const spellBoost = spell.active ? 1 : 0;
      drawHandLandmarksOverlay(ctx, width, height, tracking, timeSec, spellBoost);

      // Phase-specific magic rendering
      if (spell.active) {
        if (spell.phase === 'phase1_detection') {
          const r = 45 + spell.phaseProgress * 45;
          drawMagicCircle(ctx, {
            x: originX,
            y: originY,
            radius: r,
            rotation: timeSec * 1.4,
            alpha: 0.45 + spell.phaseProgress * 0.45,
          });
        } else if (spell.phase === 'phase2_charging') {
          if (!chargingAudioTriggered) {
            chargingAudioTriggered = true;
            callbacksRef.current.onAudioCue?.('charging');
          }

          const eased = easeOutCubic(spell.phaseProgress);
          const radius = 85 + eased * 95;

          // Radial charging glow at palm
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const glow = ctx.createRadialGradient(
            originX,
            originY,
            4,
            originX,
            originY,
            radius * 1.5
          );
          glow.addColorStop(0, 'rgba(248, 250, 252, 0.85)');
          glow.addColorStop(0.25, 'rgba(34, 211, 238, 0.55)');
          glow.addColorStop(0.65, 'rgba(168, 85, 247, 0.25)');
          glow.addColorStop(1, 'rgba(3, 7, 18, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(originX, originY, radius * 1.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          drawMagicCircle(ctx, {
            x: originX,
            y: originY,
            radius,
            rotation: timeSec * (2.2 + spell.phaseProgress * 3.5),
            alpha: 0.92,
          });

          engine.spawnConvergingTrails(originX, originY, 5);

          // Occasional electric arcs around charging orb
          if (Math.random() < 0.38) {
            const a = Math.random() * Math.PI * 2;
            drawLightningBolt(
              ctx,
              originX,
              originY,
              originX + Math.cos(a) * radius * 1.25,
              originY + Math.sin(a) * radius * 1.25,
              MAGIC_COLORS.electric,
              2
            );
          }
        } else if (spell.phase === 'phase3_explosion') {
          if (!explosionTriggered) {
            explosionTriggered = true;
            callbacksRef.current.onAudioCue?.('explosion');
            callbacksRef.current.onAudioCue?.('lightning');
            engine.spawnExplosionBurst(originX, originY, 160);
            engine.spawnShockwave(originX, originY, Math.max(width, height) * 0.75, MAGIC_COLORS.cyan, 12);
            engine.spawnShockwave(originX, originY, Math.max(width, height) * 0.55, MAGIC_COLORS.purple, 8);
          }

          // Expanding radial lightning bolts
          if (Math.random() < 0.75) {
            const angle = Math.random() * Math.PI * 2;
            const dist = 160 + Math.random() * 340;
            drawLightningBolt(
              ctx,
              originX,
              originY,
              originX + Math.cos(angle) * dist,
              originY + Math.sin(angle) * dist,
              Math.random() > 0.5 ? MAGIC_COLORS.cyan : MAGIC_COLORS.purple,
              3
            );
          }
        } else if (spell.phase === 'phase4_reveal' || spell.phase === 'phase5_final') {
          const cx = width / 2;
          const cy = height / 2;

          if (spell.phase === 'phase4_reveal') {
            if (!chordAudioTriggered) {
              chordAudioTriggered = true;
              callbacksRef.current.onAudioCue?.('chord');
              engine.spawnExplosionBurst(cx, cy, 90);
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

          const circleAlpha =
            spell.phase === 'phase4_reveal'
              ? 0.85
              : Math.max(0, 0.85 * (1 - spell.phaseProgress));

          const baseRadius = Math.min(width, height) * 0.34;
          drawMagicCircle(ctx, {
            x: cx,
            y: cy,
            radius: baseRadius,
            rotation: timeSec * 0.75,
            alpha: circleAlpha,
            glowIntensity: 28,
          });

          // Electric lightning arcs framing the MAGANGHUB BATCH 3 title
          if (spell.phase === 'phase4_reveal' && Math.random() < 0.55) {
            const side = Math.random() > 0.5 ? 1 : -1;
            const xStart = cx + side * (Math.random() * 180 + 40);
            const yStart = cy + (Math.random() - 0.5) * 140;
            const xEnd = xStart + (Math.random() - 0.5) * 220;
            const yEnd = yStart + (Math.random() - 0.5) * 140;
            drawLightningBolt(
              ctx,
              xStart,
              yStart,
              xEnd,
              yEnd,
              Math.random() > 0.4 ? MAGIC_COLORS.electric : MAGIC_COLORS.purple,
              2.2
            );
          }

          // Slow ambient embers drifting in final phase
          if (Math.random() < 0.65) {
            engine.spawnAmbientEmbers(width, height, 2);
          }
        }
      } else if (lastTextState !== 'hidden') {
        lastTextState = 'hidden';
        setTextRevealState('hidden');
      }

      engine.update(dtSec);
      engine.render(ctx);

      // Brief explosion flash overlay
      if (spell.flashAlpha > 0.01) {
        ctx.fillStyle = `rgba(224, 242, 254, ${spell.flashAlpha.toFixed(3)})`;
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
  }, [liveDataRef, spellStartTimeRef, spellOriginRef, isSpellActiveRef]);

  return (
    <div ref={stageRef} className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {/* Three.js 3D arcane particle backdrop */}
      <div ref={threeContainerRef} className="absolute inset-0 opacity-80" />

      {/* Main 60fps HTML5 Canvas for hand energy, magic circle, particles & lightning */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Phase 4 & 5: Cinematic MAGANGHUB BATCH 3 Text Reveal */}
      <AnimatePresence>
        {textRevealState !== 'hidden' && (
          <motion.div
            key="maganghub-reveal"
            initial={{ opacity: 0, scale: 0.35, filter: 'blur(16px)' }}
            animate={
              textRevealState === 'fading'
                ? { opacity: 0, scale: 1.06, filter: 'blur(6px)' }
                : { opacity: 1, scale: 1, filter: 'blur(0px)' }
            }
            exit={{ opacity: 0, scale: 1.1, filter: 'blur(10px)' }}
            transition={{
              duration: textRevealState === 'fading' ? 1.0 : 0.65,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center"
          >
            <div className="animate-float-arcane relative inline-flex flex-col items-center">
              {/* Backlit aura behind text */}
              <div
                className="pointer-events-none absolute -inset-x-16 -inset-y-10 rounded-full opacity-75 blur-3xl"
                style={{
                  background:
                    'radial-gradient(circle, rgba(34,211,238,0.45) 0%, rgba(168,85,247,0.35) 50%, transparent 75%)',
                }}
              />

              {/* Sweeping energy slash across the title */}
              <div className="pointer-events-none relative overflow-hidden px-4 py-2">
                <div className="animate-energy-sweep pointer-events-none absolute inset-y-0 left-0 w-28 bg-gradient-to-r from-transparent via-white/80 to-transparent blur-sm" />

                <h1
                  className="font-display relative text-4xl font-black tracking-[0.14em] text-white sm:text-6xl md:text-7xl lg:text-8xl"
                  style={{
                    textShadow:
                      '0 0 18px rgba(34, 211, 238, 0.95), 0 0 42px rgba(59, 130, 246, 0.85), 0 0 80px rgba(168, 85, 247, 0.9)',
                  }}
                >
                  MAGANGHUB
                </h1>
              </div>

              <div className="mt-2 flex items-center gap-4">
                <span className="h-[2px] w-12 bg-gradient-to-r from-transparent to-cyan-400 shadow-[0_0_12px_#22d3ee] sm:w-24" />
                <span
                  className="font-display bg-gradient-to-r from-cyan-300 via-white to-purple-300 bg-clip-text text-2xl font-extrabold tracking-[0.3em] text-transparent sm:text-4xl md:text-5xl"
                  style={{
                    filter:
                      'drop-shadow(0 0 16px rgba(34, 211, 238, 0.85)) drop-shadow(0 0 32px rgba(168, 85, 247, 0.7))',
                  }}
                >
                  BATCH 3
                </span>
                <span className="h-[2px] w-12 bg-gradient-to-l from-transparent to-purple-400 shadow-[0_0_12px_#a855f7] sm:w-24" />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
