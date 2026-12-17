import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, KeyRound } from 'lucide-react';
import { WebcamView } from '../components/Webcam/WebcamView';
import { HandTracker } from '../components/Gesture/HandTracker';
import { EnergyEffect, type ActiveLatchedEffect } from '../components/Effects/EnergyEffect';
import { CameraControls } from '../components/UI/CameraControls';
import { GestureStatus } from '../components/UI/GestureStatus';
import { useHandTracking } from '../hooks/useHandTracking';
import type { SpellPhase } from '../utils/animationUtils';
import type { LiveEffectType, Point3D, SpellType } from '../utils/gestureDetection';
import { SPELL_BY_ID, SPELL_DEFINITIONS, type SpellTeamGroup } from '../utils/spellRegistry';
import { soundEngine } from '../utils/soundEffects';

const LIVE_EFFECT_PASSWORDS = [
  {
    gestureLabel: '2 Jempol Bawah',
    label: 'Awan & Hujan',
    badgeClass: 'bg-sky-500/20 text-sky-300',
  },
  {
    gestureLabel: 'Jari Love',
    label: 'Spam Love',
    badgeClass: 'bg-rose-500/20 text-rose-300',
  },
  {
    gestureLabel: '2 Metal',
    label: 'Efek Diskotik',
    badgeClass: 'bg-fuchsia-500/20 text-fuchsia-300',
  },
] as const;

const TEAM_ORDER: ReadonlyArray<SpellTeamGroup> = [
  'Utama',
  'Tim 1 — IT & Arsip',
  'Tim 2 — K4 Monev',
  'Tim 3 — Digitasi & Scan',
  'Tim 4 — Admin & Yuridis',
];

export const MagicArena: React.FC = () => {
  const isSpellActiveRef = useRef(false);
  const spellStartTimeRef = useRef<number | null>(null);
  const fadeStartTimeRef = useRef<number | null>(null);
  const activeLatchedEffectRef = useRef<ActiveLatchedEffect | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);
  const spellOriginRef = useRef<Point3D>({ x: 0.5, y: 0.5, z: 0 });

  const [spellPhase, setSpellPhase] = useState<SpellPhase>('idle');
  const [activeSpellType, setActiveSpellType] = useState<SpellType>('maganghub');
  const activeSpellTypeRef = useRef<SpellType>('maganghub');
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);
  const [isPasswordOpen, setIsPasswordOpen] = useState(false);

  const handleSpellTrigger = useCallback((spellType: SpellType, palmCenter: Point3D) => {
    if (isSpellActiveRef.current) return;
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    isSpellActiveRef.current = true;
    activeLatchedEffectRef.current = null;
    activeSpellTypeRef.current = spellType;
    setActiveSpellType(spellType);
    spellOriginRef.current = palmCenter;
    fadeStartTimeRef.current = null;
    spellStartTimeRef.current = performance.now();
    soundEngine.playActivation();
  }, []);

  const handleLiveEffectTrigger = useCallback(
    (effect: LiveEffectType, origin: Point3D) => {
      if (isSpellActiveRef.current || effect === 'none') return;
      activeLatchedEffectRef.current = {
        effect,
        origin,
        startTime: performance.now(),
      };
      if (effect === 'monkey_face') {
        soundEngine.playMonkeySound();
      } else {
        soundEngine.playActivation();
      }
    },
    []
  );

  const {
    videoRef,
    liveDataRef,
    isCameraActive,
    isModelLoading,
    cameraError,
    status,
    fps,
    fingerStates,
    extendedCount,
    startCamera,
    stopCamera,
    resetGestureDetector,
  } = useHandTracking({
    onSpellTrigger: handleSpellTrigger,
    onLiveEffectTrigger: handleLiveEffectTrigger,
    isSpellActiveRef,
  });

  // Request webcam permission automatically on initial page load
  useEffect(() => {
    void startCamera();
  }, [startCamera]);

  const handleToggleSound = useCallback(() => {
    setIsSoundEnabled((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      return next;
    });
  }, []);

  const handleResetAnimation = useCallback(() => {
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    isSpellActiveRef.current = false;
    spellStartTimeRef.current = null;
    fadeStartTimeRef.current = null;
    activeLatchedEffectRef.current = null;
    setSpellPhase('idle');
    soundEngine.stopSpeech();
    resetGestureDetector();
  }, [resetGestureDetector]);

  const handleSpellComplete = useCallback(() => {
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    setSpellPhase('idle');
  }, []);

  const handleAudioCue = useCallback((cue: 'charging' | 'explosion' | 'lightning' | 'chord') => {
    if (cue === 'charging') soundEngine.playEnergyCharging();
    else if (cue === 'explosion') soundEngine.playExplosion();
    else if (cue === 'lightning') soundEngine.playLightning();
    else if (cue === 'chord') {
      soundEngine.playMagicChord();
      const textToSpeak = SPELL_BY_ID[activeSpellTypeRef.current].speechText;
      const minDisplayMs = Math.max(3000, textToSpeak.length * 95);
      const maxSafetyMs = Math.max(6500, textToSpeak.length * 140);
      const chordStartTime = performance.now();

      const triggerFadeOut = () => {
        if (fallbackTimerRef.current !== null) {
          window.clearTimeout(fallbackTimerRef.current);
          fallbackTimerRef.current = null;
        }
        if (isSpellActiveRef.current && fadeStartTimeRef.current === null) {
          fadeStartTimeRef.current = performance.now();
        }
      };

      const started = soundEngine.speakText(textToSpeak, () => {
        const spokenMs = performance.now() - chordStartTime;
        // If TTS ended/errored almost immediately without speaking, keep text visible for minDisplayMs
        if (spokenMs < 900) {
          if (fallbackTimerRef.current !== null) {
            window.clearTimeout(fallbackTimerRef.current);
          }
          fallbackTimerRef.current = window.setTimeout(triggerFadeOut, minDisplayMs - spokenMs);
          return;
        }
        triggerFadeOut();
      });

      // Always keep a safety timer in case browser speechSynthesis stalls without firing onend
      fallbackTimerRef.current = window.setTimeout(
        triggerFadeOut,
        started ? maxSafetyMs : minDisplayMs
      );
    }
  }, []);

  const displayStatus = spellPhase !== 'idle' ? 'magic_activated' : status;

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#030712]">
      {/* Real-time Webcam Feed & Arena Backdrop */}
      <WebcamView
        videoRef={videoRef}
        isCameraActive={isCameraActive}
        isModelLoading={isModelLoading}
        cameraError={cameraError}
        onStartCamera={startCamera}
      />

      {/* 3D Starfield + 60fps Magic Canvas + MAGANGHUB BATCH 3 Reveal */}
      <EnergyEffect
        liveDataRef={liveDataRef}
        spellStartTimeRef={spellStartTimeRef}
        fadeStartTimeRef={fadeStartTimeRef}
        activeLatchedEffectRef={activeLatchedEffectRef}
        spellOriginRef={spellOriginRef}
        isSpellActiveRef={isSpellActiveRef}
        activeSpellType={activeSpellType}
        onPhaseChange={setSpellPhase}
        onSpellComplete={handleSpellComplete}
        onAudioCue={handleAudioCue}
      />

      {/* Minimalist Futuristic HUD Overlay */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-start sm:p-6">
        <div className="pointer-events-auto flex flex-col items-start gap-2">
          <GestureStatus
            status={displayStatus}
            spellPhase={spellPhase}
            fingerStates={fingerStates}
            isCameraActive={isCameraActive}
          />
          <HandTracker isCameraActive={isCameraActive} extendedCount={extendedCount} />
        </div>

        <div className="pointer-events-auto">
          <CameraControls
            isCameraActive={isCameraActive}
            isModelLoading={isModelLoading}
            isSoundEnabled={isSoundEnabled}
            fps={fps}
            onStartCamera={startCamera}
            onStopCamera={stopCamera}
            onToggleSound={handleToggleSound}
            onResetAnimation={handleResetAnimation}
          />
        </div>
      </header>

      {/* Bottom Gesture Guide Pill */}
      {/* Bottom-Left Collapsible Gesture Password Panel */}
      {isCameraActive && (
        <aside className="pointer-events-none absolute bottom-4 left-4 z-30 w-[calc(100vw-2rem)] max-w-sm sm:bottom-6 sm:left-6">
          {isPasswordOpen ? (
            <div className="pointer-events-auto flex max-h-[70vh] flex-col rounded-2xl border border-cyan-400/30 bg-slate-950/85 p-3.5 text-xs text-slate-200 shadow-[0_0_24px_rgba(34,211,238,0.18)] backdrop-blur-md">
              <button
                type="button"
                onClick={() => setIsPasswordOpen(false)}
                className="mb-2 flex w-full shrink-0 items-center justify-between gap-3 border-b border-slate-800 pb-1.5 text-left"
              >
                <span className="flex items-center gap-2">
                  <KeyRound className="h-3.5 w-3.5 text-cyan-300" />
                  <span className="font-display text-[11px] font-bold tracking-wider text-cyan-300 uppercase">
                    Jari Password ({SPELL_DEFINITIONS.length + LIVE_EFFECT_PASSWORDS.length})
                  </span>
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>
              <div className="space-y-3 overflow-y-auto pr-1 text-[11px] sm:text-xs">
                {TEAM_ORDER.map((group) => {
                  const items = SPELL_DEFINITIONS.filter((s) => s.teamGroup === group);
                  if (items.length === 0) return null;
                  return (
                    <div key={group}>
                      <p className="mb-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                        {group}
                      </p>
                      <ul className="space-y-1.5">
                        {items.map((item) => (
                          <li key={item.id} className="flex items-start gap-2">
                            <span
                              className={`shrink-0 rounded px-1.5 py-0.5 font-semibold ${item.badgeClass}`}
                            >
                              {item.gestureLabel}
                            </span>
                            <span className="text-slate-300">= {item.subline}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
                <div>
                  <p className="mb-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                    Efek Spesial
                  </p>
                  <ul className="space-y-1.5">
                    {LIVE_EFFECT_PASSWORDS.map((fx) => (
                      <li key={fx.gestureLabel} className="flex items-start gap-2">
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 font-semibold ${fx.badgeClass}`}
                        >
                          {fx.gestureLabel}
                        </span>
                        <span className="text-slate-300">= {fx.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsPasswordOpen(true)}
              title="Jari Password"
              aria-label="Jari Password"
              className="pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-full border border-cyan-400/35 bg-slate-950/75 text-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.18)] backdrop-blur-md transition-all hover:scale-105 hover:border-cyan-300 hover:bg-slate-900/90"
            >
              <KeyRound className="h-4 w-4" />
            </button>
          )}
        </aside>
      )}
    </main>
  );
};
