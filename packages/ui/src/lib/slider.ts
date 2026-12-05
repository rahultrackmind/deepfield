import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  model,
} from '@angular/core';

/**
 * Labelled range slider. With `log` set, the thumb moves on a log10 scale
 * between min and max (both > 0), useful for masses and energies.
 */
@Component({
  selector: 'df-slider',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="row">
      <span class="label">{{ label() }}</span>
      <span class="value">{{ display() }}</span>
    </div>
    <input
      type="range"
      [attr.aria-label]="label()"
      [min]="lo()"
      [max]="hi()"
      [step]="log() ? 0.001 : step()"
      [value]="pos()"
      (input)="onInput($any($event.target).valueAsNumber)"
    />
  `,
  styles: `
    :host {
      display: block;
    }
    .row {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      font-size: 13px;
      margin-bottom: 4px;
    }
    .label {
      color: var(--df-muted);
    }
    .value {
      color: var(--df-text);
      font-variant-numeric: tabular-nums;
      text-align: right;
    }
    input {
      width: 100%;
      accent-color: var(--df-accent);
      height: 28px;
    }
  `,
})
export class Slider {
  readonly label = input.required<string>();
  readonly value = model.required<number>();
  readonly min = input(0);
  readonly max = input(1);
  readonly step = input(0.01);
  readonly log = input(false);
  /** text shown for the value; defaults to the number */
  readonly format = input<(v: number) => string>((v) =>
    String(+v.toPrecision(3)),
  );

  protected readonly lo = computed(() =>
    this.log() ? Math.log10(this.min()) : this.min(),
  );
  protected readonly hi = computed(() =>
    this.log() ? Math.log10(this.max()) : this.max(),
  );
  protected readonly pos = computed(() =>
    this.log() ? Math.log10(this.value()) : this.value(),
  );
  protected readonly display = computed(() => this.format()(this.value()));

  protected onInput(v: number) {
    this.value.set(this.log() ? 10 ** v : v);
  }
}
