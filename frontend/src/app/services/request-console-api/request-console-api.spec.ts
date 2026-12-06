import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createService } from '../../../../test/service-test-utils';
import { RequestConsoleApiService } from './request-console-api';

test('envia JSON e apresenta a mensagem de erro retornada pela API', async () => {
  const original = globalThis.fetch;
  let request: RequestInit | undefined;
  globalThis.fetch = async (_url, options) => {
    request = options;
    return new Response(JSON.stringify({ detail: 'Conta indisponível' }), {
      status: 400,
    });
  };
  const { instance, destroy } = createService(RequestConsoleApiService);
  try {
    await assert.rejects(instance.post('/api/test', { valor: 2 }), /Conta indisponível/);
    assert.equal(request?.method, 'POST');
    assert.equal(new Headers(request?.headers).get('Content-Type'), 'application/json');
    assert.deepEqual(JSON.parse(String(request?.body)), { valor: 2 });
  } finally {
    globalThis.fetch = original;
    destroy();
  }
});
