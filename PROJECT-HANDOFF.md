# Resolve — implementation handoff

**Status: M0 complete; M1 partially implemented. Next: login/logout screen using the existing backend.**

**MVP revision — 15 November 2026:** build the useful core first. Read [the revised scope](docs/00-SCOPE.md) for what is included and deferred. This replaces the original all-features release requirement.

Prepared 10 September 2026 for a personal, non-commercial portfolio project.

Resolve is a support workspace for a fictional SaaS product called **ParcelDesk** (a small order-management application). Support staff manage tickets and documentation, then use an LLM to summarise/classify tickets, retrieve relevant documentation through a custom RAG pipeline, draft cited replies, and call one controlled ticket-search tool.

## Start here for understanding and revision

Read the **[Project recipe and revision guide](docs/PROJECT-GUIDE.md)** first. It explains the product, AI concepts and every phase in plain language, with steps, expected results and interview explanations.

Check **[STATUS.md](STATUS.md)** for actual progress. The detailed documents below are references for implementation; you do not need to read them all to revise the project.

## Fixed stack

React + TypeScript + Vite + Apollo Client → Node.js + TypeScript + GraphQL Yoga → PostgreSQL + pgvector through Drizzle ORM.
Local inference: Ollama. Hosted inference: Cloudflare Workers AI.
Hosting: Vercel Hobby + Neon Free. Manual checked CLI deployment for the MVP; Jenkins is an optional later milestone.

**Zero required spending.** No paid plan, trial-dependent service, custom domain, paid model API, paid monitoring, or always-on rented Jenkins server. Hosted quotas can interrupt availability. A coding assistant's existing subscription is outside the application resource budget; the application must not depend on one.

## Read in this order

1. [Frozen scope](docs/00-SCOPE.md)
2. [Architecture and security](docs/01-ARCHITECTURE.md)
3. [Screens and interaction design](docs/02-UX.md)
4. [Database design](docs/03-DATA.md)
5. [GraphQL contract](contracts/schema.graphql) and [API semantics](docs/04-API.md)
6. [AI implementation specification](docs/04-AI.md)
7. [Evaluation and resume evidence](docs/05-EVALUATION.md)
8. [Free deployment and Jenkins](docs/06-DELIVERY.md)
9. [Milestones and completion checks](docs/07-IMPLEMENTATION.md)
10. [Coding handoff and learning guide](docs/08-HANDOFF.md)
11. [Decisions, source checks, and assumptions](docs/09-DECISIONS.md)

[STATUS.md](STATUS.md) records progress. [AGENTS.md](AGENTS.md) gives the implementing agent its operating rules.

## Definition of MVP completion

The revised M1–M6 checks pass: usable login and tickets, a small searchable help library, real classification/RAG/native tool calling locally and online, focused safety checks and measured small-sample evidence. Hosted access uses privately shared seeded credentials; anonymous demos, dashboards, a browser article editor, large benchmarks and Jenkins are deferred. Missing live capability stays pending, never counts as passed.

## Next implementation prompt

> Read AGENTS.md, STATUS.md, docs/00-SCOPE.md, docs/07-IMPLEMENTATION.md and docs/08-HANDOFF.md. Continue the revised MVP. Give me application code file by file to paste, in practical batches with a short explanation and verification command. Start with the login screen using the existing backend. Preserve zero spend and real AI/RAG/tool calling. Keep documentation current and do not add deferred features.
