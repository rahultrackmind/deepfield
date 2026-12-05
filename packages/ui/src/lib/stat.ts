import { ChangeDetectionStrategy, Component, input } from '@angular/core';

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
      padding: 10px 0;
      border-top: 1px solid var(--df-line);
      min-width: 0;
    }
    .label {
      font-size: 12px;
      color: var(--df-muted);
    }
    .value {
      font-size: 17px;
      font-weight: 600;
      margin-top: 2px;
      font-variant-numeric: tabular-nums;
      overflow-wrap: anywhere;
    }
    .hint {
      font-size: 12px;
      color: var(--df-muted);
      margin-top: 2px;
    }
  `,
})
export class Stat {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly hint = input<string>();
}
