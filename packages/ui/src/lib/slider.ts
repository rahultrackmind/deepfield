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
      <output class="value">{{ display() }}</output>
    </div>
    <input
      type="range"
      [attr.aria-label]="label()"
      [attr.aria-valuetext]="display()"
      [min]="lo()"
      [max]="hi()"
      [step]="log() ? 0.001 : step()"
      [value]="pos()"
      [style.--fill.%]="fill()"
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
      align-items: baseline;
      gap: var(--space-3);
      margin-bottom: var(--space-1);
    }
    .label {
      font: var(--text-small);
      color: var(--color-text-muted);
    }
    .value {
      font: 500 0.875rem/1.2 var(--font-mono);
      color: var(--color-text);
      text-align: right;
      font-variant-numeric: tabular-nums;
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
  protected readonly fill = computed(
    () => ((this.pos() - this.lo()) / (this.hi() - this.lo() || 1)) * 100,
  );
  protected readonly display = computed(() => this.format()(this.value()));

  protected onInput(v: number) {
    this.value.set(this.log() ? 10 ** v : v);
  }
}
