import { Route } from '@angular/router';

export const appRoutes: Route[] = [
  {
    path: '',
    loadComponent: () => import('./home').then((m) => m.Home),
    title: 'Deepfield · Space science lab',
  },
  {
    path: 'explore',
    loadComponent: () => import('@deepfield/explorer').then((m) => m.SolarExplorer),
    title: 'Solar System · Deepfield',
  },
  {
    path: 'explore/galaxy',
    loadComponent: () => import('@deepfield/explorer').then((m) => m.Explorer),
    title: 'Galaxy & universe · Deepfield',
  },
  {
    path: 'gravity',
    loadComponent: () => import('@deepfield/gravity').then((m) => m.GravityLab),
    title: 'Gravity lab · Deepfield',
  },
  {
    path: 'dark-matter',
    loadComponent: () =>
      import('@deepfield/dark-matter').then((m) => m.DarkMatterLab),
    title: 'Dark matter lab · Deepfield',
  },
  {
    path: 'antimatter',
    loadComponent: () =>
      import('@deepfield/antimatter').then((m) => m.AntimatterLab),
    title: 'Antimatter lab · Deepfield',
  },
  {
    path: 'missions',
    loadComponent: () =>
      import('@deepfield/missions').then((m) => m.MissionsLab),
    title: 'Missions · Deepfield',
  },
  {
    path: 'missions/:id',
    loadComponent: () =>
      import('@deepfield/missions').then((m) => m.MissionsLab),
    title: 'Missions · Deepfield',
  },
  {
    path: 'design',
    loadComponent: () => import('./design-system').then((m) => m.DesignSystem),
    title: 'Design system · Deepfield',
  },
  { path: '**', redirectTo: '' },
];
