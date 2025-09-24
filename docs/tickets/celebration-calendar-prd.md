# Yearly Celebration Content Automation PRD

## Overview

Create an automated pipeline that publishes a blog post and a set of card
concepts for selected yearly celebrations. The system must only surface
celebrations that pose no cultural or religious risk and use an LLM together
with the existing card creation APIs to generate content.

## Goals

- Provide readers with monthly blog posts highlighting upcoming global, neutral
  celebrations.
- Generate at least one greeting card concept per celebration using the card
  creation APIs.
- Automate the entire flow from celebration discovery to publishing.

## Non-goals

- Regional, political, or religious observances.
- Manual creation of card artwork or blog copy.
- User-generated events or niche calendars.

## Research: celebration data

- **UN International Days and Weeks** – publicly available list of global
  observances that focus on topics such as health, education and the
  environment. These events are generally secular and low risk. The list can be
  scraped from [un.org](https://www.un.org/en/observances) or manually curated
  into a JSON/ICS file for reliability.
- **Open holiday APIs** (e.g. Calendarific, Abstract API) – provide machine
  readable calendars. These services include cultural holidays, so a filter must
  exclude non-global events and rely only on categories like “International” or
  “Worldwide”.
- **Manual allow‑list** – maintain a repository file with approved events (e.g.
  Earth Day, World Environment Day, World Book Day). This list acts as a safety
  net and can be expanded after human review.

## Functional requirements

1. Nightly job fetches the next 60 days of celebrations from the data source and
   filters them to the allow‑list.
2. For each event:
   - Use LLM to generate blog copy: summary (≈150 words), fun facts, and a
     suggested call‑to‑action.
   - Use LLM to draft a text prompt for the card creation API and request an
     image and greeting text.
   - Store generated assets in the CMS and media storage.
3. Schedule blog posts and card releases three days before the celebration.
4. Provide admin dashboard for preview and manual approval before publication.

## Non‑functional requirements

- Content must avoid culturally sensitive language; run generated text through
  moderation and a simple taxonomy check.
- All jobs are idempotent and log their operations with lowercase messages.
- Failures trigger alerts and retry logic.

## Implementation plan

1. **Data module** – script (Node.js) that builds/updates the allow‑list and
   fetches upcoming events from the chosen API or static file.
2. **Generation service** – backend worker that:
   - calls the LLM (`/v1/chat/completions`) for blog copy and card prompts,
   - invokes `POST /cards` on the card creation API with the generated prompt,
   - persists results to database/CMS.
3. **Scheduler** – Cron in existing backend or GitHub Actions that runs nightly
   and queues generation jobs.
4. **Publishing** – once approved, service publishes posts to the blog (via
   existing CMS API) and exposes card concepts in the store.
5. **Monitoring** – basic metrics: jobs queued, jobs succeeded/failed, time to
   publish.

## Milestones

1. Curate initial allow‑list of 12–20 celebrations (1 sprint).
2. Implement data module and scheduler (1 sprint).
3. Integrate generation service with LLM and card APIs (1–2 sprints).
4. Add admin preview and publish flow (1 sprint).
5. Launch with upcoming quarter's celebrations.

## Risks and mitigations

- **Data quality**: if the external source changes structure, fall back to the
  internal allow‑list.
- **LLM hallucinations**: keep generated copy short and run moderation plus
  manual approval.
- **Cultural sensitivity**: rely on allow‑list and a classification check to
  reject risky topics.
