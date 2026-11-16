# Resolve: the project recipe and revision guide

Start here when returning to the project or preparing for an interview. This guide explains the idea, the order of work and why each step matters. STATUS.md is the record of what is actually finished. The other specifications contain the exact implementation rules.

## What are we making?

Resolve is a website for support staff at ParcelDesk, a fictional order-management company. Staff can manage customer problems, keep help articles and use AI to understand tickets and draft replies using those articles. All customer information is made up for the project.

Imagine this ticket: “My CSV upload fails with an invalid UTF-8 error. I cannot import orders.”

The finished application will let a support agent:
1. Open and assign the ticket.
2. Ask AI for a short summary, category and suggested priority.
3. Find the relevant CSV help article and ask AI to draft a reply with sources.
4. Read those sources, edit the reply and save it in the application.
5. Separately ask AI to find similar past tickets through our controlled search tool.
6. Resolve the ticket; a dedicated activity history is a later addition.

A saved reply stays inside Resolve; this version does not send emails. AI suggestions stay under the support agent's control.

## The ingredients and their jobs

| Ingredient | Its job in ordinary language |
|---|---|
| React | Builds the screens and responds to clicks. |
| TypeScript | Helps catch mistakes by describing the kinds of values our code expects. |
| Vite | Runs the frontend during development and builds its deployable files. |
| Apollo Client | Sends GraphQL requests from React and manages the returned data. |
| Node.js | Runs our backend JavaScript outside the browser. |
| GraphQL | Defines what information the frontend can request and what changes it can ask the backend to make. A query reads; a mutation changes something. |
| GraphQL Yoga | Receives GraphQL requests and connects them to our backend functions. |
| PostgreSQL | Stores accounts, tickets, articles and other application data. |
| Drizzle | Helps our TypeScript backend describe tables and write database queries. |
| pgvector | Adds storage and similarity comparison for embedding vectors to PostgreSQL. |
| Ollama | Runs downloaded AI models on the Mac. |
| Cloudflare Workers AI | Runs hosted AI models so the online demo works without the Mac. |
| Neon | Hosts our PostgreSQL database on its free plan. |
| Vercel | Hosts the frontend and Node backend function on its free Hobby plan. |
| Jenkins | An optional later addition to check code and deploy from the Mac. |

Everything must fit free resource limits. Quotas and sleeping services can temporarily interrupt the hosted demo.

## The AI ingredients: three different jobs

**Tokenizer:** converts text into small units called tokens. Tokens may be whole words, word pieces or punctuation. Our code counts tokens to keep inputs within model limits and split long articles into chunks. The tokenizer itself does not choose the article chunks or write answers.

**Embedding model:** converts a passage into a list of numbers representing its meaning. Think of these as coordinates on a meaning map. Similar passages tend to have nearby coordinates. Our selected models return 768 numbers per passage; that size comes from their design.

**LLM:** reads text and produces text or structured decisions. It can summarise a ticket, suggest its category, write a reply or request a tool. It normally receives the original retrieved passages, not their embedding numbers.

**Vector search:** our database compares the embedding numbers to find nearby passages. This is the similarity step.

**RAG:** retrieval-augmented generation. We first retrieve relevant help text, then give that text to the LLM so it can draft an answer with sources. This helps ground answers in our documentation; quality still needs testing.

**Tool calling:** the LLM requests a named function with arguments, such as searching for three similar tickets. Our backend checks the request and permissions, runs the search and returns safe results. The model does not get unrestricted database access.

### Local versus hosted

| Job | On the Mac | On the hosted service |
|---|---|---|
| Run generation models | Ollama runs Qwen 3 4B | Cloudflare runs Llama 3.1 for structured output and Qwen 3 30B for tool calls, as validated in M0 |
| Create embeddings | EmbeddingGemma through Ollama | BGE Base through Cloudflare |
| Tokenize text | Bundled Qwen tokenizer for local budgeting; Ollama also tokenizes model inputs | Cloudflare uses its models' tokenizers internally; our hosted adapter must respect their limits |
| Control the application | Our code owns prompts, retrieval, validation and tool execution | Our code owns the same workflow, using a provider adapter to translate requests and responses |

Both embedding models output 768 numbers, but they learned different meaning maps. A query and the documents it searches must use the same embedding model and settings. Changing models requires regenerating stored embeddings.

### The two AI flows to remember

Preparing documentation:

```text
Help article → our code splits it into chunks using token counts
             → embedding model converts each chunk into numbers
             → database stores the text and numbers together
```

Answering a ticket:

```text
Ticket → embedding model converts the search query into numbers
       → database finds similar article chunks
       → LLM reads the ticket and original retrieved text
       → draft reply with sources → support agent reviews it
```

Classifying a ticket can go directly to the LLM. It does not always need retrieval or embeddings.

## The recipe: build the cake first

The owner simplified the plan on 15 November 2026. The working support desk and real AI are the cake. Extra dashboards, anonymous visitor accounts and deployment automation can come later. [STATUS.md](../STATUS.md) says what is actually finished; [the MVP scope](00-SCOPE.md) is the agreed boundary.

| Phase | What we build | What you can see or explain |
|---|---|---|
| M0 — ingredients (complete) | Test local models, tokenizer, database and free hosting | The tools can do their jobs; these were experiments, not a finished app. |
| M1 — sign in (in progress) | Add a login/logout screen to the backend already built | Sign in, refresh and stay signed in, then sign out. |
| M2 — support desk | Inbox, create/update tickets, notes and replies | Manage a fictional customer's problem from start to finish. |
| M3 — help library | 10 articles, a reader, chunking, stored embeddings and search | Find the help passage that matches a ticket. Articles are maintained in files and indexed with a command. |
| M4 — AI assistant | Classification, cited RAG replies and one actual tool call | Review an AI draft and its evidence before saving it. |
| M5 — measure | 20 held-out examples and 5 tool cases | Explain how often it worked, what failed and how long the measured requests took. |
| M6 — online MVP | Free live deployment and a short demo/evidence guide | Demonstrate the app with the Mac off using privately shared login details. |

We finish one useful piece at a time. Checks accompany the feature; we do not build the full testing/automation system before getting a usable screen.

**Later:** anonymous one-click demo workspaces, a browser article editor, ticket activity history, feedback/insights dashboards, a large benchmark study and Jenkins. These are no longer required to finish the MVP. Hosted reviewers initially share synthetic demo data rather than each receiving a private temporary workspace.

### Why keep the login code?

It already works in backend checks. A **password hash** protects the stored password. A **session cookie** is the browser's temporary pass. **Logout** cancels that pass. The extra request check helps stop another website from making changes through your signed-in browser. We reuse this plumbing; you do not need to relearn or rebuild it before each feature.

A **migration** records a table change. A **seed** adds repeatable sample data. A **workspace** groups one team's information. We keep the server's workspace checks even with one demo team, so the app does not rely on a visitor telling it what they are allowed to access.

### Our next step

Build the login form and logout button using the existing backend. Then build the ticket inbox. You paste complete files in practical batches, and each batch gets a short explanation and a check you can run.

### What measurements will mean

A **held-out case** is saved for testing rather than tuning prompts. If retrieval finds the expected article for 12 of 16 answerable questions, that would be 75% Hit@5; this is an illustration, not our result. We will save actual counts, timings and failures. Twenty cases give useful early evidence, not proof of production accuracy or customer impact.

## M0 revision: what happened and why it matters

| What happened | Plain-language lesson |
|---|---|
| Qwen returned a valid response with the wrong category | Correct structure does not guarantee correct meaning. We clarified the category definitions. |
| Embeddings were much slower on the first request | Loading model weights into memory takes time. Later requests can reuse the loaded model. |
| We tested the tokenizer with networking blocked | The tokenizer files were truly local; a request did not depend on downloading them. |
| We checked tokenizer files inside the Vercel package | A file existing on a laptop does not automatically mean it will exist after deployment. |
| An unknown API URL initially returned the webpage | Frontend fallback routing was catching backend paths. We excluded the API paths. |
| Cloudflare returned incomplete tool text | Our output allowance was too small. Increasing it let the provider return the complete native tool call; we kept validation. |
| Both embedding models returned 768 numbers | Equal size lets us share a database column shape, but does not make the meaning maps interchangeable. |

The historical learning journal contains exact commands, versions, timings and troubleshooting details. Use this guide first for understanding, then consult that journal for evidence.

## Interview answers to practise

**What is Resolve?** “I am building a support workspace where agents manage tickets and use AI to summarise issues and draft replies grounded in help articles.”

**What did you build yourself?** “The project uses existing models. Our application code controls the user workflow, prompts, retrieval, permissions, validation, citations and tool execution.” Use only completed work when interviewing: authentication/backend scaffolding exists; integrated RAG and tool execution are still planned.

**Why RAG?** “The model needs relevant product documentation. We retrieve passages first and supply them as evidence for its answer, then test whether that improves quality.”

**What does tool calling add?** “It lets the model request a controlled operation. Our backend validates the request and runs it with the signed-in user's permissions.”

**What can you claim today?** “I built the React/Node foundation and database-backed login/logout, and separately tested local and hosted AI capabilities. Ticket workflows, integrated RAG and application quality measurements still need implementation.”

## Which document should I open?

- **This guide:** understand and revise the project.
- **[STATUS.md](../STATUS.md):** see what is finished and the immediate next action.
- **[Learning journal](LEARNING-JOURNAL.md):** revisit what happened, what you changed and what was observed.
- **[Compatibility evidence](COMPATIBILITY.md):** inspect exact M0 versions and measurements.
- **[Implementation specification](07-IMPLEMENTATION.md):** check precise completion requirements while coding.

As each phase is completed, update its explanation with the real implementation, a short runnable example and the evidence observed. Future work must stay described as planned until it is done.
