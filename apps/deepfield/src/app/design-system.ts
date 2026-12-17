import {
  ChangeDetectionStrategy,
  Component,
  afterNextRender,
  signal,
} from '@angular/core';
import {
  ChartSeries,
  LabHeader,
  LineChart,
  Segmented,
  Slider,
  SourceNote,
  Stat,
} from '@deepfield/ui';

const COLOURS = [
  [
    'Surfaces',
    [
      '--color-bg',
      '--color-surface-1',
      '--color-surface-2',
      '--color-surface-3',
      '--color-border',
      '--color-border-strong',
    ],
  ],
  ['Text', ['--color-text', '--color-text-muted', '--color-text-subtle']],
  [
    'Meaning',
    [
      '--color-accent',
      '--color-highlight',
      '--color-dark-matter',
      '--color-positive',
      '--color-negative',
    ],
  ],
  [
    'Data series',
    [
      '--color-data-1',
      '--color-data-2',
      '--color-data-3',
      '--color-data-4',
      '--color-data-5',
      '--color-data-6',
    ],
  ],
] as const;
const TYPE = [
  ['--text-display', 'Display', 'Fly anywhere in the Universe'],
  ['--text-h1', 'Heading 1', 'The mass we cannot see'],
  ['--text-h2', 'Heading 2', 'Rotation curves'],
  ['--text-h3', 'Heading 3', 'Evidence that dark matter exists'],
  [
    '--text-body',
    'Body',
    'Outer stars orbit as fast as inner ones, so something unseen must be pulling on them.',
  ],
  [
    '--text-small',
    'Small',
    'Drag to throw a planet; the drag sets its speed and direction.',
  ],
  ['--text-caption', 'Caption', 'Source: NASA Planetary Fact Sheet'],
  ['--text-value', 'Value', '11.19 km/s'],
  ['--text-value-lg', 'Value large', '1.98847 × 10³⁰ kg'],
] as const;
const SPACE = [
  '--space-1',
  '--space-2',
  '--space-3',
  '--space-4',
  '--space-5',
  '--space-6',
  '--space-7',
  '--space-8',
];
const RADII = [
  '--radius-sm',
  '--radius-md',
  '--radius-lg',
  '--radius-xl',
  '--radius-pill',
];

/** Living style guide: every token and shared component, rendered from the real CSS. */
@Component({
  selector: 'df-design-system',
  imports: [LabHeader, Segmented, Slider, Stat, LineChart, SourceNote],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="df-page">
      <df-lab-header eyebrow="Design system" title="Deepfield design system">
        Tokens and components shared by the app and the 3D explorer. Values
        below are read live from <code>design/tokens.css</code>.
      </df-lab-header>

      <h2 class="df-section-title">Principles</h2>
      <div class="principles">
        <div class="df-card">
          <h3>The Universe is the picture</h3>
          <p class="df-muted">
            Interfaces are dark, quiet glass so space and data stay in front.
          </p>
        </div>
        <div class="df-card">
          <h3>Friendly, then precise</h3>
          <p class="df-muted">
            Plain words first, the exact model and source in small print beside
            it.
          </p>
        </div>
        <div class="df-card">
          <h3>Numbers are instruments</h3>
          <p class="df-muted">
            Measured values use the mono face so digits align and read like a
            readout.
          </p>
        </div>
      </div>

      <h2 class="df-section-title">Colour</h2>
      @for (g of colours; track g[0]) {
        <h3>{{ g[0] }}</h3>
        <div class="swatches">
          @for (t of g[1]; track t) {
            <div class="sw">
              <i [style.background]="'var(' + t + ')'"></i><code>{{ t }}</code
              ><span>{{ value(t) }}</span>
            </div>
          }
        </div>
      }

      <h2 class="df-section-title">Type</h2>
      <p class="df-muted">
        Sora for display and headings · Inter for interface and reading ·
        JetBrains Mono for measured values. All self-hosted, OFL licensed.
      </p>
      <div class="df-card type">
        @for (t of type; track t[0]) {
          <div class="trow">
            <code>{{ t[0] }}</code
            ><span [style.font]="'var(' + t[0] + ')'">{{ t[2] }}</span>
          </div>
        }
      </div>

      <h2 class="df-section-title">Space, shape and depth</h2>
      <div class="df-grid two">
        <div class="df-card">
          <h3>Spacing · 4 px grid</h3>
          @for (s of space; track s) {
            <div class="bar">
              <code>{{ s }}</code
              ><i [style.width]="'var(' + s + ')'"></i
              ><span>{{ value(s) }}</span>
            </div>
          }
        </div>
        <div class="df-card">
          <h3>Radius</h3>
          <div class="radii">
            @for (r of radii; track r) {
              <div [style.border-radius]="'var(' + r + ')'">
                <code>{{ r.replace('--radius-', '') }}</code>
              </div>
            }
          </div>
          <h3 style="margin-top: var(--space-5)">Elevation</h3>
          <div class="radii">
            <div style="box-shadow: var(--shadow-1)"><code>shadow-1</code></div>
            <div style="box-shadow: var(--shadow-2)"><code>shadow-2</code></div>
            <div style="box-shadow: var(--glow-accent)"><code>glow</code></div>
          </div>
        </div>
      </div>

      <h2 class="df-section-title">Components</h2>
      <div class="df-grid two">
        <div class="df-card">
          <div class="df-btns">
            <button class="df-btn primary" type="button">Primary</button
            ><button class="df-btn" type="button">Secondary</button>
          </div>
          <div style="margin-top: var(--space-4)">
            <df-segmented
              [options]="seg"
              [(value)]="segValue"
              ariaLabel="Example"
            />
          </div>
          <div class="df-controls">
            <df-slider
              label="Slider"
              [(value)]="slider"
              [min]="0"
              [max]="100"
              [step]="1"
            />
          </div>
          <div class="df-stats" style="margin-top: var(--space-3)">
            <df-stat
              label="Stat"
              value="9.81 m/s²"
              hint="With a hint"
            /><df-stat label="Another" value="42 %" />
          </div>
          <p class="df-callout" style="margin-top: var(--space-3)">
            Callout: what to notice, or a caveat that matters.
          </p>
          <df-source
            href="https://nssdc.gsfc.nasa.gov/planetary/factsheet/"
            linkText="NASA fact sheet"
            >Source note: where numbers come from and what is
            modelled.</df-source
          >
        </div>
        <div class="df-card">
          <df-line-chart
            [series]="chart"
            xLabel="x"
            yLabel="y"
            ariaLabel="Example chart"
          />
        </div>
      </div>

      <h2 class="df-section-title">Motion</h2>
      <p class="df-muted">
        Fast 120 ms for hover and press, base 200 ms for state changes, slow 360
        ms for page and panel entrances, all on <code>--ease-out</code>.
        Durations drop to zero when the viewer prefers reduced motion.
      </p>
    </div>
  `,
  styles: `
    code {
      font: 500 0.75rem/1.3 var(--font-mono);
      color: var(--color-text-muted);
    }
    .principles {
      display: grid;
      gap: var(--space-3);
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    }
    .principles .df-card {
      margin: 0 !important;
    }
    .swatches {
      display: grid;
      gap: var(--space-3);
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      margin-bottom: var(--space-5);
    }
    .sw {
      display: grid;
      gap: var(--space-1);
    }
    .sw i {
      height: 56px;
      border-radius: var(--radius-md);
      border: 1px solid var(--color-border-strong);
    }
    .sw span {
      font: var(--text-caption);
      color: var(--color-text-subtle);
      font-weight: 400;
      overflow-wrap: anywhere;
    }
    .type {
      display: grid;
      gap: var(--space-4);
    }
    .trow {
      display: grid;
      gap: var(--space-1);
      padding-bottom: var(--space-3);
      border-bottom: 1px solid var(--color-border);
    }
    .bar {
      display: grid;
      grid-template-columns: 7em auto 1fr;
      gap: var(--space-3);
      align-items: center;
      margin: var(--space-2) 0;
    }
    .bar i {
      height: 12px;
      background: var(--color-accent);
      border-radius: 3px;
    }
    .bar span {
      font: var(--text-caption);
      color: var(--color-text-subtle);
    }
    .radii {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3);
    }
    .radii div {
      width: 84px;
      height: 64px;
      display: grid;
      place-items: end start;
      padding: var(--space-2);
      background: var(--color-surface-2);
      border: 1px solid var(--color-border);
    }
  `,
})
export class DesignSystem {
  protected readonly colours = COLOURS;
  protected readonly type = TYPE;
  protected readonly space = SPACE;
  protected readonly radii = RADII;
  protected readonly seg = [
    { value: 'a', label: 'Option A' },
    { value: 'b', label: 'Option B' },
    { value: 'c', label: 'Option C' },
  ];
  protected readonly segValue = signal('a');
  protected readonly slider = signal(40);
  protected readonly chart: ChartSeries[] = Array.from(
    { length: 4 },
    (_, k) => ({
      name: `Series ${k + 1}`,
      color: ['#7cc4ff', '#ffb648', '#a78bfa', '#4ade9b'][k],
      dashed: k === 2,
      points: Array.from(
        { length: 30 },
        (_, i) =>
          [i, 40 + 30 * Math.sin(i / 5 + k) + k * 12] as [number, number],
      ),
    }),
  );
  private readonly styles = signal<CSSStyleDeclaration | null>(null);

  constructor() {
    afterNextRender(() =>
      this.styles.set(getComputedStyle(document.documentElement)),
    );
  }

  protected value(token: string): string {
    return this.styles()?.getPropertyValue(token).trim() ?? '';
  }
}
