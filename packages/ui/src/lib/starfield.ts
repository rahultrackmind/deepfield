import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  viewChild,
} from '@angular/core';
import { animationLoop, fitCanvas } from './loop';

interface Star {
  x: number;
  y: number;
  z: number;
  r: number;
  tw: number;
  hue: number;
}

/**
 * Decorative background: a slowly drifting, gently twinkling star field with a
 * faint nebula glow. Drawn on a canvas behind content; still when the user
 * prefers reduced motion.
 */
@Component({
  selector: 'df-starfield',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<canvas #cv aria-hidden="true"></canvas>`,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      display: block;
      overflow: hidden;
      pointer-events: none;
    }
    canvas {
      width: 100%;
      height: 100%;
      display: block;
    }
  `,
})
export class Starfield {
  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>('cv');
  private readonly stars: Star[] = Array.from({ length: 420 }, (_, i) => {
    const r = (k: number) => {
      const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
      return v - Math.floor(v);
    };
    return {
      x: r(1),
      y: r(2),
      z: 0.2 + r(3) * 0.8,
      r: 0.4 + r(4) ** 3 * 1.6,
      tw: r(5) * Math.PI * 2,
      hue: r(6),
    };
  });
  private t = 0;
  private readonly still =
    typeof matchMedia !== 'undefined' &&
    matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor() {
    animationLoop((dt) => {
      if (!this.still || this.t === 0) {
        this.t += dt || 0.016;
        this.draw();
      }
    });
  }

  private draw(): void {
    const { ctx, w, h } = fitCanvas(this.canvas().nativeElement);
    ctx.clearRect(0, 0, w, h);
    const g1 = ctx.createRadialGradient(
      w * 0.78,
      h * 0.28,
      0,
      w * 0.78,
      h * 0.28,
      Math.max(w, h) * 0.55,
    );
    g1.addColorStop(0, 'rgba(124,196,255,0.16)');
    g1.addColorStop(0.5, 'rgba(167,139,250,0.07)');
    g1.addColorStop(1, 'rgba(6,9,18,0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, w, h);
    const g2 = ctx.createRadialGradient(
      w * 0.15,
      h * 0.9,
      0,
      w * 0.15,
      h * 0.9,
      Math.max(w, h) * 0.45,
    );
    g2.addColorStop(0, 'rgba(255,182,72,0.08)');
    g2.addColorStop(1, 'rgba(6,9,18,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, w, h);
    for (const s of this.stars) {
      const x = ((s.x + this.t * 0.004 * s.z) % 1) * w,
        y = s.y * h;
      const a =
        (0.35 + 0.65 * s.z) *
        (0.75 + 0.25 * Math.sin(this.t * (0.6 + s.z) + s.tw));
      ctx.fillStyle =
        s.hue > 0.85
          ? `rgba(255,214,160,${a})`
          : s.hue > 0.7
            ? `rgba(180,215,255,${a})`
            : `rgba(237,242,251,${a})`;
      ctx.beginPath();
      ctx.arc(x, y, s.r * s.z, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
