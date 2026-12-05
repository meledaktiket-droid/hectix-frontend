import assert from 'node:assert/strict';
import test from 'node:test';
import { formatEventDateRange } from './formatEventDateRange.ts';

test('formatEventDateRange shows one calendar date for same-day events', () => {
  assert.equal(
    formatEventDateRange('2026-12-04T02:00:00.000Z', '2026-12-04T14:00:00.000Z'),
    '4 Des 2026'
  );
});

test('formatEventDateRange shows a date range for multi-day events in Jakarta time', () => {
  assert.equal(
    formatEventDateRange('2026-12-04T16:00:00.000Z', '2026-12-05T02:00:00.000Z'),
    '4 Des 2026 sampai 5 Des 2026'
  );
});

test('formatEventDateRange handles missing or invalid end dates', () => {
  assert.equal(formatEventDateRange('2026-12-04T02:00:00.000Z'), '4 Des 2026');
  assert.equal(
    formatEventDateRange('2026-12-04T02:00:00.000Z', 'invalid'),
    '4 Des 2026'
  );
  assert.equal(formatEventDateRange('invalid'), null);
});
