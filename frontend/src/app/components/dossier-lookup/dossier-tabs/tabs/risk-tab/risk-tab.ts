import { Component, inject } from '@angular/core';
import { ManageConsoleStateService } from '../../../../../services/manage-console-state/manage-console-state.ts';
@Component({
  selector: 'app-risk-tab',
  standalone: true,
  templateUrl: './risk-tab.html',
  styleUrl: './risk-tab.scss',
})
export class RiskTabComponent {
  private readonly view = inject(ManageConsoleStateService);
  readonly data = this.view.risk;
  readonly number = new Intl.NumberFormat('pt-BR', {
    maximumFractionDigits: 1,
  });

  public action(type: string, id?: string): void {
    this.view.dispatchRiskAction(type, id);
  }
}
