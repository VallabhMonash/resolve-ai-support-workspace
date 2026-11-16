# Implementation milestones — MVP first

Revised 15 November 2026. Follow [the MVP scope](00-SCOPE.md). Build a working slice, check it, explain it, then move on. The owner pastes application code file by file in practical batches; the assistant may maintain documentation and run authorised checks. Do not write application code directly unless the owner changes that instruction.

## M0 — compatibility (complete)

Keep the original scripts, measured results and learning journal. They proved local/hosted capabilities; they are not the finished application. Recheck changing provider conditions before relying on them for deployment.

## M1 — use the login we already built (in progress)

Already present: React/Apollo client, local Node/Yoga backend, three authentication tables, migrations/seed, password hashing, sessions, logout and an authentication check script.

Next: build the login form and signed-in view/logout; show loading and invalid-login messages; clear/refetch Apollo session data on account changes. Keep the server local-only for this checkpoint. Add a placeholder-only .env.example and concise setup commands. Use existing styles and simple React forms.

Pass: typechecks/build pass; both accounts can sign in through the browser, reload with a session, and sign out; old cookies fail after logout; invalid login and invalid Origin/CSRF are rejected. Repeated migrations/seeding preserve accounts. Record a focused browser check; do not block on a large browser suite or anonymous demos.

Explain: password hash protects the stored password; session cookie is the browser's temporary pass; server checks the pass on each request. Preserve this code rather than replacing authentication.

## M2 — usable tickets

Build inbox/detail/create views, text search and status filter, bounded cursor pagination, assignments, status/category/priority changes, notes and saved replies. Seed 20 synthetic tickets. Version checks reject stale edits. No separate activity feed or analytics page.

Before adding operations, narrow the expanded GraphQL contract to the MVP as needed, update client/server types together, and avoid no-op resolvers. Handwritten typed operations are acceptable initially; code generation is optional until it removes real duplication. Enforce signed-in/workspace checks in every new resolver/service and test them with two workspaces in an explicitly isolated test target.

Pass: create → find → open → update → comment/reply → resolve works; stale edits and cross-workspace IDs are rejected. Both roles can use tickets. Run one focused browser flow and inspect a narrow screen/keyboard interaction.

Explain: a React button becomes a GraphQL mutation, a checked database write and refreshed screen.

## M3 — small searchable help library

Seed 10 concise articles and add list/reader screens. Maintain articles in versioned fixtures; edits/reindexing use owner commands rather than a browser editor. Implement chunking, embeddings, stored source text/version/profile and exact vector retrieval. Use 10 separate development questions for prompt/retrieval tuning.

Index bounded batches, safely retry unfinished work and expose only fully indexed current versions. Preserve historical sources used by saved drafts. Keep the two embedding profiles separate. Do not add background services or an indexing dashboard.

Pass: real queries retrieve stored passages; reruns do not duplicate chunks; changed or partially indexed articles and wrong-profile vectors cannot enter retrieval. Owner changes/indexes one article and explains the result.

## M4 — real AI in the ticket page

Implement the shared local/hosted adapters and three actions: summary/classification, RAG draft with citations, and one native similar-ticket tool round trip. Human review remains required before saving changes. Store run results/citations and timings; no feedback or insights screen.

Build bounded calls, timeout/error handling, input/output validation and duplicate-request protection alongside these actions. Add persistent hosted usage/concurrency controls before hosted inference is reachable. Never hold database transactions open while awaiting a model. Preserve existing numerical/token limits where relevant.

Pass: actual local models complete all three actions; source labels resolve to retrieved passages; tool name/args/scope are enforced; missing evidence, malformed output, timeout and quota failure are handled honestly; non-AI ticket work still functions. Hosted equivalents must pass in M6.

Learning: trace one RAG answer and one native tool round trip. Owner makes one small prompt change and records the observation; no invented exercise completion.

## M5 — small, honest measurements

Use 20 held-out synthetic cases (5 per category), separate from the 10 development questions: 16 with labelled supporting articles and 4 with no supporting article. Owner reviews labels; unreviewed results remain provisional. Run one complete local evaluation initially, storing corpus/prompt/profile versions, raw outcomes, timings and failures.

Report category accuracy out of 20, retrieval Hit@5 out of 16, answer/abstention outcomes and manual source-support review with explicit denominators. Add 5 dedicated similar-ticket tool cases, recording complete request → execution → response outcomes. Record per-action latency as small-sample measurements, not a throughput benchmark. No minimum score is invented; investigate failures and disclose remaining quality limits.

Pass: a rerunnable command and readable report reproduce observed counts; failures are included; deterministic tests cover access, citation validation and tool boundaries. One browser journey covers login → ticket → draft review/save; tests may use clearly labelled mocks while real-model checks stay separate.

Deferred: 100-case study, three repetitions, baseline comparisons, confidence intervals, load tests, mandatory optimisation and repeated Lighthouse runs. Do not claim a before/after improvement without a real baseline.

Learning: owner explains the numerator/denominator of one result and what it cannot prove.

## M6 — live free MVP and short handoff

Recheck free plans/models and deploy the actual app through Vercel CLI using an isolated hosted Neon target and Cloudflare. Keep development/test data separate; never reset a normal runtime DB for tests. Configure origins, Secure cookies, secrets and routing; remove the local-only guard only after hosted configuration is validated.

Before public exposure: persistent login throttling, request/body/depth/list bounds and one-root-mutation enforcement, plus bounded query fan-out (cost validation or an equivalent restrictive operation policy). Keep database-backed AI quotas/concurrency limits. Check no credentials are in source/bundles/logs and hosted settings reject mock AI/localhost inference. No anonymous Enter demo endpoint.

Provide seeded agent credentials privately for demonstrations; hosted reviewers share fictional state. Keep manager credentials private. Run health, login/logout, ticket workflow, live cited draft and native tool checks with the Mac/Ollama stopped. Record a few hosted action timings, labelled smoke measurements rather than a full hosted evaluation.

Pass: reviewed changes build, focused checks pass, full live workflow works online on free plans, limitations and quota behaviour are visible. CLI preview verification precedes production release; no automatic destructive migration or unreviewed DB reset. Record deployed revision and restore instructions. The compatibility endpoint alone does not satisfy this phase.

Handoff: short setup/demo guide, screenshots, small evaluation report and truthful resume bullets. This completes the MVP; public /evaluation and a large portfolio package are unnecessary. Keep STATUS.md and plain-language learning notes current.

## Later — only after choosing to expand

M7: local Jenkins automation with test-gated releases and demonstrated failure/rollback handling.
M8: broader evaluations/benchmarks, richer portfolio reports and walkthrough.
Other backlog: anonymous isolated demos, article editor/indexing UI, activity feed, feedback and insights, extra inbox filters. No backlog item blocks MVP completion.

## Commands and checks

Reuse existing npm scripts. Add scripts only with the feature that needs them: build/typecheck, target-safe seed/migrate, indexing, focused tests, small evaluation and deployment. Do not create every command from the former full plan upfront. Tests that modify/reset data require an explicit isolated target. Live AI evaluations are manual and quota-bounded, not part of every build.

For each slice record files/commands, observed results, skipped checks, owner exercise status and one next action. Software checks and measured model quality are different evidence.
