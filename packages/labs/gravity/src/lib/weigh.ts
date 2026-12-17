import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from '@angular/core';
import { ALL_BODIES } from '@deepfield/data';
import {
  G0,
  escapeVelocity,
  fallTime,
  impactSpeed,
  meanDensity,
  surfaceGravity,
} from '@deepfield/physics';
import {
  Segmented,
  Slider,
  SourceNote,
  Stat,
  fmt,
  fmtDuration,
  fmtSpeed,
} from '@deepfield/ui';

/** Take-off speed of a 50 cm standing jump on Earth: v = sqrt(2 g h). */
const JUMP_V0 = Math.sqrt(2 * G0 * 0.5);

@Component({
  selector: 'df-gravity-weigh',
  imports: [Segmented, Slider, Stat, SourceNote],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <df-segmented [options]="options" [(value)]="bodyId" ariaLabel="World" />
    <div class="df-grid two" style="margin-top:12px">
      <div class="df-card">
        <h2>{{ body().name }}</h2>
        @if (body().note) {
          <p class="df-muted">{{ body().note }}</p>
        }
        <df-slider
          label="Your mass"
          [(value)]="mass"
          [min]="20"
          [max]="150"
          [step]="1"
          [format]="kg"
        />
        <div class="df-stats three" style="margin-top:8px">
          <df-stat
            label="Gravity"
            [value]="fmt(g()) + ' m/s²'"
            [hint]="fmt(g() / G0, 3) + ' × Earth'"
          />
          <df-stat
            label="A scale would read"
            [value]="fmt((mass() * g()) / G0, 3) + ' kg'"
            hint="Your mass never changes; your weight does"
          />
          <df-stat label="A 50 cm jump on Earth goes" [value]="jump()" />
          <df-stat
            label="Drop a ball from 10 m"
            [value]="fmtDuration(fall())"
            [hint]="'lands at ' + fmtSpeed(impact())"
          />
          <df-stat label="Escape speed" [value]="fmtSpeed(vesc())" />
          <df-stat
            label="Mean density"
            [value]="fmt(rho()) + ' kg/m³'"
            hint="Water is 1,000"
          />
        </div>
      </div>
      <div class="df-card">
        <h3>Every world, compared</h3>
        <div class="bars">
          @for (r of rows(); track r.id) {
            <button
              type="button"
              class="bar"
              [class.on]="r.id === bodyId()"
              (click)="bodyId.set(r.id)"
            >
              <span class="n">{{ r.name }}</span>
              <span class="track"
                ><i [style.width.%]="r.w" [style.background]="r.color"></i
              ></span>
              <span class="v">{{ r.label }}</span>
            </button>
          }
        </div>
        <df-source
          >Bars use a log scale: each step is 10× more. Values ignore air
          resistance and spin. Gas giants and the Sun have no surface; their
          numbers are for the visible cloud tops or photosphere.</df-source
        >
      </div>
    </div>
  `,
  styles: `
    .bars {
      display: grid;
      gap: 4px;
    }
    .bar {
      display: grid;
      grid-template-columns: 7.5em 1fr 5.5em;
      align-items: center;
      gap: 8px;
      background: none;
      border: 0;
      color: inherit;
      padding: 5px 4px;
      border-radius: 8px;
      cursor: pointer;
      text-align: left;
      font-size: 13px;
    }
    .bar.on {
      background: var(--color-surface-2);
    }
    .n {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .track {
      height: 8px;
      background: rgba(255, 255, 255, 0.05);
      border-radius: 4px;
      overflow: hidden;
    }
    .track i {
      display: block;
      height: 100%;
      border-radius: 4px;
    }
    .v {
      text-align: right;
      color: var(--color-text-muted);
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class GravityWeigh {
  protected readonly G0 = G0;
  protected readonly fmt = fmt;
  protected readonly fmtDuration = fmtDuration;
  protected readonly fmtSpeed = fmtSpeed;
  protected readonly kg = (v: number) => `${Math.round(v)} kg`;
  protected readonly options = ALL_BODIES.map((b) => ({
    value: b.id,
    label: b.name.replace(/ \(.*\)/, ''),
  }));
  protected readonly bodyId = signal('moon');
  protected readonly mass = signal(60);
  protected readonly body = computed(() =>
    ALL_BODIES.find((b) => b.id === this.bodyId())!,
  );
  private readonly R = computed(() => this.body().radiusKm * 1e3);
  protected readonly g = computed(() =>
    surfaceGravity(this.body().mass, this.R()),
  );
  protected readonly fall = computed(() => fallTime(10, this.g()));
  protected readonly impact = computed(() => impactSpeed(10, this.g()));
  protected readonly vesc = computed(() =>
    escapeVelocity(this.body().mass, this.R()),
  );
  protected readonly rho = computed(() =>
    meanDensity(this.body().mass, this.R()),
  );
  protected readonly jump = computed(() => {
    const h = (JUMP_V0 * JUMP_V0) / (2 * this.g());
    return h > 1e4
      ? `${fmt(h / 1e3)} km`
      : h >= 1
        ? `${fmt(h)} m`
        : h >= 0.01
          ? `${fmt(h * 100)} cm`
          : `${fmt(h * 1e6)} μm`;
  });
  protected readonly rows = computed(() => {
    const list = ALL_BODIES.map((b) => ({
      id: b.id,
      name: b.name.replace(/ \(.*\)/, ''),
      color: b.color,
      g: surfaceGravity(b.mass, b.radiusKm * 1e3),
    })).sort((a, b) => a.g - b.g);
    const lo = Math.log10(0.1),
      hi = Math.log10(Math.max(...list.map((r) => r.g)));
    return list.map((r) => ({
      ...r,
      w: Math.max(2, ((Math.log10(r.g) - lo) / (hi - lo)) * 100),
      label: `${fmt(r.g / G0, 2)} g`,
    }));
  });
}
