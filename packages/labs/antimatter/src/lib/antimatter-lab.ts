import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { LabHeader, Segmented } from '@deepfield/ui';
import { AmChamber } from './chamber';
import { AmEnergy } from './energy';
import { AmHistory } from './history';

type Tab = 'chamber' | 'energy' | 'history';

@Component({
  selector: 'df-antimatter-lab',
  imports: [LabHeader, Segmented, AmChamber, AmEnergy, AmHistory],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="df-page">
      <df-lab-header eyebrow="Antimatter lab" title="Matter’s mirror image">
        Every particle has an antiparticle with the same mass and opposite
        charge. Make them from light, watch them annihilate, and see why there
        is any matter left at all.
      </df-lab-header>
      <df-segmented [options]="tabs" [(value)]="tab" ariaLabel="Experiment" />
      <div style="margin-top:16px">
        @switch (tab()) {
          @case ('chamber') {
            <df-am-chamber />
          }
          @case ('energy') {
            <df-am-energy />
          }
          @case ('history') {
            <df-am-history />
          }
        }
      </div>
    </div>
  `,
})
export class AntimatterLab {
  protected readonly tabs: Array<{ value: Tab; label: string }> = [
    { value: 'chamber', label: 'Particle chamber' },
    { value: 'energy', label: 'E = mc²' },
    { value: 'history', label: 'History & open questions' },
  ];
  protected readonly tab = signal<Tab>('chamber');
}
