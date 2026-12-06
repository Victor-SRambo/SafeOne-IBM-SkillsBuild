import { test } from 'node:test';
import assert from 'node:assert/strict';
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DecisionActionsComponent } from './decision-actions';
import { ManageDecisionWorkflowService } from '../../../../../../services/manage-decision-workflow/manage-decision-workflow';

test('seleciona todas as ações por meio do serviço', () => {
  let selected = false;
  const panel = {
    view: signal({
      desk: {
        decision: null,
        proposed_actions: [{ action_id: 'A', type: 'bloquear_conta', label: 'Bloqueio' }],
      },
      selected: [],
      subtab: 'actions',
      selectedPreserved: 0,
      selectedReturns: 0,
      netWindow: 0,
    }),
    setAllActionsSelected(value: boolean) {
      selected = value;
    },
  };
  TestBed.configureTestingModule({
    imports: [DecisionActionsComponent],
    providers: [provideZonelessChangeDetection(), { provide: ManageDecisionWorkflowService, useValue: panel }],
  });
  const fixture = TestBed.createComponent(DecisionActionsComponent);
  fixture.detectChanges();
  fixture.nativeElement.querySelector('[data-select-actions="all"]').click();
  assert.equal(selected, true);
  fixture.destroy();
  TestBed.resetTestingModule();
});
