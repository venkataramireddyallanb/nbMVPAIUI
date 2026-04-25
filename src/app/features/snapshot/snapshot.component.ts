import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '@core/services/api.service';
import { Snapshot } from '@core/models/api.models';

/**
 * W0.0 Instant Snapshot — 60-second read, zero input, read-only.
 * Fetches once, renders prose + three ranked initiatives.
 */
@Component({
  selector: 'nb-snapshot',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (snap(); as s) {
      <div class="max-w-4xl mx-auto space-y-6">
        <div>
          <div class="text-xs uppercase tracking-[.25em] text-midnight-500">
            Instant Snapshot · read-only
          </div>
          <h1 class="font-display text-4xl mt-1">{{ s.sector_name }}</h1>
          <div class="mt-2 flex flex-wrap gap-2">
            <span class="nb-chip bg-midnight-100 text-midnight-700">
              Growth {{ s.macro_context.sector_growth_pct_yoy }}% YoY
            </span>
            <span class="nb-chip bg-amber_ink-100 text-amber_ink-700">
              ROIC median {{ s.macro_context.roic_median_pct }}%
            </span>
          </div>
        </div>

        <article class="nb-card p-8 whitespace-pre-wrap leading-relaxed text-midnight-800">{{ s.narrative }}</article>

        <div class="nb-card p-6">
          <div class="font-display text-lg mb-4">Three highest-ROIC opportunities</div>
          <ol class="space-y-4">
            @for (i of s.top_initiatives; track i.title) {
              <li class="flex gap-4">
                <div class="font-mono text-sm text-midnight-400 pt-0.5">#{{ $index + 1 }}</div>
                <div class="flex-1">
                  <div class="font-medium">{{ i.title }}</div>
                  <div class="text-xs text-midnight-500 mt-0.5">
                    {{ i.transformation_type }} ·
                    target {{ i.target_dimension }} ·
                    +{{ i.roic_impact_bps }} bps · {{ i.horizon_months }} mo
                    <span class="ml-1">[{{ i.evidence_tier }}]</span>
                  </div>
                </div>
              </li>
            }
          </ol>
        </div>
      </div>
    } @else if (error()) {
      <div class="text-danger">{{ error() }}</div>
    } @else {
      <div class="text-midnight-500">Loading snapshot…</div>
    }
  `,
})
export class SnapshotComponent {
  private route = inject(ActivatedRoute);
  private api = inject(ApiService);

  snap = signal<Snapshot | null>(null);
  error = signal<string | null>(null);

  constructor() {
    const code = this.route.snapshot.paramMap.get('sectorCode') ?? 'manufacturing';
    this.api.getSnapshot(code).subscribe({
      next: (s) => this.snap.set(s),
      error: (e) => this.error.set(e?.error?.message ?? 'Failed to load snapshot'),
    });
  }
}
