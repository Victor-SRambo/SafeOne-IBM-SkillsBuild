import { Component, inject } from '@angular/core';
import { ManageConsoleStateService } from '../../../../../services/manage-console-state/manage-console-state.ts';
@Component({
  selector: 'app-med-tab',
  standalone: true,
  templateUrl: './med-tab.html',
  styleUrl: './med-tab.scss',
})
export class MedTabComponent {
  readonly data = inject(ManageConsoleStateService).med;

  public segmentOffset(segments: { width: number }[], index: number): number {
    return segments.slice(0, index).reduce((sum, segment) => sum + segment.width, 0);
  }
}
