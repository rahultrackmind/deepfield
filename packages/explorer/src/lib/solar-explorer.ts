import { ChangeDetectionStrategy, Component, ElementRef, NgZone, OnDestroy, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EngineState, RATES, SpaceEngine } from './engine/engine';
import { CATALOG, byId } from './engine/catalog';
import { NAV_GROUPS, infoFor } from './info';

interface PhotoCredit { title: string; credit: string; date: string; page: string }

const fmtKm = (km: number): string => {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  if (km < 1e6) return `${Math.round(km).toLocaleString()} km`;
  if (km < 1.496e8 * 0.1) return `${(km / 1e6).toFixed(2)} million km`;
  return `${(km / 1.495978707e8).toFixed(km < 1.5e10 ? 3 : 1)} AU`;
};

/**
 * The 3D Solar System: real positions for any date, NASA imagery, seamless flight.
 * Keyboard: G go · Space pause · , . time · N now · R reverse · / search · O orbits · L labels · H overview · ? keys
 */
@Component({
  selector: 'df-solar-explorer',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './solar-explorer.html',
  styleUrl: './solar-explorer.scss',
  host: { '(window:keydown)': 'key($event)' },
})
export class SolarExplorer implements OnDestroy {
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('cv');
  private readonly overlay = viewChild.required<ElementRef<HTMLDivElement>>('lbls');
  private readonly zone = inject(NgZone);
  private engine?: SpaceEngine;

  protected readonly rates = RATES;
  protected readonly groups = NAV_GROUPS;
  protected readonly state = signal<EngineState | null>(null);
  protected readonly selected = signal<string | null>('earth');
  protected readonly searchOpen = signal(false);
  protected readonly query = signal('');
  protected readonly helpOpen = signal(false);
  protected readonly compareOpen = signal(false);
  private readonly phone = typeof matchMedia !== 'undefined' && matchMedia('(max-width: 640px)').matches;
  protected readonly panelOpen = signal(!this.phone);
  protected readonly orbits = signal(true);
  protected readonly labels = signal(true);
  protected readonly error = signal('');
  private readonly credits = signal<Record<string, PhotoCredit>>({});

  protected readonly entry = computed(() => (this.selected() ? byId.get(this.selected()!) : undefined));
  protected readonly info = computed(() => (this.selected() ? infoFor(this.selected()!) : null));
  protected readonly photo = computed(() => {
    const id = this.selected();
    if (!id) return null;
    const c = this.credits()[id];
    return c ? { src: `assets/photos/${id}.jpg`, ...c } : null;
  });
  protected readonly dateText = computed(() => {
    const s = this.state();
    if (!s) return '';
    return s.date.toLocaleString(undefined, this.phone
      ? { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
      : { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' });
  });
  protected readonly rateText = computed(() => {
    const s = this.state();
    if (!s) return '';
    return s.paused ? 'Paused' : (s.reverse ? '◀ ' : '') + RATES[s.rate][1];
  });
  protected readonly targetName = computed(() => byId.get(this.state()?.target ?? 'earth')?.name ?? '');
  protected readonly altitude = computed(() => {
    const s = this.state();
    return s ? fmtKm(Math.max(0, s.altitude)) : '';
  });
  protected readonly results = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return [];
    return CATALOG.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 12);
  });
  protected readonly compare = computed(() => {
    const id = this.selected() ?? 'earth';
    const e = byId.get(id)!;
    const set = [...new Set([id, 'earth', 'moon', id === 'jupiter' ? 'saturn' : 'jupiter'])]
      .map((x) => byId.get(x)!)
      .filter((x) => x.kind !== 'spacecraft');
    if (e.kind === 'spacecraft') return [];
    const max = Math.max(...set.map((x) => x.radius));
    return set.map((x) => ({ id: x.id, name: x.name, r: x.radius, px: Math.max(1.5, (x.radius / max) * 90), colour: x.colour }));
  });
  protected readonly loading = computed(() => {
    const l = this.state()?.loading ?? 0;
    return l < 1 ? Math.round(l * 100) : null;
  });

  constructor() {
    afterNextRender(() => {
      try {
        this.zone.runOutsideAngular(() => {
          this.engine = new SpaceEngine(this.canvas().nativeElement, this.overlay().nativeElement, {
            assets: 'assets/',
            lowPower: matchMedia('(max-width: 900px), (pointer: coarse)').matches,
            onSelect: (id) => { this.selected.set(id); if (id && !this.phone) this.panelOpen.set(true); },
            onState: (s) => this.state.set(s),
          });
        });
        this.engine?.select('earth');
      } catch (e) {
        this.error.set('Your browser could not start WebGL, which the 3D explorer needs.');
        console.error(e);
      }
      fetch('assets/credits.json').then((r) => r.json()).then((c) => this.credits.set(c.photos ?? {})).catch(() => undefined);
    });
  }

  ngOnDestroy(): void { this.engine?.dispose(); }

  protected go(id: string): void { this.engine?.flyTo(id); this.searchOpen.set(false); this.query.set(''); }
  protected pick(id: string): void { this.engine?.select(id); }
  protected overview(): void { this.engine?.overview(); }
  protected pause(): void { this.engine?.togglePause(); }
  protected slower(): void { const s = this.state(); if (s) this.engine?.setRate(s.rate - 1); }
  protected faster(): void { const s = this.state(); if (s) this.engine?.setRate(s.rate + 1); }
  protected now(): void { this.engine?.setNow(); }
  protected reverse(): void { this.engine?.toggleReverse(); }
  protected toggleOrbits(): void { if (!this.engine) return; this.engine.showOrbits = !this.engine.showOrbits; this.orbits.set(this.engine.showOrbits); }
  protected toggleLabels(): void { if (!this.engine) return; this.engine.showLabels = !this.engine.showLabels; this.labels.set(this.engine.showLabels); }
  protected zoom(f: number): void { this.engine?.zoom(f); }
  protected openSearch(): void { this.searchOpen.set(true); setTimeout(() => document.getElementById('df-search')?.focus(), 0); }

  protected key(e: KeyboardEvent): void {
    const t = e.target as HTMLElement;
    if (t?.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) {
      if (e.key === 'Escape') this.searchOpen.set(false);
      return;
    }
    const k = e.key.toLowerCase();
    const s = this.selected();
    const map: Record<string, () => void> = {
      g: () => s && this.go(s), ' ': () => this.pause(), ',': () => this.slower(), '.': () => this.faster(), n: () => this.now(), r: () => this.reverse(),
      '/': () => this.openSearch(), o: () => this.toggleOrbits(), l: () => this.toggleLabels(), h: () => this.overview(), '?': () => this.helpOpen.update((v) => !v),
      '+': () => this.zoom(0.7), '=': () => this.zoom(0.7), '-': () => this.zoom(1.4), c: () => this.compareOpen.update((v) => !v),
      escape: () => { this.helpOpen.set(false); this.compareOpen.set(false); this.searchOpen.set(false); },
    };
    const fn = map[k];
    if (fn) { e.preventDefault(); fn(); }
  }

  protected nameOf(id: string): string { return byId.get(id)?.name.replace(/ \(.*\)/, '') ?? id; }

  protected fmtR(r: number): string { return `${Math.round(r * 2).toLocaleString()} km wide`; }
}
