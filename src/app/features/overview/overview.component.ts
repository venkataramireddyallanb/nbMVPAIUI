import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ApiService } from '@core/services/api.service';
import { PlatformOverview, WaveStep } from '@core/models/api.models';

/**
 * Platform Overview — the single screen that explains nicheBrains.
 *
 * Shows:
 *   1. Hero — platform tagline + your persona + wave callout
 *   2. Three-sided platform cards (SME / Expert / Partner)
 *   3. Workflow strip W0.0 → W6 with "you are here" marker
 *   4. Spec invariants (what the platform refuses to compromise on)
 *   5. Evidence-tier ladder legend
 */
@Component({
  selector: 'nb-overview',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (data(); as o) {
      <div class="space-y-10 max-w-7xl mx-auto">
        <!-- Hero ------------------------------------------------------- -->
        <header class="nb-card p-10 bg-nb-gradient text-white">
          <div class="flex items-start justify-between gap-8">
            <div class="flex-1">
              <div class="text-xs uppercase tracking-[.3em] text-midnight-200">
                Platform overview · v{{ o.platform_version }}
              </div>
              <h1 class="font-display text-5xl mt-2 leading-tight">
                {{ o.platform_name }}
              </h1>
              <p class="text-midnight-100 mt-3 max-w-xl text-lg">
                {{ o.tagline }} A three-sided system for the
                ₹10–500 Cr Indian MSME, the practitioner who serves them,
                and the ecosystem that funds and grows them.
              </p>
            </div>

            <!-- "You are here" callout -->
            <div class="bg-white/10 backdrop-blur rounded-2xl p-5 min-w-[260px]
                        border border-white/15">
              <div class="text-[10px] uppercase tracking-widest text-midnight-200">
                You are
              </div>
              <div class="font-display text-xl mt-1">
                {{ personaName(o.you.persona) }}
              </div>
              <div class="text-xs text-midnight-200 mt-1 lowercase">
                role · {{ o.you.role }}
              </div>

              @if (o.you.current_wave) {
                <div class="mt-4 pt-4 border-t border-white/10">
                  <div class="text-[10px] uppercase tracking-widest text-midnight-200">
                    Current wave
                  </div>
                  <div class="font-display text-2xl mt-1">{{ o.you.current_wave }}</div>
                </div>
              }

              <div class="mt-4 pt-4 border-t border-white/10">
                <div class="text-[10px] uppercase tracking-widest text-midnight-200">
                  {{ o.you.headline_metric.label }}
                </div>
                <div class="font-display text-2xl mt-1 text-amber_ink-300">
                  {{ o.you.headline_metric.value }}
                </div>
              </div>
            </div>
          </div>
        </header>

        <!-- Three personas -------------------------------------------- -->
        <section>
          <div class="flex items-end justify-between mb-4">
            <h2 class="font-display text-2xl">Three sides of the platform</h2>
            <span class="text-xs text-midnight-500">
              your side is highlighted
            </span>
          </div>
          <div class="grid md:grid-cols-3 gap-5">
            @for (p of o.personas; track p.key) {
              <article class="nb-card p-6 nb-card-hover"
                       [class.ring-2]="p.key === o.you.persona"
                       [class.ring-midnight-500]="p.key === o.you.persona">
                <div class="flex items-center justify-between">
                  <div class="text-xs uppercase tracking-widest text-midnight-500">
                    {{ p.key }}
                  </div>
                  @if (p.key === o.you.persona) {
                    <span class="nb-chip bg-success/15 text-success">you</span>
                  }
                </div>
                <h3 class="font-display text-xl mt-2">{{ p.label }}</h3>
                <p class="text-sm text-midnight-600 italic mt-1">{{ p.tagline }}</p>
                <ul class="mt-4 space-y-2 text-sm text-midnight-700">
                  @for (v of p.value_props; track v) {
                    <li class="flex gap-2">
                      <span class="text-amber_ink-500 mt-0.5">›</span>
                      <span>{{ v }}</span>
                    </li>
                  }
                </ul>
              </article>
            }
          </div>
        </section>

        <!-- Workflow strip -------------------------------------------- -->
        <section>
          <div class="flex items-end justify-between mb-4">
            <h2 class="font-display text-2xl">End-to-end workflow</h2>
            <span class="text-xs text-midnight-500">
              W0.0 → W6 · "you are here" marked
            </span>
          </div>
          <div class="nb-card p-6 overflow-x-auto">
            <ol class="flex gap-3 min-w-max">
              @for (w of o.waves; track w.code) {
                <li class="w-44 flex-shrink-0 relative">
                  <div class="rounded-2xl p-4 border h-full transition"
                       [class.bg-midnight-800]="w.code === o.you.current_wave"
                       [class.text-white]="w.code === o.you.current_wave"
                       [class.border-midnight-800]="w.code === o.you.current_wave"
                       [class.bg-white]="w.code !== o.you.current_wave"
                       [class.border-midnight-100]="w.code !== o.you.current_wave">
                    <div class="text-[10px] uppercase tracking-widest opacity-70">
                      {{ w.code }}
                    </div>
                    <div class="font-display text-base mt-1 leading-tight">
                      {{ w.name }}
                    </div>
                    <div class="text-[11px] mt-2 opacity-80">
                      {{ w.summary }}
                    </div>
                    <div class="flex flex-wrap gap-1 mt-3">
                      @for (p of w.personas; track p) {
                        <span class="nb-chip text-[10px]"
                              [class.bg-amber_ink-300]="w.code === o.you.current_wave"
                              [class.text-midnight-900]="w.code === o.you.current_wave"
                              [class.bg-midnight-100]="w.code !== o.you.current_wave"
                              [class.text-midnight-700]="w.code !== o.you.current_wave">
                          {{ p }}
                        </span>
                      }
                    </div>
                  </div>
                  @if ($index < o.waves.length - 1) {
                    <div class="absolute top-1/2 -right-1.5 w-3 h-px bg-midnight-200"></div>
                  }
                </li>
              }
            </ol>
          </div>
        </section>

        <!-- Spec invariants ------------------------------------------- -->
        <section class="grid md:grid-cols-2 gap-6">
          <div class="nb-card p-6">
            <h2 class="font-display text-xl">Non-negotiables</h2>
            <p class="text-sm text-midnight-500 mt-1">
              Spec invariants the platform refuses to compromise on.
            </p>
            <ul class="mt-4 space-y-3">
              @for (inv of o.invariants; track inv.summary) {
                <li class="flex items-start gap-3 text-sm">
                  <span class="nb-chip bg-midnight-100 text-midnight-700 font-mono">
                    {{ inv.code }}
                  </span>
                  <div class="flex-1">
                    <div class="text-midnight-900">{{ inv.summary }}</div>
                    <div class="text-[11px] text-midnight-400 font-mono mt-0.5">
                      {{ inv.enforced_by }}
                    </div>
                  </div>
                </li>
              }
            </ul>
          </div>

          <div class="nb-card p-6">
            <h2 class="font-display text-xl">Evidence ladder</h2>
            <p class="text-sm text-midnight-500 mt-1">
              Every score, narrative, and outcome cites the L-tier of the
              evidence behind it. Higher = stronger.
            </p>
            <ul class="mt-4 space-y-2 text-sm">
              <li class="flex items-center gap-3">
                <span class="nb-pill-L0a">L0a</span>
                <span class="text-midnight-700">Owner opinion (subjective)</span>
              </li>
              <li class="flex items-center gap-3">
                <span class="nb-pill-L0b">L0b</span>
                <span class="text-midnight-700">Public sources (MCA, GST, news)</span>
              </li>
              <li class="flex items-center gap-3">
                <span class="nb-pill-L1">L1</span>
                <span class="text-midnight-700">Light artefacts (slides, decks)</span>
              </li>
              <li class="flex items-center gap-3">
                <span class="nb-pill-L2">L2</span>
                <span class="text-midnight-700">Internal docs (P&L, working capital)</span>
              </li>
              <li class="flex items-center gap-3">
                <span class="nb-pill-L3">L3</span>
                <span class="text-midnight-700">Audited / counter-signed</span>
              </li>
              <li class="flex items-center gap-3">
                <span class="nb-pill-L4">L4</span>
                <span class="text-midnight-700">Outcome-proven (measured delta)</span>
              </li>
            </ul>
          </div>
        </section>
      </div>
    } @else if (error()) {
      <div class="text-danger">{{ error() }}</div>
    } @else {
      <div class="text-midnight-500 text-center py-20">Loading platform overview…</div>
    }
  `,
})
export class OverviewComponent {
  private api = inject(ApiService);

  data = signal<PlatformOverview | null>(null);
  error = signal<string | null>(null);

  constructor() {
    this.api.getPlatformOverview().subscribe({
      next: (d) => this.data.set(d),
      error: (e) => this.error.set(e?.error?.message ?? 'Failed to load overview'),
    });
  }

  personaName(p: string): string {
    switch (p) {
      case 'sme':     return 'an SME owner / operator';
      case 'expert':  return 'an Expert practitioner';
      case 'partner': return 'an Ecosystem partner';
      case 'admin':   return 'a Platform admin';
      default:        return p;
    }
  }
}
