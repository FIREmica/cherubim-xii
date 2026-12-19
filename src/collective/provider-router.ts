import { isIP } from 'node:net';
import { collectiveProviderCandidates } from './provider.js';

export type CollectiveProviderKind = 'llama-cpp' | 'ollama' | 'openai-compatible' | 'anthropic';
export type ProviderAvailability = 'available' | 'unavailable' | 'unknown';

export interface CollectiveProviderCandidate {
  readonly id: string;
  readonly kind: CollectiveProviderKind;
  readonly endpoint: string;
  readonly model: string;
  readonly availability: ProviderAvailability;
  readonly binaryPath?: string;
}

export interface CollectiveProviderRoutingPolicy {
  readonly inferenceEnabled: boolean;
  readonly budgetReconciled: boolean;
  readonly humanApproved: boolean;
  readonly allowRemote: boolean;
  readonly allowFallback: boolean;
  readonly preferredProviderIds: readonly string[];
}

export type ProviderRouteBlockReason =
  | 'inference-disabled'
  | 'budget-unreconciled'
  | 'human-approval-required'
  | 'no-preference'
  | 'unknown-provider'
  | 'remote-disabled'
  | 'preferred-provider-unavailable'
  | 'no-provider-available';

export type CollectiveProviderRoute =
  | { readonly status: 'blocked'; readonly reason: ProviderRouteBlockReason; readonly selectionOnly: true; readonly invocationStarted: false }
  | {
      readonly status: 'selected';
      readonly provider: CollectiveProviderCandidate;
      readonly fallbackUsed: boolean;
      readonly selectionOnly: true;
      readonly invocationStarted: false;
    };

export const DEFAULT_COLLECTIVE_PROVIDER_POLICY: CollectiveProviderRoutingPolicy = Object.freeze({
  inferenceEnabled: false,
  budgetReconciled: false,
  humanApproved: false,
  allowRemote: false,
  allowFallback: false,
  preferredProviderIds: ['local-llama-cpp'],
});

const LOCAL_KINDS = new Set<CollectiveProviderKind>(['llama-cpp', 'ollama']);
const REMOTE_KINDS = new Set<CollectiveProviderKind>(['openai-compatible', 'anthropic']);
const ID = /^[a-z0-9][a-z0-9-]{1,47}$/;

function isLoopback(hostname: string): boolean {
  const unbracketed = hostname.startsWith('[') && hostname.endsWith(']')
    ? hostname.slice(1, -1)
    : hostname;
  const normalized = unbracketed.endsWith('.') ? unbracketed.slice(0, -1) : unbracketed;
  if (normalized.toLowerCase() === 'localhost' || normalized === '::1') return true;
  if (isIP(normalized) !== 4) return false;
  return Number(normalized.split('.', 1)[0]) === 127;
}

function validCandidate(candidate: CollectiveProviderCandidate): boolean {
  if (!candidate || !ID.test(candidate.id) || typeof candidate.model !== 'string'
    || candidate.model.trim().length < 1 || Buffer.byteLength(candidate.model, 'utf8') > 128
    || !['available', 'unavailable', 'unknown'].includes(candidate.availability)) return false;
  let url: URL;
  try { url = new URL(candidate.endpoint); } catch { return false; }
  if (url.username || url.password || url.search || url.hash) return false;
  if (LOCAL_KINDS.has(candidate.kind)) {
    return url.protocol === 'http:' && isLoopback(url.hostname)
      && (url.pathname === '/' || url.pathname === '');
  }
  if (REMOTE_KINDS.has(candidate.kind)) {
    return url.protocol === 'https:' && !isLoopback(url.hostname)
      && (!url.port || url.port === '443');
  }
  return false;
}

function validPolicy(policy: CollectiveProviderRoutingPolicy): boolean {
  return !!policy && typeof policy.inferenceEnabled === 'boolean'
    && typeof policy.budgetReconciled === 'boolean' && typeof policy.humanApproved === 'boolean'
    && typeof policy.allowRemote === 'boolean' && typeof policy.allowFallback === 'boolean'
    && Array.isArray(policy.preferredProviderIds)
    && policy.preferredProviderIds.length <= 8
    && new Set(policy.preferredProviderIds).size === policy.preferredProviderIds.length
    && policy.preferredProviderIds.every(id => ID.test(id));
}

/** Selects a route only. It never creates an adapter, contacts a provider, or starts inference. */
export function resolveCollectiveProviderRoute(
  policy: CollectiveProviderRoutingPolicy,
  candidates: readonly CollectiveProviderCandidate[],
): CollectiveProviderRoute {
  if (!validPolicy(policy) || !Array.isArray(candidates) || candidates.length > 16
    || new Set(candidates.map(candidate => candidate?.id)).size !== candidates.length
    || !candidates.every(validCandidate)) throw new TypeError('Política o catálogo de proveedores inválido');
  const blocked = (reason: ProviderRouteBlockReason): CollectiveProviderRoute => ({
    status: 'blocked', reason, selectionOnly: true, invocationStarted: false,
  });
  if (!policy.inferenceEnabled) return blocked('inference-disabled');
  if (!policy.budgetReconciled) return blocked('budget-unreconciled');
  if (!policy.humanApproved) return blocked('human-approval-required');
  if (!policy.preferredProviderIds.length) return blocked('no-preference');

  const preferred = policy.preferredProviderIds.map(id => candidates.find(candidate => candidate.id === id));
  if (preferred.some(candidate => !candidate)) return blocked('unknown-provider');
  const requested = preferred as CollectiveProviderCandidate[];
  if (!policy.allowRemote && requested.length > 0 && requested.every(candidate => REMOTE_KINDS.has(candidate.kind))) {
    return blocked('remote-disabled');
  }
  const eligible = requested
    .map((candidate, index) => ({ candidate, index }))
    .filter(item => item.candidate.availability === 'available'
      && (LOCAL_KINDS.has(item.candidate.kind) || policy.allowRemote));
  if (!eligible.length) {
    if (!policy.allowRemote && requested.some(candidate => REMOTE_KINDS.has(candidate.kind))) return blocked('remote-disabled');
    return blocked(requested[0]?.availability === 'available' ? 'no-provider-available' : 'preferred-provider-unavailable');
  }
  const selected = policy.allowFallback ? eligible[0]! : eligible.find(item => item.index === 0);
  if (!selected) return blocked('preferred-provider-unavailable');
  return {
    status: 'selected',
    provider: selected.candidate,
    fallbackUsed: selected.index > 0,
    selectionOnly: true,
    invocationStarted: false,
  };
}

export function discoverLocalLlamaCandidate(
  runtime: string,
  endpoint: string,
  model: string,
  platform: NodeJS.Platform = process.platform,
): CollectiveProviderCandidate {
  const binaryPath = collectiveProviderCandidates(runtime, platform)[0];
  return {
    id: 'local-llama-cpp',
    kind: 'llama-cpp',
    endpoint,
    model,
    availability: binaryPath ? 'available' : 'unavailable',
    ...(binaryPath ? { binaryPath } : {}),
  };
}
