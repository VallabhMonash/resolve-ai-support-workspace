# Handoff — build the MVP, teach as we go

Read [STATUS.md](../STATUS.md), [MVP scope](00-SCOPE.md) and [milestones](07-IMPLEMENTATION.md) first. The owner explicitly simplified the frozen plan on 15 November 2026. These revised documents take precedence over the older expanded designs and GraphQL roadmap.

## Working agreement

- The owner writes/pastes application code. Give complete files in manageable batches with a short purpose and verification command. Do not directly edit app code unless asked. Documentation updates and read-only checks are authorised.
- Prioritise a working visible workflow. Next is the login screen using the backend already built, then tickets, the small help library and real AI.
- Explain concepts in plain language. Reuse existing authentication; no redesign, SSO or extra infrastructure.
- Keep all resource spending at zero and preserve real local/hosted classification, RAG and native tool calling. Never substitute mocks for live capability claims.
- Introduce required safeguards with each feature; finish public-deployment protections before exposing the app. Local checkpoints can remain local-only until then.
- Read detailed specs only for the active feature. Their visitor-demo, dashboard, editor, benchmark and Jenkins sections are later reference designs, not MVP requirements.
- The GraphQL schema currently contains future operations. Narrow it deliberately with matching types/clients during implementation; do not create fake resolvers/results for postponed features.
- Keep code changes small enough to explain; no autonomous subagents or speculative abstractions.

## Learning and evidence

At each AI milestone explain one ParcelDesk example, offer one small owner modification, state the expected observation and command, and record only what was actually completed. Exercises do not block unrelated work, but pending review must stay visible.

Use docs/LEARNING-JOURNAL.md for observations, fixes and exercises; docs/PROJECT-GUIDE.md for plain-language revision. STATUS.md records actual progress and commands. Keep historical M0 measurements unchanged and separate from application benchmarks.

MVP handoff needs runnable setup, placeholder-only env template, migrations/seed/index commands, focused checks, small real-AI report, screenshots/demo instructions and truthful claims. Jenkins, 100-case experiments and anonymous demo workspaces are deferred.

## Resume prompt

> Read AGENTS.md, README.md, STATUS.md, docs/00-SCOPE.md and docs/07-IMPLEMENTATION.md. Continue the revised MVP, starting from the recorded next step. Give me application code file by file to paste, with short explanations and focused verification. Keep docs current. Preserve zero spend and real AI/RAG/tool calling. Do not add the deferred features or write application files directly unless I ask.
