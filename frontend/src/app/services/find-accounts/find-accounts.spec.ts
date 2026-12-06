import { test } from 'node:test';
import assert from 'node:assert/strict';
import { signal } from '@angular/core';
import { createService } from '../../../../test/service-test-utils';
import { FindAccountsService } from './find-accounts';
import { RequestConsoleApiService } from '../request-console-api/request-console-api';
import { ManageConsoleStateService } from '../manage-console-state/manage-console-state';

test('carrega a visão geral e atualiza os contadores da consulta', async () => {
  const view = { queueCount: signal(0), directoryCount: signal(0), queueError: signal('') };
  const overview = { kpis: { suspicious_cases_count: 2, total_accounts_network: 30 }, cases: [] };
  const { instance, destroy } = createService(FindAccountsService, [
    { provide: RequestConsoleApiService, useValue: { request: async () => overview } },
    { provide: ManageConsoleStateService, useValue: view },
  ]);
  assert.equal(await instance.loadOverview(), overview);
  assert.equal(view.queueCount(), 2);
  assert.equal(view.directoryCount(), 30);
  destroy();
});

test('informa erros de carregamento da fila', async () => {
  const view = { queueCount: signal(0), directoryCount: signal(0), queueError: signal('') };
  const { instance, destroy } = createService(FindAccountsService, [
    {
      provide: RequestConsoleApiService,
      useValue: {
        request: async () => {
          throw new Error('Falha na rede');
        },
      },
    },
    { provide: ManageConsoleStateService, useValue: view },
  ]);
  await assert.rejects(instance.loadOverview(), /Falha na rede/);
  assert.equal(view.queueError(), 'Falha na rede');
  destroy();
});

test('a fila mantém casos e exclui os mesmos casos do histórico recente', () => {
  const { instance, destroy } = createService(FindAccountsService, [
    { provide: RequestConsoleApiService, useValue: {} },
    { provide: ManageConsoleStateService, useValue: {} },
  ]);
  const state: any = { overview: null, current: null, recentVisited: [], workspaces: {} };
  state.overview = { cases: [{ account_id: 'ACC-1' }] };
  state.current = 'ACC-1';
  state.recentVisited = ['ACC-1', 'ACC-2'];
  state.workspaces['ACC-2'] = {
    calculated_metrics: { score: 40 },
    concrete_facts: { account: { holder: 'Ana' } },
  };
  assert.deepEqual(instance.buildPriorityQueue(state), {
    cases: [{ account_id: 'ACC-1' }],
    current: 'ACC-1',
    recent: [{ id: 'ACC-2', score: 40, holder: 'Ana' }],
  });
  destroy();
});
