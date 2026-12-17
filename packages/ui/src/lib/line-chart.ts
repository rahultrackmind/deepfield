import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';

export interface ChartSeries {
  name: string;
  color: string;
  points: Array<[number, number]>;
  dashed?: boolean;
  width?: number;
  /** draw as dots instead of a line */
  dots?: boolean;
  /** shaded band: [x, yLow, yHigh] */
  band?: Array<[number, number, number]>;
}

function niceStep(range: number, target: number): number {
  const raw = range / target;
  const p = 10 ** Math.floor(Math.log10(raw));
  const m = raw / p;
  return (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p;
}

/** Responsive SVG line chart for small scientific plots. */
@Component({
  selector: 'df-line-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      [attr.viewBox]="'0 0 ' + W + ' ' + H"
      role="img"
      [attr.aria-label]="ariaLabel()"
    >
      @for (t of yTicks(); track t.v) {
        <line
          [attr.x1]="L"
          [attr.x2]="W - R"
          [attr.y1]="t.y"
          [attr.y2]="t.y"
          class="grid"
        />
        <text
          [attr.x]="L - 8"
          [attr.y]="t.y + 4"
          text-anchor="end"
          class="tick"
        >
          {{ t.label }}
        </text>
      }
      @for (t of xTicks(); track t.v) {
        <line
          [attr.x1]="t.x"
          [attr.x2]="t.x"
          [attr.y1]="T"
          [attr.y2]="H - B"
          class="grid"
        />
        <text
          [attr.x]="t.x"
          [attr.y]="H - B + 18"
          text-anchor="middle"
          class="tick"
        >
          {{ t.label }}
        </text>
      }
      @for (s of paths(); track s.name) {
        @if (s.band) {
          <path [attr.d]="s.band" [attr.fill]="s.color" opacity="0.16" />
        }
        @if (s.dots) {
          @for (p of s.pts; track $index) {
            <circle
              [attr.cx]="p[0]"
              [attr.cy]="p[1]"
              r="3.5"
              [attr.fill]="s.color"
            />
          }
        } @else if (s.d) {
          <path
            [attr.d]="s.d"
            fill="none"
            [attr.stroke]="s.color"
            [attr.stroke-width]="s.width"
            [attr.stroke-dasharray]="s.dashed ? '7 6' : null"
            stroke-linejoin="round"
            stroke-linecap="round"
          />
        }
      }
      <text
        [attr.x]="(L + W - R) / 2"
        [attr.y]="H - 6"
        text-anchor="middle"
        class="axis"
      >
        {{ xLabel() }}
      </text>
      <text
        [attr.x]="14"
        [attr.y]="(T + H - B) / 2"
        text-anchor="middle"
        class="axis"
        [attr.transform]="'rotate(-90 14 ' + (T + H - B) / 2 + ')'"
      >
        {{ yLabel() }}
      </text>
    </svg>
    <ul class="legend">
      @for (s of series(); track s.name) {
        <li>
          <i [style.background]="s.color" [class.dash]="s.dashed"></i
          >{{ s.name }}
        </li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: block;
    }
    svg {
      width: 100%;
      height: auto;
      display: block;
    }
    .grid {
      stroke: var(--color-border);
      stroke-width: 1;
    }
    .tick {
      fill: var(--color-text-subtle);
      font: 400 12px var(--font-mono);
    }
    .axis {
      fill: var(--color-text-muted);
      font: 500 13px var(--font-ui);
    }
    .legend {
      list-style: none;
      padding: 0;
      margin: 8px 0 0;
      display: flex;
      flex-wrap: wrap;
      gap: 6px 14px;
      font-size: 12px;
      color: var(--color-text-muted);
    }
    .legend i {
      display: inline-block;
      width: 16px;
      height: 3px;
      border-radius: 2px;
      margin-right: 6px;
      vertical-align: middle;
    }
    .legend i.dash {
      background-image: linear-gradient(
        90deg,
        transparent 50%,
        var(--color-bg) 50%
      ) !important;
      background-size: 6px 3px;
    }
  `,
})
export class LineChart {
  readonly series = input.required<ChartSeries[]>();
  readonly xLabel = input('');
  readonly yLabel = input('');
  readonly xMax = input<number>();
  readonly yMax = input<number>();
  readonly xMin = input(0);
  readonly yMin = input(0);
  readonly ariaLabel = input('Chart');

  protected readonly W = 600;
  protected readonly H = 360;
  protected readonly L = 58;
  protected readonly R = 14;
  protected readonly T = 12;
  protected readonly B = 40;

  private readonly xr = computed(() => {
    const max =
      this.xMax() ??
      Math.max(
        1e-9,
        ...this.series().flatMap((s) => s.points.map((p) => p[0])),
      );
    return [this.xMin(), max] as const;
  });
  private readonly yr = computed(() => {
    const max =
      this.yMax() ??
      Math.max(
        1e-9,
        ...this.series().flatMap((s) => [
          ...s.points.map((p) => p[1]),
          ...(s.band ?? []).map((b) => b[2]),
        ]),
      ) * 1.08;
    return [this.yMin(), max] as const;
  });
  private sx = (x: number) => {
    const [a, b] = this.xr();
    return this.L + ((x - a) / (b - a)) * (this.W - this.L - this.R);
  };
  private sy = (y: number) => {
    const [a, b] = this.yr();
    return this.H - this.B - ((y - a) / (b - a)) * (this.H - this.T - this.B);
  };

  protected readonly xTicks = computed(() =>
    this.ticks(this.xr(), 6).map((v) => ({
      v,
      x: this.sx(v),
      label: this.lab(v),
    })),
  );
  protected readonly yTicks = computed(() =>
    this.ticks(this.yr(), 5).map((v) => ({
      v,
      y: this.sy(v),
      label: this.lab(v),
    })),
  );

  protected readonly paths = computed(() => {
    const [x0, x1] = this.xr(),
      [y0, y1] = this.yr();
    const clip = (p: [number, number]) =>
      p[0] >= x0 && p[0] <= x1 && p[1] >= y0 - (y1 - y0) && p[1] <= y1 * 1.6;
    return this.series().map((s) => {
      const pts = s.points
        .filter(clip)
        .map(
          (p) =>
            [this.sx(p[0]), this.sy(Math.min(p[1], y1))] as [number, number],
        );
      const d =
        pts.length > 1
          ? 'M' +
            pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L')
          : '';
      let band: string | null = null;
      if (s.band?.length) {
        const up = s.band.map(
          (b) =>
            `${this.sx(b[0]).toFixed(1)} ${this.sy(Math.min(b[2], y1)).toFixed(1)}`,
        );
        const dn = [...s.band]
          .reverse()
          .map(
            (b) => `${this.sx(b[0]).toFixed(1)} ${this.sy(b[1]).toFixed(1)}`,
          );
        band = 'M' + up.join('L') + 'L' + dn.join('L') + 'Z';
      }
      return {
        name: s.name,
        color: s.color,
        dashed: !!s.dashed,
        width: s.width ?? 2.5,
        dots: !!s.dots,
        pts,
        d,
        band,
      };
    });
  });

  private ticks([a, b]: readonly [number, number], n: number): number[] {
    const st = niceStep(b - a, n),
      out: number[] = [];
    for (let v = Math.ceil(a / st) * st; v <= b + 1e-9; v += st)
      out.push(+v.toPrecision(10));
    return out;
  }
  private lab(v: number): string {
    const a = Math.abs(v);
    return a >= 1e5 || (a > 0 && a < 1e-3)
      ? v.toExponential(0)
      : String(+v.toPrecision(4));
  }
}
