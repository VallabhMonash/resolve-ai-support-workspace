# Resolve — LLM-Powered Support Workspace

Resolve is a full-stack support application for **ParcelDesk**, a fictional order-management product. It combines ticket management with AI-assisted classification, documentation retrieval and replies grounded in cited sources. All tickets and customer information are synthetic.

Built with **React, TypeScript, Node.js, GraphQL and PostgreSQL**. The project uses existing pretrained models through Ollama locally and Cloudflare Workers AI for the planned hosted application. Application resources must remain free.

## Current status

The application is under development. The following foundation is implemented:

- React frontend connected to a local GraphQL API through Apollo Client.
- Neon PostgreSQL tables for workspaces, users and sessions, with Drizzle migrations and repeatable account seeding.
- Manager/agent login and logout through the API, password hashing, expiring cookie sessions and request verification.
- Sign-in and sign-out in the browser.
- Ticket inbox with search, status filtering and pagination. Create and edit tickets, assign them, and save internal notes and replies.
- Sample ticket seeding, version checks for simultaneous edits, and verified workspace isolation.

Separate compatibility scripts have tested local/hosted structured classification, native tool-call requests, embeddings, tokenization and database vector storage. **Document indexing, integrated RAG and application tool execution are still planned.**

The existing Vercel deployment serves a compatibility page and GraphQL probe. It does not yet host the application or its authentication backend. See [STATUS.md](STATUS.md) for detailed progress.

## Architecture

Solid connections below describe the current local application. Dotted connections describe the planned AI integration.

```mermaid
flowchart TD
    Browser["Browser: React + TypeScript"] --> Apollo["Apollo Client"]
    Apollo -->|"/api via Vite proxy"| API["Node.js + GraphQL Yoga"]
    API --> Auth["Authentication and session checks"]
    Auth --> ORM["Drizzle ORM"]
    ORM --> DB[("Neon PostgreSQL")]
    API -.-> AI["Planned: AI and retrieval services"]
    AI -.-> Vectors["Planned: article chunks + pgvector search"]
    Vectors -.-> DB
    AI -.-> Local["Local models: Ollama"]
    AI -.-> Hosted["Hosted models: Cloudflare Workers AI"]
```

| Component | Purpose |
|---|---|
| React + TypeScript | Interactive screens with checked data types |
| Vite | Local frontend server, API proxy and production frontend build |
| Apollo Client | GraphQL requests and client-side data caching |
| Node.js + GraphQL Yoga | Backend runtime and GraphQL request handling |
| Drizzle + PostgreSQL | Database schema, migrations and queries |
| pgvector | Planned storage and similarity comparison of article embeddings; capability tested |
| Ollama | Runs downloaded generation and embedding models locally |
| Cloudflare Workers AI | Hosted inference for the planned online AI workflows |
| Vercel + Neon | Selected free hosting for the frontend/API and database |

## Requirements

- Node.js **24.21.0**, pinned in `.node-version`.
- npm **11.19.0**.
- A dedicated Neon Free development database, with pooled and direct connection URLs.
- For local AI experiments: Ollama and the models listed below.
- Cloudflare credentials only when running the hosted compatibility script.

The current application foundation can run without Ollama or Cloudflare credentials. AI is not yet wired into the application.

## Run locally

### 1. Install dependencies

```bash
git clone https://github.com/VallabhMonash/resolve-ai-support-workspace.git
cd resolve-ai-support-workspace
```

If using `fnm`, select the pinned Node version:

```bash
fnm install
fnm use
```

Install from the committed lockfile:

```bash
npm ci
```

### 2. Configure the development database

```bash
cp .env.example .env.local
```

Edit `.env.local` with your Neon development credentials and your chosen account details. This file is ignored by Git.

| Variable | Value |
|---|---|
| `APP_ENV` | `local` |
| `APP_ORIGIN` | `http://127.0.0.1:5173` |
| `DATABASE_URL` | Neon pooled URL with `sslmode=verify-full` |
| `DATABASE_DIRECT_URL` | Neon direct URL with `sslmode=verify-full` |
| `DEVELOPMENT_DATABASE_HOST` | Exact direct hostname, without scheme, path or `-pooler` |
| `BOOTSTRAP_MANAGER_EMAIL` / `BOOTSTRAP_MANAGER_PASSWORD` | Chosen manager login; password 12–256 characters |
| `BOOTSTRAP_AGENT_EMAIL` / `BOOTSTRAP_AGENT_PASSWORD` | Different agent email; password 12–256 characters |

Use a development database distinct from any deployed data. Migration and seed commands require an explicit development target and verify the configured host.

### 3. Create tables and seed accounts

```bash
npm run db:migrate -- --target=development
npm run db:seed -- --target=development
```

Seeding creates the `parceldesk` workspace and the two accounts. Running it again preserves existing accounts and passwords; it is not a password-reset command.

### 4. Start the backend and frontend

In one terminal:

```bash
npm run dev:server
```

In a second terminal:

```bash
npm run dev:client
```

Open **http://127.0.0.1:5173/**. Sign in with either seeded account to open the ticket inbox. The API runs at **http://127.0.0.1:4000/api/graphql**; Vite forwards frontend `/api` requests to it.

Use `127.0.0.1` consistently because the current Origin check expects that exact address. The application API currently accepts only the local configuration.

### 5. Verify the foundation

With the backend running and bootstrap account variables still available:

```bash
npm run check:auth
```

This checks anonymous access, rejected credentials, both account roles, session lookup, logout and reuse of invalidated cookies. It creates and logs out test sessions against the seeded accounts.

Build and type checks do not require a running server:

```bash
npm run typecheck:server
npm run build:client
```

`build:client` checks frontend TypeScript and builds static files into `dist/`. It does not package or deploy the application backend.

## AI experiments and planned RAG workflow

The local models validated during compatibility work are:

```bash
ollama pull qwen3:4b-instruct-2507-q4_K_M
ollama pull embeddinggemma:300m
ollama list
```

Ollama must be running to call its local API. The bundled Qwen tokenizer assets are separate from these model downloads; token counting does not require a running model.

The planned retrieval-augmented generation (RAG) flow is:

```text
Prepare: help articles → split into chunks → embed → store text and vectors
Answer:  ticket → embed query → retrieve matching chunks → LLM drafts with sources
Review:  support agent checks sources → edits draft → saves reply
```

Classification can call the LLM directly. The similar-ticket tool is a separate workflow: the model requests a named search, the backend validates and executes it, and the model receives the result. The compatibility experiment tested the model's request; application search execution remains to be built.

Local EmbeddingGemma and hosted BGE Base both return 768-dimensional vectors. Their vectors belong to different semantic spaces and must never be mixed in retrieval.

## Available commands

| Command | Purpose |
|---|---|
| `npm run dev:client` | Start the Vite frontend |
| `npm run dev:server` | Start the local API with reload on file changes |
| `npm run typecheck:client` | Check frontend TypeScript |
| `npm run typecheck:server` | Check backend TypeScript |
| `npm run build:client` | Check and build the frontend |
| `npm run db:generate -- --name=<change>` | Generate SQL after a schema change |
| `npm run db:migrate -- --target=development` | Apply migrations to the approved development database |
| `npm run db:seed -- --target=development` | Seed development accounts and 20 sample tickets without overwriting existing records |
| `npm run check:auth` | Exercise authentication against the running local API |
| `npm run compat:backend` | Check GraphQL execution and Drizzle SQL generation without connecting to a database |
| `npm run compat:tokenizer` | Check bundled tokenizer loading and encode/decode round trip |
| `npm run compat:neon` | Check the configured Neon connection, pgvector and Drizzle |
| `npm run compat:cloudflare` | Make real hosted classification, tool-request and embedding calls |

Cloudflare checks require `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in `.env.local` and consume free inference allowance. They are separate from ordinary builds and are not application-quality benchmarks.

## Repository layout

```text
src/client/             React views, styles and Apollo operations
src/server/graphql/     Local Yoga schema and request context
src/server/services/    Authentication and password handling
src/server/db/          Drizzle schema, migrations, database access and seed
contracts/              GraphQL design contract, including future operations
scripts/                Compatibility and authentication checks
assets/tokenizers/      Pinned tokenizer files and license
api/                    Existing Vercel compatibility endpoint
compat/vercel-static/   Existing hosted compatibility page
docs/                   Scope, architecture, learning notes and evidence
```

The implemented GraphQL operations cover authentication, tickets, assignments, notes and replies. The contract also describes planned knowledge-base and AI operations.

## Hosting and cost

The selected topology is Vercel Hobby for the frontend and Node API, Neon Free for PostgreSQL, and Cloudflare Workers AI Free for hosted inference. Ollama runs only on the local machine. The full hosted app remains a future milestone; the current `vercel.json` packages the compatibility fixture.

Use free resources only, with no paid fallback. Free allowances can limit availability and do not guarantee latency or uptime. Provider capabilities and plan terms must be checked again before deploying the full application.

## Further documentation

- [Project guide](docs/PROJECT-GUIDE.md): plain-language concepts and development phases.
- [Current progress](STATUS.md): implemented work and the next step.
- [MVP scope](docs/00-SCOPE.md): first-release features and deferred work.
- [Architecture](docs/01-ARCHITECTURE.md) and [database design](docs/03-DATA.md): detailed design references.
- [Compatibility evidence](docs/COMPATIBILITY.md): recorded checks, versions, timings and limitations.

The MVP prioritises tickets, a small help library, real AI workflows and measured evidence. Anonymous visitor workspaces, advanced dashboards and Jenkins automation are deferred.
