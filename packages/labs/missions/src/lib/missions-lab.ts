import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { MISSIONS } from '@deepfield/data';
import { LabHeader } from '@deepfield/ui';
import { MissionDetail } from './mission-detail';
import { MissionPlanner } from './planner';

@Component({
  selector: 'df-missions-lab',
  imports: [LabHeader, RouterLink, MissionDetail, MissionPlanner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="df-page">
      @if (mission(); as m) {
        <df-mission-detail [mission]="m" />
      } @else {
        <df-lab-header eyebrow="Missions" title="Real missions, real physics">
          Replay how spacecraft actually got there, then plan your own trip
          between planets.
        </df-lab-header>
        <div class="cards">
          @for (m of missions; track m.id) {
            <a class="df-card card" [routerLink]="['/missions', m.id]">
              <p class="tag">
                {{ m.agency }} · {{ m.events[0].date.slice(0, 4) }}
              </p>
              <h2>{{ m.name }}</h2>
              <p class="df-muted">{{ m.target }}</p>
            </a>
          }
        </div>
        <h2 class="df-section-title">Plan your own transfer</h2>
        <df-mission-planner />
      }
    </div>
  `,
  styles: `
    .cards {
      display: grid;
      gap: 12px;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    }
    .card {
      margin: 0 !important;
      color: inherit;
      text-decoration: none;
    }
    .card:hover {
      border-color: var(--color-accent);
    }
    .tag {
      color: var(--color-accent);
      font-size: 12px;
      margin: 0 0 4px;
    }
  `,
})
export class MissionsLab {
  /** route parameter (component input binding) */
  readonly id = input<string>();
  protected readonly missions = MISSIONS;
  protected readonly mission = computed(() =>
    MISSIONS.find((m) => m.id === this.id()),
  );
}
