import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { LabHeader, Segmented } from '@deepfield/ui';
import { DmBudget } from './budget';
import { DmGalaxy } from './galaxy-spin';
import { DmLensing } from './lensing';
import { DmRotation } from './rotation';

type Tab = 'rotation' | 'galaxy' | 'lensing' | 'budget';

@Component({
  selector: 'df-dark-matter-lab',
  imports: [LabHeader, Segmented, DmRotation, DmGalaxy, DmLensing, DmBudget],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="df-page">
      <df-lab-header eyebrow="Dark matter lab" title="The mass we cannot see">
        About 85% of the matter in the Universe gives off no light. We know it
        is there only from its gravity. Test the evidence yourself.
      </df-lab-header>
      <df-segmented [options]="tabs" [(value)]="tab" ariaLabel="Experiment" />
      <div style="margin-top:16px">
        @switch (tab()) {
          @case ('rotation') {
            <df-dm-rotation />
          }
          @case ('galaxy') {
            <df-dm-galaxy />
          }
          @case ('lensing') {
            <df-dm-lensing />
          }
          @case ('budget') {
            <df-dm-budget />
          }
        }
      </div>
    </div>
  `,
})
export class DarkMatterLab {
  protected readonly tabs: Array<{ value: Tab; label: string }> = [
    { value: 'rotation', label: 'Rotation curves' },
    { value: 'galaxy', label: 'Switch it off' },
    { value: 'lensing', label: 'Gravitational lensing' },
    { value: 'budget', label: 'Evidence & candidates' },
  ];
  protected readonly tab = signal<Tab>('rotation');
}
