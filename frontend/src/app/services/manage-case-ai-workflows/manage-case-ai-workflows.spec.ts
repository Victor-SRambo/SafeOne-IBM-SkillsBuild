import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createService } from '../../../../test/service-test-utils';
import { ManageCaseAiWorkflowsService } from './manage-case-ai-workflows';
import { RequestConsoleApiService } from '../request-console-api/request-console-api';

test('encaminha a hipótese de risco à API e conserva a resposta', async () => {
  let path = '';
  const api = {
    request: async (url: string) => {
      path = url;
      return { text: 'Hipótese alternativa' };
    },
  };
  const { instance, destroy } = createService(ManageCaseAiWorkflowsService, [{ provide: RequestConsoleApiService, useValue: api }]);
  const workflow = instance.createWorkflows({
    state: {},
    selectionRevisions: new Map(),
    decisionReview: {},
    getInspected: () => null,
    getContextTab: () => 'financeiro',
    getContextMode: () => null,
    saveDecisionDraft() {},
    renderDecisionSection() {},
    renderContext() {},
  });
  await workflow.generateRiskHypothesis('ACC-123');
  assert.equal(path, '/api/watson/chat');
  assert.equal(workflow.riskHypotheses.get('ACC-123').text, 'Hipótese alternativa');
  destroy();
});

function setup(api: any) {
  const { instance, destroy } = createService(ManageCaseAiWorkflowsService, [
    { provide: RequestConsoleApiService, useValue: { request: api } },
  ]);
  const state = {
    selectedActionsByAcc: { 'ACC-123': new Set(['A']) },
    workspaces: {
      'ACC-123': {
        decision_context_hash: 'v1',
        decision_desk: {
          decision: null,
          proposed_actions: [{ action_id: 'A' }, { action_id: 'B' }],
        },
      },
    },
  };
  const revisions = new Map();
  let cancelled = 0;
  const workflows = instance.createWorkflows({
    state,
    selectionRevisions: revisions,
    decisionReview: { cancelDecisionReview: () => cancelled++ },
    getInspected: () => null,
    getContextTab: () => 'financeiro',
    getContextMode: () => null,
    saveDecisionDraft() {},
    renderDecisionSection() {},
    renderContext() {},
  });
  return {
    workflows,
    destroy,
    state,
    revisions,
    get cancelled() {
      return cancelled;
    },
  };
}

test('aplica sugestões válidas apenas ao contexto solicitado', async () => {
  const context = setup(async (url, options) => {
    assert.equal(url, '/api/accounts/ACC-123/decision/suggest');
    assert.deepEqual(JSON.parse(options.body), { decision_context_hash: 'v1' });
    return {
      decision_context_hash: 'v1',
      selected_action_ids: ['B'],
      explanation: 'evidence_by_action',
    };
  });
  await context.workflows.generateDecisionSuggestion('ACC-123');
  assert.deepEqual([...context.state.selectedActionsByAcc['ACC-123']], ['B']);
  assert.equal(context.workflows.decisionAnalyses.get('ACC-123').text, 'evidence_by_action');
  assert.equal(context.cancelled, 1);
  context.destroy();
});

test('preserva alteração do analista enquanto a sugestão está pendente', async () => {
  let respond: any;
  const context = setup(
    () =>
      new Promise((resolve) => {
        respond = resolve;
      }),
  );
  const pending = context.workflows.generateDecisionSuggestion('ACC-123');
  context.state.selectedActionsByAcc['ACC-123'] = new Set(['B']);
  context.revisions.set('ACC-123', 1);
  respond({ decision_context_hash: 'v1', selected_action_ids: ['A'] });
  await pending;
  assert.deepEqual([...context.state.selectedActionsByAcc['ACC-123']], ['B']);
  assert.match(context.workflows.decisionAnalyses.get('ACC-123').text, /seleção foi alterada/);
  assert.equal(context.cancelled, 0);
  context.destroy();
});

test('rejeita relatório quando as ações mudam durante a geração', async () => {
  let respond: any;
  const context = setup(
    () =>
      new Promise((resolve) => {
        respond = resolve;
      }),
  );
  const pending = context.workflows.requestDecisionReport('ACC-123', ['A']);
  context.state.selectedActionsByAcc['ACC-123'] = new Set(['B']);
  respond({ report: 'Relatório' });
  await assert.rejects(pending, /ações selecionadas mudaram/);
});

test('preserva o texto da hipótese de risco', async () => {
  const context = setup(async () => ({
    text: '<b>Hipótese</b> **alternativa**',
  }));
  await context.workflows.generateRiskHypothesis('ACC-123');
  assert.equal(context.workflows.riskHypotheses.get('ACC-123').text, '<b>Hipótese</b> **alternativa**');
  context.destroy();
});

test('preserva o conteúdo do relatório retornado pela IA', async () => {
  const context = setup(async () => ({
    report: 'Força: 80% · ██\nAnalista, aprove as ações.',
  }));
  assert.equal(
    await context.workflows.requestDecisionReport('ACC-123', ['A']),
    'Força: 80% · ██\nAnalista, aprove as ações.',
  );
  context.destroy();
});
