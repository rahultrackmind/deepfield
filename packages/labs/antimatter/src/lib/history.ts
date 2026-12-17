import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BARYON_TO_PHOTON, POSITRONIUM } from '@deepfield/physics';
import { SourceNote, fmt, fmtDuration } from '@deepfield/ui';

@Component({
  selector: 'df-am-history',
  imports: [SourceNote],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="df-grid two">
      <div class="df-card">
        <h2>From an equation to a hospital scanner</h2>
        <ol class="tl">
          @for (e of timeline; track e.year) {
            <li>
              <b>{{ e.year }}</b><span>{{ e.text }}</span>
            </li>
          }
        </ol>
      </div>
      <div class="df-card">
        <h3>The biggest open question</h3>
        <p class="df-muted">
          The Big Bang should have made matter and antimatter in equal amounts,
          and they should have annihilated completely. Instead, for roughly
          every billion pairs, one extra matter particle survived — today there
          are about {{ fmt(1 / eta, 2) }} photons for every proton or neutron.
          Everything you see is made of those leftovers. Why the imbalance?
          Nobody knows yet.
        </p>
        <h3 style="margin-top:14px">Numbers to know</h3>
        <ul class="nums">
          <li>
            <b>1.022 MeV</b> minimum photon energy to make an electron–positron
            pair
          </li>
          <li>
            <b>511 keV</b> energy of each photon when an electron and positron
            annihilate at rest
          </li>
          <li>
            <b>{{ para }}</b> lifetime of para-positronium (electron + positron
            bound like an atom)
          </li>
          <li>
            <b>{{ ortho }}</b> lifetime of ortho-positronium
          </li>
          <li>
            <b>1,876 MeV</b> rest energy released when a proton meets an
            antiproton
          </li>
        </ul>
        <df-source
          href="https://home.cern/science/physics/antimatter"
          linkText="CERN – Antimatter"
          >Baryon-to-photon ratio η ≈ 6.1 × 10⁻¹⁰ (Planck 2018 with Big Bang
          nucleosynthesis).</df-source
        >
      </div>
    </div>
  `,
  styles: `
    .tl {
      list-style: none;
      padding: 0;
      margin: 0;
      display: grid;
      gap: 12px;
    }
    .tl li {
      display: grid;
      grid-template-columns: 3.6em 1fr;
      gap: 10px;
    }
    .tl b {
      color: var(--color-accent);
      font-variant-numeric: tabular-nums;
    }
    .tl span {
      color: var(--color-text-muted);
    }
    .nums {
      padding-left: 18px;
      margin: 0;
    }
    .nums li {
      margin-bottom: 6px;
      color: var(--color-text-muted);
    }
    .nums b {
      color: var(--color-text);
    }
  `,
})
export class AmHistory {
  protected readonly fmt = fmt;
  protected readonly eta = BARYON_TO_PHOTON;
  protected readonly para = fmtDuration(POSITRONIUM.paraLifetime);
  protected readonly ortho = fmtDuration(POSITRONIUM.orthoLifetime);
  protected readonly timeline = [
    {
      year: '1928',
      text: 'Paul Dirac combines quantum mechanics and relativity; his equation allows electrons with negative energy, later understood as antielectrons.',
    },
    {
      year: '1932',
      text: 'Carl Anderson sees a positively charged electron curling the “wrong” way in a cloud chamber photo of cosmic rays: the positron.',
    },
    {
      year: '1955',
      text: 'Owen Chamberlain and Emilio Segrè make antiprotons at Berkeley’s Bevatron.',
    },
    {
      year: '1995',
      text: 'CERN creates the first atoms of antihydrogen — nine of them, moving close to the speed of light.',
    },
    {
      year: '2010',
      text: 'CERN’s ALPHA experiment traps antihydrogen atoms in a magnetic bottle for the first time.',
    },
    {
      year: '2023',
      text: 'ALPHA-g shows that antihydrogen falls down under gravity like normal matter, not up (Nature, 2023).',
    },
    {
      year: 'Today',
      text: 'PET scans in hospitals inject a tracer that emits positrons; the scanner maps where the 511 keV photon pairs come from.',
    },
  ];
}
