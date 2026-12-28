# Interview Hub — Product Requirements Document (PRD)

> **Version:** 1.0 (design proposal; pre-implementation)  
> **Date:** 2026-12-11  
> **Status:** Ready for implementation planning  
> **Related documents:** [Local Architecture](architecture.md) · [Local Implementation Plan](implementation-plan.md) · root `AGENTS.md`. The other repository maintains its own architecture document.

## 1. Executive summary

**Interview Hub** is a personal platform for preserving, rapidly refreshing, and testing the technical knowledge expected of Senior Frontend, Full-Stack, and Backend developers. It turns previously studied explanations and discussions into concise, reviewable questions stored as version-controlled Markdown/JSON. It tests active recall, schedules spaced repetition, identifies weak areas, and produces time-boxed interview-preparation plans.

**It is not** a reproduction of official documentation, a beginner's course, a general ChatGPT archive, or a generic quiz website.

**Product proposition:** Minimum review time → maximum recovery of essential knowledge → confident interview answers.

## 2. Problem and goals

### Problems to solve

- Technical knowledge is scattered across many conversations, explanations, and code examples.
- Reviewing a topic currently requires rereading lengthy discussions or entire documentation pages.
- Reading an existing answer creates an illusion of mastery without testing recall.
- It is unclear which knowledge has faded or what deserves priority before an unexpected interview.
- Software libraries and frameworks change; old answers can become outdated.

### Goals

- **G1 — Fast review:** find a concept, attempt an answer without hints, reveal Quick / Standard / Deep Dive explanations, and self-assess.
- **G2 — Long-term retention:** schedule the right questions with FSRS rather than repeatedly reviewing already-mastered material.
- **G3 — Targeted preparation:** create a 3-, 7-, 14-, or 30-day Interview Sprint for a selected role and daily time budget.
- **G4 — Measurable progress:** show coverage, review outcomes, overdue items, and weaker areas without made-up measures of professional competence.
- **G5 — Curated import:** turn selected technical conversations into reviewed, sourced questions instead of copying an entire archive.

### Proposed success criteria (validate after the pilot)

- A user can open a due review card in no more than three actions from the Dashboard.
- At least 95% of published cards have Quick Answers; all published cards have an ID, topic, priority, difficulty, and source/rationale.
- A 10–15-minute session presents a ready-made question queue without manual selection.
- All initial 30–50 cards pass structural validation; after editorial review, at least 90% are accepted without major technical rewrites.
- Progress survives a file rename or an update to a question's text.
- A weekly review plan stays within the chosen daily time budget.

These are **design targets**, not measured results or guarantees.

## 3. Users and workflows

### Primary audience

A single technically experienced user preparing for Senior Frontend, Senior Full-Stack, and Senior Backend interviews. The **application UI and explanations can be primarily in Russian**, while code, API names, and technical identifiers retain their original spelling. This document and all development instructions are in English.

### Study modes

1. **Maintenance:** 10–20 minutes daily, prioritizing scheduled reviews.
2. **Interview Sprint:** select a role, deadline, and minutes per day; prioritize critical, weak, and forgotten questions.
3. **Focused Study:** select a topic (e.g., JavaScript → Event Loop) and practice it deliberately.
4. **Emergency Review:** a compact set of must-know questions for one evening.

### User stories

- **US-01:** As a user, I want Quick / Standard / Deep Dive answers so that I do not have to reread full documentation.
- **US-02:** I want the question displayed before its answer to measure recall rather than recognition.
- **US-03:** I want to rate recall (`Again`, `Hard`, `Good`, `Easy`) to adjust future review intervals.
- **US-04:** I want multiple-choice and code-output quizzes to obtain more objective feedback.
- **US-05:** I want a list of mistakes and difficult questions for focused remediation.
- **US-06:** I want to select Senior Full-Stack / 7 days / 60 minutes and receive a realistic daily plan.
- **US-07:** I want to import selected earlier technical chats but review and edit generated cards before publishing.
- **US-08:** I want to see which technology version an explanation applies to, to avoid studying obsolete APIs.

## 4. Content structure and taxonomy

### Tracks

- **Frontend:** HTML/CSS, JavaScript, TypeScript, React, Next.js, routing, SWR/TanStack Query, performance, testing.
- **Backend:** Node.js, NestJS, REST, GraphQL, SQL/PostgreSQL, ORMs, transactions, queues.
- **Infrastructure:** Git, Nginx, Docker, CI/CD, Redis, observability.
- **Architecture & Security:** frontend/backend architecture, patterns, system design, authentication/OIDC/SSO, CORS, XSS, CSRF.

Tracks represent **views or role profiles**, not duplicated directory trees. One concept may belong to multiple tracks with different importance weights.

### Hierarchy

**Track → Topic → Concept → Question**. A concept may contain several questions with different contexts and difficulty levels.

### Card schema

**Required:** immutable `id`, `slug`, `title` (the question), `topic_id`, `concept_id`, `difficulty`, `priority`, `estimated_minutes`, `status`, `content_revision`, `quick_answer`, and `standard_answer`.

**Optional:** `deep_dive`, `code_examples`, `pitfalls`, `senior_notes`, `tags`, `prerequisites`, `documentation_links`, `technology_version`, `last_verified_at`, `source_references`, and `previously_difficult`.

**Content density:** Quick is typically 2–5 sentences; Standard covers the concept, mechanics, and one useful example or mistake; Deep Dive is optional. These are editorial guidelines, not rigid limits.

### Storage

- **Git + Markdown with YAML frontmatter:** explanations, code, metadata, references.
- **JSON/YAML:** structured quiz prompts, answers, and scoring criteria.
- **PostgreSQL:** attempts, FSRS state, sessions, settings, and historical results.
- **Do not store published explanation text in PostgreSQL.** The Backend indexes content tracked in its Git repository.
- A question's stable `id` must not depend on its filename or directory.

## 5. Functional requirements and priority

**P0:** mandatory MVP. **P1:** next release. **P2:** later enhancements.

| ID | Priority | Requirement | Acceptance criterion |
|---|---|---|---|
| FR-01 | P0 | Topic/question catalog | Filter by topic, level and priority; correct navigation |
| FR-02 | P0 | Question card | Answer hidden until requested; up to three explanation depths |
| FR-03 | P0 | Highlighted code samples | Readable, copyable examples; never executed |
| FR-04 | P0 | Self-rating | Each rating persists and updates the next review date |
| FR-05 | P0 | Daily Review | Shows due questions and handles an empty queue |
| FR-06 | P0 | Basic statistics | Due count, attempts, coverage, and per-topic distribution from real data |
| FR-07 | P0 | Content schema and lint | Invalid frontmatter, duplicate IDs, or broken local links fail CI |
| FR-08 | P0 | Separate repositories and API | FE uses REST/OpenAPI from BE; no shared Git root |
| FR-09 | P1 | Multiple-choice / Code Output quiz | Automatic comparison with reference answers; feedback after submission |
| FR-10 | P1 | Wrong-answer queue | Revisit missed questions, retaining reasons/history |
| FR-11 | P1 | Interview Sprint | Time-budgeted plan incorporating topic importance and actual progress |
| FR-12 | P1 | ChatGPT JSON import | Select technical chats → draft → review → Git publication |
| FR-13 | P1 | Search | Search titles, tags and body without invalid duplicates |
| FR-14 | P1 | Content version awareness | Show verification date and applicable technology version |
| FR-15 | P2 | AI Mock Interview | Ask follow-ups, assess against a rubric, retain gaps |
| FR-16 | P2 | PWA / offline | Cache questions and sync a local rating outbox correctly |
| FR-17 | P2 | Open-answer evaluation | Rubric-based AI feedback with correction/appeal |
| FR-18 | P2 | Dependency map | Show prerequisites and suggested revision paths |
| FR-19 | P2 | Emergency Review | Prioritized must-know set fitting a short time limit |

### Do not conflate assessments

- **FSRS self-rating:** subjective recall difficulty; affects review schedule.
- **Quiz correctness:** objectively scored result; stored separately.
- **Readiness:** estimated preparedness for a role; never a guarantee of interview success.

A quiz must **not** trigger duplicate FSRS updates. Any integration needs one explicitly defined grading operation.

## 6. UX and information architecture

| URL | Screen | Main responsibilities |
|---|---|---|
| `/dashboard` | Home | Due today, quick start, coverage, weak topics |
| `/tracks` | Tracks | Roles and subject areas |
| `/tracks/[slug]` | Track details | Topics, priorities, aggregate progress |
| `/topics/[slug]` | Topic details | Concepts and questions |
| `/questions/[id]` | Question | Hidden answer, explanation depth, documentation, examples |
| `/review` | Review session | Queue, reveal, rating, completion |
| `/statistics` | Statistics | Trends grounded in history |
| `/settings` | Settings | Timezone, daily workload, review preferences |
| `/quiz` | Quiz (P1) | Question type and results |
| `/sprint` | Sprint (P1) | Configuration and daily plan |
| `/imports` | Import review (P1) | Moderation of draft cards |

### UX principles

- Show the **question before the answer** by default.
- One primary action per screen; quick sessions should require little setup.
- Switching Quick → Standard → Deep Dive does not reset the current question's progress.
- Support keyboard navigation, accessibility, and mobile layouts.
- Clearly distinguish **viewed**, **tested**, and **successfully recalled**.
- Never show fictional activity when nothing is due; offer Focused Study instead.

## 7. Personal review and learning logic

### FSRS

Use **Py-FSRS** behind a scheduler adapter. Persist per-card state for each `profile_id + question_id` in PostgreSQL. Compute and store the next review time within a single transaction. Retain an immutable grading-event history.

### Interview Sprint (P1)

**Inputs:** role, number of days, available minutes per day, current progress, role-specific topic weights, due backlog, recent failures, and estimated card durations.

**Priority:** `must_know + overdue + weak + uncovered`, with topic diversification and a time budget. **Outputs:** daily plans, review queues, assessment sessions, and adaptation after new answers. The algorithm must be transparent and testable without an LLM.

### Metrics

- **Coverage:** proportion of currently available cards reviewed at least once, not a measure of all industry knowledge.
- **Review outcomes:** rating distribution over a chosen interval.
- **Due / overdue:** count and age of late reviews.
- **Weakness:** repeated `Again`/`Hard` and failed quiz answers in a defined window.
- **Readiness (P1):** interpretable aggregate of coverage, topic weights, and recent outcomes, with formula and limitations stated.

## 8. Importing prior conversations (P1)

**Pipeline:** Export → local ingestion → select technical conversations → extract concepts/questions → deduplicate → draft Markdown/JSON → human review → publish to Git → rebuild index.

Requirements:

1. Exclude personal and nontechnical conversations by default.
2. Preserve the source and relevant original excerpts for each proposed question.
3. Merge repeated explanations without losing distinct edge cases.
4. Mark historically misunderstood topics **as candidates** for extra attention, not as current failed attempts.
5. Verify correctness against authoritative references; never auto-publish AI drafts.
6. Make re-import idempotent via `source_hash`, `question_id`, and duplicate review.
7. Keep raw exports out of Git and use an explicit temporary-data deletion policy.

## 9. Nonfunctional requirements, privacy and security

- **NFR-01 — Separation:** exactly two independent Git repositories, `interview-hub-frontend` and `interview-hub-backend`, with separate dependencies, CI, and release processes.
- **NFR-02 — API:** FastAPI owns versioned `/api/v1` OpenAPI; FE uses generated TS types.
- **NFR-03 — Local MVP:** one local study profile, no public registration; Backend binds to loopback by default. Public deployment requires authentication and data protection first.
- **NFR-04 — XSS:** Markdown cannot execute HTML/JS or MDX; validate link URL schemes; code is display-only.
- **NFR-05 — Durability:** immutable card IDs; deletion or merge requires archive/alias/migration to preserve attempts.
- **NFR-06 — Portability:** export progress in machine-readable form; back up DB and Git content history.
- **NFR-07 — Performance:** initial local targets: topic list p95 ≤500 ms, card opening p95 ≤700 ms with a warm index; validate during pilot.
- **NFR-08 — Reliability:** repeat `request_id` submissions never create duplicate review events; grade state updates are transactional.
- **NFR-09 — Accessibility:** semantic markup, visible focus, keyboard navigation, contrast, explicit errors.
- **NFR-10 — Observability:** correlation IDs and structured logs without full private-chat excerpts or LLM prompts.

## 10. Strict MVP scope

### Included

- Two repositories and basic CI.
- An initial curated collection of **30–50 verified JavaScript / Event Loop / Promises cards**; start with 3–5.
- Markdown frontmatter schema, validation, index, and catalog REST API.
- Dashboard, Topics, Question, Review, and Statistics pages.
- Answer reveal, Quick/Standard/Deep Dive, code highlighting, reference links.
- FSRS, review-event history, and grounded basic statistics.
- Local single-user mode with a seeded profile.

### Excluded

- Automated ingestion of a full chat archive; use manual or scripted curated seeding instead.
- Full quiz engine, AI Mock Interview, Sprint optimizer, PWA/offline sync.
- Multi-user auth, public cloud hosting.
- Execution of arbitrary sample code or external dependencies.
- Redis, Celery, RAG, vector DB, Kubernetes, microservices.

## 11. Delivery phases and definition of done

| Phase | Outcome / proof |
|---|---|
| 0. Design freeze | Approved PRD, card schema, API v1, security boundaries |
| 1. Backend content slice | 30–50 Markdown cards, validator, index, `GET /topics`, `GET /questions` |
| 2. Frontend reader | Navigation, question reveal, three depths, mobile, loading/empty/error |
| 3. Review and persistence | FSRS, transactional events, state, real statistics |
| 4. Vertical-slice release | Topic → question → answer → rating → statistics |
| 5. Assessment (P1) | MCQ, Code Output, wrong queue, criteria and reports |
| 6. Sprint and Import (P1) | Planning, import, manual card moderation |
| 7. AI and Offline (P2) | Optional features after a stable core |

### MVP Definition of Done

- Fresh installations of both repositories are documented; dev/compose scripts require no shared Git root.
- API contract compatibility is checked automatically; schemas and generated TS client agree.
- Published content passes lint and every question has a stable ID.
- Tests cover browse → reveal → grade → updated queue and resend, empty, and error cases.
- Progress and due dates survive restarts.
- The local HTTP service does not expose itself to the network by default.
- A complete review session is possible without reading lengthy external documentation.

## 12. Risks and mitigation

| Risk | Mitigation |
|---|---|
| Too much content slows review | Editorial quality gate, importance weights, three answer depths |
| AI hallucinations during import | Draft-only flow, human review, authoritative docs |
| Unstable external API contract | Versioned OpenAPI and CI compatibility checks |
| Renamed/deleted cards lose progress | Immutable IDs, aliases/retired IDs, migrations |
| Misleading readiness metrics | Explainable metrics; separate self-ratings and objective correctness |
| Desire for cloud access | Security/auth release **before** internet exposure |
| Markdown XSS and malicious URLs | Safe renderer, no raw HTML, allowed URL schemes |
| Complexity of separate repositories | Contract workflow and independent deployment pipelines |

## 13. Fixed decisions and open questions

### Decisions

1. Two independent repositories, **not** a monorepo.
2. **Next.js + TypeScript** for FE and **FastAPI + Python** for BE.
3. Content in Backend Git (Markdown/YAML + JSON/YAML), **not** in PostgreSQL.
4. PostgreSQL stores user learning state and history only.
5. REST + OpenAPI is the cross-repository contract.
6. One local profile in MVP; public access, auth, and sync come later.
7. Deliver a working JavaScript vertical slice before scaling to other topics.

### Questions deferred until after MVP validation

- Is a web-based CMS actually required? Git editing is sufficient initially.
- Which LLM provider and budget, if any, should support P1/P2 import and evaluation?
- Is semantic search necessary? Start with a local index; **no vector DB** initially.
- What authentication/deployment solution is appropriate if public access is required?
- How should the single local profile be migrated to multiple users?

## 14. Reference documentation

- Next.js App Router: https://nextjs.org/docs/app
- Next.js Server/Client Components: https://nextjs.org/docs/app/getting-started/server-and-client-components
- FastAPI OpenAPI: https://fastapi.tiangolo.com/features/
- Py-FSRS: https://open-spaced-repetition.github.io/py-fsrs/
- Next.js Markdown/MDX security guidance: https://nextjs.org/docs/app/guides/mdx

---

**Document ownership:** The PRD defines *what* and *why* to build. The two architecture specifications define implementation boundaries, module structure, schemas, and API. Cross-repository changes require updates to both affected contracts and architecture documents.
