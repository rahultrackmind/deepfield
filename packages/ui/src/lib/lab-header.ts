import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'df-lab-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p class="eyebrow"><i aria-hidden="true"></i>{{ eyebrow() }}</p>
    <h1>{{ title() }}</h1>
    <p class="lede"><ng-content /></p>`,
  styles: `
    :host {
      display: block;
      margin: var(--space-3) 0 var(--space-5);
    }
    .eyebrow {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      margin: 0;
      font: var(--text-small);
      font-weight: 600;
      color: var(--color-accent);
    }
    .eyebrow i {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--color-accent);
      box-shadow: 0 0 12px var(--color-accent);
    }
    h1 {
      margin: var(--space-2) 0 var(--space-3);
      font: var(--text-display);
      max-width: 20ch;
    }
    .lede {
      margin: 0;
      color: var(--color-text-muted);
      max-width: 64ch;
      font-size: 1.0625rem;
    }
  `,
})
export class LabHeader {
  readonly eyebrow = input.required<string>();
  readonly title = input.required<string>();
}
