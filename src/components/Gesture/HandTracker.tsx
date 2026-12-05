import React from 'react';
import { HAND_CONNECTIONS, MAGIC_COLORS } from '../../utils/animationUtils';
import type { LiveTrackingRefData } from '../../hooks/useHandTracking';

/**
 * Draws the glowing anime energy skeleton and 21 hand landmarks onto a 2D canvas.
 * Coordinates are mirrored horizontally to match the mirrored webcam preview.
 */
export function drawHandLandmarksOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  tracking: LiveTrackingRefData,
  timeSec: number,
  spellBoost = 0
): void {
  const hands =
    tracking.allLandmarks.length > 0
      ? tracking.allLandmarks
      : tracking.landmarks
      ? [tracking.landmarks]
      : [];
  if (hands.length === 0) return;

  const { recognition, twoPinkyRecognition, stabilityProgress } = tracking;
  const isGesture =
    recognition.isThreeFingerGesture || twoPinkyRecognition.isTwoPinkyGesture;
  const boost = Math.max(spellBoost, stabilityProgress);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const tipIndices = new Set([4, 8, 12, 16, 20]);

  for (const landmarks of hands) {
    if (!landmarks || landmarks.length < 21) continue;

    for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
      const a = landmarks[startIdx];
      const b = landmarks[endIdx];
      const ax = (1 - a.x) * width;
      const ay = a.y * height;
      const bx = (1 - b.x) * width;
      const by = b.y * height;

      const grad = ctx.createLinearGradient(ax, ay, bx, by);
      grad.addColorStop(0, isGesture ? MAGIC_COLORS.cyan : MAGIC_COLORS.blue);
      grad.addColorStop(1, MAGIC_COLORS.purple);

      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.5 + boost * 2.2;

      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(248, 250, 252, 0.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }

    for (let i = 0; i < landmarks.length; i++) {
      const lm = landmarks[i];
      const x = (1 - lm.x) * width;
      const y = lm.y * height;
      const isTip = tipIndices.has(i);

      const pulse = 1 + Math.sin(timeSec * 8 + i) * 0.18;
      const radius = (isTip ? 5 : 3) * pulse + boost * 1.8;

      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = isTip
        ? isGesture
          ? MAGIC_COLORS.white
          : MAGIC_COLORS.cyan
        : MAGIC_COLORS.purple;
      ctx.fill();
    }
  }

  // Stability charging ring around target palm when gesture is held
  if (isGesture && stabilityProgress > 0.02) {
    const center = twoPinkyRecognition.isTwoPinkyGesture
      ? twoPinkyRecognition.palmCenter
      : recognition.handInfo.palmCenter;
    const px = (1 - center.x) * width;
    const py = center.y * height;
    const ringRadius = Math.max(36, recognition.handInfo.handScale * width * 0.45);

    ctx.beginPath();
    ctx.arc(
      px,
      py,
      ringRadius,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * stabilityProgress
    );
    ctx.strokeStyle = MAGIC_COLORS.cyan;
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  ctx.restore();
}

interface HandTrackerProps {
  isCameraActive: boolean;
  extendedCount: number;
}

/**
 * Lightweight HUD badge showing live finger-count telemetry from MediaPipe.
 */
export const HandTracker: React.FC<HandTrackerProps> = ({
  isCameraActive,
  extendedCount,
}) => {
  if (!isCameraActive) return null;

  return (
    <div className="pointer-events-none inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-slate-950/70 px-3 py-1 text-xs font-semibold tracking-wider text-cyan-200 backdrop-blur-md">
      <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
      <span>JARI TERDETEKSI: {extendedCount}/5</span>
    </div>
  );
};
