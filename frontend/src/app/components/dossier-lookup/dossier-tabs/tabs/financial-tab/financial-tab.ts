import { Component, inject } from '@angular/core';
import { ManageConsoleStateService } from '../../../../../services/manage-console-state/manage-console-state.ts';

@Component({
  selector: 'app-financial-tab',
  standalone: true,
  templateUrl: './financial-tab.html',
  styleUrl: './financial-tab.scss',
})
export class FinancialTabComponent {
  readonly data = inject(ManageConsoleStateService).financial;
}
