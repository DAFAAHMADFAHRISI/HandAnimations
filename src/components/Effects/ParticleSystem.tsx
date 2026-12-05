import React from 'react';
import { MAGIC_COLORS } from '../../utils/animationUtils';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  mode: 'normal' | 'converge' | 'float';
  targetX?: number;
  targetY?: number;
}

export interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  lineWidth: number;
  color: string;
}

const PALETTE = [
  MAGIC_COLORS.cyan,
  MAGIC_COLORS.blue,
  MAGIC_COLORS.purple,
  MAGIC_COLORS.electric,
  MAGIC_COLORS.white,
];

/**
 * High-performance Canvas 2D particle & shockwave system capped to prevent frame drops.
 */
export class ParticleSystemEngine {
  private particles: Particle[] = [];
  private shockwaves: ShockwaveRing[] = [];
  private readonly maxParticles = 420;

  private pickColor(): string {
    return PALETTE[Math.floor(Math.random() * PALETTE.length)];
  }

  public clear(): void {
    this.particles = [];
    this.shockwaves = [];
  }

  public spawnFingertipSparks(x: number, y: number, count = 2): void {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.maxParticles) break;
      const angle = Math.random() * Math.PI * 2;
      const speed = 25 + Math.random() * 65;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        size: 1.8 + Math.random() * 2.8,
        alpha: 1,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.35,
        color: this.pickColor(),
        mode: 'normal',
      });
    }
  }

  public spawnConvergingTrails(targetX: number, targetY: number, count = 6): void {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.maxParticles) break;
      const angle = Math.random() * Math.PI * 2;
      const dist = 110 + Math.random() * 170;
      const x = targetX + Math.cos(angle) * dist;
      const y = targetY + Math.sin(angle) * dist;
      this.particles.push({
        x,
        y,
        vx: -Math.sin(angle) * 90,
        vy: Math.cos(angle) * 90,
        size: 2 + Math.random() * 3.2,
        alpha: 0.95,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.3,
        color: this.pickColor(),
        mode: 'converge',
        targetX,
        targetY,
      });
    }
  }

  public spawnExplosionBurst(x: number, y: number, count = 120): void {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.maxParticles) {
        this.particles.shift();
      }
      const angle = Math.random() * Math.PI * 2;
      const speed = 140 + Math.random() * 620;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2.2 + Math.random() * 5.2,
        alpha: 1,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.95,
        color: this.pickColor(),
        mode: 'normal',
      });
    }
  }

  public spawnAmbientEmbers(width: number, height: number, count = 3): void {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.maxParticles) break;
      this.particles.push({
        x: Math.random() * width,
        y: height * (0.2 + Math.random() * 0.65),
        vx: (Math.random() - 0.5) * 35,
        vy: -18 - Math.random() * 38,
        size: 1.5 + Math.random() * 3,
        alpha: 0.85,
        life: 0,
        maxLife: 1.2 + Math.random() * 1.2,
        color: this.pickColor(),
        mode: 'float',
      });
    }
  }

  public spawnShockwave(
    x: number,
    y: number,
    maxRadius: number,
    color: string = MAGIC_COLORS.cyan,
    lineWidth = 8
  ): void {
    this.shockwaves.push({
      x,
      y,
      radius: 12,
      maxRadius,
      alpha: 0.95,
      lineWidth,
      color,
    });
  }

  public update(dtSec: number): void {
    const dt = Math.min(dtSec, 0.05);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }

      if (p.mode === 'converge' && p.targetX !== undefined && p.targetY !== undefined) {
        const dx = p.targetX - p.x;
        const dy = p.targetY - p.y;
        p.vx = p.vx * 0.88 + dx * 8.5 * dt * 10;
        p.vy = p.vy * 0.88 + dy * 8.5 * dt * 10;
      } else if (p.mode === 'normal') {
        p.vx *= 0.96;
        p.vy *= 0.96;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha = 1 - p.life / p.maxLife;
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, dt * 7.5);
      sw.alpha -= dt * 1.55;
      sw.lineWidth = Math.max(1, sw.lineWidth * 0.97);
      if (sw.alpha <= 0.02) {
        this.shockwaves.splice(i, 1);
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const sw of this.shockwaves) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, sw.alpha);
      ctx.strokeStyle = sw.color;
      ctx.shadowColor = sw.color;
      ctx.shadowBlur = 24;
      ctx.lineWidth = sw.lineWidth;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }
}

interface ParticleSystemProps {
  className?: string;
}

export const ParticleSystem: React.FC<ParticleSystemProps> = ({ className = '' }) => {
  return <div className={`pointer-events-none ${className}`} />;
};
