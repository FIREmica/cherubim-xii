# CHX-016 — Mission Economy & metering

**Baseline:** `main` at `222af37b6db9ec14f99eadf3d661bc07f050014e` (post-PR #46).
**Status:** implementation brief; no runtime or accounting behavior changed by this document.

## Objective

Deliver deterministic, auditable mission-level accounting by reusing the existing CHERUBIM ledger and receipt model. Keep four concepts distinct:

1. **Estimate** — a planning value only; never counted as actual usage or spend.
2. **Reservation** — a bounded hold recorded before a potentially billable attempt, using the existing reservation protocol.
3. **Measured consumption** — only usage supported by a valid, correctly bound receipt and the existing verification rules.
4. **Unknown consumption** — durable attempt without sufficient terminal evidence, timeout, interruption, malformed/missing receipt, or unreconciled legacy state. Unknown must never be coerced to zero.

## Required inspection before implementation

- Read `docs/CHX009R_LEDGER.md`, `docs/TOKEN_ECONOMY.md`, `src/conscience` ledger/reservation/reconciliation paths, existing receipt types, and tests.
- Map current types and state transitions before editing. Identify the single source of truth and reuse it; do not introduce a parallel ledger, counter, budget, or grant mechanism.
- Confirm current main and open PRs before each material change.

## Implementation boundaries

- Add mission/agent attribution only where it can be bound to existing verified identities, mission IDs, request hashes, receipts, and journal events.
- Preserve append-only/hash-chain semantics, idempotency, nonce and resource binding, fencing, and human-signed reconciliation.
- A durable attempt without a valid receipt remains unknown and suspended/blocked according to existing policy. No inference of zero from missing evidence.
- Reconciliation may replace uncertainty only with evidence accepted by existing signature and correspondence checks; it must not un-suspend, reauthorize, or issue a grant.
- Expose read-only projections for estimate, reserved, measured, unknown, and rejected/invalid evidence. Report unknown separately; never show it as available balance.
- Keep units explicit. Do not convert bytes, CPU, milliseconds, or synthetic counters into tokens or currency without a verified versioned measurement source.
- Prefer pure deterministic functions and offline fixtures. Do not call providers or models.

## Tests and acceptance evidence

Cover at least:
- Valid receipt bound to the correct mission, agent, request, model/provider identity where already represented, and reservation.
- Missing, malformed, mismatched, duplicate, replayed, and over-reservation receipts.
- Durable attempt followed by timeout/interruption or process restart: usage remains unknown, not zero.
- No durable attempt: zero usage only when existing journal semantics prove the generator could not have started.
- Reservation accounting, release/retention behavior, signed reconciliation, and no implicit reauthorization.
- Mission/agent aggregation with cross-mission isolation and deterministic replay.
- Read-only reporting never mutates ledger, SQL, grants, or authorization state.

Run focused tests, then the repository's required verification workflow. Report exact commands, commit SHA, counts, skipped tests and reasons. Do not claim `npm audit` unless executed.

## Prohibited in this phase

No new operational budget or spending authority; no new or modified grants; no live inference/provider calls; no credentials or secrets; no workers or persistent services; no production changes or manual deployments; no changes to `DEVELOPMENT_CHECKPOINT.json`; no new runtime dependencies unless separately justified and approved. Preserve existing security and governance invariants.

## Delivery

Implement only CHX-016 on this branch. Keep the PR draft until the complete diff and evidence are ready. Request independent Codex review of the exact final head. Resolve every blocking finding, rerun CI on that exact SHA, and do not merge automatically.
