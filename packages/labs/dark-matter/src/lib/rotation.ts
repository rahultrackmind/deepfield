import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from '@angular/core';
import {
  G_GAL,
  GALAXY_PRESETS,
  GalaxyModel,
  milkyWayEilers2019,
  rotationCurve,
} from '@deepfield/physics';
import {
  ChartSeries,
  LineChart,
  Segmented,
  Slider,
  SourceNote,
  Stat,
  fmt,
} from '@deepfield/ui';

@Component({
  selector: 'df-dm-rotation',
  imports: [Segmented, Slider, Stat, LineChart, SourceNote],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <df-segmented
      [options]="presetOptions"
      [(value)]="presetName"
      ariaLabel="Galaxy"
    />
    <div class="df-grid two" style="margin-top:12px">
      <div class="df-card">
        <h2>How fast stars orbit at each distance</h2>
        <df-line-chart
          [series]="series()"
          xLabel="distance from centre (kpc)"
          yLabel="orbital speed (km/s)"
          [xMax]="model().rMax"
          [yMax]="yMax()"
          ariaLabel="Rotation curve"
        />
        <df-source
          href="https://doi.org/10.3847/1538-4357/aaf648"
          linkText="Eilers et al. 2019"
        >
          Teaching mass model: Hernquist bulge, exponential discs (Freeman
          1970), NFW halo (Navarro, Frenk & White 1997); MOND with the “simple”
          interpolation and a₀ = 1.2 × 10⁻¹⁰ m/s². Measured Milky Way curve: fit
          to Gaia + APOGEE red giants, 5–25 kpc, band ±5%.
        </df-source>
      </div>
      <div class="df-card">
        <p>
          If galaxies held only the matter we can see, outer stars would orbit
          slower, like outer planets do. They don’t: the measured curve stays
          flat. Turn the halo down and watch the model fall away from the data.
        </p>
        <div class="df-controls">
          <df-slider
            label="Dark matter halo"
            [(value)]="halo"
            [min]="0"
            [max]="3"
            [step]="0.05"
            [format]="times"
          />
          <df-slider
            label="Visible mass (stars + gas)"
            [(value)]="visible"
            [min]="0.2"
            [max]="3"
            [step]="0.05"
            [format]="times"
          />
          <df-slider
            label="Read values at"
            [(value)]="R"
            [min]="1"
            [max]="model().rMax"
            [step]="0.1"
            [format]="kpc"
          />
          <label class="check"
            ><input
              type="checkbox"
              [checked]="mond()"
              (change)="mond.set(!mond())"
            />
            Compare with MOND (modified gravity, no dark matter)</label
          >
        </div>
        <div class="df-stats" style="margin-top:8px">
          <df-stat
            label="Orbital speed"
            [value]="fmt(at().total) + ' km/s'"
            [hint]="'visible matter alone: ' + fmt(at().visible) + ' km/s'"
          />
          <df-stat
            label="Dark share of mass inside"
            [value]="fmt(at().darkFraction * 100, 2) + ' %'"
          />
          <df-stat
            label="Total mass inside"
            [value]="fmt(mass(at().total)) + ' M☉'"
          />
          <df-stat
            label="Visible mass inside"
            [value]="fmt(mass(at().visible)) + ' M☉'"
          />
          @if (isMilkyWay() && R() >= 5 && R() <= 25) {
            <df-stat
              label="Measured (Gaia)"
              [value]="fmt(milkyWayEilers2019(R())) + ' km/s'"
              [hint]="
                'model is ' +
                fmt((at().total / milkyWayEilers2019(R()) - 1) * 100, 2) +
                ' % off'
              "
            />
          }
        </div>
      </div>
    </div>
  `,
  styles: `
    .check {
      display: flex;
      gap: 8px;
      align-items: center;
      font-size: 14px;
      color: var(--color-text-muted);
    }
    .check input {
      width: 18px;
      height: 18px;
      accent-color: var(--color-accent);
    }
  `,
})
export class DmRotation {
  protected readonly fmt = fmt;
  protected readonly milkyWayEilers2019 = milkyWayEilers2019;
  protected readonly times = (v: number) => `${fmt(v, 2)}×`;
  protected readonly kpc = (v: number) => `${fmt(v, 3)} kpc`;
  protected readonly presetOptions = GALAXY_PRESETS.map((g) => ({
    value: g.name,
    label: g.name.replace(/ \(.*\)/, ''),
  }));
  protected readonly presetName = signal(GALAXY_PRESETS[0].name);
  protected readonly halo = signal(1);
  protected readonly visible = signal(1);
  protected readonly R = signal(8.1);
  protected readonly mond = signal(false);

  protected readonly isMilkyWay = computed(
    () => this.presetName() === 'Milky Way',
  );
  protected readonly model = computed<GalaxyModel>(() => {
    const g = GALAXY_PRESETS.find((p) => p.name === this.presetName())!;
    const k = this.visible();
    return {
      ...g,
      bulge: g.bulge && { ...g.bulge, M: g.bulge.M * k },
      disk: { ...g.disk, M: g.disk.M * k },
      gas: g.gas && { ...g.gas, M: g.gas.M * k },
    };
  });
  private readonly curve = computed(() =>
    rotationCurve(this.model(), 160, this.halo()),
  );
  protected readonly at = computed(() => {
    const c = this.curve(),
      R = this.R();
    return c.reduce((a, b) => (Math.abs(b.r - R) < Math.abs(a.r - R) ? b : a));
  });
  protected readonly mass = (v: number) => (v * v * this.at().r) / G_GAL;
  protected readonly yMax = computed(
    () =>
      Math.max(
        ...this.curve().map((p) => Math.max(p.total, this.mond() ? p.mond : 0)),
        this.isMilkyWay() ? 260 : 0,
      ) * 1.1,
  );

  protected readonly series = computed<ChartSeries[]>(() => {
    const c = this.curve();
    const pts = (f: (p: (typeof c)[number]) => number) =>
      c.map((p) => [p.r, f(p)] as [number, number]);
    const s: ChartSeries[] = [];
    if (this.isMilkyWay()) {
      const band: Array<[number, number, number]> = [];
      for (let r = 5; r <= 25.01; r += 0.5) {
        const v = milkyWayEilers2019(r);
        band.push([r, v * 0.95, v * 1.05]);
      }
      s.push({
        name: 'Measured (Gaia, Eilers+2019)',
        color: '#ffffff',
        width: 1.5,
        points: band.map((b) => [b[0], (b[1] + b[2]) / 2]),
        band,
      });
    }
    s.push({
      name: 'Total (model)',
      color: '#7cc4ff',
      width: 3.5,
      points: pts((p) => p.total),
    });
    s.push({
      name: 'Visible matter only',
      color: '#ffb648',
      points: pts((p) => p.visible),
    });
    s.push({
      name: 'Dark matter halo',
      color: '#a78bfa',
      dashed: true,
      points: pts((p) => p.halo),
    });
    if (this.model().bulge)
      s.push({
        name: 'Bulge',
        color: '#ff8fab',
        width: 1.2,
        points: pts((p) => p.bulge),
      });
    s.push({
      name: 'Stellar disc',
      color: '#ff9e6b',
      width: 1.2,
      points: pts((p) => p.disk),
    });
    if (this.model().gas)
      s.push({
        name: 'Gas',
        color: '#4ade9b',
        width: 1.2,
        points: pts((p) => p.gas),
      });
    if (this.mond())
      s.push({
        name: 'MOND (visible only)',
        color: '#ff6b6b',
        dashed: true,
        points: pts((p) => p.mond),
      });
    return s;
  });
}
