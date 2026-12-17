import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  PAIR_THRESHOLD_MEV,
  REST_MEV,
  traceParticle,
} from '@deepfield/physics';
import {
  Segmented,
  Slider,
  SourceNote,
  animationLoop,
  fitCanvas,
  fmt,
} from '@deepfield/ui';

type Mode = 'pair' | 'positron' | 'antiproton';

interface Track {
  pts: Array<[number, number]>;
  color: string;
  dashed: boolean;
  label?: string;
  delay: number;
}

/** Chamber is 400 mm across. */
const WIDTH_MM = 400;

@Component({
  selector: 'df-am-chamber',
  imports: [Segmented, Slider, SourceNote],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <df-segmented [options]="modes" [(value)]="mode" ariaLabel="Event" />
    <div class="df-grid two" style="margin-top:12px">
      <div class="df-card">
        <canvas
          #cv
          class="df-canvas"
          style="aspect-ratio:1;height:auto"
          aria-label="Particle tracks in a bubble chamber"
        ></canvas>
        <div class="df-btns" style="margin-top:10px">
          <button type="button" class="df-btn primary" (click)="fire()">
            New event
          </button>
        </div>
      </div>
      <div class="df-card">
        <h2>{{ title() }}</h2>
        <p class="df-muted">{{ explain() }}</p>
        <div class="df-controls">
          <df-slider
            label="Magnetic field"
            [(value)]="b"
            [min]="0.05"
            [max]="2"
            [step]="0.01"
            [format]="tesla"
          />
          @if (mode() === 'pair') {
            <df-slider
              label="Photon energy"
              [(value)]="eGamma"
              [min]="0.5"
              [max]="30"
              [step]="0.01"
              [format]="mev"
            />
          }
        </div>
        @if (note()) {
          <p class="df-callout" style="margin-top:12px">{{ note() }}</p>
        }
        <ul class="key">
          <li><i style="background:#ff6b6b"></i>positive (e⁺, π⁺, p)</li>
          <li><i style="background:#7cc4ff"></i>negative (e⁻, π⁻, p̄)</li>
          <li>
            <i class="dash"></i>photon — leaves no trail, drawn for clarity
          </li>
        </ul>
        <df-source
          >Field points into the screen; positive charges curve anticlockwise.
          Tracks use the real curvature r = p / (0.3 B) and a constant energy
          loss of 0.28 MeV/cm, as in liquid hydrogen. The chamber shown is 40 cm
          across. Pion momenta are drawn at random from a typical
          range.</df-source
        >
      </div>
    </div>
  `,
  styles: `
    .key {
      list-style: none;
      padding: 0;
      margin: 12px 0 0;
      display: grid;
      gap: 6px;
      font-size: 13px;
      color: var(--color-text-muted);
    }
    .key i {
      display: inline-block;
      width: 18px;
      height: 3px;
      margin-right: 8px;
      vertical-align: middle;
    }
    .key i.dash {
      background: repeating-linear-gradient(
        90deg,
        #ffd27a 0 4px,
        transparent 4px 8px
      );
    }
  `,
})
export class AmChamber {
  protected readonly modes = [
    { value: 'pair' as Mode, label: 'Light → matter + antimatter' },
    { value: 'positron' as Mode, label: 'Positron annihilates' },
    { value: 'antiproton' as Mode, label: 'Antiproton annihilates' },
  ];
  protected readonly mode = signal<Mode>('pair');
  protected readonly b = signal(0.6);
  protected readonly eGamma = signal(12);
  protected readonly note = signal('');
  protected readonly tesla = (v: number) => `${fmt(v, 2)} T`;
  protected readonly mev = (v: number) => `${fmt(v, 3)} MeV`;
  protected readonly title = computed(
    () =>
      ({
        pair: 'Pair production',
        positron: 'Electron–positron annihilation',
        antiproton: 'Proton–antiproton annihilation',
      })[this.mode()],
  );
  protected readonly explain = computed(
    () =>
      ({
        pair: 'A high-energy photon passing close to a nucleus turns into an electron and a positron. It needs at least 1.022 MeV — the rest energy of the two particles. The magnetic field curls them in opposite directions.',
        positron:
          'A positron slows down in the liquid, then meets an electron. Both disappear and two 511 keV photons fly apart back to back. PET scanners in hospitals detect exactly these photon pairs.',
        antiproton:
          'An antiproton meets a proton. Their 1,876 MeV of rest energy turns into a spray of pions — on average about three charged and two neutral — and the neutral ones decay at once into photons.',
      })[this.mode()],
  );

  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>('cv');
  private tracks: Track[] = [];
  private t = 0;

  constructor() {
    effect(() => {
      this.mode();
      this.b();
      this.eGamma();
      untracked(() => this.fire());
    });
    animationLoop((dt) => {
      this.t += dt;
      if (this.t > 6) this.fire();
      this.draw();
    });
  }

  protected fire(): void {
    this.t = 0;
    this.note.set('');
    const B = this.b();
    const out: Track[] = [];
    const charged = (
      x: number,
      y: number,
      angle: number,
      p: number,
      q: number,
      m: number,
      delay: number,
      label?: string,
    ) => {
      const r = traceParticle({
        x,
        y,
        angle,
        pMeV: p,
        charge: q,
        massMeV: m,
        bTesla: B,
        maxLengthMm: 900,
      });
      out.push({
        pts: r.pts,
        color: q > 0 ? '#ff6b6b' : '#7cc4ff',
        dashed: false,
        delay,
        label,
      });
      return r;
    };
    const photon = (
      x: number,
      y: number,
      angle: number,
      len: number,
      delay: number,
      label?: string,
    ) =>
      out.push({
        pts: [
          [x, y],
          [x + Math.cos(angle) * len, y + Math.sin(angle) * len],
        ],
        color: '#ffd27a',
        dashed: true,
        delay,
        label,
      });

    if (this.mode() === 'pair') {
      const E = this.eGamma();
      photon(-200, -40, 0.12, 165, 0, `γ ${fmt(E, 3)} MeV`);
      const x0 = -200 + Math.cos(0.12) * 165,
        y0 = -40 + Math.sin(0.12) * 165;
      if (E < PAIR_THRESHOLD_MEV) {
        photon(x0, y0, 0.12, 300, 0.3);
        this.note.set(
          `Below 1.022 MeV the photon cannot make a pair — there is not enough energy for two electron masses. It just passes through.`,
        );
      } else {
        const kin = E - PAIR_THRESHOLD_MEV,
          u = 0.2 + Math.random() * 0.6;
        const pOf = (k: number) =>
          Math.sqrt((k + REST_MEV.electron) ** 2 - REST_MEV.electron ** 2);
        const pos = charged(
          x0,
          y0,
          0.12 + 0.05,
          Math.max(pOf(kin * u), 0.05),
          1,
          REST_MEV.electron,
          0.3,
          'e⁺',
        );
        charged(
          x0,
          y0,
          0.12 - 0.05,
          Math.max(pOf(kin * (1 - u)), 0.05),
          -1,
          REST_MEV.electron,
          0.3,
          'e⁻',
        );
        const [ex, ey] = pos.pts[pos.pts.length - 1],
          a = Math.random() * Math.PI;
        photon(ex, ey, a, 260, 2.6, '511 keV');
        photon(ex, ey, a + Math.PI, 260, 2.6, '511 keV');
        this.note.set(
          `The positron got ${fmt(u * 100, 2)}% of the ${fmt(kin, 3)} MeV of spare energy. When it stops it finds an electron and annihilates into two 511 keV photons.`,
        );
      }
    } else if (this.mode() === 'positron') {
      const p = 4 + Math.random() * 4;
      const tr = charged(
        -190,
        -60,
        0.2,
        p,
        1,
        REST_MEV.electron,
        0,
        `e⁺ ${fmt(p, 2)} MeV/c`,
      );
      const [ex, ey] = tr.pts[tr.pts.length - 1],
        a = Math.random() * Math.PI;
      photon(ex, ey, a, 280, 2.2, '511 keV');
      photon(ex, ey, a + Math.PI, 280, 2.2, '511 keV');
    } else {
      const tr = charged(-200, 0, 0, 300, -1, REST_MEV.proton, 0, 'p̄');
      const [ex, ey] = tr.pts[Math.min(tr.pts.length - 1, 380)];
      tr.pts.length = Math.min(tr.pts.length, 381);
      const nCharged = Math.random() < 0.5 ? 2 : 4;
      let a = Math.random() * Math.PI * 2;
      for (let i = 0; i < nCharged; i++) {
        a += (Math.PI * 2) / nCharged + (Math.random() - 0.5) * 0.8;
        charged(
          ex,
          ey,
          a,
          150 + Math.random() * 350,
          i % 2 ? 1 : -1,
          REST_MEV.pion,
          1.4,
          i % 2 ? 'π⁺' : 'π⁻',
        );
      }
      for (let i = 0; i < 2; i++) {
        const g = Math.random() * Math.PI * 2;
        photon(ex, ey, g, 260, 1.4, 'γ');
        photon(
          ex,
          ey,
          g + Math.PI * (0.8 + Math.random() * 0.4),
          260,
          1.4,
          'γ',
        );
      }
      this.note.set(
        `${nCharged} charged pions this time (equal numbers of π⁺ and π⁻, since total charge is zero). Fast pions curve gently; their tracks bend more in a stronger field.`,
      );
    }
    this.tracks = out;
  }

  private draw(): void {
    const { ctx, w, h } = fitCanvas(this.canvas().nativeElement);
    const s = w / WIDTH_MM;
    const X = (x: number) => w / 2 + x * s,
      Y = (y: number) => h / 2 - y * s;
    ctx.fillStyle = '#05080f';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(124,196,255,.07)';
    for (let gx = 20; gx < w; gx += 28)
      for (let gy = 20; gy < h; gy += 28) {
        ctx.beginPath();
        ctx.arc(gx, gy, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    ctx.font = '12px system-ui';
    for (const tr of this.tracks) {
      const f = Math.min(Math.max((this.t - tr.delay) / 1.2, 0), 1);
      if (f <= 0) continue;
      const n = Math.max(2, Math.floor(tr.pts.length * f));
      ctx.strokeStyle = tr.color;
      ctx.lineWidth = tr.dashed ? 1.4 : 1.8;
      ctx.setLineDash(tr.dashed ? [5, 5] : []);
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const [x, y] = tr.pts[i];
        if (i) ctx.lineTo(X(x), Y(y));
        else ctx.moveTo(X(x), Y(y));
      }
      ctx.stroke();
      if (tr.label && f > 0.25) {
        const [x, y] =
          tr.pts[Math.min(n - 1, Math.floor(tr.pts.length * 0.25))];
        ctx.fillStyle = tr.color;
        ctx.fillText(tr.label, X(x) + 6, Y(y) - 6);
      }
    }
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(133,145,171,.85)';
    ctx.fillText(`B = ${fmt(this.b(), 2)} T into the screen ⊗`, 12, h - 12);
    ctx.fillText('10 cm', w - 12 - 100 * s, h - 22);
    ctx.strokeStyle = 'rgba(133,145,171,.85)';
    ctx.beginPath();
    ctx.moveTo(w - 12 - 100 * s, h - 16);
    ctx.lineTo(w - 12, h - 16);
    ctx.stroke();
  }
}
