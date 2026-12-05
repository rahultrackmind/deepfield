import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from '@angular/core';
import {
  MASS_ENERGY_EFFICIENCY,
  annihilationEnergy,
  kilotons,
} from '@deepfield/physics';
import {
  Slider,
  SourceNote,
  Stat,
  fmt,
  fmtDuration,
  fmtEnergy,
} from '@deepfield/ui';

const HIROSHIMA_KT = 15;

@Component({
  selector: 'df-am-energy',
  imports: [Slider, Stat, SourceNote],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="df-grid two">
      <div class="df-card">
        <h2>Annihilate it</h2>
        <p class="df-muted">
          When antimatter meets matter, both vanish and all of their mass
          becomes energy: E = mc², twice — once for the antimatter and once for
          the matter it destroys.
        </p>
        <df-slider
          label="Antimatter"
          [(value)]="kg"
          [min]="1e-15"
          [max]="1"
          [log]="true"
          [format]="massLabel"
        />
        <div class="df-stats three" style="margin-top:8px">
          <df-stat label="Energy released" [value]="fmtEnergy(energy())" />
          <df-stat label="TNT equivalent" [value]="tnt()" />
          <df-stat
            label="Hiroshima bombs"
            [value]="fmt(kilotons(energy()) / hiroshima, 3)"
            hint="15 kt each"
          />
          <df-stat
            label="Runs a 100 W bulb for"
            [value]="fmtDuration(energy() / 100)"
          />
          <df-stat label="Boils water (from 20 °C)" [value]="litres()" />
          <df-stat
            label="Same energy from petrol"
            [value]="petrol()"
            hint="≈ 46 MJ per kg"
          />
        </div>
      </div>
      <div class="df-card">
        <h3>How much of the fuel’s mass becomes energy</h3>
        <div class="bars">
          @for (b of bars; track b.name) {
            <div class="bar">
              <span class="n">{{ b.name }}</span
              ><span class="track"
                ><i
                  [style.width.%]="b.w"
                  [style.background]="b.color"
                ></i></span
              ><span class="v">{{ b.label }}</span>
            </div>
          }
        </div>
        <df-source
          >Log scale. Chemical: TNT. Fission: uranium-235. Fusion:
          deuterium–tritium. In proton–antiproton annihilation roughly half the
          energy leaves as neutrinos, which pass through everything, so a real
          engine could not use all of it.</df-source
        >
        <p class="df-callout" style="margin-top:12px">
          Reality check: CERN estimates that all the antimatter it has ever made
          would light a single bulb for only a few minutes. Making antimatter
          uses vastly more energy than it gives back, so it is a research tool,
          not a fuel.
        </p>
      </div>
    </div>
  `,
  styles: `
    .bars {
      display: grid;
      gap: 10px;
      margin-top: 6px;
    }
    .bar {
      display: grid;
      grid-template-columns: 6.5em 1fr 6.5em;
      gap: 8px;
      align-items: center;
      font-size: 13px;
    }
    .track {
      height: 10px;
      background: rgba(255, 255, 255, 0.05);
      border-radius: 5px;
      overflow: hidden;
    }
    .track i {
      display: block;
      height: 100%;
    }
    .v {
      text-align: right;
      color: var(--df-muted);
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class AmEnergy {
  protected readonly fmt = fmt;
  protected readonly fmtEnergy = fmtEnergy;
  protected readonly fmtDuration = fmtDuration;
  protected readonly kilotons = kilotons;
  protected readonly hiroshima = HIROSHIMA_KT;
  protected readonly kg = signal(1e-3);
  protected readonly energy = computed(() => annihilationEnergy(this.kg()));
  protected readonly massLabel = (v: number) =>
    v >= 1e-3
      ? `${fmt(v * 1e3, 3)} g`
      : v >= 1e-6
        ? `${fmt(v * 1e6, 3)} mg`
        : v >= 1e-9
          ? `${fmt(v * 1e9, 3)} μg`
          : v >= 1e-12
            ? `${fmt(v * 1e12, 3)} ng`
            : `${fmt(v * 1e15, 3)} pg`;
  protected readonly tnt = computed(() => {
    const kt = kilotons(this.energy());
    return kt >= 1000
      ? `${fmt(kt / 1000, 3)} megatons`
      : kt >= 1
        ? `${fmt(kt, 3)} kilotons`
        : kt * 1e6 >= 1
          ? `${fmt(kt * 1e6, 3)} kg`
          : `${fmt(kt * 1e9, 3)} g`;
  });
  protected readonly litres = computed(() => {
    const l = this.energy() / (4186 * 80);
    return l >= 1e6
      ? `${fmt(l / 1e6, 3)} million litres`
      : `${fmt(l, 3)} litres`;
  });
  protected readonly petrol = computed(() => {
    const kg = this.energy() / 46e6;
    return kg >= 1000 ? `${fmt(kg / 1000, 3)} tonnes` : `${fmt(kg, 3)} kg`;
  });
  protected readonly bars = (() => {
    const e = MASS_ENERGY_EFFICIENCY,
      lo = -11,
      hi = 0;
    const row = (name: string, v: number, color: string) => ({
      name,
      color,
      w: ((Math.log10(v) - lo) / (hi - lo)) * 100,
      label: v >= 0.01 ? `${fmt(v * 100, 3)} %` : `${fmt(v * 100, 2)} %`,
    });
    return [
      row('Chemical', e.chemical, '#9aa6bd'),
      row('Fission', e.fission, '#7be0a6'),
      row('Fusion', e.fusion, '#ffd27a'),
      row('Annihilation', e.annihilation, '#ff7a7a'),
    ];
  })();
}
