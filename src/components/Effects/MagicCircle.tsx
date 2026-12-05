import React from 'react';
import { MAGIC_COLORS } from '../../utils/animationUtils';

export interface MagicCircleOptions {
  x: number;
  y: number;
  radius: number;
  rotation: number;
  alpha: number;
  primaryColor?: string;
  secondaryColor?: string;
  glowIntensity?: number;
}

/**
 * Renders a multi-layered rotating anime magic circle with geometric runes and energy arcs.
 */
export function drawMagicCircle(
  ctx: CanvasRenderingContext2D,
  {
    x,
    y,
    radius,
    rotation,
    alpha,
    primaryColor = MAGIC_COLORS.cyan,
    secondaryColor = MAGIC_COLORS.purple,
    glowIntensity = 22,
  }: MagicCircleOptions
): void {
  if (radius <= 2 || alpha <= 0.01) return;

  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

  // Soft radial energy core
  const radial = ctx.createRadialGradient(0, 0, radius * 0.05, 0, 0, radius * 1.15);
  radial.addColorStop(0, 'rgba(248, 250, 252, 0.38)');
  radial.addColorStop(0.35, 'rgba(34, 211, 238, 0.22)');
  radial.addColorStop(0.7, 'rgba(168, 85, 247, 0.14)');
  radial.addColorStop(1, 'rgba(3, 7, 18, 0)');
  ctx.fillStyle = radial;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.15, 0, Math.PI * 2);
  ctx.fill();

  // Outer rotating ring
  ctx.save();
  ctx.rotate(rotation);
  ctx.strokeStyle = primaryColor;
  ctx.shadowColor = primaryColor;
  ctx.shadowBlur = glowIntensity;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Segmented arcane ticks on outer ring
  const tickCount = 24;
  for (let i = 0; i < tickCount; i++) {
    const a = (i / tickCount) * Math.PI * 2;
    const inner = i % 2 === 0 ? radius * 0.88 : radius * 0.93;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
    ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
    ctx.stroke();
  }

  // Inscribed rotating square #1
  ctx.strokeStyle = secondaryColor;
  ctx.shadowColor = secondaryColor;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const px = Math.cos(a) * radius * 0.84;
    const py = Math.sin(a) * radius * 0.84;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  // Counter-rotating inner ring & hexagram
  ctx.save();
  ctx.rotate(-rotation * 1.4);

  ctx.strokeStyle = primaryColor;
  ctx.shadowColor = primaryColor;
  ctx.shadowBlur = glowIntensity * 0.8;
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Two overlapping triangles (hexagram)
  ctx.strokeStyle = MAGIC_COLORS.white;
  ctx.lineWidth = 1.4;
  for (let t = 0; t < 2; t++) {
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + (t * Math.PI) / 3;
      const px = Math.cos(a) * radius * 0.68;
      const py = Math.sin(a) * radius * 0.68;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  // Inner core ring
  ctx.strokeStyle = secondaryColor;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2);
  ctx.stroke();

  // Orbital rune nodes
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const nx = Math.cos(a) * radius * 0.72;
    const ny = Math.sin(a) * radius * 0.72;
    ctx.beginPath();
    ctx.arc(nx, ny, Math.max(2.5, radius * 0.03), 0, Math.PI * 2);
    ctx.fillStyle = MAGIC_COLORS.white;
    ctx.fill();
  }

  ctx.restore();
  ctx.restore();
}

interface MagicCircleProps {
  className?: string;
}

export const MagicCircle: React.FC<MagicCircleProps> = ({ className = '' }) => {
  return (
    <div
      className={`pointer-events-none rounded-full border border-cyan-400/30 shadow-[0_0_30px_rgba(34,211,238,0.25)] ${className}`}
    />
  );
};
