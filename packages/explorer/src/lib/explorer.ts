import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

/**
 * The 3D Universe explorer.
 *
 * For now this hosts the original single-file WebGL engine (public/explorer/index.html)
 * in an iframe so it keeps working unchanged while it is ported, module by module,
 * into TypeScript (see CLAUDE.md → "Explorer port").
 */
@Component({
  selector: 'df-explorer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (!loaded()) {
      <div class="loading">Loading the Universe…</div>
    }
    <iframe
      src="explorer/index.html"
      title="Deepfield 3D explorer"
      allow="fullscreen"
      (load)="loaded.set(true)"
    ></iframe>
  `,
  styles: `
    :host {
      display: block;
      position: absolute;
      inset: 0;
      background: #000;
    }
    iframe {
      border: 0;
      width: 100%;
      height: 100%;
      display: block;
    }
    .loading {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      color: var(--color-text-muted);
    }
  `,
})
export class Explorer {
  protected readonly loaded = signal(false);
}
