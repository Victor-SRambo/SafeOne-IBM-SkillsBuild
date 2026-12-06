import { AnalyzeRiskService } from '../../../services/analyze-risk/analyze-risk';
import { Component, Input, inject } from '@angular/core';
import { ManageGraphService } from '../../../services/manage-graph/manage-graph';
import { ManageConsoleStateService } from '../../../services/manage-console-state/manage-console-state';

@Component({
  selector: 'div[app-priority-queue]',
  standalone: true,
  templateUrl: './priority-queue.html',
  styleUrl: './priority-queue.scss',
  host: { id: 'panel-queue', '[hidden]': '!active' },
})
export class PriorityQueueComponent {
  @Input() active = false;
  readonly graph = inject(ManageGraphService);
  private readonly consoleView = inject(ManageConsoleStateService);
  readonly queue = this.consoleView.queue;
  readonly queueError = this.consoleView.queueError;
  readonly scoreTone = inject(AnalyzeRiskService).classifyScore;
  readonly number = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
}
