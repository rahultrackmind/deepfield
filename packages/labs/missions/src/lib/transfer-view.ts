import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  viewChild,
} from '@angular/core';
import { CelestialBody, PLANETS, meanLongitude } from '@deepfield/data';
import { AU, DAY, GM_SUN, hohmann, orbitPosition } from '@deepfield/physics';
import { animationLoop, fitCanvas } from '@deepfield/ui';

/**
 * Animated Hohmann transfer between two planets on circular orbits,
 * starting from the planets' real mean longitudes on the departure date.
 */
@Component({
  selector: 'df-transfer-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<canvas
    #cv
    class="df-canvas"
    style="aspect-ratio:1;height:auto"
    [attr.aria-label]="
      'Transfer orbit from ' + from().name + ' to ' + to().name
    "
  ></canvas>`,
})
export class TransferView {
  readonly from = input.required<CelestialBody>();
  readonly to = input.required<CelestialBody>();
  readonly depart = input.required<Date>();
  /** seconds of screen time for the whole transfer */
  readonly duration = input(7);

  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>('cv');
  private readonly plan = computed(() => {
    const r1 = this.from().orbit!.aAU * AU,
      r2 = this.to().orbit!.aAU * AU;
    return { r1, r2, h: hohmann(GM_SUN, r1, r2) };
  });
  private t = 0;

  constructor() {
    animationLoop((dt) => {
      this.t = (this.t + dt) % (this.duration() + 2);
      this.draw();
    });
  }

  private draw(): void {
    const { ctx, w, h } = fitCanvas(this.canvas().nativeElement);
    const { r1, r2, h: H } = this.plan();
    const rMax = Math.max(r1, r2) * 1.12,
      s = Math.min(w, h) / 2 / rMax,
      cx = w / 2,
      cy = h / 2;
    const f = Math.min(this.t / this.duration(), 1);
    const tau = f * H.tof;
    const date = new Date(this.depart().getTime() + tau * 1000);
    ctx.fillStyle = '#02040a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(133,145,171,.18)';
    ctx.lineWidth = 1;
    for (const p of PLANETS) {
      const r = p.orbit!.aAU * AU;
      if (r > rMax) continue;
      ctx.beginPath();
      ctx.arc(cx, cy, r * s, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();

    // transfer ellipse, periapsis at the inner orbit
    const outward = r2 > r1;
    const a = H.aTransfer,
      e = Math.abs(r2 - r1) / (r1 + r2);
    const th0 = (meanLongitude(this.from(), this.depart()) * Math.PI) / 180;
    const rot = outward ? th0 : th0 - Math.PI;
    const pos = (M: number) => {
      const p = orbitPosition(a, e, M);
      const c = Math.cos(rot),
        sn = Math.sin(rot);
      return [p.x * c - p.y * sn, p.x * sn + p.y * c];
    };
    const M0 = outward ? 0 : Math.PI;
    ctx.strokeStyle = 'rgba(255,180,107,.55)';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const [x, y] = pos(M0 + (Math.PI * i) / 80);
      if (i) ctx.lineTo(cx + x * s, cy - y * s);
      else ctx.moveTo(cx + x * s, cy - y * s);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = '12px system-ui';
    for (const b of [this.from(), this.to()]) {
      const L = (meanLongitude(b, date) * Math.PI) / 180,
        r = b.orbit!.aAU * AU;
      const x = cx + Math.cos(L) * r * s,
        y = cy - Math.sin(L) * r * s;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(233,238,248,.85)';
      ctx.fillText(b.name, x + 8, y - 6);
    }
    const [sx, sy] = pos(M0 + Math.PI * f);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx + sx * s, cy - sy * s, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(133,145,171,.9)';
    ctx.fillText(
      `Day ${Math.round(tau / DAY)} · ${date.toISOString().slice(0, 10)}`,
      12,
      h - 12,
    );
  }
}
