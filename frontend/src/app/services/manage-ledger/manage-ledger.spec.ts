import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createService } from '../../../../test/service-test-utils';
import { ManageLedgerService } from './manage-ledger';
import { RequestConsoleApiService } from '../request-console-api/request-console-api';

test('repassa a seleção de transação e interrompe a ligação ao desconectar', () => {
  const { instance, destroy } = createService(ManageLedgerService, [{ provide: RequestConsoleApiService, useValue: {} }]);
  const events: unknown[] = [];
  instance.connectGraph((type, value) => events.push([type, value]));
  instance.handleLedgerAction('select', 'TX-1');
  instance.disconnectGraph();
  instance.handleLedgerAction('select', 'TX-2');
  assert.deepEqual(events, [['select', 'TX-1']]);
  destroy();
});
