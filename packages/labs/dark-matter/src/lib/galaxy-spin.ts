import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  signal,
  viewChild,
} from '@angular/core';
import {
  MILKY_WAY_MODEL,
  addInQuadrature,
  vExpDisk,
  vHernquist,
  vNfw,
} from '@deepfield/physics';
import {
  Slider,
  SourceNote,
  Stat,
  animationLoop,
  fitCanvas,
  fmt,
} from '@deepfield/ui';

/** 1 km/s expressed in kpc per million years. */
const KMS = 1.0227e-3;
const N = 1800;
const R_GRID = 120,
  R_MAX_GRID = 120; // kpc

/**
 * Stars in a Milky-Way-like galaxy, each pulled towards the centre by the mass
 * inside its orbit (spherical approximation). Start them at the speeds we
 * measure, then remove the dark matter.
 */
@Component({
  selector: 'df-dm-galaxy',
  imports: [Slider, Stat, SourceNote],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="df-grid two">
      <div class="df-card">
        <canvas
          #cv
          class="df-canvas"
          style="height:min(62vh,520px)"
          aria-label="A spinning galaxy of stars"
        ></canvas>
        <div class="df-btns" style="margin-top:10px">
          <button type="button" class="df-btn primary" (click)="toggleHalo()">
            {{ halo() ? 'Remove dark matter' : 'Restore dark matter' }}
          </button>
          <button type="button" class="df-btn" (click)="reset()">
            Reset galaxy
          </button>
        </div>
      </div>
      <div class="df-card">
        <h2>Switch dark matter off</h2>
        <p class="df-muted">
          Every star starts at the speed we actually measure at its distance.
          With the halo in place they circle forever. Remove it, and the visible
          matter alone cannot hold the outer stars: they swing out on wide
          orbits or escape.
        </p>
        <div class="df-controls">
          <df-slider
            label="Time speed"
            [(value)]="speed"
            [min]="5"
            [max]="400"
            [log]="true"
            [format]="myr"
          />
        </div>
        <div class="df-stats" style="margin-top:8px">
          <df-stat
            label="Time"
            [value]="fmt(time()) + ' million years'"
            [hint]="'Sun’s orbit takes about 220 million years'"
          />
          <df-stat
            label="Dark matter"
            [value]="halo() ? 'present' : 'removed'"
          />
          <df-stat
            label="Stars beyond 40 kpc"
            [value]="fmt(escaped(), 3) + ' %'"
            hint="Started inside 25 kpc"
          />
        </div>
        <df-source
          >Same mass model as the rotation curve (Milky Way preset). Gravity is
          treated as spherical and stars do not pull on each other, so this
          shows orbits, not the formation of spiral arms.</df-source
        >
      </div>
    </div>
  `,
})
export class DmGalaxy {
  protected readonly fmt = fmt;
  protected readonly myr = (v: number) => `${fmt(v, 2)} Myr per second`;
  protected readonly halo = signal(true);
  protected readonly speed = signal(60);
  protected readonly time = signal(0);
  protected readonly escaped = signal(0);
  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>('cv');

  /** a(r) = v(r)²/r lookup, with and without the halo, in kpc/Myr² */
  private readonly accWith = new Float64Array(R_GRID + 1);
  private readonly accWithout = new Float64Array(R_GRID + 1);
  private x = new Float64Array(N);
  private y = new Float64Array(N);
  private vx = new Float64Array(N);
  private vy = new Float64Array(N);
  private r0 = new Float64Array(N);
  private t = 0;
  private frame = 0;

  constructor() {
    const m = MILKY_WAY_MODEL;
    for (let i = 0; i <= R_GRID; i++) {
      const r = Math.max(0.05, (i / R_GRID) * R_MAX_GRID);
      const vis = addInQuadrature(
        vHernquist(r, m.bulge!.M, m.bulge!.a),
        vExpDisk(r, m.disk.M, m.disk.Rd),
        vExpDisk(r, m.gas!.M, m.gas!.Rd),
      );
      const tot = addInQuadrature(vis, vNfw(r, m.halo));
      this.accWith[i] = (tot * KMS) ** 2 / r;
      this.accWithout[i] = (vis * KMS) ** 2 / r;
    }
    this.reset();
    animationLoop((dt) => this.tick(dt));
  }

  protected toggleHalo(): void {
    this.halo.set(!this.halo());
  }

  protected reset(): void {
    this.halo.set(true);
    for (let i = 0; i < N; i++) {
      // exponential disc, scale 3.5 kpc, cut at 25 kpc; inner bulge stars
      let r: number;
      do {
        r = -3.5 * Math.log(1 - Math.random() * 0.999);
      } while (r > 25 || r < 1);
      const th = Math.random() * Math.PI * 2;
      const v = Math.sqrt(this.acc(r, true) * r);
      this.x[i] = r * Math.cos(th);
      this.y[i] = r * Math.sin(th);
      this.vx[i] = -v * Math.sin(th);
      this.vy[i] = v * Math.cos(th);
      this.r0[i] = r;
    }
    this.t = 0;
    this.time.set(0);
    this.escaped.set(0);
  }

  private acc(r: number, withHalo: boolean): number {
    const tab = withHalo ? this.accWith : this.accWithout;
    if (r >= R_MAX_GRID) return tab[R_GRID] * (R_MAX_GRID / r) ** 2;
    const f = (r / R_MAX_GRID) * R_GRID,
      i = Math.floor(f),
      u = f - i;
    return tab[i] * (1 - u) + tab[Math.min(i + 1, R_GRID)] * u;
  }

  private tick(dt: number): void {
    const T = dt * this.speed();
    const sub = Math.max(1, Math.ceil(T / 0.5));
    const h = T / sub,
      withHalo = this.halo();
    for (let s = 0; s < sub; s++) {
      for (let i = 0; i < N; i++) {
        let r = Math.hypot(this.x[i], this.y[i]) || 1e-3;
        let a = this.acc(r, withHalo) / r;
        this.vx[i] -= 0.5 * h * a * this.x[i];
        this.vy[i] -= 0.5 * h * a * this.y[i];
        this.x[i] += h * this.vx[i];
        this.y[i] += h * this.vy[i];
        r = Math.hypot(this.x[i], this.y[i]) || 1e-3;
        a = this.acc(r, withHalo) / r;
        this.vx[i] -= 0.5 * h * a * this.x[i];
        this.vy[i] -= 0.5 * h * a * this.y[i];
      }
    }
    this.t += T;
    this.draw();
    if (++this.frame % 10 === 0) {
      this.time.set(this.t);
      let out = 0;
      for (let i = 0; i < N; i++)
        if (this.x[i] ** 2 + this.y[i] ** 2 > 1600) out++;
      this.escaped.set((out / N) * 100);
    }
  }

  private draw(): void {
    const { ctx, w, h } = fitCanvas(this.canvas().nativeElement);
    const s = Math.min(w, h) / 2 / 22,
      cx = w / 2,
      cy = h / 2;
    ctx.fillStyle = 'rgba(2,4,10,0.35)';
    ctx.fillRect(0, 0, w, h);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 3 * s);
    g.addColorStop(0, 'rgba(255,220,160,.55)');
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, 3 * s, 0, Math.PI * 2);
    ctx.fill();
    if (this.halo()) {
      const hg = ctx.createRadialGradient(cx, cy, 0, cx, cy, 30 * s);
      hg.addColorStop(0, 'rgba(167,139,250,.10)');
      hg.addColorStop(1, 'rgba(167,139,250,0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(cx, cy, 30 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < N; i++) {
      const k = Math.min(this.r0[i] / 20, 1);
      ctx.fillStyle = `rgb(${Math.round(255 - 120 * k)},${Math.round(215 - 20 * k)},${Math.round(150 + 105 * k)})`;
      ctx.fillRect(cx + this.x[i] * s, cy - this.y[i] * s, 1.6, 1.6);
    }
    // Sun's orbit marker
    ctx.strokeStyle = 'rgba(124,196,255,.35)';
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(cx, cy, 8.1 * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(133,145,171,.9)';
    ctx.font = '12px system-ui';
    ctx.fillText('dashed ring: the Sun’s distance, 8 kpc', 12, h - 12);
  }
}
