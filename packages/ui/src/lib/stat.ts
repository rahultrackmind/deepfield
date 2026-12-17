import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** A labelled measured value. Values use the mono face so digits line up. */
@Component({
  selector: 'df-stat',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="label">{{ label() }}</div>
    <div class="value">{{ value() }}</div>
    @if (hint()) {
      <div class="hint">{{ hint() }}</div>
    }`,
  styles: `
    :host {
      display: block;
      padding: var(--space-3) 0;
      border-top: 1px solid var(--color-border);
      min-width: 0;
    }
    .label {
      font: var(--text-caption);
      color: var(--color-text-muted);
    }
    .value {
      font: var(--text-value);
      color: var(--color-text);
      margin-top: var(--space-1);
      font-variant-numeric: tabular-nums;
      overflow-wrap: anywhere;
    }
    .hint {
      font: var(--text-caption);
      font-weight: 400;
      color: var(--color-text-subtle);
      margin-top: 2px;
    }
  `,
})
export class Stat {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly hint = input<string>();
}
