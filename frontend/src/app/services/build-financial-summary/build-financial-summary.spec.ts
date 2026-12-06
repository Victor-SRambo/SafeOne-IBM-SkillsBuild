import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createService } from '../../../../test/service-test-utils';
import { BuildFinancialSummaryService } from './build-financial-summary';

test('calcula saldo e percentual contestado para a aba financeira', () => {
  const { instance, destroy } = createService(BuildFinancialSummaryService);
  const result = instance.buildFinancialView(
    {
      concrete_facts: {
        ledger_summary_24h: { inbound_total: 100, outbound_total: 40, direct_disputes_total: 10 },
        prior_history_30d: {},
      },
      calculated_metrics: { dwell_time: {}, pass_through: {}, inflow_distribution: {} },
    },
    { number: String, money: String, minutes: String },
  );
  assert.equal(result.concrete.find((row: any) => row.label === 'Saldo líquido na janela').value, '60');
  assert.equal(result.calculated.find((row: any) => row.label === 'Volume contestado').value, '10%');
  destroy();
});
