# CHX-013 Phase 9 — Hybrid Readiness Threat Model and Acceptance Gates

**Status:** DESIGN ONLY / NOT READY FOR CLOUD RUNTIME
**Baseline:** `main` `e5d695c9620b19cfb77cdb162f596611b4381ee7` (24/12/2026)
**Scope:** EDEN hybrid-readiness design; no runtime, provider, deployment or tenant onboarding.

## 1. Executive decision

EDEN is a local-first, single-supervisor system. Its current organization and memory namespaces provide useful logical separation, but they do not constitute authenticated multi-tenant isolation. The repository has no production cloud database, tenant-aware authentication boundary, tenant-specific key custody, isolated cloud worker runtime or operational PostgreSQL backup/restore path.

**Decision: NO-GO for cloud runtime or real tenant data.** Phase 9 remains a design and verification task. Existing local organization separation must not be described as tenant isolation. No cloud service, provider, worker, scheduler, secret, billing integration or production deployment is authorized by this document.

## 2. Verified current architecture and limits

| Area | Evidence in current tree | What is present | What is not established |
|---|---|---|---|
| Organization registry | `src/eden/organizations.ts` | One signed registry (`eden-organizations`) stored through `IntegrityStore`; organization records and events are signed and revision chained | No authenticated tenant principal or `tenantId` in `OrganizationRecord`; no separate tenant database boundary |
| EDEN memory | `src/eden/memory.ts` | Deterministic store ID derived from `organizationId`; mission binding includes organization, mission and guardian IDs | No tenant authentication, tenant key, RLS or independent storage account |
| Authority | `docs/SECURITY_MODEL.md`, `docs/ROOT_CUSTODY.md` | Local human supervisor, signed authority, role distinctions and local custody procedures | Root and supervisor keys are held in one local trusted process; no HSM, two-person control or remote tenant authority |
| Persistence | `src/persistence/integrity.ts`, `docs/CHX009R_BACKUP_RESTORE.md` | IntegrityStore, SQLite integrity references, encrypted SQLite backup and isolated restore tests | No operational PostgreSQL backup/restore or per-tenant recovery boundary |
| Public web | `docs/PUBLIC_WEB_SECURITY.md` | Static informational portal | No public console/API or authenticated tenant application |
| Worker lifecycle | `src/operation/*` and CHX-017A contracts | Explicit authorization, leases, fencing, cancellation and deterministic queue contracts | No tenant-scoped worker pool or OS sandbox for untrusted candidate execution |
| GitHub integration | `docs/GITHUB_APP_TECHNICAL_ROADMAP.md` | Architecture proposal and ports | No GitHub App, webhook, third-party repository access or deployed integration |
| Budget | CHX-016 accounting | Bounded mission ledger, reservations, receipts and fail-closed uncertainty | No per-tenant billing, payment collection or independently enforced cloud quota |

These are source/document observations, not a cloud penetration test or external certification.


## 2.1 Repository merge governance

The GitHub branch metadata for `main` was checked on 24/12/2026. It reports `protected=false`, `protection.enabled=false`, and `required_status_checks.enforcement_level=off` with no required contexts. No `.github/CODEOWNERS` file was found. Therefore GitHub does not enforce independent review or required CI at the repository level; those gates currently depend on operator discipline. A green workflow run is evidence, but it is not a merge gate while branch protection remains disabled.

Before any cloud runtime, configure a repository ruleset that requires pull requests, at least one independent approval, dismissal of stale approvals, the exact required CI contexts, CODEOWNERS review for security-sensitive paths, and prohibits force-push and branch deletion. Restrict bypass to a separately audited emergency role. This document does not change repository settings.

## 3. Assets and trust boundaries

**Assets to protect:** tenant identity and membership; organization/mission data; memory and source material; signed grants and execution receipts; root/supervisor/tenant keys; token and monetary budgets; backups; audit records; worker artifacts; provider credentials; deliverables and acceptance records.

**Trust boundaries:**

1. Human identity provider and authenticated session to the application gateway.
2. Gateway tenant context to application services and persistence.
3. Tenant-scoped database rows, object storage, memory, cache and search indexes.
4. Supervisor authority to mission grant and worker claim.
5. Worker process/VM to host, filesystem, network and secrets.
6. Key-management service to application, workers and backup/restore.
7. Audit/telemetry pipeline to operators and external monitoring.
8. Backup archive to restore environment and current revocation/checkpoint authority.

The tenant ID must be derived from a validated server-side principal. A client-supplied organization ID is a resource selector, never proof of tenant membership.

## 4. Threat register

| ID | Threat | Required control | Minimum adversarial evidence | Gate |
|---|---|---|---|---|
| H-01 | IDOR or tenant-ID substitution reads/writes another tenant | Server-derived tenant context; deny-by-default authorization; tenant-scoped repository APIs | Cross-tenant GET/POST/PATCH/DELETE attempts for every resource type are denied and audited | P0 |
| H-02 | Database query or pooled connection leaks tenant context | PostgreSQL RLS plus composite tenant keys/FKs; transaction-local context; reset on pool release; non-owner application role | Cross-tenant SELECT/INSERT/UPDATE/DELETE tests under the real app role; pooled-connection context-leak tests | P0 |
| H-03 | Memory, cache, search or object-store namespace collision | Tenant ID included in every key and lookup; tenant-bound content hashes; separate ACL checks | Identical resource IDs across tenants cannot read, overwrite, deduplicate or invalidate each other | P0 |
| H-04 | Confused deputy or privilege escalation through guardian/worker | Signed grant binds tenant, organization, mission, guardian, plan, queue, budget, expiry and fence | Tampered tenant/mission/guardian, stale lease, revoked grant and cross-tenant replay all fail before side effects | P0 |
| H-05 | Worker escape or host compromise | Ephemeral OS sandbox/VM, non-root identity, read-only base, bounded writable workspace, no host secrets, egress deny-by-default, CPU/memory/PID/time limits | Escape, symlink, path traversal, network egress, process-spawn and resource-exhaustion tests | P0 |
| H-06 | Shared root or tenant key compromise | External KMS/HSM or equivalent custody; envelope encryption; tenant key separation; rotation/revocation; least privilege | Cross-tenant ciphertext/key substitution, revoked key, stale key and restore-with-wrong-key tests | P0 |
| H-07 | Backup restored into the wrong tenant or rolled back | Tenant-bound encrypted manifest, external current checkpoint/revocation reference, quarantine restore | Tenant A backup into tenant B rejected; old checkpoint and revoked authority cannot reactivate | P0 |
| H-08 | Logs, traces or metrics expose secrets or another tenant's data | Structured redaction, tenant-scoped access, minimal metadata, retention/deletion policy | Canary secrets and tenant markers never appear in unauthorized logs, traces or dashboards | P1 |
| H-09 | Budget exhaustion or noisy-neighbor denial of service | Per-tenant and global rate/usage limits, bounded queues, admission control and fail-closed unknown usage | Parallel tenant load cannot exceed either tenant quota or global safety ceiling | P1 |
| H-10 | Supply-chain or deployment misconfiguration exposes runtime | Reproducible builds, dependency review, signed artifacts, environment separation, no public admin route | Deployment policy, artifact provenance, secret scan and external attack-surface test | P1 |
| H-11 | Incident cannot be contained or reconstructed | Tenant-scoped immutable audit, emergency suspension/revocation, restore drill and operator runbook | Tabletop and technical drill: revoke tenant key, suspend worker, preserve evidence, restore in quarantine | P1 |

## 5. Target architecture requirements

### 5.1 Identity and authorization

- Introduce a tenant principal only after selecting and reviewing an identity protocol and provider; this document does not select or connect one.
- Bind every session to a tenant, subject, role, authentication time, expiry and revocation epoch.
- Derive tenant context in trusted middleware. Never trust tenant IDs from request bodies, headers or model output without checking membership against the authenticated principal.
- Require explicit role and capability checks for organization administration, mission approval, worker execution, billing and audit access.
- Keep root authority, tenant administration and worker identity distinct. Workers receive only a short-lived, mission-scoped capability.

### 5.2 Persistence and data isolation

- Use tenant-scoped composite keys and foreign keys. A child row must not reference a parent in another tenant even if the resource IDs collide.
- Enforce PostgreSQL RLS as defense in depth; the application role must not own tables or bypass RLS. All access paths must also enforce tenant scope in application code.
- Set tenant context transaction-locally and clear it before returning pooled connections. Reject queries when context is absent or malformed.
- Include tenant identity in memory, cache, object-storage, search and idempotency keys. Never share a cache entry solely by organization or mission ID.
- Keep audit records tenant-scoped while retaining a separately controlled platform-security channel for cross-tenant incident response.

### 5.3 Keys and secrets

- Do not place root, tenant, provider or database credentials in repository files, logs, client bundles or worker environments.
- Use a reviewed external key-management boundary for cloud deployment. Envelope-encrypt tenant data with independently revocable tenant data keys.
- Bind ciphertext metadata to tenant ID, object type, schema and key version. Reject cross-tenant decryption and key-version rollback.
- Root-key custody and recovery require a separate threat model, operator procedure and independent review. The current local KeyVault is not a substitute for an HSM or two-person control.

### 5.4 Workers and network

- A worker must be ephemeral and isolated at the OS/VM boundary. A temporary directory, child process, environment filtering or human approval alone is not a sandbox.
- Default network egress to deny. Permit only explicit, tenant-bound destinations and protocols after a separate approval; do not expose cloud metadata endpoints or host control sockets.
- Bind each job to tenant, mission, plan hash, grant, budget, lease, fence and deadline. Revalidate all bindings before claim, execution and publication.
- Never mount host credentials, root keys, user profiles, Docker sockets or writable source repositories into a worker.

### 5.5 Audit, observability and recovery

- Record tenant, actor, resource, decision, grant/fence, outcome and reason using bounded structured fields. Redact source content, credentials and personal data by default.
- Separate tenant-visible telemetry from platform-security telemetry. Access to cross-tenant telemetry requires an audited operator role.
- Define tenant-specific retention, export, deletion and legal-hold behavior before accepting real tenant data.
- Backup manifests must bind tenant ID, schema, key version, checkpoint and revocation epoch. Restore to a new isolated destination in quarantine; never reactivate automatically.
- Provide a tested incident runbook for tenant suspension, key revocation, worker termination, evidence preservation, notification and recovery.

## 6. Required test programme

All tests must run against the exact release candidate. Database isolation tests must use a real isolated PostgreSQL instance and the same non-owner role used by the application; SQLite-only tests are insufficient for RLS claims.

1. **Identity/IDOR:** tenant A attempts to access tenant B organizations, missions, memory, deliverables, acceptance records, exports and audit data using valid and malformed IDs.
2. **RLS and pool reuse:** missing context, forged context, context switch, connection reuse, nested transactions, background jobs and migration role bypass.
3. **Composite references:** duplicate IDs across tenants; cross-tenant foreign keys and idempotency keys are rejected.
4. **Memory/cache:** collision, stale cache, invalidation, deduplication and search result isolation across tenants.
5. **Authority/replay:** grant signed for A presented to B; changed tenant, guardian, mission, queue, budget, nonce, expiry or fence; revoked/stale grants.
6. **Worker isolation:** symlink/path traversal, host filesystem access, metadata endpoint, outbound network, process tree, resource limits, timeout, crash and stale worker.
7. **Key custody:** ciphertext swapping, wrong tenant key, rotation, revocation, missing KMS, KMS outage and key-version rollback.
8. **Backup/restore:** cross-tenant restore, stale checkpoint, missing revocation reference, tampered manifest, wrong key, partial restore and restore quarantine.
9. **Audit/telemetry:** tenant markers and secret canaries across logs, traces, metrics, exports and support bundles; unauthorized cross-tenant queries denied.
10. **Abuse and availability:** noisy-neighbor load, rate-limit bypass, queue saturation, budget races, retry storms and provider uncertainty.
11. **Incident drill:** suspend one tenant without affecting another; revoke tenant key; terminate its workers; preserve verifiable evidence; restore to quarantine.

Each test must record the exact SHA, database role, environment, expected denial, observed result and artifact hash. Do not claim coverage from mocks for controls that depend on PostgreSQL, the OS, KMS or cloud network policy.

## 7. Acceptance gates

Phase 9 cannot be marked complete until all of the following are satisfied:

- [ ] Threat model reviewed and signed by an independent security reviewer.
- [ ] `main` protected by a ruleset requiring independent review, exact CI checks and CODEOWNERS for security-sensitive paths; force-push and deletion disabled.
- [ ] Tenant identity and authorization contracts implemented; no tenant ID is trusted from unvalidated client input.
- [ ] PostgreSQL RLS and composite tenant constraints verified with real PostgreSQL and a non-owner application role.
- [ ] Cross-tenant tests pass for database, memory, cache, files, queues, audit and backups.
- [ ] External key custody and tenant-specific encryption/rotation/revocation are implemented and tested.
- [ ] Worker OS sandbox and network policy are independently tested; no host secrets or control sockets are exposed.
- [ ] Tenant budgets and global safety ceilings pass concurrent adversarial tests.
- [ ] Backup/restore and incident-response drills pass without automatic reactivation.
- [ ] Independent security review reports zero unresolved P1/P2 findings.
- [ ] Explicit human approval is recorded for the exact cloud architecture, provider, data classes, region, budget and deployment scope.

## 8. Non-goals and current stop conditions

This document does not create tenant accounts, provision a cloud database, configure an identity provider, issue credentials, install an App, enable billing, start a worker, connect an AI provider, run inference or deploy production. It does not change `DEVELOPMENT_CHECKPOINT.json` or any operational grant.

Until the gates above are satisfied, EDEN remains local-first and single-supervisor. Use synthetic fixtures only. A cloud preview, successful build or signed local registry is not evidence of multi-tenant security.

## 9. Existing references

- `docs/GITHUB_APP_TECHNICAL_ROADMAP.md` — proposed repository adapter and isolation stages; design only.
- `docs/SECURITY_MODEL.md` — current local-process security boundary.
- `docs/ROOT_CUSTODY.md` — root/supervisor custody and residual risks.
- `docs/CHX009R_RISK_MATRIX.md` — existing risk register and accepted limits.
- `docs/CHX009R_BACKUP_RESTORE.md` — SQLite backup and isolated restore scope.
- `docs/PUBLIC_WEB_SECURITY.md` — static public portal boundary.
- `src/eden/organizations.ts` and `src/eden/memory.ts` — current organization and memory namespaces; not tenant authentication.
- `src/operation/` — supervised queue, leases and fencing contracts.
