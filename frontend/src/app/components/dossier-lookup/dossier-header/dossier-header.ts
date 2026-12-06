import { Component, inject } from '@angular/core';
import { ManageConsoleStateService } from '../../../services/manage-console-state/manage-console-state';
import { AnalyzeRiskService } from '../../../services/analyze-risk/analyze-risk';

@Component({
  selector: 'header[app-dossier-header]',
  standalone: true,
  templateUrl: './dossier-header.html',
  styleUrl: './dossier-header.scss',
})
export class DossierHeaderComponent {
  readonly identity = inject(ManageConsoleStateService).identity;
  readonly scoreTone = inject(AnalyzeRiskService).classifyScore;
  readonly number = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
}
