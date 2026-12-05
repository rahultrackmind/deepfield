import {
  ChangeDetectionStrategy,
  Component,
  input,
  model,
} from '@angular/core';

export interface SegmentOption<T> {
  value: T;
  label: string;
}

@Component({
  selector: 'df-segmented',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="seg" role="tablist" [attr.aria-label]="ariaLabel()">
      @for (o of options(); track o.value) {
        <button
          type="button"
          role="tab"
          [attr.aria-selected]="o.value === value()"
          [class.on]="o.value === value()"
          (click)="value.set(o.value)"
        >
          {{ o.label }}
        </button>
      }
    </div>
  `,
  styles: `
    .seg {
      display: flex;
      gap: 6px;
      overflow-x: auto;
      scrollbar-width: none;
      padding-bottom: 2px;
    }
    .seg::-webkit-scrollbar {
      display: none;
    }
    button {
      flex: none;
      border: 1px solid var(--df-line);
      background: transparent;
      color: var(--df-muted);
      border-radius: 999px;
      padding: 8px 14px;
      font: inherit;
      font-size: 13px;
      cursor: pointer;
    }
    button.on {
      background: var(--df-accent);
      color: #04101f;
      border-color: var(--df-accent);
      font-weight: 600;
    }
  `,
})
export class Segmented<T> {
  readonly options = input.required<SegmentOption<T>[]>();
  readonly value = model.required<T>();
  readonly ariaLabel = input('Options');
}
