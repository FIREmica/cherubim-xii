# CHX-017A / CHX-018 - Security Audit

**Date:** 24/12/2026
**Repository main:** `bca7cdfb8ac17566a6419edc9f2fa4ac9a1fc009`
**Scope:** review of historical P1/P2 findings, current source paths and regression evidence. No deployment or external service activation.

## Executive status

CHX-017A integrity findings and the CHX-018 cookie/login-admission findings are corrected in the current tree. The public login endpoint uses a shared distributed admission adapter and fails closed when it is not configured. No shared limiter provider is configured, so the endpoint returns 503 rather than falling back to a per-isolate counter. PR #82 is integrated at merge `70ebb8b`; CI #120 (PR head) and #122 (post-merge) succeeded. It adds regression coverage but does not configure a real shared limiter provider; the login route remains fail-closed with 503 until endpoint/token are configured.

One deployment-policy P1 remains open on PR #59: `vercel.json` enables serverless functions and Vercel read-only inspection confirms two linked production projects deployed automatically from Git. Both latest production deployments are READY on stale commit `0066bc7` from 23/12/2026; the current `main` is newer and not deployed. This was not a manual deployment initiated by the assistant. Independent CHX-016 security review remains pending because the PR #48/#52 P1 review threads have not received a completed review of the exact runtime tree.

## CHX-017A - signed operating-cycle integrity

- **P1: bind event kind to signed command.** Current `verifyCycle` requires `event.kind === event.command.payload.kind` before accepting the event chain. Regression: `signed event kind and opening fields are bound to the verified cycle`. PR #57 thread resolved after checking current main.
- **P1: bind recovery to replayed suspension state.** Replay derives `suspendedResume` and verifies it against `cycle.suspendedFrom`; recovery cannot restore a state not present in the signed event history. Regressions cover tampered `suspendedFrom` and multiple suspension cycles. PR #57 P1 thread resolved.
- **P2: bound evidence growth.** Both transition and verification reject more than 32 unique evidence references. PR #57 P2 thread resolved.

## CHX-018 - public login, session and deployment boundary

- **Distributed admission.** `api/auth/login.ts` calls `admitDistributedLoginAttempt` before password verification. `src/platform/rate-limit.ts` requires an HTTPS endpoint and bearer token. Missing configuration, network failure or malformed response fails closed; a shared denial returns 429. The public route does not use the per-isolate Map in `src/platform/auth.ts`.
- **Cookie contract.** Login writes `SESSION_COOKIE_NAME`; session and motor snapshot read the same `chx018_session` constant. Regression: `CHX-018 login/session/gateway share one cookie contract`. PR #61 P1 thread resolved.
- **Historical login-rate findings.** The PR #59 medium findings and PR #60 P1 about per-isolate admission are addressed by the shared adapter and fail-closed behavior. PR #82 adds six mocked regression tests: missing config, hashed identity, bearer auth, shared denial, malformed response, network failure and non-HTTPS endpoint. CI #120 and post-merge #122 success; local `npm run verify`: 373 tests, 363 pass, 0 fail, 10 skipped.
- **Deployment policy P1 remains.** `vercel.json` configures serverless functions. Two linked Vercel projects (`cherubim-xii` and `cherubim-xii-z6lc`) have production deployments in `READY`, both on commit `0066bc784b55620a2c6233e73f576c4ddbcd8973` created 23/12/2026 02:58:51Z. Deployment history includes PR #59 commit `2e02be0` and PR #61 commit `51cf179` as READY; PR #60 commit `2f868ce` is ERROR. These are automatic Git-linked deployments; no manual deployment or Vercel configuration change was made by the assistant. Keep the P1 open until the owner decides whether to retain or disable the serverless deployment surface.

## CI and deployment evidence

| Change | Head / merge SHA | GitHub Actions | Result |
|---|---|---|---|
| CHX-016 PR #78 | `eb142c66...` / `72b621ad...` | #110 / #111 | success / success |
| CHX-011 guard PR #80 | `a410c2bf...` / `91344c40...` | #116 / #118 | success / success |
| Phase 9 design PR #81 | `94f4e835...` / `df34e8ba...` | #119 post-merge | success |
| Login admission tests PR #82 | `54630f48...` / `70ebb8b...` | #120 / #122 | success / success |
| Documentation audit PR #83 | `33372454...` / `bca7cdf...` | #121 / #124 | success / success |
| Current main at PR #83 merge | `bca7cdfb8ac17566a6419edc9f2fa4ac9a1fc009` | #124 | success |
| PR #84 public-main/Vercel documentation | `b302d004...` | #129 | success; draft |
| PR #85 CHX-018 HMAC pseudonym hardening | `f4a968e5...` | #130 | success; draft; Codex review blocked by quota |

GitHub has no Vercel status context on current main `bca7cdf`, but Vercel API read-only inspection shows both linked production projects `READY` on older commit `0066bc7`; current main is not the deployed SHA. Environment variable metadata was inspected with decryption disabled: both projects contain sensitive Supabase/Postgres project-scoped variable names, while the CHX018 limiter/session/admin/motor variable names do not appear in the project-scoped lists. Team-shared variables could not be enumerated with the available read-only listing, so effective runtime configuration and login/motor state are not asserted. No values were retrieved. The application code fails closed if required configuration is absent. No deployment, environment or project setting was changed by the assistant. Read-only preview queries for the PR #84 and #85 branches returned no deployment records in either linked project.

## Governance and residuals

- PR #48/#52 security-review P1 threads remain open; no independent security approval exists for the current CHX-016 runtime tree.
- PR #59 deployment-authorization P1 remains open: Git-linked production deployments occurred automatically on older commits; no manual deployment or Vercel setting/environment change was initiated by the assistant.
- GitHub reports `main` as unprotected, required status-check enforcement `off`, and no `.github/CODEOWNERS`. GitHub therefore does not enforce the review/CI gates at repository level.
- `DEVELOPMENT_CHECKPOINT.json` remains untouched. No providers, inference, workers, persistent services or grants were activated by the assistant. Vercel production deployments described above are historical automatic Git-linked deployments; no production configuration was changed here.

## Next gates

1. Complete independent security review of CHX-016 on the exact current main SHA and resolve PR #48/#52 P1s.
2. Decide explicitly whether to retain automatic production deployments and the serverless API surface or disable/remove them; do not change the deployment configuration without owner authorization.
3. Keep the shared rate limiter unconfigured and login fail-closed until a real endpoint/token is approved and tested.
4. Keep CHX-011 trial execution blocked until a real OS sandbox is implemented and independently reviewed.
5. Keep Phase 9 design-only until tenant identity, RLS, key custody, isolated workers, backup/restore and adversarial tests are implemented.

## CHX-018 identity pseudonym hardening (PR in progress)

The original distributed limiter key used an unkeyed SHA-256 of the caller address. Although the address was not sent in clear text, IPv4 candidates can be enumerated against a plain digest; this is pseudonymization, not anonymization. The hardening branch changes the external key to HMAC-SHA-256 with a dedicated application-only `CHX018_RATE_LIMIT_HASH_SECRET` (minimum 32 UTF-8 bytes). The secret is not sent to the limiter; the provider receives only the 64-character keyed digest. Secret rotation changes the external identifier and therefore resets the provider-side bucket unless the provider supports an explicit migration.

The request uses HTTPS-only URL validation, rejects URL userinfo/fragments, and sets `redirect: error` to avoid forwarding the bearer token across redirects. Missing/short secret continues to fail closed with HTTP 503 at public login. The shared provider remains unconfigured; no secret or provider has been activated.

Regression tests check HMAC derivation, absence of the raw address in the request body, key rotation, minimum secret length, input bounds, HTTPS, and redirect policy. The branch is not merged until the exact-head CI and security review complete.
## Public repository scan - 24/12/2026

Repository visibility is `public` by the owner's explicit decision. A local pattern scan of 1,206 blobs across all reachable references found seven high-confidence pattern matches; all were synthetic fixtures in security tests, including a deliberately fake private-key block. The only historical environment/key-like path was `.env.example`. No operational credential was identified. This was a high-confidence pattern scan, not a certified external secret scan; provider-side secret scanning should be rerun after public exposure.

PR #83 merged this audit into `main` at `bca7cdfb8ac17566a6419edc9f2fa4ac9a1fc009`; CI #121 (PR head) and #124 (post-merge) succeeded.

## PR #85 - pseudonym privacy hardening

- The old limiter key was an unkeyed SHA-256 of the source address, which permits candidate enumeration. PR #85 changes it to HMAC-SHA-256 with an application-only `CHX018_RATE_LIMIT_HASH_SECRET` (minimum 32 UTF-8 bytes); the secret is not sent to the provider.
- Requires a valid HTTPS endpoint without userinfo/fragments and uses `redirect: error` to prevent Bearer forwarding. Missing/short key still returns HTTP 503 before password verification.
- Local verification on exact PR head `f4a968e5e896e6d7bf7bb255a5f876910dfc0273`: 378 tests, 368 pass, 0 fail, 10 skipped; focused suite 11/11. GitHub Actions #127 on current PR head `f4a968e5e896e6d7bf7bb255a5f876910dfc0273` completed `success`.
- Codex code/security review was requested but blocked by its usage limit. PR #85 remains draft; no independent approval and no merge.
