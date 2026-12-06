import { AfterViewInit, Component, DestroyRef, inject, ViewEncapsulation } from '@angular/core';
import { ManageGraphService } from './services/manage-graph/manage-graph.ts';
import { AccountLookupComponent } from './components/account-lookup/account-lookup';
import { DossierLookupComponent } from './components/dossier-lookup/dossier-lookup';
import { GraphWorkspaceComponent } from './components/graph-workspace/graph-workspace';
import { CoordinateInvestigationService } from './services/coordinate-investigation/coordinate-investigation.ts';
import { SafeOneChatbotComponent } from './components/safeone-chatbot/safeone-chatbot';
import { ManageConsoleStateService } from './services/manage-console-state/manage-console-state.ts';
import { ManageLedgerService } from './services/manage-ledger/manage-ledger.ts';
import { ReviewDecisionService } from './services/review-decision/review-decision.ts';
import { ManageDecisionWorkflowService } from './services/manage-decision-workflow/manage-decision-workflow.ts';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [SafeOneChatbotComponent, DossierLookupComponent, GraphWorkspaceComponent, AccountLookupComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  encapsulation: ViewEncapsulation.None,
})
export class AppComponent implements AfterViewInit {
  darkTheme = this.readTheme();
  readonly consoleView = inject(ManageConsoleStateService);
  private destroy = inject(DestroyRef);
  private ledger = inject(ManageLedgerService);
  private decisionReview = inject(ReviewDecisionService);
  private decisionPanel = inject(ManageDecisionWorkflowService);
  readonly graph = inject(ManageGraphService);
  private readonly controller = inject(CoordinateInvestigationService);

  constructor() {
    this.applyTheme();
    this.destroy.onDestroy(() => {
      this.consoleView.disconnectConsoleView();
      this.graph.disconnectGraph();
      this.ledger.disconnectGraph();
      this.decisionReview.disconnectDecisionReview();
      this.decisionPanel.disconnectDecisionPanel();
    });
  }

  toggleTheme(): void {
    this.darkTheme = !this.darkTheme;
    this.applyTheme();
    try {
      localStorage.setItem('safeone.theme', this.darkTheme ? 'dark' : 'light');
    } catch {
      /* Storage may be unavailable. */
    }
    this.consoleView.notifyThemeChanged();
  }

  private readTheme(): boolean {
    try {
      return localStorage.getItem('safeone.theme') === 'dark';
    } catch {
      return false;
    }
  }

  private applyTheme(): void {
    document.documentElement.setAttribute('data-theme', this.darkTheme ? 'dark' : 'light');
  }

  ngAfterViewInit(): void {
    this.controller.startInvestigation();
  }
}
