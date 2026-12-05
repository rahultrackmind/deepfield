import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { LabHeader, Segmented } from '@deepfield/ui';
import { GravityExtremes } from './extremes';
import { GravitySandbox } from './sandbox';
import { GravityTunnel } from './tunnel';
import { GravityWeigh } from './weigh';

type Tab = 'weigh' | 'orbits' | 'extremes' | 'tunnel';

@Component({
  selector: 'df-gravity-lab',
  imports: [
    LabHeader,
    Segmented,
    GravityWeigh,
    GravitySandbox,
    GravityExtremes,
    GravityTunnel,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="df-page">
      <df-lab-header
        eyebrow="Gravity lab"
        title="What gravity does, everywhere"
      >
        Gravity sets your weight, holds planets in orbit, bends time and, near a
        black hole, pulls you apart. Pick an experiment.
      </df-lab-header>
      <df-segmented
        [options]="tabs"
        [(value)]="tab"
        ariaLabel="Experiment type"
      />
      <div class="body">
        @switch (tab()) {
          @case ('weigh') {
            <df-gravity-weigh />
          }
          @case ('orbits') {
            <df-gravity-sandbox />
          }
          @case ('extremes') {
            <df-gravity-extremes />
          }
          @case ('tunnel') {
            <df-gravity-tunnel />
          }
        }
      </div>
    </div>
  `,
  styles: `
    .body {
      margin-top: 16px;
    }
  `,
})
export class GravityLab {
  protected readonly tabs: Array<{ value: Tab; label: string }> = [
    { value: 'weigh', label: 'Weigh yourself' },
    { value: 'orbits', label: 'Orbit experiments' },
    { value: 'extremes', label: 'Extreme gravity' },
    { value: 'tunnel', label: 'Fall through a planet' },
  ];
  protected readonly tab = signal<Tab>('weigh');
}
