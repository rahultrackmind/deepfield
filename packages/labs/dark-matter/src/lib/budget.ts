import { ChangeDetectionStrategy, Component } from '@angular/core';
import { COSMIC_BUDGET } from '@deepfield/physics';
import { SourceNote } from '@deepfield/ui';

interface Slice {
  name: string;
  value: number;
  color: string;
  note: string;
}

@Component({
  selector: 'df-dm-budget',
  imports: [SourceNote],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="df-grid two">
      <div class="df-card">
        <h2>What the Universe is made of</h2>
        <svg
          viewBox="-110 -110 220 220"
          class="donut"
          role="img"
          aria-label="Energy budget of the Universe"
        >
          @for (s of arcs; track s.name) {
            <path [attr.d]="s.d" [attr.fill]="s.color" />
          }
          <text y="-4" text-anchor="middle" class="big">95%</text>
          <text y="16" text-anchor="middle" class="small">unknown</text>
        </svg>
        <ul class="legend">
          @for (s of slices; track s.name) {
            <li>
              <i [style.background]="s.color"></i
              ><b>{{ (s.value * 100).toFixed(1) }}%</b> {{ s.name }}
              <span class="df-muted">— {{ s.note }}</span>
            </li>
          }
        </ul>
        <df-source
          href="https://doi.org/10.1051/0004-6361/201833910"
          linkText="Planck 2018 results VI"
          >Planck 2018 cosmological parameters
          (TT,TE,EE+lowE+lensing).</df-source
        >
      </div>
      <div class="df-card">
        <h3>Evidence that dark matter exists</h3>
        <ul class="list">
          <li>
            <b>Galaxy rotation.</b> Outer stars and gas orbit too fast for the
            visible mass (Rubin & Ford 1970s; try the rotation curve).
          </li>
          <li>
            <b>Galaxy clusters.</b> Galaxies in clusters move too fast to stay
            bound (Zwicky 1933), and the hot gas is too hot.
          </li>
          <li>
            <b>Lensing.</b> Clusters bend background light far more than their
            visible mass can.
          </li>
          <li>
            <b>The Bullet Cluster.</b> After two clusters collided, the lensing
            mass sits apart from the hot gas that holds most of the normal
            matter (Clowe et al. 2006).
          </li>
          <li>
            <b>The cosmic microwave background.</b> The pattern of its hot and
            cold spots needs about five times more dark than normal matter.
          </li>
        </ul>
        <h3 style="margin-top:14px">What could it be?</h3>
        <ul class="list">
          <li>
            <b>WIMPs</b> — heavy particles that barely interact. Underground
            detectors (LZ, XENONnT, PandaX) have not found them yet, ruling out
            much of the simplest range.
          </li>
          <li>
            <b>Axions</b> — very light particles, searched for with experiments
            like ADMX.
          </li>
          <li>
            <b>Primordial black holes</b> — formed in the early Universe;
            microlensing surveys limit how much they can contribute.
          </li>
          <li>
            <b>Modified gravity</b> (e.g. MOND) — no new matter, different
            gravity; fits many galaxies but struggles with clusters and the CMB.
          </li>
        </ul>
      </div>
    </div>
  `,
  styles: `
    .donut {
      width: min(100%, 300px);
      display: block;
      margin: 8px auto 12px;
    }
    .big {
      fill: var(--color-text);
      font-size: 26px;
      font-weight: 700;
    }
    .small {
      fill: var(--color-text-muted);
      font-size: 12px;
    }
    .legend {
      list-style: none;
      padding: 0;
      margin: 0;
      display: grid;
      gap: 8px;
      font-size: 14px;
    }
    .legend i {
      display: inline-block;
      width: 10px;
      height: 10px;
      border-radius: 3px;
      margin-right: 6px;
    }
    .list {
      padding-left: 18px;
      margin: 0;
    }
    .list li {
      margin-bottom: 8px;
      color: var(--color-text-muted);
    }
    .list b {
      color: var(--color-text);
    }
  `,
})
export class DmBudget {
  protected readonly slices: Slice[] = [
    {
      name: 'Dark energy',
      value: COSMIC_BUDGET.darkEnergy,
      color: '#3d4b6b',
      note: 'drives the accelerating expansion',
    },
    {
      name: 'Dark matter',
      value: COSMIC_BUDGET.darkMatter,
      color: '#a78bfa',
      note: 'has gravity, gives off no light',
    },
    {
      name: 'Ordinary matter',
      value: COSMIC_BUDGET.ordinaryMatter,
      color: '#ffb648',
      note: 'every star, planet and person',
    },
  ];
  protected readonly arcs = (() => {
    let a0 = -Math.PI / 2;
    return this.slices.map((s) => {
      const a1 = a0 + s.value * Math.PI * 2,
        R = 100,
        r = 64,
        large = a1 - a0 > Math.PI ? 1 : 0;
      const p = (rad: number, a: number) =>
        `${(rad * Math.cos(a)).toFixed(2)} ${(rad * Math.sin(a)).toFixed(2)}`;
      const d = `M${p(R, a0)}A${R} ${R} 0 ${large} 1 ${p(R, a1)}L${p(r, a1)}A${r} ${r} 0 ${large} 0 ${p(r, a0)}Z`;
      a0 = a1;
      return { name: s.name, color: s.color, d };
    });
  })();
}
