import React from 'react';
import { Camera, CameraOff, RotateCcw, Volume2, VolumeX, Activity } from 'lucide-react';

interface CameraControlsProps {
  isCameraActive: boolean;
  isModelLoading: boolean;
  isSoundEnabled: boolean;
  fps: number;
  onStartCamera: () => void;
  onStopCamera: () => void;
  onToggleSound: () => void;
  onResetAnimation: () => void;
}

export const CameraControls: React.FC<CameraControlsProps> = ({
  isCameraActive,
  isModelLoading,
  isSoundEnabled,
  fps,
  onStartCamera,
  onStopCamera,
  onToggleSound,
  onResetAnimation,
}) => {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {/* FPS Indicator */}
      <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-700/80 bg-slate-950/75 px-3 py-1.5 text-xs font-semibold tracking-wider text-slate-300 backdrop-blur-md">
        <Activity className="h-3.5 w-3.5 text-cyan-400" />
        <span>{isCameraActive ? `${fps} FPS` : '0 FPS'}</span>
      </div>

      {/* Sound Toggle */}
      <button
        type="button"
        onClick={onToggleSound}
        title={isSoundEnabled ? 'Matikan Audio' : 'Aktifkan Audio'}
        className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold tracking-wider backdrop-blur-md transition-all ${
          isSoundEnabled
            ? 'border-cyan-400/40 bg-cyan-950/50 text-cyan-200 hover:border-cyan-300'
            : 'border-slate-700/80 bg-slate-950/75 text-slate-400 hover:text-slate-200'
        }`}
      >
        {isSoundEnabled ? (
          <Volume2 className="h-3.5 w-3.5 text-cyan-300" />
        ) : (
          <VolumeX className="h-3.5 w-3.5" />
        )}
        <span>{isSoundEnabled ? 'Audio ON' : 'Audio OFF'}</span>
      </button>

      {/* Reset Animation */}
      <button
        type="button"
        onClick={onResetAnimation}
        title="Reset Animasi & Cooldown"
        className="inline-flex items-center gap-1.5 rounded-full border border-purple-400/40 bg-purple-950/40 px-3.5 py-1.5 text-xs font-semibold tracking-wider text-purple-200 backdrop-blur-md transition-all hover:border-purple-300 hover:bg-purple-900/50"
      >
        <RotateCcw className="h-3.5 w-3.5 text-purple-300" />
        <span>Reset</span>
      </button>

      {/* Start / Stop Camera */}
      {isCameraActive ? (
        <button
          type="button"
          onClick={onStopCamera}
          className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/50 bg-rose-950/60 px-4 py-1.5 text-xs font-bold tracking-wider text-rose-200 backdrop-blur-md transition-all hover:border-rose-400 hover:bg-rose-900/70"
        >
          <CameraOff className="h-3.5 w-3.5" />
          <span>Stop Camera</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={onStartCamera}
          disabled={isModelLoading}
          className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/60 bg-cyan-950/60 px-4 py-1.5 text-xs font-bold tracking-wider text-cyan-200 backdrop-blur-md transition-all hover:border-cyan-300 hover:bg-cyan-900/70 disabled:opacity-50"
        >
          <Camera className="h-3.5 w-3.5" />
          <span>{isModelLoading ? 'Loading...' : 'Start Camera'}</span>
        </button>
      )}
    </div>
  );
};
