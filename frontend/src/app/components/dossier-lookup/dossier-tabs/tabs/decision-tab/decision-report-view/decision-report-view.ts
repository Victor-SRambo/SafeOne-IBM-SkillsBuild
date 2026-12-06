import { Component, ElementRef, inject } from '@angular/core';
import { ManageDecisionWorkflowService } from '../../../../../../services/manage-decision-workflow/manage-decision-workflow';
import { editorToMarkdown } from '../utils/decision-report';

@Component({
  selector: 'app-decision-report-view',
  standalone: true,
  templateUrl: './decision-report-view.html',
  styleUrl: './decision-report-view.scss',
})
export class DecisionReportViewComponent {
  readonly panel = inject(ManageDecisionWorkflowService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    this.panel.connectDraftReader(() => {
      const editor = this.host.nativeElement.querySelector<HTMLElement>('#analyst-note-input');
      return editor ? editorToMarkdown(editor) : null;
    });
  }
}
