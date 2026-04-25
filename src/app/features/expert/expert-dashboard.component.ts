import { CommonModule, DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '@core/services/api.service';
import { AuthService } from '@core/services/auth.service';
import { ExpertLead } from '@core/models/api.models';

/**
 * Expert "My Pipeline" — every charter where the caller is in the top-3.
 * Sorted by rank position; status chip surfaces gate state.
 */
@Component({
  selector: 'nb-expert-dashboard',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterLink],
  template: `
    <div class="space-y-6">
      <div class="flex items-end justify-between">
        <div>
          <div class="text-xs uppercase tracking-[.25em] text-midnight-500">
            Expert practice
          </div>
          <h1 class="font-display text-4xl mt-1">
            Welcome back, {{ firstName() }}.
          </h1>
          <p class="text-midnight-500 mt-2">
            Your pipeline — every SME charter where you've been shortlisted.
          </p>
        </div>
        <div class="flex gap-2">
          <a routerLink="/expert/profile" class="nb-btn-secondary">My Profile</a>
          <a routerLink="/expert/outcomes" class="nb-btn-primary">Outcomes</a>
        </div>
      </div>

      <!-- Pipeline KPIs -->
      <div class="grid grid-cols-4 gap-4">
        <div class="nb-card p-5">
          <div class="text-xs text-midnight-500 uppercase tracking-wider">Open leads</div>
          <div class="text-3xl font-display mt-1">{{ openLeads() }}</div>
          <div class="text-xs text-midnight-400 mt-1">awaiting Gate 1</div>
        </div>
        <div class="nb-card p-5">
          <div class="text-xs text-midnight-500 uppercase tracking-wider">Approved</div>
          <div class="text-3xl font-display mt-1">{{ approvedLeads() }}</div>
          <div class="text-xs text-midnight-400 mt-1">charter signed</div>
        </div>
        <div class="nb-card p-5">
          <div class="text-xs text-midnight-500 uppercase tracking-wider">In delivery</div>
          <div class="text-3xl font-display mt-1">{{ inDeliveryLeads() }}</div>
          <div class="text-xs text-midnight-400 mt-1">milestones running</div>
        </div>
        <div class="nb-card p-5">
          <div class="text-xs text-midnight-500 uppercase tracking-wider">Avg fit</div>
          <div class="text-3xl font-display mt-1">{{ avgFit() }}</div>
          <div class="text-xs text-midnight-400 mt-1">rank-weighted</div>
        </div>
      </div>

      <!-- Pipeline table -->
      <div class="nb-card p-6">
        <div class="flex items-center justify-between mb-4">
          <div class="font-display text-lg">Pipeline</div>
          <span class="text-xs text-midnight-500">top-3 only · ranker output</span>
        </div>
        @if (loading()) {
          <div class="text-midnight-500">Loading pipeline…</div>
        } @else if (leads().length === 0) {
          <div class="text-midnight-500 py-10 text-center">
            No leads yet. Complete your profile to start showing up in match shortlists.
          </div>
        } @else {
          <table class="w-full text-sm">
            <thead class="text-left text-midnight-500 text-xs uppercase">
              <tr>
                <th class="pb-2">#</th>
                <th class="pb-2">Charter</th>
                <th class="pb-2">Firm</th>
                <th class="pb-2">Sector</th>
                <th class="pb-2">Fit</th>
                <th class="pb-2">Why</th>
                <th class="pb-2">Status</th>
                <th class="pb-2">Created</th>
              </tr>
            </thead>
            <tbody>
              @for (l of leads(); track l.charter_id) {
                <tr class="border-t border-midnight-100">
                  <td class="py-2.5 font-mono">#{{ l.rank_position }}</td>
                  <td class="py-2.5 font-medium">{{ l.charter_title }}</td>
                  <td class="py-2.5">{{ l.firm_name }}</td>
                  <td class="py-2.5 text-midnight-500">{{ l.firm_sector }} · {{ l.firm_state }}</td>
                  <td class="py-2.5 font-mono">{{ (l.fit_score * 100).toFixed(0) }}</td>
                  <td class="py-2.5">
                    @for (c of l.reason_codes; track c) {
                      <span class="nb-chip bg-amber_ink-100 text-amber_ink-700 mr-1 mb-1 inline-block">
                        {{ c.replaceAll('_', ' ') }}
                      </span>
                    }
                  </td>
                  <td class="py-2.5">
                    <span [class]="statusClass(l.charter_status)">
                      {{ l.charter_status }}
                    </span>
                  </td>
                  <td class="py-2.5 text-xs text-midnight-500">
                    {{ l.created_at | date:'mediumDate' }}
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
export class ExpertDashboardComponent {
  private api = inject(ApiService);
  private auth = inject(AuthService);

  loading = signal(true);
  leads = signal<ExpertLead[]>([]);

  firstName = computed(() => (this.auth.user()?.full_name ?? 'there').split(' ')[0]);

  openLeads = computed(() =>
    this.leads().filter(l =>
      l.charter_status === 'draft' || l.charter_status === 'pending_approval').length);
  approvedLeads = computed(() =>
    this.leads().filter(l => l.charter_status === 'approved').length);
  inDeliveryLeads = computed(() =>
    this.leads().filter(l => l.charter_status === 'in_delivery').length);

  avgFit = computed(() => {
    const ls = this.leads();
    if (!ls.length) return '—';
    const mean = ls.reduce((a, b) => a + b.fit_score, 0) / ls.length;
    return (mean * 100).toFixed(0);
  });

  constructor() {
    this.api.listMyLeads().subscribe({
      next: (rows) => this.leads.set(rows),
      complete: () => this.loading.set(false),
      error: () => this.loading.set(false),
    });
  }

  statusClass(s: string): string {
    const base = 'nb-chip ';
    switch (s) {
      case 'approved':       return base + 'bg-success/15 text-success';
      case 'in_delivery':    return base + 'bg-midnight-200 text-midnight-800';
      case 'completed':      return base + 'bg-evidence-L4/15 text-evidence-L4';
      case 'cancelled':      return base + 'bg-danger/15 text-danger';
      default:               return base + 'bg-amber_ink-100 text-amber_ink-700';
    }
  }
}
