# Frozen scope — Resolve MVP

Revised 15 November 2026 at the owner's request: finish the useful core first and defer extras. This is an authorised replacement of the original all-features release requirement. It changes planning, not existing application code.

## The product in one sentence

A support agent logs in, manages fictional ParcelDesk tickets, and uses AI to classify problems, draft replies from help articles with sources, and find similar resolved tickets through one controlled tool.

Primary learning: React/TypeScript, Node.js, GraphQL, PostgreSQL/pgvector, LLM integration, embeddings, RAG and native tool calling. Existing pretrained models provide inference; we write the application around them.

## What counts as the first finished version?

1. Sign in/out using the manager/agent accounts already implemented.
2. View, search and filter a paginated inbox; create a ticket; change its status, category, priority or assignee; add notes and save replies.
3. Read a small seeded help library. The owner maintains articles in repository fixtures and indexes them with a command; a browser article editor is later work.
4. Use three real AI actions: summarise/classify, draft with cited documentation, and find similar resolved tickets through a model-requested tool executed by our backend.
5. Review AI output before applying changes or saving replies. Show missing evidence, provider errors and quota limits honestly.
6. Demonstrate the core locally with Ollama and online with Cloudflare, Vercel and Neon, within free plans. Hosted access uses seeded credentials shared privately with a reviewer; no anonymous workspace creation yet.
7. Record a small reproducible evaluation and a short demo guide. Measurements are observed, not estimated.

Example: open a CSV import failure → classify it → retrieve the import guide → generate a cited draft → read its source → edit/save the reply → resolve the ticket. Demonstrate the separate similar-ticket tool action too.

## Original features: now versus later

| ID | MVP requirement | Deferred expansion |
|---|---|---|
| F01 | Existing seeded login/logout, sessions and server-derived workspace scope | Anonymous Enter demo, temporary workspaces, visitor provisioning/cleanup |
| F02 | Inbox, search, status filter, bounded cursor pagination | Extra category/priority/assignee filter controls and URL-persisted filters |
| F03 | Create/view/assign/update tickets, notes and saved replies | None needed for the core workflow |
| F04 | Version checks prevent silently overwriting edits | Dedicated activity feed and full before/after audit history |
| F05 | Seeded article list/reader; owner CLI indexing; current-version source tracking | Manager browser editor, version-history/archive UI, indexing progress UI |
| F06 | Summary, category, priority and rationale; human applies changes | — |
| F07 | Custom retrieval, real cited drafts, evidence view and insufficient-evidence state | — |
| F08 | One native read-only findSimilarTickets round trip, validated and scoped | — |
| F09 | Minimal AI run records needed for results, citations, debugging and measurement | Insights dashboard and helpfulness feedback UI |
| F10 | Focused functional/access tests, small real AI evaluation and browser smoke checks | Full 100-case study, repeated baselines, load testing and optimisation campaign |
| F11 | Live free hosted app, privately shared seeded agent login, bounded usage | Anonymous one-click isolated demos |
| F12 | Manual checked Vercel CLI deployments | Jenkins automation, five-run timings and failed-pipeline demonstration |
| F13 | Setup/demo guide, measured small-sample results, honest resume claims | Public /evaluation page and elaborate portfolio reports |

Deferred items remain useful ideas, not prerequisites or promises to implement automatically. Revisit them after the MVP works.

## Limits that keep it small

- One fictional product, English text, synthetic data only. Seed 20 tickets and 10 concise articles spanning the four categories. No real customer data.
- OPEN / IN_PROGRESS / RESOLVED; IMPORT_EXPORT / ACCESS / SYNC / OTHER; LOW / NORMAL / HIGH.
- One seeded workspace per runtime environment, with manager and agent accounts. Keep workspace checks in all data access; use a second workspace only in isolated access tests. Hosted reviewers share synthetic demo state; this is not an isolated visitor session. Keep manager credentials private.
- Replies are saved inside the app, never emailed. No uploads, crawling, external integrations, invitations, password reset, SSO, billing or organisation administration.
- Retain current React/Vite/Apollo, Node/Yoga, Drizzle/PostgreSQL/pgvector, Ollama and Cloudflare choices. No extra service, AI framework, queue, Redis, Kubernetes or MCP server is needed.
- Start with ordinary React forms and existing CSS. Add a dependency only for a concrete need; the old UI library list is not an installation checklist.
- Default pages 20, maximum 50. Keep existing input/token/time limits. Index the small corpus through a bounded owner command; no background workers.
- Maintain article version/profile provenance and do not mix local and hosted embeddings. Do not query partial or superseded indexes. A CLI can process bounded batches without a new indexing screen.

## Necessary safeguards, introduced with the feature

Keep existing password hashing, opaque cookie sessions, logout invalidation, expiry, Origin/CSRF checks and server-side roles. These are reusable login plumbing, not new features to rebuild. Hosted cookies must be Secure. Never publish credentials or place them in browser code.

Add workspace/role checks when implementing the corresponding ticket/article operation. Keep parameterised SQL, input limits, safe text rendering and ticket version checks. Before any public application deployment, finish persistent login throttling and bounded GraphQL requests; test rejected origins, expired/logged-out sessions and cross-workspace access. The existing local-only server guard stays until these hosted checks pass.

Before hosted AI is enabled, enforce database-backed usage/concurrency limits, bounded provider calls and output lengths, timeouts and duplicate-request protection. A quota failure stops inference; it never triggers a paid fallback. Apply user-level AI quotas to seeded users too (not only the old DEMO workspace kind): initially 10 actions/day/user and 2/minute/user, one active action/user, global 100 actions/day, 300 provider attempts/day including indexing/retries, and two concurrent hosted calls. These are conservative app controls, not a promise of fitting all requests into provider allowances; free-plan enforcement remains the hard spending boundary. Validate structured responses, source labels and tool arguments. The model cannot choose permissions or execute arbitrary SQL.

Focused checks are part of each feature. They do not require building an enterprise security framework or a large benchmark suite first.

## Contract precedence and completion

This scope and docs/07-IMPLEMENTATION.md override the older expanded requirements. Detailed architecture, UX, data, API, AI, evaluation and delivery documents are references only where they apply to this MVP; their marked later features are not gates.

contracts/schema.graphql currently describes the larger design. During guided implementation, reduce unused operations and dependent required fields to the active MVP contract, keeping implemented auth compatible and updating types/operations together. Do not implement placeholder resolvers or fabricate data to satisfy deferred fields. No schema/code changes are performed by this planning revision.

MVP completion means the revised M1–M6 checks and a concise evidence handoff pass. M0 remains complete. M7 (Jenkins) and the expanded M8 portfolio work are optional later phases. Missing live AI or hosted capability remains a visible blocker, never a completed/mock-only MVP.

All required resources remain free. Recheck provider capabilities and free-plan rules before deployment; historical M0 checks are evidence for their date, not permanent guarantees. Do not activate a paid plan, trial or overage. No production SLA or real-user adoption is claimed.
