<p align="center">
  <img src="docs/assets/signal-cover.jpg" alt="Signal: a feedback review interface shown on a laptop and three phones, with the tagline: AI proposes, the human decides." width="100%">
</p>

# Signal — AI-assisted feedback review (experimental MVP)

> **Experimental portfolio project. Not a commercial product, not in production.**
> Signal was built as part of my upskilling in AI Product Building. It is demonstrated on a fictional product ("Slotly") with fictitious data.

**[Live demonstration](https://signal-demo-alpha.vercel.app)**: offline demo mode with fictitious data, recorded analyses and simulated decisions (no account, no live AI call; interface in French).

## Project overview

Signal turns raw customer feedback into a structured review queue. An AI model proposes an analysis for each feedback item; a product manager validates, corrects or rejects it.

**This repository contains the web frontend only.** The n8n automation engine and the Supabase backend (schema, policies, functions) are **not included**.

## Public demonstration mode

A build with `VITE_DEMO_MODE=true` runs the interface **offline**, without account, backend or live AI call:

- 17 fictitious feedback items from the evaluation set, with the 16 Gemini analyses **recorded during that evaluation**. The item whose model call failed (HTTP 503) stays without analysis.
- Search, filters, and simulated validate / correct / reject decisions, held in memory only. Reloading the page, or "Réinitialiser la démo", restores the initial state.
- The Supabase client is not part of that build, and no Supabase variable is needed.

The demonstration set (`src/lib/demo/fixtures.ts`) is a curated extract with display fields only. **The raw benchmark files are not included**: the evaluation had 20 test cases, of which 17 were sent to the model; the 3 others (empty input, over-long input, duplicate) are handled before storage and are not shown as feedback.

## Problem statement

Product teams receive unstructured feedback faster than they can read it. Fully automatic classification is risky when accuracy is uneven, while fully manual triage is slow. Signal explores a middle path: AI drafts, a human decides.

## Product features

- Authenticated access for reviewers (email and password)
- Feedback list with AI analysis: category, sentiment, related feature, urgency
- Human review: validate, correct or reject an analysis, with an optional note
- Persistence of review decisions, with a re-read from the database after each save
- Interface in French

![Desktop interface of Signal: a filterable feedback list, the original feedback, the read-only AI analysis and the human decision panel.](docs/assets/signal-desktop.jpg)

The review flow was also checked on an iPhone during the demonstration; this was not an exhaustive mobile test campaign.

![Mobile interface of Signal on three phones: feedback list, human decision form and an item with an error status.](docs/assets/signal-mobile.jpg)

## System architecture

![Signal technical architecture: a local n8n instance calls the Gemini API and writes feedback and AI analyses to Supabase PostgreSQL; the React frontend reads them and writes only the human reviews.](docs/assets/signal-architecture.png)


| Layer | Role | In this repository |
|---|---|---|
| Frontend | Review interface | **Yes** |
| n8n workflows | Ingestion and AI call | No |
| Supabase | Database, authentication, access rules | No |
| Gemini | Feedback analysis | No |

The frontend reads one view and writes only to the human-review table. The feedback is stored before the AI is called, and n8n never writes human decisions.

![Signal ingestion workflow in eight steps, from the webhook to the human decision, with the error paths at each stage.](docs/assets/signal-workflow.png)

<details>
<summary>Real n8n workflow (local instance, fictitious data)</summary>

![Screenshot of the real n8n ingestion workflow editor, grouped into input, Supabase persistence, Gemini analysis, and response and errors.](docs/assets/signal-n8n-real.jpg)

</details>

## Technology stack

TanStack Start, React 19, Vite, Tailwind CSS 4, shadcn/ui (Radix), Supabase JS, Bun. The frontend was generated with Lovable, then audited. The Lovable build configuration is kept because the project depends on it.

## Human-in-the-loop

Human validation is the core of the design, not a fallback.

![Human-in-the-loop in Signal: the AI suggestion stays read-only, and the reviewer can correct or reject it; the decision is stored separately.](docs/assets/signal-human-in-the-loop.png)
 The AI output is a proposal. Because urgency agreement with the human reference was low (see below), urgency must not be used to prioritise work without human review.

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

Overall agreement is 75 % (48 / 64 on 16 analyses). An exploratory comparison with ChatGPT (GPT-6.2, simulated Product Designer role) reports 77.94 % agreement with the human reference and 87.5 % concordance with Gemini; these figures are declared results, not reproducible from this repository. Mean end-to-end automated processing (successful runs, excluding waiting) was 2.92 s, against 47.65 s of manual qualification (reference: 810 s for 17 items). The raw ratio is x16.3 and is indicative only: **human review time is not included**, so this is not a net time saving.

![Benchmark summary: agreement per field against the human reference and the thresholds fixed before the evaluation; category, sentiment and urgency targets not met.](docs/assets/signal-benchmark.png)

The MVP was closed **with documented reserves**: several targets were not met, and I chose not to tune the prompt on known cases.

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

Demonstration (no backend needed), in PowerShell:

```powershell
bun install
$env:VITE_DEMO_MODE="true"
bun run dev
```

Private mode:

You need your own Supabase project with a compatible schema. None is provided.

```bash
cp .env.example .env     # then set your own values
bun install
bun run dev
```

Variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`. Never put a service-role or secret key in a `VITE_` variable.

## Future improvements

- Larger benchmark with several annotators
- Prompt and model comparison on a held-out set
- Review of dependency advisories

## Visuals

The images in `docs/assets` are original compositions based on real captures of the demonstration build. They are in French and use fictitious data.

## Rights

See [NOTICE.md](NOTICE.md). All rights reserved on original elements; third-party licences preserved.
