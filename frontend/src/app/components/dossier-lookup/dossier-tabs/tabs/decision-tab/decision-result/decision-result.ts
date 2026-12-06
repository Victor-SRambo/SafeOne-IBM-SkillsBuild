import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { ManageDecisionWorkflowService } from '../../../../../../services/manage-decision-workflow/manage-decision-workflow';
import { DecisionNotificationsComponent } from '../decision-notifications/decision-notifications';

@Component({
  selector: 'app-decision-result',
  standalone: true,
  imports: [DecisionNotificationsComponent],
  templateUrl: './decision-result.html',
  styleUrl: './decision-result.scss',
})
export class DecisionResultComponent {
  readonly panel = inject(ManageDecisionWorkflowService);
  private readonly complaintInput = viewChild<ElementRef<HTMLTextAreaElement>>('complaintMessage');
  readonly money = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
  readonly number = new Intl.NumberFormat('pt-BR', {
    maximumFractionDigits: 1,
  });

  public toggleComplaint(): void {
    this.panel.complaintVisible.update((visible) => !visible);
    if (this.panel.complaintVisible()) requestAnimationFrame(() => this.complaintInput()?.nativeElement.focus());
  }

  public time(value: string): string {
    return value
      ? new Date(value).toLocaleTimeString('pt-BR', {
          hour: '2-digit',
          minute: '2-digit',
        })
      : '—';
  }

  public entries(value: Record<string, number> | null | undefined): [string, number][] {
    return Object.entries(value || {});
  }

  public changeEntries(
    value: Record<string, { before: number; after: number }> | null | undefined,
  ): [string, { before: number; after: number }][] {
    return Object.entries(value || {});
  }

  public weightLabel(weights: { signal: string; label: string }[], key: string): string {
    return weights.find((item) => item.signal === key)?.label || key;
  }
}
