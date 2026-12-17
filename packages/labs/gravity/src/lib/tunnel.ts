import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  signal,
  viewChild,
} from '@angular/core';
import { ALL_BODIES } from '@deepfield/data';
import { circularVelocity, gravityTrainPeriod } from '@deepfield/physics';
import {
  Segmented,
  Slider,
  SourceNote,
  Stat,
  animationLoop,
  fitCanvas,
  fmtDuration,
  fmtSpeed,
} from '@deepfield/ui';

const SOLID = ALL_BODIES.filter((b) =>
  [
    'earth',
    'moon',
    'mars',
    'mercury',
    'venus',
    'ceres',
    'pluto',
    'europa',
  ].includes(b.id),
);

/**
 * The gravity train: inside a uniform ball, gravity grows linearly with distance
 * from the centre, so anything sliding through a straight frictionless tunnel
 * moves in simple harmonic motion — with the same period for every tunnel.
 */
@Component({
  selector: 'df-gravity-tunnel',
  imports: [Segmented, Slider, Stat, SourceNote],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <df-segmented [options]="options" [(value)]="bodyId" ariaLabel="World" />
    <div class="df-grid two" style="margin-top:12px">
      <div class="df-card">
        <canvas
          #cv
          class="df-canvas"
          style="height:min(56vh,440px)"
          aria-label="A ball falling through a tunnel inside a planet"
        ></canvas>
        <df-slider
          style="margin-top:10px"
          label="Tunnel angle (0° = through the centre)"
          [(value)]="angle"
          [min]="0"
          [max]="80"
          [step]="1"
          [format]="deg"
        />
      </div>
      <div class="df-card">
        <h2>Fall through {{ body().name }}</h2>
        <p class="df-muted">
          Drill a straight tunnel, remove the air and friction, and jump in.
          Gravity pulls you towards the middle, then slows you down until you
          just reach the far side.
        </p>
        <div class="df-stats" style="margin-top:8px">
          <df-stat
            label="One-way trip"
            [value]="fmtDuration(period() / 2)"
            hint="The same for every straight tunnel"
          />
          <df-stat
            label="Top speed (centre tunnel)"
            [value]="fmtSpeed(vmax())"
            hint="Equal to orbital speed at the surface"
          />
          <df-stat
            label="Top speed (this tunnel)"
            [value]="fmtSpeed(vmax() * cos())"
          />
          <df-stat
            label="A low orbit takes"
            [value]="fmtDuration(period() / 2)"
            hint="Half an orbit — exactly the same time"
          />
        </div>
        <df-source
          >Assumes uniform density. For the real Earth, whose core is much
          denser, the centre-tunnel trip takes about 38 minutes instead of 42
          (Klotz, Am. J. Phys. 2015).</df-source
        >
      </div>
    </div>
  `,
})
export class GravityTunnel {
  protected readonly fmtDuration = fmtDuration;
  protected readonly fmtSpeed = fmtSpeed;
  protected readonly deg = (v: number) => `${Math.round(v)}°`;
  protected readonly options = SOLID.map((b) => ({
    value: b.id,
    label: b.name,
  }));
  protected readonly bodyId = signal('earth');
  protected readonly angle = signal(0);
  protected readonly body = computed(() =>
    SOLID.find((b) => b.id === this.bodyId())!,
  );
  protected readonly period = computed(() =>
    gravityTrainPeriod(this.body().mass, this.body().radiusKm * 1e3),
  );
  protected readonly vmax = computed(() =>
    circularVelocity(this.body().mass, this.body().radiusKm * 1e3),
  );
  protected readonly cos = computed(() =>
    Math.cos((this.angle() * Math.PI) / 180),
  );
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
    const R = Math.min(w, h) * 0.4,
      cx = w / 2,
      cy = h / 2;
    const th = (this.angle() * Math.PI) / 180,
      half = R * Math.cos(th),
      off = R * Math.sin(th);
    ctx.fillStyle = '#02040a';
    ctx.fillRect(0, 0, w, h);
    const g = ctx.createRadialGradient(
      cx - R * 0.3,
      cy - R * 0.3,
      R * 0.1,
      cx,
      cy,
      R,
    );
    g.addColorStop(0, this.body().color);
    g.addColorStop(1, '#1a1f2b');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(2,4,10,.85)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(cx - half, cy + off);
    ctx.lineTo(cx + half, cy + off);
    ctx.stroke();
    // one full oscillation every 6 s of screen time
    const x = Math.cos((this.t * Math.PI * 2) / 6) * half;
    ctx.fillStyle = '#ffb648';
    ctx.beginPath();
    ctx.arc(cx + x, cy + off, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(133,145,171,.9)';
    ctx.font = '12px system-ui';
    ctx.fillText(
      `one-way: ${fmtDuration(this.period() / 2)} (animation sped up)`,
      12,
      h - 12,
    );
  }
}
