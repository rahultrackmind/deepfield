import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'df-lab-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p class="eyebrow">{{ eyebrow() }}</p>
    <h1>{{ title() }}</h1>
    <p class="lede"><ng-content /></p>`,
  styles: `
    :host {
      display: block;
      margin: 8px 0 18px;
    }
    .eyebrow {
      margin: 0;
      color: var(--df-accent);
      font-size: 12px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      font-weight: 600;
    }
    h1 {
      margin: 4px 0 8px;
      font-size: clamp(26px, 6vw, 38px);
      line-height: 1.1;
    }
    .lede {
      margin: 0;
      color: var(--df-muted);
      max-width: 70ch;
      line-height: 1.5;
    }
  `,
})
export class LabHeader {
  readonly eyebrow = input.required<string>();
  readonly title = input.required<string>();
}
