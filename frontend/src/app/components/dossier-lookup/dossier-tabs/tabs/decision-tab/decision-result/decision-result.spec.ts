import { test } from 'node:test';
import assert from 'node:assert/strict';
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DecisionResultComponent } from './decision-result';
import { ManageDecisionWorkflowService } from '../../../../../../services/manage-decision-workflow/manage-decision-workflow';

test('mostra o resultado de uma decisão rejeitada', () => {
  const panel = {
    view: signal({
      desk: {
        decision: {
          status: 'rejeitado',
          decided_by: 'Ana',
          decided_at: '2026-01-01T12:00:00Z',
        },
      },
    }),
  };
  TestBed.configureTestingModule({
    imports: [DecisionResultComponent],
    providers: [provideZonelessChangeDetection(), { provide: ManageDecisionWorkflowService, useValue: panel }],
  });
  const fixture = TestBed.createComponent(DecisionResultComponent);
  fixture.detectChanges();
  assert.match(fixture.nativeElement.textContent, /Caso Rejeitado/);
  assert.match(fixture.nativeElement.textContent, /Ana/);
  fixture.destroy();
  TestBed.resetTestingModule();
});
