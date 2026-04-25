# nicheBrains — Frontend

Angular 21 (standalone components, signals) + Tailwind CSS. The
"Elegant and Bountiful" UI for the nicheBrains platform: SME owners,
operators, experts, partners, and admins each get a tailored surface.

---

## Folder structure

```
frontend/
├── src/
│   ├── index.html
│   ├── main.ts
│   ├── styles/
│   │   └── global.scss            Tailwind base + custom utilities (.nb-card, .nb-input, .nb-chip, .bg-nb-gradient)
│   ├── environments/
│   │   ├── environment.ts         dev → http://localhost:5000/api/v1
│   │   └── environment.prod.ts
│   └── app/
│       ├── app.component.ts       root <router-outlet>
│       ├── app.config.ts          provideRouter, interceptors, animations
│       ├── app.routes.ts          lazy-loaded route map (see "Routes" below)
│       ├── core/
│       │   ├── services/
│       │   │   ├── api.service.ts     Typed wrapper around HttpClient
│       │   │   └── auth.service.ts    JWT storage, current user signal
│       │   ├── interceptors/
│       │   │   ├── auth.interceptor.ts    attaches Bearer token
│       │   │   └── error.interceptor.ts   maps 401 → /login
│       │   ├── guards/
│       │   │   └── auth.guard.ts          blocks unauthenticated routes
│       │   └── models/
│       │       └── api.models.ts          DTO interfaces shared with backend
│       ├── shared/
│       │   └── components/
│       │       ├── score-gauge.component.ts     SVG composite gauge
│       │       ├── radar-chart.component.ts     5-dim radar (Chart.js)
│       │       └── evidence-pill.component.ts   L0a/L0b/L1/L2/L3/L4 pill
│       ├── layout/
│       │   └── shell.component.ts     Role-aware sidebar + macro-context strip
│       └── features/
│           ├── auth/login.component.ts                Persona quick-pick login
│           ├── overview/overview.component.ts         Platform Overview
│           ├── architecture/architecture.component.ts Live entity counts
│           ├── benchmarks/benchmarks.component.ts     v3.1 Table 5
│           ├── dashboard/dashboard.component.ts       SME landing
│           ├── snapshot/snapshot.component.ts         W0.0 read-only
│           ├── prescreener/prescreener.component.ts   W0.1 6-question band
│           ├── nra/nra.component.ts                   W1 40-question + Horizon/Priority
│           ├── charter/charter.component.ts           W1.5 Gate 1 approval
│           ├── experts/experts.component.ts           Marketplace directory
│           ├── expert/expert-dashboard.component.ts   Pipeline (role: expert)
│           ├── expert/expert-profile.component.ts     Profile editor
│           ├── expert/expert-outcomes.component.ts    L4 outcomes
│           ├── partner/partner.component.ts           Cohort dashboard
│           ├── partner/partner-schemes.component.ts   Scheme registry
│           ├── firms/firm-financials.component.ts     P&L / BS for ROIC
│           └── admin/admin-users.component.ts         Module checkbox grid
├── angular.json
├── package.json
├── tsconfig.json
├── tsconfig.app.json
├── tailwind.config.js
└── postcss.config.js
```

---

## Setup

```bash
cd frontend
npm install            # ~3-5 min on a clean install
npm start              # http://localhost:4200
```

The dev server proxies API calls to `http://localhost:5000/api/v1` per
`src/environments/environment.ts`. Make sure the backend is running.

### Build for production

```bash
npm run build          # output: dist/nichebrains-frontend/
```

### Run unit tests

```bash
npm test               # Karma + Jasmine, single-run
```

---

## Routes (`src/app/app.routes.ts`)

All non-auth routes are children of `<nb-shell>` and protected by
`authGuard`. The shell hides links the current role can't access (see
`shell.component.ts`).

| Path                          | Component                  | Roles                       |
|-------------------------------|----------------------------|-----------------------------|
| `/login`                      | LoginComponent             | public                      |
| `/overview`                   | OverviewComponent          | all                         |
| `/architecture`               | ArchitectureComponent      | all                         |
| `/benchmarks`                 | BenchmarksComponent        | all                         |
| `/dashboard`                  | DashboardComponent         | owner, operator, admin      |
| `/snapshot/:sectorCode`       | SnapshotComponent          | owner, operator, admin      |
| `/prescreener`                | PrescreenerComponent       | owner, operator, admin      |
| `/nra`                        | NraComponent               | owner, operator, admin      |
| `/charter/:id`                | CharterComponent           | owner (sign), operator (view) |
| `/experts`                    | ExpertsComponent           | owner, operator, admin      |
| `/expert`                     | ExpertDashboardComponent   | expert                      |
| `/expert/profile`             | ExpertProfileComponent     | expert                      |
| `/expert/outcomes`            | ExpertOutcomesComponent    | expert                      |
| `/partner`                    | PartnerComponent           | partner, admin              |
| `/partner/schemes`            | PartnerSchemesComponent    | partner, admin              |
| `/firms/:firmId/financials`   | FirmFinancialsComponent    | owner, operator, admin      |
| `/admin/users`                | AdminUsersComponent        | owner, admin                |

---

## Design system

Tailwind config (`tailwind.config.js`) extends the default palette with
the brand tokens.

```css
/* Brand palette */
midnight-{50..900}     deep navy ramp (primary surface)
amber_ink-{100..700}   warm gold accent
success                #2f9e68
danger                 #c4423a

/* Custom utilities (in styles/global.scss) */
.nb-card               white card with subtle shadow + 1rem padding
.nb-input              styled <input> / <select>
.nb-chip               pill-shaped tag
.bg-nb-gradient        midnight → midnight-900 gradient (used in sidebar)
.font-display          serif display face for hero numerals
```

Charts use Chart.js via `ng2-charts`, with a custom gradient fill that
matches the brand ramp.

---

## Standalone components & signals

Every component is **standalone** (`standalone: true`) — no NgModules.
State is managed with Angular signals:

```ts
sector = signal<string>('manufacturing');
loading = signal(true);
benchmark = signal<CohortBenchmark | null>(null);

// Derived state via computed()
visibleLinks = computed<NavLink[]>(() => { ... });
```

The new `@if / @for / @switch` control flow blocks are used throughout
in place of `*ngIf` / `*ngFor` directives.

---

## API service contract

`core/services/api.service.ts` is a thin typed wrapper over `HttpClient`.
Every backend endpoint has a method here, and every DTO is declared in
`core/models/api.models.ts`. Examples:

```ts
api.getCohortBenchmark(sector)              // GET /partner/cohort/{sector}
api.getCohortDistribution(sector)           // GET /partner/cohort/{sector}/distribution
api.submitNra({ horizon, priority_mode, answers })  // POST /nra/
api.approveCharter(charterId)               // POST /charters/{id}/approve  (owner only)
```

The `auth.interceptor.ts` injects `Authorization: Bearer ...` on every
outgoing request; the `error.interceptor.ts` redirects to `/login` on
401 and shows a toast on 5xx.

---

## Persona-aware UX

The shell (`layout/shell.component.ts`) reads `auth.user()` and:

- Filters the sidebar nav via `visibleLinks = computed(...)` against
  each `NavLink.roles` array
- Renders a different macro-context chip strip per role (sector growth
  for SME, availability for Expert, cohort coverage for Partner)
- Shows a persona label under the brand mark ("MSME intelligence" /
  "Expert practice" / "Partner cohort" / "Platform admin")

The login page (`features/auth/login.component.ts`) exposes a
**persona quick-pick** with five gradient cards — one click logs in as
the matching demo user.

---

## Angular version pinning

All `@angular/*` packages are pinned to `^21.2.10` and tooling
(`@angular/cli`, `@angular-devkit/build-angular`) to `^21.2.8`. If you
see TS2305 errors like:

```
error TS2305: Module '"@angular/common"' has no exported member 'ListenerOptions'
```

you have a mixed v17/v21 install. Fix:

```bash
rm -rf node_modules package-lock.json
npm install
```

`zone.js` is pinned to `~0.15.0` and TypeScript to `~5.9.0`, both
required by Angular 21.

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| `ListenerOptions` TS2305 errors during build | Mixed Angular versions | `rm -rf node_modules && npm install` |
| Blank dashboard, 401 in network tab | Backend not running, or JWT expired | Start backend, then re-login |
| CORS errors | Backend not running on `:5000` or CORS origin mismatch | Confirm `FLASK_RUN_PORT=5000` and `CORS_ORIGINS` in backend `.env` |
| Charts don't render | `ng2-charts` not registered | Already wired in `app.config.ts` — try `npm install` again |
| Tailwind classes ignored | PostCSS / Tailwind config missing | Confirm `tailwind.config.js` and `postcss.config.js` exist at `frontend/` root |
