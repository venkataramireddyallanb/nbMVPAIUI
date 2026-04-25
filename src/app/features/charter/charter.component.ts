import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '@core/services/api.service';
import { Charter } from '@core/models/api.models';

/**
 * W1.5 — Charter approval screen.
 * Gate 1 sign-off. OWNER role only — enforced server-side.
 */
@Component({
  selector: 'nb-charter',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (charter(); as c) {
      <div class="max-w-4xl mx-auto space-y-6">
        <div>
          <div class="text-xs uppercase tracking-[.25em] text-midnight-500">
            Charter · Gate 1 approval
          </div>
          <h1 class="font-display text-4xl mt-1">{{ c.title }}</h1>
          <div class="mt-2"><span class="nb-chip bg-amber_ink-100 text-amber_ink-700">
            {{ c.status }}
          </span></div>
        </div>

        <section class="nb-card p-6 grid md:grid-cols-2 gap-6">
          <div>
            <h3 class="font-display text-base mb-1">Purpose</h3>
            <p class="text-sm text-midnight-700 whitespace-pre-wrap">{{ c.purpose }}</p>
          </div>
          <div>
            <h3 class="font-display text-base mb-1">Scope</h3>
            <p class="text-sm text-midnight-700">{{ c.scope }}</p>
          </div>
          <div>
            <h3 class="font-display text-base mb-1">Success metrics</h3>
            <ul class="text-sm text-midnight-700 list-disc pl-5">
              @for (m of c.success_metrics; track m.name) {
                <li>{{ m.name }} — target {{ m.target ?? '—' }} {{ m.unit ?? '' }}</li>
              }
            </ul>
          </div>
          <div>
            <h3 class="font-display text-base mb-1">90-day milestones</h3>
            <ol class="text-sm text-midnight-700 list-decimal pl-5">
              @for (ms of c.milestones_summary; track ms.name) {
                <li>{{ ms.name }} <span class="text-midnight-400">(~{{ ms.due_in_days }} d)</span></li>
              }
            </ol>
          </div>
          <div>
            <h3 class="font-display text-base mb-1">Risks</h3>
            <ul class="text-sm text-midnight-700 list-disc pl-5">
              @for (r of c.risks; track r) { <li>{{ r }}</li> }
            </ul>
          </div>
          <div>
            <h3 class="font-display text-base mb-1">Required skills & Budget</h3>
            <div class="text-sm text-midnight-700">{{ (c.required_skills || []).join(', ') }}</div>
            <div class="text-sm text-midnight-900 font-mono mt-1">
              ₹ {{ c.budget_inr | number:'1.0-0' }}
            </div>
          </div>
        </section>

        <div class="flex gap-3">
          <button class="nb-btn-primary" (click)="approve()" [disabled]="c.status === 'approved'">
            {{ c.status === 'approved' ? 'Approved · Gate 1 signed' : 'Approve · Gate 1 sign-off' }}
          </button>
          <span class="text-xs text-midnight-500 self-center">
            Only the Owner can sign. Agents never approve, pay, or commit.
          </span>
        </div>
      </div>
    }
  `,
})
export class CharterComponent {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);

  charter = signal<Charter | null>(null);

  constructor() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) this.api.getCharter(id).subscribe((c) => this.charter.set(c));
  }

  approve(): void {
    const c = this.charter();
    if (!c) return;
    this.api.approveCharter(c.id).subscribe((updated) => this.charter.set(updated));
  }
}
