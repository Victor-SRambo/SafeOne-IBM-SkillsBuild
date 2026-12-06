import { Component, inject } from '@angular/core';
import { ManageDecisionWorkflowService } from '../../../../../../services/manage-decision-workflow/manage-decision-workflow';

@Component({
  selector: 'app-decision-actions',
  standalone: true,
  templateUrl: './decision-actions.html',
  styleUrl: './decision-actions.scss',
})
export class DecisionActionsComponent {
  readonly panel = inject(ManageDecisionWorkflowService);
  readonly money = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

  public toggleActionRow(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (target.closest('input[type="checkbox"]')) return;
    (event.currentTarget as HTMLElement).querySelector<HTMLInputElement>('input[type="checkbox"]')?.click();
  }
}
