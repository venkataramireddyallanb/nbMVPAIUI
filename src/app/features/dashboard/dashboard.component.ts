import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ApiService } from '@core/services/api.service';
import { AuthService } from '@core/services/auth.service';
import { ScoreGaugeComponent } from '@shared/components/score-gauge.component';
import { RadarChartComponent } from '@shared/components/radar-chart.component';
import { DriverTreeComponent } from '@shared/components/driver-tree.component';
import { EvidencePillComponent } from '@shared/components/evidence-pill.component';
import { DimensionScore, DriverTree } from '@core/models/api.models';

/**
 * "Elegant and Bountiful" Dashboard.
 *
 * The home screen a signed-in SME owner sees. High-density by design:
 *   - Composite score gauge (hero)
 *   - 5-dimension radar
 *   - Driver tree preview (ROIC decomposition)
 *   - Evidence tier chips (L-pills) on every score
 *   - Charter & expert-match cards
 *   - Macro context strip lives in the shell (always visible)
 */
@Component({
  selector: 'nb-dashboard',
  standalone: true,
  imports: [
    CommonModule, RouterLink,
    ScoreGaugeComponent, RadarChartComponent, EvidencePillComponent,
    DriverTreeComponent,
  ],
  template: `
    <div class="space-y-8">
      <!-- Header row -->
      <div class="flex items-end justify-between">
        <div>
          <div class="text-xs uppercase tracking-[.25em] text-midnight-500">
            nicheBrains dashboard
          </div>
          <h1 class="font-display text-4xl mt-1">
            Welcome back, {{ firstName() }}.
          </h1>
          <p class="text-midnight-500 mt-1">
            Your last reading placed you in the
            <span class="nb-band-siloed">{{ currentBand() }}</span> band.
            Three evidenced moves sit below.
          </p>
        </div>
        <div class="flex gap-2">
          <a routerLink="/snapshot/manufacturing" class="nb-btn-secondary">
            Open Instant Snapshot
          </a>
          <a routerLink="/nra" class="nb-btn-primary">Start NRA</a>
        </div>
      </div>

      <!-- Top row: gauge + radar + driver tree -->
      <div class="grid grid-cols-12 gap-6">
        <div class="col-span-12 lg:col-span-4 nb-card p-6">
          <div class="flex items-center justify-between mb-4">
            <div class="font-display text-lg">Composite Score</div>
            <span class="text-xs text-midnight-500">[L2]</span>
          </div>
          <nb-score-gauge [value]="composite()" [band]="currentBand()" />
          <div class="text-xs text-midnight-500 mt-3 text-center">
            {{ scoreAsOf() }} · evidenced reading
          </div>
        </div>

        <div class="col-span-12 lg:col-span-5 nb-card p-6">
          <div class="flex items-center justify-between mb-4">
            <div class="font-display text-lg">Five-Dimension Readout</div>
            <span class="text-xs text-midnight-500">S · O · SM · T · SK</span>
          </div>
          <nb-radar-chart [scores]="dimensionScores()" />
        </div>

        <div class="col-span-12 lg:col-span-3 nb-card p-6">
          @if (driverTreeData(); as t) {
            <nb-driver-tree [data_]="t" />
          } @else {
            <div class="text-xs uppercase tracking-widest text-midnight-500 mb-3">
              Value creation · ROIC
            </div>
            <div class="text-sm text-midnight-500 mb-3">
              Add firm financials to see the driver tree.
            </div>
            @if (firmIdForLink(); as fid) {
              <a [routerLink]="['/firms', fid, 'financials']"
                 class="nb-btn-secondary text-xs">
                Add financials →
              </a>
            }
          }
        </div>
      </div>

      <!-- Dimension chips row with evidence tier pills -->
      <div class="nb-card p-6">
        <div class="font-display text-lg mb-4">Dimension evidence</div>
        <div class="grid grid-cols-5 gap-4">
          @for (d of dimensionScores(); track d.dimension_code) {
            <div class="p-4 rounded-2xl bg-midnight-50 border border-midnight-100">
              <div class="flex items-center justify-between">
                <div class="text-xs uppercase tracking-wider text-midnight-500">
                  {{ d.dimension_code }}
                </div>
                <nb-evidence-pill [tier]="d.evidence_tier" />
              </div>
              <div class="mt-2 text-3xl font-display text-midnight-900">
                {{ d.value }}
              </div>
              <div class="mt-1 text-[11px] text-midnight-500">
                raw {{ d.raw_sum }} / 32
              </div>
            </div>
          }
        </div>
      </div>

      <!-- Initiatives + expert matches -->
      <div class="grid grid-cols-12 gap-6">
        <div class="col-span-12 lg:col-span-7 nb-card p-6">
          <div class="flex items-center justify-between mb-4">
            <div class="font-display text-lg">Top 3 recommended initiatives</div>
            <span class="text-xs text-midnight-500">shortlist · ranker output</span>
          </div>
          <ol class="space-y-3">
            @for (i of topInitiatives(); track i.title) {
              <li class="flex items-start gap-4 p-3 rounded-xl hover:bg-midnight-50 transition">
                <div class="font-mono text-xs w-6 text-midnight-500 pt-1">
                  #{{ $index + 1 }}
                </div>
                <div class="flex-1">
                  <div class="font-medium text-midnight-900">{{ i.title }}</div>
                  <div class="text-xs text-midnight-500 mt-0.5">
                    {{ i.type }} · target {{ i.dim }} · +{{ i.roic }} bps ROIC ·
                    {{ i.horizon }} mo horizon <span class="ml-1">[L0b]</span>
                  </div>
                </div>
                <a class="nb-btn-secondary text-xs py-1.5" routerLink="/nra">Draft charter</a>
              </li>
            }
          </ol>
        </div>

        <div class="col-span-12 lg:col-span-5 nb-card p-6">
          <div class="flex items-center justify-between mb-4">
            <div class="font-display text-lg">Top 3 expert matches</div>
            <span class="text-xs text-midnight-500">fit score</span>
          </div>
          <ul class="space-y-3">
            @for (e of topExperts(); track e.name) {
              <li class="flex items-start gap-3 p-3 rounded-xl border border-midnight-100">
                <div class="w-10 h-10 rounded-full bg-nb-gradient text-white
                            flex items-center justify-center font-display">
                  {{ initials(e.name) }}
                </div>
                <div class="flex-1">
                  <div class="flex items-center justify-between">
                    <div class="font-medium">{{ e.name }}</div>
                    <span class="nb-chip bg-midnight-100 text-midnight-700">
                      {{ (e.fit * 100).toFixed(0) }}
                    </span>
                  </div>
                  <div class="flex flex-wrap gap-1 mt-1.5">
                    @for (c of e.codes; track c) {
                      <span class="nb-chip bg-amber_ink-100 text-amber_ink-700">{{ c }}</span>
                    }
                  </div>
                </div>
              </li>
            }
          </ul>
        </div>
      </div>
    </div>
  `,
})
export class DashboardComponent {
  private auth = inject(AuthService);
  private api = inject(ApiService);

  firstName = computed(() => (this.auth.user()?.full_name ?? 'there').split(' ')[0]);
  scoreAsOf = signal('as of yesterday');

  // In production these come from /api/v1/nra/:latest — seeded here so the
  // boilerplate renders before any real assessment exists.
  composite = signal<number>(58);
  currentBand = signal<string>('Siloed');

  dimensionScores = signal<DimensionScore[]>([
    { dimension_code: 'S',  value: 52, raw_sum: 21, evidence_tier: 'L1' },
    { dimension_code: 'O',  value: 62, raw_sum: 25, evidence_tier: 'L2' },
    { dimension_code: 'SM', value: 48, raw_sum: 19, evidence_tier: 'L0b' },
    { dimension_code: 'T',  value: 42, raw_sum: 17, evidence_tier: 'L1' },
    { dimension_code: 'SK', value: 58, raw_sum: 23, evidence_tier: 'L2' },
  ]);

  topInitiatives = signal([
    { title: 'Implement OEE programme on the binding line', type: 'Process', dim: 'O', roic: 180, horizon: 9 },
    { title: 'Consolidate vendor base & renegotiate MSME payment terms', type: 'Process', dim: 'O', roic: 120, horizon: 6 },
    { title: 'Roll out ERP-to-shopfloor data spine (MES-lite)', type: 'Digital', dim: 'T', roic: 95, horizon: 12 },
  ]);

  topExperts = signal([
    { name: 'Priya Rao',   fit: 0.84, codes: ['strong_expertise_match', 'sector_specialist'] },
    { name: 'Arjun Mehta', fit: 0.78, codes: ['sector_specialist', 'local_geography'] },
    { name: 'Neha Desai',  fit: 0.72, codes: ['language_match', 'immediately_available'] },
  ]);

  // Real driver-tree data — fetched from /firms/{id}/driver-tree.
  // Null until the first firm loads AND has FirmFinancials rows.
  driverTreeData = signal<DriverTree | null>(null);
  // Used by the "Add financials →" link in the empty state — real firm id.
  firmIdForLink = signal<string | null>(null);

  constructor() {
    // Fetch the first firm in the tenant, then its driver tree.
    this.api.listFirms().subscribe({
      next: (firms) => {
        if (firms[0]) {
          this.firmIdForLink.set(firms[0].id);
          this.api.getDriverTree(firms[0].id).subscribe({
            next: (t) => this.driverTreeData.set(t),
            // 404 / no financials yet → leave null so the empty state shows.
            error: () => this.driverTreeData.set(null),
          });
        }
      },
    });
  }

  initials(name: string): string {
    return name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
  }
}
