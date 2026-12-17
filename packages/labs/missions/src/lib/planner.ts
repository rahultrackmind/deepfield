import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from '@angular/core';
import { PLANETS, meanLongitude } from '@deepfield/data';
import {
  AU,
  DAY,
  G,
  GM_SUN,
  departureBurn,
  hohmann,
  synodicPeriod,
} from '@deepfield/physics';
import { SourceNote, Stat, fmt, fmtSpeed } from '@deepfield/ui';
import { TransferView } from './transfer-view';

const wrap = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;

/** First date on/after `from` when the target leads the departure planet by `phaseDeg` (±0.5°). */
export function nextWindow(
  fromId: string,
  toId: string,
  start: Date,
  phaseDeg: number,
): Date | null {
  const a = PLANETS.find((p) => p.id === fromId)!,
    b = PLANETS.find((p) => p.id === toId)!;
  const syn = synodicPeriod(a.orbit!.periodDays, b.orbit!.periodDays);
  let prev = wrap(meanLongitude(b, start) - meanLongitude(a, start) - phaseDeg);
  for (let d = 1; d <= syn * 1.1 + 2; d++) {
    const t = new Date(start.getTime() + d * 86_400_000);
    const cur = wrap(meanLongitude(b, t) - meanLongitude(a, t) - phaseDeg);
    if (Math.abs(cur) < 2 && Math.sign(cur) !== Math.sign(prev)) return t;
    prev = cur;
  }
  return null;
}

@Component({
  selector: 'df-mission-planner',
  imports: [Stat, SourceNote, TransferView],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="df-grid two">
      <div class="df-card">
        <df-transfer-view
          [from]="from()"
          [to]="to()"
          [depart]="window() ?? date()"
        />
      </div>
      <div class="df-card">
        <h2>Plan a transfer</h2>
        <div class="row">
          <label
            >From
            <select
              [value]="fromId()"
              (change)="fromId.set($any($event.target).value)"
            >
              @for (p of planets; track p.id) {
                <option [value]="p.id" [selected]="p.id === fromId()">
                  {{ p.name }}
                </option>
              }
            </select></label
          >
          <label
            >To
            <select
              [value]="toId()"
              (change)="toId.set($any($event.target).value)"
            >
              @for (p of planets; track p.id) {
                <option
                  [value]="p.id"
                  [selected]="p.id === toId()"
                  [disabled]="p.id === fromId()"
                >
                  {{ p.name }}
                </option>
              }
            </select></label
          >
          <label
            >After
            <input
              type="date"
              [value]="dateText()"
              (change)="setDate($any($event.target).value)"
          /></label>
        </div>
        @if (fromId() !== toId()) {
          <div class="df-stats" style="margin-top:8px">
            <df-stat
              label="Next launch window"
              [value]="window() ? window()!.toISOString().slice(0, 10) : '—'"
              [hint]="'repeats every ' + fmt(syn(), 3) + ' days'"
            />
            <df-stat
              label="Cruise time"
              [value]="fmt(h().tof / DAY, 3) + ' days'"
            />
            <df-stat
              label="Burn to leave {{ from().name }}"
              [value]="fmtSpeed(leave())"
              hint="from a 300 km circular orbit"
            />
            <df-stat
              label="Arrival speed relative to {{ to().name }}"
              [value]="fmtSpeed(h().dv2)"
              hint="what you must brake or aerobrake"
            />
            <df-stat
              label="{{ to().name }} must lead by"
              [value]="fmt((h().phaseAngle * 180) / Math.PI, 3) + '°'"
            />
            <df-stat
              label="Lead on your date"
              [value]="fmt(nowPhase(), 3) + '°'"
            />
          </div>
        }
        <df-source
          >Hohmann transfer between circular, coplanar orbits using each
          planet's real mean longitude (J2000 elements). Real windows shift by
          days to weeks because orbits are elliptical and tilted; mission
          designers use full ephemerides and “porkchop” plots of many launch and
          arrival dates.</df-source
        >
      </div>
    </div>
  `,
  styles: `
    .row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      margin: 8px 0;
    }
    .row label {
      display: grid;
      gap: 4px;
      font-size: 12px;
      color: var(--color-text-muted);
    }
    .row label:last-child {
      grid-column: 1 / -1;
    }
    select,
    input {
      background: var(--color-surface-2);
      color: var(--color-text);
      border: 1px solid var(--color-border);
      border-radius: 10px;
      padding: 9px 10px;
      font: inherit;
    }
  `,
})
export class MissionPlanner {
  protected readonly Math = Math;
  protected readonly DAY = DAY;
  protected readonly fmt = fmt;
  protected readonly fmtSpeed = fmtSpeed;
  protected readonly planets = PLANETS;
  protected readonly fromId = signal('earth');
  protected readonly toId = signal('mars');
  protected readonly date = signal(new Date());
  protected readonly dateText = computed(() =>
    this.date().toISOString().slice(0, 10),
  );
  protected readonly from = computed(() =>
    PLANETS.find((p) => p.id === this.fromId())!,
  );
  protected readonly to = computed(() =>
    PLANETS.find(
      (p) =>
        p.id ===
        (this.toId() === this.fromId()
          ? this.fromId() === 'mars'
            ? 'earth'
            : 'mars'
          : this.toId()),
    )!,
  );
  protected readonly h = computed(() =>
    hohmann(GM_SUN, this.from().orbit!.aAU * AU, this.to().orbit!.aAU * AU),
  );
  protected readonly syn = computed(() =>
    synodicPeriod(this.from().orbit!.periodDays, this.to().orbit!.periodDays),
  );
  protected readonly window = computed(() =>
    nextWindow(
      this.from().id,
      this.to().id,
      this.date(),
      (this.h().phaseAngle * 180) / Math.PI,
    ),
  );
  protected readonly nowPhase = computed(() =>
    wrap(
      meanLongitude(this.to(), this.date()) -
        meanLongitude(this.from(), this.date()),
    ),
  );
  protected readonly leave = computed(() => {
    const p = this.from();
    return departureBurn(G * p.mass, p.radiusKm * 1e3 + 300e3, this.h().dv1).dv;
  });

  protected setDate(v: string): void {
    const d = new Date(v + 'T00:00:00Z');
    if (!isNaN(d.getTime())) this.date.set(d);
  }
}
