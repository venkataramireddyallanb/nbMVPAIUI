import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ApiService } from '@core/services/api.service';
import { Scheme } from '@core/models/api.models';

/** Partner scheme registry — sortable table of applicable schemes. */
@Component({
  selector: 'nb-partner-schemes',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="max-w-6xl mx-auto space-y-6">
      <header>
        <div class="text-xs uppercase tracking-[.25em] text-midnight-500">
          Partner cohort
        </div>
        <h1 class="font-display text-4xl mt-1">Scheme registry</h1>
        <p class="text-midnight-500 mt-2">
          Applicable schemes and their windows. Stub in v5.0 — v5.1 wires
          this to the live PLI / GST / MCA feeds.
        </p>
      </header>

      <div class="nb-card p-6">
        @if (loading()) {
          <div class="text-midnight-500">Loading scheme registry…</div>
        } @else {
          <table class="w-full text-sm">
            <thead class="text-left text-midnight-500 text-xs uppercase">
              <tr>
                <th class="pb-2">Scheme</th>
                <th class="pb-2">Ministry</th>
                <th class="pb-2">Sectors</th>
                <th class="pb-2">Size bands</th>
                <th class="pb-2">Deadline</th>
                <th class="pb-2">Evidence</th>
              </tr>
            </thead>
            <tbody>
              @for (s of schemes(); track s.scheme_code) {
                <tr class="border-t border-midnight-100 align-top">
                  <td class="py-3">
                    <div class="font-medium">{{ s.scheme_name }}</div>
                    <div class="text-[11px] text-midnight-500 font-mono">{{ s.scheme_code }}</div>
                    <div class="text-xs text-midnight-600 mt-1 max-w-md">{{ s.summary }}</div>
                  </td>
                  <td class="py-3 text-xs text-midnight-700">{{ s.ministry }}</td>
                  <td class="py-3">
                    <div class="flex flex-wrap gap-1">
                      @for (c of s.applicable_sectors; track c) {
                        <span class="nb-chip bg-midnight-100 text-midnight-700 text-[10px]">
                          {{ c }}
                        </span>
                      }
                    </div>
                  </td>
                  <td class="py-3 text-xs font-mono text-midnight-600">
                    {{ s.applicable_size_bands.join(', ') }}
                  </td>
                  <td class="py-3 text-xs">
                    @if (s.deadline) {
                      <span [class.text-danger]="isOverdue(s.deadline)"
                            [class.text-midnight-700]="!isOverdue(s.deadline)"
                            class="font-mono">{{ s.deadline }}</span>
                    } @else {
                      <span class="text-midnight-400 italic">ongoing</span>
                    }
                  </td>
                  <td class="py-3">
                    <span [class]="'nb-pill-' + s.evidence_tier">{{ s.evidence_tier }}</span>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>
    </div>
  `,
})
export class PartnerSchemesComponent {
  private api = inject(ApiService);

  loading = signal(true);
  schemes = signal<Scheme[]>([]);

  constructor() {
    this.api.listSchemes().subscribe({
      next: (s) => this.schemes.set(s),
      complete: () => this.loading.set(false),
      error: () => this.loading.set(false),
    });
  }

  isOverdue(deadline: string): boolean {
    return new Date(deadline) < new Date();
  }
}
