import { AnalyzeRiskService } from '../../services/analyze-risk/analyze-risk';
import { Component, ViewEncapsulation, inject } from '@angular/core';
import { ManageGraphService } from '../../services/manage-graph/manage-graph';
import { GraphViewComponent } from './graph-view/graph-view';

@Component({
  selector: 'main[app-graph-workspace]',
  standalone: true,
  imports: [GraphViewComponent],
  templateUrl: './graph-workspace.html',
  styleUrl: './graph-workspace.scss',
  encapsulation: ViewEncapsulation.None,
  host: { class: 'graph__main' },
})
export class GraphWorkspaceComponent {
  readonly graph = inject(ManageGraphService);
  readonly scoreTone = inject(AnalyzeRiskService).classifyScore;
  readonly number = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

}
