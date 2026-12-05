import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { AU, G, M_SUN, NBody } from '@deepfield/physics';
import {
  ChartSeries,
  LineChart,
  Segmented,
  Slider,
  SourceNote,
  Stat,
  animationLoop,
  fitCanvas,
  fmt,
  fmtDuration,
  fmtSpeed,
} from '@deepfield/ui';
import { PRESETS, Preset, PresetId } from './presets';

interface Drag {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

@Component({
  selector: 'df-gravity-sandbox',
  imports: [Segmented, Slider, Stat, LineChart, SourceNote],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <df-segmented
      [options]="presetOptions"
      [(value)]="presetId"
      ariaLabel="Experiment"
    />
    <div class="df-grid two" style="margin-top:12px">
      <div class="df-card">
        <canvas
          #cv
          class="df-canvas sim"
          (pointerdown)="down($event)"
          (pointermove)="move($event)"
          (pointerup)="up()"
          (pointercancel)="drag.set(null)"
          aria-label="Gravity simulation. In the sandbox, drag to throw a planet."
        ></canvas>
        <div class="df-btns" style="margin-top:10px">
          <button
            type="button"
            class="df-btn primary"
            (click)="playing.set(!playing())"
          >
            {{ playing() ? 'Pause' : 'Play' }}
          </button>
          <button type="button" class="df-btn" (click)="reset()">Reset</button>
          @if (hasSun()) {
            <button type="button" class="df-btn" (click)="removeSun()">
              Remove the Sun
            </button>
          }
          @if (preset().id === 'figure8') {
            <button type="button" class="df-btn" (click)="perturb()">
              Perturb
            </button>
          }
          <button
            type="button"
            class="df-btn"
            [attr.aria-pressed]="trails()"
            (click)="trails.set(!trails())"
          >
            Trails {{ trails() ? 'on' : 'off' }}
          </button>
        </div>
      </div>
      <div class="df-card">
        <p>{{ preset().prompt }}</p>
        @if (message()) {
          <p class="df-callout">{{ message() }}</p>
        }
        <div class="df-controls">
          <df-slider
            label="Speed"
            [(value)]="speed"
            [min]="preset().speedRange[0]"
            [max]="preset().speedRange[1]"
            [log]="true"
            [format]="speedLabel"
          />
          @if (preset().id === 'jupiter') {
            <df-slider
              label="Jupiter’s mass"
              [(value)]="jupiterMass"
              [min]="1"
              [max]="1500"
              [log]="true"
              [format]="massLabel"
            />
          }
        </div>
        <div class="df-stats" style="margin-top:12px">
          <df-stat label="Time" [value]="timeText()" />
          <df-stat label="Bodies" [value]="'' + count()" />
          <df-stat
            label="Energy error"
            [value]="drift()"
            hint="Total energy should stay constant"
          />
          @if (probe()) {
            <df-stat
              label="Probe speed (vs Sun)"
              [value]="probe()!.v"
              [hint]="'Escape speed here: ' + probe()!.vesc"
            />
          }
        </div>
        @if (probeChart().length) {
          <h3 style="margin-top:14px">Probe speed relative to the Sun</h3>
          <df-line-chart
            [series]="probeChart()"
            xLabel="days"
            yLabel="km/s"
            ariaLabel="Probe speed and escape speed over time"
          />
        }
        <df-source
          >Newtonian gravity, kick-drift-kick leapfrog with adaptive steps.
          Planet masses and distances are real; orbits start circular and in one
          plane. Gravity acts instantly here — in reality changes travel at the
          speed of light, so Earth would keep orbiting an empty point for 8.3
          minutes after the Sun vanished.</df-source
        >
      </div>
    </div>
  `,
  styles: `
    .sim {
      height: min(62vh, 520px);
      cursor: crosshair;
    }
  `,
})
export class GravitySandbox {
  protected readonly presetOptions = PRESETS.map((p) => ({
    value: p.id,
    label: p.label,
  }));
  protected readonly presetId = signal<PresetId>('inner');
  protected readonly preset = computed(() =>
    PRESETS.find((p) => p.id === this.presetId())!,
  );
  protected readonly playing = signal(true);
  protected readonly trails = signal(true);
  protected readonly speed = signal(PRESETS[0].speed);
  protected readonly jupiterMass = signal(1);
  protected readonly drag = signal<Drag | null>(null);

  protected readonly timeText = signal('0');
  protected readonly count = signal(0);
  protected readonly drift = signal('0');
  protected readonly message = signal('');
  protected readonly hasSun = signal(true);
  protected readonly probe = signal<{ v: string; vesc: string } | null>(null);
  private readonly probeHistory = signal<Array<[number, number, number]>>([]);
  protected readonly probeChart = computed<ChartSeries[]>(() => {
    const h = this.probeHistory();
    if (!h.length) return [];
    return [
      {
        name: 'Probe speed',
        color: '#ffb46b',
        points: h.map((p) => [p[0], p[1]]),
      },
      {
        name: 'Escape speed from the Sun at that distance',
        color: '#9aa6bd',
        dashed: true,
        points: h.map((p) => [p[0], p[2]]),
      },
    ];
  });

  protected readonly speedLabel = (v: number) => `${fmtDuration(v)} per second`;
  protected readonly massLabel = (v: number) =>
    v < 1.05
      ? 'real (1×)'
      : `${fmt(v, 2)}× (${fmt((v * 1.898e27) / M_SUN, 2)} M☉)`;

  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>('cv');
  private sim!: NBody;
  private e0 = 0;
  private trailPts = new Map<string, Array<[number, number]>>();
  private frame = 0;
  private screen = { w: 1, h: 1, s: 1, cx: 0, cy: 0 };

  constructor() {
    effect(() => {
      const p = this.preset();
      untracked(() => {
        this.speed.set(p.speed);
        this.jupiterMass.set(1);
        this.reset();
      });
    });
    effect(() => {
      const k = this.jupiterMass();
      const j = untracked(() =>
        this.sim?.bodies.find((b) => b.name === 'Jupiter'),
      );
      if (j && this.preset().id === 'jupiter') {
        j.m = 1.89819e27 * k;
        j.r = 69_911e3 * Math.cbrt(k);
        this.sim.accelerations();
        this.e0 = this.sim.energy();
      }
    });
    animationLoop((dt) => this.tick(dt));
  }

  protected reset(): void {
    const p = this.preset();
    this.sim = new NBody(p.bodies(), { g: p.g, merge: true });
    this.e0 = this.sim.energy();
    this.trailPts.clear();
    this.probeHistory.set([]);
    this.message.set('');
    this.hasSun.set(
      this.sim.bodies.some((b) => b.name === 'Sun') &&
        (p.id === 'inner' || p.id === 'free'),
    );
    this.updateStats();
  }

  protected removeSun(): void {
    const i = this.sim.bodies.findIndex((b) => b.name === 'Sun');
    if (i < 0) return;
    this.sim.bodies.splice(i, 1);
    this.sim.accelerations();
    this.e0 = this.sim.energy();
    this.hasSun.set(false);
    this.message.set(
      'The Sun is gone. With nothing pulling them sideways, each planet keeps the velocity it had and moves in a straight line (Newton’s first law).',
    );
  }

  protected perturb(): void {
    const b = this.sim.bodies[0];
    b.vx *= 1.01;
    b.vy *= 1.01;
    this.e0 = this.sim.energy();
    this.message.set(
      'Body A got a 1% kick. Small differences grow quickly in a three-body system: this is chaos.',
    );
  }

  private tick(dt: number): void {
    const p = this.preset();
    if (this.playing() && dt > 0) {
      this.sim.advanceAdaptive(
        dt * this.speed(),
        3000,
        p.id === 'figure8' ? 0.005 : 0.02,
      );
      for (const name of this.sim.mergedLastStep)
        this.message.set(`${name} collided and merged.`);
      this.recordTrails();
      if (p.probe) this.recordProbe(p);
    }
    this.draw();
    if (++this.frame % 8 === 0) this.updateStats();
  }

  private centre(): { x: number; y: number } {
    const c = this.preset().centre;
    if (c === 'com') return this.sim.centreOfMass();
    const b = this.sim.bodies.find((q) => q.name === c);
    return b ? { x: b.x, y: b.y } : { x: 0, y: 0 };
  }

  private recordTrails(): void {
    const c = this.centre();
    for (const b of this.sim.bodies) {
      let t = this.trailPts.get(b.name);
      if (!t) this.trailPts.set(b.name, (t = []));
      t.push([b.x - c.x, b.y - c.y]);
      if (t.length > 900) t.shift();
    }
  }

  private recordProbe(p: Preset): void {
    const pr = this.sim.bodies.find((b) => b.name === p.probe);
    const s = this.sim.bodies.find((b) => b.name === 'Sun');
    if (!pr || !s) return;
    const v = Math.hypot(pr.vx - s.vx, pr.vy - s.vy);
    const r = Math.hypot(pr.x - s.x, pr.y - s.y);
    const vesc = Math.sqrt((2 * G * s.m) / r);
    if (this.frame % 4 === 0)
      this.probeHistory.update((h) => [
        ...h.slice(-400),
        [this.sim.time / 86_400, v / 1000, vesc / 1000],
      ]);
    this.probe.set({ v: fmtSpeed(v), vesc: fmtSpeed(vesc) });
  }

  private updateStats(): void {
    const p = this.preset();
    this.timeText.set(
      `${fmt(this.sim.time / p.timeUnit.size, 3)} ${p.timeUnit.name}`,
    );
    this.count.set(this.sim.bodies.length);
    const e = this.sim.energy();
    this.drift.set(
      this.e0 ? `${fmt(Math.abs((e - this.e0) / this.e0) * 100, 2)} %` : '—',
    );
    if (!p.probe) this.probe.set(null);
  }

  private draw(): void {
    const { ctx, w, h } = fitCanvas(this.canvas().nativeElement);
    const p = this.preset();
    const s = Math.min(w, h) / 2 / p.view;
    const c = this.centre();
    this.screen = { w, h, s, cx: c.x, cy: c.y };
    const X = (x: number) => w / 2 + x * s,
      Y = (y: number) => h / 2 - y * s;
    ctx.fillStyle = '#02040a';
    ctx.fillRect(0, 0, w, h);
    // scale bar
    if (p.lengthUnit.name === 'AU') {
      const au = AU * s;
      const n = au > 160 ? 0.1 : au > 40 ? 1 : 5;
      ctx.strokeStyle = 'rgba(154,166,189,.6)';
      ctx.fillStyle = 'rgba(154,166,189,.8)';
      ctx.font = '12px system-ui';
      ctx.beginPath();
      ctx.moveTo(12, h - 14);
      ctx.lineTo(12 + au * n, h - 14);
      ctx.stroke();
      ctx.fillText(`${n} AU`, 12, h - 20);
    }
    if (this.trails()) {
      for (const b of this.sim.bodies) {
        const t = this.trailPts.get(b.name);
        if (!t || t.length < 2) continue;
        ctx.strokeStyle = b.color;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        t.forEach(([x, y], i) => {
          if (i) ctx.lineTo(X(x), Y(y));
          else ctx.moveTo(X(x), Y(y));
        });
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    ctx.font = '12px system-ui';
    for (const b of this.sim.bodies) {
      const x = X(b.x - c.x),
        y = Y(b.y - c.y);
      const r = Math.max(
        b.name === 'Sun' || b.name.startsWith('Star') ? 6 : 3,
        b.r * s,
      );
      if (b.name === 'Sun' || b.name.startsWith('Star')) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
        g.addColorStop(0, b.color);
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      if (p.id !== 'figure8') {
        ctx.fillStyle = 'rgba(233,238,248,.85)';
        ctx.fillText(b.name, x + r + 4, y - r - 2);
      }
    }
    const d = this.drag();
    if (d) {
      ctx.strokeStyle = '#ffb46b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(d.x0, d.y0);
      ctx.lineTo(d.x1, d.y1);
      ctx.stroke();
      ctx.fillStyle = '#ffb46b';
      ctx.fillText(
        `${fmt(Math.hypot(d.x1 - d.x0, d.y1 - d.y0) / 100, 2)}× circular speed`,
        d.x1 + 8,
        d.y1,
      );
    }
  }

  protected down(e: PointerEvent): void {
    if (this.preset().id !== 'free') return;
    const r = (e.target as HTMLElement).getBoundingClientRect();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    const x = e.clientX - r.left,
      y = e.clientY - r.top;
    this.drag.set({ x0: x, y0: y, x1: x, y1: y });
  }

  protected move(e: PointerEvent): void {
    const d = this.drag();
    if (!d) return;
    const r = (e.target as HTMLElement).getBoundingClientRect();
    this.drag.set({ ...d, x1: e.clientX - r.left, y1: e.clientY - r.top });
  }

  protected up(): void {
    const d = this.drag();
    this.drag.set(null);
    if (!d) return;
    const { w, h, s, cx, cy } = this.screen;
    const x = cx + (d.x0 - w / 2) / s,
      y = cy - (d.y0 - h / 2) / s;
    const sun = this.sim.bodies.find((b) => b.name === 'Sun');
    const M = sun?.m ?? M_SUN;
    const rr = Math.max(Math.hypot(x - (sun?.x ?? 0), y - (sun?.y ?? 0)), 1e9);
    const vc = Math.sqrt((G * M) / rr);
    const k = Math.hypot(d.x1 - d.x0, d.y1 - d.y0) / 100;
    const ang = Math.atan2(-(d.y1 - d.y0), d.x1 - d.x0);
    const n = this.sim.bodies.length;
    const colors = ['#9cc8ff', '#7be0a6', '#ffb46b', '#e8a0ff', '#ff7a7a'];
    this.sim.bodies.push({
      name: `Planet ${n}`,
      m: 6e24,
      x,
      y,
      vx: (sun?.vx ?? 0) + k * vc * Math.cos(ang),
      vy: (sun?.vy ?? 0) + k * vc * Math.sin(ang),
      r: 6.4e6,
      color: colors[n % colors.length],
    });
    this.sim.accelerations();
    this.e0 = this.sim.energy();
    this.message.set(
      k < 1
        ? 'Slower than circular speed: an ellipse that dips towards the Sun.'
        : k < Math.SQRT2
          ? 'Between circular and escape speed: a stretched ellipse.'
          : 'Faster than √2 × circular speed: escape velocity. It will not come back.',
    );
  }
}
