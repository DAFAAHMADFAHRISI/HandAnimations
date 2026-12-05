import React, { useCallback, useEffect, useRef, useState } from 'react';
import { KeyRound } from 'lucide-react';
import { WebcamView } from '../components/Webcam/WebcamView';
import { HandTracker } from '../components/Gesture/HandTracker';
import { EnergyEffect } from '../components/Effects/EnergyEffect';
import { CameraControls } from '../components/UI/CameraControls';
import { GestureStatus } from '../components/UI/GestureStatus';
import { useHandTracking } from '../hooks/useHandTracking';
import type { SpellPhase } from '../utils/animationUtils';
import type { Point3D, SpellType } from '../utils/gestureDetection';
import { soundEngine } from '../utils/soundEffects';

export const MagicArena: React.FC = () => {
  const isSpellActiveRef = useRef(false);
  const spellStartTimeRef = useRef<number | null>(null);
  const spellOriginRef = useRef<Point3D>({ x: 0.5, y: 0.5, z: 0 });

  const [spellPhase, setSpellPhase] = useState<SpellPhase>('idle');
  const [activeSpellType, setActiveSpellType] = useState<SpellType>('maganghub');
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);

  const handleSpellTrigger = useCallback((spellType: SpellType, palmCenter: Point3D) => {
    if (isSpellActiveRef.current) return;
    isSpellActiveRef.current = true;
    setActiveSpellType(spellType);
    spellOriginRef.current = palmCenter;
    spellStartTimeRef.current = performance.now();
    soundEngine.playActivation();
  }, []);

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
    isSpellActiveRef.current = false;
    spellStartTimeRef.current = null;
    setSpellPhase('idle');
    resetGestureDetector();
  }, [resetGestureDetector]);

  const handleSpellComplete = useCallback(() => {
    setSpellPhase('idle');
  }, []);

  const handleAudioCue = useCallback((cue: 'charging' | 'explosion' | 'lightning' | 'chord') => {
    if (cue === 'charging') soundEngine.playEnergyCharging();
    else if (cue === 'explosion') soundEngine.playExplosion();
    else if (cue === 'lightning') soundEngine.playLightning();
    else if (cue === 'chord') soundEngine.playMagicChord();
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
      {/* Bottom-Left Gesture Password Panel */}
      {isCameraActive && (
        <aside className="pointer-events-none absolute bottom-4 left-4 z-30 max-w-xs sm:bottom-6 sm:left-6">
          <div className="rounded-2xl border border-cyan-400/30 bg-slate-950/75 p-3.5 text-xs text-slate-200 shadow-[0_0_24px_rgba(34,211,238,0.18)] backdrop-blur-md">
            <div className="mb-2 flex items-center gap-2 border-b border-slate-800 pb-1.5">
              <KeyRound className="h-3.5 w-3.5 text-cyan-300" />
              <span className="font-display text-[11px] font-bold tracking-wider text-cyan-300 uppercase">
                Password Gesture
              </span>
            </div>
            <ul className="space-y-1.5 text-[11px] sm:text-xs">
              <li className="flex items-start gap-2">
                <span className="shrink-0 rounded bg-cyan-500/20 px-1.5 py-0.5 font-semibold text-cyan-300">
                  3 Jari
                </span>
                <span className="text-slate-300">= MagangHub Batch 3 (BPN/ATR)</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="shrink-0 rounded bg-purple-500/20 px-1.5 py-0.5 font-semibold text-purple-300">
                  2 Kelingking
                </span>
                <span className="text-slate-300">= Dafa Ahmad Fahrisi</span>
              </li>
            </ul>
          </div>
        </aside>
      )}
    </main>
  );
};
