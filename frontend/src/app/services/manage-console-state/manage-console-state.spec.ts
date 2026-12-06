import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createService } from '../../../../test/service-test-utils';
import { ManageConsoleStateService } from './manage-console-state';

test('atualiza a fila e limpa o erro anterior', () => {
  const { instance, destroy } = createService(ManageConsoleStateService);
  instance.queueError.set('erro');
  instance.setQueue({ cases: [], current: 'ACC-1', recent: [] });
  assert.equal(instance.queue().current, 'ACC-1');
  assert.equal(instance.queueError(), '');
  destroy();
});
