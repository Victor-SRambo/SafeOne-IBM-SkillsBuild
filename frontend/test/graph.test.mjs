import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prepare, nodeMatchesFilter, edgeMatchesFilter } from '../src/app/services/render-graph/renderer.ts';

test('agrupa origens e soma transferências sem perder evidências', () => {
  const nodes = Array.from({ length: 7 }, (_, i) => ({
    account_id: `ACC-${i}`,
    layer: -1,
    risk_kind: 'origin',
    institution_code: `B${i % 2}`,
    outbound_24h: 10,
    disputes_opened: 0,
    disputes_received: 0,
  }));
  nodes.push({ account_id: 'ACC-FOCUS', layer: 0 });
  const edges = nodes.slice(0, 7).map((node, i) => ({
    source: node.account_id,
    target: 'ACC-FOCUS',
    total_amount: 10,
    tx_count: 1,
    disputed_count: 0,
    tx_ids: [`T${i}`],
  }));
  const grouped = prepare({ nodes, edges }, { groupCleanOrigins: true });
  assert.equal(grouped.nodes.find((node) => node.is_group).member_count, 7);
  assert.equal(grouped.edges.length, 1);
  assert.equal(grouped.edges[0].total_amount, 70);
  assert.equal(grouped.edges[0].tx_ids.length, 7);
  assert.equal(prepare({ nodes, edges }, { groupCleanOrigins: false }).nodes.length, 8);
});

test('filtros de evidência destacam somente as contas e transferências relacionadas', () => {
  const filter = { type: 'evidence', nodes: ['A'], transactions: ['T1'] };
  assert.equal(nodeMatchesFilter({ account_id: 'A' }, filter, 'F'), true);
  assert.equal(nodeMatchesFilter({ account_id: 'B' }, filter, 'F'), false);
  assert.equal(edgeMatchesFilter({ tx_ids: ['T1'] }, filter), true);
  assert.equal(edgeMatchesFilter({ tx_ids: ['T2'] }, filter), false);
});
