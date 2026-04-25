import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '@core/services/api.service';
import { PrescreenerResult } from '@core/models/api.models';

@Component({
  selector: 'nb-prescreener',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="max-w-3xl mx-auto space-y-6">
      <div>
        <div class="text-xs uppercase tracking-[.25em] text-midnight-500">W0.1</div>
        <h1 class="font-display text-4xl mt-1">Six-question pre-screener</h1>
        <p class="text-midnight-500 mt-2">
          A quick indicative reading. Confidence is intentionally low — the full
          40-question NRA returns an evidenced reading.
        </p>
      </div>

      <div class="nb-card p-6 space-y-5">
        @for (q of questions; track q.id; let i = $index) {
          <div>
            <div class="flex justify-between items-baseline">
              <div class="font-medium">{{ i + 1 }}. {{ q.text }}</div>
              <div class="text-xs text-midnight-500">{{ answers[i] }} / 4</div>
            </div>
            <input type="range" min="0" max="4" step="1"
                   [(ngModel)]="answers[i]" class="w-full accent-midnight-500 mt-2" />
          </div>
        }
        <button class="nb-btn-primary" (click)="submit()" [disabled]="loading()">
          {{ loading() ? 'Scoring…' : 'Get probable band' }}
        </button>
      </div>

      @if (result(); as r) {
        <div class="nb-card p-6">
          <div class="text-xs uppercase tracking-widest text-midnight-500">Result</div>
          <div class="font-display text-3xl mt-1">
            {{ r.probable_band }}
            <span class="text-midnight-400 text-2xl ml-2">· {{ r.probable_score }}</span>
          </div>
          <div class="text-xs text-midnight-500 mt-1">confidence: {{ r.confidence }} · [L0a]</div>
        </div>
      }
    </div>
  `,
})
export class PrescreenerComponent {
  private api = inject(ApiService);

  questions = [
    { id: 1, text: 'We have a written, review-every-quarter strategy.' },
    { id: 2, text: 'Operations have documented SOPs and KPIs.' },
    { id: 3, text: 'We know our customer acquisition cost by channel.' },
    { id: 4, text: 'Finance, sales and ops run on a shared data spine.' },
    { id: 5, text: 'Succession & role-ladder clarity for key functions.' },
    { id: 6, text: 'We measure ROI on every capex above ₹25L.' },
  ];
  answers = [2, 2, 2, 2, 2, 2];

  loading = signal(false);
  result = signal<PrescreenerResult | null>(null);

  submit(): void {
    this.loading.set(true);
    this.api.runPrescreener(this.answers).subscribe({
      next: (r) => this.result.set(r),
      complete: () => this.loading.set(false),
      error: () => this.loading.set(false),
    });
  }
}
