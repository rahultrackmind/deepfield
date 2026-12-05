import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
} from '@angular/core';
import { massRatio } from '@deepfield/physics';
import { Slider, SourceNote, Stat, fmt } from '@deepfield/ui';

/** The rocket equation: why rockets are mostly fuel. */
@Component({
  selector: 'df-rocket-equation',
  imports: [Slider, Stat, SourceNote],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h3>The rocket equation</h3>
    <p class="df-muted">
      Every extra km/s multiplies the fuel you need, because you also have to
      push the fuel you haven't burned yet.
    </p>
    <div class="df-controls">
      <df-slider
        label="Speed change needed (Δv)"
        [(value)]="dv"
        [min]="1"
        [max]="20"
        [step]="0.1"
        [format]="kms"
      />
      <df-slider
        label="Engine efficiency (Isp)"
        [(value)]="isp"
        [min]="200"
        [max]="460"
        [step]="1"
        [format]="sec"
      />
    </div>
    <div class="df-stats" style="margin-top:8px">
      <df-stat label="Mass ratio (full ÷ empty)" [value]="fmt(ratio(), 3)" />
      <df-stat
        label="Share of the rocket that is fuel"
        [value]="fmt((1 - 1 / ratio()) * 100, 3) + ' %'"
      />
    </div>
    <df-source
      >Δv = Isp · g₀ · ln(m_full / m_empty) (Tsiolkovsky). One stage only; real
      rockets drop empty stages so the rest need not carry them. Reaching low
      Earth orbit takes about 9.4 km/s including losses to gravity and
      air.</df-source
    >
  `,
})
export class RocketEquation {
  readonly defaultDv = input(12.5);
  readonly defaultIsp = input(421);
  protected readonly fmt = fmt;
  protected readonly dv = linkedSignal(() => this.defaultDv());
  protected readonly isp = linkedSignal(() => this.defaultIsp());
  protected readonly ratio = computed(() =>
    massRatio(this.dv() * 1000, this.isp()),
  );
  protected readonly kms = (v: number) => `${fmt(v, 3)} km/s`;
  protected readonly sec = (v: number) => `${Math.round(v)} s`;
}
