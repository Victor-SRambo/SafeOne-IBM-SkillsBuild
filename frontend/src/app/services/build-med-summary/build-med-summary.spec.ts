import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createService } from '../../../../test/service-test-utils';
import { BuildMedSummaryService } from './build-med-summary';

test('prepara os valores e segmentos da retenção estimada', () => {
  const { instance, destroy } = createService(BuildMedSummaryService);
  const result = instance.buildMedView(
    {
      concrete_facts: {
        account: { account_id: 'A' },
        ledger_summary_24h: {
          inbound_total: 100,
          outbound_total: 20,
          direct_disputes_count: 1,
          direct_disputes_total: 30,
        },
      },
      calculated_metrics: {
        cascade_recovery: {
          med2_cascade_amount: 25,
          med2_share_pct: 25,
          layers: [
            {
              account_id: 'A',
              hop: 0,
              eligible_med_block: true,
              retained_amount: 25,
              share_of_inflow_pct: 25,
              age_days: 5,
              layer_label: 'Conta',
            },
          ],
        },
      },
    },
    { number: String, money: String },
  );
  assert.equal(result.segments[0].width, 25);
  assert.equal(result.rows.find((row: any) => row.label === 'Potencial na conta (estimativa)').value, '25');
  destroy();
});
