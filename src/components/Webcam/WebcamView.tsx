import React from 'react';
import { Camera, CameraOff, Loader2, Sparkles } from 'lucide-react';

interface WebcamViewProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isCameraActive: boolean;
  isModelLoading: boolean;
  cameraError: string | null;
  onStartCamera: () => void;
}

export const WebcamView: React.FC<WebcamViewProps> = ({
  videoRef,
  isCameraActive,
  isModelLoading,
  cameraError,
  onStartCamera,
}) => {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#030712]">
      {/* Mirrored real-time webcam feed */}
      <video
        ref={videoRef}
        playsInline
        muted
        className={`h-full w-full object-cover -scale-x-100 transition-opacity duration-500 ${
          isCameraActive ? 'opacity-75' : 'opacity-0'
        }`}
      />

      {/* Cinematic dark-arcane vignette & color grading over webcam */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at center, rgba(15, 23, 42, 0.15) 25%, rgba(3, 7, 18, 0.85) 100%)',
        }}
      />

      {/* Subtle holographic grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-15"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(56, 189, 248, 0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(168, 85, 247, 0.16) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* Standby / Permission / Error Overlay when camera is off */}
      {!isCameraActive && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center">
          <div className="relative mb-6 flex h-24 w-24 items-center justify-center rounded-full border border-cyan-400/40 bg-slate-900/70 shadow-[0_0_40px_rgba(34,211,238,0.25)] backdrop-blur-md">
            <div className="absolute inset-0 animate-ping rounded-full border border-purple-500/30" />
            {cameraError ? (
              <CameraOff className="h-10 w-10 text-rose-400" />
            ) : (
              <Sparkles className="h-10 w-10 text-cyan-300" />
            )}
          </div>

          <h2 className="font-display mb-2 text-2xl font-extrabold tracking-wider text-white sm:text-3xl">
            ARCANE GESTURE ARENA
          </h2>
          <p className="mb-6 max-w-md text-sm text-slate-300 sm:text-base">
            Aktifkan webcam lalu tunjukkan{' '}
            <span className="font-semibold text-cyan-300">3 jari (telunjuk, tengah, manis)</span>{' '}
            menghadap kamera untuk melepaskan jurus{' '}
            <span className="font-semibold text-purple-300">MAGANGHUB BATCH 3</span>.
          </p>

          {cameraError && (
            <div className="mb-5 max-w-md rounded-xl border border-rose-500/40 bg-rose-950/50 px-4 py-3 text-sm text-rose-200 backdrop-blur-md">
              {cameraError}
            </div>
          )}

          <button
            type="button"
            onClick={onStartCamera}
            disabled={isModelLoading}
            className="group relative inline-flex items-center gap-2.5 overflow-hidden rounded-full border border-cyan-400/60 bg-gradient-to-r from-cyan-500/20 via-blue-600/30 to-purple-600/30 px-7 py-3.5 text-base font-bold tracking-wide text-white shadow-[0_0_30px_rgba(34,211,238,0.35)] transition-all hover:scale-105 hover:border-cyan-300 hover:shadow-[0_0_45px_rgba(168,85,247,0.6)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isModelLoading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin text-cyan-300" />
                <span>Memuat Model Hand Tracking...</span>
              </>
            ) : (
              <>
                <Camera className="h-5 w-5 text-cyan-300 transition-transform group-hover:scale-110" />
                <span>Start Camera</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};
