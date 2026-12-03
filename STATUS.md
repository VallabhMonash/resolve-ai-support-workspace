# Resolve status

## Current state

M0 is complete. The local React app has a working sign-in and sign-out screen backed by GraphQL and Neon PostgreSQL sessions. The owner confirmed that tickets can be created, listed, opened and updated in the local app. Status updates use a version check to reject stale edits. Integrated AI and RAG are planned. The Vercel deployment still serves the compatibility probe.

On 15 November 2026 the owner approved [a smaller MVP](docs/00-SCOPE.md). Existing work is retained. Anonymous demos, article editing UI, activity/insights/feedback screens, large benchmarks and Jenkins are deferred. Application code remains owner-pasted; documentation can be maintained by the assistant.

## Milestone tracker

| Milestone | State | Evidence |
|---|---|---|
| M0 — compatibility and free-resource checks | Complete | [Compatibility evidence](docs/COMPATIBILITY.md) and [learning journal](docs/LEARNING-JOURNAL.md); all frozen local, packaging, free-hosting and provider checks passed |
| M1 — foundation and authentication | In progress | Login/logout UI implemented and working locally; full M1 acceptance checklist has not been recorded |
| M2 — ticket workspace | Complete | Owner verified the browser workflow and sample seed. The two-workspace GraphQL check passed on an isolated Neon branch. |
| M3 — seeded knowledge base and embeddings | Not started | Owner CLI indexing, reader UI |
| M4 — LLM features, RAG and tool calling | Not started | M0 provider experiments only |
| M5 — small evaluation | Not started | 20 held-out cases + 5 tool cases planned, not measured |
| M6 — live free MVP and short handoff | Not started | Existing Vercel compatibility deployment does not satisfy this |
| M7 — Jenkins | Deferred | Not an MVP gate |
| M8 — expanded portfolio work | Deferred | Basic evidence/demo guide moves into M6 |

## Next action

Start M3 with the help article and chunk schema for the seeded knowledge base. See [revised milestones](docs/07-IMPLEMENTATION.md).

The owner authorised committing and pushing the M1 foundation and MVP documentation on 16 November 2026. This source checkpoint does not deploy the application or change the existing compatibility deployment.

## External inputs needed during implementation

- Owner-created Vercel Hobby, Neon Free and Cloudflare Free accounts, with necessary credentials configured securely.
- An available personal GitHub repository for the future code and Jenkins polling.
- Owner-chosen manager login credentials for the persistent workspace.
- Owner review of synthetic evaluation labels and a sample of generated answers.

These inputs do not prevent local scaffolding, deterministic tests, documentation or local database work. Do not ask the owner to paste secrets into chat.

## Evidence log format

Date / milestone / commit or file state / commands / passed checks / failed or skipped checks / artifact paths / next action.


## Planning verification

See [planning review](docs/PLAN-REVIEW.md). Local document links and basic GraphQL contract checks passed; runtime/schema compilation and all implementation tests remain future work.

## Evidence log

2026-09-25 / M0 / working tree after commit `3f354f7` / pinned Node 24.21.0 and npm 11.19.0; exercised Ollama version, structured chat, native tool request, query/document embeddings and processor inspection / local structured output, tool request and 768-dimensional embeddings passed / tokenizer, package, Vercel, Neon and Cloudflare checks pending / `docs/COMPATIBILITY.md`, `docs/LEARNING-JOURNAL.md` / owner performs remaining tokenizer and Node/Vercel compatibility checks.

2026-09-26 / M0 / working tree after commit `237eda7` / pinned `@huggingface/tokenizers@0.2.0`; verified Qwen asset checksums; ran encode/decode online and with network denied; inspected npm dry-run manifest / 12-token round trip and local asset packaging passed / Node/Vercel, Neon and Cloudflare checks pending / `scripts/check-tokenizer.mjs`, `assets/tokenizers/qwen3-4b-instruct-2507`, `docs/COMPATIBILITY.md`, `docs/LEARNING-JOURNAL.md` / owner performs the remaining dependency and hosted checks.

2026-09-26 / M0 / commit `a6cf563` plus deployed compatibility state / pinned GraphQL Yoga, GraphQL, Drizzle and `pg`; executed local GraphQL and SQL-generation harness; confirmed Vercel Hobby; built and deployed Node 24 GraphQL function; exercised packaged tokenizer and routing publicly / backend imports, GraphQL execution, parameterised workspace filter, 12-token hosted count, SPA fallback and API exclusion passed; production dependency audit reported zero vulnerabilities / Neon and Cloudflare pending; memory pressure recorded separately; Vercel CLI transitive audit limitation recorded / `api/graphql.mjs`, `scripts/check-backend-runtime.mjs`, `vercel.json`, `docs/COMPATIBILITY.md`, `docs/LEARNING-JOURNAL.md`, `https://resolve-ai-support-workspace.vercel.app` / verify remaining M0 provider checks.

2026-09-26 / M0 / commit `759ffff` plus local runtime state / measured 16 GiB Mac memory before and during simultaneous Qwen and EmbeddingGemma residency / both models ran with 100% GPU assignment; free memory changed from 57% to 26%; zero throttled pages; both requests passed / sustained stress testing not performed / `docs/COMPATIBILITY.md`, `docs/LEARNING-JOURNAL.md` / models unloaded; verify Neon and Cloudflare.

2026-09-27 / M0 / commit `12fa624` plus Cloudflare compatibility working tree / connected to Neon Free through the pooled endpoint with explicit TLS verification; exercised PostgreSQL 18.6, pgvector 0.8.6, temporary `vector(768)` storage and a real Drizzle query; called Cloudflare Workers AI Free for schema-shaped classification, native tool selection and two hosted embeddings; reran the full suite explicitly through fnm on Node 24.21.0 / all frozen M0 checks passed; two owner-run hosted sequences measured 2,336.60 ms and 2,958.68 ms; production dependency audit reported zero vulnerabilities / initial Cloudflare tool output was truncated at 160 tokens and correctly rejected; 512 tokens produced complete native calls; hosted timing is not a benchmark / `scripts/check-neon-runtime.mjs`, `scripts/check-cloudflare-ai.mjs`, `docs/COMPATIBILITY.md`, `docs/LEARNING-JOURNAL.md` / close M0 and begin M1 foundation and authentication.

2026-10-29 / M1 / guided implementation started / created client, server, shared and test directories following the frozen architecture / directory creation passed / application code, dependency installation and M1 acceptance tests not started / `src/`, `tests/` / owner pastes code in small explained steps. Empty directories become tracked when their first files are added.

2026-10-29 / M1 / owner-reported checks / frontend build, backend typecheck, direct GraphQL and React/Apollo session query passed; npm audit reported zero vulnerabilities after Yoga 5.24.6 update / authentication and database schema not implemented / owner approved Neon development in place of required Docker Compose; recorded in docs/09-DECISIONS.md / configure separate development database and direct migration credentials.


2026-11-15 / M1 status correction / inspected existing client, Yoga/auth/password services, DB files and check-auth script / source confirms session implementation; owner previously reported repeated migrations/seed and successful anonymous/rejected-login/both-role/session/logout/old-cookie checks / live auth not rerun in this documentation turn; hosted auth and ticket/RAG workflows remain unimplemented / src/, scripts/check-auth.mjs / build login/logout UI.

2026-11-15 / planning revision / owner requested MVP-first development / updated scope, milestone order, guide, handoff and detailed-spec applicability notes; retained existing work / no app code, dependencies, database or deployment changes / docs/00-SCOPE.md, docs/07-IMPLEMENTATION.md, docs/09-DECISIONS.md / login screen first; defer expanded features.

2026-11-15 / documentation verification / checked 48 local Markdown links in changed documents and ran git diff --check / all links resolved; whitespace check passed / runtime/provider checks not rerun for this docs-only revision / next: owner-pasted login/logout UI.


2026-11-16 / source checkpoint and project README / preserved the previous README verbatim as PROJECT-HANDOFF.md; wrote user-facing setup, component/status documentation and a Mermaid architecture diagram; added placeholder-only .env.example / Node 24.21.0 server typecheck, frontend TypeScript/build, backend compatibility and tokenizer round trip passed; 56 local documentation links resolved; git diff --check passed; secret-file exclusions verified / live database/auth/provider checks not rerun; existing owner-reported auth evidence retained / README.md, PROJECT-HANDOFF.md, .env.example / commit and push current source checkpoint; next development step remains login/logout UI.

M2 browser checkpoint / owner reported the local inbox flow working after the ticket migration and React wiring. Server typecheck passed per owner. A signed-out ticket list request returned UNAUTHENTICATED after the resolvers were registered. Next: open and update an individual ticket.

M2 detail checkpoint / owner reported the ticket detail, status updates and two-tab stale-edit check working in the browser / next: inbox search, status filter and pagination.

M2 inbox checkpoint / React inbox now sends search, status and page cursor variables to GraphQL. The owner confirmed Next and Previous work with three tickets and a temporary two-ticket page size. Next: ticket notes and saved replies.

M2 conversation checkpoint / owner reported completing internal notes and saved replies. The comments migration, GraphQL operations and ticket details form are in the working tree. Next: category, priority and assignee editing.

M2 edit checkpoint / server typecheck and client production build passed. A direct Yoga check confirmed all seven ticket operations reject signed-out requests. Sample ticket seeding and authenticated workspace isolation checks are pending.

M2 browser acceptance / owner reported completing the sample seed and passing the full ticket workflow, manager and agent access, and narrow-window keyboard checks. Next: verify cross-workspace reads and writes are denied on an isolated test target.

2026-12-04 / M2 workspace isolation / ran the real Yoga GraphQL handlers against an isolated Neon endpoint verified to differ from development. Two temporary workspaces signed in successfully. Workspace A could list and edit its own ticket. Workspace B's ticket was hidden from A, and cross-workspace update, assignment, note and reply requests were denied. Workspace B could still read its unchanged ticket and empty conversation. Temporary fixtures were removed. M2 complete; M3 knowledge base next.
