import assert from 'node:assert/strict';
import test from 'node:test';
import { observeLocalProcessResources } from '../src/observability/process-resource-adapter.js';

test('process resource adapter captures one bounded unverified sample without identifying the process', () => {
  const result = observeLocalProcessResources('test-sample-01');
  assert.equal(result.status, 'available');
  if (result.status !== 'available') return;

  assert.equal(result.trustBoundary, 'structural-only');
  assert.equal(result.snapshot.sources.length, 1);
  assert.equal(result.snapshot.sources[0]?.kind, 'resource');
  assert.equal(result.snapshot.sources[0]?.integrity, 'unverified');
  assert.equal(result.snapshot.resources.length, 1);
  assert.equal(result.snapshot.resources[0]?.scope, 'process');
  assert.ok(Number.isSafeInteger(result.snapshot.resources[0]?.observedAt));
  assert.ok(Number.isSafeInteger(result.snapshot.resources[0]?.cpuUserMicros));
  assert.ok(Number.isSafeInteger(result.snapshot.resources[0]?.cpuSystemMicros));
  assert.ok(Number.isSafeInteger(result.snapshot.resources[0]?.rssBytes));
  assert.equal(result.report.resources.samples, 1);
  assert.equal(result.report.resources.cpuSamples, 1);
  assert.equal(result.report.resources.memorySamples, 1);
  assert.equal(JSON.stringify(result.snapshot).includes('pid'), false);
  assert.deepEqual(result.snapshot.missions, []);
  assert.deepEqual(result.snapshot.events, []);
  assert.deepEqual(result.snapshot.accounting, []);
});

test('process resource adapter fails closed for invalid snapshot ids', () => {
  assert.deepEqual(observeLocalProcessResources('unsafe snapshot id'), {
    status: 'unknown', reason: 'invalid-snapshot-id', report: null, snapshot: null
  });
  const tooLong = observeLocalProcessResources('x'.repeat(121));
  assert.equal(tooLong.status, 'unknown');
  if (tooLong.status === 'unknown') assert.equal(tooLong.reason, 'invalid-snapshot-id');
});
