# CHX-017A / CHX-018 - Security Audit

**Date:** 24/12/2026
**Repository main:** `df34e8bad78cbd7c87ae44bfeb561848ba869cdf`
**Scope:** review of historical P1/P2 findings, current source paths and regression evidence. No deployment or external service activation.

## Executive status

CHX-017A integrity findings and the CHX-018 cookie/login-admission findings are corrected in the current tree. The public login endpoint uses a shared distributed admission adapter and fails closed when it is not configured. No shared limiter provider is configured, so the endpoint returns 503 rather than falling back to a per-isolate counter. PR #82 is integrated at merge `70ebb8b`; CI #120 (PR head) and #122 (post-merge) succeeded. It adds regression coverage but does not configure a real shared limiter provider; the login route remains fail-closed with 503 until endpoint/token are configured.

One deployment-policy P1 remains open on PR #59: `vercel.json` still enables serverless functions although deployment has not been authorized. No deployment was executed. Independent CHX-016 security review remains pending because the PR #48/#52 P1 review threads have not received a completed review of the exact runtime tree.

## CHX-017A - signed operating-cycle integrity

- **P1: bind event kind to signed command.** Current `verifyCycle` requires `event.kind === event.command.payload.kind` before accepting the event chain. Regression: `signed event kind and opening fields are bound to the verified cycle`. PR #57 thread resolved after checking current main.
- **P1: bind recovery to replayed suspension state.** Replay derives `suspendedResume` and verifies it against `cycle.suspendedFrom`; recovery cannot restore a state not present in the signed event history. Regressions cover tampered `suspendedFrom` and multiple suspension cycles. PR #57 P1 thread resolved.
- **P2: bound evidence growth.** Both transition and verification reject more than 32 unique evidence references. PR #57 P2 thread resolved.

## CHX-018 - public login, session and deployment boundary

- **Distributed admission.** `api/auth/login.ts` calls `admitDistributedLoginAttempt` before password verification. `src/platform/rate-limit.ts` requires an HTTPS endpoint and bearer token. Missing configuration, network failure or malformed response fails closed; a shared denial returns 429. The public route does not use the per-isolate Map in `src/platform/auth.ts`.
- **Cookie contract.** Login writes `SESSION_COOKIE_NAME`; session and motor snapshot read the same `chx018_session` constant. Regression: `CHX-018 login/session/gateway share one cookie contract`. PR #61 P1 thread resolved.
- **Historical login-rate findings.** The PR #59 medium findings and PR #60 P1 about per-isolate admission are addressed by the shared adapter and fail-closed behavior. PR #82 adds six mocked regression tests: missing config, hashed identity, bearer auth, shared denial, malformed response, network failure and non-HTTPS endpoint. CI #120 and post-merge #122 success; local `npm run verify`: 373 tests, 363 pass, 0 fail, 10 skipped.
- **Deployment policy P1 remains.** `vercel.json` is present and configures serverless functions. No deployment was executed and no provider was activated. Keep the thread open until an explicit decision is made to retain or remove this deployment capability.

## CI and deployment evidence

| Change | Head / merge SHA | GitHub Actions | Result |
|---|---|---|---|
| CHX-016 PR #78 | `eb142c66...` / `72b621ad...` | #110 / #111 | success / success |
| CHX-011 guard PR #80 | `a410c2bf...` / `91344c40...` | #116 / #118 | success / success |
| Phase 9 design PR #81 | `94f4e835...` / `df34e8ba...` | #119 post-merge | success |
| Login admission tests PR #82 | `54630f48...` / `70ebb8b...` | #120 / #122 | success / success |
| Documentation audit PR #83 | `33372454...` / `bca7cdf...` | #121 / #124 | success / success |
| Current main | `df34e8bad78cbd7c87ae44bfeb561848ba869cdf` | `verify` check run | success |

No Vercel status context is present on current main. Earlier Vercel failures referenced main `a19e925...`; treat those as historical, not current deployment evidence. Actual deployment state is not inferred.

## Governance and residuals

- PR #48/#52 security-review P1 threads remain open; no independent security approval exists for the current CHX-016 runtime tree.
- PR #59 deployment-authorization P1 remains open; no deployment was performed.
- GitHub reports `main` as unprotected, required status-check enforcement `off`, and no `.github/CODEOWNERS`. GitHub therefore does not enforce the review/CI gates at repository level.
- `DEVELOPMENT_CHECKPOINT.json` remains untouched. No providers, inference, workers, persistent services, grants, production changes or deployments were activated.

## Next gates

1. Complete independent security review of CHX-016 on the exact current main SHA and resolve PR #48/#52 P1s.
2. Decide explicitly whether to keep or remove Vercel deployment capability; do not deploy without authorization.
3. Keep the shared rate limiter unconfigured and login fail-closed until a real endpoint/token is approved and tested.
4. Keep CHX-011 trial execution blocked until a real OS sandbox is implemented and independently reviewed.
5. Keep Phase 9 design-only until tenant identity, RLS, key custody, isolated workers, backup/restore and adversarial tests are implemented.

## Public repository scan - 24/12/2026

Repository visibility is `public` by the owner's explicit decision. A local pattern scan of 1,206 blobs across all reachable references found seven high-confidence pattern matches; all were synthetic fixtures in security tests, including a deliberately fake private-key block. The only historical environment/key-like path was `.env.example`. No operational credential was identified. This was a high-confidence pattern scan, not a certified external secret scan; provider-side secret scanning should be rerun after public exposure.

PR #83 merged this audit into `main` at `bca7cdfb8ac17566a6419edc9f2fa4ac9a1fc009`; CI #121 (PR head) and #124 (post-merge) succeeded.
