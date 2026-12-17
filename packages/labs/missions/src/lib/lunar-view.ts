import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  viewChild,
} from '@angular/core';
import { animationLoop, fitCanvas } from '@deepfield/ui';

/**
 * Two ways to the Moon, drawn to scale (Earth radius 6,371 km, Moon at 384,400 km).
 * direct: one burn from a parking orbit (Apollo).
 * phasing: several burns at perigee raise the apogee step by step (Chandrayaan-3).
 * The intermediate apogees for phasing are illustrative.
 */
@Component({
  selector: 'df-lunar-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<canvas
    #cv
    class="df-canvas"
    style="aspect-ratio:1.4;height:auto"
    aria-label="Path from the Earth to the Moon"
  ></canvas>`,
})
export class LunarView {
  readonly phasing = input(false);
  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>('cv');
  private t = 0;

  constructor() {
    animationLoop((dt) => {
      this.t += dt;
      this.draw();
    });
  }

  private draw(): void {
    const { ctx, w, h } = fitCanvas(this.canvas().nativeElement);
    const D = 384_400,
      RE = 6371,
      s = (w * 0.78) / D,
      ex = w * 0.1,
      ey = h / 2;
    const X = (x: number) => ex + x * s,
      Y = (y: number) => ey - y * s;
    ctx.fillStyle = '#02040a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(133,145,171,.2)';
    ctx.beginPath();
    ctx.arc(X(0), Y(0), D * s, -0.5, 0.5);
    ctx.stroke();
    const apogees = this.phasing()
      ? [36_500, 51_000, 72_000, 127_000, 384_400]
      : [384_400];
    const cycle = apogees.length * 1.6 + 2,
      k = (this.t % cycle) / 1.6;
    ctx.font = '12px system-ui';
    apogees.forEach((apo, i) => {
      if (i > k) return;
      const rp = RE + 200,
        a = (rp + apo) / 2,
        b = Math.sqrt(rp * apo);
      const last = i === apogees.length - 1;
      ctx.strokeStyle = last
        ? 'rgba(255,180,107,.9)'
        : `rgba(124,196,255,${0.25 + 0.15 * i})`;
      ctx.setLineDash(last ? [5, 5] : []);
      ctx.beginPath();
      ctx.ellipse(
        X(a - rp),
        Y(0),
        a * s,
        b * s,
        0,
        last ? Math.PI : 0,
        last ? Math.PI * 2 : Math.PI * 2,
      );
      ctx.stroke();
    });
    ctx.setLineDash([]);
    const g = ctx.createRadialGradient(
      X(0),
      Y(0),
      0,
      X(0),
      Y(0),
      Math.max(RE * s, 5),
    );
    g.addColorStop(0, '#7fb2ff');
    g.addColorStop(1, '#1d4a9e');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(X(0), Y(0), Math.max(RE * s, 5), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9c5bd';
    ctx.beginPath();
    ctx.arc(X(D), Y(0), Math.max(1737 * s, 3.5), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(233,238,248,.85)';
    ctx.fillText('Earth', X(0) + 8, Y(0) + 18);
    ctx.fillText('Moon (at arrival)', X(D) - 60, Y(0) + 22);
    ctx.fillStyle = 'rgba(133,145,171,.9)';
    ctx.fillText(
      this.phasing()
        ? 'Each loop: one burn at the low point raises the high point'
        : 'One burn sends the spacecraft straight to the Moon',
      12,
      h - 12,
    );
  }
}
