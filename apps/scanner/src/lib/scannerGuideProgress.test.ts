import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseCompletedScannerGuides } from './scannerGuideProgress.ts';

test('parseCompletedScannerGuides keeps string ids and ignores invalid saved data', () => {
  assert.deepEqual(parseCompletedScannerGuides('["event-mode", 1, null]'), [
    'event-mode',
  ]);
  assert.deepEqual(parseCompletedScannerGuides('{"done":true}'), []);
  assert.deepEqual(parseCompletedScannerGuides('invalid'), []);
  assert.deepEqual(parseCompletedScannerGuides(null), []);
});
