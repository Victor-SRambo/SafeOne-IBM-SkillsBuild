import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createService } from '../../../../test/service-test-utils';
import { BuildAccountIdentityService } from './build-account-identity';

test('prepara a identidade da conta inspecionada', () => {
  const { instance, destroy } = createService(BuildAccountIdentityService);
  const result = instance.buildInspectorIdentity({
    concrete_facts: { account: { account_id: 'A' }, ledger_summary_24h: { direct_disputes_count: 1 } },
    calculated_metrics: {
      score: 70,
      pass_through: { percent: 40 },
      dwell_time: { min_lag_minutes: 2 },
      typology: { label: 'Alerta' },
    },
  });
  assert.equal(result.account.account_id, 'A');
  assert.equal(result.score, 70);
  assert.equal(result.directDisputes, 1);
  assert.equal(result.typology, 'Alerta');
  destroy();
});
