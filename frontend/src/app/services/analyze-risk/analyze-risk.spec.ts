import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createService } from '../../../../test/service-test-utils';
import { AnalyzeRiskService } from './analyze-risk';

test('seleciona hipóteses alternativas e mantém o estado da análise', () => {
  const { instance, destroy } = createService(AnalyzeRiskService);
  const result = instance.buildRiskView(
    {
      calculated_metrics: { score: 80, signals: [] },
      forensic_questions: [
        { tone: 'safe', pre_answer: 'Atividade legítima' },
        { tone: 'risk', pre_answer: 'Outro risco' },
      ],
    },
    'sinal',
    { busy: true, text: 'Análise' },
  );
  assert.deepEqual(result.alternatives, ['Atividade legítima']);
  assert.equal(result.active, 'sinal');
  assert.equal(result.busy, true);
  assert.equal(result.hypothesis, 'Análise');
  destroy();
});

test('classifica os limites de score de risco', () => {
  const { instance, destroy } = createService(AnalyzeRiskService);
  assert.equal(instance.classifyScore(59), 'safe');
  assert.equal(instance.classifyScore(60), 'warning');
  assert.equal(instance.classifyScore(84), 'warning');
  assert.equal(instance.classifyScore(85), 'critical');
  destroy();
});
