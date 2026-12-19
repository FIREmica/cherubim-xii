import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  DEFAULT_COLLECTIVE_PROVIDER_POLICY,
  discoverLocalLlamaCandidate,
  resolveCollectiveProviderRoute,
  type CollectiveProviderCandidate,
  type CollectiveProviderRoutingPolicy,
} from '../src/collective/provider-router.js';

const local: CollectiveProviderCandidate = {
  id: 'local-llama-cpp', kind: 'llama-cpp', endpoint: 'http://127.0.0.1:11435',
  model: 'qwen-local', availability: 'available',
};
const remote: CollectiveProviderCandidate = {
  id: 'remote-openai', kind: 'openai-compatible', endpoint: 'https://api.example.com/v1',
  model: 'model-a', availability: 'available',
};
const enabled: CollectiveProviderRoutingPolicy = {
  inferenceEnabled: true, budgetReconciled: true, humanApproved: true,
  allowRemote: false, allowFallback: false, preferredProviderIds: ['local-llama-cpp'],
};

test('default provider policy blocks routing before any inference or provider invocation', () => {
  const decision = resolveCollectiveProviderRoute(DEFAULT_COLLECTIVE_PROVIDER_POLICY, [local]);
  assert.equal(decision.status, 'blocked');
  if (decision.status === 'blocked') assert.equal(decision.reason, 'inference-disabled');
  assert.equal(decision.invocationStarted, false);
});

test('budget reconciliation and human approval are independent gates', () => {
  const budget = resolveCollectiveProviderRoute({ ...enabled, budgetReconciled: false }, [local]);
  assert.equal(budget.status, 'blocked');
  if (budget.status === 'blocked') assert.equal(budget.reason, 'budget-unreconciled');
  const human = resolveCollectiveProviderRoute({ ...enabled, humanApproved: false }, [local]);
  assert.equal(human.status, 'blocked');
  if (human.status === 'blocked') assert.equal(human.reason, 'human-approval-required');
});

test('local provider is selected only after all explicit gates and never invoked by the router', () => {
  const decision = resolveCollectiveProviderRoute(enabled, [local]);
  assert.equal(decision.status, 'selected');
  if (decision.status === 'selected') {
    assert.equal(decision.provider.id, 'local-llama-cpp');
    assert.equal(decision.fallbackUsed, false);
    assert.equal(decision.selectionOnly, true);
    assert.equal(decision.invocationStarted, false);
  }
});

test('remote providers require an explicit remote policy and human-approved budget gates', () => {
  const blocked = resolveCollectiveProviderRoute({ ...enabled, preferredProviderIds: ['remote-openai'] }, [remote]);
  assert.equal(blocked.status, 'blocked');
  if (blocked.status === 'blocked') assert.equal(blocked.reason, 'remote-disabled');
  const selected = resolveCollectiveProviderRoute({
    ...enabled, allowRemote: true, preferredProviderIds: ['remote-openai'],
  }, [remote]);
  assert.equal(selected.status, 'selected');
  if (selected.status === 'selected') assert.equal(selected.provider.kind, 'openai-compatible');
});

test('fallback is opt-in and only selects an already available candidate', () => {
  const unavailable = { ...local, availability: 'unavailable' as const };
  const second = { ...local, id: 'local-ollama', kind: 'ollama' as const, endpoint: 'http://127.0.0.1:11434' };
  const policy = { ...enabled, preferredProviderIds: ['local-llama-cpp', 'local-ollama'] };
  const blocked = resolveCollectiveProviderRoute(policy, [unavailable, second]);
  assert.equal(blocked.status, 'blocked');
  if (blocked.status === 'blocked') assert.equal(blocked.reason, 'preferred-provider-unavailable');
  const selected = resolveCollectiveProviderRoute({ ...policy, allowFallback: true }, [unavailable, second]);
  assert.equal(selected.status, 'selected');
  if (selected.status === 'selected') {
    assert.equal(selected.provider.id, 'local-ollama');
    assert.equal(selected.fallbackUsed, true);
  }
});

test('remote endpoint credentials, non-HTTPS URLs and local endpoints outside loopback are rejected', () => {
  for (const candidate of [
    { ...remote, endpoint: 'http://api.example.com/v1' },
    { ...remote, endpoint: 'https://user:secret@api.example.com/v1' },
    { ...local, endpoint: 'http://192.0.2.10:11435' },
    { ...local, endpoint: 'http://127.0.0.1:11435/?target=external' },
  ]) {
    assert.throws(() => resolveCollectiveProviderRoute(enabled, [candidate]));
  }
});

test('catalog rejects duplicate or unknown provider ids and invalid preference references', () => {
  assert.throws(() => resolveCollectiveProviderRoute(enabled, [local, local]));
  assert.equal(resolveCollectiveProviderRoute({ ...enabled, preferredProviderIds: ['missing'] }, [local]).status, 'blocked');
  assert.throws(() => resolveCollectiveProviderRoute({ ...enabled, preferredProviderIds: ['bad id'] }, [local]));
});

test('local runtime discovery only checks the existing binary path and does not launch it', () => {
  const directory = mkdtempSync(join(tmpdir(), 'chx-provider-route-'));
  try {
    const executable = join(directory, 'bin', 'llama-server');
    mkdirSync(join(directory, 'bin'), { recursive: true });
    writeFileSync(executable, 'synthetic');
    const candidate = discoverLocalLlamaCandidate(directory, 'http://127.0.0.1:11435', 'qwen-local', 'linux');
    assert.equal(candidate.availability, 'available');
    assert.equal(candidate.binaryPath, executable);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test('remote endpoints reject the complete IPv4 127.0.0.0/8 loopback range', () => {
  const remotePolicy = { ...enabled, allowRemote: true, preferredProviderIds: ['remote-openai'] };
  for (const host of ['127.0.0.0', '127.0.0.1', '127.0.0.2', '127.255.255.255']) {
    assert.throws(() => resolveCollectiveProviderRoute(remotePolicy, [
      { ...remote, endpoint: `https://${host}` },
    ]), host);
  }
});

test('remote endpoint loopback boundaries preserve adjacent non-loopback IPv4 addresses', () => {
  const remotePolicy = { ...enabled, allowRemote: true, preferredProviderIds: ['remote-openai'] };
  for (const host of ['126.255.255.255', '128.0.0.0']) {
    const decision = resolveCollectiveProviderRoute(remotePolicy, [
      { ...remote, endpoint: `https://${host}` },
    ]);
    assert.equal(decision.status, 'selected', host);
  }
});

test('remote endpoints also reject localhost and IPv6 loopback', () => {
  const remotePolicy = { ...enabled, allowRemote: true, preferredProviderIds: ['remote-openai'] };
  for (const endpoint of ['https://localhost', 'https://[::1]']) {
    assert.throws(() => resolveCollectiveProviderRoute(remotePolicy, [
      { ...remote, endpoint },
    ]), endpoint);
  }
});

test('local provider endpoints continue to allow IPv4 loopback addresses across 127/8', () => {
  for (const endpoint of ['http://127.0.0.1:11435', 'http://127.0.0.2:11435', 'http://127.255.255.255:11435', 'http://localhost:11435', 'http://[::1]:11435']) {
    const decision = resolveCollectiveProviderRoute(enabled, [{ ...local, endpoint }]);
    assert.equal(decision.status, 'selected', endpoint);
  }
});

test('remote endpoints reject absolute localhost hostnames with a trailing root dot', () => {
  const remotePolicy = { ...enabled, allowRemote: true, preferredProviderIds: ['remote-openai'] };
  for (const endpoint of ['https://localhost.', 'https://LOCALHOST.']) {
    assert.throws(() => resolveCollectiveProviderRoute(remotePolicy, [
      { ...remote, endpoint },
    ]), endpoint);
  }
});

test('local providers accept absolute localhost hostnames with a trailing root dot', () => {
  const decision = resolveCollectiveProviderRoute(enabled, [
    { ...local, endpoint: 'http://localhost.:11435' },
  ]);
  assert.equal(decision.status, 'selected');
});
