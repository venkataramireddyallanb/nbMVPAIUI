import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ApiService } from '@core/services/api.service';
import { ProductArchitecture } from '@core/models/api.models';

/**
 * Product & Data Architecture — living documentation.
 *
 * Sections:
 *   1. Clean layering (api → services → engines → agents → models)
 *   2. Entity grid with tenant-scoped chips + LIVE row counts
 *   3. Relationships (parent → child with cascade and kind)
 *   4. Wave → endpoint → (read/write) table mapping
 */
@Component({
  selector: 'nb-architecture',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (data(); as a) {
      <div class="space-y-10 max-w-7xl mx-auto">
        <header>
          <div class="text-xs uppercase tracking-[.3em] text-midnight-500">
            Product & Data Architecture
          </div>
          <h1 class="font-display text-4xl mt-2">Living blueprint</h1>
          <p class="text-midnight-500 mt-2 max-w-3xl">
            Row counts on the entity grid are live and scoped to your
            tenant — this is a document that refreshes itself as your
            platform fills up.
          </p>
        </header>

        <!-- 1. Clean layering -->
        <section class="nb-card p-6">
          <div class="flex items-end justify-between mb-4">
            <h2 class="font-display text-xl">Clean layering</h2>
            <span class="text-xs text-midnight-500">top-down dependency</span>
          </div>
          <ol class="space-y-3">
            @for (l of a.layers; track l.name; let i = $index) {
              <li class="flex gap-4 items-start">
                <div class="w-10 h-10 rounded-xl bg-nb-gradient text-white
                            flex items-center justify-center font-display shrink-0">
                  {{ i + 1 }}
                </div>
                <div class="flex-1">
                  <div class="font-display text-base">{{ l.name }}</div>
                  <div class="text-sm text-midnight-700 mt-0.5">
                    {{ l.responsibility }}
                  </div>
                  <div class="flex flex-wrap gap-1 mt-2">
                    @for (ex of l.examples; track ex) {
                      <span class="nb-chip bg-midnight-100 text-midnight-700 font-mono">
                        {{ ex }}
                      </span>
                    }
                  </div>
                </div>
              </li>
            }
          </ol>
        </section>

        <!-- 2. Entity grid with live counts -->
        <section>
          <div class="flex items-end justify-between mb-4">
            <h2 class="font-display text-xl">Domain entities</h2>
            <span class="text-xs text-midnight-500">
              {{ tenantScopedCount(a) }} tenant-scoped ·
              {{ a.entities.length - tenantScopedCount(a) }} reference
            </span>
          </div>
          <div class="grid md:grid-cols-3 lg:grid-cols-4 gap-3">
            @for (e of a.entities; track e.name) {
              <div class="nb-card p-4"
                   [class.border-midnight-300]="e.tenant_scoped"
                   [class.border-amber_ink-300]="!e.tenant_scoped">
                <div class="flex items-start justify-between">
                  <div>
                    <div class="font-display text-base">{{ e.name }}</div>
                    <div class="text-[11px] font-mono text-midnight-400">
                      {{ e.table }}
                    </div>
                  </div>
                  @if (e.tenant_scoped) {
                    <span class="nb-chip bg-midnight-100 text-midnight-700 text-[10px]">
                      tenant
                    </span>
                  } @else {
                    <span class="nb-chip bg-amber_ink-100 text-amber_ink-700 text-[10px]">
                      global
                    </span>
                  }
                </div>
                <div class="text-xs text-midnight-600 mt-2 leading-snug">
                  {{ e.purpose }}
                </div>
                <div class="mt-3 flex items-baseline gap-2">
                  <div class="font-mono text-2xl text-midnight-900">
                    {{ e.row_count }}
                  </div>
                  <div class="text-[10px] uppercase tracking-widest text-midnight-500">
                    rows
                  </div>
                </div>
              </div>
            }
          </div>
          <div class="text-xs text-midnight-500 mt-3">
            tenant-scoped rows counted for
            <span class="font-mono">your</span> tenant; reference rows are global.
          </div>
        </section>

        <!-- 3. Relationships -->
        <section class="nb-card p-6">
          <div class="flex items-end justify-between mb-4">
            <h2 class="font-display text-xl">Relationships</h2>
            <span class="text-xs text-midnight-500">parent → child</span>
          </div>
          <table class="w-full text-sm">
            <thead class="text-left text-midnight-500 text-xs uppercase">
              <tr>
                <th class="pb-2">Parent</th>
                <th class="pb-2"></th>
                <th class="pb-2">Child</th>
                <th class="pb-2">Kind</th>
                <th class="pb-2">Cascade</th>
                <th class="pb-2">Note</th>
              </tr>
            </thead>
            <tbody>
              @for (r of a.relationships; track $index) {
                <tr class="border-t border-midnight-100">
                  <td class="py-2 font-mono text-midnight-900">{{ r.parent }}</td>
                  <td class="py-2 text-midnight-400">→</td>
                  <td class="py-2 font-mono text-midnight-900">{{ r.child }}</td>
                  <td class="py-2">
                    <span class="nb-chip bg-midnight-100 text-midnight-700 text-[10px]">
                      {{ r.kind }}
                    </span>
                  </td>
                  <td class="py-2 font-mono text-[11px]"
                      [class.text-danger]="r.cascade === 'CASCADE'"
                      [class.text-amber_ink-700]="r.cascade === 'SET NULL'">
                    {{ r.cascade }}
                  </td>
                  <td class="py-2 text-midnight-500 text-xs">{{ r.note }}</td>
                </tr>
              }
            </tbody>
          </table>
        </section>

        <!-- 4. Wave → endpoint → table mapping -->
        <section class="nb-card p-6">
          <div class="flex items-end justify-between mb-4">
            <h2 class="font-display text-xl">Wave ↔ API ↔ tables</h2>
            <span class="text-xs text-midnight-500">what does each wave touch?</span>
          </div>
          <table class="w-full text-sm">
            <thead class="text-left text-midnight-500 text-xs uppercase">
              <tr>
                <th class="pb-2">Wave</th>
                <th class="pb-2">Endpoint</th>
                <th class="pb-2">Writes</th>
                <th class="pb-2">Reads</th>
              </tr>
            </thead>
            <tbody>
              @for (w of a.wave_mapping; track w.wave + w.endpoint) {
                <tr class="border-t border-midnight-100">
                  <td class="py-2.5 font-mono">
                    <span class="nb-chip bg-midnight-800 text-white text-[10px]">
                      {{ w.wave }}
                    </span>
                  </td>
                  <td class="py-2.5 font-mono text-midnight-700">{{ w.endpoint }}</td>
                  <td class="py-2.5">
                    @if (w.tables_written.length === 0) {
                      <span class="text-xs text-success italic">read-only</span>
                    } @else {
                      @for (t of w.tables_written; track t) {
                        <span class="nb-chip bg-danger/10 text-danger font-mono
                                     text-[10px] mr-1">{{ t }}</span>
                      }
                    }
                  </td>
                  <td class="py-2.5">
                    @for (t of w.tables_read; track t) {
                      <span class="nb-chip bg-midnight-100 text-midnight-700 font-mono
                                   text-[10px] mr-1">{{ t }}</span>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
          <div class="text-xs text-midnight-500 mt-3">
            Read-only rows prove non-writing invariants at a glance — e.g. the Instant Snapshot
            (W0.0) touches zero write tables, satisfying AC #9.
          </div>
        </section>
      </div>
    } @else if (error()) {
      <div class="text-danger">{{ error() }}</div>
    } @else {
      <div class="text-midnight-500 text-center py-20">Loading architecture…</div>
    }
  `,
})
export class ArchitectureComponent {
  private api = inject(ApiService);

  data = signal<ProductArchitecture | null>(null);
  error = signal<string | null>(null);

  constructor() {
    this.api.getProductArchitecture().subscribe({
      next: (d) => this.data.set(d),
      error: (e) => this.error.set(e?.error?.message ?? 'Failed to load architecture'),
    });
  }

  tenantScopedCount(a: ProductArchitecture): number {
    return a.entities.filter((e) => e.tenant_scoped).length;
  }
}
