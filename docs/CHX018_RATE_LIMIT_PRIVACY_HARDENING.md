# CHX-018 - Distributed login identity pseudonym hardening

**Status:** Implemented in PR #85; draft pending CI and independent security review.
**Base:** `main` `bca7cdfb8ac17566a6419edc9f2fa4ac9a1fc009`
**Head:** `1276eb287fb372a3c3b5a7c44a20fcaa0f9e5054`

## Finding

The previous distributed limiter key was plain SHA-256 of the caller address. The address was not sent in clear text, but IPv4 candidates can be enumerated against an unkeyed digest. A deterministic plain digest is not anonymization and should not be exposed to a third-party limiter as a privacy-preserving identifier.

## Change

- Replace unkeyed SHA-256 with HMAC-SHA-256 using `CHX018_RATE_LIMIT_HASH_SECRET`, a dedicated application-only secret of at least 32 UTF-8 bytes.
- The limiter provider receives only a 64-hex-character HMAC pseudonym. The HMAC secret is not sent to the provider and is distinct from `CHX018_RATE_LIMIT_TOKEN`.
- Validate the configured endpoint as HTTPS and reject URL userinfo and fragments.
- Set `redirect: 'error'` so a Bearer token cannot be forwarded to a redirect target.
- Reject empty or oversized identity inputs and weak/missing HMAC secrets.
- Preserve fail-closed public login behavior: if URL, Bearer token or HMAC secret is missing/invalid, the endpoint returns HTTP 503 before password verification.

## Rotation and operations

Rotating `CHX018_RATE_LIMIT_HASH_SECRET` changes the pseudonym and resets the corresponding provider-side rate-limit bucket unless that provider explicitly supports bucket migration. Keep the secret random, application-only, out of source control and out of logs. Do not configure a real provider or secret as part of this code change.

`.env.example` contains variable names only and no credentials.

## Verification

On Node v24.15.0:

- `npm run verify`: 378 tests, 368 passed, 0 failed, 10 skipped because isolated PostgreSQL was not started.
- `node --test dist/tests/platform-rate-limit.test.js`: 11/11 passed.
- Regressions cover HMAC derivation, no raw address in the body, HMAC secret separation, secret rotation, missing/short secret fail-closed, input bounds, HTTPS, URL userinfo/fragment rejection and redirect policy.
- `git diff --check`: passed.

No shared limiter provider was configured, no HMAC secret was provisioned, and no deployment or production change was made.
