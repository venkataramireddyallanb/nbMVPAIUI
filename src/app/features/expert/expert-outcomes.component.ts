import { CommonModule, DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ApiService } from '@core/services/api.service';
import { ExpertOutcome } from '@core/models/api.models';

/**
 * Expert outcomes — closed charters the caller delivered.
 * Each row surfaces the evidence grade (low/evidenced/proven) and delta %.
 */
@Component({
  selector: 'nb-expert-outcomes',
  standalone: true,
  imports: [CommonModule, DatePipe],
  template: `
    <div class="max-w-5xl mx-auto space-y-6">
      <header>
        <div class="text-xs uppercase tracking-[.25em] text-midnight-500">
          Expert practice
        </div>
        <h1 class="font-display text-4xl mt-1">Outcomes</h1>
        <p class="text-midnight-500 mt-2">
          Closed charters you delivered. Proven outcomes promote on the
          evidence ladder and feed sector-default uplifts in the next
          ranker run — the spec's "outputs as inputs" flywheel.
        </p>
      </header>

      <div class="nb-card p-6">
        @if (loading()) {
          <div class="text-midnight-500">Loading outcomes…</div>
        } @else if (outcomes().length === 0) {
          <div class="text-midnight-500 text-center py-10">
            No outcomes yet. Outcomes appear when charters you delivered
            are marked completed.
          </div>
        } @else {
          <table class="w-full text-sm">
            <thead class="text-left text-midnight-500 text-xs uppercase">
              <tr>
                <th class="pb-2">Charter</th>
                <th class="pb-2">Closed</th>
                <th class="pb-2">Evidence grade</th>
                <th class="pb-2">Delta</th>
                <th class="pb-2">Summary</th>
              </tr>
            </thead>
            <tbody>
              @for (o of outcomes(); track o.charter_id) {
                <tr class="border-t border-midnight-100 align-top">
                  <td class="py-3 font-medium">{{ o.charter_title }}</td>
                  <td class="py-3 text-midnight-500 text-xs">
                    {{ o.closed_at | date:'mediumDate' }}
                  </td>
                  <td class="py-3">
                    <span [class]="gradeClass(o.evidence_grade)">
                      {{ o.evidence_grade.replace('_', ' ') }}
                    </span>
                  </td>
                  <td class="py-3 font-mono"
                      [class.text-success]="o.delta_pct > 0"
                      [class.text-danger]="o.delta_pct < 0">
                    {{ o.delta_pct > 0 ? '+' : '' }}{{ o.delta_pct }}%
                  </td>
                  <td class="py-3 text-midnight-700 max-w-xl">{{ o.summary }}</td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>
    </div>
  `,
})
export class ExpertOutcomesComponent {
  private api = inject(ApiService);

  loading = signal(true);
  outcomes = signal<ExpertOutcome[]>([]);

  constructor() {
    this.api.listMyOutcomes().subscribe({
      next: (os) => this.outcomes.set(os),
      complete: () => this.loading.set(false),
      error: () => this.loading.set(false),
    });
  }

  gradeClass(g: string): string {
    const base = 'nb-chip font-mono text-[10px] ';
    switch (g) {
      case 'proven':        return base + 'bg-evidence-L4/15 text-evidence-L4';
      case 'evidenced':     return base + 'bg-evidence-L2/15 text-evidence-L2';
      case 'low_evidence':  return base + 'bg-evidence-L0b/15 text-evidence-L0b';
      default:              return base + 'bg-midnight-100 text-midnight-700';
    }
  }
}
