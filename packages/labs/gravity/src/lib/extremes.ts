import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from '@angular/core';
import { BLACK_HOLES, bodyById } from '@deepfield/data';
import {
  C,
  DAY,
  G,
  G0,
  M_EARTH,
  M_SUN,
  R_EARTH,
  schwarzschildRadius,
  tidalAcceleration,
} from '@deepfield/physics';
import {
  Segmented,
  Slider,
  SourceNote,
  Stat,
  fmt,
  fmtDistance,
  fmtDuration,
} from '@deepfield/ui';

interface Place {
  id: string;
  name: string;
  mass: number;
  /** fixed radius in m, or null for black holes (set by the slider) */
  r: number | null;
  orbit?: boolean;
  blurb: string;
}

const body = (id: string) => bodyById(id)!;
const PLACES: Place[] = [
  {
    id: 'earth',
    name: 'Earth’s surface',
    mass: M_EARTH,
    r: R_EARTH,
    blurb: 'Where every clock and scale is calibrated.',
  },
  {
    id: 'iss',
    name: 'On the ISS',
    mass: M_EARTH,
    r: R_EARTH + 420e3,
    orbit: true,
    blurb:
      'Gravity is still 89% of the surface value. Astronauts float because they are falling around Earth.',
  },
  {
    id: 'gps',
    name: 'A GPS satellite',
    mass: M_EARTH,
    r: 26_560e3,
    orbit: true,
    blurb:
      'Satellite clocks are deliberately set to tick slower before launch so they agree with clocks on the ground.',
  },
  {
    id: 'sun',
    name: 'The Sun’s surface',
    mass: M_SUN,
    r: body('sun').radiusKm * 1e3,
    blurb: 'Light leaving the Sun is very slightly redshifted by its gravity.',
  },
  {
    id: 'wd',
    name: 'A white dwarf (Sirius B)',
    mass: body('sirius-b').mass,
    r: body('sirius-b').radiusKm * 1e3,
    blurb: 'The Sun’s mass squeezed into an Earth-sized ball.',
  },
  {
    id: 'ns',
    name: 'A neutron star',
    mass: body('neutron-star').mass,
    r: body('neutron-star').radiusKm * 1e3,
    blurb: 'A mountain here would be millimetres tall.',
  },
  ...BLACK_HOLES.map((b) => ({
    id: b.id,
    name: b.name,
    mass: b.massSun * M_SUN,
    r: null,
    blurb:
      'Hovering with rockets at a fixed distance. Use the slider to move towards the event horizon.',
  })),
];

@Component({
  selector: 'df-gravity-extremes',
  imports: [Segmented, Slider, Stat, SourceNote],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <df-segmented
      [options]="options"
      [(value)]="placeId"
      ariaLabel="Destination"
    />
    <div class="df-grid two" style="margin-top:12px">
      <div class="df-card">
        <h2>{{ place().name }}</h2>
        <p class="df-muted">{{ place().blurb }}</p>
        @if (place().r === null) {
          <df-slider
            label="Distance from the centre"
            [(value)]="rOverRs"
            [min]="1.02"
            [max]="100"
            [log]="true"
            [format]="rsLabel"
          />
        }
        <div class="df-stats three" style="margin-top:8px">
          <df-stat
            label="Gravity you feel"
            [value]="felt()"
            [hint]="place().orbit ? 'In orbit you are in free fall' : ''"
          />
          <df-stat
            label="Your clock loses, per day"
            [value]="clockLoss()"
            hint="Compared with a clock far from everything"
          />
          <df-stat
            label="Head-to-toe stretch"
            [value]="tidal()"
            hint="Tidal force on a 2 m person"
          />
          <df-stat label="Escape speed" [value]="escape()" />
          <df-stat label="Distance from centre" [value]="fmtDistance(r())" />
          @if (rs() > 1) {
            <df-stat label="Event horizon radius" [value]="fmtDistance(rs())" />
          }
        </div>
        <p class="df-callout" style="margin-top:12px">{{ verdict() }}</p>
      </div>
      <div class="df-card">
        <h3>What to try</h3>
        <ul class="df-muted try">
          <li>
            Compare Earth’s surface with a GPS satellite. The difference in
            clock loss is the ~38 μs a day that GPS corrects for; without it
            positions would drift by kilometres a day.
          </li>
          <li>
            Approach the 10 M☉ black hole and Sagittarius A* to the same
            multiple of the horizon. The small one tears you apart well outside
            its horizon; the giant one lets you cross without feeling a thing.
          </li>
          <li>
            On a neutron star, check how much a day “lasts” for you compared
            with someone far away.
          </li>
        </ul>
        <df-source
          >Schwarzschild (non-rotating) spacetime. Clock rate for a hovering
          observer √(1 − rₛ/r); for a circular orbit √(1 − 3rₛ/2r). Felt gravity
          for a hovering observer GM / (r²√(1 − rₛ/r)). Tidal stretch 2GML/r³
          (first order). Real black holes spin, which changes the numbers close
          in.</df-source
        >
      </div>
    </div>
  `,
  styles: `
    .try {
      padding-left: 18px;
    }
    .try li {
      margin-bottom: 8px;
    }
  `,
})
export class GravityExtremes {
  protected readonly fmtDistance = fmtDistance;
  protected readonly options = PLACES.map((p) => ({
    value: p.id,
    label: p.name.replace(/ \(.*\)/, ''),
  }));
  protected readonly placeId = signal('earth');
  protected readonly rOverRs = signal(3);
  protected readonly place = computed(() =>
    PLACES.find((p) => p.id === this.placeId())!,
  );
  protected readonly rs = computed(() =>
    schwarzschildRadius(this.place().mass),
  );
  protected readonly r = computed(
    () => this.place().r ?? this.rOverRs() * this.rs(),
  );
  protected readonly rsLabel = (v: number) => `${fmt(v, 3)} × horizon radius`;

  private readonly x = computed(() => this.rs() / this.r());
  private readonly aFelt = computed(() =>
    this.place().orbit
      ? 0
      : (G * this.place().mass) / (this.r() ** 2 * Math.sqrt(1 - this.x())),
  );
  private readonly lossFraction = computed(
    () => 1 - Math.sqrt(1 - (this.place().orbit ? 1.5 : 1) * this.x()),
  );
  private readonly aTidal = computed(() =>
    tidalAcceleration(this.place().mass, this.r(), 2),
  );

  protected readonly felt = computed(() =>
    this.place().orbit ? '0 g (weightless)' : `${fmt(this.aFelt() / G0, 3)} g`,
  );
  protected readonly clockLoss = computed(() =>
    fmtDuration(this.lossFraction() * DAY),
  );
  protected readonly tidal = computed(() => `${fmt(this.aTidal() / G0, 3)} g`);
  protected readonly escape = computed(() => {
    const v = Math.sqrt(this.x()) * C;
    return v > 0.01 * C
      ? `${fmt(v / C, 3)} × light speed`
      : `${fmt(v / 1000, 3)} km/s`;
  });
  protected readonly verdict = computed(() => {
    const t = this.aTidal() / G0,
      f = this.aFelt() / G0;
    if (t > 1e3)
      return 'Spaghettified. The pull on your feet is so much stronger than on your head that you are stretched into a stream of atoms.';
    if (t > 10)
      return 'Lethal. The tidal stretch alone is beyond what a body survives.';
    if (f > 1e3)
      return 'Crushed. No rocket could hold you here and no body could survive this weight.';
    if (f > 9)
      return 'Beyond human limits: fighter pilots black out above about 9 g.';
    if (this.lossFraction() > 0.1)
      return `Strong time dilation: for every hour you spend here, ${fmtDuration(3600 / (1 - this.lossFraction()))} pass far away.`;
    return 'Survivable. You would not feel the tides or the time dilation, but precise clocks would.';
  });
}
