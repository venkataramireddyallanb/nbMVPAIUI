import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '@core/services/api.service';
import { Expert, ExpertProfileInput } from '@core/models/api.models';

/**
 * Expert self-service profile editor.
 *
 * PUT /experts/me is create-or-update. First save creates the Expert
 * row (linked to a Person); subsequent saves patch. Fields feed the
 * Match Ranker directly: expertise, sector, language, geography.
 */
@Component({
  selector: 'nb-expert-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="max-w-3xl mx-auto space-y-6">
      <header>
        <div class="text-xs uppercase tracking-[.25em] text-midnight-500">
          Expert practice
        </div>
        <h1 class="font-display text-4xl mt-1">My profile</h1>
        <p class="text-midnight-500 mt-2">
          These fields feed the Match Ranker directly. Keep them fresh.
        </p>
      </header>

      <div class="nb-card p-8 space-y-5">
        <label class="block">
          <span class="text-xs uppercase tracking-wider text-midnight-600">
            Headline
          </span>
          <input class="nb-input mt-1" type="text" [(ngModel)]="form.headline"
                 placeholder="e.g. Operations & Lean specialist" />
        </label>

        <label class="block">
          <span class="text-xs uppercase tracking-wider text-midnight-600">
            Bio
          </span>
          <textarea class="nb-input mt-1 min-h-[100px]" [(ngModel)]="form.bio"
                    placeholder="Short professional bio (optional)"></textarea>
        </label>

        <div class="grid md:grid-cols-2 gap-4">
          <label class="block">
            <span class="text-xs uppercase tracking-wider text-midnight-600">
              Expertise codes (comma-separated)
            </span>
            <input class="nb-input mt-1 font-mono text-sm"
                   type="text"
                   [ngModel]="csvOf('expertise_codes')"
                   (ngModelChange)="setCsv('expertise_codes', $event)"
                   placeholder="ops.lean, ops.oee, finance.wc" />
          </label>
          <label class="block">
            <span class="text-xs uppercase tracking-wider text-midnight-600">
              Sector codes (comma-separated)
            </span>
            <input class="nb-input mt-1 font-mono text-sm"
                   type="text"
                   [ngModel]="csvOf('sector_codes')"
                   (ngModelChange)="setCsv('sector_codes', $event)"
                   placeholder="manufacturing, textile" />
          </label>
          <label class="block">
            <span class="text-xs uppercase tracking-wider text-midnight-600">
              Languages (comma-separated)
            </span>
            <input class="nb-input mt-1 text-sm"
                   type="text"
                   [ngModel]="csvOf('languages')"
                   (ngModelChange)="setCsv('languages', $event)"
                   placeholder="en, hi, gu" />
          </label>
          <label class="block">
            <span class="text-xs uppercase tracking-wider text-midnight-600">
              States served (comma-separated)
            </span>
            <input class="nb-input mt-1 text-sm"
                   type="text"
                   [ngModel]="csvOf('states_served')"
                   (ngModelChange)="setCsv('states_served', $event)"
                   placeholder="Maharashtra, Gujarat, Karnataka" />
          </label>
        </div>

        <label class="block">
          <span class="text-xs uppercase tracking-wider text-midnight-600">
            Availability ({{ (form.availability_score! * 100).toFixed(0) }}%)
          </span>
          <input type="range" min="0" max="1" step="0.05"
                 class="w-full accent-midnight-500 mt-2"
                 [(ngModel)]="form.availability_score" />
          <div class="text-[11px] text-midnight-500 mt-1">
            Feeds the 10% availability term in the Match Ranker.
          </div>
        </label>

        <div class="flex items-center gap-3 pt-2 border-t border-midnight-100">
          <button class="nb-btn-primary" (click)="save()" [disabled]="saving()">
            {{ saving() ? 'Saving…' : (hasProfile() ? 'Update profile' : 'Create profile') }}
          </button>
          @if (message(); as m) {
            <span class="text-sm"
                  [class.text-success]="!error()"
                  [class.text-danger]="error()">{{ m }}</span>
          }
        </div>
      </div>

      @if (profile(); as p) {
        <div class="nb-card p-6 text-xs">
          <div class="flex items-center gap-2">
            <span class="nb-chip"
                  [class.bg-success]="p.has_anchor_evidence"
                  [class.text-white]="p.has_anchor_evidence"
                  [class.bg-amber_ink-100]="!p.has_anchor_evidence"
                  [class.text-amber_ink-700]="!p.has_anchor_evidence">
              {{ p.has_anchor_evidence ? 'Anchor evidence present' : 'No anchor evidence yet' }}
            </span>
            <span class="text-midnight-500">
              — shortlists require ≥1 L0 or L3 anchor.
            </span>
          </div>
        </div>
      }
    </div>
  `,
})
export class ExpertProfileComponent {
  private api = inject(ApiService);

  profile = signal<Expert | null>(null);
  saving = signal(false);
  message = signal<string | null>(null);
  error = signal(false);

  form: ExpertProfileInput = {
    headline: '',
    bio: '',
    expertise_codes: [],
    sector_codes: [],
    languages: [],
    states_served: [],
    availability_score: 1.0,
  };

  hasProfile = computed(() => this.profile() !== null);

  constructor() {
    this.api.getMyExpertProfile().subscribe({
      next: (p) => {
        this.profile.set(p);
        this.form = {
          headline: p.headline ?? '',
          bio: '',
          expertise_codes: p.expertise_codes ?? [],
          sector_codes: p.sector_codes ?? [],
          languages: p.languages ?? [],
          states_served: p.states_served ?? [],
          availability_score: p.availability_score,
        };
      },
      // 404 = no profile yet — form stays at defaults, "Create profile".
      error: () => {},
    });
  }

  csvOf(key: keyof ExpertProfileInput): string {
    const v = this.form[key];
    return Array.isArray(v) ? v.join(', ') : '';
  }

  setCsv(key: keyof ExpertProfileInput, value: string): void {
    const arr = value.split(',').map((s) => s.trim()).filter((s) => s.length > 0);
    // @ts-expect-error narrowing
    this.form[key] = arr;
  }

  save(): void {
    this.saving.set(true);
    this.message.set(null);
    this.error.set(false);
    this.api.upsertMyExpertProfile(this.form).subscribe({
      next: (p) => {
        this.profile.set(p);
        this.message.set('Saved.');
      },
      error: (e) => {
        this.error.set(true);
        this.message.set(e?.error?.message ?? 'Save failed');
      },
      complete: () => this.saving.set(false),
    });
  }
}
