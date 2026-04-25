import { Component, Input } from '@angular/core';
import { EvidenceTier } from '@core/models/api.models';

/**
 * The L-pill. Every score in the UI gets one so the user can trace the
 * evidence tier. Colour-coded via the Tailwind config's `evidence.*`
 * palette.
 */
@Component({
  selector: 'nb-evidence-pill',
  standalone: true,
  template: `<span [class]="'nb-pill-' + tier">{{ tier }}</span>`,
})
export class EvidencePillComponent {
  @Input({ required: true }) tier!: EvidenceTier;
}
