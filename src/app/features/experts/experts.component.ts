import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '@core/services/api.service';
import { Expert } from '@core/models/api.models';

/** Expert marketplace directory — searchable, sector-filterable. */
@Component({
  selector: 'nb-experts',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="max-w-6xl mx-auto space-y-6">
      <header class="flex items-end justify-between">
        <div>
          <div class="text-xs uppercase tracking-[.25em] text-midnight-500">
            Marketplace
          </div>
          <h1 class="font-display text-4xl mt-1">Expert directory</h1>
          <p class="text-midnight-500 mt-2">
            {{ filtered().length }} of {{ experts().length }} experts visible.
            Cross-tenant read — PII is never exposed.
          </p>
        </div>
        <div class="flex gap-3 items-end">
          <label class="block">
            <span class="text-xs uppercase tracking-wider text-midnight-600">Filter by sector</span>
            <select class="nb-input mt-1 w-44" [(ngModel)]="sectorFilter">
              <option value="">all sectors</option>
              @for (s of sectors; track s) { <option [value]="s">{{ s }}</option> }
            </select>
          </label>
          <label class="block">
            <span class="text-xs uppercase tracking-wider text-midnight-600">Search</span>
            <input type="text" class="nb-input mt-1 w-56" [(ngModel)]="search"
                   placeholder="name or headline" />
          </label>
        </div>
      </header>

      @if (loading()) {
        <div class="nb-card p-10 text-center text-midnight-500">
          Loading marketplace…
        </div>
      } @else if (filtered().length === 0) {
        <div class="nb-card p-10 text-center text-midnight-500">
          No experts match the filter.
        </div>
      } @else {
        <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          @for (e of filtered(); track e.id) {
            <article class="nb-card p-5 nb-card-hover">
              <div class="flex items-start gap-3">
                <div class="w-11 h-11 rounded-full bg-nb-gradient text-white
                            flex items-center justify-center font-display shrink-0">
                  {{ initials(e.display_name) }}
                </div>
                <div class="flex-1 min-w-0">
                  <div class="font-medium truncate">{{ e.display_name }}</div>
                  <div class="text-xs text-midnight-500 truncate">{{ e.headline }}</div>
                </div>
                @if (e.has_anchor_evidence) {
                  <span class="nb-chip bg-success/15 text-success text-[10px]">
                    anchor
                  </span>
                }
              </div>

              <div class="mt-4 space-y-1.5 text-[11px]">
                <div class="flex flex-wrap gap-1">
                  @for (c of e.expertise_codes.slice(0,3); track c) {
                    <span class="nb-chip bg-midnight-100 text-midnight-700 font-mono text-[10px]">
                      {{ c }}
                    </span>
                  }
                  @if (e.expertise_codes.length > 3) {
                    <span class="text-midnight-400 text-[10px]">
                      +{{ e.expertise_codes.length - 3 }}
                    </span>
                  }
                </div>
                <div class="text-midnight-500">
                  Sectors: {{ e.sector_codes.join(', ') || '—' }}
                </div>
                <div class="text-midnight-500">
                  States: {{ e.states_served.join(', ') || '—' }}
                </div>
                <div class="text-midnight-500">
                  Languages: {{ e.languages.join(', ') || '—' }}
                </div>
              </div>

              <div class="mt-4 pt-3 border-t border-midnight-100 flex items-center justify-between">
                <div class="text-[10px] uppercase tracking-widest text-midnight-500">
                  Availability
                </div>
                <div class="font-mono text-sm"
                     [class.text-success]="e.availability_score >= 0.8"
                     [class.text-amber_ink-700]="e.availability_score < 0.8 && e.availability_score >= 0.4"
                     [class.text-danger]="e.availability_score < 0.4">
                  {{ (e.availability_score * 100).toFixed(0) }}%
                </div>
              </div>
            </article>
          }
        </div>
      }
    </div>
  `,
})
export class ExpertsComponent {
  private api = inject(ApiService);

  sectors = ['manufacturing', 'pharma', 'textile', 'automotive',
             'agro', 'services', 'it', 'distribution'];

  loading = signal(true);
  experts = signal<Expert[]>([]);
  sectorFilter = '';
  search = '';

  filtered = computed(() => {
    const q = this.search.toLowerCase().trim();
    const s = this.sectorFilter;
    return this.experts().filter((e) => {
      if (s && !e.sector_codes.includes(s)) return false;
      if (q && !`${e.display_name} ${e.headline}`.toLowerCase().includes(q)) return false;
      return true;
    });
  });

  constructor() {
    this.api.listExperts().subscribe({
      next: (es) => this.experts.set(es),
      complete: () => this.loading.set(false),
      error: () => this.loading.set(false),
    });
  }

  initials(name: string): string {
    return (name || '').split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
  }
}
