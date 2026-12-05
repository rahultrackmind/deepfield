import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NAV } from './nav';

@Component({
  selector: 'df-home',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="df-page">
      <section class="hero">
        <p class="eyebrow">Space science lab</p>
        <h1>Go anywhere. Change the physics. See what happens.</h1>
        <p class="lede">
          Deepfield pairs a real-scale Universe with hands-on experiments. Every
          number comes from a formula you can read in the code, and every
          dataset says where it came from.
        </p>
        <a routerLink="/explore" class="df-btn primary">Start exploring</a>
      </section>
      <div class="cards">
        @for (n of nav; track n.path) {
          <a class="df-card card" [routerLink]="n.path">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path [attr.d]="n.icon" />
            </svg>
            <h2>{{ n.label }}</h2>
            <p class="df-muted">{{ n.blurb }}</p>
          </a>
        }
      </div>
      <h2 class="df-section-title">How to use it as a scientist</h2>
      <ol class="how df-muted">
        <li>
          Pick a lab and start from a real case: the Milky Way's measured
          rotation, a real mission, a real planet.
        </li>
        <li>
          Change one thing at a time — a mass, a distance, whether dark matter
          exists — and watch what responds.
        </li>
        <li>
          Check the numbers against the source notes under each figure. The
          models are simplified on purpose and say so.
        </li>
      </ol>
    </div>
  `,
  styles: `
    .hero {
      padding: 28px 0 22px;
    }
    .eyebrow {
      color: var(--df-accent);
      font-size: 12px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      font-weight: 600;
      margin: 0 0 6px;
    }
    h1 {
      font-size: clamp(30px, 7vw, 52px);
      line-height: 1.05;
      margin: 0 0 12px;
      max-width: 18ch;
    }
    .lede {
      color: var(--df-muted);
      max-width: 60ch;
      margin-bottom: 18px;
    }
    .hero .df-btn {
      display: inline-block;
      text-decoration: none;
    }
    .cards {
      display: grid;
      gap: 12px;
      grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
    }
    .card {
      color: inherit;
      text-decoration: none;
      display: block;
      margin: 0 !important;
      transition: border-color 0.15s;
    }
    .card:hover {
      border-color: var(--df-accent);
    }
    .card svg {
      width: 28px;
      height: 28px;
      fill: none;
      stroke: var(--df-accent);
      stroke-width: 1.6;
      stroke-linecap: round;
      stroke-linejoin: round;
      margin-bottom: 8px;
    }
    .how {
      padding-left: 20px;
      max-width: 70ch;
    }
    .how li {
      margin-bottom: 8px;
    }
  `,
})
export class Home {
  protected readonly nav = NAV;
}
