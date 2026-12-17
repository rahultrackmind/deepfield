import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Starfield } from '@deepfield/ui';
import { NAV } from './nav';

/** Planet and moon counts: NASA Planetary Fact Sheet (nssdc.gsfc.nasa.gov/planetary/factsheet). */
const FACTS = [
  { value: '8', label: 'planets, plus dwarf planet Pluto' },
  { value: '416', label: 'known moons of the eight planets' },
  { value: '20,000', label: 'real stars within 400 light-years' },
  { value: '6', label: 'real missions to replay' },
];

@Component({
  selector: 'df-home',
  imports: [RouterLink, Starfield],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="hero">
      <df-starfield />
      <div class="hero-inner">
        <p class="kicker"><i aria-hidden="true"></i>Space science lab</p>
        <h1>
          Fly anywhere in the Universe. Change the physics. See what happens.
        </h1>
        <p class="lede">
          A real-scale explorer and hands-on experiments built on data from
          NASA, ESA, ISRO and the Gaia mission. Every number shows where it came
          from.
        </p>
        <div class="df-btns">
          <a routerLink="/explore" class="df-btn primary">Start exploring</a>
          <a routerLink="/gravity" class="df-btn">Try an experiment</a>
        </div>
        <ul class="facts">
          @for (f of facts; track f.label) {
            <li>
              <b>{{ f.value }}</b
              ><span>{{ f.label }}</span>
            </li>
          }
        </ul>
      </div>
    </section>
    <div class="df-page body">
      <h2 class="df-section-title">Labs</h2>
      <div class="cards">
        @for (n of nav; track n.path) {
          <a class="card" [routerLink]="n.path">
            <span class="icon"
              ><svg viewBox="0 0 24 24" aria-hidden="true">
                <path [attr.d]="n.icon" /></svg
            ></span>
            <h3>{{ n.label }}</h3>
            <p>{{ n.blurb }}</p>
            <span class="go" aria-hidden="true">Open →</span>
          </a>
        }
      </div>
      <h2 class="df-section-title">How to use it like a scientist</h2>
      <ol class="how">
        <li>
          <b>Start from something real.</b> The Milky Way's measured rotation, a
          real mission, a real planet.
        </li>
        <li>
          <b>Change one thing at a time.</b> A mass, a distance, whether dark
          matter exists — and watch what responds.
        </li>
        <li>
          <b>Check the numbers.</b> Every figure names its source and says what
          is simplified.
        </li>
      </ol>
      <footer class="foot">
        <span>Data: NASA/NSSDCA, JPL, ESA Gaia, ISRO, HYG, Natural Earth.</span>
        <a routerLink="/design">Design system</a>
      </footer>
    </div>
  `,
  styles: `
    .hero {
      position: relative;
      min-height: min(86vh, 760px);
      display: grid;
      align-items: end;
      overflow: hidden;
      border-bottom: 1px solid var(--color-border);
      background: radial-gradient(
        120% 90% at 85% 10%,
        #10203a 0%,
        var(--color-bg) 60%
      );
    }
    .hero-inner {
      position: relative;
      max-width: 1180px;
      width: 100%;
      margin: 0 auto;
      padding: var(--space-8) var(--space-4) var(--space-7);
    }
    @media (min-width: 900px) {
      .hero-inner {
        padding: var(--space-8) var(--space-6) var(--space-8);
      }
    }
    .kicker {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      margin: 0 0 var(--space-3);
      font: var(--text-small);
      font-weight: 600;
      color: var(--color-accent);
    }
    .kicker i {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--color-highlight);
      box-shadow: 0 0 14px var(--color-highlight);
    }
    h1 {
      font: var(--text-display);
      margin: 0 0 var(--space-4);
      max-width: 17ch;
    }
    .lede {
      color: var(--color-text-muted);
      max-width: 56ch;
      font-size: 1.125rem;
      margin-bottom: var(--space-5);
    }
    .facts {
      list-style: none;
      padding: 0;
      margin: var(--space-7) 0 0;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--space-4);
      max-width: 760px;
    }
    @media (min-width: 640px) {
      .facts {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }
    }
    .facts li {
      border-top: 1px solid var(--color-border-strong);
      padding-top: var(--space-3);
    }
    .facts b {
      display: block;
      font: var(--text-value-lg);
      color: var(--color-text);
    }
    .facts span {
      font: var(--text-caption);
      font-weight: 400;
      color: var(--color-text-muted);
    }
    .body {
      padding-top: var(--space-2);
    }
    .cards {
      display: grid;
      gap: var(--space-3);
      grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
    }
    .card {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      padding: var(--space-5);
      color: inherit;
      text-decoration: none;
      background: linear-gradient(
        180deg,
        var(--color-surface-2),
        var(--color-surface-1)
      );
      border: 1px solid var(--color-border);
      border-radius: var(--radius-lg);
      transition:
        transform var(--duration-base) var(--ease-out),
        border-color var(--duration-base) var(--ease-out),
        box-shadow var(--duration-base) var(--ease-out);
    }
    .card:hover {
      transform: translateY(-2px);
      border-color: var(--color-accent);
      box-shadow: var(--glow-accent);
      color: inherit;
    }
    .card h3 {
      margin: var(--space-2) 0 0;
    }
    .card p {
      color: var(--color-text-muted);
      font: var(--text-small);
      margin: 0;
      flex: 1;
    }
    .icon {
      width: 44px;
      height: 44px;
      display: grid;
      place-items: center;
      border-radius: var(--radius-md);
      background: var(--color-accent-soft);
    }
    .icon svg {
      width: 24px;
      height: 24px;
      fill: none;
      stroke: var(--color-accent);
      stroke-width: 1.7;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .go {
      font: var(--text-small);
      font-weight: 600;
      color: var(--color-accent);
      margin-top: var(--space-2);
    }
    .how {
      padding-left: var(--space-5);
      max-width: 68ch;
      color: var(--color-text-muted);
    }
    .how li {
      margin-bottom: var(--space-3);
    }
    .how b {
      color: var(--color-text);
      font-weight: 600;
    }
    .foot {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: var(--space-3);
      margin-top: var(--space-7);
      padding-top: var(--space-4);
      border-top: 1px solid var(--color-border);
      font: var(--text-caption);
      font-weight: 400;
      color: var(--color-text-subtle);
    }
  `,
})
export class Home {
  protected readonly nav = NAV;
  protected readonly facts = FACTS;
}
