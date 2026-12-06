import { test } from 'node:test';
import assert from 'node:assert/strict';
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DecisionNotificationsComponent } from './decision-notifications';
import { ManageDecisionWorkflowService } from '../../../../../../services/manage-decision-workflow/manage-decision-workflow';

test('exibe as comunicações geradas para a conta', () => {
  const panel = {
    view: signal({
      desk: {
        notifications: {
          messages: [
            {
              audience: 'titular',
              account_id: 'ACC-1',
              message: 'Aviso de bloqueio',
            },
          ],
        },
      },
    }),
  };
  TestBed.configureTestingModule({
    imports: [DecisionNotificationsComponent],
    providers: [provideZonelessChangeDetection(), { provide: ManageDecisionWorkflowService, useValue: panel }],
  });
  const fixture = TestBed.createComponent(DecisionNotificationsComponent);
  fixture.detectChanges();
  assert.match(fixture.nativeElement.textContent, /ACC-1/);
  assert.match(fixture.nativeElement.textContent, /Aviso de bloqueio/);
  fixture.destroy();
  TestBed.resetTestingModule();
});
