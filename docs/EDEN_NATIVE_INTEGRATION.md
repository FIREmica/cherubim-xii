# EDEN native integration in CHERUBIM XII

## Source and platform boundary

The local Base44 export was used only as a source reference. No Base44 SDK, authentication middleware, cloud entity client, hosted database, platform secrets, or Base44 runtime is included in this integration. The former local Base44 development process was stopped. The exported source folder is retained locally as a reference until migration is complete; it is not a runtime dependency.

The only target repository is FIREmica/cherubim-xii. This work is isolated on feat/eden-native-integration. main is unchanged.

## Base44 source inventory and disposition

The complete local export is retained at `C:\CHERUBIM-EDEN` for reference. Its business rules were audited by module and entity; the export's framework and platform runtime were not copied.

| Export source | Native disposition |
|---|---|
| `src/lib/areas.js` and commercial plan fallback in `commercial-fns.js` | Ported to `src/eden/catalog.ts`; seven areas, four segments, four fallback plans. |
| `Organization`, `Mission`, `MemoryEntry`, `AuditEvent` entity schemas | Re-expressed as signed organization records/events and the existing CHERUBIM Memory/IntegrityStore contracts. Base44 RLS is not copied. |
| `DeveloperScan` and `developer-checks.js` | Ported to the bounded native deterministic scanner and signed report registry. The Base44 file URI/storage flow is replaced by local bounded text upload; source bytes are not retained. |
| `commercial-fns.js` | Organization, mission, quota, approval and lifecycle rules are re-expressed in the native service. Plan mutation/pricing is not enabled; entitlement views derive from signed local state. |
| `Plan` entity | Fallback limits are retained as signed snapshots. The export did not provide usable monthly price values, so prices and billing remain disabled. |
| `Product` entity | Schema only; no product records were present in the export. No products or prices are invented. |
| `EngineContract`, `engine-contracts.js`, `engine.server.js` | Base44 secret-based HTTP adapter is excluded. Native CHERUBIM diagnostics, local queue, signed grants and worker are authoritative. |
| `AiUsage`, `ai.server.js`, AI parts of `server-fns.js` | Base44 AI gateway and credit accounting are excluded. Organization proposals use deterministic local templates; no model call is made. |
| `User`, `auth-middleware.js`, `AuthContext`, MFA and OAuth routes | Base44 accounts, cookies, RLS and MFA are not migrated. The existing local supervisor/observer session, CSRF and suspension controls remain the only console access boundary. |
| React/TanStack routes, UI components, `base44Client.js`, `base44/`, Wrangler config and platform files | Business workflows are re-expressed in the existing CHERUBIM console. No Base44 client, TanStack app shell, deployment config, `.env.local`, secrets or `node_modules` are copied. |

This is a source-code migration, not a Base44 account or hosted-data migration. The local export folder remains an offline reference and is not started as a service.

## Integrated catalogue

- Seven commercial areas and their guardian associations.
- Four audience segments.
- Four plan fallback definitions copied from the exported commercial server code.
- No monthly prices were present in the export data; no prices, payment processing, subscriptions, or credits are invented or enabled.
- Plan limits are stored as a signed snapshot on each organization. The local workspace additionally caps the registry at 100 organizations, 200 mission records per organization, and 4,096 signed audit events total; these safety caps can be lower than a plan's monthly marketing quota.

Plan fallback values:

| Plan | Organizations | Mission proposals/month | Organizational mandate slots | Declared budget ceiling |
|---|---:|---:|---:|---:|
| Free | 1 | 5 | 3 | USD 0 |
| Professional | 3 | 30 | 12 | USD 2,000 |
| Business | 5 | 100 | 12 | USD 8,000 |
| Enterprise | 999 | 9,999 | 12 | USD 100,000 |

The twelve global guardian identities and canonical MANDATUM contracts always remain in CHERUBIM. Plan mandate slots limit how many organizational role overlays can be configured; they do not change, suspend, or replace the twelve global identities. The Free plan defaults to CHX-03, CHX-07, and CHX-11 so its three slots can support the bounded knowledge workflow; higher plans include all twelve.

## Organization persistence and governance

Organization records are persisted in the existing local IntegrityStore/SQLite layer. The registry is root-signed; individual organization records and lifecycle events are signed by the human supervisor. Each organization has a revision counter and an append-only, per-organization event hash chain.

Lifecycle:
1. Create a deterministic local organization draft.
2. Inspect its sector, brief, plan snapshot, budget, departments, and allowed guardian overlays.
3. Explicitly approve the draft to activate it.
4. Pause or resume it with a new human-signed event.

The initial organization structure groups the included guardian overlays under CUSTODIA, MINISTERIUM, FOEDUS, and VIGILANTIA. Organizational overlays have no additional tools or execution authority. The canonical MANDATUM contracts remain the only source of technical authority.

This is a single local supervisor workspace. It does not yet implement multi-user tenant isolation, customer accounts, invitations, or remote SaaS organization boundaries.

## Organization-specific memory

Each organization receives its own deterministic Memory-engine store in the existing IntegrityStore. Store identity is derived from the signed organization ID; records cannot be shared across organizations. Memory uses the existing structured fact schema, not free-form notes: storage server, web server, or notice; offline, online, or notice state; blocked or no-impact classification.

A guardian can propose an individual or collective fact under a short-lived human-signed lease. Proposals enter quarantine and require explicit human admission. Only verified collective facts are passed to a worker, and only when the signed EDEN mission binding names that same organization. Individual facts remain scoped to their guardian. Read-only observers see collective records only. No memory is automatically promoted from a mission report.

## Mission workflow

Missions can be proposed under an active organization, with an included guardian, area, priority, success criterion, and a proposed token ceiling. The plan's monthly proposal quota is enforced using the signed plan snapshot. The proposed ceiling is commercial metadata only; it does not reserve inference tokens.

A human first approves a proposal for engine review. That approval alone issues no technical grant and starts no worker. The supervisor must then open an existing CHERUBIM operation window. EDEN builds a deterministic plan only when the objective matches an implemented planner category and every required guardian is included in the organization's plan. The signed queue specification binds the organization ID, EDEN mission ID, and responsible guardian; the organization audit records the execution ID and specification hash.

A separate human action signs the technical grant. EDEN missions receive one attempt and the operation window has a zero-token inference budget. A further explicit human action starts a worker filtered to that single job ID; it cannot claim unrelated queue jobs. The worker loads only that organization's verified collective memory. Reports remain in the signed operation result and are not automatically admitted to memory. Cancellation uses the existing queue controls and fencing.

## CHERUBIM Developer

The exported deterministic code checks were ported into a native scanner with fifteen checks, including the long-line check. It accepts bounded text files up to 400 KB, does not execute source code, and does not contact a model or external service.

The supervisor-only endpoint requires the existing session and CSRF token. Read-only observers cannot submit scans. The scan record is human-signed and stored under the existing integrity boundary. It contains the file name, language, SHA-256 source hash, deterministic findings, and Markdown report. Source contents are not persisted. Credential and private-key excerpts are redacted before they enter the report.

This is static pattern checking, not a full security audit, compiler, dependency scanner, dynamic test runner, or proof of correctness.

## Explicitly not migrated yet

- Free-form organizational notes, semantic retrieval, and automatic learning. Current memory is a bounded structured-fact schema with human admission.
- Multi-user identity, roles, tenant isolation, invitations, and customer access. This remains a single local supervisor workspace.
- AI-generated organization proposals. Current planning and scanning are deterministic and local; they make no model calls.
- General-purpose mission execution outside the implemented deterministic planner categories.
- Editable product/plan pricing, payments, subscriptions, and billing.
- Autonomous software modification, patch application, and deployment.
- Remote/cloud hosting of the EDEN commercial application.

No production service was changed. No Base44 cloud data or credentials were copied. The original CHERUBIM main branch and its existing signed mandates, evidence, queue, and worker authority were left unchanged.
