import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '@core/services/api.service';
import {
  Band,
  CohortBenchmark,
  CohortDistribution,
  DimensionCode,
} from '@core/models/api.models';

const SECTORS = [
  'manufacturing', 'pharma', 'textile', 'automotive',
  'agro', 'services', 'it', 'distribution',
] as const;

const BAND_ORDER: Band[] = ['Legacy', 'Siloed', 'Strategic', 'Future-Ready'];

const BAND_COLOR: Record<Band, string> = {
  'Legacy':       '#9ca3af',   // grey
  'Siloed':       '#d9a13b',   // amber
  'Strategic':    '#2f4cb6',   // midnight
  'Future-Ready': '#2f9e68',   // green
};

/**
 * Partner cohort dashboard.
 *
 * Sector picker drives two live queries:
 *   1. /partner/cohort/{sector}              — medians + per-dim
 *   2. /partner/cohort/{sector}/distribution — band histogram
 *
 * Both respect the min-20 PII guard — when n<20 the UI shows a masked
 * state with a clear explanation instead of fabricating numbers.
 */
@Component({
  selector: 'nb-partner',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="max-w-6xl mx-auto space-y-6">
      <header class="flex items-end justify-between">
        <div>
          <div class="text-xs uppercase tracking-[.25em] text-midnight-500">
            Partner cohort
          </div>
          <h1 class="font-display text-4xl mt-1">Cohort benchmarks</h1>
          <p class="text-midnight-500 mt-2">
            Medians + band distribution across MSMEs in the selected
            sector. No PII. Exposure requires a cohort of at least 20.
          </p>
        </div>
        <div>
          <label class="text-xs uppercase tracking-wider text-midnight-600">
            Sector
          </label>
          <select class="nb-input mt-1 w-60"
                  [(ngModel)]="sector"
                  (ngModelChange)="reload()">
            @for (s of sectors; track s) {
              <option [value]="s">{{ s }}</option>
            }
          </select>
        </div>
      </header>

      <!-- Benchmark card + distribution chart row -->
      <div class="grid md:grid-cols-12 gap-6">
        <!-- Hero composite + dim medians -->
        <div class="nb-card p-6 md:col-span-5">
          @if (benchmark(); as b) {
            @if (b.is_exposed) {
              <div class="text-xs uppercase tracking-widest text-midnight-500">
                Median composite
              </div>
              <div class="text-6xl font-display text-midnight-900 mt-1">
                {{ b.median_composite }}
              </div>
              <div class="text-xs text-midnight-500 mt-1">
                across {{ b.n_firms }} firms in <span class="font-mono">{{ b.sector_code }}</span>
              </div>

              <div class="mt-6 space-y-2">
                <div class="text-xs uppercase tracking-widest text-midnight-500">
                  Median per dimension
                </div>
                @for (dim of dims; track dim) {
                  <div class="flex items-center gap-3">
                    <div class="w-7 text-[11px] font-mono text-midnight-500">
                      {{ dim }}
                    </div>
                    <div class="flex-1 h-2 rounded-full bg-midnight-100 overflow-hidden">
                      <div class="h-full bg-nb-gradient"
                           [style.width.%]="b.median_by_dimension[dim]"></div>
                    </div>
                    <div class="w-10 text-right font-mono text-sm">
                      {{ b.median_by_dimension[dim] }}
                    </div>
                  </div>
                }
              </div>
            } @else {
              <div class="py-6">
                <div class="nb-chip bg-amber_ink-100 text-amber_ink-700">
                  Masked — cohort size {{ b.n_firms }} &lt; 20
                </div>
                <div class="text-sm text-midnight-600 mt-3 leading-relaxed">
                  Exposure is suppressed until the cohort reaches 20 firms.
                  This keeps individual signals from leaking out of aggregates.
                </div>
              </div>
            }
          } @else if (loading()) {
            <div class="text-midnight-500">Loading cohort…</div>
          }
        </div>

        <!-- Band distribution -->
        <div class="nb-card p-6 md:col-span-7">
          <div class="flex items-center justify-between mb-4">
            <div class="font-display text-lg">Band distribution</div>
            @if (distribution(); as d) {
              <span class="text-xs text-midnight-500">
                n={{ d.n_firms }}
              </span>
            }
          </div>

          @if (distribution(); as d) {
            @if (d.is_exposed) {
              <!-- Stacked horizontal bar -->
              <div class="h-8 flex rounded-xl overflow-hidden">
                @for (b of sortedDistribution(d); track b.band) {
                  <div class="h-full flex items-center justify-center text-white text-xs font-mono"
                       [style.background]="color(b.band)"
                       [style.width.%]="b.pct"
                       [title]="b.band + ': ' + b.n_firms + ' firms (' + b.pct + '%)'">
                    @if (b.pct >= 6) { {{ b.pct }}% }
                  </div>
                }
              </div>

              <!-- Legend -->
              <div class="grid grid-cols-4 gap-3 mt-4">
                @for (b of sortedDistribution(d); track b.band) {
                  <div class="text-xs">
                    <div class="flex items-center gap-1.5">
                      <span class="w-2 h-2 rounded-full"
                            [style.background]="color(b.band)"></span>
                      <span class="font-medium">{{ b.band }}</span>
                    </div>
                    <div class="mt-0.5 text-midnight-500">
                      <span class="font-mono">{{ b.n_firms }}</span> firms ·
                      <span class="font-mono">{{ b.pct }}%</span>
                    </div>
                  </div>
                }
              </div>
            } @else {
              <div class="text-sm text-midnight-500 py-6">
                Distribution suppressed — cohort size {{ d.n_firms }} &lt; 20.
              </div>
            }
          }
        </div>
      </div>
    </div>
  `,
})
export class PartnerComponent {
  private api = inject(ApiService);

  sectors = SECTORS;
  dims: DimensionCode[] = ['S', 'O', 'SM', 'T', 'SK'];

  sector = signal<string>('manufacturing');
  loading = signal(true);
  benchmark = signal<CohortBenchmark | null>(null);
  distribution = signal<CohortDistribution | null>(null);

  constructor() { this.reload(); }

  reload(): void {
    this.loading.set(true);
    this.benchmark.set(null);
    this.distribution.set(null);
    const s = this.sector();
    this.api.getCohortBenchmark(s).subscribe({
      next: (b) => this.benchmark.set(b),
      complete: () => this.loading.set(false),
      error: () => this.loading.set(false),
    });
    this.api.getCohortDistribution(s).subscribe({
      next: (d) => this.distribution.set(d),
    });
  }

  sortedDistribution(d: CohortDistribution) {
    const rank = new Map(BAND_ORDER.map((b, i) => [b, i]));
    return [...d.distribution].sort(
      (a, b) => (rank.get(a.band) ?? 0) - (rank.get(b.band) ?? 0),
    );
  }

  color(b: Band): string { return BAND_COLOR[b]; }
}
