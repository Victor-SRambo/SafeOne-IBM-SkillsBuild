import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createService } from '../../../../test/service-test-utils';
import { ManageDecisionWorkflowService } from './manage-decision-workflow';
import { ReviewDecisionService } from '../review-decision/review-decision';
import { RequestConsoleApiService } from '../request-console-api/request-console-api';

test('selecionar ações atualiza os valores e cancela a revisão anterior', () => {
  let cancelled = 0;
  let change: unknown;
  const { instance, destroy } = createService(ManageDecisionWorkflowService, [
    { provide: RequestConsoleApiService, useValue: {} },
    {
      provide: ReviewDecisionService,
      useValue: {
        cancelDecisionReview: () => {
          cancelled++;
        },
      },
    },
  ]);
  instance.showDecisionPanel({
    accountId: 'ACC-1',
    desk: {
      proposed_actions: [{ action_id: 'A', type: 'bloquear_conta', estimated_preserved: 50 }],
    },
    summary: '',
    netWindow: 0,
    selected: [],
    selectedPreserved: 0,
    selectedReturns: 0,
    subtab: 'actions',
    analyst: 'Ana',
    draftHtml: '',
    savedReportHtml: '',
    reportBusy: false,
    analysis: null,
    weights: [],
  });
  instance.onSelectionChange((...args) => {
    change = args;
  });
  instance.toggleSelection('A', true);
  assert.deepEqual(instance.view()?.selected, ['A']);
  assert.equal(instance.view()?.selectedPreserved, 50);
  assert.equal(cancelled, 1);
  assert.deepEqual(change, ['ACC-1', ['A'], false]);
  destroy();
});

test('prepara o painel com os totais das ações selecionadas', () => {
  const { instance, destroy } = createService(ManageDecisionWorkflowService, [
    { provide: RequestConsoleApiService, useValue: {} },
    { provide: ReviewDecisionService, useValue: {} },
  ]);
  const view = instance.buildDecisionView({
    workspace: {
      account_id: 'A',
      decision_desk: {
        proposed_actions: [
          { action_id: '1', type: 'bloquear_conta', estimated_preserved: 50 },
          { action_id: '2', type: 'devolver', amount: 20 },
        ],
      },
      calculated_metrics: { typology: { summary: 'Resumo' } },
      concrete_facts: { ledger_summary_24h: { inbound_total: 100, outbound_total: 40 } },
    },
    state: { selectedActionsByAcc: { A: new Set(['1', '2']) }, draftNotesByAcc: {}, overview: { weights: [] } },
    subtab: 'actions',
    analyst: 'Ana',
    reportPending: false,
    analysis: null,
  });
  assert.equal(view.netWindow, 60);
  assert.equal(view.selectedPreserved, 50);
  assert.equal(view.selectedReturns, 20);
  destroy();
});
