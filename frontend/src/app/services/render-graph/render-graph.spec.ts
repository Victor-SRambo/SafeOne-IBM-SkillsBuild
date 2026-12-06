import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createService } from '../../../../test/service-test-utils';
import { RenderGraphService } from './render-graph';

test('permite ajustar e limpar a visualização sem grafo montado', () => {
  const { instance, destroy } = createService(RenderGraphService);
  assert.doesNotThrow(() => {
    instance.fitGraph();
    instance.destroyGraph();
  });
  destroy();
});
