import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createService } from '../../../../test/service-test-utils';
import { ReviewDecisionService } from './review-decision';
import { RequestConsoleApiService } from '../request-console-api/request-console-api';

test('rejeita confirmação quando a seleção mudou desde a revisão', async () => {
  let sent = false;
  let error = '';
  const api = {
    request: async () => {
      sent = true;
    },
  };
  const { instance, destroy } = createService(ReviewDecisionService, [{ provide: RequestConsoleApiService, useValue: api }]);
  instance.connectDecisionReview({
    current: () => ({
      accountId: 'ACC-1',
      analyst: 'Ana',
      selected: ['B'],
      note: '',
    }),
    refresh: async () => {},
    error: (text) => {
      error = text;
    },
  });
  instance.showDecisionReview({
    approve: true,
    accountId: 'ACC-1',
    analyst: 'Ana',
    actions: [{ action_id: 'A', label: 'Ação' }],
  });
  await instance.confirmDecision(true);
  assert.equal(sent, false);
  assert.match(error, /seleção mudou/);
  assert.equal(instance.review(), null);
  destroy();
});

test('confirma uma revisão válida e atualiza a conta', async () => {
  let body: any;
  let refreshed = '';
  const api = {
    request: async (_url: string, options: RequestInit) => {
      body = JSON.parse(String(options.body));
    },
  };
  const { instance, destroy } = createService(ReviewDecisionService, [{ provide: RequestConsoleApiService, useValue: api }]);
  instance.connectDecisionReview({
    current: () => ({
      accountId: 'ACC-1',
      analyst: 'Ana',
      selected: ['A'],
      note: 'Relatório',
    }),
    refresh: async (id) => {
      refreshed = id;
    },
    error: () => {},
  });
  instance.showDecisionReview({
    approve: true,
    accountId: 'ACC-1',
    analyst: 'Ana',
    actions: [{ action_id: 'A', label: 'Ação' }],
  });
  await instance.confirmDecision(true);
  assert.deepEqual(body.selected_action_ids, ['A']);
  assert.equal(body.generated_report, 'Relatório');
  assert.equal(refreshed, 'ACC-1');
  assert.equal(instance.review(), null);
  destroy();
});
