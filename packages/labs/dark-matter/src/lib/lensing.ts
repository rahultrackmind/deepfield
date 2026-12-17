import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  signal,
  viewChild,
} from '@angular/core';
import {
  M_SUN,
  PARSEC,
  einsteinRadius,
  pointLensImages,
} from '@deepfield/physics';
import {
  Segmented,
  Slider,
  SourceNote,
  Stat,
  fitCanvas,
  fmt,
} from '@deepfield/ui';

type LensModel = 'point' | 'sis';
const RAD_TO_ARCSEC = (180 / Math.PI) * 3600;
const RES = 220;

/** A few faint background galaxies, positions in units of the Einstein radius. */
const FIELD = Array.from({ length: 26 }, (_, i) => {
  const a = Math.sin(i * 12.9898) * 43758.5453,
    b = Math.sin(i * 78.233) * 12345.678;
  return {
    x: (a - Math.floor(a) - 0.5) * 6,
    y: (b - Math.floor(b) - 0.5) * 6,
    s: 0.05 + ((((a * b) % 1) + 1) % 1) * 0.07,
    q: 0.5 + ((((a + b) % 1) + 1) % 1) * 0.5,
    c: i % 3,
  };
});

@Component({
  selector: 'df-dm-lensing',
  imports: [Segmented, Slider, Stat, SourceNote],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="df-grid two">
      <div class="df-card">
        <canvas
          #cv
          class="df-canvas lens"
          aria-label="Background galaxies seen through a gravitational lens"
        ></canvas>
        <p class="df-muted cap">
          Field of view {{ fov() }} across. Dashed circle: Einstein radius.
        </p>
      </div>
      <div class="df-card">
        <h2>Bend light with mass</h2>
        <p class="df-muted">
          Mass curves the path of light passing it. A galaxy cluster's dark
          matter acts like a lens, stretching galaxies behind it into arcs. When
          a source sits exactly behind the lens you see a full Einstein ring.
        </p>
        <df-segmented
          [options]="models"
          [(value)]="model"
          ariaLabel="Lens model"
        />
        <div class="df-controls">
          <df-slider
            label="Lens mass"
            [(value)]="mass"
            [min]="1"
            [max]="1e15"
            [log]="true"
            [format]="msun"
          />
          <df-slider
            label="Distance to lens"
            [(value)]="dl"
            [min]="0.001"
            [max]="2"
            [log]="true"
            [format]="gpc"
          />
          <df-slider
            label="Source offset"
            [(value)]="beta"
            [min]="0"
            [max]="2"
            [step]="0.01"
            [format]="inE"
          />
        </div>
        <div class="df-stats" style="margin-top:8px">
          <df-stat label="Einstein radius" [value]="thetaText()" />
          <df-stat
            label="Brightening (point lens)"
            [value]="fmt(images().magnification, 3) + '×'"
          />
        </div>
        <df-source
          >Source distance is set to twice the lens distance (flat-space
          distances, fine for nearby lenses; real cosmological lensing uses
          angular-diameter distances). The “halo” model is a singular isothermal
          sphere, a common first model for a galaxy’s dark matter. Try 1 M☉ at 4
          kpc: about 1 milliarcsecond, the scale of microlensing by stars in our
          galaxy. Try 10¹⁵ M☉ at 1 Gpc: tens of arcseconds, like the giant arcs
          around galaxy clusters.</df-source
        >
      </div>
    </div>
  `,
  styles: `
    .lens {
      aspect-ratio: 1;
      height: auto;
      image-rendering: auto;
    }
    .cap {
      font-size: 12px;
      margin: 8px 0 0;
    }
  `,
})
export class DmLensing {
  protected readonly fmt = fmt;
  protected readonly models = [
    { value: 'point' as LensModel, label: 'Point mass (star, black hole)' },
    { value: 'sis' as LensModel, label: 'Dark matter halo' },
  ];
  protected readonly model = signal<LensModel>('sis');
  protected readonly mass = signal(1e14);
  protected readonly dl = signal(1);
  protected readonly beta = signal(0.35);
  protected readonly msun = (v: number) => `${fmt(v, 2)} M☉`;
  protected readonly gpc = (v: number) =>
    v < 0.01
      ? `${fmt(v * 1e6, 2)} pc`
      : v < 1
        ? `${fmt(v * 1e3, 3)} Mpc`
        : `${fmt(v, 3)} Gpc`;
  protected readonly inE = (v: number) => `${fmt(v, 2)} × Einstein radius`;

  protected readonly theta = computed(() => {
    const d = this.dl() * 1e9 * PARSEC;
    return einsteinRadius(this.mass() * M_SUN, d, 2 * d) * RAD_TO_ARCSEC;
  });
  protected readonly thetaText = computed(() => this.angle(this.theta()));
  protected readonly fov = computed(() => this.angle(this.theta() * 6));
  protected readonly images = computed(() =>
    pointLensImages(Math.max(this.beta(), 1e-3), 1),
  );
  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>('cv');
  private img?: ImageData;

  constructor() {
    afterRenderEffect(() => this.render(this.model(), this.beta()));
  }

  private angle(arcsec: number): string {
    if (arcsec < 1e-3) return `${fmt(arcsec * 1e6, 3)} μas`;
    if (arcsec < 1) return `${fmt(arcsec * 1e3, 3)} mas`;
    if (arcsec < 120) return `${fmt(arcsec, 3)}″`;
    return `${fmt(arcsec / 60, 3)}′`;
  }

  /** Brightness of the unlensed sky at angle (x, y), in Einstein radii. */
  private source(x: number, y: number, beta: number): [number, number, number] {
    let r = 0,
      g = 0,
      b = 0;
    const dx = x - beta,
      dy = y;
    const main = Math.exp(-((dx * dx) / 0.02 + (dy * dy) / 0.06));
    r += 0.55 * main;
    g += 0.75 * main;
    b += 1.2 * main;
    for (const f of FIELD) {
      const u = (x - f.x) / f.s,
        v = (y - f.y) / (f.s * f.q);
      const k = Math.exp(-(u * u + v * v)) * 0.9;
      if (f.c === 0) {
        r += k;
        g += k * 0.8;
        b += k * 0.55;
      } else if (f.c === 1) {
        r += k * 0.6;
        g += k * 0.7;
        b += k;
      } else {
        r += k * 0.9;
        g += k * 0.9;
        b += k * 0.9;
      }
    }
    return [r, g, b];
  }

  private render(model: LensModel, beta: number): void {
    const cv = this.canvas()?.nativeElement;
    if (!cv) return;
    const off = document.createElement('canvas');
    off.width = off.height = RES;
    const octx = off.getContext('2d')!;
    this.img ??= octx.createImageData(RES, RES);
    const d = this.img.data,
      half = 3;
    for (let j = 0; j < RES; j++) {
      for (let i = 0; i < RES; i++) {
        const tx = ((i + 0.5) / RES - 0.5) * 2 * half,
          ty = (0.5 - (j + 0.5) / RES) * 2 * half;
        const t = Math.hypot(tx, ty) || 1e-6;
        const k = model === 'point' ? 1 / (t * t) : 1 / t; // deflection / θ, θE = 1
        const [r, g, b] = this.source(tx - tx * k, ty - ty * k, beta);
        const p = (j * RES + i) * 4;
        d[p] = Math.min(255, r * 255);
        d[p + 1] = Math.min(255, g * 255);
        d[p + 2] = Math.min(255, b * 255 + 6);
        d[p + 3] = 255;
      }
    }
    octx.putImageData(this.img, 0, 0);
    const { ctx, w, h } = fitCanvas(cv);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(off, 0, 0, w, h);
    const s = w / (2 * half);
    ctx.strokeStyle = 'rgba(255,255,255,.35)';
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = model === 'point' ? '#ffd27a' : 'rgba(167,139,250,.8)';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, model === 'point' ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
}
