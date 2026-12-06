import { Component, ViewEncapsulation, inject } from '@angular/core';
import { ManageDecisionWorkflowService } from '../../../../../services/manage-decision-workflow/manage-decision-workflow';
import { DecisionReviewComponent } from '../../../decision-review/decision-review';
import { DecisionActionsComponent } from './decision-actions/decision-actions';
import { DecisionReportViewComponent } from './decision-report-view/decision-report-view';
import { DecisionResultComponent } from './decision-result/decision-result';

@Component({
  selector: 'app-decision-tab',
  standalone: true,
  imports: [DecisionReviewComponent, DecisionActionsComponent, DecisionReportViewComponent, DecisionResultComponent],
  templateUrl: './decision-tab.html',
  styleUrl: './decision-tab.scss',
  encapsulation: ViewEncapsulation.None,
})
export class DecisionTabComponent {
  readonly panel = inject(ManageDecisionWorkflowService);
}
