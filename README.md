# Signal — AI-assisted feedback review (experimental MVP)

> **Experimental portfolio project. Not a commercial product, not in production.**
> Signal was built as part of my upskilling in AI Product Building. It is demonstrated on a fictional product ("Slotly") with fictitious data.

<!-- Screenshots to add: docs/screenshots/desktop.png, docs/screenshots/mobile.png -->

## Project overview

Signal turns raw customer feedback into a structured review queue. An AI model proposes an analysis for each feedback item; a product manager validates, corrects or rejects it.

**This repository contains the web frontend only.** The n8n automation engine and the Supabase backend (schema, policies, functions) are **not included**.

## Problem statement

Product teams receive unstructured feedback faster than they can read it. Fully automatic classification is risky when accuracy is uneven, while fully manual triage is slow. Signal explores a middle path: AI drafts, a human decides.

## Product features

- Authenticated access for reviewers (email and password)
- Feedback list with AI analysis: category, sentiment, related feature, urgency
- Human review: validate, correct or reject an analysis, with an optional note
- Persistence of review decisions, with a re-read from the database after each save
- Interface in French

## System architecture

```
Raw feedback ──► n8n ingestion workflow ──► Gemini analysis ──► Supabase Postgres (RLS)
                                                                        ▲
                                                       this repository: web frontend
```

<!-- Architecture diagram to add: docs/architecture.png -->

| Layer | Role | In this repository |
|---|---|---|
| Frontend | Review interface | **Yes** |
| n8n workflows | Ingestion and AI call | No |
| Supabase | Database, authentication, access rules | No |
| Gemini | Feedback analysis | No |

The frontend reads one view and writes only to the human-review table.

## Technology stack

TanStack Start, React 19, Vite, Tailwind CSS 4, shadcn/ui (Radix), Supabase JS, Bun. The frontend was generated with Lovable, then audited. The Lovable build configuration is kept because the project depends on it.

## Human-in-the-loop

Human validation is the core of the design, not a fallback. The AI output is a proposal. Because urgency agreement with the human reference was low (see below), urgency must not be used to prioritise work without human review.

## AI evaluation and benchmark

Evaluated on **20 fictitious cases** (17 analysable), with prompt v1 and Gemini Flash Lite, scored externally with a single human reference annotator. Results below are as documented in my project closure report.

| Measure | Result | Target | Status |
|---|---|---|---|
| Successful analyses | 16 / 17 (94.12 %) | n/a | One Gemini 503, not replayed |
| Structural conformity of returned analyses | 16 / 16 (100 %) | 100 % | Met |
| Category agreement | 12 / 16 (75 %) | ≥ 80 % | Not met |
| Sentiment agreement | 12 / 16 (75 %) | ≥ 80 % | Not met |
| Feature agreement | 15 / 16 (93.75 %) | ≥ 80 % | Met |
| Urgency agreement | 9 / 16 (56.25 %) | ≥ 70 % | Not met |
| Mean Gemini latency | 2,690 ms (17 calls) | ≤ 3 s | Met |

Overall agreement is 75 % (48 / 64 on 16 analyses). An exploratory comparison with ChatGPT (GPT-6.2, simulated Product Designer role) reports 77.94 % agreement with the human reference and 87.5 % concordance with Gemini; these figures are declared results, not reproducible from this repository. The MVP was closed **with documented reserves**: several targets were not met, and I chose not to tune the prompt on known cases.

## Security and limitations

- The Supabase publishable key is public by design. Access control relies on Row Level Security configured in the backend, which is not part of this repository.
- No server-side secret is stored here. Configuration comes from environment variables.
- Small sample, fictitious data, one annotator, no real customers, no production hardening. No security audit or certification is claimed.
- The interface loads the Inter font from Google Fonts.

## My contribution

- Product framing, scope and trade-offs (keep model and prompt v1, human validation as the central step, close with reserves).
- Interface and review-flow design.
- Orchestration of the AI-assisted build, the automation pipeline and the evaluation protocol, with checks documented in a closure report.

## Local setup

You need your own Supabase project with a compatible schema. None is provided.

```bash
cp .env.example .env     # then set your own values
bun install
bun run dev
```

Variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`. Never put a service-role or secret key in a `VITE_` variable.

## Future improvements

- Desktop and mobile screenshots, architecture diagram
- Deployment (Vercel preset to be validated)
- Larger benchmark with several annotators
- Prompt and model comparison on a held-out set
- Review of dependency advisories

## Rights

See [NOTICE.md](NOTICE.md). All rights reserved on original elements; third-party licences preserved.
