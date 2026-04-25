import { CommonModule } from '@angular/common';
import { Component, Input, computed, signal } from '@angular/core';

/**
 * SVG radial gauge for the composite 0..100 score.
 *
 * Pure SVG — no chart library — so the render is crisp at every zoom and
 * works even with JS-stripped mail clients if we ever embed a snapshot.
 * Arc length is 270° (from 135° to 45° around the clock).
 */
@Component({
  selector: 'nb-score-gauge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="relative w-full aspect-square max-w-[260px] mx-auto">
      <svg viewBox="0 0 100 100" class="w-full h-full -rotate-[135deg]">
        <!-- Track -->
        <circle cx="50" cy="50" r="42" fill="none"
                stroke="rgb(var(--nb-track, 238 241 250))"
                stroke-width="8" stroke-dasharray="198 99"
                class="text-midnight-100" />
        <!-- Value arc -->
        <circle cx="50" cy="50" r="42" fill="none"
                stroke="url(#nb-g)" stroke-width="8" stroke-linecap="round"
                [attr.stroke-dasharray]="arc() + ' ' + (297 - arc())" />
        <defs>
          <linearGradient id="nb-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%"  stop-color="#1b2c69" />
            <stop offset="60%" stop-color="#2f4cb6" />
            <stop offset="100%" stop-color="#d9a13b" />
          </linearGradient>
        </defs>
      </svg>
      <div class="absolute inset-0 flex flex-col items-center justify-center">
        <div class="font-display text-6xl text-midnight-900">{{ value }}</div>
        <div class="text-xs uppercase tracking-widest text-midnight-500 mt-1">
          {{ band }}
        </div>
      </div>
    </div>
  `,
})
export class ScoreGaugeComponent {
  @Input({ required: true }) value: number = 0;
  @Input() band: string = '';

  arc = computed(() => {
    // Total arc is 297 units (3/4 of the 396 circumference approx).
    const clamped = Math.max(0, Math.min(100, this.value));
    return (clamped / 100) * 297;
  });
}
