import { Component, inject } from '@angular/core';
import { ManageGraphService } from '../../services/manage-graph/manage-graph.ts';
import { ManageConsoleStateService } from '../../services/manage-console-state/manage-console-state.ts';
import { FinancialTabComponent } from './dossier-tabs/tabs/financial-tab/financial-tab';
import { RiskTabComponent } from './dossier-tabs/tabs/risk-tab/risk-tab';
import { MedTabComponent } from './dossier-tabs/tabs/med-tab/med-tab';
import { LedgerTabComponent } from './dossier-tabs/tabs/ledger-tab/ledger-tab';
import { DecisionTabComponent } from './dossier-tabs/tabs/decision-tab/decision-tab';
import { DossierHeaderComponent } from './dossier-header/dossier-header';
import { DossierTabsComponent } from './dossier-tabs/dossier-tabs';

@Component({
  selector: 'aside[app-dossier-lookup]',
  standalone: true,
  imports: [
    DossierHeaderComponent,
    DossierTabsComponent,
    FinancialTabComponent,
    RiskTabComponent,
    MedTabComponent,
    LedgerTabComponent,
    DecisionTabComponent,
  ],
  templateUrl: './dossier-lookup.html',
  styleUrl: './dossier-lookup.scss',
  host: {
    class: 'zone__inspector context__inspector',
    'aria-label': 'Inspetor contextual de conta',
    '[hidden]': '!graph.inspectorVisible()',
    '[class.collapsed]': 'graph.inspectorClosed()',
  },
})
export class DossierLookupComponent {
  readonly graph = inject(ManageGraphService);
  readonly consoleView = inject(ManageConsoleStateService);
}
