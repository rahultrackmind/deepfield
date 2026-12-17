import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Small print under a figure: where the numbers come from and what is modelled. */
@Component({
  selector: 'df-source',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ng-content />
    @if (href()) {
      <a [href]="href()" target="_blank" rel="noopener">{{ linkText() }} ↗</a>
    }`,
  styles: `
    :host {
      display: block;
      font: var(--text-caption);
      font-weight: 400;
      color: var(--color-text-subtle);
      margin-top: var(--space-3);
    }
    a {
      color: var(--color-accent);
      margin-left: 2px;
    }
  `,
})
export class SourceNote {
  readonly href = input<string>();
  readonly linkText = input('Source');
}
