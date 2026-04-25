import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ApiService } from '@core/services/api.service';
import { BenchmarkGate } from '@core/models/api.models';

/**
 * DDExpert v3.1 Table 5 — Benchmark Family.
 *
 * The seven promotion gates that every rule→model→LLM→agent crossing
 * must clear before shipping. The corpus is frozen, versioned, and
 * withheld from all training runs (§6.6).
 */
@Component({
  selector: 'nb-benchmarks',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="max-w-6xl mx-auto space-y-6">
      <header>
        <div class="text-xs uppercase tracking-[.3em] text-midnight-500">
          DDExpert v3.1 · Table 5
        </div>
        <h1 class="font-display text-4xl mt-2">Benchmark family</h1>
        <p class="text-midnight-500 mt-2 max-w-3xl">
          Every promotion (rule → model → LLM → agent) must clear the
          named benchmark gate before shipping. The corpus is frozen,
          versioned, and withheld from all training runs.
        </p>
      </header>

      <div class="nb-card p-6">
        @if (loading()) {
          <div class="text-midnight-500">Loading benchmark catalogue…</div>
        } @else {
          <table class="w-full text-sm">
            <thead class="text-left text-midnight-500 text-xs uppercase">
              <tr>
                <th class="pb-2">Output type</th>
                <th class="pb-2">Benchmark kind</th>
                <th class="pb-2">Target bar</th>
                <th class="pb-2">Promotion gate for</th>
              </tr>
            </thead>
            <tbody>
              @for (b of gates(); track b.output_type) {
                <tr class="border-t border-midnight-100 align-top">
                  <td class="py-3 font-medium">{{ b.output_type }}</td>
                  <td class="py-3 text-midnight-700">{{ b.benchmark_kind }}</td>
                  <td class="py-3">
                    <span class="nb-chip bg-amber_ink-100 text-amber_ink-700 font-mono">
                      {{ b.target_bar }}
                    </span>
                  </td>
                  <td class="py-3 text-xs text-midnight-500">
                    {{ b.promotion_gate_for }}
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>

      <div class="nb-card p-6 text-xs text-midnight-600 leading-relaxed">
        <span class="font-medium text-midnight-900">§6.6 invariants:</span>
        the benchmark corpus is frozen, versioned, and withheld from all
        training runs. The panel mixes advisors (half) and operators
        (half); rotates every two annual cycles. Published annually as
        the Benchmark White Paper.
      </div>
    </div>
  `,
})
export class BenchmarksComponent {
  private api = inject(ApiService);

  loading = signal(true);
  gates = signal<BenchmarkGate[]>([]);

  constructor() {
    this.api.listBenchmarks().subscribe({
      next: (g) => this.gates.set(g),
      complete: () => this.loading.set(false),
      error: () => this.loading.set(false),
    });
  }
}
