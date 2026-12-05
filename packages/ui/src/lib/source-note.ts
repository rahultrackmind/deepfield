import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Small print under a figure: where the numbers come from and what is modelled. */
@Component({
  selector: 'df-source',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ng-content />
    @if (href()) {
      <a [href]="href()" target="_blank" rel="noopener">{{ linkText() }}</a>
    }`,
  styles: `
    :host {
      display: block;
      font-size: 12px;
      color: var(--df-muted);
      line-height: 1.5;
      margin-top: 10px;
    }
    a {
      color: var(--df-accent);
    }
  `,
})
export class SourceNote {
  readonly href = input<string>();
  readonly linkText = input('Source');
}
