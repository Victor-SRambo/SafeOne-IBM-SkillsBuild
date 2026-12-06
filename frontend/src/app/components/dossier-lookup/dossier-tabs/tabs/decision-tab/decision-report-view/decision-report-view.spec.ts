import { test } from 'node:test';
import assert from 'node:assert/strict';
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DecisionReportViewComponent } from './decision-report-view';
import { ManageDecisionWorkflowService } from '../../../../../../services/manage-decision-workflow/manage-decision-workflow';

test('fornece ao serviço o texto editado no relatório', () => {
  let reader: (() => string | null) | undefined;
  const panel = {
    view: signal({
      desk: { decision: null, proposed_actions: [{}] },
      selected: [],
      subtab: 'report',
      draftHtml: '',
      analyst: 'Ana',
    }),
    connectDraftReader(fn: () => string | null) {
      reader = fn;
    },
  };
  TestBed.configureTestingModule({
    imports: [DecisionReportViewComponent],
    providers: [provideZonelessChangeDetection(), { provide: ManageDecisionWorkflowService, useValue: panel }],
  });
  const fixture = TestBed.createComponent(DecisionReportViewComponent);
  fixture.detectChanges();
  fixture.nativeElement.querySelector('#analyst-note-input').textContent = 'Parecer';
  assert.equal(reader?.(), 'Parecer');
  fixture.destroy();
  TestBed.resetTestingModule();
});
