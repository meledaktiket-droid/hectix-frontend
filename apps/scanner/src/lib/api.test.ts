import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gateScan } from './api.ts';

const payload = {
  action: 'in' as const,
  code: 'ticket-code-1234',
  eventId: 'event-1',
  sessionId: 'session-1',
};

test('gateScan reuses the request ID supplied by an offline queue item', async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  let requestBody: Record<string, unknown> | undefined;
  globalThis.fetch = async (_input, init) => {
    requestBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
    return new Response(JSON.stringify({ message: 'Berhasil masuk.' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  const result = await gateScan({ ...payload, requestId: 'queued-scan-1' });

  assert.equal(requestBody?.requestId, 'queued-scan-1');
  assert.equal(result.outcome, 'approved_in');
});

test('gateScan keeps a server duplicate rejection distinct from an unverified scan', async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  globalThis.fetch = async () =>
    new Response(JSON.stringify({ error: 'Tiket sudah masuk sebelumnya' }), {
      status: 409,
      headers: { 'Content-Type': 'application/json' },
    });

  const result = await gateScan(payload);

  assert.equal(result.outcome, 'rejected_duplicate');
  assert.match(result.message, /sudah masuk/i);
});

test('gateScan marks a transport failure as unverified', async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  globalThis.fetch = async () => {
    throw new TypeError('Failed to fetch');
  };

  const result = await gateScan(payload);

  assert.equal(result.outcome, 'unverified');
  assert.match(result.message, /belum dinyatakan valid/i);
});
