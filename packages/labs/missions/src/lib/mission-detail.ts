import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Mission, PLANETS } from '@deepfield/data';
import {
  AU,
  DAY,
  GM_EARTH,
  GM_SUN,
  M_EARTH,
  M_SUN,
  R_EARTH,
  escapeVelocity,
  hohmann,
} from '@deepfield/physics';
import { SourceNote, Stat, fmt, fmtSpeed } from '@deepfield/ui';
import { LunarView } from './lunar-view';
import { RocketEquation } from './rocket';
import { TransferView } from './transfer-view';

const days = (a: string, b: string) =>
  (Date.parse(b) - Date.parse(a)) / 86_400_000;

@Component({
  selector: 'df-mission-detail',
  imports: [
    RouterLink,
    Stat,
    SourceNote,
    TransferView,
    LunarView,
    RocketEquation,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let m = mission();
    <a routerLink="/missions" class="back">← All missions</a>
    <p class="eyebrow">{{ m.agency }} · {{ m.vehicle }}</p>
    <h1>{{ m.name }}</h1>
    <p class="df-muted lede">{{ m.summary }}</p>
    <div class="df-grid two" style="margin-top:14px">
      <div>
        <div class="df-card">
          @switch (m.kind) {
            @case ('interplanetary') {
              <df-transfer-view
                [from]="earth"
                [to]="mars"
                [depart]="departDate()"
              />
            }
            @case ('lunar') {
              <df-lunar-view [phasing]="m.id === 'chandrayaan-3'" />
            }
            @case ('lagrange') {
              <svg
                viewBox="0 0 400 160"
                class="l2"
                role="img"
                aria-label="Sun, Earth and the L2 point"
              >
                <circle cx="40" cy="80" r="26" fill="#ffd27a" />
                <text x="40" y="128" text-anchor="middle">Sun</text>
                <line
                  x1="40"
                  y1="80"
                  x2="380"
                  y2="80"
                  stroke="rgba(133,145,171,.4)"
                  stroke-dasharray="4 5"
                />
                <circle cx="300" cy="80" r="7" fill="#4f8fe8" />
                <text x="300" y="110" text-anchor="middle">Earth</text>
                <circle cx="345" cy="80" r="4" fill="#ffb648" />
                <text x="345" y="60" text-anchor="middle">L2 · Webb</text>
                <text x="322" y="140" text-anchor="middle" class="small">
                  1.5 million km (not to scale)
                </text>
              </svg>
            }
            @case ('flyby') {
              <p>
                A gravity assist steals a tiny bit of a planet's orbital
                momentum. Try it yourself:
              </p>
              <a
                routerLink="/gravity"
                class="df-btn primary"
                style="display:inline-block;text-decoration:none"
                >Gravity lab → Orbit experiments → Gravity assist</a
              >
            }
          }
          <h3 style="margin-top:14px">The physics</h3>
          <div class="df-stats">
            @for (s of stats(); track s.label) {
              <df-stat [label]="s.label" [value]="s.value" [hint]="s.hint" />
            }
          </div>
          <p class="df-callout" style="margin-top:12px">{{ m.question }}</p>
        </div>
        @if (m.kind === 'lunar') {
          <div class="df-card">
            <df-rocket-equation
              [defaultDv]="m.id === 'apollo-11' ? 12.5 : 12.6"
              [defaultIsp]="m.id === 'apollo-11' ? 421 : 442"
            />
          </div>
        }
      </div>
      <div class="df-card">
        <h3>Timeline</h3>
        <ol class="tl">
          @for (e of m.events; track e.date) {
            <li>
              <span class="d"
                >{{ e.date.slice(0, 10)
                }}<small>day {{ fmt(daysFrom(e.date), 3) }}</small></span
              >
              <span
                ><b>{{ e.label }}</b>
                @if (e.detail) {
                  <br /><span class="df-muted">{{ e.detail }}</span>
                }
              </span>
            </li>
          }
        </ol>
        @if (m.site) {
          <p class="df-muted" style="margin-top:10px">
            Landing site:
            <b style="color:var(--color-text)">{{ m.site.name }}</b>,
            {{ fmt(Math.abs(m.site.lat), 4) }}°{{ m.site.lat < 0 ? 'S' : 'N' }}
            {{ fmt(Math.abs(m.site.lon), 4) }}°{{ m.site.lon < 0 ? 'W' : 'E' }}.
            Find it in Explore by landing on the
            {{ m.site.body === 'moon' ? 'Moon' : 'Mars' }}.
          </p>
        }
        @for (s of m.sources; track s.url) {
          <df-source [href]="s.url" [linkText]="s.title" />
        }
      </div>
    </div>
  `,
  styles: `
    .back {
      display: inline-block;
      margin: 6px 0 14px;
      text-decoration: none;
    }
    .eyebrow {
      color: var(--color-accent);
      font-size: 12px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      font-weight: 600;
      margin: 0;
    }
    h1 {
      margin: 4px 0 8px;
      font-size: clamp(26px, 6vw, 38px);
    }
    .lede {
      max-width: 70ch;
    }
    .tl {
      list-style: none;
      padding: 0;
      margin: 0;
      display: grid;
      gap: 12px;
    }
    .tl li {
      display: grid;
      grid-template-columns: 6.8em 1fr;
      gap: 10px;
      font-size: 14px;
    }
    .d {
      color: var(--color-accent);
      font-variant-numeric: tabular-nums;
      display: grid;
    }
    .d small {
      color: var(--color-text-muted);
    }
    .l2 {
      width: 100%;
      height: auto;
    }
    .l2 text {
      fill: var(--color-text-muted);
      font-size: 12px;
    }
    .l2 .small {
      font-size: 11px;
    }
  `,
})
export class MissionDetail {
  readonly mission = input.required<Mission>();
  protected readonly Math = Math;
  protected readonly fmt = fmt;
  protected readonly earth = PLANETS.find((p) => p.id === 'earth')!;
  protected readonly mars = PLANETS.find((p) => p.id === 'mars')!;

  /** Departure from Earth: the trans-Mars injection if listed, otherwise launch. */
  protected readonly departDate = computed(() => {
    const ev = this.mission().events;
    return new Date((ev.find((e) => /injection/i.test(e.label)) ?? ev[0]).date);
  });
  protected daysFrom(d: string): number {
    return days(this.mission().events[0].date, d);
  }

  protected readonly stats = computed(() => {
    const m = this.mission(),
      ev = m.events;
    const last = ev[ev.length - 1].date;
    switch (m.kind) {
      case 'interplanetary': {
        const h = hohmann(GM_SUN, AU, 1.523679 * AU);
        const arrive = ev.find((e) => /insertion|landing/i.test(e.label))!.date;
        return [
          {
            label: 'Actual cruise',
            value: `${fmt(days(this.departDate().toISOString(), arrive), 3)} days`,
            hint: 'from leaving Earth to arrival',
          },
          {
            label: 'Ideal Hohmann cruise',
            value: `${fmt(h.tof / DAY, 3)} days`,
            hint: 'minimum-energy, circular orbits',
          },
          {
            label: 'Leave Earth’s orbit at (relative to Earth)',
            value: fmtSpeed(h.dv1),
            hint: 'hyperbolic excess speed',
          },
          { label: 'Arrive relative to Mars', value: fmtSpeed(h.dv2) },
        ];
      }
      case 'lunar': {
        const h = hohmann(GM_EARTH, R_EARTH + 200e3, 384_400e3);
        return [
          {
            label: 'Launch to landing',
            value: `${fmt(days(ev[0].date, ev.find((e) => /\blands\b|\blanding\b/i.test(e.label))!.date), 3)} days`,
          },
          {
            label: 'Burn from a 200 km orbit to reach the Moon',
            value: fmtSpeed(h.dv1),
            hint: 'one burn, Hohmann',
          },
          {
            label: 'Minimum-energy coast time',
            value: `${fmt(h.tof / DAY, 3)} days`,
            hint: 'Apollo went faster on a higher-energy path',
          },
          {
            label: 'Earth escape speed at the surface',
            value: fmtSpeed(escapeVelocity(M_EARTH, R_EARTH)),
          },
        ];
      }
      case 'lagrange': {
        const r = AU * Math.cbrt(M_EARTH / (3 * M_SUN));
        return [
          {
            label: 'L2 distance from Earth',
            value: `${fmt(r / 1e9, 3)} million km`,
            hint: 'r ≈ a (M⊕ / 3M☉)^⅓',
          },
          {
            label: 'Light travel time to L2',
            value: `${fmt(r / 299_792_458, 2)} s`,
          },
          {
            label: 'Orbit around the Sun',
            value: '1 year',
            hint: 'Earth’s extra pull makes up the difference',
          },
          {
            label: 'Launch to L2 arrival',
            value: `${fmt(days(ev[0].date, ev[2].date), 3)} days`,
          },
        ];
      }
      default:
        return [
          {
            label: 'Escape speed from the Sun at Earth',
            value: fmtSpeed(escapeVelocity(M_SUN, AU)),
          },
          {
            label: 'Escape speed from the Sun at Jupiter',
            value: fmtSpeed(escapeVelocity(M_SUN, 5.2044 * AU)),
          },
          {
            label: 'Voyager 1’s speed today',
            value: 'about 17 km/s',
            hint: 'more than 3 AU a year (NASA) — fast enough never to return',
          },
          {
            label: 'Launch to interstellar space',
            value: `${fmt(days(ev[0].date, last) / 365.25, 3)} years`,
          },
        ];
    }
  });
}
