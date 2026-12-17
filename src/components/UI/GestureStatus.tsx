import React from 'react';
import { Sparkles, Hand, Scan, Zap } from 'lucide-react';
import type { FingerStates, GesturePhaseStatus } from '../../utils/gestureDetection';
import type { SpellPhase } from '../../utils/animationUtils';

interface GestureStatusProps {
  status: GesturePhaseStatus;
  spellPhase: SpellPhase;
  fingerStates: FingerStates;
  isCameraActive: boolean;
}

const STATUS_META: Record<
  GesturePhaseStatus,
  { label: string; sub: string; colorClass: string; icon: React.ReactNode }
> = {
  waiting: {
    label: 'Waiting for Hand',
    sub: 'Arahkan telapak tangan ke kamera',
    colorClass: 'border-slate-600/60 bg-slate-950/75 text-slate-300',
    icon: <Scan className="h-4 w-4 text-slate-400" />,
  },
  hand_detected: {
    label: 'Hand Detected',
    sub: 'Tunjukkan jari password untuk mengaktifkan animasi',
    colorClass: 'border-blue-400/50 bg-blue-950/60 text-blue-200',
    icon: <Hand className="h-4 w-4 text-blue-300" />,
  },
  gesture_recognized: {
    label: 'Gesture Recognized',
    sub: 'Tahan sejenak untuk melepaskan jurus...',
    colorClass: 'border-cyan-400/70 bg-cyan-950/65 text-cyan-200 shadow-[0_0_20px_rgba(34,211,238,0.3)]',
    icon: <Zap className="h-4 w-4 animate-pulse text-cyan-300" />,
  },
  magic_activated: {
    label: 'Magic Activated',
    sub: 'Halo saya anak magangHub Batch 3 ATR/BPN Kab. Sampang',
    colorClass:
      'border-purple-400/80 bg-purple-950/70 text-purple-100 shadow-[0_0_25px_rgba(168,85,247,0.45)]',
    icon: <Sparkles className="h-4 w-4 animate-spin text-purple-300" />,
  },
};

const PHASE_LABELS: Record<SpellPhase, string> = {
  idle: '',
  phase1_detection: 'Phase 1 — Hand Detection',
  phase2_charging: 'Phase 2 — Energy Charging',
  phase3_explosion: 'Phase 3 — Magic Explosion',
  phase4_reveal: 'Phase 4 — Text Reveal',
  phase5_final: 'Phase 5 — Final Effect',
};

const FINGER_LIST: Array<{ key: keyof FingerStates; label: string }> = [
  { key: 'thumb', label: 'Ibu Jari' },
  { key: 'index', label: 'Telunjuk' },
  { key: 'middle', label: 'Tengah' },
  { key: 'ring', label: 'Manis' },
  { key: 'pinky', label: 'Kelingking' },
];

export const GestureStatus: React.FC<GestureStatusProps> = ({
  status,
  spellPhase,
  fingerStates,
  isCameraActive,
}) => {
  const meta = STATUS_META[status];

  return (
    <div className="flex flex-col gap-2">
      <div
        className={`inline-flex items-center gap-3 rounded-2xl border px-4 py-2.5 backdrop-blur-md transition-all duration-300 ${meta.colorClass}`}
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10">
          {meta.icon}
        </div>
        <div className="flex flex-col">
          {status !== 'waiting' && (
            <span className="font-display text-xs font-bold tracking-wider uppercase sm:text-sm">
              {meta.label}
            </span>
          )}
          <span className="text-xs opacity-85">
            {spellPhase !== 'idle' ? PHASE_LABELS[spellPhase] : meta.sub}
          </span>
        </div>
      </div>

      {isCameraActive && (
        <div className="flex flex-wrap items-center gap-1.5">
          {FINGER_LIST.map(({ key, label }) => {
            const active = fingerStates[key];
            return (
              <span
                key={key}
                className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-wide transition-colors ${
                  active
                    ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                    : 'border-slate-700/70 bg-slate-900/70 text-slate-500'
                }`}
              >
                {label}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
};
