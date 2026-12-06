import { Component, inject } from '@angular/core';
import { ManageDecisionWorkflowService } from '../../../../../../services/manage-decision-workflow/manage-decision-workflow';

@Component({
  selector: 'app-decision-notifications',
  standalone: true,
  templateUrl: './decision-notifications.html',
  styleUrl: './decision-notifications.scss',
})
export class DecisionNotificationsComponent {
  readonly panel = inject(ManageDecisionWorkflowService);

  public async copyNotices(): Promise<void> {
    const content = this.panel.view()?.desk.notifications?.display_text || '';
    if (!navigator.clipboard) {
      this.panel.setMessage('Área de transferência indisponível neste navegador.', true);
      return;
    }
    try {
      await navigator.clipboard.writeText(content);
      this.panel.setMessage('Avisos copiados.');
    } catch {
      this.panel.setMessage('Não foi possível copiar os avisos.', true);
    }
  }
}
