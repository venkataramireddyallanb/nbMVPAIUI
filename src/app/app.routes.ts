import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

/**
 * Route structure mirrors the spec's W0.0 → W1.5 workflow:
 *   /login          -> auth
 *   /dashboard      -> landing after login, composite score & radar
 *   /snapshot/:sec  -> W0.0 Instant Snapshot
 *   /prescreener    -> W0.1 six-question band classifier
 *   /nra            -> W1  forty-question assessment
 *   /charter/:id    -> W1.5 charter approval screen
 *   /experts        -> marketplace directory
 *   /partner        -> partner cohort dashboards
 */
export const APP_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login.component').then((m) => m.LoginComponent),
  },
  {
    path: '',
    loadComponent: () =>
      import('./layout/shell.component').then((m) => m.ShellComponent),
    canActivate: [authGuard],
    children: [
      {
        path: 'overview',
        loadComponent: () =>
          import('./features/overview/overview.component').then(
            (m) => m.OverviewComponent,
          ),
      },
      {
        path: 'architecture',
        loadComponent: () =>
          import('./features/architecture/architecture.component').then(
            (m) => m.ArchitectureComponent,
          ),
      },
      {
        path: 'benchmarks',
        loadComponent: () =>
          import('./features/benchmarks/benchmarks.component').then(
            (m) => m.BenchmarksComponent,
          ),
      },
      {
        path: 'admin/users',
        loadComponent: () =>
          import('./features/admin/admin-users.component').then(
            (m) => m.AdminUsersComponent,
          ),
      },
      {
        path: 'expert/profile',
        loadComponent: () =>
          import('./features/expert/expert-profile.component').then(
            (m) => m.ExpertProfileComponent,
          ),
      },
      {
        path: 'expert/outcomes',
        loadComponent: () =>
          import('./features/expert/expert-outcomes.component').then(
            (m) => m.ExpertOutcomesComponent,
          ),
      },
      {
        path: 'expert',
        loadComponent: () =>
          import('./features/expert/expert-dashboard.component').then(
            (m) => m.ExpertDashboardComponent,
          ),
      },
      {
        path: 'partner/schemes',
        loadComponent: () =>
          import('./features/partner/partner-schemes.component').then(
            (m) => m.PartnerSchemesComponent,
          ),
      },
      {
        path: 'firms/:firmId/financials',
        loadComponent: () =>
          import('./features/firms/firm-financials.component').then(
            (m) => m.FirmFinancialsComponent,
          ),
      },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then(
            (m) => m.DashboardComponent,
          ),
      },
      {
        path: 'snapshot/:sectorCode',
        loadComponent: () =>
          import('./features/snapshot/snapshot.component').then(
            (m) => m.SnapshotComponent,
          ),
      },
      {
        path: 'prescreener',
        loadComponent: () =>
          import('./features/prescreener/prescreener.component').then(
            (m) => m.PrescreenerComponent,
          ),
      },
      {
        path: 'nra',
        loadComponent: () =>
          import('./features/nra/nra.component').then((m) => m.NraComponent),
      },
      {
        path: 'charter/:id',
        loadComponent: () =>
          import('./features/charter/charter.component').then(
            (m) => m.CharterComponent,
          ),
      },
      {
        path: 'experts',
        loadComponent: () =>
          import('./features/experts/experts.component').then(
            (m) => m.ExpertsComponent,
          ),
      },
      {
        path: 'partner',
        loadComponent: () =>
          import('./features/partner/partner.component').then(
            (m) => m.PartnerComponent,
          ),
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
