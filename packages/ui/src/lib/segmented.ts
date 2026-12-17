import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  input,
  model,
  viewChildren,
} from '@angular/core';

export interface SegmentOption<T> {
  value: T;
  label: string;
}

/** A row of mutually exclusive choices; scrolls sideways on narrow screens. */
@Component({
  selector: 'df-segmented',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="seg" role="tablist" [attr.aria-label]="ariaLabel()">
      @for (o of options(); track o.value) {
        <button
          #opt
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
      position: relative;
      display: flex;
      gap: var(--space-1);
      overflow-x: auto;
      scrollbar-width: none;
      padding: var(--space-1);
      background: var(--color-surface-1);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-pill);
      width: fit-content;
      max-width: 100%;
      scroll-snap-type: x proximity;
    }
    .seg::-webkit-scrollbar {
      display: none;
    }
    button {
      flex: none;
      scroll-snap-align: start;
      min-height: 36px;
      border: 0;
      background: transparent;
      color: var(--color-text-muted);
      border-radius: var(--radius-pill);
      padding: 0 var(--space-4);
      font: 500 0.875rem/1 var(--font-ui);
      cursor: pointer;
      transition:
        background var(--duration-base) var(--ease-out),
        color var(--duration-base) var(--ease-out);
    }
    button:hover {
      color: var(--color-text);
    }
    button.on {
      background: var(--color-accent);
      color: var(--color-on-accent);
      font-weight: 600;
    }
  `,
})
export class Segmented<T> {
  readonly options = input.required<SegmentOption<T>[]>();
  readonly value = model.required<T>();
  readonly ariaLabel = input('Options');
  private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('opt');

  constructor() {
    // Keep the chosen option in view when the row scrolls sideways.
    afterRenderEffect(() => {
      const i = this.options().findIndex((o) => o.value === this.value());
      const el = this.buttons()[i]?.nativeElement;
      const row = el?.parentElement;
      if (el && row && row.scrollWidth > row.clientWidth) {
        row.scrollTo({
          left: el.offsetLeft - row.clientWidth / 2 + el.offsetWidth / 2,
          behavior: 'smooth',
        });
      }
    });
  }
}
