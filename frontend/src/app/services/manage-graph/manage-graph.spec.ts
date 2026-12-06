import '@angular/compiler';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createService } from '../../../../test/service-test-utils';
import { ManageGraphService } from './manage-graph';
import { RequestConsoleApiService } from '../request-console-api/request-console-api';
import { RenderGraphService } from '../render-graph/render-graph';

test('controla o inspetor e ignora respostas antigas de carregamento', async () => {
  const pending: ((value: unknown) => void)[] = [];
  const api = {
    request: () => new Promise((resolve) => pending.push(resolve)),
  };
  const { instance, destroy } = createService(ManageGraphService, [
    RenderGraphService,
    { provide: RequestConsoleApiService, useValue: api },
  ]);
  instance.showInspector();
  instance.toggleInspector();
  assert.equal(instance.inspectorClosed(), true);
  const first = instance.loadAccount('ACC-111');
  const second = instance.loadAccount('ACC-222');
  pending[1]({ id: 'nova' });
  pending[0]({ id: 'antiga' });
  assert.deepEqual(await second, { id: 'nova' });
  assert.equal(await first, null);
  instance.disconnectGraph();
  destroy();
});

test('a evidência de transações e retenção preserva os vínculos envolvidos', () => {
  const { instance, destroy } = createService(ManageGraphService, [
    RenderGraphService,
    { provide: RequestConsoleApiService, useValue: {} },
  ]);
  const tx = {
    tx_id: 'T1',
    src_account_id: 'A',
    dst_account_id: 'B',
    disputed: true,
  };
  const workspace = {
    account_id: 'A',
    concrete_facts: { transactions: [tx] },
    topology: {
      nodes: [{ account_id: 'A' }, { account_id: 'B' }],
      edges: [{ source: 'A', target: 'B', tx_ids: ['T1'] }],
    },
  };
  assert.deepEqual(instance.buildTransactionEvidence([tx], 'A'), {
    type: 'evidence',
    nodes: ['A', 'B'],
    transactions: ['T1'],
  });
  assert.deepEqual(instance.findSignalEvidence(workspace, { correlation_filter: 'disputed' }), [tx]);
  assert.deepEqual(
    instance.buildRetentionEvidence(workspace, {
      layers: [
        { account_id: 'A', retained_amount: 1 },
        { account_id: 'B', retained_amount: 2 },
      ],
    }),
    {
      type: 'evidence',
      source: 'med-retention',
      nodes: ['A', 'B'],
      transactions: ['T1'],
    },
  );
  destroy();
});
